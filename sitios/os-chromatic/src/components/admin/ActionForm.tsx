'use client';

import { startTransition, useActionState, useEffect, useRef } from 'react';
import { Icon } from '@/components/ui/Icon';
import type { FormState } from '@/lib/server/admin';
import { cn } from '@/lib/cn';

/** Formulario del panel: envía a una acción de servidor y muestra el resultado. */
export function ActionForm({
  action,
  children,
  submit = 'Guardar',
  className,
  confirm,
  inline,
  resetOnSuccess,
  variant = 'solid',
}: {
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  children?: React.ReactNode;
  submit?: string;
  className?: string;
  confirm?: string;
  inline?: boolean;
  resetOnSuccess?: boolean;
  variant?: 'solid' | 'line';
}) {
  const [state, run, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) form.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        // Sin `action` nativo: React 19 vaciaría el formulario aunque la validación falle.
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
      className={cn(inline ? 'flex flex-wrap items-end gap-3' : 'grid gap-6', className)}
      aria-busy={pending}
    >
      {children}
      <div className={cn('flex flex-wrap items-center gap-4', !inline && 'pt-2')}>
        <button type="submit" disabled={pending} className={cn('btn', variant === 'solid' ? 'btn-solid' : 'btn-line')}>
          {pending ? 'Guardando…' : submit}
        </button>
        {state?.message && (
          <p role={state.ok ? 'status' : 'alert'} className={cn('flex items-center gap-2 text-sm', state.ok ? 'text-bone-2' : 'text-bone')}>
            <Icon name={state.ok ? 'check' : 'alert'} size={14} /> {state.message}
          </p>
        )}
      </div>
      {state?.errors && Object.keys(state.errors).length > 0 && (
        <ul className="grid gap-1 text-sm text-bone" role="alert">
          {Object.entries(state.errors).map(([k, v]) => (
            <li key={k}>· {v}</li>
          ))}
        </ul>
      )}
    </form>
  );
}
