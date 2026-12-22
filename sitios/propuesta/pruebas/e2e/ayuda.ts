import { randomInt, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test as base, type Page } from "@playwright/test";

const sinSesion = { auth: { persistSession: false } };
/** Con la llave secreta, para crear cuentas. A propósito no puede borrar solicitudes. */
export const servicio = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, sinSesion);
/** Con la sesión de un administrador de prueba: lee, compara y limpia lo que crean las pruebas. */
export const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, sinSesion);

export const CLAVE = "Prueba-e2e-larga-2026";
export async function cuenta(admin: boolean) {
  const correo = `e2e-${randomUUID()}@prueba.test`;
  const { data, error } = await servicio.auth.admin.createUser({ email: correo, password: CLAVE, email_confirm: true });
  if (error) throw error;
  if (admin) {
    const { error: e } = await servicio.from("administradores").insert({ usuario_id: data.user.id });
    if (e) throw e;
  }
  return { id: data.user.id, correo };
}
export const quitarCuenta = (id: string) => servicio.auth.admin.deleteUser(id);

/** Un nombre que no se repite, para encontrar y limpiar lo que creó cada prueba. */
export const unico = (nombre: string) => `${nombre} ${randomUUID().slice(0, 8)}`;
export const ipFalsa = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

/**
 * Prueba con una dirección propia (para no topar con el límite de envíos) que
 * falla si la página escribe errores en la consola o lanza una excepción.
 */
export const test = base.extend<{ errores: string[] }, { limpieza: void }>({
  limpieza: [
    async ({}, usar) => {
      const a = await cuenta(true);
      const { error } = await db.auth.signInWithPassword({ email: a.correo, password: CLAVE });
      if (error) throw error;
      await usar();
      await quitarCuenta(a.id);
    },
    { scope: "worker", auto: true },
  ],
  extraHTTPHeaders: async ({}, usar) => usar({ "x-forwarded-for": ipFalsa() }),
  errores: [
    async ({ page }, usar) => {
      const errores: string[] = [];
      page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errores.push(m.text()); });
      page.on("pageerror", (e) => errores.push(String(e)));
      await usar(errores);
      expect(errores, "La consola debe quedar limpia").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), "Sin desplazamiento horizontal").toBeLessThanOrEqual(0);

export async function abrir(page: Page) {
  await page.goto("/");
  await page.mouse.click(4, 300); // un toque salta la introducción
  await expect(page.locator("[data-intro]")).toHaveCount(0);
}

/** Entra al formulario por el paso indicado, con un borrador ya guardado. */
export async function abrirEn(page: Page, paso: string, etapa: number, respuestas: object) {
  await page.addInitScript(([p, e, r]) => {
    if (sessionStorage.getItem("sembrado")) return;
    sessionStorage.setItem("sembrado", "1");
    localStorage.setItem("vantia:borrador:1", JSON.stringify({ respuestas: r, paso: p, etapa: e, guardado: Date.now() }));
  }, [paso, etapa, respuestas] as const);
  await abrir(page);
  await page.getByRole("button", { name: "Continuar mi propuesta" }).click();
  await expect(page.locator(`[data-paso="${paso}"]`)).toBeVisible();
  await expect(page.locator("[data-cortina]")).toHaveCount(0);
}

export const siguiente = (page: Page) => page.getByRole("button", { name: "Siguiente" }).click();
export const enPaso = (page: Page, paso: string) => expect(page.locator(`[data-paso="${paso}"] h1`)).toHaveCount(1).then(() => expect(page.locator(`[data-paso="${paso}"]`)).toBeVisible());
export const elegir = (page: Page, texto: string) => page.locator("[data-paso] label").filter({ hasText: texto }).first().click();
