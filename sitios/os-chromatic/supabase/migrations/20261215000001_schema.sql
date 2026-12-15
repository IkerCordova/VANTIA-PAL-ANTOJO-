-- ═══════════════════════════════════════════════════════════════════════════
-- Os Chromatic · esquema base
-- Contenido del sitio, agenda, cotizaciones, clientes y equipo.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists btree_gist with schema extensions;
create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ── Tipos ─────────────────────────────────────────────────────────────────
create type public.body_zone as enum ('arm', 'forearm', 'hand', 'chest', 'back', 'leg', 'thigh', 'neck', 'ribs', 'other');
create type public.size_tier as enum ('small', 'medium', 'large', 'xlarge');
create type public.complexity as enum ('minimal', 'intermediate', 'detailed', 'high');
create type public.color_mode as enum ('black_grey', 'blackwork', 'full_color');
create type public.booking_status as enum ('pending', 'awaiting_approval', 'confirmed', 'rescheduled', 'cancelled', 'completed');
create type public.quote_status as enum ('new', 'reviewing', 'quoted', 'accepted', 'declined', 'converted', 'archived');
create type public.deposit_status as enum ('not_required', 'pending', 'paid', 'refunded', 'waived');
create type public.staff_role as enum ('owner', 'admin', 'artist');
create type public.studio_media_category as enum ('exterior', 'reception', 'station', 'private', 'equipment', 'ambience');

-- ── Utilidades ────────────────────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Folio legible para clientes: COT-7K3M9P, CITA-H4Q2XW (sin 0/O/1/I).
create or replace function public.gen_code(prefix text) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  bytes bytea := extensions.gen_random_bytes(6);
  out text := '';
begin
  for i in 0..5 loop
    out := out || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return prefix || '-' || out;
end $$;

-- ── Ajustes del estudio (una sola fila) ───────────────────────────────────
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  brand_name text not null,
  studio_name text,
  tagline text not null default '',
  description text not null default '',
  email text,
  phone text,
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$'),
  instagram_url text,
  tiktok_url text,
  facebook_url text,
  threads_url text,
  currency text not null default 'MXN' check (char_length(currency) = 3),
  booking_enabled boolean not null default true,
  deposit_required boolean not null default false,
  deposit_type text not null default 'fixed' check (deposit_type in ('fixed', 'percent')),
  deposit_amount numeric(10, 2) check (deposit_amount is null or deposit_amount >= 0),
  min_notice_hours integer not null default 48 check (min_notice_hours between 0 and 720),
  max_advance_days integer not null default 90 check (max_advance_days between 1 and 730),
  slot_interval_minutes integer not null default 60 check (slot_interval_minutes between 15 and 240),
  buffer_minutes integer not null default 30 check (buffer_minutes between 0 and 240),
  pending_hold_minutes integer not null default 60 check (pending_hold_minutes between 10 and 2880),
  reminder_hours integer[] not null default '{48,24}',
  schedule_confirmed boolean not null default false,
  cancellation_policy text,
  payment_methods text,
  touch_up_policy text,
  quotes_enabled boolean not null default true,
  show_estimates boolean not null default true,
  hero_media jsonb,
  hero_video_url text,
  show_pending boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Datos internos que no deben leerse desde el sitio público.
create table public.settings_private (
  id smallint primary key default 1 check (id = 1),
  notify_email text,
  updated_at timestamptz not null default now()
);

-- ── Sedes ─────────────────────────────────────────────────────────────────
create table public.locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  city text not null,
  state text not null,
  address text,
  maps_url text,
  lat double precision,
  lng double precision,
  timezone text not null default 'America/Mazatlan',
  phone text,
  hours jsonb,
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Estilos ───────────────────────────────────────────────────────────────
create table public.styles (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  summary text not null default '',
  description text not null default '',
  characteristics text[] not null default '{}',
  detail_level smallint not null default 3 check (detail_level between 1 and 5),
  is_offered boolean not null default false,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ── Artistas ──────────────────────────────────────────────────────────────
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  artistic_name text not null,
  specialty text not null default '',
  bio text[] not null default '{}',
  years_experience integer check (years_experience is null or years_experience between 0 and 80),
  style_ids text[] not null default '{}',
  location_ids uuid[] not null default '{}',
  availability_note text,
  portrait jsonb,
  socials jsonb not null default '{}',
  sponsors text[] not null default '{}',
  accepts_bookings boolean not null default true,
  is_active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Portafolio ────────────────────────────────────────────────────────────
create table public.works (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  artist_id uuid not null references public.artists (id) on delete restrict,
  style_ids text[] not null default '{}',
  color_mode public.color_mode,
  body_zone public.body_zone,
  description text,
  session_hours numeric(5, 1) check (session_hours is null or session_hours > 0),
  sessions integer check (sessions is null or sessions > 0),
  image jsonb not null,
  extra_images jsonb not null default '[]',
  is_featured boolean not null default false,
  is_healed boolean not null default false,
  is_published boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index works_artist_idx on public.works (artist_id);
create index works_styles_idx on public.works using gin (style_ids);

-- Integridad de los arreglos de estilos y sedes.
create or replace function public.check_style_ids() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.style_ids) s where s not in (select id from public.styles)) then
    raise exception 'Estilo inexistente en style_ids' using errcode = '23503';
  end if;
  return new;
end $$;

create or replace function public.check_location_ids() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.location_ids) l where l not in (select id from public.locations)) then
    raise exception 'Sede inexistente en location_ids' using errcode = '23503';
  end if;
  return new;
end $$;

create trigger works_styles before insert or update of style_ids on public.works for each row execute function public.check_style_ids();
create trigger artists_styles before insert or update of style_ids on public.artists for each row execute function public.check_style_ids();
create trigger artists_locations before insert or update of location_ids on public.artists for each row execute function public.check_location_ids();

-- ── El estudio, reseñas y preguntas ───────────────────────────────────────
create table public.studio_media (
  id uuid primary key default gen_random_uuid(),
  category public.studio_media_category not null,
  caption text,
  image jsonb not null,
  is_published boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

-- Solo reseñas reales: el panel exige fuente y nunca se generan automáticamente.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  client_name text not null,
  body text not null check (char_length(body) between 3 and 2000),
  rating smallint not null check (rating between 1 and 5),
  artist_id uuid references public.artists (id) on delete set null,
  image jsonb,
  source text not null check (source in ('google', 'direct')),
  source_url text,
  is_published boolean not null default false,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  key text unique check (key is null or key in ('deposit', 'payment_methods', 'reschedule')),
  question text not null,
  answer text,
  is_published boolean not null default true,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

-- ── Servicios, horarios y bloqueos ────────────────────────────────────────
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  duration_minutes integer not null check (duration_minutes between 15 and 720),
  deposit_amount numeric(10, 2) check (deposit_amount is null or deposit_amount >= 0),
  requires_deposit boolean not null default false,
  is_active boolean not null default true,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.artist_schedules (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists (id) on delete cascade,
  location_id uuid not null references public.locations (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);
create index artist_schedules_idx on public.artist_schedules (artist_id, location_id, weekday);

create table public.time_off (
  id uuid primary key default gen_random_uuid(),
  -- null = aplica a todo el estudio
  artist_id uuid references public.artists (id) on delete cascade,
  location_id uuid references public.locations (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index time_off_range_idx on public.time_off using gist (tstzrange(starts_at, ends_at));

-- ── Tarifas (una sola fila; validadas en el servidor con zod) ─────────────
create table public.pricing (
  id smallint primary key default 1 check (id = 1),
  config jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid
);

-- ── Clientes ──────────────────────────────────────────────────────────────
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email extensions.citext not null unique,
  phone text,
  instagram text,
  preferences jsonb not null default '{}',
  notes text,
  tags text[] not null default '{}',
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Cotizaciones ──────────────────────────────────────────────────────────
create table public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.gen_code('COT'),
  client_id uuid not null references public.clients (id) on delete restrict,
  style_id text references public.styles (id) on delete set null,
  body_zone public.body_zone not null,
  body_zone_other text,
  size public.size_tier not null,
  width_cm numeric(5, 1) check (width_cm is null or width_cm between 1 and 300),
  height_cm numeric(5, 1) check (height_cm is null or height_cm between 1 and 300),
  complexity public.complexity not null,
  color public.color_mode not null,
  artist_id uuid references public.artists (id) on delete set null,
  location_id uuid references public.locations (id) on delete set null,
  preferred_date date,
  flexible_dates boolean not null default true,
  budget_min numeric(10, 2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(10, 2) check (budget_max is null or budget_max >= 0),
  description text not null check (char_length(description) between 10 and 4000),
  reference_paths text[] not null default '{}',
  -- Copia del cálculo mostrado al cliente y de las tarifas usadas.
  estimate jsonb,
  status public.quote_status not null default 'new',
  final_price numeric(10, 2),
  studio_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index quote_requests_status_idx on public.quote_requests (status, created_at desc);

-- ── Reservas ──────────────────────────────────────────────────────────────
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.gen_code('CITA'),
  access_token text not null default encode(extensions.gen_random_bytes(24), 'hex'),
  client_id uuid not null references public.clients (id) on delete restrict,
  artist_id uuid not null references public.artists (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  location_id uuid not null references public.locations (id) on delete restrict,
  quote_id uuid references public.quote_requests (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  buffer_minutes integer not null default 0 check (buffer_minutes between 0 and 240),
  -- Fin de la cita más el margen: lo calcula un disparador.
  busy_until timestamptz not null,
  timezone text not null,
  status public.booking_status not null default 'awaiting_approval',
  description text,
  reference_paths text[] not null default '{}',
  deposit_status public.deposit_status not null default 'not_required',
  deposit_amount numeric(10, 2),
  currency text not null default 'MXN',
  stripe_session_id text unique,
  stripe_payment_intent text,
  hold_expires_at timestamptz,
  google_event_id text,
  price numeric(10, 2),
  cancel_reason text,
  internal_notes text,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Garantía final contra reservas duplicadas: un artista no puede tener dos citas
  -- activas que se encimen (incluido el margen entre sesiones), aunque lleguen a la vez.
  constraint bookings_no_overlap exclude using gist (
    artist_id with =,
    tstzrange(starts_at, busy_until, '[)') with &&
  ) where (status in ('pending', 'awaiting_approval', 'confirmed', 'rescheduled'))
);
create index bookings_starts_idx on public.bookings (starts_at);
create index bookings_client_idx on public.bookings (client_id);
create index bookings_status_idx on public.bookings (status);

create or replace function public.bookings_compute() returns trigger
language plpgsql as $$
begin
  new.busy_until := new.ends_at + make_interval(mins => new.buffer_minutes);
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    case new.status
      when 'confirmed' then new.confirmed_at := coalesce(new.confirmed_at, now());
      when 'cancelled' then new.cancelled_at := now();
      when 'completed' then new.completed_at := now();
      else null;
    end case;
  end if;
  if new.status not in ('pending') then
    new.hold_expires_at := null;
  end if;
  return new;
end $$;
create trigger bookings_compute before insert or update on public.bookings for each row execute function public.bookings_compute();

create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  from_status public.booking_status,
  to_status public.booking_status not null,
  starts_at timestamptz,
  note text,
  actor uuid,
  created_at timestamptz not null default now()
);
create index booking_events_booking_idx on public.booking_events (booking_id, created_at);

create or replace function public.bookings_log() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.booking_events (booking_id, from_status, to_status, starts_at, actor)
    values (new.id, null, new.status, new.starts_at, auth.uid());
  elsif new.status is distinct from old.status or new.starts_at is distinct from old.starts_at then
    insert into public.booking_events (booking_id, from_status, to_status, starts_at, note, actor)
    values (new.id, old.status, new.status, new.starts_at, case when new.status = 'cancelled' then new.cancel_reason end, auth.uid());
  end if;
  return new;
end $$;
create trigger bookings_log after insert or update on public.bookings for each row execute function public.bookings_log();

-- Avisos enviados (idempotencia de correos y recordatorios).
create table public.booking_notifications (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (booking_id, kind)
);

-- ── Mensajes de contacto ──────────────────────────────────────────────────
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email extensions.citext not null,
  phone text,
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now()
);

-- ── Equipo ────────────────────────────────────────────────────────────────
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null default 'artist',
  artist_id uuid references public.artists (id) on delete set null,
  display_name text,
  created_at timestamptz not null default now(),
  check (role <> 'artist' or artist_id is not null)
);

-- ── Integraciones (tokens de Google Calendar; solo servidor) ──────────────
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('google_calendar')),
  artist_id uuid references public.artists (id) on delete cascade,
  account_email text,
  calendar_id text,
  refresh_token text,
  updated_at timestamptz not null default now()
);
create unique index integrations_scope on public.integrations (provider, coalesce(artist_id::text, 'studio'));

-- ── Límite de solicitudes por IP anonimizada ──────────────────────────────
create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);

-- updated_at
create trigger t_settings before update on public.settings for each row execute function public.touch_updated_at();
create trigger t_settings_private before update on public.settings_private for each row execute function public.touch_updated_at();
create trigger t_locations before update on public.locations for each row execute function public.touch_updated_at();
create trigger t_styles before update on public.styles for each row execute function public.touch_updated_at();
create trigger t_artists before update on public.artists for each row execute function public.touch_updated_at();
create trigger t_works before update on public.works for each row execute function public.touch_updated_at();
create trigger t_faqs before update on public.faqs for each row execute function public.touch_updated_at();
create trigger t_services before update on public.services for each row execute function public.touch_updated_at();
create trigger t_pricing before update on public.pricing for each row execute function public.touch_updated_at();
create trigger t_clients before update on public.clients for each row execute function public.touch_updated_at();
create trigger t_quotes before update on public.quote_requests for each row execute function public.touch_updated_at();
create trigger t_bookings before update on public.bookings for each row execute function public.touch_updated_at();
create trigger t_integrations before update on public.integrations for each row execute function public.touch_updated_at();
