"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { esEstado } from "@/lib/estados";
import { avisar, avisoDePrueba } from "@/servidor/avisos";
import { SITIO, hayCorreo, hayPanel } from "@/servidor/entorno";
import { exigirAdministrador } from "@/servidor/sesion";
import { clienteSesion } from "@/servidor/supabase";

/** Lo que devuelve cada acción a la pantalla. */
export type Resultado = { ok: true; mensaje?: string } | { ok: false; mensaje: string } | null;

const REINTENTA = "No se pudo guardar el cambio. Intenta de nuevo.";
const uuid = z.uuid();

/** Solo rutas del propio panel: evita que ?ir= mande a otro sitio. */
const destinoSeguro = (ir: unknown) =>
  typeof ir === "string" && /^\/admin(\/[\w\-/]*)?(\?[\w\-=&%.+]*)?$/.test(ir) ? ir : "/admin";

// ───────────── Acceso ─────────────

export async function entrar(_: Resultado, datos: FormData): Promise<Resultado> {
  if (!hayPanel()) return { ok: false, mensaje: "Falta conectar Supabase. Revisa las variables de entorno." };
  const correo = String(datos.get("correo") ?? "").trim();
  const contrasena = String(datos.get("contrasena") ?? "");
  if (!correo || !contrasena) return { ok: false, mensaje: "Escribe tu correo y tu contraseña." };

  const db = await clienteSesion();
  const { data, error } = await db.auth.signInWithPassword({ email: correo, password: contrasena });
  if (error) {
    if (error.status === 429) return { ok: false, mensaje: "Demasiados intentos. Espera unos minutos." };
    if (error.status && error.status < 500) return { ok: false, mensaje: "El correo o la contraseña no son correctos." };
    console.error("[acceso]", error.message);
    return { ok: false, mensaje: "No pudimos comunicarnos con Supabase. Intenta de nuevo." };
  }
  const { data: admin } = await db.from("administradores").select("usuario_id").eq("usuario_id", data.user.id).maybeSingle();
  if (!admin) {
    await db.auth.signOut();
    return { ok: false, mensaje: "Esta cuenta no tiene acceso al panel." };
  }
  redirect(destinoSeguro(datos.get("ir")));
}

export async function salir() {
  const db = await clienteSesion();
  await db.auth.signOut({ scope: "local" });
  redirect("/admin/entrar");
}

export async function recuperar(_: Resultado, datos: FormData): Promise<Resultado> {
  if (!hayPanel()) return { ok: false, mensaje: "Falta conectar Supabase. Revisa las variables de entorno." };
  const correo = z.email().safeParse(String(datos.get("correo") ?? "").trim());
  if (!correo.success) return { ok: false, mensaje: "Escribe un correo válido." };
  const db = await clienteSesion();
  const { error } = await db.auth.resetPasswordForEmail(correo.data, { redirectTo: `${SITIO}/admin/auth/confirmar` });
  if (error) console.error("[recuperar]", error.message);
  // La misma respuesta exista o no la cuenta.
  return { ok: true, mensaje: "Si ese correo tiene acceso, te llegará un enlace para crear una contraseña nueva. Ábrelo en este mismo navegador." };
}

export async function cambiarContrasena(_: Resultado, datos: FormData): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  const nueva = String(datos.get("contrasena") ?? "");
  if (nueva.length < 10) return { ok: false, mensaje: "Usa al menos 10 caracteres." };
  if (nueva !== datos.get("repetir")) return { ok: false, mensaje: "Las contraseñas no coinciden." };
  const { error } = await db.auth.updateUser({ password: nueva });
  if (error) {
    const motivo: Record<string, string> = {
      same_password: "Es la misma contraseña de antes. Elige otra.",
      weak_password: "Esa contraseña es fácil de adivinar. Elige otra.",
      reauthentication_needed: "Por seguridad, vuelve a pedir el enlace para cambiarla.",
    };
    return { ok: false, mensaje: motivo[error.code ?? ""] ?? REINTENTA };
  }
  redirect("/admin");
}

// ───────────── Solicitudes ─────────────

export async function cambiarEstado(id: string, estado: string): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  if (!uuid.safeParse(id).success || !esEstado(estado)) return { ok: false, mensaje: REINTENTA };
  const { data, error } = await db.from("solicitudes").update({ estado }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, mensaje: REINTENTA };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function eliminarSolicitud(id: string): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  if (!uuid.safeParse(id).success) return { ok: false, mensaje: REINTENTA };
  const { data, error } = await db.from("solicitudes").delete().eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, mensaje: "No se pudo eliminar la solicitud. Intenta de nuevo." };
  revalidatePath("/admin", "layout");
  redirect("/admin/solicitudes");
}

export async function agregarNota(id: string, _: Resultado, datos: FormData): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  const contenido = String(datos.get("contenido") ?? "").trim();
  if (!contenido) return { ok: false, mensaje: "Escribe algo antes de guardar." };
  if (contenido.length > 4000) return { ok: false, mensaje: "La nota es muy larga: máximo 4,000 caracteres." };
  if (!uuid.safeParse(id).success) return { ok: false, mensaje: REINTENTA };
  const { error } = await db.from("notas").insert({ solicitud_id: id, contenido });
  if (error) return { ok: false, mensaje: "No se pudo guardar la nota. Intenta de nuevo." };
  revalidatePath(`/admin/solicitudes/${id}`);
  return { ok: true };
}

export async function eliminarNota(id: string, nota: string): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  if (!uuid.safeParse(nota).success) return { ok: false, mensaje: REINTENTA };
  const { error } = await db.from("notas").delete().eq("id", nota);
  if (error) return { ok: false, mensaje: "No se pudo eliminar la nota." };
  revalidatePath(`/admin/solicitudes/${id}`);
  return { ok: true };
}

export async function reenviarAviso(id: string): Promise<Resultado> {
  await exigirAdministrador();
  if (!uuid.safeParse(id).success) return { ok: false, mensaje: REINTENTA };
  const estado = await avisar(id, String(Date.now()));
  revalidatePath(`/admin/solicitudes/${id}`);
  if (estado === "enviado") return { ok: true, mensaje: "Aviso enviado." };
  return { ok: false, mensaje: estado === "sin_configurar" ? "Los avisos por correo no están configurados." : "No se pudo enviar el aviso." };
}

// ───────────── Ajustes ─────────────

const separar = (t: FormDataEntryValue | null) => [...new Set(String(t ?? "").toLowerCase().split(/[\s,;]+/).filter(Boolean))];

export async function guardarAjustes(_: Resultado, datos: FormData): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  const tiempo = String(datos.get("tiempo_respuesta") ?? "").trim();
  const correos = separar(datos.get("correos_aviso"));
  if (!tiempo || tiempo.length > 80) return { ok: false, mensaje: "Escribe el tiempo de respuesta (máximo 80 caracteres)." };
  const malo = correos.find((c) => !z.email().safeParse(c).success);
  if (malo) return { ok: false, mensaje: `Revisa este correo: ${malo}` };
  if (correos.length > 10) return { ok: false, mensaje: "Máximo 10 correos." };
  const { data, error } = await db
    .from("ajustes").update({ tiempo_respuesta: tiempo, correos_aviso: correos, actualizado_en: new Date().toISOString() }).eq("id", true).select("id");
  if (error || !data?.length) return { ok: false, mensaje: REINTENTA };
  revalidatePath("/admin/ajustes");
  return { ok: true, mensaje: "Ajustes guardados." };
}

export async function probarAvisos(): Promise<Resultado> {
  const { db } = await exigirAdministrador();
  if (!hayCorreo()) return { ok: false, mensaje: "Faltan las variables RESEND_API_KEY y AVISOS_REMITENTE." };
  const { data } = await db.from("ajustes").select("correos_aviso").single<{ correos_aviso: string[] }>();
  if (!data?.correos_aviso.length) return { ok: false, mensaje: "Agrega y guarda al menos un correo." };
  try {
    await avisoDePrueba(data.correos_aviso);
    return { ok: true, mensaje: `Correo de prueba enviado a ${data.correos_aviso.join(", ")}.` };
  } catch (e) {
    return { ok: false, mensaje: e instanceof Error ? e.message : "No se pudo enviar." };
  }
}
