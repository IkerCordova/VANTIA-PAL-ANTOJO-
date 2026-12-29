import { norm, phoneKey } from './format';
import type { Prospect } from './types';

type Keys = Partial<Pick<Prospect, 'id' | 'name' | 'phone' | 'whatsapp' | 'email'>>;
export interface Duplicate { prospect: Prospect; by: 'teléfono' | 'correo' | 'nombre' }

const mail = (s?: string) => (s ?? '').trim().toLowerCase();

/** Índice para comparar cientos de filas sin recorrer toda la base cada vez */
export function duplicateIndex(all: Prospect[]) {
  const phones = new Map<string, Prospect>();
  const emails = new Map<string, Prospect>();
  const names = new Map<string, Prospect>();
  const add = (p: Prospect) => {
    for (const n of [p.phone, p.whatsapp]) if (phoneKey(n)) phones.set(phoneKey(n), p);
    if (mail(p.email)) emails.set(mail(p.email), p);
    if (norm(p.name)) names.set(norm(p.name), p);
  };
  all.forEach(add);
  const find = (x: Keys): Duplicate | null => {
    const other = (p?: Prospect) => (p && p.id !== x.id ? p : undefined);
    for (const n of [x.phone, x.whatsapp]) {
      const p = n && phoneKey(n) ? other(phones.get(phoneKey(n))) : undefined;
      if (p) return { prospect: p, by: 'teléfono' };
    }
    const e = mail(x.email) ? other(emails.get(mail(x.email))) : undefined;
    if (e) return { prospect: e, by: 'correo' };
    const n = x.name && norm(x.name) ? other(names.get(norm(x.name))) : undefined;
    return n ? { prospect: n, by: 'nombre' } : null;
  };
  return { find, add };
}
