# VANTIA · Sales Command Center

El centro de ventas de VANTIA: prospectos, pipeline, llamadas y WhatsApp, agenda, tareas y estadísticas. Funciona en computadora, iPad y celular.

- Dirección: `https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/ventas/` (sale de `docs/ventas/` cuando el cambio llega a `main`)
- Se puede usar desde el primer momento, sin cuenta. Los datos quedan **solo en ese dispositivo**.
- Para ver lo mismo en el celular y en la computadora hay que conectar Supabase una vez.

## Conectar celular y computadora (una sola vez)

1. Entra a [supabase.com](https://supabase.com), crea una cuenta y presiona **New project**. Guarda la contraseña que te pide.
2. En tu proyecto, abre **Authentication → URL Configuration** y en *Site URL* pon la dirección de la app. Así los correos de confirmación regresan a ella.
3. En **Project Settings → API** copia dos cosas: *Project URL* y la clave pública (*anon public* o *publishable*). La clave *service_role* o *secret* no se usa; la app la rechaza.
4. En la app abre **Configuración → Celular y computadora**, pega las dos y presiona **Conectar la nube**.
5. Presiona **Crear cuenta**, y confirma con el correo que te llega.
6. La primera vez dirá «Falta crear las tablas». Presiona **Copiar código**, pégalo en Supabase → **SQL Editor** → **Run**, regresa y presiona **Volver a intentar**.
7. Si ya habías registrado prospectos, en Configuración presiona **Subirlos a mi cuenta**.
8. En Configuración copia el **enlace para otro dispositivo**, ábrelo en tu celular e inicia sesión. En iPhone: Compartir → **Agregar a inicio**.
9. Con tu cuenta ya creada, en Supabase → **Authentication → Sign In / Providers** apaga **Allow new users to sign up** para que nadie más pueda registrarse.

El plan gratis de Supabase pausa los proyectos que pasan días sin uso; se reactivan desde su panel. Aun con la nube, conviene descargar un respaldo de vez en cuando (Configuración → Respaldo).

## Qué cuenta cada número

| Número | Qué incluye |
|---|---|
| Contacto realizado | Llamada con resultado (no «número incorrecto»), WhatsApp, correo, visita o reunión registrados |
| Contacto exitoso | Contestó, interesado, rechazó, visita o reunión |
| Respuesta | El prospecto contestó un mensaje |
| Oportunidad | Marcó interés |
| Conversión | Clientes ganados ÷ prospectos contactados en el periodo |

Presionar «Llamar» o «WhatsApp» no suma nada: la app pregunta qué pasó y solo cuenta lo que confirmas. Nunca manda mensajes ni llama por su cuenta.

## Seguridad

- Cada fila tiene dueño y la base solo deja leer y escribir las propias (RLS en las 6 tablas). Lo prueba `supabase/pruebas_rls.sql`.
- Cada acción se guarda completa o no se guarda (función `apply_batch`).
- La clave pública puede verse en el navegador; sin iniciar sesión no da acceso a nada.
- Este repositorio no contiene prospectos ni claves.

## Desarrollo

```
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm test             # reglas de negocio
npm run build && npm run e2e   # app completa, computadora y celular
npm run publicar     # escribe ../docs/ventas/
```

`npm run publicar` usa la ruta de GitHub Pages; para volver a correr las pruebas e2e hay que hacer `npm run build` antes. Las pruebas de nube se saltan si no hay un Supabase **de pruebas** en `SUPABASE_URL` y `SUPABASE_ANON_KEY`; crean cuentas, así que no uses el real.

Las variables de `.env.example` son opcionales: sirven para publicar la app ya conectada. También funciona en Vercel (carpeta raíz `centro-ventas`).

```
src/app/                Una carpeta por pantalla
src/components/         shell (menú, búsqueda, avisos), dialogs, crm, charts, ui
src/lib/domain.ts       Qué cambia con cada acción
src/lib/metrics.ts      Todos los números
src/lib/insights.ts     Sugerencias (nunca actúan solas)
src/lib/store.ts        Estado, guardado y deshacer
src/lib/repo/           Dónde se guarda: este dispositivo o Supabase
supabase/migrations/    Tablas, relaciones y permisos
tests/                  unidad y e2e (con datos inventados que la app nunca carga)
```

Next.js 15 (exportación estática), React 19, TypeScript, Tailwind 4, shadcn/ui, Lucide y Supabase. No hay servidor propio.
