/* Les 9 mondes d'après le palais (28 à 36 ; dans l'eau, le robot nage ; aussi pour les mondes à bassins : 10,14,18,20) se finissent-ils ? node docs/jasmin2-corps/test-mondes5.mjs [port] [mondes, ex. 28,31] [page] [jasmins]
   Un robot joue avec le vrai moteur de la page (step, collisions, ennemis, marée, vent, plateformes) : il garde une copie de la partie et essaie plusieurs gestes
   (courir, sauter court ou long, attendre, reculer), en repartant toujours de l'essai le plus avancé. Il doit aller du départ à la porte SANS perdre de vie ni bonus.
   Avec « jasmins » : il vérifie que chacun des 3 jasmins s'attrape (la recherche vise le jasmin). Il faut « php -S 127.0.0.1:8773 -t . ». */
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = process.argv[2] || 8773, L = (process.argv[3] || '28,29,30,31,32,33,34,35,36').split(',').map(Number), PAGE = process.argv[4] || 'legende-du-jasmin-2.html', GEMS = process.argv[5] === 'jasmins';
const nav = await chromium.launch(), p = await nav.newPage(), err = []; p.on('pageerror', e => err.push(e.message));
await p.addInitScript(() => localStorage.setItem('famille-joueur', JSON.stringify('Anis')));
await p.goto(`http://127.0.0.1:${PORT}/jeux/${PAGE}`); await p.waitForFunction(() => window.__jasmin); let rate = 0;
for(const n of L){
  const r = await p.evaluate(async ({ n, GEMS }) => {
    window.requestAnimationFrame = () => 0; const J = __jasmin, T = 32; prefs.sound = false; prefs.quiz = false; for(const k in sfx) sfx[k] = () => {};
    const cherche = (dep, but, limite) => {   // le meilleur d'abord : la distance qui reste, un peu le temps
      const GESTES = [['R', 0, 14], ['R', 26, 26], ['R', 60, 40], ['R', 6, 14], ['N', 0, 20], ['L', 0, 16], ['N', 60, 40], ['L', 50, 36]], MER = [['R', '', 16], ['R', 'A', 16], ['R', 'B', 16], ['R', 'A', 40], ['N', 'A', 22], ['N', 'B', 22], ['N', '', 24], ['L', '', 18], ['L', 'A', 24]], vus = new Set(), tas = []; let noeuds = 0, loin = 0, bloc = null;
      const cle = g => { const h = g.hero; return [Math.round(h.x / 12), Math.round(h.y / 14), Math.round(h.vx / 70), Math.round(h.vy / 160), h.ground ? 1 : 0, Math.floor(g.t / .5)].join(); };
      const pousse = (g, s) => { const k = cle(g); if(vus.has(k)) return; vus.add(k); const e = { g, s }; let i = tas.push(e) - 1; while(i){ const q = (i - 1) >> 1; if(tas[q].s <= e.s) break; tas[i] = tas[q]; i = q; } tas[i] = e; };
      const tire = () => { const a = tas[0], b = tas.pop(); if(tas.length){ let i = 0; for(;;){ let c = 2 * i + 1; if(c >= tas.length) break; if(c + 1 < tas.length && tas[c + 1].s < tas[c].s) c++; if(tas[c].s >= b.s) break; tas[i] = tas[c]; i = c; } tas[i] = b; } return a; };
      pousse(dep, 0);
      while(tas.length && noeuds < limite){ const { g } = tire(); noeuds++;
        for(const [d, geste, duree] of g.lv.tout || g.hero.swim ? MER : GESTES){ const nage = g.lv.tout || g.hero.swim, saut = nage ? 0 : geste; const c = structuredClone(g); J.G = c; keys.r = d === 'R'; keys.l = d === 'L'; keys.b = nage ? geste === 'B' : d === 'R'; keys.a = nage ? geste === 'A' : false; jumpPressed = false; if(saut){ if(!c.hero.ground && !c.hero.swim && c.hero.coyote <= 0) continue; J.setJump(true); }
          let mort = false; for(let i = 0; i < duree; i++){ if(saut && i === saut) keys.a = false; J.step(1 / 120); if(c.hero.dead || c.hero.inv > .3){ mort = true; break; } if(but.fini(c)) return { ok:true, g:c, noeuds, t:c.t }; }
          if(mort) continue; c.parts = []; c.texts = []; c.shots = []; const q = but.reste(c); if(c.hero.x > loin){ loin = c.hero.x; bloc = [Math.round(c.hero.x / T), Math.round(c.hero.y / T)]; } pousse(c, q + (c.t - dep.t) * 40); } }
      return { ok:false, noeuds, bloc }; };
    const g0 = newLevel(n); g0.hero.inv = 0; const porte = g0.ents.find(e => e.t === 'door'), boss = g0.ents.find(e => e.t === 'bossgate'), cible = boss ? boss.x + 4 * T : porte.x, W = g0.lv.W, E = { ennemis:g0.ents.filter(e => ['scorp', 'hog', 'bird', 'cactus'].includes(e.t)).length, pierres:g0.ents.filter(e => e.t === 'stone').length, jasmins:g0.ents.filter(e => e.t === 'gem').length, lanternes:g0.ents.filter(e => e.t === 'lamp').length, long:Math.round(cible / T) }; const pts = [];
    if(GEMS) for(const j of g0.ents.filter(e => e.t === 'gem')){ let r; for(const rec of [16, 10, 6, 4, 24]){ const d = structuredClone(g0), s = safeSpot(d.lv.G, Math.floor(j.x / T) - rec); d.hero.x = s.x; d.hero.y = s.y; d.hero.inv = 0; d.ents = d.ents.filter(e => !['scorp', 'hog'].includes(e.t) || Math.abs(e.x - s.x) > 90);
        r = cherche(d, { fini:c => c.gems.size > 0, reste:c => Math.abs(c.hero.x - j.x) + Math.max(0, c.hero.y - j.y - 30) * .4 }, 2500); if(r.ok) break; } pts.push([Math.round(j.x / T), r.ok ? 'ok' : 'NON ' + r.bloc]); }
    const r = GEMS ? { ok:pts.every(q => q[1] === 'ok'), noeuds:0 } : cherche(g0, { fini:c => c.hero.x > cible - 16 && c.hero.ground, reste:c => cible - c.hero.x }, 60000);
    return { ...E, ok:r.ok, noeuds:r.noeuds, secondes:r.t && Math.round(r.t), bloque:r.bloc, pts }; }, { n, GEMS });
  if(!r.ok) rate++; console.log(r.ok ? 'ok  ' : 'RATÉ', 'monde', n, JSON.stringify(r)); }
if(err.length) console.log('erreurs JS', [...new Set(err)]); await nav.close(); process.exit(rate || err.length ? 1 : 0);
