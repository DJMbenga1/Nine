# Daily Run and Global Standings

Open **Daily Run · Standings** in the study. A UTC date selects the board, instrument and seed. Everyone starts on Ordinary with the full pool and no profile-specific perks. Omens still respond to play. A new deal arrives at 00:00 UTC without a scheduled job. Finish and submit before that cutoff.

The same button resumes a daily save. Starting a daily leaves the regular save intact. A daily ends at IX and does not award Degree progress. The first completed result, including a loss, is kept locally. If the service cannot register an entry, you can opt into offline play. Offline starts cannot publish scores. A registered run can continue offline and publish after reconnecting that day.

**Publish my score** uploads the decisions and claimed result for verification. The register shows the top 100 and your own position for today, yesterday or each player's best daily across this rules version. Most Measures kept wins, then highest cumulative points including the failed Measure, then earliest accepted submission. All-time compares different deals.

## Watch

Play your finished Attempt locally or use Watch on a published result. Other players' recordings stay sealed until the UTC day closes. Playback shows a reconstructed board, actions, money, points, hand and relics. Use the slider, single-decision arrows, Measure jumps and 1× to 4× speed. Playback never changes a save.

## Run locally with Node 24

Run `npm ci`, then `npm run standings` and `npm run dev` in separate terminals. Vite proxies /api/standings to port 8787. Use two browser profiles for separate identities.

For a production-style check run `npm run build:online` followed by `SERVE_GAME=1 node server/standings.mjs` and open http://127.0.0.1:8787/. The service builds the same rules into .balance/verifier.mjs. It requires the compiled game in dist only when SERVE_GAME=1.

- `npm test -- tests/recordMoves.test.ts tests/daily.test.ts tests/attempt.test.ts tests/same-seed.test.ts tests/playlog.test.ts` covers recording, save isolation, dates, logs and seed behavior.
- `npm run test:online` bundles the verifier, generates a winning route with the balance solver and exercises the API, including forged scores, malformed commands, duplicate races, replay privacy and rollover.
- `node server/solver-check.mjs` after building compares additional solver victories against independently replayed totals.

## Deploy the branch

In Render, create a Blueprint from DJMbenga1/Nine and select **feature/daily-and-global-standings** for the Blueprint source. Review render.yaml before approving paid resources. It defines one Starter Node web service with one 1 GB persistent disk at /var/data. The public HTTPS root serves this branch's game and /api/standings serves its register. There is no Pages or main deployment step.

Confirm /healthz returns the expected rules tag. Complete and publish a test result, check it from a second profile and check it survives a restart. Monitor disk usage, back up the SQLite database using a consistent SQLite backup, and add per-source throttling at the public edge before promoting a large competition. Keep authorization headers out of logs. This service uses a single persistent instance.

For an independently hosted game or desktop build, set VITE_STANDINGS_URL to the full HTTPS endpoint ending in /api/standings when building the client. HOST, PORT and STANDINGS_DB override the server defaults of 127.0.0.1, 8787 and ninefold.sqlite. The game served by Render uses the same origin automatically.

## Integrity and limits

The client attaches moves to resulting states. Cancelled previews never become part of the saved path. The server binds a registration ticket to the date, rules and anonymous installation key. It reconstructs the deal and replays allowed operations in a bounded worker before comparing all Measure scores and the finish. A transaction stores the verified result and its decisions together. Repeated uploads cannot replace a result.

One result per installation is enforceable. One human per account is not. A player can reset storage, abandon and restart before finishing, practice elsewhere or use a solver. Legal replay proves that a score is reachable. It cannot establish who played. The server keeps a key digest, registration, result and moves. No Steam login is required.

The rules tag separates this board from earlier unverified results. Before changing gameplay, increment the tag in src/daily.ts, retest the solver and ship both halves together at a UTC boundary. Old-version results remain in SQLite but are excluded from new standings. Recordings require their original engine. The action limit is 2,048 per Attempt and the request limit is 256 KiB.

See the [private playtest ledger](analytics.md) for optional gameplay summaries and owner access.
