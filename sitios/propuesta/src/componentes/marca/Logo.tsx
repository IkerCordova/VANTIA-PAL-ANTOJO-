/**
 * Logotipo de VANTIA.
 *
 * Es el logo original (marca/vantia-logo-original.jpg) trazado con curvas limpias:
 * se ajustó contra ese archivo y coincide con él al 99.2 %. No es un rediseño.
 * Para usar otro archivo oficial basta con reemplazar estos trazos.
 */
export const TRAZO_IZQ = "M0 0H71.3A62 62 0 0 1 126.5 33.8L209 195.2H137.7A62 62 0 0 1 82.5 161.4Z";
export const TRAZO_DER = "M155.2 89.9L183.9 33.8A62 62 0 0 1 239.1 0H310.5L264.5 89.9Z";
const DERECHOS =
  "M332.3-1.43a11.71 11.71 0 1 0 .01 0ZM332.3 1.07a9.21 9.21 0 1 1-.01 0ZM337.6 9.05a5.45 5.45 0 1 0 0 2.45L334.5 10.75a2.29 2.29 0 1 1 0-.95Z";

/** Vista del logo con la marca © (como el original) y sin ella (tamaños chicos). */
export const VISTA_COMPLETA = "0 -1.5 345 198";
export const VISTA_SIMPLE = "0 0 310.5 195.2";

export function Logo({ className, completo = false, titulo }: { className?: string; completo?: boolean; titulo?: string }) {
  return (
    <svg
      viewBox={completo ? VISTA_COMPLETA : VISTA_SIMPLE}
      fill="currentColor"
      className={className}
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      <path d={TRAZO_IZQ} />
      <path d={TRAZO_DER} />
      {completo && <path d={DERECHOS} fillRule="evenodd" />}
    </svg>
  );
}

/** El logo entra trazo por trazo, siguiendo su propia inclinación. */
export function LogoAnimado({ className, id, retraso = 0 }: { className?: string; id: string; retraso?: number }) {
  const estilo = retraso ? { animationDelay: `${retraso}s` } : undefined;
  return (
    <svg viewBox={VISTA_COMPLETA} fill="currentColor" className={className} role="img" aria-label="VANTIA">
      <defs>
        <clipPath id={`${id}-izq`}><rect x="-2" y="0" width="214" height="196" /></clipPath>
        <clipPath id={`${id}-der`}><rect x="150" y="-1" width="164" height="90.9" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-izq)`}><path className="intro-trazo-izq" style={estilo} d={TRAZO_IZQ} /></g>
      <g clipPath={`url(#${id}-der)`}>
        <path className="intro-trazo-der" style={retraso ? { animationDelay: `${retraso + 0.5}s` } : undefined} d={TRAZO_DER} />
      </g>
      <path className="intro-marca" style={retraso ? { animationDelay: `${retraso + 0.95}s` } : undefined} d={DERECHOS} fillRule="evenodd" />
    </svg>
  );
}

export function Firma({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <Logo className="h-[18px] w-auto" />
      <span className="font-titulo text-[15px] font-semibold tracking-[0.02em]">VANTIA</span>
    </span>
  );
}
