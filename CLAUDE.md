# Working on Ninefold

- **Ship finished work to main.** Every new feature or fix, once its tests and the build pass, is merged into `main` and pushed, as well as to the working branch. Nothing should be left only on a side branch where the game never sees it.
- Before starting, check for branches with work that never reached main (`git log origin/main..origin/<branch>`) and say so.
- Run `npx vitest run` and `npm run build` before every push.

## Final mystery

[The First Game](concepts/the-first-game/README.md) is Nine Men’s Morris against the Shopkeeper, and it is connected: finishing all seven Great Mysteries brings a new green stone to the study, which opens it, and beating him five times in a row unlocks the final secret (`src/firstGame.ts`): he concedes and gives up his lamp, three relics, Lamplight in the Workshop and the Cold Floor under the Downstairs Workshop (`src/coldFloorView.ts`). Its source, AI and tests live alongside it. After changing anything in its `source`, run `npm run build` and `npm test` in that folder.
