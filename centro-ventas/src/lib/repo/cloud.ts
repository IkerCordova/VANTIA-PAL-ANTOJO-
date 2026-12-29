import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { emptyData, TABLES, type Data, type Op } from '../types';
import type { Repo } from './types';

export interface CloudConfig { url: string; key: string }
const STORE = 'vantia.nube';

/** Las variables de entorno mandan; si no hay, se usa lo que se conectó desde la pantalla de Configuración. */
export const envConfig: CloudConfig | null =
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ? { url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }
    : null;

export function readConfig(): CloudConfig | null {
  if (envConfig) return envConfig;
  try {
    const c = JSON.parse(localStorage.getItem(STORE) ?? 'null');
    return c && !checkConfig(c) ? c : null;
  } catch {
    return null;
  }
}
export const saveConfig = (c: CloudConfig | null) => (c ? localStorage.setItem(STORE, JSON.stringify(c)) : localStorage.removeItem(STORE));

/** Devuelve el problema, o vacío si está bien */
export function checkConfig(c: CloudConfig): string {
  try {
    const u = new URL(c.url);
    const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1';
    if (u.protocol !== 'https:' && !local) return 'La dirección debe empezar con https://';
  } catch {
    return 'Esa dirección no es válida. Se ve así: https://abcdefgh.supabase.co';
  }
  if (!c.key) return 'Falta la clave pública (anon / publishable).';
  let role = '';
  try { role = JSON.parse(atob(c.key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role; } catch { /* clave nueva, sin JWT */ }
  if (role === 'service_role' || c.key.startsWith('sb_secret_')) {
    return 'Esa es la clave secreta y da acceso total. Usa la clave «anon public» o «publishable».';
  }
  if (!role && !c.key.startsWith('sb_publishable_')) return 'Esa clave no parece de Supabase. Cópiala completa.';
  return '';
}

/** Enlace para abrir la app ya conectada en otro dispositivo. La clave anon es pública por diseño; los datos piden sesión. */
export const connectLink = (c: CloudConfig) =>
  `${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/#conectar=${btoa(JSON.stringify(c))}`;
export function readConnectLink(): CloudConfig | null {
  const m = location.hash.match(/^#conectar=(.+)$/);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const c = JSON.parse(atob(decodeURIComponent(m[1])));
    return typeof c.url === 'string' && typeof c.key === 'string' ? { url: c.url, key: c.key } : null;
  } catch {
    return null;
  }
}

let client: { key: string; c: SupabaseClient } | null = null;
export function supabase(cfg: CloudConfig) {
  const id = cfg.url + cfg.key;
  if (client?.key !== id) client = { key: id, c: createClient(cfg.url, cfg.key) };
  return client.c;
}

/** Postgres y el navegador escriben la misma fecha distinto; aquí se igualan para poder compararlas como texto */
function normalize<T>(row: T): T {
  const r = row as Record<string, unknown>;
  for (const k in r) {
    const v = r[k];
    if (typeof v !== 'string') continue;
    if (k.endsWith('_at')) r[k] = new Date(v).toISOString();
    else if (k === 'due_time') r[k] = v.slice(0, 5);
  }
  return row;
}

export class SchemaMissing extends Error {}

const PAGE = 1000;
export function cloudRepo(sb: SupabaseClient): Repo {
  const table = async (t: string) => {
    const rows: unknown[] = [];
    for (;;) {
      const { data, error } = await sb.from(t).select('*').order('id').range(rows.length, rows.length + PAGE - 1);
      if (error) {
        if (error.code === 'PGRST205' || error.code === '42P01') throw new SchemaMissing(error.message);
        throw error;
      }
      rows.push(...data.map(normalize));
      if (data.length < PAGE) return rows;
    }
  };
  return {
    async load() {
      const data = emptyData() as unknown as Record<string, unknown[]>;
      await Promise.all(TABLES.map(async (t) => { data[t] = await table(t); }));
      return data as unknown as Data;
    },
    async apply(ops: Op[]) {
      const { error } = await sb.rpc('apply_batch', { ops });
      if (error) throw error;
    },
  };
}

const MESSAGES: [RegExp, string][] = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/email not confirmed/i, 'Falta confirmar tu correo: abre el enlace que te llegó.'],
  [/already registered/i, 'Ese correo ya tiene cuenta. Inicia sesión.'],
  [/signups? not allowed|signup.*disabled/i, 'El registro de cuentas nuevas está cerrado.'],
  [/password should be|weak.?password/i, 'La contraseña debe tener al menos 8 caracteres y no ser fácil de adivinar.'],
  [/rate limit|too many|only request this after/i, 'Demasiados intentos. Espera un minuto.'],
  [/failed to fetch|network|load failed/i, 'No hay conexión con la base de datos. Revisa tu internet.'],
  [/jwt|sesión no válida|28000/i, 'Tu sesión venció. Vuelve a iniciar sesión.'],
  [/invalid api key|no api key/i, 'La clave de Supabase no es válida.'],
];
export function friendly(e: unknown) {
  const m = e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  return MESSAGES.find(([r]) => r.test(m))?.[1] ?? m;
}
