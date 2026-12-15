import type { Metadata } from 'next';
import { saveLocation, saveSettings } from '@/app/actions/admin/studio';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, Badge, Check, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { WeekRanges } from '@/components/admin/WeekRanges';
import { requireRole } from '@/lib/server/admin';
import { TIMEZONES } from '@/lib/timezones';
import type { Location, StudioSettings } from '@/lib/types';

export const metadata: Metadata = { title: 'Ajustes y sedes' };

const REMINDERS = [72, 48, 24, 12, 3];

function LocationFields({ l }: { l?: Location }) {
  return (
    <>
      {l && <input type="hidden" name="id" value={l.id} />}
      <div className="grid gap-6 sm:grid-cols-3">
        <Text label="Nombre" name="name" defaultValue={l?.name} required />
        <Text label="Ciudad" name="city" defaultValue={l?.city} required />
        <Text label="Estado" name="state" defaultValue={l?.state} required />
      </div>
      <Text label="Dirección" name="address" defaultValue={l?.address ?? ''} hint="Vacía = “Por confirmar”. Sin dirección ni coordenadas no se muestra mapa." />
      <div className="grid gap-6 sm:grid-cols-[1fr_9rem_9rem]">
        <Text label="Enlace de Google Maps" name="maps_url" type="url" defaultValue={l?.maps_url ?? ''} />
        <Text label="Latitud" name="lat" inputMode="decimal" defaultValue={l?.lat ?? ''} />
        <Text label="Longitud" name="lng" inputMode="decimal" defaultValue={l?.lng ?? ''} />
      </div>
      <div className="grid gap-6 sm:grid-cols-[1fr_12rem_6rem]">
        <Select label="Zona horaria" name="timezone" defaultValue={l?.timezone ?? 'America/Mazatlan'} options={TIMEZONES} />
        <Text label="Teléfono de la sede" name="phone" type="tel" defaultValue={l?.phone ?? ''} />
        <Text label="Orden" name="sort" inputMode="numeric" defaultValue={l?.sort ?? 0} />
      </div>
      <div>
        <p className="label mb-3 text-ash">Horario de atención (público)</p>
        <WeekRanges prefix="h" ranges={(l?.hours ?? []).map((h) => ({ weekday: h.weekday, start: h.open, end: h.close }))} />
        <p className="mt-2 text-xs text-ash">Es el horario que se muestra en Contacto. La agenda de citas se define por artista en Horarios.</p>
      </div>
      <Check label="Sede activa (visible en el sitio)" name="is_active" defaultChecked={l?.is_active ?? true} />
    </>
  );
}

export default async function SettingsAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const [{ data: s }, { data: priv }, { data: locations }] = await Promise.all([
    db.from('settings').select('*').eq('id', 1).single<StudioSettings>(),
    db.from('settings_private').select('notify_email').eq('id', 1).maybeSingle(),
    db.from('locations').select('*').order('sort'),
  ]);
  if (!s) return <PageHead title="Ajustes" description="No se encontró la fila de ajustes. Ejecuta el seed de Supabase." />;

  return (
    <>
      <PageHead title="Ajustes y sedes" description="Todo lo que el sitio afirma sobre el estudio sale de aquí. Lo que dejes vacío aparece como “Por confirmar” (o se oculta, si desactivas esa marca)." />
      <div className="grid gap-14">
        <Section title="Marca y contacto" description="Datos públicos: encabezado, pie de página, Contacto y datos estructurados para Google.">
          <ActionForm action={saveSettings}>
            <input type="hidden" name="section" value="identity" />
            <div className="grid gap-6 sm:grid-cols-2">
              <Text label="Marca" name="brand_name" defaultValue={s.brand_name} required />
              <Text label="Nombre legal o comercial del estudio" name="studio_name" defaultValue={s.studio_name ?? ''} />
            </div>
            <Text label="Frase corta" name="tagline" defaultValue={s.tagline} />
            <Area label="Descripción (SEO y redes)" name="description" defaultValue={s.description} rows={3} />
            <div className="grid gap-6 sm:grid-cols-3">
              <Text label="Correo público" name="email" type="email" defaultValue={s.email ?? ''} />
              <Text label="Teléfono" name="phone" type="tel" defaultValue={s.phone ?? ''} />
              <Text label="WhatsApp" name="whatsapp" inputMode="tel" defaultValue={s.whatsapp ?? ''} hint="Con lada de país: 52 + 10 dígitos." />
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              <Text label="Instagram" name="instagram_url" type="url" defaultValue={s.instagram_url ?? ''} />
              <Text label="TikTok" name="tiktok_url" type="url" defaultValue={s.tiktok_url ?? ''} />
              <Text label="Facebook" name="facebook_url" type="url" defaultValue={s.facebook_url ?? ''} />
              <Text label="Threads" name="threads_url" type="url" defaultValue={s.threads_url ?? ''} />
            </div>
            <Text label="Video de portada (URL https, opcional)" name="hero_video_url" type="url" defaultValue={s.hero_video_url ?? ''} hint="MP4 corto, sin audio. Si está vacío, la portada usa los trabajos destacados." />
            <Check label="Marcar datos faltantes como “Por confirmar”" name="show_pending" defaultChecked={s.show_pending} hint="Desactívalo cuando todo esté completo: lo que falte se oculta en lugar de marcarse." />
          </ActionForm>
        </Section>

        <Section title="Avisos internos" description="Adónde llegan los correos de nuevas cotizaciones, citas y mensajes. No se muestra en el sitio.">
          <ActionForm action={saveSettings}>
            <input type="hidden" name="section" value="private" />
            <Text label="Correo para avisos" name="notify_email" type="email" defaultValue={priv?.notify_email ?? ''} />
          </ActionForm>
        </Section>

        <Section title="Reservas" description="Reglas de la agenda en línea. Los cambios aplican de inmediato a la disponibilidad.">
          <ActionForm action={saveSettings}>
            <input type="hidden" name="section" value="booking" />
            <Check label="Aceptar solicitudes de cita en línea" name="booking_enabled" defaultChecked={s.booking_enabled} hint={s.schedule_confirmed ? undefined : 'Además, confirma el horario en Horarios para que el sitio acepte citas.'} />
            <div className="grid gap-6 sm:grid-cols-3">
              <Text label="Anticipación mínima (horas)" name="min_notice_hours" inputMode="numeric" defaultValue={s.min_notice_hours} />
              <Text label="Agenda abierta (días)" name="max_advance_days" inputMode="numeric" defaultValue={s.max_advance_days} />
              <Text label="Intervalo de horarios (min)" name="slot_interval_minutes" inputMode="numeric" defaultValue={s.slot_interval_minutes} />
              <Text label="Margen entre citas (min)" name="buffer_minutes" inputMode="numeric" defaultValue={s.buffer_minutes} hint="Limpieza y preparación." />
              <Text label="Apartado sin pago (min)" name="pending_hold_minutes" inputMode="numeric" defaultValue={s.pending_hold_minutes} hint="Tiempo que se guarda un horario mientras se paga el depósito." />
            </div>
            <fieldset>
              <legend className="label mb-3 text-ash">Recordatorios por correo</legend>
              <div className="flex flex-wrap gap-2">
                {REMINDERS.map((h) => (
                  <label key={h} className="choice flex-row items-center gap-2 px-3 py-2 text-sm">
                    <input type="checkbox" name="reminder_hours" value={h} defaultChecked={s.reminder_hours.includes(h)} className="h-3.5 w-3.5 accent-[var(--color-bone)]" />
                    {h} h antes
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-[1fr_12rem_12rem]">
              <Check label="Pedir depósito para apartar" name="deposit_required" defaultChecked={s.deposit_required} hint="Solo aplica a servicios marcados con “Requiere depósito”. Con Stripe conectado se paga en línea; sin Stripe, el estudio lo coordina." />
              <Select
                label="Tipo"
                name="deposit_type"
                defaultValue={s.deposit_type}
                options={[
                  { value: 'fixed', label: 'Monto fijo' },
                  { value: 'percent', label: 'Porcentaje' },
                ]}
              />
              <Text label={`Monto (${s.currency} o %)`} name="deposit_amount" inputMode="decimal" defaultValue={s.deposit_amount ?? ''} />
            </div>
          </ActionForm>
        </Section>

        <Section title="Políticas y cotizador" description="Se muestran en la reserva, en Preguntas frecuentes y en los correos.">
          <ActionForm action={saveSettings}>
            <input type="hidden" name="section" value="policies" />
            <Area label="Política de cancelación y cambios" name="cancellation_policy" defaultValue={s.cancellation_policy ?? ''} rows={4} />
            <Area label="Métodos de pago" name="payment_methods" defaultValue={s.payment_methods ?? ''} rows={2} />
            <Area label="Retoques" name="touch_up_policy" defaultValue={s.touch_up_policy ?? ''} rows={3} />
            <div className="grid gap-4 border-t border-line pt-6">
              <Check label="Cotizador en línea activo" name="quotes_enabled" defaultChecked={s.quotes_enabled} />
              <Check label="Mostrar rango estimado al cliente" name="show_estimates" defaultChecked={s.show_estimates} hint="Si lo desactivas, el cliente envía su idea sin ver cifras y el estudio responde con el precio." />
            </div>
          </ActionForm>
        </Section>

        {(locations ?? []).map((l: Location) => (
          <Section key={l.id} title={`Sede · ${l.name}`} description={`${l.city}, ${l.state}`}>
            {!l.is_active && <Badge tone="dashed">Inactiva</Badge>}
            <ActionForm action={saveLocation}>
              <LocationFields l={l} />
            </ActionForm>
          </Section>
        ))}

        <Section title="Nueva sede" description="Para estudios invitados o una segunda ubicación.">
          <details className="border border-line">
            <summary className="label cursor-pointer list-none p-5 text-ash hover:text-bone">Agregar sede</summary>
            <div className="border-t border-line p-5">
              <ActionForm action={saveLocation} submit="Crear sede">
                <LocationFields />
              </ActionForm>
            </div>
          </details>
        </Section>
      </div>
    </>
  );
}
