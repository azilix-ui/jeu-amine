// La réserve de grilles vérifiées de Gattous : node docs/gattous/genere.mjs  (réécrit jeux/gattous/reserve.js)
import { writeFileSync } from 'fs';
import { NIVEAUX, creuse, resout, compte } from '../../jeux/gattous/regles.js';
let s = 20261222; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const R = {};
for(const niv of NIVEAUX){ const S = new Set(); while(S.size < 6){ const g = creuse(resout(Array(niv.n ** 2).fill(0), rnd), niv, rnd); if(g && compte(g) === 1) S.add(g.join('')); } R[niv.id] = [...S]; }
writeFileSync(new URL('../../jeux/gattous/reserve.js', import.meta.url), '/* Fabriqué par docs/gattous/genere.mjs : 6 grilles vérifiées (une seule solution) par niveau, si la fabrication prend trop de temps. */\nexport const RESERVE = ' + JSON.stringify(R, null, 1) + ';\n');
