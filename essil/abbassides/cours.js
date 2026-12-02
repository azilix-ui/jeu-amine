/* Le monde de l'islam et l'empire abbasside (Essil, 5e) : carte mentale, cours en 6 parties, carte, frise, plan de la mosquée, grand quiz.
   Données : donnees.js (window.ABB) et carte.js (window.CARTE_ABB). Suivi : clé essil-abb (Famille.track) ; tickets = étoiles. */
(() => {
const A = window.ABB, C = window.CARTE_ABB, $ = id => document.getElementById(id), KEY = 'essil-abb';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]));
const melange = t => { t = t.slice(); for(let i = t.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const pause = ms => new Promise(r => setTimeout(r, ms));
const IMG = n => 'abbassides/img/' + n + '.webp';

/* ---------- sauvegarde ---------- */
let D = { t:0, p:{}, act:{}, quiz:{ best:0, e:0 }, tickets:0 };
try{ D = Object.assign(D, JSON.parse(localStorage.getItem(KEY) || 'null') || {}); }catch(e){}
function etoiles(){ return Object.values(D.p).reduce((a, x) => a + (x.e || 0), 0) + Object.values(D.act).reduce((a, x) => a + (x || 0), 0) + (D.quiz.e || 0); }
function sauve(){ D.t = Date.now(); D.tickets = etoiles(); try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} majTotal(); }
function note(champ, cle, e){ const o = champ === 'p' ? (D.p[cle] = D.p[cle] || {}) : null;
  if(o){ if(e > (o.e || 0)) o.e = e; } else if(e > (D.act[cle] || 0)) D.act[cle] = e; sauve(); }
function majTotal(){ $('total').textContent = '⭐ ' + etoiles() + ' / 36'; }
if(window.Famille){ Famille.track(KEY, 'Essil', [KEY]);
  Famille.load(KEY, 'Essil').then(r => { const d = r && r[KEY]; if(d && (d.t || 0) > (D.t || 0)){ D = Object.assign(D, d); try{ localStorage.setItem(KEY, JSON.stringify(D)); }catch(e){} majTotal(); rendCours(); } }).catch(() => {}); }

/* ---------- la voix (Céline, par explorateur.js) ---------- */
let tok = 0;
const pourVoix = h => String(h).replace(/<[^>]+>/g, '').replace(/ ?ﷺ/g, ', paix et salut sur lui,').replace(/\bVIIe\b/g, 'septième').replace(/\bVIIIe\b/g, 'huitième').replace(/\bIXe\b/g, 'neuvième').replace(/\bXIIIe\b/g, 'treizième')
  .replace(/\bIer\b/g, 'premier').replace(/(\d{3,4}) ?- ?(\d{3,4})/g, '$1 à $2').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
function dis(h){ const t = pourVoix(h), moi = ++tok; return new Promise(res => { if(!t || !('speechSynthesis' in window)){ res(); return; }
  try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = 1; let f = false; const fin = () => { if(!f){ f = true; res(moi === tok); } };
    u.onend = fin; u.onerror = fin; setTimeout(fin, 3000 + t.length * 90); speechSynthesis.speak(u); }catch(e){ res(); } }); }
const tais = () => { tok++; try{ speechSynthesis.cancel(); }catch(e){} };
function toast(t){ const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }

/* ---------- les onglets ---------- */
function onglet(o){ tais(); document.querySelectorAll('#onglets button').forEach(b => b.classList.toggle('on', b.dataset.o === o));
  ['mm', 'cours', 'carte', 'frise', 'mosquee', 'quiz'].forEach(x => $('s-' + x).hidden = x !== o);
  const n = $('onglets'); if(n.getBoundingClientRect().top < 1) window.scrollTo({ top:n.offsetTop, behavior:'smooth' }); }
document.querySelectorAll('#onglets button').forEach(b => b.onclick = () => { onglet(b.dataset.o); if(b.dataset.o === 'cours') rendCours(); });

/* ================= la carte mentale ================= */
function lignes(t, n){ const m = t.split(' '), l = []; let c = ''; for(const w of m){ if((c + ' ' + w).trim().length > n && c){ l.push(c); c = w; } else c = (c + ' ' + w).trim(); } if(c) l.push(c); return l; }
function rendMM(){
  const W = 1200, H = 930, cx = 600, cy = 465, P = A.parties; let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Carte mentale du chapitre">
    <defs><radialGradient id="gc"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#e3b33c"/></radialGradient></defs>`;
  const pos = P.map((p, i) => { const g = i < 3, k = i % 3; return { x:g ? 395 : 805, y:160 + k * 305, g }; });
  P.forEach((p, i) => { const b = pos[i]; s += `<path d="M${cx},${cy} C${(cx + b.x) / 2},${cy} ${(cx + b.x) / 2},${b.y} ${b.x},${b.y}" stroke="${p.coul}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".85"/>`; });
  s += `<g><circle cx="${cx}" cy="${cy}" r="118" fill="url(#gc)" stroke="#8a6a00" stroke-width="5"/>
    <text x="${cx}" y="${cy - 40}" text-anchor="middle" font-family="Amiri, serif" font-size="26" fill="#5a3b00">${A.centre.ar}</text>
    <text x="${cx}" y="${cy + 2}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="26" fill="#2a2233">Le monde</text>
    <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="26" fill="#2a2233">de l’islam</text>
    <text x="${cx}" y="${cy + 60}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="18" fill="#5a3b00">VIIe – XIIIe s.</text></g>`;
  P.forEach((p, i) => { const b = pos[i], n = p.feuilles.length, pas = Math.min(56, 296 / n), y0 = b.y - (n - 1) * pas / 2, lx = b.g ? 20 : 930, lw = 250;
    p.feuilles.forEach((f, j) => { const y = y0 + j * pas, L = lignes(f, 27), h = L.length > 1 ? 44 : 34, ax = b.g ? lx + lw : lx;
      s += `<path d="M${b.x + (b.g ? -70 : 70)},${b.y} C${(ax + b.x) / 2},${b.y} ${(ax + b.x) / 2},${y} ${ax},${y}" stroke="${p.coul}" stroke-width="3" fill="none" opacity=".6"/>
        <g class="fe" data-p="${i}"><rect x="${lx}" y="${y - h / 2}" width="${lw}" height="${h}" rx="12" fill="#fff" stroke="${p.coul}" stroke-width="2.5"/>
        ${L.map((l, k) => `<text x="${lx + lw / 2}" y="${y + (L.length > 1 ? (k ? 15 : -3) : 6)}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="700" font-size="${L.length > 1 ? 14.5 : 16}" fill="#2a2233">${esc(l)}</text>`).join('')}
        <text class="q" x="${lx + lw / 2}" y="${y + 7}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="20" fill="${p.coul}">?</text></g>`; });
    s += `<g class="br" data-p="${i}" tabindex="0" role="button" aria-label="${esc(p.titre)}"><circle cx="${b.x}" cy="${b.y}" r="72" fill="${p.coul}"/>
      <text x="${b.x}" y="${b.y - 14}" text-anchor="middle" font-size="34">${p.ico}</text>
      ${lignes(p.court, 13).map((l, k) => `<text x="${b.x}" y="${b.y + 20 + k * 20}" text-anchor="middle" font-family="'Baloo 2', sans-serif" font-weight="800" font-size="18" fill="#fff">${esc(l)}</text>`).join('')}</g>`; });
  $('mm').innerHTML = s + '</svg>';
  $('mm').querySelectorAll('.br').forEach(g => { g.onclick = () => montreBranche(+g.dataset.p); g.onkeydown = e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); montreBranche(+g.dataset.p); } }; });
  $('mm').querySelectorAll('.fe').forEach(g => g.onclick = () => { g.classList.add('vu'); dis(g.querySelectorAll('text:not(.q)').length ? [...g.querySelectorAll('text:not(.q)')].map(t => t.textContent).join(' ') : ''); });
}
function montreBranche(i){ const p = A.parties[i], d = $('mmDetail');
  $('mm').querySelectorAll('.br').forEach(g => g.classList.toggle('on', +g.dataset.p === i));
  d.hidden = false; d.innerHTML = `<img src="${IMG(p.cartes[0].img === 'carte' ? 'kairouan' : p.cartes[0].img)}" alt=""><div><h2 style="color:${p.coul};font-size:28px">${p.ico} ${esc(p.titre)}</h2><p class="pb" style="margin-top:8px">${esc(p.pb)}</p>
    <ul>${p.feuilles.map(f => '<li>' + esc(f) + '</li>').join('')}</ul><div class="rang"><button class="btn" id="mmGo">📖 Ouvrir la partie ${p.id}</button><button class="btn clair" id="mmDis">🔊 Écouter</button></div></div>`;
  $('mmGo').onclick = () => { onglet('cours'); ouvrePartie(i); };
  $('mmDis').onclick = () => dis(p.titre + '. ' + p.feuilles.join('. '));
  d.scrollIntoView({ behavior:'smooth', block:'nearest' });
}
$('mmRev').onclick = () => { const r = $('mm').classList.toggle('revise'); $('mm').querySelectorAll('.fe').forEach(g => g.classList.remove('vu')); $('mmRev').textContent = r ? '👁️ Tout montrer' : '🙈 Mode révision'; };
$('mmLit').onclick = async () => { const moi = tok + 1; for(let i = 0; i < A.parties.length; i++){ montreBranche(i); if(!(await dis(A.parties[i].titre + '. ' + A.parties[i].feuilles.join('. ')))) return; if(tok !== moi) return; await pause(300); } };

/* ================= le cours ================= */
let enCours = null;
function rendCours(){ if(enCours !== null) return; const box = $('cours');
  box.innerHTML = `<div class="boite"><h2>📖 Le cours en 6 parties</h2><p class="sous">Chaque partie : de belles images, le cours lu à voix haute, les mots à retenir, une activité, puis un petit quiz (3 étoiles sans erreur).</p>
    <div class="parties">${A.parties.map((p, i) => { const e = (D.p[p.id] || {}).e || 0; return `<button class="partie" data-i="${i}"><img src="${IMG(p.cartes[0].img === 'carte' ? 'kairouan' : p.cartes[0].img)}" alt="" loading="lazy"><span class="t"><b style="color:${p.coul}">Partie ${p.id}</b>${p.ico} ${esc(p.titre)}</span><span class="e">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span></button>`; }).join('')}</div></div>`;
  box.querySelectorAll('.partie').forEach(b => b.onclick = () => ouvrePartie(+b.dataset.i));
}
function carteSVG(petite){ let s = `<svg viewBox="0 0 ${C.W} ${C.H}" ${petite ? 'preserveAspectRatio="xMidYMid slice"' : ''}><rect width="${C.W}" height="${C.H}" fill="#bfe0ee"/><defs><clipPath id="terre${petite ? 'p' : ''}"><path d="${C.terre}"/></clipPath></defs>
  <path d="${C.terre}" fill="#efe3c4" stroke="#8a7650" stroke-width=".8"/><path d="${C.zone}" fill="#3aa35a" opacity=".5" clip-path="url(#terre${petite ? 'p' : ''})"/>`;
  for(const [k, [x, y]] of Object.entries(C.regions)) s += `<text x="${x}" y="${y}" font-family="Nunito, sans-serif" font-weight="800" font-size="15" fill="#a11" text-anchor="middle">${k}</text>`;
  for(const [k, [x, y]] of Object.entries(C.mers)) s += `<text x="${x}" y="${y}" font-family="Nunito, sans-serif" font-style="italic" font-size="13" fill="#246" text-anchor="middle">${k}</text>`;
  if(petite) for(const [k, [x, y]] of Object.entries(C.villes)) s += `<circle cx="${x}" cy="${y}" r="5" fill="#d7263d" stroke="#fff" stroke-width="2"/><text x="${x + 8}" y="${y + 5}" font-family="Nunito, sans-serif" font-weight="700" font-size="14">${k}</text>`;
  return s + '</svg>'; }
function ouvrePartie(i){ tais(); enCours = i; const p = A.parties[i], box = $('cours'); let k = 0;
  box.innerHTML = `<div class="boite"><div class="fil"><button class="btn clair" id="pRet">← Les parties</button><h2 style="color:${p.coul}">${p.ico} Partie ${p.id} · ${esc(p.titre)}</h2></div>
    <p class="pb">❓ ${esc(p.pb)}</p><div class="diapo"><div class="ph" id="pPh"></div><div class="tx"><h3 id="pT"></h3><div id="pTx"></div>
    <div class="points" id="pPts"></div><div class="rang" style="justify-content:space-between"><button class="btn clair" id="pAv">← Avant</button><button class="btn clair" id="pLis">🔊 Lis-moi</button><button class="btn" id="pAp">Suite →</button></div></div></div></div>
    <div class="boite"><h3 style="font-size:24px;color:var(--lapis)">🔑 Les mots à retenir</h3><p class="sous">Touche un mot pour voir sa définition.</p><div class="mots">${p.mots.map(([m, d]) => `<button class="mot" data-m="${esc(m)}" data-d="${esc(d)}">${esc(m)}</button>`).join('')}</div></div>
    ${p.table ? `<div class="boite"><h3 style="font-size:24px;color:var(--lapis)">🏛️ ${esc(p.table.titre)}</h3><table class="tab"><tr><th>Capitale</th><th>Califat</th><th>Dates</th></tr>${p.table.lignes.map(l => '<tr>' + l.map(x => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('')}</table></div>` : ''}
    ${p.id === 4 ? `<div class="boite"><h3 style="font-size:24px;color:var(--lapis)">👑 Le tableau du calife</h3><div id="pAct"></div></div>` : ''}
    ${p.tri ? `<div class="boite"><h3 style="font-size:24px;color:var(--lapis)">🏙️ Les lieux de la ville</h3><div id="pAct"></div></div>` : ''}
    ${p.plan ? `<div class="boite"><h3 style="font-size:24px;color:var(--lapis)">🕌 Le plan de la mosquée</h3><p>Va dans l’onglet <b>🕌 La mosquée</b> pour placer chaque partie sur le plan.</p><button class="btn clair" id="pPlan">🕌 Ouvrir le plan</button></div>` : ''}
    <div class="boite quiz" id="pQuiz"><h3 style="font-size:24px;color:var(--lapis)">✅ Le quiz de la partie ${p.id}</h3><p class="sous">${p.quiz.length} questions. Lis bien : les réponses s’allument après un petit temps de lecture.</p><button class="btn or" id="pQGo">▶ Commencer le quiz</button></div>`;
  const montre = () => { const c = p.cartes[k];
    $('pPh').innerHTML = c.img === 'carte' ? carteSVG(true) : `<img src="${IMG(c.img)}" alt=""><span class="legende">Image imaginée par ordinateur</span>`;
    $('pT').textContent = c.t; $('pTx').innerHTML = '<p>' + c.txt + '</p>' + (c.savais ? `<div class="savais">${c.savais}</div>` : '');
    $('pPts').innerHTML = p.cartes.map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join('');
    $('pAv').disabled = k === 0; $('pAp').textContent = k === p.cartes.length - 1 ? 'Les mots à retenir ↓' : 'Suite →'; };
  montre();
  $('pAv').onclick = () => { tais(); if(k > 0){ k--; montre(); } };
  $('pAp').onclick = () => { tais(); if(k < p.cartes.length - 1){ k++; montre(); dis(p.cartes[k].t + '. ' + p.cartes[k].txt); } else box.querySelector('.mots').scrollIntoView({ behavior:'smooth', block:'center' }); };
  $('pLis').onclick = () => { const c = p.cartes[k]; dis(c.t + '. ' + c.txt + (c.savais ? ' Le savais-tu ? ' + c.savais : '')); };
  $('pRet').onclick = () => { tais(); enCours = null; rendCours(); window.scrollTo({ top:$('onglets').offsetTop, behavior:'smooth' }); };
  box.querySelectorAll('.mot').forEach(b => b.onclick = () => { const t = b.classList.toggle('tourne'); b.textContent = t ? b.dataset.d : b.dataset.m; if(t) dis(b.dataset.m + ' : ' + b.dataset.d); });
  if(p.id === 4) tri($('pAct'), A.calife, 'calife', 'Le tableau du calife (page 39 de ton livre).');
  if(p.tri) tri($('pAct'), p.tri, 'ville', p.tri.consigne);
  if($('pPlan')) $('pPlan').onclick = () => onglet('mosquee');
  $('pQGo').onclick = async () => { const r = await quiz($('pQuiz'), p.quiz.map(q => q)); const n = p.quiz.length, e = r.premiers === n ? 3 : r.premiers >= n - 2 ? 2 : 1; note('p', p.id, e); finQuiz($('pQuiz'), r, n, e, () => ouvrePartie(i), i < A.parties.length - 1 ? () => { ouvrePartie(i + 1); window.scrollTo({ top:$('onglets').offsetTop }); } : null); };
  window.scrollTo({ top:$('onglets').offsetTop, behavior:'smooth' });
  dis(p.titre + '. ' + p.cartes[0].t + '. ' + p.cartes[0].txt);
}
function finQuiz(box, r, n, e, refaire, suivant){
  box.innerHTML = `<div class="fin"><div class="et">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</div><p style="font-size:22px;font-weight:800">${r.premiers} / ${n} du premier coup</p>
    <p>${e === 3 ? 'Parfait ! Tu connais cette partie par cœur.' : e === 2 ? 'Très bien ! Encore un essai pour les 3 étoiles ?' : 'Relis la partie et les mots à retenir, puis réessaie : tu vas y arriver.'}</p>
    <div class="rang" style="justify-content:center"><button class="btn clair" data-a="r">↻ Recommencer</button>${suivant ? '<button class="btn" data-a="s">Partie suivante →</button>' : ''}</div></div>`;
  dis(e === 3 ? 'Parfait, trois étoiles !' : e === 2 ? 'Très bien, deux étoiles !' : 'Une étoile. Relis bien, et réessaie !');
  box.querySelector('[data-a="r"]').onclick = refaire; if(suivant) box.querySelector('[data-a="s"]').onclick = suivant;
}

/* ================= le quiz contrôlé =================
   Les réponses s'allument après 1,2 s ; 1re erreur : réponse barrée + indice ; 2e erreur : la bonne réponse expliquée, la question revient à la fin ;
   deux erreurs en moins d'une seconde : « Doucement » et 4 s de pause. La bonne réponse est toujours c[0] dans les données. */
function quiz(box, qs){ return new Promise(res => {
  const file = qs.map(q => ({ q, revient:false })), total = qs.length, deja = new Set(); let fait = 0, premiers = 0;
  const suivante = () => { tais(); if(!file.length){ res({ premiers }); return; } const it = file.shift(), q = it.q, ch = melange(q.c); let err = 0, tFaux = 0;
    box.innerHTML = `<div class="barreq"><i style="width:${Math.round(fait / total * 100)}%"></i></div><div class="num">Question ${Math.min(fait + 1, total)} / ${total}${it.revient ? ' · elle revient !' : ''}</div><div class="q">${esc(q.q)}</div>
      <div class="choix attente">${ch.map(c => `<button disabled>${esc(c)}</button>`).join('')}</div><div class="message" aria-live="polite"></div><div class="rang" id="qNx"></div>`;
    const bs = box.querySelectorAll('.choix button'), msg = box.querySelector('.message');
    box.scrollIntoView({ behavior:'smooth', block:'nearest' }); dis(q.q);
    setTimeout(() => { box.querySelector('.choix').classList.remove('attente'); bs.forEach(b => b.disabled = false); }, 1200);
    const fin = ok => { bs.forEach(b => b.disabled = true); fait += ok || it.revient ? 1 : 0;
      const nx = document.createElement('button'); nx.className = 'btn'; nx.textContent = file.length ? 'Question suivante →' : 'Voir mon score →'; nx.onclick = suivante; box.querySelector('#qNx').appendChild(nx); nx.focus({ preventScroll:true }); };
    bs.forEach((b, j) => b.onclick = () => { if(b.disabled) return; const bon = ch[j] === q.c[0];
      if(bon){ b.classList.add('bon'); msg.className = 'message ok'; msg.textContent = '✅ Bravo ! ' + (q.ex || ''); if(!err && !it.revient && !deja.has(q)){ premiers++; } deja.add(q); dis('Bravo ! ' + (q.ex || '')); fin(true); return; }
      const now = Date.now(); b.classList.add('faux'); b.disabled = true; err++;
      if(now - tFaux < 1000){ msg.className = 'message info'; msg.textContent = '🐢 Doucement… lis bien chaque réponse.'; bs.forEach(x => x.disabled = true); dis('Doucement. Lis bien chaque réponse.');
        setTimeout(() => bs.forEach(x => { if(!x.classList.contains('faux')) x.disabled = false; }), 4000); }
      tFaux = now; deja.add(q);
      if(err === 1){ if(msg.textContent.indexOf('Doucement') < 0){ msg.className = 'message ko'; msg.textContent = '💡 Pas tout à fait. Indice : ' + (q.ind || 'relis bien la question.'); dis('Pas tout à fait. Indice : ' + (q.ind || '')); } return; }
      bs.forEach((x, m) => { if(ch[m] === q.c[0]) x.classList.add('bon'); });
      msg.className = 'message ko'; msg.textContent = '👉 La bonne réponse : « ' + q.c[0] + ' ». ' + (q.ex || '') + (it.revient ? '' : ' Cette question reviendra à la fin.');
      dis('La bonne réponse est : ' + q.c[0] + '. ' + (q.ex || '')); if(!it.revient) file.push({ q, revient:true }); else fait++; fin(false); }); };
  suivante(); }); }

/* ================= ranger dans des colonnes (tableau du calife, lieux de la ville) ================= */
function tri(box, T, cle, consigne){ let choisie = null, erreurs = 0, restants;
  const init = () => { choisie = null; erreurs = 0; const its = melange(T.items); restants = its.length;
    box.innerHTML = `<div class="tri"><p class="sous">${esc(consigne)} Touche une étiquette, puis la bonne case.</p><div class="etiqs">${its.map(([t, c]) => `<button class="etiq" data-c="${c}">${esc(t)}</button>`).join('')}</div>
      <div class="cols">${T.cols.map((c, j) => `<button class="col" data-j="${j}"><h4>${esc(c)}</h4></button>`).join('')}</div><div class="message" aria-live="polite"></div></div>`;
    const msg = box.querySelector('.message');
    box.querySelectorAll('.etiq').forEach(b => b.onclick = () => { box.querySelectorAll('.etiq').forEach(x => x.classList.remove('choisie')); b.classList.add('choisie'); choisie = b; msg.textContent = ''; });
    box.querySelectorAll('.col').forEach(col => col.onclick = () => { if(!choisie){ msg.className = 'message info'; msg.textContent = 'Touche d’abord une étiquette.'; return; }
      if(+choisie.dataset.c === +col.dataset.j){ const s = document.createElement('span'); s.textContent = choisie.textContent; col.appendChild(s); choisie.remove(); choisie = null; restants--; msg.className = 'message ok'; msg.textContent = '✅ Oui !';
        if(!restants){ const e = erreurs === 0 ? 3 : erreurs <= 2 ? 2 : 1; note('act', cle, e); msg.innerHTML = `🎉 Tableau rempli ! <span style="color:#c99a00">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span> <button class="btn clair" style="margin-left:8px">↻ Recommencer</button>`; msg.querySelector('button').onclick = init; dis('Bravo, le tableau est rempli !'); } }
      else { erreurs++; col.classList.remove('secoue'); void col.offsetWidth; col.classList.add('secoue'); msg.className = 'message ko'; msg.textContent = '❌ Pas dans cette case. Relis le titre de chaque colonne.'; } }); };
  init(); }

/* ================= la carte de l'empire ================= */
function rendCarte(jeu){ let s = carteSVG(false).replace('</svg>', '');
  for(const [k, [x, y]] of Object.entries(C.villes)) s += `<g class="ville" data-v="${esc(k)}"><circle class="p" cx="${x}" cy="${y}" r="8"/><text x="${x + 11}" y="${y + 5}" font-family="Nunito, sans-serif" font-weight="800" font-size="16" fill="#1b1b2b" paint-order="stroke" stroke="#fff" stroke-width="4">${esc(k)}</text></g>`;
  $('cBox').innerHTML = s + '</svg>'; const svg = $('cBox').firstElementChild; svg.id = 'carteSvg';
  if(jeu) svg.classList.add('cacheNoms');
  // villes proches (Damas, Jérusalem) : on prend la ville la plus proche du doigt, à 45 unités au plus (cibles larges sur tablette)
  svg.addEventListener('click', e => { const m = svg.getScreenCTM(); if(!m) return; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = null, d0 = 45; for(const [k, [x, y]] of Object.entries(C.villes)){ const d = Math.hypot(x - p.x, y - p.y); if(d < d0){ d0 = d; best = k; } }
    if(best && svg.onVille) svg.onVille(svg.querySelector(`.ville[data-v="${best}"]`)); });
  return svg; }
function carteExplore(){ tais(); const svg = rendCarte(false); $('cConsigne').textContent = 'Touche une ville pour savoir ce qu’elle est.';
  svg.onVille = g => { const v = g.dataset.v, r = (A.carte.find(x => x[0] === v) || [])[1]; $('cConsigne').textContent = '📍 ' + v + ' : ' + r + '.'; dis(v + ' : ' + r + '.'); }; }
function carteJeu(){ tais(); const svg = rendCarte(true), ordre = melange(A.carte); let k = 0, err = 0, errQ = 0;
  const pose = () => { if(k >= ordre.length){ const e = err === 0 ? 3 : err <= 3 ? 2 : 1; note('act', 'carte', e); $('cConsigne').innerHTML = `🎉 Tu as tout placé ! <span style="color:#c99a00">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span>`; dis('Bravo, tu as retrouvé toutes les villes !'); majCarteEt(); return; }
    errQ = 0; $('cConsigne').textContent = '🎯 Où est ' + ordre[k][0] + ' ? (' + (k + 1) + ' / ' + ordre.length + ')'; dis('Où est ' + ordre[k][0] + ' ?'); };
  svg.onVille = g => { if(k >= ordre.length || g.classList.contains('ok')) return; const [v, r] = ordre[k];
    if(g.dataset.v === v){ g.classList.remove('cible'); g.classList.add('ok'); k++; toast('✅ ' + v); pose(); return; }
    err++; errQ++; if(errQ === 1){ $('cConsigne').textContent = '💡 Non, ça c’est ' + g.dataset.v + '. Indice : ' + v + ' est ' + r + '.'; dis('Non, ça, c’est ' + g.dataset.v + '. Indice : ' + v + ' est ' + r + '.'); }
    else { const c = svg.querySelector(`.ville[data-v="${v}"]`); c.classList.add('cible'); $('cConsigne').textContent = '👉 ' + v + ' clignote en jaune : touche-la.'; dis(v + ' est en jaune. Touche-la.'); } };
  pose(); }
function majCarteEt(){ const e = D.act.carte || 0; $('cEt').textContent = e ? '★'.repeat(e) + '☆'.repeat(3 - e) : ''; }
$('cExp').onclick = carteExplore; $('cJeu').onclick = carteJeu;

/* ================= la frise ================= */
function frise(){ tais(); const evts = A.frise, cartes = melange(evts); let k = 0, err = 0;
  $('fBox').innerHTML = `<div class="frise"><div class="axe"></div><div class="posees" id="fPos"></div></div><div class="message info" id="fMsg">Quel est l’événement le plus ancien ?</div><div class="evts">${cartes.map(([a, t]) => `<button data-a="${a}">${esc(t)}</button>`).join('')}</div>`;
  dis('Touche l’événement le plus ancien.');
  $('fBox').querySelectorAll('.evts button').forEach(b => b.onclick = () => { const a = +b.dataset.a, bon = evts[k][0];
    if(a === bon){ b.classList.add('place'); $('fPos').insertAdjacentHTML('beforeend', `<span><b>${a}</b>${esc(b.textContent)}</span>`); k++;
      if(k >= evts.length){ const e = err === 0 ? 3 : err <= 3 ? 2 : 1; note('act', 'frise', e); $('fMsg').innerHTML = `🎉 La frise est complète ! <span style="color:#c99a00">${'★'.repeat(e)}${'☆'.repeat(3 - e)}</span>`; dis('Bravo, la frise est complète !'); majFriseEt(); return; }
      $('fMsg').className = 'message ok'; $('fMsg').textContent = '✅ ' + a + '. Et ensuite ?'; return; }
    err++; b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue'); $('fMsg').className = 'message ko';
    $('fMsg').textContent = '⏳ Pas encore : « ' + b.textContent + ' » se passe en ' + a + '. Cherche un événement plus ancien.'; dis('Pas encore. Cela se passe en ' + a + '. Cherche un événement plus ancien.'); }); }
function majFriseEt(){ const e = D.act.frise || 0; $('fEt').textContent = e ? '★'.repeat(e) + '☆'.repeat(3 - e) : ''; }
$('fGo').onclick = () => { $('fGo').textContent = '↻ Recommencer'; frise(); };

/* ================= le plan de la mosquée ================= */
const ZONES = {
  'Cour':`<rect x="84" y="64" width="432" height="150" rx="4"/>`, 'Salle de prière':`<rect x="44" y="236" width="512" height="176"/>`,
  'Fontaine aux ablutions':`<circle cx="300" cy="139" r="30"/>`, 'Minaret':`<rect x="272" y="0" width="56" height="56"/>`,
  'Mur de la qibla':`<rect x="44" y="414" width="512" height="26"/>`, 'Mihrab':`<circle cx="300" cy="432" r="24"/>`, 'Minbar':`<rect x="330" y="380" width="34" height="40"/>` };
const NOMPOS = { 'Cour':[150, 100], 'Salle de prière':[70, 270], 'Fontaine aux ablutions':[340, 145], 'Minaret':[340, 30], 'Mur de la qibla':[60, 405], 'Mihrab':[200, 470], 'Minbar':[372, 395] };
function plan(){ let s = `<svg id="planSvg" viewBox="0 -10 600 500"><rect x="40" y="30" width="520" height="410" fill="#f3e6c8" stroke="#8a7650" stroke-width="8"/>
  <rect x="84" y="64" width="432" height="150" fill="#fbf5e6" stroke="#b9a678" stroke-width="3" stroke-dasharray="10 7"/>`;
  for(let x = 100; x <= 500; x += 40) for(const y of [48, 226]) s += `<circle cx="${x}" cy="${y}" r="3.5" fill="#b9a678"/>`;
  s += `<line x1="40" y1="232" x2="560" y2="232" stroke="#8a7650" stroke-width="5"/>`;
  for(let x = 80; x <= 520; x += 44) for(let y = 262; y <= 392; y += 32) s += `<circle cx="${x}" cy="${y}" r="5" fill="#a89060"/>`;
  s += `<polygon points="${Array.from({ length:8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return (300 + 20 * Math.cos(a)).toFixed(1) + ',' + (139 + 20 * Math.sin(a)).toFixed(1); }).join(' ')}" fill="#7cc4e4" stroke="#4a8fb0" stroke-width="3"/>
    <rect x="280" y="8" width="40" height="40" fill="#d9c08a" stroke="#8a7650" stroke-width="4"/><rect x="290" y="18" width="20" height="20" fill="#c2a66b"/>
    <rect x="40" y="430" width="520" height="12" fill="#b5652a"/><path d="M282,436 A18,18 0 0 0 318,436" fill="#e2b35a" stroke="#8a4a1a" stroke-width="3"/>
    <g fill="#8a5a2a"><rect x="334" y="386" width="26" height="30"/></g><g stroke="#f3e6c8" stroke-width="2"><line x1="334" y1="394" x2="360" y2="394"/><line x1="334" y1="402" x2="360" y2="402"/><line x1="334" y1="410" x2="360" y2="410"/></g>
    <text x="30" y="20" font-family="Nunito, sans-serif" font-weight="800" font-size="16" fill="#5a4a2a">⬆ Nord</text><text x="560" y="486" text-anchor="end" font-family="Nunito, sans-serif" font-weight="800" font-size="16" fill="#8a4a1a">⬇ Direction de La Mecque (qibla)</text>`;
  for(const [n, g] of Object.entries(ZONES)) s += `<g class="zone" data-z="${n}"><g class="hl">${g}</g><g fill="transparent">${g}</g><text class="nom" x="${NOMPOS[n][0]}" y="${NOMPOS[n][1]}" paint-order="stroke" stroke="#fff" stroke-width="4">${n}</text></g>`;
  $('mBox').innerHTML = `<div class="tri"><div class="etiqs" id="mEt">${melange(A.plan).map(([n]) => `<button class="etiq" data-z="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>${s}</svg><div class="message info" id="mMsg">Touche une étiquette, puis sa place sur le plan.</div><div class="rang" id="mFin"></div>`;
  let choisie = null, err = 0, reste = A.plan.length;
  $('mBox').querySelectorAll('.etiq').forEach(b => b.onclick = () => { $('mBox').querySelectorAll('.etiq').forEach(x => x.classList.remove('choisie')); b.classList.add('choisie'); choisie = b; const d = A.plan.find(x => x[0] === b.dataset.z)[1]; $('mMsg').className = 'message info'; $('mMsg').textContent = b.dataset.z + ' : ' + d + '. Où est-ce sur le plan ?'; dis(b.dataset.z + ' : ' + d); });
  $('planSvg').querySelectorAll('.zone').forEach(z => z.onclick = e => { e.stopPropagation(); if(!choisie){ $('mMsg').textContent = 'Touche d’abord une étiquette.'; return; } if(z.classList.contains('ok')) return;
    if(z.dataset.z === choisie.dataset.z){ z.classList.add('ok'); choisie.remove(); choisie = null; reste--; $('mMsg').className = 'message ok'; $('mMsg').textContent = '✅ Bien placé !';
      if(!reste){ const e2 = err === 0 ? 3 : err <= 2 ? 2 : 1; note('act', 'mosquee', e2); $('mMsg').innerHTML = `🎉 Le plan est complet ! <span style="color:#c99a00">${'★'.repeat(e2)}${'☆'.repeat(3 - e2)}</span>`; dis('Bravo, le plan est complet !');
        $('mFin').innerHTML = '<button class="btn clair">↻ Recommencer</button>'; $('mFin').firstChild.onclick = plan; } }
    else { err++; $('mMsg').className = 'message ko'; $('mMsg').textContent = '❌ Non, ici ce n’est pas « ' + choisie.dataset.z + ' ». Regarde le nord et la direction de La Mecque.'; } });
  $('mTab').innerHTML = '<tr><th>Partie</th><th>Rôle</th></tr>' + A.plan.slice(0, 5).map(([n, d]) => `<tr><td><b>${esc(n)}</b></td><td>${esc(d)}</td></tr>`).join('');
}

/* ================= le grand quiz ================= */
function grandQuiz(){ const banque = [];
  A.parties.forEach(p => p.quiz.forEach(q => banque.push(q)));
  const fr = A.frise.filter(([a]) => [622, 661, 750, 762, 1258, 706].includes(a));
  fr.forEach(([a, t]) => { const autres = melange(A.frise.map(x => x[0]).filter(x => x !== a)).slice(0, 3); banque.push({ q:'En quelle année : « ' + t + ' » ?', c:[String(a), ...autres.map(String)], ind:'Pense à la frise : où se place cet événement ?', ex:a + ' : ' + t + '.' }); });
  A.plan.slice(0, 5).forEach(([n, d]) => { const autres = melange(A.plan.slice(0, 5).filter(x => x[0] !== n)).slice(0, 3).map(x => x[0]); banque.push({ q:'Dans une mosquée, « ' + d + ' », c’est…', c:[n, ...autres], ind:'Revois le tableau de la mosquée.', ex:n + ' : ' + d + '.' }); });
  return melange(banque).slice(0, 15); }
async function lanceGQ(){ const box = $('qBox'), qs = grandQuiz(), r = await quiz(box, qs), e = r.premiers >= 14 ? 3 : r.premiers >= 11 ? 2 : 1;
  if(r.premiers > (D.quiz.best || 0)) D.quiz.best = r.premiers; if(e > (D.quiz.e || 0)) D.quiz.e = e; sauve();
  finQuiz(box, r, 15, e, lanceGQ, null); box.querySelector('.fin').insertAdjacentHTML('beforeend', `<p>Ton record : ${D.quiz.best} / 15</p>`); }
$('qGo').onclick = lanceGQ;
function majQuizRec(){ $('qRec').textContent = D.quiz.best ? 'Ton record : ' + D.quiz.best + ' / 15 ' + '★'.repeat(D.quiz.e || 0) : ''; }

/* ---------- départ ---------- */
rendMM(); rendCours(); carteExplore(); plan(); majTotal(); majCarteEt(); majFriseEt(); majQuizRec();
window.__abb = { D:() => D, dis, pourVoix, onglet, ouvrePartie, grandQuiz };
})();
