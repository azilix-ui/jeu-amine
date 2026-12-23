/* Cinéma Jasmin : le lecteur à plusieurs voix (23/12).
   Le film est muet ; par-dessus, on joue le fond (musique et bruits, sans les voix) et une voix par réplique :
   nos enregistrements en derja, ou les voix ElevenLabs (français, arabe). Rien à remonter quand on refait une phrase.
   Pour une réplique pas encore enregistrée en derja, on garde la voix d'origine du film (piste « voix »), sinon l'arabe. */
const API = '/api/cinema_voix.php', FILM = '/dessinanime/film.php?f=';
let ctx = null;
export function contexte(){ if(!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if(ctx.state === 'suspended') ctx.resume(); return ctx; }
const cache = new Map();
export function oublie(cle){ cache.delete(cle); }
async function tampon(url, cle = url){
  if(!cache.has(cle)) cache.set(cle, (async () => { const r = await fetch(url, { credentials:'same-origin' }); if(!r.ok) throw new Error('son ' + r.status); const b = await r.arrayBuffer(); return new Promise((ok, ko) => contexte().decodeAudioData(b, ok, ko)); })().catch(e => { cache.delete(cle); throw e; }));
  return cache.get(cle);
}
export const sonVoix = (l, id, ts) => tampon(`${API}?son=${id}&l=${l}&v=${ts || 0}`, `${l}:${id}:${ts || 0}`);

/* Ce qu'on entend pour chaque réplique : [{ id, t, f, src:'tn'|'fr'|'ar'|'film'|null, ts }] */
export function plan(ep, langue, voix){
  return ep.lignes.map(l => {
    const a = k => voix[k] && voix[k][l.id];
    const src = a(langue) ? langue : langue === 'tn' ? (ep.voix ? 'film' : a('ar') ? 'ar' : a('fr') ? 'fr' : null) : null;
    return { id:l.id, t:l.t, f:l.f, src, ts:src && src !== 'film' ? voix[src][l.id].ts : 0 };
  });
}

/* Toutes les voix à la même force, qu'elles viennent de nous ou d'ElevenLabs. */
const forces = new WeakMap();
function niveau(b){
  if(!forces.has(b)){ const x = b.getChannelData(0), W = Math.round(b.sampleRate / 50), e = []; let pic = .01;
    for(let i = 0; i + W <= x.length; i += W){ let q = 0; for(let k = i; k < i + W; k++){ q += x[k] * x[k]; if(Math.abs(x[k]) > pic) pic = Math.abs(x[k]); } e.push(q / W); }
    const h = Math.max(...e) / 16, f = e.filter(v => v > h), r = Math.sqrt(f.reduce((p, v) => p + v, 0) / (f.length || 1));
    forces.set(b, Math.min(.15 / (r || .15), .95 / pic, 6)); }
  return forces.get(b);
}

export class Lecteur {
  constructor(video, dit = () => {}){
    this.v = video; this.dit = dit; this.sources = []; this.jeton = 0; this.fin = 0;
    video.muted = true; video.playsInline = true;
    video.addEventListener('volumechange', () => { if(!video.muted) video.muted = true; });   // le son vient de nos pistes, jamais du film
    video.addEventListener('playing', () => this.lance());
    for(const e of ['pause', 'seeking', 'waiting', 'ended', 'emptied']) video.addEventListener(e, () => this.coupe());
    video.addEventListener('timeupdate', () => {
      if(this.fin && video.currentTime >= this.fin){ this.fin = 0; video.pause(); return; }
      if(this.sources.length && !video.paused && Math.abs((ctx.currentTime - this.t0) - video.currentTime) > .18) this.lance();   // recalage
    });
  }
  /* Charge un épisode dans une langue ; garde la position. */
  async charge(ep, langue, voix){
    const j = ++this.jeton, memeFilm = this.ep && this.ep.film === ep.film, etait = memeFilm && !this.v.paused;
    if(etait) this.v.pause(); this.coupe();
    this.ep = ep; this.plan = plan(ep, langue, voix); this.pret = null;
    if(!memeFilm){ this.v.src = FILM + ep.film; this.v.load(); }
    this.pret = (async () => {
      const film = this.plan.some(p => p.src === 'film');
      const [fond, orig, ...sons] = await Promise.all([tampon(FILM + ep.fond), film ? tampon(FILM + ep.voix) : null, ...this.plan.map(p => p.src && p.src !== 'film' ? sonVoix(p.src, p.id, p.ts).catch(() => null) : null)]);
      if(j === this.jeton) Object.assign(this, { fond, orig, sons });
    })();
    this.dit('charge'); try{ await this.pret; if(j === this.jeton) this.dit('pret'); }catch(e){ if(j === this.jeton) this.dit('erreur'); }
    if(etait && j === this.jeton) this.v.play().catch(() => {});
  }
  async joue(de = null, a = 0){
    contexte(); const j = this.jeton;
    try{ await this.pret; }catch(e){ this.dit('erreur'); return; }
    if(j !== this.jeton) return;
    this.fin = 0; if(de !== null) this.v.currentTime = de; this.fin = a;
    await this.v.play().catch(() => {});
  }
  coupe(){ this.sources.forEach(s => { try{ s.stop(); }catch(e){} }); this.sources = []; }
  piste(buf, quand, decal, gain){
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.connect(g).connect(ctx.destination); g.gain.value = gain;
    if(decal < buf.duration){ s.start(quand, Math.max(0, decal)); this.sources.push(s); } return g.gain;
  }
  lance(){
    if(!this.fond || this.v.paused) return;
    this.coupe(); contexte();
    const m = ctx.currentTime + .03, pos = this.v.currentTime + .03; this.t0 = m - pos;
    this.piste(this.fond, m, pos, 1);
    if(this.orig){   // la voix du film, muette pendant nos répliques
      const g = this.piste(this.orig, m, pos, 1);
      this.plan.forEach(p => { if(p.src && p.src !== 'film'){ const a = m + p.t - .25 - pos, b = m + p.f + .25 - pos; if(b <= m) return; g.setValueAtTime(0, Math.max(m, a)); g.setValueAtTime(1, b); } });
    }
    this.plan.forEach((p, i) => { const b = this.sons[i]; if(!b) return; const d = p.t - pos, g = niveau(b); if(d >= 0) this.piste(b, m + d, 0, g); else if(-d < b.duration) this.piste(b, m, -d, g); });
  }
}

/* Une prise de micro → un WAV propre : silences coupés, volume égal, mono 24 kHz (lisible sur iPad comme sur PC). */
export async function nettoie(blob, enfant = false){
  const c = contexte(), brut = await new Promise(async (ok, ko) => c.decodeAudioData(await blob.arrayBuffer(), ok, ko));
  const vit = enfant ? 1.24 : 1, R = 24000, off = new OfflineAudioContext(1, Math.ceil(brut.duration / vit * R), R), s = off.createBufferSource(), hp = off.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 85; s.buffer = brut; s.playbackRate.value = vit; s.connect(hp).connect(off.destination); s.start();
  const x = (await off.startRendering()).getChannelData(0), W = 480, e = [];
  for(let i = 0; i + W <= x.length; i += W){ let q = 0; for(let k = i; k < i + W; k++) q += x[k] * x[k]; e.push(Math.sqrt(q / W)); }
  const max = Math.max(0, ...e); if(max < .004) throw new Error('On n’entend rien : rapproche-toi du micro et recommence.');
  const seuil = Math.max(max * .06, .0025), a = e.findIndex(v => v > seuil), b = e.length - 1 - [...e].reverse().findIndex(v => v > seuil);
  const de = Math.max(0, a * W - 1900), jus = Math.min(x.length, (b + 1) * W + 3600), y = x.slice(de, jus);
  if(y.length < R * .3) throw new Error('C’est trop court. Recommence !');
  const fort = e.filter(v => v > max * .25), rms = Math.sqrt(fort.reduce((p, v) => p + v * v, 0) / fort.length); let pic = 0; for(const v of y) pic = Math.max(pic, Math.abs(v));
  const g = Math.min(.15 / rms, .92 / pic, 12), n = y.length, w = new DataView(new ArrayBuffer(44 + n * 2)), t = (o, m) => [...m].forEach((ch, i) => w.setUint8(o + i, ch.charCodeAt(0)));
  t(0, 'RIFF'); w.setUint32(4, 36 + n * 2, true); t(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, R, true); w.setUint32(28, R * 2, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); t(36, 'data'); w.setUint32(40, n * 2, true);
  for(let i = 0; i < n; i++){ const f = Math.min(1, i / 240, (n - i) / 720); w.setInt16(44 + i * 2, Math.max(-1, Math.min(1, y[i] * g * f)) * 32767, true); }
  return { wav:new Blob([w.buffer], { type:'audio/wav' }), dur:n / R };
}
