#!/usr/bin/env python3
"""Gera previa.html: o index.html com CSS, JS e imagens embutidos, para abrir em qualquer lugar."""
import base64, os, re
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(RAIZ, "dist")
TIPOS = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon"}
def uri(rel):
    p = os.path.join(DIST, rel)
    return "data:%s;base64,%s" % (TIPOS[os.path.splitext(p)[1]], base64.b64encode(open(p, "rb").read()).decode())
html = open(os.path.join(DIST, "index.html"), encoding="utf-8").read()
css = open(os.path.join(DIST, "css", "style.css"), encoding="utf-8").read()
js = open(os.path.join(DIST, "js", "main.js"), encoding="utf-8").read()
html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + css + "\n</style>")
pf = os.path.join(DIST, "assets", "portfolio")
pecas = sorted(f for f in os.listdir(pf) if not f.endswith("-capa.webp")) if os.path.isdir(pf) else []
PREVIA_VAGAS = "https://claude.ai/artifact/RTABqMjSHfP7QWUoxoxGDN"
mapa = ",".join('"assets/portfolio/%s":"%s"' % (f, uri("assets/portfolio/" + f)) for f in pecas)
# na prévia os formulários fingem o envio (nada sai do navegador)
vjs = open(os.path.join(DIST, "js", "vagas.js"), encoding="utf-8").read()
simulado = js.replace('"COLE_AQUI_A_URL_DO_APPS_SCRIPT"', '"https://previa.local/enviar"')
falso = ("<script>(function(){var f=window.fetch;window.fetch=function(u,o){if(String(u).indexOf('https://previa.local/')===0)"
         "{return new Promise(function(r){setTimeout(function(){r(new Response('{\"ok\":true}',{status:200}))},900)})}return f.apply(this,arguments)}})();</script>\n")
html = html.replace('<script src="js/main.js" defer></script>',
                    "<script>window.GHAID_ASSETS={" + mapa + "};</script>\n" + falso + "<script>\n" + simulado + "\n</script>")
html = re.sub(r'<link rel="preload"[^>]*>\n?', "", html)
html = re.sub(r'(src|href)="((?:assets/|favicon)[^"#]+\.(?:webp|png|jpg|svg|ico))"', lambda m: '%s="%s"' % (m.group(1), uri(m.group(2))), html)
html = html.replace('href="privacidade.html"', 'href="#" title="Na prévia este link não abre"')
# na prévia, Trabalhe conosco abre a prévia própria dessa página
html = html.replace('href="trabalhe-conosco.html"', 'href="%s"' % PREVIA_VAGAS)
open(os.path.join(RAIZ, "previa.html"), "w", encoding="utf-8").write(html)
print("previa.html:", round(os.path.getsize(os.path.join(RAIZ, "previa.html")) / 1024, 1), "KB")

# prévia da página Trabalhe conosco
v = open(os.path.join(DIST, "trabalhe-conosco.html"), encoding="utf-8").read()
v = v.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + css + "\n</style>")
v = v.replace('<script src="js/main.js" defer></script>\n  <script src="js/vagas.js" defer></script>', falso + "<script>\n" + simulado + "\n</script>\n<script>\n" + vjs + "\n</script>")
v = re.sub(r'(src|href)="((?:assets/|favicon)[^"#]+\.(?:webp|png|jpg|svg|ico))"', lambda m: '%s="%s"' % (m.group(1), uri(m.group(2))), v)
v = re.sub(r'href="(index\.html[^"]*|privacidade\.html|trabalhe-conosco\.html)"', 'href="#" title="Na prévia este link não abre"', v)
v = v.replace("'<a class=\"btn\" href=\"index.html\" data-voltar>", "'<a class=\"btn\" href=\"#\" data-voltar>")
open(os.path.join(RAIZ, "previa-vagas.html"), "w", encoding="utf-8").write(v)
print("previa-vagas.html:", round(os.path.getsize(os.path.join(RAIZ, "previa-vagas.html")) / 1024, 1), "KB")
