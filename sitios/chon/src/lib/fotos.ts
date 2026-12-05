import manifiesto from '@/content/fotos.generado.json';
import type { Foto } from '@/content/tipos';
import { ruta } from './ruta';

type Entrada = { ancho: number; alto: number; color: string; avif: string; webp: string; jpg: string };
const M = manifiesto as Record<string, Entrada>;

const conBase = (srcset: string) =>
  srcset
    .split(', ')
    .map((x) => ruta(x))
    .join(', ');

/**
 * Foto de un platillo, sucursal o ambiente por su id.
 * Se genera con `npm run fotos` a partir de fotos/originales/<id>.jpg.
 * Sin foto devuelve null y la interfaz muestra su versión tipográfica.
 */
export function fotoDe(id: string, alt?: string): Foto | null {
  const e = M[id];
  if (!e) return null;
  return {
    src: ruta(e.jpg),
    avif: conBase(e.avif),
    webp: conBase(e.webp),
    ancho: e.ancho,
    alto: e.alto,
    color: e.color,
    alt,
  };
}

export const FOTOS_DISPONIBLES = Object.keys(M).length;
