/**
 * Construye la app y la copia a docs/ventas/, la carpeta que publica GitHub Pages.
 *
 *   npm run publicar
 *
 * BASE_PATH cambia la ruta (por defecto /VANTIA-PAL-ANTOJO-/ventas).
 * Para un dominio propio: BASE_PATH= npm run build y subir la carpeta out/.
 */
import { execSync } from 'node:child_process';
import { cp, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.resolve(raiz, '../docs/ventas');
const BASE_PATH = process.env.BASE_PATH ?? '/VANTIA-PAL-ANTOJO-/ventas';

execSync('npx next build', { cwd: raiz, stdio: 'inherit', env: { ...process.env, BASE_PATH } });
await rm(docs, { recursive: true, force: true });
await cp(path.join(raiz, 'out'), docs, { recursive: true });
console.log(`\nListo: docs/ventas (ruta base "${BASE_PATH}")`);
