import { randomUUID } from "node:crypto";
import { ejemplo } from "../ejemplo";
import { db, expect, ipFalsa, test, unico } from "./ayuda";

const enviar = (request: import("@playwright/test").APIRequestContext, respuestas: object, extra: object = {}, ip = ipFalsa()) =>
  request.post("/api/solicitudes", { data: { respuestas, ...extra }, headers: { "x-forwarded-for": ip } });

test("el servidor rechaza datos inválidos aunque se salten el formulario", async ({ request }) => {
  const r = await enviar(request, ejemplo({ correo: "no-es-correo", presupuesto: "gratis", consentimiento: false }));
  expect(r.status()).toBe(422);
  expect(Object.keys((await r.json()).campos).sort()).toEqual(["consentimiento", "correo", "presupuesto"]);
  expect((await request.post("/api/solicitudes", { data: "hola", headers: { "Content-Type": "text/plain" } })).status()).toBe(415);
  expect((await request.post("/api/solicitudes", { data: Buffer.from("{mal"), headers: { "Content-Type": "application/json" } })).status()).toBe(400);
  expect((await enviar(request, ejemplo(), { trampa: "x".repeat(70_000) })).status()).toBe(413);
  expect((await request.get("/api/solicitudes")).status()).toBe(405);
});

test("la misma solicitud enviada varias veces a la vez se guarda una sola vez", async ({ request }) => {
  const negocio = unico("Repetida");
  const rs = await Promise.all(Array.from({ length: 4 }, () => enviar(request, ejemplo({ negocio }))));
  const folios = await Promise.all(rs.map(async (r) => (await r.json()).folio));
  expect(new Set(folios).size).toBe(1);
  expect(rs.map((r) => r.status()).sort()).toEqual([200, 200, 200, 201]);
  const { data } = await db.from("solicitudes").delete().eq("negocio", negocio).select("id");
  expect(data).toHaveLength(1);
});

test("el campo trampa marca posible spam sin perder al prospecto", async ({ request }) => {
  const negocio = unico("Trampa");
  expect((await enviar(request, ejemplo({ negocio }), { trampa: "relleno" })).status()).toBe(201);
  const { data } = await db.from("solicitudes").delete().eq("negocio", negocio).select("posible_spam");
  expect(data![0]!.posible_spam).toBe(true);
});

test("limita los envíos seguidos desde una misma conexión", async ({ request }) => {
  const ip = ipFalsa();
  const marca = randomUUID().slice(0, 8);
  const estados: number[] = [];
  for (let i = 0; i < 11; i++) estados.push((await enviar(request, ejemplo({ negocio: `Límite ${marca} ${i}` }), {}, ip)).status());
  expect(estados).toEqual([...Array(10).fill(201), 429]);
  await db.from("solicitudes").delete().like("negocio", `Límite ${marca}%`);
});

test("cabeceras de seguridad y ninguna llave en lo que recibe el navegador", async ({ page, request }) => {
  const r = await request.get("/");
  const h = r.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-powered-by"]).toBeUndefined();
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  expect(await (await request.get("/api/salud")).json()).toEqual({ ok: true });

  const secretos = [process.env.SUPABASE_SECRET_KEY!, process.env.SUPABASE_PUBLISHABLE_KEY!, process.env.SUPABASE_URL!, process.env.RESEND_API_KEY!];
  const textos: Promise<string>[] = [];
  page.on("response", (x) => { if (/javascript|html|json/.test(x.headers()["content-type"] ?? "")) textos.push(x.text().catch(() => "")); });
  await page.goto("/");
  await page.waitForTimeout(3000);
  await page.goto("/admin/entrar");
  await page.waitForLoadState("networkidle");
  const todo = (await Promise.all(textos)).join("\n");
  expect(todo.length).toBeGreaterThan(100_000);
  for (const s of secretos) expect(todo.includes(s)).toBe(false);
});
