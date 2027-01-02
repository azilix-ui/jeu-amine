#!/usr/bin/env python3
"""Naghma (02/01/2027) : les notes et les percussions, à partir de VCSL (Versilian Community Sample Library,
   https://github.com/sgossner/VCSL, licence CC0 1.0 : domaine public).
   Usage : python3 -I docs/naghma/build_sons.py <dossier du clone VCSL> jeux/naghma/sons
   Chaque son est coupé à son attaque, mis en mono, accordé (écart mesuré sur ses trois premières harmoniques), nivelé et fondu à la fin."""
import subprocess, sys, os, glob
import numpy as np
SRC, DST = sys.argv[1], sys.argv[2]; SR = 44100
os.makedirs(DST, exist_ok=True)
tous = {os.path.basename(p): p for p in glob.glob(SRC + '/**/*.wav', recursive=True)}
def lit(n, sr=SR):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',tous[n],'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def ralentit(x, r):            # r < 1 : plus grave
    n=int(len(x)/r); return np.interp(np.arange(n)*r, np.arange(len(x)), x).astype(np.float32)
def ecart(x, f):               # en centièmes de demi-ton, par rapport à la note voulue
    i = int(np.argmax(np.abs(x) > .1*np.abs(x).max())); s = x[i+3000:i+3000+65536]; n = 1 << 20; F = np.abs(np.fft.rfft(s*np.hanning(len(s)), n)); R = []
    for h in (1, 2, 3):
        a, b = [int(f*h*2**(c/1200)*n/SR) for c in (-45, 45)]; k = a + int(np.argmax(F[a:b])); R.append((1200*np.log2(k*SR/n/(f*h)), F[k]))
    return sum(c*v for c, v in R)/sum(v for _, v in R)
def fait(nom, wav, duree, fondu, octave=0, rms=.16, pic=.9, kb=80, seuil=.03, brut=None):
    x = lit(wav); x -= x.mean(); m = int(nom[1:]) - 12*octave if nom[1:].isdigit() else 0; cents = ecart(x, 440*2**((m-69)/12)) if m else 0; r = 2**(octave - cents/1200)
    if abs(r-1)>1e-5: x = ralentit(x, r)
    i = int(np.argmax(np.abs(x) > seuil*np.abs(x).max())); x = x[max(0,i-int(.003*SR)):][:int(duree*SR)]
    a = x[:int(.6*SR)]; g = min(rms/np.sqrt((a**2).mean()), pic/np.abs(x).max()); x = x*g
    x[:60] *= np.linspace(0,1,60); n=min(len(x),int(fondu*SR)); x[-n:] *= np.linspace(1,0,n)**1.6
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{kb}k',f'{DST}/{nom}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
B={'C':0,'C#':1,'D':2,'E':4,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
# piano (Steinway B) : les noms sont justes
for k in 'C3 E3 G#3 C4 E4 G#4 C5 E5 G#5 C6'.split(): fait('p%d'%(12*(int(k[-1])+1)+B[k[:-1]]),f'JHPiano_Sus_Close_{k}_vl3_rr1.wav',3.4,1.6,rms=.15)
# luth (strumstick) : noms une octave trop bas
L={'D3':2,'E3':3,'G3':3,'A3':3,'B3':3,'D4':3,'E4':3,'G4':3,'A4':3}   # la corde
for k,s in L.items(): fait('l%d'%(12*(int(k[-1])+2)+B[k[:-1]]),f'Strumstick_Finger_Str{s}_Main_{k}_vl3_rr1.wav',2.4,1.1,rms=.15)
# « qanoun » : psaltérion pincé, joué une octave plus bas (le même timbre du grave à l'aigu)
Q={'A#3':1,'C4':1,'D4':1,'E4':2,'F#4':1,'G#4':3,'A#4':1,'C5':1,'D5':1,'F#5':3}   # la prise
for k,r in Q.items(): fait('q%d'%(12*(int(k[-1])+1)+B[k[:-1]]),f'BowedPsaltery_{k}_Main_Pluck_rr{r}.wav',2.8,1.4,octave=-1,rms=.15)
# flûte à bec ténor, noms une octave trop bas
for k in 'C3 D3 E3 F#3 G3 A3 B3 C4 D4 E4 G4 A4'.split(): fait('f%d'%(12*(int(k[-1])+2)+B[k[:-1]]),f'TenRecorder_SusVib_{k}_rr1_Main.wav',4.2,.5,rms=.13,seuil=.08)
# percussions
for n,w,d,r in [('doum1','Darbuka_1_hit_vl2_rr1',.9,.3),('doum2','Darbuka_1_hit_vl2_rr2',.9,.3),('tek1','Darbuka_2_hit_vl2_rr1',.5,.2),('tek2','Darbuka_2_hit_vl2_rr2',.5,.2),
 ('ka1','Darbuka_4_hit_vl2_rr1',.4,.15),('ka2','Darbuka_4_hit_vl2_rr2',.4,.15),('bendir1','HDrumL_Hit_v3_rr1_Sum',1.3,.24),('bendir2','HDrumL_Hit_v3_rr2_Sum',1.3,.24),
 ('sec1','HDrumS_HitMuted_v3_rr1_Sum',.5,.18),('sagat1','Fing_Cymb',1.4,.1),('tar1','Tamb1_Hit_v2_rr1_Mid',.5,.13),('tar2','Tamb1_Shake_rr1_Mid',.35,.09),
 ('mains1','Clap_rr1',.5,.18),('mains2','Clap_rr2',.5,.18),('mains3','Clap_rr3',.5,.18)]:
    fait(n,w+'.wav',d,d*.5,rms=r,kb=96)
