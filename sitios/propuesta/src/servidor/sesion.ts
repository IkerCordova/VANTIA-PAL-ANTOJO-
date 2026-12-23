import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { hayPanel } from "./entorno";
import { clienteSesion } from "./supabase";

/**
 * Quién está en el panel. getUser() valida la sesión contra Supabase (no se fía
 * de la cookie) y después comprueba que la cuenta sea de un administrador.
 */
export const administrador = cache(async () => {
  if (!hayPanel()) return null;
  const db = await clienteSesion();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from("administradores").select("usuario_id").eq("usuario_id", user.id).maybeSingle();
  return data ? { id: user.id, correo: user.email ?? "", db } : null;
});

/** Para páginas y acciones del panel: sin administrador, al acceso. */
export async function exigirAdministrador() {
  return (await administrador()) ?? redirect("/admin/entrar");
}
