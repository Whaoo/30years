#!/bin/bash
# bandes de contrôle : 6 instants réguliers par plan rendu -> tests/oN-bande.jpg, et le tout empilé dans tests/o-bandes.jpg
FF=/c/Users/louis/tools/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe; cd /c/Users/louis/Documents/aiprojects/30years/rendu || exit 1; v=()
for p in "$@"; do n=$(ls images/$p | wc -l); i=(); for k in 0 1 2 3 4 5; do i+=(-i images/$p/f$(printf %05d $((3 + k*(n-8)/5))).jpg); done; $FF -y -v error "${i[@]}" -filter_complex "[0]scale=640:-1[a];[1]scale=640:-1[b];[2]scale=640:-1[c];[3]scale=640:-1[d];[4]scale=640:-1[e];[5]scale=640:-1[f];[a][b][c][d][e][f]xstack=inputs=6:layout=0_0|640_0|1280_0|0_360|640_360|1280_360" -q:v 3 tests/$p-bande.jpg; v+=(-i tests/$p-bande.jpg); done
[ $# -gt 1 ] && $FF -y -v error "${v[@]}" -filter_complex "vstack=$#" -q:v 3 tests/o-bandes.jpg; echo ok
