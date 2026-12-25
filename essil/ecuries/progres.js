/* Les Écuries — le niveau de chaque cheval et les bêtises des poulains (25/12, demandé par Essil).
   - Chaque cheval a un niveau de 1 à 10 (h.xp) : les cours, les balades, les séances montées et les concours le font monter.
     Un cours fait aussi grandir la qualité travaillée (h.pts : vitesse, saut, dressage, endurance).
   - Un poulain se monte dès 3 ans, même s'il n'est pas fini de débourrer : il peut refuser, contourner l'obstacle, ruer,
     et parfois faire glisser sa cavalière dans le sable. Plus son niveau monte, plus c'est rare ; au niveau 9, c'est fini.
   Sans dessin : testé en Node (docs/ecuries/test-progres.mjs). */
export const NIV_MAX = 10, AGE_MONTE = 3;
export const TITRES = ['', 'Tout neuf', 'Il découvre', 'Il apprend', 'Il écoute', 'Débourré', 'Bien dressé', 'Sûr de lui', 'Confirmé', 'Un vrai pro', 'Champion'];
const pas = n => 20 + 10 * n;                                   // les points pour passer du niveau n au suivant : 30, 40, 50…
export const xpPour = n => { let x = 0; for(let i = 1; i < Math.min(NIV_MAX, n); i++) x += pas(i); return x; };
export function niveau(xp){ let n = 1; while(n < NIV_MAX && xp >= xpPour(n + 1)) n++; const a = xpPour(n); return { n, titre:TITRES[n], part:n >= NIV_MAX ? 1 : (xp - a) / pas(n), reste:n >= NIV_MAX ? 0 : xpPour(n + 1) - xp }; }
// le niveau de départ : un poulain part de 1 (+ 1 par étape montée déjà apprise), un adulte est déjà dressé
export const MONTEES = ['debourrage', 'allures', 'barres', 'pret'];
export function depart(def, apprises){ if(apprises != null) return 1 + Math.min(4, apprises); if(def && def.prestige) return 8;
  const t = def && def.s ? def.s.reduce((a, b) => a + b, 0) : 11; return Math.max(4, Math.min(7, 3 + Math.round((t - 8) / 2.5))); }
// ce que rapporte une séance : { xp, pts:[vitesse, saut, dressage, endurance] } ; même un cours raté apprend quelque chose
const SPE = { dres:[0, 0, 1, 0], saut:[0, 1, 0, 0], libre:[.3, 0, 0, .7], cso:[0, 1, 0, 0], hunter:[0, .6, .4, 0], cross:[.2, .3, 0, .5], course:[1, 0, 0, 0], western:[.6, 0, .4, 0], dressage:[0, 0, 1, 0], balade:[.3, 0, 0, .7], plage:[.3, 0, 0, .7] };
export function gainCours(cours, etoiles, temps = 0, tenus = 0){ const libre = cours === 'libre', et = Math.max(0, Math.min(3, etoiles)), k = libre ? Math.min(.12, temps / 900) : .05 + .05 * et;
  return { xp:(libre ? Math.max(3, Math.min(20, Math.round(temps / 9))) : 10 + 10 * et) + 3 * Math.min(3, tenus), pts:(SPE[cours] || SPE.libre).map(v => +(v * k).toFixed(3)) }; }
export function gainConcours(k, rang, elim){ return { xp:elim ? 5 : [30, 25, 20, 10][rang] || 10, pts:(SPE[k] || SPE.libre).map(v => +(v * (elim ? .02 : .1)).toFixed(3)) }; }
export const PTS_MAX = { adulte:1, poulain:2 };                 // ce que le travail peut ajouter à ses qualités de départ
export function ajoute(h, g, poulain){ const avant = niveau(h.xp || 0), m = PTS_MAX[poulain ? 'poulain' : 'adulte']; h.xp = Math.min(xpPour(NIV_MAX), (h.xp || 0) + g.xp);
  h.pts = (h.pts || [0, 0, 0, 0]).map((v, i) => +Math.min(m, v + g.pts[i]).toFixed(3)); return { avant, apres:niveau(h.xp) }; }
export const qualites = (s, pts) => pts ? s.map((v, i) => Math.max(v, Math.min(5, +(v + (pts[i] || 0)).toFixed(1)))) : s;

/* Les bêtises d'un poulain selon son niveau. refus : chance devant chaque obstacle (partagée entre s'arrêter et contourner) ;
   ruade : chance par seconde au trot et au galop ; chute : si on ne se tient pas ; max : le nombre de bêtises dans une séance.
   doux (cours et éducation) : pas d'élimination, et les bêtises ne coûtent pas d'étoile. En concours : de vrais points, mais jamais de chute. */
export function betises(n, { concours = false, petit = false } = {}){ if(n >= 9) return null; const k = (9 - n) / 8;
  return { refus:+(.06 + .36 * k).toFixed(3), ruade:+(.05 * k).toFixed(4), chute:concours || n >= 7 ? 0 : +(.35 + .45 * k).toFixed(2), chutesMax:petit ? 1 : 2, max:concours ? 2 : 3 + Math.round(4 * k), touches:petit ? 2 : 3, doux:!concours }; }
