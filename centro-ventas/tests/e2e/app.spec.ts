import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { addProspect, dialog, go, loadExample, metric, noOverflow, openProspect, start, toast } from './util';

const mobile = () => test.info().project.name === 'celular';

test('registrar, editar, detectar duplicado, eliminar y deshacer; todo persiste', async ({ page }) => {
  const errors = await start(page);
  await expect(page.locator('h1')).toContainText('Iker');
  await addProspect(page, 'Café Uno', '311 123 4567');
  await expect(metric(page, 'Prospectos')).toHaveText('1');

  // Validación y duplicado
  await page.getByRole('button', { name: 'Nuevo prospecto' }).filter({ visible: true }).first().click();
  await dialog(page).getByRole('button', { name: 'Guardar prospecto' }).click();
  await expect(dialog(page).getByText('Escribe el nombre del negocio')).toBeVisible();
  await dialog(page).getByLabel('Nombre comercial').fill('Otro nombre');
  await dialog(page).getByLabel('Teléfono').fill('+52 (311) 123-4567');
  await expect(dialog(page).getByText('Ya existe Café Uno con el mismo teléfono')).toBeVisible();
  await expect(dialog(page).getByRole('button', { name: 'Guardar prospecto' })).toBeDisabled();
  await dialog(page).getByRole('button', { name: 'Es otro negocio, guardar igual' }).click();
  await dialog(page).getByRole('button', { name: 'Guardar prospecto' }).click();
  await toast(page, 'Otro nombre agregado');
  await page.reload();
  await expect(metric(page, 'Prospectos')).toHaveText('2');

  await openProspect(page, 'Café Uno');
  await page.getByRole('button', { name: 'Editar' }).first().click();
  await dialog(page).getByLabel('Valor potencial').fill('$12,500');
  await dialog(page).getByLabel('Instagram').fill('@cafeuno');
  await dialog(page).getByLabel('Etapa').selectOption('negociacion');
  await dialog(page).getByLabel('Observaciones').fill('Pedir fotos');
  await dialog(page).getByLabel('Fecha', { exact: true }).fill('2031-05-04');
  await dialog(page).getByRole('button', { name: 'Guardar cambios' }).click();
  await toast(page, 'Cambios guardados');
  await page.reload();
  await expect(page.getByText('$12,500').first()).toBeVisible();
  await expect(page.getByText('80% de probabilidad')).toBeVisible();
  await expect(page.getByText('Pedir fotos')).toBeVisible();
  await expect(page.getByRole('link', { name: /@cafeuno/ })).toHaveAttribute('href', 'https://instagram.com/cafeuno');
  await expect(page.getByText('Llamada programada')).toBeVisible();
  await expect(page.getByText('Por prospectar → Negociación')).toBeVisible();

  await page.getByRole('button', { name: 'Más opciones' }).click();
  await page.getByRole('menuitem', { name: 'Eliminar' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('1 evento');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Eliminar' }).click();
  await toast(page, 'Café Uno eliminado');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await toast(page, 'Cambio deshecho');
  await page.reload();
  await openProspect(page, 'Café Uno');
  await expect(page.getByText('Prospecto agregado')).toBeVisible();
  expect(errors).toEqual([]);
});

test('llamadas en frío: iniciar no cuenta, el resultado sí', async ({ page }) => {
  await start(page);
  await addProspect(page, 'Uno', '3110000001');
  await addProspect(page, 'Dos', '3110000002');
  await addProspect(page, 'Tres', '3110000003');
  await go(page, 'prospeccion');
  const call = page.getByRole('link', { name: 'Llamar a Uno' });
  await expect(call).toHaveAttribute('href', 'tel:+523110000001');
  await call.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
  await call.click();
  const made = page.getByText(/de 20 contactos hoy/).locator('xpath=preceding-sibling::span');
  await expect(made).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Guardar y seguir' })).toBeDisabled();

  await page.getByRole('button', { name: 'No contestó', exact: true }).click();
  await expect(page.getByRole('button', { name: 'En 2 días' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Guardar y seguir' }).click();
  await toast(page, /Llamada registrada · siguiente paso/);
  await expect(page.getByRole('link', { name: 'Llamar a Dos' })).toBeVisible();
  await expect(made).toHaveText('1');

  await page.getByRole('button', { name: 'Interesado' }).click();
  await page.getByLabel('Observaciones').fill('Quiere cotización');
  await page.getByRole('button', { name: 'Mañana', exact: true }).click();
  await page.getByRole('button', { name: 'Guardar y seguir' }).click();
  await page.getByRole('button', { name: 'Número incorrecto' }).click();
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByText('Lista terminada')).toBeVisible();
  await expect(made).toHaveText('2');
  await expect(page.getByText('Exitosos').locator('xpath=following-sibling::dd')).toHaveText('1');
  await expect(page.getByText('Con interés').locator('xpath=following-sibling::dd')).toHaveText('1');

  await go(page, '');
  await expect(metric(page, 'Contactos realizados')).toHaveText('2');
  await expect(metric(page, 'Clientes ganados')).toHaveText('0');
  await openProspect(page, 'Dos');
  await expect(page.getByText('Quiere cotización')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cambiar etapa' })).toContainText(mobile() ? 'Seguimiento' : 'En seguimiento');
  await openProspect(page, 'Tres');
  await expect(page.getByRole('button', { name: /Llamar: Número marcado/ })).toBeDisabled();
});

test('WhatsApp: abre wa.me con el mensaje, registra envío y respuesta', async ({ page, context }) => {
  await context.route('https://wa.me/**', (r) => r.fulfill({ body: 'ok' }));
  await start(page);
  await go(page, 'configuracion');
  await page.getByLabel('Mensaje inicial de WhatsApp').fill('Hola {contacto}, soy {yo}. Vi {negocio}.');
  await page.getByRole('button', { name: 'Guardar', exact: true }).first().click();
  await toast(page, 'Perfil guardado');
  await addProspect(page, 'Tacos', '3111111111');
  await go(page, 'prospeccion');
  await page.getByRole('button', { name: /Mensajes/ }).click();
  const wa = page.getByRole('link', { name: 'Abrir WhatsApp de Tacos' });
  await expect(wa).toHaveAttribute('href', `https://wa.me/523111111111?text=${encodeURIComponent('Hola, soy Iker. Vi Tacos.')}`);
  const [popup] = await Promise.all([context.waitForEvent('page'), wa.click()]);
  await popup.close();
  await page.getByRole('button', { name: 'Ya lo envié' }).click();
  await expect(page.getByText('Esperando respuesta')).toBeVisible();
  await page.getByRole('button', { name: 'Respondió' }).click();
  await dialog(page).getByRole('button', { name: 'Le interesa', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await toast(page, 'Respuesta registrada');
  await expect(page.getByText('Esperando respuesta')).toBeHidden();
  await expect(page.getByText('Respuestas').locator('xpath=following-sibling::dd')).toHaveText('1');
  // Desde la ficha: cerrar la pregunta no registra nada
  await openProspect(page, 'Tacos');
  const n = await page.locator('ol li').count();
  const [p2] = await Promise.all([context.waitForEvent('page'), page.getByRole('link', { name: 'Abrir WhatsApp de Tacos' }).click()]);
  await p2.close();
  await expect(dialog(page)).toContainText('¿Enviaste el mensaje?');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  expect(await page.locator('ol li').count()).toBe(n);
});

test('pipeline: arrastrar o elegir etapa guarda, deja historial y actualiza métricas', async ({ page }) => {
  await start(page);
  await loadExample(page);
  await go(page, 'pipeline');
  const col = (id: string) => page.locator(`[data-stage=${id}]`);
  if (!mobile()) {
    const card = col('por_prospectar').getByRole('link', { name: 'Café Prueba Uno' });
    const a = (await card.boundingBox())!;
    const b = (await col('contactado').boundingBox())!;
    await page.mouse.move(a.x + 60, a.y + 20);
    await page.mouse.down();
    await page.mouse.move(a.x + 90, a.y + 30, { steps: 4 });
    await expect(page.getByText('No interesado', { exact: true })).toBeVisible();
    await page.mouse.move(b.x + 100, b.y + 120, { steps: 12 });
    await page.mouse.up();
    await toast(page, 'Café Prueba Uno: Contactado');
    await expect(page).toHaveURL(/pipeline/);
    await expect(col('contactado').getByText('Café Prueba Uno')).toBeVisible();
  }
  await col('negociacion').getByRole('button', { name: 'Cambiar etapa de Inmobiliaria Prueba' }).click();
  await page.getByRole('menuitem', { name: 'Cliente ganado' }).click();
  await toast(page, 'Cliente ganado: Inmobiliaria Prueba · $45,000');
  await page.getByRole('button', { name: 'Ajustar monto' }).click();
  await dialog(page).getByLabel('Ingreso (MXN)').fill('40000');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await page.reload();
  await expect(col('ganado').getByText('Inmobiliaria Prueba')).toBeVisible();
  await go(page, '');
  await expect(metric(page, 'Clientes ganados')).toHaveText('2');
  await expect(page.getByText('$59,999 en ingresos')).toBeVisible();
  await openProspect(page, 'Inmobiliaria Prueba');
  await expect(page.getByText('Negociación → Cliente ganado')).toBeVisible();
});

test('filtros: funcionan y se recuerdan', async ({ page }) => {
  await start(page);
  await loadExample(page);
  for (const path of ['prospectos', 'pipeline']) {
    await go(page, path);
    if (mobile()) await page.getByRole('button', { name: 'Filtros' }).click();
    await page.getByLabel('Toda categoría').selectOption('Restaurante');
    await expect(page.getByText('2 resultados')).toBeVisible();
    await page.getByLabel('Buscar prospectos').fill('taqueria');
    await expect(page.getByText('1 resultado', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('1 resultado', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Quitar filtros' }).first().click();
    if (mobile()) await page.getByRole('button', { name: 'Filtros' }).click();
    await page.getByLabel('Toda prioridad').selectOption('urgente');
    await expect(page.getByText('1 resultado', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Quitar filtros' }).first().click();
    await page.getByLabel('Cualquier fecha').selectOption('a7');
    await expect(page.getByText('4 resultados')).toBeVisible();
    await page.getByLabel('Todo responsable').selectOption('Iker');
    await expect(page.getByText('4 resultados')).toBeVisible();
    await page.getByRole('button', { name: 'Quitar filtros' }).first().click();
  }
});

test('agenda: programar, reprogramar, completar, cancelar y las tres vistas', async ({ page }) => {
  await start(page);
  await addProspect(page, 'Hotel Sol', '3112223344');
  await go(page, 'agenda');
  await page.getByRole('button', { name: 'Programar', exact: true }).first().click();
  await dialog(page).getByLabel('Tipo').selectOption('visita');
  await dialog(page).getByRole('combobox', { name: 'Prospecto' }).fill('hotel');
  await dialog(page).getByRole('option', { name: /Hotel Sol/ }).getByRole('button').click();
  await dialog(page).getByLabel('Hora').fill('23:50');
  await dialog(page).getByLabel('Lugar').fill('Centro');
  await expect(dialog(page).getByText('Mover a Visita / Reunión')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await toast(page, 'Evento programado');
  await page.reload();
  for (const v of ['Día', 'Mes', 'Semana']) {
    await page.getByRole('button', { name: v, exact: true }).click();
    if (!(mobile() && v === 'Mes')) await expect(page.getByText('Hotel Sol').filter({ visible: true }).first()).toBeVisible();
  }
  // Reprogramar al pasado: queda vencida; de ahí a mañana
  const y = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
  await page.getByRole('button', { name: /Hotel Sol/ }).filter({ visible: true }).last().click();
  await dialog(page).getByLabel('Fecha').fill(y);
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { name: 'Vencidas' })).toBeVisible();
  await page.getByRole('button', { name: /^Reprogramar/ }).filter({ visible: true }).first().click();
  await page.getByRole('menuitem', { name: 'Mañana' }).click();
  await expect(page.getByRole('heading', { name: 'Vencidas' })).toBeHidden();
  await go(page, '');
  await page.getByRole('button', { name: /^Completar: Visita física/ }).click();
  await toast(page, 'Completado');
  await openProspect(page, 'Hotel Sol');
  await expect(page.getByText('Visita realizada').first()).toBeVisible();
  await expect(page.getByText('Visita reprogramada').first()).toBeVisible();
  await page.getByRole('button', { name: 'Seguimiento', exact: true }).click();
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('button', { name: /^Seguimiento · Hotel Sol/ }).click();
  await dialog(page).getByRole('button', { name: 'Cancelar evento' }).click();
  await toast(page, 'Cancelado');
  await expect(page.getByText('Seguimiento cancelado')).toBeVisible();
});

test('tareas: crear, estados, vistas y eliminar', async ({ page }) => {
  await start(page);
  await go(page, 'tareas');
  await page.getByRole('button', { name: 'Nueva tarea' }).click();
  await dialog(page).getByLabel('Título').fill('Preparar cotización');
  await dialog(page).getByLabel('Prioridad').selectOption('alta');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await toast(page, 'Tarea creada');
  await page.getByRole('button', { name: /^Hoy/ }).click();
  await page.getByRole('button', { name: /^Preparar cotización/ }).click();
  await dialog(page).getByLabel('Estado').selectOption('en_progreso');
  await dialog(page).getByLabel('Fecha límite').fill('2020-01-01');
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await page.getByRole('button', { name: /^Vencidas/ }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Completar: Preparar cotización' }).click();
  await expect(page.getByText('Nada vencido')).toBeVisible();
  await page.getByRole('button', { name: 'Completadas' }).click();
  await page.getByRole('button', { name: /^Preparar cotización/ }).click();
  await dialog(page).getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Todavía no completas tareas')).toBeVisible();
});

test('propuesta crea su tarea de seguimiento y las sugerencias se pueden aceptar o posponer', async ({ page }) => {
  await start(page);
  await loadExample(page);
  await go(page, '');
  const row = page.getByRole('listitem').filter({ hasText: 'Propuesta enviada sin seguimiento programado' });
  await row.getByRole('button', { name: 'Seguimiento mañana' }).click();
  await toast(page, 'Seguimiento creado para mañana');
  await expect(row).toBeHidden();
  const retry = page.getByRole('listitem').filter({ hasText: 'No contestó y no hay un siguiente intento' });
  await retry.getByRole('button', { name: 'Después' }).click();
  await expect(retry).toBeHidden();
  await page.reload();
  await expect(page.getByText('Lo que tienes que hacer hoy')).toBeVisible();
  await expect(retry).toBeHidden();
  await page.getByRole('button', { name: 'Registrar propuesta' }).click();
  await dialog(page).getByRole('combobox', { name: 'Prospecto' }).fill('dental');
  await page.keyboard.press('Enter');
  await dialog(page).getByLabel('Monto de la propuesta').fill('15000');
  await noOverflow(page);
  await dialog(page).getByRole('button', { name: 'Guardar' }).click();
  await toast(page, 'Propuesta registrada');
  await openProspect(page, 'Dental Prueba');
  await expect(page.getByText('$15,000').first()).toBeVisible();
  await expect(page.getByText(/Dar seguimiento a la propuesta/).first()).toBeVisible();
});

test('CSV: exporta e importa sin duplicar', async ({ page }) => {
  await start(page);
  await go(page, 'prospectos');
  const csv = 'Negocio,Teléfono,Ciudad,Valor\nUno,3110000001,Tepic,"$1,500"\nDos,3110000002,Xalisco,\nUno bis,311 000 0001,,\n,555,,\n';
  const load = async (name: string, text: string) => {
    await page.getByRole('button', { name: 'Importar' }).first().click();
    await dialog(page).getByLabel('Archivo CSV').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
  };
  await load('a.csv', csv);
  await expect(dialog(page).getByText(/Uno bis tiene el mismo teléfono que Uno/)).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Importar 2' }).click();
  await toast(page, '2 prospectos importados');
  await expect(page.getByText('2 negocios registrados')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar' }).click()]);
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('Nombre comercial');
  expect(text).toContain('1500');
  await load('b.csv', text);
  await expect(dialog(page).getByRole('button', { name: 'Importar 0' })).toBeDisabled();
});

test('estadísticas responden al periodo y no fallan vacías', async ({ page }) => {
  const errors = await start(page);
  await go(page, 'estadisticas');
  await expect(page.getByText('Todavía no hay nada que medir')).toBeVisible();
  await addProspect(page, 'Solo', '3119999999');
  await expect(metric(page, 'Tasa de conversión')).toHaveText('—');
  await loadExample(page);
  await go(page, 'estadisticas');
  await page.getByRole('button', { name: '90 días' }).click();
  await expect(metric(page, 'Clientes cerrados')).toHaveText('1');
  await expect(metric(page, 'Prospectos agregados')).toHaveText('13');
  await page.getByRole('button', { name: '7 días' }).click();
  await expect(metric(page, 'Clientes cerrados')).toHaveText('0');
  await page.getByRole('button', { name: 'Personalizado' }).click();
  await page.getByLabel('Desde').fill('2020-01-01');
  await page.getByLabel('Hasta').fill('2020-02-01');
  await expect(metric(page, 'Prospectos agregados')).toHaveText('0');
  await page.getByRole('button', { name: 'Este año' }).click();
  expect(errors).toEqual([]);
});

test('notas en el historial y filtros de actividad', async ({ page }) => {
  await start(page);
  await addProspect(page, 'Uno', '3110000001');
  await go(page, 'actividad');
  await page.getByRole('button', { name: 'Opciones: Prospecto agregado' }).click();
  await page.getByRole('menuitem', { name: 'Agregar nota' }).click();
  await page.getByLabel('Nota', { exact: true }).fill('Lo vi en la calle');
  await page.getByRole('button', { name: 'Guardar nota' }).click();
  await page.reload();
  await expect(page.getByText('Lo vi en la calle')).toBeVisible();
  await page.getByRole('button', { name: 'Llamadas' }).click();
  await expect(page.getByText('Nada con esos filtros')).toBeVisible();
  await page.getByRole('button', { name: 'Ver todo' }).click();
  await expect(page.getByText('Prospecto agregado')).toBeVisible();
});

test('búsqueda, atajos y avisos', async ({ page }) => {
  await start(page);
  await loadExample(page);
  await go(page, '');
  if (!mobile()) {
    await page.keyboard.press('Control+k');
    await page.getByPlaceholder(/Busca un negocio/).fill('5551006');
    await page.keyboard.press('Enter');
    await expect(page.locator('h1')).toHaveText('Hotel Prueba Centro');
    for (const [k, t] of [['n', 'Nuevo prospecto'], ['l', 'Registrar llamada'], ['w', 'Registrar WhatsApp'], ['v', 'Programar'], ['s', 'Programar'], ['p', 'Registrar propuesta'], ['t', 'Nueva tarea'], ['?', 'Atajos de teclado']]) {
      await page.keyboard.press(k);
      await expect(dialog(page).getByRole('heading', { name: t })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();
    }
    await page.keyboard.press('t');
    await dialog(page).getByLabel('Título').fill('Con atajo');
    await page.keyboard.press('Control+Enter');
    await toast(page, 'Tarea creada');
    await page.keyboard.press('3');
    await expect(page.locator('h1')).toHaveText('Pipeline comercial');
  } else {
    await page.getByRole('button', { name: 'Buscar' }).click();
    await page.getByPlaceholder(/Busca un negocio/).fill('hotel');
    await page.getByRole('option', { name: /Hotel Prueba Centro/ }).first().click();
    await expect(page.locator('h1')).toHaveText('Hotel Prueba Centro');
    for (const n of ['Prospectos', 'Agenda', 'Tareas', 'Actividad', 'Estadísticas', 'Configuración']) {
      await page.getByRole('button', { name: 'Más', exact: true }).click();
      await page.getByRole('menuitem', { name: n }).click();
      await expect(page.locator('h1')).toHaveText(n);
    }
  }
  await page.getByRole('button', { name: /^Notificaciones: 2 vencidas/ }).filter({ visible: true }).click();
  await page.getByRole('button', { name: /Mandar contrato/ }).filter({ visible: true }).last().click();
  await expect(dialog(page).getByRole('heading', { name: 'Editar tarea' })).toBeVisible();
});

test('ninguna pantalla se desborda en iPhone, iPad ni escritorio', async ({ page }) => {
  await start(page);
  await loadExample(page);
  const sizes = mobile() ? [[320, 640], [393, 852]] : [[820, 1180], [1024, 768], [1920, 1080]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const p of ['', 'prospeccion', 'pipeline', 'prospectos', 'agenda', 'tareas', 'actividad', 'estadisticas', 'configuracion']) {
      await go(page, p);
      await noOverflow(page, p || 'overview');
    }
  }
});
