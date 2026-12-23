import { Hueso } from "@/componentes/panel/piezas";

export default function Cargando() {
  return (
    <div role="status">
      <span className="sr-only">Cargando…</span>
      <Hueso className="h-5 w-28" />
      <Hueso className="mt-7 h-14 w-[min(420px,80%)]" />
      <Hueso className="mt-10 h-20" />
      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_330px] lg:gap-14"><div className="grid content-start gap-3 lg:order-2">{[56, 44, 44, 48].map((h, i) => <div key={i} style={{ height: h }} className="esqueleto" />)}</div><div className="grid content-start gap-3">{[1, 2, 3, 4, 5, 6].map((i) => <Hueso key={i} className="h-14" />)}</div></div>
    </div>
  );
}
