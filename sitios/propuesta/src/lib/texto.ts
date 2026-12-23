/** Minúsculas y sin acentos. Debe coincidir con privado.normalizar() en la base. */
export const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const primerNombre = (nombre: string) => nombre.trim().split(/\s+/)[0] ?? "";
