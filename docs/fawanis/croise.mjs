// Compare les règles JS (jeux/fawanis/regles.js) et PHP (api/fawanis_regles.php) sur des milliers de cas.
// node docs/fawanis/croise.mjs
import * as R from '../../jeux/fawanis/regles.js';
import { execFileSync } from 'node:child_process';
const cas = [], js = [];
let s = 12345; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
for (let i = 0; i < 300; i++) { const t = 'graine-' + i + '-é'; cas.push({ f: 'hache', a: t }); js.push(R.hache(t)); }
for (let i = 0; i < 3000; i++) {
  const x = 40 + rnd() * 1520, y = 40 + rnd() * 920, dx = rnd() * 2 - 1, dy = rnd() * 2 - 1, dt = rnd() * 0.8;
  cas.push({ f: 'libre', a: [x, y] }); js.push(R.libre(x, y));
  if (R.libre(x, y)) { cas.push({ f: 'deplace', a: [x, y, dx, dy, dt] }); js.push(R.deplace(x, y, dx, dy, dt)); }
}
for (let i = 0; i < 600; i++) for (const t of ['carreaux', 'lanterne', 'fontaine']) { const g = 1 + Math.floor(rnd() * 2e9); cas.push({ f: 'defi', a: [t, g] }); js.push(R.defi(t, g)); }
for (let i = 0; i < 200; i++) {
  const n = 3 + i % 5, g = Array.from({ length: n }, (_, k) => 'j' + (k + 1)), gr = 'P' + i;
  cas.push({ f: 'distribue', a: [g, gr] }); const d = R.distribue(g, gr); js.push(d);
  cas.push({ f: 'factices', a: gr }); js.push(R.factices(gr));
  const faites = {}; for (const k of Object.keys(d)) if (rnd() < .4) faites[d[k][0]] = k;
  const sortants = g.filter(() => rnd() < .3), actifs = g.filter(x => !sortants.includes(x));
  cas.push({ f: 'redistribue', a: [d, faites, sortants, actifs] }); js.push(R.redistribue(d, faites, sortants, actifs));
  const votes = {}; for (const k of g) votes[k] = rnd() < .25 ? 'passer' : g[Math.floor(rnd() * n)];
  cas.push({ f: 'vote', a: votes }); const v = R.resultatVote(votes); js.push({ sort: v.sort, passer: v.passer });
  const e = { farceurSorti: rnd() < .2, faites: Math.floor(rnd() * 8), objectif: 5, gardiensActifs: Math.floor(rnd() * 6), actif: rnd() * 400 };
  cas.push({ f: 'fin', a: e }); js.push(R.fin(e));
}
const php = JSON.parse(execFileSync('php', ['docs/fawanis/croise.php'], { input: JSON.stringify(cas), maxBuffer: 1 << 26 }).toString());
let ko = 0;
const egal = (a, b) => { if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 1e-9; if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => egal(x, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const ka = Object.keys(a).sort(), kb = Object.keys(b).sort(); return egal(ka, kb) && ka.every(k => egal(a[k], b[k])); } return a === b || (a == null && b == null); };
for (let i = 0; i < cas.length; i++) if (!egal(js[i], php[i])) { if (ko++ < 8) console.log('DIFF', cas[i].f, JSON.stringify(cas[i].a).slice(0, 120), JSON.stringify(js[i]), JSON.stringify(php[i])); }
console.log(ko ? `✗ ${ko} différences sur ${cas.length}` : `✓ ${cas.length} cas identiques en JS et en PHP`);
process.exit(ko ? 1 : 0);
