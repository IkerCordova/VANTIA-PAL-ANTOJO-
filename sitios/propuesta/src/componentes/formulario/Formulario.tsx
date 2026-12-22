"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FormProvider, useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, LoaderCircle, MessageCircle, RotateCw } from "lucide-react";
import { ETAPAS, TOTAL_ETAPAS, dosDigitos } from "@/contenido/etapas";
import { MARCA } from "@/contenido/marca";
import { TIPOS, etiquetaDe } from "@/contenido/catalogos";
import { borrarBorrador, guardarBorrador } from "@/lib/borrador";
import { cn } from "@/lib/cn";
import { esquemaRespuestas, type Respuestas } from "@/lib/esquema";
import { construirResumen, resumenEnTexto } from "@/lib/resumen";
import { enlaceWhatsApp } from "@/lib/telefono";
import { Firma, Logo } from "@/componentes/marca/Logo";
import { useCortina } from "./Cortina";
import { Navegacion } from "./navegacion";
import { PASOS, indiceDe } from "./pasos";

export type Enviada = { folio: string; tiempoRespuesta: string; nombre: string };

/** Marca que se guarda en el historial del navegador para que "atrás" regrese un paso. */
type Marca = { vantiaPaso?: string; vantiaDesde?: string };

export default function Formulario({
  iniciales,
  pasoInicial,
  alSalir,
  alEnviar,
}: {
  iniciales: Respuestas;
  pasoInicial: string;
  alSalir: () => void;
  alEnviar: (e: Enviada) => void;
}) {
  const form = useForm<Respuestas>({
    defaultValues: iniciales,
    // La salida del esquema solo difiere en tipos más estrictos; el servidor vuelve a validar.
    resolver: zodResolver(esquemaRespuestas) as unknown as Resolver<Respuestas>,
    mode: "onTouched",
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const cruzar = useCortina();
  const reducido = useReducedMotion();

  const [i, setI] = useState(() => indiceDe(pasoInicial));
  const [sentido, setSentido] = useState(1);
  const [guardado, setGuardado] = useState(false);
  const [envio, setEnvio] = useState<{ fase: "listo" | "enviando" } | { fase: "error"; mensaje: string }>({ fase: "listo" });
  /** Paso al que se vuelve después de corregir algo desde la revisión. */
  const [regreso, setRegreso] = useState<string | null>(null);

  const actual = useRef(i);
  const titulo = useRef<HTMLHeadingElement>(null);
  const trampa = useRef<HTMLInputElement>(null);
  const enviando = useRef(false);
  /** Hay una cortina cerrándose: un segundo toque en "Siguiente" no debe avanzar dos veces. */
  const cruzando = useRef(false);

  const paso = PASOS[i]!;
  const etapa = ETAPAS[paso.etapa]!;
  const respuestas = useWatch({ control: form.control }) as Respuestas;

  // ───── Guardado automático ─────
  useEffect(() => {
    let reloj: number | undefined;
    const ya = () => {
      window.clearTimeout(reloj);
      if (!enviando.current) guardarBorrador(form.getValues(), PASOS[actual.current]!.id, PASOS[actual.current]!.etapa);
    };
    const quitar = form.subscribe({
      formState: { values: true },
      callback: () => {
        window.clearTimeout(reloj);
        reloj = window.setTimeout(() => {
          ya();
          setGuardado(true);
          reloj = window.setTimeout(() => setGuardado(false), 1800);
        }, 400);
      },
    });
    window.addEventListener("pagehide", ya);
    return () => {
      window.removeEventListener("pagehide", ya);
      quitar();
      window.clearTimeout(reloj);
    };
  }, [form]);

  // ───── Navegación ─────
  const mostrar = useCallback(
    (destino: number, conCortina = true) => {
      const origen = actual.current;
      if (destino === origen) return;
      const cambiar = () => {
        cruzando.current = false;
        actual.current = destino;
        setSentido(destino > origen ? 1 : -1);
        setI(destino);
        setEnvio((e) => (e.fase === "error" ? { fase: "listo" } : e));
        guardarBorrador(form.getValues(), PASOS[destino]!.id, PASOS[destino]!.etapa);
        window.scrollTo({ top: 0, behavior: "instant" });
        // Lleva el foco a la pregunta nueva para lectores de pantalla y teclado.
        requestAnimationFrame(() => requestAnimationFrame(() => titulo.current?.focus({ preventScroll: true })));
      };
      const nueva = PASOS[destino]!.etapa;
      if (conCortina && nueva > PASOS[origen]!.etapa) {
        cruzando.current = true;
        void cruzar({ numero: dosDigitos(nueva + 1), titulo: ETAPAS[nueva]!.titulo }, cambiar);
      } else cambiar();
    },
    [cruzar, form],
  );

  const irA = useCallback(
    (destino: number, conCortina = true) => {
      const marca: Marca = { vantiaPaso: PASOS[destino]!.id, vantiaDesde: PASOS[actual.current]!.id };
      window.history.pushState(marca, "");
      mostrar(destino, conCortina);
    },
    [mostrar],
  );

  useEffect(() => {
    const alVolver = (e: PopStateEvent) => {
      const destino = (e.state as Marca | null)?.vantiaPaso;
      if (destino) mostrar(indiceDe(destino), false);
      else alSalir();
    };
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, [mostrar, alSalir]);

  const enfocarError = () =>
    requestAnimationFrame(() => {
      const campo = document.querySelector<HTMLElement>("[data-paso] [aria-invalid='true']");
      campo?.scrollIntoView({ block: "center", behavior: reducido ? "auto" : "smooth" });
      const destino = campo?.matches("input,select,textarea") ? campo : campo?.querySelector<HTMLElement>("input,select,textarea");
      destino?.focus({ preventScroll: true });
    });

  const siguiente = async () => {
    if (cruzando.current) return;
    if (!(await form.trigger(paso.campos))) return enfocarError();
    if (cruzando.current) return;
    if (regreso) {
      const destino = indiceDe(regreso);
      setRegreso(null);
      return irA(destino, false);
    }
    if (i < PASOS.length - 1) irA(i + 1);
  };

  const anterior = () => {
    if (cruzando.current) return;
    setRegreso(null);
    if (i === 0) return alSalir();
    const destino = PASOS[i - 1]!.id;
    // Si se llegó desde ese paso, es lo mismo que el botón "atrás" del teléfono.
    if ((window.history.state as Marca | null)?.vantiaDesde === destino) return window.history.back();
    window.history.replaceState({ vantiaPaso: destino } satisfies Marca, "");
    mostrar(i - 1);
  };

  const irAEtapa = useCallback(
    (n: number, id?: string) => {
      setRegreso("contacto");
      irA(id ? indiceDe(id) : PASOS.findIndex((p) => p.etapa === n), false);
    },
    [irA],
  );
  const navegacion = useMemo(() => ({ irAEtapa }), [irAEtapa]);

  // ───── Envío ─────
  const irAlPrimerError = (errores: FieldErrors<Respuestas>) => {
    const conError = PASOS.findIndex((p) => p.campos.some((c) => errores[c]));
    if (conError >= 0 && conError !== actual.current) {
      setRegreso("contacto");
      irA(conError, false);
      requestAnimationFrame(enfocarError);
    } else enfocarError();
  };

  const enviar = async (datos: Respuestas) => {
    if (enviando.current) return;
    enviando.current = true;
    setEnvio({ fase: "enviando" });
    const fallo = (mensaje: string) => {
      enviando.current = false;
      setEnvio({ fase: "error", mensaje });
    };
    try {
      const res = await fetch("/api/solicitudes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ respuestas: datos, trampa: trampa.current?.value ?? "" }),
        signal: AbortSignal.timeout(25_000),
      });
      const cuerpo = (await res.json().catch(() => null)) as
        | { folio?: string; tiempoRespuesta?: string; mensaje?: string; campos?: Record<string, string> }
        | null;
      if (res.ok && cuerpo?.folio) {
        borrarBorrador();
        alEnviar({ folio: cuerpo.folio, tiempoRespuesta: cuerpo.tiempoRespuesta ?? "", nombre: datos.nombre });
        return;
      }
      fallo(cuerpo?.mensaje ?? "No pudimos guardar tu solicitud. Tus respuestas siguen aquí; intenta de nuevo en un momento.");
      const campos = Object.entries(cuerpo?.campos ?? {});
      if (campos.length) {
        for (const [campo, message] of campos) form.setError(campo as keyof Respuestas, { message });
        irAlPrimerError(Object.fromEntries(campos.map(([c]) => [c.split(".")[0], { type: "servidor" }])) as FieldErrors<Respuestas>);
      }
    } catch {
      fallo("No pudimos conectarnos. Revisa tu internet e intenta de nuevo; tus respuestas siguen aquí.");
    }
  };

  const ultimo = i === PASOS.length - 1;
  const tituloPaso = typeof paso.titulo === "function" ? paso.titulo(respuestas) : paso.titulo;

  return (
    <FormProvider {...form}>
      <Navegacion.Provider value={navegacion}>
        <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(340px,33%)_1fr]">
          <Lateral etapa={paso.etapa} indice={i} respuestas={respuestas} />

          <main className="min-w-0">
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (ultimo) void form.handleSubmit(enviar, irAlPrimerError)();
              else void siguiente();
            }}
            className="flex min-h-dvh min-w-0 flex-col"
          >
            <Encabezado etapa={paso.etapa} indice={i} guardado={guardado} />

            <div className="flex flex-1 flex-col overflow-x-clip px-5 pb-10 pt-9 sm:px-10 lg:justify-center lg:px-[clamp(48px,7vw,120px)] lg:py-16">
              <div className="mx-auto w-full max-w-[720px]" data-paso={paso.id}>
                <AnimatePresence mode="wait" initial={false} custom={sentido}>
                  <m.div
                    key={paso.id}
                    custom={sentido}
                    variants={{
                      entra: (s: number) => ({ opacity: 0, x: reducido ? 0 : 36 * s }),
                      esta: { opacity: 1, x: 0, transition: { duration: 0.42, ease: [0.2, 0.75, 0.15, 1] } },
                      sale: (s: number) => ({ opacity: 0, x: reducido ? 0 : -24 * s, transition: { duration: 0.16, ease: "easeIn" } }),
                    }}
                    initial="entra"
                    animate="esta"
                    exit="sale"
                  >
                    <h1 ref={titulo} tabIndex={-1} className="max-w-[20ch] text-[clamp(1.75rem,7.4vw,2.9rem)] outline-none">{tituloPaso}</h1>
                    {paso.ayuda && <p className="mt-4 max-w-[52ch] text-[16.5px] text-gris-600">{paso.ayuda}</p>}
                    <div className="mt-9 lg:mt-11"><paso.Contenido /></div>
                  </m.div>
                </AnimatePresence>

                {/* Trampa para bots: ninguna persona la ve ni llega a ella con el teclado. */}
                <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                  <label>No llenar<input ref={trampa} type="text" name="vantia_confirmar" tabIndex={-1} autoComplete="off" /></label>
                </div>

                {envio.fase === "error" && (
                  <div role="alert" className="hoja mt-9 border border-alerta px-5 py-5">
                    <p className="font-medium text-alerta">Tu solicitud todavía no se envía</p>
                    <p className="mt-1 text-[15px] text-gris-600">{envio.mensaje}</p>
                    <a
                      className="enlace mt-3 inline-flex min-h-11 items-center gap-2 text-[15px] font-medium"
                      target="_blank" rel="noopener"
                      href={enlaceWhatsApp(MARCA.whatsapp, `Hola, quiero solicitar una propuesta web.\n\n${resumenEnTexto(construirResumen(respuestas))}`.slice(0, 3500))}
                    >
                      <MessageCircle size={17} strokeWidth={1.75} aria-hidden /> Enviar mis respuestas por WhatsApp
                    </a>
                  </div>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 z-20 border-t border-gris-200 bg-blanco/95 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur-sm sm:px-10 lg:px-[clamp(48px,7vw,120px)]">
              <div className="mx-auto flex max-w-[720px] items-center gap-3">
                <button type="button" onClick={anterior} disabled={envio.fase === "enviando"} className="boton boton-linea flex-none px-4 sm:px-6">
                  <ArrowLeft size={19} strokeWidth={1.75} aria-hidden />
                  <span className="max-sm:sr-only">Anterior</span>
                </button>
                <button type="submit" disabled={envio.fase === "enviando"} className="boton boton-negro min-w-0 flex-1 sm:ml-auto sm:flex-none sm:px-9">
                  {envio.fase === "enviando" ? (
                    <><LoaderCircle size={19} className="girando" aria-hidden /> Enviando…</>
                  ) : ultimo ? (
                    envio.fase === "error" ? <><RotateCw size={18} strokeWidth={1.75} aria-hidden /> Intentar de nuevo</> : <>Enviar solicitud <ArrowRight size={19} strokeWidth={1.75} aria-hidden /></>
                  ) : regreso ? (
                    "Guardar y volver al envío"
                  ) : (
                    <>Siguiente <ArrowRight size={19} strokeWidth={1.75} aria-hidden /></>
                  )}
                </button>
              </div>
            </div>
          </form>
          </main>
        </div>
        <p className="sr-only" aria-live="polite">{`Etapa ${paso.etapa + 1} de ${TOTAL_ETAPAS}: ${etapa.titulo}.`}</p>
      </Navegacion.Provider>
    </FormProvider>
  );
}

// ───────────────────────── Progreso ─────────────────────────

/** Un trazo inclinado por etapa, que se llena conforme avanzan sus preguntas. */
function Progreso({ indice, className }: { indice: number; className?: string }) {
  const etapa = PASOS[indice]!.etapa;
  return (
    <div
      role="progressbar" aria-label="Avance del formulario" aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round((indice / PASOS.length) * 100)}
      className={cn("flex gap-1.5", className)}
    >
      {ETAPAS.map((e, n) => {
        const suyos = PASOS.filter((p) => p.etapa === n).length;
        const primero = PASOS.findIndex((p) => p.etapa === n);
        const parte = n < etapa ? 1 : n > etapa ? 0 : (indice - primero + 1) / (suyos + (n === TOTAL_ETAPAS - 1 ? 1 : 0));
        return (
          <span key={e.id} className="sesgo h-2 flex-1 overflow-hidden bg-blanco/25">
            <span className="block h-full origin-left bg-blanco transition-transform duration-700 ease-vantia" style={{ transform: `scaleX(${parte})` }} />
          </span>
        );
      })}
    </div>
  );
}

function Encabezado({ etapa, indice, guardado }: { etapa: number; indice: number; guardado: boolean }) {
  return (
    <header className="sticky top-0 z-20 bg-negro px-5 pb-4 pt-[max(14px,env(safe-area-inset-top))] text-blanco sm:px-10 lg:hidden">
      <div className="flex items-center justify-between gap-4">
        <span className="flex min-w-0 items-center gap-3.5">
          <Logo className="h-[17px] w-auto flex-none" titulo="VANTIA" />
          <span className="truncate text-[15px]"><span className="cifras font-titulo mr-2 font-medium">{dosDigitos(etapa + 1)}</span>{ETAPAS[etapa]!.titulo}</span>
        </span>
        <span className="cifras flex-none text-[14px] text-gris-300">{guardado ? "Guardado" : `${etapa + 1} de ${TOTAL_ETAPAS}`}</span>
      </div>
      <Progreso indice={indice} className="mt-3.5" />
    </header>
  );
}

/** Panel negro de escritorio: dónde vas y cómo se va formando tu proyecto. */
function Lateral({ etapa, indice, respuestas: r }: { etapa: number; indice: number; respuestas: Respuestas }) {
  const ficha = [
    ["Negocio", r.negocio],
    ["Giro", r.giro],
    ["Ubicación", r.ciudad],
    ["Página", r.tipos.map((t) => etiquetaDe(TIPOS, t)).join(", ")],
  ].filter(([, v]) => v?.trim()) as [string, string][];
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-hidden bg-negro px-10 py-9 text-blanco lg:flex xl:px-12">
      <Firma />
      <div className="my-auto py-8">
        <div className="relative h-[clamp(120px,20vh,190px)] overflow-hidden" aria-hidden>
          <AnimatePresence initial={false}>
            <m.span key={etapa} initial={{ y: "100%" }} animate={{ y: "0%" }} exit={{ y: "-100%" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.18, 1] }} className="font-titulo cifras absolute inset-0 flex items-center text-[clamp(120px,20vh,190px)] font-semibold leading-none tracking-[-0.06em]">
              {dosDigitos(etapa + 1)}
            </m.span>
          </AnimatePresence>
        </div>
        <Progreso indice={indice} className="mt-8" />
        <ol className="mt-7 grid gap-2.5 text-[16px]">
          {ETAPAS.map((e, n) => (
            <li key={e.id} aria-current={n === etapa ? "step" : undefined} className={cn("transition-colors duration-500", n === etapa ? "font-medium" : n < etapa ? "text-gris-300" : "text-gris-400")}>
              {e.titulo}
            </li>
          ))}
        </ol>
      </div>
      <div className="min-h-[188px] border-t border-blanco/25 pt-5 text-[15px]">
        {ficha.length ? (
          <dl className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            {ficha.map(([k, v]) => (
              <m.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }} className="flex gap-4">
                <dt className="w-20 flex-none text-gris-400">{k}</dt>
                <dd className="min-w-0 truncate">{v}</dd>
              </m.div>
            ))}
          </dl>
        ) : (
          <p className="max-w-[30ch] text-gris-300">Aquí irá tomando forma tu proyecto.</p>
        )}
        <p className="mt-3 text-[14px] text-gris-400">Tus respuestas se guardan en este dispositivo.</p>
      </div>
    </aside>
  );
}
