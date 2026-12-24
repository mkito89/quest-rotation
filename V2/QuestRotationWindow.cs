using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class QuestRotationWindow : Form
{
    readonly WebView2 web = new WebView2();
    readonly Uri start;
    readonly string profile;
    readonly Label startup = new Label();
    bool uiReady;
    const string RuntimeUrl = "https://developer.microsoft.com/en-us/microsoft-edge/webview2/";

    internal static bool CheckRuntime()
    {
        try {
            if (!String.IsNullOrWhiteSpace(CoreWebView2Environment.GetAvailableBrowserVersionString())) return true;
        } catch (WebView2RuntimeNotFoundException) { }
        catch (Exception e) {
            MessageBox.Show("QuestRotation konnte die WebView2 Runtime nicht prüfen. Entpacke die ZIP vollständig und prüfe die Runtime.\n\n"+e.Message,"QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return false;
        }
        if (MessageBox.Show("Zum Starten von QuestRotation wird die Microsoft Edge WebView2 Runtime benötigt. Sie ist kostenlos.\n\nMöchtest du die offizielle Microsoft-Downloadseite öffnen? Starte QuestRotation nach der Installation erneut.","QuestRotation",MessageBoxButtons.YesNo,MessageBoxIcon.Information,MessageBoxDefaultButton.Button2)==DialogResult.Yes) OpenExternal(RuntimeUrl);
        return false;
    }
    bool closeRequested, closeAccepted;
    bool IsClosing { get { return closeRequested || closeAccepted || IsDisposed || Disposing; } }

    internal QuestRotationWindow(string url, string data)
    {
        start = new Uri(url);
        profile = Path.Combine(data, "WebView2Profile");
        Text = "QuestRotation";
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("QuestRotation.ico"))
        using (Icon icon = new Icon(stream)) Icon = (Icon)icon.Clone();
        ShowIcon = true;
        ShowInTaskbar = true;
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(640, 480);
        Size = new Size(1280, 850);
        AutoScaleMode = AutoScaleMode.Dpi;
        BackColor = Color.FromArgb(14, 17, 20);
        web.DefaultBackgroundColor = BackColor;
        web.Dock = DockStyle.Fill;
        Controls.Add(web);
        startup.Text = "QuestRotation wird gestartet …";
        startup.TextAlign = ContentAlignment.MiddleCenter;
        startup.Font = new Font(Font.FontFamily, 15, FontStyle.Bold);
        startup.ForeColor = Color.FromArgb(180, 242, 118);
        startup.BackColor = BackColor;
        startup.Dock = DockStyle.Fill;
        Controls.Add(startup);
        startup.BringToFront();
        Shown += Initialize;
    }

    async void Initialize(object sender, EventArgs e)
    {
        try {
            var deadline = Task.Delay(20000);
            var create = CoreWebView2Environment.CreateAsync(null, profile);
            if (await Task.WhenAny(create, deadline) != create) throw new TimeoutException("Die WebView2-Initialisierung hat zu lange gedauert.");
            var environment = await create;
            if (IsClosing) return;
            var ensure = web.EnsureCoreWebView2Async(environment);
            if (await Task.WhenAny(ensure, deadline) != ensure) throw new TimeoutException("Das Windows-Fenster konnte nicht rechtzeitig initialisiert werden.");
            await ensure;
            if (IsClosing) return;
            var core = web.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.NavigationStarting += (s, args) => {
                if (IsLocal(args.Uri)) return;
                args.Cancel = true;
                if (args.IsUserInitiated) OpenExternal(args.Uri);
            };
            core.NewWindowRequested += (s, args) => {
                args.Handled = true;
                if (args.IsUserInitiated) OpenExternal(args.Uri);
            };
            var navigation = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            core.NavigationCompleted += (s, args) => { if (!uiReady) navigation.TrySetResult(args.IsSuccess); };
            core.Navigate(start.AbsoluteUri);
            if (await Task.WhenAny(navigation.Task, deadline) != navigation.Task || !await navigation.Task)
                throw new IOException("Die lokale Oberfläche konnte nicht geladen werden.");
            if (IsClosing) return;
            uiReady = true;
            startup.Visible = false;
            web.BringToFront();
        } catch (Exception startupError) {
            if (IsClosing) return;
            MessageBox.Show(this,
                "QuestRotation konnte nicht gestartet werden. Bitte prüfe, ob die ZIP vollständig entpackt ist und die Microsoft Edge WebView2 Runtime installiert bzw. aktuell ist. Starte die App anschließend erneut.\n\n"+startupError.Message,
                "QuestRotation", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        if (!closeAccepted && e.CloseReason == CloseReason.UserClosing) {
            e.Cancel = true;
            if (!closeRequested) {
                closeRequested = true;
                BeginInvoke((Action)(() => CloseGracefully()));
            }
        }
        base.OnFormClosing(e);
    }

    async void CloseGracefully()
    {
        bool saved = !uiReady;
        try {
            web.Enabled = false;
            var core = uiReady ? web.CoreWebView2 : null;
            if (core == null || !IsLocal(core.Source)) saved = true;
            else {
                // Synchronous JSON snapshot from our own page, not an unresolved Promise.
                var snapshot = core.ExecuteScriptAsync("window.questDesktop && window.questDesktop.prepareClose ? window.questDesktop.prepareClose() : null");
                if (await Task.WhenAny(snapshot, Task.Delay(2500)) == snapshot) {
                    string json = await snapshot;
                    var persist = Task.Run(() => QuestRotation.PersistFinalSnapshot(json));
                    if (await Task.WhenAny(persist, Task.Delay(2500)) == persist) saved = await persist;
                }
            }
        } catch { }
        if (IsDisposed || Disposing) return;
        if (!saved && MessageBox.Show(this,
            "Der letzte Spielstand konnte nicht sicher auf der Festplatte bestätigt werden. Schließen und die vorhandene lokale Sicherung verwenden?\n\nNein: Fenster offen lassen und erneut versuchen.",
            "QuestRotation", MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) != DialogResult.Yes) {
            try { var core = web.CoreWebView2; if (core != null && IsLocal(core.Source)) _ = core.ExecuteScriptAsync("window.questDesktop && window.questDesktop.resumeAfterClose && window.questDesktop.resumeAfterClose()"); } catch { }
            closeRequested = false;
            web.Enabled = true;
            return;
        }
        closeAccepted = true;
        QuestRotation.BeginNativeShutdown();
        try { Controls.Remove(web); web.Dispose(); } catch { }
        Close();
    }

    bool IsLocal(string url)
    {
        Uri uri;
        return Uri.TryCreate(url, UriKind.Absolute, out uri) &&
            uri.Scheme == start.Scheme && uri.Host == start.Host && uri.Port == start.Port && uri.UserInfo == "";
    }

    static void OpenExternal(string url)
    {
        Uri uri;
        if (!Uri.TryCreate(url, UriKind.Absolute, out uri) || uri.Scheme != "https" || uri.UserInfo != "") return;
        try { Process.Start(new ProcessStartInfo(uri.AbsoluteUri) { UseShellExecute = true }); }
        catch { }
    }

    internal void BringToFrontFromServer()
    {
        if (IsClosing || !IsHandleCreated) return;
        try {
            BeginInvoke((Action)(() => {
                if (IsClosing) return;
                if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                Activate();
            }));
        } catch (InvalidOperationException) { }
    }
}
