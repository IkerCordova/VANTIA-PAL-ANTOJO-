import 'server-only';
import { sessionClient } from '@/lib/supabase/server';

/** Para rutas de API del panel: devuelve el rol del usuario con sesión, o null. */
export async function sessionRole() {
  const db = await sessionClient();
  if (!db) return null;
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from('staff').select('role').eq('user_id', user.id).maybeSingle();
  return data ? { userId: user.id, role: data.role as 'owner' | 'admin' | 'artist' } : null;
}
