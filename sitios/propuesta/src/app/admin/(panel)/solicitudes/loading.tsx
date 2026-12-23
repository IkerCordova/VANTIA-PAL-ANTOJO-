import { Hueso } from "@/componentes/panel/piezas";

export default function Cargando() {
  return (
    <div role="status">
      <span className="sr-only">Cargando…</span>
      <Hueso className="h-11 w-64" />
      <Hueso className="mt-8 h-[52px]" />
      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">{[1, 2, 3, 4].map((i) => <Hueso key={i} className="hoja-sm h-11" />)}</div>
      <div className="mt-12 grid gap-3">{[1, 2, 3, 4, 5, 6, 7].map((i) => <Hueso key={i} className="h-[68px]" />)}</div>
    </div>
  );
}
