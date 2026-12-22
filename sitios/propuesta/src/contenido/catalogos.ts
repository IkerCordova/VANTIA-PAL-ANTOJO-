/**
 * Opciones de las preguntas fijas.
 *
 * `valor` es lo que se guarda en la base: no lo cambies en opciones que ya se
 * usaron. `etiqueta` es lo que se lee y se puede editar cuando quieras.
 * `exclusiva` marca opciones que no se combinan con otras ("Ninguna").
 */
export type Opcion = { valor: string; etiqueta: string; detalle?: string; exclusiva?: boolean };

export const SITUACION: Opcion[] = [
  { valor: "establecido", etiqueta: "Sí, ya está establecido" },
  { valor: "comenzando", etiqueta: "Estoy comenzando" },
  { valor: "idea", etiqueta: "Estoy desarrollando la idea" },
  { valor: "nuevo", etiqueta: "Es un proyecto nuevo" },
];

export const PRESENCIA: Opcion[] = [
  { valor: "web", etiqueta: "Página web" },
  { valor: "instagram", etiqueta: "Instagram" },
  { valor: "facebook", etiqueta: "Facebook" },
  { valor: "tiktok", etiqueta: "TikTok" },
  { valor: "whatsapp", etiqueta: "WhatsApp Business" },
  { valor: "maps", etiqueta: "Google Maps" },
  { valor: "ninguna", etiqueta: "Ninguna", exclusiva: true },
];

export const TIPOS: Opcion[] = [
  { valor: "corporativa", etiqueta: "Página web corporativa", detalle: "Quién eres, qué haces y por qué elegirte" },
  { valor: "landing", etiqueta: "Landing page", detalle: "Una sola página enfocada en convertir" },
  { valor: "ecommerce", etiqueta: "Tienda online / E-commerce", detalle: "Vende y cobra en línea" },
  { valor: "catalogo", etiqueta: "Catálogo digital", detalle: "Muestra tus productos sin cobrar en línea" },
  { valor: "reservas", etiqueta: "Página de reservas y citas", detalle: "Tu agenda, abierta todo el día" },
  { valor: "eventos", etiqueta: "Página para eventos", detalle: "Bodas, conciertos, congresos y más" },
  { valor: "portafolio", etiqueta: "Portafolio profesional", detalle: "Tu trabajo, bien presentado" },
  { valor: "plataforma", etiqueta: "Plataforma personalizada", detalle: "Un sistema hecho para tu operación" },
  { valor: "asesoria", etiqueta: "No estoy seguro, necesito asesoría", detalle: "Lo definimos contigo", exclusiva: true },
];

export const OBJETIVOS: Opcion[] = [
  { valor: "clientes", etiqueta: "Conseguir más clientes" },
  { valor: "ventas", etiqueta: "Incrementar ventas" },
  { valor: "reservaciones", etiqueta: "Recibir reservaciones" },
  { valor: "servicios", etiqueta: "Mostrar mis servicios" },
  { valor: "imagen", etiqueta: "Mejorar mi imagen profesional" },
  { valor: "automatizar", etiqueta: "Automatizar procesos" },
  { valor: "conocer", etiqueta: "Dar a conocer mi negocio" },
  { valor: "otro", etiqueta: "Otro" },
];

export const FUNCIONALIDADES: Opcion[] = [
  { valor: "formularios", etiqueta: "Formularios de contacto" },
  { valor: "whatsapp", etiqueta: "Integración con WhatsApp" },
  { valor: "reservas", etiqueta: "Sistema de reservas" },
  { valor: "pagos", etiqueta: "Pagos en línea" },
  { valor: "catalogo", etiqueta: "Catálogo de productos" },
  { valor: "panel", etiqueta: "Panel administrativo" },
  { valor: "chatbot", etiqueta: "Chatbot con inteligencia artificial" },
  { valor: "automatizaciones", etiqueta: "Automatizaciones" },
  { valor: "redes", etiqueta: "Integración con redes sociales" },
  { valor: "seo", etiqueta: "SEO y posicionamiento" },
  { valor: "galeria", etiqueta: "Galería de imágenes y videos" },
  { valor: "maps", etiqueta: "Integración con Google Maps" },
  { valor: "no_seguro", etiqueta: "No estoy seguro", exclusiva: true },
];

export const ESTILOS: Opcion[] = [
  { valor: "minimalista", etiqueta: "Minimalista" },
  { valor: "elegante", etiqueta: "Elegante y exclusivo" },
  { valor: "tecnologico", etiqueta: "Moderno y tecnológico" },
  { valor: "corporativo", etiqueta: "Corporativo" },
  { valor: "creativo", etiqueta: "Creativo e innovador" },
  { valor: "comercial", etiqueta: "Comercial y orientado a ventas" },
  { valor: "sin_preferencia", etiqueta: "No tengo una preferencia definida", exclusiva: true },
];

export const MATERIAL: Opcion[] = [
  { valor: "todo", etiqueta: "Sí, tengo todo" },
  { valor: "algo", etiqueta: "Tengo algunas cosas" },
  { valor: "nada", etiqueta: "No, necesito ayuda" },
];

export const NIVELES: Opcion[] = [
  { valor: "basico", etiqueta: "Básico", detalle: "Presencia digital profesional" },
  { valor: "intermedio", etiqueta: "Intermedio", detalle: "Diseño personalizado y funcionalidades adicionales" },
  { valor: "avanzado", etiqueta: "Avanzado", detalle: "Experiencia digital completa y automatizaciones" },
  { valor: "personalizado", etiqueta: "Personalizado", detalle: "Necesito algo más específico" },
  { valor: "no_se", etiqueta: "No tengo conocimiento suficiente para decidir", detalle: "Te orientamos según tus objetivos" },
];

export const PRESUPUESTOS: Opcion[] = [
  { valor: "r5_7", etiqueta: "$4,999 – $7,000 MXN" },
  { valor: "r7_10", etiqueta: "$7,000 – $10,000 MXN" },
  { valor: "r10_20", etiqueta: "$10,000 – $20,000 MXN" },
  { valor: "r20_mas", etiqueta: "Más de $20,000 MXN" },
  { valor: "sin_definir", etiqueta: "Todavía no tengo un presupuesto definido" },
  { valor: "recomendacion", etiqueta: "Quiero recibir una recomendación de VANTIA" },
];

export const PLAZOS: Opcion[] = [
  { valor: "pronto", etiqueta: "Lo antes posible" },
  { valor: "s2_4", etiqueta: "En 2-4 semanas" },
  { valor: "m1_2", etiqueta: "En 1-2 meses" },
  { valor: "m3_mas", etiqueta: "En 3 meses o más" },
  { valor: "flexible", etiqueta: "Todavía no tengo una fecha definida" },
];

export const HORARIOS: Opcion[] = [
  { valor: "manana", etiqueta: "Por la mañana" },
  { valor: "tarde", etiqueta: "Por la tarde" },
  { valor: "noche", etiqueta: "Por la noche" },
  { valor: "cualquiera", etiqueta: "A cualquier hora" },
];

export const etiquetaDe = (lista: Opcion[], valor: string) =>
  lista.find((o) => o.valor === valor)?.etiqueta ?? valor;
