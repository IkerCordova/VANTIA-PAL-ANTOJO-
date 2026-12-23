import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PRESUPUESTOS, TIPOS, etiquetaDe } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { fechaRelativa } from "@/lib/fechas";
import type { Renglon } from "@/servidor/tipos";
import { Estado } from "./piezas";

/** Lista de solicitudes: tabla en escritorio y tarjetas en el teléfono, con el mismo contenido. */
export function TablaSolicitudes({ filas }: { filas: Renglon[] }) {
  const tipos = (f: Renglon) => f.tipos.map((t) => etiquetaDe(TIPOS, t)).join(", ");
  return (
    <>
      <ul className="border-t border-tinta lg:hidden">
        {filas.map((f) => (
          <li key={f.id} className="border-b border-gris-200">
            <Link href={`/admin/solicitudes/${f.id}`} className="flex items-center gap-3 py-4">
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <strong className="truncate text-[17px] font-medium">{f.negocio}</strong>
                  <span className="cifras flex-none text-[14px] text-gris-500">{fechaRelativa(f.creado_en)}</span>
                </span>
                <span className="mt-0.5 block truncate text-[15px] text-gris-600">{f.nombre}. {etiquetaDe(NICHOS, f.nicho)}</span>
                <span className="mt-0.5 block truncate text-[15px] text-gris-600">{etiquetaDe(PRESUPUESTOS, f.presupuesto)}</span>
                <span className="mt-2.5 flex flex-wrap items-center gap-x-4 text-[15px]"><Estado estado={f.estado} />{f.posible_spam && <Spam />}</span>
              </span>
              <ChevronRight size={18} strokeWidth={1.5} className="flex-none text-gris-400" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <table className="hidden w-full table-fixed text-left text-[15px] lg:table">
        <thead>
          <tr className="border-b border-tinta text-gris-500 [&>th]:pb-3 [&>th]:pr-5 [&>th]:font-normal">
            <th scope="col" className="w-[24%]">Negocio</th>
            <th scope="col" className="w-[23%]">Proyecto</th>
            <th scope="col" className="w-[19%]">Presupuesto</th>
            <th scope="col" className="w-[21%]">Estado</th>
            <th scope="col" className="w-[13%] !pr-0 text-right">Recibida</th>
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id} className="group relative border-b border-gris-200 align-top transition-colors hover:bg-gris-100 [&>td]:py-4 [&>td]:pr-5">
              <td>
                {/* El enlace cubre todo el renglón. */}
                <Link href={`/admin/solicitudes/${f.id}`} className="block truncate text-[16px] font-medium after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4">{f.negocio}</Link>
                <span className="block truncate text-gris-600">{f.nombre}</span>
              </td>
              <td><span className="block truncate">{tipos(f)}</span><span className="block truncate text-gris-600">{etiquetaDe(NICHOS, f.nicho)}</span></td>
              <td>{etiquetaDe(PRESUPUESTOS, f.presupuesto)}</td>
              <td><Estado estado={f.estado} />{f.posible_spam && <span className="mt-1 block"><Spam /></span>}</td>
              <td className="cifras !pr-0 text-right">{fechaRelativa(f.creado_en)}<span className="block text-gris-500">{f.folio}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

const Spam = () => <span className="text-[14px] text-alerta">Posible spam</span>;
