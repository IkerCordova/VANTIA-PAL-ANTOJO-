'use client';

import Link from 'next/link';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { createBooking } from '@/app/actions/booking';
import { getLenis } from '@/components/motion/Motion';
import { ReferenceUploader, type RefItem } from '@/components/quote/ReferenceUploader';
import { ArrowSwap } from '@/components/ui/ArrowSwap';
import { Field, FormNotice, Honeypot } from '@/components/ui/Form';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Pending } from '@/components/ui/Pending';
import { Turnstile } from '@/components/ui/Turnstile';
import { depositFor } from '@/lib/booking/deposit';
import { addDays, dateKeyIn, formatDateLong, formatTime, timeKeyIn, tzLabel, weekdayOf } from '@/lib/booking/time';
import { cn } from '@/lib/cn';
import { WEEKDAY_SHORT } from '@/lib/labels';
import { whatsappLink } from '@/lib/links';
import { formatMoney } from '@/lib/pricing/engine';
import type { Artist, Location, MediaRef, Service, StudioSettings } from '@/lib/types';
import { bookingSchema, fieldErrors } from '@/lib/validation';

export interface WorkHours {
  weekday: number;
  start: string;
  end: string;
}

export interface BookingCatalog {
  settings: StudioSettings;
  artists: Artist[];
  services: Service[];
  locations: Location[];
  /** Horario semanal cargado por artista y sede; las sedes con horario son las reservables. */
  hours: Record<string, Record<string, WorkHours[]>>;
  /** El depósito se paga en línea al apartar (Stripe configurado). */
  onlineDeposit: boolean;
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
  { id: 'servicio', short: 'Artista y sesión', title: ['Elige ', 'tu sesión', ''] },
  { id: 'sede', short: 'Sede', title: ['¿En qué ', 'sede', '?'] },
  { id: 'fecha', short: 'Día y hora', title: ['Elige ', 'día y hora', ''] },
  { id: 'datos', short: 'Tus datos', title: ['Tus ', 'datos', ''] },
] as const;

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const EASE = [0.16, 1, 0.3, 1] as const;
const HATCH = 'repeating-linear-gradient(135deg, transparent 0 7px, rgba(240,237,231,0.045) 7px 8px)';

function duration(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
}

/** "11:00" → "11:00 a.m." */
function clock(hm: string) {
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
}

function shortDate(instant: number | string, tz: string) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(instant));
}

/** Resume el horario semanal: "Mar a Sáb · 11:00 a.m. – 7:00 p.m.". */
function hoursSummary(list: WorkHours[]) {
  const groups = new Map<string, number[]>();
  for (const h of list) groups.set(`${h.start}-${h.end}`, [...(groups.get(`${h.start}-${h.end}`) ?? []), h.weekday]);
  return [...groups].map(([range, wds]) => {
    const order = [...new Set(wds)].map((d) => (d + 6) % 7).sort((a, b) => a - b); // lunes primero
    const runs: number[][] = [];
    for (const d of order) {
      const run = runs.at(-1);
      if (run && d === run.at(-1)! + 1) run.push(d);
      else runs.push([d]);
    }
    const name = (d: number) => WEEKDAY_SHORT[(d + 1) % 7];
    const days = runs.map((r) => (r.length > 2 ? `${name(r[0])} a ${name(r.at(-1)!)}` : r.map(name).join(', '))).join(', ');
    const [a, b] = range.split('-');
    return `${days} · ${clock(a)} – ${clock(b)}`;
  });
}

/** Una parte de la fecha en la zona de la sede ("sábado", "19", "diciembre"). */
function part(instant: number | string, tz: string, opts: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('es-MX', { timeZone: tz, ...opts }).format(new Date(instant));
}

function period(iso: string, tz: string) {
  const h = Number(timeKeyIn(tz, Date.parse(iso)).slice(0, 2));
  return h < 12 ? 'Mañana' : h < 19 ? 'Tarde' : 'Noche';
}

export function BookingFlow({ catalog }: { catalog: BookingCatalog }) {
  const { settings, artists, services, locations, hours } = catalog;
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(Date.now());
  const turnstile = useRef<string | undefined>(undefined);

  const bookableArtists = artists.filter((a) => Object.keys(hours[a.id] ?? {}).length > 0);
  const [artistId, setArtistId] = useState<string | undefined>(catalog.initial.artistId ?? (bookableArtists.length === 1 ? bookableArtists[0].id : undefined));
  const [serviceId, setServiceId] = useState<string | undefined>(catalog.initial.serviceId);
  const artistLocations = useMemo(() => locations.filter((l) => artistId && hours[artistId]?.[l.id]?.length), [locations, hours, artistId]);
  const [locationId, setLocationId] = useState<string | undefined>();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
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
  const maxDuration = Math.max(...services.map((s) => s.duration_minutes), 60);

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
        setDate((cur) => (cur && (json.days as Day[]).some((d) => d.date === cur && d.slots.length) ? cur : (firstOpen?.date ?? null)));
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

  const scrollToTop = () => {
    const top = (root.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 96;
    if (window.scrollY > top) {
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(top, { duration: reduce ? 0 : 0.8 });
      else window.scrollTo({ top });
    }
  };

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
    setDir(to >= step ? 1 : -1);
    setStep(to);
    scrollToTop();
  };

  const lastStep = useRef(step);
  useEffect(() => {
    if (lastStep.current !== step) heading.current?.focus({ preventScroll: true });
    lastStep.current = step;
  }, [step]);

  const deposit = service ? depositFor(settings, service) : null;
  const onlinePay = deposit != null && catalog.onlineDeposit;
  const slotEnd = slot && service ? Date.parse(slot) + service.duration_minutes * 60_000 : null;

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

  const ticket = (className?: string) => (
    <Ticket className={className} artist={artist} service={service} location={location} slot={slot} slotEnd={slotEnd} tz={tz} deposit={deposit} onlinePay={onlinePay} currency={settings.currency} />
  );

  /* ── Confirmación ───────────────────────────────────────────────────── */
  if (result?.kind === 'ok') {
    const href = `/reserva/${result.code}?t=${result.token}`;
    const waDone = whatsappLink(settings, [`Hola, acabo de apartar la cita ${result.code}.`, slotText && `Horario: ${slotText}`, service && `Servicio: ${service.name}`].filter(Boolean).join('\n'));
    const next: [string, string][] = [
      ['Horario apartado', 'Nadie más puede tomarlo mientras el estudio revisa tu solicitud.'],
      ['Confirmación', result.emailed ? `El estudio revisa tu solicitud y te avisa por correo a ${form.email} cuando la confirme.` : 'El estudio revisa tu solicitud y te contacta para confirmarla.'],
      ...(deposit != null ? ([['Depósito', `Esta sesión requiere un depósito de ${formatMoney(deposit, settings.currency)}. El estudio te indicará cómo pagarlo.`]] as [string, string][]) : []),
      ['El día de tu cita', `Llega a tiempo${location ? ` a ${location.name}` : ''} con una identificación oficial.`],
    ];
    return (
      <div ref={root} className="wrap pb-28">
        <motion.div initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }} className="grid gap-14 border-t border-line pt-12 lg:grid-cols-12 lg:gap-10" role="status">
          <div className="min-w-0 lg:col-span-7">
            <p className="label mb-6 flex items-center gap-3 text-ash">
              <Icon name="check" size={16} /> Horario apartado · por aprobar
            </p>
            <p className="display pigment-text w-fit text-[clamp(2.6rem,8vw,8rem)] leading-[0.85] tracking-tight whitespace-nowrap">{result.code}</p>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-bone-2">Este es el folio de tu cita. Guarda tu enlace privado: desde ahí ves su estado, la agregas a tu calendario o la cancelas.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href} className="btn btn-solid" data-magnetic="0.2">
                <span>Ver mi cita</span> <ArrowSwap />
              </Link>
              <a href={`/api/reserva/${result.code}/ics?t=${result.token}`} className="btn btn-line" data-transition="off">
                <Icon name="calendar" size={16} /> Agregar al calendario
              </a>
              {waDone && (
                <a href={waDone} target="_blank" rel="noopener noreferrer" className="btn btn-line">
                  <Icon name="whatsapp" size={16} /> Avisar por WhatsApp
                </a>
              )}
            </div>
            <ol className="mt-16 border-t border-line">
              {next.map(([t, body], i) => (
                <motion.li
                  key={t}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.25 + i * 0.1, ease: EASE }}
                  className="grid grid-cols-[3rem_1fr] gap-4 border-b border-line py-6 sm:grid-cols-[4rem_14rem_1fr]"
                >
                  <span className={cn('index pt-1', i === 0 ? 'text-bone' : 'text-ash')}>{i === 0 ? <Icon name="check" size={14} /> : String(i + 1).padStart(2, '0')}</span>
                  <span className="display text-2xl leading-tight">{t}</span>
                  <span className="col-start-2 text-sm leading-relaxed text-bone-2 sm:col-start-3">{body}</span>
                </motion.li>
              ))}
            </ol>
          </div>
          {ticket('min-w-0 self-start lg:col-span-4 lg:col-start-9')}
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
        {/* Progreso */}
        <nav aria-label="Pasos de la reserva" className="mb-12">
          <div className="mb-4 flex items-baseline justify-between lg:hidden">
            <span className="label text-ash">{`Paso ${String(visibleIndex + 1).padStart(2, '0')} / ${String(visibleSteps.length).padStart(2, '0')}`}</span>
            <span className="label text-bone">{current.short}</span>
          </div>
          <div className="h-px w-full bg-line lg:hidden">
            <motion.div className="pigment-line h-px origin-left" animate={{ scaleX: (visibleIndex + 1) / visibleSteps.length }} transition={{ duration: 0.6, ease: EASE }} />
          </div>
          <ol className="hidden gap-1.5 lg:flex">
            {visibleSteps.map((s, k) => (
              <li key={s.id} className={cn('min-w-0 transition-[flex-grow] duration-700 ease-[var(--ease-luxe)]', s.i === step ? 'flex-[3]' : 'flex-1')}>
                <button
                  type="button"
                  onClick={() => s.i < step && go(s.i)}
                  disabled={s.i > step}
                  aria-current={s.i === step ? 'step' : undefined}
                  aria-label={`Paso ${k + 1}: ${s.short}`}
                  className={cn('group w-full text-left disabled:cursor-default', s.i > step && 'opacity-40')}
                >
                  <span className={cn('block h-px transition-colors duration-500', s.i < step ? 'pigment-line' : s.i === step ? 'bg-bone' : 'bg-line')} />
                  <span className={cn('label mt-3 block whitespace-nowrap transition-colors', s.i === step ? 'text-bone' : 'text-ash group-enabled:group-hover:text-bone')}>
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
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.section
              key={current.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: dir * 40, filter: 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: dir * -30, filter: 'blur(4px)' }}
              transition={{ duration: reduce ? 0.15 : 0.55, ease: EASE }}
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

          {/* Resumen compacto en móvil (el boleto completo queda al final) */}
          <p className="mt-10 flex items-baseline justify-between gap-4 border-t border-line pt-5 text-sm lg:hidden" aria-live="polite">
            <span className="label shrink-0 text-ash">Tu cita</span>
            <span className="min-w-0 truncate text-right text-bone-2 first-letter:uppercase">
              {slot ? `${shortDate(slot, tz)} · ${formatTime(slot, tz)}` : service ? `${service.name} · ${duration(service.duration_minutes)}` : 'Sin elegir'}
            </span>
          </p>

          <div className="mt-8 flex items-center justify-between gap-4 border-t border-line pt-8 lg:mt-12">
            <button type="button" onClick={() => go(step - 1)} disabled={visibleIndex <= 0} className="btn btn-line disabled:invisible">
              <Icon name="arrowLeft" size={16} /> <span>Atrás</span>
            </button>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={() => go(step + 1)} className="btn btn-solid" data-magnetic="0.2">
                <span>Siguiente</span> <ArrowSwap />
              </button>
            ) : (
              <button type="submit" className="btn btn-solid" disabled={pending} data-state={pending ? 'loading' : undefined}>
                <span>{pending ? 'Apartando…' : onlinePay ? 'Continuar al depósito' : 'Apartar mi horario'}</span> <ArrowSwap />
              </button>
            )}
          </div>
        </form>
      </div>

      <aside className="min-w-0 self-start lg:sticky lg:top-28 lg:col-span-4" aria-label="Tu cita">
        {ticket()}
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
          <div className="grid gap-14">
            {bookableArtists.length > 1 ? (
              <div>
                <p className="label mb-5 text-ash">Artista</p>
                <Choices
                  label="Artista"
                  value={artistId}
                  onChange={setArtistId}
                  className="grid-cols-2 sm:grid-cols-3"
                  options={bookableArtists.map((a) => ({ value: a.id, label: a.name, hint: a.artistic_name, media: a.portrait }))}
                />
              </div>
            ) : (
              artist && (
                <div className="flex items-center gap-6 border border-line p-5">
                  {artist.portrait && (
                    <div className="relative h-28 w-24 shrink-0 overflow-hidden">
                      <Img media={artist.portrait} sizes="96px" fill />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="label text-ash">Artista</p>
                    <p className="display mt-2 text-[clamp(1.8rem,3vw,2.4rem)] leading-none">{artist.name}</p>
                    <p className="mt-3 text-sm text-ash">
                      Agenda en {artistLocations.map((l) => l.name).join(' y ')}
                    </p>
                  </div>
                </div>
              )
            )}
            <div>
              <p className="label mb-5 text-ash">Tipo de sesión</p>
              <Choices
                label="Tipo de sesión"
                value={serviceId}
                onChange={setServiceId}
                className="sm:grid-cols-2"
                options={services.map((s) => {
                  const dep = depositFor(settings, s);
                  return {
                    value: s.id,
                    label: s.name,
                    hint: s.description,
                    extra: (checked: boolean) => (
                      <span className="mt-auto block pt-5">
                        <span className="flex items-center gap-3">
                          <span className="relative h-px flex-1 bg-line" aria-hidden>
                            <span className={cn('absolute inset-y-0 left-0 transition-[width] duration-700 ease-[var(--ease-luxe)]', checked ? 'pigment-line' : 'bg-bone/50')} style={{ width: `${(s.duration_minutes / maxDuration) * 100}%` }} />
                          </span>
                          <span className="label shrink-0 text-bone-2">{duration(s.duration_minutes)}</span>
                        </span>
                        {dep != null && <span className="label mt-3 block text-ash">Depósito {formatMoney(dep, settings.currency)}</span>}
                      </span>
                    ),
                  };
                })}
              />
            </div>
          </div>
        );
      case 'sede':
        return (
          <Choices
            label="Sede"
            value={locationId}
            onChange={setLocationId}
            className="sm:grid-cols-2"
            options={artistLocations.map((l) => ({
              value: l.id,
              label: l.name,
              hint: l.address ?? `${l.city}, ${l.state}`,
              extra: () => (
                <span className="mt-auto block pt-5">
                  {hoursSummary((artistId && hours[artistId]?.[l.id]) || []).map((line) => (
                    <span key={line} className="block text-sm text-bone-2">
                      {line}
                    </span>
                  ))}
                  <span className="label mt-3 block text-ash">{tzLabel(l.timezone)}</span>
                </span>
              ),
            }))}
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
            minutes={service?.duration_minutes ?? 60}
          />
        );
      case 'datos':
        return (
          <div className="grid gap-14">
            <fieldset className="grid gap-8">
              <legend className="label mb-8 text-ash">Contacto</legend>
              <div className="grid gap-8 sm:grid-cols-2">
                <Field label="Nombre" name="name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} error={errors.name} required />
                <Field label="Correo" name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} error={errors.email} required />
                <Field label="WhatsApp" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.currentTarget.value })} error={errors.phone} required hint="Para confirmar tu cita." />
                <Field label="Instagram (opcional)" name="instagram" value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.currentTarget.value })} error={errors.instagram} placeholder="@usuario" />
              </div>
            </fieldset>
            <fieldset className="grid gap-8">
              <legend className="label mb-8 text-ash">Tu pieza</legend>
              <Field label="¿Qué te vas a tatuar? (opcional)" name="description" textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.currentTarget.value })} error={errors.description} maxLength={4000} hint="Si ya cotizaste, basta con tu folio." />
              <Field label="Folio de cotización (opcional)" name="quoteCode" value={form.quoteCode} onChange={(e) => setForm({ ...form, quoteCode: e.currentTarget.value.toUpperCase() })} error={errors.quoteCode} placeholder="COT-XXXXXX" className="max-w-xs" />
              <div>
                <p className="label mb-5 text-ash">Referencias (opcional)</p>
                <ReferenceUploader items={refs} setItems={setRefs} enabled={catalog.uploadsEnabled} />
              </div>
            </fieldset>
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
            {deposit != null && (
              <p className="border-l border-bone pl-4 text-sm leading-relaxed text-bone-2">
                {onlinePay
                  ? `Esta sesión requiere un depósito de ${formatMoney(deposit, settings.currency)}. Al continuar pasas al pago seguro; tu horario queda apartado ${Math.max(30, settings.pending_hold_minutes)} minutos mientras lo completas.`
                  : `Esta sesión requiere un depósito de ${formatMoney(deposit, settings.currency)}. El estudio te indicará cómo pagarlo al revisar tu solicitud.`}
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
  minutes,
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
  minutes: number;
}) {
  const reduce = useReducedMotion();
  const [localTz, setLocalTz] = useState<string | null>(null);
  const [mdir, setMdir] = useState(1);
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  useEffect(() => setLocalTz(Intl.DateTimeFormat().resolvedOptions().timeZone), []);
  if (!month) return null;

  const [y, m] = month.split('-').map(Number);
  const first = `${month}-01`;
  const lead = (weekdayOf(first) + 6) % 7; // semana inicia en lunes
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const byDate = new Map((days ?? []).map((d) => [d.date, d]));
  const isOpen = (k: string) => Boolean(byDate.get(k)?.slots.length);
  const maxSlots = Math.max(1, ...(days ?? []).map((d) => d.slots.length));
  const today = dateKeyIn(tz, Date.now());
  const shift = (delta: number) => {
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMdir(delta);
    setMonth(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  };
  const canPrev = !win || `${month}-01` > win.first.slice(0, 7) + '-01';
  const canNext = !win || `${month}-31` < win.last;
  const selected = date ? byDate.get(date) : undefined;
  const openDays = (days ?? []).filter((d) => d.slots.length);
  const firstOpen = openDays[0];
  const differentTz = localTz && localTz !== tz;
  const focusKey = date && isOpen(date) ? date : firstOpen?.date;

  const onKey = (e: React.KeyboardEvent, key: string) => {
    const delta = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 } as Record<string, number>)[e.key];
    if (!delta) return;
    e.preventDefault();
    let k = key;
    for (let n = 0; n < 40; n++) {
      k = addDays(k, delta);
      if (k.slice(0, 7) !== month) return;
      if (isOpen(k)) {
        setDate(k);
        dayRefs.current.get(k)?.focus();
        return;
      }
    }
  };

  const groups = selected ? (['Mañana', 'Tarde', 'Noche'] as const).map((p) => [p, selected.slots.filter((s) => period(s, tz) === p)] as const).filter(([, l]) => l.length) : [];

  return (
    <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_17.5rem] xl:gap-10">
      <div className="min-w-0">
        <div className="mb-8 flex items-end justify-between gap-4">
          <p className="display text-[clamp(2.2rem,4.4vw,3.6rem)] leading-none" aria-live="polite">
            {MONTHS[m - 1]} <span className="display-italic text-ash">{y}</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => shift(-1)} disabled={!canPrev} className="grid h-11 w-11 place-items-center border border-line text-ash transition-colors hover:border-bone hover:text-bone disabled:opacity-25" aria-label="Mes anterior">
              <Icon name="arrowLeft" size={16} />
            </button>
            <button type="button" onClick={() => shift(1)} disabled={!canNext} className="grid h-11 w-11 place-items-center border border-line text-ash transition-colors hover:border-bone hover:text-bone disabled:opacity-25" aria-label="Mes siguiente">
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </div>

        {/* Atajo: primer horario libre del mes (dato real de la agenda) */}
        <AnimatePresence initial={false}>
          {!slot && firstOpen && !loading && (
            <motion.button
              type="button"
              initial={reduce ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setDate(firstOpen.date);
                setSlot(firstOpen.slots[0]);
              }}
              className="group mb-6 flex w-full items-center justify-between gap-4 border border-line px-5 py-4 text-left transition-colors hover:border-bone"
            >
              <span className="min-w-0">
                <span className="label block text-ash">Primer horario libre</span>
                <span className="mt-1 block truncate first-letter:uppercase">
                  {shortDate(firstOpen.slots[0], tz)} · {formatTime(firstOpen.slots[0], tz)}
                </span>
              </span>
              <span className="label shrink-0 text-bone transition-transform group-hover:translate-x-1">Elegir</span>
            </motion.button>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-7" aria-hidden>
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <span key={d} className="label pb-3 text-center text-ash">
              {WEEKDAY_SHORT[d]}
            </span>
          ))}
        </div>
        <div className="relative overflow-hidden border border-line bg-line">
          {loading && <span className="pigment-line absolute top-0 left-0 z-10 h-px w-1/3 animate-[upload_1.1s_ease-in-out_infinite]" aria-hidden />}
          <AnimatePresence mode="popLayout" initial={false} custom={mdir}>
            <motion.div
              key={month}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: mdir * 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: mdir * -30 }}
              transition={{ duration: reduce ? 0.12 : 0.45, ease: EASE }}
              className={cn('grid grid-cols-7 gap-px transition-opacity duration-300', loading && 'opacity-40')}
              aria-busy={loading}
            >
              <LayoutGroup id="booking-days">
                {Array.from({ length: lead }, (_, i) => (
                  <span key={`l${i}`} className="aspect-square bg-ink sm:aspect-[6/5]" />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const key = `${month}-${String(i + 1).padStart(2, '0')}`;
                  const d = byDate.get(key);
                  const open = Boolean(d?.slots.length);
                  const isSel = key === date && open;
                  const label = `${formatDateLong(Date.UTC(y, m - 1, i + 1, 12), 'UTC')}${open ? `, ${d!.slots.length} horarios libres` : d?.full ? ', lleno' : ', sin agenda'}`;
                  return (
                    <button
                      key={key}
                      ref={(el) => {
                        if (el) dayRefs.current.set(key, el);
                        else dayRefs.current.delete(key);
                      }}
                      type="button"
                      disabled={!open}
                      tabIndex={key === focusKey ? 0 : -1}
                      onClick={() => setDate(key)}
                      onKeyDown={(e) => onKey(e, key)}
                      aria-pressed={isSel}
                      aria-label={label}
                      className={cn('group relative flex aspect-square flex-col items-center justify-center bg-ink text-[15px] tabular-nums transition-colors duration-300 sm:aspect-[6/5]', open ? 'text-bone hover:bg-ink-2' : 'text-ash/35')}
                      style={d?.closed ? { backgroundImage: HATCH } : undefined}
                    >
                      {isSel && <motion.span layoutId="booking-day" className="absolute inset-0 bg-bone" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }} aria-hidden />}
                      <span className={cn('relative transition-transform duration-300', isSel ? 'font-medium text-ink' : open && 'group-hover:-translate-y-0.5', d?.full && 'line-through decoration-ash/60')}>{i + 1}</span>
                      {key === today && <span className={cn('label absolute top-[12%] text-[9px] tracking-[0.2em]', isSel ? 'text-ink/60' : 'text-ash')}>hoy</span>}
                      {open && <span className="absolute bottom-[17%] h-[2px] rounded-full" style={{ width: `${Math.round(16 + 34 * (d!.slots.length / maxSlots))}%`, background: isSel ? 'var(--color-ink)' : 'var(--pigment)' }} aria-hidden />}
                      {d?.full && <span className="label absolute bottom-[12%] text-[8px] tracking-[0.18em] text-ash/70">lleno</span>}
                    </button>
                  );
                })}
                {Array.from({ length: (7 - ((lead + daysInMonth) % 7)) % 7 }, (_, i) => (
                  <span key={`t${i}`} className="aspect-square bg-ink sm:aspect-[6/5]" />
                ))}
              </LayoutGroup>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ash">
          <span className="flex items-center gap-2">
            <span className="h-[2px] w-4 rounded-full" style={{ background: 'var(--pigment)' }} /> Con horarios
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-3 border border-line" style={{ backgroundImage: HATCH }} /> Sin agenda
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
        {!loading && days && !openDays.length && !loadError && (
          <p className="mt-6 text-bone-2" role="status">
            No quedan horarios este mes. {canNext && 'Prueba el siguiente.'}
          </p>
        )}
      </div>

      {/* Día elegido */}
      <div className="min-w-0 xl:border-l xl:border-line xl:pl-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={date ?? 'none'} initial={reduce ? false : { opacity: 0, y: 12, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={reduce ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.35, ease: EASE }}>
            {selected ? (
              <>
                <p className="label text-ash">{new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long' }).format(Date.UTC(y, m - 1, Number(selected.date.slice(8)), 12))}</p>
                <p className="display mt-2 flex items-baseline gap-3 leading-none">
                  <span className="text-[clamp(4rem,7vw,5.5rem)]">{Number(selected.date.slice(8))}</span>
                  <span className="display-italic text-2xl text-bone-2">{MONTHS[m - 1].toLowerCase()}</span>
                </p>
                <p className="mt-4 text-sm text-ash">
                  {selected.slots.length} {selected.slots.length === 1 ? 'horario libre' : 'horarios libres'} · sesión de {duration(minutes)}
                </p>
                <LayoutGroup id="booking-slots">
                  <div role="radiogroup" aria-label="Horarios disponibles" className="mt-8 grid gap-7">
                    {groups.map(([p, list]) => (
                      <div key={p}>
                        <p className="label mb-3 text-ash">{p}</p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
                          {list.map((s) => {
                            const on = slot === s;
                            return (
                              <button key={s} type="button" role="radio" aria-checked={on} onClick={() => setSlot(s)} className={cn('relative border px-3 py-3 text-left transition-colors duration-300', on ? 'border-bone' : 'border-line hover:border-bone/60')}>
                                {on && <motion.span layoutId="booking-slot" className="absolute inset-0 bg-bone" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }} aria-hidden />}
                                <span className={cn('relative block text-[15px] tabular-nums', on && 'text-ink')}>{formatTime(s, tz)}</span>
                                <span className={cn('relative mt-0.5 block text-[11px] tabular-nums', on ? 'text-ink/60' : 'text-ash')}>hasta {formatTime(Date.parse(s) + minutes * 60_000, tz)}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </LayoutGroup>
              </>
            ) : (
              <div className="grid min-h-48 place-items-center border border-dashed border-line-2 p-8 text-center">
                <p className="text-sm leading-relaxed text-ash">
                  <Icon name="calendar" size={18} className="mx-auto mb-3 text-bone-2" />
                  {loading ? 'Leyendo la agenda…' : 'Elige un día con horarios para ver las horas libres.'}
                </p>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        {slot && differentTz && (
          <p className="mt-6 text-xs leading-relaxed text-ash">
            En tu zona horaria: {formatTime(slot, localTz!)} ({tzLabel(localTz!)}).
          </p>
        )}
      </div>
    </div>
  );
}

/* ── Piezas ────────────────────────────────────────────────────────────── */

/** Boleto de la cita: se llena en vivo y es la confirmación final. */
function Ticket({
  artist,
  service,
  location,
  slot,
  slotEnd,
  tz,
  deposit,
  onlinePay,
  currency,
  className,
}: {
  artist?: Artist;
  service?: Service;
  location?: Location;
  slot: string | null;
  slotEnd: number | null;
  tz: string;
  deposit: number | null;
  onlinePay: boolean;
  currency: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const rows: [string, string | null][] = [
    ['Sesión', service ? `${service.name} · ${duration(service.duration_minutes)}` : null],
    ['Sede', location ? location.name : null],
    ...(deposit != null ? ([['Depósito', `${formatMoney(deposit, currency)}${onlinePay ? ' · en línea' : ''}`]] as [string, string][]) : []),
  ];
  const notch = 'absolute top-0 h-[18px] w-[18px] -translate-y-1/2 rounded-full border border-line bg-ink';
  return (
    <div className={cn('relative overflow-hidden border border-line bg-ink-2/40', className)}>
      <div className="flex items-center gap-4 p-6">
        {artist?.portrait && (
          <div className="relative h-14 w-11 shrink-0 overflow-hidden">
            <Img media={artist.portrait} sizes="44px" fill />
          </div>
        )}
        <div className="min-w-0">
          <p className="label text-ash">Tu cita</p>
          <p className="mt-1 truncate text-lg">{artist?.name ?? '—'}</p>
        </div>
      </div>
      <div className="relative border-t border-dashed border-line-2 p-6">
        <span className={cn(notch, '-left-[10px]')} aria-hidden />
        <span className={cn(notch, '-right-[10px]')} aria-hidden />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={slot ?? 'none'} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
            {slot ? (
              <>
                <p className="label text-ash">{part(slot, tz, { weekday: 'long' })}</p>
                <p className="display mt-2 flex items-baseline gap-3 leading-none">
                  <span className="text-[clamp(3.4rem,5vw,4.5rem)]">{part(slot, tz, { day: 'numeric' })}</span>
                  <span className="display-italic text-xl text-bone-2">
                    {part(slot, tz, { month: 'long' })} {part(slot, tz, { year: 'numeric' })}
                  </span>
                </p>
                <p className="mt-3 text-sm text-bone-2 tabular-nums">
                  {formatTime(slot, tz)}
                  {slotEnd && <> – {formatTime(slotEnd, tz)}</>} <span className="text-ash">({tzLabel(tz, Date.parse(slot))})</span>
                </p>
              </>
            ) : (
              <p className="display-italic text-2xl text-ash/70">Elige día y hora</p>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <dl className="grid gap-3 border-t border-line p-6">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 text-sm">
            <dt className="shrink-0 text-ash">{k}</dt>
            <dd className={cn('min-w-0 text-right', v ? 'text-bone' : 'text-ash/60')}>{v ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

type Option<T extends string> = { value: T; label: string; hint?: string; media?: MediaRef | null; extra?: (checked: boolean) => React.ReactNode };

function Choices<T extends string>({ label, value, onChange, options, className }: { label: string; value: T | undefined; onChange: (v: T) => void; options: Option<T>[]; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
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
            className={cn('choice group h-full', o.media !== undefined && 'overflow-hidden p-0')}
          >
            {o.media !== undefined && (
              <span className="relative block aspect-[4/5] w-full overflow-hidden bg-ink-2">
                {o.media && (
                  <span className={cn('absolute inset-0 transition-[filter,transform] duration-700 ease-[var(--ease-luxe)] group-hover:scale-[1.04]', checked ? 'grayscale-0' : 'grayscale group-hover:grayscale-0')}>
                    <Img media={o.media} sizes="(min-width: 1024px) 18vw, 45vw" fill />
                  </span>
                )}
              </span>
            )}
            <span className={cn('flex items-start justify-between gap-4', o.media !== undefined && 'px-4 pt-3 pb-4')}>
              <span className="min-w-0">
                <span className="block text-lg leading-tight">{o.label}</span>
                {o.hint && <span className="mt-1 block text-sm leading-snug text-ash">{o.hint}</span>}
              </span>
              <span className={cn('mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors', checked ? 'border-bone bg-bone text-ink' : 'border-line-2')} aria-hidden>
                {checked && <Icon name="check" size={10} />}
              </span>
            </span>
            {o.extra?.(checked)}
          </button>
        );
      })}
    </div>
  );
}
