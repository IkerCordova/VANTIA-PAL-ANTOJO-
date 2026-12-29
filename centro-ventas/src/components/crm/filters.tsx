'use client';

import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useCrm } from '@/hooks/use-crm';
import { matchProspect } from '@/components/dialogs/fields';
import { PRIORITIES, STAGES } from '@/lib/catalog';
import { plusDays } from '@/lib/dates';
import { plural } from '@/lib/format';
import type { Prospect } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface Filters { q: string; stage: string; category: string; priority: string; owner: string; date: string }
export const NO_FILTERS: Filters = { q: '', stage: '', category: '', priority: '', owner: '', date: '' };

const DATES: [string, string][] = [
  ['a7', 'Agregados en 7 días'], ['a30', 'Agregados en 30 días'], ['a90', 'Agregados en 90 días'],
  ['m7', 'Con cambios en 7 días'], ['m30', 'Con cambios en 30 días'], ['x30', 'Sin cambios en 30 días'],
];

export function applyFilters(all: Prospect[], f: Filters, now: Date) {
  const since = f.date ? new Date(`${plusDays(-Number(f.date.slice(1)), now)}T00:00:00`).toISOString() : '';
  return all.filter((p) =>
    (!f.q.trim() || matchProspect(p, f.q)) &&
    (!f.stage || p.stage === f.stage) &&
    (!f.category || p.category === f.category) &&
    (!f.priority || p.priority === f.priority) &&
    (!f.owner || p.owner_name === f.owner) &&
    (!f.date || (f.date[0] === 'a' ? p.created_at >= since : f.date[0] === 'm' ? p.updated_at >= since : p.updated_at < since)));
}

export function FilterBar({ f, setF, withStage, count, children }: { f: Filters; setF: (f: Filters) => void; withStage?: boolean; count: number; children?: ReactNode }) {
  const { data } = useCrm();
  const [open, setOpen] = useState(false);
  const uniq = (k: 'category' | 'owner_name', keep: string) => [...new Set([...data.prospects.map((p) => p[k]), keep].filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const categories = useMemo(() => uniq('category', f.category), [data.prospects, f.category]); // eslint-disable-line react-hooks/exhaustive-deps
  const owners = useMemo(() => uniq('owner_name', f.owner), [data.prospects, f.owner]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: keyof Filters) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const active = (['stage', 'category', 'priority', 'owner', 'date'] as const).filter((k) => f[k]).length;
  const sel = (k: keyof Filters, all: string, opts: [string, string][]) => (
    <Select aria-label={all} value={f[k]} onChange={set(k)} wrapClassName="md:w-auto" className={cn('md:max-w-44', f[k] && 'border-foreground font-medium')}><option value="">{all}</option>{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
  );
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 md:max-w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Buscar prospectos" placeholder="Buscar…" className="pl-9" value={f.q} onChange={set('q')} />
        </div>
        <Button variant="outline" className="md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal />Filtros{active > 0 && <span className="grid size-5 place-items-center rounded-full bg-foreground text-xs text-background">{active}</span>}</Button>
        <div className={cn('grid w-full grid-cols-2 gap-2 md:flex md:w-auto md:flex-wrap', !open && 'max-md:hidden')}>
          {withStage && sel('stage', 'Todas las etapas', STAGES.map((s) => [s.id, s.label]))}
          {sel('category', 'Toda categoría', categories.map((c) => [c, c]))}
          {sel('priority', 'Toda prioridad', PRIORITIES.map((x) => [x.id, x.label]))}
          {sel('owner', 'Todo responsable', owners.map((c) => [c, c]))}
          {sel('date', 'Cualquier fecha', DATES)}
        </div>
        {children}
      </div>
      {(active > 0 || f.q) && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><span>{plural(count, 'resultado', 'resultados')}</span><button type="button" className="inline-flex items-center gap-1 py-1 font-medium text-foreground underline-offset-4 hover:underline" onClick={() => setF(NO_FILTERS)}><X className="size-3.5" />Quitar filtros</button></p>
      )}
    </div>
  );
}
