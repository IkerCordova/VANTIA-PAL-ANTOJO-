-- VANTIA Sales Command Center · esquema completo
-- Se pega entero en Supabase → SQL Editor → Run. Se puede correr más de una vez sin perder datos.

-- ───────────────────────── Tablas ─────────────────────────

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.prospects (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Información general
  name                  text not null check (char_length(btrim(name)) between 1 and 160),
  contact_name          text not null default '',
  category              text not null default '',
  description           text not null default '',
  city                  text not null default '',
  address               text not null default '',
  website               text not null default '',
  instagram             text not null default '',
  facebook              text not null default '',
  phone                 text not null default '',
  whatsapp              text not null default '',
  email                 text not null default '',
  phone_invalid         boolean not null default false,
  -- Información comercial
  stage                 text not null default 'por_prospectar' check (stage in (
                          'por_prospectar','primer_contacto','contactado','seguimiento','visita','propuesta',
                          'negociacion','ganado','no_contesto','no_interesado','recontactar','perdido')),
  priority              text not null default 'media' check (priority in ('baja','media','alta','urgente')),
  source                text not null default '',
  service               text not null default '',
  value                 numeric(12,2) not null default 0 check (value >= 0),
  probability           smallint not null default 0 check (probability between 0 and 100),
  owner_name            text not null default '',
  notes                 text not null default '',
  -- Seguimiento (lo mantiene la app al registrar actividades)
  first_contact_at      timestamptz,
  first_contact_channel text,
  last_contact_at       timestamptz,
  last_contact_result   text,
  stage_changed_at      timestamptz not null default now(),
  won_at                timestamptz,
  won_value             numeric(12,2) check (won_value >= 0),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prospect_id   uuid,
  type          text not null check (type in ('llamada','whatsapp','seguimiento','visita','reunion','propuesta','cierre')),
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  notes         text not null default '',
  location      text not null default '',
  due_date      date not null,
  due_time      time,
  duration_min  integer not null default 30 check (duration_min between 5 and 1440),
  priority      text not null default 'media' check (priority in ('baja','media','alta','urgente')),
  status        text not null default 'programado' check (status in ('programado','completado','cancelado')),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- La llave compuesta impide ligar un evento al prospecto de otro usuario
  foreign key (prospect_id, user_id) references public.prospects (id, user_id) on delete cascade
);

create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prospect_id   uuid,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  description   text not null default '',
  due_date      date,
  due_time      time,
  priority      text not null default 'media' check (priority in ('baja','media','alta','urgente')),
  status        text not null default 'pendiente' check (status in ('pendiente','en_progreso','completada')),
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (prospect_id, user_id) references public.prospects (id, user_id) on delete cascade
);

create table if not exists public.activities (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prospect_id   uuid not null,
  type          text not null check (type in (
                  'creado','llamada','whatsapp','correo','respuesta','visita','reunion','propuesta',
                  'nota','etapa','programado','reprogramado','cancelado','completado','ganado')),
  outcome       text check (outcome in ('no_contesto','contesto','interesado','rechazo','numero_incorrecto','enviado')),
  detail        text not null default '',
  notes         text not null default '',
  amount        numeric(12,2),
  occurred_at   timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  foreign key (prospect_id, user_id) references public.prospects (id, user_id) on delete cascade
);

create table if not exists public.pipeline_history (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  prospect_id   uuid not null,
  from_stage    text,
  to_stage      text not null,
  changed_at    timestamptz not null default now(),
  foreign key (prospect_id, user_id) references public.prospects (id, user_id) on delete cascade
);

create index if not exists prospects_user_stage   on public.prospects (user_id, stage);
create index if not exists events_user_due        on public.events (user_id, due_date);
create index if not exists events_prospect        on public.events (prospect_id);
create index if not exists tasks_user_due         on public.tasks (user_id, due_date);
create index if not exists tasks_prospect         on public.tasks (prospect_id);
create index if not exists activities_user_when   on public.activities (user_id, occurred_at desc);
create index if not exists activities_prospect    on public.activities (prospect_id, occurred_at desc);
create index if not exists history_user_when      on public.pipeline_history (user_id, changed_at desc);
create index if not exists history_prospect       on public.pipeline_history (prospect_id);

-- ───────────────────── Fecha de modificación ─────────────────────

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','prospects','events','tasks'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ───────────────────── Perfil al registrarse ─────────────────────

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, full_name)
select id, left(coalesce(raw_user_meta_data ->> 'full_name', ''), 120) from auth.users
on conflict (id) do nothing;

-- ───────────────── Seguridad: cada quien ve solo lo suyo ─────────────────

do $$
declare t text; col text;
begin
  foreach t in array array['profiles','prospects','events','tasks','activities','pipeline_history'] loop
    col := case when t = 'profiles' then 'id' else 'user_id' end;
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists propio on public.%I', t);
    execute format(
      'create policy propio on public.%I for all to authenticated using (%I = (select auth.uid())) with check (%I = (select auth.uid()))',
      t, col, col);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;

-- ───────────────── Guardado transaccional ─────────────────
-- Recibe una lista de operaciones y las aplica todas o ninguna:
--   {"op":"insert","table":"tasks","row":{…}}
--   {"op":"update","table":"prospects","id":"…","patch":{…}}
--   {"op":"delete","table":"events","id":"…"}
-- Corre con los permisos del usuario (security invoker), así que RLS aplica siempre.

create or replace function public.apply_batch(ops jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  o     jsonb;
  t     text;
  r     jsonb;
  cols  text;
  n     integer;
begin
  if auth.uid() is null then
    raise exception 'Sesión no válida' using errcode = '28000';
  end if;
  if jsonb_typeof(ops) is distinct from 'array' then
    raise exception 'Formato no válido';
  end if;

  for o in select * from jsonb_array_elements(ops) loop
    t := o ->> 'table';
    if t is null or t not in ('profiles','prospects','events','tasks','activities','pipeline_history') then
      raise exception 'Tabla no permitida: %', t;
    end if;

    if o ->> 'op' = 'delete' then
      execute format('delete from public.%I where id = $1', t) using (o ->> 'id')::uuid;
      continue;
    end if;

    r := case when o ->> 'op' = 'insert' then o -> 'row' else o -> 'patch' end;
    -- El dueño nunca lo decide el cliente
    r := r - 'user_id' - 'updated_at';
    if t <> 'profiles' and o ->> 'op' = 'insert' then
      r := r || jsonb_build_object('user_id', auth.uid());
    end if;
    if o ->> 'op' = 'update' then
      r := r - 'id';
    end if;

    -- Solo columnas que existen de verdad
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into cols
    from pg_catalog.pg_attribute a
    where a.attrelid = format('public.%I', t)::regclass
      and a.attnum > 0 and not a.attisdropped and r ? a.attname;
    if cols is null then continue; end if;

    if o ->> 'op' = 'insert' then
      execute format('insert into public.%1$I (%2$s) select %2$s from jsonb_populate_record(null::public.%1$I, $1)', t, cols) using r;
    elsif o ->> 'op' = 'update' then
      execute format('update public.%1$I set (%2$s) = (select %2$s from jsonb_populate_record(null::public.%1$I, $1)) where id = $2', t, cols)
        using r, (o ->> 'id')::uuid;
      get diagnostics n = row_count;
      if n = 0 then
        raise exception 'El registro ya no existe' using errcode = 'P0002';
      end if;
    else
      raise exception 'Operación no permitida: %', o ->> 'op';
    end if;
  end loop;
end $$;

revoke all on function public.apply_batch(jsonb) from public, anon;
grant execute on function public.apply_batch(jsonb) to authenticated;
