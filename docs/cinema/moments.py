import re,json
p='/home/claude/jeu-amine/dessinanime/repliques.js';s=open(p).read()
m=re.search(r'const T = \{(.*?)\};',s);d=dict((k,[float(a),float(b)]) for k,a,b in re.findall(r'(e\w+): \[([\d.]+), ([\d.]+)\]',m.group(1)))
for n in (3,4,5): d.update(json.load(open(f'/tmp/cj/out/moments{n}.json')))
s=s.replace(m.group(0),'const T = {'+', '.join(f'{k}: [{a:g}, {b:g}]' for k,(a,b) in d.items())+'};')
s=re.sub(r"film:'ep3s1.mp4', fond:'ep3s1-fond.m4a', essai:'[^']*'","film:'ep3.mp4', fond:'ep3-fond.m4a'",s)
for n in (4,5): s=re.sub(r"(\{ n:%d, titre:'[^']*'), essai:'[^']*'"%n,r"\1, film:'ep%d.mp4', fond:'ep%d-fond.m4a'"%(n,n),s)
s=s.replace("(docs/cinema/moments.py)","(épisodes 3 à 5 : docs/cinema/montage.py)");open(p,'w').write(s)
