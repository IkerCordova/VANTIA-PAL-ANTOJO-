import type { Metadata } from 'next';
import { inviteStaff, removeStaff, updateStaff } from '@/app/actions/admin/studio';
import { ActionForm } from '@/components/admin/ActionForm';
import { Badge, PageHead, Section, Select, Text } from '@/components/admin/fields';
import { ROLE_LABEL } from '@/lib/labels';
import { adminCatalog } from '@/lib/server/admin-data';
import { requireRole } from '@/lib/server/admin';
import { adminClient } from '@/lib/supabase/admin';
import { STAFF_ROLES } from '@/lib/types';

export const metadata: Metadata = { title: 'Equipo' };

const ROLE_HELP = {
  owner: 'Todo, incluido el equipo.',
  admin: 'Agenda, clientes, contenido, tarifas y ajustes.',
  artist: 'Su agenda, sus citas y cotizaciones, su perfil y su portafolio.',
};

export default async function TeamAdmin() {
  const { db, staff: me } = await requireRole(['owner']);
  const admin = adminClient();
  const [{ data: rows }, cat] = await Promise.all([db.from('staff').select('user_id, role, artist_id, display_name, created_at').order('created_at'), adminCatalog(db)]);
  const emails = new Map<string, { email: string; lastSignIn: string | null; invited: boolean }>();
  if (admin) {
    await Promise.all(
      (rows ?? []).map(async (r) => {
        const { data } = await admin.auth.admin.getUserById(r.user_id);
        if (data.user) emails.set(r.user_id, { email: data.user.email ?? '', lastSignIn: data.user.last_sign_in_at ?? null, invited: !data.user.last_sign_in_at });
      }),
    );
  }
  const roles = STAFF_ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }));
  const artists = [{ value: '', label: 'Sin perfil' }, ...cat.artists.map((a) => ({ value: a.id, label: a.name }))];

  return (
    <>
      <PageHead title="Equipo" description="Quién entra al panel y qué puede hacer. Las contraseñas las crea cada persona desde el correo de invitación." />
      <dl className="mb-12 grid border border-line sm:grid-cols-3">
        {STAFF_ROLES.map((r) => (
          <div key={r} className="p-5 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-t-0">
            <dt className="label text-ash">{ROLE_LABEL[r]}</dt>
            <dd className="mt-2 text-sm text-bone-2">{ROLE_HELP[r]}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-12">
        {(rows ?? []).map((r) => {
          const info = emails.get(r.user_id);
          const self = r.user_id === me.userId;
          return (
            <Section key={r.user_id} title={r.display_name || info?.email || 'Cuenta'} description={info?.email}>
              <div className="flex flex-wrap gap-2">
                <Badge tone="solid">{ROLE_LABEL[r.role as keyof typeof ROLE_LABEL]}</Badge>
                {self && <Badge>Tú</Badge>}
                {info?.invited && <Badge tone="dashed">Invitación pendiente</Badge>}
              </div>
              <ActionForm action={updateStaff}>
                <input type="hidden" name="user_id" value={r.user_id} />
                <div className="grid gap-6 sm:grid-cols-3">
                  <Text label="Nombre visible" name="display_name" defaultValue={r.display_name ?? ''} />
                  <Select label="Rol" name="role" defaultValue={r.role} options={roles} />
                  <Select label="Perfil de artista" name="artist_id" defaultValue={r.artist_id ?? ''} options={artists} hint="Obligatorio para el rol Artista." />
                </div>
              </ActionForm>
              {!self && (
                <ActionForm action={removeStaff} submit="Quitar acceso" variant="line" inline confirm="¿Quitar el acceso al panel a esta persona?">
                  <input type="hidden" name="user_id" value={r.user_id} />
                </ActionForm>
              )}
            </Section>
          );
        })}
        <Section title="Invitar" description="Le llega un correo para crear su contraseña. Si la cuenta ya existe, solo se le da acceso.">
          <ActionForm action={inviteStaff} submit="Enviar invitación" resetOnSuccess>
            <div className="grid gap-6 sm:grid-cols-2">
              <Text label="Correo" name="email" type="email" required />
              <Text label="Nombre visible" name="display_name" />
              <Select label="Rol" name="role" defaultValue="artist" options={roles} />
              <Select label="Perfil de artista" name="artist_id" options={artists} />
            </div>
          </ActionForm>
        </Section>
      </div>
    </>
  );
}
