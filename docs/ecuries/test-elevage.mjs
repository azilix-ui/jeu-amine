// node docs/ecuries/test-elevage.mjs : l'éducation d'un poulain, jour après jour, jusqu'aux concours
import { POULAINS, ETAPES, ETAPE, age, possible, seance, monte, pretConcours, stats, taille, photoDe, CLUB_VENTE, PRESTIGE, AGE_JOURS, JOUR } from '../../essil/ecuries/elevage.js';
const ok = (c, m) => { if(!c){ console.log('✗', m); process.exitCode = 1; } else console.log('✓', m); };
const base = POULAINS[0]; let t = Date.UTC(2026, 11, 22, 10); const p = { age0:1, ne:t };
ok(possible(p, 'selle', t).includes('trop jeune'), 'un poulain d\'un an ne porte pas la selle');
ok(possible(p, 'main', t).startsWith('D\'abord'), 'marcher en main demande le licol');
ok(seance(p, 'licol', t).ok && !seance(p, 'licol', t).ok, 'une séance par jour et par étape');
let jours = 0;
while(!pretConcours(p) && jours < 60){ jours++; t += JOUR; for(const e of ETAPES) if(!possible(p, e.id, t)) seance(p, e.id, t); }
ok(pretConcours(p), `prêt pour les concours en ${jours} jours (âge ${age(p, t).toFixed(1)} ans)`);
ok(monte(p), 'on peut le monter');
ok(stats(base, p, t).every((v, i) => v <= base.s[i] && v >= 1), 'qualités entre 1 et le maximum de la race : ' + stats(base, p, t));
ok(taille(base, { age0:1, ne:t }, t) < base.t && taille(base, p, t) === base.t, 'il grandit');
ok(photoDe(base, { age0:1, ne:t }, t) === 'pou_pf_arabe' && photoDe(base, { age0:3, ne:t }, t) === 'jeu_pf_arabe', 'photo de poulain puis de jeune cheval');
const ids = [...CLUB_VENTE, ...PRESTIGE].map(h => h.id); ok(new Set(ids).size === ids.length, `${ids.length} chevaux à vendre, sans doublon`);
ok(Math.max(...PRESTIGE.map(h => h.prix)) >= 15000, 'certains sont très chers');
