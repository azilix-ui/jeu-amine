/* Les règles de Chams : node docs/chams/test-regles.mjs */
import * as R from '../../jeux/chams/regles.js';
let ok = 0, ko = 0; const v = (b, t) => { if(b) ok++; else { ko++; console.log('RATÉ', t); } };
const QUI = ['Amine', 'Salma', 'Essil', 'Anis', 'Nour'];
// une course : « joue(C, N, P, t) » décide si on appuie
function course(m, i, qui, g, joue, max = 240){ const N = R.niveau(m, i, qui), P = R.programme(N, g), C = R.coureur(), B = [0, 1, 2].map(k => R.robot(k, g, N)); let t = 0, ent = 0; while(!C.fini && t < max){ t += R.PAS; const e = R.avance(C, N, P, t, joue(C, N, P, t)); if(e === 'entendu'){ ent++; R.entend(P, t); } B.forEach(b => R.avance(b, N, P, t, R.robotAppuie(b, N, P, t))); } return { N, C, B, t, ent, rang:1 + B.filter(b => b.fini && b.fini < C.fini).length }; }
const sage = (h, retard) => (C, N, P, t) => { const c = R.cycle(P, t), mot = c.mots[3] < 1e8 ? c.mots[3] : 0;   // un enfant attentif : il court dès que le gardien compte, il s'arrête quand il entend « Chams ! » (avec un temps de réaction)
  return t > c.t0 + .25 && t < (mot || c.tour) + retard - (N.arret > .3 ? .25 : 0) && !(N.oreille && C.bruit > .75); };
const bilan = {};
for(let m = 0; m < 5; m++) for(let i = 0; i < 5; i++) for(const q of QUI){
  let e = 0, d = 0, pr = 0, first = 0; for(let g = 1; g <= 12; g++){ const r = course(m, i, q, g * 101 + m * 7 + i, sage(null, q === 'Amine' ? .22 : .08)); v(r.C.fini > 0, `${m}-${i} ${q} : l'enfant attentif arrive`); e += R.etoiles(r.C.pris, r.rang); d += r.t; pr += r.C.pris; first += r.rang === 1; }
  (bilan[m] = bilan[m] || []).push([q, i, (e / 12).toFixed(1), (d / 12).toFixed(0), (pr / 12).toFixed(1), first]); }
for(const m in bilan) console.log(R.MONDES[m].n.padEnd(18), bilan[m].filter(b => b[1] === 0 || b[1] === 4).map(b => `${b[0]} n${b[1] + 1} ${b[2]}★ ${b[3]}s pris ${b[4]} 1er ${b[5]}/12`).join(' | '));
// appuyer tout le temps ne marche pas
{ let pris = 0; for(let m = 0; m < 5; m++){ const r = course(m, 2, 'Anis', 9, () => true, 60); pris += r.C.pris; v(!r.C.fini, `${m} : courir sans s'arrêter ne gagne pas (adulte)`); } v(pris > 15, 'il est pris souvent ' + pris); }
// on ne bouge pas : jamais pris
{ const r = course(2, 4, 'Essil', 4, () => false, 40); v(r.C.pris === 0 && r.C.p === 0, 'immobile : jamais pris'); }
// le programme : mots dans l'ordre, pas de trou, même graine = même programme ; une feinte n'est jamais un vrai regard
for(let g = 1; g < 60; g++) for(const m of [0, 2, 4]){ const N = R.niveau(m, g % 5), P = R.programme(N, g), Q = R.programme(N, g); v(JSON.stringify(P) === JSON.stringify(Q), 'même graine'); P.forEach((c, k) => { if(c.mots.some((x, j) => j && x <= c.mots[j - 1]) || c.mots[3] >= c.tour || (k && Math.abs(P[k - 1].fin - c.t0) > 1e-9) || (c.feinte && (c.feinte + .5 > c.tour || R.regarde(P, c.feinte)))) v(false, `programme ${m} ${g} ${k}`); }); }
// les grandes oreilles : il se retourne tout de suite et la suite reste en ordre
{ const N = R.niveau(4, 0), P = R.programme(N, 3), a = P[2].t0 + .5, n = P[2].tour; v(R.entend(P, a) && P[2].tour < n && Math.abs(P[2].fin - P[3].t0) < 1e-9, 'il a entendu'); v(R.regarde(P, a + .31), 'il regarde'); }
// deux tablettes : les robots font la même course
{ const f = () => { const N = R.niveau(3, 1, 'Nour'), P = R.programme(N, 77), B = [0, 1, 2, 3].map(k => R.robot(k, 77, N)); for(let n = 1; n < 3000; n++) B.forEach(b => R.avance(b, N, P, n * R.PAS, R.robotAppuie(b, N, P, n * R.PAS))); return JSON.stringify(B.map(b => [b.p, b.pris, b.fini])); }; v(f() === f(), 'robots identiques'); }
// le gardien, c'est moi : un enfant qui se retourne souvent et touche ceux qui bougent tient jusqu'au bout ; sans rien faire on perd
for(let m = 0; m < 5; m++) for(const q of ['Amine', 'Essil']){ let vies = 0, rien = 0; for(let g = 1; g <= 20; g++){ const G = R.partieGarde(R.garde(m, q), g * 13); let n = 0, att = 0; while(!G.fini && n++ < 9000){ R.pasGarde(G); if(G.face <= 0 && G.dos > 1.9) { R.chams(G); att = 0; } if(G.face > 0){ att += R.PAS; if(att > (q === 'Amine' ? .62 : .42)){ const c = G.j.find(c => (c.st === 'court' || c.st === 'vacille') && c.oups <= 0); if(c){ R.touche(G, c.k); att = .1; } } } } vies += G.vies; const H = R.partieGarde(R.garde(m, q), g * 13); n = 0; while(!H.fini && n++ < 9000) R.pasGarde(H); rien += H.vies; } console.log('gardien', R.MONDES[m].n, q, 'soleils gardés', (vies / 20).toFixed(1), '/ 3 ; sans rien faire', (rien / 20).toFixed(1)); v(vies / 20 >= 1.5, `gardien ${m} ${q} faisable`); v(rien / 20 < 1, `gardien ${m} : il faut jouer`); }
console.log(ok + ko, 'vérifications,', ko, 'ratées'); process.exit(ko ? 1 : 0);
