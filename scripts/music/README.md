# The music

One piece for each place, played by `src/music.ts` from `public/music`. Each is composed here in Python, as MIDI stems played through FluidSynth and percussion and textures synthesized with numpy. A small convolution room and a gentle master go over everything, and each piece is set to -18 LUFS.

The table's two pieces are written as two layers that the game plays together, sample for sample: `<name>-bed.mp3`, everything but the drums, and `<name>-pulse.mp3`, the drums (under an Omen, the heartbeat). The game sums them, with the pulse following how tense the Measure is, from a touch of itself to all of itself; `<name>.json` gives the loop, the layers and those ranges. The layers are mastered together without a compressor, which would treat each one differently from the whole, and the whole, every layer at full, is set to -18 LUFS. Each also writes two previews to `out/`: the whole, and a `-dynamic` one whose drums follow a made-up Measure that grows tense and eases. The game plays the music under the effects, at the music volume.

- `nocturne.py`: the study. A nocturne for piano and cello in C-sharp minor, 12/8.
- `table.py`: the table. Minimal and meditative: a handpan in D pentatonic, its centre note D3 struck on every bar and a few notes of each chord around it gathering and thinning; light hand drums; strings and voices over a low D. Its melody and harmony keep to D E F# A B, the notes the Crescendo's strings pluck over their bass, and nothing goes above B4, so scoring always sounds over it.
- `omen.py`: a Measure under an Omen. The table's darker twin in B minor (the same five notes): slower, a heartbeat on a deep frame drum, a gong swelling every eight bars, low voices and cello, and once a pass the bass leaning a semitone up to C.
- `table_kit.py`: what the two share: the chords, held pads that crossfade, the synthesized handpan, frame drum, taps, brush and gong, and the finish that masters a piece in layers.
- `workshop.py`: the Workshop, a room more than a piece. Candles crackling and sputtering, a creaking beam and a hanging brass lamp, timed by draughts that are never heard, and a breath of a drone, all synthesized; and a few times a pass, from off in the market, an oud's phrase, a ney's sigh, a santur's roll or a hand drum. The ambience crossfades with itself at the loop, equal in power. It is set to -22 LUFS rather than -18: a quiet room, not a piece.
- `defeat.py`: a lost Attempt. The waltz as a lament on a worn music box and a cello; the game waits a moment before it begins, so the defeat's own sound is heard first.
- `mk.py`: the shared toolkit.
- `seam.py <study|table|omen|workshop|defeat>`: plays a loop's seam the way the game does, and prints the level on either side of it.

Every piece is a loop. The file runs past the loop's end with its tail, the last notes' ring and the room, and the game plays each pass to the end of the file, so the tail sounds under the next pass. Only the lament pauses between passes and begins again from the top after the break, so the start of a file must also work from silence, and the end of its tail must die away to nothing. Anything held across the loop's end (a drone, a pad) must fade by then, or it stacks on the next pass's start; `seam.py` shows it if it does.

```bash
sh scripts/music/make.sh
```

Without `GAME=1` a piece writes a preview with a fade into `out/` (the table and the Omen write their game files and previews either way). Rendering needs Python 3 with mido, numpy, scipy and soundfile; FluidSynth with the FluidR3 General MIDI soundfont at `/usr/share/sounds/sf2/FluidR3_GM.sf2` (Debian and Ubuntu: `fluidsynth fluid-soundfont-gm`); and ffmpeg with libmp3lame.

The Engraved Workshop adds a paired-string part to the painted room recording.
Run `python3 engraved_workshop.py` with NumPy, SciPy and ffmpeg after copying the
room into public/music. Both editions loop at 180 seconds with a seven-second tail.

Run `python3 workshop_parts.py` to render the five mono accompaniments.
It uses curl to download the licensed instrument recordings listed in
`public/music/CREDITS.txt`. Only the current room’s part plays with the base.

Run `python3 workshop_foley.py` to rebuild the Workshop effects bank. This downloads
the CC0 recordings with curl and uses NumPy, SciPy and ffmpeg.

## The study and the playable instruments

Run `python3 scripts/music/chamber.py` to rebuild three files. It needs the
original `public/music/study.mp3`, Python with NumPy and SciPy, curl and ffmpeg
with libmp3lame. Sources are credited in `public/music/CREDITS.txt` and cached
in `scripts/music/work/chamber` for repeat builds. Game playback is entirely local.

- `study-coda.mp3` enters 88.8773 seconds into the study. It sustains the
  nocturne's closing C-sharp minor ninth under a piano answer in 12/8. The
  first bar returns after twenty seconds, under the answer's four-second tail.
  The two entrances are scheduled on one audio clock in `src/music.ts`.
- `chamber.mp3` holds guitar, harp and piano notes in three-second slots.
  The builder corrects tuning and matches the attack levels before encoding.
- `contacts.mp3` holds individual impacts and gestures in one-second slots.
  The first five combine a low wooden strike with a short, harder contact.
  Keep slot order and release times in sync with `src/samples.ts`.

With Vite running and Playwright available, `node scripts/check-audio-mix.cjs`
checks the decoded menu loop at 44.1 kHz and a thirty-link scoring sequence
at 48 kHz. It uses Chromium’s offline audio renderer. Set `NINEFOLD_URL` to
check the built game or the other edition, and `CHROMIUM_PATH` to use a
local Chromium installation.
