import "server-only";
import { PLAZOS, PRESUPUESTOS, TIPOS, etiquetaDe } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { enlaceWhatsApp, legible } from "@/lib/telefono";
import { fechaCompleta } from "@/lib/fechas";
import { CORREO, SITIO, hayCorreo } from "./entorno";
import { clienteServidor } from "./supabase";
import type { Solicitud } from "./tipos";

/**
 * Avisos de solicitudes nuevas. Hoy hay un canal (correo con Resend). Para sumar
 * otro (Slack, Telegram, un webhook) se agrega a CANALES una función que reciba
 * el aviso y lance un error si no se pudo entregar.
 */
type Aviso = { clave: string; asunto: string; texto: string; html: string; responderA?: string; destinatarios: string[] };
type Canal = (a: Aviso) => Promise<void>;

const porCorreo: Canal = async (a) => {
  const res = await fetch(`${CORREO.api}/emails`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${CORREO.llave}`,
      "Content-Type": "application/json",
      // Si algo reintenta el mismo aviso, Resend no lo manda dos veces.
      "Idempotency-Key": a.clave,
    },
    body: JSON.stringify({ from: CORREO.remitente, to: a.destinatarios, subject: a.asunto, text: a.texto, html: a.html, reply_to: a.responderA }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    const detalle = (await res.json().catch(() => null)) as { message?: string } | null;
    throw new Error(`Resend respondió ${res.status}${detalle?.message ? `: ${detalle.message}` : ""}`);
  }
};
const CANALES: Canal[] = [porCorreo];

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const marco = (cuerpo: string) => `<!doctype html><html lang="es"><body style="margin:0;background:#f4f4f4;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#0a0a0a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff">
<tr><td style="background:#000;color:#fff;padding:22px 28px;font-size:15px;font-weight:700;letter-spacing:.02em">VANTIA</td></tr>
<tr><td style="padding:30px 28px 34px">${cuerpo}</td></tr></table></td></tr></table></body></html>`;

const boton = (url: string, texto: string, negro = true) =>
  `<a href="${esc(url)}" style="display:inline-block;margin:0 8px 8px 0;padding:14px 22px;border:1px solid #000;border-radius:0 14px 0 14px;text-decoration:none;font-size:15px;font-weight:600;${negro ? "background:#000;color:#fff" : "color:#000"}">${texto}</a>`;

export function componerAviso(s: Solicitud): Omit<Aviso, "destinatarios" | "clave"> {
  const panel = `${SITIO}/admin/solicitudes/${s.id}`;
  const datos: [string, string][] = [
    ["Nombre", s.nombre],
    ["Correo", s.correo],
    ["WhatsApp", legible(s.whatsapp)],
    ["Giro", `${s.giro} (${etiquetaDe(NICHOS, s.nicho)})`],
    ["Ubicación", `${s.ciudad}, ${s.pais}`],
    ["Proyecto", s.tipos.map((t) => etiquetaDe(TIPOS, t)).join(", ")],
    ["Presupuesto", etiquetaDe(PRESUPUESTOS, s.presupuesto)],
    ["Fecha deseada", etiquetaDe(PLAZOS, s.plazo)],
    ["Recibida", fechaCompleta(s.creado_en)],
  ];
  const descripcion = s.descripcion.length > 600 ? `${s.descripcion.slice(0, 600)}…` : s.descripcion;
  const wa = enlaceWhatsApp(s.whatsapp);
  return {
    // Un asunto no admite saltos de línea.
    asunto: `${s.posible_spam ? "[Posible spam] " : ""}Nueva solicitud: ${s.negocio} (${s.folio})`.replace(/\s+/g, " "),
    responderA: s.correo,
    texto: `Nueva solicitud ${s.folio}: ${s.negocio}\n\n${datos.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${descripcion}\n\nVer en el panel: ${panel}\nWhatsApp: ${wa}\n`,
    html: marco(`
      <p style="margin:0;font-size:14px;color:#696969">Nueva solicitud ${esc(s.folio)}</p>
      <h1 style="margin:6px 0 22px;font-size:27px;line-height:1.15;letter-spacing:-.02em">${esc(s.negocio)}</h1>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.45;border-top:1px solid #0a0a0a">
      ${datos.map(([k, v]) => `<tr><td style="padding:9px 14px 9px 0;color:#696969;vertical-align:top;width:112px;border-bottom:1px solid #e4e4e4">${k}</td><td style="padding:9px 0;border-bottom:1px solid #e4e4e4">${esc(v)}</td></tr>`).join("")}
      </table>
      <p style="margin:22px 0 26px;font-size:15px;line-height:1.55;white-space:pre-line">${esc(descripcion)}</p>
      ${boton(panel, "Ver la solicitud")}${boton(wa, "Abrir WhatsApp", false)}`),
  };
}

/**
 * Avisa de una solicitud y deja anotado en ella cómo salió, para que el panel
 * lo muestre y se pueda reintentar. Nunca lanza: un correo caído no debe
 * afectar a una solicitud que ya se guardó.
 */
export async function avisar(id: string, intento = "1"): Promise<Solicitud["aviso_estado"]> {
  const db = clienteServidor();
  let estado: Solicitud["aviso_estado"] = "error";
  let error: string | null = null;
  try {
    const [{ data: s, error: e1 }, { data: ajustes }] = await Promise.all([
      db.from("solicitudes").select("*").eq("id", id).single<Solicitud>(),
      db.from("ajustes").select("correos_aviso").single<{ correos_aviso: string[] }>(),
    ]);
    if (e1 || !s) throw new Error(e1?.message ?? "No se encontró la solicitud");
    const destinatarios = ajustes?.correos_aviso ?? [];
    if (!hayCorreo() || !destinatarios.length) {
      estado = "sin_configurar";
    } else {
      const aviso = { ...componerAviso(s), destinatarios, clave: `solicitud-${id}-${intento}` };
      await Promise.all(CANALES.map((canal) => canal(aviso)));
      estado = "enviado";
    }
  } catch (e) {
    error = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    console.error(`[avisos] ${id}: ${error}`);
  }
  await db.from("solicitudes").update({ aviso_estado: estado, aviso_error: error, aviso_en: new Date().toISOString() }).eq("id", id);
  return estado;
}

export async function avisoDePrueba(destinatarios: string[]): Promise<void> {
  await porCorreo({
    clave: `prueba-${Date.now()}`,
    destinatarios,
    asunto: "Prueba de avisos de VANTIA",
    texto: `Los avisos de solicitudes nuevas llegarán a este correo.\n\nPanel: ${SITIO}/admin\n`,
    html: marco(`<h1 style="margin:0 0 12px;font-size:24px;letter-spacing:-.02em">Los avisos funcionan</h1><p style="margin:0 0 24px;font-size:15px;line-height:1.55">Las solicitudes nuevas llegarán a este correo con el resumen del prospecto.</p>${boton(`${SITIO}/admin`, "Abrir el panel")}`),
  });
}
