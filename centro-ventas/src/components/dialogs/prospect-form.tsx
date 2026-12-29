'use client';

import { ChevronDown, TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCrm } from '@/hooks/use-crm';
import { CATEGORIES, CHANNELS, EVENT_TYPES, OUTCOME_LABEL, PRIORITIES, SERVICES, SOURCES, STAGE, STAGES } from '@/lib/catalog';
import { ymd } from '@/lib/dates';
import * as d from '@/lib/domain';
import { duplicateIndex } from '@/lib/duplicates';
import { validPhone, webHref } from '@/lib/format';
import { ctx, run } from '@/lib/store';
import type { EventType, Op, Priority, Prospect, Stage } from '@/lib/types';
import { closeDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import { Field } from './fields';

const text = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`);
const phone = text(40).refine((s) => !s || validPhone(s), 'Escribe 10 dígitos, o el número con lada internacional');
const schema = z.object({
  name: text(160).min(1, 'Escribe el nombre del negocio'),
  contact_name: text(160), category: text(80), description: text(2000), city: text(120), address: text(300),
  website: text(300).refine((s) => !s || !!webHref(s), 'Esa dirección web no es válida'),
  instagram: text(300), facebook: text(300), phone, whatsapp: phone,
  email: text(200).refine((s) => !s || /^\S+@\S+\.\S+$/.test(s), 'Ese correo no es válido'),
  source: text(80), service: text(160), owner_name: text(120), notes: text(5000),
  value: z.string().transform((s) => Number(s.replace(/[$,\s]/g, '') || 0)).refine((n) => Number.isFinite(n) && n >= 0 && n < 1e10, 'Escribe un monto válido'),
  probability: z.string().transform((s) => Number(s || 0)).refine((n) => Number.isInteger(n) && n >= 0 && n <= 100, 'De 0 a 100'),
});

const TEXTS = ['name', 'contact_name', 'category', 'description', 'city', 'address', 'website', 'instagram', 'facebook', 'phone', 'whatsapp', 'email', 'source', 'service', 'owner_name', 'notes'] as const;
const dateOf = (iso: string | null) => (iso ? ymd(new Date(iso)) : '');

export function ProspectDialog({ id, initialName }: { id?: string; initialName?: string }) {
  const { data, byId, next, name: me } = useCrm();
  const router = useRouter();
  const p = id ? byId.get(id) : undefined;
  const upcoming = id ? next.get(id) : undefined;
  const nextEvent = upcoming?.kind === 'event' ? upcoming.event : undefined;

  const [f, setF] = useState(() => {
    const last = data.prospects.reduce<Prospect | null>((a, b) => (!a || b.created_at > a.created_at ? b : a), null);
    const t = Object.fromEntries(TEXTS.map((k) => [k, p?.[k] ?? ''])) as Record<(typeof TEXTS)[number], string>;
    if (!p) {
      t.name = initialName ?? '';
      t.city = last?.city ?? '';
      t.owner_name = me;
    }
    return {
      ...t,
      stage: (p?.stage ?? 'por_prospectar') as Stage,
      priority: (p?.priority ?? 'media') as Priority,
      value: p?.value ? String(p.value) : '',
      probability: String(p?.probability ?? STAGE.por_prospectar.probability),
      first_contact: dateOf(p?.first_contact_at ?? null),
      first_channel: p?.first_contact_channel ?? '',
      last_contact: dateOf(p?.last_contact_at ?? null),
      last_result: p?.last_contact_result ?? '',
      next_type: (nextEvent?.type ?? 'llamada') as EventType,
      next_date: nextEvent?.due_date ?? '',
      next_time: nextEvent?.due_time ?? '',
    };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [more, setMore] = useState(!!p);
  const [allowDup, setAllowDup] = useState(false);
  const [busy, setBusy] = useState(false);
  const index = useMemo(() => duplicateIndex(data.prospects), [data.prospects]);
  const dup = index.find({ id, name: f.name, phone: f.phone, whatsapp: f.whatsapp, email: f.email });
  const blocked = !!dup && !allowDup && !p;

  const up = (k: keyof typeof f) => (e: { target: { value: string } }) => {
    const v = e.target.value;
    setF((s) => {
      const n = { ...s, [k]: v };
      if (k === 'stage' && s.probability === String(STAGE[s.stage].probability)) n.probability = String(STAGE[v as Stage].probability);
      return n;
    });
    setErrors(({ [k]: _gone, ...rest }) => rest);
  };
  const input = (k: keyof typeof f, props: React.ComponentProps<typeof Input> = {}) => <Input value={f[k]} onChange={up(k)} autoComplete="off" {...props} />;

  async function save() {
    const r = schema.safeParse(f);
    if (!r.success) {
      const e: Record<string, string> = {};
      for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
      setErrors(e);
      if (Object.keys(e).some((k) => !['name', 'phone'].includes(k))) setMore(true);
      return;
    }
    if (blocked) return;
    setBusy(true);
    const c = ctx();
    // Se conserva la hora original si no cambió el día
    const at = (day: string, prev: string | null) => (!day ? null : dateOf(prev) === day ? prev : new Date(`${day}T12:00:00`).toISOString());
    const fields = {
      ...r.data, stage: f.stage, priority: f.priority,
      first_contact_at: at(f.first_contact, p?.first_contact_at ?? null), first_contact_channel: f.first_channel || null,
      last_contact_at: at(f.last_contact, p?.last_contact_at ?? null), last_contact_result: f.last_result || null,
    };
    let ops: Op[];
    let target = id;
    if (p) ops = d.updateProspect(c, p, fields);
    else {
      const made = d.createProspect(c, fields);
      ops = made.ops;
      target = made.prospect.id;
    }
    if (f.next_date) {
      const when = { type: f.next_type, due_date: f.next_date, due_time: f.next_time || null };
      if (!nextEvent) ops.push(...d.createEvent(c, { ...when, prospect_id: target!, title: d.defaultTitle(f.next_type, fields.name), priority: f.priority }));
      else if (nextEvent.type !== when.type || nextEvent.due_date !== when.due_date || nextEvent.due_time !== when.due_time) {
        ops.push(...d.updateEvent(c, nextEvent, nextEvent.type === when.type ? when : { ...when, title: d.defaultTitle(when.type, fields.name) }));
      }
    } else if (nextEvent) ops.push(...d.cancelEvent(c, nextEvent));
    closeDialog();
    await run(ops, {
      msg: p ? 'Cambios guardados' : `${fields.name} agregado`,
      action: p ? undefined : { label: 'Ver ficha', onClick: () => router.push(`/prospecto/?id=${target}`) },
      undo: !!p && ops.length > 0,
    });
  }

  return (
    <Modal
      open onClose={closeDialog} wide={more}
      title={p ? 'Editar prospecto' : 'Nuevo prospecto'}
      description={p ? undefined : 'Con el nombre y el teléfono basta para empezar.'}
      footer={
        <>
          {!more && <Button type="button" variant="ghost" onClick={() => setMore(true)}>Más datos<ChevronDown /></Button>}
          <div className="flex-1" />
          <Button type="button" variant="outline" className="max-md:hidden" onClick={closeDialog}>Cancelar</Button>
          <Button type="submit" form="prospecto" disabled={blocked || busy} className="max-md:flex-1">{p ? 'Guardar cambios' : 'Guardar prospecto'}</Button>
        </>
      }
    >
      <form
        id="prospecto" noValidate className="grid gap-6"
        onSubmit={(e) => { e.preventDefault(); void save(); }}
      >
        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Field label="Nombre comercial" error={errors.name} className="col-span-2">{input('name', { autoFocus: !p, placeholder: 'Ej. Café La Esquina' })}</Field>
          <Field label="Teléfono" error={errors.phone} className="max-md:col-span-2">{input('phone', { type: 'tel', inputMode: 'tel', placeholder: '311 123 4567' })}</Field>
          <Field label="Propietario o encargado" className="max-md:col-span-2">{input('contact_name')}</Field>
          {dup && (
            <div className="col-span-2 flex items-start gap-2.5 rounded-lg bg-brand-soft p-3 text-sm">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-brand" />
              <div className="min-w-0 flex-1">
                <p>Ya existe <b className="font-semibold">{dup.prospect.name}</b> con el mismo {dup.by}.</p>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                  <button type="button" className="font-medium underline underline-offset-4" onClick={() => { closeDialog(); router.push(`/prospecto/?id=${dup.prospect.id}`); }}>Ver ficha</button>
                  {!p && !allowDup && <button type="button" className="text-muted-foreground underline underline-offset-4" onClick={() => setAllowDup(true)}>Es otro negocio, guardar igual</button>}
                </div>
              </div>
            </div>
          )}
          <Field label="Categoría">{input('category', { list: 'categorias' })}</Field>
          <Field label="Ciudad">{input('city')}</Field>
          <Field label="Prioridad"><Select value={f.priority} onChange={up('priority')}>{PRIORITIES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
          <Field label="Valor potencial" error={errors.value}>{input('value', { inputMode: 'decimal', placeholder: '$0' })}</Field>
        </div>

        {more && (
          <>
            <Group title="Información general">
              <Field label="WhatsApp" error={errors.whatsapp} hint="Vacío: se usa el teléfono">{input('whatsapp', { type: 'tel', inputMode: 'tel' })}</Field>
              <Field label="Correo" error={errors.email}>{input('email', { type: 'email', inputMode: 'email' })}</Field>
              <Field label="Dirección" className="col-span-2">{input('address')}</Field>
              <Field label="Sitio web" error={errors.website} className="col-span-2">{input('website', { inputMode: 'url' })}</Field>
              <Field label="Instagram">{input('instagram', { placeholder: '@usuario' })}</Field>
              <Field label="Facebook">{input('facebook')}</Field>
              <Field label="Descripción" className="col-span-2"><Textarea rows={2} value={f.description} onChange={up('description')} /></Field>
            </Group>
            <Group title="Información comercial">
              <Field label="Etapa"><Select value={f.stage} onChange={up('stage')}>{STAGES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
              <Field label="Probabilidad de cierre (%)" error={errors.probability}>{input('probability', { inputMode: 'numeric' })}</Field>
              <Field label="Servicio que podría necesitar">{input('service', { list: 'servicios' })}</Field>
              <Field label="Fuente">{input('source', { list: 'fuentes' })}</Field>
              <Field label="Responsable" className="col-span-2">{input('owner_name')}</Field>
              <Field label="Observaciones" className="col-span-2"><Textarea rows={3} value={f.notes} onChange={up('notes')} /></Field>
            </Group>
            <Group title="Seguimiento">
              <Field label="Próxima acción"><Select value={f.next_type} onChange={up('next_type')}>{EVENT_TYPES.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</Select></Field>
              <div className="grid grid-cols-[1.4fr_1fr] gap-2">
                <Field label="Fecha">{input('next_date', { type: 'date' })}</Field>
                <Field label="Hora">{input('next_time', { type: 'time' })}</Field>
              </div>
              <Field label="Primer contacto">{input('first_contact', { type: 'date', max: ymd() })}</Field>
              <Field label="Medio"><Select value={f.first_channel} onChange={up('first_channel')}><option value="">Sin contacto</option>{[...new Set([...CHANNELS, ...(f.first_channel ? [f.first_channel] : [])])].map((x) => <option key={x}>{x}</option>)}</Select></Field>
              <Field label="Último contacto">{input('last_contact', { type: 'date', max: ymd() })}</Field>
              <Field label="Resultado"><Select value={f.last_result} onChange={up('last_result')}><option value="">Sin resultado</option>{resultOptions(f.last_result).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
            </Group>
          </>
        )}
        <datalist id="categorias">{[...new Set([...CATEGORIES, ...data.prospects.map((x) => x.category).filter(Boolean)])].map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="servicios">{SERVICES.map((x) => <option key={x} value={x} />)}</datalist>
        <datalist id="fuentes">{SOURCES.map((x) => <option key={x} value={x} />)}</datalist>
      </form>
    </Modal>
  );
}

export const RESULTS: Record<string, string> = {
  ...OUTCOME_LABEL, whatsapp: 'WhatsApp enviado', correo: 'Correo enviado', respuesta: 'Respondió', visita: 'Visita realizada', reunion: 'Reunión realizada',
};
function resultOptions(current: string): [string, string][] {
  const { enviado: _omit, ...rest } = RESULTS;
  const all = Object.entries(rest);
  return current && !rest[current] ? [...all, [current, current]] : all;
}

function Group({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={cn('border-t pt-4', className)}>
      <legend className="float-left mb-4 w-full font-semibold tracking-tight">{title}</legend>
      <div className="clear-both grid grid-cols-2 gap-x-3 gap-y-4">{children}</div>
    </fieldset>
  );
}
