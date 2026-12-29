'use client';

import { Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { plusDays } from '@/lib/dates';
import { createEvent, createTask, defaultTitle } from '@/lib/domain';
import type { Suggestion } from '@/lib/insights';
import { ctx, run, saveProfile } from '@/lib/store';
import { openDialog } from '@/lib/ui-store';
import { Card, CardHead, StageIcon } from './bits';

/** El sistema propone; nada se agenda ni se envía hasta que alguien lo toca. */
export function SuggestionRow({ h, compact }: { h: Suggestion; compact?: boolean }) {
  const { settings, now } = useCrm();
  const p = h.prospect;
  const later = () => {
    const today = plusDays(0, now);
    const keep = Object.fromEntries(Object.entries(settings.snoozed).filter(([, d]) => d > today));
    void saveProfile({ settings: { snoozed: { ...keep, [p.id]: plusDays(3, now) } } }, 'Te lo recuerdo en 3 días');
  };
  const act = () => {
    if (h.kind === 'proposal') void run(createTask(ctx(), { title: `Dar seguimiento a la propuesta · ${p.name}`, prospect_id: p.id, due_date: plusDays(1), priority: 'alta' }), { msg: 'Seguimiento creado para mañana', undo: true });
    else if (h.kind === 'retry') void run(createEvent(ctx(), { type: 'llamada', prospect_id: p.id, title: defaultTitle('llamada', p.name), due_date: plusDays(settings.retryDays), priority: p.priority }), { msg: 'Siguiente llamada programada', undo: true });
    else openDialog({ kind: 'event', preset: { type: 'seguimiento', prospect_id: p.id, due_date: plusDays(1) } });
  };
  const label = { proposal: 'Seguimiento mañana', retry: `Llamar en ${settings.retryDays} ${settings.retryDays === 1 ? 'día' : 'días'}`, stale: 'Programar', no_next: 'Programar', stuck: 'Programar' }[h.kind];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
      <div className="flex min-w-0 flex-1 basis-44 items-start gap-2.5">
        {!compact && <StageIcon stage={p.stage} className="mt-1" />}
        <div className="min-w-0">
          {!compact && <Link href={`/prospecto/?id=${p.id}`} className="block truncate font-medium underline-offset-4 hover:underline">{p.name}</Link>}
          <p className="text-[13px] text-muted-foreground">{h.text}</p>
        </div>
      </div>
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={later}>Después</Button>
        <Button size="sm" variant="outline" onClick={act}>{label}</Button>
      </div>
    </li>
  );
}

export function Suggestions() {
  const { hints } = useCrm();
  const [max, setMax] = useState(4);
  if (!hints.length) return null;
  return (
    <Card>
      <CardHead title={<span className="flex items-center gap-2"><Lightbulb className="size-4" />Sugerencias</span>}><span className="text-sm text-muted-foreground tabular-nums">{hints.length}</span></CardHead>
      <ul className="divide-y">{hints.slice(0, max).map((h) => <SuggestionRow key={h.prospect.id} h={h} />)}</ul>
      {hints.length > max && <button type="button" onClick={() => setMax((n) => n + 10)} className="w-full border-t py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground">Ver más</button>}
    </Card>
  );
}
