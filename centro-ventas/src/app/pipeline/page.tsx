'use client';

import {
  DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, pointerWithin, rectIntersection, useDraggable, useDroppable, useSensor, useSensors,
  type CollisionDetection, type DragEndEvent,
} from '@dnd-kit/core';
import { ArrowRightLeft, ChevronLeft, ChevronRight, KanbanSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { memo, useMemo, useRef, useState } from 'react';
import { Chip, Empty, PriorityIcon, StageIcon, workIcon } from '@/components/crm/bits';
import { applyFilters, FilterBar, NO_FILTERS } from '@/components/crm/filters';
import { StageMenu } from '@/components/crm/stage-menu';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { moveStage } from '@/lib/actions';
import { EXTRA_STAGES, isOpen, MAIN_STAGES, priorityRank, type StageInfo } from '@/lib/catalog';
import { ago, fmtDayTime } from '@/lib/dates';
import { fmtMoney, fmtMoneyShort, fmtPhone } from '@/lib/format';
import type { Prospect, Stage } from '@/lib/types';
import { openDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import type { WorkItem } from '@/lib/work';

const collide: CollisionDetection = (a) => { const hit = pointerWithin(a); return hit.length ? hit : rectIntersection(a); };

export default function Pipeline() {
  const { data, next, now } = useCrm();
  const [f, setF] = usePersisted('pipeline.filtros', NO_FILTERS);
  const [extra, setExtra] = usePersisted('pipeline.otros', false);
  const [drag, setDrag] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor),
  );
  const shown = useMemo(() => applyFilters(data.prospects, f, now), [data.prospects, f, now]);
  const cols = useMemo(() => {
    const m = new Map<Stage, Prospect[]>();
    for (const p of shown) m.set(p.stage, [...(m.get(p.stage) ?? []), p]);
    for (const xs of m.values()) xs.sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || b.stage_changed_at.localeCompare(a.stage_changed_at));
    return m;
  }, [shown]);
  const others = EXTRA_STAGES.reduce((n, s) => n + (cols.get(s.id)?.length ?? 0), 0);
  const active = drag ? data.prospects.find((p) => p.id === drag) : undefined;
  const end = (e: DragEndEvent) => {
    setDrag(null);
    const p = data.prospects.find((x) => x.id === e.active.id);
    if (p && e.over) moveStage(p, String(e.over.id).replace('zona:', '') as Stage);
  };
  const scroll = (d: number) => board.current?.scrollBy({ left: d * 580, behavior: 'smooth' });

  if (!data.prospects.length) {
    return (
      <Page title="Pipeline comercial">
        <div className="rounded-xl border bg-card"><Empty icon={KanbanSquare} title="Tu pipeline empieza con un prospecto" text="Agrega negocios y muévelos de etapa arrastrando su tarjeta. Cada movimiento queda en su historial.">
          <Button onClick={() => openDialog({ kind: 'prospect' })}>Agregar prospecto</Button><Button variant="outline" onClick={() => openDialog({ kind: 'import' })}>Importar CSV</Button>
        </Empty></div>
      </Page>
    );
  }
  return (
    <Page wide title="Pipeline comercial" actions={
      <div className="flex gap-1 max-lg:hidden"><Button variant="outline" size="icon" aria-label="Etapas anteriores" onClick={() => scroll(-1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label="Etapas siguientes" onClick={() => scroll(1)}><ChevronRight /></Button></div>
    }>
      <FilterBar f={f} setF={setF} count={shown.length}>
        <Chip on={extra} onClick={() => setExtra(!extra)}>Otros estados{others > 0 && <span className="tabular-nums opacity-60">{others}</span>}</Chip>
      </FilterBar>
      <DndContext sensors={sensors} collisionDetection={collide} onDragStart={(e) => setDrag(String(e.active.id))} onDragEnd={end} onDragCancel={() => setDrag(null)}
        accessibility={{ screenReaderInstructions: { draggable: 'Para mover la tarjeta usa el botón Cambiar etapa.' } }}>
        <div ref={board} className={cn('scroll-thin -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8', !drag && 'max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4')}>
          {[...MAIN_STAGES, ...(extra ? EXTRA_STAGES : [])].map((s) => <Column key={s.id} s={s} items={cols.get(s.id) ?? []} next={next} now={now} />)}
        </div>
        {drag && !extra && (
          <div className="fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 grid grid-cols-2 gap-2 rounded-xl border bg-card p-2 shadow-lg animate-in fade-in-0 slide-in-from-bottom-4 md:bottom-6 md:left-22 md:grid-cols-4 lg:left-66">
            {EXTRA_STAGES.map((s) => <Zone key={s.id} s={s} />)}
          </div>
        )}
        <DragOverlay dropAnimation={null}>{active && <div className="rotate-2 cursor-grabbing"><CardBody p={active} next={next.get(active.id)} now={now} floating /></div>}</DragOverlay>
      </DndContext>
    </Page>
  );
}

function Zone({ s }: { s: StageInfo }) {
  const { setNodeRef, isOver } = useDroppable({ id: `zona:${s.id}` });
  return <div ref={setNodeRef} className={cn('flex h-12 items-center justify-center gap-2 rounded-lg border border-dashed text-sm', isOver && 'border-foreground bg-foreground text-background')}><StageIcon stage={s.id} className={isOver ? 'text-background' : ''} />{s.label}</div>;
}

const STEP = 40;
function Column({ s, items, next, now }: { s: StageInfo; items: Prospect[]; next: Map<string, WorkItem>; now: Date }) {
  const { setNodeRef, isOver } = useDroppable({ id: s.id });
  const [max, setMax] = useState(STEP);
  const total = items.reduce((n, p) => n + p.value, 0);
  return (
    <section ref={setNodeRef} aria-label={s.label} data-stage={s.id} className={cn('flex w-[82vw] max-w-72 shrink-0 snap-start flex-col rounded-xl bg-secondary/70 transition-colors md:w-68', isOver && 'bg-[#e4e4e4]')}>
      <header className="flex h-11 items-center gap-2 px-3 text-sm">
        <StageIcon stage={s.id} /><h2 className="truncate font-medium">{s.label}</h2><span className="text-muted-foreground tabular-nums">{items.length}</span>
        {total > 0 && <span className="ml-auto text-xs text-muted-foreground tabular-nums" title={fmtMoney(total)}>{fmtMoneyShort(total)}</span>}
      </header>
      <div className="scroll-thin flex min-h-28 flex-col gap-2 overflow-y-auto px-2 pb-2 md:max-h-[calc(100dvh-13.5rem)] md:min-h-60">
        {items.slice(0, max).map((p) => <DragCard key={p.id} p={p} next={next.get(p.id)} now={now} />)}
        {items.length > max && <Button variant="ghost" size="sm" onClick={() => setMax((n) => n + STEP)}>Ver {Math.min(STEP, items.length - max)} más</Button>}
      </div>
    </section>
  );
}

const DragCard = memo(function DragCard({ p, next, now }: { p: Prospect; next?: WorkItem; now: Date }) {
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: p.id });
  const router = useRouter();
  // onKeyDown se queda fuera: Enter abre la ficha en lugar de levantar la tarjeta
  const { onKeyDown: _k, ...drag } = (listeners ?? {}) as Record<string, (e: unknown) => void>;
  return (
    <div
      ref={setNodeRef} {...drag} role="link" tabIndex={0} aria-label={p.name} data-card={p.id}
      onClick={() => router.push(`/prospecto/?id=${p.id}`)}
      onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) router.push(`/prospecto/?id=${p.id}`); }}
      onContextMenu={(e) => { if (matchMedia('(pointer: coarse)').matches) e.preventDefault(); }}
      className={cn('cursor-pointer rounded-lg outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring', isDragging && 'opacity-30')}
    >
      <CardBody p={p} next={next} now={now} />
    </div>
  );
});

function CardBody({ p, next, now, floating }: { p: Prospect; next?: WorkItem; now: Date; floating?: boolean }) {
  const I = next && workIcon(next);
  const who = [p.contact_name, p.phone && fmtPhone(p.phone)].filter(Boolean).join(' · ');
  const what = [p.category, p.city].filter(Boolean).join(' · ');
  return (
    <article className={cn('rounded-lg border bg-card p-3 text-[13px] transition-[border-color,box-shadow]', floating ? 'shadow-xl' : 'hover:border-ring')}>
      <div className="flex items-start gap-2">
        <h3 className="min-w-0 flex-1 text-sm leading-5 font-medium [overflow-wrap:anywhere]">{p.name}</h3>
        <PriorityIcon priority={p.priority} className="mt-0.5" />
      </div>
      {what && <p className="truncate text-muted-foreground">{what}</p>}
      {who && <p className="mt-1 truncate">{who}</p>}
      <p className={cn('mt-2 flex items-center gap-1.5', next?.overdue ? 'font-medium text-brand' : !next && 'text-muted-foreground')}>
        {I && next ? <><I className="size-3.5 shrink-0" /><span className="truncate">{next.typeLabel} · {next.date ? fmtDayTime(next.date, next.time, now) : 'Sin fecha'}</span></> : !isOpen(p.stage) ? null : 'Sin próxima actividad'}
      </p>
      <div className="mt-2 flex items-center gap-2 border-t pt-2 text-muted-foreground">
        <span className="font-medium text-foreground tabular-nums">{fmtMoney(p.won_value ?? p.value)}</span>
        <span className="ml-auto truncate text-xs">{p.last_contact_at ? `Contacto ${ago(p.last_contact_at)}` : 'Sin contacto'}</span>
        {!floating && <StageMenu p={p} align="end"><Button variant="ghost" size="icon-xs" className="-my-1 -mr-1.5 size-8 md:size-6" aria-label={`Cambiar etapa de ${p.name}`} title="Cambiar etapa" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}><ArrowRightLeft className="size-3.5" /></Button></StageMenu>}
      </div>
    </article>
  );
}
