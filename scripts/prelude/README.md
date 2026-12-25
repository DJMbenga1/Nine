# The prelude

Ninefold plays an opening film over the study. A press or a key skips it. Reduced motion and `?debug` go straight to the study. The game applies the effects volume and mute setting to both editions.

## Engraved

The nineteen-second shot fades in over the Workshop rafters. The camera eases down to the Shopkeeper in silhouette over the first five seconds. He winds a clock and puts it and a bottle of ink on priced stands. The camera descends to the board. The name on the counter fades in once the view has settled.

- `film-engraved.ts` uses the Workshop’s Shopkeeper and shelves and the study’s board, stones and desk objects. Each frame is a function of time.
- `workshop.json` sets the timing in seconds. The opening fade and pan start are measured from the first frame. The remaining cues and duration are relative to the end of the opening pan.
- `workshop.py` reads those cues and synthesizes stereo room tone, sleeves brushing the counter, the clock’s winding and escapement, wood and glass. The mix is mastered at −31 LUFS.

## Painted

`film.ts` draws the painted opening. The lamp lighting, reveal, flying wares and lettering follow `beats.ts`. Keep the timing in `score.py` in sync with those beats. Its score is mastered at −22 LUFS.

## Rebuild

Install the game dependencies with `npm ci`. The capture script also needs Playwright with Chromium, Python 3 with NumPy and SciPy, and FFmpeg with ffprobe, VP9, Opus, H.264 and AAC. Set `CHROMIUM_PATH` to use an installed Chromium executable. Set `PRELUDE_WORK` to a dedicated work directory to keep the frames and audio. The script replaces the frames directory on each run.

```bash
bash scripts/prelude/make.sh engraved   # public/prelude-engraved.webm and .mp4
bash scripts/prelude/make.sh painted    # public/prelude.webm and .mp4
```

`capture.cjs` serves the local bundle and fonts inside Playwright. It captures at 30 fps. The engraved film is supersampled at 2560 × 1440 to keep the fine hatching steady during the pan. Both encodings are 1600 × 900. The engraved film uses BT.709 so the closing paper matches the study.

To inspect specific frames from a retained bundle, supply times in seconds after the frame rate and scale.

```bash
node scripts/prelude/capture.cjs "$PRELUDE_WORK/film.html" "$PRELUDE_WORK/stills" 30 1.5 1.5 3 5 7.5 10.6 13.5 17.4
```
