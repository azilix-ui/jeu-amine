// Khayl : node docs/khayl/test-regles.mjs
import * as K from '../../essil/khayl/regles.js';
let ok = 0, ko = 0; const t = (c, m) => { if(c) ok++; else { ko++; console.log('ÉCHEC :', m); } };
t(K.TOUS.length === 80, '80 chevaux : ' + K.TOUS.length);
t(new Set(K.TOUS.map(h => h.id)).size === 80, 'identifiants uniques');
t(K.TOUS.filter(h => !h.club).length === 28, '28 chevaux de propriétaires');
K.ECURIES.forEach(e => { const n = K.TOUS.filter(h => h.ec === e.id).length; t(n <= e.box, e.n + ' : ' + n + ' / ' + e.box); t(e.club ? K.BOX_LIBRES(e.id) === 0 : K.BOX_LIBRES(e.id) === 6, 'box libres ' + e.n); });
t(K.TOUS.filter(h => h.ec >= 4).every(h => !h.club && h.prop), 'écuries 4-5 = propriétaires');
// le jour change à 23 h 56
t(K.jourCle(new Date(2026, 11, 4, 23, 55)) === '2026-12-04', '23 h 55 = même jour');
t(K.jourCle(new Date(2026, 11, 4, 23, 56)) === '2026-12-05', '23 h 56 = jour suivant');
t(K.jourCle(new Date(2026, 11, 31, 23, 57)) === '2027-01-01', 'nouvel an');
t(K.creneau(new Date(2026, 11, 4, 6, 59)) === 0 && K.creneau(new Date(2026, 11, 4, 9)) === 1 && K.creneau(new Date(2026, 11, 4, 15)) === 2 && K.creneau(new Date(2026, 11, 4, 23, 57)) === 0, 'créneaux');
// l'affiche : même jour = même affiche ; 2 chevaux différents ; disciplines différentes ; chevaux du club
for(let d = 0; d < 400; d++){ const c = K.jourCle(new Date(2026, 0, 1 + d, 12)), a = K.affiche(c, 'Essil', 1 + d % 3), b = K.affiche(c, 'Essil', 1 + d % 3);
  t(JSON.stringify(a) === JSON.stringify(b), 'déterministe ' + c);
  t(a.cours[0].cheval !== a.cours[1].cheval, 'deux chevaux ' + c);
  t(a.cours[0].disc !== a.cours[1].disc || K.MONITEURS.find(m => m.id === a.cours[1].moniteur).aime.every(x => x === a.cours[0].disc), 'deux disciplines ' + c);
  a.cours.forEach(co => { t(K.PAR_ID[co.cheval].club, 'cheval du club'); t(K.DISC[co.disc], 'discipline'); t(co.autres.length === 5 && new Set([co.cheval, ...co.autres.map(x => x.cheval)]).size === 6, 'cavaliers'); t(co.ep.k, 'épreuve'); }); }
t(K.affiche('2026-12-04').cours[0].cheval !== K.affiche('2026-12-05').cours[0].cheval || K.affiche('2026-12-04').cours[1].cheval !== K.affiche('2026-12-05').cours[1].cheval, 'change d\'un jour à l\'autre');
// sorties : jamais plus que la place, jamais les chevaux du cours, personne la nuit
for(let h = 0; h < 24; h++){ const s = K.sorties('2026-12-04', h, ['zitouna']); const tous = Object.values(s).flat();
  t(new Set(tous).size === tous.length, 'un cheval à un seul endroit'); t(!tous.includes('zitouna'), 'exclus'); K.PRES.forEach(p => t(s[p.id].length <= p.max, 'place pré'));
  if(h < 8 || h >= 18) t(tous.length === 0, 'nuit au box'); }
// seller : l'ordre
t(K.verifieSeller([], 'tapis', 'saut') === null, 'tapis d\'abord'); t(K.verifieSeller([], 'selle', 'saut') === 'ordre:amortisseur', 'pas la selle d\'abord');
t(K.verifieSeller(['tapis', 'amortisseur'], 'filet', 'dressage') === 'ordre:selle', 'filet après selle'); t(K.verifieSeller(['tapis'], 'guetres', 'dressage') === 'inutile', 'pas de guêtres en dressage');
t(K.verifieSeller(['tapis'], 'guetres', 'saut') === null, 'guêtres au saut'); t(K.verifieSeller(['tapis'], 'tapis', 'saut') === 'deja', 'déjà posé');
// la boutique et le sac
let r = K.achete({}, 100, 'carottes'); t(r.ok && r.sac.carottes === 5 && r.pieces === 90, 'carottes');
r = K.achete(r.sac, r.pieces, 'gants'); t(r.ok, 'gants'); const r2 = K.achete(r.sac, r.pieces, 'polo'); t(!r2.ok && r2.raison === 'place', 'sans sac : 2 choses');
r = K.achete(r.sac, 200, 'sac'); t(r.ok, 'le sac'); r = K.achete(r.sac, r.pieces, 'polo'); t(r.ok, 'avec le sac'); t(!K.achete(r.sac, 1000, 'polo').ok, 'déjà le polo');
t(K.achete({}, 1000, 'grandsac').raison === 'besoin', 'grand sac après le sac'); t(K.achete({}, 5, 'bombe').raison === 'pieces', 'pas assez');
t(K.etoiles({ rank:0 }) === 3 && K.etoiles({ rank:3 }) === 0 && K.etoiles({ rank:0, elim:true }) === 0, 'étoiles');
t(K.niveau(0) === 1 && K.niveau(6) === 2 && K.niveau(40) === 3, 'niveaux');
// 06/12 : les cours paient plus, la remise à zéro, la détente et les hauteurs, le cross varié
t(K.gain(3) === 130 && K.gain(0) === 40 && K.PRIX_RESET === 100, 'gains');
const cs = K.epreuve('saut', 2, { sauts:4 }); t(cs.detente && cs.h0 < cs.h && Math.abs(cs.h - 1.05) < .001, 'saut : détente, ça monte avec les cours réussis');
t(K.epreuve('saut', 1, { sauts:99 }).h <= .7 + .3 + 1e-9, 'saut : pas plus de 30 cm de bonus');
t(new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => K.affiche(K.jourCle(new Date(2026, 5, 1 + d, 12))).cours.filter(c => c.disc === 'cross').map(c => c.ep.var)).flat()).size >= 2, 'cross : plusieurs parcours');
// les leçons de dressage : 10 leçons, des figures qui s'enchaînent sans trou, dans la carrière
t(K.LECONS.length === 10 && new Set(K.LECONS.map(l => l.id)).size === 10, '10 leçons');
for(const l of K.LECONS){ let prev = null;
  for(const m of l.moves){ const pts = m.p || [m.halt]; t(pts.length >= 1 && pts.every(q => Math.abs(q[0]) <= 9.6 && q[1] >= -23 && q[1] <= 19.6), l.id + ' dans la carrière : ' + m.txt);
    if(prev) t(Math.hypot(pts[0][0] - prev[0], pts[0][1] - prev[1]) < 2.5, l.id + ' enchaînement : ' + m.txt); prev = pts[pts.length - 1];
    t(!m.p || [1, 2, 3].includes(m.g), l.id + ' allure'); t(!m.act || m.halt, l.id + ' geste à l\'arrêt'); }
  t(l.moves[l.moves.length - 1].halt, l.id + ' finit par le salut'); }
t(K.LECONS.some(l => l.moves.some(m => m.etr === 'sans')) && K.LECONS.some(l => l.moves.some(m => m.etr === 'etriv')) && K.LECONS.some(l => l.cru) && K.LECONS.some(l => l.moves.some(m => m.lat)) && K.LECONS.some(l => l.moves.some(m => m.mode === 'ras')) && K.LECONS.some(l => l.moves.some(m => m.act === 'cabre')), 'tout le programme d\'Essil');
t(K.leconSuivante([]) === 'L1' && K.leconSuivante(['L1', 'L2']) === 'L3' && K.leconOuverte('L3', ['L1', 'L2']) && !K.leconOuverte('L4', ['L1']), 'leçons pas à pas');
t(JSON.stringify(K.aSellerLecon('dressage', 'L5')) === '["filet"]' && K.aSellerLecon('dressage', 'L1').includes('selle'), 'à cru : seulement le filet');
t(K.affiche('2026-12-06', 'Essil', 1, { lecon:'L4' }).cours.filter(c => c.disc === 'dressage').every(c => c.ep.lecon === 'L4'), 'la leçon sur l\'affiche');
// bénévolat et concours
t(K.BENEVOLAT.length === 4 && K.BENEVOLAT.every(b => b.paie >= 20), 'bénévolat payé');
t(K.chevauxANourrir('2026-12-06').length === 5 && K.chevauxANourrir('2026-12-06').every(id => K.ration(K.PAR_ID[id]).granules >= 1), 'rations');
const cc = K.concours('2026-12-06', 1); t(cc.length === 4 && cc.every(k => k.eng > 0 && k.prix.length === 3 && k.rivaux.length === 7 && k.ep.k), 'concours du jour');
t(JSON.stringify(K.concours('2026-12-06', 2)) === JSON.stringify(K.concours('2026-12-06', 2)), 'concours déterministes');
for(let r = 0; r < 4; r++) for(let g = 0; g < 30; g++){ const p = K.place(r, 'g' + g); t(p >= 1 && p <= 8 && (r > 0 || p <= 2) && (r < 3 || p >= 6), 'place ' + r); }
t(K.prixPlace(1, [100, 50, 20]) === 100 && K.prixPlace(4, [100, 50, 20]) === 20 && K.prixPlace(8, [1, 1, 1]) === 5, 'prix');
console.log(ko ? `${ko} échec(s), ${ok} réussis` : `Khayl : ${ok} tests réussis ✓`); process.exit(ko ? 1 : 0);
