/* Karhba 2 — le garage : 8 modèles inventés (aucune marque), leurs qualités, et les peintures.
   v = vitesse maximale, acc = accélération, vire = la voiture tourne vite, herbe = vitesse hors de la route, glisse = petit : elle glisse moins (1 = la voiture de la première Karhba).
   Les qualités s'équilibrent : on peut gagner tous les mondes avec chaque voiture (docs/karhba2/test-voitures.mjs).
   et = les étoiles qu'il faut pour l'ouvrir, moteur et klaxon = les sons, long = la longueur en mètres, feux = [écart, hauteur, recul] des feux arrière (en mètres). */
export const MODELES = [
  { id:'foulla', n:'Foulla', ar:'فُلَّة', t:'la petite ronde', dit:['La petite Foulla : elle se conduit toute seule, ou presque !', 'فُلَّة، الصَّغِيرَةُ اللَّطِيفَة'], v:.985, acc:1.15, vire:1.12, herbe:1, glisse:.85, et:0, moteur:'petite', klaxon:'klaxon', long:3.5, feux:[.62, .78, 1.62] },
  { id:'rih', n:'Rih', ar:'رِيح', t:'le coupé du vent', dit:['Rih, le vent : la sportive qui sait tout faire.', 'رِيح، سَرِيعَةٌ كَالرِّيح'], v:1.01, acc:1.05, vire:1, herbe:.95, glisse:1, et:0, moteur:'sport', klaxon:'klaxon', long:4.5, feux:[.66, .98, 2.02] },
  { id:'jmal', n:'Jmal', ar:'جَمَل', t:'le 4×4 du désert', dit:['Jmal, le chameau : il roule même dans le sable !', 'جَمَل، مَلِكُ الصَّحْرَاء'], v:.98, acc:1, vire:.94, herbe:1.45, glisse:.6, et:0, moteur:'diesel', klaxon:'grosklaxon', long:4.3, feux:[.72, .95, 2] },
  { id:'louage', n:'Louage', ar:'لِوَاج', t:'le taxi de la route', dit:['Le louage : Tunis, Sousse, Sfax, une place, une !', 'لِوَاج، تُونِس سُوسَة صْفَاقِس'], v:.99, acc:1.08, vire:.95, herbe:1.15, glisse:.8, et:0, moteur:'diesel', klaxon:'grosklaxon', long:4.8, fixe:true, feux:[.9, 1.02, 2.2] },
  { id:'jedda', n:'Jedda', ar:'جَدَّة', t:'la voiture de mamie', dit:['Jedda, la voiture de mamie : belle et bien élevée.', 'جَدَّة، سَيَّارَةُ الجَدَّةِ الجَمِيلَة'], v:.99, acc:1.05, vire:1.02, herbe:1.1, glisse:.7, et:8, moteur:'ancienne', klaxon:'vieuxklaxon', long:4.5, feux:[.75, .85, 2.15] },
  { id:'ramla', n:'Ramla', ar:'رَمْلَة', t:'le buggy des dunes', dit:['Ramla, le sable : le buggy qui saute les dunes !', 'رَمْلَة، تَقْفِزُ فَوْقَ الكُثْبَان'], v:1, acc:1.12, vire:1.08, herbe:1.35, glisse:.9, et:20, moteur:'petite', klaxon:'klaxon', long:3.8, feux:[.68, .95, 1.8] },
  { id:'barq', n:'Barq', ar:'بَرْق', t:'l\'éclair électrique', dit:['Barq, l\'éclair : elle démarre sans un bruit !', 'بَرْق، كَهْرَبَائِيَّةٌ وَسَرِيعَة'], v:1.01, acc:1.35, vire:1.02, herbe:.9, glisse:.9, et:32, moteur:'elec', klaxon:'klaxon', long:4.6, feux:[.72, .9, 2.15] },
  { id:'sqar', n:'Sqar', ar:'صَقْر', t:'le bolide', dit:['Sqar, le faucon : la plus rapide de Tunisie !', 'صَقْر، أَسْرَعُ سَيَّارَةٍ فِي تُونِس'], v:1.035, acc:1.15, vire:1.04, herbe:.85, glisse:1.1, et:45, moteur:'super', klaxon:'klaxon', long:4.5, feux:[.75, .78, 2.1] }
];
export const modele = id => MODELES.find(m => m.id === id) || MODELES[1];
/* les 6 premières couleurs sont aussi celles des pilotes du Grand Rallye */
export const PEINTURES = [
  { id:'rouge', n:'rouge chéchia', c:'#c8102e' }, { id:'bleu', n:'bleu Sidi Bou Saïd', c:'#1557d6' }, { id:'jaune', n:'jaune soleil', c:'#ffc21a' }, { id:'vert', n:'vert olivier', c:'#2f8f3e' }, { id:'blanc', n:'blanc jasmin', c:'#f3f3ee' }, { id:'violet', n:'violet bougainvillier', c:'#8a3fd0' },
  { id:'orange', n:'orange de Nabeul', c:'#ff7a14' }, { id:'turquoise', n:'turquoise de Djerba', c:'#16b8b0' }, { id:'rose', n:'rose du désert', c:'#ff6fa3' }, { id:'noir', n:'noir de nuit', c:'#16171c' } ];
export const peinture = id => PEINTURES.find(p => p.id === id) || PEINTURES[0];
/** les 4 jauges du garage, de 1 à 5 */
export const jauges = m => [['Vitesse', 1 + (m.v - .97) * 60], ['Départ', 1 + (m.acc - .95) * 10], ['Virages', 1 + (m.vire - .9) * 18], ['Hors route', 1 + (m.herbe - .8) * 6]].map(([n, x]) => [n, Math.max(1, Math.min(5, Math.round(x)))]);
