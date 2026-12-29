'use client';

import { useSyncExternalStore } from 'react';
import { Toaster } from 'sonner';

const query = '(max-width: 767px)';
const subscribe = (f: () => void) => { const m = matchMedia(query); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };

/** En celular los avisos salen arriba: abajo taparían el botón de guardar y el menú. */
export function Toasts() {
  const mobile = useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => false);
  return (
    <Toaster
      position={mobile ? 'top-center' : 'bottom-right'}
      mobileOffset={{ top: 'calc(4rem + env(safe-area-inset-top))' }}
      toastOptions={{ duration: 5000, style: { fontFamily: 'var(--font-sans)', borderRadius: 10 } }}
    />
  );
}
