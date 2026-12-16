# Os Chromatic · sitio, cotizador, reservas y panel

Experiencia digital para **Os Chromatic** (Chromatic Ink · Custom Tattoos), el estudio de tatuaje de Oscar Bautista G. en Tepic, Nayarit, con agenda en Guadalajara, Jalisco.

No es una plantilla: es una aplicación completa con sitio editorial, cotizador con rangos calculados por el estudio, reservas reales sin choques de horario, pagos de depósito opcionales y un panel con roles.

## Concepto

**El color solo existe donde hay tinta.** Versión 2.0: la interfaz es monocroma (negro #080808, grafito #111111, hueso #F0EDE7 y gris #92908D), con tipografía editorial Bodoni Moda y Geist. El color (magenta, violeta, naranja quemado, carmesí) solo aparece en las fotos de los tatuajes, en la luz y en los pigmentos de las interacciones. Así la obra de Oscar es lo único que se ve a color.

- Intro cinematográfica de unos 6 s: partículas, una línea de luz y tinta en WebGL que descubre la marca. La barra de carga es real, con tope de 8 s. Se salta con un botón o con Esc y se recuerda durante la sesión. Con "reducir movimiento" es una pantalla quieta que se desvanece sola.
- Movimiento con GSAP (ScrollTrigger y SplitText), Lenis y Motion: transiciones entre páginas, una sala de exhibición horizontal fijada al scroll y tipografía que responde al desplazamiento. Todo respeta `prefers-reduced-motion`.
- El diseño móvil es propio, no una versión encogida: carruseles táctiles con imán, menú a pantalla completa (se cierra deslizando), barras de progreso fijas y pasos táctiles.

## Qué incluye

| Área | Qué hace |
| --- | --- |
| Sitio | Portada con hero vivo; **La experiencia** (`/experiencia`, el recorrido Descubre → Imagina → Diseña → Consulta → Crea → Cuida, con una composición animada por etapa); **Galería** (sala de exhibición horizontal y archivo con filtros por estilo, color y artista, visor a pantalla completa, piezas relacionadas y "quiero algo parecido"); Artista (perfil, manifiesto y obra); Estilos; **Ink Lab** (`/ink-lab`, escultura de tinta en 3D para explorar pigmento, luz y textura); **El estudio** (documental por capítulos solo con fotos reales); **Cuidados** (línea de tiempo por etapas con ilustraciones, instrucciones desplegables, qué hacer y qué evitar, y avisos); Contacto con preguntas frecuentes y mapa; Aviso de privacidad; 404 y errores propios. |
| Configurador `/cotizar` | 8 pasos con resumen en vivo: estilo; zona en un mapa del cuerpo (frente y espalda); tamaño en cm con escala visual; color y detalle; artista, sede y fecha ideal; idea, resultado buscado y presupuesto; referencias (varias fotos, privadas); revisión y envío. Calcula un rango **solo con las tarifas que captura el estudio**. Sin tarifas responde "cotización personalizada". Entrega un folio `COT-XXXXXX`, avisa por correo y abre WhatsApp con el resumen. |
| Reservas `/reservar` | Artista y sesión, sede (se omite si solo hay una), día y hora, y datos. El calendario muestra la disponibilidad real de cada día: horario por artista y sede, duración del servicio, margen entre citas, anticipación mínima, bloqueos que registra el estudio (días festivos, vacaciones, eventos) y citas existentes. Incluye atajo al primer horario libre, navegación con flechas y un boleto de la cita. La base de datos impide dos citas encimadas (restricción de exclusión y bloqueo transaccional): si otra persona toma el horario, se avisa y se ofrece otro. Estados: pendiente de pago, en revisión, confirmada, reprogramada, cancelada y completada. Incluye página privada de la cita con `.ics`, Google Calendar, cancelación según política y recordatorios por correo. |
| Depósitos | Opcionales. Con Stripe, el horario se aparta mientras se paga y el webhook confirma el pago. Sin Stripe, la cita queda "en revisión" y el estudio coordina el pago. |
| Panel `/admin` | Tablero con métricas y lista de "datos por confirmar"; reservas (cambiar estado, reprogramar, cancelar con motivo, depósito, notas, historial); **pagos** (depósitos por cobrar, cobrados, reembolsados y exentos); cotizaciones; clientes; mensajes; horarios y bloqueos; servicios; portafolio con carga de fotos; artistas (con manifiesto); estilos; fotos del estudio; reseñas; preguntas; tarifas con vista previa en vivo (incluye zonas como brazo superior y pantorrilla); ajustes y sedes; **avisos** (canales configurados, mensajes automáticos y actividad reciente); integraciones; equipo con invitaciones. |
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
- Fotos del interior del estudio: hoy solo hay una (el letrero). El documental de **El estudio** crece solo al subir más fotos (recepción, estaciones, materiales).
- Guía de cuidados: es orientación general ordenada por etapas (`src/content/guias.ts`). Oscar debe revisarla y ajustarla; mientras tanto el sitio la marca "por confirmar con el artista".
- El mapa del cuerpo y la escala de tamaños del configurador son referencias aproximadas, no medidas exactas.
- Fotos originales del portafolio: las actuales vienen de capturas de redes y están marcadas como provisionales.
- WhatsApp: se leyó del letrero (311 237 3449). Hay que confirmarlo.
- Reseñas: la sección no aparece hasta que haya reseñas reales. El panel pide confirmar que cada una es real.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · GSAP · Motion · Lenis · Supabase (Postgres, Auth, Storage, RLS) · Resend · Stripe · Google Calendar · Cloudflare Turnstile · Vercel.

Sin Supabase el sitio funciona en **modo vista previa**: muestra el contenido inicial, y los formularios explican que aún no están conectados y ofrecen WhatsApp. Nunca simulan un envío.

## Desarrollo local

Requisitos: Node 22+, Docker (para Supabase local) y `psql` para las pruebas SQL.

```bash
# Desde la raíz del repositorio OSCHROMATIC (en el monorepo de VANTIA: cd sitios/os-chromatic)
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

Importa el repositorio en Vercel (en OSCHROMATIC el proyecto está en la raíz; en el monorepo de VANTIA usa **Root Directory** `sitios/os-chromatic`) y define las variables de `.env.example`:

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
| `npm test` | Vitest: motor de precios, formulario de tarifas, disponibilidad, `.ics` y firma de Stripe (29 pruebas). |
| `npm run test:sql` | Reglas de la base contra Supabase local: sin choques de horario, apartados que vencen, RLS por rol. |
| `npm run test:e2e` | Playwright en escritorio y móvil contra un servidor ya construido: todas las páginas, incluidas La experiencia e Ink Lab (HTTP, un solo h1, textos alternativos, etiquetas, consola limpia), enlaces internos, 404, SEO, intro (saltarla y movimiento reducido), menú a pantalla completa, navegación después de desplazarse, filtros y visor de la galería, configurador, reservas, contacto y acceso al panel. Usa `BASE_URL=https://…` para probar otro dominio y `PW_CHROMIUM_PATH` para usar un Chromium ya instalado. |
| `npm run seed` | Regenera `supabase/seed.sql` desde `src/content/seed.ts`. |

Medido en el build de producción de la versión 2.0, en móvil con 4G lento (150 ms, 1.6 Mbps), CPU 4× más lenta y caché vacía: LCP de 1.25 a 1.7 s y CLS de 0 a 0.01 en portada, galería, experiencia, estudio, artista, configurador, reservas, cuidados e Ink Lab. La sala de exhibición se fija con `transform`, así que desplazarse por ella tampoco suma CLS. Revisado sin desbordes horizontales a 375, 390, 768, 1280 y 1440 px en el sitio, y a 390 y 1440 px en el panel.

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
