'use client';

import { Check, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCrm } from '@/hooks/use-crm';
import { cancelEvent, completeTask, finishEvent } from '@/lib/actions';
import { EVENT_TYPES, PRIORITIES, STAGE, TASK_STATUS } from '@/lib/catalog';
import { ymd } from '@/lib/dates';
import * as d from '@/lib/domain';
import { ctx, run } from '@/lib/store';
import type { CrmEvent, EventType, Priority, Task, TaskStatus } from '@/lib/types';
import { closeDialog } from '@/lib/ui-store';
import { Field, ProspectPicker } from './fields';

const PLACE: EventType[] = ['visita', 'reunion', 'propuesta', 'cierre'];

export function EventDialog({ id, preset }: { id?: string; preset?: Partial<CrmEvent> }) {
  const { data, byId } = useCrm();
  const e = id ? data.events.find((x) => x.id === id) : undefined;
  const [f, setF] = useState(() => {
    const b = { ...preset, ...e };
    const type = b.type ?? 'seguimiento';
    const p = b.prospect_id ? byId.get(b.prospect_id) : undefined;
    return {
      type, prospect_id: b.prospect_id ?? null, title: b.title ?? '', due_date: b.due_date ?? ymd(), due_time: b.due_time ?? '',
      duration: String(b.duration_min ?? (type === 'visita' || type === 'reunion' ? 60 : 30)), priority: (b.priority ?? p?.priority ?? 'media') as Priority,
      location: b.location ?? (PLACE.includes(type) ? p?.address ?? '' : ''), notes: b.notes ?? '',
    };
  });
  const [stageOn, setStageOn] = useState(true);
  const [err, setErr] = useState('');
  const p = f.prospect_id ? byId.get(f.prospect_id) : undefined;
  const auto = d.defaultTitle(f.type, p?.name);
  const up = (patch: Partial<typeof f>) => { setF((s) => ({ ...s, ...patch })); setErr(''); };
  const stageTo = !e && p && (f.type === 'visita' || f.type === 'reunion') ? d.suggestStage(p, f.type, null) : null;
  const locked = !!e && e.status !== 'programado';

  function save() {
    if (!f.due_date) return setErr('Elige una fecha');
    const c = ctx();
    const row = {
      type: f.type, prospect_id: f.prospect_id, title: (f.title.trim() || auto).slice(0, 200), due_date: f.due_date, due_time: f.due_time || null,
      duration_min: Number(f.duration), priority: f.priority, location: f.location.trim(), notes: f.notes.trim(),
    };
    const ops = e ? d.updateEvent(c, e, locked ? { notes: row.notes } : row) : d.createEvent(c, row);
    if (stageTo && stageOn && p) ops.push(...d.changeStage(c, p, stageTo));
    void run(ops, { msg: e ? 'Evento actualizado' : 'Evento programado', undo: true });
    closeDialog();
  }

  return (
    <Modal
      open onClose={closeDialog}
      title={e ? (e.status === 'completado' ? 'Evento completado' : e.status === 'cancelado' ? 'Evento cancelado' : 'Editar evento') : 'Programar'}
      footer={
        <>
          {e && !locked && (
            <>
              <Button type="button" variant="outline" onClick={() => { closeDialog(); finishEvent(e); }}><Check />Completar</Button>
              <Button type="button" variant="ghost" className="text-brand hover:text-brand" onClick={() => { closeDialog(); void cancelEvent(e); }}>Cancelar evento</Button>
            </>
          )}
          {locked && e && (
            <Button type="button" variant="outline" onClick={() => { closeDialog(); void run([{ op: 'update', table: 'events', id: e.id, patch: { status: 'programado', completed_at: null } }], { msg: 'Evento reabierto', undo: true }); }}>Reabrir</Button>
          )}
          <div className="flex-1" />
          <Button type="submit" form="evento">Guardar</Button>
        </>
      }
    >
      <form id="evento" noValidate className="grid gap-4" onSubmit={(ev) => { ev.preventDefault(); save(); }}>
        <fieldset disabled={locked} className="grid gap-4 disabled:opacity-60">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo" className="max-md:col-span-2">
              <Select value={f.type} onChange={(ev) => { const type = ev.target.value as EventType; up({ type, duration: type === 'visita' || type === 'reunion' ? '60' : '30', location: f.location || (PLACE.includes(type) ? p?.address ?? '' : '') }); }}>
                {EVENT_TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </Select>
            </Field>
            <Field label="Prioridad" className="max-md:col-span-2"><Select value={f.priority} onChange={(ev) => up({ priority: ev.target.value as Priority })}>{PRIORITIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
          </div>
          <Field label="Prospecto"><ProspectPicker value={f.prospect_id} optional onChange={(pid) => { const x = pid ? byId.get(pid) : undefined; up({ prospect_id: pid, location: f.location || (PLACE.includes(f.type) ? x?.address ?? '' : '') }); }} /></Field>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Field label="Fecha" error={err}><Input type="date" value={f.due_date} onChange={(ev) => up({ due_date: ev.target.value })} /></Field>
            <Field label="Hora"><Input type="time" value={f.due_time} onChange={(ev) => up({ due_time: ev.target.value })} /></Field>
            <Field label="Duración" className="max-md:col-span-2"><Select value={f.duration} onChange={(ev) => up({ duration: ev.target.value })}>{[...new Set([15, 30, 45, 60, 90, 120, 180, Number(f.duration)])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n < 60 ? `${n} min` : n % 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : `${n / 60} h`}</option>)}</Select></Field>
          </div>
          <Field label="Título"><Input placeholder={auto} maxLength={200} value={f.title} onChange={(ev) => up({ title: ev.target.value })} /></Field>
          {PLACE.includes(f.type) && <Field label="Lugar"><Input value={f.location} onChange={(ev) => up({ location: ev.target.value })} /></Field>}
        </fieldset>
        <Field label="Notas"><Textarea rows={2} value={f.notes} onChange={(ev) => up({ notes: ev.target.value })} /></Field>
        {stageTo && (
          <label className="flex items-center gap-2.5 rounded-lg bg-muted p-3 text-sm"><Checkbox className="bg-card" checked={stageOn} onCheckedChange={(v) => setStageOn(!!v)} /><span>Mover a <b className="font-semibold">{STAGE[stageTo].label}</b></span></label>
        )}
      </form>
    </Modal>
  );
}

export function TaskDialog({ id, preset }: { id?: string; preset?: Partial<Task> }) {
  const { data } = useCrm();
  const t = id ? data.tasks.find((x) => x.id === id) : undefined;
  const [f, setF] = useState(() => {
    const b = { ...preset, ...t };
    return {
      title: b.title ?? '', description: b.description ?? '', prospect_id: b.prospect_id ?? null, due_date: b.due_date ?? (t ? '' : ymd()), due_time: b.due_time ?? '',
      priority: (b.priority ?? 'media') as Priority, status: (b.status ?? 'pendiente') as TaskStatus,
    };
  });
  const [err, setErr] = useState('');
  const up = (patch: Partial<typeof f>) => { setF((s) => ({ ...s, ...patch })); setErr(''); };
  function save() {
    if (!f.title.trim()) return setErr('Escribe qué hay que hacer');
    const row = { ...f, title: f.title.trim(), description: f.description.trim(), due_date: f.due_date || null, due_time: (f.due_date && f.due_time) || null };
    void run(t ? d.updateTask(ctx(), t, row) : d.createTask(ctx(), row), { msg: t ? 'Tarea actualizada' : 'Tarea creada', undo: true });
    closeDialog();
  }
  return (
    <Modal
      open onClose={closeDialog} title={t ? 'Editar tarea' : 'Nueva tarea'}
      footer={
        <>
          {t && (
            <>
              {t.status !== 'completada' && <Button type="button" variant="outline" onClick={() => { closeDialog(); completeTask(t); }}><Check />Completar</Button>}
              <Button type="button" variant="ghost" className="text-brand hover:text-brand" onClick={() => { closeDialog(); void run([{ op: 'delete', table: 'tasks', id: t.id }], { msg: 'Tarea eliminada', undo: true }); }}><Trash2 />Eliminar</Button>
            </>
          )}
          <div className="flex-1" />
          <Button type="submit" form="tarea">Guardar</Button>
        </>
      }
    >
      <form id="tarea" noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Título" error={err}><Input autoFocus={!t} maxLength={200} value={f.title} onChange={(e) => up({ title: e.target.value })} /></Field>
        <Field label="Prospecto relacionado"><ProspectPicker optional value={f.prospect_id} onChange={(prospect_id) => up({ prospect_id })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha límite"><Input type="date" value={f.due_date} onChange={(e) => up({ due_date: e.target.value })} /></Field>
          <Field label="Hora"><Input type="time" disabled={!f.due_date} value={f.due_time} onChange={(e) => up({ due_time: e.target.value })} /></Field>
          <Field label="Prioridad"><Select value={f.priority} onChange={(e) => up({ priority: e.target.value as Priority })}>{PRIORITIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
          <Field label="Estado"><Select value={f.status} onChange={(e) => up({ status: e.target.value as TaskStatus })}>{TASK_STATUS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
        </div>
        <Field label="Descripción"><Textarea rows={3} value={f.description} onChange={(e) => up({ description: e.target.value })} /></Field>
      </form>
    </Modal>
  );
}
