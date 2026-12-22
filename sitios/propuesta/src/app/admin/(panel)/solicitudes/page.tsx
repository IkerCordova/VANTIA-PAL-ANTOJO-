import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { Filtros } from "@/componentes/panel/Filtros";
import { Encabezado, Vacio } from "@/componentes/panel/piezas";
import { TablaSolicitudes } from "@/componentes/panel/TablaSolicitudes";
import { POR_PAGINA, aParametros, leerFiltros, listar } from "@/servidor/consultas";
import { exigirAdministrador } from "@/servidor/sesion";

export const metadata: Metadata = { title: "Solicitudes" };

export default async function Solicitudes({ searchParams }: PageProps<"/admin/solicitudes">) {
  const { db } = await exigirAdministrador();
  const f = leerFiltros(await searchParams);
  const { filas, total } = await listar(db, f);
  if (!filas.length && f.pagina > 1) redirect(`/admin/solicitudes${aParametros({ ...f, pagina: 1 })}`);

  const filtrada = !!(f.q || f.estado || f.nicho || f.presupuesto);
  const paginas = Math.ceil(total / POR_PAGINA);
  const desde = (f.pagina - 1) * POR_PAGINA + 1;

  return (
    <>
      <Encabezado titulo="Solicitudes">
        {total > 0 && (
          // <a> y no <Link>: es una descarga, no una página que convenga precargar.
          <a href={`/admin/exportar${aParametros({ ...f, pagina: 1 })}`} download className="boton boton-linea"><Download size={18} strokeWidth={1.75} aria-hidden /> Exportar {filtrada ? "resultados" : "todo"} a CSV</a>
        )}
      </Encabezado>
      {(total > 0 || filtrada) && <div className="mt-8"><Filtros valores={f} /></div>}
      <p className="mt-7 text-[15px] text-gris-600 empty:hidden" role="status">
        {total > 0 && `${total} ${total === 1 ? "solicitud" : "solicitudes"}${paginas > 1 ? `. Mostrando de la ${desde} a la ${desde + filas.length - 1}` : ""}`}
      </p>
      <div className="mt-4">
        {filas.length ? (
          <TablaSolicitudes filas={filas} />
        ) : filtrada ? (
          <Vacio titulo="Nada coincide con esa búsqueda"><p>Prueba con otra palabra o quita algún filtro.</p></Vacio>
        ) : (
          <Vacio titulo="Todavía no hay solicitudes"><p>Cuando alguien envíe el formulario aparecerá aquí, con todas sus respuestas.</p><Link href="/" target="_blank" className="boton boton-negro mt-7">Abrir el formulario</Link></Vacio>
        )}
      </div>
      {paginas > 1 && (
        <nav aria-label="Páginas" className="mt-8 flex items-center justify-between gap-4">
          {f.pagina > 1 ? <Link className="boton boton-linea" href={`/admin/solicitudes${aParametros({ ...f, pagina: f.pagina - 1 })}`}><ArrowLeft size={18} strokeWidth={1.75} aria-hidden /> Anterior</Link> : <span />}
          <span className="cifras text-[15px] text-gris-600">Página {f.pagina} de {paginas}</span>
          {f.pagina < paginas ? <Link className="boton boton-linea" href={`/admin/solicitudes${aParametros({ ...f, pagina: f.pagina + 1 })}`}>Siguiente <ArrowRight size={18} strokeWidth={1.75} aria-hidden /></Link> : <span />}
        </nav>
      )}
    </>
  );
}
