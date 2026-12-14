# The prelude

The Shopkeeper's short film, played over the study when Ninefold is opened (`src/prelude.ts`). It is a recording, `public/prelude.webm` with `public/prelude.mp4` beside it, made from the game's own art so it follows `src/art`. The engraved edition plays its own, `public/prelude-engraved.webm` and `public/prelude-engraved.mp4`: the same film, beat for beat, drawn as an engraved plate.

- `beats.ts` is the film's timing: when the lamps catch, he rises, the light breaks, the wares burst, each letter is struck and the slip is written, and the camera's path between. Both films are cut to it.
- `film.ts` draws the painted film with the den, the Shopkeeper, stones, relics and the wordmark from `src/art`. `render(t)` sets every element for time `t`, so a capture is exact.
- `film-engraved.ts` draws the engraved film: the Workshop's plate III (`src/art/engraved/plates/workshop.ts`) opened out across a leaf, its shelves, lamps and crocodile cut by the plate's own hands, and `egKeeper` moved as the painted Shopkeeper moves. It comes up under the press's roller in crosshatch, the lamps open the hatching into bare paper, his ink opens into his engraving at the reveal, NINEFOLD is struck letter by letter into the plate on his counter, and it ends on the bare leaf the study is printed on. Every field of lines is cut from its own seed at every frame, so lines swell and thin but never move.
- `score.py` synthesises the sound in the game's idiom: plucked strings on the Crescendo's D major pentatonic, a small bell, wood and torches. Its beats are copied from `beats.ts`: change one and change the other. Both films use the same score.
- `capture.cjs` saves a film frame by frame in Chromium. With times after the arguments it saves stills, for checking a beat: `node capture.cjs <work>/film.html stills 30 1 4.2 6.4`.
- `make.sh` does all of it and writes both files of one film into `public/`. The sound is set to -22 LUFS; the game plays it at the effects volume.

```bash
bash scripts/prelude/make.sh            # the painted film: public/prelude.webm, public/prelude.mp4
bash scripts/prelude/make.sh engraved   # the engraved film: public/prelude-engraved.webm, public/prelude-engraved.mp4
```

The engraved film's hatching is fine detail on every frame, so it is encoded harder than the painted one to stay under about 4 MB a file: VP9 at CRF 57 and H.264 at CRF 34, against 36 and 25 for the painted film. It ends on bare paper over the paper the page is printed on, so its colors are converted and tagged as BT.709 and the paper matches. Set `PRELUDE_WORK` to leave the frames and the score in a folder of your choosing.

It needs Node with Playwright's Chromium, Python 3 with numpy and scipy, and ffmpeg with libvpx-vp9, libopus and libx264.

In the game a press or a key skips the film. Reduced motion, and a page opened with `?debug`, go straight to the study.
