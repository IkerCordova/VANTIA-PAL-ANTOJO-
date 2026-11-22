import http from 'node:http';
import { responder } from './cerebro.js';
import { enviarTexto, marcarLeido, firmaValida, mensajesDe } from './whatsapp.js';

const PUERTO = process.env.PORT || 3000;
const HORAS = h => h * 3600_000;
const MAX_MENSAJES = 24;           // contexto por cliente
const TTL_CONVERSACION = HORAS(12);
const TTL_HUMANO = HORAS(2);       // tiempo que el bot calla tras pasar a una persona
const LIMITE_POR_MIN = 8;          // anti-abuso por cliente

const conversaciones = new Map();  // tel -> { historial, ultimo }
const humano = new Map();          // tel -> expira
const vistos = new Set();          // ids ya procesados (Meta reintenta)
const ritmo = new Map();           // tel -> [timestamps]

const avisarDueno = txt => process.env.DUENO_TEL ? enviarTexto(process.env.DUENO_TEL, txt) : console.log('[AVISO]', txt);

function accionesPara(tel, nombrePerfil) {
  const quien = `${nombrePerfil || 'Cliente'} (+${tel})`;
  return {
    async registrar_pedido(p) {
      const lineas = p.articulos.map(a => `• ${a.cantidad} × ${a.producto}`).join('\n');
      await avisarDueno(`🛒 *NUEVO PEDIDO* · ${p.sucursal}\nA nombre de: ${p.cliente}\n${lineas}\n${p.total ? 'Total: $' + p.total + '\n' : ''}${p.notas ? 'Notas: ' + p.notas + '\n' : ''}WhatsApp: ${quien}`);
      return 'Pedido registrado y equipo avisado.';
    },
    async solicitar_evento(e) {
      await avisarDueno(`🎉 *COTIZACIÓN DE EVENTO*\n${e.cliente} · ${e.tipo_evento}\nFecha: ${e.fecha} · ${e.personas} personas\n${e.productos ? 'Productos: ' + e.productos + '\n' : ''}${e.notas ? 'Notas: ' + e.notas + '\n' : ''}WhatsApp: ${quien}`);
      return 'Solicitud enviada al equipo.';
    },
    async pasar_a_humano({ motivo }) {
      humano.set(tel, Date.now() + TTL_HUMANO);
      await avisarDueno(`🙋 *CLIENTE POR ATENDER*\n${quien}\nMotivo: ${motivo}`);
      return 'Equipo avisado. Dile al cliente que en breve lo atiende una persona.';
    },
  };
}

function limitado(tel) {
  const ahora = Date.now();
  const ts = (ritmo.get(tel) || []).filter(t => ahora - t < 60_000);
  ts.push(ahora); ritmo.set(tel, ts);
  return ts.length > LIMITE_POR_MIN;
}

async function atender(m) {
  if (vistos.has(m.id)) return;
  vistos.add(m.id); if (vistos.size > 5000) vistos.delete(vistos.values().next().value);

  if (humano.get(m.de) > Date.now()) return;      // lo atiende una persona
  if (limitado(m.de)) return;
  marcarLeido(m.id);

  if (m.tipo !== 'text' && !m.texto) {
    return enviarTexto(m.de, 'Por aquí solo puedo leer mensajes de texto 😅 Cuéntame qué se te antoja y te ayudo.');
  }

  let c = conversaciones.get(m.de);
  if (!c || Date.now() - c.ultimo > TTL_CONVERSACION) c = { historial: [], ultimo: 0 };
  c.ultimo = Date.now(); conversaciones.set(m.de, c);

  try {
    const respuesta = await responder(c.historial, m.texto, accionesPara(m.de, m.nombre));
    if (c.historial.length > MAX_MENSAJES) {
      // recorta pero siempre empieza en un mensaje de usuario de texto (evita huérfanos de tool_use)
      let i = c.historial.length - MAX_MENSAJES;
      while (i < c.historial.length && !(c.historial[i].role === 'user' && typeof c.historial[i].content === 'string')) i++;
      c.historial.splice(0, i);
    }
    await enviarTexto(m.de, respuesta);
  } catch (e) {
    console.error('Error atendiendo', m.de, e.message);
    await enviarTexto(m.de, 'Tuve un detalle técnico 🙈 Ya aviso al equipo para que te atiendan.');
    avisarDueno(`⚠️ El bot falló con +${m.de}: ${e.message}`);
  }
}

const leer = req => new Promise((ok, mal) => {
  const partes = []; let n = 0;
  req.on('data', d => { n += d.length; if (n > 1e6) { mal(new Error('grande')); req.destroy(); } else partes.push(d); });
  req.on('end', () => ok(Buffer.concat(partes)));
  req.on('error', mal);
});

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/') { res.end('Pal Antojo bot OK'); return; }
  if (url.pathname !== '/webhook') { res.statusCode = 404; res.end(); return; }

  if (req.method === 'GET') {  // verificación de Meta
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && url.searchParams.get('hub.verify_token') === process.env.WA_VERIFY_TOKEN;
    res.statusCode = ok ? 200 : 403; res.end(ok ? url.searchParams.get('hub.challenge') : ''); return;
  }
  if (req.method === 'POST') {
    let crudo;
    try { crudo = await leer(req); } catch { res.statusCode = 413; res.end(); return; }
    if (!firmaValida(crudo, req.headers['x-hub-signature-256'])) { res.statusCode = 401; res.end(); return; }
    res.statusCode = 200; res.end('ok');   // responder rápido; procesar después
    try { for (const m of mensajesDe(JSON.parse(crudo))) atender(m); } catch (e) { console.error(e); }
    return;
  }
  res.statusCode = 405; res.end();
}).listen(PUERTO, () => console.log(`Bot Pal Antojo escuchando en :${PUERTO}`));

setInterval(() => {  // limpieza de memoria
  const ahora = Date.now();
  for (const [t, c] of conversaciones) if (ahora - c.ultimo > TTL_CONVERSACION) conversaciones.delete(t);
  for (const [t, x] of humano) if (x < ahora) humano.delete(t);
}, HORAS(1)).unref();
