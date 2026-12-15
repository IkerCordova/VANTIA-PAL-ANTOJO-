import type { Metadata } from 'next';
import { saveReview } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { DeleteButton } from '@/components/admin/DeleteButton';
import { Area, Badge, Check, Empty, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { adminCatalog } from '@/lib/server/admin-data';
import { requireRole } from '@/lib/server/admin';

export const metadata: Metadata = { title: 'Reseñas' };

export default async function ReviewsAdmin() {
  const { db } = await requireRole(['owner', 'admin']);
  const [{ data }, cat] = await Promise.all([db.from('reviews').select('*').order('published_at', { ascending: false }), adminCatalog(db)]);
  const artists = [{ value: '', label: 'Estudio' }, ...cat.artists.map((a) => ({ value: a.id, label: a.name }))];
  const sources = [
    { value: 'google', label: 'Google (pública)' },
    { value: 'direct', label: 'Directa (con permiso del cliente)' },
  ];
  return (
    <>
      <PageHead title="Reseñas" description="La sección de reseñas solo aparece en el sitio cuando hay al menos una publicada. Nunca agregues testimonios inventados." />
      <div className="grid gap-12">
        <Section title="Agregar reseña">
          <ActionForm action={saveReview} submit="Agregar" resetOnSuccess>
            <div className="grid gap-6 sm:grid-cols-3">
              <Text label="Nombre como aparece" name="client_name" required />
              <Select label="Origen" name="source" options={sources} />
              <Text label="Calificación (1–5)" name="rating" inputMode="numeric" defaultValue={5} />
              <Text label="Enlace a la reseña" name="source_url" type="url" />
              <Select label="Artista" name="artist_id" options={artists} />
              <Text label="Fecha" name="published_at" type="date" className="[&_input]:[color-scheme:dark]" />
            </div>
            <Area label="Texto (tal cual lo escribió el cliente)" name="body" required />
            <Check label="Confirmo que es una reseña real y que puedo publicarla" name="verified" />
            <Check label="Publicar" name="is_published" defaultChecked />
          </ActionForm>
        </Section>
        {!data?.length && <Empty>Aún no hay reseñas. La sección permanece oculta en el sitio.</Empty>}
        {(data ?? []).map((r) => (
          <Section key={r.id} title={r.client_name} description={`${'★'.repeat(r.rating)} · ${r.source === 'google' ? 'Google' : 'Directa'}`}>
            <ActionForm action={saveReview}>
              <input type="hidden" name="id" value={r.id} />
              <div className="grid gap-6 sm:grid-cols-3">
                <Text label="Nombre" name="client_name" defaultValue={r.client_name} />
                <Select label="Origen" name="source" options={sources} defaultValue={r.source} />
                <Text label="Calificación" name="rating" inputMode="numeric" defaultValue={r.rating} />
                <Text label="Enlace" name="source_url" type="url" defaultValue={r.source_url ?? ''} />
                <Select label="Artista" name="artist_id" options={artists} defaultValue={r.artist_id ?? ''} />
                <Text label="Fecha" name="published_at" type="date" defaultValue={String(r.published_at).slice(0, 10)} className="[&_input]:[color-scheme:dark]" />
              </div>
              <Area label="Texto" name="body" defaultValue={r.body} />
              <Check label="Publicada" name="is_published" defaultChecked={r.is_published} />
            </ActionForm>
            <div className="flex items-center gap-3">
              {!r.is_published && <Badge tone="dashed">Oculta</Badge>}
              <DeleteButton table="reviews" id={r.id} />
            </div>
          </Section>
        ))}
      </div>
    </>
  );
}
