import { VALORES_INICIALES, type Respuestas } from "@/lib/esquema";

/** Una solicitud completa y válida para las pruebas. */
export const ejemplo = (cambios: Partial<Respuestas> = {}): Respuestas => ({
  ...VALORES_INICIALES,
  negocio: "La Casona",
  giro: "Restaurante de mariscos",
  nicho: "restaurante",
  ciudad: "Tepic",
  situacion: "establecido",
  descripcion: "Mariscos frescos y cocina nayarita desde 1998.",
  presencia: ["instagram", "maps"],
  tipos: ["corporativa", "reservas"],
  objetivos: ["clientes", "reservaciones"],
  funcionalidades: ["whatsapp", "reservas", "maps"],
  adaptativas: { rest_pedidos: ["domicilio"], rest_reparto: "propio" },
  referencias: ["apple.com", ""],
  estilos: ["elegante"],
  material: "algo",
  nivel: "intermedio",
  presupuesto: "r10_20",
  plazo: "m1_2",
  nombre: "Ana Pérez Ruiz",
  correo: "ana@lacasona.mx",
  whatsapp: "311 123 4567",
  horario: "tarde",
  consentimiento: true,
  ...cambios,
});
