'use client';

import { FileUp, TriangleAlert } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Modal } from '@/components/ui/modal';
import { Select } from '@/components/ui/select';
import { useCrm } from '@/hooks/use-crm';
import { buildImport, decode, FIELDS, parseCsv, type Field, type Parsed } from '@/lib/csv';
import { createProspect } from '@/lib/domain';
import { plural } from '@/lib/format';
import { ctx, runChunked } from '@/lib/store';
import { closeDialog } from '@/lib/ui-store';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const MAX = 5000;

export function ImportDialog() {
  const { data, name } = useCrm();
  const file = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [error, setError] = useState('');
  const [withDups, setWithDups] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [over, setOver] = useState(false);

  // Se compara contra la base al abrir el archivo; no se recalcula mientras se va guardando
  const [base, setBase] = useState(data.prospects);
  const rows = useMemo(() => (parsed ? buildImport(ctx(), parsed, base, name) : []), [parsed, base, name]);
  const good = rows.filter((r) => r.prospect && !r.duplicate);
  const dups = rows.filter((r) => r.duplicate);
  const bad = rows.filter((r) => !r.prospect);
  const chosen = withDups ? rows.filter((r) => r.prospect) : good;

  async function read(f?: File) {
    if (!f) return;
    setError('');
    const p = parseCsv(decode(await f.arrayBuffer()));
    if (!p.rows.length) return setError('El archivo no tiene filas para importar.');
    if (p.rows.length > MAX) return setError(`El archivo tiene ${p.rows.length} filas. Divide en archivos de hasta ${MAX}.`);
    setBase(data.prospects);
    setParsed(p);
  }
  async function go() {
    setProgress(0);
    const c = ctx();
    const groups = chosen.map((r) => createProspect(c, r.prospect!, r.prospect!.id).ops);
    const done = await runChunked(groups, 100, setProgress);
    setProgress(null);
    if (done === groups.length) toast.success(`${plural(done, 'prospecto importado', 'prospectos importados')}`);
    else toast.error(`Se importaron ${done} de ${groups.length}. Vuelve a subir el archivo: los que ya entraron saldrán como duplicados.`);
    closeDialog();
  }

  return (
    <Modal
      open wide onClose={() => progress === null && closeDialog()} title="Importar prospectos"
      description="Archivo CSV de Excel, Google Sheets o cualquier CRM. La primera fila debe tener los títulos."
      footer={parsed && (
        <>
          <Button variant="ghost" disabled={progress !== null} onClick={() => setParsed(null)}>Otro archivo</Button>
          <div className="flex-1" />
          <Button disabled={!chosen.length || progress !== null} onClick={() => void go()}>
            {progress !== null ? `Guardando ${progress} de ${chosen.length}…` : `Importar ${chosen.length}`}
          </Button>
        </>
      )}
    >
      {!parsed ? (
        <div>
          <button
            type="button" onClick={() => file.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
            onDrop={(e) => { e.preventDefault(); setOver(false); void read(e.dataTransfer.files[0]); }}
            className={cn('flex w-full flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-12 text-center transition-colors hover:border-foreground', over && 'border-foreground bg-muted')}
          >
            <FileUp className="size-5 text-muted-foreground" />
            <span className="font-medium">Elegir archivo CSV</span>
            <span className="text-sm text-muted-foreground">Solo el nombre comercial es obligatorio</span>
          </button>
          <input ref={file} type="file" accept=".csv,text/csv,text/plain" className="hidden" aria-label="Archivo CSV" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
          {error && <p role="alert" className="mt-3 text-sm text-brand">{error}</p>}
        </div>
      ) : (
        <div className="grid gap-5">
          <div className="grid grid-cols-3 divide-x rounded-lg border text-center">
            {[[good.length, 'Nuevos'], [dups.length, 'Duplicados'], [bad.length, 'Sin nombre']].map(([n, l]) => (
              <div key={l} className="px-2 py-3"><p className="text-xl font-semibold tabular-nums">{n}</p><p className="text-xs text-muted-foreground">{l}</p></div>
            ))}
          </div>
          {dups.length > 0 && (
            <div className="grid gap-2.5 rounded-lg bg-muted p-3 text-sm">
              <ul className="grid max-h-28 gap-1 overflow-y-auto">
                {dups.slice(0, 50).map((r) => (
                  <li key={r.line} className="flex gap-2"><TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span>Fila {r.line}: <b className="font-medium">{r.prospect!.name}</b> tiene el mismo {r.duplicate!.by} que {r.duplicate!.prospect.name}{r.duplicate!.inFile ? ' (en este archivo)' : ''}</span></li>
                ))}
              </ul>
              <label className="flex items-center gap-2.5 border-t pt-2.5"><Checkbox className="bg-card" checked={withDups} onCheckedChange={(v) => setWithDups(!!v)} />Importar también los duplicados</label>
            </div>
          )}
          <div>
            <p className="mb-2 text-[13px] font-medium">Columnas</p>
            <ul className="divide-y rounded-lg border">
              {parsed.headers.map((h, i) => (
                <li key={i} className="grid grid-cols-2 items-center gap-3 px-3 py-2">
                  <div className="min-w-0"><p className="truncate font-medium">{h || `Columna ${i + 1}`}</p><p className="truncate text-xs text-muted-foreground">{parsed.rows.find((r) => r[i])?.[i] ?? 'Vacía'}</p></div>
                  <Select
                    aria-label={`Campo para ${h}`} value={parsed.mapping[i]}
                    onChange={(e) => { const v = e.target.value as Field | ''; setParsed({ ...parsed, mapping: parsed.mapping.map((m, j) => (j === i ? v : v && m === v ? '' : m)) }); }}
                  >
                    <option value="">No importar</option>
                    {FIELDS.map((f) => <option key={f.key} value={f.key}>{f.header}</option>)}
                  </Select>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
