'use client';

import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform, useReducedMotion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIAS, EXTRAS, NOTA_GRAMAJES, SALSAS } from '@/content/menu';
import type { Categoria } from '@/content/tipos';
import {
  buscar,
  etiquetaPrecio,
  POR_ID,
  precio,
  precioMinimo,
  tieneVariosPrecios,
  type PlatilloEnCarta,
} from '@/lib/carta';
import { cn } from '@/lib/cn';
import { useExperiencia } from '../Experiencia';
import { Flama } from '../ui/base';
import { ImagenPlatillo } from '../ui/Plato';
import { Revelar, RotuloSeccion, Titular } from '../ui/Revelar';

const SECCIONES = [...CATEGORIAS.map((c) => ({ id: c.id, nombre: c.nombre })), { id: 'extras', nombre: 'Extras' }];
const ancla = (id: string) => `cat-${id}`;

/* ───────────── Fila de platillo ───────────── */

function Fila({
  p,
  onHover,
  conCategoria,
}: {
  p: PlatilloEnCarta;
  onHover: (id: string | null) => void;
  conCategoria?: boolean;
}) {
  const { abrirPlatillo } = useExperiencia();
  const min = precioMinimo(p);
  const varios = tieneVariosPrecios(p);
  const opciones = p.variantes?.opciones.length ?? p.elecciones?.[0]?.opciones.length ?? 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => abrirPlatillo(p.id)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(p.id)}
        onPointerLeave={() => onHover(null)}
        onFocus={() => onHover(null)}
        className="group relative grid w-full grid-cols-[1fr_auto] items-start gap-x-6 border-b border-tinta/[0.12] py-6 text-left md:py-7"
        data-cursor-texto="Ver"
        aria-label={`${p.nombre}${min !== undefined ? `, ${etiquetaPrecio(p)}` : ''}. Ver detalle`}
      >
        <span
          aria-hidden
          className="absolute -left-4 top-6 bottom-6 w-px origin-top scale-y-0 bg-brasa transition-transform duration-500 ease-[var(--ease-lujo)] group-hover:scale-y-100 md:-left-6"
        />
        <span className="min-w-0 transition-transform duration-500 ease-[var(--ease-lujo)] group-hover:translate-x-2">
          {conCategoria && <span className="rotulo mb-2 block text-brasa">{p.categoriaNombre}</span>}
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="display text-[clamp(27px,2.6vw,36px)] leading-[1] text-tinta">
              {p.nombre}
            </span>
            {p.destacado && (
              <span className="inline-flex" title="Lleva flama en la carta">
                <Flama className="h-4 w-4" />
                <span className="sr-only">Lleva flama en la carta</span>
              </span>
            )}
            {p.etiqueta && <span className="rotulo rounded-full bg-brasa/10 px-2.5 py-1 !text-[10px] text-brasa">{p.etiqueta}</span>}
          </span>
          {p.descripcion && <span className="mt-2.5 block max-w-[62ch] text-[15px] leading-relaxed text-tinta-2">{p.descripcion}</span>}
          {p.incluye && !p.descripcion && (
            <span className="mt-2.5 block max-w-[62ch] text-[15px] leading-relaxed text-tinta-2">{p.incluye.join(' · ')}</span>
          )}
          <span className="rotulo mt-3 flex flex-wrap gap-x-4 gap-y-1 text-tinta-2/75">
            {p.presentacion && <span>{p.presentacion}</span>}
            {opciones > 1 && <span>{opciones} opciones</span>}
            {p.salsas && <span>{SALSAS.length} salsas</span>}
          </span>
        </span>
        <span className="flex flex-col items-end gap-2 pt-1">
          {min !== undefined && (
            <span className="flex items-baseline gap-1.5 whitespace-nowrap">
              {varios && <span className="rotulo text-tinta-2/70">desde</span>}
              <span className="cifra text-[clamp(24px,2.2vw,30px)] leading-none text-tinta">{precio(min)}</span>
            </span>
          )}
          <span className="rotulo flex items-center gap-1.5 text-brasa opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
            Ver
            <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </span>
      </button>
    </li>
  );
}

/* ───────────── Bloque de categoría ───────────── */

function Encabezado({ i, nombre, nota, bajada, cuenta }: { i: number; nombre: string; nota?: string; bajada?: string; cuenta: string }) {
  return (
    <div className="lg:sticky lg:top-[calc(var(--nav-top)+96px)]">
      <span className="rotulo text-brasa">{String(i + 1).padStart(2, '0')}</span>
      <h3 className="display mt-3 text-[clamp(48px,5.4vw,84px)] text-tinta">{nombre}</h3>
      <p className="rotulo mt-4 text-tinta-2/75">{cuenta}</p>
      {bajada && <p className="mt-5 max-w-[30ch] text-[15px] leading-relaxed text-tinta-2">{bajada}</p>}
      {nota && (
        <p className="mt-5 max-w-[32ch] border-l border-brasa/40 pl-4 font-display text-[19px] italic leading-snug text-tinta-2">{nota}</p>
      )}
    </div>
  );
}

function BloqueCategoria({ c, i, onHover }: { c: Categoria; i: number; onHover: (id: string | null) => void }) {
  const platillos = c.platillos.map((p) => POR_ID.get(p.id)!);
  const grupos = useMemo(() => {
    const m = new Map<string, PlatilloEnCarta[]>();
    for (const p of platillos) {
      const g = p.grupo ?? '';
      m.set(g, [...(m.get(g) ?? []), p]);
    }
    return [...m.entries()];
  }, [platillos]);

  const esCombos = c.id === 'combos';

  return (
    <section id={ancla(c.id)} data-seccion={c.id} aria-labelledby={`${ancla(c.id)}-t`} className="scroll-mt-[72px] border-t border-tinta/15 py-[clamp(56px,7vw,104px)]">
      <span id={`${ancla(c.id)}-t`} className="sr-only">
        {c.nombre}
      </span>
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <Encabezado
            i={i}
            nombre={c.nombre}
            nota={c.nota}
            bajada={c.bajada}
            cuenta={`${c.platillos.length} ${c.platillos.length === 1 ? 'platillo' : esCombos ? 'combos' : 'platillos'}`}
          />
        </div>
        <div className="lg:col-span-8">
          {esCombos ? (
            <Combos platillos={platillos} />
          ) : (
            grupos.map(([g, ps]) => (
              <div key={g || 'todos'} className={g ? 'mb-10 last:mb-0' : undefined}>
                {g && <h4 className="rotulo mb-2 flex items-center gap-3 text-brasa">{g}<span className="h-px flex-1 bg-tinta/10" /></h4>}
                <ul className="border-t border-tinta/[0.12] [&>li:last-child>button]:border-b-0">
                  {ps.map((p) => (
                    <Fila key={p.id} p={p} onHover={onHover} />
                  ))}
                </ul>
              </div>
            ))
          )}
          {c.id === 'snacks' && <Salsas />}
        </div>
      </div>
    </section>
  );
}

function Combos({ platillos }: { platillos: PlatilloEnCarta[] }) {
  const { abrirPlatillo } = useExperiencia();
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {platillos.map((p, k) => (
        <Revelar key={p.id} como="li" retraso={k * 0.08}>
          <button
            type="button"
            onClick={() => abrirPlatillo(p.id)}
            data-cursor-texto="Ver"
            className="group relative flex h-full w-full flex-col overflow-hidden rounded-[22px] bg-tinta p-7 text-left text-papel transition-transform duration-700 ease-[var(--ease-lujo)] hover:-translate-y-1.5"
          >
            <span
              aria-hidden
              className="absolute inset-0 opacity-0 transition-opacity duration-700 group-hover:opacity-100"
              style={{ background: 'radial-gradient(90% 60% at 50% 100%, rgba(232,87,31,.28), transparent 70%)' }}
            />
            <span className="rotulo relative text-ambar">Combo</span>
            <span className="display relative mt-3 text-[44px] leading-none">{p.nombre.replace('Combo ', '')}</span>
            <ul className="relative mt-6 flex-1 space-y-2 text-[14px] text-sal-2">
              {p.incluye?.map((x) => (
                <li key={x} className="flex gap-3">
                  <span className="mt-[9px] h-[1.5px] w-3 shrink-0 bg-llama" />
                  {x}
                </li>
              ))}
            </ul>
            <span className="relative mt-8 flex items-end justify-between border-t border-sal/10 pt-5">
              <span className="cifra text-[40px] leading-none">{precio(p.precio!)}</span>
              <span className="rotulo text-sal-2 transition-colors group-hover:text-ambar">Ver</span>
            </span>
          </button>
        </Revelar>
      ))}
    </ul>
  );
}

function Salsas() {
  return (
    <div className="mt-12 rounded-[22px] border border-tinta/12 p-7 md:p-9">
      <p className="rotulo flex items-center gap-3 text-brasa">
        Salsas de la carta <span className="h-px flex-1 bg-tinta/10" />
        <span className="text-tinta-2/70">{SALSAS.length}</span>
      </p>
      <ul className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        {SALSAS.map((s, i) => (
          <li key={s} className="flex items-baseline gap-2">
            <span className="font-display text-[clamp(24px,2.4vw,32px)] italic text-tinta">{s}</span>
            {i < SALSAS.length - 1 && <span className="text-brasa/60">·</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BloqueExtras({ i }: { i: number }) {
  return (
    <section id={ancla('extras')} data-seccion="extras" aria-label="Extras" className="scroll-mt-[72px] border-t border-tinta/15 py-[clamp(56px,7vw,104px)]">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <Encabezado i={i} nombre="Extras" cuenta={`${EXTRAS.length} extras`} bajada="Para sumar a cualquier platillo." />
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
          {EXTRAS.map((e) => (
            <li key={e.nombre} className="flex items-baseline justify-between gap-4 border-b border-tinta/[0.12] py-4">
              <span>
                <span className="text-[17px] text-tinta">{e.nombre}</span>
                <span className="rotulo ml-3 text-tinta-2/70">{e.presentacion}</span>
              </span>
              <span className="cifra text-[22px] text-tinta">{precio(e.precio)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────── Navegación fija de categorías + búsqueda ───────────── */

function Navegacion({
  activa,
  consulta,
  setConsulta,
}: {
  activa: string;
  consulta: string;
  setConsulta: (q: string) => void;
}) {
  const { irA } = useExperiencia();
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    const cont = lista.current;
    const el = cont?.querySelector<HTMLElement>(`[data-id="${activa}"]`);
    if (!cont || !el) return;
    const destino = el.offsetLeft - cont.clientWidth / 2 + el.clientWidth / 2;
    cont.scrollTo({ left: destino, behavior: 'smooth' });
  }, [activa]);

  useEffect(() => {
    if (buscando) campo.current?.focus();
  }, [buscando]);

  return (
    <div className="sticky top-[var(--nav-top)] z-30 border-y border-tinta/10 bg-papel/[0.88] backdrop-blur-xl transition-[top] duration-700 ease-[var(--ease-lujo)]">
      <div className="contenedor flex h-[60px] items-center gap-3">
        <AnimatePresence mode="wait" initial={false}>
          {buscando ? (
            <motion.div
              key="buscar"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
              className="flex flex-1 items-center gap-3"
            >
              <Search className="h-4 w-4 shrink-0 text-tinta-2" aria-hidden />
              <label htmlFor="buscar-carta" className="sr-only">
                Buscar en la carta
              </label>
              <input
                id="buscar-carta"
                ref={campo}
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setConsulta('');
                    setBuscando(false);
                  }
                }}
                placeholder="Camarón, pulpo, boneless…"
                autoComplete="off"
                enterKeyHint="search"
                className="h-11 min-w-0 flex-1 bg-transparent font-display text-[22px] text-tinta outline-none placeholder:text-tinta-2/40 focus-visible:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setConsulta('');
                  setBuscando(false);
                }}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-tinta/15 text-tinta"
                aria-label="Cerrar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="nav"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35 }}
              className="flex min-w-0 flex-1 items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setBuscando(true)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-tinta/15 text-tinta transition-colors hover:border-tinta/50"
                aria-label="Buscar en la carta"
              >
                <Search className="h-4 w-4" />
              </button>
              <div
                ref={lista}
                className="sin-barra relative flex min-w-0 flex-1 gap-1 overflow-x-auto [mask-image:linear-gradient(90deg,#000_88%,transparent)]"
                role="list"
                aria-label="Secciones de la carta"
              >
                {SECCIONES.map((s) => {
                  const on = s.id === activa;
                  return (
                    <div role="listitem" key={s.id} className="shrink-0">
                      <a
                        href={`#${ancla(s.id)}`}
                        data-id={s.id}
                        onClick={(e) => {
                          e.preventDefault();
                          irA(`#${ancla(s.id)}`);
                        }}
                        aria-current={on ? 'true' : undefined}
                        className={cn(
                          'relative block whitespace-nowrap px-3.5 py-2.5 text-[13.5px] tracking-[0.01em] transition-colors duration-300',
                          on ? 'text-tinta' : 'text-tinta-2/70 hover:text-tinta',
                        )}
                      >
                        {s.nombre}
                        {on && (
                          <motion.span
                            layoutId="nav-activa"
                            className="absolute inset-x-3 bottom-0.5 h-[1.5px] bg-brasa"
                            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                          />
                        )}
                      </a>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ───────────── Vista previa que sigue al cursor (escritorio) ───────────── */

function VistaPrevia({ id }: { id: string | null }) {
  const reducido = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 22, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 160, damping: 22, mass: 0.6 });
  const [fino, setFino] = useState(false);

  useEffect(() => {
    setFino(window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1024px)').matches);
    const mover = (e: PointerEvent) => {
      const w = 260;
      x.set(Math.min(e.clientX + 36, window.innerWidth - w - 24));
      y.set(Math.max(24, Math.min(e.clientY - w / 2, window.innerHeight - w - 24)));
    };
    window.addEventListener('pointermove', mover, { passive: true });
    return () => window.removeEventListener('pointermove', mover);
  }, [x, y]);

  const p = id ? POR_ID.get(id) : null;
  if (!fino || reducido) return null;
  return (
    <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-40 h-[260px] w-[260px]" style={{ x: sx, y: sy }}>
      <AnimatePresence>
        {p && (
          <motion.div
            key={p.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.7, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.85, rotate: 15 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="h-full w-full overflow-hidden rounded-full shadow-[0_30px_60px_-20px_rgba(22,18,14,.45)]">
              <ImagenPlatillo platillo={p} claro animado={false} sizes="260px" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ───────────── Sección completa ───────────── */

export function Carta() {
  const [activa, setActiva] = useState(SECCIONES[0].id);
  const [consulta, setConsulta] = useState('');
  const [hover, setHover] = useState<string | null>(null);
  const resultados = useMemo(() => buscar(consulta), [consulta]);
  const telon = useRef<HTMLDivElement>(null);
  const reducido = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: telon, offset: ['start end', 'start 0.15'] });
  const recorte = useTransform(scrollYProgress, [0, 1], [5, 0]);
  const radio = useTransform(scrollYProgress, [0, 1], [48, 0]);
  const clipPath = useTransform([recorte, radio], ([r, k]) => `inset(0 ${r}% 0 ${r}% round ${k}px ${k}px 0 0)`);

  // Sección activa según lo que está a media pantalla.
  useEffect(() => {
    const secciones = document.querySelectorAll<HTMLElement>('[data-seccion]');
    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActiva((e.target as HTMLElement).dataset.seccion!);
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    secciones.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [consulta]);

  const buscandoAlgo = consulta.trim().length > 0;

  return (
    <>
    <motion.div ref={telon} style={{ clipPath: reducido ? undefined : clipPath }} className="relative z-10 bg-papel text-tinta">
      <section id="carta" aria-labelledby="carta-titulo" className="relative">
        <div className="contenedor pb-[clamp(48px,6vw,88px)] pt-[clamp(96px,12vw,176px)]">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <RotuloSeccion numero="03" texto="La carta" claro />
              <Titular texto="Toda la *carta*." className="mt-6 text-[clamp(64px,11vw,184px)] text-tinta" como="h2" />
              <span id="carta-titulo" className="sr-only">
                La carta completa
              </span>
            </div>
            <Revelar retraso={0.2} className="flex flex-col gap-6 lg:col-span-5 lg:pb-5">
              <p className="max-w-[42ch] text-[17px] leading-relaxed text-tinta-2">
                {CATEGORIAS.length} secciones, de las entradas a los combos, con su gramaje y su precio. Toca cualquier platillo para ver ingredientes y opciones.
              </p>
              <p className="rotulo flex items-center gap-3 text-tinta-2">
                <Flama className="h-4 w-4" /> Lleva flama en la carta impresa
              </p>
            </Revelar>
          </div>
        </div>

        <Navegacion activa={activa} consulta={consulta} setConsulta={setConsulta} />

        <div className="contenedor">
          {buscandoAlgo ? (
            <div className="min-h-[60vh] py-14" aria-live="polite">
              <p className="rotulo text-tinta-2">
                {resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'} para “{consulta.trim()}”
              </p>
              {resultados.length > 0 ? (
                <ul className="mt-6 border-t border-tinta/[0.12] lg:w-2/3">
                  {resultados.map((p) => (
                    <Fila key={p.id} p={p} onHover={setHover} conCategoria />
                  ))}
                </ul>
              ) : (
                <div className="mt-10">
                  <p className="display text-[44px] text-tinta">No está en la carta.</p>
                  <p className="mt-4 text-tinta-2">Prueba con:</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {['Camarón', 'Pulpo', 'Aguachile', 'Rib eye', 'Boneless', 'Pizza'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setConsulta(s)}
                        className="rounded-full border border-tinta/20 px-4 py-2 text-[14px] text-tinta transition-colors hover:border-tinta"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {CATEGORIAS.map((c, i) => (
                <BloqueCategoria key={c.id} c={c} i={i} onHover={setHover} />
              ))}
              <BloqueExtras i={CATEGORIAS.length} />
            </>
          )}

          <div className="flex flex-col gap-3 border-t border-tinta/15 py-10 text-[13px] text-tinta-2 md:flex-row md:justify-between">
            <p>*{NOTA_GRAMAJES}</p>
            <p>Precios en pesos mexicanos · {CATEGORIAS.length + 1} secciones</p>
          </div>
        </div>
      </section>
    </motion.div>
    <VistaPrevia id={hover} />
    </>
  );
}
