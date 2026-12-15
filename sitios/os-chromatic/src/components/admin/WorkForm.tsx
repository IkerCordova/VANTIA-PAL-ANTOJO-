import { deleteWork, saveWork } from '@/app/actions/admin/content';
import { ActionForm } from './ActionForm';
import { Area, Check, Checks, Section, Select, Text } from './fields';
import { MediaInput } from './MediaInput';
import { BODY_ZONE_LABEL, COLOR_LABEL } from '@/lib/labels';
import { BODY_ZONES, COLOR_MODES, type MediaRef } from '@/lib/types';

interface WorkRow {
  id: string;
  title: string;
  slug: string;
  artist_id: string;
  style_ids: string[];
  color_mode: string | null;
  body_zone: string | null;
  description: string | null;
  session_hours: number | null;
  sessions: number | null;
  image: MediaRef;
  is_featured: boolean;
  is_healed: boolean;
  is_published: boolean;
  sort: number;
}

export function WorkForm({ work, artists, styles, canPickArtist }: { work?: WorkRow; artists: { id: string; name: string }[]; styles: { id: string; name: string }[]; canPickArtist: boolean }) {
  return (
    <div className="grid gap-12">
      <ActionForm action={saveWork} submit={work ? 'Guardar cambios' : 'Crear pieza'}>
        {work && <input type="hidden" name="id" value={work.id} />}
        <Section title="Imagen" description="Se reduce a 2400 px y se sirve en AVIF/WebP según el dispositivo.">
          <MediaInput name="image" folder="works" defaultValue={work?.image} required />
        </Section>
        <Section title="Ficha" description="Describe solo lo que se ve: el sitio no agrega datos que no captures aquí.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Text label="Título" name="title" defaultValue={work?.title} required />
            <Text label="Slug (URL)" name="slug" defaultValue={work?.slug} hint="Se genera del título si lo dejas vacío." />
            {canPickArtist ? (
              <Select label="Artista" name="artist_id" defaultValue={work?.artist_id ?? artists[0]?.id} options={artists.map((a) => ({ value: a.id, label: a.name }))} required />
            ) : null}
            <Select label="Color" name="color_mode" defaultValue={work?.color_mode} options={[{ value: '', label: 'Sin definir' }, ...COLOR_MODES.map((c) => ({ value: c, label: COLOR_LABEL[c] }))]} />
            <Select label="Zona" name="body_zone" defaultValue={work?.body_zone} options={[{ value: '', label: 'Sin definir' }, ...BODY_ZONES.map((z) => ({ value: z, label: BODY_ZONE_LABEL[z] }))]} />
            <Text label="Sesiones" name="sessions" inputMode="numeric" defaultValue={work?.sessions ?? ''} />
            <Text label="Horas de trabajo" name="session_hours" inputMode="decimal" defaultValue={work?.session_hours ?? ''} />
            <Text label="Orden" name="sort" inputMode="numeric" defaultValue={work?.sort ?? 0} />
          </div>
          <Checks label="Estilos" name="style_ids" options={styles.map((s) => ({ value: s.id, label: s.name }))} selected={work?.style_ids ?? []} />
          <Area label="Descripción" name="description" defaultValue={work?.description ?? ''} />
          <div className="flex flex-wrap gap-8">
            <Check label="Publicada" name="is_published" defaultChecked={work?.is_published ?? true} />
            <Check label="Destacada en inicio" name="is_featured" defaultChecked={work?.is_featured} />
            <Check label="Foto ya cicatrizada" name="is_healed" defaultChecked={work?.is_healed} />
          </div>
        </Section>
      </ActionForm>
      {work && (
        <ActionForm action={deleteWork} submit="Eliminar pieza" variant="line" confirm="¿Eliminar esta pieza del portafolio?">
          <input type="hidden" name="id" value={work.id} />
        </ActionForm>
      )}
    </div>
  );
}
