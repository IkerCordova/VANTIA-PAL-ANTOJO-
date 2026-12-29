import type { NextConfig } from 'next';

/**
 * Exportación estática: `npm run build` genera /out, listo para GitHub Pages, Vercel o cualquier hosting.
 * No hay servidor propio: la app habla directo con Supabase y la seguridad vive en la base (RLS).
 * BASE_PATH permite publicar en una subcarpeta (GitHub Pages: /VANTIA-PAL-ANTOJO-/ventas).
 */
const basePath = process.env.BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
