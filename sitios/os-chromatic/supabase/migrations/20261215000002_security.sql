-- ═══════════════════════════════════════════════════════════════════════════
-- Os Chromatic · seguridad (RLS por rol), funciones de negocio y almacenamiento
--
-- Principio: el navegador nunca escribe directo en la base. Los formularios públicos
-- pasan por el servidor de Next.js (validación, límite de solicitudes, anti-spam) que
-- usa la llave de servicio. El panel usa la sesión del usuario y estas políticas.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Roles del equipo ──────────────────────────────────────────────────────
create or replace function public.staff_role() returns public.staff_role
language sql stable security definer set search_path = '' as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role in ('owner', 'admin'))
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'owner')
$$;

create or replace function public.current_artist_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select artist_id from public.staff where user_id = auth.uid()
$$;

-- ── RLS ───────────────────────────────────────────────────────────────────
alter table public.settings enable row level security;
alter table public.settings_private enable row level security;
alter table public.locations enable row level security;
alter table public.styles enable row level security;
alter table public.artists enable row level security;
alter table public.works enable row level security;
alter table public.studio_media enable row level security;
alter table public.reviews enable row level security;
alter table public.faqs enable row level security;
alter table public.services enable row level security;
alter table public.artist_schedules enable row level security;
alter table public.time_off enable row level security;
alter table public.pricing enable row level security;
alter table public.clients enable row level security;
alter table public.quote_requests enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.booking_notifications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.staff enable row level security;
alter table public.integrations enable row level security;
alter table public.rate_limits enable row level security;

-- Contenido público: lectura para todos de lo publicado; el equipo ve todo.
create policy "settings: lectura pública" on public.settings for select using (true);
create policy "settings: administración" on public.settings for update using (public.is_admin()) with check (public.is_admin());

create policy "settings_private: administración" on public.settings_private for all using (public.is_admin()) with check (public.is_admin());

create policy "locations: lectura" on public.locations for select using (is_active or public.is_staff());
create policy "locations: administración" on public.locations for all using (public.is_admin()) with check (public.is_admin());

create policy "styles: lectura" on public.styles for select using (true);
create policy "styles: administración" on public.styles for all using (public.is_admin()) with check (public.is_admin());

create policy "artists: lectura" on public.artists for select using (is_active or public.is_staff());
create policy "artists: administración" on public.artists for all using (public.is_admin()) with check (public.is_admin());
create policy "artists: su propio perfil" on public.artists for update
  using (id = public.current_artist_id()) with check (id = public.current_artist_id());

create policy "works: lectura" on public.works for select using (is_published or public.is_staff());
create policy "works: administración" on public.works for all using (public.is_admin()) with check (public.is_admin());
create policy "works: artista crea lo suyo" on public.works for insert with check (artist_id = public.current_artist_id());
create policy "works: artista edita lo suyo" on public.works for update
  using (artist_id = public.current_artist_id()) with check (artist_id = public.current_artist_id());
create policy "works: artista borra lo suyo" on public.works for delete using (artist_id = public.current_artist_id());

create policy "studio_media: lectura" on public.studio_media for select using (is_published or public.is_staff());
create policy "studio_media: administración" on public.studio_media for all using (public.is_admin()) with check (public.is_admin());

create policy "reviews: lectura" on public.reviews for select using (is_published or public.is_staff());
create policy "reviews: administración" on public.reviews for all using (public.is_admin()) with check (public.is_admin());

create policy "faqs: lectura" on public.faqs for select using (is_published or public.is_staff());
create policy "faqs: administración" on public.faqs for all using (public.is_admin()) with check (public.is_admin());

create policy "services: lectura" on public.services for select using (is_active or public.is_staff());
create policy "services: administración" on public.services for all using (public.is_admin()) with check (public.is_admin());

create policy "pricing: lectura" on public.pricing for select using (true);
create policy "pricing: administración" on public.pricing for all using (public.is_admin()) with check (public.is_admin());

-- Agenda: solo el equipo. La disponibilidad pública la calcula el servidor.
create policy "schedules: equipo lee" on public.artist_schedules for select using (public.is_staff());
create policy "schedules: administración" on public.artist_schedules for all using (public.is_admin()) with check (public.is_admin());
create policy "schedules: artista gestiona lo suyo" on public.artist_schedules for all
  using (artist_id = public.current_artist_id()) with check (artist_id = public.current_artist_id());

create policy "time_off: equipo lee" on public.time_off for select using (public.is_staff());
create policy "time_off: administración" on public.time_off for all using (public.is_admin()) with check (public.is_admin());
create policy "time_off: artista gestiona lo suyo" on public.time_off for all
  using (artist_id = public.current_artist_id()) with check (artist_id = public.current_artist_id());

-- Datos de clientes: administración ve todo; cada artista solo lo que le corresponde.
create policy "bookings: administración" on public.bookings for all using (public.is_admin()) with check (public.is_admin());
create policy "bookings: artista ve las suyas" on public.bookings for select using (artist_id = public.current_artist_id());
create policy "bookings: artista actualiza las suyas" on public.bookings for update
  using (artist_id = public.current_artist_id()) with check (artist_id = public.current_artist_id());

create policy "booking_events: equipo" on public.booking_events for select using (
  public.is_admin() or exists (select 1 from public.bookings b where b.id = booking_id and b.artist_id = public.current_artist_id())
);

create policy "quotes: administración" on public.quote_requests for all using (public.is_admin()) with check (public.is_admin());
create policy "quotes: artista ve las suyas o sin asignar" on public.quote_requests for select
  using (public.staff_role() = 'artist' and (artist_id is null or artist_id = public.current_artist_id()));
create policy "quotes: artista actualiza las suyas" on public.quote_requests for update
  using (artist_id = public.current_artist_id()) with check (artist_id = public.current_artist_id());

create policy "clients: administración" on public.clients for all using (public.is_admin()) with check (public.is_admin());
create policy "clients: artista ve sus clientes" on public.clients for select using (
  exists (select 1 from public.bookings b where b.client_id = clients.id and b.artist_id = public.current_artist_id())
  or exists (select 1 from public.quote_requests q where q.client_id = clients.id and (q.artist_id is null or q.artist_id = public.current_artist_id()))
);

create policy "contact: administración" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

create policy "staff: cada quien se ve" on public.staff for select using (user_id = auth.uid() or public.is_admin());
create policy "staff: el dueño gestiona" on public.staff for all using (public.is_owner()) with check (public.is_owner());

-- integrations, rate_limits y booking_notifications: sin políticas → solo la llave de servicio.

-- ── Funciones de negocio (solo servidor) ──────────────────────────────────

-- Cuenta una solicitud y dice si todavía está dentro del límite.
create or replace function public.rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  n integer;
begin
  insert into public.rate_limits (key, window_start, hits) values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into n;
  -- Limpieza oportunista de ventanas viejas.
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return n <= p_limit;
end $$;

-- Alta o actualización de cliente por correo.
create or replace function public.upsert_client(p_full_name text, p_email text, p_phone text, p_instagram text, p_marketing boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  cid uuid;
begin
  insert into public.clients (full_name, email, phone, instagram, marketing_opt_in)
  values (p_full_name, p_email, nullif(p_phone, ''), nullif(p_instagram, ''), coalesce(p_marketing, false))
  on conflict (email) do update set
    full_name = excluded.full_name,
    phone = coalesce(excluded.phone, public.clients.phone),
    instagram = coalesce(excluded.instagram, public.clients.instagram),
    marketing_opt_in = public.clients.marketing_opt_in or excluded.marketing_opt_in
  returning id into cid;
  return cid;
end $$;

-- Libera apartados vencidos (citas en "pending" cuyo depósito no se pagó a tiempo).
create or replace function public.expire_holds(p_artist_id uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  n integer;
begin
  update public.bookings
     set status = 'cancelled', cancel_reason = 'Apartado vencido: no se recibió el depósito a tiempo.'
   where status = 'pending'
     and hold_expires_at is not null
     and hold_expires_at < now()
     and (p_artist_id is null or artist_id = p_artist_id);
  get diagnostics n = row_count;
  return n;
end $$;

-- Crea una cita de forma atómica. Si el horario ya está ocupado, la restricción
-- bookings_no_overlap lo impide y se devuelve el error SLOT_TAKEN.
create or replace function public.book_slot(
  p_client_id uuid,
  p_artist_id uuid,
  p_service_id uuid,
  p_location_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_buffer_minutes integer,
  p_timezone text,
  p_status public.booking_status,
  p_description text,
  p_reference_paths text[],
  p_deposit_status public.deposit_status,
  p_deposit_amount numeric,
  p_currency text,
  p_hold_minutes integer,
  p_quote_id uuid default null
) returns public.bookings language plpgsql security definer set search_path = '' as $$
declare
  b public.bookings;
begin
  if p_status not in ('pending', 'awaiting_approval') then
    raise exception 'Estado inicial no permitido' using errcode = '22023';
  end if;
  if p_starts_at <= now() then
    raise exception 'PAST_SLOT' using errcode = 'P0001';
  end if;
  -- Serializa las reservas del mismo artista para que la limpieza y la inserción sean consistentes.
  perform pg_advisory_xact_lock(hashtext(p_artist_id::text));
  perform public.expire_holds(p_artist_id);

  begin
    insert into public.bookings (
      client_id, artist_id, service_id, location_id, quote_id, starts_at, ends_at, buffer_minutes, timezone,
      status, description, reference_paths, deposit_status, deposit_amount, currency, hold_expires_at
    ) values (
      p_client_id, p_artist_id, p_service_id, p_location_id, p_quote_id, p_starts_at, p_ends_at, p_buffer_minutes, p_timezone,
      p_status, p_description, coalesce(p_reference_paths, '{}'), p_deposit_status, p_deposit_amount, p_currency,
      case when p_status = 'pending' then now() + make_interval(mins => p_hold_minutes) end
    ) returning * into b;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;

  if p_quote_id is not null then
    update public.quote_requests set status = 'converted' where id = p_quote_id;
  end if;
  return b;
end $$;

-- Reprograma una cita validando el horario nuevo con la misma restricción.
create or replace function public.reschedule_booking(p_booking_id uuid, p_starts_at timestamptz, p_ends_at timestamptz)
returns public.bookings language plpgsql security invoker set search_path = '' as $$
declare
  b public.bookings;
begin
  begin
    update public.bookings
       set starts_at = p_starts_at, ends_at = p_ends_at, status = 'rescheduled'
     where id = p_booking_id and status in ('pending', 'awaiting_approval', 'confirmed', 'rescheduled')
    returning * into b;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN' using errcode = 'P0001';
  end;
  if b.id is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  return b;
end $$;

-- Cifras del tablero (respeta RLS: cada rol ve lo suyo).
create or replace function public.dashboard_stats()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'quotes_total', (select count(*) from public.quote_requests),
    'quotes_new', (select count(*) from public.quote_requests where status = 'new'),
    'bookings_pending', (select count(*) from public.bookings where status in ('pending', 'awaiting_approval')),
    'bookings_confirmed', (select count(*) from public.bookings where status in ('confirmed', 'rescheduled') and starts_at >= now()),
    'revenue_month', (select coalesce(sum(price), 0) from public.bookings where status = 'completed' and completed_at >= date_trunc('month', now())),
    'deposits_month', (select coalesce(sum(deposit_amount), 0) from public.bookings where deposit_status = 'paid' and updated_at >= date_trunc('month', now())),
    'new_clients_30d', (select count(*) from public.clients where created_at >= now() - interval '30 days'),
    'messages_new', (select count(*) from public.contact_messages where status = 'new')
  )
$$;

revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.upsert_client(text, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.expire_holds(uuid) from public, anon, authenticated;
revoke all on function public.book_slot(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer, text, public.booking_status, text, text[], public.deposit_status, numeric, text, integer, uuid) from public, anon, authenticated;
revoke all on function public.reschedule_booking(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.reschedule_booking(uuid, timestamptz, timestamptz) to authenticated;
revoke all on function public.dashboard_stats() from public, anon;
grant execute on function public.dashboard_stats() to authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.upsert_client(text, text, text, text, boolean) to service_role;
grant execute on function public.expire_holds(uuid) to service_role;
grant execute on function public.book_slot(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer, text, public.booking_status, text, text[], public.deposit_status, numeric, text, integer, uuid) to service_role;

-- ── Almacenamiento ────────────────────────────────────────────────────────
-- public-media: fotos del portafolio, artistas y estudio (lectura pública, escritura del equipo).
-- references: referencias de clientes (privado). Se suben con URL firmada creada por el servidor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 26214400, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('references', 'references', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "public-media: equipo sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'public-media' and public.is_staff());
create policy "public-media: equipo actualiza" on storage.objects for update to authenticated
  using (bucket_id = 'public-media' and public.is_staff());
create policy "public-media: equipo borra" on storage.objects for delete to authenticated
  using (bucket_id = 'public-media' and public.is_staff());
create policy "references: equipo lee" on storage.objects for select to authenticated
  using (bucket_id = 'references' and public.is_staff());
