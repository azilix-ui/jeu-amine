/* 3arka (عركة, « la bagarre ») : le moteur du combat, sans dessin ni DOM (importable en Node : docs/3arka/test-*.mjs).
   D'après le cahier des charges du papa (« Shadow Arena », 29/11) adapté au site : simulation fixe à 60 ticks/s,
   déterministe (nombres entiers, hasard à graine), machine à états, hitbox / hurtbox / pushbox en rectangles 2D,
   garde haute / basse, projection et contre, spéciaux par commandes (B,A,P …) ou bouton spécial simplifié,
   jauge 0-100, super, échelle des dégâts en combo, hitstop, 2 rounds gagnants de 90 s, IA à score d'utilité.
   Unités : x de -1100 à +1100 (le sol est y = 0, y monte), 60 ticks par seconde. */

export const TPS = 60;
export const BORD = 1100, ECART = 110, VIE = 1000, ROUND_TICKS = 90 * TPS;
export const GRAV = 1.15, SAUT = 23, MARCHE = 6, RECUL = 4.5, SAUT_AVANT = 9.5, PASSE = 70;
/* 03/12 (demande du papa) : 3 coups qui touchent d'affilée, sans en recevoir, donnent une arme spéciale (une seule à la fois), qu'on tire avec ★ */
export const SERIE_ARME = 3;
export const ARMES = {
  mitraillette: { nom:'La mitraillette à dattes', ar:'رشّاش التّمر', ico:'🌴', dit:'Mitraillette à dattes !' },
  bazouka:      { nom:'Le bazouka à harissa',     ar:'بازوكا الهريسة', ico:'🌶️', dit:'Bazouka à harissa !' },
  jarres:       { nom:'La pluie de jarres',       ar:'مطر الجرار',    ico:'🏺', dit:'Pluie de jarres !' },
  orage:        { nom:"L'orage de Djerba",        ar:'عاصفة جربة',    ico:'⚡', dit:'Orage de Djerba !' } };
export const ARMES_IDS = Object.keys(ARMES);

// boutons : un masque par tick
export const B = { G:1, D:2, H:4, BAS:8, P:16, F:32, K:64, L:128, GARDE:256, T:512, S:1024 };

/* ---------- les combattants : la famille (héros) et les méchants des 10 mondes ----------
   vit : vitesse (× marche), force : × dégâts, pv : vie, saut : × hauteur, proj : vitesse du projectile,
   el : l'élément de l'effet spécial (dessiné par jeu.js), haut : taille de la hurtbox debout */
export const PERSOS = {
  anis:  { nom:'Anis',  ar:'أنيس', heros:true, vit:1.0,  force:1.05, pv:1000, saut:1.0,  proj:13, el:'eclair',  haut:340, style:'équilibré' },
  imen:  { nom:'Imen',  ar:'إيمان', heros:true, vit:1.0,  force:0.95, pv:1000, saut:1.0,  proj:17, el:'jasmin',  haut:320, style:'à distance' },
  essil: { nom:'Essil', ar:'أسيل', heros:true, vit:1.2,  force:0.95, pv:1000, saut:1.05, proj:13, el:'cheval',  haut:315, style:'rapide' },
  salma: { nom:'Salma', ar:'سلمى', heros:true, vit:1.1,  force:0.9,  pv:1000, saut:1.25, proj:14, el:'vague',   haut:290, style:'aérienne' },
  amine: { nom:'Amine', ar:'أمين', heros:true, vit:1.15, force:0.9,  pv:1000, saut:1.15, proj:14, el:'citrouille', haut:260, style:'petit et vif' },
  voleur:    { nom:'Le Voleur de Jasmin',    ar:'سارق الياسمين',   vit:1.05, force:0.9, pv:950,  saut:1.1,  proj:12, el:'ombre',    haut:320 },
  masques:   { nom:"L'Homme aux Mille Masques", ar:'صاحب الألف قناع', vit:0.95, force:0.95,  pv:1000,  saut:1.0,  proj:15, el:'masque',   haut:330 },
  pirate:    { nom:'Capitaine Barbe-Sel',    ar:'القبطان لحية الملح', vit:0.9, force:1.0, pv:1050, saut:0.9,  proj:12, el:'boulet',   haut:340 },
  centurion: { nom:'Le Centurion Rouillé',   ar:'القائد الصدئ',     vit:0.95, force:1.0, pv:1050, saut:0.95, proj:13, el:'lance',    haut:345 },
  golem:     { nom:"Le Golem d'El Jem",      ar:'عملاق الجم',       vit:0.75, force:1.1, pv:1150, saut:0.8,  proj:10, el:'rocher',   haut:380 },
  scorpions: { nom:'La Reine des Scorpions', ar:'ملكة العقارب',     vit:1.0,  force:0.95,  pv:1000, saut:1.05, proj:15, el:'venin',    haut:325 },
  sables:    { nom:'Le Seigneur des Sables', ar:'سيد الرمال',       vit:0.95,  force:0.95,  pv:1000, saut:1.0,  proj:13, el:'sable',    haut:345 },
  ombre:     { nom:"L'Ombre de Matmata",     ar:'ظل مطماطة',        vit:1.05,  force:0.95, pv:950, saut:1.1,  proj:14, el:'fumee',    haut:335 },
  crabe:     { nom:'Le Roi des Crabes',      ar:'ملك السلطعون',     vit:0.9,  force:0.98,  pv:1000, saut:0.9,  proj:12, el:'bulles',   haut:345 },
  fer:       { nom:'Le Roi de Fer',          ar:'الملك الحديدي',    vit:0.95, force:1.0,  pv:1040, saut:0.95, proj:16, el:'foudre',   haut:370 },
};
export const HEROS = ['anis', 'imen', 'essil', 'salma', 'amine'];

/* ---------- les 10 mondes de l'aventure (arène, méchant, difficulté de l'IA) ---------- */
export const MONDES = [
  { id:1,  arene:'sidibou',  lieu:'Sidi Bou Saïd',      ar:'سيدي بو سعيد', mechant:'voleur',    ia:'facile' },
  { id:2,  arene:'medina',   lieu:'La médina de Tunis', ar:'مدينة تونس',   mechant:'masques',   ia:'facile' },
  { id:3,  arene:'goulette', lieu:'Le port de La Goulette', ar:'حلق الوادي', mechant:'pirate',  ia:'facile' },
  { id:4,  arene:'carthage', lieu:'Carthage',           ar:'قرطاج',        mechant:'centurion', ia:'normal' },
  { id:5,  arene:'eljem',    lieu:"L'amphithéâtre d'El Jem", ar:'الجم',    mechant:'golem',     ia:'normal' },
  { id:6,  arene:'tozeur',   lieu:"L'oasis de Tozeur",  ar:'توزر',         mechant:'scorpions', ia:'normal' },
  { id:7,  arene:'douz',     lieu:'Les dunes de Douz',  ar:'دوز',          mechant:'sables',    ia:'normal' },
  { id:8,  arene:'matmata',  lieu:'Matmata',            ar:'مطماطة',       mechant:'ombre',     ia:'difficile' },
  { id:9,  arene:'djerba',   lieu:'Djerba',             ar:'جربة',         mechant:'crabe',     ia:'difficile' },
  { id:10, arene:'ksar',     lieu:'Ksar Ouled Soltane', ar:'قصر أولاد سلطان', mechant:'fer',    ia:'difficile' },
];

/* ---------- les coups (frame data du cahier : démarrage / actif / récupération, en ticks) ----------
   g : garde qui bloque ('haut' = debout seulement, 'bas' = accroupi seulement, 'mid' = les deux)
   box : la hitbox [avant, bas, largeur, hauteur] depuis les pieds, du côté où le combattant regarde */
export const COUPS = {
  P:  { pose:'poing',  dem:5,  act:3, rec:10, deg:35,  hs:14, bs:9,  g:'mid',  box:[40, 220, 150, 70],  pousse:6,  annule:['P', 'F', 'spe'] },
  F:  { pose:'poing',  dem:10, act:4, rec:18, deg:70,  hs:20, bs:12, g:'mid',  box:[40, 200, 175, 90],  pousse:10, annule:['spe'] },
  K:  { pose:'pied',   dem:7,  act:3, rec:13, deg:45,  hs:16, bs:10, g:'mid',  box:[40, 120, 180, 90],  pousse:7,  annule:['spe'] },
  L:  { pose:'pied',   dem:14, act:4, rec:23, deg:85,  hs:22, bs:13, g:'mid',  box:[40, 180, 200, 100], pousse:12 },
  BP: { pose:'bas',    dem:5,  act:3, rec:11, deg:30,  hs:13, bs:8,  g:'bas',  box:[40, 40, 160, 70],   pousse:5,  annule:['spe'] },
  BL: { pose:'bas',    dem:12, act:3, rec:24, deg:65,  hs:0,  bs:12, g:'bas',  box:[40, 0, 210, 60],    pousse:6,  tombe:true },
  AF: { pose:'poing',  dem:18, act:3, rec:22, deg:80,  hs:22, bs:12, g:'haut', box:[40, 160, 170, 160], pousse:8 },   // overhead : bat la garde basse
  JK: { pose:'saut',   dem:5,  act:10, rec:4, deg:60,  hs:18, bs:10, g:'haut', box:[20, -40, 150, 140], pousse:6,  air:true },
  proj:  { pose:'lance', dem:16, act:1, rec:24, deg:75,  hs:18, bs:12, g:'mid', proj:true },
  ruee:  { pose:'pied',  dem:12, act:5, rec:20, deg:90,  hs:22, bs:14, g:'mid', box:[30, 100, 170, 160], pousse:14, avance:15 },
  antiair: { pose:'poing', dem:8, act:5, rec:26, deg:100, hs:24, bs:14, g:'mid', box:[10, 180, 140, 260], pousse:8, invul:8, tombe:true },
  super: { pose:'lance', dem:12, act:1, rec:40, deg:220, hs:40, bs:20, g:'mid', proj:true, cout:100, grand:true },
  T:     { pose:'poing', dem:5,  act:2, rec:25, deg:120, g:'proj', portee:150, tombe:true },
  arme:  { pose:'lance', dem:10, act:1, rec:30, deg:0, g:'mid' },
  datte:    { deg:26,  hs:10, bs:6,  g:'mid', pousse:3,  arme:true },
  roquette: { deg:190, hs:40, bs:18, g:'mid', pousse:14, arme:true, grand:true },
  jarre:    { deg:50,  hs:16, bs:8,  g:'mid', pousse:4,  arme:true },
  orage:    { deg:70,  hs:18, bs:10, g:'mid', pousse:5,  arme:true },
};

/* ---------- le hasard à graine (mulberry32), dans l'état : la simulation reste rejouable ---------- */
export function hasard(etat){ let a = etat.graine = (etat.graine + 0x6D2B79F5) | 0; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; }

function combattant(id, x, face){
  const c = PERSOS[id];
  return { id, x, y:0, vx:0, vy:0, face, pv:c.pv, pvMax:c.pv, jauge:0, st:'idle', t:0, coup:null, inst:0, touche:false,
    combo:0, recu:0, blocAccroupi:false, invul:0, hist:[], gagnes:0, aTouche:0, garde:false, serie:0, arme:null };
}

/* nouvelle partie : a et b sont des ids de PERSOS ; opts.graine, opts.rounds (2 par défaut), opts.vieInf (entraînement) */
export function nouvellePartie(a, b, opts = {}){
  const e = { tick:0, graine:(opts.graine | 0) || 12345, round:1, rounds:opts.rounds || 2, timer:ROUND_TICKS, phase:'pret', phaseT:90,
    f:[combattant(a, -300, 1), combattant(b, 300, -1)], proj:[], ev:[], gel:0, fin:null, vieInf:!!opts.vieInf, inst:1,
    armes:opts.armes || [true, true] };   // qui peut gagner une arme spéciale (dans l'aventure : seulement le joueur)
  return e;
}
function resetRound(e){
  for(const [i, f] of e.f.entries()){ Object.assign(f, { x:i ? 300 : -300, y:0, vx:0, vy:0, face:i ? -1 : 1, pv:f.pvMax, st:'idle', t:0, coup:null, touche:false, combo:0, recu:0, invul:0, hist:[], serie:0, arme:null }); }
  e.proj = []; e.timer = ROUND_TICKS; e.phase = 'pret'; e.phaseT = 90;
}

/* ---------- la reconnaissance des commandes : un historique des directions relatives (A avant, R arrière, B bas, H haut) ---------- */
function dirRel(m, face){ const g = m & B.G, d = m & B.D; let h = g && !d ? (face > 0 ? 'R' : 'A') : d && !g ? (face > 0 ? 'A' : 'R') : '';
  const v = m & B.BAS ? 'B' : m & B.H ? 'H' : ''; return v + h; }
function sequence(f, seq, fenetre = 18){   // les directions dans l'ordre, dans les 18 derniers ticks
  let k = seq.length - 1; for(let i = f.hist.length - 1; i >= 0 && f.hist.length - i <= fenetre && k >= 0; i--){ if(f.hist[i].includes(seq[k])) k--; }
  return k < 0;
}
const presse = (m, p, bt) => (m & bt) && !(p & bt);   // appuyé à ce tick

/* ---------- les états ---------- */
const libre = f => ['idle', 'marche', 'accroupi'].includes(f.st);
const enAir = f => f.y > 0 || f.st === 'saut';
function hurtbox(f){ const h = PERSOS[f.id].haut; if(f.st === 'accroupi' || (f.coup && COUPS[f.coup].pose === 'bas') || f.blocAccroupi && f.st === 'bloc') return [-55, 0, 110, Math.round(h * .6)];
  if(f.st === 'sol') return [-140, 0, 280, 70]; return [-55, f.y, 110, h]; }
function hitbox(f, o){ const c = COUPS[f.coup]; if(!c || !c.box) return null; const [av, bas, l, h] = c.box;
  const dir = f.coup === 'JK' && o ? (o.x >= f.x ? 1 : -1) : f.face;   // en l'air, le coup de pied part vers l'autre (même quand on vient de passer par-dessus)
  const x0 = dir > 0 ? av : -av - l; return [x0, f.y + bas, l, h]; }
const croise = (ax, a, bx, b) => a && b && ax + a[0] < bx + b[0] + b[2] && bx + b[0] < ax + a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

function lanceCoup(e, f, id){
  const c = COUPS[id]; if(c.cout){ if(f.jauge < c.cout) return false; f.jauge -= c.cout; }
  f.st = 'coup'; f.coup = id; f.t = 0; f.touche = false; f.inst = e.inst++; f.vx = 0;
  if(id === 'arme'){ f.armeTir = f.arme; f.arme = null; e.ev.push({ k:'armeTir', qui:e.f.indexOf(f), arme:f.armeTir }); }
  e.ev.push({ k:'coup', qui:e.f.indexOf(f), coup:id }); return true;
}
function choisitCoup(e, f, m, p){
  const auSol = f.y <= 0;
  if(presse(m, p, B.S) && f.arme && auSol) return 'arme';   // l'arme spéciale gagnée passe avant le reste
  if(presse(m, p, B.S)){   // bouton spécial simplifié (accessibilité du cahier) : même coût, mêmes fenêtres
    const o = e.f[1 - e.f.indexOf(f)], d = Math.abs(o.x - f.x);
    if(f.jauge >= 100) return 'super'; if(o.y > 60) return 'antiair'; return d > 420 ? 'proj' : 'ruee'; }
  if(!auSol){ if(presse(m, p, B.K) || presse(m, p, B.L) || presse(m, p, B.P) || presse(m, p, B.F)) return 'JK'; return null; }
  if((presse(m, p, B.F) && (m & B.L)) || (presse(m, p, B.L) && (m & B.F))){ if(f.jauge >= 100 && sequence(f, ['B', 'A', 'B', 'A'], 30)) return 'super'; }
  if(presse(m, p, B.P) && sequence(f, ['B', 'A'])) return e.proj.some(x => x.qui === e.f.indexOf(f)) ? 'P' : 'proj';
  if(presse(m, p, B.K) && sequence(f, ['B', 'R'])) return 'ruee';
  if(presse(m, p, B.F) && sequence(f, ['B', 'H'])) return 'antiair';
  if(presse(m, p, B.T)) return 'T';
  const d = dirRel(m, f.face);
  if(presse(m, p, B.L) && d.includes('B')) return 'BL';
  if(presse(m, p, B.P) && d.includes('B')) return 'BP';
  if(presse(m, p, B.F) && d === 'A') return 'AF';
  if(presse(m, p, B.P)) return 'P'; if(presse(m, p, B.F)) return 'F'; if(presse(m, p, B.K)) return 'K'; if(presse(m, p, B.L)) return 'L';
  return null;
}

/* ---------- un tick de simulation ----------
   entrees : [masque J1, masque J2] ; renvoie les événements du tick (pour les sons et les effets ; jamais l'inverse) */
export function pas(e, entrees, precedentes = [0, 0]){
  e.ev = [];
  if(e.phase === 'fin') return e.ev;
  if(e.phase === 'pret'){ if(--e.phaseT <= 0){ e.phase = 'combat'; e.ev.push({ k:'combat' }); } else { if(e.phaseT === 89) e.ev.push({ k:'round', n:e.round }); return e.ev; } }
  if(e.phase === 'ko'){ if(--e.phaseT <= 0) finRound(e); e.tick++; animeKO(e); return e.ev; }
  if(e.gel > 0){ e.gel--; e.tick++; return e.ev; }   // hitstop : les deux combattants figés, le temps de la partie aussi
  e.tick++;
  // 1. entrées et transitions
  e.f.forEach((f, i) => { const m = entrees[i] | 0, p = precedentes[i] | 0, o = e.f[1 - i];
    f.hist.push(dirRel(m, f.face)); if(f.hist.length > 30) f.hist.shift();
    f.t++; if(f.invul > 0) f.invul--;
    const c = PERSOS[f.id];
    switch(f.st){
      case 'idle': case 'marche': case 'accroupi': case 'bloc': {
        if(f.st === 'bloc' && f.t < f.bs) break;
        const id = choisitCoup(e, f, m, p); if(id){ if(id === 'T') tentePrise(e, f, o); else if(!lanceCoup(e, f, id)) {} ; break; }
        const d = dirRel(m, f.face);
        if(d.includes('H') && f.y <= 0){ f.st = 'saut'; f.t = 0; f.vy = SAUT * c.saut; f.vx = d.includes('A') ? SAUT_AVANT * f.face * c.vit : d.includes('R') ? -6 * f.face * c.vit : 0; e.ev.push({ k:'saut', qui:i }); break; }
        f.garde = !!(m & B.GARDE) || (d.includes('R') && procheDanger(e, f, o));
        if(d.includes('B')){ f.st = 'accroupi'; f.vx = 0; f.blocAccroupi = f.garde; break; }
        f.blocAccroupi = false;
        if(d.includes('A')){ f.st = 'marche'; f.vx = MARCHE * f.face * c.vit; }
        else if(d.includes('R')){ f.st = 'marche'; f.vx = -RECUL * f.face * c.vit; }
        else { f.st = 'idle'; f.vx = 0; }
        if(m & B.GARDE){ f.vx = 0; f.st = 'idle'; }
        break; }
      case 'saut': { if(f.t <= 5 && f.vx === 0 && f.y > 0){ const d = dirRel(m, f.face); if(d.includes('A')) f.vx = SAUT_AVANT * f.face * c.vit; else if(d.includes('R')) f.vx = -6 * f.face * c.vit; }   // haut puis côté presque en même temps : c'est un saut en avant
        if(f.coup == null){ const id = choisitCoup(e, f, m, p); if(id === 'JK'){ f.coup = 'JK'; f.t = 0; f.touche = false; f.inst = e.inst++; e.ev.push({ k:'coup', qui:i, coup:'JK' }); } } else { const c2 = COUPS.JK; if(f.t > c2.dem + c2.act + c2.rec) f.coup = null; } break; }
      case 'coup': { const c2 = COUPS[f.coup];
        if(c2.avance && f.t >= c2.dem && f.t < c2.dem + c2.act) f.vx = c2.avance * f.face * c.vit; else f.vx = 0;
        if(c2.proj && f.t === c2.dem) tire(e, f, i);
        if(f.coup === 'arme' && f.t === c2.dem) tireArme(e, f, i);
        // annulation vers un spécial sur touche confirmée (P > P > F > spécial)
        if(f.touche && c2.annule && f.t >= c2.dem){ const id = choisitCoup(e, f, m, p); if(id && (c2.annule.includes(id) || (c2.annule.includes('spe') && ['proj', 'ruee', 'antiair', 'super'].includes(id)))){ lanceCoup(e, f, id); break; } }
        if(f.t >= c2.dem + c2.act + c2.rec){ f.st = 'idle'; f.coup = null; }
        break; }
      case 'touche': case 'blocstun': if(f.t >= f.stun){ f.st = 'idle'; if(f.combo) { f.combo = 0; f.recu = 0; } } break;
      case 'prise': if(f.t >= 30){ f.st = 'idle'; f.coup = null; } break;
      case 'saisi': { const lui = e.f[f.par];
        if(f.t <= 8 && presse(m, p, B.T)){ f.st = 'idle'; lui.st = 'idle'; lui.coup = null; f.x -= 70 * f.face; lui.x -= 70 * lui.face; f.invul = 10; e.ev.push({ k:'contre', qui:i }); }
        else if(f.t >= 9) finitPrise(e, f);
        break; }
      case 'chute': break;
      case 'sol': if(f.t >= 40){ f.st = 'releve'; f.t = 0; f.invul = 24; f.combo = 0; f.recu = 0; } break;
      case 'releve': if(f.t >= 20){ f.st = 'idle'; } break;
    }
  });
  // orientation : chacun regarde l'autre, sauf pendant une action verrouillée
  e.f.forEach((f, i) => { const o = e.f[1 - i]; if(libre(f) && f.y <= 0 && Math.abs(o.x - f.x) > 4) f.face = o.x > f.x ? 1 : -1; });
  // 3. vitesse et gravité
  e.f.forEach(f => { f.x += f.vx;
    if(f.y > 0 || f.vy > 0 || f.st === 'saut' || f.st === 'chute'){ f.y += f.vy; f.vy -= GRAV;
      if(f.y <= 0){ f.y = 0; f.vy = 0; if(f.st === 'saut'){ f.st = 'idle'; f.coup = null; f.vx = 0; e.ev.push({ k:'atterrit', qui:e.f.indexOf(f) }); } else if(f.st === 'chute'){ f.st = 'sol'; f.t = 0; f.vx = 0; e.ev.push({ k:'sol', qui:e.f.indexOf(f) }); } } }
    if(['touche', 'blocstun'].includes(f.st)) f.vx *= 0.82; });
  // 4. bords et pushboxes (on ne se traverse pas au sol)
  e.f.forEach(f => { f.x = Math.max(-BORD, Math.min(BORD, f.x)); });
  const [a, b] = e.f, dx = b.x - a.x;
  if(Math.abs(dx) < ECART && a.y < PASSE && b.y < PASSE && a.st !== 'sol' && b.st !== 'sol'){
    const s = dx >= 0 ? 1 : -1, manque = ECART - Math.abs(dx); let da = manque / 2, db = manque / 2;
    if(a.x - s * da < -BORD || a.x - s * da > BORD){ db += da; da = 0; } if(b.x + s * db < -BORD || b.x + s * db > BORD){ da += db; db = 0; }
    a.x -= s * da; b.x += s * db; a.x = Math.max(-BORD, Math.min(BORD, a.x)); b.x = Math.max(-BORD, Math.min(BORD, b.x)); }
  // passer par-dessus l'autre (saut en avant) : on change de côté
  const cote = Math.sign(b.x - a.x) || e.cote || 1; if(e.cote && cote !== e.cote && (a.y > 0 || b.y > 0)){ const q = a.y > b.y ? 0 : 1; e.ev.push({ k:'pardessus', qui:q }); } e.cote = cote;
  // 5-7. touches : on les collecte toutes, puis on les applique ensemble (les échanges de coups sont possibles)
  const touches = [];
  e.f.forEach((f, i) => { const o = e.f[1 - i]; if(!f.coup || f.touche) return; const c2 = COUPS[f.coup];
    const actif = f.coup === 'JK' ? (f.t >= c2.dem && f.t < c2.dem + c2.act) : (f.st === 'coup' && f.t >= c2.dem && f.t < c2.dem + c2.act);
    if(!actif || !c2.box || o.invul > 0 || o.st === 'sol' || o.st === 'ko') return;
    if(croise(f.x, hitbox(f, o), o.x, hurtbox(o))) touches.push({ de:i, sur:1 - i, coup:f.coup, inst:f.inst }); });
  e.proj.forEach(pr => { const o = e.f[1 - pr.qui]; if(pr.mort || pr.retard > 0 || o.invul > 0 || o.st === 'sol' || o.st === 'ko') return;
    if(croise(pr.x, [-pr.r, pr.y - pr.r, pr.r * 2, pr.r * 2], o.x, hurtbox(o))){ touches.push({ de:pr.qui, sur:1 - pr.qui, coup:pr.coup, proj:pr }); } });
  for(const t of touches) applique(e, t);
  // les projectiles avancent ; deux projectiles qui se croisent s'annulent
  e.proj.forEach(pr => { if(pr.retard > 0){ if(--pr.retard === 0 && pr.suit){ pr.x = e.f[1 - pr.qui].x; e.ev.push({ k:'foudre', x:pr.x }); } return; }
    pr.x += pr.vx; if(pr.vy){ pr.y += pr.vy; if(pr.y <= 30){ pr.mort = true; e.ev.push({ k:'casse', x:pr.x }); } }
    pr.vie--; if(pr.vie <= 0 || Math.abs(pr.x) > BORD + 300) pr.mort = true; });
  for(const p1 of e.proj) for(const p2 of e.proj) if(p1 !== p2 && p1.qui !== p2.qui && !p1.mort && !p2.mort && !p1.arme && !p2.arme && !(p1.retard > 0) && !(p2.retard > 0) && Math.abs(p1.x - p2.x) < p1.r + p2.r){
    if(p1.grand && !p2.grand) { p2.mort = true; } else if(p2.grand && !p1.grand) { p1.mort = true; } else { p1.mort = p2.mort = true; } e.ev.push({ k:'annule', x:(p1.x + p2.x) / 2, y:p1.y }); }
  e.proj = e.proj.filter(p => !p.mort);
  // 8. le temps et le résultat
  if(e.vieInf) e.f.forEach(f => { if(f.st === 'idle' && f.pv < f.pvMax) f.pv = f.pvMax; f.jauge = Math.max(f.jauge, 100); });
  if(--e.timer <= 0 || e.f.some(f => f.pv <= 0)) koOuTemps(e);
  return e.ev;
}
function procheDanger(e, f, o){   // tenir « arrière » ne garde que si l'adversaire attaque (sinon on recule)
  return (o.st === 'coup' && Math.abs(o.x - f.x) < 420) || o.coup === 'JK' || e.proj.some(p => p.qui !== e.f.indexOf(f) && Math.abs(p.x - f.x) < 500);
}
function tire(e, f, i){
  const c = PERSOS[f.id], co = COUPS[f.coup];
  e.proj.push({ qui:i, coup:f.coup, x:f.x + f.face * 110, y:f.y + (co.grand ? 170 : 190), vx:f.face * (co.grand ? c.proj * 1.3 : c.proj), r:co.grand ? 90 : 42, vie:140, el:c.el, grand:!!co.grand });
  e.ev.push({ k:'tir', qui:i, grand:!!co.grand, el:c.el });
}
function tireArme(e, f, i){   // l'arme spéciale : des projectiles « arme » (ils passent à travers les boules d'énergie)
  const a = f.armeTir, o = e.f[1 - i], dir = o.x >= f.x ? 1 : -1, x0 = f.x + dir * 120, P = (q) => e.proj.push(Object.assign({ qui:i, arme:true, vie:140, vx:0, y:190 }, q));
  if(a === 'mitraillette') for(let k = 0; k < 8; k++) P({ coup:'datte', el:'datte', x:x0, y:f.y + 185 + (k % 2) * 14, vx:dir * 24, r:20, retard:1 + k * 5, vie:90 });
  else if(a === 'bazouka') P({ coup:'roquette', el:'roquette', x:x0, y:f.y + 180, vx:dir * 15, r:55, grand:true, retard:1 });
  else if(a === 'jarres') [0, -150, 150, -75, 75].forEach((d, k) => P({ coup:'jarre', el:'jarre', x:o.x + d, y:900, vy:-17, r:50, retard:1 + k * 9, vie:200 }));
  else for(let k = 0; k < 3; k++) P({ coup:'orage', el:'orage', x:o.x, y:170, r:85, retard:24 + k * 26, suit:true, vie:9 });
  f.armeTir = null; e.ev.push({ k:'tirArme', qui:i, arme:a });
}
function tentePrise(e, f, o){
  if(f.y > 0) return; const i = e.f.indexOf(f);
  f.st = 'coup'; f.coup = 'T'; f.t = 0; f.inst = e.inst++; e.ev.push({ k:'coup', qui:i, coup:'T' });
  if(Math.abs(o.x - f.x) < COUPS.T.portee && o.y <= 0 && !['touche', 'sol', 'releve', 'ko'].includes(o.st) && o.invul <= 0){
    // la projection bat la garde ; la cible est saisie 9 ticks et peut la contrer (bouton projection) pendant les 8 premiers
    o.st = 'saisi'; o.t = 0; o.par = i; o.coup = null; o.vx = 0; f.st = 'prise'; f.t = 0; f.vx = 0;
    e.ev.push({ k:'saisi', de:i, sur:1 - i }); return;
  }
}
function finitPrise(e, o){   // la projection aboutit
  const i = o.par, f = e.f[i], deg = Math.round(COUPS.T.deg * PERSOS[f.id].force);
  o.pv = Math.max(0, o.pv - deg); o.st = 'chute'; o.t = 0; o.vy = 12; o.y = 1; o.vx = f.face * 9;
  f.jauge = Math.min(100, f.jauge + 8); o.jauge = Math.min(100, o.jauge + 3);
  e.gel = 8; e.ev.push({ k:'prise', de:i, sur:e.f.indexOf(o), deg, x:o.x, y:150 });
}
function applique(e, t){
  const f = e.f[t.de], o = e.f[t.sur], c = COUPS[t.coup], perso = PERSOS[f.id];
  if(t.proj) t.proj.mort = true; else f.touche = true;
  // la garde : debout bloque haut et mid ; accroupi bloque bas et mid ; il faut regarder l'attaquant et pouvoir agir
  const peutBloquer = (libre(o) || o.st === 'bloc' || o.st === 'blocstun') && o.y <= 0 && o.garde;
  const accroupi = o.st === 'accroupi' || o.blocAccroupi;
  const bloque = peutBloquer && !c.arme && (c.g === 'mid' || (c.g === 'haut' && !accroupi) || (c.g === 'bas' && accroupi));
  const x = t.proj ? t.proj.x : (o.x + f.x) / 2, y = t.proj ? t.proj.y : 200;
  if(bloque){
    const chip = (t.proj || ['ruee', 'antiair', 'super'].includes(t.coup)) ? Math.round(c.deg * perso.force * 0.15) : 0;
    o.pv = Math.max(1, o.pv - chip);   // pas de KO sur garde
    o.st = 'blocstun'; o.t = 0; o.stun = c.bs; o.blocAccroupi = accroupi; o.vx = (t.proj ? Math.sign(t.proj.vx) : f.face) * (c.pousse || 8) * .9;
    f.jauge = Math.min(100, f.jauge + 2); e.gel = 4;
    e.ev.push({ k:'bloque', de:t.de, sur:t.sur, x, y, chip }); return;
  }
  // l'échelle des dégâts en combo : base × max(0,25 ; 0,85^(n-1))
  o.recu++; const n = o.recu;
  const deg = Math.round(c.deg * perso.force * Math.max(0.25, Math.pow(0.85, n - 1)));
  o.pv = Math.max(0, o.pv - deg);
  if(['touche', 'chute'].includes(o.st) || o.combo) o.combo++; else o.combo = 1;
  f.aTouche++; o.serie = 0;
  if(!c.arme){ f.serie = (f.serie || 0) + 1;   // 3 coups d'affilée sans en recevoir : une arme spéciale
    if(f.serie >= SERIE_ARME && !f.arme && (!e.armes || e.armes[t.de])){ f.arme = ARMES_IDS[Math.floor(hasard(e) * ARMES_IDS.length)]; f.serie = 0; e.ev.push({ k:'arme', qui:t.de, arme:f.arme }); } }
  f.jauge = Math.min(100, f.jauge + (f.st === 'super' ? 0 : 5)); o.jauge = Math.min(100, o.jauge + 3);
  const dir = t.proj ? Math.sign(t.proj.vx) : f.face;
  if(o.pv <= 0 || c.tombe || o.y > 0 || o.combo >= 12 || c.grand){ o.st = 'chute'; o.t = 0; o.vy = c.grand ? 16 : 11; o.y = Math.max(o.y, 1); o.vx = dir * (c.grand ? 10 : 7); }
  else { o.st = 'touche'; o.t = 0; o.stun = c.hs; o.vx = dir * (c.pousse || 8); }
  o.coup = null; o.garde = false;
  e.gel = Math.min(10, Math.max(4, Math.round(c.deg / 14)));
  e.ev.push({ k:'touche', de:t.de, sur:t.sur, coup:t.coup, deg, x, y, combo:o.combo, grand:!!c.grand, el:t.proj ? t.proj.el : null });
}
function koOuTemps(e){
  const [a, b] = e.f; let g;
  if(a.pv <= 0 && b.pv <= 0) g = -1;                    // double KO : round nul
  else if(a.pv <= 0) g = 1; else if(b.pv <= 0) g = 0;
  else g = a.pv === b.pv ? -2 : (a.pv > b.pv ? 0 : 1);  // temps écoulé : le plus de vie gagne ; égalité : round rejoué
  e.resultatRound = g; e.phase = 'ko'; e.phaseT = 150;
  e.f.forEach((f, i) => { if(f.pv <= 0){ f.st = f.y > 0 ? 'chute' : 'ko'; if(f.st === 'ko') f.t = 0; } else if(i === g){ f.st = 'gagne'; f.t = 0; f.vx = 0; f.coup = null; } });
  e.ev.push({ k:e.timer <= 0 ? 'temps' : 'ko', gagnant:g });
}
function animeKO(e){ e.f.forEach(f => { f.t++; if(f.y > 0 || f.vy > 0){ f.y += f.vy; f.vy -= GRAV; f.x += f.vx; if(f.y <= 0){ f.y = 0; f.vy = 0; f.vx = 0; if(f.pv <= 0) f.st = 'ko'; } } f.x = Math.max(-BORD, Math.min(BORD, f.x)); }); }
function finRound(e){
  const g = e.resultatRound;
  if(g >= 0) e.f[g].gagnes++;
  const champion = e.f.findIndex(f => f.gagnes >= e.rounds);
  if(champion >= 0){ e.phase = 'fin'; e.fin = { gagnant:champion, rounds:e.f.map(f => f.gagnes), vie:e.f[champion].pv / e.f[champion].pvMax }; e.ev.push({ k:'fin', gagnant:champion }); return; }
  if(g !== -2) e.round++;
  resetRound(e);
}

/* ---------- l'IA (machine à états + score d'utilité, cahier § 09) ----------
   Elle ne voit que ce qui est visible, avec un retard ; elle produit des masques de boutons comme un joueur. */
export const NIVEAUX = {
  facile:    { retard:30, rythme:18, erreur:0.4,  garde:0.15, combo:0.08, special:0.12, paresse:0.55 },
  normal:    { retard:20, rythme:10, erreur:0.26, garde:0.32, combo:0.3,  special:0.25, paresse:0.32 },
  difficile: { retard:15, rythme:9,  erreur:0.16, garde:0.42, combo:0.4,  special:0.28, paresse:0.18 },
  expert:    { retard:8,  rythme:8,  erreur:0.03, garde:0.62, combo:0.55, special:0.3,  paresse:0 },
};
export function nouvelleIA(niveau = 'normal'){ return { n:NIVEAUX[niveau] || NIVEAUX.normal, vu:[], plan:[], action:null, reste:0 }; }
export function ia(e, qui, cerveau){
  const n = cerveau.n, moi = e.f[qui], lui = e.f[1 - qui];
  // ce qu'elle « voit », avec un retard
  cerveau.vu.push({ x:lui.x, y:lui.y, st:lui.st, coup:lui.coup, t:lui.t, proj:e.proj.filter(p => p.qui !== qui).map(p => p.x) });
  if(cerveau.vu.length > n.retard) cerveau.vu.shift();
  const v = cerveau.vu[0], d = Math.abs(v.x - moi.x), devant = v.x > moi.x ? B.D : B.G, derriere = devant === B.D ? B.G : B.D;
  if(e.phase !== 'combat') return 0;
  if(cerveau.plan.length){ return cerveau.plan.shift(); }
  if(--cerveau.reste > 0 && cerveau.action) return cerveau.action;
  cerveau.reste = n.rythme + Math.floor(hasard(e) * n.rythme);
  const r = () => hasard(e);
  if(r() < n.paresse){ cerveau.action = 0; return 0; }   // les niveaux faciles soufflent souvent : l'enfant a le temps
  const menace = (v.st === 'coup' && d < 380) || v.proj.some(x => Math.abs(x - moi.x) < 520);
  // les actions possibles et leur score
  const choix = [];
  const ajoute = (s, f) => choix.push([s + r() * 0.3 - (r() < n.erreur ? 0.6 : 0), f]);
  ajoute(d > 360 ? 0.9 : 0.1, () => { cerveau.action = devant; });
  ajoute(d < 200 ? 0.5 : 0.05, () => { cerveau.action = derriere; cerveau.reste = 10; });
  ajoute(menace ? 0.4 + n.garde : 0.02, () => { cerveau.action = B.GARDE | (v.coup === 'BL' || v.coup === 'BP' ? B.BAS : 0); cerveau.reste = 14; });
  ajoute(d < 230 ? 0.75 : 0, () => { const c = r(); cerveau.plan = c < n.combo ? [B.P, 0, 0, 0, 0, 0, B.P, 0, 0, 0, 0, 0, 0, B.F, 0, 0, 0] : [[B.P], [B.K], [B.F], [B.L], [B.BAS | B.L], [B.BAS | B.P]][Math.floor(r() * 6)]; cerveau.action = 0; });
  ajoute(d > 420 && !e.proj.some(p => p.qui === qui) ? n.special + 0.2 : 0, () => { cerveau.plan = [B.BAS, B.BAS | devant, devant | B.P, 0]; cerveau.action = 0; });
  ajoute(v.y > 60 && d < 300 ? 0.5 + n.special : 0, () => { cerveau.plan = [B.BAS, B.BAS | B.H, B.H | B.F, 0]; cerveau.action = 0; });
  ajoute(moi.jauge >= 100 && d < 900 ? 0.6 + n.special : 0, () => { cerveau.plan = [B.S, 0]; cerveau.action = 0; });
  ajoute(moi.arme && moi.y <= 0 && !['sol', 'chute', 'releve'].includes(v.st) ? 0.55 + n.special : 0, () => { cerveau.plan = [B.S, 0]; cerveau.action = 0; });
  ajoute(d < 140 && v.st !== 'touche' ? 0.25 + n.combo * 0.3 : 0, () => { cerveau.plan = [B.T, 0]; cerveau.action = 0; });
  ajoute(d > 250 && d < 600 ? 0.18 : 0, () => { cerveau.action = B.H | devant; cerveau.reste = 4; cerveau.plan = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, B.K]; });
  ajoute(d >= 200 && d < 380 ? 0.35 : 0, () => { cerveau.plan = [B.BAS, B.BAS | derriere, derriere | B.K, 0]; cerveau.action = 0; });
  choix.sort((x, y) => y[0] - x[0]); choix[0][1]();
  return cerveau.plan.length ? cerveau.plan.shift() : cerveau.action;
}

/* ---------- l'empreinte de l'état (tests de déterminisme) ---------- */
export function empreinte(e){
  const s = JSON.stringify([e.tick, e.graine, e.round, e.timer, e.phase, e.f.map(f => [Math.round(f.x * 100), Math.round(f.y * 100), f.pv, f.jauge, f.st, f.t, f.coup, f.gagnes]), e.proj.map(p => [Math.round(p.x), p.qui])]);
  let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16);
}
/* les étoiles d'un monde gagné : 1 = gagné, 2 = sans perdre de round, 3 = et avec plus de la moitié de sa vie */
export function etoiles(fin, moi = 0){ if(!fin || fin.gagnant !== moi) return 0; let s = 1; if(fin.rounds[1 - moi] === 0) s++; if(s === 2 && fin.vie >= 0.5) s++; return s; }
