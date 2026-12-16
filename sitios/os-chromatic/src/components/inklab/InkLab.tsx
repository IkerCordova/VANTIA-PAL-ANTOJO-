'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { INK_BLOB } from '@/components/motion/ink-blob';
import { cn } from '@/lib/cn';
import type { Frame } from './InkLabScene';
import { COMPOSITIONS, PALETTES, PALETTE_IDS, TEXTURES, TEXTURE_IDS, compositionSettings, type LabSettings, type PaletteId, type TextureId } from './presets';

const Scene = dynamic(() => import('./InkLabScene'), { ssr: false });

const FULL: Frame = { l: 0, r: 1, t: 0, b: 1 };

export type LabComposition = { slug: string; name: string };

type Support = 'checking' | 'webgl' | 'none';

/**
 * Laboratorio de tinta: escultura 3D (cargada bajo demanda) con controles accesibles.
 * Sin WebGL, o mientras carga, se ve un póster estático con los mismos colores.
 */
export function InkLab({ compositions, works }: { compositions: LabComposition[]; works: Record<string, React.ReactNode> }) {
  const first = compositions[0]?.slug ?? 'neotradicional';
  const [comp, setComp] = useState(first);
  const [settings, setSettings] = useState<LabSettings>(() => compositionSettings(first));
  const [support, setSupport] = useState<Support>('checking');
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(true);
  const [quality, setQuality] = useState<'high' | 'low'>('high');
  const [frame, setFrame] = useState<Frame>(FULL);
  const [pulseKey, setPulseKey] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onMq = () => setReduced(mq.matches);
    mq.addEventListener('change', onMq);

    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      gl = document.createElement('canvas').getContext('webgl2');
    } catch {
      gl = null;
    }
    setSupport(gl ? 'webgl' : 'none');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    setQuality(coarse || window.innerWidth < 768 || cores <= 4 ? 'low' : 'high');

    // Zona libre del escenario: a la derecha del texto y a la izquierda del panel (escritorio),
    // o debajo del título (móvil).
    const measure = () => {
      const st = stage.current?.getBoundingClientRect();
      const ti = intro.current?.getBoundingClientRect();
      const pa = panel.current?.getBoundingClientRect();
      if (!st || !ti || !st.width || !st.height) return;
      const desk = window.innerWidth >= 1024;
      const next: Frame =
        desk && pa
          ? {
              l: 0.16,
              r: Math.min(1, (pa.left - st.left - 16) / st.width),
              t: 0.08,
              b: 0.98,
            }
          : {
              l: 0,
              r: 1,
              t: Math.min(0.45, Math.max(0, (ti.bottom - st.top - 70) / st.height)),
              b: 1,
            };
      setFrame((f) => (Math.abs(f.l - next.l) + Math.abs(f.r - next.r) + Math.abs(f.t - next.t) + Math.abs(f.b - next.b) < 0.005 ? f : next));
    };
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    if (stage.current) ro.observe(stage.current);
    if (intro.current) ro.observe(intro.current);
    const onResize = measure;
    window.addEventListener('resize', onResize);

    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), {
      rootMargin: '80px',
    });
    if (stage.current) io.observe(stage.current);
    const onVis = () => setActive(!document.hidden && (stage.current?.getBoundingClientRect().bottom ?? 1) > 0);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mq.removeEventListener('change', onMq);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  const motion = !reduced && !paused;
  const set = <K extends keyof LabSettings>(k: K, v: LabSettings[K]) => setSettings((s) => ({ ...s, [k]: v }));
  const choose = (slug: string) => {
    setComp(slug);
    setSettings(compositionSettings(slug));
    setPulseKey((n) => n + 1);
  };
  const palette = PALETTES[settings.palette];
  const compName = compositions.find((c) => c.slug === comp)?.name ?? '';
  const quoteHref = `/cotizar?estilo=${comp}&color=${palette.color}`;

  return (
    <div>
      <section className="relative lg:h-[100svh] lg:min-h-[640px]" aria-labelledby={`${id}-t`}>
        {/* Escenario */}
        <div ref={stage} className="relative h-[66svh] min-h-[420px] overflow-hidden bg-ink lg:absolute lg:inset-0 lg:h-auto">
          <Poster palette={settings.palette} hidden={support === 'webgl' && ready} still={reduced} />
          {support === 'webgl' && (
            <div className={cn('absolute inset-0 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')}>
              <Scene
                settings={settings}
                motion={motion}
                quality={quality}
                frame={frame}
                active={active}
                pulseKey={pulseKey}
                label={`Escultura de tinta en composición ${compName}, pigmento ${palette.name}, textura ${TEXTURES[settings.texture].name.toLowerCase()}. Arrastra o usa las flechas para girarla; Enter suelta pigmento.`}
                onReady={() => setReady(true)}
              />
            </div>
          )}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-ink to-transparent lg:hidden" />
        </div>

        {/* Título */}
        <header ref={intro} className="pointer-events-none absolute top-0 left-0 z-10 px-[var(--gutter)] pt-[calc(var(--header-h)+28px)] lg:pt-[calc(var(--header-h)+56px)]">
          <p className="label intro-rise mb-5 text-ash">Laboratorio interactivo</p>
          <h1 id={`${id}-t`} className="display text-[clamp(3.2rem,8vw,8.5rem)]" data-split>
            Ink <span className="display-italic">Lab</span>
          </h1>
        </header>
        <div className="relative z-10 px-[var(--gutter)] pb-8 lg:pointer-events-none lg:absolute lg:bottom-6 lg:left-0 lg:max-w-[min(30vw,420px)] lg:pb-0">
          <p className="intro-rise leading-relaxed text-bone-2 [--rise-delay:.3s]">Pigmento, luz y forma. Una escultura de tinta que responde a ti: gírala, cambia su color y su textura, y mira cómo cada estilo cambia la materia.</p>
          <p className="label mt-6 text-ash" aria-hidden>
            {support === 'none' ? 'Vista estática' : 'Arrastra para girar · Toca o haz clic para soltar pigmento'}
          </p>
        </div>

        {/* Panel */}
        <div className="relative z-10 px-[var(--gutter)] pb-10 lg:absolute lg:top-[calc(var(--header-h)+28px)] lg:right-[var(--gutter)] lg:bottom-6 lg:w-[380px] lg:p-0">
          <div ref={panel} className="glass no-scrollbar flex max-h-full flex-col gap-5 overflow-y-auto p-5" data-lenis-prevent>
            {support === 'none' && <p className="text-sm leading-relaxed text-bone-2">Tu navegador no tiene WebGL activo, así que ves una versión estática: la composición y el pigmento cambian sus colores.</p>}

            <Group legend="Composición" hint={COMPOSITIONS[comp]?.idea}>
              <div className="flex flex-wrap gap-2">
                {compositions.map((c) => (
                  <Chip key={c.slug} name={`${id}-comp`} checked={comp === c.slug} onChange={() => choose(c.slug)}>
                    {c.name}
                  </Chip>
                ))}
              </div>
            </Group>

            <Group legend="Pigmento">
              <div className="grid grid-cols-5 gap-2">
                {PALETTE_IDS.map((p) => (
                  <label key={p} className="group flex cursor-pointer flex-col items-center gap-2 text-center" data-cursor="off">
                    <input type="radio" name={`${id}-pal`} className="peer sr-only" checked={settings.palette === p} onChange={() => set('palette', p as PaletteId)} />
                    <span
                      aria-hidden
                      className="h-9 w-9 rounded-full ring-1 ring-line ring-offset-2 ring-offset-ink-2 transition-[box-shadow,transform] duration-500 group-hover:scale-105 peer-checked:ring-bone peer-focus-visible:ring-2 peer-focus-visible:ring-bone"
                      style={{
                        background: `conic-gradient(from 210deg, ${PALETTES[p].colors.join(', ')}, ${PALETTES[p].colors[0]})`,
                      }}
                    />
                    <span className="text-[11px] leading-tight text-ash peer-checked:text-bone">{PALETTES[p].name}</span>
                  </label>
                ))}
              </div>
            </Group>

            {support !== 'none' && (
              <>
                <Group legend="Textura" hint={TEXTURES[settings.texture].hint}>
                  <div className="grid grid-cols-2 gap-2">
                    {TEXTURE_IDS.map((t) => (
                      <Chip key={t} name={`${id}-tex`} checked={settings.texture === t} onChange={() => set('texture', t as TextureId)}>
                        {TEXTURES[t].name}
                      </Chip>
                    ))}
                  </div>
                </Group>

                <Group legend="Luz">
                  <Range label="Ángulo" value={settings.angle} min={0} max={360} step={5} unit="°" onChange={(v) => set('angle', v)} />
                  <Range label="Intensidad" value={Math.round(settings.light * 100)} min={20} max={150} step={5} unit="%" onChange={(v) => set('light', v / 100)} />
                </Group>

                <Group legend="Forma">
                  <Range label="Turbulencia" value={Math.round(settings.turbulence * 100)} min={0} max={100} step={5} unit="%" onChange={(v) => set('turbulence', v / 100)} />
                </Group>
              </>
            )}

            <div className="flex flex-wrap gap-2 border-t border-line pt-5">
              {support !== 'none' && (
                <>
                  <button type="button" className="btn btn-line basis-full whitespace-nowrap" onClick={() => setPulseKey((n) => n + 1)}>
                    <span>Soltar pigmento</span>
                  </button>
                  {!reduced && (
                    <button type="button" className="btn btn-ghost flex-1 px-4!" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
                      <span>{paused ? 'Reanudar' : 'Pausar'}</span>
                    </button>
                  )}
                </>
              )}
              <button type="button" className="btn btn-ghost flex-1 px-4!" onClick={() => choose(comp)}>
                <span>Restablecer</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* De la luz a la piel */}
      <section className="wrap py-20 md:py-32" aria-labelledby={`${id}-piel`}>
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-5">
            <p className="label mb-6 text-ash">De la luz a la piel · {compName}</p>
            <h2 id={`${id}-piel`} className="display text-[clamp(2.6rem,5.5vw,5.5rem)]">
              Lleva esta materia <span className="display-italic">a tu pieza.</span>
            </h2>
            <p className="mt-8 max-w-md leading-relaxed text-bone-2">{COMPOSITIONS[comp]?.idea}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={quoteHref} className="btn btn-solid group" data-magnetic>
                <span>Diseñar en {compName}</span>
                <ArrowSwap />
              </Link>
              <Link href={`/estilos?estilo=${comp}`} className="btn btn-line">
                <span>Conocer el estilo</span>
              </Link>
            </div>
            <p className="mt-10 max-w-md text-sm leading-relaxed text-ash">
              El Ink Lab es una pieza para explorar color, luz y textura. No es un diseño de tatuaje ni una simulación sobre piel: tu diseño lo dibuja el artista a partir de tu idea.
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">{works[comp]}</div>
        </div>
      </section>
    </div>
  );
}

function Group({ legend, hint, children }: { legend: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-2.5">
      <legend className="label mb-2.5 text-ash">{legend}</legend>
      {children}
      {hint && <p className="text-xs leading-relaxed text-ash">{hint}</p>}
    </fieldset>
  );
}

function Chip({ name, checked, onChange, children }: { name: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className="choice cursor-pointer px-3.5! py-2! text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-bone">
      <input type="radio" name={name} className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  );
}

function Range({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm text-bone-2">
          {label}
        </label>
        <output htmlFor={id} className="index text-ash">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={
          {
            '--p': `${((value - min) / (max - min)) * 100}%`,
          } as React.CSSProperties
        }
      />
    </div>
  );
}

/** Póster estático: mancha de pigmento con la paleta activa (carga, sin WebGL). */
function Poster({ palette, hidden, still }: { palette: PaletteId; hidden: boolean; still: boolean }) {
  const [a, b, c] = PALETTES[palette].colors;
  return (
    <div aria-hidden className={cn('absolute inset-0 flex items-center justify-center transition-opacity duration-1000 lg:pr-[26vw]', hidden && 'opacity-0')}>
      <div
        className={cn('aspect-square w-[min(78vw,62svh)] opacity-90 blur-[2px]', !still && 'animate-[spin_60s_linear_infinite]')}
        style={{
          background: `radial-gradient(circle at 35% 30%, ${c}, transparent 55%), radial-gradient(circle at 70% 70%, ${b}, transparent 60%), ${a}`,
          maskImage: INK_BLOB,
          WebkitMaskImage: INK_BLOB,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          maskPosition: 'center',
          WebkitMaskPosition: 'center',
        }}
      />
    </div>
  );
}
