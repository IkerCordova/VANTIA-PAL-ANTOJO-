"""Procesa las fotografías elegidas para la carta.

Uso: python3 fotos/procesar.py <carpeta-de-originales> [recortes.json]

- Corrige niveles y color con mano ligera, para que todas parezcan de una misma producción.
- Aplica recortes por platillo cuando la foto original muestra más de lo necesario
  (recortes.json: {"id": [izq, arriba, der, abajo]} en fracciones 0-1).
- Escribe fotos/web/<id>.webp (1600 px), <id>-m.webp (900 px) y <id>-s.webp (420 px),
  con un enfoque ligero después de reducir y calidad alta (sin agrandar nunca la original).
"""
import json, os, sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

origen = sys.argv[1]
recortes = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
destino = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web')
os.makedirs(destino, exist_ok=True)

for nombre in sorted(os.listdir(origen)):
    if not nombre.endswith('.jpg'):
        continue
    id_ = nombre[:-4]
    try:
        im = ImageOps.exif_transpose(Image.open(os.path.join(origen, nombre))).convert('RGB')
    except Exception as e:
        print(f'· {nombre}: no es una imagen válida, se conserva la versión anterior ({e.__class__.__name__})')
        continue
    if id_ in recortes:
        l, t, r, b = recortes[id_]
        w, h = im.size
        im = im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))
    im = ImageOps.autocontrast(im, cutoff=0.4, preserve_tone=True)
    im = ImageEnhance.Contrast(im).enhance(1.04)
    im = ImageEnhance.Color(im).enhance(1.06)
    for sufijo, ancho, calidad in (('', 1600, 86), ('-m', 900, 84), ('-s', 420, 82)):
        copia = im.copy()
        if copia.width > ancho:
            copia = copia.resize((ancho, round(copia.height * ancho / copia.width)), Image.LANCZOS)
            # Recupera la nitidez que se pierde al reducir.
            copia = copia.filter(ImageFilter.UnsharpMask(radius=0.8, percent=55, threshold=2))
        copia.save(os.path.join(destino, f'{id_}{sufijo}.webp'), 'WEBP', quality=calidad, method=6, use_sharp_yuv=True)
    print(id_, im.size)
