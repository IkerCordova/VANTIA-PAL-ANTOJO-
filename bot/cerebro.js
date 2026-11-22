import { sistemaPrompt } from './negocio.js';

const MODELO = () => process.env.MODELO || 'claude-haiku-5-5';

const HERRAMIENTAS = [
  {
    name: 'registrar_pedido',
    description: 'Registra un pedido ya confirmado por el cliente y avisa al equipo. Úsala solo tras confirmación explícita.',
    input_schema: {
      type: 'object',
      properties: {
        cliente: { type: 'string', description: 'Nombre del cliente' },
        sucursal: { type: 'string', enum: ['Roma', 'Gobernadores', 'La Cantera'] },
        articulos: { type: 'array', items: { type: 'object', properties: { producto: { type: 'string' }, cantidad: { type: 'integer' } }, required: ['producto', 'cantidad'] } },
        total: { type: 'number', description: 'Total en pesos, si todos los precios son conocidos' },
        notas: { type: 'string' },
      },
      required: ['cliente', 'sucursal', 'articulos'],
    },
  },
  {
    name: 'solicitar_evento',
    description: 'Envía al equipo una solicitud de cotización de evento con los datos del cliente.',
    input_schema: {
      type: 'object',
      properties: {
        cliente: { type: 'string' },
        tipo_evento: { type: 'string' },
        fecha: { type: 'string' },
        personas: { type: 'integer' },
        productos: { type: 'string' },
        notas: { type: 'string' },
      },
      required: ['cliente', 'tipo_evento', 'fecha', 'personas'],
    },
  },
  {
    name: 'pasar_a_humano',
    description: 'Avisa al equipo para que una persona continúe la conversación. El bot deja de responder a este cliente un rato.',
    input_schema: {
      type: 'object',
      properties: { motivo: { type: 'string', description: 'Por qué se necesita a una persona, en una línea' } },
      required: ['motivo'],
    },
  },
];

async function llamar(messages) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODELO(), max_tokens: 600, system: sistemaPrompt(), tools: HERRAMIENTAS, messages }),
  });
  if (!r.ok) throw new Error(`Anthropic ${r.status}: ${await r.text()}`);
  return r.json();
}

/**
 * Procesa un turno. `historial` es el arreglo de mensajes del cliente (se modifica).
 * `acciones` = { registrar_pedido, solicitar_evento, pasar_a_humano } funciones async(input) -> string.
 * Devuelve el texto a enviar al cliente.
 */
export async function responder(historial, textoCliente, acciones) {
  historial.push({ role: 'user', content: textoCliente });
  let texto = '';
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    const res = await llamar(historial);
    historial.push({ role: 'assistant', content: res.content });
    texto = res.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    const usos = res.content.filter(b => b.type === 'tool_use');
    if (!usos.length) break;
    const resultados = [];
    for (const u of usos) {
      let out;
      try { out = await acciones[u.name](u.input); }
      catch (e) { out = 'Error: ' + e.message; }
      resultados.push({ type: 'tool_result', tool_use_id: u.id, content: String(out) });
    }
    historial.push({ role: 'user', content: resultados });
  }
  return texto || 'Dame un momento, ya te atiende alguien del equipo 🙌';
}
