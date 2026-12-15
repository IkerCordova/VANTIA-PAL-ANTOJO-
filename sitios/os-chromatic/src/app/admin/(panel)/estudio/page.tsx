import type { Metadata } from 'next';
import { saveStudioMedia } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { Check, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { MediaInput } from '@/components/admin/MediaInput';
import { STUDIO_MEDIA_LABEL } from '@/lib/labels';
import { requireRole } from '@/lib/server/admin';
import { STUDIO_MEDIA_CATEGORIES, type MediaRef } from '@/lib/types';

export const metadata: Metadata = { title: 'Fotos del estudio' };

const categories = STUDIO_MEDIA_CATEGORIES.map((c) => ({ value: c, label: STUDIO_MEDIA_LABEL[c] }));

export default async function StudioAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const { data } = await db.from('studio_media').select('*').order('sort');
  return (
    <>
      <PageHead title="Fotos del estudio" description="Fachada, recepción, estaciones, espacios privados y equipo. Las categorías sin foto aparecen como “Por confirmar” en la página El estudio." />
      <div className="grid gap-12">
        <Section title="Agregar foto">
          <ActionForm action={saveStudioMedia} submit="Agregar">
            <MediaInput name="image" folder="studio" required label="Foto" />
            <div className="grid gap-6 sm:grid-cols-[14rem_1fr_6rem]">
              <Select label="Categoría" name="category" options={categories} required />
              <Text label="Pie de foto" name="caption" />
              <Text label="Orden" name="sort" inputMode="numeric" defaultValue={0} />
            </div>
            <Check label="Publicada" name="is_published" defaultChecked />
          </ActionForm>
        </Section>
        {(data ?? []).map((m) => (
          <Section key={m.id} title={STUDIO_MEDIA_LABEL[m.category as keyof typeof STUDIO_MEDIA_LABEL]}>
            <ActionForm action={saveStudioMedia}>
              <input type="hidden" name="id" value={m.id} />
              <MediaInput name="image" folder="studio" defaultValue={m.image as MediaRef} label="Foto" />
              <div className="grid gap-6 sm:grid-cols-[14rem_1fr_6rem]">
                <Select label="Categoría" name="category" defaultValue={m.category} options={categories} />
                <Text label="Pie de foto" name="caption" defaultValue={m.caption ?? ''} />
                <Text label="Orden" name="sort" inputMode="numeric" defaultValue={m.sort} />
              </div>
              <Check label="Publicada" name="is_published" defaultChecked={m.is_published} />
            </ActionForm>
            <DeleteButton table="studio_media" id={m.id} />
          </Section>
        ))}
      </div>
    </>
  );
}
