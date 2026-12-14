/* GHAID · Trabalhe conosco: ficha de candidatura com currículo.
   Envia para o mesmo App da Web do Apps Script do formulário de contato
   (APPS_SCRIPT_URL, definido no topo de js/main.js), com tipo "candidatura". */

(function () {
  "use strict";

  const form = document.getElementById("form-vaga");
  if (!form) return;

  /* a página abre em aba nova: "voltar" fecha a aba e, se o navegador não deixar, abre o site */
  const voltar = (e) => {
    e.preventDefault();
    const destino = e.currentTarget.getAttribute("href");
    window.close();
    setTimeout(() => { location.href = destino; }, 250);
  };
  document.querySelectorAll("[data-voltar]").forEach((a) => a.addEventListener("click", voltar));

  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const LIMITE = 5 * 1024 * 1024;
  const EXTENSOES = ["pdf", "doc", "docx"];

  /* WhatsApp com máscara */
  const zap = $("#v-whatsapp");
  zap.addEventListener("input", () => {
    const d = zap.value.replace(/\D/g, "").slice(0, 11);
    let v = "";
    if (d.length > 0) v = "(" + d.slice(0, 2);
    if (d.length > 2) v += ") " + d.slice(2, d.length <= 10 ? 6 : 7);
    if (d.length > 6) v += "-" + d.slice(d.length <= 10 ? 6 : 7);
    zap.value = v;
  });

  /* links: aceita endereço sem https:// e completa */
  const completarLink = (v) => {
    v = v.trim();
    if (!v) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w-]+(\.[\w-]+)+/.test(v)) return "https://" + v;
    return v;
  };
  const linkOk = (v) => {
    if (!v) return true;
    try { const u = new URL(v); return u.protocol === "https:" || u.protocol === "http:"; } catch (_) { return false; }
  };
  const camposLink = ["portfolio", "behance", "linkedin", "outro_link"].map((n) => form.elements[n]);
  camposLink.forEach((c) => c.addEventListener("blur", () => { c.value = completarLink(c.value); }));

  /* currículo */
  const arquivo = $("#v-curriculo");
  const caixaArquivo = arquivo.closest(".arquivo");
  const nomeArquivo = $("#v-arquivo-nome");
  const textoNome = nomeArquivo.textContent;
  const arquivoOk = () => {
    const f = arquivo.files && arquivo.files[0];
    if (!f) return false;
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    return EXTENSOES.indexOf(ext) !== -1 && f.size > 0 && f.size <= LIMITE;
  };
  const mostrarArquivo = () => {
    const f = arquivo.files && arquivo.files[0];
    caixaArquivo.classList.toggle("escolhido", !!f);
    const tam = f && f.size < 1024 * 1024 ? Math.max(1, Math.round(f.size / 1024)) + " KB" : f ? (f.size / 1024 / 1024).toFixed(1).replace(".", ",") + " MB" : "";
    nomeArquivo.textContent = f ? f.name + " · " + tam : textoNome;
  };
  arquivo.addEventListener("change", () => { mostrarArquivo(); validar("curriculo"); });
  ["dragenter", "dragover"].forEach((t) => caixaArquivo.addEventListener(t, () => caixaArquivo.classList.add("arrastando")));
  ["dragleave", "drop"].forEach((t) => caixaArquivo.addEventListener(t, () => caixaArquivo.classList.remove("arrastando")));

  /* regras */
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const marcados = (nome) => $$('input[name="' + nome + '"]:checked', form).map((c) => c.value);
  const texto = (n) => (form.elements[n].value || "").trim();

  const regras = {
    nome: () => texto("nome").length >= 2,
    email: () => emailOk(texto("email")),
    whatsapp: () => { const n = texto("whatsapp").replace(/\D/g, "").length; return n === 10 || n === 11; },
    cidade: () => texto("cidade").length >= 2,
    area: () => texto("area") !== "",
    nivel: () => texto("nivel") !== "",
    formato: () => marcados("formato").length > 0,
    modelo: () => marcados("modelo").length > 0,
    situacao: () => texto("situacao") !== "",
    inicio: () => texto("inicio") !== "",
    tempo: () => texto("tempo") !== "",
    agencia: () => texto("agencia") !== "",
    links: () => {
      const valores = camposLink.map((c) => completarLink(c.value));
      const algum = valores.some(Boolean) || texto("instagram") !== "";
      return algum && valores.every(linkOk);
    },
    porque: () => texto("porque").length >= 30,
    projeto: () => texto("projeto").length >= 30,
    curriculo: arquivoOk,
    aceite: () => form.elements.aceite.checked,
  };

  // onde marcar o erro e qual campo recebe o foco
  const alvo = (nome) => {
    const grupo = $('[data-grupo="' + nome + '"]', form);
    if (nome === "links") return { caixa: grupo, foco: form.elements.portfolio, campos: camposLink };
    if (nome === "curriculo") return { caixa: grupo, foco: arquivo, campos: [arquivo] };
    if (grupo) { const cs = $$("input", grupo); return { caixa: grupo, foco: cs[0], campos: cs }; }
    const c = form.elements[nome];
    return { caixa: c.closest(".campo") || c.closest(".aceite"), foco: c, campos: [c] };
  };

  const validar = (nome) => {
    const ok = regras[nome]();
    const a = alvo(nome);
    if (a.caixa) a.caixa.classList.toggle("erro", !ok);
    a.campos.forEach((c) => c.setAttribute("aria-invalid", ok ? "false" : "true"));
    return ok;
  };

  // revalida enquanto a pessoa corrige
  Object.keys(regras).forEach((nome) => {
    const a = alvo(nome);
    const ligados = nome === "links" ? camposLink.concat(form.elements.instagram) : a.campos;
    ligados.forEach((c) => {
      const talvez = () => { if (a.caixa && a.caixa.classList.contains("erro")) validar(nome); };
      c.addEventListener("input", talvez);
      c.addEventListener("change", talvez);
      if (c.type !== "checkbox" && c.type !== "file" && nome !== "links") {
        c.addEventListener("blur", () => { if (c.value) validar(nome); });
      }
    });
  });

  const lerArquivo = (f) => new Promise((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] || "");
    r.onerror = () => falha(r.error);
    r.readAsDataURL(f);
  });

  const botao = $("#vaga-enviar");
  const falha = $("#vaga-falha");
  const textoBotao = botao.textContent;
  const carregando = (sim) => {
    botao.disabled = sim;
    botao.classList.toggle("carregando", sim);
    botao.setAttribute("aria-busy", String(sim));
    botao.innerHTML = sim ? '<span class="girando" aria-hidden="true"></span> ENVIANDO' : textoBotao;
  };

  const sucesso = () => {
    const card = $("#vaga-card");
    card.innerHTML =
      '<div class="sucesso" role="status" tabindex="-1">' +
      '<svg class="sucesso__simbolo" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true"><path fill="#D6321C" d="M0 0h3v3H2V2H1V1H0zM0 2h1v1H0z"/></svg>' +
      "<p>Candidatura recebida. Se o seu perfil combinar com uma vaga, a GHAID chama você.</p>" +
      '<a class="btn" href="index.html" data-voltar>VOLTAR PARA O SITE</a>' +
      "</div>";
    const s = $(".sucesso", card);
    $("[data-voltar]", card).addEventListener("click", voltar);
    s.scrollIntoView({ block: "center" });
    s.focus({ preventScroll: true });
    if (window.dataLayer) window.dataLayer.push({ event: "candidatura_enviada" });
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    falha.classList.remove("ver");
    camposLink.forEach((c) => { c.value = completarLink(c.value); });

    let primeiro = null;
    Object.keys(regras).forEach((nome) => {
      if (!validar(nome) && !primeiro) primeiro = alvo(nome).foco;
    });
    if (primeiro) { primeiro.focus(); return; }

    if (form.elements.website.value) { sucesso(); return; }

    const url = typeof APPS_SCRIPT_URL === "string" ? APPS_SCRIPT_URL : "";
    // sem o Apps Script ligado, a ficha vai por e-mail: a pessoa só anexa o currículo
    if (!url || url.indexOf("COLE_AQUI") === 0) {
      const linhas = [
        ["Nome", "nome"], ["E-mail", "email"], ["WhatsApp", "whatsapp"], ["Cidade", "cidade"],
        ["Área principal", "area"], ["Nível", "nivel"], ["Situação", "situacao"], ["Começa", "inicio"],
        ["Pretensão", "pretensao"], ["CNH", "cnh"], ["Experiência", "tempo"], ["Agência", "agencia"],
        ["Formação", "formacao"], ["Portfólio", "portfolio"], ["Behance", "behance"], ["Instagram", "instagram"],
        ["LinkedIn", "linkedin"], ["Outro link", "outro_link"], ["Por que a GHAID", "porque"],
        ["Projeto", "projeto"], ["Marca que admira", "marca_admira"], ["Uso de IA", "uso_ia"], ["Como conheceu", "origem"],
      ].map(([r, n]) => (texto(n) ? r + ": " + texto(n) : "")).filter(Boolean);
      [["Outras áreas", "outras_areas"], ["Formato", "formato"], ["Modelo", "modelo"], ["Segmentos", "segmentos"],
        ["Ferramentas", "ferramentas"], ["Equipamento", "equipamento"]].forEach(([r, n]) => {
        const v = marcados(n).join(", ");
        if (v) linhas.push(r + ": " + v);
      });
      const assunto = "Candidatura: " + texto("nome") + " · " + texto("area");
      const corpo = linhas.join("\n") + "\n\n(Anexe o seu currículo a este e-mail antes de enviar.)";
      const link = "mailto:ghaid.curriculos@gmail.com?subject=" + encodeURIComponent(assunto) + "&body=" + encodeURIComponent(corpo);
      location.href = link;
      const card = $("#vaga-card");
      card.innerHTML =
        '<div class="sucesso" role="status" tabindex="-1">' +
        '<svg class="sucesso__simbolo" viewBox="0 0 3 3" shape-rendering="crispEdges" aria-hidden="true"><path fill="#D6321C" d="M0 0h3v3H2V2H1V1H0zM0 2h1v1H0z"/></svg>' +
        "<p>Falta um passo: abrimos o seu e-mail com a ficha preenchida. Anexe o currículo e envie para ghaid.curriculos@gmail.com.</p>" +
        '<a class="btn" href="' + link.replace(/"/g, "&quot;") + '">ABRIR O E-MAIL DE NOVO</a>' +
        "</div>";
      $(".sucesso", card).focus();
      return;
    }

    carregando(true);
    const ctrl = "AbortController" in window ? new AbortController() : null;
    const limite = setTimeout(() => ctrl && ctrl.abort(), 60000);
    try {
      const f = arquivo.files[0];
      const payload = {
        tipo: "candidatura",
        nome: texto("nome"),
        email: texto("email"),
        whatsapp: texto("whatsapp"),
        cidade: texto("cidade"),
        area: texto("area"),
        nivel: texto("nivel"),
        outras_areas: marcados("outras_areas").join(", "),
        formato: marcados("formato").join(", "),
        modelo: marcados("modelo").join(", "),
        situacao: texto("situacao"),
        inicio: texto("inicio"),
        pretensao: texto("pretensao"),
        cnh: texto("cnh"),
        tempo: texto("tempo"),
        agencia: texto("agencia"),
        formacao: texto("formacao"),
        segmentos: marcados("segmentos").join(", "),
        ferramentas: marcados("ferramentas").join(", "),
        equipamento: marcados("equipamento").join(", "),
        portfolio: texto("portfolio"),
        behance: texto("behance"),
        instagram: texto("instagram"),
        linkedin: texto("linkedin"),
        outro_link: texto("outro_link"),
        porque: texto("porque"),
        projeto: texto("projeto"),
        marca_admira: texto("marca_admira"),
        uso_ia: texto("uso_ia"),
        origem: texto("origem"),
        aceite: "Sim",
        website: "",
        pagina: location.href,
        arquivo_nome: f.name,
        arquivo_tipo: f.type || "",
        arquivo_base64: await lerArquivo(f),
      };
      const resp = await fetch(url, {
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
