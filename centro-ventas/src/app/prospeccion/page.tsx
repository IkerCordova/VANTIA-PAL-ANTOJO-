'use client';

import { Check, Hourglass, MessageCircle, Phone, PhoneOutgoing } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Card, CardHead, Empty, PriorityIcon, Segmented, StageBadge } from '@/components/crm/bits';
import { CallButton, WaButton } from '@/components/crm/contact';
import { LogForm } from '@/components/dialogs/log-form';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { useCrm } from '@/hooks/use-crm';
import { usePersisted } from '@/hooks/use-persisted';
import { RESULTS } from '@/components/dialogs/prospect-form';
import { ago } from '@/lib/dates';
import { fmtPhone, plural } from '@/lib/format';
import { callQueue, messageQueue, waitingReply, waNumber } from '@/lib/insights';
import { dayProgress } from '@/lib/metrics';
import { openDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';

export default function Prospecting() {
  const { data, work, now } = useCrm();
  const [tab, setTab] = usePersisted<'llamadas' | 'mensajes'>('prospeccion', 'llamadas');
  const calls = useMemo(() => callQueue(data, work, now), [data, work, now]);
  const messages = useMemo(() => messageQueue(data, work, now), [data, work, now]);
  const waiting = useMemo(() => waitingReply(data), [data]);
  const list = tab === 'llamadas' ? calls : messages;
  const [picked, setPicked] = useState<string | null>(null);
  const current = list.find((x) => x.prospect.id === picked) ?? list[0];
  const p = current?.prospect;
  const count = (n: number) => <span className="text-xs text-muted-foreground tabular-nums">{n}</span>;

  return (
    <Page title="Prospección" subtitle="Un negocio a la vez. Llama o escribe, registra cómo salió y pasa al siguiente.">
      <div className="grid gap-4 md:gap-5">
        <Today />
        <Segmented
          label="Canal" value={tab} onChange={(t) => { setTab(t); setPicked(null); }}
          options={[{ id: 'llamadas', label: <><Phone className="size-3.5" />Llamadas {count(calls.length)}</> }, { id: 'mensajes', label: <><MessageCircle className="size-3.5" />Mensajes {count(messages.length)}</> }]}
        />
        {p && current ? (
          <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[1.4fr_1fr]">
            <Card key={p.id} className="animate-in fade-in-0 duration-200">
              <div className="flex items-start gap-3 px-4 pt-4 md:px-6 md:pt-6">
                <div className="min-w-0 flex-1">
                  <p className={cn('text-[13px]', current.due?.overdue ? 'font-medium text-brand' : 'text-muted-foreground')}>{current.reason}</p>
                  <h2 className="mt-0.5 text-xl font-semibold tracking-tight [overflow-wrap:anywhere]"><Link href={`/prospecto/?id=${p.id}`} className="underline-offset-4 hover:underline">{p.name}</Link></h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">{[p.contact_name, p.category, p.city].filter(Boolean).join(' · ')}</p>
                </div>
                <PriorityIcon priority={p.priority} className="mt-1" />
              </div>
              <div className="grid gap-5 p-4 md:p-6 md:pt-5">
                {tab === 'llamadas'
                  ? <CallButton p={p} ask={false} size="lg" className="h-12 text-base" />
                  : <WaButton p={p} ask={false} size="lg" className="h-12 text-base" />}
                <p className="-mt-3 text-center text-sm text-muted-foreground tabular-nums">{fmtPhone(tab === 'llamadas' ? p.phone : waNumber(p))}{p.last_contact_at && ` · último contacto ${ago(p.last_contact_at)}${p.last_contact_result ? ` (${RESULTS[p.last_contact_result] ?? p.last_contact_result})` : ''}`}</p>
                {(p.service || p.notes) && <p className="rounded-lg bg-muted p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{[p.service && `Podría necesitar: ${p.service}`, p.notes].filter(Boolean).join('\n')}</p>}
                <LogForm
                  key={`${p.id}${tab}`} p={p} type={tab === 'llamadas' ? 'llamada' : 'whatsapp'} eventId={current.due?.id} onDone={() => setPicked(null)}
                  submitLabel={tab === 'llamadas' ? (list.length > 1 ? 'Guardar y seguir' : 'Guardar') : 'Ya lo envié'}
                />
              </div>
            </Card>
            <Card>
              <CardHead title="En la lista" hint={plural(list.length, 'negocio pendiente', 'negocios pendientes')} />
              <ul className="scroll-thin max-h-[32rem] divide-y overflow-y-auto">
                {list.slice(0, 200).map((x) => (
                  <li key={x.prospect.id}>
                    <button type="button" aria-current={x === current} onClick={() => { setPicked(x.prospect.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn('flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/60 md:px-5', x === current && 'bg-muted')}>
                      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.prospect.name}</span><span className={cn('block truncate text-[13px]', x.due?.overdue ? 'text-brand' : 'text-muted-foreground')}>{x.reason}{x.prospect.city && ` · ${x.prospect.city}`}</span></span>
                      <PriorityIcon priority={x.prospect.priority} />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        ) : (
          <Card>
            <Empty icon={data.prospects.length ? Check : PhoneOutgoing} title={data.prospects.length ? 'Lista terminada' : 'Tu lista está vacía'} text={data.prospects.length ? 'No quedan negocios por contactar en este canal hoy. Agrega más para seguir prospectando.' : 'Agrega negocios con teléfono y aparecerán aquí, listos para llamar o escribir.'}>
              <Button onClick={() => openDialog({ kind: 'prospect' })}>Agregar prospecto</Button>
              <Button variant="outline" onClick={() => openDialog({ kind: 'import' })}>Importar CSV</Button>
            </Empty>
          </Card>
        )}
        {tab === 'mensajes' && waiting.length > 0 && (
          <Card>
            <CardHead title={<span className="flex items-center gap-2"><Hourglass className="size-4" />Esperando respuesta</span>}>{count(waiting.length)}</CardHead>
            <ul className="divide-y">
              {waiting.slice(0, 100).map(({ prospect: x, since }) => (
                <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 md:px-5">
                  <div className="min-w-0 flex-1 basis-40"><Link href={`/prospecto/?id=${x.id}`} className="block truncate font-medium underline-offset-4 hover:underline">{x.name}</Link><p className="text-[13px] text-muted-foreground">Mensaje enviado {ago(since)}</p></div>
                  <span className="max-md:hidden"><StageBadge stage={x.stage} short /></span>
                  <div className="flex gap-1.5"><WaButton p={x} variant="ghost" size="sm" iconOnly /><Button variant="outline" size="sm" onClick={() => openDialog({ kind: 'log', type: 'respuesta', prospectId: x.id })}>Respondió</Button></div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </Page>
  );
}

function Today() {
  const { data, now, settings } = useCrm();
  const d = dayProgress(data, now);
  const goal = settings.dailyGoal;
  const cells = [
    { n: d.success, l: 'Exitosos', t: 'Alguien contestó o hubo visita' },
    { n: d.replies, l: 'Respuestas', t: 'Te contestaron un mensaje' },
    { n: d.opportunities, l: 'Con interés', t: 'Negocios que mostraron interés: tus oportunidades de hoy' },
  ];
  return (
    <Card className="flex flex-wrap items-center gap-x-8 gap-y-4 px-4 py-4 md:px-6">
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex items-baseline gap-1.5"><span className="text-2xl font-semibold tracking-tight tabular-nums">{d.made}</span><span className="text-sm text-muted-foreground">de {goal} contactos hoy</span></p>
        <div role="progressbar" aria-label="Meta de contactos de hoy" aria-valuenow={Math.min(d.made, goal)} aria-valuemin={0} aria-valuemax={goal} className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.min(100, (d.made / goal) * 100)}%` }} /></div>
      </div>
      <dl className="flex gap-6 max-sm:w-full max-sm:justify-between">
        {cells.map((c) => <div key={c.l} title={c.t} className="flex flex-col-reverse"><dt className="text-[13px] text-muted-foreground">{c.l}</dt><dd className="text-lg font-semibold tabular-nums">{c.n}</dd></div>)}
      </dl>
    </Card>
  );
}
