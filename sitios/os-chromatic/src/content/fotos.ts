import type { MediaRef } from '@/lib/types';
import fotos from './fotos.generado.json' with { type: 'json' };

export type FotoId = keyof typeof fotos;

/** Foto local procesada por `npm run fotos`. */
export function foto(id: FotoId, alt: string): MediaRef {
  const f = fotos[id];
  return { path: f.path, width: f.width, height: f.height, alt, color: f.color, provisional: f.provisional };
}

/** Miniaturas difusas por ruta, para el marcador de carga. */
export const BLUR: Record<string, string> = Object.fromEntries(Object.values(fotos).map((f) => [f.path, f.blur]));
