import 'server-only';
import { SITE_URL } from '../env';

/**
 * Correo transaccional con Resend (API HTTP, sin SDK).
 * Sin RESEND_API_KEY no se envía nada y la función lo informa: la solicitud
 * sigue guardada en el panel, que es la fuente de verdad.
 */
export async function sendEmail(msg: { to: string | string[]; subject: string; html: string; text: string; replyTo?: string; attachments?: { filename: string; content: string }[] }) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { sent: false as const, reason: 'not_configured' };
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        to: Array.isArray(msg.to) ? msg.to : [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        ...(msg.attachments ? { attachments: msg.attachments } : {}),
      }),
    });
    if (!res.ok) return { sent: false as const, reason: `resend_${res.status}` };
    return { sent: true as const };
  } catch {
    return { sent: false as const, reason: 'network' };
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Plantilla monocroma, legible en cualquier cliente de correo. */
export function emailLayout({ brand, preheader, title, intro, rows = [], cta, footer }: { brand: string; preheader: string; title: string; intro: string; rows?: [string, string][]; cta?: { label: string; href: string }; footer?: string }) {
  const table = rows.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #2a2a2a;margin:28px 0">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:12px 0;border-bottom:1px solid #2a2a2a;font:11px/1.4 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:#858585;width:40%">${esc(k)}</td><td style="padding:12px 0;border-bottom:1px solid #2a2a2a;font:15px/1.5 Helvetica,Arial,sans-serif;color:#F3F0EA">${esc(v)}</td></tr>`,
        )
        .join('')}</table>`
    : '';
  const button = cta
    ? `<a href="${esc(cta.href)}" style="display:inline-block;background:#F3F0EA;color:#090909;padding:16px 26px;font:12px/1 ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;text-decoration:none;border-radius:2px">${esc(cta.label)}</a>`
    : '';
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#090909"><span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#090909"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="font:italic 28px/1 Georgia,'Times New Roman',serif;color:#F3F0EA;padding-bottom:36px">${esc(brand)}</td></tr>
<tr><td style="font:38px/1.05 Georgia,'Times New Roman',serif;color:#F3F0EA;padding-bottom:18px">${esc(title)}</td></tr>
<tr><td style="font:16px/1.6 Helvetica,Arial,sans-serif;color:#c9c6c0">${esc(intro)}</td></tr>
<tr><td>${table}</td></tr>
<tr><td style="padding:8px 0 32px">${button}</td></tr>
<tr><td style="font:12px/1.6 Helvetica,Arial,sans-serif;color:#858585;border-top:1px solid #2a2a2a;padding-top:20px">${esc(footer ?? `${brand} · ${SITE_URL.replace(/^https?:\/\//, '')}`)}</td></tr>
</table></td></tr></table></body></html>`;
  const text = [title, '', intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', cta ? `${cta.label}: ${cta.href}` : '', '', footer ?? brand].join('\n');
  return { html, text };
}
