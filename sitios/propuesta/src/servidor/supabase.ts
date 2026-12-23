import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { GALLETA_SESION, SUPABASE } from "./entorno";

/** Cliente con la llave secreta. Solo para guardar solicitudes y registrar avisos. */
export const clienteServidor = () =>
  createClient(SUPABASE.url, SUPABASE.secreta, { auth: { persistSession: false, autoRefreshToken: false } });

/** Cliente con la sesión de quien visita el panel: todo lo que haga pasa por RLS. */
export async function clienteSesion() {
  const galletas = await cookies();
  return createServerClient(SUPABASE.url, SUPABASE.publica, {
    cookieOptions: GALLETA_SESION,
    cookies: {
      getAll: () => galletas.getAll(),
      setAll: (nuevas) => {
        try {
          nuevas.forEach(({ name, value, options }) => galletas.set(name, value, options));
        } catch {
          // Los Server Components no pueden escribir cookies; de renovarlas se encarga proxy.ts.
        }
      },
    },
  });
}
