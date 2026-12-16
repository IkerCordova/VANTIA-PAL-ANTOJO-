/**
 * El recorrido del cliente (/experiencia). Cada etapa describe lo que el sitio y el estudio
 * hacen de verdad y enlaza a la herramienta real de esa etapa.
 */
export interface EtapaExperiencia {
  id: 'descubre' | 'imagina' | 'disena' | 'consulta' | 'crea' | 'cuidados';
  n: string;
  nombre: string;
  titulo: [string, string];
  texto: string;
  cta: { href: string; label: string };
}

export const EXPERIENCIA: EtapaExperiencia[] = [
  {
    id: 'descubre',
    n: '01',
    nombre: 'Descubre',
    titulo: ['Todo empieza', 'mirando.'],
    texto: 'Recorre la galería y los estilos. Guarda lo que te mueve: una línea, una paleta, una forma. Cada pieza publicada es trabajo real del estudio.',
    cta: { href: '/portafolio', label: 'Ver la galería' },
  },
  {
    id: 'imagina',
    n: '02',
    nombre: 'Imagina',
    titulo: ['Juega con', 'el pigmento.'],
    texto: 'En el Ink Lab cambias pigmento, luz y textura sobre una escultura de tinta. No es tu diseño: es una forma de encontrar la atmósfera de tu pieza antes de describirla.',
    cta: { href: '/ink-lab', label: 'Entrar al Ink Lab' },
  },
  {
    id: 'disena',
    n: '03',
    nombre: 'Diseña',
    titulo: ['Arma', 'tu pieza.'],
    texto: 'En ocho pasos eliges estilo, zona del cuerpo, tamaño, color, artista y fecha, cuentas tu idea y subes referencias. Recibes un folio y, si el estudio tiene tarifas cargadas, un rango orientativo.',
    cta: { href: '/cotizar', label: 'Diseñar mi tatuaje' },
  },
  {
    id: 'consulta',
    n: '04',
    nombre: 'Consulta',
    titulo: ['Una', 'conversación.'],
    texto: 'El artista revisa tu solicitud y te responde con su propuesta, el número de sesiones y las fechas. Si prefieres hablarlo en persona, agenda una consulta de diseño.',
    cta: { href: '/reservar?servicio=consulta', label: 'Agendar consulta' },
  },
  {
    id: 'crea',
    n: '05',
    nombre: 'Crea',
    titulo: ['Tinta', 'sobre piel.'],
    texto: 'Eliges día y hora en la agenda real. El día de la sesión, el diseño final se ajusta sobre tu piel y se trabaja con material de un solo uso.',
    cta: { href: '/reservar', label: 'Reservar sesión' },
  },
  {
    id: 'cuidados',
    n: '06',
    nombre: 'Cuidados',
    titulo: ['La pieza', 'sigue viva.'],
    texto: 'La cicatrización decide cómo se verá tu tatuaje por años. Recorre la guía por etapas, con lo que conviene hacer y evitar en cada una.',
    cta: { href: '/cuidados', label: 'Ver la guía de cuidados' },
  },
];
