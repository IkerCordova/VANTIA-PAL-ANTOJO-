# Prompt para hacer el sitio de un restaurante nuevo

Con este prompt se repite lo que se hizo con CHON (https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chon/) para cualquier restaurante.

**Antes de empezar, junta esto:**
- La carta: el PDF o fotos legibles de cada página.
- El logo, o la carta si el logo viene en ella.
- Fotos reales del lugar y de sus platillos. Claude no puede iniciar sesión en Facebook ni en Instagram, así que tienes tres formas de pasárselas:
  - Descárgalas y súbelas al chat.
  - En Chrome de computadora, abre la página → Guardar como → **Página web, un solo archivo (.mhtml)** y súbela.
  - Ponlas en una carpeta de Drive con acceso por enlace.
- Enlaces de sus redes, dirección, teléfono, WhatsApp, correo y horario.
- Si toman pedidos por WhatsApp y si aceptan reservaciones.

**Cómo usarlo:** abre una sesión nueva de Claude Code con el repositorio `IkerCordova/VANTIA-PAL-ANTOJO-`. Copia todo lo que está dentro del bloque, llena los `[CORCHETES]` y adjunta la carta y las fotos en el mismo mensaje.

```
Vas a hacer el sitio web y la carta digital de [NOMBRE DEL RESTAURANTE], en [CIUDAD], y dejarlo publicado. Usa como base el sitio de CHON que ya está en este repositorio: sitios/chon/ (código) y docs/chon/ (publicado en https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chon/). Ese resultado ya fue aprobado: replica su estructura, su calidad y sus reglas; cambia el contenido, los colores y las fotos.

## Material
- Carta: [adjunta]
- Logo: [adjunto / "sácalo de la carta"]
- Fotos del lugar y de platillos: [adjuntas / .mhtml de su Facebook / enlace de Drive]
- Redes: Facebook [URL] · Instagram [URL] · TikTok [URL]
- Dirección: [ ] · Teléfono: [ ] · WhatsApp: [ ] · Correo: [ ] · Horario: [ ]
- ¿Pedidos por WhatsApp? [sí/no] · ¿Reservaciones? [sí/no]
- Promos o paquetes vigentes: [ej. boxes para llevar, 2x1 los martes]
- Slug (carpeta y URL): [ej. mariscos-lupita]
Si algo falta, no lo inventes: déjalo en null y sigue.

## Reglas que no se negocian
1. No inventes precios, ingredientes, direcciones, horarios ni ningún dato. Todo sale de la carta, de sus redes o de lo que yo te diga. Lo que falte va en null en restaurante.ts, y en el sitio público no se muestra (mostrarPendientes: false).
2. Copia la carta completa y exacta: categorías, platillos, descripciones, gramajes, variantes, precios, notas, salsas y extras. Verifica cada precio contra la carta en alta resolución (renderiza el PDF a ~220 dpi y revísalo por partes; el texto extraído del PDF suele cruzar precios). Corrige solo la ortografía y respeta los nombres propios de los platillos. Marca como destacados los que la carta resalte.
3. Fotos, en este orden:
   a. Primero, fotos reales del restaurante. Si te doy un .mhtml, extrae las imágenes que trae dentro. De las promos recorta solo el plato, sin textos, y quita la marca de agua cuando caiga sobre la foto (inpaint con OpenCV, como en sitios/chon/fotos/recortar_redes.py). Identifica qué platillo es cada foto y pregúntame si dudas.
   b. Donde no haya foto propia, usa una foto real de Wikimedia Commons con licencia libre (CC0, dominio público, CC BY o CC BY-SA). Elígela y revísala a ojo una por una para que sea ese platillo, y registra autor y licencia en fotos/creditos.json y en el pie de página. Nunca fotos de banco ni generadas con IA.
   c. La portada y la banda de fotos van siempre con fotos auténticas del lugar: mesa servida, bebidas, ambiente, gente. Nada de emplatados de lujo ni fotos de referencia en la portada.
   d. Procesa todas las fotos con fotos/procesar.py (WebP a 420, 900 y 1600 px, enfoque ligero, sin agrandar nunca).
4. Que no se vea hecho por IA ni de plantilla: sin escena 3D, sin platos dibujados, sin historias estilo Instagram en la entrada, sin tarjetas crema encima de la foto de portada, sin recuadros gigantes en medio de una lista, sin emojis, sin rótulos en monoespaciado ni numeraciones 01/02.
5. La reservación nunca dice que la mesa quedó confirmada: arma la solicitud y la manda por WhatsApp (o por correo). Si no hay canal, lo dice claramente.

## Cómo construirlo
1. Copia sitios/chon a sitios/[slug]. Antes de tocar el contenido, saca de artefacto/construir.mjs lo que quedó fijo para CHON y pásalo a src/content/restaurante.ts, para que el generador sirva para cualquier restaurante:
   - los textos de la entrada; los de la portada (título en dos líneas, subtítulo y franja de datos); el título de destacados ("Los que llevan flama"); las sugerencias del buscador; y el título y la descripción para compartir;
   - la sección de paquetes, hoy "CHON Box" (ALIAS, el bloque `chon-box` y el "desde $205"), como algo opcional;
   - la lista REALES de la banda «Así se sirve en …»;
   - la carpeta de salida docs/chon y la URL pública (CHON_URL y ikercordova.github.io/…/chon/), que deben salir del slug.
2. Llena src/content/menu.ts (la carta) y src/content/restaurante.ts (contacto, redes, sucursales, servicios y notas del lugar).
3. Colores: tómalos de su logo y su carta, y cámbialos en las variables de :root (--papel, --tinta, --rojo, --ambar…). Mantén Archivo en sus tres anchos: expandida y negra para títulos, condensada para nombres de platillos, normal para el texto. Cámbiala solo si su marca tiene una letra propia muy clara.
4. Logo: si viene en el PDF, extráelo con pdfimages, con su transparencia. Guárdalo como fotos/logo.webp y genera fotos/apple-touch-icon.png y fotos/icono-32.png.
5. La página lleva, en este orden (igual que CHON):
   - Entrada: logo y nombre sobre papel, las letras suben y un telón se levanta. Se salta con un toque y respeta "reducir movimiento". Se repite con el botón "Ver la entrada", el logo del menú y un enlace en el pie.
   - Cabecera fija: logo, Carta, Destacados, Ubicación, Reservaciones y el botón Reservar.
   - Portada a pantalla completa:
     - foto real del lugar con velo oscuro, ubicación, título grande en blanco y color de acento, subtítulo;
     - botones "Ver la carta" y "Reservar mesa";
     - franja inferior con dirección, WhatsApp, número de platillos y su promo principal.
   - Banda «Así se sirve en [NOMBRE]»: 6 a 8 fotos propias que abren su platillo, y botones a sus redes.
   - Carrusel de destacados, solo si la carta resalta platillos.
   - La carta completa:
     - barra fija con buscador que ignora acentos y categorías (la activa se marca sola);
     - filas en dos columnas con foto, nombre, descripción, gramaje y precio;
     - combos y paquetes como tarjetas, más salsas y extras. Los platillos especiales o caros van como fila normal, no en un recuadro aparte.
   - Detalle de cada platillo en un diálogo:
     - foto grande con su crédito, categoría, precio, descripción, opciones con precio, ingredientes y notas;
     - botones "Pedir por WhatsApp" (con el platillo en el mensaje) y "Reservar mesa";
     - anterior/siguiente, flechas del teclado y enlace propio #platillo-id.
   - Ubicación: dirección, horario (si existe), teléfono, WhatsApp, notas del lugar y "Cómo llegar".
   - Reservación: nombre, teléfono, personas, fecha, hora y comentarios, con validación y mensaje honesto.
   - Pie: la carta, contacto, redes y créditos de las fotos (propias y de referencia).
6. Genera el sitio con: node --no-warnings sitios/[slug]/artefacto/construir.mjs --docs

## Verificación antes de publicar
Usa Playwright en escritorio (1440×900) y en iPhone 14, con el sitio servido bajo su ruta real (/VANTIA-PAL-ANTOJO-/[slug]/). Revisa:
- la entrada cuadro por cuadro, repetida desde los tres lugares;
- los platillos: abrir, flechas, Escape y enlace directo;
- el buscador sin acentos, la reservación y el enlace de WhatsApp;
- que no haya errores en consola, recursos 404 ni desplazamiento lateral real en el celular.
Revisa tú mismo las capturas y corrige lo que se vea mal antes de enseñármelo.

## Publicación
1. Artefacto de Claude con artefacto/dist/index.html, sus fotos y una miniatura para la galería.
2. Sitio público en GitHub Pages: commit en tu rama, pull request a main y fusiónalo. Espera a que termine "pages build and deployment" y confirma que https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/[slug]/ responda 200 con la versión nueva.
3. Vista previa para compartir: título y descripción del lugar, og:image con URL absoluta a miniatura.jpg (1200×630, captura de la portada) y apple-touch-icon para "Agregar a inicio" en Safari.

## Lo que ya sabemos de las herramientas
- No puedes iniciar sesión en Facebook ni Instagram. Si no te doy las fotos, pídemelas: descargadas, como .mhtml de la página o en una carpeta de Drive.
- Wikimedia Commons limita las descargas. Usa su API con un User-Agent identificado y pausas entre descargas. Si upload.wikimedia.org responde 429, baja las miniaturas de thumb.wikimedia.org (960–1920 px).
- Tripadvisor, Restaurant Guru y similares sirven solo como pistas. Si las fuentes no coinciden en dirección u horario, no lo publiques sin confirmarlo conmigo.

## Al terminar, dime
- El enlace público y el del artefacto.
- Qué platillos llevan foto propia y cuáles foto de referencia.
- Qué datos siguen pendientes y qué fotos conviene conseguir primero (los destacados y lo más caro).
- Cualquier foto o dato que no estés seguro de haber asignado bien.
```
