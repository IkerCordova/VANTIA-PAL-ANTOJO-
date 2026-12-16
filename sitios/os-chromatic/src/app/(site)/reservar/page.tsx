import type { Metadata } from 'next';
import { BookingFlow, type BookingCatalog, type WorkHours } from '@/components/booking/BookingFlow';
import { PageIntro } from '@/components/site/PageIntro';
import { SCHEDULES } from '@/content/seed';
import { getContent } from '@/lib/data/content';
import { isSupabaseConfigured } from '@/lib/env';
import { whatsappLink } from '@/lib/links';
import { pageMeta } from '@/lib/seo';
import { stripeConfigured } from '@/lib/server/stripe';
import { adminClient } from '@/lib/supabase/admin';

export const metadata: Metadata = pageMeta({
  title: 'Reservar una sesión',
  description: 'Elige artista, sesión, sede, día y hora con la disponibilidad real de la agenda. Tu horario queda apartado al instante.',
  path: '/reservar',
});

export const dynamic = 'force-dynamic';

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Horario semanal real por artista y sede: define qué sedes se pueden reservar y se muestra al elegirlas. */
async function weeklyHours(): Promise<Record<string, Record<string, WorkHours[]>>> {
  const db = adminClient();
  const rows: { artist_id: string; location_id: string; weekday: number; start_time: string; end_time: string }[] = db
    ? ((await db.from('artist_schedules').select('artist_id, location_id, weekday, start_time, end_time')).data ?? [])
    : SCHEDULES;
  const map: Record<string, Record<string, WorkHours[]>> = {};
  for (const r of rows) {
    const byLoc = (map[r.artist_id] ??= {});
    (byLoc[r.location_id] ??= []).push({ weekday: r.weekday, start: r.start_time.slice(0, 5), end: r.end_time.slice(0, 5) });
  }
  return map;
}

export default async function BookPage({ searchParams }: { searchParams: Search }) {
  const [c, sp, hours] = await Promise.all([getContent(), searchParams, weeklyHours()]);
  const s = c.settings;
  const wa = whatsappLink(s, 'Hola, quiero agendar una cita.');
  const anyBookable = Object.values(hours).some((l) => Object.keys(l).length);

  if (!s.booking_enabled || !anyBookable) {
    return (
      <PageIntro label="Reservar" title={<>Agenda <span className="display-italic">por mensaje</span></>} lead="Por ahora el estudio agenda directamente por WhatsApp o Instagram. Si aún no tienes diseño, empieza por la cotización.">
        <div className="mt-10 flex flex-wrap gap-3">
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-solid">
              Escribir por WhatsApp
            </a>
          )}
          <a href="/cotizar" className="btn btn-line">
            Cotizar mi idea
          </a>
        </div>
      </PageIntro>
    );
  }

  const artista = one(sp.artista);
  const servicio = one(sp.servicio);
  const cotizacion = one(sp.cotizacion);
  const catalog: BookingCatalog = {
    settings: s,
    artists: c.artists.filter((a) => a.is_active !== false),
    services: c.services.filter((x) => x.is_active),
    locations: c.locations.filter((l) => l.is_active),
    hours,
    onlineDeposit: stripeConfigured(),
    uploadsEnabled: isSupabaseConfigured,
    initial: {
      artistId: artista ? c.artists.find((a) => a.slug === artista)?.id : undefined,
      serviceId: servicio ? c.services.find((x) => x.slug === servicio)?.id : undefined,
      quoteCode: cotizacion && /^COT-[2-9A-HJ-NP-Z]{6}$/.test(cotizacion.toUpperCase()) ? cotizacion.toUpperCase() : undefined,
    },
  };

  return (
    <>
      <PageIntro
        label="Agenda"
        title={
          <>
            Reserva <span className="display-italic">tu sesión</span>
          </>
        }
        lead="Disponibilidad real de la agenda del artista. Eliges día y hora, el horario queda apartado y el estudio confirma tu cita."
      />
      <BookingFlow catalog={catalog} />
    </>
  );
}
