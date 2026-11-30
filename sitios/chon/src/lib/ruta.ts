/** Antepone la ruta base de publicación a un archivo de /public. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
export const ruta = (p: string) => `${BASE_PATH}${p.startsWith('/') ? p : `/${p}`}`;
