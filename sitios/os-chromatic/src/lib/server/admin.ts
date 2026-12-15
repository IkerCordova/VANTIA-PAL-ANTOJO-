import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath, revalidateTag } from 'next/cache';
import { CONTENT_TAG } from '@/lib/data/content';
import { sessionClient } from '@/lib/supabase/server';
import type { StaffRole } from '@/lib/types';

export interface Staff {
  userId: string;
  email: string;
  role: StaffRole;
  artistId: string | null;
  name: string;
}

/** Sesión del panel con su rol. Redirige a /admin/entrar si no hay sesión. */
export async function requireStaff() {
  const db = await sessionClient();
  if (!db) redirect('/admin/entrar');
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) redirect('/admin/entrar');
  const { data } = await db.from('staff').select('role, artist_id, display_name').eq('user_id', user.id).maybeSingle();
  const staff: Staff | null = data ? { userId: user.id, email: user.email ?? '', role: data.role, artistId: data.artist_id, name: data.display_name || user.email || 'Equipo' } : null;
  return { db, user, staff };
}

export async function requireRole(roles: StaffRole[]) {
  const ctx = await requireStaff();
  if (!ctx.staff || !roles.includes(ctx.staff.role)) redirect('/admin?sin-permiso=1');
  return ctx as typeof ctx & { staff: Staff };
}

export const isAdminRole = (r: StaffRole | undefined) => r === 'owner' || r === 'admin';

/** Estado que devuelven las acciones de formularios del panel. */
export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> } | null;

export function refreshContent(...paths: string[]) {
  revalidateTag(CONTENT_TAG);
  for (const p of paths) revalidatePath(p);
}

/* ── Lectura de FormData ──────────────────────────────────────────────── */

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
export const strOrNull = (fd: FormData, k: string) => str(fd, k) || null;
export const bool = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === 'true';
export const numOrNull = (fd: FormData, k: string) => {
  const v = str(fd, k).replace(',', '.');
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
export const list = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);
export const lines = (fd: FormData, k: string) =>
  str(fd, k)
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
export const json = <T,>(fd: FormData, k: string): T | null => {
  const v = str(fd, k);
  if (!v) return null;
  try {
    return JSON.parse(v) as T;
  } catch {
    return null;
  }
};

export function dbError(message: string): FormState {
  if (/duplicate key/.test(message)) return { ok: false, message: 'Ya existe un registro con ese identificador (slug o correo).' };
  if (/row-level security|permission denied/.test(message)) return { ok: false, message: 'Tu rol no tiene permiso para este cambio.' };
  if (/check constraint/.test(message)) return { ok: false, message: 'Algún valor está fuera del rango permitido.' };
  return { ok: false, message: 'No se pudo guardar. Intenta de nuevo.' };
}
