import type { Opcion } from "./catalogos";

/**
 * Preguntas que cambian según el negocio y el tipo de página.
 *
 * Para agregar o editar preguntas basta con este archivo: el formulario, la
 * validación del servidor, el correo, el panel y el CSV las leen de aquí.
 * Reglas:
 *   · `id` es único en todo el archivo y no se cambia una vez publicado.
 *   · Todas son opcionales: el prospecto contesta lo que aplique.
 *   · `si` muestra la pregunta solo si otra (del mismo bloque) tiene esa respuesta.
 */
export type Pregunta = {
  id: string;
  texto: string;
  tipo: "una" | "varias" | "texto" | "parrafo";
  opciones?: Opcion[];
  ejemplo?: string;
  si?: { id: string; incluye: string[] };
};

export type Bloque = {
  id: string;
  titulo: string;
  nichos?: string[];
  /** Tipos de página que activan el bloque. */
  tipos?: string[];
  /** Nichos que ya preguntan lo mismo: con ellos, el bloque por tipo no se repite. */
  salvoNichos?: string[];
  preguntas: Pregunta[];
};

const op = (valor: string, etiqueta: string, exclusiva?: boolean): Opcion => ({ valor, etiqueta, exclusiva });
const SI_NO: Opcion[] = [op("si", "Sí"), op("no", "No"), op("no_se", "No lo sé")];
const SUCURSALES: Opcion[] = [op("1", "Una"), op("2_3", "2 o 3"), op("4_mas", "4 o más"), op("0", "Sin local físico")];
const CONTACTO: Opcion[] = [
  op("formulario", "Formulario en la página"),
  op("whatsapp", "WhatsApp"),
  op("llamada", "Llamada"),
  op("cita", "Agendando una cita"),
];
const CITAS: Opcion[] = [
  op("agenda", "Agenda en línea, eligiendo día y hora"),
  op("solicitud", "Solicitud que yo confirmo"),
  op("whatsapp", "WhatsApp"),
  op("sin_cita", "Trabajo sin cita", true),
];

export const BLOQUES: Bloque[] = [
  // ───────────── Por giro ─────────────
  {
    id: "restaurante",
    titulo: "Sobre tu restaurante",
    nichos: ["restaurante"],
    preguntas: [
      { id: "rest_menu", texto: "¿Cómo te gustaría mostrar tu menú?", tipo: "varias", opciones: [op("digital", "Menú digital con fotos y precios"), op("qr", "Con código QR en las mesas"), op("destacados", "Solo los platillos destacados"), op("idiomas", "En varios idiomas")] },
      { id: "rest_reservas", texto: "¿Quieres recibir reservaciones?", tipo: "una", opciones: [op("linea", "Sí, desde la página"), op("whatsapp", "Sí, por WhatsApp"), op("no", "No por ahora")] },
      { id: "rest_pedidos", texto: "¿Quieres recibir pedidos?", tipo: "varias", opciones: [op("domicilio", "A domicilio"), op("recoger", "Para recoger"), op("mesa", "Desde la mesa"), op("no", "No por ahora", true)] },
      { id: "rest_reparto", texto: "¿Quién hace las entregas a domicilio?", tipo: "una", opciones: [op("propio", "Reparto propio"), op("apps", "Apps de entrega"), op("ambos", "Ambos"), op("todavia_no", "Todavía no reparto")], si: { id: "rest_pedidos", incluye: ["domicilio"] } },
      { id: "rest_sucursales", texto: "¿Cuántas ubicaciones tienes?", tipo: "una", opciones: SUCURSALES },
      { id: "rest_ubicacion", texto: "¿Dónde te encuentran tus clientes?", tipo: "texto", ejemplo: "Dirección, zona o enlace de Google Maps" },
    ],
  },
  {
    id: "hotel",
    titulo: "Sobre tu hospedaje",
    nichos: ["hotel"],
    preguntas: [
      { id: "hotel_unidades", texto: "¿Cuántas habitaciones o unidades tienes?", tipo: "una", opciones: [op("1_5", "1 a 5"), op("6_20", "6 a 20"), op("21_50", "21 a 50"), op("50_mas", "Más de 50")] },
      { id: "hotel_reservas", texto: "¿Cómo quieres recibir reservaciones?", tipo: "varias", opciones: [op("motor", "Con disponibilidad y pago en línea"), op("solicitud", "Solicitud que yo confirmo"), op("whatsapp", "WhatsApp"), op("plataforma", "Conectado a una plataforma que ya uso")] },
      { id: "hotel_plataforma", texto: "¿Qué plataforma usas?", tipo: "texto", ejemplo: "Booking, Airbnb, Cloudbeds…", si: { id: "hotel_reservas", incluye: ["plataforma"] } },
      { id: "hotel_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("habitaciones", "Habitaciones y tarifas"), op("amenidades", "Amenidades"), op("experiencias", "Experiencias y tours"), op("eventos", "Bodas y eventos"), op("restaurante", "Restaurante"), op("idiomas", "Versión en inglés")] },
    ],
  },
  {
    id: "belleza",
    titulo: "Sobre tu salón",
    nichos: ["belleza"],
    preguntas: [
      { id: "bel_citas", texto: "¿Cómo quieres recibir citas?", tipo: "varias", opciones: CITAS },
      { id: "bel_elegir", texto: "¿Tus clientes eligen con quién atenderse?", tipo: "una", opciones: SI_NO, si: { id: "bel_citas", incluye: ["agenda", "solicitud"] } },
      { id: "bel_equipo", texto: "¿Cuántas personas atienden?", tipo: "una", opciones: [op("1", "Solo yo"), op("2_4", "2 a 4"), op("5_mas", "5 o más")] },
      { id: "bel_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("precios", "Servicios y precios"), op("galeria", "Galería de trabajos"), op("equipo", "Equipo"), op("productos", "Productos en venta"), op("promos", "Promociones"), op("lealtad", "Programa de clientes frecuentes")] },
    ],
  },
  {
    id: "tatuajes",
    titulo: "Sobre tu estudio",
    nichos: ["tatuajes"],
    preguntas: [
      { id: "tat_artistas", texto: "¿Cuántos artistas trabajan en el estudio?", tipo: "una", opciones: [op("1", "Solo yo"), op("2_4", "2 a 4"), op("5_mas", "5 o más")] },
      { id: "tat_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("artista", "Portafolio por artista"), op("estilo", "Portafolio por estilo"), op("flash", "Diseños flash disponibles"), op("cuidados", "Cuidados y preguntas frecuentes"), op("invitados", "Artistas invitados")] },
      { id: "tat_cotizar", texto: "¿Cómo te gustaría cotizar?", tipo: "varias", opciones: [op("formulario", "Formulario con idea, zona, tamaño y referencias"), op("whatsapp", "WhatsApp"), op("valoracion", "Cita de valoración")] },
      { id: "tat_anticipo", texto: "¿Quieres cobrar el anticipo en línea?", tipo: "una", opciones: SI_NO },
    ],
  },
  {
    id: "salud",
    titulo: "Sobre tu consultorio",
    nichos: ["salud"],
    preguntas: [
      { id: "sal_especialidades", texto: "¿Qué especialidades o tratamientos ofreces?", tipo: "parrafo", ejemplo: "Ortodoncia, implantes, limpieza dental…" },
      { id: "sal_equipo", texto: "¿Cuántos especialistas atienden?", tipo: "una", opciones: [op("1", "Solo yo"), op("2_5", "2 a 5"), op("6_mas", "6 o más")] },
      { id: "sal_citas", texto: "¿Cómo quieres recibir citas?", tipo: "varias", opciones: CITAS },
      { id: "sal_recordatorios", texto: "¿Te servirían recordatorios automáticos de cita?", tipo: "una", opciones: SI_NO, si: { id: "sal_citas", incluye: ["agenda", "solicitud"] } },
      { id: "sal_mostrar", texto: "¿Qué quieres presentar?", tipo: "varias", opciones: [op("perfil", "Trayectoria y cédula profesional"), op("tratamientos", "Servicios y tratamientos"), op("instalaciones", "Instalaciones"), op("testimonios", "Opiniones de pacientes"), op("seguros", "Seguros y formas de pago"), op("articulos", "Artículos informativos")] },
    ],
  },
  {
    id: "inmobiliaria",
    titulo: "Sobre tus propiedades",
    nichos: ["inmobiliaria"],
    preguntas: [
      { id: "inm_operacion", texto: "¿Qué tipo de operaciones manejas?", tipo: "varias", opciones: [op("venta", "Venta"), op("renta", "Renta"), op("preventa", "Preventa y desarrollos"), op("vacacional", "Renta vacacional")] },
      { id: "inm_cantidad", texto: "¿Cuántas propiedades quieres publicar?", tipo: "una", opciones: [op("1_10", "1 a 10"), op("11_50", "11 a 50"), op("51_200", "51 a 200"), op("200_mas", "Más de 200")] },
      { id: "inm_filtros", texto: "¿Con qué filtros debería buscar la gente?", tipo: "varias", opciones: [op("zona", "Zona"), op("precio", "Precio"), op("tipo", "Tipo de propiedad"), op("recamaras", "Recámaras"), op("mapa", "Mapa"), op("superficie", "Superficie")] },
      { id: "inm_interesados", texto: "¿Cómo quieres recibir a los interesados?", tipo: "varias", opciones: [op("formulario", "Formulario por propiedad"), op("whatsapp", "WhatsApp del asesor"), op("visita", "Agendando una visita")] },
      { id: "inm_actualiza", texto: "¿Quién actualizaría las propiedades?", tipo: "una", opciones: [op("equipo", "Mi equipo, desde un panel"), op("vantia", "Prefiero que lo haga VANTIA"), op("crm", "Conectado a mi CRM o portal")] },
      { id: "inm_crm", texto: "¿Qué CRM o portal usas?", tipo: "texto", ejemplo: "EasyBroker, Inmuebles24, Tokko…", si: { id: "inm_actualiza", incluye: ["crm"] } },
    ],
  },
  {
    id: "construccion",
    titulo: "Sobre tus obras y proyectos",
    nichos: ["construccion"],
    preguntas: [
      { id: "con_clientes", texto: "¿Quiénes son tus clientes?", tipo: "varias", opciones: [op("particulares", "Particulares"), op("empresas", "Empresas"), op("gobierno", "Gobierno"), op("desarrolladores", "Desarrolladores")] },
      { id: "con_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("terminados", "Obras terminadas"), op("proceso", "Obras en proceso"), op("servicios", "Servicios"), op("modelos", "Modelos o planos"), op("certificaciones", "Certificaciones"), op("equipo", "Equipo")] },
      { id: "con_cotizar", texto: "¿Cómo te piden una cotización?", tipo: "varias", opciones: CONTACTO },
    ],
  },
  {
    id: "eventos",
    titulo: "Sobre tus eventos",
    nichos: ["eventos"],
    tipos: ["eventos"],
    preguntas: [
      { id: "eve_tipos", texto: "¿Qué tipo de eventos?", tipo: "varias", opciones: [op("bodas", "Bodas"), op("xv", "XV años"), op("infantiles", "Infantiles"), op("corporativos", "Corporativos"), op("conciertos", "Conciertos y festivales"), op("otros", "Otros")] },
      { id: "eve_disponibilidad", texto: "¿Quieres mostrar disponibilidad?", tipo: "una", opciones: [op("calendario", "Sí, con un calendario de fechas"), op("consulta", "Que pregunten por su fecha"), op("no", "No hace falta")] },
      { id: "eve_cotizar", texto: "¿Cómo te gustaría cotizar?", tipo: "varias", opciones: [op("cotizador", "Cotizador por invitados y paquetes"), op("formulario", "Formulario"), op("whatsapp", "WhatsApp")] },
      { id: "eve_mostrar", texto: "¿Qué debería incluir la página?", tipo: "varias", opciones: [op("galeria", "Galería de eventos"), op("paquetes", "Paquetes"), op("invitaciones", "Invitaciones digitales"), op("asistencia", "Confirmación de asistencia"), op("boletos", "Venta de boletos"), op("recorrido", "Recorrido del lugar")] },
      { id: "eve_boletos", texto: "¿Cuántos boletos venderías por evento?", tipo: "texto", ejemplo: "Un aproximado está bien", si: { id: "eve_mostrar", incluye: ["boletos"] } },
      { id: "eve_capacidad", texto: "¿Para cuántas personas?", tipo: "texto", ejemplo: "Por ejemplo, de 50 a 300 invitados" },
    ],
  },
  {
    id: "tienda",
    titulo: "Sobre tu tienda",
    nichos: ["tienda"],
    preguntas: [
      { id: "tie_vende", texto: "¿Qué te gustaría lograr con tus productos?", tipo: "varias", opciones: [op("mostrar", "Mostrarlos sin vender en línea"), op("vender", "Venderlos en línea"), op("apartar", "Que los aparten y recojan en tienda"), op("mayoreo", "Atender mayoreo")] },
      { id: "tie_sucursales", texto: "¿Cuántas ubicaciones tienes?", tipo: "una", opciones: SUCURSALES },
      { id: "tie_temporadas", texto: "¿Cambias de productos por temporada?", tipo: "una", opciones: SI_NO },
    ],
  },
  {
    id: "educacion",
    titulo: "Sobre tu escuela o cursos",
    nichos: ["educacion"],
    preguntas: [
      { id: "edu_modalidad", texto: "¿En qué modalidad enseñas?", tipo: "varias", opciones: [op("presencial", "Presencial"), op("en_vivo", "En línea, en vivo"), op("grabado", "Cursos grabados")] },
      { id: "edu_inscripcion", texto: "¿Cómo quieres recibir inscripciones?", tipo: "varias", opciones: [op("informes", "Solicitud de informes"), op("inscripcion", "Inscripción en línea"), op("pago", "Inscripción con pago en línea"), op("whatsapp", "WhatsApp")] },
      { id: "edu_alumnos", texto: "¿Necesitas un área privada para alumnos?", tipo: "una", opciones: SI_NO },
    ],
  },
  {
    id: "fitness",
    titulo: "Sobre tu gimnasio o academia",
    nichos: ["fitness"],
    preguntas: [
      { id: "fit_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("horarios", "Clases y horarios"), op("planes", "Planes y membresías"), op("entrenadores", "Entrenadores"), op("instalaciones", "Instalaciones"), op("resultados", "Resultados de alumnos")] },
      { id: "fit_reservas", texto: "¿Quieres que reserven su lugar en clase?", tipo: "una", opciones: SI_NO },
      { id: "fit_membresias", texto: "¿Quieres cobrar membresías en línea?", tipo: "una", opciones: SI_NO },
    ],
  },
  {
    id: "profesional",
    titulo: "Sobre tu práctica profesional",
    nichos: ["profesional"],
    preguntas: [
      { id: "pro_mostrar", texto: "¿Qué quieres presentar?", tipo: "varias", opciones: [op("trayectoria", "Trayectoria"), op("servicios", "Servicios"), op("trabajos", "Trabajos o casos"), op("testimonios", "Testimonios"), op("publicaciones", "Publicaciones"), op("prensa", "Prensa y conferencias")] },
      { id: "pro_contacto", texto: "¿Cómo prefieres que te contacten?", tipo: "varias", opciones: CONTACTO },
      { id: "pro_cliente", texto: "¿Quién es tu cliente ideal?", tipo: "texto", ejemplo: "Por ejemplo, empresas medianas de la región" },
    ],
  },
  {
    id: "servicios",
    titulo: "Sobre tus servicios",
    nichos: ["servicios"],
    preguntas: [
      { id: "ser_cobertura", texto: "¿Dónde das servicio?", tipo: "una", opciones: [op("local", "En mi ciudad"), op("regional", "En varios estados"), op("nacional", "En todo el país"), op("internacional", "En varios países")] },
      { id: "ser_cotizar", texto: "¿Cómo quieres que te pidan una cotización?", tipo: "varias", opciones: CONTACTO },
      { id: "ser_mostrar", texto: "¿Qué quieres mostrar?", tipo: "varias", opciones: [op("casos", "Casos de éxito"), op("proceso", "Cómo trabajan"), op("clientes", "Clientes"), op("certificaciones", "Certificaciones"), op("equipo", "Equipo"), op("vacantes", "Bolsa de trabajo")] },
    ],
  },
  {
    id: "startup",
    titulo: "Sobre tu startup",
    nichos: ["startup"],
    preguntas: [
      { id: "sta_etapa", texto: "¿En qué etapa está tu producto?", tipo: "una", opciones: [op("idea", "Idea"), op("prototipo", "Prototipo"), op("mercado", "Ya en el mercado"), op("creciendo", "Creciendo")] },
      { id: "sta_meta", texto: "¿Qué debe lograr la página primero?", tipo: "varias", opciones: [op("validar", "Validar la idea"), op("lista", "Sumar una lista de espera"), op("vender", "Vender"), op("inversion", "Presentarnos a inversionistas"), op("explicar", "Explicar el producto")] },
      { id: "sta_cuentas", texto: "¿Los usuarios necesitarán una cuenta?", tipo: "una", opciones: SI_NO },
    ],
  },
  {
    id: "otro",
    titulo: "Queremos entender tu negocio",
    nichos: ["otro"],
    preguntas: [
      { id: "otr_clientes", texto: "¿Cómo te encuentran y te compran hoy tus clientes?", tipo: "parrafo", ejemplo: "Por recomendación, en Instagram, en mi local…" },
      { id: "otr_accion", texto: "¿Qué debería poder hacer alguien dentro de tu página?", tipo: "parrafo", ejemplo: "Cuéntalo con tus palabras, sin tecnicismos" },
    ],
  },

  // ───────────── Por tipo de página ─────────────
  {
    id: "ecommerce",
    titulo: "Sobre tu tienda en línea",
    nichos: ["ecommerce"],
    tipos: ["ecommerce"],
    preguntas: [
      { id: "eco_cantidad", texto: "¿Cuántos productos quieres vender?", tipo: "una", opciones: [op("1_20", "1 a 20"), op("21_100", "21 a 100"), op("101_500", "101 a 500"), op("500_mas", "Más de 500")] },
      { id: "eco_variantes", texto: "¿Tienen tallas, colores u otras variantes?", tipo: "una", opciones: SI_NO },
      { id: "eco_pagos", texto: "¿Cómo quieres cobrar?", tipo: "varias", opciones: [op("tarjeta", "Tarjeta"), op("msi", "Meses sin intereses"), op("transferencia", "Transferencia"), op("efectivo", "Efectivo en tiendas (OXXO y otras)"), op("paypal", "PayPal"), op("contraentrega", "Contra entrega"), op("no_se", "Necesito orientación", true)] },
      { id: "eco_envios", texto: "¿Cómo entregas?", tipo: "varias", opciones: [op("local", "Entrega local"), op("nacional", "Envío nacional"), op("internacional", "Envío internacional"), op("recoger", "Recoger en tienda"), op("digital", "Son productos digitales")] },
      { id: "eco_inventario", texto: "¿Cómo llevas tu inventario?", tipo: "una", opciones: [op("sistema", "Con un sistema"), op("excel", "En Excel o a mano"), op("sin", "Todavía no lo llevo")] },
      { id: "eco_sistema", texto: "¿Qué sistema usas?", tipo: "texto", ejemplo: "Para revisar si se puede conectar", si: { id: "eco_inventario", incluye: ["sistema"] } },
    ],
  },
  {
    id: "catalogo",
    titulo: "Sobre tu catálogo",
    tipos: ["catalogo"],
    salvoNichos: ["restaurante", "inmobiliaria", "ecommerce"],
    preguntas: [
      { id: "cat_cantidad", texto: "¿Cuántos productos o servicios tendría?", tipo: "una", opciones: [op("1_20", "1 a 20"), op("21_100", "21 a 100"), op("101_500", "101 a 500"), op("500_mas", "Más de 500")] },
      { id: "cat_precios", texto: "¿Quieres mostrar precios?", tipo: "una", opciones: [op("si", "Sí"), op("no", "No, que pregunten"), op("algunos", "Solo en algunos")] },
      { id: "cat_actualiza", texto: "¿Cada cuánto cambia?", tipo: "una", opciones: [op("semana", "Cada semana"), op("mes", "Cada mes"), op("poco", "Casi nunca")] },
    ],
  },
  {
    id: "reservas",
    titulo: "Sobre tus reservas",
    tipos: ["reservas"],
    salvoNichos: ["restaurante", "hotel", "belleza", "salud", "fitness"],
    preguntas: [
      { id: "res_que", texto: "¿Qué se va a reservar?", tipo: "varias", opciones: [op("citas", "Citas"), op("espacios", "Espacios"), op("clases", "Clases o lugares"), op("equipo", "Equipo o vehículos"), op("servicio", "Un servicio a domicilio")] },
      { id: "res_pago", texto: "¿Se paga al reservar?", tipo: "una", opciones: [op("anticipo", "Un anticipo"), op("total", "El total"), op("no", "No"), op("no_se", "No lo sé")] },
      { id: "res_calendario", texto: "¿Dónde llevas tu agenda hoy?", tipo: "texto", ejemplo: "Google Calendar, libreta, un sistema…" },
    ],
  },
  {
    id: "portafolio",
    titulo: "Sobre tu portafolio",
    tipos: ["portafolio"],
    salvoNichos: ["tatuajes"],
    preguntas: [
      { id: "por_trabajos", texto: "¿Qué tipo de trabajos vas a mostrar?", tipo: "texto", ejemplo: "Fotografía, ilustración, proyectos…" },
      { id: "por_cantidad", texto: "¿Cuántos proyectos?", tipo: "una", opciones: [op("1_10", "1 a 10"), op("11_30", "11 a 30"), op("30_mas", "Más de 30")] },
    ],
  },
  {
    id: "plataforma",
    titulo: "Sobre tu plataforma",
    tipos: ["plataforma"],
    preguntas: [
      { id: "pla_usuarios", texto: "¿Quiénes la van a usar?", tipo: "varias", opciones: [op("clientes", "Clientes"), op("equipo", "Mi equipo"), op("proveedores", "Proveedores"), op("publico", "Público en general")] },
      { id: "pla_proceso", texto: "¿Qué proceso quieres resolver?", tipo: "parrafo", ejemplo: "Cómo lo haces hoy y qué te gustaría que pasara solo" },
      { id: "pla_conexiones", texto: "¿Con qué sistemas debe conectarse?", tipo: "texto", ejemplo: "Facturación, CRM, inventario, ninguno…" },
    ],
  },
];

/** Cierra siempre las preguntas adaptativas: ningún proyecto se queda sin espacio. */
export const PREGUNTA_LIBRE: Pregunta = {
  id: "libre",
  texto: "¿Hay algo de tu proyecto que no te hayamos preguntado?",
  tipo: "parrafo",
  ejemplo: "Cualquier detalle, idea o necesidad que no encaje arriba",
};

export type RespuestasAdaptativas = Record<string, string | string[]>;

export function bloquesPara(nicho: string, tipos: string[]): Bloque[] {
  return BLOQUES.filter(
    (b) =>
      b.nichos?.includes(nicho) ||
      (b.tipos?.some((t) => tipos.includes(t)) && !b.salvoNichos?.includes(nicho)),
  );
}

export function preguntaVisible(p: Pregunta, respuestas: RespuestasAdaptativas): boolean {
  if (!p.si) return true;
  const r = respuestas[p.si.id];
  if (r === undefined) return false;
  return (Array.isArray(r) ? r : [r]).some((v) => p.si!.incluye.includes(v));
}

const MAXIMO = { texto: 300, parrafo: 2000 } as const;
export const maximoDe = (p: Pregunta) => (p.tipo === "parrafo" ? MAXIMO.parrafo : MAXIMO.texto);

/**
 * Deja solo respuestas de preguntas que hoy aplican y con valores que existen.
 * Descarta en vez de rechazar: si alguien tenía el formulario abierto cuando se
 * publicó un cambio, su solicitud no se pierde por una opción que ya no está.
 */
export function limpiarAdaptativas(nicho: string, tipos: string[], crudas: RespuestasAdaptativas): RespuestasAdaptativas {
  const limpias: RespuestasAdaptativas = {};
  const preguntas = [...bloquesPara(nicho, tipos).flatMap((b) => b.preguntas), PREGUNTA_LIBRE];
  for (const p of preguntas) {
    const r = crudas[p.id];
    if (r === undefined || !preguntaVisible(p, limpias)) continue;
    if (p.tipo === "texto" || p.tipo === "parrafo") {
      const t = typeof r === "string" ? r.trim().slice(0, maximoDe(p)) : "";
      if (t) limpias[p.id] = t;
      continue;
    }
    const validos = new Set(p.opciones!.map((o) => o.valor));
    const lista = [...new Set(Array.isArray(r) ? r : [r])].filter((v) => validos.has(v));
    if (!lista.length) continue;
    limpias[p.id] = p.tipo === "varias" ? lista : lista[0]!;
  }
  return limpias;
}
