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

  /* ---------- Carrossel infinito: duplica a lista ---------- */
  const trilho = $(".carrossel__trilho");
  if (trilho) {
    const lista = $("ul", trilho);
    if (lista) {
      // garante largura suficiente para o loop em telas grandes
      const base = lista.innerHTML;
      while (lista.children.length < 10) lista.insertAdjacentHTML("beforeend", base);
      const copia = lista.cloneNode(true);
      copia.setAttribute("aria-hidden", "true");
      $$("img", copia).forEach((img) => img.setAttribute("alt", ""));
      trilho.appendChild(copia);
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

    if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.indexOf("COLE_AQUI") === 0) {
      console.warn("GHAID: defina APPS_SCRIPT_URL no topo de js/main.js");
      falha.classList.add("ver");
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
