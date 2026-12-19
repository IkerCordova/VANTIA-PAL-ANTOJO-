/**
 * Construye el sitio estático de Chromatic Ink.
 *
 *   node construir.mjs          → dist/ (para subir a Vercel, Netlify o cualquier hosting estático)
 *   node construir.mjs --docs   → ../../docs/chromatic-ink/ (vista previa en GitHub Pages, con noindex)
 *
 * Fotos: fotos/originales/*.png|jpg → AVIF + WebP en varios anchos (sin agrandar nunca el original).
 * Fuentes: fuentes/*.woff2. Íconos e imagen para compartir: publico/ (los genera herramientas/generar-imagenes.mjs).
 */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import sharp from 'sharp';
import { ARTISTAS, ESTUDIO, SITIO } from './datos.mjs';
import { inicio, noEncontrada, paginaArtista } from './src/plantillas.mjs';

const aqui = dirname(fileURLToPath(import.meta.url));
const docs = process.argv.includes('--docs');
const salida = join(aqui, docs ? '../../docs/chromatic-ink' : 'dist');
const cache = join(aqui, '.cache/fotos');

// Sin dominio confirmado, las URL absolutas (canonical, Open Graph, sitemap) apuntan a la vista previa y no se indexa.
const base = (docs || !SITIO.urlConfirmada ? SITIO.urlVistaPrevia : SITIO.url).replace(/\/$/, '');
const indexar = !docs && SITIO.urlConfirmada;
// Ruta desde la raíz del dominio: dist/ va en la raíz; la vista previa vive en /VANTIA-PAL-ANTOJO-/chromatic-ink/.
const rutaBase = docs ? new URL(SITIO.urlVistaPrevia + '/').pathname : '/';

const ANCHOS = [320, 480, 640, 856];
/** Bordes blancos que trajeron las capturas de redes (en px del original). Las fotos en alta no los necesitan. */
const RECORTES = { bruno: { top: 3 }, 'calavera-y-flores': { left: 1 }, 'oscar-bautista': { left: 1 } };

async function nuevo(dest, fuente) {
  try {
    return (await stat(dest)).mtimeMs >= (await stat(fuente)).mtimeMs;
  } catch {
    return false;
  }
}

async function fotos() {
  const dir = join(aqui, 'fotos/originales');
  await mkdir(cache, { recursive: true });
  await mkdir(join(salida, 'fotos'), { recursive: true });
  const manifiesto = {};
  for (const archivo of (await readdir(dir)).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort()) {
    const id = basename(archivo, extname(archivo));
    const fuente = join(dir, archivo);
    const meta = await sharp(fuente).metadata();
    const r = { top: 0, left: 0, bottom: 0, right: 0, ...RECORTES[id] };
    const area = { left: r.left, top: r.top, width: meta.width - r.left - r.right, height: meta.height - r.top - r.bottom };
    const base = () => sharp(fuente).extract(area);
    const img = base();
    const { width, height } = area;
    const anchos = [...new Set([...ANCHOS.filter((w) => w < width), Math.min(width, ANCHOS.at(-1))])];
    const { dominant } = await img.stats();
    const oscuro = ({ r, g, b }) => `rgb(${Math.round(r * 0.5)},${Math.round(g * 0.5)},${Math.round(b * 0.5)})`;
    for (const w of anchos) {
      for (const [ext, opts] of [
        ['avif', { quality: 58, effort: 6 }],
        ['webp', { quality: 80, effort: 6 }],
      ]) {
        const nombre = `${id}-${w}.${ext}`;
        const enCache = join(cache, `${area.left}-${area.top}-${area.width}-${area.height}-${nombre}`);
        if (!(await nuevo(enCache, fuente))) {
          await base().resize({ width: w, withoutEnlargement: true })[ext](opts).toFile(enCache);
        }
        await copyFile(enCache, join(salida, 'fotos', nombre));
      }
    }
    // Versión diminuta y borrosa para el fondo de ambiente del hero.
    if (id === 'pecho-ornamental') {
      const amb = join(cache, `${id}-ambiente.webp`);
      if (!(await nuevo(amb, fuente))) await base().resize({ width: 40 }).blur(1.2).modulate({ saturation: 1.4 }).webp({ quality: 70 }).toFile(amb);
      await copyFile(amb, join(salida, 'fotos', `${id}-ambiente.webp`));
    }
    const ultimo = anchos.at(-1);
    manifiesto[id] = { w: ultimo, h: Math.round((height * ultimo) / width), anchos, color: oscuro(dominant) };
  }
  return manifiesto;
}

const huella = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 10);

async function recursos() {
  const css = await esbuild.transform(await readFile(join(aqui, 'src/estilos.css'), 'utf8'), {
    loader: 'css',
    minify: true,
    target: ['chrome100', 'safari15', 'firefox100'],
  });
  const js = await esbuild.transform(await readFile(join(aqui, 'src/app.js'), 'utf8'), { loader: 'js', minify: true, target: 'es2020' });
  const nombreJs = `app.${huella(js.code)}.js`;
  await mkdir(join(salida, 'assets'), { recursive: true });
  await writeFile(join(salida, 'assets', nombreJs), js.code);
  await copyFile(join(aqui, 'fuentes/archivo.woff2'), join(salida, 'assets/archivo.woff2'));
  await copyFile(join(aqui, 'fuentes/instrument-serif-italic.woff2'), join(salida, 'assets/instrument-serif-italic.woff2'));
  return { css: css.code.trim(), js: nombreJs };
}

async function publico() {
  const dir = join(aqui, 'publico');
  let archivos = [];
  try {
    archivos = await readdir(dir);
  } catch {
    console.warn('⚠ Falta publico/: corre `npm run imagenes` para generar íconos e imagen para compartir.');
  }
  for (const f of archivos) await copyFile(join(dir, f), join(salida, f));
}

const compactar = (html) => html.replace(/\n\s+/g, '\n').replace(/\n{2,}/g, '\n');

async function escribir(ruta, html) {
  const destino = join(salida, ruta);
  await mkdir(dirname(destino), { recursive: true });
  await writeFile(destino, compactar(html));
}

async function main() {
  const t0 = Date.now();
  await rm(salida, { recursive: true, force: true });
  await mkdir(salida, { recursive: true });
  const [manifiesto, { css, js }] = await Promise.all([fotos(), recursos()]);
  await publico();

  const ctx = (raiz) => ({ raiz, base, css: css.replaceAll('__RAIZ__', raiz), js, fotos: manifiesto, indexar });

  await escribir('index.html', inicio(ctx('./')));
  for (const a of ARTISTAS) await escribir(`artistas/${a.id}/index.html`, paginaArtista(ctx('../../'), a));
  // La 404 se sirve desde cualquier ruta: necesita rutas absolutas.
  await escribir('404.html', noEncontrada(ctx(rutaBase)));

  const urls = ['/', ...ARTISTAS.map((a) => `/artistas/${a.id}/`)];
  await writeFile(
    join(salida, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
  );
  await writeFile(join(salida, 'robots.txt'), indexar ? `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
  await writeFile(
    join(salida, 'manifest.webmanifest'),
    JSON.stringify(
      {
        name: `${ESTUDIO.nombre} · Tatuajes en Tepic`,
        short_name: ESTUDIO.nombre,
        lang: 'es-MX',
        start_url: './',
        display: 'browser',
        background_color: '#0a0a0a',
        theme_color: '#0a0a0a',
        icons: [
          { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icono-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      null,
      2,
    ),
  );
  if (docs) await writeFile(join(salida, '.nojekyll'), '');

  const peso = (await readFile(join(salida, 'index.html'))).length;
  console.log(`✓ ${docs ? 'docs/chromatic-ink' : 'dist'} en ${Date.now() - t0} ms · index.html ${(peso / 1024).toFixed(1)} KB · base ${base}${indexar ? '' : ' · noindex'}`);
  if (!SITIO.urlConfirmada) console.log('  ⚠ Dominio por confirmar (datos.mjs → SITIO.url): el sitio sale con noindex hasta confirmarlo.');
  if (SITIO.mostrarPendientes) console.log('  ⚠ mostrarPendientes = true: se ven las etiquetas "Por confirmar".');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
