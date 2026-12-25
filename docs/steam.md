# Putting Ninefold on Steam

What the repository does by itself, and what has to be done by hand in Steamworks, Apple's developer site and GitHub.

## In the build

- **Steam** is reached from the main process only (`desktop/steam.cjs`, with steamworks.js). The page stays sandboxed. With Steam closed, or without an app id, the game plays on without it.
- **Achievements** come from the profile, so anything earned offline is told to Steam the next time the game opens.
- **The overlay** is drawn on Windows. steamworks.js is not reliable with it on a Mac, so it is left off there. The Deck draws its own.
- **Updates** come from Steam. The downloads outside Steam update themselves (`desktop/update.cjs`), and that is off whenever Steam opened the game.
- **Testing switches** (the debug panel and its key, `?balance`, `?found`, `?strain` and the rest) do nothing in a packaged build. They still work on the web and with `npm run desktop`.
- **Controllers** work everywhere (`src/pad.ts`). Settings has full screen and Quit. A Deck and Big Picture start in full screen.

## Once, by hand

1. **Steamworks.** Create the app. Note the app id and two depot ids: Windows, and macOS. Set the launch options to `Ninefold.exe` for Windows and `Ninefold.app` for macOS, and give the Mac build both Intel and Apple Silicon.
2. **Private branch.** Make a beta branch called `playtest` with a password.
3. **GitHub variables** (Settings, Secrets and variables, Actions, Variables): `STEAM_APP_ID`, `STEAM_DEPOT_WINDOWS`, `STEAM_DEPOT_MAC`.
4. **Apple.** Join the Apple Developer Program and make a *Developer ID Application* certificate. Add the secrets below. Until they are there, Mac builds are signed for testing only, and Steam will not take them.
5. **Steam builder account.** Make a separate Steam account that may only edit app metadata and publish builds. Log in once with `steamcmd +login <name> +quit` on your own machine, then store its `config/config.vdf`.

| Secret | What it is |
|---|---|
| `MAC_CERT_P12` | The certificate and its key, exported as .p12, in base64 |
| `MAC_CERT_PASSWORD` | The password it was exported with |
| `APPLE_ID`, `APPLE_APP_PASSWORD`, `APPLE_TEAM_ID` | For notarization. The password is an app-specific one |
| `STEAM_BUILDER` | The builder account's name |
| `STEAM_CONFIG_VDF` | Its config.vdf, in base64 |

## Each upload

Push to `main` and let **Ninefold desktop builds** pass. Then run **Upload to Steam** from the Actions tab. It takes the latest passing build of `main`, launches the Mac app on Apple Silicon, and puts both on the private branch. Steam gets the *universal* Mac build. The separate Apple Silicon and Intel downloads are for testing and are not notarized. The public branch is only ever set live by hand in Steamworks.

## Steam Cloud

Use Auto-Cloud, with these two roots. The files are the same on both, so progress moves between Windows, the Deck and a Mac.

| Root | Subdirectory | Pattern | System |
|---|---|---|---|
| `WinAppDataRoaming` | `Ninefold/saves` | `*.save` | Windows |
| `MacAppSupport` | `Ninefold/saves` | `*.save` | macOS |

Make the first the root path for all systems, and give macOS a root override to the second. 100 files and 10 MB is ample. The window's own setting is kept outside that folder and does not travel. The volume and other settings do.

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
| `BOARDS_5` | Well Travelled | Win on five different boards. |  |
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

## Still to check with a real app id

None of this could be tried without Steam: achievements arriving, the Windows overlay, Cloud between two machines, an upload, notarization, and a real Deck.
