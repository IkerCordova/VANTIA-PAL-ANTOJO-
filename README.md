# Propuestas Vantia

Plantilla de propuestas interactivas de **Vantia** (webs, IA y redes para negocios locales de Tepic) y la primera propuesta hecha con ella: **Pal Antojo**.

- Propuesta en vivo: `https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/pal-antojo/` (se activa con GitHub Pages, ver abajo)
- Portada con todas las propuestas: `https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/`

## Catálogo de servicios VANTIA

- **Catálogo de servicios y precios** (`sitios/catalogo/`): servicios de MesaQR y de la agencia en tres niveles, con paquetes, planes mensuales, extras y cotizador por WhatsApp. En línea en **https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/catalogo/** (sale de `docs/catalogo/`). Ver [sitios/catalogo/README.md](sitios/catalogo/README.md).

## Solicitud de propuestas web

- **Formulario de propuestas y panel** (`sitios/propuesta/`): formulario por etapas para prospectos de VANTIA, con preguntas según el giro, y panel privado para dar seguimiento. Usa Next.js y Supabase, así que no se publica con GitHub Pages. Ver [sitios/propuesta/README.md](sitios/propuesta/README.md).

## Sitios de clientes

- **Chromatic Ink** (`sitios/chromatic-ink/`): estudio de tatuajes en Tepic (antes Sepiida Tattoo Studio). Sitio estático "color sobre negro", primero celular, con estilos, artista con portafolio, galería filtrable, flash y rifas, cotizador que arma el mensaje de WhatsApp, Tepic y Guadalajara, cuidados y preguntas frecuentes. Lo no confirmado está marcado y listado en [POR-CONFIRMAR.md](sitios/chromatic-ink/POR-CONFIRMAR.md). En línea en **https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chromatic-ink/** (sale de `docs/chromatic-ink/`, generado con `npm run docs` dentro de la carpeta). Ver [sitios/chromatic-ink/README.md](sitios/chromatic-ink/README.md).
- **CHON** (`sitios/chon/`): sitio de CHON con su carta completa, fotos de sus redes y datos de contacto. En línea en **https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chon/** (sale de `docs/chon/`, generado con `node --no-warnings sitios/chon/artefacto/construir.mjs --docs`). Ver [sitios/chon/README.md](sitios/chon/README.md).

## Qué tiene la propuesta

- Portada con el ecosistema del cliente al centro (órbita animada).
- **Lo principal:** Menú QR, Tarjetas NFC y Web profesional, cada uno con vista previa animada.
- **16 servicios con demo interactiva.** Cada uno abre su ventana con la demo, imágenes de referencia, qué incluye, roadmap por semanas, meta, precio y botón para agregarlo al plan.
  - Web navegable con 3 niveles, carrito y pedido por WhatsApp.
  - Chatbot de WhatsApp que contesta, toma pedidos y cotiza eventos.
  - QR que escanea, con panel del dueño para cambiar precios en vivo.
  - Tarjetas NFC con el mismo diseño de la web de tarjetas Vantia.
  - Google Maps, reseñas con IA, perfil de redes (antes/después), identidad de marca, flyers, cotizador de eventos, tarjeta de lealtad, panel de ventas, sistema de cobro, anuncios y SEO, mantenimiento y contenido bloqueado.
- **Contenido exclusivo bloqueado:** se abre con el primer servicio.
- **Armador de plan:** total, roadmap y metas en vivo; sugiere el paquete que más conviene y manda el plan por WhatsApp.
- Paquetes, cierre y compromisos de acompañamiento.

## Estructura

```
construir.py              Une la plantilla con los datos del cliente y escribe docs/
plantilla/src/            Motor común a todas las propuestas
  style.css, sims.css     Diseño (negro y blanco, tipografías Archivo y Geist)
  marca.js                Logo de Vantia vectorizado y WhatsApp de ventas
  base.js                 Íconos, logo, QR y formato de precios
  sims1.js … sims3.js     Las 16 demos interactivas
  comps.js                Imágenes de referencia generadas a partir de las demos
  app.js                  Página, plan, paquetes, ventana de servicio y galería
clientes/pal-antojo/      Todo lo que es de este cliente
  cliente.json            Nombre, ciudad, dominio, redes, teléfono, URL del QR
  datos.js                Sucursales, menú, servicios, precios, roadmaps, paquetes y textos de las demos
  cuerpo.html             Textos de cada sección de la página
  img/                    Fotos del cliente
marca/                    Logo de Vantia en SVG y el original
sitios/chon/              Sitio de CHON (Next.js); `npm run publicar` escribe docs/chon/
sitios/chromatic-ink/     Sitio de Chromatic Ink (estático); `npm run docs` escribe docs/chromatic-ink/
sitios/propuesta/         Formulario de propuestas y panel de VANTIA (Next.js y Supabase); se publica en Vercel, no en docs/
sitios/catalogo/          Notas del catálogo de servicios VANTIA (lo publicado está en docs/catalogo/)
docs/                     Lo que se publica (se genera con construir.py y los scripts de sitios/, no se edita a mano)
```

## Construir

```
pip install segno
python3 construir.py              # todos los clientes
python3 construir.py pal-antojo   # solo uno
```

Abre `docs/pal-antojo/index.html` en el navegador para revisarla.

## Publicar con GitHub Pages

1. En GitHub: **Settings → Pages**.
2. En *Build and deployment* elige **Deploy from a branch**, rama **main**, carpeta **/docs**, y guarda.
3. En uno o dos minutos queda en `https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/`.

Cada vez que se suba un cambio a `main`, la página se actualiza sola.

## Hacer una propuesta nueva

Ver [GUIA-NUEVO-CLIENTE.md](GUIA-NUEVO-CLIENTE.md).

## Notas

- Las demos usan datos de ejemplo marcados como tal (ventas del panel, precios por persona de eventos, reseñas de ejemplo).
- Las metas de seguidores y reseñas son metas de trabajo, no garantías.
- Precios en pesos mexicanos.
