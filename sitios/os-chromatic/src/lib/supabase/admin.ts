import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from '../env';

let cached: SupabaseClient | null = null;

/**
 * Cliente con la llave de servicio: ignora RLS. Solo para el servidor, después de validar
 * la entrada (formularios públicos, webhooks, tareas programadas).
 */
export function adminClient(): SupabaseClient | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !key) return null;
  cached ??= createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return cached;
}
