// Tests des règles communes de Fawanis (jeux/fawanis/regles.js). node docs/fawanis/test-regles.mjs
import * as R from '../../jeux/fawanis/regles.js';
let ok = 0, ko = 0; const vrai = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };

// la carte : tout se rejoint depuis la Place, chaque poste, la roue et la cloche sont accessibles
const pas = 10, vus = new Set(), q = [[800, 780]], k = (x, y) => x + ',' + y;
while (q.length) { const [x, y] = q.pop(); if (vus.has(k(x, y))) continue; vus.add(k(x, y)); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx * pas, b = y + dy * pas; if (R.libre(a, b) && !vus.has(k(a, b))) q.push([a, b]); } }
const pts = [...vus].map(s => s.split(',').map(Number)), pres = (p, r) => pts.some(([x, y]) => Math.hypot(x - p.x, y - p.y) <= r);
for (const p of R.POSTES) vrai(pres(p, R.PORTEE - 5), 'poste accessible ' + p.id);
vrai(pres(R.PANNE_POINT, R.PORTEE - 5) && pres(R.CLOCHE, R.PORTEE_CLOCHE - 5), 'roue et cloche accessibles');
for (const l of R.ORDRE_LIEUX) { const L = R.LIEUX[l]; vrai(pres({ x: L.x + L.w / 2, y: L.y + L.h / 2 }, 40), 'lieu accessible ' + l); }
vrai(R.POSTES.length === 18 && new Set(R.POSTES.map(p => p.id)).size === 18, '18 postes uniques');
// le raccourci est bien plus court que la grande ruelle
const chemin = (a, b) => { const d = new Map([[k(...a), 0]]), f = [a]; while (f.length) { const [x, y] = f.shift(); const n = d.get(k(x, y)); if (x === b[0] && y === b[1]) return n; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = [x + dx * pas, y + dy * pas]; if (R.libre(...c) && !d.has(k(...c))) { d.set(k(...c), n + 1); f.push(c); } } } return Infinity; };
vrai(chemin([300, 240], [740, 240]) < 60, 'raccourci Toits → Atelier praticable dans un sens');
vrai(chemin([740, 240], [300, 240]) < 60, 'et dans l\'autre');
// déplacements : jamais dans un mur, jamais plus vite que la vitesse
let s = 99; const h = () => (s = (s * 48271) % 2147483647) / 2147483647; let mur = 0, vite = 0;
for (let i = 0; i < 5000; i++) { const [x, y] = pts[Math.floor(h() * pts.length)], dt = h() * 1.5; const [a, b] = R.deplace(x, y, h() * 2 - 1, h() * 2 - 1, dt); if (!R.libre(a, b)) mur++; if (Math.hypot(a - x, b - y) > R.VITESSE * Math.min(dt, 2) * 1.12 + 2) vite++; }
vrai(mur === 0, 'jamais dans un mur (' + mur + ')'); vrai(vite === 0, 'jamais trop vite (' + vite + ')');
// les petits jeux : la bonne réponse passe, les autres non
for (let g = 1; g < 3000; g += 7) for (const t of ['carreaux', 'lanterne', 'fontaine']) {
  const d = R.defi(t, g); vrai(R.verifie(t, g, d.but), 'bonne réponse ' + t);
  if (t === 'carreaux') { const n = d.but.split('').filter(c => c === '1').length; vrai(n >= 3 && n <= 5, 'carreaux : 3 à 5 allumés'); vrai(!R.verifie(t, g, d.but.replace(/.$/, c => c === '1' ? '0' : '1')), 'un carreau faux refusé'); }
  if (t === 'lanterne') { vrai(d.depart !== d.but && d.but >= 0 && d.but <= 8, 'lanterne : départ différent'); vrai(!R.verifie(t, g, String(d.depart)), 'flamme de départ refusée'); }
  if (t === 'fontaine') { const v = d.but.split('').map(Number); vrai(v.reduce((a, b) => a + b, 0) >= 3 && v.every(x => x <= 3), 'fontaine : au moins 3 louches'); }
}
// les tâches : 2 par Gardien, 2 lieux, aucun poste en double ; la redistribution garde l'objectif atteignable
for (let n = 3; n <= 7; n++) for (let e = 0; e < 40; e++) {
  const G = Array.from({ length: n }, (_, i) => 'j' + (i + 1)), T = R.distribue(G, 'g' + e + n), tous = Object.values(T).flat();
  vrai(G.every(g => T[g].length === 2 && R.POSTE[T[g][0]].lieu !== R.POSTE[T[g][1]].lieu), '2 tâches dans 2 lieux');
  vrai(new Set(tous).size === tous.length, 'pas de poste en double');
  const faites = {}; tous.slice(0, e % 4).forEach(id => { faites[id] = 'x'; });
  const sortants = G.slice(0, 1 + e % (n - 1)), actifs = G.filter(g => !sortants.includes(g)), T2 = R.redistribue(T, faites, sortants, actifs);
  const reste = Object.values(T2).flat(); vrai(new Set(reste).size === reste.length, 'redistribution sans doublon');
  vrai(sortants.every(s2 => T2[s2].length === 0), 'les sortants n\'ont plus de tâche');
  vrai(Object.keys(faites).length + actifs.flatMap(a => T2[a]).filter(t => !faites[t]).length >= n, 'objectif encore atteignable');
}
vrai(R.factices('x').length === 2, '2 tâches factices');
// le vote
const V = v => R.resultatVote(v).sort;
vrai(V({ a: 'b', b: 'a' }) === null, 'égalité : personne');
vrai(V({ a: 'b', b: 'b', c: 'passer', d: 'passer' }) === null, 'autant que « passer » : personne');
vrai(V({ a: 'b', c: 'b', d: 'passer' }) === 'b', 'seul en tête et plus que « passer » : il sort');
vrai(V({}) === null, 'aucun vote : personne');
vrai(V({ a: 'passer', b: 'passer', c: 'a' }) === null, '« passer » majoritaire');
// la fin
vrai(R.fin({ farceurSorti: true, faites: 0, objectif: 3, gardiensActifs: 1, actif: 999 }) === 'gardiens-vote', 'Farceur démasqué d\'abord');
vrai(R.fin({ faites: 3, objectif: 3, gardiensActifs: 3, actif: 10 }) === 'gardiens-taches', 'objectif atteint');
vrai(R.fin({ faites: 0, objectif: 3, gardiensActifs: 1, actif: 10 }) === 'farceur-nombre', 'un seul Gardien');
vrai(R.fin({ faites: 0, objectif: 3, gardiensActifs: 3, actif: 360 }) === 'farceur-temps', 'temps écoulé');
vrai(R.fin({ faites: 2, objectif: 3, gardiensActifs: 2, actif: 100 }) === null, 'la partie continue');
console.log(ko ? `✗ ${ko} échec(s), ${ok} réussis` : `✓ ${ok} vérifications des règles réussies`);
process.exit(ko ? 1 : 0);
