"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

const mes = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" });
const semana = (iso: string) => mes.format(new Date(`${iso}T00:00:00Z`));
const cuantas = (n: number) => `${n} ${n === 1 ? "solicitud" : "solicitudes"}`;

/** Solicitudes por semana. Una sola serie, sobre negro. */
export function PorSemana({ datos }: { datos: { inicio: string; n: number }[] }) {
  const [activa, setActiva] = useState<number | null>(null);
  const maximo = Math.max(1, ...datos.map((d) => d.n));
  const i = activa ?? datos.length - 1;
  const d = datos[i];
  return (
    <figure className="flex h-full flex-col">
      <figcaption className="flex items-baseline justify-between gap-4 text-[15px]">
        <span className="text-gris-300">Solicitudes por semana</span>
        {d && <span aria-live="polite" className="cifras text-right"><strong className="font-medium">{cuantas(d.n)}</strong><span className="block text-gris-400">{i === datos.length - 1 ? "esta semana" : `semana del ${semana(d.inicio)}`}</span></span>}
      </figcaption>
      <div className="mt-6 flex min-h-36 flex-1 items-stretch border-b border-blanco/35" onPointerLeave={() => setActiva(null)}>
        {datos.map((x, n) => (
          <button
            key={x.inicio} type="button" aria-label={`Semana del ${semana(x.inicio)}: ${cuantas(x.n)}`}
            onPointerEnter={() => setActiva(n)} onFocus={() => setActiva(n)} onBlur={() => setActiva(null)} onClick={() => setActiva(n)}
            className="group flex flex-1 items-end justify-center outline-none"
          >
            <span
              className={cn("block w-[min(24px,62%)] rounded-t-[4px] bg-blanco transition-opacity group-focus-visible:outline-2 group-focus-visible:outline-offset-2", activa !== null && activa !== n && "opacity-45")}
              style={{ height: x.n ? `${Math.max(4, (x.n / maximo) * 100)}%` : "2px", opacity: x.n ? undefined : 0.35 }}
            />
          </button>
        ))}
      </div>
      <div className="cifras mt-2 flex justify-between text-[14px] text-gris-400" aria-hidden><span>{datos[0] && semana(datos[0].inicio)}</span><span>Esta semana</span></div>
    </figure>
  );
}
