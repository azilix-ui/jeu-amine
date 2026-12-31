/* L'appli dans un téléphone simulé (sans Capacitor natif) : node test/test-appli.mjs [dossier de captures]
   Sert www/ à l'adresse https://localhost, comme Android, avec le vrai serveur PHP à côté. */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const M = path.resolve(import.meta.dirname, '..'), W = M + '/www', CAP = process.argv[2], PORT = 8932, API = 'https://serveur.test/api/jasmin_mobile.php';
const D = fs.mkdtempSync(os.tmpdir() + '/jm-'); let rate = 0; const v = (ok, t) => { console.log(ok ? 'ok  ' : 'RATÉ', t); if (!ok) rate++; }, dors = (n) => new Promise((o) => setTimeout(o, n));
const f = spawnSync('node', [M + '/fabrique.mjs', '--essai'], { env:{ ...process.env, API }, encoding:'utf8' }); v(f.status === 0, 'fabrication ' + f.stderr);
const pub = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="396" height="152"><rect width="396" height="152" fill="#d7263d"/><text x="198" y="90" font-size="44" text-anchor="middle" fill="#fff">Café du port</text></svg>').toString('base64');
fs.writeFileSync(D + '/jasmin-mobile.json', JSON.stringify({ versions:{ android:{ numero:'1.1.0', lien:'https://play.google.com/store/apps/details?id=com.missaouifamily.jasmin2', nouveau:'deux mondes de plus' } }, panneaux:{ 6:[{ titre:'Café du port', texte:'', image:pub }] } }));
const php = spawn('php', ['-S', `127.0.0.1:${PORT}`, '-t', path.dirname(M)], { env:{ ...process.env, JASMIN_DONNEES:D }, stdio:'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/mobile/package.json`); break; } catch { await dors(100); } }
const T = { html:'text/html', js:'text/javascript', css:'text/css', webp:'image/webp', png:'image/png', woff2:'font/woff2', mp3:'audio/mpeg', json:'application/json' };
const nav = await chromium.launch({ args:['--no-proxy-server'] });
async function appareil(vue) {
  const ctx = await nav.newContext({ viewport:vue || { width:844, height:390 }, hasTouch:true, isMobile:true, deviceScaleFactor:2 }), p = await ctx.newPage(), err = []; p.setDefaultTimeout(8000); if (process.env.DEBUG) p.on('console', (m) => console.log('  >', m.text())); p.on('pageerror', (e) => err.push(e.message));
  await ctx.route('https://localhost/**', (r) => { const q = decodeURIComponent(new URL(r.request().url()).pathname), x = W + (q === '/' ? '/index.html' : q); if (!fs.existsSync(x)) { err.push('absent : ' + q); return r.fulfill({ status:404 }); } return r.fulfill({ body:fs.readFileSync(x), contentType:T[x.split('.').pop()] }); });
  await ctx.route('https://serveur.test/**', async (r) => { const q = r.request(), u = new URL(q.url()), x = await fetch(`http://127.0.0.1:${PORT}${u.pathname}${u.search}`, { method:q.method(), headers:{ origin:'https://localhost' }, body:q.postData() || undefined }); return r.fulfill({ status:x.status, headers:Object.fromEntries(x.headers), body:Buffer.from(await x.arrayBuffer()) }); });   // vers le PHP local
  await p.goto('https://localhost/'); return { ctx, p, err };
}
const photo = (p, n) => (CAP ? p.screenshot({ path:`${CAP}/${n}.jpg`, type:'jpeg', quality:80 }) : null), clic = (p, s) => p.locator(s).last().click();
try {
  const A = await appareil(), p = A.p;
  v(await p.evaluate(() => document.getElementById('play').getBoundingClientRect().bottom <= innerHeight), 'le bouton Jouer se voit sans faire défiler'); await photo(p, '1-menu'); await clic(p, '#who'); await p.fill('#jNom', 'Yanis'); await clic(p, '[data-niveau=petit]'); await photo(p, '2-joueur'); await clic(p, '[data-ok]');
  await p.waitForFunction(() => player === 'Yanis'); v(await p.evaluate(() => !adulte() && question().q.length > 0), 'questions selon l\'âge');
  await p.waitForFunction(() => !document.getElementById('majBtn').hidden); v(/1\.1\.0/.test(await p.textContent('#majBtn')), 'la mise à jour est proposée');
  // la boutique
  const libres = await p.evaluate(() => [...document.querySelectorAll('#monture [data-mo]:not(.lock)')].map((b) => b.dataset.mo)); v(libres.join() === 'pied,lion,jasmin', 'gratuits : ' + libres);
  await clic(p, '#monture [data-mo=lion]'); await p.waitForFunction(() => save.monture === 'lion'); await clic(p, '#monture [data-mo=jasmin]'); await p.waitForFunction(() => save.monture === 'jasmin'); v(true, 'lion et cheval Jasmin choisis');
  v(await p.evaluate(() => { const s = save.monture; save.monture = 'panthere'; const r = MONTURE.sur(save); save.monture = s; MONTURE.sur(save); return !r; }), 'une monture non achetée ne se monte pas');
  await clic(p, '#monture [data-mo=panthere]'); await photo(p, '3-boutique'); await clic(p, '[data-p=monture_panthere]');
  await p.fill('#pRep', '1'); await clic(p, '[data-ok]'); v(/pas ça/.test(await p.locator('.mobErreur').last().textContent()), 'mauvaise réponse du parent refusée');
  const [a, b] = (await p.locator('label[for=pRep]').textContent()).match(/\d+/g); await p.fill('#pRep', String(a * b)); await photo(p, '4-parent'); await clic(p, '[data-ok]'); await clic(p, '[data-fermer]');   // « rien n'a été payé »
  await dors(200); await clic(p, '[data-fermer]'); await p.waitForFunction(() => save.monture === 'panthere'); v(true, 'panthère achetée (essai) et choisie');
  // les pancartes : deux par monde, au bon endroit
  const places = await p.evaluate(() => WORLDS.map((w, i) => { newLevel(i + 1); return PANNEAUX.places(G0).map((q) => ({ n:i + 1, x:Math.round(q.x / 32), y:q.y / 32, gene:+q.gene.toFixed(1), titre:q.titre, W:G0.lv.W })); }).flat());
  v(places.length === 76 && places.every((q) => q.titre), '38 mondes, 2 pancartes chacun'); const mal = places.filter((q) => q.gene > 5); v(!mal.length, 'pancartes bien dégagées ' + JSON.stringify(mal));
  const longs = await p.evaluate(() => Object.values(PANNEAUX.TEXTES).flat().filter(([, t]) => !PANNEAUX.tient(ctx, t)).map((x) => x[1])); v(!longs.length, 'tous les textes entrent dans leur pancarte ' + longs.join(' | '));
  if (CAP) { for (let n = 1; n <= 38; n++) { await p.evaluate((k) => { startLevel(k); const q = PANNEAUX.places(G0)[k % 2]; state = 'pause'; G0.camX = Math.max(0, q.x - VW * .55); G0.hero.x = q.x - 170; G0.hero.y = q.y; }, n); await dors(120); await p.screenshot({ path:`${CAP}/m${String(n).padStart(2, '0')}.jpg`, type:'jpeg', quality:70, scale:'css' }); } }
  await p.evaluate(() => { startLevel(6); state = 'pause'; const q = PANNEAUX.places(G0)[0]; G0.camX = Math.max(0, q.x - VW / 2); }); await dors(400); v(await p.evaluate(() => PANNEAUX.places(G0)[0].pub === true), 'une publicité remplace le texte'); await photo(p, '5-pub');
  // le compte et les scores
  await p.evaluate(() => { G0 = null; state = 'menu'; show('menu'); save.best[1] = { score:4200, stars:2, time:80 }; save.bourse = 77; persist(); });
  await clic(p, '#compteBtn'); await photo(p, '6-compte'); await clic(p, '[data-r=cree]'); await p.fill('#cPseudo', 'Lynx77'); await p.fill('#cCode', '246810'); await clic(p, '[data-ok]'); await p.getByText('Bienvenue Lynx77').waitFor(); await clic(p, '[data-fermer]');
  await p.evaluate(() => Famille.score('jasmin', 'monde2', 3100, 'Yanis')); await p.evaluate(() => COMPTE.synchro()); await clic(p, '#openRecs'); await p.getByText('tous les joueurs').waitFor(); v(/Lynx77/.test(await p.textContent('#recList')), 'classement en ligne'); await photo(p, '7-records');
  // hors ligne : on joue, le score attend, puis il part
  await A.ctx.setOffline(true); await p.evaluate(() => Famille.score('jasmin', 'monde3', 2500, 'Yanis')); await p.evaluate(() => loadRecs(3)); v(/cet appareil/.test(await p.textContent('#recList')), 'sans réseau : records de l\'appareil');
  await p.evaluate(() => { show('menu'); startLevel(1); }); const x0 = await p.evaluate(() => G0.hero.x); await p.evaluate(() => { __jasmin.keys.r = true; }); await dors(1200); v(await p.evaluate(() => G0.hero.x) > x0 + 60, 'on joue sans réseau'); await photo(p, '8-jeu');
  await p.evaluate(() => { __jasmin.keys.r = false; G0 = null; state = 'menu'; show('menu'); }); await A.ctx.setOffline(false); await p.waitForFunction(async () => (await COMPTE.classement('monde3') || []).length === 1, null, { polling:300 }); v(true, 'le score part au retour du réseau');
  // un autre appareil retrouve la partie, sans les achats
  const B = await appareil({ width:1180, height:820 }); await clic(B.p, '#compteBtn'); await clic(B.p, '[data-r=connecte]'); await B.p.fill('#cPseudo', 'lynx77'); await B.p.fill('#cCode', '246810'); await clic(B.p, '[data-ok]');
  await B.p.waitForFunction(() => save.best[1] && save.best[1].score === 4200, null, { timeout:8000 }); v(await B.p.evaluate(() => save.bourse === 77 && !BOUTIQUE.possede('panthere')), 'autre appareil : partie retrouvée, achats à part'); await photo(B.p, '9-tablette');
  // les deux jouent : rien ne se perd
  await B.p.evaluate(() => { save.bourse += 10; save.best[4] = { score:900, stars:1, time:9 }; persist(); }); await B.p.evaluate(() => COMPTE.synchro()); await p.evaluate(() => { save.bourse += 5; persist(); }); await p.evaluate(() => COMPTE.synchro()); v(await p.evaluate(() => save.bourse === 92 && !!save.best[4]), 'deux appareils réunis : 77 + 10 + 5 dinars');
  await clic(B.p, '#compteBtn'); await clic(B.p, '[data-r=supprime]'); await clic(B.p, '[data-oui]'); await dors(500); v(await B.p.evaluate(async () => (await (await fetch(APPLI.api + '?a=classement&monde=1')).json()).liste.length === 0), 'compte supprimé, scores effacés');
  await p.reload(); await p.waitForFunction(() => player === 'Yanis'); v(await p.evaluate(() => BOUTIQUE.possede('panthere') && save.monture === 'panthere'), 'relancée : joueur, achat et monture gardés');
  v(!A.err.length && !B.err.length, 'aucune erreur ' + [...new Set(A.err.concat(B.err))].join(' | '));
} finally { await nav.close(); php.kill(); fs.rmSync(D, { recursive:true }); }
process.exit(rate ? 1 : 0);
