# QuestRotation – Windows Beta

Version: `2.4.0-beta.5`. The current beta is deliberately isolated from the public 1.4 beta:
- Branch: `develop/v2`; original code and public releases remain unchanged.
- Windows 10/11, x64 (64-bit Intel/AMD); 32-bit Windows is not supported by this package.
- Windows executable: `QuestRotation.exe`. Build with `V2\Build.cmd` from the repository root on Windows.
- Local port: 49165. Data: `%LOCALAPPDATA%\QuestRotation\Data`. The original beta database is only read when the user explicitly selects **Beta-Daten übernehmen** in Settings.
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
- Game-first daily selection, preference for games absent from recent rotations, pinning, independent quest/game swaps, quest locks, pause/resume, completion/undo. Multiple sessions per day: archive completed rotations and retain XP/history, archive and start again immediately, or delete a completed session (including its XP) after confirmation. A manually closed session stays closed after restarting the app.
- Automatic challenge pool on adding a game; optional genre, local suggestions for known titles, Steam search and installed-library import.
- 200 newly reviewed original challenge ideas for 10 games (20 each), plus 241 legacy tasks for 38 other profiles; exact game mechanics, named maps/classes/modes, prerequisites and source links. No generic fallback or automatic headline-to-quest conversion in new rotations. Unknown games remain saved pending a curated profile. Unstarted unlocked tasks are upgraded when a compatible newer catalog is available; protected progress, XP and history remain intact. Evidence documents mechanics, not official quests or tested compatibility. Reddit/news/Steam/Wikipedia are research leads only.
- Steam top-five numbers from the existing Steam charts adapter, not scraped from SteamDB; link to SteamDB for independent comparison. No fabricated ranking if sources fail.
- XP, levels, seven ranks, badges, activity and estimated minutes, recent 10/history filter and CSV. Manual progress in 25% steps; XP are granted only on full rotation completion. Four local feedback options (interesting, boring, unsuitable, too hard) are available before or after completion; unsuitable/too-hard tasks are skipped, with per-game rating reset.
- Gaming profiles: balanced, chill, competitive, adventure and random. Preferences apply to new challenges rather than replacing started tasks.
- Steam cover repair using official Steam hosts, local image cache, and a manual retry. A non-Steam title without a matching Steam ID may retain initials.
- Online startup update check and manual check in Settings; the release link opens GitHub for a manual download. A separate data-only challenge catalog is fetched from the fixed GitHub URL at startup/reconnect or on demand, validated and cached for offline use. See `V2/catalog/README.md`.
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
| Reading local Steam library information | Yes |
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
| Lesen lokaler Steam-Bibliotheksinformationen | Ja |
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
- Windows V2 workflow builds, tests and publishes a new prerelease when V2/VERSION has not already been released. V1 releases remain untouched. The executable is unsigned; only run a verified build downloaded from this repository.

## Roadmap / acceptance gates
1. Preview validation: Windows start, Steam scan/launch, live research, data migration on a real beta dataset, keyboard accessibility and window resizing.
2. Transactional SQLite storage; preserve history and provide tested migrations and crash recovery.
3. Research quality: exact Steam app ID resolution, multilingual challenge templates, stronger genre/progression filters, source freshness and true optional Twitch integration using official authorization; never label generated ideas as live trends. Cover caching.
4. Progression: cosmetic unlocks, more accessible original sound pack, optional actual playtime measurement, explicit Discord share and optional rich presence. No account requirement.
5. Installer and safe verified update flow, signed Windows builds where feasible, beta release after acceptance; evaluate Steamworks and additional launchers. V1 stays available as a separate download. V2 prereleases use their own workflow and version file.
