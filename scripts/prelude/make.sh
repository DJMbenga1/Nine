#!/usr/bin/env bash
# Draws, scores and encodes the prelude. With no argument (or `painted`) it makes the painted film,
# public/prelude.webm and public/prelude.mp4, from film.ts; with `engraved` it makes the engraved
# edition's, public/prelude-engraved.webm and public/prelude-engraved.mp4, from film-engraved.ts.
# Both films are cut to the beats in beats.ts, so the one score fits either.
# Needs Node with Playwright's Chromium, Python 3 with numpy and scipy, and ffmpeg (libvpx-vp9, libopus, libx264).
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
edition=${1:-painted}
case "$edition" in
  painted)
    film=film out=prelude webm_crf=36 mp4_crf=25
    color='' tags=''
    ;;
  engraved)
    # Engraved hatching is fine detail on every frame, so it is encoded harder to stay near the painted
    # film's size. It ends on bare paper over the paper the page is printed on, so its colors are
    # converted and tagged as BT.709, the way the browser will read them, and the paper matches.
    film=film-engraved out=prelude-engraved webm_crf=57 mp4_crf=34
    color=':out_color_matrix=bt709:out_range=tv,format=yuv420p'
    tags='-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv'
    ;;
  *) echo "usage: make.sh [painted|engraved]" >&2; exit 2 ;;
esac
work=${PRELUDE_WORK:-$(mktemp -d)}
mkdir -p "$work"
echo "working in $work"

# The film: bundled from its script, which draws with the game's own art.
"$root/node_modules/.bin/esbuild" "$here/$film.ts" --bundle --format=iife --platform=browser --outfile="$work/film.js" --log-level=warning
sed "s#%FONTS%#file://$root/node_modules#" "$here/$film.html" > "$work/film.html"
rm -rf "$work/frames"
node "$here/capture.cjs" "$work/film.html" "$work/frames" 30 1.5

# The score, then set to a quiet -22 LUFS: the game plays it at the effects volume.
python3 -I "$here/score.py" "$work/score_raw.wav"
lufs=$(ffmpeg -hide_banner -nostats -i "$work/score_raw.wav" -af ebur128 -f null - 2>&1 | grep -A3 Summary | awk '/I:/ {print $2}')
gain=$(python3 -c "print(-22 - ($lufs))")
ffmpeg -y -loglevel error -i "$work/score_raw.wav" -af "volume=${gain}dB" "$work/score.wav"

# $tags is a list of options, split on purpose.
# shellcheck disable=SC2086
ffmpeg -y -loglevel error -framerate 30 -i "$work/frames/f%04d.png" -i "$work/score.wav" -vf "scale=1600:900:flags=lanczos$color" \
  -c:v libvpx-vp9 -crf "$webm_crf" -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -pix_fmt yuv420p $tags -c:a libopus -b:a 96k -shortest "$root/public/$out.webm"
# shellcheck disable=SC2086
ffmpeg -y -loglevel error -framerate 30 -i "$work/frames/f%04d.png" -i "$work/score.wav" -vf "scale=1600:900:flags=lanczos$color" \
  -c:v libx264 -crf "$mp4_crf" -preset slow -tune animation -pix_fmt yuv420p $tags -c:a aac -b:a 128k -shortest -movflags +faststart "$root/public/$out.mp4"
ls -la "$root/public/$out.webm" "$root/public/$out.mp4"
