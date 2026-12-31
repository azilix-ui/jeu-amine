// Les fonctions du téléphone (Capacitor), rassemblées dans window.NATIF par esbuild. Dans un navigateur (tests), NATIF.natif vaut false.
import { Capacitor, SystemBars } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
import { NativePurchases } from '@capgo/native-purchases';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

const natif = Capacitor.isNativePlatform();
window.NATIF = { natif, plateforme:Capacitor.getPlatform(), App, Achats:NativePurchases };

if (natif) {
  SystemBars.hide().catch(() => {});

  // Le WebView d'Android ne sait pas lire à voix haute (speechSynthesis) : on passe par la voix du téléphone.
  if (!('speechSynthesis' in window)) {
    window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; this.lang = 'fr-FR'; this.rate = 1; } };
    window.speechSynthesis = {
      getVoices: () => [],
      speak: (u) => { TextToSpeech.speak({ text:u.text, lang:u.lang, rate:u.rate }).catch(() => {}); },
      cancel: () => { TextToSpeech.stop().catch(() => {}); },
    };
  }

  // Le système peut vider le stockage du WebView : une copie des sauvegardes est gardée dans les préférences de l'appli.
  const CLES = /^(jasmin:|medina:|jasmin-prefs$|appli-)/, COPIE = 'copie';
  const copier = () => {
    const o = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (CLES.test(k)) o[k] = localStorage.getItem(k); }
    if (Object.keys(o).length) Preferences.set({ key:COPIE, value:JSON.stringify(o) }).catch(() => {});
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) copier(); });
  setInterval(copier, 60000);
  if (!localStorage.getItem('appli-joueurs')) {
    Preferences.get({ key:COPIE }).then(({ value }) => {
      if (!value) return;
      Object.entries(JSON.parse(value)).forEach(([k, v]) => localStorage.setItem(k, v));
      if (localStorage.getItem('appli-joueurs')) location.reload();
    }).catch(() => {});
  }
}
