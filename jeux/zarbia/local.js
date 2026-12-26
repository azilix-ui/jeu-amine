/* Zarbia sans internet (26/12) : l'arbitre d'api/zarbia.php refait ici, dans l'appareil qui crée la partie, et le lien direct avec l'autre appareil.
   reseau.js envoie les mêmes demandes qu'au serveur (create, join, room, update, sync, hello) ; elles passent par ce lien au lieu d'internet.
   Aucun dessin : testé en Node par docs/zarbia/test-local.mjs. La rencontre par QR codes est dans wifi.js. */
export class Arbitre {
  constructor(){ this.code = 'WIFI'; this.etat = null; this.hote = null; this.msgs = []; this.id = 0; }
  traite(d, t = Date.now()){
    const a = d.action, existe = () => { if(!this.etat) throw new Error('La partie n\'est pas encore créée : attends un peu.'); };
    if(a === 'hello') return { online:[], invites:[] };
    if(a === 'create'){ this.etat = d.state; this.hote = d.client; this.msgs = []; return { code:this.code }; }
    if(a === 'room'){ existe(); return { state:this.etat, host:this.hote }; }
    if(a === 'join'){ existe(); const J = this.etat.joueurs; if(!J.some(j => j.client === d.client)){ if(this.etat.etat !== 'attente') throw new Error('La partie a déjà commencé.'); J.push({ client:d.client, nom:d.name, tete:d.tete, couleur:d.couleur, motif:d.motif }); } return { state:this.etat, host:this.hote }; }
    if(a === 'update'){ existe(); if(d.client !== this.hote) throw new Error('Seul le créateur de la partie peut la lancer.'); this.etat = d.state; return { ok:true }; }
    if(a === 'sync'){ this.msgs.push({ id:++this.id, c:d.client, m:d.msgs, t }); while(this.msgs.length && this.msgs[0].t < t - 20000) this.msgs.shift();
      return { id:this.id, msgs:d.since ? this.msgs.filter(m => m.id > d.since && m.c !== d.client).map(({ id, c, m }) => ({ id, c, m })) : [] }; }
    throw new Error('Action inconnue.');
  }
}
const copie = o => JSON.parse(JSON.stringify(o)), MORCEAU = 12000;   // un gros message est coupé en morceaux (la taille permise change d'un navigateur à l'autre)
function tuyau(canal, recoit){ let buf = ''; canal.onmessage = e => { const s = String(e.data); buf += s.slice(1); if(s[0] === '='){ const t = buf; buf = ''; recoit(JSON.parse(t)); } };
  return o => { const s = JSON.stringify(o); for(let i = 0; i < s.length; i += MORCEAU) canal.send((i + MORCEAU >= s.length ? '=' : '+') + s.slice(i, i + MORCEAU)); }; }
/* l'appareil qui crée la partie : il répond à l'autre, et se répond à lui-même */
export function lienHote(canal){ const A = new Arbitre(); const envoie = tuyau(canal, ({ i, d }) => { let r; try{ r = { i, r:A.traite(d) }; }catch(e){ r = { i, x:e.message }; } if(canal.readyState === 'open') envoie(r); });
  return { arbitre:A, demande:async d => copie(A.traite(copie(d))) }; }
export function lienInvite(canal){ let n = 0; const attend = new Map();
  const envoie = tuyau(canal, ({ i, r, x }) => { const f = attend.get(i); if(!f) return; attend.delete(i); clearTimeout(f.t); x ? f.non(new Error(x)) : f.oui(r); });
  return { demande:d => new Promise((oui, non) => { if(canal.readyState !== 'open') return non(new Error('L\'autre appareil n\'est plus là.')); const i = ++n; attend.set(i, { oui, non, t:setTimeout(() => { attend.delete(i); non(new Error('L\'autre appareil ne répond pas.')); }, 5000) }); envoie({ i, d }); }) }; }

/* ---------- le QR code : on ne garde du « SDP » que ce qui change d'un appareil à l'autre (environ 150 caractères) ---------- */
const val = (sdp, k) => (new RegExp('^a=' + k + ':(.+)$', 'm').exec(sdp) || [])[1]?.trim();
export function resume(type, sdp){
  const C = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => m[1] + '~' + m[2]).filter((x, i, L) => L.indexOf(x) === i && !/^(fe80|169\.254|127\.|::1)/i.test(x)).sort((a, b) => a.includes(':') - b.includes(':')).slice(0, 4);
  const fp = val(sdp, 'fingerprint').replace(/^sha-256 /i, '').split(':').map(h => String.fromCharCode(parseInt(h, 16))).join('');
  return ['ZARBIA1', type === 'offer' ? 'o' : 'r', val(sdp, 'mid') || '0', val(sdp, 'ice-ufrag'), val(sdp, 'ice-pwd'), btoa(fp), C.join(',')].join('|');
}
export function deplie(t){
  const p = String(t).split('|'); if(p.length !== 7 || p[0] !== 'ZARBIA1') return null; const [, y, mid, u, w, f, c] = p, type = y === 'o' ? 'offer' : 'answer';
  if(!/^[\w+\/=-]{4,256}$/.test(u) || !/^[\w+\/=-]{22,256}$/.test(w) || !/^\w{1,16}$/.test(mid)) return null; let fp; try{ fp = [...atob(f)].map(x => x.charCodeAt(0).toString(16).padStart(2, '0').toUpperCase()).join(':'); }catch(e){ return null; } if(fp.length !== 95) return null;
  const C = c.split(',').map(x => x.split('~')).filter(([a, b]) => /^[\w.:-]{3,64}$/.test(a) && /^\d{1,5}$/.test(b));
  return { type, sdp:['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE ' + mid, 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', 'a=ice-ufrag:' + u, 'a=ice-pwd:' + w, 'a=fingerprint:sha-256 ' + fp, 'a=setup:' + (type === 'offer' ? 'actpass' : 'active'), 'a=mid:' + mid, 'a=sctp-port:5000', 'a=max-message-size:65536',
    ...C.map(([a, b], i) => `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${a} ${b} typ host`)].join('\r\n') + '\r\n' };
}
