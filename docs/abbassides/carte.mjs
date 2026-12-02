// Fabrique la carte de l'empire (essil/abbassides/carte.js) : terres Natural Earth (domaine public, world-atlas), projection d3-geo.
// node docs/abbassides/carte.mjs  (dans un dossier où world-atlas, d3-geo, topojson-client sont installés)
import fs from 'fs'; import { createRequire } from 'module';
const require = createRequire(process.cwd() + '/');
const { geoConicConformal, geoPath } = require('d3-geo'); const { feature } = require('topojson-client');
const land = feature(require('world-atlas/land-50m.json'), 'land');
const W = 1000, H = 560;
const proj = geoConicConformal().parallels([25, 40]).rotate([-30, 0]).fitExtent([[0, 0], [W, H]], { type:'MultiPoint', coordinates:[[-10, 47], [72, 47], [-10, 12], [72, 12]] });
const clip = { type:'Polygon', coordinates:[[[-14, 9], [-14, 52], [80, 52], [80, 9], [-14, 9]]] };
proj.clipExtent([[-5, -5], [W + 5, H + 5]]); const path = geoPath(proj); const r = n => Math.round(n * 10) / 10;
const d = path(land).replace(/\d+\.\d+/g, m => r(+m));
const pt = (lo, la) => proj([lo, la]).map(r);
const villes = { 'La Mecque':[39.83, 21.42], 'Médine':[39.61, 24.47], 'Jérusalem':[35.23, 31.78], 'Damas':[36.29, 33.51], 'Bagdad':[44.36, 33.31], 'Le Caire':[31.24, 30.04], 'Cordoue':[-4.78, 37.89], 'Kairouan':[10.10, 35.68], 'Constantinople':[28.98, 41.01] };
const V = Object.fromEntries(Object.entries(villes).map(([k, [a, b]]) => [k, pt(a, b)]));
// l'empire vers 750 (contour simplifié, à la main) : Al-Andalus, Maghreb, Égypte, Arabie, Syrie, Irak, Perse, jusqu'à l'Indus
const zone = [[-9, 37], [-8.8, 42.5], [-4, 43.3], [0.5, 42.8], [3.2, 42], [-0.5, 38.5], [-2, 36.8], [10.5, 37.3], [11.2, 33], [20, 31], [30, 31.8], [34, 32.2], [35.8, 36.2], [37.5, 37.2], [41, 38.5], [44, 40.5], [48, 41.8], [50, 39], [54, 40.8], [59, 42.5], [67, 42.5], [71.5, 40.5], [71.5, 35.5], [70, 30], [68.5, 25], [66, 25], [62, 24.5], [57, 24], [55, 18], [52, 15.5], [45, 12.5], [43, 13], [39, 20], [35, 27], [33, 27], [32.6, 24], [30.5, 26], [26, 29], [19, 29.5], [11, 30.5], [3, 31.5], [-2, 31], [-9.5, 30], [-9.8, 31.5], [-9, 37]];
const dz = 'M' + zone.map(([a, b]) => pt(a, b).join(',')).join('L') + 'Z';
const etiq = { 'ARABIE':[44, 22.5], 'SYRIE':[38.5, 35], 'IRAK':[44.5, 31.2], 'PERSE':[56, 32], 'ÉGYPTE':[30, 28.2], 'MAGHREB':[2, 32], 'AL-ANDALUS':[-4, 39.5], 'EMPIRE BYZANTIN':[30, 39.2], 'ROYAUME DES FRANCS':[2.5, 46.8] };
const E = Object.fromEntries(Object.entries(etiq).map(([k, [a, b]]) => [k, pt(a, b)]));
const mers = { 'Mer Méditerranée':[18, 35.3], 'Mer Rouge':[38, 19], 'Golfe Persique':[51.5, 27.2], 'Mer Noire':[34, 43.3], 'Mer Caspienne':[50.8, 42.6] };
const M = Object.fromEntries(Object.entries(mers).map(([k, [a, b]]) => [k, pt(a, b)]));
const out = `/* Carte de l'empire arabo-musulman (fabriquée par docs/abbassides/carte.mjs ; terres : Natural Earth, domaine public) */\nwindow.CARTE_ABB = ${JSON.stringify({ W, H, terre:d, zone:dz, villes:V, regions:E, mers:M })};\n`;
fs.mkdirSync(process.argv[2], { recursive:true }); fs.writeFileSync(process.argv[2] + '/carte.js', out); console.log(out.length, V);
