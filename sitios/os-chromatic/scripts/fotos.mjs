/**
 * Prepara las fotografías del sitio.
 *
 *   1. Guarda el original como fotos/originales/<id>.jpg (o .png/.webp/.heic exportado a jpg).
 *   2. npm run fotos
 *
 * Escribe public/fotos/<id>.jpg (máx. 2400 px, sin metadatos) y src/content/fotos.generado.json
 * con medidas, color dominante y una miniatura difusa para el marcador de carga.
 * next/image genera AVIF/WebP en el tamaño justo para cada pantalla.
 *
 * Las capturas de redes (menos de 900 px) se marcan como provisionales y se amplían
 * con un remuestreo suave para que no se vean pixeladas mientras llegan los originales.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origen = path.join(raiz, 'fotos/originales');
const destino = path.join(raiz, 'public/fotos');
const manifiesto = path.join(raiz, 'src/content/fotos.generado.json');
await mkdir(destino, { recursive: true });

const salida = {};
const archivos = (await readdir(origen)).filter((f) => /\.(jpe?g|png|webp|avif|tiff?)$/i.test(f)).sort();
for (const archivo of archivos) {
  const id = path.parse(archivo).name.toLowerCase();
  let img = sharp(path.join(origen, archivo)).rotate();
  const meta = await img.metadata();
  const provisional = (meta.width ?? 0) < 900;
  if (provisional) {
    img = img.resize({ width: (meta.width ?? 0) * 2, kernel: 'lanczos3' }).sharpen({ sigma: 0.6 });
  } else {
    img = img.resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
  }
  const buffer = await img.jpeg({ quality: 86, mozjpeg: true, chromaSubsampling: '4:4:4' }).toBuffer({ resolveWithObject: true });
  await writeFile(path.join(destino, `${id}.jpg`), buffer.data);
  const { dominant } = await sharp(buffer.data).stats();
  const blur = await sharp(buffer.data).resize(16, 16, { fit: 'inside' }).jpeg({ quality: 50 }).toBuffer();
  const hex = (n) => n.toString(16).padStart(2, '0');
  salida[id] = {
    path: `/fotos/${id}.jpg`,
    width: buffer.info.width,
    height: buffer.info.height,
    color: `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`,
    blur: `data:image/jpeg;base64,${blur.toString('base64')}`,
    provisional,
  };
  console.log(`· ${id}: ${buffer.info.width}×${buffer.info.height}${provisional ? ' (provisional, captura de redes)' : ''}`);
}
await writeFile(manifiesto, JSON.stringify(salida, null, 2) + '\n');
console.log(`\n${Object.keys(salida).length} fotos → public/fotos y src/content/fotos.generado.json`);
