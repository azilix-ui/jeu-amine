/* Hkeyti (حكايتي, « mon histoire ») : les règles sans dessin (importable en Node : docs/hkeyti/test-regles.mjs).
   D'après le cahier des charges du papa « Chibi Story Studio » (genre Gacha Life, 04/12) : créer ses personnages,
   composer des scènes, en faire des histoires, gagner des gemmes dans les petits jeux, ouvrir des décors et des personnages.
   Ici : le modèle d'une scène (acteurs, objets, bulles), annuler / rétablir, la monnaie, la boutique, le coffre surprise. */

export const LIMITES = { acteurs:8, objets:20, bulles:12, texte:500, scenes:30, histoires:20, persos:20, annuler:50, echelleMin:.2, echelleMax:4 };
export const RARETES = [['commun', 65], ['rare', 25], ['epique', 9], ['legendaire', 1]];
export const COFFRE = 20, DOUBLON = 10, BIENVENUE = 100;
export const FORMATS = { '16:9':[1600, 900], '1:1':[1080, 1080], '9:16':[900, 1600], '4:3':[1440, 1080] };

let idSeq = 0;
export const nouvelId = p => p + Date.now().toString(36) + (++idSeq).toString(36) + Math.floor(Math.random() * 1296).toString(36);
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, d = 0) => (typeof v === 'number' && isFinite(v)) ? v : d;
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n);

/* ---------- la scène ---------- */
export function nouvelleScene(decor = 'parc', format = '16:9'){ return { id:nouvelId('s'), decor, format:FORMATS[format] ? format : '16:9', elems:[] }; }
export const compte = (sc, k) => sc.elems.filter(e => e.k === k).length;
// un élément : k = acteur (perso : avatar copié), objet (prop), bulle ; x, y = centre en fraction de la scène ; s = taille ; a = angle ; f = miroir ; z = ordre
export function ajoute(sc, k, d = {}){
  const max = { acteur:LIMITES.acteurs, objet:LIMITES.objets, bulle:LIMITES.bulles }[k];
  if(!max || compte(sc, k) >= max) return null;
  const e = { id:nouvelId('e'), k, x:borne(num(d.x, .5), 0, 1), y:borne(num(d.y, k === 'bulle' ? .2 : .75), 0, 1), s:borne(num(d.s, 1), LIMITES.echelleMin, LIMITES.echelleMax),
    a:num(d.a), f:!!d.f, z:sc.elems.reduce((m, e) => Math.max(m, e.z), 0) + 1, verrou:false };
  if(k === 'acteur') e.perso = sanePerso(d.perso || {});
  if(k === 'objet') e.prop = txt(d.prop, 40);
  if(k === 'bulle'){ e.sorte = ['parole', 'pensee', 'cri', 'recit'].includes(d.sorte) ? d.sorte : 'parole'; e.texte = txt(d.texte ?? 'Bonjour !', LIMITES.texte); e.qui = d.qui || null; e.queue = ['bg', 'bd', 'hg', 'hd'].includes(d.queue) ? d.queue : 'bg'; e.coul = /^#[0-9a-f]{6}$/i.test(d.coul || '') ? d.coul : '#ffffff'; }
  sc.elems.push(e); return e;
}
export const trouve = (sc, id) => sc.elems.find(e => e.id === id) || null;
export function change(sc, id, ch){
  const e = trouve(sc, id); if(!e || (e.verrou && !('verrou' in ch))) return false;
  if('x' in ch) e.x = borne(num(ch.x, e.x), -.1, 1.1); if('y' in ch) e.y = borne(num(ch.y, e.y), -.1, 1.1);
  if('s' in ch) e.s = borne(num(ch.s, e.s), LIMITES.echelleMin, LIMITES.echelleMax);
  if('a' in ch) e.a = ((num(ch.a, e.a) % 360) + 360) % 360; if('f' in ch) e.f = !!ch.f; if('verrou' in ch) e.verrou = !!ch.verrou;
  if('texte' in ch && e.k === 'bulle') e.texte = txt(ch.texte, LIMITES.texte);
  if('sorte' in ch && e.k === 'bulle' && ['parole', 'pensee', 'cri', 'recit'].includes(ch.sorte)) e.sorte = ch.sorte;
  if('queue' in ch && e.k === 'bulle' && ['bg', 'bd', 'hg', 'hd'].includes(ch.queue)) e.queue = ch.queue;
  if('qui' in ch && e.k === 'bulle') e.qui = ch.qui || null;
  if('coul' in ch && e.k === 'bulle' && /^#[0-9a-f]{6}$/i.test(ch.coul)) e.coul = ch.coul;
  if('perso' in ch && e.k === 'acteur') e.perso = sanePerso(ch.perso);
  return true;
}
export function ordre(sc, id, sens){   // +1 devant, -1 derrière
  const l = [...sc.elems].sort((a, b) => a.z - b.z), i = l.findIndex(e => e.id === id); if(i < 0) return false;
  const j = borne(i + sens, 0, l.length - 1); if(i === j) return false; const [e] = l.splice(i, 1); l.splice(j, 0, e); l.forEach((e, k) => e.z = k + 1); return true;
}
export function duplique(sc, id){ const e = trouve(sc, id); if(!e) return null; const c = ajoute(sc, e.k, { ...JSON.parse(JSON.stringify(e)), x:e.x + .04, y:e.y + .03 }); if(c){ c.a = e.a; } return c; }
export function retire(sc, id){ const i = sc.elems.findIndex(e => e.id === id); if(i < 0) return false; sc.elems.splice(i, 1); for(const e of sc.elems) if(e.k === 'bulle' && e.qui === id) e.qui = null; return true; }
export const parOrdre = sc => [...sc.elems].sort((a, b) => a.z - b.z);

// un personnage : base (famille ou PNJ), tenue, pose, accessoire, nom, voix
export function sanePerso(p){
  return { base:txt(p.base || 'amine', 30), pnj:!!p.pnj, tenue:txt(p.tenue || 'ville', 20), pose:txt(p.pose || 'debout', 20), acc:txt(p.acc || 'aucun', 20), nom:txt(p.nom || '', 24) };
}
// une scène lue (sauvegarde, autre tablette) : on garde ce qui est juste, on remet le reste en ordre
export function saneScene(sc){
  if(!sc || typeof sc !== 'object') return nouvelleScene();
  const o = { id:txt(sc.id || nouvelId('s'), 40), decor:txt(sc.decor || 'parc', 40), format:FORMATS[sc.format] ? sc.format : '16:9', elems:[] };
  for(const e of Array.isArray(sc.elems) ? sc.elems : []){ if(!e || !['acteur', 'objet', 'bulle'].includes(e.k)) continue;
    const n = ajoute(o, e.k, e); if(n){ n.id = txt(e.id || n.id, 40); n.z = num(e.z, n.z); n.verrou = !!e.verrou; } }
  for(const e of o.elems) if(e.k === 'bulle' && e.qui && !trouve(o, e.qui)) e.qui = null;
  return o;
}

/* ---------- annuler / rétablir (50 opérations) ---------- */
export function historique(){ return { avant:[], apres:[] }; }
export function memorise(h, sc){ h.avant.push(JSON.stringify(sc)); if(h.avant.length > LIMITES.annuler) h.avant.shift(); h.apres.length = 0; }
export function annule(h, sc){ if(!h.avant.length) return null; h.apres.push(JSON.stringify(sc)); return JSON.parse(h.avant.pop()); }
export function retablit(h, sc){ if(!h.apres.length) return null; h.avant.push(JSON.stringify(sc)); return JSON.parse(h.apres.pop()); }

/* ---------- les histoires ---------- */
export function nouvelleHistoire(titre = 'Mon histoire'){ return { id:nouvelId('h'), titre:txt(titre, 60), scenes:[nouvelleScene()], t:Date.now() }; }
export function saneHistoire(h){ return { id:txt(h && h.id || nouvelId('h'), 40), titre:txt(h && h.titre || 'Mon histoire', 60), t:num(h && h.t, Date.now()),
  scenes:(Array.isArray(h && h.scenes) && h.scenes.length ? h.scenes : [nouvelleScene()]).slice(0, LIMITES.scenes).map(saneScene) }; }
export function deplaceScene(h, i, sens){ const j = i + sens; if(j < 0 || j >= h.scenes.length) return false; const [s] = h.scenes.splice(i, 1); h.scenes.splice(j, 0, s); return true; }
export function dupliqueScene(h, i){ if(h.scenes.length >= LIMITES.scenes || !h.scenes[i]) return null; const c = JSON.parse(JSON.stringify(h.scenes[i])); c.id = nouvelId('s'); h.scenes.splice(i + 1, 0, c); return c; }
// la lecture : les bulles dans l'ordre (de haut en bas, puis de gauche à droite), avec qui parle
export function lecture(sc){ return sc.elems.filter(e => e.k === 'bulle' && e.texte.trim()).sort((a, b) => (a.y - b.y) || (a.x - b.x)).map(b => ({ id:b.id, texte:b.texte, sorte:b.sorte, qui:b.qui ? (trouve(sc, b.qui) || {}).perso || null : null })); }

/* ---------- les gemmes, la boutique, le coffre ---------- */
export function nouvelEtat(){ return { gemmes:0, inv:[], reclame:[], histo:[], bienvenue:false }; }
export function bienvenue(E){ if(E.bienvenue) return 0; E.bienvenue = true; E.gemmes += BIENVENUE; return BIENVENUE; }
export const possede = (E, id) => E.inv.includes(id);
export function achete(E, article){
  if(!article || possede(E, article[0])) return { ok:false, pourquoi:'deja' };
  if(E.gemmes < article[2]) return { ok:false, pourquoi:'gemmes', manque:article[2] - E.gemmes };
  E.gemmes -= article[2]; E.inv.push(article[0]); return { ok:true };
}
// le coffre : 20 gemmes, rareté tirée (65/25/9/1), un objet de cette rareté au hasard ; doublon = 10 gemmes rendues
export function tirage(E, catalogue, r1 = Math.random(), r2 = Math.random(), actif = true){
  if(!actif) return { ok:false, pourquoi:'ferme' };
  if(E.gemmes < COFFRE) return { ok:false, pourquoi:'gemmes', manque:COFFRE - E.gemmes };
  let acc = 0, rarete = RARETES[RARETES.length - 1][0]; const tot = RARETES.reduce((a, r) => a + r[1], 0);
  for(const [r, p] of RARETES){ acc += p / tot; if(r1 < acc){ rarete = r; break; } }
  let l = catalogue.filter(a => a[3] === rarete); if(!l.length) l = catalogue;
  const art = l[Math.min(l.length - 1, Math.floor(r2 * l.length))];
  E.gemmes -= COFFRE; let doublon = false;
  if(possede(E, art[0])){ E.gemmes += DOUBLON; doublon = true; } else E.inv.push(art[0]);
  E.histo.push(art[0]); if(E.histo.length > 50) E.histo.shift();
  return { ok:true, article:art, rarete, doublon };
}
// les petits jeux : gemmes = score / 20 (0 à 50), une seule fois par partie (runId)
export const gemmesDe = score => Math.max(0, Math.min(50, Math.floor(score / 20)));
export function recompense(E, res){
  if(!res || !res.runId || E.reclame.includes(res.runId)) return 0;
  const g = res.completed === false ? 0 : gemmesDe(num(res.score)); E.reclame.push(res.runId); if(E.reclame.length > 60) E.reclame.shift(); E.gemmes += g; return g;
}
export const scoreMemoire = (essais, secondes) => Math.max(0, Math.round(300 - 5 * essais - secondes));
export const scoreAttrape = (etoiles, obstacles) => Math.max(0, etoiles * 10 - obstacles * 5);
export const scoreHabille = (bons, essais) => Math.max(0, bons * 60 - Math.max(0, essais - bons) * 10);
