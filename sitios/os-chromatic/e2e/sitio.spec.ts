import { expect, test } from '@playwright/test';
import { PUBLIC_ROUTES, collectErrors, skipIntro } from './helpers';

test.describe('páginas públicas', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} carga sin errores y es accesible en lo básico`, async ({ page }) => {
      await skipIntro(page);
      const errors = collectErrors(page);
      const res = await page.goto(route, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'es-MX');
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.title()).toMatch(/Os Chromatic/);
      // Toda imagen tiene texto alternativo (vacío solo si es decorativa).
      expect(await page.locator('img:not([alt])').count()).toBe(0);
      // Todo botón y enlace tiene nombre accesible.
      const unnamed = await page.$$eval('a[href], button', (els) =>
        els.filter((el) => !(el.getAttribute('aria-label') || el.textContent?.trim() || el.querySelector('img[alt]:not([alt=""]), svg[aria-label]') || el.getAttribute('title'))).map((el) => el.outerHTML.slice(0, 120)),
      );
      expect(unnamed).toEqual([]);
      // Ningún campo de formulario sin etiqueta.
      const unlabeled = await page.$$eval('input:not([type=hidden]):not([tabindex="-1"]), select, textarea', (els) =>
        els
          .filter((el) => {
            const e = el as HTMLInputElement;
            if (e.closest('[aria-hidden="true"]')) return false;
            return !(e.labels?.length || e.getAttribute('aria-label') || e.getAttribute('aria-labelledby'));
          })
          .map((el) => el.outerHTML.slice(0, 120)),
      );
      expect(unlabeled).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('no hay enlaces internos rotos', async ({ page, request }) => {
    await skipIntro(page);
    const hrefs = new Set<string>();
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      for (const h of await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href')!))) hrefs.add(h.split('#')[0] || '/');
    }
    const broken: string[] = [];
    for (const h of hrefs) {
      if (h.startsWith('/api/')) continue;
      const r = await request.get(h, { maxRedirects: 0 });
      if (r.status() >= 400) broken.push(`${h} → ${r.status()}`);
    }
    expect(broken).toEqual([]);
  });

  test('una ruta inexistente responde 404 con página propia', async ({ page }) => {
    await skipIntro(page);
    const res = await page.goto('/no-existe');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('link', { name: /inicio/i }).first()).toBeVisible();
  });

  test('SEO: sitemap, robots, manifest y datos estructurados', async ({ page, request }) => {
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.ok()).toBeTruthy();
    expect(await sitemap.text()).toContain('/portafolio/');
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toContain('Disallow: /admin');
    expect((await request.get('/manifest.webmanifest')).ok()).toBeTruthy();
    await skipIntro(page);
    await page.goto('/');
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld ?? '{}')['@type']).toBe('TattooParlor');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.jpg$/);
  });
});

test.describe('experiencia', () => {
  test('la intro se puede saltar y no vuelve en la misma visita', async ({ page }) => {
    await page.goto('/');
    const skip = page.getByRole('button', { name: /saltar intro/i });
    await expect(skip).toBeVisible();
    await skip.click();
    await expect(skip).toBeHidden();
    await page.reload();
    await expect(page.getByRole('button', { name: /saltar intro/i })).toHaveCount(0);
  });

  test('con movimiento reducido la intro es un fundido breve que se retira sola', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/');
    // Sin desplazamientos: la marca y dos frases con fundido; se va sin intervención.
    await expect(page.getByRole('button', { name: /saltar intro/i })).toHaveCount(0, { timeout: 10_000 });
    await expect(page.locator('main h1')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('button', { name: /saltar intro/i })).toHaveCount(0);
    await ctx.close();
  });

  test('menú a pantalla completa abre, navega y cierra con Escape', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    const toggle = page.getByRole('button', { name: 'Abrir menú' });
    await toggle.click();
    const dialog = page.getByRole('dialog', { name: 'Menú' });
    const menu = dialog.getByRole('navigation', { name: 'Menú' });
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await menu.getByRole('link', { name: /galería/i }).click();
    await expect(page).toHaveURL(/\/portafolio$/);
    await expect(page.locator('main h1')).toBeVisible();
  });

  test('navegar con el menú después de desplazarse no rompe ninguna página', async ({ page, isMobile }) => {
    await skipIntro(page);
    const errors = collectErrors(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    // Nombre en la navegación → ruta. En escritorio los que están en la barra se usan desde ahí; el resto, desde el menú.
    const destinos: [string, string][] = [
      ['Galería', '/portafolio'],
      ['La experiencia', '/experiencia'],
      ['Estilos', '/estilos'],
      ['El estudio', '/estudio'],
      ['Tatuaje a medida', '/cotizar'],
    ];
    for (const [nombre, ruta] of destinos) {
      // Recorre la página actual (en la portada fija la sección de obra) y luego navega.
      for (let i = 0; i < 25; i++) await page.mouse.wheel(0, 200);
      await page.waitForTimeout(400);
      // Al subir un poco reaparece el encabezado, como lo haría una persona.
      await page.mouse.wheel(0, -300);
      await page.waitForTimeout(600);
      const enBarra = page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: nombre, exact: true });
      if (!isMobile && (await enBarra.isVisible())) {
        await enBarra.click();
      } else {
        await page.getByRole('button', { name: 'Abrir menú' }).click();
        await page.getByRole('navigation', { name: 'Menú' }).getByRole('link', { name: nombre }).click();
      }
      await expect(page).toHaveURL(new RegExp(`${ruta}$`));
      await expect(page.locator('main h1')).toBeVisible();
      await page.getByRole('link', { name: /inicio/i }).first().click();
      await expect(page.locator('main h1')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('portafolio: filtro por estilo y visor a pantalla completa', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/portafolio', { waitUntil: 'networkidle' });
    // El archivo filtrable (la sala de arriba es un recorrido horizontal fijado).
    const archivo = page.getByRole('region', { name: 'El archivo' });
    const items = archivo.locator('a[href^="/portafolio/"]:visible');
    await expect(items.first()).toBeVisible();
    const total = await items.count();
    // Filtrar por un estilo reduce (o mantiene) la cantidad de piezas.
    const filtros = archivo.getByRole('group', { name: 'Estilo' }).getByRole('button');
    if ((await filtros.count()) > 1) {
      await filtros.nth(1).click();
      await expect.poll(() => items.count()).toBeLessThanOrEqual(total);
      await filtros.first().click();
    }
    await items.first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('cotizador: no avanza sin elegir y conserva el progreso', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/cotizar');
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await expect(page.locator('main [role=alert]').first()).toContainText(/estilo/i);
    await page.getByRole('radio').first().click();
    await page.getByRole('button', { name: 'Siguiente', exact: true }).click();
    const title = page.locator('#quote-step-title');
    await expect(title).toContainText(/cuerpo/i);
    await page.reload();
    await expect(title).toContainText(/cuerpo/i);
  });

  test('reservar: muestra artista, servicios y calendario o la alternativa por mensaje', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/reservar');
    const h1 = await page.locator('h1').innerText();
    if (/mensaje/i.test(h1)) {
      await expect(page.getByRole('link', { name: /whatsapp|mensaje/i }).first()).toBeVisible();
      return;
    }
    await expect(page.getByRole('radio').first()).toBeVisible();
  });

  test('contacto: valida antes de enviar', async ({ page }) => {
    await skipIntro(page);
    await page.goto('/contacto');
    await page.getByRole('button', { name: /enviar/i }).first().click();
    await expect(page.locator('[aria-invalid="true"]').first()).toBeVisible();
  });

  test('el panel pide sesión', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/admin(\/entrar)?/);
    await expect(page.getByText(/entrar|sin conectar/i).first()).toBeVisible();
  });
});
