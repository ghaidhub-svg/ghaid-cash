#!/usr/bin/env python3
"""
Prepara a pasta /dist a partir dos arquivos de marca em /brand e gera o ghaid-site.zip.

Uso (na pasta site-ghaid):
    python3 ferramentas/preparar.py

O que faz:
  - logo-ghaid-branco.png  -> dist/assets/img/logo-ghaid-branco.webp
  - simbolo (desenho dos 7 pixels) -> favicon.ico, favicon.svg, apple-touch-icon.png
  - fundadora.jpg (se existir) -> dist/assets/img/fundadora.webp (max. 400 KB)
    sem a foto, gera um placeholder escuro
  - brand/clientes/* (png, jpg, webp, svg) -> dist/assets/clientes/ e atualiza o carrossel
    pasta vazia: 6 placeholders cinza "LOGO CLIENTE"
  - brand/fonts/* (woff2, woff, ttf, otf) -> dist/assets/fonts/ e @font-face no style.css
  - confere os limites (3 MB por arquivo, 20 MB no total) e cria ghaid-site.zip

Precisa de Python 3 e Pillow (pip install pillow).
"""
import io
import os
import re
import shutil
import sys
import zipfile

from PIL import Image, ImageDraw, ImageFont, ImageOps

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(RAIZ, "brand")
DIST = os.path.join(RAIZ, "dist")
IMG = os.path.join(DIST, "assets", "img")
CLI = os.path.join(DIST, "assets", "clientes")
ICO = os.path.join(DIST, "assets", "icons")
FON = os.path.join(DIST, "assets", "fonts")
ZIP = os.path.join(RAIZ, "ghaid-site.zip")

ESCURO = (31, 27, 22)
OFF = (241, 239, 235)
VERMELHO = (214, 50, 28)
# 7 pixels do simbolo (coluna, linha) numa grade 3x3, conforme o manual de marca
SIMBOLO = [(0, 0), (1, 0), (2, 0), (1, 1), (2, 1), (0, 2), (2, 2)]

KB = 1024
MB = 1024 * KB


def salvar_webp(im, destino, limite, qualidade=86):
    """Salva em WebP baixando a qualidade ate caber no limite."""
    q = qualidade
    while True:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        if buf.tell() <= limite or q <= 40:
            break
        q -= 4
    with open(destino, "wb") as f:
        f.write(buf.getvalue())
    return buf.tell(), q


def fonte(tamanho, negrito=True):
    candidatos = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if negrito else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if negrito else "C:/Windows/Fonts/arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    ]
    for c in candidatos:
        if os.path.exists(c):
            return ImageFont.truetype(c, tamanho)
    return ImageFont.load_default(size=tamanho)


def desenhar_simbolo(draw, x, y, celula, cor):
    for c, r in SIMBOLO:
        draw.rectangle([x + c * celula, y + r * celula, x + (c + 1) * celula - 1, y + (r + 1) * celula - 1], fill=cor)


def logo():
    origem = os.path.join(BRAND, "logo-ghaid-branco.png")
    if not os.path.exists(origem):
        print("  AVISO: brand/logo-ghaid-branco.png nao encontrado")
        return
    im = Image.open(origem).convert("RGBA")
    if im.width > 720:
        im = im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS)
    tam, q = salvar_webp(im, os.path.join(IMG, "logo-ghaid-branco.webp"), 60 * KB, 92)
    print(f"  logo-ghaid-branco.webp  {im.width}x{im.height}  q{q}")


def icones():
    os.makedirs(ICO, exist_ok=True)
    # icone: fundo escuro, simbolo vermelho centralizado
    def icone(lado, margem):
        im = Image.new("RGBA", (lado, lado), ESCURO + (255,))
        d = ImageDraw.Draw(im)
        cel = (lado - 2 * margem) // 3
        off = (lado - cel * 3) // 2
        desenhar_simbolo(d, off, off, cel, VERMELHO + (255,))
        return im

    icone(180, 36).save(os.path.join(ICO, "apple-touch-icon.png"), optimize=True)
    icone(256, 40).save(os.path.join(DIST, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">'
        '<rect width="32" height="32" fill="#1F1B16"/>'
        '<path fill="#D6321C" d="M7 7h18v18h-6v-6h-6v-6H7zM7 19h6v6H7z"/></svg>'
    )
    with open(os.path.join(DIST, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(svg)
    print("  favicon.ico, favicon.svg, apple-touch-icon.png")


def fundadora():
    destino = os.path.join(IMG, "fundadora.webp")
    origem = None
    for nome in ("fundadora.jpg", "fundadora.jpeg", "fundadora.png", "fundadora.webp"):
        p = os.path.join(BRAND, nome)
        if os.path.exists(p):
            origem = p
            break
    if origem:
        im = ImageOps.exif_transpose(Image.open(origem)).convert("RGB")
        # recorte 4:5 centralizado (sem distorcer)
        alvo = 4 / 5
        if im.width / im.height > alvo:
            nl = round(im.height * alvo)
            x = (im.width - nl) // 2
            im = im.crop((x, 0, x + nl, im.height))
        else:
            na = round(im.width / alvo)
            y = max(0, (im.height - na) // 4)
            im = im.crop((0, y, im.width, y + na))
        if im.width > 960:
            im = im.resize((960, 1200), Image.LANCZOS)
        tam, q = salvar_webp(im, destino, 400 * KB, 84)
        print(f"  fundadora.webp  {im.width}x{im.height}  q{q}  (de {os.path.basename(origem)})")
    else:
        im = Image.new("RGB", (960, 1200), (41, 36, 30))
        d = ImageDraw.Draw(im)
        for i in range(0, 960, 80):
            d.line([(i, 0), (i, 1200)], fill=(50, 45, 38))
        for j in range(0, 1200, 80):
            d.line([(0, j), (960, j)], fill=(50, 45, 38))
        desenhar_simbolo(d, 360, 420, 80, VERMELHO)
        f = fonte(34)
        t = "FOTO DA FUNDADORA"
        w = d.textlength(t, font=f)
        d.text(((960 - w) / 2, 720), t, font=f, fill=OFF)
        f2 = fonte(24, False)
        t2 = "coloque brand/fundadora.jpg e rode o preparar.py"
        w2 = d.textlength(t2, font=f2)
        d.text(((960 - w2) / 2, 774), t2, font=f2, fill=(170, 165, 158))
        salvar_webp(im, destino, 120 * KB, 80)
        print("  fundadora.webp  PLACEHOLDER (brand/fundadora.jpg nao encontrado)")


def clientes():
    # com brand/portfolio/ o carrossel e o portfólio vêm do ferramentas/portfolio.py
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import portfolio
    if portfolio.main():
        return
    os.makedirs(CLI, exist_ok=True)
    for f in os.listdir(CLI):
        os.remove(os.path.join(CLI, f))
    pasta = os.path.join(BRAND, "clientes")
    arquivos = sorted(
        f for f in os.listdir(pasta) if f.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".svg"))
    ) if os.path.isdir(pasta) else []
    itens = []
    if arquivos:
        for i, nome in enumerate(arquivos, 1):
            base = os.path.splitext(nome)[0]
            rotulo = re.sub(r"[-_]+", " ", base).strip().title()
            if nome.lower().endswith(".svg"):
                novo = f"cliente-{i:02d}.svg"
                shutil.copy(os.path.join(pasta, nome), os.path.join(CLI, novo))
            else:
                im = Image.open(os.path.join(pasta, nome)).convert("RGBA")
                bb = im.getchannel("A").getbbox()
                if bb:
                    im = im.crop(bb)
                if im.height > 160:
                    im = im.resize((round(im.width * 160 / im.height), 160), Image.LANCZOS)
                novo = f"cliente-{i:02d}.webp"
                salvar_webp(im, os.path.join(CLI, novo), 300 * KB, 88)
            itens.append(f'<li><img src="assets/clientes/{novo}" alt="{rotulo}" loading="lazy" decoding="async"></li>')  # noqa
        print(f"  {len(arquivos)} logos de clientes convertidos")
    else:
        f = fonte(22)
        for i in range(1, 7):
            im = Image.new("RGB", (320, 120), (74, 69, 62))
            d = ImageDraw.Draw(im)
            t = "LOGO CLIENTE"
            w = d.textlength(t, font=f)
            d.text(((320 - w) / 2, 46), t, font=f, fill=(196, 192, 186))
            novo = f"cliente-{i:02d}.webp"
            salvar_webp(im, os.path.join(CLI, novo), 20 * KB, 80)
            itens.append(f'<li class="ph"><img src="assets/clientes/{novo}" alt="Logo de cliente (exemplo)" width="320" height="120" loading="lazy" decoding="async"></li>')
        print("  6 placeholders LOGO CLIENTE (brand/clientes vazia)")

    idx = os.path.join(DIST, "index.html")
    html = open(idx, encoding="utf-8").read()
    bloco = ("<!-- CLIENTES:INICIO -->\n"
             '          <div class="carrossel revela" role="region" aria-label="Logos de clientes" tabindex="0">\n'
             '            <div class="carrossel__trilho"><ul>\n'
             + "\n".join("              " + x for x in itens)
             + "\n            </ul></div>\n          </div>\n          <!-- CLIENTES:FIM -->")
    html = re.sub(r"<!-- CLIENTES:INICIO -->.*?<!-- CLIENTES:FIM -->", lambda m: bloco, html, flags=re.S)
    open(idx, "w", encoding="utf-8").write(html)


def fontes():
    pasta = os.path.join(BRAND, "fonts")
    arquivos = sorted(
        f for f in os.listdir(pasta) if f.lower().endswith((".woff2", ".woff", ".ttf", ".otf"))
    ) if os.path.isdir(pasta) else []
    css_path = os.path.join(DIST, "css", "style.css")
    css = open(css_path, encoding="utf-8").read()
    if os.path.isdir(FON):
        shutil.rmtree(FON)
    if arquivos:
        os.makedirs(FON, exist_ok=True)
        # usa um arquivo por formato, priorizando woff2
        ordem = {".woff2": 0, ".woff": 1, ".ttf": 2, ".otf": 3}
        arquivos.sort(key=lambda f: ordem[os.path.splitext(f)[1].lower()])
        principal = arquivos[0]
        shutil.copy(os.path.join(pasta, principal), os.path.join(FON, principal))
        fmt = {".woff2": "woff2", ".woff": "woff", ".ttf": "truetype", ".otf": "opentype"}[os.path.splitext(principal)[1].lower()]
        regra = (
            "@font-face{font-family:\"GHAID Titulos\";src:url(\"../assets/fonts/%s\") format(\"%s\");"
            "font-weight:700;font-style:normal;font-display:swap}" % (principal, fmt)
        )
        print(f"  fonte de titulos: {principal}")
    else:
        regra = "/* sem fonte de titulos em brand/fonts: titulos em Montserrat 700 */"
        print("  brand/fonts vazia: titulos em Montserrat 700")
    css = re.sub(r"/\* FONTE-TITULOS:INICIO \*/.*?/\* FONTE-TITULOS:FIM \*/",
                 lambda m: "/* FONTE-TITULOS:INICIO */\n" + regra + "\n/* FONTE-TITULOS:FIM */", css, flags=re.S)
    open(css_path, "w", encoding="utf-8").write(css)


def conferir_e_zipar():
    total = 0
    linhas = []
    excesso = []
    for raiz, _, nomes in os.walk(DIST):
        for n in sorted(nomes):
            p = os.path.join(raiz, n)
            t = os.path.getsize(p)
            total += t
            rel = os.path.relpath(p, DIST).replace(os.sep, "/")
            linhas.append((rel, t))
            if t > 3 * MB:
                excesso.append(rel)
            if rel.endswith(".webp") and t > (400 if "fundadora" in rel else 300) * KB:
                excesso.append(rel + " (imagem acima do limite)")
    linhas.sort()
    print("\nArquivos em /dist:")
    for rel, t in linhas:
        print(f"  {t / KB:9.1f} KB  {rel}")
    print(f"  {'-' * 9}\n  {total / KB:9.1f} KB  TOTAL ({total / MB:.2f} MB)")
    if excesso or total > 20 * MB:
        print("\nATENCAO: limites ultrapassados:", excesso or "total acima de 20 MB")
        sys.exit(1)

    if os.path.exists(ZIP):
        os.remove(ZIP)
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for rel, _ in linhas:
            z.write(os.path.join(DIST, rel), rel)
    print(f"\nghaid-site.zip criado: {os.path.getsize(ZIP) / KB:.1f} KB (index.html na raiz do zip)")


def main():
    for p in (IMG, CLI, ICO):
        os.makedirs(p, exist_ok=True)
    print("Imagens:")
    logo()
    icones()
    fundadora()
    clientes()
    fontes()
    conferir_e_zipar()


if __name__ == "__main__":
    main()
