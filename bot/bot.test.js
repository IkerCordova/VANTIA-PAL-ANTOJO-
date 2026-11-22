import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { firmaValida, mensajesDe } from './whatsapp.js';
import { sistemaPrompt } from './negocio.js';

test('firma de Meta válida e inválida', () => {
  process.env.WA_APP_SECRET = 'secreto';
  const cuerpo = Buffer.from('{"a":1}');
  const f = 'sha256=' + crypto.createHmac('sha256', 'secreto').update(cuerpo).digest('hex');
  assert.equal(firmaValida(cuerpo, f), true);
  assert.equal(firmaValida(cuerpo, 'sha256=00'), false);
  assert.equal(firmaValida(cuerpo, undefined), false);
});

test('extrae mensajes del payload', () => {
  const p = { entry: [{ changes: [{ value: { contacts: [{ wa_id: '52311', profile: { name: 'Ana' } }], messages: [{ id: 'm1', from: '52311', type: 'text', text: { body: 'hola' } }] } }] }] };
  assert.deepEqual(mensajesDe(p), [{ id: 'm1', de: '52311', nombre: 'Ana', tipo: 'text', texto: 'hola' }]);
});

test('el prompt incluye menú y marca horarios por confirmar', () => {
  const s = sistemaPrompt();
  assert.match(s, /Tosti-Aguachile.*\$99/);
  assert.match(s, /Gobernadores.*POR CONFIRMAR/);
});
