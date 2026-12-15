# Supabase · Os Chromatic

- `migrations/`: esquema, funciones de reserva (`book_slot`, `reschedule_booking`, `expire_holds`), RLS por rol y buckets de Storage.
- `seed.sql`: contenido inicial, generado con `npm run seed` desde `src/content/seed.ts`. No lo edites a mano.
- `tests/`: reglas de negocio y seguridad (`npm run test:sql` contra la base local).
- `config.jsonc`: configuración local de la CLI (`npx supabase start`).

Guía completa de instalación y producción: [../README.md](../README.md).
