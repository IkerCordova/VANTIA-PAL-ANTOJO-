import 'server-only';
import { formatDateLong, formatTime, tzLabel } from '@/lib/booking/time';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Catálogos completos para el panel (incluye inactivos), con la sesión del usuario. */
export async function adminCatalog(db: SupabaseClient) {
  const [artists, services, locations, styles] = await Promise.all([
    db.from('artists').select('id, name, slug, is_active, location_ids, style_ids').order('sort'),
    db.from('services').select('id, name, slug, duration_minutes, is_active').order('sort'),
    db.from('locations').select('id, name, timezone, is_active').order('sort'),
    db.from('styles').select('id, name, is_offered').order('sort'),
  ]);
  const byId = <T extends { id: string }>(rows: T[] | null) => new Map((rows ?? []).map((r) => [r.id, r]));
  return {
    artists: artists.data ?? [],
    services: services.data ?? [],
    locations: locations.data ?? [],
    styles: styles.data ?? [],
    artist: byId(artists.data),
    service: byId(services.data),
    location: byId(locations.data),
    style: byId(styles.data),
  };
}

export function when(iso: string, tz: string) {
  return { date: formatDateLong(iso, tz), time: formatTime(iso, tz), tz: tzLabel(tz, Date.parse(iso)) };
}

export function shortDate(iso: string, tz = 'America/Mazatlan') {
  return new Intl.DateTimeFormat('es-MX', { timeZone: tz, day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
}
