-- Os Chromatic 2.0 · experiencia
-- · Zonas del mapa corporal del configurador: brazo superior y pantorrilla.
-- · Manifiesto propio de cada artista (editable en el panel).
-- · Proyecto del configurador: título, resultado buscado, notas y vista (frente/espalda).

alter type public.body_zone add value if not exists 'upper_arm' after 'arm';
alter type public.body_zone add value if not exists 'calf' after 'thigh';

alter table public.artists
  add column if not exists manifesto text check (manifesto is null or char_length(manifesto) <= 600);

alter table public.quote_requests
  add column if not exists title text check (title is null or char_length(title) <= 120),
  add column if not exists desired_result text check (desired_result is null or char_length(desired_result) <= 1500),
  add column if not exists notes text check (notes is null or char_length(notes) <= 1500),
  add column if not exists body_side text check (body_side is null or body_side in ('front', 'back'));
