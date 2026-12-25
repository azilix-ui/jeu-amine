"""Reel Tarsif (25/12) : la partie de Salma, voix de Lucie. python3 docs/insta/tarsif-salma.py <salma.MP4> <voix.mp3> <musique.mp3> <cadre.png> <dossier de sortie>
SEG : morceaux gardés (début, fin, vitesse) ; les réflexions sont accélérées, les bons moments à la vitesse normale. La voix du jeu (« la caisse est coincée ») est coupée : Lucie le dit.
VOIX : (début, fin) dans la prise, coupés dans les silences, et moment dans la vidéo finie. À la fin, une carte de victoire faite avec les images du jeu (sur l'enregistrement, le menu de l'iPad la cache)."""
import sys, os, subprocess, math, random, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
V, X, M, C, O = sys.argv[1:6]; R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); T = os.path.join(O, 'tmp'); os.makedirs(T, exist_ok=True)
SEG = [(1.4, 10.4, 1.7), (10.4, 17.3, 1.3), (17.3, 20.3, 1), (21.0, 32.4, 1.8), (32.4, 34.4, 1), (34.4, 42.6, 1.8), (42.6, 45, 1), (45, 50, 1.5), (50, 51.95, 1)]
FIN = 6.4; jeu = sum((b - a) / s for a, b, s in SEG); D = jeu + FIN
def sort(t):   # moment dans l'enregistrement -> moment dans la vidéo finie
    o = 0
    for a, b, s in SEG:
        if t < b: return o + max(0, t - a) / s
        o += (b - a) / s
    return o
VOIX = [(0, 3.3, .15), (3.45, 5.95, 3.95), (5.98, 7.1, sort(12.95) - .62), (7.12, 8.0, sort(12.95) + .75), (8.05, 10.1, sort(17.3) + .15), (10.2, 13.5, sort(21) + .1), (13.55, 14.5, sort(33.5) - .3), (14.6, 17.05, sort(35.6)), (17.1, 17.9, sort(44.05) - .2),
        (17.95, 19.95, sort(45.6)), (20.0, 20.95, sort(51.38) - .3), (20.98, 23.1, jeu + .35), (23.18, 26.24, jeu + 2.95)]
r = lambda *a: subprocess.run(['ffmpeg', '-y', '-v', 'error', *map(str, a)], check=True)
# --- la carte de victoire
W, H, N = 1280, 892, round(FIN * 30); img = lambda n: Image.open(f'{R}/jeux/tarsif/img/{n}.webp'); F = '/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'; f = lambda t: ImageFont.truetype(F, t)
bg = img('fond_testour').convert('RGB').resize((1586, 892), Image.LANCZOS).crop((153, 0, 1433, 892)); bg = cv2.GaussianBlur(np.asarray(bg), (0, 0), 7); bg = (bg * np.array([.62, .5, .5])).astype(np.uint8)
def etoile(t): 
    im = Image.new('RGBA', (t * 4, t * 4)); p = [(2 * t + (1.9 if i % 2 == 0 else .82) * t * math.sin(i * math.pi / 5), 2.1 * t - (1.9 if i % 2 == 0 else .82) * t * math.cos(i * math.pi / 5)) for i in range(10)]; ImageDraw.Draw(im).polygon(p, fill=(255, 205, 64), outline=(196, 120, 20), width=t // 9); return im.resize((t, t), Image.LANCZOS)
sa = img('salma_joie'); sa = sa.resize((round(sa.width * 1.28), round(sa.height * 1.28)), Image.LANCZOS); st = etoile(120); random.seed(7)
conf = [(random.uniform(0, W), random.uniform(-900, -20), random.uniform(170, 330), random.uniform(0, 6), random.choice([(240, 80, 70), (255, 206, 80), (70, 170, 220), (250, 250, 245), (90, 180, 110)])) for _ in range(110)]
rebond = lambda x: 0 if x <= 0 else 1 if x >= 1 else 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', f'{T}/fin.mp4'], stdin=subprocess.PIPE)
base = Image.fromarray(bg); d = ImageDraw.Draw(base, 'RGBA'); d.rounded_rectangle((300, 96, 980, 830), 44, fill=(255, 246, 228, 245), outline=(200, 74, 40), width=8)
def centre(d, t, y, s, c): d.text(((W - f(s).getlength(t)) / 2, y), t, font=f(s), fill=c)
centre(d, 'Bravo Salma !', 555, 72, (122, 40, 22)); centre(d, '20 poussées', 775 - 12, 36, (122, 40, 22))
for n in range(N):
    t = n / 30; c = base.copy(); y = 118 - round(16 * abs(math.sin(t * 4.2))); c.paste(sa, ((W - sa.width) // 2, y), sa)
    for i in range(3):
        k = rebond((t - .35 - i * .3) / .35)
        if k > 0: z = max(2, round(120 * k)); e = st.resize((z, z), Image.LANCZOS); c.paste(e, (round(640 + (i - 1) * 135 - z / 2), round(708 - z / 2)), e)
    dd = ImageDraw.Draw(c)
    for x, y0, v, ph, col in conf:
        yy = y0 + v * t * 1.5
        if -20 < yy < H: a = math.sin(t * 5 + ph); xx = x + 22 * math.sin(t * 2 + ph); dd.polygon([(xx - 8, yy - 5 * a), (xx + 8, yy - 5 * a - 3), (xx + 8, yy + 5 * a), (xx - 8, yy + 5 * a + 3)], fill=col)
    p.stdin.write(np.asarray(c).tobytes())
p.stdin.close(); p.wait()
# --- l'image : le nom de famille en haut de l'iPad est masqué
g = ''.join(f'[v{i}]trim={a}:{b},setpts=(PTS-STARTPTS)/{s},fps=30[w{i}];' for i, (a, b, s) in enumerate(SEG)); n = len(SEG)
r('-i', V, '-i', f'{T}/fin.mp4', '-filter_complex', f"[0:v]delogo=x=244:y=3:w=84:h=28,split={n}{''.join(f'[v{i}]' for i in range(n))};{g}{''.join(f'[w{i}]' for i in range(n))}concat=n={n}:v=1:a=0,setsar=1[j];[1:v]setsar=1,fps=30[k];[j][k]concat=n=2:v=1:a=0,format=yuv420p[o]", '-map', '[o]', '-c:v', 'libx264', '-preset', 'fast', '-crf', 18, f'{T}/image.mp4')
# --- le son : les petits bruits du jeu, la musique, Lucie
a = ''.join(f"[a{i}]atrim={x}:{y},asetpts=PTS-STARTPTS,atempo={s}[b{i}];" for i, (x, y, s) in enumerate(SEG))
r('-i', V, '-filter_complex', f"[0:a]volume=0:enable='between(t,17.8,20.7)',volume=7dB,asplit={n}{''.join(f'[a{i}]' for i in range(n))};{a}{''.join(f'[b{i}]' for i in range(n))}concat=n={n}:v=0:a=1,afade=t=out:st={jeu - .15}:d=0.15,apad=whole_dur={D}[o]", '-map', '[o]', '-ar', 48000, f'{T}/jeu.wav')
s = ''.join(f"[0:a]atrim={x}:{y},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={y - x - .04}:d=0.04,adelay={round(q * 1000)}:all=1[s{i}];" for i, (x, y, q) in enumerate(VOIX)); m = len(VOIX)
r('-i', X, '-filter_complex', f"{s}anullsrc=r=44100:cl=mono:d={D}[z];[z]{''.join(f'[s{i}]' for i in range(m))}amix=inputs={m + 1}:normalize=0:duration=first,volume=11dB,alimiter=limit=0.9[o]", '-map', '[o]', '-ar', 48000, '-ac', 2, f'{T}/voix.wav')
r('-i', M, '-i', M, '-i', f'{T}/voix.wav', '-i', f'{T}/jeu.wav', '-filter_complex', f"[0:a][1:a]acrossfade=d=1.2,atrim=0:{D},volume=-9dB,afade=t=in:d=0.3,afade=t=out:st={D - 1.3}:d=1.3,aresample=48000[m];[2:a]asplit[v][k];[m][k]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=380[mm];[v][mm][3:a]amix=inputs=3:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[o]", '-map', '[o]', '-t', D, f'{T}/son.wav')
A = ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']; E = ['-c:v', 'libx264', '-preset', 'fast', '-crf', '20']
r('-i', f'{T}/image.mp4', '-i', f'{T}/son.wav', '-map', '0:v', '-map', '1:a', '-t', D, *E, *A, f'{O}/tarsif salma - voix off.mp4')
r('-i', f'{T}/image.mp4', '-i', f'{T}/son.wav', '-loop', 1, '-framerate', 30, '-i', C, '-filter_complex', '[0:v]scale=1080:752:flags=lanczos[g];[2:v][g]overlay=0:584:shortest=1,format=yuv420p[o]', '-map', '[o]', '-map', '1:a', '-t', D, *E, *A, f'{O}/tarsif salma - reel.mp4')
print('durée', round(D, 2), 'voix à', [round(q, 2) for *_, q in VOIX], 'fins', [round(q + y - x, 2) for x, y, q in VOIX])
