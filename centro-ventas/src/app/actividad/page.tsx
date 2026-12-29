'use client';

import { History, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Card, Empty, Segmented } from '@/components/crm/bits';
import { Timeline } from '@/components/crm/timeline';
import { matchProspect } from '@/components/dialogs/fields';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { norm } from '@/lib/format';
import type { ActivityType } from '@/lib/types';
import { openDialog } from '@/lib/ui-store';

const GROUPS = {
  todo: { label: 'Todo', types: null },
  llamadas: { label: 'Llamadas', types: ['llamada'] },
  mensajes: { label: 'Mensajes', types: ['whatsapp', 'correo', 'respuesta'] },
  visitas: { label: 'Visitas', types: ['visita', 'reunion'] },
  ventas: { label: 'Propuestas y cierres', types: ['propuesta', 'ganado'] },
  etapas: { label: 'Etapas', types: ['etapa', 'ganado'] },
  notas: { label: 'Notas', types: ['nota'] },
} satisfies Record<string, { label: string; types: ActivityType[] | null }>;
type G = keyof typeof GROUPS;

export default function ActivityPage() {
  const { data, byId } = useCrm();
  const [g, setG] = usePersisted<G>('actividad.tipo', 'todo');
  const [q, setQ] = useState('');
  const items = useMemo(() => {
    const types = (GROUPS[g] ?? GROUPS.todo).types as ActivityType[] | null;
    return data.activities.filter((a) => {
      if (types && !types.includes(a.type)) return false;
      if (!q.trim()) return true;
      const p = byId.get(a.prospect_id);
      return (!!p && matchProspect(p, q)) || norm(`${a.notes} ${a.detail}`).includes(norm(q));
    });
  }, [data.activities, byId, g, q]);
  return (
    <Page title="Actividad" subtitle="Todo lo que ha pasado con tus prospectos, en orden.">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented label="Tipo de actividad" value={g} onChange={setG} options={(Object.keys(GROUPS) as G[]).map((id) => ({ id, label: GROUPS[id].label }))} />
        <div className="relative w-full md:ml-auto md:w-60"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input type="search" aria-label="Buscar en la actividad" placeholder="Negocio o nota…" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      <Card>
        {items.length ? <div className="p-4 md:p-6"><Timeline key={g + q} items={items} showProspect /></div> : (
          <Empty icon={History} title={data.activities.length ? 'Nada con esos filtros' : 'Sin movimientos todavía'} text={data.activities.length ? undefined : 'Registra una llamada o un mensaje y quedará aquí con su fecha y sus notas.'}>
            {data.activities.length ? <Button variant="outline" onClick={() => { setG('todo'); setQ(''); }}>Ver todo</Button> : <Button onClick={() => openDialog({ kind: 'log', type: 'llamada' })}>Registrar llamada</Button>}
          </Empty>
        )}
      </Card>
    </Page>
  );
}
