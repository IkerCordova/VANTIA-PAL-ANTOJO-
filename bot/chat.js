// Prueba el bot en la terminal, sin WhatsApp:  ANTHROPIC_API_KEY=... node chat.js
import readline from 'node:readline/promises';
import { responder } from './cerebro.js';

const mostrar = nombre => async datos => { console.log(`   [${nombre}]`, JSON.stringify(datos)); return 'Hecho.'; };
const acciones = { registrar_pedido: mostrar('PEDIDO'), solicitar_evento: mostrar('EVENTO'), pasar_a_humano: mostrar('HUMANO') };
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const historial = [];
console.log('Chat de prueba (Ctrl+C para salir)\n');
for (;;) {
  const t = await rl.question('Tú: ');
  if (!t.trim()) continue;
  console.log('Bot:', await responder(historial, t, acciones), '\n');
}
