#!/bin/bash
# planche-contact (image du milieu de chaque plan, légendée) + bout-à-bout 720p crf 20
FF=/c/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe
L=/c/Users/louis/Documents/aiprojects/30years/rendu/livraison
cd "$L" || exit 1
declare -A VUE=([p01]="3e personne" [p02]="contre-plongée" [p03]="3e personne" [p04]="ses yeux" [p05]="ses yeux" [p06]="ses yeux" [p07]="contre-plongée" [p08]="ses yeux" [p09]="3e personne" [p10]="3e pers., de dos" [p11]="3e personne" [p12]="aérien" [p13]="contre-plongée" [p14]="3e personne" [p15]="ses yeux")
in=(); f=""; i=0
for p in p01 p02 p03 p04 p05 p06 p07 p08 p09 p10 p11 p12 p13 p14 p15; do
  in+=(-i "$p-b.jpg")
  f+="[$i:v]scale=480:270,drawbox=y=ih-30:w=iw:h=30:color=black@0.6:t=fill,drawtext=fontfile='C\\:/Windows/Fonts/arial.ttf':text='$p · ${VUE[$p]}':x=10:y=h-23:fontsize=17:fontcolor=white[v$i];"
  i=$((i+1))
done
lay=""; for r in 0 1 2; do for c in 0 1 2 3 4; do lay+="$((c*480))_$((r*270))|"; done; done; lay=${lay%|}
"$FF" -y -v error "${in[@]}" -filter_complex "${f}$(for k in $(seq 0 14); do printf '[v%d]' $k; done)xstack=inputs=15:layout=$lay" -q:v 3 planche.jpg && echo planche ok
ls p??.mp4 | sed 's/^/file /' > liste.txt
"$FF" -y -v error -f concat -safe 0 -i liste.txt -vf scale=1280:720:flags=lanczos -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart premier-jet.mp4 && echo premier-jet ok
rm -f liste.txt
