#!/usr/bin/env python3
"""Convierte un logo blanco sobre fondo negro (JPG/PNG) en un path SVG.

Uso: python3 vectorizar_logo.py logo.jpg salida.svg
Requisito: pip install opencv-python
"""
import sys, cv2

src, out = sys.argv[1], sys.argv[2]
S = 4
im = cv2.imread(src, 0)
big = cv2.resize(im, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC)
_, th = cv2.threshold(big, 128, 255, cv2.THRESH_BINARY)
cs, _ = cv2.findContours(th, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
cs = [c for c in cs if cv2.contourArea(c) > 50]
x0 = min(cv2.boundingRect(c)[0] for c in cs); y0 = min(cv2.boundingRect(c)[1] for c in cs)
x1 = max(cv2.boundingRect(c)[0] + cv2.boundingRect(c)[2] for c in cs); y1 = max(cv2.boundingRect(c)[1] + cv2.boundingRect(c)[3] for c in cs)
paths = []
for c in cs:
    a = cv2.approxPolyDP(c, 1.2, True).reshape(-1, 2)
    paths.append('M' + ' L'.join('%.1f %.1f' % ((p[0] - x0) / S, (p[1] - y0) / S) for p in a) + 'Z')
w, h = (x1 - x0) / S, (y1 - y0) / S
open(out, 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.1f %.1f"><path fill="currentColor" fill-rule="evenodd" d="%s"/></svg>' % (w, h, ' '.join(paths)))
print('Listo:', out)
