'use client';

import { startTransition, useActionState, useState } from 'react';
import { requestReset, signIn } from '@/app/actions/admin/auth';
import { Icon } from '@/components/ui/Icon';

export function LoginForms({ next }: { next: string }) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [login, runLogin, pendingLogin] = useActionState(signIn, null);
  const [reset, runReset, pendingReset] = useActionState(requestReset, null);
  const state = mode === 'login' ? login : reset;

  return (
    <div>
      <p className="label mb-8 text-ash">{mode === 'login' ? 'Entrar' : 'Recuperar acceso'}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          startTransition(() => (mode === 'login' ? runLogin : runReset)(fd));
        }}
        className="grid gap-8"
      >
        <input type="hidden" name="siguiente" value={next} />
        <label className="flex flex-col">
          <span className="label text-ash">Correo</span>
          <input name="email" type="email" autoComplete="username" required className="field" />
        </label>
        {mode === 'login' && (
          <label className="flex flex-col">
            <span className="label text-ash">Contraseña</span>
            <input name="password" type="password" autoComplete="current-password" required className="field" />
          </label>
        )}
        <button type="submit" className="btn btn-solid justify-center" disabled={pendingLogin || pendingReset}>
          {mode === 'login' ? (pendingLogin ? 'Entrando…' : 'Entrar') : pendingReset ? 'Enviando…' : 'Enviar enlace'}
        </button>
        {state?.message && (
          <p role={state.ok ? 'status' : 'alert'} className="flex items-start gap-2 text-sm text-bone-2">
            <Icon name={state.ok ? 'check' : 'alert'} size={14} className="mt-0.5 shrink-0" /> {state.message}
          </p>
        )}
      </form>
      <button type="button" onClick={() => setMode(mode === 'login' ? 'reset' : 'login')} className="label link mt-10 text-ash">
        {mode === 'login' ? 'Olvidé mi contraseña' : 'Volver a entrar'}
      </button>
    </div>
  );
}
