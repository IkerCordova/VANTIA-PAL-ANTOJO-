/** Etapas de seguimiento. `avance` (0 a 6) dibuja el indicador; null es una salida. */
export const ESTADOS = [
  { valor: "nueva", etiqueta: "Nueva solicitud", avance: 1 },
  { valor: "en_analisis", etiqueta: "En análisis", avance: 2 },
  { valor: "propuesta_en_preparacion", etiqueta: "Propuesta en preparación", avance: 3 },
  { valor: "propuesta_enviada", etiqueta: "Propuesta enviada", avance: 4 },
  { valor: "negociacion", etiqueta: "Negociación", avance: 5 },
  { valor: "cliente_convertido", etiqueta: "Cliente convertido", avance: 6 },
  { valor: "no_interesado", etiqueta: "No interesado", avance: null },
] as const;

/** Vistas que juntan varios estados. Son los conteos del resumen, para poder abrirlos. */
export const VISTAS = [
  { valor: "en_revision", etiqueta: "En revisión" },
  { valor: "con_propuesta", etiqueta: "Con propuesta enviada" },
] as const;

export type Estado = (typeof ESTADOS)[number]["valor"];
export const esEstado = (v: unknown): v is Estado => ESTADOS.some((e) => e.valor === v);
export type Vista = (typeof VISTAS)[number]["valor"];
export const esVista = (v: unknown): v is Vista => VISTAS.some((x) => x.valor === v);
export const etiquetaEstado = (v: string) => ESTADOS.find((e) => e.valor === v)?.etiqueta ?? v;
