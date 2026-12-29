import { TABLES, type Data, type Op, type Table } from './types';

type Row = { id: string };

/** Aplica operaciones en memoria y devuelve también las inversas (para deshacer o revertir si el guardado falla). */
export function applyOps(data: Data, ops: Op[], now = new Date().toISOString()): { data: Data; inverse: Op[] } {
  const maps = new Map<Table, Map<string, Row>>();
  const open = (t: Table) => {
    let m = maps.get(t);
    if (!m) maps.set(t, (m = new Map((data[t] as Row[]).map((r) => [r.id, r]))));
    return m;
  };
  const inverse: Op[] = [];
  for (const o of ops) {
    const m = open(o.table);
    if (o.op === 'insert') {
      m.set(o.row.id, o.row);
      inverse.unshift({ op: 'delete', table: o.table, id: o.row.id });
      continue;
    }
    const prev = m.get(o.id);
    if (!prev) continue;
    if (o.op === 'delete') {
      m.delete(o.id);
      inverse.unshift({ op: 'insert', table: o.table, row: prev } as Op);
    } else {
      const before = Object.fromEntries(Object.keys(o.patch).map((k) => [k, (prev as unknown as Record<string, unknown>)[k]]));
      m.set(o.id, { ...prev, ...o.patch, ...('updated_at' in prev ? { updated_at: now } : {}) } as Row);
      inverse.unshift({ op: 'update', table: o.table, id: o.id, patch: before } as Op);
    }
  }
  const next = { ...data } as Record<Table, unknown>;
  for (const t of TABLES) if (maps.has(t)) next[t] = [...maps.get(t)!.values()];
  return { data: next as unknown as Data, inverse };
}
