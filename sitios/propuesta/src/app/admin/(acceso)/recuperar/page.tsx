import type { Metadata } from "next";
import Link from "next/link";
import { recuperar } from "@/app/admin/acciones";
import { FormularioAccion } from "@/componentes/panel/interactivos";

export const metadata: Metadata = { title: "Recuperar contraseña" };

export default async function Recuperar({ searchParams }: PageProps<"/admin/recuperar">) {
  const { vencido } = await searchParams;
  return (
    <>
      <h1 className="text-[34px]">Recupera tu acceso</h1>
      <p className="mt-3 text-gris-600">{vencido ? "Ese enlace ya no sirve o se abrió en otro navegador. Pide uno nuevo." : "Te mandaremos un enlace para crear una contraseña nueva."}</p>
      <FormularioAccion accion={recuperar} boton="Enviar enlace" className="mt-9 grid gap-7" claseBoton="boton boton-negro w-full">
        <label className="block"><span className="text-[15px] text-gris-600">Correo</span><input name="correo" type="email" required autoComplete="username" autoCapitalize="none" className="campo" /></label>
      </FormularioAccion>
      <p className="mt-7 text-[15px]"><Link href="/admin/entrar" className="enlace">Volver a entrar</Link></p>
    </>
  );
}
