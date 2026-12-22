import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NICHOS } from "@/contenido/nichos";
import { PRESUPUESTOS } from "@/contenido/catalogos";
import { esEstado, esVista, type Estado, type Vista } from "@/lib/estados";
import { normalizar } from "@/lib/texto";
import type { Renglon } from "./tipos";

export const POR_PAGINA = 25;
export type Filtros = { q: string; estado: Estado | Vista | ""; nicho: string; presupuesto: string; orden: "recientes" | "antiguas"; pagina: number };

type Parametros = Record<string, string | string[] | undefined>;

/** Lee los filtros de la dirección y descarta lo que no exista. */
export function leerFiltros(p: Parametros): Filtros {
  const uno = (k: string) => { const v = p[k]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const estado = uno("estado");
  return {
    q: uno("q").slice(0, 100),
    estado: esEstado(estado) || esVista(estado) ? estado : "",
    nicho: NICHOS.some((n) => n.valor === uno("nicho")) ? uno("nicho") : "",
    presupuesto: PRESUPUESTOS.some((n) => n.valor === uno("presupuesto")) ? uno("presupuesto") : "",
    orden: uno("orden") === "antiguas" ? "antiguas" : "recientes",
    pagina: Math.max(1, Math.min(9999, Number.parseInt(uno("pagina"), 10) || 1)),
  };
}

export function aParametros(f: Partial<Filtros>): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.estado) p.set("estado", f.estado);
  if (f.nicho) p.set("nicho", f.nicho);
  if (f.presupuesto) p.set("presupuesto", f.presupuesto);
  if (f.orden === "antiguas") p.set("orden", f.orden);
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  const t = p.toString();
  return t ? `?${t}` : "";
}

export function consultar(db: SupabaseClient, f: Filtros, columnas: string, contar = false) {
  let c = db.from("solicitudes").select(columnas, contar ? { count: "exact" } : undefined);
  if (f.estado === "en_revision") c = c.in("estado", ["en_analisis", "propuesta_en_preparacion"]);
  else if (f.estado === "con_propuesta") c = c.not("enviada_en", "is", null);
  else if (f.estado) c = c.eq("estado", f.estado);
  if (f.nicho) c = c.eq("nicho", f.nicho);
  if (f.presupuesto) c = c.eq("presupuesto", f.presupuesto);
  // Cada palabra debe aparecer: "ana tepic" encuentra a Ana en Tepic. Un teléfono
  // escrito con espacios o guiones se busca como un solo número.
  const telefono = f.q.replace(/[\s()+-]/g, "");
  const palabras = /^\d{7,}$/.test(telefono) ? [telefono] : normalizar(f.q).split(/\s+/).filter(Boolean).slice(0, 6);
  for (const p of palabras) c = c.like("busqueda", `%${p.replace(/[\\%_]/g, "\\$&")}%`);
  const ascendente = f.orden === "antiguas";
  return c.order("creado_en", { ascending: ascendente }).order("numero", { ascending: ascendente });
}

export const COLUMNAS_RENGLON = "id,folio,creado_en,estado,nombre,negocio,nicho,tipos,presupuesto,whatsapp,posible_spam";

export async function listar(db: SupabaseClient, f: Filtros) {
  const desde = (f.pagina - 1) * POR_PAGINA;
  const { data, count, error } = await consultar(db, f, COLUMNAS_RENGLON, true).range(desde, desde + POR_PAGINA - 1);
  // PGRST103: la página pedida ya no existe (por ejemplo, tras eliminar). No es un fallo.
  if (error && error.code !== "PGRST103") throw new Error(error.message);
  return { filas: (data ?? []) as unknown as Renglon[], total: count ?? 0 };
}
