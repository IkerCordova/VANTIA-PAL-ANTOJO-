'use client';

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { RESTAURANTE } from '@/content/restaurante';
import { CIFRAS, POR_ID, precio } from '@/lib/carta';
import { useExperiencia } from '../Experiencia';
import { Boton, Emblema, Flecha } from '../ui/base';
import { PlatoTipografico } from '../ui/Plato';
import { Contador, Revelar, RotuloSeccion, Titular } from '../ui/Revelar';

export function Manifiesto() {
  const { abrirPlatillo } = useExperiencia();
  const charola = POR_ID.get('charola-chon')!;
  const banda = useRef<HTMLDivElement>(null);
  const reducido = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: banda, offset: ['start end', 'end start'] });
  const giro = useTransform(scrollYProgress, [0, 1], [-40, 40]);
  const yPlato = useTransform(scrollYProgress, [0, 1], ['8%', '-8%']);

  const cifras = [
    { n: CIFRAS.botanas, t: 'Botanas de camarón', d: 'De Acaponeta a Cajún, en porciones de 500 g.' },
    { n: CIFRAS.aguachiles, t: 'Aguachiles', d: 'Verde, negro, rojo y mango habanero.' },
    { n: CIFRAS.salsas, t: 'Salsas', d: 'Para alitas y boneless, de BBQ a súper hot.' },
    { n: CIFRAS.destacados, t: 'Con flama', d: 'Los platillos que la carta marca con fuego.' },
  ];

  return (
    <section id="manifiesto" aria-labelledby="manifiesto-titulo" className="relative overflow-hidden bg-carbon py-[clamp(96px,14vw,200px)]">
      <div className="contenedor">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <RotuloSeccion numero="01" texto="La carta" />
            <Titular
              texto="Del camarón *Acaponeta* al costillar *St. Louis*: una carta para compartir la mesa."
              className="mt-8 text-[clamp(44px,6.4vw,104px)] text-sal"
              como="h2"
            />
            <span id="manifiesto-titulo" className="sr-only">
              La carta de {RESTAURANTE.nombre}
            </span>
          </div>
          <div className="flex flex-col justify-end gap-10 lg:col-span-4 lg:pb-3">
            <Revelar retraso={0.2}>
              <div className="relative grid h-32 w-32 place-items-center">
                <svg
                  viewBox="0 0 100 100"
                  className="absolute inset-0 h-full w-full text-sal-2"
                  style={{ animation: reducido ? undefined : 'girar 28s linear infinite' }}
                  aria-hidden
                >
                  <defs>
                    <path id="sello" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
                  </defs>
                  <text className="fill-current font-mono text-[7.2px] uppercase" letterSpacing="2.4">
                    <textPath href="#sello" textLength="236">
                      Mar · Fuego · {RESTAURANTE.nombre} · {RESTAURANTE.edicionCarta} ·
                    </textPath>
                  </text>
                </svg>
                <Emblema className="h-11 w-11 text-llama" titulo={`Emblema de ${RESTAURANTE.nombre}`} />
              </div>
            </Revelar>
            <Revelar retraso={0.3}>
              <p className="max-w-[38ch] text-[17px] leading-relaxed text-sal-2">
                Botanas de camarón, ceviches y aguachiles. Especialidades del mar, cortes, pizza, pasta, hamburguesas y snacks. Cada platillo con su gramaje y su precio, tal como en la carta.
              </p>
            </Revelar>
          </div>
        </div>

        <dl className="mt-[clamp(72px,9vw,140px)] grid grid-cols-2 border-t border-sal/10 lg:grid-cols-4">
          {cifras.map((c, i) => (
            <Revelar
              key={c.t}
              retraso={i * 0.08}
              className="border-b border-sal/10 py-8 pr-6 odd:border-r lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0"
            >
              <dt className="rotulo text-sal-2">{c.t}</dt>
              <dd>
                <Contador valor={c.n} className="cifra mt-4 block text-[clamp(64px,8vw,120px)] leading-[0.85] text-sal" />
                <span className="mt-4 block max-w-[24ch] text-[14px] leading-snug text-ceniza">{c.d}</span>
              </dd>
            </Revelar>
          ))}
        </dl>
      </div>

      {/* Insignia para compartir: la Charola CHON, destacada en un recuadro en la carta impresa */}
      <div ref={banda} className="contenedor mt-[clamp(96px,12vw,180px)]">
        <div className="relative overflow-hidden rounded-[28px] border border-sal/10 bg-carbon-2">
          <div
            aria-hidden
            className="absolute inset-0"
            style={{ background: 'radial-gradient(70% 90% at 80% 50%, rgba(232,87,31,.16), transparent 70%)' }}
          />
          <div className="relative grid items-center gap-6 p-7 md:p-12 lg:grid-cols-12 lg:gap-12 lg:p-16">
            <div className="lg:col-span-6">
              <Revelar>
                <p className="rotulo text-llama">Para la mesa completa</p>
              </Revelar>
              <Titular texto="Charola *CHON*" className="mt-5 text-[clamp(56px,8vw,128px)] text-sal" como="h3" />
              <Revelar retraso={0.15}>
                <ul className="mt-8 grid gap-3 text-[16px] text-sal-2">
                  {charola.incluye!.map((x) => (
                    <li key={x} className="flex items-center gap-4 border-b border-sal/[0.07] pb-3">
                      <span className="h-1 w-1 rounded-full bg-llama" />
                      {x}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[13px] text-ceniza">{charola.nota}</p>
              </Revelar>
              <Revelar retraso={0.25}>
                <div className="mt-10 flex flex-wrap items-center gap-8">
                  <span className="cifra text-[64px] leading-none text-sal">{precio(charola.precio!)}</span>
                  <Boton variante="linea" icono={<Flecha />} onClick={() => abrirPlatillo(charola.id)}>
                    Ver detalle
                  </Boton>
                </div>
              </Revelar>
            </div>
            <div className="relative lg:col-span-6">
              <motion.div style={{ y: reducido ? 0 : yPlato, rotate: reducido ? 0 : giro }} className="mx-auto aspect-square w-full max-w-[540px]">
                <PlatoTipografico platillo={charola} animado={false} />
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
