'use client';

import { CloudOff, Ellipsis, LogOut, Plus, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Dialogs } from '@/components/dialogs';
import { CrmProvider, useCrm } from '@/hooks/use-crm';
import { fmtTime } from '@/lib/dates';
import { openWork } from '@/lib/actions';
import { refreshIfStale, signOut, useStore } from '@/lib/store';
import { openDialog, setSearch, useUi, type DialogState } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import { toDate } from '@/lib/dates';
import { Logo, Wordmark } from './logo';
import { isActive, NAV, SETTINGS_NAV } from './nav';
import { Notifications } from './notifications';
import { SearchPalette } from './search';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <CrmProvider>
      <Shortcuts />
      <Reminders />
      <Sidebar />
      <MobileTop />
      <main className="min-h-dvh pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(5rem+env(safe-area-inset-bottom))] md:pt-0 md:pb-10 md:pl-16 lg:pl-60">{children}</main>
      <MobileTabs />
      <SearchPalette />
      <Dialogs />
    </CrmProvider>
  );
}

const itemClass = (on: boolean) =>
  cn('flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors md:max-lg:justify-center md:max-lg:px-0', on ? 'bg-white/12 font-medium text-white' : 'text-white/60 hover:bg-white/6 hover:text-white');

function Sidebar() {
  const path = usePathname();
  const { name, work } = useCrm();
  const mode = useStore((s) => s.mode);
  const email = useStore((s) => s.user?.email);
  const overdue = work.filter((w) => w.overdue).length;
  const settingsOn = isActive(path, SETTINGS_NAV.href);
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 flex-col bg-[#0a0a0a] p-3 text-white md:flex lg:w-60">
      <div className="flex h-12 items-center gap-3 px-2 md:max-lg:justify-center md:max-lg:px-0">
        <Logo className="h-5 w-auto shrink-0" />
        <div className="min-w-0 leading-tight max-lg:hidden">
          <Wordmark className="block text-[15px]" />
          <span className="block text-xs text-white/50">Sales Command Center</span>
        </div>
      </div>
      <Button variant="brand" className="mt-3 w-full justify-center" onClick={() => openDialog({ kind: 'prospect' })} aria-label="Nuevo prospecto" title="Nuevo prospecto (N)">
        <Plus /><span className="max-lg:hidden">Nuevo prospecto</span>
      </Button>
      <button type="button" onClick={() => setSearch(true)} aria-label="Buscar" className="mt-2 flex h-9 items-center gap-2 rounded-lg border border-white/12 px-3 text-sm text-white/50 transition-colors hover:border-white/25 hover:text-white md:max-lg:justify-center md:max-lg:px-0">
        <Search className="size-4" /><span className="flex-1 text-left max-lg:hidden">Buscar</span><kbd className="font-sans text-xs text-white/40 max-lg:hidden">⌘K</kbd>
      </button>
      <nav className="mt-4 grid gap-0.5" aria-label="Principal">
        {NAV.map((n) => {
          const on = isActive(path, n.href);
          return (
            <Link key={n.href} href={n.href} aria-current={on ? 'page' : undefined} title={n.label} className={cn(itemClass(on), 'relative')}>
              <n.icon className="size-4 shrink-0" />
              <span className="flex-1 truncate max-lg:hidden">{n.label}</span>
              {n.href === '/agenda/' && overdue > 0 && (
                <span aria-label={`${overdue} vencidas`} className="rounded-full bg-brand px-1.5 text-xs leading-5 font-medium text-white tabular-nums max-lg:absolute max-lg:top-1.5 max-lg:right-1.5 max-lg:size-2 max-lg:overflow-hidden max-lg:p-0 max-lg:text-[0px]">{overdue}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto grid gap-0.5 border-t border-white/10 pt-3">
        <div className="flex items-center gap-3 px-2 pb-2 md:max-lg:justify-center md:max-lg:px-0">
          <Avatar name={name || email || 'V'} />
          <div className="min-w-0 max-lg:hidden">
            <p className="truncate text-sm font-medium">{name || 'Sin nombre'}</p>
            <p className="truncate text-xs text-white/50">{mode === 'cloud' ? email : 'Solo en este dispositivo'}</p>
          </div>
        </div>
        <Link href={SETTINGS_NAV.href} aria-current={settingsOn ? 'page' : undefined} title="Configuración" className={itemClass(settingsOn)}><SETTINGS_NAV.icon className="size-4 shrink-0" /><span className="max-lg:hidden">Configuración</span></Link>
        {mode === 'cloud' ? (
          <button type="button" onClick={() => void signOut()} title="Cerrar sesión" className={itemClass(false)}><LogOut className="size-4 shrink-0" /><span className="max-lg:hidden">Cerrar sesión</span></button>
        ) : (
          <Link href="/configuracion/#nube" title="Conectar la nube" className={itemClass(false)}><CloudOff className="size-4 shrink-0" /><span className="max-lg:hidden">Conectar la nube</span></Link>
        )}
      </div>
    </aside>
  );
}

export function Avatar({ name }: { name: string }) {
  const i = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white text-xs font-semibold text-black" aria-hidden>{i}</span>;
}

function MobileTop() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-center gap-1 bg-[#0a0a0a] px-4 pt-[env(safe-area-inset-top)] text-white md:hidden">
      <Link href="/" className="flex flex-1 items-center gap-2.5"><Logo className="h-4.5 w-auto" /><Wordmark className="text-base" /></Link>
      <button type="button" aria-label="Buscar" onClick={() => setSearch(true)} className="grid size-10 place-items-center rounded-lg text-white/80 active:bg-white/10"><Search className="size-5" /></button>
      <Notifications className="text-white/80 hover:bg-white/10 hover:text-white" />
    </header>
  );
}

function MobileTabs() {
  const path = usePathname();
  const mode = useStore((s) => s.mode);
  const tabs = [NAV[0], NAV[1], null, NAV[2]];
  const more = [...NAV.slice(3), SETTINGS_NAV];
  const short: Record<string, string> = { '/': 'Inicio', '/pipeline/': 'Pipeline' };
  const cls = (on: boolean) => cn('flex h-14 flex-col items-center justify-center gap-1 text-[11px]', on ? 'font-medium text-foreground' : 'text-muted-foreground');
  return (
    <nav aria-label="Principal" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-card md:hidden">
      <div className="grid grid-cols-5">
        {tabs.map((t) =>
          t ? (
            <Link key={t.href} href={t.href} aria-current={isActive(path, t.href) ? 'page' : undefined} className={cls(isActive(path, t.href))}><t.icon className="size-5" />{short[t.href] ?? t.label}</Link>
          ) : (
            <button key="nuevo" type="button" aria-label="Nuevo prospecto" onClick={() => openDialog({ kind: 'prospect' })} className="grid place-items-center"><span className="grid size-11 place-items-center rounded-full bg-brand text-white active:bg-[#c80026]"><Plus className="size-5" /></span></button>
          ),
        )}
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(cls(more.some((m) => isActive(path, m.href))), 'outline-none')}><Ellipsis className="size-5" />Más</DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-56">
            {more.map((m) => <DropdownMenuItem key={m.href} asChild><Link href={m.href} className="py-2.5"><m.icon />{m.label}</Link></DropdownMenuItem>)}
            {mode === 'cloud' && <DropdownMenuItem className="py-2.5" onSelect={() => void signOut()}><LogOut />Cerrar sesión</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}

export function Page({ title, subtitle, actions, children, wide }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('px-4 py-5 md:px-8 md:py-7', !wide && 'mx-auto max-w-6xl')}>
      <header className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-3 md:mb-6">
        <div className="min-w-0 flex-1 basis-40">
          <h1 className="font-brand text-[22px] leading-tight font-bold tracking-[-0.02em] text-balance md:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {actions}
          <Notifications className="max-md:hidden" />
        </div>
      </header>
      {children}
    </div>
  );
}

// ───────────────────────── Atajos ─────────────────────────

const KEYS: Record<string, DialogState> = {
  n: { kind: 'prospect' }, l: { kind: 'log', type: 'llamada' }, w: { kind: 'log', type: 'whatsapp' }, p: { kind: 'log', type: 'propuesta' },
  v: { kind: 'event', preset: { type: 'visita' } }, s: { kind: 'event', preset: { type: 'seguimiento' } }, t: { kind: 'task' }, '?': { kind: 'shortcuts' },
};
function Shortcuts() {
  const router = useRouter();
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const ui = useUi.getState();
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!ui.dialog) setSearch(!ui.search);
        return;
      }
      if (mod && e.key === 'Enter') {
        document.querySelector<HTMLFormElement>('[role=dialog] form')?.requestSubmit();
        return;
      }
      const el = e.target as HTMLElement;
      if (mod || e.altKey || ui.dialog || ui.search || document.querySelector('[role=dialog][data-state=open],[role=alertdialog][data-state=open],[role=menu][data-state=open]')) return;
      if (!el.closest('[data-state=closed]') && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const d = KEYS[e.key.toLowerCase()];
      const nav = [...NAV, SETTINGS_NAV][Number(e.key) - 1];
      if (d) { e.preventDefault(); openDialog(d); }
      else if (nav) { e.preventDefault(); router.push(nav.href); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [router]);

  // Trae lo hecho en el otro dispositivo y avisa si se cierra con algo por guardar
  useEffect(() => {
    const t = setInterval(refreshIfStale, 60_000);
    const leave = (e: BeforeUnloadEvent) => { if (useStore.getState().saving > 0) e.preventDefault(); };
    window.addEventListener('focus', refreshIfStale);
    document.addEventListener('visibilitychange', refreshIfStale);
    window.addEventListener('beforeunload', leave);
    return () => {
      clearInterval(t);
      window.removeEventListener('focus', refreshIfStale);
      document.removeEventListener('visibilitychange', refreshIfStale);
      window.removeEventListener('beforeunload', leave);
    };
  }, []);
  return null;
}

/** Aviso dentro de la app cuando llega la hora de una actividad */
function Reminders() {
  const { work, now } = useCrm();
  const since = useRef(now);
  const [seen] = useState(() => new Set<string>());
  useEffect(() => {
    for (const w of work) {
      if (!w.date || !w.time) continue;
      const at = toDate(w.date, w.time);
      const key = `${w.id}${w.date}${w.time}`;
      if (at > now || at <= since.current || seen.has(key)) continue;
      seen.add(key);
      toast(`${fmtTime(w.time)} · ${w.title}`, { description: w.typeLabel, duration: 20_000, action: { label: 'Abrir', onClick: () => openWork(w) } });
    }
  }, [work, now, seen]);
  return null;
}
