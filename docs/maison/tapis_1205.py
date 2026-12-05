# 05/12 : les tapis demandés par le papa (rose, bleu, vert, tunisiens, d'Orient, Noël). Mêmes champs que catalogue.py.
# Images : ComfyUI __t2i 1024x640, graine 5205, préfixe tap/<id> (photo produit « lying flat on the floor, seen from a low angle »).
# tapis_sapin : les pois bleus partaient avec le fond bleu ; refait à la main (trous du masque bouchés avec scipy binary_fill_holes, couleurs de la photo d’origine).
N = [
 ('tapis_rose', 'le tapis rose', 'tapis', 80, 'sol', 'L', 'a rectangular fluffy pastel pink shaggy rug'),
 ('tapis_bleu', 'le tapis bleu', 'tapis', 80, 'sol', 'L', 'a rectangular soft sky blue rug with a white border and small white stars'),
 ('tapis_vert', 'le tapis vert', 'tapis', 80, 'sol', 'L', 'a rectangular soft green rug with darker green leaf patterns and a cream border'),
 ('tapis_coeur', 'le tapis cœur', 'tapis', 80, 'sol', 'L', 'a heart shaped fluffy bright pink rug'),
 ('tapis_kairouan', 'le tapis de Kairouan', 'tapis', 80, 'sol', 'L', 'a traditional Tunisian Kairouan wool carpet with a big central diamond medallion in deep red, blue, ivory and black and a geometric border, wool fringes at both ends'),
 ('tapis_zellige', 'le tapis zellige', 'tapis', 80, 'sol', 'L', 'a rectangular rug printed with a Tunisian zellige tile pattern of eight-pointed stars in blue, white and yellow'),
 ('tapis_alloucha', "l'alloucha", 'tapis', 80, 'sol', 'L', 'a Tunisian berber alloucha rug of natural cream wool with thin black and brown geometric lines and fringes'),
 ('tapis_oriental', "le tapis d'Orient", 'tapis', 80, 'sol', 'L', 'a rich oriental carpet with an ornate red and navy medallion, golden flowers and a patterned border, fringes'),
 ('tapis_oriental_bleu', "le tapis d'Orient bleu", 'tapis', 80, 'sol', 'L', 'an ornate oriental carpet in royal blue and gold with arabesque flowers and a decorated border, fringes'),
 ('tapis_rosace', 'le tapis rosace', 'tapis', 80, 'sol', 'L', 'a round oriental rug with a star rosette pattern in turquoise, red and gold'),
 ('tapis_noel', 'le tapis de Noël', 'tapis', 80, 'sol', 'L', 'a rectangular red Christmas rug with white snowflakes and little green Christmas trees and a white border'),
 ('tapis_noel_rond', 'le tapis rond de Noël', 'tapis', 80, 'sol', 'L', 'a round fluffy white Christmas rug with a red and green striped border and little red stars'),
 ('tapis_sapin', 'le tapis sapin', 'tapis', 80, 'sol', 'L', 'a rug shaped like a green Christmas tree with colourful round dots and a yellow star on top'),
]
BLEU = {'tapis_vert', 'tapis_noel', 'tapis_noel_rond', 'tapis_sapin'}
