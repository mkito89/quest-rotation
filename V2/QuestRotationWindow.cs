using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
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
        catch (BadImageFormatException) {
            MessageBox.Show("Eine WebView2-Datei hat die falsche Prozessorarchitektur. Bitte lade die aktuelle Windows-x64-ZIP vollständig neu herunter und entpacke sie in einen neuen Ordner. Deine Spielstände wurden nicht verändert.","QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return false;
        }
        catch (Exception e) {
            MessageBox.Show("QuestRotation konnte die WebView2 Runtime nicht prüfen. Entpacke die ZIP vollständig und prüfe die Runtime.\n\n"+e.Message,"QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return false;
        }
        if (MessageBox.Show("Zum Starten von QuestRotation wird die Microsoft Edge WebView2 Runtime benötigt. Sie ist kostenlos.\n\nMöchtest du die offizielle Microsoft-Downloadseite öffnen? Starte QuestRotation nach der Installation erneut.","QuestRotation",MessageBoxButtons.YesNo,MessageBoxIcon.Information,MessageBoxDefaultButton.Button2)==DialogResult.Yes) OpenExternal(RuntimeUrl);
        return false;
    }
    bool closeRequested, closeAccepted;
    string requestedUpdate;
    bool IsClosing { get { return closeRequested || closeAccepted || IsDisposed || Disposing; } }

    // Runs from the extracted release ZIP on the Windows runner, without touching user data.
    internal static int WebViewSmokeTest()
    {
        if (!Environment.Is64BitProcess) return 10;
        string folder = Path.Combine(Path.GetTempPath(), "QuestRotation-WebView-test-" + Guid.NewGuid().ToString("N"));
        int result = 11;
        try {
            if (String.IsNullOrWhiteSpace(CoreWebView2Environment.GetAvailableBrowserVersionString())) return 12;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (var form = new Form { Text = "QuestRotation startup test", Size = new Size(400, 250), ShowInTaskbar = false })
            using (var control = new WebView2 { Dock = DockStyle.Fill })
            using (var timeout = new System.Windows.Forms.Timer { Interval = 30000 }) {
                form.Controls.Add(control);
                if(ApplyCaptionTheme(form.Handle)<0)return 18;
                timeout.Tick += (sender, args) => { timeout.Stop(); result = 13; form.Close(); };
                form.Shown += async (sender, args) => {
                    try {
                        var environment = await CoreWebView2Environment.CreateAsync(null, folder);
                        await control.EnsureCoreWebView2Async(environment);
                        var navigation = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
                        control.CoreWebView2.NavigationCompleted += (s, n) => navigation.TrySetResult(n.IsSuccess);
                        // Render the same embedded HTML and version substitution as the actual app.
                        control.NavigateToString(QuestRotation.ReadIndexHtml());
                        if (!await navigation.Task) { result = 14; return; }
                        string rendered = await control.CoreWebView2.ExecuteScriptAsync("document.getElementById(\'app-version\').textContent");
                        result = rendered == "\"Version "+QuestRotation.CurrentVersion+"\"" ? 0 : 15;
                    } catch (Exception ex) {
                        System.Diagnostics.Trace.WriteLine(ex.ToString());
                        result = 16;
                    } finally {
                        if (!form.IsDisposed) { timeout.Stop(); form.Close(); }
                    }
                };
                timeout.Start();
                Application.Run(form);
            }
            return result;
        } catch { return 17; }
        finally { try { Directory.Delete(folder, true); } catch { } }
    }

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

    // Keep the real Windows caption and system buttons. DWM colors only; no custom hit-testing.
    const int DwmDarkMode=20, DwmBorderColor=34, DwmCaptionColor=35, DwmTextColor=36;
    [DllImport("dwmapi.dll", PreserveSig=true)]
    static extern int DwmSetWindowAttribute(IntPtr hwnd,int attribute,ref int value,int size);
    [DllImport("dwmapi.dll", PreserveSig=true)]
    static extern int DwmGetWindowAttribute(IntPtr hwnd,int attribute,out int value,int size);
    static int SetDwm(IntPtr hwnd,int attribute,int value) {
        return DwmSetWindowAttribute(hwnd,attribute,ref value,sizeof(int));
    }
    static int ApplyCaptionTheme(IntPtr hwnd) {
        try {
            bool highContrast=SystemInformation.HighContrast;
            if(SetDwm(hwnd,DwmDarkMode,highContrast?0:1)<0)
                SetDwm(hwnd,19,highContrast?0:1); // Older Windows 10 fallback.
            int defaultColor=unchecked((int)0xffffffff);
            int caption=highContrast?defaultColor:ColorTranslator.ToWin32(Color.FromArgb(14,17,20));
            int text=highContrast?defaultColor:ColorTranslator.ToWin32(Color.FromArgb(233,238,237));
            int border=highContrast?defaultColor:ColorTranslator.ToWin32(Color.FromArgb(40,51,58));
            SetDwm(hwnd,DwmBorderColor,border);
            SetDwm(hwnd,DwmTextColor,text);
            int result=SetDwm(hwnd,DwmCaptionColor,caption);
            if(result>=0&&!highContrast) {
                int actual;
                if(DwmGetWindowAttribute(hwnd,DwmCaptionColor,out actual,sizeof(int))>=0)
                    return actual==caption?1:-1;
            }
        } catch(DllNotFoundException) { } catch(EntryPointNotFoundException) { }
        return 0; // Unsupported system: native defaults remain available.
    }
    protected override void OnHandleCreated(EventArgs e) {
        base.OnHandleCreated(e);ApplyCaptionTheme(Handle);
    }
    protected override void OnSystemColorsChanged(EventArgs e) {
        base.OnSystemColorsChanged(e);if(IsHandleCreated)ApplyCaptionTheme(Handle);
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
            // The updater waits for real UI and loaded local state, not just a spawned process.
            for(int i=0;i<20&&!IsClosing;i++){
                string ready=await core.ExecuteScriptAsync("!!(window.questDesktop && document.getElementById('date') && document.getElementById('date').textContent)");
                if(ready=="true"){QuestRotation.ConfirmUpdatedStartup();break;}
                await Task.Delay(250);
            }
        } catch (Exception startupError) {
            if (IsClosing) return;
            MessageBox.Show(this,
                "QuestRotation konnte nicht gestartet werden. Bitte prüfe, ob die ZIP vollständig entpackt ist und die Microsoft Edge WebView2 Runtime installiert bzw. aktuell ist. Starte die App anschließend erneut.\n\n"+startupError.Message,
                "QuestRotation", MessageBoxButtons.OK, MessageBoxIcon.Error);
            Close();
        }
    }

    internal bool RequestUpdateClose(string id)
    {
        if(IsClosing||!IsHandleCreated)return false;
        try{
            BeginInvoke((Action)(()=>{
                if(IsClosing||!uiReady){QuestRotation.AbortUpdateClose();return;}
                requestedUpdate=id;Close();
            }));return true;
        }catch{return false;}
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
            if (core == null || !IsLocal(core.Source)) saved = requestedUpdate==null;
            else {
                // Synchronous JSON snapshot from our own page, not an unresolved Promise.
                var snapshot = core.ExecuteScriptAsync("window.questDesktop && window.questDesktop.prepareClose ? window.questDesktop.prepareClose() : null");
                if (await Task.WhenAny(snapshot, Task.Delay(2500)) == snapshot) {
                    string json = await snapshot;
                    var persist = Task.Run(() => QuestRotation.PersistFinalSnapshot(json));
                    if (await Task.WhenAny(persist, Task.Delay(2500)) == persist) saved = await persist && (requestedUpdate==null || json!="null");
                }
            }
        } catch { }
        if (IsDisposed || Disposing) return;
        if(requestedUpdate!=null&&(!saved||!QuestRotation.LaunchUpdateWorker(requestedUpdate))){
            requestedUpdate=null;QuestRotation.AbortUpdateClose();
            try { var core=web.CoreWebView2;if(core!=null&&IsLocal(core.Source))_ = core.ExecuteScriptAsync("window.questDesktop && window.questDesktop.resumeAfterClose && window.questDesktop.resumeAfterClose()"); }catch{}
            closeRequested=false;web.Enabled=true;
            return;
        }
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
        // Only allow the fixed feedback recipient and two bounded draft fields.
        if (url != null && url.Length < 850 &&
            System.Text.RegularExpressions.Regex.IsMatch(url, @"\Amailto:mkito89@gmail\.com\?subject=QuestRotation[A-Za-z0-9%._~-]+&body=[A-Za-z0-9%._~-]+\z") &&
            !System.Text.RegularExpressions.Regex.IsMatch(url, "%(?:0[aAdD]|00|25|26|23)")) {
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
            catch { }
            return;
        }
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

