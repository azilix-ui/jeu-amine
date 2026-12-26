/* Famille Missaoui : le site s'installe comme une application.
   Pages, styles et scripts : d'abord le réseau (toujours la dernière version), la copie gardée sert hors connexion.
   Images et Three.js : d'abord la copie gardée (rapide). Les API, voix et vidéos passent toujours par le réseau. */
const V = 'missaoui-v6';   // à augmenter quand une image change de contenu sans changer de nom (ex. avatar de Salma, 10/11)
const APPLIS = ['/tarsif/', '/zarbia/', '/karhba-2/', '/jasmin-2/'];
const CORE = ['/', '/index.html', '/famille.css?v=6', '/famille.js', '/site.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const keep = (req, res) => { if(res && res.ok && res.type === 'basic'){ const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)).catch(() => {}); } return res; };
// 25/12 : un jeu jouable hors connexion (Tarsif : jeux/tarsif/horsligne.js) envoie { garde:[adresses] } ; on garde tout, puis on répond true ou false.
// Une image déjà gardée n'est pas retéléchargée. Une redirection (la porte du site) n'est jamais gardée.
self.addEventListener('message', e => {
  const l = e.data && e.data.garde; if(!Array.isArray(l)) return;
  const un = async (c, a) => {
    const u = new URL(a, location.origin); if(u.origin !== location.origin) return false;
    const la = await c.match(u.href); if(la && (/\.(webp|png|woff2|glb|mp3)$/i.test(u.pathname) || (u.pathname.endsWith('/son.php') && u.searchParams.has('n')))) return true;
    try{ const r = await fetch(u.href, { cache:'no-cache', credentials:'same-origin' }); if(r.ok && !r.redirected){ await c.put(u.href, r); return true; } }catch(x){}
    return !!la;
  };
  e.waitUntil(caches.open(V).then(c => Promise.all(l.map(a => un(c, a)))).then(t => t.every(Boolean), () => false).then(ok => { if(e.ports[0]) e.ports[0].postMessage(ok); }));
});
self.addEventListener('fetch', e => {
  const r = e.request; if(r.method !== 'GET') return;
  const u = new URL(r.url); if(u.origin !== location.origin) return;
  if(u.pathname.startsWith('/reseau/')) return;   // Mechmoum a son propre service worker (/reseau/sw.js)
  if(u.searchParams.has('ping')) return;   // 28/11 : la vérification « le site répond-il ? » de site.js, jamais gardée
  // 26/12 : les bruitages gardés par une appli installée (jeux/appli/appli.js) : la copie d'abord ; la liste des bruitages, d'abord le réseau
  if(/^\/jeux\/(zarbia|karhba2|houma)\/son\.php$/.test(u.pathname) && !r.headers.has('range')){
    e.respondWith(u.searchParams.has('n') ? caches.match(r).then(hit => hit || fetch(r)) : fetch(r).catch(() => caches.match(r).then(hit => hit || Response.error())));
    return;
  }
  // 26/12 : les bruitages du Jasmin, gardés par l'appli /jasmin-2/ : la copie d'abord ; sinon le réseau, comme avant
  if(/^\/jeux\/sons\/jasmin-[\w-]+\.mp3$/.test(u.pathname) && !r.headers.has('range')){ e.respondWith(caches.match(r).then(hit => hit || fetch(r))); return; }
  if(u.pathname.startsWith('/api/') || u.pathname.includes('/voix/') || u.pathname.endsWith('.php')) return;
  if(r.headers.has('range') || /\.(mp4|webm|mp3|m4a|wav)$/i.test(u.pathname)) return;
  // 25/12 : une appli installée sur le téléphone (/tarsif/, et depuis le 26/12 /zarbia/, /karhba-2/ et /jasmin-2/) s'ouvre tout de suite depuis la copie gardée, réseau ou pas ; la nouvelle version arrive derrière, pour la prochaine fois
  if(APPLIS.includes(u.pathname) && r.mode === 'navigate'){
    const neuve = fetch(u.pathname, { cache:'no-cache', credentials:'same-origin', redirect:'manual' }).then(res => { if(!res.ok) return null; const cp = res.clone(); return caches.open(V).then(c => c.put(u.pathname, cp)).then(() => res); }).catch(() => null);
    e.waitUntil(neuve);
    e.respondWith(caches.match(u.pathname).then(hit => hit || neuve.then(res => res || fetch(r))));
    return;
  }
  if(/\.(webp|png|jpe?g|gif|svg|ico|woff2?)$/i.test(u.pathname) || u.pathname.startsWith('/lib/')){
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => keep(r, res))));
    return;
  }
  e.respondWith(fetch(r).then(res => keep(r, res)).catch(() => caches.match(r, { ignoreSearch:r.mode === 'navigate' }).then(hit => hit || (r.mode === 'navigate' ? caches.match('/index.html') : Response.error()))));
});
