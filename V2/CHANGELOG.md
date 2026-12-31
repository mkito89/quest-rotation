## 2.4.0-beta.22 – Community Update 💚

**Morgen, am 1. Januar 2027, startet unser Betatest auf ProjPilot!** Zum Jahreswechsel haben wir ein neues Spiel für eure Bibliothek – QuestRotation selbst.

- Unter **Meine Spiele → QuestRotation** warten acht freiwillige Community Quests auf euch. Empfehlt die App einem Freund, schlagt eine Challenge vor oder spielt zu zweit. Mit jeder Aufgabe sammelt ihr einmalig Community-XP, vom Rookie bis zur QuestRotation Legend.
- Ihr entscheidet, ob ihr eine Zusatzaufgabe in eurer Rotation sehen wollt. Überspringen kostet nichts. Eure normalen Spiele, XP und Game Mastery bleiben davon unabhängig. Die Karte könnt ihr ausblenden und in den Einstellungen wieder einblenden.
- Eure Ergebnisbilder zeigen jetzt die aktuellen Mastery-Level der Spiele und einen QR-Code zur [Downloadseite](https://quest-rotation.pages.dev/). Ihr entscheidet, wo ihr das PNG teilt.
- In den Einstellungen könnt ihr Fehler melden und Spiele, Challenges oder Verbesserungen vorschlagen. Wir bereiten den E-Mail-Entwurf vor, ihr verschickt ihn selbst.
- Eine kurze Übersicht zeigt euch einmalig, was neu ist.

**Unsere erste Frage für den Test:** Welche Challenge hat euch dazu gebracht, ein Spiel wieder zu starten, das schon lange in eurer Bibliothek lag?

Danke an alle, die mitspielen, testen und uns ehrliches Feedback geben. Wir wünschen euch einen guten Start ins neue Jahr und viele schöne Gaming-Abende! 🎮

**English:** Our ProjPilot beta test starts tomorrow, January 1, 2027. Find eight optional quests and separate Community Mastery in My games. Opt into bonus tasks or hide the card, share result images with game levels and a download QR code, and draft feedback from Settings. A one-time summary highlights the changes. Thanks for playing and testing. Happy New Year!

## 2.4.0-beta.21 - Game Mastery and rotation polish

- Game Mastery: game XP and 29 achievement definitions; local progress derived from existing saves, with duplicate-completion protection.
- Continue incomplete rotations across midnight, broaden challenge choice by profile, preserve keyboard focus and reduce unnecessary rendering and research.
- One canonical transparent QuestRotation brand mark in the app sidebar, result image export and OBS; Windows package icons retain the matching tile variant.
- Complete original WebView2 SDK license and notice texts are included verbatim in the portable ZIP README.md, preserving compatibility with the GitHub updater in older releases.

## 2.4.0-beta.20 – Expanded challenge catalog

- 1,003 game-specific challenges across 49 profiles (866 source-linked suggestions in 26 reviewed profiles and 137 existing tasks); 78 genre and 20 conditional older FIFA/EA FC Ultimate Team ideas.
- More varied, measurable game-specific objectives, from CS2 Deathmatch Top 5 and favorite-club Ultimate Team squads to new classes, racing goals, team modes and exploration.
- Explicit mechanics, mode requirements and difficulty; no changes to selection rules, XP, UI or protected progress. Sources document mechanics, not playtest certification.

## 2.4.0-beta.19 – Challenge logic feedback pass

- Reworked unprofiled titles: 19 genre pools with measurable goals, explicit requirements and profile-compatible difficulty/type; no newly generated universal filler tasks.
- Game type derives from IGDB genre metadata when supplied by the search API and Steam/Wikipedia profile research, with a manual genre selector for unprofiled titles. Unknown games stay in the library while awaiting a suitable pool.
- EA SPORTS FC 27: Ultimate Team only, including Rivals with a bronze goalkeeper, squad-building constraints and the Joker. Older FIFA/FC editions use conditional UT ideas rather than career/kick-off.
- CS2: clutch accepts 1vX; AC EVO: precise fuel comparison and consecutive COTA improvements; PoE 2: build experimentation and an optional new class.
- Exact reviewed objectives are preserved when unchanged; revised wording upgrades only unanswered, unstarted, unlocked quests. No change to XP/history or current protected progress.

## 2.4.0-beta.18 – Unified QuestRotation logo

- Official wallpaper-inspired brand mark with continuous round rotation arcs, prominent connected arrowheads and the neon-green diamond star, used for the desktop icon, app, result images, OBS and website.
- No changes to challenges, profile colors, XP or saved data.

## 2.4.0-beta.17 – Gaming profile identities

- Slim, rounded dark scrollbars without arrow buttons; native wheel, keyboard and drag behavior retained, with Windows high-contrast fallback.
- Five distinctive, accessible dark rotation themes: lime Balanced, ice-blue Chill, warm orange Competitive, violet Adventure and gold Random.
- History and recent sessions show the profile name, symbol and matching color; new sessions snapshot the actual selected profile and CSV export includes it.
- Selecting a new profile previews its color immediately, while started sessions and their challenge replacements keep the original style. Older saves without a recorded profile remain neutral. No XP or history changes.

## 2.4.0-beta.16 – cross-platform search preview

- One Add game dialog with existing local imports; automatic cover matching replaces the manual refresh button.
- Dark native Windows title bar with unchanged window controls and high-contrast fallback.
- IGDB game search with title, year, platform and artwork previews; separate metadata IDs, local cover cache and explicit matching of ambiguous old entries.
- Existing Steam launch IDs and local library preserved; Riot artwork remains pending approval.
- Preview only until live search, artwork and Windows integration are verified.

# QuestRotation – 2.4.0-beta.15 · Unabhängiger Instanzschutz (Testfassung)

- Ein fremder Listener auf Port 49165 blockiert die Oberfläche nicht mehr. Die App bindet exklusiv einen freien Loopback-Port, ohne fremde Prozesse zu beenden oder deren Socket zu übernehmen.
- Der Instanzschutz unterscheidet laufende QuestRotation-Desktopprozesse von Update-Helfern und fremden Anwendungen.
- Der Windows-Integrationstest verwendet den veröffentlichten Beta-11-Update-Helfer mit einem fremden Listener auf dem bisherigen Port.

# QuestRotation – 2.4.0-beta.14 · TCP-Neustart (Testfassung)

- Windows kann beendete TCP-Verbindungen vorübergehend im TIME_WAIT-Zustand halten. Die Desktop-Oberfläche nutzt dann automatisch einen freien exklusiven Loopback-Port. Keine Registry-Änderung, keine erzwungene Portwiederverwendung.
- Ein Instanz-Mutex schützt vor parallelen neuen App-Instanzen. Der ursprüngliche Port wird im Hintergrund wieder für OBS und authentifizierte Fensteraktivierung reserviert; OBS zeigt bis dahin einen vorübergehenden Link.
- Spielstand, Katalog und Update-Sicherungen bleiben unverändert.

# QuestRotation – 2.4.0-beta.13 · Neustart-Hotfix (Testfassung)

- Wartet bei einem vorübergehend belegten lokalen Port auf dessen Freigabe, insbesondere nach In-App-Updates. Keine erzwungene Portfreigabe, kein Beenden fremder Anwendungen.
- Der aktualisierte Prozess meldet einen Startfehler ohne blockierenden Dialog an den Update-Ablauf; die Wiederherstellung kann wie vorgesehen erfolgen. Lokale Diagnose im UpdateWork-Ordner.
- Der Windows-Selbsttest prüft die Übergabe eines kurzzeitig belegten Ports und den Umgang mit einem dauerhaft belegten Port. Keine neuen Funktionen.

# QuestRotation – 2.4.0-beta.12 · Plattformübergreifende Spielesammlung (Testfassung)

- „Games importieren“ öffnet eine Plattformauswahl. Steam, Epic und GOG suchen lokal installierte Spiele; Riot, Battle.net, EA und Ubisoft schlagen erkannte lokale Windows-Einträge vor. Microsoft Store/Xbox PC und Konsolen (PlayStation, Xbox, Nintendo) werden zunächst manuell hinzugefügt. Jede Plattform bietet manuelle Eingabe an; eine vollständige gekaufte Online-Bibliothek wird nicht ausgelesen.
- Spiele können mehreren Plattformen zugeordnet sein, ohne doppelte Rotationen oder Verlust bestehender Daten. Direkter Spielstart bleibt für Steam verknüpft; keine automatische Anmeldung oder Ausführung anderer Launcher.
- Vor Veröffentlichung: lokale Erkennung, Paket, Store-Kompatibilität und Datenmigration unter Windows testen.

# QuestRotation – 2.4.0-beta.11 · Integrierter GitHub-Updater

- „Jetzt aktualisieren“ lädt ein neueres GitHub-Release auf ausdrücklichen Klick herunter, zeigt den Downloadstatus und startet die App nach bestätigter Spielstandspeicherung neu.
- SHA-256-Prüfung, feste GitHub-Downloadziele, begrenzte ZIP-Größen und erlaubte Programmdateien. Ein separater Prozess sichert die bisherigen Dateien und stellt sie bei einem Installations- oder bestätigten Startfehler wieder her; falls eine sichere Wiederherstellung nicht möglich ist, bleiben die Sicherungen erhalten.
- Microsoft-Store-Pakete verwenden keinen GitHub-Updater. Reine Challenge-Katalog-Updates funktionieren wie bisher. Die GitHub-Beta ist weiterhin unsigniert; der Hash schützt die Paketintegrität, nicht vor einem kompromittierten Herausgeberkonto.
- English: opt-in integrated portable update, validated release package, save-before-restart and recovery copy. Microsoft Store updates remain managed by the Store.

# QuestRotation – 2.4.0-beta.10 · Versions-Hotfix

- Korrigiert die veraltete Beta-5-Versionsanzeige und den fälschlichen Update-Hinweis in den letzten Betas.
- Versionsanzeige, Update-Vergleich, Windows-EXE-Metadaten und Release-Paket nutzen automatisch dieselbe Versionsnummer aus `V2/VERSION`.
- Der Release-Build prüft die Versionsnummer in der entpackten EXE, die Update-Logik und die gerenderte Oberfläche. Alle Challenges und Spielstände bleiben unverändert.
- English: fixes stale beta.5 version display and repeated update notice; a single build version drives metadata, UI and updater, verified in the extracted ZIP.

# QuestRotation – 2.4.0-beta.9 · Challenges für alle Games

- **Customized Challenges** für Spiele mit einem passenden Spielprofil; **Generic Challenges** für alle anderen Titel. Beide sind direkt in der Bibliothek und in der Rotation gekennzeichnet und nutzen dieselbe XP-Logik.
- 20 neue, an der offiziellen Spielbeschreibung orientierte Megabonk-Challenges. Insgesamt 220 kuratierte Ideen in 11 aktualisierten Spielprofilen sowie 38 bisherige Profile.
- Neue und bestehende Spiele ohne Profil können offline an Rotationen teilnehmen. Individuelle Profile ersetzen allgemeine Ideen automatisch; begonnene, fixierte und beantwortete Challenges bleiben erhalten. Keine automatische Ableitung von Aufgaben aus News.
- English: Customized and Generic Challenges, offline support for unprofiled titles, 20 new Megabonk ideas, preserved progress and equal XP rules.

# QuestRotation – 2.4.0-beta.8 · Gaming-Buddy Usability

- „Spiel starten“ ersetzt die bisherige Steam-Beschriftung auf Challenge-Karten und in der Bibliothek. Der Start erfolgt weiterhin über Steam.
- Aus den letzten Betas: „Erledigt“ oder „Nächstes Mal“ ohne Strafen; eine beendete Rotation kann archiviert werden, auch wenn nicht alle Challenges erledigt wurden.
- Übersichtliche Hauptaktionen, selten benötigte Einstellungen unter „Weitere Optionen“. Ergebnisbilder verweisen auf https://quest-rotation.pages.dev.
- English: Launch game replaces the Steam label (launch still uses Steam); Done / Next time, clean primary actions, optional controls tucked away and the official result-image URL.

# QuestRotation – 2.4.0-beta.7 · Usability Update

- Ergebnisbilder enthalten jetzt die offizielle Website: https://quest-rotation.pages.dev.
- Die Challenge-Karte zeigt „Erledigt“ und „Nächstes Mal“ gleichmäßig nebeneinander; Steam-Start bleibt direkt erreichbar.
- Fixieren, Challenge-/Spielwechsel, manueller Fortschritt und freiwilliges Feedback befinden sich unter „Weitere Optionen“. Keine bestehenden Funktionen oder Spielstände werden entfernt.
- English: updated result-image website; streamlined challenge actions, with optional controls tucked away.

# QuestRotation – 2.4.0-beta.6 · Gaming-Buddy

- **Nächstes Mal** beendet eine Challenge ohne Strafe, verpflichtende Wiederholung oder automatische Bewertung.
- Die Rotation kann auch dann beendet werden, wenn nicht alle Challenges erledigt wurden. XP werden für erledigte Spiele nach dem bestehenden Multiplikator vergeben; vorhandene XP bleiben erhalten.
- Verlauf, Backup, CSV, Ergebnisbild und OBS unterscheiden erledigte Challenges von „Nächstes Mal“.
- Entwicklungsfokus: Qualität der Challenges und Bedienbarkeit der bestehenden App.

English: Done or Next time. Finish a rotation at your own pace, keep earned XP, and move on without penalties.

# QuestRotation – 2.4.0-beta.5 · Privacy Update

- Neue deutsch- und englischsprachige [Datenschutzrichtlinie](https://quest-rotation.pages.dev/privacy.html) direkt in den Einstellungen verlinkt.
- Transparente Hinweise zu Online-Anfragen und lokaler Spielstandspeicherung. Keine Änderung der Spielstandslogik, kein Tracking hinzugefügt.
- English: privacy policy link in Settings, explicit online data-flow notice. Existing local saves and gameplay are unchanged.

# QuestRotation – 2.4.0-beta.4 · Windows Startup Hotfix

- Behebt die in Beta.3 nachgewiesene Architektur-Inkompatibilität: Die AnyCPU-EXE konnte auf 64-Bit-Windows einen ausschließlich x86-kompilierten WebView2-Loader laden (HRESULT 0x8007000B).
- EXE und nativer Loader sind jetzt ausdrücklich auf Windows x64 (Intel/AMD) ausgerichtet. Keine Neuinstallation von Windows, kein Browser-Fallback. Dieses Paket unterstützt kein 32-Bit-Windows.
- Der Release-Build prüft die Architektur im entpackten ZIP und startet dort ein echtes WebView2-Testfenster mit temporärem Profil und lokaler HTML-Seite. Erst nach erfolgreichem Test darf veröffentlicht werden.
- Alte App schließen, neue ZIP vollständig in einen **neuen Ordner** entpacken und QuestRotation.exe starten. Der vorhandene Spielstand bleibt im lokalen Profil. Vorher JSON-Backup empfohlen.

English: fixes the verified x86 loader / AnyCPU mismatch on x64 Windows. Build and packaging enforce x64, then test WebView2 from the extracted release archive. No browser fallback.

# QuestRotation – 2.4.0-beta.3 · Native Desktop

- Einheitlicher Name in EXE, Windows-Dateieigenschaften, Taskleiste, Backup und Paket. Versionsnummern bleiben nur Versionsinformationen.
- Automatischer einmaliger Umzug des bisherigen lokalen Profils einschließlich Spielstand, Backup und WebView2-Speicher in `%LOCALAPPDATA%\QuestRotation\Data`. Vorhandene neue Profile werden nicht überschrieben; bei gesperrten Dateien bricht der Start verständlich ab.
- Kein Browser-Ersatzmodus mehr. WebView2 wird vor dem Start geprüft, das native Fenster zeigt einen Startstatus und hat ein Zeitlimit für die Initialisierung. Bei fehlender Runtime kann der Nutzer ausdrücklich die offizielle Microsoft-Downloadseite öffnen.
- Vor dem Update alte Version schließen, JSON-Backup exportieren, ZIP vollständig in einen neuen Ordner entpacken und `QuestRotation.exe` starten. Native Windows-Praxisprüfung steht noch aus.

English: unified product identity, non-overwriting profile migration, native startup with bounded initialization and official runtime download only on explicit request. No browser fallback.

# QuestRotation – 2.4.0-beta.2 · Shutdown & Reliability

- Beim Schließen des nativen Fensters letzten lokalen Spielstand sichern, WebView2 explizit freigeben, lokalen Server beenden und Prozess verlassen. Falls der Schreibvorgang nicht bestätigt werden kann, fragt die App nach; die vorhandene lokale Sicherung bleibt bestehen.
- Ein auf den eigenen Prozess begrenzter 6-Sekunden-Notausstieg greift erst nach Speicherbestätigung bzw. ausdrücklicher Schließentscheidung. Keine anderen Edge-, Chrome-, WebView2- oder Spielprozesse werden beendet.
- Browser-Ersatzmodus: Schließhinweis mit 5 Sekunden Reload-Karenz, sonst spätestens nach 90 Sekunden ohne authentifizierte Aktivität. Kein Beenden fremder Browserprozesse.
- Automatisierte Tests für Snapshot, Zeitstempel, Backup und Schließhinweise. Praxisprüfung des Windows-Dateilocks noch erforderlich.

English: explicit graceful WebView2 disposal, final local state snapshot and atomic save, bounded host-only shutdown fallback, browser close hint and shorter idle timeout. No other processes are terminated.

# QuestRotation – 2.4.0-beta.1 · Challenge Overhaul

## Deutsch
- 200 neu kuratierte, eigenständige Challenge-Ideen (20 je Titel) für Assetto Corsa EVO, Assetto Corsa Competizione, WARDOGS, Aviassembly, Pool Blitz, Counter-Strike 2, DRAGON BALL: Sparking! ZERO, EA SPORTS FC 27, Path of Exile 2 und CloverPit. Konkrete Spielmechaniken, Strecken, Modi und Rollen mit Voraussetzungen und Quellen; keine offiziellen Entwicklerquests. Weitere 38 bisherige Spielprofile bleiben als lokaler Altbestand verfügbar und werden schrittweise überarbeitet.
- Keine Genre- oder beliebigen Ersatzaufgaben in neuen Rotationen. Spiele ohne passenden Katalog bleiben in der Bibliothek; Recherche-Treffer sind Hinweise, keine automatisch freigegebenen Quests.
- Datenbasierter, versionierter Challenge-Katalog: lokal enthalten, online beim Start und Wiederverbinden sowie per Schaltfläche in den Einstellungen aktualisierbar. Ein neuer Katalog benötigt keine neue EXE. Ungültige/veraltete Antworten werden abgelehnt.
- Feedback: Interessant, Langweilig, Unpassend, Zu schwer. Unpassende/zu schwere Aufgaben werden nicht mehr ausgewählt; Bewertungen pro Spiel zurücksetzbar. Keine automatische Übermittlung.
- Unbegonnene, nicht fixierte Aufgaben werden bei passendem neuen Katalog ersetzt. Bereits begonnene, abgeschlossene, gesperrte und pausierte Aufgaben sowie XP/Historie bleiben unverändert. Kein Eingriff in Spiele.
- Vor dem Update ein JSON-Backup exportieren, alte App schließen, die neue ZIP vollständig entpacken und QuestRotation2.exe starten. Windows-Build bleibt unsigniert. Quellenprüfung ist kein Spieltest; Modi, Freischaltungen und Early-Access-Inhalte können variieren.

## English
200 concrete original, source-linked challenge ideas across ten initial packs, explicit prerequisites, 38 legacy profiles retained, no generic filler in new sessions, offline catalog with validated online data updates, local four-way feedback and preserved started/locked/completed sessions and XP. Unknown games wait for curated content. Windows beta; no claim of official quests or in-game verification.

# QuestRotation – 2.3.0-beta.1

## Deutsch
### Quality
- Steam-Cover mit mehreren offiziellen Bildquellen, lokalem Cache und manuellem Wiederholungsversuch; Steam-ID-Erkennung bei eindeutigem Titel.
- 271 individuelle Challenges für 42 Spiele, darunter DRAGON BALL: Sparking! ZERO. Allgemeine Ersatzaufgaben werden gekennzeichnet.
- Update-Prüfung beim Start mit Internetverbindung sowie in den Einstellungen; Download weiterhin manuell.
### Progression
- Gaming-Profile: Ausgewogen, Chill, Competitive, Adventure und Zufall.
- Persönliche Challenge-Bewertungen, manuelle Teilfortschritte (25/50/75 Prozent), sieben XP-Ränge und persönlicher XP-Rekord.
- Begonnene Challenges bleiben beim Neuwürfeln und beim Aktualisieren geschützt.
### Community
- Optionale lokale OBS-Browserquelle, PNG-Grafik für Discord und manuell übernommene Twitch-Zuschauerwahl. Keine Twitch-Live-API, keine automatische Veröffentlichung und kein Ingame-Overlay.

V1 bleibt separat verfügbar. Bestehende V2-Spielstände, XP, Historie und Spiele bleiben erhalten. Vorher JSON-Backup exportieren, alte App schließen, die neue ZIP komplett entpacken und QuestRotation2.exe starten.

## English
Steam cover caching and repair, 271 curated challenges for 42 titles, online update detection (manual installation), gaming profiles, ratings, manual progress, seven ranks, personal best, optional local OBS browser source, PNG sharing and manually applied viewer choice. No live Twitch API, automatic Discord posting or in-game overlay. Existing V2 data and V1 downloads remain available.

[Anti-Cheat FAQ](https://mkito89.github.io/quest-rotation/#anticheat)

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





