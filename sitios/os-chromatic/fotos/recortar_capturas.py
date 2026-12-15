#!/usr/bin/env python3
"""Recorta de las capturas de perfil (material/) las fotos provisionales del sitio.

Son miniaturas de Instagram y TikTok (unos 430 px de ancho): sirven para la vista
previa, pero deben reemplazarse por los originales en alta resolución. Para eso basta
guardar el original como fotos/originales/<id>.jpg y correr `npm run fotos`.

    python3 fotos/recortar_capturas.py
"""
import os
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IG = Image.open(os.path.join(RAIZ, 'material/captura-instagram.png'))
TT = Image.open(os.path.join(RAIZ, 'material/captura-tiktok.png'))
S = 1290 / 923  # las capturas miden 1290 px; las coordenadas se tomaron a 923 px


def mosaico(img, x0, y0):
    """Esquina superior izquierda de una celda de la cuadrícula, en pixeles reales."""
    return img, round(x0 * S), round(y0 * S)


# id: (captura, celda, recorte dentro de la celda (izq, arriba, der, abajo)) — evita íconos y textos
RECORTES = {
    'criatura-y-hongos': (*mosaico(IG, 0, 1217), (0, 92, 428, 570)),
    'calavera-y-flores': (*mosaico(IG, 308, 1217), (0, 86, 428, 570)),
    'pecho-ornamental': (*mosaico(IG, 617, 1217), (0, 108, 428, 505)),
    'cristo-en-oracion': (*mosaico(IG, 0, 1627), (0, 82, 428, 455)),
    'craneo-de-serpiente': (*mosaico(IG, 308, 1627), (88, 72, 428, 521)),
    'bruno': (*mosaico(TT, 0, 1443), (0, 0, 428, 462)),
    'oscar-bautista': (*mosaico(TT, 308, 1035), (0, 160, 428, 495)),
    'estudio-letrero': (*mosaico(TT, 617, 1035), (0, 74, 428, 494)),
}

destino = os.path.join(RAIZ, 'fotos/originales')
os.makedirs(destino, exist_ok=True)
for id_, (img, cx, cy, (a, b, c, d)) in RECORTES.items():
    ruta = os.path.join(destino, f'{id_}.png')
    img.crop((cx + a, cy + b, cx + c, cy + d)).save(ruta)
    print('·', os.path.relpath(ruta, RAIZ))
