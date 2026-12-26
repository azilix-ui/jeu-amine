/* Zarbia, deux appareils sur le même Wi-Fi, sans internet (26/12, essai demandé par le papa).
   1. le premier crée la partie et montre un QR code ; 2. le second le scanne et montre le sien ; 3. le premier le scanne : ils sont reliés (WebRTC, lien direct).
   La caméra est demandée AVANT de fabriquer le code : Safari ne donne l'adresse de l'appareil sur le Wi-Fi qu'à une page qui a droit à la caméra. */
import { lienHote, lienInvite, resume, deplie } from './local.js';
import qrcode from '../../lib/qr/qrcode-generator-2.0.4.js';
const $ = id => document.getElementById(id);
let pc = null, flux = null, tour = 0;
const lecteur = () => window.jsQR ? Promise.resolve() : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL('../../lib/qr/jsqr-1.4.0.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => ko(new Error('Le lecteur de QR code manque.')); document.head.append(s); });
async function camera(){ if(flux && flux.active) return; if(!navigator.mediaDevices) throw new Error('Pas de caméra dans ce navigateur.'); try{ flux = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' }, audio:false }); }catch(e){ throw new Error('Il faut autoriser la caméra : elle sert à scanner le code et à trouver l\'autre appareil.'); } }
function eteint(){ if(flux) flux.getTracks().forEach(t => t.stop()); flux = null; }
export function arrete(){ tour++; eteint(); if(pc) pc.close(); pc = null; }
const adresses = p => new Promise(ok => { if(p.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 4000); p.addEventListener('icegatheringstatechange', () => { if(p.iceGatheringState === 'complete'){ clearTimeout(t); ok(); } }); });
const SANS = 'Cet appareil ne trouve pas son adresse sur le Wi-Fi. Est-il bien relié à un Wi-Fi ?';
function dessineQR(txt){ if(txt.endsWith('|')) throw new Error(SANS); const q = qrcode(0, 'L'); q.addData(txt); q.make(); const n = q.getModuleCount(), k = 8, c = $('wQR'), g = c.getContext('2d'); c.width = c.height = (n + 8) * k; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000'; for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(q.isDark(y, x)) g.fillRect((x + 4) * k, (y + 4) * k, k, k); c.dataset.code = txt; }
/* filme jusqu'à lire un code du bon genre ; __wifiLu(texte) sert aux tests */
function scanne(genre, moi){ return new Promise(ok => { const v = $('wVideo'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently:true }); v.srcObject = flux; v.play().catch(() => {});
  const essaie = t => { const d = deplie(t); if(!d) return false; if(d.type !== genre){ $('wDit').textContent = 'Ce code vient du mauvais écran : scanne celui de l\'autre appareil.'; return false; } clearInterval(h); window.__wifiLu = null; ok(d); return true; };
  const h = setInterval(() => { if(moi !== tour) return clearInterval(h); if(!v.videoWidth) return; const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k; g.drawImage(v, 0, 0, c.width, c.height); const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts:'dontInvert' }); if(r && r.data) essaie(r.data); }, 160);
  window.__wifiLu = essaie; }); }
const QR = '<canvas id="wQR" style="width:min(300px, 72vw);max-width:100%;border-radius:12px"></canvas>', VIDEO = '<video id="wVideo" playsinline muted style="width:100%;max-height:44vh;border-radius:14px;background:#000;object-fit:cover"></video>';

/** o : { modal, ferme, relie(lien, hote), perdu() } */
export function ouvre(o){
  arrete(); const moi = tour, ici = () => moi === tour, non = () => { arrete(); o.ferme(); };
  const page = (h, b = '') => { o.modal(`${h}<p id="wDit" role="status" style="font-weight:800;color:#b0462a;margin:8px 0 0"></p><div class="rang">${b}<button class="pill" id="wNon">Annuler</button></div>`); $('wNon').onclick = non; };
  const rate = m => { if(!ici()) return; arrete(); o.modal(`<h2>📡 Ça n'a pas marché</h2><p>${m}</p><p>Vérifie que les deux appareils sont sur <b>le même Wi-Fi</b>. Certains réseaux (avion, hôtel, école) empêchent les appareils de se voir : jouez alors avec « 👫 À deux sur cet écran ».</p><div class="rang"><button class="pill go" id="wRe">🔁 Réessayer</button><button class="pill" id="wNon">Menu</button></div>`); $('wRe').onclick = () => ouvre(o); $('wNon').onclick = non; };
  const nouvelle = () => { pc = new RTCPeerConnection({ iceServers:[] }); return pc; };
  const pret = (canal, hote) => { const f = () => { if(!ici()) return; eteint(); const lien = hote ? lienHote(canal) : lienInvite(canal); canal.addEventListener('close', () => { if(ici()) o.perdu(); }); o.relie(lien, hote); }; if(canal.readyState === 'open') f(); else canal.onopen = f; };
  const cree = async () => { page('<h2>📡 Je crée la partie</h2><p>Un instant…</p>'); await Promise.all([camera(), lecteur()]); if(!ici()) return eteint(); const p = nouvelle(), canal = p.createDataChannel('zarbia'); pret(canal, true); await p.setLocalDescription(await p.createOffer()); await adresses(p); if(!ici()) return;
    page(`<h2>1. Montre ce code</h2>${QR}<p>Sur l'autre appareil : Zarbia, « 📡 Deux appareils », puis « Je rejoins ».</p>`, '<button class="pill go" id="wSuite">Il l\'a scanné ▶</button>'); dessineQR(resume('offer', p.localDescription.sdp));
    await new Promise(ok => { $('wSuite').onclick = ok; }); if(!ici()) return; page(`<h2>2. Scanne son code</h2>${VIDEO}`); const r = await scanne('answer', moi); if(!ici()) return; page('<h2>📡 Les deux appareils se cherchent…</h2>'); setTimeout(() => { if(canal.readyState !== 'open') rate('Les deux appareils ne se trouvent pas.'); }, 25000); await p.setRemoteDescription(r); };
  const rejoint = async () => { page(`<h2>1. Scanne le code de l'autre appareil</h2>${VIDEO}`); await Promise.all([camera(), lecteur()]); if(!ici()) return eteint(); const r = await scanne('offer', moi); if(!ici()) return; const p = nouvelle(); p.ondatachannel = e => pret(e.channel, false);
    await p.setRemoteDescription(r); await p.setLocalDescription(await p.createAnswer()); await adresses(p); if(!ici()) return; page(`<h2>2. Montre ce code à l'autre appareil</h2>${QR}<p>Garde cet écran ouvert : la partie s'ouvre toute seule.</p>`); dessineQR(resume('answer', p.localDescription.sdp)); };
  const lance = f => () => f().catch(e => rate(e.message || 'Une erreur est arrivée.'));
  o.modal(`<h2>📡 Deux appareils</h2><p>Les deux appareils doivent être sur <b>le même Wi-Fi</b>, même sans internet. Ils se reconnaissent avec deux QR codes, lus par la caméra. C'est un essai !</p><div class="rang"><button class="pill go" id="wCree">🧶 Je crée la partie</button><button class="pill go" id="wJoint">📷 Je rejoins</button><button class="pill" id="wNon">Annuler</button></div>`);
  $('wCree').onclick = lance(cree); $('wJoint').onclick = lance(rejoint); $('wNon').onclick = non;
}
