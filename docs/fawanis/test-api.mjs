// Tests de l'arbitre PHP (api/fawanis.php), avec de vraies requêtes HTTP.
// Lancer d'abord : FAWANIS_TEST=1 php -S 127.0.0.1:8791 -t <dossier du site>   puis : node docs/fawanis/test-api.mjs [port]
import * as R from '../../jeux/fawanis/regles.js';
const PORT = process.argv[2] || 8791, URL = `http://127.0.0.1:${PORT}/api/fawanis.php`;
let ok = 0, ko = 0;
const vrai = (c, m) => { if (c) ok++; else { ko++; console.log('✗', m); } };
const post = async (b, brut) => { const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: brut ?? JSON.stringify(b) }); let j = null; try { j = await r.json(); } catch {} return { s: r.status, j }; };
let n = 0; const aid = () => 'a' + (++n) + '-' + Math.random().toString(36).slice(2);
class J {
  constructor(nom) { this.nom = nom; }
  async cree() { const r = await post({ a: 'cree', nom: this.nom }); this.cle = r.j.cle; this.code = r.j.vue.code; this.v = r.j.vue; this.id = r.j.vue.moi; return r; }
  async rejoint(code) { const r = await post({ a: 'rejoint', code, nom: this.nom }); if (r.j && r.j.cle) { this.cle = r.j.cle; this.code = code; this.v = r.j.vue; this.id = r.j.vue.moi; } return r; }
  async etat(act, dir, a) { const r = await post({ a: 'etat', code: this.code, cle: this.cle, act, dir, aid: act ? (a || aid()) : undefined }); if (r.j && r.j.vue) this.v = r.j.vue; this.r = r; return r; }
  async va(x, y) { return this.etat({ k: 'va', x, y }); }
}
const decale = (j, s) => j.etat({ k: 'decale', s });
async function salon(k, noms = R.NOMS) {
  const js = noms.slice(0, k).map(x => new J(x)); await js[0].cree();
  for (const j of js.slice(1)) await j.rejoint(js[0].code);
  for (const j of js) await j.etat({ k: 'pret', v: true });
  const d = await js[0].etat({ k: 'demarre' });
  for (const j of js) await j.etat();
  return js;
}
const roles = js => ({ f: js.find(j => j.v.role === 'farceur'), g: js.filter(j => j.v.role === 'gardien') });
const reponse = t => String(R.defi(t.type, t.graine).but);

// --- code invalide, taille, prénoms ---
vrai((await post({ a: 'rejoint', code: 'ZZZZ', nom: 'Salma' })).s === 404, 'code invalide → 404');
vrai((await post({}, 'x'.repeat(5000))).s === 413, 'requête trop grande → 413');
vrai((await post({ a: 'cree', nom: 'Bob' })).s === 400, 'prénom hors liste refusé');
{ const a = new J('Anis'); await a.cree(); const b = new J('Anis'); const r = await b.rejoint(a.code); vrai(r.s === 409, 'prénom déjà pris refusé');
  const c = new J('Salma'); await c.rejoint(a.code); vrai(c.v.joueurs.length === 2 && c.v.joueurs[1].motif !== c.v.joueurs[0].motif, 'motifs différents');
  const d = await a.etat({ k: 'demarre' }); vrai(d.j.refus && d.j.refus.error === 'nombre', 'pas de départ à 2');
  // le créateur s'en va : le plus ancien présent devient créateur
  await a.etat({ k: 'quitte' }); await c.etat(); vrai(c.v.hote === true, 'nouveau créateur après le départ du premier');
}

// --- une partie de 4 : un seul Farceur, champs secrets ---
{
  const js = await salon(4); const { f, g } = roles(js);
  vrai(js.every(j => j.v.phase === 'jeu'), 'la partie démarre');
  vrai(js.filter(j => j.v.role === 'farceur').length === 1 && g.length === 3, 'un seul Farceur');
  vrai(g[0].v.jeu.objectif === 3, 'objectif = nombre de Gardiens');
  vrai(g.every(j => j.v.taches.length === 2 && new Set(j.v.taches.map(t => t.lieu)).size === 2), '2 tâches dans 2 lieux');
  const txt = JSON.stringify(g[0].r.j);
  vrai(!txt.includes('farceur"') && !/"role":"farceur"/.test(txt) && !txt.includes('"faux"') && !txt.includes('"cles"') && !txt.includes('"aids"') && !txt.includes('farceDispo'), 'aucun secret dans la réponse d\'un Gardien');
  vrai(!JSON.stringify(f.r.j).includes('"faites"'), 'pas la liste des tâches faites chez le Farceur');
  vrai(f.v.taches.length === 2 && f.v.farceur, 'le Farceur a ses tâches factices et ses délais');
  // déplacement : intention → le serveur avance, en respectant la vitesse et les murs
  const a = g[0]; const x0 = a.v.pos.find(p => p.id === a.id);
  await a.etat(null, [1, 0]); await decale(a, 0.5); await a.etat(null, [1, 0]);
  const x1 = a.v.pos.find(p => p.id === a.id);
  vrai(x1.x > x0.x && x1.x - x0.x <= R.VITESSE * 1.2 + 1, 'avance à la bonne vitesse (' + (x1.x - x0.x).toFixed(1) + ')');
  vrai(R.libre(x1.x, x1.y), 'jamais dans un mur');
  await a.etat(null, [0, 0]);
  // une tâche : trop loin, puis sur place, mauvaise et bonne réponse, relance du même identifiant
  const t = a.v.taches[0]; let r = await a.etat({ k: 'tache', p: t.id, r: reponse(t) });
  vrai(r.j.refus && r.j.refus.error === 'loin', 'tâche hors de portée refusée');
  await a.va(t.x, t.y + 30 < 1000 && R.libre(t.x, t.y + 30) ? t.y + 30 : t.y);
  if (!R.libre(t.x, t.y + 30)) await a.va(t.x, t.y);
  r = await a.etat({ k: 'tache', p: t.id, r: '999' }); vrai(r.j.refus && r.j.refus.error === 'faux', 'mauvaise réponse refusée');
  const id = aid(); r = await a.etat({ k: 'tache', p: t.id, r: reponse(t) }, null, id); vrai(!r.j.refus && r.j.vue.jeu.progres === 1, 'bonne réponse : la lanterne s\'allume');
  r = await a.etat({ k: 'tache', p: t.id, r: reponse(t) }, null, id); vrai(r.j.deja && r.j.vue.jeu.progres === 1, 'relance réseau comptée une seule fois');
  // tâche factice du Farceur : acceptée mais ne compte pas
  const tf = f.v.taches[0]; await f.va(tf.x, tf.y); r = await f.etat({ k: 'tache', p: tf.id, r: reponse(tf) });
  vrai(!r.j.refus && r.j.vue.jeu.progres === 1, 'la tâche factice ne fait pas avancer l\'équipe');
  // farce trop tôt, puis après 30 s
  const b = g[1]; await f.va(800, 500); await b.va(820, 500);
  r = await f.etat({ k: 'farce', c: b.id }); vrai(r.j.refus && r.j.refus.error === 'attente', 'pas de farce avant 30 s');
  await decale(f, 31); await b.etat(); await a.etat(); await g[2].etat();
  await f.va(800, 500); await b.va(820, 500);
  r = await f.etat({ k: 'farce', c: b.id }); vrai(!r.j.refus, 'farce acceptée après 30 s');
  await b.etat(); vrai(b.v.etat === 'obs' && b.v.taches.length === 0, 'le Gardien part en observation, ses tâches disparaissent');
  vrai(!b.v.pos.length && !b.v.marq.length, 'l\'observateur ne reçoit que la vue publique');
  await a.etat(); await g[2].etat();
  const tot = [...a.v.taches, ...g[2].v.taches].map(t => t.id); vrai(new Set(tot).size === tot.length && tot.length >= 3, 'tâches redistribuées sans doublon');
  // délai de 45 s entre deux farces
  await f.va(800, 500); await a.va(820, 500); r = await f.etat({ k: 'farce', c: a.id }); vrai(r.j.refus && r.j.refus.error === 'attente', 'délai de 45 s entre deux farces');
  // signaler la lanterne éteinte (le marqueur est visible tout près)
  await a.va(800, 520); await a.etat(); vrai(a.v.marq.length === 1, 'marqueur visible à côté');
  r = await a.etat({ k: 'signale', m: a.v.marq[0].id }); vrai(r.j.vue.phase === 'reunion' && r.j.vue.reu.motif === 'signal', 'signalement → réunion');
  r = await a.etat({ k: 'signale', m: 'm1' }); vrai(r.j.refus, 'un signalement traité ne se répète pas');
  // la réunion arrête le temps de jeu
  const t0 = a.v.jeu.actif; await decale(a, 10); await a.etat(); vrai(a.v.jeu.actif === t0, 'le compte à rebours est arrêté pendant la réunion');
  r = await a.etat({ k: 'msg', m: 1, p: [f.id, 'place'] }); vrai(!r.j.refus && a.v.reu.msgs.length === 1, 'message prédéfini');
  r = await b.etat({ k: 'msg', m: 6 }); vrai(r.j.refus, 'un observateur ne parle pas');
  r = await a.etat({ k: 'vote', c: f.id }); vrai(r.j.refus, 'pas de vote pendant la discussion');
  await decale(a, 11); await a.etat(); vrai(a.v.reu.phase === 'vote', 'puis 15 s pour voter');
  r = await b.etat({ k: 'vote', c: f.id }); vrai(r.j.refus, 'un observateur ne vote pas');
  // égalité : personne ne sort (a → f, g2 → a, f → g2)
  await a.etat({ k: 'vote', c: f.id }); r = await a.etat({ k: 'vote', c: g[2].id }); vrai(r.j.refus && r.j.refus.error === 'deja', 'un seul vote');
  vrai(!JSON.stringify(g[2].r.j).includes('"votes"'), 'les votes restent cachés');
  await g[2].etat({ k: 'vote', c: a.id }); await f.etat({ k: 'vote', c: g[2].id });
  vrai(f.v.reu.phase === 'resultat' && f.v.reu.res.sort === null, 'égalité : personne ne sort');
  await decale(a, 7); await a.etat(); await f.etat(); vrai(a.v.phase === 'jeu' && a.v.jeu.progres === 1, 'retour sur la Place, tâches gardées');
  const pa = a.v.pos.find(p => p.id === a.id); vrai(R.lieuDe(pa.x, pa.y) === 'place', 'tout le monde reprend sur la Place');
  // la cloche : une fois par joueur, 30 s entre deux réunions
  await a.va(800, 800); r = await a.etat({ k: 'cloche' }); vrai(r.j.refus && r.j.refus.error === 'attente', '30 s entre deux réunions');
  await decale(a, 31); for (const j of js) await j.etat(); await a.va(800, 800);
  r = await a.etat({ k: 'cloche' }); vrai(!r.j.refus && a.v.phase === 'reunion', 'la cloche ouvre une réunion');
  // « passer » majoritaire : personne ne sort ; puis on vote contre le Farceur la prochaine fois
  await decale(a, 21); await a.etat({ k: 'vote', c: 'passer' }); await g[2].etat({ k: 'vote', c: 'passer' }); await f.etat({ k: 'vote', c: a.id });
  vrai(f.v.reu.res && f.v.reu.res.sort === null, '« passer » majoritaire : personne ne sort');
  await decale(a, 7); for (const j of js) await j.etat();
  await decale(a, 31); for (const j of js) await j.etat(); await a.va(800, 800);
  r = await a.etat({ k: 'cloche' }); vrai(r.j.refus && r.j.refus.error === 'deja', 'une seule cloche par joueur');
  await g[2].va(800, 800); r = await g[2].etat({ k: 'cloche' }); vrai(!r.j.refus, 'un autre joueur peut sonner');
  await decale(a, 21); await a.etat({ k: 'vote', c: f.id }); await g[2].etat({ k: 'vote', c: f.id }); await f.etat({ k: 'vote', c: 'passer' });
  for (const j of js) await j.etat();
  vrai(a.v.phase === 'fin' && a.v.fin.motif === 'gardiens-vote' && a.v.fin.roles[f.id] === 'farceur', 'Farceur démasqué : les Gardiens gagnent, rôles révélés');
  // la revanche garde le code
  r = await js[0].etat({ k: 'revanche' }); vrai(js[0].v.phase === 'salon' && js[0].v.code === js[0].code && js[0].v.joueurs.every(p => !p.pret), 'revanche : retour au salon, même code');
}

// --- panne, victoire par les tâches ---
{
  const js = await salon(4, ['Essil', 'Salma', 'Amine', 'Imen']); const { f, g } = roles(js);
  await decale(f, 31); for (const j of js) await j.etat();
  await f.va(800, 500); let r = await f.etat({ k: 'panne' }); vrai(!r.j.refus && f.v.jeu.panne > 0, 'le Farceur déclenche la panne');
  const t = g[0].v.taches[0]; await g[0].va(t.x, t.y); r = await g[0].etat({ k: 'tache', p: t.id, r: reponse(t) }); vrai(r.j.refus && r.j.refus.error === 'panne', 'pas de validation pendant la panne');
  await g[1].va(800, 510); r = await g[1].etat({ k: 'repare' }); vrai(!r.j.refus && g[1].v.jeu.panne === null, 'un Gardien répare sur place');
  r = await f.etat({ k: 'panne' }); vrai(r.j.refus && r.j.refus.error === 'attente', 'délai de 60 s pour la panne');
  await decale(f, 31); for (const j of js) await j.etat(); await decale(f, 30); for (const j of js) await j.etat(); await f.va(800, 500); r = await f.etat({ k: 'panne' }); vrai(!r.j.refus, 'nouvelle panne après 60 s');
  await decale(f, 26); for (const j of js) await j.etat(); vrai(g[0].v.jeu.panne === null, 'la panne s\'arrête seule après 25 s');
  for (const j of g) for (const tt of j.v.taches) { await j.va(tt.x, tt.y); await j.etat({ k: 'tache', p: tt.id, r: reponse(tt) }); }
  for (const j of js) await j.etat();
  vrai(f.v.phase === 'fin' && f.v.fin.motif === 'gardiens-taches', 'objectif atteint : les Gardiens gagnent');
}

// --- le temps, le nombre, les déconnexions ---
{
  const js = await salon(4, ['Anis', 'Nour', 'Lina', 'Sami']); const { f } = roles(js);
  for (let i = 0; i < 6; i++) { await decale(f, 59); for (const j of js) await j.etat(); }
  await decale(f, 20); for (const j of js) await j.etat();
  vrai(f.v.phase === 'fin' && f.v.fin.motif === 'farceur-temps', 'temps écoulé : le Farceur gagne');
}
{
  const js = await salon(4, ['Anis', 'Nour', 'Lina', 'Sami']); const { f, g } = roles(js);
  await decale(f, 31); for (const j of js) await j.etat();
  await f.va(800, 500); await g[0].va(820, 500); await f.etat({ k: 'farce', c: g[0].id });
  await decale(f, 46); for (const j of js) await j.etat(); await f.va(800, 500); await g[1].va(820, 500); await f.etat({ k: 'farce', c: g[1].id });
  for (const j of js) await j.etat();
  vrai(f.v.phase === 'fin' && f.v.fin.motif === 'farceur-nombre', 'il reste un seul Gardien : le Farceur gagne');
}
{
  const js = await salon(5, ['Anis', 'Nour', 'Lina', 'Sami', 'Imen']); const { f, g } = roles(js);
  const avant = g.flatMap(j => j.v.taches.map(t => t.id)).sort();
  // g[0] ne répond plus pendant 61 s (les autres oui)
  for (let i = 0; i < 4; i++) { await decale(f, 16); for (const j of js) if (j !== g[0]) await j.etat(); }
  vrai(f.v.joueurs.find(p => p.id === g[0].id).etat === 'obs', 'Gardien déconnecté plus de 60 s : en observation');
  const apres = g.slice(1).flatMap(j => j.v.taches.map(t => t.id)).sort();
  vrai(JSON.stringify(avant) === JSON.stringify(apres), 'ses tâches passent aux autres Gardiens');
  // il revient : reconnexion à sa place (en observation)
  const r = await post({ a: 'rejoint', code: g[0].code, nom: g[0].nom, cle: g[0].cle }); vrai(r.s === 200 && r.j.vue.moi === g[0].id, 'reconnexion avec sa clé');
  // le Farceur part : les Gardiens gagnent
  await f.etat({ k: 'quitte' }); for (const j of g.slice(1)) await j.etat();
  vrai(g[1].v.phase === 'fin' && g[1].v.fin.motif === 'farceur-parti', 'le Farceur abandonne : les Gardiens gagnent');
}
// --- 8 joueurs, requêtes simultanées ---
{
  const js = await salon(8); vrai(js.every(j => j.v.phase === 'jeu') && roles(js).g.length === 7, '8 joueurs : 1 Farceur et 7 Gardiens');
  const tous = js.flatMap(j => j.v.taches.map(t => t.id)); vrai(roles(js).g.flatMap(j => j.v.taches).length === 14, '14 tâches distinctes');
  const rs = await Promise.all(js.flatMap(j => [j.etat(null, [Math.random() - .5, Math.random() - .5]), j.etat(null, [0, 1]), j.etat()]));
  vrai(rs.every(r => r.s === 200), '24 requêtes simultanées sans erreur');
  const c = new J('Meriem'); const r = await c.rejoint(js[0].code); vrai(r.s === 409, 'salon plein ou partie commencée : refusé');
}
console.log(ko ? `✗ ${ko} échec(s), ${ok} réussis` : `✓ ${ok} vérifications de l'arbitre réussies`);
process.exit(ko ? 1 : 0);
