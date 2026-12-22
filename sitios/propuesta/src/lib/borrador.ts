import { VALORES_INICIALES, type Respuestas } from "./esquema";

/**
 * Guardado automático mientras se contesta. Vive en el navegador del prospecto
 * para que no pierda nada si cierra WhatsApp o se queda sin señal; se borra al
 * enviar o a los 7 días. Las solicitudes enviadas se guardan en Supabase.
 */
const CLAVE = "vantia:borrador:1";
const VIGENCIA = 7 * 24 * 60 * 60 * 1000;

export type Borrador = { respuestas: Respuestas; paso: string; etapa: number; guardado: number };

export function leerBorrador(): Borrador | null {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const b = JSON.parse(crudo) as Partial<Borrador>;
    if (typeof b.guardado !== "number" || Date.now() - b.guardado > VIGENCIA || !b.respuestas) {
      borrarBorrador();
      return null;
    }
    // Solo se aceptan campos conocidos y del tipo esperado: un borrador de una
    // versión anterior del formulario no debe romper la actual.
    const respuestas = { ...VALORES_INICIALES } as Record<string, unknown>;
    for (const [k, inicial] of Object.entries(VALORES_INICIALES)) {
      const v = (b.respuestas as Record<string, unknown>)[k];
      const mismoTipo = Array.isArray(inicial) ? Array.isArray(v) : v !== null && !Array.isArray(v) && typeof v === typeof inicial;
      if (mismoTipo) respuestas[k] = v;
    }
    respuestas.consentimiento = false; // se vuelve a pedir en cada envío
    return { respuestas: respuestas as Respuestas, paso: typeof b.paso === "string" ? b.paso : "", etapa: Number(b.etapa) || 0, guardado: b.guardado };
  } catch {
    return null;
  }
}

export function guardarBorrador(respuestas: Respuestas, paso: string, etapa: number): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ respuestas, paso, etapa, guardado: Date.now() } satisfies Borrador));
  } catch {
    // Navegación privada o almacenamiento lleno: el formulario sigue funcionando sin borrador.
  }
}

export function borrarBorrador(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {}
}
