'use client';

import { useRef, useState, useTransition } from 'react';
import { sendContact } from '@/app/actions/contact';
import { Icon } from '@/components/ui/Icon';
import { Field, FormNotice, Honeypot } from '@/components/ui/Form';
import { Turnstile } from '@/components/ui/Turnstile';
import { contactSchema, fieldErrors } from '@/lib/validation';

export function ContactForm({ fallbackHref }: { fallbackHref: string | null }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<{ kind: 'idle' | 'ok' | 'error'; message?: string; code?: string }>({ kind: 'idle' });
  const [pending, start] = useTransition();
  const startedAt = useRef(Date.now());
  const turnstile = useRef<string | undefined>(undefined);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const data = { name: f.get('name'), email: f.get('email'), phone: f.get('phone') ?? '', message: f.get('message'), consent: f.get('consent') === 'on' };
    const local = contactSchema.safeParse(data);
    if (!local.success) {
      setErrors(fieldErrors(local.error));
      return;
    }
    setErrors({});
    start(async () => {
      const res = await sendContact(data, { trap: String(f.get('website') ?? ''), startedAt: startedAt.current, turnstile: turnstile.current });
      if (res.ok) setState({ kind: 'ok' });
      else {
        setErrors(res.fields ?? {});
        setState({ kind: 'error', message: res.message, code: res.code });
      }
    });
  };

  if (state.kind === 'ok') {
    return (
      <FormNotice kind="ok" title="Mensaje enviado">
        Gracias. El estudio te responderá al correo que dejaste.
      </FormNotice>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-8" aria-busy={pending}>
      <Honeypot />
      <div className="grid gap-8 sm:grid-cols-2">
        <Field label="Nombre" name="name" error={errors.name} autoComplete="name" required />
        <Field label="Correo" name="email" type="email" error={errors.email} autoComplete="email" required />
      </div>
      <Field label="Teléfono (opcional)" name="phone" type="tel" error={errors.phone} autoComplete="tel" />
      <Field label="Mensaje" name="message" textarea error={errors.message} required />
      <label className="flex items-start gap-3 text-sm text-bone-2">
        <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-[var(--color-bone)]" aria-invalid={Boolean(errors.consent)} />
        <span>
          Acepto el <a href="/privacidad" className="link text-bone">aviso de privacidad</a> para que el estudio me responda.
          {errors.consent && <span className="mt-1 block text-bone">{errors.consent}</span>}
        </span>
      </label>
      <Turnstile onToken={(t) => (turnstile.current = t)} />
      {state.kind === 'error' && (
        <FormNotice kind="error" title="No se envió">
          {state.message}
          {state.code === 'not_configured' && fallbackHref && (
            <a href={fallbackHref} target="_blank" rel="noopener noreferrer" className="link mt-3 block text-bone">
              Escribir por WhatsApp
            </a>
          )}
        </FormNotice>
      )}
      <button type="submit" className="btn btn-solid justify-self-start" disabled={pending}>
        {pending ? 'Enviando…' : 'Enviar mensaje'} <Icon name="arrow" size={16} />
      </button>
    </form>
  );
}
