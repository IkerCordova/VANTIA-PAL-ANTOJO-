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

export interface PasoCuidado {
  id: string;
  etapa: string;
  periodo: string;
  titulo: string;
  puntos: string[];
}

export const CUIDADOS: PasoCuidado[] = [
  {
    id: 'primeras-horas',
    etapa: '01',
    periodo: 'Primeras horas',
    titulo: 'Protege y deja respirar',
    puntos: [
      'Deja la protección que te colocó tu artista el tiempo que te indique.',
      'Lávate las manos antes de tocar la zona.',
      'Al retirarla, lava con agua tibia y jabón neutro sin fragancia, sin tallar.',
      'Seca a toques con papel limpio; evita toallas de uso compartido.',
    ],
  },
  {
    id: 'primeros-dias',
    etapa: '02',
    periodo: 'Días 1 a 4',
    titulo: 'Limpieza e hidratación ligera',
    puntos: [
      'Lava la zona dos o tres veces al día con jabón neutro.',
      'Aplica una capa muy delgada del producto que te recomiende tu artista; la piel no debe quedar brillosa.',
      'Usa ropa holgada y limpia que no roce el tatuaje.',
      'Es normal un poco de enrojecimiento, sensibilidad y exceso de tinta en las primeras horas.',
    ],
  },
  {
    id: 'cicatrizacion',
    etapa: '03',
    periodo: 'Días 5 a 21',
    titulo: 'Descamación',
    puntos: [
      'La piel se pela como después de una quemadura de sol y puede dar comezón.',
      'No rasques ni arranques costras o pielecitas: se puede llevar tinta.',
      'Si la comezón molesta, da palmaditas suaves con la mano limpia.',
      'El tatuaje puede verse opaco o lechoso unos días; es parte del proceso.',
    ],
  },
  {
    id: 'asentamiento',
    etapa: '04',
    periodo: 'Semana 4 en adelante',
    titulo: 'Asentamiento y protección solar',
    puntos: [
      'La superficie ya cerró, pero la piel sigue asentándose por dentro durante semanas.',
      'Usa protector solar de amplio espectro cada vez que expongas el tatuaje.',
      'Mantén la piel hidratada: el color se ve más vivo en piel sana.',
      'Si notas zonas irregulares cuando termine de sanar, coméntalo con tu artista.',
    ],
  },
];

export const EVITAR = [
  { titulo: 'Agua estancada', texto: 'Alberca, mar, ríos, jacuzzi y tina hasta que la piel cierre por completo.' },
  { titulo: 'Sol directo', texto: 'Ni bronceado ni camas solares durante la cicatrización; después, siempre protector.' },
  { titulo: 'Fricción y sudor', texto: 'Ejercicio intenso o ropa ajustada sobre la zona en los primeros días.' },
  { titulo: 'Rascar o pelar', texto: 'Las costras se caen solas. Arrancarlas puede dejar huecos de color.' },
  { titulo: 'Vapor y sauna', texto: 'El calor húmedo reblandece la piel en proceso de cierre.' },
  { titulo: 'Productos perfumados', texto: 'Cremas con fragancia, alcohol o remedios caseros sobre el tatuaje fresco.' },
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
