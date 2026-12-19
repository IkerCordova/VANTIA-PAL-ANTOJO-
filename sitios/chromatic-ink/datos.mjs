/**
 * CHROMATIC INK · todos los datos del sitio en un solo lugar.
 *
 * Regla: no se inventa nada. Lo que no está confirmado lleva `confirmado: false` o el texto
 * [POR CONFIRMAR], y el sitio lo muestra con una etiqueta "Por confirmar" mientras
 * `mostrarPendientes` sea true. Antes de publicar en el dominio final, se completa y se apaga.
 *
 * Fuentes de la investigación (diciembre 2026):
 *  - Aviso de cambio de nombre en la página de Facebook anterior (Sepiida Tattoo Studio), 18/07/2025,
 *    leído en el espejo público glartent.com. Da la dirección y el WhatsApp.
 *  - Fresha (directorio): "Sepiida Tattoo, Veracruz Sur 270, Centro, 63000 Tepic".
 *  - Capturas de los perfiles de @os.chromatic (Instagram y TikTok) que dio la agencia.
 *  - Letrero del estudio: "CHROMATIC INK · CUSTOM TATTOOS · Oscar Bautista · WhatsApp 311 237 3449".
 */

export const POR_CONFIRMAR = '[POR CONFIRMAR]';

export const SITIO = {
  /** Muestra las etiquetas "Por confirmar" y los espacios para fotos pendientes. Apagar al tener todo. */
  mostrarPendientes: true,
  /** Dominio final. [POR CONFIRMAR]: el estudio aún no tiene dominio propio. */
  url: 'https://chromaticink.mx', // [POR CONFIRMAR] dominio de ejemplo: no se usa hasta que urlConfirmada sea true.
  urlConfirmada: false,
  /** Vista previa en GitHub Pages (se construye con --docs). */
  urlVistaPrevia: 'https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chromatic-ink',
};

export const ESTUDIO = {
  nombre: 'Chromatic Ink',
  nombreLargo: 'Chromatic Ink · Custom Tattoos',
  antes: 'Sepiida Tattoo Studio', // Cambio de nombre anunciado el 18/07/2025.
  ciudad: 'Tepic',
  estado: 'Nayarit',
  whatsapp: '523112373449', // Confirmado: letrero y posts de 2025 ("Agenda al WhatsApp 3112373449").
  whatsappVisible: '311 237 3449',
  direccion: {
    calle: 'Calle Veracruz #270',
    entre: 'entre Prol. Puebla y Eulogio Parra',
    colonia: 'Centro',
    cp: '63000',
    // Publicada por el estudio en el aviso de cambio de nombre (julio 2025). Fresha la lista como "Veracruz Sur 270".
    // [POR CONFIRMAR] que siga vigente.
    confirmado: false,
    // Coordenadas del enlace "Cómo llegar" de su página anterior. [POR CONFIRMAR] que el pin caiga en la puerta.
    lat: 21.5032,
    lng: -104.896,
  },
  /**
   * Horario de la página de Facebook anterior. [POR CONFIRMAR]: puede haber cambiado con el nombre nuevo.
   * Mientras confirmado sea false, no se manda a Google (datos estructurados) y se marca en pantalla.
   */
  horario: {
    confirmado: false,
    dias: [
      { dias: 'Lun a jue', horas: '11:00–14:00 y 16:00–20:00', schema: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], tramos: [['11:00', '14:00'], ['16:00', '20:00']] },
      { dias: 'Viernes', horas: '11:00–14:00 y 15:00–20:00', schema: ['Friday'], tramos: [['11:00', '14:00'], ['15:00', '20:00']] },
      { dias: 'Sábado', horas: '11:00–14:00 y 15:00–18:00', schema: ['Saturday'], tramos: [['11:00', '14:00'], ['15:00', '18:00']] },
      { dias: 'Domingo', horas: POR_CONFIRMAR, schema: [], tramos: [] },
    ],
  },
  redes: {
    instagram: { usuario: '@os.chromatic', url: 'https://www.instagram.com/os.chromatic/', confirmado: true }, // Cuenta del artista.
    tiktok: { usuario: '@os.chromatic', url: 'https://www.tiktok.com/@os.chromatic', confirmado: true },
    // Enlace para compartir que publicó el estudio en el aviso de julio 2025. [POR CONFIRMAR] la URL definitiva de la página.
    facebook: { usuario: 'Chromatic Ink', url: 'https://www.facebook.com/share/16jPrkGoPr/', confirmado: false },
    // [POR CONFIRMAR] ¿El estudio tiene Instagram propio además del de Oscar?
    instagramEstudio: null,
  },
  correo: null, // [POR CONFIRMAR]
  logo: null, // [POR CONFIRMAR] Logo en vector (el tigre del letrero). Mientras, se usa el logotipo tipográfico.
};

/** Estilos confirmados en sus bios: IG "Full color / Neotradicional / Blackwork", TikTok "neotradicional, full color y new school"; "tradi" en su promo de Halloween 2025. */
export const ESTILOS = [
  {
    id: 'color',
    nombre: 'Full Color',
    corto: 'Color',
    texto: 'Color que se ve desde lejos y aguanta. Saturado, con contraste y bien planeado para tu piel.',
    foto: 'criatura-y-hongos',
  },
  {
    id: 'neotradicional',
    nombre: 'Neotradicional',
    corto: 'Neotrad',
    texto: 'Línea firme, composición que sigue tu cuerpo y paleta potente. Con este estilo ganamos en Bogotá.',
    foto: 'calavera-y-flores',
  },
  {
    id: 'new-school',
    nombre: 'New School',
    corto: 'New School',
    texto: 'Exagerado, caricaturesco y lleno de color. Para piezas con personalidad.',
    foto: null, // [POR CONFIRMAR] foto real de un new school del estudio.
  },
  {
    id: 'blackwork',
    nombre: 'Blackwork',
    corto: 'Blackwork',
    texto: 'Puro negro sólido, contraste fuerte y diseños que se leen al instante.',
    foto: null, // [POR CONFIRMAR] foto real de un blackwork del estudio.
  },
  {
    id: 'tradicional',
    nombre: 'Tradicional',
    corto: 'Tradi',
    texto: 'Lo clásico: línea gruesa, pocos colores y diseños que nunca pasan de moda.',
    foto: null, // [POR CONFIRMAR] foto real de un tradicional del estudio.
  },
  // [POR CONFIRMAR] ¿Hacen anime/geek? No aparece en sus bios ni en sus posts; si sí, se agrega aquí.
];

/**
 * Trabajos reales (de los perfiles de @os.chromatic). Fotos de baja resolución tomadas de capturas:
 * [POR CONFIRMAR] originales en alta.
 * No se usa "cristo-en-oracion": en su video aparece con el texto "TATUAJE FEO"; falta confirmar si es trabajo suyo.
 */
export const TRABAJOS = [
  { id: 'pecho-ornamental', titulo: 'Pieza de pecho', artista: 'oscar-bautista', estilos: ['neotradicional', 'color'], zona: 'Pecho', alt: 'Tatuaje neotradicional a color en el pecho: máscara simétrica con ojos dorados' },
  { id: 'criatura-y-hongos', titulo: 'Criatura y hongos', artista: 'oscar-bautista', estilos: ['color', 'neotradicional'], zona: 'Brazo', alt: 'Tatuaje a color en el brazo: criatura con hongos amarillos y rosas, dos vistas' },
  { id: 'calavera-y-flores', titulo: 'Calavera y flores', artista: 'oscar-bautista', estilos: ['neotradicional', 'color'], zona: 'Hombro', alt: 'Tatuaje neotradicional a color en el hombro: calavera con flores naranjas' },
  { id: 'craneo-de-serpiente', titulo: 'Cráneo de serpiente', artista: 'oscar-bautista', estilos: ['neotradicional', 'color'], zona: null, alt: 'Tatuaje neotradicional a color: cráneo de serpiente en tonos morados, rojos y dorados' },
  { id: 'bruno', titulo: 'Bruno', artista: 'oscar-bautista', estilos: ['color'], zona: 'Pierna', alt: 'Tatuaje a color de un perro salchicha llamado Bruno con un sol naranja detrás' },
];

/** Cuántos espacios para fotos pendientes se muestran en la galería y en el portafolio de cada artista. */
export const PORTAFOLIO_PIEZAS = 12;

export const ARTISTAS = [
  {
    id: 'oscar-bautista',
    nombre: 'Oscar Bautista G.',
    alias: 'Os Chromatic',
    foto: 'oscar-bautista',
    fotoAlt: 'Oscar Bautista G., tatuador de Chromatic Ink, con sombrero negro',
    estilos: ['color', 'neotradicional', 'new-school', 'blackwork'],
    instagram: { usuario: '@os.chromatic', url: 'https://www.instagram.com/os.chromatic/' },
    whatsapp: '523112373449', // El del estudio. [POR CONFIRMAR] si tiene uno personal para citas.
    ciudades: ['Tepic', 'Guadalajara'],
    bio: [
      'Tatuador especializado en neotradicional, full color y new school. Le entra también al blackwork.',
      'Primer lugar en la categoría neotradicional y mejor tatuaje del evento en la Expo Internacional de Bogotá 2025.',
    ],
    logros: [{ texto: '1er lugar Neotradicional · Mejor tatuaje del evento', lugar: 'Expo Internacional Bogotá 2025' }],
    proTeam: ['Radiant Colors', 'Hinkarink', 'Alpha Tattoo Supply', 'Ruina y Fortuna'],
  },
  // [POR CONFIRMAR] ¿Hay más artistas en el estudio? En sus redes solo aparece Oscar. Cada artista nuevo va aquí con sus 12 piezas.
];

/**
 * Flash (diseños disponibles). [POR CONFIRMAR] todos: no hay flash publicado que sepamos que siga disponible.
 * Sus historias destacadas de Instagram tienen una llamada "SKETCH DI…" (¿disponibles?): de ahí pueden salir.
 */
export const FLASH = [
  { id: 'flash-1', nombre: POR_CONFIRMAR, tamano: POR_CONFIRMAR, precio: POR_CONFIRMAR, estilo: null, foto: null, pendiente: true },
  { id: 'flash-2', nombre: POR_CONFIRMAR, tamano: POR_CONFIRMAR, precio: POR_CONFIRMAR, estilo: null, foto: null, pendiente: true },
  { id: 'flash-3', nombre: POR_CONFIRMAR, tamano: POR_CONFIRMAR, precio: POR_CONFIRMAR, estilo: null, foto: null, pendiente: true },
];

/** Rifas y promos. Las pasadas son reales (posts de octubre 2025) y sirven de referencia de cómo las hacen. */
export const RIFAS = {
  proxima: null, // [POR CONFIRMAR] premio, precio del boleto, fecha y cómo se rifa.
  pasadas: [
    { titulo: 'Sand Worm de Beetlejuice', detalle: 'Pieza decorativa de madera hecha a mano', boleto: '$100', fecha: 'Octubre 2025', como: 'Se rifó en vivo en su Facebook' },
  ],
  promoTemporada: {
    titulo: 'Promo de Halloween y Día de Muertos',
    detalle: 'Su promo de cada año: blackwork y tradi hasta 12 cm a precio especial.',
    referencia: '$1,000 en 2025 (29 oct – 1 nov)',
    siguiente: POR_CONFIRMAR,
  },
};

export const CIUDADES = [
  {
    id: 'tepic',
    nombre: 'Tepic',
    tipo: 'Estudio fijo',
    texto: 'Aquí está el estudio. Agenda abierta todo el año.',
    foto: 'estudio-letrero',
    fotoAlt: 'Letrero del estudio Chromatic Ink Custom Tattoos con un tigre, en Tepic',
    fechas: null,
  },
  {
    id: 'guadalajara',
    nombre: 'Guadalajara',
    tipo: 'Agenda por temporadas',
    texto: 'Oscar viaja a tatuar a Guadalajara: guest spots con estudios amigos y expos como el Tattoo Music Fest.',
    // [POR CONFIRMAR] próximas fechas y estudio donde reciben en Guadalajara.
    fechas: null,
  },
];

/** Expos donde dijeron que tendrán stand (post del 18/11/2025). [POR CONFIRMAR] fechas. */
export const EXPOS = [
  { nombre: 'Expo Medellín 2026', fecha: POR_CONFIRMAR },
  { nombre: 'Dark Tattoo Festival 2026', fecha: POR_CONFIRMAR },
];

export const PASOS = [
  { n: '01', titulo: 'Cotizas', texto: 'Mándanos tu idea, la zona, el tamaño y una foto de referencia por WhatsApp o con el cotizador de aquí abajo.' },
  { n: '02', titulo: 'Apartas', texto: 'Si te late la cotización, apartas tu fecha con un anticipo. Así tu lugar queda seguro.' },
  { n: '03', titulo: 'Diseño', texto: 'Armamos tu diseño a la medida, pensado para tu cuerpo. Lo ajustamos contigo antes de tatuar.' },
  { n: '04', titulo: 'Cita', texto: 'Llegas descansado y comido, y nos ponemos a darle. Al final te explicamos cómo cuidarlo.' },
];

/** Cuidados: guía general. [POR CONFIRMAR] que Oscar la revise y diga qué crema o film usa. */
export const CUIDADOS = {
  antes: [
    'Duerme bien la noche anterior.',
    'Come algo antes de llegar y trae agua.',
    'Nada de alcohol 24 horas antes.',
    'Ponte ropa cómoda que deje libre la zona.',
    'Llega con la piel sin quemaduras de sol ni heridas.',
  ],
  despues: [
    'Deja la protección el tiempo que te indique tu tatuador.',
    'Lava con agua tibia y jabón neutro, sin tallar, y seca con toques.',
    'Pon una capa delgada de la crema que te recomienden.',
    'No te rasques ni quites costras.',
    'Sin albercas, mar ni sol directo mientras sana.',
    'Ya sanado, usa bloqueador para que el color no se apague.',
  ],
};

/** Preguntas frecuentes. Las respuestas sin dato confirmado lo dicen claro. */
export const PREGUNTAS = [
  {
    p: '¿Cómo cotizo?',
    r: 'Por WhatsApp o con el cotizador de esta página. Mándanos tu idea, la zona del cuerpo, el tamaño aproximado en cm, si lo quieres a color o en negro y una foto de referencia. Con eso te pasamos precio.',
  },
  {
    p: '¿Cuánto es el anticipo?',
    r: 'El anticipo es lo que aparta tu fecha.',
    pendiente: 'Monto, si se descuenta del total y si se reembolsa',
  },
  {
    p: '¿Qué formas de pago aceptan?',
    r: null,
    pendiente: 'Efectivo, transferencia, tarjeta…',
  },
  {
    p: '¿Tatúan a menores de edad?',
    r: 'No. Solo tatuamos a mayores de edad.',
    pendiente: '¿Piden identificación el día de la cita?',
  },
  {
    p: '¿Hacen retoques?',
    r: null,
    pendiente: 'Si el retoque va incluido, en qué plazo y en qué casos',
  },
  {
    p: '¿Hacen diseños originales?',
    r: 'Sí, somos un estudio de custom tattoos: tu diseño se hace a la medida. También puedes traer tu referencia y la adaptamos.',
  },
  {
    p: '¿Atienden en Guadalajara?',
    r: 'Sí, Oscar agenda en Guadalajara por temporadas. Escríbenos y te avisamos cuándo es la próxima.',
  },
];
