// Le titre doré حكايتي de Hkeyti : node docs/hkeyti/titre.cjs <aref-ruqaa-arabic-700-normal.woff2> <sortie.png> [vert]
// (paquet npm @fontsource/aref-ruqaa) ; « vert » = sur fond vert pour la retouche ComfyUI
const { chromium } = require('playwright'), fs = require('fs');
const F = 'data:font/woff2;base64,' + fs.readFileSync(process.argv[2]).toString('base64');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport:{width:1400,height:800}, deviceScaleFactor:1 });
const vert = process.argv[4] === 'vert', ext = Array.from({length:18},(_,i)=>`${i*0.5}px ${i*0.9}px 0 hsl(32,70%,${30-i}%)`).join(',');
await p.setContent(`<style>@font-face{font-family:R;src:url(${F})}
html,body{margin:0;background:${vert ? '#00c000' : 'transparent'}}
.w{position:relative;display:inline-block;padding:40px 70px 70px}
.t{font:700 380px/1.3 R;direction:rtl;white-space:nowrap}
.o{position:absolute;inset:40px 70px 70px;color:#5a3305;-webkit-text-stroke:18px #4a2a04;text-shadow:${ext},0 18px 30px rgba(0,0,0,.5)}
.f{position:relative;background:linear-gradient(175deg,#fff6c8 0%,#ffd75a 28%,#d99a1c 50%,#ffe68a 66%,#b9760f 88%,#ffdf7a 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
</style><div class=w id=w><div class="t o">حكايتي</div><div class="t f">حكايتي</div></div>`);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); const el = await p.$('#w'); await el.screenshot({ path:process.argv[3], omitBackground:!vert }); await b.close(); })();
