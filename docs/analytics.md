# Private playtest ledger

The same Node service hosts the game, standings and ledger. The ledger needs no separate service or scheduled job. A static Pages build alone cannot host it.

## Owner access

After deploying this branch with the Render Blueprint, open **/insights/** on the service's HTTPS origin. Use **keeper** and the generated **INSIGHTS_PASSWORD** from the service's Environment settings. Anyone with this password can view the aggregate reports. Keep it server-side, never in a VITE variable or URL. Rotate it and restart the service if exposed. Browsers may cache HTTP Basic credentials, so use a private window on shared machines and close it after use.

For a local check with Node 24, run npm ci and npm run build:online. Set INSIGHTS_PASSWORD to a random secret of at least 24 characters in your shell and run `SERVE_GAME=1 node server/standings.mjs`. Visit http://127.0.0.1:8787/insights/ on that computer. Both ingestion and the dashboard return 404 when the password is missing or too short. Use HTTPS for any remote deployment.

## What gets shared

Sharing starts off. Use **Analytics** in the study to opt in for future regular and daily Attempts. Play a new Attempt to victory or defeat and refresh the ledger. Turning sharing off clears the pending queue and invalidates in-progress samples. It cannot retract reports already sent. Explicit abandonments are counted separately. Closing the tab or saving a game does not count as abandoning it.

Each summary carries a fresh Attempt ID for deduplication. The summary omits the player's identity, leaderboard credentials, input recording and seed. The analytics table contains no IP address. Hosting infrastructure may keep its own request logs. The browser queues up to 20 messages and retries for up to 24 hours. The service limits reports to 90 days by receipt time and prunes the SQLite samples table on startup and hourly. Manage any backups separately.

## Reading the dashboard

Filter by time received, mode, Degree, instrument and board. Click a column heading to sort it and click again to reverse. The data comes from voluntary client reports. It can be biased or fabricated and never determines a leaderboard result.

- Win rates use finished Attempts through Measure IX. Lessons, debug play and Endless extensions are excluded.
- Restart rate counts finished Attempts followed by a new eligible start on the same device within five minutes. The client measures the interval. Reports younger than five minutes stay out of the denominator. Counts describe Attempts, not unique people.
- Measures show losses, exposure, mean and peak scores. A lost wager after a cleared Measure can end a run without a Measure loss.
- Relic offers and buyers count distinct Attempts. Copies count purchases. Sort by buy percentage to find frequently passed-over offers. Unseen relics have no row.
- Omens compare loss rates with other Omen encounters at the same Measure and leading formation on entry. Ties and empty histories are mixed. Multiple Omens can share one loss. Check sample sizes and filter by Degree before drawing conclusions.
- Mastery shows average owned level at each Measure close among Attempts reaching it. Later columns reflect survivors. Formation use and Breakthroughs come from final totals.
- Relic pairs use each Attempt's best Measure score while holding both on entry. Strong pairs may simply be more common late in successful runs.
- Activity groups finished reports by UTC receipt date. Offline reporting can shift the date.

Run `npm run test:online` for server checks and `npm test -- tests/analytics.test.ts` for the client consent and reporting flow.
