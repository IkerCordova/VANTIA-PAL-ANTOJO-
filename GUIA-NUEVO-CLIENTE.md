# Cómo hacer la propuesta de un cliente nuevo

La forma más rápida: pedirle a Claude "haz la propuesta de *[negocio]* con la plantilla del repo vantia-propuestas" y darle sus redes, fotos, sucursales, productos y precios. Esta guía explica qué se cambia, por si lo quieres hacer tú o revisar lo que hizo.

## 1. Copiar la carpeta del cliente

Copia `clientes/pal-antojo/` con el nombre del cliente nuevo, por ejemplo `clientes/pizzas-la-lena/`.

## 2. `cliente.json`

```json
{
  "slug": "pizzas-la-lena",
  "titulo": "Vantia × Pizzas a la Leña",
  "descripcion": "Propuesta interactiva de Vantia para Pizzas a la Leña",
  "qr_url": "https://www.instagram.com/<su-cuenta>/",
  "tokens": {
    "NOMBRE": "Pizzas a la Leña",
    "CIUDAD": "Tepic",
    "DOMINIO": "pizzasalalena.mx",
    "IG": "<usuario de instagram>",
    "TIKTOK": "<usuario de tiktok>",
    "TEL": "311 000 00 00"
  }
}
```

Los `tokens` reemplazan esos datos en todas las demos (aparecen como `{{NOMBRE}}`, `{{CIUDAD}}`, etc. en la plantilla).

## 3. `img/`

Pon las fotos del cliente con estos nombres (las demos las buscan así):

| Archivo | Qué es |
|---|---|
| `logo.png` | Logo del cliente, cuadrado |
| `plate.jpg`, `cup.jpg` | Dos fotos de producto sin texto (portada y fondos) |
| `t1.jpg` … `t9.jpg` | Posts o promociones cuadradas |
| `super.jpg` | Promo horizontal para portadas |
| `elote.jpg` | Una promo vertical |
| `tt1.jpg` … `tt3.jpg` | Portadas de sus 3 mejores videos |
| `b-ig.jpg`, `b-tt.jpg`, `b-fb.jpg` | Capturas de sus perfiles de hoy (Instagram, TikTok, Facebook) |

## 4. `datos.js`

Aquí vive todo lo del negocio:

- `SUCS`: sucursales con dirección y horario.
- `MENU`: productos, precios y foto.
- `SERVICES`: los 16 servicios con precio, qué incluye, roadmap, meta e imágenes de referencia. Cambia los precios y textos que no apliquen.
- `PACKS`: paquetes con precio y qué servicios incluyen.
- Al final, los textos de las demos: `CIFRAS` (seguidores reales de hoy), `RECORRIDO`, `ORBITA`, `MARQUESINA`, `BOVEDA`, `COMPROMISOS`, `BOT_ITEMS` (lo que vende el chatbot), `REVIEWS`, `PROF` (antes y después de perfiles), `DIRS` (rutas de identidad), `PROMOS` (flyers), `EVP` (precios por persona de eventos) y `REEL`.

## 5. `cuerpo.html`

Los títulos y textos de cada sección (portada, contenido, plan, paquetes, cierre, vigencia). Cambia el nombre de la persona de contacto y la fecha de vigencia.

## 6. Textos que siguen en la plantilla

Algunos textos de las demos son de comida y snacks (por ejemplo la bio de Instagram, la categoría "Snack" en Maps o las frases del chatbot). Para un negocio de otro giro, búscalos en `plantilla/src/sims1.js`, `sims2.js` y `sims3.js` y ajústalos, o pásalos a `datos.js`.

## 7. Construir y revisar

```
python3 construir.py pizzas-la-lena
```

Abre `docs/pizzas-la-lena/index.html`, prueba cada demo y sube los cambios a GitHub. La portada `docs/index.html` agrega al cliente nuevo sola.
