import { expect, test, type Page } from '@playwright/test';
import { addProspect, dialog, go, loadExample, metric, openProspect, start, toast } from './util';

/** Contra un Supabase real de pruebas: SUPABASE_URL y SUPABASE_ANON_KEY */
const url = process.env.SUPABASE_URL!;
const key = process.env.SUPABASE_ANON_KEY!;
test.skip(!url || !key, 'Sin Supabase de pruebas');

const mail = () => `p${Date.now()}${Math.floor(Math.random() * 1e6)}@prueba.test`;
const PASS = 'clave-larga-123';
async function signUp(page: Page, email: string, name = 'Iker Nube') {
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Correo').fill(email);
  await page.getByLabel('Contraseña').fill(PASS);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.locator('h1')).not.toHaveText('Crea tu cuenta');
}
async function connect(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ya tengo Supabase, conectar' }).click();
  await page.getByLabel(/Dirección del proyecto/).fill(url);
  await page.getByLabel(/Clave pública/).fill(key);
  await page.getByRole('button', { name: 'Conectar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible();
}

test('pasa de local a la nube y se ve igual en otro dispositivo', async ({ page, browser }) => {
  await start(page);
  await loadExample(page);
  await go(page, 'configuracion');
  await page.getByLabel(/Dirección del proyecto/).fill(url);
  await page.getByLabel(/Clave pública/).fill('mala');
  await page.getByRole('button', { name: 'Conectar la nube' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'no parece de Supabase' })).toBeVisible();
  await page.getByLabel(/Clave pública/).fill(key);
  await page.getByRole('button', { name: 'Conectar la nube' }).click();
  const email = mail();
  await signUp(page, email);
  // Se queda en Configuración, donde se ofrece subir lo que ya había
  await go(page, '');
  await expect(page.locator('h1')).toContainText('Iker');
  await expect(metric(page, 'Prospectos')).toHaveText('0');
  await go(page, 'configuracion');
  await page.getByRole('button', { name: 'Subirlos a mi cuenta' }).click();
  await toast(page, 'Tus datos ya están en la nube');
  const link = await page.getByLabel('Enlace para otro dispositivo').inputValue();

  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await expect(other.getByText(new URL(url).host)).toBeVisible();
  await other.getByRole('button', { name: 'Conectar', exact: true }).click();
  await other.getByLabel('Correo').fill(email);
  await other.getByLabel('Contraseña').fill('incorrecta');
  await other.getByRole('button', { name: 'Entrar' }).click();
  await expect(other.getByText('Correo o contraseña incorrectos.')).toBeVisible();
  await other.getByLabel('Contraseña').fill(PASS);
  await other.getByRole('button', { name: 'Entrar' }).click();
  await expect(metric(other, 'Prospectos')).toHaveText('12');
  await expect(metric(other, 'Contactos realizados')).toHaveText('19');

  // Un cambio en un dispositivo aparece en el otro
  await openProspect(other, 'Boutique Prueba');
  await other.getByRole('button', { name: 'Registrar' }).click();
  await other.getByRole('menuitem', { name: 'Nota' }).click();
  await dialog(other).getByLabel('Observaciones').fill('Nota desde el celular');
  await dialog(other).getByRole('button', { name: 'Guardar' }).click();
  await toast(other, 'Nota guardada');
  await openProspect(page, 'Boutique Prueba');
  await expect(page.getByText('Nota desde el celular')).toBeVisible();
  await other.context().close();
});

test('cada cuenta ve solo lo suyo, y todo tipo de cambio persiste', async ({ page }) => {
  await connect(page);
  const first = mail();
  await signUp(page, first);
  await addProspect(page, 'Secreto de A', '3110000001');
  await openProspect(page, 'Secreto de A');
  await page.getByRole('button', { name: 'Editar' }).first().click();
  await dialog(page).getByLabel('Valor potencial').fill('8000');
  await dialog(page).getByLabel('Etapa').selectOption('visita');
  await dialog(page).getByLabel('Fecha', { exact: true }).fill('2031-01-05');
  await dialog(page).getByLabel('Hora').fill('16:30');
  await dialog(page).getByRole('button', { name: 'Guardar cambios' }).click();
  await page.getByRole('button', { name: 'Tarea', exact: true }).click();
  await dialog(page).getByLabel('Título').fill('Tarea en nube');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await toast(page, 'Tarea creada');
  await page.reload();
  await expect(page.getByText('$8,000').first()).toBeVisible();
  await expect(page.getByText(/5 ene 2031, 4:30/)).toBeVisible();
  await page.getByRole('button', { name: 'Completar: Tarea en nube' }).click();
  await toast(page, 'Tarea completada');
  await page.getByRole('button', { name: 'Más opciones' }).click();
  await page.getByRole('menuitem', { name: 'Eliminar' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
  await page.getByRole('button', { name: 'Deshacer' }).first().click();
  await toast(page, 'Cambio deshecho');
  await go(page, 'prospectos');
  await expect(page.getByRole('button', { name: 'Secreto de A' }).filter({ visible: true }).first()).toBeVisible();

  const out = test.info().project.name === 'celular'
    ? async () => { await page.getByRole('button', { name: 'Más', exact: true }).click(); await page.getByRole('menuitem', { name: 'Cerrar sesión' }).click(); }
    : () => page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await out();
  await expect(page.getByRole('heading', { name: 'Inicia sesión' })).toBeVisible();
  await signUp(page, mail(), 'Otra persona');
  await go(page, '');
  await expect(metric(page, 'Prospectos')).toHaveText('0');
  await expect(page.getByText('Secreto de A')).toHaveCount(0);
});

test('si el guardado falla, avisa y no finge que quedó', async ({ page }) => {
  await connect(page);
  await signUp(page, mail());
  await page.route('**/rpc/apply_batch', (r) => r.abort());
  await page.getByRole('button', { name: 'Nuevo prospecto' }).filter({ visible: true }).first().click();
  await dialog(page).getByLabel('Nombre comercial').fill('No se guarda');
  await dialog(page).getByRole('button', { name: 'Guardar prospecto' }).click();
  await toast(page, 'No se guardó el cambio');
  await expect(metric(page, 'Prospectos')).toHaveText('0');
  await page.unroute('**/rpc/apply_batch');
  await addProspect(page, 'Ahora sí', '3110000009');
  await page.reload();
  await expect(metric(page, 'Prospectos')).toHaveText('1');
});

test('si faltan las tablas, da el código para crearlas', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  let empty = true;
  await page.route('**/rest/v1/**', (r) => (empty
    ? r.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, json: { code: 'PGRST205', message: 'Could not find the table' } })
    : r.continue()));
  await connect(page);
  await signUp(page, mail());
  await expect(page.getByRole('heading', { name: 'Falta crear las tablas' })).toBeVisible();
  await page.getByRole('button', { name: 'Copiar código' }).click();
  await toast(page, 'Código copiado');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('create table if not exists public.prospects');
  empty = false;
  await page.getByRole('button', { name: 'Volver a intentar' }).click();
  await expect(page.getByText('Lo que tienes que hacer hoy')).toBeVisible();
});
