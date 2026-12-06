// Fawanis : la partie contre l'ordinateur (jeux/fawanis/local.js). Des robots partout (même à la place du joueur) :
// chaque partie doit finir, sans erreur, et les robots doivent vraiment jouer (bouger, faire leurs tâches, endormir, signaler, voter).
import * as R from '../../jeux/fawanis/regles.js';
import { Partie, chemin } from '../../jeux/fawanis/local.js';
let ok = 0, ko = 0; const t = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
const alea = g => { let s = g; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
// des chemins entre tous les postes, la cloche et la roue
const pts = [...R.POSTES, R.CLOCHE, R.PANNE_POINT, R.DEPART];
for (const a of pts) for (const b of pts) { const c = chemin(a, b); t(c.length > 0 || R.distance(a, b) < 1, 'chemin ' + JSON.stringify([a, b])); }
const stats = { fins: {}, farces: 0, signal: 0, cloche: 0, msgs: 0, votesSort: 0, farceurAttrape: 0, durees: [], bouge: 0, sansReunion: 0 };
for (let n = 0; n < 240; n++) {
  const robots = 3 + n % 5, role = ['hasard', 'gardien', 'farceur'][n % 3];
  const P = new Partie({ nom: 'Salma', robots, role, hasard: alea(1000 + n * 7919), j1Robot: true, graine: 'g' + n });
  t(Object.keys(P.S.j).length === robots + 1, 'nombre de joueurs');
  if (role === 'farceur') t(P.S.j.j1.role === 'farceur', 'le joueur voulait être le Farceur');
  if (role === 'gardien') t(P.S.j.j1.role === 'gardien', 'le joueur voulait être Gardien');
  let reu = 0, pas = 0, deja = new Set();
  try {
    while (P.S.phase !== 'fin' && pas < 20000) {
      const ax = P.S.j.j2.x, ay = P.S.j.j2.y; P.pas(0.1); pas++; if (Math.hypot(P.S.j.j2.x - ax, P.S.j.j2.y - ay) > 0.5) P.S.j.j2.bouge = 1;
      const r = P.S.g.reu; if (r && !deja.has(r.debut)) { deja.add(r.debut); reu++; stats[r.motif === 'signal' ? 'signal' : 'cloche']++; }
      if (r && r.phase === 'resultat' && !deja.has('v' + r.debut)) { deja.add('v' + r.debut); stats.msgs += r.msgs.length; if (r.res.sort) { stats.votesSort++; if (P.S.j[r.res.sort].role === 'farceur') stats.farceurAttrape++; } }
      // à aucun moment un personnage n'est dans un mur
      if (pas % 50 === 0) for (const p of P.ids()) { const j = P.S.j[p]; if (j.etat === 'actif') t(R.libre(j.x, j.y), 'dans un mur ' + p); }
    }
  } catch (e) { t(false, 'erreur partie ' + n + ' : ' + e.stack); continue; }
  t(P.S.phase === 'fin', 'partie ' + n + ' finie');
  stats.fins[P.S.fin && P.S.fin.motif] = (stats.fins[P.S.fin && P.S.fin.motif] || 0) + 1;
  stats.farces += P.S.g.marq.length; stats.durees.push(P.S.g.actif); if (!reu) stats.sansReunion++;
  if (P.S.j.j2.bouge || P.S.j.j2.etat !== 'actif') stats.bouge++; else console.log('immobile', n, P.S.j.j2.role, P.S.fin.motif, Math.round(P.S.g.actif));
  const v = P.vue('j1'); t(v.phase === 'fin' && v.fin && v.joueurs.length === robots + 1, 'vue de fin');
}
stats.durees.sort((a, b) => a - b);
const med = stats.durees[stats.durees.length >> 1];
console.log(JSON.stringify({ ...stats, durees: undefined, mediane: Math.round(med), min: Math.round(stats.durees[0]), max: Math.round(stats.durees.at(-1)) }));
t(stats.bouge === 240, 'les robots bougent');
t(stats.farces > 100, 'les Farceurs endorment');
t(stats.signal > 60, 'les robots signalent');
t((stats.fins['gardiens-vote'] || 0) > 20, 'les robots démasquent parfois le Farceur');
t((stats.fins['gardiens-taches'] || 0) > 20 && (stats.fins['farceur-nombre'] || 0) + (stats.fins['farceur-temps'] || 0) > 20, 'les deux camps gagnent');
t(med > 60 && med < 330, 'durée raisonnable');
// une action refusée lance une erreur « fw », sans casser la partie
{ const P = new Partie({ nom: 'Amine', robots: 3, role: 'gardien', hasard: alea(42) }); let e = null; try { P.action('j1', { k: 'farce', c: 'j2' }); } catch (x) { e = x; } t(e && e.fw, 'refus'); P.pas(0.1); t(P.S.phase === 'jeu', 'toujours en jeu'); }
console.log(ko ? `✗ ${ko} échecs, ${ok} réussites` : `✓ ${ok} vérifications de la partie contre l'ordinateur réussies`);
process.exit(ko ? 1 : 0);
