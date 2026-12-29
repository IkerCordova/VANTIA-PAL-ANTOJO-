'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { suggestions, type Suggestion } from '@/lib/insights';
import { settingsOf, useStore } from '@/lib/store';
import type { Data, Prospect, Settings } from '@/lib/types';
import { nextActions, pendingWork, type WorkItem } from '@/lib/work';

interface Crm {
  data: Data;
  now: Date;
  settings: Settings;
  name: string;
  byId: Map<string, Prospect>;
  work: WorkItem[];
  next: Map<string, WorkItem>;
  hints: Suggestion[];
}
const C = createContext<Crm | null>(null);

/** Todo lo derivado se calcula una vez aquí y se comparte: ninguna pantalla lleva su propia cuenta. */
export function CrmProvider({ children }: { children: ReactNode }) {
  const data = useStore((s) => s.data);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    const wake = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', wake);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', wake); };
  }, []);
  const value = useMemo<Crm>(() => {
    // Un registro recién hecho nunca debe quedar «en el futuro» respecto al reloj de pantalla
    const at = new Date(Math.max(now.getTime(), Date.now()));
    const settings = settingsOf(data);
    const work = pendingWork(data, at);
    return {
      data, now: at, settings, work,
      name: data.profiles[0]?.full_name ?? '',
      byId: new Map(data.prospects.map((p) => [p.id, p])),
      next: nextActions(work),
      hints: suggestions(data, work, settings, at),
    };
  }, [data, now]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export function useCrm() {
  const c = useContext(C);
  if (!c) throw new Error('Falta CrmProvider');
  return c;
}
