-- Pruebas de reglas de negocio y seguridad. Corre dentro de una transacción que se revierte.
\set ON_ERROR_STOP on
begin;

-- Datos de prueba
insert into auth.users (id, email, instance_id, aud, role) values
  ('11111111-1111-4111-8111-111111111111', 'dueno@prueba.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated'),
  ('22222222-2222-4222-8222-222222222222', 'artista@prueba.test', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated');
insert into public.artists (id, slug, name, artistic_name) values ('33333333-3333-4333-8333-333333333333', 'artista-prueba', 'Artista Prueba', 'Prueba');
insert into public.staff (user_id, role) values ('11111111-1111-4111-8111-111111111111', 'owner');
insert into public.staff (user_id, role, artist_id) values ('22222222-2222-4222-8222-222222222222', 'artist', '33333333-3333-4333-8333-333333333333');

create temp table t (k text primary key, v uuid);
grant all on t to anon, authenticated;
insert into t values ('cliente', public.upsert_client('Cliente Prueba', 'cliente@prueba.test', '3110000000', null, false));
-- El mismo correo (distinta capitalización) reutiliza el cliente
do $$ begin
  assert public.upsert_client('Cliente P.', 'CLIENTE@prueba.test', null, '@cliente', false) = (select v from t where k = 'cliente'), 'upsert_client duplica clientes';
end $$;

-- 1. Reserva válida
do $$
declare b public.bookings; c uuid := (select v from t where k = 'cliente');
begin
  b := public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 18:00+00', '2030-01-08 21:00+00', 30, 'America/Mazatlan', 'awaiting_approval', 'Prueba', '{}', 'not_required', null, 'MXN', 60);
  assert b.code ~ '^CITA-[2-9A-HJ-NP-Z]{6}$', 'folio con formato inesperado: ' || b.code;
  assert b.busy_until = '2030-01-08 21:30+00', 'busy_until no incluye el margen';
  insert into t values ('b1', b.id);
end $$;

-- 2. Horario encimado → SLOT_TAKEN
do $$
declare c uuid := (select v from t where k = 'cliente');
begin
  perform public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 20:00+00', '2030-01-08 22:00+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
  raise exception 'Se permitió una reserva encimada';
exception when others then
  assert sqlerrm = 'SLOT_TAKEN', 'error inesperado: ' || sqlerrm;
end $$;

-- 3. Dentro del margen de 30 min → SLOT_TAKEN; justo después del margen → permitido
do $$
declare c uuid := (select v from t where k = 'cliente'); b public.bookings;
begin
  begin
    perform public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000004', '0c5d6a3e-0001-4a00-8000-000000000001',
      '2030-01-08 21:15+00', '2030-01-08 22:15+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
    raise exception 'Se permitió una reserva dentro del margen';
  exception when others then
    assert sqlerrm = 'SLOT_TAKEN', 'error inesperado: ' || sqlerrm;
  end;
  b := public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000004', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 21:30+00', '2030-01-08 22:30+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
  assert b.id is not null;
end $$;

-- 4. Otro artista sí puede usar el mismo horario
do $$
declare c uuid := (select v from t where k = 'cliente'); b public.bookings;
begin
  b := public.book_slot(c, '33333333-3333-4333-8333-333333333333', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 18:00+00', '2030-01-08 21:00+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
  insert into t values ('b_artista', b.id);
end $$;

-- 5. Cancelar libera el horario
update public.bookings set status = 'cancelled', cancel_reason = 'Prueba' where id = (select v from t where k = 'b1');
do $$
declare c uuid := (select v from t where k = 'cliente'); b public.bookings;
begin
  b := public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 18:00+00', '2030-01-08 21:00+00', 30, 'America/Mazatlan', 'pending', null, '{}', 'pending', 500, 'MXN', 60);
  assert b.hold_expires_at is not null, 'el apartado pendiente no tiene vencimiento';
  insert into t values ('b_pend', b.id);
  assert (select count(*) from public.booking_events where booking_id = (select v from t where k = 'b1')) = 2, 'no se registró el historial';
end $$;

-- 6. Un apartado vencido se libera solo al reservar encima
update public.bookings set hold_expires_at = now() - interval '1 minute' where id = (select v from t where k = 'b_pend');
do $$
declare c uuid := (select v from t where k = 'cliente'); b public.bookings;
begin
  b := public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2030-01-08 18:00+00', '2030-01-08 21:00+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
  assert (select status from public.bookings where id = (select v from t where k = 'b_pend')) = 'cancelled', 'el apartado vencido no se canceló';
end $$;

-- 7. No se puede reservar en el pasado
do $$
declare c uuid := (select v from t where k = 'cliente');
begin
  perform public.book_slot(c, '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001',
    '2020-01-08 18:00+00', '2020-01-08 21:00+00', 30, 'America/Mazatlan', 'awaiting_approval', null, '{}', 'not_required', null, 'MXN', 60);
  raise exception 'Se permitió reservar en el pasado';
exception when others then
  assert sqlerrm = 'PAST_SLOT', 'error inesperado: ' || sqlerrm;
end $$;

-- 8. Límite de solicitudes
do $$ begin
  assert public.rate_limit_hit('prueba', 2, 60);
  assert public.rate_limit_hit('prueba', 2, 60);
  assert not public.rate_limit_hit('prueba', 2, 60), 'el límite no se aplicó';
end $$;

-- ── Seguridad: visitante anónimo ─────────────────────────────────────────
set local role anon;
do $$ begin
  assert (select count(*) from public.works) = 6, 'anon no ve el portafolio publicado';
  assert (select count(*) from public.bookings) = 0, 'anon puede ver citas';
  assert (select count(*) from public.clients) = 0, 'anon puede ver clientes';
  assert (select count(*) from public.artist_schedules) = 0, 'anon puede ver la agenda interna';
  assert (select count(*) from public.settings_private) = 0, 'anon puede ver ajustes privados';
end $$;
do $$ begin
  insert into public.bookings (client_id, artist_id, service_id, location_id, starts_at, ends_at, busy_until, timezone)
  values ((select v from t where k = 'cliente'), '0c5d6a3e-0002-4a00-8000-000000000001', '0c5d6a3e-0003-4a00-8000-000000000002', '0c5d6a3e-0001-4a00-8000-000000000001', '2031-01-01', '2031-01-01 03:00', '2031-01-01 03:00', 'UTC');
  raise exception 'anon pudo insertar una cita';
exception when insufficient_privilege then null;
  when others then if sqlerrm like '%row-level security%' then null; else raise; end if;
end $$;
do $$ begin
  perform public.book_slot(null, null, null, null, now(), now(), 0, 'UTC', 'pending', null, '{}', 'pending', null, 'MXN', 1);
  raise exception 'anon pudo ejecutar book_slot';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update public.settings set brand_name = 'Hackeado';
  assert (select brand_name from public.settings) = 'Os Chromatic', 'anon modificó los ajustes';
end $$;
reset role;

-- ── Seguridad: artista ve solo lo suyo ────────────────────────────────────
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"22222222-2222-4222-8222-222222222222","role":"authenticated"}', true); end $$;
do $$ begin
  assert (select count(*) from public.bookings) = 1, 'el artista ve citas de otros: ' || (select count(*) from public.bookings);
  assert (select count(*) from public.clients) = 1, 'el artista no ve a su cliente';
  update public.settings set brand_name = 'Otro';
  assert (select brand_name from public.settings) = 'Os Chromatic', 'el artista modificó los ajustes';
end $$;
reset role;

-- ── Seguridad: dueño ve todo ──────────────────────────────────────────────
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true); end $$;
do $$ begin
  assert (select count(*) from public.bookings) >= 5, 'el dueño no ve todas las citas';
  assert (public.dashboard_stats() ->> 'bookings_pending')::int >= 1, 'tablero sin datos';
end $$;
reset role;

rollback;
\echo 'OK · reglas de reserva y seguridad'
