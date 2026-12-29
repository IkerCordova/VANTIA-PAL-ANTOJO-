-- Pruebas de seguridad y relaciones. Todo ocurre en una transacción que se revierte al final.
\set ON_ERROR_STOP on
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a','a@prueba.test','{"full_name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b','b@prueba.test','{}');
do $$ begin
  assert (select full_name from public.profiles where id='00000000-0000-0000-0000-00000000000a') = 'Ana', 'perfil automático';
end $$;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select public.apply_batch('[
  {"op":"insert","table":"prospects","row":{"id":"10000000-0000-0000-0000-000000000001","name":"Uno","value":100,"user_id":"00000000-0000-0000-0000-00000000000b","columna_falsa":1}},
  {"op":"insert","table":"activities","row":{"prospect_id":"10000000-0000-0000-0000-000000000001","type":"creado"}},
  {"op":"insert","table":"tasks","row":{"prospect_id":"10000000-0000-0000-0000-000000000001","title":"T","due_date":"2026-01-02","due_time":"09:30"}},
  {"op":"update","table":"prospects","id":"10000000-0000-0000-0000-000000000001","patch":{"stage":"ganado","won_value":250.5}}
]'::jsonb);
do $$ begin
  assert (select user_id from public.prospects) = '00000000-0000-0000-0000-00000000000a', 'el dueño lo pone el servidor';
  assert (select won_value from public.prospects) = 250.5, 'actualización';
  -- Atomicidad: la segunda operación falla, la primera no debe quedar
  begin
    perform public.apply_batch('[{"op":"insert","table":"prospects","row":{"name":"Fantasma"}},{"op":"insert","table":"prospects","row":{"name":"X","stage":"inventada"}}]');
    assert false, 'debió fallar';
  exception when check_violation then null; end;
  assert (select count(*) from public.prospects) = 1, 'todo o nada';
  begin
    perform public.apply_batch('[{"op":"delete","table":"users","id":"00000000-0000-0000-0000-00000000000b"}]');
    raise exception 'permitió otra tabla' using errcode='XX000';
  exception when raise_exception then null; end;
end $$;

-- El usuario B no ve, no toca y no se liga a nada de A
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.prospects) = 0, 'B no ve prospectos de A';
  assert (select count(*) from public.activities) = 0, 'B no ve actividades de A';
  assert (select count(*) from public.profiles) = 1, 'B solo ve su perfil';
  update public.prospects set name = 'hackeado';
  delete from public.prospects;
  begin
    insert into public.tasks (prospect_id, title) values ('10000000-0000-0000-0000-000000000001','intruso');
    raise exception 'ligó tarea ajena' using errcode='XX000';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.prospects (name, user_id) values ('para A','00000000-0000-0000-0000-00000000000a');
    raise exception 'insertó a nombre de A' using errcode='XX000';
  exception when insufficient_privilege then null; end;
end $$;

-- Sin sesión no hay acceso
set local role anon;
select set_config('request.jwt.claims','{"role":"anon"}', true);
do $$ begin
  begin perform 1 from public.prospects; raise exception 'anon leyó' using errcode='XX000';
  exception when insufficient_privilege then null; end;
  begin perform public.apply_batch('[]'); raise exception 'anon ejecutó' using errcode='XX000';
  exception when insufficient_privilege then null; end;
end $$;

-- Borrar un prospecto se lleva lo suyo
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
do $$ begin
  assert (select name from public.prospects) = 'Uno', 'B no lo modificó';
  delete from public.prospects;
  assert (select count(*) from public.tasks) = 0 and (select count(*) from public.activities) = 0, 'cascada';
end $$;
rollback;
\echo 'OK: RLS, relaciones, atomicidad y cascada'
