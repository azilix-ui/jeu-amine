/* Kesra (كسرة) — les fractions de 5e d'Essil : la logique, sans dessin (testée en Node : docs/kesra/test-regles.mjs).
   « Kesra » : la galette tunisienne… et « كسر », la fraction en arabe.
   Une question : { t:texte avec [a/b], type:'frac'|'nb'|'choix'|'ordre', rep, irr, exact, entre, opts, etapes, ind, pts }
   - frac  : rep = [n, d] ; irr = il faut la fraction irréductible ; exact = il faut exactement cette écriture ; entre = [min, max, d] (toute fraction de dénominateur d strictement entre min et max)
   - nb    : rep = nombre (virgule acceptée)
   - choix : opts = textes, rep = index de la bonne réponse
   - ordre : opts = fractions [[n,d]…], rep = indices dans l'ordre croissant */
(function(G){
const pgcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while(b){ [a, b] = [b, a % b]; } return a || 1; };
const ppcm = (a, b) => a / pgcd(a, b) * b;
const red = ([n, d]) => { const g = pgcd(n, d); return [n / g, d / g]; };
const egal = (x, y) => x[0] * y[1] === y[0] * x[1];
const cmp = (x, y) => Math.sign(x[0] * y[1] - y[0] * x[1]);
const F = (n, d) => d === 1 ? String(n) : '[' + n + '/' + d + ']';
const Fr = x => F(x[0], x[1]);
const dec = x => { const v = x[0] / x[1]; return String(Math.round(v * 1e6) / 1e6).replace('.', ','); };
const signe = c => c < 0 ? '<' : c > 0 ? '>' : '=';

/* hasard reproductible (pour les tests) */
function Rng(seed){ let s = (seed >>> 0) || 1; const r = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  r.i = (a, b) => a + Math.floor(r() * (b - a + 1)); r.pick = t => t[Math.floor(r() * t.length)]; r.mel = t => { t = t.slice(); for(let i = t.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }; return r; }
const irrFrac = (R, dmin, dmax, maxN) => { for(;;){ const d = R.i(dmin, dmax), n = R.i(1, maxN || d - 1); if(n > 0 && pgcd(n, d) === 1) return [n, d]; } };

/* mots */
const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
function mots(n){ if(n < 17) return U[n]; if(n < 20) return 'dix-' + U[n - 10];
  if(n < 100){ const D = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'], d = Math.floor(n / 10), u = n % 10;
    if(d === 7 || d === 9){ const r = n - (d === 7 ? 60 : 80); return D[d] + (r === 11 && d === 7 ? ' et ' : '-') + mots(r); }
    if(u === 0) return D[d] + (d === 8 ? 's' : ''); return D[d] + (u === 1 && d !== 8 ? ' et un' : '-' + U[u]); }
  if(n < 1000){ const c = Math.floor(n / 100), r = n % 100; return (c > 1 ? U[c] + ' cent' + (r ? '' : 's') : 'cent') + (r ? ' ' + mots(r) : ''); }
  if(n < 1000000){ const m = Math.floor(n / 1000), r = n % 1000; return (m > 1 ? mots(m) + ' mille' : 'mille') + (r ? ' ' + mots(r) : ''); } return String(n); }
function ordinal(n){ if(n === 1) return 'unième'; const m = mots(n).replace(/s$/, ''); if(/cinq$/.test(m)) return m + 'uième'; if(/neuf$/.test(m)) return m.replace(/f$/, 'vième'); return m.replace(/e$/, '') + 'ième'; }
function enMots(n, d){ const p = n > 1; let den;
  if(d === 2) den = p ? 'demis' : 'demi'; else if(d === 3) den = 'tiers'; else if(d === 4) den = p ? 'quarts' : 'quart'; else den = ordinal(d) + (p ? 's' : '');
  return (n === 1 ? (d === 2 ? 'un' : 'un') : mots(n)) + ' ' + den; }

/* constructeurs */
const Qf = (t, rep, o = {}) => Object.assign({ t, type:'frac', rep }, o);
const Qn = (t, rep, o = {}) => Object.assign({ t, type:'nb', rep }, o);
const Qc = (t, opts, rep, o = {}) => Object.assign({ t, type:'choix', opts, rep }, o);
const Qo = (t, fr, o = {}) => { const idx = fr.map((_, i) => i).sort((a, b) => cmp(fr[a], fr[b])); return Object.assign({ t, type:'ordre', opts:fr, rep:idx }, o); };
const CMPS = ['<', '>', '='];

/* étapes de correction toutes faites */
function etMeme(x, y){ const m = ppcm(x[1], y[1]); return [Fr(x) + ' = ' + F(x[0] * m / x[1], m), Fr(y) + ' = ' + F(y[0] * m / y[1], m)]; }

/* ============ les 6 parties : exercices de la fiche + générateurs ============ */
const PARTIES = [];

/* ---- 1. Rappels ---- */
PARTIES.push({ titre:'Rappels : qu’est-ce qu’une fraction ?', niveaux:[
  { fiche:[ Qf('Écris sous forme de fraction : <b>sept dixièmes</b>.', [7, 10], { exact:true, ind:'Sept parts, le tout coupé en dix.', etapes:'sept dixièmes = [7/10]' }),
            Qf('Écris sous forme de fraction : <b>cinq tiers</b>.', [5, 3], { exact:true, ind:'Le tiers : coupé en 3.', etapes:'cinq tiers = [5/3]' }),
            Qn('Donne l’écriture décimale de [3/4].', 0.75, { ind:'[3/4] = 3 ÷ 4.', etapes:'[3/4] = 3 ÷ 4 = 0,75' }),
            Qn('Donne l’écriture décimale de [9/5].', 1.8, { ind:'9 ÷ 5.', etapes:'[9/5] = 9 ÷ 5 = 1,8' }),
            Qf('Une kesra est coupée en 8 parts égales. Essil en mange 3, Amine en mange 2. Quelle fraction de la kesra reste-t-il ?', [3, 8], { ind:'Combien de parts restent sur 8 ?', etapes:'3 + 2 = 5 parts mangées ; il reste 8 − 5 = 3 parts : [3/8]' }) ],
    gen:R => R.pick([
      () => { const d = R.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]), n = R.i(2, d + 3); return Qf('Écris sous forme de fraction : <b>' + enMots(n, d) + '</b>.', [n, d], { exact:true, ind:'Le nombre de parts, puis en combien on coupe.', etapes:enMots(n, d) + ' = ' + F(n, d) }); },
      () => { const d = R.pick([2, 4, 5, 10, 20, 25]), n = R.i(1, 3 * d); const x = [n, d]; return Qn('Donne l’écriture décimale de ' + Fr(x) + '.', n / d, { ind:Fr(x) + ' = ' + n + ' ÷ ' + d + '.', etapes:Fr(x) + ' = ' + n + ' ÷ ' + d + ' = ' + dec(x) }); },
      () => { const b = R.pick([6, 8, 10, 12]), x = R.i(1, b / 2 - 1), y = R.i(1, b / 2 - 1), nom = R.pick([['Salma', 'Amine'], ['papa', 'maman'], ['Essil', 'Salma']]); return Qf('Un plateau de makrouds est partagé en ' + b + ' parts égales. ' + nom[0] + ' en prend ' + x + ', ' + nom[1] + ' en prend ' + y + '. Quelle fraction du plateau reste-t-il ?', [b - x - y, b], { ind:'Compte les parts prises, puis celles qui restent.', etapes:x + ' + ' + y + ' = ' + (x + y) + ' parts prises ; il reste ' + b + ' − ' + (x + y) + ' = ' + (b - x - y) + ' parts : ' + F(b - x - y, b) }); } ])() },
  { fiche:[ Qn('Complète : [7/2] = 7 ÷ 2 = …', 3.5, { ind:'7 ÷ 2.', etapes:'[7/2] = 7 ÷ 2 = 3,5' }),
            Qc('[15/4] est-elle supérieure ou inférieure à 4 ?', ['inférieure à 4', 'supérieure à 4', 'égale à 4'], 0, { ind:'4 = [16/4].', etapes:'[15/4] = 3,75 ; 15 < 16 donc [15/4] < 4' }),
            Qn('Écris [35/100] en écriture décimale.', 0.35, { ind:'Centièmes : 2 chiffres après la virgule.', etapes:'[35/100] = 0,35' }),
            Qn('Écris [6/1000] en écriture décimale.', 0.006, { ind:'Millièmes : 3 chiffres après la virgule.', etapes:'[6/1000] = 0,006' }),
            Qn('Écris [250/100] en écriture décimale.', 2.5, { ind:'250 ÷ 100.', etapes:'[250/100] = 2,5' }) ],
    gen:R => R.pick([
      () => { const d = R.pick([2, 4, 5, 8]), n = R.i(d + 1, 5 * d); return Qn('Complète : ' + F(n, d) + ' = ' + n + ' ÷ ' + d + ' = …', n / d, { ind:'Pose la division ' + n + ' ÷ ' + d + '.', etapes:F(n, d) + ' = ' + n + ' ÷ ' + d + ' = ' + dec([n, d]) }); },
      () => { const d = R.pick([3, 4, 5, 6, 7, 8]), k = R.i(1, 5), n = k * d + R.pick([-2, -1, 1, 2]); const c = cmp([n, d], [k, 1]); return Qc(F(n, d) + ' est-elle supérieure ou inférieure à ' + k + ' ?', ['inférieure à ' + k, 'supérieure à ' + k, 'égale à ' + k], c < 0 ? 0 : 1, { ind:k + ' = ' + F(k * d, d) + '.', etapes:k + ' = ' + F(k * d, d) + ' ; ' + n + (c < 0 ? ' < ' : ' > ') + k * d + ' donc ' + F(n, d) + (c < 0 ? ' < ' : ' > ') + k }); },
      () => { const d = R.pick([10, 100, 1000]), n = R.i(1, d * 3); return Qn('Écris ' + F(n, d) + ' en écriture décimale.', n / d, { ind:'Dénominateur ' + d + ' : ' + String(d).length + ' − 1 chiffres après la virgule.', etapes:F(n, d) + ' = ' + dec([n, d]) }); } ])() },
  { fiche:[ Qf('Trouve une fraction comprise entre 2 et 3 dont le dénominateur est 5.', null, { entre:[2, 3, 5], ind:'2 = [10/5] et 3 = [15/5].', etapes:'2 = [10/5] et 3 = [15/5] : [11/5], [12/5], [13/5] ou [14/5]' }),
            Qn('Combien y a-t-il de fractions de dénominateur 5 strictement comprises entre 2 et 3 ?', 4, { ind:'Entre 10 et 15 (sans les compter).', etapes:'[11/5], [12/5], [13/5], [14/5] : il y en a 4' }) ],
    gen:R => R.pick([
      () => { const d = R.pick([3, 4, 6, 7, 8, 9]), k = R.i(1, 4); return Qf('Trouve une fraction comprise entre ' + k + ' et ' + (k + 1) + ' dont le dénominateur est ' + d + '.', null, { entre:[k, k + 1, d], ind:k + ' = ' + F(k * d, d) + ' et ' + (k + 1) + ' = ' + F((k + 1) * d, d) + '.', etapes:'Toute fraction de ' + F(k * d + 1, d) + ' à ' + F(k * d + d - 1, d) + ' convient' }); },
      () => { const d = R.pick([3, 4, 6, 7, 8, 9, 10]), k = R.i(1, 4); return Qn('Combien y a-t-il de fractions de dénominateur ' + d + ' strictement comprises entre ' + k + ' et ' + (k + 1) + ' ?', d - 1, { ind:'Compte les numérateurs entre ' + k * d + ' et ' + (k + 1) * d + '.', etapes:'De ' + F(k * d + 1, d) + ' à ' + F(k * d + d - 1, d) + ' : ' + (d - 1) + ' fractions' }); },
      () => { const d = R.pick([2, 4, 5, 8]); let n; do{ n = R.i(1, 4 * d); }while(n % d === 0); const x = [n, d], k = Math.floor(n / d); return Qc('Entre quels entiers consécutifs se trouve ' + Fr(x) + ' ?', [k + ' et ' + (k + 1), (k + 1) + ' et ' + (k + 2), k > 0 ? (k - 1) + ' et ' + k : (k + 2) + ' et ' + (k + 3)], 0, { ind:Fr(x) + ' = ' + dec(x) + '.', etapes:Fr(x) + ' = ' + dec(x) + (n % d ? ' : entre ' + k + ' et ' + (k + 1) : ' : c’est exactement ' + k) }); } ])() } ] });

/* ---- 2. Fractions égales et simplification ---- */
PARTIES.push({ titre:'Fractions égales et simplification', niveaux:[
  { fiche:[ Qn('Complète : [2/3] = […/12]', 8, { ind:'3 × 4 = 12, donc on multiplie aussi 2 par 4.', etapes:'[2/3] = [(2×4)/(3×4)] = [8/12]' }),
            Qn('Complète : [15/20] = [3/…]', 4, { ind:'15 ÷ 5 = 3.', etapes:'[15/20] = [(15÷5)/(20÷5)] = [3/4]' }),
            Qn('Complète : [5/7] = [20/…]', 28, { ind:'5 × 4 = 20.', etapes:'[5/7] = [(5×4)/(7×4)] = [20/28]' }) ],
    gen:R => { const x = irrFrac(R, 2, 9), k = R.i(2, 6), sens = R.i(0, 3);
      if(sens === 0) return Qn('Complète : ' + Fr(x) + ' = […/' + x[1] * k + ']', x[0] * k, { ind:x[1] + ' × ' + k + ' = ' + x[1] * k + '.', etapes:Fr(x) + ' = [(' + x[0] + '×' + k + ')/(' + x[1] + '×' + k + ')] = ' + F(x[0] * k, x[1] * k) });
      if(sens === 1) return Qn('Complète : ' + Fr(x) + ' = [' + x[0] * k + '/…]', x[1] * k, { ind:x[0] + ' × ' + k + ' = ' + x[0] * k + '.', etapes:Fr(x) + ' = ' + F(x[0] * k, x[1] * k) });
      if(sens === 2) return Qn('Complète : ' + F(x[0] * k, x[1] * k) + ' = [' + x[0] + '/…]', x[1], { ind:x[0] * k + ' ÷ ' + k + ' = ' + x[0] + '.', etapes:F(x[0] * k, x[1] * k) + ' = [(' + x[0] * k + '÷' + k + ')/(' + x[1] * k + '÷' + k + ')] = ' + Fr(x) });
      return Qn('Complète : ' + F(x[0] * k, x[1] * k) + ' = […/' + x[1] + ']', x[0], { ind:x[1] * k + ' ÷ ' + k + ' = ' + x[1] + '.', etapes:F(x[0] * k, x[1] * k) + ' = ' + Fr(x) }); } },
  { fiche:[ Qf('Simplifie au maximum (fraction irréductible) : [18/24]', [3, 4], { irr:true, ind:'18 et 24 sont tous les deux dans la table de 6.', etapes:'[18/24] = [(18÷6)/(24÷6)] = [3/4]' }),
            Qf('Simplifie au maximum : [35/42]', [5, 6], { irr:true, ind:'Pense à la table de 7.', etapes:'[35/42] = [(35÷7)/(42÷7)] = [5/6]' }),
            Qf('Simplifie au maximum : [48/72]', [2, 3], { irr:true, ind:'Tu peux diviser plusieurs fois (par 2, par 3…), ou directement par 24.', etapes:'[48/72] = [(48÷24)/(72÷24)] = [2/3]' }) ],
    gen:R => { const x = irrFrac(R, 2, 11), k = R.pick([2, 3, 4, 5, 6, 7, 8, 9, 12]); const y = [x[0] * k, x[1] * k];
      return Qf('Simplifie au maximum : ' + Fr(y), x, { irr:true, ind:'Cherche un diviseur commun à ' + y[0] + ' et ' + y[1] + ' (2, 3, 5, 9, 10…).', etapes:Fr(y) + ' = [(' + y[0] + '÷' + k + ')/(' + y[1] + '÷' + k + ')] = ' + Fr(x) }); } },
  { fiche:[ Qc('Laquelle de ces fractions n’est PAS égale à [2/3] ?', ['[8/14]', '[14/21]', '[10/15]', '[6/9]'], 0, { ind:'Simplifie chacune.', etapes:'[14/21] = [10/15] = [6/9] = [2/3] (÷7, ÷5, ÷3) mais [8/14] = [4/7]' }),
            Qn('Trouve le nombre x tel que [4/x] = [12/45].', 15, { ind:'12 ÷ 3 = 4.', etapes:'[12/45] = [(12÷3)/(45÷3)] = [4/15] donc x = 15' }) ],
    gen:R => R.pick([
      () => { const x = irrFrac(R, 3, 9), ks = R.mel([2, 3, 4, 5, 6, 7]).slice(0, 3), faux = [x[0] * 2 + 1, x[1] * 2]; const fx = egal(faux, x) ? [x[0] * 2, x[1] * 2 + 1] : faux;
        return Qc('Laquelle de ces fractions n’est PAS égale à ' + Fr(x) + ' ?', [Fr(fx), ...ks.map(k => F(x[0] * k, x[1] * k))], 0, { ind:'Simplifie chacune, ou fais les produits en croix.', etapes:ks.map(k => F(x[0] * k, x[1] * k)).join(', ') + ' = ' + Fr(x) + ' mais ' + Fr(fx) + ' = ' + Fr(red(fx)) }); },
      () => { const x = irrFrac(R, 3, 12), k = R.i(2, 6); return Qn('Trouve le nombre x tel que [' + x[0] + '/x] = ' + F(x[0] * k, x[1] * k) + '.', x[1], { ind:x[0] * k + ' ÷ ' + k + ' = ' + x[0] + '.', etapes:F(x[0] * k, x[1] * k) + ' = ' + Fr(x) + ' (÷' + k + ') donc x = ' + x[1] }); },
      () => { const x = irrFrac(R, 3, 12), k = R.i(2, 6); return Qn('Trouve le nombre x tel que [x/' + x[1] + '] = ' + F(x[0] * k, x[1] * k) + '.', x[0], { ind:x[1] * k + ' ÷ ' + k + ' = ' + x[1] + '.', etapes:F(x[0] * k, x[1] * k) + ' = ' + Fr(x) + ' (÷' + k + ') donc x = ' + x[0] }); } ])() } ] });

/* ---- 3. Comparer ---- */
const qCmp = (x, y, o) => Qc('Compare : ' + Fr(x) + ' … ' + Fr(y), CMPS, CMPS.indexOf(signe(cmp(x, y))), o);
PARTIES.push({ titre:'Comparer des fractions', niveaux:[
  { fiche:[ qCmp([5, 9], [7, 9], { ind:'Même dénominateur : regarde les numérateurs.', etapes:'Même dénominateur : 5 < 7 donc [5/9] < [7/9]' }),
            qCmp([3, 8], [3, 5], { ind:'Même numérateur : le plus PETIT dénominateur gagne.', etapes:'Même numérateur : des huitièmes sont plus petits que des cinquièmes, donc [3/8] < [3/5]' }),
            Qc('Compare : [7/4] … 1', CMPS, 1, { ind:'Le numérateur est-il plus grand que le dénominateur ?', etapes:'7 > 4 donc [7/4] > 1' }) ],
    gen:R => R.pick([
      () => { const d = R.i(3, 13), a = R.i(1, 2 * d), b = R.i(1, 2 * d); return qCmp([a, d], [b, d], { ind:'Même dénominateur : regarde les numérateurs.', etapes:'Même dénominateur : ' + a + ' ' + signe(Math.sign(a - b)) + ' ' + b }); },
      () => { const n = R.i(1, 9), a = R.i(2, 12), b = R.i(2, 12); return qCmp([n, a], [n, b], { ind:'Même numérateur : le plus PETIT dénominateur donne les plus grosses parts.', etapes:'Même numérateur ' + n + ' : ' + (a === b ? 'mêmes parts' : (a < b ? F(n, a) + ' a de plus grosses parts' : F(n, b) + ' a de plus grosses parts')) }); },
      () => { const d = R.i(2, 12), n = R.pick([d - R.i(1, d - 1), d, d + R.i(1, 6)]); return Qc('Compare : ' + F(n, d) + ' … 1', CMPS, CMPS.indexOf(signe(Math.sign(n - d))), { ind:'Compare le numérateur et le dénominateur.', etapes:n + ' ' + signe(Math.sign(n - d)) + ' ' + d + ' donc ' + F(n, d) + ' ' + signe(Math.sign(n - d)) + ' 1' }); } ])() },
  { fiche:[ qCmp([2, 3], [5, 7], { ind:'Mets-les au dénominateur 21.', etapes:'[2/3] = [14/21] et [5/7] = [15/21], donc [2/3] < [5/7]' }),
            qCmp([7, 12], [5, 8], { ind:'Un multiple commun de 12 et 8 : 24.', etapes:'[7/12] = [14/24] et [5/8] = [15/24], donc [7/12] < [5/8]' }) ],
    gen:R => { let x, y; do{ x = irrFrac(R, 2, 12, 11); y = irrFrac(R, 2, 12, 11); }while(x[1] === y[1] || egal(x, y));
      const e = etMeme(x, y); return qCmp(x, y, { ind:'Réduis au même dénominateur : ' + ppcm(x[1], y[1]) + '.', etapes:e.join(' et ') + ', donc ' + Fr(x) + ' ' + signe(cmp(x, y)) + ' ' + Fr(y) }); } },
  { fiche:[ Qo('Range dans l’ordre croissant (du plus petit au plus grand).', [[1, 2], [3, 4], [5, 8], [2, 3]], { ind:'Mets tout au dénominateur 24.', etapes:'[12/24] < [15/24] < [16/24] < [18/24] : [1/2] < [5/8] < [2/3] < [3/4]' }) ],
    gen:R => { const ds = R.pick([[2, 3, 4, 6], [2, 4, 5, 10], [3, 4, 6, 12], [2, 3, 5, 6], [4, 5, 8, 10]]); let fr;
      for(;;){ fr = ds.map(d => [R.i(1, d + 1), d]); if(fr.every((a, i) => fr.every((b, j) => i === j || !egal(a, b)))) break; }
      const m = ds.reduce(ppcm), tri = fr.slice().sort(cmp);
      return Qo('Range dans l’ordre croissant (du plus petit au plus grand).', R.mel(fr), { ind:'Mets tout au dénominateur ' + m + '.', etapes:tri.map(x => F(x[0] * m / x[1], m)).join(' < ') + ' : ' + tri.map(Fr).join(' < ') }); } } ] });

/* ---- 4. Additionner et soustraire ---- */
function qOp(x, y, op, o = {}){ const m = ppcm(x[1], y[1]), a = [x[0] * m / x[1], m], b = [y[0] * m / y[1], m], r = [op === '+' ? a[0] + b[0] : a[0] - b[0], m], rr = red(r);
  const et = (x[1] === y[1] ? '' : Fr(x) + ' ' + op + ' ' + Fr(y) + ' = ') + Fr(a) + ' ' + op + ' ' + Fr(b) + ' = ' + Fr(r) + (rr[1] !== r[1] || rr[0] !== r[0] ? ' = ' + Fr(rr) : '');
  return Qf(o.t || ('Calcule et simplifie : ' + Fr(x) + ' ' + (op === '+' ? '+' : '−') + ' ' + Fr(y)), rr, Object.assign({ irr:true, ind:x[1] === y[1] ? 'Même dénominateur : on garde le dénominateur.' : 'Réduis d’abord au même dénominateur : ' + m + '.', etapes:et.replace(/ - /g, ' − ') }, o)); }
PARTIES.push({ titre:'Additionner et soustraire', niveaux:[
  { fiche:[ qOp([3, 7], [2, 7], '+'), qOp([9, 5], [4, 5], '-'), qOp([1, 8], [3, 8], '+') ],
    gen:R => { const d = R.i(3, 12); let a = R.i(1, 2 * d), b = R.i(1, 2 * d); const op = R.pick(['+', '-']); if(op === '-' && b >= a) [a, b] = [b + 1, a]; return qOp([a, d], [b, d], op); } },
  { fiche:[ qOp([1, 2], [1, 4], '+'), qOp([5, 6], [1, 3], '-'), qOp([2, 5], [3, 10], '+') ],
    gen:R => { const d = R.pick([2, 3, 4, 5]), k = R.pick([2, 3, 4]); const x = [R.i(1, d), d], y = [R.i(1, d * k), d * k], op = R.pick(['+', '-']);
      if(egal(x, y)) return qOp(x, [y[0] + 1, y[1]], '+'); if(op === '-' && cmp(x, y) < 0) return qOp(y, x, '-'); return qOp(x, y, op); } },
  { fiche:[ qOp([3, 4], [5, 6], '+'), qOp([7, 8], [1, 6], '-'), qOp([2, 1], [3, 5], '-', { t:'Calcule et simplifie : 2 − [3/5]' }),
            qOp([1, 3], [1, 4], '+', { t:'Marie lit [1/3] d’un livre le lundi et [1/4] le mardi. Quelle fraction du livre a-t-elle lue ?' }),
            qOp([1, 1], [7, 12], '-', { t:'Et quelle fraction du livre lui reste-t-il à lire ?', ind:'Le livre entier, c’est 1 = [12/12].' }) ],
    gen:R => R.pick([
      () => { let x, y; do{ x = irrFrac(R, 3, 10); y = irrFrac(R, 3, 10); }while(x[1] === y[1] || x[1] % y[1] === 0 || y[1] % x[1] === 0); const op = R.pick(['+', '-']); return cmp(x, y) < 0 && op === '-' ? qOp(y, x, '-') : qOp(x, y, op); },
      () => { const k = R.i(1, 3), x = irrFrac(R, 3, 9); return qOp([k, 1], x, '-', { t:'Calcule et simplifie : ' + k + ' − ' + Fr(x), ind:k + ' = ' + F(k * x[1], x[1]) + '.' }); },
      () => { let x, y; do{ x = [1, R.i(2, 6)]; y = [R.i(1, 2), R.i(3, 8)]; }while(cmp([x[0] * y[1] + y[0] * x[1], x[1] * y[1]], [1, 1]) >= 0 || x[1] === y[1]);
        const qui = R.pick(['Essil range ses Écuries', 'Salma colorie une affiche', 'papa repeint la porte bleue']), tot = [x[0] * y[1] + y[0] * x[1], x[1] * y[1]];
        return qOp([1, 1], red(tot), '-', { t:qui + ' : ' + Fr(x) + ' le samedi et ' + Fr(y) + ' le dimanche. Quelle fraction reste-t-il à faire ?', ind:'Additionne les deux jours, puis enlève de 1.', etapes:Fr(x) + ' + ' + Fr(y) + ' = ' + Fr(red(tot)) + ' ; 1 − ' + Fr(red(tot)) + ' = ' + Fr(red([tot[1] - tot[0], tot[1]])) }); } ])() } ] });

/* ---- 5. Multiplier ---- */
function qMul(x, y, o = {}){ const r = [x[0] * y[0], x[1] * y[1]], rr = red(r);
  return Qf(o.t || ('Calcule et simplifie : ' + (x[1] === 1 ? x[0] : Fr(x)) + ' × ' + Fr(y)), rr, Object.assign({ irr:true, ind:'Numérateur × numérateur, dénominateur × dénominateur.' + (rr[1] !== r[1] ? ' Puis simplifie.' : ''),
    etapes:(x[1] === 1 ? x[0] : Fr(x)) + ' × ' + Fr(y) + ' = [(' + x[0] + '×' + y[0] + ')/(' + (x[1] === 1 ? '' : x[1] + '×') + y[1] + ')] = ' + Fr(r) + (rr[1] !== r[1] ? ' = ' + Fr(rr) : '') }, o)); }
PARTIES.push({ titre:'Multiplier des fractions', niveaux:[
  { fiche:[ qMul([2, 5], [3, 7]), qMul([4, 1], [2, 9]), qMul([1, 2], [1, 3]) ],
    gen:R => { if(R() < .3){ const y = irrFrac(R, 3, 11); let k; do{ k = R.i(2, 9); }while(pgcd(k, y[1]) > 1); return qMul([k, 1], y); }
      let x, y; do{ x = irrFrac(R, 2, 9); y = irrFrac(R, 2, 9); }while(pgcd(x[0] * y[0], x[1] * y[1]) > 1); return qMul(x, y); } },
  { fiche:[ qMul([3, 4], [2, 5]), qMul([5, 6], [9, 10]), qMul([7, 8], [4, 21]) ],
    gen:R => { let x, y; do{ x = irrFrac(R, 2, 10); y = irrFrac(R, 2, 10); }while(pgcd(x[0] * y[0], x[1] * y[1]) === 1); return qMul(x, y); } },
  { fiche:[ qMul([6, 7], [14, 15], { ind:'Simplifie avant : 14 = 2 × 7 et 6 = 2 × 3, 15 = 3 × 5.' }), qMul([9, 16], [8, 27], { ind:'Simplifie avant : 9 et 27 (÷9), 8 et 16 (÷8).' }) ],
    gen:R => { const a = R.i(2, 7), b = R.i(2, 7), c = R.i(2, 9), d = R.i(2, 9); const x = red([a * c, b * R.i(1, 3) * d]), y = red([b * d * R.i(1, 2), a * R.i(2, 5)]);
      if(x[0] >= x[1] * 3 || y[0] >= y[1] * 3 || x[1] < 2 || y[1] < 2) return qMul([6, 7], [14, 15]); return qMul(x, y, { ind:'Décompose : cherche ce qui se simplifie en haut et en bas avant de multiplier.' }); } } ] });

/* ---- 6. Fraction d'une quantité ---- */
const qDe = (x, N, unit, o = {}) => Qn(o.t || ('Calcule ' + Fr(x) + ' de ' + N + (unit || '') + '.'), N / x[1] * x[0], Object.assign({ ind:'Divise ' + N + ' par ' + x[1] + ', puis multiplie par ' + x[0] + '.', etapes:Fr(x) + ' de ' + N + ' = ' + N + ' ÷ ' + x[1] + ' × ' + x[0] + ' = ' + N / x[1] + ' × ' + x[0] + ' = ' + N / x[1] * x[0] + (unit || '') }, o));
PARTIES.push({ titre:'Fraction d’une quantité', niveaux:[
  { fiche:[ qDe([1, 4], 20), qDe([3, 5], 30), qDe([2, 3], 12) ],
    gen:R => { const x = irrFrac(R, 2, 10), N = x[1] * R.i(2, 12); return qDe(x, N); } },
  { fiche:[ qDe([5, 8], 64), qDe([3, 4], 60, ' min', { t:'Combien de minutes font les [3/4] d’une heure ?' }), qDe([7, 10], 250, ' €', { t:'Calcule les [7/10] de 250 €.' }) ],
    gen:R => R.pick([
      () => { const x = irrFrac(R, 2, 12), N = x[1] * R.i(5, 25); return qDe(x, N); },
      () => { const x = R.pick([[1, 4], [3, 4], [1, 3], [2, 3], [1, 6], [5, 6], [1, 5], [2, 5], [3, 10], [7, 12], [5, 12]]); return qDe(x, 60, ' min', { t:'Combien de minutes font les ' + Fr(x) + ' d’une heure ?' }); },
      () => { const x = irrFrac(R, 2, 10), N = x[1] * R.i(3, 30); return qDe(x, N, ' dinars', { t:'Au souk, une jebba coûte ' + N + ' dinars. Tu paies les ' + Fr(x) + ' aujourd’hui. Combien de dinars ?' }); },
      () => { const x = irrFrac(R, 2, 8), N = x[1] * R.i(2, 6); return qDe(x, N, ' chevaux', { t:'Le club d’Essil a ' + N + ' chevaux. Les ' + Fr(x) + ' sont des juments. Combien de juments ?' }); } ])() },
  { fiche:[ qDe([2, 5], 30, ' élèves', { t:'Dans une classe de 30 élèves, [2/5] font du football et [1/6] du tennis (personne ne fait les deux). Combien font du football ?' }),
            qDe([1, 6], 30, ' élèves', { t:'Combien font du tennis ?' }),
            Qf('Quelle fraction de la classe ne fait ni football ni tennis ?', [13, 30], { irr:true, ind:'1 − [2/5] − [1/6], au dénominateur 30.', etapes:'1 − [2/5] − [1/6] = [30/30] − [12/30] − [5/30] = [13/30] (soit 13 élèves)' }) ],
    gen:R => { const b1 = R.pick([2, 3, 4, 5]), b2 = R.pick([3, 4, 5, 6, 8].filter(b => b !== b1)), x = [1, b1], y = [R.i(1, 2), b2]; if(cmp([x[0] * y[1] + y[0] * x[1], x[1] * y[1]], [1, 1]) >= 0) return qDe([2, 5], 30, ' élèves');
      const N = ppcm(b1, b2) * R.i(1, 3), lieu = R.pick([['Le club hippique a ', ' chevaux', 'sautent', 'font du dressage'], ['Le hammam reçoit ', ' visiteurs', 'prennent un thé', 'achètent du savon'], ['Le TGM transporte ', ' voyageurs', 'descendent à Carthage', 'descendent à Sidi Bou Saïd']]);
      const k = R.i(0, 2); if(k === 0) return qDe(x, N, lieu[1], { t:lieu[0] + N + lieu[1] + '. ' + Fr(x) + ' ' + lieu[2] + '. Combien ?' });
      if(k === 1) return qDe(y, N, lieu[1], { t:lieu[0] + N + lieu[1] + '. ' + Fr(y) + ' ' + lieu[3] + '. Combien ?' });
      const m = ppcm(b1, b2), r = red([m - x[0] * m / x[1] - y[0] * m / y[1], m]);
      return Qf(lieu[0] + N + lieu[1] + '. ' + Fr(x) + ' ' + lieu[2] + ', ' + Fr(y) + ' ' + lieu[3] + ' (jamais les deux). Quelle fraction ne fait ni l’un ni l’autre ?', r, { irr:true, ind:'1 − ' + Fr(x) + ' − ' + Fr(y) + ', au dénominateur ' + m + '.', etapes:'1 − ' + Fr(x) + ' − ' + Fr(y) + ' = ' + F(m, m) + ' − ' + F(x[0] * m / x[1], m) + ' − ' + F(y[0] * m / y[1], m) + ' = ' + Fr(red(r)) }); } } ] });

/* ---- la mini-évaluation de la fiche (/20) ---- */
const EVAL_FICHE = [
  Object.assign(Qf('Simplifie [42/56].', [3, 4], { irr:true, ind:'Table de 14 (ou de 7 puis de 2).', etapes:'[42/56] = [3/4] (÷14)' }), { pts:2 }),
  Object.assign(qCmp([5, 6], [7, 9], { etapes:'[5/6] = [15/18] et [7/9] = [14/18] donc [5/6] > [7/9]' }), { pts:3 }),
  Object.assign(qOp([3, 8], [1, 4], '+'), { pts:2 }), Object.assign(qOp([7, 6], [1, 2], '-'), { pts:2 }),
  Object.assign(qMul([4, 9], [3, 8]), { pts:3 }),
  Object.assign(qDe([3, 4], 180, ' €', { t:'Calcule les [3/4] de 180 €.' }), { pts:3 }),
  Object.assign(qOp([1, 1], [7, 10], '-', { t:'Un jardin : légumes sur [1/2], fleurs sur [1/5]. Quelle fraction du jardin reste-t-il ?', ind:'[1/2] + [1/5], puis 1 − ce résultat.', etapes:'[1/2] + [1/5] = [5/10] + [2/10] = [7/10] ; 1 − [7/10] = [3/10]' }), { pts:3 }),
  Object.assign(qDe([1, 5], 200, ' m²', { t:'Le jardin fait 200 m². Quelle surface occupent les fleurs ([1/5]) ?' }), { pts:2 }) ];
function evalNouvelle(R){ const P = PARTIES; return [
  Object.assign(P[1].niveaux[1].gen(R), { pts:2 }), Object.assign(P[2].niveaux[1].gen(R), { pts:3 }),
  Object.assign(P[3].niveaux[1].gen(R), { pts:2 }), Object.assign(P[3].niveaux[2].gen(R), { pts:2 }),
  Object.assign(P[4].niveaux[1].gen(R), { pts:3 }), Object.assign(P[5].niveaux[1].gen(R), { pts:3 }),
  Object.assign(P[3].niveaux[2].gen(R), { pts:3 }), Object.assign(P[5].niveaux[0].gen(R), { pts:2 }) ]; }

/* une série d'un niveau : la fiche d'abord (au 1er passage), puis des variantes, sans doublon */
function serie(p, l, R, avecFiche, n = 5){ const N = PARTIES[p].niveaux[l], out = [], vus = new Set(), cle = q => q.t + JSON.stringify(q.opts || '');
  if(avecFiche) for(const q of N.fiche){ out.push(q); vus.add(cle(q)); }
  let essais = 0; while(out.length < Math.max(n, avecFiche ? N.fiche.length : 0) && essais++ < 200){ const q = N.gen(R); if(!vus.has(cle(q))){ vus.add(cle(q)); out.push(q); } }
  return out; }

/* vérifier une réponse : { ok, presque, msg } */
function verifie(q, rep){
  if(q.type === 'frac'){ const [n, d] = rep; if(!(d > 0) || !(n >= 0)) return { ok:false, msg:'Écris un numérateur et un dénominateur (non nul).' };
    if(q.entre){ const [a, b, den] = q.entre; if(d !== den) return { ok:false, msg:'Il faut le dénominateur ' + den + '.' }; const ok = n > a * den && n < b * den; return { ok, msg:ok ? '' : 'Elle n’est pas strictement entre ' + a + ' et ' + b + '.' }; }
    if(q.exact) return { ok:n === q.rep[0] && d === q.rep[1], presque:egal([n, d], q.rep) && !(n === q.rep[0] && d === q.rep[1]), msg:'' };
    if(!egal([n, d], q.rep)) return { ok:false, msg:'' };
    if(q.irr && pgcd(n, d) > 1) return { ok:false, presque:true, msg:'C’est égal, mais ce n’est pas fini : simplifie encore !' };
    return { ok:true }; }
  if(q.type === 'nb') return { ok:Math.abs(rep - q.rep) < 1e-9 };
  if(q.type === 'choix') return { ok:rep === q.rep };
  if(q.type === 'ordre') return { ok:rep.length === q.rep.length && rep.every((x, i) => egal(q.opts[x], q.opts[q.rep[i]])) };
  return { ok:false }; }

const API = { pgcd, ppcm, red, egal, cmp, F, dec, mots, enMots, ordinal, Rng, PARTIES, EVAL_FICHE, evalNouvelle, serie, verifie };
G.KesraR = API; if(typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : window);
