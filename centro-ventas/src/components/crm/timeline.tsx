'use client';

import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { useCrm } from '@/hooks/use-crm';
import { OUTCOME_LABEL } from '@/lib/catalog';
import { capitalize, fmtDay, fmtTime, ymd } from '@/lib/dates';
import { byRecent, deleteActivity, describe, detailOf, updateActivityNotes } from '@/lib/domain';
import { fmtMoney } from '@/lib/format';
import { run, useStore } from '@/lib/store';
import type { Activity } from '@/lib/types';
import { activityIcon } from './bits';

const localTime = (iso: string) => { const d = new Date(iso); return fmtTime(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`); };

/** Historial agrupado por día, lo más reciente arriba. Cada registro admite notas. */
export function Timeline({ items, showProspect, limit = 60 }: { items: Activity[]; showProspect?: boolean; limit?: number }) {
  const { now } = useCrm();
  const [max, setMax] = useState(limit);
  const sorted = useMemo(
    () => [...items].sort(byRecent),
    [items],
  );
  const days = useMemo(() => {
    const m = new Map<string, Activity[]>();
    for (const a of sorted.slice(0, max)) {
      const k = ymd(new Date(a.occurred_at));
      m.set(k, [...(m.get(k) ?? []), a]);
    }
    return [...m];
  }, [sorted, max]);
  return (
    <div className="grid gap-5">
      {days.map(([day, xs]) => (
        <section key={day}>
          <h3 className="mb-1 text-[13px] text-muted-foreground">{capitalize(fmtDay(day, now))}</h3>
          <ol>{xs.map((a, i) => <Entry key={a.id} a={a} showProspect={showProspect} last={i === xs.length - 1} />)}</ol>
        </section>
      ))}
      {sorted.length > max && <Button variant="outline" className="justify-self-center" onClick={() => setMax((n) => n + 100)}>Ver más</Button>}
    </div>
  );
}

function Entry({ a, showProspect, last }: { a: Activity; showProspect?: boolean; last: boolean }) {
  const { byId } = useCrm();
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(a.notes);
  const I = activityIcon(a);
  const p = byId.get(a.prospect_id);
  const extra = [
    a.type === 'llamada' && a.outcome && !['no_contesto', 'numero_incorrecto'].includes(a.outcome) ? OUTCOME_LABEL[a.outcome] : '',
    a.type === 'respuesta' && a.outcome ? (a.outcome === 'interesado' ? 'Le interesa' : 'No le interesa') : '',
    detailOf(a), a.amount ? fmtMoney(a.amount) : '',
  ].filter(Boolean).join(' · ');
  return (
    <li className="group relative flex gap-3 pb-4 last:pb-0">
      {!last && <span aria-hidden className="absolute top-9 bottom-0.5 left-3.5 w-px bg-border" />}
      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border bg-card"><I className="size-3.5" /></span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="text-sm">
          <span className="font-medium">{describe(a)}</span>
          {showProspect && p && <> · <Link href={`/prospecto/?id=${p.id}`} className="underline-offset-4 hover:underline">{p.name}</Link></>}
          {extra && <span className="text-muted-foreground"> · {extra}</span>}
        </p>
        {edit ? (
          <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); void run(updateActivityNotes(a.id, text.trim()), { msg: 'Nota guardada' }); setEdit(false); }}>
            <Textarea autoFocus rows={2} aria-label="Nota" value={text} onChange={(e) => setText(e.target.value)} />
            <div className="flex gap-2"><Button size="sm" type="submit">Guardar nota</Button><Button size="sm" type="button" variant="ghost" onClick={() => setEdit(false)}>Cancelar</Button></div>
          </form>
        ) : (
          a.notes && <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{a.notes}</p>
        )}
      </div>
      <time dateTime={a.occurred_at} className="shrink-0 pt-1 text-xs leading-5 text-muted-foreground tabular-nums">{localTime(a.occurred_at)}</time>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-xs" className="mt-0.5 -ml-1 size-7 text-muted-foreground" aria-label={`Opciones: ${describe(a)}`}><Ellipsis className="size-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => { setText(a.notes); setTimeout(() => setEdit(true), 0); }}><Pencil />{a.notes ? 'Editar nota' : 'Agregar nota'}</DropdownMenuItem>
          {a.type !== 'creado' && a.type !== 'etapa' && a.type !== 'ganado' && (
            <DropdownMenuItem variant="destructive" onSelect={() => void run(deleteActivity(useStore.getState().data, a), { msg: 'Registro eliminado', undo: true })}><Trash2 />Eliminar registro</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
