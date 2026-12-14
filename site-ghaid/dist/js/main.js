/* GHAID · site institucional */

// URL do App da Web do Google Apps Script (veja o LEIAME.md, passo 3)
const APPS_SCRIPT_URL = "COLE_AQUI_A_URL_DO_APPS_SCRIPT";

(function () {
  "use strict";

  const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

  /* ---------- Header: blur ao rolar ---------- */
  const header = $("#header");
  if (header) {
    const aoRolar = () => header.classList.toggle("rolou", window.scrollY > 24);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
  }

  /* ---------- Hero: símbolo em 3D segue o mouse ---------- */
  const pixels = $(".pixels");
  const cena = $(".pixels__cena");
  const hero = $(".hero");
  const mouseFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (pixels && cena && hero && mouseFino && !reduzMovimento) {
    pixels.classList.add("pixels--mouse");
    const repouso = { rx: 12, ry: -18 };
    const alvo = { rx: repouso.rx, ry: repouso.ry, mx: 0, my: 0 };
    const atual = { rx: repouso.rx, ry: repouso.ry, mx: 0, my: 0 };
    let quadro = 0;
    let visivel = true;
    const desenhar = () => {
      let parado = true;
      for (const k of ["rx", "ry", "mx", "my"]) {
        const d = alvo[k] - atual[k];
        if (Math.abs(d) > 0.01) parado = false;
        atual[k] += d * 0.08;
      }
      cena.style.setProperty("--rx", atual.rx.toFixed(2) + "deg");
      cena.style.setProperty("--ry", atual.ry.toFixed(2) + "deg");
      cena.style.setProperty("--mx", atual.mx.toFixed(1) + "px");
      cena.style.setProperty("--my", atual.my.toFixed(1) + "px");
      quadro = parado ? 0 : requestAnimationFrame(desenhar);
    };
    const pedir = () => { if (!quadro && visivel) quadro = requestAnimationFrame(desenhar); };
    hero.addEventListener("pointermove", (e) => {
      const r = pixels.getBoundingClientRect();
      // posição do mouse em relação ao centro do símbolo, limitada a -1..1
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2)));
      alvo.ry = repouso.ry + x * 26;
      alvo.rx = repouso.rx - y * 16;
      alvo.mx = x * 14;
      alvo.my = y * 10;
      pedir();
    });
    hero.addEventListener("pointerleave", () => {
      Object.assign(alvo, { rx: repouso.rx, ry: repouso.ry, mx: 0, my: 0 });
      pedir();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => { visivel = es[0].isIntersecting; if (visivel) pedir(); }).observe(hero);
    }
    desenhar();
  }

  /* ---------- Menu mobile ---------- */
  const botaoMenu = $(".hamburguer");
  const menu = $("#menu-mobile");
  if (botaoMenu && menu) {
    const abrir = (sim) => {
      botaoMenu.setAttribute("aria-expanded", String(sim));
      botaoMenu.setAttribute("aria-label", sim ? "Fechar menu" : "Abrir menu");
      menu.classList.toggle("aberto", sim);
      document.body.classList.toggle("menu-aberto", sim);
      if (sim) {
        const primeiro = $("a", menu);
        if (primeiro) primeiro.focus();
      }
    };
    botaoMenu.addEventListener("click", () => abrir(botaoMenu.getAttribute("aria-expanded") !== "true"));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => abrir(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("aberto")) {
        abrir(false);
        botaoMenu.focus();
      }
      // mantém o foco dentro do menu aberto
      if (e.key === "Tab" && menu.classList.contains("aberto")) {
        const focaveis = [botaoMenu].concat($$("a", menu));
        const i = focaveis.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); focaveis[focaveis.length - 1].focus(); }
        else if (!e.shiftKey && i === focaveis.length - 1) { e.preventDefault(); focaveis[0].focus(); }
      }
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth >= 1024 && menu.classList.contains("aberto")) abrir(false);
    });
  }

  /* ---------- Entrada dos blocos ao rolar ---------- */
  const revelaveis = $$(".revela");
  if (reduzMovimento || !("IntersectionObserver" in window)) {
    revelaveis.forEach((el) => el.classList.add("visivel"));
  } else {
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("visivel");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revelaveis.forEach((el) => io.observe(el));
  }

  /* ---------- Contadores ---------- */
  const fmt = new Intl.NumberFormat("pt-BR");
  const contadores = $$("[data-contar]");
  const animarContador = (el) => {
    const fim = Number(el.getAttribute("data-contar"));
    const dur = 1600;
    let t0 = null;
    const passo = (t) => {
      if (t0 === null) t0 = t;
      const p = Math.min((t - t0) / dur, 1);
      const suave = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(Math.round(fim * suave));
      if (p < 1) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  };
  if (!reduzMovimento && "IntersectionObserver" in window) {
    const ioNum = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => {
        if (en.isIntersecting) {
          animarContador(en.target);
          ioNum.unobserve(en.target);
        }
      });
    }, { threshold: 0.6 });
    contadores.forEach((el) => {
      el.textContent = "0";
      ioNum.observe(el);
    });
  }

  /* ---------- Pilares: card acende o pixel ---------- */
  const legenda = $("#pilar-legenda");
  const legendaPadrao = legenda ? legenda.textContent : "";
  const cards = $$(".card[data-pilar]");
  const acender = (n) => {
    $$(".spx").forEach((p) => p.classList.toggle("aceso", p.getAttribute("data-pilar") === n));
    cards.forEach((c) => c.classList.toggle("ativo", c.getAttribute("data-pilar") === n));
    if (legenda) {
      const card = cards.find((c) => c.getAttribute("data-pilar") === n);
      legenda.textContent = card ? card.querySelector(".card__n").textContent + " · " + card.querySelector("h3").textContent : legendaPadrao;
    }
  };
  cards.forEach((c) => {
    const n = c.getAttribute("data-pilar");
    c.addEventListener("mouseenter", () => acender(n));
    c.addEventListener("focus", () => acender(n));
    c.addEventListener("click", () => acender(n));
    c.addEventListener("mouseleave", () => { if (document.activeElement !== c) acender(null); });
    c.addEventListener("blur", () => acender(null));
  });

  /* ---------- Carrossel infinito: duplica cada faixa ---------- */
  $$(".carrossel__trilho").forEach((trilho) => {
    const lista = $("ul", trilho);
    if (!lista) return;
    // garante largura suficiente para o loop em telas grandes
    const base = lista.innerHTML;
    while (lista.children.length < 10) lista.insertAdjacentHTML("beforeend", base);
    const copia = lista.cloneNode(true);
    copia.setAttribute("aria-hidden", "true");
    $$("img", copia).forEach((img) => img.setAttribute("alt", ""));
    trilho.appendChild(copia);
  });

  /* ---------- Portfólio: filtro, ver mais e janela ---------- */
  const grade = $("#pf-grade");
  const dadosPf = $("#pf-dados");
  if (grade && dadosPf) {
    const marcas = JSON.parse(dadosPf.textContent);
    const itens = $$(".pf-item", grade);
    const botaoMais = $("#pf-mais");
    const status = $("#pf-status");
    const filtros = $$(".pf-filtro");
    const POR_VEZ = 16;
    let filtro = "todos";
    let mostrando = POR_VEZ;

    const entra = !reduzMovimento && "IntersectionObserver" in window
      ? new IntersectionObserver((ents) => {
          ents.forEach((en) => {
            if (!en.isIntersecting) return;
            const el = en.target;
            entra.unobserve(el);
            el.classList.remove("pf-espera");
            el.classList.add("pf-entra");
          });
        }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 })
      : null;

    const filtrados = () => itens.filter((li) => filtro === "todos" || li.getAttribute("data-grupo") === filtro);

    let primeira = true;
    const aplicar = (animar) => {
      const lista = filtrados();
      const visiveis = new Set(primeira ? [] : itens.filter((li) => !li.hidden));
      primeira = false;
      // completa a última linha da grade para não sobrar card sozinho
      const colunas = getComputedStyle(grade).gridTemplateColumns.split(" ").length || 1;
      const celulas = (li) => (li.classList.contains("pf-item--destaque") ? 4 : 1);
      let limite = Math.min(mostrando, lista.length);
      let usadas = lista.slice(0, limite).reduce((t, li) => t + celulas(li), 0);
      while (usadas % colunas && limite < lista.length) { usadas += celulas(lista[limite]); limite++; }
      itens.forEach((li) => { li.hidden = true; });
      lista.forEach((li, i) => {
        const mostra = i < limite;
        const estava = visiveis.has(li);
        li.hidden = !mostra;
        if (mostra && animar && entra && !estava) {
          li.classList.remove("pf-entra");
          li.classList.add("pf-espera");
          li.style.setProperty("--atraso", ((i % 4) * 0.07) + "s");
          entra.observe(li);
        }
      });
      mostrando = limite;
      if (botaoMais) botaoMais.parentElement.hidden = lista.length <= limite;
      if (status) status.textContent = "Mostrando " + limite + " de " + lista.length + " marcas.";
    };

    filtros.forEach((b) => b.addEventListener("click", () => {
      filtros.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      filtro = b.getAttribute("data-filtro");
      mostrando = POR_VEZ;
      aplicar(true);
    }));

    if (botaoMais) botaoMais.addEventListener("click", () => {
      const antes = filtrados().filter((li) => !li.hidden).length;
      mostrando += POR_VEZ;
      aplicar(true);
      const novo = filtrados()[antes];
      if (novo) $(".pf-card", novo).focus({ preventScroll: true });
    });

    aplicar(true);

    /* janela */
    const caixa = $("#pf-caixa");
    if (caixa && typeof caixa.showModal === "function") {
      const img = $("#pf-caixa-img");
      const barras = $("#pf-caixa-barras");
      const elSetor = $("#pf-caixa-setor");
      const elNome = $("#pf-caixa-nome");
      const elConta = $("#pf-caixa-conta");
      const bAnt = $("#pf-caixa-ant");
      const bProx = $("#pf-caixa-prox");
      const bSeg = $("#pf-caixa-seguinte");
      const palco = $("#pf-caixa-palco");
      const dois = (n) => String(n).padStart(2, "0");
      let ordem = [];
      let pos = 0;
      let peca = 0;
      let origem = null;
      let marcaDesenhada = -1;

      // a prévia de arquivo único entrega as imagens por window.GHAID_ASSETS
      const caminho = (arq) => {
        const rel = "assets/portfolio/" + arq;
        return (window.GHAID_ASSETS && window.GHAID_ASSETS[rel]) || rel;
      };
      const src = (k, p) => caminho(marcas[k].i[p][0]);

      const mostrar = () => {
        const k = ordem[pos];
        const m = marcas[k];
        const total = m.i.length;
        if (marcaDesenhada !== k) {
          barras.innerHTML = m.i.map(() => "<i></i>").join("");
          elSetor.textContent = m.s.toUpperCase();
          elNome.textContent = m.n;
          marcaDesenhada = k;
        }
        $$("i", barras).forEach((b, i) => {
          b.className = i < peca ? "feita" : i === peca ? "atual" : "";
        });
        elConta.innerHTML = "<b>" + dois(peca + 1) + "</b> / " + dois(total);
        const [arq, w, h] = m.i[peca];
        const novoSrc = caminho(arq);
        img.classList.add("troca");
        const trocar = () => {
          img.width = w;
          img.height = h;
          img.alt = m.n + ", peça " + (peca + 1) + " de " + total;
          img.src = novoSrc;
        };
        if (reduzMovimento) trocar(); else setTimeout(trocar, 120);
        img.onload = () => img.classList.remove("troca");
        bAnt.disabled = pos === 0 && peca === 0;
        const ultimaPeca = peca === total - 1;
        bProx.setAttribute("aria-label", ultimaPeca && pos < ordem.length - 1 ? "Próxima marca" : "Próxima peça");
        bProx.disabled = ultimaPeca && pos === ordem.length - 1;
        if (pos < ordem.length - 1) {
          bSeg.hidden = false;
          bSeg.innerHTML = "<span>PRÓXIMA MARCA<br><b>" + marcas[ordem[pos + 1]].n.toUpperCase() + "</b></span>";
        } else {
          bSeg.hidden = true;
        }
        // pré-carrega a próxima peça
        const pre = new Image();
        if (peca < total - 1) pre.src = src(k, peca + 1);
        else if (pos < ordem.length - 1) pre.src = src(ordem[pos + 1], 0);
      };

      const avancar = () => {
        const total = marcas[ordem[pos]].i.length;
        if (peca < total - 1) peca++;
        else if (pos < ordem.length - 1) { pos++; peca = 0; }
        else return;
        mostrar();
      };
      const voltar = () => {
        if (peca > 0) peca--;
        else if (pos > 0) { pos--; peca = marcas[ordem[pos]].i.length - 1; }
        else return;
        mostrar();
      };
      const proximaMarca = () => {
        if (pos < ordem.length - 1) { pos++; peca = 0; mostrar(); }
      };

      grade.addEventListener("click", (e) => {
        const card = e.target.closest(".pf-card");
        if (!card) return;
        ordem = filtrados().map((li) => Number($(".pf-card", li).getAttribute("data-marca")));
        pos = Math.max(0, ordem.indexOf(Number(card.getAttribute("data-marca"))));
        peca = 0;
        origem = card;
        marcaDesenhada = -1;
        mostrar();
        caixa.showModal();
        document.body.classList.add("pf-aberta");
        $("#pf-caixa-fechar").focus();
      });

      bProx.addEventListener("click", avancar);
      bAnt.addEventListener("click", voltar);
      bSeg.addEventListener("click", proximaMarca);
      $("#pf-caixa-fechar").addEventListener("click", () => caixa.close());
      caixa.addEventListener("close", () => {
        document.body.classList.remove("pf-aberta");
        img.removeAttribute("src");
        if (origem) origem.focus({ preventScroll: true });
      });
      caixa.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); avancar(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); voltar(); }
      });

      // celular: arrastar troca de peça; toque à esquerda volta, à direita avança (como stories)
      let x0 = null;
      let y0 = null;
      palco.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;
        x0 = e.clientX;
        y0 = e.clientY;
      });
      palco.addEventListener("pointerup", (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        const dy = e.clientY - y0;
        x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) avancar(); else voltar();
        } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && e.pointerType !== "mouse") {
          const r = palco.getBoundingClientRect();
          if (e.clientX - r.left < r.width * 0.3) voltar(); else avancar();
        }
      });
      palco.addEventListener("pointercancel", () => { x0 = null; });
    }
  }

  /* ---------- FAQ: uma aberta por vez ---------- */
  const faqs = $$(".faq__lista details");
  faqs.forEach((d) => {
    d.addEventListener("toggle", () => {
      if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Formulário ---------- */
  const form = $("#form-contato");
  if (!form) return;

  const zap = $("#f-whatsapp");
  const mascara = (v) => {
    const d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length === 0) return "";
    if (d.length <= 2) return "(" + d;
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  };
  zap.addEventListener("input", () => { zap.value = mascara(zap.value); });

  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const regras = {
    nome: (v) => v.trim().length >= 2,
    empresa: (v) => v.trim().length >= 2,
    whatsapp: (v) => { const n = v.replace(/\D/g, "").length; return n === 10 || n === 11; },
    email: (v) => emailOk(v.trim()),
    cidade: (v) => v.trim().length >= 2,
    faturamento: (v) => v !== "",
    setor: (v) => v !== "",
  };

  const marcar = (campo, ok) => {
    const caixa = campo.closest(".campo") || campo.closest(".aceite");
    if (caixa) caixa.classList.toggle("erro", !ok);
    campo.setAttribute("aria-invalid", ok ? "false" : "true");
  };

  const validarCampo = (campo) => {
    if (campo.name === "aceite") { marcar(campo, campo.checked); return campo.checked; }
    const regra = regras[campo.name];
    if (!regra) return true;
    const ok = regra(campo.value);
    marcar(campo, ok);
    return ok;
  };

  $$("input, select", form).forEach((c) => {
    if (c.name === "website") return;
    c.addEventListener("blur", () => { if (c.value || c.getAttribute("aria-invalid")) validarCampo(c); });
    c.addEventListener("change", () => { if (c.getAttribute("aria-invalid")) validarCampo(c); });
    c.addEventListener("input", () => { if (c.getAttribute("aria-invalid") === "true") validarCampo(c); });
  });

  const botao = $("#form-enviar");
  const falha = $("#form-falha");
  const textoBotao = botao.textContent;

  const carregando = (sim) => {
    botao.disabled = sim;
    botao.classList.toggle("carregando", sim);
    botao.setAttribute("aria-busy", String(sim));
    botao.innerHTML = sim ? '<span class="girando" aria-hidden="true"></span> ENVIANDO' : textoBotao;
  };

  const sucesso = () => {
    const card = $("#form-card");
    card.innerHTML =
      '<div class="sucesso" role="status" tabindex="-1">' +
      '<svg class="sucesso__simbolo" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true"><path fill="#D6321C" d="M0 0h3v3H2V2H1V1H0zM0 2h1v1H0z"/></svg>' +
      "<p>Recebemos. Em até 24 horas a GHAID entra em contato pelo seu WhatsApp.</p>" +
      "</div>";
    const s = $(".sucesso", card);
    s.focus();
    if (window.dataLayer) window.dataLayer.push({ event: "lead_enviado" });
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    falha.classList.remove("ver");

    const campos = $$("input, select", form).filter((c) => c.name && c.name !== "website" && c.name !== "cargo");
    let primeiroErro = null;
    campos.forEach((c) => {
      if (!validarCampo(c) && !primeiroErro) primeiroErro = c;
    });
    if (primeiroErro) { primeiroErro.focus(); return; }

    const dados = Object.fromEntries(new FormData(form).entries());
    // honeypot preenchido: finge sucesso e não envia
    if (dados.website) { sucesso(); return; }

    const payload = {
      nome: dados.nome.trim(),
      empresa: dados.empresa.trim(),
      cargo: (dados.cargo || "").trim(),
      whatsapp: dados.whatsapp.trim(),
      email: dados.email.trim(),
      cidade: dados.cidade.trim(),
      faturamento: dados.faturamento,
      setor: dados.setor,
      mensagem: (dados.mensagem || "").trim(),
      aceite: "Sim",
      website: "",
      pagina: location.href,
    };

    // sem o Apps Script ligado, o contato segue pelo WhatsApp com os dados já escritos
    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.indexOf("COLE_AQUI") === 0) {
      const texto = [
        "Olá, vim pelo site da GHAID.",
        "Nome: " + payload.nome,
        "Empresa: " + payload.empresa + (payload.cargo ? " (" + payload.cargo + ")" : ""),
        "Cidade: " + payload.cidade,
        "Faturamento mensal: " + payload.faturamento,
        "Setor: " + payload.setor,
        "E-mail: " + payload.email,
        payload.mensagem ? "Mensagem: " + payload.mensagem : "",
      ].filter(Boolean).join("\n");
      window.open("https://wa.me/5551981370293?text=" + encodeURIComponent(texto), "_blank", "noopener");
      const card = $("#form-card");
      card.innerHTML =
        '<div class="sucesso" role="status" tabindex="-1">' +
        '<svg class="sucesso__simbolo" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true"><path fill="#D6321C" d="M0 0h3v3H2V2H1V1H0zM0 2h1v1H0z"/></svg>' +
        "<p>Abrimos o WhatsApp da GHAID com os seus dados. É só tocar em enviar.</p>" +
        '<a class="btn" href="https://wa.me/5551981370293?text=' + encodeURIComponent(texto) + '" target="_blank" rel="noopener">ABRIR O WHATSAPP</a>' +
        "</div>";
      $(".sucesso", card).focus();
      if (window.dataLayer) window.dataLayer.push({ event: "lead_whatsapp" });
      return;
    }

    carregando(true);
    const ctrl = "AbortController" in window ? new AbortController() : null;
    const limite = setTimeout(() => ctrl && ctrl.abort(), 20000);
    try {
      const resp = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        redirect: "follow",
        signal: ctrl ? ctrl.signal : undefined,
      });
      let ok = resp.ok;
      try {
        const json = await resp.json();
        ok = ok && json && json.ok === true;
      } catch (_) { /* resposta sem JSON: usa o status */ }
      if (!ok) throw new Error("falha no envio");
      sucesso();
    } catch (err) {
      carregando(false);
      falha.classList.add("ver");
    } finally {
      clearTimeout(limite);
    }
  });
})();
