// Hkeyti : les tests des règles (node docs/hkeyti/test-regles.mjs)
import * as R from '../../jeux/hkeyti/regles.js';
import { BOUTIQUE, DECORS, PNJ, PROPS } from '../../jeux/hkeyti/donnees.js';
import fs from 'fs';
let ok = 0, ko = 0; const t = (n, c) => { if(c) ok++; else { ko++; console.log('ÉCHEC', n); } };

// la scène : limites, changements, ordre, annuler
const sc = R.nouvelleScene('parc');
for(let i = 0; i < 10; i++) R.ajoute(sc, 'acteur', { perso:{ base:'amine' } });
t('8 acteurs au plus', R.compte(sc, 'acteur') === 8);
for(let i = 0; i < 25; i++) R.ajoute(sc, 'objet', { prop:'pouf' });
t('20 objets au plus', R.compte(sc, 'objet') === 20);
const b = R.ajoute(sc, 'bulle', { texte:'x'.repeat(900) }); t('bulle 500 caractères', b.texte.length === 500);
const a = sc.elems[0]; R.change(sc, a.id, { s:99, a:-30, x:5 }); t('bornes', a.s === R.LIMITES.echelleMax && a.a === 330 && a.x === 1.1);
R.change(sc, a.id, { verrou:true }); t('verrouillé', !R.change(sc, a.id, { x:.2 }) && a.x === 1.1);
const z0 = a.z; R.ordre(sc, a.id, 1); t('devant', a.z === z0 + 1);
const h = R.historique(); R.memorise(h, sc); R.retire(sc, sc.elems[1].id); const n1 = sc.elems.length;
const av = R.annule(h, sc); t('annuler', av.elems.length === n1 + 1); const ap = R.retablit(h, av); t('rétablir', ap.elems.length === n1);
for(let i = 0; i < 80; i++) R.memorise(h, sc); t('50 annulations au plus', h.avant.length === 50);
// la bulle de quelqu'un qui disparaît
const sc2 = R.nouvelleScene(); const p = R.ajoute(sc2, 'acteur', { perso:{ base:'salma' } }); const bb = R.ajoute(sc2, 'bulle', { qui:p.id, texte:'Salut' });
t('lecture avec qui', R.lecture(sc2)[0].qui.base === 'salma'); R.retire(sc2, p.id); t('bulle sans parleur', bb.qui === null);
// une scène abîmée est réparée
const sane = R.saneScene({ elems:[{ k:'acteur', x:'a', perso:{ base:'<b>' } }, { k:'pirate' }, { k:'bulle', texte:12, qui:'zz' }], format:'99:1' });
t('scène réparée', sane.elems.length === 2 && sane.format === '16:9' && sane.elems[1].qui === null && sane.elems[0].x === .5);
// l'histoire
const hi = R.nouvelleHistoire('Test'); R.dupliqueScene(hi, 0); R.ajoute(hi.scenes[1], 'bulle', { texte:'b' }); R.deplaceScene(hi, 1, -1);
t('scènes déplacées', hi.scenes.length === 2 && hi.scenes[0].elems.length === 1);
// la lecture : de haut en bas
const sc3 = R.nouvelleScene(); R.ajoute(sc3, 'bulle', { texte:'deux', y:.6 }); R.ajoute(sc3, 'bulle', { texte:'un', y:.1 }); t('ordre de lecture', R.lecture(sc3).map(x => x.texte).join() === 'un,deux');

// les gemmes
const E = R.nouvelEtat(); t('bienvenue une fois', R.bienvenue(E) === 100 && R.bienvenue(E) === 0 && E.gemmes === 100);
const art = BOUTIQUE.find(x => x[2] <= 100); t('achat', R.achete(E, art).ok && R.possede(E, art[0])); t('pas deux fois', !R.achete(E, art).ok);
const E2 = R.nouvelEtat(); t('pas assez de gemmes', R.achete(E2, art).pourquoi === 'gemmes');
t('récompense une fois', R.recompense(E2, { runId:'r1', score:400 }) === 20 && R.recompense(E2, { runId:'r1', score:400 }) === 0);
t('récompense plafonnée', R.recompense(E2, { runId:'r2', score:99999 }) === 50 && R.recompense(E2, { runId:'r3', score:-5 }) === 0);
t('scores', R.scoreMemoire(10, 40) === 210 && R.scoreMemoire(80, 300) === 0 && R.scoreAttrape(3, 10) === 0 && R.scoreAttrape(20, 2) === 190);
// le coffre : coût, doublons, fréquences
const E3 = R.nouvelEtat(); E3.gemmes = 19; t('coffre : pas assez', R.tirage(E3, BOUTIQUE).pourquoi === 'gemmes'); t('coffre fermé', R.tirage(E3, BOUTIQUE, .5, .5, false).pourquoi === 'ferme');
E3.gemmes = 40; const r1 = R.tirage(E3, BOUTIQUE, .1, 0); const r2 = R.tirage(E3, BOUTIQUE, .1, 0); t('doublon rendu', r1.ok && r2.doublon && E3.gemmes === 40 - 20 - 20 + 10);
const N = 200000, cpt = {}; const E4 = R.nouvelEtat(); for(let i = 0; i < N; i++){ E4.gemmes = 20; E4.inv = []; const r = R.tirage(E4, BOUTIQUE); cpt[r.rarete] = (cpt[r.rarete] || 0) + 1; }
t('fréquences 65/25/9/1 (' + JSON.stringify(Object.fromEntries(Object.entries(cpt).map(([k, v]) => [k, (v / N * 100).toFixed(1)]))) + ')',
  Math.abs(cpt.commun / N - .65) < .01 && Math.abs(cpt.rare / N - .25) < .01 && Math.abs(cpt.epique / N - .09) < .005 && Math.abs(cpt.legendaire / N - .01) < .002);
t('chaque rareté a des articles', R.RARETES.every(([r]) => BOUTIQUE.some(a => a[3] === r)));

// les fichiers : chaque image des données existe
const manque = [];
for(const d of DECORS) if(!fs.existsSync('jeux/' + d[2])) manque.push(d[2]);
for(const p of PNJ) for(const k in p[4]) if(!fs.existsSync('jeux/' + p[4][k][0])) manque.push(p[4][k][0]);
for(const p of PROPS) if(!fs.existsSync('jeux/maison/' + p[0] + '.webp')) manque.push(p[0]);
t('images présentes (' + manque.slice(0, 4).join(', ') + ')', manque.length === 0);
console.log(ok + ' tests réussis, ' + ko + ' échecs'); process.exit(ko ? 1 : 0);
