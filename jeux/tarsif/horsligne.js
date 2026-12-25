/* Tarsif hors connexion : le jeu donne au service worker du site (/sw.js) la liste de tout ce qu'il lui faut.
   Pas de second service worker : celui du site range tout dans son cache et sert la copie quand il n'y a plus de réseau.
   Un nouveau fichier du jeu (image, module, police) doit être ajouté ici ; docs/tarsif/test-horsligne.mjs vérifie la liste. */
const HEROS = ["essil", "salma", "amine", "anis", "imen", "nour", "yasmine", "fares"];
const POSES = ["face", "dos", "marche", "pousse", "joie"];
const IMAGES = [
  ...HEROS.flatMap((h) => POSES.map((p) => h + "_" + p)),
  ...["orange", "datte", "grenade", "poisson", "olive"].map((c) => "caisse_" + c),
  ...["nabeul", "douz", "testour", "mahdia", "sfax"].map((m) => "fond_" + m),
  "menu", "menu_p", "rond",
].map((n) => `img/${n}.webp`);
const TEXTURES = ["m_brique", "m_chaux", "m_pierre", "s_marbre", "s_sable", "s_terrasse"].map((n) => `../maison/tex/${n}.webp`);
const AVATARS = HEROS.slice(0, 5).map((h) => `../avatars/${h}.webp`);   // pour la bulle du site (explorateur.js)
const POLICES = ["baloo-2-latin-600", "baloo-2-latin-800", "lalezar-arabic-400", "lalezar-latin-400", "nunito-latin-700", "nunito-latin-800"].map((n) => `polices/${n}-normal.woff2`);
const CODE = ["../../tarsif/", "style.css", "regles.js", "niveaux.js", "sauvegarde.js", "horsligne.js", "solveur.worker.js", "appli.js", "sons/audio.js", "manifest.webmanifest", "icones/180.png", "icones/192.png", "icones/512.png"];
// la page de la famille (avec session) a besoin en plus des scripts du site ; l'application /tarsif/ s'en passe
const FAMILLE = ["../tarsif.html", "../../famille.js", "../../site.js", "../../explorateur.js", "../aide.js?v=2"];
export const liste = (jeu, appli) => [jeu, ...[...CODE, ...IMAGES, ...TEXTURES, ...POLICES, ...(appli ? [] : [...FAMILLE, ...AVATARS])].map((f) => new URL(f, import.meta.url).href)];

/* dit(true) quand tout est gardé sur l'appareil, dit(false) si ce n'est pas possible */
export function prepare(jeu, dit) {
  if (!("serviceWorker" in navigator)) return dit(false);
  const demande = () =>
    navigator.serviceWorker.ready
      .then((r) => {
        const c = new MessageChannel();
        c.port1.onmessage = (e) => dit(!!e.data);
        r.active.postMessage({ garde: liste(jeu, location.pathname.startsWith("/tarsif/")) }, [c.port2]);
      })
      .catch(() => dit(false));
  demande();
  // le service worker du site vient d'être installé ou mis à jour : on redemande au nouveau
  navigator.serviceWorker.addEventListener("controllerchange", demande);
}
