/* Tarsif en application (25/12, demande du papa) : la page /tarsif/ s'installe sur le téléphone et s'ouvre sans session (« Qui es-tu ? »), même en mode avion.
   Ici : le service worker du site et le bouton « Installer Tarsif ». La page est fabriquée par docs/tarsif/page-appli.py. */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
const bouton = document.getElementById("installer"), aide = document.getElementById("installerAide");
const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let invite = null;   // la vraie fenêtre d'installation, quand le navigateur en propose une (Android, ordinateur)
bouton.hidden = installee;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e; bouton.hidden = false; });
addEventListener("appinstalled", () => { invite = null; bouton.hidden = true; aide.close(); });
bouton.addEventListener("click", async (e) => {
  e.stopPropagation();   // le menu du jeu écoute tous ses boutons
  if (invite) { const i = invite; invite = null; i.prompt(); await i.userChoice; return; }
  document.getElementById("installerEtapes").innerHTML = ios
    ? "<li>Touche <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisis <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.</li><li>Ouvre Tarsif <b>une première fois avec du réseau</b>, et attends « ✓ Jeu disponible hors connexion ».</li>"
    : "<li>Ouvre le menu du navigateur (<b>⋮</b> ou <b>≡</b>).</li><li>Choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</li><li>Ouvre Tarsif <b>une première fois avec du réseau</b>, et attends « ✓ Jeu disponible hors connexion ».</li>";
  aide.showModal();
});
document.getElementById("installerOk").addEventListener("click", () => aide.close());
