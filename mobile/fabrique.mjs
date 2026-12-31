/* Fabrique www/, le contenu de l'appli, à partir du jeu du site (jasmin-2/index.html, fait par docs/appli/pages.py) : node fabrique.mjs [--essai]
   Le jeu du site n'est pas modifié. Chaque changement est vérifié : si le jeu a changé et qu'un morceau ne se retrouve plus, la fabrication s'arrête et dit lequel.
   --essai : la boutique fait semblant de vendre, pour essayer l'appli avant l'ouverture des magasins. Ne jamais publier une version d'essai. */
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';
const ICI = import.meta.dirname, R = path.resolve(ICI, '..'), W = path.join(ICI, 'www'), ESSAI = process.argv.includes('--essai');
const version = JSON.parse(fs.readFileSync(path.join(ICI, 'package.json'))).version;
const API = process.env.API || 'https://www.missaoui-family.com/api/jasmin_mobile.php';
let h = fs.readFileSync(path.join(R, 'jasmin-2/index.html'), 'utf8');
const change = (a, b) => { const n = h.split(a).length - 1; if (n !== 1) throw new Error(`trouvé ${n} fois au lieu d'une : ${a.slice(0, 120)}`); h = h.replace(a, () => b); };
const coupe = (re, b = '') => { const n = (h.match(new RegExp(re.source, re.flags + 'g')) || []).length; if (n !== 1) throw new Error(`trouvé ${n} fois au lieu d'une : ${re}`); h = h.replace(re, () => b); };

// plus d'installation ni de service worker : c'est une vraie appli
coupe(/<link rel="manifest"[^\n]*\n/); coupe(/  <button type="button" class="pill" id="installer"[^\n]*\n  <div id="offline"[^\n]*\n/); coupe(/<dialog id="installerAide"[^\n]*\n/);
coupe(/<script src="appli\/synchro\.js[^\n]*\n/); coupe(/<script type="module" src="appli\/appli\.js"><\/script>\n/);
coupe(/<script>window\.APPLI = [^\n]*\n/, `<script>window.APPLI = ${JSON.stringify({ version, essai:ESSAI, api:API })};</script>\n<script src="mobile/natif.js"></script>\n<script src="mobile/outils.js"></script>\n<script src="mobile/compte.js"></script>\n`);
change('<script src="appli/famille-locale.js"></script>', '<script src="mobile/joueurs.js"></script>\n<script src="mobile/panneaux.js"></script>');
change('<link rel="stylesheet" href="appli/appli.css">', '<link rel="stylesheet" href="mobile/mobile.css">');
coupe(/(?<=<script src="jasmin2\/monture\.js[^\n]*<\/script>\n)/, '<script src="mobile/boutique.js"></script>\n');
change('</script>\n</body></html>', '</script>\n<script src="mobile/demarre.js"></script>\n</body></html>');
// le menu
change('<div class="row"><button class="big ghost" id="openRecs">', '<button class="big blue" id="majBtn" hidden></button>\n  <div class="row"><button class="big blue" id="boutiqueBtn">🛍️ Boutique</button><button class="big blue" id="compteBtn">👤 Mon compte</button></div>\n  <div class="row"><button class="big ghost" id="openRecs">');
change('🏆 Records de la famille', '🏆 Records'); coupe(/  <div class="opt"><span>⛶ Plein écran[^\n]*\n/); coupe(/\$\('oFull'\)\.onclick = [^\n]*\n/);
// le jeu : les pancartes, la boutique, l'âge du joueur, les records en ligne
change('if(g.lv.mer) NAGE.fond(g, ctx); drawTiles(g, t);', 'if(g.lv.mer) NAGE.fond(g, ctx); PANNEAUX.dessine(g, ctx); drawTiles(g, t);');
change('save.monture = b.dataset.mo; persist();', 'if(!(await BOUTIQUE.permis(b.dataset.mo))) return; save.monture = b.dataset.mo; persist();');
coupe(/const adulte = \(\) => \{[^\n]*\};/, "const adulte = () => Famille.niveau() === 'grand';");
change("function question(){ const k = (player || '').toLowerCase();", "function question(){ const k = Famille.niveau() === 'petit' ? 'amine' : 'salma';");
change('<b style="margin:0">${WORLDS[n - 1].name}</b></div>` + (!list', '<b style="margin:0">${WORLDS[n - 1].name} · ${Famille.source === \'monde\' ? \'🌍 tous les joueurs\' : \'📱 cet appareil\'}</b></div>` + (!list');
change('tickets 🎟️</b> pour la boutique de Serpent Légendes !', 'tickets 🎟️</b> !');
h = h.replaceAll(' des adultes et invités', ' des grands').replace('Papa, maman et les invités ont des questions', 'Les grands ont des questions');

fs.rmSync(W, { recursive:true, force:true }); fs.mkdirSync(path.join(W, 'jeux/mobile'), { recursive:true });
fs.writeFileSync(path.join(W, 'index.html'), h);
const liste = JSON.parse(fs.readFileSync(path.join(R, 'jeux/appli/jasmin2.json'))).fichiers.map((f) => f.split('?')[0]);
const PAS = new Set(['/jasmin-2/', '/jeux/appli/jasmin2.json', '/jeux/appli/appli.js', '/jeux/appli/appli.css', '/jeux/appli/famille-locale.js', '/jeux/appli/synchro.js']);
for (const f of new Set([...liste, '/jeux/jasmin2/icones/180.png', '/jeux/jasmin2/icones/192.png'])) { if (PAS.has(f)) continue; const d = path.join(W, f); fs.mkdirSync(path.dirname(d), { recursive:true }); fs.copyFileSync(path.join(R, f), d); }
for (const f of ['outils.js', 'joueurs.js', 'panneaux.js', 'boutique.js', 'compte.js', 'demarre.js', 'mobile.css']) fs.copyFileSync(path.join(ICI, 'src', f), path.join(W, 'jeux/mobile', f));
await build({ entryPoints:[path.join(ICI, 'src/natif.js')], bundle:true, minify:true, format:'iife', target:['chrome109', 'safari16'], outfile:path.join(W, 'jeux/mobile/natif.js'), logLevel:'error' });
const tout = fs.readdirSync(W, { recursive:true, withFileTypes:true }).filter((x) => x.isFile());
console.log(`www/ : ${tout.length} fichiers, ${(tout.reduce((a, x) => a + fs.statSync(path.join(x.parentPath, x.name)).size, 0) / 1e6).toFixed(1)} Mo, version ${version}${ESSAI ? ' (ESSAI : achats simulés)' : ''}`);
