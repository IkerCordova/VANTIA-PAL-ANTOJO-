import {
  ESTILOS, FUNCIONALIDADES, HORARIOS, MATERIAL, NIVELES, OBJETIVOS, PLAZOS, PRESENCIA, PRESUPUESTOS, SITUACION, TIPOS,
  etiquetaDe,
} from "@/contenido/catalogos";
import { PREGUNTA_LIBRE, bloquesPara, preguntaVisible, type Pregunta } from "@/contenido/adaptativas";
import { NICHOS } from "@/contenido/nichos";
import { paisDe } from "@/contenido/paises";
import { ETAPAS } from "@/contenido/etapas";
import type { Respuestas } from "./esquema";
import { aInternacional, legible } from "./telefono";

export type Renglon = { pregunta: string; respuesta: string[] };
export type Seccion = { titulo: string; renglones: Renglon[] };

/** "Sobre tu restaurante" → "Restaurante": lo leen tanto el prospecto como VANTIA. */
const tituloNeutro = (t: string) => {
  const corto = t.replace(/^Sobre tus? /, "").replace("Queremos entender tu negocio", "más sobre el negocio");
  return corto[0]!.toUpperCase() + corto.slice(1);
};

/**
 * Convierte las respuestas en preguntas y respuestas legibles. Se guarda junto a
 * cada solicitud y es lo que muestran el correo, el panel y la revisión final.
 */
export function construirResumen(r: Respuestas): Seccion[] {
  const lista = (cat: typeof TIPOS, v: string[]) => v.map((x) => etiquetaDe(cat, x));
  const una = (cat: typeof TIPOS, v: string) => (v ? [etiquetaDe(cat, v)] : []);
  const txt = (v?: string) => (v?.trim() ? [v.trim()] : []);
  const adaptativa = (p: Pregunta): string[] => {
    const v = r.adaptativas[p.id];
    if (v === undefined || !preguntaVisible(p, r.adaptativas)) return [];
    if (!p.opciones) return txt(String(v));
    return (Array.isArray(v) ? v : [v]).filter(Boolean).map((x) => etiquetaDe(p.opciones!, x));
  };
  const numero = aInternacional(r.lada, r.whatsapp);

  const secciones: [string, [string, string[]][]][] = [
    [ETAPAS[0].titulo, [
      ["Negocio o proyecto", txt(r.negocio)],
      ["A qué se dedica", txt(r.giro)],
      ["Categoría", r.nicho ? [NICHOS.find((n) => n.valor === r.nicho)?.etiqueta ?? r.nicho] : []],
      ["Ciudad y país", r.ciudad ? [[r.ciudad.trim(), paisDe(r.pais)?.nombre].filter(Boolean).join(", ")] : []],
      ["¿Ya está funcionando?", una(SITUACION, r.situacion)],
      ["Descripción", txt(r.descripcion)],
      ["Presencia digital actual", lista(PRESENCIA, r.presencia)],
      ["Enlaces o usuarios", txt(r.enlaces)],
    ]],
    [ETAPAS[1].titulo, [
      ["Tipo de página", lista(TIPOS, r.tipos)],
      ["Objetivos", r.objetivos.map((o) => (o === "otro" && r.objetivoOtro.trim() ? `Otro: ${r.objetivoOtro.trim()}` : etiquetaDe(OBJETIVOS, o)))],
      ["Funcionalidades", lista(FUNCIONALIDADES, r.funcionalidades)],
      ["Idea del proyecto", txt(r.funcionalidadesTexto)],
    ]],
    ...bloquesPara(r.nicho, r.tipos).map((b): [string, [string, string[]][]] => [
      tituloNeutro(b.titulo),
      b.preguntas.map((p) => [p.texto, adaptativa(p)]),
    ]),
    ["Algo más", [[PREGUNTA_LIBRE.texto, adaptativa(PREGUNTA_LIBRE)]]],
    [ETAPAS[2].titulo, [
      ["Páginas de referencia", r.referencias.map((u) => u.trim()).filter(Boolean)],
      ["Estilo visual", lista(ESTILOS, r.estilos)],
      ["Logotipo, fotos e identidad", una(MATERIAL, r.material)],
      ["No puede faltar", txt(r.imprescindible)],
    ]],
    [ETAPAS[3].titulo, [
      ["Nivel de proyecto", r.nivel ? [((o) => (o ? (o.valor === "no_se" ? o.etiqueta : `${o.etiqueta}: ${o.detalle?.toLowerCase()}`) : r.nivel))(NIVELES.find((n) => n.valor === r.nivel))] : []],
      ["Presupuesto estimado", una(PRESUPUESTOS, r.presupuesto)],
      ["Fecha deseada", una(PLAZOS, r.plazo)],
    ]],
    [ETAPAS[4].titulo, [
      ["Nombre", txt(r.nombre)],
      ["Correo", txt(r.correo)],
      ["WhatsApp", numero ? [legible(numero)] : txt(r.whatsapp)],
      ["País", r.nombre ? [paisDe(r.paisContacto)?.nombre ?? r.paisContacto] : []],
      ["Horario preferido", una(HORARIOS, r.horario)],
    ]],
  ];

  return secciones
    .map(([titulo, renglones]) => ({
      titulo,
      renglones: renglones.filter(([, v]) => v.length).map(([pregunta, respuesta]) => ({ pregunta, respuesta })),
    }))
    .filter((s) => s.renglones.length);
}

/** El resumen como texto, para pegarlo en un documento o en WhatsApp. */
export const resumenEnTexto = (secciones: Seccion[]) =>
  secciones
    .map((s) => `${s.titulo.toUpperCase()}\n${s.renglones.map((r) => `${r.pregunta}: ${r.respuesta.join(", ")}`).join("\n")}`)
    .join("\n\n");
