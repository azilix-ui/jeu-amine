/* Hkeyti (حكايتي) : le dessin, les écrans, les doigts, les voix, la sauvegarde. Les règles sont dans regles.js, les listes dans donnees.js. */
import * as R from './regles.js';
import { CATS_OBJ, GRATUITS, PROPS, DECORS, PNJ, BOUTIQUE } from './donnees.js';

const J = new URL('../', import.meta.url).href;           // le dossier jeux/
const src = p => J + p;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = { get(k, d){ try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } } };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const CORPS = window.HOUMA_CORPS || {}, GESTES = window.HOUMA_GESTES || {}, ASSIS = window.HOUMA_ASSIS || {}, DIMS = window.MAISON_DIMS || {};

/* ---------- les personnages ---------- */
// la famille et les invités : [id, nom, voix (api/voix.php v=…), taille (comme dans Ma Houma)]
const FAM = [['essil', 'Essil', 'essil', .76], ['salma', 'Salma', 'salma', .66], ['amine', 'Amine', 'amine', .56], ['anis', 'Papa Anis', 'anis', .86],
  ['imen', 'Maman Imen', '', .82], ['nour', 'Nour', '', .58], ['yasmine', 'Yasmine', '', .68], ['fares', 'Farès', 'jon', .84]];
const FAMI = Object.fromEntries(FAM.map(f => [f[0], f]));
const PNJI = Object.fromEntries(PNJ.map(p => [p[0], p]));
const PACKS = { chkobba:'Les joueurs de Chkobba', moniteurs:'Les moniteurs de Khayl', quartier:'Les gens du quartier', mechants:'Les méchants de 3arka', farceurs:'Les farceurs de Ma Houma' };
const PNJ_K = { zbechir:.6, zhedi:.62, zleila:.62, zmoncef:.6, zzohra:.6, fchameau:.95, fchevre:.5, fchat:.32, fmouette:.36, fane:.72, fpoussins:.26 };
const TENUES = { ville:'👕 En ville', sortie:'🧢 Sortie', chic:'🎩 Chic', fete:'🎉 Fête', jebba:'🧥 Jebba', pyjama:'🌙 Pyjama', plage:'🏖️ Plage', sport:'🏃 Sport',
  foot:'⚽ Foot', hiver:'🧣 Hiver', tablier:'🧑‍🍳 Tablier', astro:'🚀 Astronaute', super:'🦸 Super-héros', or:'✨ Tenue d\'or' };
const POSES = [['debout', '🧍 Debout'], ['salut', '👋 Salut'], ['danse', '💃 Danse'], ['saut', '🤸 Saut'], ['bravo', '🙌 Bravo'], ['assis', '🪑 Assis'], ['dodo', '😴 Yeux fermés']];
const NOM_POSE = { debout:'🧍 Debout', salut:'👋 Salut', garde:'🥋 En garde', victoire:'🏆 Victoire', saut:'🤸 Saut', tombe:'😵 Par terre', lance:'💥 Attaque', bouge:'🐾 Bouge' };
const GFR = { salut:0, danse:1, saut:3, bravo:4 };
// accessoires : [id, nom, image, place, largeur par rapport à la tête, gratuit]
const ACCS = [['aucun', 'Rien', null, '', 0, true], ['chechia', '🟥 Chéchia', 'maison/c_chechia.webp', 'tete', .95, true], ['lunettes', '🕶️ Lunettes', 'maison/c_lunettes.webp', 'yeux', .9, true],
  ['bonnet', '🎅 Bonnet', 'hnach/img/a_bonnet.webp', 'tete', 1.15, false], ['casquette', '🧢 Casquette', 'hnach/img/a_casquette.webp', 'tete', 1.25, false], ['paille', '👒 Chapeau de paille', 'maison/c_paille.webp', 'tete', 1.7, false],
  ['noeud', '🎀 Nœud papillon', 'hnach/img/a_noeud.webp', 'cou', .55, false], ['couronne', '👑 Couronne', 'hnach/img/a_couronne.webp', 'tete', .9, false]];
const ACCI = Object.fromEntries(ACCS.map(a => [a[0], a]));
const nomDe = p => p.nom || (p.pnj ? (PNJI[p.base] || [, '?'])[1] : (FAMI[p.base] || [, '?'])[1]);
const voixDe = p => p ? (p.pnj ? (PNJI[p.base] || [])[2] || '' : (FAMI[p.base] || [])[2] || '') : '';
const posesDe = p => p.pnj ? Object.keys((PNJI[p.base] || [, , , , { debout:1 }])[4]) : POSES.map(x => x[0]);

/* ---------- les images ---------- */
const IMGS = {}; let attente = new Set();
function img(s){ let i = IMGS[s]; if(i) return i; i = IMGS[s] = new Image(); i.decoding = 'async'; i.onload = () => { attente.forEach(f => f()); }; i.src = src(s); return i; }
const pret = i => i && i.complete && i.naturalWidth > 0;
let rafDemande = false; function redessine(){ if(rafDemande) return; rafDemande = true; requestAnimationFrame(() => { rafDemande = false; dessineStudio(); }); }
attente.add(redessine);

/* la forme d'un personnage : l'image, la partie à prendre, sa taille (en « unités » de Ma Houma : un adulte = 246), ses pieds, sa tête */
function forme(p, t = 0){
  if(p.pnj){
    const P = PNJI[p.base]; if(!P) return null; const v = P[4][p.pose] || P[4].debout || Object.values(P[4])[0], i = img(v[0]);
    if(!pret(i)) return { i, H:240 };
    const sw = i.naturalWidth / v[1], sh = i.naturalHeight, k = PNJ_K[p.base] ?? (P[3] === 'mechants' ? .95 : .84);
    let fr = v[2]; if(P[3] === 'farceurs' && p.pose === 'bouge') fr = 6 + Math.floor(t / 120) % 6;
    return { i, sx:fr * sw, sy:0, sw, sh, H:286 * k, px:.5, py:P[3] === 'mechants' ? .96 : 1, tete:null };
  }
  const F = FAMI[p.base] || FAMI.amine, id = F[0], te = CORPS[id] && CORPS[id][p.tenue] ? p.tenue : 'ville', suf = te === 'ville' ? '' : '-' + te, k = F[3];
  const C = CORPS[id][te];
  if(p.pose === 'assis' && ASSIS[id] && ASSIS[id][te]){ const A = ASSIS[id][te], i = img('houma/s-' + id + suf + '.webp');
    return { i, sx:0, sy:0, sw:A[0], sh:A[1], H:286 * k * A[2], px:A[3], py:1, tete:{ x:A[3], y:.01, w:A[4], cou:A[5] } }; }
  if(GFR[p.pose] != null && GESTES[id] && GESTES[id][te]){
    const G = GESTES[id][te], i = img('houma/g-' + id + suf + '.webp'); let fr = GFR[p.pose]; if(p.pose === 'danse' && t) fr = 1 + Math.floor(t / 380) % 2;
    const s = (G[1] / G[3]) / C[1], base = G[4] * G[1] - G[1] / G[3];
    const tete = p.pose === 'saut' ? null : { x:(G[2] * G[0] + (C[2] - .5) * C[0] * s) / G[0], y:(base + C[3] * C[1] * s) / G[1], w:C[4] * C[0] * s / G[0], cou:(base + C[5] * C[1] * s) / G[1] };
    return { i, sx:fr * G[0], sy:0, sw:G[0], sh:G[1], H:286 * k * G[3], px:G[2], py:G[4], tete };
  }
  const i = img('houma/c-' + id + suf + '.webp');
  return { i, sx:p.pose === 'dodo' ? C[0] : 0, sy:0, sw:C[0], sh:C[1], H:286 * k, px:.5, py:1, tete:{ x:C[2], y:C[3], w:C[4], cou:C[5] } };
}

/* ---------- le dessin d'une scène ---------- */
const ARABE = /[؀-ۿ]/;
function coverImg(ctx, i, W, H){ if(!pret(i)){ const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fd3ff'); g.addColorStop(1, '#ffe7b3'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); return; }
  const r = Math.max(W / i.naturalWidth, H / i.naturalHeight), w = i.naturalWidth * r, h = i.naturalHeight * r; ctx.drawImage(i, (W - w) / 2, (H - h) / 2, w, h); }
const decorSrc = id => (DECORS.find(d => d[0] === id) || DECORS[1])[2];
// dessine la scène sc dans ctx (W × H) ; o.boites reçoit la place de chaque élément (pour les doigts) ; o.t = le temps (danse) ; o.cache = bulles cachées ; o.parle = l'acteur qui parle
function dessine(ctx, sc, W, H, o = {}){
  ctx.save(); ctx.clearRect(0, 0, W, H); coverImg(ctx, img(decorSrc(sc.decor)), W, H);
  const u = H / 447, boites = o.boites || {};
  for(const e of R.parOrdre(sc)){
    if(e.k === 'bulle'){ if(o.cache && o.cache.has(e.id)) continue; boites[e.id] = bulle(ctx, sc, e, W, H, boites); continue; }
    let i, sx, sy, sw, sh, hh, px = .5, py = 1, F = null;
    if(e.k === 'acteur'){ F = forme(e.perso, o.t || 0); if(!F || !F.sw){ continue; } ({ i, sx, sy, sw, sh } = F); hh = F.H * u * e.s; px = F.px; py = F.py; }
    else { const d = DIMS[e.prop]; i = img('maison/' + e.prop + '.webp'); if(!d) continue; sx = 0; sy = 0; sw = d[0]; sh = d[1]; const P = PROPS.find(x => x[0] === e.prop); hh = (P ? P[3] : 120) * u * e.s; }
    const ww = hh * sw / sh; let X = e.x * W, Y = e.y * H;
    if(o.parle === e.id) Y -= Math.abs(Math.sin((o.t || 0) / 130)) * hh * .04;
    const cx = X + (.5 - px) * ww * (e.f ? -1 : 1), cy = Y + (.5 - py) * hh;
    boites[e.id] = { cx, cy, w:ww, h:hh, a:e.a * Math.PI / 180 };
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(e.a * Math.PI / 180); if(e.f) ctx.scale(-1, 1);
    if(e.k === 'acteur' && e.perso.pose !== 'saut'){ ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse((px - .5) * ww, (py - .5) * hh, ww * .32, hh * .025, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    if(pret(i)) ctx.drawImage(i, sx, sy, sw, sh, -ww / 2, -hh / 2, ww, hh);
    if(F && F.tete && e.perso.acc && e.perso.acc !== 'aucun') accessoire(ctx, F, e.perso.acc, ww, hh);
    ctx.restore();
  }
  if(o.sel && boites[o.sel] && !o.export){ const b = boites[o.sel]; ctx.save(); ctx.translate(b.cx, b.cy); ctx.rotate(b.a); ctx.setLineDash([10, 8]); ctx.lineWidth = 4; ctx.strokeStyle = '#ff5d8f';
    ctx.strokeRect(-b.w / 2 - 6, -b.h / 2 - 6, b.w + 12, b.h + 12); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.w / 2 + 6, b.h / 2 + 6, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff5d8f'; ctx.font = '800 26px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⤡', b.w / 2 + 6, b.h / 2 + 7); ctx.restore(); }
  if(o.export){ ctx.font = `800 ${Math.round(H * .028)}px 'Baloo 2', system-ui`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6; ctx.fillText('Hkeyti · حكايتي', W - H * .02, H * .985); }
  ctx.restore(); return boites;
}
function accessoire(ctx, F, acc, ww, hh){
  const A = ACCI[acc]; if(!A || !A[2]) return; const i = img(A[2]); if(!pret(i)) return; const T = F.tete;
  const hx = (T.x - .5) * ww, top = (T.y - .5) * hh, hw = T.w * ww, cou = (T.cou - .5) * hh, tH = cou - top, w = hw * A[4], h = w * i.naturalHeight / i.naturalWidth;
  if(A[3] === 'tete') ctx.drawImage(i, hx - w / 2, top + tH * .32 - h, w, h);
  else if(A[3] === 'yeux') ctx.drawImage(i, hx - w / 2, top + tH * .5 - h / 2, w, h);
  else ctx.drawImage(i, hx - w / 2, cou + tH * .02, w, h);
}
function lignes(ctx, t, max){ const out = []; for(const par of String(t).split('\n')){ let l = ''; for(const m of par.split(/\s+/)){ const essai = l ? l + ' ' + m : m; if(ctx.measureText(essai).width > max && l){ out.push(l); l = m; } else l = essai; } out.push(l); } return out; }
const COUL_CRI = '#ffe14d';
function bulle(ctx, sc, e, W, H, boites){
  const s = e.s, fs = Math.round(H * .036 * s), pad = fs * .7, maxW = W * .36 * s;
  ctx.save(); ctx.font = `${e.sorte === 'recit' ? 'italic ' : ''}800 ${fs}px Nunito, system-ui, sans-serif`;
  const ls = lignes(ctx, e.texte || ' ', maxW).slice(0, 9), tw = Math.max(fs * 2, ...ls.map(l => ctx.measureText(l).width)), w = tw + pad * 2, h = ls.length * fs * 1.22 + pad * 1.6;
  const X = e.x * W, Y = e.y * H, x0 = X - w / 2, y0 = Y - h / 2;
  ctx.translate(X, Y); ctx.rotate(e.a * Math.PI / 180); ctx.translate(-X, -Y);
  ctx.lineWidth = Math.max(3, fs * .12); ctx.strokeStyle = '#2a1a3d'; ctx.fillStyle = e.sorte === 'cri' ? COUL_CRI : e.sorte === 'recit' ? '#fff3d6' : e.coul;
  // la queue : vers la tête de celui qui parle, sinon dans la direction choisie
  let qx = X + (e.queue[1] === 'd' ? w * .3 : -w * .3), qy = Y + (e.queue[0] === 'b' ? h * .5 + fs * 1.6 : -h * .5 - fs * 1.6);
  const qb = e.qui && boites[e.qui]; if(qb){ qx = qb.cx; qy = qb.cy - qb.h * .38; const d = Math.hypot(qx - X, qy - Y), m = Math.min(d, Math.max(w, h) * .5 + fs * 2.2); if(d > 1){ qx = X + (qx - X) * m / d; qy = Y + (qy - Y) * m / d; } }
  ctx.beginPath();
  if(e.sorte === 'cri'){ const n = 18; for(let k = 0; k <= n; k++){ const an = k / n * Math.PI * 2, r = k % 2 ? 1 : 1.16; ctx.lineTo(X + Math.cos(an) * w * .6 * r, Y + Math.sin(an) * h * .62 * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if(e.sorte === 'recit'){ ctx.rect(x0, y0, w, h); ctx.fill(); ctx.stroke(); }
  else if(e.sorte === 'pensee'){ ctx.ellipse(X, Y, w * .6, h * .62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); for(let k = 1; k <= 3; k++){ const f = .55 + k * .15, r = fs * (.5 - k * .1); ctx.beginPath(); ctx.arc(X + (qx - X) * f, Y + (qy - Y) * f, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  else { const r = Math.min(fs * 1.1, h / 2); ctx.roundRect ? ctx.roundRect(x0, y0, w, h, r) : ctx.rect(x0, y0, w, h); ctx.fill(); ctx.stroke();
    const ang = Math.atan2(qy - Y, qx - X), bx = X + Math.cos(ang) * Math.min(w, h) * .3, by = Y + Math.sin(ang) * Math.min(w, h) * .3, px = -Math.sin(ang) * fs * .6, py = Math.cos(ang) * fs * .6;
    ctx.beginPath(); ctx.moveTo(bx + px, by + py); ctx.lineTo(qx, qy); ctx.lineTo(bx - px, by - py); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + px * 1.2, by + py * 1.2); ctx.lineTo(bx - px * 1.2, by - py * 1.2); ctx.lineWidth = ctx.lineWidth * 1.6; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); }
  ctx.fillStyle = '#2a1a3d'; ctx.textBaseline = 'top'; const rtl = ARABE.test(e.texte); ctx.textAlign = 'center'; if(rtl) try{ ctx.direction = 'rtl'; }catch(_){}
  ls.forEach((l, k) => ctx.fillText(l, X, y0 + pad * .8 + k * fs * 1.22));
  ctx.restore(); return { cx:X, cy:Y, w, h, a:e.a * Math.PI / 180 };
}

/* ---------- la sauvegarde ---------- */
let joueur = null, sv = null;
const cle = () => 'hkeyti:' + joueur;
const petit = () => (joueur || '').toLowerCase() === 'amine';
const neuf = () => ({ E:R.nouvelEtat(), persos:[], histoires:[], reglages:{ coffre:true, langue:'fr' }, t:0 });
let svT = 0;
function sauve(tout = false){ if(!joueur) return; clearTimeout(svT); const f = () => { sv.t = Date.now(); if(!store.set(cle(), sv)) toast('⚠️ La tablette est pleine : efface une vieille histoire.'); }; if(tout) f(); else svT = setTimeout(f, 700); }
function charge(d){ const s = Object.assign(neuf(), d || {}); s.E = Object.assign(R.nouvelEtat(), s.E || {}); s.reglages = Object.assign({ coffre:true, langue:'fr' }, s.reglages || {});
  s.persos = (Array.isArray(s.persos) ? s.persos : []).slice(0, R.LIMITES.persos).map(p => Object.assign(R.sanePerso(p), { id:String(p.id || R.nouvelId('p')) }));
  s.histoires = (Array.isArray(s.histoires) ? s.histoires : []).slice(0, R.LIMITES.histoires).map(R.saneHistoire); return s; }
const AVA = n => { const k = String(n).toLowerCase(); return ['anis', 'imen', 'essil', 'salma', 'amine'].includes(k) ? src('avatars/' + k + '.webp') : src('avatars/mascotte-' + (['nour', 'yasmine', 'fares'].includes(k) ? k : 'nour') + '.webp'); };
async function setJoueur(n){
  joueur = n; sv = charge(store.get(cle(), null));
  if(window.Famille && Famille.track){ Famille.track('hkeyti', n, [cle()]); try{ const r = await Famille.load('hkeyti', n), d = r && r[cle()]; if(d && joueur === n && (d.t || 0) > (sv.t || 0)){ sv = charge(d); store.set(cle(), sv); } }catch(e){} }
  const k = n.toLowerCase();
  if(!sv.persos.length){ const base = FAMI[k] ? k : 'amine'; sv.persos.push(Object.assign(R.sanePerso({ base, tenue:'ville', pose:'salut', nom:FAMI[k] ? FAMI[k][1] : n }), { id:R.nouvelId('p') })); }
  const g = R.bienvenue(sv.E); sauve(true);
  $('#bJoueur img').src = AVA(n); $('#bJoueur span').textContent = n; gemmes(); va('accueil');
  if(g){ setTimeout(() => { modal(`<h3>🎁 Bienvenue dans Hkeyti, ${esc(n)} !</h3><p style="font-size:19px">Voici <b>${g} gemmes</b> pour commencer. Crée tes personnages, invente des histoires, et gagne d'autres gemmes dans les petits jeux.</p><button class="btn rose" data-f>Super !</button>`); dit('bienvenue', n); }, 300); }
  else dit('salut', n);
}
async function choisir(){
  if(!window.Famille) return setJoueur('Amine');
  const n = await Famille.choosePlayer({ title:'Qui joue ?', cancel:!!joueur, extra:[{ name:'Anis', color:'#0f766e', emoji:'🧔' }, { name:'Imen', color:'#b4235a', emoji:'👩' }], avatar:k => `<img src="${AVA(k.name)}" alt="" onerror="this.remove()">` });
  if(n) await setJoueur(n);
}
const possede = id => R.possede(sv.E, id);
const decorOuvert = d => d[3] || possede('d:' + d[0]);
const catOuverte = c => GRATUITS.includes(c) || possede('o:' + c);
const packOuvert = p => possede('p:' + p);
const accOuvert = a => ACCI[a] && (ACCI[a][5] || possede('a:' + a));

/* ---------- la voix du jeu (arabe ou français, réglage ⚙️) ---------- */
const PHRASES = { bienvenue:['Bienvenue dans Hkeyti, {n} ! Voici des gemmes pour commencer.', 'مَرْحَبًا بِكَ فِي حِكَايْتِي يَا {n}! هَذِهِ جَوَاهِرُ لِتَبْدَأَ.'], salut:['Bonjour {n} ! On invente une histoire ?', 'أَهْلًا {n}! هَيَّا نَخْتَرِعُ حِكَايَةً؟'],
  gemmes:['Bravo ! Tu gagnes {n} gemmes.', 'أَحْسَنْتَ! رَبِحْتَ {n} جَوَاهِر.'], coffre:['Le coffre s\'ouvre…', 'الصُّنْدُوقُ يَنْفَتِحُ…'], achat:['C\'est à toi !', 'هَذَا لَكَ الآن!'],
  memoire:['Retrouve les paires de personnages.', 'اِبْحَثْ عَنِ الأَزْوَاجِ.'], attrape:['Attrape les fleurs de jasmin avec le couffin, évite les abeilles !', 'اِلْتَقِطْ زُهُورَ اليَاسَمِينِ وَابْتَعِدْ عَنِ النَّحْلِ!'],
  habille:['Habille ton personnage comme le modèle.', 'أَلْبِسْ شَخْصِيَّتَكَ مِثْلَ النَّمُوذَجِ.'], fini:['Ton histoire est finie. Bravo !', 'اِنْتَهَتْ حِكَايَتُكَ. أَحْسَنْتَ!'] };
function dit(k, n = ''){ const L = sv ? sv.reglages.langue : 'fr'; if(L === 'off' || !PHRASES[k]) return; if(window.FamilleVoix && !FamilleVoix.on()) return;
  try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(PHRASES[k][L === 'ar' ? 1 : 0].replace('{n}', n)); u.lang = L === 'ar' ? 'ar' : 'fr-FR'; speechSynthesis.speak(u); }catch(e){} }
const HOUMA = src('houma/son.php');
const SON = (n, v = .7) => { try{ const a = new Audio(HOUMA + '?n=' + n); a.volume = v; a.play().catch(() => {}); }catch(e){} };

/* ---------- les écrans ---------- */
let ecran = 'accueil';
function va(e){ if(e === 'coffre'){ coffre(); return; } ecran = e; $$('.ecran').forEach(x => x.classList.toggle('on', x.id === e)); gemmes();
  if(e === 'persos') listePersos(); if(e === 'histoires') listeHistoires(); if(e === 'boutique') boutique(); if(e === 'jeux') listeJeux(); if(e === 'accueil') $('#tCoffre').style.display = sv && sv.reglages.coffre ? '' : 'none'; }
function gemmes(){ $$('.gemmes b').forEach(b => b.textContent = sv ? sv.E.gemmes : 0); }
function modal(html, prepare){ const m = $('#modal'), c = $('#modalC'); c.innerHTML = html; m.classList.add('on'); c.querySelectorAll('[data-f]').forEach(b => b.onclick = ferme); if(prepare) prepare(c); return c; }
function ferme(){ $('#modal').classList.remove('on'); }
$('#modal').addEventListener('pointerdown', e => { if(e.target.id === 'modal') ferme(); });
let toastT = 0; function toast(t, ms = 2600){ const d = $('#toast'); d.textContent = t; d.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => d.classList.remove('on'), ms); }
document.addEventListener('click', e => { const b = e.target.closest('[data-va]'); if(b){ SON('pop1', .4); va(b.dataset.va); } });
$('#bJoueur').onclick = choisir;
$('#bReglages').onclick = reglages;
function reglages(){
  const r = sv.reglages;
  modal(`<h3>⚙️ Réglages</h3><div class="lab">La voix du jeu</div><div class="choix">${[['fr', '🇫🇷 Français'], ['ar', '🇹🇳 العربية'], ['off', '🔇 Sans']].map(([k, n]) => `<button class="puce ${r.langue === k ? 'on' : ''}" data-l="${k}">${n}</button>`).join('')}</div>
    <div class="lab">Le coffre surprise (pour les parents)</div><div class="choix"><button class="puce ${r.coffre ? 'on' : ''}" data-c="1">🎁 Ouvert</button><button class="puce ${!r.coffre ? 'on' : ''}" data-c="0">🚫 Fermé</button></div>
    <p style="color:#5b4b6e">Les voix des personnages et les consignes se coupent avec la touche V ou le bouton « 🗣️ Consignes » du site.</p>
    <div class="choix"><button class="btn ciel" id="rJ">🔁 Changer de joueur</button><button class="btn" data-f>Fermer</button></div>`, c => {
    c.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { r.langue = b.dataset.l; sauve(); reglages(); dit('salut', joueur); });
    c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { r.coffre = b.dataset.c === '1'; sauve(); reglages(); $('#tCoffre').style.display = r.coffre ? '' : 'none'; });
    c.querySelector('#rJ').onclick = () => { ferme(); choisir(); }; });
}

/* ---------- les vignettes (petits dessins sur canvas) ---------- */
const VIGN = new Set();
attente.add(() => { for(const f of VIGN) f(); });
function vignettePerso(p, w = 120, h = 150){
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px';
  const f = () => { if(!c.isConnected && c.dataset.vu){ VIGN.delete(f); return; } c.dataset.vu = 1; const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    const F = forme(p); if(!F || !F.sw || !pret(F.i)) return; const hh = c.height * .94, ww = hh * F.sw / F.sh, sc = Math.min(1, c.width * .96 / ww), H2 = hh * sc, W2 = ww * sc;
    const X = c.width / 2, Y = c.height * .98; ctx.save(); ctx.translate(X + (.5 - F.px) * W2, Y + (.5 - F.py) * H2); ctx.drawImage(F.i, F.sx, F.sy, F.sw, F.sh, -W2 / 2, -H2 / 2, W2, H2);
    if(F.tete && p.acc && p.acc !== 'aucun') accessoire(ctx, F, p.acc, W2, H2); ctx.restore(); };
  VIGN.add(f); f(); setTimeout(f, 50); return c;
}
function vignetteScene(sc, h = 64){ const [W, H] = R.FORMATS[sc.format]; const c = document.createElement('canvas'); c.width = Math.round(W / H * h * 2); c.height = h * 2;
  const f = () => { if(!c.isConnected && c.dataset.vu){ VIGN.delete(f); return; } c.dataset.vu = 1; const ctx = c.getContext('2d'); ctx.save(); ctx.scale(c.width / W, c.height / H); dessine(ctx, sc, W, H, {}); ctx.restore(); };
  VIGN.add(f); f(); return c; }
function caseImg(s, nom, opts = {}){ const d = document.createElement('button'); d.className = 'case' + (opts.ferme ? ' ferme' : '') + (opts.on ? ' on' : '');
  d.innerHTML = (s ? `<img src="${src(s)}" alt="" loading="lazy" style="max-height:${opts.h || 80}px;${opts.cover ? 'width:100%;height:' + (opts.h || 80) + 'px;object-fit:cover;border-radius:10px' : 'object-fit:contain'}">` : '') + `<span>${esc(nom)}</span>` + (opts.prix != null ? `<span class="prix">${opts.prix} 💎</span>` : ''); return d; }

/* ---------- 🎭 mes personnages ---------- */
function listePersos(){
  const C = $('#persosC'); C.innerHTML = `<div class="carte"><h3>Tes personnages (${sv.persos.length}/${R.LIMITES.persos})</h3><div class="grille" id="gP"></div></div>`;
  const g = C.querySelector('#gP');
  sv.persos.forEach((p, i) => { const b = document.createElement('button'); b.className = 'case'; b.appendChild(vignettePerso(p)); b.insertAdjacentHTML('beforeend', `<span>${esc(nomDe(p))}</span>`); b.onclick = () => editePerso(i); g.appendChild(b); });
  if(sv.persos.length < R.LIMITES.persos){ const b = document.createElement('button'); b.className = 'case'; b.innerHTML = '<span style="font-size:54px">➕</span><span>Nouveau personnage</span>'; b.onclick = () => editePerso(-1); g.appendChild(b); }
}
function editePerso(i){
  const p = i >= 0 ? Object.assign({}, sv.persos[i]) : Object.assign(R.sanePerso({ base:FAMI[(joueur || '').toLowerCase()] ? joueur.toLowerCase() : 'salma', pose:'salut' }), { id:R.nouvelId('p') });
  const C = $('#persosC');
  const rend = () => {
    const poses = posesDe(p); if(!poses.includes(p.pose)) p.pose = poses[0];
    C.innerHTML = `<div class="carte createur"><div class="apercu" id="ap"></div><div>
      <div class="lab">Son prénom</div><input type="text" id="pNom" maxlength="24" placeholder="${esc(nomDe(Object.assign({}, p, { nom:'' })))}" value="${esc(p.nom)}">
      <div class="lab">Qui est-ce ?</div><div class="choix" id="cQui"></div>
      ${p.pnj ? '' : `<div class="lab">Sa tenue</div><div class="choix" id="cTen"></div>`}
      <div class="lab">Sa pose</div><div class="choix" id="cPose"></div>
      ${p.pnj ? '' : `<div class="lab">Un accessoire</div><div class="choix" id="cAcc"></div>`}
      <div class="choix" style="margin-top:16px"><button class="btn rose" id="pOk">💾 Garder</button><button class="btn" id="pNon">⬅️ Retour</button>${i >= 0 ? '<button class="btn" id="pDel">🗑️</button>' : ''}</div></div></div>`;
    C.querySelector('#ap').appendChild(vignettePerso(p, 260, 340));
    const qui = C.querySelector('#cQui');
    for(const f of FAM){ const b = document.createElement('button'); b.className = 'puce' + (!p.pnj && p.base === f[0] ? ' on' : ''); b.innerHTML = `<img src="${AVA(f[0])}" alt="" style="width:34px;height:34px;border-radius:50%;object-fit:cover">${esc(f[1])}`; b.onclick = () => { p.pnj = false; p.base = f[0]; rend(); }; qui.appendChild(b); }
    for(const P of PNJ){ const ouvert = packOuvert(P[3]); const b = document.createElement('button'); b.className = 'puce' + (p.pnj && p.base === P[0] ? ' on' : '') + (ouvert ? '' : ' ferme'); b.textContent = (ouvert ? '' : '🔒 ') + P[1];
      b.onclick = () => { if(!ouvert){ proposeAchat('p:' + P[3]); return; } p.pnj = true; p.base = P[0]; p.acc = 'aucun'; rend(); }; qui.appendChild(b); }
    const ten = C.querySelector('#cTen'); if(ten) for(const [k, n] of Object.entries(TENUES)){ const b = document.createElement('button'); b.className = 'puce' + (p.tenue === k ? ' on' : ''); b.textContent = n; b.onclick = () => { p.tenue = k; rend(); }; ten.appendChild(b); }
    const po = C.querySelector('#cPose'); for(const k of poses){ const b = document.createElement('button'); b.className = 'puce' + (p.pose === k ? ' on' : ''); b.textContent = (POSES.find(x => x[0] === k) || [, NOM_POSE[k] || k])[1]; b.onclick = () => { p.pose = k; rend(); }; po.appendChild(b); }
    const ac = C.querySelector('#cAcc'); if(ac) for(const a of ACCS){ const ouvert = accOuvert(a[0]); const b = document.createElement('button'); b.className = 'puce' + (p.acc === a[0] ? ' on' : '') + (ouvert ? '' : ' ferme'); b.textContent = (ouvert ? '' : '🔒 ') + a[1];
      b.onclick = () => { if(!ouvert){ proposeAchat('a:' + a[0]); return; } p.acc = a[0]; rend(); }; ac.appendChild(b); }
    C.querySelector('#pNom').oninput = e => { p.nom = e.target.value.slice(0, 24); };
    C.querySelector('#pOk').onclick = () => { const q = Object.assign(R.sanePerso(p), { id:p.id }); if(i >= 0) sv.persos[i] = q; else sv.persos.push(q); sauve(); SON('clap1', .5); toast('✨ ' + nomDe(q) + ' est prêt' + (q.base === 'salma' || q.base === 'imen' || q.base === 'nour' || q.base === 'yasmine' ? 'e' : '') + ' pour tes histoires !'); listePersos(); };
    C.querySelector('#pNon').onclick = listePersos;
    const del = C.querySelector('#pDel'); if(del) del.onclick = () => modal(`<h3>Effacer ${esc(nomDe(p))} ?</h3><div class="choix"><button class="btn rose" id="oui">🗑️ Oui</button><button class="btn" data-f>Non</button></div>`, c => c.querySelector('#oui').onclick = () => { sv.persos.splice(i, 1); sauve(); ferme(); listePersos(); });
  };
  rend();
}

/* ---------- 🛍️ la boutique et 🎁 le coffre ---------- */
function apercuArticle(id){ const [k, v] = id.split(':');
  if(k === 'd') return decorSrc(v); if(k === 'a') return ACCI[v] && ACCI[v][2];
  if(k === 'p'){ const P = PNJ.find(x => x[3] === v); return P && P[4].debout[0]; }
  if(k === 'o'){ const P = PROPS.find(x => x[2] === v); return P && 'maison/' + P[0] + '.webp'; } return null; }
function boutique(){
  const C = $('#boutiqueC'); C.innerHTML = '';
  for(const [k, titre] of [['d', '🏞️ Des décors'], ['p', '🧍 Des personnages'], ['o', '🪑 Des objets'], ['a', '🎩 Des accessoires']]){
    const L = BOUTIQUE.filter(a => a[0][0] === k); if(!L.length) continue;
    const c = document.createElement('div'); c.className = 'carte'; c.innerHTML = `<h3>${titre}</h3><div class="grille"></div>`; const g = c.querySelector('.grille');
    for(const a of L){ const a2 = possede(a[0]); const b = caseImg(apercuArticle(a[0]), a[1].replace(/^[^:]+ : /, '') + (a2 ? ' ✅' : ''), { prix:a2 ? null : a[2], cover:k === 'd', h:k === 'd' ? 70 : 84 }); b.onclick = () => proposeAchat(a[0]); g.appendChild(b); }
    C.appendChild(c);
  }
}
function proposeAchat(id){
  const a = BOUTIQUE.find(x => x[0] === id); if(!a) return; if(possede(id)){ toast('✅ Tu l\'as déjà !'); return; }
  const s = apercuArticle(id);
  modal(`<h3>${esc(a[1])}</h3>${s ? `<img src="${src(s)}" alt="" style="max-width:100%;max-height:220px;display:block;margin:0 auto;border-radius:14px">` : ''}
    <p style="font-size:19px;text-align:center">Prix : <b>${a[2]} 💎</b> · tu as <b>${sv.E.gemmes} 💎</b></p>
    <div class="choix" style="justify-content:center"><button class="btn rose" id="ach" ${sv.E.gemmes < a[2] ? 'disabled' : ''}>🛍️ Acheter</button>${sv.E.gemmes < a[2] ? '<button class="btn menthe" data-va="jeux" data-f>🎲 Gagner des gemmes</button>' : ''}<button class="btn" data-f>Non merci</button></div>`, c => {
    c.querySelector('#ach').onclick = () => { const r = R.achete(sv.E, a); if(r.ok){ sauve(); SON('coffre1', .6); dit('achat'); toast('🎉 ' + a[1].replace(/^[^:]+ : /, '') + ' est à toi !'); ferme(); gemmes(); if(ecran === 'boutique') boutique(); if(ecran === 'studio') tiroir(); if(ecran === 'persos') listePersos(); } }; });
}
function coffre(){
  if(!sv.reglages.coffre) return;
  const rend = (res) => modal(`<h3>🎁 Le coffre surprise</h3><div style="text-align:center"><img src="${src('hkeyti/img/coffre.webp')}" alt="" class="${res ? '' : 'coffreA'}" style="width:200px">
    ${res ? (res.ok ? `<div style="font-size:15px;font-weight:800" class="rare-${res.rarete}">${{ commun:'Commun', rare:'Rare !', epique:'Épique !!', legendaire:'LÉGENDAIRE !!!' }[res.rarete]}</div>
      ${apercuArticle(res.article[0]) ? `<img src="${src(apercuArticle(res.article[0]))}" alt="" style="max-height:150px;max-width:100%;border-radius:12px">` : ''}<p style="font-size:20px;font-weight:800">${esc(res.article[1])}</p>${res.doublon ? '<p>Tu l\'avais déjà : 10 gemmes te sont rendues 💎</p>' : ''}` : '') : ''}
    <p>Chaque coffre coûte <b>${R.COFFRE} 💎</b> · tu as <b>${sv.E.gemmes} 💎</b>.<br><small>Commun 65 % · Rare 25 % · Épique 9 % · Légendaire 1 %</small></p></div>
    <div class="choix" style="justify-content:center"><button class="btn rose" id="ouvre" ${sv.E.gemmes < R.COFFRE ? 'disabled' : ''}>🎁 Ouvrir</button><button class="btn" data-f>Fermer</button></div>`, c => {
    c.querySelector('#ouvre').onclick = () => { const r = R.tirage(sv.E, BOUTIQUE); if(!r.ok) return; sauve(); gemmes(); dit('coffre'); SON('coffre1', .7); const im = c.querySelector('img'); im.classList.add('coffreA'); setTimeout(() => { rend(r); SON('clap1', .5); }, 900); }; });
  rend(null);
}

/* ---------- 🎬 les histoires ---------- */
let H = null, iScene = 0, sel = null, hist = R.historique(), boitesStudio = {};
const scene = () => H.scenes[iScene];
function listeHistoires(){
  const C = $('#histoiresC'); C.innerHTML = `<div class="carte"><div class="choix"><button class="btn rose" id="hNew">➕ Nouvelle histoire</button><button class="btn or" id="hEx">✨ Une histoire pour commencer</button></div></div><div id="hL"></div>`;
  C.querySelector('#hNew').onclick = () => { if(sv.histoires.length >= R.LIMITES.histoires){ toast('20 histoires au plus : efface une vieille histoire.'); return; } const h = R.nouvelleHistoire('Mon histoire ' + (sv.histoires.length + 1)); sv.histoires.unshift(h); sauve(); ouvre(h); };
  C.querySelector('#hEx').onclick = () => { if(sv.histoires.length >= R.LIMITES.histoires){ toast('20 histoires au plus : efface une vieille histoire.'); return; } const h = exemple(); sv.histoires.unshift(h); sauve(); ouvre(h); };
  const L = C.querySelector('#hL');
  if(!sv.histoires.length) L.innerHTML = '<div class="carte" style="font-size:19px">Tu n\'as pas encore d\'histoire. Appuie sur <b>➕ Nouvelle histoire</b> !</div>';
  sv.histoires.forEach((h, i) => { const c = document.createElement('div'); c.className = 'carte'; c.style.display = 'flex'; c.style.gap = '12px'; c.style.alignItems = 'center'; c.style.flexWrap = 'wrap';
    const v = vignetteScene(h.scenes[0], 80); v.style.borderRadius = '10px'; v.style.height = '80px'; c.appendChild(v);
    c.insertAdjacentHTML('beforeend', `<div style="flex:1;min-width:140px"><b style="font-size:21px">${esc(h.titre)}</b><br><span style="color:#5b4b6e">${h.scenes.length} scène${h.scenes.length > 1 ? 's' : ''}</span></div>
      <div class="choix"><button class="btn rose petit" data-a="o">✏️ Ouvrir</button><button class="btn or petit" data-a="r">▶️</button><button class="btn petit" data-a="c" aria-label="Copier">📄</button><button class="btn petit" data-a="d" aria-label="Effacer">🗑️</button></div>`);
    c.querySelector('[data-a=o]').onclick = () => ouvre(h); c.querySelector('[data-a=r]').onclick = () => regarde(h, 0);
    c.querySelector('[data-a=c]').onclick = () => { if(sv.histoires.length >= R.LIMITES.histoires) return toast('20 histoires au plus.'); const k = R.saneHistoire(JSON.parse(JSON.stringify(h))); k.id = R.nouvelId('h'); k.titre = (h.titre + ' (copie)').slice(0, 60); sv.histoires.splice(i + 1, 0, k); sauve(); listeHistoires(); };
    c.querySelector('[data-a=d]').onclick = () => modal(`<h3>Effacer « ${esc(h.titre)} » ?</h3><p>Elle ne pourra pas revenir.</p><div class="choix"><button class="btn rose" id="oui">🗑️ Effacer</button><button class="btn" data-f>Non</button></div>`, m => m.querySelector('#oui').onclick = () => { sv.histoires.splice(i, 1); sauve(); ferme(); listeHistoires(); });
    L.appendChild(c); });
}
function exemple(){
  const moi = sv.persos[0] || R.sanePerso({ base:'amine' }), autre = moi.base === 'amine' ? 'salma' : 'amine';
  const h = R.nouvelleHistoire('La surprise du parc'); h.scenes = [];
  const s1 = R.nouvelleScene('parc'); const a = R.ajoute(s1, 'acteur', { x:.32, y:.9, perso:Object.assign({}, moi, { pose:'salut' }) }); const b = R.ajoute(s1, 'acteur', { x:.68, y:.9, f:true, perso:{ base:autre, pose:'debout' } });
  R.ajoute(s1, 'bulle', { x:.3, y:.18, texte:'Bonjour ! Tu viens jouer au parc ?', qui:a.id }); R.ajoute(s1, 'bulle', { x:.72, y:.3, texte:'Oui ! Mais d\'abord, une surprise…', qui:b.id, sorte:'parole' });
  const s2 = R.nouvelleScene('souk'); const c = R.ajoute(s2, 'acteur', { x:.35, y:.92, perso:Object.assign({}, moi, { pose:'danse', tenue:'fete' }) }); const d = R.ajoute(s2, 'acteur', { x:.65, y:.92, perso:{ base:autre, pose:'bravo', tenue:'fete' } });
  R.ajoute(s2, 'bulle', { x:.5, y:.12, texte:'Et ils dansèrent toute la soirée au souk.', sorte:'recit' }); R.ajoute(s2, 'bulle', { x:.3, y:.35, texte:'Youpi !', qui:c.id, sorte:'cri' });
  h.scenes.push(s1, s2); return h;
}
function ouvre(h){ H = h; iScene = 0; sel = null; hist = R.historique(); va('studio'); $('#sTitre').textContent = h.titre; ongletAct = 'decors'; tiroir(); bande(); taille(); redessine(); }

/* ---------- le studio ---------- */
const cv = $('#cv'), ctx = cv.getContext('2d');
function taille(){ const [W, Hh] = R.FORMATS[scene().format]; if(cv.width !== W || cv.height !== Hh){ cv.width = W; cv.height = Hh; }
  const z = $('#sceneZ').getBoundingClientRect(), r = Math.min((z.width - 16) / W, (z.height - 16) / Hh); cv.style.width = Math.max(50, W * r) + 'px'; cv.style.height = Math.max(30, Hh * r) + 'px'; }
addEventListener('resize', () => { if(ecran === 'studio'){ taille(); redessine(); } });
function dessineStudio(){ if(ecran !== 'studio' || !H) return; boitesStudio = dessine(ctx, scene(), cv.width, cv.height, { sel, boites:{} }); outils(); }
function change(f, garde = true){ if(garde) R.memorise(hist, scene()); f(); sauve(); redessine(); majVignette(); }
let ongletAct = 'decors', catAct = 'salon', packAct = 'mes';
$$('.onglets button').forEach(b => b.onclick = () => { ongletAct = b.dataset.o; tiroir(); });
function tiroir(){
  $$('.onglets button').forEach(b => b.classList.toggle('on', b.dataset.o === ongletAct));
  const C = $('#tiroirC'); C.innerHTML = ''; C.scrollTop = 0;
  if(ongletAct === 'decors'){ const g = document.createElement('div'); g.className = 'grille'; C.appendChild(g);
    for(const d of DECORS){ const o = decorOuvert(d); const b = caseImg(d[2], d[1], { cover:true, h:56, ferme:!o, on:scene().decor === d[0] }); b.onclick = () => { if(!o) return proposeAchat('d:' + d[0]); change(() => { scene().decor = d[0]; }); tiroir(); }; g.appendChild(b); } }
  if(ongletAct === 'gens'){
    const ch = document.createElement('div'); ch.className = 'choix'; ch.style.marginBottom = '8px'; C.appendChild(ch);
    for(const [k, n] of [['mes', '⭐ Les miens'], ['famille', '👨‍👩‍👧‍👦 Famille'], ...Object.entries(PACKS)]){ const o = k === 'mes' || k === 'famille' || packOuvert(k); const b = document.createElement('button'); b.className = 'puce' + (packAct === k ? ' on' : '') + (o ? '' : ' ferme'); b.style.fontSize = '14px'; b.textContent = (o ? '' : '🔒 ') + n; b.onclick = () => { if(!o) return proposeAchat('p:' + k); packAct = k; tiroir(); }; ch.appendChild(b); }
    const g = document.createElement('div'); g.className = 'grille'; C.appendChild(g);
    const L = packAct === 'mes' ? sv.persos : packAct === 'famille' ? FAM.map(f => R.sanePerso({ base:f[0], pose:'debout' })) : PNJ.filter(p => p[3] === packAct).map(p => R.sanePerso({ base:p[0], pnj:true, pose:'debout' }));
    for(const p of L){ const b = document.createElement('button'); b.className = 'case'; b.appendChild(vignettePerso(p, 70, 86)); b.insertAdjacentHTML('beforeend', `<span>${esc(nomDe(p))}</span>`);
      b.onclick = () => { if(R.compte(scene(), 'acteur') >= R.LIMITES.acteurs) return toast('8 personnages au plus dans une scène.'); let e; change(() => { e = R.ajoute(scene(), 'acteur', { x:.25 + Math.random() * .5, y:.9, perso:p }); }); sel = e && e.id; SON('pop1', .4); redessine(); }; g.appendChild(b); }
    if(packAct === 'mes'){ const b = document.createElement('button'); b.className = 'case'; b.innerHTML = '<span style="font-size:40px">🎭</span><span>Créer un personnage</span>'; b.onclick = () => { va('persos'); editePerso(-1); }; g.appendChild(b); }
  }
  if(ongletAct === 'objets'){
    const ch = document.createElement('div'); ch.className = 'choix'; ch.style.marginBottom = '8px'; C.appendChild(ch);
    for(const [k, n] of Object.entries(CATS_OBJ)){ if(!PROPS.some(p => p[2] === k)) continue; const o = catOuverte(k); const b = document.createElement('button'); b.className = 'puce' + (catAct === k ? ' on' : '') + (o ? '' : ' ferme'); b.style.fontSize = '14px'; b.textContent = (o ? '' : '🔒 ') + n; b.onclick = () => { if(!o) return proposeAchat('o:' + k); catAct = k; tiroir(); }; ch.appendChild(b); }
    const g = document.createElement('div'); g.className = 'grille'; C.appendChild(g);
    for(const p of PROPS.filter(p => p[2] === catAct)){ const b = caseImg('maison/' + p[0] + '.webp', p[1], { h:60 }); b.onclick = () => { if(R.compte(scene(), 'objet') >= R.LIMITES.objets) return toast('20 objets au plus dans une scène.'); let e; change(() => { e = R.ajoute(scene(), 'objet', { x:.2 + Math.random() * .6, y:.92, prop:p[0] }); }); sel = e && e.id; SON('pop1', .4); redessine(); }; g.appendChild(b); }
  }
  if(ongletAct === 'bulles'){
    C.insertAdjacentHTML('beforeend', `<div class="grille" style="grid-template-columns:1fr 1fr">${[['parole', '💬', 'Elle parle'], ['pensee', '💭', 'Il pense'], ['cri', '❗', 'Il crie'], ['recit', '📜', 'Le récit']].map(([k, e, n]) => `<button class="case" data-b="${k}" style="min-height:76px"><span style="font-size:34px">${e}</span><span>${n}</span></button>`).join('')}</div>
      <div class="lab">Phrases toutes prêtes</div><div class="choix" id="pret"></div>`);
    C.querySelectorAll('[data-b]').forEach(b => b.onclick = () => nouvelleBulle(b.dataset.b));
    const P = C.querySelector('#pret'); for(const t of PRETES){ const b = document.createElement('button'); b.className = 'puce'; b.style.fontSize = '15px'; b.textContent = t; b.onclick = () => nouvelleBulle(t === 'Il était une fois…' ? 'recit' : 'parole', t); P.appendChild(b); }
  }
}
const PRETES = ['Bonjour !', 'Salut, ça va ?', 'On joue ensemble ?', 'J\'ai faim !', 'Youpi !', 'Au secours !', 'Bravo !', 'Merci !', 'Je t\'aime ❤️', 'Haha !', 'Bonne nuit 🌙', 'Il était une fois…', 'Chouf !', 'Yezzi !', 'Marhba bik !', 'Saha !'];
function nouvelleBulle(sorte, texte){
  if(R.compte(scene(), 'bulle') >= R.LIMITES.bulles) return toast('12 bulles au plus dans une scène.');
  const sc = scene(), parleur = sel && R.trouve(sc, sel) && R.trouve(sc, sel).k === 'acteur' ? R.trouve(sc, sel) : [...sc.elems].reverse().find(e => e.k === 'acteur');
  let e; change(() => { e = R.ajoute(sc, 'bulle', { sorte, texte:texte || (sorte === 'recit' ? 'Il était une fois…' : sorte === 'cri' ? 'Oh !' : sorte === 'pensee' ? 'Hmm…' : 'Bonjour !'), qui:sorte === 'recit' ? null : parleur && parleur.id,
    x:sorte === 'recit' ? .5 : parleur ? Math.min(.8, Math.max(.2, parleur.x + (parleur.x > .5 ? -.12 : .12))) : .5, y:sorte === 'recit' ? .1 : .22 }); });
  sel = e && e.id; SON('pop1', .4); redessine(); if(!texte && !petit()) editeBulle(e);
}
function editeBulle(e){
  if(!e) return; const sc = scene(), acteurs = sc.elems.filter(x => x.k === 'acteur'); let t = { ...e };
  const rend = () => modal(`<h3>💬 La bulle</h3><textarea id="bT" maxlength="${R.LIMITES.texte}" dir="auto">${esc(t.texte)}</textarea>
    <div class="lab">Sorte de bulle</div><div class="choix">${[['parole', '💬 Parole'], ['pensee', '💭 Pensée'], ['cri', '❗ Cri'], ['recit', '📜 Récit']].map(([k, n]) => `<button class="puce ${t.sorte === k ? 'on' : ''}" data-s="${k}">${n}</button>`).join('')}</div>
    ${t.sorte === 'recit' ? '' : `<div class="lab">Qui parle ?</div><div class="choix">${acteurs.map(a => `<button class="puce ${t.qui === a.id ? 'on' : ''}" data-q="${a.id}">${esc(nomDe(a.perso))}</button>`).join('')}<button class="puce ${!t.qui ? 'on' : ''}" data-q="">Personne</button></div>`}
    ${t.sorte === 'parole' ? `<div class="lab">Couleur</div><div class="choix">${['#ffffff', '#ffe0ec', '#fff3b0', '#d8f0ff', '#d9f7e3', '#efe0ff'].map(c => `<button class="puce ${t.coul === c ? 'on' : ''}" data-c="${c}" style="background:${c};box-shadow:inset 0 0 0 2px #0002;min-width:48px">${t.coul === c ? '✔' : ''}</button>`).join('')}</div>` : ''}
    <div class="choix" style="margin-top:14px"><button class="btn rose" id="bOk">✔️ C'est bon</button><button class="btn" id="bEcoute">🔊 Écouter</button></div>`, c => {
    const ta = c.querySelector('#bT'); ta.oninput = () => { t.texte = ta.value; };
    c.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { t.sorte = b.dataset.s; if(t.sorte === 'recit') t.qui = null; rend(); });
    c.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { t.qui = b.dataset.q || null; rend(); });
    c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { t.coul = b.dataset.c; rend(); });
    c.querySelector('#bEcoute').onclick = () => { const q = t.qui && R.trouve(sc, t.qui); parle(t.texte, q ? q.perso : null).catch(() => {}); };
    c.querySelector('#bOk').onclick = () => { change(() => R.change(sc, e.id, { texte:t.texte, sorte:t.sorte, qui:t.qui, coul:t.coul })); ferme(); };
    if(!petit()) setTimeout(() => { ta.focus(); ta.select(); }, 60); });
  rend();
}
function outils(){
  const O = $('#outils'), e = sel && R.trouve(scene(), sel); if(!e){ O.classList.remove('on'); O.innerHTML = ''; return; }
  const k = O.dataset.k; const sig = e.id + e.verrou + e.k; if(k === sig && O.classList.contains('on')) return; O.dataset.k = sig;
  const B = [];
  if(e.k === 'bulle') B.push(['✏️', 'texte', 'Changer le texte']);
  if(e.k === 'acteur'){ B.push(['🔁', 'pose', 'Changer de pose']); if(!e.perso.pnj) B.push(['👕', 'tenue', 'Changer de tenue']); }
  B.push(['↔️', 'miroir', 'Retourner'], ['➖', 'moins', 'Plus petit'], ['➕', 'plus', 'Plus grand'], ['⟲', 'gauche', 'Tourner'], ['⟳', 'droite', 'Tourner'], ['⬆️', 'devant', 'Devant'], ['⬇️', 'derriere', 'Derrière'], ['📄', 'copie', 'Copier'], [e.verrou ? '🔒' : '🔓', 'verrou', 'Bloquer'], ['🗑️', 'jette', 'Enlever']);
  O.innerHTML = B.map(([i, a, t]) => `<button data-t="${a}" title="${t}" aria-label="${t}">${i}</button>`).join(''); O.classList.add('on');
  O.querySelectorAll('button').forEach(b => b.onclick = () => outil(b.dataset.t));
}
function outil(a){
  const sc = scene(), e = R.trouve(sc, sel); if(!e) return;
  if(a === 'texte') return editeBulle(e);
  if(a === 'verrou') return change(() => R.change(sc, e.id, { verrou:!e.verrou }));
  if(e.verrou && a !== 'jette'){ toast('🔒 Il est bloqué : appuie sur le cadenas pour le débloquer.'); return; }
  if(a === 'pose'){ const L = posesDe(e.perso); return change(() => R.change(sc, e.id, { perso:Object.assign({}, e.perso, { pose:L[(L.indexOf(e.perso.pose) + 1) % L.length] }) })); }
  if(a === 'tenue'){ const L = Object.keys(TENUES); return change(() => R.change(sc, e.id, { perso:Object.assign({}, e.perso, { tenue:L[(L.indexOf(e.perso.tenue) + 1) % L.length] }) })); }
  if(a === 'miroir') return change(() => R.change(sc, e.id, { f:!e.f }));
  if(a === 'moins' || a === 'plus') return change(() => R.change(sc, e.id, { s:e.s * (a === 'plus' ? 1.15 : 1 / 1.15) }));
  if(a === 'gauche' || a === 'droite') return change(() => R.change(sc, e.id, { a:e.a + (a === 'droite' ? 15 : -15) }));
  if(a === 'devant' || a === 'derriere') return change(() => R.ordre(sc, e.id, a === 'devant' ? 1 : -1));
  if(a === 'copie'){ let c; change(() => { c = R.duplique(sc, e.id); }); if(c) sel = c.id; else toast('Plus de place dans la scène.'); return redessine(); }
  if(a === 'jette'){ change(() => R.retire(sc, e.id)); sel = null; SON('pop1', .3); redessine(); }
}
// les doigts : un doigt déplace (ou la poignée ⤡ agrandit et tourne), deux doigts pincent et tournent
const doigts = new Map(); let geste = null;
const pos = ev => { const r = cv.getBoundingClientRect(); return { x:(ev.clientX - r.left) * cv.width / r.width, y:(ev.clientY - r.top) * cv.height / r.height }; };
function dedans(b, p, marge = 0){ const dx = p.x - b.cx, dy = p.y - b.cy, c = Math.cos(-b.a), s = Math.sin(-b.a), x = dx * c - dy * s, y = dx * s + dy * c; return Math.abs(x) <= b.w / 2 + marge && Math.abs(y) <= b.h / 2 + marge; }
function touche(p){ const L = R.parOrdre(scene()).reverse(); for(const e of L){ const b = boitesStudio[e.id]; if(b && dedans(b, p)) return e; } return null; }
cv.addEventListener('pointerdown', ev => { cv.setPointerCapture(ev.pointerId); const p = pos(ev); doigts.set(ev.pointerId, p); const sc = scene();
  if(doigts.size === 2 && sel){ const e = R.trouve(sc, sel); if(!e || e.verrou) return; const [a, b] = [...doigts.values()]; geste = { k:'pince', d0:Math.hypot(b.x - a.x, b.y - a.y), a0:Math.atan2(b.y - a.y, b.x - a.x), s0:e.s, an0:e.a, memo:false }; return; }
  if(doigts.size > 1) return;
  const e0 = sel && R.trouve(sc, sel), b0 = e0 && boitesStudio[sel];
  if(b0 && !e0.verrou){ const c = Math.cos(b0.a), s = Math.sin(b0.a), hx = b0.cx + (b0.w / 2 + 6) * c - (b0.h / 2 + 6) * s, hy = b0.cy + (b0.w / 2 + 6) * s + (b0.h / 2 + 6) * c;
    if(Math.hypot(p.x - hx, p.y - hy) < 44){ geste = { k:'poignee', cx:b0.cx, cy:b0.cy, d0:Math.hypot(p.x - b0.cx, p.y - b0.cy), a0:Math.atan2(p.y - b0.cy, p.x - b0.cx), s0:e0.s, an0:e0.a, memo:false }; return; } }
  const e = touche(p); if(!e){ sel = null; geste = null; redessine(); return; }
  const deja = sel === e.id; sel = e.id; geste = { k:'bouge', p0:p, x0:e.x, y0:e.y, memo:false, deja, t0:performance.now() }; redessine(); });
cv.addEventListener('pointermove', ev => { if(!doigts.has(ev.pointerId)) return; const p = pos(ev); doigts.set(ev.pointerId, p); if(!geste || !sel) return; const sc = scene(), e = R.trouve(sc, sel); if(!e || e.verrou) return;
  const memo = () => { if(!geste.memo){ R.memorise(hist, sc); geste.memo = true; } };
  if(geste.k === 'bouge' && doigts.size === 1){ const dx = (p.x - geste.p0.x) / cv.width, dy = (p.y - geste.p0.y) / cv.height; if(!geste.memo && Math.hypot(dx * cv.width, dy * cv.height) < 8) return; memo(); R.change(sc, e.id, { x:geste.x0 + dx, y:geste.y0 + dy }); }
  else if(geste.k === 'poignee'){ memo(); R.change(sc, e.id, { s:geste.s0 * Math.hypot(p.x - geste.cx, p.y - geste.cy) / Math.max(10, geste.d0), a:geste.an0 + (Math.atan2(p.y - geste.cy, p.x - geste.cx) - geste.a0) * 180 / Math.PI }); }
  else if(geste.k === 'pince' && doigts.size === 2){ memo(); const [a, b] = [...doigts.values()]; R.change(sc, e.id, { s:geste.s0 * Math.hypot(b.x - a.x, b.y - a.y) / Math.max(10, geste.d0), a:geste.an0 + (Math.atan2(b.y - a.y, b.x - a.x) - geste.a0) * 180 / Math.PI }); }
  redessine(); });
const lache = ev => { doigts.delete(ev.pointerId); if(!geste) return;
  if(geste.memo){ sauve(); majVignette(); }
  else if(geste.k === 'bouge' && geste.deja && performance.now() - geste.t0 < 400){ const e = R.trouve(scene(), sel); if(e && e.k === 'bulle') editeBulle(e); }
  if(!doigts.size) geste = null; };
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
addEventListener('keydown', ev => { if(ecran !== 'studio' || $('#modal').classList.contains('on')) return; if(ev.target.closest && ev.target.closest('input,textarea')) return;
  if((ev.key === 'Delete' || ev.key === 'Backspace') && sel){ outil('jette'); ev.preventDefault(); }
  if((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z'){ (ev.shiftKey ? $('#sRetablit') : $('#sAnnule')).click(); ev.preventDefault(); }
  const e = sel && R.trouve(scene(), sel); if(e && ev.key.startsWith('Arrow')){ const d = ev.shiftKey ? .05 : .01; change(() => R.change(scene(), e.id, { x:e.x + (ev.key === 'ArrowRight' ? d : ev.key === 'ArrowLeft' ? -d : 0), y:e.y + (ev.key === 'ArrowDown' ? d : ev.key === 'ArrowUp' ? -d : 0) })); ev.preventDefault(); } });
$('#sAnnule').onclick = () => { const s = R.annule(hist, scene()); if(!s) return toast('Rien à annuler.'); H.scenes[iScene] = R.saneScene(s); sel = null; sauve(); taille(); redessine(); majVignette(); };
$('#sRetablit').onclick = () => { const s = R.retablit(hist, scene()); if(!s) return toast('Rien à rétablir.'); H.scenes[iScene] = R.saneScene(s); sel = null; sauve(); taille(); redessine(); majVignette(); };
$('#sRetour').onclick = () => { sauve(true); H = null; va('histoires'); recompenseHistoire(); };
$('#sTitre').onclick = () => modal(`<h3>Le titre de l'histoire</h3><input type="text" id="tT" maxlength="60" value="${esc(H.titre)}"><div class="choix" style="margin-top:12px"><button class="btn rose" id="tOk">✔️</button><button class="btn" data-f>Annuler</button></div>`,
  c => { const i = c.querySelector('#tT'); setTimeout(() => i.focus(), 50); c.querySelector('#tOk').onclick = () => { H.titre = i.value.trim().slice(0, 60) || 'Mon histoire'; $('#sTitre').textContent = H.titre; sauve(); ferme(); }; });
$('#sRegarde').onclick = () => regarde(H, iScene);
$('#sPhoto').onclick = () => exporte(scene(), H.titre + ' ' + (iScene + 1));
$('#sBD').onclick = () => planche(H);
// la bande des scènes
function bande(){
  const B = $('#bande'); B.innerHTML = '';
  H.scenes.forEach((s, i) => { const d = document.createElement('button'); d.className = 'vign' + (i === iScene ? ' on' : ''); d.appendChild(vignetteScene(s)); d.insertAdjacentHTML('beforeend', `<span>${i + 1}</span>`);
    d.onclick = () => { if(i === iScene) return menuScene(); iScene = i; sel = null; hist = R.historique(); taille(); bande(); redessine(); }; B.appendChild(d); });
  const plus = document.createElement('button'); plus.className = 'btn petit menthe'; plus.textContent = '➕ Scène'; plus.style.flex = 'none';
  plus.onclick = () => { if(H.scenes.length >= R.LIMITES.scenes) return toast('30 scènes au plus.'); const n = R.nouvelleScene(scene().decor, scene().format); H.scenes.splice(iScene + 1, 0, n); iScene++; sel = null; hist = R.historique(); sauve(); taille(); bande(); redessine(); SON('page1', .5); };
  B.appendChild(plus);
  const m = document.createElement('button'); m.className = 'btn petit'; m.textContent = '⋯ Scène ' + (iScene + 1); m.style.flex = 'none'; m.onclick = menuScene; B.appendChild(m);
  setTimeout(() => { const on = B.querySelector('.vign.on'); on && on.scrollIntoView({ inline:'nearest', block:'nearest' }); }, 30);
}
function majVignette(){ const v = $('#bande .vign.on canvas'); if(!v) return; const ctx2 = v.getContext('2d'), [W, Hh] = R.FORMATS[scene().format]; ctx2.save(); ctx2.setTransform(v.width / W, 0, 0, v.height / Hh, 0, 0); dessine(ctx2, scene(), W, Hh, {}); ctx2.restore(); }
function menuScene(){
  const f = scene().format;
  modal(`<h3>Scène ${iScene + 1} sur ${H.scenes.length}</h3><div class="lab">Forme de l'image</div><div class="choix">${Object.keys(R.FORMATS).map(k => `<button class="puce ${f === k ? 'on' : ''}" data-f2="${k}">${{ '16:9':'🖥️ Large', '1:1':'⬛ Carré', '9:16':'📱 Debout', '4:3':'📺 Télé' }[k]}</button>`).join('')}</div>
    <div class="choix" style="margin-top:14px"><button class="btn" id="mG" ${iScene ? '' : 'disabled'}>⬅️ Avant</button><button class="btn" id="mD" ${iScene < H.scenes.length - 1 ? '' : 'disabled'}>Après ➡️</button><button class="btn" id="mC">📄 Copier</button><button class="btn" id="mX" ${H.scenes.length > 1 ? '' : 'disabled'}>🗑️ Effacer</button><button class="btn rose" data-f>Fermer</button></div>`, c => {
    c.querySelectorAll('[data-f2]').forEach(b => b.onclick = () => { change(() => { scene().format = b.dataset.f2; }); taille(); bande(); redessine(); menuScene(); });
    c.querySelector('#mG').onclick = () => { if(R.deplaceScene(H, iScene, -1)){ iScene--; sauve(); bande(); ferme(); } };
    c.querySelector('#mD').onclick = () => { if(R.deplaceScene(H, iScene, 1)){ iScene++; sauve(); bande(); ferme(); } };
    c.querySelector('#mC').onclick = () => { if(R.dupliqueScene(H, iScene)){ iScene++; hist = R.historique(); sauve(); bande(); redessine(); ferme(); } else toast('30 scènes au plus.'); };
    c.querySelector('#mX').onclick = () => { H.scenes.splice(iScene, 1); iScene = Math.max(0, iScene - 1); sel = null; hist = R.historique(); sauve(); taille(); bande(); redessine(); ferme(); }; });
}
function recompenseHistoire(){ const h = sv.histoires[0]; if(!h) return; for(const k of sv.histoires){ const nb = k.scenes.reduce((a, s) => a + s.elems.filter(e => e.k === 'bulle').length, 0);
  if(k.scenes.length >= 3 && nb >= 3){ const g = R.recompense(sv.E, { runId:'histoire:' + k.id, score:100 }); if(g){ sauve(); gemmes(); setTimeout(() => { toast('📖 Une histoire de 3 scènes ! +' + g + ' 💎'); dit('gemmes', g); }, 400); return; } } } }

/* ---------- ▶️ regarder l'histoire, avec les voix ---------- */
const lcv = $('#lcv'), lctx = lcv.getContext('2d'); let lec = null;
function sansEmoji(t){ return String(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim(); }
let sonV = null;
function parle(texte, perso){
  return new Promise(ok => {
    const t = sansEmoji(texte); if(!t){ setTimeout(ok, 600); return; }
    const attend = () => setTimeout(ok, 900 + t.length * 55);
    if(window.FamilleVoix && !FamilleVoix.on()){ attend(); return; }
    const ar = ARABE.test(t), v = voixDe(perso), url = '/api/voix.php?l=' + (ar ? 'ar' : 'fr') + '&t=' + encodeURIComponent(t.slice(0, 380)) + (!ar && v ? '&v=' + v : '');
    try{ if(sonV) sonV.pause(); const a = sonV = new Audio(url); let fini = false; const fin = () => { if(!fini){ fini = true; ok(); } };
      a.onended = () => setTimeout(fin, 350); a.onerror = () => { if(!fini){ fini = true; attend(); } }; a.play().catch(() => { if(!fini){ fini = true; attend(); } });
      setTimeout(fin, 4000 + t.length * 120); }catch(e){ attend(); }
  });
}
function regarde(h, depart = 0){
  lec = { h, i:depart, cache:new Set(), parle:null, t0:performance.now(), stop:false, saute:null }; va('lecture');
  const boucle = () => { if(!lec || lec.stop) return; const sc = h.scenes[lec.i]; if(!sc) return; const [W, Hh] = R.FORMATS[sc.format]; if(lcv.width !== W || lcv.height !== Hh){ lcv.width = W; lcv.height = Hh; }
    const r = Math.min(innerWidth / W, innerHeight / Hh); lcv.style.width = W * r + 'px'; lcv.style.height = Hh * r + 'px'; lcv.style.marginTop = (innerHeight - Hh * r) / 2 + 'px';
    dessine(lctx, sc, W, Hh, { t:performance.now() - lec.t0, cache:lec.cache, parle:lec.parle, export:true }); requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle); joueScene();
}
async function joueScene(){
  const l = lec; if(!l || l.stop) return; const sc = l.h.scenes[l.i]; if(!sc){ finLecture(); return; }
  SON('page1', .35); const L = R.lecture(sc); l.cache = new Set(L.map(b => b.id)); l.parle = null;
  await new Promise(r => { l.saute = r; setTimeout(r, 900); });
  for(const b of L){ if(l.stop || l !== lec) return; l.cache.delete(b.id); const e = R.trouve(sc, b.id); l.parle = e && e.qui; let fini = false;
    await Promise.race([parle(b.texte, b.qui), new Promise(r => { l.saute = () => { fini = true; r(); }; })]); if(fini && sonV) sonV.pause(); l.parle = null; }
  if(l.stop || l !== lec) return; await new Promise(r => { l.saute = r; setTimeout(r, 1300); });
  if(l.stop || l !== lec) return; l.i++; if(l.i >= l.h.scenes.length){ finLecture(); return; } joueScene();
}
function finLecture(){ const l = lec; if(!l) return; dit('fini'); SON('clap1', .5); modal(`<h3>🎬 Fin !</h3><p style="font-size:19px">« ${esc(l.h.titre)} » · ${l.h.scenes.length} scène${l.h.scenes.length > 1 ? 's' : ''}</p><div class="choix"><button class="btn rose" id="fR">🔁 Encore</button><button class="btn or" id="fB">🖼️ Planche de BD</button><button class="btn" id="fF">⬅️ Retour</button></div>`, c => {
  c.querySelector('#fR').onclick = () => { ferme(); stopLecture(); regarde(l.h, 0); }; c.querySelector('#fB').onclick = () => { ferme(); stopLecture(); planche(l.h); }; c.querySelector('#fF').onclick = () => { ferme(); stopLecture(); }; }); }
function stopLecture(){ if(!lec) return; const h = lec.h; lec.stop = true; lec = null; if(sonV) sonV.pause(); try{ speechSynthesis.cancel(); }catch(e){} if(H === h){ va('studio'); taille(); redessine(); } else va(sv.histoires.includes(h) ? 'histoires' : 'accueil'); }
$('#lFerme').onclick = stopLecture;
$('#lSuite').onclick = () => { if(lec && lec.saute) lec.saute(); };
lcv.addEventListener('click', () => { if(lec && lec.saute) lec.saute(); });

/* ---------- 📷 l'image, 🖼️ la planche de BD ---------- */
async function partage(c, nom){
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); if(!blob) return toast('Oups, l\'image n\'a pas pu être faite.');
  const fichier = (nom || 'hkeyti').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-').slice(0, 50) + '.png';
  try{ const f = new File([blob], fichier, { type:'image/png' }); if(navigator.canShare && navigator.canShare({ files:[f] })){ await navigator.share({ files:[f], title:'Hkeyti' }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = fichier; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('📷 Image enregistrée !');
}
async function attendImages(){ await new Promise(r => setTimeout(r, 120)); for(let k = 0; k < 20 && Object.values(IMGS).some(i => !i.complete); k++) await new Promise(r => setTimeout(r, 150)); try{ await document.fonts.ready; }catch(e){} }
async function exporte(sc, nom){ await attendImages(); const [W, Hh] = R.FORMATS[sc.format], c = document.createElement('canvas'); c.width = W; c.height = Hh; dessine(c.getContext('2d'), sc, W, Hh, { export:true }); SON('clap1', .5); partage(c, nom); }
async function planche(h){
  await attendImages(); const n = Math.min(12, h.scenes.length), col = n <= 2 ? n : n <= 6 ? 2 : 3, rang = Math.ceil(n / col), cw = 800, ch = 450, m = 26, haut = 120;
  const c = document.createElement('canvas'); c.width = col * cw + (col + 1) * m; c.height = haut + rang * ch + (rang + 1) * m + 30; const x = c.getContext('2d');
  x.fillStyle = '#fff8ec'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#2a1a3d'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 58px 'Baloo 2', system-ui`; x.fillText(h.titre, c.width / 2, haut / 2 + 10);
  for(let k = 0; k < n; k++){ const sc = h.scenes[k], [W, Hh] = R.FORMATS[sc.format], px = m + (k % col) * (cw + m), py = haut + m + Math.floor(k / col) * (ch + m), r = Math.min(cw / W, ch / Hh);
    const t = document.createElement('canvas'); t.width = W; t.height = Hh; dessine(t.getContext('2d'), sc, W, Hh, {}); x.fillStyle = '#2a1a3d'; x.fillRect(px - 5, py - 5, cw + 10, ch + 10); x.fillStyle = '#000'; x.fillRect(px, py, cw, ch);
    x.drawImage(t, px + (cw - W * r) / 2, py + (ch - Hh * r) / 2, W * r, Hh * r); x.fillStyle = '#ffc94a'; x.beginPath(); x.arc(px + 26, py + 26, 20, 0, Math.PI * 2); x.fill(); x.fillStyle = '#2a1a3d'; x.font = '800 24px system-ui'; x.fillText(String(k + 1), px + 26, py + 27); }
  x.font = `800 24px 'Baloo 2', system-ui`; x.textAlign = 'right'; x.fillStyle = '#7a6a8e'; x.fillText('Hkeyti · حكايتي · ' + (joueur || ''), c.width - m, c.height - 22);
  SON('clap1', .5); partage(c, h.titre + ' BD');
}

/* ---------- 🎲 les petits jeux (les gemmes) ---------- */
function listeJeux(){
  const C = $('#jeuxC'); C.innerHTML = `<div class="carte" style="font-size:18px">Chaque petit jeu rapporte des gemmes 💎 (jusqu'à 50) pour la boutique${sv.reglages.coffre ? ' et le coffre surprise' : ''}.</div><div class="menu" style="grid-template-columns:repeat(auto-fit, minmax(240px, 1fr))">
    <button class="tuile" data-j="memoire"><i>🃏</i><b>La mémoire</b><span>Retrouve les paires de personnages</span></button>
    <button class="tuile" data-j="attrape"><i>🌼</i><b>Les jasmins</b><span>Attrape les fleurs avec le couffin (45 s)</span></button>
    <button class="tuile" data-j="habille"><i>👗</i><b>Habille le modèle</b><span>Mets la même tenue que le modèle</span></button></div>`;
  C.querySelectorAll('[data-j]').forEach(b => b.onclick = () => ({ memoire, attrape, habille })[b.dataset.j]());
}
let jeuStop = null;
function ouvreJeu(titre){ if(jeuStop) jeuStop(); jeuStop = null; va('jeu'); $('#jTitre').textContent = titre; $('#jInfo').textContent = ''; const C = $('#jeuC'); C.innerHTML = ''; return C; }
$('#jRetour').onclick = () => { if(jeuStop) jeuStop(); jeuStop = null; va('jeux'); };
function finJeu(score, texte){
  const g = R.recompense(sv.E, { runId:R.nouvelId('r'), score, completed:true }); sauve(); gemmes(); if(g){ SON('coffre1', .6); dit('gemmes', g); }
  if(window.Famille && Famille.score && score > 0) Famille.score('hkeyti', 'jeux', score, joueur).catch(() => {});
  modal(`<h3>${texte}</h3><p style="font-size:22px;text-align:center">Score : <b>${score}</b><br>${g ? `<span style="font-size:30px">+${g} 💎</span>` : 'Encore un petit effort pour gagner des gemmes !'}</p><div class="choix" style="justify-content:center"><button class="btn rose" id="jEnc">🔁 Rejouer</button><button class="btn" id="jFin">⬅️ Les petits jeux</button></div>`,
    c => { c.querySelector('#jEnc').onclick = () => { ferme(); ({ 'La mémoire':memoire, 'Les jasmins':attrape, 'Habille le modèle':habille })[$('#jTitre').textContent](); }; c.querySelector('#jFin').onclick = () => { ferme(); va('jeux'); }; });
}
function figure(p){ const F = forme(p); return F; }
function memoire(){
  const C = ouvreJeu('La mémoire'); dit('memoire'); const nb = petit() ? 4 : 8;
  const gens = [...FAM.map(f => R.sanePerso({ base:f[0], pose:'salut' })), ...PNJ.filter(p => ['chkobba', 'quartier', 'moniteurs'].includes(p[3])).map(p => R.sanePerso({ base:p[0], pnj:true, pose:'salut' }))].sort(() => Math.random() - .5).slice(0, nb);
  const cartes = [...gens, ...gens].map((p, i) => ({ p, k:gens.indexOf(p), i })).sort(() => Math.random() - .5);
  const g = document.createElement('div'); g.className = 'memo'; const col = petit() ? 4 : innerWidth > innerHeight ? 8 : 4; g.style.gridTemplateColumns = `repeat(${col}, minmax(0, ${innerWidth > innerHeight ? 120 : 150}px))`; g.style.justifyContent = 'center'; C.appendChild(g);
  let ouvertes = [], essais = 0, trouve = 0, t0 = performance.now(), bloque = false;
  for(const c of cartes){ const d = document.createElement('button'); d.className = 'carteM'; d.innerHTML = '<div class="dos">ح</div><div class="face"></div>'; const v = vignettePerso(c.p, 110, 140); v.style.width = '100%'; v.style.height = '100%'; v.style.objectFit = 'contain'; d.querySelector('.face').appendChild(v); c.d = d;
    d.onclick = () => { if(bloque || d.classList.contains('vue')) return; d.classList.add('vue'); SON('pop1', .3); ouvertes.push(c);
      if(ouvertes.length === 2){ essais++; const [a, b] = ouvertes; ouvertes = []; $('#jInfo').textContent = '🃏 ' + essais + ' essais';
        if(a.k === b.k){ a.d.classList.add('ok'); b.d.classList.add('ok'); trouve++; SON('clap1', .35); if(trouve === nb) setTimeout(() => finJeu(R.scoreMemoire(essais * (8 / nb), Math.round((performance.now() - t0) / 1000 * (8 / nb))), '🃏 Toutes les paires !'), 600); }
        else { bloque = true; setTimeout(() => { a.d.classList.remove('vue'); b.d.classList.remove('vue'); bloque = false; }, 900); } } };
    g.appendChild(d); }
}
function attrape(){
  const C = ouvreJeu('Les jasmins'); dit('attrape'); const c = document.createElement('canvas'); c.id = 'jeuCv'; C.appendChild(c); const x = c.getContext('2d');
  let W = 0, Hh = 0; const dim = () => { const r = C.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; Hh = r.height; c.width = W * d; c.height = Hh * d; x.setTransform(d, 0, 0, d, 0, 0); }; dim();
  const lent = petit() ? .65 : 1; let panier = W / 2, objets = [], etoiles = 0, piques = 0, fin = performance.now() + 45000, der = performance.now(), prochain = 0, vivant = true, cueil = img('maison/c_panier.webp');
  const bouge = ev => { const r = c.getBoundingClientRect(); panier = Math.max(40, Math.min(W - 40, ev.clientX - r.left)); };
  c.addEventListener('pointerdown', bouge); c.addEventListener('pointermove', bouge);
  const clav = ev => { if(ev.key === 'ArrowLeft') panier = Math.max(40, panier - 40); if(ev.key === 'ArrowRight') panier = Math.min(W - 40, panier + 40); }; addEventListener('keydown', clav);
  jeuStop = () => { vivant = false; removeEventListener('keydown', clav); };
  const tour = t => { if(!vivant) return; const dt = Math.min(50, t - der) / 1000; der = t; if(W !== C.getBoundingClientRect().width) dim();
    if(t > prochain){ const r = Math.random(); objets.push({ x:30 + Math.random() * (W - 60), y:-30, v:(140 + Math.random() * 120) * lent * (1 + (45000 - (fin - t)) / 60000), e:r < .72 ? '🌼' : r < .8 ? '💎' : '🐝', a:Math.random() * 6 }); prochain = t + (petit() ? 700 : 480) * (.7 + Math.random() * .6); }
    x.clearRect(0, 0, W, Hh); const py = Hh - 70, pw = Math.min(150, W * .22);
    for(const o of objets){ o.y += o.v * dt; o.a += dt * 2; if(o.e === '🐝') o.x += Math.sin(o.a * 2) * 60 * dt;
      if(!o.pris && o.y > py - 20 && o.y < py + 30 && Math.abs(o.x - panier) < pw / 2){ o.pris = true; if(o.e === '🐝'){ piques++; SON('pouet1', .4); toastJeu('🐝 Aïe !'); } else { etoiles += o.e === '💎' ? 3 : 1; SON('pop1', .25); } } }
    objets = objets.filter(o => !o.pris && o.y < Hh + 40);
    x.font = '42px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; for(const o of objets) x.fillText(o.e, o.x, o.y);
    if(pret(cueil)){ const h2 = pw * cueil.naturalHeight / cueil.naturalWidth; x.drawImage(cueil, panier - pw / 2, py - h2 * .3, pw, h2); } else { x.fillStyle = '#b07a3c'; x.fillRect(panier - pw / 2, py, pw, 40); }
    const reste = Math.max(0, Math.ceil((fin - t) / 1000)); $('#jInfo').textContent = `🌼 ${etoiles} · 🐝 ${piques} · ⏱️ ${reste}`;
    if(t >= fin){ vivant = false; removeEventListener('keydown', clav); finJeu(R.scoreAttrape(etoiles, piques), '🌼 ' + etoiles + ' fleurs de jasmin !'); return; }
    requestAnimationFrame(tour); };
  requestAnimationFrame(tour);
}
function toastJeu(t){ toast(t, 900); }
function habille(){
  const C = ouvreJeu('Habille le modèle'); dit('habille'); let tour = 0, bons = 0, essais = 0; const N = 5, nbChoix = petit() ? 3 : 4;
  const base = FAMI[(joueur || '').toLowerCase()] ? joueur.toLowerCase() : 'salma';
  const suivant = () => {
    if(tour >= N){ finJeu(R.scoreHabille(bons, essais), '👗 ' + bons + ' sur ' + N + ' du premier coup !'); return; }
    const L = Object.keys(TENUES).filter(k => k !== 'ville'), but = L[Math.floor(Math.random() * L.length)], qui = FAM[Math.floor(Math.random() * FAM.length)][0];
    const choix = [but, ...L.filter(k => k !== but).sort(() => Math.random() - .5).slice(0, nbChoix - 1)].sort(() => Math.random() - .5); let premier = true;
    C.innerHTML = `<div class="boite defile" style="height:100%"><div class="carte" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:end;text-align:center">
      <div><b style="font-size:20px">Le modèle</b><div id="mod"></div></div><div><b style="font-size:20px">Toi</b><div id="toi"></div></div></div>
      <div class="carte"><b>Tour ${tour + 1} / ${N} · quelle tenue ?</b><div class="choix" id="ch" style="margin-top:10px"></div></div></div>`;
    C.querySelector('#mod').appendChild(vignettePerso(R.sanePerso({ base:qui, tenue:but, pose:'salut' }), 200, 260));
    const toi = C.querySelector('#toi'); const montre = t => { toi.innerHTML = ''; toi.appendChild(vignettePerso(R.sanePerso({ base, tenue:t, pose:'debout' }), 200, 260)); }; montre('ville');
    const ch = C.querySelector('#ch'); for(const k of choix){ const b = document.createElement('button'); b.className = 'btn'; b.textContent = TENUES[k]; b.onclick = () => { essais++; montre(k);
      if(k === but){ if(premier) bons++; SON('clap1', .4); b.classList.add('menthe'); ch.querySelectorAll('button').forEach(x => x.disabled = true); tour++; setTimeout(suivant, 1100); }
      else { premier = false; SON('pouet1', .3); b.disabled = true; toast('Regarde bien le modèle… 👀', 1400); } }; ch.appendChild(b); }
  };
  suivant();
}

/* ---------- le départ ---------- */
window.__hkeyti = { R, get sv(){ return sv; }, get H(){ return H; }, get sel(){ return sel; }, ouvre, va, regarde, exporte, planche, setJoueur, dessine, forme, scene:() => H && scene() };
(async () => { const n = window.Famille ? Famille.player() : null; if(n) await setJoueur(n); else await choisir(); })();
