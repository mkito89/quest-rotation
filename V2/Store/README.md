# QuestRotation – Microsoft Store update candidate

- Published Store version: MSIX 2.4.23.0 (app beta.23), source commit f66b0c7f2ff1909e82c6ea7a0346cdf5dd5590d7.
- Community Update candidate: MSIX 2.4.24.0, app 2.4.0-beta.24, x64, same package name, publisher and package family. Publication requires Microsoft certification.
- Microsoft signs the submission package after certification. The unsigned upload is NOT a public sideload installer.
- Store data remain in the existing package LocalState directory. Portable profile remains separate; no automatic migration.
- No GitHub binary update in Store builds. Challenge catalog and IGDB metadata/cover lookup are still available as online features.
- runFullTrust required for the WinForms host, local-only HTTP backend and WebView2; operates as current user, not as administrator.
- Windows 10 version 2004 (build 19041) or later, x64, .NET Framework 4.8 and installed WebView2 Runtime.

## Candidate workflow

GitHub Actions on store/msix-next packages the unsigned MSIX, builds the original submitted source, signs separate CI-only copies with a temporary certificate, installs 2.4.23.0 and upgrades it to 2.4.24.0, checks library/profile, existing XP, per-game achievements, unfinished progression and update routing, and uninstalls. Only the unsigned new MSIX and SHA-256 are uploaded as artifacts. The CI test certificate is never distributed.

After first publication: in Partner Center open the same product (Store ID 9NTW8QHRF2SW), start an update, upload the candidate MSIX (not the surrounding ZIP), review the listing, privacy URL and testing notes, and submit for certification. Do not cancel or alter submission 1. A separate Microsoft certification is still required.

### What's new / Neuerungen

DE: Einheitliches offizielles QuestRotation-Logo in der App, Ergebnisbildern und OBS. Bestehende Windows-Paketicons bleiben erhalten.

EN: Unified official QuestRotation mark in the app, result images, and OBS. Existing Windows package icons remain unchanged.

DE: Game Mastery mit eigenen XP und Erfolgen pro Spiel aus dem vorhandenen Verlauf; globaler XP-Stand und gespeicherter Fortschritt bleiben unverändert. „Update im Store prüfen“ öffnet die feste Store-Produktseite. WebView2-Lizenzhinweise werden im Paket mitgeliefert.

EN: Local Game Mastery adds per-game XP and achievements from existing history without altering global progression. “Check for updates in Store” opens the fixed Store product page. WebView2 notices are included in the package.


DE: 1.003 spielspezifische Challenges, konkrete Genre-Challenges, bessere Profilauswahl und weniger Wiederholungen; aktive Rotationen bleiben über Mitternacht erhalten. Optimierte Bedienung und Datenspeicherung.

EN: 1,003 game-specific challenges, concrete genre objectives, improved profile selection and fewer repetitions; active rotations persist across midnight. Refined usability and persistence.


DE: Plattformübergreifende Spielesuche mit Cover-Vorschau, lokale PC-Importe, optionale individuelle und allgemeine Challenges, „Nächstes Mal“ ohne Strafe, fünf farblich gestaltete Gaming-Profile mit History-Kennzeichnung, dunkle Windows-Titelleiste und dezente Scrollleisten und ein vereinheitlichtes QuestRotation-Logo. Diese Store-Ausgabe erhält Programmupdates ausschließlich über den Microsoft Store.

EN: Cross-platform game search with cover previews, local PC imports, optional game-specific and generic challenges, a penalty-free “Next time” option, five distinct gaming profile themes with history labels, a dark Windows title bar and refined scrollbars, and unified QuestRotation branding. This edition receives application updates exclusively via Microsoft Store.

Privacy policy: https://quest-rotation.pages.dev/privacy.html
