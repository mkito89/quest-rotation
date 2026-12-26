using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using Microsoft.Win32;

internal static class PlatformLibrary
{
    // Bounded, read-only local discovery. No account data, process inspection, execution or network.
    internal static readonly string[] Supported = {"epic","gog","ea","ubisoft","battlenet","riot"};
    internal sealed class Entry { public string name {get;set;} }
    static string Value(RegistryKey k,string name) { return Convert.ToString(k.GetValue(name,"",RegistryValueOptions.DoNotExpandEnvironmentNames)); }
    static string Value(Dictionary<string,object> d,string name) { object v; return d.TryGetValue(name,out v)?Convert.ToString(v):""; }
    static bool Flag(Dictionary<string,object> d,string name,bool fallback=false) { object v;return d.TryGetValue(name,out v)&&v is bool?(bool)v:fallback; }
    static bool ExistingLocalFolder(string path)
    {
        try {
            if(String.IsNullOrWhiteSpace(path)||path.Length>1024||!Path.IsPathRooted(path)||path.StartsWith(@"\\"))return false;
            string root=Path.GetPathRoot(path);if(String.IsNullOrEmpty(root)||root.Length!=3||root[1]!=':')return false;
            return new DriveInfo(root).DriveType==DriveType.Fixed&&Directory.Exists(path);
        } catch {return false;}
    }
    static bool ValidName(string name) {return !String.IsNullOrWhiteSpace(name)&&name.Trim().Length<=160&&!name.Any(Char.IsControl);}
    static void Add(List<Entry> result,string name) {if(ValidName(name)&&result.Count<1000&&!result.Exists(e=>String.Equals(e.name,name.Trim(),StringComparison.OrdinalIgnoreCase)))result.Add(new Entry{name=name.Trim()});}
    // Epic's local installed-game manifests; exclude tools, add-ons and incomplete installs.
    internal static string EpicName(string json,Func<string,bool> directoryExists,Func<string,bool> fileExists)
    {
        try {
            var d=new JavaScriptSerializer {MaxJsonLength=1024*1024,RecursionLimit=32}.Deserialize<Dictionary<string,object>>(json);
            if(d==null||!Flag(d,"bIsApplication")||Flag(d,"bIsIncompleteInstall")||Flag(d,"bIsDLC"))return null;
            string name=Value(d,"DisplayName"),folder=Value(d,"InstallLocation"),exe=Value(d,"LaunchExecutable");
            if(!ValidName(name)||name.StartsWith("Unreal Engine",StringComparison.OrdinalIgnoreCase)||name.Equals("Epic Games Launcher",StringComparison.OrdinalIgnoreCase)||!directoryExists(folder)||String.IsNullOrWhiteSpace(exe)||Path.IsPathRooted(exe))return null;
            string root=Path.GetFullPath(folder).TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar)+Path.DirectorySeparatorChar;
            string full=Path.GetFullPath(Path.Combine(root,exe));if(!full.StartsWith(root,StringComparison.OrdinalIgnoreCase)||!full.EndsWith(".exe",StringComparison.OrdinalIgnoreCase)||!fileExists(full))return null;
            return name.Trim();
        }catch{return null;}
    }
    static void Epic(List<Entry> result)
    {
        string path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData),"Epic","EpicGamesLauncher","Data","Manifests");
        if(!Directory.Exists(path))return;
        foreach(string file in Directory.EnumerateFiles(path,"*.item").Take(1200))try {
            if(file.EndsWith(".pending.item",StringComparison.OrdinalIgnoreCase)||file.EndsWith(".returned.item",StringComparison.OrdinalIgnoreCase))continue;
            if(new FileInfo(file).Length>1024*1024)continue;Add(result,EpicName(File.ReadAllText(file),ExistingLocalFolder,File.Exists));
        }catch{}
    }
    static void GOG(RegistryKey root,List<Entry> result)
    {
        using(var key=root.OpenSubKey(@"SOFTWARE\GOG.com\Games")) {
            if(key==null)return;
            foreach(string id in key.GetSubKeyNames().Take(1200))try{using(var game=key.OpenSubKey(id)){
                if(game==null||!ExistingLocalFolder(Value(game,"path")))continue;
                string name=Value(game,"gameName");if(String.IsNullOrWhiteSpace(name))name=Value(game,"name");Add(result,name);
            }}catch{}
        }
    }
    // Publisher records are suggestions, not ownership verification. Strict game-title lists
    // for Riot/Blizzard; EA/Ubisoft require launcher-specific installation path/key evidence.
    internal static bool MatchesRegisteredGame(string platform,string name,string publisher,string folder,string key)
    {
        if(!ValidName(name))return false;
        string n=name.Trim().ToLowerInvariant(),p=(publisher??"").Trim().ToLowerInvariant(),f=(folder??"").ToLowerInvariant(),k=(key??"").ToLowerInvariant();
        if(k.StartsWith("steam app")||k.StartsWith("epicgames-")||f.Contains(@"\steamapps\")||f.Contains(@"\epic games\")||f.Contains(@"\gog games\"))return false;
        if(n.Contains("launcher")||n.Contains("anti-cheat")||n.Contains("anticheat")||n.Contains("vanguard")||n.Contains("redistributable")||n.Contains("sdk")||n.Contains("runtime")||n.Contains("overlay")||n.Contains("installer")||n.Contains("updater")||n.Contains("support")||n.Contains("dedicated server"))return false;
        if(platform=="riot")return p.StartsWith("riot games")&&new[]{"league of legends","valorant","teamfight tactics","legends of runeterra","2xko"}.Contains(n);
        if(platform=="battlenet")return (p.StartsWith("blizzard entertainment")||p.StartsWith("activision"))&&new[]{"world of warcraft","world of warcraft classic","hearthstone","diablo iii","diablo iv","diablo ii: resurrected","overwatch","overwatch 2","starcraft","starcraft ii","heroes of the storm","warcraft iii: reforged","call of duty"}.Any(x=>n==x||n.StartsWith(x+": ")||n.StartsWith(x+" - "));
        if(platform=="ea"){
            if(n=="ea app"||n=="ea desktop"||n=="origin"||n=="ea download manager"||n.StartsWith("ea app ")||n.StartsWith("origin "))return false;
            return (p.StartsWith("electronic arts")||p=="ea swiss sarl"||p=="ea")&&(f.Contains(@"\ea games\")||f.Contains(@"\origin games\")||k.StartsWith("origin "));
        }
        if(platform=="ubisoft"){
            if(n=="uplay"||n.StartsWith("ubisoft connect")||n.StartsWith("ubisoft game")||n.StartsWith("uplay "))return false;
            return p.StartsWith("ubisoft")&&(f.Contains(@"\ubisoft game launcher\games\")||f.Contains(@"\ubisoft connect\games\")||k.StartsWith("uplay install"));
        }
        return false;
    }
    static void Registered(RegistryKey root,string platform,List<Entry> result)
    {
        using(var key=root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall")){
            if(key==null)return;
            foreach(string id in key.GetSubKeyNames().Take(4000))try{using(var game=key.OpenSubKey(id)){
                if(game==null||Convert.ToString(game.GetValue("SystemComponent","0"))=="1"||!String.IsNullOrEmpty(Value(game,"ParentKeyName")))continue;
                string name=Value(game,"DisplayName"),folder=Value(game,"InstallLocation");
                if(MatchesRegisteredGame(platform,name,Value(game,"Publisher"),folder,id)&&ExistingLocalFolder(folder)){
                    // TFT is also playable through the League client, not a separate Windows installation.
                    Add(result,name);if(platform=="riot"&&name.Equals("League of Legends",StringComparison.OrdinalIgnoreCase))Add(result,"Teamfight Tactics");
                }
            }}catch{}
        }
    }
    internal static int SelfTest()
    {
        try {
            var json=new JavaScriptSerializer();
            var fields=new Dictionary<string,object>{{"DisplayName","Example Game"},{"InstallLocation",@"C:\Games\Example"},{"LaunchExecutable",@"bin\game.exe"},{"bIsApplication",true}};
            Func<string,bool> yes=p=>true;
            if(EpicName(json.Serialize(fields),yes,yes)!="Example Game")return 1;
            fields["bIsIncompleteInstall"]=true;if(EpicName(json.Serialize(fields),yes,yes)!=null)return 2;
            fields["bIsIncompleteInstall"]=false;fields["LaunchExecutable"]=@"..\outside.exe";if(EpicName(json.Serialize(fields),yes,yes)!=null)return 3;
            fields["LaunchExecutable"]=@"bin\game.exe";fields["bIsDLC"]=true;if(EpicName(json.Serialize(fields),yes,yes)!=null)return 4;
            if(!MatchesRegisteredGame("ea","Example Game","Electronic Arts",@"C:\EA Games\Example","EA-example"))return 5;
            if(MatchesRegisteredGame("ea","EA app","Electronic Arts",@"C:\EA Games\EA app","EA app"))return 6;
            if(MatchesRegisteredGame("battlenet","Diablo IV","Blizzard Entertainment",@"C:\Steam\steamapps\common\Diablo IV","Steam App 2344520"))return 7;
            if(!MatchesRegisteredGame("riot","League of Legends","Riot Games, Inc.",@"C:\Riot Games\League of Legends","League of Legends"))return 8;
            if(MatchesRegisteredGame("riot","Riot Client","Riot Games, Inc.",@"C:\Riot Games\Riot Client","Riot Client"))return 9;
            if(Scan("../bad").Count!=0)return 10;
            return 0;
        }catch{return 11;}
    }
    internal static List<Entry> Scan(string platform)
    {
        var result=new List<Entry>();if(!Supported.Contains(platform))return result;
        if(platform=="epic"){try{Epic(result);}catch{}}
        else foreach(var hive in new[]{RegistryHive.LocalMachine,RegistryHive.CurrentUser})
            foreach(var view in new[]{RegistryView.Registry64,RegistryView.Registry32})try{
                using(var root=RegistryKey.OpenBaseKey(hive,view)){
                    if(platform=="gog")GOG(root,result);else Registered(root,platform,result);
                }
            }catch{}
        return result.OrderBy(x=>x.name,StringComparer.CurrentCultureIgnoreCase).ToList();
    }
}
