# Quest Rotation Bot 2.0 — serverless Cloudflare Worker

Die Cloud-Version ist bewusst auf deinen bestehenden Quest-Rotation-Discord beschränkt. Sie arbeitet ereignisbasiert über Discord HTTP Interactions und benötigt **keinen Bot-Token im Cloudflare-Account**. Die App kann als offline angezeigt werden, obwohl die Slash-Befehle erreichbar sind. Discord AutoMod bleibt unverändert aktiv.

## 1. Kostenlosen Worker bereitstellen

1. Melde dich auf [Cloudflare Dashboard](https://dash.cloudflare.com/) an (ggf. kostenloses Konto erstellen und E-Mail bestätigen).
2. **Workers & Pages → Create application** → Hello World / neuen Worker erstellen. Name z. B. `quest-rotation-discord`. Bleibe beim Free-Tarif; keine kostenpflichtige Option aktivieren.
3. Deploy des Workers; im Worker **Edit code** öffnen. Den gesamten Beispielcode durch den Inhalt von [worker.mjs](worker.mjs) ersetzen und erneut deployen. Keine NPM-Pakete erforderlich.
4. Öffne den bereitgestellten HTTPS-Link auf `workers.dev`. Die Startseite sollte ein JSON mit `"status":"ok"` zeigen. Das ist der Health-Check, noch kein echter Discord-Test.
5. Kopiere die URL. Hänge `/interactions` an.
6. Im [Discord Developer Portal](https://discord.com/developers/applications/1585348796064211096/information) unter General Information die **Interactions Endpoint URL** auf diese URL setzen und speichern. Discord sendet einen signierten PING. Wenn die Prüfung fehlschlägt, URL und Worker-Code prüfen.
7. Lade den aktuellen GitHub-Quellcode herunter. Im Ordner `discord-bot` doppelklicke **Register-Commands.cmd**. Gib lokal den neu generierten Bot-Token ein und bestätige mit deiner Server-ID `1585332415637885041`. Das Skript registriert nur die sieben eigenen Slash-Befehle, keine fremden. Token niemals in Chat oder Cloudflare einfügen.
8. Teste `/help`, `/challenge` und `/steam` in einem Kanal des Quest-Rotation-Servers. Wenn die alten Discord-Berechtigungen Slash-Befehle nicht zulassen, prüfe unter Servereinstellungen → Integrationen die App-Berechtigungen.

Optional: Unter **Settings → Variables and Secrets** kannst du zwei *Textvariablen* hinzufügen: `BUG_CHANNEL_ID` und `FEEDBACK_CHANNEL_ID`. Kopiere dazu die IDs von #bug-reports und #suggestions via Entwicklermodus. Ohne diese Angaben verlinken /bug und /feedback direkt auf das GitHub-Issue-Formular. Es werden keine Meldungen im Namen eines Nutzers abgeschickt.

## Slash-Befehle

- /download: offizielle Downloadseite + Website.
- /challenge: zufälliges freiwilliges Ziel aus einer eigenen, genreorientierten Sammlung; optional Spielname und Genre (kein Live-Trend-Feed).
- /steam: aktuelle Top 5 nach gleichzeitigen Spielern, von Valve. Bei nicht erreichbarer API werden die offiziellen Chart-Links ohne erfundene Spielerzahlen ausgegeben.
- /roadmap: grobe Planung und Website.
- /bug: Meldeanleitung + Kanal/GitHub-Link.
- /feedback: Vorschlagsanleitung + Kanal/GitHub-Link.
- /help: Übersicht.

Die Antworten sind standardmäßig nur für den ausführenden Nutzer sichtbar. Deutsch oder Englisch anhand der Discord-Sprache. Kein Speichern von Chats, keine Analyse von Nutzern, keine automatische Nutzerbestrafung.

## 2. Release-Ankündigungen ohne eigenen PC (optional)

1. In Discord den Channel **#announcements → Kanal bearbeiten → Integrationen → Webhooks → Neuer Webhook** erstellen. Name z. B. Quest Rotation Releases. Prüfe, dass der Webhook ausschließlich auf #announcements zeigt.
2. Kopiere dessen Webhook-URL und füge sie im Cloudflare-Worker unter **Settings → Variables and Secrets** als **Secret** namens `RELEASE_WEBHOOK` hinzu. Niemals in GitHub, Chat oder Logs posten. Er erlaubt Nachrichten in diesem einen Kanal, nicht die Verwaltung des ganzen Servers.
3. In Cloudflare im Bereich **Storage & databases → KV** einen Namespace namens `quest-rotation-releases` erstellen. Im Worker unter **Bindings** eine KV-Namespace-Bindung `RELEASE_STATE` auf diesen Namespace setzen.
4. Unter **Settings → Triggers / Cron Triggers** einen zeitgesteuerten Trigger `*/30 * * * *` (alle 30 Minuten) hinzufügen und deployen.
5. Der erste Lauf merkt sich die aktuellste veröffentlichte Windows-Beta, ohne sie erneut anzukündigen. Jede spätere neuere veröffentlichte Version mit einer Windows-ZIP wird angekündigt. Kein paralleler lokaler Watcher nötig; beende Option 5, um Doppelmeldungen zu vermeiden. KV ist eventual-consistent; bei einem Erfolg des Discord-Posts und anschließendem Speicherausfall kann im Ausnahmefall eine Wiederholung entstehen.
6. Native AutoMod-Regeln bleiben unabhängig vom Hosting aktiv. Die Setup-Rechte des Bots können nach erfolgreichem Server-Setup entfernt werden. Cloudflare nutzt lediglich Discords signierte Interactions und ggf. den auf den Ankündigungskanal beschränkten Webhook.

## 3. Community-News ohne neue Programmversion

Der gleiche 30-Minuten-Cron-Trigger kann auch redaktionelle Ankündigungen aus [announcements.json](announcements.json) senden, unabhängig von GitHub-Releases. Es werden ausschließlich gezielt eingetragene Nachrichten veröffentlicht; keine automatischen Posts aus beliebigen Commits oder Chats.

- Einmalig den aktualisierten [worker.mjs](worker.mjs) im **bestehenden Worker** deployen. Bestehende Bindungen `RELEASE_WEBHOOK`, `RELEASE_STATE` sowie Cron-Trigger bleiben unverändert. Kein neuer Bot-Token und keine neuen Berechtigungen nötig.
- Der erste Lauf sendet die explizit vorgemerkte Meilenstein-Nachricht für Beta 11; neue Feed-Einträge werden nach erfolgreichem Discord-Post unter eigener ID im KV gespeichert. Pro Lauf maximal zwei Community-News, ohne Mentions.
- Nach dem einmaligen Code-Deployment genügt es, einen neuen Eintrag mit eindeutiger ID und Text in `announcements.json` zu committen. Bestehende IDs nicht ändern, um erneute Posts zu vermeiden. Fehlgeschlagene Posts werden beim nächsten Lauf wieder versucht. Bei zeitgleicher Ausführung oder einem KV-Ausfall nach erfolgreichem Discord-Post kann es in Ausnahmefällen zu Wiederholungen kommen.
- Der Health-Check zeigt mit `"communityAnnouncements":true`, ob die aktualisierte Worker-Logik deployed ist. Das bestätigt noch keinen tatsächlichen Discord-Post.

## Grenzen / Kosten

Workers Free: 100.000 Anfragen pro Tag, begrenzte CPU-Zeit (10 ms pro Aufruf), bis zu 5 Cron Trigger pro Konto. KV Free: 100.000 Lesezugriffe und 1.000 Schreibzugriffe pro Tag. Das hier geplante geringe Volumen liegt normalerweise deutlich darunter. Bei Überschreitung des Free-Tarifs können Aufrufe fehlschlagen. Bleibe im Free-Tarif und aktiviere keinen kostenpflichtigen Plan. Es gibt keine Garantie für ununterbrochene Erreichbarkeit; ein ständig laufender Prozess ist nicht erforderlich.

Quellen: [Discord Interactions](https://docs.discord.com/developers/interactions/overview), [Cloudflare Dashboard](https://developers.cloudflare.com/workers/get-started/dashboard/), [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/), [KV Limits](https://developers.cloudflare.com/kv/platform/limits/).

## Tests

`node --test worker.test.mjs` (Node.js 22+). Tests prüfen gültige/ungültige echte Ed25519-Testsignaturen, Antwortformat, Serverbindung, sichere Links, simulierte Steam- und Discord-Antworten sowie Release- und News-Duplikatvermeidung, Wiederholung nach Fehlern und getrennte Zustandsverwaltung. Kein Zugriff auf produktive Accounts, keine Live-Deployment-Verifikation ohne deinen Cloudflare-Account.
