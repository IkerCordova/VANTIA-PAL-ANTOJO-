import { SUPABASE_URL } from './env';
import type { MediaRef } from './types';

/** Las rutas que empiezan con "/" están en public/; las demás son del bucket public-media. */
export function mediaSrc(ref: Pick<MediaRef, 'path'> | string): string {
  const path = typeof ref === 'string' ? ref : ref.path;
  if (path.startsWith('/') || path.startsWith('http')) return path;
  return `${SUPABASE_URL}/storage/v1/object/public/public-media/${path}`;
}
