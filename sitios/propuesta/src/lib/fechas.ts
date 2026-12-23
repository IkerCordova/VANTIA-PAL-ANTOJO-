import { MARCA } from "@/contenido/marca";

const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-MX", { timeZone: MARCA.zonaHoraria, ...o });
const corta = f({ day: "numeric", month: "short", year: "numeric" });
const completa = f({ day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
const dia = f({ year: "numeric", month: "2-digit", day: "2-digit" });
const hora = f({ hour: "numeric", minute: "2-digit", hour12: true });

export const fechaCorta = (iso: string) => corta.format(new Date(iso));
export const fechaCompleta = (iso: string) => completa.format(new Date(iso));

/** "Hoy, 4:20 p.m.", "Ayer" o la fecha. */
export function fechaRelativa(iso: string, ahora = new Date()): string {
  const d = new Date(iso);
  if (dia.format(d) === dia.format(ahora)) return `Hoy, ${hora.format(d)}`;
  if (dia.format(d) === dia.format(new Date(ahora.getTime() - 86_400_000))) return `Ayer, ${hora.format(d)}`;
  return corta.format(d);
}
