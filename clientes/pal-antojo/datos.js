/* ================= Negocio real ================= */
const SUCS = [
  {id:'roma', n:'Roma', a:'Roma #9, entre Madrid y Cartagena, Cd. del Valle', h:'Lun a dom · 2:00 a 9:00 p. m.'},
  {id:'gob', n:'Gobernadores', a:'Blvd. Gobernadores #45, entre Juventino Espinoza y Candelario Miramonte', h:'Horario por confirmar'},
  {id:'can', n:'La Cantera', a:'Plaza La Cantera, Tepic', h:'Horario por confirmar'}
];
const MENU = [
  {id:'ta', n:'Tosti-Aguachile', d:'Súper promoción', p:99, img:'img/t1.jpg', cat:'Tostis'},
  {id:'tb', n:'Tosti-Aguachile + bebida', d:'Agua de sabor o Coca-Cola gratis', p:119, img:'img/t6.jpg', cat:'Tostis'},
  {id:'t2', n:'2 Tosti-Aguachiles', d:'Con agua de sabor o refresco gratis', p:199, img:'img/t3.jpg', cat:'Tostis'},
  {id:'fc', n:'Fresas con crema 2x', d:'Mega promoción, con toppings', p:99, img:'img/t4.jpg', cat:'Fresas'},
  {id:'f1', n:'Fresas con crema 2x1', d:'Vaso de 10 oz', p:65, img:'img/t7.jpg', cat:'Fresas'},
  {id:'te', n:'Tosti-Elote', d:'Promo 3x2', p:null, tag:'3x2', img:'img/t2.jpg', cat:'Elotes'},
  {id:'ve', n:'Vaso de elote', d:'Promo 2x1', p:null, tag:'2x1', img:'img/elote.jpg', cat:'Elotes'}
];

/* ================= Fases del roadmap ================= */
const PHASES = [['S1','Semana 1'],['S2','Semana 2'],['S34','Semanas 3 y 4'],['M2','Mes 2'],['M3','Mes 3 en adelante']];

/* ================= Servicios ================= */
const SERVICES = [
 {id:'qr', tier:'core', ic:'qr', name:'Menú QR por sucursal', tag:'Lo principal · 01', price:1500, per:'', note:'Pago único · las 3 sucursales',
  short:'Un QR por sucursal con el menú siempre al día.',
  lead:'Pegan el QR en mesas, mostrador y vasos. El cliente ve el menú con fotos y pide por WhatsApp. Cambian un precio y cambia en las tres sucursales, sin reimprimir.',
  inc:['Menú digital con fotos reales de sus productos','Un QR por sucursal: Roma, Gobernadores y La Cantera','Botón para pedir por WhatsApp','Promos del día destacadas arriba','Diseño listo para mesa, mostrador y vasos','Precios y promos que se cambian sin reimprimir'],
  rm:[['S1','Menú armado','Con sus productos, fotos y precios reales, por sucursal.'],['S1','QR listos para imprimir','Para mesa, mostrador y vaso.'],['S2','QR en las 3 sucursales','Colocados y probados con clientes.'],['S34','Pedidos desde el QR','El botón de WhatsApp empieza a recibir pedidos.'],['M2','Menú siempre al día','Promos nuevas sin gastar en impresión.']],
  goal:['Menú completo en 3 segundos','Cualquier cliente, en cualquier sucursal, ve todo lo que venden con fotos y precio.'],
  refs:[['c:qrTent','QR en la mesa'],['c:qrCup','QR en el vaso'],['c:qrPhone','Así lo ve el cliente'],['img/t1.jpg','Sus promos, dentro del menú']]},
 {id:'nfc', tier:'core', ic:'nfc', name:'Tarjetas NFC', tag:'Lo principal · 02', price:1000, per:'', note:'Pack de 3 tarjetas · $499 cada una por separado',
  opts:{k:'nfcQty', list:[[3,'Pack de 3 · $1,000'],[1,'1 tarjeta · $499']]},
  short:'Google Maps, Instagram y Facebook en un toque.',
  lead:'Las mismas tarjetas de Vantia NFC. El cliente acerca su celular y en un toque les deja reseña en Google o los sigue en Instagram y Facebook. Sin app y también con QR.',
  inc:['Tarjeta Google Maps para reseñas','Tarjeta Instagram para seguidores','Tarjeta Facebook para seguidores','Configuradas con los perfiles de Pal Antojo','Funcionan con toque o con QR','Sin app: cualquier celular moderno'],
  rm:[['S1','Tarjetas configuradas','Cada una vinculada al perfil real de Pal Antojo.'],['S1','En el mostrador','Listas para ofrecerlas al cobrar.'],['S2','Primeras reseñas en Google','Del cliente feliz al perfil en un toque.'],['S34','Rutina del equipo','Una frase al cobrar: “¿Nos regalas tu reseña? Solo acerca tu celular.”'],['M2','Más estrellas, mejor lugar','Más reseñas suben a Pal Antojo en Google Maps.']],
  goal:['Meta: 20 reseñas nuevas en 60 días','Meta de trabajo con las tarjetas en las 3 sucursales. No es una garantía.'],
  refs:[['c:nfcMaps','Tarjeta Google Maps'],['c:nfcIg','Tarjeta Instagram'],['c:nfcFb','Tarjeta Facebook'],['c:nfcTap','Un toque, una reseña']]},
 {id:'web', tier:'core', ic:'web', name:'Web profesional', tag:'Lo principal · 03', price:4999, per:'', note:'Pago único · dominio y configuración',
  opts:{k:'webLvl', list:[['esencial','Esencial · $2,999'],['pro','Profesional · $4,999'],['eco','Ecosistema · $7,999']]},
  short:'Su propia página: menú, pedidos, sucursales y eventos.',
  lead:'El centro del ecosistema: ahí llegan el QR, las tarjetas y los reels. Menú por sucursal, pedidos por WhatsApp y eventos, en su propio dominio.',
  inc:['Menú por sucursal con fotos','Ubicación, horarios y cómo llegar','Botón y pedidos por WhatsApp','Promos destacadas','Eventos y cotizaciones (Profesional)','Bot de WhatsApp con IA y 3 meses de administración (Ecosistema)'],
  rm:[['S1','Diseño aprobado','Les mostramos la página con su marca antes de publicar.'],['S2','Página en línea','Dominio, menú, sucursales y WhatsApp funcionando.'],['S2','Conectada al QR y NFC','Cada QR y cada tarjeta lleva a su página.'],['S34','Pedidos y eventos','Los clientes arman su pedido y cotizan solos.'],['M2','Lista para Google','Rápida, en celular y con la ubicación de cada sucursal.']],
  goal:['Una página que vende sola','Del reel al pedido en menos de un minuto, en cualquier celular.'],
  refs:[['c:webEsencial','Nivel Esencial'],['c:webPro','Nivel Profesional'],['c:webEco','Nivel Ecosistema'],['c:webMobile','En el celular']]},
 {id:'wa', tier:'sec', ic:'wa', name:'WhatsApp con IA', price:3500, per:'', note:'Pago único de configuración',
  short:'Responde menú, precios, pedidos y eventos a cualquier hora.',
  lead:'Un asistente que contesta al instante, de día o de madrugada: menú, precios, sucursales, pedidos y cotizaciones. Cuando hace falta, pasa la conversación a una persona.',
  inc:['Respuestas al instante, 24/7','Menú y promos siempre actualizados','Toma pedidos y elige sucursal','Cotiza eventos y avisa al equipo','Pasa a una persona cuando hace falta','Se entrega armado, con instrucciones paso a paso'],
  rm:[['S1','Entrenado con su menú','Productos, precios, horarios y sucursales.'],['S2','Conectado a su WhatsApp','Pruebas con el equipo antes de abrirlo.'],['S34','Atendiendo clientes','Contesta mientras ustedes preparan pedidos.'],['M2','Mejora con lo real','Ajustamos respuestas según lo que más preguntan.']],
  goal:['Ningún mensaje sin respuesta','Ni a las 3 de la mañana, ni en hora pico.'],
  refs:[['c:chatMenu','Menú por WhatsApp'],['c:chatOrder','Pedido confirmado'],['c:chatNight','Respuesta de madrugada'],['img/cup.jpg','Sus productos, en el chat']]},
 {id:'maps', tier:'sec', ic:'pin', name:'Google Maps', price:899, per:'', from:true, note:'Básico $899 · Premium $1,499',
  opts:{k:'mapsLvl', list:[['basico','Básico · $899'],['premium','Premium · $1,499']]},
  short:'Perfil completo para aparecer cuando buscan snacks cerca.',
  lead:'Que Pal Antojo aparezca completo cuando alguien busca algo de antojo cerca: fotos, horarios, menú, botón de pedido y reseñas en cada sucursal.',
  inc:['Auditoría del perfil de cada sucursal','Fotos de sus productos','Horarios, menú y enlace a su web','Estrategia de reseñas con NFC','Premium: fotos profesionales','Premium: 30 días de publicaciones'],
  rm:[['S1','Perfiles revisados','Datos, categoría y horarios correctos en cada sucursal.'],['S2','Fotos y menú cargados','Lo que más se antoja, primero.'],['S34','Reseñas en marcha','NFC y QR piden la reseña en el momento justo.'],['M2','Más visitas desde Maps','Más rutas, llamadas y clics a su web.']],
  goal:['Perfil completo en las 3 sucursales','Con reseñas creciendo cada semana.'],
  refs:[['c:mapsCard','Perfil optimizado'],['img/t5.jpg','Fotos que abren el antojo'],['img/super.jpg','Promos visibles en Maps'],['c:nfcMaps','Conectado a la tarjeta']]},
 {id:'resenas', tier:'sec', ic:'star', name:'Reseñas con IA', price:900, per:'',
  short:'Una respuesta cálida y en su tono para cada reseña.',
  lead:'Cada reseña recibe una respuesta con el tono de Pal Antojo, lista en segundos. Las buenas se agradecen y las difíciles se atienden con cuidado.',
  inc:['Respuestas con el tono de Pal Antojo','Manejo cuidadoso de reseñas negativas','Aviso cuando llega una reseña nueva','Para Google y Facebook'],
  rm:[['S1','Tono definido','Cercano, alegre y respetuoso.'],['S2','Respuestas activas','Cada reseña nueva, atendida.'],['S34','Reseñas antiguas respondidas','Nada queda sin contestar.'],['M2','Mejor reputación','Google ve un negocio activo y lo muestra más.']],
  goal:['Todas las reseñas respondidas','Un negocio que contesta da confianza antes de la primera visita.'],
  refs:[['c:reviewReply','Respuesta con IA'],['c:mapsCard','Se ve en su perfil']]},
 {id:'perfil', tier:'sec', ic:'user', name:'Perfil de redes', price:1800, per:'',
  short:'TikTok, Instagram y Facebook claros y con estilo.',
  lead:'Renovamos sus tres perfiles para que quien llegue por un video entienda en 3 segundos qué venden, dónde están y cómo pedir.',
  inc:['Bio clara con sucursales y horario','Enlace a menú y pedidos','Destacadas: Menú, Promos, Sucursales, Eventos','Portadas y plantillas con su estilo','Portada de Facebook','La misma imagen en las 3 redes'],
  rm:[['S1','Diagnóstico','Revisamos sus 3 perfiles actuales.'],['S1','Diseño nuevo','Bio, destacadas, portadas y plantillas.'],['S2','Perfiles publicados','TikTok, Instagram y Facebook al mismo tiempo.'],['S34','Primeras publicaciones','Con las plantillas nuevas.'],['M2','Más seguidores por visita','Un perfil claro convierte vistas en seguidores.']],
  goal:['Meta: Instagram de 19 a 300 seguidores','En 60 días, junto con el contenido. Meta de trabajo, no garantía.'],
  refs:[['img/b-ig.jpg','Instagram hoy'],['c:igAfter','Instagram con Vantia'],['img/b-tt.jpg','TikTok hoy'],['img/b-fb.jpg','Facebook hoy']]},
 {id:'identidad', tier:'sec', ic:'palette', name:'Identidad de marca', price:3500, per:'',
  short:'Una sola imagen para todas las sucursales.',
  lead:'Logo afinado, colores, tipografías y aplicaciones listas para vasos, bolsas, gorras, letreros y redes. Que en cualquier sucursal se sienta la misma marca.',
  inc:['Logo afinado y sus versiones','Paleta y tipografías','Manual de uso de una página','Aplicaciones: vaso, bolsa, gorra y letrero','Plantillas para redes'],
  rm:[['S1','Tres rutas visuales','Para elegir juntos.'],['S2','Ruta elegida y afinada','Logo, paleta y tipografía.'],['S34','Manual y archivos finales','Listos para imprenta y redes.'],['M2','Aplicada en sucursales','Vasos, bolsas, uniformes y redes.']],
  goal:['La misma marca en todos lados','Más reconocible en la calle y en redes.'],
  refs:[['c:brandBoard','Tablero de marca'],['c:brandCup','Aplicación en vaso'],['img/logo.png','Su logo actual'],['img/t9.jpg','Su estilo de hoy']]},
 {id:'flyers', tier:'sec', ic:'print', name:'Menú impreso y flyers', price:1200, per:'',
  short:'Listos para imprimir, con su QR integrado.',
  lead:'Menú de mesa, flyers de promoción y versión para historias. Cada pieza trae su QR para que el papel lleve directo al menú y al WhatsApp.',
  inc:['Menú de mesa por sucursal','3 flyers de promoción','Versión para historias de Instagram','QR integrado en cada pieza','Archivos listos para imprenta'],
  rm:[['S1','Diseño de piezas','Con fotos y precios reales.'],['S2','Archivos para imprenta','Y para historias.'],['S34','En la calle y en redes','Flyers repartidos, historias publicadas.'],['M2','Plantillas para nuevas promos','Cambian la foto y el precio, y listo.']],
  goal:['Cada flyer lleva al pedido','Del papel al WhatsApp en un escaneo.'],
  refs:[['c:flyer','Flyer Vantia'],['img/t4.jpg','Promo actual: fresas'],['img/t7.jpg','Promo actual: 2x1'],['img/elote.jpg','Promo actual: elote']]},
 {id:'eventos', tier:'sec', ic:'event', name:'Cotizador de eventos', price:2500, per:'',
  short:'Fiestas, escuelas y empresas cotizan solas.',
  lead:'Eligen tipo de evento, personas y productos, ven un estimado al momento y la solicitud les llega por WhatsApp con todos los datos.',
  inc:['Formulario de evento en su web','Precios por persona que ustedes definen','Estimado al instante','Solicitud directa a su WhatsApp','Fecha, personas y datos del cliente'],
  rm:[['S1','Paquetes de evento','Con ustedes definimos qué incluye cada uno.'],['S2','Cotizador en línea','En su web y en el bot.'],['S34','Primeras solicitudes','Llegan completas a su WhatsApp.'],['M2','Temporada de eventos','Diciembre, graduaciones y cumpleaños.']],
  goal:['Cotizar en 1 minuto','En lugar de una conversación larga por mensaje.'],
  refs:[['c:eventQuote','Cotización al instante'],['img/t9.jpg','Paquetes para compartir'],['img/t3.jpg','Combos para grupos']]},
 {id:'lealtad', tier:'sec', ic:'loyal', name:'Tarjeta de lealtad', price:1500, per:'',
  short:'Sellos digitales para que vuelvan más seguido.',
  lead:'Una tarjeta en la cartera del celular del cliente. Cada compra suma un sello y a la octava, su premio. Así una visita se vuelve costumbre.',
  inc:['Tarjeta digital con su marca','Un sello por compra','Premio que ustedes eligen','Aviso cuando le falta poco','Funciona en las 3 sucursales'],
  rm:[['S1','Tarjeta diseñada','Con su logo y su premio.'],['S2','Activa en sucursales','El equipo registra sellos al cobrar.'],['S34','Primeros clientes con sellos','Se corre la voz.'],['M2','Clientes que regresan','Primeros premios entregados.']],
  goal:['De cliente de una vez a cliente de cada semana','La lealtad se nota en las ventas del mes.'],
  refs:[['c:loyaltyCard','Tarjeta en el celular'],['img/t4.jpg','Premio: fresas con crema']]},
 {id:'panel', tier:'sec', ic:'chart', name:'Panel de ventas', price:2900, per:'',
  short:'Sus números por sucursal, en un solo lugar.',
  lead:'Ventas, pedidos, ticket promedio y producto estrella de cada sucursal, en el celular. Para decidir con números qué promo repetir.',
  inc:['Ventas por día, semana y mes','Comparativo entre sucursales','Productos más vendidos','Acceso desde el celular'],
  rm:[['S1','Datos conectados','Desde el sistema de cobro o sus registros.'],['S2','Panel en su celular','Listo para revisar cada noche.'],['S34','Primera revisión juntos','Qué está funcionando.'],['M2','Decisiones con números','Qué repetir y qué sucursal reforzar.']],
  goal:['Saber cada noche cuánto vendió cada sucursal','Sin hojas sueltas ni sumas a mano.'],
  refs:[['c:dash','Panel de ventas']]},
 {id:'cobro', tier:'sec', ic:'pay', name:'Sistema de cobro', price:4500, per:'', from:true, note:'Desde $4,500 · se ajusta a sus sucursales',
  short:'Cobrar en segundos y registrar cada venta.',
  lead:'Tocan el producto, se suma solo y el ticket queda registrado por sucursal y por cajero. Efectivo, tarjeta o transferencia.',
  inc:['Catálogo con sus productos','Efectivo, tarjeta o transferencia','Ticket y folio por venta','Ventas por sucursal y por cajero','Se conecta al panel de ventas'],
  rm:[['S1','Catálogo cargado','Con sus productos y precios.'],['S2','Capacitación en caja','Una hora por sucursal.'],['S34','Cobrando en las 3 sucursales','Cada venta, registrada.'],['M2','Cortes de caja claros','Sin cuentas a mano.']],
  goal:['Ninguna venta sin registrar','Y filas que avanzan más rápido.'],
  refs:[['c:pos','Caja Pal Antojo']]},
 {id:'anuncios', tier:'sec', ic:'ads', name:'Anuncios y SEO local', price:1500, per:'/mes', from:true, note:'Desde $1,500 al mes · la inversión en anuncios va aparte',
  short:'Que los encuentren en Tepic cuando buscan algo rico.',
  lead:'Campañas en Instagram y Facebook para la zona de cada sucursal y posicionamiento local en Google, con un reporte claro cada mes.',
  inc:['Campañas en Instagram y Facebook','Público por zona de cada sucursal','Posicionamiento local en Google','Reporte mensual claro'],
  rm:[['S1','Estrategia y públicos','Zonas, horarios y productos gancho.'],['S2','Campañas activas','Con sus mejores promos.'],['S34','Primer ajuste','Más a lo que sí vende.'],['M2','Reporte y escala','Resultados en pesos, no en tecnicismos.']],
  goal:['Más gente nueva cada semana','De la zona de cada sucursal.'],
  refs:[['c:searchAd','Búsqueda en Google'],['c:storyAd','Anuncio en historias']]},
 {id:'mant', tier:'sec', ic:'shield', name:'Mantenimiento web', price:499, per:'/mes',
  short:'Su página al día y segura, sin que toquen nada.',
  lead:'Cambios de precios y promos, respaldos y seguridad. Mandan un WhatsApp con el cambio y nosotros lo publicamos.',
  inc:['Cambios de precios y promos','Respaldos','Seguridad y certificado','Revisión de velocidad'],
  rm:[['S1','Monitoreo activo','Su página vigilada todo el día.'],['S2','Primeros cambios','Precios y promos publicados.'],['S34','Respaldo del mes','Todo guardado.'],['M2','Siempre al día','Sin que ustedes toquen código.']],
  goal:['Un WhatsApp y el cambio queda publicado','Ustedes atienden; nosotros cuidamos la página.'],
  refs:[['c:status','Estado de su página']]},
 {id:'contenido', tier:'lock', ic:'lock', name:'Contenido Pal Antojo', price:0, per:'', note:'Regalo de bienvenida · vale $1,950',
  short:'Sección exclusiva: se desbloquea con su primer servicio.',
  lead:'Sección exclusiva para clientes: 5 reels de regalo, diagnóstico de sus perfiles, fórmula viral, plan de 30 días y metas. Se desbloquea al contratar su primer servicio.',
  inc:['5 reels grabados y editados (valen $1,950)','Diagnóstico de sus perfiles: qué cambiar','Fórmula viral para sus videos','Plan de 30 días con guiones','Metas de crecimiento que medimos juntos'],
  rm:[['S1','Se desbloquea','Al confirmar su primer servicio.'],['S2','Grabación','Medio día en sucursal. Ustedes siguen atendiendo.'],['S34','5 reels entregados','Listos para publicar.'],['M2','Plan de 30 días en marcha','Qué subir cada día, con guion.']],
  goal:['Meta: TikTok de 1,006 a 2,000 seguidores','En 60 días con el plan de contenido. Meta de trabajo, no garantía.'],
  refs:[['c:lockedReel','Reel de muestra (bloqueado)'],['img/tt1.jpg','Su video de 62.6K vistas'],['img/tt3.jpg','Su video de 24.4K vistas'],['img/tt2.jpg','Su video de 14.6K vistas']]}
];
const SV = Object.fromEntries(SERVICES.map(s => [s.id, s]));
const ORDER = SERVICES.map(s => s.id);

/* ================= Paquetes ================= */
const PACKS = [
 {id:'basico', n:'Básico', p:2999, nt:'Pago único. Para ordenar lo esencial.', set:['qr','maps'],
  it:[['Menú QR por sucursal','qr'],['Botón de pedido por WhatsApp','web'],['Google Maps optimizado','maps']], worth:'Lo básico para vender mejor'},
 {id:'mediano', n:'Mediano', p:6999, nt:'Pago único. Página y perfil renovados.', set:['qr','maps','web','perfil','mant'], hi:true, tag:'RECOMENDADO', sep:10695,
  it:[['Todo lo del Básico','qr'],['Página web Profesional','web'],['Perfil de Instagram renovado','perfil'],['3 meses de administración','mant']], worth:'Vale más de $10,000 por separado'},
 {id:'premium', n:'Premium', p:12900, nt:'Pago único. Contenido y atención.', set:['qr','maps','web','perfil','mant','wa','nfc'], sep:21795,
  it:[['Todo lo del Mediano','web'],['10 reels y 12 diseños','contenido'],['Calendario y guiones de 30 días','contenido'],['Bot de WhatsApp con IA','wa'],['3 tarjetas NFC','nfc']], worth:'Vale más de $21,000 por separado'},
 {id:'todo', n:'Todo incluido', p:19999, nt:'Pago único. Nos encargamos de todo.', set:['qr','maps','web','perfil','mant','wa','nfc','identidad','eventos','lealtad','panel'], tag:'LO MÁS COMPLETO', sep:40295,
  it:[['Todo lo del Premium','wa'],['Identidad de marca y sesión de fotos','identidad'],['Cotizador de eventos','eventos'],['Tarjeta de lealtad','lealtad'],['Panel de ventas','panel'],['Google Maps Premium','maps'],['1 mes de continuidad: 8 reels','contenido'],['Taller para el equipo',null]], worth:'Vale más de $40,000 por separado'}
];

/* ================= Textos y datos que usan las demos ================= */
const BOT_ITEMS = [['Tosti-Aguachile',99],['Fresas con crema 2x',99],['Fresas con crema 2x1',65],['2 Tosti-Aguachiles + bebida',199]];
const REVIEWS = [
  {n:'Mariana G.', s:5, t:'Las fresas con crema están buenísimas y el Tosti-Aguachile bien servido. Volveré con mis amigas.',
   r:{c:'¡Gracias, Mariana! Nos alegra muchísimo que te encantaran las fresas y el Tosti-Aguachile. Aquí las esperamos a ti y a tus amigas. ¡Que siga el antojo!', f:'Muchas gracias por su visita y por su comentario, Mariana. Será un gusto recibirla de nuevo junto con sus amigas en cualquiera de nuestras sucursales.'}},
  {n:'Luis R.', s:3, t:'Todo rico, pero tardaron en atenderme en hora pico.',
   r:{c:'Gracias por decírnoslo, Luis. Tienes razón: en hora pico se nos juntó la fila. Ya estamos reforzando caja en esos horarios. La próxima, pide por WhatsApp y lo tenemos listo al llegar.', f:'Agradecemos su comentario, Luis, y lamentamos la espera. Estamos reforzando la atención en horas de mayor demanda. Puede hacer su pedido por WhatsApp para recogerlo sin esperar.'}},
  {n:'Ana P.', s:5, t:'¿Hacen paquetes para fiestas? Los quiero para el cumpleaños de mi hija.',
   r:{c:'¡Claro que sí, Ana! Hacemos paquetes para fiestas. Escríbenos por WhatsApp o cotiza en nuestra página en un minuto. ¡Felicidades a tu hija!', f:'Con gusto, Ana. Contamos con paquetes para eventos. Puede cotizar en nuestra página o escribirnos por WhatsApp para confirmar fecha y disponibilidad.'}}
];
const PROF = {
  ig:{n:'Instagram', img:'img/b-ig.jpg', ar:'960/924', after:igAfter, fixes:['Bio con sucursales, horario y cómo pedir','Enlace directo al menú','Destacadas: Menú, Promos, Sucursales, Eventos, Reseñas','Publicaciones con una línea visual']},
  tt:{n:'TikTok', img:'img/b-tt.jpg', ar:'900/638', after:ttAfter, fixes:['Bio que explica qué venden y dónde','Enlace al menú en la bio','Videos fijados: Menú, Sucursales y Promos','Portadas con títulos claros']},
  fb:{n:'Facebook', img:'img/b-fb.jpg', ar:'800/813', after:fbAfter, fixes:['Portada con su mejor promo','Botón principal: Pedir ahora','Horario y sucursales visibles','Reseñas activadas y respondidas']}
};
const DIRS = [
  {id:'neg', n:'Negro antojo', bg:'#0b0b0b', fg:'#ffffff', ac:'#d7261e', sw:[['#0B0B0B','Negro'],['#FFFFFF','Blanco'],['#D7261E','Rojo antojo'],['#F3EDE4','Crema']]},
  {id:'cre', n:'Crema', bg:'#f3ede4', fg:'#141210', ac:'#d7261e', sw:[['#F3EDE4','Crema'],['#141210','Tinta'],['#D7261E','Rojo antojo'],['#8E1410','Vino']]},
  {id:'roj', n:'Rojo', bg:'#c81e17', fg:'#ffffff', ac:'#0b0b0b', sw:[['#C81E17','Rojo'],['#FFFFFF','Blanco'],['#0B0B0B','Negro'],['#F7C8C2','Rosa fresa']]}
];
const PROMOS = [
  {id:'ta', n:'Tosti-Aguachile', big:'$99', sub:'Súper promoción', img:'img/t1.jpg', pos:'18% 78%', z:'190%'},
  {id:'fc', n:'Fresas con crema', big:'2x$99', sub:'Mega promoción', img:'img/t4.jpg', pos:'22% 70%', z:'175%'},
  {id:'sn', n:'Snack del día', big:'Pruébalo', sub:'Recién preparado', img:'img/plate.jpg', pos:'40% 50%', z:'cover'}
];
const EVP = [['ta','Tosti-Aguachile',99],['fc','Fresas con crema',50],['te','Tosti-Elote',60],['ve','Vaso de elote',45]];
const REEL = [['img/plate.jpg','POV: encontraste el antojo de Tepic'],['img/cup.jpg','Snacks que se ven así de buenos'],['img/tt1.jpg','62.6K personas ya lo vieron'],['img/t4.jpg','Fresas con crema 2x$99']];
const ORBITA = [['qr','core','Menú QR'],['nfc','core','Tarjetas NFC'],['web','core','Web profesional'],['wa','snd','WhatsApp con IA'],['maps','snd','Google Maps'],['lealtad','snd','Lealtad'],['contenido','lock','Contenido']];
const CIFRAS = [['62.6K','vistas en su mejor video de TikTok','TikTok · hoy','contenido',62.6,'K'],['1,006','seguidores en TikTok','TikTok · hoy','perfil',1006,''],['364','seguidores en Facebook','Facebook · hoy','perfil',364,''],['19','seguidores en Instagram','Instagram · hoy','perfil',19,'']];
const MARQUESINA = ['t1','t4','plate','t7','t3','cup','t9','t5','elote','t6','t2','t8'];
const RECORRIDO = [['maps','Los descubren','Un reel, un anuncio o Google Maps.'],['qr','Escanean o tocan','El QR de la mesa o la tarjeta NFC del mostrador.'],['web','Ven su web','Menú, promos y ubicación de cada sucursal.'],['wa','Piden por WhatsApp','La IA contesta al momento, a cualquier hora.'],['lealtad','Regresan','Su reseña y su tarjeta de lealtad cierran el ciclo.']];
const BOVEDA = [['reel','5 reels de regalo','Grabados y editados. Valen $1,950.'],['user','Diagnóstico de perfiles','Qué cambiar en TikTok, Instagram y Facebook.'],['spark','Fórmula viral','Qué publicar y cómo, para que los vean más.'],['cal','Plan de 30 días','Qué subir cada día, con guiones.'],['target','Metas de crecimiento','Seguidores y reseñas que medimos juntos.']];
const COMPROMISOS = [['cal','Revisión cada mes','Vemos juntos qué funcionó y qué sigue.'],['report','Reportes claros','Sus números en español, sin tecnicismos.'],['wa','Soporte directo','Un WhatsApp y una persona. Sin tickets.']];
