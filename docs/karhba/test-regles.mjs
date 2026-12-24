// node docs/karhba/test-regles.mjs : la course de Karhba (un robot conduit, sans dessin)
import { EFFETS, tire, applique, km } from '../../jeux/karhba/parcours.js';
import { conseil, meteo, CIRCUITS as C25, CIRCUITS2, course, pas, rang, tourDe, segDe, construit, profil, VMAX, SEG } from '../../jeux/karhba/regles.js';
const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if(!c) process.exitCode = 1; };
// un robot : il garde le milieu, évite les obstacles qui arrivent, met ses deux turbos en ligne droite
function robot(C, malin = true){ const M = C.moi; let cible = 0;
  if(malin) for(let k = 1; k < 14; k++){ const s = segDe(C.R, M.d + k * SEG); s.obs.forEach(o => { if(['cadeau', 'fleche', 'tremplin', 'poule'].includes(o.k)) return; if(Math.abs(o.x - cible) < o.w + .25) cible = o.x > 0 ? o.x - o.w - .35 : o.x + o.w + .35; }); }
  for(const r of C.rivaux){ const dz = r.d - M.d; if(dz > 0 && dz < 6 * SEG && Math.abs(r.x - cible) < .55) cible = r.x > 0 ? r.x - .7 : r.x + .7; }   // doubler par l'autre côté
  cible = Math.max(-.85, Math.min(.85, cible)) - segDe(C.R, M.d).curve * .04; const s = segDe(C.R, M.d);
  return { gauche:M.x > cible + .05, droite:M.x < cible - .05, turbo:malin && Math.abs(s.curve) < .5 && C.t > 5 && Math.floor(C.t) % 40 === 0 }; }
const CIRCUITS = C25.concat(CIRCUITS2);
ok(C25.length === 25 && CIRCUITS2.length === 15 && new Set(CIRCUITS.map(c => c.id)).size === 40, '25 mondes, et 15 de plus dans la Coupe des Aventuriers'); ok(CIRCUITS2.every((c, i) => c.niv >= 0 && c.niv <= 24 && (!i || c.niv > CIRCUITS2[i - 1].niv)), 'la Coupe est de plus en plus difficile');
let virPrec = 0; const bilan = [];
CIRCUITS.forEach((c, n) => {
  const R = construit(c), N = R.S.length, P = R.pts, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ferme = dist(P[N - 1], P[0]) < 2 * dist(P[0], P[1]) + .01, hauteur = Math.abs(R.S[N - 1].y2 - R.S[0].y1) < 5;
  let croise = 99; for(let i = 0; i < N; i += 6) for(let j = i + 6; j < N; j += 6){ const e = Math.min(j - i, N - j + i); if(e > 90) croise = Math.min(croise, dist(P[i], P[j])); }
  const droit = R.S.filter(s => Math.abs(s.curve) < .3).length / N, fort = Math.max(...R.S.map(s => Math.abs(s.curve))), obs = R.S.filter(s => s.obs.length).length;
  ok(ferme && hauteur, `${n + 1}. ${c.n} : la piste se referme`); ok(croise > 6, `   elle ne se croise pas (écart ${croise.toFixed(1)})`); ok(obs === Object.values(c.obs).reduce((a, b) => a + b, 0), `   ${obs} obstacles posés`);
  const res = ['Amine', 'Salma', 'Essil'].map(nom => { const C = course(c, { nom }); let t = 0, tours = 0; while(!C.fin && t < 900){ pas(C, 1 / 60, robot(C)); t += 1 / 60; C.evts.forEach(e => { if(e === 'tour' || e === 'dernier') tours++; }); } ok(C.moi.fini && tours === c.tours - 1 && C.moi.rang <= 3, `   ${nom} : ${C.moi.rang}e en ${C.moi.fini && C.moi.fini.toFixed(0)} s`); return C.moi.rang; });
  // un enfant qui débute : il réagit lentement, ne regarde pas les obstacles, n'a pas de turbo
  const deb = ['Amine', 'Salma', 'Essil'].map(nom => { const C = course(c, { nom }); let t = 0, k = {}; while(!C.fin && t < 900){ if(Math.floor(t * 60) % 30 === 0) k = { gauche:C.moi.x > .35, droite:C.moi.x < -.35 }; pas(C, 1 / 60, k); t += 1 / 60; } return C.moi.rang || 6; });
  bilan.push(`${String(n + 1).padStart(2)} ${c.id.padEnd(10)} droit ${(droit * 100).toFixed(0)} % · virage max ${fort.toFixed(1)} · obstacles ${obs} · robot ${res} · débutant ${deb}`);
  if(n < 3 || n >= 25 && n < 27) ok(deb.every(r => r <= 3), '   même un débutant peut finir sur le podium');
  const D = course(c, { nom:'Essil' }); let t = 0; while(t < 40){ pas(D, 1 / 60, { droite:D.moi.x < 1.3, gauche:D.moi.x > 1.4 }); t += 1 / 60; } ok(rang(D) === 6, '   dans l\'herbe, on se fait doubler');
});
console.log(bilan.join('\n'));
// la Coupe des Aventuriers : les adversaires attaquent et poussent, plus souvent Essil qu'Amine ; jamais dans les 25 premiers mondes
{ const compte = (c, nom) => { let a = 0, p = 0; for(let q = 0; q < 4; q++){ const C = course(c, { nom }); let t = 0; while(!C.fin && t < 900){ pas(C, 1 / 60, robot(C)); t += 1 / 60; C.evts.forEach(e => { if(e === 'attaque') a++; if(e === 'pousse') p++; }); } } return [a / 4, p / 4]; };
  const R = Object.fromEntries(['Amine', 'Salma', 'Essil'].map(n => [n, CIRCUITS2.map(c => compte(c, n))])), m = (n, k) => R[n].reduce((s, x) => s + x[k], 0) / 15; for(const n in R) console.log('   ' + n + ' : attaques par course ' + m(n, 0).toFixed(1) + ', poussées ' + m(n, 1).toFixed(1));
  ok(m('Essil', 1) > .8, 'Essil se fait vraiment pousser'); ok(m('Amine', 0) < m('Essil', 0), 'Amine est attaqué moins souvent'); ok(C25.every(c => compte(c, 'Essil')[0] === 0), 'aucune attaque dans les 25 premiers mondes'); }
// Amine conduit lui-même (23/12) : sans rien toucher il ne gagne plus ; en suivant la flèche avec 0,4 s de retard, il finit sur le podium ; la conduite aidée remet l'ancienne douceur
{ const joue = (c, mode, o) => { const C = course(c, Object.assign({ nom:'Amine' }, o)), q = []; let t = 0, n = 0; while(!C.fin && t < 900){ q.push(conseil(C)); const p = mode ? q[Math.max(0, n - 24)] : 0; pas(C, 1 / 60, { gauche:p < 0, droite:p > 0 }); t += 1 / 60; n++; } return C.moi.rang || 6; };
  const rien = CIRCUITS.map(c => joue(c, 0)), fl = CIRCUITS.map(c => joue(c, 1)), aide = CIRCUITS.map(c => joue(c, 0, { aidee:true })); ok(rien.every(r => r > 3), 'Amine, sans rien toucher : jamais sur le podium (' + rien + ')'); ok(fl.every(r => r <= 3), 'Amine, en suivant la flèche en retard : toujours sur le podium (' + fl + ')'); ok(aide.every(r => r <= 3), 'Amine, conduite aidée : ' + aide); }
// le turbo : un appui = un turbo ; il faut relâcher pour le second
const C = course(CIRCUITS[0], { nom:'Essil' }); for(let i = 0; i < 300; i++) pas(C, 1 / 60, {});
pas(C, 1 / 60, { turbo:true }); pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 1 && C.moi.turboT > 0, 'un appui = un turbo');
for(let i = 0; i < 200; i++) pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 1, 'garder le doigt appuyé ne déclenche pas le second');
pas(C, 1 / 60, {}); pas(C, 1 / 60, { turbo:true }); ok(C.moi.turbo === 0, 'un nouvel appui déclenche le second');
// rejouer : une nouvelle course repart de zéro
const D = course(CIRCUITS[0], { nom:'Essil' }); ok(D.moi.d < 0 && D.moi.turbo === 2 && D.t < 0 && rang(D) === 6, 'rejouer : tout repart de zéro, 6e sur la grille');

// ---------- la météo : pluie, neige, coucher et lever du soleil ----------
{ const par = id => CIRCUITS.find(c => c.id === id), a = (c, f) => { const C = course(c, { nom:'Essil' }); C.moi.d = f * c.tours * C.R.L; return meteo(C); };
  ok(a(par('nabeul'), .1).pluie === 0 && a(par('nabeul'), .7).pluie === 1 && a(par('nabeul'), .7).adh < .75, 'Nabeul : la pluie arrive pendant la course et la route glisse');
  ok(a(par('aindraham'), .5).adh === .6, 'Aïn Draham : la neige glisse'); ok(a(par('corniche'), 0).nuit === 0 && a(par('corniche'), .95).nuit === 1, 'Sidi Bou Saïd : le soleil se couche'); ok(a(par('medina'), 0).nuit > .95 && a(par('medina'), .9).nuit === 0, 'la médina : le soleil se lève');
  const glisse = adh => { const c = Object.assign({}, par('chott'), { adh, obs:{} }), C = course(c, { nom:'Essil' }); C.t = 1; C.moi.d = 100 * SEG; C.moi.v = 9000; for(let i = 0; i < 20; i++) pas(C, 1 / 60, { droite:true }); const x1 = C.moi.x; for(let i = 0; i < 20; i++) pas(C, 1 / 60, {}); return [x1, C.moi.x - x1]; }, sec = glisse(1), neige = glisse(.6);
  ok(neige[0] < sec[0] && neige[1] > sec[1] + .05, `sur la neige, la voiture répond plus tard et continue sur sa lancée (${neige.map(v => v.toFixed(2))} contre ${sec.map(v => v.toFixed(2))})`); }
// ---------- le Grand Rallye ----------
for(const duree of [180, 300]) for(const seed of [1, 22, 333, 4444]){ const c = { id:'rallye', rallye:true, tours:1, vit:1, duree, seed }, A = construit(c), B = construit(c);
  const sig = R => R.S.map(s => s.curve.toFixed(3) + s.obs.map(o => o.k + o.x.toFixed(2)).join()).join('|'); ok(sig(A) === sig(B), `rallye ${duree / 60} min, graine ${seed} : même parcours sur toutes les tablettes (${A.S.length} segments, ${A.regions.length} régions)`);
  const nb = {}; A.S.forEach(s => s.obs.forEach(o => { nb[o.k] = (nb[o.k] || 0) + 1; })); ok(nb.cadeau > 60 && nb.tremplin > 3 && nb.fleche > 8 && nb.mouton > 3, '   cadeaux, tremplins, flèches, moutons : ' + JSON.stringify(nb)); ok(A.S.every((s, i) => !i || Math.abs(s.y1 - A.S[i - 1].y2) < 1), '   la route est continue');
  for(const nom of ['Amine', 'Essil']){ const C = course(c, { nom }), dep = C.moi.d; let t = 0, g = 0, max = 0; while(!C.fin && t < duree + 20){ pas(C, 1 / 60, robot(C)); t += 1 / 60; if(C.evts.includes('cadeau')){ g++; applique(C.moi, tire(rang(C), 6)); } max = Math.max(max, C.moi.d / SEG); }
    ok(C.moi.fini && Math.abs(C.moi.fini - duree) < .1 && max < A.S.length - 100, `   ${nom} : ${km(C, C.moi.d).toFixed(2)} km, ${rang(C)}e, ${g} cadeaux, il reste ${Math.round(A.S.length - max)} segments`); } }
{ const T = {}; for(let i = 0; i < 4000; i++){ const a = tire(1, 6), b = tire(6, 6); T['1' + a] = (T['1' + a] || 0) + 1; T['6' + b] = (T['6' + b] || 0) + 1; } ok(!T['1escargot'] && !T['6huile'] && T['6fusee'] > 3 * (T['1fusee'] || 0), 'les cadeaux aident plutôt les derniers'); ok(Object.keys(EFFETS).every(k => applique({ fx:{} }, k)), 'tous les effets s\'appliquent'); const M = { fx:{ bulle:1 } }; ok(!applique(M, 'escargot') && !M.fx.bulle && !M.fx.escargot, 'la bulle protège une fois'); }
