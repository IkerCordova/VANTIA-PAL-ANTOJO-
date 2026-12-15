'use server';

import { redirect } from 'next/navigation';
import { SITE_URL } from '@/lib/env';
import type { FormState } from '@/lib/server/admin';
import { rateLimit } from '@/lib/server/guard';
import { sessionClient } from '@/lib/supabase/server';

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const next = String(fd.get('siguiente') ?? '');
  if (!email || !password) return { ok: false, message: 'Escribe tu correo y contraseña.' };
  if (!(await rateLimit('login', 10, 900))) return { ok: false, message: 'Demasiados intentos. Espera 15 minutos.' };
  const db = await sessionClient();
  if (!db) return { ok: false, message: 'El panel no está conectado.' };
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: 'Correo o contraseña incorrectos.' };
  redirect(next.startsWith('/admin') ? next : '/admin');
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  if (!email) return { ok: false, message: 'Escribe tu correo.' };
  if (!(await rateLimit('reset', 5, 3600))) return { ok: false, message: 'Demasiados intentos. Intenta más tarde.' };
  const db = await sessionClient();
  if (!db) return { ok: false, message: 'El panel no está conectado.' };
  await db.auth.resetPasswordForEmail(email, { redirectTo: `${SITE_URL}/admin/acceso` });
  // Misma respuesta exista o no la cuenta, para no revelar correos del equipo.
  return { ok: true, message: 'Si el correo pertenece al equipo, recibirás un enlace para definir tu contraseña.' };
}

export async function signOut() {
  const db = await sessionClient();
  await db?.auth.signOut();
  redirect('/admin/entrar');
}
