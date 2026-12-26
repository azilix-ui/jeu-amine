/* Zarbia et Karhba 2 en applications (26/12, demande du papa, sur le modèle de Tarsif) : installer le jeu, et tout garder sur l'appareil pour le mode avion.
   La page dit quel jeu dans window.APPLI ; elle est fabriquée par docs/appli/pages.py, avec la liste des fichiers à garder (jeux/appli/<jeu>.json).
   Le service worker est celui du site (/sw.js) : on lui envoie la liste par petits paquets, pour montrer où on en est et reprendre après une coupure. */
const { id, nom, sons } = window.APPLI, $ = (i) => document.getElementById(i);
const bouton = $("installer"), aide = $("installerAide"), etat = $("offline");
const installee = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let invite = null;   // la vraie fenêtre d'installation, quand le navigateur en propose une (Android, ordinateur)
bouton.hidden = installee;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e; bouton.hidden = false; });
addEventListener("appinstalled", () => { invite = null; bouton.hidden = true; aide.close(); });
bouton.addEventListener("click", async () => {
  if (invite) { const i = invite; invite = null; i.prompt(); await i.userChoice; return; }
  const fin = `<li>Ouvre ${nom} <b>une première fois avec du réseau</b>, et attends « ✓ Jeu disponible hors connexion ».</li>`;
  $("installerEtapes").innerHTML = (ios
    ? "<li>Touche <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisis <b>« Sur l'écran d'accueil »</b>, puis <b>Ajouter</b>.</li>"
    : "<li>Ouvre le menu du navigateur (<b>⋮</b> ou <b>≡</b>).</li><li>Choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</li>") + fin;
  aide.showModal();
});
$("installerOk").addEventListener("click", () => aide.close());

/* ---------- tout garder sur l'appareil ---------- */
const envoie = (sw, garde) => new Promise((ok) => { const c = new MessageChannel(), t = setTimeout(() => ok(false), 90000); c.port1.onmessage = (e) => { clearTimeout(t); ok(!!e.data); }; sw.postMessage({ garde }, [c.port2]); });
let tour = 0;
async function garde() {
  const moi = ++tour, dit = (t) => { if (moi === tour) etat.textContent = t; };
  try {
    const sw = (await navigator.serviceWorker.ready).active, r = await fetch(new URL(`${id}.json`, import.meta.url));
    const L = (await r.json()).fichiers; let tout = true;
    for (let i = 0; i < L.length && moi === tour; i += 8) { dit(`⏳ Préparation du mode avion : ${Math.round((i / L.length) * 100)} %`); if (!(await envoie(sw, L.slice(i, i + 8)))) tout = false; }
    dit(tout ? "✓ Jeu disponible hors connexion" : "⚠️ Il manque des fichiers pour le mode avion : rouvre le jeu avec du réseau.");
    if (tout && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    // les bruitages sont en plus : s'il en manque un, le jeu fabrique ses propres sons
    for (const s of sons || []) { if (moi !== tour) return; const l = s.liste ? await fetch(s.url + "?liste=1").then((x) => x.json()).catch(() => []) : s.noms; if (s.liste) await envoie(sw, [s.url + "?liste=1"]); for (let i = 0; i < l.length; i += 6) await envoie(sw, l.slice(i, i + 6).map((n) => `${s.url}?n=${n}`)); }
  } catch (e) { dit("⚠️ Mode avion impossible sur ce navigateur."); }
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => { if (!navigator.serviceWorker.controller) etat.textContent = "⚠️ Le mode avion n'a pas pu se préparer : rouvre le jeu avec du réseau, dans Safari ou Chrome."; });
  garde();
  navigator.serviceWorker.addEventListener("controllerchange", garde);   // le service worker vient d'être installé ou mis à jour : on redemande au nouveau
} else etat.textContent = "⚠️ Mode avion impossible sur ce navigateur.";
