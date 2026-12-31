/* Les joueurs de l'appli : un prénom ou un surnom et un âge (pour les questions), gardés sur l'appareil. Remplace famille.js : mêmes fonctions pour ce dont le Jasmin a besoin. */
(function () {
  'use strict';
  const { lire, ecrire, echappe, fenetre } = window.OUTILS;
  const NIVEAUX = [['petit', '4 à 6 ans'], ['moyen', '7 à 10 ans'], ['grand', '11 ans et plus']];
  const joueurs = () => lire('appli-joueurs', []);
  const courant = () => { const n = lire('appli-joueur', null); return joueurs().some((j) => j.nom === n) ? n : null; };
  const table = (v) => 'appli-records:jasmin:' + v;
  const propre = (s) => s.replace(/[^\p{L}\p{N} \-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  function ajoute(nom, niveau) {
    const l = joueurs(), j = l.find((x) => x.nom.toLowerCase() === nom.toLowerCase());
    if (j) j.niveau = niveau; else l.push({ nom, niveau });
    ecrire('appli-joueurs', l); return j ? j.nom : nom;
  }
  function nouveau() {
    return fenetre(`<h2>Nouveau joueur</h2><label for="jNom">Ton prénom ou un surnom</label><input id="jNom" maxlength="14" autocomplete="off" autocapitalize="words">
      <p class="mobLegende">Ton âge, pour des questions à ton niveau</p><div class="mobChoix">${NIVEAUX.map(([k, t]) => `<button type="button" data-niveau="${k}" aria-pressed="${k === 'moyen'}">${t}</button>`).join('')}</div>
      <p class="mobErreur" role="alert"></p><button type="button" class="oui" data-ok>C'est parti</button><button type="button" data-fermer>Annuler</button>`, (b, d) => {
      if (b.dataset.niveau) { d.querySelectorAll('[data-niveau]').forEach((x) => x.setAttribute('aria-pressed', x === b)); return undefined; }
      const nom = propre(d.querySelector('#jNom').value);
      if (nom.length < 2) { d.querySelector('.mobErreur').textContent = 'Écris au moins 2 lettres.'; return undefined; }
      return ajoute(nom, d.querySelector('[aria-pressed=true]').dataset.niveau);
    });
  }
  async function choisir() {
    let n = null; const l = joueurs();
    if (!l.length) n = await nouveau();
    else {
      n = await fenetre(`<h2>Qui part à l'aventure ?</h2><div class="mobChoix">${l.map((j) => `<button type="button" data-nom="${echappe(j.nom)}" aria-pressed="${j.nom === courant()}">${echappe(j.nom)}</button>`).join('')}</div>
        <button type="button" class="oui" data-plus>Nouveau joueur</button><button type="button" data-fermer>Annuler</button>`, (b) => b.dataset.nom || ('plus' in b.dataset ? '+' : undefined));
      if (n === '+') n = await nouveau();
    }
    if (n) ecrire('appli-joueur', n);
    return n;
  }
  function records(v, l) {
    const t = lire(table(v), {});
    return Object.keys(t).map((k) => ({ player:k, score:t[k] })).sort((a, b) => b.score - a.score).slice(0, l || 10);
  }
  window.JOUEURS = { ajoute, joueurs, records };
  window.Famille = {
    source:'appareil',   // d'où vient le dernier classement affiché : « monde » (en ligne) ou « appareil »
    player:courant, choosePlayer:choisir, head:() => null, track() {}, load:() => Promise.resolve(null),
    niveau() { const j = joueurs().find((x) => x.nom === courant()); return j ? j.niveau : 'grand'; },
    score(g, v, s, n) {
      if (!n) return Promise.resolve(null);
      const t = lire(table(v), {}); if (!(t[n] >= s)) { t[n] = s; ecrire(table(v), t); }
      window.COMPTE.score(v, s, n); return Promise.resolve({ rank:1 + Object.keys(t).filter((k) => t[k] > s).length });
    },
    async highscores(g, v, l) {
      const m = await window.COMPTE.classement(v); this.source = m ? 'monde' : 'appareil';
      return m ? m.slice(0, l || 10) : records(v, l);
    },
  };
})();
