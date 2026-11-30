/**
 * Tipos del contenido editable de CHON.
 * Todo lo que ve el cliente sale de /src/content: la interfaz no guarda textos ni precios.
 */

/** Precio en pesos mexicanos, tal como aparece en la carta. */
export type Precio = number;

/** Una opción con precio propio (tamaños, proteínas, presentaciones). */
export interface Variante {
  nombre: string;
  precio: Precio;
  detalle?: string;
}

/** Una elección sin cambio de precio (estilo de aguachile, salsa, guarnición). */
export interface Eleccion {
  titulo: string;
  opciones: string[];
  nota?: string;
}

/** Fotografía optimizada (la genera `npm run fotos`). */
export interface Foto {
  src: string;
  ancho: number;
  alto: number;
  avif?: string;
  webp?: string;
  /** Color dominante para el estado de carga. */
  color?: string;
  alt?: string;
}

export interface Platillo {
  /** Identificador estable. También es el nombre de su foto: fotos/originales/<id>.jpg */
  id: string;
  nombre: string;
  /** Texto de la carta, con ortografía corregida y sin cambiar el sentido. */
  descripcion?: string;
  /** Solo ingredientes que la carta menciona. */
  ingredientes?: string[];
  /** Precio único. Si hay variantes, la tarjeta muestra "desde". */
  precio?: Precio;
  variantes?: { titulo: string; opciones: Variante[] };
  elecciones?: Eleccion[];
  /** Gramaje o piezas, como en la carta: "500 g", "3 piezas". */
  presentacion?: string;
  /** Lo que incluye (charola y combos). */
  incluye?: string[];
  /** Lleva las salsas de la carta (alitas y boneless). */
  salsas?: boolean;
  /** Marcado con flama en la carta impresa. */
  destacado?: boolean;
  /** Etiqueta escrita por el propio restaurante ("¡La favorita!"). */
  etiqueta?: string;
  nota?: string;
  /** Subsección dentro de la categoría (Pizza: Las de camarón, Especialidades, Clásicas). */
  grupo?: string;
}

export interface Categoria {
  id: string;
  nombre: string;
  /** Texto breve de apoyo. Solo información que está en la carta. */
  bajada?: string;
  /** Nota impresa en la carta para toda la sección. */
  nota?: string;
  platillos: Platillo[];
  /** Ambiente visual de la sección. */
  tono: 'mar' | 'brasa' | 'antojo';
}

export interface Extra {
  nombre: string;
  presentacion: string;
  precio: Precio;
}

export interface Horario {
  /** Texto visible: "Lunes a domingo". */
  dias: string;
  /** 0 = domingo … 6 = sábado. Sirve para proponer horas de reservación. */
  diasSemana: number[];
  /** Formato 24 h: "13:00". */
  abre: string;
  cierra: string;
}

export interface Sucursal {
  id: string;
  nombre: string | null;
  direccion: string | null;
  ciudad: string | null;
  /** Enlace exacto de Google Maps (recomendado) o coordenadas verificadas. */
  mapsUrl: string | null;
  coordenadas: { lat: number; lng: number } | null;
  horarios: Horario[] | null;
  telefono: string | null;
  /** Número de WhatsApp con lada de país, solo dígitos: 5213110000000 */
  whatsapp: string | null;
  foto: Foto | null;
  notas: string | null;
  aceptaReservaciones: boolean | null;
}
