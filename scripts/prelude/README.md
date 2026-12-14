# The prelude

The Shopkeeper's short film, played over the study when Ninefold is opened (`src/prelude.ts`). It is a recording, `public/prelude.webm` with `public/prelude.mp4` beside it, made from the game's own art so it follows `src/art`. The engraved edition plays its own, `public/prelude-engraved.webm` and `public/prelude-engraved.mp4`: the same film, beat for beat, drawn as an engraved plate.

- `beats.ts` is the film's timing: when the lamps catch, he rises, the light breaks, the wares burst, each letter is struck and the slip is written, and the camera's path between; and every motion timed to those beats, in the painted stage's terms: the flames and their light, his brows, grin, hat and head, the glints, the flashes and the fade, the wares' flight, the sparks, the letters' fall and their dust, and the slip. Both films are cut to it, each only scaling it to its own units, so a number changed there changes both.
- `film.ts` draws the painted film with the den, the Shopkeeper, stones, relics and the wordmark from `src/art`. `render(t)` sets every element for time `t`, so a capture is exact.
- `film-engraved.ts` draws the engraved film: the Workshop's plate III (`src/art/engraved/plates/workshop.ts`) opened out across a leaf, its shelves, lamps and crocodile cut by the plate's own hands, and `egKeeper` moved as the painted Shopkeeper moves. It comes up under the press's roller in open crosshatch, the lamps open the hatching into bare paper, the dark's lines stop short of him while he is in it, his ink opens into his engraving at the reveal, NINEFOLD is struck letter by letter into the plate on his counter, and it ends on the bare leaf the study is printed on. Every field of lines is cut from its own seed at every frame, so lines swell and thin but never move on the plate. Its camera follows the painted film's, except that it goes in less deep at the push-in, where plate III's taller hat would leave the picture, and it stays still once the whip is over, where the painted film drifts: a drift would set the fine lines crawling.
- `score.py` synthesizes the sound in the game's idiom: plucked strings on the Crescendo's D major pentatonic, a small bell, wood and torches. Its beats are copied from `beats.ts`: change one and change the other. Both films use the same score.
- `capture.cjs` saves a film frame by frame in Chromium. With times after the arguments it saves stills, for checking a beat: `node capture.cjs <work>/film.html stills 30 1 4.2 6.4`.
- `make.sh` does all of it and writes both files of one film into `public/`. The sound is set to -22 LUFS; the game plays it at the effects volume.

```bash
bash scripts/prelude/make.sh            # the painted film: public/prelude.webm, public/prelude.mp4
bash scripts/prelude/make.sh engraved   # the engraved film: public/prelude-engraved.webm, public/prelude-engraved.mp4
```

The engraved film's hatching is fine detail on every frame, and all of it moves when the camera does, so it is encoded harder than the painted one, to stay near 4 MB a file: H.264 at CRF 34 against the painted film's 25, and VP9 at CRF 58 against 36, in two passes at libvpx's slowest speed, with a key frame on each beat where the whole picture changes at once (the lamps catch, the reveal, the eruption, the slip) and nowhere else. In one pass those beats broke up into blocks, and left to place its own key frames libvpx starved the blank plate the page shows while it waits for a key. It ends on bare paper over the paper the page is printed on, so its colors are converted and tagged as BT.709 and the paper matches. Set `PRELUDE_WORK` to leave the frames and the score in a folder of your choosing.

It needs Node with Playwright's Chromium, Python 3 with numpy and scipy, and ffmpeg with libvpx-vp9, libopus and libx264.

In the game a press or a key skips the film. Reduced motion, and a page opened with `?debug`, go straight to the study.
