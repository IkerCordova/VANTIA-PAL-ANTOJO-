/**
 * Genera la página de CHON como HTML estático a partir de los datos reales:
 *   src/content/menu.ts        carta, precios, salsas, extras
 *   src/content/restaurante.ts contacto, sucursales, reservaciones
 *   fotos/creditos.json        autor y licencia de cada fotografía
 *
 *   node --no-warnings artefacto/construir.mjs [--docs]
 *
 * Escribe artefacto/dist/index.html (para el artefacto de Claude) y
 * artefacto/dist/pagina.html (documento completo para GitHub Pages),
 * y copia las fotos optimizadas a artefacto/dist/fotos.
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { CATEGORIAS, SALSAS, EXTRAS, NOTA_GRAMAJES } = await import(path.join(raiz, 'src/content/menu.ts'));
const { RESTAURANTE } = await import(path.join(raiz, 'src/content/restaurante.ts'));
const CREDITOS = JSON.parse(await readFile(path.join(raiz, 'fotos/creditos.json'), 'utf8'));
const dist = path.join(raiz, 'artefacto/dist');

/* ───────── utilidades ───────── */
const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mx = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
const $ = (n) => `$${mx.format(n)}`;
const minimo = (p) => (p.variantes ? Math.min(...p.variantes.opciones.map((o) => o.precio)) : p.precio);
const varios = (p) => new Set(p.variantes?.opciones.map((o) => o.precio)).size > 1;
const etiquetaPrecio = (p) => (minimo(p) === undefined ? '' : `${varios(p) ? 'desde ' : ''}${$(minimo(p))}`);
const ALIAS = { 'box-personal': 'chon-box', 'box-pareja': 'chon-box', 'box-mix': 'chon-box', 'box-amigos': 'chon-box' };
/** Id del archivo de foto de un platillo (propio, compartido o de referencia), o null. */
const foto = (id) => (CREDITOS[id] ? id : CREDITOS[ALIAS[id]] ? ALIAS[id] : null);
const propia = (id) => !!CREDITOS[foto(id)]?.propia;
const creditoDe = (id) => {
  const c = CREDITOS[foto(id)];
  if (!c) return '';
  return c.propia ? `Foto: ${c.autor}` : `Foto de referencia: ${c.autor} · ${c.licencia}`;
};
/** 523112031030 → 311 203 1030 */
const telVisible = (n) => String(n).replace(/\D/g, '').slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
const enlaceWa = (n) => `https://wa.me/${String(n).replace(/\D/g, '')}`;
const R = RESTAURANTE;
// En el sitio público (mostrarPendientes: false) los datos que faltan simplemente no se muestran.
const pendiente = (campo) => (R.mostrarPendientes ? `<span class="pend">${esc(campo)} por confirmar</span>` : '');

const FLAMA = `<svg class="flama" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 1.8c.4 3-1.3 4.6-2.9 6.3C8 9.9 6.4 11.7 6.4 14.6A5.6 5.6 0 0 0 12 20.2a5.6 5.6 0 0 0 5.6-5.6c0-2.2-1-3.7-2-5 .1 1.4-.4 2.6-1.5 3.1.6-3.4-.4-7.4-1.5-10.9Z"/></svg>`;

const PLATOS = CATEGORIAS.flatMap((c) => c.platillos.map((p) => ({ ...p, cat: c.nombre, catId: c.id, catNota: c.nota })));
const DESTACADOS = PLATOS.filter((p) => p.destacado);

/* ───────── piezas de la carta ───────── */
function img(id, alt, clase, tam = '(min-width: 900px) 160px, 96px') {
  const f = foto(id);
  if (!f) return `<span class="${clase} sin-foto" aria-hidden="true"></span>`;
  return `<img class="${clase}" src="fotos/${f}-m.webp" srcset="fotos/${f}-s.webp 420w, fotos/${f}-m.webp 900w, fotos/${f}.webp 1600w" sizes="${tam}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
}

function filaPlato(p) {
  const buscar = [p.nombre, p.descripcion, p.cat, p.grupo, ...(p.ingredientes ?? []), ...(p.incluye ?? []),
    ...(p.variantes?.opciones.map((o) => `${o.nombre} ${o.detalle ?? ''}`) ?? []), ...(p.elecciones?.flatMap((e) => e.opciones) ?? [])]
    .filter(Boolean).join(' ');
  const opciones = p.variantes?.opciones.length ?? 0;
  const meta = [p.presentacion, opciones > 1 ? `${opciones} opciones` : null, p.salsas ? `${SALSAS.length} salsas` : null].filter(Boolean).join(', ');
  return `<li class="item" data-buscar="${esc(buscar)}">
  <a class="plato" href="#platillo-${p.id}" data-id="${p.id}">
    ${img(p.id, p.nombre, 'plato-foto')}
    <span class="plato-txt">
      <span class="plato-nom">${esc(p.nombre)}${p.destacado ? FLAMA : ''}</span>
      ${p.etiqueta ? `<span class="plato-etq">${esc(p.etiqueta)}</span>` : ''}
      ${p.descripcion ? `<span class="plato-desc">${esc(p.descripcion)}</span>` : p.incluye ? `<span class="plato-desc">${esc(p.incluye.join(', '))}</span>` : ''}
      ${meta ? `<span class="plato-meta">${esc(meta)}</span>` : ''}
    </span>
    <span class="plato-precio">${varios(p) ? '<small>desde</small>' : ''}${minimo(p) !== undefined ? $(minimo(p)) : ''}</span>
  </a>
</li>`;
}

function bloqueCategoria(c) {
  if (c.id === 'combos') {
    return `<section class="cat" id="${c.id}" data-cat="${c.id}">
  <h3 class="cat-tit">${esc(c.nombre)}</h3>
  ${c.bajada ? `<p class="cat-nota">${esc(c.bajada)}</p>` : ''}
  <ul class="combos">${c.platillos
    .map(
      (p) => `<li class="item" data-buscar="${esc([p.nombre, ...(p.incluye ?? [])].join(' '))}"><a class="combo" href="#platillo-${p.id}" data-id="${p.id}">
      ${img(p.id, p.nombre, 'combo-foto', '(min-width: 900px) 30vw, 92vw')}
      <span class="combo-nom">${esc(p.nombre)}</span>
      <span class="combo-lista">${(p.incluye ?? []).map((x) => `<span>${esc(x)}</span>`).join('')}</span>
      <span class="combo-precio">${$(p.precio)}</span></a></li>`,
    )
    .join('')}</ul>
</section>`;
  }
  if (c.id === 'chon-box') {
    return `<section class="cat" id="${c.id}" data-cat="${c.id}">
  <h3 class="cat-tit">${esc(c.nombre)}</h3>
  ${c.bajada ? `<p class="cat-nota">${esc(c.bajada)}</p>` : ''}
  <div class="box-wrap">
  <div class="box-foto">${img('chon-box', 'CHON Box con hamburguesas, boneless y papas a la francesa', 'box-img', '(min-width: 1000px) 38vw, 92vw')}</div>
  <ul class="combos boxes">${c.platillos
    .map(
      (p) => `<li class="item" data-buscar="${esc([p.nombre, 'box para llevar', ...(p.incluye ?? [])].join(' '))}"><a class="combo" href="#platillo-${p.id}" data-id="${p.id}">
      <span class="combo-nom">${esc(p.nombre.replace('Box ', ''))}</span>
      <span class="box-pers">${esc(p.presentacion ?? '')}</span>
      <span class="combo-lista">${(p.incluye ?? []).map((x) => `<span>${esc(x)}</span>`).join('')}</span>
      <span class="combo-precio">${$(p.precio)}</span></a></li>`,
    )
    .join('')}</ul>
  </div>
</section>`;
  }
  const grupos = [];
  for (const p of c.platillos) {
    const g = p.grupo ?? '';
    const ult = grupos.at(-1);
    if (ult && ult.g === g) ult.ps.push(p);
    else grupos.push({ g, ps: [p] });
  }
  const normales = (ps) => ps.filter((p) => p.id !== 'charola-chon');
  const charola = c.platillos.find((p) => p.id === 'charola-chon');
  return `<section class="cat" id="${c.id}" data-cat="${c.id}">
  <h3 class="cat-tit">${esc(c.nombre)}</h3>
  ${c.nota ? `<p class="cat-nota">${esc(c.nota)}</p>` : ''}
  ${grupos
    .map(
      ({ g, ps }) => `${g ? `<h4 class="grupo">${esc(g)}</h4>` : ''}<ul class="platos">${normales(ps)
        .map((p) => filaPlato({ ...p, cat: c.nombre }))
        .join('')}</ul>`,
    )
    .join('')}
  ${
    charola
      ? `<div class="item charola" data-buscar="${esc(['Charola CHON', ...charola.incluye].join(' '))}"><a href="#platillo-charola-chon" data-id="charola-chon" class="charola-in">
      ${img('charola-chon', 'Charola CHON', 'charola-foto', '(min-width: 900px) 40vw, 92vw')}
      <span class="charola-txt"><span class="charola-nom">Charola CHON</span>
      <span class="charola-lista">${charola.incluye.map((x) => `<span>${esc(x)}</span>`).join('')}</span>
      <span class="charola-nota">${esc(charola.nota)}</span></span>
      <span class="charola-precio">${$(charola.precio)}</span></a></div>`
      : ''
  }
  ${
    c.id === 'snacks'
      ? `<div class="salsas"><p class="salsas-tit">Salsas</p><p class="salsas-lista">${SALSAS.map((s) => `<span>${esc(s)}</span>`).join('')}</p></div>`
      : ''
  }
</section>`;
}

/* ───────── datos para el detalle ───────── */
const DETALLE = Object.fromEntries(
  PLATOS.map((p) => [
    p.id,
    {
      n: p.nombre,
      c: p.cat,
      g: p.grupo ?? '',
      d: p.descripcion ?? '',
      p: etiquetaPrecio(p),
      pr: p.presentacion ?? '',
      i: p.ingredientes && p.ingredientes.length > 1 ? p.ingredientes : [],
      v: p.variantes ? { t: p.variantes.titulo, o: p.variantes.opciones.map((o) => [o.nombre + (o.detalle ? ` · ${o.detalle}` : ''), $(o.precio)]) } : null,
      e: (p.elecciones ?? []).filter((e) => e.opciones.length).map((e) => [e.titulo, e.opciones]),
      s: !!p.salsas,
      in: p.incluye ?? [],
      no: [p.catNota, p.nota].filter(Boolean),
      f: !!p.destacado,
      et: p.etiqueta ?? '',
      foto: foto(p.id),
      cr: creditoDe(p.id),
      gr: /\d\s?(g|kg)\b/.test(p.presentacion ?? '') || !!p.variantes?.opciones.some((o) => /kg/.test(o.nombre)),
    },
  ]),
);

/* ───────── contacto y sucursales ───────── */
const wa = R.contacto.whatsapp;
const suc = R.sucursales;
const canalReserva = R.reservaciones.endpoint ? 'endpoint' : wa ? 'whatsapp' : R.contacto.correo ? 'correo' : null;
const sucursalesHTML = suc
  .map((s, i) => {
    const maps = s.mapsUrl ?? (s.direccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([R.nombre, s.direccion, s.ciudad].filter(Boolean).join(', '))}` : null);
    const tel = s.telefono ?? R.contacto.telefono;
    return `<article class="suc">
  <h3 class="suc-nom">${esc(s.nombre ?? (suc.length > 1 ? `Sucursal ${i + 1}` : R.nombre))}</h3>
  <dl class="suc-datos">
    <div><dt>Dirección</dt><dd>${s.direccion ? esc([s.direccion, s.ciudad].filter(Boolean).join(', ')) : pendiente('Dirección')}</dd></div>
    ${s.horarios?.length || R.mostrarPendientes ? `<div><dt>Horario</dt><dd>${s.horarios?.length ? s.horarios.map((h) => `${esc(h.dias)}: ${esc(h.abre)} a ${esc(h.cierra)}`).join('<br>') : pendiente('Horario')}</dd></div>` : ''}
    <div><dt>Teléfono</dt><dd>${tel ? `<a href="tel:${esc(tel.replace(/[^\d+]/g, ''))}">${esc(tel)}</a>` : pendiente('Teléfono')}</dd></div>
    <div><dt>WhatsApp</dt><dd>${s.whatsapp ?? wa ? `<a href="${esc(enlaceWa(s.whatsapp ?? wa))}" target="_blank" rel="noopener">${esc(telVisible(s.whatsapp ?? wa))}</a>` : pendiente('WhatsApp')}</dd></div>
    ${s.notas ? `<div class="suc-ancho"><dt>El lugar</dt><dd>${esc(s.notas)}</dd></div>` : ''}
  </dl>
  ${maps ? `<a class="btn borde" href="${esc(maps)}" target="_blank" rel="noopener">Cómo llegar</a>` : ''}
</article>`;
  })
  .join('');

/* ───────── foto de portada ─────────
   Si existe fotos/web/redes.webp (una foto de las redes de CHON), va en la portada.
   Mientras no exista, se usa una mesa servida con bebidas. */
const FOTO_PORTADA = existsSync(path.join(raiz, 'fotos/web/redes.webp')) ? 'redes' : 'mesa';
const ALT_PORTADA = FOTO_PORTADA === 'redes' ? `Mesa de ${R.nombre} con camarones, tostada, fajitas, tacos y cervezas` : 'Mesa servida con aguachile, chicharrón de rib eye, tostadas y bebidas';
const srcsetPortada = `fotos/${FOTO_PORTADA}-m.webp 900w, fotos/${FOTO_PORTADA}.webp 1600w`;

/* ───────── página ───────── */
const REALES = ['cucaracha', 'fajitas-mixtas', 'tostada-de-nada', 'costillar-bbq', 'alitas', 'cajun', 'boneless'].filter((id) => propia(id));
const redesLinks = [
  R.redes.instagram ? `<a href="${esc(R.redes.instagram)}" target="_blank" rel="noopener">Instagram</a>` : '',
  R.redes.facebook ? `<a href="${esc(R.redes.facebook)}" target="_blank" rel="noopener">Facebook</a>` : '',
].filter(Boolean).join('');
const navCats = [...CATEGORIAS.map((c) => [c.id, c.nombre]), ['extras', 'Extras']];
const totalPlatos = PLATOS.length;

const contenido = `<title>Carta de ${esc(R.nombre)}</title>
<link rel="artifact-thumbnail" href="miniatura.jpg">
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="Carta 2026 de ${esc(R.nombre)}: aguachiles, ceviches, botanas de camarón, especialidades del mar, cortes, pizza, hamburguesas, alitas y combos.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&display=swap">
<style>
/* VOICE  occasion: the website of a coastal marisquería, confident, warm, plain-spoken
   IDEA   CHON's own printed carta: paper ground, heavy expanded heads with a red rule, condensed dish names, amber combo boxes
   PICTURE real photography: the aguachile full-bleed on the first screen, and a photo for every dish
   COLOUR paper #EFEBE3 ground, ink #17110D, chili red #C8261F leading, amber #F6A81C for combos
   TYPE   Archivo variable only: expanded black for heads and the wordmark, condensed for dish names, normal for text
   LAYOUT laptop: photo across the screen with the title card in its lower left; phone: photo on top, title card below */
:root{color-scheme:light;--papel:#efebe3;--papel2:#e5dfd3;--tinta:#17110d;--tinta2:#5d5249;--rojo:#c8261f;--rojo2:#a01b15;--ambar:#f6a81c;--linea:rgba(23,17,13,.15);--g:max(5vw,16px,env(safe-area-inset-left,0px));--gd:max(5vw,16px,env(safe-area-inset-right,0px));--cab:64px}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:calc(var(--cab) + 64px)}
body{margin:0;background:var(--papel);color:var(--tinta);font:400 17px/1.55 Archivo,"Helvetica Neue",Arial,sans-serif;font-stretch:100%;overflow-x:clip;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}
a{color:inherit}
h1,h2,h3,h4,p{margin:0}
.ancho{padding-left:var(--g);padding-right:var(--gd)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 22px;border-radius:999px;font:700 15px/1 Archivo,sans-serif;font-stretch:100%;text-decoration:none;border:1.5px solid transparent;cursor:pointer;transition:background .25s,color .25s,border-color .25s}
.btn.rojo{background:var(--rojo);color:#fff}.btn.rojo:hover{background:var(--rojo2)}
.btn.tinta{background:var(--tinta);color:var(--papel)}.btn.tinta:hover{background:#000}
.btn.borde{border-color:currentColor;background:transparent}.btn.borde:hover{background:var(--tinta);color:var(--papel);border-color:var(--tinta)}
:focus-visible{outline:2px solid var(--rojo);outline-offset:3px}
.flama{width:.62em;height:.62em;fill:var(--rojo);display:inline-block;vertical-align:.08em;margin-left:.3em}
.pend{color:var(--tinta2);font-style:italic}

/* Entrada: CHON y su logo sobre papel; el papel se levanta y deja la portada */
.intro{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:var(--papel);clip-path:inset(0 0 0 0);cursor:pointer}
.intro-in{display:grid;justify-items:center;gap:6px}
.intro-logo{width:min(40vw,210px);height:auto;animation:enciende 1.1s cubic-bezier(.2,.8,.2,1) both}
.intro-marca{display:flex;font:900 clamp(72px,17vw,190px)/.86 Archivo,sans-serif;font-stretch:125%;letter-spacing:-.02em;color:var(--tinta);overflow:hidden;padding-bottom:.04em}
.intro-marca span{display:inline-block;animation:letra .9s cubic-bezier(.2,.8,.2,1) both}
.intro-sub{font-weight:600;font-size:16px;color:var(--tinta2);animation:sube .9s .55s cubic-bezier(.2,.8,.2,1) both}
.intro-saltar{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);font-size:13px;font-weight:600;color:var(--tinta2);opacity:0;animation:aparece .6s 1.2s both}
@keyframes enciende{0%{opacity:0;transform:scale(.6) rotate(-14deg);filter:brightness(1.8) saturate(.4)}55%{opacity:1;transform:scale(1.06) rotate(3deg);filter:brightness(1.25)}100%{transform:none;filter:none}}
@keyframes letra{from{transform:translateY(105%)}to{transform:none}}
@keyframes aparece{to{opacity:1}}
@keyframes baja{from{transform:translateY(-100%)}to{transform:none}}
@keyframes asienta{from{transform:scale(1.08)}to{transform:none}}
body.entra .cab{animation:baja .8s .15s cubic-bezier(.2,.8,.2,1) both}
@keyframes acerca{from{transform:scale(1.14)}to{transform:none}}
@keyframes linea{from{transform:translateY(108%)}to{transform:none}}
@keyframes velo{from{opacity:0}to{opacity:1}}
body.entra .portada-foto{animation:acerca 2.4s cubic-bezier(.16,.84,.24,1) both}
body.entra .portada-velo{animation:velo 1.2s .1s ease-out both}
body.entra .portada-lugar{animation:sube .9s .35s cubic-bezier(.2,.8,.2,1) both}
body.entra .portada h1 .ln>span{animation:linea 1.05s cubic-bezier(.2,.8,.2,1) both}
body.entra .portada h1 .ln:nth-child(1)>span{animation-delay:.45s}
body.entra .portada h1 .ln:nth-child(2)>span{animation-delay:.57s}
body.entra .portada-sub{animation:sube .9s .8s cubic-bezier(.2,.8,.2,1) both}
body.entra .portada .acciones{animation:sube .9s .92s cubic-bezier(.2,.8,.2,1) both}
body.entra .portada-datos li{animation:sube .8s cubic-bezier(.2,.8,.2,1) both}
body.entra .portada-datos li:nth-child(1){animation-delay:1.05s}
body.entra .portada-datos li:nth-child(2){animation-delay:1.12s}
body.entra .portada-datos li:nth-child(3){animation-delay:1.19s}
body.entra .portada-datos li:nth-child(4){animation-delay:1.26s}
body.entra .repetir{animation:aparece .8s 1.3s both}
.repetir{position:absolute;top:20px;right:var(--gd);z-index:3;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px 0 14px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(13,10,8,.42);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font:700 14px/1 Archivo,sans-serif;cursor:pointer;transition:background .25s,border-color .25s}
.repetir:hover{background:rgba(13,10,8,.7);border-color:#fff}
.repetir svg{width:17px;height:17px}
.pie-repetir{display:inline-flex;align-items:center;gap:8px;background:none;border:0;padding:0;color:#fff;font:700 13.5px Archivo,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.pie-repetir svg{width:15px;height:15px}
@keyframes sube{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}

/* Cabecera */
.cab{position:sticky;top:0;z-index:40;background:var(--papel);border-bottom:1px solid var(--linea)}
.cab-in{height:var(--cab);display:flex;align-items:center;justify-content:space-between;gap:16px}
.marca{display:flex;align-items:center;gap:10px;text-decoration:none}
.marca img{width:40px;height:40px}
.marca span{font:900 26px/1 Archivo,sans-serif;font-stretch:125%;letter-spacing:-.01em}
.cab nav{display:flex;gap:26px;font-weight:600;font-size:15px}
.cab nav a{text-decoration:none;padding:6px 0;border-bottom:2px solid transparent}
.cab nav a:hover{border-color:var(--rojo)}
.cab .btn{min-height:40px;padding:0 18px}

/* Portada */
.portada{position:relative;overflow:hidden;background:#0d0a08;color:#fff;height:max(620px,calc(100svh - var(--cab)));max-height:1000px;display:flex;flex-direction:column;justify-content:flex-end}
.portada-foto{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;transform-origin:62% 40%}
.portada-velo{position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,8,6,.96) 0%,rgba(10,8,6,.78) 26%,rgba(10,8,6,.28) 56%,rgba(10,8,6,0) 76%),linear-gradient(90deg,rgba(10,8,6,.62) 0%,rgba(10,8,6,0) 58%)}
.portada-in{position:relative;z-index:2}
.portada-lugar{display:flex;align-items:center;gap:8px;font-weight:600;font-size:15px;color:rgba(255,255,255,.82)}
.portada-lugar svg{width:16px;height:16px;color:var(--ambar);flex:none}
.portada h1{margin-top:14px;font:900 clamp(42px,6.6vw,104px)/.9 Archivo,sans-serif;font-stretch:125%;letter-spacing:-.025em;text-transform:uppercase}
.portada h1 .ln{display:block;overflow:hidden;padding-bottom:.06em;margin-bottom:-.06em}
.portada h1 .ln>span{display:block}
.portada h1 .ln:nth-child(2){color:var(--ambar)}
.portada-sub{margin-top:20px;max-width:50ch;font-size:clamp(16px,1.35vw,19px);line-height:1.5;color:rgba(255,255,255,.86)}
.acciones{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
.portada .btn.borde{color:#fff}
.portada .btn.borde:hover{background:#fff;color:var(--tinta);border-color:#fff}
.portada-datos{position:relative;z-index:2;list-style:none;margin:clamp(28px,4vw,48px) 0 0;padding-top:18px;padding-bottom:22px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px 28px;border-top:1px solid rgba(255,255,255,.18)}
.portada-datos li{display:grid;gap:4px;font-size:15px;color:#fff}
.portada-datos small{font-size:13px;font-weight:700;color:rgba(255,255,255,.58)}
.portada-datos a{text-decoration:none}
.portada-datos a:hover{text-decoration:underline}

/* Banda: con flama */
.flama-banda{background:var(--rojo);color:#fff;padding-block:clamp(48px,7vw,96px)}
.en-chon{background:var(--tinta);color:var(--papel);padding-block:clamp(48px,7vw,96px)}
.en-chon .banda-cab p{color:#cfc6ba}
.redes-links{display:flex;gap:10px}
.redes-links a{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border:1.5px solid var(--papel);border-radius:999px;font-weight:700;font-size:15px;text-decoration:none}
.redes-links a:hover{background:var(--papel);color:var(--tinta)}
.mosaico{list-style:none;margin:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.real{display:block;text-decoration:none}
.real-img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;transition:transform .6s,filter .6s}
.real:hover .real-img{transform:scale(1.03);filter:brightness(1.06)}
.real{overflow:hidden}
.real-txt{display:flex;justify-content:space-between;gap:12px;padding-top:10px;font:700 19px/1.15 Archivo,sans-serif;font-stretch:80%}
.real-txt b{white-space:nowrap;font-stretch:87%;font-variant-numeric:tabular-nums}
.box-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:18px;margin-top:22px;align-items:start}
.box-foto{position:sticky;top:calc(var(--cab) + 76px)}
.box-img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;object-position:50% 35%}
.combos.boxes{grid-template-columns:repeat(2,minmax(0,1fr));margin:0}
.real-box .real-img{object-position:50% 12%}
.boxes .combo{background:#fff;border:2px solid var(--rojo)}
.box-pers{font-weight:700;font-size:14px;color:var(--rojo2);margin-top:4px}
.suc-ancho{grid-column:1/-1}
.banda-cab{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:16px 32px;margin-bottom:28px}
.banda-cab h2{font:900 clamp(34px,5vw,64px)/.95 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:-.015em}
.banda-cab p{max-width:40ch;color:#ffe3df}
.flechas{display:flex;gap:8px}
.flechas button{width:48px;height:48px;border-radius:50%;border:1.5px solid #fff;background:transparent;color:#fff;font-size:20px;cursor:pointer}
.flechas button:hover{background:#fff;color:var(--rojo)}
.carrusel{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;padding-left:var(--g);padding-right:var(--gd);scroll-padding-left:var(--g);scrollbar-width:none}
.carrusel::-webkit-scrollbar{display:none}
.destacado{flex:0 0 clamp(250px,26vw,340px);scroll-snap-align:start;background:var(--papel);color:var(--tinta);text-decoration:none;display:flex;flex-direction:column}
.destacado img{width:100%;aspect-ratio:4/5;object-fit:cover;transition:transform .6s}
.destacado-foto{overflow:hidden}
.destacado:hover img{transform:scale(1.04)}
.destacado-txt{display:flex;justify-content:space-between;gap:12px;padding:14px 16px 16px}
.destacado-nom{font:700 21px/1.1 Archivo,sans-serif;font-stretch:78%}
.destacado-cat{display:block;font-size:13px;color:var(--tinta2);margin-top:4px}
.destacado-precio{font:700 20px/1.1 Archivo,sans-serif;font-stretch:87%;white-space:nowrap;font-variant-numeric:tabular-nums}

/* Carta */
.carta{padding-block:clamp(56px,8vw,112px) 0}
.carta-cab{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:16px 40px;margin-bottom:28px}
.carta-cab h2{font:900 clamp(48px,8vw,104px)/.9 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:-.02em}
.carta-cab p{max-width:44ch;color:var(--tinta2)}
.barra{position:sticky;top:var(--cab);z-index:30;background:var(--papel);border-block:1px solid var(--linea);display:flex;align-items:center;gap:14px;padding-block:10px}
.buscar{flex:0 0 auto;display:flex;align-items:center;gap:8px;border:1.5px solid var(--tinta);border-radius:999px;padding:0 14px;height:42px;width:min(280px,42vw)}
.buscar svg{width:16px;height:16px;flex:none}
.buscar input{border:0;background:transparent;font:500 16px Archivo,sans-serif;width:100%;outline:none;color:var(--tinta)}
.cats{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1;-webkit-mask-image:linear-gradient(90deg,#000 90%,transparent)}
.cats::-webkit-scrollbar{display:none}
.cats a{flex:none;text-decoration:none;font-weight:600;font-size:14.5px;padding:9px 13px;border-radius:999px;color:var(--tinta2);white-space:nowrap}
.cats a:hover{color:var(--tinta)}
.cats a.activa{background:var(--tinta);color:var(--papel)}
.resultado{padding-block:18px 0;font-weight:600;color:var(--tinta2)}
.cat{padding-block:clamp(44px,6vw,80px) 0}
.cat-tit{font:900 clamp(30px,4.2vw,52px)/1 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:-.015em;padding-bottom:14px;border-bottom:5px solid var(--rojo);display:inline-block}
.cat-nota{margin-top:14px;color:var(--tinta2);max-width:60ch}
.grupo{font:800 18px/1 Archivo,sans-serif;font-stretch:112%;text-transform:uppercase;color:var(--rojo);margin:30px 0 4px}
.platos{list-style:none;margin:18px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:48px}
.plato{display:grid;grid-template-columns:112px minmax(0,1fr) auto;gap:18px;align-items:start;padding:18px 0;border-bottom:1px solid var(--linea);text-decoration:none}
.plato-foto{width:112px;height:112px;object-fit:cover;background:var(--papel2)}
.sin-foto{display:block;width:112px;height:112px;background:var(--papel2)}
.plato-nom{display:block;font:700 23px/1.1 Archivo,sans-serif;font-stretch:76%;letter-spacing:-.005em}
.plato:hover .plato-nom{color:var(--rojo)}
.plato-etq{display:inline-block;margin-top:6px;font-size:13px;font-weight:700;color:var(--rojo)}
.plato-desc{display:block;margin-top:6px;font-size:15.5px;line-height:1.45;color:var(--tinta2)}
.plato-meta{display:block;margin-top:8px;font-size:13.5px;font-weight:600;color:var(--tinta)}
.plato-precio{font:700 22px/1.1 Archivo,sans-serif;font-stretch:87%;white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums}
.plato-precio small{display:block;font-size:12px;font-weight:600;color:var(--tinta2);font-stretch:100%}
.charola{margin-top:28px}
.charola-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) auto;gap:28px;align-items:center;border:5px solid var(--rojo);padding:18px;text-decoration:none;background:#f6f3ec}
.charola-foto{width:100%;aspect-ratio:4/3;object-fit:cover}
.charola-nom{display:block;font:900 clamp(30px,3.4vw,44px)/1 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase}
.charola-lista{display:grid;gap:4px;margin-top:14px;font-size:16px}
.charola-nota{display:block;margin-top:12px;font-size:14px;color:var(--tinta2)}
.charola-precio{font:800 40px/1 Archivo,sans-serif;font-stretch:87%;padding-right:12px}
.combos{list-style:none;margin:22px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.combo{display:flex;flex-direction:column;height:100%;background:var(--ambar);text-decoration:none;padding:14px 14px 18px}
.combo-foto{width:100%;aspect-ratio:3/2;object-fit:cover}
.combo-nom{font:900 34px/1 Archivo,sans-serif;font-stretch:118%;text-transform:uppercase;color:var(--rojo2);margin-top:16px}
.combo-lista{display:grid;align-content:start;gap:3px;margin-top:10px;font-size:15.5px;flex:1}
.combo-precio{align-self:flex-start;margin-top:16px;background:var(--tinta);color:#fff;font:800 24px/1 Archivo,sans-serif;font-stretch:87%;padding:10px 16px;border-radius:10px}
.salsas{margin-top:28px;border-top:5px solid var(--rojo);padding-top:16px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:20px;align-items:baseline}
.salsas-tit{font:900 22px/1 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;color:var(--rojo)}
.salsas-lista{display:flex;flex-wrap:wrap;gap:8px 22px;font:700 19px/1.2 Archivo,sans-serif;font-stretch:80%}
.extras{width:100%;border-collapse:collapse;margin-top:18px;font-size:16px}
.extras-wrap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:40px}
.extra{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-bottom:1px solid var(--linea)}
.extra b{font-weight:600}.extra small{color:var(--tinta2);font-size:14px;margin-left:8px}
.extra span:last-child{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.pie-carta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;padding-block:40px;font-size:14px;color:var(--tinta2)}
.vacio{padding-block:40px;font-size:19px}
.item[hidden],.cat[hidden]{display:none!important}

/* Sucursales y reservación */
.franja{background:var(--tinta);color:var(--papel);padding-block:clamp(56px,8vw,104px)}
.franja h2{font:900 clamp(40px,6.4vw,92px)/.92 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:-.02em;margin-bottom:clamp(24px,3vw,40px)}
.reservar h2{font:900 clamp(36px,4.2vw,60px)/.95 Archivo,sans-serif;font-stretch:125%;text-transform:uppercase;letter-spacing:-.02em}
.franja-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:40px;align-items:start}
.franja p.intro-suc{color:#cfc6ba;max-width:34ch}
.suc{border-top:5px solid var(--rojo);padding-top:18px}
.suc-nom{font:800 32px/1 Archivo,sans-serif;font-stretch:112%}
.suc-datos{margin:18px 0 22px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 32px}
.suc-datos dt{font-size:14px;font-weight:700;color:#cfc6ba}
.suc-datos dd{margin:4px 0 0;font-size:17px}
.franja .pend{color:#a99f93}
.franja .btn.borde{color:var(--papel)}
.reservar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:640px}
.reservar-foto{width:100%;height:100%;object-fit:cover;object-position:72% 50%}
.reservar-form{padding:clamp(32px,5vw,72px) var(--gd) clamp(32px,5vw,72px) clamp(24px,4vw,64px)}
.reservar-form p.lead{margin-top:14px;color:var(--tinta2);max-width:44ch}
.campos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:28px}
.campo{display:grid;gap:6px}
.campo.ancho2{grid-column:1/-1}
.campo label{font-size:14px;font-weight:700}
.campo input,.campo select,.campo textarea{font:500 16px Archivo,sans-serif;color:var(--tinta);background:#f8f5ef;border:1.5px solid rgba(23,17,13,.35);border-radius:10px;padding:12px 14px;width:100%}
.campo input:focus,.campo select:focus,.campo textarea:focus{border-color:var(--rojo);outline:none}
.campo .err{font-size:13.5px;color:var(--rojo2);font-weight:600;min-height:1em}
.personas{display:flex;align-items:center;gap:10px}
.personas button{width:44px;height:44px;border-radius:50%;border:1.5px solid var(--tinta);background:transparent;font-size:20px;cursor:pointer}
.personas output{font-weight:800;font-size:20px;min-width:3.5ch;text-align:center}
.enviar{display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;margin-top:22px}
.enviar small{color:var(--tinta2);font-size:14px;max-width:34ch}
.estado{margin-top:24px;border-left:5px solid var(--rojo);padding:6px 0 6px 18px}
.estado pre{white-space:pre-wrap;font:500 14.5px/1.5 Archivo,sans-serif;background:#f8f5ef;border:1px solid var(--linea);padding:14px;margin:12px 0 0;overflow-x:auto}

/* Pie */
.pie{background:var(--rojo);color:#fff;padding-block:clamp(48px,7vw,88px) 28px}
.pie-marca{display:flex;align-items:center;gap:clamp(12px,2vw,28px)}
.pie-marca img{width:clamp(72px,10vw,140px);height:auto}
.pie-marca span{font:900 clamp(80px,17vw,230px)/.8 Archivo,sans-serif;font-stretch:125%;letter-spacing:-.03em}
.pie-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px;margin-top:44px;padding-top:24px;border-top:1px solid rgba(255,255,255,.35);font-size:15.5px}
.pie-cols h3{font-size:14px;font-weight:800;margin-bottom:10px;color:#ffd9d4}
.pie-cols a{text-decoration:none}.pie-cols a:hover{text-decoration:underline}
.pie .pend{color:#ffd9d4}
.pie details{margin-top:28px;font-size:14px;color:#ffe3df}
.pie summary{cursor:pointer;font-weight:700;color:#fff}
.creditos{columns:3 260px;column-gap:28px;margin-top:12px;padding:0;list-style:none}
.creditos li{break-inside:avoid;margin-bottom:6px}
.creditos a{color:#fff}
.pie-final{margin-top:28px;font-size:13.5px;color:#ffd9d4;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px}

/* Detalle de platillo */
dialog.det{padding:0;border:0;width:min(1100px,calc(100% - 32px));max-height:calc(100svh - 32px);background:var(--papel);color:var(--tinta);overflow:hidden}
dialog.det::backdrop{background:rgba(23,17,13,.7)}
.det-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);max-height:calc(100svh - 32px)}
.det-foto{position:relative;background:var(--papel2);min-height:300px}
.det-foto img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0}
.det-cred{position:absolute;left:12px;bottom:10px;right:12px;font-size:12px;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.7)}
.det-txt{overflow-y:auto;padding:28px clamp(22px,3vw,40px) 24px}
.det-cat{font-weight:700;font-size:14px;color:var(--rojo)}
.det-nom{font:800 clamp(32px,3.6vw,48px)/1 Archivo,sans-serif;font-stretch:88%;margin-top:8px;letter-spacing:-.01em}
.det-precio{font:800 34px/1 Archivo,sans-serif;font-stretch:87%;margin-top:16px;font-variant-numeric:tabular-nums}
.det-precio small{font-size:15px;font-weight:600;color:var(--tinta2);margin-left:10px;font-stretch:100%}
.det-desc{margin-top:14px;font-size:17px;color:var(--tinta2)}
.det-blq{margin-top:20px;border-top:1px solid var(--linea);padding-top:14px}
.det-blq h3{font-size:14px;font-weight:800;margin-bottom:8px}
.fichas{display:flex;flex-wrap:wrap;gap:6px}
.fichas span{border:1.5px solid var(--linea);border-radius:999px;padding:5px 12px;font-size:14.5px;font-weight:500}
.ops{display:grid}
.ops div{display:flex;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--linea)}
.ops div:last-child{border:0}
.ops b{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.det-nota{margin-top:16px;font-size:15px;border-left:4px solid var(--rojo);padding-left:12px}
.det-acc{display:flex;flex-wrap:wrap;gap:10px;margin-top:22px}
.det-gr{margin-top:14px;font-size:13px;color:var(--tinta2)}
.det-nav{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--linea);margin-top:22px;padding-top:14px}
.det-nav button,.det-cerrar{font:700 14.5px Archivo,sans-serif;background:transparent;border:0;cursor:pointer;color:var(--tinta);padding:6px 0}
.det-nav button:hover{color:var(--rojo)}
.det-cerrar{position:absolute;top:12px;right:12px;width:44px;height:44px;border-radius:50%;background:var(--papel);border:1.5px solid var(--tinta);font-size:20px;z-index:2}

@media (max-width:1000px){.box-wrap{grid-template-columns:minmax(0,1fr)}.box-foto{position:static}.platos{grid-template-columns:minmax(0,1fr)}.extras-wrap{grid-template-columns:repeat(2,minmax(0,1fr))}.cab nav{display:none}}
@media (max-width:760px){
  :root{--cab:58px}
  .portada{height:max(600px,calc(100svh - var(--cab)))}
  .portada-foto{object-position:30% 30%}
  .portada-velo{background:linear-gradient(0deg,rgba(10,8,6,.97) 0%,rgba(10,8,6,.85) 34%,rgba(10,8,6,.3) 62%,rgba(10,8,6,0) 80%)}
  .portada-lugar{font-size:14px}
  .portada-datos{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 18px;padding-bottom:18px}
  .portada-datos li:nth-child(n+3){display:none}
  .portada-datos li{font-size:14px}
  .repetir{top:14px;min-height:40px;padding:0 14px 0 12px;font-size:13px}
  .plato{grid-template-columns:84px minmax(0,1fr) auto;gap:14px}
  .plato-foto,.sin-foto{width:84px;height:84px}
  .plato-nom{font-size:21px}
  .charola-in{grid-template-columns:minmax(0,1fr)}
  .charola-precio{padding:0}
  .combos,.combos.boxes{grid-template-columns:minmax(0,1fr)}
  .mosaico{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .real-txt{font-size:16px;flex-direction:column;gap:2px}
  .salsas{grid-template-columns:minmax(0,1fr);gap:8px}
  .extras-wrap{grid-template-columns:minmax(0,1fr)}
  .franja-in,.reservar{grid-template-columns:minmax(0,1fr)}
  .det-in{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);height:calc(100svh - 32px)}
  .reservar-foto{height:280px}
  .reservar-form{padding:32px var(--gd) 48px var(--g)}
  .campos{grid-template-columns:minmax(0,1fr)}
  .suc-datos{grid-template-columns:minmax(0,1fr)}
  .pie-cols{grid-template-columns:minmax(0,1fr)}
  .det-foto{min-height:0;height:32svh}
  .buscar{width:44px;padding:0 13px}.buscar.abierta{width:min(240px,60vw)}
  .marca img{width:34px;height:34px}.marca span{font-size:23px}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
</style>

<div class="intro" id="intro" aria-hidden="true">
  <div class="intro-in">
    <img class="intro-logo" src="marca/logo.webp" alt="" width="210" height="210">
    <div class="intro-marca">${[...R.nombre].map((l, i) => `<span style="animation-delay:${(0.25 + i * 0.07).toFixed(2)}s">${esc(l)}</span>`).join('')}</div>
    <div class="intro-sub">Mariscos y botanas de camarón</div>
  </div>
  <p class="intro-saltar">Toca para entrar</p>
</div>

<header class="cab">
  <div class="cab-in ancho">
    <a class="marca" href="#inicio" data-repetir aria-label="${esc(R.nombre)}: volver al inicio y ver la entrada"><img src="marca/logo.webp" alt="" width="40" height="40"><span>${esc(R.nombre)}</span></a>
    <nav aria-label="Principal"><a href="#carta">Carta</a><a href="#flama">Con flama</a><a href="#sucursales">${suc.length > 1 ? 'Sucursales' : 'Ubicación'}</a><a href="#reservar">Reservaciones</a></nav>
    <a class="btn rojo" href="#reservar">Reservar</a>
  </div>
</header>

<main>
<section class="portada" id="inicio">
  <button type="button" class="repetir" data-repetir><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Ver la entrada</button>
  <img class="portada-foto" id="portada-foto" src="fotos/${FOTO_PORTADA}.webp" srcset="${srcsetPortada}" sizes="100vw" alt="${esc(ALT_PORTADA)}" fetchpriority="high">
  <div class="portada-velo" aria-hidden="true"></div>
  <div class="portada-in ancho">
    ${suc[0]?.direccion ? `<p class="portada-lugar"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>${esc(suc[0].direccion.split(',')[0])} · ${esc((suc[0].ciudad ?? '').split(',')[0])}</p>` : ''}
    <h1><span class="ln"><span>Mariscos</span></span><span class="ln"><span>para compartir</span></span></h1>
    <p class="portada-sub">Botanas de camarón, aguachiles, cortes y alitas, con cerveza fría y 12 pantallas para el partido.</p>
    <div class="acciones"><a class="btn rojo" href="#carta">Ver la carta</a><a class="btn borde" href="#reservar">Reservar mesa</a></div>
  </div>
  <ul class="portada-datos ancho">
    ${suc[0]?.direccion ? `<li><small>Dirección</small>${esc(suc[0].direccion)}</li>` : ''}
    ${wa ? `<li><small>WhatsApp</small><a href="${esc(enlaceWa(wa))}" target="_blank" rel="noopener">${esc(telVisible(wa))}</a></li>` : ''}
    <li><small>La carta</small>${totalPlatos} platillos, combos y boxes</li>
    <li><small>Para llevar</small>CHON Box desde ${$(205)}</li>
  </ul>
</section>

<section class="en-chon" id="en-chon" aria-labelledby="en-chon-t">
  <div class="banda-cab ancho">
    <h2 id="en-chon-t">Así se sirve en ${esc(R.nombre)}</h2>
    <p>Fotos de nuestras redes. Toca un platillo para ver su precio y lo que lleva.</p>
    ${redesLinks ? `<div class="redes-links">${redesLinks}</div>` : ''}
  </div>
  <ul class="mosaico ancho">
    ${REALES.map((id) => {
      const p = PLATOS.find((x) => x.id === id);
      return `<li><a class="real" href="#platillo-${id}" data-id="${id}">${img(id, p.nombre, 'real-img', '(min-width: 1000px) 24vw, 46vw')}<span class="real-txt"><span>${esc(p.nombre)}</span><b>${esc(etiquetaPrecio(p))}</b></span></a></li>`;
    }).join('')}
    ${propia('box-personal') ? `<li><a class="real real-box" href="#chon-box">${img('chon-box', 'CHON Box para llevar', 'real-img', '(min-width: 1000px) 24vw, 46vw')}<span class="real-txt"><span>CHON Box, para llevar</span><b>desde ${$(205)}</b></span></a></li>` : ''}
  </ul>
</section>

<section class="flama-banda" id="flama" aria-labelledby="flama-t">
  <div class="banda-cab ancho">
    <div><h2 id="flama-t">Los que llevan flama</h2></div>
    <p>En la carta impresa, la flama marca estos ${DESTACADOS.length} platillos.</p>
    <div class="flechas"><button type="button" id="flama-ant" aria-label="Anterior">←</button><button type="button" id="flama-sig" aria-label="Siguiente">→</button></div>
  </div>
  <div class="carrusel" id="carrusel" tabindex="0" aria-label="Platillos con flama">
    ${DESTACADOS.map(
      (p) => `<a class="destacado" href="#platillo-${p.id}" data-id="${p.id}">
      <span class="destacado-foto">${img(p.id, p.nombre, '', '(min-width: 900px) 340px, 70vw')}</span>
      <span class="destacado-txt"><span><span class="destacado-nom">${esc(p.nombre)}</span><span class="destacado-cat">${esc(p.cat)}</span></span><span class="destacado-precio">${esc(etiquetaPrecio(p))}</span></span>
    </a>`,
    ).join('')}
  </div>
</section>

<section class="carta" id="carta" aria-labelledby="carta-t">
  <div class="carta-cab ancho">
    <h2 id="carta-t">La carta</h2>
    <p>Precios en pesos mexicanos. Toca un platillo para ver la foto en grande, sus ingredientes y sus opciones.</p>
  </div>
  <div class="barra ancho">
    <label class="buscar" id="buscar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Buscar en la carta</span><input id="q" type="search" placeholder="Buscar: camarón, pulpo…" autocomplete="off"></label>
    <nav class="cats" id="cats" aria-label="Secciones de la carta">${navCats.map(([id, n]) => `<a href="#${id}" data-ir="${id}">${esc(n)}</a>`).join('')}</nav>
  </div>
  <div class="ancho">
    <p class="resultado" id="resultado" hidden></p>
    ${CATEGORIAS.map(bloqueCategoria).join('')}
    <section class="cat" id="extras" data-cat="extras">
      <h3 class="cat-tit">Extras</h3>
      <p class="cat-nota">Para sumar a cualquier platillo.</p>
      <div class="extras-wrap">${EXTRAS.map(
        (e) => `<div class="extra item" data-buscar="${esc(e.nombre)} extra"><span><b>${esc(e.nombre)}</b><small>${esc(e.presentacion)}</small></span><span>${$(e.precio)}</span></div>`,
      ).join('')}</div>
    </section>
    <p class="vacio" id="vacio" hidden>No está en la carta. Prueba con camarón, pulpo, aguachile o boneless.</p>
    <div class="pie-carta"><p>*${esc(NOTA_GRAMAJES)}</p><p>Los platillos con ${FLAMA} llevan flama en la carta impresa.</p></div>
  </div>
</section>

<section class="franja" id="sucursales" aria-labelledby="suc-t">
  <div class="ancho"><h2 id="suc-t">${suc.length > 1 ? 'Sucursales' : 'Visítanos'}</h2></div>
  <div class="franja-in ancho">
    <div><p class="intro-suc">Para comer ahí, al aire libre o para llevar.${R.mostrarPendientes && suc.some((x) => !x.horarios?.length) ? ` El horario está pendiente de confirmar con ${esc(R.nombre)}.` : ''}</p></div>
    <div>${sucursalesHTML}</div>
  </div>
</section>

<section class="reservar" id="reservar" aria-labelledby="res-t">
  <img class="reservar-foto" src="fotos/reservar-m.webp" srcset="fotos/reservar-m.webp 900w, fotos/reservar.webp 1600w" sizes="(min-width: 760px) 50vw, 100vw" alt="Margarita frappé con limón y hierbabuena en CHON" loading="lazy">
  <div class="reservar-form">
    <h2 id="res-t">Reserva tu mesa</h2>
    <p class="lead">Llena la solicitud y ${esc(R.nombre)} te confirma la mesa. Hasta que te respondan, la mesa no queda apartada.</p>
    <form id="form" novalidate>
      <div class="campos">
        <div class="campo ancho2"><label for="r-nombre">Nombre</label><input id="r-nombre" autocomplete="name" required><span class="err" id="e-nombre"></span></div>
        <div class="campo"><label for="r-tel">Teléfono</label><input id="r-tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="10 dígitos" required><span class="err" id="e-tel"></span></div>
        <div class="campo"><label id="l-personas">Personas</label><div class="personas"><button type="button" id="p-menos" aria-label="Una persona menos">−</button><output id="r-personas" aria-labelledby="l-personas">2</output><button type="button" id="p-mas" aria-label="Una persona más">+</button></div></div>
        <div class="campo"><label for="r-fecha">Fecha</label><input id="r-fecha" type="date" required><span class="err" id="e-fecha"></span></div>
        <div class="campo"><label for="r-hora">Hora</label><input id="r-hora" type="time" step="1800" required><span class="err" id="e-hora"></span></div>
        <div class="campo ancho2"><label for="r-notas">Comentarios</label><textarea id="r-notas" rows="2" placeholder="Cumpleaños, silla para bebé, un platillo que te interesa"></textarea></div>
      </div>
      <div class="enviar"><button class="btn rojo" type="submit">Solicitar reservación</button><small>Es una solicitud: la mesa queda confirmada cuando ${esc(R.nombre)} responde.</small></div>
    </form>
    <div class="estado" id="estado" hidden></div>
  </div>
</section>
</main>

<footer class="pie">
  <div class="ancho">
    <div class="pie-marca"><img src="marca/logo.webp" alt="" width="140" height="140"><span>${esc(R.nombre)}</span></div>
    <div class="pie-cols">
      <div><h3>La carta</h3>${navCats.map(([id, n]) => `<a href="#${id}">${esc(n)}</a>`).join('<br>')}</div>
      <div><h3>Contacto</h3>${suc[0]?.direccion ? `${esc(suc[0].direccion)}<br>${esc(suc[0].ciudad ?? '')}<br>` : ''}${R.contacto.telefono ? `Tel. ${esc(R.contacto.telefono)}` : pendiente('Teléfono')}<br>${wa ? `<a href="${esc(enlaceWa(wa))}" target="_blank" rel="noopener">WhatsApp ${esc(telVisible(wa))}</a>` : pendiente('WhatsApp')}<br>${R.contacto.correo ? `<a href="mailto:${esc(R.contacto.correo)}">${esc(R.contacto.correo)}</a>` : pendiente('Correo')}</div>
      <div><h3>Redes</h3>${
        Object.entries(R.redes).filter(([, v]) => v).map(([k, v]) => `<a href="${esc(v)}" target="_blank" rel="noopener">${esc({ instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' }[k] ?? k)}</a>`).join('<br>') || pendiente('Instagram, Facebook y TikTok')
      }</div>
    </div>
    <details>
      <summary>Créditos de fotografía</summary>
      <p style="margin-top:10px">Las fotos de la portada, de «Así se sirve en ${esc(R.nombre)}» de ${PLATOS.filter((p) => propia(p.id) && !ALIAS[p.id]).length} platillos y del CHON Box son de ${esc(R.nombre)}, tomadas de sus redes. Donde todavía no hay foto propia se usa una foto de referencia de Wikimedia Commons, elegida por platillo:</p>
      <ul class="creditos">${Object.entries(CREDITOS)
        .filter(([, c]) => !c.propia)
        .map(([id, c]) => {
          const p = PLATOS.find((x) => x.id === id);
          const nom = p ? p.nombre : id === 'mesa' ? 'Portada' : id === 'reservar' ? 'Reservaciones' : id === 'redes' ? 'Portada' : id;
          return `<li>${esc(nom)}: <a href="${esc(c.fuente)}" target="_blank" rel="noopener">${esc(c.autor)}</a>, ${c.licenciaUrl ? `<a href="${esc(c.licenciaUrl)}" target="_blank" rel="noopener">${esc(c.licencia)}</a>` : esc(c.licencia)}</li>`;
        })
        .join('')}</ul>
    </details>
    <div class="pie-final"><p>© 2026 ${esc(R.nombre)}. Precios en pesos mexicanos según la carta 2026.</p><button type="button" class="pie-repetir" data-repetir><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Ver la entrada otra vez</button><p>${esc(R.creditos.texto)}</p></div>
  </div>
</footer>

<dialog class="det" id="det" aria-labelledby="det-nom">
  <button class="det-cerrar" type="button" id="det-cerrar" aria-label="Cerrar">✕</button>
  <div class="det-in">
    <div class="det-foto"><img id="det-img" alt=""><span class="det-cred" id="det-cred"></span></div>
    <div class="det-txt" id="det-txt"></div>
  </div>
</dialog>

<script type="application/json" id="datos">${JSON.stringify({ P: DETALLE, S: SALSAS, orden: PLATOS.map((p) => p.id), wa: R.pedidosPorWhatsApp && wa ? wa : null, res: { canal: canalReserva, wa, correo: R.contacto.correo, endpoint: R.reservaciones.endpoint, nombre: R.nombre }, gramajes: NOTA_GRAMAJES }).replace(/</g, '\\u003c')}</script>
<script>
{
const D = JSON.parse(document.getElementById('datos').textContent);
const q = (s, el = document) => el.querySelector(s);
const qa = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
// El visor de artefactos puede restringir el historial: nunca debe romper la página.
const url = (h) => { try { history.replaceState(null, '', h); } catch (x) {} };

/* Entrada: CHON y su logo sobre papel; el papel se levanta y entra la página.
   Se salta con un toque o una tecla; con "reducir movimiento" solo aparece y se desvanece.
   Se repite las veces que se quiera con el botón de la portada, el logo del menú o el pie. */
const molde = q('#intro').cloneNode(true);
let intro = q('#intro');
let terminado = false;
let timers = [];
const luego = (ms, fn) => timers.push(setTimeout(fn, ms));
const tecla = () => terminar();
function terminar() {
  if (terminado) return;
  terminado = true;
  timers.forEach(clearTimeout);
  timers = [];
  removeEventListener('keydown', tecla);
  document.documentElement.style.overflow = '';
  document.body.classList.add('entra');
  intro.remove();
}
function entrada(repetida) {
  terminado = false;
  document.documentElement.style.overflow = 'hidden';
  intro.addEventListener('click', terminar);
  addEventListener('keydown', tecla);
  if (reducir || (!repetida && (scrollY > 10 || location.hash.startsWith('#platillo-')))) {
    luego(reducir ? 700 : 300, () => { intro.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = terminar; });
    return;
  }
  luego(1500, () => {
    document.body.classList.add('entra');
    intro.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 950, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }).onfinish = terminar;
  });
}
function repetirEntrada() {
  if (!terminado) return;
  const dlg = q('#det');
  if (dlg.open) dlg.close();
  const raiz = document.documentElement;
  // Sube al inicio al instante (sin el desplazamiento suave), detrás del telón.
  raiz.style.scrollBehavior = 'auto';
  void getComputedStyle(raiz).scrollBehavior;
  scrollTo(0, 0);
  raiz.style.scrollBehavior = '';
  // Reinicia también la entrada de la portada (menú, foto y título).
  document.body.classList.remove('entra');
  void document.body.offsetWidth;
  intro = molde.cloneNode(true);
  document.body.prepend(intro);
  entrada(true);
}
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-repetir]')) return;
  e.preventDefault();
  repetirEntrada();
});
entrada(false);

/* Carrusel con flechas */
const car = q('#carrusel');
const paso = (d) => { const t = car.querySelector('.destacado'); car.scrollBy({ left: d * (t ? t.offsetWidth + 16 : 300), behavior: reducir ? 'auto' : 'smooth' }); };
q('#flama-ant').addEventListener('click', () => paso(-1));
q('#flama-sig').addEventListener('click', () => paso(1));
car.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); paso(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); paso(-1); } });

/* Sección activa en la barra */
const cats = q('#cats');
const marcar = (id) => {
  qa('a', cats).forEach((a) => a.classList.toggle('activa', a.dataset.ir === id));
  const a = q('[data-ir="' + id + '"]', cats);
  if (a) cats.scrollTo({ left: a.offsetLeft - cats.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
};
const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && marcar(e.target.dataset.cat)), { rootMargin: '-35% 0px -60% 0px' });
qa('[data-cat]').forEach((s) => io.observe(s));

/* Búsqueda sin acentos */
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
const campo = q('#q'), res = q('#resultado'), vacio = q('#vacio');
q('#buscar').addEventListener('click', () => q('#buscar').classList.add('abierta'));
campo.addEventListener('input', () => {
  const t = norm(campo.value.trim()).split(/\\s+/).filter(Boolean);
  let n = 0;
  qa('.item').forEach((it) => { const ok = !t.length || t.every((x) => norm(it.dataset.buscar).includes(x)); it.hidden = !ok; if (ok && t.length && !it.classList.contains('extra')) n++; });
  qa('.cat').forEach((c) => { c.hidden = !!t.length && !c.querySelector('.item:not([hidden])'); });
  res.hidden = !t.length; res.textContent = n + (n === 1 ? ' platillo' : ' platillos') + ' con "' + campo.value.trim() + '"';
  vacio.hidden = !t.length || n > 0 || !!q('.extra:not([hidden])');
});

/* Detalle de platillo */
const det = q('#det'), txt = q('#det-txt'), dimg = q('#det-img'), cred = q('#det-cred');
let actual = null;
const fichas = (xs) => '<div class="fichas">' + xs.map((x) => '<span>' + esc(x) + '</span>').join('') + '</div>';
function pintar(id) {
  const p = D.P[id]; if (!p) return;
  actual = id;
  if (p.foto) { dimg.sizes = '(min-width: 760px) 55vw, 100vw'; dimg.srcset = 'fotos/' + p.foto + '-m.webp 900w, fotos/' + p.foto + '.webp 1600w'; dimg.src = 'fotos/' + p.foto + '.webp'; dimg.alt = p.n; dimg.hidden = false; cred.textContent = p.cr; }
  else { dimg.hidden = true; cred.textContent = ''; }
  let h = '<p class="det-cat">' + esc(p.c) + (p.g ? ' · ' + esc(p.g) : '') + '</p>';
  h += '<h2 class="det-nom" id="det-nom">' + esc(p.n) + '</h2>';
  if (p.f || p.et) h += '<p class="det-cat" style="margin-top:8px;color:var(--tinta)">' + (p.f ? 'Lleva flama en la carta' : '') + (p.f && p.et ? ' · ' : '') + esc(p.et) + '</p>';
  if (p.p) h += '<p class="det-precio">' + esc(p.p) + (p.pr ? '<small>' + esc(p.pr) + '</small>' : '') + '</p>';
  else if (p.pr) h += '<p class="det-precio"><small style="margin:0">' + esc(p.pr) + '</small></p>';
  if (p.d) h += '<p class="det-desc">' + esc(p.d) + '</p>';
  if (p.v) h += '<div class="det-blq"><h3>' + esc(p.v.t) + '</h3><div class="ops">' + p.v.o.map((o) => '<div><span>' + esc(o[0]) + '</span><b>' + esc(o[1]) + '</b></div>').join('') + '</div></div>';
  if (p.in.length) h += '<div class="det-blq"><h3>Incluye</h3><div class="ops">' + p.in.map((x) => '<div><span>' + esc(x) + '</span></div>').join('') + '</div></div>';
  if (p.i.length) h += '<div class="det-blq"><h3>Ingredientes</h3>' + fichas(p.i) + '</div>';
  p.e.forEach((e) => { h += '<div class="det-blq"><h3>' + esc(e[0]) + '</h3>' + fichas(e[1]) + '</div>'; });
  if (p.s) h += '<div class="det-blq"><h3>Salsas</h3>' + fichas(D.S) + '</div>';
  p.no.forEach((n) => { h += '<p class="det-nota">' + esc(n) + '</p>'; });
  h += '<div class="det-acc">';
  if (D.wa) h += '<a class="btn rojo" target="_blank" rel="noopener" href="https://wa.me/' + D.wa.replace(/\\D/g, '') + '?text=' + encodeURIComponent('Hola ' + D.res.nombre + ', quiero pedir: ' + p.n) + '">Pedir por WhatsApp</a>';
  h += '<a class="btn ' + (D.wa ? 'borde' : 'rojo') + '" href="#reservar" data-reservar="' + esc(p.n) + '">Reservar mesa</a></div>';
  if (p.gr) h += '<p class="det-gr">*' + esc(D.gramajes) + '</p>';
  const i = D.orden.indexOf(id), ant = D.orden[(i - 1 + D.orden.length) % D.orden.length], sig = D.orden[(i + 1) % D.orden.length];
  h += '<div class="det-nav"><button type="button" data-ir-plato="' + ant + '">← ' + esc(D.P[ant].n) + '</button><button type="button" data-ir-plato="' + sig + '">' + esc(D.P[sig].n) + ' →</button></div>';
  txt.innerHTML = h; txt.scrollTop = 0;
}
function abrir(id, desdeHash) {
  if (!D.P[id]) return;
  pintar(id);
  if (!det.open) det.showModal();
  if (!desdeHash) url('#platillo-' + id);
}
function cerrar() { if (det.open) det.close(); }
det.addEventListener('close', () => { if (location.hash.startsWith('#platillo-')) url(location.pathname + location.search); });
q('#det-cerrar').addEventListener('click', cerrar);
det.addEventListener('click', (e) => { if (e.target === det) cerrar(); });
det.addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea')) return;
  const i = D.orden.indexOf(actual);
  if (e.key === 'ArrowRight') pintar(D.orden[(i + 1) % D.orden.length]);
  if (e.key === 'ArrowLeft') pintar(D.orden[(i - 1 + D.orden.length) % D.orden.length]);
});
txt.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir-plato]'); if (b) { pintar(b.dataset.irPlato); url('#platillo-' + actual); return; }
  const r = e.target.closest('[data-reservar]'); if (r) { const n = q('#r-notas'); n.value = (n.value ? n.value + '\\n' : '') + 'Me interesa: ' + r.dataset.reservar; cerrar(); }
});
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-id]'); if (!a || e.metaKey || e.ctrlKey) return;
  e.preventDefault(); abrir(a.dataset.id);
});
const leerHash = () => { const h = decodeURIComponent(location.hash); if (h.startsWith('#platillo-')) abrir(h.slice(10), true); };
addEventListener('hashchange', leerHash); leerHash();

/* Reservación: solicitud honesta, nunca se da por confirmada */
const f = q('#form'), est = q('#estado'), per = q('#r-personas');
let personas = 2;
const fijar = (n) => { personas = Math.min(20, Math.max(1, n)); per.textContent = personas; };
q('#p-menos').addEventListener('click', () => fijar(personas - 1));
q('#p-mas').addEventListener('click', () => fijar(personas + 1));
const hoy = new Date(); const iso = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
q('#r-fecha').min = iso;
f.addEventListener('submit', async (e) => {
  e.preventDefault();
  const v = { nombre: q('#r-nombre').value.trim(), tel: q('#r-tel').value.trim(), fecha: q('#r-fecha').value, hora: q('#r-hora').value, notas: q('#r-notas').value.trim() };
  const err = { nombre: v.nombre.length < 2 ? 'Escribe tu nombre.' : '', tel: v.tel.replace(/\\D/g, '').length < 10 ? 'Escribe un teléfono de 10 dígitos.' : '', fecha: !v.fecha ? 'Elige una fecha.' : v.fecha < iso ? 'Elige una fecha a partir de hoy.' : '', hora: !v.hora ? 'Elige una hora.' : '' };
  let primero = null;
  Object.entries(err).forEach(([k, m]) => { q('#e-' + k).textContent = m; const i = q('#r-' + k); i.setAttribute('aria-invalid', m ? 'true' : 'false'); if (m && !primero) primero = i; });
  if (primero) { primero.focus(); return; }
  const [y, mo, d] = v.fecha.split('-').map(Number);
  const fecha = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(y, mo - 1, d));
  const msg = ['Hola ' + D.res.nombre + ', quiero solicitar una reservación:', 'Nombre: ' + v.nombre, 'Personas: ' + personas, 'Fecha: ' + fecha, 'Hora: ' + v.hora, 'Teléfono: ' + v.tel, v.notas ? 'Comentarios: ' + v.notas : null, '', 'Quedo en espera de su confirmación.'].filter((x) => x !== null).join('\\n');
  let h = '';
  if (D.res.canal === 'endpoint') {
    try { const r = await fetch(D.res.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...v, personas, mensaje: msg }) }); h = r.ok ? '<p><b>Solicitud recibida.</b> ' + esc(D.res.nombre) + ' te contactará al ' + esc(v.tel) + ' para confirmar.</p>' : '<p><b>No se pudo enviar.</b> Inténtalo de nuevo en un momento.</p>'; }
    catch (x) { h = '<p><b>No se pudo enviar.</b> Revisa tu conexión e inténtalo de nuevo.</p>'; }
  } else if (D.res.canal === 'whatsapp') {
    h = '<p><b>Tu solicitud está lista.</b> Envíala por WhatsApp; la mesa queda confirmada cuando ' + esc(D.res.nombre) + ' responda.</p><p style="margin-top:12px"><a class="btn rojo" target="_blank" rel="noopener" href="https://wa.me/' + D.res.wa.replace(/\\D/g, '') + '?text=' + encodeURIComponent(msg) + '">Enviar por WhatsApp</a></p><pre>' + esc(msg) + '</pre>';
  } else if (D.res.canal === 'correo') {
    h = '<p><b>Tu solicitud está lista.</b> Envíala por correo a ' + esc(D.res.correo) + '.</p><p style="margin-top:12px"><a class="btn rojo" href="mailto:' + esc(D.res.correo) + '?subject=' + encodeURIComponent('Reservación ' + personas + ' personas') + '&body=' + encodeURIComponent(msg) + '">Enviar por correo</a></p><pre>' + esc(msg) + '</pre>';
  } else {
    h = '<p><b>No se ha reservado ninguna mesa.</b> Falta que ' + esc(D.res.nombre) + ' confirme su WhatsApp o correo para recibir reservaciones. Esta es la solicitud que les llegaría:</p><pre>' + esc(msg) + '</pre>';
  }
  est.innerHTML = h; est.hidden = false; est.scrollIntoView({ block: 'nearest', behavior: reducir ? 'auto' : 'smooth' });
});
}
</script>`;

// Documento completo para GitHub Pages: misma página, con <head> y <body> propios.
// URL pública (para vistas previas al compartir). Se cambia con CHON_URL si hay dominio propio.
const SITIO = (process.env.CHON_URL ?? R.url ?? 'https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chon/').replace(/\/?$/, '/');
const TITULO_SITIO = `${R.nombre} · Mariscos, botanas y bar en Tepic`;
const DESC_SITIO = `Botanas de camarón, aguachiles, cortes, alitas y cerveza fría en Av. Jacarandas, Tepic. La carta completa de ${R.nombre}, con foto y precio.`;
const corte = contenido.indexOf('<div class="intro"');
const cabeza = contenido
  .slice(0, corte)
  .replace('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
  .replace('<link rel="artifact-thumbnail" href="miniatura.jpg">\n', '')
  .replace(/<title>[^<]*<\/title>/, `<title>${esc(TITULO_SITIO)}</title>`)
  .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(DESC_SITIO)}">`);
const cuerpo = contenido.slice(corte);
const pagina = `<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#c8261f">
<link rel="icon" href="marca/icono-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="marca/apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="${esc(R.nombre)}">
<link rel="canonical" href="${SITIO}">
<meta property="og:type" content="restaurant">
<meta property="og:locale" content="es_MX">
<meta property="og:url" content="${SITIO}">
<meta property="og:title" content="${esc(TITULO_SITIO)}">
<meta property="og:description" content="${esc(DESC_SITIO)}">
<meta property="og:image" content="${SITIO}miniatura.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${cabeza}</head>
<body>
${cuerpo}
</body>
</html>
`;

await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'marca'), { recursive: true });
await cp(path.join(raiz, 'fotos/web'), path.join(dist, 'fotos'), { recursive: true });
await cp(path.join(raiz, 'fotos/logo.webp'), path.join(dist, 'marca/logo.webp'));
await cp(path.join(raiz, 'fotos/miniatura.jpg'), path.join(dist, 'miniatura.jpg'));
await cp(path.join(raiz, 'fotos/apple-touch-icon.png'), path.join(dist, 'marca/apple-touch-icon.png'));
await cp(path.join(raiz, 'fotos/icono-32.png'), path.join(dist, 'marca/icono-32.png'));
await writeFile(path.join(dist, 'index.html'), contenido);
await writeFile(path.join(dist, 'pagina.html'), pagina);
console.log(`Listo: ${PLATOS.length} platillos, ${Object.keys(CREDITOS).length} fotos con crédito → artefacto/dist`);

// --docs: publica la misma página en docs/chon para GitHub Pages
if (process.argv.includes('--docs')) {
  const docs = path.resolve(raiz, '../../docs/chon');
  await rm(docs, { recursive: true, force: true });
  await mkdir(docs, { recursive: true });
  await cp(path.join(dist, 'fotos'), path.join(docs, 'fotos'), { recursive: true });
  await cp(path.join(dist, 'marca'), path.join(docs, 'marca'), { recursive: true });
  await cp(path.join(dist, 'miniatura.jpg'), path.join(docs, 'miniatura.jpg'));
  await writeFile(path.join(docs, 'index.html'), pagina);
  await writeFile(path.join(docs, '.nojekyll'), '');
  console.log('Publicado también en docs/chon');
}
