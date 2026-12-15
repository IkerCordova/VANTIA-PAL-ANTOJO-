'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { signOut } from '@/app/actions/admin/auth';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';

export interface NavItem {
  href: string;
  label: string;
  count?: number;
}

export function AdminNav({ groups, user }: { groups: { title: string; items: NavItem[] }[]; user: { name: string; role: string } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));
  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ink/90 px-5 py-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="font-display text-xl">
          Os <span className="label ml-1">Panel</span>
        </Link>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-nav" className="label flex items-center gap-2">
          <Icon name={open ? 'close' : 'menu'} size={16} /> Menú
        </button>
      </div>
      <aside id="admin-nav" className={cn('fixed inset-y-0 left-0 z-30 w-64 flex-col overflow-y-auto border-r border-line bg-ink px-5 pb-8 pt-20 lg:sticky lg:top-0 lg:flex lg:h-svh lg:pt-8', open ? 'flex' : 'hidden')}>
        <Link href="/admin" className="mb-10 hidden font-display text-2xl lg:block">
          Os <span className="label ml-1">Panel</span>
        </Link>
        <nav aria-label="Panel" className="grid gap-8">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="label mb-3 text-ash/70">{g.title}</p>
              <ul className="grid gap-0.5">
                {g.items.map((it) => (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      onClick={() => setOpen(false)}
                      aria-current={active(it.href) ? 'page' : undefined}
                      className={cn('flex items-center justify-between px-3 py-2 text-sm transition-colors', active(it.href) ? 'bg-bone text-ink' : 'text-bone-2 hover:bg-ink-2 hover:text-bone')}
                    >
                      {it.label}
                      {it.count ? <span className={cn('font-mono text-[11px]', active(it.href) ? 'text-ink' : 'text-bone')}>{it.count}</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t border-line pt-6 text-sm">
          <p className="truncate text-bone">{user.name}</p>
          <p className="label text-ash">{user.role}</p>
          <div className="flex items-center justify-between">
            <Link href="/" className="label link text-ash" target="_blank">
              Ver sitio
            </Link>
            <form action={signOut}>
              <button className="label flex items-center gap-2 text-ash hover:text-bone">
                <Icon name="logout" size={14} /> Salir
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
