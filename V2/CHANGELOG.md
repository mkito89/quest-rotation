# Quest Rotation 2.0.0-beta.2 – Windows Icon Update

## Deutsch
- Original Quest-Rotation-Logo als Programm-Icon, Taskleisten- und Fenster-Icon sowie in der Navigation.
- Eigenes Windows-Fenster auf Basis von Microsoft Edge WebView2 statt des bisherigen Browser-App-Modus.
- Zweiter Programmstart aktiviert das vorhandene Fenster.
- Bestehende V2-Daten und alle 265 Challenges in 41 Spielprofilen bleiben erhalten. V1 bleibt separat verfügbar.

**Update:** vorsichtshalber ein JSON-Backup in den Einstellungen speichern, Beta 1 schließen und die neue ZIP vollständig in einen neuen Ordner entpacken. QuestRotation2.exe starten. Der bisherige V2-Ordner unter LocalAppData bleibt unverändert. Wenn Beta 1 den lokalen Port noch belegt, bis zu drei Minuten warten. Die neue ZIP enthält zusätzliche benötigte DLLs.

**Hinweis:** Das Programm ist noch unsigniert. Das native Fenster benötigt die Microsoft Edge WebView2 Runtime (https://developer.microsoft.com/microsoft-edge/webview2/). Falls diese nicht verfügbar ist, kann der bisherige Browser-Modus verwendet werden; dabei ist das eigene Taskleisten-Icon nicht garantiert. Ein nativer Installer und automatischer Updater sind noch nicht enthalten.

## English
Original Quest Rotation branding for the executable, taskbar/window and sidebar. The new independent Windows window uses WebView2. Previous V2 saves and existing challenges remain compatible. Close the older beta, export a backup, extract all ZIP contents and launch QuestRotation2.exe. The executable remains unsigned. Browser fallback is available if WebView2 initialization fails.
