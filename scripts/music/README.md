# The music

One piece for each place, played by `src/music.ts` from `public/music`. Each is composed here in Python, as MIDI stems played through FluidSynth and percussion and textures synthesized with numpy. A small convolution room and a gentle master go over everything, and each piece is set to -18 LUFS. The game plays the music under the effects, at the music volume.

- `nocturne.py`: the study. A nocturne for piano and cello in C-sharp minor, 12/8.
- `table.py`: the table. Minimal and meditative: a handpan in D pentatonic, its centre note D3 struck on every bar and a few notes of each chord around it gathering and thinning; light hand drums; strings and voices over a low D. Its melody and harmony keep to D E F# A B, the notes the Crescendo's strings pluck, and nothing goes above B4, so scoring always sounds over it.
- `omen.py`: a Measure under an Omen. The table's darker twin in B minor (the same five notes): slower, a heartbeat on a deep frame drum, a gong swelling every eight bars, low voices and cello, and once a pass the bass leaning a semitone up to C.
- `table_kit.py`: what the two share: the chords, held pads that crossfade, and the synthesized handpan, frame drum, taps, brush and gong.
- `bazaar.py`: the Workshop, the Shopkeeper's theme. A minimal bazaar to be heard for a long time: Homayoun on D in 9/8 (2+2+2+3), one hypnotic pattern all the way round on a low frame drum with a buzzing string and a soft darbuka; a plucked bass, a quiet drone, a low santur figure that gathers and thins a note at a time, and a few low phrases on an oud. Nothing high; for a while the drone leans onto the tritone and a voice slides down a semitone.
- `defeat.py`: a lost Attempt. The waltz as a lament on a worn music box and a cello; the game waits a moment before it begins, so the defeat's own sound is heard first.
- `mk.py`: the shared toolkit.
- `seam.py <study|table|omen|workshop|defeat>`: plays a loop's seam the way the game does, and prints the level on either side of it.

Every piece is a loop. The file runs past the loop's end with its tail, the last notes' ring and the room, and the game plays each pass to the end of the file, so the tail sounds under the next pass. Anything held across the loop's end (a drone, a pad) must fade by then, or it stacks on the next pass's start; `seam.py` shows it if it does.

```bash
sh scripts/music/make.sh
```

Without `GAME=1` a piece writes a preview with a fade into `out/`. Rendering needs Python 3 with mido, numpy, scipy and soundfile; FluidSynth with the FluidR3 General MIDI soundfont at `/usr/share/sounds/sf2/FluidR3_GM.sf2` (Debian and Ubuntu: `fluidsynth fluid-soundfont-gm`); and ffmpeg with libmp3lame.
