'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useCrm } from '@/hooks/use-crm';
import { deleteProspect, type LogInput } from '@/lib/domain';
import { plural } from '@/lib/format';
import { run } from '@/lib/store';
import type { Outcome } from '@/lib/types';
import { closeDialog, useUi } from '@/lib/ui-store';
import { EventDialog, TaskDialog } from './event-form';
import { Field, ProspectPicker } from './fields';
import { ImportDialog } from './import-dialog';
import { LogForm } from './log-form';
import { ProspectDialog } from './prospect-form';

export function Dialogs() {
  const s = useUi((u) => u.dialog);
  if (!s) return null;
  switch (s.kind) {
    case 'prospect': return <ProspectDialog key={s.id ?? 'nuevo'} id={s.id} initialName={s.name} />;
    case 'log': return <LogDialog key={`${s.type}${s.prospectId}${s.eventId}`} {...s} />;
    case 'event': return <EventDialog key={s.id ?? 'nuevo'} id={s.id} preset={s.preset} />;
    case 'task': return <TaskDialog key={s.id ?? 'nueva'} id={s.id} preset={s.preset} />;
    case 'delete-prospect': return <DeleteProspect id={s.id} />;
    case 'won': return <WonDialog id={s.id} />;
    case 'import': return <ImportDialog />;
    case 'shortcuts': return <Shortcuts />;
  }
}

const TITLES: Record<LogInput['type'], string> = {
  llamada: 'Registrar llamada', whatsapp: 'Registrar WhatsApp', correo: 'Registrar correo', respuesta: 'Registrar respuesta',
  visita: 'Registrar visita', reunion: 'Registrar reunión', propuesta: 'Registrar propuesta', nota: 'Agregar nota',
};
const QUESTION: Partial<Record<LogInput['type'], string>> = { llamada: '¿Cómo te fue en la llamada?', whatsapp: '¿Enviaste el mensaje?', correo: '¿Enviaste el correo?' };

function LogDialog({ type, prospectId, outcome, eventId, question }: { type: LogInput['type']; prospectId?: string; outcome?: Outcome; eventId?: string; question?: boolean }) {
  const { byId } = useCrm();
  const [pid, setPid] = useState(prospectId ?? null);
  const p = pid ? byId.get(pid) : undefined;
  return (
    <Modal
      open onClose={closeDialog} title={(question && QUESTION[type]) || TITLES[type]}
      description={prospectId && p ? `${p.name}${question ? '. Si no se concretó, cierra esta ventana y no se registra nada.' : ''}` : undefined}
    >
      <div className="grid gap-5">
        {!prospectId && <Field label="Prospecto"><ProspectPicker value={pid} onChange={setPid} /></Field>}
        {p ? <LogForm key={p.id} p={p} type={type} initialOutcome={outcome} eventId={eventId} onDone={closeDialog} submitLabel={question && type !== 'llamada' ? 'Sí, registrar envío' : undefined} />
          : <p className="pb-2 text-sm text-muted-foreground">Elige con quién fue. Si todavía no está en tu lista, agrégalo con «Nuevo prospecto».</p>}
      </div>
    </Modal>
  );
}

function DeleteProspect({ id }: { id: string }) {
  const { byId, data } = useCrm();
  const router = useRouter();
  const path = usePathname();
  const p = byId.get(id);
  if (!p) return null;
  const count = (xs: { prospect_id: string | null }[]) => xs.filter((x) => x.prospect_id === id).length;
  return (
    <AlertDialog open onOpenChange={(o) => !o && closeDialog()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar {p.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            También se borran {plural(count(data.activities), 'registro de historial', 'registros de historial')}, {plural(count(data.events), 'evento', 'eventos')} y {plural(count(data.tasks), 'tarea', 'tareas')}, y dejan de contar en tus estadísticas.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Conservar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => {
            if (path.startsWith('/prospecto/')) router.replace('/prospectos/');
            void run(deleteProspect(data, id), { msg: `${p.name} eliminado`, undo: true });
          }}>Eliminar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function WonDialog({ id }: { id: string }) {
  const { byId } = useCrm();
  const p = byId.get(id);
  const [v, setV] = useState(String(p?.won_value ?? p?.value ?? ''));
  const n = Number(v.replace(/[$,\s]/g, '') || 0);
  const ok = Number.isFinite(n) && n >= 0 && n < 1e10;
  if (!p) return null;
  return (
    <Modal open onClose={closeDialog} title="Monto del proyecto ganado" description={p.name} footer={<><div className="flex-1" /><Button type="submit" form="ganado" disabled={!ok}>Guardar</Button></>}>
      <form id="ganado" onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        void run([{ op: 'update', table: 'prospects', id, patch: { won_value: n } }], { msg: 'Monto actualizado', undo: true });
        closeDialog();
      }}>
        <Field label="Ingreso (MXN)" error={ok ? undefined : 'Escribe un monto válido'}><Input autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></Field>
      </form>
    </Modal>
  );
}

const Kbd = ({ children }: { children: string }) => <kbd className="min-w-6 rounded border bg-muted px-1.5 py-0.5 text-center font-sans text-xs">{children}</kbd>;
export const SHORTCUTS: [string[], string][] = [
  [['⌘ / Ctrl', 'K'], 'Buscar en todo'], [['N'], 'Nuevo prospecto'], [['L'], 'Registrar llamada'], [['W'], 'Registrar WhatsApp'],
  [['V'], 'Programar visita'], [['S'], 'Crear seguimiento'], [['P'], 'Registrar propuesta'], [['T'], 'Nueva tarea'],
  [['1', '…', '9'], 'Ir a cada sección'], [['⌘ / Ctrl', 'Enter'], 'Guardar el formulario'], [['?'], 'Ver estos atajos'],
];
function Shortcuts() {
  return (
    <Modal open onClose={closeDialog} title="Atajos de teclado">
      <ul className="grid gap-3 pb-1">
        {SHORTCUTS.map(([keys, label]) => (
          <li key={label} className="flex items-center justify-between gap-4 text-sm"><span>{label}</span><span className="flex gap-1">{keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span></li>
        ))}
      </ul>
    </Modal>
  );
}
