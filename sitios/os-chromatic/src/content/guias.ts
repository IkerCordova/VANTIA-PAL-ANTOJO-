/**
 * Textos editoriales: manifiesto, cuidados e higiene.
 *
 * Cuidados e higiene son orientación general para el cliente, no afirmaciones médicas
 * ni certificaciones del estudio. Antes de publicar, el artista debe revisarlos y
 * ajustarlos a su protocolo (por ejemplo, si usa película adhesiva tipo "segunda piel").
 */

export const MANIFIESTO = {
  rotulo: 'Manifiesto',
  frase: ['El color', 'no se aplica.', 'Se construye.'],
  parrafos: [
    'Os Chromatic es el nombre con el que Oscar Bautista G. firma su trabajo. Neotradicional, full color, new school y blackwork: piezas dibujadas para un cuerpo y una zona, no para un catálogo.',
    'Cada tatuaje empieza como una conversación. Tu idea, tus referencias y la anatomía de la zona definen la composición; el color se planea capa por capa para que la pieza se lea desde lejos y aguante el paso del tiempo.',
  ],
  principios: [
    { n: '01', titulo: 'A la medida', texto: 'Custom tattoos: el diseño se dibuja para ti y para la zona. Tus referencias son punto de partida, no un molde.' },
    { n: '02', titulo: 'Color con intención', texto: 'Saturación, contraste y luz pensados para que la pieza se lea a distancia y envejezca bien.' },
    { n: '03', titulo: 'Proceso claro', texto: 'Folio, cotización orientativa, fecha en la agenda real y confirmación del artista. Sabes en qué punto está tu pieza.' },
  ],
};

/**
 * Etapas de la guía de cuidados. Es la misma orientación general de siempre, ordenada en las
 * cinco etapas de la línea de tiempo con "haz" y "evita" por etapa. El artista debe revisarla
 * (tiempos, productos y si usa película tipo "segunda piel") antes de publicarla como definitiva.
 */
export interface EtapaCuidado {
  id: string;
  n: string;
  periodo: string;
  titulo: string;
  resumen: string;
  haz: string[];
  evita: string[];
  /** Señal de alerta propia de la etapa (tomada de SENALES_ALERTA). */
  aviso?: string;
}

export const CUIDADOS: EtapaCuidado[] = [
  {
    id: 'al-terminar',
    n: '01',
    periodo: 'Al terminar la sesión',
    titulo: 'Protege y deja respirar',
    resumen: 'Tu artista limpia la zona y la cubre. Desde este momento la piel empieza a cerrar.',
    haz: ['Deja la protección que te colocó tu artista el tiempo que te indique.', 'Lávate las manos antes de tocar la zona.'],
    evita: ['Retirar la protección antes de lo que te indicó tu artista.', 'Tocar la zona con las manos sin lavar.'],
  },
  {
    id: 'primeras-24-horas',
    n: '02',
    periodo: 'Primeras 24 horas',
    titulo: 'El primer lavado',
    resumen: 'Es normal un poco de enrojecimiento, sensibilidad y exceso de tinta en las primeras horas.',
    haz: ['Al retirar la protección, lava con agua tibia y jabón neutro sin fragancia, sin tallar.', 'Seca a toques con papel limpio.'],
    evita: ['Toallas de uso compartido.', 'Cremas con fragancia, alcohol o remedios caseros sobre el tatuaje fresco.'],
  },
  {
    id: 'primera-semana',
    n: '03',
    periodo: 'Primera semana',
    titulo: 'Limpieza e hidratación ligera',
    resumen: 'La piel está abierta: limpieza constante, poca crema y nada que la roce o la remoje.',
    haz: [
      'Lava la zona dos o tres veces al día con jabón neutro.',
      'Aplica una capa muy delgada del producto que te recomiende tu artista; la piel no debe quedar brillosa.',
      'Usa ropa holgada y limpia que no roce el tatuaje.',
    ],
    evita: ['Alberca, mar, ríos, jacuzzi y tina.', 'Sol directo, bronceado y camas solares.', 'Ejercicio intenso o ropa ajustada sobre la zona.', 'Vapor y sauna: el calor húmedo reblandece la piel en proceso de cierre.'],
    aviso: 'Si el enrojecimiento se extiende o aumenta después de las primeras 48 horas, o el calor, la hinchazón o el dolor empeoran, acude con un profesional de la salud y avísale a tu artista.',
  },
  {
    id: 'cicatrizacion',
    n: '04',
    periodo: 'Días 5 a 21',
    titulo: 'Descamación',
    resumen: 'La piel se pela como después de una quemadura de sol y puede dar comezón. El tatuaje puede verse opaco o lechoso unos días; es parte del proceso.',
    haz: ['Si la comezón molesta, da palmaditas suaves con la mano limpia.', 'Deja que las costras y pielecitas se caigan solas.'],
    evita: ['Rascar o arrancar costras: se puede llevar tinta y dejar huecos de color.', 'Agua estancada hasta que la piel cierre por completo.', 'Sol directo durante la cicatrización.'],
    aviso: 'Ronchas, ampollas o comezón intensa podrían indicar una reacción alérgica: consulta a un profesional de la salud.',
  },
  {
    id: 'largo-plazo',
    n: '05',
    periodo: 'Semana 4 en adelante',
    titulo: 'Asentamiento y protección solar',
    resumen: 'La superficie ya cerró, pero la piel sigue asentándose por dentro durante semanas.',
    haz: ['Usa protector solar de amplio espectro cada vez que expongas el tatuaje.', 'Mantén la piel hidratada: el color se ve más vivo en piel sana.', 'Si notas zonas irregulares cuando termine de sanar, coméntalo con tu artista.'],
    evita: ['Exponer el tatuaje al sol sin protector.'],
  },
];

export const SENALES_ALERTA = [
  'Enrojecimiento que se extiende o aumenta después de las primeras 48 horas.',
  'Calor, hinchazón o dolor que empeoran en lugar de mejorar.',
  'Pus, mal olor o líneas rojas que salen de la zona.',
  'Fiebre o malestar general.',
  'Ronchas, ampollas o comezón intensa que podrían indicar una reacción alérgica.',
];

export const HIGIENE = {
  intro:
    'Un tatuaje es un procedimiento que atraviesa la piel. Estos son los estándares que puedes observar y exigir en tu sesión.',
  estandares: [
    { titulo: 'Agujas y cartuchos de un solo uso', texto: 'Se abren de su empaque sellado frente a ti y se desechan en contenedor para punzocortantes al terminar.' },
    { titulo: 'Barreras en cada superficie', texto: 'Máquina, cables, botellas y mesa se cubren con película desechable que se cambia entre clientes.' },
    { titulo: 'Guantes nuevos', texto: 'Se cambian cada vez que el artista toca algo fuera del área de trabajo.' },
    { titulo: 'Tinta en porciones individuales', texto: 'Cada color se sirve en capuchones desechables; lo que sobra no regresa al frasco.' },
    { titulo: 'Estación limpia', texto: 'Desinfección de la estación antes y después de cada sesión, con productos adecuados para uso en superficies.' },
    { titulo: 'Preparación de la piel', texto: 'Limpieza, rasurado con rastrillo desechable y transferencia del diseño con material de un solo uso.' },
  ],
  consultar: {
    titulo: 'Consulta a un profesional de la salud antes de tatuarte si…',
    puntos: [
      'Estás embarazada o en periodo de lactancia.',
      'Tienes diabetes, un trastorno de coagulación o tomas anticoagulantes.',
      'Tienes un padecimiento de la piel activo en la zona (psoriasis, dermatitis, eccema) o tendencia a queloides.',
      'Tienes alergias conocidas a pigmentos, metales o al látex.',
      'Llevas un tratamiento que afecte la piel o el sistema inmune.',
    ],
    nota: 'Esta información es orientativa y no sustituye la valoración médica.',
  },
};
