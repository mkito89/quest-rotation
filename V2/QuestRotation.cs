using System.Linq;
using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Text.RegularExpressions;
using System.Reflection;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using System.Web.Script.Serialization;

internal static partial class QuestRotation
{
    const int Port = 49165;
    const string PreferredHost = "127.0.0.1:49165";
    static string Host = PreferredHost;
    const string InstanceMutexName = @"Local\QuestRotation.Desktop.Instance";
    static readonly object ListenerLock=new object();
    static TcpListener aliasServer;
    static volatile bool preferredAvailable;
    static bool listenersClosed;
    static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
#if STORE_BUILD
    // Preserve the exact existing Store package profile; never move portable saves.
    static readonly string Data = Path.Combine(Local,"Packages","QuestRotation.QuestRotation_6zez2d36c2fvm","LocalState","QuestRotation","Data");
#else
    static readonly string Data = Path.Combine(Local,"QuestRotation","Data");
#endif
    // Compatibility lookup only; no new files are written to the previous product path.
    static readonly string PreviousData = Path.Combine(Local,"Quest Rotation 2 Preview","Data");
    static readonly string StatePath = Path.Combine(Data,"state.json");
    static readonly object StateLock = new object();
    static readonly JavaScriptSerializer Json = new JavaScriptSerializer { MaxJsonLength = 16*1024*1024, RecursionLimit = 100 };
    static string token;
    static TcpListener shutdownServer;
    static string shutdownInstance;
    static volatile bool shuttingDown;
    static volatile QuestRotationWindow activeWindow;
    [DllImport("shell32.dll", CharSet=CharSet.Unicode)]
    static extern int SetCurrentProcessExplicitAppUserModelID(string appId);
    static readonly UTF8Encoding Utf8 = new UTF8Encoding(false);
    static readonly Regex RedditPath = new Regex(@"^/(?:r/[A-Za-z0-9_]{1,40}/)?search\.rss$",RegexOptions.CultureInvariant);
    static readonly Dictionary<string,string> Assets = new Dictionary<string,string> {
        {"/","index.html"},{"/index.html","index.html"},{"/icon.png","icon.png"},{"/brand-mark.png","brand-mark.png"},{"/style.css","style.css"},{"/app.js","app.js"},{"/community22.js","community22.js"},{"/catalog.js","catalog.js"},{"/catalog24-data.js","catalog24-data.js"},{"/engine.js","engine.js"},{"/mastery-data.js","mastery-data.js"},{"/mastery.js","mastery.js"},{"/research.js","research.js"},{"/desktop.js","desktop.js"},{"/charts.js","charts.js"},{"/steam-library.js","steam-library.js"}};
    internal static string CurrentVersion {
        get {
            var info=(AssemblyInformationalVersionAttribute)Attribute.GetCustomAttribute(Assembly.GetExecutingAssembly(),typeof(AssemblyInformationalVersionAttribute));
            if(info==null||ReleaseOrder("v"+info.InformationalVersion)<0)throw new InvalidOperationException("Invalid build version");
            return info.InformationalVersion;
        }
    }
    internal static string ReadIndexHtml()
    {
        using(var reader=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("index.html"),Utf8))
            return reader.ReadToEnd().Replace("__QR_APP_VERSION__",CurrentVersion).Replace("__QR_UPDATE_CHANNEL__",IsPackaged()?"store":"portable");
    }
    static int VersionSelfTest(string expected)
    {
        if(CurrentVersion!=expected)return 31;
        if(FileVersionInfo.GetVersionInfo(Assembly.GetExecutingAssembly().Location).ProductVersion!=expected)return 32;
        var html=ReadIndexHtml();
        if(!html.Contains("id=\"app-version\">Version "+expected+"</")||html.Contains("__QR_APP_VERSION__"))return 33;
        if(!html.Contains("data-update-channel=\""+(IsPackaged()?"store":"portable")+"\"")||html.Contains("__QR_UPDATE_CHANNEL__"))return 38;
        // Canonical transparent website/media-kit mark: sidebar, export PNG and OBS.
        if(!html.Contains("src=\"brand-mark.png\"")||!Assets.TryGetValue("/brand-mark.png",out string brandResource)||brandResource!="brand-mark.png")return 39;
        using(Stream brand=Assembly.GetExecutingAssembly().GetManifestResourceStream(brandResource))
        using(var sha=System.Security.Cryptography.SHA256.Create())
            if(brand==null||BitConverter.ToString(sha.ComputeHash(brand)).Replace("-","")!="71730C23E40FE73D56722ECDFEB01F88CAC714D4C54C7928F3B9ADBAD0E7CCF0")return 40;
        if(ShouldOfferUpdate("v"+expected)||ShouldOfferUpdate("invalid")||ShouldOfferUpdate("v1.0.0"))return 34;
        if(!ShouldOfferUpdate("v9999.0.0"))return 35;
        foreach(string name in new[]{"mastery-data.js","mastery.js"}){
            if(!Assets.TryGetValue("/"+name,out string resource)||resource!=name||!html.Contains("src=\""+name+"\""))return 36;
            using(Stream asset=Assembly.GetExecutingAssembly().GetManifestResourceStream(resource))
                if(asset==null||asset.Length==0)return 37;
        }
        return 0;
    }
    [STAThread] static void Main(string[] args)
    {
#if STORE_BUILD
        if(args.Length>0&&(args[0]=="--apply-portable-update"||args[0]=="--update-ready"||args[0]=="--self-test-updater-package")){Environment.Exit(2);return;}
#endif
        if(args.Length==3&&args[0]=="--self-test-updater-package"){Environment.Exit(UpdaterPackageSelfTest(args[1],args[2]));return;}
        if(args.Length==3&&args[0]=="--apply-portable-update"){int pid;if(!IsUpdateId(args[1])||!Int32.TryParse(args[2],out pid)||pid<=0){Environment.Exit(2);return;}Environment.Exit(ApplyUpdateWorker(args[1],pid));return;}
        if(args.Length==2&&args[0]=="--update-ready"&&IsUpdateId(args[1]))updateReadyId=args[1];
        if(args.Length==2&&args[0]=="--self-test-version"){Environment.Exit(VersionSelfTest(args[1]));return;}
        if(args.Length==1&&args[0]=="--self-test-platforms"){Environment.Exit(PlatformLibrary.SelfTest());return;}
        if(args.Length==1&&args[0]=="--self-test23"){Environment.Exit(FeatureSelfTest());return;}
        if(args.Length==1&&args[0]=="--self-test-webview2"){Environment.Exit(QuestRotationWindow.WebViewSmokeTest());return;}
        if(args.Length==1&&args[0]=="--self-test-shutdown"){Environment.Exit(ShutdownSelfTest());return;}
        try {
            SetCurrentProcessExplicitAppUserModelID("QuestRotation.Desktop");
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            if(!IsPackaged()&&UpdateInProgress()){MessageBox.Show("QuestRotation wird gerade aktualisiert. Bitte warte einen Moment.","QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Information);return;}
            using(var instanceMutex=new Mutex(false,InstanceMutexName)){
                bool owned=false;
                try{
                    try{owned=instanceMutex.WaitOne(0);}catch(AbandonedMutexException){owned=true;}
                    if(!owned){
                        if(updateReadyId!=null)throw new IOException("Another QuestRotation instance is still running.");
                        if(!ActivateCurrentInstance())MessageBox.Show("QuestRotation wird bereits gestartet oder beendet. Bitte warte einen Moment.","QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Information);
                        return;
                    }
                    Run();
                }finally{if(owned)instanceMutex.ReleaseMutex();}
            }
            Environment.Exit(0);
        } catch(Exception e) {
            // During an update the worker owns recovery. A modal startup error would keep
            // this process alive and can prevent safe rollback while the EXE is in use.
            if(updateReadyId!=null)RecordUpdateStartupError(e);
            else MessageBox.Show(e.Message,"QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Error);
            Environment.Exit(1);
        }
    }
    // Move the entire profile on the same volume, including state, backups and WebView2 storage.
    // Called only while owning the local port, so an older running version cannot write during migration.
    static void MigrateProfile(string previous,string destination)
    {
        if(Directory.Exists(destination))return;
        if(!Directory.Exists(previous)){Directory.CreateDirectory(destination);return;}
        Directory.CreateDirectory(Path.GetDirectoryName(destination));
        Directory.Move(previous,destination);
        // Only remove the now-empty parent; never remove other legacy data.
        try{Directory.Delete(Path.GetDirectoryName(previous),false);}catch{}
    }
    static void ReleaseServer()
    {
        lock(ListenerLock){
            listenersClosed=true;
            preferredAvailable=false;
            // Delete instance markers before releasing the listeners and instance mutex.
            try{if(shutdownInstance!=null){File.Delete(shutdownInstance);File.Delete(shutdownInstance+".port");}}catch{}
            try{if(shutdownServer!=null)shutdownServer.Stop();}catch{}
            try{if(aliasServer!=null)aliasServer.Stop();}catch{}
            shutdownServer=null;aliasServer=null;
        }
    }
    internal static void BeginNativeShutdown()
    {
        if(shuttingDown)return;
        shuttingDown=true;
        // The last snapshot has been saved or the user explicitly accepted closing without confirmation.
        // A stuck COM/WebView teardown must not leave the host alive indefinitely. Never terminate Edge or other apps.
        var watchdog=new Thread(()=>{
            Thread.Sleep(6000);
            try{Process.GetCurrentProcess().Kill();}catch{Environment.Exit(0);}
        }){IsBackground=true,Name="QuestRotation shutdown watchdog"};
        watchdog.Start();
        activeWindow=null;
        // Keep the port reserved until disposal completes; a new instance cannot race pending disk writes.
    }
    static bool Existing(string instance,int port)
    {
        try {
            string existing=File.ReadAllText(instance).Trim();if(!Regex.IsMatch(existing,"^[a-f0-9]{64}$"))return false;
            string host="127.0.0.1:"+port;
            HttpWebRequest r=(HttpWebRequest)WebRequest.Create("http://"+host+"/api/activate");r.Method="POST";r.ContentLength=0;r.Timeout=1500;r.Proxy=null;
            r.AllowAutoRedirect=false;
            r.CookieContainer=new CookieContainer();r.CookieContainer.Add(new Uri("http://"+host),new Cookie("qr_session",existing));
            using(HttpWebResponse response=(HttpWebResponse)r.GetResponse())if(response.StatusCode!=HttpStatusCode.NoContent)return false;
            return true;
        }catch{return false;}
    }
    static bool ActivateCurrentInstance()
    {
        string instance=Path.Combine(Data,"instance.txt");
        int port;
        try{if(Int32.TryParse(File.ReadAllText(instance+".port"),out port)&&port>0&&port<=65535&&Existing(instance,port))return true;}catch{}
        return Existing(instance,Port);
    }
    // Never force SO_REUSEADDR: reserve an exclusive loopback endpoint, or let Windows
    // assign a free port. TIME_WAIT sockets cannot prevent the desktop UI from starting.
    static TcpListener TryBindLocal(int port)
    {
        var server=new TcpListener(IPAddress.Loopback,port);
        try{server.ExclusiveAddressUse=true;server.Start();return server;}
        catch(SocketException ex){
            server.Stop();
            if(ex.SocketErrorCode==SocketError.AddressAlreadyInUse||ex.SocketErrorCode==SocketError.AccessDenied)return null;
            throw;
        }
    }
    static bool IsUpdateHelperPath(string path)
    {
        if(String.IsNullOrEmpty(path))return false;
        try{
            string exe=Path.GetFullPath(path);
            if(!Path.GetFileName(exe).Equals("QuestRotation.exe",StringComparison.OrdinalIgnoreCase))return false;
            string worker=Path.GetDirectoryName(exe),job=Path.GetDirectoryName(worker);
            return Path.GetFileName(worker).Equals("worker",StringComparison.OrdinalIgnoreCase)
                &&IsUpdateId(Path.GetFileName(job))
                &&Path.GetDirectoryName(job).Equals(Path.GetFullPath(UpdateRoot),StringComparison.OrdinalIgnoreCase);
        }catch{return false;}
    }
    static string OtherDesktopInstance()
    {
        // The lifetime mutex guards current versions. Legacy executables did not know
        // that mutex, so inspect known desktop process names independently of TCP.
        // The actual portable-update helper lives under UpdateWork/<id>/worker.
        int self=Process.GetCurrentProcess().Id,session=Process.GetCurrentProcess().SessionId;
        foreach(string name in new[]{"QuestRotation","QuestRotation2"}){
            foreach(var p in Process.GetProcessesByName(name))using(p){
                try{
                    if(p.Id==self||p.HasExited||p.SessionId!=session)continue;
                    string path=p.MainModule.FileName;
                    if(IsUpdateHelperPath(path))continue;
                    return name+" (PID "+p.Id+", "+path+")";
                }catch(InvalidOperationException){/* Process exited during enumeration. */}
                catch(System.ComponentModel.Win32Exception){
                    try{if(p.HasExited)continue;}catch{}
                    return name+" (PID "+p.Id+", Prozesspfad nicht lesbar)";
                }
            }
        }
        return null;
    }
    static TcpListener OpenDesktopListener(int preferred,Func<bool> activateLegacy,Func<string> otherDesktop)
    {
        string other=otherDesktop==null?null:otherDesktop();
        if(other!=null){
            if(activateLegacy!=null&&activateLegacy())return null;
            throw new IOException("Eine weitere QuestRotation-Instanz ist aktiv. Bitte schließe sie zuerst. "+other);
        }
        var server=TryBindLocal(preferred);
        if(server!=null)return server;
        // An unrelated active listener is just as safe to leave alone as TIME_WAIT.
        // Do not steal its port or mistake it for another QuestRotation executable.
        server=TryBindLocal(0);
        if(server==null)throw new IOException("Kein freier lokaler Port verfügbar.");
        return server;
    }
    static void StartAccepting(TcpListener server,bool alias)
    {
        new Thread(()=>{
            try{while(true){TcpClient client=server.AcceptTcpClient();ThreadPool.QueueUserWorkItem(_=>Handle(client,alias));}}
            catch(SocketException){}catch(ObjectDisposedException){}
        }){IsBackground=true,Name=alias?"QuestRotation OBS listener":"QuestRotation desktop listener"}.Start();
    }
    static void RecoverPreferredPort()
    {
        // OBS links keep their original address once Windows releases the old sockets.
        // The temporary desktop listener remains open for its existing WebView origin.
        new Thread(()=>{
            while(!shuttingDown){
                try{
                    lock(ListenerLock){
                        if(listenersClosed||shuttingDown)return;
                        var listener=TryBindLocal(Port);
                        if(listener!=null){
                            aliasServer=listener;StartAccepting(listener,true);preferredAvailable=true;return;
                        }
                    }
                }catch(Exception e){Debug.WriteLine(e);}
                Thread.Sleep(1000);
            }
        }){IsBackground=true,Name="QuestRotation preferred port recovery"}.Start();
    }
    static void Run()
    {
        string instance=Path.Combine(Data,"instance.txt");
        Func<bool> activate=updateReadyId==null?(Func<bool>)(()=>Existing(instance,Port)):null;
        TcpListener server=OpenDesktopListener(Port,activate,OtherDesktopInstance);
        if(server==null)return;
        shutdownServer=server;
        int actualPort=((IPEndPoint)server.LocalEndpoint).Port;
        Host="127.0.0.1:"+actualPort;
        preferredAvailable=actualPort==Port;
        try {
        if(!QuestRotationWindow.CheckRuntime())return;
#if STORE_BUILD
        Directory.CreateDirectory(Data);
#else
        try{MigrateProfile(PreviousData,Data);}catch(Exception e){throw new IOException("Der bisherige Spielstand konnte nicht verschoben werden. Bitte schließe alle älteren QuestRotation-Fenster und starte erneut. Deine Daten werden nicht überschrieben.\n"+e.Message,e);}
#endif
        shutdownInstance=instance;
        byte[] rnd=new byte[32];using(var gen=new System.Security.Cryptography.RNGCryptoServiceProvider())gen.GetBytes(rnd);
        token=BitConverter.ToString(rnd).Replace("-","").ToLowerInvariant();File.WriteAllText(instance,token,Utf8);
        File.WriteAllText(instance+".port",actualPort.ToString(System.Globalization.CultureInfo.InvariantCulture),Utf8);
        ServicePointManager.DefaultConnectionLimit=12;
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
            StartAccepting(server,false);
            if(!preferredAvailable)RecoverPreferredPort();
            string url = "http://"+Host+"/?token="+token;
            using(var window = new QuestRotationWindow(url, Data)) {
                activeWindow = window;
                Application.Run(window);
                activeWindow = null;
            }
        }finally{ReleaseServer();}
    }
    sealed class Request { public string Method,Path,Query; public Dictionary<string,string> Headers=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);public byte[] Body; }
    static string ReadLine(Stream s,int limit)
    {
        using(MemoryStream ms=new MemoryStream()) {
            while(ms.Length<limit) {int b=s.ReadByte();if(b==-1)throw new EndOfStreamException();if(b==10)return Encoding.ASCII.GetString(ms.ToArray()).TrimEnd('\r');ms.WriteByte((byte)b);}
        }
        throw new IOException("Header too large");
    }
    static Request Parse(Stream stream)
    {
        string[] first=ReadLine(stream,8192).Split(' ');if(first.Length!=3||!first[1].StartsWith("/")||first[1].StartsWith("//"))throw new IOException("Invalid request");
        Request r=new Request{Method=first[0]};int q=first[1].IndexOf('?');r.Path=q<0?first[1]:first[1].Substring(0,q);r.Query=q<0?"":first[1].Substring(q+1);
        int headers=0;
        while(true){string line=ReadLine(stream,8192);if(line.Length==0)break;if(++headers>80)throw new IOException("Headers");int colon=line.IndexOf(':');if(colon<1)throw new IOException("Header");r.Headers[line.Substring(0,colon).Trim()]=line.Substring(colon+1).Trim();}
        if(r.Headers.ContainsKey("Transfer-Encoding"))throw new IOException("Transfer encoding not supported");
        int length=0;string value;if(r.Headers.TryGetValue("Content-Length",out value)&&(!Int32.TryParse(value,out length)||length<0||length>16*1024*1024))throw new IOException("Body too large");
        r.Body=new byte[length];int offset=0;while(offset<length){int n=stream.Read(r.Body,offset,length-offset);if(n==0)throw new EndOfStreamException();offset+=n;}
        return r;
    }
    static string Header(Request r,string name) {string v;return r.Headers.TryGetValue(name,out v)?v:"";}
    static bool Authorized(Request r){foreach(string c in Header(r,"Cookie").Split(';'))if(c.Trim()=="qr_session="+token)return true;return false;}
    static void Reply(Stream s,int code,string type,byte[] body,string extra)
    {
        string reason=code==200?"OK":code==202?"Accepted":code==409?"Conflict":code==204?"No Content":code==303?"See Other":code==400?"Bad Request":code==403?"Forbidden":code==404?"Not Found":code==502?"Bad Gateway":code==503?"Service Unavailable":"Internal Server Error";
        string head="HTTP/1.1 "+code+" "+reason+"\r\nContent-Type: "+type+"\r\nContent-Length: "+body.Length+"\r\nConnection: close\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nContent-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.steamstatic.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'\r\n"+extra+"\r\n";
        byte[] h=Encoding.ASCII.GetBytes(head);s.Write(h,0,h.Length);if(body.Length>0)s.Write(body,0,body.Length);s.Flush();
    }
    static void Text(Stream s,int code,string text){Reply(s,code,"text/plain; charset=utf-8",Utf8.GetBytes(text),"");}
    static void Handle(TcpClient client,bool alias)
    {
        string expectedHost=alias?PreferredHost:Host;
        using(client) {
            client.ReceiveTimeout=10000;client.SendTimeout=15000;
            using(NetworkStream stream=client.GetStream())try {
                Request r=Parse(stream);if(Header(r,"Host")!=expectedHost){Text(stream,403,"Invalid host");return;}
                if(alias&&!r.Path.StartsWith("/obs/",StringComparison.Ordinal)&&r.Path!="/api/activate"){Text(stream,404,"OBS listener only");return;}
                if(!alias&&r.Method=="GET"&&r.Path=="/"&&r.Query=="token="+token){Reply(stream,303,"text/plain",new byte[0],"Set-Cookie: qr_session="+token+"; Path=/; HttpOnly; SameSite=Strict\r\nLocation: /\r\n");return;}
                if(ObsRead(stream,r))return;
                if(!Authorized(r)){Text(stream,403,"Bitte starte QuestRotation ueber die Verknuepfung.");return;}
                if(r.Method=="POST"&&((Header(r,"Origin")!=""&&Header(r,"Origin")!="http://"+expectedHost)||Header(r,"Sec-Fetch-Site")=="cross-site")){Text(stream,403,"Invalid origin");return;}
                if(shuttingDown){Text(stream,503,"QuestRotation is closing");return;}
                if(r.Path=="/api/activate"&&r.Method=="POST"){
                    var window=activeWindow;
                    if(window!=null)window.BringToFrontFromServer();
                    Reply(stream,204,"text/plain",new byte[0],"");return;
                }
                if(r.Path=="/api/legacy"&&r.Method=="GET"){Legacy(stream);return;}
                if(r.Path=="/api/state"){State(stream,r);return;}
                if(r.Method=="POST"&&r.Path=="/api/cover/retry"){lock(CoverLock)CoverFailures.Clear();Reply(stream,204,"text/plain",new byte[0],"");return;}
                if(r.Path=="/api/games/search"&&r.Method=="POST"){GameSearch(stream,r);return;}
                if(r.Method=="GET"&&r.Path.StartsWith("/api/cover/")){Cover(stream,r);return;}
                if(r.Method=="POST"&&r.Path=="/api/store/open"){OpenStorePage(stream);return;}
                if(r.Method=="POST"&&r.Path=="/api/update"){UpdateCheck(stream);return;}
                if(r.Method=="POST"&&r.Path=="/api/update/prepare"){PreparePortableUpdate(stream);return;}
                if(r.Method=="GET"&&r.Path=="/api/update/status"){UpdateStatus(stream);return;}
                if(r.Method=="POST"&&r.Path=="/api/update/apply"){ApplyPortableUpdate(stream);return;}
                if(r.Method=="POST"&&r.Path=="/api/catalog"){CatalogCheck(stream);return;}
                if(r.Method=="POST"&&r.Path=="/api/obs"){ObsUpdate(stream,r);return;}
                if(r.Path=="/api/feed"&&r.Method=="POST"){Feed(stream,r);return;}
                if(r.Path=="/api/steam/library"&&r.Method=="GET"){SteamInstalled(stream);return;}
                if(r.Method=="GET"&&r.Path.StartsWith("/api/games/library/",StringComparison.Ordinal)){
                    string platform=r.Path.Substring("/api/games/library/".Length);
                    if(!PlatformLibrary.Supported.Contains(platform)){Text(stream,400,"Unsupported platform");return;}
                    var games=PlatformLibrary.Scan(platform);string json;
                    lock(Json)json=Json.Serialize(new {found=games.Count>0,games=games});
                    Reply(stream,200,"application/json; charset=utf-8",Utf8.GetBytes(json),"");return;
                }
                if(r.Path=="/api/steam/launch"&&r.Method=="POST"){SteamLaunch(stream,r);return;}
                string file;if(r.Method!="GET"||!Assets.TryGetValue(r.Path,out file)){Text(stream,404,"Not found");return;}
                if(file=="index.html"){Reply(stream,200,"text/html; charset=utf-8",Utf8.GetBytes(ReadIndexHtml()),"");return;}
                using(Stream asset=Assembly.GetExecutingAssembly().GetManifestResourceStream(file)){
                    if(asset==null){Text(stream,404,"Not found");return;}
                    using(MemoryStream m=new MemoryStream()){asset.CopyTo(m);string type=file.EndsWith(".png")?"image/png":file.EndsWith(".html")?"text/html":file.EndsWith(".css")?"text/css":"application/javascript";Reply(stream,200,type=="image/png"?type:type+"; charset=utf-8",m.ToArray(),"");}
                }
            }catch{try{Text(stream,500,"Local request failed");}catch{}}
        }
    }
    // Explicit, authenticated user click; no arbitrary destination and no portable update.
    static void OpenStorePage(Stream stream)
    {
        if(!IsPackaged()){Text(stream,403,"Store edition only");return;}
        try {Process.Start(new ProcessStartInfo("ms-windows-store://pdp/?productid=9NTW8QHRF2SW"){UseShellExecute=true});}
        catch {
            try {Process.Start(new ProcessStartInfo("https://apps.microsoft.com/detail/9NTW8QHRF2SW"){UseShellExecute=true});}
            catch {Text(stream,503,"Microsoft Store unavailable");return;}
        }
        Reply(stream,204,"text/plain",new byte[0],"");
    }
    static Dictionary<string,object> ParseJson(string str){lock(Json)return Json.Deserialize<Dictionary<string,object>>(str);}
    static long SavedAt(Dictionary<string,object> data){return Convert.ToInt64(data["savedAt"]);}
    static void Legacy(Stream stream)
    {
        string path=Path.Combine(Local,"Quest Rotation Beta","Data","state.json");
        byte[] body=File.Exists(path)&&new FileInfo(path).Length<=16*1024*1024?File.ReadAllBytes(path):Utf8.GetBytes("null");
        Reply(stream,200,"application/json; charset=utf-8",body,"");
    }
    // Disk writes share the same lock and timestamp rules for HTTP saves and the final native snapshot.
    static bool PersistStateEnvelope(string path,byte[] body)
    {
        Dictionary<string,object> data;
        try{if(body==null||body.Length>16*1024*1024)return false;data=ParseJson(Utf8.GetString(body));if(SavedAt(data)<=0||!(data["data"] is Dictionary<string,object>))return false;}catch{return false;}
        lock(StateLock){
            if(File.Exists(path)){try{if(SavedAt(ParseJson(File.ReadAllText(path,Utf8)))>=SavedAt(data))return true;}catch{File.Copy(path,path+".corrupt-"+DateTime.Now.ToString("yyyyMMddHHmmss"),true);}}
            string temp=path+".tmp";File.WriteAllBytes(temp,body);
            if(File.Exists(path))File.Replace(temp,path,path+".bak",true);else File.Move(temp,path);
            return true;
        }
    }
    internal static bool PersistFinalSnapshot(string json)
    {
        if(json=="null")return true; // UI not yet initialized; no new state to save.
        try{return !String.IsNullOrEmpty(json)&&PersistStateEnvelope(StatePath,Utf8.GetBytes(json));}catch{return false;}
    }
    static void State(Stream stream,Request r)
    {
        if(r.Method=="GET"){
            byte[] body=Utf8.GetBytes("null");lock(StateLock){
                if(File.Exists(StatePath)) {
                    try { string raw=File.ReadAllText(StatePath,Utf8); if(SavedAt(ParseJson(raw))<=0)throw new Exception();body=Utf8.GetBytes(raw); }
                    catch { if(File.Exists(StatePath+".bak")) { string raw=File.ReadAllText(StatePath+".bak",Utf8);if(SavedAt(ParseJson(raw))>0)body=Utf8.GetBytes(raw);else throw new Exception("Invalid backup"); } else throw; }
                }
            }
            Reply(stream,200,"application/json; charset=utf-8",body,"");return;
        }
        if(r.Method!="POST"){Text(stream,400,"Method");return;}
        if(!PersistStateEnvelope(StatePath,r.Body)){Text(stream,400,"Invalid state");return;}
        Reply(stream,204,"text/plain",new byte[0],"");
    }
    static int ShutdownSelfTest()
    {
        string dir=Path.Combine(Path.GetTempPath(),"QuestRotation-shutdown-test-"+Guid.NewGuid().ToString("N"));
        try{
            Directory.CreateDirectory(dir);string path=Path.Combine(dir,"state.json");
            byte[] first=Utf8.GetBytes("{\"savedAt\":10,\"data\":{\"xp\":100}}"),final=Utf8.GetBytes("{\"savedAt\":20,\"data\":{\"xp\":200}}");
            if(!PersistStateEnvelope(path,first)||!PersistStateEnvelope(path,final)||!PersistStateEnvelope(path,first))return 1;
            if(File.ReadAllText(path,Utf8)!=Utf8.GetString(final)||File.ReadAllText(path+".bak",Utf8)!=Utf8.GetString(first))return 2;
            if(PersistStateEnvelope(path,Utf8.GetBytes("{}"))||File.ReadAllText(path,Utf8)!=Utf8.GetString(final))return 3;
            string old=Path.Combine(dir,"previous","Data"),next=Path.Combine(dir,"QuestRotation","Data");
            Directory.CreateDirectory(old);File.Copy(path,Path.Combine(old,"state.json"));
            Directory.CreateDirectory(Path.Combine(old,"WebView2Profile"));File.WriteAllText(Path.Combine(old,"WebView2Profile","test"),"backup");
            MigrateProfile(old,next);
            if(Directory.Exists(old)||File.ReadAllText(Path.Combine(next,"state.json"),Utf8)!=Utf8.GetString(final)||!File.Exists(Path.Combine(next,"WebView2Profile","test")))return 4;
            Directory.CreateDirectory(old);File.WriteAllText(Path.Combine(old,"state.json"),"older version");
            MigrateProfile(old,next);
            if(!Directory.Exists(old)||File.ReadAllText(Path.Combine(next,"state.json"),Utf8)!=Utf8.GetString(final))return 6;
            string fresh=Path.Combine(dir,"fresh","Data");MigrateProfile(Path.Combine(dir,"missing"),fresh);
            if(!Directory.Exists(fresh))return 7;
            // Real connections: actively close the server side so TCP can enter TIME_WAIT.
            // Simulate the old port also being held by a live listener; do not steal it.
            var blocker=TryBindLocal(0);
            int testPort=((IPEndPoint)blocker.LocalEndpoint).Port;
            try{
                if(OpenDesktopListener(testPort,()=>true,()=>"legacy fixture")!=null)return 8;
                try{var unexpected=OpenDesktopListener(testPort,null,()=>"legacy fixture");unexpected.Stop();return 9;}catch(IOException){}
                var liveFallback=OpenDesktopListener(testPort,null,()=>null);
                try{if(liveFallback==null||((IPEndPoint)liveFallback.LocalEndpoint).Port==testPort)return 14;}
                finally{if(liveFallback!=null)liveFallback.Stop();}
                if(!IsUpdateHelperPath(Path.Combine(UpdateRoot,new string('a',32),"worker","QuestRotation.exe"))||IsUpdateHelperPath(Path.Combine(UpdateRoot,"not-a-job","worker","QuestRotation.exe"))||IsUpdateHelperPath(Path.Combine(dir,"worker","QuestRotation.exe")))return 15;
                using(var peer=new TcpClient(AddressFamily.InterNetwork)){
                    peer.Connect(IPAddress.Loopback,testPort);
                    using(var accepted=blocker.AcceptTcpClient()){
                        // Acquire streams before either socket starts closing.
                        var serverStream=accepted.GetStream();var peerStream=peer.GetStream();
                        accepted.Client.Shutdown(SocketShutdown.Send);
                        if(peerStream.ReadByte()!=-1)return 10;
                        peer.Close();
                        if(serverStream.ReadByte()!=-1)return 11;
                    }
                }
                blocker.Stop();
                var replacement=OpenDesktopListener(testPort,null,()=>null);
                try{if(replacement==null||((IPEndPoint)replacement.LocalEndpoint).Port<=0)return 12;}
                finally{if(replacement!=null)replacement.Stop();}
            }finally{blocker.Stop();}
            // Deterministic fallback branch: port is neither a live listener nor bindable.
            // An exclusive bound socket without Listen() represents this condition.
            using(var bound=new Socket(AddressFamily.InterNetwork,SocketType.Stream,ProtocolType.Tcp)){
                bound.ExclusiveAddressUse=true;bound.Bind(new IPEndPoint(IPAddress.Loopback,0));
                int occupied=((IPEndPoint)bound.LocalEndPoint).Port;
                var fallback=OpenDesktopListener(occupied,null,()=>null);
                try{if(fallback==null||((IPEndPoint)fallback.LocalEndpoint).Port==occupied)return 13;}
                finally{if(fallback!=null)fallback.Stop();}
            }
            return 0;
        }catch(Exception e){
            try{File.WriteAllText(Path.Combine(Path.GetTempPath(),"QuestRotation-shutdown-test-error.txt"),e.ToString(),Utf8);}catch{}
            return 5;
        }finally{try{Directory.Delete(dir,true);}catch{}}
    }
    static void SteamInstalled(Stream stream)
    {
        bool found;var games=SteamLibrary.Scan(out found);
        string body;lock(Json)body=Json.Serialize(new {found=found,games=games});
        Reply(stream,200,"application/json; charset=utf-8",Utf8.GetBytes(body),"");
    }
    static void SteamLaunch(Stream stream,Request r)
    {
        if(r.Body.Length>256){Text(stream,400,"Invalid request");return;}
        string id;try{id=Convert.ToString(ParseJson(Utf8.GetString(r.Body))["appid"]);}catch{Text(stream,400,"Invalid app ID");return;}
        if(!SteamLibrary.ValidId(id)){Text(stream,400,"Invalid app ID");return;}
        bool found;var games=SteamLibrary.Scan(out found);
        if(!games.Exists(g=>g.appid==id)){Text(stream,404,"Nicht lokal installiert");return;}
        try {Process.Start(new ProcessStartInfo("steam://rungameid/"+id){UseShellExecute=true});Reply(stream,204,"text/plain",new byte[0],"");}
        catch{Text(stream,502,"Steam konnte nicht gestartet werden");}
    }
    static bool Allowed(Uri u)
    {
        if(u==null||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!=""||u.Fragment!="")return false;
        if(u.Host=="www.reddit.com")return RedditPath.IsMatch(u.AbsolutePath);
        if(u.Host=="news.google.com")return u.AbsolutePath=="/rss/search";
        if(u.Host=="store.steampowered.com")return u.AbsolutePath=="/api/storesearch/"||u.AbsolutePath=="/api/appdetails/"||u.AbsolutePath=="/api/featuredcategories"||u.AbsolutePath=="/api/featuredcategories/"||u.AbsolutePath=="/charts/mostplayed";
        if(u.Host=="api.steampowered.com")return u.AbsolutePath=="/ISteamChartsService/GetGamesByConcurrentPlayers/v1/";
        if(u.Host=="steamcommunity.com")return Regex.IsMatch(u.AbsolutePath,@"^/app/[0-9]{1,10}/guides/?$");
        if(u.Host=="en.wikipedia.org")return u.AbsolutePath=="/w/api.php";
        return false;
    }
    static void Feed(Stream stream,Request r)
    {
        if(r.Body.Length>8192){Text(stream,400,"Invalid request");return;}
        Uri uri;try{string url=Convert.ToString(ParseJson(Utf8.GetString(r.Body))["url"]);if(url.Length>4096||!Uri.TryCreate(url,UriKind.Absolute,out uri)||!Allowed(uri))throw new Exception();}catch{Text(stream,400,"Quelle nicht erlaubt");return;}
        try {
            HttpWebRequest request=(HttpWebRequest)WebRequest.Create(uri);request.Method="GET";request.AllowAutoRedirect=false;request.Timeout=8500;request.ReadWriteTimeout=8500;request.UserAgent="QuestRotationDesktop/2.0-preview (community challenge research)";request.Accept="application/json, application/rss+xml, application/atom+xml, text/html, text/xml;q=0.9";request.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
            using(HttpWebResponse res=(HttpWebResponse)request.GetResponse()){
                if(res.StatusCode!=HttpStatusCode.OK)throw new IOException("Source unavailable");
                using(Stream input=res.GetResponseStream())using(MemoryStream output=new MemoryStream()){
                    byte[] buffer=new byte[8192];int count;while((count=input.Read(buffer,0,buffer.Length))>0){if(output.Length+count>2*1024*1024)throw new IOException("Source too large");output.Write(buffer,0,count);}
                    Reply(stream,200,"text/plain; charset=utf-8",output.ToArray(),"");
                }
            }
        }catch{Text(stream,502,"Quelle nicht erreichbar");}
    }
}



