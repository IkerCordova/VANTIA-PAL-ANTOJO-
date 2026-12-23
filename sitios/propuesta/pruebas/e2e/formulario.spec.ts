import { BLOQUES, PREGUNTA_LIBRE } from "@/contenido/adaptativas";
import { PRESUPUESTOS } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { ejemplo } from "../ejemplo";
import { abrir, abrirEn, db, elegir, enPaso, expect, siguiente, sinDesborde, test, unico } from "./ayuda";

test("recorrido completo: cada respuesta llega a Supabase @movil", async ({ page }) => {
  const negocio = unico("La Casona");
  await abrir(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Construyamos algo extraordinario\./);
  await expect(page.getByText("Proyectos web desde $4,999 MXN")).toBeVisible();
  await sinDesborde(page);
  await page.getByRole("button", { name: "Comenzar mi propuesta" }).click();

  const pasar = async (paso: string) => { await sinDesborde(page); await siguiente(page); await enPaso(page, paso); };
  await enPaso(page, "nombre");
  await page.getByLabel("Nombre de tu negocio").fill(negocio);
  await pasar("giro");
  await page.getByLabel("A qué se dedica").fill("Restaurante de mariscos");
  await pasar("lugar");
  await page.getByLabel("Ciudad").fill("Tepic");
  await elegir(page, "Sí, ya está establecido");
  await pasar("descripcion");
  await page.getByLabel("Qué haces").fill("Mariscos frescos y cocina nayarita.\nDesde 1998.");
  await elegir(page, "Instagram");
  await elegir(page, "Google Maps");
  await page.getByLabel("Compártenos").fill("@lacasona");
  await pasar("tipos");
  await elegir(page, "Página web corporativa");
  await elegir(page, "Tienda online / E-commerce");
  await pasar("objetivos");
  await elegir(page, "Conseguir más clientes");
  await elegir(page, "Otro");
  await page.getByLabel("¿Qué más te gustaría").fill("Contratar personal");
  await pasar("funcionalidades");
  await elegir(page, "Integración con WhatsApp");
  await elegir(page, "Pagos en línea");
  await page.getByLabel("Describe qué").fill("Que aparten mesa desde su teléfono.");
  await pasar("detalles");
  // Restaurante y tienda en línea: aparecen los dos bloques de preguntas.
  await elegir(page, "A domicilio");
  await elegir(page, "Reparto propio");
  await elegir(page, "Transferencia");
  await pasar("referencias");
  await page.getByLabel("Página de referencia 1").fill("apple.com");
  await page.getByRole("button", { name: "Agregar otra página" }).click();
  await page.getByLabel("Página de referencia 2").fill("https://stripe.com/mx");
  await elegir(page, "Elegante y exclusivo");
  await pasar("material");
  await elegir(page, "Tengo algunas cosas");
  await page.getByLabel("¿Hay algo que definitivamente").fill("El azul de nuestra fachada.");
  await pasar("nivel");
  await elegir(page, "Intermedio");
  await pasar("presupuesto");
  await expect(page.locator("[data-paso] fieldset label")).toHaveText(PRESUPUESTOS.map((p) => p.etiqueta));
  await elegir(page, "$10,000 – $20,000 MXN");
  await pasar("plazo");
  await elegir(page, "En 1-2 meses");
  await pasar("contacto");
  await expect(page.getByLabel("Nombre del negocio")).toHaveValue(negocio);
  await page.getByLabel("Nombre completo").fill("Ana Pérez Ruiz");
  await page.getByLabel("Correo electrónico").fill("Ana@LaCasona.mx");
  await page.getByLabel("Número de WhatsApp").fill("311 123 4567");
  await elegir(page, "Por la tarde");
  await page.getByText("Autorizo a VANTIA").click({ position: { x: 5, y: 5 } });
  await sinDesborde(page);
  await page.getByRole("button", { name: "Enviar solicitud" }).click();

  await expect(page.getByRole("heading", { name: "Tu proyecto comienza aquí." })).toBeVisible();
  await expect(page.getByText("Solicitud enviada")).toBeVisible();
  await expect(page.getByText("Gracias, Ana.")).toBeVisible();
  await expect(page.getByText("Te contactamos en")).toBeVisible();
  await sinDesborde(page);
  expect(await page.evaluate(() => localStorage.length), "El borrador se borra al enviar").toBe(0);

  const { data } = await db.from("solicitudes").select("*").eq("negocio", negocio);
  expect(data).toHaveLength(1);
  const s = data![0];
  await expect(page.getByText(s.folio)).toBeVisible();
  expect(s).toMatchObject({
    estado: "nueva", nombre: "Ana Pérez Ruiz", correo: "ana@lacasona.mx", whatsapp: "523111234567", pais_contacto: "México", horario: "tarde",
    ciudad: "Tepic", pais: "México", giro: "Restaurante de mariscos", nicho: "restaurante", descripcion: "Mariscos frescos y cocina nayarita.\nDesde 1998.",
    tipos: ["corporativa", "ecommerce"], funcionalidades: ["whatsapp", "pagos"], referencias: ["https://apple.com/", "https://stripe.com/mx"],
    nivel: "intermedio", presupuesto: "r10_20", plazo: "m1_2", posible_spam: false,
  });
  expect(s.respuestas).toMatchObject({
    situacion: "establecido", presencia: ["instagram", "maps"], enlaces: "@lacasona", objetivos: ["clientes", "otro"], objetivoOtro: "Contratar personal",
    funcionalidadesTexto: "Que aparten mesa desde su teléfono.", estilos: ["elegante"], material: "algo", imprescindible: "El azul de nuestra fachada.",
    adaptativas: { rest_pedidos: ["domicilio"], rest_reparto: "propio", eco_pagos: ["transferencia"] }, consentimiento: true,
  });
  await db.from("solicitudes").delete().eq("id", s.id);
});

test("no avanza sin contestar y explica qué falta", async ({ page }) => {
  await abrir(page);
  await page.getByRole("button", { name: "Comenzar mi propuesta" }).click();
  await enPaso(page, "nombre");
  await expect(page.locator("[data-cortina]")).toHaveCount(0);
  await siguiente(page);
  await expect(page.getByText("Escribe el nombre de tu negocio o proyecto.")).toBeVisible();
  await expect(page.getByLabel("Nombre de tu negocio")).toBeFocused();
  await page.getByLabel("Nombre de tu negocio").fill("   ");
  await siguiente(page);
  await enPaso(page, "nombre");
  await page.getByLabel("Nombre de tu negocio").fill("Prueba");
  await siguiente(page);
  await enPaso(page, "giro");
  await siguiente(page);
  await expect(page.getByText("Cuéntanos a qué se dedica.")).toBeVisible();
  await expect(page.getByText("Elige la categoría más cercana.")).toBeVisible();
});

test("valida ligas, correo, teléfono y consentimiento", async ({ page }) => {
  await abrirEn(page, "referencias", 2, ejemplo({ referencias: ["no es una liga"], negocio: "Prueba" }));
  await siguiente(page);
  await expect(page.getByText("Revisa esta liga.")).toBeVisible();
  await page.getByLabel("Página de referencia 1").fill("");
  await siguiente(page);
  await enPaso(page, "material");
  await siguiente(page);
  await enPaso(page, "nivel");
  for (const paso of ["presupuesto", "plazo", "contacto"]) { await siguiente(page); await enPaso(page, paso); }
  await page.getByLabel("Correo electrónico").fill("ana@");
  await page.getByLabel("Número de WhatsApp").fill("311 123");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByText("Revisa el correo; parece incompleto.")).toBeVisible();
  await expect(page.getByText("Revisa el número: deben ser 10 dígitos.")).toBeVisible();
  await expect(page.getByText("Necesitamos tu autorización para poder contactarte.")).toBeVisible();
  await enPaso(page, "contacto");
});

test("cada giro abre sus propias preguntas y siempre se puede explicar algo más", async ({ page }) => {
  await abrirEn(page, "giro", 0, ejemplo({ giro: "", nicho: "", tipos: ["corporativa"], adaptativas: {} }));
  for (const n of NICHOS) {
    const bloque = BLOQUES.find((b) => b.id === n.valor)!;
    await page.evaluate(([v]) => {
      const b = JSON.parse(localStorage.getItem("vantia:borrador:1")!);
      Object.assign(b, { paso: "detalles", etapa: 1 });
      Object.assign(b.respuestas, { nicho: v, giro: v });
      localStorage.setItem("vantia:borrador:1", JSON.stringify(b));
      // Recarga sin que el autoguardado de la página vuelva a escribir encima.
      Storage.prototype.setItem = () => {};
    }, [n.valor] as const);
    await page.reload();
    await page.mouse.click(4, 300);
    await page.getByRole("button", { name: "Continuar mi propuesta" }).click();
    await expect(page.getByRole("heading", { name: bloque.titulo }), n.etiqueta).toBeVisible();
    for (const p of bloque.preguntas.filter((x) => !x.si)) await expect(page.getByText(p.texto, { exact: true }), p.texto).toBeVisible();
    for (const p of bloque.preguntas.filter((x) => x.si)) await expect(page.getByText(p.texto, { exact: true }), p.texto).toHaveCount(0);
    await expect(page.getByLabel(PREGUNTA_LIBRE.texto)).toBeVisible();
  }
});

test("la categoría se reconoce al escribir y se puede cambiar", async ({ page }) => {
  await abrirEn(page, "giro", 0, ejemplo({ giro: "", nicho: "" }));
  await page.getByLabel("A qué se dedica").fill("Vendo casas y terrenos");
  await expect(page.getByRole("radio")).toHaveCount(1);
  await expect(page.getByRole("radio", { name: "Inmobiliaria" })).toBeChecked();
  await page.getByRole("button", { name: "Cambiar categoría" }).click();
  await elegir(page, "Constructora o arquitectura");
  await page.getByLabel("A qué se dedica").fill("Vendo casas, terrenos y restaurantes");
  await expect(page.getByRole("radio", { name: "Constructora o arquitectura" })).toBeChecked();
});

test("una pregunta depende de otra y lo que ya no aplica no se envía", async ({ page }) => {
  const negocio = unico("Condicional");
  await abrirEn(page, "detalles", 1, ejemplo({ negocio, tipos: ["corporativa"], adaptativas: {} }));
  await expect(page.getByText("¿Quién hace las entregas a domicilio?")).toHaveCount(0);
  await elegir(page, "A domicilio");
  await elegir(page, "Reparto propio");
  await elegir(page, "A domicilio");
  await expect(page.getByText("¿Quién hace las entregas a domicilio?")).toHaveCount(0);
  await elegir(page, "Para recoger");
  for (const paso of ["referencias", "material", "nivel", "presupuesto", "plazo", "contacto"]) { await siguiente(page); await enPaso(page, paso); }
  await page.getByText("Autorizo a VANTIA").click({ position: { x: 5, y: 5 } });
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByText("Solicitud enviada")).toBeVisible();
  const { data } = await db.from("solicitudes").delete().eq("negocio", negocio).select("respuestas");
  expect(data![0]!.respuestas.adaptativas).toEqual({ rest_pedidos: ["recoger"] });
});

test("nada se pierde al ir y volver, ni al cerrar la página @movil", async ({ page }) => {
  await abrirEn(page, "descripcion", 0, ejemplo({ negocio: "Ida y vuelta", descripcion: "", presencia: [], tipos: [] }));
  await page.getByLabel("Qué haces").fill("Texto que no se debe perder.");
  await elegir(page, "TikTok");
  await siguiente(page);
  await enPaso(page, "tipos");
  await elegir(page, "Catálogo digital");
  // Con el botón de la página…
  await page.getByRole("button", { name: "Anterior" }).click();
  await enPaso(page, "descripcion");
  await expect(page.getByLabel("Qué haces")).toHaveValue("Texto que no se debe perder.");
  await expect(page.getByRole("checkbox", { name: "TikTok" })).toBeChecked();
  await siguiente(page);
  await enPaso(page, "tipos");
  await expect(page.getByRole("checkbox", { name: "Catálogo digital" })).toBeChecked();
  await siguiente(page);
  await enPaso(page, "objetivos");
  // …con el "atrás" del teléfono…
  await page.goBack();
  await enPaso(page, "tipos");
  await expect(page.getByRole("checkbox", { name: "Catálogo digital" })).toBeChecked();
  // …y al recargar.
  await page.reload();
  await page.mouse.click(4, 300);
  await page.getByRole("button", { name: "Continuar mi propuesta" }).click();
  await enPaso(page, "tipos");
  await expect(page.getByRole("checkbox", { name: "Catálogo digital" })).toBeChecked();
});

test("dos toques seguidos en siguiente avanzan una sola vez", async ({ page }) => {
  await abrirEn(page, "descripcion", 0, ejemplo({ negocio: "Doble toque" }));
  await page.getByRole("button", { name: "Siguiente" }).dblclick();
  await enPaso(page, "tipos");
  await expect(page.locator("[data-cortina]")).toHaveCount(0);
  await enPaso(page, "tipos");
  await page.goBack();
  await enPaso(page, "descripcion");
});

test("empezar de nuevo borra el borrador", async ({ page }) => {
  await abrirEn(page, "tipos", 1, ejemplo({ negocio: "Se borra" }));
  await page.reload();
  await page.mouse.click(4, 300);
  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await enPaso(page, "nombre");
  await expect(page.getByLabel("Nombre de tu negocio")).toHaveValue("");
});

test("corrige una respuesta desde la revisión y vuelve al envío", async ({ page }) => {
  await abrirEn(page, "contacto", 4, ejemplo({ negocio: "Revisión" }));
  await page.getByRole("button", { name: "Revisar mis respuestas" }).click();
  await page.getByRole("button", { name: "Editar Alcance y presupuesto" }).click();
  await enPaso(page, "nivel");
  await elegir(page, "Avanzado");
  await page.getByRole("button", { name: "Guardar y volver al envío" }).click();
  await enPaso(page, "contacto");
  await page.getByRole("button", { name: "Revisar mis respuestas" }).click();
  await expect(page.getByText(/^Avanzado/)).toBeVisible();
});

test("doble toque al enviar crea una sola solicitud", async ({ page }) => {
  const negocio = unico("Doble envío");
  await abrirEn(page, "contacto", 4, ejemplo({ negocio }));
  await page.getByText("Autorizo a VANTIA").click({ position: { x: 5, y: 5 } });
  await page.getByRole("button", { name: "Enviar solicitud" }).dblclick();
  await expect(page.getByText("Solicitud enviada")).toBeVisible();
  const { data } = await db.from("solicitudes").delete().eq("negocio", negocio).select("id");
  expect(data).toHaveLength(1);
});

test("sin conexión avisa, conserva todo y permite reintentar", async ({ page, errores }) => {
  const negocio = unico("Sin señal");
  await abrirEn(page, "contacto", 4, ejemplo({ negocio }));
  await page.getByText("Autorizo a VANTIA").click({ position: { x: 5, y: 5 } });
  await page.route("**/api/solicitudes", (r) => r.abort());
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByText("Tu solicitud todavía no se envía")).toBeVisible();
  await expect(page.getByRole("link", { name: "Enviar mis respuestas por WhatsApp" })).toHaveAttribute("href", new RegExp(`^https://wa\\.me/523111390156\\?text=.*${encodeURIComponent(negocio).slice(0, 12)}`));
  await expect(page.getByLabel("Nombre completo")).toHaveValue("Ana Pérez Ruiz");
  await page.unroute("**/api/solicitudes");
  await page.getByRole("button", { name: "Intentar de nuevo" }).click();
  await expect(page.getByText("Solicitud enviada")).toBeVisible();
  await db.from("solicitudes").delete().eq("negocio", negocio);
  errores.splice(0, errores.length, ...errores.filter((e) => !e.includes("ERR_FAILED"))); // el corte lo provocó la prueba
});

test("con movimiento reducido entra directo al contenido", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Comenzar mi propuesta" }).click();
  await enPaso(page, "nombre");
});

test("aviso de privacidad y página inexistente", async ({ page, errores }) => {
  await page.goto("/privacidad");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await sinDesborde(page);
  const r = await page.goto("/no-existe");
  expect(r!.status()).toBe(404);
  errores.splice(0, errores.length, ...errores.filter((e) => !e.includes("404")));
});
