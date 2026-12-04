/**
 * GHAID · recebe os leads do formulário do site.
 *
 * Como usar: veja o LEIAME.md (crie a planilha, abra Extensões > Apps Script,
 * cole este arquivo e implante como App da Web).
 */

var CONFIG = {
  EMAIL_DESTINO: 'ghaid.comercial@gmail.com',
  ABA: 'Leads',
  // Deixe vazio se o script foi criado dentro da planilha (Extensões > Apps Script).
  // Se for um script avulso, cole aqui o ID da planilha (o trecho entre /d/ e /edit na URL).
  PLANILHA_ID: ''
};

var CAMPOS = [
  ['nome', 'Nome'],
  ['empresa', 'Empresa'],
  ['cargo', 'Cargo'],
  ['whatsapp', 'WhatsApp'],
  ['email', 'E-mail'],
  ['cidade', 'Cidade/Estado'],
  ['faturamento', 'Faturamento mensal'],
  ['setor', 'Setor'],
  ['mensagem', 'Mensagem'],
  ['aceite', 'Aceite LGPD'],
  ['pagina', 'Página de origem']
];

var OBRIGATORIOS = ['nome', 'empresa', 'whatsapp', 'email', 'cidade', 'faturamento', 'setor'];

function doPost(e) {
  try {
    var dados = lerDados_(e);

    // honeypot: robô preencheu o campo escondido, responde ok e ignora
    if (dados.website) {
      return json_({ ok: true });
    }

    for (var i = 0; i < OBRIGATORIOS.length; i++) {
      if (!String(dados[OBRIGATORIOS[i]] || '').trim()) {
        return json_({ ok: false, erro: 'Campo obrigatório ausente: ' + OBRIGATORIOS[i] });
      }
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      gravar_(dados);
    } finally {
      lock.releaseLock();
    }

    enviarEmail_(dados);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, erro: String(err && err.message ? err.message : err) });
  }
}

// Abrir a URL no navegador mostra se a implantação está no ar.
function doGet() {
  return json_({ ok: true, status: 'GHAID leads online' });
}

function lerDados_(e) {
  var dados = {};
  if (e && e.postData && e.postData.contents) {
    try {
      dados = JSON.parse(e.postData.contents);
    } catch (erro) {
      dados = {};
    }
  }
  if (e && e.parameter) {
    for (var k in e.parameter) {
      if (dados[k] === undefined) dados[k] = e.parameter[k];
    }
  }
  var limpo = {};
  for (var chave in dados) {
    limpo[chave] = String(dados[chave] == null ? '' : dados[chave]).slice(0, 2000).trim();
  }
  return limpo;
}

function planilha_() {
  return CONFIG.PLANILHA_ID
    ? SpreadsheetApp.openById(CONFIG.PLANILHA_ID)
    : SpreadsheetApp.getActiveSpreadsheet();
}

function gravar_(dados) {
  var ss = planilha_();
  var aba = ss.getSheetByName(CONFIG.ABA) || ss.insertSheet(CONFIG.ABA);
  var cabecalho = ['Data/hora'].concat(CAMPOS.map(function (c) { return c[1]; }));

  if (aba.getLastRow() === 0) {
    aba.appendRow(cabecalho);
    aba.getRange(1, 1, 1, cabecalho.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }

  var linha = [new Date()].concat(CAMPOS.map(function (c) { return seguro_(dados[c[0]] || ''); }));
  aba.appendRow(linha);
}

// evita que um texto começando com = + - @ vire fórmula na planilha
function seguro_(v) {
  v = String(v);
  var primeiro = v.charAt(0);
  if (primeiro === '=' || primeiro === '+' || primeiro === '-' || primeiro === '@') {
    return "'" + v;
  }
  return v;
}

function linkWhatsApp_(numero) {
  var d = String(numero || '').replace(/\D/g, '');
  if (d.length === 10 || d.length === 11) d = '55' + d;
  return 'https://wa.me/' + d;
}

function esc_(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function enviarEmail_(dados) {
  var empresa = dados.empresa || 'sem empresa';
  var assunto = 'Novo lead do site: ' + empresa;
  var zap = linkWhatsApp_(dados.whatsapp);
  var quando = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm');

  var linhasHtml = CAMPOS.map(function (c) {
    var valor = dados[c[0]] || '-';
    var celula = esc_(valor).replace(/\n/g, '<br>');
    if (c[0] === 'whatsapp' && dados.whatsapp) {
      celula = '<a href="' + zap + '" style="color:#D6321C;font-weight:600">' + esc_(dados.whatsapp) + '</a>';
    }
    if (c[0] === 'email' && dados.email) {
      celula = '<a href="mailto:' + esc_(dados.email) + '" style="color:#1F1B16">' + esc_(dados.email) + '</a>';
    }
    return '<tr>' +
      '<td style="padding:10px 16px 10px 0;border-bottom:1px solid #E4E1DC;color:#6B655D;font-size:12px;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;vertical-align:top">' + esc_(c[1]) + '</td>' +
      '<td style="padding:10px 0;border-bottom:1px solid #E4E1DC;color:#1F1B16;font-size:15px">' + celula + '</td>' +
      '</tr>';
  }).join('');

  var html =
    '<div style="font-family:Montserrat,Arial,sans-serif;max-width:640px;margin:0 auto;background:#F1EFEB;padding:32px">' +
    '<div style="background:#1F1B16;color:#F1EFEB;padding:24px 28px">' +
    '<div style="font-size:12px;letter-spacing:.2em;color:#D6321C">NOVO LEAD DO SITE</div>' +
    '<div style="font-size:22px;font-weight:700;margin-top:8px">' + esc_(empresa) + '</div>' +
    '<div style="font-size:13px;opacity:.75;margin-top:4px">' + quando + '</div>' +
    '</div>' +
    '<div style="background:#FFFFFF;padding:24px 28px">' +
    '<table style="width:100%;border-collapse:collapse">' + linhasHtml + '</table>' +
    '<p style="margin:28px 0 0"><a href="' + zap + '" style="display:inline-block;background:#D6321C;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:13px;letter-spacing:.14em;padding:14px 22px">CHAMAR NO WHATSAPP</a></p>' +
    '</div></div>';

  var texto = 'Novo lead do site (' + quando + ')\n\n' +
    CAMPOS.map(function (c) { return c[1] + ': ' + (dados[c[0]] || '-'); }).join('\n') +
    '\n\nWhatsApp: ' + zap;

  var opcoes = { htmlBody: html, name: 'Site GHAID' };
  if (dados.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) {
    opcoes.replyTo = dados.email;
  }
  MailApp.sendEmail(CONFIG.EMAIL_DESTINO, assunto, texto, opcoes);
}

/**
 * Rode esta função uma vez pelo editor (botão Executar) para autorizar
 * o acesso à planilha e ao e-mail e conferir se tudo chega certo.
 */
function testarEnvio() {
  var resposta = doPost({
    postData: {
      contents: JSON.stringify({
        nome: 'Teste do site',
        empresa: 'Empresa Teste',
        cargo: 'Sócia',
        whatsapp: '(51) 98137-0293',
        email: 'teste@exemplo.com',
        cidade: 'Capão da Canoa/RS',
        faturamento: 'R$ 40 mil a R$ 100 mil',
        setor: 'Serviços',
        mensagem: 'Lead de teste. Pode apagar esta linha.',
        aceite: 'Sim',
        pagina: 'teste manual',
        website: ''
      })
    }
  });
  Logger.log(resposta.getContent());
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
