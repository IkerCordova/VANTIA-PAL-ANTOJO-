# Chromatic Ink · sitio web

Sitio de **Chromatic Ink** (antes *Sepiida Tattoo Studio*), estudio de tatuajes en Tepic, Nayarit, que también agenda en Guadalajara.

- **Concepto: color sobre negro.** Fondo negro mate `#0A0A0A` y texto blanco. El degradado (morado, azul, rosa, naranja) solo aparece en títulos, líneas, bordes y hovers. Las fotos de los tatuajes son las protagonistas.
- **Primero celular.** Casi todas las visitas llegan de Instagram y WhatsApp. Todo lleva a un WhatsApp con el mensaje ya armado.
- **Rápido.** Es HTML estático, sin framework: 18 KB de HTML comprimido, 7 KB de JS y fuentes propias. En un celular simulado (CPU 4× más lenta y 4G lento): LCP ≈ 1.1 s y CLS 0.
- **No se inventó nada.** Lo que no se pudo confirmar dice **Por confirmar** en el sitio y `[POR CONFIRMAR]` en `datos.mjs`. La lista completa está en [POR-CONFIRMAR.md](POR-CONFIRMAR.md).

## Páginas y secciones

`index.html` lleva las 12 secciones en este orden:

1. **Hero** a pantalla completa con una pieza a color de fondo y el botón *Cotizar por WhatsApp*.
2. **Estilos:** Full Color, Neotradicional, New School, Blackwork y Tradicional. Tocar una tarjeta filtra la galería.
3. **Artistas:** foto, estilos, logro, Instagram, WhatsApp y enlace a su portafolio.
4. **Galería** filtrable por estilo y por artista, con visor (flechas, deslizar con el dedo, Esc).
5. **Flash y rifas:** tarjetas con tamaño, precio y botón *Lo quiero*, la próxima rifa, la última rifa y la promo de temporada.
6. **Cotizador:** nombre, idea, zona, tamaño en cm, color o negro, ciudad y foto de referencia. Abre WhatsApp con el mensaje armado y muestra una vista previa en vivo. WhatsApp no deja adjuntar la foto desde una página, así que el mensaje avisa que la mandan en el chat.
7. **Tepic · Guadalajara:** estudio fijo, agenda por temporadas y expos.
8. **Cómo agendar:** cotizas, apartas con anticipo, diseño y cita.
9. **Cuidados** antes y después.
10. **Preguntas frecuentes:** cómo cotizar, anticipo, formas de pago, menores, retoques, diseños originales y Guadalajara.
11. **Ubicación y horarios:** dirección, *Cómo llegar*, mapa que se carga solo al tocarlo (ahorra datos y no rastrea de entrada), horario y redes.
12. **Botón flotante de WhatsApp** en todas las páginas.

Las otras páginas:

- `artistas/oscar-bautista/` es la página del artista: foto, estilos, bio, pro team, botón de cotizar y portafolio de **12 piezas** (van 5 reales y 7 espacios marcados).
- `404.html` es la página de error.

Las ideas de estructura salen de las referencias, no su diseño:

- [Sena Tattoo](https://www.senatattoo.com/): tarjetas de artistas con su Instagram y un solo llamado a agendar.
- [Monolith Studio](https://monolithstudio.com/): llamado a agendar en encabezado, cuerpo y pie, tipografía editorial gigante y página por artista.
- Ink & Dagger: elegir artista y galería por estilo.
- Antidote: página por artista con portafolio y botón de agenda.

## Comandos

```
npm install
npm run construir   # escribe dist/ (para Vercel, Netlify o cualquier hosting estático)
npm run docs        # escribe ../../docs/chromatic-ink/ (vista previa en GitHub Pages, con noindex)
npm run ver         # sirve dist/ en http://127.0.0.1:4321
npm run probar      # pruebas con Playwright (después de construir)
npm run imagenes    # regenera publico/og.jpg y los íconos (solo si cambia la marca)
```

Las pruebas (`herramientas/probar.mjs`) revisan lo siguiente:

- En 6 tamaños, de 320 a 1440 px: que nada se salga de la pantalla, que no haya imágenes rotas ni errores de consola.
- Enlaces internos y anclas, un solo `h1` por página y `alt` en todas las imágenes.
- Filtros, visor, menú y mapa.
- El cotizador: errores, foco y que el mensaje de WhatsApp lleve todos los datos.
- LCP y CLS en celular.

## Cómo se cambia el contenido

Todo vive en **`datos.mjs`**: estudio, horario, redes, estilos, trabajos, artistas, flash, rifas, ciudades, expos, pasos, cuidados y preguntas.

- **Fotos:** se pone el original (PNG o JPG, ideal ≥ 1600 px de ancho) en `fotos/originales/` con un nombre corto, por ejemplo `dragon-espalda.jpg`. Luego se agrega a `TRABAJOS` con su título, artista, estilos, zona y `alt`. `construir.mjs` genera AVIF y WebP en 320, 480, 640 y 856 px, sin agrandar nunca la foto.
- **Foto de un estilo:** se pone el id de la foto en `ESTILOS[].foto`.
- **Artista nuevo:** se agrega a `ARTISTAS` y se crea su página sola en `artistas/<id>/`.
- **Flash:** se llena `nombre`, `tamano`, `precio` y `foto`, y se cambia `pendiente: false`.
- **Rifa:** se llena `RIFAS.proxima` con `{ titulo, detalle }`.
- **Al tener todo confirmado:**
  - `SITIO.mostrarPendientes = false` quita las etiquetas y los espacios grises. Los flash pendientes se ocultan y las preguntas sin respuesta mandan a WhatsApp.
  - `ESTUDIO.horario.confirmado = true` manda el horario a Google en los datos estructurados.
  - `SITIO.url` (el dominio real) con `urlConfirmada = true` activa la indexación, el canonical y el sitemap con el dominio.

## SEO local

- **Título:** *Chromatic Ink · Estudio de tatuajes en Tepic, Nayarit*.
- **Descripción:** menciona *tatuajes a color*, *neotradicional*, *new school*, *blackwork*, *Tepic*, *Guadalajara* y *antes Sepiida Tattoo Studio*, para que quien busque el nombre viejo los encuentre.
- **Encabezados:** el `h1` dice *Chromatic Ink · Estudio de tatuajes en Tepic, Nayarit*. Las secciones usan las frases que la gente busca: *tatuajes a color*, *estudio de tatuajes en Tepic*.
- **Datos estructurados:** `TattooParlor` con dirección, coordenadas, teléfono, `alternateName` (Sepiida) y área de servicio (Tepic y Guadalajara). `Person` y `BreadcrumbList` en la página del artista.
- **Imagen para compartir:** `og.jpg` de 1200×630 para WhatsApp y Facebook, con `sitemap.xml`, `robots.txt` y `manifest.webmanifest`.

## Archivos

```
datos.mjs                  Todo el contenido (con las marcas [POR CONFIRMAR])
construir.mjs              Genera dist/ o docs/chromatic-ink/
src/plantillas.mjs         HTML de inicio, artista y 404
src/estilos.css            Diseño (se incrusta en cada página)
src/app.js                 Menú, filtros, visor, cotizador → WhatsApp, mapa
fotos/originales/          Fotos de los trabajos (de sus redes, baja resolución)
fuentes/                   Archivo (recortada) e Instrument Serif Italic; ver LICENCIAS.md
publico/                   og.jpg e íconos (se generan con npm run imagenes)
herramientas/servir.mjs    Servidor local
herramientas/probar.mjs    Pruebas
POR-CONFIRMAR.md           Lista de datos que faltan, para mandar al estudio
```

## De dónde salió cada dato

Investigado en diciembre de 2026. No se abrieron Instagram, Facebook ni TikTok directamente: se usaron resultados de búsqueda, espejos públicos y las capturas que dio la agencia.

- **Cambio de nombre, dirección, WhatsApp, horario, rifas, promos, guest spots, premio de Bogotá, expos y pro team.** Vienen de los posts de la página de Facebook anterior (Sepiida Tattoo Studio, de junio de 2025 a enero de 2026), leídos en el espejo público [glartent.com](https://www.glartent.com/MX/Tepic/1276014795830241/Sepiida-Tattoo-Studio).
- **Dirección y teléfono:** el directorio [Fresha](https://www.fresha.com/) ("Sepiida Tattoo, Veracruz Sur 270, Centro, 63000 Tepic").
- **Estilos, ciudades y patrocinios:** las bios de @os.chromatic en Instagram y TikTok (capturas en `../os-chromatic/material/`).
- **Letrero del estudio:** "CHROMATIC·INK · CUSTOM TATTOOS · Oscar Bautista · Instagram os.chromatic · WhatsApp 311 237 3449".
- **Tono:** el de sus posts. Cercano y directo ("banda", "aparta tu lugar", "no pierdas la oportunidad"), sin hashtags.
