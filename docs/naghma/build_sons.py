#!/usr/bin/env python3
"""Naghma (02/01/2027) : les notes et les percussions, à partir de VCSL (Versilian Community Sample Library,
   https://github.com/sgossner/VCSL, licence CC0 1.0 : domaine public).
   Usage : python3 -I docs/naghma/build_sons.py <dossier du clone VCSL> jeux/naghma/sons
   Chaque son est coupé à son attaque, mis en mono, accordé (les centièmes mesurés), nivelé et fondu à la fin."""
import subprocess, sys, os, glob
import numpy as np
SRC, DST = sys.argv[1], sys.argv[2]; SR = 44100
os.makedirs(DST, exist_ok=True)
tous = {os.path.basename(p): p for p in glob.glob(SRC + '/**/*.wav', recursive=True)}
def lit(n, sr=SR):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',tous[n],'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def ralentit(x, r):            # r < 1 : plus grave
    n=int(len(x)/r); return np.interp(np.arange(n)*r, np.arange(len(x)), x).astype(np.float32)
def fait(nom, wav, duree, fondu, cents=0, octave=0, rms=.16, pic=.9, kb=80, seuil=.03, brut=None):
    x = lit(wav); x -= x.mean(); r = 2**(octave - cents/1200)
    if abs(r-1)>1e-5: x = ralentit(x, r)
    i = int(np.argmax(np.abs(x) > seuil*np.abs(x).max())); x = x[max(0,i-int(.003*SR)):][:int(duree*SR)]
    a = x[:int(.6*SR)]; g = min(rms/np.sqrt((a**2).mean()), pic/np.abs(x).max()); x = x*g
    x[:60] *= np.linspace(0,1,60); n=min(len(x),int(fondu*SR)); x[-n:] *= np.linspace(1,0,n)**1.6
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',f'{kb}k',f'{DST}/{nom}.mp3'],input=x.astype(np.float32).tobytes(),check=True)
B={'C':0,'C#':1,'D':2,'E':4,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
# piano (Steinway B) : les noms sont justes ; c = l'écart mesuré en centièmes
P={'C3':3,'E3':3,'G#3':1,'C4':9,'E4':3,'G#4':2,'C5':10,'E5':1,'G#5':-1,'C6':5}
for k,c in P.items(): fait('p%d'%(12*(int(k[-1])+1)+B[k[:-1]]),f'JHPiano_Sus_Close_{k}_vl3_rr1.wav',3.4,1.6,c,rms=.15)
# luth (strumstick) : noms une octave trop bas
L={'D3':('2',10),'E3':('3',1),'G3':('3',1),'A3':('3',3),'B3':('3',0),'D4':('3',2),'E4':('3',2),'G4':('3',-2),'A4':('3',0)}
for k,(s,c) in L.items(): fait('l%d'%(12*(int(k[-1])+2)+B[k[:-1]]),f'Strumstick_Finger_Str{s}_Main_{k}_vl3_rr1.wav',2.4,1.1,c,rms=.15)
# « qanoun » : psaltérion pincé, joué une octave plus bas (le même timbre du grave à l'aigu)
Q={'A#3':(1,4),'C4':(1,0),'D4':(1,0),'E4':(2,1),'F#4':(1,0),'G#4':(3,-1),'A#4':(1,-1),'C5':(1,0),'D5':(1,-2),'F#5':(3,-2)}
for k,(r,c) in Q.items(): fait('q%d'%(12*(int(k[-1])+1)+B[k[:-1]]),f'BowedPsaltery_{k}_Main_Pluck_rr{r}.wav',2.8,1.4,c,octave=-1,rms=.15)
# flûte à bec ténor, noms une octave trop bas
F={'C3':5,'D3':2,'E3':4,'F#3':0,'G3':11,'A3':5,'B3':0,'C4':0,'D4':-3,'E4':-2,'G4':2,'A4':5}
for k,c in F.items(): fait('f%d'%(12*(int(k[-1])+2)+B[k[:-1]]),f'TenRecorder_SusVib_{k}_rr1_Main.wav',4.2,.5,c,rms=.13,seuil=.08)
# percussions
for n,w,d,r in [('doum1','Darbuka_1_hit_vl2_rr1',.9,.3),('doum2','Darbuka_1_hit_vl2_rr2',.9,.3),('tek1','Darbuka_2_hit_vl2_rr1',.5,.2),('tek2','Darbuka_2_hit_vl2_rr2',.5,.2),
 ('ka1','Darbuka_4_hit_vl2_rr1',.4,.15),('ka2','Darbuka_4_hit_vl2_rr2',.4,.15),('bendir1','HDrumL_Hit_v3_rr1_Sum',1.3,.24),('bendir2','HDrumL_Hit_v3_rr2_Sum',1.3,.24),
 ('sec1','HDrumS_HitMuted_v3_rr1_Sum',.5,.18),('sagat1','Fing_Cymb',1.4,.1),('tar1','Tamb1_Hit_v2_rr1_Mid',.5,.13),('tar2','Tamb1_Shake_rr1_Mid',.35,.09),
 ('mains1','Clap_rr1',.5,.18),('mains2','Clap_rr2',.5,.18),('mains3','Clap_rr3',.5,.18)]:
    fait(n,w+'.wav',d,d*.5,rms=r,kb=96)
