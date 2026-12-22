/** Las cinco etapas del formulario, en orden. */
export const ETAPAS = [
  { id: "negocio", titulo: "Conozcamos tu negocio" },
  { id: "proyecto", titulo: "Tu proyecto digital" },
  { id: "inspiracion", titulo: "Referencias e inspiración" },
  { id: "alcance", titulo: "Alcance y presupuesto" },
  { id: "contacto", titulo: "Información de contacto" },
] as const;

export const TOTAL_ETAPAS = ETAPAS.length;
export const dosDigitos = (n: number) => String(n).padStart(2, "0");
