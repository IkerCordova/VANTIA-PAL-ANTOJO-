import { CLOSED, COLD, priorityRank, STAGE } from './catalog';
import { daysSince, ymd } from './dates';
import { validPhone } from './format';
import type { Activity, Data, Prospect, Settings } from './types';
import { nextActions, type WorkItem } from './work';

// ───────────────── Sugerencias (nunca actúan solas) ─────────────────

export type SuggestionKind = 'retry' | 'proposal' | 'stale' | 'no_next' | 'stuck';
export interface Suggestion { prospect: Prospect; kind: SuggestionKind; text: string; days: number }

const ORDER: SuggestionKind[] = ['proposal', 'retry', 'stale', 'no_next', 'stuck'];

export function lastMovement(data: Data) {
  const m = new Map<string, string>();
  for (const a of data.activities) if ((m.get(a.prospect_id) ?? '') < a.occurred_at) m.set(a.prospect_id, a.occurred_at);
  return m;
}

/** Una sugerencia por prospecto, la más importante. Quien ya tiene próxima acción solo aparece si está atorado de etapa. */
export function suggestions(data: Data, work: WorkItem[], settings: Settings, now: Date): Suggestion[] {
  const next = nextActions(work);
  const last = lastMovement(data);
  const today = ymd(now);
  const out: Suggestion[] = [];
  for (const p of data.prospects) {
    if (CLOSED.has(p.stage) || p.stage === 'por_prospectar') continue;
    if ((settings.snoozed[p.id] ?? '') > today) continue;
    const idle = daysSince(last.get(p.id) ?? p.created_at, now);
    const inStage = daysSince(p.stage_changed_at, now);
    const d = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;
    const add = (kind: SuggestionKind, text: string, days: number) => out.push({ prospect: p, kind, text, days });
    if (!next.has(p.id)) {
      if (p.stage === 'propuesta') add('proposal', 'Propuesta enviada sin seguimiento programado', idle);
      else if (p.stage === 'no_contesto') add('retry', 'No contestó y no hay un siguiente intento', idle);
      else if (idle >= settings.staleDays) add('stale', `${d(idle)} sin actividad`, idle);
      else add('no_next', 'Sin próxima acción programada', idle);
    } else if (inStage >= settings.stuckDays) {
      add('stuck', `${d(inStage)} en ${STAGE[p.stage].label}`, inStage);
    }
  }
  return out.sort((a, b) =>
    ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || priorityRank(b.prospect.priority) - priorityRank(a.prospect.priority) || b.days - a.days);
}

// ───────────────────── Listas de prospección ─────────────────────

export interface QueueEntry { prospect: Prospect; due: WorkItem | undefined; reason: string }

export const callable = (p: Prospect) => validPhone(p.phone) && !p.phone_invalid;
export const waNumber = (p: Prospect) => (validPhone(p.whatsapp) ? p.whatsapp : validPhone(p.phone) && !p.phone_invalid ? p.phone : '');

function queue(data: Data, work: WorkItem[], now: Date, reachable: (p: Prospect) => boolean, types: string[]): QueueEntry[] {
  const today = ymd(now);
  const due = new Map<string, WorkItem>();
  for (const w of work) {
    if (w.kind === 'event' && w.prospect && w.date! <= today && types.includes(w.event.type) && !due.has(w.prospect.id)) due.set(w.prospect.id, w);
  }
  const next = nextActions(work);
  const out: QueueEntry[] = [];
  for (const p of data.prospects) {
    if (CLOSED.has(p.stage) || !reachable(p)) continue;
    const d = due.get(p.id);
    if (d) {
      out.push({ prospect: p, due: d, reason: d.overdue && d.date! < today ? 'Seguimiento vencido' : 'Programado para hoy' });
      continue;
    }
    // En frío: nadie lo ha tocado hoy y no hay otra cosa agendada con él
    if (!COLD.has(p.stage) || next.has(p.id)) continue;
    if (p.last_contact_at && ymd(new Date(p.last_contact_at)) === today) continue;
    out.push({ prospect: p, due: undefined, reason: STAGE[p.stage].label });
  }
  return out.sort((a, b) =>
    Number(!!b.due) - Number(!!a.due) ||
    priorityRank(b.prospect.priority) - priorityRank(a.prospect.priority) ||
    a.prospect.created_at.localeCompare(b.prospect.created_at));
}
export const callQueue = (data: Data, work: WorkItem[], now: Date) => queue(data, work, now, callable, ['llamada', 'seguimiento']);
export const messageQueue = (data: Data, work: WorkItem[], now: Date) => queue(data, work, now, (p) => !!waNumber(p), ['whatsapp', 'seguimiento']);

/** Mensajes enviados que todavía no tienen respuesta */
export function waitingReply(data: Data) {
  const last = new Map<string, Activity>();
  for (const a of data.activities) {
    if (!['whatsapp', 'respuesta', 'llamada', 'visita', 'reunion'].includes(a.type)) continue;
    const x = last.get(a.prospect_id);
    if (!x || x.occurred_at <= a.occurred_at) last.set(a.prospect_id, a);
  }
  return data.prospects
    .filter((p) => !CLOSED.has(p.stage) && last.get(p.id)?.type === 'whatsapp')
    .map((p) => ({ prospect: p, since: last.get(p.id)!.occurred_at }))
    .sort((a, b) => a.since.localeCompare(b.since));
}
