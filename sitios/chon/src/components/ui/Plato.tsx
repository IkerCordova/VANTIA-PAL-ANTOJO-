'use client';

import { useId } from 'react';
import type { Platillo } from '@/content/tipos';
import { textoAnillo } from '@/lib/carta';
import { fotoDe } from '@/lib/fotos';
import { cn } from '@/lib/cn';

/**
 * Plato tipográfico: la presentación visual de un platillo mientras no tenga fotografía.
 * El borde lleva grabados los ingredientes reales de la carta; al centro, su monograma.
 * No simula ser una foto: es una pieza gráfica del sistema de marca.
 */
export function PlatoTipografico({
  platillo,
  claro = false,
  animado = true,
  className,
}: {
  platillo: Platillo;
  claro?: boolean;
  animado?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const palabras = textoAnillo(platillo).map((p) => p.toUpperCase());
  let anillo = palabras.join('  ·  ');
  while (anillo.length < 70) anillo += '  ·  ' + palabras.join('  ·  ');
  anillo += '  ·  ';
  const inicial = platillo.nombre.replace(/^(La |El |Los |Las |A la |Al )/i, '').charAt(0).toUpperCase();
  const R = 158;
  const circ = 2 * Math.PI * R;

  const c = claro
    ? { plato0: '#f6f1e8', plato1: '#e4dccf', borde: 'rgba(22,18,14,.14)', texto: '#4a423a', linea: 'rgba(22,18,14,.18)', brillo: 'rgba(232,87,31,.16)' }
    : { plato0: '#211c17', plato1: '#110f0c', borde: 'rgba(243,237,227,.13)', texto: '#cfc6b8', linea: 'rgba(243,237,227,.14)', brillo: 'rgba(232,87,31,.26)' };

  return (
    <svg viewBox="0 0 400 400" className={cn('h-full w-full', className)} role="img" aria-label={`${platillo.nombre}: ${palabras.join(', ').toLowerCase()}`}>
      <defs>
        <radialGradient id={`p-${uid}`} cx="45%" cy="38%" r="70%">
          <stop offset="0" stopColor={c.plato0} />
          <stop offset="1" stopColor={c.plato1} />
        </radialGradient>
        <radialGradient id={`b-${uid}`} cx="50%" cy="60%" r="50%">
          <stop offset="0" stopColor={c.brillo} />
          <stop offset="1" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
        <linearGradient id={`m-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9a23b" />
          <stop offset=".5" stopColor="#e8571f" />
          <stop offset="1" stopColor="#c42b22" />
        </linearGradient>
        <path id={`a-${uid}`} d={`M200,200 m-${R},0 a${R},${R} 0 1,1 ${R * 2},0 a${R},${R} 0 1,1 -${R * 2},0`} />
      </defs>

      <circle cx="200" cy="200" r="196" fill={`url(#p-${uid})`} stroke={c.borde} strokeWidth="1" />
      <circle cx="200" cy="200" r="138" fill={`url(#b-${uid})`} />
      <circle cx="200" cy="200" r="138" fill="none" stroke={c.linea} strokeWidth="1" />
      <circle cx="200" cy="200" r="178" fill="none" stroke={c.linea} strokeWidth="0.6" strokeDasharray="1 5" />

      <g
        style={{
          transformOrigin: '200px 200px',
          animation: animado ? 'girar 90s linear infinite' : undefined,
        }}
      >
        <text
          fill={c.texto}
          fontFamily="var(--font-mono)"
          fontSize="11.5"
          letterSpacing="2.2"
          textLength={circ - 6}
          lengthAdjust="spacing"
        >
          <textPath href={`#a-${uid}`}>{anillo}</textPath>
        </text>
      </g>

      <text
        x="200"
        y="200"
        dy="0.36em"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontStyle="italic"
        fontSize="172"
        fill={`url(#m-${uid})`}
      >
        {inicial}
      </text>

      {platillo.destacado && (
        <path
          transform="translate(188 82) scale(1)"
          fill={`url(#m-${uid})`}
          d="M12.6 1.8c.4 3-1.3 4.6-2.9 6.3C8 9.9 6.4 11.7 6.4 14.6A5.6 5.6 0 0 0 12 20.2a5.6 5.6 0 0 0 5.6-5.6c0-2.2-1-3.7-2-5 .1 1.4-.4 2.6-1.5 3.1.6-3.4-.4-7.4-1.5-10.9Z"
        />
      )}
    </svg>
  );
}

/**
 * Imagen de un platillo: su fotografía optimizada si existe (AVIF/WebP, carga diferida)
 * o, si todavía no la hay, su plato tipográfico.
 */
export function ImagenPlatillo({
  platillo,
  sizes = '(min-width: 1024px) 40vw, 90vw',
  claro,
  animado,
  prioridad,
  className,
  conPendiente,
}: {
  platillo: Platillo;
  sizes?: string;
  claro?: boolean;
  animado?: boolean;
  prioridad?: boolean;
  className?: string;
  conPendiente?: boolean;
}) {
  const foto = fotoDe(platillo.id, platillo.nombre);
  if (foto) {
    return (
      <picture className={cn('block h-full w-full', className)} style={{ background: foto.color }}>
        {foto.avif && <source type="image/avif" srcSet={foto.avif} sizes={sizes} />}
        {foto.webp && <source type="image/webp" srcSet={foto.webp} sizes={sizes} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={foto.src}
          alt={foto.alt ?? platillo.nombre}
          width={foto.ancho}
          height={foto.alto}
          loading={prioridad ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover"
        />
      </picture>
    );
  }
  return (
    <div className={cn('flex h-full w-full flex-col items-center justify-center gap-3', className)}>
      <div className="grid min-h-0 w-full flex-1 place-items-center">
        <PlatoTipografico platillo={platillo} claro={claro} animado={animado} className="max-h-full max-w-full" />
      </div>
      {conPendiente && (
        <span className={cn('rotulo shrink-0 whitespace-nowrap !text-[9.5px]', claro ? 'text-tinta-2/70' : 'text-ceniza')}>
          Fotografía en producción
        </span>
      )}
    </div>
  );
}
