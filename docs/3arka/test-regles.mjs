// Tests du moteur de 3arka : node docs/3arka/test-regles.mjs
import { nouvellePartie, pas, B, COUPS, nouvelleIA, ia, empreinte, etoiles, MONDES, HEROS, PERSOS, ARMES_IDS } from '../../jeux/3arka/regles.js';
let ok = 0, ko = 0; const t = (nom, c) => { if(c) ok++; else { ko++; console.log('ÉCHEC :', nom); } };
const avance = (e, n, f = () => [0, 0]) => { let p = [0, 0]; for(let i = 0; i < n; i++){ const m = f(i); pas(e, m, p); p = m; } };
const enCombat = e => { while(e.phase !== 'combat') pas(e, [0, 0]); };

// 1. frame data : un poing (P) touche exactement au 5e tick de démarrage, à bout portant
{ const e = nouvellePartie('anis', 'golem'); enCombat(e); e.f[0].x = -100; e.f[1].x = 60;
  let p = [0, 0], touche = -1; for(let i = 0; i < 20; i++){ const m = [i === 0 ? B.P : 0, 0]; const ev = pas(e, m, p); p = m; if(ev.some(x => x.k === 'touche') && touche < 0) touche = i; }
  t('P touche au tick ' + COUPS.P.dem + ' (vu : ' + touche + ')', touche === COUPS.P.dem);
  t('dégâts du P (35 × force 1,05 = 37)', e.f[1].pvMax - e.f[1].pv === Math.round(35 * 1.05)); }
// 2. garde : debout bloque le poing ; le balayage (bas) passe la garde debout ; accroupi bloque le balayage ; l'overhead bat la garde basse
for(const [nom, coup, garde, attendu] of [['garde debout / P', B.P, B.GARDE, 'bloque'], ['garde debout / balayage', B.BAS | B.L, B.GARDE, 'touche'], ['garde basse / balayage', B.BAS | B.L, B.GARDE | B.BAS, 'bloque'], ['garde basse / overhead', 'AF', B.GARDE | B.BAS, 'touche']]){
  const e = nouvellePartie('anis', 'imen'); enCombat(e); e.f[0].x = -100; e.f[1].x = 60;
  let p = [0, 0], vu = null; for(let i = 0; i < 40 && !vu; i++){ const m0 = coup === 'AF' ? (i === 0 ? B.D | B.F : B.D) : (i === 0 ? coup : 0); const m = [m0, garde]; const ev = pas(e, m, p); p = m; const x = ev.find(x => x.k === 'touche' || x.k === 'bloque'); if(x) vu = x.k; }
  t(nom + ' → ' + attendu + ' (vu : ' + vu + ')', vu === attendu); }
// 3. projectile par commande B, A, P
{ const e = nouvellePartie('imen', 'golem'); enCombat(e); avance(e, 4, i => [[B.BAS, B.BAS | B.D, B.D | B.P, 0][i], 0]);
  avance(e, 20); t('B,A,P lance un projectile', e.proj.length === 1 || e.f[1].pv < e.f[1].pvMax); }
// 4. projection et contre
{ const e = nouvellePartie('anis', 'imen'); enCombat(e); e.f[0].x = -60; e.f[1].x = 50; let ev = []; let p = [0, 0];
  for(let i = 0; i < 14; i++){ const m = [i === 0 ? B.T : 0, 0]; ev = ev.concat(pas(e, m, p)); p = m; }
  t('projection réussie', ev.some(x => x.k === 'prise')); }
{ const e = nouvellePartie('anis', 'imen'); enCombat(e); e.f[0].x = -60; e.f[1].x = 50; let ev = []; let p = [0, 0];
  for(let i = 0; i < 14; i++){ const m = [i === 0 ? B.T : 0, i === 4 ? B.T : 0]; ev = ev.concat(pas(e, m, p)); p = m; }
  t('projection contrée dans les 8 ticks', ev.some(x => x.k === 'contre') && !ev.some(x => x.k === 'prise')); }
// 5. échelle des dégâts : le 5e coup d'un combo fait au plus 0,85^4 de sa base
{ const e = nouvellePartie('anis', 'golem'); enCombat(e); const o = e.f[1]; o.recu = 4; o.combo = 4; o.st = 'touche'; o.stun = 30; e.f[0].x = -100; o.x = 60; const pv = o.pv;
  avance(e, 12, i => [i === 0 ? B.P : 0, 0]); t('échelle des dégâts (' + (pv - o.pv) + ')', pv - o.pv === Math.round(35 * 1.05 * Math.pow(0.85, 4))); }
// 6. le super coûte 100 de jauge
{ const e = nouvellePartie('salma', 'golem'); enCombat(e); e.f[0].jauge = 100; avance(e, 2, i => [i === 0 ? B.S : 0, 0]); t('super : jauge vidée', e.f[0].jauge === 0); }
// 7. double KO et temps
{ const e = nouvellePartie('anis', 'imen'); enCombat(e); e.f[0].pv = 0; e.f[1].pv = 0; const ev = pas(e, [0, 0]); t('double KO', ev.some(x => x.k === 'ko' && x.gagnant === -1)); }
{ const e = nouvellePartie('anis', 'imen'); enCombat(e); e.timer = 1; e.f[1].pv = 500; const ev = pas(e, [0, 0]); t('temps écoulé : le plus de vie gagne', ev.some(x => x.k === 'temps' && x.gagnant === 0)); }
// 8. déterminisme : même graine et mêmes entrées → même empreinte après 10 000 ticks ; et copie de l'état → même suite
{ const joue = () => { const e = nouvellePartie('essil', 'ombre', { graine:777 }), a = nouvelleIA('difficile'), b = nouvelleIA('expert'); let p = [0, 0];
    for(let i = 0; i < 10000 && e.phase !== 'fin'; i++){ const m = [ia(e, 0, a), ia(e, 1, b)]; pas(e, m, p); p = m; } return empreinte(e); };
  t('déterminisme', joue() === joue());
  const e = nouvellePartie('amine', 'crabe', { graine:5 }); avance(e, 500, i => [i % 7 ? 0 : B.P, i % 11 ? 0 : B.K]);
  const copie = JSON.parse(JSON.stringify(e)); avance(e, 300, i => [i % 5 ? 0 : B.K, 0]); avance(copie, 300, i => [i % 5 ? 0 : B.K, 0]);
  t('sauvegarde / restauration', empreinte(e) === empreinte(copie)); }
// 9. 300 matchs IA contre IA, sans plantage, chacun se termine
{ let fins = 0, plantes = 0, ticks = 0; const P = Object.keys(PERSOS), N = Object.keys({ facile:1, normal:1, difficile:1, expert:1 });
  for(let k = 0; k < 300; k++){ try { const e = nouvellePartie(P[k % P.length], P[(k * 7 + 3) % P.length], { graine:k + 1 }), a = nouvelleIA(N[k % 4]), b = nouvelleIA(N[(k + 1) % 4]); let p = [0, 0], i = 0;
      for(; i < 40000 && e.phase !== 'fin'; i++){ const m = [ia(e, 0, a), ia(e, 1, b)]; pas(e, m, p); p = m; } if(e.phase === 'fin') fins++; ticks += i; } catch(err){ plantes++; console.log(err); } }
  t('300 matchs IA sans plantage (' + plantes + ')', plantes === 0); t('300 matchs terminés (' + fins + ')', fins === 300); console.log('durée moyenne d\'un match :', Math.round(ticks / 300 / 60), 's'); }
// 10. chaque monde est faisable : un bon joueur (IA « expert » avec le héros) gagne la majorité de 20 matchs contre le méchant du monde
for(const m of MONDES){ let v = 0; for(let k = 0; k < 30; k++){ const e = nouvellePartie(HEROS[k % 5], m.mechant, { graine:1000 + k, armes:[true, false] }), a = nouvelleIA('expert'), b = nouvelleIA(m.ia); let p = [0, 0];
    for(let i = 0; i < 40000 && e.phase !== 'fin'; i++){ const mm = [ia(e, 0, a), ia(e, 1, b)]; pas(e, mm, p); p = mm; } if(e.fin && e.fin.gagnant === 0) v++; }
  if(process.env.DETAIL) console.log(m.id, v); t(`monde ${m.id} (${m.mechant}, ${m.ia}) faisable : ${v}/30`, v >= (m.id === 10 ? 14 : 16)); }   // le boss final peut être un peu plus dur
// 11. (03/12) le saut en avant passe par-dessus l'autre, et le coup de pied sauté touche de l'autre côté
{ const e = nouvellePartie('salma', 'golem'); enCombat(e); e.f[0].x = -150; e.f[1].x = 100; let ev = [], p = [0, 0];
  for(let i = 0; i < 60; i++){ const m = [i < 2 ? B.H | B.D : 0, 0]; ev = ev.concat(pas(e, m, p)); p = m; }
  t('saut en avant : passe derrière (' + Math.round(e.f[0].x) + ' > ' + Math.round(e.f[1].x) + ')', e.f[0].x > e.f[1].x && ev.some(x => x.k === 'pardessus'));
  t('après le saut, on se retourne', e.f[0].face === -1 && e.f[1].face === 1); }
{ const e = nouvellePartie('salma', 'golem'); enCombat(e); e.f[0].x = -150; e.f[1].x = 100; let ev = [], p = [0, 0];
  for(let i = 0; i < 60; i++){ const m = [i < 2 ? B.H | B.D : (i === 22 ? B.K : 0), 0]; ev = ev.concat(pas(e, m, p)); p = m; }
  t('coup de pied sauté en passant par-dessus : il touche', ev.some(x => x.k === 'touche' && x.de === 0 && x.coup === 'JK')); }
// 12. (03/12) trois coups d'affilée donnent une arme ; ★ la tire ; elle ne se garde pas ; dans l'aventure, le méchant n'en gagne pas
{ const e = nouvellePartie('anis', 'golem', { graine:7 }); enCombat(e); let ev = [], p = [0, 0];
  const frappe = () => { for(let i = 0; i < 40; i++){ const o = e.f[1]; if(o.st === 'sol' || o.st === 'releve' || o.st === 'chute'){ Object.assign(o, { st:'idle', y:0, vy:0, invul:0, t:0 }); } e.f[0].x = -100; o.x = 60; const m = [i === 0 ? B.P : 0, 0]; ev = ev.concat(pas(e, m, p)); p = m; } };
  frappe(); frappe(); t('pas d\'arme après 2 coups', !e.f[0].arme); frappe();
  t('une arme après 3 coups (' + e.f[0].arme + ')', ARMES_IDS.includes(e.f[0].arme) && ev.some(x => x.k === 'arme' && x.qui === 0));
  const pv = e.f[1].pv; e.f[1].garde = true; ev = []; e.f[0].x = -500; e.f[1].x = 100; e.f[1].st = 'idle';
  for(let i = 0; i < 260; i++){ const m = [i === 0 ? B.S : 0, B.GARDE]; ev = ev.concat(pas(e, m, p)); p = m; if(e.f[1].st === 'sol' || e.f[1].st === 'releve'){ e.f[1].st = 'idle'; e.f[1].invul = 0; e.f[1].y = 0; } }
  t('★ tire l\'arme', ev.some(x => x.k === 'tirArme') && !e.f[0].arme);
  t('l\'arme touche à travers la garde (' + (pv - e.f[1].pv) + ' points)', pv - e.f[1].pv > 80 && ev.some(x => x.k === 'touche' && COUPS[x.coup].arme)); }
for(const a of ARMES_IDS){ const e = nouvellePartie('anis', 'golem'); enCombat(e); e.f[0].arme = a; e.f[0].x = -400; e.f[1].x = 200; let ev = [], p = [0, 0];
  for(let i = 0; i < 260; i++){ const m = [i === 0 ? B.S : 0, 0]; ev = ev.concat(pas(e, m, p)); p = m; if(['sol', 'releve'].includes(e.f[1].st)){ e.f[1].st = 'idle'; e.f[1].invul = 0; e.f[1].y = 0; } }
  t('l\'arme « ' + a + ' » touche', ev.some(x => x.k === 'touche' && x.de === 0 && COUPS[x.coup].arme)); }
{ const e = nouvellePartie('anis', 'golem', { armes:[true, false] }); enCombat(e); const o = e.f[1]; o.serie = 2; e.f[0].x = 60; o.x = -100; o.face = 1; e.f[0].face = -1; let p = [0, 0], ev = [];
  for(let i = 0; i < 20; i++){ const m = [0, i === 0 ? B.P : 0]; ev = ev.concat(pas(e, m, p)); p = m; }
  t('dans l\'aventure, le méchant ne gagne pas d\'arme', ev.some(x => x.k === 'touche' && x.de === 1) && !o.arme); }
t('étoiles', etoiles({ gagnant:0, rounds:[2, 0], vie:0.6 }) === 3 && etoiles({ gagnant:0, rounds:[2, 1], vie:0.9 }) === 1 && etoiles({ gagnant:1, rounds:[0, 2], vie:1 }) === 0);
console.log(ok + ' réussis, ' + ko + ' échecs'); process.exit(ko ? 1 : 0);
