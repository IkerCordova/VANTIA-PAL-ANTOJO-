import type { Metadata } from 'next';
import Link from 'next/link';
import { addTimeOff, saveSchedule, setScheduleConfirmed } from '@/app/actions/admin/studio';
import { ActionForm } from '@/components/admin/ActionForm';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { Empty, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { WeekRanges } from '@/components/admin/WeekRanges';
import { formatDateLong, formatDateTime, timeKeyIn, tzLabel } from '@/lib/booking/time';
import { adminCatalog } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import { cn } from '@/lib/cn';

export const metadata: Metadata = { title: 'Horarios y bloqueos' };

/** Los bloqueos de días completos se leen como fechas, no como medianoche a medianoche. */
function blockRange(startIso: string, endIso: string, tz: string) {
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  if (timeKeyIn(tz, start) === '00:00' && timeKeyIn(tz, end) === '00:00') {
    const a = formatDateLong(start, tz);
    const b = formatDateLong(end - 1, tz);
    return a === b ? `${a} · día completo` : `${a} → ${b} · días completos`;
  }
  return `${formatDateTime(start, tz)} → ${formatDateTime(end, tz)}`;
}

export default async function SchedulesAdmin({ searchParams }: { searchParams: Promise<{ artista?: string }> }) {
  const [{ artista }, { db, staff }] = await Promise.all([searchParams, requireStaff()]);
  const admin = isAdminRole(staff?.role);
  const cat = await adminCatalog(db);
  const artist = admin ? (cat.artists.find((a) => a.slug === artista) ?? cat.artists.find((a) => a.is_active) ?? cat.artists[0]) : cat.artists.find((a) => a.id === staff?.artistId);
  if (!artist) {
    return (
      <>
        <PageHead title="Horarios y bloqueos" />
        <Empty>{admin ? 'Primero da de alta a un artista.' : 'Tu cuenta no está ligada a un perfil de artista. Pide al dueño que lo haga en Equipo.'}</Empty>
      </>
    );
  }
  const now = new Date().toISOString();
  const [{ data: schedules }, { data: blocks }, { data: settings }] = await Promise.all([
    db.from('artist_schedules').select('location_id, weekday, start_time, end_time').eq('artist_id', artist.id),
    db.from('time_off').select('id, artist_id, location_id, starts_at, ends_at, reason').gt('ends_at', now).or(`artist_id.eq.${artist.id},artist_id.is.null`).order('starts_at'),
    db.from('settings').select('schedule_confirmed').eq('id', 1).single(),
  ]);
  const locations = cat.locations.filter((l) => (artist.location_ids ?? []).includes(l.id));
  const defaultTz = locations[0]?.timezone ?? cat.locations[0]?.timezone ?? 'America/Mazatlan';
  const confirmed = Boolean(settings?.schedule_confirmed);

  return (
    <>
      <PageHead title="Horarios y bloqueos" description="La disponibilidad del sitio se calcula con estos horarios, la duración de cada servicio, el margen entre citas, los bloqueos y las citas existentes." />

      {admin && (
        <div className={cn('mb-10 flex flex-wrap items-center justify-between gap-6 border p-6', confirmed ? 'border-line' : 'border-dashed border-line-2')}>
          <div className="max-w-xl">
            <p className="label text-ash">{confirmed ? 'Reservas en línea activas' : 'Reservas en línea en pausa'}</p>
            <p className="mt-2 text-sm leading-relaxed text-bone-2">
              {confirmed
                ? 'El sitio muestra horarios reales y acepta solicitudes de cita con este horario.'
                : 'El horario actual es de muestra. Mientras no lo confirmes, el sitio no acepta citas en línea y ofrece WhatsApp en su lugar.'}
            </p>
          </div>
          <ActionForm action={setScheduleConfirmed} submit={confirmed ? 'Pausar reservas en línea' : 'Confirmar horario y activar'} variant={confirmed ? 'line' : 'solid'} inline confirm={confirmed ? undefined : '¿El horario de todos los artistas ya es el real?'}>
            <input type="hidden" name="value" value={confirmed ? 'false' : 'true'} />
          </ActionForm>
        </div>
      )}

      {admin && cat.artists.length > 1 && (
        <nav aria-label="Artista" className="mb-10 flex flex-wrap gap-2">
          {cat.artists.map((a) => (
            <Link key={a.id} href={`/admin/horarios?artista=${a.slug}`} aria-current={a.id === artist.id ? 'page' : undefined} className={cn('label border px-3 py-2', a.id === artist.id ? 'border-bone bg-bone text-ink' : 'border-line-2 text-ash hover:text-bone')}>
              {a.name}
            </Link>
          ))}
        </nav>
      )}

      <div className="grid gap-12">
        {!locations.length && <Empty>{artist.name} no tiene sedes asignadas. Asígnalas en su perfil de artista.</Empty>}
        {locations.map((l) => (
          <Section key={l.id} title={`${artist.name} · ${l.name}`} description={`Zona horaria: ${tzLabel(l.timezone)}.`}>
            <ActionForm action={saveSchedule} submit="Guardar horario">
              <input type="hidden" name="artist_id" value={artist.id} />
              <input type="hidden" name="location_id" value={l.id} />
              <WeekRanges prefix="d" ranges={(schedules ?? []).filter((s) => s.location_id === l.id).map((s) => ({ weekday: s.weekday, start: s.start_time, end: s.end_time }))} />
            </ActionForm>
          </Section>
        ))}

        <Section title="Bloqueos" description="Vacaciones, convenciones, días libres o mantenimiento. Los bloqueos del estudio aplican a todos los artistas.">
          {blocks?.length ? (
            <ul className="border-t border-line">
              {blocks.map((b) => {
                const tz = cat.location.get(b.location_id ?? '')?.timezone ?? defaultTz;
                return (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-4">
                    <div>
                      <p className="text-sm first-letter:uppercase">{blockRange(b.starts_at, b.ends_at, tz)}</p>
                      <p className="mt-1 text-xs text-ash">
                        {b.artist_id ? cat.artist.get(b.artist_id)?.name : 'Todo el estudio'}
                        {b.location_id ? ` · ${cat.location.get(b.location_id)?.name}` : ''}
                        {b.reason ? ` · ${b.reason}` : ''}
                      </p>
                    </div>
                    {(admin || b.artist_id === staff?.artistId) && <DeleteButton table="time_off" id={b.id} label="Quitar" confirm="¿Quitar este bloqueo? Esos días vuelven a estar disponibles." />}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Sin bloqueos próximos.</Empty>
          )}
          <ActionForm action={addTimeOff} submit="Agregar bloqueo" resetOnSuccess>
            <div className="grid gap-6 sm:grid-cols-2">
              <Select label="Aplica a" name="artist_id" defaultValue={artist.id} options={[{ value: artist.id, label: artist.name }, ...(admin ? [{ value: '', label: 'Todo el estudio' }] : [])]} />
              <Select label="Sede" name="location_id" options={[{ value: '', label: 'Todas' }, ...locations.map((l) => ({ value: l.id, label: l.name }))]} />
            </div>
            <div className="grid gap-6 sm:grid-cols-4">
              <Text label="Desde" name="from_date" type="date" required className="[&_input]:[color-scheme:dark]" />
              <Text label="Hora (opcional)" name="from_time" type="time" className="[&_input]:[color-scheme:dark]" />
              <Text label="Hasta" name="to_date" type="date" className="[&_input]:[color-scheme:dark]" hint="Vacío = el mismo día." />
              <Text label="Hora (opcional)" name="to_time" type="time" className="[&_input]:[color-scheme:dark]" hint="Sin horas = días completos." />
            </div>
            <Text label="Motivo (interno)" name="reason" placeholder="Convención, vacaciones…" />
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
