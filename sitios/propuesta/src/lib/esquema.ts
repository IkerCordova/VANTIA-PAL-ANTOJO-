import { z } from "zod";
import {
  ESTILOS, FUNCIONALIDADES, HORARIOS, MATERIAL, NIVELES, OBJETIVOS, PLAZOS, PRESENCIA, PRESUPUESTOS, SITUACION, TIPOS,
  type Opcion,
} from "@/contenido/catalogos";
import { VALORES_NICHO } from "@/contenido/nichos";
import { paisDe } from "@/contenido/paises";
import { normalizarUrl } from "./enlaces";
import { aInternacional } from "./telefono";

/**
 * Validación única del formulario: la usan el navegador (paso a paso) y el
 * servidor (completa, antes de guardar).
 */
const texto = (min: number, max: number, vacio: string) =>
  z.string().trim().min(min, vacio).max(max, `Máximo ${max} caracteres.`);

const opcional = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres.`);

const una = (lista: Opcion[], vacio = "Elige una opción.") =>
  z.string().refine((v) => lista.some((o) => o.valor === v), vacio);

const varias = (lista: Opcion[], vacio = "Elige al menos una opción.") =>
  z
    .array(z.string())
    .min(1, vacio)
    .max(lista.length)
    .refine((v) => v.every((x) => lista.some((o) => o.valor === x)), "Hay una opción que ya no existe. Vuelve a elegir.")
    .refine(
      (v) => v.length < 2 || !v.some((x) => lista.find((o) => o.valor === x)?.exclusiva),
      "Esa opción no se combina con otras.",
    );

const pais = z.string().refine((v) => !!paisDe(v), "Elige un país.");

const base = z.object({
  // 01 · Conozcamos tu negocio
  negocio: texto(1, 120, "Escribe el nombre de tu negocio o proyecto."),
  giro: texto(2, 160, "Cuéntanos a qué se dedica."),
  nicho: z.enum(VALORES_NICHO, "Elige la categoría más cercana."),
  ciudad: texto(2, 120, "Escribe tu ciudad."),
  pais,
  situacion: una(SITUACION),
  descripcion: texto(10, 3000, "Escribe al menos una frase; nos ayuda mucho."),
  presencia: varias(PRESENCIA),
  enlaces: opcional(500),

  // 02 · Tu proyecto digital
  tipos: varias(TIPOS),
  objetivos: varias(OBJETIVOS),
  objetivoOtro: opcional(300),
  funcionalidades: varias(FUNCIONALIDADES),
  funcionalidadesTexto: opcional(3000),
  adaptativas: z.record(z.string().max(40), z.union([z.string().max(2000, "Máximo 2000 caracteres."), z.array(z.string().max(60)).max(20)])),

  // 03 · Referencias e inspiración
  referencias: z
    .array(z.string().refine((v) => !v.trim() || !!normalizarUrl(v), "Revisa esta liga. Ejemplo: apple.com"))
    .max(8, "Con 8 referencias es suficiente."),
  estilos: varias(ESTILOS),
  material: una(MATERIAL),
  imprescindible: opcional(3000),

  // 04 · Alcance y presupuesto
  nivel: una(NIVELES),
  presupuesto: una(PRESUPUESTOS),
  plazo: una(PLAZOS),

  // 05 · Información de contacto
  nombre: texto(2, 120, "Escribe tu nombre completo."),
  correo: z.string().trim().max(200).pipe(z.email("Revisa el correo; parece incompleto.")),
  lada: pais,
  whatsapp: texto(1, 40, "Escribe tu número de WhatsApp."),
  paisContacto: pais,
  horario: una(HORARIOS),
  consentimiento: z.literal(true, "Necesitamos tu autorización para poder contactarte."),
});

/** `when` hace que estas reglas corran aunque falten campos de pasos posteriores. */
const siempre = { when: () => true };

export const esquemaRespuestas = base
  .refine((r) => !r.objetivos?.includes("otro") || !!r.objetivoOtro?.trim(), {
    ...siempre,
    path: ["objetivoOtro"],
    error: "Cuéntanos qué te gustaría conseguir.",
  })
  .refine((r) => !r.whatsapp?.trim() || !!aInternacional(r.lada, r.whatsapp), {
    ...siempre,
    path: ["whatsapp"],
    error: (i) =>
      (i.input as Respuestas)?.lada === "MX"
        ? "Revisa el número: deben ser 10 dígitos."
        : "Revisa el número; parece incompleto.",
  });

export type Respuestas = Omit<z.input<typeof base>, "consentimiento" | "nicho"> & {
  nicho: string;
  consentimiento: boolean;
};

export const VALORES_INICIALES: Respuestas = {
  negocio: "", giro: "", nicho: "", ciudad: "", pais: "MX", situacion: "", descripcion: "", presencia: [], enlaces: "",
  tipos: [], objetivos: [], objetivoOtro: "", funcionalidades: [], funcionalidadesTexto: "", adaptativas: {},
  referencias: [""], estilos: [], material: "", imprescindible: "",
  nivel: "", presupuesto: "", plazo: "",
  nombre: "", correo: "", lada: "MX", whatsapp: "", paisContacto: "MX", horario: "", consentimiento: false,
};

/** Lo que viaja al servidor: las respuestas y un campo trampa contra bots. */
export const esquemaEnvio = z.object({
  respuestas: esquemaRespuestas,
  trampa: z.string().max(500).default(""),
});
