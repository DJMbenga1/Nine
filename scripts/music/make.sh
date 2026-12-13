#!/bin/sh
# Render the three pieces as loops, copy them into public/music, and print each loop. If a piece's length
# changed, copy its loopEnd into TRACKS in src/music.ts.
set -e
cd "$(dirname "$0")"
for piece in nocturne table omen workshop defeat; do
  GAME=1 python3 "$piece.py"
done
cp game/study.mp3 game/table.mp3 game/omen.mp3 game/workshop.mp3 game/defeat.mp3 ../../public/music/
for name in study table omen workshop defeat; do
  echo "$name: $(cat game/$name.json)"
done
