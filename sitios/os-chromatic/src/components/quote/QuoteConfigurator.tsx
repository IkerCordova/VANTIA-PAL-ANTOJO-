'use client';

import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { submitQuote } from '@/app/actions/quote';
import { getLenis } from '@/components/motion/Motion';
import { Field, FormNotice, Honeypot } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Turnstile } from '@/components/ui/Turnstile';
import { cn } from '@/lib/cn';
import { BODY_ZONE_LABEL, COLOR_HINT, COLOR_LABEL, COMPLEXITY_HINT, COMPLEXITY_LABEL, SIZE_HINT, SIZE_LABEL } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import { type PricingConfig, type QuoteEstimate, estimateQuote, formatHours, formatMoney, tierFromCm } from '@/lib/pricing/engine';
import { type QuoteSummaryInput, estimateText, summaryRows, whatsappQuoteText } from '@/lib/quote/summary';
import { BODY_ZONES, COLOR_MODES, COMPLEXITIES, SIZE_TIERS, type Artist, type BodyZone, type ColorMode, type Complexity, type Location, type MediaRef, type SizeTier, type StudioSettings, type TattooStyle } from '@/lib/types';
import { fieldErrors, quoteSchema } from '@/lib/validation';
import { ReferenceUploader, type RefItem } from './ReferenceUploader';

/* ── Tipos ─────────────────────────────────────────────────────────────── */

interface Draft {
  styleId?: string;
  zone?: BodyZone;
  zoneOther: string;
  size?: SizeTier;
  widthCm: string;
  heightCm: string;
  complexity?: Complexity;
  color?: ColorMode;
  artistId?: string;
  locationId?: string;
  preferredDate: string;
  flexibleDates: boolean;
  budgetMin: string;
  budgetMax: string;
  noBudget: boolean;
  description: string;
  referenceWork: string | null;
  name: string;
  email: string;
  phone: string;
  instagram: string;
  adult: boolean;
  consent: boolean;
}

const NONE = 'none';
const ANY = 'any';
const STORAGE_KEY = 'oc-quote-draft-v1';

const EMPTY: Draft = {
  zoneOther: '',
  widthCm: '',
  heightCm: '',
  preferredDate: '',
  flexibleDates: true,
  budgetMin: '',
  budgetMax: '',
  noBudget: false,
  description: '',
  referenceWork: null,
  name: '',
  email: '',
  phone: '',
  instagram: '',
  adult: false,
  consent: false,
};

export interface QuoteCatalog {
  settings: StudioSettings;
  pricing: PricingConfig;
  styles: (TattooStyle & { thumb: MediaRef | null })[];
  artists: Artist[];
  locations: Location[];
  colorSamples: Partial<Record<ColorMode, MediaRef>>;
  referenceWork: { slug: string; title: string; image: MediaRef } | null;
  uploadsEnabled: boolean;
  initial: Partial<Pick<Draft, 'styleId' | 'artistId' | 'color' | 'zone'>>;
}

const STEPS = [
  { id: 'estilo', short: 'Estilo', title: ['¿Qué ', 'estilo', ' buscas?'] },
  { id: 'zona', short: 'Zona', title: ['¿En qué parte ', 'del cuerpo', '?'] },
  { id: 'tamano', short: 'Tamaño', title: ['¿De qué ', 'tamaño', ' la imaginas?'] },
  { id: 'detalle', short: 'Detalle', title: ['¿Cuánto ', 'detalle', ' lleva?'] },
  { id: 'color', short: 'Color', title: ['¿Color ', 'o negro', '?'] },
  { id: 'artista', short: 'Artista', title: ['¿Con quién ', 'y dónde', '?'] },
  { id: 'fecha', short: 'Fecha', title: ['¿Para ', 'cuándo', '?'] },
  { id: 'presupuesto', short: 'Presupuesto', title: ['Tu ', 'presupuesto', ''] },
  { id: 'idea', short: 'Idea', title: ['Cuéntanos ', 'tu idea', ''] },
  { id: 'referencias', short: 'Referencias', title: ['Tus ', 'referencias', ''] },
  { id: 'revision', short: 'Envío', title: ['Revisa ', 'y envía', ''] },
] as const;
const LAST = STEPS.length - 1;

const num = (v: string) => {
  const n = Number(v.replace(/[^\d.]/g, ''));
  return v.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

const todayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/* ── Componente ────────────────────────────────────────────────────────── */

export function QuoteConfigurator({ catalog }: { catalog: QuoteCatalog }) {
  const { settings, pricing, styles, artists, locations } = catalog;
  const reduce = useReducedMotion();
  const soloArtist = artists.length === 1 ? artists[0] : null;

  const [d, setD] = useState<Draft>(() => ({
    ...EMPTY,
    artistId: soloArtist?.id,
    referenceWork: catalog.referenceWork?.slug ?? null,
    ...catalog.initial,
  }));
  const [refs, setRefs] = useState<RefItem[]>([]);
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [dir, setDir] = useState(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ kind: 'ok'; code: string; emailed: boolean } | { kind: 'error'; message: string; code: string } | null>(null);
  const [pending, start] = useTransition();
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(Date.now());
  const turnstile = useRef<string | undefined>(undefined);
  const restored = useRef(false);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((p) => ({ ...p, [k]: v }));
    setStepError(null);
  };

  // Borrador local: si recargas, no pierdes lo que llevabas (sin datos de consentimiento).
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as { d: Draft; step: number };
        setD((p) => ({ ...p, ...saved.d, ...catalog.initial, referenceWork: catalog.referenceWork?.slug ?? saved.d.referenceWork, adult: false, consent: false }));
        setStep(Math.min(saved.step, LAST));
        setVisited(Math.min(saved.step, LAST));
      }
    } catch {}
  }, [catalog.initial, catalog.referenceWork]);
  useEffect(() => {
    if (!restored.current || result?.kind === 'ok') return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ d: { ...d, adult: false, consent: false }, step }));
    } catch {}
  }, [d, step, result]);

  const styleName = d.styleId && d.styleId !== NONE ? styles.find((s) => s.id === d.styleId)?.name ?? null : null;
  const artist = d.artistId && d.artistId !== ANY ? artists.find((a) => a.id === d.artistId) ?? null : null;
  const location = d.locationId && d.locationId !== ANY ? locations.find((l) => l.id === d.locationId) ?? null : null;
  const widthCm = num(d.widthCm);
  const heightCm = num(d.heightCm);
  const cmTier = tierFromCm(pricing, widthCm, heightCm);

  const estimate: QuoteEstimate | null = useMemo(() => {
    if (!d.zone || !d.size || !d.complexity || !d.color) return null;
    return estimateQuote(
      { styleId: styleName ? d.styleId! : null, zone: d.zone, size: d.size, widthCm, heightCm, complexity: d.complexity, color: d.color, artistId: artist?.id ?? null },
      pricing,
      { style: styleName ?? undefined, artist: artist?.name },
    );
  }, [d.zone, d.size, d.complexity, d.color, d.styleId, styleName, widthCm, heightCm, artist, pricing]);

  const summary: QuoteSummaryInput | null =
    d.zone && d.size && d.complexity && d.color
      ? {
          styleName,
          zone: d.zone,
          zoneOther: d.zoneOther,
          size: d.size,
          widthCm,
          heightCm,
          complexity: d.complexity,
          color: d.color,
          artistName: artist?.name ?? null,
          locationName: location?.name ?? null,
          preferredDate: d.preferredDate || null,
          flexibleDates: d.flexibleDates,
          budgetMin: d.noBudget ? null : num(d.budgetMin),
          budgetMax: d.noBudget ? null : num(d.budgetMax),
          description: d.description.trim(),
          referenceCount: refs.filter((r) => r.status === 'done').length,
          referenceWork: catalog.referenceWork && d.referenceWork ? catalog.referenceWork.title : null,
        }
      : null;

  function validate(i: number): string | null {
    switch (STEPS[i].id) {
      case 'estilo':
        return d.styleId ? null : 'Elige un estilo o la opción “Aún no lo sé”.';
      case 'zona':
        if (!d.zone) return 'Elige una zona.';
        return d.zone === 'other' && d.zoneOther.trim().length < 2 ? 'Escribe en qué zona.' : null;
      case 'tamano':
        return d.size ? null : 'Elige un tamaño aproximado.';
      case 'detalle':
        return d.complexity ? null : 'Elige el nivel de detalle.';
      case 'color':
        return d.color ? null : 'Elige color o negro.';
      case 'artista':
        if (!d.artistId) return 'Elige artista o “Sin preferencia”.';
        return locations.length > 1 && !d.locationId ? 'Elige una sede o “Cualquiera”.' : null;
      case 'presupuesto': {
        const a = num(d.budgetMin);
        const b = num(d.budgetMax);
        return !d.noBudget && a != null && b != null && b < a ? 'El máximo debe ser mayor al mínimo.' : null;
      }
      case 'idea':
        return d.description.trim().length >= 10 ? null : 'Describe tu idea con al menos 10 caracteres.';
      case 'referencias':
        return refs.some((r) => r.status === 'uploading') ? 'Espera a que terminen de subir tus imágenes.' : null;
      default:
        return null;
    }
  }

  const go = (to: number) => {
    if (to > step) {
      for (let i = step; i < to; i++) {
        const err = validate(i);
        if (err) {
          setStep(i);
          setStepError(err);
          return;
        }
      }
    }
    setDir(to > step ? 1 : -1);
    setStepError(null);
    setStep(to);
    setVisited((v) => Math.max(v, to));
    const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 96;
    if (window.scrollY > top) {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 0.8 });
      else window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current !== step) heading.current?.focus({ preventScroll: true });
    lastStep.current = step;
  }, [step]);

  const payload = () => ({
    styleId: styleName ? d.styleId! : null,
    zone: d.zone,
    zoneOther: d.zoneOther,
    size: cmTier ?? d.size,
    widthCm,
    heightCm,
    complexity: d.complexity,
    color: d.color,
    artistId: artist?.id ?? null,
    locationId: location?.id ?? null,
    preferredDate: d.preferredDate || null,
    flexibleDates: d.flexibleDates,
    budgetMin: d.noBudget ? null : num(d.budgetMin),
    budgetMax: d.noBudget ? null : num(d.budgetMax),
    description: d.description,
    references: refs.filter((r) => r.status === 'done' && r.path).map((r) => r.path!),
    referenceWork: d.referenceWork,
    name: d.name,
    email: d.email,
    phone: d.phone,
    instagram: d.instagram,
    adult: d.adult,
    consent: d.consent,
  });

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    for (let i = 0; i < LAST; i++) {
      const err = validate(i);
      if (err) {
        go(i);
        setStepError(err);
        return;
      }
    }
    const data = payload();
    const local = quoteSchema.safeParse(data);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      return;
    }
    setErrors({});
    const trap = String(new FormData(e.currentTarget).get('website') ?? '');
    start(async () => {
      const res = await submitQuote(data, { trap, startedAt: startedAt.current, turnstile: turnstile.current });
      if (res.ok) {
        setResult({ kind: 'ok', code: res.code, emailed: res.emailed });
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch {}
        const lenis = getLenis();
        const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 96;
        if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 0.8 });
        else window.scrollTo({ top });
      } else {
        setErrors(res.fields ?? {});
        setResult({ kind: 'error', message: res.message, code: res.code });
      }
    });
  };

  const est = estimateText(estimate, settings.show_estimates);
  const waText = summary ? whatsappQuoteText(summary, { code: result?.kind === 'ok' ? result.code : undefined, estimate: est, currency: settings.currency }) : undefined;
  const wa = whatsappLink(settings, waText);

  /* ── Resultado ──────────────────────────────────────────────────────── */
  if (result?.kind === 'ok') {
    return (
      <div ref={root} className="wrap pb-28">
        <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="grid gap-12 border-t border-line pt-12 lg:grid-cols-12" role="status">
          <div className="lg:col-span-7">
            <p className="label mb-6 flex items-center gap-3 text-ash">
              <Icon name="check" size={16} /> Solicitud recibida
            </p>
            <p className="display whitespace-nowrap text-[clamp(2.8rem,8.4vw,8.5rem)] leading-[0.85] tracking-tight">{result.code}</p>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-bone-2">
              Guarda este folio.{' '}
              {result.emailed ? (
                <>
                  Te enviamos una copia a <span className="text-bone">{d.email}</span>.{' '}
                </>
              ) : null}
              El artista revisará tu idea y te responderá con una propuesta y el precio final. Si quieres agilizarlo, envía el folio por WhatsApp.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-solid">
                  <Icon name="whatsapp" size={16} /> Continuar por WhatsApp
                </a>
              )}
              <Link href={`/reservar?cotizacion=${result.code}`} className="btn btn-line">
                Reservar una sesión
              </Link>
            </div>
          </div>
          {summary && (
            <dl className="grid content-start gap-px self-start border-y border-line lg:col-span-4 lg:col-start-9">
              {summaryRows(summary, settings.currency).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 border-b border-line py-3 last:border-0">
                  <dt className="label text-ash">{k}</dt>
                  <dd className="text-right text-sm text-bone-2">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </motion.div>
      </div>
    );
  }

  /* ── Pasos ──────────────────────────────────────────────────────────── */
  const current = STEPS[step];

  return (
    <div ref={root} className="wrap grid gap-14 pb-28 lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 lg:col-span-8">
        {/* Progreso */}
        <nav aria-label="Pasos de la cotización" className="mb-12">
          <div className="mb-4 flex items-baseline justify-between lg:hidden">
            <span className="label text-ash">
              {step < LAST ? `Paso ${String(step + 1).padStart(2, '0')} / ${LAST}` : 'Último paso'}
            </span>
            <span className="label text-bone">{current.short}</span>
          </div>
          <div className="h-px w-full bg-line lg:hidden">
            <motion.div className="h-px origin-left bg-bone" animate={{ scaleX: (step + 1) / STEPS.length }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} />
          </div>
          <ol className="hidden gap-1.5 lg:flex">
            {STEPS.map((s, i) => (
              <li key={s.id} className={cn('min-w-0 transition-[flex-grow] duration-700 ease-[var(--ease-luxe)]', i === step ? 'flex-[3]' : 'flex-1')}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  disabled={i > visited}
                  aria-current={i === step ? 'step' : undefined}
                  aria-label={`${i < LAST ? `Paso ${i + 1}: ` : ''}${s.short}`}
                  className={cn('group w-full text-left disabled:cursor-default', i > visited && 'opacity-40')}
                >
                  <span className={cn('block h-px transition-colors duration-500', i <= step ? 'bg-bone' : 'bg-line')} />
                  <span className={cn('label mt-3 block whitespace-nowrap transition-colors', i === step ? 'text-bone' : 'text-ash group-enabled:group-hover:text-bone')}>
                    {i < LAST ? String(i + 1).padStart(2, '0') : '✓'}
                    {i === step && <span className="ml-2">{s.short}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <form onSubmit={onSubmit} noValidate aria-busy={pending}>
          <Honeypot />
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.section
              key={current.id}
              custom={dir}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -30 }}
              transition={{ duration: reduce ? 0.15 : 0.55, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="quote-step-title"
            >
              <h2 id="quote-step-title" ref={heading} tabIndex={-1} className="display mb-10 text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.95] outline-none focus-visible:outline-none">
                {current.title[0]}
                <span className="display-italic">{current.title[1]}</span>
                {current.title[2]}
              </h2>
              {renderStep()}
            </motion.section>
          </AnimatePresence>

          {stepError && (
            <p role="alert" className="mt-8 flex items-center gap-2 text-bone">
              <Icon name="alert" size={16} /> {stepError}
            </p>
          )}

          <div className="mt-12 flex items-center justify-between gap-4 border-t border-line pt-8">
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className="btn btn-line disabled:invisible">
              <Icon name="arrowLeft" size={16} /> Atrás
            </button>
            {step < LAST ? (
              <button type="button" onClick={() => go(step + 1)} className="btn btn-solid">
                {step === LAST - 1 ? 'Revisar' : 'Siguiente'} <Icon name="arrow" size={16} />
              </button>
            ) : (
              <button type="submit" className="btn btn-solid" disabled={pending}>
                {pending ? 'Enviando…' : 'Enviar solicitud'} <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Resumen en vivo */}
      <aside className="self-start lg:sticky lg:top-28 lg:col-span-4" aria-label="Resumen de tu pieza">
        <EstimatePanel estimate={estimate} settings={settings} summary={summary} styleName={styleName} d={d} cmTier={cmTier} />
      </aside>
    </div>
  );

  /* ── Contenido de cada paso ─────────────────────────────────────────── */
  function renderStep() {
    switch (current.id) {
      case 'estilo':
        return (
          <Choices
            label="Estilo"
            value={d.styleId}
            onChange={(v) => set('styleId', v)}
            className="grid-cols-2 sm:grid-cols-3"
            options={[
              ...styles.map((s) => ({
                value: s.id,
                label: s.name,
                hint: s.summary,
                media: s.thumb,
              })),
              { value: NONE, label: 'Aún no lo sé', hint: 'El artista te propone el estilo según tu idea.' },
            ]}
          />
        );
      case 'zona':
        return (
          <>
            <Choices label="Zona del cuerpo" value={d.zone} onChange={(v) => set('zone', v)} className="grid-cols-2 sm:grid-cols-3 xl:grid-cols-5" options={BODY_ZONES.map((z) => ({ value: z, label: BODY_ZONE_LABEL[z] }))} />
            {d.zone === 'other' && <Field className="mt-8 max-w-md" label="¿En qué zona?" name="zoneOther" value={d.zoneOther} onChange={(e) => set('zoneOther', e.currentTarget.value)} maxLength={120} autoFocus />}
            <p className="mt-8 max-w-xl text-sm leading-relaxed text-ash">La zona cambia el tiempo de trabajo: hay áreas con más movimiento, piel más delgada o mayor sensibilidad.</p>
          </>
        );
      case 'tamano':
        return (
          <>
            <Choices label="Tamaño" value={d.size} onChange={(v) => set('size', v)} className="sm:grid-cols-2" options={SIZE_TIERS.map((t) => ({ value: t, label: SIZE_LABEL[t], hint: SIZE_HINT[t], aside: <SizeGlyph tier={t} /> }))} />
            <fieldset className="mt-10 border-t border-line pt-8">
              <legend className="label mb-6 text-ash">Medidas aproximadas (opcional)</legend>
              <div className="grid max-w-md grid-cols-2 gap-6">
                <Field label="Ancho (cm)" name="widthCm" inputMode="decimal" value={d.widthCm} onChange={(e) => set('widthCm', e.currentTarget.value.replace(/[^\d.,]/g, '').replace(',', '.'))} />
                <Field label="Alto (cm)" name="heightCm" inputMode="decimal" value={d.heightCm} onChange={(e) => set('heightCm', e.currentTarget.value.replace(/[^\d.,]/g, '').replace(',', '.'))} />
              </div>
              {cmTier && cmTier !== d.size && (
                <p className="mt-6 flex flex-wrap items-center gap-3 text-sm text-bone-2" role="status">
                  Con esas medidas la pieza se considera <span className="text-bone">{SIZE_LABEL[cmTier]}</span>.
                  <button type="button" className="link text-bone" onClick={() => set('size', cmTier)}>
                    Usar {SIZE_LABEL[cmTier].toLowerCase()}
                  </button>
                </p>
              )}
            </fieldset>
          </>
        );
      case 'detalle':
        return (
          <Choices
            label="Nivel de detalle"
            value={d.complexity}
            onChange={(v) => set('complexity', v)}
            className="sm:grid-cols-2"
            options={COMPLEXITIES.map((c, i) => ({ value: c, label: COMPLEXITY_LABEL[c], hint: COMPLEXITY_HINT[c], aside: <Meter value={i + 1} max={COMPLEXITIES.length} /> }))}
          />
        );
      case 'color':
        return (
          <Choices
            label="Color"
            value={d.color}
            onChange={(v) => set('color', v)}
            className="sm:grid-cols-3"
            options={COLOR_MODES.map((c) => ({ value: c, label: COLOR_LABEL[c], hint: COLOR_HINT[c], media: catalog.colorSamples[c] ?? null }))}
          />
        );
      case 'artista':
        return (
          <div className="grid gap-12">
            {soloArtist ? (
              <div className="flex items-center gap-6 border border-line p-5">
                {soloArtist.portrait && (
                  <div className="relative h-24 w-20 shrink-0">
                    <Img media={soloArtist.portrait} sizes="80px" fill />
                  </div>
                )}
                <div>
                  <p className="label text-ash">Artista</p>
                  <p className="display mt-2 text-3xl">{soloArtist.name}</p>
                  <p className="mt-1 text-sm text-bone-2">Diseña y tatúa cada pieza del estudio.</p>
                </div>
              </div>
            ) : (
              <Choices
                label="Artista"
                value={d.artistId}
                onChange={(v) => set('artistId', v)}
                className="grid-cols-2 sm:grid-cols-3"
                options={[...artists.map((a) => ({ value: a.id, label: a.name, hint: a.artistic_name, media: a.portrait })), { value: ANY, label: 'Sin preferencia', hint: 'El estudio asigna según el estilo.' }]}
              />
            )}
            {locations.length > 1 && (
              <div>
                <p className="label mb-5 text-ash">Sede</p>
                <Choices
                  label="Sede"
                  value={d.locationId}
                  onChange={(v) => set('locationId', v)}
                  className="sm:grid-cols-3"
                  options={[...locations.map((l) => ({ value: l.id, label: l.name, hint: `${l.city}, ${l.state}` })), { value: ANY, label: 'Cualquiera', hint: 'Donde haya fecha antes.' }]}
                />
              </div>
            )}
          </div>
        );
      case 'fecha':
        return (
          <div className="grid max-w-xl gap-8">
            <Field label="Fecha ideal" name="preferredDate" type="date" min={todayKey()} value={d.preferredDate} onChange={(e) => set('preferredDate', e.currentTarget.value)} hint="Es una preferencia: la fecha real se agenda al reservar." className="[&_input]:[color-scheme:dark]" />
            <label className="flex items-center gap-3 text-bone-2">
              <input type="checkbox" checked={d.flexibleDates} onChange={(e) => set('flexibleDates', e.currentTarget.checked)} className="h-4 w-4 accent-[var(--color-bone)]" />
              Tengo flexibilidad de fechas
            </label>
            {d.preferredDate && (
              <button type="button" className="link justify-self-start text-sm text-ash" onClick={() => set('preferredDate', '')}>
                Aún no tengo fecha
              </button>
            )}
          </div>
        );
      case 'presupuesto':
        return (
          <div className="grid max-w-xl gap-8">
            <div className={cn('grid grid-cols-2 gap-6 transition-opacity', d.noBudget && 'pointer-events-none opacity-30')}>
              <Field label={`Mínimo (${settings.currency})`} name="budgetMin" inputMode="numeric" value={d.budgetMin} onChange={(e) => set('budgetMin', e.currentTarget.value.replace(/[^\d]/g, ''))} disabled={d.noBudget} />
              <Field label={`Máximo (${settings.currency})`} name="budgetMax" inputMode="numeric" value={d.budgetMax} onChange={(e) => set('budgetMax', e.currentTarget.value.replace(/[^\d]/g, ''))} disabled={d.noBudget} />
            </div>
            <label className="flex items-center gap-3 text-bone-2">
              <input type="checkbox" checked={d.noBudget} onChange={(e) => set('noBudget', e.currentTarget.checked)} className="h-4 w-4 accent-[var(--color-bone)]" />
              Prefiero que el artista me proponga
            </label>
            {!d.noBudget && estimate?.kind === 'estimate' && settings.show_estimates && estimate.min != null && num(d.budgetMax) != null && num(d.budgetMax)! < estimate.min && (
              <p className="border-l border-bone pl-4 text-sm leading-relaxed text-bone-2" role="status">
                Tu presupuesto queda por debajo del rango estimado. El artista puede proponerte ajustar tamaño o nivel de detalle para que la pieza funcione.
              </p>
            )}
          </div>
        );
      case 'idea':
        return (
          <div className="grid gap-10 lg:grid-cols-[1fr_15rem]">
            <div>
              <Field label="Descripción" name="description" textarea rows={8} value={d.description} onChange={(e) => set('description', e.currentTarget.value)} maxLength={4000} required error={errors.description} />
              <p className="mt-2 text-right font-mono text-[11px] text-ash" aria-live="polite">{d.description.length} / 4000</p>
            </div>
            <div>
              <p className="label mb-4 text-ash">Te ayuda contar</p>
              <ul className="grid gap-3 text-sm leading-relaxed text-bone-2">
                <li>Qué elementos quieres y qué significan para ti.</li>
                <li>Si cubre o se une con otro tatuaje.</li>
                <li>Qué te gusta de las referencias que subirás.</li>
                <li>Lo que no quieres ver en el diseño.</li>
              </ul>
            </div>
          </div>
        );
      case 'referencias':
        return (
          <div className="grid gap-8">
            {catalog.referenceWork && d.referenceWork && (
              <div className="flex items-center gap-5 border border-line p-4">
                <div className="relative h-20 w-16 shrink-0">
                  <Img media={catalog.referenceWork.image} sizes="64px" fill />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="label text-ash">Del portafolio</p>
                  <p className="mt-1 truncate text-lg">{catalog.referenceWork.title}</p>
                </div>
                <button type="button" onClick={() => set('referenceWork', null)} className="label link text-ash">
                  Quitar
                </button>
              </div>
            )}
            <ReferenceUploader items={refs} setItems={setRefs} enabled={catalog.uploadsEnabled} />
            <p className="max-w-xl text-sm leading-relaxed text-ash">Fotos de la zona, ideas, tatuajes que te gustan o bocetos. Son privadas: solo las ve el equipo del estudio.</p>
          </div>
        );
      case 'revision':
        return (
          <div className="grid gap-14">
            {summary && (
              <dl className="border-t border-line">
                {summaryRows(summary, settings.currency).map(([k, v], i) => (
                  <div key={k} className="grid grid-cols-[7rem_1fr_auto] items-baseline gap-4 border-b border-line py-4 sm:grid-cols-[10rem_1fr_auto]">
                    <dt className="label text-ash">{k}</dt>
                    <dd className="text-bone-2">{v}</dd>
                    <button type="button" className="label link text-ash" onClick={() => go(stepForRow(i))} aria-label={`Editar ${k}`}>
                      Editar
                    </button>
                  </div>
                ))}
                <div className="grid grid-cols-[7rem_1fr_auto] items-baseline gap-4 border-b border-line py-4 sm:grid-cols-[10rem_1fr_auto]">
                  <dt className="label text-ash">Idea</dt>
                  <dd className="line-clamp-3 text-bone-2">{summary.description}</dd>
                  <button type="button" className="label link text-ash" onClick={() => go(8)} aria-label="Editar idea">
                    Editar
                  </button>
                </div>
              </dl>
            )}
            <fieldset className="grid gap-8">
              <legend className="label mb-8 text-ash">Tus datos</legend>
              <div className="grid gap-8 sm:grid-cols-2">
                <Field label="Nombre" name="name" autoComplete="name" value={d.name} onChange={(e) => set('name', e.currentTarget.value)} error={errors.name} required />
                <Field label="Correo" name="email" type="email" autoComplete="email" value={d.email} onChange={(e) => set('email', e.currentTarget.value)} error={errors.email} required />
                <Field label="WhatsApp o teléfono" name="phone" type="tel" autoComplete="tel" value={d.phone} onChange={(e) => set('phone', e.currentTarget.value)} error={errors.phone} />
                <Field label="Instagram (opcional)" name="instagram" value={d.instagram} onChange={(e) => set('instagram', e.currentTarget.value)} error={errors.instagram} placeholder="@usuario" />
              </div>
              <label className="flex items-start gap-3 text-sm text-bone-2">
                <input type="checkbox" checked={d.adult} onChange={(e) => set('adult', e.currentTarget.checked)} className="mt-1 h-4 w-4 accent-[var(--color-bone)]" aria-invalid={Boolean(errors.adult)} />
                <span>
                  Soy mayor de 18 años.
                  {errors.adult && <span className="mt-1 block text-bone">{errors.adult}</span>}
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-bone-2">
                <input type="checkbox" checked={d.consent} onChange={(e) => set('consent', e.currentTarget.checked)} className="mt-1 h-4 w-4 accent-[var(--color-bone)]" aria-invalid={Boolean(errors.consent)} />
                <span>
                  Acepto el{' '}
                  <a href="/privacidad" target="_blank" className="link text-bone">
                    aviso de privacidad
                  </a>{' '}
                  para que el estudio revise mi solicitud.
                  {errors.consent && <span className="mt-1 block text-bone">{errors.consent}</span>}
                </span>
              </label>
              <Turnstile onToken={(t) => (turnstile.current = t)} />
            </fieldset>
            {result?.kind === 'error' && (
              <FormNotice kind="error" title="No se envió">
                {result.message}
                {(result.code === 'not_configured' || result.code === 'unavailable' || result.code === 'server') && wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-5 w-fit">
                    <Icon name="whatsapp" size={16} /> Enviar este resumen por WhatsApp
                  </a>
                )}
              </FormNotice>
            )}
          </div>
        );
    }
  }
}

/** Fila del resumen → paso donde se edita. */
function stepForRow(i: number) {
  return [0, 1, 2, 3, 4, 5, 5, 6, 7, 9][i] ?? 0;
}

/* ── Piezas ────────────────────────────────────────────────────────────── */

type Option<T extends string> = { value: T; label: string; hint?: string; media?: MediaRef | null; aside?: React.ReactNode };

function Choices<T extends string>({ label, value, onChange, options, className }: { label: string; value: T | undefined; onChange: (v: T) => void; options: Option<T>[]; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = Math.max(0, options.findIndex((o) => o.value === value));
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (i + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-3', className)}>
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={i === active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn('choice group h-full', o.media !== undefined && 'p-0')}
          >
            {o.media !== undefined && (
              <span className="relative block aspect-[4/5] w-full overflow-hidden bg-ink-2">
                {o.media ? (
                  <span className={cn('absolute inset-0 transition-[filter,transform] duration-700 ease-[var(--ease-luxe)]', checked ? 'grayscale-0' : 'grayscale group-hover:grayscale-0', 'group-hover:scale-[1.03]')}>
                    <Img media={o.media} sizes="(min-width: 1024px) 18vw, 45vw" fill />
                  </span>
                ) : (
                  <span className="absolute inset-0 grid place-items-center p-4 text-center">
                    <span className="display-italic text-[clamp(1.6rem,2.6vw,2.4rem)] leading-none text-ash/70 transition-colors group-hover:text-bone">{o.label}</span>
                  </span>
                )}
              </span>
            )}
            <span className={cn('flex items-start justify-between gap-4', o.media !== undefined && 'px-4 pb-4 pt-3')}>
              <span>
                <span className="block text-lg leading-tight">{o.label}</span>
                {o.hint && <span className="mt-1 block text-sm leading-snug text-ash">{o.hint}</span>}
              </span>
              {o.aside}
              <span className={cn('mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors', checked ? 'border-bone bg-bone text-ink' : 'border-line-2')} aria-hidden>
                {checked && <Icon name="check" size={10} />}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Meter({ value, max }: { value: number; max: number }) {
  return (
    <span className="ml-auto mt-1.5 flex gap-1" aria-hidden>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={cn('h-3 w-px', i < value ? 'bg-bone' : 'bg-line-2')} />
      ))}
    </span>
  );
}

function SizeGlyph({ tier }: { tier: SizeTier }) {
  const s = { small: 8, medium: 14, large: 22, xlarge: 30 }[tier];
  return (
    <span className="ml-auto grid h-8 w-8 shrink-0 place-items-center" aria-hidden>
      <span className="border border-bone/60" style={{ width: s, height: s * 1.25 > 32 ? 32 : s * 1.25 }} />
    </span>
  );
}

function EstimatePanel({ estimate, settings, summary, styleName, d, cmTier }: { estimate: QuoteEstimate | null; settings: StudioSettings; summary: QuoteSummaryInput | null; styleName: string | null; d: Draft; cmTier: SizeTier | null }) {
  const reduce = useReducedMotion();
  const rows: [string, string | null][] = [
    ['Estilo', d.styleId ? styleName ?? 'Por definir' : null],
    ['Zona', d.zone ? (d.zone === 'other' ? d.zoneOther || BODY_ZONE_LABEL.other : BODY_ZONE_LABEL[d.zone]) : null],
    ['Tamaño', d.size ? SIZE_LABEL[cmTier ?? d.size] : null],
    ['Detalle', d.complexity ? COMPLEXITY_LABEL[d.complexity] : null],
    ['Color', d.color ? COLOR_LABEL[d.color] : null],
  ];
  const missing = rows.filter(([, v]) => !v).map(([k]) => k.toLowerCase());
  const money = (n: number) => formatMoney(n, estimate?.kind === 'estimate' ? estimate.currency : settings.currency);

  return (
    <div className="border border-line">
      <div className="border-b border-line p-6">
        <p className="label mb-5 text-ash">Tu pieza</p>
        <dl className="grid gap-2.5">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 text-sm">
              <dt className="text-ash">{k}</dt>
              <dd className={cn('text-right', v ? 'text-bone' : 'text-ash/60')}>{v ?? '—'}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="p-6" aria-live="polite">
        <p className="label mb-5 text-ash">Estimado preliminar</p>
        {!settings.show_estimates ? (
          <p className="leading-relaxed text-bone-2">El estudio cotiza cada pieza de forma personalizada después de revisar tu idea.</p>
        ) : estimate?.kind === 'unconfigured' ? (
          <>
            <p className="display text-3xl">Cotización personalizada</p>
            <p className="mt-3 text-sm leading-relaxed text-bone-2">El estudio aún no publica tarifas de referencia. Recibirás el precio después de que el artista revise tu idea.</p>
          </>
        ) : !estimate || !summary ? (
          <p className="text-sm leading-relaxed text-bone-2">Completa {missing.join(', ')} para ver un rango.</p>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${estimate.min}-${estimate.max}-${estimate.hoursMin}`} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.35 }}>
              {estimate.min != null && estimate.max != null ? (
                <p className="display text-[2.6rem] leading-none">
                  {money(estimate.min)}
                  <span className="text-ash"> – </span>
                  <br />
                  {money(estimate.max)}
                </p>
              ) : (
                <p className="display text-3xl">Precio por sesión</p>
              )}
              <p className="mt-4 text-sm text-bone-2">
                {formatHours(estimate.hoursMin, estimate.hoursMax)} de trabajo
                {estimate.sessionsMin && estimate.sessionsMax ? ` · ${estimate.sessionsMin === estimate.sessionsMax ? `${estimate.sessionsMin} sesión${estimate.sessionsMin > 1 ? 'es' : ''}` : `${estimate.sessionsMin}–${estimate.sessionsMax} sesiones`}` : ''}
              </p>
              {estimate.factors.some((f) => f.multiplier !== 1) && (
                <ul className="mt-5 grid gap-1.5 border-t border-line pt-4 text-xs text-ash">
                  {estimate.factors
                    .filter((f) => f.multiplier !== 1)
                    .map((f) => (
                      <li key={f.label} className="flex justify-between gap-4">
                        <span>
                          {f.label}: {f.value}
                        </span>
                        <span className="font-mono">{f.multiplier > 1 ? '+' : '−'}{Math.round(Math.abs(f.multiplier - 1) * 100)}%</span>
                      </li>
                    ))}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        )}
        <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-ash">
          Estimación preliminar con base en las tarifas de referencia del estudio. El precio final lo confirma el artista al revisar tu idea, tus referencias y la zona.
        </p>
      </div>
    </div>
  );
}
