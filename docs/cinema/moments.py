"""Écrit dans dessinanime/repliques.js les moments des répliques (moments<N>.json de montage.py) et les noms des films prêts. python3 docs/cinema/moments.py 3 [4 5]"""
import re,json,sys
PRETS=[int(x) for x in sys.argv[1:]]
p='/home/claude/jeu-amine/dessinanime/repliques.js';s=open(p).read()
m=re.search(r'const T = \{(.*?)\};',s);d=dict((k,[float(a),float(b)]) for k,a,b in re.findall(r'(e\w+): \[([\d.]+), ([\d.]+)\]',m.group(1)))
for n in (3,4,5): d.update(json.load(open(f'/tmp/cj/out/moments{n}.json')))
s=s.replace(m.group(0),'const T = {'+', '.join(f'{k}: [{a:g}, {b:g}]' for k,(a,b) in d.items())+'};')
for n in (3,4,5):
    s=re.sub(r"(\{ n:%d, titre:'[^']*')(, film:'[^']*', fond:'[^']*')?(, essai:'[^']*')?"%n,lambda m:m.group(1)+(f", film:'ep{n}.mp4', fond:'ep{n}-fond.m4a'" if n in PRETS else ", essai:'Le film est en train de se faire. Tu peux déjà enregistrer les phrases.'"),s)
s=s.replace("(docs/cinema/moments.py)","(épisodes 3 à 5 : docs/cinema/montage.py)");open(p,'w').write(s)
