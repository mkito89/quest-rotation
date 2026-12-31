# QuestRotation – Windows Beta

Version: `2.4.0-beta.24` (Community Update Store candidate, MSIX 2.4.24.0). The Windows beta uses the canonical transparent QuestRotation mark (`V2/web/brand-mark.png`) from `main:docs/assets/questrotation-icon-512.png`. Windows/MSIX tile assets retain the same official geometry on a dark square. Test: `node V2/tests/branding.cjs` and the native version self-test:
- Branch: `develop/v2`; original code and public releases remain unchanged.
- Windows 10/11, x64 (64-bit Intel/AMD); 32-bit Windows is not supported by this package.
- Windows executable: `QuestRotation.exe`. Build with `V2\Build.cmd` from the repository root on Windows.
- Preferred local port: 49165. If Windows is holding closed connections in TIME_WAIT or an unrelated listener uses this port, the desktop UI uses an exclusive OS-assigned loopback port and restores the original OBS address in the background. Temporary OBS links apply only to that app session. A lifetime mutex and known legacy desktop process checks prevent concurrent QuestRotation versions. Do not run manually renamed older copies in parallel. Data: `%LOCALAPPDATA%\QuestRotation\Data`. The original beta database is only read when the user explicitly selects **Beta-Daten übernehmen** in Settings.
- Existing beta data is copied into an empty preview profile, including old points, dates, completed tasks and game IDs. JSON backup import/export also works. Import never overwrites the beta.
- No login, no real-money rewards. XP are reversible if you undo a challenge.
- QuestRotation uses a native Windows window with its own icon and Microsoft Edge WebView2 Runtime. No browser fallback. If the runtime is missing, the app offers the official Microsoft download page; startup failures produce an explicit error and exit. Extract the entire ZIP before starting.

## Datenschutz / Privacy

[Datenschutzerklärung / Privacy policy (DE/EN)](https://quest-rotation.pages.dev/privacy.html). Die App speichert deinen Spielstand lokal; optionale Online-Anfragen sind in den Einstellungen abschaltbar. / Your save is local; online requests can be disabled in Settings.

## Closing / Shutdown
- Closing the native window captures the latest local state and saves it atomically (with timestamp protection), then explicitly disposes WebView2 and exits the local server. If persistence cannot be confirmed, choose to retry or explicitly accept closing. A shutdown-only six-second watchdog after the save/confirmation terminates only the QuestRotation host if teardown stalls; it never terminates Edge, Chrome, games or shared WebView2 processes.
- The previous desktop profile is moved once into the new neutral data directory (including backups and WebView2 storage). Existing new profiles are never overwritten. Close older versions and export a JSON backup before updating.
- The real Windows window/file-lock scenario still needs a practical test. A dedicated automated native test validates atomic state writes and profile migration; frontend tests validate the final snapshot.

## Included
- Rebuilt responsive dashboard, game library, history, profile/stats and settings.
- German/English navigation and key controls; actual legacy/local challenge text and existing source adapters remain German in this preview.
- Game-first daily selection, preference for games absent from recent rotations, pinning, independent quest/game swaps, quest locks, pause/resume, Done / Next time / undo. Optional controls (lock, swap, manual progress and feedback) are grouped under More options; Launch game stays directly accessible for Steam titles. Multiple sessions per day: archive finished rotations and retain XP/history, archive and start again immediately, or delete a finished session (including its XP) after confirmation. A manually closed session stays closed after restarting the app.
- Platform-independent game collection: add games you own or want to play, even if not installed. Choose platforms in Games import; Steam and Epic/GOG scan local installation metadata, Riot/Battle.net/EA/Ubisoft offer conservative local Windows installed-game suggestions. Xbox PC, Xbox, PlayStation, Nintendo and other platforms support manual addition. No account login, cloud library access or automatic launch outside Steam. One title can have multiple platforms; existing progress and IDs are preserved. Optional online searches and challenge research still follow the existing online setting.
- 866 original source-linked challenge ideas for 26 game profiles, plus 137 legacy tasks for 23 other profiles. Customized Challenges use game mechanics; Genre Challenges are concrete, offline objectives for titles with a recognized game type but without an exact profile. Unknown titles stay in the library until a game type can be identified or chosen. FIFA/EA FC titles prioritize Ultimate Team; mode availability is stated as a prerequisite. No automatic headline-to-quest conversion. Both categories use identical XP rules. Unanswered, unstarted, unlocked tasks are upgraded when a compatible newer catalog is available; protected progress, XP and history remain intact. Evidence documents mechanics, not official quests or tested compatibility. Reddit/news/Steam/Wikipedia are research leads only.
- Steam top-five numbers from the existing Steam charts adapter, not scraped from SteamDB; link to SteamDB for independent comparison. No fabricated ranking if sources fail.
- XP, levels, seven ranks, badges, activity and estimated minutes, recent 10/history filter and CSV. Manual progress in 25% steps. Once every suggestion has been answered with Done or Next time, XP are granted for the games with completed challenges, using the existing multiplier for those games. Next time never removes previously earned XP or rates a challenge; no mandatory retry. Four local feedback options (interesting, boring, unsuitable, too hard) are available before or after completion; unsuitable/too-hard tasks are skipped, with per-game rating reset.
- Gaming profiles: balanced, chill, competitive, adventure and random. Preferences apply to new challenges rather than replacing started tasks.
- Steam cover repair using official Steam hosts, local image cache, and a manual retry. A non-Steam title without a matching Steam ID may retain initials.
- Online startup update check and manual check in Settings; the GitHub portable edition has an opt-in integrated updater and a manual download fallback. A separate data-only challenge catalog is fetched from the fixed GitHub URL at startup/reconnect or on demand, validated and cached for offline use. See `V2/catalog/README.md`.
- Optional local OBS browser source (no game overlay), PNG export for Discord, and copyable game-voting options for Twitch. The streamer manually applies the viewer choice; no Twitch API integration or automatic Discord posting.
- Local persistence, backup/export and migration; storage recovery from server backup on corrupt JSON.

## FAQ – Anti-cheat

[Online FAQ (Deutsch/English)](https://quest-rotation.pages.dev/#anticheat)

### How safe is QuestRotation with current anti-cheat systems?

Based on a source-code review of V2.0.0-beta.3, we estimate a low risk of conflicts: QuestRotation operates as a standalone checklist app without interacting with running games.

**1. What the software does**

| Function | Present |
|---|---|
| Reading game process memory | No |
| DLL injection | No |
| Modifying game files | No |
| Automated keyboard or mouse inputs | No |
| In-game overlay | No |
| Custom kernel drivers | No |
| Reading local game installation metadata when requested | Yes |
| Launching games via the Steam protocol | Yes |
| Manually confirming challenges | Yes |

**2. Assessment of anti-cheat systems**

| Anti-Cheat | Estimated conflict risk |
|---|---|
| Valve Anti-Cheat (VAC) | Low |
| Easy Anti-Cheat (EAC) | Low |
| BattlEye | Low |
| Riot Vanguard | Low, untested |
| EA Javelin Anti-Cheat | Low, untested |

All ratings are technical estimates, not practical compatibility tests or vendor approvals. False positives, launch issues or penalties cannot be ruled out. If an anti-cheat warning appears, close the app and contact game support; do not disable security features. Users who prefer additional caution can close the app during matches and confirm their challenges manually afterwards.

Official provider information: [Valve VAC](https://help.steampowered.com/de/faqs/view/571a-97da-70e9-ff74) · [Easy Anti-Cheat](https://www.easy.ac/support/articles) · [BattlEye FAQ](https://www.battleye.com/support/faq/) · [EA Javelin](https://help.ea.com/de/articles/platforms/pc-ea-anticheat/).

<details>
<summary>Deutsch</summary>

### Wie sicher ist QuestRotation in Verbindung mit aktuellen Anti-Cheat-Systemen?

Nach einer Quellcode-Sichtung von V2.0.0-beta.3 schätzen wir das Konfliktrisiko als gering ein: QuestRotation läuft als eigenständige Checklisten-App und greift nicht in laufende Spiele ein.

**1. Was die Software technisch macht**

| Funktion | Vorhanden |
|---|---|
| Auslesen des Spiel-Arbeitsspeichers | Nein |
| DLL-Injection | Nein |
| Manipulation von Spieldateien | Nein |
| Automatisierte Tastatur- oder Mauseingaben | Nein |
| Ingame-Overlay | Nein |
| Eigene Kernel-Treiber | Nein |
| Lesen lokaler Spiele-Installationsdaten auf Anfrage | Ja |
| Spielstart über das Steam-Protokoll | Ja |
| Manuelles Bestätigen von Challenges | Ja |

**2. Einschätzung der Anti-Cheat-Systeme**

| Anti-Cheat | Geschätztes Konfliktrisiko |
|---|---|
| Valve Anti-Cheat (VAC) | Gering |
| Easy Anti-Cheat (EAC) | Gering |
| BattlEye | Gering |
| Riot Vanguard | Gering, ungetestet |
| EA Javelin Anti-Cheat | Gering, ungetestet |

Alle Angaben sind technische Einschätzungen, keine praktischen Kompatibilitätstests oder Herstellerfreigaben. Fehlerkennungen, Startprobleme oder Sanktionen lassen sich nicht ausschließen. Bei einer Anti-Cheat-Warnung die App schließen und den Spiele-Support kontaktieren; keine Schutzfunktionen deaktivieren. Besonders vorsichtige Nutzer können die App während eines Matches schließen und danach ihre Challenge manuell bestätigen.

Offizielle Anbieterhinweise: [Valve VAC](https://help.steampowered.com/de/faqs/view/571a-97da-70e9-ff74) · [Easy Anti-Cheat](https://www.easy.ac/support/articles) · [BattlEye FAQ](https://www.battleye.com/support/faq/) · [EA Javelin](https://help.ea.com/de/articles/platforms/pc-ea-anticheat/).

</details>

## Build / test
- `node V2/tests/engine.cjs` from the repo root.
- `V2\Build.cmd` on Windows with .NET 8 SDK and NuGet access.
- Open `V2/web/index.html` directly for a UI-only offline preview (browser storage, no native Steam or external research bridge).
- Windows V2 workflow builds, tests and publishes a new prerelease when V2/VERSION has not already been released. V2/VERSION also drives executable metadata, UI and update comparison; the extracted ZIP is tested against that version before publication. V1 releases remain untouched. The executable is unsigned; only run a verified build downloaded from this repository.

## Beta 20 stability & usability (available in Store 2.4.23.0)

- Profile preferences now weight eligible objectives instead of narrowing Competitive or Adventure to a few tasks; Chill still avoids hard tasks where alternatives exist. The last eight distinct suggestions per game are considered, including when many other titles have rotated in between. Unsuitable and too-hard feedback still excludes tasks.
- Unfinished sessions survive midnight/restart. An untouched session can be redrawn; a started or paused session keeps its progress. Closing a carried session on the next day honours that day's explicit closure. XP and existing save schema stay unchanged.
- Only the visible panel and global badges are refreshed, and challenge-pool details are populated when opened. Existing controls retain their expansion and keyboard focus; open challenge estimates, pin and enable labels are clearer.
- Known reviewed games do not repeatedly trigger automatic research unless Steam launch metadata is missing. Manual research remains available. The latest local backup and native close snapshot are recorded immediately, while redundant queued disk writes are coalesced.
- Review tests: `node V2/tests/polish.cjs` (200 synthetic games, 250 rotations and 2,500 tasks), `node V2/tests/polish-ui.cjs` (Chromium, mocked local API, no external traffic), plus the existing tests. The review workflow builds and validates the Windows executable without creating a release.

## Game Mastery and Store updater (review candidate)

- Existing rotation XP is attributed to the completed game IDs in each rotation, including the original multiplier. Game levels use 500 game XP per level. This does not issue additional XP or change the global rank, rotation rewards or the save format.
- The Profile & Stats page lists game progress and expandable achievements, including games removed from the library when history remains. My Games shows a small progress summary. Known titles are reconciled on re-add only through an unambiguous exact name or Steam ID; editions remain separate.
- Raw completed challenge counts and XP reflect the existing self-reported history, not actual gaming time. Mastery achievements only count completed objectives from settled rotations, at most once per title/game/rotation date. Higher goals require a variety of objectives and multiple days; no streak decay, account, time verification, telemetry, in-game integration or new data transfers. Undo/delete recomputes rewards and unlocks directly from the surviving state; archive does not award twice. No claims of verified in-game achievements.
- Four general achievement definitions cover any game; 25 additional game-specific definitions across 12 reviewed profiles, with two reused for older conditional FIFA/EA FC Ultimate Team editions. Specific achievements require exact reviewed objective matches (title, anchor and description), including historical matches. Unknown or materially changed historical challenges contribute to general progress only. `web/mastery-data.js` is the frozen reviewed objective mapping: append verified new signatures, retain previously approved historical entries, and update the selectors/tests in `web/mastery.js` when adding definitions. Do not infer game modes from unverified titles or online metadata.
- All progress is derived from existing local plans; no new saved fields or migration needed. `node V2/tests/mastery.cjs` and `node V2/tests/mastery-ui.cjs` exercise the logic and browser UI. The public beta and Store submission are unchanged until release approval.
- Store builds expose “Update im Store prüfen” / “Check for updates in Store”, opening the fixed QuestRotation product page only on explicit click. The portable updater is unchanged.

## Near-term roadmap / acceptance gates

1. Challenge quality: accessible, concrete, game-specific suggestions, realistic effort and accurate prerequisites.
2. Usability: clear outcomes, fewer unnecessary clicks, keyboard accessibility and window resizing.
3. Reliability: test Windows startup, Steam scan/launch, save protection, backup recovery and existing online/offline behavior. Release only after validation.

No new feature expansion is planned for the near term. V1 stays available as a separate download.


## Integrated GitHub updates

From beta.11, the unpackaged Windows build shows **Update now** when a newer GitHub release has both an uploaded ZIP and its matching SHA-256 file. Only an explicit click starts the download. The local host checks the fixed release source, size, hash, package identity and x64 executable; it backs up the user state and application files, then a separate copy of the running executable installs the verified package after graceful shutdown. The updated UI must confirm startup. Only recognized application files are replaced, no elevation is requested, and user data is not part of the update archive. A failed replacement or confirmed failed startup attempts recovery; if Windows keeps files locked or recovery fails, the previous files and state backup remain in `%LOCALAPPDATA%/QuestRotation/UpdateWork/<job>`. Do not delete the recovery folder until the updated app is working. There is also a manual ZIP download. This is integrity verification over HTTPS, not Authenticode signing. Packaged Store installations use Store updates instead; the runtime detects package identity and disables this route. One last manual update is necessary from beta.10 or earlier.



### Cross-platform search preview (2.4.0-beta.16)

One **Add game** dialog offers online game search, installed PC imports and manual entry. Game identities and cover IDs from IGDB are separate from Steam launcher IDs. Cover images are cached locally; online lookup may be disabled in Settings. Existing titles without covers can be matched explicitly; automatic matching on adding/importing games or entering My Games only attaches a unique exact title and never guesses a franchise. Unmatched games are rechecked no more than daily after successful lookups. The native Windows caption uses matching dark DWM colors while preserving resize, minimize, maximize and close behavior, with system defaults on unsupported/high-contrast systems. Riot artwork remains disabled pending approval. IGDB is credited in the search and library UI.

The HTTPS search endpoint must be deployed and verified separately before releasing this preview. It accepts a search term only and uses server-side Twitch application credentials. No key is included in the Windows app. If the endpoint is unavailable, the UI shows the error and retains local suggestions and manual entry.


### Profile colors (2.4.0-beta.17)

The rotation panel previews the selected profile: Balanced (lime), Chill (ice blue), Competitive (warm orange), Adventure (violet), Random (gold). Each new session persists its actual profile; ongoing rotations retain their profile for swaps and history. Earlier sessions without a recorded profile use a neutral label. CSV export includes the profile.
