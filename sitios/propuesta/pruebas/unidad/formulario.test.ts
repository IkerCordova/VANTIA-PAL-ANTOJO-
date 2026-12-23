import { describe, expect, it } from "vitest";
import { ejemplo } from "../ejemplo";
import { esquemaRespuestas, VALORES_INICIALES, type Respuestas } from "@/lib/esquema";
import { construirResumen, resumenEnTexto } from "@/lib/resumen";
import { BLOQUES, bloquesPara, limpiarAdaptativas } from "@/contenido/adaptativas";
import { NICHOS, detectarNicho } from "@/contenido/nichos";
import * as catalogos from "@/contenido/catalogos";

const errores = (r: Respuestas) => {
  const x = esquemaRespuestas.safeParse(r);
  return x.success ? {} : Object.fromEntries(x.error.issues.map((i) => [i.path.join("."), i.message]));
};

describe("validación", () => {
  it("acepta una solicitud completa", () => expect(errores(ejemplo())).toEqual({}));

  it("vacía, pide cada campo obligatorio y ninguno opcional", () => {
    expect(Object.keys(errores(VALORES_INICIALES)).sort()).toEqual(
      ["ciudad", "consentimiento", "correo", "descripcion", "estilos", "funcionalidades", "giro", "horario", "material", "negocio", "nicho", "nivel", "nombre", "objetivos", "plazo", "presencia", "presupuesto", "situacion", "tipos", "whatsapp"],
    );
  });

  it("aplica las reglas condicionales aunque falten los pasos siguientes", () => {
    const e = errores({ ...VALORES_INICIALES, objetivos: ["otro"], referencias: ["no es una liga"], whatsapp: "123" });
    expect(e.objetivoOtro).toBeTruthy();
    expect(e["referencias.0"]).toBeTruthy();
    expect(e.whatsapp).toMatch(/10 dígitos/);
  });

  it("rechaza opciones inventadas y combinaciones con opciones exclusivas", () => {
    expect(errores(ejemplo({ presupuesto: "gratis" }))).toHaveProperty("presupuesto");
    expect(errores(ejemplo({ tipos: ["landing", "asesoria"] }))).toHaveProperty("tipos");
    expect(errores(ejemplo({ presencia: ["ninguna", "web"] }))).toHaveProperty("presencia");
    expect(errores(ejemplo({ consentimiento: false }))).toHaveProperty("consentimiento");
  });
});

describe("presupuesto", () => {
  it("ofrece exactamente las seis opciones acordadas", () => {
    expect(catalogos.PRESUPUESTOS.map((p) => p.etiqueta)).toEqual([
      "$4,999 – $7,000 MXN",
      "$7,000 – $10,000 MXN",
      "$10,000 – $20,000 MXN",
      "Más de $20,000 MXN",
      "Todavía no tengo un presupuesto definido",
      "Quiero recibir una recomendación de VANTIA",
    ]);
  });
});

describe("detección del giro", () => {
  it.each([
    ["Restaurante de mariscos", "restaurante"],
    ["Cafetería", "restaurante"],
    ["Somos una barbería en el centro", "belleza"],
    ["Uñas y pestañas", "belleza"],
    ["Estudio de tatuajes", "tatuajes"],
    ["Consultorio dental", "salud"],
    ["Soy psicóloga", "salud"],
    ["Bienes raíces", "inmobiliaria"],
    ["Salón de fiestas infantiles", "eventos"],
    ["Salón de belleza", "belleza"],
    ["Fotógrafo de bodas", "profesional"],
    ["Tienda en línea de ropa", "ecommerce"],
    ["Vendo ropa en mi local", "tienda"],
    ["Constructora", "construccion"],
    ["Hoteles", "hotel"],
    ["Clases de inglés", "educacion"],
    ["Servicio de limpieza", "servicios"],
    ["Una app para rentar bicis", "startup"],
  ])("%s → %s", (texto, nicho) => expect(detectarNicho(texto)).toBe(nicho));

  it("no adivina cuando no reconoce el giro", () => {
    expect(detectarNicho("Criadero de ajolotes")).toBeNull();
    expect(detectarNicho("embarcadero")).toBeNull(); // no confunde "bar" dentro de otra palabra
    expect(detectarNicho("")).toBeNull();
  });
});

describe("preguntas adaptativas", () => {
  it("cada giro tiene preguntas propias", () => {
    for (const n of NICHOS) expect(bloquesPara(n.valor, []).length, n.valor).toBeGreaterThan(0);
  });

  it("los ids no se repiten y las condiciones apuntan a preguntas anteriores del bloque", () => {
    const ids = BLOQUES.flatMap((b) => b.preguntas.map((p) => p.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of BLOQUES) {
      for (const [i, p] of b.preguntas.entries()) {
        if (p.tipo === "una" || p.tipo === "varias") expect(p.opciones?.length, p.id).toBeGreaterThan(1);
        if (!p.si) continue;
        const origen = b.preguntas.slice(0, i).find((x) => x.id === p.si!.id);
        expect(origen, p.id).toBeTruthy();
        for (const v of p.si.incluye) expect(origen!.opciones!.map((o) => o.valor), p.id).toContain(v);
      }
      for (const n of [...(b.nichos ?? []), ...(b.salvoNichos ?? [])]) expect(NICHOS.map((x) => x.valor)).toContain(n);
      for (const t of b.tipos ?? []) expect(catalogos.TIPOS.map((x) => x.valor)).toContain(t);
    }
  });

  it("suma las preguntas del giro y las del tipo de página, sin repetir", () => {
    expect(bloquesPara("restaurante", ["ecommerce"]).map((b) => b.id)).toEqual(["restaurante", "ecommerce"]);
    expect(bloquesPara("salud", ["reservas"]).map((b) => b.id)).toEqual(["salud"]);
    expect(bloquesPara("eventos", ["eventos"]).map((b) => b.id)).toEqual(["eventos"]);
  });

  it("descarta lo que no aplica sin perder lo demás", () => {
    const limpias = limpiarAdaptativas("restaurante", [], {
      rest_pedidos: ["recoger", "inventado"],
      rest_reparto: "propio", // solo aplica con entrega a domicilio
      inm_cantidad: "1_10", // de otro giro
      rest_ubicacion: "  Centro  ",
      libre: "Quiero que abra en inglés",
    });
    expect(limpias).toEqual({ rest_pedidos: ["recoger"], rest_ubicacion: "Centro", libre: "Quiero que abra en inglés" });
  });
});

describe("resumen", () => {
  it("incluye todas las respuestas con sus textos, no los valores internos", () => {
    const t = resumenEnTexto(construirResumen(ejemplo({ objetivos: ["otro"], objetivoOtro: "Contratar personal" })));
    for (const x of ["La Casona", "Tepic, México", "Reparto propio", "Otro: Contratar personal", "$10,000 – $20,000 MXN", "+52 311 123 4567", "apple.com"]) {
      expect(t).toContain(x);
    }
    expect(t).not.toMatch(/r10_20|rest_|m1_2|undefined/);
  });

  it("omite las preguntas sin contestar", () => {
    const r = construirResumen(ejemplo());
    expect(r.flatMap((s) => s.renglones).every((x) => x.respuesta.length > 0)).toBe(true);
    expect(r.map((s) => s.titulo)).not.toContain("Algo más");
  });
});
