import { useId } from 'react';
import { Icon } from './Icon';
import { cn } from '@/lib/cn';

export function Field({
  label,
  name,
  error,
  textarea,
  hint,
  className,
  ...rest
}: { label: string; name: string; error?: string; textarea?: boolean; hint?: string; className?: string } & React.InputHTMLAttributes<HTMLInputElement> & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const describedBy = [error && `${id}-e`, hint && `${id}-h`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cn('flex flex-col', className)}>
      <label htmlFor={id} className="label text-ash">
        {label}
        {rest.required && <span aria-hidden> *</span>}
      </label>
      {textarea ? (
        <textarea id={id} name={name} rows={5} className="field resize-y" aria-invalid={Boolean(error)} aria-describedby={describedBy} {...(rest as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : (
        <input id={id} name={name} className="field" aria-invalid={Boolean(error)} aria-describedby={describedBy} {...(rest as React.InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {hint && !error && (
        <p id={`${id}-h`} className="mt-2 text-xs text-ash">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} className="mt-2 flex items-center gap-2 text-sm text-bone">
          <Icon name="alert" size={14} /> {error}
        </p>
      )}
    </div>
  );
}

/** Campo trampa para bots, invisible para personas y lectores de pantalla. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute h-0 w-0 overflow-hidden opacity-0">
      <label>
        No llenar
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}

export function FormNotice({ kind, title, children }: { kind: 'ok' | 'error' | 'info'; title: string; children?: React.ReactNode }) {
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={cn('border p-6', kind === 'error' ? 'border-bone border-dashed' : 'border-line-2')}>
      <p className="label flex items-center gap-3 text-bone">
        <Icon name={kind === 'ok' ? 'check' : kind === 'error' ? 'alert' : 'clock'} size={16} />
        {title}
      </p>
      {children && <div className="mt-3 leading-relaxed text-bone-2">{children}</div>}
    </div>
  );
}
