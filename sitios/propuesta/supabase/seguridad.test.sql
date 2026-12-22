-- Pruebas de permisos y reglas de la base. Corre dentro de una transacción que
-- siempre se deshace, así que no deja datos:
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/seguridad.test.sql
\set QUIET 1
\o /dev/null
begin;

create temp table resultado (n serial, prueba text);
grant all on resultado to public; grant all on sequence resultado_n_seq to public;

create function pg_temp.rechaza(prueba text, consulta text) returns void language plpgsql as $$
begin
  begin execute consulta; exception
    when insufficient_privilege then insert into resultado (prueba) values (prueba); return;
  end;
  raise exception 'FALLÓ: % (se permitió)', prueba;
end $$;
create function pg_temp.igual(prueba text, a anyelement, b anyelement) returns void language plpgsql as $$
begin
  if a is distinct from b then raise exception 'FALLÓ: % (% <> %)', prueba, a, b; end if;
  insert into resultado (prueba) values (prueba);
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'admin@rls.invalid'),
  ('00000000-0000-0000-0000-00000000000b', 'intruso@rls.invalid');
insert into public.administradores (usuario_id) values ('00000000-0000-0000-0000-00000000000a');

-- Lo que ya había, para que los conteos no dependan de una base vacía.
create temp table antes as select
  (select count(*) from public.solicitudes) as total,
  (select count(*) from public.solicitudes where convertida_en is not null) as convertidas;
grant select on antes to public;

create temp table datos as select '{
  "nombre":"Ana Pérez","negocio":"Clínica Sol","correo":"ana@sol.mx","whatsapp":"523111234567",
  "pais_contacto":"México","horario":"tarde","ciudad":"Tepic","pais":"México","giro":"Dentista","nicho":"salud",
  "descripcion":"Consultorio dental","tipos":["reservas"],"funcionalidades":["whatsapp"],"referencias":[],
  "nivel":"intermedio","presupuesto":"r7_10","plazo":"flexible","respuestas":{"a":1},"resumen":[],
  "consentimiento_version":"1","posible_spam":false}'::jsonb as d;
grant select on datos to public;

-- ── anónimo ──
set local role anon;
select pg_temp.rechaza('anon no lee solicitudes', 'select * from public.solicitudes');
select pg_temp.rechaza('anon no inserta solicitudes', $$insert into public.solicitudes (nombre) values ('x')$$);
select pg_temp.rechaza('anon no llama registrar_solicitud', $$select public.registrar_solicitud('{}', repeat('a',64), 'x')$$);
select pg_temp.rechaza('anon no llama metricas_panel', 'select public.metricas_panel()');
select pg_temp.rechaza('anon no lee administradores', 'select * from public.administradores');
select pg_temp.rechaza('anon no lee notas', 'select * from public.notas');
select pg_temp.rechaza('anon no lee ajustes', 'select * from public.ajustes');
reset role;

-- ── servidor ──
set local role service_role;
select pg_temp.igual('guarda una solicitud nueva', (public.registrar_solicitud(d, repeat('a',64), 'ip1')->>'duplicada'), 'false') from datos;
select pg_temp.igual('el mismo contenido no se duplica', (public.registrar_solicitud(d, repeat('a',64), 'ip1')->>'duplicada'), 'true') from datos;
select pg_temp.igual('queda una sola fila', count(*), 1::bigint) from public.solicitudes where huella = repeat('a',64);
select pg_temp.rechaza('el servidor no borra solicitudes', 'delete from public.solicitudes');
do $$ declare d jsonb := (select datos.d from datos); begin
  for i in 1..9 loop perform public.registrar_solicitud(d, lpad(i::text, 64, 'b'), 'ip1'); end loop;
  begin
    perform public.registrar_solicitud(d, repeat('c',64), 'ip1');
    raise exception 'FALLÓ: el límite por conexión no se aplicó';
  exception when sqlstate 'PT429' then insert into resultado (prueba) values ('el envío 11 de la misma conexión se rechaza'); end;
  perform public.registrar_solicitud(d, repeat('d',64), 'ip2');
  insert into resultado (prueba) values ('otra conexión sí puede enviar');
  begin
    perform public.registrar_solicitud(d || '{"correo":"no-es-correo"}', repeat('e',64), 'ip3');
    raise exception 'FALLÓ: la base aceptó un correo inválido';
  exception when check_violation then insert into resultado (prueba) values ('la base rechaza un correo inválido'); end;
end $$;
reset role;

-- ── usuario con sesión pero sin ser administrador ──
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select pg_temp.igual('un usuario cualquiera no ve solicitudes', count(*), 0::bigint) from public.solicitudes;
select pg_temp.igual('ni sus métricas', public.metricas_panel()->>'total', '0');
select pg_temp.rechaza('no puede hacerse administrador', $$insert into public.administradores values ('00000000-0000-0000-0000-00000000000b')$$);
select pg_temp.rechaza('no puede escribir notas', $$insert into public.notas (solicitud_id, contenido) values (gen_random_uuid(), 'x')$$);
with x as (update public.solicitudes set estado = 'no_interesado' returning 1) select pg_temp.igual('no cambia estados', count(*), 0::bigint) from x;
with x as (delete from public.solicitudes returning 1) select pg_temp.igual('no elimina', count(*), 0::bigint) from x;

-- ── administrador ──
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select pg_temp.igual('el administrador ve todo', count(*), (select total + 11 from antes)) from public.solicitudes;
select pg_temp.rechaza('no puede alterar respuestas originales', $$update public.solicitudes set respuestas = '{}'$$);
select pg_temp.rechaza('no puede alterar datos del prospecto', $$update public.solicitudes set correo = 'x@x.mx'$$);
select pg_temp.igual('la búsqueda ignora acentos', count(*) > 0, true) from public.solicitudes where busqueda like '%clinica%';

update public.solicitudes set estado = 'propuesta_enviada' where huella = repeat('a',64);
select pg_temp.igual('enviar la propuesta marca el hito', enviada_en is not null, true) from public.solicitudes where huella = repeat('a',64);
update public.solicitudes set estado = 'no_interesado' where huella = repeat('a',64);
select pg_temp.igual('no interesado conserva que sí se envió', enviada_en is not null, true) from public.solicitudes where huella = repeat('a',64);
update public.solicitudes set estado = 'cliente_convertido' where huella = repeat('a',64);
select pg_temp.igual('cuenta la conversión', (public.metricas_panel()->>'convertidas')::bigint, (select convertidas + 1 from antes));
update public.solicitudes set estado = 'nueva' where huella = repeat('a',64);
select pg_temp.igual('corregir el estado borra los hitos', enviada_en is null and convertida_en is null, true) from public.solicitudes where huella = repeat('a',64);
select pg_temp.igual('el historial registra cada cambio', count(*), 5::bigint)
  from public.historial_estados h join public.solicitudes s on s.id = h.solicitud_id where s.huella = repeat('a',64);
select pg_temp.igual('doce semanas en la gráfica', jsonb_array_length(public.metricas_panel()->'semanas'), 12);

insert into public.notas (solicitud_id, contenido) select id, 'Llamar el lunes' from public.solicitudes where huella = repeat('a',64);
select pg_temp.igual('la nota queda a nombre de quien la escribe', autor_id, '00000000-0000-0000-0000-00000000000a'::uuid) from public.notas n join public.solicitudes s on s.id = n.solicitud_id where s.huella = repeat('a',64);
delete from public.solicitudes where huella = repeat('a',64);
select pg_temp.igual('eliminar la solicitud elimina sus notas', count(*), 0::bigint) from public.notas where autor_id = '00000000-0000-0000-0000-00000000000a';
reset role;

\o
\pset format unaligned
\pset tuples_only on
select 'ok  ' || prueba from resultado order by n;
select count(*) || ' pruebas de base de datos pasaron' from resultado;
rollback;
