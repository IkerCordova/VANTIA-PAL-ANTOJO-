'use client';

import { Bell, BellOff } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Empty, workIcon } from '@/components/crm/bits';
import { Button } from '@/components/ui/button';
import { dismissLast } from '@/lib/store';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useCrm } from '@/hooks/use-crm';
import { openWork } from '@/lib/actions';
import { fmtDayTime, ymd } from '@/lib/dates';
import { cn } from '@/lib/utils';

export function Notifications({ className }: { className?: string }) {
  const { work, hints, now } = useCrm();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const today = ymd(now);
  const late = work.filter((w) => w.overdue);
  const day = work.filter((w) => !w.overdue && w.date === today);
  const n = late.length + day.length;
  const row = 'flex w-full items-start gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors hover:bg-accent md:py-2';
  const head = 'px-2.5 pt-2.5 pb-1 text-xs text-muted-foreground';
  return (
    <Popover open={open} onOpenChange={(o) => { setOpen(o); if (o) dismissLast(); }}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className={cn('relative', className)} aria-label={`Notificaciones: ${late.length} vencidas, ${day.length} para hoy`}>
          <Bell className="size-5 md:size-4.5" />
          {n > 0 && <span className={cn('absolute top-0.5 right-0.5 min-w-4 rounded-full px-1 text-[10px] leading-4 font-semibold tabular-nums', late.length ? 'bg-brand text-white' : 'bg-foreground text-background max-md:bg-white max-md:text-black')}>{n > 99 ? '99+' : n}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(23rem,calc(100vw-2rem))] p-1.5">
        <div className="scroll-thin max-h-[min(28rem,70dvh)] overflow-y-auto">
          {n + hints.length === 0 && <Empty compact icon={BellOff} title="Todo al día" text="Aquí verás lo vencido, lo de hoy y las oportunidades que se están enfriando." />}
          {([['Vencidas', late], ['Hoy', day]] as const).map(([t, xs]) => xs.length > 0 && (
            <div key={t}>
              <p className={head}>{t}</p>
              {xs.slice(0, 8).map((w) => {
                const I = workIcon(w);
                return (
                  <button key={w.id} type="button" className={row} onClick={() => { setOpen(false); openWork(w); }}>
                    <I className={cn('mt-0.5 size-4 shrink-0', w.overdue ? 'text-brand' : 'text-muted-foreground')} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm">{w.title}</span><span className={cn('block text-xs', w.overdue ? 'text-brand' : 'text-muted-foreground')}>{fmtDayTime(w.date!, w.time, now)}</span></span>
                  </button>
                );
              })}
            </div>
          ))}
          {hints.length > 0 && (
            <div>
              <p className={head}>Sugerencias</p>
              {hints.slice(0, 6).map((h) => (
                <button key={h.prospect.id} type="button" className={row} onClick={() => { setOpen(false); router.push(`/prospecto/?id=${h.prospect.id}`); }}>
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm">{h.prospect.name}</span><span className="block text-xs text-muted-foreground">{h.text}</span></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
