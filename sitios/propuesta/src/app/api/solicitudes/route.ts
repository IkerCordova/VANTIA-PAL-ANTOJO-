import { createHash, createHmac } from "node:crypto";
import { after } from "next/server";
import { limpiarAdaptativas } from "@/contenido/adaptativas";
import { PRIVACIDAD } from "@/contenido/marca";
import { paisDe } from "@/contenido/paises";
import { esquemaEnvio, type Respuestas } from "@/lib/esquema";
import { normalizarUrl } from "@/lib/enlaces";
import { construirResumen } from "@/lib/resumen";
import { aInternacional } from "@/lib/telefono";
import { avisar } from "@/servidor/avisos";
import { SUPABASE, hayGuardado } from "@/servidor/entorno";
import { clienteServidor } from "@/servidor/supabase";

export const maxDuration = 30;

const MAXIMO_BYTES = 60_000;
const error = (status: number, mensaje: string, campos?: Record<string, string>) =>
  Response.json({ mensaje, campos }, { status, headers: { "Cache-Control": "no-store" } });

const NO_GUARDADA = "No pudimos guardar tu solicitud. Tus respuestas siguen aquí; intenta de nuevo en un momento.";

/** Recibe una solicitud: valida, guarda en Supabase y después avisa por correo. */
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json")) return error(415, NO_GUARDADA);
  const crudo = await req.text();
  if (Buffer.byteLength(crudo) > MAXIMO_BYTES) return error(413, "Tu solicitud es demasiado larga. Acorta un poco los textos e intenta de nuevo.");

  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(crudo);
  } catch {
    return error(400, NO_GUARDADA);
  }

  const v = esquemaEnvio.safeParse(cuerpo);
  if (!v.success) {
    const campos: Record<string, string> = {};
    for (const i of v.error.issues) {
      if (i.path[0] === "respuestas" && i.path.length > 1) campos[i.path.slice(1).join(".")] ??= i.message;
    }
    return error(422, "Hay algunos datos por revisar antes de enviar.", campos);
  }
  if (!hayGuardado()) {
    console.error("[solicitudes] Falta configurar SUPABASE_URL y SUPABASE_SECRET_KEY");
    return error(503, "El envío no está disponible en este momento. Mándanos tus respuestas por WhatsApp y te atendemos enseguida.");
  }

  // Lo que se guarda: sin espacios de más, con ligas completas y solo con
  // respuestas adaptativas que correspondan a este negocio.
  const r: Respuestas = {
    ...v.data.respuestas,
    referencias: v.data.respuestas.referencias.map(normalizarUrl).filter((u) => u !== null),
    adaptativas: limpiarAdaptativas(v.data.respuestas.nicho, v.data.respuestas.tipos, v.data.respuestas.adaptativas),
    objetivoOtro: v.data.respuestas.objetivos.includes("otro") ? v.data.respuestas.objetivoOtro : "",
    enlaces: v.data.respuestas.presencia.includes("ninguna") ? "" : v.data.respuestas.enlaces,
    correo: v.data.respuestas.correo.toLowerCase(),
  };

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "desconocida";
  const db = clienteServidor();
  const { data, error: fallo } = await db.rpc("registrar_solicitud", {
    datos: {
      nombre: r.nombre, negocio: r.negocio, correo: r.correo, whatsapp: aInternacional(r.lada, r.whatsapp),
      pais_contacto: paisDe(r.paisContacto)!.nombre, horario: r.horario, ciudad: r.ciudad, pais: paisDe(r.pais)!.nombre,
      giro: r.giro, nicho: r.nicho, descripcion: r.descripcion, tipos: r.tipos, funcionalidades: r.funcionalidades,
      referencias: r.referencias, nivel: r.nivel, presupuesto: r.presupuesto, plazo: r.plazo,
      respuestas: r, resumen: construirResumen(r),
      consentimiento_version: PRIVACIDAD.version,
      // No se descarta: un navegador que autollena el campo oculto no debe costar un cliente.
      posible_spam: v.data.trampa.trim() !== "",
    },
    // Mismo contenido, misma huella: así se detecta un envío repetido.
    p_huella: createHash("sha256").update(JSON.stringify(r)).digest("hex"),
    // La IP nunca se guarda, solo un resumen que no se puede revertir.
    p_huella_ip: createHmac("sha256", SUPABASE.secreta).update(ip).digest("hex"),
  });

  if (fallo) {
    if (fallo.message === "limite_envios") {
      return error(429, "Recibimos varias solicitudes desde tu conexión. Espera un rato o escríbenos por WhatsApp.");
    }
    console.error("[solicitudes] No se pudo guardar:", fallo.code, fallo.message);
    return error(502, NO_GUARDADA);
  }

  const { id, folio, duplicada } = data as { id: string; folio: string; duplicada: boolean };
  if (!duplicada) after(() => avisar(id));

  const { data: ajustes } = await db.from("ajustes").select("tiempo_respuesta").maybeSingle<{ tiempo_respuesta: string }>();
  return Response.json({ folio, tiempoRespuesta: ajustes?.tiempo_respuesta ?? "" }, { status: duplicada ? 200 : 201, headers: { "Cache-Control": "no-store" } });
}
