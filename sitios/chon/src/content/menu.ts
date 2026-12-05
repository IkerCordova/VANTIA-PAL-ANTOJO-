import type { Categoria, Extra } from './tipos';

/**
 * CARTA CHON 2026
 * Fuente: material/menu-chon-2026.pdf (NUEVO MENU CHON 2026, 43.2 × 27.9 cm).
 *
 * Reglas para editar:
 * - Precios en pesos mexicanos, sin signo: 235 = $235.00
 * - `destacado: true` = platillo marcado con flama en la carta impresa.
 * - `ingredientes` solo lista lo que la carta menciona. No agregar supuestos.
 * - El `id` es también el nombre de la foto del platillo: fotos/originales/<id>.jpg
 */

export const CATEGORIAS: Categoria[] = [
  {
    id: 'entradas',
    nombre: 'Entradas',
    tono: 'antojo',
    platillos: [
      { id: 'queso-fundido', nombre: 'Queso fundido', precio: 129 },
      { id: 'guacamole', nombre: 'Guacamole', precio: 65 },
      { id: 'jugo-mendigo', nombre: 'Jugo Mendigo', precio: 35 },
    ],
  },
  {
    id: 'para-empezar',
    nombre: 'Para empezar',
    tono: 'brasa',
    platillos: [
      {
        id: 'chicharron-de-rib-eye',
        nombre: 'Chicharrón de rib eye',
        destacado: true,
        precio: 169,
        presentacion: '200 g',
        descripcion:
          'Chicharrón de rib eye sobre una cama de guacamole y pepinos frescos. Se acompaña con tortillas.',
        ingredientes: ['Rib eye', 'Guacamole', 'Pepino fresco', 'Tortillas'],
      },
      {
        id: 'camaron-champinon-pulpo-al-ajillo',
        nombre: 'Camarón, champiñón y pulpo al ajillo',
        destacado: true,
        precio: 195,
        presentacion: '300 g',
        descripcion:
          'Camarones, pulpo y champiñones guisados al ajillo con un toque de limón. Acompañados de pan y mantequilla.',
        ingredientes: ['Camarón', 'Pulpo', 'Champiñón', 'Ajillo', 'Limón', 'Pan', 'Mantequilla'],
      },
      {
        id: 'tacos-gobernador',
        nombre: 'Tacos Gobernador',
        precio: 145,
        presentacion: '3 piezas',
        descripcion:
          'Tacos rellenos de camarón en guiso de jitomate, cebolla y chile serrano, con queso fundido.',
        ingredientes: ['Camarón', 'Jitomate', 'Cebolla', 'Chile serrano', 'Queso fundido'],
      },
      {
        id: 'empanadas',
        nombre: 'Empanadas',
        presentacion: '1 pieza',
        descripcion: 'De camarón o de pulpo, naturales o con queso. También solo de queso.',
        ingredientes: ['Camarón', 'Pulpo', 'Queso'],
        variantes: {
          titulo: 'Elige tu empanada',
          opciones: [
            { nombre: 'Camarón', detalle: 'Natural', precio: 50 },
            { nombre: 'Camarón', detalle: 'Con queso', precio: 60 },
            { nombre: 'Pulpo', detalle: 'Natural', precio: 85 },
            { nombre: 'Pulpo', detalle: 'Con queso', precio: 95 },
            { nombre: 'Solo queso', precio: 45 },
          ],
        },
      },
      {
        id: 'flautas-de-camaron',
        nombre: 'Flautas de camarón',
        precio: 95,
        presentacion: '3 piezas',
        descripcion:
          'Tortillas doradas rellenas de camarón, con ralladura de pepino y zanahoria, bañadas en salsa y guacamole.',
        ingredientes: ['Camarón', 'Tortilla dorada', 'Pepino', 'Zanahoria', 'Salsa', 'Guacamole'],
      },
      {
        id: 'carnes-frias',
        nombre: 'Carnes frías',
        precio: 129,
        descripcion: 'Jamón, salchicha, queso manchego y aceitunas.',
        ingredientes: ['Jamón', 'Salchicha', 'Queso manchego', 'Aceitunas'],
      },
    ],
  },
  {
    id: 'ceviches-y-tostadas',
    nombre: 'Ceviches y tostadas',
    tono: 'mar',
    platillos: [
      {
        id: 'ceviche-chon',
        nombre: 'Ceviche CHON',
        destacado: true,
        precio: 229,
        presentacion: '600 g',
        descripcion:
          'Camarón cocido, crudo y frito, pulpo y atún, bañados en salsa de la casa con cebolla y pepino.',
        ingredientes: ['Camarón cocido', 'Camarón crudo', 'Camarón frito', 'Pulpo', 'Atún', 'Salsa de la casa', 'Cebolla', 'Pepino'],
      },
      {
        id: 'ceviche-de-pescado-molido',
        nombre: 'Ceviche de pescado molido',
        precio: 155,
        presentacion: '400 g',
        descripcion: 'Molido de sierra con zanahoria, cebolla y cilantro.',
        ingredientes: ['Sierra', 'Zanahoria', 'Cebolla', 'Cilantro'],
      },
      {
        id: 'ceviche-de-camaron-seco',
        nombre: 'Ceviche de camarón seco',
        precio: 185,
        presentacion: '400 g',
        descripcion: 'Camarón seco molido con zanahoria, cebolla y pepino.',
        ingredientes: ['Camarón seco', 'Zanahoria', 'Cebolla', 'Pepino'],
      },
      {
        id: 'tostada-de-nada',
        nombre: 'Tostada de Nada',
        destacado: true,
        precio: 195,
        presentacion: '450 g',
        descripcion:
          'Cama de ceviche de pescado con camarón frito, cocido y crudo, pulpo y atún, con cebolla, pepino y aguacate.',
        ingredientes: ['Ceviche de pescado', 'Camarón', 'Pulpo', 'Atún', 'Cebolla', 'Pepino', 'Aguacate'],
      },
      {
        id: 'tostada-al-gusto',
        nombre: 'Tostada al gusto',
        presentacion: '100 g',
        descripcion: 'Arma tu tostada con la proteína que prefieras.',
        variantes: {
          titulo: 'Elige tu tostada',
          opciones: [
            { nombre: 'Camarón', precio: 65 },
            { nombre: 'Ceviche de pescado molido', precio: 55 },
            { nombre: 'Pulpo', precio: 105 },
            { nombre: 'Atún', precio: 75 },
          ],
        },
      },
    ],
  },
  {
    id: 'aguachiles',
    nombre: 'Aguachiles',
    tono: 'mar',
    platillos: [
      {
        id: 'aguachile',
        nombre: 'Aguachile',
        precio: 260,
        presentacion: '250 g',
        descripcion: 'En cuatro versiones: verde, negro, rojo y mango habanero.',
        elecciones: [{ titulo: 'Elige tu aguachile', opciones: ['Verde', 'Negro', 'Rojo', 'Mango habanero'] }],
      },
    ],
  },
  {
    id: 'botana-de-camaron',
    nombre: 'Botana de camarón',
    tono: 'mar',
    platillos: [
      {
        id: 'acaponeta',
        nombre: 'Acaponeta',
        destacado: true,
        precio: 235,
        presentacion: '500 g',
        descripcion: 'Un clásico para botanear. Camarones enharinados y fritos.',
        ingredientes: ['Camarón', 'Harina'],
      },
      {
        id: 'cucaracha',
        nombre: 'Cucaracha',
        precio: 235,
        presentacion: '500 g',
        descripcion: 'Camarones fritos a punto de chicharrón con chile seco.',
        ingredientes: ['Camarón', 'Chile seco'],
      },
      {
        id: 'giny',
        nombre: 'Giny',
        destacado: true,
        precio: 265,
        presentacion: '500 g',
        descripcion:
          'Nuestra versión de zarandeados. Camarones adobados en salsa, con un toque de mayonesa y mezcla de chiles.',
        ingredientes: ['Camarón', 'Salsa', 'Mayonesa', 'Mezcla de chiles'],
      },
      {
        id: 'al-ajo',
        nombre: 'Al ajo',
        precio: 235,
        presentacion: '500 g',
        descripcion: 'Los que no pueden faltar. Camarones guisados con mucho ajo y mantequilla.',
        ingredientes: ['Camarón', 'Ajo', 'Mantequilla'],
      },
      {
        id: 'al-ajillo',
        nombre: 'Al ajillo',
        destacado: true,
        precio: 235,
        presentacion: '500 g',
        descripcion: 'Los favoritos. Camarones guisados al ajillo con un toque de limón.',
        ingredientes: ['Camarón', 'Ajillo', 'Limón'],
      },
      {
        id: 'cajun',
        nombre: 'Cajún',
        precio: 265,
        presentacion: '500 g',
        descripcion: 'Camarones guisados en salsa tipo cajún con elote y papa.',
        ingredientes: ['Camarón', 'Salsa tipo cajún', 'Elote', 'Papa'],
      },
      {
        id: 'al-vapor',
        nombre: 'Al vapor',
        precio: 235,
        presentacion: '500 g',
        descripcion: 'No necesitan presentación… Pide tu salsa aguachile favorita para acompañar.',
        ingredientes: ['Camarón'],
        elecciones: [{ titulo: 'Salsa aguachile para acompañar', opciones: ['Verde', 'Negro', 'Rojo', 'Mango habanero'] }],
      },
      {
        id: 'charola-chon',
        nombre: 'Charola CHON',
        precio: 955,
        descripcion: 'Para compartir: tres botanas de camarón a elegir, flautas, empanadas, arroz y papas cambray.',
        incluye: [
          '3 botanas de camarón a elegir',
          '3 flautas de camarón',
          '3 empanadas de camarón',
          '1 orden de arroz',
          '1 orden de papas cambray',
        ],
        nota: 'Las botanas Cajún y Giny no aplican en la charola.',
      },
    ],
  },
  {
    id: 'especialidades-del-mar',
    nombre: 'Especialidades del mar',
    tono: 'mar',
    nota: 'Acompañadas de arroz blanco, papas cambray con mantequilla o ensalada.',
    platillos: [
      {
        id: 'camarones-momia',
        nombre: 'Camarones Momia',
        precio: 235,
        presentacion: '250 g',
        descripcion: 'Camarones envueltos en tocino, rellenos de queso mozzarella.',
        ingredientes: ['Camarón', 'Tocino', 'Queso mozzarella'],
      },
      {
        id: 'camarones-chon',
        nombre: 'Camarones CHON',
        precio: 235,
        presentacion: '250 g',
        descripcion: 'Camarones en crema de ajo, gratinados.',
        ingredientes: ['Camarón', 'Crema de ajo'],
      },
      {
        id: 'empanizados',
        nombre: 'Empanizados',
        precio: 235,
        presentacion: '250 g',
        descripcion: 'Camarones en corte mariposa cubiertos de pan y fritos.',
        ingredientes: ['Camarón en corte mariposa', 'Pan'],
      },
      {
        id: 'camarones-y-pulpo-al-ajillo',
        nombre: 'Camarones y pulpo al ajillo',
        precio: 255,
        presentacion: '250 g',
        descripcion: 'Camarones y pulpo guisados al ajillo con un toque de limón.',
        ingredientes: ['Camarón', 'Pulpo', 'Ajillo', 'Limón'],
      },
      {
        id: 'a-la-diabla',
        nombre: 'A la Diabla',
        precio: 235,
        presentacion: '250 g',
        descripcion: 'Camarones pelados guisados en chile y salsa de tomate con un toque de mantequilla.',
        ingredientes: ['Camarón', 'Chile', 'Salsa de tomate', 'Mantequilla'],
      },
    ],
  },
  {
    id: 'pizza',
    nombre: 'Pizza',
    tono: 'brasa',
    platillos: [
      {
        id: 'pizza-al-ajillo',
        grupo: 'Las de camarón',
        nombre: 'Al ajillo',
        destacado: true,
        precio: 249,
        descripcion: 'Camarón, pulpo y champiñón al ajillo.',
        ingredientes: ['Camarón', 'Pulpo', 'Champiñón', 'Ajillo'],
      },
      {
        id: 'pizza-tropical',
        grupo: 'Las de camarón',
        nombre: 'Tropical',
        precio: 239,
        descripcion: 'Camarón, tocino y piña.',
        ingredientes: ['Camarón', 'Tocino', 'Piña'],
      },
      {
        id: 'pizza-mexa',
        grupo: 'Especialidades',
        nombre: 'Mexa',
        destacado: true,
        precio: 239,
        descripcion: 'Arrachera, chorizo, cebolla morada, jalapeños y aderezo de cilantro.',
        ingredientes: ['Arrachera', 'Chorizo', 'Cebolla morada', 'Jalapeño', 'Aderezo de cilantro'],
      },
      {
        id: 'pizza-toscana',
        grupo: 'Especialidades',
        nombre: 'Toscana',
        precio: 239,
        descripcion: 'Jamón serrano, queso Philadelphia y arúgula.',
        ingredientes: ['Jamón serrano', 'Queso Philadelphia', 'Arúgula'],
      },
      {
        id: 'pizza-carnivora',
        grupo: 'Especialidades',
        nombre: 'Carnívora',
        precio: 239,
        descripcion: 'Pepperoni, salami y carne molida.',
        ingredientes: ['Pepperoni', 'Salami', 'Carne molida'],
      },
      {
        id: 'pizza-boneless',
        grupo: 'Especialidades',
        nombre: 'Boneless',
        destacado: true,
        precio: 239,
        descripcion: 'Boneless bañados en salsa BBQ con aderezo de la casa.',
        ingredientes: ['Boneless', 'Salsa BBQ', 'Aderezo de la casa'],
      },
      {
        id: 'pizza-pepperoni',
        grupo: 'Clásicas',
        nombre: 'Pepperoni',
        precio: 199,
        descripcion: 'Clásica de pepperoni y mozzarella.',
        ingredientes: ['Pepperoni', 'Mozzarella'],
      },
      {
        id: 'pizza-hawaiana',
        grupo: 'Clásicas',
        nombre: 'Hawaiana',
        precio: 199,
        descripcion: 'Jamón y piña.',
        ingredientes: ['Jamón', 'Piña'],
      },
      {
        id: 'pizza-vegetariana',
        grupo: 'Clásicas',
        nombre: 'Vegetariana',
        precio: 189,
        descripcion: 'Champiñones, elote, cebolla y chile morrón.',
        ingredientes: ['Champiñón', 'Elote', 'Cebolla', 'Chile morrón'],
      },
    ],
  },
  {
    id: 'de-carne',
    nombre: 'De carne',
    tono: 'brasa',
    platillos: [
      {
        id: 'costillar-bbq',
        nombre: 'Costillar BBQ',
        precio: 199,
        presentacion: '500 g',
        descripcion: 'Costillar de cerdo corte St. Louis, acompañado de papas a la francesa y elote amarillo.',
        ingredientes: ['Costillar de cerdo St. Louis', 'BBQ', 'Papas a la francesa', 'Elote amarillo'],
      },
      {
        id: 'gaoneras-de-rib-eye',
        nombre: 'Gaoneras de rib eye',
        precio: 155,
        presentacion: '3 piezas',
        descripcion: 'Tortilla con gaonera de rib eye, acompañada de salsa y guacamole.',
        ingredientes: ['Rib eye', 'Tortilla', 'Salsa', 'Guacamole'],
      },
      {
        id: 'arrachera-chon',
        nombre: 'Arrachera CHON',
        precio: 195,
        presentacion: '200 g',
        descripcion: 'Carne de arrachera servida con una quesadilla de harina y papas a la francesa.',
        ingredientes: ['Arrachera', 'Quesadilla de harina', 'Papas a la francesa'],
      },
      {
        id: 'fajitas-mixtas',
        nombre: 'Fajitas mixtas',
        precio: 185,
        presentacion: '450 g',
        descripcion:
          'Mezcla de carne, pollo y camarón salteados con pimientos y cebolla. Se acompaña con frijoles aguaditos.',
        ingredientes: ['Carne', 'Pollo', 'Camarón', 'Pimiento', 'Cebolla', 'Frijoles aguaditos'],
      },
      {
        id: 'quesadillas-con-carne',
        nombre: 'Quesadillas con carne',
        precio: 149,
        presentacion: '1 pieza',
        descripcion:
          'Quesadilla gigante de harina, rellena de jugosa carne de res. Se acompaña de salsa y guacamole.',
        ingredientes: ['Tortilla de harina', 'Carne de res', 'Salsa', 'Guacamole'],
      },
      {
        id: 'pepito-de-asada-o-pollo',
        nombre: 'Pepito de asada o pollo',
        precio: 139,
        descripcion:
          'Pan pepito aderezado, relleno de carne gratinada con queso manchego. Se acompaña de papas a la francesa.',
        ingredientes: ['Pan pepito', 'Queso manchego', 'Papas a la francesa'],
        elecciones: [{ titulo: 'Elige tu relleno', opciones: ['Asada', 'Pollo'] }],
      },
    ],
  },
  {
    id: 'pasta',
    nombre: 'Pasta',
    tono: 'brasa',
    platillos: [
      {
        id: 'pasta-alfredo',
        nombre: 'Alfredo',
        descripcion: 'Fettuccine en salsa Alfredo.',
        ingredientes: ['Fettuccine', 'Salsa Alfredo'],
        variantes: {
          titulo: 'Elige tu proteína',
          opciones: [
            { nombre: 'Camarón', precio: 159 },
            { nombre: 'Pollo', precio: 139 },
          ],
        },
      },
      {
        id: 'pasta-bolognesa',
        nombre: 'Bolognesa',
        precio: 139,
        descripcion: 'Espagueti en salsa bolognesa: carne molida con salsa de tomate y especias.',
        ingredientes: ['Espagueti', 'Carne molida', 'Salsa de tomate', 'Especias'],
      },
      {
        id: 'pasta-milaness',
        nombre: 'Milaness',
        precio: 169,
        descripcion: 'Espagueti cremoso de tocino con milanesa de pollo y un toque de hojuelas de chile.',
        ingredientes: ['Espagueti', 'Tocino', 'Milanesa de pollo', 'Hojuelas de chile'],
      },
    ],
  },
  {
    id: 'hamburguesas',
    nombre: 'Hamburguesas',
    tono: 'brasa',
    platillos: [
      {
        id: 'hamburguesa-de-camaron',
        nombre: 'Hamburguesa de camarón',
        precio: 189,
        descripcion: '100 g de camarón, queso manchego, pimiento verde, tocino y cebolla. Con papas.',
        ingredientes: ['Camarón', 'Queso manchego', 'Pimiento verde', 'Tocino', 'Cebolla', 'Papas'],
      },
      {
        id: 'hamburguesa-especial',
        nombre: 'Hamburguesa especial',
        etiqueta: '¡La favorita!',
        precio: 179,
        descripcion:
          '150 g de carne al grill con champiñones, tocino y queso gratinado, con cebolla, aguacate, jitomate y lechuga. Elige las papas de tu preferencia.',
        ingredientes: ['Carne al grill', 'Champiñón', 'Tocino', 'Queso gratinado', 'Cebolla', 'Aguacate', 'Jitomate', 'Lechuga'],
      },
      {
        id: 'hamburguesa-de-pollo-empanizado',
        nombre: 'Hamburguesa de pollo empanizado',
        precio: 149,
        descripcion: 'Pechuga empanizada natural o con salsa BBQ. Con papas.',
        ingredientes: ['Pechuga empanizada', 'Papas'],
        elecciones: [{ titulo: 'Elige tu pechuga', opciones: ['Natural', 'Con salsa BBQ'] }],
      },
    ],
  },
  {
    id: 'snacks',
    nombre: 'Snacks',
    tono: 'antojo',
    platillos: [
      {
        id: 'alitas',
        nombre: 'Alitas',
        ingredientes: ['Alitas'],
        variantes: {
          titulo: 'Elige tu orden',
          opciones: [
            { nombre: '8 piezas', precio: 135 },
            { nombre: '½ kg', precio: 169 },
            { nombre: '1 kg', precio: 285 },
          ],
        },
        salsas: true,
      },
      {
        id: 'boneless',
        nombre: 'Boneless',
        ingredientes: ['Boneless'],
        variantes: {
          titulo: 'Elige tu orden',
          opciones: [
            { nombre: 'Orden', precio: 159 },
            { nombre: '½ kg', precio: 285 },
            { nombre: '1 kg', precio: 499 },
          ],
        },
        salsas: true,
      },
      {
        id: 'papas',
        nombre: 'Papas',
        presentacion: '300 g',
        variantes: {
          titulo: 'Elige tus papas',
          opciones: [
            { nombre: 'Francesa', precio: 99 },
            { nombre: 'Gajo', precio: 129 },
          ],
        },
      },
      { id: 'dedos-de-queso', nombre: 'Dedos de queso', precio: 129, presentacion: '8 piezas' },
      { id: 'aros-de-cebolla', nombre: 'Aros de cebolla', precio: 99 },
      {
        id: 'nachos',
        nombre: 'Nachos',
        variantes: {
          titulo: 'Elige tus nachos',
          opciones: [
            { nombre: 'Frijol y queso', precio: 149 },
            { nombre: 'Mixtos', detalle: 'Carne, frijol y chorizo', precio: 169 },
          ],
        },
      },
    ],
  },
  {
    id: 'combos',
    nombre: 'Combos',
    tono: 'antojo',
    bajada: 'Cada combo incluye una Ballena Pacífico.',
    platillos: [
      {
        id: 'combo-1',
        nombre: 'Combo 1',
        precio: 429,
        incluye: ['8 alitas', '1 orden de boneless', '½ orden de dedos de queso', '1 Ballena Pacífico'],
      },
      {
        id: 'combo-chon',
        nombre: 'Combo CHON',
        precio: 545,
        incluye: [
          '8 alitas',
          '1 orden de boneless',
          '½ orden de aros de cebolla',
          '½ orden de dedos de queso',
          '½ orden de papas gajo',
          '1 Ballena Pacífico',
        ],
      },
      {
        id: 'combo-2',
        nombre: 'Combo 2',
        precio: 895,
        incluye: [
          '1 kg de alitas',
          '1 orden de nachos sencillos',
          '1 orden de boneless',
          '1 orden de dedos de queso',
          '1 orden de papas a la francesa',
          '1 Ballena Pacífico',
        ],
      },
    ],
  },
  {
    // Fuente: su publicación de Facebook del 7 de octubre de 2026 («¡Un CHON Box para cada plan!»).
    id: 'chon-box',
    nombre: 'CHON Box',
    tono: 'antojo',
    bajada: 'Solo para llevar. Haz tu pedido y pasa por él.',
    platillos: [
      {
        id: 'box-personal',
        nombre: 'Box Personal',
        presentacion: '1 persona',
        precio: 205,
        incluye: ['1 hamburguesa o 1 burrito de pierna', '200 g de papas a la francesa', '8 alitas o ½ orden de boneless'],
      },
      {
        id: 'box-pareja',
        nombre: 'Box Pareja',
        presentacion: '2 personas',
        precio: 305,
        incluye: ['2 hamburguesas clásicas o 2 burritos de pierna', '300 g de papas a la francesa', '8 alitas o 1 orden de boneless'],
      },
      {
        id: 'box-mix',
        nombre: 'Box Mix',
        presentacion: '3 a 4 personas',
        precio: 525,
        incluye: [
          '1 hamburguesa',
          '1 burrito de pierna',
          '1 orden de boneless',
          '8 alitas',
          '400 g de papas a la francesa',
          '10 aros de cebolla',
          '5 dedos de queso',
        ],
      },
      {
        id: 'box-amigos',
        nombre: 'Box Amigos',
        presentacion: '6 a 8 personas',
        precio: 659,
        incluye: [
          '4 hamburguesas o 4 burritos de pierna, o mixto',
          '500 g de papas a la francesa',
          '½ kg de alitas a 2 salsas',
          '½ kg de boneless a 2 salsas',
          '10 aros de cebolla',
          '5 dedos de queso',
        ],
      },
    ],
  },
];

/** Salsas impresas junto a la sección de Snacks. */
export const SALSAS: string[] = [
  'BBQ',
  'Mango',
  'Tamarindo',
  'Lemon pepper',
  'Parmesano',
  'BBQ hot',
  'Mango habanero',
  'Mango chipotle',
  'Chipotle',
  'Buffalo',
  'Súper hot',
];

export const EXTRAS: Extra[] = [
  { nombre: 'Pollo', presentacion: '100 g', precio: 75 },
  { nombre: 'Camarón', presentacion: '100 g', precio: 85 },
  { nombre: 'Pulpo', presentacion: '100 g', precio: 105 },
  { nombre: 'Arroz', presentacion: '250 g', precio: 35 },
  { nombre: 'Papa cambray', presentacion: '250 g', precio: 55 },
  { nombre: 'Elote', presentacion: '1 pieza', precio: 55 },
  { nombre: 'Jamón o salchicha', presentacion: '100 g', precio: 35 },
  { nombre: 'Queso manchego', presentacion: '100 g', precio: 55 },
  { nombre: 'Frijoles', presentacion: '4 oz', precio: 25 },
  { nombre: 'Salsa de snack extra', presentacion: '4 oz', precio: 29 },
  { nombre: 'Tocino', presentacion: '50 g', precio: 35 },
  { nombre: 'Pepperoni', presentacion: '50 g', precio: 35 },
  { nombre: 'Chorizo Corona', presentacion: '1 pieza', precio: 35 },
  { nombre: 'Arrachera', presentacion: '100 g', precio: 85 },
  { nombre: 'Vegetales', presentacion: 'Zanahoria y apio', precio: 15 },
];

/** Nota impresa al pie de la carta. */
export const NOTA_GRAMAJES =
  'Todos nuestros gramajes se muestran en producto terminado; la proteína se calcula en crudo.';
