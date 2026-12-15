'use server';

import { getContent } from '@/lib/data/content';
import { emailLayout, sendEmail } from '@/lib/server/email';
import { type ActionResult, NOT_CONFIGURED, looksLikeBot, rateLimit, verifyHuman } from '@/lib/server/guard';
import { studioNotifyEmail } from '@/lib/server/studio';
import { adminClient } from '@/lib/supabase/admin';
import { contactSchema, fieldErrors } from '@/lib/validation';

export async function sendContact(input: unknown, meta: { trap?: string; startedAt?: number; turnstile?: string }): Promise<ActionResult<object>> {
  if (looksLikeBot(meta.trap, meta.startedAt)) return { ok: true };
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false, code: 'validation', message: 'Revisa los campos marcados.', fields: fieldErrors(parsed.error) };
  if (!(await rateLimit('contact', 5, 3600))) return { ok: false, code: 'rate_limited', message: 'Recibimos varios mensajes desde tu conexión. Intenta de nuevo en una hora o escríbenos por WhatsApp.' };
  if (!(await verifyHuman(meta.turnstile))) return { ok: false, code: 'spam', message: 'No pudimos verificar que eres una persona. Recarga la página e intenta de nuevo.' };

  const db = adminClient();
  if (!db) return NOT_CONFIGURED;
  const d = parsed.data;
  const { error } = await db.from('contact_messages').insert({ name: d.name, email: d.email, phone: d.phone || null, message: d.message });
  if (error) return { ok: false, code: 'server', message: 'No pudimos guardar tu mensaje. Intenta de nuevo en unos minutos.' };

  const to = await studioNotifyEmail();
  if (to) {
    const { settings } = await getContent();
    const mail = emailLayout({
      brand: settings.brand_name,
      preheader: `Mensaje de ${d.name}`,
      title: 'Nuevo mensaje del sitio',
      intro: d.message,
      rows: [['Nombre', d.name], ['Correo', d.email], ['Teléfono', d.phone || '—']],
    });
    await sendEmail({ to, subject: `Mensaje de ${d.name}`, replyTo: d.email, ...mail });
  }
  return { ok: true };
}
