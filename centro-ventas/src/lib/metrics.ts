import { addDays, addMonths, differenceInCalendarDays, startOfDay, startOfMonth, startOfWeek, startOfYear, subDays } from 'date-fns';
import { isOpen } from './catalog';
import { fmt, toDate } from './dates';
import { isContact, isInterest, isReply, isSuccess } from './domain';
import { ratio } from './format';
import type { Data, Stage } from './types';
import type { WorkItem } from './work';

export function dashboardMetrics(data: Data, work: WorkItem[], now: Date) {
  const weekAgo = subDays(now, 7).toISOString();
  const open = data.prospects.filter((p) => isOpen(p.stage));
  const won = data.prospects.filter((p) => p.stage === 'ganado');
  const contacts = data.activities.filter(isContact);
  const visits = work.filter((w) => w.kind === 'event' && (w.event.type === 'visita' || w.event.type === 'reunion'));
  const follow = work.filter((w) =>
    w.kind === 'task' ? !!w.prospect : ['llamada', 'whatsapp', 'seguimiento'].includes(w.event.type));
  const proposals = new Set([...proposalMoments(data)].map((x) => x.id));
  return {
    total: data.prospects.length,
    open: open.length,
    fresh: data.prospects.filter((p) => p.created_at >= weekAgo).length,
    contacts: contacts.length,
    success: contacts.filter(isSuccess).length,
    follow: follow.length,
    followOverdue: follow.filter((w) => w.overdue).length,
    visits: visits.length,
    nextVisit: visits.find((w) => !w.overdue) ?? null,
    proposals: proposals.size,
    negotiating: data.prospects.filter((p) => p.stage === 'propuesta' || p.stage === 'negociacion').length,
    won: won.length,
    revenue: won.reduce((s, p) => s + (p.won_value ?? 0), 0),
    value: open.reduce((s, p) => s + p.value, 0),
    weighted: open.reduce((s, p) => s + (p.value * p.probability) / 100, 0),
  };
}

/** Un prospecto recibió propuesta si se registró una o si su tarjeta entró a esa etapa */
function* proposalMoments(data: Data) {
  for (const a of data.activities) if (a.type === 'propuesta') yield { id: a.prospect_id, at: a.occurred_at };
  for (const h of data.pipeline_history) if (h.to_stage === 'propuesta') yield { id: h.prospect_id, at: h.changed_at };
}

// ───────────────────────── Periodos ─────────────────────────

export type RangeId = '7d' | '30d' | '90d' | 'year' | 'custom';
export interface Range { from: Date; to: Date }
export function resolveRange(id: RangeId, now: Date, custom?: { from: string; to: string }): Range {
  const to = addDays(startOfDay(now), 1);
  if (id === 'custom' && custom?.from && custom.to) {
    const a = toDate(custom.from);
    const b = toDate(custom.to);
    return a <= b ? { from: a, to: addDays(b, 1) } : { from: b, to: addDays(a, 1) };
  }
  if (id === 'year') return { from: startOfYear(now), to };
  return { from: subDays(to, id === '7d' ? 7 : id === '90d' ? 90 : 30), to };
}

export type Unit = 'day' | 'week' | 'month';
export interface Bucket { start: Date; end: Date; label: string; full: string }
export function buckets(r: Range): { unit: Unit; list: Bucket[] } {
  const days = differenceInCalendarDays(r.to, r.from);
  const unit: Unit = days <= 14 ? 'day' : days <= 190 ? 'week' : 'month';
  const step = (d: Date) => (unit === 'day' ? addDays(d, 1) : unit === 'week' ? addDays(d, 7) : addMonths(d, 1));
  let d = unit === 'day' ? r.from : unit === 'week' ? startOfWeek(r.from, { weekStartsOn: 1 }) : startOfMonth(r.from);
  const list: Bucket[] = [];
  while (d < r.to && list.length < 400) {
    const end = step(d);
    // Las orillas se recortan al periodo elegido, para que la suma de barras cuadre con los totales
    const start = d < r.from ? r.from : d;
    const stop = end > r.to ? r.to : end;
    list.push({
      start,
      end: stop,
      label: fmt(start, unit === 'month' ? 'MMM' : 'd MMM').replace('.', ''),
      full: unit === 'day' ? fmt(start, "EEEE d 'de' MMMM") : unit === 'month' ? fmt(start, 'MMMM yyyy') : `${fmt(start, 'd MMM')} – ${fmt(addDays(stop, -1), 'd MMM')}`,
    });
    d = end;
  }
  return { unit, list };
}

// ───────────────────────── Analítica ─────────────────────────

export function analytics(data: Data, r: Range) {
  const from = r.from.toISOString();
  const to = r.to.toISOString();
  const inside = (iso: string | null) => !!iso && iso >= from && iso < to;
  const acts = data.activities.filter((a) => inside(a.occurred_at));
  const alive = new Set(data.prospects.map((p) => p.id));
  const added = data.prospects.filter((p) => inside(p.created_at));
  const wonP = data.prospects.filter((p) => p.stage === 'ganado' && inside(p.won_at));
  const ids = <T,>(xs: Iterable<T>, f: (x: T) => string) => new Set([...xs].map(f).filter((id) => alive.has(id)));

  // Embudo: quien llegó a un paso cuenta también en los anteriores, así nunca hay más propuestas que contactos
  const won = ids(wonP, (p) => p.id);
  const proposals = ids([...proposalMoments(data)].filter((x) => inside(x.at)), (x) => x.id);
  const opportunity = ids(acts.filter(isInterest), (a) => a.prospect_id);
  for (const h of data.pipeline_history) {
    if (inside(h.changed_at) && (h.to_stage === 'visita' || h.to_stage === 'negociacion') && alive.has(h.prospect_id)) opportunity.add(h.prospect_id);
  }
  const talked = ids(acts.filter((a) => isSuccess(a) || isReply(a)), (a) => a.prospect_id);
  const contacted = ids(acts.filter(isContact), (a) => a.prospect_id);
  const raw = [contacted, talked, opportunity, proposals, won];
  for (let i = raw.length - 2; i >= 0; i--) raw[i + 1].forEach((id) => raw[i].add(id));
  const labels = ['Contactados', 'Conversación o respuesta', 'Oportunidad', 'Propuesta', 'Cliente ganado'];
  const funnel = raw.map((s, i) => ({ label: labels[i], count: s.size, rate: i ? ratio(s.size, raw[i - 1].size) : null }));

  const calls = acts.filter((a) => a.type === 'llamada' && a.outcome !== null);
  const messages = acts.filter((a) => a.type === 'whatsapp' || a.type === 'correo');
  const { unit, list } = buckets(r);
  const per = <T,>(xs: T[], at: (x: T) => string) =>
    list.map((b) => {
      const s = b.start.toISOString();
      const e = b.end.toISOString();
      return xs.filter((x) => at(x) >= s && at(x) < e);
    });

  return {
    unit,
    buckets: list,
    addedBy: per(added, (p) => p.created_at).map((x) => x.length),
    callsBy: per(calls, (a) => a.occurred_at).map((x) => x.length),
    messagesBy: per(messages, (a) => a.occurred_at).map((x) => x.length),
    revenueBy: per(wonP, (p) => p.won_at!).map((x) => x.reduce((s, p) => s + (p.won_value ?? 0), 0)),
    added: added.length,
    calls: calls.length,
    callsAnswered: calls.filter(isSuccess).length,
    messages: messages.length,
    replies: acts.filter(isReply).length,
    visits: acts.filter((a) => a.type === 'visita' || a.type === 'reunion').length,
    proposals: ids([...proposalMoments(data)].filter((x) => inside(x.at)), (x) => x.id).size,
    won: wonP.length,
    revenue: wonP.reduce((s, p) => s + (p.won_value ?? 0), 0),
    conversion: ratio(won.size, raw[0].size),
    answerRate: ratio(calls.filter(isSuccess).length, calls.length),
    funnel,
  };
}

export const stageCounts = (data: Data) => {
  const m = new Map<Stage, { count: number; value: number }>();
  for (const p of data.prospects) {
    const x = m.get(p.stage) ?? { count: 0, value: 0 };
    m.set(p.stage, { count: x.count + 1, value: x.value + p.value });
  }
  return m;
};

/** Lo hecho hoy en prospección */
export function dayProgress(data: Data, now: Date) {
  const start = startOfDay(now).toISOString();
  const acts = data.activities.filter((a) => a.occurred_at >= start);
  return {
    made: acts.filter(isContact).length,
    success: acts.filter(isSuccess).length,
    replies: acts.filter(isReply).length,
    opportunities: new Set(acts.filter(isInterest).map((a) => a.prospect_id)).size,
  };
}

