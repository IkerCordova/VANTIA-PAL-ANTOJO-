import type { Metadata } from "next";
import { guardarAjustes, probarAvisos } from "@/app/admin/acciones";
import { FormularioAccion, ProbarAvisos } from "@/componentes/panel/interactivos";
import { Encabezado } from "@/componentes/panel/piezas";
import { hayCorreo } from "@/servidor/entorno";
import { exigirAdministrador } from "@/servidor/sesion";
import type { Ajustes } from "@/servidor/tipos";

export const metadata: Metadata = { title: "Ajustes" };

export default async function PaginaAjustes() {
  const { db } = await exigirAdministrador();
  const { data, error } = await db.from("ajustes").select("tiempo_respuesta,correos_aviso").single<Ajustes>();
  if (error) throw new Error(error.message);
  return (
    <div className="max-w-[640px]">
      <Encabezado titulo="Ajustes" />
      <FormularioAccion accion={guardarAjustes} boton="Guardar ajustes" className="mt-10 grid gap-10">
        <label className="block">
          <span className="block font-titulo text-[19px] font-medium tracking-[-0.02em]">Tiempo estimado de respuesta</span>
          <span className="mt-1 block text-[15px] text-gris-600">Se muestra al terminar el formulario, después de «Te contactamos en».</span>
          <input name="tiempo_respuesta" defaultValue={data.tiempo_respuesta} maxLength={80} required className="campo mt-1" />
        </label>
        <label className="block">
          <span className="block font-titulo text-[19px] font-medium tracking-[-0.02em]">Correos que reciben avisos</span>
          <span className="mt-1 block text-[15px] text-gris-600">Uno por línea. Cada solicitud nueva llega con su resumen y el enlace a la ficha.</span>
          <textarea name="correos_aviso" defaultValue={data.correos_aviso.join("\n")} autoCapitalize="none" spellCheck={false} className="campo mt-1" placeholder="tucorreo@ejemplo.com" />
        </label>
      </FormularioAccion>
      <section className="mt-14 border-t border-tinta pt-7">
        <h2 className="text-[20px]">Correo de avisos</h2>
        {hayCorreo() ? (
          <><p className="mb-5 mt-2 text-gris-600">Resend está configurado. Manda una prueba para confirmar que llega.</p><ProbarAvisos accion={probarAvisos} /></>
        ) : (
          <p className="mt-2 text-gris-600">Falta conectar Resend: agrega <code className="text-[15px] text-tinta">RESEND_API_KEY</code> y <code className="text-[15px] text-tinta">AVISOS_REMITENTE</code> a las variables de entorno. Mientras tanto, las solicitudes se guardan y aparecen en este panel.</p>
        )}
      </section>
    </div>
  );
}
