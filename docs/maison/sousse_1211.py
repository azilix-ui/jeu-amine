# 11/12 : les objets de la mer pour les maisons de Port El Kantaoui (Sousse) ; les 6 derniers sont vendus à la boutique de souvenirs (catégorie « souk »).
# Mêmes champs que catalogue.py : id, nom, catégorie, hauteur, où, format, prompt. ComfyUI __t2i(__fpb(prompt, bleu)), préfixe mai11/<id>, graines 7431-7446.
N = [
 ('bouee_deco', 'la bouée', 'mer', 90, 'mur', 'C', 'a red and white striped lifebuoy ring decoration with a rope'),
 ('filet_peche', 'le filet de pêche', 'mer', 150, 'mur', 'L', 'a decorative fishing net with starfish and seashells hanging on it'),
 ('coquillages_bocal', 'le bocal de coquillages', 'mer', 70, 'sol', 'C', 'a glass jar full of seashells, starfish and sand'),
 ('poisson_bois', 'le poisson en bois', 'mer', 70, 'mur', 'L', 'a painted wooden fish wall decoration with blue, turquoise and white stripes'),
 ('transat_raye', 'le transat rayé', 'mer', 120, 'sol', 'L', 'a wooden deck chair with blue and white striped fabric'),
 ('parasol_paille', 'le parasol de paille', 'mer', 300, 'sol', 'T', 'a straw beach parasol umbrella on a wooden pole'),
 ('coussins_marins', 'les coussins marins', 'mer', 70, 'sol', 'L', 'three cushions printed with anchors, boats and waves, navy blue and white'),
 ('planche_surf', 'la planche de surf', 'mer', 260, 'sol', 'T', 'a colourful surfboard standing upright, yellow, orange and turquoise'),
 ('chateau_sable', 'le château de sable', 'mer', 90, 'sol', 'C', 'a sandcastle with towers and little flags, with a red bucket and a blue spade'),
 ('lit_bateau', 'le grand bateau en bois', 'mer', 170, 'sol', 'L', 'a children bed shaped like a white and blue wooden sailboat with a little mast and a white sail'),
 ('maquette_bateau', 'la maquette de voilier', 'souk', 110, 'sol', 'C', 'a detailed model sailboat with white sails on a wooden stand'),
 ('phare_lampe', 'la lampe phare', 'souk', 170, 'sol', 'T', 'a lamp shaped like a red and white striped lighthouse, glowing at the top'),
 ('coffre_pirate', 'le coffre au trésor', 'souk', 90, 'sol', 'L', 'an old wooden pirate treasure chest, open, full of gold coins and pearls'),
 ('aquarium_mer', 'l’aquarium de la mer', 'souk', 130, 'sol', 'L', 'a rectangular aquarium with colourful tropical fish, corals, sand and green plants on a wooden stand'),
 ('ancre_murale', 'l’ancre', 'souk', 120, 'mur', 'T', 'a big decorative anchor made of black metal wrapped with thick rope'),
 ('hublot', 'le hublot miroir', 'souk', 90, 'mur', 'C', 'a round brass porthole mirror'),
]
BLEU = {'aquarium_mer'}   # (image ComfyUI : mai11/aquarium)
