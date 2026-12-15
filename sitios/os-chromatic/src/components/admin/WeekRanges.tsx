import { WEEKDAY_LABEL } from '@/lib/labels';

type Range = { weekday: number; start: string; end: string };

/**
 * Semana de lunes a domingo con hasta dos turnos por día (p. ej. 11:00–14:00 y 16:00–20:00).
 * Un día sin horas se considera cerrado.
 */
export function WeekRanges({ prefix, ranges }: { prefix: string; ranges: Range[] }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="border-t border-line">
      <div className="label hidden grid-cols-[8rem_1fr_1fr] gap-4 border-b border-line py-3 text-ash sm:grid">
        <span>Día</span>
        <span>Turno</span>
        <span>Segundo turno (opcional)</span>
      </div>
      {order.map((d) => {
        const day = ranges.filter((r) => r.weekday === d).sort((a, b) => a.start.localeCompare(b.start));
        return (
          <fieldset key={d} className="grid items-center gap-3 border-b border-line py-3 sm:grid-cols-[8rem_1fr_1fr] sm:gap-4">
            <legend className="sr-only">{WEEKDAY_LABEL[d]}</legend>
            <span aria-hidden className="text-sm text-bone-2">
              {WEEKDAY_LABEL[d]}
            </span>
            {[1, 2].map((n) => (
              <div key={n} className="flex items-center gap-2">
                <input type="time" step={900} name={`${prefix}${d}_s${n}`} defaultValue={day[n - 1]?.start.slice(0, 5) ?? ''} aria-label={`${WEEKDAY_LABEL[d]}, ${n === 1 ? 'entrada' : 'entrada del segundo turno'}`} className="field w-full py-2 [color-scheme:dark]" />
                <span className="text-ash" aria-hidden>
                  –
                </span>
                <input type="time" step={900} name={`${prefix}${d}_e${n}`} defaultValue={day[n - 1]?.end.slice(0, 5) ?? ''} aria-label={`${WEEKDAY_LABEL[d]}, ${n === 1 ? 'salida' : 'salida del segundo turno'}`} className="field w-full py-2 [color-scheme:dark]" />
              </div>
            ))}
          </fieldset>
        );
      })}
      <p className="mt-3 text-xs text-ash">Deja un día vacío para marcarlo como cerrado. Las horas son de la zona horaria de la sede.</p>
    </div>
  );
}
