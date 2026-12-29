'use client';

import type { SupabaseClient, User } from '@supabase/supabase-js';
import { toast } from 'sonner';
import { create } from 'zustand';
import { DEFAULT_SETTINGS } from './catalog';
import { applyOps } from './ops';
import { checkConfig, cloudRepo, friendly, readConfig, readConnectLink, saveConfig, SchemaMissing, supabase, type CloudConfig } from './repo/cloud';
import { clearLocal, localRepo } from './repo/local';
import type { Repo } from './repo/types';
import { emptyData, TABLES, type Data, type Op, type Profile, type Settings } from './types';
import type { Ctx } from './domain';

type Status = 'boot' | 'welcome' | 'auth' | 'recovery' | 'loading' | 'ready' | 'error' | 'schema';
interface State {
  status: Status;
  mode: 'local' | 'cloud' | null;
  error: string;
  cloud: CloudConfig | null;
  /** Conexión que llegó por enlace y espera confirmación */
  incoming: CloudConfig | null;
  user: { id: string; email: string } | null;
  data: Data;
  saving: number;
}

export const useStore = create<State>(() => ({
  status: 'boot', mode: null, error: '', cloud: null, incoming: null, user: null, data: emptyData(), saving: 0,
}));
const set = useStore.setState;
const get = useStore.getState;

const MODE = 'vantia.modo';
let repo: Repo | null = null;
let sb: SupabaseClient | null = null;
let queue: Promise<unknown> = Promise.resolve();
let version = 0;
let loadedAt = 0;
let lastToast: string | number | null = null;

// ───────────────────────── Arranque ─────────────────────────

let booted = false;
export function boot() {
  if (booted) return;
  booted = true;
  const incoming = readConnectLink();
  const cloud = readConfig();
  if (cloud) return startCloud(cloud);
  if (incoming) return set({ status: 'welcome', incoming });
  if (localStorage.getItem(MODE) === 'local') return void startLocal();
  set({ status: 'welcome' });
}

export async function startLocal(name?: string) {
  set({ status: 'loading', mode: 'local', error: '' });
  repo = localRepo();
  try {
    let data = await repo.load();
    if (!data.profiles[0]) {
      const now = new Date().toISOString();
      const row: Profile = { id: crypto.randomUUID(), full_name: name?.trim() ?? '', settings: {}, created_at: now, updated_at: now };
      await repo.apply([{ op: 'insert', table: 'profiles', row }]);
      data = { ...data, profiles: [row] };
    }
    localStorage.setItem(MODE, 'local');
    // Pide al navegador que no borre los datos por falta de espacio
    void navigator.storage?.persist?.().catch(() => {});
    set({ status: 'ready', data, user: { id: data.profiles[0].id, email: '' } });
  } catch (e) {
    set({ status: 'error', error: `No se pudieron abrir los datos de este navegador. ${friendly(e)}` });
  }
}

let authSub: { unsubscribe(): void } | null = null;
export function startCloud(cfg: CloudConfig) {
  sb = supabase(cfg);
  repo = cloudRepo(sb);
  set({ status: 'loading', mode: 'cloud', cloud: cfg, incoming: null, error: '' });
  authSub?.unsubscribe();
  const { data } = sb.auth.onAuthStateChange((event, session) => {
    // Supabase pide no llamar a su cliente dentro de este aviso
    setTimeout(() => {
      if (event === 'PASSWORD_RECOVERY') return set({ status: 'recovery' });
      if (!session) return set({ status: 'auth', user: null, data: emptyData() });
      if (get().status === 'recovery') return;
      if (get().user?.id !== session.user.id || get().status === 'auth') void enter(session.user);
    }, 0);
  });
  authSub = data.subscription;
}

async function enter(u: User) {
  set({ status: 'loading', user: { id: u.id, email: u.email ?? '' } });
  await reload(true);
}

export async function reload(hard = false) {
  if (!repo) return;
  if (hard) set({ status: 'loading', error: '' });
  const v = version;
  try {
    const data = await repo.load();
    // Si hubo cambios mientras se leía, esta copia ya es vieja
    if (v !== version && !hard) return;
    loadedAt = Date.now();
    set({ data, status: 'ready', error: '' });
  } catch (e) {
    if (e instanceof SchemaMissing) set({ status: 'schema' });
    else if (hard) set({ status: 'error', error: friendly(e) });
    else throw e;
  }
}

/** Al volver a la app trae lo que se haya hecho en el otro dispositivo */
export function refreshIfStale() {
  const s = get();
  if (s.status !== 'ready' || s.saving > 0 || Date.now() - loadedAt < 10_000) return;
  if (s.mode === 'local' || document.visibilityState === 'visible') void reload().catch(() => {});
}

// ───────────────────────── Guardado ─────────────────────────

/** Quita el aviso del último cambio, para que en celular no tape la ventana que se acaba de abrir */
export function dismissLast() {
  if (lastToast !== null) toast.dismiss(lastToast);
  lastToast = null;
}

export const ctx = (): Ctx => ({ userId: get().user?.id ?? '', now: new Date() });

export interface RunOptions { msg?: string; undo?: boolean; action?: { label: string; onClick: () => void } }

/** Cambia la pantalla al instante y guarda detrás. Si el guardado falla, la pantalla vuelve a lo que hay en la base. */
export function run(ops: Op[], opt: RunOptions = {}): Promise<boolean> {
  if (!ops.length || !repo) return Promise.resolve(true);
  const r = repo;
  const { data, inverse } = applyOps(get().data, ops);
  version++;
  set((s) => ({ data, saving: s.saving + 1 }));
  const undo = () => void run(inverse, { msg: 'Cambio deshecho' });
  // Solo el último cambio se puede deshacer: revertir uno anterior podría pisar lo nuevo
  dismissLast();
  const mine = version;
  const job = queue.then(() => r.apply(ops)).then(
    () => {
      // El aviso sale cuando ya quedó guardado, no antes
      if (opt.msg) {
        const last = mine === version;
        const id = toast.success(opt.msg, {
          action: opt.action ?? (opt.undo && last ? { label: 'Deshacer', onClick: undo } : undefined),
          cancel: opt.action && opt.undo && last ? { label: 'Deshacer', onClick: undo } : undefined,
        });
        if (last) lastToast = id;
      }
      return true;
    },
    async (e) => {
      try {
        await reload();
      } catch {
        set((s) => ({ data: applyOps(s.data, inverse).data }));
      }
      toast.error('No se guardó el cambio', { description: friendly(e), duration: 8000 });
      return false;
    },
  );
  queue = job;
  return job.finally(() => set((s) => ({ saving: s.saving - 1 })));
}

/** Para cargas grandes: en partes, cada una completa */
export async function runChunked(groups: Op[][], size = 100, onProgress?: (done: number) => void) {
  for (let i = 0; i < groups.length; i += size) {
    if (!(await run(groups.slice(i, i + size).flat()))) return i;
    onProgress?.(Math.min(groups.length, i + size));
  }
  return groups.length;
}

// ───────────────────────── Perfil ─────────────────────────

export const settingsOf = (d: Data): Settings => ({ ...DEFAULT_SETTINGS, ...d.profiles[0]?.settings });
export function saveProfile(patch: { full_name?: string; settings?: Partial<Settings> }, msg?: string) {
  const p = get().data.profiles[0];
  if (!p) return;
  const next: Partial<Profile> = {};
  if (patch.full_name !== undefined) next.full_name = patch.full_name;
  if (patch.settings) next.settings = { ...p.settings, ...patch.settings };
  return run([{ op: 'update', table: 'profiles', id: p.id, patch: next }], { msg });
}

// ───────────────────────── Sesión ─────────────────────────

const must = () => {
  if (!sb) throw new Error('No hay conexión con la nube');
  return sb;
};
const here = () => `${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/`;

export async function signIn(email: string, password: string) {
  const { error } = await must().auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendly(error));
}
/** Devuelve true si ya quedó dentro; false si falta confirmar el correo */
export async function signUp(email: string, password: string, full_name: string) {
  const { data, error } = await must().auth.signUp({ email, password, options: { data: { full_name }, emailRedirectTo: here() } });
  if (error) throw new Error(friendly(error));
  // Con confirmación activa, Supabase responde así cuando el correo ya existe
  if (data.user && data.user.identities?.length === 0) throw new Error('Ese correo ya tiene cuenta. Inicia sesión.');
  return !!data.session;
}
export async function sendReset(email: string) {
  const { error } = await must().auth.resetPasswordForEmail(email, { redirectTo: here() });
  if (error) throw new Error(friendly(error));
}
export async function setPassword(password: string) {
  const { data, error } = await must().auth.updateUser({ password });
  if (error) throw new Error(friendly(error));
  set({ status: 'loading' });
  await enter(data.user);
}
export async function signOut() {
  await queue;
  await must().auth.signOut({ scope: 'local' });
}

export async function connectCloud(cfg: CloudConfig) {
  const clean = { url: cfg.url.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, ''), key: cfg.key.trim() };
  const problem = checkConfig(clean);
  if (problem) throw new Error(problem);
  const res = await fetch(`${clean.url}/auth/v1/settings`, { headers: { apikey: clean.key } }).catch(() => null);
  if (!res) throw new Error('No se encontró ese proyecto. Revisa la dirección.');
  if (!res.ok) throw new Error('El proyecto respondió, pero no aceptó la clave. Cópiala completa.');
  saveConfig(clean);
  set({ data: emptyData(), user: null });
  startCloud(clean);
}
export function disconnectCloud() {
  authSub?.unsubscribe();
  authSub = null;
  saveConfig(null);
  sb = null;
  repo = null;
  set({ status: 'welcome', mode: null, cloud: null, user: null, data: emptyData() });
}

// ───────────────── Respaldos y paso a la nube ─────────────────

/** Convierte una copia de datos en operaciones agrupadas por prospecto, sin repetir lo que ya existe */
export function mergeOps(source: Data, current: Data, userId: string): Op[][] {
  const have = Object.fromEntries(TABLES.map((t) => [t, new Set((current[t] as { id: string }[]).map((r) => r.id))]));
  const known = new Set([...source.prospects, ...current.prospects].map((p) => p.id));
  const groups = new Map<string, Op[]>();
  for (const t of ['prospects', 'events', 'tasks', 'activities', 'pipeline_history'] as const) {
    for (const row of source[t] ?? []) {
      if (have[t].has(row.id)) continue;
      const pid = t === 'prospects' ? row.id : (row as { prospect_id: string | null }).prospect_id;
      if (pid && !known.has(pid)) continue;
      const key = pid ?? row.id;
      const g = groups.get(key) ?? [];
      g.push({ op: 'insert', table: t, row: { ...row, user_id: userId } } as Op);
      groups.set(key, g);
    }
  }
  return [...groups.values()];
}

export async function localLeftovers(): Promise<Data | null> {
  if (get().mode !== 'cloud') return null;
  const d = await localRepo().load().catch(() => null);
  return d && (d.prospects.length || d.tasks.length || d.events.length) ? d : null;
}
export async function uploadLocal(d: Data) {
  const s = get();
  const groups = mergeOps(d, s.data, s.user!.id);
  const done = await runChunked(groups, 50);
  if (done < groups.length) return false;
  await clearLocal();
  localStorage.removeItem(MODE);
  return true;
}
export const discardLocal = () => clearLocal();
