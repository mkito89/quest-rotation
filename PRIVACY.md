# QuestRotation – Datenschutzerklärung / Privacy policy

Stand / Last updated: 29.12.2026

## Deutsch

### 1. Verantwortlicher und Geltungsbereich

Verantwortlich für das unabhängige Projekt QuestRotation: **Marco Singer**, Kontakt für Datenschutzanfragen: [mkito89@gmail.com](mailto:mkito89@gmail.com).

Diese Erklärung umfasst die Windows-App QuestRotation (aktuelle portable Beta 2.4.0-beta.20 und Microsoft-Store-Ausgabe 2.4.21.0; frühere Versionen können abweichen), die Projektwebsites auf quest-rotation.pages.dev und mkito89.github.io/quest-rotation, das GitHub-Projekt und die von QuestRotation verwaltete Discord-Community. Externe Dienste haben zusätzlich eigene Datenschutzbestimmungen.

### 2. Die Windows-App: lokale Daten

QuestRotation benötigt kein eigenes Benutzerkonto. Der Spielstand umfasst Spielnamen und gegebenenfalls Steam-App-IDs, gewählte Challenges, Fortschritt, XP, Rotationen mit Gaming-Profil und Zeitpunkte, Bewertungen, Favoriten, Sprache und weitere Einstellungen. Diese Daten werden auf deinem Gerät gespeichert, nicht an einen QuestRotation-Server übertragen. Es gibt keine eigene Nutzungsanalyse, keine Werbeprofile, keinen Datenverkauf und keine Cloud-Synchronisierung der App.

Die portable Ausgabe speichert unter `%LOCALAPPDATA%\QuestRotation\Data`; die Store-Ausgabe nutzt ihren getrennten, paketbezogenen LocalState-Bereich unter `%LOCALAPPDATA%\Packages\QuestRotation.QuestRotation_6zez2d36c2fvm\LocalState\QuestRotation\Data`. Dort befinden sich unter anderem die Spielstandsdatei, eine Wiederherstellungskopie, lokale Cover-Dateien, der WebView2-Profilordner (einschließlich lokalen Webspeichers) und bei Nutzung der OBS-Funktion ein lokaler Zugriffsschlüssel. Frühere Profile können weiterhin auf dem Gerät vorhanden sein. Ein lokaler Steam-Import liest die installierten Spiele und Bibliotheksinformationen; Steam-Kennwörter und Account-Sitzungsdateien werden nicht ausgelesen. Beim Spielstart wird Steam über sein Startprotokoll angesprochen.

Ab der Testfassung 2.4.0-beta.12 können optional Plattformzuordnungen lokal gespeichert und weitere PC-Installationen auf ausdrücklichen Klick gesucht werden. Dazu liest die App vorhandene Installations-Manifeste (Epic Games), lokale Spiele-Einträge von GOG sowie passende Windows-Registrierungseinträge (Riot Games, Battle.net, EA und Ubisoft). Installationspfade werden nur zur lokalen Prüfung verwendet, nicht im Spielstand gespeichert oder an externe Dienste übermittelt. Nur ausgewählte Spielnamen und Plattformzuordnungen werden der lokalen Sammlung hinzugefügt. Es werden keine Launcher-Konten, Passwörter oder gekauften Online-Bibliotheken abgerufen. Xbox-PC- und Konsolenspiele können manuell hinzugefügt werden. Bei aktivierter Online-Recherche gelten weiterhin die unten beschriebenen Übermittlungen von Spielnamen und Suchbegriffen.

Zweck ist die Bereitstellung der von dir gewünschten Funktionen. Soweit personenbezogene Daten im Verantwortungsbereich des Projekts verarbeitet werden, ist Rechtsgrundlage Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der angeforderten Leistung) bzw. Art. 6 Abs. 1 lit. f DSGVO (lokale Funktionsfähigkeit, Datensicherheit und Wiederherstellung). Die Daten bleiben grundsätzlich bis zu deiner Löschung auf deinem Gerät.

### 3. Online-Funktionen und Empfänger

Online-Aktualisierung ist in dieser Version standardmäßig aktiviert; du kannst sie in den Einstellungen deaktivieren. Kernfunktionen und vorhandene Challenges bleiben offline nutzbar. Deaktivieren verhindert neue reguläre Online-Abrufe; bereits laufende Anfragen können noch abgeschlossen werden. Selbst geöffnete externe Links und Windows-/Store-/WebView2-Aktualisierungen sind davon nicht erfasst.

Bei Online-Abrufen erhalten die jeweiligen Dienste technisch bedingt insbesondere die öffentliche IP-Adresse, Zeitpunkt, HTTP-Anfrage und einen technischen Client- bzw. Browserhinweis. Je nach Funktion werden eingegebene Spielnamen (auch während der Suche), Suchbegriffe oder Steam-App-IDs übertragen. Gib keine personenbezogenen Daten als Spielnamen ein.

- Valve/Steam und Steam-CDN: Spielsuche, Spielprofile, Guides, Cover, öffentliche Spielerzahlen und Angebote; [Valve-Datenschutz](https://store.steampowered.com/privacy_agreement/).
- Reddit: öffentliche RSS-Suchergebnisse; [Reddit-Datenschutz](https://www.reddit.com/policies/privacy-policy).
- Google News: öffentliche RSS-Suchergebnisse; [Google-Datenschutz](https://policies.google.com/privacy).
- Wikimedia/Wikipedia: öffentliche Spielinformationen; [Wikimedia-Datenschutz](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy).
- GitHub: Challenge-Katalog und bei der portablen App Veröffentlichungshinweise; [GitHub-Datenschutz](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- IGDB (Twitch/Amazon) und Cloudflare: Die optionale plattformübergreifende Spielsuche sendet den eingegebenen Suchbegriff über eine QuestRotation-Schnittstelle bei Cloudflare an IGDB. Bei aktivierten Online-Funktionen können fehlende Cover beim Hinzufügen oder Importieren sowie beim Öffnen der Spielesammlung anhand des Spielnamens gesucht werden. Suchergebnisse (Spieltitel, Plattformen, Erscheinungsjahr und Cover-Kennungen) können bis zu 24 Stunden im Cloudflare-Cache gespeichert werden. Cover werden bei Bedarf vom IGDB-Bilddienst geladen und lokal zwischengespeichert. Technische Verbindungsdaten werden dabei von den jeweiligen Diensten verarbeitet. Es wird kein Twitch-Konto des Spielers benötigt und kein Spielstand übermittelt. [Twitch-Datenschutz](https://www.twitch.tv/p/en/legal/privacy-notice/); [Cloudflare-Datenschutz](https://www.cloudflare.com/privacypolicy/).

Die Abfragen enthalten keine QuestRotation-Kontodaten (es gibt kein solches Konto), keine XP, keine vollständige History und keine Spielstanddatei. Rechtsgrundlage der durch das Projekt veranlassten Abfragen ist Art. 6 Abs. 1 lit. b bzw. lit. f DSGVO (gewünschte Online-Funktion, Aktualität und Verfügbarkeit). Du kannst die Funktion jederzeit abschalten. Die Anbieter verarbeiten die Anfragen nach ihren eigenen Datenschutzbestimmungen; deren Protokollierung und Speicherdauer werden nicht durch die App bestimmt.

### 4. WebView2, Microsoft Store und Windows

Die Oberfläche nutzt Microsoft Edge WebView2. Der lokale Webserver ist an die Loopback-Adresse 127.0.0.1 gebunden und verwendet eine zufällige Sitzungskennung. Windows und die Microsoft-Runtime können unabhängig von QuestRotation Daten zur Sicherheit, Diagnose und Aktualisierung verarbeiten. Bei Bezug über den Microsoft Store verarbeitet Microsoft gegebenenfalls Konto-, Geräte-, Installations-, Update- und Store-Nutzungsdaten. Optionale WebView2-Diagnosedaten können über Windows → Datenschutz und Sicherheit → Diagnose und Feedback gesteuert werden. QuestRotation fragt keine Microsoft-Anmeldedaten ab. Microsoft kann Herausgebern Store-Berichte zur Verfügung stellen; solche Berichte sind von der App-eigenen Telemetrie zu unterscheiden. Siehe [Microsoft-Datenschutz](https://privacy.microsoft.com/privacystatement) und [WebView2-Datenschutz](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy).

### 5. OBS, Twitch und Teilen

Die OBS-Browserquelle ist optional und standardmäßig deaktiviert. Wenn aktiviert, stellt sie Spielnamen, Challenge-Titel, Fortschritt und XP auf deinem eigenen PC über eine lokale URL mit Zugriffsschlüssel bereit. Teile die URL nicht öffentlich. Deaktiviere die Quelle im Streamer-Modus, um die Bereitstellung zu beenden. QuestRotation meldet dich nicht bei Twitch oder Discord an und liest keine Chats oder Zuschauerprofile. Abstimmungsergebnisse werden manuell übernommen. PNG-Ergebnisgrafiken, JSON-Backups und CSV-History-Dateien werden auf deinem Gerät erzeugt. Wenn du sie selbst teilst oder die OBS-Quelle in einen öffentlichen Stream einbindest, können die angezeigten Daten für andere sichtbar werden. Für externe Plattformen gelten deren Regeln, insbesondere [Twitch](https://www.twitch.tv/p/en/legal/privacy-notice/) und [Discord](https://discord.com/privacy).

### 6. Projektwebsite

Die statische Website ist über Cloudflare Pages und GitHub Pages erreichbar. Die jeweiligen Hosting-Anbieter verarbeiten beim Aufruf technische Daten (z. B. IP-Adresse, URL, Zeitpunkt, Browser-/Verbindungsinformationen und Sicherheitsereignisse), um Inhalte auszuliefern und Missbrauch zu verhindern. GitHub protokolliert nach eigener Dokumentation IP-Adressen von Pages-Besuchern für Sicherheitszwecke. Beim Laden der Startseite fragt der Browser öffentliche Release-Informationen bei GitHub ab. Videos und Projektbilder werden auf der Website selbst bereitgestellt. Die interaktive Spielvorschau lädt außerdem feste Spielcover über das Steam-CDN. Dabei erhält der Anbieter technisch bedingt insbesondere die IP-Adresse, den Zeitpunkt und technische Browserinformationen. Der Verweis auf die QuestRotation-Seite wird bei diesen Bildanfragen nicht mitgesendet. Weitere Informationen: [Valve-Datenschutz](https://store.steampowered.com/privacy_agreement/). Die Website speichert die gewählte Sprache im lokalen Webspeicher (`qr-site-lang`); die Einstellung bleibt bis zur Änderung oder Löschung der Browserdaten erhalten. Im Projektcode sind keine eigenen Analyse- oder Werbetracker und keine eigenen Tracking-Cookies vorgesehen. Anbieter können technisch erforderliche Sicherheitsmechanismen einsetzen.

Zwecke und Rechtsgrundlagen: Bereitstellung der Website (Art. 6 Abs. 1 lit. f DSGVO: öffentlich zugängliche Projektinformation und sichere Auslieferung), Abruf von Release-Informationen (Aktualität), Speicherung der gewählten Sprache (gewünschte Einstellung, § 25 Abs. 2 Nr. 2 TDDDG soweit anwendbar). Hosting-Protokolle unterliegen den Aufbewahrungsregeln der jeweiligen Anbieter; QuestRotation führt kein eigenes Besucherprofil. Details: [Cloudflare-Datenschutz](https://www.cloudflare.com/privacypolicy/) und [GitHub-Datenschutz](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Die Google Search Console wird zur Sichtbarkeit in Suchergebnissen verwendet; sie ist von Website-Tracking zu unterscheiden. Google verarbeitet Suchanfragen nach seinen eigenen Datenschutzregeln.

### 7. GitHub, Discord und Kontakt

Wenn du GitHub-Issues erstellst, Discord beitrittst, Nachrichten schreibst, Sprachkanäle nutzt oder uns kontaktierst, verarbeiten die jeweiligen Anbieter deine Accountdaten, Inhalte, technische Daten und gegebenenfalls Metadaten. Öffentliche Beiträge können von anderen gelesen und weiterverbreitet werden. Das Projektteam verarbeitet freiwillig übermittelte Inhalte zur Beantwortung von Anfragen, Fehlerbehebung, Community-Betreuung und Moderation. Discord-AutoMod und private Moderationskanäle können gemeldete Inhalte, Nutzerkennungen und Moderationsmaßnahmen enthalten. Der Community-Bot verarbeitet Interaktionsdaten zur Ausführung angeforderter Befehle; sein Release-Watcher speichert den letzten bekannten Release-Stand, um Doppelankündigungen zu vermeiden. Die technische Cloudflare-Worker-Infrastruktur kann Betriebs- und Fehlerprotokolle erzeugen.

Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (angeforderte Hilfe bzw. Leistung) oder lit. f DSGVO (Sicherheit, Fehlerbehebung, Community-Betrieb und Durchsetzung der Regeln). Kontakt- und Moderationsinformationen werden nur so lange aufbewahrt, wie sie zur Bearbeitung, Moderation, Missbrauchsabwehr oder rechtlichen Nachweispflicht benötigt werden; öffentliche GitHub-/Discord-Beiträge bleiben entsprechend deinen Löschmöglichkeiten und den Plattformregeln verfügbar. Bitte übermittle keine Kennwörter, Tokens, privaten Adressen oder persönlichen Daten anderer Personen in öffentlichen Kanälen. Für vertrauliche Anfragen nutze die Datenschutz-Kontaktadresse. Weitere Informationen: [Discord-Datenschutz](https://discord.com/privacy), [GitHub-Datenschutz](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) und [Cloudflare-Datenschutz](https://www.cloudflare.com/privacypolicy/).

### 8. Empfänger, Übermittlungen und Schutz

Empfänger sind je nach Nutzung die oben genannten Infrastruktur- und Informationsanbieter sowie zuständige Projektmoderatoren bei Community- und Supportanfragen. Anbieter können Daten auch außerhalb des EWR, insbesondere in den USA, verarbeiten. Soweit das Projekt selbst für solche Übermittlungen verantwortlich ist, müssen die Voraussetzungen des Kapitels V DSGVO erfüllt sein; mögliche Grundlagen sind ein einschlägiger Angemessenheitsbeschluss (bei zertifizierten US-Empfängern das EU-US Data Privacy Framework) oder geeignete Garantien wie Standardvertragsklauseln. Cloudflare beschreibt die Standardvertragsklauseln und weiteren Garantien in seinem [Auftragsverarbeitungszusatz](https://www.cloudflare.com/cloudflare-customer-dpa/) und den [Standardvertragsklauseln](https://www.cloudflare.com/cloudflare-customer-scc/). GitHub und Discord beschreiben ihre jeweiligen internationalen Übermittlungsgrundlagen in den oben verlinkten Datenschutzrichtlinien. Informationen und Kopien der einschlägigen Garantien kannst du über die Datenschutz-Kontaktadresse anfragen. Details zu Verarbeitung und Aufbewahrung durch externe Dienste findest du in den verlinkten Richtlinien.

Online-Abfragen erfolgen über HTTPS, die lokale Schnittstelle ist auf den Computer beschränkt und die App verwendet lokal gespeicherte Backups. Lokale Spielstände sind nicht durch die App zusätzlich verschlüsselt; schütze dein Windows-Benutzerkonto und deine Exportdateien. Es findet keine automatisierte Entscheidung mit rechtlicher oder ähnlich erheblicher Wirkung im Sinne von Art. 22 DSGVO statt.

### 9. Deine Möglichkeiten und Rechte

Du kannst Online-Funktionen und OBS in den Einstellungen deaktivieren. Exportiere bei Bedarf deine Daten als JSON oder CSV. Um alle QuestRotation-Daten zu löschen, sichere zuerst gewünschte Exporte, beende die App vollständig und lösche den oben genannten Datenordner einschließlich Backups und WebView2-Profil. Bei der Store-Ausgabe kann auch Windows' App-Zurücksetzen bzw. Deinstallation die paketlokalen Daten entfernen; prüfe verbleibende Dateien und ältere portable Profile. Separat gespeicherte Exporte musst du selbst löschen. Browser-Sprachspeicher lässt sich in den Website-Daten des Browsers entfernen.

Soweit die DSGVO anwendbar ist, kannst du Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18), Datenübertragbarkeit (Art. 20), Widerspruch gegen Verarbeitung auf Grundlage berechtigter Interessen (Art. 21) und gegebenenfalls Widerruf erteilter Einwilligungen (Art. 7 Abs. 3) verlangen. Wende dich an die oben genannte Kontaktadresse. Für Daten, die ausschließlich bei dir gespeichert sind, kann das Projekt keine Kopie aus einem zentralen Spielstandsystem bereitstellen. Zusätzlich besteht ein Beschwerderecht bei einer Datenschutzaufsichtsbehörde (Art. 77), z. B. [LfDI Baden-Württemberg](https://www.baden-wuerttemberg.datenschutz.de/) oder der Aufsicht an deinem Wohn- oder Arbeitsort.

Ein eigenes QuestRotation-Konto oder die Übermittlung von Spielstandsdateien ist nicht Voraussetzung der App-Nutzung. Ohne Online-Anfragen stehen entsprechende Online-Informationen nicht zur Verfügung.

### 10. Aktualisierung

Wir aktualisieren diese Erklärung bei Änderungen der Funktionen, Dienste oder Datenverarbeitung. Die jeweils veröffentlichte Fassung gilt für die darin bezeichneten Versionen. Ältere App-Versionen können technisch abweichen.

## English

### 1. Controller and scope

The controller for the independent QuestRotation project is **Marco Singer**. Privacy contact: [mkito89@gmail.com](mailto:mkito89@gmail.com).

This notice covers QuestRotation for Windows (current portable beta 2.4.0-beta.20 and Microsoft Store edition 2.4.21.0; earlier versions may differ), its project websites at quest-rotation.pages.dev and mkito89.github.io/quest-rotation, its GitHub project and the QuestRotation-managed Discord community. External services also have their own privacy policies.

### 2. Windows app and local data

No QuestRotation account is required. Your local profile includes game names and optional Steam app IDs, challenges, progress, XP, rotations with gaming profile and timestamps, ratings, favourites, language and other settings. This profile stays on your device and is not sent to a QuestRotation server. The app has no first-party usage analytics, ad profiling, sale of user data or cloud synchronisation.

The portable edition stores data under `%LOCALAPPDATA%\QuestRotation\Data`. The Store edition uses its separate package-specific LocalState directory under `%LOCALAPPDATA%\Packages\QuestRotation.QuestRotation_6zez2d36c2fvm\LocalState\QuestRotation\Data`. These directories include the save file, recovery copy, cover cache, WebView2 profile (including local web storage) and an OBS access key if that feature is used. Older profiles may remain on your device. Optional Steam import reads installed titles and local library information, not Steam passwords or account session files. Launching a game invokes Steam's launch protocol.

Starting with test build 2.4.0-beta.12, optional platform assignments may be saved locally and additional PC installations can be detected on explicit request. The app reads existing Epic Games installation manifests, local GOG game records and matching Windows registry entries (Riot Games, Battle.net, EA and Ubisoft). Installation paths are used only for local checks; they are not saved to the game profile or sent to external services. Only selected game names and platform assignments are added to the local collection. No launcher accounts, passwords or purchased online libraries are queried. Xbox PC and console games can be added manually. When online research is enabled, the game-name and search-term transfers described below continue to apply.

The purpose is to provide requested functionality. To the extent personal data is processed under the project's responsibility, the legal basis is GDPR Art. 6(1)(b) (providing the requested service) or (f) (functionality, data security and recovery). Local data remains on your computer until you delete it.

### 3. Online features and recipients

Online updating is enabled by default in this version and can be turned off in Settings. Core features and existing challenges work offline. Turning it off prevents new routine online requests; requests already in progress may finish. Manually opened external links and Windows, Store or WebView2 updates are separate.

Online providers necessarily receive technical information such as your public IP address, request time, HTTP request and technical client/browser identifier. Depending on the feature, game names (including typed search terms), search queries or Steam app IDs are sent. Do not enter personal information as a game name.

- Valve/Steam and Steam CDN: search, profiles, guides, covers, public player counts and offers; [Valve privacy](https://store.steampowered.com/privacy_agreement/).
- Reddit: public RSS search; [Reddit privacy](https://www.reddit.com/policies/privacy-policy).
- Google News: public RSS search; [Google privacy](https://policies.google.com/privacy).
- Wikimedia/Wikipedia: public game information; [Wikimedia privacy](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy).
- GitHub: challenge catalogue and release notices for the portable edition; [GitHub privacy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
- IGDB (Twitch/Amazon) and Cloudflare: Optional cross-platform game search sends the entered search term through a QuestRotation endpoint hosted by Cloudflare to IGDB. When online features are enabled, missing covers may be looked up by game name when adding or importing games or opening the library. Search results (game titles, platforms, release year and cover identifiers) may be cached by Cloudflare for up to 24 hours. Covers are retrieved on demand from the IGDB image service and cached locally. The services process technical connection data. No player Twitch account is required and no save data is transmitted. [Twitch privacy](https://www.twitch.tv/p/en/legal/privacy-notice/); [Cloudflare privacy](https://www.cloudflare.com/privacypolicy/).

These requests do not include a QuestRotation account (there is none), XP, the full history or your save file. The basis for requests initiated by the project is GDPR Art. 6(1)(b) or (f) (requested online functionality, availability and current information). You can turn the features off at any time. Providers handle requests under their own privacy policies and determine their own logs and retention periods.

### 4. WebView2, Microsoft Store and Windows

The app uses Microsoft Edge WebView2. Its local HTTP server binds to loopback address 127.0.0.1 and uses a random session identifier. Windows and Microsoft's runtime may independently process security, diagnostic and update data. For Store distribution, Microsoft may process account, device, installation, update and Store usage information. Optional WebView2 diagnostic data can be controlled through Windows Settings → Privacy & security → Diagnostics & feedback. QuestRotation does not request Microsoft credentials. Microsoft may provide Store reports to publishers; these are distinct from in-app telemetry. See [Microsoft privacy](https://privacy.microsoft.com/privacystatement) and [WebView2 privacy](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/data-privacy).

### 5. OBS, Twitch and sharing

The optional OBS browser source is disabled by default. When enabled it makes game names, challenge titles, progress and XP available via a local URL with an access key on your PC. Do not publish this URL; disable the source in Streamer Mode to stop it. QuestRotation does not log you into Twitch or Discord or read chats or viewer profiles. Poll results are entered manually. PNG result images, JSON backups and CSV history files are produced locally. If you share them or include the OBS source in a public stream, others may see the displayed data. External platforms have their own policies, including [Twitch](https://www.twitch.tv/p/en/legal/privacy-notice/) and [Discord](https://discord.com/privacy).

### 6. Project website

The static website is accessible through Cloudflare Pages and GitHub Pages. Hosting providers process technical information (e.g. IP address, URL, timestamp, browser and connection details and security events) to provide content and prevent abuse. GitHub documents IP logging for security purposes on Pages. The home page requests public release information from the GitHub API. Project videos and images are served by the site itself. The interactive game preview also loads fixed game cover images through the Steam CDN. The provider necessarily receives technical data such as the IP address, request time and browser information. The QuestRotation page referrer is not sent with these image requests. See [Valve privacy](https://store.steampowered.com/privacy_agreement/). Language preference is stored in browser local storage (`qr-site-lang`) until changed or cleared. The project code contains no first-party analytics or advertising trackers and sets no tracking cookies of its own. Providers may use necessary security mechanisms.

Legal basis and purposes: site delivery, security and current release information (GDPR Art. 6(1)(f), legitimate interests in accessible project information and safe delivery); language preference (requested setting, section 25(2)(2) TDDDG where applicable). Provider-specific hosting log retention is determined by the respective provider; QuestRotation maintains no visitor profile. See [Cloudflare privacy](https://www.cloudflare.com/privacypolicy/) and [GitHub privacy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Google Search Console is used for search visibility, distinct from site tracking. Google handles search queries under its own policy.

### 7. GitHub, Discord and contact

If you create GitHub issues, join Discord, write messages, use voice channels or contact us, the respective platform processes account details, content, technical data and possibly metadata. Public contributions can be read and redistributed. The project team processes voluntarily supplied information to reply to requests, address bugs, support the community and moderate. Discord AutoMod and private moderation channels may contain reported content, user identifiers and moderation actions. The community bot processes interaction data to respond to requested commands; the release watcher stores the last known release to prevent duplicate announcements. Cloudflare Worker infrastructure may generate operational and error logs.

The legal basis is GDPR Art. 6(1)(b) (requested support or service) or (f) (security, troubleshooting, community operations and rule enforcement). Contact and moderation records are kept only as long as needed for handling, moderation, abuse prevention or legal evidence obligations; public GitHub/Discord content remains subject to your deletion options and platform rules. Do not post passwords, tokens, private addresses or other people's personal data publicly. Use the privacy contact address for confidential requests. See [Discord privacy](https://discord.com/privacy), [GitHub privacy](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) and [Cloudflare privacy](https://www.cloudflare.com/privacypolicy/).

### 8. Recipients, transfers and security

Depending on usage, recipients include the infrastructure and information providers above and relevant project moderators for community or support requests. Providers may process data outside the EEA, including in the United States. Where the project is responsible for a transfer, GDPR Chapter V requirements must be met. Possible bases include an applicable adequacy decision (the EU-US Data Privacy Framework for certified US recipients) or suitable safeguards such as standard contractual clauses. Cloudflare describes standard contractual clauses and other safeguards in its [Data Processing Addendum](https://www.cloudflare.com/cloudflare-customer-dpa/) and [standard contractual clauses](https://www.cloudflare.com/cloudflare-customer-scc/). GitHub and Discord describe their respective international transfer mechanisms in the privacy policies linked above. You can request information and copies of relevant safeguards via the privacy contact address. The linked policies explain external processing and retention.

Online requests use HTTPS; the local interface is limited to the computer and the app uses local recovery copies. The app does not additionally encrypt saves; protect your Windows account and exported files. There is no automated decision-making with legal or similarly significant effects under GDPR Art. 22.

### 9. Your controls and rights

You can disable online features and OBS in Settings. Export data as JSON or CSV if desired. To remove all local QuestRotation data, save wanted exports, fully close the app and delete the relevant data directory above, including recovery copies and the WebView2 profile. Resetting or uninstalling the Store edition may remove its package-local data; check remaining files and older portable profiles. Delete exported copies separately. Browser language storage can be cleared in site data settings.

Where the GDPR applies, you may request access (Art. 15), rectification (16), erasure (17), restriction (18), portability (20), object to processing based on legitimate interests (21), and withdraw any given consent (7(3)). Contact the address above. For data held only on your computer, the project cannot retrieve a copy from a central save system. You can also lodge a complaint with a supervisory authority (Art. 77), such as the [Baden-Württemberg data protection authority](https://www.baden-wuerttemberg.datenschutz.de/) or your local supervisory authority.

An account or submission of your save file is not required for use. Without online requests, the corresponding online information is unavailable.

### 10. Changes

We update this notice when features, providers or processing change. The published version applies to the app versions identified in it. Older versions may behave differently.
