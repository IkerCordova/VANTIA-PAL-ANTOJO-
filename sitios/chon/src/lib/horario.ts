import type { Horario } from '@/content/tipos';

/** "13:00" → "1:00 p. m." */
export function hora12(h: string) {
  const [hh, mm] = h.split(':').map(Number);
  const sufijo = hh >= 12 ? 'p. m.' : 'a. m.';
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${sufijo}`;
}

const minutos = (h: string) => {
  const [hh, mm] = h.split(':').map(Number);
  return hh * 60 + mm;
};

/** ¿Está abierto ahora? (con horarios que pueden cruzar la medianoche) */
export function abiertoAhora(horarios: Horario[], ahora = new Date()) {
  const dia = ahora.getDay();
  const m = ahora.getHours() * 60 + ahora.getMinutes();
  return horarios.some((h) => {
    const a = minutos(h.abre);
    let c = minutos(h.cierra);
    if (c <= a) c += 24 * 60;
    if (h.diasSemana.includes(dia) && m >= a && m < c) return true;
    const ayer = (dia + 6) % 7;
    return h.diasSemana.includes(ayer) && c > 24 * 60 && m + 24 * 60 < c;
  });
}

/** Horarios sugeridos para reservar un día: desde que abre hasta una hora antes de cerrar. */
export function horariosDelDia(horarios: Horario[], fecha: string, intervalo: number) {
  if (!fecha) return [];
  const [y, mo, d] = fecha.split('-').map(Number);
  const dia = new Date(y, mo - 1, d).getDay();
  const salida: string[] = [];
  for (const h of horarios.filter((x) => x.diasSemana.includes(dia))) {
    const a = minutos(h.abre);
    let c = minutos(h.cierra);
    if (c <= a) c += 24 * 60;
    for (let t = a; t <= c - 60; t += intervalo) {
      const tt = t % (24 * 60);
      salida.push(`${String(Math.floor(tt / 60)).padStart(2, '0')}:${String(tt % 60).padStart(2, '0')}`);
    }
  }
  return [...new Set(salida)];
}

export function fechaLarga(fecha: string) {
  const [y, mo, d] = fecha.split('-').map(Number);
  return new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(y, mo - 1, d),
  );
}

export function hoyISO() {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
}
