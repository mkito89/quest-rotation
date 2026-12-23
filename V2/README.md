# Quest Rotation 2.0 – Public Beta 3

This public V2 beta is deliberately isolated from the public 1.4 beta:
- Branch: `develop/v2`; original code and public releases remain unchanged.
- Windows executable: `QuestRotation2.exe`. Build with `V2\Build.cmd` from the repository root on Windows.
- Local port: 49165. Data: `%LOCALAPPDATA%\Quest Rotation 2 Preview\Data`. The original beta database is only read when the user explicitly selects **Beta-Daten übernehmen** in Settings.
- Existing beta data is copied into an empty preview profile, including old points, dates, completed tasks and game IDs. JSON backup import/export also works. Import never overwrites the beta.
- No login, no real-money rewards. XP are reversible if you undo a challenge.
- V2 uses an independent Windows window with the official Quest Rotation icon and Microsoft Edge WebView2 Runtime. If WebView2 cannot open, the previous browser mode is available as an optional fallback. Extract the entire ZIP into one folder; do not move the EXE alone.

## Included
- Rebuilt responsive dashboard, game library, history, profile/stats and settings.
- German/English navigation and key controls; actual legacy/local challenge text and existing source adapters remain German in this preview.
- Game-first daily selection, preference for games absent from recent rotations, pinning, independent quest/game swaps, quest locks, pause/resume, completion/undo. Multiple sessions per day: archive completed rotations and retain XP/history, archive and start again immediately, or delete a completed session (including its XP) after confirmation. A manually closed session stays closed after restarting the app.
- Automatic challenge pool on adding a game; optional genre, local suggestions for known titles, Steam search and installed-library import.
- 265 curated challenges across 41 profiles; explicit game goals, objective categories, real difficulty tiers, and clearly labelled genre/fallback ideas. Old generic tasks are upgraded in the active rotation only when unfinished and unlocked. Existing Reddit/news/Steam/Wikipedia adapters remain optional; only matching, dated measurable source titles qualify as fresh community challenges. No verified Twitch trend claims.
- Steam top-five numbers from the existing Steam charts adapter, not scraped from SteamDB; link to SteamDB for independent comparison. No fabricated ranking if sources fail.
- XP, levels, badges, activity and estimated minutes, recent 10/history filter and CSV.
- Local persistence, backup/export and migration; storage recovery from server backup on corrupt JSON.

## Build / test
- `node V2/tests/engine.cjs` from the repo root.
- `V2\Build.cmd` on Windows with .NET 8 SDK and NuGet access.
- Open `V2/web/index.html` directly for a UI-only offline preview (browser storage, no native Steam or external research bridge).
- Windows V2 workflow builds, tests and publishes a new prerelease when V2/VERSION has not already been released. V1 releases remain untouched. The executable is unsigned; only run a verified build downloaded from this repository.

## Roadmap / acceptance gates
1. Preview validation: Windows start, Steam scan/launch, live research, data migration on a real beta dataset, keyboard accessibility and window resizing.
2. Transactional SQLite storage; preserve history and provide tested migrations and crash recovery.
3. Research quality: exact Steam app ID resolution, multilingual challenge templates, stronger genre/progression filters, source freshness and true optional Twitch integration using official authorization; never label generated ideas as live trends. Cover caching.
4. Progression: cosmetic unlocks, more accessible original sound pack, optional actual playtime measurement, explicit Discord share and optional rich presence. No account requirement.
5. Installer and safe verified update flow, signed Windows builds where feasible, beta release after acceptance; evaluate Steamworks and additional launchers. V1 stays available as a separate download. V2 prereleases use their own workflow and version file.
