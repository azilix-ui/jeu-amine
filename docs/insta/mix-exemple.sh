# Le mixage du Reel du 06/12 (insta\06-12), à lancer dans le dossier de la vidéo sur l'ordinateur du papa (bash + ffmpeg).
# À adapter : D (durée de la vidéo), les coupes de la voix (atrim, d'après les mots horodatés de Scribe) et leurs moments (adelay, en ms),
# la taille de la vidéo dans le cadre (scale / overlay : valeurs affichées par docs/insta/cadre.py).
set -e
D=46.65
# 1. la voix : chaque phrase posée sur son moment (la piste muette anullsrc donne la bonne durée)
ffmpeg -y -v error -i voix.mp3 -filter_complex "
[0:a]asplit=7[a1][a2][a3][a4][a5][a6][a7];
[a1]atrim=0:6.05,asetpts=PTS-STARTPTS,adelay=400:all=1[s1];
[a2]atrim=6.05:12.31,asetpts=PTS-STARTPTS,adelay=6800:all=1[s2];
[a3]atrim=12.31:14.55,asetpts=PTS-STARTPTS,adelay=15000:all=1[s3];
[a4]atrim=14.55:19.23,asetpts=PTS-STARTPTS,adelay=23000:all=1[s4];
[a5]atrim=19.23:20.70,asetpts=PTS-STARTPTS,adelay=35500:all=1[s5];
[a6]atrim=20.70:23.62,asetpts=PTS-STARTPTS,adelay=39000:all=1[s6];
[a7]atrim=23.62:25.81,asetpts=PTS-STARTPTS,adelay=43000:all=1[s7];
anullsrc=r=44100:cl=mono:d=$D[z];[z][s1][s2][s3][s4][s5][s6][s7]amix=inputs=8:normalize=0:duration=longest[o]" -map "[o]" -ar 48000 -ac 2 voix-calee.wav
# 2. la musique en boucle (fondu enchaîné), entrée et sortie en douceur
ffmpeg -y -v error -i musique.mp3 -filter_complex "[0:a]asplit[m1][m2];[m1][m2]acrossfade=d=2,atrim=0:$D,asetpts=PTS-STARTPTS,afade=t=in:d=0.6,afade=t=out:st=44.4:d=2.2,volume=0.6[o]" -map "[o]" -ar 48000 -ac 2 musique-boucle.wav
# 3. la musique baisse quand Céline parle, volume final, et le cadre de la famille
ffmpeg -y -hide_banner -loglevel error -loop 1 -framerate 30 -i cadre-reel.png -i sidibousaid.MP4 -i voix-calee.wav -i musique-boucle.wav -filter_complex "
[1:v]scale=1080:752:flags=lanczos,setsar=1[v];[0:v][v]overlay=0:584:shortest=1,format=yuv420p[o];
[2:a]asplit[vx][sc];[3:a][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=450[md];
[vx][md]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5,aresample=48000[a]" \
 -map "[o]" -map "[a]" -t $D -c:v libx264 -preset veryfast -crf 19 -r 30 -c:a aac -b:a 192k -movflags +faststart "sidi-bou-said - reel famille.mp4"
