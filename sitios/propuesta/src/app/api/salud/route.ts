import { hayGuardado } from "@/servidor/entorno";
import { clienteServidor } from "@/servidor/supabase";

export const dynamic = "force-dynamic";

/**
 * Comprueba que el sitio puede leer la base. vercel.json la llama una vez al día:
 * el plan gratuito de Supabase pausa los proyectos sin actividad.
 */
export async function GET() {
  if (!hayGuardado()) return Response.json({ ok: false }, { status: 503 });
  const { error } = await clienteServidor().from("ajustes").select("id").single();
  if (error) console.error("[salud]", error.code, error.message);
  return Response.json({ ok: !error }, { status: error ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
