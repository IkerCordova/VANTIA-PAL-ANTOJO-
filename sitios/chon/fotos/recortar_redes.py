"""Recorta las fotos de CHON y quita su marca de agua donde cae sobre la foto.
Uso: python3 -I prep_chon.py <carpeta-chon> <salida>
"""
import os, sys
import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)


def leer(n):
    return cv2.imread(os.path.join(src, n + '.jpg'))


def sin_marca(im, caja):
    """Inpaint de los píxeles claros (logo blanco) dentro de `caja` (x0,y0,x1,y1)."""
    x0, y0, x1, y1 = caja
    zona = im[y0:y1, x0:x1]
    hsv = cv2.cvtColor(zona, cv2.COLOR_BGR2HSV)
    blanco = cv2.inRange(hsv, (0, 0, 175), (180, 70, 255))
    mask = np.zeros(im.shape[:2], np.uint8)
    mask[y0:y1, x0:x1] = blanco
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8), iterations=2)
    return cv2.inpaint(im, mask, 9, cv2.INPAINT_TELEA)


def recorte(im, x0, y0, x1, y1):
    return im[y0:y1, x0:x1]


def guardar(nombre, im):
    cv2.imwrite(os.path.join(out, nombre + '.jpg'), im, [cv2.IMWRITE_JPEG_QUALITY, 96])
    print(nombre, im.shape[1], 'x', im.shape[0])


# Portada: la mesa completa con cervezas (logo arriba a la izquierda, sobre el muro)
mesa = sin_marca(leer('mesa-spread'), (20, 30, 245, 222))
guardar('redes', mesa)

# Reservaciones: margarita (logo arriba a la derecha, sobre la pared de madera)
guardar('reservar', sin_marca(leer('margarita'), (800, 30, 985, 185)))

# Platillos
guardar('fajitas-mixtas', recorte(leer('fajitas'), 0, 165, 1023, 1234))
guardar('cucaracha', recorte(leer('camarones-cervezas'), 0, 235, 1023, 1309))
guardar('costillar-bbq', recorte(leer('costillitas'), 235, 425, 1062, 1045))
guardar('alitas', recorte(leer('alitas'), 60, 405, 1050, 905))
guardar('boneless', recorte(leer('boneless'), 40, 585, 1060, 1045))
guardar('tostada-de-nada', recorte(leer('spread-cerca'), 640, 150, 1231, 590))
guardar('cajun', recorte(leer('spread-cerca'), 760, 560, 1231, 1023))
guardar('tacos-gobernador', recorte(mesa, 480, 700, 1130, 990))
guardar('chon-box', recorte(leer('box'), 245, 730, 1015, 1278))

# Charola CHON: su mesa de botanas de camarón (sin la marca de agua de arriba a la izquierda)
guardar('charola-chon', recorte(leer('spread-cerca'), 0, 215, 1231, 1023))
