# CHON · Experiencia digital

Sitio de CHON construido a partir de su **Carta 2026** (`material/menu-chon-2026.pdf`). Incluye una portada con escena 3D, la carta interactiva completa, el detalle de cada platillo, sucursales y reservaciones.

- En vivo (GitHub Pages): `https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/chon/`
- Stack: Next.js 15 (exportación estática) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Three.js / React Three Fiber · Lenis · Radix Dialog

## Versión artefacto (diciembre 2026)

`artefacto/` genera una versión ligera de la misma carta, sin frameworks, como un solo HTML más sus fotos. Es la que se comparte como artefacto de Claude y la que se publica en `docs/chon/` (GitHub Pages). La versión Next.js con escena 3D sigue en `src/` y se puede publicar con `npm run publicar`.

- **Entrada:** el logo del camarón en llamas y CHON sobre papel; el papel se levanta como telón y entra la página: baja el menú, la foto de portada se asienta y sube el título. Se salta con un toque. Con "reducir movimiento" solo aparece y se desvanece.
- **Fotos de CHON:** la portada, la banda «Así se sirve en CHON», el CHON Box, reservaciones y 8 platillos (cucaracha, fajitas mixtas, Tostada de Nada, costillar BBQ, alitas, boneless, cajún y tacos Gobernador) usan fotos de sus redes. Los originales están en `fotos/redes/`; `fotos/recortar_redes.py` los recorta y quita la marca de agua, y su salida pasa por `fotos/procesar.py`. En `fotos/creditos.json` se marcan con `"propia": true`. El resto de los platillos sigue con fotos de referencia hasta tener las suyas.
- **Tipografía:** una sola familia, Archivo, en sus tres anchos. Expandida y negra para los títulos y la marca, como los encabezados de la carta impresa; condensada para los nombres de los platillos; normal para el texto.
- **Fotografía real:** cada platillo lleva una foto real de Wikimedia Commons con licencia libre (CC0, dominio público, CC BY o CC BY-SA). Las fotos se eligieron una por una para que correspondan al platillo; los créditos están en el pie de página y en `fotos/creditos.json`. Son fotos de referencia: cuando CHON tenga las suyas, basta reemplazar `fotos/web/<id>.webp` y su entrada en `creditos.json`.

```bash
python3 fotos/procesar.py <carpeta-con-<id>.jpg> [recortes.json]   # ajusta y exporta fotos/web/
node --no-warnings artefacto/construir.mjs --docs                   # escribe artefacto/dist/ y docs/chon/
```

## Qué salió de la carta y qué falta

**Todo lo que se muestra de la carta es real**: 58 platillos y combos en 12 secciones, 15 extras, 11 salsas, gramajes, precios, notas de acompañamiento y los 10 platillos que la carta marca con flama. Se verificó cada precio contra el PDF a alta resolución. Solo se corrigió ortografía (embueltos → envueltos, mozarella → mozzarella, champiñados → champiñones, Fetuccini → Fettuccine…). Los nombres de los platillos se respetaron tal cual (Giny, Milaness, Tostada de Nada).

**Lo que el restaurante todavía no ha proporcionado** aparece marcado como *Por confirmar*:

| Dato | Dónde se edita |
|---|---|
| Logotipo oficial (hoy: logotipo tipográfico provisional + emblema real de la carta) | `RESTAURANTE.logo` |
| Nombre, dirección, ciudad y enlace de Google Maps de cada sucursal | `RESTAURANTE.sucursales` |
| Horarios (con días de la semana, para "Abierto ahora" y las horas de reservación) | `sucursales[].horarios` |
| Teléfono, WhatsApp y correo | `RESTAURANTE.contacto` |
| Instagram, Facebook, TikTok | `RESTAURANTE.redes` |
| ¿Aceptan reservaciones? ¿Toman pedidos por WhatsApp? | `reservaciones.habilitadas`, `pedidosPorWhatsApp` |
| Dominio propio | `RESTAURANTE.url` |
| Fotografías de platillos y sucursales | ver **Fotografía** |

Al llenar un dato, la interfaz lo usa sola. Por ejemplo, con el WhatsApp aparecen "Pedir por WhatsApp" y "Enviar por WhatsApp" en la reservación, y con la dirección aparece "Cómo llegar". Cuando todo esté completo, cambia `mostrarPendientes` a `false` para ocultar cualquier marca restante.

## Estructura

```
src/content/          ← TODO el contenido editable
  menu.ts             Categorías, platillos, precios, salsas, extras
  restaurante.ts      Nombre, contacto, sucursales, horarios, reservaciones
  tipos.ts            Forma de los datos (TypeScript avisa si falta algo)
  fotos.generado.json Lo escribe `npm run fotos`
src/components/
  hero/               Portada y escena 3D procedural (ingredientes.ts, Escena.tsx)
  carta/              Carta interactiva y detalle de platillo
  secciones/          Manifiesto, Con flama, Sucursales, Reservar, Pie
  cromo/              Cabecera, cargador, cursor
  ui/                 Botones, plato tipográfico, revelados
public/marca/         Emblema (línea y silueta), pósters de la escena
material/             Carta original en PDF y emblema extraído de ella
fotos/originales/     Aquí van las fotos sin procesar (no se suben a git)
scripts/              fotos.mjs (optimiza fotos) · publicar.mjs (construye y copia a docs/chon)
```

## Comandos

```bash
npm install
npm run dev        # http://localhost:3000
npm run fotos      # optimiza fotos/originales → public/fotos (AVIF/WebP en 3 tamaños)
npm run publicar   # construye y copia a ../../docs/chon para GitHub Pages
```

Para un dominio propio: `BASE_PATH= SITIO_URL=https://dominio.mx npx next build` y subir `out/` a cualquier hosting estático.

## Dirección creativa

- **Concepto: Mar con fuego.** Sale de la identidad real de CHON, el camarón en llamas de su carta. El mar está en los ingredientes y la luz fría; el fuego, en la paleta y la luz cálida desde abajo, como de brasa.
- **Paleta**, derivada de la carta: rojo `#C42B22` (de su rojo `#C92A2A`), naranja `#E8571F` (del camarón en llamas), ámbar `#E9A23B` (de los combos), papel `#ECE6DB` (del fondo de la carta) y carbón `#0B0A08`.
- **Tipografía**: Instrument Serif (titulares editoriales, cursiva para el énfasis), Inter Tight (texto) y Geist Mono (rótulos, gramajes). Autoalojadas, sin llamadas a Google.
- **Emblema**: el camarón en llamas vectorizado a partir del PDF, en versión a línea (sello, cargador, pie) y silueta (favicon).
- **3D con propósito**: los ingredientes que la carta menciona en ceviches, aguachiles y botanas (limón, chile serrano y rojo, pepino, cebolla morada, sal de grano y camarón) flotan entre brasas. Todo es procedural: no hay modelos que descargar. Hay paralaje con el cursor, la cámara avanza con el scroll y el render se pausa fuera de pantalla. Sin WebGL, o mientras carga, se ve un póster renderizado de la misma escena.
- **La carta, sobre papel**, como la impresa: navegación fija por secciones, búsqueda sin acentos ("camaron" encuentra "camarón") y vista previa que sigue al cursor. El detalle de cada platillo tiene enlace propio para compartir (`#platillo/<id>`) y se navega con las flechas del teclado.
- **Plato tipográfico**: mientras no haya foto, cada platillo se presenta como un plato con sus ingredientes reales grabados en el borde. No simula una fotografía. En cuanto existe la foto, la sustituye en todas partes.

## Fotografía

No se usaron fotos de banco ni generadas, para no mostrar platillos que no son los de CHON. Para que aparezcan las fotos reales:

1. Guardar cada foto como `fotos/originales/<id>.jpg` (ids abajo; sucursales: `sucursal-1.jpg`, …).
2. `npm run fotos`. El script avisa si un nombre no coincide y lista lo que falta.
3. `npm run publicar`.

**Dirección fotográfica (para que todo el menú se vea como una sola producción)**

- Fondo de piedra oscura, pizarra o madera quemada, siempre el mismo. Vajilla mate en tonos neutros.
- Luz lateral cálida y baja (sensación de brasa) más un contraluz suave y frío. Sombras profundas pero con detalle.
- Cenital para ceviches, tostadas, aguachiles, pizzas, charola y combos; a 35–45° para hamburguesas, pastas, cortes y botanas.
- Profundidad de campo media; brillo natural de salsas y limón. Sin filtros saturados ni texto encima.
- Vertical 4:5, mínimo 2000 px de ancho, balance de blancos neutro (≈5200 K). Una toma por platillo.
- Extra: 1 foto por sucursal (fachada o interior, 4:5) y 3 de ambiente (barra, mesa servida, manos sirviendo).

**Lista de tomas por id**

| Sección | Ids |
|---|---|
| **Entradas** | `queso-fundido`, `guacamole`, `jugo-mendigo` |
| **Para empezar** | `chicharron-de-rib-eye` (flama), `camaron-champinon-pulpo-al-ajillo` (flama), `tacos-gobernador`, `empanadas`, `flautas-de-camaron`, `carnes-frias` |
| **Ceviches y tostadas** | `ceviche-chon` (flama), `ceviche-de-pescado-molido`, `ceviche-de-camaron-seco`, `tostada-de-nada` (flama), `tostada-al-gusto` |
| **Aguachiles** | `aguachile` |
| **Botana de camarón** | `acaponeta` (flama), `cucaracha`, `giny` (flama), `al-ajo`, `al-ajillo` (flama), `cajun`, `al-vapor`, `charola-chon` |
| **Especialidades del mar** | `camarones-momia`, `camarones-chon`, `empanizados`, `camarones-y-pulpo-al-ajillo`, `a-la-diabla` |
| **Pizza** | `pizza-al-ajillo` (flama), `pizza-tropical`, `pizza-mexa` (flama), `pizza-toscana`, `pizza-carnivora`, `pizza-boneless` (flama), `pizza-pepperoni`, `pizza-hawaiana`, `pizza-vegetariana` |
| **De carne** | `costillar-bbq`, `gaoneras-de-rib-eye`, `arrachera-chon`, `fajitas-mixtas`, `quesadillas-con-carne`, `pepito-de-asada-o-pollo` |
| **Pasta** | `pasta-alfredo`, `pasta-bolognesa`, `pasta-milaness` |
| **Hamburguesas** | `hamburguesa-de-camaron`, `hamburguesa-especial`, `hamburguesa-de-pollo-empanizado` |
| **Snacks** | `alitas`, `boneless`, `papas`, `dedos-de-queso`, `aros-de-cebolla`, `nachos` |
| **Combos** | `combo-1`, `combo-chon`, `combo-2` |

Prioridad si el presupuesto es corto: los 10 con flama, la Charola CHON, el aguachile y los 3 combos.

## Reservaciones y pedidos

- La reservación **nunca se da por confirmada**: se envía como solicitud y el texto lo dice claramente.
- Canal, en este orden: `reservaciones.endpoint` (POST en JSON, para conectar un sistema propio) → WhatsApp de la sucursal o general → correo.
- Sin ningún canal, el formulario valida y muestra el mensaje exacto que se enviaría, avisando que no se ha reservado nada.
- "Pedir por WhatsApp" solo aparece si existe el número **y** `pedidosPorWhatsApp: true`.

## Calidad

- Carta completa en el HTML (SEO), datos estructurados `Restaurant` + `Menu` con precios en MXN, Open Graph e íconos.
- JS inicial de unos 208 KB comprimidos. Three.js se carga aparte, solo para la portada.
- Pósters AVIF de 15–22 KB y fotos en AVIF/WebP con `srcset` y carga diferida.
- Respeta "reducir movimiento": sin cargador, sin scroll suave, sin cursor propio y escena estática.
- Diálogos accesibles (Radix): foco atrapado, Escape, títulos y descripciones; navegación por teclado y foco visible.
