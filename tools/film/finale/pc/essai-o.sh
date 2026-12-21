#!/bin/bash
# essais des plans sous la banquise : essai-o.sh "o1:0.5,2,4" "o3:1,3,5" … -> tests/ess-oN.jpg (bandes) et tests/ess-tout.jpg ; au plus 3 pages à la fois
export PATH="/c/Users/louis/tools/node-v26.15.1-win-x64:$PATH" PLAYWRIGHT_BROWSERS_PATH='C:\Users\louis\tools\ms-playwright'
export W=${W:-960} H=${H:-540}; FF=/c/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe
PC=/c/Users/louis/Documents/aiprojects/30years-film/tools/film/finale/pc; O='C:/Users/louis/Documents/aiprojects/30years/rendu/tests/ess'
cd /c/Users/louis/Documents/aiprojects/30years/rendu/tests || exit 1
node --check $PC/plongee.js || exit 1; node --check $PC/plongee.cjs || exit 1
k=0; for q in "$@"; do rm -f ess-${q%%:*}-*.jpg; node $PC/plongee.cjs stills "$q" "$O" & k=$((k+1)); [ $((k%3)) = 0 ] && wait; done; wait
v=(); for q in "$@"; do p=${q%%:*}; l=($(ls ess-$p-*.jpg | sort -t- -k3 -n)); n=${#l[@]}; i=(); for f in "${l[@]}"; do i+=(-i $f); done
  if [ $n -gt 1 ]; then $FF -y -v error "${i[@]}" -filter_complex "hstack=$n,scale=${LARG:-1920}:-2" -q:v 3 ess-$p.jpg; else cp ${l[0]} ess-$p.jpg; fi; v+=(-i ess-$p.jpg); done
[ $# -gt 1 ] && $FF -y -v error "${v[@]}" -filter_complex "vstack=$#" -q:v 3 ess-tout.jpg; echo ok
