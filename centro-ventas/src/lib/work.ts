import { EVENT_LABEL, priorityRank } from './catalog';
import { toDate, ymd } from './dates';
import type { CrmEvent, Data, Priority, Prospect, Task } from './types';

/** Tareas y eventos vistos como una sola lista de pendientes */
export type WorkItem = {
  id: string;
  title: string;
  typeLabel: string;
  date: string | null;
  time: string | null;
  priority: Priority;
  prospect: Prospect | undefined;
  overdue: boolean;
  statusLabel: string;
} & ({ kind: 'event'; event: CrmEvent } | { kind: 'task'; task: Task });

export function isOverdue(date: string | null, time: string | null, now: Date) {
  if (!date) return false;
  const today = ymd(now);
  return date < today || (date === today && !!time && toDate(date, time) < now);
}

export function eventItem(e: CrmEvent, p: Prospect | undefined, now: Date): WorkItem {
  const overdue = e.status === 'programado' && isOverdue(e.due_date, e.due_time, now);
  return {
    kind: 'event', event: e, id: e.id, title: e.title, typeLabel: EVENT_LABEL[e.type], date: e.due_date, time: e.due_time,
    priority: e.priority, prospect: p, overdue,
    statusLabel: overdue ? 'Vencida' : e.status === 'programado' ? 'Programada' : e.status === 'completado' ? 'Completada' : 'Cancelada',
  };
}
export function taskItem(t: Task, p: Prospect | undefined, now: Date): WorkItem {
  const overdue = t.status !== 'completada' && isOverdue(t.due_date, t.due_time, now);
  return {
    kind: 'task', task: t, id: t.id, title: t.title, typeLabel: 'Tarea', date: t.due_date, time: t.due_time,
    priority: t.priority, prospect: p, overdue,
    statusLabel: overdue ? 'Vencida' : t.status === 'pendiente' ? 'Pendiente' : t.status === 'en_progreso' ? 'En progreso' : 'Completada',
  };
}

export const byWhen = (a: WorkItem, b: WorkItem) =>
  (a.date ?? '9999').localeCompare(b.date ?? '9999') ||
  (a.time ?? '99').localeCompare(b.time ?? '99') ||
  priorityRank(b.priority) - priorityRank(a.priority);

/** Todo lo que falta por hacer, en orden */
export function pendingWork(data: Data, now: Date): WorkItem[] {
  const byId = new Map(data.prospects.map((p) => [p.id, p]));
  return [
    ...data.events.filter((e) => e.status === 'programado').map((e) => eventItem(e, byId.get(e.prospect_id ?? ''), now)),
    ...data.tasks.filter((t) => t.status !== 'completada').map((t) => taskItem(t, byId.get(t.prospect_id ?? ''), now)),
  ].sort(byWhen);
}

export function groupToday(items: WorkItem[], now: Date) {
  const today = ymd(now);
  const g = { urgent: [] as WorkItem[], overdue: [] as WorkItem[], today: [] as WorkItem[], next: [] as WorkItem[] };
  for (const i of items) {
    if (i.date && i.date <= today && i.priority === 'urgente') g.urgent.push(i);
    else if (i.overdue) g.overdue.push(i);
    else if (i.date === today) g.today.push(i);
    else if (i.date) g.next.push(i);
  }
  return g;
}

/** Próxima acción de cada prospecto: siempre sale de la agenda y las tareas, nunca de un campo aparte que se desactualice */
export function nextActions(work: WorkItem[]) {
  const m = new Map<string, WorkItem>();
  for (const i of work) if (i.prospect && !m.has(i.prospect.id)) m.set(i.prospect.id, i);
  return m;
}
