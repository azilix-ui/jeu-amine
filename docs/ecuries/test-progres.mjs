// node docs/ecuries/test-progres.mjs : le niveau des chevaux et les bêtises des poulains
import { niveau, xpPour, depart, gainCours, gainConcours, ajoute, qualites, betises, NIV_MAX } from '../../essil/ecuries/progres.js';
import { POULAINS, PRESTIGE, CLUB_VENTE } from '../../essil/ecuries/elevage.js';
const ok = (c, m) => { if(!c){ console.log('✗', m); process.exitCode = 1; } else console.log('✓', m); };
ok(niveau(0).n === 1 && niveau(xpPour(5)).n === 5 && niveau(xpPour(5) - 1).n === 4 && niveau(1e9).n === NIV_MAX, 'les paliers');
ok(depart(null, 0) === 1 && depart(null, 4) === 5, 'un poulain part de 1, de 5 si toute son éducation montée est finie');
ok(PRESTIGE.every(h => depart(Object.assign({ prestige:true }, h)) === 8) && CLUB_VENTE.every(h => { const n = depart(h); return n >= 4 && n <= 7; }), 'les adultes sont déjà dressés');
const h = { xp:0 }; let n = 0; while(niveau(h.xp).n < 9 && n < 99){ ajoute(h, gainCours(n % 2 ? 'saut' : 'dres', 2), true); n++; }
ok(n >= 12 && n <= 22, `du niveau 1 au niveau 9 en ${n} cours à 2 étoiles`);
ok(gainCours('saut', 0).xp > 0, 'un cours raté apprend quand même quelque chose');
for(let i = 0; i < 200; i++) ajoute(h, gainCours('saut', 3), true);
ok(h.pts[1] === 2 && qualites(POULAINS[0].s, h.pts).every(v => v <= 5) && niveau(h.xp).n === 10, 'les qualités ont un plafond : ' + qualites(POULAINS[0].s, h.pts));
let p = 9; for(let i = 1; i < 9; i++){ const b = betises(i); ok(b.refus < p && b.refus <= .42 && b.doux, `niveau ${i} : refus ${Math.round(b.refus * 100)} %, une ruade toutes les ${Math.round(1 / b.ruade)} s, chute ${Math.round(b.chute * 100)} %`); p = b.refus; }
ok(betises(9) === null && betises(5, { concours:true }).chute === 0, 'au niveau 9 plus de bêtises ; jamais de chute en concours');
ok(gainConcours('cso', 0).xp > gainConcours('cso', 3).xp, 'une médaille rapporte plus');
