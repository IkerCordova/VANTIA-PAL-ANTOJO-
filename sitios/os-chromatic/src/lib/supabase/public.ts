import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from '../env';

let cached: SupabaseClient | null = null;

/** Cliente anónimo sin cookies (lectura del contenido publicado, respeta RLS; cacheable). */
export function publicClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  cached ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  return cached;
}
