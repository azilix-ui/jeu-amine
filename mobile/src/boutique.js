/* La boutique : le lion et le cheval Jasmin sont gratuits, les autres montures s'achètent une fois pour toutes, avec le paiement de Google ou d'Apple.
   L'appli ne voit jamais de carte bancaire ; les prix affichés viennent du magasin. Les achats faits restent valables sans réseau (« appli-achats »). */
(function () {
  'use strict';
  const { lire, ecrire, echappe, fenetre, dire } = window.OUTILS, ESSAI = !!(window.APPLI && window.APPLI.essai);
  const GRATUIT = ['pied', 'lion', 'jasmin'], PACK = 'toutes_les_montures', produit = (id) => 'monture_' + id;
  const M = window.MONTURE, PAYANTES = M.liste.filter(([id]) => !GRATUIT.includes(id)), nom = (id) => M.liste.find((m) => m[0] === id)[1];
  const PRODUITS = PAYANTES.map(([id]) => produit(id)).concat(PACK);
  let prix = {};
  const achats = () => lire('appli-achats', []);
  const possede = (id) => GRATUIT.includes(id) || achats().includes(PACK) || achats().includes(produit(id));
  const ajoute = (l) => { ecrire('appli-achats', [...new Set(achats().concat(l.filter((p) => PRODUITS.includes(p))))]); redessine(); };
  const redessine = () => { if (typeof renderMonture === 'function') renderMonture(); };
  const icone = (id) => `jasmin2/${['lion', 'panthere', 'guepard'].includes(id) ? id + '/icone' : 'cheval/' + id + '-ic'}.webp?v=3`;

  // Le choix de la monture : une monture pas encore achetée porte un cadenas, et le jeu ne la prend pas
  const sur = M.sur;
  M.sur = (save) => (save && save.monture && !possede(save.monture) ? sur({ monture:'pied' }) : sur(save));
  const boutons = M.boutons;
  M.boutons = (save) => {
    const t = document.createElement('div'); t.innerHTML = boutons(save);
    t.querySelectorAll('[data-mo]').forEach((b) => {
      const id = b.dataset.mo, s = b.querySelector('small'); if (GRATUIT.includes(id)) return;
      if (!possede(id)) { b.classList.add('lock'); s.textContent = '🔒 ' + (prix[produit(id)] || 'boutique'); } else if (!b.classList.contains('on')) s.textContent = 'à moi';
    });
    return t.innerHTML;
  };

  const magasin = () => window.NATIF && window.NATIF.natif && !ESSAI ? window.NATIF.Achats : null;
  const valable = (t) => (window.NATIF.plateforme === 'android' ? String(t.purchaseState) === '1' : !t.revocationDate);
  async function charge() {
    const A = magasin(); if (!A) return false;
    try { const { products } = await A.getProducts({ productIdentifiers:PRODUITS, productType:'inapp' }); products.forEach((p) => { prix[p.identifier] = p.priceString; }); redessine(); return products.length > 0; } catch (e) { return false; }
  }
  async function retrouve() {
    const A = magasin(); if (!A) return;
    const { purchases } = await A.getPurchases({ productType:'inapp', onlyCurrentEntitlements:true });
    ajoute(purchases.filter(valable).map((t) => t.productIdentifier));
  }
  // Un achat est une affaire d'adulte : une multiplication avant de payer
  function parent() {
    const a = 6 + Math.floor(Math.random() * 4), b = 12 + Math.floor(Math.random() * 7);
    return fenetre(`<h2>Demande à un parent</h2><p>Pour acheter, un adulte doit répondre :</p><label for="pRep">Combien font ${a} × ${b} ?</label><input id="pRep" inputmode="numeric" maxlength="4" autocomplete="off">
      <p class="mobErreur" role="alert"></p><button type="button" class="oui" data-ok>Continuer</button><button type="button" data-fermer>Annuler</button>`,
    (x, d) => { if (+d.querySelector('#pRep').value === a * b) return true; d.querySelector('.mobErreur').textContent = 'Ce n\'est pas ça.'; return undefined; });
  }
  async function achete(p) {
    if (!(await parent())) return false;
    if (ESSAI) { ajoute([p]); await dire('Version d\'essai', 'Rien n\'a été payé : l\'achat est simulé.'); return true; }
    const A = magasin(); if (!A) { await dire('Boutique fermée', 'Les achats se font dans l\'appli installée depuis Google Play ou l\'App Store.'); return false; }
    try {
      const t = await A.purchaseProduct({ productIdentifier:p, productType:'inapp', quantity:1 });
      if (!valable(t)) { await dire('Achat en attente', 'Le paiement n\'est pas encore validé. La monture arrivera dès qu\'il le sera.'); return false; }
      ajoute([p]); return true;
    } catch (e) { if (!/cancel/i.test(String((e && (e.code || '')) + ' ' + (e && e.message)))) await dire('Achat impossible', 'Le magasin n\'a pas répondu. Vérifie le réseau et réessaie. Si tu as déjà payé, touche « Retrouver mes achats ».'); return false; }
  }
  const etiquette = (p) => prix[p] || (ESSAI ? 'Essayer' : 'Acheter');
  async function ouvre() {
    const vue = () => `<h2>🛍️ La boutique</h2><p>Le lion et le cheval Jasmin sont gratuits. Les autres montures changent seulement l'allure : elles ne rendent pas plus fort.${ESSAI ? ' <b>Version d\'essai : aucun vrai paiement.</b>' : ''}</p>
      <div class="mobRayon">${PAYANTES.map(([id]) => `<div><img src="${icone(id)}" alt=""><b>${echappe(nom(id))}</b>${possede(id) ? '<span>✓ À moi</span>' : `<button type="button" data-p="${produit(id)}" aria-label="Acheter ${echappe(nom(id))}">${echappe(etiquette(produit(id)))}</button>`}</div>`).join('')}</div>
      ${PAYANTES.every(([id]) => possede(id)) ? '' : `<button type="button" class="oui" data-p="${PACK}">Toutes les montures · ${echappe(etiquette(PACK))}</button>`}
      <p class="mobErreur" role="alert"></p><button type="button" data-retrouver>Retrouver mes achats</button><button type="button" data-fermer>Fermer</button>`;
    let d0 = null; if (magasin() && !Object.keys(prix).length) charge().then((ok) => { if (d0 && d0.isConnected) { d0.innerHTML = vue(); if (!ok) d0.querySelector('.mobErreur').textContent = 'La boutique a besoin du réseau.'; } });
    const f = fenetre(vue(), async (b, d) => {
      if ('retrouver' in b.dataset) {
        b.disabled = true; let msg = 'Tes achats sont à jour.';
        try { const A = magasin(); if (A) { await A.restorePurchases(); await retrouve(); } } catch (e) { msg = 'Le magasin n\'a pas répondu. Vérifie le réseau.'; }
        d.innerHTML = vue(); d.querySelector('.mobErreur').textContent = msg; return undefined;
      }
      if (b.dataset.p) { b.disabled = true; await achete(b.dataset.p); d.innerHTML = vue(); }
      return undefined;
    });
    d0 = [...document.querySelectorAll('dialog.mobDialogue')].pop(); await f; redessine();
  }
  /* appelé par le jeu quand on touche une monture : vrai si on peut la prendre */
  async function permis(id) { if (possede(id)) return true; await ouvre(); return possede(id); }
  window.BOUTIQUE = { possede, permis, ouvre, PRODUITS, essai:ESSAI };
  if (magasin()) { charge(); retrouve().catch(() => {}); magasin().addListener('transactionUpdated', (t) => { if (valable(t)) ajoute([t.productIdentifier]); }); }
})();
