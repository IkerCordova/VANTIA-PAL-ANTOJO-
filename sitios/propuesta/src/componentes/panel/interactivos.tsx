"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, CircleAlert, Copy, LoaderCircle, Trash2 } from "lucide-react";
import { agregarNota, cambiarEstado, eliminarNota, eliminarSolicitud, reenviarAviso, type Resultado } from "@/app/admin/acciones";
import { ESTADOS } from "@/lib/estados";
import { cn } from "@/lib/cn";
import { IndicadorEstado } from "./piezas";

// ───────────── Navegación ─────────────

export function Navegacion({ nuevas }: { nuevas: number }) {
  const ruta = usePathname();
  const enlaces = [
    { a: "/admin", texto: "Resumen", activo: ruta === "/admin" },
    { a: "/admin/solicitudes", texto: "Solicitudes", activo: ruta.startsWith("/admin/solicitudes"), n: nuevas },
    { a: "/admin/ajustes", texto: "Ajustes", activo: ruta === "/admin/ajustes" },
  ];
  return (
    <nav aria-label="Panel" className="sin-barra -mx-5 flex gap-1 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:gap-1 lg:px-0">
      {enlaces.map((e) => (
        <Link
          key={e.a} href={e.a} aria-current={e.activo ? "page" : undefined}
          className={cn("hoja-sm flex min-h-11 flex-none items-center justify-between gap-3 px-4 text-[16px] transition-colors", e.activo ? "bg-blanco font-medium text-negro" : "text-gris-300 hover:text-blanco")}
        >
          {e.texto}
          {!!e.n && <span className="cifras text-[14px]"><span className="sr-only">Nuevas: </span>{e.n}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Trae las solicitudes nuevas al regresar a la pestaña y cada minuto. */
export function Actualizar() {
  const router = useRouter();
  useEffect(() => {
    const refrescar = () => {
      // Si está escribiendo una nota no se le mueve la pantalla.
      if (document.visibilityState === "visible" && !document.activeElement?.matches("textarea,input,select") && !document.querySelector("dialog[open]")) router.refresh();
    };
    const reloj = setInterval(refrescar, 60_000);
    document.addEventListener("visibilitychange", refrescar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", refrescar);
    };
  }, [router]);
  return null;
}

// ───────────── Formularios ─────────────

const nada = () => () => {};
/** false en el HTML del servidor y true en cuanto React toma el control de la página. */
const useInteractivo = () => useSyncExternalStore(nada, () => true, () => false);

/**
 * Formulario del panel. A diferencia de <form action>, conserva lo escrito si la
 * acción falla y solo se limpia cuando se pide y todo salió bien.
 *
 * Con una conexión lenta se podía enviar antes de que cargara el JavaScript, y
 * el navegador dejaba la contraseña en la dirección. Por eso el botón espera y
 * el método es POST.
 */
export function FormularioAccion({ accion, children, boton, limpiar, className = "grid gap-7", claseBoton = "boton boton-negro" }: {
  accion: (previo: Resultado, datos: FormData) => Promise<Resultado>;
  children: React.ReactNode;
  boton: string;
  limpiar?: boolean;
  className?: string;
  claseBoton?: string;
}) {
  const [r, setR] = useState<Resultado>(null);
  const [ocupado, iniciar] = useTransition();
  const listo = useInteractivo();
  return (
    <form
      method="post"
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const formulario = e.currentTarget;
        const datos = new FormData(formulario);
        iniciar(async () => {
          const nuevo = await accion(null, datos);
          setR(nuevo);
          if (nuevo?.ok && limpiar) formulario.reset();
        });
      }}
    >
      {children}
      <Mensaje r={r} />
      <button type="submit" disabled={ocupado || !listo} className={cn("justify-self-start", claseBoton)}>
        {ocupado && <LoaderCircle size={18} className="girando" aria-hidden />}
        {boton}
      </button>
    </form>
  );
}

export function Mensaje({ r }: { r: Resultado }) {
  return (
    <div aria-live="polite">
      {r?.mensaje && (
        <p className={cn("flex items-start gap-2 text-[15px]", !r.ok && "text-alerta")}>
          {r.ok ? <Check size={17} strokeWidth={2.25} className="mt-[3px] flex-none" aria-hidden /> : <CircleAlert size={17} strokeWidth={2} className="mt-[3px] flex-none" aria-hidden />}
          {r.mensaje}
        </p>
      )}
    </div>
  );
}

// ───────────── Ficha ─────────────

export function Copiar({ texto, etiqueta, children, className = "boton boton-linea boton-chico" }: { texto: string; etiqueta?: string; children?: React.ReactNode; className?: string }) {
  const [estado, setEstado] = useState<"listo" | "copiado" | "fallo">("listo");
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setEstado("copiado");
    } catch {
      setEstado("fallo");
    }
    setTimeout(() => setEstado("listo"), 1800);
  };
  return (
    <button type="button" onClick={copiar} aria-label={etiqueta} className={className}>
      {estado === "copiado" ? <Check size={16} strokeWidth={2.25} aria-hidden /> : <Copy size={16} strokeWidth={1.75} aria-hidden />}
      <span aria-live="polite">{estado === "copiado" ? (children ? "Copiado" : <span className="sr-only">Copiado</span>) : estado === "fallo" ? "No se pudo copiar" : children}</span>
    </button>
  );
}

export function SelectorEstado({ id, estado }: { id: string; estado: string }) {
  const [valor, setValor] = useState(estado);
  const [previo, setPrevio] = useState(estado);
  const [error, setError] = useState<Resultado>(null);
  const [guardando, iniciar] = useTransition();
  // Si cambió en el servidor (otra pestaña, otra persona), manda lo del servidor.
  if (estado !== previo) {
    setPrevio(estado);
    setValor(estado);
  }
  return (
    <div>
      <label htmlFor="estado" className="text-[15px] text-gris-500">Estado</label>
      <div className="hoja relative mt-1.5 flex min-h-14 items-center gap-3 bg-negro px-5 text-blanco focus-within:outline-2 focus-within:outline-offset-3 focus-within:outline-tinta">
        <IndicadorEstado estado={valor} />
        <span className="flex-1 font-medium" aria-hidden>{ESTADOS.find((e) => e.valor === valor)?.etiqueta}</span>
        {guardando ? <LoaderCircle size={18} className="girando" aria-hidden /> : <ChevronDown size={18} strokeWidth={1.75} aria-hidden />}
        <select
          id="estado" value={valor} disabled={guardando}
          className="absolute inset-0 w-full text-[16px] text-tinta opacity-0"
          onChange={(e) => {
            const nuevo = e.target.value;
            const antes = valor;
            setValor(nuevo);
            setError(null);
            iniciar(async () => {
              const r = await cambiarEstado(id, nuevo);
              if (!r?.ok) {
                setValor(antes);
                setError(r);
              }
            });
          }}
        >
          {ESTADOS.map((e) => <option key={e.valor} value={e.valor}>{e.etiqueta}</option>)}
        </select>
      </div>
      <div className="mt-2 empty:hidden"><Mensaje r={error} /></div>
    </div>
  );
}

export function FormularioNota({ id }: { id: string }) {
  return (
    <FormularioAccion accion={agregarNota.bind(null, id)} boton="Guardar nota" limpiar className="grid gap-3" claseBoton="boton boton-negro boton-chico">
      <label className="sr-only" htmlFor="nota">Nueva nota interna</label>
      <textarea id="nota" name="contenido" className="campo" maxLength={4000} required placeholder="Escribe una nota interna. El prospecto no la ve." />
    </FormularioAccion>
  );
}

export function EliminarNota({ id, nota }: { id: string; nota: string }) {
  return (
    <Confirmar
      boton={<><Trash2 size={16} strokeWidth={1.75} aria-hidden /><span className="sr-only">Eliminar nota</span></>}
      clase="grid size-10 flex-none place-items-center text-gris-500 hover:text-alerta"
      titulo="¿Eliminar esta nota?" accion={() => eliminarNota(id, nota)}
    >
      No se puede recuperar después.
    </Confirmar>
  );
}

export function EliminarSolicitud({ id, folio, negocio }: { id: string; folio: string; negocio: string }) {
  return (
    <Confirmar
      boton={<><Trash2 size={17} strokeWidth={1.75} aria-hidden /> Eliminar solicitud</>}
      clase="inline-flex min-h-11 items-center gap-2 text-[15px] text-alerta underline-offset-4 hover:underline"
      titulo={`¿Eliminar la solicitud de ${negocio}?`} accion={() => eliminarSolicitud(id)}
    >
      Se borrarán sus datos, sus respuestas y las notas internas de {folio}. No se puede recuperar después.
    </Confirmar>
  );
}

function Confirmar({ boton, clase, titulo, children, accion }: { boton: React.ReactNode; clase: string; titulo: string; children: React.ReactNode; accion: () => Promise<Resultado> }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [r, setR] = useState<Resultado>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <>
      <button type="button" className={clase} onClick={() => { setR(null); dialogo.current?.showModal(); }}>{boton}</button>
      <dialog
        ref={dialogo} aria-label={titulo}
        onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}
        className="hoja-lg m-auto w-[min(460px,calc(100vw-32px))] bg-blanco p-0 text-tinta"
      >
        <div className="p-7 text-left sm:p-8">
          <h2 className="text-[23px]">{titulo}</h2>
          <p className="mt-3 text-gris-600">{children}</p>
          <div className="mt-3 empty:hidden"><Mensaje r={r} /></div>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" autoFocus className="boton boton-linea" onClick={() => dialogo.current?.close()}>Cancelar</button>
            <button
              type="button" disabled={ocupado} className="boton bg-alerta text-blanco"
              onClick={() => iniciar(async () => {
                const x = await accion();
                if (x && !x.ok) setR(x);
                else dialogo.current?.close();
              })}
            >
              {ocupado && <LoaderCircle size={18} className="girando" aria-hidden />} Eliminar
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function ReenviarAviso({ id }: { id: string }) {
  const [r, setR] = useState<Resultado>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="grid gap-1.5">
      <button type="button" disabled={ocupado} className="enlace inline-flex min-h-10 items-center gap-2 justify-self-start text-[15px]" onClick={() => iniciar(async () => setR(await reenviarAviso(id)))}>
        {ocupado && <LoaderCircle size={16} className="girando" aria-hidden />} Enviar aviso otra vez
      </button>
      <Mensaje r={r} />
    </div>
  );
}

export function ProbarAvisos({ accion }: { accion: () => Promise<Resultado> }) {
  const [r, setR] = useState<Resultado>(null);
  const [ocupado, iniciar] = useTransition();
  return (
    <div className="grid gap-3">
      <button type="button" disabled={ocupado} className="boton boton-linea justify-self-start" onClick={() => iniciar(async () => setR(await accion()))}>
        {ocupado && <LoaderCircle size={18} className="girando" aria-hidden />} Enviar correo de prueba
      </button>
      <Mensaje r={r} />
    </div>
  );
}
