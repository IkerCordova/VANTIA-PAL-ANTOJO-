import * as d from '../../src/lib/domain';
import { applyOps } from '../../src/lib/ops';
import { emptyData, type Op, type Prospect, type Stage } from '../../src/lib/types';

/** Datos inventados, solo para pruebas: la app nunca los carga por su cuenta. */
export function example(now = new Date()) {
  let data = emptyData();
  const at = (days: number, h = 11, m = 0) => { const x = new Date(now); x.setDate(x.getDate() + days); x.setHours(h, m, 0, 0); return x > now && days <= 0 ? new Date(now.getTime() - 60_000) : x; };
  const c = (t: Date): d.Ctx => ({ userId: 'x', now: t });
  const run = (ops: Op[]) => { data = applyOps(data, ops).data; };
  const get = (id: string) => data.prospects.find((p) => p.id === id)!;
  const day = (n: number) => { const x = at(n + 0, 12); const y = new Date(now); y.setDate(y.getDate() + n); void x; return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; };
  const rows: [string, string, string, string, number, Prospect['priority'], Stage, number][] = [
    ['Café Prueba Uno', 'Cafetería', 'Persona A', 'Tepic', 6999, 'alta', 'por_prospectar', -3],
    ['Barbería Prueba', 'Barbería y estética', 'Persona B', 'Tepic', 2999, 'media', 'por_prospectar', -2],
    ['Mariscos Prueba y Desarrollos Turísticos de la Riviera', 'Restaurante', '', 'San Blas', 12900, 'media', 'por_prospectar', -2],
    ['Gimnasio Prueba', 'Gimnasio', 'Persona C', 'Xalisco', 0, 'baja', 'primer_contacto', -6],
    ['Dental Prueba', 'Salud y consultorios', 'Persona D', 'Tepic', 12900, 'alta', 'contactado', -12],
    ['Taquería Prueba de Nombre Larguísimo para Revisar que se Corte Bien', 'Restaurante', 'Persona E', 'Tepic', 6999, 'media', 'seguimiento', -20],
    ['Hotel Prueba Centro', 'Hotel', 'Persona F', 'Compostela', 38500, 'urgente', 'visita', -25],
    ['Boutique Prueba', 'Tienda', 'Persona G', 'Tepic', 8500, 'media', 'propuesta', -30],
    ['Inmobiliaria Prueba', 'Inmobiliaria', 'Persona H', 'Nuevo Vallarta', 45000, 'alta', 'negociacion', -45],
    ['Pastelería Prueba', 'Antojitos y postres', 'Persona I', 'Tepic', 19999, 'media', 'ganado', -50],
    ['Bar Prueba Norte', 'Bar', 'Persona J', 'Tepic', 6999, 'baja', 'no_contesto', -9],
    ['Taller Prueba', 'Automotriz', 'Persona K', 'Tepic', 2999, 'media', 'perdido', -40],
  ];
  const ids = rows.map(([name, category, contact_name, city, value, priority, , ago], i) => {
    const r = d.createProspect(c(at(ago)), { name, category, contact_name, city, value, priority, phone: `311555${String(1000 + i)}`, source: i % 2 ? 'Google Maps' : 'Instagram', owner_name: 'Iker', service: 'Sitio web', email: i % 3 ? '' : `contacto${i}@prueba.test` });
    run(r.ops);
    return r.prospect.id;
  });
  rows.forEach(([, , , , , , stage, ago], i) => {
    if (stage === 'por_prospectar') return;
    const p = () => get(ids[i]);
    if (stage === 'primer_contacto') return run(d.changeStage(c(at(ago + 1)), p(), stage));
    run(d.logActivity(c(at(ago + 1, 10)), p(), { type: 'llamada', outcome: 'no_contesto' }));
    if (stage === 'no_contesto') return run(d.changeStage(c(at(ago + 1, 10, 1)), p(), stage));
    run(d.logActivity(c(at(ago + 2, 12)), p(), { type: 'whatsapp', stageTo: 'contactado', notes: 'Le mandé el catálogo.' }));
    if (stage === 'contactado') return;
    run(d.logActivity(c(at(ago + 3, 13)), p(), { type: 'respuesta', outcome: stage === 'perdido' ? 'rechazo' : 'interesado', stageTo: stage === 'perdido' ? 'perdido' : 'seguimiento' }));
    if (stage === 'perdido' || stage === 'seguimiento') return;
    run(d.logActivity(c(at(ago + 8, 17)), p(), { type: 'visita', stageTo: 'visita' }));
    if (stage === 'visita') return;
    run(d.logActivity(c(at(ago + 12, 9)), p(), { type: 'propuesta', amount: p().value, stageTo: 'propuesta' }));
    if (stage === 'propuesta') return;
    run(d.changeStage(c(at(ago + 20, 9)), p(), 'negociacion'));
    if (stage === 'ganado') run(d.changeStage(c(at(ago + 30, 9)), p(), 'ganado'));
  });
  const ev = (i: number, type: d.EventInput['type'], n: number, due_time: string | null, x: Partial<d.EventInput> = {}) =>
    run(d.createEvent(c(at(-4)), { type, prospect_id: ids[i], title: d.defaultTitle(type, get(ids[i]).name), due_date: day(n), due_time, priority: get(ids[i]).priority, ...x }));
  ev(6, 'reunion', 0, '23:30'); ev(4, 'llamada', 0, null); ev(5, 'whatsapp', -1, '10:00'); ev(8, 'cierre', 2, '12:00'); ev(6, 'visita', 3, '17:00'); ev(4, 'seguimiento', 3, '17:15'); ev(0, 'llamada', 1, '10:30');
  run(d.createTask(c(at(-1)), { title: 'Preparar presentación de servicios', due_date: day(0), priority: 'alta' }));
  run(d.createTask(c(at(-6)), { title: 'Mandar contrato', prospect_id: ids[8], due_date: day(-2), priority: 'media' }));
  return data;
}
export const backup = () => JSON.stringify({ app: 'vantia', version: 1, data: example() });
