using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Linq;
using System.Collections.Generic;
using System.Diagnostics;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;

internal static partial class QuestRotation
{
    // Only the unpackaged, user-writable GitHub build is allowed to self-update.
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, ExactSpelling=true)]
    static extern int GetCurrentPackageFullName(ref uint length, StringBuilder name);
    static bool IsPackaged()
    {
#if STORE_BUILD
        return true; // Store builds never invoke the portable updater, even outside a package.
#else
        try { uint length=0; return GetCurrentPackageFullName(ref length,null)!=15700; }
        catch { return true; } // Unknown package identity: fail closed.
#endif
    }

    const string UpdateMutexName=@"Local\QuestRotation.PortableUpdate";
    const long MaxUpdateZip=64L*1024*1024, MaxUpdateExpanded=128L*1024*1024;
    static readonly object UpdateLock=new object();
    static string UpdateRoot { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"QuestRotation","UpdateWork"); } }
    static string updatePhase="idle", updateJob, updateTag, updateError="", updateReadyId;
    static long updateBytes, updateTotal;
    static string ExecutablePath { get { return Assembly.GetExecutingAssembly().Location; } }
    static string InstallDirectory { get { return Path.GetDirectoryName(ExecutablePath); } }

    static bool IsUpdateId(string id){return id!=null&&Regex.IsMatch(id,@"\A[a-f0-9]{32}\z");}
    static string JobDir(string id)
    {
        if(!IsUpdateId(id))throw new IOException("Invalid update identifier");
        return Path.Combine(UpdateRoot,id);
    }
    static void CheckNoReparse(string path)
    {
        string p=Path.GetFullPath(path);
        while(!String.IsNullOrEmpty(p)){
            if((File.Exists(p)||Directory.Exists(p))&&(File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)
                throw new IOException("Linked update paths are not supported");
            p=Path.GetDirectoryName(p);
        }
    }
    static bool IsUnder(string path,string parent)
    {
        string p=Path.GetFullPath(path).TrimEnd(Path.DirectorySeparatorChar);
        string root=Path.GetFullPath(parent).TrimEnd(Path.DirectorySeparatorChar);
        return p.Equals(root,StringComparison.OrdinalIgnoreCase)||p.StartsWith(root+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase);
    }
    static bool CanPortableUpdate()
    {
        if(IsPackaged())return false;
        try {
            string target=InstallDirectory;
            CheckNoReparse(target);CheckNoReparse(UpdateRoot);
            return Path.GetFileName(ExecutablePath).Equals("QuestRotation.exe",StringComparison.OrdinalIgnoreCase)
                &&!IsUnder(target,Data)&&!IsUnder(target,UpdateRoot)
                &&!IsUnder(target,Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles))
                &&!IsUnder(target,Environment.GetFolderPath(Environment.SpecialFolder.Windows));
        }catch{return false;}
    }
    static bool UpdateInProgress()
    {
        try { using(var m=Mutex.OpenExisting(UpdateMutexName)){try{if(!m.WaitOne(0))return true;m.ReleaseMutex();}catch(AbandonedMutexException){m.ReleaseMutex();}} }
        catch(WaitHandleCannotBeOpenedException){}
        return false;
    }
    static string ZipName(string tag)
    {
        if(ReleaseOrder(tag)<0)throw new IOException("Invalid release");
        return "QuestRotation-Windows-"+tag.Substring(1)+".zip";
    }
    static bool AllowedDownloadUri(Uri u)
    {
        if(u==null||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!=""||u.Fragment!="")return false;
        if(u.Host=="github.com")return Regex.IsMatch(u.AbsolutePath,@"\A/mkito89/quest-rotation/releases/download/v\d{1,4}\.\d{1,4}\.\d{1,4}(?:-beta\.\d{1,4})?/QuestRotation-Windows-\d{1,4}\.\d{1,4}\.\d{1,4}(?:-beta\.\d{1,4})?\.zip(?:\.sha256)?\z");
        return u.Host=="release-assets.githubusercontent.com"||u.Host=="objects.githubusercontent.com"||u.Host=="github-releases.githubusercontent.com";
    }
    static void DownloadUpdateFile(string tag,string suffix,string destination,long limit,bool track)
    {
        var uri=new Uri("https://github.com/mkito89/quest-rotation/releases/download/"+tag+"/"+ZipName(tag)+suffix);
        var deadline=DateTime.UtcNow.AddMinutes(3);
        for(int redirect=0;redirect<5;redirect++){
            if(!AllowedDownloadUri(uri))throw new IOException("Unexpected download destination");
            var req=(HttpWebRequest)WebRequest.Create(uri);req.AllowAutoRedirect=false;req.Method="GET";
            req.Timeout=15000;req.ReadWriteTimeout=15000;req.UserAgent="QuestRotation/"+CurrentVersion;
            using(var res=(HttpWebResponse)req.GetResponse()){
                int code=(int)res.StatusCode;
                if(code==301||code==302||code==303||code==307||code==308){uri=new Uri(uri,res.Headers["Location"]);continue;}
                if(code!=200||res.ContentLength>limit)throw new IOException("Invalid release download");
                long total=0;if(track)lock(UpdateLock){updateTotal=Math.Max(0,res.ContentLength);updateBytes=0;}
                using(var input=res.GetResponseStream())using(var output=new FileStream(destination,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    byte[] buf=new byte[65536];int n;
                    while((n=input.Read(buf,0,buf.Length))>0){
                        total+=n;if(total>limit||DateTime.UtcNow>deadline)throw new IOException("Update download limit");
                        output.Write(buf,0,n);if(track)lock(UpdateLock)updateBytes=total;
                    }
                    output.Flush(true);
                }
                if(total==0||(res.ContentLength>=0&&res.ContentLength!=total))throw new IOException("Truncated release download");
                return;
            }
        }
        throw new IOException("Too many download redirects");
    }
    static string HashFile(string path)
    {
        using(var alg=SHA256.Create())using(var stream=File.OpenRead(path))return BitConverter.ToString(alg.ComputeHash(stream)).Replace("-","").ToLowerInvariant();
    }
    static string ParseChecksum(string content,string name)
    {
        var m=Regex.Match(content.Trim(),@"\A([0-9a-fA-F]{64})[ \t]+\*?"+Regex.Escape(name)+@"\z",RegexOptions.CultureInvariant);
        if(!m.Success)throw new IOException("Release checksum is invalid");
        return m.Groups[1].Value.ToLowerInvariant();
    }
    static bool AllowedPackageFile(string name)
    {
        if(String.IsNullOrEmpty(name)||name.Contains("\\")||name.Contains(":")||name.StartsWith("/")||name.Split('/').Any(s=>s=="."||s==".."||s.Length==0))return false;
        return Regex.IsMatch(name,@"\A(?:QuestRotation\.exe(?:\.config)?|QuestRotation\.pdb|Microsoft\.Web\.WebView2\.(?:Core|WinForms|Wpf)\.(?:dll|xml)|WebView2Loader\.dll|README\.md|CHANGELOG\.md|runtimes/win-(?:x64|x86|arm64)/native/WebView2Loader\.dll)\z",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
    }
    static string SafePackagePath(string root,string relative)
    {
        if(!AllowedPackageFile(relative))throw new IOException("Unexpected package entry: "+relative);
        string full=Path.GetFullPath(Path.Combine(root,relative.Replace('/',Path.DirectorySeparatorChar)));
        if(!IsUnder(full,root))throw new IOException("Package path escapes target");
        CheckNoReparse(full);return full;
    }
    static List<string> ExtractUpdate(string zip,string dest)
    {
        if(new FileInfo(zip).Length>MaxUpdateZip)throw new IOException("Oversized ZIP");
        CheckNoReparse(dest);Directory.CreateDirectory(dest);
        var files=new List<string>();var seen=new HashSet<string>(StringComparer.OrdinalIgnoreCase);long total=0;
        using(var stream=File.OpenRead(zip))using(var archive=new ZipArchive(stream,ZipArchiveMode.Read)){
            if(archive.Entries.Count>100)throw new IOException("Too many package entries");
            foreach(var entry in archive.Entries){
                string name=entry.FullName.Replace('\\','/');
                if(name.EndsWith("/")){
                    if(!Regex.IsMatch(name,@"\Aruntimes/(?:win-(?:x64|x86|arm64)/(?:native/)?)?\z",RegexOptions.IgnoreCase))throw new IOException("Unexpected package directory");
                    continue;
                }
                if(!seen.Add(name)||entry.Length<0||entry.Length>MaxUpdateExpanded-total)throw new IOException("Invalid package size or duplicate");
                // Do not honor archive links, Unix permissions or alternate streams.
                if(((entry.ExternalAttributes>>16)&0xF000)==0xA000)throw new IOException("Archive link");
                string target=SafePackagePath(dest,name);Directory.CreateDirectory(Path.GetDirectoryName(target));
                using(var input=entry.Open())using(var output=new FileStream(target,FileMode.CreateNew,FileAccess.Write,FileShare.None)){
                    byte[] buffer=new byte[65536];int n;long written=0;
                    while((n=input.Read(buffer,0,buffer.Length))>0){written+=n;if(written>entry.Length||written>MaxUpdateExpanded-total)throw new IOException("Expanded package limit");output.Write(buffer,0,n);}
                    if(written!=entry.Length)throw new IOException("Invalid ZIP entry length");
                }
                total+=entry.Length;files.Add(name);
            }
        }
        if(!seen.Contains("QuestRotation.exe")||!seen.Contains("Microsoft.Web.WebView2.Core.dll")||!seen.Contains("Microsoft.Web.WebView2.WinForms.dll")||
            !(seen.Contains("WebView2Loader.dll")||seen.Contains("runtimes/win-x64/native/WebView2Loader.dll")))throw new IOException("Incomplete update package");
        return files;
    }
    static void ValidateExecutable(string exe,string version)
    {
        var info=FileVersionInfo.GetVersionInfo(exe);
        if(info.ProductName!="QuestRotation"||info.OriginalFilename!="QuestRotation.exe"||info.ProductVersion!=version)throw new IOException("Unexpected package version or identity");
        using(var reader=new BinaryReader(File.OpenRead(exe))){
            if(reader.ReadUInt16()!=0x5a4d)throw new IOException("Invalid EXE");
            reader.BaseStream.Position=0x3c;int pe=reader.ReadInt32();
            if(pe<0||pe>reader.BaseStream.Length-6)throw new IOException("Invalid PE");
            reader.BaseStream.Position=pe;if(reader.ReadUInt32()!=0x4550||reader.ReadUInt16()!=0x8664)throw new IOException("Update is not Windows x64");
        }
    }
    static void UpdateStatus(Stream stream)
    {
        string json;lock(UpdateLock)lock(Json)json=Json.Serialize(new{phase=updatePhase,tag=updateTag,bytes=updateBytes,total=updateTotal,error=updateError});
        Reply(stream,200,"application/json; charset=utf-8",Utf8.GetBytes(json),"");
    }
    static void SetUpdateError(string message)
    {
        lock(UpdateLock){updatePhase="error";updateError=message;}
    }
    static void PreparePortableUpdate(Stream stream)
    {
        if(!CanPortableUpdate()){Text(stream,403,"Portable updater unavailable");return;}
        lock(UpdateLock){
            if(updatePhase=="downloading"||updatePhase=="verifying"||updatePhase=="applying"||updatePhase=="ready"){Text(stream,409,"Update already in progress");return;}
            updatePhase="downloading";updateError="";updateTag=null;updateBytes=updateTotal=0;updateJob=Guid.NewGuid().ToString("N");
        }
        string id=updateJob;
        ThreadPool.QueueUserWorkItem(_=>{
            string dir=JobDir(id);
            try {
                string tag;bool checksum;if(!TryLatestRelease(out tag,out checksum)||!checksum||!ShouldOfferUpdate(tag))throw new IOException("No verified newer release");
                lock(UpdateLock)updateTag=tag;
                CheckNoReparse(dir);Directory.CreateDirectory(dir);
                // Preflight the existing install directory, without modifying an application file.
                string probe=Path.Combine(InstallDirectory,".qr-update-probe-"+id);
                using(var f=new FileStream(probe,FileMode.CreateNew,FileAccess.Write,FileShare.None)){}File.Delete(probe);
                string zip=Path.Combine(dir,"package.zip"),sum=Path.Combine(dir,"checksum.txt");
                DownloadUpdateFile(tag,".sha256",sum,4096,false);
                string expected=ParseChecksum(File.ReadAllText(sum),ZipName(tag));
                DownloadUpdateFile(tag,"",zip,MaxUpdateZip,true);
                lock(UpdateLock)updatePhase="verifying";
                if(HashFile(zip)!=expected)throw new IOException("Checksum mismatch");
                ExtractUpdate(zip,Path.Combine(dir,"preview"));
                ValidateExecutable(Path.Combine(dir,"preview","QuestRotation.exe"),tag.Substring(1));
                Directory.Delete(Path.Combine(dir,"preview"),true);
                File.WriteAllLines(Path.Combine(dir,"job.txt"),new[]{tag,expected,InstallDirectory},Utf8);
                lock(UpdateLock)updatePhase="ready";
            }catch(Exception ex){
                Debug.WriteLine(ex);try{Directory.Delete(dir,true);}catch{}
                SetUpdateError("download");
            }
        });
        Reply(stream,202,"application/json",Utf8.GetBytes("{}"),"");
    }
    static void ApplyPortableUpdate(Stream stream)
    {
        if(!CanPortableUpdate()){Text(stream,403,"Portable updater unavailable");return;}
        string id;lock(UpdateLock){if(updatePhase!="ready"){Text(stream,409,"Not ready");return;}id=updateJob;updatePhase="applying";}
        var window=activeWindow;
        if(window==null){SetUpdateError("restart");Text(stream,409,"Window unavailable");return;}
        Reply(stream,202,"application/json",Utf8.GetBytes("{}"),"");
        if(!window.RequestUpdateClose(id))SetUpdateError("restart");
    }
    internal static void AbortUpdateClose(){SetUpdateError("restart");}
    internal static bool LaunchUpdateWorker(string id)
    {
        try {
            if(!CanPortableUpdate()||id!=updateJob)return false;
            string dir=JobDir(id),worker=Path.Combine(dir,"worker");
            CheckNoReparse(worker);Directory.CreateDirectory(worker);
            // Preserve a separate backup of the last confirmed state. The updater never touches Data.
            lock(StateLock){if(File.Exists(StatePath))File.Copy(StatePath,Path.Combine(dir,"state-backup.json"),true);}
            foreach(string file in new[]{"QuestRotation.exe","QuestRotation.exe.config","Microsoft.Web.WebView2.Core.dll","Microsoft.Web.WebView2.WinForms.dll","Microsoft.Web.WebView2.Wpf.dll","WebView2Loader.dll"}){
                string src=SafePackagePath(InstallDirectory,file);
                if(File.Exists(src))File.Copy(src,Path.Combine(worker,file),true);
            }
            var p=Process.Start(new ProcessStartInfo(Path.Combine(worker,"QuestRotation.exe"),"--apply-portable-update "+id+" "+Process.GetCurrentProcess().Id){UseShellExecute=false,WorkingDirectory=worker});
            if(p==null)return false;p.Dispose();return true;
        }catch(Exception ex){Debug.WriteLine(ex);return false;}
    }

    sealed class InstallRecord{public string Name;public bool Existed;}
    static void AtomicCopy(string source,string destination)
    {
        CheckNoReparse(source);CheckNoReparse(destination);Directory.CreateDirectory(Path.GetDirectoryName(destination));
        string temp=destination+".qr-"+Guid.NewGuid().ToString("N")+".tmp";
        try{File.Copy(source,temp);if(File.Exists(destination))File.Replace(temp,destination,null);else File.Move(temp,destination);}
        finally{try{File.Delete(temp);}catch{}}
    }
    static void ReplaceFiles(string target,string stage,string backup,List<string> files,List<InstallRecord> records,Action<string> beforeReplace=null)
    {
        // Backup EVERY destination before touching any existing app file.
        foreach(string name in files){
            string to=SafePackagePath(target,name);
            if(Directory.Exists(to))throw new IOException("Destination is a directory");
            bool exists=File.Exists(to);
            if(exists){string old=SafePackagePath(backup,name);Directory.CreateDirectory(Path.GetDirectoryName(old));File.Copy(to,old);}
            records.Add(new InstallRecord{Name=name,Existed=exists});
        }
        foreach(var record in records){if(beforeReplace!=null)beforeReplace(record.Name);AtomicCopy(SafePackagePath(stage,record.Name),SafePackagePath(target,record.Name));}
    }
    static void RestoreFiles(string target,string backup,List<InstallRecord> records)
    {
        foreach(var record in records.AsEnumerable().Reverse()){
            string dest=SafePackagePath(target,record.Name);
            if(record.Existed)AtomicCopy(SafePackagePath(backup,record.Name),dest);
            else if(File.Exists(dest))File.Delete(dest);
        }
    }
    static Process StartInstalled(string target,string args="")
    {
        return Process.Start(new ProcessStartInfo(SafePackagePath(target,"QuestRotation.exe"),args){UseShellExecute=false,WorkingDirectory=target});
    }
    static bool WaitForReady(Process process,string marker,string expected)
    {
        var deadline=DateTime.UtcNow.AddSeconds(55);
        while(DateTime.UtcNow<deadline){if(process.HasExited)return false;try{if(File.Exists(marker)&&File.ReadAllText(marker,Utf8)==expected)return true;}catch(IOException){}Thread.Sleep(250);}
        return false;
    }
    static int ApplyUpdateWorker(string id,int parentPid)
    {
        string dir=JobDir(id),target=null,backup=Path.Combine(dir,"backup");var records=new List<InstallRecord>();
        bool replacementStarted=false,rollbackSafe=true;Process next=null;Mutex mutex=null;bool owned=false;
        try {
            if(IsPackaged()||!Path.GetFullPath(InstallDirectory).Equals(Path.Combine(dir,"worker"),StringComparison.OrdinalIgnoreCase))throw new IOException("Invalid updater worker");
            CheckNoReparse(dir);
            var job=File.ReadAllLines(Path.Combine(dir,"job.txt"),Utf8);
            if(job.Length!=3||!ShouldOfferUpdate(job[0])||!Regex.IsMatch(job[1],@"\A[a-f0-9]{64}\z"))throw new IOException("Invalid update job");
            target=Path.GetFullPath(job[2]);CheckNoReparse(target);
            if(IsUnder(target,Data)||IsUnder(target,UpdateRoot)||IsUnder(target,Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles))||IsUnder(target,Environment.GetFolderPath(Environment.SpecialFolder.Windows)))throw new IOException("Invalid update destination");
            mutex=new Mutex(false,UpdateMutexName);try{owned=mutex.WaitOne(0);}catch(AbandonedMutexException){owned=true;}if(!owned)throw new IOException("Another update is running");
            // Do not terminate any running process. Wait specifically for the requesting app.
            try{using(var parent=Process.GetProcessById(parentPid)){
                if(!parent.HasExited&&!parent.MainModule.FileName.Equals(Path.Combine(target,"QuestRotation.exe"),StringComparison.OrdinalIgnoreCase))throw new IOException("Unexpected requesting process");
                if(!parent.WaitForExit(20000))throw new IOException("QuestRotation did not close");
            }}catch(ArgumentException){}
            ValidateExecutable(SafePackagePath(target,"QuestRotation.exe"),CurrentVersion);
            string zip=Path.Combine(dir,"package.zip"),stage=Path.Combine(dir,"payload");
            if(HashFile(zip)!=job[1])throw new IOException("Checksum mismatch");
            var files=ExtractUpdate(zip,stage);ValidateExecutable(Path.Combine(stage,"QuestRotation.exe"),job[0].Substring(1));
            // Backup stage is complete before replacement. A recovery copy remains on disk on failures.
            ReplaceFiles(target,stage,backup,files,records,_=>replacementStarted=true);
            mutex.ReleaseMutex();owned=false;
            next=StartInstalled(target,"--update-ready "+id);
            if(next==null||!WaitForReady(next,Path.Combine(dir,"ready.txt"),job[0].Substring(1))){
                if(next!=null&&!next.HasExited){next.CloseMainWindow();if(!next.WaitForExit(15000)){rollbackSafe=false;throw new IOException("New version did not close; recovery requires manual restart");}}
                throw new IOException("Updated app did not confirm startup");
            }
            // Keep the previous copy and state backup until the next maintenance operation/manual removal.
            try{File.WriteAllText(Path.Combine(dir,"success.txt"),job[0],Utf8);}catch{}
            return 0;
        }catch(Exception ex){
            Debug.WriteLine(ex);
            try {
                if(replacementStarted&&rollbackSafe){
                    if(!owned){try{owned=mutex.WaitOne(0);}catch(AbandonedMutexException){owned=true;}}
                    if(!owned)throw new IOException("Recovery lock unavailable");
                    RestoreFiles(target,backup,records);
                    mutex.ReleaseMutex();owned=false;
                    using(var old=StartInstalled(target)){}
                    MessageBox.Show("Das Update konnte nicht abgeschlossen werden. Die bisherige Version wurde wiederhergestellt.\n\n"+dir,"QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Warning);
                }else if(!replacementStarted){
                    if(owned){mutex.ReleaseMutex();owned=false;}
                    if(target!=null&&File.Exists(Path.Combine(target,"QuestRotation.exe")))using(var old=StartInstalled(target)){}
                    MessageBox.Show("Das Update konnte nicht installiert werden. Die bisherige Version bleibt erhalten.","QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Warning);
                }else throw new IOException("Automatic recovery unsafe");
            }catch{
                MessageBox.Show("Das Update wurde unterbrochen. Bitte schließe QuestRotation. Die Sicherung der Programmdateien und des Spielstands befindet sich hier:\n"+dir,"QuestRotation",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            }
            return 1;
        }finally{if(next!=null)next.Dispose();if(owned)mutex.ReleaseMutex();if(mutex!=null)mutex.Dispose();}
    }
    static void RecordUpdateStartupError(Exception error)
    {
        try{
            string dir=JobDir(updateReadyId);CheckNoReparse(dir);
            var job=File.ReadAllLines(Path.Combine(dir,"job.txt"),Utf8);
            if(job.Length==3&&job[0]=="v"+CurrentVersion&&Path.GetFullPath(job[2]).Equals(InstallDirectory,StringComparison.OrdinalIgnoreCase))
                File.WriteAllText(Path.Combine(dir,"startup-error.txt"),error.ToString(),Utf8);
        }catch{}
    }
    internal static void ConfirmUpdatedStartup()
    {
        if(updateReadyId==null)return;
        try{
            string dir=JobDir(updateReadyId);CheckNoReparse(dir);
            var job=File.ReadAllLines(Path.Combine(dir,"job.txt"),Utf8);
            if(job.Length==3&&job[0]=="v"+CurrentVersion&&Path.GetFullPath(job[2]).Equals(InstallDirectory,StringComparison.OrdinalIgnoreCase))
                File.WriteAllText(Path.Combine(dir,"ready.txt"),CurrentVersion,Utf8);
        }catch{}
    }

    static int UpdaterPackageSelfTest(string zip,string version)
    {
        string temp=Path.Combine(Path.GetTempPath(),"QR-UpdateTest-"+Guid.NewGuid().ToString("N"));
        try{
            var dest=Path.Combine(temp,"stage");var files=ExtractUpdate(zip,dest);ValidateExecutable(Path.Combine(dest,"QuestRotation.exe"),version);
            if(!files.Contains("QuestRotation.exe",StringComparer.OrdinalIgnoreCase)||IsPackaged())return 41;
            string hash=HashFile(zip),name=ZipName("v"+version);
            if(ParseChecksum(hash+"  "+name,name)!=hash)return 49;
            try{ParseChecksum(hash+"  wrong.zip",name);return 50;}catch(IOException){}
            if(!AllowedDownloadUri(new Uri("https://github.com/mkito89/quest-rotation/releases/download/v"+version+"/"+name)))return 51;
            if(AllowedPackageFile("../QuestRotation.exe")||AllowedPackageFile("C:/QuestRotation.exe")||AllowedPackageFile("state.json")||AllowedPackageFile("runtimes/win-x64/native/../WebView2Loader.dll"))return 42;
            if(AllowedDownloadUri(new Uri("https://example.com/QuestRotation.zip"))||AllowedDownloadUri(new Uri("http://github.com/mkito89/quest-rotation/releases/download/v2.4.0-beta.11/QuestRotation-Windows-2.4.0-beta.11.zip")))return 43;
            var target=Path.Combine(temp,"target");var backup=Path.Combine(temp,"backup");Directory.CreateDirectory(target);
            File.WriteAllText(Path.Combine(target,"QuestRotation.exe"),"old");File.WriteAllText(Path.Combine(target,"user-note.txt"),"keep");
            var records=new List<InstallRecord>();
            try{ReplaceFiles(target,dest,backup,new List<string>{"QuestRotation.exe","Microsoft.Web.WebView2.Core.dll"},records,fileName=>{if(fileName=="Microsoft.Web.WebView2.Core.dll")throw new IOException("simulated failure");});return 44;}catch(IOException){}
            RestoreFiles(target,backup,records);
            if(File.ReadAllText(Path.Combine(target,"QuestRotation.exe"))!="old"||File.ReadAllText(Path.Combine(target,"user-note.txt"))!="keep"||File.Exists(Path.Combine(target,"Microsoft.Web.WebView2.Core.dll")))return 45;
            var successful=new List<InstallRecord>();string secondBackup=Path.Combine(temp,"backup2");
            ReplaceFiles(target,dest,secondBackup,new List<string>{"QuestRotation.exe","Microsoft.Web.WebView2.Core.dll"},successful);
            if(HashFile(Path.Combine(target,"QuestRotation.exe"))!=HashFile(Path.Combine(dest,"QuestRotation.exe"))||File.ReadAllText(Path.Combine(secondBackup,"QuestRotation.exe"))!="old"||File.ReadAllText(Path.Combine(target,"user-note.txt"))!="keep")return 52;
            RestoreFiles(target,secondBackup,successful);
            // A real hostile ZIP entry must be rejected, not written outside staging.
            string bad=Path.Combine(temp,"bad.zip");using(var f=File.Create(bad))using(var a=new ZipArchive(f,ZipArchiveMode.Create)){using(var w=new StreamWriter(a.CreateEntry("../escape.txt").Open()))w.Write("bad");}
            try{ExtractUpdate(bad,Path.Combine(temp,"bad"));return 46;}catch(IOException){}
            if(File.Exists(Path.Combine(temp,"escape.txt")))return 47;
            return 0;
        }catch(Exception ex){Debug.WriteLine(ex);return 48;}finally{try{Directory.Delete(temp,true);}catch{}}
    }
}

