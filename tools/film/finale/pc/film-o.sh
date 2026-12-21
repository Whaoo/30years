#!/bin/bash
# rendu final des plans sous la banquise : film-o.sh o1,o3 [suffixe du journal de rendu]
export PATH="/c/Users/louis/tools/node-v26.15.1-win-x64:$PATH" PLAYWRIGHT_BROWSERS_PATH='C:\Users\louis\tools\ms-playwright' SS=${SS:-4}
cd /c/Users/louis/Documents/aiprojects/30years-film/tools/film/finale/pc && node plongee.cjs film "$1" > /c/Users/louis/Documents/aiprojects/30years/rendu/rendu-o$2.log 2>&1; echo "fin $?" >> /c/Users/louis/Documents/aiprojects/30years/rendu/rendu-o$2.log
