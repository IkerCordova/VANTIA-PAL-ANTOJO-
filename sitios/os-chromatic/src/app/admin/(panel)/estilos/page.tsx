import type { Metadata } from 'next';
import { saveStyle } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, Badge, Check, PageHead, Text } from '@/components/admin/fields';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Estilos' };

export default async function StylesAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const { data } = await db.from('styles').select('*').order('sort');
  return (
    <>
      <PageHead title="Estilos" description="Solo los estilos marcados como “Se trabaja en el estudio” aparecen en el sitio y en el cotizador." />
      <div className="grid gap-4">
        {(data ?? []).map((s) => (
          <details key={s.id} className="group border border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 hover:bg-ink-2">
              <span className="text-lg">{s.name}</span>
              {s.is_offered ? <Badge>En el estudio</Badge> : <Badge tone="dashed">Oculto</Badge>}
            </summary>
            <div className="border-t border-line p-5">
              <ActionForm action={saveStyle}>
                <input type="hidden" name="id" value={s.id} />
                <div className="grid gap-6 sm:grid-cols-[1fr_8rem_8rem]">
                  <Text label="Nombre" name="name" defaultValue={s.name} required />
                  <Text label="Detalle (1–5)" name="detail_level" inputMode="numeric" defaultValue={s.detail_level} />
                  <Text label="Orden" name="sort" inputMode="numeric" defaultValue={s.sort} />
                </div>
                <Text label="Resumen" name="summary" defaultValue={s.summary} />
                <Area label="Descripción" name="description" defaultValue={s.description} />
                <Area label="Características (una por línea)" name="characteristics" defaultValue={(s.characteristics ?? []).join('\n')} />
                <Check label="Se trabaja en el estudio" name="is_offered" defaultChecked={s.is_offered} />
              </ActionForm>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
