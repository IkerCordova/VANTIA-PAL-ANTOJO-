import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import type { APIRequestContext, Page } from "@playwright/test";
import { ejemplo } from "../ejemplo";
import type { Respuestas } from "@/lib/esquema";
import { CLAVE, cuenta, db, expect, ipFalsa, quitarCuenta, sinDesborde, test, unico } from "./ayuda";

const RESEND = "http://127.0.0.1:4010";
const BUZON = "http://127.0.0.1:54324";

async function crear(request: APIRequestContext, cambios: Partial<Respuestas>) {
  const r = await request.post("/api/solicitudes", { data: { respuestas: ejemplo(cambios) }, headers: { "x-forwarded-for": ipFalsa() } });
  expect(r.status()).toBe(201);
  const { folio } = await r.json();
  const { data } = await db.from("solicitudes").select("id").eq("folio", folio).single();
  return { id: data!.id as string, folio: folio as string };
}

async function entrar(page: Page, correo: string, clave = CLAVE) {
  await page.getByLabel("Correo").fill(correo);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Entrar" }).click();
}

let admin: Awaited<ReturnType<typeof cuenta>>;
test.beforeAll(async () => { admin = await cuenta(true); });
test.afterAll(async () => { await quitarCuenta(admin.id); });

test("sin sesión no se ve nada del panel", async ({ page, request }) => {
  const { id, folio } = await crear(request, { negocio: unico("Privada") });
  for (const ruta of ["/admin", "/admin/solicitudes", `/admin/solicitudes/${id}`, "/admin/ajustes", "/admin/contrasena", "/admin/exportar"]) {
    const r = await request.get(ruta, { maxRedirects: 0 });
    expect(r.status(), ruta).toBe(307);
    expect(r.headers()["location"], ruta).toContain("/admin/entrar");
    expect(await r.text(), ruta).not.toContain(folio);
  }
  // Tampoco con una cookie inventada.
  const falsa = await request.get(`/admin/solicitudes/${id}`, { maxRedirects: 0, headers: { cookie: "sb-127-auth-token=base64-eyJhIjoxfQ" } });
  expect(falsa.status()).toBe(307);

  await page.goto(`/admin/solicitudes/${id}`);
  await expect(page.getByRole("heading", { name: "Panel de VANTIA" })).toBeVisible();
  await entrar(page, admin.correo);
  await expect(page, "Después de entrar regresa a donde iba").toHaveURL(`/admin/solicitudes/${id}`);
  await db.from("solicitudes").delete().eq("id", id);
});

test("el acceso rechaza contraseñas malas, cuentas sin permiso y destinos externos", async ({ page }) => {
  const ajena = await cuenta(false);
  await page.goto("/admin/entrar?ir=https://sitio-malo.test");
  await entrar(page, admin.correo, "otra-clave-larga");
  await expect(page.getByText("El correo o la contraseña no son correctos.")).toBeVisible();
  await expect(page.getByLabel("Correo"), "No se borra lo escrito").toHaveValue(admin.correo);
  await entrar(page, ajena.correo);
  await expect(page.getByText("Esta cuenta no tiene acceso al panel.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/entrar/);
  await page.goto("/admin/entrar?ir=https://sitio-malo.test");
  await entrar(page, admin.correo);
  await expect(page).toHaveURL("/admin");

  // La misma cuenta sin permiso, hablando directo con Supabase, no lee nada.
  const directo = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await directo.auth.signInWithPassword({ email: ajena.correo, password: CLAVE });
  expect((await directo.from("solicitudes").select("id")).data ?? []).toEqual([]);
  expect((await directo.from("administradores").insert({ usuario_id: ajena.id })).error).toBeTruthy();
  await quitarCuenta(ajena.id);
});

test("con internet lento, la contraseña nunca queda en la dirección", async ({ page }) => {
  await page.route("**/*.js*", async (r) => { await new Promise((x) => setTimeout(x, 1500)); await r.continue(); });
  await page.goto("/admin/entrar", { waitUntil: "commit" });
  await page.getByLabel("Correo").fill(admin.correo);
  await page.getByLabel("Contraseña").fill(CLAVE);
  await expect(page.getByRole("button", { name: "Entrar" })).toBeDisabled();
  await page.getByLabel("Contraseña").press("Enter");
  await page.waitForTimeout(300);
  expect(page.url()).not.toContain("contrasena");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL("/admin");
});

test("resumen, búsqueda, filtros y orden @movil", async ({ page, request }) => {
  const marca = randomUUID().slice(0, 8);
  const numero = `311${String(Date.now()).slice(-7)}`;
  await crear(request, { negocio: `Clínica Ñandú ${marca}`, giro: "Dentista", nicho: "salud", presupuesto: "r20_mas", whatsapp: numero, nombre: "José Núñez" });
  const segunda = await crear(request, { negocio: `Barbería ${marca}`, giro: "Barbería", nicho: "belleza", presupuesto: "r5_7", nombre: "Luis" });
  await page.goto("/admin");
  await entrar(page, admin.correo);

  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
  for (const t of ["Total de solicitudes", "Nuevas", "En revisión", "Propuestas enviadas", "Proyectos aceptados", "Se convierten en cliente"]) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
  const { count } = await db.from("solicitudes").select("id", { count: "exact", head: true });
  expect(Math.abs(Number(await page.locator("section[aria-label=Indicadores] p").nth(1).innerText()) - count!)).toBeLessThan(15); // otras pruebas corren a la vez
  await sinDesborde(page);

  await page.getByRole("link", { name: /^Solicitudes/ }).first().click();
  const buscar = page.getByLabel("Buscar solicitudes");
  await buscar.fill(marca);
  await expect(page.getByRole("status")).toHaveText("2 solicitudes");
  await expect(buscar, "Escribir no pierde el foco").toBeFocused();
  await sinDesborde(page);
  const nombres = () => page.locator("a:visible").filter({ hasText: marca }).allInnerTexts();
  expect((await nombres())[0]).toContain("Barbería");
  await page.getByLabel("Orden").selectOption("antiguas");
  await expect.poll(async () => (await nombres())[0]).toContain("Ñandú");

  await page.getByLabel("Nicho").selectOption("salud");
  await expect(page.getByRole("status")).toHaveText("1 solicitud");
  await page.getByLabel("Presupuesto").selectOption("r5_7");
  await expect(page.getByRole("heading", { name: "Nada coincide con esa búsqueda" })).toBeVisible();
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(page).toHaveURL(/\/admin\/solicitudes(\?orden=antiguas)?$/);

  for (const [texto, espera] of [["clinica nandu " + marca, "Ñandú"], [`${numero.slice(0, 3)} ${numero.slice(3, 6)}-${numero.slice(6)}`, "Ñandú"], [segunda.folio.toLowerCase(), "Barbería"]] as const) {
    await buscar.fill(texto);
    await expect.poll(async () => (await nombres()).join(), { message: texto }).toMatch(new RegExp(`^[^,]*${espera}`));
    await expect(page.getByRole("status"), texto).toHaveText("1 solicitud");
  }
  // Los comodines de SQL se buscan como texto.
  await buscar.fill(`%${marca}_`);
  await expect(page.getByRole("heading", { name: "Nada coincide con esa búsqueda" })).toBeVisible();
  await db.from("solicitudes").delete().like("negocio", `%${marca}`);
});

test("ficha: estado, notas, contacto y eliminar @movil", async ({ page, request, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const negocio = unico("Ficha");
  const { id, folio } = await crear(request, { negocio, correo: "ficha@prueba.test" });
  await page.goto(`/admin/solicitudes/${id}`);
  await entrar(page, admin.correo);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(negocio);
  await sinDesborde(page);
  for (const t of ["Conozcamos tu negocio", "Tu proyecto digital", "Referencias e inspiración", "Alcance y presupuesto", "Información de contacto"]) await expect(page.getByRole("heading", { name: t })).toBeVisible();
  await expect(page.getByText("Reparto propio")).toBeVisible();

  const estado = page.getByLabel("Estado");
  await estado.selectOption("propuesta_enviada");
  await expect(page.getByRole("listitem").filter({ hasText: "Propuesta enviada" })).toBeVisible();
  await expect(estado).toBeEnabled();
  await estado.selectOption("cliente_convertido");
  await expect(page.getByRole("listitem").filter({ hasText: "Cliente convertido" })).toBeVisible();
  await page.reload();
  await expect(estado).toHaveValue("cliente_convertido");
  const { data } = await db.from("solicitudes").select("estado,enviada_en,convertida_en").eq("id", id).single();
  expect(data).toMatchObject({ estado: "cliente_convertido", enviada_en: expect.any(String), convertida_en: expect.any(String) });

  await page.getByLabel("Nueva nota interna").fill("Llamar el lunes.\nPide <b>menú</b>.");
  await page.getByRole("button", { name: "Guardar nota" }).click();
  const nota = page.getByRole("listitem").filter({ hasText: "Pide <b>menú</b>." });
  await expect(nota).toBeVisible();
  await expect(page.getByLabel("Nueva nota interna")).toHaveValue("");
  await nota.getByRole("button", { name: "Eliminar nota" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(nota).toHaveCount(0);

  await expect(page.getByRole("link", { name: "Abrir WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/523111234567\?text=Hola%20Ana/);
  await page.getByRole("button", { name: "Copiar datos" }).click();
  await expect(page.getByRole("button", { name: "Copiado" })).toBeVisible();
  const copiado = await page.evaluate(() => navigator.clipboard.readText());
  for (const t of ["Ana Pérez Ruiz", negocio, "ficha@prueba.test", "+52 311 123 4567"]) expect(copiado).toContain(t);

  await page.getByRole("button", { name: "Eliminar solicitud" }).click();
  await expect(page.getByRole("dialog")).toContainText(folio);
  await page.getByRole("button", { name: "Cancelar" }).click();
  expect((await db.from("solicitudes").select("id").eq("id", id)).data).toHaveLength(1);
  await page.getByRole("button", { name: "Eliminar solicitud" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL("/admin/solicitudes");
  expect((await db.from("solicitudes").select("id").eq("id", id)).data).toEqual([]);
});

test("exporta a CSV lo filtrado, sin fórmulas peligrosas", async ({ page, request }) => {
  const marca = randomUUID().slice(0, 8);
  await crear(request, { negocio: `=cmd("${marca}")`, descripcion: 'Con "comillas", comas\ny renglones' });
  await page.goto(`/admin/solicitudes?q=${marca}`);
  await entrar(page, admin.correo);
  await expect(page.getByRole("status")).toHaveText("1 solicitud");
  const [archivo] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exportar resultados a CSV" }).click()]);
  expect(archivo.suggestedFilename()).toMatch(/^vantia-solicitudes-\d{4}-\d\d-\d\d\.csv$/);
  const csv = await readFile(await archivo.path(), "utf8");
  expect(csv.charCodeAt(0)).toBe(0xfeff);
  expect(csv).toContain(`"'=cmd(""${marca}"")"`);
  expect(csv).toContain('Con ""comillas"", comas\ny renglones');
  expect(csv).toContain("$10,000 – $20,000 MXN");
  expect(csv.match(/VNT-\d+/g)).toHaveLength(1);
  await db.from("solicitudes").delete().like("negocio", `%${marca}%`);
});

test("ajustes y avisos por correo, incluido un fallo", async ({ page, request }) => {
  const { data: antes } = await db.from("ajustes").select("tiempo_respuesta,correos_aviso").single();
  const buzon = `avisos-${randomUUID().slice(0, 8)}@prueba.test`;
  const recibidos = async () => ((await (await fetch(`${RESEND}/recibidos`)).json()) as { to: string[]; subject: string; html: string; text: string; reply_to?: string; clave: string; autorizacion: string }[]).filter((c) => c.to.includes(buzon));
  const ids: string[] = [];
  try {
    await page.goto("/admin/ajustes");
    await entrar(page, admin.correo);
    await page.getByLabel("Correos que reciben avisos").fill("esto no es correo");
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(page.getByText("Revisa este correo: esto")).toBeVisible();
    await page.getByLabel("Tiempo estimado de respuesta").fill("un día hábil");
    await page.getByLabel("Correos que reciben avisos").fill(buzon);
    await page.getByRole("button", { name: "Guardar ajustes" }).click();
    await expect(page.getByText("Ajustes guardados.")).toBeVisible();
    await page.getByRole("button", { name: "Enviar correo de prueba" }).click();
    await expect(page.getByText(`Correo de prueba enviado a ${buzon}.`)).toBeVisible();

    const negocio = unico("Aviso <b>");
    const r = await request.post("/api/solicitudes", { data: { respuestas: ejemplo({ negocio }) }, headers: { "x-forwarded-for": ipFalsa() } });
    const cuerpo = await r.json();
    expect(cuerpo.tiempoRespuesta).toBe("un día hábil");
    const { data: s } = await db.from("solicitudes").select("id").eq("folio", cuerpo.folio).single();
    ids.push(s!.id);
    await expect.poll(async () => (await recibidos()).filter((c) => c.subject.includes(cuerpo.folio)).length).toBe(1);
    const correo = (await recibidos()).find((c) => c.subject.includes(cuerpo.folio))!;
    expect(correo.subject).toBe(`Nueva solicitud: ${negocio} (${cuerpo.folio})`);
    expect(correo.reply_to).toBe("ana@lacasona.mx");
    expect(correo.html).toContain(`http://127.0.0.1:3000/admin/solicitudes/${s!.id}`);
    expect(correo.html).not.toContain("Aviso <b>");
    for (const t of ["Ana Pérez Ruiz", "+52 311 123 4567", "$10,000 – $20,000 MXN", "Página web corporativa"]) expect(correo.text).toContain(t);
    await expect.poll(async () => (await db.from("solicitudes").select("aviso_estado").eq("id", s!.id).single()).data!.aviso_estado).toBe("enviado");

    // Si el correo falla, la solicitud se guarda igual y el panel ofrece reintentar.
    await fetch(`${RESEND}/fallar`);
    const otra = await crear(request, { negocio: unico("Aviso fallido") });
    ids.push(otra.id);
    await expect.poll(async () => (await db.from("solicitudes").select("aviso_estado").eq("id", otra.id).single()).data!.aviso_estado).toBe("error");
    await page.goto(`/admin/solicitudes/${otra.id}`);
    await expect(page.getByText("El dominio no está verificado")).toBeVisible();
    await fetch(`${RESEND}/reiniciar`);
    await page.getByRole("button", { name: "Enviar aviso otra vez" }).click();
    await expect(page.getByText("Aviso por correo enviado.")).toBeVisible();
    expect((await recibidos()).filter((c) => c.subject.includes(otra.folio))).toHaveLength(1);
  } finally {
    await fetch(`${RESEND}/reiniciar`);
    await db.from("ajustes").update(antes!).eq("id", true);
    if (ids.length) await db.from("solicitudes").delete().in("id", ids);
  }
});

test("recupera la contraseña con el enlace del correo y cierra sesión", async ({ page }) => {
  const olvidadizo = await cuenta(true);
  await page.goto("/admin/entrar");
  await page.getByRole("link", { name: "Olvidé mi contraseña" }).click();
  // Las dos pantallas tienen un campo "Correo": hay que estar ya en la segunda.
  await expect(page.getByRole("heading", { name: "Recupera tu acceso" })).toBeVisible();
  await page.getByLabel("Correo").fill(olvidadizo.correo);
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByText("Si ese correo tiene acceso")).toBeVisible();
  let enlace = "";
  await expect.poll(async () => {
    const { messages } = await (await fetch(`${BUZON}/api/v1/search?query=${encodeURIComponent(`to:${olvidadizo.correo}`)}`)).json();
    if (!messages?.length) return "";
    const m = await (await fetch(`${BUZON}/api/v1/message/${messages[0].ID}`)).json();
    return (enlace = /href="([^"]+)"/.exec(m.HTML)?.[1]?.replaceAll("&amp;", "&") ?? "");
  }).toContain("/verify");
  await page.goto(enlace);
  await expect(page).toHaveURL("/admin/contrasena");
  const nueva = "Una-clave-nueva-2027";
  await page.getByLabel("Contraseña nueva").fill(nueva);
  await page.getByLabel("Repítela").fill(`${nueva}x`);
  await page.getByRole("button", { name: "Guardar y entrar" }).click();
  await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
  await page.getByLabel("Repítela").fill(nueva);
  await page.getByRole("button", { name: "Guardar y entrar" }).click();
  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
  // La cookie de sesión no está al alcance de JavaScript.
  expect(await page.evaluate(() => document.cookie)).not.toContain("auth-token");
  await page.getByRole("button", { name: "Salir" }).locator("visible=true").click();
  await expect(page).toHaveURL("/admin/entrar");
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/entrar/);
  await entrar(page, olvidadizo.correo, nueva);
  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
  await quitarCuenta(olvidadizo.id);

  await page.goto("/admin/auth/confirmar?code=vencido");
  await expect(page.getByText("Ese enlace ya no sirve")).toBeVisible();
});
