/**
 * Servidor estático mínimo para revisar el sitio construido.
 *   node herramientas/servir.mjs dist [puerto] [prefijo]
 * Con prefijo (p. ej. /VANTIA-PAL-ANTOJO-/chromatic-ink) imita la subcarpeta de GitHub Pages.
 * También se puede importar: const s = await servir('dist', 0); … s.close().
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

export function servir(dir, puerto = 4321, prefijo = '') {
  const raiz = resolve(dir);
  const server = createServer(async (req, res) => {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (prefijo) {
      if (!ruta.startsWith(prefijo)) return enviar(res, 404, join(raiz, '404.html'));
      ruta = ruta.slice(prefijo.length) || '/';
    }
    let archivo = normalize(join(raiz, ruta));
    if (!archivo.startsWith(raiz)) return enviar(res, 403);
    try {
      const s = await stat(archivo);
      if (s.isDirectory()) {
        if (!ruta.endsWith('/')) {
          res.writeHead(301, { Location: `${prefijo}${ruta}/` });
          return res.end();
        }
        archivo = join(archivo, 'index.html');
        await stat(archivo);
      }
      enviar(res, 200, archivo);
    } catch {
      enviar(res, 404, join(raiz, '404.html'));
    }
  });
  return new Promise((ok) => server.listen(puerto, '127.0.0.1', () => ok(server)));
}

function enviar(res, codigo, archivo) {
  if (!archivo) {
    res.writeHead(codigo);
    return res.end();
  }
  res.writeHead(codigo, { 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  createReadStream(archivo)
    .on('error', () => res.end())
    .pipe(res);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dir = 'dist', puerto = '4321', prefijo = ''] = process.argv.slice(2);
  const s = await servir(dir, Number(puerto), prefijo.replace(/\/$/, ''));
  console.log(`Sirviendo ${dir} en http://127.0.0.1:${s.address().port}${prefijo || '/'}  (Ctrl+C para salir)`);
}
