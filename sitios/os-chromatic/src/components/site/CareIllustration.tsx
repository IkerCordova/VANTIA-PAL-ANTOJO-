import { cn } from '@/lib/cn';

/**
 * Ilustración de línea por etapa de cicatrización: la piel (círculo), el trazo del tatuaje en
 * pigmento y el elemento de la etapa (protección, agua, hidratación, descamación, sol).
 * Las animaciones solo corren con movimiento permitido y mientras la etapa está activa.
 */
export function CareIllustration({ stage, active, className }: { stage: number; active: boolean; className?: string }) {
  const g = `care-g-${stage}`;
  const run = active ? '' : '[animation-play-state:paused]';
  return (
    <svg viewBox="0 0 120 120" className={cn('text-bone', className)} aria-hidden>
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-violet)" />
          <stop offset=".5" stopColor="var(--color-magenta)" />
          <stop offset="1" stopColor="var(--color-orange)" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="64" r="42" fill="none" stroke="var(--color-line-2)" strokeWidth="0.8" />
      <path d="M34 78 C 46 56, 58 92, 72 64 S 88 50, 90 56" fill="none" stroke={`url(#${g})`} strokeWidth={stage >= 4 ? 3 : 2.4} strokeLinecap="round" opacity={stage === 3 ? 0.75 : 1} />

      {stage === 0 && (
        <g>
          <rect x="24" y="40" width="72" height="50" rx="10" fill="currentColor" fillOpacity="0.05" stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.8" />
          <line x1="34" y1="84" x2="52" y2="46" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" className={cn('motion-safe:animate-[care-sheen_3.6s_ease-in-out_infinite]', run)} />
        </g>
      )}

      {stage === 1 &&
        [
          [44, 14, 0],
          [62, 6, 0.6],
          [78, 16, 1.2],
        ].map(([x, y, d]) => (
          <path
            key={x}
            d={`M${x} ${y} c -4 6 -5 9 -5 11 a5 5 0 0 0 10 0 c0 -2 -1 -5 -5 -11z`}
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeOpacity="0.6"
            strokeWidth="0.8"
            className={cn('motion-safe:animate-[care-drop_2.4s_ease-in_infinite]', run)}
            style={{ animationDelay: `${d}s` }}
          />
        ))}

      {stage === 2 && (
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${30 + i * 4} ${52 - i * 7} Q 60 ${36 - i * 7} ${90 - i * 4} ${52 - i * 7}`} strokeOpacity={0.5 - i * 0.14} strokeWidth="0.9" className={cn('motion-safe:animate-[care-breathe_3s_ease-in-out_infinite]', run)} style={{ animationDelay: `${i * 0.4}s` }} />
          ))}
        </g>
      )}

      {stage === 3 &&
        [
          [48, 70, 0],
          [66, 74, 0.8],
          [80, 60, 1.6],
          [58, 62, 2.2],
        ].map(([x, y, d]) => (
          <path key={`${x}-${y}`} d={`M${x} ${y} l5 -2 l2 4 l-5 2z`} fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeOpacity="0.55" strokeWidth="0.6" className={cn('motion-safe:animate-[care-float_3.2s_ease-out_infinite]', run)} style={{ animationDelay: `${d}s`, transformBox: 'fill-box', transformOrigin: 'center' }} />
        ))}

      {stage === 4 && (
        <g>
          <path d="M22 64 A 38 38 0 0 1 98 64" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="0.9" strokeDasharray="2 3" />
          <g className={cn('motion-safe:animate-[spin_24s_linear_infinite]', run)} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
            <circle cx="96" cy="20" r="7" fill="none" stroke="currentColor" strokeOpacity="0.7" strokeWidth="0.9" />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return <line key={i} x1={96 + Math.cos(a) * 10} y1={20 + Math.sin(a) * 10} x2={96 + Math.cos(a) * 14} y2={20 + Math.sin(a) * 14} stroke="currentColor" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />;
            })}
          </g>
        </g>
      )}
    </svg>
  );
}
