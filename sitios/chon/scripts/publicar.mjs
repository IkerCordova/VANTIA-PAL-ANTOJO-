/**
 * Construye el sitio estático y lo copia a docs/chon/ del repositorio,
 * la carpeta que publica GitHub Pages.
 *
 *   npm run publicar
 *
 * BASE_PATH cambia la ruta de publicación (por defecto /VANTIA-PAL-ANTOJO-/chon)
 * y SITIO_URL el origen público (por defecto https://ikercordova.github.io).
 * Para un dominio propio: BASE_PATH= npm run build y subir la carpeta out/.
 */
import { execSync } from 'node:child_process';
import { cp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.resolve(raiz, '../../docs/chon');
const BASE_PATH = process.env.BASE_PATH ?? '/VANTIA-PAL-ANTOJO-/chon';
// Origen público (para Open Graph). Se ignora si restaurante.ts ya tiene `url`.
const SITIO_URL = process.env.SITIO_URL ?? 'https://ikercordova.github.io';

execSync('npx next build', { cwd: raiz, stdio: 'inherit', env: { ...process.env, BASE_PATH, SITIO_URL } });
await rm(docs, { recursive: true, force: true });
await cp(path.join(raiz, 'out'), docs, { recursive: true });
await writeFile(path.join(docs, '.nojekyll'), '');
console.log(`\nListo: docs/chon (ruta base "${BASE_PATH}")`);
