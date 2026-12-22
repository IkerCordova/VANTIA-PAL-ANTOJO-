import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { GALLETA_SESION, SUPABASE, hayPanel } from "@/servidor/entorno";

/** Páginas del panel que se ven sin sesión. */
const PUBLICAS = ["/admin/entrar", "/admin/recuperar", "/admin/auth/confirmar"];

/**
 * Renueva la sesión y manda al acceso a quien no la tenga. Es un primer filtro:
 * cada página y acción del panel vuelve a comprobar que sea administrador, y la
 * base lo exige otra vez con RLS.
 */
export async function proxy(request: NextRequest) {
  if (!hayPanel()) return NextResponse.next();

  let respuesta = NextResponse.next({ request });
  const db = createServerClient(SUPABASE.url, SUPABASE.publica, {
    cookieOptions: GALLETA_SESION,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (nuevas) => {
        nuevas.forEach(({ name, value }) => request.cookies.set(name, value));
        respuesta = NextResponse.next({ request });
        nuevas.forEach(({ name, value, options }) => respuesta.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await db.auth.getClaims();

  const ruta = request.nextUrl.pathname;
  if (!data?.claims && !PUBLICAS.includes(ruta)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/admin/entrar";
    destino.search = ruta === "/admin" ? "" : `?ir=${encodeURIComponent(ruta + request.nextUrl.search)}`;
    const salida = NextResponse.redirect(destino);
    respuesta.cookies.getAll().forEach((c) => salida.cookies.set(c));
    return salida;
  }
  return respuesta;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
