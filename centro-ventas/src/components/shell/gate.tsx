'use client';

import { Copy } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Field } from '@/components/dialogs/fields';
import { envConfig } from '@/lib/repo/cloud';
import { boot, connectCloud, disconnectCloud, reload, sendReset, setPassword, signIn, signOut, signUp, startLocal, useStore } from '@/lib/store';
import { Logo, Wordmark } from './logo';
import { Shell } from './shell';

export function Gate({ children }: { children: ReactNode }) {
  const status = useStore((s) => s.status);
  useEffect(() => { boot(); }, []);
  switch (status) {
    case 'ready': return <Shell>{children}</Shell>;
    case 'welcome': return <Welcome />;
    case 'auth': return <Auth />;
    case 'recovery': return <Recovery />;
    case 'schema': return <SchemaMissing />;
    case 'error': return <LoadError />;
    default: return <Loading />;
  }
}

function Loading() {
  return (
    <div role="status" aria-label="Cargando">
      <div className="fixed inset-y-0 left-0 hidden w-16 bg-[#0a0a0a] p-5 md:block lg:w-60"><Logo className="h-5 w-auto text-white" /></div>
      <div className="flex h-14 items-center bg-[#0a0a0a] px-4 md:hidden"><Logo className="h-4.5 w-auto text-white" /></div>
      <div className="px-4 py-7 md:pl-24 lg:pl-68">
        <div className="mx-auto max-w-6xl">
          <Skeleton className="h-7 w-56" /><Skeleton className="mt-2.5 h-4 w-72 max-w-full" />
          <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
          <Skeleton className="mt-5 h-64 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function Frame({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-10 bg-[#0a0a0a] px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-8 text-white md:px-12 lg:py-12">
        <div className="flex items-center gap-3"><Logo className="h-6 w-auto" /><Wordmark className="text-lg" /></div>
        <div className="max-lg:hidden">
          <Logo className="h-40 w-auto" />
          <p className="mt-10 max-w-md font-brand text-3xl leading-tight font-bold tracking-[-0.02em] text-balance">Cada negocio, cada contacto y cada seguimiento en un solo lugar.</p>
        </div>
        <p className="text-sm text-white/50 max-lg:hidden">Sales Command Center</p>
      </div>
      <div className="flex items-start justify-center px-6 py-10 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="font-brand text-2xl font-bold tracking-[-0.02em] text-balance">{title}</h1>
          {text && <div className="mt-2 text-pretty text-muted-foreground">{text}</div>}
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Ejecuta una acción con su estado de espera y su error a la vista */
export function useAsync() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async (f: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try { await f(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return { busy, error, go, setError };
}
const ErrorText = ({ children }: { children: string }) => (children ? <p role="alert" className="rounded-lg bg-brand-soft px-3 py-2.5 text-sm">{children}</p> : null);

export function ConnectForm({ initial, label = 'Conectar' }: { initial?: { url: string; key: string } | null; label?: string }) {
  const [url, setUrl] = useState(initial?.url ?? '');
  const [key, setKey] = useState(initial?.key ?? '');
  const a = useAsync();
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void a.go(() => connectCloud({ url, key })); }}>
      <Field label="Dirección del proyecto (Project URL)"><Input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="none" placeholder="https://abcdefgh.supabase.co" /></Field>
      <Field label="Clave pública (anon o publishable)"><Input value={key} onChange={(e) => setKey(e.target.value)} autoCapitalize="none" autoComplete="off" spellCheck={false} /></Field>
      <ErrorText>{a.error}</ErrorText>
      <Button type="submit" size="lg" disabled={a.busy}>{a.busy ? 'Conectando…' : label}</Button>
    </form>
  );
}

function Welcome() {
  const incoming = useStore((s) => s.incoming);
  const [cloud, setCloud] = useState(!!incoming);
  const [name, setName] = useState('');
  if (cloud) {
    let host = '';
    try { host = incoming ? new URL(incoming.url).host : ''; } catch { /* lo valida el formulario */ }
    return (
      <Frame title="Conectar la nube" text={incoming ? <>Este enlace conecta la app con <b className="font-semibold break-all text-foreground">{host}</b>. Continúa solo si es tu proyecto.</> : 'Copia estos dos datos de tu proyecto de Supabase, en Project Settings → API.'}>
        <ConnectForm initial={incoming} />
        <Button variant="link" className="mt-4 px-0" onClick={() => setCloud(false)}>Empezar sin nube</Button>
      </Frame>
    );
  }
  return (
    <Frame title="Bienvenido a tu centro de ventas" text="Escribe tu nombre y empieza a registrar prospectos.">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void startLocal(name); }}>
        <Field label="Tu nombre"><Input autoFocus required maxLength={120} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Button type="submit" size="lg">Empezar</Button>
      </form>
      <div className="mt-8 border-t pt-5 text-sm text-pretty text-muted-foreground">
        <p>Así los datos se guardan solo en este dispositivo. Para ver lo mismo en tu celular y en tu computadora, conecta la nube ahora o después.</p>
        <Button variant="link" className="mt-1 px-0" onClick={() => setCloud(true)}>Ya tengo Supabase, conectar</Button>
      </div>
    </Frame>
  );
}

function Auth() {
  const [view, setView] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [name, setName] = useState('');
  const [sent, setSent] = useState('');
  const a = useAsync();
  const swap = (v: typeof view) => { setView(v); setSent(''); a.setError(''); };
  const submit = () => a.go(async () => {
    if (view === 'in') await signIn(email.trim(), pass);
    else if (view === 'up') { if (!(await signUp(email.trim(), pass, name.trim()))) setSent('Te mandamos un correo. Abre el enlace para confirmar tu cuenta y después inicia sesión.'); }
    else { await sendReset(email.trim()); setSent('Si ese correo tiene cuenta, en unos minutos llega un enlace para cambiar la contraseña.'); }
  });
  const t = { in: 'Inicia sesión', up: 'Crea tu cuenta', reset: 'Recupera tu contraseña' }[view];
  return (
    <Frame title={t}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {view === 'up' && <Field label="Nombre"><Input required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>}
        <Field label="Correo"><Input required type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        {view !== 'reset' && <Field label="Contraseña" hint={view === 'up' ? 'Mínimo 8 caracteres' : undefined}><Input required type="password" minLength={view === 'up' ? 8 : undefined} autoComplete={view === 'up' ? 'new-password' : 'current-password'} value={pass} onChange={(e) => setPass(e.target.value)} /></Field>}
        <ErrorText>{a.error}</ErrorText>
        {sent && <p role="status" className="rounded-lg bg-muted px-3 py-2.5 text-sm">{sent}</p>}
        <Button type="submit" size="lg" disabled={a.busy}>{a.busy ? 'Un momento…' : { in: 'Entrar', up: 'Crear cuenta', reset: 'Enviar enlace' }[view]}</Button>
      </form>
      <div className="mt-5 grid justify-items-start gap-1 text-sm">
        {view !== 'in' && <Button variant="link" className="px-0" onClick={() => swap('in')}>Ya tengo cuenta</Button>}
        {view === 'in' && <><Button variant="link" className="px-0" onClick={() => swap('up')}>Crear cuenta</Button><Button variant="link" className="px-0" onClick={() => swap('reset')}>Olvidé mi contraseña</Button></>}
        {!envConfig && <Button variant="link" className="px-0 text-muted-foreground" onClick={disconnectCloud}>Usar otro proyecto</Button>}
      </div>
    </Frame>
  );
}

function Recovery() {
  const [pass, setPass] = useState('');
  const a = useAsync();
  return (
    <Frame title="Elige una contraseña nueva">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void a.go(() => setPassword(pass)); }}>
        <Field label="Contraseña nueva" hint="Mínimo 8 caracteres"><Input required type="password" minLength={8} autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
        <ErrorText>{a.error}</ErrorText>
        <Button type="submit" size="lg" disabled={a.busy}>Guardar y entrar</Button>
      </form>
    </Frame>
  );
}

function SchemaMissing() {
  const [sql, setSql] = useState('');
  useEffect(() => { void import('../../../supabase/migrations/0001_vantia.sql').then((m) => setSql(m.default)); }, []);
  return (
    <Frame title="Falta crear las tablas" text="La conexión funciona, pero tu proyecto de Supabase todavía está vacío.">
      <ol className="grid list-decimal gap-2 pl-5 text-sm">
        <li>Copia el código de las tablas.</li>
        <li>En Supabase abre <b className="font-semibold">SQL Editor</b>, pégalo y presiona <b className="font-semibold">Run</b>.</li>
        <li>Regresa aquí y vuelve a intentar.</li>
      </ol>
      <Button variant="outline" className="mt-5" disabled={!sql} onClick={() => navigator.clipboard.writeText(sql).then(() => toast.success('Código copiado'), () => toast.error('No se pudo copiar. Está en centro-ventas/supabase/migrations.'))}><Copy />Copiar código</Button>
      <div className="mt-6 flex gap-2"><Button onClick={() => void reload(true)}>Volver a intentar</Button><Button variant="outline" onClick={() => void signOut()}>Cerrar sesión</Button></div>
    </Frame>
  );
}

function LoadError() {
  const { error, mode } = useStore();
  return (
    <Frame title="No se pudieron cargar tus datos" text={error}>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => (mode === 'cloud' ? void reload(true) : void startLocal())}>Volver a intentar</Button>
        {mode === 'cloud' && <Button variant="outline" onClick={() => void signOut()}>Cerrar sesión</Button>}
      </div>
    </Frame>
  );
}
