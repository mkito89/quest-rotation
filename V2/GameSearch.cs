using System;
using System.IO;
using System.Net;
using System.Text.RegularExpressions;

internal static partial class QuestRotation
{
    static bool ValidIgdbCover(string id) { return Regex.IsMatch(id??"", @"\Aco[a-z0-9]{1,30}\z", RegexOptions.CultureInvariant); }
    static void GameSearch(Stream stream, Request r)
    {
        string q;
        try {
            if(r.Body==null||r.Body.Length>2048)throw new IOException();
            q=Convert.ToString(ParseJson(Utf8.GetString(r.Body))["q"]).Trim();
            if(q.Length<2||q.Length>100||Regex.IsMatch(q,@"[\x00-\x1f\x7f]"))throw new IOException();
        }catch{Text(stream,400,"Invalid search");return;}
        var data=FetchBytes("https://quest-rotation.pages.dev/api/game-search?q="+Uri.EscapeDataString(q),128*1024,12000);
        if(data==null){Text(stream,503,"Game search unavailable");return;}
        try { ParseJson(Utf8.GetString(data)); }catch{Text(stream,503,"Game search unavailable");return;}
        Reply(stream,200,"application/json; charset=utf-8",data,"");
    }
}
