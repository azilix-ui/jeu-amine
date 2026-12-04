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
console.log(ko ? `${ko} échec(s), ${ok} réussis` : `Khayl : ${ok} tests réussis ✓`); process.exit(ko ? 1 : 0);
