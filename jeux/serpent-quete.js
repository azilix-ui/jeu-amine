/* Serpent Légendes : le panneau « Comment le gagner ? » d'un serpent mythique (23/12, demande du papa).
   Il montre chaque étape (gagnée, à refaire, à faire) et chaque étape mène droit au bon exercice (?go=…).
   Les données viennent de api/famille.php?action=rewards (myth.<id>.v / goal et etat.<id>). */
const A = '../amine/', S = '../salma/', E = '../essil/';
const LETTRES = 'amineutlbhkfcodgqprsvwxyjz'.replace(/\s/g, '').split('');   // l'ordre de l'Ardoise
const VERBES = [['paniers', '🧺', 'Les trois paniers'], ['nous', '🔑', 'Le test du « nous »'], ['g1', '🌱', 'Le 1er groupe'], ['g2', '🌻', 'Le 2e groupe'], ['g3', '🌳', 'Le 3e groupe'],
  ['tableau', '🌈', 'Les 12 verbes du tableau'], ['cerger', '🍪', 'Le piège -cer / -ger'], ['phrases', '🧩', 'Phrases à trous']];
const DE = [['ich', '🙋‍♀️', 'Das bin ich'], ['steckbrief', '🪪', 'Er heißt Mike'], ['laender', '🗺️', 'Länder & Hauptstädte'], ['wetter', '⛅', 'Datum & Wetter'], ['fehler', '🔎', 'Fehlerjagd'], ['hallo', '👋', 'Hallo!'], ['verben', '⚙️', 'Verben: sein & haben'],
  ['zahlen', '🔢', 'Zahlen'], ['zeit', '📅', 'Tage & Monate'], ['familie', '🐶', 'Familie & Tiere'], ['schule', '🎒', 'Schule'], ['freizeit', '⚽', 'Freizeit'], ['essen', '🥨', 'Essen & Trinken'], ['farben', '👕', 'Farben & Kleidung']];
const LA = [['salve', '👋', 'Salve !'], ['familia', '🏠', 'Familia'], ['roma', '🏛️', 'Roma'], ['decl1', '🌹', '1re déclinaison'], ['decl2', '🛡️', '2e déclinaison'], ['verba', '⚔️', 'Verba'], ['versio', '🔍', 'Versio'], ['dei', '⚡', 'Dei & mythi'], ['numeri', '🔢', 'Numeri'], ['heres', '🔗', 'Hereditas']];
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* Les étapes d'un serpent : { nom, n (étoiles ou null), ok, reste (à refaire), href, ic, lettre } */
export function etapes(id, etat){
  const e = (etat && etat[id]) || {};
  if(id === 'alphabet') return LETTRES.map(l => ({ nom:l, lettre:l, n:e[l] || 0, ok:(e[l] || 0) >= 2, href:A + 'ardoise-magique.html?go=' + l }));
  if(id === 'verbes') return VERBES.map(([k, ic, nom], i) => ({ nom, ic, n:e[k] || 0, ok:(e[k] || 0) >= 3, ferme:i > 0 && !e[VERBES[i - 1][0]], href:S + 'atelier-des-verbes.html?go=' + k }));
  if(id === 'polyglotte') return [...DE.map(x => ['allemand', 'deutsch-express', ...x]), ...LA.map(x => ['latin', 'via-romana', ...x])]
    .map(([c, page, k, ic, nom]) => ({ nom, ic, sous:c === 'latin' ? 'Latin' : 'Allemand', n:null, ok:(e[c] || []).includes(k), href:E + page + '.html?go=' + k }));
  if(id === 'hydre') return ['Essil', 'Salma', 'Amine'].map(p => ({ nom:p, av:'avatars/' + p.toLowerCase() + '.webp', n:null, ok:(e || []).includes(p) }));
  return [];
}
/* La prochaine : d'abord celle qui est déjà commencée, sinon la première à faire. */
export const prochaine = l => l.filter(x => !x.ok && !x.ferme).sort((a, b) => (b.n || 0) - (a.n || 0))[0];

const PHRASE = {
  alphabet:(f, t, p) => f >= t ? 'Bravo, tu as toutes tes lettres !' : `Pour gagner ce serpent, écris toutes les lettres attachées, avec deux étoiles. Tu en as déjà ${f}. ${p ? `La prochaine, c'est la lettre ${p.nom}. ` : ''}Touche le gros bouton !`,
  verbes:(f, t) => f >= t ? 'Bravo, tu as réussi toutes les étapes !' : `Il faut trois étoiles à chaque étape de l'Atelier des Verbes. Tu en as ${f} sur ${t}. Trois étoiles, c'est une étape sans aucune faute.`,
  polyglotte:(f, t) => f >= t ? 'Bravo, toutes les leçons sont faites !' : `Réussis au moins un exercice dans chaque leçon d'allemand et de latin. Tu en as ${f} sur ${t}.`,
  hydre:() => 'L\'Hydre se gagne ensemble : Essil, Salma et Amine doivent apprendre tous les trois pendant la même semaine.' };
const REGLE = { alphabet:'2 ⭐ ou plus à chacune des 26 lettres <b>attachées</b>. Les majuscules et les minuscules d\'imprimerie ne comptent pas ici.',
  verbes:'3 ⭐ (zéro faute) à chacune des 8 étapes. Une étape à 2 ⭐ se refait autant que tu veux : les étoiles ne baissent jamais.',
  polyglotte:'Un exercice réussi dans chaque leçon de Deutsch Express et de Via Romana.', hydre:'Un cours, une leçon ou un exercice chacun, dans la même semaine (du lundi au dimanche).' };

export function parle(t){ try{ speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { lang:'fr-FR' })); }catch(e){} }

const CSS = `
#quete{width:min(760px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:3px solid #ff4d8d;border-radius:28px;background:#1d1740;color:var(--ink);overflow:hidden}
#quete[open]{display:flex;flex-direction:column}
#quete::backdrop{background:rgba(10,6,26,.78)}
#quete header{display:flex;gap:14px;align-items:center;padding:16px 16px 10px}
#quete header img{width:84px;height:84px;object-fit:cover;border-radius:20px;flex:none}
#quete h2{font-size:clamp(24px,4.6vw,32px);line-height:1.1}
#quete header div{flex:1;min-width:0}
#quete .qx{width:52px;height:52px;border-radius:50%;background:var(--card-hi);font-size:22px;flex:none;align-self:flex-start}
#quete .qb{display:block;height:16px;border-radius:99px;background:#0006;overflow:hidden;margin-top:10px}
#quete .qb i{display:block;height:100%;background:linear-gradient(90deg,#ff4d8d,#ffc93c)}
#quete .qn{font-weight:600;color:var(--gold);margin-top:4px}
#quete .qc{overflow:auto;overscroll-behavior:contain;padding:0 16px 12px}
#quete .qr{margin:0 0 12px;color:var(--mist);font-size:17px}
#quete .ql{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
#quete .ql.lettres{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}
#quete .qe{display:flex;align-items:center;gap:10px;min-height:64px;padding:8px 12px;border-radius:18px;background:var(--card);border:3px solid transparent;color:var(--ink);text-decoration:none;font-weight:600}
#quete .qe small{display:block;font-size:15px;color:var(--mist);font-weight:500}
#quete .qe .ic{font-size:28px;flex:none}
#quete .qe img{width:52px;height:52px;border-radius:50%;object-fit:cover}
#quete .qe.ok{background:#1d4a3a}
#quete .qe.cours{border-color:#ffc93c}
#quete .qe.ferme{opacity:.6}
#quete .lettres .qe{flex-direction:column;gap:0;padding:6px 4px;justify-content:center}
#quete .lettres svg{width:54px;height:60px}
#quete a.qe:focus-visible,#quete .qgo:focus-visible{outline:4px solid var(--gold);outline-offset:2px}
#quete footer{padding:12px 16px 16px;border-top:2px solid var(--line);display:flex;gap:10px}
#quete .qgo{flex:1;min-height:64px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:20px;background:var(--gold);color:#3a2600;font-family:var(--display);font-weight:800;font-size:clamp(19px,3.6vw,24px);text-decoration:none;padding:8px 14px;box-shadow:0 5px 0 var(--gold-deep)}
#quete .qs{width:64px;min-height:64px;border-radius:20px;background:var(--card-hi);font-size:26px;flex:none}
.mongrand{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:12px 16px;border-radius:22px;border:3px solid #ff4d8d;background:linear-gradient(120deg,#4a1838,#2b2457)}
.mongrand img{width:72px;height:72px;border-radius:16px;object-fit:cover;flex:none}
.mongrand span.t{flex:1;min-width:0}
.mongrand b{display:block;font-family:var(--display);font-size:21px}
.mongrand small{display:block;color:var(--mist);font-size:15px}
.mongrand .bar{display:block;margin-top:6px}
.mongrand .v{font-family:var(--display);font-weight:800;font-size:24px;color:var(--gold);flex:none}
.skin .voir{display:block;margin-top:4px;font-size:15px;font-weight:600;color:#ffc93c}`;

let boite;
function prepare(){
  if(boite) return boite;
  document.head.append(Object.assign(document.createElement('style'), { textContent:CSS }));
  boite = Object.assign(document.createElement('dialog'), { id:'quete' });
  boite.setAttribute('aria-labelledby', 'queteT');
  boite.addEventListener('click', e => { if(e.target === boite || e.target.closest('.qx')) boite.close(); });
  boite.addEventListener('close', () => { try{ speechSynthesis.cancel(); }catch(e){} });
  document.body.append(boite);
  if(!window.LETTRES) document.head.append(Object.assign(document.createElement('script'), { src:A + 'lettres.js', onload:() => boite.open && boite.redessine && boite.redessine() }));
  return boite;
}
function lettreSVG(l){
  const P = window.LETTRES && window.LETTRES.cursive && window.LETTRES.cursive[l];
  if(!P) return `<span class="ic">${l}</span>`;
  return `<svg viewBox="-6 6 ${P.w + 12} 108" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P.s.map(d => `<path d="${d}"/>`).join('')}</svg>`;
}
const etoiles = (n, max = 3) => '★'.repeat(n) + '☆'.repeat(max - n);

export function ouvreQuete(s, REW){
  const b = prepare(), m = REW && REW.myth && REW.myth[s.id];
  b.redessine = () => {
    const l = m ? etapes(s.id, REW.etat) : [], f = m ? Math.min(m.v, m.goal) : 0, p = prochaine(l), lettres = s.id === 'alphabet';
    const texte = m ? PHRASE[s.id](f, m.goal, p) : 'Je n\'arrive pas à lire tes étapes. Vérifie Internet, puis reviens.';
    const el = x => { const etat = x.ok ? 'gagné' : x.ferme ? 'termine l\'étape d\'avant' : x.n ? 'à refaire' : 'à faire';
      const dedans = lettres ? `${lettreSVG(x.lettre)}<small>${x.ok ? '✅' : etoiles(x.n)}</small>`
        : `${x.av ? `<img src="${x.av}" alt="">` : `<span class="ic" aria-hidden="true">${x.ferme ? '🔒' : x.ic}</span>`}<span>${esc(x.nom)}<small>${x.sous ? x.sous + ' · ' : ''}${x.ok ? '✅ ' : ''}${x.n !== null ? etoiles(x.n) + ' · ' : ''}${s.id === 'hydre' ? (x.ok ? 'a appris cette semaine' : 'pas encore cette semaine') : etat}</small></span>`;
      const cl = `qe${x.ok ? ' ok' : ''}${!x.ok && x.n ? ' cours' : ''}${x.ferme ? ' ferme' : ''}`;
      return x.href && !x.ferme ? `<a class="${cl}" href="${x.href}"${lettres ? ` aria-label="Lettre ${x.nom}, ${x.n} étoiles sur 3, ${etat}"` : ''}>${dedans}</a>` : `<div class="${cl}">${dedans}</div>`; };
    b.innerHTML = `<header><img src="cartes/${s.id}.webp" alt=""><div><h2 id="queteT">${esc(s.name)}</h2>${m ? `<span class="qb"><i style="width:${Math.round(f / m.goal * 100)}%"></i></span><div class="qn">${f} sur ${m.goal}${s.id === 'hydre' ? ' cette semaine' : f < m.goal ? ` : encore ${m.goal - f} !` : ' : gagné !'}</div>` : ''}</div><button class="qx" aria-label="Fermer">✕</button></header>
      <div class="qc"><p class="qr">${m ? REGLE[s.id] : esc(texte)}</p><div class="ql${lettres ? ' lettres' : ''}">${l.map(el).join('')}</div></div>
      <footer><button class="qs" aria-label="Écouter">🔊</button>${p && p.href ? `<a class="qgo" href="${p.href}">${lettres ? `✍️ J'écris le « ${p.nom} »` : `${p.ic} J'y vais : ${esc(p.nom)}`}</a>` : ''}</footer>`;
    b.querySelector('.qs').onclick = () => parle(texte);
    return texte;
  };
  const t = b.redessine();
  if(!b.open) b.showModal();
  b.querySelector('.qc').scrollTop = 0;
  parle(t);
}
/* Le bandeau « Mon grand exploit », tout en haut de « Mes skins ». */
export function bandeau(s, REW){
  prepare();
  const m = REW && REW.myth && REW.myth[s.id]; if(!m) return '';
  const f = Math.min(m.v, m.goal);
  return `<button class="mongrand" data-quete="${s.id}"><img src="cartes/${s.id}.webp" alt=""><span class="t"><b>${esc(s.name)}</b><small>Mon grand exploit : touche pour voir ce qui manque</small><span class="bar"><i style="width:${Math.round(f / m.goal * 100)}%"></i></span></span><span class="v">${f}/${m.goal}</span></button>`;
}
