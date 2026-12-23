/**
 * Una celda de CSV. Además de las comillas, neutraliza las fórmulas: un
 * prospecto podría escribir =HYPERLINK(…) y Excel lo ejecutaría al abrirlo.
 */
export function celda(valor: unknown): string {
  let t = valor === null || valor === undefined ? "" : String(valor);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/** Con BOM para que Excel respete los acentos. */
export const aCsv = (filas: unknown[][]) => `\uFEFF${filas.map((f) => f.map(celda).join(",")).join("\r\n")}\r\n`;
