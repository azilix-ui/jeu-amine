/* Les pancartes des mondes. Pour l'instant, chacune présente le lieu ; plus tard, une pancarte peut porter une publicité, envoyée par le serveur (COMPTE.infos → panneaux).
   Une pub : { "<monde>": [{ titre, texte, image }, …] } ; image = une petite image « data:image/… » (2,4 fois plus large que haute), pour marcher sans réseau.
   Une pub est toujours marquée « Publicité » et ne se touche pas : aucun lien, le jeu est fait pour des enfants. */
(function () {
  'use strict';
  const TEXTES = {
    1:[['Sidi Bou Saïd', 'La banlieue nord de Tunis'], ['Sidi Bou Saïd', 'Le village bleu et blanc, au-dessus de la mer']],
    2:[['Tozeur', 'La grande oasis du sud-ouest'], ['Tozeur', 'Le pays des palmiers et de la datte deglet nour']],
    3:[['Le Sahara', 'Le grand désert du sud tunisien'], ['Douz', 'On l\'appelle la porte du Sahara']],
    4:[['Aïn Draham', 'Les montagnes du nord-ouest'], ['Aïn Draham', 'L\'hiver, il neige sur les chênes-lièges']],
    5:[['Le palais du Scorpion', 'Un palais imaginaire, plein de mosaïques'], ['Le musée du Bardo', 'À Tunis, de magnifiques mosaïques romaines']],
    6:[['La médina de Tunis', 'Le vieux cœur de la capitale'], ['La médina de Tunis', 'Au patrimoine mondial de l\'UNESCO depuis 1979']],
    7:[['Carthage', 'Au bord de la mer, près de Tunis'], ['Carthage', 'La légende dit que la reine Didon l\'a fondée']],
    8:[['Djerba', 'La grande île du sud'], ['Guellala', 'Le village des potiers de Djerba']],
    9:[['Matmata', 'Des maisons creusées sous la terre'], ['Matmata', 'Fraîches l\'été, douces l\'hiver']],
    10:[['Tabarka', 'La côte du corail, au nord-ouest'], ['Tabarka', 'Un fort génois veille sur le port']],
    11:[['El Jem', 'Entre Sousse et Sfax'], ['El Jem', 'Un immense amphithéâtre romain']],
    12:[['Chott el-Jérid', 'Le plus grand lac salé de Tunisie'], ['Chott el-Jérid', 'Quand il fait chaud, on y voit des mirages']],
    13:[['Le Lézard Rouge', 'Le petit train de Métlaoui'], ['Les gorges de Selja', 'Le train passe entre les falaises']],
    14:[['Kairouan', 'La ville de la Grande Mosquée'], ['Kairouan', 'Goûte le makroudh, son gâteau aux dattes !']],
    15:[['Zaghouan', 'La montagne et le temple des Eaux'], ['L\'aqueduc romain', 'Il portait l\'eau de Zaghouan à Carthage']],
    16:[['Ksar Ouled Soltane', 'Près de Tataouine, dans le sud'], ['Les ghorfas', 'Des greniers empilés pour garder le grain']],
    17:[['Ichkeul', 'Le lac des oiseaux, près de Bizerte'], ['Ichkeul', 'Un parc national classé par l\'UNESCO']],
    18:[['Tamerza', 'Une oasis de montagne'], ['Tamerza', 'Des cascades et un canyon près du désert']],
    19:[['Dougga', 'Une ville romaine sur la colline'], ['Dougga', 'Au patrimoine mondial de l\'UNESCO depuis 1997']],
    20:[['Kerkennah', 'Les îles au large de Sfax'], ['La charfia', 'On y pêche avec des palmes dans la mer']],
    21:[['Le Cap Bon', 'La presqu\'île du nord-est'], ['Nabeul', 'La ville des potiers et de la fleur d\'oranger']],
    22:[['Bizerte', 'Le grand port du nord'], ['Le cap Angela', 'Près de Bizerte, la pointe nord de l\'Afrique']],
    23:[['Testour', 'La ville des Andalous'], ['Testour', 'Son horloge tourne à l\'envers !']],
    24:[['Monastir', 'La mer et le ribat, au Sahel'], ['Le ribat de Monastir', 'Il garde la côte depuis plus de mille ans']],
    25:[['Sbeïtla', 'L\'antique Sufetula, près de Kasserine'], ['Sbeïtla', 'Trois temples romains côte à côte']],
    26:[['Hammamet', 'La plage et la médina blanche'], ['Hammamet', 'La ville qui sent bon le jasmin']],
    27:[['Le Kef', 'La kasbah du nord-ouest'], ['Le Kef', 'Une ville perchée sur la montagne']],
    28:[['Sousse', 'La perle du Sahel'], ['La médina de Sousse', 'Au patrimoine mondial de l\'UNESCO depuis 1988']],
    29:[['Bou Hajla', 'Au sud de Kairouan'], ['Bou Hajla', 'Le pays des cavaliers et des oliviers']],
    30:[['Sfax', 'La deuxième ville de Tunisie'], ['Sfax', 'De grands remparts et de l\'huile d\'olive']],
    31:[['El Haouaria', 'Tout au bout du Cap Bon'], ['El Haouaria', 'Le village des fauconniers']],
    32:[['La Table de Jugurtha', 'La montagne au sommet tout plat'], ['La Table de Jugurtha', 'À plus de 1 200 mètres d\'altitude']],
    33:[['Gabès', 'Une oasis au bord de la mer'], ['Gabès', 'Des palmiers les pieds dans le golfe']],
    34:[['Korbous', 'Les sources chaudes du Cap Bon'], ['Aïn Atrous', 'L\'eau brûlante coule jusqu\'à la mer']],
    35:[['Chenini', 'Un village berbère, près de Tataouine'], ['Chenini', 'Des maisons creusées dans la montagne']],
    36:[['La Galite', 'Des îles sauvages au nord de la Tunisie'], ['La Galite', 'Des fonds marins à protéger']],
    37:[['Les dragons', 'Un monde imaginaire'], ['Tataouine', 'Pas de dragons, mais des fossiles de dinosaures !']],
    38:[['Les pirates', 'Un monde imaginaire'], ['Le fort de Djerba', 'Au temps des corsaires, il surveillait la mer']],
  };
  const T = 32, ROWS = 15, L = 7, W = 212, H = 92, images = {};
  const contenu = (n, i) => { const p = (window.COMPTE.infos().panneaux || {})[n], l = Array.isArray(p) ? p : []; return l[i] ? { pub:true, ...l[i] } : { titre:TEXTES[n][i][0], texte:TEXTES[n][i][1] }; };

  /* Où planter les pancartes : un bout de sol plat de 7 cases, sans rien au-dessus, une vers le début, l'autre après le milieu. Une note de gêne départage (blocs, pièces, porte…). */
  function places(g) {
    if (g.pancartes) return g.pancartes;
    const { G, W:large, E } = g.lv, dur = (c) => c !== ' ' && c !== undefined, note = [];
    for (let x = 6; x < large - L - 8; x++) {
      let y = -1, gene = 0;
      for (let k = ROWS - 1; k > 0; k--) if (G[k][x] === '#') y = k; else if (y > 0) break;
      if (y < 6) continue;
      for (let c = x; c < x + L; c++) { if (G[y][c] !== '#' || dur(G[y - 1][c])) gene += 6; for (let k = Math.max(0, y - 6); k < y - 1; k++) if (dur(G[k][c])) gene += 3; }
      for (const e of E) { const c = e.x / T; if (c > x - .5 && c < x + L + .5 && e.y / T > y - 7 && e.y / T <= y + 1) gene += { coin:.4, door:20, lamp:3, sign:20, warp:12, mover:3 }[e.t] || 1.5; }
      note[x] = [gene, y];
    }
    const meilleure = (vers, loin) => { let r = null; note.forEach(([gene, y], x) => { if (loin !== undefined && Math.abs(x - loin) < 40) return; const s = gene * 6 + Math.abs(x - vers) * .25; if (!r || s < r.s) r = { s, x, y, gene }; }); return r; };
    const a = meilleure(12), b = meilleure(large * .6, a.x);
    return g.pancartes = [a, b].map((p, i) => ({ x:(p.x + L / 2) * T, y:p.y * T, gene:p.gene, ...contenu(g.lv.n, i) }));
  }
  function lignes(c, texte, max) { const r = []; let l = ''; for (const m of texte.split(' ')) { const e = l ? l + ' ' + m : m; if (l && c.measureText(e).width > max) { r.push(l); l = m; } else l = e; } r.push(l); return r; }
  function dessine(g, c) {
    for (const p of places(g)) {
      if (p.x < g.camX - W || p.x > g.camX + 2400) continue;
      const x = p.x - W / 2, y = p.y - 58 - H;
      c.save();
      c.fillStyle = '#5a3a20'; c.fillRect(x + 34, y + H - 4, 10, 64); c.fillRect(x + W - 44, y + H - 4, 10, 64);
      c.fillStyle = '#0b1e4655'; c.fillRect(x + 5, y + 6, W, H);
      c.fillStyle = '#1f5fbf'; c.fillRect(x, y, W, H);                                   // le cadre en carreaux bleus et blancs
      c.fillStyle = '#ffffff'; for (let k = 0; k < W; k += 16) { c.fillRect(x + k, y, 8, 5); c.fillRect(x + k + 8 < x + W ? x + k + 8 : x + W - 4, y + H - 5, Math.min(8, W - k - 8), 5); }
      c.fillStyle = '#fff8e6'; c.fillRect(x + 7, y + 8, W - 14, H - 16);
      const im = p.image && /^data:image\//.test(p.image) ? (images[p.image] = images[p.image] || Object.assign(new Image(), { src:p.image })) : null;
      if (im && im.complete && im.naturalWidth) c.drawImage(im, x + 7, y + 8, W - 14, H - 16);
      else {
        c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#0b3a82';
        let t = 21; do { c.font = `800 ${t}px "Baloo 2", sans-serif`; } while (c.measureText(p.titre).width > W - 26 && --t > 11);
        c.font = '700 14.5px Nunito, sans-serif'; const l = lignes(c, p.texte || '', W - 28).slice(0, 2), h0 = y + (l.length > 1 ? 33 : 41);   // deux lignes au plus
        c.font = `800 ${t}px "Baloo 2", sans-serif`; c.fillText(p.titre, p.x, h0);
        c.font = '700 14.5px Nunito, sans-serif'; c.fillStyle = '#3a2a1a'; l.forEach((s, i) => c.fillText(s, p.x, h0 + 20 + i * 17));
      }
      if (p.pub) { c.font = '700 10px Nunito, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#0b1e46'; c.fillRect(x + W - 62, y + H - 21, 55, 13); c.fillStyle = '#ffffff'; c.fillText('Publicité', x + W - 57, y + H - 11); }
      c.restore();
    }
  }
  const tient = (c, texte) => { c.save(); c.font = '700 14.5px Nunito, sans-serif'; const n = lignes(c, texte, W - 28).length; c.restore(); return n <= 2; };   // pour les tests : le texte entre dans la pancarte
  window.PANNEAUX = { TEXTES, places, dessine, tient };
})();
