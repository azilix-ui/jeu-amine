/* Karhba — le Grand Rallye rigolo (23/12) : un très long parcours qui traverse les mondes dans le désordre, contre la montre (3 ou 5 minutes).
   Le parcours vient d'une graine : toutes les tablettes fabriquent exactement le même. Sans dessin, testé en Node (docs/karhba/test-regles.mjs). */
import { CIRCUITS, DECO } from './circuits.js';
import { SEG, rng, virages, chevrons, COURBE } from './regles.js';
export const DEPART = 40;   // la ligne de départ du rallye (en segments)

export function construitRallye(seed, duree, o = {}){
  const r = rng('rallye' + seed), N = Math.ceil(duree * 60 * 1.3) + 500, S = [], ordre = CIRCUITS.map((_, i) => i); for(let i = ordre.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
  { const i = ordre.findIndex(k => CIRCUITS[k].heure === 'jour'); [ordre[0], ordre[i]] = [ordre[i], ordre[0]]; }   // on part toujours de jour
  const entre = (a, b) => a + r() * (b - a), doux = (a, b, p) => a + (b - a) * (.5 - Math.cos(p * Math.PI) / 2); let y = 0, g = 0; const regions = [];
  while(S.length < N){
    const k = ordre[g % ordre.length], c = CIRCUITS[k], fin = Math.min(N, S.length + Math.round(entre(620, 960))), sec = c.heure === 'midi' || c.heure === 'sel' || c.heure === 'neige', pluie = g > 0 && !sec && r() < .3 ? 1 : 0, nuit = c.heure === 'nuit' || (g > 1 && !sec && !pluie && r() < .2) ? 1 : 0, a0 = S.length; let droit = true;
    regions.push({ a:a0, k, pluie, nuit });
    while(S.length < fin){
      const n = droit ? Math.round(entre(60, 150)) : Math.round(entre(70, 150)), cv = droit ? 0 : (r() < .5 ? -1 : 1) * entre(1.2, Math.min(4.3, 2.4 + g * .3)), tun = droit && g > 0 && n > 110 && r() < .4;
      const monte = y > 9000 ? -1 : y < 1500 ? 1 : r() < .5 ? -1 : 1, y1 = r() < .45 ? Math.max(0, y + monte * n * SEG * entre(.02, .09)) : y, y0 = y;
      for(let i = 0; i < n && S.length < N; i++){ const e = Math.min(1, i / 24, (n - i) / 24), f = S.length - a0;
        S.push({ i:S.length, curve:cv * (.5 - Math.cos(e * Math.PI) / 2), y1:doux(y0, y1, i / n), y2:doux(y0, y1, (i + 1) / n), deco:c.deco[Math.floor(f / 160) % c.deco.length], sprites:[], obs:[], tunnel:tun, k, reg:g, pluie:pluie * Math.min(1, f / 70), nuit:nuit * Math.min(1, f / 70), adh:1 - (1 - (c.adh || 1)) * Math.min(1, f / 40) }); }
      y = y1; droit = !droit; }
    // la pluie et la nuit s'en vont doucement à la fin de la région
    for(let i = 1; i <= 60 && S.length - i > a0; i++){ const s = S[S.length - i]; s.pluie = Math.min(s.pluie, i / 60); s.nuit = Math.min(s.nuit, i / 60); }
    g++; }
  // le tracé vu du ciel (pour « la route qui arrive »)
  let x = 0, z = 0, cap = 0; const pts = S.map(s => { const p = [x, z]; cap += s.curve / COURBE * Math.PI / 180; x += Math.cos(cap) * .2; z += Math.sin(cap) * .2; return p; }); S.forEach((s, i) => { s.p = pts[i]; });
  S.forEach((s, i) => { if(s.tunnel) return; const d = DECO[s.deco]; if(i % 9 === 0) s.sprites.push({ k:d[0], x:-1.75 - r() * .6 }); if(i % 9 === 4) s.sprites.push({ k:d[1], x:1.75 + r() * .6 }); if(i % 23 === 11) s.sprites.push({ k:d[2], x:(r() < .5 ? -1 : 1) * (2.8 + r() * 1.4) }); });
  const V = virages(S, false); chevrons(S, V, false); S[DEPART].depart = S[DEPART + 1].depart = true;
  // les surprises et les pièges : cadeaux, tremplins, flèches, moutons, pastèques, poules…
  let i = DEPART + 90, num = 0; const part = o.obst === undefined ? 1 : o.obst;
  while(i < N - 120){ const s = S[i], q = r(), c = CIRCUITS[s.k], droit = Math.abs(s.curve) < 1 && !s.tunnel && Math.abs(S[i + 24].curve) < 2.4;
    if(q < .19) [-.6, 0, .6].forEach(x => s.obs.push({ k:'cadeau', x, w:.16 }));
    else if(q < .33 && droit){ s.obs.push({ k:'tremplin', x:entre(-.35, .35), w:.34 }); [-.62, 0, .62].forEach(x => S[i + 24].obs.push({ k:'pasteque', x, w:.12 })); i += 26; }
    else if(q < .45) s.obs.push({ k:'fleche', x:entre(-.6, .6), w:.24 });
    else { num++; const saute = part < 1 && Math.floor((num + 1) * part) === Math.floor(num * part); const L = ['cone', 'huile', 'mouton', 'pasteque', 'poule', c.heure === 'neige' ? 'glace' : c.heure === 'midi' ? 'sable' : s.pluie ? 'flaque' : 'huile'], k = L[Math.floor(r() * L.length)], ob = { k, x:entre(-.7, .7), w:{ huile:.24, glace:.24, flaque:.32, sable:.32, mouton:.15, poule:.12 }[k] || .11 }; if(k === 'mouton') ob.x0 = ob.x * .5; if(!saute) s.obs.push(ob); }
    i += Math.round(entre(34, 58)); }
  return { S, L:N * SEG, pts, virages:V, ouvert:true, regions, depart:DEPART };
}

/* ---------- les surprises des cadeaux ---------- */
export const EFFETS = {
  fusee:{ e:'🚀', n:'FUSÉE !', fr:'Une fusée !', ar:'صَارُوخ!' }, turbo:{ e:'🔥', n:'+1 TURBO', fr:'Un turbo en plus !', ar:'تُورْبُو إِضَافِي!' }, geant:{ e:'🦣', n:'GÉANT !', fr:'Ta voiture est géante !', ar:'سَيَّارَتُكَ عِمْلَاقَة!' }, bulle:{ e:'🫧', n:'BULLE !', fr:'Une bulle te protège !', ar:'فُقَاعَةٌ تَحْمِيك!' },
  huile:{ e:'🛢️', n:'HUILE DERRIÈRE !', fr:'Tu laisses de l\'huile derrière toi !', ar:'زَيْتٌ خَلْفَك!' }, escargot:{ e:'🐌', n:'ESCARGOT !', fr:'Escargot pour celui de devant !', ar:'حَلَزُون!' }, envers:{ e:'🙃', n:'À L\'ENVERS !', fr:'Le premier conduit à l\'envers !', ar:'بِالمَقْلُوب!' }, saut:{ e:'🐸', n:'ON SAUTE !', fr:'Tout le monde saute !', ar:'الجَمِيعُ يَقْفِز!' } };
/** le tirage dépend de la place : les derniers ont plus souvent la fusée, le premier plutôt de quoi se défendre */
export function tire(rg, n, h = Math.random()){ const f = n < 2 ? .5 : (rg - 1) / (n - 1), P = { fusee:.4 + 3.2 * f, turbo:1.6, geant:.8 + 1.2 * f, bulle:1.6 - f, huile:n > 1 && rg < n ? 1.6 : 0, escargot:n > 1 && rg > 1 ? 1.5 : 0, envers:n > 1 && rg > 1 ? 1 : 0, saut:n > 1 ? .8 : 0 };
  let t = Object.values(P).reduce((a, b) => a + b, 0) * h; for(const k in P){ t -= P[k]; if(t < 0) return k; } return 'turbo'; }
/** applique un effet reçu ou gagné à une voiture (moi, ou une voiture de la machine) */
export function applique(M, k){ const X = M.fx || (M.fx = {}); if((k === 'escargot' || k === 'envers') && X.bulle){ X.bulle = 0; return false; }
  if(k === 'fusee') X.fusee = 2.6; else if(k === 'turbo') M.turbo = Math.min(4, (M.turbo || 0) + 1); else if(k === 'geant') X.geant = 6; else if(k === 'bulle') X.bulle = 1; else if(k === 'escargot') X.escargot = 3; else if(k === 'envers') X.envers = 4; else if(k === 'saut') M.air = Math.max(M.air || 0, .8); return true; }
export const km = (C, d) => Math.max(0, d - C.moi.dep) / 180000;
