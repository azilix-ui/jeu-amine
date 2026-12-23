#!/bin/sh
# Monte la scène 1 de Tozeur : plans ComfyUI (v_* en 832×480 et hd_* agrandis) → ep3s1.mp4 (muet, 1080p, 25 i/s) et ep3s1-fond.m4a
# sh ep3s1.sh <dossier des plans> <fond.wav> <dossier de sortie>
P=$1; B=$2; O=$3
plan() { # nom début durée filtre
  ffmpeg -v error -y -i "$P/hd_$1_00001_.mp4" -i "$P/v_$1_00001_.mp4" -filter_complex "[1:v]scale=1920:1108:flags=lanczos[b];[0:v][b]blend=all_mode=average,crop=1920:1080$4,trim=$2:$(echo "$2+$3+0.2"|bc),setpts=PTS-STARTPTS,minterpolate=fps=25:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=none,trim=0:$3,setpts=PTS-STARTPTS,format=yuv420p[x]" -map "[x]" -r 25 -c:v libx264 -preset veryfast -crf 12 "$O/$1.mp4"; }
plan p1b 0 3.4 ",trim=0:3.3,reverse,setpts=1.12*(PTS-STARTPTS)" & plan p2b 0.05 4.6 "" ; wait
plan p3 0.3 2.0 "" & plan p4b 0.05 4.8 "" ; wait
plan p5 0.2 3.2 ""
printf "file '%s'\n" p1b.mp4 p2b.mp4 p3.mp4 p4b.mp4 p5.mp4 > "$O/liste.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$O/liste.txt" -vf "fade=in:d=0.3,fade=out:st=17.3:d=0.7" -an -c:v libx264 -preset medium -crf 20 -movflags +faststart "$O/ep3s1.mp4"
ffmpeg -v error -y -i "$B" -c:a aac -b:a 160k -movflags +faststart "$O/ep3s1-fond.m4a"
