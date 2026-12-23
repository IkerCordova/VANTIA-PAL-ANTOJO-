import type { Metadata } from "next";
import { cambiarContrasena } from "@/app/admin/acciones";
import { FormularioAccion } from "@/componentes/panel/interactivos";
import { exigirAdministrador } from "@/servidor/sesion";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default async function Contrasena() {
  const { correo } = await exigirAdministrador();
  return (
    <>
      <h1 className="text-[34px]">Nueva contraseña</h1>
      <p className="mt-3 text-gris-600">Para {correo}. Usa al menos 10 caracteres.</p>
      <FormularioAccion accion={cambiarContrasena} boton="Guardar y entrar" className="mt-9 grid gap-7" claseBoton="boton boton-negro w-full">
        <input type="hidden" name="correo" autoComplete="username" value={correo} readOnly />
        <label className="block"><span className="text-[15px] text-gris-600">Contraseña nueva</span><input name="contrasena" type="password" required minLength={10} autoComplete="new-password" className="campo" /></label>
        <label className="block"><span className="text-[15px] text-gris-600">Repítela</span><input name="repetir" type="password" required minLength={10} autoComplete="new-password" className="campo" /></label>
      </FormularioAccion>
    </>
  );
}
