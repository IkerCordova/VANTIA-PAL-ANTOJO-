'use client';

import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react';
import { useRef } from 'react';
import { CATEGORIAS, NOTA_GRAMAJES } from '@/content/menu';
import { RESTAURANTE } from '@/content/restaurante';
import { enlaceMaps, enlaceTel, enlaceWhatsApp } from '@/lib/enlaces';
import { hora12 } from '@/lib/horario';
import { Boton, Emblema, Flecha, Pendiente } from '../ui/base';
import { Titular } from '../ui/Revelar';

function Columna({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="rotulo text-ceniza">{titulo}</h3>
      <div className="mt-5 flex flex-col items-start gap-2.5 text-[15px] text-sal-2">{children}</div>
    </div>
  );
}

const enlace = 'transition-colors duration-300 hover:text-sal';

export function Pie() {
  const marca = useRef<HTMLDivElement>(null);
  const reducido = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: marca, offset: ['start end', 'end end'] });
  const y = useTransform(scrollYProgress, [0, 1], ['40%', '0%']);
  const s = RESTAURANTE.sucursales[0];
  const { telefono, whatsapp, correo } = RESTAURANTE.contacto;
  const redes = Object.entries(RESTAURANTE.redes).filter(([, v]) => v) as [string, string][];
  const nombresRed: Record<string, string> = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' };
  const anio = 2026;

  return (
    <footer className="relative overflow-hidden border-t border-sal/10 bg-carbon">
      <div className="contenedor pt-[clamp(80px,11vw,160px)]">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
          <Titular texto="La mesa está *puesta*." className="text-[clamp(48px,7.4vw,120px)] text-sal" />
          <div className="flex flex-wrap gap-3 lg:pb-4">
            {RESTAURANTE.reservaciones.habilitadas !== false && (
              <Boton href="#reservar" icono={<Flecha />}>
                Reservar mesa
              </Boton>
            )}
            <Boton href="#carta" variante="linea">
              Ver la carta
            </Boton>
          </div>
        </div>

        <div className="mt-[clamp(64px,8vw,120px)] grid gap-12 border-t border-sal/10 pt-12 sm:grid-cols-2 lg:grid-cols-4">
          <Columna titulo="La carta">
            <div className="grid grid-cols-2 gap-x-8 gap-y-2.5">
              {CATEGORIAS.map((c) => (
                <a key={c.id} href={`#cat-${c.id}`} className={enlace}>
                  {c.nombre}
                </a>
              ))}
              <a href="#cat-extras" className={enlace}>
                Extras
              </a>
            </div>
          </Columna>

          <Columna titulo="Visítanos">
            {s.direccion ? (
              <a href={enlaceMaps(s) ?? '#sucursales'} target="_blank" rel="noopener noreferrer" className={enlace}>
                {s.direccion}
                {s.ciudad && <span className="block">{s.ciudad}</span>}
              </a>
            ) : (
              <Pendiente campo="Dirección" />
            )}
            {s.horarios?.length ? (
              s.horarios.map((h) => (
                <span key={h.dias}>
                  {h.dias} · {hora12(h.abre)} a {hora12(h.cierra)}
                </span>
              ))
            ) : (
              <Pendiente campo="Horario" />
            )}
            {RESTAURANTE.sucursales.length > 1 && (
              <a href="#sucursales" className={enlace}>
                Ver las {RESTAURANTE.sucursales.length} sucursales
              </a>
            )}
          </Columna>

          <Columna titulo="Contacto">
            {telefono ? (
              <a href={enlaceTel(telefono)} className={enlace}>
                {telefono}
              </a>
            ) : (
              <Pendiente campo="Teléfono" />
            )}
            {whatsapp ? (
              <a href={enlaceWhatsApp(whatsapp, `Hola ${RESTAURANTE.nombre}`)} target="_blank" rel="noopener noreferrer" className={enlace}>
                WhatsApp
              </a>
            ) : (
              <Pendiente campo="WhatsApp" />
            )}
            {correo ? (
              <a href={`mailto:${correo}`} className={enlace}>
                {correo}
              </a>
            ) : (
              <Pendiente campo="Correo" />
            )}
          </Columna>

          <Columna titulo="Redes">
            {redes.length ? (
              redes.map(([k, v]) => (
                <a key={k} href={v} target="_blank" rel="noopener noreferrer" className={enlace}>
                  {nombresRed[k] ?? k}
                </a>
              ))
            ) : (
              <Pendiente campo="Instagram, Facebook, TikTok" />
            )}
          </Columna>
        </div>
      </div>

      <div ref={marca} className="relative mt-[clamp(56px,7vw,104px)] select-none" aria-hidden>
        <motion.div style={{ y: reducido ? 0 : y }} className="contenedor flex items-end justify-between gap-6">
          <span className="display texto-brasa block translate-y-[0.12em] text-[clamp(120px,37vw,640px)] leading-[0.78] tracking-[-0.04em]">
            {RESTAURANTE.nombre}
          </span>
          <Emblema className="mb-[3vw] w-[8vw] shrink-0 text-llama" />
        </motion.div>
      </div>

      <div className="relative z-10 border-t border-sal/10 bg-carbon">
        <div className="contenedor flex flex-col gap-3 py-6 text-[12.5px] text-ceniza md:flex-row md:items-center md:justify-between">
          <p>
            © {anio} {RESTAURANTE.nombre} · Precios en pesos mexicanos, según la {RESTAURANTE.edicionCarta.toLowerCase()}.
          </p>
          <p className="max-w-[60ch] md:text-center">*{NOTA_GRAMAJES}</p>
          {RESTAURANTE.creditos.url ? (
            <a href={RESTAURANTE.creditos.url} target="_blank" rel="noopener noreferrer" className={enlace}>
              {RESTAURANTE.creditos.texto}
            </a>
          ) : (
            <p>{RESTAURANTE.creditos.texto}</p>
          )}
        </div>
      </div>
    </footer>
  );
}
