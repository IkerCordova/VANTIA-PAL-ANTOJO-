'use client';

import { addDays, addMonths, isSameMonth, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardHead, Empty, Segmented, workIcon } from '@/components/crm/bits';
import { WorkRow } from '@/components/crm/work-row';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { openWork } from '@/lib/actions';
import { capitalize, fmt, fmtDay, fmtTime, ymd } from '@/lib/dates';
import { openDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import { byWhen, eventItem, taskItem, type WorkItem } from '@/lib/work';

type View = 'dia' | 'semana' | 'mes';
const monday = (d: Date) => startOfWeek(d, { weekStartsOn: 1 });
const newEvent = (due_date: string, due_time: string | null = null) => openDialog({ kind: 'event', preset: { type: 'seguimiento', due_date, due_time } });
const isDone = (w: WorkItem) => (w.kind === 'event' ? w.event.status === 'completado' : w.task.status === 'completada');

export default function Agenda() {
  const { data, byId, now } = useCrm();
  const [view, setView] = usePersisted<View>('agenda.vista', 'semana');
  const [at, setAt] = useState(() => new Date());
  const today = ymd(now);
  const all = useMemo(() => [
    ...data.events.filter((e) => e.status !== 'cancelado').map((e) => eventItem(e, byId.get(e.prospect_id ?? ''), now)),
    ...data.tasks.filter((t) => t.due_date).map((t) => taskItem(t, byId.get(t.prospect_id ?? ''), now)),
  ].sort(byWhen), [data.events, data.tasks, byId, now]);
  const byDay = useMemo(() => {
    const m = new Map<string, WorkItem[]>();
    for (const w of all) m.set(w.date!, [...(m.get(w.date!) ?? []), w]);
    return m;
  }, [all]);
  const late = all.filter((w) => w.overdue);
  const move = (n: number) => setAt((d) => (view === 'dia' ? addDays(d, n) : view === 'semana' ? addDays(d, 7 * n) : addMonths(startOfMonth(d), n)));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday(at), i));
  const title = view === 'dia' ? fmt(at, "EEEE d 'de' MMMM") : view === 'mes' ? fmt(at, 'MMMM yyyy')
    : isSameMonth(week[0], week[6]) ? `${fmt(week[0], 'd')} – ${fmt(week[6], "d 'de' MMMM yyyy")}` : `${fmt(week[0], 'd MMM')} – ${fmt(week[6], 'd MMM yyyy')}`;
  const openDay = (d: Date) => { setAt(d); setView('dia'); };

  return (
    <Page title="Agenda" actions={<Button onClick={() => newEvent(view === 'dia' ? ymd(at) : today)}><Plus />Programar</Button>}>
      <div className="grid gap-4">
        {late.length > 0 && (
          <Card>
            <CardHead title={<span className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-brand" />Vencidas</span>}><span className="text-sm font-medium text-brand tabular-nums">{late.length}</span></CardHead>
            <ul className="scroll-thin max-h-56 divide-y overflow-y-auto">{late.map((w) => <WorkRow key={w.id} w={w} now={now} />)}</ul>
          </Card>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="min-w-0 flex-1 basis-48 text-lg font-semibold tracking-tight">{capitalize(title)}</h2>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft /></Button>
            <Button variant="outline" onClick={() => setAt(new Date())}>Hoy</Button>
            <Button variant="outline" size="icon" aria-label="Siguiente" onClick={() => move(1)}><ChevronRight /></Button>
          </div>
          <Segmented label="Vista" value={view} onChange={setView} options={[{ id: 'dia', label: 'Día' }, { id: 'semana', label: 'Semana' }, { id: 'mes', label: 'Mes' }]} />
        </div>
        {view === 'mes' ? <Month at={at} today={today} byDay={byDay} onDay={openDay} /> : (
          <>
            {view === 'semana' && <WeekList days={week} today={today} byDay={byDay} now={now} />}
            <Card className={cn('overflow-hidden', view === 'semana' && 'max-md:hidden')}><Grid key={view} days={view === 'dia' ? [at] : week} today={today} byDay={byDay} now={now} onDay={openDay} /></Card>
          </>
        )}
      </div>
    </Page>
  );
}

/** Semana en celular: lista por día, que se lee mejor que siete columnas angostas */
function WeekList({ days, today, byDay, now }: { days: Date[]; today: string; byDay: Map<string, WorkItem[]>; now: Date }) {
  const some = days.some((d) => byDay.has(ymd(d)));
  return (
    <Card className="md:hidden">
      {!some && <Empty compact icon={CalendarDays} title="Semana libre" text="Programa una llamada, una visita o un seguimiento."><Button onClick={() => newEvent(today)}>Programar</Button></Empty>}
      {some && days.map((d) => {
        const k = ymd(d);
        const xs = byDay.get(k) ?? [];
        return (
          <section key={k} className="border-b last:border-b-0">
            <h3 className="flex items-center justify-between px-4 pt-3 pb-1 text-[13px]"><span className={k === today ? 'font-semibold' : 'text-muted-foreground'}>{capitalize(fmt(d, 'EEEE d'))}{k === today && ', hoy'}</span>
              <button type="button" aria-label={`Programar el ${fmt(d, 'EEEE d')}`} className="-m-2 p-2 text-muted-foreground" onClick={() => newEvent(k)}><Plus className="size-4" /></button></h3>
            <ul className="pb-1.5">{xs.map((w) => <WorkRow key={w.id} w={w} now={now} />)}</ul>
          </section>
        );
      })}
    </Card>
  );
}

const HOUR = 48;
const mins = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Reparte en carriles lo que se encima */
function lanes(xs: WorkItem[]) {
  const out: { w: WorkItem; start: number; end: number; lane: number; of: number }[] = [];
  let group: typeof out = [];
  let until = -1;
  const close = () => { const n = Math.max(0, ...group.map((g) => g.lane + 1)); group.forEach((g) => (g.of = n)); out.push(...group); group = []; };
  for (const w of [...xs].sort((a, b) => a.time!.localeCompare(b.time!))) {
    const start = mins(w.time!);
    const end = Math.min(1440, start + Math.max(30, w.kind === 'event' ? w.event.duration_min : 30));
    if (start >= until) { close(); until = -1; }
    let lane = 0;
    while (group.some((g) => g.lane === lane && g.end > start)) lane++;
    group.push({ w, start, end, lane, of: 1 });
    until = Math.max(until, end);
  }
  close();
  return out;
}

function Grid({ days, today, byDay, now, onDay }: { days: Date[]; today: string; byDay: Map<string, WorkItem[]>; now: Date; onDay: (d: Date) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.scrollTo({ top: 8 * HOUR - 8 }); }, []);
  const cols = days.map((d) => { const k = ymd(d); const xs = byDay.get(k) ?? []; return { d, k, all: xs.filter((w) => !w.time), timed: lanes(xs.filter((w) => w.time)) }; });
  const single = days.length === 1;
  const template = { gridTemplateColumns: `3.75rem repeat(${days.length}, minmax(0, 1fr))` };
  const tone = (w: WorkItem) => (isDone(w) ? 'border bg-card text-muted-foreground line-through' : w.overdue ? 'bg-brand-soft text-foreground shadow-[inset_2px_0_0_var(--brand)]' : 'bg-foreground text-background');
  return (
    <div>
      <div className="grid border-b" style={template}>
        <span />
        {cols.map(({ d, k }) => single ? <span key={k} className="py-2.5 text-[13px] text-muted-foreground">{capitalize(fmtDay(k, now))}</span> : (
          <button key={k} type="button" onClick={() => onDay(d)} aria-label={fmt(d, "EEEE d 'de' MMMM")} className="flex items-center justify-center gap-1.5 py-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
            {fmt(d, 'EEE').replace('.', '')}<span className={cn('grid size-6 place-items-center rounded-full tabular-nums', k === today && 'bg-brand font-medium text-white')}>{fmt(d, 'd')}</span>
          </button>
        ))}
      </div>
      {cols.some((c) => c.all.length) && (
        <div className="grid border-b" style={template}>
          <span className="py-2 pr-2 text-right text-xs text-muted-foreground">Sin hora</span>
          {cols.map((c) => (
            <div key={c.k} className="grid min-w-0 content-start gap-1 border-l p-1">
              {c.all.map((w) => { const I = workIcon(w); return <button key={w.id} type="button" onClick={() => openWork(w)} title={w.title} className={cn('flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs', tone(w))}><I className="size-3 shrink-0" /><span className="truncate">{w.prospect?.name ?? w.title}</span></button>; })}
            </div>
          ))}
        </div>
      )}
      <div ref={box} className="scroll-thin relative max-h-[34rem] overflow-y-auto">
        <div className="grid" style={{ ...template, height: 24 * HOUR }}>
          <div className="relative">{Array.from({ length: 23 }, (_, i) => <span key={i} className="absolute right-2 -translate-y-1/2 text-xs text-muted-foreground tabular-nums" style={{ top: (i + 1) * HOUR }}>{fmtTime(`${i + 1}:00`).replace(':00', '')}</span>)}</div>
          {cols.map((c) => (
            <div key={c.k} className="relative min-w-0 border-l" style={{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR - 1}px, #efefef ${HOUR - 1}px ${HOUR}px)` }}>
              {Array.from({ length: 24 }, (_, h) => <button key={h} type="button" tabIndex={-1} aria-label={`Programar ${fmt(c.d, 'EEEE d')} a las ${fmtTime(`${h}:00`)}`} className="absolute inset-x-0 transition-colors hover:bg-muted/70" style={{ top: h * HOUR, height: HOUR - 1 }} onClick={() => newEvent(c.k, `${String(h).padStart(2, '0')}:00`)} />)}
              {c.k === today && <span aria-hidden className="pointer-events-none absolute inset-x-0 z-10 h-px bg-brand before:absolute before:-top-[3px] before:-left-[3px] before:size-[7px] before:rounded-full before:bg-brand" style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR }} />}
              {c.timed.map(({ w, start, end, lane, of }) => {
                const I = workIcon(w);
                return (
                  <button key={w.id} type="button" onClick={() => openWork(w)} title={`${fmtTime(w.time)} ${w.title}`}
                    className={cn('absolute z-[5] overflow-hidden rounded-md px-2 py-1 text-left text-xs leading-4 transition-opacity hover:opacity-85', tone(w))}
                    style={{ top: (start / 60) * HOUR + 1, height: ((end - start) / 60) * HOUR - 3, left: `calc(${(lane / of) * 100}% + 2px)`, width: `calc(${100 / of}% - 4px)` }}>
                    <span className="flex items-center gap-1.5 font-medium"><I className="size-3 shrink-0" /><span className="truncate">{w.prospect?.name ?? w.title}</span></span>
                    {end - start >= 45 && <span className="block truncate opacity-75">{fmtTime(w.time)} · {w.typeLabel}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Month({ at, today, byDay, onDay }: { at: Date; today: string; byDay: Map<string, WorkItem[]>; onDay: (d: Date) => void }) {
  const first = monday(startOfMonth(at));
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  const rows = days.slice(35).every((d) => !isSameMonth(d, at)) ? 35 : 42;
  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-7 border-b text-center text-[13px] text-muted-foreground">{days.slice(0, 7).map((d) => <span key={+d} className="py-2">{fmt(d, 'EEE').replace('.', '')}</span>)}</div>
      <div className="grid grid-cols-7 gap-px bg-border">
        {days.slice(0, rows).map((d) => {
          const k = ymd(d);
          const xs = byDay.get(k) ?? [];
          const late = xs.some((w) => w.overdue);
          return (
            <div key={k} className={cn('relative min-h-14 bg-card p-1 md:min-h-26 md:p-1.5', !isSameMonth(d, at) && 'bg-background')}>
              <button type="button" onClick={() => onDay(d)} aria-label={`${fmt(d, "EEEE d 'de' MMMM")}: ${xs.length} actividades`} className="absolute inset-0 transition-colors hover:bg-muted/60" />
              <span className={cn('pointer-events-none relative mx-auto grid size-6 place-items-center rounded-full text-[13px] tabular-nums md:mx-0', k === today ? 'bg-brand font-medium text-white' : !isSameMonth(d, at) && 'text-muted-foreground')}>{fmt(d, 'd')}</span>
              {xs.length > 0 && <span className="pointer-events-none relative mt-1 flex justify-center gap-0.5 md:hidden">{xs.slice(0, 3).map((w) => <span key={w.id} className={cn('size-1.5 rounded-full', late && w.overdue ? 'bg-brand' : isDone(w) ? 'bg-[#c4c4c4]' : 'bg-foreground')} />)}</span>}
              <div className="relative mt-1 grid gap-0.5 max-md:hidden">
                {xs.slice(0, 3).map((w) => <button key={w.id} type="button" onClick={() => openWork(w)} title={`${fmtTime(w.time)} ${w.title}`} className={cn('flex min-w-0 items-center gap-1.5 rounded px-1 text-left text-xs leading-5 transition-colors hover:bg-accent', isDone(w) && 'text-muted-foreground line-through')}><span className={cn('size-1.5 shrink-0 rounded-full', w.overdue ? 'bg-brand' : isDone(w) ? 'bg-[#c4c4c4]' : 'bg-foreground')} /><span className="truncate">{w.prospect?.name ?? w.title}</span></button>)}
                {xs.length > 3 && <button type="button" onClick={() => onDay(d)} className="px-1 text-left text-xs text-muted-foreground hover:text-foreground">{xs.length - 3} más</button>}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
