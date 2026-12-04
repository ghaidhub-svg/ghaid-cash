// Gera dist/assets/img/og-ghaid.jpg (1200x630) a partir do logo em brand/.
// Uso (na pasta site-ghaid): node ferramentas/gerar-og.js   (precisa do Playwright)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const raiz = path.join(__dirname, "..");
const logo = fs.readFileSync(path.join(raiz, "brand", "logo-ghaid-branco.png")).toString("base64");

const html = `<!DOCTYPE html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#1F1B16;font-family:Montserrat,sans-serif;color:#F1EFEB;position:relative;overflow:hidden}
.grade{position:absolute;right:-60px;top:-60px;width:420px;height:420px;display:grid;grid-template-columns:repeat(3,1fr);opacity:.14}
.grade i{background:#D6321C}.grade b{background:transparent}
.logo{position:absolute;left:88px;top:150px;width:560px}
.slogan{position:absolute;left:88px;top:368px;font-weight:700;font-size:58px;line-height:1;letter-spacing:-.01em;text-transform:uppercase}
.linha{position:absolute;left:88px;right:88px;bottom:84px;height:1px;background:rgba(241,239,235,.14)}
.rod{position:absolute;left:88px;bottom:40px;font-weight:500;font-size:18px;letter-spacing:.24em;color:rgba(241,239,235,.75);display:flex;align-items:center;gap:14px}
.rod:before{content:"";width:10px;height:10px;background:#D6321C}
</style></head><body>
<div class="grade"><i></i><i></i><i></i><b></b><i></i><i></i><i></i><b></b><i></i></div>
<img class="logo" src="data:image/png;base64,${logo}">
<p class="slogan">Guiando altas<br>possibilidades.</p>
<div class="linha"></div>
<p class="rod">CAPÃO DA CANOA/RS · LITORAL NORTE GAÚCHO</p>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html, { waitUntil: "networkidle" });
  await p.evaluate(() => document.fonts.ready);
  const destino = path.join(raiz, "dist", "assets", "img", "og-ghaid.jpg");
  await p.screenshot({ path: destino, type: "jpeg", quality: 86 });
  await b.close();
  console.log("og-ghaid.jpg:", (fs.statSync(destino).size / 1024).toFixed(1), "KB");
})();
