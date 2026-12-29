# Daily Run and Global Standings

From the study, open **Daily Run · Standings**. The UTC date selects one board, instrument and seed. Everyone plays on Ordinary with the full pool and no profile-specific starting perks. Omens still respond to play. The deal changes at 00:00 UTC without a scheduled job. A run already open can finish after midnight but its result has expired.

Daily saves are independent of the regular Attempt. The same button resumes a daily. The first completed result is stored locally, including a loss. Abandoning an unfinished run allows a restart. Daily runs end at IX and do not award Degree progress. The regular game is available offline.

Use **Publish my score** before midnight UTC to enter the global register. A failed upload can be retried from the study that day. Players see the top 100 and their own rank for today, yesterday or their best daily result across all dates in this rules version. The ordering is Measures completed, then exact total points including the failed Measure, then earliest submission. All-time compares different deals.

## Test on Node 24

Run `npm ci`, then `npm run standings` and `npm run dev` in separate terminals. Vite proxies /api/standings to 127.0.0.1 on port 8787. Open two browser profiles to test separate players. The game still works if the service is stopped.

Run `npm test -- tests/daily.test.ts tests/attempt.test.ts tests/same-seed.test.ts tests/playlog.test.ts` and `node --test server/standings.test.mjs`.

## Shared deployment

Run one Node 24 service with `npm run standings`. For a minimal service only server/standings.mjs and src/daily.ts are needed in the same relative layout. Configure HOST, PORT and STANDINGS_DB as needed. The defaults are 127.0.0.1, 8787 and ninefold.sqlite. Use a persistent writable volume for SQLite and its WAL files. Terminate HTTPS and rate limit requests at the reverse proxy. Keep authorization headers out of logs.

Proxy /api/standings to the service on the game's origin or set VITE_STANDINGS_URL to the full HTTPS endpoint ending in /api/standings before building the game. GitHub Pages and the desktop build need the latter for a shared public board. No production host or keys are included. Change the rules tag in src/daily.ts for incompatible balance changes and release both halves together.

## Trust model

These are casual, unverified standings. The server checks the date, deal, edition and score format and totals the Measure scores itself. It accepts only the first result per anonymous installation key per day. The server stores a digest of the random local key, date, rules, Measures kept and total. Clearing storage creates another identity. A modified client could submit invented scores. Competitive play would need authenticated identities and replay verification.
