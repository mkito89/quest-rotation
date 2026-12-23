# QuestRotation – Version 2.0.0-beta.4

## Deutsch
- Einheitlicher Name **QuestRotation** in der App, im Fenstertitel und in den Windows-Programmeigenschaften. Keine „2“ im Produktnamen.
- Die Versionsnummer bleibt in den Einstellungen und Release-Informationen verfügbar.
- Ausschließlich Branding-Änderungen: Die Session-Funktionen, Challenges, XP, History und der bisherige V2-Spielstand bleiben unverändert.
- ZIP vollständig entpacken und `QuestRotation2.exe` starten. Der interne EXE-Name bleibt zur Unterscheidung von der alten V1-Version erhalten.

## English
Unified **QuestRotation** branding in the app, window title and Windows product metadata, with the version shown separately in Settings and release notes. The existing V2 saves, executable filename, sessions and other features remain unchanged.

[Anti-Cheat FAQ](https://mkito89.github.io/quest-rotation/#anticheat)

# Previous release – 2.0.0-beta.3 – Session Update

## Deutsch
- Beliebig viele Rotationen am selben Tag: Nach dem Abschluss stehen drei Optionen bereit.
  - **Archivieren & neu starten:** XP und History bleiben erhalten, die nächste Rotation startet sofort.
  - **Archivieren:** Session beenden, XP und History behalten, später manuell neu starten.
  - **Löschen:** Die abgeschlossene Session, ihr History-Eintrag und ihre XP werden nach Bestätigung entfernt.
- Mehrere Sessions desselben Tages sind anhand der Uhrzeit in der History unterscheidbar. CSV-Export enthält zusätzlich Session-ID und Start-/Endzeit.
- Neue Rotationen bevorzugen wie bisher länger nicht gespielte Titel und Challenges, soweit verfügbar.
- Spielstand der vorherigen V2-Betas, die 265 Challenges in 41 Spielprofilen und das Windows-Icon bleiben erhalten. V1 bleibt separat verfügbar.

**Update:** In der alten Version vorsichtshalber ein JSON-Backup exportieren, die App schließen, die neue ZIP vollständig in einen neuen Ordner entpacken und QuestRotation2.exe starten. Der vorhandene V2-Spielstand wird weiterverwendet.

**Hinweis:** Das Programm ist noch unsigniert. Das native Fenster benötigt Microsoft Edge WebView2 Runtime; Browser-Fallback bleibt verfügbar. Ein Installer und automatischer Updater sind noch nicht enthalten.

## English
Start multiple rotations on the same day. Archive completed sessions to retain points and history, archive and immediately start another, or confirm deletion to remove that session and its XP. A manually closed session remains closed across restarts. History shows session times; CSV includes session identifiers and timestamps. Previous V2 saves remain compatible.
