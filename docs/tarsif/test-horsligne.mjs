/* Tarsif sans réseau : node docs/tarsif/test-horsligne.mjs [dossier de captures] [un seul écran, ou « appli »]
   Un petit serveur fait comme la porte du site (session + explorateur.js), on ouvre le jeu une fois, on COUPE le serveur, puis on rouvre, on joue, on demande l'aide. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const R = path.resolve(import.meta.dirname, '../..'), SEUL = process.argv[3], PORT = 8791 + (SEUL ? SEUL.length + (SEUL.charCodeAt(0) & 7) * 20 : 0), U = `http://127.0.0.1:${PORT}`, CAP = process.argv[2];
const T = { html:'text/html; charset=utf-8', js:'text/javascript', css:'text/css', webp:'image/webp', png:'image/png', woff2:'font/woff2', webmanifest:'application/manifest+json' };
let joueur = 'Salma'; const envois = [];
const serveur = () => { const s = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/')) p += 'index.html';
  if(p.startsWith('/api/') || p.startsWith('/reseau/')){ let b = ''; q.on('data', x => b += x).on('end', () => { envois.push(q.url + ' ' + b); a.writeHead(200, { 'content-type':'application/json' }); a.end('{}'); }); return; }
  const f = path.join(R, p); if(!f.startsWith(R) || !fs.existsSync(f)){ a.writeHead(404); return a.end(); }
  let c = fs.readFileSync(f); const x = p.split('.').pop();
  if(x === 'html' && p !== '/tarsif/index.html') c = c.toString().replace('<head>', `<head><script>window.FAMILLE_QUI=${JSON.stringify({ actif:true, nom:joueur, role:'enfant', v:1 })}</script><script src="/explorateur.js"></script>`);
  a.writeHead(200, { 'content-type':T[x] || 'application/octet-stream', 'cache-control':'no-cache' }); a.end(c); });
  return new Promise(ok => s.listen(PORT, '127.0.0.1', () => ok(s))); };
const coupe = s => new Promise(ok => { s.close(ok); s.closeAllConnections(); });
let rate = 0; const verif = (ok, t) => { console.log(ok ? 'ok  ' : 'RATÉ', t); if(!ok) rate++; };

// tous les fichiers du jeu sont dans la liste
const { liste } = await import('../../jeux/tarsif/horsligne.js');
const gardes = new Set(liste('file://' + R + '/jeux/tarsif/jeu.js').map(u => decodeURIComponent(new URL(u).pathname)));
const tous = d => fs.readdirSync(d, { withFileTypes:true }).flatMap(e => e.isDirectory() ? tous(path.join(d, e.name)) : [path.join(d, e.name)]);
const oublies = tous(R + '/jeux/tarsif').filter(f => !/LICENSE/.test(f) && !gardes.has(f)), absents = [...gardes].filter(f => !fs.existsSync(f));
verif(!oublies.length && !absents.length, 'liste hors ligne complète ' + [...oublies, ...absents].join(' '));

verif(spawnSync('python3', [R + '/docs/tarsif/page-appli.py', '--verifie']).status === 0, 'tarsif/index.html est à jour (docs/tarsif/page-appli.py)');

const nav = await chromium.launch(); let s = await serveur();
for(const [nom, w, h] of [['telephone', 390, 844], ['telephone-paysage', 844, 390], ['petit-paysage', 667, 375], ['petit', 320, 568], ['tablette', 820, 1180], ['tablette-paysage', 1180, 820]].filter(e => !SEUL || e[0] === SEUL)){
  const ctx = await nav.newContext({ viewport:{ width:w, height:h }, hasTouch:true, deviceScaleFactor:1 }), page = await ctx.newPage(), err = [];
  page.on('pageerror', e => err.push(e.message)); page.on('console', m => { if(/⚠️/.test(m.text())) err.push(m.text()); });
  await page.goto(U + '/jeux/tarsif.html'); await page.evaluate(() => { localStorage.setItem('tarsif:Salma', JSON.stringify({ niv:{ 'nabeul-0':{ e:3, g:4 } }, monde:'nabeul', t:5 })); return navigator.serviceWorker.register('/sw.js').then(() => 0); });
  await page.reload(); await page.waitForFunction(() => /hors connexion/.test(document.getElementById('offline').textContent), null, { timeout:20000 });
  await coupe(s); await ctx.setOffline(true);
  await page.close(); const p2 = await ctx.newPage(), echecs = []; p2.on('pageerror', e => err.push(e.message));
  p2.on('requestfailed', r => { if(!/\/api\/|\/reseau\/|version\.js|\.mp3/.test(r.url())) echecs.push(r.url()); });
  await p2.goto(U + '/jeux/tarsif.html'); await p2.waitForFunction(() => window.__tarsif && __tarsif.sv);
  await p2.waitForTimeout(2200);
  verif(await p2.evaluate(() => __tarsif.sv.niv['nabeul-0'].e === 3), nom + ' : rouvert sans réseau, étoiles gardées');
  if(CAP) await p2.screenshot({ path:`${CAP}/${nom}-menu.png` });
  await p2.evaluate(() => __tarsif.lance('sfax', 4)); await p2.waitForTimeout(700);
  const petits = await p2.evaluate(() => [...document.querySelectorAll('.bas .pill, .barre .pill')].map(b => b.getBoundingClientRect()).filter(r => r.width < 48 || r.height < 48 || r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight).length);
  verif(!petits, nom + ' : boutons assez grands et dans l\'écran');
  const couverts = await p2.evaluate(() => { const R = e => e.getBoundingClientRect(), S = ['#aideBt', '#famExplo'].map(q => document.querySelector(q)).filter(e => e && R(e).width);
    return S.length + ' ' + [...document.querySelectorAll('.bas .pill, .barre .pill')].filter(b => S.some(e => { const a = R(e), c = R(b); return a.left < c.right - 2 && a.right > c.left + 2 && a.top < c.bottom - 2 && a.bottom > c.top + 2; })).map(b => b.id).join(); });
  verif(couverts.trim() === '2', nom + ' : les bulles du site ne couvrent aucun bouton ' + couverts);
  await p2.locator('#bIndice').click(); await p2.waitForFunction(() => __tarsif.P.ind, null, { timeout:15000 });
  verif(true, nom + ' : l\'aide répond sans réseau'); if(CAP) await p2.screenshot({ path:`${CAP}/${nom}-jeu.png` });
  // gagner le premier niveau de Nabeul avec l'aide, au clavier
  await p2.evaluate(() => __tarsif.lance('nabeul', 1));
  const K = { h:'ArrowUp', b:'ArrowDown', g:'ArrowLeft', d:'ArrowRight' };
  for(let n = 0; n < 80 && !(await p2.evaluate(() => __tarsif.P.fini)); n++){
    const dirs = await p2.evaluate(async () => { const { indice } = await import('/jeux/tarsif/regles.js'); const i = indice(__tarsif.P.E, 60000); return i.dirs || []; });
    for(const d of dirs){ await p2.keyboard.press(K[d]); await p2.waitForFunction(() => !__tarsif.P.anim); } }
  await p2.waitForTimeout(700);   // la victoire est notée 480 ms après la dernière poussée
  verif(await p2.evaluate(() => __tarsif.P.fini && JSON.parse(localStorage.getItem('tarsif:Salma')).niv['nabeul-1'].e > 0), nom + ' : niveau gagné et gardé sans réseau');
  verif(!(await p2.locator('#famille-hors-ligne').count()), nom + ' : pas de bandeau sur le jeu');
  verif(!(await p2.getByText('⚠️ Tarsif').count()) && !err.length, nom + ' : aucune erreur ' + err.join(' | ')); verif(!echecs.length, nom + ' : rien ne manque ' + [...new Set(echecs)].join(' '));
  // le jeu est fermé sans réseau, puis rouvert quand le réseau est revenu : les étoiles doivent partir
  await p2.close({ runBeforeUnload:true }); await new Promise(o => setTimeout(o, 500)); s = await serveur(); await ctx.setOffline(false); envois.length = 0;
  const p3 = await ctx.newPage(); await p3.goto(U + '/jeux/tarsif.html');
  const recu = () => envois.some(e => /progress/.test(e) && /tarsif:Salma/.test(e) && /nabeul-1/.test(e)); for(let n = 0; n < 40 && !recu(); n++) await p3.waitForTimeout(500);
  verif(recu(), nom + ' : étoiles envoyées au retour du réseau');
  await ctx.close();
}

// l'application /tarsif/ : sans session, on choisit son joueur, on installe, puis mode avion
if(!SEUL || SEUL === 'appli') for(const [nom, opt] of [['android', { viewport:{ width:412, height:915 }, hasTouch:true, userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36' }], ['iphone', { viewport:{ width:390, height:844 }, hasTouch:true, userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 Version/18.6 Mobile/15E148 Safari/604.1' }]]){
  const ctx = await nav.newContext(opt), page = await ctx.newPage(), err = []; page.on('pageerror', e => err.push(e.message)); envois.length = 0;
  await page.goto(U + '/tarsif/'); await page.waitForFunction(() => /hors connexion/.test(document.getElementById('offline').textContent), null, { timeout:20000 });
  verif(new URL(page.url()).pathname === '/tarsif/', nom + ' : ouvert sans « Qui es-tu ? »');
  const cdp = await ctx.newCDPSession(page), { installabilityErrors:ie } = await cdp.send('Page.getInstallabilityErrors'), genants = ie.filter(e => e.errorId !== 'in-incognito');
  verif(!genants.length, nom + ' : Chrome accepte de l\'installer ' + JSON.stringify(genants));
  if(CAP) await page.screenshot({ path:`${CAP}/appli-${nom}-menu.png` });
  await page.locator('#installer').click(); verif(await page.locator('#installerAide').isVisible(), nom + ' : le bouton montre les étapes'); await page.waitForTimeout(300); if(CAP) await page.screenshot({ path:`${CAP}/appli-${nom}-etapes.png` });
  await page.locator('#installerOk').click();
  await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable:true }); e.prompt = () => { window.__demande = true; }; e.userChoice = Promise.resolve({ outcome:'accepted' }); dispatchEvent(e); });
  await page.locator('#installer').click(); verif(await page.evaluate(() => window.__demande === true), nom + ' : la vraie fenêtre d\'installation est demandée'); await page.evaluate(() => dispatchEvent(new Event('appinstalled'))); verif(!(await page.locator('#installer').isVisible()), nom + ' : le bouton disparaît une fois installé');
  await page.locator('#who').click(); await page.locator('[data-h="Salma"]').click(); await page.waitForFunction(() => __tarsif.sv);
  verif(!envois.length, nom + ' : aucune API de la famille appelée ' + envois.join(' '));
  await page.close(); await coupe(s); await ctx.setOffline(true);
  const p2 = await ctx.newPage(), echecs = []; p2.on('pageerror', e => err.push(e.message)); p2.on('requestfailed', r => { if(!/sw\.js/.test(r.url())) echecs.push(r.url()); });
  await p2.goto(U + '/tarsif/'); await p2.waitForFunction(() => window.__tarsif && __tarsif.sv); await p2.evaluate(() => __tarsif.lance('nabeul', 0));
  await p2.locator('#bIndice').click(); await p2.waitForFunction(() => __tarsif.P.ind, null, { timeout:15000 }); if(CAP) await p2.screenshot({ path:`${CAP}/appli-${nom}-avion.png` });
  verif(!err.length && !echecs.length && !(await p2.getByText('⚠️ Tarsif').count()), nom + ' : mode avion, le jeu et l\'aide marchent ' + [...err, ...echecs].join(' | '));
  s = await serveur(); await ctx.close();
}
await coupe(s); await nav.close(); console.log(rate ? rate + ' raté(s)' : 'tout est bon'); process.exit(rate ? 1 : 0);
