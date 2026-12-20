// node docs/ecuries/test-reprise.mjs : chaque reprise est continue (une figure part où finit la précédente) et varie
import { reprise, noteFigure } from '../../essil/ecuries/reprise.js';
let ok = 0, ko = 0; const vues = new Set();
for(let niv = 1; niv <= 3; niv++) for(let s = 0; s < 400; s++){
  const { moves } = reprise(niv, 'essai' + s); let fin = null, bad = '';
  moves.forEach((m, i) => { const deb = m.p ? m.p[0] : m.halt; if(fin && Math.hypot(deb[0] - fin[0], deb[1] - fin[1]) > 1.5) bad = `figure ${i} ${m.txt} : départ ${deb} ≠ ${fin}`;
    const pts = m.p || [m.halt]; pts.forEach(([x, z]) => { if(Math.abs(x) > 10 || z > 20 || z < -24) bad = `hors carrière ${x},${z} ${m.txt}`; }); fin = m.p ? m.p[m.p.length - 1] : m.halt; });
  if(bad){ ko++; if(ko < 5) console.log(niv, s, bad); } else ok++; vues.add(moves.map(m => m.txt).join('|'));
}
console.log('continues :', ok, 'cassées :', ko, '· reprises différentes :', vues.size);
console.log(reprise(2, 'Essil-2026-12-20-1').moves.map(m => m.txt).join('\n'));
console.log(noteFigure(.4, .6, 1), noteFigure(2, .6, .7));
if(ko) process.exit(1);
