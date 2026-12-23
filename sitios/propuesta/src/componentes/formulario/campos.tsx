"use client";

import { useId } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Check, CircleAlert } from "lucide-react";
import type { Opcion } from "@/contenido/catalogos";
import { cn } from "@/lib/cn";

/** Mensaje de error: ícono y texto, nunca solo color. */
export function Aviso({ id, children }: { id?: string; children?: string }) {
  return (
    <AnimatePresence initial={false}>
      {children && (
        <m.p
          id={id}
          role="alert"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22 }}
          className="overflow-hidden text-[15px] text-alerta"
        >
          <span className="flex items-start gap-2 pt-2.5">
            <CircleAlert size={17} strokeWidth={2} className="mt-[3px] flex-none" aria-hidden />
            {children}
          </span>
        </m.p>
      )}
    </AnimatePresence>
  );
}

type Rotulo = {
  etiqueta: string;
  ayuda?: React.ReactNode;
  opcional?: boolean;
  error?: string;
  /** La pregunta ya está escrita como título del paso: la etiqueta solo se lee en voz alta. */
  oculta?: boolean;
};

const Etiqueta = ({ etiqueta, ayuda, opcional, oculta, como: Como = "span" }: Rotulo & { como?: "span" }) => (
  <>
    <Como className={oculta ? "sr-only" : "block font-titulo text-[19px] font-medium leading-snug tracking-[-0.02em]"}>
      {etiqueta}
      {opcional && !oculta && <span className="ml-2 font-texto text-[15px] font-normal tracking-normal text-gris-500">Opcional</span>}
    </Como>
    {ayuda && <span className={cn("block text-[15px] text-gris-600", !oculta && "mt-1")}>{ayuda}</span>}
  </>
);

type PropsTexto = Rotulo & {
  largo?: boolean;
  grande?: boolean;
  /** Contenido a la izquierda del campo (por ejemplo, la lada). */
  antes?: React.ReactNode;
  maximo?: number;
  onChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur?: React.FocusEventHandler;
  ref?: React.Ref<never>;
} & Pick<
  React.InputHTMLAttributes<HTMLInputElement>,
  "name" | "value" | "type" | "inputMode" | "placeholder" | "autoComplete" | "autoCapitalize" | "autoCorrect" | "spellCheck" | "enterKeyHint" | "className"
>;

export function CampoTexto({ etiqueta, ayuda, opcional, error, oculta, largo, grande, antes, maximo, className, type = "text", ref, ...resto }: PropsTexto) {
  const id = useId();
  const comunes = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    "aria-required": opcional ? undefined : true,
    maxLength: maximo,
    className: cn("campo", grande && "font-titulo !text-[clamp(1.5rem,6.4vw,2.35rem)] font-medium tracking-[-0.03em] !py-3", className),
    ...resto,
  };
  return (
    <div>
      <label htmlFor={id} className="block"><Etiqueta {...{ etiqueta, ayuda, opcional, oculta }} /></label>
      <div className={cn("flex items-end gap-4", !oculta && "mt-1.5")}>
        {antes}
        {largo ? <textarea rows={3} ref={ref} {...comunes} /> : <input type={type} ref={ref} {...comunes} />}
      </div>
      <Aviso id={`${id}-error`}>{error}</Aviso>
    </div>
  );
}

export function CampoSelector({ etiqueta, ayuda, error, oculta, children, className, ref, ...resto }: Rotulo & React.SelectHTMLAttributes<HTMLSelectElement> & { ref?: React.Ref<HTMLSelectElement> }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block"><Etiqueta {...{ etiqueta, ayuda, oculta }} /></label>
      <div className={cn("relative", !oculta && "mt-1.5")}>
        <select id={id} ref={ref} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className="campo" {...resto}>
          {children}
        </select>
        <svg viewBox="0 0 12 8" className="pointer-events-none absolute right-1 top-1/2 w-3 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M1 1.5 6 6.5 11 1.5" /></svg>
      </div>
      <Aviso id={`${id}-error`}>{error}</Aviso>
    </div>
  );
}

/** Aplica la regla de opciones exclusivas ("Ninguna" borra a las demás y viceversa). */
export function alternar(opciones: Opcion[], actuales: string[], valor: string): string[] {
  if (actuales.includes(valor)) return actuales.filter((v) => v !== valor);
  if (opciones.find((o) => o.valor === valor)?.exclusiva) return [valor];
  return [...actuales.filter((v) => !opciones.find((o) => o.valor === v)?.exclusiva), valor];
}

/** Evita que "E-commerce" o "2-4" se partan en el guion y que una diagonal quede sola. */
const sinCorte = (t: string) => t.split(/(\S+-\S+|\S+ \/)/).map((parte, n) => (n % 2 ? <span key={n} className="whitespace-nowrap">{parte}</span> : parte));

type PropsOpciones = Rotulo & {
  opciones: Opcion[];
  valor: string | string[];
  alCambiar: (v: never) => void;
  /** tarjetas: con dibujo o ícono. lista: renglones con detalle. fichas: compactas. */
  forma?: "tarjetas" | "lista" | "fichas";
  adorno?: (o: Opcion, elegida: boolean) => React.ReactNode;
  columnas?: string;
  /** Permite quitar la selección en preguntas opcionales de una sola respuesta. */
  desmarcable?: boolean;
  ref?: React.Ref<HTMLInputElement>;
};

/**
 * Opciones seleccionables. Por dentro son radios y casillas nativas, así que
 * funcionan con teclado y lector de pantalla sin nada adicional.
 */
export function Opciones({ etiqueta, ayuda, opcional, error, oculta, opciones, valor, alCambiar, forma = "fichas", adorno, columnas, desmarcable, ref }: PropsOpciones) {
  const id = useId();
  const multiple = Array.isArray(valor);
  const elegidas = multiple ? valor : [valor];
  const cambiar = alCambiar as (v: string | string[]) => void;

  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined} aria-invalid={error ? true : undefined}>
      <legend className="p-0"><Etiqueta {...{ etiqueta, ayuda, opcional, oculta }} /></legend>
      <div
        className={cn(
          !oculta && "mt-4",
          forma === "fichas" && "flex flex-wrap gap-2",
          forma === "lista" && "grid gap-2",
          forma === "tarjetas" && cn("grid gap-2.5", columnas ?? "grid-cols-2 sm:grid-cols-3"),
        )}
      >
        {opciones.map((o, i) => {
          const elegida = elegidas.includes(o.valor);
          // "No estoy seguro" cierra la cuadrícula como un renglón completo.
          const como = forma === "tarjetas" && o.exclusiva ? "lista" : forma;
          return (
            <label
              key={o.valor}
              className={cn(
                "group relative select-none border transition-[background-color,color,border-color] duration-200",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-tinta",
                elegida ? "border-negro bg-negro text-blanco" : "border-gris-300 bg-blanco hover:border-tinta",
                como === "fichas" && "hoja-sm flex min-h-11 items-center gap-2 px-4 py-2 text-[16px] leading-tight",
                como === "lista" && "hoja flex min-h-16 items-center gap-4 px-5 py-3.5",
                como === "tarjetas" && "hoja flex flex-col p-4 sm:p-5",
                como !== forma && "col-span-full",
              )}
            >
              <input
                ref={i === 0 ? ref : undefined}
                type={multiple ? "checkbox" : "radio"}
                name={id}
                value={o.valor}
                checked={elegida}
                onChange={() => cambiar(multiple ? alternar(opciones, valor, o.valor) : o.valor)}
                onClick={desmarcable && !multiple && elegida ? () => cambiar("") : undefined}
                className="sr-only"
              />
              {como === "fichas" ? (
                <>
                  <span className={cn("grid overflow-hidden transition-[width,margin] duration-200", elegida ? "w-4" : "-mr-2 w-0")} aria-hidden><Check size={16} strokeWidth={2.25} /></span>
                  {o.etiqueta}
                </>
              ) : (
                <>
                  {adorno?.(o, elegida)}
                  <span className={cn("min-w-0 flex-1", como === "tarjetas" && "mt-4 pr-1 sm:mt-6")}>
                    <span className={cn("block font-medium leading-snug", como === "tarjetas" ? "text-[16px]" : "text-[17px]")}>{sinCorte(o.etiqueta)}</span>
                    {o.detalle && <span className={cn("mt-1 block text-[14px] leading-snug sm:text-[15px]", elegida ? "text-gris-300" : "text-gris-600")}>{o.detalle}</span>}
                  </span>
                  <Marca visible={elegida} className={como === "tarjetas" ? "absolute right-3 top-3 sm:right-4 sm:top-4" : ""} />
                </>
              )}
            </label>
          );
        })}
      </div>
      <Aviso id={`${id}-error`}>{error}</Aviso>
    </fieldset>
  );
}

function Marca({ visible, className }: { visible: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn("hoja-sm grid size-6 flex-none place-items-center transition-all duration-300", visible ? "scale-100 bg-blanco text-negro opacity-100" : "scale-50 opacity-0", className)}>
      <Check size={15} strokeWidth={2.5} />
    </span>
  );
}
