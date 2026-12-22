# Les Écuries (22/12) : la porte de box en bois devant les chevaux (ComfyUI FLUX.2 klein, graine 9971, préfixe ecu_box/porte_bois), détourée sur fond vert.
# python3 docs/ecuries/build_portes.py <dossier ecu_box>
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(H, '..', 'houma')); from detoure import cut
im = cut(os.path.join(sys.argv[1], 'porte_bois_00001_.png'), 'green'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox()); im.thumbnail((800, 800))
im.save(os.path.join(H, '..', '..', 'essil', 'ecuries', 'img', 'porte-bois.webp'), quality=82); print(im.size)
