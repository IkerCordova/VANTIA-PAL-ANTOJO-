/**
 * Plantillas HTML de Chromatic Ink. Funciones puras: reciben datos y devuelven texto.
 * `ctx` = { raiz, base, css, js, fotos, indexar, ruta }
 *   raiz: prefijo relativo a la raíz del sitio ('./' o '../../'), para que funcione en cualquier subcarpeta.
 *   base: URL absoluta del sitio (canonical, Open Graph, sitemap).
 *   fotos: manifiesto { id: { w, h, anchos: [..], color } } que genera construir.mjs.
 */
import { ARTISTAS, CIUDADES, CUIDADOS, ESTILOS, ESTUDIO, EXPOS, FLASH, PASOS, PORTAFOLIO_PIEZAS, POR_CONFIRMAR, PREGUNTAS, RIFAS, SITIO, TRABAJOS } from '../datos.mjs';

// ── Utilidades ────────────────────────────────────────────────────────────────

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pendienteTxt = (s) => typeof s === 'string' && s.includes(POR_CONFIRMAR);
export const wa = (texto, numero = ESTUDIO.whatsapp) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
const estilo = (id) => ESTILOS.find((e) => e.id === id);
const artista = (id) => ARTISTAS.find((a) => a.id === id);

/** Etiqueta visible "Por confirmar" (solo mientras SITIO.mostrarPendientes). */
const pend = (que = '') => (SITIO.mostrarPendientes ? `<span class="pend" title="${esc(que || 'Dato por confirmar con el estudio')}">Por confirmar${que ? `<span class="sr-only">: ${esc(que)}</span>` : ''}</span>` : '');
/** Muestra el valor o, si está pendiente, la etiqueta (o un texto alterno cuando ya no se muestran pendientes). */
const valor = (v, que, alterno = 'Pregúntanos') => (pendienteTxt(v) || v == null ? (SITIO.mostrarPendientes ? pend(que) : esc(alterno)) : esc(v));

const ICONOS = {
  wa: '<path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.4 5 5.2-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-3-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.9 2c0 1.2.9 2.4 1 2.5.1.2 1.7 2.7 4.2 3.7 1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.2.2-.6.2-1 .1-1.2l-.5-.3Z" fill="currentColor"/>',
  ig: '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor"/>',
  fb: '<path d="M13.6 21v-7.7h2.6l.4-3h-3V8.4c0-.9.3-1.5 1.5-1.5h1.6V4.2a21 21 0 0 0-2.3-.1c-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6V21h3.1Z" fill="currentColor"/>',
  tt: '<path d="M16.6 3h-3v12.2a2.7 2.7 0 1 1-2.7-2.7c.3 0 .6 0 .8.1V9.5a5.8 5.8 0 1 0 4.9 5.7V9a7.2 7.2 0 0 0 4.1 1.3v-3A4.2 4.2 0 0 1 16.6 3Z" fill="currentColor"/>',
  flecha: '<path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  pin: '<path d="M12 21s7-6.2 7-11.6A7 7 0 0 0 5 9.4C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  reloj: '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  izq: '<path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  der: '<path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  foto: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="9" cy="10" r="1.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m4 18 5.5-5 4 3.5 2.5-2 4 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
};
export const icono = (n, clase = 'ico') => `<svg class="${clase}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
/** Sprite con todos los íconos: se escribe una vez por página y cada ícono lo referencia con <use>. */
const sprite = () =>
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${Object.entries(ICONOS)
    .map(([n, d]) => `<symbol id="i-${n}" viewBox="0 0 24 24">${d}</symbol>`)
    .join('')}</defs></svg>`;

/** <picture> con AVIF y WebP en varios anchos. */
function foto(ctx, id, { alt = '', sizes = '100vw', clase = '', prioridad = false, pos } = {}) {
  const f = ctx.fotos[id];
  if (!f) throw new Error(`Falta la foto ${id}`);
  const set = (ext) => f.anchos.map((w) => `${ctx.raiz}fotos/${id}-${w}.${ext} ${w}w`).join(', ');
  const src = `${ctx.raiz}fotos/${id}-${f.anchos.at(-1)}.webp`;
  const css = [`background-color:${f.color}`, pos && `object-position:${pos}`].filter(Boolean).join(';');
  const carga = prioridad ? 'fetchpriority="high" decoding="async"' : 'loading="lazy" decoding="async"';
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${src}" width="${f.w}" height="${f.h}" alt="${esc(alt)}"${clase ? ` class="${clase}"` : ''} style="${css}" ${carga}></picture>`;
}

/** Espacio para una foto real que falta. */
const hueco = (texto = 'Foto real pendiente') => `<div class="hueco" role="img" aria-label="${esc(texto)}">${icono('foto', 'ico hueco-ico')}<span>${esc(texto)}</span></div>`;

// ── Piezas comunes ────────────────────────────────────────────────────────────

const MENU = [
  ['estilos', 'Estilos'],
  ['artistas', 'Artistas'],
  ['galeria', 'Galería'],
  ['flash', 'Flash y rifas'],
  ['cotiza', 'Cotizar'],
  ['ciudades', 'Tepic · GDL'],
  ['preguntas', 'Preguntas'],
  ['ubicacion', 'Ubicación'],
];

const SALUDO = `¡Hola ${ESTUDIO.nombre}! 👋 Quiero cotizar un tatuaje.`;

function cabeza(ctx, { titulo, descripcion, ruta, imagen = 'og.jpg', jsonld = [] }) {
  const url = `${ctx.base}${ruta}`;
  return `<!doctype html>
<html lang="es-MX" data-wa="${ESTUDIO.whatsapp}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descripcion)}">
${ctx.indexar ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${url}">
<meta name="theme-color" content="#0a0a0a">
<meta name="geo.region" content="MX-NAY">
<meta name="geo.placename" content="Tepic">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_MX">
<meta property="og:site_name" content="${esc(ESTUDIO.nombre)}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${ctx.base}/${imagen}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ctx.raiz}icono-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${ctx.raiz}apple-touch-icon.png">
<link rel="manifest" href="${ctx.raiz}manifest.webmanifest">
<link rel="preload" href="${ctx.raiz}assets/archivo.woff2" as="font" type="font/woff2" crossorigin>
${ctx.precarga ?? ''}<style>${ctx.css}</style>
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
${sprite()}
<a class="saltar" href="#contenido">Saltar al contenido</a>`;
}

function encabezado(ctx) {
  const r = ctx.raiz;
  return `<header class="top" data-top>
  <div class="top-in wrap">
    <a class="marca" href="${r}" aria-label="${esc(ESTUDIO.nombre)}, inicio"><span>Chromatic</span> <span class="grad">Ink</span></a>
    <nav class="nav" aria-label="Principal">
      ${MENU.filter(([id]) => !['cotiza', 'preguntas'].includes(id))
        .map(([id, t]) => `<a href="${r}#${id}">${t}</a>`)
        .join('')}
    </nav>
    <a class="btn btn-claro btn-chico" href="${r}#cotiza">Cotizar</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu" data-menu-btn><span class="sr-only">Abrir menú</span><span class="menu-raya" aria-hidden="true"></span></button>
  </div>
</header>
<div class="menu" id="menu" data-menu hidden>
  <nav aria-label="Menú">
    <ol>
      ${MENU.map(([id, t], i) => `<li><a href="${r}#${id}" data-menu-link><span class="menu-n">${String(i + 1).padStart(2, '0')}</span>${t}</a></li>`).join('\n      ')}
    </ol>
  </nav>
  <a class="btn btn-wa btn-ancho" href="${wa(SALUDO)}" target="_blank" rel="noopener">${icono('wa')} Cotizar por WhatsApp</a>
</div>`;
}

function titulo(n, t, em, intro, extra = '') {
  return `<header class="sec-cab">
      ${n ? `<p class="sec-n"><span>${n}</span></p>` : ''}
      <h2 class="sec-t">${t}${em ? ` <em>${em}</em>` : ''}</h2>
      ${intro ? `<p class="sec-intro">${intro}</p>` : ''}${extra}
    </header>`;
}

function piePagina(ctx) {
  const d = ESTUDIO.direccion;
  const r = ESTUDIO.redes;
  const destino = encodeURIComponent(`${d.calle.replace('#', '')}, ${d.colonia}, ${d.cp} Tepic, Nayarit`);
  const redes = [
    ['ig', r.instagram],
    ['tt', r.tiktok],
    ['fb', r.facebook],
  ]
    .filter(([, x]) => x)
    .map(([i, x]) => `<li><a href="${x.url}" target="_blank" rel="noopener">${icono(i)}<span>${esc(x.usuario)}</span>${x.confirmado ? '' : pend('URL definitiva de la página de Facebook')}</a></li>`)
    .join('');
  return `<footer class="pie" id="ubicacion">
  <div class="wrap">
    ${titulo('11', 'Ubicación', 'y horarios', null)}
    <div class="pie-grid">
      <div class="pie-dir">
        <p class="pie-etq">${icono('pin')} Estudio en Tepic</p>
        <address>
          <strong>${esc(d.calle)}</strong><br>
          ${esc(d.entre)}<br>
          Col. ${esc(d.colonia)}, ${esc(d.cp)} Tepic, Nayarit
        </address>
        ${d.confirmado ? '' : pend('Que la dirección siga vigente con el nombre nuevo')}
        <div class="pie-acc">
          <a class="btn btn-linea" href="https://www.google.com/maps/dir/?api=1&amp;destination=${destino}" target="_blank" rel="noopener">Cómo llegar ${icono('flecha')}</a>
          <a class="btn btn-wa" href="${wa(SALUDO)}" target="_blank" rel="noopener">${icono('wa')} ${esc(ESTUDIO.whatsappVisible)}</a>
        </div>
      </div>
      <div class="mapa" data-mapa data-src="https://www.google.com/maps?q=${destino}&amp;z=17&amp;output=embed">
        <button type="button" class="mapa-btn" data-mapa-btn>${icono('pin')}<span>Ver mapa</span><small>Se carga de Google Maps</small></button>
      </div>
      <div class="pie-horario">
        <p class="pie-etq">${icono('reloj')} Horario</p>
        <dl>
          ${ESTUDIO.horario.dias.map((h) => `<div><dt>${esc(h.dias)}</dt><dd>${valor(h.horas, `Horario de ${h.dias.toLowerCase()}`)}</dd></div>`).join('')}
        </dl>
        ${ESTUDIO.horario.confirmado ? '' : `<p class="nota">Horario de su página anterior. ${pend('Horario actual')}</p>`}
        <p class="nota">Mejor escríbenos antes de venir: trabajamos con cita.</p>
      </div>
      <div class="pie-redes">
        <p class="pie-etq">Síguenos</p>
        <ul class="redes">${redes}</ul>
        <p class="nota">Antes <strong>${esc(ESTUDIO.antes)}</strong>: mismo estudio, nombre nuevo.</p>
      </div>
    </div>
    <div class="pie-fin">
      <p class="pie-marca"><span>Chromatic</span> <span class="grad">Ink</span></p>
      <p>© ${new Date().getFullYear()} ${esc(ESTUDIO.nombreLargo)} · Estudio de tatuajes en Tepic, Nayarit</p>
    </div>
  </div>
</footer>
<a class="wa-flota" href="${wa(SALUDO)}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp" data-wa-flota>${icono('wa')}<span>Cotiza</span></a>`;
}

const visor = () => `<dialog class="visor" data-visor aria-label="Visor de trabajos">
  <figure class="visor-fig"><img alt="" data-visor-img><figcaption data-visor-txt></figcaption></figure>
  <button type="button" class="visor-btn visor-ant" data-visor-ant aria-label="Anterior">${icono('izq')}</button>
  <button type="button" class="visor-btn visor-sig" data-visor-sig aria-label="Siguiente">${icono('der')}</button>
  <button type="button" class="visor-btn visor-cerrar" data-visor-cerrar aria-label="Cerrar">${icono('cerrar')}</button>
  <p class="visor-n" data-visor-n></p>
</dialog>`;

const cierre = (ctx) => `${visor()}
<script src="${ctx.raiz}assets/${ctx.js}" defer></script>
</body>
</html>
`;

/** Tarjeta de pieza para galería/portafolio (botón que abre el visor). */
function pieza(ctx, t, sizes) {
  const a = artista(t.artista);
  const meta = [t.estilos.map((e) => estilo(e)?.nombre).join(' · '), t.zona].filter(Boolean).join(' · ');
  const f = ctx.fotos[t.id];
  return `<li class="pz" data-estilos="${t.estilos.join(' ')}" data-artista="${t.artista}">
        <button type="button" class="pz-btn" data-pieza data-full="${ctx.raiz}fotos/${t.id}-${f.anchos.at(-1)}.webp" data-titulo="${esc(t.titulo)}" data-meta="${esc(`${a?.nombre ?? ''} · ${meta}`)}" data-alt="${esc(t.alt)}">
          ${foto(ctx, t.id, { alt: t.alt, sizes })}
          <span class="pz-txt"><span class="pz-t">${esc(t.titulo)}</span><span class="pz-m">${esc(meta)}</span></span>
        </button>
      </li>`;
}

const piezaHueco = (est, artistaId) => `<li class="pz pz-hueco" data-estilos="${est ?? ''}" data-artista="${artistaId ?? ''}">${hueco(est ? `Foto real pendiente · ${estilo(est)?.nombre}` : 'Foto real pendiente')}</li>`;

// ── Página principal ──────────────────────────────────────────────────────────

export function inicio(ctx) {
  const d = ESTUDIO.direccion;
  const o = ARTISTAS[0];
  const conFotos = new Set(TRABAJOS.flatMap((t) => t.estilos));
  const estilosVisibles = ESTILOS.filter((e) => SITIO.mostrarPendientes || conFotos.has(e.id) || e.foto);

  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'TattooParlor',
      '@id': `${ctx.base}/#estudio`,
      name: ESTUDIO.nombre,
      alternateName: [ESTUDIO.nombreLargo, ESTUDIO.antes],
      description: 'Estudio de tatuajes en Tepic, Nayarit: tatuajes a color, neotradicional, new school y blackwork. Agenda en Tepic y Guadalajara.',
      url: `${ctx.base}/`,
      image: `${ctx.base}/og.jpg`,
      telephone: '+52 311 237 3449',
      address: { '@type': 'PostalAddress', streetAddress: 'Calle Veracruz 270', addressLocality: 'Tepic', addressRegion: 'Nayarit', postalCode: d.cp, addressCountry: 'MX' },
      geo: { '@type': 'GeoCoordinates', latitude: d.lat, longitude: d.lng },
      areaServed: [{ '@type': 'City', name: 'Tepic' }, { '@type': 'City', name: 'Guadalajara' }],
      sameAs: Object.values(ESTUDIO.redes).filter((x) => x?.confirmado).map((x) => x.url),
      employee: ARTISTAS.map((a) => ({ '@type': 'Person', name: a.nombre, url: `${ctx.base}/artistas/${a.id}/`, sameAs: [a.instagram.url] })),
      ...(ESTUDIO.horario.confirmado
        ? { openingHoursSpecification: ESTUDIO.horario.dias.flatMap((h) => h.tramos.map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.schema, opens, closes }))) }
        : {}),
    },
  ];

  const estilosHTML = estilosVisibles
    .map(
      (e, i) => `<li><a class="est" href="#galeria" data-ir-estilo="${e.id}">
          <span class="est-foto">${e.foto ? foto(ctx, e.foto, { alt: '', sizes: '(min-width: 1100px) 22vw, (min-width: 700px) 40vw, 72vw' }) : hueco(`Foto real pendiente · ${e.nombre}`)}</span>
          <span class="est-n">${String(i + 1).padStart(2, '0')}</span>
          <span class="est-t">${esc(e.nombre)}</span>
          <span class="est-x">${esc(e.texto)}</span>
          <span class="est-ver">Ver trabajos ${icono('flecha')}</span>
        </a></li>`,
    )
    .join('\n        ');

  const artistasHTML = ARTISTAS.map(
    (a) => `<article class="art">
        <a class="art-foto" href="artistas/${a.id}/" tabindex="-1" aria-hidden="true">${foto(ctx, a.foto, { alt: '', sizes: '(min-width: 900px) 40vw, 100vw', pos: '50% 30%' })}</a>
        <div class="art-txt">
          <p class="art-alias">${esc(a.alias)}</p>
          <h3 class="art-nom"><a href="artistas/${a.id}/">${esc(a.nombre)}</a></h3>
          <ul class="chips" aria-label="Estilos">${a.estilos.map((e) => `<li>${esc(estilo(e)?.nombre)}</li>`).join('')}</ul>
          ${a.logros.map((l) => `<p class="logro"><span class="logro-ico" aria-hidden="true">01</span><span><strong>${esc(l.texto)}</strong><br>${esc(l.lugar)}</span></p>`).join('')}
          <p class="art-ciudades">Agenda en ${a.ciudades.join(' y ')}</p>
          <div class="art-acc">
            <a class="btn btn-claro" href="artistas/${a.id}/">Ver portafolio <span class="sr-only">de ${esc(a.nombre)}</span>${icono('flecha')}</a>
            <a class="btn btn-wa" href="${wa(`¡Hola ${a.nombre.split(' ')[0]}! 👋 Vi tu trabajo en la página de ${ESTUDIO.nombre} y quiero cotizar un tatuaje.`, a.whatsapp)}" target="_blank" rel="noopener">${icono('wa')} WhatsApp</a>
            <a class="art-ig" href="${a.instagram.url}" target="_blank" rel="noopener">${icono('ig')} ${esc(a.instagram.usuario)}</a>
          </div>
        </div>
      </article>`,
  ).join('\n');

  // Galería: piezas reales y, mientras falten, espacios marcados para los estilos sin foto.
  const huecosGaleria = SITIO.mostrarPendientes ? ESTILOS.filter((e) => !conFotos.has(e.id)).map((e) => piezaHueco(e.id, o.id)) : [];
  const chipsEstilo = [['', 'Todos'], ...estilosVisibles.map((e) => [e.id, e.nombre])];
  const chipsArtista = [['', 'Todos'], ...ARTISTAS.map((a) => [a.id, a.nombre])];
  const filtro = (grupo, etq, chips) =>
    `<div class="filtro" role="group" aria-label="Filtrar por ${etq.toLowerCase()}"><span class="filtro-etq" aria-hidden="true">${etq}</span><div class="filtro-chips">${chips
      .map(([v, t], i) => `<button type="button" class="chip" data-filtro="${grupo}" data-valor="${v}" aria-pressed="${i === 0}">${esc(t)}</button>`)
      .join('')}</div></div>`;

  const flashReal = FLASH.filter((f) => !f.pendiente);
  const flashVisibles = SITIO.mostrarPendientes ? FLASH : flashReal;
  const flashHTML = flashVisibles
    .map(
      (f, i) => `<li class="fl">
          <div class="fl-foto">${f.foto ? foto(ctx, f.foto, { alt: `Diseño flash ${f.nombre}`, sizes: '(min-width: 900px) 28vw, 70vw' }) : hueco('Diseño flash pendiente')}</div>
          <div class="fl-txt">
            <p class="fl-n">Flash ${String(i + 1).padStart(2, '0')}</p>
            <h3 class="fl-t">${pendienteTxt(f.nombre) ? 'Diseño disponible ' + pend('Nombre y foto del diseño') : esc(f.nombre)}</h3>
            <dl class="fl-dl"><div><dt>Tamaño</dt><dd>${valor(f.tamano, 'Tamaño del flash')}</dd></div><div><dt>Precio</dt><dd>${valor(f.precio, 'Precio del flash')}</dd></div></dl>
            <a class="btn btn-linea btn-ancho" href="${wa(`¡Hola! 👋 Lo quiero: me interesa el flash ${pendienteTxt(f.nombre) ? `#${i + 1}` : `«${f.nombre}»`}${pendienteTxt(f.tamano) ? '' : ` (${f.tamano})`} que vi en su página. ¿Sigue disponible?`)}" target="_blank" rel="noopener">Lo quiero ${icono('flecha')}</a>
          </div>
        </li>`,
    )
    .join('\n        ');
  const ultima = RIFAS.pasadas[0];
  const promo = RIFAS.promoTemporada;

  const zonas = ['Brazo', 'Antebrazo', 'Mano', 'Hombro', 'Pecho', 'Espalda', 'Costillas', 'Abdomen', 'Cuello', 'Muslo', 'Pierna', 'Pantorrilla', 'Pie', 'Otra'];

  return `${cabeza(ctx, {
    titulo: 'Chromatic Ink · Estudio de tatuajes en Tepic, Nayarit',
    descripcion: 'Tatuajes a color, neotradicional, new school y blackwork en Tepic. Chromatic Ink (antes Sepiida Tattoo Studio): cotiza por WhatsApp y agenda en Tepic o Guadalajara.',
    ruta: '/',
    jsonld,
  })}
${encabezado(ctx)}
<main id="contenido">

  <section class="hero" id="inicio">
    <div class="hero-ambiente" aria-hidden="true" style="background-image:url(${ctx.raiz}fotos/pecho-ornamental-ambiente.webp)"></div>
    <div class="hero-foto" aria-hidden="true">${foto(ctx, 'pecho-ornamental', { alt: '', sizes: '100vw', prioridad: true, pos: '50% 42%' })}</div>
    <div class="hero-velo" aria-hidden="true"></div>
    <div class="hero-txt wrap">
      <h1 class="hero-h1"><span class="hero-l1">Chromatic</span> <span class="hero-l2 grad">Ink</span><span class="sr-only"> · </span> <span class="hero-k">Estudio de tatuajes en Tepic, Nayarit</span></h1>
      <p class="hero-lema"><em>Color sobre negro.</em> Tatuajes a color, neotradicional y blackwork, diseñados para tu piel.</p>
      <div class="hero-acc">
        <a class="btn btn-wa btn-grande" href="${wa(SALUDO)}" target="_blank" rel="noopener">${icono('wa')} Cotizar por WhatsApp</a>
        <a class="btn btn-linea btn-grande" href="#galeria">Ver trabajos</a>
      </div>
      <ul class="hero-datos">
        <li><strong>1er lugar Neotradicional</strong> · Expo Bogotá 2025</li>
        <li>Tepic · Guadalajara</li>
        <li>Antes ${esc(ESTUDIO.antes)}</li>
      </ul>
    </div>
    <p class="hero-pie" aria-hidden="true">Pieza de pecho · Oscar Bautista G.</p>
  </section>

  <section class="sec" id="estilos" aria-labelledby="t-estilos">
    <div class="wrap">
    ${titulo('01', '<span id="t-estilos">Estilos</span>', 'que tatuamos', 'Lo nuestro es el color, pero también le entramos al negro. Toca un estilo y te enseñamos trabajos.')}
    </div>
    <ul class="estilos wrap-scroll">
        ${estilosHTML}
    </ul>
    ${SITIO.mostrarPendientes ? `<p class="wrap nota-pend">${pend('¿Hacen anime/geek? No aparece en sus redes')} ¿Anime o geek? Si lo hacen, se agrega su tarjeta.</p>` : ''}
  </section>

  <section class="sec" id="artistas" aria-labelledby="t-artistas">
    <div class="wrap">
    ${titulo('02', '<span id="t-artistas">Artistas</span>', 'del estudio', 'Elige con quién te quieres tatuar, checa su portafolio y escríbele directo.')}
    ${artistasHTML}
    ${SITIO.mostrarPendientes ? `<p class="nota-pend">${pend('Si hay más artistas en el estudio')} En redes solo aparece Oscar. Si hay más artistas, cada uno lleva su tarjeta y su portafolio.</p>` : ''}
    </div>
  </section>

  <section class="sec" id="galeria" aria-labelledby="t-galeria">
    <div class="wrap">
    ${titulo('03', '<span id="t-galeria">Galería</span>', 'de trabajos', 'Trabajos reales del estudio. Filtra por estilo o por artista y toca una foto para verla en grande.')}
    <div class="filtros" data-filtros>
      ${filtro('estilo', 'Estilo', chipsEstilo)}
      ${filtro('artista', 'Artista', chipsArtista)}
    </div>
    <p class="cuenta" aria-live="polite"><span data-cuenta>${TRABAJOS.length}</span> <span data-cuenta-txt>piezas</span></p>
    <ul class="galeria" data-galeria>
      ${TRABAJOS.map((t) => pieza(ctx, t, '(min-width: 1100px) 30vw, (min-width: 700px) 45vw, 50vw')).join('\n      ')}
      ${huecosGaleria.join('\n      ')}
    </ul>
    <p class="vacio" data-vacio hidden>Aún no subimos fotos de este estilo. <a href="${wa(SALUDO)}" target="_blank" rel="noopener">Pregúntanos por WhatsApp</a> y te mandamos trabajos.</p>
    ${SITIO.mostrarPendientes ? `<p class="nota-pend">${pend('Fotos originales en alta resolución')} Las fotos vienen de capturas de sus redes: faltan los originales en alta.</p>` : ''}
    </div>
  </section>

  <section class="sec sec-flash" id="flash" aria-labelledby="t-flash">
    <div class="wrap">
    ${titulo('04', '<span id="t-flash">Flash</span>', 'y rifas', 'Diseños listos para tatuar y rifas para la banda. Si ves uno que te late, apártalo antes de que vuele.')}
    ${flashVisibles.length ? `<ul class="flash">\n        ${flashHTML}\n    </ul>` : `<p class="vacio">Ahorita no hay flash publicado. Síguenos en <a href="${ESTUDIO.redes.instagram.url}" target="_blank" rel="noopener">Instagram</a> para enterarte primero.</p>`}
    <div class="rifas">
      <article class="rifa rifa-prox">
        <p class="rifa-k">Próxima rifa</p>
        ${RIFAS.proxima ? `<h3>${esc(RIFAS.proxima.titulo)}</h3><p>${esc(RIFAS.proxima.detalle)}</p>` : `<h3>Muy pronto ${pend('Premio, precio del boleto y fecha')}</h3><p>Las rifas se anuncian en sus redes y se hacen en vivo. Pregunta por boletos:</p>`}
        <a class="btn btn-wa" href="${wa('¡Hola! 👋 Quiero boletos para la próxima rifa. ¿Cuándo es y cuánto cuestan?')}" target="_blank" rel="noopener">${icono('wa')} Quiero boletos</a>
      </article>
      <article class="rifa">
        <p class="rifa-k">La última rifa</p>
        <h3>${esc(ultima.titulo)}</h3>
        <p>${esc(ultima.detalle)}. Boleto de ${esc(ultima.boleto)}. ${esc(ultima.como)} · ${esc(ultima.fecha)}.</p>
      </article>
      <article class="rifa">
        <p class="rifa-k">Promo de temporada</p>
        <h3>${esc(promo.titulo)}</h3>
        <p>${esc(promo.detalle)} Referencia: ${esc(promo.referencia)}.</p>
        <p class="rifa-sig">Este año: ${valor(promo.siguiente, 'Fechas y precio de la próxima promo')}</p>
      </article>
    </div>
    </div>
  </section>

  <section class="sec sec-cotiza" id="cotiza" aria-labelledby="t-cotiza">
    <div class="wrap">
    ${titulo('05', '<span id="t-cotiza">Cotiza</span>', 'en 1 minuto', 'Llena esto y se abre WhatsApp con tu mensaje ya armado. Solo adjuntas tu foto y lo mandas.')}
    <div class="cot-grid">
      <form class="cot" data-cotiza novalidate>
        <div class="campo">
          <label for="c-nombre">Tu nombre</label>
          <input id="c-nombre" name="nombre" autocomplete="name" required maxlength="60" placeholder="¿Cómo te llamas?">
        </div>
        <div class="campo">
          <label for="c-idea">Tu idea</label>
          <textarea id="c-idea" name="idea" required rows="4" maxlength="600" placeholder="Ej. Una calavera con flores en estilo neotradicional, a color"></textarea>
        </div>
        <div class="campo">
          <label for="c-zona">Zona del cuerpo</label>
          <select id="c-zona" name="zona" required>
            <option value="">Elige una zona</option>
            ${zonas.map((z) => `<option>${z}</option>`).join('')}
          </select>
        </div>
        <fieldset class="campo">
          <legend>Tamaño aproximado <span class="lig">(en cm)</span></legend>
          <div class="medidas">
            <label class="medida"><span>Alto</span><input name="alto" type="number" inputmode="numeric" min="1" max="200" placeholder="15"></label>
            <span class="por" aria-hidden="true">×</span>
            <label class="medida"><span>Ancho</span><input name="ancho" type="number" inputmode="numeric" min="1" max="200" placeholder="10"></label>
          </div>
          <p class="ayuda" id="c-tam-ayuda">Con una medida basta. Una tarjeta de crédito mide 8.5 × 5.5 cm.</p>
        </fieldset>
        <fieldset class="campo">
          <legend>¿A color o en negro?</legend>
          <div class="opciones">
            <label class="opc"><input type="radio" name="color" value="A color" required><span>A color</span></label>
            <label class="opc"><input type="radio" name="color" value="En negro"><span>En negro</span></label>
            <label class="opc"><input type="radio" name="color" value="No sé, recomiéndenme"><span>No sé</span></label>
          </div>
        </fieldset>
        <fieldset class="campo">
          <legend>¿En qué ciudad?</legend>
          <div class="opciones">
            ${CIUDADES.map((c) => `<label class="opc"><input type="radio" name="ciudad" value="${c.nombre}" required><span>${c.nombre}</span></label>`).join('')}
          </div>
        </fieldset>
        ${
          ARTISTAS.length > 1
            ? `<div class="campo"><label for="c-artista">Artista</label><select id="c-artista" name="artista"><option value="">El que me recomienden</option>${ARTISTAS.map((a) => `<option>${esc(a.nombre)}</option>`).join('')}</select></div>`
            : ''
        }
        <div class="campo">
          <span class="etq" id="c-foto-etq">Foto de referencia <span class="lig">(opcional)</span></span>
          <label class="subir" for="c-foto">
            <input id="c-foto" name="foto" type="file" accept="image/*" aria-describedby="c-foto-ayuda" data-foto>
            <span class="subir-ver" data-foto-ver>${icono('foto')}<span>Elegir foto</span></span>
          </label>
          <p class="ayuda" id="c-foto-ayuda">WhatsApp no deja adjuntar fotos desde una página: cuando se abra el chat, mándala ahí.</p>
        </div>
        <p class="error-gral" role="alert" data-error hidden></p>
        <button class="btn btn-wa btn-grande btn-ancho" type="submit">${icono('wa')} Mandar por WhatsApp</button>
        <noscript><p class="ayuda">Sin JavaScript no se arma el mensaje: <a href="${wa(SALUDO)}">escríbenos directo por WhatsApp</a>.</p></noscript>
      </form>
      <aside class="cot-prev" aria-label="Vista previa del mensaje">
        <p class="cot-prev-k">Así llega tu mensaje</p>
        <div class="burbuja" data-prev>${esc(SALUDO)}</div>
        <p class="ayuda">Se manda al WhatsApp del estudio: ${esc(ESTUDIO.whatsappVisible)}.</p>
      </aside>
    </div>
    </div>
  </section>

  <section class="sec" id="ciudades" aria-labelledby="t-ciudades">
    <div class="wrap">
    ${titulo('06', '<span id="t-ciudades">Tepic</span>', 'y Guadalajara', 'Estamos en Tepic todo el año y vamos a Guadalajara por temporadas.')}
    <div class="ciudades">
      ${CIUDADES.map(
        (c) => `<article class="ciudad">
        ${c.foto ? `<div class="ciudad-foto">${foto(ctx, c.foto, { alt: c.fotoAlt, sizes: '(min-width: 600px) 45vw, 100vw' })}</div>` : ''}
        <div class="ciudad-in">
          <p class="ciudad-k">${esc(c.tipo)}</p>
          <h3 class="ciudad-t grad">${esc(c.nombre)}</h3>
          <p>${esc(c.texto)}</p>
          ${
            c.id === 'tepic'
              ? `<p class="ciudad-dir">${esc(d.calle)}, ${esc(d.colonia)}</p><a class="btn btn-linea" href="#ubicacion">Ver ubicación ${icono('flecha')}</a>`
              : `<p class="ciudad-dir">Próximas fechas: ${c.fechas ? esc(c.fechas) : SITIO.mostrarPendientes ? pend('Próximas fechas en Guadalajara y estudio donde reciben') : 'pregúntanos por WhatsApp'}</p>
          <div class="expos"><p class="expos-k">También nos vas a ver en</p><ul>${EXPOS.map((e) => `<li><span>${esc(e.nombre)}</span><span>${valor(e.fecha, `Fecha de ${e.nombre}`, 'Fecha por anunciar')}</span></li>`).join('')}</ul></div>
          <a class="btn btn-wa" href="${wa('¡Hola! 👋 Avísenme cuando vengan a tatuar a Guadalajara.')}" target="_blank" rel="noopener">${icono('wa')} Avísame cuando vengan</a>`
          }
        </div>
      </article>`,
      ).join('\n      ')}
    </div>
    </div>
  </section>

  <section class="sec" id="proceso" aria-labelledby="t-proceso">
    <div class="wrap">
    ${titulo('07', '<span id="t-proceso">Cómo</span>', 'agendar', 'Cuatro pasos y listo.')}
    <ol class="pasos">
      ${PASOS.map((p) => `<li class="paso"><span class="paso-n grad">${p.n}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`).join('\n      ')}
    </ol>
    ${SITIO.mostrarPendientes ? `<p class="nota-pend">${pend('Monto del anticipo y cuánto tiempo antes se aparta')} Falta el monto del anticipo.</p>` : ''}
    </div>
  </section>

  <section class="sec" id="cuidados" aria-labelledby="t-cuidados">
    <div class="wrap">
    ${titulo('08', '<span id="t-cuidados">Cuidados</span>', 'antes y después', 'Un tatuaje bien cuidado se ve brutal por años. El día de tu cita te damos las indicaciones finales.')}
    <div class="cuidados">
      <article class="cuid"><h3><span class="grad">Antes</span> de tu cita</h3><ul>${CUIDADOS.antes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>
      <article class="cuid"><h3><span class="grad">Después</span> de tatuarte</h3><ul>${CUIDADOS.despues.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></article>
    </div>
    ${SITIO.mostrarPendientes ? `<p class="nota-pend">${pend('Que Oscar revise la guía y diga qué crema o film usa')} Es una guía general: falta que el estudio la revise.</p>` : ''}
    </div>
  </section>

  <section class="sec" id="preguntas" aria-labelledby="t-preguntas">
    <div class="wrap">
    ${titulo('09', '<span id="t-preguntas">Preguntas</span>', 'frecuentes', null)}
    <div class="faq">
      ${PREGUNTAS.map(
        (q) => `<details class="faq-i">
        <summary><span>${esc(q.p)}</span><span class="faq-mas" aria-hidden="true"></span></summary>
        <div class="faq-r">${q.r ? `<p>${esc(q.r)}</p>` : ''}${q.pendiente ? (SITIO.mostrarPendientes ? `<p>${pend(q.pendiente)} ${esc(q.pendiente)}.</p>` : '') : ''}${!q.r ? `<p>Escríbenos por <a href="${wa(`¡Hola! 👋 ${q.p}`)}" target="_blank" rel="noopener">WhatsApp</a> y te decimos.</p>` : ''}</div>
      </details>`,
      ).join('\n      ')}
    </div>
    </div>
  </section>

  <section class="cta-final" aria-labelledby="t-cta">
    <div class="wrap">
      <h2 class="cta-t" id="t-cta">¿Ya sabes qué te <span class="grad">vas a hacer?</span></h2>
      <p>Mándanos tu idea y te cotizamos sin compromiso.</p>
      <a class="btn btn-wa btn-grande" href="${wa(SALUDO)}" target="_blank" rel="noopener">${icono('wa')} Cotizar por WhatsApp</a>
    </div>
  </section>
</main>
${piePagina(ctx)}
${cierre(ctx)}`;
}

// ── Página de artista ─────────────────────────────────────────────────────────

export function paginaArtista(ctx, a) {
  const propias = TRABAJOS.filter((t) => t.artista === a.id).slice(0, PORTAFOLIO_PIEZAS);
  const faltan = SITIO.mostrarPendientes ? Math.max(0, PORTAFOLIO_PIEZAS - propias.length) : 0;
  const nombreCorto = a.nombre.split(' ')[0];
  const jsonld = [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: a.nombre,
      alternateName: a.alias,
      jobTitle: 'Tatuador',
      url: `${ctx.base}/artistas/${a.id}/`,
      image: `${ctx.base}/fotos/${a.foto}-${ctx.fotos[a.foto].anchos.at(-1)}.webp`,
      sameAs: [a.instagram.url],
      worksFor: { '@id': `${ctx.base}/#estudio`, '@type': 'TattooParlor', name: ESTUDIO.nombre },
      award: a.logros.map((l) => `${l.texto}, ${l.lugar}`),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: ESTUDIO.nombre, item: `${ctx.base}/` },
        { '@type': 'ListItem', position: 2, name: a.nombre, item: `${ctx.base}/artistas/${a.id}/` },
      ],
    },
  ];
  return `${cabeza(ctx, {
    titulo: `${a.nombre} · Tatuador en Tepic | ${ESTUDIO.nombre}`,
    descripcion: `Portafolio de ${a.nombre} (${a.alias}): ${a.estilos.map((e) => estilo(e)?.nombre).join(', ')}. Tatuajes en Tepic y Guadalajara. Cotiza por WhatsApp.`,
    ruta: `/artistas/${a.id}/`,
    jsonld,
  })}
${encabezado(ctx)}
<main id="contenido" class="pag-art">
  <section class="art-hero">
    <div class="wrap art-hero-in">
      <nav class="migas" aria-label="Estás en"><a href="${ctx.raiz}#artistas">Artistas</a> <span aria-hidden="true">/</span> <span aria-current="page">${esc(a.nombre)}</span></nav>
      <div class="art-hero-foto">${foto(ctx, a.foto, { alt: a.fotoAlt, sizes: '(min-width: 900px) 40vw, 100vw', prioridad: true, pos: '50% 30%' })}</div>
      <div class="art-hero-txt">
        <p class="art-alias">${esc(a.alias)}</p>
        <h1 class="art-h1">${esc(a.nombre.replace(/ \w\.$/, ''))}<span class="grad"> ${esc(a.nombre.match(/ (\w\.)$/)?.[1] ?? '')}</span><span class="sr-only"> · tatuador en Tepic</span></h1>
        <ul class="chips" aria-label="Estilos">${a.estilos.map((e) => `<li>${esc(estilo(e)?.nombre)}</li>`).join('')}</ul>
        ${a.bio.map((p) => `<p class="art-bio">${esc(p)}</p>`).join('')}
        <p class="art-pro"><span>Pro team</span> ${a.proTeam.map(esc).join(' · ')}</p>
        <div class="art-acc">
          <a class="btn btn-wa btn-grande" href="${wa(`¡Hola ${nombreCorto}! 👋 Vi tu portafolio en la página de ${ESTUDIO.nombre} y quiero cotizar un tatuaje.`, a.whatsapp)}" target="_blank" rel="noopener">${icono('wa')} Cotizar con ${esc(nombreCorto)}</a>
          <a class="btn btn-linea btn-grande" href="${a.instagram.url}" target="_blank" rel="noopener">${icono('ig')} ${esc(a.instagram.usuario)}</a>
        </div>
      </div>
    </div>
  </section>

  <section class="sec" aria-labelledby="t-port">
    <div class="wrap">
      ${titulo('', `<span id="t-port">Portafolio</span>`, `${PORTAFOLIO_PIEZAS} piezas`, `Sus mejores trabajos. Toca una foto para verla en grande.`)}
      <ul class="galeria galeria-port" data-galeria>
        ${propias.map((t) => pieza(ctx, t, '(min-width: 1100px) 30vw, (min-width: 700px) 45vw, 50vw')).join('\n        ')}
        ${Array.from({ length: faltan }, () => piezaHueco(null, a.id)).join('\n        ')}
      </ul>
      ${faltan ? `<p class="nota-pend">${pend(`${faltan} fotos más para completar las ${PORTAFOLIO_PIEZAS} mejores piezas`)} Van ${propias.length} de ${PORTAFOLIO_PIEZAS}: faltan sus mejores piezas en alta.</p>` : ''}
    </div>
  </section>

  <section class="cta-final" aria-labelledby="t-cta">
    <div class="wrap">
      <h2 class="cta-t" id="t-cta">¿Te tatúas con <span class="grad">${esc(nombreCorto)}?</span></h2>
      <p>Agenda en ${a.ciudades.join(' y ')}. Cotiza en un minuto.</p>
      <div class="cta-acc">
        <a class="btn btn-wa btn-grande" href="${wa(`¡Hola ${nombreCorto}! 👋 Quiero cotizar un tatuaje contigo.`, a.whatsapp)}" target="_blank" rel="noopener">${icono('wa')} Cotizar por WhatsApp</a>
        <a class="btn btn-linea btn-grande" href="${ctx.raiz}#cotiza">Usar el cotizador</a>
      </div>
    </div>
  </section>
</main>
${piePagina(ctx)}
${cierre(ctx)}`;
}

// ── 404 ───────────────────────────────────────────────────────────────────────

export function noEncontrada(ctx) {
  return `${cabeza(ctx, { titulo: `Página no encontrada · ${ESTUDIO.nombre}`, descripcion: 'Esta página no existe.', ruta: '/404.html' }).replace(ctx.indexar ? '<meta name="description"' : '\u0000', '<meta name="robots" content="noindex">\n<meta name="description"')}
${encabezado(ctx)}
<main id="contenido" class="p404">
  <div class="wrap">
    <p class="p404-n grad">404</p>
    <h1 class="cta-t">Esta página no existe</h1>
    <p>Pero tu próximo tatuaje sí puede.</p>
    <div class="cta-acc"><a class="btn btn-claro btn-grande" href="${ctx.raiz}">Ir al inicio</a><a class="btn btn-wa btn-grande" href="${wa(SALUDO)}" target="_blank" rel="noopener">${icono('wa')} Cotizar por WhatsApp</a></div>
  </div>
</main>
${piePagina(ctx)}
${cierre(ctx)}`;
}
