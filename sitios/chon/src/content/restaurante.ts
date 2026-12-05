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
 * Nada de esta lista se inventó. Fuentes: la carta 2026 (PDF), el pie de su carta de bebidas
 * y su página de Facebook (facebook.com/chonbbq): dirección, teléfono, WhatsApp, correo,
 * Instagram, servicios y "mariscos desde la 1:30 p. m.". El horario completo sigue pendiente.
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
    telefono: '311 181 4797' as string | null,
    /** Solo dígitos con lada de país: "5213110000000". Activa pedidos y reservaciones por WhatsApp. */
    whatsapp: '523112031030' as string | null,
    correo: 'choncomedorbar@gmail.com' as string | null,
  },

  redes: {
    instagram: 'https://www.instagram.com/choncomedorbar/' as string | null,
    facebook: 'https://www.facebook.com/chonbbq' as string | null,
    tiktok: null as string | null,
  },

  /** ¿Toman pedidos por WhatsApp? null = por confirmar (el botón no aparece). */
  // Su publicación del CHON Box pide hacer el pedido por teléfono o WhatsApp.
  pedidosPorWhatsApp: true as boolean | null,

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
      direccion: 'Av. Jacarandas 191, Col. Versalles Sur',
      ciudad: 'Tepic, Nayarit, 63138',
      mapsUrl: null,
      coordenadas: null,
      horarios: null,
      telefono: '311 181 4797',
      whatsapp: '523112031030',
      foto: null,
      notas: 'Ambiente relajado, 12 pantallas con eventos deportivos, mesas al aire libre y servicio para llevar. Mariscos desde la 1:30 p. m.',
      aceptaReservaciones: null,
    },
  ] satisfies Sucursal[] as Sucursal[],

  /** true mientras sea propuesta: marca los datos faltantes. false en producción: los oculta. */
  // Sitio público: lo que todavía falta (como el horario) no se muestra.
  mostrarPendientes: false,

  creditos: { texto: 'Experiencia digital por Vantia', url: null as string | null },
};

export type Restaurante = typeof RESTAURANTE;
