import { expect, type Page } from '@playwright/test';
import { backup } from './ejemplo';

export async function start(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.getByLabel('Tu nombre').fill('Iker');
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await expect(page.getByText('Lo que tienes que hacer hoy')).toBeVisible();
  return errors;
}
export async function loadExample(page: Page) {
  await go(page, 'configuracion');
  await page.getByLabel('Archivo de respaldo').setInputFiles({ name: 'r.json', mimeType: 'application/json', buffer: Buffer.from(backup()) });
  await toast(page, 'Respaldo restaurado');
}
export async function go(page: Page, path: string) {
  await page.goto(path ? `/${path}/` : '/');
  await expect(page.locator('h1')).toBeVisible();
}
export const dialog = (page: Page) => page.getByRole('dialog');
export const toast = (page: Page, text: string | RegExp) => expect(page.locator('[data-sonner-toast]').filter({ hasText: text }).first()).toBeVisible();
/** Un indicador del Overview o de Estadísticas por su nombre */
export const metric = (page: Page, label: string) => page.getByText(label, { exact: true }).locator('xpath=following-sibling::p[1]');
export async function openProspect(page: Page, name: string) {
  await go(page, 'prospectos');
  await page.getByRole('button', { name, exact: false }).filter({ visible: true }).first().click();
  await expect(page.locator('h1')).toHaveText(name);
}
export async function addProspect(page: Page, name: string, phone: string) {
  await page.getByRole('button', { name: 'Nuevo prospecto' }).filter({ visible: true }).first().click();
  await dialog(page).getByLabel('Nombre comercial').fill(name);
  await dialog(page).getByLabel('Teléfono').fill(phone);
  await dialog(page).getByRole('button', { name: 'Guardar prospecto' }).click();
  await toast(page, `${name} agregado`);
}
/** Nada se sale de la pantalla. Se compara con el ancho real: un celular «agranda» la página si algo la desborda. */
export async function noOverflow(page: Page, where = '') {
  const w = page.viewportSize()!.width;
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: `ancho de ${where || 'la pantalla'} a ${w}` }).toBeLessThanOrEqual(w);
}
