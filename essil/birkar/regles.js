/* Birkar بركار (26/12) : les règles du jeu, sans dessin (testées en Node : docs/birkar/test-regles.mjs).
   Un seul outil : le compas. Un cercle a son centre sur un point posé ; il passe par un autre point posé (ouverture exacte),
   ou garde l'ouverture d'avant (le verrou 🔒), ou une ouverture libre. Les croisements proposent des points : on les touche pour les poser.
   Une droite cherchée n'est jamais tracée à la main : dès que deux points posés sont dessus, « le fil » se tend tout seul.
   Le plan est en unités mathématiques (y vers le haut). */
export const EPS = 1e-6;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const milieu = (a, b) => ({ x:(a.x + b.x) / 2, y:(a.y + b.y) / 2 });
// une droite : un point p et une direction unitaire u ; seg : { t0, t1 } si c'est un segment
export const droite = (a, b) => { const d = dist(a, b); return { p:{ x:a.x, y:a.y }, u:{ x:(b.x - a.x) / d, y:(b.y - a.y) / d }, d }; };
export const segment = (a, b) => { const l = droite(a, b); l.seg = [0, l.d]; return l; };
export const demi = (a, b) => { const l = droite(a, b); l.seg = [0, Infinity]; return l; };
export const mediatrice = (a, b) => { const l = droite(a, b), m = milieu(a, b); return { p:m, u:{ x:-l.u.y, y:l.u.x } }; };
export const perp = (p, a, b) => { const l = droite(a, b); return { p:{ x:p.x, y:p.y }, u:{ x:-l.u.y, y:l.u.x } }; };
export const pied = (p, a, b) => { const l = droite(a, b), t = (p.x - a.x) * l.u.x + (p.y - a.y) * l.u.y; return { x:a.x + t * l.u.x, y:a.y + t * l.u.y }; };
export const bissectrice = (s, a, b) => { const u = droite(s, a).u, v = droite(s, b).u, w = { x:u.x + v.x, y:u.y + v.y }, n = Math.hypot(w.x, w.y); return { p:{ x:s.x, y:s.y }, u:{ x:w.x / n, y:w.y / n } }; };
export const ecart = (p, l) => Math.abs((p.x - l.p.x) * l.u.y - (p.y - l.p.y) * l.u.x);
export const surDroite = (p, l) => { if(ecart(p, l) > EPS) return false; if(!l.seg) return true; const t = (p.x - l.p.x) * l.u.x + (p.y - l.p.y) * l.u.y; return t >= l.seg[0] - EPS && t <= l.seg[1] + EPS; };
export function croiseCC(c, d){ const D = dist(c.c, d.c); if(D < EPS || D > c.r + d.r + EPS || D < Math.abs(c.r - d.r) - EPS) return [];
  const a = (c.r * c.r - d.r * d.r + D * D) / (2 * D), h2 = c.r * c.r - a * a, ux = (d.c.x - c.c.x) / D, uy = (d.c.y - c.c.y) / D, x = c.c.x + a * ux, y = c.c.y + a * uy;
  if(h2 < EPS) return [{ x, y }]; const h = Math.sqrt(h2); return [{ x:x - h * uy, y:y + h * ux }, { x:x + h * uy, y:y - h * ux }]; }
export function croiseCL(c, l){ const dx = c.c.x - l.p.x, dy = c.c.y - l.p.y, t = dx * l.u.x + dy * l.u.y, h2 = c.r * c.r - (dx * dx + dy * dy - t * t); if(h2 < -EPS) return [];
  const h = Math.sqrt(Math.max(0, h2)), ts = h < 1e-5 ? [t] : [t - h, t + h]; return ts.map(s => ({ x:l.p.x + s * l.u.x, y:l.p.y + s * l.u.y })).filter(p => surDroite(p, l)); }
export function croiseLL(l, m){ const d = l.u.x * m.u.y - l.u.y * m.u.x; if(Math.abs(d) < EPS) return []; const t = ((m.p.x - l.p.x) * m.u.y - (m.p.y - l.p.y) * m.u.x) / d, p = { x:l.p.x + t * l.u.x, y:l.p.y + t * l.u.y };
  return surDroite(p, l) && surDroite(p, m) ? [p] : []; }

/* Un niveau : { pts:{ A:[x, y] }, traits:[['A','B'] | ['A','B','droite'|'demi'], …], fils(P) → { nom:{ ...droite, but? } }, buts(P) → [{ n:'M', p }], max (cercles pour 3 étoiles), sol:[…] }
   Les fils cachés : tendus dès que 2 points posés sont dessus. « apres » : ce fil n'apparaît que si les fils cités sont déjà tendus. */
export function partie(N){
  const P = {}; for(const [k, v] of Object.entries(N.pts)) P[k] = { x:v[0], y:v[1] };
  const fils = N.fils ? N.fils(P) : {}, buts = N.buts ? N.buts(P) : [];
  const S = { N, P, points:Object.entries(P).map(([n, p]) => ({ ...p, n, donne:true })),
    traits:(N.traits || []).map(([a, b, k]) => ({ ...(k === 'droite' ? droite : k === 'demi' ? demi : segment)(P[a], P[b]), a, b })), cercles:[], tendus:[], fils, buts, verrou:0, hist:[] };
  return S;
}
export const memePt = (a, b) => dist(a, b) < 1e-5;
export const trouve = (S, p) => S.points.find(q => memePt(q, p));
const memo = S => S.hist.push({ np:S.points.length, nc:S.cercles.length, nt:S.tendus.length, v:S.verrou });
export function cercle(S, c, r){ if(!(r > EPS)) return null; if(S.cercles.some(k => memePt(k.c, c) && Math.abs(k.r - r) < 1e-6)) return null; memo(S); const k = { c:{ x:c.x, y:c.y }, r }; S.cercles.push(k); S.verrou = r; return k; }
// tous les croisements pas encore posés
export function candidats(S){ const L = [...S.traits, ...S.tendus.map(n => S.fils[n])], C = S.cercles, out = []; const met = ps => { for(const p of ps) if(!S.points.some(q => memePt(q, p)) && !out.some(q => memePt(q, p))) out.push(p); };
  for(let i = 0; i < C.length; i++){ for(let j = i + 1; j < C.length; j++) met(croiseCC(C[i], C[j])); for(const l of L) met(croiseCL(C[i], l)); }
  for(let i = 0; i < L.length; i++) for(let j = i + 1; j < L.length; j++) met(croiseLL(L[i], L[j]));
  return out; }
export function pose(S, p){ const q = candidats(S).find(c => memePt(c, p)); if(!q) return null; memo(S); const b = S.buts.find(x => memePt(x.p, q)); const n = { ...q, n:b ? b.n : '', but:!!b }; S.points.push(n); return n; }
// les fils qui se tendent maintenant (à appeler après chaque point posé) ; rend leurs noms
export function tends(S){ const neufs = []; for(let encore = true; encore;){ encore = false; for(const [n, l] of Object.entries(S.fils)){ if(S.tendus.includes(n)) continue; if((l.apres || []).some(a => !S.tendus.includes(a))) continue;
      if(S.points.filter(p => ecart(p, l) < 1e-5).length >= 2){ S.tendus.push(n); neufs.push(n); encore = true; } } } return neufs; }
export function defaire(S){ const h = S.hist.pop(); if(!h) return false; S.points.length = h.np; S.cercles.length = h.nc; S.tendus.length = h.nt; S.verrou = h.v; return true; }
export const gagne = S => Object.entries(S.fils).every(([n, l]) => !l.but || S.tendus.includes(n)) && S.buts.every(b => S.points.some(p => memePt(p, b.p)));
export const etoiles = S => { const n = S.cercles.length, m = S.N.max; return n <= m ? 3 : n <= m + 2 ? 2 : 1; };
export const nom = (S, n) => { const p = S.points.find(q => q.n === n); return p || null; };

/* La solution d'un niveau, coup par coup (pour l'aide, la démonstration et les tests) :
   ['c', 'A', 'B'] cercle de centre A passant par B · ['v', 'B', 'A', 'C'] centre B, ouverture AC (le verrou) · ['p', 'M', x, y] poser le croisement le plus proche de (x, y) et le nommer M. */
export function joue(S, coup, noms){ const Q = k => noms[k]; const [t, a, b, c] = coup;
  if(t === 'c') return cercle(S, Q(a), dist(Q(a), Q(b))); if(t === 'v') return cercle(S, Q(a), dist(Q(b), Q(c)));
  if(t === 'p'){ const v = { x:coup[2], y:coup[3] }, L = candidats(S); if(!L.length) return null; const q = L.reduce((m, p) => dist(p, v) < dist(m, v) ? p : m); const r = pose(S, q); if(r) noms[a] = r; return r; } }
