'use client';

import { STAGE } from './catalog';
import { plusDays } from './dates';
import * as d from './domain';
import { fmtMoney } from './format';
import { ctx, run, settingsOf, useStore } from './store';
import type { CrmEvent, Prospect, Stage, Task } from './types';
import { openDialog } from './ui-store';
import type { WorkItem } from './work';

/** Acciones que se disparan desde varias pantallas, con su aviso y su «Deshacer» */

export function moveStage(p: Prospect, to: Stage) {
  if (p.stage === to) return;
  const { data } = useStore.getState();
  const pending = data.events.some((e) => e.prospect_id === p.id && e.status === 'programado') ||
    data.tasks.some((t) => t.prospect_id === p.id && t.status !== 'completada');
  const s = settingsOf(data);
  let msg = `${p.name}: ${STAGE[to].label}`;
  let action: { label: string; onClick: () => void } | undefined;
  if (to === 'ganado') {
    msg = `Cliente ganado: ${p.name} · ${fmtMoney(p.value)}`;
    action = { label: 'Ajustar monto', onClick: () => openDialog({ kind: 'won', id: p.id }) };
  } else if (!pending && to === 'propuesta') {
    action = {
      label: 'Crear seguimiento',
      onClick: () => openDialog({ kind: 'task', preset: { prospect_id: p.id, title: `Dar seguimiento a la propuesta · ${p.name}`, due_date: plusDays(s.proposalDays), priority: 'alta' } }),
    };
  } else if (!pending && to === 'visita') {
    action = { label: 'Programar visita', onClick: () => openDialog({ kind: 'event', preset: { type: 'visita', prospect_id: p.id } }) };
  } else if (!pending && to === 'no_contesto') {
    action = { label: 'Programar intento', onClick: () => openDialog({ kind: 'event', preset: { type: 'llamada', prospect_id: p.id, due_date: plusDays(s.retryDays) } }) };
  } else if (!pending && to === 'recontactar') {
    action = { label: 'Elegir fecha', onClick: () => openDialog({ kind: 'event', preset: { type: 'seguimiento', prospect_id: p.id, due_date: plusDays(30) } }) };
  }
  void run(d.changeStage(ctx(), p, to), { msg, undo: true, action });
}

export function completeWork(w: WorkItem) {
  if (w.kind === 'task') return completeTask(w.task);
  return finishEvent(w.event);
}
export function finishEvent(e: CrmEvent) {
  // Una llamada o mensaje se cierra diciendo cómo salió
  if (d.needsOutcome(e)) return openDialog({ kind: 'log', type: e.type as 'llamada' | 'whatsapp', prospectId: e.prospect_id!, eventId: e.id });
  void run(d.completeEvent(ctx(), useStore.getState().data, e), { msg: `Completado: ${e.title}`, undo: true });
}
export function completeTask(t: Task) {
  const done = t.status === 'completada';
  void run(d.updateTask(ctx(), t, { status: done ? 'pendiente' : 'completada' }), { msg: done ? 'Tarea reabierta' : `Tarea completada: ${t.title}`, undo: true });
}
export const reschedule = (w: WorkItem, date: string) =>
  run(
    w.kind === 'event' ? d.updateEvent(ctx(), w.event, { due_date: date }) : d.updateTask(ctx(), w.task, { due_date: date }),
    { msg: `Reprogramado: ${w.title}`, undo: true },
  );
export const openWork = (w: WorkItem) => openDialog(w.kind === 'event' ? { kind: 'event', id: w.id } : { kind: 'task', id: w.id });
export const cancelEvent = (e: CrmEvent) => run(d.cancelEvent(ctx(), e), { msg: `Cancelado: ${e.title}`, undo: true });
