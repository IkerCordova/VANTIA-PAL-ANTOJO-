import type { Metadata } from 'next';
import { saveFaq } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { Area, Check, PageHead, Section, Text } from '@/components/admin/fields';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Preguntas frecuentes' };

const KEY_NOTE: Record<string, string> = {
  deposit: 'Si la dejas vacía se responde con la configuración de depósitos de Ajustes.',
  payment_methods: 'Si la dejas vacía se responde con los métodos de pago de Ajustes.',
  reschedule: 'Si la dejas vacía se responde con la política de cancelación de Ajustes.',
};

export default async function FaqAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const { data } = await db.from('faqs').select('*').order('sort');
  return (
    <>
      <PageHead title="Preguntas frecuentes" description="Aparecen en Contacto y en el inicio. Las que dependen de políticas del estudio se responden solas desde Ajustes." />
      <div className="grid gap-12">
        <Section title="Agregar pregunta">
          <ActionForm action={saveFaq} submit="Agregar" resetOnSuccess>
            <Text label="Pregunta" name="question" required />
            <Area label="Respuesta" name="answer" />
            <div className="flex flex-wrap items-end gap-8">
              <Text label="Orden" name="sort" inputMode="numeric" defaultValue={(data?.length ?? 0) + 1} className="max-w-32" />
              <Check label="Publicada" name="is_published" defaultChecked />
            </div>
          </ActionForm>
        </Section>
        {(data ?? []).map((f) => (
          <Section key={f.id} title={f.question} description={f.key ? KEY_NOTE[f.key] : undefined}>
            <ActionForm action={saveFaq}>
              <input type="hidden" name="id" value={f.id} />
              <Text label="Pregunta" name="question" defaultValue={f.question} />
              <Area label="Respuesta" name="answer" defaultValue={f.answer ?? ''} rows={5} />
              <div className="flex flex-wrap items-end gap-8">
                <Text label="Orden" name="sort" inputMode="numeric" defaultValue={f.sort} className="max-w-32" />
                <Check label="Publicada" name="is_published" defaultChecked={f.is_published} />
              </div>
            </ActionForm>
            {!f.key && <DeleteButton table="faqs" id={f.id} />}
          </Section>
        ))}
      </div>
    </>
  );
}
