import 'server-only';
import { adminClient } from '../supabase/admin';

/** Correo interno del estudio para avisos (Ajustes → Notificaciones). */
export async function studioNotifyEmail(): Promise<string | null> {
  const db = adminClient();
  if (!db) return null;
  const { data } = await db.from('settings_private').select('notify_email').eq('id', 1).maybeSingle();
  return (data?.notify_email as string | null) ?? null;
}
