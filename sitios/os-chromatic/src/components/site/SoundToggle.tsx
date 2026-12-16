'use client';

import { useEffect, useState } from 'react';
import { isSoundOn, onSoundChange, setSound } from '@/lib/ambient';
import { cn } from '@/lib/cn';

/** Interruptor del ambiente sonoro: apagado por defecto, con barras que respiran al estar activo. */
export function SoundToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(isSoundOn());
    return onSoundChange(setOn);
  }, []);
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => void setSound(!on)}
      className={cn('label group flex h-11 items-center gap-2.5 text-ash transition-colors hover:text-bone', className)}
    >
      <span aria-hidden className="flex h-3 items-end gap-[2px]">
        {[0.5, 1, 0.7, 0.35].map((h, i) => (
          <span
            key={i}
            className={cn('block w-px origin-bottom bg-current transition-transform duration-500', on ? 'animate-[eq_1.1s_ease-in-out_infinite_alternate]' : '')}
            style={{ height: '100%', transform: `scaleY(${on ? h : 0.2})`, animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </span>
      Sonido <span className="sr-only">ambiental</span>
      <span aria-hidden className="text-bone-2">{on ? 'Sí' : 'No'}</span>
      <style>{`@keyframes eq{from{transform:scaleY(.2)}to{transform:scaleY(1)}}`}</style>
    </button>
  );
}
