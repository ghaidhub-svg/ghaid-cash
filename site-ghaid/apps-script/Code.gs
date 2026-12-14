/**
 * GHAID · recebe os leads do formulário do site e as candidaturas do Trabalhe conosco.
 *
 * Como usar: veja o LEIAME.md (crie a planilha, abra Extensões > Apps Script,
 * cole este arquivo e implante como App da Web).
 */

var CONFIG = {
  EMAIL_DESTINO: 'ghaid.comercial@gmail.com',
  ABA: 'Leads',
  // Trabalhe conosco
  EMAIL_CURRICULOS: 'ghaid.curriculos@gmail.com',
  ABA_CANDIDATOS: 'Candidatos',
  PASTA_CURRICULOS: 'GHAID · Currículos',
  LIMITE_CURRICULO: 5 * 1024 * 1024,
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
    var bruto = lerBruto_(e);
    if (bruto.tipo === 'candidatura') {
      return candidatura_(bruto);
    }
    var dados = limpar_(bruto, 2000);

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

function lerBruto_(e) {
  var dados = {};
  if (e && e.postData && e.postData.contents) {
    try {
      dados = JSON.parse(e.postData.contents) || {};
    } catch (erro) {
      dados = {};
    }
  }
  if (e && e.parameter) {
    for (var k in e.parameter) {
      if (dados[k] === undefined) dados[k] = e.parameter[k];
    }
  }
  return dados;
}

function limpar_(dados, max) {
  var limpo = {};
  for (var chave in dados) {
    if (chave === 'arquivo_base64') continue;
    limpo[chave] = String(dados[chave] == null ? '' : dados[chave]).slice(0, max).trim();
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

/* ---------- Trabalhe conosco ---------- */

var CAMPOS_CANDIDATO = [
  ['nome', 'Nome'],
  ['email', 'E-mail'],
  ['whatsapp', 'WhatsApp'],
  ['cidade', 'Cidade/Estado'],
  ['area', 'Área principal'],
  ['nivel', 'Nível'],
  ['outras_areas', 'Outras áreas'],
  ['formato', 'Formato de contratação'],
  ['modelo', 'Modelo de trabalho'],
  ['situacao', 'Situação atual'],
  ['inicio', 'Disponibilidade para começar'],
  ['pretensao', 'Pretensão de remuneração'],
  ['cnh', 'CNH e deslocamento'],
  ['tempo', 'Tempo de experiência'],
  ['agencia', 'Experiência em agência'],
  ['formacao', 'Formação e cursos'],
  ['segmentos', 'Segmentos que já atendeu'],
  ['ferramentas', 'Ferramentas'],
  ['equipamento', 'Equipamento próprio'],
  ['portfolio', 'Portfólio ou site'],
  ['behance', 'Behance'],
  ['instagram', 'Instagram'],
  ['linkedin', 'LinkedIn'],
  ['outro_link', 'Outro link'],
  ['porque', 'Por que a GHAID'],
  ['projeto', 'Projeto de que se orgulha'],
  ['marca_admira', 'Marca que admira'],
  ['uso_ia', 'Uso de IA no trabalho'],
  ['origem', 'Como conheceu a GHAID'],
  ['curriculo', 'Currículo (Drive)'],
  ['aceite', 'Aceite LGPD'],
  ['pagina', 'Página de origem']
];

var OBRIGATORIOS_CANDIDATO = ['nome', 'email', 'whatsapp', 'cidade', 'area', 'nivel', 'formato', 'modelo',
  'situacao', 'inicio', 'tempo', 'agencia', 'porque', 'projeto', 'aceite'];

var LINKS_CANDIDATO = ['portfolio', 'behance', 'instagram', 'linkedin', 'outro_link'];

var TIPOS_CURRICULO = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

function candidatura_(bruto) {
  var dados = limpar_(bruto, 2000);

  if (dados.website) {
    return json_({ ok: true });
  }
  for (var i = 0; i < OBRIGATORIOS_CANDIDATO.length; i++) {
    if (!String(dados[OBRIGATORIOS_CANDIDATO[i]] || '').trim()) {
      return json_({ ok: false, erro: 'Campo obrigatório ausente: ' + OBRIGATORIOS_CANDIDATO[i] });
    }
  }

  var arquivo = arquivoCurriculo_(bruto, dados);
  if (!arquivo) {
    return json_({ ok: false, erro: 'Currículo ausente, em formato não aceito ou acima de 5 MB.' });
  }

  var salvo = pastaCurriculos_().createFile(arquivo);
  dados.curriculo = salvo.getUrl();

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    gravarCandidato_(dados);
  } finally {
    lock.releaseLock();
  }

  emailCandidato_(dados, arquivo);
  return json_({ ok: true });
}

function arquivoCurriculo_(bruto, dados) {
  var b64 = String(bruto.arquivo_base64 || '');
  var nomeOriginal = String(bruto.arquivo_nome || '');
  var ext = (nomeOriginal.split('.').pop() || '').toLowerCase();
  if (!b64 || !TIPOS_CURRICULO[ext]) return null;
  var bytes;
  try {
    bytes = Utilities.base64Decode(b64);
  } catch (erro) {
    return null;
  }
  if (!bytes.length || bytes.length > CONFIG.LIMITE_CURRICULO) return null;
  var quando = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyy-MM-dd');
  var nome = 'Currículo · ' + String(dados.nome).replace(/[\\/:*?"<>|]/g, '').slice(0, 80) +
    ' · ' + String(dados.area).slice(0, 60) + ' · ' + quando + '.' + ext;
  return Utilities.newBlob(bytes, TIPOS_CURRICULO[ext], nome);
}

function pastaCurriculos_() {
  var pastas = DriveApp.getFoldersByName(CONFIG.PASTA_CURRICULOS);
  return pastas.hasNext() ? pastas.next() : DriveApp.createFolder(CONFIG.PASTA_CURRICULOS);
}

function gravarCandidato_(dados) {
  var ss = planilha_();
  var aba = ss.getSheetByName(CONFIG.ABA_CANDIDATOS) || ss.insertSheet(CONFIG.ABA_CANDIDATOS);
  var cabecalho = ['Data/hora'].concat(CAMPOS_CANDIDATO.map(function (c) { return c[1]; }));
  if (aba.getLastRow() === 0) {
    aba.appendRow(cabecalho);
    aba.getRange(1, 1, 1, cabecalho.length).setFontWeight('bold');
    aba.setFrozenRows(1);
  }
  aba.appendRow([new Date()].concat(CAMPOS_CANDIDATO.map(function (c) { return seguro_(dados[c[0]] || ''); })));
}

// Instagram pode vir como @perfil
function linkInstagram_(v) {
  v = String(v || '').trim();
  if (!v) return '';
  if (/^https?:\/\//i.test(v)) return v;
  return 'https://www.instagram.com/' + v.replace(/^@/, '').replace(/^instagram\.com\//i, '').replace(/^www\.instagram\.com\//i, '');
}

function linkSeguro_(v) {
  v = String(v || '').trim();
  return /^https?:\/\//i.test(v) ? v : '';
}

function emailCandidato_(dados, arquivo) {
  var assunto = 'Candidatura: ' + dados.nome + ' · ' + dados.area + ' · ' + dados.nivel;
  var zap = linkWhatsApp_(dados.whatsapp);
  var quando = Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'dd/MM/yyyy HH:mm');
  var rotulo = 'padding:10px 16px 10px 0;border-bottom:1px solid #E4E1DC;color:#6B655D;font-size:12px;letter-spacing:.08em;text-transform:uppercase;vertical-align:top;width:34%';
  var valorCss = 'padding:10px 0;border-bottom:1px solid #E4E1DC;color:#1F1B16;font-size:15px;line-height:1.5';

  var linksHtml = LINKS_CANDIDATO.map(function (k) {
    var url = k === 'instagram' ? linkInstagram_(dados[k]) : linkSeguro_(dados[k]);
    if (!url) return '';
    var nome = CAMPOS_CANDIDATO.filter(function (c) { return c[0] === k; })[0][1];
    return '<a href="' + esc_(url) + '" style="display:inline-block;margin:0 8px 8px 0;padding:10px 14px;border:1px solid #1F1B16;color:#1F1B16;text-decoration:none;font-size:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase">' + esc_(nome) + ' ↗</a>';
  }).join('');

  var pular = { portfolio: 1, behance: 1, instagram: 1, linkedin: 1, outro_link: 1, curriculo: 1, pagina: 1 };
  var linhas = CAMPOS_CANDIDATO.filter(function (c) { return !pular[c[0]]; }).map(function (c) {
    var celula = esc_(dados[c[0]] || '-').replace(/\n/g, '<br>');
    if (c[0] === 'whatsapp') celula = '<a href="' + zap + '" style="color:#D6321C;font-weight:600">' + esc_(dados.whatsapp) + '</a>';
    if (c[0] === 'email') celula = '<a href="mailto:' + esc_(dados.email) + '" style="color:#1F1B16">' + esc_(dados.email) + '</a>';
    return '<tr><td style="' + rotulo + '">' + esc_(c[1]) + '</td><td style="' + valorCss + '">' + celula + '</td></tr>';
  }).join('');

  var html =
    '<div style="font-family:Montserrat,Arial,sans-serif;max-width:680px;margin:0 auto;background:#F1EFEB;padding:32px">' +
    '<div style="background:#1F1B16;color:#F1EFEB;padding:24px 28px">' +
    '<div style="font-size:12px;letter-spacing:.2em;color:#D6321C">NOVA CANDIDATURA · TRABALHE CONOSCO</div>' +
    '<div style="font-size:22px;font-weight:700;margin-top:8px">' + esc_(dados.nome) + '</div>' +
    '<div style="font-size:14px;margin-top:4px">' + esc_(dados.area) + ' · ' + esc_(dados.nivel) + ' · ' + esc_(dados.cidade) + '</div>' +
    '<div style="font-size:13px;opacity:.75;margin-top:4px">' + quando + '</div>' +
    '</div>' +
    '<div style="background:#FFFFFF;padding:24px 28px">' +
    '<div style="font-size:12px;letter-spacing:.16em;color:#6B655D;margin-bottom:12px">PORTFÓLIO E LINKS</div>' +
    (linksHtml || '<p style="color:#6B655D">Sem links.</p>') +
    '<p style="margin:12px 0 24px;font-size:14px">Currículo em anexo e salvo no Drive: <a href="' + esc_(dados.curriculo) + '" style="color:#D6321C;font-weight:600">abrir no Drive</a></p>' +
    '<table style="width:100%;border-collapse:collapse">' + linhas + '</table>' +
    '<p style="margin:28px 0 0"><a href="' + zap + '" style="display:inline-block;background:#D6321C;color:#FFFFFF;text-decoration:none;font-weight:600;font-size:13px;letter-spacing:.14em;padding:14px 22px">CHAMAR NO WHATSAPP</a></p>' +
    '</div></div>';

  var texto = 'Nova candidatura (' + quando + ')\n\n' +
    CAMPOS_CANDIDATO.map(function (c) { return c[1] + ': ' + (dados[c[0]] || '-'); }).join('\n');

  var opcoes = { htmlBody: html, name: 'Site GHAID · Trabalhe conosco', attachments: [arquivo] };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) opcoes.replyTo = dados.email;
  MailApp.sendEmail(CONFIG.EMAIL_CURRICULOS, assunto, texto, opcoes);
}

/**
 * Rode esta função uma vez pelo editor para autorizar o Drive
 * e conferir se a candidatura chega com o currículo em anexo.
 */
function testarCandidatura() {
  var pdf = Utilities.newBlob('%PDF-1.4\n% teste\n', 'application/pdf', 'teste.pdf');
  var resposta = doPost({
    postData: {
      contents: JSON.stringify({
        tipo: 'candidatura',
        nome: 'Candidata de teste',
        email: 'teste@exemplo.com',
        whatsapp: '(51) 98137-0293',
        cidade: 'Capão da Canoa/RS',
        area: 'Design gráfico e branding',
        nivel: 'Pleno',
        formato: 'CLT, PJ',
        modelo: 'Presencial em Capão da Canoa',
        situacao: 'Disponível, buscando oportunidade',
        inicio: 'Imediata',
        tempo: '3 a 5 anos',
        agencia: 'Sim, mais de 1 ano',
        portfolio: 'https://www.behance.net/',
        instagram: '@ghaid.assessoria',
        porque: 'Teste do formulário Trabalhe conosco. Pode apagar esta linha.',
        projeto: 'Teste do formulário Trabalhe conosco. Pode apagar esta linha.',
        aceite: 'Sim',
        pagina: 'teste manual',
        website: '',
        arquivo_nome: 'teste.pdf',
        arquivo_base64: Utilities.base64Encode(pdf.getBytes())
      })
    }
  });
  Logger.log(resposta.getContent());
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
