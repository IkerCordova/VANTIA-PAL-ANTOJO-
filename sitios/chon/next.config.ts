import type { NextConfig } from 'next';

/**
 * Exportación estática: `npm run build` genera /out, listo para cualquier hosting.
 * BASE_PATH permite publicar en una subcarpeta (GitHub Pages: /VANTIA-PAL-ANTOJO-/chon).
 */
const basePath = process.env.BASE_PATH ?? '';

const config: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_SITIO_URL: process.env.SITIO_URL ?? '' },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
