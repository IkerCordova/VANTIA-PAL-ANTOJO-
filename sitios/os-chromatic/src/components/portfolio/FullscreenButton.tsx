'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/Icon';

/** Abre la imagen de la obra a pantalla completa (API nativa del navegador). */
export function FullscreenButton({ target }: { target: string }) {
  const [supported, setSupported] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setSupported(Boolean(document.fullscreenEnabled));
    const sync = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.querySelector<HTMLElement>(`[data-fullscreen="${target}"]`)?.requestFullscreen();
      }}
      className="label glass flex h-10 items-center gap-2 px-3 text-bone-2 hover:text-bone"
    >
      <Icon name="expand" size={14} /> {on ? 'Salir' : 'Pantalla completa'}
    </button>
  );
}
