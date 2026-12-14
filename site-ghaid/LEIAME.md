# Site GHAID: como colocar no ar

O site está pronto na pasta `dist/` e compactado em `ghaid-site.zip`. Falta só ligar o formulário à planilha e subir no Wix.

## O que tem em cada pasta

- `dist/`: o site que vai para o ar (index.html, privacidade.html, css, js, assets).
- `brand/`: arquivos originais da marca. Não vão para o ar.
- `apps-script/Code.gs`: código que recebe o formulário, grava na planilha e manda o e-mail.
- `ferramentas/preparar.py`: converte as imagens de `brand/` para WebP, confere os tamanhos e gera o zip.
- `ferramentas/gerar-og.js`: gera a imagem de compartilhamento (1200x630).

## 1. Criar a planilha

1. Abra o Google Drive com a conta que vai receber os leads.
2. Novo > Planilhas Google. Dê o nome **GHAID · Leads do site**.
3. Não precisa criar nada dentro: a aba **Leads** e o cabeçalho são criados no primeiro envio.

## 2. Colar o Code.gs

1. Na planilha, vá em **Extensões > Apps Script**.
2. Apague o que estiver no editor e cole todo o conteúdo de `apps-script/Code.gs`.
3. Clique no disquete para salvar.
4. No menu de funções, escolha **testarEnvio** e clique em **Executar**.
5. O Google vai pedir autorização: escolha a conta, clique em **Avançado > Acessar (não seguro)** e **Permitir**. É o seu próprio script pedindo acesso à planilha e ao Gmail.
6. Confira: deve aparecer uma linha de teste na aba Leads e um e-mail "Novo lead do site: Empresa Teste" em ghaid.comercial@gmail.com. Pode apagar a linha de teste.

## 3. Implantar como App da Web

1. No Apps Script, clique em **Implantar > Nova implantação**.
2. Na engrenagem ao lado de "Selecionar tipo", escolha **App da Web**.
3. Preencha:
   - Descrição: `Formulário do site`
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
4. Clique em **Implantar** e copie a **URL do app da Web** (termina em `/exec`).
5. Abra `dist/js/main.js` num editor de texto e troque a primeira linha útil:

   ```
   const APPS_SCRIPT_URL = "COLE_AQUI_A_URL_DO_APPS_SCRIPT";
   ```

   por

   ```
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/SEU_CODIGO/exec";
   ```

6. Salve o arquivo.

Se um dia mudar o Code.gs, use **Implantar > Gerenciar implantações > lápis > Versão: Nova versão**. Assim a URL continua a mesma e não precisa mexer no main.js.

## 4. Gerar o zip

Opção A, com o script (atualiza imagens, confere tamanhos e cria o zip):

```bash
python3 ferramentas/preparar.py
```

Precisa do Python 3 e do Pillow (`pip install pillow`). Rode de dentro da pasta `site-ghaid`.

Opção B, à mão: entre na pasta `dist`, selecione **tudo o que está dentro dela** (não a pasta em si) e compacte. O `index.html` tem que ficar na raiz do zip. Dê o nome `ghaid-site.zip`.

## 5. Subir no Wix Headless

1. Acesse **wix.com/headless/drop**.
2. Arraste o `ghaid-site.zip` (ou a pasta `dist`).
3. Aguarde a publicação e abra o link gerado.
4. Teste: envie o formulário com seus dados e confira a planilha e o e-mail.
5. Para usar o domínio próprio, conecte o domínio no painel do Wix.

## Portfólio e carrossel de logos

O portfólio (seção CASES) e o carrossel de logos são montados a partir de `brand/portfolio/`:

- `brand/portfolio/dados.json`: a lista de marcas, com nome, setor, mockups e logos.
- `brand/portfolio/img/`: os mockups de cada marca.
- `brand/portfolio/logo/`: os logos com fundo transparente.

Rodar `python3 ferramentas/preparar.py` gera as imagens leves em `dist/assets/portfolio/` e `dist/assets/clientes/`, monta a grade, os filtros e as duas faixas do carrossel, e cria o zip. Só para atualizar o portfólio, rode `python3 ferramentas/portfolio.py`.

Ajustes em `brand/portfolio/ajustes.json`:

- `destaques`: marcas que ganham bloco grande na grade. A primeira da lista abre a grade.
- `capa_escolhida`: usar outra imagem como capa da marca (0 é a primeira peça).

Os botões de filtro por setor ficam em `GRUPOS`, no começo do `ferramentas/portfolio.py`.

Esses arquivos (a pasta `brand/portfolio/`, as imagens geradas e o zip) não vão para o GitHub, porque o repositório é público. Eles ficam só no computador e no zip que sobe para o Wix. No GitHub, o `index.html` vai com os blocos do portfólio e do carrossel vazios.

## Trabalhe conosco

- Página própria `dist/trabalhe-conosco.html`, que abre em aba nova pelo menu de cima e pelo rodapé. O botão "Voltar para o site" fecha a aba (ou abre a página inicial, se o navegador não deixar fechar). O código da ficha fica em `dist/js/vagas.js`.
- A ficha usa o mesmo App da Web do formulário de contato (a `APPS_SCRIPT_URL` do topo de `js/main.js`). O `Code.gs` reconhece a candidatura e:
  - grava as respostas na aba **Candidatos** da mesma planilha;
  - salva o currículo (PDF, DOC ou DOCX, até 5 MB) na pasta **GHAID · Currículos** do Google Drive da conta que roda o script;
  - manda um e-mail para `ghaid.curriculos@gmail.com` com os links do portfólio, as respostas e o currículo em anexo. Para trocar o destino, mude `EMAIL_CURRICULOS` no topo do `Code.gs`.
- Depois de colar o `Code.gs` novo: rode **testarCandidatura** uma vez pelo editor e autorize o acesso ao Google Drive (é uma permissão nova). Em seguida, **Implantar > Gerenciar implantações > editar > Nova versão**, para manter a mesma URL.
- Nas prévias (`previa.html` e `previa-vagas.html`, geradas pelo `ferramentas/previa.py`) os formulários só simulam o envio.

## Trocar fotos, logos e fonte

Coloque os arquivos em `brand/` e rode `python3 ferramentas/preparar.py`:

- **Foto da fundadora**: `brand/fundadora.jpg`. O script recorta em 4:5, converte para WebP e mantém abaixo de 400 KB. Fica fora do GitHub (.gitignore); o preparar.py gera a versão do site em dist/assets/img/fundadora.webp (no GitHub fica só o placeholder).
- **Logos de clientes** (só quando não existe `brand/portfolio/`): qualquer PNG, JPG, WebP ou SVG em `brand/clientes/`. O nome do arquivo vira o texto alternativo (ex.: `casa-oro.png` vira "Casa Oro"). Prefira logos com fundo transparente: o site deixa todos em off-white com 60% de opacidade. Com a pasta vazia, entram 6 placeholders "LOGO CLIENTE".
- **Fonte de títulos**: um arquivo `.woff2`, `.woff`, `.ttf` ou `.otf` em `brand/fonts/`. Sem fonte, os títulos ficam em Montserrat 700.
- **Logo**: `brand/logo-ghaid-branco.png` (extraído em alta resolução do manual de marca).

## Domínio e imagem de compartilhamento

As tags Open Graph usam caminho relativo (`assets/img/og-ghaid.jpg`). Depois de definir o domínio, troque nos dois HTML por endereço completo, por exemplo `https://www.ghaid.com.br/assets/img/og-ghaid.jpg`, para o WhatsApp e o Facebook mostrarem a imagem com segurança.

## Google Tag Manager

No `<head>` e logo após o `<body>` dos dois HTML há um comentário marcando onde colar os dois trechos do GTM. Ao ativar, atualize a seção 08 da Política de Privacidade com as ferramentas usadas.
