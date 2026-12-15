'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

export function SetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sb = browserClient();
    const code = new URLSearchParams(window.location.search).get('code');
    (async () => {
      if (code) await sb.auth.exchangeCodeForSession(code);
      const { data } = await sb.auth.getSession();
      setReady(Boolean(data.session));
    })();
    const { data: sub } = sb.auth.onAuthStateChange((_e: string, session: unknown) => { if (session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (ready === null) return <p className="text-ash">Verificando enlace…</p>;
  if (!ready) return <p className="text-bone-2">El enlace venció o ya se usó. Pide uno nuevo desde “Olvidé mi contraseña”.</p>;

  return (
    <form
      className="grid gap-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const a = String(fd.get('password'));
        if (a.length < 10) return setMsg('Usa al menos 10 caracteres.');
        if (a !== String(fd.get('confirm'))) return setMsg('Las contraseñas no coinciden.');
        setBusy(true);
        const { error } = await browserClient().auth.updateUser({ password: a });
        setBusy(false);
        if (error) return setMsg('No se pudo guardar. Pide un enlace nuevo.');
        router.replace('/admin');
      }}
    >
      <label className="flex flex-col">
        <span className="label text-ash">Nueva contraseña</span>
        <input name="password" type="password" autoComplete="new-password" required minLength={10} className="field" />
      </label>
      <label className="flex flex-col">
        <span className="label text-ash">Repítela</span>
        <input name="confirm" type="password" autoComplete="new-password" required className="field" />
      </label>
      <button className="btn btn-solid justify-center" disabled={busy}>
        {busy ? 'Guardando…' : 'Guardar y entrar'}
      </button>
      {msg && (
        <p role="alert" className="text-sm text-bone">
          {msg}
        </p>
      )}
    </form>
  );
}
