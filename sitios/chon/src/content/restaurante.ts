import type { Sucursal } from './tipos';

/**
 * DATOS DEL RESTAURANTE
 *
 * Todo campo en `null` es un dato que el restaurante todavía no ha confirmado.
 * Mientras `mostrarPendientes` sea `true`, la página lo marca como "Por confirmar".
 * Al publicar la versión final:
 *   1. Llenar los campos en `null`.
 *   2. Cambiar `mostrarPendientes` a `false` (lo que siga vacío se oculta).
 *
 * Nada de esta lista se inventó: lo único que vino del restaurante es la carta 2026.
 */
export const RESTAURANTE = {
  nombre: 'CHON',
  /** Título de la carta impresa. */
  edicionCarta: 'Carta 2026',

  /** Dirección creativa: frase principal. Editable. */
  lema: { linea1: 'Mar', linea2: 'con fuego.' },
  bajada:
    'Aguachiles, botanas de camarón y especialidades del mar. Cortes, pizzas y alitas para compartir. La carta completa de CHON, a un toque.',

  /** Logotipo oficial. Mientras sea null se usa el logotipo tipográfico provisional. */
  logo: null as { src: string; ancho: number; alto: number } | null,

  /** Dominio final, con https. Necesario para Open Graph y buscadores. */
  url: null as string | null,

  contacto: {
    /** Teléfono visible, formato libre: "311 000 0000". */
    telefono: null as string | null,
    /** Solo dígitos con lada de país: "5213110000000". Activa pedidos y reservaciones por WhatsApp. */
    whatsapp: null as string | null,
    correo: null as string | null,
  },

  redes: {
    instagram: null as string | null,
    facebook: null as string | null,
    tiktok: null as string | null,
  },

  /** ¿Toman pedidos por WhatsApp? null = por confirmar (el botón no aparece). */
  pedidosPorWhatsApp: null as boolean | null,

  reservaciones: {
    /** null = por confirmar. Si el restaurante no reserva, poner false y la sección se convierte en "Visítanos". */
    habilitadas: null as boolean | null,
    /**
     * Endpoint propio (opcional). Si existe, la solicitud se envía por POST en JSON
     * y el restaurante la confirma desde su sistema. Si no, se usa WhatsApp; si tampoco, correo.
     */
    endpoint: null as string | null,
    maxPersonas: 20,
    /** Minutos entre horarios sugeridos cuando la sucursal tiene horario capturado. */
    intervaloMinutos: 30,
  },

  sucursales: [
    {
      id: 'sucursal-1',
      nombre: null,
      direccion: null,
      ciudad: null,
      mapsUrl: null,
      coordenadas: null,
      horarios: null,
      telefono: null,
      whatsapp: null,
      foto: null,
      notas: null,
      aceptaReservaciones: null,
    },
  ] satisfies Sucursal[] as Sucursal[],

  /** true mientras sea propuesta: marca los datos faltantes. false en producción: los oculta. */
  mostrarPendientes: true,

  creditos: { texto: 'Experiencia digital por Vantia', url: null as string | null },
};

export type Restaurante = typeof RESTAURANTE;
