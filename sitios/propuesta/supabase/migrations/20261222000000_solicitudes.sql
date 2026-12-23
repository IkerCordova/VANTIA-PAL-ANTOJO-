-- VANTIA · Solicitudes de propuesta
--
-- Modelo de seguridad
--   · anon            no tiene acceso a ninguna tabla ni función de este archivo.
--   · authenticated   solo ve y gestiona datos si está en public.administradores.
--   · service_role    lo usa únicamente el servidor (guardar solicitudes y avisos).
--   Las respuestas originales no se pueden editar desde el panel: el permiso de
--   UPDATE del administrador se limita a la columna "estado".

create extension if not exists pg_trgm with schema extensions;

create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated, service_role;

-- ───────────────────────── Administradores ─────────────────────────

create table public.administradores (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  creado_en  timestamptz not null default now()
);

create function privado.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.administradores where usuario_id = (select auth.uid())
  );
$$;

-- ───────────────────────── Solicitudes ─────────────────────────

-- Minúsculas y sin acentos, para que "clinica" encuentre "Clínica".
create function privado.normalizar(t text)
returns text
language sql immutable parallel safe set search_path = ''
as $$
  select translate(lower(coalesce(t, '')), 'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc');
$$;

create table public.solicitudes (
  id              uuid primary key default gen_random_uuid(),
  numero          bigint generated always as identity unique,
  folio           text generated always as (
                    'VNT-' || lpad(numero::text, greatest(4, length(numero::text)), '0')
                  ) stored,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),

  estado          text not null default 'nueva' check (estado in (
                    'nueva', 'en_analisis', 'propuesta_en_preparacion', 'propuesta_enviada',
                    'negociacion', 'cliente_convertido', 'no_interesado')),
  -- Cuándo se alcanzó cada hito por última vez; de aquí salen las conversiones.
  enviada_en      timestamptz,
  convertida_en   timestamptz,

  -- Datos que el panel lista, filtra y exporta.
  nombre          text not null check (char_length(nombre) between 2 and 120),
  negocio         text not null check (char_length(negocio) between 1 and 120),
  correo          text not null check (char_length(correo) <= 200 and correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp        text not null check (whatsapp ~ '^[1-9][0-9]{6,14}$'),
  pais_contacto   text not null check (char_length(pais_contacto) <= 80),
  horario         text not null check (horario ~ '^[a-z0-9_]{1,40}$'),
  ciudad          text not null check (char_length(ciudad) between 1 and 120),
  pais            text not null check (char_length(pais) <= 80),
  giro            text not null check (char_length(giro) between 1 and 160),
  nicho           text not null check (nicho ~ '^[a-z0-9_]{1,40}$'),
  descripcion     text not null check (char_length(descripcion) between 1 and 3000),
  tipos           text[] not null check (cardinality(tipos) between 1 and 20),
  funcionalidades text[] not null check (cardinality(funcionalidades) <= 30),
  referencias     text[] not null default '{}' check (cardinality(referencias) <= 10),
  nivel           text not null check (nivel ~ '^[a-z0-9_]{1,40}$'),
  presupuesto     text not null check (presupuesto ~ '^[a-z0-9_]{1,40}$'),
  plazo           text not null check (plazo ~ '^[a-z0-9_]{1,40}$'),

  -- Todo lo que contestó el prospecto. "respuestas" son los valores tal cual;
  -- "resumen" son las preguntas y respuestas como se leían ese día, para que
  -- una solicitud vieja se siga entendiendo aunque el formulario cambie.
  respuestas      jsonb not null check (jsonb_typeof(respuestas) = 'object' and pg_column_size(respuestas) < 100000),
  resumen         jsonb not null check (jsonb_typeof(resumen) = 'array' and pg_column_size(resumen) < 200000),

  -- Evidencia del consentimiento.
  consentimiento_en      timestamptz not null default now(),
  consentimiento_version text not null check (char_length(consentimiento_version) <= 40),

  posible_spam    boolean not null default false,
  huella          text not null check (char_length(huella) = 64),

  -- Seguimiento del aviso por correo.
  aviso_estado    text not null default 'pendiente' check (aviso_estado in (
                    'pendiente', 'enviado', 'error', 'sin_configurar')),
  aviso_error     text,
  aviso_en        timestamptz,

  busqueda        text generated always as (
                    privado.normalizar(
                      'vnt-' || lpad(numero::text, greatest(4, length(numero::text)), '0') || ' ' ||
                      nombre || ' ' || negocio || ' ' || correo || ' ' || whatsapp || ' ' ||
                      giro || ' ' || ciudad || ' ' || pais || ' ' || descripcion)
                  ) stored
);

create index solicitudes_creado_en on public.solicitudes (creado_en desc);
create index solicitudes_estado    on public.solicitudes (estado, creado_en desc);
create index solicitudes_huella    on public.solicitudes (huella, creado_en desc);
create index solicitudes_correo    on public.solicitudes (lower(correo));
create index solicitudes_busqueda  on public.solicitudes using gin (busqueda extensions.gin_trgm_ops);

-- ───────────────────────── Notas e historial ─────────────────────────

create table public.notas (
  id           uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references public.solicitudes (id) on delete cascade,
  autor_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  contenido    text not null check (char_length(btrim(contenido)) between 1 and 4000),
  creado_en    timestamptz not null default now()
);
create index notas_solicitud on public.notas (solicitud_id, creado_en desc);

create table public.historial_estados (
  id           bigint generated always as identity primary key,
  solicitud_id uuid not null references public.solicitudes (id) on delete cascade,
  anterior     text,
  nuevo        text not null,
  creado_en    timestamptz not null default now()
);
create index historial_solicitud on public.historial_estados (solicitud_id, creado_en desc);

create function privado.al_cambiar_estado()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  new.actualizado_en := now();
  if new.estado is distinct from old.estado then
    insert into public.historial_estados (solicitud_id, anterior, nuevo)
    values (new.id, old.estado, new.estado);

    -- "No interesado" conserva los hitos: la propuesta sí se envió.
    -- Regresar a una etapa anterior los borra: fue una corrección.
    if new.estado in ('propuesta_enviada', 'negociacion', 'cliente_convertido') then
      new.enviada_en := coalesce(old.enviada_en, now());
    elsif new.estado <> 'no_interesado' then
      new.enviada_en := null;
    end if;
    new.convertida_en := case when new.estado = 'cliente_convertido' then now() end;
  end if;
  return new;
end;
$$;

create trigger solicitudes_estado
  before update on public.solicitudes
  for each row execute function privado.al_cambiar_estado();

-- ───────────────────────── Ajustes (una sola fila) ─────────────────────────

create table public.ajustes (
  id               boolean primary key default true check (id),
  tiempo_respuesta text not null default '24 a 48 horas hábiles'
                     check (char_length(btrim(tiempo_respuesta)) between 1 and 80),
  correos_aviso    text[] not null default '{}' check (cardinality(correos_aviso) <= 10),
  actualizado_en   timestamptz not null default now()
);
insert into public.ajustes default values;

-- ───────────────────────── Límite de envíos ─────────────────────────

-- Guarda un resumen cifrado de la IP, nunca la IP. Se vacía sola a las 24 horas.
create table privado.intentos_envio (
  huella_ip text not null,
  creado_en timestamptz not null default now()
);
create index intentos_envio_ip on privado.intentos_envio (huella_ip, creado_en);

-- Guarda una solicitud en una sola transacción:
--   1. Si el mismo contenido ya llegó en las últimas 24 horas, regresa ese folio
--      (doble toque, reintento por mala señal, botón de atrás).
--   2. Si la misma conexión ya envió demasiadas en una hora, responde 429.
--   3. Si no, la guarda.
create function public.registrar_solicitud(datos jsonb, p_huella text, p_huella_ip text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  s public.solicitudes;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_huella, 0));

  select * into s from public.solicitudes
  where huella = p_huella and creado_en > now() - interval '24 hours'
  order by creado_en desc limit 1;
  if found then
    return jsonb_build_object('id', s.id, 'folio', s.folio, 'duplicada', true);
  end if;

  delete from privado.intentos_envio where creado_en < now() - interval '24 hours';
  if (select count(*) from privado.intentos_envio
      where huella_ip = p_huella_ip and creado_en > now() - interval '1 hour') >= 10 then
    raise sqlstate 'PT429' using message = 'limite_envios';
  end if;
  insert into privado.intentos_envio (huella_ip) values (p_huella_ip);

  insert into public.solicitudes (
    nombre, negocio, correo, whatsapp, pais_contacto, horario, ciudad, pais, giro, nicho,
    descripcion, tipos, funcionalidades, referencias, nivel, presupuesto, plazo,
    respuestas, resumen, consentimiento_version, posible_spam, huella
  )
  select
    d.nombre, d.negocio, d.correo, d.whatsapp, d.pais_contacto, d.horario, d.ciudad, d.pais, d.giro, d.nicho,
    d.descripcion, d.tipos, d.funcionalidades, d.referencias, d.nivel, d.presupuesto, d.plazo,
    d.respuestas, d.resumen, d.consentimiento_version, d.posible_spam, p_huella
  from jsonb_populate_record(null::public.solicitudes, datos) d
  returning * into s;

  insert into public.historial_estados (solicitud_id, nuevo) values (s.id, s.estado);

  return jsonb_build_object('id', s.id, 'folio', s.folio, 'duplicada', false);
end;
$$;

-- ───────────────────────── Métricas del panel ─────────────────────────

-- SECURITY INVOKER: cuenta solo lo que las políticas RLS dejan ver a quien pregunta.
create function public.metricas_panel(zona text default 'America/Mazatlan')
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with s as (
    select estado, nicho, presupuesto, creado_en, enviada_en, convertida_en from public.solicitudes
  ),
  semanas as (
    select generate_series(
      date_trunc('week', now() at time zone zona) - interval '11 weeks',
      date_trunc('week', now() at time zone zona),
      interval '1 week') as inicio
  )
  select jsonb_build_object(
    'total',       (select count(*) from s),
    'enviadas',    (select count(*) from s where enviada_en is not null),
    'convertidas', (select count(*) from s where convertida_en is not null),
    'estados',     (select coalesce(jsonb_object_agg(estado, n), '{}') from (select estado, count(*) n from s group by 1) x),
    'nichos',      (select coalesce(jsonb_object_agg(nicho, n), '{}') from (select nicho, count(*) n from s group by 1) x),
    'presupuestos',(select coalesce(jsonb_object_agg(presupuesto, n), '{}') from (select presupuesto, count(*) n from s group by 1) x),
    'semanas',     (select jsonb_agg(jsonb_build_object('inicio', to_char(inicio, 'YYYY-MM-DD'), 'n', n) order by inicio)
                    from (select inicio, count(s.creado_en) n
                          from semanas left join s
                            on date_trunc('week', s.creado_en at time zone zona) = inicio
                          group by inicio) x)
  );
$$;

-- ───────────────────────── Permisos y RLS ─────────────────────────

alter table public.administradores    enable row level security;
alter table public.solicitudes        enable row level security;
alter table public.notas              enable row level security;
alter table public.historial_estados  enable row level security;
alter table public.ajustes            enable row level security;
alter table privado.intentos_envio    enable row level security;

-- Se parte de cero: Supabase puede dar permisos por defecto a estos roles.
revoke all on public.administradores, public.solicitudes, public.notas,
              public.historial_estados, public.ajustes from anon, authenticated, public;
revoke all on privado.intentos_envio from anon, authenticated, public;

grant select                  on public.administradores   to authenticated;
grant select, delete          on public.solicitudes       to authenticated;
grant update (estado)         on public.solicitudes       to authenticated;
grant select, delete          on public.notas             to authenticated;
grant insert (solicitud_id, contenido) on public.notas    to authenticated;
grant select                  on public.historial_estados to authenticated;
grant select                  on public.ajustes           to authenticated;
grant update (tiempo_respuesta, correos_aviso, actualizado_en) on public.ajustes to authenticated;

-- El servidor guarda solicitudes con registrar_solicitud(); aparte solo necesita
-- leer una para el aviso, anotar el resultado y dar de alta administradores.
revoke all on public.administradores, public.solicitudes, public.notas,
              public.historial_estados, public.ajustes from service_role;
grant select, insert, delete  on public.administradores   to service_role;
grant select                  on public.solicitudes       to service_role;
grant update (aviso_estado, aviso_error, aviso_en) on public.solicitudes to service_role;
grant select                  on public.ajustes           to service_role;

create policy "cada quien ve si es administrador" on public.administradores
  for select to authenticated using (usuario_id = (select auth.uid()));

create policy "administradores leen solicitudes" on public.solicitudes
  for select to authenticated using ((select privado.es_admin()));
create policy "administradores cambian el estado" on public.solicitudes
  for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));
create policy "administradores eliminan solicitudes" on public.solicitudes
  for delete to authenticated using ((select privado.es_admin()));

create policy "administradores leen notas" on public.notas
  for select to authenticated using ((select privado.es_admin()));
create policy "administradores escriben notas" on public.notas
  for insert to authenticated with check ((select privado.es_admin()) and autor_id = (select auth.uid()));
create policy "administradores eliminan notas" on public.notas
  for delete to authenticated using ((select privado.es_admin()));

create policy "administradores leen el historial" on public.historial_estados
  for select to authenticated using ((select privado.es_admin()));

create policy "administradores leen ajustes" on public.ajustes
  for select to authenticated using ((select privado.es_admin()));
create policy "administradores cambian ajustes" on public.ajustes
  for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()));

revoke execute on all functions in schema privado from public, anon;
grant execute on function privado.es_admin() to authenticated;
grant execute on function privado.normalizar(text) to authenticated, service_role;

revoke execute on function public.registrar_solicitud(jsonb, text, text) from public, anon, authenticated;
grant  execute on function public.registrar_solicitud(jsonb, text, text) to service_role;
revoke execute on function public.metricas_panel(text) from public, anon;
grant  execute on function public.metricas_panel(text) to authenticated;
