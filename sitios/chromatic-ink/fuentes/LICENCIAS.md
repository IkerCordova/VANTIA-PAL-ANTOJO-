# Fuentes

Las dos fuentes son libres (SIL Open Font License 1.1, https://openfontlicense.org) y se sirven desde el propio sitio, sin Google Fonts.

| Archivo | Fuente | Copyright | Cambios |
|---|---|---|---|
| `archivo.woff2` | Archivo (variable) | Copyright 2020 The Archivo Project Authors (https://github.com/Omnibus-Type/Archivo) | Recortada a latín + español, peso 400–900 y ancho 62–100 % (de 90 KB a 50 KB) |
| `instrument-serif-italic.woff2` | Instrument Serif Italic | Copyright 2022 The Instrument Serif Project Authors (https://github.com/Instrument/instrument-serif) | Subconjunto latino de Google Fonts |

Recorte de Archivo (con `pip install fonttools brotli`):

```
fonttools varLib.instancer archivo-original.woff2 wdth=62:100 wght=400:900 -o archivo-inst.ttf
pyftsubset archivo-inst.ttf --unicodes="U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201D,U+2022,U+2026,U+20AC,U+2192" \
  --layout-features='kern,liga,calt,tnum,lnum' --flavor=woff2 --output-file=archivo.woff2
```
