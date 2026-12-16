import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { saveArtist } from '@/app/actions/admin/content';
import { ActionForm } from '@/components/admin/ActionForm';
import { Area, Check, Checks, PageHead, Section, Text } from '@/components/admin/fields';
import { MediaInput } from '@/components/admin/MediaInput';
import { Icon } from '@/components/ui/Icon';
import { adminCatalog } from '@/lib/server/admin-data';
import { isAdminRole, requireStaff } from '@/lib/server/admin';
import type { Artist } from '@/lib/types';

export const metadata: Metadata = { title: 'Artista' };

export default async function ArtistEdit({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { db, staff }] = await Promise.all([params, requireStaff()]);
  const admin = isAdminRole(staff?.role);
  const isNew = id === 'nuevo';
  if (!admin && (isNew || id !== staff?.artistId)) redirect('/admin');
  const [cat, res] = await Promise.all([adminCatalog(db), isNew ? Promise.resolve({ data: null }) : db.from('artists').select('*').eq('id', id).maybeSingle()]);
  if (!isNew && !res.data) notFound();
  const a = res.data as Artist | null;
  return (
    <>
      {admin && (
        <Link href="/admin/artistas" className="label link mb-8 inline-flex items-center gap-2 text-ash">
          <Icon name="arrowLeft" size={14} /> Artistas
        </Link>
      )}
      <PageHead title={a?.name ?? 'Nuevo artista'}>
        {a && (
          <a href={`/artistas/${a.slug}`} target="_blank" className="label link text-ash">
            Ver perfil
          </a>
        )}
      </PageHead>
      <ActionForm action={saveArtist} submit={a ? 'Guardar cambios' : 'Crear artista'}>
        {a && <input type="hidden" name="id" value={a.id} />}
        <Section title="Retrato">
          <MediaInput name="portrait" folder="artists" defaultValue={a?.portrait} label="Retrato" />
        </Section>
        <Section title="Perfil" description="Datos que aparecen en su página. Deja vacío lo que no esté confirmado.">
          <div className="grid gap-6 sm:grid-cols-2">
            <Text label="Nombre" name="name" defaultValue={a?.name} required />
            <Text label="Nombre artístico" name="artistic_name" defaultValue={a?.artistic_name} />
            {admin && <Text label="Slug (URL)" name="slug" defaultValue={a?.slug} />}
            <Text label="Especialidad" name="specialty" defaultValue={a?.specialty} />
            <Text label="Años de experiencia" name="years_experience" inputMode="numeric" defaultValue={a?.years_experience ?? ''} />
            <Text label="Nota de disponibilidad" name="availability_note" defaultValue={a?.availability_note ?? ''} hint="Ej. “Agenda abierta para enero”." />
          </div>
          <Area label="Biografía" name="bio" rows={8} defaultValue={(a?.bio ?? []).join('\n\n')} hint="Separa párrafos con una línea en blanco." />
          <Area label="Manifiesto" name="manifesto" rows={3} maxLength={600} defaultValue={a?.manifesto ?? ''} hint="Una frase propia que abre su perfil. Si se deja vacío, el perfil muestra el manifiesto del estudio." />
          <Checks label="Estilos que trabaja" name="style_ids" options={cat.styles.map((s) => ({ value: s.id, label: s.name }))} selected={a?.style_ids ?? []} />
          {admin && <Checks label="Sedes donde atiende" name="location_ids" options={cat.locations.map((l) => ({ value: l.id, label: l.name }))} selected={a?.location_ids ?? []} />}
        </Section>
        <Section title="Redes y marcas">
          <div className="grid gap-6 sm:grid-cols-2">
            <Text label="Instagram (URL)" name="instagram" type="url" defaultValue={a?.socials?.instagram ?? ''} />
            <Text label="TikTok (URL)" name="tiktok" type="url" defaultValue={a?.socials?.tiktok ?? ''} />
            <Text label="Facebook (URL)" name="facebook" type="url" defaultValue={a?.socials?.facebook ?? ''} />
            <Text label="Threads (URL)" name="threads" type="url" defaultValue={a?.socials?.threads ?? ''} />
          </div>
          <Area label="Pro team / patrocinadores (uno por línea)" name="sponsors" defaultValue={(a?.sponsors ?? []).join('\n')} />
        </Section>
        {admin && (
          <Section title="Visibilidad">
            <div className="flex flex-wrap gap-8">
              <Check label="Activo en el sitio" name="is_active" defaultChecked={a?.is_active ?? true} />
              <Check label="Acepta reservas en línea" name="accepts_bookings" defaultChecked={a?.accepts_bookings ?? true} />
            </div>
            <Text label="Orden" name="sort" inputMode="numeric" defaultValue={a?.sort ?? 0} className="max-w-32" />
          </Section>
        )}
      </ActionForm>
    </>
  );
}
