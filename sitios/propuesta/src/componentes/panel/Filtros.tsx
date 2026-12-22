"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LoaderCircle, Search } from "lucide-react";
import { PRESUPUESTOS } from "@/contenido/catalogos";
import { NICHOS } from "@/contenido/nichos";
import { ESTADOS, VISTAS } from "@/lib/estados";
import { cn } from "@/lib/cn";

type Valores = { q: string; estado: string; nicho: string; presupuesto: string; orden: string };

/**
 * Búsqueda y filtros. Todo queda en la dirección, así que una vista filtrada se
 * puede guardar o compartir, y funciona aunque JavaScript no cargue.
 */
export function Filtros({ valores }: { valores: Valores }) {
  const formulario = useRef<HTMLFormElement>(null);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const router = useRouter();
  const [cargando, iniciar] = useTransition();
  const activos = [valores.q, valores.estado, valores.nicho, valores.presupuesto].filter(Boolean).length;

  const aplicar = (espera = 0) => {
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => {
      if (!formulario.current) return;
      const p = new URLSearchParams();
      new FormData(formulario.current).forEach((v, k) => { if (v && !(k === "orden" && v === "recientes")) p.set(k, String(v).trim()); });
      iniciar(() => router.replace(`/admin/solicitudes${p.size ? `?${p}` : ""}`, { scroll: false }));
    }, espera);
  };

  const limpiar = () => {
    for (const campo of formulario.current?.elements ?? []) {
      if (campo instanceof HTMLInputElement) campo.value = "";
      if (campo instanceof HTMLSelectElement) campo.selectedIndex = 0;
    }
    aplicar();
  };

  const lista = ({ nombre, etiqueta, todas, opciones }: { nombre: keyof Valores; etiqueta: string; todas?: string; opciones: readonly { valor: string; etiqueta: string }[] }) => (
    <label className={cn("hoja-sm relative flex min-h-11 min-w-0 items-center border bg-blanco text-[15px]", valores[nombre] && todas ? "border-tinta" : "border-gris-300")}>
      <span className="sr-only">{etiqueta}</span>
      <select name={nombre} defaultValue={valores[nombre]} onChange={() => aplicar()} className="h-full min-h-11 w-full appearance-none truncate bg-transparent pl-4 pr-9 max-sm:text-[16px]">
        {todas && <option value="">{todas}</option>}
        {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.etiqueta}</option>)}
      </select>
      <ChevronDown size={16} strokeWidth={1.75} className="pointer-events-none absolute right-3" aria-hidden />
    </label>
  );

  return (
    <form
      ref={formulario} action="/admin/solicitudes" role="search"
      onSubmit={(e) => { e.preventDefault(); aplicar(); }}
      className="grid gap-x-3 gap-y-4"
    >
      <label className="flex items-center gap-3 border-b border-tinta focus-within:border-b-2 focus-within:-mb-px">
        <span className="sr-only">Buscar solicitudes</span>
        {cargando ? <LoaderCircle size={20} className="girando flex-none" aria-hidden /> : <Search size={20} strokeWidth={1.75} className="flex-none" aria-hidden />}
        <input name="q" type="search" defaultValue={valores.q} onChange={() => aplicar(350)} placeholder="Buscar por nombre, negocio, correo, teléfono o folio" autoComplete="off" className="min-h-13 min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-gris-500" />
      </label>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {lista({ nombre: "estado", etiqueta: "Estado", todas: "Estado", opciones: [...ESTADOS, ...VISTAS] })}
        {lista({ nombre: "nicho", etiqueta: "Nicho", todas: "Nicho", opciones: NICHOS })}
        {lista({ nombre: "presupuesto", etiqueta: "Presupuesto", todas: "Presupuesto", opciones: PRESUPUESTOS })}
        {lista({ nombre: "orden", etiqueta: "Orden", opciones: [{ valor: "recientes", etiqueta: "Más recientes" }, { valor: "antiguas", etiqueta: "Más antiguas" }] })}
      </div>
      <button type="submit" className="sr-only">Buscar</button>
      {activos > 0 && <button type="button" onClick={limpiar} className="enlace min-h-11 justify-self-start text-[15px]">Quitar filtros</button>}
    </form>
  );
}
