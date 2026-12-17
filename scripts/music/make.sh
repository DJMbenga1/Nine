#!/bin/sh
# Render the five pieces as loops, copy them into public/music, and print each loop. The table's two pieces
# come as layers (bed and pulse) that the game plays together. If a piece's length changed, copy its loopEnd
# into TRACKS in src/music.ts.
set -e
cd "$(dirname "$0")"
for piece in nocturne table omen workshop defeat; do
  GAME=1 python3 "$piece.py"
done
cp game/study.mp3 game/table-bed.mp3 game/table-pulse.mp3 game/omen-bed.mp3 game/omen-pulse.mp3 \
  game/workshop.mp3 game/defeat.mp3 ../../public/music/
python3 engraved_workshop.py
python3 workshop_parts.py
python3 workshop_foley.py
python3 chamber.py
for name in study table omen workshop defeat; do
  echo "$name: $(cat game/$name.json)"
done
