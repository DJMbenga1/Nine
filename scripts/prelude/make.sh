#!/usr/bin/env bash
# Draws, scores and encodes the prelude into public/prelude.webm and public/prelude.mp4.
# Needs Node with Playwright's Chromium, Python 3 with numpy and scipy, and ffmpeg (libvpx-vp9, libopus, libx264).
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
work=${PRELUDE_WORK:-$(mktemp -d)}
mkdir -p "$work"
echo "working in $work"

# The film: bundled from film.ts, which draws with the game's own art.
"$root/node_modules/.bin/esbuild" "$here/film.ts" --bundle --format=iife --platform=browser --outfile="$work/film.js" --log-level=warning
sed "s#%FONTS%#file://$root/node_modules#" "$here/film.html" > "$work/film.html"
rm -rf "$work/frames"
node "$here/capture.cjs" "$work/film.html" "$work/frames" 30 1.5

# The score, then set to a quiet -22 LUFS: the game plays it at the effects volume.
python3 -I "$here/score.py" "$work/score_raw.wav"
lufs=$(ffmpeg -hide_banner -nostats -i "$work/score_raw.wav" -af ebur128 -f null - 2>&1 | grep -A3 Summary | awk '/I:/ {print $2}')
gain=$(python3 -c "print(-22 - ($lufs))")
ffmpeg -y -loglevel error -i "$work/score_raw.wav" -af "volume=${gain}dB" "$work/score.wav"

ffmpeg -y -loglevel error -framerate 30 -i "$work/frames/f%04d.png" -i "$work/score.wav" -vf "scale=1600:900:flags=lanczos" \
  -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -pix_fmt yuv420p -c:a libopus -b:a 96k -shortest "$root/public/prelude.webm"
ffmpeg -y -loglevel error -framerate 30 -i "$work/frames/f%04d.png" -i "$work/score.wav" -vf "scale=1600:900:flags=lanczos" \
  -c:v libx264 -crf 25 -preset slow -tune animation -pix_fmt yuv420p -c:a aac -b:a 128k -shortest -movflags +faststart "$root/public/prelude.mp4"
ls -la "$root/public/prelude.webm" "$root/public/prelude.mp4"
