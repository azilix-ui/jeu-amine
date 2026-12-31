/* Ce que partagent les fichiers de l'appli : stockage et fenêtres. */
(function () {
  'use strict';
  const lire = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const ecrire = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const echappe = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  /* Ouvre une fenêtre et attend : agir(bouton, dialog) est appelé à chaque bouton touché ; s'il rend autre chose que undefined, la fenêtre se ferme avec cette valeur. */
  function fenetre(html, agir) {
    return new Promise((ok) => {
      const d = document.createElement('dialog'); let r = null;
      d.className = 'mobDialogue'; d.innerHTML = html; document.body.appendChild(d);
      d.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if ('fermer' in b.dataset) { d.close(); return; }
        const v = await agir(b, d); if (v !== undefined) { r = v; d.close(); }
      });
      d.addEventListener('close', () => { d.remove(); ok(r); });
      d.showModal();
    });
  }
  const dire = (titre, texte) => fenetre(`<h2>${echappe(titre)}</h2><p>${echappe(texte)}</p><button type="button" class="oui" data-fermer>OK</button>`, () => undefined);
  window.OUTILS = { lire, ecrire, echappe, fenetre, dire };
})();
