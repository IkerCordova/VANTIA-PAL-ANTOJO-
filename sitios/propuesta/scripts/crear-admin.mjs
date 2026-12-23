/**
 * Da acceso al panel a una persona.
 *
 *   npm run admin -- correo@ejemplo.com
 *
 * Si la cuenta no existe, la crea y pide una contraseña. Lee SUPABASE_URL y
 * SUPABASE_SECRET_KEY de .env.local o del entorno.
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { createClient } from "@supabase/supabase-js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const llave = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const correo = process.argv[2]?.trim().toLowerCase();

const terminar = (mensaje) => {
  console.error(mensaje);
  process.exit(1);
};
if (!correo?.includes("@")) terminar("Uso: npm run admin -- correo@ejemplo.com");
if (!url || !llave) terminar("Faltan SUPABASE_URL y SUPABASE_SECRET_KEY en .env.local");

const db = createClient(url, llave, { auth: { persistSession: false } });

async function buscar() {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) terminar(`Supabase respondió: ${error.message}`);
    const u = data.users.find((x) => x.email?.toLowerCase() === correo);
    if (u || data.users.length < 200) return u;
  }
}

async function pedirContrasena() {
  if (process.env.ADMIN_CONTRASENA) return process.env.ADMIN_CONTRASENA;
  process.stdout.write(`Contraseña para ${correo} (mínimo 10 caracteres, no se muestra): `);
  const mudo = new Writable({ write: (_, __, listo) => listo() });
  const rl = createInterface({ input: process.stdin, output: mudo, terminal: true });
  const c = await rl.question("");
  rl.close();
  process.stdout.write("\n");
  return c;
}

let usuario = await buscar();
if (!usuario) {
  const password = await pedirContrasena();
  if (password.length < 10) terminar("La contraseña debe tener al menos 10 caracteres.");
  const { data, error } = await db.auth.admin.createUser({ email: correo, password, email_confirm: true });
  if (error) terminar(`No se pudo crear la cuenta: ${error.message}`);
  usuario = data.user;
}
const { error } = await db.from("administradores").insert({ usuario_id: usuario.id });
if (error && error.code !== "23505") terminar(`No se pudo dar acceso: ${error.message}. ¿Ya aplicaste la migración de supabase/migrations?`);
console.log(`Listo. ${correo} ya puede entrar al panel en /admin`);
