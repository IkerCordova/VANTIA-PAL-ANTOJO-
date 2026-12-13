# Catálogo de servicios y precios VANTIA

Catálogo navegable de VANTIA con los servicios de MesaQR (menús digitales QR) y el resto de la agencia: identidad visual, diseño promocional, fotografía, contenido para redes, sitios web y automatización. Tiene entrada en 3D con el logo de VANTIA, tres niveles (Starter, Professional y Business), paquetes, planes mensuales, extras, condiciones y un cotizador que suma la cotización y la manda por WhatsApp.

- En vivo: **https://ikercordova.github.io/VANTIA-PAL-ANTOJO-/catalogo/**
- Archivos publicados: `docs/catalogo/index.html` (un solo HTML, sin dependencias aparte de la fuente Archivo de Google Fonts) y `docs/catalogo/miniatura.jpg` (la imagen que se ve al compartir el link).
- Precios en pesos mexicanos.

## Cómo se actualiza

El archivo maestro **no está en este repositorio**, porque incluye una guía interna de precios (horas estimadas, costos, márgenes y precios anteriores) y este repositorio es público. Vive fuera, en la carpeta `vantia-mesaqr/`:

| Archivo | Qué es |
|---|---|
| `vantia-mesaqr/index.html` | Versión completa con la guía interna (`#interno`). Aquí se editan precios y textos. |
| `vantia-mesaqr/cliente.py` | Genera la versión para clientes: quita la guía interna y los datos de horas, costos y precios anteriores. |
| `vantia-mesaqr/miniatura.html` | Diseño de la imagen para compartir (1200 × 630). |

Para publicar un cambio:

```bash
cd vantia-mesaqr
python3 cliente.py --repo ../vantia-propuestas   # escribe docs/catalogo/ en este repo
cd ../vantia-propuestas
git add docs/catalogo && git commit -m "Catálogo: <qué cambió>" && git push
```

GitHub Pages actualiza el link en uno o dos minutos. No edites `docs/catalogo/index.html` a mano: se sobrescribe cada vez que se corre `cliente.py`.
