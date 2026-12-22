import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { entrar } from "@/app/admin/acciones";
import { FormularioAccion } from "@/componentes/panel/interactivos";
import { administrador } from "@/servidor/sesion";
import { hayPanel } from "@/servidor/entorno";

export const metadata: Metadata = { title: "Entrar" };

export default async function Entrar({ searchParams }: PageProps<"/admin/entrar">) {
  if (await administrador()) redirect("/admin");
  const { ir } = await searchParams;
  return (
    <>
      <h1 className="text-[34px]">Panel de VANTIA</h1>
      {!hayPanel() && (
        <p role="alert" className="hoja mt-6 bg-gris-100 px-5 py-4 text-[15px]">Supabase todavía no está conectado. Agrega SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY y SUPABASE_SECRET_KEY a las variables de entorno.</p>
      )}
      <FormularioAccion accion={entrar} boton="Entrar" className="mt-9 grid gap-7" claseBoton="boton boton-negro w-full">
        <input type="hidden" name="ir" value={typeof ir === "string" ? ir : ""} />
        <label className="block"><span className="text-[15px] text-gris-600">Correo</span><input name="correo" type="email" required autoComplete="username" autoCapitalize="none" className="campo" /></label>
        <label className="block"><span className="text-[15px] text-gris-600">Contraseña</span><input name="contrasena" type="password" required autoComplete="current-password" className="campo" /></label>
      </FormularioAccion>
      <p className="mt-7 text-[15px]"><Link href="/admin/recuperar" className="enlace">Olvidé mi contraseña</Link></p>
    </>
  );
}
