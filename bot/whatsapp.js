import crypto from 'node:crypto';

const GRAPH = 'https://graph.facebook.com/v21.0';

export async function enviarTexto(para, texto) {
  const r = await fetch(`${GRAPH}/${process.env.WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.WA_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to: para, type: 'text', text: { body: texto, preview_url: false } }),
  });
  if (!r.ok) console.error('WhatsApp envío falló', r.status, await r.text());
}

export async function marcarLeido(id) {
  await fetch(`${GRAPH}/${process.env.WA_PHONE_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.WA_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', status: 'read', message_id: id }),
  }).catch(() => {});
}

export function firmaValida(cuerpoCrudo, cabecera) {
  const secreto = process.env.WA_APP_SECRET;
  if (!secreto) return false;
  const esperada = 'sha256=' + crypto.createHmac('sha256', secreto).update(cuerpoCrudo).digest('hex');
  const a = Buffer.from(esperada), b = Buffer.from(cabecera || '');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Extrae mensajes entrantes del payload de Meta. */
export function mensajesDe(payload) {
  const salida = [];
  for (const e of payload.entry || [])
    for (const c of e.changes || [])
      for (const m of c.value?.messages || []) {
        const nombre = c.value.contacts?.find(x => x.wa_id === m.from)?.profile?.name;
        salida.push({ id: m.id, de: m.from, nombre, tipo: m.type, texto: m.text?.body ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? m.button?.text });
      }
  return salida;
}
