'use client';

import { AnimatePresence, motion } from 'motion/react';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import type { Sucursal } from '@/content/tipos';
import { cn } from '@/lib/cn';
import { enlaceMaps, enlaceTel, enlaceWhatsApp, whatsappDeSucursal } from '@/lib/enlaces';
import { abiertoAhora, hora12 } from '@/lib/horario';
import { fotoDe } from '@/lib/fotos';
import { useExperiencia } from '../Experiencia';
import { Boton, Emblema, Pendiente } from '../ui/base';
import { Revelar, RotuloSeccion, Titular } from '../ui/Revelar';

const nombreDe = (s: Sucursal, i: number) => s.nombre ?? `Sucursal ${i + 1}`;

function Fila({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-t border-sal/10 py-5 sm:grid-cols-[140px_1fr] sm:gap-6">
      <dt className="rotulo pt-1 text-ceniza">{etiqueta}</dt>
      <dd className="text-[17px] leading-relaxed text-sal">{children}</dd>
    </div>
  );
}

function Estado({ s }: { s: Sucursal }) {
  const [abierto, setAbierto] = useState<boolean | null>(null);
  useEffect(() => {
    if (!s.horarios) return;
    const f = () => setAbierto(abiertoAhora(s.horarios!));
    f();
    const t = setInterval(f, 60_000);
    return () => clearInterval(t);
  }, [s.horarios]);
  if (abierto === null) return null;
  return (
    <span className="rotulo inline-flex items-center gap-2 rounded-full border border-sal/15 px-3 py-1.5 text-sal-2">
      <span className={cn('h-1.5 w-1.5 rounded-full', abierto ? 'bg-[#7bc47f]' : 'bg-ceniza')} />
      {abierto ? 'Abierto ahora' : 'Cerrado ahora'}
    </span>
  );
}

function Panel({ s, i }: { s: Sucursal; i: number }) {
  const { irA, prellenarReserva } = useExperiencia();
  const maps = enlaceMaps(s);
  const tel = s.telefono ?? RESTAURANTE.contacto.telefono;
  const wa = whatsappDeSucursal(s);
  const reservas = RESTAURANTE.reservaciones.habilitadas !== false && s.aceptaReservaciones !== false;
  const sinAcciones = !maps && !tel && !wa;
  const foto = s.foto ?? fotoDe(s.id, `${RESTAURANTE.nombre} ${nombreDe(s, i)}`);

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
      <Revelar className="lg:col-span-5">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[26px] border border-sal/10 bg-carbon-2">
          {foto ? (
            <picture>
              {foto.avif && <source type="image/avif" srcSet={foto.avif} sizes="(min-width:1024px) 40vw, 92vw" />}
              {foto.webp && <source type="image/webp" srcSet={foto.webp} sizes="(min-width:1024px) 40vw, 92vw" />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={foto.src}
                alt={foto.alt ?? `${RESTAURANTE.nombre} ${nombreDe(s, i)}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
                style={{ background: foto.color }}
              />
            </picture>
          ) : (
            <div className="absolute inset-0 grid place-items-center">
              <div
                aria-hidden
                className="absolute inset-0"
                style={{ background: 'radial-gradient(70% 55% at 50% 60%, rgba(232,87,31,.14), transparent 70%)' }}
              />
              <Emblema className="w-[46%] text-sal/[0.07]" />
              <div className="absolute inset-x-6 bottom-6 flex flex-col items-start gap-3">
                <span className="rotulo text-ceniza">Fotografía del establecimiento</span>
                <Pendiente campo="Foto de la sucursal" />
              </div>
            </div>
          )}
        </div>
      </Revelar>

      <div className="flex flex-col lg:col-span-7">
        <Revelar>
          <div className="flex flex-wrap items-center gap-4">
            <span className="rotulo text-llama">{String(i + 1).padStart(2, '0')}</span>
            <Estado s={s} />
          </div>
          <h3 className="display mt-4 text-[clamp(44px,5.6vw,88px)] text-sal">
            {s.nombre ?? (RESTAURANTE.mostrarPendientes ? `${RESTAURANTE.nombre}` : nombreDe(s, i))}
          </h3>
          {!s.nombre && <Pendiente campo="Nombre de la sucursal" className="mt-4" />}
        </Revelar>

        <Revelar retraso={0.1}>
          <dl className="mt-10 border-b border-sal/10">
            <Fila etiqueta="Dirección">
              {s.direccion ? (
                <>
                  {s.direccion}
                  {s.ciudad && <span className="block text-sal-2">{s.ciudad}</span>}
                </>
              ) : (
                <Pendiente campo="Dirección completa" />
              )}
            </Fila>
            <Fila etiqueta="Horario">
              {s.horarios?.length ? (
                <ul className="space-y-1">
                  {s.horarios.map((h) => (
                    <li key={h.dias} className="flex flex-wrap gap-x-3">
                      <span>{h.dias}</span>
                      <span className="text-sal-2">
                        {hora12(h.abre)} a {hora12(h.cierra)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <Pendiente campo="Horario" />
              )}
            </Fila>
            <Fila etiqueta="Teléfono">
              {tel ? (
                <a href={enlaceTel(tel)} className="underline decoration-sal/20 underline-offset-4 hover:decoration-llama">
                  {tel}
                </a>
              ) : (
                <Pendiente campo="Teléfono" />
              )}
            </Fila>
            {(s.notas || RESTAURANTE.mostrarPendientes) && (
              <Fila etiqueta="Información">{s.notas ?? <Pendiente campo="Estacionamiento, accesibilidad, servicios" />}</Fila>
            )}
          </dl>
        </Revelar>

        <Revelar retraso={0.2} className="mt-10 flex flex-wrap gap-3">
          {maps && (
            <Boton href={maps} target="_blank" rel="noopener noreferrer" icono={<MapPin className="h-4 w-4" />}>
              Cómo llegar
            </Boton>
          )}
          {tel && (
            <Boton href={enlaceTel(tel)} variante="linea" icono={<Phone className="h-4 w-4" />}>
              Llamar
            </Boton>
          )}
          {wa && (
            <Boton
              href={enlaceWhatsApp(wa, `Hola ${RESTAURANTE.nombre}, tengo una pregunta sobre la sucursal ${nombreDe(s, i)}.`)}
              target="_blank"
              rel="noopener noreferrer"
              variante="linea"
              icono={<MessageCircle className="h-4 w-4" />}
            >
              WhatsApp
            </Boton>
          )}
          {reservas && (
            <Boton
              variante={maps ? 'linea' : 'brasa'}
              onClick={() => {
                prellenarReserva({ sucursalId: s.id });
                irA('#reservar');
              }}
            >
              Reservar en esta sucursal
            </Boton>
          )}
        </Revelar>
        {sinAcciones && RESTAURANTE.mostrarPendientes && (
          <p className="mt-5 max-w-[52ch] text-[13px] leading-relaxed text-ceniza">
            Los botones de mapa, llamada y WhatsApp aparecen solos al capturar dirección, teléfono y WhatsApp en
            <code className="mx-1 font-mono text-sal-2">src/content/restaurante.ts</code>.
          </p>
        )}
      </div>
    </div>
  );
}

export function Sucursales() {
  const sucs = RESTAURANTE.sucursales;
  const [activa, setActiva] = useState(0);
  const varias = sucs.length > 1;

  return (
    <section id="sucursales" aria-labelledby="sucursales-titulo" className="relative bg-carbon py-[clamp(96px,13vw,200px)]">
      <div className="contenedor">
        <div className="mb-[clamp(56px,7vw,104px)] flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <RotuloSeccion numero="04" texto={varias ? `${sucs.length} sucursales` : 'Sucursales'} />
            <Titular texto="Dónde *encontrarnos*." className="mt-6 text-[clamp(52px,8vw,128px)] text-sal" />
            <span id="sucursales-titulo" className="sr-only">
              Sucursales
            </span>
          </div>
          {varias && (
            <div role="tablist" aria-label="Sucursales" className="flex flex-wrap gap-2">
              {sucs.map((s, i) => (
                <button
                  key={s.id}
                  role="tab"
                  type="button"
                  aria-selected={i === activa}
                  aria-controls={`panel-${s.id}`}
                  onClick={() => setActiva(i)}
                  className={cn(
                    'rounded-full border px-5 py-2.5 text-[14px] transition-colors duration-500',
                    i === activa ? 'border-llama bg-llama text-carbon' : 'border-sal/20 text-sal-2 hover:border-sal/60',
                  )}
                >
                  {nombreDe(s, i)}
                </button>
              ))}
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={sucs[activa].id}
            id={`panel-${sucs[activa].id}`}
            role={varias ? 'tabpanel' : undefined}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <Panel s={sucs[activa]} i={activa} />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
