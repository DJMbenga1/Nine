# The prelude

The Shopkeeper's short film, played over the study when Ninefold is opened (`src/prelude.ts`). It is a recording, `public/prelude.webm` with `public/prelude.mp4` beside it, made from the game's own art so it follows `src/art`.

- `film.ts` draws the film with the den, the Shopkeeper, stones, relic medallions and the wordmark from `src/art`. `render(t)` sets every element for time `t`, so a capture is exact.
- `score.py` synthesises the sound in the game's idiom: plucked strings on the Crescendo's D major pentatonic, a small bell, wood and torches. Its beats are copied from `film.ts`: change one and change the other.
- `capture.cjs` saves the film frame by frame in Chromium. With times after the arguments it saves stills, for checking a beat: `node capture.cjs <work>/film.html stills 30 1 4.2 6.4`.
- `make.sh` does all of it and writes both files into `public/`. The sound is set to -22 LUFS; the game plays it at the effects volume.

```bash
bash scripts/prelude/make.sh
```

It needs Node with Playwright's Chromium, Python 3 with numpy and scipy, and ffmpeg with libvpx-vp9, libopus and libx264.

In the game a press or a key skips the film. Reduced motion, and a page opened with `?debug`, go straight to the study.
