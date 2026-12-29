'use client';

import { ChartNoAxesColumn } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { Columns, HBars, Legend, type Series } from '@/components/charts/charts';
import { Card, CardHead, Empty, Segmented, StageIcon } from '@/components/crm/bits';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { isOpen, STAGES } from '@/lib/catalog';
import { fmt, plusDays, ymd } from '@/lib/dates';
import { fmtMoney, fmtMoneyShort, fmtNum, fmtPct, plural } from '@/lib/format';
import { analytics, resolveRange, stageCounts, type RangeId } from '@/lib/metrics';
import { openDialog } from '@/lib/ui-store';
import { addDays } from 'date-fns';

const RANGES: { id: RangeId; label: string }[] = [{ id: '7d', label: '7 días' }, { id: '30d', label: '30 días' }, { id: '90d', label: '90 días' }, { id: 'year', label: 'Este año' }, { id: 'custom', label: 'Personalizado' }];
const INK = '#0a0a0a';
const RED = '#e4002b';

export default function Stats() {
  const { data, now } = useCrm();
  const [sel, setSel] = usePersisted<{ id: RangeId; from: string; to: string }>('estadisticas.periodo', { id: '30d', from: '', to: '' });
  const today = ymd(now);
  const from = sel.from || plusDays(-29, now);
  const to = sel.to || today;
  const range = useMemo(() => resolveRange(sel.id, new Date(`${today}T12:00:00`), { from, to }), [sel.id, today, from, to]);
  const a = useMemo(() => analytics(data, range), [data, range]);
  const stages = useMemo(() => stageCounts(data), [data]);
  const open = STAGES.filter((s) => isOpen(s.id) && (s.main || stages.get(s.id)));
  const pipeline = open.reduce((n, s) => n + (stages.get(s.id)?.value ?? 0), 0);
  const labels = a.buckets.map((b) => b.label);
  const full = a.buckets.map((b) => b.full);
  const per = { day: 'por día', week: 'por semana', month: 'por mes' }[a.unit];
  const contact: Series[] = [{ name: 'Llamadas', color: INK, values: a.callsBy }, { name: 'Mensajes', color: RED, values: a.messagesBy }];

  return (
    <Page title="Estadísticas" subtitle={`${fmt(range.from, "d 'de' MMMM yyyy")} al ${fmt(addDays(range.to, -1), "d 'de' MMMM yyyy")}`}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Segmented label="Periodo" value={sel.id} onChange={(id) => setSel({ ...sel, id })} options={RANGES} />
        {sel.id === 'custom' && <div className="flex items-center gap-2"><Input type="date" aria-label="Desde" value={from} onChange={(e) => setSel({ ...sel, from: e.target.value })} /><span className="text-sm text-muted-foreground">a</span><Input type="date" aria-label="Hasta" value={to} onChange={(e) => setSel({ ...sel, to: e.target.value })} /></div>}
      </div>
      {!data.prospects.length ? (
        <Card><Empty icon={ChartNoAxesColumn} title="Todavía no hay nada que medir" text="Los números salen de tus registros. Agrega prospectos y registra contactos para ver tu avance."><Button onClick={() => openDialog({ kind: 'prospect' })}>Agregar prospecto</Button></Empty></Card>
      ) : (
        <div className="grid gap-4 md:gap-5">
          <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border lg:grid-cols-5">
            <Tile label="Llamadas realizadas" value={fmtNum(a.calls)} sub={`${plural(a.callsAnswered, 'contestada', 'contestadas')}${a.answerRate === null ? '' : `, ${fmtPct(a.answerRate)}`}`} />
            <Tile label="Mensajes enviados" value={fmtNum(a.messages)} sub="WhatsApp y correo" />
            <Tile label="Respuestas obtenidas" value={fmtNum(a.replies)} sub="A tus mensajes" />
            <Tile label="Visitas concretadas" value={fmtNum(a.visits)} sub="Visitas y reuniones" />
            <Tile label="Propuestas enviadas" value={fmtNum(a.proposals)} sub="Negocios con propuesta" />
            <Tile label="Clientes cerrados" value={fmtNum(a.won)} sub="En el periodo" />
            <Tile label="Tasa de conversión" value={fmtPct(a.conversion)} sub="Ganados de los contactados" />
            <Tile label="Ingresos ganados" value={fmtMoney(a.revenue)} sub="En el periodo" />
            <Tile label="Pipeline actual" value={fmtMoney(pipeline)} sub="Valor potencial abierto" />
            <Tile label="Prospectos agregados" value={fmtNum(a.added)} sub="En el periodo" />
          </Card>
          <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-2">
            <Chart title={`Prospectos agregados ${per}`} empty={!a.added && 'No agregaste prospectos en este periodo.'}>
              <Columns label={`Prospectos agregados ${per}`} labels={labels} full={full} series={[{ name: 'Prospectos', color: INK, values: a.addedBy }]} />
            </Chart>
            <Chart title={`Llamadas y mensajes ${per}`} extra={<Legend series={contact} />} empty={!(a.calls + a.messages) && 'Sin llamadas ni mensajes en este periodo.'}>
              <Columns label={`Llamadas y mensajes ${per}`} labels={labels} full={full} series={contact} />
            </Chart>
            <Chart title="Embudo de conversión" hint="Negocios distintos, y qué parte pasó del paso anterior" empty={!a.funnel[0].count && 'Aún no contactas negocios en este periodo.'}>
              <HBars rows={a.funnel.map((f, i) => ({ key: f.label, label: f.label, value: f.count, text: fmtNum(f.count), note: f.rate === null ? undefined : fmtPct(f.rate), color: i === a.funnel.length - 1 ? RED : INK }))} />
            </Chart>
            <Chart title={`Ingresos ganados ${per}`} empty={!a.revenue && 'Sin ingresos registrados en este periodo.'}>
              <Columns integer={false} label={`Ingresos ganados ${per}`} labels={labels} full={full} fmt={fmtMoney} fmtAxis={fmtMoneyShort} series={[{ name: 'Ingresos', color: RED, values: a.revenueBy }]} />
            </Chart>
            <Chart title="Valor del pipeline por etapa" hint="Hoy, sin importar el periodo" className="lg:col-span-2" empty={!pipeline && 'Agrega el valor potencial a tus prospectos para ver dónde está el dinero.'}>
              <HBars rows={open.map((s) => { const c = stages.get(s.id); return { key: s.id, label: <span className="inline-flex items-center gap-2"><StageIcon stage={s.id} />{s.label}</span>, value: c?.value ?? 0, text: fmtMoney(c?.value ?? 0), note: c ? plural(c.count, 'negocio', 'negocios') : undefined }; })} />
            </Chart>
          </div>
        </div>
      )}
    </Page>
  );
}

const Tile = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <div className="min-w-0 bg-card px-4 py-3.5 md:px-5"><p className="truncate text-[13px] text-muted-foreground">{label}</p><p className="mt-1 truncate text-xl font-semibold tracking-tight tabular-nums">{value}</p><p className="truncate text-xs text-muted-foreground">{sub}</p></div>
);
const Chart = ({ title, hint, extra, empty, className, children }: { title: string; hint?: string; extra?: ReactNode; empty: string | false; className?: string; children: ReactNode }) => (
  <Card className={className}><CardHead title={title} hint={hint}>{!empty && extra}</CardHead><div className="p-4 md:p-5">{empty ? <p className="grid min-h-40 place-items-center text-center text-sm text-muted-foreground">{empty}</p> : children}</div></Card>
);
