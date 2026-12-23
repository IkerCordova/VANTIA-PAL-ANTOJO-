# VANTIA: solicitud de propuestas web

Formulario por etapas para prospectos, con preguntas que cambian según el negocio, y panel privado para dar seguimiento a cada solicitud.

- **`/`** introducción, portada, formulario y confirmación.
- **`/admin`** resumen, solicitudes, ficha con todas las respuestas, notas, estados, CSV y ajustes.

Next.js 16, TypeScript, Tailwind CSS 4, Framer Motion, React Hook Form, Zod, Supabase y Resend.

> No se puede publicar en GitHub Pages como los demás sitios de este repositorio: guarda datos y valida sesiones en un servidor. Necesita Vercel u otro hosting con Node.js 20.9 o posterior.

## Ponerlo en línea

### 1. Supabase (base de datos y acceso)

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta todo [`supabase/migrations/20261222000000_solicitudes.sql`](supabase/migrations/20261222000000_solicitudes.sql). Crea las tablas, los permisos y las políticas RLS. También sirve la terminal: `npx supabase link` y `npx supabase db push`.
3. En **Authentication → Sign In / Providers**, apaga **Allow new users to sign up**. Aunque se quedara prendido, una cuenta nueva no vería nada: el acceso depende de la tabla `administradores`.
4. En **Authentication → URL Configuration** pon tu dominio en **Site URL** y agrega `https://TU-DOMINIO/admin/auth/confirmar` a **Redirect URLs**. Lo usa «Olvidé mi contraseña».
5. En **Project Settings → API Keys** copia la llave *publishable* y la *secret*.

### 2. Tu cuenta de administrador

Copia `.env.example` como `.env.local`, llena las tres variables de Supabase y ejecuta:

```
npm install
npm run admin -- tucorreo@tudominio.com
```

Pide una contraseña y deja la cuenta lista. Repite el comando para dar acceso a alguien más. Para quitarlo, borra al usuario en Supabase → Authentication → Users.

### 3. Vercel (hosting)

1. Importa este repositorio y elige **Root Directory: `sitios/propuesta`**.
2. Agrega las variables de entorno:

| Variable | Qué es | |
|---|---|---|
| `SUPABASE_URL` | Dirección del proyecto | Obligatoria |
| `SUPABASE_PUBLISHABLE_KEY` | Llave pública. Respeta RLS; la usa el panel | Obligatoria |
| `SUPABASE_SECRET_KEY` | Llave secreta. Solo guarda solicitudes y avisos | Obligatoria |
| `SITIO_URL` | `https://tu-dominio`, sin diagonal al final | Obligatoria |
| `RESEND_API_KEY` | Llave de Resend | Para los avisos |
| `AVISOS_REMITENTE` | `VANTIA <avisos@tudominio.com>` | Para los avisos |

Ninguna lleva `NEXT_PUBLIC_`: el navegador nunca recibe llaves ni habla con Supabase. Después de cambiar una variable hay que volver a desplegar.

El plan Hobby de Vercel es solo para uso no comercial; para operar VANTIA corresponde el plan Pro u otro hosting. El plan gratuito de Supabase pausa los proyectos sin actividad: `vercel.json` consulta la base una vez al día para evitarlo.

### 4. Avisos por correo

1. En [Resend](https://resend.com), verifica tu dominio y crea una llave.
2. Agrega `RESEND_API_KEY` y `AVISOS_REMITENTE` en Vercel.
3. En el panel, **Ajustes → Correos que reciben avisos**, escribe a quién le llegan y usa **Enviar correo de prueba**.

Cada solicitud nueva manda un resumen con el enlace a su ficha. Sin Resend todo lo demás funciona igual y la ficha indica que los avisos no están configurados. Si un correo falla, la solicitud ya está guardada: la ficha muestra el motivo y permite reintentar. Para sumar otro canal (Slack, Telegram) se agrega una función a `CANALES` en `src/servidor/avisos.ts`.

### 5. Antes de compartir el enlace

- Llena `responsable`, `domicilio` y `correo` en `PRIVACIDAD` (`src/contenido/marca.ts`) y pide a un abogado que revise `/privacidad`. El texto es una base, no asesoría legal.
- Envía una solicitud de prueba, revísala en el panel y elimínala.

## Cambiar textos y preguntas

| Qué | Dónde |
|---|---|
| Precio inicial, WhatsApp, portada, nota de inversión, confirmación, privacidad | `src/contenido/marca.ts` |
| Opciones (tipos de página, presupuestos, plazos…) | `src/contenido/catalogos.ts` |
| Giros y las palabras con las que se reconocen | `src/contenido/nichos.ts` |
| Preguntas según el giro o el tipo de página | `src/contenido/adaptativas.ts` |
| Tiempo de respuesta y correos de aviso | En el panel, **Ajustes** |
| Imagen al compartir por WhatsApp | `public/og.png` (1200 × 630) |

El formulario, la validación del servidor, el correo, el panel y el CSV leen de los mismos archivos. Los `valor` e `id` ya publicados no se cambian, porque están guardados en las solicitudes; las etiquetas sí. Cada solicitud conserva además sus preguntas y respuestas tal como se leyeron ese día.

## Cómo está protegido

- **Tres filtros en el panel:** `src/proxy.ts` exige sesión, cada página y acción comprueba que sea administrador, y la base lo vuelve a exigir con RLS.
- **Sin acceso público a la base.** El visitante anónimo no puede leer ni escribir ninguna tabla. Las solicitudes entran solo por `/api/solicitudes`, que valida con el mismo esquema que el formulario y llama a `registrar_solicitud`.
- **Permisos mínimos.** El administrador solo puede modificar el `estado` de una solicitud, nunca lo que contestó el prospecto. La llave del servidor no puede borrar solicitudes.
- **Duplicados y abuso.** El mismo contenido en 24 horas devuelve el folio original. Máximo 10 envíos por hora y conexión; la IP no se guarda, solo una huella irreversible. Un campo trampa marca posible spam sin descartar a nadie.
- **Borrador.** Mientras se contesta, las respuestas se guardan en el dispositivo del prospecto y se borran al enviar o a los 7 días. Lo enviado vive en Supabase.

## Trabajar en tu computadora

Con Docker abierto:

```
npm install
npx supabase start     # base local; muestra la dirección y las llaves para .env.local
npm run admin -- yo@prueba.test
npm run dev            # http://localhost:3000
```

Pruebas:

```
npm run typecheck && npm run lint
npm test               # reglas del formulario, teléfonos, ligas, CSV
npm run e2e            # recorrido completo, panel, permisos y correo, en la versión de producción
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" -v ON_ERROR_STOP=1 -f supabase/seguridad.test.sql
```

`npm run e2e` se niega a correr si `SUPABASE_URL` no es local, para no tocar datos reales. Necesita en `.env.local`: `SITIO_URL=http://127.0.0.1:3000`, `RESEND_API_KEY=re_prueba`, `AVISOS_REMITENTE="VANTIA <avisos@prueba.test>"` y `RESEND_API_URL=http://127.0.0.1:4010`. La primera vez, `npx playwright install chromium`.

## Estructura

```
src/contenido/     Textos, opciones, giros y preguntas adaptativas
src/lib/           Validación, resumen, teléfonos, CSV, borrador
src/servidor/      Supabase, sesión, consultas y avisos (nunca llega al navegador)
src/componentes/   Logo, entrada, formulario y panel
src/app/           Rutas públicas, /admin y /api
supabase/          Migración SQL y pruebas de permisos
```

## Logotipo y tipografías

El logo sale de `marca/` en este mismo repositorio. Para verlo nítido a pantalla completa se volvió a trazar con curvas limpias sobre el JPG original; la forma y las proporciones son las mismas. Está en `src/componentes/marca/Logo.tsx`; si tienes el archivo vectorial original, reemplaza `TRAZO_IZQ` y `TRAZO_DER`.

Archivo y Geist se distribuyen con la SIL Open Font License 1.1 (ver `src/fuentes/LICENCIA.md`).
