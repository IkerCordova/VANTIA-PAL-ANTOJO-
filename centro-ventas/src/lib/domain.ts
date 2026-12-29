import { fmt, fmtTime, toDate } from './dates';
import { ACTIVITY_LABEL, EVENT_LABEL, STAGE, stageIndex } from './catalog';
import type { Activity, ActivityType, CrmEvent, Data, EventType, Op, Outcome, Priority, Prospect, Stage, StageChange, Task } from './types';

/**
 * Reglas del negocio. Son funciones puras: reciben datos y regresan la lista de operaciones que se guarda completa
 * o no se guarda. Aquí se decide qué queda en el historial y qué cuenta como contacto.
 */

export interface Ctx { userId: string; now: Date }
const uid = () => crypto.randomUUID();

const activity = (c: Ctx, prospect_id: string, type: ActivityType, x: Partial<Activity> = {}): Op => ({
  op: 'insert',
  table: 'activities',
  row: {
    id: uid(), user_id: c.userId, prospect_id, type, outcome: null, detail: '', notes: '', amount: null,
    occurred_at: c.now.toISOString(), created_at: c.now.toISOString(), ...x,
  },
});
const history = (c: Ctx, prospect_id: string, from_stage: Stage | null, to_stage: Stage): Op => ({
  op: 'insert',
  table: 'pipeline_history',
  row: { id: uid(), user_id: c.userId, prospect_id, from_stage, to_stage, changed_at: c.now.toISOString() } satisfies StageChange,
});

// ───────────────────────── Prospectos ─────────────────────────

export type ProspectInput = Partial<Omit<Prospect, 'id' | 'user_id' | 'created_at' | 'updated_at'>> & { name: string };

export function newProspect(c: Ctx, input: ProspectInput, id = uid()): Prospect {
  const now = c.now.toISOString();
  const stage = input.stage ?? 'por_prospectar';
  const base: Prospect = {
    id, user_id: c.userId, name: '', contact_name: '', category: '', description: '', city: '', address: '', website: '',
    instagram: '', facebook: '', phone: '', whatsapp: '', email: '', phone_invalid: false, stage, priority: 'media',
    source: '', service: '', value: 0, probability: STAGE[stage].probability, owner_name: '', notes: '',
    first_contact_at: null, first_contact_channel: null, last_contact_at: null, last_contact_result: null,
    stage_changed_at: now, won_at: null, won_value: null, created_at: now, updated_at: now,
  };
  const p = { ...base, ...input };
  if (p.stage === 'ganado') {
    p.won_at ??= now;
    p.won_value ??= p.value;
  }
  return p;
}

export function createProspect(c: Ctx, input: ProspectInput, id?: string): { ops: Op[]; prospect: Prospect } {
  const prospect = newProspect(c, input, id);
  const ops: Op[] = [
    { op: 'insert', table: 'prospects', row: prospect },
    activity(c, prospect.id, 'creado', { detail: prospect.source ? `Fuente: ${prospect.source}` : '' }),
    history(c, prospect.id, null, prospect.stage),
  ];
  if (prospect.stage === 'ganado') ops.push(activity(c, prospect.id, 'ganado', { amount: prospect.won_value }));
  return { ops, prospect };
}

export function changeStage(c: Ctx, p: Prospect, to: Stage, wonValue?: number): Op[] {
  if (p.stage === to) return [];
  const patch: Partial<Prospect> = { stage: to, stage_changed_at: c.now.toISOString() };
  // La probabilidad sigue a la etapa salvo que se haya puesto a mano
  if (p.probability === STAGE[p.stage].probability || STAGE[to].probability === 0 || to === 'ganado') {
    patch.probability = STAGE[to].probability;
  }
  if (to === 'ganado') {
    patch.won_at = c.now.toISOString();
    patch.won_value = wonValue ?? p.value;
  } else if (p.won_at) {
    patch.won_at = null;
    patch.won_value = null;
  }
  const detail = `${STAGE[p.stage].label} → ${STAGE[to].label}`;
  return [
    { op: 'update', table: 'prospects', id: p.id, patch },
    history(c, p.id, p.stage, to),
    to === 'ganado' ? activity(c, p.id, 'ganado', { detail, amount: patch.won_value }) : activity(c, p.id, 'etapa', { detail }),
  ];
}

export function updateProspect(c: Ctx, p: Prospect, patch: Partial<Prospect>): Op[] {
  const { stage, ...rest } = patch;
  const changed = Object.fromEntries(
    Object.entries(rest).filter(([k, v]) => p[k as keyof Prospect] !== v),
  ) as Partial<Prospect>;
  // Un teléfono corregido vuelve a la lista de llamadas
  if (changed.phone !== undefined) changed.phone_invalid = false;
  const ops: Op[] = [];
  if (Object.keys(changed).length) ops.push({ op: 'update', table: 'prospects', id: p.id, patch: changed });
  if (stage && stage !== p.stage) {
    const staged = changeStage(c, { ...p, ...changed }, stage);
    // Si se escribió una probabilidad a mano en el mismo guardado, se respeta
    if (changed.probability !== undefined && staged[0]?.op === 'update') delete (staged[0].patch as Partial<Prospect>).probability;
    ops.push(...staged);
  }
  return ops;
}

export function deleteProspect(data: Data, id: string): Op[] {
  const ops: Op[] = [];
  for (const table of ['activities', 'pipeline_history', 'events', 'tasks'] as const) {
    for (const r of data[table]) if (r.prospect_id === id) ops.push({ op: 'delete', table, id: r.id });
  }
  ops.push({ op: 'delete', table: 'prospects', id });
  return ops;
}

// ───────────────────── Registro de contactos ─────────────────────

/** Salió un intento real hacia el negocio. Un número equivocado nunca llegó a él, así que no cuenta. */
export const isContact = (a: Activity) =>
  (a.type === 'llamada' && a.outcome !== null && a.outcome !== 'numero_incorrecto') ||
  a.type === 'whatsapp' || a.type === 'correo' || a.type === 'visita' || a.type === 'reunion';
/** Hubo conversación con una persona */
export const isSuccess = (a: Activity) =>
  (a.type === 'llamada' && (a.outcome === 'contesto' || a.outcome === 'interesado' || a.outcome === 'rechazo')) ||
  a.type === 'visita' || a.type === 'reunion';
export const isReply = (a: Activity) => a.type === 'respuesta';
export const isInterest = (a: Activity) => a.outcome === 'interesado';

const CHANNEL_OF: Partial<Record<ActivityType, string>> = {
  llamada: 'Llamada', whatsapp: 'WhatsApp', correo: 'Correo', visita: 'Visita', reunion: 'Visita', respuesta: 'WhatsApp',
};
export const resultOf = (a: Pick<Activity, 'type' | 'outcome'>) => a.outcome && a.outcome !== 'enviado' ? a.outcome : a.type;

export interface FollowUp { type: EventType; date: string; time: string | null; title?: string; priority?: Priority }
export interface LogInput {
  type: Extract<ActivityType, 'llamada' | 'whatsapp' | 'correo' | 'respuesta' | 'visita' | 'reunion' | 'propuesta' | 'nota'>;
  outcome?: Outcome | null;
  notes?: string;
  detail?: string;
  amount?: number | null;
  stageTo?: Stage | null;
  followUp?: FollowUp | null;
  /** Eventos que esta actividad deja resueltos */
  completeEventIds?: string[];
}

export function logActivity(c: Ctx, p: Prospect, x: LogInput): Op[] {
  const now = c.now.toISOString();
  const outcome = x.outcome ?? (x.type === 'whatsapp' || x.type === 'correo' ? 'enviado' : null);
  const act = activity(c, p.id, x.type, { outcome, notes: x.notes ?? '', detail: x.detail ?? '', amount: x.amount ?? null });
  const ops: Op[] = [act];
  const row = (act as { row: Activity }).row;

  const patch: Partial<Prospect> = {};
  if (isContact(row) || isReply(row)) {
    if (!p.first_contact_at) {
      patch.first_contact_at = now;
      patch.first_contact_channel = CHANNEL_OF[x.type] ?? null;
    }
    patch.last_contact_at = now;
    patch.last_contact_result = resultOf(row);
  }
  if (outcome === 'numero_incorrecto') {
    patch.phone_invalid = true;
    patch.last_contact_result = 'numero_incorrecto';
  }
  if (x.type === 'propuesta' && x.amount) patch.value = x.amount;
  if (Object.keys(patch).length) ops.push({ op: 'update', table: 'prospects', id: p.id, patch });

  for (const id of x.completeEventIds ?? []) {
    ops.push({ op: 'update', table: 'events', id, patch: { status: 'completado', completed_at: now } });
  }
  if (x.stageTo && x.stageTo !== p.stage) ops.push(...changeStage(c, { ...p, ...patch }, x.stageTo));
  if (x.followUp) {
    ops.push(...createEvent(c, {
      prospect_id: p.id, type: x.followUp.type, due_date: x.followUp.date, due_time: x.followUp.time,
      title: x.followUp.title ?? defaultTitle(x.followUp.type, p.name), priority: x.followUp.priority ?? p.priority,
    }));
  }
  return ops;
}

/** Orden dentro del mismo guardado: primero lo que pasó, después sus consecuencias */
const RANK: Partial<Record<ActivityType, number>> = { creado: 0, etapa: 2, ganado: 2, completado: 2, programado: 3, reprogramado: 3, cancelado: 3 };
export const byRecent = (a: Activity, b: Activity) => b.occurred_at.localeCompare(a.occurred_at) || (RANK[b.type] ?? 1) - (RANK[a.type] ?? 1);

/** Etapa que tiene sentido después de un contacto. Solo se propone; la persona la confirma. */
export function suggestStage(p: Pick<Prospect, 'stage'>, type: ActivityType, outcome: Outcome | null): Stage | null {
  const s = p.stage;
  const before = (x: Stage) => !STAGE[s].main || stageIndex(s) < stageIndex(x);
  if (outcome === 'rechazo') return s === 'no_interesado' ? null : 'no_interesado';
  if (outcome === 'numero_incorrecto' || s === 'ganado') return null;
  if (type === 'propuesta') return before('propuesta') ? 'propuesta' : null;
  if (type === 'visita' || type === 'reunion') return before('visita') ? 'visita' : null;
  if (outcome === 'interesado') return before('seguimiento') ? 'seguimiento' : null;
  if (outcome === 'no_contesto') return s === 'por_prospectar' || s === 'primer_contacto' ? 'no_contesto' : null;
  if (type === 'llamada' || type === 'whatsapp' || type === 'correo' || type === 'respuesta') return before('contactado') ? 'contactado' : null;
  return null;
}

export function updateActivityNotes(id: string, notes: string): Op[] {
  return [{ op: 'update', table: 'activities', id, patch: { notes } }];
}

/** Borra un registro y, si era el primer o último contacto, recalcula esas fechas con lo que queda. */
export function deleteActivity(data: Data, a: Activity): Op[] {
  const ops: Op[] = [{ op: 'delete', table: 'activities', id: a.id }];
  const p = data.prospects.find((x) => x.id === a.prospect_id);
  if (!p || !(isContact(a) || isReply(a))) return ops;
  if (p.last_contact_at !== a.occurred_at && p.first_contact_at !== a.occurred_at) return ops;
  const rest = data.activities
    .filter((x) => x.prospect_id === p.id && x.id !== a.id && (isContact(x) || isReply(x)))
    .sort((x, y) => x.occurred_at.localeCompare(y.occurred_at));
  const first = rest[0];
  const last = rest[rest.length - 1];
  const patch: Partial<Prospect> = {};
  if (p.first_contact_at === a.occurred_at) {
    patch.first_contact_at = first?.occurred_at ?? null;
    patch.first_contact_channel = first ? CHANNEL_OF[first.type] ?? null : null;
  }
  if (p.last_contact_at === a.occurred_at) {
    patch.last_contact_at = last?.occurred_at ?? null;
    patch.last_contact_result = last ? resultOf(last) : null;
  }
  ops.push({ op: 'update', table: 'prospects', id: p.id, patch });
  return ops;
}

// ───────────────────────── Agenda ─────────────────────────

export const defaultTitle = (type: EventType, name?: string) => (name ? `${EVENT_LABEL[type]} · ${name}` : EVENT_LABEL[type]);

export type EventInput = Partial<Omit<CrmEvent, 'id' | 'user_id'>> & Pick<CrmEvent, 'type' | 'due_date'>;
export function createEvent(c: Ctx, x: EventInput): Op[] {
  const now = c.now.toISOString();
  const row: CrmEvent = {
    prospect_id: null, title: EVENT_LABEL[x.type], notes: '', location: '', due_time: null,
    duration_min: x.type === 'visita' || x.type === 'reunion' ? 60 : 30,
    priority: 'media', status: 'programado', completed_at: null, ...x,
    id: uid(), user_id: c.userId, created_at: now, updated_at: now,
  };
  const ops: Op[] = [{ op: 'insert', table: 'events', row }];
  if (row.prospect_id) {
    ops.push(activity(c, row.prospect_id, 'programado', { detail: `${EVENT_LABEL[row.type]}: ${fmtDayAbs(row, c.now)}` }));
  }
  return ops;
}
/** Fecha escrita (no «Hoy» ni «Mañana»): el historial se lee semanas después */
const fmtDayAbs = (e: Pick<CrmEvent, 'due_date' | 'due_time'>, now: Date) => {
  const day = fmt(toDate(e.due_date), e.due_date.startsWith(String(now.getFullYear())) ? "d 'de' MMMM" : "d 'de' MMMM 'de' yyyy");
  return e.due_time ? `${day}, ${fmtTime(e.due_time)}` : day;
};

export function updateEvent(c: Ctx, e: CrmEvent, patch: Partial<CrmEvent>): Op[] {
  const next = { ...e, ...patch };
  const ops: Op[] = [{ op: 'update', table: 'events', id: e.id, patch }];
  if (next.prospect_id && (next.due_date !== e.due_date || next.due_time !== e.due_time)) {
    ops.push(activity(c, next.prospect_id, 'reprogramado', { detail: `${EVENT_LABEL[next.type]}: ${fmtDayAbs(next, c.now)}` }));
  }
  return ops;
}

/** Una llamada o un WhatsApp necesitan resultado, así que esos se completan con logActivity. */
export const needsOutcome = (e: Pick<CrmEvent, 'type' | 'prospect_id'>) => !!e.prospect_id && (e.type === 'llamada' || e.type === 'whatsapp');

export function completeEvent(c: Ctx, data: Data, e: CrmEvent): Op[] {
  const now = c.now.toISOString();
  const ops: Op[] = [{ op: 'update', table: 'events', id: e.id, patch: { status: 'completado', completed_at: now } }];
  const p = data.prospects.find((x) => x.id === e.prospect_id);
  if (!p) return ops;
  if (e.type === 'visita' || e.type === 'reunion' || e.type === 'propuesta') {
    return [...ops, ...logActivity(c, p, { type: e.type, notes: e.notes })];
  }
  return [...ops, activity(c, p.id, 'completado', { detail: e.title })];
}

export function cancelEvent(c: Ctx, e: CrmEvent): Op[] {
  const ops: Op[] = [{ op: 'update', table: 'events', id: e.id, patch: { status: 'cancelado' } }];
  if (e.prospect_id) ops.push(activity(c, e.prospect_id, 'cancelado', { detail: `${EVENT_LABEL[e.type]}: ${fmtDayAbs(e, c.now)}` }));
  return ops;
}

// ───────────────────────── Tareas ─────────────────────────

export type TaskInput = Partial<Omit<Task, 'id' | 'user_id'>> & Pick<Task, 'title'>;
export function createTask(c: Ctx, x: TaskInput): Op[] {
  const now = c.now.toISOString();
  return [{
    op: 'insert',
    table: 'tasks',
    row: {
      prospect_id: null, description: '', due_date: null, due_time: null, priority: 'media', status: 'pendiente',
      ...x, completed_at: x.status === 'completada' ? now : null, id: uid(), user_id: c.userId, created_at: now, updated_at: now,
    },
  }];
}

export function updateTask(c: Ctx, t: Task, patch: Partial<Task>): Op[] {
  const next = { ...t, ...patch };
  const ops: Op[] = [];
  if (patch.status && patch.status !== t.status) {
    patch = { ...patch, completed_at: patch.status === 'completada' ? c.now.toISOString() : null };
    if (patch.status === 'completada' && next.prospect_id) {
      ops.push(activity(c, next.prospect_id, 'completado', { detail: `Tarea: ${next.title}` }));
    }
  }
  return [{ op: 'update', table: 'tasks', id: t.id, patch }, ...ops];
}

const VERB = { programado: 'programad', reprogramado: 'reprogramad', cancelado: 'cancelad' } as const;
const NOUN: Record<EventType, [string, 'a' | 'o']> = {
  llamada: ['Llamada', 'a'], whatsapp: ['WhatsApp', 'o'], seguimiento: ['Seguimiento', 'o'], visita: ['Visita', 'a'], reunion: ['Reunión', 'a'],
  propuesta: ['Presentación de propuesta', 'a'], cierre: ['Cierre comercial', 'o'],
};
/** «Visita física: 4 de enero» se guarda en el detalle; aquí se separa para leerse «Visita programada · 4 de enero» */
function scheduled(a: Activity) {
  if (!(a.type in VERB)) return null;
  const type = (Object.keys(EVENT_LABEL) as EventType[]).find((t) => a.detail.startsWith(`${EVENT_LABEL[t]}: `));
  if (!type) return null;
  const [noun, end] = NOUN[type];
  return { title: `${noun} ${VERB[a.type as keyof typeof VERB]}${end}`, detail: a.detail.slice(EVENT_LABEL[type].length + 2) };
}
export const detailOf = (a: Activity) => scheduled(a)?.detail ?? a.detail;

/** Texto corto de una actividad para listas y línea de tiempo */
export function describe(a: Activity): string {
  const s = scheduled(a);
  if (s) return s.title;
  if (a.type === 'llamada' && a.outcome === 'no_contesto') return 'Llamada: no contestó';
  if (a.type === 'llamada' && a.outcome === 'numero_incorrecto') return 'Llamada: número incorrecto';
  return ACTIVITY_LABEL[a.type];
}
