# Quest Rotation Discord Community Bot

**Neu: [Cloudflare Bot 2.0 – Slash-Befehle und Release-Ankündigungen ohne laufenden PC](cloud/README.md).**

Kostenloses Setup-Tool für den bestehenden Quest-Rotation-Discord. Python 3.10+ (keine Zusatzpakete). Nutzt ausschließlich die offizielle Discord REST API für einen **Bot-Account**, niemals ein normales Discord-Benutzerkonto.

## 1. Bot anlegen (einmalig in Discord)

1. Öffne [Discord Developer Portal](https://discord.com/developers/applications).
2. Erstelle eine neue Application namens **Quest Rotation**. Unter General Information die Application ID kopieren. Optional das Quest-Rotation-Icon als App-/Bot-Bild hochladen.
3. Unter Installation: **Guild Install** (Server-Installation), Scope `bot`. Kein Message Content Intent oder anderer privilegierter Intent erforderlich. Unter Bot ggf. die öffentliche Installation deaktivieren, falls der Bot nur deinem Server dienen soll (falls Discord dies verlangt, zuerst den Standard-Installationslink deaktivieren).
4. Starte unter Windows `Start.cmd`, wähle **1** und füge die Application ID ein. Alternativ: `python quest_bot.py invite`. Der ausgegebene Link fordert exakt die Setup-Rechte an (Rollen, Kanäle, Server/AutoMod verwalten, Lesen/Schreiben, Voice- und Threadrechte für Channel-Overwrites); **kein Administratorrecht**. Öffne ihn in deinem normalen Browser, prüfe die Rechte und wähle deinen eigenen Quest-Rotation-Server.
5. Unter Bot im Developer Portal das **Bot Token** kopieren bzw. bei Bedarf zurücksetzen. Es ist ein Passwort. Nicht in Chat, Discord, Screenshots, GitHub oder die Kommandozeile einfügen. Nutze ausschließlich die verdeckte lokale Eingabe des Tools. Es speichert das Token nicht.
6. In Discord: Einstellungen → Erweitert → Entwicklermodus aktivieren. Rechtsklick auf das Quest-Rotation-Serversymbol → Server-ID kopieren. Nicht die Application ID mit der Server-ID verwechseln.
7. Community muss auf dem bestehenden Server aktiviert sein. Prüfe, dass der Bot eine eigene Rolle unterhalb deiner Adminrolle hat.

## 2. Server einrichten

Windows: `Start.cmd` doppelklicken (Python 3.10+ muss installiert sein, siehe [python.org](https://www.python.org/downloads/)).

- **2: Vorschau** – zeigt Zielserver und Plan, liest bestehende Rollen/Kanäle/Regeln, ändert nichts.
- **3: Server einrichten** – prüft Bot und Zielserver, zeigt denselben Plan; verlangt explizite Bestätigung durch Eingabe der Server-ID. Legt fehlende Ressourcen an, ohne alte zu löschen oder zu verändern.

Das Setup erzeugt **5 Kategorien, 19 Kanäle (17 Text, 2 Voice)**, **3 farbige Rollen**, zweisprachige Willkommens-, Regel-, Download- und Roadmap-Nachrichten sowie native AutoMod-Regeln (Spam und Massenmentions ab mehr als 5 eindeutigen Erwähnungen). Die geblockten Nachrichten werden in einen privaten Alert-Channel gemeldet. Keine automatischen Bans, keine Rollenvergabe an Mitglieder.

`QR Team` ist zunächst eine **Zugangsrolle** für private Team-Kanäle. Weise sie nur vertrauenswürdigen Personen zu. Vollwertige Moderationsrechte müssen anschließend bewusst und manuell an ausgewählte Menschen vergeben werden. Beta-Tester und Member sind reine Kennzeichnungsrollen.

**Bestehende Ressourcen:** Gleichnamige Kategorien/Kanäle mit abweichenden Berechtigungen werden übersprungen; bestehende AutoMod-Regeln derselben Art werden nicht verändert. Alte Kanäle außerhalb der neuen Kategorien bleiben vollständig erhalten (daher sind ähnliche Namen möglich). Prüfe `SKIP`-/`Kept`-Meldungen, insbesondere bereits vorhandene AutoMod-Regeln und die Sichtbarkeit der Team-Kanäle. Discord-Admins können private Kanäle weiterhin sehen. Initialnachrichten werden in passenden Kanälen nur einmal gesendet, sofern ihre Markierung unter den letzten 100 Nachrichten gefunden wird. Nicht mehrere Setup-Instanzen gleichzeitig starten.

## 3. Betrieb

Die von Discord verwalteten AutoMod-Regeln bleiben auch aktiv, wenn dein PC aus ist. Kein Serverhosting notwendig.

- **4: Neue Version ankündigen** – kündigt die neueste veröffentlichte Windows-Version aus dem offiziellen GitHub-Repository an, wenn sie noch nicht in den letzten 100 Nachrichten des vorgesehenen Ankündigungskanals steht.
- **5: Release-Watcher** – prüft alle 15 Minuten, solange das Fenster geöffnet und der PC online ist. Beim ersten Start kann die aktuellste bestehende Beta einmal angekündigt werden.
- Es findet keine automatische Überwachung privater Chats oder Auswertung von Nutzern statt. Die Release-Funktion liest nur die letzten 100 Nachrichten des eigenen Ankündigungskanals zur Duplikatprüfung und öffentliche GitHub-Releases.
- Discord zeigt den Bot ohne Gateway-Verbindung gegebenenfalls als offline an; REST-Aktionen und AutoMod funktionieren dennoch.

Nach erfolgreichem Setup kannst du dem Bot die Setup-Rechte (Rollen/Kanäle/Server verwalten, Voice, Threadrechte) in der Discord-Rolle wieder entziehen. Für den Watcher genügen Kanal sehen, Nachrichten schreiben und Nachrichtenverlauf lesen im Ankündigungskanal. Für erneutes Setup müssten die Setup-Rechte vorübergehend wieder erteilt werden. Die Regeln bleiben nach Entzug der Rechte erhalten.

Der optionale [Cloudflare-Worker](cloud/README.md) ermöglicht Release-Meldungen auch bei ausgeschaltetem PC, mit einem getrennten Discord-Webhook und ohne Bot-Token in der Cloud. Nach dessen Einrichtung den lokalen Watcher beenden, um doppelte Meldungen zu vermeiden.

## Befehle

```text
python quest_bot.py invite
python quest_bot.py plan
python quest_bot.py setup
python quest_bot.py announce
python quest_bot.py watch
python -m unittest -v test_bot
```

Statt des Startmenüs können die Befehle mit `--guild SERVER_ID` gestartet werden. Optional liest das Tool die Umgebungsvariable `DISCORD_BOT_TOKEN`; lokal ist die verdeckte Eingabe vorzuziehen.

## Sicherheit und Tests

Die API-Kanäle sind fest vorgegeben. Keine geheimen Daten speichern, keine fremden Server verändern, keine Adminrechte anfordern, keine bestehenden Rollen ändern, keine Nutzerdaten an GitHub übermitteln. Rate Limits werden beachtet. Für die automatisierten Tests wird eine simulierte Discord-API genutzt; ein Live-Test auf dem Zielserver erfolgt erst nach deiner Autorisierung.

Offizielle Dokumentation: [Discord Developer Quick Start](https://docs.discord.com/developers/quick-start/getting-started), [Berechtigungen](https://docs.discord.com/developers/topics/permissions), [AutoMod](https://docs.discord.com/developers/resources/auto-moderation).
