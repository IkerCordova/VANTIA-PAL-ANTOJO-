/**
 * Genera supabase/seed.sql a partir del contenido de src/content/seed.ts,
 * para que la base de datos arranque con exactamente lo que muestra el sitio.
 *
 *   npm run seed
 *
 * Es idempotente (on conflict do nothing): no pisa lo que ya se editó en el panel.
 */
import { writeFile } from 'node:fs/promises';
import { register } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Permite importar módulos TypeScript sin extensión (como los escribe Next.js).
register(
  'data:text/javascript,' +
    encodeURIComponent(`export async function resolve(spec, ctx, next) {
  if (/^\\.{1,2}\\//.test(spec) && !/\\.(m?[jt]sx?|json)$/.test(spec)) {
    try { return await next(spec + '.ts', ctx); } catch {}
  }
  return next(spec, ctx);
}`),
);
const c = await import(path.join(raiz, 'src/content/seed.ts'));

const lit = (v) => {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'object') return `'${JSON.stringify(v).replaceAll("'", "''")}'::jsonb`;
  return `'${String(v).replaceAll("'", "''")}'`;
};
const arr = (xs, type = 'text') => (xs.length ? `array[${xs.map(lit).join(', ')}]::${type}[]` : `'{}'::${type}[]`);
const insert = (table, rows, conflict = '(id)') =>
  rows.length
    ? `insert into public.${table} (${Object.keys(rows[0]).join(', ')}) values\n` +
      rows.map((r) => `  (${Object.values(r).join(', ')})`).join(',\n') +
      `\non conflict ${conflict} do nothing;\n`
    : '';

const s = c.SETTINGS;
const settings = {
  id: 1,
  brand_name: lit(s.brand_name),
  studio_name: lit(s.studio_name),
  tagline: lit(s.tagline),
  description: lit(s.description),
  email: lit(s.email),
  phone: lit(s.phone),
  whatsapp: lit(s.whatsapp),
  instagram_url: lit(s.instagram_url),
  tiktok_url: lit(s.tiktok_url),
  facebook_url: lit(s.facebook_url),
  threads_url: lit(s.threads_url),
  currency: lit(s.currency),
  booking_enabled: lit(s.booking_enabled),
  deposit_required: lit(s.deposit_required),
  deposit_type: lit(s.deposit_type),
  deposit_amount: lit(s.deposit_amount),
  min_notice_hours: lit(s.min_notice_hours),
  max_advance_days: lit(s.max_advance_days),
  slot_interval_minutes: lit(s.slot_interval_minutes),
  buffer_minutes: lit(s.buffer_minutes),
  pending_hold_minutes: lit(s.pending_hold_minutes),
  reminder_hours: arr(s.reminder_hours, 'integer'),
  schedule_confirmed: lit(s.schedule_confirmed),
  cancellation_policy: lit(s.cancellation_policy),
  payment_methods: lit(s.payment_methods),
  touch_up_policy: lit(s.touch_up_policy),
  quotes_enabled: lit(s.quotes_enabled),
  show_estimates: lit(s.show_estimates),
  hero_media: lit(s.hero_media),
  hero_video_url: lit(s.hero_video_url),
  show_pending: lit(s.show_pending),
};

let sql = `-- Generado por scripts/seed-sql.mjs a partir de src/content/seed.ts. No editar a mano.\n\n`;
sql += insert('settings', [settings]);
sql += `insert into public.settings_private (id, notify_email) values (1, ${lit(s.notify_email)}) on conflict (id) do nothing;\n`;
sql += `insert into public.pricing (id, config) values (1, '{}'::jsonb) on conflict (id) do nothing;\n\n`;
sql += insert('locations', c.LOCATIONS.map((l) => ({
  id: lit(l.id), slug: lit(l.slug), name: lit(l.name), city: lit(l.city), state: lit(l.state), address: lit(l.address),
  maps_url: lit(l.maps_url), lat: lit(l.lat), lng: lit(l.lng), timezone: lit(l.timezone), phone: lit(l.phone), hours: lit(l.hours),
  is_active: lit(l.is_active), sort: lit(l.sort),
})));
sql += insert('styles', c.STYLES.map((x) => ({
  id: lit(x.id), slug: lit(x.slug), name: lit(x.name), summary: lit(x.summary), description: lit(x.description),
  characteristics: arr(x.characteristics), detail_level: lit(x.detail_level), is_offered: lit(x.is_offered), sort: lit(x.sort),
})));
sql += insert('artists', c.ARTISTS.map((a) => ({
  id: lit(a.id), slug: lit(a.slug), name: lit(a.name), artistic_name: lit(a.artistic_name), specialty: lit(a.specialty),
  bio: arr(a.bio), years_experience: lit(a.years_experience), style_ids: arr(a.style_ids), location_ids: arr(a.location_ids, 'uuid'),
  availability_note: lit(a.availability_note), portrait: lit(a.portrait), socials: lit(a.socials), sponsors: arr(a.sponsors),
  accepts_bookings: lit(a.accepts_bookings), is_active: lit(a.is_active), sort: lit(a.sort),
})));
sql += insert('works', c.WORKS.map((w) => ({
  id: lit(w.id), slug: lit(w.slug), title: lit(w.title), artist_id: lit(w.artist_id), style_ids: arr(w.style_ids),
  color_mode: lit(w.color_mode), body_zone: lit(w.body_zone), description: lit(w.description), session_hours: lit(w.session_hours),
  sessions: lit(w.sessions), image: lit(w.image), extra_images: lit(w.extra_images), is_featured: lit(w.is_featured),
  is_healed: lit(w.is_healed), is_published: lit(w.is_published), sort: lit(w.sort),
})));
sql += insert('studio_media', c.STUDIO_MEDIA.map((m) => ({ id: lit(m.id), category: lit(m.category), caption: lit(m.caption), image: lit(m.image), sort: lit(m.sort) })));
sql += insert('faqs', c.FAQS.map((f) => ({ id: lit(f.id), key: lit(f.key ?? null), question: lit(f.question), answer: lit(f.answer), sort: lit(f.sort) })));
sql += insert('services', c.SERVICES.map((x) => ({
  id: lit(x.id), slug: lit(x.slug), name: lit(x.name), description: lit(x.description), duration_minutes: lit(x.duration_minutes),
  deposit_amount: lit(x.deposit_amount), requires_deposit: lit(x.requires_deposit), is_active: lit(x.is_active), sort: lit(x.sort),
})));
sql += insert('artist_schedules', c.SCHEDULES.map((h) => ({
  id: lit(h.id), artist_id: lit(h.artist_id), location_id: lit(h.location_id), weekday: lit(h.weekday), start_time: lit(h.start_time), end_time: lit(h.end_time),
})));

await writeFile(path.join(raiz, 'supabase/seed.sql'), sql);
console.log('Listo: supabase/seed.sql');
