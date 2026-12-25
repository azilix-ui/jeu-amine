#!/usr/bin/env python3
"""Cinéma Jasmin, dernier plan de l'épisode 5 : les étoiles dessinent un jasmin, pétale après pétale (Wan déformait la fleur). python3 fleur_etoiles.py <image FLUX i_e5s7_p3_3> <sortie.mp4>"""
import sys, subprocess, numpy as np, cv2
a = cv2.cvtColor(cv2.imread(sys.argv[1]), cv2.COLOR_BGR2RGB); W, H, D = 1920, 1080, 5.0; X0, X1, Y0, Y1 = 405, 880, 85, 530
ciel = a.copy(); p = cv2.flip(a[Y0 - 80:Y1 - 80, 1280 - (X1 - X0):1280], 1); m = np.zeros((Y1 - Y0, X1 - X0), np.float32); cv2.ellipse(m, ((X1 - X0) // 2, (Y1 - Y0) // 2), (205, 192), 0, 0, 360, 1, -1); m = cv2.GaussianBlur(m, (0, 0), 14)[..., None]
b = a[Y0:Y1, X0:X1].astype(np.float32); q = p.astype(np.float32); q += (np.array([np.median(b[:, :30], axis=(0, 1))]) - np.median(q[:, :30], axis=(0, 1))) * .6; ciel[Y0:Y1, X0:X1] = np.clip(b * (1 - m) + q * m, 0, 255)
R = lambda i: cv2.resize(i, (W, H), interpolation=cv2.INTER_CUBIC); A, C = R(a), R(ciel); k = W / 1280; y, x = np.mgrid[0:H, 0:W].astype(np.float32); r = np.hypot(x - 642 * k, y - 332 * k); t = (np.degrees(np.arctan2(x - 642 * k, -(y - 332 * k))) + 30) % 360; pet = (t // 60).astype(int)
L = cv2.cvtColor(C, cv2.COLOR_RGB2GRAY); et = cv2.dilate(((L > 120) & (y < 480 * k)).astype(np.uint8), np.ones((3, 3))); n, lab = cv2.connectedComponents(et); g = np.random.default_rng(3); ph, vi = g.uniform(0, 6.28, n).astype(np.float32), g.uniform(2, 6, n).astype(np.float32)
f = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '25', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-pix_fmt', 'yuv420p', sys.argv[2]], stdin=subprocess.PIPE)
for i in range(int(D * 25)):
    s = i / 25; al = np.zeros((H, W), np.float32)
    for j in range(6): u = min(1, max(0, (s - .5 - j * .38) / .7)); u = u * u * (3 - 2 * u); al[pet == j] = np.clip((u * 260 * k - r[pet == j]) / 26, 0, 1)
    al = np.maximum(al, np.clip((min(1, s / .5) * 34 * k - r) / 20, 0, 1)); al = cv2.GaussianBlur(al, (0, 0), 3); tw = (1 + .33 * np.sin(ph + vi * s))[lab]; tw[lab == 0] = 1
    c = cv2.blendLinear(A, cv2.convertScaleAbs(C.astype(np.float32) * tw[..., None]), al, 1 - al)
    z = 1.05 - .05 * s / D; M = np.float32([[z, 0, (1 - z) * W / 2], [0, z, (1 - z) * H * .6]]); f.stdin.write(cv2.warpAffine(c, M, (W, H), flags=cv2.INTER_LINEAR).tobytes())
f.stdin.close(); f.wait()
