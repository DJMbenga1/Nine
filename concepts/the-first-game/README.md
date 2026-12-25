# The First Game

> “I wondered when you were going to ask.”

After the seven Great Mysteries comes a repeatable game of **Nine Men’s Morris against the Shopkeeper**. It keeps the nine formations intact. Lighting the last lamp in The Last School brings a new green stone to the study, which opens it. Beating him five times in a row unlocks the final secret: he concedes, and gives you his lamp and the way to the Cold Floor. The main game shows the built `index.html` in a frame (`src/firstGameView.ts`), lending it saves, sound and the way back. The same file still plays by itself.

## Play

Open [index.html](index.html) from a local checkout in a modern browser. The file includes the art, fonts, AI and endgame data. It works offline. You play red and the Shopkeeper plays blue. Use **H** for a hint, **U** to undo and **New game** to choose who starts.

## Work on the prototype

From the repository root with Node.js 20 or later, run the following commands. No package installation is needed for the prototype.

```sh
cd concepts/the-first-game
npm test
npm run build
```

Edit the files in [source](source). Rebuild after edits and commit the updated `index.html` alongside the source. The test command checks that the file matches, exercises the rules and tactics, and samples 1,000 endgame positions. Run `npm run selfplay` for 14 additional games with shorter search times.

| File | Purpose |
| --- | --- |
| [game.js](source/game.js) | Legal moves, captures, flying, wins and draws |
| [app.js](source/app.js) | Turn flow, controls, hints, undo and saves: `ninefold.firstgame.v1` by itself, `ninefold-first-game-v1` inside Ninefold |
| [index.in](source/index.in), [style.css](source/style.css), [art.cjs](source/art.cjs) | Layout, styling and engraved illustrations |
| [worker.js](source/worker.js) | Opening replies, difficulty settings and WebAssembly loading |
| [engine.cc](source/engine.cc), [rules.h](source/rules.h) | Search, move generation and endgame lookups |
| [solve.cpp](source/solve.cpp) | Offline endgame solver |

The checked-in `engine.wasm` and `end9.gz` are ready to use. Master searches for about two seconds per move outside the opening and solved endings. The database covers positions after placement with three to five stones per side and at most nine stones in total. The game tracks repetition and the fifty-move limit separately.

## Rebuild the AI

If the native engine changes, run `bash compile.sh` from `source/` with Zig 0.13.0 on your path. Keep movement rules in sync between `game.js` and `rules.h`. If those rules change, regenerate the database from `source/` as well. Allow about 2 GB of working memory.

```sh
c++ -O3 -std=c++17 solve.cpp -o solve
./solve
gzip -n -9 -c end.bin > end9.gz
```

Return to `concepts/the-first-game` and run `npm run build` followed by `npm test`. The Shopkeeper illustration comes from Ninefold. [Font licenses](source/font-licenses.txt) accompany the embedded fonts.
