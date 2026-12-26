"""Birkar (26/12) : la bande son du dessin animé et les repères de mots.
Usage : python3 -I docs/birkar/build_film.py <dossier avec voix/f0..f12.mp3 et mots.json>
→ essil/birkar/son/film.mp3 (Céline, ElevenLabs, les 13 passages bout à bout) et essil/birkar/film-mots.js (début de chaque passage, mots et leurs temps)."""
import sys, os, json, subprocess
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); B = sys.argv[1]; O = os.path.join(R, 'essil', 'birkar'); os.makedirs(os.path.join(O, 'son'), exist_ok=True)
W = json.load(open(os.path.join(B, 'mots.json'))); t = .5; segs = []; ent = []; fil = ''
for i in range(13):
    s = W[str(i)]; segs.append(dict(d=round(t, 2), l=round(s['dur'], 2), w=s['w'])); ent += ['-i', os.path.join(B, 'voix', f'f{i}.mp3')]
    fil += f'[{i}:a]aresample=44100,aformat=channel_layouts=mono,adelay={int(t * 1000)}[a{i}];'; t += s['dur'] + .65
tot = round(t + .8, 2)
fil += ''.join(f'[a{i}]' for i in range(13)) + f'amix=inputs=13:normalize=0:duration=longest,apad=whole_dur={tot}[o]'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *ent, '-filter_complex', fil, '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '80k', '-t', str(tot), os.path.join(O, 'son', 'film.mp3')], check=True)
open(os.path.join(O, 'film-mots.js'), 'w').write('/* fabriqué par docs/birkar/build_film.py : d = début du passage (s), l = durée, w = [mot, début, fin] dans le passage */\nexport const DUREE = %s;\nexport const PASSAGES = %s;\n' % (tot, json.dumps(segs, ensure_ascii=False, separators=(',', ':'))))
print(tot, 's', os.path.getsize(os.path.join(O, 'son', 'film.mp3')) // 1024, 'Ko')
