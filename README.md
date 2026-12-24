# QuestRotation – öffentliche Windows-Beta

**Version 1.4.0-beta.2 · kostenloser Test · noch keine offiziell auf Steam veröffentlichte App**

Weniger Auswahlstress, mehr Abwechslung: QuestRotation erstellt kleine tägliche Challenges für deine eigenen Spiele. Du entscheidest, wie viele Spiele in deine Rotation kommen. Erfolgreich abgeschlossene Rotationen bringen virtuelle Punkte (kein Geld, keine Auszahlung). Die letzten zehn Rotationen werden in einer History dargestellt.

[Offizielle Website](https://quest-rotation.pages.dev/) · [Gaming-Challenge-Ideen](https://quest-rotation.pages.dev/challenges/) · [English challenge guide](https://quest-rotation.pages.dev/en/challenges/) · [Discord-Community beitreten](https://discord.gg/V7kdTdmUNq)

## Von Gamern. Für Menschen.

QuestRotation ist ein unabhängiges, gründergeführtes Projekt. Marco behält die Entscheidungshoheit über die Grundidee. Wir entwickeln für Spieler und Creator, nicht für Unternehmensinteressen. Die Kernfunktionen sollen kostenlos bleiben; Gaming ist Freizeit, keine Verpflichtung.

[Unsere vollständige Philosophie (DE/EN)](PHILOSOPHY.md) · [Website](https://quest-rotation.pages.dev/#philosophie)

## Download

Die vorgefertigte Windows-Version wird über [GitHub Releases](https://github.com/mkito89/quest-rotation/releases) angeboten, sobald der Build dort veröffentlicht ist. Lade die ZIP herunter, entpacke sie vollständig und starte `QuestRotation.exe`. Falls nur der Quellcode verfügbar ist, nutze die Schritte unter „Selbst bauen“.

## Steam-Test

1. Starte die App und öffne **Meine Spiele → Steam-Spiele importieren**.
2. Wähle installierte Titel aus deiner lokalen Steam-Bibliothek. Bestehende manuelle Einträge werden bei gleichem Namen verknüpft.
3. Starte eine neue Rotation. Auf Wunsch kannst du über **Starten** direkt den Steam-Titel öffnen.
4. Um die App selbst aus Steam zu starten, füge die EXE über **Spiele → Steam-fremdes Spiel zur Bibliothek hinzufügen** hinzu. Wähle die Datei aus dem entpackten Ordner bzw. `dist\QuestRotation.exe` beim Selbstbau. Verwende einen dauerhaften Ordner.

Die App identifiziert lokal installierte Titel (auch aus weiteren lokalen Steam-Bibliotheken); sie ermittelt nicht die komplette im Account gekaufte Bibliothek. Kein Steam-Login, API-Key, Steamworks-App-ID oder Steam-Accountzugriff notwendig. Sie liest weder Steam-Kennwörter noch Account- oder Sessiondateien. Es wird ein Steam-Protokollaufruf ausgelöst; Steam entscheidet, ob das Spiel gestartet werden kann. Overlay, Steam Cloud, Steam-Achievements und eine offizielle Steam-Veröffentlichung sind nicht implementiert.

## Selbst bauen

Windows 10/11 mit .NET Framework 4.x und einem aktuellen Edge oder Chrome (ansonsten Standardbrowser). Den Quellcode vollständig entpacken und `Start-Beta.cmd` starten. Das Skript nutzt den auf Windows bereitgestellten C#-Compiler, benötigt keine Administratorrechte und keine Downloads. Alternativ `Build.cmd` verwenden und danach `dist\QuestRotation.exe` starten. Bei nicht vorhandenem Compiler bricht das Skript ab. Windows kann beim Ausführen eines unsignierten Programms Warnungen anzeigen; keine Schutzfunktionen deaktivieren.

## Daten und Datenschutz

- Die Beta beginnt mit leerer Spielebibliothek und getrenntem Speicher: `%LOCALAPPDATA%\Quest Rotation Beta\Data`. Die frühere 1.3-Version bleibt unverändert.
- Fortschritt, Punkte und Historie werden lokal gespeichert. Das Programm startet einen Server ausschließlich auf `127.0.0.1:49164` und verwendet ein zufälliges Sitzungstoken. Nach etwa drei Minuten Inaktivität beendet er sich.
- Import und lokale Challenges funktionieren offline. Es werden nur die ausgewählten Namen und App-IDs in der lokalen Quest-Rotation-Bibliothek gespeichert, keine Steam-Kontodaten oder Installationspfade.
- Bei aktiven Spielen und vorhandener Internetverbindung recherchiert die App automatisch über öffentliche Quellen (Steam, Reddit-RSS, Google-News-RSS, Wikipedia). Dabei werden Spielnamen als Suchbegriffe übermittelt. Quellen können ausfallen; Profil- und lokale Aufgaben sind keine aktuellen Twitch-Trends.
- Die Steam-Charts und Store-Angebote werden ebenfalls über öffentliche Valve-Endpunkte abgerufen; Bilder werden bei Steam-CDNs angefragt. Keine bezahlten Anzeigen, Affiliate-Links, Konten, Telemetrie oder Cloud-Synchronisierung der App.
- Vor der Weitergabe von Screenshots oder Fehlerberichten persönliche Informationen entfernen.

## Bekannte Einschränkungen

Dies ist eine frühe Beta. Windows-Build, Steam-Liveimport und Startverhalten müssen auf realen Windows-Systemen getestet werden. Einige öffentliche Quellen können sich ändern; nicht verfügbare Daten werden entsprechend gekennzeichnet. Die VDF-Erkennung kann bei abweichenden Steam-Installationen scheitern; manuelles Hinzufügen ist weiterhin möglich.

## FAQ – Anti-Cheat

Die folgenden Angaben beziehen sich auf die aktuelle **V2.0.0-beta.3**. Informationen zur V2-Beta: [V2-Dokumentation](https://github.com/mkito89/quest-rotation/tree/develop/v2/V2). [Online-FAQ (Deutsch/English)](https://quest-rotation.pages.dev/#anticheat).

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

## Feedback

Tausch dich mit anderen Testern auf [Discord](https://discord.gg/V7kdTdmUNq) aus oder teile deine Ideen. Fehlerberichte und Vorschläge bitte unter [Issues](https://github.com/mkito89/quest-rotation/issues) einreichen. Beschreibe Windows-Version, verwendete Beta-Version und Reproduktionsschritte, aber keine privaten Daten.

## Quellcode und Nutzungsrechte

Der Quellcode ist öffentlich einsehbar. Die veröffentlichte Beta ist kostenlos zur persönlichen Nutzung und zum Testen bereitgestellt. Es wird keine zusätzliche Open-Source-Lizenz erteilt.

QuestRotation ist ein unabhängiges Projekt und nicht mit Valve, Steam oder den dargestellten Spieleherstellern verbunden.
<img width="2949" height="1358" alt="image" src="https://github.com/user-attachments/assets/bf793484-8579-458f-af40-c4eb37f3e197" />
