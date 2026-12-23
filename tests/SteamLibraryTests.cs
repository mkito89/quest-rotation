using System;
using System.Collections.Generic;
internal static class SteamLibraryTests {
 static void Check(bool success,string label) {if(!success)throw new Exception("FAIL: "+label);}
 static int Main() {
  var manifest=SteamLibrary.ParseVdf("\"AppState\" { \"appid\" \"730\" \"name\" \"Counter-Strike 2\" \"StateFlags\" \"4\" }");
  var app=SteamLibrary.ParseManifest("appmanifest_730.acf",manifest);
  Check(app!=null&&app.appid=="730"&&app.name=="Counter-Strike 2","valid installed app");
  Check(SteamLibrary.ParseManifest("appmanifest_731.acf",manifest)==null,"manifest ID mismatch");
  Check(SteamLibrary.ParseManifest("appmanifest_730.acf",SteamLibrary.ParseVdf("\"AppState\" { \"appid\" \"730\" \"name\" \"CS\" \"StateFlags\" \"2\" }"))==null,"not installed");
  Check(SteamLibrary.ParseManifest("appmanifest_228980.acf",SteamLibrary.ParseVdf("\"AppState\" { \"appid\" \"228980\" \"name\" \"Redistributables\" \"StateFlags\" \"4\" }"))==null,"skip redistributables");
  var folders=SteamLibrary.ParseVdf("// comment\n\"libraryfolders\" { \"0\" { \"path\" \"D:\\\\Games\\\\Steam\" } \"1\" \"E:\\\\SteamLibrary\" }");
  var libs=(Dictionary<string,object>)folders["libraryfolders"];
  Check((string)((Dictionary<string,object>)libs["0"])["path"]==@"D:\Games\Steam","escaped modern path");
  Check((string)libs["1"]==@"E:\SteamLibrary","legacy path");
  Check(SteamLibrary.ValidId("4294967295")&&!SteamLibrary.ValidId("4294967296")&&!SteamLibrary.ValidId("730/../../../cmd")&&!SteamLibrary.ValidId("0"),"validated IDs");
  try {SteamLibrary.ParseVdf("\"AppState\" { \"name\" \"bad");throw new Exception("malformed file accepted");}catch(FormatException){}
  Console.WriteLine("Steam library fixture tests passed.");return 0;
 }
}
