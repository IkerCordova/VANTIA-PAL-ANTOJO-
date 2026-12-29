'use client';

import { CalendarArrowUp } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { completeWork, openWork, reschedule } from '@/lib/actions';
import { fmtDay, fmtDayTime, plusDays } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type { WorkItem } from '@/lib/work';
import { CheckButton, PriorityIcon, workIcon } from './bits';

/** Un pendiente: se completa con un toque, se abre con otro y desde ahí se llega al prospecto */
export function WorkRow({ w, now, showProspect = true }: { w: WorkItem; now: Date; showProspect?: boolean }) {
  const I = workIcon(w);
  const done = w.kind === 'task' ? w.task.status === 'completada' : w.event.status === 'completado';
  const canceled = w.kind === 'event' && w.event.status === 'cancelado';
  return (
    <li className="group relative flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60 md:px-5">
      {canceled ? <span className="size-5 shrink-0" /> : <CheckButton done={done} label={done ? 'Reabrir' : `Completar: ${w.title}`} onClick={() => (done && w.kind === 'event' ? openWork(w) : completeWork(w))} />}
      <button type="button" onClick={() => openWork(w)} className="min-w-0 flex-1 text-left outline-none after:absolute after:inset-0 focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring">
        <span className={cn('block truncate font-medium', (done || canceled) && 'text-muted-foreground line-through')}>{showProspect && w.prospect ? w.prospect.name : w.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
          <I className="size-3.5 shrink-0" />
          <span className="truncate">{w.kind === 'task' && showProspect && w.prospect ? w.title : w.typeLabel}</span>
          <span aria-hidden>·</span>
          <span className={cn('shrink-0', w.overdue && 'font-medium text-brand')}>{w.date ? fmtDayTime(w.date, w.time, now) : 'Sin fecha'}</span>
          {(w.overdue || w.statusLabel === 'En progreso' || canceled) && <span className={cn('shrink-0 max-sm:hidden', w.overdue && 'text-brand')}>· {w.statusLabel}</span>}
        </span>
      </button>
      <PriorityIcon priority={w.priority} />
      <div className="relative z-10 flex items-center">
        {w.overdue && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Reprogramar: ${w.title}`} title="Reprogramar"><CalendarArrowUp /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {[0, 1, 3, 7].map((n) => <DropdownMenuItem key={n} onSelect={() => void reschedule(w, plusDays(n))}>{n === 7 ? 'En 1 semana' : fmtDay(plusDays(n))}</DropdownMenuItem>)}
              <DropdownMenuItem onSelect={() => openWork(w)}>Otra fecha…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {showProspect && w.prospect && <Button asChild variant="ghost" size="sm" className="-mr-2 text-muted-foreground max-sm:hidden"><Link href={`/prospecto/?id=${w.prospect.id}`}>Ver ficha</Link></Button>}
      </div>
    </li>
  );
}
