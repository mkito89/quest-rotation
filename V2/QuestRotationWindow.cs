using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

internal sealed class QuestRotationWindow : Form
{
    readonly WebView2 web = new WebView2();
    readonly Uri start;
    readonly string profile;
    public bool BrowserFallbackRequested { get; private set; }

    internal QuestRotationWindow(string url, string data)
    {
        start = new Uri(url);
        profile = Path.Combine(data, "WebView2Profile");
        Text = "Quest Rotation";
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
            if (IsDisposed || Disposing) return;
            await web.EnsureCoreWebView2Async(environment);
            if (IsDisposed || Disposing) return;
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
            if (IsDisposed || Disposing) return;
            BrowserFallbackRequested = MessageBox.Show(this,
                "Das integrierte Windows-Fenster konnte nicht gestartet werden. Soll Quest Rotation vorübergehend im Browser geöffnet werden?\n\nFür das eigene Taskleisten-Symbol wird die Microsoft Edge WebView2 Runtime benötigt.",
                "Quest Rotation", MessageBoxButtons.YesNo, MessageBoxIcon.Warning) == DialogResult.Yes;
            Close();
        }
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
        if (IsDisposed || Disposing || !IsHandleCreated) return;
        try {
            BeginInvoke((Action)(() => {
                if (IsDisposed || Disposing) return;
                if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                Activate();
            }));
        } catch (InvalidOperationException) { }
    }
}
