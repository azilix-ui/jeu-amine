# 18/12 : la maison à étage (Dar El Kbira) : les meubles de l'escalier, de l'entrée, de la salle à manger, du bureau et du toit.
# Mêmes champs que catalogue.py : id, nom, catégorie, hauteur, où, format, prompt. ComfyUI __t2i(__fpb(prompt, bleu)), préfixe mai12/<id>, graines 7501-7511.
N = [
 ('escalier', 'l’escalier', 'etage', 340, 'sol', 'T', 'an indoor staircase going up, white plaster steps with blue painted edges and a black wrought iron railing with arabesque patterns, Tunisian house, three-quarter view'),
 ('escalier_colimacon', 'l’escalier en colimaçon', 'etage', 340, 'sol', 'T', 'a black wrought iron spiral staircase with light wooden steps'),
 ('rambarde', 'la rambarde', 'etage', 110, 'sol', 'L', 'a long black wrought iron balcony railing with Tunisian arabesque patterns, front view'),
 ('table_salle_manger', 'la grande table', 'etage', 140, 'sol', 'L', 'a long wooden dining table with six wooden chairs, a white tablecloth, a bowl of oranges and a jug of water, front view'),
 ('vaisselier', 'le vaisselier', 'etage', 270, 'sol', 'T', 'a tall carved wooden dresser cabinet with glass doors showing colourful Tunisian painted plates and bowls'),
 ('console_entree', 'la console de l’entrée', 'etage', 220, 'sol', 'T', 'an entrance console table in dark wood with a round mirror above it, a little plant and a key bowl'),
 ('porte_manteau', 'le porte-manteau', 'etage', 210, 'sol', 'T', 'a wooden standing coat rack with a blue jacket, a red scarf and a straw hat hanging on it'),
 ('bureau_ordi', 'le bureau de l’ordinateur', 'etage', 200, 'sol', 'L', 'a wooden desk with a computer screen, a keyboard, a desk lamp, books and a blue office chair'),
 ('etendoir', 'l’étendoir à linge', 'etage', 170, 'sol', 'L', 'a white clothes drying rack with colourful laundry, towels, t-shirts and socks'),
 ('lustre_cristal', 'le lustre en cristal', 'etage', 170, 'plafond', 'T', 'an elegant crystal chandelier with golden arms and warm glowing bulbs'),
 ('pot_bougainvillier', 'le bougainvillier en pot', 'etage', 230, 'sol', 'T', 'a big pink bougainvillea bush with many flowers in a large terracotta clay pot'),   # 2e essai (graine 7512, mai12b/) : le pot bleu partait avec le fond bleu
]
BLEU = {'pot_bougainvillier'}
