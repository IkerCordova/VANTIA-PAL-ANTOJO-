import { openDB, type IDBPDatabase } from 'idb';
import { emptyData, TABLES, type Data, type Op } from '../types';
import type { Repo } from './types';

/** Datos guardados en este navegador (IndexedDB). Sirve para empezar sin cuenta. */
const DB = 'vantia-ventas';
const open = (): Promise<IDBPDatabase> =>
  openDB(DB, 1, {
    upgrade(db) {
      for (const t of TABLES) db.createObjectStore(t, { keyPath: 'id' });
    },
  });

export function localRepo(): Repo {
  let conn: Promise<IDBPDatabase> | null = null;
  const db = () => (conn ??= open());
  return {
    async load() {
      const d = await db();
      const data = emptyData() as unknown as Record<string, unknown[]>;
      await Promise.all(TABLES.map(async (t) => { data[t] = await d.getAll(t); }));
      return data as unknown as Data;
    },
    async apply(ops) {
      const tx = (await db()).transaction(TABLES, 'readwrite');
      const now = new Date().toISOString();
      try {
        for (const o of ops) {
          const s = tx.objectStore(o.table);
          if (o.op === 'insert') await s.put(o.row);
          else if (o.op === 'delete') await s.delete(o.id);
          else {
            const prev = await s.get(o.id);
            if (!prev) throw new Error('El registro ya no existe');
            await s.put({ ...prev, ...o.patch, ...('updated_at' in prev ? { updated_at: now } : {}) });
          }
        }
        await tx.done;
      } catch (e) {
        try { tx.abort(); } catch { /* ya se había cerrado */ }
        await tx.done.catch(() => {});
        throw e;
      }
    },
  };
}

export async function clearLocal() {
  const d = await open();
  const tx = d.transaction(TABLES, 'readwrite');
  await Promise.all(TABLES.map((t) => tx.objectStore(t).clear()));
  await tx.done;
  d.close();
}
