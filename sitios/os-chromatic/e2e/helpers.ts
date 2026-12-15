import type { Page } from '@playwright/test';

export const PUBLIC_ROUTES = ['/', '/estudio', '/artistas', '/estilos', '/portafolio', '/cotizar', '/reservar', '/cuidados', '/contacto', '/privacidad'];

/** Evita la intro en pruebas que no son de la intro. */
export async function skipIntro(page: Page) {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem('oc-intro-v1', '1');
    } catch {}
  });
}

/** Errores de consola y de página durante la prueba (ignora recursos externos bloqueados). */
export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource|ERR_|net::|maps\.google|google\.com\/maps|challenges\.cloudflare/.test(t)) return;
    errors.push(t);
  });
  return errors;
}
