/**
 * Genera una vez la imagen para compartir (og.jpg) y los íconos, con las fuentes reales del sitio.
 *   node herramientas/generar-imagenes.mjs
 * Necesita Playwright con Chromium (no es dependencia del sitio: se usa solo aquí y en las pruebas).
 * Los archivos quedan en publico/ y se suben al repo; construir.mjs solo los copia.
 */
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..');
const publico = join(raiz, 'publico');
await mkdir(publico, { recursive: true });

const b64 = async (ruta) => (await readFile(join(raiz, ruta))).toString('base64');
const archivo = await b64('fuentes/archivo.woff2');
const serif = await b64('fuentes/instrument-serif-italic.woff2');
const pieza = (await sharp(join(raiz, 'fotos/originales/pecho-ornamental.png')).png().toBuffer()).toString('base64');

const GRAD = 'linear-gradient(90deg,#9d5cff 0%,#3d7bff 34%,#ff3ea5 68%,#ff8a3d 100%)';
const base = `
@font-face{font-family:A;src:url(data:font/woff2;base64,${archivo}) format('woff2');font-weight:400 900;font-stretch:62% 100%}
@font-face{font-family:S;src:url(data:font/woff2;base64,${serif}) format('woff2');font-style:italic}
*{margin:0;box-sizing:border-box}html,body{background:#0a0a0a;color:#f5f5f5;font-family:A}
.g{background:${GRAD};-webkit-background-clip:text;background-clip:text;color:transparent}`;

const og = `<!doctype html><style>${base}
body{width:1200px;height:630px;position:relative;overflow:hidden}
.f{position:absolute;right:0;top:0;width:640px;height:630px;background:url(data:image/png;base64,${pieza}) center 40%/cover;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 40%)}
.v{position:absolute;inset:0;background:linear-gradient(90deg,#0a0a0a 30%,rgba(10,10,10,.55) 60%,rgba(10,10,10,.1))}
.t{position:absolute;left:72px;top:64px;bottom:60px;display:flex;flex-direction:column}
.k{font-size:22px;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
h1{margin-top:22px;font-size:190px;font-weight:900;font-stretch:62%;line-height:.8;text-transform:uppercase}
p{margin-top:auto;font-size:30px;line-height:1.25;color:#d4d4d4}
p em{font-family:S;font-size:44px;color:#f5f5f5}
.l{position:absolute;left:0;right:0;bottom:0;height:6px;background:${GRAD}}
</style><div class="f"></div><div class="v"></div>
<div class="t"><div class="k">Estudio de tatuajes · Tepic, Nayarit</div><h1>Chromatic<br><span class="g">Ink</span></h1>
<p><em>Color sobre negro.</em><br>Cotiza por WhatsApp · 311 237 3449</p></div><div class="l"></div>`;

const icono = (tam, radio) => `<!doctype html><style>${base}
body{width:${tam}px;height:${tam}px;display:grid;place-items:center;background:transparent}
.c{width:${tam}px;height:${tam}px;border-radius:${radio}px;background:#0a0a0a;display:grid;place-items:center;position:relative;overflow:hidden}
.c::after{content:'';position:absolute;left:0;right:0;bottom:0;height:${Math.max(2, Math.round(tam * 0.06))}px;background:${GRAD}}
b{font-size:${Math.round(tam * 0.74)}px;font-weight:900;font-stretch:62%;line-height:1;letter-spacing:-.01em;margin-top:-${Math.round(tam * 0.04)}px}
</style><div class="c"><b>C<span class="g">I</span></b></div>`;

const browser = await chromium.launch();
const shot = async (html, w, h, ruta, tipo = 'png') => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const buf = await page.screenshot({ type: 'png', omitBackground: tipo === 'png' });
  await page.close();
  const img = sharp(buf);
  if (tipo === 'jpg') await img.jpeg({ quality: 84, mozjpeg: true }).toFile(join(publico, ruta));
  else await img.png({ compressionLevel: 9 }).toFile(join(publico, ruta));
  console.log('✓', ruta);
};

await shot(og, 1200, 630, 'og.jpg', 'jpg');
await shot(icono(512, 0), 512, 512, 'icono-512.png');
await shot(icono(192, 0), 192, 192, 'icono-192.png');
await shot(icono(180, 0), 180, 180, 'apple-touch-icon.png');
await shot(icono(64, 10), 64, 64, 'icono-64.png');
await sharp(join(publico, 'icono-64.png')).resize(32, 32).png().toFile(join(publico, 'icono-32.png'));
await (await import('node:fs/promises')).rm(join(publico, 'icono-64.png'));
console.log('✓ icono-32.png');
await browser.close();
