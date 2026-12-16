# Mkaab : le fond (ComfyUI FLUX.2 klein, graine 7101, 1536×1024, sortie mkaab/fond_7101_00001_.png) → jeux/mkaab/img/fond.webp
# Prompt : « Bright sunny photograph of a quiet terrace in Sidi Bou Said, Tunisia: whitewashed walls, a blue arched wooden door … no people, no text »
import sys
from PIL import Image
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/mkf/fond_7101_00001_.png'
Image.open(src).convert('RGB').resize((1536, 1024), Image.LANCZOS).save('jeux/mkaab/img/fond.webp', quality=80)
