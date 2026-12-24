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
    public bool BrowserFallbackRequested { get; private set; }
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
        Shown += Initialize;
    }

    async void Initialize(object sender, EventArgs e)
    {
        try {
            var environment = await CoreWebView2Environment.CreateAsync(null, profile);
            if (IsClosing) return;
            await web.EnsureCoreWebView2Async(environment);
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
            core.Navigate(start.AbsoluteUri);
        } catch {
            if (IsClosing) return;
            BrowserFallbackRequested = MessageBox.Show(this,
                "Das integrierte Windows-Fenster konnte nicht gestartet werden. Soll QuestRotation vorübergehend im Browser geöffnet werden?\n\nFür das eigene Taskleisten-Symbol wird die Microsoft Edge WebView2 Runtime benötigt.",
                "QuestRotation", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes;
            Close();
        }
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        if (!closeAccepted && !BrowserFallbackRequested && e.CloseReason == CloseReason.UserClosing) {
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
        bool saved = false;
        try {
            web.Enabled = false;
            var core = web.CoreWebView2;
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
