'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY } from '@/lib/env';

declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => string; remove: (id: string) => void };
  }
}

/** Reto anti-bots de Cloudflare. Solo se carga si hay clave configurada. */
export function Turnstile({ onToken }: { onToken: (token: string | undefined) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let id: string | null = null;
    const mount = () => {
      if (!box.current || !window.turnstile || id) return;
      id = window.turnstile.render(box.current, { sitekey: TURNSTILE_SITE_KEY, theme: 'dark', callback: onToken, 'expired-callback': () => onToken(undefined) });
    };
    const t = window.setInterval(mount, 300);
    mount();
    return () => {
      window.clearInterval(t);
      if (id) window.turnstile?.remove(id);
    };
  }, [onToken]);
  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="lazyOnload" />
      <div ref={box} />
    </>
  );
}
