#!/usr/bin/env python3
"""Construye las propuestas de Vantia.

Uso:
    python3 construir.py              # construye todos los clientes
    python3 construir.py pal-antojo   # construye solo uno

Toma la plantilla (plantilla/src) y los datos de cada cliente (clientes/<slug>)
y escribe una página lista para publicar en docs/<slug>/index.html.
GitHub Pages sirve la carpeta docs/.

Requisito para el código QR:  pip install segno
"""
import json, os, shutil, sys, html

RAIZ = os.path.dirname(os.path.abspath(__file__))
PLANTILLA = os.path.join(RAIZ, 'plantilla', 'src')
CLIENTES = os.path.join(RAIZ, 'clientes')
SALIDA = os.path.join(RAIZ, 'docs')

ORDEN_CSS = ['style.css', 'sims.css']
ANTES_DATOS = ['marca.js', 'base.js']
DESPUES_DATOS = ['sims1.js', 'sims2.js', 'sims3.js', 'comps.js', 'app.js']

FUENTES = (
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap">\n'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300..800&family=Geist+Mono:wght@400..600&display=swap">\n'
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400..800&display=swap">\n'
)
RESET = ':root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}body{margin:0}'


def leer(*p):
    with open(os.path.join(*p), encoding='utf-8') as f:
        return f.read()


def qr_js(url):
    try:
        import segno
    except ImportError:
        sys.exit('Falta la librería del QR. Instálala con:  pip install segno')
    m = segno.make(url, error='m', boost_error=False).matrix
    n = len(m)
    d = ''.join('M%d %dh1v1h-1z' % (x, y) for y in range(n) for x in range(n) if m[y][x])
    return 'const QRN=%d;const QRD=%s;\n' % (n, json.dumps(d))


def construir(slug):
    carpeta = os.path.join(CLIENTES, slug)
    cfg = json.loads(leer(carpeta, 'cliente.json'))
    tokens = cfg.get('tokens', {})

    def poner(texto):
        for k, v in tokens.items():
            texto = texto.replace('{{%s}}' % k, v)
        return texto

    css = '\n'.join(leer(PLANTILLA, f) for f in ORDEN_CSS)
    js = '\n'.join(
        [leer(PLANTILLA, f) for f in ANTES_DATOS]
        + [qr_js(cfg['qr_url']), leer(carpeta, 'datos.js')]
        + [leer(PLANTILLA, f) for f in DESPUES_DATOS]
    )
    cuerpo = leer(carpeta, 'cuerpo.html')
    titulo = html.escape(cfg.get('titulo', slug))
    desc = html.escape(cfg.get('descripcion', ''))

    pagina = (
        '<!doctype html>\n<html lang="es-MX">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<title>%s</title>\n<meta name="description" content="%s">\n'
        '<meta name="claude:viewport-fit-sides" content="cover">\n%s'
        '<style>%s\n%s\n</style>\n</head>\n<body>\n%s\n<script>\n%s\n</script>\n</body>\n</html>\n'
    ) % (titulo, desc, FUENTES, RESET, poner(css), poner(cuerpo), poner(js))

    destino = os.path.join(SALIDA, slug)
    os.makedirs(destino, exist_ok=True)
    with open(os.path.join(destino, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(pagina)
    img_origen = os.path.join(carpeta, 'img')
    img_destino = os.path.join(destino, 'img')
    if os.path.isdir(img_destino):
        shutil.rmtree(img_destino)
    shutil.copytree(img_origen, img_destino)
    print('Listo: docs/%s/index.html (%d KB)' % (slug, len(pagina) // 1024))
    return cfg


def portada(lista):
    marca = leer(PLANTILLA, 'marca.js')
    import re
    vpath = re.search(r'const VPATH="([^"]+)"', marca).group(1)
    vw = re.search(r'const VW=([\d.]+)', marca).group(1)
    vh = re.search(r'VH=([\d.]+)', marca).group(1)
    items = ''.join(
        '<a class="it" href="%s/"><b>%s</b><span>%s</span><em>Abrir propuesta →</em></a>'
        % (c['slug'], html.escape(c.get('titulo', c['slug'])), html.escape(c.get('descripcion', '')))
        for c in lista
    )
    pagina = (
        '<!doctype html>\n<html lang="es-MX">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Propuestas Vantia</title>\n%s'
        '<style>:root{color-scheme:dark}body{margin:0;background:#050505;color:#f7f7f5;font-family:Geist,Inter,system-ui,sans-serif}'
        '.w{max-width:960px;margin:0 auto;padding:72px max(16px,env(safe-area-inset-left,0px)) 72px max(16px,env(safe-area-inset-right,0px))}'
        'h1{font-family:Archivo,Arial,sans-serif;font-stretch:120%%;font-weight:800;letter-spacing:-.035em;font-size:clamp(40px,7vw,72px);line-height:1;margin:28px 0 12px}'
        'p{color:#a9a9a6;font-size:18px;margin:0 0 40px}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}'
        '.it{display:flex;flex-direction:column;gap:8px;padding:22px;border:1px solid rgba(255,255,255,.12);border-radius:20px;background:#0b0b0b;color:inherit;text-decoration:none;transition:border-color .3s,transform .3s}'
        '.it:hover{border-color:#fff;transform:translateY(-3px)}.it b{font-size:20px}.it span{color:#a9a9a6;font-size:14.5px}.it em{font-style:normal;font-weight:700;font-size:14px;margin-top:6px}'
        'footer{color:#7c7c79;font-size:13px;margin-top:56px}</style>\n</head>\n<body>\n<div class="w">'
        '<svg viewBox="0 0 %s %s" height="40" fill="#f7f7f5" role="img" aria-label="Vantia"><path d="%s"/></svg>'
        '<h1>Propuestas Vantia</h1><p>Webs, IA y redes para negocios locales.</p><div class="g">%s</div>'
        '<footer>VANTIA · WhatsApp 311 139 0156 · vantiamex@gmail.com · Tepic, Nayarit</footer></div>\n</body>\n</html>\n'
    ) % (FUENTES, vw, vh, vpath, items)
    with open(os.path.join(SALIDA, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(pagina)
    open(os.path.join(SALIDA, '.nojekyll'), 'w').close()


if __name__ == '__main__':
    pedidos = sys.argv[1:] or sorted(d for d in os.listdir(CLIENTES) if os.path.isfile(os.path.join(CLIENTES, d, 'cliente.json')))
    for s in pedidos:
        construir(s)
    todos = [json.loads(leer(CLIENTES, d, 'cliente.json')) for d in sorted(os.listdir(CLIENTES)) if os.path.isfile(os.path.join(CLIENTES, d, 'cliente.json'))]
    portada(todos)
    print('Portada: docs/index.html')
