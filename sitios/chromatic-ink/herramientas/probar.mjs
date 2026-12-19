/**
 * Pruebas del sitio construido (dist/) con Playwright + Chromium.
 *   node construir.mjs && node herramientas/probar.mjs
 * Revisa en varios tamaños: errores de consola, nada se sale de la pantalla, enlaces internos,
 * imágenes, filtros de la galería, visor, menú, mapa y el mensaje de WhatsApp del cotizador.
 * Al final mide LCP y CLS del inicio en un celular simulado (CPU 4x más lenta y 4G lento).
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from './servir.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const aqui = dirname(fileURLToPath(import.meta.url));
const server = await servir(join(aqui, '../dist'), 0);
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});

let fallas = 0;
const ok = (cond, msg) => {
  if (cond) console.log(`  ✓ ${msg}`);
  else {
    fallas++;
    console.log(`  ✗ ${msg}`);
  }
};

async function pagina(ancho, alto) {
  const movil = ancho < 900;
  const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, isMobile: movil, hasTouch: movil, reducedMotion: 'reduce' });
  // Nada sale a internet: el mapa de Google y WhatsApp se cortan aquí.
  await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
  const p = await ctx.newPage();
  p.errores = [];
  // Los 404 se revisan por respuesta (la página 404 misma responde 404 a propósito).
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_FAILED|net::/.test(m.text()) && p.errores.push(m.text()));
  p.on('response', (r) => r.status() >= 400 && r.request().resourceType() !== 'document' && p.errores.push(`${r.status()} ${r.url()}`));
  p.on('pageerror', (e) => p.errores.push(String(e)));
  return p;
}

async function recorrer(p) {
  await p.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
  await p.waitForLoadState('networkidle');
}

/** Elementos que se salen del ancho de la pantalla (fuera de los carruseles con scroll propio). */
const salidos = (p) =>
  p.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const conScroll = (el) => {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const ox = getComputedStyle(a).overflowX;
        if (ox === 'auto' || ox === 'scroll' || ox === 'hidden') return true;
      }
      return false;
    };
    return [...document.querySelectorAll('body *')]
      .filter((el) => {
        if (el.closest('dialog:not([open]), [hidden], .sr-only, svg, .saltar, .menu')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > w + 1 || r.left < -1) && !conScroll(el);
      })
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} → ${Math.round(el.getBoundingClientRect().right)}px`);
  });

const RUTAS = ['/', '/artistas/oscar-bautista/', '/no-existe/'];
const TAMANOS = [
  [320, 640],
  [375, 667],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
];

console.log('\n▸ Diseño en cada tamaño');
for (const [w, h] of TAMANOS) {
  for (const ruta of RUTAS) {
    const p = await pagina(w, h);
    await p.goto(BASE + ruta, { waitUntil: 'networkidle' });
    await recorrer(p);
    const fuera = await salidos(p);
    const anchoDoc = await p.evaluate(() => document.documentElement.scrollWidth);
    if (anchoDoc > w) fuera.unshift(`página de ${anchoDoc}px`);
    const rotas = await p.$$eval('img[src]', (imgs) => imgs.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.currentSrc || i.src));
    ok(!fuera.length && !rotas.length && !p.errores.length, `${w}×${h} ${ruta}${fuera.length ? ` · se sale: ${fuera.join(', ')}` : ''}${rotas.length ? ` · imágenes rotas: ${rotas.join(', ')}` : ''}${p.errores.length ? ` · errores: ${p.errores.join(' | ')}` : ''}`);
    await p.context().close();
  }
}

console.log('\n▸ Enlaces internos y anclas');
{
  const p = await pagina(390, 844);
  const vistos = new Set();
  for (const ruta of RUTAS.slice(0, 2)) {
    await p.goto(BASE + ruta);
    const enlaces = await p.$$eval('a[href]', (as) => as.map((a) => a.href));
    for (const href of enlaces) {
      const u = new URL(href);
      if (u.origin !== BASE) continue;
      const clave = u.pathname + u.hash;
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      const r = await p.request.get(BASE + u.pathname);
      let bien = r.status() === 200;
      if (bien && u.hash) {
        const html = await r.text();
        bien = html.includes(`id="${u.hash.slice(1)}"`);
      }
      if (!bien) ok(false, `${ruta} → ${clave} (${r.status()})`);
    }
    const wa = await p.$$eval('a[href^="https://wa.me/"]', (as) => as.map((a) => a.href));
    ok(wa.length > 0 && wa.every((h) => h.startsWith('https://wa.me/523112373449?text=')), `${ruta}: ${wa.length} botones de WhatsApp con mensaje armado`);
    const h1 = await p.$$eval('h1', (x) => x.length);
    ok(h1 === 1, `${ruta}: un solo h1`);
    const sinAlt = await p.$$eval('img:not([alt])', (x) => x.length);
    ok(sinAlt === 0, `${ruta}: todas las imágenes tienen alt`);
  }
  ok(vistos.size > 10, `${vistos.size} enlaces internos responden y sus anclas existen`);
  const no = await p.request.get(`${BASE}/no-existe/`);
  ok(no.status() === 404 && (await no.text()).includes('Esta página no existe'), '404 propia');
  await p.context().close();
}

console.log('\n▸ Galería: filtros y visor');
{
  const p = await pagina(390, 844);
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const visibles = () => p.$$eval('[data-galeria] .pz:not(.pz-hueco):not([hidden])', (x) => x.length);
  ok((await visibles()) === 5, 'arranca con 5 trabajos reales');
  await p.click('[data-filtro="estilo"][data-valor="neotradicional"]');
  ok((await visibles()) === 4 && (await p.textContent('[data-cuenta]')) === '4', 'filtro Neotradicional → 4');
  ok((await p.getAttribute('[data-filtro="estilo"][data-valor="neotradicional"]', 'aria-pressed')) === 'true', 'el chip activo queda marcado (aria-pressed)');
  await p.click('[data-filtro="estilo"][data-valor="blackwork"]');
  ok((await visibles()) === 0 && (await p.isVisible('[data-vacio]')), 'filtro Blackwork → sin fotos y aviso de "pregúntanos"');
  await p.click('[data-ir-estilo="color"]');
  await p.waitForTimeout(300);
  ok((await visibles()) === 5 && (await p.getAttribute('[data-filtro="estilo"][data-valor="color"]', 'aria-pressed')) === 'true', 'la tarjeta "Full Color" filtra la galería');
  await p.click('[data-filtro="estilo"][data-valor=""]');
  await p.click('[data-galeria] [data-pieza] >> nth=0');
  ok(await p.isVisible('[data-visor]'), 'el visor abre al tocar una foto');
  ok((await p.textContent('[data-visor-n]')) === '1 / 5', 'contador 1 / 5');
  await p.keyboard.press('ArrowRight');
  ok((await p.textContent('[data-visor-n]')) === '2 / 5', 'flecha derecha → 2 / 5');
  await p.click('[data-visor-ant]');
  ok((await p.textContent('[data-visor-n]')) === '1 / 5', 'botón anterior → 1 / 5');
  await p.keyboard.press('Escape');
  ok(!(await p.isVisible('[data-visor]')), 'Esc cierra el visor');
  await p.context().close();
}

console.log('\n▸ Menú y mapa');
{
  const p = await pagina(390, 844);
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.click('[data-menu-btn]');
  ok((await p.isVisible('[data-menu]')) && (await p.getAttribute('[data-menu-btn]', 'aria-expanded')) === 'true', 'el menú abre');
  await p.keyboard.press('Escape');
  ok(!(await p.isVisible('[data-menu]')), 'Esc cierra el menú');
  await p.click('[data-menu-btn]');
  await p.click('[data-menu] a[href$="#preguntas"]');
  await p.waitForTimeout(400);
  ok(!(await p.isVisible('[data-menu]')), 'tocar un enlace cierra el menú');
  await p.click('[data-mapa-btn]');
  ok((await p.getAttribute('[data-mapa] iframe', 'src'))?.startsWith('https://www.google.com/maps'), 'el mapa se carga solo al pedirlo');
  await p.context().close();
}

console.log('\n▸ Cotizador → WhatsApp');
{
  const p = await pagina(390, 844);
  await p.goto(BASE + '/#cotiza', { waitUntil: 'networkidle' });
  // window.open falso: guarda la URL en vez de abrir WhatsApp.
  await p.evaluate(() => {
    window.__abierto = null;
    window.open = (u) => ((window.__abierto = u), {});
  });
  await p.click('form[data-cotiza] button[type=submit]');
  ok((await p.$$eval('.campo-err', (x) => x.length)) === 6 && (await p.isVisible('[data-error]')), 'enviar vacío marca los 6 datos que faltan');
  ok((await p.evaluate(() => document.activeElement.name)) === 'nombre', 'el foco va al primer dato que falta');
  await p.fill('#c-nombre', 'Ana');
  await p.fill('#c-idea', 'Un colibrí neotradicional con flores');
  await p.selectOption('#c-zona', 'Antebrazo');
  await p.fill('input[name=alto]', '15');
  await p.check('input[name=color][value="A color"]', { force: true });
  await p.check('input[name=ciudad][value="Guadalajara"]', { force: true });
  ok((await p.$$eval('.campo-err', (x) => x.length)) === 0, 'al llenar se quitan los errores');
  const prev = await p.textContent('[data-prev]');
  ok(prev.includes('Nombre: Ana') && prev.includes('Tamaño: 15 cm aprox.') && prev.includes('Ciudad: Guadalajara'), 'la vista previa refleja lo escrito');
  await p.click('form[data-cotiza] button[type=submit]');
  const url = await p.evaluate(() => window.__abierto);
  const texto = url ? decodeURIComponent(url.split('?text=')[1]) : '';
  ok(url?.startsWith('https://wa.me/523112373449?text='), 'abre WhatsApp del estudio');
  ok(
    ['*Nombre:* Ana', '*Idea:* Un colibrí neotradicional con flores', '*Zona:* Antebrazo', '*Tamaño:* 15 cm aprox.', '*Color:* A color', '*Ciudad:* Guadalajara'].every((x) => texto.includes(x)),
    'el mensaje lleva todos los datos',
  );
  await p.reload({ waitUntil: 'networkidle' });
  ok((await p.inputValue('#c-nombre')) === 'Ana', 'lo escrito se conserva si recargan la página');
  await p.context().close();
}

console.log('\n▸ Velocidad en celular (CPU 4x, 4G lento)');
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  await ctx.route((url) => !url.href.startsWith(BASE), (r) => r.abort());
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime))).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__cls += e.value))).observe({ type: 'layout-shift', buffered: true });
  });
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const { lcp, cls, bytes } = await p.evaluate(() => ({
    lcp: window.__lcp,
    cls: window.__cls,
    bytes: performance.getEntriesByType('resource').reduce((a, r) => a + (r.transferSize || 0), performance.getEntriesByType('navigation')[0].transferSize || 0),
  }));
  ok(lcp < 2500, `LCP ${Math.round(lcp)} ms (meta < 2500)`);
  ok(cls < 0.1, `CLS ${cls.toFixed(3)} (meta < 0.1)`);
  console.log(`  · ${Math.round(bytes / 1024)} KB transferidos en la primera vista`);
  await ctx.close();
}

await browser.close();
server.close();
console.log(fallas ? `\n✗ ${fallas} prueba(s) fallaron\n` : '\n✓ Todo bien\n');
process.exit(fallas ? 1 : 0);
