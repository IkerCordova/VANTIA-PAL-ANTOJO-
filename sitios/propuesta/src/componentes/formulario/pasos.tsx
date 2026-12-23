"use client";

import { useEffect, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { AnimatePresence, m } from "framer-motion";
import { ArrowUpRight, Plus, X } from "lucide-react";
import {
  ESTILOS, FUNCIONALIDADES, HORARIOS, MATERIAL, NIVELES, OBJETIVOS, PLAZOS, PRESENCIA, PRESUPUESTOS, SITUACION, TIPOS,
} from "@/contenido/catalogos";
import { PREGUNTA_LIBRE, bloquesPara, maximoDe, preguntaVisible, type Pregunta, type RespuestasAdaptativas } from "@/contenido/adaptativas";
import { INVERSION, MARCA } from "@/contenido/marca";
import { NICHOS, detectarNicho } from "@/contenido/nichos";
import { FRECUENTES, PAISES, paisDe } from "@/contenido/paises";
import type { Respuestas } from "@/lib/esquema";
import { cn } from "@/lib/cn";
import { CampoSelector, CampoTexto, Opciones } from "./campos";
import { DibujoEstilo, ICONO_TIPO, MedidorNivel } from "./dibujos";
import { Revision } from "./Revision";

type Campo = keyof Respuestas;
export type Paso = {
  id: string;
  /** Índice de la etapa (0 a 4). */
  etapa: number;
  titulo: string | ((r: Respuestas) => string);
  ayuda?: React.ReactNode;
  /** Campos que se validan antes de avanzar. */
  campos: Campo[];
  Contenido: React.ComponentType;
};

const suNegocio = (r: Respuestas) => (r.negocio.trim() && r.negocio.trim().length <= 26 ? r.negocio.trim() : "tu negocio");

/** Conecta un grupo de opciones con el formulario. */
function Elegir({ nombre, ...props }: { nombre: Campo } & Omit<React.ComponentProps<typeof Opciones>, "valor" | "alCambiar" | "error" | "ref">) {
  const { control } = useFormContext<Respuestas>();
  return (
    <Controller
      name={nombre}
      control={control}
      render={({ field, fieldState }) => (
        <Opciones {...props} ref={field.ref} valor={field.value as string | string[]} alCambiar={field.onChange} error={fieldState.error?.message} />
      )}
    />
  );
}

const Paises = ({ conLada }: { conLada?: boolean }) => {
  const opcion = (p: (typeof PAISES)[number]) => <option key={p.codigo} value={p.codigo}>{conLada ? `${p.nombre} (+${p.lada})` : p.nombre}</option>;
  return (
    <>
      <optgroup label="Frecuentes">{FRECUENTES.map((c) => opcion(paisDe(c)!))}</optgroup>
      <optgroup label="Todos los países">{PAISES.filter((p) => !FRECUENTES.includes(p.codigo)).map(opcion)}</optgroup>
    </>
  );
};

const Aparece = ({ si, children }: { si: boolean; children: React.ReactNode }) => (
  <AnimatePresence initial={false}>
    {si && (
      <m.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.32, ease: [0.2, 0.75, 0.15, 1] }} className="overflow-clip">
        {children}
      </m.div>
    )}
  </AnimatePresence>
);

// ───────────────────────── Etapa 01 ─────────────────────────

function PasoNombre() {
  const { register, formState: { errors } } = useFormContext<Respuestas>();
  return <CampoTexto etiqueta="Nombre de tu negocio o proyecto" oculta grande placeholder="Escribe el nombre" autoComplete="organization" enterKeyHint="next" maximo={120} error={errors.negocio?.message} {...register("negocio")} />;
}

function PasoGiro() {
  const { register, setValue, getValues, control, formState: { errors } } = useFormContext<Respuestas>();
  const [giro, nicho] = useWatch({ control, name: ["giro", "nicho"] });
  /** La persona eligió la categoría a mano: escribir ya no la cambia. */
  const [manual, setManual] = useState(() => { const { giro: g, nicho: n } = getValues(); return !!n && detectarNicho(g) !== n; });
  // Cuando se reconoce el giro, la lista se reduce a esa categoría. Espera a que
  // termine de escribir para que la pantalla no salte con cada letra.
  const [compacta, setCompacta] = useState(() => !!getValues("nicho"));
  const [verTodas, setVerTodas] = useState(false);
  useEffect(() => {
    const reloj = setTimeout(() => setCompacta(!!nicho), 450);
    return () => clearTimeout(reloj);
  }, [giro, nicho]);

  const campo = register("giro", {
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!manual) setValue("nicho", detectarNicho(e.target.value) ?? "", { shouldValidate: !!errors.nicho });
    },
  });
  const reducida = compacta && !!nicho && !verTodas;
  const ayuda = reducida
    ? "La reconocimos por lo que escribiste. Con ella elegimos tus siguientes preguntas."
    : giro.trim() && !nicho ? "Elige la más cercana. Si ninguna encaja, usa «Otro giro» y cuéntanos." : "Se elige sola al escribir, o puedes tocar una.";

  return (
    <div className="grid gap-10">
      <CampoTexto etiqueta="A qué se dedica tu negocio" oculta grande placeholder="Barbería, consultorio dental…" enterKeyHint="next" maximo={160} error={errors.giro?.message} {...campo} />
      <div>
        <Controller
          name="nicho"
          control={control}
          render={({ field, fieldState }) => (
            <Opciones
              ref={field.ref}
              etiqueta="Categoría"
              ayuda={ayuda}
              opciones={reducida ? NICHOS.filter((n) => n.valor === nicho) : NICHOS}
              valor={field.value}
              error={fieldState.error?.message}
              alCambiar={(v: string) => {
                setManual(true);
                field.onChange(v);
                setVerTodas(false);
                const etiqueta = NICHOS.find((n) => n.valor === v)?.etiqueta;
                if (!getValues("giro").trim() && etiqueta && v !== "otro") setValue("giro", etiqueta, { shouldValidate: true });
              }}
            />
          )}
        />
        {reducida && <button type="button" onClick={() => setVerTodas(true)} className="enlace mt-3 min-h-11 text-[15px]">Cambiar categoría</button>}
      </div>
    </div>
  );
}

function PasoLugar() {
  const { register, setValue, getValues, formState: { errors } } = useFormContext<Respuestas>();
  return (
    <div className="grid gap-11">
      <div className="grid gap-7 sm:grid-cols-2 sm:gap-8">
        <CampoTexto etiqueta="Ciudad" placeholder="Tepic" autoComplete="address-level2" enterKeyHint="next" maximo={120} error={errors.ciudad?.message} {...register("ciudad")} />
        <CampoSelector
          etiqueta="País"
          autoComplete="country"
          error={errors.pais?.message}
          {...register("pais", {
            // El contacto arranca con el mismo país; después se puede cambiar.
            onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
              setValue("paisContacto", e.target.value);
              if (!getValues("whatsapp")) setValue("lada", e.target.value);
            },
          })}
        >
          <Paises />
        </CampoSelector>
      </div>
      <Elegir nombre="situacion" etiqueta="¿Tu negocio ya está funcionando?" opciones={SITUACION} forma="lista" />
    </div>
  );
}

function PasoDescripcion() {
  const { register, control, formState: { errors } } = useFormContext<Respuestas>();
  const presencia = useWatch({ control, name: "presencia" });
  const conEnlaces = presencia.some((p) => p !== "ninguna");
  return (
    <div className="grid gap-11">
      <CampoTexto largo etiqueta="Qué haces y qué productos o servicios ofreces" oculta placeholder="Con tus palabras: qué ofreces, a quién y qué te hace diferente" maximo={3000} error={errors.descripcion?.message} {...register("descripcion")} />
      <div>
        <Elegir nombre="presencia" etiqueta="¿Actualmente tienes presencia digital?" ayuda="Elige todas las que uses." opciones={PRESENCIA} />
        <Aparece si={conEnlaces}>
          <div className="pt-8">
            <CampoTexto etiqueta="Compártenos tus enlaces o usuarios" opcional placeholder="@tunegocio, tunegocio.com" autoCapitalize="none" autoCorrect="off" spellCheck={false} maximo={500} error={errors.enlaces?.message} {...register("enlaces")} />
          </div>
        </Aparece>
      </div>
    </div>
  );
}

// ───────────────────────── Etapa 02 ─────────────────────────

const PasoTipos = () => (
  <Elegir
    nombre="tipos" etiqueta="Tipo de página web" oculta opciones={TIPOS} forma="tarjetas" columnas="grid-cols-2 sm:grid-cols-4"
    adorno={(o) => {
      const Icono = ICONO_TIPO[o.valor]!;
      return <Icono size={26} strokeWidth={1.4} aria-hidden />;
    }}
  />
);

function PasoObjetivos() {
  const { register, control, formState: { errors } } = useFormContext<Respuestas>();
  const objetivos = useWatch({ control, name: "objetivos" });
  return (
    <div>
      <Elegir nombre="objetivos" etiqueta="Objetivos de la página" oculta opciones={OBJETIVOS} forma="lista" />
      <Aparece si={objetivos.includes("otro")}>
        <div className="pt-7">
          <CampoTexto etiqueta="¿Qué más te gustaría conseguir?" placeholder="Cuéntanos" maximo={300} error={errors.objetivoOtro?.message} {...register("objetivoOtro")} />
        </div>
      </Aparece>
    </div>
  );
}

function PasoFuncionalidades() {
  const { register, formState: { errors } } = useFormContext<Respuestas>();
  return (
    <div className="grid gap-11">
      <Elegir nombre="funcionalidades" etiqueta="Funcionalidades" oculta opciones={FUNCIONALIDADES} />
      <CampoTexto largo opcional etiqueta="Describe qué funcionalidades te gustaría tener" ayuda="Explica tu idea con libertad, aunque no sepas cómo se llama." placeholder="Me gustaría que mis clientes pudieran…" maximo={3000} error={errors.funcionalidadesTexto?.message} {...register("funcionalidadesTexto")} />
    </div>
  );
}

function PreguntaAdaptativa({ p }: { p: Pregunta }) {
  const { control } = useFormContext<Respuestas>();
  return (
    <Controller
      name="adaptativas"
      control={control}
      render={({ field }) => {
        const valor = field.value[p.id];
        const cambiar = (v: string | string[]) => field.onChange({ ...field.value, [p.id]: v });
        if (p.opciones) {
          return <Opciones etiqueta={p.texto} opciones={p.opciones} valor={valor ?? (p.tipo === "varias" ? [] : "")} alCambiar={cambiar} desmarcable />;
        }
        return <CampoTexto etiqueta={p.texto} largo={p.tipo === "parrafo"} placeholder={p.ejemplo} maximo={maximoDe(p)} value={(valor as string) ?? ""} onChange={(e) => cambiar(e.target.value)} />;
      }}
    />
  );
}

function PasoAdaptativo() {
  const { control } = useFormContext<Respuestas>();
  const [nicho, tipos, respuestas] = useWatch({ control, name: ["nicho", "tipos", "adaptativas"] }) as [string, string[], RespuestasAdaptativas];
  const bloques = bloquesPara(nicho, tipos);
  return (
    <div className="grid gap-11">
      {bloques.map((b) => (
        <section key={b.id} aria-label={b.titulo}>
          {bloques.length > 1 && <h3 className="mb-7 border-b border-tinta pb-3 text-[23px]">{b.titulo}</h3>}
          {b.preguntas.map((p, i) =>
            p.si ? (
              <Aparece key={p.id} si={preguntaVisible(p, respuestas)}><div className="pt-10"><PreguntaAdaptativa p={p} /></div></Aparece>
            ) : (
              <div key={p.id} className={i ? "pt-10" : ""}><PreguntaAdaptativa p={p} /></div>
            ),
          )}
        </section>
      ))}
      <PreguntaAdaptativa p={PREGUNTA_LIBRE} />
    </div>
  );
}

// ───────────────────────── Etapa 03 ─────────────────────────

function PasoReferencias() {
  const { control, setValue, clearErrors, setFocus, formState: { errors } } = useFormContext<Respuestas>();
  const ligas = useWatch({ control, name: "referencias" });
  const poner = (l: string[]) => setValue("referencias", l, { shouldDirty: true });
  return (
    <div className="grid gap-11">
      <div className="grid gap-4">
        {ligas.map((_, i) => (
          <div key={i} className="relative">
            <Controller
              name={`referencias.${i}`}
              control={control}
              render={({ field }) => (
                <CampoTexto
                  etiqueta={`Página de referencia ${i + 1}`} oculta placeholder={i ? "Otra página" : "apple.com"} type="url" inputMode="url"
                  autoCapitalize="none" autoCorrect="off" spellCheck={false} maximo={500} className={ligas.length > 1 ? "pr-12" : ""}
                  error={errors.referencias?.[i]?.message}
                  {...field}
                  onChange={(e) => {
                    if (errors.referencias?.[i]) clearErrors(`referencias.${i}`);
                    field.onChange(e);
                  }}
                />
              )}
            />
            {ligas.length > 1 && (
              <button type="button" aria-label={`Quitar la página ${i + 1}`} className="absolute right-0 top-1 grid size-11 place-items-center text-gris-500 hover:text-tinta" onClick={() => { clearErrors("referencias"); poner(ligas.filter((_, j) => j !== i)); }}>
                <X size={19} strokeWidth={1.75} />
              </button>
            )}
          </div>
        ))}
        {ligas.length < 8 && (
          <button type="button" className="boton boton-linea boton-chico mt-1 justify-self-start" onClick={() => { poner([...ligas, ""]); requestAnimationFrame(() => setFocus(`referencias.${ligas.length}`)); }}>
            <Plus size={17} strokeWidth={1.75} /> Agregar otra página
          </button>
        )}
      </div>
      <Elegir nombre="estilos" etiqueta="¿Qué estilo visual prefieres?" ayuda="Puedes elegir más de uno." opciones={ESTILOS} forma="tarjetas" adorno={(o, elegida) => <DibujoEstilo valor={o.valor} elegida={elegida} />} />
    </div>
  );
}

function PasoMaterial() {
  const { register, formState: { errors } } = useFormContext<Respuestas>();
  return (
    <div className="grid gap-11">
      <Elegir nombre="material" etiqueta="Material de tu marca" oculta opciones={MATERIAL} forma="lista" />
      <CampoTexto largo opcional etiqueta="¿Hay algo que definitivamente quieras incluir en el diseño?" placeholder="Un color, una frase, una sección, un detalle de tu marca…" maximo={3000} error={errors.imprescindible?.message} {...register("imprescindible")} />
    </div>
  );
}

// ───────────────────────── Etapa 04 ─────────────────────────

const PasoNivel = () => <Elegir nombre="nivel" etiqueta="Nivel de proyecto" oculta opciones={NIVELES} forma="lista" adorno={(o) => <MedidorNivel valor={o.valor} />} />;

const PasoPresupuesto = () => (
  <div className="grid gap-9">
    <Elegir nombre="presupuesto" etiqueta="Presupuesto estimado" oculta opciones={PRESUPUESTOS} forma="lista" />
    <div className="hoja bg-gris-100 px-5 py-5 sm:px-6">
      <p className="font-medium">{INVERSION.titulo}</p>
      <p className="mt-1.5 text-[15px] text-gris-600">{INVERSION.texto}</p>
    </div>
  </div>
);

const PasoPlazo = () => <Elegir nombre="plazo" etiqueta="Fecha deseada" oculta opciones={PLAZOS} forma="lista" />;

// ───────────────────────── Etapa 05 ─────────────────────────

function PasoContacto() {
  const { register, control, formState: { errors } } = useFormContext<Respuestas>();
  const lada = useWatch({ control, name: "lada" });
  return (
    <div className="grid gap-9">
      <div className="grid gap-8 sm:grid-cols-2">
        <CampoTexto etiqueta="Nombre completo" autoComplete="name" enterKeyHint="next" maximo={120} error={errors.nombre?.message} {...register("nombre")} />
        <CampoTexto etiqueta="Nombre del negocio" autoComplete="organization" enterKeyHint="next" maximo={120} error={errors.negocio?.message} {...register("negocio")} />
        <CampoTexto etiqueta="Correo electrónico" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maximo={200} error={errors.correo?.message} {...register("correo")} />
        <CampoTexto
          etiqueta="Número de WhatsApp" type="tel" inputMode="tel" autoComplete="tel-national" enterKeyHint="next" maximo={40} error={errors.whatsapp?.message}
          placeholder={lada === "MX" ? "10 dígitos" : "Número"}
          {...register("whatsapp")}
          antes={
            <span className="relative flex-none border-b border-gris-300 focus-within:border-b-2 focus-within:border-tinta">
              <span className="cifras flex items-center gap-1.5 py-2.5 text-[18px] leading-[1.4]" aria-hidden>+{paisDe(lada)?.lada}
                <svg viewBox="0 0 12 8" className="w-2.5" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M1 1.5 6 6.5 11 1.5" /></svg>
              </span>
              <select aria-label="Código de país del WhatsApp" className="absolute inset-0 w-full cursor-pointer text-[16px] opacity-0" {...register("lada", { deps: errors.whatsapp ? ["whatsapp"] : [] })}>
                <Paises conLada />
              </select>
            </span>
          }
        />
        <CampoSelector etiqueta="País" autoComplete="country" error={errors.paisContacto?.message} {...register("paisContacto")}><Paises /></CampoSelector>
      </div>
      <Elegir nombre="horario" etiqueta="¿En qué horario prefieres que te contactemos?" opciones={HORARIOS} />

      <Revision />

      <div>
        <label className="flex items-start gap-3.5 py-1">
          <input type="checkbox" aria-invalid={errors.consentimiento ? true : undefined} className="peer sr-only" {...register("consentimiento")} />
          <span aria-hidden className={cn("hoja-sm mt-0.5 grid size-7 flex-none place-items-center border text-transparent transition-colors peer-checked:border-negro peer-checked:bg-negro peer-checked:text-blanco peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-tinta", errors.consentimiento ? "border-alerta" : "border-gris-500")}>
            <svg viewBox="0 0 16 16" className="w-4" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="m3 8.5 3.3 3.3L13 5" /></svg>
          </span>
          <span className="text-[15px] leading-normal text-gris-600">
            Autorizo a {MARCA.nombre} a tratar mis datos personales y a contactarme por correo, llamada o WhatsApp para dar seguimiento a esta solicitud, conforme a su{" "}
            <a href="/privacidad" target="_blank" className="enlace inline-flex items-center gap-0.5 text-tinta">aviso de privacidad<ArrowUpRight size={14} aria-hidden /><span className="sr-only"> (se abre en otra pestaña)</span></a>.
          </span>
        </label>
        {errors.consentimiento && <p role="alert" className="pl-10 pt-1 text-[15px] text-alerta">{errors.consentimiento.message}</p>}
      </div>
    </div>
  );
}

// ───────────────────────── Orden ─────────────────────────

export const PASOS: Paso[] = [
  { id: "nombre", etapa: 0, titulo: "¿Cómo se llama tu negocio o proyecto?", campos: ["negocio"], Contenido: PasoNombre },
  { id: "giro", etapa: 0, titulo: (r) => `¿A qué se dedica ${suNegocio(r)}?`, campos: ["giro", "nicho"], Contenido: PasoGiro },
  { id: "lugar", etapa: 0, titulo: "¿En qué ciudad y país operas?", campos: ["ciudad", "pais", "situacion"], Contenido: PasoLugar },
  { id: "descripcion", etapa: 0, titulo: "Cuéntanos brevemente qué haces y qué productos o servicios ofreces", campos: ["descripcion", "presencia", "enlaces"], Contenido: PasoDescripcion },

  { id: "tipos", etapa: 1, titulo: "¿Qué tipo de página web estás buscando?", ayuda: "Elige todas las que necesites. Si tu idea no está aquí, podrás explicarla más adelante.", campos: ["tipos"], Contenido: PasoTipos },
  { id: "objetivos", etapa: 1, titulo: "¿Qué te gustaría conseguir con tu página web?", ayuda: "Elige todos los que quieras.", campos: ["objetivos", "objetivoOtro"], Contenido: PasoObjetivos },
  { id: "funcionalidades", etapa: 1, titulo: "¿Necesitas alguna de estas funcionalidades?", campos: ["funcionalidades", "funcionalidadesTexto"], Contenido: PasoFuncionalidades },
  {
    id: "detalles", etapa: 1,
    titulo: (r) => { const b = bloquesPara(r.nicho, r.tipos); return b.length === 1 ? b[0]!.titulo : "Entremos en detalle"; },
    ayuda: "Preguntas elegidas para tu proyecto. Contesta solo lo que aplique.",
    campos: ["adaptativas"], Contenido: PasoAdaptativo,
  },

  { id: "referencias", etapa: 2, titulo: "¿Hay alguna página web que te guste o quieras tomar como referencia?", ayuda: "Pega la liga. Si no tienes ninguna, continúa con el estilo.", campos: ["referencias", "estilos"], Contenido: PasoReferencias },
  { id: "material", etapa: 2, titulo: "¿Tienes logotipo, fotografías, videos o identidad visual de tu negocio?", campos: ["material", "imprescindible"], Contenido: PasoMaterial },

  { id: "nivel", etapa: 3, titulo: "¿Qué nivel de proyecto tienes en mente?", campos: ["nivel"], Contenido: PasoNivel },
  { id: "presupuesto", etapa: 3, titulo: "¿Tienes un presupuesto estimado para este proyecto?", ayuda: INVERSION.referencia, campos: ["presupuesto"], Contenido: PasoPresupuesto },
  { id: "plazo", etapa: 3, titulo: "¿Cuándo te gustaría tener tu proyecto terminado?", campos: ["plazo"], Contenido: PasoPlazo },

  {
    id: "contacto", etapa: 4, titulo: "¿A quién le enviamos la propuesta?",
    campos: ["nombre", "negocio", "correo", "whatsapp", "lada", "paisContacto", "horario", "consentimiento"], Contenido: PasoContacto,
  },
];

export const indiceDe = (id: string) => Math.max(0, PASOS.findIndex((p) => p.id === id));
