import type { Page } from '@playwright/test';
/** Debe coincidir con `INTRO_KEY` en src/components/site/Intro.tsx. */
const INTRO_KEY = 'oc-intro-v2';

export const PUBLIC_ROUTES = ['/', '/experiencia', '/estudio', '/artistas', '/estilos', '/portafolio', '/ink-lab', '/cotizar', '/reservar', '/cuidados', '/contacto', '/privacidad'];

/** Evita la intro en pruebas que no son de la intro. */
export async function skipIntro(page: Page) {
  await page.addInitScript((key) => {
    try {
      sessionStorage.setItem(key, '1');
    } catch {}
  }, INTRO_KEY);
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
