import { NextResponse, type NextRequest } from "next/server";
import { SITIO, hayPanel } from "@/servidor/entorno";
import { clienteSesion } from "@/servidor/supabase";

/** Llegada desde el correo de "olvidé mi contraseña": cambia el código por una sesión. */
export async function GET(req: NextRequest) {
  const codigo = req.nextUrl.searchParams.get("code");
  if (codigo && hayPanel()) {
    const db = await clienteSesion();
    const { error } = await db.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(`${SITIO}/admin/contrasena`);
  }
  return NextResponse.redirect(`${SITIO}/admin/recuperar?vencido=1`);
}
