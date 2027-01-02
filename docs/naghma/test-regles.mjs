// node docs/naghma/test-regles.mjs
import * as R from '../../jeux/naghma/regles.js';
let n = 0, ko = 0; const ok = (c, t) => { n++; if(!c){ ko++; console.log('✗', t); } }, pres = (a, b, e = 1e-6) => Math.abs(a - b) < e;
ok(R.midi('C4') === 60 && R.midi('A4') === 69 && R.midi('Bb4') === 70 && R.midi('F#4') === 66, 'midi'); ok(R.nom(60) === 'do' && R.nom(74) === 'ré', 'noms');
// maqamat
for(const q of R.MAQAMS){ ok(new Set(q.d).size === q.d.length && q.d[0] === 0, q.id); ok(q.bas.every(b => !R.noire(b)), q.id + ' : on baisse des touches blanches'); }
const bl = id => { const q = R.maqam(id); return [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71].filter(m => R.dedans(q, m)).map(m => R.nom(m)).join(' '); };
ok(bl('hijaz') === 'do ré mi♭ fa♯ sol la si♭', 'hijaz ' + bl('hijaz')); ok(bl('kurd') === 'do ré mi♭ fa sol la si♭', 'kurd ' + bl('kurd')); ok(bl('ajam') === 'do ré mi fa sol la si', 'ajam');
ok(bl('rast') === 'do ré mi fa sol la si', 'rast'); ok(bl('bayati') === 'do ré mi fa sol la si♭', 'bayati ' + bl('bayati')); ok(R.hauteur(R.maqam('bayati'), 64) === 63.5 && R.hauteur(R.maqam('bayati'), 62) === 62 && R.hauteur(R.maqam('rast'), 71) === 70.5, 'quarts de ton');
// rythmes
for(const r of R.RYTHMES){ ok(r.orne.length === r.N, r.id + ' ornements'); ok(r.g[0] === 'D', r.id + ' commence par doum'); [...r.g].forEach((c, k) => { ok('DTk.'.includes(c), r.id); if(c !== '.' ) ok(r.orne[k] === c, r.id + ' case ' + k); }); ok(r.N % r.b === 0, r.id + ' temps entiers');
  ok(pres(R.cycleR(r, 120), r.N / r.b * .5), r.id + ' cycle'); const P = R.partRythme(r, r.bpm); ok(P.length === r.coups.length * 4, r.id + ' partition'); P.forEach(x => R.frappe(P, x.m, x.t + .05)); ok(R.note100(P) === 100, r.id + ' robot'); ok(P.every((x, i) => !i || x.t > P[i - 1].t), r.id + ' ordre'); }
const seq = id => R.rythme(id).coups.map(x => x[1]).join(''); ok(seq('maqsoum') === 'DTTDT' && seq('baladi') === 'DDTDT' && seq('saidi') === 'DTDDT' && seq('malfouf') === 'DTT' && seq('samai') === 'DTDDT', 'les coups');
// chansons
for(const c of R.CHANSONS){ const q = R.maqam(c.mq); ok((c.long - c.lev) % c.mes === 0 || (c.lev && c.long % c.mes === 0), `${c.id} : ${c.long} unités, levée ${c.lev}, mesure ${c.mes}`);
  ok(c.basse.length === Math.ceil((c.long - c.lev) / c.mes), `${c.id} : ${c.basse.length} basses pour ${(c.long - c.lev) / c.mes} mesures`);
  ok(c.notes.every(x => R.dedans(q, x.m)), `${c.id} : notes hors ${c.mq} : ${c.notes.filter(x => !R.dedans(q, x.m)).map(x => R.nom(x.m))}`);
  const e = R.pourChanson(c), T = R.touches(e), b = T.filter(k => !k.noire).length; ok(b >= 8 && b <= 11, `${c.id} : ${b} blanches`); ok(c.notes.every(x => T.some(k => k.m === x.m)), c.id + ' clavier');
  ok(c.notes.every(x => x.d * R.unite(c, .7) > .2), c.id + ' : notes trop courtes ' + Math.min(...c.notes.map(x => x.d * R.unite(c))).toFixed(2)); ok(c.dit && c.niv >= 1 && c.niv <= 4, c.id); if(c.ry) ok(R.rythme(c.ry).id === c.ry, c.id + ' rythme');
  // une mesure de la chanson = un nombre entier de cycles du rythme (ou l'inverse)
  { const r = R.rythmeDe(c), k = c.mes / c.u / (r.N / r.b); ok(Number.isInteger(k) || Number.isInteger(1 / k), `${c.id} : rythme ${c.ry} décalé (${k})`); }
  const G = R.guide(c); c.notes.forEach(x => ok(R.joueG(G, x.m) === 'juste', c.id)); ok(G.fini && R.etoilesG(G, true) === 3 && R.etoilesG(G, false) === 2, c.id + ' guidé');
  const P = R.partition(c, .7); P.forEach((x, i) => { const f = R.frappe(P, x.m, x.t + (i % 3 - 1) * .08); ok(f.n === x, c.id + ' frappe ' + i); }); ok(R.note100(P) >= 99, c.id + ' robot ' + R.note100(P)); ok(R.etoilesR(R.note100(P)) === 3, c.id);
  const P2 = R.partition(c); const r = R.passe(P2, 999); ok(r.length === P2.length && R.note100(P2) === 0, c.id + ' passé'); }
ok(new Set(R.CHANSONS.map(c => c.id)).size === R.CHANSONS.length, 'doublon');
// fautes : on ne recule jamais, il reste une étoile
{ const c = R.chanson('bonjour'), G = R.guide(c); c.notes.forEach(x => { R.joueG(G, x.m + 1); ok(G.rate === 1, 'raté'); R.joueG(G, x.m); }); ok(G.fini && R.etoilesG(G, true) === 1, 'guidé avec fautes'); }
// clavier
for(const [a, b] of [[60, 72], [60, 84], [55, 74]]){ const T = R.touches({ a, b }); T.forEach(k => { const t = R.toucheA(T, k.x + k.l / 2, k.noire ? .2 : .9); ok(t && t.m === k.m, 'touche ' + k.m); ok(k.x >= 0 && k.x + k.l <= 1.0001, 'bord'); }); ok(pres(T.filter(k => !k.noire).reduce((s, k) => s + k.l, 0), 1), 'largeur'); }
// musiques : la boucle fait un nombre entier de mesures
for(const q of R.MUSIQUES){ ok(pres(q.b - q.a, q.mes * 240 / q.bpm, .01), q.id + ' boucle'); ok(q.b < 39 && q.pcs.includes(q.t % 12) && q.pcs.length >= 5, q.id); }
// écho
for(let g = 1; g < 40; g++){ const E = R.echo(g % 2 ? 5 : 8, g * 77); for(let i = 1; i <= 9; i++){ E.plus(); ok(E.suite.length === i && E.suite.every(m => E.gam.includes(m)), 'écho'); E.suite.forEach((m, k) => ok(E.joue(m) === (k === i - 1 ? 'fini' : 'juste'), 'écho joue')); } E.rang = 0; ok(E.joue(1) === 'faux', 'écho faux'); }
// mélodie
{ const a = Array.from({ length:400 }, (_, i) => ({ t:i * .223, m:60 + i % 25, d:.05 + (i % 9) * .4 })), r = R.range(a), b = R.deplie(JSON.parse(JSON.stringify(r))); ok(b.length === 400 && b.every((x, i) => pres(x.t, a[i].t, .011) && x.m === a[i].m && pres(x.d, a[i].d, .011)), 'mélodie'); ok(r.length * 8 < 24000, 'huit mélodies tiennent dans la sauvegarde (30 000 caractères au plus)');
  ok(R.deplie([1, 2]).length === 0 && R.deplie('abc').length === 0 && R.deplie('!!!!!!').length === 0, 'mélodie abîmée'); ok(R.deplie(R.range(Array.from({ length:900 }, (_, i) => ({ t:i, m:60 })))).length === R.MEL_MAX, 'maximum'); }
console.log(`${n} vérifications, ${ko} ratées`); process.exit(ko ? 1 : 0);
