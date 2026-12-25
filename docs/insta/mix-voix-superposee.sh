# Voix off dessin animé (Lulu) posée PAR-DESSUS le son de l'enregistrement (25/12, « zaghoan.MP4 » : en fait Dougga). bash mix-voix-superposee.sh <video> <voix> <dossier de sortie> <cadre1.png> [cadre2.png…]
# Le son d'origine (jeu + réactions d'Amine) reste entendu : il baisse seulement pendant que Lulu parle. P = début fin (dans la voix, d'après les mots horodatés) et moment dans la vidéo.
# La 1re phrase a été refaite (« En route vers Dougga ! ») : ffmpeg concat de la nouvelle prise (6,45 s, complétée à 6,5) et de l'ancienne à partir de 6,5 s.
# Fin : on coupe avant le menu (FIN), et la danse de la victoire (BIS → FIN) repart à l'envers puis à l'endroit, le temps de l'appel.
set -e
V=$1; X=$2; O=$3; shift 3; FIN=38.2; BIS=36.3; D=41.9
P="0:6.45:0.25 6.7:8.08:8.45 8.09:10.05:10.25 10.15:11.9:13.2 11.91:13.2:19.25 13.3:15.25:22.45 15.35:17:27.9 17.03:18.55:29.65 18.63:20.65:33.4 20.75:23.05:35.6 23.19:26.46:38.35"
f=""; n=0; m=""; for p in $P; do IFS=: read a b t <<< "$p"; ms=$(python3 -c "print(round($t*1000))"); d=$(python3 -c "print($b-$a-.04)"); f="$f[0:a]atrim=$a:$b,asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=$d:d=0.04,adelay=$ms:all=1[s$n];"; m="$m[s$n]"; n=$((n+1)); done
ffmpeg -y -v error -i "$X" -filter_complex "${f}anullsrc=r=44100:cl=mono:d=$D[z];[z]${m}amix=inputs=$((n+1)):normalize=0:duration=first,volume=${GAIN:-5}dB,alimiter=limit=0.9[o]" -map "[o]" -ar 48000 -ac 2 $O/voix-calee.wav
ffmpeg -y -v error -i "$V" -i $O/voix-calee.wav -filter_complex "
[0:a]volume=-3dB,asplit[a1][a2];[a1]atrim=0:$FIN,asetpts=PTS-STARTPTS,afade=t=out:st=$(python3 -c "print($FIN-.5)"):d=0.5,apad=whole_dur=$D[j1];
[a2]atrim=3.4:7,asetpts=PTS-STARTPTS,volume=0.45,afade=t=in:d=0.4,afade=t=out:st=2.4:d=1.2,adelay=38300:all=1,apad=whole_dur=$D[j2];
[j1][j2]amix=inputs=2:normalize=0:duration=first,aresample=48000[j];[1:a]asplit[v][sc];
[j][sc]sidechaincompress=threshold=0.04:ratio=3:attack=25:release=350[jd];[v][jd]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[o]" -map "[o]" -t $D $O/son.wav
F="[0:v]fps=30,split=3[p][q][r];[p]trim=0:$FIN,setpts=PTS-STARTPTS[p1];[q]trim=$BIS:$FIN,setpts=PTS-STARTPTS,reverse[q1];[r]trim=$BIS:$FIN,setpts=PTS-STARTPTS[r1];[p1][q1][r1]concat=n=3:v=1:a=0,setsar=1"
ffmpeg -y -v error -i "$V" -i $O/son.wav -filter_complex "$F,format=yuv420p[o]" -map "[o]" -map 1:a -t $D -c:v libx264 -preset fast -crf 22 -c:a aac -b:a 192k -movflags +faststart "$O/dougga - voix off.mp4"
for C in "$@"; do n=$(basename "$C" .png)   # un Reel par cadre, le fichier prend le nom du cadre
ffmpeg -y -v error -i "$O/dougga - voix off.mp4" -loop 1 -framerate 30 -i "$C" -filter_complex "[0:v]scale=1080:752:flags=lanczos[g];[1:v][g]overlay=0:584:shortest=1,format=yuv420p[o]" -map "[o]" -map 0:a -t $D -c:v libx264 -preset fast -crf 22 -c:a copy -movflags +faststart "$O/$n.mp4"; done
