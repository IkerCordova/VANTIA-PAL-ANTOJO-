'use client';

import {
  ArrowLeft, AtSign, Building2, CalendarPlus, ChevronDown, Ellipsis, ExternalLink, FileText, Globe, ListPlus, Mail, MapPin, MessageCircle,
  MessageSquareReply, Pencil, Phone, Repeat2, StickyNote, Trash2, UserX, Users, type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, type ReactNode } from 'react';
import { Card, CardHead, Empty, PriorityIcon, StageIcon } from '@/components/crm/bits';
import { CallButton, MailButton, WaButton } from '@/components/crm/contact';
import { StageMenu } from '@/components/crm/stage-menu';
import { SuggestionRow } from '@/components/crm/suggestions';
import { Timeline } from '@/components/crm/timeline';
import { WorkRow } from '@/components/crm/work-row';
import { RESULTS } from '@/components/dialogs/prospect-form';
import { Page } from '@/components/shell/shell';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useCrm } from '@/hooks/use-crm';
import { PRIORITIES, PRIORITY_LABEL, STAGE } from '@/lib/catalog';
import { ago, capitalize, fmt, fmtDay, ymd } from '@/lib/dates';
import { updateProspect } from '@/lib/domain';
import { fmtMoney, fmtPhone, socialHref, webHref } from '@/lib/format';
import { ctx, run } from '@/lib/store';
import type { Prospect } from '@/lib/types';
import { openDialog, type DialogState } from '@/lib/ui-store';
import { cn } from '@/lib/utils';

export default function ProspectPage() {
  return <Suspense><Detail /></Suspense>;
}

function Detail() {
  const id = useSearchParams().get('id') ?? '';
  const { byId, data, work, hints, now } = useCrm();
  const p = byId.get(id);
  const activities = useMemo(() => data.activities.filter((a) => a.prospect_id === id), [data.activities, id]);
  if (!p) {
    return <Page title="Prospecto"><Card><Empty icon={UserX} title="Este prospecto ya no está" text="Puede que se haya eliminado."><Button asChild><Link href="/prospectos/">Ver prospectos</Link></Button></Empty></Card></Page>;
  }
  const mine = work.filter((w) => w.prospect?.id === id);
  const hint = hints.find((h) => h.prospect.id === id);
  const register: { label: string; icon: LucideIcon; d: DialogState }[] = [
    { label: 'Llamada', icon: Phone, d: { kind: 'log', type: 'llamada', prospectId: id } },
    { label: 'WhatsApp enviado', icon: MessageCircle, d: { kind: 'log', type: 'whatsapp', prospectId: id } },
    { label: 'Respuesta recibida', icon: MessageSquareReply, d: { kind: 'log', type: 'respuesta', prospectId: id } },
    { label: 'Visita realizada', icon: MapPin, d: { kind: 'log', type: 'visita', prospectId: id } },
    { label: 'Reunión realizada', icon: Users, d: { kind: 'log', type: 'reunion', prospectId: id } },
    { label: 'Propuesta enviada', icon: FileText, d: { kind: 'log', type: 'propuesta', prospectId: id } },
    { label: 'Nota', icon: StickyNote, d: { kind: 'log', type: 'nota', prospectId: id } },
  ];
  return (
    <Page
      title={p.name}
      subtitle={[p.category, p.city].filter(Boolean).join(' · ') || undefined}
      actions={
        <>
          <Button variant="outline" onClick={() => openDialog({ kind: 'prospect', id })}><Pencil />Editar</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="Más opciones"><Ellipsis /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => openDialog({ kind: 'task', preset: { prospect_id: id } })}><ListPlus />Crear tarea</DropdownMenuItem>
              <DropdownMenuItem asChild><Link href="/prospectos/"><ArrowLeft />Volver a la lista</Link></DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => openDialog({ kind: 'delete-prospect', id })}><Trash2 />Eliminar</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      }
    >
      <div className="mb-4 grid gap-4 md:mb-5">
        <div className="grid grid-cols-3 gap-2 max-md:[&>*]:gap-1.5 max-md:[&>*]:px-1.5! max-md:[&>*]:text-[13px] md:flex md:flex-wrap">
          <CallButton p={p} />
          <WaButton p={p} variant="outline" />
          <MailButton p={p} variant="outline" />
          <Button variant="outline" onClick={() => openDialog({ kind: 'event', preset: { type: 'visita', prospect_id: id } })}><CalendarPlus />Visita</Button>
          <Button variant="outline" onClick={() => openDialog({ kind: 'event', preset: { type: 'seguimiento', prospect_id: id } })}><Repeat2 /><span className="truncate">Seguimiento</span></Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline">Registrar<ChevronDown /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">{register.map((r) => <DropdownMenuItem key={r.label} onSelect={() => openDialog(r.d)}><r.icon />{r.label}</DropdownMenuItem>)}</DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Card className="grid grid-cols-2 gap-px overflow-hidden bg-border md:grid-cols-4">
          <Stat label="Etapa" sub={`Desde ${ago(p.stage_changed_at)}`}>
            <StageMenu p={p}><button type="button" aria-label="Cambiar etapa" className="-mx-2 flex max-w-full items-center gap-2 rounded-md px-2 py-0.5 font-semibold transition-colors hover:bg-accent"><StageIcon stage={p.stage} /><span className="truncate max-md:hidden">{STAGE[p.stage].label}</span><span className="truncate md:hidden">{STAGE[p.stage].short}</span><ChevronDown className="size-3.5 shrink-0 text-muted-foreground" /></button></StageMenu>
          </Stat>
          <Stat label="Prioridad" sub={p.owner_name ? `Responsable: ${p.owner_name}` : 'Sin responsable'}>
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Cambiar prioridad" className="-mx-2 flex items-center gap-2 rounded-md px-2 py-0.5 font-semibold transition-colors hover:bg-accent"><PriorityIcon priority={p.priority} />{PRIORITY_LABEL[p.priority]}<ChevronDown className="size-3.5 text-muted-foreground" /></DropdownMenuTrigger>
              <DropdownMenuContent align="start">{PRIORITIES.map((x) => <DropdownMenuItem key={x.id} onSelect={() => void run(updateProspect(ctx(), p, { priority: x.id }), { msg: `Prioridad ${x.label.toLowerCase()}`, undo: true })}><PriorityIcon priority={x.id} />{x.label}</DropdownMenuItem>)}</DropdownMenuContent>
            </DropdownMenu>
          </Stat>
          {p.stage === 'ganado' ? (
            <Stat label="Proyecto ganado" sub={p.won_at ? fmt(p.won_at, "d 'de' MMMM yyyy") : ''}><button type="button" className="-mx-2 rounded-md px-2 py-0.5 font-semibold tabular-nums transition-colors hover:bg-accent" onClick={() => openDialog({ kind: 'won', id })}>{fmtMoney(p.won_value ?? 0)}</button></Stat>
          ) : (
            <Stat label="Valor potencial" sub={`${p.probability}% de probabilidad`}><span className="font-semibold tabular-nums">{fmtMoney(p.value)}</span></Stat>
          )}
          <Stat label="Último contacto" sub={p.last_contact_result ? RESULTS[p.last_contact_result] ?? p.last_contact_result : 'Todavía no lo contactas'}><span className="font-semibold">{p.last_contact_at ? capitalize(fmtDay(ymd(new Date(p.last_contact_at)), now)) : 'Ninguno'}</span></Stat>
        </Card>
      </div>

      <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[1.55fr_1fr]">
        <div className="grid min-w-0 gap-4 md:gap-5">
          <Card>
            <CardHead title="Próximos pasos"><Button variant="ghost" size="sm" onClick={() => openDialog({ kind: 'task', preset: { prospect_id: id } })}><ListPlus />Tarea</Button></CardHead>
            {hint && <ul className={cn(mine.length && 'border-b')}><SuggestionRow h={hint} compact /></ul>}
            {mine.length ? <ul className="py-1.5">{mine.map((w) => <WorkRow key={w.id} w={w} now={now} showProspect={false} />)}</ul> : !hint && <p className="px-4 py-5 text-sm text-muted-foreground md:px-5">Nada programado.</p>}
          </Card>
          <Card>
            <CardHead title="Historial"><Button variant="ghost" size="sm" onClick={() => openDialog({ kind: 'log', type: 'nota', prospectId: id })}><StickyNote />Nota</Button></CardHead>
            <div className="p-4 md:p-5"><Timeline items={activities} /></div>
          </Card>
        </div>
        <div className="grid min-w-0 gap-4 md:gap-5">
          <Card>
            <CardHead title="Contacto" />
            <dl className="grid gap-3 p-4 text-sm md:p-5">
              <Info icon={Users} label="Encargado">{p.contact_name}</Info>
              <Info icon={Phone} label="Teléfono">{p.phone && <>{fmtPhone(p.phone)}{p.phone_invalid && <span className="ml-2 text-brand">Número incorrecto</span>}</>}</Info>
              <Info icon={MessageCircle} label="WhatsApp">{p.whatsapp && fmtPhone(p.whatsapp)}</Info>
              <Info icon={Mail} label="Correo">{p.email}</Info>
              <Info icon={MapPin} label="Dirección">{p.address && <Out href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([p.address, p.city].filter(Boolean).join(', '))}`}>{p.address}</Out>}</Info>
              <Info icon={Globe} label="Sitio web">{p.website && <Out href={webHref(p.website)}>{p.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</Out>}</Info>
              <Info icon={AtSign} label="Instagram">{p.instagram && <Out href={socialHref(p.instagram, 'instagram.com')}>{p.instagram.replace(/^https?:\/\/(www\.)?instagram\.com\//, '@').replace(/\/$/, '')}</Out>}</Info>
              <Info icon={Building2} label="Facebook">{p.facebook && <Out href={socialHref(p.facebook, 'facebook.com')}>{p.facebook.replace(/^https?:\/\/(www\.)?/, '')}</Out>}</Info>
              {!CONTACT.some((k) => p[k]) && <p className="text-muted-foreground">Sin datos de contacto. <button type="button" className="font-medium text-foreground underline underline-offset-4" onClick={() => openDialog({ kind: 'prospect', id })}>Agregar</button></p>}
            </dl>
          </Card>
          <Card>
            <CardHead title="Negocio" />
            <dl className="grid gap-3 p-4 text-sm md:p-5">
              <Row label="Servicio">{p.service}</Row>
              <Row label="Fuente">{p.source}</Row>
              <Row label="Primer contacto">{p.first_contact_at && `${fmt(p.first_contact_at, "d MMM yyyy").replace('.', '')}${p.first_contact_channel ? `, ${p.first_contact_channel}` : ''}`}</Row>
              <Row label="Agregado">{fmt(p.created_at, 'd MMM yyyy').replace('.', '')}</Row>
              {p.description && <p className="border-t pt-3 whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">{p.description}</p>}
            </dl>
          </Card>
          <Card>
            <CardHead title="Notas internas"><Button variant="ghost" size="sm" onClick={() => openDialog({ kind: 'prospect', id })}><Pencil />Editar</Button></CardHead>
            <p className={cn('p-4 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] md:p-5', !p.notes && 'text-muted-foreground')}>{p.notes || 'Sin notas.'}</p>
          </Card>
        </div>
      </div>
    </Page>
  );
}

const CONTACT: (keyof Prospect)[] = ['contact_name', 'phone', 'whatsapp', 'email', 'address', 'website', 'instagram', 'facebook'];

const Stat = ({ label, sub, children }: { label: string; sub: string; children: ReactNode }) => (
  <div className="min-w-0 bg-card px-4 py-3 md:px-5"><p className="text-[13px] text-muted-foreground">{label}</p><div className="mt-0.5 text-[15px]">{children}</div><p className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</p></div>
);
const Info = ({ icon: I, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) =>
  children ? <div className="flex items-start gap-3"><dt><I className="mt-0.5 size-4 text-muted-foreground" aria-hidden /><span className="sr-only">{label}</span></dt><dd className="min-w-0 [overflow-wrap:anywhere]">{children}</dd></div> : null;
const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex justify-between gap-4"><dt className="shrink-0 text-muted-foreground">{label}</dt><dd className="text-right [overflow-wrap:anywhere]">{children || <span className="text-muted-foreground">Sin dato</span>}</dd></div>
);
const Out = ({ href, children }: { href: string; children: ReactNode }) =>
  href ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-baseline gap-1 underline decoration-border underline-offset-4 hover:decoration-foreground">{children}<ExternalLink className="size-3 shrink-0 self-center text-muted-foreground" /></a> : <>{children}</>;
