'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { slugify } from '@/lib/slug';
import { type FormState, bool, dbError, isAdminRole, json, list, lines, numOrNull, refreshContent, requireRole, requireStaff, str, strOrNull } from '@/lib/server/admin';
import { BODY_ZONES, COLOR_MODES, STUDIO_MEDIA_CATEGORIES, type MediaRef } from '@/lib/types';

const media = z.object({ path: z.string().min(1).max(300), width: z.number().int().positive(), height: z.number().int().positive(), alt: z.string().max(300), color: z.string().max(20).optional(), provisional: z.boolean().optional() });
const parseMedia = (fd: FormData, k: string) => {
  const r = media.safeParse(json<MediaRef>(fd, k));
  return r.success ? r.data : null;
};

/* ── Portafolio ─────────────────────────────────────────────────────── */

export async function saveWork(_: FormState, fd: FormData): Promise<FormState> {
  const { db, staff } = await requireRole(['owner', 'admin', 'artist']);
  const id = strOrNull(fd, 'id');
  const title = str(fd, 'title');
  const image = parseMedia(fd, 'image');
  const errors: Record<string, string> = {};
  if (title.length < 2) errors.title = 'Escribe el título.';
  if (!image) errors.image = 'Sube la imagen principal.';
  const color = strOrNull(fd, 'color_mode');
  const zone = strOrNull(fd, 'body_zone');
  if (color && !(COLOR_MODES as readonly string[]).includes(color)) errors.color = 'Color inválido.';
  if (zone && !(BODY_ZONES as readonly string[]).includes(zone)) errors.zone = 'Zona inválida.';
  if (Object.keys(errors).length) return { ok: false, message: 'Revisa los campos.', errors };
  const artistId = isAdminRole(staff.role) ? str(fd, 'artist_id') : staff.artistId;
  const row = {
    title,
    slug: slugify(str(fd, 'slug') || title),
    artist_id: artistId,
    style_ids: list(fd, 'style_ids'),
    color_mode: color,
    body_zone: zone,
    description: strOrNull(fd, 'description'),
    session_hours: numOrNull(fd, 'session_hours'),
    sessions: numOrNull(fd, 'sessions'),
    image,
    is_featured: bool(fd, 'is_featured'),
    is_healed: bool(fd, 'is_healed'),
    is_published: bool(fd, 'is_published'),
    sort: numOrNull(fd, 'sort') ?? 0,
  };
  const res = id ? await db.from('works').update(row).eq('id', id).select('id').single() : await db.from('works').insert(row).select('id').single();
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/portafolio', '/portafolio', '/');
  if (!id) redirect(`/admin/portafolio/${res.data.id}?creada=1`);
  return { ok: true, message: 'Guardado. El sitio ya muestra los cambios.' };
}

export async function deleteWork(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin', 'artist']);
  const { error } = await db.from('works').delete().eq('id', str(fd, 'id'));
  if (error) return dbError(error.message);
  refreshContent('/admin/portafolio', '/portafolio', '/');
  redirect('/admin/portafolio');
}

/* ── Artistas ───────────────────────────────────────────────────────── */

export async function saveArtist(_: FormState, fd: FormData): Promise<FormState> {
  const { db, staff } = await requireStaff();
  const admin = isAdminRole(staff?.role);
  const id = strOrNull(fd, 'id');
  if (!admin && (!id || id !== staff?.artistId)) return { ok: false, message: 'Solo puedes editar tu propio perfil.' };
  const name = str(fd, 'name');
  if (name.length < 2) return { ok: false, message: 'Escribe el nombre.' };
  const url = (k: string) => {
    const v = strOrNull(fd, k);
    return v && /^https:\/\//.test(v) ? v : null;
  };
  const row: Record<string, unknown> = {
    name,
    artistic_name: str(fd, 'artistic_name') || name,
    specialty: str(fd, 'specialty'),
    bio: str(fd, 'bio')
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean),
    years_experience: numOrNull(fd, 'years_experience'),
    style_ids: list(fd, 'style_ids'),
    availability_note: strOrNull(fd, 'availability_note'),
    manifesto: strOrNull(fd, 'manifesto')?.slice(0, 600) ?? null,
    portrait: parseMedia(fd, 'portrait'),
    socials: { instagram: url('instagram'), tiktok: url('tiktok'), facebook: url('facebook'), threads: url('threads') },
    sponsors: lines(fd, 'sponsors'),
  };
  if (admin) {
    Object.assign(row, { slug: slugify(str(fd, 'slug') || name), location_ids: list(fd, 'location_ids'), accepts_bookings: bool(fd, 'accepts_bookings'), is_active: bool(fd, 'is_active'), sort: numOrNull(fd, 'sort') ?? 0 });
  }
  const res = id ? await db.from('artists').update(row).eq('id', id).select('id').single() : await db.from('artists').insert(row).select('id').single();
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/artistas', '/artistas', '/');
  if (!id) redirect(`/admin/artistas/${res.data.id}`);
  return { ok: true, message: 'Guardado.' };
}

/* ── Estilos ────────────────────────────────────────────────────────── */

export async function saveStyle(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  const name = str(fd, 'name');
  if (name.length < 2) return { ok: false, message: 'Escribe el nombre.' };
  const row = {
    name,
    summary: str(fd, 'summary'),
    description: str(fd, 'description'),
    characteristics: lines(fd, 'characteristics'),
    detail_level: Math.min(5, Math.max(1, numOrNull(fd, 'detail_level') ?? 3)),
    is_offered: bool(fd, 'is_offered'),
    sort: numOrNull(fd, 'sort') ?? 0,
  };
  const slug = slugify(name);
  const res = id ? await db.from('styles').update(row).eq('id', id) : await db.from('styles').insert({ ...row, id: slug, slug });
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/estilos', '/estilos', '/');
  return { ok: true, message: 'Guardado.' };
}

/* ── Fotos del estudio ──────────────────────────────────────────────── */

export async function saveStudioMedia(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  const image = parseMedia(fd, 'image');
  const category = str(fd, 'category');
  if (!image) return { ok: false, message: 'Sube la foto.' };
  if (!(STUDIO_MEDIA_CATEGORIES as readonly string[]).includes(category)) return { ok: false, message: 'Elige la categoría.' };
  const row = { category, caption: strOrNull(fd, 'caption'), image, is_published: bool(fd, 'is_published'), sort: numOrNull(fd, 'sort') ?? 0 };
  const res = id ? await db.from('studio_media').update(row).eq('id', id) : await db.from('studio_media').insert(row);
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/estudio', '/estudio', '/');
  return { ok: true, message: 'Guardado.' };
}

export async function deleteRow(_: FormState, fd: FormData): Promise<FormState> {
  const table = str(fd, 'table');
  const allowed: Record<string, string> = { studio_media: '/admin/estudio', reviews: '/admin/resenas', faqs: '/admin/preguntas', services: '/admin/servicios', time_off: '/admin/horarios' };
  if (!allowed[table]) return { ok: false, message: 'No permitido.' };
  const { db } = table === 'time_off' ? await requireStaff() : await requireRole(['owner', 'admin']);
  const { error } = await db.from(table).delete().eq('id', str(fd, 'id'));
  if (error) return dbError(error.message.includes('foreign key') ? 'Tiene citas ligadas: desactívalo en lugar de borrarlo.' : error.message);
  refreshContent(allowed[table]);
  return { ok: true, message: 'Eliminado.' };
}

/* ── Reseñas (solo reales) ──────────────────────────────────────────── */

export async function saveReview(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  if (!id && !bool(fd, 'verified')) return { ok: false, message: 'Confirma que la reseña es real y que puedes publicarla.' };
  const source = str(fd, 'source');
  const rating = numOrNull(fd, 'rating');
  const body = str(fd, 'body');
  if (!['google', 'direct'].includes(source) || !rating || rating < 1 || rating > 5 || body.length < 3 || str(fd, 'client_name').length < 2) return { ok: false, message: 'Completa nombre, texto, calificación (1–5) y origen.' };
  const row = {
    client_name: str(fd, 'client_name'),
    body,
    rating,
    source,
    source_url: strOrNull(fd, 'source_url'),
    artist_id: strOrNull(fd, 'artist_id'),
    is_published: bool(fd, 'is_published'),
    published_at: strOrNull(fd, 'published_at') ?? new Date().toISOString().slice(0, 10),
  };
  const res = id ? await db.from('reviews').update(row).eq('id', id) : await db.from('reviews').insert(row);
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/resenas', '/');
  return { ok: true, message: 'Guardado.' };
}

/* ── Preguntas frecuentes ───────────────────────────────────────────── */

export async function saveFaq(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  const question = str(fd, 'question');
  if (question.length < 5) return { ok: false, message: 'Escribe la pregunta.' };
  const row = { question, answer: strOrNull(fd, 'answer'), is_published: bool(fd, 'is_published'), sort: numOrNull(fd, 'sort') ?? 0 };
  const res = id ? await db.from('faqs').update(row).eq('id', id) : await db.from('faqs').insert(row);
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/preguntas', '/contacto', '/');
  return { ok: true, message: 'Guardado.' };
}

/* ── Servicios ──────────────────────────────────────────────────────── */

export async function saveService(_: FormState, fd: FormData): Promise<FormState> {
  const { db } = await requireRole(['owner', 'admin']);
  const id = strOrNull(fd, 'id');
  const name = str(fd, 'name');
  const duration = numOrNull(fd, 'duration_minutes');
  if (name.length < 2 || !duration || duration < 15 || duration > 720) return { ok: false, message: 'Escribe el nombre y una duración entre 15 y 720 minutos.' };
  const row = {
    name,
    slug: slugify(str(fd, 'slug') || name),
    description: str(fd, 'description'),
    duration_minutes: Math.round(duration),
    deposit_amount: numOrNull(fd, 'deposit_amount'),
    requires_deposit: bool(fd, 'requires_deposit'),
    is_active: bool(fd, 'is_active'),
    sort: numOrNull(fd, 'sort') ?? 0,
  };
  const res = id ? await db.from('services').update(row).eq('id', id) : await db.from('services').insert(row);
  if (res.error) return dbError(res.error.message);
  refreshContent('/admin/servicios', '/reservar');
  return { ok: true, message: 'Guardado.' };
}
