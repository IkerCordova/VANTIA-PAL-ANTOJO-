/**
 * Optimiza las fotografías de platillos y sucursales.
 *
 *   1. Copia las fotos originales a fotos/originales/ con el id como nombre:
 *        fotos/originales/camarones-momia.jpg
 *        fotos/originales/sucursal-1.jpg
 *   2. npm run fotos
 *
 * Genera AVIF y WebP en 480, 960 y 1600 px (sin agrandar), un JPG de respaldo
 * y el color dominante, y escribe src/content/fotos.generado.json.
 * Al final lista los platillos que todavía no tienen foto.
 *
 * Es incremental: las fotos ya optimizadas (public/fotos, que sí va en git) se conservan
 * aunque su original ya no esté. `npm run fotos -- --limpiar` rehace todo desde cero.
 */
import { access, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origen = path.join(raiz, 'fotos/originales');
const destino = path.join(raiz, 'public/fotos');
const manifiesto = path.join(raiz, 'src/content/fotos.generado.json');
const ANCHOS = [480, 960, 1600];

// Ids válidos: se leen de los datos reales (Node 22 ejecuta TypeScript sin compilar)
const { CATEGORIAS } = await import(path.join(raiz, 'src/content/menu.ts'));
const { RESTAURANTE } = await import(path.join(raiz, 'src/content/restaurante.ts'));
const idsPlatillos = CATEGORIAS.flatMap((c) => c.platillos.map((p) => p.id));
const idsSucursales = RESTAURANTE.sucursales.map((s) => s.id);
const validos = new Set([...idsPlatillos, ...idsSucursales]);

const limpiar = process.argv.includes('--limpiar');
if (limpiar) await rm(destino, { recursive: true, force: true });
await mkdir(destino, { recursive: true });
const archivos = (await readdir(origen)).filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f));

// Conserva lo ya optimizado si sus archivos siguen en public/fotos
const salida = {};
if (!limpiar) {
  const previo = JSON.parse(await readFile(manifiesto, 'utf8').catch(() => '{}'));
  for (const [id, e] of Object.entries(previo)) {
    const existe = await access(path.join(raiz, 'public', e.jpg)).then(() => true, () => false);
    if (existe && validos.has(id)) salida[id] = e;
  }
}
let avisos = 0;

for (const archivo of archivos) {
  const id = path.parse(archivo).name.toLowerCase();
  if (!validos.has(id)) {
    console.warn(`· ${archivo}: "${id}" no coincide con ningún platillo ni sucursal. Revisa el nombre.`);
    avisos++;
    continue;
  }
  const img = sharp(path.join(origen, archivo)).rotate();
  const { width = 0, height = 0 } = await img.metadata();
  const { dominant } = await img.stats();
  const anchos = ANCHOS.filter((w) => w <= width);
  if (!anchos.length) anchos.push(width);
  if (width < 1200) console.warn(`· ${archivo}: mide ${width}px de ancho; se recomienda 2000px o más.`);

  const avif = [];
  const webp = [];
  for (const w of anchos) {
    const base = img.clone().resize({ width: w, withoutEnlargement: true });
    await base.clone().avif({ quality: 52, effort: 6 }).toFile(path.join(destino, `${id}-${w}.avif`));
    await base.clone().webp({ quality: 76 }).toFile(path.join(destino, `${id}-${w}.webp`));
    avif.push(`/fotos/${id}-${w}.avif ${w}w`);
    webp.push(`/fotos/${id}-${w}.webp ${w}w`);
  }
  const wJpg = Math.min(1280, width);
  await img.clone().resize({ width: wJpg, withoutEnlargement: true }).jpeg({ quality: 80, mozjpeg: true }).toFile(path.join(destino, `${id}.jpg`));

  const hex = (n) => n.toString(16).padStart(2, '0');
  salida[id] = {
    ancho: width,
    alto: height,
    color: `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`,
    avif: avif.join(', '),
    webp: webp.join(', '),
    jpg: `/fotos/${id}.jpg`,
  };
  console.log(`✓ ${id} (${width}×${height})`);
}

await writeFile(manifiesto, JSON.stringify(salida, null, 2) + '\n');

const faltan = idsPlatillos.filter((id) => !salida[id]);
console.log(`\n${Object.keys(salida).length} fotos listas · ${faltan.length} platillos sin foto${avisos ? ` · ${avisos} avisos` : ''}`);
if (faltan.length) console.log(`Sin foto: ${faltan.join(', ')}`);
