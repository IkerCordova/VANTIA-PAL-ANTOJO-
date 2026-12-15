'use client';

import { startTransition, useActionState, useCallback, useEffect, useRef, useState } from 'react';
import { savePricing } from '@/app/actions/admin/studio';
import { Icon } from '@/components/ui/Icon';
import { BODY_ZONE_LABEL, COLOR_LABEL, COMPLEXITY_LABEL, SIZE_LABEL } from '@/lib/labels';
import { estimateQuote, formatHours, formatMoney, type PricingConfig } from '@/lib/pricing/engine';
import { pricingFromForm } from '@/lib/pricing/form';
import { BODY_ZONES, COLOR_MODES, COMPLEXITIES, SIZE_TIERS, type BodyZone, type ColorMode, type Complexity, type SizeTier } from '@/lib/types';
import { cn } from '@/lib/cn';

type Opt = { id: string; name: string };

const DEFAULT_CM: Record<SizeTier, number | null> = { small: 8, medium: 15, large: 25, xlarge: null };

function Num({ name, label, value, step = 'any', suffix, hint, className }: { name: string; label: string; value: number | null | undefined; step?: string; suffix?: string; hint?: string; className?: string }) {
  return (
    <label className={cn('flex min-w-0 flex-col', className)}>
      <span className="label text-ash">{label}</span>
      <span className="flex items-baseline gap-2">
        <input name={name} inputMode="decimal" step={step} defaultValue={value ?? ''} className="field min-w-0 tabular-nums" />
        {suffix && <span className="text-xs text-ash">{suffix}</span>}
      </span>
      {hint && <span className="mt-2 text-xs text-ash">{hint}</span>}
    </label>
  );
}

function MultGrid<K extends string>({ title, hint, prefix, keys, labels, values }: { title: string; hint: string; prefix: string; keys: readonly K[]; labels: Record<K, string>; values: Partial<Record<K, number>> }) {
  return (
    <fieldset className="border-t border-line pt-6">
      <legend className="sr-only">{title}</legend>
      <p className="font-display text-xl">{title}</p>
      <p className="mt-1 text-xs text-ash">{hint}</p>
      <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 xl:grid-cols-4">
        {keys.map((k) => (
          <Num key={k} name={`${prefix}${k}`} label={labels[k]} value={values[k] ?? 1} suffix="×" />
        ))}
      </div>
    </fieldset>
  );
}

export function PricingEditor({ initial, currency, styles, artists }: { initial: PricingConfig; currency: string; styles: Opt[]; artists: Opt[] }) {
  const [state, run, pending] = useActionState(savePricing, null);
  const form = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<{ config: PricingConfig | null; errors: string[] }>({ config: initial, errors: [] });
  const [sample, setSample] = useState<{ zone: BodyZone; color: ColorMode; style: string; artist: string }>({ zone: 'forearm', color: 'black_grey', style: '', artist: '' });
  const [dirty, setDirty] = useState(false);

  const recompute = useCallback(() => {
    if (!form.current) return;
    const r = pricingFromForm(new FormData(form.current), currency, { styles: styles.map((s) => s.id), artists: artists.map((a) => a.id) });
    setPreview(r.ok ? { config: r.config, errors: [] } : { config: null, errors: r.errors });
  }, [currency, styles, artists]);

  useEffect(() => {
    if (state?.ok) setDirty(false);
  }, [state]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const tier = (t: SizeTier) => initial.size_tiers.find((x) => x.tier === t);
  const money = (n: number) => formatMoney(n, currency);

  return (
    <div className="grid gap-12 xl:grid-cols-[1fr_24rem]">
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => run(fd));
        }}
        onChange={() => {
          setDirty(true);
          recompute();
        }}
        className="grid min-w-0 gap-10"
        aria-busy={pending}
      >
        <fieldset className="grid gap-6">
          <legend className="font-display text-2xl">Tarifa por tamaño</legend>
          <p className="-mt-2 text-sm leading-relaxed text-ash">
            Activa cada tamaño que el estudio cotiza y captura su rango base ({currency}) para una pieza sencilla a una tinta. “Hasta cm” es el lado mayor: así el cotizador asigna el tamaño cuando el cliente escribe medidas. Deja el precio vacío para cobrar ese tamaño por sesión.
          </p>
          <div className="grid gap-4">
            {SIZE_TIERS.map((t) => {
              const row = tier(t);
              return (
                <div key={t} className="grid gap-x-5 gap-y-3 border border-line p-5 sm:grid-cols-[9rem_repeat(5,minmax(0,1fr))]">
                  <label className="flex items-center gap-3 self-center">
                    <input type="checkbox" name={`tier_${t}_on`} defaultChecked={Boolean(row)} className="h-4 w-4 accent-[var(--color-bone)]" />
                    <span>{SIZE_LABEL[t]}</span>
                  </label>
                  <Num name={`tier_${t}_max_cm`} label="Hasta cm" value={row ? row.max_cm : DEFAULT_CM[t]} hint={t === 'xlarge' ? 'Vacío = sin límite' : undefined} />
                  <Num name={`tier_${t}_min`} label="Desde" value={row?.min} />
                  <Num name={`tier_${t}_max`} label="Hasta" value={row?.max} />
                  <Num name={`tier_${t}_hmin`} label="Horas mín." value={row?.hours_min} />
                  <Num name={`tier_${t}_hmax`} label="Horas máx." value={row?.hours_max} />
                </div>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <legend className="mb-6 font-display text-2xl">Reglas generales</legend>
          <Num name="minimum_price" label={`Mínimo del estudio (${currency})`} value={initial.minimum_price} hint="Ningún rango baja de aquí." />
          <Num name="rounding" label="Redondear a" value={initial.rounding} hint="Ej. 100 o 500." />
          <Num name="session_rate" label={`Sesión completa (${currency})`} value={initial.session_rate} hint="Para piezas por sesión." />
          <Num name="session_hours" label="Horas por sesión" value={initial.session_hours} />
        </fieldset>

        <div className="grid gap-8">
          <p className="text-sm leading-relaxed text-ash">Los multiplicadores ajustan la tarifa base: 1 = sin cambio, 1.3 = 30 % más, 0.9 = 10 % menos. La complejidad y el color también ajustan las horas estimadas.</p>
          <MultGrid title="Complejidad" hint="Cuánto pesa el nivel de detalle." prefix="cx_" keys={COMPLEXITIES} labels={COMPLEXITY_LABEL} values={initial.complexity} />
          <MultGrid title="Color" hint="Tinta negra, blackwork o color completo." prefix="col_" keys={COLOR_MODES} labels={COLOR_LABEL} values={initial.color} />
          <MultGrid title="Zona del cuerpo" hint="Zonas más difíciles de tatuar." prefix="zone_" keys={BODY_ZONES} labels={BODY_ZONE_LABEL} values={initial.zone} />
          <MultGrid
            title="Estilo"
            hint="Solo si algún estilo cuesta distinto."
            prefix="sty_"
            keys={styles.map((s) => s.id)}
            labels={Object.fromEntries(styles.map((s) => [s.id, s.name]))}
            values={initial.style}
          />
          {artists.length > 1 && (
            <MultGrid title="Artista" hint="Tarifa relativa de cada artista." prefix="art_" keys={artists.map((a) => a.id)} labels={Object.fromEntries(artists.map((a) => [a.id, a.name]))} values={initial.artist} />
          )}
        </div>

        <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-4 border-t border-line bg-ink/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
          <button type="submit" disabled={pending} className="btn btn-solid">
            {pending ? 'Guardando…' : 'Guardar tarifas'}
          </button>
          {dirty && !pending && <span className="text-xs text-ash">Cambios sin guardar</span>}
          {state?.message && (
            <p role={state.ok ? 'status' : 'alert'} className="flex items-center gap-2 text-sm text-bone-2">
              <Icon name={state.ok ? 'check' : 'alert'} size={14} /> {state.message}
            </p>
          )}
          {state?.errors && (
            <ul className="w-full text-sm text-bone" role="alert">
              {Object.values(state.errors).map((e, i) => (
                <li key={i}>· {e}</li>
              ))}
            </ul>
          )}
        </div>
      </form>

      <aside aria-label="Vista previa" className="xl:sticky xl:top-8 xl:self-start">
        <div className="border border-line p-6">
          <p className="label text-ash">Vista previa del cotizador</p>
          <p className="mt-2 text-xs leading-relaxed text-ash">Se recalcula mientras escribes, con la misma fórmula que verá el cliente.</p>
          <div className="mt-6 grid grid-cols-2 gap-4">
            <label className="flex flex-col">
              <span className="label text-ash">Zona</span>
              <select value={sample.zone} onChange={(e) => setSample({ ...sample, zone: e.target.value as BodyZone })} className="field bg-ink py-2 text-sm [color-scheme:dark]">
                {BODY_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {BODY_ZONE_LABEL[z]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col">
              <span className="label text-ash">Color</span>
              <select value={sample.color} onChange={(e) => setSample({ ...sample, color: e.target.value as ColorMode })} className="field bg-ink py-2 text-sm [color-scheme:dark]">
                {COLOR_MODES.map((c) => (
                  <option key={c} value={c}>
                    {COLOR_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col">
              <span className="label text-ash">Estilo</span>
              <select value={sample.style} onChange={(e) => setSample({ ...sample, style: e.target.value })} className="field bg-ink py-2 text-sm [color-scheme:dark]">
                <option value="">Sin estilo</option>
                {styles.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            {artists.length > 1 && (
              <label className="flex flex-col">
                <span className="label text-ash">Artista</span>
                <select value={sample.artist} onChange={(e) => setSample({ ...sample, artist: e.target.value })} className="field bg-ink py-2 text-sm [color-scheme:dark]">
                  <option value="">Sin preferencia</option>
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {preview.errors.length > 0 ? (
            <ul className="mt-6 grid gap-1 border-t border-line pt-4 text-sm text-bone" role="status">
              {preview.errors.map((e, i) => (
                <li key={i}>· {e}</li>
              ))}
            </ul>
          ) : !preview.config?.size_tiers.length ? (
            <p className="mt-6 border-t border-line pt-4 text-sm leading-relaxed text-bone-2">Sin tamaños activos, el cotizador no muestra precios: indica “cotización personalizada” y el estudio responde a mano.</p>
          ) : (
            <table className="mt-6 w-full border-t border-line text-left text-sm">
              <caption className="sr-only">Rangos por tamaño y complejidad</caption>
              <thead>
                <tr className="label text-ash">
                  <th scope="col" className="py-3 font-normal">
                    Tamaño
                  </th>
                  <th scope="col" className="py-3 font-normal">
                    {COMPLEXITY_LABEL.minimal}
                  </th>
                  <th scope="col" className="py-3 text-right font-normal">
                    {COMPLEXITY_LABEL.high}
                  </th>
                </tr>
              </thead>
              <tbody>
                {SIZE_TIERS.filter((t) => preview.config!.size_tiers.some((x) => x.tier === t)).map((t) => {
                  const cell = (c: Complexity) => {
                    const e = estimateQuote({ styleId: sample.style || null, zone: sample.zone, size: t, complexity: c, color: sample.color, artistId: sample.artist || null }, preview.config!);
                    if (e.kind !== 'estimate') return { range: '—', hours: '' };
                    return { range: e.min != null && e.max != null ? `${money(e.min)}–${money(e.max)}` : 'Por sesión', hours: `${formatHours(e.hoursMin, e.hoursMax)}${e.perSession ? ' · por sesión' : ''}` };
                  };
                  const lo = cell('minimal');
                  const hi = cell('high');
                  return (
                    <tr key={t} className="border-t border-line align-top">
                      <th scope="row" className="py-3 pr-2 font-normal text-bone-2">
                        {SIZE_LABEL[t]}
                      </th>
                      <td className="py-3 pr-2 tabular-nums">
                        {lo.range}
                        <span className="block text-xs text-ash">{lo.hours}</span>
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        {hi.range}
                        <span className="block text-xs text-ash">{hi.hours}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          <p className="mt-6 text-xs leading-relaxed text-ash">El cliente siempre ve el rango como estimación preliminar; el precio final lo define el artista al revisar la idea.</p>
        </div>
      </aside>
    </div>
  );
}
