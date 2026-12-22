import { ESTADOS, etiquetaEstado } from "@/lib/estados";
import { cn } from "@/lib/cn";

/** Seis trazos inclinados: cuántos están llenos dice en qué punto va la solicitud. */
export function IndicadorEstado({ estado, className }: { estado: string; className?: string }) {
  const avance = ESTADOS.find((e) => e.valor === estado)?.avance ?? null;
  return (
    <span className={cn("inline-flex flex-none items-center gap-[3px] pl-0.5", className)} aria-hidden>
      {avance === null ? (
        <svg viewBox="0 0 41 11" className="h-[11px] w-[41px]" stroke="currentColor" strokeWidth="1.5"><path d="M0 5.5h41" /></svg>
      ) : (
        [1, 2, 3, 4, 5, 6].map((n) => <span key={n} className={cn("sesgo h-[11px] w-1", n <= avance ? "bg-current" : "bg-current opacity-20")} />)
      )}
    </span>
  );
}

export const Estado = ({ estado, className }: { estado: string; className?: string }) => (
  <span className={cn("inline-flex items-center gap-2.5", estado === "no_interesado" && "text-gris-500", className)}>
    <IndicadorEstado estado={estado} />
    {etiquetaEstado(estado)}
  </span>
);

export function Encabezado({ titulo, children, ayuda }: { titulo: string; ayuda?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
      <div>
        <h1 className="text-[clamp(1.9rem,5vw,2.75rem)]">{titulo}</h1>
        {ayuda && <p className="mt-2 max-w-[60ch] text-gris-600">{ayuda}</p>}
      </div>
      {children}
    </header>
  );
}

export function Vacio({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="hoja-lg border border-gris-300 px-6 py-14 text-center sm:py-20">
      <h2 className="text-[23px]">{titulo}</h2>
      <div className="mx-auto mt-3 max-w-[46ch] text-gris-600">{children}</div>
    </div>
  );
}

export const Hueso = ({ className }: { className: string }) => <div className={cn("esqueleto", className)} aria-hidden />;
