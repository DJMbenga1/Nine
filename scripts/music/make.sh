#!/usr/bin/env bash
# Renders every scene of the score to listen to, and reports each one's loudness.
# Needs Node with Playwright's Chromium and ffmpeg. Usage: scripts/music/make.sh [outDir] [jobs.json]
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
out=${1:-$(mktemp -d)}
jobs=${2:-$here/jobs.json}
work=$(mktemp -d)
mkdir -p "$out"

"$root/node_modules/.bin/esbuild" "$here/render.ts" --bundle --format=iife --platform=browser --outfile="$work/render.js" --log-level=warning
cp "$here/render.html" "$work/render.html"
node "$here/render.cjs" "$work/render.html" "$jobs" "$out"

# Loudness at full music volume. The prelude is mastered to -22 LUFS at the effects volume; the music
# is meant to sit well under that, around -27.
for wav in "$out"/*.wav; do
  lufs=$(ffmpeg -hide_banner -nostats -i "$wav" -af ebur128 -f null - 2>&1 | grep -A3 Summary | awk '/I:/ {print $2}')
  echo "$(basename "$wav" .wav): ${lufs} LUFS"
  ffmpeg -y -loglevel error -i "$wav" -codec:a libmp3lame -q:a 4 "${wav%.wav}.mp3"
done
echo "written to $out"
