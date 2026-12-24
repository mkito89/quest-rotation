// QuestRotation: serverless Discord interactions + optional release and community announcements.
// Public Discord application identifiers; no bot token needed for cloud runtime.
const APP = "1585348796064211096";
const GUILD = "1585332415637885041";
const PUBLIC_KEY = "fcad7856d7ced0346d4e7e0e1941777b15e8ac2087b27a7eb90fc3b4234248c5";
const REPO = "https://github.com/mkito89/quest-rotation";
const SITE = "https://quest-rotation.pages.dev/";
const NEWS = "https://raw.githubusercontent.com/mkito89/quest-rotation/main/discord-bot/cloud/announcements.json";
const GH = "https://api.github.com/repos/mkito89/quest-rotation/releases?per_page=30";
const STEAM = "https://api.steampowered.com/ISteamChartsService/GetGamesByConcurrentPlayers/v1/";
const CHARTS = "https://store.steampowered.com/charts/mostplayed";
const STEAMDB = "https://steamdb.info/charts/";
const headers = {"content-type": "application/json; charset=utf-8", "cache-control": "no-store"};
const noMentions = {parse: []};
const enc = new TextEncoder();
const json = (body, status=200) => new Response(JSON.stringify(body), {status, headers});
const msg = (content, extra={}) => ({content, allowed_mentions:noMentions, flags:64, ...extra});
const response = (content, extra={}) => json({type:4,data:msg(content, extra)});
const linkButton = (label,url) => ({type:2,style:5,label,url});
const links = (...buttons) => ({components:[{type:1,components:buttons}]});
function hex(v,n) {
  if(typeof v!=="string" || v.length!==n*2 || !/^[a-f0-9]+$/i.test(v)) return null;
  const bytes=new Uint8Array(n);
  for(let i=0;i<n;i++) bytes[i]=parseInt(v.slice(i*2,i*2+2),16);
  return bytes;
}
export async function verify(raw,signature,timestamp,key=PUBLIC_KEY,now=Date.now()) {
  if(!/^\d{10}$/.test(timestamp||"") || Math.abs(now-Number(timestamp)*1000)>300000) return false;
  const sig=hex(signature,64), pub=hex(key,32);
  if(!sig||!pub) return false;
  try {
    const imported=await crypto.subtle.importKey("raw",pub,{name:"Ed25519"},false,["verify"]);
    const prefix=enc.encode(timestamp);
    const signed=new Uint8Array(prefix.length+raw.length);
    signed.set(prefix);signed.set(raw,prefix.length);
    return await crypto.subtle.verify("Ed25519",imported,sig,signed);
  } catch {return false;}
}
const clean = v => String(v??"").replace(/[\r\n\x00-\x1f\x7f]/g," ").replace(/[@<>`*_~|\[\]\\]/g,"").trim().slice(0,100);
const opt = (i,name) => i.data?.options?.find(o=>o.name===name)?.value;
const de = i => String(i.locale||"").startsWith("de");
const challengeList = {
  any:[
    ["Spiele eine Runde mit einem ungewohnten Spielstil.","Play a round using an unfamiliar playstyle."],
    ["Entdecke einen Bereich, den du bisher ignoriert hast.","Explore an area you usually ignore."],
    ["Versuche ein kleines Ziel ohne deine gewohnte Ausrüstung.","Try a small goal without your usual equipment."],
    ["Probiere eine Mechanik aus, die du selten nutzt.","Try a mechanic you rarely use."]],
  shooter:[
    ["Spiele eine ungewohnte Rolle oder Ausrüstung, ohne dein Team absichtlich zu benachteiligen.","Try a different role or loadout without deliberately hindering teammates."],
    ["Spiele eine Runde mit Fokus auf Kommunikation und Unterstützung.","Play one round focused on communication and support."],
    ["Übe eine Technik in einem Trainings- oder Casual-Modus.","Practice one technique in training or casual mode."]],
  rpg:[
    ["Verbessere ein Ausrüstungsteil oder probiere eine alternative Fähigkeit.","Upgrade one gear item or try an alternate skill."],
    ["Schließe eine kleine Nebenquest ab.","Complete one small side quest."],
    ["Teste eine bisher ungenutzte Route oder Begegnung.","Try a route or encounter you have not used before."]],
  strategy:[
    ["Probiere eine alternative Startstrategie in einer lockeren Partie.","Try a different opening in a casual match."],
    ["Analysiere nach einer Partie eine Entscheidung, die du ändern würdest.","Review one decision you would change after a match."]],
  racing:[
    ["Fahre eine Strecke mit einem ungewohnten Fahrzeug.","Drive a track using an unfamiliar vehicle."],
    ["Versuche eine saubere Runde, statt auf Bestzeit zu fahren.","Aim for one clean lap instead of a record."]]
};
function challenge(i) {
  const genre=opt(i,"genre"), pool=Object.hasOwn(challengeList,genre)?challengeList[genre]:challengeList.any;
  const item=pool[Math.floor(Math.random()*pool.length)], game=clean(opt(i,"game"));
  const text=de(i)?item[0]:item[1];
  return response("✦ **"+(de(i)?"Deine Challenge":"Your challenge")+(game?" · "+game:"")+"**\n"+text+"\n\n"+(de(i)?"Ein freiwilliges Ziel, kein Pflichtprogramm.":"An optional goal, never homework."));
}
async function fetchJSON(url,timeout=5000) {
  const result=await fetch(url,{headers:{"user-agent":"QuestRotationCommunity/2.0","accept":"application/json"},signal:AbortSignal.timeout(timeout),redirect:"error"});
  if(!result.ok) throw Error("Upstream unavailable");
  return result.json();
}
export function pickRelease(releases) {
  if(!Array.isArray(releases))return null;
  return releases.filter(r=>!r.draft && /^v\d+\.\d+\.\d+(?:-beta\.\d+)?$/.test(r.tag_name||"") &&
    Number.isFinite(Date.parse(r.published_at)) && Array.isArray(r.assets) &&
    r.assets.some(a=>/^QuestRotation-Windows-.*\.zip$/.test(a.name||"")))
    .sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at))[0]||null;
}
export function parseSteam(payload) {
  const root=payload?.response||payload, raw=root?.ranks||root?.games||root?.items;
  if(!Array.isArray(raw)) throw Error("Invalid chart");
  const rows=raw.map(r=>({rank:Number(r.rank),id:String(r.appid||r.app_id||r.item?.appid||""),
    name:clean(r.item?.name||r.store_item?.name||r.name),
    count:Number(r.concurrent_in_game??r.concurrent_players??r.player_count??NaN)}))
    .sort((a,b)=>a.rank-b.rank).slice(0,5);
  if(rows.length!==5 || rows.some((r,i)=>r.rank!==i+1 || !/^\d{1,10}$/.test(r.id)||Number(r.id)<=0||
    !Number.isSafeInteger(r.count)||r.count<0||r.count>100000000||(i>0&&rows[i-1].count<r.count))||new Set(rows.map(r=>r.id)).size!==5) throw Error("Invalid chart");
  return rows;
}
async function steamText(i) {
  try {
    const input=encodeURIComponent(JSON.stringify({context:{language:de(i)?"german":"english",country_code:"DE"},data_request:{include_basic_info:true}}));
    const rows=parseSteam(await fetchJSON(STEAM+"?input_json="+input));
    await Promise.all(rows.map(async r=>{
      if(r.name)return;
      try {
        const d=await fetchJSON("https://store.steampowered.com/api/appdetails/?appids="+r.id+"&l="+(de(i)?"german":"english")+"&cc=DE&filters=basic",3500);
        r.name=clean(d?.[r.id]?.data?.name);
      } catch{}
    }));
    if(rows.some(r=>!r.name)) throw Error("Missing names");
    const format=new Intl.NumberFormat(de(i)?"de-DE":"en-US");
    return "🎮 **"+(de(i)?"Steam – aktuelle Top 5":"Steam – current top 5")+"**\n"+rows.map(r=>r.rank+". **"+r.name+"** · "+format.format(r.count)).join("\n")+
      "\n\n"+(de(i)?"Gleichzeitige Spieler · Quelle: Steam Charts":"Concurrent players · source: Steam Charts")+"\n"+CHARTS;
  } catch {
    return (de(i)?"Steam-Livedaten sind gerade nicht erreichbar. Hier findest du die aktuellen Charts:":"Steam live data is unavailable. Check the current charts here:")+"\n"+CHARTS+"\n"+STEAMDB;
  }
}
function discordChannel(env,key) {
  const val=env[key];
  return /^\d{17,20}$/.test(val||"")?"https://discord.com/channels/"+GUILD+"/"+val:null;
}
async function finishSteam(i) {
  const content=await steamText(i);
  if(!/^[a-zA-Z0-9_.-]{10,256}$/.test(i.token||""))return;
  try {
    // Interaction token is transient, never stored or logged.
    await fetch("https://discord.com/api/v10/webhooks/"+APP+"/"+i.token+"/messages/@original",{
      method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({content,allowed_mentions:noMentions}),
      signal:AbortSignal.timeout(5000),redirect:"error"});
  }catch{}
}
function command(i,env,ctx) {
  const german=de(i);
  switch(i.data?.name) {
    case "download":
      return response("⬇️ **Quest Rotation – Windows Beta**\n"+(german?"Kostenloser Download. ZIP vollständig entpacken; die App ist unsigniert.":"Free download. Extract the ZIP; the app is unsigned."),
        links(linkButton("GitHub Releases",REPO+"/releases"),linkButton("Website",SITE)));
    case "challenge":return challenge(i);
    case "steam":
      ctx.waitUntil(finishSteam(i));return json({type:5,data:{flags:64}});
    case "roadmap":
      return response("🗺️ **Roadmap**\n"+(german?"Beta 11 bleibt vorerst unser Fundament. Unser Schwerpunkt: gemeinsam entworfene, spielspezifische Customized Challenges für entspanntes Zocken. Katalog-Updates sind unabhängig von Programm-Releases. Notwendige Fehlerkorrekturen bleiben möglich.":"Beta 11 remains our foundation for now. Our focus is game-specific Customized Challenges for relaxed play. Catalog updates are independent from app releases. Necessary fixes remain possible."),
        links(linkButton(german?"Projekt ansehen":"View project",SITE+"#roadmap")));
    case "bug": {
      const url=discordChannel(env,"BUG_CHANNEL_ID")||REPO+"/issues/new";
      return response("🐛 **"+(german?"Fehler melden":"Report a bug")+"**\n"+(german?"Bitte beschreibe Version, Windows-Version, Schritte und erwartetes/tatsächliches Verhalten. Keine privaten Daten oder Tokens.":"Include version, Windows version, steps, expected and actual behaviour. No private data or tokens."),
        links(linkButton(german?"Meldung erstellen":"Create report",url)));
    }
    case "feedback": {
      const url=discordChannel(env,"FEEDBACK_CHANNEL_ID")||REPO+"/issues/new";
      return response("💡 **Feedback**\n"+(german?"Was würdest du verbessern, und warum? Teile deine Idee im vorgesehenen Kanal oder GitHub-Issue.":"What would you improve and why? Share your idea in the designated channel or GitHub issue."),
        links(linkButton(german?"Vorschlag einreichen":"Submit suggestion",url)));
    }
    case "help":return response("✦ **Quest Rotation Bot**\n/download – "+(german?"Windows-Beta":"Windows beta")+"\n/challenge – "+(german?"kleines freiwilliges Gaming-Ziel":"small optional gaming goal")+"\n/steam – Steam Top 5\n/roadmap – "+(german?"Entwicklungsplanung":"development plans")+"\n/bug – "+(german?"Fehler melden":"report a bug")+"\n/feedback – "+(german?"Vorschlag teilen":"share feedback")+"\n/help – "+(german?"Übersicht":"help")+"\n\n"+(german?"Datenschutzrichtlinie: ":"Privacy policy: ")+"https://quest-rotation.pages.dev/privacy.html");
    default:return response(german?"Unbekannter Befehl. Nutze /help.":"Unknown command. Use /help.");
  }
}
export async function handle(request,env={},ctx={waitUntil(){}}) {
  const path=new URL(request.url).pathname;
  if(request.method==="GET"&&path==="/")return json({service:"Quest Rotation Discord",status:"ok",communityAnnouncements:true});
  if(request.method!=="POST"||path!=="/interactions")return json({error:"Not found"},404);
  const declared=Number(request.headers.get("content-length")||0);
  if(declared>65536)return json({error:"Request too large"},413);
  // Bound memory even when content length is absent.
  const reader=request.body?.getReader();
  if(!reader)return json({error:"Empty body"},400);
  const chunks=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;
    if(total>65536){await reader.cancel();return json({error:"Request too large"},413);}chunks.push(value);}
  const raw=new Uint8Array(total);let offset=0;for(const c of chunks){raw.set(c,offset);offset+=c.length;}
  if(!await verify(raw,request.headers.get("x-signature-ed25519"),request.headers.get("x-signature-timestamp"),env.DISCORD_PUBLIC_KEY||PUBLIC_KEY))return json({error:"Invalid signature"},401);
  let i;try{i=JSON.parse(new TextDecoder().decode(raw));}catch{return json({error:"Invalid JSON"},400);}
  if(!i||typeof i!=="object")return json({error:"Invalid interaction"},400);
  if(i.type===1)return json({type:1});
  if(i.application_id!==APP || i.guild_id!==GUILD)return response("This bot only serves the Quest Rotation Discord.");
  if(i.type!==2 || !i.data)return response("Unsupported interaction.");
  return command(i,env,ctx);
}
// Optional release announcements, only when both the KV binding and scoped webhook are set.
// First poll establishes a baseline (does not repost an already available release).
export async function checkRelease(env) {
  const hook=env.RELEASE_WEBHOOK;
  if(!env.RELEASE_STATE || !/^https:\/\/discord\.com\/api\/webhooks\/\d{17,20}\/[A-Za-z0-9_-]+$/.test(hook||""))return "not-configured";
  const release=pickRelease(await fetchJSON(GH));
  if(!release)return "no-release";
  const last=await env.RELEASE_STATE.get("qr-last-release",{type:"json"});
  const current={tag:release.tag_name,date:Date.parse(release.published_at)};
  if(!last){await env.RELEASE_STATE.put("qr-last-release",JSON.stringify(current));return "baseline";}
  if(last.tag===current.tag||current.date<=last.date)return "unchanged";
  const result=await fetch(hook+"?wait=true",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({username:"Quest Rotation",content:"✦ **Quest Rotation "+current.tag+" is available! / ist verfügbar!**\n"+REPO+"/releases/tag/"+current.tag+"\n"+SITE,allowed_mentions:noMentions}),
    signal:AbortSignal.timeout(8000),redirect:"error"});
  if(!result.ok)throw Error("Release webhook failed");
  await env.RELEASE_STATE.put("qr-last-release",JSON.stringify(current));
  return "announced";
}
// Explicit public news feed. No automatic scraping of arbitrary GitHub content.
// Reuse the existing scoped #announcements webhook and KV binding, but keep news
// acknowledgement keys independent of version announcements. A first poll sends
// the explicitly queued news (unlike the initial release baseline).
export function parseNews(data) {
  if(!data || data.schema!==1 || !Array.isArray(data.announcements) || data.announcements.length>100)throw Error("Invalid news feed");
  const ids=new Set();
  return data.announcements.map(item=>{
    if(!item||typeof item.id!=="string"||!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]{1,64}$/.test(item.id)||ids.has(item.id)
       ||typeof item.content!=="string"||!item.content.trim()||item.content.length>1800)throw Error("Invalid news entry");
    ids.add(item.id);return {id:item.id,content:item.content.trim()};
  });
}
async function fetchNews(){
  const result=await fetch(NEWS,{headers:{"user-agent":"QuestRotationCommunity/2.1","accept":"application/json","cache-control":"no-cache"},signal:AbortSignal.timeout(6000),redirect:"error",cache:"no-store"});
  if(!result.ok)throw Error("News source unavailable");
  if(Number(result.headers.get("content-length")||0)>200000)throw Error("News feed too large");
  const reader=result.body?.getReader();if(!reader)throw Error("Empty news feed");
  const decoder=new TextDecoder();let total=0,raw="";
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;
    if(total>200000){await reader.cancel();throw Error("News feed too large");}raw+=decoder.decode(value,{stream:true});}
  raw+=decoder.decode();return parseNews(JSON.parse(raw));
}
export async function checkNews(env) {
  const hook=env.RELEASE_WEBHOOK;
  if(!env.RELEASE_STATE || !/^https:\/\/discord\.com\/api\/webhooks\/\d{17,20}\/[A-Za-z0-9_-]+$/.test(hook||""))return "not-configured";
  const entries=await fetchNews();let posted=0;
  for(const entry of entries){
    const key="qr-news:"+entry.id;
    if(await env.RELEASE_STATE.get(key,{type:"json"}))continue;
    const result=await fetch(hook+"?wait=true",{method:"POST",headers:{"content-type":"application/json"},
      body:JSON.stringify({username:"QuestRotation",content:entry.content+"\n\n"+SITE,allowed_mentions:noMentions}),
      signal:AbortSignal.timeout(8000),redirect:"error"});
    if(!result.ok)throw Error("Community news webhook failed");
    await env.RELEASE_STATE.put(key,JSON.stringify({posted:true}));
    if(++posted>=2)break; // At most two explicitly queued community posts per run.
  }
  return posted?"announced":"unchanged";
}
export default {fetch:handle,async scheduled(_event,env,ctx){
  // Separate failures: release webhook/source issues do not prevent the news check and vice versa.
  ctx.waitUntil((async()=>{
    try{await checkRelease(env);}catch{console.warn("Release check failed; retry at next scheduled run.");}
    try{await checkNews(env);}catch{console.warn("Community news check failed; retry at next scheduled run.");}
  })());
}};
