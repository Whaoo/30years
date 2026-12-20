#!/bin/bash
# Image de contrôle d'une passe : rend <plan> aux instants <t1,t2,…> depuis l'atelier (port 8935),
# garde les images pleines dans rendu/tests/<nom>/ et colle une bande côte à côte (960 px de large chacune) dans rendu/tests/<nom>.jpg.
#   bash essai.sh p13 1.5,6.5 p13-r2-1 [N]
set -e
PLAN=$1; TS=$2; NOM=$3
[ -n "$4" ] && export N=$4   # sinon : le « blur » du plan, ou 8
R=/c/Users/louis/Documents/aiprojects/30years/rendu
export PATH="/c/Users/louis/tools/node-v26.15.1-win-x64:$PATH" PLAYWRIGHT_BROWSERS_PATH='C:\Users\louis\tools\ms-playwright'
FF=/c/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe
mkdir -p "$R/tests/$NOM"
PORT=8935 NOJOURNAL=1 node "$R/outils/plans-pc.cjs" stills "$PLAN" "$TS" "$R/tests/$NOM"
mapfile -t F < <(ls "$R/tests/$NOM"/*.jpg | sort)
IN=(); FIL=""; K=${#F[@]}
for i in "${!F[@]}"; do IN+=(-i "${F[$i]}"); FIL+="[$i:v]scale=960:540[v$i];"; done
if [ "$K" -eq 1 ]; then cp "${F[0]}" "$R/tests/$NOM.jpg"; exit 0; fi
for i in "${!F[@]}"; do FIL+="[v$i]"; done
"$FF" -v error -y "${IN[@]}" -filter_complex "${FIL}hstack=inputs=$K" -q:v 3 "$R/tests/$NOM.jpg"
echo "ok $R/tests/$NOM.jpg"
