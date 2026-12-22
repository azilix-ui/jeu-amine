/* Gattous — la démonstration pour les enfants : de petits films (Higgsfield), une grille qui se joue toute seule, puis « à toi ! ».
   Chaque étape est dite à voix haute (arabe ou français). Grille d'exemple 4 × 4. */
import { tete, CHATS } from './chats.js';
const $ = id => document.getElementById(id), SOL = [1, 2, 3, 4, 3, 4, 1, 2, 2, 1, 4, 3, 4, 3, 2, 1], nom = k => CHATS[k - 1].nom;
const L = i => Math.floor(i / 4), C = i => i % 4, B = i => Math.floor(L(i) / 2) * 2 + Math.floor(C(i) / 2), VID = 'gattous/vid/';
const cases = f => SOL.map((_, i) => i).filter(f);
const TOUTES = [
  { v:'arrivee', t:'Les chats cherchent une maison', x:'Sur les toits de la médina, chaque chat veut trouver sa place. Tu les aides ?', ar:'القِطَطُ تَبْحَثُ عَنْ بَيْتٍ فَوْقَ السُّطُوح. هَلْ تُسَاعِدُهَا؟' },
  { v:'ligne', t:'La ligne', x:'Dans une ligne, chaque chat est là une seule fois. Pas deux chats pareils !', ar:'فِي كُلِّ سَطْرٍ، يَظْهَرُ كُلُّ قِطٍّ مَرَّةً وَاحِدَة. لَا يُوجَدُ قِطَّانِ مُتَشَابِهَان!', z:[0, 1, 2, 3].map(l => cases(i => L(i) === l)) },
  { v:'colonne', t:'La colonne', x:'De haut en bas aussi : chaque chat une seule fois.', ar:'وَمِنْ فَوْقٍ إِلَى تَحْت، كُلُّ قِطٍّ مَرَّةً وَاحِدَة.', z:[0, 1, 2, 3].map(c => cases(i => C(i) === c)) },
  { v:'carre', t:'Le carré', x:'Et dans chaque petit carré, encore une seule fois !', ar:'وَفِي كُلِّ مُرَبَّعٍ صَغِير، مَرَّةً وَاحِدَةً أَيْضًا!', z:[0, 1, 2, 3].map(b => cases(i => B(i) === b)) },
  { t:'Regarde comment on fait', x:'', ar:'', film:1 },
  { t:'À toi !', x:'Deux chats manquent. Touche une case vide, puis le chat qui manque.', ar:'دَوْرُك! قِطَّانِ غَائِبَان. اِلْمِسْ خَانَةً فَارِغَةً ثُمَّ القِطَّ الغَائِب.', joue:1 },
  { v:'patte', t:'Si tu es bloqué', x:'Touche « Coup de patte » : un chat malin te montre une case facile. Tu peux le faire 3 fois. Et le bouton ❓ Aide est toujours en haut.', ar:'إِذَا تَعِبْت، اِلْمِسْ زِرَّ المُسَاعَدَة: قِطٌّ ذَكِيٌّ يُرِيكَ خَانَةً سَهْلَة.' },
  { v:'fete', t:'Bravo !', x:'Chaque grille finie amène un nouveau chat dans ton refuge. C\'est toi qui lui donnes son nom !', ar:'كُلَّمَا أَنْهَيْتَ شَبَكَة، يَأْتِي قِطٌّ جَدِيدٌ إِلَى بَيْتِك. وَأَنْتَ تَخْتَارُ اسْمَه!' } ];
export const ETAPES = VID ? TOUTES : TOUTES.filter(e => e.z || e.film || e.joue);   // sans les films (version en un fichier), on garde la grille
/** o : { dit(fr, ar), son(bien), ecran(id) } ; la promesse rend true si l'enfant est allé jusqu'au bout */
export function demonstration(o){ return new Promise(fini => {
  let n = 0, tour = 0, sel = -1, vals = [], T = []; const doux = matchMedia('(prefers-reduced-motion:reduce)').matches, attends = ms => new Promise(r => T.push(setTimeout(r, ms)));
  const grille = trous => { vals = SOL.map((v, i) => trous.includes(i) ? 0 : v); sel = -1; $('dGrille').innerHTML = vals.map((v, i) => `<button class="dc ${C(i) === 1 ? 'd' : ''} ${L(i) === 1 ? 'b' : ''}" data-i="${i}" tabindex="-1">${v ? tete(v) : ''}</button>`).join(''); $('dGrille').hidden = false; };
  const clavier = oui => { $('dClavier').hidden = !oui; if(oui) $('dClavier').innerHTML = [1, 2, 3, 4].map(v => `<button class="dk" data-v="${v}">${tete(v)}<b>${v}</b></button>`).join(''); };
  const cc = i => $('dGrille').children[i], marque = (L2, k) => { for(const b of $('dGrille').children) b.classList.toggle(k, L2.includes(+b.dataset.i)); }, met = (i, v) => { vals[i] = v; cc(i).innerHTML = tete(v); cc(i).classList.add('pose'); };
  const main = el => { const m = $('dMain'), z = $('demo').getBoundingClientRect(), r = el.getBoundingClientRect(); m.hidden = false; m.style.transform = `translate(${r.left - z.left + r.width * .45}px, ${r.top - z.top + r.height * .45}px)`; }, tape = () => { $('dMain').classList.remove('tape'); void $('dMain').offsetWidth; $('dMain').classList.add('tape'); };
  const texte = (x, ar) => { $('dTexte').textContent = x; o.dit(x, ar); };
  // la grille montre les lignes, les colonnes ou les carrés l'un après l'autre
  async function zones(e, moi){ for(let k = 0; tour === moi; k++){ marque(e.z[k % 4], 'zone'); await attends(doux ? 2600 : 1500); } }
  // la grille qui se joue toute seule
  async function film(moi){ const ok = () => tour === moi; for(;;){ grille([5, 7, 12, 14]); clavier(true); $('dSuite').disabled = false; await attends(500); if(!ok()) return;
      texte('D\'abord, je touche une case vide.', 'أَوَّلًا، أَلْمِسُ خَانَةً فَارِغَة.'); main(cc(5)); await attends(1300); if(!ok()) return; tape(); marque([5], 'sel'); await attends(2300); if(!ok()) return;
      texte('Je regarde sa ligne, sa colonne et son carré.', 'أَنْظُرُ إِلَى السَّطْرِ وَالعَمُودِ وَالمُرَبَّع.'); marque(cases(i => i !== 5 && (L(i) === 1 || C(i) === 1 || B(i) === B(5))), 'zone'); await attends(3600); if(!ok()) return;
      texte(`${nom(1)}, ${nom(2)} et ${nom(3)} sont déjà là. Qui manque ?`, 'ثَلَاثَةُ قِطَطٍ مَوْجُودَة. مَنِ الغَائِب؟'); for(const v of [1, 2, 3]){ $('dClavier').children[v - 1].classList.add('non'); await attends(700); if(!ok()) return; } await attends(2000); if(!ok()) return;
      texte(`C'est ${nom(4)} ! Je le pose dans la case.`, 'هَا هُوَ! أَضَعُهُ فِي الخَانَة.'); main($('dClavier').children[3]); await attends(1300); if(!ok()) return; tape(); await attends(350); if(!ok()) return; met(5, 4); marque([], 'zone'); marque([], 'sel'); o.son(true); await attends(5200); if(!ok()) return; $('dMain').hidden = true; } }
  function va(k){ n = k; tour++; T.forEach(clearTimeout); T = []; const e = ETAPES[n]; $('dMain').hidden = true; $('dTitre').textContent = e.t; $('dPoints').innerHTML = ETAPES.map((_, i) => `<i class="${i === n ? 'on' : i < n ? 'vu' : ''}"></i>`).join('');
    const V = $('dFilm'); V.hidden = !e.v || !VID; if(e.v && VID){ V.poster = VID + e.v + '.webp'; V.src = VID + e.v + '.mp4'; V.muted = true; if(!doux) V.play().catch(() => {}); } else { V.pause(); V.removeAttribute('src'); }
    $('demo').classList.toggle('seul', !!e.v && !e.z); $('demo').classList.toggle('sansfilm', !e.v || !VID); $('dGrille').hidden = true; clavier(false); $('dAvant').disabled = n === 0; $('dSuite').disabled = !!e.joue; $('dSuite').textContent = n === ETAPES.length - 1 ? '🐱 Je joue !' : 'Suite ▶';
    if(e.x) texte(e.x, e.ar); if(e.z){ grille([]); zones(e, tour); } if(e.film) film(tour); if(e.joue){ grille([2, 13]); clavier(true); marque([2, 13], 'trou'); } }
  function fin(bout){ tour++; T.forEach(clearTimeout); $('dFilm').pause(); $('dFilm').removeAttribute('src'); try{ speechSynthesis.cancel(); }catch(e){} fini(bout); }
  $('dSuite').onclick = () => n === ETAPES.length - 1 ? fin(true) : va(n + 1); $('dAvant').onclick = () => va(n - 1); $('dFerme').onclick = () => fin(false); $('dRedis').onclick = () => { const e = ETAPES[n]; if(e.film) va(n); else o.dit(e.x, e.ar); };
  $('dGrille').onclick = ev => { const b = ev.target.closest('.dc'); if(!b || !ETAPES[n].joue) return; const i = +b.dataset.i; if(vals[i]) return texte('Cette case a déjà son chat. Touche une case vide.', 'هَذِهِ الخَانَةُ مُمْتَلِئَة. اِلْمِسْ خَانَةً فَارِغَة.'); sel = i; marque([i], 'sel'); marque(cases(j => j !== i && (L(j) === L(i) || C(j) === C(i) || B(j) === B(i))), 'zone'); texte('Quel chat manque ici ?', 'أَيُّ قِطٍّ غَائِبٌ هُنَا؟'); };
  $('dClavier').onclick = ev => { const b = ev.target.closest('.dk'); if(!b || !ETAPES[n].joue) return; if(sel < 0) return texte('Touche d\'abord une case vide.', 'اِلْمِسْ خَانَةً فَارِغَةً أَوَّلًا.'); const v = +b.dataset.v;
    if(v === SOL[sel]){ met(sel, v); o.son(true); marque([], 'zone'); marque([], 'sel'); cc(sel).classList.remove('trou'); sel = -1; if(vals.every(Boolean)){ texte('Bravo, tu as tout compris !', 'أَحْسَنْت! لَقَدْ فَهِمْتَ كُلَّ شَيْء!'); $('dSuite').disabled = false; } else texte('Oui ! Encore un.', 'نَعَم! بَقِيَ وَاحِد.'); }
    else { o.son(false); const d = SOL.map((_, j) => j).filter(j => vals[j] === v && (L(j) === L(sel) || C(j) === C(sel) || B(j) === B(sel))); marque(d, 'deja'); setTimeout(() => marque([], 'deja'), 1600); texte(`${nom(v)} est déjà là. Cherche celui qui manque !`, 'هَذَا القِطُّ مَوْجُودٌ. اِبْحَثْ عَنِ الغَائِب!'); } };
  o.ecran('demo'); va(0); }); }
