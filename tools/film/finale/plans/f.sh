#!/bin/bash
# ./f.sh <plan> <temps,…> : sert www/ et prend les images de contrôle
cd /home/claude/finale && (cd www && python3 -m http.server 8934 >/dev/null 2>&1 & echo $! > /tmp/fsrv.pid); sleep 0.7; nice -n 10 node fshoot.cjs "$@"; pkill -f "http.server 8934" 2>/dev/null; true
