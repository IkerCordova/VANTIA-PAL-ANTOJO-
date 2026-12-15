import { cn } from '@/lib/cn';

/** Campos del panel, sin estado: sirven en componentes de servidor con valores por defecto. */

type Base = { label: string; name: string; hint?: string; className?: string; required?: boolean };

export function Text({ label, name, hint, className, required, ...rest }: Base & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn('flex flex-col', className)}>
      <span className="label text-ash">
        {label}
        {required && ' *'}
      </span>
      <input name={name} required={required} className="field" {...rest} />
      {hint && <span className="mt-2 text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Area({ label, name, hint, className, required, rows = 4, ...rest }: Base & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={cn('flex flex-col', className)}>
      <span className="label text-ash">
        {label}
        {required && ' *'}
      </span>
      <textarea name={name} rows={rows} required={required} className="field resize-y" {...rest} />
      {hint && <span className="mt-2 text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Select({ label, name, hint, className, options, defaultValue, required }: Base & { options: { value: string; label: string }[]; defaultValue?: string | null }) {
  return (
    <label className={cn('flex flex-col', className)}>
      <span className="label text-ash">
        {label}
        {required && ' *'}
      </span>
      <select name={name} defaultValue={defaultValue ?? ''} required={required} className="field bg-ink [color-scheme:dark]">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {hint && <span className="mt-2 text-xs text-ash">{hint}</span>}
    </label>
  );
}

export function Check({ label, name, defaultChecked, hint, className, value }: { label: string; name: string; defaultChecked?: boolean; hint?: string; className?: string; value?: string }) {
  return (
    <label className={cn('flex items-start gap-3 text-sm text-bone-2', className)}>
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-bone)]" />
      <span>
        {label}
        {hint && <span className="mt-1 block text-xs text-ash">{hint}</span>}
      </span>
    </label>
  );
}

export function Checks({ label, name, options, selected }: { label: string; name: string; options: { value: string; label: string }[]; selected: string[] }) {
  return (
    <fieldset>
      <legend className="label mb-3 text-ash">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="choice flex-row items-center gap-2 px-3 py-2 text-sm">
            <input type="checkbox" name={name} value={o.value} defaultChecked={selected.includes(o.value)} className="h-3.5 w-3.5 accent-[var(--color-bone)]" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Section({ title, description, children, className }: { title: string; description?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('grid gap-8 border-t border-line pt-8 lg:grid-cols-[16rem_1fr]', className)}>
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-ash">{description}</p>}
      </div>
      <div className="grid min-w-0 gap-6">{children}</div>
    </section>
  );
}

export function PageHead({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <h1 className="display text-[clamp(2.2rem,4vw,3.4rem)] leading-none">{title}</h1>
        {description && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ash">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </header>
  );
}

export function Badge({ children, tone = 'line' }: { children: React.ReactNode; tone?: 'line' | 'solid' | 'dashed' }) {
  return <span className={cn('label inline-flex items-center whitespace-nowrap border px-2 py-1', tone === 'solid' ? 'border-bone bg-bone text-ink' : tone === 'dashed' ? 'border-dashed border-line-2 text-ash' : 'border-line-2 text-bone-2')}>{children}</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border border-dashed border-line-2 p-8 text-center text-sm text-ash">{children}</p>;
}
