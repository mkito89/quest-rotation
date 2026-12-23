(function(){
// Public feeds are optional. A failed fetch never counts as a successful research result.
const strip=s=>String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(\d+);/g,(_,n)=>{try{return String.fromCodePoint(Number(n))}catch{return ''}}).replace(/\s+/g,' ').trim();
const tag=(s,t)=>strip(s.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+t+'>','i'))?.[1]||'');
const normalize=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const safeUrl=s=>{try{let u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}};
const aliases={'path of exile 2':['path of exile 2','poe2','pathofexile2'],'arc raiders':['arc raiders','arcraiders'],'teamfight tactics':['teamfight tactics','teamfighttactics','competitive tft','competitivetft','tft'],'ea sports fc 27':['ea sports fc 27','fc 27','easportsfc'],'world of warcraft':['world of warcraft','wow'],'star citizen':['star citizen','starcitizen'],'aion 2':['aion 2','aion2']};
const subreddits={'path of exile 2':'PathOfExile2','arc raiders':'ArcRaiders','teamfight tactics':'TeamfightTactics','ea sports fc 27':'EASportsFC','world of warcraft':'wow','hearthstone':'hearthstone','star citizen':'starcitizen','aion 2':'Aion2','elden ring':'Eldenring','counter strike 2':'cs2','league of legends':'leagueoflegends','minecraft':'Minecraft','pokemon':'pokemon','fortnite':'FortNiteBR','rocket league':'RocketLeague','diablo 4':'diablo4','baldur s gate 3':'BaldursGate3'};
function parseFeed(xml,type){let entries=[...xml.matchAll(/<(?:entry|item)(?:\s[^>]*)?>([\s\S]*?)<\/(?:entry|item)>/gi)].map(m=>m[1]);return entries.map(x=>({title:tag(x,'title').slice(0,200),url:safeUrl(tag(x,'link')||x.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g,'&')),date:tag(x,'published')||tag(x,'updated')||tag(x,'pubDate'),summary:(tag(x,'description')||tag(x,'summary')||tag(x,'content')).slice(0,1200),provider:type,kind:'community'})).filter(x=>x.title&&x.url)}
async function feed(url,provider,fetcher){try{let r=await fetcher(url,{headers:{Accept:'application/rss+xml, application/atom+xml, text/xml;q=0.9'},signal:AbortSignal.timeout(8500),redirect:'follow'});if(!r.ok)return {provider,ok:false,items:[]};let raw=await r.text();return {provider,ok:/<(rss|feed)\b/i.test(raw),items:parseFeed(raw,provider)}}catch{return {provider,ok:false,items:[]}}}
// A title is evidence only for an explicit, measurable challenge, never for a generic keyword.
function generate(sources,profile,genre){
 const gameProfile=globalThis.QRCatalog?.find(profile?.name||'',profile?.id);
 let used=new Set,quests=[];
 const matchBased=gameProfile?.quests.some(q=>/match|partie|runde|arena/i.test(q.description))||['shooter','sports','strategy','card','racing'].includes(genre);
 const bossBased=gameProfile?.quests.some(q=>/boss/i.test(q.description))||genre==='rpg';
 for(const item of sources){
  const title=item.title||'',src={...item,date: item.date&&Number.isFinite(Date.parse(item.date))?new Date(item.date).toISOString():item.date,kind:'community'};let result=null;
  // A fresh title must explicitly mention a bounded goal. No guesses based on unrelated summaries.
  let win=title.match(/\bwin\s+(one|1|two|2|three|3)\s+(?:ranked\s+|competitive\s+)?(?:matches|games|match|game)\b/i);
  let kills=title.match(/\b(?:get|score|land|achieve)\s+(5|10|15|20)\s+(headshots|headshot kills|kills|eliminations)\b/i);
  if(win&&matchBased){const n=({one:1,two:2,three:3})[win[1].toLowerCase()]||Number(win[1]);if(n<=2)result={title:n+' Match-Siege',description:'Gewinne '+n+' reguläre Partie'+(n>1?'n':'')+' in einem verfügbaren Modus. Tausche die Challenge, falls die Spielzeit heute nicht passt.',type:'win',difficulty:n===1?'normal':'hard',minutes:n===1?30:45}}
  else if(kills&&genre==='shooter'){const n=Number(kills[1]),hs=/headshot/i.test(kills[2]);result={title:n+(hs?' Headshots':' Eliminierungen'),description:'Erziele '+n+(hs?' Headshot-Eliminierungen':' Eliminierungen')+' in einem geeigneten regulären Modus.',type:'skill',difficulty:n>=15?'hard':'normal',minutes:25}}
  else if(bossBased&&/\b(?:defeat|beat|kill)\s+(?:a|one|1)\s+boss\s+(?:without taking damage|without getting hit|hitless)\b/i.test(title))result={title:'No-Hit-Boss',description:'Besiege einen erreichbaren Boss ohne Treffer. Maximal zwei Versuche, danach bei Bedarf tauschen.',type:'skill',difficulty:'hard',minutes:30};
  if(result&&!used.has(result.title)){used.add(result.title);quests.push({...result,source:src,quality:'game'});if(quests.length>=4)break}
 }
 return quests;
}
// Identify a game before deriving ideas from a publisher's description.
const gameAliases={
 'cs2':'counter strike 2','counter strike':'counter strike 2','poe2':'path of exile 2','poe 2':'path of exile 2','lol':'league of legends','tft':'teamfight tactics','wow':'world of warcraft','wow classic':'world of warcraft classic','d4':'diablo iv','diablo 4':'diablo iv','fh5':'forza horizon 5','fh6':'forza horizon 6','fc 27':'ea sports fc 27','bf6':'battlefield 6','baldurs gate 3':'baldur s gate 3'
};
const canonical=s=>gameAliases[normalize(s)]||normalize(s);
function matchName(a,b){return canonical(a)===canonical(b)}
async function json(url,fetcher){try{let r=await fetcher(url);if(!r.ok)return null;return JSON.parse(await r.text())}catch{return null}}
async function steamProfile(name,fetcher,appId){
 let item;
 if(/^\d{1,10}$/.test(String(appId||'')))item={id:String(appId)};
 else {let search=await json('https://store.steampowered.com/api/storesearch/?term='+encodeURIComponent(gameAliases[normalize(name)]||name)+'&l=english&cc=DE',fetcher);if(!search||!Array.isArray(search.items))return {ok:false,profile:null};item=search.items.find(x=>matchName(x.name,name)&&/^\d+$/.test(String(x.id)))}
 if(!item)return {ok:true,profile:null};
 let details=await json('https://store.steampowered.com/api/appdetails/?appids='+item.id+'&l=english',fetcher);let data=details?.[item.id]?.data;
 if(!data||data.type!=='game'||!matchName(data.name,name))return {ok:!!details,profile:null};
 return {ok:true,profile:{name:data.name,id:item.id,description:strip(data.short_description||''),genres:(data.genres||[]).map(x=>x.description).join(' '),categories:(data.categories||[]).map(x=>x.description).join(' '),source:{title:'Steam-Spielprofil: '+data.name,url:'https://store.steampowered.com/app/'+item.id+'/',provider:'Steam Store',kind:'profile'}}};
}
async function wikiProfile(name,fetcher){
 let lookup=gameAliases[normalize(name)]||name;
 let url='https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent(lookup+' video game')+'&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&format=json';
 let data=await json(url,fetcher);if(!data)return {ok:false,profile:null};
 let pages=Object.values(data.query?.pages||{});let p=pages.find(x=>matchName(x.title.replace(/ \(video game\)$/i,''),name)&&/video game|computer game|role.playing game|multiplayer online battle arena/i.test(x.extract||''));
 return {ok:true,profile:p?{name:p.title,description:(p.extract||'').slice(0,1500),genres:'',categories:'',source:{title:'Spielprofil: '+p.title,url:'https://en.wikipedia.org/wiki/'+encodeURIComponent(p.title.replace(/ /g,'_')),provider:'Wikipedia',kind:'profile'}}:null};
}
async function steamGuides(id,fetcher){
 try{let r=await fetcher('https://steamcommunity.com/app/'+id+'/guides/?searchText=challenge&browsefilter=trend&requiredtags%5B%5D=English');if(!r.ok)return {provider:'Steam-Guides',ok:false,items:[]};let html=await r.text();
 let items=[];for(let m of html.matchAll(/<a\b[^>]*href=["'](https:\/\/steamcommunity\.com\/sharedfiles\/filedetails\/\?id=\d+)[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)){let title=strip(m[2].match(/class=["'][^"']*workshopItemTitle[^"']*["'][^>]*>([\s\S]*?)<\//i)?.[1]||'');if(title)items.push({title,url:m[1],provider:'Steam-Guides',kind:'community'});if(items.length>=25)break}
 return {provider:'Steam-Guides',ok:/workshop|steamcommunity/i.test(html),items};
 }catch{return {provider:'Steam-Guides',ok:false,items:[]}}
}
function detectGenre(p){
 if(!p)return '';let text=p.genres+' '+p.description+' '+p.categories;
 const rules=[['racing',/racing|rally|motorsport|driving game/i],['sports',/football|soccer|sports game/i],['shooter',/first.person shooter|third.person shooter|tactical shooter|shooting game|battle royale|extraction shooter|shooter/i],['card',/deck.build|card game|collectible card|digital card/i],['survival',/survival|crafting|sandbox|base.building/i],['rpg',/role.playing|action rpg|\brpg\b|mmorpg|soulslike/i],['strategy',/strategy|real.time strategy|turn.based strategy|auto.?battler|battle arena/i],['simulation',/simulation|management|city.building/i],['platform',/platformer|platform game|puzzle|metroidvania/i]];
 return rules.find(r=>r[1].test(text))?.[0]||'';
}
function profileQuests(p,genre){
 if(!p||!genre||globalThis.QRCatalog?.find(p.name,p.id))return [];
 return (globalThis.QRCatalog?.genrePools?.[genre]||[]).map(q=>({...q,source:p.source,quality:'genre'}));
}
async function research(game,appId,fetcher=fetch){
 let name=game.trim(),norm=canonical(name),sub=subreddits[norm],terms=aliases[norm]||[norm],search='"'+(gameAliases[normalize(name)]||name)+'" challenge gameplay';
 const redditBase=sub?'https://www.reddit.com/r/'+sub+'/search.rss':'https://www.reddit.com/search.rss';
 const reddit=redditBase+'?q='+encodeURIComponent(sub?'challenge':search)+'&sort=new&t=month'+(sub?'&restrict_sr=on':'');
 const news='https://news.google.com/rss/search?q='+encodeURIComponent(search)+'&hl=en-US&gl=US&ceid=US:en';
 let [redditResult,newsResult,steam]=await Promise.all([feed(reddit,'Reddit',fetcher),feed(news,'Gaming-News',fetcher),steamProfile(name,fetcher,appId)]);
 let results=[redditResult,newsResult];let profile=steam.profile,profileResults=[{provider:'Steam Store',ok:steam.ok}];
 if(profile?.id){results.push(await steamGuides(profile.id,fetcher))}
 else{let wiki=await wikiProfile(name,fetcher);profile=wiki.profile;profileResults.push({provider:'Wikipedia',ok:wiki.ok})}
 let items=results.flatMap(r=>r.items).filter(x=>{if(x.provider==='Steam-Guides')return true;let text=normalize(x.title+' '+(x.summary||'')+' '+x.url);return (sub&&x.provider==='Reddit'&&text.includes(normalize(sub)))||terms.some(t=>text.includes(normalize(t)))});
 items=items.filter(x=>/challenge|speedrun|zero.to.hero|solo.self.found|\bssf\b|nuzlocke|no.hit|win.streak|win\s+(one|two|1|2)\s+|headshots|eliminations|iron.man|randomizer|hardcore|hard force|build|loadout|deck|guide|achievement|dungeon|personal best|time trial/i.test(x.title+' '+(x.summary||'')));
 const unique=[...new Map(items.map(x=>[x.url,x])).values()].slice(0,20);
 let genre=detectGenre(profile),fresh=unique.filter(x=>{const d=Date.parse(x.date);return Number.isFinite(d)&&d<=Date.now()+86400000&&Date.now()-d<=30*86400000});
 let quests=generate(fresh,profile||{name},genre),derived=profileQuests(profile,genre);
 return {checkedAt:new Date().toISOString(),providers:[...results.map(({provider,ok})=>({provider,ok})),...profileResults],sources:unique.slice(0,6),quests:[...quests,...derived],status:quests.length?'found':derived.length?'profile':results.some(r=>r.ok)||profileResults.some(r=>r.ok)?'no-match':'unavailable',profile:profile?.name||null,steamAppId:steam.profile?.id||'',genre};
}

if(typeof module==='object'){module.exports={generate,detectGenre,profileQuests,matchName};return;}
window.desktopResearch=(name,appId)=>research(name,appId,(url)=>fetch('/api/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(11000)}));
})();
