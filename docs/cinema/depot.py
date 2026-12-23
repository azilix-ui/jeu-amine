#!/usr/bin/env python3
"""(À lancer sur le PC, sur les fichiers du dossier de sortie de ComfyUI : la copie vers le PC ajoute une signature C2PA aux médias.)
   Refait dessinanime/depot.json : l'empreinte de chaque fichier (et de chaque morceau de 2 Mo) que depot.php accepte.
   python3 docs/cinema/depot.py fichier1.m4a fichier2.mp4 …"""
import sys, json, hashlib, pathlib
o = pathlib.Path(__file__).resolve().parents[2] / 'dessinanime' / 'depot.json'
h = lambda b: hashlib.sha256(b).hexdigest()
r = {}
for f in sys.argv[1:]:
    b = pathlib.Path(f).read_bytes()
    r[pathlib.Path(f).name] = {'t': h(b), 'm': [h(b[i:i + 2000000]) for i in range(0, len(b), 2000000)]}
o.write_text(json.dumps(r)); print({k: len(v['m']) for k, v in r.items()})
