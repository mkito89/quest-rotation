# Quest Rotation – öffentliche Windows-Beta

**Version 1.4.0-beta.2 · kostenloser Test · noch keine offiziell auf Steam veröffentlichte App**

Weniger Auswahlstress, mehr Abwechslung: Quest Rotation erstellt kleine tägliche Challenges für deine eigenen Spiele. Du entscheidest, wie viele Spiele in deine Rotation kommen. Erfolgreich abgeschlossene Rotationen bringen virtuelle Punkte (kein Geld, keine Auszahlung). Die letzten zehn Rotationen werden in einer History dargestellt.

[Offizielle Website](https://mkito89.github.io/quest-rotation/) · [Discord-Community beitreten](https://discord.gg/V7kdTdmUNq)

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

## Feedback

Tausch dich mit anderen Testern auf [Discord](https://discord.gg/V7kdTdmUNq) aus oder teile deine Ideen. Fehlerberichte und Vorschläge bitte unter [Issues](https://github.com/mkito89/quest-rotation/issues) einreichen. Beschreibe Windows-Version, verwendete Beta-Version und Reproduktionsschritte, aber keine privaten Daten.

## Quellcode und Nutzungsrechte

Der Quellcode ist öffentlich einsehbar. Die veröffentlichte Beta ist kostenlos zur persönlichen Nutzung und zum Testen bereitgestellt. Es wird keine zusätzliche Open-Source-Lizenz erteilt.

Quest Rotation ist ein unabhängiges Projekt und nicht mit Valve, Steam oder den dargestellten Spieleherstellern verbunden.
<img width="2949" height="1358" alt="image" src="https://github.com/user-attachments/assets/bf793484-8579-458f-af40-c4eb37f3e197" />
