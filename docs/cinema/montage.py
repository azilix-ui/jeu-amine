#!/usr/bin/env python3
"""Cinéma Jasmin : monte un épisode (3, 4 ou 5) avec les plans de ComfyUI (25/12).
   python3 montage.py <épisode> <plans v_*.mp4 et hd_*.mp4> <sons cj_son_*.mp3> <titres titreN.png finN.png famille.png> <sortie> [plan|image|son|tout]
   Un seul film muet (ep<N>.mp4) + un fond musique et bruits (ep<N>-fond.m4a) ; les voix sont posées par lecteur.js aux moments écrits dans <sortie>/moments<N>.json."""
import sys, os, json, subprocess, numpy as np
from concurrent.futures import ThreadPoolExecutor
N, PL, SO, TI, OUT = int(sys.argv[1]), *sys.argv[2:6]; QUOI = sys.argv[6] if len(sys.argv) > 6 else 'tout'; W = f'{OUT}/w{N}'; os.makedirs(W, exist_ok=True)
# fin de la plus longue des deux voix (français, arabe), en secondes
V = {k: v for k, v in zip(' '.join(f'e{e}s{s}{c}' for e, S in ((3, range(2, 8)), (4, range(1, 8)), (5, range(1, 8))) for s in S for c in 'ab').split(),
 [4.5, 5.48, 3.62, 3.12, 3.42, 4.0, 3.52, 4.43, 3.2, 5.17, 4.57, 4.03, 4.66, 3.83, 3.06, 3.48, 3.61, 5.64, 4.15, 4.39, 3.77, 3.4, 4.5, 5.09, 3.74, 4.0, 4.18, 6.44, 4.68, 4.39, 3.45, 6.95, 3.45, 5.48, 3.55, 4.52, 3.9, 5.62, 4.95, 4.34])}
# l'ordre des plans ; un nombre = durée d'un plan sans parole
O = {3: ['2 p1 3.4 a p2 2.6 b', '3 p1 3.4 a b p2 2.4', '4 p1 2.7 a b p2 2.9', '5 p1 3.6 a b', '6 a p1 3.8 p2 2.9 b', '7 p1 3.2 p2 2.9 a b p3 4.6'],
     4: ['1 p1 2.8 a b', '2 p1 4.2 a b', '3 p1 3.8 a b', '4 a p1 2.6 b p2 2.7', '5 p1 2.8 a p2 2.8 b', '6 a p1 2.9 p2 2.9 b', '7 p1 2.4 a b p2 4.8 p3 4.8'],
     5: ['1 p1 4.4 a b', '2 p1 4.6 a p2 3.6 b', '3 a p1 2.8 b p2 4.6', '4 p1 4.4 a b p2 2.8', '5 a p1 4.6 b p2 2.6', '6 a b p1 4.8', '7 p1 2.9 a b p2 4.4 p3 5.0']}[N]
PRISE = json.load(open(f'{OUT}/prises.json')) if os.path.exists(f'{OUT}/prises.json') else {'e3s6_p1': ['e3s6_p1', .0, 1], 'e4s1_p1': ['e4s1_p1c', .05], 'e4s2_p1': ['e4s2_p1c', .05], 'e4s4_p1': ['e4s4_p1c', .05], 'e4s6_p1': ['e4s6_p1c', .05], 'e5s3_p1': ['e5s3_p1c', .1, 1], 'e5s6_a': ['e5s6_ac', .05], 'e5s7_p1': ['e5s7_p1', .0, 1]}   # {plan: [nom du fichier, début, 1 = à l'envers]} quand ce n'est pas la première prise
T0 = 6.0; t = T0; C = []; M = {}; fin = 0   # C : (nom, début, durée) ; M : moments des répliques
if N == 3: C.append(('ep3s1', t, 17.2)); M['e3s1a'], M['e3s1b'] = [t + 3.9, t + 7.4], [t + 10.3, t + 13.7]; t += 17.2
for l in O:
    m = l.split(); s = m[0]; i = 1
    while i < len(m):
        k = f'e{N}s{s}_{m[i]}'
        if m[i] in 'ab':
            d = V[f'e{N}s{s}{m[i]}']; a = max(.15 if d > 4.3 else .35, fin + .25 - t) + (.75 if k == 'e4s4_a' else 0); lg = min(5.0, a + d + .3); M[f'e{N}s{s}{m[i]}'] = [round(t + a, 2), round(t + a + d + .1, 2)]; fin = t + a + d; i += 1
        else: lg = float(m[i + 1]); i += 2
        lg = round(lg * 25) / 25; C.append((k, t, lg)); t += lg
FIN = t; TOT = FIN + 6.0
json.dump(M, open(f'{OUT}/moments{N}.json', 'w')); print(f'épisode {N} : {TOT:.2f} s, {len(C)} plans'); D = {k: (a, d) for k, a, d in C}
def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
X = ['-r', '25', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-pix_fmt', 'yuv420p', '-threads', '1']
def clip(c):
    k, _, d = c; o = f'{W}/{k}.mp4'; f, de, *rev = PRISE.get(k, [k, .05])
    if k == 'e5s7_p3' and os.path.exists(o): return
    if os.path.exists(o) and os.path.getmtime(o) > os.path.getmtime(f'{PL}/v_{f}_00001_.mp4' if k != 'ep3s1' else f'{PL}/ep3s1.mp4'): return
    if k == 'e5s7_p3': return subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fleur_etoiles.py'), f'{TI}/fleur.png', o], check=True)   # le jasmin d'étoiles, dessiné par programme
    if k == 'ep3s1': return ff('-i', f'{PL}/ep3s1.mp4', '-t', str(d), *X, o)
    n = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{PL}/v_{f}_00001_.mp4'], capture_output=True, text=True).stdout); de = max(0, min(de, n - .07 - d))
    # 16 → 25 images par seconde d'abord en petit (mouvement), puis agrandi ; ici les deux fichiers sont mélangés à moitié pour garder la douceur
    ff('-i', f'{PL}/hd_{f}_00001_.mp4', '-i', f'{PL}/v_{f}_00001_.mp4', '-filter_complex', f'[1:v]scale=1920:1108:flags=lanczos[b];[0:v][b]blend=all_mode=average,crop=1920:1080,trim={de}:{de + d + .2},{'reverse,' if rev else ''}setpts=PTS-STARTPTS,minterpolate=fps=25:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=0:scd=none,tpad=stop_mode=clone:stop_duration=1,trim=0:{d},setpts=PTS-STARTPTS[x]', '-map', '[x]', *X, o)
def image():
    with ThreadPoolExecutor(2) as p: list(p.map(clip, C))
    ff('-loop', '1', '-t', '4.3', '-i', f'{TI}/titre{N}.png', '-loop', '1', '-t', '2.4', '-i', f'{TI}/famille.png', '-filter_complex', "[0:v]fps=25,format=yuv420p,fade=in:d=0.35[a];[1:v]scale=3840:-2,zoompan=z='1+on*0.0006':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=25,format=yuv420p[b];[a][b]xfade=duration=0.6:offset=3.65,trim=0:6[x]", '-map', '[x]', *X, f'{W}/titre.mp4')
    ff('-loop', '1', '-t', '6', '-i', f'{TI}/fin{N}.png', '-vf', 'fps=25,format=yuv420p,fade=in:d=0.6,fade=out:st=5.2:d=0.8', *X, f'{W}/fin.mp4')
    open(f'{W}/l.txt', 'w').write(''.join(f"file '{k}.mp4'\n" for k in ['titre', *[c[0] for c in C], 'fin']))
    ff('-f', 'concat', '-safe', '0', '-i', f'{W}/l.txt', '-vf', f'fade=in:st={T0}:d=0.3,fade=out:st={FIN - .7}:d=0.7:enable=\'lt(t,{FIN})\'' if 0 else 'null', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-maxrate', '5M', '-bufsize', '10M', '-pix_fmt', 'yuv420p', '-g', '50', '-movflags', '+faststart', f'{OUT}/ep{N}.mp4')
# ------------------------------------------------------------------ le son
R = 48000
def lit(n, d=None):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{SO}/cj_son_{n}.mp3', '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).copy(); return x if d is None else x[:int(d * R)]
def norme(x, r): e = np.sqrt((x ** 2).mean(1)); f = e[e > e.max() * .1]; return x * (r / (np.sqrt((f ** 2).mean()) + 1e-6))
def note(f, d, v=1., q=5., h=((1, 1), (2.76, .35), (5.4, .15))): z = np.arange(int(d * R)) / R; y = sum(a * np.sin(2 * np.pi * f * k * z) * np.exp(-z * q * (.6 + .4 * k)) for k, a in h) * np.minimum(1, z * 400); return np.stack([y, y], 1).astype(np.float32) * v
def suite(l, d): y = np.zeros((int(d * R), 2), np.float32); [ajoute(y, note(f, d - a, v, q), a) for a, f, v, q in l]; return y
def ajoute(y, x, a, g=1.): i = max(0, int(a * R)); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g if n > 0 else 0
def bruit(d, c, gen=np.random.default_rng(5)): x = gen.normal(size=int(d * R)); F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); x = np.fft.irfft(F * np.exp(-((f - c) / (c * .7)) ** 2), len(x)); x /= abs(x).max(); return np.stack([x, x], 1).astype(np.float32)
def son():
    Y = np.zeros((int(TOT * R), 2), np.float32); z = np.arange(len(Y)) / R
    mu = norme(lit(f'm{N}'), .11); n = len(Y)
    if len(mu) < n: q = int(3 * R); r = np.linspace(0, 1, q)[:, None]; c = np.concatenate([mu[:-q], mu[-q:] * np.sqrt(1 - r) + mu[int(8 * R):int(8 * R) + q] * np.sqrt(r), mu[int(8 * R) + q:]]); mu = c
    fm = mu[-int(9 * R):] if len(mu) < n else None; mu = mu[:n].copy()
    g = np.ones(n)                                                    # la musique baisse sous chaque voix
    for a, b in M.values(): g[max(0, int((a - .25) * R)):int((b + .1) * R)] = .36
    k = int(.3 * R); g = np.convolve(np.pad(g, (k, k), 'edge'), np.ones(k) / k, 'same')[k:-k]; mu *= g[:, None]; Y += mu
    amb = norme(lit({3: 'oasis', 4: 'arene', 5: 'nuit'}[N]), {3: .03, 4: .028, 5: .03}[N]); A = np.tile(amb, (int(n / len(amb)) + 2, 1))[:n]; e = np.clip((z - T0 + .5) / 1., 0, 1) * np.clip((FIN + .6 - z) / 1.2, 0, 1); Y += A * e[:, None]
    P = lambda k, x, d=0., g=1.: ajoute(Y, x, D[f'e{N}s{k}'][0] + d, g) if f'e{N}s{k}' in D else print('?', k)
    B = lambda n, r=.09, d=None: norme(lit(n, d), r); magie = B('magie', .06); cl = B('cloches', .08)
    trois = suite([(0, 380, .5, 14), (.75, 880, .3, 4), (1.35, 988, .26, 4), (1.95, 1175, .24, 3.4)], 4); etoiles = suite([(i * .28, f, .13, 2.6) for i, f in enumerate([784, 880, 988, 1175, 1319, 1568, 1760, 1976, 2349, 2637])], 5)
    if N == 3:
        P('2_p1', magie, .3, .8); P('2_p2', bruit(1.6, 190) * (.5 + .5 * np.sin(2 * np.pi * 34 * np.arange(int(1.6 * R)) / R))[:, None].astype(np.float32), .9, .12); P('2_p2', magie, 1.2, .8)
        [P('3_p2', bruit(.09, 700 + 90 * i), .5 + .17 * i + .05 * (i % 3), .16) for i in range(9)]; P('4_p1', B('fennec', .07), .7); P('4_p2', B('fennec', .03), 1.5); P('5_p1', bruit(.5, 260), .7, .22)
        P('6_p1', bruit(.12, 420), 2.6, .5); P('6_p2', B('filet', .1), 0); P('6_b', B('filet', .05), 0); P('7_p1', B('filet', .05), 0); P('7_p2', trois, .5); P('7_p3', magie, .6); P('7_p3', B('fennec', .03), 2.2)
    if N == 4:
        P('1_p1', magie, .2, .7); P('2_p1', bruit(.7, 600), .6, .14); P('2_p1', magie, .9, .5); P('3_p1', B('clap', .12), .7); P('3_b', B('oisillon', .04), .1); P('4_a', B('klaxon', .1), .12); P('4_p1', B('oisillon', .08), .4); P('4_p2', B('oisillon', .05), 1.1)
        P('5_p1', B('hirondelles', .06), 0); P('5_p2', B('oisillon', .06), .8); P('6_a', magie, .2, .7); P('6_p1', magie, .1, .8); P('6_p2', B('envol', .1), .5); P('7_p1', B('hirondelles', .09), 0); P('7_p2', B('rires', .09), .2); P('7_p2', B('klaxon', .06), 2.6); P('7_p3', B('hirondelles', .05), .4); P('7_p3', magie, 1.2, .8)
    if N == 5:
        P('1_p1', suite([(i * .22, f, .16, 4) for i, f in enumerate([1568, 1319, 1175, 988, 784])], 3), 2.0); P('2_p1', B('chamelon', .09), 1.0); P('2_p1', cl[:int(1.1 * R)], 2.9, .5); P('2_p2', cl[:int(1.1 * R)], 1.6, .7); P('3_p1', etoiles, .1, .6)
        [P('3_p2', bruit(.16, 330), .3 + .55 * i, .1) for i in range(8)]; P('4_p1', B('mache', .07), .6); P('4_p2', B('mache', .08), .2); P('5_p1', cl, .3, 1.1); P('5_p2', cl[:int(2.2 * R)], .2, .35); P('6_p1', B('chamelon', .07), 1.0); P('6_p1', cl[:int(1.1 * R)], .3, .4)
        P('7_p1', magie, .2, 1.1); P('7_p3', etoiles, .4, .9)
    Y *= (np.clip(z / .4, 0, 1) * np.clip((TOT - z) / 1.6, 0, 1))[:, None]; pic = np.abs(Y).max(); Y = np.tanh(Y * 1.0) if pic > .95 else Y; print('pic', round(float(pic), 2))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', f'{OUT}/ep{N}-fond.m4a'], input=Y.astype(np.float32).tobytes(), check=True)
if QUOI in ('image', 'tout'): image()
if QUOI in ('son', 'tout'): son()
