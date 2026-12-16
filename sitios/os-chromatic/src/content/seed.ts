import type { Artist, ArtistSchedule, Faq, Location, Service, StudioMedia, StudioSettings, TattooStyle, Work } from '@/lib/types';
import { foto } from './fotos';

/**
 * CONTENIDO INICIAL
 *
 * Es el contenido con el que arranca la base de datos (`npm run seed` lo convierte en
 * supabase/seed.sql) y el que muestra el sitio mientras Supabase no esté conectado.
 * Después, todo se edita desde el panel (/admin).
 *
 * Nada de esto se inventó. Fuentes: perfiles @os.chromatic de Instagram y TikTok
 * (capturas en material/) y el letrero del estudio que aparece en su video fijado.
 * Lo que el estudio no ha confirmado está en null y el sitio lo marca "Por confirmar"
 * mientras `show_pending` sea true.
 */

export { foto, BLUR } from './fotos';

export const IDS = {
  tepic: '0c5d6a3e-0001-4a00-8000-000000000001',
  guadalajara: '0c5d6a3e-0001-4a00-8000-000000000002',
  oscar: '0c5d6a3e-0002-4a00-8000-000000000001',
  consulta: '0c5d6a3e-0003-4a00-8000-000000000001',
  sesion: '0c5d6a3e-0003-4a00-8000-000000000002',
  sesionCompleta: '0c5d6a3e-0003-4a00-8000-000000000003',
  retoque: '0c5d6a3e-0003-4a00-8000-000000000004',
} as const;

export const SETTINGS: StudioSettings = {
  brand_name: 'Os Chromatic',
  // Letrero del estudio: "Chromatic·Ink · Custom Tattoos · Oscar Bautista".
  studio_name: 'Chromatic Ink',
  tagline: 'Custom tattoos',
  description:
    'Estudio de tatuaje de Oscar Bautista G. en Tepic, Nayarit, con agenda en Guadalajara, Jalisco. Diseño a la medida en neotradicional, full color, new school y blackwork.',
  email: null,
  phone: null,
  // Leído del letrero del estudio ("WhatsApp 311 237 3449"). Confirmar antes de publicar.
  whatsapp: '523112373449',
  instagram_url: 'https://www.instagram.com/os.chromatic/',
  tiktok_url: 'https://www.tiktok.com/@os.chromatic',
  facebook_url: null,
  threads_url: 'https://www.threads.net/@os.chromatic',
  currency: 'MXN',
  booking_enabled: true,
  deposit_required: false,
  deposit_type: 'fixed',
  deposit_amount: null,
  min_notice_hours: 48,
  max_advance_days: 90,
  slot_interval_minutes: 60,
  buffer_minutes: 30,
  pending_hold_minutes: 60,
  reminder_hours: [48, 24],
  schedule_confirmed: false,
  cancellation_policy: null,
  payment_methods: null,
  touch_up_policy: null,
  quotes_enabled: true,
  show_estimates: true,
  notify_email: null,
  hero_media: null,
  hero_video_url: null,
  show_pending: true,
};

export const LOCATIONS: Location[] = [
  {
    id: IDS.tepic,
    slug: 'tepic',
    name: 'Tepic',
    city: 'Tepic',
    state: 'Nayarit',
    address: null,
    maps_url: null,
    lat: null,
    lng: null,
    timezone: 'America/Mazatlan',
    phone: null,
    hours: null,
    is_active: true,
    sort: 1,
  },
  {
    id: IDS.guadalajara,
    slug: 'guadalajara',
    name: 'Guadalajara',
    city: 'Guadalajara',
    state: 'Jalisco',
    address: null,
    maps_url: null,
    lat: null,
    lng: null,
    timezone: 'America/Mexico_City',
    phone: null,
    hours: null,
    is_active: true,
    sort: 2,
  },
];

export const STYLES: TattooStyle[] = [
  {
    id: 'neo-traditional',
    slug: 'neotradicional',
    name: 'Neotradicional',
    summary: 'Línea firme, volumen ilustrado y paletas profundas.',
    description:
      'Hereda del tradicional americano la línea firme y la lectura a distancia, y le suma volumen, luz y composición ornamental. Flora, fauna, calaveras y retratos con carácter de ilustración.',
    characteristics: ['Contorno firme de grosor variable', 'Volumen construido con degradados', 'Paletas amplias y saturadas', 'Marcos, flores y elementos ornamentales'],
    detail_level: 4,
    is_offered: true,
    sort: 1,
  },
  {
    id: 'new-school',
    slug: 'new-school',
    name: 'New School',
    summary: 'Exageración, perspectiva y color a máxima saturación.',
    description:
      'Formas infladas, perspectivas imposibles y color al límite. Contornos gruesos y una energía cercana a la ilustración, la animación y el grafiti.',
    characteristics: ['Proporciones exageradas', 'Contornos gruesos', 'Color de alta saturación', 'Brillos y reflejos marcados'],
    detail_level: 4,
    is_offered: true,
    sort: 2,
  },
  {
    id: 'blackwork',
    slug: 'blackwork',
    name: 'Blackwork',
    summary: 'Negro sólido, contraste extremo y patrón.',
    description:
      'El negro como protagonista: grandes masas, patrones y contraste máximo. Funciona en gran formato y como base para cubrir trabajos anteriores.',
    characteristics: ['Masas de negro sólido', 'Contraste con la piel', 'Patrones y texturas', 'Gran lectura a distancia'],
    detail_level: 3,
    is_offered: true,
    sort: 3,
  },
  {
    id: 'black-grey',
    slug: 'black-and-grey',
    name: 'Black & Grey',
    summary: 'Volumen y atmósfera con negro diluido.',
    description:
      'Negro en distintas diluciones para construir piel, volumen y luz sin color. Imaginería religiosa, retratos y escenas con atmósfera.',
    characteristics: ['Degradados suaves', 'Luz y sombra sin color', 'Texturas de piel', 'Profundidad atmosférica'],
    detail_level: 4,
    is_offered: true,
    sort: 4,
  },
  {
    id: 'ornamental',
    slug: 'ornamental',
    name: 'Ornamental',
    summary: 'Simetría, filigrana y formas que siguen la anatomía.',
    description:
      'Simetría y patrones que acompañan el cuerpo. Incluye corrientes recientes como el dark ornamental y el cyber sigilism, de trazos afilados y fluidos.',
    characteristics: ['Simetría', 'Composición que sigue la anatomía', 'Filigrana y trazos afilados', 'Piezas de pecho, espalda y extremidades'],
    detail_level: 4,
    is_offered: true,
    sort: 5,
  },
  {
    id: 'realism',
    slug: 'realismo',
    name: 'Realismo',
    summary: 'Fidelidad fotográfica en retrato, fauna y objeto.',
    description: 'Reproducción fiel de una fotografía: retratos, animales y objetos con transiciones suaves y profundidad de campo.',
    characteristics: ['Transiciones suaves', 'Proporción fotográfica', 'Profundidad de campo', 'Contraste controlado'],
    detail_level: 5,
    is_offered: false,
    sort: 6,
  },
  {
    id: 'fine-line',
    slug: 'fine-line',
    name: 'Fine Line',
    summary: 'Trazo fino y delicado.',
    description: 'Agujas finas y trazo preciso para piezas sutiles de mucho detalle a escala pequeña.',
    characteristics: ['Línea muy fina', 'Detalle a pequeña escala', 'Sombreado ligero'],
    detail_level: 3,
    is_offered: false,
    sort: 7,
  },
  {
    id: 'japanese',
    slug: 'japones',
    name: 'Japonés',
    summary: 'Irezumi: composición de gran formato con reglas propias.',
    description: 'Olas, viento, dragones, koi y flores con una iconografía y una composición de cuerpo completo propias de la tradición japonesa.',
    characteristics: ['Gran formato', 'Fondos de viento y agua', 'Iconografía tradicional'],
    detail_level: 4,
    is_offered: false,
    sort: 8,
  },
  {
    id: 'traditional',
    slug: 'tradicional',
    name: 'Tradicional',
    summary: 'Línea gruesa, paleta limitada, diseño icónico.',
    description: 'Tradicional americano: línea gruesa, paleta corta y diseños icónicos que envejecen con gran legibilidad.',
    characteristics: ['Línea gruesa', 'Paleta limitada', 'Diseños icónicos'],
    detail_level: 2,
    is_offered: false,
    sort: 9,
  },
  {
    id: 'geometric',
    slug: 'geometrico',
    name: 'Geométrico',
    summary: 'Proporción, patrón y precisión.',
    description: 'Formas, proporciones y patrones de base matemática: mandalas, teselados y líneas de precisión.',
    characteristics: ['Simetría', 'Patrones repetidos', 'Línea precisa'],
    detail_level: 3,
    is_offered: false,
    sort: 10,
  },
  {
    id: 'minimalist',
    slug: 'minimalista',
    name: 'Minimalista',
    summary: 'Lo esencial, con espacio negativo.',
    description: 'Pocos trazos, espacio negativo y piezas pequeñas de lectura inmediata.',
    characteristics: ['Pocos elementos', 'Espacio negativo', 'Formato pequeño'],
    detail_level: 1,
    is_offered: false,
    sort: 11,
  },
  {
    id: 'lettering',
    slug: 'lettering',
    name: 'Lettering',
    summary: 'La letra como pieza central.',
    description: 'Caligrafía, chicano, gótico o letra dibujada a mano y diseñada para la zona.',
    characteristics: ['Tipografía a la medida', 'Ritmo y legibilidad', 'Adaptación a la zona'],
    detail_level: 3,
    is_offered: false,
    sort: 12,
  },
  {
    id: 'abstract',
    slug: 'abstracto',
    name: 'Abstracto',
    summary: 'Mancha, trazo y composición libre.',
    description: 'Composiciones libres cercanas a la pintura, sin figura literal: manchas, trazos y texturas.',
    characteristics: ['Composición libre', 'Textura pictórica', 'Sin figura literal'],
    detail_level: 3,
    is_offered: false,
    sort: 13,
  },
];

export const ARTISTS: Artist[] = [
  {
    id: IDS.oscar,
    slug: 'oscar-bautista',
    name: 'Oscar Bautista G.',
    artistic_name: 'Os Chromatic',
    specialty: 'Neotradicional · Full color · New school · Blackwork',
    bio: [
      'Tatuador especializado en estilo neotradicional, full color y new school. También trabaja blackwork y black & grey.',
      'Forma parte del pro team de Radiant Colors, Hinkarink, Alpha Tattoo Supply y Ruina y Fortuna.',
      'Tatúa en Tepic, Nayarit, y en Guadalajara, Jalisco.',
    ],
    years_experience: null,
    style_ids: ['neo-traditional', 'new-school', 'blackwork', 'black-grey', 'ornamental'],
    location_ids: [IDS.tepic, IDS.guadalajara],
    availability_note: null,
    portrait: foto('oscar-bautista', 'Oscar Bautista G., Os Chromatic, con sombrero negro frente a un muro de ladrillo'),
    socials: {
      instagram: 'https://www.instagram.com/os.chromatic/',
      tiktok: 'https://www.tiktok.com/@os.chromatic',
      threads: 'https://www.threads.net/@os.chromatic',
      facebook: null,
    },
    manifesto: null,
    sponsors: ['Radiant Colors', 'Hinkarink', 'Alpha Tattoo Supply', 'Ruina y Fortuna'],
    accepts_bookings: true,
    is_active: true,
    sort: 1,
  },
];

const obra = (w: Omit<Work, 'artist_id' | 'extra_images' | 'is_healed' | 'is_published' | 'session_hours' | 'sessions'>): Work => ({
  artist_id: IDS.oscar,
  extra_images: [],
  is_healed: false,
  is_published: true,
  session_hours: null,
  sessions: null,
  ...w,
});

export const WORKS: Work[] = [
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000001',
    slug: 'pecho-ornamental',
    title: 'Pieza de pecho',
    style_ids: ['neo-traditional', 'ornamental'],
    color_mode: 'full_color',
    body_zone: 'chest',
    description: 'Composición simétrica de lado a lado del pecho: cráneo al centro, ojos encendidos y formas ornamentales que siguen la anatomía.',
    image: foto('pecho-ornamental', 'Tatuaje simétrico a color en el pecho con un cráneo al centro y ojos naranjas encendidos'),
    is_featured: true,
    sort: 1,
  }),
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000002',
    slug: 'criatura-y-hongos',
    title: 'Criatura y hongos',
    style_ids: ['neo-traditional'],
    color_mode: 'full_color',
    body_zone: 'arm',
    description: 'Criatura de ojos en espiral rodeada de hongos y racimos, en paleta saturada. Dos vistas del mismo brazo.',
    image: foto('criatura-y-hongos', 'Dos vistas de un brazo con una criatura de ojos en espiral y hongos amarillos a todo color'),
    is_featured: true,
    sort: 2,
  }),
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000003',
    slug: 'calavera-y-flores',
    title: 'Calavera y flores',
    style_ids: ['neo-traditional'],
    color_mode: 'full_color',
    body_zone: 'arm',
    description: 'Calavera entre flores naranjas, con volumen en verdes y ocres sobre el hombro.',
    image: foto('calavera-y-flores', 'Calavera neotradicional entre flores naranjas tatuada en el hombro'),
    is_featured: true,
    sort: 3,
  }),
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000004',
    slug: 'bruno',
    title: 'Bruno',
    style_ids: ['neo-traditional'],
    color_mode: 'full_color',
    body_zone: null,
    description: 'Retrato de un perro salchicha con halo dorado y nubes, con su nombre en letra.',
    image: foto('bruno', 'Retrato a color de un perro salchicha con halo dorado y el nombre Bruno'),
    is_featured: true,
    sort: 4,
  }),
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000005',
    slug: 'craneo-de-serpiente',
    title: 'Cráneo de serpiente',
    style_ids: ['neo-traditional'],
    color_mode: 'full_color',
    body_zone: null,
    description: 'Cráneo de serpiente en violetas, azules y rojos, con letras debajo.',
    image: foto('craneo-de-serpiente', 'Cráneo de serpiente a color en tonos violeta, azul y rojo'),
    is_featured: false,
    sort: 5,
  }),
  obra({
    id: '0c5d6a3e-0004-4a00-8000-000000000006',
    slug: 'cristo-en-oracion',
    title: 'Cristo en oración',
    style_ids: ['black-grey'],
    color_mode: 'black_grey',
    body_zone: 'arm',
    description: 'Cristo con corona de espinas, manos en oración y rosario, en negro y grises.',
    image: foto('cristo-en-oracion', 'Cristo con corona de espinas y manos en oración en black and grey sobre el brazo'),
    is_featured: false,
    sort: 6,
  }),
];

export const STUDIO_MEDIA: StudioMedia[] = [
  {
    id: '0c5d6a3e-0005-4a00-8000-000000000001',
    category: 'exterior',
    caption: 'Letrero del estudio: Chromatic Ink, Custom Tattoos.',
    image: foto('estudio-letrero', 'Letrero luminoso de Chromatic Ink Custom Tattoos con un tigre, firmado Oscar Bautista'),
    sort: 1,
  },
];

export const SERVICES: Service[] = [
  {
    id: IDS.consulta,
    slug: 'consulta',
    name: 'Consulta de diseño',
    description: 'Revisión de tu idea, zona y tamaño con el artista antes de dibujar.',
    duration_minutes: 30,
    deposit_amount: null,
    requires_deposit: false,
    is_active: true,
    sort: 1,
  },
  {
    id: IDS.sesion,
    slug: 'sesion',
    name: 'Sesión de tatuaje',
    description: 'Bloque de trabajo para piezas pequeñas y medianas.',
    duration_minutes: 180,
    deposit_amount: null,
    requires_deposit: false,
    is_active: true,
    sort: 2,
  },
  {
    id: IDS.sesionCompleta,
    slug: 'sesion-completa',
    name: 'Sesión de día completo',
    description: 'Jornada para piezas grandes o para avanzar proyectos de varias sesiones.',
    duration_minutes: 360,
    deposit_amount: null,
    requires_deposit: false,
    is_active: true,
    sort: 3,
  },
  {
    id: IDS.retoque,
    slug: 'retoque',
    name: 'Retoque',
    description: 'Revisión y retoque de una pieza ya cicatrizada.',
    duration_minutes: 60,
    deposit_amount: null,
    requires_deposit: false,
    is_active: true,
    sort: 4,
  },
];

/** Horario inicial de agenda (por confirmar con el estudio: `schedule_confirmed`). Martes a sábado en Tepic. */
export const SCHEDULES: ArtistSchedule[] = [2, 3, 4, 5, 6].map((weekday, i) => ({
  id: `0c5d6a3e-0006-4a00-8000-00000000000${i + 1}`,
  artist_id: IDS.oscar,
  location_id: IDS.tepic,
  weekday,
  start_time: '11:00',
  end_time: '19:00',
}));

/**
 * Preguntas frecuentes. Las respuestas describen cómo funciona este sitio, que es verdad
 * por construcción. Las que dependen de políticas del estudio (`key`) se responden con
 * los datos de Ajustes, o quedan "Por confirmar".
 */
export const FAQS: Faq[] = [
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000001',
    question: '¿Cuánto cuesta un tatuaje?',
    answer:
      'Depende del tamaño, la zona, el nivel de detalle y el color. El cotizador arma tu solicitud paso a paso y, con las tarifas que el estudio tiene configuradas, te muestra un rango orientativo. El precio final siempre lo confirma el artista al revisar tu idea.',
    sort: 1,
  },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000002',
    question: '¿Cómo puedo reservar?',
    answer:
      'En Reservar eliges el servicio, la sede, el día y un horario libre de la agenda real, y envías tus datos. La cita queda confirmada cuando el estudio la aprueba; te llega un folio y un aviso por correo en cada cambio.',
    sort: 2,
  },
  { id: '0c5d6a3e-0007-4a00-8000-000000000003', key: 'deposit', question: '¿Necesito dejar un depósito?', answer: null, sort: 3 },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000004',
    question: '¿Puedo llevar mi propio diseño?',
    answer:
      'Sí, como referencia. Sube tus imágenes en el cotizador o al reservar. Cada pieza se dibuja a la medida de tu cuerpo y de la zona, para que el resultado sea tuyo.',
    sort: 4,
  },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000005',
    question: '¿Cuánto dura una sesión?',
    answer:
      'Depende de la pieza. Cada servicio indica su duración al reservar y el cotizador estima las horas de trabajo. Las piezas grandes se dividen en varias sesiones.',
    sort: 5,
  },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000006',
    question: '¿Cómo debo prepararme?',
    answer:
      'Duerme bien, come antes de llegar y mantente hidratado. Evita el alcohol el día anterior y usa ropa cómoda que deje libre la zona. Si tienes alguna condición médica o tomas medicamentos, consúltalo antes con tu médico y avísale a tu artista.',
    sort: 6,
  },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000007',
    question: '¿Cuánto tarda en cicatrizar?',
    answer:
      'La capa superficial suele cerrar en unas dos a cuatro semanas y la piel termina de asentarse en las semanas siguientes. Cada piel es distinta: sigue la guía de cuidados y las indicaciones de tu artista.',
    sort: 7,
  },
  { id: '0c5d6a3e-0007-4a00-8000-000000000008', key: 'reschedule', question: '¿Puedo modificar una cita?', answer: null, sort: 8 },
  { id: '0c5d6a3e-0007-4a00-8000-000000000009', key: 'payment_methods', question: '¿Qué métodos de pago aceptan?', answer: null, sort: 9 },
  {
    id: '0c5d6a3e-0007-4a00-8000-000000000010',
    question: '¿Cómo funciona una consulta personalizada?',
    answer:
      'Envías tu idea con el cotizador: estilo, zona, tamaño, color, referencias y presupuesto. Recibes un folio único, el artista revisa la propuesta y te responde con precio, sesiones y fechas. Puedes seguir la conversación por WhatsApp citando tu folio.',
    sort: 10,
  },
];
