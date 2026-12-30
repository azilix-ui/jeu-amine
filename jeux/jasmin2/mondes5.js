/* La Légende du Jasmin : les 5 mondes d'après le palais (29/12, demande du papa : « 5 autres mondes tunisiens plus difficiles, plus d'obstacles et plus d'ennemis, fond dessiné »).
   Commun aux Jasmin 2, 3 et 4 (télé) : 28 Sousse, 29 Bou Hajla, 30 Sfax, 31 El Haouaria, 32 la Table de Jugurtha ; 30/12, trois de plus : 33 Gabès, 34 Korbous, 35 Chenini la nuit, puis 36 la mer de la Galite, tout sous l'eau (jasmin2/nage.js). La page prête ses outils (morceaux de niveau, dessin) ; ici, tout ce qui est propre à ces mondes.
   Fonds : jasmin/monde28..36.webp (docs/jasmin2-corps/mondes5.py). Test : node docs/jasmin2-corps/test-mondes5.mjs (un robot finit chaque monde). */
window.MONDES5 = (() => {
  'use strict';
  const GY = 12, T = 32;
  const mondes = [
    { name:'Sousse, la perle du Sahel', sub:'Le ribat, la plage et le port', img:'jasmin/monde28.webp', sky:['#58b4ec', '#fdf0d0'], ground:'#ecd6a2', ground2:'#cbb07a', edge:'#8a6a3a', top:'#f8ebc8', plat:'#2f78b8', haz:'#1fa0c4', mid:'#ecd6a2', mid2:'#cbb07a', music:{ bpm:126, root:62 } },
    { name:'Bou Hajla', sub:'Les cavaliers, les oliviers et les béliers', img:'jasmin/monde29.webp', sky:['#7cbcec', '#fdeabc'], ground:'#c99a5a', ground2:'#a2733c', edge:'#6e4a22', top:'#93a84e', plat:'#8a5a2e', haz:'#7a4a20', mid:'#c99a5a', mid2:'#a2733c', music:{ bpm:132, root:57 } },
    { name:'Les Remparts de Sfax', sub:'Ça glisse : l\'huile d\'olive a coulé !', img:'jasmin/monde30.webp', sky:['#6ab4e4', '#fdeccb'], ground:'#dcb878', ground2:'#b48e50', edge:'#7a5a2a', top:'#b9b43c', plat:'#6a5a2a', haz:'#2a86b0', mid:'#dcb878', mid2:'#b48e50', ice:true, music:{ bpm:128, root:59 } },
    { name:'Les Grottes d\'El Haouaria', sub:'Le noir, les faucons et la mer profonde', img:'jasmin/monde31.webp', sky:['#5aa6e0', '#fbe6c0'], ground:'#c98f52', ground2:'#96622e', edge:'#5e3a18', top:'#7f9e48', plat:'#7a4a22', haz:'#1a6ea8', mid:'#c98f52', mid2:'#96622e', music:{ bpm:120, root:55 } },
    { name:'La Table de Jugurtha', sub:'La montagne, le vent… et le Scorpion', img:'jasmin/monde32.webp', sky:['#6a9ed8', '#fbe0b4'], ground:'#b98a62', ground2:'#8a5e3e', edge:'#553622', top:'#a5a84a', plat:'#6e5038', haz:'#4a3424', mid:'#b98a62', mid2:'#8a5e3e', music:{ bpm:136, root:53 } },
    { name:'L\'Oasis de Gabès', sub:'Les palmiers au bord de la mer', img:'jasmin/monde33.webp', sky:['#6cc0ea', '#fdf0cc'], ground:'#c8a064', ground2:'#9a7440', edge:'#62461f', top:'#86ac48', plat:'#7a5426', haz:'#2592b4', mid:'#c8a064', mid2:'#9a7440', music:{ bpm:130, root:60 } },
    { name:'Les Sources de Korbous', sub:'La vapeur qui jaillit et la mer', img:'jasmin/monde34.webp', sky:['#62b0e6', '#fdeed2'], ground:'#d09a68', ground2:'#a06a3e', edge:'#663e20', top:'#8aa650', plat:'#7a4e2a', haz:'#1f7fae', mid:'#d09a68', mid2:'#a06a3e', music:{ bpm:134, root:58 } },
    { name:'Chenini, la nuit', sub:'Les pierres de lune et les chacals', img:'jasmin/monde35.webp', sky:['#141c48', '#3c4a86'], ground:'#86769a', ground2:'#5e5074', edge:'#2e2546', top:'#b3a6cc', plat:'#a894cc', haz:'#241c3e', mid:'#86769a', mid2:'#5e5074', music:{ bpm:124, root:52 } },
    { name:'La mer de la Galite', sub:'Tout sous l\'eau : nage, plonge et bondis !', img:'jasmin/monde36.webp', sky:['#7cc6f0', '#2aa4c8'], ground:'#a08e92', ground2:'#6e5c66', edge:'#3a2c34', top:'#efdca4', plat:'#7a5a3a', haz:'#1a6ea8', mid:'#86716a', mid2:'#5c4a4c', music:{ bpm:112, root:57 } }
  ];
  const recits = [
    "Le Scorpion d'Or s'est échappé du palais avec quinze jasmins ! À Sousse, la mer monte entre les parasols, et des boulets roulent dans l'escalier du ribat. Saute au bon moment !",
    "À Bou Hajla, près de Kairouan, c'est la fête des cavaliers ! Mais les béliers se sont échappés : quand l'un d'eux te voit, il fonce. Saute-lui par-dessus… ou sur le dos.",
    "À Sfax, des jarres d'huile d'olive se sont renversées sur les remparts : tout glisse ! Prends ton élan avec prudence, et ne reste pas sous les jarres qui tombent.",
    "À El Haouaria, les Romains taillaient la pierre dans de grandes grottes au bord de la mer. Traverse le noir, plonge, et méfie-toi des faucons à la sortie.",
    "Tout en haut de la Table de Jugurtha, le Scorpion d'Or t'attend. Le vent souffle, les sangliers chargent et les pierres tombent : prends ton temps, et courage !",
    "En s'enfuyant, le Scorpion a laissé s'envoler neuf jasmins ! À Gabès, l'oasis touche la mer, et la marée est la plus forte de toute la Tunisie. Gare aux varans, et aux dattes qui tombent !",
    "À Korbous, l'eau sort de la montagne brûlante, et la vapeur jaillit entre les rochers. Quand ça siffle, arrête-toi… puis passe dès qu'elle retombe !",
    "La nuit, à Chenini, le vieux village de pierre dort sous les étoiles. Les pierres de lune apparaissent et disparaissent, et les chacals foncent quand ils te voient. Voilà les trois derniers jasmins !",
    "Plouf ! Trois jasmins sont tombés de la barque du Scorpion, près de l'île de la Galite. Enfile ta combinaison : ici, tout se passe dans l'eau. Nage, plonge, bondis comme un dauphin, et méfie-toi des requins et des méduses !"
  ];
  const boulet = { skin:'boulet', vit:88 }, belier = { skin:'belier', vit:62, charge:true, w:38, h:30 }, sanglier = { skin:'sanglier', vit:66, charge:true, w:38, h:28 }, varan = { skin:'varan', vit:60, charge:true, w:42, h:22 }, chacal = { skin:'chacal', vit:72, charge:true, w:38, h:28 };
  /* ---------- les niveaux ---------- */
  const bati = {
    28(k){ const { M, e, gem, sign, hid, warpIn, warpOut, ivre, boat, deco } = k;   // Sousse : la plage, l'escalier du ribat, la marina
      sign(3, 'Attends que la mer redescende !'); M.flat(12, { coins:5 }); hid(-4);
      M.blocks('bpSb', 9); e('scorp', -2); e('scorp', -5); M.tide(6); M.flat(5); e('bird', 2, GY - 5); M.tide(7); M.flat(6, { coins:4 }); e('scorp', -2);
      boat(11, 6); e('bird', -5, GY - 5); M.flat(6, { coins:3 }); e('hog', -2); M.check(); M.flat(4);
      M.stairs(4); M.step(4, 7, { coins:4 }); e('scorp', -2, GY - 5, boulet); M.mover(7, GY - 5, 4, 'y', true); M.step(7, 7, { coins:4 }); e('scorp', -2, GY - 8, boulet); gem(-4, GY - 12 + 1); M.gap(4, true); M.step(7, 7); e('scorp', -2, GY - 8, boulet); M.stairs(7, -1);
      M.check(); M.flat(9, { coins:4 }); warpIn(-3); e('scorp', -6); M.fragile(7); M.flat(5); ivre(-2); M.spikes(11); e('bird', -5, GY - 5);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 2, 'f'], [9, GY - 7, 2], [13, GY - 4, 2, 'f']], 16, true); e('bird', -4, GY - 8); M.flat(6); e('scorp', 4); e('scorp', 2);
      M.blocks('cpc', 8); e('hog', -2); M.secret(); e('bird', 3, GY - 6); M.check(); M.flat(9, { coins:4 }); warpOut(-3);
      boat(10, 5); e('bird', -5, GY - 6); M.step(1, 3); boat(10, 5); M.flat(5); e('scorp', -2); M.tide(7); gem(-4, GY); M.flat(4); M.tide(7); e('bird', -4, GY - 4); M.flat(6, { coins:3 }); ivre(-2);
      M.check(); M.spikes(10); M.mover(11, GY - 3, 6, 'x', true); e('bird', -6, GY - 6); M.flat(7, { coins:3 }); e('scorp', 5); e('scorp', 3); hid(-3); M.spring(); M.flat(5);
      M.blocks('S', 6); e('hog', -2); M.spikes(13); M.gap(5, true); M.flat(5); deco(-2, 'jar'); M.door(); },
    29(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, deco } = k;   // Bou Hajla : la plaine, les béliers qui chargent, la charrette de foin
      sign(3, 'Les béliers foncent !'); M.flat(14, { coins:6 }); hid(-5); e('scorp', -2, GY - 1, belier);
      M.blocks('bpSb', 9); e('cactus', -2); M.gap(4); M.flat(9, { coins:4 }); e('scorp', -2, GY - 1, belier); M.spikes(10); e('bird', -5, GY - 5); M.flat(5); e('cactus', -2);
      M.mover(12, GY - 2, 7, 'x', true); e('bird', -6, GY - 6); M.flat(6, { coins:3 }); M.check(); M.flat(10, { coins:4 }); stone(-5); e('scorp', -2, GY - 1, belier);
      M.step(2, 5, { coins:3 }); M.step(4, 6); e('hog', -2, GY - 5); M.gap(5); M.step(4, 5); e('bird', -4, GY - 9); M.gap(4); M.step(5, 6, { coins:3 }); gem(-3, GY - 9); e('cactus', -2, GY - 6); M.stairs(5, -1);
      M.flat(12, { coins:5 }); e('scorp', -3, GY - 1, belier); e('scorp', -6, GY - 1, belier); M.check(); M.flat(8); warpIn(-3); M.fragile(6); M.flat(4); e('cactus', -1);
      M.plats([[1, GY - 3, 2], [5, GY - 6, 2], [9, GY - 8, 2, 'f'], [13, GY - 6, 2], [17, GY - 3, 2, 'f']], 20, true); gem(-10.5, GY - 11); e('bird', -10, GY - 5); M.flat(7); e('hog', -2);
      M.blocks('cpc', 8); e('scorp', -2, GY - 1, belier); M.secret(); M.check(); M.flat(9, { coins:4 }); warpOut(-4); stone(-7); M.flat(9); stone(-7); stone(-3);
      M.spikes(10); e('bird', -5, GY - 5); M.mover(12, GY - 3, 7, 'x', true); M.flat(5); e('cactus', -1); M.gap(5); M.flat(12, { coins:5 }); e('scorp', -2, GY - 1, belier); e('scorp', -5, GY - 1, belier); hid(-7);
      M.check(); M.spring(); M.flat(5); M.blocks('S', 6); M.spikes(13); M.gap(5); M.flat(9); e('scorp', -2, GY - 1, belier); deco(-7, 'jar'); M.door(); },
    30(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, boat, deco } = k;   // Sfax : l'huile qui glisse, le chemin de ronde, les jarres, le port
      sign(3, 'Doucement : ça glisse !'); M.flat(14, { coins:6 }); hid(-5); e('scorp', -2);
      M.blocks('bpSb', 9); e('scorp', -2); M.gap(3, true); M.flat(8, { coins:3 }); stone(-4); M.gap(3, true); M.flat(7); ivre(-2);
      M.stairs(5); M.step(5, 9, { coins:4 }); e('scorp', -2, GY - 6); M.gap(3, true); M.step(5, 8); stone(-4); e('bird', -4, GY - 10); M.gap(4, true); M.step(5, 9, { coins:4 }); gem(-4, GY - 10); e('scorp', -2, GY - 6); e('scorp', -5, GY - 6); M.stairs(5, -1);
      M.check(); M.flat(9, { coins:4 }); warpIn(-3); boat(11, 6); e('bird', -5, GY - 5); M.flat(6); e('hog', -2); boat(11, 6); e('bird', -5, GY - 5); M.flat(7, { coins:3 }); stone(-3);
      M.fragile(6); M.flat(5); e('scorp', -2); M.fragile(6, GY - 1); M.flat(6); ivre(-2); M.spikes(11); e('bird', -5, GY - 5); M.check(); M.flat(6);
      M.plats([[1, GY - 3, 3], [6, GY - 5, 3], [11, GY - 7, 3], [16, GY - 5, 3]], 20, true); gem(-8, GY - 10); e('bird', -6, GY - 8); M.flat(7); e('scorp', -2);
      M.blocks('cpc', 8); e('hog', -2); M.secret(); e('bird', 3, GY - 6); M.check(); M.flat(10, { coins:4 }); warpOut(-4); stone(-7); M.flat(8); stone(-6); stone(-2);
      M.mover(11, GY - 3, 6, 'x', true); M.step(2, 7, { coins:3 }); e('scorp', -2, GY - 3); M.mover(7, GY - 3, 5, 'y', true); M.step(6, 7); e('scorp', -2, GY - 7); M.stairs(6, -1); M.flat(6); hid(-3); ivre(-2);
      M.check(); M.spring(); M.flat(5); M.blocks('S', 6); e('scorp', -2); M.spikes(13); M.gap(4, true); M.flat(7); stone(-3); deco(-1, 'jar'); M.door(); },
    31(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, coral, coins, deco } = k, nuit = { skin:'chauve' }, eau = { skin:'poulpeA' }, poisson = { skin:'poissonA' };   // El Haouaria : trois grottes, deux plongées, les faucons
      sign(3, 'Dans le noir, reste près des torches'); M.flat(11, { coins:5 }); hid(-4); e('bird', -2, GY - 5);
      M.roof(40); M.flat(8, { coins:4 }); e('scorp', -2); M.gap(3); M.flat(6); e('bird', -3, GY - 2, nuit); M.spikes(10); M.gap(3); M.flat(10, { coins:4 }); e('hog', -2); e('bird', -6, GY - 3, nuit);
      M.flat(5); M.check(); M.step(3, 5); M.step(4, 4);
      M.sea(28); coral(-24, 11); coral(-18, 10); coral(-11, 12); coral(-6, 10); coins(k.x - 22, 12, 3, true); coins(k.x - 15, 12, 3, false); gem(-14, 13); e('bird', -21, 11, eau); e('bird', -15, 10, poisson); e('bird', -9, 11, eau); e('bird', -3, 11, poisson);
      M.step(4, 5); e('bird', -2, GY - 8); M.stairs(4, -1); M.check(); M.flat(8, { coins:4 }); warpIn(-3); e('scorp', -5);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 2, 'f'], [9, GY - 7, 2], [13, GY - 9, 2, 'f'], [17, GY - 6, 2]], 20, true); gem(-6.5, GY - 11); e('bird', -13, GY - 9); e('bird', -4, GY - 9); M.flat(6);
      M.roof(47); M.flat(7); e('bird', -4, GY - 3, nuit); M.fragile(5, GY, false); M.flat(7, { coins:3 }); e('scorp', -2); M.gap(4); M.flat(7); e('bird', -4, GY - 3, nuit); M.spikes(10); M.gap(3); M.flat(4); e('hog', -1);
      M.flat(6); M.check(); M.blocks('cpc', 8); e('scorp', -2); M.secret(); e('bird', 3, GY - 6); M.flat(11, { coins:4 }); warpOut(-6); stone(-3); M.step(4, 5);
      M.sea(24); coral(-20, 10); coral(-13, 11); coral(-7, 10); coins(k.x - 18, 12, 4, true); e('bird', -17, 11, eau); e('bird', -10, 10, eau); e('bird', -4, 11, poisson);
      M.step(4, 5); M.stairs(4, -1); M.check(); M.flat(6); ivre(-2); M.mover(12, GY - 3, 7, 'x', true); e('bird', -6, GY - 6); M.flat(10); stone(-6); e('scorp', -2);
      M.roof(30); M.flat(8, { coins:3 }); e('bird', -3, GY - 3, nuit); M.gap(4); M.flat(7); e('scorp', -2); e('bird', -4, GY - 3, nuit); M.spikes(11);
      M.flat(5); hid(-2); M.spring(); M.flat(5); M.blocks('S', 6); M.gap(5, true); M.flat(5); deco(-3, 'column'); M.door(); },
    32(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, ground, set, ent } = k;   // la Table de Jugurtha : le vent, l'ascension, puis la revanche du Scorpion d'Or
      sign(3, 'Quand le vent souffle, attends !'); M.flat(12, { coins:5 }); hid(-4); e('scorp', -2, GY - 1, sanglier);
      M.blocks('bpSb', 9); e('hog', -2); M.gap(4); M.flat(9, { coins:4 }); e('scorp', -2, GY - 1, sanglier); stone(-6); M.spikes(10); e('bird', -5, GY - 5); M.gap(4); M.flat(6); ivre(-2);
      M.stairs(3); M.step(3, 7, { coins:3 }); e('scorp', -2, GY - 4, sanglier); M.mover(7, GY - 4, 4, 'y', true); M.step(6, 7); stone(-3); M.gap(4, true); M.step(6, 7, { coins:3 }); e('hog', -2, GY - 7); gem(-4, GY - 11); M.stairs(6, -1);
      M.check(); M.flat(9, { coins:4 }); warpIn(-3); M.fragile(7); M.flat(9); e('scorp', -2, GY - 1, sanglier); stone(-6);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 2, 'f'], [9, GY - 7, 3], [14, GY - 9, 2, 'f'], [18, GY - 6, 2]], 21, true); gem(-6.5, GY - 11); e('bird', -14, GY - 10); e('bird', -5, GY - 9); M.flat(6); e('hog', -2);
      M.check(); M.flat(4); M.mover(11, GY - 3, 6, 'x', true); e('bird', -6, GY - 6); M.step(2, 6, { coins:3 }); M.gap(4, true); M.step(4, 8); e('scorp', -2, GY - 5, sanglier); stone(-5); M.mover(7, GY - 5, 4, 'y', true); M.step(7, 8, { coins:4 }); e('scorp', -2, GY - 8, sanglier); M.stairs(7, -1);
      M.check(); M.blocks('cpc', 8); e('cactus', -2); M.secret(); e('bird', 3, GY - 6); M.flat(8, { coins:4 }); warpOut(-4); M.spikes(13); e('bird', -7, GY - 5); M.gap(5, true); M.flat(10, { coins:4 }); e('scorp', -2, GY - 1, sanglier); e('scorp', -5, GY - 1, sanglier); hid(-7);
      M.fragile(5); M.flat(4); ivre(-1); M.fragile(5); M.flat(6); M.spring(); M.blocks('pS', 7); M.check(); M.flat(4);
      const a0 = k.x; ground(a0, 30); for(let y = 0; y < GY; y++){ set(a0, y, 'B'); set(a0 + 29, y, 'B'); } for(let y = GY - 4; y < GY; y++) set(a0, y, ' ');
      ent('bossgate', a0, GY - 1); ent('boss', a0 + 20, GY - 1, { ax0:(a0 + 1) * T, ax1:(a0 + 29) * T, hp:4 }); k.x = a0 + 30; M.door(); },
    33(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, boat, deco } = k;   // Gabès : la grande marée, les palmiers, les varans, les régimes de dattes
      sign(3, 'Ici, la mer monte très haut !'); M.flat(13, { coins:5 }); hid(-5); e('scorp', -2);
      M.blocks('bpSb', 9); e('scorp', -2, GY - 1, varan); M.tide(7); M.flat(5); e('bird', 2, GY - 5); M.tide(7); M.flat(5); e('hog', -1); M.tide(7); M.flat(9, { coins:4 }); stone(-6); stone(-2);
      M.check(); M.flat(11, { coins:4 }); e('scorp', -2, GY - 1, varan);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 2, 'f'], [9, GY - 7, 3], [14, GY - 9, 2, 'f'], [18, GY - 6, 2]], 21, true); gem(-6.5, GY - 11); e('bird', -14, GY - 10); e('bird', -5, GY - 9); M.flat(6); e('scorp', -2);
      boat(11, 6); e('bird', -5, GY - 5); M.flat(6); ivre(-2); boat(11, 6); e('bird', -5, GY - 5); M.check(); M.flat(12, { coins:4 }); warpIn(-6); e('scorp', -2, GY - 1, varan);
      M.stairs(4); M.step(4, 8, { coins:4 }); e('scorp', -2, GY - 5, varan); M.mover(11, GY - 5, 6, 'x', true); M.step(4, 8); e('hog', -2, GY - 5); e('bird', -6, GY - 9); M.gap(5, true); M.step(5, 7, { coins:3 }); gem(-3, GY - 10); e('scorp', -2, GY - 6); M.stairs(5, -1);
      M.flat(4); M.tide(8); M.flat(5); e('scorp', -2); M.tide(8); M.check(); M.flat(10, { coins:3 }); stone(-5); e('scorp', -2, GY - 1, varan);
      M.blocks('cpc', 8); e('hog', -2); M.secret(); e('bird', 3, GY - 6); M.flat(8, { coins:4 }); warpOut(-3); M.spikes(13); e('bird', -7, GY - 5); M.fragile(7); M.check(); M.flat(11); stone(-6); e('scorp', -2, GY - 1, varan);
      M.mover(12, GY - 3, 7, 'x', true); e('bird', -6, GY - 6); M.flat(11, { coins:4 }); e('scorp', -2, GY - 1, varan); e('scorp', -5, GY - 1, varan); hid(-7); M.tide(9); M.flat(6); ivre(-1); M.spring(); M.flat(5);
      M.blocks('S', 6); M.tide(9); e('bird', -4, GY - 4); M.flat(6); deco(-3, 'jar'); M.door(); },
    34(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, boat, coral, coins, deco } = k, jet = (dx, ph = 0, h = 0) => e('geyser', dx, GY - 1 - h, { ph }), eau = { skin:'poulpeA' }, poisson = { skin:'poissonA' };   // Korbous : les jets de vapeur, la falaise, la mer
      sign(3, 'Attends que la vapeur retombe !'); M.flat(15, { coins:5 }); hid(-7); jet(-3);
      M.blocks('bpSb', 9); e('scorp', -2); M.flat(10, { coins:4 }); jet(-7, .5); jet(-3, 1.7); M.gap(4, true); M.flat(9); e('scorp', -2, GY - 1, sanglier);
      M.step(2, 7); jet(-3, .9, 2); M.step(4, 7, { coins:4 }); e('scorp', -2, GY - 5); M.gap(4, true); M.step(4, 10); jet(-7, 0, 4); jet(-3, 1.6, 4); e('bird', -5, GY - 9); M.stairs(4, -1);
      M.check(); M.flat(12, { coins:4 }); warpIn(-6); e('scorp', -2, GY - 1, sanglier); M.fragile(7); M.flat(6); ivre(-2); M.step(3, 5); M.step(4, 4);
      M.sea(27); coral(-23, 11); coral(-16, 10); coral(-9, 12); coral(-5, 10); coins(k.x - 21, 12, 4, true); coins(k.x - 14, 12, 3, false); gem(-12, 13); e('bird', -20, 11, eau); e('bird', -13, 10, poisson); e('bird', -7, 11, eau); e('bird', -2, 11, poisson);
      M.step(4, 7); jet(-3, .4, 4); M.stairs(4, -1); M.check(); M.flat(9, { coins:4 }); e('scorp', -2, GY - 1, sanglier);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 2, 'f'], [9, GY - 7, 2], [13, GY - 9, 2, 'f'], [17, GY - 6, 2]], 20, true); gem(-6.5, GY - 11); e('bird', -13, GY - 9); e('bird', -4, GY - 9); M.flat(6); e('hog', -2);
      boat(11, 6); e('bird', -5, GY - 5); M.flat(12); jet(-9, .3); jet(-5, 1.5); e('scorp', -2); boat(11, 6); e('bird', -5, GY - 5); M.check(); M.flat(9, { coins:3 }); e('scorp', -2, GY - 1, sanglier);
      M.blocks('cpc', 8); e('hog', -2); M.secret(); e('bird', 3, GY - 6); M.flat(8, { coins:4 }); warpOut(-3); M.spikes(11); e('bird', -5, GY - 5); M.mover(7, GY - 3, 5, 'y', true); M.step(6, 10, { coins:4 }); jet(-6, 1, 6); e('scorp', -2, GY - 7, sanglier); M.gap(5, true); M.step(6, 8); stone(-4); e('scorp', -2, GY - 7); M.stairs(6, -1);
      M.check(); M.flat(16, { coins:4 }); jet(-11, 0); jet(-7, 1.2); jet(-3, 2.4); M.spring(); M.flat(5); hid(-2); M.blocks('S', 6); e('scorp', -2, GY - 1, sanglier); M.spikes(13); M.gap(5, true); M.flat(7); jet(-4, .8); deco(-1, 'jar'); M.door(); },
    35(k){ const { M, e, gem, sign, hid, warpIn, warpOut, stone, ivre, deco } = k;   // Chenini la nuit : les pierres de lune (les mirages du Chott), les chacals, les chauves-souris
      sign(3, 'Les pierres de lune vont et viennent'); M.flat(13, { coins:5 }); hid(-5); e('scorp', -2, GY - 1, chacal);
      M.blocks('bpSb', 9); e('hog', -2); M.gap(4); M.flat(10, { coins:4 }); e('scorp', -2, GY - 1, chacal); stone(-6);
      M.plats([[1, GY - 2, 3, 'm'], [6, GY - 3, 3, 'm'], [11, GY - 2, 3, 'm']], 15, true); e('bird', -7, GY - 7); M.flat(7); ivre(-2); M.check(); M.flat(6, { coins:3 });
      M.stairs(3); M.step(3, 8); e('scorp', -2, GY - 4, chacal); M.mover(7, GY - 4, 4, 'y', true); M.step(6, 7); stone(-3); M.gap(4, true); M.step(6, 8, { coins:4 }); e('hog', -2, GY - 7); gem(-4, GY - 11); M.stairs(6, -1);
      M.check(); M.flat(9, { coins:4 }); warpIn(-3); M.fragile(7); M.flat(11); e('scorp', -2, GY - 1, chacal); e('scorp', -5, GY - 1, chacal);
      M.plats([[1, GY - 3, 2], [5, GY - 5, 3, 'm'], [10, GY - 7, 2], [14, GY - 9, 3, 'm'], [19, GY - 6, 2]], 22, true); gem(-6.5, GY - 11); e('bird', -14, GY - 10); e('bird', -5, GY - 10); M.flat(7); e('hog', -2);
      M.spikes(11); e('bird', -5, GY - 5); M.mover(12, GY - 3, 7, 'x', true); e('bird', -6, GY - 6); M.check(); M.flat(11, { coins:3 }); e('scorp', -2, GY - 1, chacal);
      M.blocks('cpc', 8); e('cactus', -2); M.secret(); e('bird', 3, GY - 6); M.flat(9, { coins:4 }); warpOut(-4); M.step(2, 6); stone(-3); M.step(4, 7); e('scorp', -2, GY - 5, chacal);
      M.plats([[1, GY - 5, 3, 'm'], [6, GY - 6, 3, 'm'], [11, GY - 5, 3, 'm']], 15, true); e('bird', -7, GY - 10); M.step(4, 8); stone(-4); M.gap(5, true); M.step(5, 8, { coins:4 }); e('scorp', -2, GY - 6, chacal); M.stairs(5, -1);
      M.check(); M.flat(12, { coins:4 }); e('scorp', -2, GY - 1, chacal); e('scorp', -5, GY - 1, chacal); hid(-7); M.fragile(6); M.flat(5); ivre(-1); M.fragile(6); M.flat(6); M.spring(); M.flat(5);
      M.blocks('pS', 7); e('hog', -2); M.spikes(13); e('bird', -7, GY - 5); M.gap(5, true); M.flat(6); deco(-3, 'column'); M.door(); },
    36(k){ NAGE.bati(k, k.courants); }   // l'île de la Galite : tout sous l'eau (jasmin2/nage.js)
  };
  /* Korbous : le jet de vapeur. Un cycle de 3,6 s : calme, il siffle (0,6 s), il jaillit (1,1 s, cinq cases de haut) */
  const JET = 3.6, phase = (e, g) => (g.t + (e.ph || 0)) % JET;
  const jaillit = (e, g) => phase(e, g) > 2.5;
  function geyser(e, g, h){ return jaillit(e, g) && Math.abs(h.x - e.x) < 21 && h.y > e.y - 146 && h.y < e.y + 6; }
  function dessineJet(e, g, t, ctx){ const c = phase(e, g), siffle = c > 1.9 && c <= 2.5, fort = c > 2.5;
    ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#e8803a'; ctx.beginPath(); ctx.ellipse(0, -4, 13, 3.5, 0, 0, 7); ctx.fill();
    const H = fort ? 146 * Math.min(1, (c - 2.5) * 6, (JET - c) * 5) : siffle ? 26 : 9, nb = fort ? 13 : siffle ? 5 : 2;
    for(let q = 0; q < nb; q++){ const u = ((q / nb) + t * (fort ? 1.9 : .8)) % 1; ctx.globalAlpha = (fort ? .8 : siffle ? .7 : .4) * (1 - u * .55); ctx.fillStyle = q % 3 ? '#ffffff' : '#d8ecf4'; ctx.beginPath(); ctx.arc(Math.sin(q * 5 + t * 6) * (4 + u * 11), -5 - u * H, (fort ? 9 : 5) + u * (fort ? 11 : 5), 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1; if(siffle){ ctx.fillStyle = '#c4222a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.font = '800 20px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('!', 0, -40); ctx.fillText('!', 0, -40); } }
  /* ---------- qui sont les ennemis de chaque monde ---------- */
  const SKIN = { 28:{ scorp:'crabe', bird:'mouette' }, 29:{ bird:'cigogne' }, 30:{ scorp:'chat', bird:'mouette' }, 31:{ scorp:'crabe', bird:'faucon' }, 32:{ bird:'faucon' }, 33:{ bird:'mouette' }, 34:{ scorp:'crabe', bird:'mouette' }, 35:{ bird:'chauve' }, 36:{ scorp:'crabe', bird:'poissonA' } };
  const RYTME = { crabe:14, chat:14, belier:17, sanglier:18, varan:17, chacal:17, mouette:14, cigogne:10, faucon:13, chauve:18, poulpeA:9, poissonA:11 };
  const briques = ['#d9a860', '#b8743a', '#a8924a', '#a8703e', '#9a6a4a', '#b8864a', '#b8784a', '#7a6890', '#c07a4a'];
  /* un ennemi ou un objet dessiné autrement que dans les autres mondes ; rend vrai si c'est fait (le repère est déjà à ses pieds) */
  function objet(e, g, t, o){ const { ctx, BETE, bete, obj, OBJ, rr } = o, n = g.lv.n;
    if(e.t === 'geyser'){ dessineJet(e, g, t, ctx); return true; }
    if(n === 36 && NAGE.objet(e, g, t, ctx)) return true;
    if(e.t === 'scorp' || e.t === 'bird'){ const s = e.skin || SKIN[n][e.t]; if(!s) return false;
      if(s === 'boulet'){ if(!OBJ.boulet.im) return false; ctx.translate(0, -13); ctx.rotate((e.x / 13) % (Math.PI * 2)); obj('boulet', 0, 0, 28); return true; }
      if(!BETE[s] || !BETE[s].im) return false; if(e.fonce && e.alive){ ctx.fillStyle = '#c4222a'; ctx.font = '800 20px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 0, -46 + Math.sin(t * 20) * 2); }
      if(n === 35 && s === 'chauve'){ ctx.fillStyle = 'rgba(190,200,255,.28)'; ctx.beginPath(); ctx.arc(0, -14, 26, 0, 7); ctx.fill(); }   // la nuit : un halo de lune pour bien voir les chauves-souris
      ctx.scale(e.dir, 1); bete(s, Math.floor(t * RYTME[s] * (e.fonce ? 1.5 : 1) + e.x * .03)); return true; }
    if(e.t === 'stone' && (n === 29 || n === 30 || n === 33)){ const j = e.st === 'warn' ? Math.sin(t * 60) * 2 : 0, gare = e.st === 'warn' || e.st === 'fall'; ctx.translate(j, 0); ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -452); ctx.stroke();
      if(n === 29){ ctx.fillStyle = '#d8ac48'; ctx.beginPath(); ctx.arc(0, -27, 27, 0, 7); ctx.fill(); ctx.strokeStyle = '#a87c26'; ctx.lineWidth = 2; for(const r of [21, 14, 7]){ ctx.beginPath(); ctx.arc(0, -27, r, .3, 6); ctx.stroke(); } ctx.strokeStyle = '#f0cc74'; ctx.beginPath(); for(let q = 0; q < 14; q++){ const a = q * .45; ctx.moveTo(Math.cos(a) * 24, -27 + Math.sin(a) * 24); ctx.lineTo(Math.cos(a + .1) * 30, -27 + Math.sin(a + .1) * 30); } ctx.stroke(); }   // une botte de foin
      else if(n === 33){ ctx.fillStyle = '#7a5a24'; ctx.fillRect(-3, -56, 6, 20); for(let q = 0; q < 26; q++){ const u = q / 26, a = q * 2.4, l = 9 + Math.sin(u * 3.1) * 17; ctx.fillStyle = ['#c8641e', '#e08a2a', '#a84a16'][q % 3]; ctx.beginPath(); ctx.ellipse(Math.cos(a) * l, -44 + u * 40, 5, 7.5, Math.cos(a) * .3, 0, 7); ctx.fill(); } }   // un régime de dattes
      else { const gr = ctx.createLinearGradient(-26, 0, 26, 0); gr.addColorStop(0, '#d98a52'); gr.addColorStop(.5, '#c06a34'); gr.addColorStop(1, '#8a431c'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-11, -46); ctx.bezierCurveTo(-36, -38, -30, -8, -10, 0); ctx.lineTo(10, 0); ctx.bezierCurveTo(30, -8, 36, -38, 11, -46); ctx.closePath(); ctx.fill(); rr(ctx, -14, -54, 28, 9, 3); ctx.fill(); ctx.fillStyle = '#8fa030'; ctx.beginPath(); ctx.ellipse(0, -53, 11, 3, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f0d8a0'; ctx.fillRect(-26, -30, 52, 3); }   // une jarre d'huile
      if(gare){ ctx.fillStyle = '#fff'; ctx.strokeStyle = '#4a1a0a'; ctx.lineWidth = 3; ctx.font = '800 17px "Baloo 2", sans-serif'; ctx.textAlign = 'center'; ctx.strokeText('! !', 0, -14); ctx.fillText('! !', 0, -14); } return true; }
    return false; }
  /* une plateforme qui bouge (repère de la page) : la charrette de foin de Bou Hajla, les dalles de pierre d'El Haouaria et de Jugurtha */
  function porteur(e, g, t, o){ const { ctx, rr } = o, n = g.lv.n; if(e.kind) return false; const x = e.px, y = e.py, w = e.w * T;
    if(n === 29 && e.axis === 'x'){ ctx.fillStyle = '#d8ac48'; rr(ctx, x + 2, y, w - 4, 16, 7); ctx.fill(); ctx.strokeStyle = '#a87c26'; ctx.lineWidth = 1.5; ctx.beginPath(); for(let q = 8; q < w - 6; q += 9){ ctx.moveTo(x + q, y + 3); ctx.lineTo(x + q + 5, y + 13); } ctx.stroke(); ctx.fillStyle = '#7a4a22'; ctx.fillRect(x - 6, y + 14, w + 12, 7);
      for(const q of [18, w - 18]){ ctx.save(); ctx.translate(x + q, y + 30); ctx.rotate(x / 13); ctx.strokeStyle = '#5a3216'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.stroke(); ctx.lineWidth = 2; ctx.beginPath(); for(let a = 0; a < 3; a++){ const c = Math.cos(a * 1.05) * 12, s = Math.sin(a * 1.05) * 12; ctx.moveTo(-c, -s); ctx.lineTo(c, s); } ctx.stroke(); ctx.restore(); } return true; }
    if(n >= 31){ ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2; ctx.beginPath(); for(const q of [8, w - 8]){ ctx.moveTo(x + q, y); ctx.lineTo(x + w / 2, y - 60); } ctx.lineTo(x + w / 2, y - 600); ctx.stroke(); ctx.fillStyle = '#7a5638'; rr(ctx, x, y + 3, w, 15, 4); ctx.fill(); ctx.fillStyle = '#d2a878'; rr(ctx, x, y, w, 11, 4); ctx.fill(); ctx.fillStyle = '#a87c50'; ctx.fillRect(x + w * .3, y + 2, 2, 8); ctx.fillRect(x + w * .68, y + 2, 2, 8); return true; }
    return false; }
  /* les pics de chaque monde : oursins, figuiers de Barbarie, tessons de jarres, rochers pointus */
  function pics(cx, x, y, n, ctx){
    if(n === 28 || n === 36){ for(const [q, r] of [[9, 8], [23, 9]]){ ctx.strokeStyle = '#2a1430'; ctx.lineWidth = 2; ctx.beginPath(); for(let a = 0; a <= 10; a++){ const c = Math.cos(Math.PI + a * Math.PI / 10), s = Math.sin(Math.PI + a * Math.PI / 10); ctx.moveTo(x + q, y + T - 4); ctx.lineTo(x + q + c * (r + 9), y + T - 4 + s * (r + 12)); } ctx.stroke(); ctx.fillStyle = '#4a2456'; ctx.beginPath(); ctx.arc(x + q, y + T - 4, r, Math.PI, 0); ctx.fill(); } return; }
    if(n === 29){ for(const [q, h, r] of [[9, 15, 8], [22, 17, 8], [16, 6, 9]]){ ctx.fillStyle = '#4c8238'; ctx.beginPath(); ctx.ellipse(x + q, y + T - h, r, r + 3, (q - 16) * .04, 0, 7); ctx.fill(); ctx.strokeStyle = '#2f5a22'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.strokeStyle = '#fdf6d8'; ctx.beginPath(); for(let a = 0; a < 6; a++){ const px = x + q + Math.cos(a * 1.05) * r * .6, py = y + T - h + Math.sin(a * 1.05) * r * .8; ctx.moveTo(px, py); ctx.lineTo(px + 3, py - 4); } ctx.stroke(); } ctx.fillStyle = '#d8405a'; ctx.beginPath(); ctx.ellipse(x + 9, y + 4, 3, 4, 0, 0, 7); ctx.ellipse(x + 23, y + 2, 3, 4, 0, 0, 7); ctx.fill(); return; }
    const [a, b] = n === 30 ? ['#c8703a', '#8a431c'] : n === 31 ? ['#f0c890', '#a8743e'] : n === 33 ? ['#9cb84e', '#4f6a22'] : n === 35 ? ['#c8bce4', '#5e5074'] : ['#a08066', '#5e4030'];
    for(let q = 0; q < 3; q++){ const h = 20 + ((cx * 7 + q * 5) % 3) * 4, x0 = x + q * 10.6; ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(x0, y + T); ctx.lineTo(x0 + 4 + q, y + T - h); ctx.lineTo(x0 + 11, y + T); ctx.fill(); ctx.fillStyle = b; ctx.beginPath(); ctx.moveTo(x0 + 4 + q, y + T - h); ctx.lineTo(x0 + 11, y + T); ctx.lineTo(x0 + 6, y + T); ctx.fill(); } }
  /* la matière du sol */
  function face(cx, cy, x, y, n, f, o){ const { ctx, shade, hash } = o; if(n === 36){ NAGE.face(cx, cy, x, y, ctx); return; }
    if(n === 28 || n === 30){ ctx.fillStyle = shade(f, .86); ctx.fillRect(x, y + 15, T, 2); ctx.fillRect(x + ((cx + cy) % 2) * 16, y, 2, 15); ctx.fillRect(x + ((cx + cy + 1) % 2) * 16, y + 17, 2, 15);
      if(n === 30 && hash(cx * 5 + cy * 31) > .86){ const gr = ctx.createLinearGradient(0, y, 0, y + T); gr.addColorStop(0, 'rgba(178,170,40,.75)'); gr.addColorStop(1, 'rgba(178,170,40,0)'); ctx.fillStyle = gr; ctx.fillRect(x + 6, y, 5, 22); ctx.fillRect(x + 15, y, 4, 28); } return; }
    if(n === 29 || n === 33){ ctx.fillStyle = shade(f, .88); ctx.fillRect(x, y + 10 + (cx % 3) * 5, T, 3); if(hash(cx * 7 + cy * 13) > .8){ ctx.fillStyle = shade(f, 1.12); ctx.beginPath(); ctx.ellipse(x + 16, y + 22, 5, 3, 0, 0, 7); ctx.fill(); } return; }
    ctx.fillStyle = shade(f, .86); ctx.fillRect(x, y + 6 + (cx % 3) * 6, T, 3); ctx.fillStyle = shade(f, 1.1); ctx.fillRect(x, y + 25 - (cx % 2) * 4, T, 2); if(hash(cx * 3 + cy * 17) > .84){ ctx.strokeStyle = shade(f, .7); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 8, y + 2); ctx.lineTo(x + 14, y + 14); ctx.lineTo(x + 9, y + 27); ctx.stroke(); } }
  return { mondes, recits, ordre:[28, 29, 30, 31, 32, 33, 34, 35, 36], bati, briques, objet, geyser, porteur, pics, face, ambiance:{ 28:24, 29:19, 30:22, 31:10, 32:18, 33:2, 34:10, 35:3, 36:10 } };
})();
