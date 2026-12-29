'use client';

import { Search, X } from 'lucide-react';
import { useId, useMemo, useState, type ReactElement, type ReactNode, cloneElement } from 'react';
import { StageIcon } from '@/components/crm/bits';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCrm } from '@/hooks/use-crm';
import { norm } from '@/lib/format';
import type { Prospect } from '@/lib/types';
import { cn } from '@/lib/utils';

export function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: ReactNode; className?: string; children: ReactElement<Record<string, unknown>> }) {
  const id = useId();
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={id} className="text-[13px] font-medium">{label}</Label>
      {cloneElement(children, { id, 'aria-invalid': !!error || undefined, 'aria-describedby': error || hint ? `${id}-h` : undefined })}
      {(error || hint) && <p id={`${id}-h`} className={cn('text-xs', error ? 'text-brand' : 'text-muted-foreground')}>{error || hint}</p>}
    </div>
  );
}

export const matchProspect = (p: Prospect, q: string) => {
  const n = norm(q);
  const d = q.replace(/\D/g, '');
  return norm([p.name, p.contact_name, p.category, p.city, p.email, p.instagram].join(' ')).includes(n) ||
    (d.length >= 3 && `${p.phone} ${p.whatsapp}`.replace(/[^\d ]/g, '').includes(d));
};

export function ProspectPicker({ value, onChange, optional, error, id }: { value: string | null; onChange: (id: string | null) => void; optional?: boolean; error?: boolean; id?: string }) {
  const { data, byId } = useCrm();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const p = value ? byId.get(value) : undefined;
  const list = useMemo(() => {
    const all = q.trim() ? data.prospects.filter((x) => matchProspect(x, q)) : [...data.prospects].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    return all.slice(0, 7);
  }, [data.prospects, q]);
  if (p) {
    return (
      <div className="flex h-11 items-center gap-2.5 rounded-md border border-input bg-muted px-3 md:h-10">
        <StageIcon stage={p.stage} />
        <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cambiar prospecto" className="-mr-2" onClick={() => { onChange(null); setQ(''); }}><X /></Button>
      </div>
    );
  }
  const pick = (x: Prospect) => { onChange(x.id); setOpen(false); };
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground md:top-2.5" />
      <Input
        id={id} value={q} role="combobox" aria-expanded={open} aria-controls="lista-prospectos" aria-invalid={error || undefined} autoComplete="off" className="pl-9"
        placeholder={data.prospects.length ? `Buscar prospecto${optional ? ' (opcional)' : ''}…` : 'Aún no hay prospectos'}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, list.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
          else if (e.key === 'Enter' && open && list[active]) { e.preventDefault(); pick(list[active]); }
        }}
      />
      {open && (list.length > 0 || q) && (
        <ul id="lista-prospectos" role="listbox" className="mt-1 max-h-60 overflow-y-auto rounded-md border bg-card p-1 md:absolute md:inset-x-0 md:z-10 md:shadow-md">
          {list.map((x, i) => (
            <li key={x.id} role="option" aria-selected={i === active}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(x)} className={cn('flex w-full items-center gap-2.5 rounded-sm px-2 py-2.5 text-left md:py-1.5', i === active && 'bg-accent')}>
                <StageIcon stage={x.stage} />
                <span className="truncate">{x.name}</span>
                <span className="ml-auto truncate pl-2 text-xs text-muted-foreground">{x.city || x.category}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="px-2 py-3 text-center text-sm text-muted-foreground">Sin resultados para «{q}»</li>}
        </ul>
      )}
    </div>
  );
}
