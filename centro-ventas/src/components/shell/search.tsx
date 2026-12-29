'use client';

import { CalendarPlus, FileText, ListPlus, MessageCircle, Phone, Repeat2, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { PriorityIcon, StageIcon, workIcon } from '@/components/crm/bits';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { matchProspect } from '@/components/dialogs/fields';
import { useCrm } from '@/hooks/use-crm';
import { openWork } from '@/lib/actions';
import { STAGE } from '@/lib/catalog';
import { fmtDayTime } from '@/lib/dates';
import { norm } from '@/lib/format';
import { openDialog, setSearch, useUi, type DialogState } from '@/lib/ui-store';
import { NAV, SETTINGS_NAV } from './nav';

const ACTIONS: { label: string; icon: typeof Phone; d: DialogState }[] = [
  { label: 'Nuevo prospecto', icon: UserPlus, d: { kind: 'prospect' } },
  { label: 'Registrar llamada', icon: Phone, d: { kind: 'log', type: 'llamada' } },
  { label: 'Registrar WhatsApp', icon: MessageCircle, d: { kind: 'log', type: 'whatsapp' } },
  { label: 'Programar visita', icon: CalendarPlus, d: { kind: 'event', preset: { type: 'visita' } } },
  { label: 'Crear seguimiento', icon: Repeat2, d: { kind: 'event', preset: { type: 'seguimiento' } } },
  { label: 'Registrar propuesta', icon: FileText, d: { kind: 'log', type: 'propuesta' } },
  { label: 'Nueva tarea', icon: ListPlus, d: { kind: 'task' } },
];

export function SearchPalette() {
  const open = useUi((s) => s.search);
  const router = useRouter();
  const { data, work, now } = useCrm();
  const [q, setQ] = useState('');
  useEffect(() => { if (open) setQ(''); }, [open]);
  const s = q.trim();
  const has = (t: string) => norm(t).includes(norm(s));
  const prospects = useMemo(
    () => (s ? data.prospects.filter((p) => matchProspect(p, s)) : [...data.prospects].sort((a, b) => b.updated_at.localeCompare(a.updated_at))).slice(0, s ? 12 : 5),
    [data.prospects, s],
  );
  const items = s ? work.filter((w) => has(w.title)).slice(0, 6) : [];
  const actions = ACTIONS.filter((a) => !s || has(a.label));
  const pages = [...NAV, SETTINGS_NAV].filter((a) => s && has(a.label));
  const go = (f: () => void) => { setSearch(false); f(); };
  return (
    <Dialog open={open} onOpenChange={setSearch}>
      <DialogContent aria-describedby={undefined} showCloseButton={false} className="top-3 translate-y-0 gap-0 overflow-hidden p-0 md:top-[18%] md:max-w-xl">
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <Command shouldFilter={false} className="[&_[data-slot=command-input-wrapper]]:h-12">
          <CommandInput value={q} onValueChange={setQ} placeholder="Busca un negocio, teléfono, tarea o acción…" />
          <CommandList className="scroll-thin max-h-[min(60dvh,26rem)]">
            <CommandEmpty>
              <p>Nada coincide con «{q}»</p>
              <button type="button" className="mt-2 font-medium underline underline-offset-4" onClick={() => go(() => openDialog({ kind: 'prospect', name: q.trim() }))}>Agregarlo como prospecto</button>
            </CommandEmpty>
            {prospects.length > 0 && (
              <CommandGroup heading={s ? 'Prospectos' : 'Recientes'}>
                {prospects.map((p) => (
                  <CommandItem key={p.id} value={p.id} className="py-2.5" onSelect={() => go(() => router.push(`/prospecto/?id=${p.id}`))}>
                    <StageIcon stage={p.stage} className="text-foreground!" /><span className="truncate">{p.name}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">{STAGE[p.stage].short}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {items.length > 0 && (
              <CommandGroup heading="Pendientes">
                {items.map((w) => { const I = workIcon(w); return (
                  <CommandItem key={w.id} value={w.id} className="py-2.5" onSelect={() => go(() => openWork(w))}>
                    <I /><span className="truncate">{w.title}</span><PriorityIcon priority={w.priority} className="ml-auto" />
                    {w.date && <span className="shrink-0 text-xs text-muted-foreground">{fmtDayTime(w.date, w.time, now)}</span>}
                  </CommandItem>
                ); })}
              </CommandGroup>
            )}
            {actions.length > 0 && <CommandGroup heading="Acciones">{actions.map((a) => <CommandItem key={a.label} value={a.label} className="py-2.5" onSelect={() => go(() => openDialog(a.d))}><a.icon />{a.label}</CommandItem>)}</CommandGroup>}
            {pages.length > 0 && <CommandGroup heading="Ir a">{pages.map((a) => <CommandItem key={a.href} value={a.href} className="py-2.5" onSelect={() => go(() => router.push(a.href))}><a.icon />{a.label}</CommandItem>)}</CommandGroup>}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
