/* Le compte, facultatif : un pseudo et un code à 6 chiffres, rien d'autre (ni nom, ni e-mail). Il sert au classement du monde et à retrouver sa partie sur un autre appareil.
   Sans compte ou sans réseau, tout marche : les scores attendent sur l'appareil. Serveur : api/jasmin_mobile.php.
   Le même serveur donne la dernière version de l'appli et les pancartes publicitaires (infos), gardées sur l'appareil. */
(function () {
  'use strict';
  const { lire, ecrire, echappe, fenetre, dire } = window.OUTILS, API = window.APPLI.api, VERSION = window.APPLI.version;
  const compte = () => lire('appli-compte', null), sauveCompte = (c) => ecrire('appli-compte', c), infos = () => lire('appli-infos', {}) || {};
  const erreur = (code) => Object.assign(new Error(code), { code });
  async function appel(corps, cherche) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try {
      const r = await fetch(API + (cherche ? '?' + new URLSearchParams(cherche) : ''), corps ? { method:'POST', body:JSON.stringify(corps), signal:c.signal, credentials:'omit' } : { signal:c.signal, credentials:'omit' });
      const j = await r.json(); if (!r.ok) throw Object.assign(erreur(j.erreur || 'serveur'), { j }); return j;
    } catch (e) { throw e.code && typeof e.code === 'string' ? e : erreur('reseau'); } finally { clearTimeout(t); }
  }
  const MOTS = { reseau:'Pas de réseau. Tu peux jouer quand même et réessayer plus tard.', pris:'Ce pseudo est déjà pris.', pseudo:'Choisis un autre pseudo : 3 à 14 lettres ou chiffres, sans gros mot.', code:'Le code doit avoir 6 chiffres.', refuse:'Le pseudo ou le code n\'est pas bon.', attends:'Trop d\'essais. Attends un quart d\'heure.' };
  const mot = (e) => MOTS[e.code] || 'Le serveur ne répond pas. Réessaie plus tard.';

  /* ---------- les scores ---------- */
  function score(v, s, joueur) {
    const c = compte(), m = +String(v).replace('monde', ''); if (!c || c.joueur !== joueur) return;
    const f = lire('appli-file', {}); if (!(f[m] >= s)) { f[m] = s; ecrire('appli-file', f); } synchro();
  }
  async function classement(v) {
    if (!compte() || !navigator.onLine) return null;
    try { return (await appel(null, { a:'classement', monde:String(v).replace('monde', '') })).liste; } catch (e) { return null; }
  }
  /* ---------- la partie ---------- */
  const cles = (j) => ({ jasmin:'jasmin:' + j, medina:'medina:' + j });
  let enCours = null;
  function synchro() { return enCours || (enCours = envoie().finally(() => { enCours = null; })); }
  async function envoie() {
    const c = compte(); if (!c || !navigator.onLine) return false;
    try {
      const f = lire('appli-file', {}), scores = Object.keys(f).map((m) => ({ monde:+m, score:f[m] }));
      if (scores.length) { await appel({ a:'score', jeton:c.jeton, scores }); const g = lire('appli-file', {}); scores.forEach((s) => { if (g[s.monde] === s.score) delete g[s.monde]; }); ecrire('appli-file', g); }
      for (let essai = 0; essai < 3; essai++) {
        const site = await appel({ a:'charge', jeton:c.jeton }), K = cles(c.joueur), base = lire('appli-base', null);
        if (player === c.joueur) persist0();
        const ici = { jasmin:lire(K.jasmin, null), medina:lire(K.medina, null) }, d = site.donnees || {};
        const uni = { jasmin:FUSION.jasmin(ici.jasmin, d.jasmin || null, base && base.jasmin), medina:FUSION.medina(ici.medina, d.medina || null, base && base.medina) };
        // les achats ne voyagent pas avec le compte : ils appartiennent au compte Google ou Apple
        if (JSON.stringify(uni) !== JSON.stringify(d)) { try { await appel({ a:'sauve', jeton:c.jeton, rev:site.rev, donnees:uni }); } catch (e) { if (e.code === 'rev') continue; throw e; } }
        // pendant l'échange, l'enfant a pu continuer à jouer : on garde alors ce qui est sur l'appareil, la prochaine synchro fera le reste
        if (JSON.stringify(ici.jasmin) === JSON.stringify(lire(K.jasmin, null)) && JSON.stringify(ici.medina) === JSON.stringify(lire(K.medina, null))) {
          if (state === 'play' || state === 'quest' || state === 'pause') return true;
          ecrire(K.jasmin, uni.jasmin); ecrire(K.medina, uni.medina); ecrire('appli-base', uni);
          if (player === c.joueur && JSON.stringify(uni) !== JSON.stringify(ici)) await setPlayer(c.joueur);
        }
        return true;
      }
    } catch (e) { if (e.code === 'jeton') { sauveCompte(null); bouton(); } return false; }
    return false;
  }
  const persist0 = () => { if (!localStorage.getItem('jasmin:' + player)) persist(); };

  /* ---------- les fenêtres ---------- */
  const form = (titre, aide, ok) => `<h2>${titre}</h2><p>${aide}</p><label for="cPseudo">Pseudo</label><input id="cPseudo" maxlength="14" autocomplete="off" autocapitalize="none">
    <label for="cCode">Code secret (6 chiffres)</label><input id="cCode" inputmode="numeric" maxlength="6" autocomplete="off"><p class="mobErreur" role="alert"></p>
    <button type="button" class="oui" data-ok>${ok}</button><button type="button" data-fermer>Annuler</button>`;
  const demande = (action, titre, aide, ok) => fenetre(form(titre, aide, ok), async (b, d) => {
    const pseudo = d.querySelector('#cPseudo').value.trim(), code = d.querySelector('#cCode').value.trim(), dit = (t) => { d.querySelector('.mobErreur').textContent = t; };
    if (!/^[\p{L}\p{N}_\-]{3,14}$/u.test(pseudo)) { dit(MOTS.pseudo); return undefined; } if (!/^\d{6}$/.test(code)) { dit(MOTS.code); return undefined; }
    b.disabled = true; dit('Un instant…');
    try { return await appel({ a:action, pseudo, code }); } catch (e) { b.disabled = false; dit(mot(e)); return undefined; }
  });
  async function cree() {
    if (!player && !(await choose())) return;
    const r = await demande('creer', 'Créer mon compte', `Pour ${echappe(player)}. Choisis un pseudo, pas ton vrai nom : tout le monde le verra dans le classement. Note bien ton code : sans lui, le compte est perdu.`, 'Créer');
    if (!r) return; sauveCompte({ pseudo:r.pseudo, jeton:r.jeton, joueur:player }); ecrire('appli-base', null);
    const f = {}; Object.entries(save.best || {}).forEach(([m, b]) => { f[m] = Math.min(999999, b.score); }); ecrire('appli-file', f);
    bouton(); const ok = await synchro(); await dire('Compte créé', ok ? `Bienvenue ${r.pseudo} ! Tes scores sont dans le classement.` : 'Tes scores partiront dès que le réseau reviendra.');
  }
  async function connecte() {
    const r = await demande('connexion', 'J\'ai déjà un compte', 'Ta partie revient sur cet appareil.', 'Me connecter'); if (!r) return;
    const j = window.JOUEURS.ajoute(r.pseudo, 'moyen'); ecrire('appli-joueur', j); ecrire('appli-base', null); sauveCompte({ pseudo:r.pseudo, jeton:r.jeton, joueur:j });
    await setPlayer(j); await synchro(); bouton();
  }
  async function supprime(c) {
    const ok = await fenetre(`<h2>Supprimer le compte ?</h2><p>Le compte ${echappe(c.pseudo)}, ses scores en ligne et sa partie en ligne seront effacés pour toujours. La partie de cet appareil reste.</p><p class="mobErreur" role="alert"></p>
      <button type="button" data-oui>Supprimer mon compte</button><button type="button" class="oui" data-fermer>Garder mon compte</button>`, async (b, d) => {
      b.disabled = true; try { await appel({ a:'supprimer', jeton:c.jeton }); return true; } catch (e) { b.disabled = false; d.querySelector('.mobErreur').textContent = mot(e); return undefined; } });
    if (ok) { sauveCompte(null); ecrire('appli-file', {}); ecrire('appli-base', null); bouton(); }
  }
  async function ouvre() {
    const c = compte();
    const r = await fenetre(c ? `<h2>Mon compte</h2><p><b>${echappe(c.pseudo)}</b>, pour le joueur ${echappe(c.joueur)}.</p><button type="button" class="oui" data-r="sync">Envoyer ma partie maintenant</button><button type="button" data-r="sortir">Me déconnecter</button><button type="button" data-r="supprime">Supprimer mon compte</button><button type="button" data-r="vie">Vie privée</button><button type="button" data-fermer>Fermer</button>`
      : '<h2>Mon compte</h2><p>C\'est facultatif : le jeu marche sans. Un compte garde tes meilleurs scores en ligne et retrouve ta partie sur un autre appareil. On ne demande ni nom, ni e-mail.</p><button type="button" class="oui" data-r="cree">Créer mon compte</button><button type="button" data-r="connecte">J\'ai déjà un compte</button><button type="button" data-r="vie">Vie privée</button><button type="button" data-fermer>Jouer sans compte</button>',
    (b) => b.dataset.r);
    if (r === 'cree') return cree(); if (r === 'connecte') return connecte(); if (r === 'supprime') return supprime(c); if (r === 'vie') return vie();
    if (r === 'sync') return dire('Mon compte', (await synchro()) ? 'Tout est à jour.' : MOTS.reseau);
    if (r === 'sortir') { await synchro(); appel({ a:'deconnexion', jeton:c.jeton }).catch(() => {}); sauveCompte(null); ecrire('appli-file', {}); ecrire('appli-base', null); bouton(); }
    return undefined;
  }
  const vie = () => fenetre(`<h2>Vie privée</h2><p>Sans compte, tout reste sur cet appareil.</p><p>Avec un compte, le serveur garde le pseudo, le code (chiffré), les scores et la partie. Rien d'autre : ni nom, ni e-mail, ni position. Il n'y a ni mouchard, ni publicité ciblée.</p><p>« Supprimer mon compte » efface tout, tout de suite.</p><p>Les achats passent par Google ou Apple : l'appli ne voit jamais de carte bancaire.</p><button type="button" class="oui" data-fermer>Fermer</button>`, () => undefined);
  function bouton() { const b = document.getElementById('compteBtn'), c = compte(); if (b) b.textContent = c ? '👤 ' + c.pseudo : '👤 Mon compte'; }

  /* ---------- la version et les pancartes ---------- */
  const plus = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  async function nouvelles() {
    if (!navigator.onLine) return; let i; try { i = await appel(null, { a:'infos' }); } catch (e) { return; }
    ecrire('appli-infos', i);
    const p = window.NATIF && window.NATIF.plateforme === 'ios' ? 'ios' : 'android', v = (i.versions || {})[p], b = document.getElementById('majBtn');
    if (b && v && /^https:\/\/(play\.google\.com|apps\.apple\.com)\//.test(v.lien || '') && plus(v.numero, VERSION)) { b.hidden = false; b.textContent = `⬆️ Mise à jour ${v.numero} : ${v.nouveau || 'des nouveautés t\'attendent'}`; b.onclick = () => window.open(v.lien, '_blank'); }
  }
  window.COMPTE = { score, classement, synchro, ouvre, infos, nouvelles, bouton, plus };
  addEventListener('online', () => { synchro(); nouvelles(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) synchro(); });
})();
