# Mkaab : le fond (ComfyUI FLUX.2 klein, graine 7101, 1536×1024, sortie mkaab/fond_7101_00001_.png) → jeux/mkaab/img/fond.webp
# Prompt : « Bright sunny photograph of a quiet terrace in Sidi Bou Said, Tunisia: whitewashed walls, a blue arched wooden door … no people, no text »
import sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mkf/fond_7101_00001_.png'
Image.open(src).convert('RGB').resize((1536, 1024), Image.LANCZOS).save('jeux/mkaab/img/fond.webp', quality=80)

# 17/12 : les cartons du film (ComfyUI FLUX.2 klein, 1536×1024, graines 7301 à 7309, sorties mkaab/film_<nom>_00001_.png) → jeux/mkaab/img/film_<nom>.webp
# intro : un cube sur une table en zellige à Sidi Bou Saïd ; ch1 marguerites ; ch2 croix blanche en zellige ; ch3 jasmin aux coins d'un plateau ; ch4 machmoum ;
# ch5 citrons en croix ; ch6 lanterne soleil ; ch7 assiettes de Nabeul ; ch8 feux d'artifice et coupe (aussi la fin du film)
import glob, os
for f in glob.glob('/tmp/mkf/film/film_*_00001_.png'):
    nom = os.path.basename(f).replace('_00001_.png', '')
    Image.open(f).convert('RGB').resize((1440, 960), Image.LANCZOS).save(f'jeux/mkaab/img/{nom}.webp', quality=78)
