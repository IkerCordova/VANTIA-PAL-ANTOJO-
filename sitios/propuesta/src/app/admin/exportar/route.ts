import type { NextRequest } from "next/server";
import { ESTILOS, FUNCIONALIDADES, HORARIOS, NIVELES, PLAZOS, PRESUPUESTOS, TIPOS, etiquetaDe } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { aCsv } from "@/lib/csv";
import { etiquetaEstado } from "@/lib/estados";
import { fechaCompleta } from "@/lib/fechas";
import { resumenEnTexto } from "@/lib/resumen";
import { consultar, leerFiltros } from "@/servidor/consultas";
import { administrador } from "@/servidor/sesion";
import type { Solicitud } from "@/servidor/tipos";

const BLOQUE = 500;
type Fila = Solicitud & { respuestas: { estilos?: string[] }; notas: { contenido: string }[] };

/** Descarga en CSV las solicitudes que coincidan con los filtros de la lista. */
export async function GET(req: NextRequest) {
  const admin = await administrador();
  if (!admin) return new Response("Inicia sesión en el panel para exportar.", { status: 401 });

  const filtros = leerFiltros(Object.fromEntries(req.nextUrl.searchParams));
  const filas: Fila[] = [];
  for (let desde = 0; ; desde += BLOQUE) {
    const { data, error } = await consultar(admin.db, filtros, "*,notas(contenido)").range(desde, desde + BLOQUE - 1);
    if (error) {
      console.error("[exportar]", error.message);
      return new Response("No se pudo generar el archivo. Intenta de nuevo.", { status: 502 });
    }
    const bloque = (data ?? []) as unknown as Fila[];
    filas.push(...bloque);
    if (bloque.length < BLOQUE) break;
  }

  const lista = (cat: typeof TIPOS, v: string[] = []) => v.map((x) => etiquetaDe(cat, x)).join(", ");
  const csv = aCsv([
    ["Folio", "Fecha", "Estado", "Nombre", "Negocio", "Correo", "WhatsApp", "País", "Horario", "Giro", "Nicho", "Ciudad", "País del negocio", "Tipo de proyecto", "Funcionalidades", "Nivel", "Presupuesto", "Fecha deseada", "Estilo", "Referencias", "Descripción", "Notas internas", "Todas las respuestas"],
    ...filas.map((s) => [
      s.folio, fechaCompleta(s.creado_en), etiquetaEstado(s.estado), s.nombre, s.negocio, s.correo, s.whatsapp, s.pais_contacto,
      etiquetaDe(HORARIOS, s.horario), s.giro, etiquetaDe(NICHOS, s.nicho), s.ciudad, s.pais, lista(TIPOS, s.tipos),
      lista(FUNCIONALIDADES, s.funcionalidades), etiquetaDe(NIVELES, s.nivel), etiquetaDe(PRESUPUESTOS, s.presupuesto), etiquetaDe(PLAZOS, s.plazo),
      lista(ESTILOS, s.respuestas.estilos), s.referencias.join(" "), s.descripcion, s.notas.map((n) => n.contenido).join(" | "), resumenEnTexto(s.resumen),
    ]),
  ]);
  const dia = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vantia-solicitudes-${dia}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
