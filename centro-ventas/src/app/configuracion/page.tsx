'use client';

import { Cloud, CloudOff, Copy, Download, FileUp, Keyboard, LogOut, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Card, CardHead } from '@/components/crm/bits';
import { Field } from '@/components/dialogs/fields';
import { ConnectForm } from '@/components/shell/gate';
import { Page } from '@/components/shell/shell';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useCrm } from '@/hooks/use-crm';
import { toCsv } from '@/lib/csv';
import { ymd } from '@/lib/dates';
import { download } from '@/lib/download';
import { plural } from '@/lib/format';
import { connectLink, envConfig } from '@/lib/repo/cloud';
import { disconnectCloud, discardLocal, localLeftovers, mergeOps, runChunked, saveProfile, signOut, uploadLocal, useStore } from '@/lib/store';
import { emptyData, TABLES, type Data, type Settings } from '@/lib/types';
import { openDialog } from '@/lib/ui-store';

export default function SettingsPage() {
  return (
    <Page title="Configuración">
      <div className="grid max-w-3xl gap-4 md:gap-5"><ProfileCard /><CloudCard /><RulesCard /><DataCard />
        <Card className="flex items-center gap-3 px-4 py-3 max-md:hidden md:px-5"><Keyboard className="size-4 text-muted-foreground" /><p className="flex-1">Atajos de teclado</p><Button variant="outline" size="sm" onClick={() => openDialog({ kind: 'shortcuts' })}>Ver atajos</Button></Card>
      </div>
    </Page>
  );
}

const Body = ({ children }: { children: ReactNode }) => <div className="grid gap-4 p-4 md:p-5">{children}</div>;

function ProfileCard() {
  const { name, settings } = useCrm();
  const [n, setN] = useState(name);
  const [tpl, setTpl] = useState(settings.waTemplate);
  return (
    <Card>
      <CardHead title="Perfil" />
      <form onSubmit={(e) => { e.preventDefault(); void saveProfile({ full_name: n.trim().slice(0, 120), settings: { waTemplate: tpl.trim() } }, 'Perfil guardado'); }}>
        <Body>
          <Field label="Tu nombre" hint="Aparece en el saludo y como responsable de los prospectos nuevos"><Input maxLength={120} value={n} onChange={(e) => setN(e.target.value)} /></Field>
          <Field label="Mensaje inicial de WhatsApp" hint="Se escribe solo al abrir el chat; tú decides si lo envías. Usa {contacto}, {negocio} y {yo}."><Textarea rows={3} placeholder="Hola {contacto}, soy {yo} de VANTIA. Vi {negocio} y…" value={tpl} onChange={(e) => setTpl(e.target.value)} /></Field>
          <Button type="submit" className="justify-self-start" disabled={n === name && tpl === settings.waTemplate}>Guardar</Button>
        </Body>
      </form>
    </Card>
  );
}

function CloudCard() {
  const { mode, cloud, user, data } = useStore();
  const [left, setLeft] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  useEffect(() => { void localLeftovers().then(setLeft); }, [mode]);
  if (mode !== 'cloud' || !cloud) {
    return (
      <Card id="nube" className="scroll-mt-20">
        <CardHead title={<span className="flex items-center gap-2"><CloudOff className="size-4" />Celular y computadora</span>} />
        <Body>
          <p className="text-sm text-pretty text-muted-foreground">Ahora tus datos viven solo en este dispositivo. Conecta tu proyecto de Supabase para entrar con tu cuenta y ver lo mismo en todos. {data.prospects.length > 0 && 'Lo que ya registraste se puede subir después de conectar.'}</p>
          <ConnectForm label="Conectar la nube" />
        </Body>
      </Card>
    );
  }
  const link = connectLink(cloud);
  return (
    <Card id="nube" className="scroll-mt-20">
      <CardHead title={<span className="flex items-center gap-2"><Cloud className="size-4" />Celular y computadora</span>} hint={`Conectado como ${user?.email}`}>
        <Button variant="outline" size="sm" onClick={() => void signOut()}><LogOut />Cerrar sesión</Button>
      </CardHead>
      <Body>
        {left && (
          <div className="grid gap-3 rounded-lg bg-muted p-3 text-sm">
            <p>Este dispositivo tiene {plural(left.prospects.length, 'prospecto guardado', 'prospectos guardados')} de antes de conectar la nube.</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={busy} onClick={async () => { setBusy(true); const ok = await uploadLocal(left); setBusy(false); if (ok) { setLeft(null); toast.success('Tus datos ya están en la nube'); } }}><Upload />{busy ? 'Subiendo…' : 'Subirlos a mi cuenta'}</Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsk(true)}>Descartarlos</Button>
            </div>
          </div>
        )}
        <div className="grid gap-2">
          <p className="text-sm text-pretty text-muted-foreground">Para usarla en otro dispositivo, abre ahí este enlace e inicia sesión con tu misma cuenta.</p>
          <div className="flex gap-2">
            <Input readOnly aria-label="Enlace para otro dispositivo" value={link} onFocus={(e) => e.target.select()} className="text-muted-foreground" />
            <Button variant="outline" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Enlace copiado'), () => toast.error('No se pudo copiar. Selecciónalo y cópialo a mano.'))}><Copy />Copiar</Button>
          </div>
        </div>
        {!envConfig && <Button variant="link" className="justify-self-start px-0 text-muted-foreground" onClick={async () => { await signOut(); setTimeout(disconnectCloud, 50); }}>Desconectar este dispositivo</Button>}
      </Body>
      <AlertDialog open={ask} onOpenChange={setAsk}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>¿Descartar los datos de este dispositivo?</AlertDialogTitle><AlertDialogDescription>Se borran los prospectos que registraste antes de conectar la nube. Lo que está en tu cuenta no cambia.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Conservar</AlertDialogCancel><AlertDialogAction variant="destructive" onClick={() => void discardLocal().then(() => { setLeft(null); toast.success('Datos locales descartados'); })}>Descartar</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

const RULES: { k: 'dailyGoal' | 'staleDays' | 'stuckDays' | 'retryDays' | 'proposalDays'; label: string; unit: string }[] = [
  { k: 'dailyGoal', label: 'Meta de contactos', unit: 'al día' },
  { k: 'staleDays', label: 'Avisar si un prospecto no tiene actividad en', unit: 'días' },
  { k: 'stuckDays', label: 'Avisar si sigue en la misma etapa después de', unit: 'días' },
  { k: 'retryDays', label: 'Si no contesta, proponer otro intento en', unit: 'días' },
  { k: 'proposalDays', label: 'Después de una propuesta, proponer seguimiento en', unit: 'días' },
];
function RulesCard() {
  const { settings } = useCrm();
  const [f, setF] = useState(() => Object.fromEntries(RULES.map((r) => [r.k, String(settings[r.k])])) as Record<string, string>);
  const bad = RULES.some((r) => !/^\d{1,3}$/.test(f[r.k]) || Number(f[r.k]) < 1);
  const same = RULES.every((r) => f[r.k] === String(settings[r.k]));
  return (
    <Card>
      <CardHead title="Seguimiento" hint="El sistema solo sugiere: nunca envía mensajes ni llama por su cuenta." />
      <form onSubmit={(e) => { e.preventDefault(); if (!bad) void saveProfile({ settings: Object.fromEntries(RULES.map((r) => [r.k, Number(f[r.k])])) as Partial<Settings> }, 'Reglas guardadas'); }}>
        <div className="divide-y">
          {RULES.map((r) => (
            <label key={r.k} className="flex items-center gap-3 px-4 py-2.5 md:px-5"><span className="flex-1 text-pretty">{r.label}</span>
              <Input inputMode="numeric" className="w-16 text-center tabular-nums" value={f[r.k]} aria-invalid={!/^\d{1,3}$/.test(f[r.k]) || Number(f[r.k]) < 1 || undefined} onChange={(e) => setF({ ...f, [r.k]: e.target.value.trim() })} /><span className="w-10 text-sm text-muted-foreground">{r.unit}</span></label>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t p-4 md:px-5"><Button type="submit" disabled={bad || same}>Guardar</Button>{bad && <p className="text-sm text-brand">Usa números del 1 al 999.</p>}</div>
      </form>
    </Card>
  );
}

function DataCard() {
  const { data, next } = useCrm();
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function restore(f?: File) {
    if (!f) return;
    setBusy(true);
    try {
      const raw = JSON.parse(await f.text());
      if (raw?.app !== 'vantia' || !Array.isArray(raw.data?.prospects)) throw new Error();
      const src = { ...emptyData(), ...Object.fromEntries(TABLES.map((t) => [t, Array.isArray(raw.data[t]) ? raw.data[t] : []])) } as Data;
      const s = useStore.getState();
      const groups = mergeOps(src, s.data, s.user!.id);
      if (!groups.length) toast('Ese respaldo ya está completo aquí');
      else if ((await runChunked(groups, 50)) === groups.length) toast.success('Respaldo restaurado');
    } catch {
      toast.error('Ese archivo no es un respaldo de VANTIA');
    } finally {
      setBusy(false);
    }
  }
  const row = (title: string, text: string, actions: ReactNode) => <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3.5 md:px-5"><div className="min-w-0 flex-1 basis-60"><p className="font-medium">{title}</p><p className="text-sm text-pretty text-muted-foreground">{text}</p></div><div className="flex gap-2">{actions}</div></div>;
  return (
    <Card>
      <CardHead title="Datos" />
      <div className="divide-y">
        {row('Prospectos en CSV', 'Para abrir en Excel o traer una lista.', <><Button variant="outline" onClick={() => openDialog({ kind: 'import' })}><FileUp />Importar</Button><Button variant="outline" disabled={!data.prospects.length} onClick={() => download(`prospectos-vantia-${ymd()}.csv`, toCsv(data.prospects, next), 'text/csv;charset=utf-8')}><Download />Exportar</Button></>)}
        {row('Respaldo completo', 'Prospectos, historial, agenda y tareas en un archivo. Restaurar agrega lo que falta, sin borrar nada.', <><Button variant="outline" disabled={busy} onClick={() => file.current?.click()}><Upload />{busy ? 'Restaurando…' : 'Restaurar'}</Button><Button variant="outline" onClick={() => download(`respaldo-vantia-${ymd()}.json`, JSON.stringify({ app: 'vantia', version: 1, saved: new Date().toISOString(), data }), 'application/json')}><Download />Respaldar</Button></>)}
      </div>
      <input ref={file} type="file" accept=".json,application/json" className="hidden" aria-label="Archivo de respaldo" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ''; }} />
    </Card>
  );
}
