/* Après le jeu : les boutons de l'appli, le bouton Retour d'Android, et les nouvelles du serveur. */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i);
  $('boutiqueBtn').onclick = () => window.BOUTIQUE.ouvre(); $('compteBtn').onclick = () => window.COMPTE.ouvre();
  window.COMPTE.bouton(); window.COMPTE.nouvelles(); window.COMPTE.synchro();
  // la partie en cours est gardée quand on quitte l'appli
  document.addEventListener('visibilitychange', () => { if (document.hidden && player) { encaisse(); if (AC && AC.state === 'running') AC.suspend(); } else if (!document.hidden && AC && AC.state === 'suspended') AC.resume(); });
  if (!window.NATIF.natif) return;
  const RETOUR = { levelsScr:'lvlBack', recs:'recBack', opts:'optBack', help:'helpBack', sndlist:'sndBack', imgopts:'imgBack', jopts:'jResume', pause:'resume' };
  window.NATIF.App.addListener('backButton', () => {
    const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { d.close(); return; }
    if (state === 'play') { pauseGame(); return; }
    const e = document.querySelector('.screen.on'); if (!e) return;
    if (e.id === 'menu') window.NATIF.App.minimizeApp(); else if (e.id === 'intro') openLevels(); else if (RETOUR[e.id]) $(RETOUR[e.id]).click();
  });
})();
