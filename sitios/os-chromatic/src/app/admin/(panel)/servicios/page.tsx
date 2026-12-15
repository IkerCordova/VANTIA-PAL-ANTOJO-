import type { Metadata } from 'next';
import { saveService } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { Area, Check, PageHead, Section, Text } from '@/components/admin/fields';
import { getContent } from '@/lib/data/content';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Servicios' };

type Row = { id?: string; name?: string; slug?: string; description?: string; duration_minutes?: number; deposit_amount?: number | null; requires_deposit?: boolean; is_active?: boolean; sort?: number };

function Fields({ s, currency }: { s: Row; currency: string }) {
  return (
    <>
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <div className="grid gap-6 sm:grid-cols-[1fr_10rem_10rem_6rem]">
        <Text label="Nombre" name="name" defaultValue={s.name} required />
        <Text label="Duración (min)" name="duration_minutes" inputMode="numeric" defaultValue={s.duration_minutes ?? 60} required />
        <Text label={`Depósito (${currency})`} name="deposit_amount" inputMode="decimal" defaultValue={s.deposit_amount ?? ''} hint="Vacío = usa el general." />
        <Text label="Orden" name="sort" inputMode="numeric" defaultValue={s.sort ?? 0} />
      </div>
      <Area label="Descripción" name="description" defaultValue={s.description ?? ''} rows={2} />
      <div className="flex flex-wrap gap-8">
        <Check label="Activo (se puede reservar)" name="is_active" defaultChecked={s.is_active ?? true} />
        <Check label="Requiere depósito" name="requires_deposit" defaultChecked={s.requires_deposit} />
      </div>
    </>
  );
}

export default async function ServicesAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const [{ data }, { settings }] = await Promise.all([db.from('services').select('*').order('sort'), getContent()]);
  return (
    <>
      <PageHead title="Servicios" description="Tipos de cita que el cliente puede reservar. La duración define cuánto bloquea en la agenda (más el margen general)." />
      <div className="grid gap-12">
        {(data ?? []).map((s) => (
          <Section key={s.id} title={s.name}>
            <ActionForm action={saveService}>
              <Fields s={{ ...s, deposit_amount: s.deposit_amount == null ? null : Number(s.deposit_amount) }} currency={settings.currency} />
            </ActionForm>
            <DeleteButton table="services" id={s.id} confirm="¿Eliminar este servicio? Si tiene citas, desactívalo en su lugar." />
          </Section>
        ))}
        <Section title="Nuevo servicio">
          <ActionForm action={saveService} submit="Agregar" resetOnSuccess>
            <Fields s={{}} currency={settings.currency} />
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
