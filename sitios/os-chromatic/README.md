# Os Chromatic · sitio, cotizador, reservas y panel

Experiencia digital para **Os Chromatic** (Chromatic Ink · Custom Tattoos), el estudio de tatuaje de Oscar Bautista G. en Tepic, Nayarit, con agenda en Guadalajara, Jalisco.

No es una plantilla: es una aplicación completa con sitio editorial, cotizador con rangos calculados por el estudio, reservas reales sin choques de horario, pagos de depósito opcionales y un panel con roles.

## Concepto

**El color solo existe donde hay tinta.** La interfaz es monocroma (negro #090909, grafito #141414 y #242424, hueso #F3F0EA, gris #858585), con tipografía editorial Bodoni Moda y Geist. El único color del sitio viene de las fotos de los tatuajes y de la "tinta en agua" de la portada, un efecto WebGL2 hecho a mano que se mueve con el cursor. Así la obra de Oscar es lo único que se ve a color.

- Intro cinematográfica (menos de 3 s, una vez por sesión, se salta con un toque o una tecla y no aparece con "reducir movimiento").
- Movimiento con GSAP (ScrollTrigger y SplitText), Lenis y Motion. Todo respeta `prefers-reduced-motion`.
- El diseño móvil es propio, no una versión encogida: galería a dos columnas, menú a pantalla completa y pasos táctiles.

## Qué incluye

| Área | Qué hace |
| --- | --- |
| Sitio | Portada, Estudio, Artista (perfil y obra), Estilos (explorador con filtros), Portafolio (masonry con filtros, visor a pantalla completa, piezas relacionadas y "quiero algo parecido"), Cuidados (guía interactiva por etapas), Contacto con preguntas frecuentes y mapa, Aviso de privacidad, 404 y errores propios. |
| Cotizador `/cotizar` | 10 pasos: estilo, zona, tamaño (con cm), detalle, color, artista y sede, fecha, presupuesto, idea y referencias (varias fotos, privadas). Calcula un rango **solo con las tarifas que captura el estudio**. Sin tarifas responde "cotización personalizada". Entrega un folio `COT-XXXXXX`, avisa por correo y abre WhatsApp con el resumen. |
| Reservas `/reservar` | Artista, servicio, sede, calendario con disponibilidad real (horario por artista y sede, duración del servicio, margen entre citas, bloqueos y citas existentes), datos, referencias y consentimiento. La base de datos impide dos citas encimadas (restricción de exclusión y bloqueo transaccional). Estados: pendiente de pago, en revisión, confirmada, reprogramada, cancelada y completada. Incluye página privada de la cita con `.ics`, Google Calendar, cancelación según política y recordatorios por correo. |
| Depósitos | Opcionales. Con Stripe, el horario se aparta mientras se paga y el webhook confirma el pago. Sin Stripe, la cita queda "en revisión" y el estudio coordina el pago. |
| Panel `/admin` | Tablero con métricas y lista de "datos por confirmar"; reservas (cambiar estado, reprogramar, cancelar con motivo, depósito, notas, historial); cotizaciones; clientes; mensajes; horarios y bloqueos; servicios; portafolio con carga de fotos; artistas; estilos; fotos del estudio; reseñas; preguntas; tarifas con vista previa en vivo; ajustes y sedes; integraciones; equipo con invitaciones. |
| Roles | **Dueño**: todo, incluido el equipo. **Administración**: todo excepto el equipo. **Artista**: su agenda, sus citas y cotizaciones, su perfil y su portafolio. Se aplican en la base de datos (RLS), no solo en la interfaz. |

## Información honesta: qué falta confirmar

Todo el contenido inicial sale de los perfiles públicos de @os.chromatic (las capturas están en `material/`) y del letrero del estudio que aparece en su video fijado. **No se inventó nada**: lo desconocido está vacío y el sitio lo marca como "Por confirmar". Cuando todo esté completo, se apaga esa marca en Ajustes.

El tablero del panel muestra esta lista con su avance:

- Horario real de la agenda. Mientras no se confirme en **Horarios**, el sitio no acepta citas en línea y ofrece WhatsApp.
- Tarifas del cotizador (**Tarifas**).
- Correo y teléfono públicos, correo de avisos internos.
- Dirección, coordenadas y horario de atención de Tepic y Guadalajara.
- Política de cancelación, métodos de pago y retoques.
- Años de experiencia de Oscar.
- Fotos del interior del estudio.
- Fotos originales del portafolio: las actuales vienen de capturas de redes y están marcadas como provisionales.
- WhatsApp: se leyó del letrero (311 237 3449). Hay que confirmarlo.
- Reseñas: la sección no aparece hasta que haya reseñas reales. El panel pide confirmar que cada una es real.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · GSAP · Motion · Lenis · Supabase (Postgres, Auth, Storage, RLS) · Resend · Stripe · Google Calendar · Cloudflare Turnstile · Vercel.

Sin Supabase el sitio funciona en **modo vista previa**: muestra el contenido inicial, y los formularios explican que aún no están conectados y ofrecen WhatsApp. Nunca simulan un envío.

## Desarrollo local

Requisitos: Node 22+, Docker (para Supabase local) y `psql` para las pruebas SQL.

```bash
cd sitios/os-chromatic
npm install
npx supabase start            # Postgres, Auth, Storage y Mailpit en Docker
npx supabase db reset         # migraciones + supabase/seed.sql
cp .env.example .env.local    # pega las claves que imprime `supabase start`
npm run dev
```

- Sitio: http://localhost:3000 · Panel: http://localhost:3000/admin
- Correos locales (invitaciones, recuperación): http://127.0.0.1:54324
- Para dar acceso al panel, crea un usuario en Supabase Studio (http://127.0.0.1:54323 → Authentication) y conviértelo en dueño con el SQL de la siguiente sección.

## Puesta en producción

### 1. Supabase

1. Crea el proyecto y aplica el esquema: `npx supabase link --project-ref <ref>` y luego `npx supabase db push`.
2. Carga el contenido inicial una sola vez: `psql "<cadena de conexión>" -f supabase/seed.sql`.
3. En **Authentication → URL Configuration**, pon el dominio como Site URL y agrega `https://<dominio>/admin/acceso` a Redirect URLs (invitaciones y recuperación de contraseña).
4. Configura un SMTP propio en Authentication → SMTP (por ejemplo, el de Resend) para que las invitaciones no dependan del límite del correo de prueba de Supabase.
5. Crea la cuenta del dueño (Authentication → Add user) y dale el rol:

```sql
insert into public.staff (user_id, role, artist_id, display_name)
select id, 'owner', '0c5d6a3e-0002-4a00-8000-000000000001', 'Oscar'
from auth.users where email = 'correo-del-dueño@dominio.mx';
```

`artist_id` liga al dueño con su perfil de artista para que también vea su agenda como artista. Las demás personas se invitan desde **Panel → Equipo**.

### 2. Vercel

Importa el repositorio con **Root Directory** `sitios/os-chromatic` y define las variables de `.env.example`:

| Variable | Para qué |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Dominio con https (Open Graph, sitemap, enlaces de correos y OAuth). |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Conexión pública. |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor: formularios públicos, webhooks y tareas. |
| `RATE_LIMIT_SALT` | Texto largo aleatorio para anonimizar IPs. |
| `CRON_SECRET` | Protege `/api/cron/recordatorios` y `/api/revalidar`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Correos transaccionales desde un dominio verificado. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Opcional: depósitos en línea. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Opcional: Google Calendar. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Opcional: reto anti-spam. |

Si falta una integración, su función se desactiva con un aviso claro en el panel (**Integraciones**) y nunca se finge.

### 3. Integraciones

- **Stripe:** crea un webhook a `https://<dominio>/api/stripe/webhook` con los eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Para pedir depósito, actívalo en Ajustes y marca los servicios que lo requieren.
- **Google Calendar:** en Google Cloud, crea un cliente OAuth "aplicación web" con la API de Calendar y registra el redirect `https://<dominio>/api/google/callback`. Después, **Panel → Integraciones → Conectar con Google**.
- **Recordatorios:** `vercel.json` llama a `/api/cron/recordatorios` una vez al día (15:00 UTC, 8:00 en Tepic), que es el límite del plan Hobby. Con Vercel Pro, cambia el horario a `0 * * * *`. También puede llamarlo cada hora cualquier servicio externo con `Authorization: Bearer <CRON_SECRET>`. Cada recordatorio se envía una sola vez.
- **Contenido al instante:** el sitio guarda el contenido en caché 10 minutos y el panel la limpia al guardar. Si cambias datos directo en la base, usa `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/revalidar`.

## Fotos

Las fotos originales van en `fotos/originales/<id>.jpg|png`. `npm run fotos` genera `public/fotos/` (máximo 2400 px, sin metadatos) y `src/content/fotos.generado.json` (medidas, color dominante y miniatura difusa). En producción las fotos nuevas se suben desde el panel a Supabase Storage. `next/image` entrega AVIF o WebP del tamaño justo para cada pantalla.

La imagen para redes (`public/og.jpg`) y los íconos (`src/app/icon.png`, `apple-icon.png`, `public/icon-*.png`) se generaron con las fuentes del sitio. Si cambia la marca, hay que regenerarlos.

## Comandos y pruebas

| Comando | Qué hace |
| --- | --- |
| `npm run dev` / `build` / `start` | Desarrollo, build y servidor de producción. |
| `npm run typecheck` | TypeScript estricto. |
| `npm test` | Vitest: motor de precios, formulario de tarifas, disponibilidad, `.ics` y firma de Stripe (28 pruebas). |
| `npm run test:sql` | Reglas de la base contra Supabase local: sin choques de horario, apartados que vencen, RLS por rol. |
| `npm run test:e2e` | Playwright en escritorio y móvil contra un servidor ya construido: todas las páginas (HTTP, un solo h1, textos alternativos, etiquetas, consola limpia), enlaces internos, 404, SEO, intro, menú móvil, visor del portafolio, cotizador, reservas, contacto y acceso al panel. Usa `BASE_URL=https://…` para probar otro dominio y `PW_CHROMIUM_PATH` para usar un Chromium ya instalado. |
| `npm run seed` | Regenera `supabase/seed.sql` desde `src/content/seed.ts`. |

Medido en el build de producción con 4G lento y CPU 4× más lenta en móvil: LCP de 0.9 a 1.5 s y CLS menor a 0.01 en portada, portafolio, estilos, artista, cotizador y reservas.

## Seguridad

- Formularios públicos con server actions: validación con zod, límite por IP anonimizada, campo trampa, tiempo mínimo y Turnstile opcional. Solo después se usa la llave de servicio.
- El panel usa la sesión del usuario y RLS. Las rutas `/admin` pasan por middleware y no se indexan.
- Referencias de clientes en un bucket privado con URLs firmadas que caducan. La página de cada cita requiere un token largo.
- Webhook de Stripe con firma verificada y tolerancia de tiempo. OAuth de Google con estado aleatorio en cookie `httpOnly`.
- Encabezados: HSTS, `nosniff`, `frame-ancestors`, `Referrer-Policy` y `Permissions-Policy`.

## Estructura

```
src/
  app/(site)/        páginas públicas (+ @modal para el visor del portafolio)
  app/admin/         panel: (publico) entrar/acceso, (panel) secciones con roles
  app/actions/       server actions públicas y del panel
  app/api/           disponibilidad, .ics, Stripe, Google, cron, revalidación
  components/        site, home, portfolio, quote, booking, admin, ui, ink (WebGL)
  content/           contenido inicial, guía de cuidados, fotos
  lib/               tipos, precios, disponibilidad, SEO, Supabase, servidor
supabase/            migraciones, seed y pruebas SQL
e2e/                 pruebas Playwright
material/            capturas de los perfiles públicos usadas como fuente
fotos/originales/    fotos fuente del portafolio
```
