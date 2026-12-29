'use client';

import { CalendarPlus, CircleCheck, FileText, History, MessageCircle, Phone, Repeat2, UserPlus, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Card, CardHead, Empty, StageIcon } from '@/components/crm/bits';
import { Suggestions } from '@/components/crm/suggestions';
import { Timeline } from '@/components/crm/timeline';
import { WorkRow } from '@/components/crm/work-row';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { EXTRA_STAGES, MAIN_STAGES } from '@/lib/catalog';
import { capitalize, fmt, fmtDayTime, greeting } from '@/lib/dates';
import { byRecent } from '@/lib/domain';
import { fmtMoney, fmtNum, plural } from '@/lib/format';
import { dashboardMetrics, stageCounts } from '@/lib/metrics';
import { openDialog, type DialogState } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import { groupToday, type WorkItem } from '@/lib/work';

export default function Overview() {
  const { now, name } = useCrm();
  const first = name.trim().split(/\s+/)[0];
  return (
    <Page title={`${greeting(now)}${first ? `, ${first}` : ''}.`} subtitle={<>Este es el estado de tu operación comercial. <span className="whitespace-nowrap">{capitalize(fmt(now, "EEEE d 'de' MMMM 'de' yyyy"))}</span></>}>
      <div className="grid gap-4 md:gap-5">
        <QuickActions />
        <Metrics />
        <div className="grid items-start gap-4 md:gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="grid min-w-0 gap-4 md:gap-5"><Today /><Suggestions /></div>
          <div className="grid min-w-0 gap-4 md:gap-5"><PipelineSummary /><Recent /></div>
        </div>
      </div>
    </Page>
  );
}

const QUICK: { label: string; icon: LucideIcon; d: DialogState }[] = [
  { label: 'Prospecto', icon: UserPlus, d: { kind: 'prospect' } },
  { label: 'Llamada', icon: Phone, d: { kind: 'log', type: 'llamada' } },
  { label: 'WhatsApp', icon: MessageCircle, d: { kind: 'log', type: 'whatsapp' } },
  { label: 'Visita', icon: CalendarPlus, d: { kind: 'event', preset: { type: 'visita' } } },
  { label: 'Seguimiento', icon: Repeat2, d: { kind: 'event', preset: { type: 'seguimiento' } } },
  { label: 'Propuesta', icon: FileText, d: { kind: 'log', type: 'propuesta' } },
];
const VERB: Record<string, string> = { Prospecto: 'Registrar prospecto', Llamada: 'Registrar llamada', WhatsApp: 'Registrar WhatsApp', Visita: 'Programar visita', Seguimiento: 'Crear seguimiento', Propuesta: 'Registrar propuesta' };
function QuickActions() {
  return (
    <div role="group" aria-label="Acciones rápidas" className="grid grid-cols-3 gap-2 md:flex md:flex-wrap">
      {QUICK.map((q) => (
        <Button key={q.label} variant="outline" aria-label={VERB[q.label]} title={VERB[q.label]} onClick={() => openDialog(q.d)} className="max-md:h-14 max-md:flex-col max-md:gap-1 max-md:px-1 max-md:text-xs">
          <q.icon />{q.label}
        </Button>
      ))}
    </div>
  );
}

function Metrics() {
  const { data, work, now } = useCrm();
  const m = useMemo(() => dashboardMetrics(data, work, now), [data, work, now]);
  const cells: { label: string; value: string; sub: string; href: string; alert?: boolean }[] = [
    { label: 'Prospectos', value: fmtNum(m.total), sub: `${fmtNum(m.open)} activos`, href: '/prospectos/' },
    { label: 'Nuevos', value: fmtNum(m.fresh), sub: 'Últimos 7 días', href: '/prospectos/' },
    { label: 'Contactos realizados', value: fmtNum(m.contacts), sub: plural(m.success, 'exitoso', 'exitosos'), href: '/actividad/' },
    { label: 'Seguimientos pendientes', value: fmtNum(m.follow), sub: m.followOverdue ? plural(m.followOverdue, 'vencido', 'vencidos') : 'Ninguno vencido', href: '/agenda/', alert: m.followOverdue > 0 },
    { label: 'Visitas programadas', value: fmtNum(m.visits), sub: m.nextVisit ? `Próxima: ${fmtDayTime(m.nextVisit.date!, m.nextVisit.time, now)}` : 'Sin próximas visitas', href: '/agenda/' },
    { label: 'Propuestas enviadas', value: fmtNum(m.proposals), sub: `${fmtNum(m.negotiating)} por cerrar`, href: '/pipeline/' },
    { label: 'Clientes ganados', value: fmtNum(m.won), sub: `${fmtMoney(m.revenue)} en ingresos`, href: '/estadisticas/' },
    { label: 'Valor de oportunidades', value: fmtMoney(m.value), sub: `${fmtMoney(m.weighted)} según probabilidad`, href: '/estadisticas/' },
  ];
  return (
    <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-4">
      {cells.map((c) => (
        <Link key={c.label} href={c.href} className="min-w-0 bg-card px-4 py-3.5 transition-colors hover:bg-muted/60 md:px-5 md:py-4">
          <p className="truncate text-[13px] text-muted-foreground">{c.label}</p>
          <p className={cn('mt-1 truncate font-semibold tracking-tight tabular-nums', c.value.length > 9 ? 'text-lg leading-8 md:text-2xl' : 'text-2xl')}>{c.value}</p>
          <p className={cn('truncate text-xs', c.alert ? 'font-medium text-brand' : 'text-muted-foreground')}>{c.sub}</p>
        </Link>
      ))}
    </Card>
  );
}

function Today() {
  const { work, now, data } = useCrm();
  const g = useMemo(() => groupToday(work, now), [work, now]);
  const [all, setAll] = useState(false);
  const now_ = g.urgent.length + g.overdue.length + g.today.length;
  const groups: { label: string; items: WorkItem[]; red?: boolean }[] = [
    { label: 'Urgentes', items: g.urgent, red: true }, { label: 'Vencidas', items: g.overdue, red: true }, { label: 'Para hoy', items: g.today }, { label: 'Próximas', items: all ? g.next : g.next.slice(0, 5) },
  ];
  return (
    <Card>
      <CardHead title="Lo que tienes que hacer hoy" hint={now_ ? `${plural(now_, 'pendiente', 'pendientes')}${g.overdue.length ? `, ${plural(g.overdue.length, 'vencido', 'vencidos')}` : ''}` : undefined}>
        <Button variant="ghost" size="sm" asChild><Link href="/agenda/">Agenda</Link></Button>
      </CardHead>
      {!now_ && (
        <Empty compact icon={CircleCheck} title="Nada pendiente para hoy" text={data.prospects.length ? 'Buen momento para contactar negocios nuevos.' : 'Agrega tu primer prospecto para empezar a mover el pipeline.'}>
          {data.prospects.length ? <Button asChild><Link href="/prospeccion/">Empezar a prospectar</Link></Button> : (
            <><Button onClick={() => openDialog({ kind: 'prospect' })}>Agregar prospecto</Button><Button variant="outline" onClick={() => openDialog({ kind: 'import' })}>Importar CSV</Button></>
          )}
        </Empty>
      )}
      {groups.filter((x) => x.items.length).map((x) => (
        <section key={x.label} aria-label={x.label} className="border-t first-of-type:border-t-0">
          <h3 className="flex items-center gap-1.5 px-4 pt-3 pb-1 text-[13px] text-muted-foreground md:px-5">{x.red && <span className="size-1.5 rounded-full bg-brand" />}{x.label}<span className="tabular-nums">{x.label === 'Próximas' ? g.next.length : x.items.length}</span></h3>
          <ul className="pb-1.5">{x.items.map((w) => <WorkRow key={w.id} w={w} now={now} />)}</ul>
        </section>
      ))}
      {!all && g.next.length > 5 && <button type="button" onClick={() => setAll(true)} className="w-full border-t py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground">Ver todas las próximas</button>}
    </Card>
  );
}

function PipelineSummary() {
  const { data } = useCrm();
  const counts = useMemo(() => stageCounts(data), [data]);
  const max = Math.max(1, ...MAIN_STAGES.map((s) => counts.get(s.id)?.count ?? 0));
  const extra = EXTRA_STAGES.filter((s) => counts.get(s.id)?.count);
  return (
    <Card>
      <CardHead title="Pipeline"><Button variant="ghost" size="sm" asChild><Link href="/pipeline/">Abrir</Link></Button></CardHead>
      <ul className="grid gap-0.5 px-2 py-2.5 md:px-3">
        {MAIN_STAGES.map((s) => {
          const c = counts.get(s.id);
          return (
            <li key={s.id} className="grid grid-cols-[1fr_minmax(4rem,6.5rem)_1.75rem] items-center gap-3 rounded-md px-2 py-1.5" title={c ? `${s.label}: ${c.count}, ${fmtMoney(c.value)}` : s.label}>
              <span className="flex min-w-0 items-center gap-2"><StageIcon stage={s.id} /><span className="truncate">{s.label}</span></span>
              <span className="h-2">{c && <span className={cn('block h-full rounded-r-[4px]', s.id === 'ganado' ? 'bg-brand' : 'bg-foreground')} style={{ width: `${Math.max(4, (c.count / max) * 100)}%` }} />}</span>
              <span className={cn('text-right font-medium tabular-nums', !c && 'font-normal text-muted-foreground')}>{c?.count ?? 0}</span>
            </li>
          );
        })}
      </ul>
      {extra.length > 0 && <p className="border-t px-4 py-2.5 text-[13px] text-muted-foreground md:px-5">{extra.map((s) => `${s.label}: ${counts.get(s.id)!.count}`).join(' · ')}</p>}
    </Card>
  );
}

function Recent() {
  const { data } = useCrm();
  const items = useMemo(() => [...data.activities].sort(byRecent).slice(0, 8), [data.activities]);
  return (
    <Card>
      <CardHead title="Actividad reciente"><Button variant="ghost" size="sm" asChild><Link href="/actividad/">Ver todo</Link></Button></CardHead>
      {items.length ? <div className="p-4 md:p-5"><Timeline items={items} showProspect /></div> : <Empty compact icon={History} title="Sin movimientos todavía" text="Cada llamada, mensaje y cambio de etapa aparecerá aquí." />}
    </Card>
  );
}
