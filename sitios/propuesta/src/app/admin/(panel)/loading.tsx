import { Hueso } from "@/componentes/panel/piezas";

export default function Cargando() {
  return (
    <div role="status">
      <span className="sr-only">Cargando…</span>
      <Hueso className="h-11 w-52" />
      <div className="mt-8 grid gap-4 xl:grid-cols-[1.35fr_1fr]"><Hueso className="hoja-lg h-[300px]" /><div className="grid grid-cols-2 gap-4">{[1, 2, 3, 4].map((i) => <Hueso key={i} className="h-[142px]" />)}</div></div>
      <Hueso className="mt-14 h-8 w-40" />
      <div className="mt-6 grid gap-3">{[1, 2, 3, 4, 5].map((i) => <Hueso key={i} className="h-16" />)}</div>
    </div>
  );
}
