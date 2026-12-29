'use client';

import type { LucideIcon } from 'lucide-react';
import {
  CalendarCheck, CalendarClock, CalendarX, Check, FileText, Handshake, Mail, MapPin, MessageCircle, MessageSquareReply,
  Phone, PhoneMissed, PhoneOff, Repeat2, StickyNote, Trophy, UserPlus, Users, ArrowRightLeft, ListTodo,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { PRIORITY_LABEL, STAGE, stageIndex } from '@/lib/catalog';
import type { Activity, EventType, Priority, Stage } from '@/lib/types';
import type { WorkItem } from '@/lib/work';
import { cn } from '@/lib/utils';

/** Etapa como avance circular: se lee sin colores y ocupa lo mínimo */
export function StageIcon({ stage, className }: { stage: Stage; className?: string }) {
  const base = cn('size-3.5 shrink-0', className);
  if (stage === 'ganado') {
    return (
      <svg viewBox="0 0 16 16" className={base} aria-hidden>
        <circle cx="8" cy="8" r="7.5" fill="currentColor" />
        <path d="m4.8 8.2 2.2 2.2 4.2-4.6" stroke="#fff" strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (!STAGE[stage].main) {
    const x = stage === 'perdido' || stage === 'no_interesado';
    return (
      <svg viewBox="0 0 16 16" className={cn(base, 'text-muted-foreground')} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
        <circle cx="8" cy="8" r="6.75" strokeDasharray={x ? undefined : '2.2 2.4'} />
        {x ? <path d="m5.8 5.8 4.4 4.4m0-4.4-4.4 4.4" /> : stage === 'recontactar' ? <path d="M8 4.8V8l2 1.4" /> : <path d="M5.6 8h4.8" />}
      </svg>
    );
  }
  const f = stageIndex(stage) / 7;
  const a = 2 * Math.PI * f;
  const r = 4.2;
  return (
    <svg viewBox="0 0 16 16" className={base} aria-hidden>
      <circle cx="8" cy="8" r="6.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      {f > 0 && <path d={`M8 8V${8 - r}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${8 + r * Math.sin(a)} ${8 - r * Math.cos(a)}Z`} fill="currentColor" />}
    </svg>
  );
}

export function StageBadge({ stage, short }: { stage: Stage; short?: boolean }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 text-sm whitespace-nowrap">
      <StageIcon stage={stage} />
      <span className="truncate">{short ? STAGE[stage].short : STAGE[stage].label}</span>
    </span>
  );
}

/** Barras de señal; urgente es lo único en rojo */
export function PriorityIcon({ priority, className }: { priority: Priority; className?: string }) {
  const title = `Prioridad ${PRIORITY_LABEL[priority].toLowerCase()}`;
  if (priority === 'urgente') {
    return (
      <svg viewBox="0 0 16 16" className={cn('size-4 shrink-0 text-brand', className)} role="img" aria-label={title}>
        <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill="currentColor" />
        <path d="M8 4.6v4M8 11.2v.1" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  const n = priority === 'baja' ? 1 : priority === 'media' ? 2 : 3;
  return (
    <svg viewBox="0 0 16 16" className={cn('size-4 shrink-0', className)} role="img" aria-label={title} fill="currentColor">
      {[0, 1, 2].map((i) => <rect key={i} x={2 + i * 4.5} y={10 - i * 3.5} width="3" height={4 + i * 3.5} rx="1" opacity={i < n ? 1 : 0.18} />)}
    </svg>
  );
}

export const EVENT_ICON: Record<EventType, LucideIcon> = {
  llamada: Phone, whatsapp: MessageCircle, seguimiento: Repeat2, visita: MapPin, reunion: Users, propuesta: FileText, cierre: Handshake,
};
export const workIcon = (w: WorkItem): LucideIcon => (w.kind === 'task' ? ListTodo : EVENT_ICON[w.event.type]);

export function activityIcon(a: Pick<Activity, 'type' | 'outcome'>): LucideIcon {
  if (a.type === 'llamada') return a.outcome === 'no_contesto' ? PhoneMissed : a.outcome === 'numero_incorrecto' ? PhoneOff : Phone;
  return ({
    creado: UserPlus, whatsapp: MessageCircle, correo: Mail, respuesta: MessageSquareReply, visita: MapPin, reunion: Users, propuesta: FileText,
    nota: StickyNote, etapa: ArrowRightLeft, programado: CalendarClock, reprogramado: Repeat2, cancelado: CalendarX, completado: CalendarCheck, ganado: Trophy,
  } as const)[a.type];
}

export function Empty({ icon: Icon, title, text, children, compact }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 text-center', compact ? 'py-8' : 'py-16')}>
      <div className="mb-3 grid size-10 place-items-center rounded-full border bg-card text-muted-foreground"><Icon className="size-4.5" /></div>
      <p className="font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-pretty text-muted-foreground">{text}</p>}
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export const Card = ({ className, ...p }: React.ComponentProps<'section'>) => (
  <section className={cn('rounded-xl border bg-card', className)} {...p} />
);
export function CardHead({ title, children, hint }: { title: ReactNode; children?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-3 border-b px-4 py-2.5 md:px-5">
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold tracking-tight">{title}</h2>
        {hint && <p className="text-xs text-pretty text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Chip({ on, children, ...p }: React.ComponentProps<'button'> & { on?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...p}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm whitespace-nowrap transition-colors active:scale-[0.98] disabled:opacity-50 md:h-8',
        on ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-ring',
        p.className,
      )}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { id: T; label: ReactNode }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar flex w-fit max-w-full gap-0.5 overflow-x-auto rounded-lg bg-secondary p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm whitespace-nowrap transition-colors md:h-7',
            value === o.id ? 'bg-card font-medium shadow-[0_1px_2px_rgb(0_0_0/0.08)]' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CheckButton({ done, onClick, label }: { done?: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className="group/check relative z-10 -m-2 grid size-9 shrink-0 place-items-center"
    >
      <span className={cn('grid size-5 place-items-center rounded-full border-[1.5px] transition-colors', done ? 'border-foreground bg-foreground text-background' : 'border-[#b5b5b5] text-transparent group-hover/check:border-foreground group-hover/check:text-foreground')}>
        <Check className="size-3" strokeWidth={3} />
      </span>
    </button>
  );
}

