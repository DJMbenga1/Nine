# Ninefold Steam release checklist

The current plan ships Windows x64 and one universal macOS build. Keep the public Steam branch unchanged until both depots pass an install through the client. The Linux browser checks and the packaged smoke tests use isolated profiles and do not sign in to Steam.

## 1. Configure Steamworks and GitHub

- [ ] Create the app and two OS-specific depots in Steamworks. Grant the test package access to both. Set launch options to `Ninefold.exe` for Windows and `Ninefold.app` for macOS. Test both Intel and Apple Silicon.
- [ ] Create a password-protected beta branch called `playtest`. Verify access from a tester account. A branch name alone provides no access control.
- [ ] Under **GitHub → Settings → Secrets and variables → Actions**, add repository variables `STEAM_APP_ID`, `STEAM_DEPOT_WINDOWS` and `STEAM_DEPOT_MAC`. Use the actual numeric IDs assigned by Valve. The two depot IDs must differ.
- [ ] Obtain a Developer ID Application certificate from Apple and export it with its private key. Use an app-specific password for notarization.
- [ ] Use a dedicated Steam builder with only the necessary app permissions. Run `steamcmd +login <builder> +quit` locally, complete Steam Guard, then use that client's config file. Store the following as **Actions secrets**. Keep the original files and encoded values private.

| Secret | Value |
|---|---|
| `MAC_CERT_P12` | Base64 of the exported .p12, including its key |
| `MAC_CERT_PASSWORD` | Password for that export |
| `APPLE_ID`, `APPLE_APP_PASSWORD`, `APPLE_TEAM_ID` | Apple account, app-specific password and developer team ID |
| `STEAM_BUILDER` | Builder account name |
| `STEAM_CONFIG_VDF` | Base64 of the builder's authenticated `config/config.vdf` |

- [ ] Enter all 30 achievements and their icons from the table below. Publish the configuration to testers. The client receives achievements from the active profile when progress is saved and on later launches.
- [ ] Configure Auto-Cloud for test accounts first. Confirm the actual folder on both platforms before enabling it for everyone.

## 2. Keep progress separate

Use a cross-platform root of `WinAppDataRoaming` and a root override to `MacAppSupport` on macOS. Set the same subdirectory on both, with Steam's literal account substitution. Match only `*.save` directly inside the account folder, with recursion off.

| Root | Subdirectory | Pattern |
|---|---|---|
| `WinAppDataRoaming` | `Ninefold/saves/{64BitSteamID}` | `*.save` |
| `MacAppSupport` | `Ninefold/saves/{64BitSteamID}` | `*.save` |

Keep `.local` backups, damaged copies, temporary files, window preferences and the parent folder out of Cloud. Check actual late-game save sizes against your quotas. The game loads only the account identified by Steamworks. If Steam cannot identify it, launch the client online or in Offline Mode and retry. A standalone download runs without Steam.

**Existing players.** Browser saves stay in that browser. Standalone downloads still use `%APPDATA%\Ninefold\saves` on Windows or `~/Library/Application Support/Ninefold/saves` on Mac. The Steam build does not guess who owns that progress. For a one-time transfer, confirm ownership, turn off Cloud, quit the game and back up the whole folder. Before the first Steam launch, copy only that player's direct `ninefold-*.save` files into their empty numeric account folder. Never merge over an existing account. Verify locally before enabling sync. Transferred progress can grant achievements.

**Recovery.** Two local generations of the profile are kept when space allows. A damaged or missing profile with backups offers Restore. Inspect the latest and previous find counts before choosing. Restoring a copy or starting fresh requires confirmation. Damaged data must first be copied locally. The current Attempt and records have separate files. A storage error offers a retry and leaves the original alone. Restore free space or permissions and reload before earning further unlocks.

## 3. Build and upload the exact candidate

1. Review changes before merging. A push to `main` updates the web game and public standalone downloads after their checks. Routine builds contain no Steam app ID. The public test downloads already include desktop progression. Decide how to support and distribute them alongside the paid release.
2. From **Actions → Ninefold desktop builds → Run workflow**, select `main` and enable **Build a private Steam candidate**. Save the full commit SHA and the numeric run ID from the Actions URL. Confirm the artifacts `Steam-Ninefold-Windows-x64` and `Steam-Ninefold-macOS-universal` are present. Rebuild after any app or depot ID change.
3. Within the 14-day retention period, run **Actions → Upload to Steam** on `main`, enter that exact desktop run ID and choose `playtest`. The workflow checks the universal app on Apple Silicon, validates its signatures and notarization ticket, and compares the app ID, depot IDs, SHA and game versions inside both archives before SteamPipe runs.
4. In Steamworks, verify the installed build ID, branch and depot contents. Save the run ID, SHA and Steam build ID together with the previous known-good build for rollback. Steam handles its own updates. This workflow leaves promotion to the public Steam branch to you.

## 4. Verify the install before announcing

- [ ] On clean Windows, Intel Mac and Apple Silicon Mac installs, launch through Steam. Confirm Settings shows the intended build. Check fullscreen, quit, relaunch and the Windows overlay. The Mac overlay is disabled.
- [ ] With disposable saves, earn progress as A. Sign out, sign in as B on the same OS user, then return to A. Check Attempts, unlocks and achievements. Test Offline Mode, then reconnect and verify the offline achievement. Close Steam and check that direct launch cannot load somebody else's progress.
- [ ] Save in the Workshop, quit, wait for Cloud, resume on another OS, then repeat in reverse. Test a client update, conflict resolution and a deliberate damaged-profile restore with Cloud off on copies. Verify `font-licenses.txt` and `music/CREDITS.txt` in the actual depot.
- [ ] On real hardware, try the Windows depot on Deck and a controller on desktop. Cover the Ledger, first mill, replacement prompt, unplug and reconnect, suspend and resume, and Big Picture. Verify all controls before claiming controller or Deck support.
- [ ] Observe ten new players. Aim for eight making a mill within 90 seconds of choosing the lesson. Ask them to build a Double Mill without rings, explain the next Omen and make a purchase unaided. Record failures at III and VI before changing targets.
- [ ] Record a 30-minute rehearsal including cold boot, alt-tab, a long cascade, purchase, save, relaunch and reconnect. Review at delivered 720p. Check the viewer can call out points remaining, actions and next threat. Verify narration over effects. The prelude follows Effects, even with Music at zero. Review rights before publishing a creator recording policy.
- [ ] Complete Steamworks store and build reviews, pricing, regional availability, disclosures, release timing, support contact and media. Lead with Engraved and label Painted as an unlock. When the listing is visible, set public Actions variables `PUBLIC_STEAM_APP_ID` and `PRESS_EMAIL`, then republish Pages and test both links. Only use an address intended for public display.
- [ ] After approval, manually promote the verified build in Steamworks. Keep the previous build available for rollback.

## Achievements

Enter these in Steamworks with the same API names. The names cannot change once the game is out. Each has a pair of icons in `desktop/steam/achievements`: `<API name>.jpg` for *Achieved* and `<API name>_locked.jpg` for *Unachieved*. The hidden ones are locked behind a plain ???. They are drawn from the game's own art by `npm run steam:icons`, which needs Playwright.

| API name | Name | Description | Hidden |
|---|---|---|---|
| `MEASURE_VI` | Six of Nine | Complete Measure VI. |  |
| `LESSER_OMEN` | A Small Bad Sign | Overcome a Lesser Omen. |  |
| `GREATER_OMEN` | A Larger Bad Sign | Overcome a Greater Omen. |  |
| `THE_NINTH` | The Ninth | Complete Measure IX. |  |
| `BEYOND` | And One More | Complete a Measure Beyond the Ninth. |  |
| `DEVICES_3` | Many Instruments | Win with three different devices. |  |
| `BOARDS_5` | Well Traveled | Win on five different boards. |  |
| `FINDS_25` | Yours to Keep | Unlock 25 relics, inscriptions or engravings. |  |
| `FINDS_ALL` | Nothing Left Behind the Counter | Unlock every relic, inscription and engraving. |  |
| `OMENS_10` | Ten Bad Signs | Overcome ten different Omens. |  |
| `DEGREE_III` | Three Lamps | Win at Degree III. |  |
| `DEGREE_VI` | Six Lamps | Win at Degree VI. |  |
| `DEGREE_IX` | The Nine Fires | Win at Degree IX. |  |
| `DEGREE_XVIII` | The Last Stone | Win at Degree XVIII. |  |
| `DARK_PAGE` | Nobody Won | Let the ninth fire go out. | Yes |
| `HIS_NAME` | Lamp, Ninth | Give the Shopkeeper back his name. | Yes |
| `EMPTY_FIGURE` | Drawn from Life | Find a sitter for the empty figure. | Yes |
| `UNSIGNED_PAGE` | In Your Own Hand | Sign the unsigned page. | Yes |
| `FOURTH_BELL` | Below Stairs | Answer the fourth bell. | Yes |
| `THREE_COPYISTS` | A Fourth Hand | Bind the three copyists’ pages. | Yes |
| `DISPUTES` | Everybody Was Right | Settle every dispute in the book. | Yes |
| `MISSING_CONSTELLATION` | The Side Nearest You | Find the seventh board. | Yes |
| `SLEEPING_AUTOMATON` | Would You Like It Read Back? | Open the Automaton. | Yes |
| `OTHER_PRACTITIONER` | From the Other Side | Take the second chair. | Yes |
| `TENTH_INK` | He Had Hoped They’d Run Out | Make the tenth ink. | Yes |
| `LAST_SCHOOL` | Try Moving the Middle Stone Back | Open the last school. | Yes |
| `LAST_LAMP` | In the Morning | Light all nine lamps in the schoolroom. | Yes |
| `FIRST_GAME` | I Wondered When You’d Ask | Sit down to The First Game. | Yes |
| `HIS_LAMP` | Nobody Had Asked Me | Win five games in a row, and be given the lamp. | Yes |
| `LAST_STONE` | For Me? | See the last stone laid. | Yes |
