/* Réunir deux progressions sans rien perdre : node docs/appli/test-fusion.mjs */
import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const F = createRequire(import.meta.url)('../../jeux/jasmin2/fusion.js');
const base = { t:100, unlocked:3, best:{ 1:{ score:500, stars:2, time:60 } }, gems:{ 1:[10] }, tickets:5, bourse:50, games:4, answers:{ ok:2, ko:1 }, heros:'amine' };
const ici = { ...base, t:300, best:{ 1:{ score:400, stars:3, time:70 }, 6:{ score:900, stars:1, time:90 } }, gems:{ 1:[10, 20], 6:[7] }, tickets:9, bourse:20, games:7, answers:{ ok:5, ko:1 }, heros:'salma', lampes:{ 7:{ x:5 } } };   // hors ligne : + 4 tickets, - 30 dinars (une tenue)
const site = { ...base, t:200, best:{ 1:{ score:800, stars:2, time:50 }, 7:{ score:100, stars:1, time:99 } }, gems:{ 1:[30] }, tickets:6, bourse:80, games:5, unlocked:4 };
const r = F.jasmin(ici, site, base);
assert.deepEqual(r.best, { 1:{ score:800, stars:3, time:50 }, 6:ici.best[6], 7:site.best[7] }); assert.deepEqual(r.gems, { 1:[10, 20, 30], 6:[7] });
assert.equal(r.tickets, 10); assert.equal(r.bourse, 50); assert.equal(r.games, 8); assert.deepEqual(r.answers, { ok:5, ko:1 }); assert.equal(r.unlocked, 4); assert.equal(r.heros, 'salma'); assert.deepEqual(r.lampes, ici.lampes);
assert.deepEqual(F.jasmin(r, r, r), r, 'réunir deux fois ne change rien'); assert.deepEqual(F.jasmin(r, site, site).bourse, r.bourse, 'une fois reçu, on ne compte pas deux fois');
const p = F.jasmin(ici, site, null); assert.equal(p.bourse, 80); assert.equal(p.tickets, 9);   // la première fois : le plus grand des deux
assert.equal(F.jasmin(null, site, null), site); assert.equal(F.jasmin(ici, null, null), ici); assert.deepEqual(F.jasmin(ici, { t:1, best:[], gems:[] }, null).best, ici.best);   // PHP rend [] pour un objet vide
assert.deepEqual(F.medina({ t:5, skins:['classique', 'or'], coins:0 }, { t:9, skins:['classique', 'foot'], coins:30 }, { skins:['classique'], coins:20 }), { t:9, skins:['classique', 'or', 'foot'], coins:10 });
assert.deepEqual(F.generique({ t:5, best:{ a:{ etoiles:3, temps:70 } }, voit:'x' }, { t:9, best:{ a:{ etoiles:2, temps:60 }, b:{ etoiles:1 } }, voit:'y', kills:4 }), { t:9, best:{ a:{ etoiles:3, temps:60 }, b:{ etoiles:1 } }, voit:'y', kills:4 });
assert.deepEqual(F.generique({ t:1, best:{ a:1 } }, { t:2, best:[] }).best, { a:1 });
console.log('ok   réunir deux progressions : rien ne se perd, rien n\'est compté deux fois');
