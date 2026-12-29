import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { buildImport, decode, parseCsv, toCsv } from '@/lib/csv';
import * as d from '@/lib/domain';
import { duplicateIndex } from '@/lib/duplicates';
import { fmtPct, intlPhone, ratio, socialHref, waHref, webHref } from '@/lib/format';
import { callQueue, messageQueue, suggestions, waitingReply } from '@/lib/insights';
import { analytics, buckets, dashboardMetrics, resolveRange } from '@/lib/metrics';
import { applyOps } from '@/lib/ops';
import { checkConfig } from '@/lib/repo/cloud';
import { localRepo } from '@/lib/repo/local';
import { DEFAULT_SETTINGS } from '@/lib/catalog';
import { mergeOps } from '@/lib/store';
import { emptyData, type Data, type Op, type Prospect } from '@/lib/types';
import { groupToday, pendingWork } from '@/lib/work';

const NOW = new Date('2026-12-29T10:00:00-07:00');
const at = (days: number, h = 10) => { const x = new Date(NOW); x.setDate(x.getDate() + days); x.setHours(h, 0, 0, 0); return x; };
const c = (now = NOW): d.Ctx => ({ userId: 'u', now });

/** Base de datos en memoria: aplica operaciones y deja consultar */
class Box {
  data: Data = emptyData();
  run(ops: Op[]) { const r = applyOps(this.data, ops); this.data = r.data; return r.inverse; }
  add(name: string, x: Partial<Prospect> = {}, now = NOW) { const r = d.createProspect(c(now), { name, ...x }); this.run(r.ops); return r.prospect.id; }
  get(id: string) { return this.data.prospects.find((p) => p.id === id)!; }
  types(id: string) { return this.data.activities.filter((a) => a.prospect_id === id).map((a) => a.type); }
}

describe('contactos', () => {
  it('distingue contacto realizado, exitoso, respuesta y oportunidad', () => {
    const b = new Box();
    const ids = ['A', 'B', 'C', 'D', 'E', 'F'].map((n) => b.add(n, { phone: '3111234567' }));
    b.run(d.logActivity(c(), b.get(ids[0]), { type: 'llamada', outcome: 'no_contesto' }));
    b.run(d.logActivity(c(), b.get(ids[1]), { type: 'llamada', outcome: 'contesto' }));
    b.run(d.logActivity(c(), b.get(ids[2]), { type: 'llamada', outcome: 'interesado' }));
    b.run(d.logActivity(c(), b.get(ids[3]), { type: 'llamada', outcome: 'numero_incorrecto' }));
    b.run(d.logActivity(c(), b.get(ids[4]), { type: 'whatsapp' }));
    b.run(d.logActivity(c(), b.get(ids[4]), { type: 'respuesta', outcome: null }));
    // F: se inició la llamada pero no se dijo cómo salió
    b.run(d.logActivity(c(), b.get(ids[5]), { type: 'llamada', outcome: null }));
    const a = b.data.activities;
    expect(a.filter(d.isContact)).toHaveLength(4);
    expect(a.filter(d.isSuccess)).toHaveLength(2);
    expect(a.filter(d.isReply)).toHaveLength(1);
    expect(a.filter(d.isInterest)).toHaveLength(1);
    expect(b.get(ids[5]).last_contact_at).toBeNull();
    expect(b.data.prospects.filter((p) => p.stage === 'ganado')).toHaveLength(0);
    expect(b.get(ids[3]).phone_invalid).toBe(true);
    expect(b.get(ids[3]).first_contact_at).toBeNull();
  });

  it('registra, mueve de etapa, agenda y completa lo pendiente en un solo guardado reversible', () => {
    const b = new Box();
    const id = b.add('Café', { phone: '3111234567' });
    b.run(d.createEvent(c(), { type: 'llamada', prospect_id: id, due_date: '2026-12-29' }));
    const before = structuredClone(b.data);
    const inverse = b.run(d.logActivity(c(), b.get(id), {
      type: 'llamada', outcome: 'no_contesto', stageTo: 'no_contesto', completeEventIds: [b.data.events[0].id],
      followUp: { type: 'llamada', date: '2026-12-31', time: '11:00' },
    }));
    expect(b.get(id).stage).toBe('no_contesto');
    expect(b.data.events.map((e) => e.status)).toEqual(['completado', 'programado']);
    expect(b.types(id)).toEqual(['creado', 'programado', 'llamada', 'etapa', 'programado']);
    expect(b.data.activities.at(-1)!.detail).toBe('Llamada: 31 de diciembre, 11:00\u00a0a.\u00a0m.');
    expect(d.describe(b.data.activities.at(-1)!)).toBe('Llamada programada');
    expect([...b.data.activities].sort(d.byRecent)[0].type).toBe('programado');
    b.run(inverse);
    const strip = (x: Data) => ({ ...x, prospects: x.prospects.map((p) => ({ ...p, updated_at: '' })), events: x.events.map((p) => ({ ...p, updated_at: '' })) });
    expect(strip(b.data)).toEqual(strip(before));
  });

  it('propone etapas hacia adelante, nunca hacia atrás', () => {
    expect(d.suggestStage({ stage: 'por_prospectar' }, 'llamada', 'contesto')).toBe('contactado');
    expect(d.suggestStage({ stage: 'negociacion' }, 'llamada', 'contesto')).toBeNull();
    expect(d.suggestStage({ stage: 'negociacion' }, 'llamada', 'no_contesto')).toBeNull();
    expect(d.suggestStage({ stage: 'no_contesto' }, 'llamada', 'interesado')).toBe('seguimiento');
    expect(d.suggestStage({ stage: 'visita' }, 'propuesta', null)).toBe('propuesta');
    expect(d.suggestStage({ stage: 'ganado' }, 'visita', null)).toBeNull();
    expect(d.suggestStage({ stage: 'visita' }, 'llamada', 'rechazo')).toBe('no_interesado');
  });

  it('al borrar el último contacto recalcula las fechas', () => {
    const b = new Box();
    const id = b.add('X');
    b.run(d.logActivity(c(at(-3)), b.get(id), { type: 'whatsapp' }));
    b.run(d.logActivity(c(at(-1)), b.get(id), { type: 'llamada', outcome: 'contesto' }));
    b.run(d.deleteActivity(b.data, b.data.activities.at(-1)!));
    expect(b.get(id).last_contact_result).toBe('whatsapp');
    expect(b.get(id).last_contact_at).toBe(at(-3).toISOString());
    b.run(d.deleteActivity(b.data, b.data.activities.at(-1)!));
    expect(b.get(id)).toMatchObject({ first_contact_at: null, last_contact_at: null, first_contact_channel: null });
  });
});

describe('etapas', () => {
  it('ganar y des-ganar mantiene ingresos, probabilidad e historial', () => {
    const b = new Box();
    const id = b.add('X', { value: 5000 });
    b.run(d.changeStage(c(), b.get(id), 'ganado'));
    expect(b.get(id)).toMatchObject({ won_value: 5000, probability: 100 });
    expect(b.data.pipeline_history.map((h) => [h.from_stage, h.to_stage])).toEqual([[null, 'por_prospectar'], ['por_prospectar', 'ganado']]);
    b.run(d.changeStage(c(), b.get(id), 'negociacion'));
    expect(b.get(id)).toMatchObject({ won_at: null, won_value: null, probability: 80 });
  });
  it('respeta la probabilidad escrita a mano', () => {
    const b = new Box();
    const id = b.add('X', { probability: 33 });
    b.run(d.changeStage(c(), b.get(id), 'visita'));
    expect(b.get(id).probability).toBe(33);
    b.run(d.updateProspect(c(), b.get(id), { stage: 'propuesta', probability: 71 }));
    expect(b.get(id)).toMatchObject({ stage: 'propuesta', probability: 71 });
  });
  it('eliminar un prospecto se lleva lo suyo y deshacer lo regresa', () => {
    const b = new Box();
    const id = b.add('X');
    b.add('Otro');
    b.run(d.createTask(c(), { title: 'T', prospect_id: id }));
    b.run(d.createEvent(c(), { type: 'visita', prospect_id: id, due_date: '2026-12-30' }));
    const undo = b.run(d.deleteProspect(b.data, id));
    expect([b.data.prospects.length, b.data.tasks.length, b.data.events.length, b.data.activities.length]).toEqual([1, 0, 0, 1]);
    expect((undo[0] as { table: string }).table).toBe('prospects');
    b.run(undo);
    expect(b.data.activities.filter((a) => a.prospect_id === id)).toHaveLength(2);
  });
});

describe('pendientes y sugerencias', () => {
  it('agrupa urgentes, vencidas, hoy y próximas sin repetir', () => {
    const b = new Box();
    const id = b.add('X');
    const ev = (due_date: string, due_time: string | null, priority: 'media' | 'urgente' = 'media') => b.run(d.createEvent(c(), { type: 'seguimiento', prospect_id: id, due_date, due_time, priority }));
    ev('2026-12-28', null); ev('2026-12-29', '09:00'); ev('2026-12-29', '18:00'); ev('2026-12-29', null); ev('2026-12-28', null, 'urgente'); ev('2027-01-02', null, 'urgente');
    b.run(d.createTask(c(), { title: 'Sin fecha' }));
    const g = groupToday(pendingWork(b.data, NOW), NOW);
    expect([g.urgent.length, g.overdue.length, g.today.length, g.next.length]).toEqual([1, 2, 2, 1]);
  });
  it('detecta inactividad, falta de próxima acción, propuesta sin seguimiento y etapa atorada', () => {
    const b = new Box();
    const old = at(-20);
    const stale = b.add('Viejo', { stage: 'contactado' }, old);
    const fresh = b.add('Nuevo', { stage: 'contactado' });
    const prop = b.add('Prop', { stage: 'propuesta' });
    const retry = b.add('NC', { stage: 'no_contesto' });
    const stuck = b.add('Atorado', { stage: 'negociacion' }, old);
    b.run(d.createEvent(c(), { type: 'cierre', prospect_id: stuck, due_date: '2027-01-05' }));
    b.add('Ganado', { stage: 'ganado' }, old);
    b.add('Frío', {}, old);
    const get = (s = DEFAULT_SETTINGS) => Object.fromEntries(suggestions(b.data, pendingWork(b.data, NOW), s, NOW).map((x) => [x.prospect.id, x.kind]));
    expect(get()).toEqual({ [stale]: 'stale', [fresh]: 'no_next', [prop]: 'proposal', [retry]: 'retry', [stuck]: 'stuck' });
    expect(get({ ...DEFAULT_SETTINGS, snoozed: { [stale]: '2027-01-01', [fresh]: '2026-12-29' } })).not.toHaveProperty(stale);
    expect(get({ ...DEFAULT_SETTINGS, snoozed: { [fresh]: '2026-12-29' } })).toHaveProperty(fresh);
  });
  it('arma las listas de llamadas y mensajes', () => {
    const b = new Box();
    const a = b.add('A', { phone: '3111111111' });
    b.add('Sin teléfono');
    const w = b.add('W', { whatsapp: '3112222222', priority: 'alta' });
    const names = (f: typeof callQueue) => f(b.data, pendingWork(b.data, NOW), NOW).map((x) => x.prospect.name);
    expect(names(callQueue)).toEqual(['A']);
    expect(names(messageQueue)).toEqual(['W', 'A']);
    // Llamado hoy: sale de ambas listas. Con llamada para hoy vuelve aunque ya no esté en frío.
    b.run(d.logActivity(c(), b.get(a), { type: 'llamada', outcome: 'no_contesto' }));
    expect(names(callQueue)).toEqual([]);
    b.run(d.changeStage(c(), b.get(a), 'seguimiento'));
    b.run(d.createEvent(c(), { type: 'llamada', prospect_id: a, due_date: '2026-12-29' }));
    expect(names(callQueue)).toEqual(['A']);
    b.run(d.logActivity(c(), b.get(w), { type: 'whatsapp' }));
    expect(waitingReply(b.data).map((x) => x.prospect.name)).toEqual(['W']);
    b.run(d.logActivity(c(at(0, 11)), b.get(w), { type: 'respuesta' }));
    expect(waitingReply(b.data)).toEqual([]);
  });
});

describe('métricas', () => {
  it('sin datos no divide entre cero', () => {
    const a = analytics(emptyData(), resolveRange('30d', NOW));
    expect(a.conversion).toBeNull();
    expect(a.answerRate).toBeNull();
    expect(a.funnel.every((f) => f.count === 0 && !Number.isNaN(f.rate ?? 0))).toBe(true);
    expect(fmtPct(ratio(1, 0))).toBe('—');
  });
  it('calcula el periodo, el embudo y los ingresos', () => {
    const b = new Box();
    const won = b.add('Ganado', { value: 9000 }, at(-10));
    b.run(d.logActivity(c(at(-9)), b.get(won), { type: 'llamada', outcome: 'interesado' }));
    b.run(d.logActivity(c(at(-8)), b.get(won), { type: 'propuesta', amount: 12000, stageTo: 'propuesta' }));
    b.run(d.changeStage(c(at(-2)), b.get(won), 'ganado'));
    for (const n of ['a', 'b', 'c']) { const id = b.add(n, {}, at(-5)); b.run(d.logActivity(c(at(-5)), b.get(id), { type: 'llamada', outcome: 'no_contesto' })); }
    b.add('Fuera', {}, at(-60));
    // Ganado directo, sin contacto registrado: cuenta en todo el embudo y la tasa no pasa de 100 %
    b.run(d.changeStage(c(at(-1)), b.get(b.add('Directo', { value: 100 }, at(-1))), 'ganado'));
    const a = analytics(b.data, resolveRange('30d', NOW));
    expect(a).toMatchObject({ added: 5, calls: 4, callsAnswered: 1, proposals: 1, won: 2, revenue: 12100 });
    expect(a.funnel.map((f) => f.count)).toEqual([5, 2, 2, 2, 2]);
    expect(a.conversion).toBeCloseTo(0.4);
    for (const k of ['addedBy', 'callsBy', 'revenueBy'] as const) expect(a[k].length).toBe(a.buckets.length);
    expect(a.addedBy.reduce((x, y) => x + y)).toBe(5);
    expect(a.revenueBy.reduce((x, y) => x + y)).toBe(12100);
    const m = dashboardMetrics(b.data, pendingWork(b.data, NOW), NOW);
    expect(m).toMatchObject({ total: 6, won: 2, revenue: 12100, contacts: 4, success: 1, proposals: 1 });
  });
  it('los periodos cubren exactamente lo pedido', () => {
    const r = resolveRange('7d', NOW);
    expect(buckets(r).list).toHaveLength(7);
    const swapped = resolveRange('custom', NOW, { from: '2026-12-10', to: '2026-12-01' });
    expect(buckets(swapped).list).toHaveLength(10);
    for (const id of ['30d', '90d', 'year'] as const) {
      const rr = resolveRange(id, NOW); const l = buckets(rr).list;
      expect(+l[0].start).toBe(+rr.from);
      expect(+l.at(-1)!.end).toBe(+rr.to);
      l.slice(1).forEach((x, i) => expect(+x.start).toBe(+l[i].end));
    }
  });
});

describe('teléfonos, enlaces y duplicados', () => {
  it('normaliza números de México y otros países', () => {
    for (const s of ['311 123 4567', '(311) 123-4567', '+52 311 123 4567', '521 311 123 4567']) expect(intlPhone(s)).toBe('523111234567');
    expect(intlPhone('+1 415 555 2671')).toBe('14155552671');
    expect(waHref('3111234567', 'Hola, ¿qué tal?')).toBe('https://wa.me/523111234567?text=Hola%2C%20%C2%BFqu%C3%A9%20tal%3F');
  });
  it('no deja pasar enlaces peligrosos', () => {
    expect(webHref('javascript:alert(1)')).toBe('');
    expect(webHref('vantia.mx')).toBe('https://vantia.mx/');
    expect(socialHref('@vantia', 'instagram.com')).toBe('https://instagram.com/vantia');
  });
  it('detecta duplicados por teléfono, correo y nombre', () => {
    const p = d.newProspect(c(), { name: 'Café La Esquina', phone: '+52 311 123 4567', email: 'Hola@Cafe.mx' });
    const ix = duplicateIndex([p]);
    expect(ix.find({ name: 'Otro', whatsapp: '3111234567' })?.by).toBe('teléfono');
    expect(ix.find({ name: 'Otro', email: 'hola@cafe.mx ' })?.by).toBe('correo');
    expect(ix.find({ name: 'CAFE  la esquina' })?.by).toBe('nombre');
    expect(ix.find({ name: 'Café Nuevo', phone: '3110000000' })).toBeNull();
    expect(ix.find({ ...p })).toBeNull();
  });
  it('rechaza la clave secreta de Supabase', () => {
    const jwt = (role: string) => `x.${btoa(JSON.stringify({ role }))}.y`;
    expect(checkConfig({ url: 'https://a.supabase.co', key: jwt('anon') })).toBe('');
    expect(checkConfig({ url: 'https://a.supabase.co', key: jwt('service_role') })).toMatch(/secreta/);
    expect(checkConfig({ url: 'https://a.supabase.co', key: 'sb_secret_abc' })).toMatch(/secreta/);
    expect(checkConfig({ url: 'http://a.supabase.co', key: jwt('anon') })).toMatch(/https/);
  });
});

describe('CSV', () => {
  it('exportar e importar conserva los datos y neutraliza fórmulas', () => {
    const p = d.newProspect(c(), { name: '=HYPERLINK("x")', phone: '+52 311 123 4567', value: 1500.5, stage: 'negociacion', priority: 'alta', notes: 'línea 1\n"línea" 2, fin', city: 'Tepic' });
    const csv = toCsv([p], new Map());
    expect(csv).toContain(`"'=HYPERLINK`);
    const [r] = buildImport(c(), parseCsv(csv), [], 'Iker');
    expect(r.prospect).toMatchObject({ name: p.name, phone: p.phone, value: 1500.5, stage: 'negociacion', priority: 'alta', notes: p.notes, city: 'Tepic' });
  });
  it('lee Excel en español, marca duplicados y filas sin nombre', () => {
    const bytes = Uint8Array.from([...'Negocio;Tel;Categoría;Monto\nCafé Uno;311 123 4567;Café;$1,200\nOtro;3111234567;;\n;999;;'].map((x) => x.charCodeAt(0)));
    const parsed = parseCsv(decode(bytes.buffer));
    expect(parsed.mapping).toEqual(['name', 'phone', 'category', 'value']);
    const rows = buildImport(c(), parsed, [], 'Iker');
    expect(rows[0].prospect).toMatchObject({ name: 'Café Uno', category: 'Café', value: 1200, owner_name: 'Iker' });
    expect(rows[1].duplicate).toMatchObject({ by: 'teléfono', inFile: true });
    expect(rows[2].problem).toBeTruthy();
  });
});

describe('guardado local', () => {
  it('guarda todo o nada y conserva los datos', async () => {
    const r = localRepo();
    const made = d.createProspect(c(), { name: 'X' });
    await r.apply(made.ops);
    await expect(r.apply([{ op: 'delete', table: 'prospects', id: made.prospect.id }, { op: 'update', table: 'tasks', id: 'no-existe', patch: { title: 'x' } }])).rejects.toThrow();
    const again = await localRepo().load();
    expect(again.prospects).toHaveLength(1);
    expect(again.activities).toHaveLength(1);
  });
  it('un respaldo restaurado dos veces no duplica', () => {
    const b = new Box();
    const id = b.add('X');
    b.run(d.createTask(c(), { title: 'suelta' }));
    const groups = mergeOps(b.data, emptyData(), 'otro');
    const once = applyOps(emptyData(), groups.flat()).data;
    expect(once.prospects[0]).toMatchObject({ id, user_id: 'otro' });
    expect(mergeOps(b.data, once, 'otro')).toEqual([]);
  });
});
