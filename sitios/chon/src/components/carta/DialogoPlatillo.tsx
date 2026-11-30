'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Link2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SALSAS, NOTA_GRAMAJES } from '@/content/menu';
import { RESTAURANTE } from '@/content/restaurante';
import { PLATILLOS, POR_ID, precio, precioMinimo, tieneVariosPrecios, type PlatilloEnCarta } from '@/lib/carta';
import { enlaceWhatsApp, whatsappPedidos } from '@/lib/enlaces';
import { fotoDe } from '@/lib/fotos';
import { cn } from '@/lib/cn';
import { useExperiencia } from '../Experiencia';
import { Boton, Flama, Flecha } from '../ui/base';
import { ImagenPlatillo } from '../ui/Plato';

const EASE = [0.22, 1, 0.36, 1] as const;

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-sal/10 pt-6">
      <h3 className="rotulo text-ceniza">{titulo}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Fichas({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((x) => (
        <li key={x} className="rounded-full border border-sal/15 px-3.5 py-1.5 text-[14px] text-sal-2">
          {x}
        </li>
      ))}
    </ul>
  );
}

function Contenido({ p }: { p: PlatilloEnCarta }) {
  const { cerrarPlatillo, irA, prellenarReserva } = useExperiencia();
  const [copiado, setCopiado] = useState(false);
  const min = precioMinimo(p);
  const varios = tieneVariosPrecios(p);
  const wa = whatsappPedidos();
  const reservas = RESTAURANTE.reservaciones.habilitadas !== false;
  const conGramos = /\d\s?(g|kg)\b/.test(p.presentacion ?? '') || !!p.variantes?.opciones.some((o) => /kg/.test(o.nombre));

  const compartir = async () => {
    const url = window.location.href;
    const datos = { title: `${p.nombre} · ${RESTAURANTE.nombre}`, text: p.descripcion ?? p.nombre, url };
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share(datos);
      else {
        await navigator.clipboard.writeText(url);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2200);
      }
    } catch {
      /* el usuario canceló */
    }
  };

  const reservar = () => {
    prellenarReserva({ nota: `Me interesa: ${p.nombre}` });
    cerrarPlatillo();
    setTimeout(() => irA('#reservar'), 120);
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="rotulo flex flex-wrap items-center gap-x-3 gap-y-1 text-llama">
          {p.categoriaNombre}
          {p.grupo && <span className="text-ceniza">· {p.grupo}</span>}
        </p>
        <Dialog.Title className="display mt-4 text-[clamp(44px,5.2vw,80px)] text-sal">{p.nombre}</Dialog.Title>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {p.destacado && (
            <span className="inline-flex items-center gap-2 rounded-full border border-llama/30 bg-llama/10 px-3 py-1.5">
              <Flama />
              <span className="rotulo !text-[10px] text-ambar">Lleva flama en la carta</span>
            </span>
          )}
          {p.etiqueta && <span className="rotulo rounded-full bg-brasa/15 px-3 py-1.5 !text-[10px] text-ambar">{p.etiqueta}</span>}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        {min !== undefined && (
          <p className="flex items-baseline gap-2">
            {varios && <span className="rotulo text-ceniza">desde</span>}
            <span className="cifra text-[56px] leading-none text-sal">{precio(min)}</span>
          </p>
        )}
        {p.presentacion && <p className="rotulo pb-2 text-sal-2">{p.presentacion}</p>}
      </div>

      {p.descripcion && (
        <Dialog.Description className="max-w-[52ch] text-[18px] leading-relaxed text-sal-2">{p.descripcion}</Dialog.Description>
      )}
      {!p.descripcion && <Dialog.Description className="sr-only">{p.nombre}</Dialog.Description>}

      {p.variantes && (
        <Bloque titulo={p.variantes.titulo}>
          <ul>
            {p.variantes.opciones.map((o) => (
              <li key={`${o.nombre}-${o.detalle ?? ''}`} className="flex items-baseline justify-between gap-4 border-b border-sal/[0.07] py-3 last:border-0">
                <span className="text-[17px] text-sal">
                  {o.nombre}
                  {o.detalle && <span className="ml-2 text-sal-2">· {o.detalle}</span>}
                </span>
                <span className="cifra text-[26px] text-sal">{precio(o.precio)}</span>
              </li>
            ))}
          </ul>
        </Bloque>
      )}

      {p.incluye && (
        <Bloque titulo="Incluye">
          <ul className="space-y-2.5">
            {p.incluye.map((x) => (
              <li key={x} className="flex items-start gap-3 text-[17px] text-sal">
                <span className="mt-[11px] h-[1.5px] w-3 shrink-0 bg-llama" />
                {x}
              </li>
            ))}
          </ul>
        </Bloque>
      )}

      {p.ingredientes && p.ingredientes.length > 1 && (
        <Bloque titulo="Ingredientes en la carta">
          <Fichas items={p.ingredientes} />
        </Bloque>
      )}

      {p.elecciones?.map((e) => (
        <Bloque key={e.titulo} titulo={e.titulo}>
          <Fichas items={e.opciones} />
          {e.nota && <p className="mt-3 text-[13px] text-ceniza">{e.nota}</p>}
        </Bloque>
      ))}

      {p.salsas && (
        <Bloque titulo={`Salsas de la carta · ${SALSAS.length}`}>
          <Fichas items={SALSAS} />
        </Bloque>
      )}

      {(p.nota || p.categoriaNota) && (
        <div className="space-y-2 border-l border-llama/50 pl-4 font-display text-[19px] italic leading-snug text-sal-2">
          {p.categoriaNota && <p>{p.categoriaNota}</p>}
          {p.nota && <p>{p.nota}</p>}
        </div>
      )}

      <div className="flex flex-wrap gap-3 border-t border-sal/10 pt-7">
        {wa && (
          <Boton
            href={enlaceWhatsApp(wa, `Hola ${RESTAURANTE.nombre}, quiero pedir: ${p.nombre}${min !== undefined ? ` (${varios ? 'desde ' : ''}${precio(min)})` : ''}.`)}
            target="_blank"
            rel="noopener noreferrer"
            icono={<Flecha direccion="diagonal" />}
          >
            Pedir por WhatsApp
          </Boton>
        )}
        {reservas && (
          <Boton variante={wa ? 'linea' : 'brasa'} onClick={reservar} icono={<Flecha />}>
            Reservar mesa
          </Boton>
        )}
        <Boton variante="linea" onClick={compartir} icono={copiado ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}>
          {copiado ? 'Enlace copiado' : 'Compartir'}
        </Boton>
      </div>

      {conGramos && <p className="text-[12.5px] leading-relaxed text-ceniza">*{NOTA_GRAMAJES}</p>}
    </div>
  );
}

export function DialogoPlatillo() {
  const { platilloId, cerrarPlatillo, abrirPlatillo, detenerScroll } = useExperiencia();
  const p = platilloId ? POR_ID.get(platilloId) ?? null : null;
  const [escritorio, setEscritorio] = useState(true);
  const [direccion, setDireccion] = useState(1);
  const arrastre = useDragControls();

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const f = () => setEscritorio(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  useEffect(() => detenerScroll(!!p), [p, detenerScroll]);

  const indice = p ? PLATILLOS.findIndex((x) => x.id === p.id) : -1;
  const anterior = indice >= 0 ? PLATILLOS[(indice - 1 + PLATILLOS.length) % PLATILLOS.length] : null;
  const siguiente = indice >= 0 ? PLATILLOS[(indice + 1) % PLATILLOS.length] : null;

  const ir = (q: PlatilloEnCarta | null, d: number) => {
    if (!q) return;
    setDireccion(d);
    abrirPlatillo(q.id);
  };

  useEffect(() => {
    if (!p) return;
    const tecla = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') ir(siguiente, 1);
      if (e.key === 'ArrowLeft') ir(anterior, -1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const panel = escritorio
    ? { initial: { opacity: 0, y: 40, scale: 0.97 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 30, scale: 0.98 } }
    : { initial: { y: '100%' }, animate: { y: '0%' }, exit: { y: '100%' } };

  return (
    <Dialog.Root open={!!p} onOpenChange={(o) => !o && cerrarPlatillo()}>
      <AnimatePresence>
        {p && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-[80] bg-carbon/75 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5 }}
              />
            </Dialog.Overlay>
            <Dialog.Content
              asChild
              forceMount
              // El foco entra al panel (no al botón de cerrar) para que el lector de pantalla empiece por el título.
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                (e.currentTarget as HTMLElement | null)?.focus();
              }}
            >
              <motion.div
                {...panel}
                transition={{ duration: escritorio ? 0.75 : 0.65, ease: EASE }}
                drag={escritorio ? false : 'y'}
                dragControls={arrastre}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 140 || info.velocity.y > 600) cerrarPlatillo();
                }}
                className={cn(
                  'fixed z-[81] flex flex-col overflow-hidden bg-carbon-2 text-sal shadow-[0_40px_120px_-30px_rgba(0,0,0,.8)] outline-none',
                  'inset-x-0 bottom-0 top-[5svh] rounded-t-[26px] border-t border-sal/10',
                  'md:inset-[4vh_3vw] md:flex-row md:rounded-[28px] md:border',
                  'xl:inset-[6vh_7vw]',
                )}
              >
                {/* Asa para deslizar en móvil */}
                <div className="absolute left-1/2 top-2.5 z-20 h-1 w-10 -translate-x-1/2 rounded-full bg-sal/25 md:hidden" aria-hidden />

                <Dialog.Close
                  className="absolute right-4 top-4 z-30 grid h-11 w-11 place-items-center rounded-full border border-sal/15 bg-carbon/70 text-sal backdrop-blur transition-colors hover:border-sal/50 md:right-6 md:top-6"
                  aria-label="Cerrar"
                >
                  <X className="h-4 w-4" />
                </Dialog.Close>

                {/* Visual */}
                <div
                  className="relative h-[38svh] shrink-0 touch-none overflow-hidden md:h-auto md:w-[48%] md:touch-auto"
                  onPointerDown={(e) => !escritorio && arrastre.start(e)}
                >
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(70% 60% at 50% 65%, rgba(232,87,31,.22), transparent 70%), linear-gradient(180deg, #14110e, #0b0a08)',
                    }}
                  />
                  <AnimatePresence mode="popLayout" custom={direccion} initial={false}>
                    <motion.div
                      key={p.id}
                      custom={direccion}
                      {...(fotoDe(p.id)
                        ? {
                            // Fotografía: a sangre, con un acercamiento lento
                            initial: { opacity: 0, scale: 1.08 },
                            animate: { opacity: 1, scale: 1 },
                            exit: { opacity: 0, scale: 1.04 },
                            transition: { duration: 1.1, ease: EASE },
                            className: 'absolute inset-0',
                          }
                        : {
                            // Plato tipográfico: entra girando
                            initial: { opacity: 0, rotate: -40 * direccion, scale: 0.8 },
                            animate: { opacity: 1, rotate: 0, scale: 1 },
                            exit: { opacity: 0, rotate: 40 * direccion, scale: 0.85 },
                            transition: { duration: 0.9, ease: EASE },
                            className: 'absolute inset-[8%] md:inset-[12%]',
                          })}
                    >
                      <ImagenPlatillo platillo={p} conPendiente prioridad sizes="(min-width: 768px) 48vw, 100vw" />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Información */}
                <div className="relative flex min-h-0 flex-1 flex-col">
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-10 pt-8 md:px-12 md:pt-16 lg:px-16" data-lenis-prevent>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, x: 24 * direccion }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -24 * direccion }}
                        transition={{ duration: 0.45, ease: EASE }}
                      >
                        <Contenido p={p} />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  <nav
                    aria-label="Otros platillos"
                    className="flex items-stretch border-t border-sal/10 pb-[env(safe-area-inset-bottom)] text-left"
                  >
                    <button
                      type="button"
                      onClick={() => ir(anterior, -1)}
                      className="group flex flex-1 items-center gap-3 px-6 py-4 transition-colors hover:bg-sal/[0.03] md:px-12"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0 text-ceniza transition-transform group-hover:-translate-x-1" />
                      <span className="min-w-0">
                        <span className="rotulo block text-ceniza">Anterior</span>
                        <span className="block truncate text-[14px] text-sal-2">{anterior?.nombre}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => ir(siguiente, 1)}
                      className="group flex flex-1 items-center justify-end gap-3 border-l border-sal/10 px-6 py-4 text-right transition-colors hover:bg-sal/[0.03] md:px-12"
                    >
                      <span className="min-w-0">
                        <span className="rotulo block text-ceniza">Siguiente</span>
                        <span className="block truncate text-[14px] text-sal-2">{siguiente?.nombre}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ceniza transition-transform group-hover:translate-x-1" />
                    </button>
                  </nav>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
