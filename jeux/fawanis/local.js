// Fawanis (فوانيس) — la partie contre l'ordinateur (06/12, après la remarque de Salma : « les personnages ne bougent pas,
// je suis toujours Gardien »). Le même arbitre que api/fawanis.php, mais dans la tablette, avec des robots qui marchent,
// font leurs tâches, endorment (s'ils sont le Farceur), signalent, parlent et votent d'après ce qu'ils ont vu.
// Sans dessin : importable dans Node (docs/fawanis/test-solo.mjs).
import * as R from './regles.js';

// ---------- se déplacer dans la médina : une grille de 20 unités et un chemin lissé ----------
const C = 20, NX = Math.ceil(R.W / C), NY = Math.ceil(R.H / C);
const OK = new Uint8Array(NX * NY);
for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) OK[y * NX + x] = R.libre(x * C + C / 2, y * C + C / 2) ? 1 : 0;
const centre = i => ({ x: (i % NX) * C + C / 2, y: Math.floor(i / NX) * C + C / 2 });
function caseDe(x, y) {
  const cx = Math.max(0, Math.min(NX - 1, Math.floor(x / C))), cy = Math.max(0, Math.min(NY - 1, Math.floor(y / C)));
  if (OK[cy * NX + cx]) return cy * NX + cx;
  let mieux = -1, dm = 1e9;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const a = cx + dx, b = cy + dy; if (a < 0 || b < 0 || a >= NX || b >= NY || !OK[b * NX + a]) continue;
    const d = dx * dx + dy * dy; if (d < dm) { dm = d; mieux = b * NX + a; }
  }
  return mieux;
}
function aVue(a, b) { const d = R.distance(a, b), n = Math.ceil(d / 6); for (let i = 1; i <= n; i++) { const k = i / n; if (!R.libre(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)) return false; } return true; }
export function chemin(a, b) {
  const s = caseDe(a.x, a.y), f = caseDe(b.x, b.y); if (s < 0 || f < 0) return [];
  const prev = new Int32Array(NX * NY).fill(-1); prev[s] = s; const file = [s];
  for (let q = 0; q < file.length && prev[f] < 0; q++) {
    const i = file[q], x = i % NX, y = (i - x) / NX;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = x + dx, b2 = y + dy; if (a2 < 0 || b2 < 0 || a2 >= NX || b2 >= NY) continue; const j = b2 * NX + a2; if (!OK[j] || prev[j] >= 0) continue; prev[j] = i; file.push(j); }
  }
  if (prev[f] < 0) return [];
  const cases = []; for (let i = f; i !== s; i = prev[i]) cases.push(centre(i)); cases.reverse();
  if (R.libre(b.x, b.y)) cases.push({ x: b.x, y: b.y });
  const out = []; let cur = a, i = 0;   // lissage : on va tout droit jusqu'au point le plus loin qu'on voit
  while (i < cases.length) { let j = cases.length - 1; while (j > i && !aVue(cur, cases[j])) j--; out.push(cases[j]); cur = cases[j]; i = j + 1; }
  return out;
}
// Un marcheur : suit son chemin, recalcule s'il est coincé.
export class Marcheur {
  constructor(x, y, vitesse = 0.8) { this.x = x; this.y = y; this.v = vitesse; this.but = null; this.ch = []; this.bloque = 0; }
  va(p) { if (this.but && R.distance(this.but, p) < 8 && this.ch.length) return; this.but = { x: p.x, y: p.y }; this.ch = chemin(this, p); this.bloque = 0; }
  arrete() { this.but = null; this.ch = []; }
  arrive(r = 10) { return !this.but || R.distance(this, this.but) <= r; }
  // la direction voulue pour ce pas (ou [0, 0])
  dir() {
    // un pas fait jusqu'à ~20 unités (100 ms) : on passe au point suivant un peu avant, sinon on danse autour
    while (this.ch.length > 1 && R.distance(this, this.ch[0]) < 16) this.ch.shift();
    if (this.ch.length === 1 && R.distance(this, this.ch[0]) < 4) this.ch.shift();
    if (!this.ch.length) return [0, 0];
    const p = this.ch[0], dx = p.x - this.x, dy = p.y - this.y, n = Math.hypot(dx, dy) || 1;
    const k = this.ch.length === 1 ? Math.min(1, n / (R.VITESSE * 0.1)) : 1;   // on ralentit sur le dernier point
    return [dx / n * this.v * k, dy / n * this.v * k];
  }
  pas(dt) {
    const [dx, dy] = this.dir(); if (!dx && !dy) return;
    const [x, y] = R.deplace(this.x, this.y, dx, dy, dt);
    if (Math.hypot(x - this.x, y - this.y) < 0.3) { if ((this.bloque += dt) > 0.8 && this.but) { this.ch = chemin(this, this.but); this.bloque = 0; } }
    else this.bloque = 0;
    this.x = x; this.y = y;
  }
}

// ---------- utilitaires ----------
class Non extends Error { constructor(e, m) { super(m); this.e = e; this.fw = true; } }
const non = (e, m) => { throw new Non(e, m); };
const TOL = 14;
export function lieuProche(x, y) {
  const l = R.lieuDe(x, y); if (l) return l;
  let mieux = 'place', dm = 1e9;
  for (const k of R.ORDRE_LIEUX) { const L = R.LIEUX[k], d = Math.hypot(L.x + L.w / 2 - x, L.y + L.h / 2 - y); if (d < dm) { dm = d; mieux = k; } }
  return mieux;
}
function pointDans(lieu, h) { const L = R.LIEUX[lieu]; for (let k = 0; k < 20; k++) { const x = L.x + 40 + h() * (L.w - 80), y = L.y + 40 + h() * (L.h - 80); if (R.libre(x, y)) return { x, y }; } return { x: L.x + L.w / 2, y: L.y + L.h / 2 }; }
const placeDepart = i => { const a = i * 0.785398; return [Math.round((R.DEPART.x + Math.cos(a) * 60) * 100) / 100, Math.round((R.DEPART.y - 30 + Math.sin(a) * 45) * 100) / 100]; };

// ---------- l'arbitre local ----------
// o = { nom, robots (3 à 7), role ('hasard' | 'gardien' | 'farceur'), graine?, hasard? (fonction 0..1, pour les tests) }
export class Partie {
  constructor(o) {
    this.o = o; this.t = 0; this.h = o.hasard || Math.random;
    const n = Math.max(R.JOUEURS_MIN - 1, Math.min(R.JOUEURS_MAX - 1, o.robots | 0 || 4));
    const noms = R.NOMS.filter(x => x !== o.nom); for (let i = noms.length - 1; i > 0; i--) { const j = Math.floor(this.h() * (i + 1)); [noms[i], noms[j]] = [noms[j], noms[i]]; }
    this.S = { code: '🤖', phase: 'salon', j: {}, g: null, fin: null, manche: 0 };
    this.ajoute('j1', o.nom || 'Toi', !!o.j1Robot);
    for (let i = 0; i < n; i++) this.ajoute('j' + (i + 2), noms[i], true);
    this.demarre();
  }
  ajoute(pid, nom, bot) {
    const motif = R.MOTIFS[Object.keys(this.S.j).length % R.MOTIFS.length].id;
    this.S.j[pid] = { nom, motif, bot, role: null, etat: 'actif', raison: null, cloche: false, nm: 0, x: R.DEPART.x, y: R.DEPART.y, dx: 0, dy: 0 };
  }
  ids() { return Object.keys(this.S.j); }
  actifs() { return this.ids().filter(p => this.S.j[p].etat === 'actif'); }
  gardiensActifs() { return this.actifs().filter(p => this.S.j[p].role === 'gardien'); }
  evt(txt) { const g = this.S.g; g.eid++; g.evts.push([g.eid, txt]); if (g.evts.length > 12) g.evts.shift(); }

  demarre() {
    const S = this.S, ids = this.ids(), bots = ids.filter(p => p !== 'j1');
    const f = this.o.role === 'farceur' ? 'j1' : this.o.role === 'gardien' ? bots[Math.floor(this.h() * bots.length)] : ids[Math.floor(this.h() * ids.length)];
    const graine = this.o.graine || Math.floor(this.h() * 1e9).toString(36);
    const gardiens = []; let i = 0;
    for (const pid of ids) {
      const j = S.j[pid]; j.role = pid === f ? 'farceur' : 'gardien'; j.etat = 'actif'; j.raison = null; j.cloche = false; j.nm = 0;
      [j.x, j.y] = placeDepart(i++); j.dx = j.dy = 0; if (j.role === 'gardien') gardiens.push(pid);
      if (j.bot) j.ia = this.cerveau(pid);
    }
    S.manche++;
    S.g = { graine, actif: 0, objectif: gardiens.length, taches: R.distribue(gardiens, graine), faux: { [f]: R.factices(graine) }, fauxFaites: {}, faites: {},
      farceDispo: R.FARCE_DEBUT, panneDispo: R.FARCE_DEBUT, panne: null, marq: [], reunions: 0, reunionDispo: 0, evts: [], eid: 0, reu: null, manche: S.manche };
    S.phase = 'jeu'; S.fin = null;
    this.evt('La nuit tombe : rallumez les lanternes avant l’aube !');
  }
  sortie(pid, raison) {
    const S = this.S, j = S.j[pid]; if (j.etat !== 'actif') return;
    j.etat = 'obs'; j.raison = raison; j.dx = j.dy = 0;
    if (j.role === 'gardien') S.g.taches = R.redistribue(S.g.taches, S.g.faites, [pid], this.gardiensActifs());
    if (raison === 'quitte') this.evt(j.nom + ' a quitté la médina.');
  }
  verifieFin() {
    const S = this.S; if (S.phase !== 'jeu' && S.phase !== 'reunion') return;
    const g = S.g; let farceurSorti = false; for (const p of this.ids()) if (S.j[p].role === 'farceur' && S.j[p].etat !== 'actif') farceurSorti = true;
    const quitte = S.j.j1.etat !== 'actif' && S.j.j1.raison === 'quitte' && S.j.j1.role === 'farceur';
    const motif = quitte ? 'farceur-parti' : R.fin({ farceurSorti, faites: Object.keys(g.faites).length, objectif: g.objectif, gardiensActifs: this.gardiensActifs().length, actif: g.actif });
    if (!motif) return;
    const roles = {}; for (const p of this.ids()) roles[p] = S.j[p].role;
    S.phase = 'fin'; g.reu = null;
    S.fin = { motif, gagnant: motif.startsWith('gardiens') || motif === 'farceur-parti' ? 'gardiens' : 'farceur', roles, t: this.t };
  }
  reunion(motif, par, victime, lieu) {
    const S = this.S;
    for (const p of this.ids()) { const j = S.j[p]; j.dx = j.dy = 0; j.nm = 0; j.lieuReu = lieuProche(j.x, j.y); if (j.ia) { j.ia.m.arrete(); j.ia.parle = this.t + 1.5 + this.h() * 4; j.ia.vote = null; j.ia.dits = {}; } }
    S.phase = 'reunion';
    S.g.reu = { motif, par, victime, lieu, phase: 'parle', debut: this.t, fin: this.t + R.DISCUSSION, msgs: [], votes: {}, res: null };
    this.evt(S.j[par].nom + (motif === 'signal' ? ' a trouvé une lanterne éteinte : réunion !' : ' a sonné la cloche : réunion !'));
    for (const p of this.ids()) if (S.j[p].ia) this.preparerReunion(p);
  }

  // L'horloge : dt secondes de plus.
  avance(dt) {
    const S = this.S; this.t += dt;
    if (S.phase === 'jeu') {
      const g = S.g;
      for (const p of this.ids()) {
        const j = S.j[p]; if (j.etat !== 'actif' || (!j.dx && !j.dy)) continue;
        const [x, y] = R.deplace(j.x, j.y, j.dx, j.dy, dt);
        if (j.ia) { const M = j.ia.m; if (Math.hypot(x - j.x, y - j.y) < 0.3) { if ((M.bloque += dt) > 0.8 && M.but) { M.x = x; M.y = y; M.ch = chemin(M, M.but); M.bloque = 0; } } else M.bloque = 0; M.x = x; M.y = y; }
        j.x = x; j.y = y;
      }
      g.actif = Math.min(R.DUREE, g.actif + dt);
      if (g.panne && g.actif >= g.panne.fin) { g.panne = null; this.evt('La roue des lanternes repart toute seule.'); }
    } else if (S.phase === 'reunion') {
      const r = S.g.reu;
      if (r.phase === 'parle' && this.t >= r.fin) { r.phase = 'vote'; r.fin = this.t + R.VOTE; }
      if (r.phase === 'vote') {
        const act = this.actifs(), tous = act.every(a => r.votes[a] !== undefined);
        if (this.t >= r.fin || tous) {
          const v = {}; for (const k of Object.keys(r.votes)) if (act.includes(k)) v[k] = r.votes[k];
          const res = R.resultatVote(v); r.res = { sort: res.sort, compte: res.compte, passer: res.passer, role: null };
          r.phase = 'resultat'; r.fin = this.t + R.RESULTAT;
          if (res.sort !== null) this.sortie(res.sort, 'vote');
          this.verifieFin(); return;
        }
      }
      if (r.phase === 'resultat' && this.t >= r.fin) {
        let i = 0; for (const p of this.actifs()) { const j = S.j[p]; [j.x, j.y] = placeDepart(i++); j.dx = j.dy = 0; if (j.ia) { j.ia.m.x = j.x; j.ia.m.y = j.y; j.ia.m.arrete(); j.ia.attente = this.t + 1 + this.h() * 2; } }
        S.g.reu = null; S.g.reunionDispo = S.g.actif + R.REUNION_DELAI; S.phase = 'jeu';
        for (const p of this.ids()) if (S.j[p].ia) { const s = S.j[p].ia.sus; for (const k of Object.keys(s)) s[k] *= 0.6; }
        this.evt('Tout le monde retourne sur la Place.');
      }
    }
    this.verifieFin();
  }

  // Une action (la même liste que le serveur). Lance une erreur Non si c'est refusé.
  action(pid, act) {
    const S = this.S, k = String(act.k || ''), j = S.j[pid], ph = S.phase, g = S.g, actif = j.etat === 'actif';
    const pres = (p, portee) => R.distance(j, p) <= portee + TOL;
    switch (k) {
      case 'tache': {
        if (ph !== 'jeu' || !actif) non('phase', "Ce n'est pas le moment.");
        const id = String(act.p || ''), P = R.POSTE[id]; if (!P) non('poste', 'Poste inconnu.');
        const farceur = j.role === 'farceur', liste = farceur ? (g.faux[pid] || []) : (g.taches[pid] || []);
        if (!liste.includes(id)) non('pas-a-toi', "Ce n'est pas une de tes tâches.");
        if (!farceur && g.faites[id]) non('deja', 'Déjà faite !');
        if (!pres(P, R.PORTEE)) non('loin', 'Approche-toi du poste.');
        if (g.panne) non('panne', 'La roue des lanternes est en panne : il faut la réparer.');
        if (!R.verifie(P.type, R.grainePoste(g.graine, id), act.r ?? '')) non('faux', 'Pas tout à fait. Essaie encore !');
        if (farceur) g.fauxFaites[id] = 1; else g.faites[id] = pid;
        return;
      }
      case 'farce': {
        if (ph !== 'jeu' || !actif || j.role !== 'farceur') non('phase', "Ce n'est pas le moment.");
        const c = String(act.c || ''), cj = S.j[c];
        if (!cj || cj.etat !== 'actif' || cj.role !== 'gardien') non('cible', 'Personne ici.');
        if (g.actif < g.farceDispo) non('attente', 'Pas encore : attends un peu.');
        if (!pres(cj, R.PORTEE_FARCE)) non('loin', 'Trop loin.');
        const lieu = R.lieuDe(cj.x, cj.y);
        g.marq.push({ id: 'm' + (g.marq.length + 1), x: cj.x, y: cj.y, pid: c, traite: false, lieu, t: this.t });
        g.farceDispo = g.actif + R.FARCE_DELAI;
        this.temoins(pid, c, lieu);
        this.sortie(c, 'farce'); return;
      }
      case 'panne':
        if (ph !== 'jeu' || !actif || j.role !== 'farceur') non('phase', "Ce n'est pas le moment.");
        if (!pres(R.PANNE_POINT, R.PORTEE)) non('loin', "Va jusqu'à la roue des lanternes.");
        if (g.panne || g.actif < g.panneDispo) non('attente', 'Pas encore : attends un peu.');
        g.panne = { fin: g.actif + R.PANNE_DUREE }; g.panneDispo = g.actif + R.PANNE_DELAI;
        this.evt('Panne ! La roue des lanternes est bloquée.'); return;
      case 'repare':
        if (ph !== 'jeu' || !actif || j.role !== 'gardien') non('phase', "Ce n'est pas le moment.");
        if (!g.panne) non('rien', "Il n'y a pas de panne.");
        if (!pres(R.PANNE_POINT, R.PORTEE)) non('loin', "Va jusqu'à la roue des lanternes.");
        g.panne = null; this.evt(j.nom + ' a réparé la roue des lanternes.'); return;
      case 'signale': {
        if (ph !== 'jeu' || !actif) non('phase', "Ce n'est pas le moment.");
        const m = g.marq.find(x => x.id === act.m);
        if (!m || m.traite) non('deja', 'Déjà signalée.');
        if (!pres(m, R.PORTEE_SIGNAL)) non('loin', 'Trop loin.');
        m.traite = true; this.reunion('signal', pid, m.pid, m.lieu); return;
      }
      case 'cloche':
        if (ph !== 'jeu' || !actif) non('phase', "Ce n'est pas le moment.");
        if (!pres(R.CLOCHE, R.PORTEE_CLOCHE)) non('loin', "Va jusqu'à la cloche de la Place.");
        if (j.cloche) non('deja', 'Tu as déjà sonné la cloche.');
        if (g.reunions >= R.REUNIONS_MAX) non('max', 'Plus de réunion possible.');
        if (g.actif < g.reunionDispo) non('attente', 'La cloche se repose encore un peu.');
        j.cloche = true; g.reunions++; this.reunion('cloche', pid, null, null); return;
      case 'msg': {
        if (ph !== 'reunion' || !actif || g.reu.phase !== 'parle') non('phase', "Ce n'est pas le moment.");
        const m = act.m | 0, M = R.MESSAGES[m]; if (!M || act.m < 0) non('msg', 'Message inconnu.');
        const p = Array.isArray(act.p) ? act.p.map(String) : [];
        M.p.forEach((type, i) => { if (type === 'lieu' && !R.ORDRE_LIEUX.includes(p[i])) non('msg', 'Lieu inconnu.'); if (type === 'joueur' && !S.j[p[i]]) non('msg', 'Joueur inconnu.'); });
        if (j.nm >= 6 || g.reu.msgs.length >= 60) non('assez', 'Tu as déjà beaucoup parlé !');
        j.nm++; const par = p.slice(0, M.p.length); g.reu.msgs.push([pid, m, par]);
        for (const q of this.ids()) if (S.j[q].ia && q !== pid) this.ecoute(q, pid, m, par);
        return;
      }
      case 'vote': {
        if (ph !== 'reunion' || !actif || g.reu.phase !== 'vote') non('phase', "Ce n'est pas le moment.");
        if (g.reu.votes[pid] !== undefined) non('deja', 'Tu as déjà voté.');
        const c = String(act.c || '');
        if (c !== 'passer' && (!S.j[c] || S.j[c].etat !== 'actif')) non('cible', 'On ne peut pas voter pour ce joueur.');
        g.reu.votes[pid] = c; return;
      }
      case 'revanche':
        if (ph !== 'fin') non('phase', "Ce n'est pas le moment.");
        this.demarre(); return;
      case 'quitte':
        if (ph === 'jeu' || ph === 'reunion') this.sortie(pid, 'quitte');
        this.verifieFin(); return;
    }
    non('action', 'Action inconnue.');
  }

  // ---------- ce que voit un joueur (comme fws_vue) ----------
  vue(pid) {
    const S = this.S, me = S.j[pid], g = S.g, ph = S.phase;
    const v = { code: S.code, phase: ph, moi: pid, hote: true, solo: true, libres: [],
      joueurs: this.ids().map(q => ({ id: q, nom: S.j[q].nom, motif: S.j[q].motif, pret: true, etat: S.j[q].etat, connecte: true, parti: false })) };
    v.role = me.role; v.etat = me.etat; v.raison = me.raison;
    v.jeu = { actif: Math.round(g.actif * 100) / 100, duree: R.DUREE, progres: Object.keys(g.faites).length, objectif: g.objectif,
      panne: g.panne ? Math.round((g.panne.fin - g.actif) * 10) / 10 : null, reunions: g.reunions, reunionsMax: R.REUNIONS_MAX,
      reunionReste: Math.max(0, Math.round((g.reunionDispo - g.actif) * 10) / 10), cloche: me.cloche, evts: g.evts.slice(), manche: g.manche };
    const actif = me.etat === 'actif', t2 = [];
    if (actif) {
      const liste = me.role === 'farceur' ? (g.faux[pid] || []) : (g.taches[pid] || []);
      for (const id of liste) { const P = R.POSTE[id]; t2.push({ id, type: P.type, lieu: P.lieu, x: P.x, y: P.y, graine: R.grainePoste(g.graine, id), faite: me.role === 'farceur' ? !!g.fauxFaites[id] : !!g.faites[id] }); }
    }
    v.taches = t2;
    if (me.role === 'farceur' && actif) v.farceur = { farce: Math.max(0, Math.round((g.farceDispo - g.actif) * 10) / 10), panne: Math.max(0, Math.round((g.panneDispo - g.actif) * 10) / 10) };
    const pos = [];
    if (ph === 'fin' || (actif && ph === 'jeu') || (!actif && ph === 'jeu')) {
      for (const q of this.ids()) { const j = S.j[q]; if (j.etat !== 'actif' && ph !== 'fin') continue;
        // endormi, on regarde toute la médina (comme un fantôme) : c'est plus amusant contre l'ordinateur
        if (q === pid || ph === 'fin' || !actif || R.distance(me, j) <= R.VUE) pos.push({ id: q, x: j.x, y: j.y }); }
    }
    v.pos = pos;
    v.marq = actif && ph === 'jeu' ? g.marq.filter(m => !m.traite && R.distance(me, m) <= R.VUE).map(m => ({ id: m.id, x: m.x, y: m.y, pid: m.pid })) : [];
    if (ph === 'reunion' && g.reu) {
      const r = g.reu;
      v.reu = { motif: r.motif, par: r.par, victime: r.victime, lieu: r.lieu, phase: r.phase, reste: Math.max(0, Math.round((r.fin - this.t) * 10) / 10),
        msgs: r.msgs.slice(), aVote: Object.keys(r.votes), monVote: r.votes[pid] ?? null, res: r.phase === 'resultat' ? r.res : null };
    }
    if (ph === 'fin') v.fin = S.fin;
    return v;
  }

  // ======================= les robots =======================
  cerveau(pid) {
    const j = this.S.j[pid];
    return { m: new Marcheur(j.x, j.y, 0.78 + this.h() * 0.12), sus: {}, hist: {}, attente: this.t + 1 + this.h() * 2.5, occupe: 0, but: null,
      prochaineTache: this.t + 60 + this.h() * 60, detour: true, reagit: {}, cible: null, chasse: 0, parle: 0, dits: {}, vote: null, temoin: null };
  }
  // Qui a vu le Farceur endormir quelqu'un ?
  temoins(f, victime, lieu) {
    const S = this.S, F = S.j[f];
    for (const q of this.actifs()) { if (q === f || q === victime || !S.j[q].ia || S.j[q].role !== 'gardien') continue;
      if (R.distance(S.j[q], F) <= R.VUE) { const ia = S.j[q].ia; ia.sus[f] = (ia.sus[f] || 0) + 6; ia.temoin = { qui: f, lieu: lieu || lieuProche(F.x, F.y) }; } }
  }
  // Les robots regardent autour d'eux : qui est où.
  observe() {
    const S = this.S, act = this.actifs();
    for (const q of act) { const ia = S.j[q].ia; if (!ia) continue;
      for (const o of act) { if (o === q || R.distance(S.j[q], S.j[o]) > R.VUE) continue;
        const l = R.lieuDe(S.j[o].x, S.j[o].y); if (!l) continue;
        const h = ia.hist[o] || (ia.hist[o] = []); const der = h[h.length - 1];
        if (der && der.l === l) der.t = this.t; else { h.push({ l, t: this.t }); if (h.length > 8) h.shift(); } } }
  }
  // Un pas de réflexion pour chaque robot (dt secondes).
  robots(dt) {
    const S = this.S;
    if (S.phase === 'jeu') {
      this.observe();
      for (const q of this.actifs()) { const j = S.j[q]; if (!j.ia) continue; if (j.role === 'farceur') this.farceur(q); else this.gardien(q); const [dx, dy] = j.ia.m.dir(); j.dx = dx; j.dy = dy; }
    } else if (S.phase === 'reunion') this.robotsReunion();
  }
  essaie(pid, act) { try { this.action(pid, act); return true; } catch (e) { if (!e.fw) throw e; return false; } }
  // va vers p et, une fois arrivé, renvoie vrai
  vers(ia, p, portee) { if (R.distance(ia.m, p) <= portee) { ia.m.arrete(); return true; } ia.m.va(p); return false; }
  promenade(pid) {
    const ia = this.S.j[pid].ia;
    if (ia.but && R.distance(ia.m, ia.but) > 14) { ia.m.va(ia.but); return; }
    if (ia.but) { ia.but = null; ia.attente = this.t + 2 + this.h() * 4; ia.m.arrete(); return; }
    if (this.t < ia.attente) return;
    ia.but = pointDans(R.ORDRE_LIEUX[Math.floor(this.h() * 6)], this.h); ia.m.va(ia.but);
  }
  gardien(pid) {
    const S = this.S, j = S.j[pid], ia = j.ia, g = S.g;
    if (this.t < ia.attente && !ia.but) return;
    // 1. un Gardien endormi en vue : on va le signaler (après un petit temps de réaction)
    const m = g.marq.find(x => !x.traite && R.distance(j, x) <= R.VUE);
    if (m) { if (!ia.reagit[m.id]) ia.reagit[m.id] = this.t + 0.8 + this.h() * 1.5;
      if (this.t >= ia.reagit[m.id] && this.vers(ia, m, R.PORTEE_SIGNAL - 20)) this.essaie(pid, { k: 'signale', m: m.id }); else if (this.t < ia.reagit[m.id]) ia.m.arrete();
      return; }
    // 2. la roue est bloquée : les deux plus proches y vont
    if (g.panne) { const proches = this.gardiensActifs().sort((a, b) => R.distance(S.j[a], R.PANNE_POINT) - R.distance(S.j[b], R.PANNE_POINT)).slice(0, 2);
      if (proches.includes(pid)) { if (this.vers(ia, R.PANNE_POINT, R.PORTEE - 15)) this.essaie(pid, { k: 'repare' }); return; } }
    // 3. on est sûr de quelqu'un : on sonne la cloche
    const [qui, n] = this.suspect(pid);
    if (qui && n >= 4.5 && !j.cloche && g.reunions < R.REUNIONS_MAX && g.actif >= g.reunionDispo) { if (this.vers(ia, R.CLOCHE, R.PORTEE_CLOCHE - 25)) this.essaie(pid, { k: 'cloche' }); return; }
    // 4. une tâche (pas tout de suite : les robots laissent du temps au joueur)
    const mes = (g.taches[pid] || []).filter(id => !g.faites[id]);
    if (mes.length && this.t >= ia.prochaineTache) {
      if (ia.detour && this.h() < 0.5) { ia.detour = false; ia.but = pointDans(R.ORDRE_LIEUX[Math.floor(this.h() * 6)], this.h); }
      ia.detour = false;
      if (ia.but) { this.promenade(pid); return; }
      const P = mes.map(id => R.POSTE[id]).sort((a, b) => R.distance(j, a) - R.distance(j, b))[0];
      if (!this.vers(ia, P, R.PORTEE - 25)) { ia.occupe = 0; return; }
      if (!ia.occupe) ia.occupe = this.t + 7 + this.h() * 5;   // il travaille au poste
      if (this.t >= ia.occupe) { const d = R.defi(P.type, R.grainePoste(g.graine, P.id));
        if (this.essaie(pid, { k: 'tache', p: P.id, r: String(d.but) })) { ia.occupe = 0; ia.detour = true; ia.prochaineTache = this.t + 50 + this.h() * 50; ia.attente = this.t + 1; } }
      return;
    }
    this.promenade(pid);
  }
  farceur(pid) {
    const S = this.S, j = S.j[pid], ia = j.ia, g = S.g;
    if (this.t < ia.attente && !ia.but && !ia.cible) return;
    const autres = q => this.actifs().filter(o => o !== pid && o !== q && R.distance(S.j[o], j) <= R.VUE).length;
    // la chasse : un Gardien seul, personne pour voir
    if (ia.cible) {
      const c = S.j[ia.cible];
      if (!c || c.etat !== 'actif' || this.t > ia.chasse || autres(ia.cible) > 0 || g.actif < g.farceDispo) { ia.cible = null; ia.but = null; }
      else { if (this.vers(ia, c, R.PORTEE_FARCE - 30)) { if (this.essaie(pid, { k: 'farce', c: ia.cible })) { ia.cible = null; ia.but = pointDans(this.loinDe(c), this.h); ia.m.va(ia.but); } } else ia.m.va(c); return; }
    }
    if (g.actif >= g.farceDispo) {
      const proies = this.gardiensActifs().filter(q => R.distance(S.j[q], j) <= R.VUE && autres(q) === 0);
      if (proies.length && this.h() < 0.5) { ia.cible = proies[Math.floor(this.h() * proies.length)]; ia.chasse = this.t + 9; ia.but = null; return; }
    }
    // bloquer la roue de temps en temps
    if (!g.panne && g.actif >= g.panneDispo && g.actif > 50 && (ia.veutPanne || (ia.veutPanne = this.h() < 0.02))) {
      if (this.vers(ia, R.PANNE_POINT, R.PORTEE - 15)) { if (this.essaie(pid, { k: 'panne' })) { ia.veutPanne = false; ia.but = pointDans(R.ORDRE_LIEUX[Math.floor(this.h() * 6)], this.h); ia.m.va(ia.but); } }
      return;
    }
    // une lanterne éteinte en vue : parfois il la signale lui-même, pour avoir l'air innocent
    const m = g.marq.find(x => !x.traite && R.distance(j, x) <= R.VUE);
    if (m && ia.signale === undefined) ia.signale = this.h() < 0.25;
    if (m && ia.signale) { if (this.vers(ia, m, R.PORTEE_SIGNAL - 20)) { this.essaie(pid, { k: 'signale', m: m.id }); ia.signale = undefined; } return; }
    // faire semblant : ses fausses tâches, ou suivre un Gardien de loin
    if (!ia.but && this.t >= ia.attente) {
      const r = this.h(), gs = this.gardiensActifs();
      if (r < 0.4) { const f = (g.faux[pid] || [])[Math.floor(this.h() * 2)]; ia.but = f ? { x: R.POSTE[f].x, y: R.POSTE[f].y + 30 } : null; }
      else if (r < 0.75 && gs.length) { const c = S.j[gs[Math.floor(this.h() * gs.length)]]; ia.but = pointDans(lieuProche(c.x, c.y), this.h); }
      if (!ia.but || !R.libre(ia.but.x, ia.but.y)) ia.but = pointDans(R.ORDRE_LIEUX[Math.floor(this.h() * 6)], this.h);
    }
    this.promenade(pid);
  }
  loinDe(p) { const l = lieuProche(p.x, p.y), autres = R.ORDRE_LIEUX.filter(k => k !== l); return autres[Math.floor(this.h() * autres.length)]; }
  suspect(pid) { let qui = null, n = 0; const s = this.S.j[pid].ia.sus; for (const k of Object.keys(s)) if (this.S.j[k] && this.S.j[k].etat === 'actif' && s[k] > n) { n = s[k]; qui = k; } return [qui, n]; }

  // ---------- la réunion ----------
  preparerReunion(pid) {
    const S = this.S, ia = S.j[pid].ia, r = S.g.reu;
    // qui a-t-on vu au lieu de la victime, juste avant ?
    if (S.j[pid].role === 'gardien' && r.motif === 'signal' && r.lieu) {
      const m = S.g.marq.find(x => x.pid === r.victime); const tf = m ? m.t : this.t;
      for (const [o, h] of Object.entries(ia.hist)) if (o !== r.victime && h.some(e => e.l === r.lieu && e.t >= tf - 15 && e.t <= tf + 3)) ia.sus[o] = (ia.sus[o] || 0) + 1.5;
    }
  }
  robotsReunion() {
    const S = this.S, r = S.g.reu;
    for (const q of this.actifs()) {
      const j = S.j[q], ia = j.ia; if (!ia) continue;
      if (r.phase === 'parle' && this.t >= ia.parle && j.nm < 3) { const msg = this.quoiDire(q); if (msg) this.essaie(q, { k: 'msg', m: msg[0], p: msg[1] }); ia.parle = this.t + 2.5 + this.h() * 4; }
      if (r.phase === 'vote' && r.votes[q] === undefined) { if (!ia.vote) ia.vote = this.t + 1.5 + this.h() * 5; if (this.t >= ia.vote) this.essaie(q, { k: 'vote', c: this.quiVoter(q) }); }
    }
  }
  quoiDire(pid) {
    const S = this.S, j = S.j[pid], ia = j.ia, r = S.g.reu, dit = ia.dits, f = j.role === 'farceur';
    if (!dit.lieu) { dit.lieu = 1;
      let l = j.lieuReu;
      if (f && (l === r.lieu || this.h() < 0.4)) { const a = R.ORDRE_LIEUX.filter(k => k !== r.lieu && k !== j.lieuReu); l = a[Math.floor(this.h() * a.length)]; }
      return [0, [l]]; }
    if (f) {
      if (ia.accuse && !dit.pasMoi) { dit.pasMoi = 1; return [5, []]; }
      if (ia.accuse && !dit.contre && S.j[ia.accuse].etat === 'actif') { dit.contre = 1; return [3, [ia.accuse]]; }
      if (!dit.x && this.h() < 0.5) { dit.x = 1; const gs = this.gardiensActifs().filter(q => q !== pid); if (gs.length) return [3, [gs[Math.floor(this.h() * gs.length)]]]; }
      if (!dit.fin) { dit.fin = 1; return [this.h() < 0.5 ? 2 : 6, []]; }
      return null;
    }
    if (ia.temoin && !dit.temoin && S.j[ia.temoin.qui].etat === 'actif') { dit.temoin = 1; return [1, [ia.temoin.qui, ia.temoin.lieu || 'place']]; }
    const [qui, n] = this.suspect(pid);
    if (qui && n >= 2.5 && !dit.sus) { dit.sus = 1; const h = (ia.hist[qui] || []).slice(-1)[0]; return h && !dit.vu ? (dit.vu = 1, dit.sus = 0, [1, [qui, h.l]]) : [3, [qui]]; }
    if (ia.accuse && !dit.pasMoi) { dit.pasMoi = 1; return [5, []]; }
    if (!dit.ami) { dit.ami = 1; const recent = Object.entries(ia.hist).filter(([o, h]) => o !== pid && S.j[o].etat === 'actif' && h.length && h[h.length - 1].l === j.lieuReu && this.t - h[h.length - 1].t < 8);
      if (recent.length && (ia.sus[recent[0][0]] || 0) < 2) return [4, [recent[0][0]]]; }
    if (!dit.fin) { dit.fin = 1; return [qui && n >= 1 ? 3 : this.h() < 0.5 ? 2 : 6, qui && n >= 1 ? [qui] : []]; }
    return null;
  }
  // Ce que les robots comprennent des messages des autres (et du joueur).
  ecoute(pid, qui, m, p) {
    const S = this.S, j = S.j[pid], ia = j.ia; if (j.etat !== 'actif') return;
    const sus = (k, d) => { if (k !== pid && S.j[k]) ia.sus[k] = (ia.sus[k] || 0) + d; };
    const accuse = x => { if (x === pid) { ia.accuse = qui; if (j.role === 'gardien') sus(qui, 1); } };
    if (j.role === 'farceur') { if ((m === 1 || m === 3) && p[0] === pid) accuse(p[0]); return; }
    const confiance = (ia.sus[qui] || 0) >= 3 ? 0.2 : 1;
    if (m === 0) {   // « J'étais à … » : est-ce que je l'ai vu ailleurs juste avant ?
      const h = (ia.hist[qui] || []).filter(e => e.t >= S.g.reu.debut - 20).slice(-1)[0];
      if (h && h.l !== p[0]) sus(qui, 3); else if (h) sus(qui, -0.5);
    }
    if (m === 1) { accuse(p[0]); if (p[0] !== pid) sus(p[0], 1.5 * confiance); }
    if (m === 3) { accuse(p[0]); if (p[0] !== pid) sus(p[0], 1 * confiance); }
    if (m === 4) { sus(p[0], -0.5); sus(qui, -0.3); }
  }
  quiVoter(pid) {
    const S = this.S, j = S.j[pid], r = S.g.reu;
    if (j.role === 'farceur') {
      const c = {}; for (const [q, m, p] of r.msgs) if ((m === 1 || m === 3) && p[0] !== pid && S.j[p[0]] && S.j[p[0]].etat === 'actif') c[p[0]] = (c[p[0]] || 0) + 1;
      const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
      if (best) return best[0]; if (j.ia.accuse && S.j[j.ia.accuse].etat === 'actif') return j.ia.accuse; return 'passer';
    }
    const [qui, n] = this.suspect(pid); return qui && n >= 2.5 ? qui : 'passer';
  }

  // ---------- un pas complet (appelé par la page toutes les 100 ms, ou par les tests) ----------
  pas(dt) { this.robots(dt); this.avance(dt); }
}
