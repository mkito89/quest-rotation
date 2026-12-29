using System;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Threading;
using System.Linq;

internal static partial class QuestRotation
{
    static readonly object CoverLock = new object(), ObsLock = new object();
    static readonly Dictionary<string,DateTime> CoverFailures = new Dictionary<string,DateTime>();
    static readonly HashSet<string> CoverPending = new HashSet<string>();
    static readonly SemaphoreSlim CoverSlots = new SemaphoreSlim(3,3);
    static string obsKey, obsPage;
    static readonly Lazy<string> ObsLogo = new Lazy<string>(() => {
        using(var input=System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream("brand-mark.png"))
        using(var output=new MemoryStream()){input.CopyTo(output);return Convert.ToBase64String(output.ToArray());}
    });
    const int ImageLimit = 1024*1024;
    static byte[] FetchBytes(string url,int max,int timeout)
    {
        try {
            var req=(HttpWebRequest)WebRequest.Create(url);
            req.Method="GET";req.AllowAutoRedirect=false;req.Timeout=timeout;req.ReadWriteTimeout=timeout;
            req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
            req.UserAgent="QuestRotation/2.4 (local desktop)";
            using(var res=(HttpWebResponse)req.GetResponse()) {
                if(res.StatusCode!=HttpStatusCode.OK||res.ContentLength>max)return null;
                using(var input=res.GetResponseStream())using(var output=new MemoryStream()) {
                    byte[] buf=new byte[8192];int n;while((n=input.Read(buf,0,buf.Length))>0){if(output.Length+n>max)return null;output.Write(buf,0,n);}return output.ToArray();
                }
            }
        }catch{return null;}
    }
    static string ImageType(byte[] b)
    {
        if(b==null||b.Length<12||b.Length>ImageLimit)return null;
        if(b[0]==255&&b[1]==216&&b[2]==255)return "image/jpeg";
        if(b[0]==137&&b[1]==80&&b[2]==78&&b[3]==71&&b[4]==13&&b[5]==10&&b[6]==26&&b[7]==10)return "image/png";
        return null;
    }
    static bool CoverUrl(string raw,string id)
    {
        Uri u;if(!Uri.TryCreate(raw,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!=""||u.Fragment!="")return false;
        if(!new[]{"cdn.cloudflare.steamstatic.com","cdn.akamai.steamstatic.com","shared.cloudflare.steamstatic.com","shared.akamai.steamstatic.com","store.akamai.steamstatic.com","store.cloudflare.steamstatic.com"}.Contains(u.Host))return false;
        return Regex.IsMatch(u.AbsolutePath,@"^/(?:store_item_assets/)?steam/apps/"+Regex.Escape(id)+@"/(?:[a-zA-Z0-9_-]+/)?(?:header|library_hero|capsule_616x353|library_600x900)\.(?:jpg|jpeg|png)$",RegexOptions.CultureInvariant);
    }
    static byte[] CoverFetch(string id)
    {
        var candidates=new List<string>();
        var metadata=FetchBytes("https://store.steampowered.com/api/appdetails/?appids="+id+"&l=english",1024*1024,3500);
        if(metadata!=null)try{
            var payload=ParseJson(Utf8.GetString(metadata));var entry=payload[id] as Dictionary<string,object>;var data=entry["data"] as Dictionary<string,object>;
            foreach(var field in new[]{"header_image","capsule_image","capsule_imagev5"}){object v;if(data.TryGetValue(field,out v)&&v is string&&CoverUrl((string)v,id))candidates.Add((string)v);}
        }catch{}
        foreach(var host in new[]{"shared.cloudflare.steamstatic.com","cdn.cloudflare.steamstatic.com","cdn.akamai.steamstatic.com"})
            candidates.Add("https://"+host+(host.StartsWith("shared.")?"/store_item_assets/steam/apps/":"/steam/apps/")+id+"/header.jpg");
        foreach(var url in candidates.Distinct().Take(5)){
            if(!CoverUrl(url,id))continue;var bytes=FetchBytes(url,ImageLimit,3000);if(ImageType(bytes)!=null)return bytes;
        }
        return null;
    }
    static void Cover(Stream stream,Request r)
    {
        string id=r.Path.Substring("/api/cover/".Length);bool igdb=id.StartsWith("igdb-")&&ValidIgdbCover(id.Substring(5));if(!igdb&&!SteamLibrary.ValidId(id)){Text(stream,400,"Invalid app ID");return;}
        string folder=Path.Combine(Data,"Covers"),file=Path.Combine(folder,id+".img");byte[] body=null;
        try{if(File.Exists(file)&&new FileInfo(file).Length<=ImageLimit)body=File.ReadAllBytes(file);}catch{}
        if(ImageType(body)!=null){Reply(stream,200,ImageType(body),body,"");return;}
        if(r.Query!="online=1"){Text(stream,404,"No cached cover");return;}
        lock(CoverLock){DateTime until;if(CoverFailures.TryGetValue(id,out until)&&until>DateTime.UtcNow){Text(stream,404,"Cover unavailable");return;}if(CoverPending.Contains(id)){Text(stream,404,"Cover pending");return;}CoverPending.Add(id);}
        bool slot=false;
        try {
            slot=CoverSlots.Wait(6000);if(!slot){Text(stream,404,"Cover busy");return;}
            body=igdb?FetchBytes("https://images.igdb.com/igdb/image/upload/t_cover_big/"+id.Substring(5)+".jpg",ImageLimit,5000):CoverFetch(id);
            if(ImageType(body)==null){lock(CoverLock){if(CoverFailures.Count>1000)CoverFailures.Clear();CoverFailures[id]=DateTime.UtcNow.AddMinutes(10);}Text(stream,404,"Cover unavailable");return;}
            try{lock(CoverLock){Directory.CreateDirectory(folder);File.WriteAllBytes(file,body);foreach(var old in new DirectoryInfo(folder).GetFiles("*.img").OrderByDescending(x=>x.LastWriteTimeUtc).Skip(256))try{old.Delete();}catch{}}}catch{}
            Reply(stream,200,ImageType(body),body,"");
        }finally{if(slot)CoverSlots.Release();lock(CoverLock)CoverPending.Remove(id);}
    }
    static readonly Regex ReleaseTag=new Regex(@"^v(\d{1,4})\.(\d{1,4})\.(\d{1,4})(?:-beta\.(\d{1,4}))?$",RegexOptions.CultureInvariant);
    static long ReleaseOrder(string tag)
    {
        var m=ReleaseTag.Match(tag??"");if(!m.Success)return -1;
        return long.Parse(m.Groups[1].Value)*1000000000000L+long.Parse(m.Groups[2].Value)*100000000L+long.Parse(m.Groups[3].Value)*10000L+(m.Groups[4].Success?long.Parse(m.Groups[4].Value):9999L);
    }
    static bool ShouldOfferUpdate(string tag){return ReleaseOrder(tag)>ReleaseOrder("v"+CurrentVersion);}
    static bool TryLatestRelease(out string latest,out bool checksum)
    {
        latest=null;checksum=false;
        var bytes=FetchBytes("https://api.github.com/repos/mkito89/quest-rotation/releases?per_page=20",2*1024*1024,6000);
        if(bytes==null)return false;
        try{
            object[] releases;lock(Json)releases=Json.DeserializeObject(Utf8.GetString(bytes)) as object[];
            long best=-1;
            foreach(object obj in releases){var item=obj as Dictionary<string,object>;if(item==null||Convert.ToBoolean(item["draft"]))continue;
                string tag=Convert.ToString(item["tag_name"]);long order=ReleaseOrder(tag);if(order<=best)continue;
                var assets=item["assets"] as object[];
                if(assets==null)continue;
                Func<string,bool> has=name=>assets.Any(x=>{var a=x as Dictionary<string,object>;return a!=null&&Convert.ToString(a["name"])==name&&Convert.ToString(a["state"])=="uploaded";});
                if(!has(ZipName(tag)))continue;
                best=order;latest=tag;checksum=has(ZipName(tag)+".sha256");
            }
            return latest!=null;
        }catch{return false;}
    }
    static void UpdateCheck(Stream stream)
    {
        string json;
        if(IsPackaged()){
            lock(Json)json=Json.Serialize(new{store=true,available=false,current=CurrentVersion});
        }else{
            string latest;bool checksum;if(!TryLatestRelease(out latest,out checksum)){Text(stream,502,"Update source unavailable");return;}
            lock(Json)json=Json.Serialize(new{tag=latest,available=ShouldOfferUpdate(latest),current=CurrentVersion,integrated=checksum&&CanPortableUpdate()});
        }
        Reply(stream,200,"application/json; charset=utf-8",Utf8.GetBytes(json),"");
    }
    // Fixed source; no parameter, redirects or execution of downloaded content.
    static void CatalogCheck(Stream stream)
    {
        var bytes=FetchBytes("https://raw.githubusercontent.com/mkito89/quest-rotation/develop/v2/V2/catalog/challenges.json",1500000,6000);
        if(bytes==null){Text(stream,502,"Catalog unavailable");return;}
        Reply(stream,200,"application/json; charset=utf-8",bytes,"");
    }
    static string ObsToken()
    {
        if(obsKey!=null)return obsKey;
        string path=Path.Combine(Data,"obs-token.txt");try{var old=File.ReadAllText(path).Trim();if(Regex.IsMatch(old,"^[a-f0-9]{64}$"))return obsKey=old;}catch{}
        byte[] rnd=new byte[32];using(var gen=new System.Security.Cryptography.RNGCryptoServiceProvider())gen.GetBytes(rnd);
        obsKey=BitConverter.ToString(rnd).Replace("-","").ToLowerInvariant();try{File.WriteAllText(path,obsKey,Utf8);}catch{}return obsKey;
    }
    static string SafeObsText(object value,int length){string s=Convert.ToString(value)??"";return WebUtility.HtmlEncode(s.Substring(0,Math.Min(length,s.Length)));}
    static void ObsUpdate(Stream stream,Request r)
    {
        if(r.Body.Length>16384){Text(stream,400,"Snapshot too large");return;}
        try{
            var data=ParseJson(Utf8.GetString(r.Body));lock(ObsLock){
                if(!Convert.ToBoolean(data["enabled"])){obsPage=null;Reply(stream,204,"text/plain",new byte[0],"");return;}
                var b=new StringBuilder("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta http-equiv=refresh content=4><title>QuestRotation OBS</title><style>body{margin:0;background:transparent;color:#e9eeed;font:18px Segoe UI,sans-serif}.card{background:#121c19ed;border:1px solid #456551;border-radius:14px;padding:18px}h1{font-size:20px;margin:0;color:#e9eeed;display:flex;align-items:center;gap:8px}h1 img{width:30px;height:30px}h1 .wordmark{color:#e9eeed}h1 .wordmark span{color:#BFFD63}p{margin:8px 0;color:#b6f578;font-weight:600}.row{display:flex;gap:12px;padding:8px 0;border-top:1px solid #35443b}.done{color:#b6f578}small{color:#aab8b2}</style><main class=card><h1><img alt='' src='data:image/png;base64,");
                b.Append(ObsLogo.Value).Append("'><span class=wordmark>Quest<span>Rotation</span></span></h1><p>");
                b.Append(SafeObsText(data["summary"],100)).Append("</p>");
                var rows=data["rows"] as object[];if(rows!=null)foreach(var row in rows.Take(10)){var x=row as Dictionary<string,object>;if(x==null)continue;b.Append("<div class=row><b>").Append(Convert.ToBoolean(x["done"])?"✓":(x.ContainsKey("nextTime")&&Convert.ToBoolean(x["nextTime"]))?"↗":"○").Append("</b><div>").Append(SafeObsText(x["game"],100)).Append("<br><small>").Append(SafeObsText(x["title"],160));if(x.ContainsKey("nextTime")&&Convert.ToBoolean(x["nextTime"])&&x.ContainsKey("nextTimeLabel"))b.Append(" · ").Append(SafeObsText(x["nextTimeLabel"],40));b.Append("</small></div></div>");}
                b.Append("</main>");obsPage=b.ToString();bool temporary=!preferredAvailable;var url="http://"+(temporary?Host:PreferredHost)+"/obs/"+ObsToken();
                string json;lock(Json)json=Json.Serialize(new{url=url,temporary=temporary});Reply(stream,200,"application/json; charset=utf-8",Utf8.GetBytes(json),"");
            }
        }catch{Text(stream,400,"Invalid snapshot");}
    }
    static int FeatureSelfTest()
    {
        if(!CoverUrl("https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/730/abcdef/header.jpg","730"))return 1;
        if(CoverUrl("https://cdn.cloudflare.steamstatic.com/steam/apps/731/header.jpg","730")||CoverUrl("https://example.com/steam/apps/730/header.jpg","730"))return 2;
        if(ImageType(new byte[12])!=null||ImageType(new byte[]{255,216,255,0,0,0,0,0,0,0,0,0})!="image/jpeg")return 3;
        if(ReleaseOrder("v2.3.0-beta.1")<=ReleaseOrder("v2.0.0-beta.4")||ReleaseOrder("v2.3.0")<=ReleaseOrder("v2.3.0-beta.1")||ReleaseOrder("invalid")!=-1)return 4;
        if(ReleaseOrder("v2.4.0-beta.10")<=ReleaseOrder("v2.4.0-beta.9"))return 6;
        if(SafeObsText("<script>",100)!="&lt;script&gt;")return 5;
        return 0;
    }
    static bool ObsRead(Stream stream,Request r)
    {
        if(!r.Path.StartsWith("/obs/"))return false;
        lock(ObsLock){if(r.Method!="GET"||obsPage==null||obsKey==null||r.Path!="/obs/"+obsKey){Text(stream,404,"OBS source disabled");return true;}Reply(stream,200,"text/html; charset=utf-8",Utf8.GetBytes(obsPage),"");return true;}
    }
}



