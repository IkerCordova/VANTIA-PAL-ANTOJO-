'use client';

import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createBooking } from '@/app/actions/booking';
import { getLenis } from '@/components/motion/Motion';
import { ReferenceUploader, type RefItem } from '@/components/quote/ReferenceUploader';
import { Field, FormNotice, Honeypot } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { Turnstile } from '@/components/ui/Turnstile';
import { addDays, dateKeyIn, formatDateLong, formatTime, tzLabel, weekdayOf } from '@/lib/booking/time';
import { cn } from '@/lib/cn';
import { WEEKDAY_SHORT } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import { formatMoney } from '@/lib/pricing/engine';
import type { Artist, Location, Service, StudioSettings } from '@/lib/types';
import { bookingSchema, fieldErrors } from '@/lib/validation';

export interface BookingCatalog {
  settings: StudioSettings;
  artists: Artist[];
  services: Service[];
  locations: Location[];
  /** Sedes con horario cargado por artista. */
  bookable: Record<string, string[]>;
  uploadsEnabled: boolean;
  initial: { artistId?: string; serviceId?: string; quoteCode?: string };
}

interface Day {
  date: string;
  closed: boolean;
  full: boolean;
  slots: string[];
}

const STEPS = [
  { id: 'servicio', short: 'Servicio', title: ['Elige ', 'tu sesión', ''] },
  { id: 'sede', short: 'Sede', title: ['¿En qué ', 'sede', '?'] },
  { id: 'fecha', short: 'Fecha y hora', title: ['Fecha ', 'y hora', ''] },
  { id: 'datos', short: 'Tus datos', title: ['Tus ', 'datos', ''] },
] as const;

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

function duration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}

export function BookingFlow({ catalog }: { catalog: BookingCatalog }) {
  const { settings, artists, services, locations, bookable } = catalog;
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(Date.now());
  const turnstile = useRef<string | undefined>(undefined);

  const bookableArtists = artists.filter((a) => (bookable[a.id] ?? []).length > 0);
  const [artistId, setArtistId] = useState<string | undefined>(catalog.initial.artistId ?? (bookableArtists.length === 1 ? bookableArtists[0].id : undefined));
  const [serviceId, setServiceId] = useState<string | undefined>(catalog.initial.serviceId);
  const artistLocations = useMemo(() => locations.filter((l) => artistId && (bookable[artistId] ?? []).includes(l.id)), [locations, bookable, artistId]);
  const [locationId, setLocationId] = useState<string | undefined>();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [month, setMonth] = useState<string | null>(null);
  const [days, setDays] = useState<Day[] | null>(null);
  const [window_, setWindow] = useState<{ first: string; last: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);

  const [form, setForm] = useState({ name: '', email: '', phone: '', instagram: '', description: '', quoteCode: catalog.initial.quoteCode ?? '', adult: false, consent: false });
  const [refs, setRefs] = useState<RefItem[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ kind: 'ok'; code: string; token: string; emailed: boolean } | { kind: 'error'; message: string; code: string } | null>(null);
  const [pending, start] = useTransition();

  const artist = artists.find((a) => a.id === artistId);
  const service = services.find((s) => s.id === serviceId);
  const location = locations.find((l) => l.id === locationId);
  const tz = location?.timezone ?? locations[0]?.timezone ?? 'America/Mazatlan';
  const skipSede = artistLocations.length === 1;

  useEffect(() => {
    if (skipSede) setLocationId(artistLocations[0].id);
    else if (locationId && !artistLocations.some((l) => l.id === locationId)) setLocationId(undefined);
  }, [skipSede, artistLocations, locationId]);

  // Al cambiar artista, servicio o sede se descarta el horario elegido.
  useEffect(() => {
    setSlot(null);
    setDate(null);
    setDays(null);
  }, [artistId, serviceId, locationId]);

  const fetchMonth = useCallback(
    async (m: string) => {
      if (!artistId || !serviceId || !locationId) return;
      setLoading(true);
      setLoadError(null);
      const from = `${m}-01`;
      const [y, mo] = m.split('-').map(Number);
      const to = addDays(`${mo === 12 ? y + 1 : y}-${String(mo === 12 ? 1 : mo + 1).padStart(2, '0')}-01`, -1);
      try {
        const res = await fetch(`/api/disponibilidad?${new URLSearchParams({ artist: artistId, service: serviceId, location: locationId, from, to })}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Error');
        setWindow(json.window);
        // Si la anticipación mínima deja este mes sin horarios, salta al primer mes reservable.
        const firstMonth = (json.window.first as string).slice(0, 7);
        if (firstMonth > m && !(json.days as Day[]).some((d) => d.slots.length)) {
          setMonth(firstMonth);
          return;
        }
        setDays(json.days);
        const firstOpen = (json.days as Day[]).find((d) => d.slots.length);
        setDate((cur) => (cur && (json.days as Day[]).some((d) => d.date === cur && d.slots.length) ? cur : firstOpen?.date ?? null));
      } catch (e) {
        setLoadError(e instanceof Error && e.message !== 'Error' ? e.message : 'No pudimos cargar la agenda. Intenta de nuevo.');
        setDays([]);
      } finally {
        setLoading(false);
      }
    },
    [artistId, serviceId, locationId],
  );

  useEffect(() => {
    if (STEPS[step].id !== 'fecha' || !locationId) return;
    if (!month) {
      setMonth(dateKeyIn(tz, Date.now()).slice(0, 7));
      return;
    }
    void fetchMonth(month);
  }, [step, month, locationId, tz, fetchMonth]);

  function validate(i: number) {
    switch (STEPS[i].id) {
      case 'servicio':
        if (!artistId) return 'Elige con quién quieres tatuarte.';
        return serviceId ? null : 'Elige el tipo de sesión.';
      case 'sede':
        return locationId ? null : 'Elige una sede.';
      case 'fecha':
        return slot ? null : 'Elige un día y un horario.';
      default:
        return null;
    }
  }

  const visibleSteps = STEPS.map((s, i) => ({ ...s, i })).filter((s) => !(s.id === 'sede' && skipSede));

  const go = (to: number) => {
    if (to > step) {
      for (let i = step; i < to; i++) {
        const err = validate(i);
        if (err) {
          setError(err);
          return;
        }
      }
    }
    if (STEPS[to]?.id === 'sede' && skipSede) to = to > step ? to + 1 : to - 1;
    setError(null);
    setStep(to);
    const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 96;
    if (window.scrollY > top) {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 0.8 });
      else window.scrollTo({ top });
    }
  };

  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current !== step) heading.current?.focus({ preventScroll: true });
    lastStep.current = step;
  }, [step]);

  const deposit = service ? (service.deposit_amount ?? (settings.deposit_required && settings.deposit_type === 'fixed' ? settings.deposit_amount : null)) : null;
  const needsDeposit = service ? (service.requires_deposit || settings.deposit_required) && deposit != null && deposit > 0 : false;

  const slotText = slot ? `${formatDateLong(slot, tz)}, ${formatTime(slot, tz)}` : null;
  const wa = whatsappLink(
    settings,
    [
      'Hola, quiero agendar una cita:',
      service && `Servicio: ${service.name}`,
      artist && `Artista: ${artist.name}`,
      location && `Sede: ${location.name}`,
      slotText && `Horario preferido: ${slotText}`,
      form.quoteCode && `Folio de cotización: ${form.quoteCode}`,
    ]
      .filter(Boolean)
      .join('\n'),
  );

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    for (let i = 0; i < 3; i++) {
      const err = validate(i);
      if (err) {
        setStep(i);
        setError(err);
        return;
      }
    }
    if (refs.some((r) => r.status === 'uploading')) {
      setError('Espera a que terminen de subir tus imágenes.');
      return;
    }
    const data = {
      artistId,
      serviceId,
      locationId,
      startsAt: slot,
      description: form.description,
      references: refs.filter((r) => r.status === 'done' && r.path).map((r) => r.path!),
      quoteCode: form.quoteCode,
      name: form.name,
      email: form.email,
      phone: form.phone,
      instagram: form.instagram,
      adult: form.adult,
      consent: form.consent,
    };
    const local = bookingSchema.safeParse(data);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      return;
    }
    setErrors({});
    setError(null);
    const trap = String(new FormData(e.currentTarget).get('website') ?? '');
    start(async () => {
      const res = await createBooking(data, { trap, startedAt: startedAt.current, turnstile: turnstile.current });
      if (res.ok) {
        if (res.redirect) {
          window.location.assign(res.redirect);
          return;
        }
        setResult({ kind: 'ok', code: res.code, token: res.token, emailed: res.emailed });
        const lenis = getLenis();
        const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 96;
        if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 0.8 });
        else window.scrollTo({ top });
      } else {
        setErrors(res.fields ?? {});
        setResult({ kind: 'error', message: res.message, code: res.code });
        if (res.code === 'slot_taken' && month) {
          setSlot(null);
          void fetchMonth(month);
        }
      }
    });
  };

  /* ── Resultado ──────────────────────────────────────────────────────── */
  if (result?.kind === 'ok') {
    const href = `/reserva/${result.code}?t=${result.token}`;
    return (
      <div ref={root} className="wrap pb-28">
        <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }} className="grid gap-12 border-t border-line pt-12 lg:grid-cols-12" role="status">
          <div className="lg:col-span-7">
            <p className="label mb-6 flex items-center gap-3 text-ash">
              <Icon name="check" size={16} /> Horario apartado · por aprobar
            </p>
            <p className="display whitespace-nowrap text-[clamp(2.6rem,8vw,8rem)] leading-[0.85] tracking-tight">{result.code}</p>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-bone-2">
              Tu horario quedó apartado y nadie más puede tomarlo. El estudio revisará tu solicitud y te confirmará la cita{result.emailed ? <> por correo a <span className="text-bone">{form.email}</span></> : ''}. Guarda tu enlace privado para ver el estado o cancelarla.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href} className="btn btn-solid">
                Ver mi cita <Icon name="arrow" size={16} />
              </Link>
              <a href={`/api/reserva/${result.code}/ics?t=${result.token}`} className="btn btn-line">
                <Icon name="calendar" size={16} /> Agregar al calendario
              </a>
            </div>
          </div>
          <Summary className="lg:col-span-4 lg:col-start-9" artist={artist} service={service} location={location} slot={slot} tz={tz} deposit={needsDeposit ? deposit : null} currency={settings.currency} />
        </motion.div>
      </div>
    );
  }

  const current = STEPS[step];
  const visibleIndex = visibleSteps.findIndex((s) => s.i === step);

  return (
    <div ref={root} className="wrap grid gap-14 pb-28 lg:grid-cols-12 lg:gap-10">
      <div className="min-w-0 lg:col-span-8">
        {!settings.schedule_confirmed && (
          <div className="mb-10">
            <Pending show={settings.show_pending}>Horarios de muestra · la agenda se activa cuando el estudio los confirme</Pending>
          </div>
        )}
        <nav aria-label="Pasos de la reserva" className="mb-12">
          <ol className="flex gap-1.5">
            {visibleSteps.map((s, k) => (
              <li key={s.id} className={cn('min-w-0 transition-[flex-grow] duration-700 ease-[var(--ease-luxe)]', s.i === step ? 'flex-[3]' : 'flex-1')}>
                <button type="button" onClick={() => s.i < step && go(s.i)} disabled={s.i > step} aria-current={s.i === step ? 'step' : undefined} className="group w-full text-left disabled:cursor-default">
                  <span className={cn('block h-px transition-colors duration-500', s.i <= step ? 'bg-bone' : 'bg-line')} />
                  <span className={cn('label mt-3 block whitespace-nowrap', s.i === step ? 'text-bone' : 'text-ash')}>
                    {String(k + 1).padStart(2, '0')}
                    {s.i === step && <span className="ml-2">{s.short}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <form onSubmit={onSubmit} noValidate aria-busy={pending}>
          <Honeypot />
          <AnimatePresence mode="wait" initial={false}>
            <motion.section
              key={current.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: -30 }}
              transition={{ duration: reduce ? 0.15 : 0.55, ease: [0.16, 1, 0.3, 1] }}
              aria-labelledby="booking-step-title"
            >
              <h2 id="booking-step-title" ref={heading} tabIndex={-1} className="display mb-10 text-[clamp(2.4rem,5.4vw,4.6rem)] leading-[0.95] outline-none focus-visible:outline-none">
                {current.title[0]}
                <span className="display-italic">{current.title[1]}</span>
                {current.title[2]}
              </h2>
              {renderStep()}
            </motion.section>
          </AnimatePresence>

          {error && (
            <p role="alert" className="mt-8 flex items-center gap-2 text-bone">
              <Icon name="alert" size={16} /> {error}
            </p>
          )}

          <div className="mt-12 flex items-center justify-between gap-4 border-t border-line pt-8">
            <button type="button" onClick={() => go(step - 1)} disabled={visibleIndex <= 0} className="btn btn-line disabled:invisible">
              <Icon name="arrowLeft" size={16} /> Atrás
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => go(step + 1)} className="btn btn-solid">
                Siguiente <Icon name="arrow" size={16} />
              </button>
            ) : (
              <button type="submit" className="btn btn-solid" disabled={pending}>
                {pending ? 'Apartando…' : needsDeposit ? 'Continuar al depósito' : 'Solicitar cita'} <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        </form>
      </div>

      <aside className="self-start lg:sticky lg:top-28 lg:col-span-4" aria-label="Tu cita">
        <Summary artist={artist} service={service} location={location} slot={slot} tz={tz} deposit={needsDeposit ? deposit : null} currency={settings.currency} />
        <div className="mt-6 grid gap-3 text-sm leading-relaxed text-ash">
          <p>Tu horario queda apartado en cuanto lo solicitas: nadie más puede tomarlo mientras el estudio lo revisa.</p>
          {settings.cancellation_policy ? <p>{settings.cancellation_policy}</p> : <Pending show={settings.show_pending}>Política de cancelación por confirmar</Pending>}
        </div>
      </aside>
    </div>
  );

  function renderStep() {
    switch (current.id) {
      case 'servicio':
        return (
          <div className="grid gap-12">
            {bookableArtists.length > 1 ? (
              <div>
                <p className="label mb-5 text-ash">Artista</p>
                <Radio
                  label="Artista"
                  value={artistId}
                  onChange={setArtistId}
                  className="grid-cols-2 sm:grid-cols-3"
                  options={bookableArtists.map((a) => ({ value: a.id, label: a.name, hint: a.artistic_name }))}
                />
              </div>
            ) : (
              artist && (
                <div className="flex items-center gap-6 border border-line p-5">
                  {artist.portrait && (
                    <div className="relative h-24 w-20 shrink-0">
                      <Img media={artist.portrait} sizes="80px" fill />
                    </div>
                  )}
                  <div>
                    <p className="label text-ash">Artista</p>
                    <p className="display mt-2 text-3xl">{artist.name}</p>
                  </div>
                </div>
              )
            )}
            <div>
              <p className="label mb-5 text-ash">Tipo de sesión</p>
              <Radio
                label="Tipo de sesión"
                value={serviceId}
                onChange={setServiceId}
                className="sm:grid-cols-2"
                options={services.map((s) => ({
                  value: s.id,
                  label: s.name,
                  hint: s.description,
                  meta: duration(s.duration_minutes),
                }))}
              />
            </div>
          </div>
        );
      case 'sede':
        return (
          <Radio
            label="Sede"
            value={locationId}
            onChange={setLocationId}
            className="sm:grid-cols-2"
            options={artistLocations.map((l) => ({ value: l.id, label: l.name, hint: l.address ?? `${l.city}, ${l.state}`, meta: tzLabel(l.timezone) }))}
          />
        );
      case 'fecha':
        return (
          <Calendar
            month={month}
            setMonth={(m) => {
              setMonth(m);
              setSlot(null);
            }}
            days={days}
            loading={loading}
            loadError={loadError}
            window={window_}
            date={date}
            setDate={(d) => {
              setDate(d);
              setSlot(null);
            }}
            slot={slot}
            setSlot={(s) => {
              setSlot(s);
              setError(null);
            }}
            tz={tz}
            retry={() => month && fetchMonth(month)}
            location={location}
          />
        );
      case 'datos':
        return (
          <div className="grid gap-12">
            <div className="grid gap-8 sm:grid-cols-2">
              <Field label="Nombre" name="name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} error={errors.name} required />
              <Field label="Correo" name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} error={errors.email} required />
              <Field label="WhatsApp" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.currentTarget.value })} error={errors.phone} required hint="Para confirmar tu cita." />
              <Field label="Instagram (opcional)" name="instagram" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.currentTarget.value })} error={errors.instagram} placeholder="@usuario" />
            </div>
            <Field label="¿Qué te vas a tatuar? (opcional)" name="description" textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.currentTarget.value })} error={errors.description} maxLength={4000} hint="Si ya cotizaste, basta con tu folio." />
            <Field label="Folio de cotización (opcional)" name="quoteCode" value={form.quoteCode} onChange={(e) => setForm({ ...form, quoteCode: e.currentTarget.value.toUpperCase() })} error={errors.quoteCode} placeholder="COT-XXXXXX" className="max-w-xs" />
            <div>
              <p className="label mb-5 text-ash">Referencias (opcional)</p>
              <ReferenceUploader items={refs} setItems={setRefs} enabled={catalog.uploadsEnabled} />
            </div>
            <div className="grid gap-5">
              <label className="flex items-start gap-3 text-sm text-bone-2">
                <input type="checkbox" checked={form.adult} onChange={(e) => setForm({ ...form, adult: e.currentTarget.checked })} className="mt-1 h-4 w-4 accent-[var(--color-bone)]" aria-invalid={Boolean(errors.adult)} />
                <span>
                  Soy mayor de 18 años y presentaré identificación el día de la cita.
                  {errors.adult && <span className="mt-1 block text-bone">{errors.adult}</span>}
                </span>
              </label>
              <label className="flex items-start gap-3 text-sm text-bone-2">
                <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.currentTarget.checked })} className="mt-1 h-4 w-4 accent-[var(--color-bone)]" aria-invalid={Boolean(errors.consent)} />
                <span>
                  Acepto el{' '}
                  <a href="/privacidad" target="_blank" className="link text-bone">
                    aviso de privacidad
                  </a>{' '}
                  para que el estudio agende mi cita.
                  {errors.consent && <span className="mt-1 block text-bone">{errors.consent}</span>}
                </span>
              </label>
              <Turnstile onToken={(t) => (turnstile.current = t)} />
            </div>
            {needsDeposit && (
              <p className="border-l border-bone pl-4 text-sm leading-relaxed text-bone-2">
                Esta sesión requiere un depósito de {formatMoney(deposit!, settings.currency)}. Tu horario queda apartado {settings.pending_hold_minutes} minutos mientras completas el pago.
              </p>
            )}
            {result?.kind === 'error' && (
              <FormNotice kind="error" title={result.code === 'slot_taken' ? 'Horario ocupado' : 'No se agendó'}>
                {result.message}
                {result.code === 'slot_taken' ? (
                  <button type="button" className="link mt-4 block text-bone" onClick={() => go(2)}>
                    Elegir otro horario
                  </button>
                ) : (
                  wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-line mt-5 w-fit">
                      <Icon name="whatsapp" size={16} /> Enviar este horario por WhatsApp
                    </a>
                  )
                )}
              </FormNotice>
            )}
          </div>
        );
    }
  }
}

/* ── Calendario ────────────────────────────────────────────────────────── */

function Calendar({
  month,
  setMonth,
  days,
  loading,
  loadError,
  window: win,
  date,
  setDate,
  slot,
  setSlot,
  tz,
  retry,
  location,
}: {
  month: string | null;
  setMonth: (m: string) => void;
  days: Day[] | null;
  loading: boolean;
  loadError: string | null;
  window: { first: string; last: string } | null;
  date: string | null;
  setDate: (d: string) => void;
  slot: string | null;
  setSlot: (s: string) => void;
  tz: string;
  retry: () => void;
  location: Location | undefined;
}) {
  const reduce = useReducedMotion();
  const [localTz, setLocalTz] = useState<string | null>(null);
  useEffect(() => setLocalTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  if (!month) return null;

  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const lead = (weekdayOf(first) + 6) % 7; // semana inicia en lunes
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  };
  const canPrev = !win || `${month}-01` > win.first.slice(0, 7) + '-01';
  const canNext = !win || `${month}-31` < win.last;
  const selected = date ? byDate.get(date) : undefined;
  const anyOpen = (days ?? []).some((d) => d.slots.length);
  const differentTz = localTz && localTz !== tz;

  return (
    <div className="grid gap-12 xl:grid-cols-[1fr_17rem]">
      <div>
        <div className="mb-6 flex items-center justify-between">
          <p className="display text-3xl" aria-live="polite">
            {MONTHS[m - 1]} <span className="text-ash">{y}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => shift(-1)} disabled={!canPrev} className="grid h-10 w-10 place-items-center border border-line text-ash transition-colors hover:border-bone hover:text-bone disabled:opacity-30" aria-label="Mes anterior">
              <Icon name="arrowLeft" size={16} />
            </button>
            <button type="button" onClick={() => shift(1)} disabled={!canNext} className="grid h-10 w-10 place-items-center border border-line text-ash transition-colors hover:border-bone hover:text-bone disabled:opacity-30" aria-label="Mes siguiente">
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-px" aria-hidden>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <span key={d} className="label pb-3 text-center text-ash">
              {WEEKDAY_SHORT[d]}
            </span>
          ))}
        </div>
        <div className={cn('grid grid-cols-7 gap-px border border-line bg-line transition-opacity', loading && 'opacity-40')} aria-busy={loading}>
          {Array.from({ length: lead }, (_, i) => (
            <span key={`l${i}`} className="aspect-square bg-ink" />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const key = `${month}-${String(i + 1).padStart(2, '0')}`;
            const d = byDate.get(key);
            const open = Boolean(d?.slots.length);
            const isSel = key === date;
            const label = `${formatDateLong(Date.UTC(y, m - 1, i + 1, 12), 'UTC')}${open ? `, ${d!.slots.length} horarios` : d?.full ? ', lleno' : ', sin horarios'}`;
            return (
              <button
                key={key}
                type="button"
                disabled={!open}
                onClick={() => setDate(key)}
                aria-pressed={isSel}
                aria-label={label}
                className={cn(
                  'relative flex aspect-square flex-col items-center justify-center text-sm transition-colors',
                  isSel ? 'bg-bone text-ink' : open ? 'bg-ink text-bone hover:bg-ink-2' : 'bg-ink text-ash/40',
                  d?.full && 'line-through decoration-ash/50',
                )}
              >
                <span className={cn('font-mono', open && 'font-medium')}>{i + 1}</span>
                {open && <span className={cn('absolute bottom-[18%] h-1 w-1 rounded-full', isSel ? 'bg-ink' : 'bg-bone')} aria-hidden />}
              </button>
            );
          })}
          {Array.from({ length: (7 - ((lead + daysInMonth) % 7)) % 7 }, (_, i) => (
            <span key={`t${i}`} className="aspect-square bg-ink" />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ash">
          <span className="flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-bone" /> Con horarios
          </span>
          <span className="line-through">Lleno</span>
          <span>
            Horario de {location?.name ?? 'la sede'} ({tzLabel(tz)})
          </span>
        </div>
        {loadError && (
          <p role="alert" className="mt-6 flex items-center gap-3 text-bone">
            <Icon name="alert" size={16} /> {loadError}
            <button type="button" className="link" onClick={retry}>
              Reintentar
            </button>
          </p>
        )}
        {!loading && days && !anyOpen && !loadError && (
          <p className="mt-6 text-bone-2" role="status">
            No quedan horarios este mes. {canNext && 'Prueba el siguiente.'}
          </p>
        )}
      </div>

      <div>
        <p className="label mb-5 text-ash">{selected ? formatDateLong(Date.UTC(y, m - 1, Number(selected.date.slice(8)), 12), 'UTC') : 'Elige un día'}</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={date ?? 'none'} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.3 }}>
            {selected && (
              <div role="radiogroup" aria-label="Horarios disponibles" className="grid grid-cols-3 gap-2 xl:grid-cols-2">
                {selected.slots.map((s) => (
                  <button key={s} type="button" role="radio" aria-checked={slot === s} onClick={() => setSlot(s)} className={cn('border px-3 py-3 font-mono text-sm transition-colors', slot === s ? 'border-bone bg-bone text-ink' : 'border-line hover:border-bone/60')}>
                    {formatTime(s, tz)}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {slot && differentTz && (
          <p className="mt-5 text-xs leading-relaxed text-ash">
            En tu zona horaria: {formatTime(slot, localTz!)} ({tzLabel(localTz!)}).
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Piezas ────────────────────────────────────────────────────────────── */

function Summary({ artist, service, location, slot, tz, deposit, currency, className }: { artist?: Artist; service?: Service; location?: Location; slot: string | null; tz: string; deposit: number | null; currency: string; className?: string }) {
  const rows: [string, string | null][] = [
    ['Artista', artist?.name ?? null],
    ['Sesión', service ? `${service.name} · ${duration(service.duration_minutes)}` : null],
    ['Sede', location ? location.name : null],
    ['Fecha', slot ? formatDateLong(slot, tz) : null],
    ['Hora', slot ? `${formatTime(slot, tz)} (${tzLabel(tz, Date.parse(slot))})` : null],
    ...(deposit ? ([['Depósito', formatMoney(deposit, currency)]] as [string, string][]) : []),
  ];
  return (
    <div className={cn('border border-line p-6', className)}>
      <p className="label mb-5 text-ash">Tu cita</p>
      <dl className="grid gap-3">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 text-sm">
            <dt className="text-ash">{k}</dt>
            <dd className={cn('text-right first-letter:uppercase', v ? 'text-bone' : 'text-ash/60')}>{v ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Radio<T extends string>({ label, value, onChange, options, className }: { label: string; value: T | undefined; onChange: (v: T) => void; options: { value: T; label: string; hint?: string; meta?: string }[]; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = Math.max(0, options.findIndex((o) => o.value === value));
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
            onKeyDown={(e) => {
              const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
              if (!delta) return;
              e.preventDefault();
              const next = (i + delta + options.length) % options.length;
              onChange(options[next].value);
              refs.current[next]?.focus();
            }}
            className="choice h-full"
          >
            <span className="flex items-start justify-between gap-4">
              <span>
                <span className="block text-lg leading-tight">{o.label}</span>
                {o.hint && <span className="mt-1 block text-sm leading-snug text-ash">{o.hint}</span>}
              </span>
              <span className={cn('mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors', checked ? 'border-bone bg-bone text-ink' : 'border-line-2')} aria-hidden>
                {checked && <Icon name="check" size={10} />}
              </span>
            </span>
            {o.meta && <span className="label mt-3 text-ash">{o.meta}</span>}
          </button>
        );
      })}
    </div>
  );
}
