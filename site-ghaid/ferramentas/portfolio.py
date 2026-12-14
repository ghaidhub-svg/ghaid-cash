#!/usr/bin/env python3
"""
Monta o portfólio e o carrossel de logos a partir de brand/portfolio/.

Entrada (fica fora do repositório público):
  brand/portfolio/dados.json   lista de marcas: nome, setor, imgs, logo_files
  brand/portfolio/img/*.webp   mockups (um por peça)
  brand/portfolio/logo/*.png   logos com fundo transparente

Saída:
  dist/assets/portfolio/       capas da grade e peças da janela (WebP leves)
  dist/assets/clientes/        logos do carrossel (WebP)
  dist/index.html              blocos entre PORTFOLIO:INICIO/FIM e CLIENTES:INICIO/FIM

Uso: python3 ferramentas/portfolio.py   (rode de dentro da pasta site-ghaid)
"""
import html
import io
import json
import math
import os
import re
import sys

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTE = os.path.join(RAIZ, "brand", "portfolio")
DIST = os.path.join(RAIZ, "dist")
SAI_PF = os.path.join(DIST, "assets", "portfolio")
SAI_CLI = os.path.join(DIST, "assets", "clientes")
KB = 1024

# limites de peso (o site inteiro precisa ficar abaixo de 20 MB)
PECA_LARGURA, PECA_LIMITE = 1200, 38 * KB
CAPA = (640, 480, 30 * KB)
CAPA_DESTAQUE = (1040, 780, 62 * KB)
LOGO_ALTURA, LOGO_LIMITE = 112, 12 * KB

# grupos do filtro: setores com poucas marcas entram em "Outros setores"
GRUPOS = [
    ("imobiliario", "IMOBILIÁRIO E CONSTRUÇÃO", ["Imobiliário e Construção", "Imobiliário"]),
    ("servicos", "SERVIÇOS", ["Serviços"]),
    ("saude", "SAÚDE E BEM-ESTAR", ["Saúde e Bem-estar"]),
    ("gastronomia", "GASTRONOMIA", ["Gastronomia"]),
]
OUTROS = ("outros", "OUTROS SETORES")

# Ajustes por marca, em brand/portfolio/ajustes.json (fora do repositório):
#   "destaques": slugs das marcas com bloco grande na grade
#   "capa_escolhida": {"slug": índice da peça usada como capa, começando em 0}
#   "fora_do_portfolio": slugs que saem da grade (o logo continua no carrossel)
#   "topo": slugs que abrem a grade, nessa ordem, no tamanho normal
_aj = os.path.join(FONTE, "ajustes.json")
AJUSTES = json.load(open(_aj, encoding="utf-8")) if os.path.exists(_aj) else {}
DESTAQUES = AJUSTES.get("destaques", [])
CAPA_ESCOLHIDA = AJUSTES.get("capa_escolhida", {})
FORA = set(AJUSTES.get("fora_do_portfolio", []))
TOPO = AJUSTES.get("topo", [])


def grupo_de(setor):
    for chave, _, setores in GRUPOS:
        if setor in setores:
            return chave
    return OUTROS[0]


def atual(origem, destino):
    return os.path.exists(destino) and os.path.getmtime(destino) >= os.path.getmtime(origem)


def webp(im, destino, limite, q=82):
    while True:
        b = io.BytesIO()
        im.save(b, "WEBP", quality=q, method=6)
        if b.tell() <= limite or q <= 40:
            break
        q -= 4
    with open(destino, "wb") as f:
        f.write(b.getvalue())
    return b.tell()


def abrir_peca(origem):
    """Abre a peça sem o fio claro que a conversão do PDF deixa nas bordas."""
    im = Image.open(origem).convert("RGB")
    return im.crop((3, 3, im.width - 3, im.height - 3))


def capa(origem, destino, w, h, limite):
    im = abrir_peca(origem)
    escala = max(w / im.width, h / im.height)
    im = im.resize((math.ceil(im.width * escala), math.ceil(im.height * escala)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return webp(im.crop((x, y, x + w, y + h)), destino, limite)


def ordenar(marcas):
    """Espalha os setores pela grade para não juntar muitas marcas iguais em sequência."""
    por_grupo = {}
    for m in marcas:
        por_grupo.setdefault(m["grupo"], []).append(m)
    chaves = []
    for itens in por_grupo.values():
        n = len(itens)
        for i, m in enumerate(itens):
            chaves.append(((i + 0.5) / n, -n, m["slug"], m))
    seq = [c[3] for c in sorted(chaves, key=lambda c: c[:3])]
    # as marcas do "topo" abrem a grade, na ordem do ajustes.json
    topo = [m for d in TOPO for m in seq if m["slug"] == d]
    return topo + [m for m in seq if m not in topo]


def logos_da_marca(m, gerados):
    saida = []
    for arq in m["logo_files"]:
        lg = Image.open(os.path.join(FONTE, "logo", arq)).convert("RGBA")
        bb = lg.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
        if bb:
            lg = lg.crop(bb)
        if lg.height > LOGO_ALTURA:
            lg = lg.resize((round(lg.width * LOGO_ALTURA / lg.height), LOGO_ALTURA), Image.LANCZOS)
        if lg.width > 420:
            lg = lg.resize((420, round(lg.height * 420 / lg.width)), Image.LANCZOS)
        nome_logo = os.path.splitext(arq)[0] + ".webp"
        gerados.add(os.path.join(SAI_CLI, nome_logo))
        webp(lg, os.path.join(SAI_CLI, nome_logo), LOGO_LIMITE, 90)
        # altura na tela equilibrada pela área: logos largos ficam mais baixos
        razao = lg.width / lg.height
        altura = max(30, min(64, round(math.sqrt(48 * 150 / razao))))
        saida.append((nome_logo, m["nome"], lg.width, lg.height, altura))
    return saida


def main():
    dados_path = os.path.join(FONTE, "dados.json")
    if not os.path.exists(dados_path):
        print("brand/portfolio/dados.json não encontrado: portfólio não gerado.")
        return False

    marcas = json.load(open(dados_path, encoding="utf-8"))
    for m in marcas:
        m["grupo"] = grupo_de(m["setor"])
    marcas = ordenar(marcas)

    for pasta in (SAI_PF, SAI_CLI):
        os.makedirs(pasta, exist_ok=True)
    gerados = set()

    total = 0
    itens_html, dados_js, logos = [], [], []
    for m in marcas:
        slug = m["slug"]
        destaque = slug in DESTAQUES
        k = len(dados_js)
        pecas = []
        if slug in FORA:
            m["imgs"] = []
        for j, (arq, _, _, _) in enumerate(m["imgs"], 1):
            origem = os.path.join(FONTE, "img", arq)
            nome = f"{slug}-{j}.webp"
            destino = os.path.join(SAI_PF, nome)
            gerados.add(destino)
            if atual(origem, destino):
                im = Image.open(destino)
                total += os.path.getsize(destino)
            else:
                im = abrir_peca(origem)
                if im.width > PECA_LARGURA:
                    im = im.resize((PECA_LARGURA, round(im.height * PECA_LARGURA / im.width)), Image.LANCZOS)
                total += webp(im, destino, PECA_LIMITE)
            pecas.append([nome, im.width, im.height])

        if slug in FORA:
            logos.extend(logos_da_marca(m, gerados))
            continue

        w, h, lim = CAPA_DESTAQUE if destaque else CAPA
        nome_capa = f"{slug}-capa.webp"
        gerados.add(os.path.join(SAI_PF, nome_capa))
        total += capa(os.path.join(FONTE, "img", m["imgs"][CAPA_ESCOLHIDA.get(slug, 0)][0]), os.path.join(SAI_PF, nome_capa), w, h, lim)

        nome = html.escape(m["nome"])
        setor = html.escape(m["setor"].upper())
        qtd = len(pecas)
        rotulo = f"{qtd} PEÇA" if qtd == 1 else f"{qtd} PEÇAS"
        classe = "pf-item pf-item--destaque" if destaque else "pf-item"
        itens_html.append(
            f'<li class="{classe}" data-grupo="{m["grupo"]}">'
            f'<button type="button" class="pf-card" data-marca="{k}" aria-label="Ver o portfólio de {nome}, {qtd} {"peça" if qtd == 1 else "peças"}">'
            f'<img src="assets/portfolio/{nome_capa}" alt="" width="{w}" height="{h}" loading="lazy" decoding="async">'
            f'<span class="pf-card__info"><span class="pf-card__setor">{setor}</span>'
            f'<span class="pf-card__nome">{nome}</span><span class="pf-card__qtd">{rotulo}</span></span>'
            f"</button></li>"
        )
        dados_js.append({"n": m["nome"], "s": m["setor"], "i": pecas})

        logos.extend(logos_da_marca(m, gerados))

    # apaga o que sobrou de rodadas antigas
    for pasta in (SAI_PF, SAI_CLI):
        for f in os.listdir(pasta):
            if os.path.join(pasta, f) not in gerados:
                os.remove(os.path.join(pasta, f))

    na_grade = [m for m in marcas if m["slug"] not in FORA]
    n_marcas, n_pecas = len(na_grade), sum(len(d["i"]) for d in dados_js)
    contagem = {}
    for m in na_grade:
        contagem[m["grupo"]] = contagem.get(m["grupo"], 0) + 1
    filtros = [f'<button type="button" class="pf-filtro" data-filtro="todos" aria-pressed="true">TODOS <span>{n_marcas}</span></button>']
    for chave, rot, _ in GRUPOS + [(OUTROS[0], OUTROS[1], [])]:
        if contagem.get(chave):
            filtros.append(f'<button type="button" class="pf-filtro" data-filtro="{chave}" aria-pressed="false">{rot} <span>{contagem[chave]}</span></button>')

    ind = "        "
    bloco = "\n".join([
        "<!-- PORTFOLIO:INICIO -->",
        f'{ind}<div class="pf-cabeca">',
        f'{ind}  <div class="cabeca">',
        f'{ind}    <p class="rotulo revela">PORTFÓLIO</p>',
        f'{ind}    <h2 id="portfolio-titulo" class="titulo revela">MARCAS QUE A GHAID GUIOU.</h2>',
        f"{ind}  </div>",
        f'{ind}  <p class="pf-conta revela"><span><strong>{n_marcas}</strong> MARCAS</span><span><strong>{n_pecas}</strong> PEÇAS</span></p>',
        f"{ind}</div>",
        f'{ind}<div class="pf-filtros revela" role="group" aria-label="Filtrar por setor">',
        *[f"{ind}  {f}" for f in filtros],
        f"{ind}</div>",
        f'{ind}<ul class="pf-grade" id="pf-grade">',
        *[f"{ind}  {x}" for x in itens_html],
        f"{ind}</ul>",
        f'{ind}<p class="pf-status sr" id="pf-status" aria-live="polite"></p>',
        f'{ind}<div class="pf-mais"><button type="button" class="btn btn--contorno" id="pf-mais">VER MAIS MARCAS</button></div>',
        f'{ind}<script type="application/json" id="pf-dados">{json.dumps(dados_js, ensure_ascii=False, separators=(",", ":"))}</script>',
        f"{ind}<!-- PORTFOLIO:FIM -->",
    ])

    # carrossel: duas faixas em sentidos opostos, logos alternados entre elas
    faixas = [logos[0::2], logos[1::2]]
    partes = ["<!-- CLIENTES:INICIO -->"]
    for i, faixa in enumerate(faixas):
        classe = "carrossel revela" + (" carrossel--reverso" if i else "")
        dur = max(40, round(len(faixa) * 3.2))
        partes.append(
            f'{ind}  <div class="{classe}" role="region" aria-label="Logos de clientes, faixa {i + 1} de 2" tabindex="0" style="--dur:{dur}s">'
        )
        partes.append(f'{ind}    <div class="carrossel__trilho"><ul>')
        for arq, rot, w, h, alt_px in faixa:
            partes.append(
                f'{ind}      <li><img src="assets/clientes/{arq}" alt="{html.escape(rot)}" width="{w}" height="{h}" style="height:{alt_px}px" loading="lazy" decoding="async"></li>'
            )
        partes.append(f"{ind}    </ul></div>")
        partes.append(f"{ind}  </div>")
    partes.append(f"{ind}  <!-- CLIENTES:FIM -->")
    bloco_cli = "\n".join(partes)

    idx = os.path.join(DIST, "index.html")
    doc = open(idx, encoding="utf-8").read()
    doc, n1 = re.subn(r"<!-- PORTFOLIO:INICIO -->.*?<!-- PORTFOLIO:FIM -->", lambda _: bloco, doc, flags=re.S)
    doc, n2 = re.subn(r"<!-- CLIENTES:INICIO -->.*?<!-- CLIENTES:FIM -->", lambda _: bloco_cli, doc, flags=re.S)
    if n1 != 1 or n2 != 1:
        sys.exit("Marcadores PORTFOLIO ou CLIENTES não encontrados no index.html")
    open(idx, "w", encoding="utf-8").write(doc)

    print(f"  portfólio: {n_marcas} marcas, {n_pecas} peças, {len(logos)} logos, {total / KB / KB:.1f} MB em imagens")
    return True


if __name__ == "__main__":
    main()
