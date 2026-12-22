import { normalizar } from "@/lib/texto";

/**
 * Giros que el formulario reconoce. Al escribir "barbería" o "vendo ropa" se
 * detecta el nicho y se activan sus preguntas (ver adaptativas.ts).
 * Las palabras van sin acentos y también cubren el plural: "dentista" detecta "dentistas".
 */
export type Nicho = { valor: string; etiqueta: string; palabras: string[] };

export const NICHOS: Nicho[] = [
  {
    valor: "restaurante",
    etiqueta: "Restaurante, café o bar",
    palabras: ["restaurante", "restaurant", "cafeteria", "cafe", "bar", "taqueria", "tacos", "pizzeria", "pizza", "marisqueria", "mariscos", "comida", "cocina", "sushi", "hamburguesa", "alitas", "panaderia", "pasteleria", "pasteles", "reposteria", "postres", "heladeria", "paleteria", "food truck", "loncheria", "cenaduria", "cantina", "cerveceria", "banquete", "snack", "elotes", "birria", "antojitos", "dark kitchen", "jugueria", "chef"],
  },
  {
    valor: "hotel",
    etiqueta: "Hotel u hospedaje",
    palabras: ["hotel", "hostal", "hostel", "cabana", "airbnb", "hospedaje", "posada", "glamping", "motel", "resort", "villa", "renta vacacional", "casa de huespedes"],
  },
  {
    valor: "belleza",
    etiqueta: "Barbería, salón o spa",
    palabras: ["barberia", "barber", "barbero", "salon de belleza", "estetica", "peluqueria", "spa", "unas", "manicure", "maquillaje", "maquillista", "pestanas", "cejas", "estilista", "masaje", "depilacion", "cosmetologia", "cosmetologa"],
  },
  {
    valor: "tatuajes",
    etiqueta: "Estudio de tatuajes",
    palabras: ["tatuaje", "tattoo", "tatuador", "tatuadora", "piercing", "perforaciones", "micropigmentacion"],
  },
  {
    valor: "salud",
    etiqueta: "Clínica, dentista o especialista",
    palabras: ["clinica", "dentista", "dental", "odontologia", "odontologo", "consultorio", "medico", "medica", "doctor", "doctora", "psicologo", "psicologa", "psicologia", "terapeuta", "terapia", "nutriologo", "nutriologa", "nutricion", "fisioterapia", "dermatologo", "dermatologa", "dermatologia", "pediatra", "ginecologo", "ginecologa", "oftalmologo", "optica", "laboratorio", "hospital", "veterinaria", "veterinario", "quiropractico", "ortodoncia", "salud", "farmacia", "medicina estetica"],
  },
  {
    valor: "inmobiliaria",
    etiqueta: "Inmobiliaria",
    palabras: ["inmobiliaria", "bienes raices", "casas en venta", "vendo casas", "terreno", "propiedades", "departamentos", "real estate", "asesor inmobiliario", "asesora inmobiliaria", "lotes", "fraccionamiento", "corretaje"],
  },
  {
    valor: "construccion",
    etiqueta: "Constructora o arquitectura",
    palabras: ["constructora", "construccion", "arquitecto", "arquitecta", "arquitectura", "remodelacion", "ingenieria civil", "albanileria", "carpinteria", "herreria", "acabados", "interiorismo", "diseno de interiores", "impermeabilizacion", "aluminio", "vidrio", "canceleria", "concreto"],
  },
  {
    valor: "eventos",
    etiqueta: "Eventos y salones de fiestas",
    palabras: ["evento", "salon de fiestas", "salon de eventos", "boda", "wedding", "xv anos", "quinceanera", "fiestas", "banquetes y eventos", "organizador de eventos", "organizadora de eventos", "festival", "concierto", "congreso", "decoracion de eventos", "terraza para eventos", "jardin de eventos", "dj", "renta de mobiliario", "inflables"],
  },
  {
    valor: "ecommerce",
    etiqueta: "Tienda en línea",
    palabras: ["tienda en linea", "tienda online", "ecommerce", "e-commerce", "vendo por internet", "venta en linea", "ventas en linea", "ventas online", "dropshipping", "marketplace", "mercado libre", "vendo en instagram"],
  },
  {
    valor: "tienda",
    etiqueta: "Tienda física",
    palabras: ["tienda", "boutique", "ropa", "zapateria", "calzado", "joyeria", "ferreteria", "papeleria", "muebleria", "muebles", "abarrotes", "floreria", "flores", "regalos", "jugueteria", "refaccionaria", "refacciones", "celulares", "vinos", "licoreria", "perfumeria", "perfumes", "cosmeticos", "libreria", "deportes", "accesorios", "local comercial", "mayoreo", "distribuidora"],
  },
  {
    valor: "educacion",
    etiqueta: "Escuela, cursos o academia",
    palabras: ["escuela", "academia", "curso", "colegio", "universidad", "capacitacion", "clases", "educacion", "instituto", "guarderia", "kinder", "idiomas", "ingles", "maestro", "maestra", "taller de arte"],
  },
  {
    valor: "fitness",
    etiqueta: "Gimnasio o deporte",
    palabras: ["gimnasio", "gym", "crossfit", "yoga", "pilates", "entrenador", "entrenadora", "box", "artes marciales", "natacion", "padel", "futbol", "danza", "baile", "fitness"],
  },
  {
    valor: "profesional",
    etiqueta: "Profesional independiente",
    palabras: ["abogado", "abogada", "despacho juridico", "contador", "contadora", "contabilidad", "consultor", "consultora", "consultoria", "fotografo", "fotografa", "fotografia", "disenador", "disenadora", "freelance", "coach", "notaria", "notario", "asesor", "asesora", "escritor", "escritora", "musico", "artista", "conferencista", "independiente", "influencer", "traductor", "traductora", "videografo"],
  },
  {
    valor: "servicios",
    etiqueta: "Empresa de servicios",
    palabras: ["servicio", "limpieza", "transporte", "logistica", "seguridad", "mantenimiento", "plomeria", "electricista", "jardineria", "taller mecanico", "mecanico", "autolavado", "mudanza", "fumigacion", "lavanderia", "imprenta", "publicidad", "marketing", "agencia", "viajes", "turismo", "tours", "seguros", "paqueteria", "aire acondicionado", "refrigeracion", "energia solar", "paneles solares", "grua", "renta de autos", "recursos humanos"],
  },
  {
    valor: "startup",
    etiqueta: "Startup o emprendimiento",
    palabras: ["startup", "app", "aplicacion", "software", "saas", "plataforma", "fintech", "tecnologia", "inteligencia artificial", "emprendimiento", "sistema"],
  },
  { valor: "otro", etiqueta: "Otro giro", palabras: [] },
];

export const VALORES_NICHO = NICHOS.map((n) => n.valor) as [string, ...string[]];

/**
 * Detecta el nicho a partir de texto libre. Gana la coincidencia más larga y,
 * si empatan, la que aparece primero en el texto: "salón de fiestas" es eventos
 * aunque "salón de belleza" sea otro nicho. Devuelve null si nada coincide.
 */
export function detectarNicho(texto: string): string | null {
  const t = ` ${normalizar(texto).replace(/[^a-z0-9ñ-]+/g, " ").trim()} `;
  let mejor: { valor: string; largo: number; pos: number } | null = null;
  for (const { valor, palabras } of NICHOS) {
    for (const palabra of palabras) {
      for (const forma of [palabra, `${palabra}s`, `${palabra}es`]) {
        const pos = t.indexOf(` ${forma} `);
        if (pos < 0) continue;
        const largo = palabra.length;
        if (!mejor || largo > mejor.largo || (largo === mejor.largo && pos < mejor.pos)) {
          mejor = { valor, largo, pos };
        }
      }
    }
  }
  return mejor?.valor ?? null;
}
