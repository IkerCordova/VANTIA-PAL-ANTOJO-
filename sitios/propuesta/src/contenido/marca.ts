/** Datos de VANTIA que aparecen en el sitio. Todo lo editable de marca vive aquí. */
export const MARCA = {
  nombre: "VANTIA",
  /** WhatsApp de ventas, con código de país y sin signos. */
  whatsapp: "523111390156",
  /** Precio inicial de los proyectos web, en MXN. */
  precioInicial: "$4,999 MXN",
  tiempoFormulario: "3-5 minutos",
  /** Zona horaria con la que se muestran las fechas en el panel. */
  zonaHoraria: "America/Mazatlan",
} as const;

export const PORTADA = {
  titulo: "Construyamos algo extraordinario.",
  subtitulo:
    "Cuéntanos sobre tu negocio, tus objetivos y lo que necesitas. En VANTIA analizaremos tu proyecto para desarrollar una propuesta digital diseñada específicamente para ti.",
  boton: "Comenzar mi propuesta",
  precio: `Proyectos web desde ${MARCA.precioInicial}`,
} as const;

/** Referencia de inversión en la pregunta de presupuesto: arriba de las opciones y debajo de ellas. */
export const INVERSION = {
  referencia: `Nuestros proyectos web parten desde ${MARCA.precioInicial.replace(" ", "\u00a0")}. El precio final depende de las características, funcionalidades y complejidad de cada proyecto.`,
  titulo: "Tu propuesta será personalizada",
  texto:
    "Estos rangos nos ayudan a recomendarte la mejor solución y no te comprometen a nada. Desarrollamos proyectos de cualquier alcance: la propuesta definitiva siempre es personalizada y se prepara después de analizar lo que necesitas.",
} as const;

export const FINAL = {
  titulo: "Tu proyecto comienza aquí.",
  texto:
    "Hemos recibido tu información. Nuestro equipo analizará los detalles de tu proyecto para preparar una propuesta alineada con tus objetivos.",
} as const;

/**
 * Aviso de privacidad. Cambia `version` cada vez que cambie el texto: cada
 * solicitud guarda la versión que aceptó el prospecto.
 * Los campos vacíos no se muestran; hay que llenarlos antes de operar.
 */
export const PRIVACIDAD = {
  version: "2026-12",
  actualizado: "diciembre de 2026",
  /** Nombre o razón social de quien responde por los datos. */
  responsable: "VANTIA",
  /** Domicilio para oír notificaciones (lo exige la ley mexicana). */
  domicilio: "",
  /** Correo para ejercer derechos ARCO. Si está vacío se ofrece WhatsApp. */
  correo: "",
} as const;
