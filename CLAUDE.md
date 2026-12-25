# Working on Ninefold

- **Ship finished work to main.** Every new feature or fix, once its tests and the build pass, is merged into `main` and pushed, as well as to the working branch. Nothing should be left only on a side branch where the game never sees it.
- Before starting, check for branches with work that never reached main (`git log origin/main..origin/<branch>`) and say so.
- Run `npx vitest run` and `npm run build` before every push.

## Final mystery

[The First Game](concepts/the-first-game/README.md) is Nine Men’s Morris against the Shopkeeper, and it is connected: five Attempts won in a row bring his offer, and the green stone in the study opens it (`src/firstGame.ts`). Its source, AI and tests live alongside it. After changing anything in its `source`, run `npm run build` and `npm test` in that folder.
