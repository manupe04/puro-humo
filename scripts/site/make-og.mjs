// Renders the site-wide Open Graph image (public/og.png) used by static builds.
import { createRequire } from "node:module";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const font = (f) => "file://" + path.join(process.cwd(), "node_modules/@fontsource", f);
const html = `<!doctype html><html><head><style>
@font-face{font-family:BC;src:url(${font("barlow-condensed/files/barlow-condensed-latin-700-normal.woff")})}
@font-face{font-family:B;src:url(${font("barlow/files/barlow-latin-400-normal.woff")})}
body{margin:0;width:1200px;height:630px;background:#13110e;color:#f3eee4;display:flex;flex-direction:column;justify-content:center;padding:0 96px;box-sizing:border-box;font-family:B}
h1{font-family:BC;font-size:168px;line-height:.9;margin:0;text-transform:uppercase}h1 i{color:#ff6a2b;font-style:normal}
p{font-size:34px;color:#a89f8f;margin:28px 0 0}small{position:absolute;bottom:40px;font-size:18px;color:#a89f8f}
.pitch{position:absolute;right:-60px;top:70px;width:360px;height:490px;border:3px solid rgba(243,238,228,.35);border-radius:14px;background:repeating-linear-gradient(#1d5c37 0 61px,#19512f 61px 122px);opacity:.85}
</style></head><body><div class="pitch"></div><h1>Puro <i>humo</i></h1><p>Armá el plantel que soñás para tu club y compartilo.</p><small>Sitio no oficial. Sin relación con la LPF, la AFA ni los clubes.</small></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(html, { waitUntil: "load" });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "public/og.png" });
  await b.close();
})();
