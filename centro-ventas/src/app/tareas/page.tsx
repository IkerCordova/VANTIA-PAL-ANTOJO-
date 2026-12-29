'use client';

import { ListChecks, Plus } from 'lucide-react';
import { useMemo } from 'react';
import { Card, Empty, Segmented } from '@/components/crm/bits';
import { WorkRow } from '@/components/crm/work-row';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { ymd } from '@/lib/dates';
import { openDialog } from '@/lib/ui-store';
import { byWhen, taskItem, type WorkItem } from '@/lib/work';

type View = 'todas' | 'hoy' | 'proximas' | 'vencidas' | 'completadas';
const EMPTY: Record<View, [string, string]> = {
  todas: ['No hay tareas pendientes', 'Anota lo que tienes que hacer y lígalo a un prospecto para verlo en su ficha.'],
  hoy: ['Nada para hoy', 'Las tareas con fecha de hoy aparecen aquí.'],
  proximas: ['Sin tareas próximas', 'Las tareas con fecha futura aparecen aquí.'],
  vencidas: ['Nada vencido', 'Vas al corriente.'],
  completadas: ['Todavía no completas tareas', 'Lo que termines queda guardado aquí.'],
};

export default function Tasks() {
  const { data, byId, now } = useCrm();
  const [view, setView] = usePersisted<View>('tareas.vista', 'todas');
  const lists = useMemo(() => {
    const today = ymd(now);
    const all = data.tasks.map((t) => taskItem(t, byId.get(t.prospect_id ?? ''), now)) as (WorkItem & { kind: 'task' })[];
    const open = all.filter((w) => w.task.status !== 'completada').sort(byWhen);
    return {
      todas: open,
      hoy: open.filter((w) => w.date === today),
      proximas: open.filter((w) => w.date && w.date > today),
      vencidas: open.filter((w) => w.overdue),
      completadas: all.filter((w) => w.task.status === 'completada').sort((a, b) => (b.task.completed_at ?? '').localeCompare(a.task.completed_at ?? '')).slice(0, 200),
    } satisfies Record<View, WorkItem[]>;
  }, [data.tasks, byId, now]);
  const xs = lists[view];
  const tab = (id: View, label: string) => ({ id, label: <>{label}{id !== 'completadas' && lists[id].length > 0 && <span className={id === 'vencidas' ? 'text-xs font-medium text-brand tabular-nums' : 'text-xs text-muted-foreground tabular-nums'}>{lists[id].length}</span>}</> });
  return (
    <Page title="Tareas" actions={<Button onClick={() => openDialog({ kind: 'task' })}><Plus />Nueva tarea</Button>}>
      <Segmented label="Vista" value={view} onChange={setView} options={[tab('todas', 'Todas'), tab('hoy', 'Hoy'), tab('proximas', 'Próximas'), tab('vencidas', 'Vencidas'), tab('completadas', 'Completadas')]} />
      <Card className="mt-4">
        {xs.length ? <ul className="divide-y">{xs.map((w) => <WorkRow key={w.id} w={w} now={now} />)}</ul> : (
          <Empty icon={ListChecks} title={EMPTY[view][0]} text={EMPTY[view][1]}>{view === 'todas' && <Button onClick={() => openDialog({ kind: 'task' })}>Crear tarea</Button>}</Empty>
        )}
      </Card>
    </Page>
  );
}
