'use client';

import { useState } from 'react';
import { Chip } from '@/components/crm/bits';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCrm } from '@/hooks/use-crm';
import { OUTCOME_LABEL, STAGE } from '@/lib/catalog';
import { fmtDay, fmtDayTime, plusDays, ymd } from '@/lib/dates';
import * as d from '@/lib/domain';
import { ctx, run } from '@/lib/store';
import type { EventType, Outcome, Prospect } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Field } from './fields';

type LogType = d.LogInput['type'];
const CALL: Outcome[] = ['no_contesto', 'contesto', 'interesado', 'rechazo', 'numero_incorrecto'];
/** Qué se agenda después de cada tipo de contacto */
const NEXT: Record<LogType, EventType> = {
  llamada: 'llamada', whatsapp: 'whatsapp', respuesta: 'seguimiento', correo: 'seguimiento', visita: 'seguimiento', reunion: 'seguimiento', propuesta: 'seguimiento', nota: 'seguimiento',
};
const SAVED: Record<LogType, string> = {
  llamada: 'Llamada registrada', whatsapp: 'Mensaje registrado', correo: 'Correo registrado', respuesta: 'Respuesta registrada',
  visita: 'Visita registrada', reunion: 'Reunión registrada', propuesta: 'Propuesta registrada', nota: 'Nota guardada',
};

/** Registrar un contacto en segundos: resultado, y si hace falta, nota y siguiente paso. Se usa en Prospección y en la ventana rápida. */
export function LogForm({ p, type, initialOutcome, eventId, onDone, className, submitLabel }: {
  p: Prospect; type: LogType; initialOutcome?: Outcome; eventId?: string; onDone: () => void; className?: string; submitLabel?: string;
}) {
  const { data, settings, now } = useCrm();
  const [outcome, setOutcome] = useState<Outcome | null>(initialOutcome ?? null);
  const [notes, setNotes] = useState('');
  const [amount, setAmount] = useState(type === 'propuesta' && p.value ? String(p.value) : '');
  const [stageOn, setStageOn] = useState(true);
  const [closeOn, setCloseOn] = useState(true);
  // undefined: todavía sin tocar, se usa lo sugerido
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const [custom, setCustom] = useState(false);
  const [time, setTime] = useState('');
  const [error, setError] = useState('');

  const today = ymd(now);
  const dead = outcome === 'rechazo' || outcome === 'numero_incorrecto';
  const suggested =
    type === 'propuesta' ? plusDays(settings.proposalDays)
    : outcome === 'no_contesto' || type === 'whatsapp' ? plusDays(settings.retryDays)
    : null;
  const date = dead ? null : picked === undefined ? suggested : picked;
  const stageTo = d.suggestStage(p, type, outcome);
  const due = data.events.filter((e) =>
    e.prospect_id === p.id && e.status === 'programado' &&
    (e.id === eventId || (e.due_date <= today && (e.type === type || (e.type === 'seguimiento' && type !== 'propuesta' && type !== 'nota')))));
  const ready = type !== 'llamada' || !!outcome;

  const options = [
    { id: null, label: 'Ninguno' },
    ...[1, settings.retryDays, 3, 7].filter((n, i, a) => a.indexOf(n) === i).sort((a, b) => a - b).map((n) => ({ id: plusDays(n), label: n === 1 ? 'Mañana' : n === 7 ? 'En 1 semana' : `En ${n} días` })),
  ];

  function save() {
    if (!ready) return setError('Elige cómo salió la llamada');
    const money = Number(amount.replace(/[$,\s]/g, '') || 0);
    if (type === 'propuesta' && !(money >= 0 && money < 1e10)) return setError('Escribe un monto válido');
    if (type === 'nota' && !notes.trim()) return setError('Escribe la nota');
    const c = ctx();
    const ops = d.logActivity(c, p, {
      type, outcome, notes: notes.trim(), amount: type === 'propuesta' ? money : null,
      stageTo: stageOn ? stageTo : null,
      completeEventIds: closeOn ? due.map((e) => e.id) : [],
      followUp: date && type !== 'propuesta' ? { type: NEXT[type], date, time: time || null } : null,
    });
    if (date && type === 'propuesta') {
      ops.push(...d.createTask(c, { title: `Dar seguimiento a la propuesta · ${p.name}`, prospect_id: p.id, due_date: date, due_time: time || null, priority: 'alta' }));
    }
    void run(ops, { msg: `${SAVED[type]}${date ? ` · siguiente paso ${fmtDay(date).toLowerCase()}` : ''}`, undo: true });
    onDone();
  }

  return (
    <form className={cn('grid gap-5', className)} onSubmit={(e) => { e.preventDefault(); save(); }}>
      {type === 'llamada' && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6" role="group" aria-label="Resultado de la llamada">
          {CALL.map((o, i) => (
            <button
              key={o} type="button" aria-pressed={outcome === o}
              onClick={() => { setOutcome(o); setError(''); }}
              className={cn(
                'h-12 rounded-lg border px-2 text-sm font-medium transition-colors active:scale-[0.98] md:h-11',
                i < 3 ? 'sm:col-span-2' : 'sm:col-span-3', o === 'numero_incorrecto' && 'max-sm:col-span-1',
                i === 0 && 'max-sm:col-span-2',
                outcome === o ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-ring',
              )}
            >
              {OUTCOME_LABEL[o]}
            </button>
          ))}
        </div>
      )}
      {type === 'respuesta' && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Qué respondió">
          {([[null, 'Solo respondió'], ['interesado', 'Le interesa'], ['rechazo', 'No le interesa']] as const).map(([o, l]) => (
            <Chip key={l} on={outcome === o} onClick={() => setOutcome(o)}>{l}</Chip>
          ))}
        </div>
      )}
      {type === 'propuesta' && (
        <Field label="Monto de la propuesta"><Input inputMode="decimal" placeholder="$0" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} /></Field>
      )}
      <Textarea rows={type === 'nota' ? 5 : 2} autoFocus={type === 'nota'} placeholder={type === 'nota' ? 'Escribe tu nota…' : 'Observaciones (opcional)'} aria-label="Observaciones" value={notes} onChange={(e) => { setNotes(e.target.value); setError(''); }} />

      {ready && type !== 'nota' && !dead && (
        <div className="grid gap-2">
          <p className="text-[13px] font-medium">{type === 'llamada' ? 'Siguiente llamada' : type === 'propuesta' ? 'Tarea de seguimiento' : 'Siguiente paso'}</p>
          <div className="flex flex-wrap gap-2">
            {options.map((o) => <Chip key={o.label} on={!custom && date === o.id} onClick={() => { setPicked(o.id); setCustom(false); }}>{o.label}</Chip>)}
            <Chip on={custom} onClick={() => { setCustom(true); setPicked(date ?? plusDays(1)); }}>Otra fecha</Chip>
          </div>
          {date && (
            <div className="flex items-center gap-2">
              {custom && <Input type="date" min={today} aria-label="Fecha" value={date} onChange={(e) => setPicked(e.target.value || null)} />}
              <Input type="time" aria-label="Hora" className={custom ? '' : 'max-w-32'} value={time} onChange={(e) => setTime(e.target.value)} />
              {!custom && <span className="text-xs text-muted-foreground">Hora opcional</span>}
            </div>
          )}
        </div>
      )}

      {ready && (stageTo || due.length > 0) && (
        <div className="grid gap-3 rounded-lg bg-muted p-3 text-sm">
          {stageTo && (
            <label className="flex items-center gap-2.5"><Checkbox className="bg-card" checked={stageOn} onCheckedChange={(v) => setStageOn(!!v)} /><span>Mover a <b className="font-semibold">{STAGE[stageTo].label}</b></span></label>
          )}
          {due.length > 0 && (
            <label className="flex items-center gap-2.5"><Checkbox className="bg-card" checked={closeOn} onCheckedChange={(v) => setCloseOn(!!v)} />
              <span className="min-w-0">Completar {due.length === 1 ? <><b className="font-semibold">{due[0].title}</b> ({fmtDayTime(due[0].due_date, due[0].due_time)})</> : `${due.length} actividades pendientes`}</span>
            </label>
          )}
        </div>
      )}
      {/* En las ventanas el botón queda siempre a la vista, aunque el formulario sea largo */}
      <div className="grid gap-2 in-[[role=dialog]]:sticky in-[[role=dialog]]:-bottom-4 in-[[role=dialog]]:-mx-5 in-[[role=dialog]]:-mb-4 in-[[role=dialog]]:border-t in-[[role=dialog]]:bg-card in-[[role=dialog]]:px-5 in-[[role=dialog]]:pt-3 in-[[role=dialog]]:pb-[max(1rem,env(safe-area-inset-bottom))]">
        {error && <p role="alert" className="text-sm text-brand">{error}</p>}
        <Button type="submit" size="lg" className="h-11 w-full" disabled={!ready}>{submitLabel ?? 'Guardar'}</Button>
      </div>
    </form>
  );
}
