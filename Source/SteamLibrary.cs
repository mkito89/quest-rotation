using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.Win32;

internal static class SteamLibrary
{
    // Only installed app manifests and the library list are read. No Steam user files.
    internal sealed class InstalledApp
    {
        public string appid { get; set; }
        public string name { get; set; }
    }

    private sealed class VdfReader
    {
        readonly string text;
        int pos;
        public VdfReader(string input) { text=input; }
        void Skip() {
            while(pos<text.Length) {
                if(Char.IsWhiteSpace(text[pos])||text[pos]=='\uFEFF') {pos++;continue;}
                if(pos+1<text.Length&&text[pos]=='/'&&text[pos+1]=='/') {
                    while(pos<text.Length&&text[pos]!='\n')pos++;
                    continue;
                }
                break;
            }
        }
        string Token() {
            Skip();if(pos>=text.Length)return null;
            char ch=text[pos++];
            if(ch=='{'||ch=='}')return ch.ToString();
            StringBuilder sb=new StringBuilder();
            if(ch=='"') {
                while(pos<text.Length) {
                    char c=text[pos++];
                    if(c=='"')return sb.ToString();
                    if(c=='\\'&&pos<text.Length&&(text[pos]=='\\'||text[pos]=='"'))c=text[pos++];
                    sb.Append(c);
                }
                throw new FormatException("Unclosed VDF string");
            }
            sb.Append(ch);
            while(pos<text.Length&&!Char.IsWhiteSpace(text[pos])&&text[pos]!='{'&&text[pos]!='}')sb.Append(text[pos++]);
            return sb.ToString();
        }
        public Dictionary<string,object> Read(bool nested,int depth) {
            if(depth>32)throw new FormatException("VDF nesting limit");
            Dictionary<string,object> result=new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase);
            for(;;) {
                string key=Token();
                if(key==null) {if(nested)throw new FormatException("VDF incomplete");return result;}
                if(key=="}") {if(!nested)throw new FormatException("VDF extra brace");return result;}
                string value=Token();
                if(key=="{"||value==null||value=="}")throw new FormatException("VDF invalid entry");
                result[key]=value=="{"?(object)Read(true,depth+1):value;
            }
        }
    }

    internal static Dictionary<string,object> ParseVdf(string text) {return new VdfReader(text).Read(false,0);}
    static Dictionary<string,object> Node(Dictionary<string,object> d,string key) {
        object value;return d!=null&&d.TryGetValue(key,out value)?value as Dictionary<string,object>:null;
    }
    static string Value(Dictionary<string,object> d,string key) {
        object value;return d!=null&&d.TryGetValue(key,out value)?value as string:null;
    }
    static Dictionary<string,object> ReadFile(string path,int maxBytes) {
        FileInfo info=new FileInfo(path);
        if(!info.Exists||info.Length>maxBytes)throw new IOException("VDF missing or too large");
        using(FileStream fs=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.ReadWrite|FileShare.Delete)) {
            if(fs.Length>maxBytes)throw new IOException("VDF too large");
            using(StreamReader reader=new StreamReader(fs,Encoding.UTF8,true)) {
                char[] buf=new char[4096];int read;StringBuilder content=new StringBuilder();
                while((read=reader.Read(buf,0,buf.Length))>0){if(content.Length+read>maxBytes)throw new IOException("VDF too large");content.Append(buf,0,read);}
                return ParseVdf(content.ToString());
            }
        }
    }
    internal static bool ValidId(string id) {
        uint n;return id!=null&&Regex.IsMatch(id,@"^[1-9][0-9]{0,9}$")&&UInt32.TryParse(id,NumberStyles.None,CultureInfo.InvariantCulture,out n)&&n>0;
    }
    internal static InstalledApp ParseManifest(string filename,Dictionary<string,object> root) {
        Match file=Regex.Match(filename,@"^appmanifest_([1-9][0-9]{0,9})\.acf$",RegexOptions.IgnoreCase);
        var app=Node(root,"AppState");string id=Value(app,"appid"),name=Value(app,"name");
        uint flags;
        if(!file.Success||!ValidId(id)||file.Groups[1].Value!=id||id=="228980"||
            String.IsNullOrWhiteSpace(name)||!UInt32.TryParse(Value(app,"StateFlags"),out flags)||(flags&4)==0)return null;
        name=Regex.Replace(name.Trim(),@"[\x00-\x1F\x7F]"," ");
        if(name.Length>160)name=name.Substring(0,160);
        return new InstalledApp{appid=id,name=name};
    }
    static string LocalPath(string p) {
        try {
            if(String.IsNullOrWhiteSpace(p)||!Regex.IsMatch(p,@"^[A-Za-z]:[\\/]"))return null;
            string full=Path.GetFullPath(p);
            if(new DriveInfo(Path.GetPathRoot(full)).DriveType==DriveType.Network)return null;
            return full;
        }catch{return null;}
    }
    static void AddRoot(List<string> roots,string value) {
        string p=LocalPath(value);if(p==null||roots.Count>=128)return;
        if(!Directory.Exists(p))return;
        if(!roots.Exists(x=>String.Equals(x,p,StringComparison.OrdinalIgnoreCase)))roots.Add(p);
    }
    static void RegistryRoot(List<string> roots,RegistryKey key,string path,string field) {
        try{using(RegistryKey k=key.OpenSubKey(path,false)){if(k!=null)AddRoot(roots,k.GetValue(field) as string);}}catch{}
    }
    internal static List<InstalledApp> Scan(out bool found) {
        List<string> roots=new List<string>();
        RegistryRoot(roots,Registry.CurrentUser,@"Software\Valve\Steam","SteamPath");
        RegistryRoot(roots,Registry.LocalMachine,@"SOFTWARE\WOW6432Node\Valve\Steam","InstallPath");
        RegistryRoot(roots,Registry.LocalMachine,@"SOFTWARE\Valve\Steam","InstallPath");
        AddRoot(roots,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),"Steam"));
        AddRoot(roots,Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"Steam"));
        roots.RemoveAll(p=>!File.Exists(Path.Combine(p,"steam.exe")));
        found=roots.Count>0;
        foreach(string root in roots.ToArray()) {
            try {
                var folders=Node(ReadFile(Path.Combine(root,"steamapps","libraryfolders.vdf"),4*1024*1024),"libraryfolders");
                if(folders==null)continue;
                foreach(var e in folders) {
                    uint i;if(!UInt32.TryParse(e.Key,out i))continue;
                    var obj=e.Value as Dictionary<string,object>;
                    AddRoot(roots,obj==null?e.Value as string:Value(obj,"path"));
                }
            }catch{}
        }
        var apps=new Dictionary<string,InstalledApp>();
        int seen=0;
        foreach(string root in roots) {
            try {
                string dir=Path.Combine(root,"steamapps");
                if(!Directory.Exists(dir))continue;
                foreach(string file in Directory.EnumerateFiles(dir,"appmanifest_*.acf",SearchOption.TopDirectoryOnly)){
                    if(++seen>10000)break;
                    try{
                        var app=ParseManifest(Path.GetFileName(file),ReadFile(file,256*1024));
                        if(app!=null)apps[app.appid]=app;
                    }catch{}
                }
            }catch{}
            if(seen>10000)break;
        }
        var result=new List<InstalledApp>(apps.Values);
        result.Sort((a,b)=>StringComparer.CurrentCultureIgnoreCase.Compare(a.name,b.name));
        return result;
    }
}
