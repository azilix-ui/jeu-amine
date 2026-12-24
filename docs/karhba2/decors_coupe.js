/* Karhba 2 : les 15 décors sur mesure de la Coupe des Aventuriers (préparé le 24/12, PAS ENCORE LANCÉ).
   1. Onglet http://127.0.0.1:8188 du navigateur intégré : coller docs/comfy/aides.js, puis ce fichier. Il met 15 images dans la file (FLUX.2 klein, 1536 × 448) → output/karhba5/f_<monde>_00001_.png
   2. Regarder la planche (pas de croix, pas de texte, pas de route, pas de personnes) ; refaire avec une autre graine si besoin.
   3. Rapporter le dossier karhba5 ici, puis : TOUT=1 python3 docs/karhba2/build_images.py <dossier karhba5>. Ne plus lancer decors_coupe.py ensuite pour les photos (il remettrait les anciennes) ; il fabrique aussi s_coquelicot.webp, déjà en ligne.
   4. Régler HZ (rendu.js) : la hauteur de l'horizon dans chaque photo, 0 = le bas. */
(async () => {
  const S = ', ultra wide panoramic landscape photograph, photorealistic, distant view, wide open sky filling the upper half, the horizon line low in the frame, simple plain foreground, no road, no people, no cars, no text, no logo';
  const D = {
    bizerte:'The old harbour of Bizerte in Tunisia, colorful wooden fishing boats, white and ochre old houses along the quay, calm blue water, bright sunny day',
    beja:'Rolling green hills of Beja in northern Tunisia covered with red poppies in spring, scattered olive trees, soft blue mountains far away, bright sunny day',
    ichkeul:'Lake Ichkeul in Tunisia at golden hour, many pink flamingos standing in shallow water, reeds, one long mountain behind the lake',
    zaghouan:'The long ancient Roman aqueduct of Zaghouan in Tunisia with tall stone arches crossing a green plain, rocky mountain behind, clear morning light',
    testour:'The Andalusian village of Testour in Tunisia at warm sunset, red tiled roofs, white houses, one square brick mosque minaret topped with three small golden balls and a crescent, orange trees, soft hills',
    kerkennah:'The flat Kerkennah islands in Tunisia, turquoise shallow sea, low sandy shore with many palm trees, small traditional sailing boats, bright day',
    kelibia:'The big ochre stone fortress of Kelibia in Tunisia on top of a hill above the blue sea at sunset, golden light',
    tabarka:'Tabarka in Tunisia, tall needle shaped orange rocks rising beside the sea, a small old fort on a green hill, dense pine forest, clear day',
    sbeitla:'The three Roman temples of Sbeitla in Tunisia side by side, golden stone columns, dry grass plain, warm late afternoon light',
    kef:'The old kasbah fortress of El Kef in Tunisia on a high rocky ridge, white houses on the slope below, pine trees, green valley, clear day',
    ksarghilane:'The oasis of Ksar Ghilane in the Tunisian Sahara, a small natural spring pool surrounded by palm and tamarisk trees, orange sand dunes behind, strong midday sun',
    selja:'The Selja gorges in Tunisia, high red rock canyon walls on both sides, a vintage red train on a small railway bridge, strong midday sun, blue sky',
    ongjmel:'Ong Jmel in the Tunisian desert at sunset, a big rock shaped like a camel neck and head on the sand, golden dunes, a small caravan of camels far away',
    chenini:'The mountain Berber village of Chenini in Tunisia, stone houses carved along the ridge of an arid ochre mountain, a small white mosque, strong midday sun, deep blue sky',
    etoiles:'Sahara dunes in Tunisia at night under a brilliant starry sky with the milky way, a few palm trees, small camp of traditional tents with warm glowing lanterns on the horizon, deep blue night' };
  let g = 9100; const r = []; for(const [n, d] of Object.entries(D)) r.push([n, await __q(__t2i(d + S, g++, 'karhba5/f_' + n, 1536, 448))]); return r;
})();
