# Working on Ninefold

- **Ship finished work to main.** Every new feature or fix, once its tests and the build pass, is merged into `main` and pushed, as well as to the working branch. Nothing should be left only on a side branch where the game never sees it.
- Before starting, check for branches with work that never reached main (`git log origin/main..origin/<branch>`) and say so.
- Run `npx vitest run` and `npm run build` before every push.

## Final mystery

[The First Game](concepts/the-first-game/README.md) is the playable Nine Men’s Morris prototype against the Shopkeeper. Its source, AI and tests live alongside it. Keep it separate from the regular game until the other mysteries are ready.
