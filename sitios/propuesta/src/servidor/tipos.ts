import type { Estado } from "@/lib/estados";
import type { Seccion } from "@/lib/resumen";

/** Una solicitud como está en la base (sin las columnas internas de búsqueda y huella). */
export type Solicitud = {
  id: string;
  folio: string;
  creado_en: string;
  actualizado_en: string;
  estado: Estado;
  nombre: string;
  negocio: string;
  correo: string;
  whatsapp: string;
  pais_contacto: string;
  horario: string;
  ciudad: string;
  pais: string;
  giro: string;
  nicho: string;
  descripcion: string;
  tipos: string[];
  funcionalidades: string[];
  referencias: string[];
  nivel: string;
  presupuesto: string;
  plazo: string;
  resumen: Seccion[];
  consentimiento_en: string;
  consentimiento_version: string;
  posible_spam: boolean;
  aviso_estado: "pendiente" | "enviado" | "error" | "sin_configurar";
  aviso_error: string | null;
  aviso_en: string | null;
};
export type Renglon = Pick<Solicitud, "id" | "folio" | "creado_en" | "estado" | "nombre" | "negocio" | "nicho" | "tipos" | "presupuesto" | "whatsapp" | "posible_spam">;
export type Nota = { id: string; contenido: string; creado_en: string };
export type Cambio = { id: number; anterior: string | null; nuevo: string; creado_en: string };
export type Ajustes = { tiempo_respuesta: string; correos_aviso: string[] };
export type Metricas = {
  total: number;
  enviadas: number;
  convertidas: number;
  estados: Partial<Record<Estado, number>>;
  nichos: Record<string, number>;
  presupuestos: Record<string, number>;
  semanas: { inicio: string; n: number }[];
};
