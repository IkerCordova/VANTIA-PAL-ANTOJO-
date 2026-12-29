'use client';

import { useCallback, useEffect, useState } from 'react';

/** Estado que se recuerda entre visitas (filtros, vistas). Se lee después de montar para no chocar con el HTML exportado. */
export function usePersisted<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`vantia.${key}`);
      if (raw === null) return;
      const v = JSON.parse(raw);
      const isObj = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x);
      setValue(isObj(initial) ? { ...initial, ...(isObj(v) ? v : {}) } : typeof v === typeof initial ? v : initial);
    } catch { /* preferencia dañada: se queda la inicial */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback((v: T | ((p: T) => T)) => {
    setValue((p) => {
      const n = v instanceof Function ? v(p) : v;
      try { localStorage.setItem(`vantia.${key}`, JSON.stringify(n)); } catch { /* sin espacio: solo dura esta visita */ }
      return n;
    });
  }, [key]);
  return [value, update];
}
