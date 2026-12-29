import { isValid, parse, parseISO } from 'date-fns';
import Papa from 'papaparse';
import { PRIORITIES, STAGES } from './catalog';
import { newProspect, type Ctx, type ProspectInput } from './domain';
import { duplicateIndex, type Duplicate } from './duplicates';
import { norm } from './format';
import type { Priority, Prospect, Stage } from './types';
import type { WorkItem } from './work';

export type Field = Exclude<keyof ProspectInput, 'phone_invalid' | 'stage_changed_at'>;
export const FIELDS: { key: Field; header: string; aliases: string[] }[] = [
  { key: 'name', header: 'Nombre comercial', aliases: ['nombre', 'negocio', 'empresa', 'nombre del negocio', 'name', 'business', 'company', 'cliente', 'title'] },
  { key: 'contact_name', header: 'Contacto', aliases: ['encargado', 'propietario', 'dueno', 'persona de contacto', 'contact', 'nombre del encargado', 'propietario o encargado'] },
  { key: 'category', header: 'Categoría', aliases: ['giro', 'category', 'tipo', 'rubro'] },
  { key: 'description', header: 'Descripción', aliases: ['description'] },
  { key: 'city', header: 'Ciudad', aliases: ['city', 'municipio', 'localidad'] },
  { key: 'address', header: 'Dirección', aliases: ['address', 'domicilio', 'ubicacion'] },
  { key: 'website', header: 'Sitio web', aliases: ['web', 'website', 'pagina', 'pagina web', 'url'] },
  { key: 'instagram', header: 'Instagram', aliases: ['ig'] },
  { key: 'facebook', header: 'Facebook', aliases: ['fb'] },
  { key: 'phone', header: 'Teléfono', aliases: ['telefono', 'tel', 'celular', 'phone', 'numero'] },
  { key: 'whatsapp', header: 'WhatsApp', aliases: ['wa', 'whats'] },
  { key: 'email', header: 'Correo', aliases: ['email', 'e mail', 'correo electronico', 'mail'] },
  { key: 'stage', header: 'Etapa', aliases: ['stage', 'estado', 'estatus', 'status'] },
  { key: 'priority', header: 'Prioridad', aliases: ['priority'] },
  { key: 'source', header: 'Fuente', aliases: ['source', 'origen'] },
  { key: 'service', header: 'Servicio', aliases: ['service', 'servicio de interes'] },
  { key: 'value', header: 'Valor potencial', aliases: ['valor', 'monto', 'value', 'precio'] },
  { key: 'probability', header: 'Probabilidad', aliases: ['probability', 'probabilidad de cierre'] },
  { key: 'owner_name', header: 'Responsable', aliases: ['owner', 'vendedor'] },
  { key: 'notes', header: 'Observaciones', aliases: ['notas', 'notes', 'comentarios'] },
  { key: 'first_contact_at', header: 'Primer contacto', aliases: ['fecha de primer contacto'] },
  { key: 'first_contact_channel', header: 'Medio de primer contacto', aliases: ['medio'] },
  { key: 'last_contact_at', header: 'Último contacto', aliases: ['fecha de ultimo contacto'] },
  { key: 'last_contact_result', header: 'Resultado del último contacto', aliases: ['resultado'] },
  { key: 'won_at', header: 'Fecha ganado', aliases: [] },
  { key: 'won_value', header: 'Monto ganado', aliases: [] },
];

export function toCsv(prospects: Prospect[], next: Map<string, WorkItem>) {
  const rows = prospects.map((p) => {
    const r: Record<string, string> = {};
    for (const f of FIELDS) {
      const v = p[f.key];
      r[f.header] =
        f.key === 'stage' ? STAGES.find((s) => s.id === v)!.label
        : f.key === 'priority' ? PRIORITIES.find((s) => s.id === v)!.label
        : v === null || v === undefined ? '' : String(v);
    }
    const n = next.get(p.id);
    r['Próximo seguimiento'] = n?.date ? [n.date, n.time].filter(Boolean).join(' ') : '';
    r['Próxima acción'] = n?.title ?? '';
    r['Agregado'] = p.created_at;
    return r;
  });
  const columns = [...FIELDS.map((f) => f.header), 'Próximo seguimiento', 'Próxima acción', 'Agregado'];
  // escapeFormulae: una celda que empieza con «=» no se ejecuta al abrir el archivo en Excel. BOM: acentos correctos en Excel.
  return `\uFEFF${Papa.unparse({ fields: columns, data: rows.map((r) => columns.map((c) => r[c])) }, { escapeFormulae: true })}`;
}

/** Excel en español guarda en Windows-1252; si el archivo no es UTF-8 válido se lee así. */
export function decode(buf: ArrayBuffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder('windows-1252').decode(buf);
  }
}

export interface Parsed { headers: string[]; rows: string[][]; mapping: (Field | '')[] }
export function parseCsv(text: string): Parsed {
  const out = Papa.parse<string[]>(text.replace(/^\uFEFF/, ''), { skipEmptyLines: 'greedy' });
  const [headers = [], ...rows] = out.data;
  const used = new Set<Field>();
  const pick = (test: (f: (typeof FIELDS)[number]) => boolean) => {
    const f = FIELDS.find((x) => !used.has(x.key) && test(x));
    if (f) used.add(f.key);
    return f?.key ?? '';
  };
  const mapping: (Field | '')[] = headers.map((h) => pick((f) => norm(f.header) === norm(h)));
  headers.forEach((h, i) => {
    if (!mapping[i]) mapping[i] = pick((f) => f.aliases.includes(norm(h)));
  });
  return { headers, rows, mapping };
}

function parseDate(s: string): string | null {
  for (const d of [parseISO(s), parse(s, 'd/M/yyyy', new Date()), parse(s, 'd-M-yyyy', new Date())]) {
    if (isValid(d) && d.getFullYear() > 1990 && d.getFullYear() < 2200) return d.toISOString();
  }
  return null;
}
const parseNumber = (s: string) => {
  const n = Number(s.replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export interface ImportRow { line: number; prospect: Prospect | null; problem: string; duplicate: (Duplicate & { inFile: boolean }) | null }

export function buildImport(c: Ctx, parsed: Parsed, existing: Prospect[], ownerName: string): ImportRow[] {
  const db = duplicateIndex(existing);
  const file = duplicateIndex([]);
  return parsed.rows.map((cells, i) => {
    const x: Record<string, unknown> = {};
    parsed.mapping.forEach((key, col) => {
      // Quita el apóstrofo que se agrega al exportar (solo el que protege =, +, -, @)
      const v = (cells[col] ?? '').trim().replace(/^'(?=[=+\-@])/, '');
      if (!key || !v) return;
      if (key === 'value' || key === 'won_value') x[key] = parseNumber(v);
      else if (key === 'probability') x[key] = Math.min(100, Math.round(parseNumber(v)));
      else if (key.endsWith('_at')) x[key] = parseDate(v);
      else if (key === 'stage') x[key] = STAGES.find((s) => norm(s.label) === norm(v) || s.id === v)?.id as Stage | undefined;
      else if (key === 'priority') x[key] = PRIORITIES.find((s) => s.id === norm(v))?.id as Priority | undefined;
      else x[key] = v;
    });
    for (const k of Object.keys(x)) if (x[k] === undefined || x[k] === null) delete x[k];
    const line = i + 2;
    if (!x.name) return { line, prospect: null, problem: 'Sin nombre comercial', duplicate: null };
    x.name = String(x.name).slice(0, 160);
    x.owner_name ??= ownerName;
    const prospect = newProspect(c, x as unknown as ProspectInput);
    const a = db.find(prospect);
    const b = a ? null : file.find(prospect);
    file.add(prospect);
    return { line, prospect, problem: '', duplicate: a ? { ...a, inFile: false } : b ? { ...b, inFile: true } : null };
  });
}
