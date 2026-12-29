'use client';

import { ArrowDown, ArrowUp, Download, Ellipsis, FileUp, Pencil, Plus, SearchX, Trash2, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Card, Empty, PriorityIcon, StageBadge } from '@/components/crm/bits';
import { CallButton, WaButton } from '@/components/crm/contact';
import { applyFilters, FilterBar, NO_FILTERS } from '@/components/crm/filters';
import { StageMenu } from '@/components/crm/stage-menu';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { isOpen, priorityRank, stageIndex } from '@/lib/catalog';
import { toCsv } from '@/lib/csv';
import { ago, fmtDayTime, ymd } from '@/lib/dates';
import { download } from '@/lib/download';
import { fmtMoney, fmtPhone, plural } from '@/lib/format';
import type { Prospect } from '@/lib/types';
import { openDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import type { WorkItem } from '@/lib/work';

type Sort = 'name' | 'stage' | 'priority' | 'last' | 'next' | 'value' | 'created';
const PAGE = 100;

function sorter(k: Sort, next: Map<string, WorkItem>): (a: Prospect, b: Prospect) => number {
  switch (k) {
    case 'name': return (a, b) => a.name.localeCompare(b.name, 'es');
    case 'stage': return (a, b) => stageIndex(a.stage) - stageIndex(b.stage);
    case 'priority': return (a, b) => priorityRank(a.priority) - priorityRank(b.priority);
    case 'last': return (a, b) => (a.last_contact_at ?? '').localeCompare(b.last_contact_at ?? '');
    case 'next': { const w = (p: Prospect) => { const n = next.get(p.id); return n?.date ? n.date + (n.time ?? '99') : '9999'; }; return (a, b) => w(a).localeCompare(w(b)); }
    case 'value': return (a, b) => a.value - b.value;
    case 'created': return (a, b) => a.created_at.localeCompare(b.created_at);
  }
}

export default function Prospects() {
  const { data, next, now } = useCrm();
  const router = useRouter();
  const [f, setF] = usePersisted('prospectos.filtros', NO_FILTERS);
  const [sort, setSort] = usePersisted<{ k: Sort; desc: boolean }>('prospectos.orden', { k: 'created', desc: true });
  const [max, setMax] = useState(PAGE);
  const rows = useMemo(() => {
    const cmp = sorter(sort.k, next);
    return applyFilters(data.prospects, f, now).sort((a, b) => (sort.desc ? -cmp(a, b) : cmp(a, b)) || b.created_at.localeCompare(a.created_at));
  }, [data.prospects, f, now, sort, next]);
  const exportCsv = () => download(`prospectos-vantia-${ymd()}.csv`, toCsv(rows, next), 'text/csv;charset=utf-8');
  const open = (p: Prospect) => router.push(`/prospecto/?id=${p.id}`);
  const nextText = (p: Prospect) => {
    const n = next.get(p.id);
    return n ? <span className={cn(n.overdue && 'font-medium text-brand')}>{n.typeLabel} · {n.date ? fmtDayTime(n.date, n.time, now) : 'Sin fecha'}</span> : isOpen(p.stage) ? <span className="text-muted-foreground">Sin programar</span> : null;
  };
  const menu = (p: Prospect) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}><Button variant="ghost" size="icon-sm" aria-label={`Opciones de ${p.name}`}><Ellipsis /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => openDialog({ kind: 'prospect', id: p.id })}><Pencil />Editar</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => openDialog({ kind: 'delete-prospect', id: p.id })}><Trash2 />Eliminar</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
  const th = (k: Sort, label: string, cls = '') => (
    <th className={cn('px-3 py-2.5 font-normal', cls)} aria-sort={sort.k === k ? (sort.desc ? 'descending' : 'ascending') : undefined}>
      <button type="button" className={cn('inline-flex items-center gap-1 transition-colors hover:text-foreground', sort.k === k && 'text-foreground')} onClick={() => setSort({ k, desc: sort.k === k ? !sort.desc : k === 'value' || k === 'priority' || k === 'last' })}>{label}{sort.k === k && (sort.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}</button>
    </th>
  );
  return (
    <Page
      title="Prospectos" subtitle={data.prospects.length ? plural(data.prospects.length, 'negocio registrado', 'negocios registrados') : undefined}
      actions={
        <>
          <Button variant="outline" onClick={() => openDialog({ kind: 'import' })}><FileUp />Importar</Button>
          <Button variant="outline" onClick={exportCsv} disabled={!rows.length}><Download />Exportar</Button>
          <Button className="max-md:hidden" onClick={() => openDialog({ kind: 'prospect' })}><Plus />Nuevo</Button>
        </>
      }
    >
      {!data.prospects.length ? (
        <Card><Empty icon={Users} title="Aún no hay prospectos" text="Agrega el primero o trae tu lista de Excel o Google Sheets en un archivo CSV."><Button onClick={() => openDialog({ kind: 'prospect' })}>Agregar prospecto</Button><Button variant="outline" onClick={() => openDialog({ kind: 'import' })}>Importar CSV</Button></Empty></Card>
      ) : (
        <div className="grid gap-4">
          <FilterBar f={f} setF={setF} withStage count={rows.length} />
          <Card className="overflow-hidden">
            {!rows.length && <Empty icon={SearchX} title="Ningún prospecto coincide" text="Prueba con otra búsqueda o quita los filtros."><Button variant="outline" onClick={() => setF(NO_FILTERS)}>Quitar filtros</Button></Empty>}
            {rows.length > 0 && (
              <>
                <table className="w-full table-fixed text-left text-sm max-lg:hidden">
                  <thead className="border-b text-[13px] text-muted-foreground"><tr>
                    {th('name', 'Negocio', 'w-[25%] pl-5')}{th('stage', 'Etapa', 'w-[17%]')}{th('priority', 'Prioridad', 'w-[9%]')}{th('last', 'Último contacto', 'w-[14%]')}{th('next', 'Próxima acción', 'w-[19%]')}{th('value', 'Valor', 'w-[11%] text-right')}<th className="w-14"><span className="sr-only">Opciones</span></th>
                  </tr></thead>
                  <tbody className="divide-y">
                    {rows.slice(0, max).map((p) => (
                      <tr key={p.id} onClick={() => open(p)} className="cursor-pointer transition-colors hover:bg-muted/60">
                        <td className="py-2.5 pr-3 pl-5"><button type="button" className="block max-w-full truncate text-left font-medium underline-offset-4 hover:underline" onClick={(e) => { e.stopPropagation(); open(p); }}>{p.name}</button><p className="truncate text-[13px] text-muted-foreground">{[p.category, p.city].filter(Boolean).join(' · ') || fmtPhone(p.phone)}</p></td>
                        <td className="px-3"><StageMenu p={p}><button type="button" className="-mx-2 max-w-full rounded-md px-2 py-1 transition-colors hover:bg-accent" aria-label={`Cambiar etapa de ${p.name}`}><StageBadge stage={p.stage} /></button></StageMenu></td>
                        <td className="px-3"><PriorityIcon priority={p.priority} /></td>
                        <td className="truncate px-3 text-muted-foreground">{p.last_contact_at ? ago(p.last_contact_at) : 'Sin contacto'}</td>
                        <td className="truncate px-3">{nextText(p)}</td>
                        <td className="px-3 text-right tabular-nums">{fmtMoney(p.value)}</td>
                        <td className="pr-3 text-right">{menu(p)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <ul className="divide-y lg:hidden">
                  {rows.slice(0, max).map((p) => (
                    <li key={p.id} className="relative flex items-center gap-2 py-3 pr-2 pl-4">
                      <button type="button" onClick={() => open(p)} className="min-w-0 flex-1 text-left after:absolute after:inset-0">
                        <span className="flex items-center gap-2"><span className="truncate font-medium">{p.name}</span><PriorityIcon priority={p.priority} className="size-3.5" /></span>
                        <span className="mt-0.5 flex text-[13px] text-muted-foreground"><StageBadge stage={p.stage} short />{p.value > 0 && <span className="ml-2">· {fmtMoney(p.value)}</span>}</span>
                        <span className="mt-0.5 block truncate text-[13px]">{nextText(p)}</span>
                      </button>
                      <div className="relative z-10 flex"><CallButton p={p} iconOnly variant="ghost" size="icon" /><WaButton p={p} iconOnly variant="ghost" size="icon" />{menu(p)}</div>
                    </li>
                  ))}
                </ul>
                {rows.length > max && <div className="border-t p-3 text-center"><Button variant="ghost" onClick={() => setMax((n) => n + PAGE)}>Ver más ({rows.length - max})</Button></div>}
              </>
            )}
          </Card>
        </div>
      )}
    </Page>
  );
}
