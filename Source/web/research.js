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
const rules=[
 [/zero[ -]to[ -]hero|from scratch|starting from nothing/i,'Zero to Hero – Kurzrunde','Beginne mit einer einfachen Startausrüstung oder einem günstigen Setup. Verdiene dir ein erstes Upgrade allein im Spiel. Beende die Challenge nach einer Session.',25],
 [/solo self.?found|\bssf\b|no trading|self.found/i,'Self-Found Challenge','Spiele 20 Minuten ohne Handel oder externe Hilfe und nutze nur Ressourcen, die du selbst gefunden hast.',20],
 [/nuzlocke/i,'Nuzlocke – Mini-Runde','Spiele mit dem ersten passenden Fund oder Teammitglied, ohne neu zu laden, um ein besseres Ergebnis zu erzwingen. Passe die Regel an deinen Spielmodus an.',25],
 [/randomizer|random (class|deck|loadout|build|weapon|team)|roulette|wheel/i,'Zufalls-Challenge','Würfle vor der Runde eine verfügbare Klasse, Ausrüstung oder Strategie aus und bleibe bei deiner Wahl für diese eine Runde.',25],
 [/no.?hit|hitless|no damage/i,'Unberührt bleiben','Versuche einen kurzen passenden Kampf ohne Schaden zu nehmen. Ein Versuch zählt, auch wenn du getroffen wirst.',20],
 [/speedrun|speed run|personal best|time trial/i,'Deine persönliche Bestzeit','Wähle einen kurzen Abschnitt, eine Strecke oder eine Runde und versuche ihn zügig abzuschließen. Vergleiche nur mit deiner eigenen Zeit.',25],
 [/only (one |a single |one type of )?(weapon|class|type|character)|one.weapon|pistol.only|weapon.only/i,'Eine Kategorie – ein Versuch','Nutze in einer kurzen Runde nur eine verfügbare Waffen-, Klassen- oder Ausrüstungskategorie, die du sonst selten spielst.',25],
 [/win streak|winning streak|back.to.back/i,'Siegesserie – Mini-Challenge','Versuche einen Sieg im passenden Modus. Falls du gewinnst und Zeit übrig hast, versuche direkt einen zweiten.',30],
 [/hard force|force (a |one |the )?(comp|trait)|one.trick/i,'Eine Strategie durchziehen','Wähle vor einer Runde einen aktuell verfügbaren Trait oder eine ungewöhnliche Komposition und versuche einmal, sie sinnvoll umzusetzen.',35],
 [/iron.?man|hardcore|permadeath/i,'Ironman Light','Versuche eine kurze Herausforderung ohne Hilfe oder Neustart. Du musst keinen Charakter löschen und riskierst keinen dauerhaften Fortschritt.',20],
 [/boss|raid clear|dungeon/i,'Ein Encounter – ein Versuch','Wähle einen erreichbaren Boss oder kurzen Dungeon-Abschnitt und versuche, ihn mit deinem aktuellen Setup abzuschließen.',30],
 [/build|loadout|deck|formation|team comp/i,'Alternatives Setup','Probiere eine alternative, in der Community diskutierte Ausrüstung, Strategie oder Aufstellung in genau einer kurzen Runde aus.',25],
 [/achievement|collectible|secret|hidden item/i,'Ein Achievement oder Fund','Wähle ein im verlinkten Guide beschriebenes, noch nicht erreichtes Achievement oder Sammelziel. Versuche einen kleinen, erreichbaren Schritt davon.',20],
 [/challenge run|win challenge|challenge ideas|community challenge|gaming challenge/i,'Community-Challenge testen','Öffne die verlinkte Challenge und teste eine kleine, passende Regel daraus für eine Session. Ein Versuch reicht.',20]
];
function generate(sources){let used=new Set;let quests=[];for(let source of sources){let rule=rules.find(r=>r[0].test(source.title))||rules.find(r=>r[0].test(source.summary||''));if(!rule||used.has(rule[1]))continue;used.add(rule[1]);quests.push([rule[3],rule[1],rule[2],source]);if(quests.length>=6)break}return quests}
// Identify a game before deriving ideas from a publisher's description.
const gameAliases={
 'cs2':'counter strike 2','counter strike':'counter strike 2','poe2':'path of exile 2','poe 2':'path of exile 2','lol':'league of legends','tft':'teamfight tactics','wow':'world of warcraft','wow classic':'world of warcraft classic','d4':'diablo iv','diablo 4':'diablo iv','fh5':'forza horizon 5','fh6':'forza horizon 6','fc 27':'ea sports fc 27','bf6':'battlefield 6','baldurs gate 3':'baldur s gate 3'
};
const canonical=s=>gameAliases[normalize(s)]||normalize(s);
function matchName(a,b){return canonical(a)===canonical(b)}
async function json(url,fetcher){try{let r=await fetcher(url);if(!r.ok)return null;return JSON.parse(await r.text())}catch{return null}}
async function steamProfile(name,fetcher){
 let search=await json('https://store.steampowered.com/api/storesearch/?term='+encodeURIComponent(gameAliases[normalize(name)]||name)+'&l=english&cc=DE',fetcher);
 if(!search||!Array.isArray(search.items))return {ok:false,profile:null};
 let item=search.items.find(x=>matchName(x.name,name)&&/^\d+$/.test(String(x.id)));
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
const profileRules=[
 [/racing|racing simulation|race track|rally|motorsport|driving game/i,[[20,'Saubere Rennrunde','Fahre ein Rennen oder eine Zeitrunde mit einem Fahrzeug deiner Wahl. Versuche, ohne Kollisionen oder Zurückspulen zu fahren.'],[25,'Zeitjagd','Wähle eine bekannte Strecke und fahre eine zweite Runde, um deine persönliche Zeit zu verbessern.']]],
 [/football|soccer/i,[[20,'Sieg mit neuer Formation','Spiele ein Match mit einer anderen Formation als gewöhnlich. Gewinne oder erspiele mindestens drei klare Torchancen.'],[20,'Tor nach Kombination','Spiele ein Match und versuche ein Tor nach mindestens fünf Pässen in Folge zu erzielen.']]],
 [/first.person shooter|third.person shooter|tactical shooter|shooting game|battle royale|extraction shooter|shooter/i,[[25,'Alternative Ausrüstung','Spiele eine passende Runde mit einer Waffe oder einem Loadout, das du normalerweise selten nutzt. Versuche, dein Teamziel oder das Rundenziel zu erreichen.'],[25,'Objective-Fokus','Absolviere eine Runde und konzentriere dich auf das jeweilige Spielziel statt auf die höchste Killzahl.']]],
 [/role.playing|action rpg|\brpg\b|mmorpg|soulslike/i,[[25,'Ein selbst verdienter Fortschritt','Erledige eine erreichbare Quest oder einen kurzen Kampfabschnitt und erspiele ein Upgrade ohne zusätzliche Käufe.'],[30,'Boss- oder Questversuch','Wähle einen erreichbaren Boss, eine Quest oder einen Dungeonabschnitt und versuche ihn mit deinem aktuellen Build zu schaffen.']]],
 [/strategy|real.time strategy|turn.based strategy|auto.?battler|battle arena/i,[[25,'Strategiewechsel','Starte eine Partie mit einer anderen verfügbaren Strategie oder Einheitenauswahl als gewöhnlich. Versuche, dein erstes Rundenziel zu erreichen.'],[30,'Ressourcen-Challenge','Versuche in einer Partie, deine Ressourcen möglichst effizient einzusetzen und einen sichtbaren Fortschritt zu erzielen.']]],
 [/survival|crafting|sandbox|base.building/i,[[25,'Kleine Ressourcenmission','Sammle in einer Session gezielt Ressourcen für ein einziges verfügbares Rezept, Werkzeug oder Bauziel.'],[25,'Erkundungsrunde','Entdecke einen erreichbaren Ort, den du noch nicht besucht hast, und bringe einen brauchbaren Fund zurück.']]],
 [/deck.build|card game|collectible card|digital card/i,[[20,'Deck-Experiment','Spiele eine Partie mit einer verfügbaren ungewöhnlichen Kartenkombination. Versuche mindestens einmal, deine geplante Synergie umzusetzen.']]],
 [/fighting game|fighting games|beat.em.up/i,[[20,'Neue Kombination','Spiele eine passende Runde mit einem ungewohnten Kämpfer oder Move-Set. Versuche eine kurze Kombo im Training oder im Match anzuwenden.']]],
 [/simulation|management|city.building/i,[[20,'Ein kleines Projekt','Wähle ein verfügbares Ausbau-, Fahrzeug- oder Managementziel und setze genau eine Verbesserung um.']]],
 [/platformer|platform game|puzzle|metroidvania/i,[[20,'Abschnitts-Challenge','Wähle ein erreichbares Level oder Rätsel. Versuche, es ohne Hinweise oder mit weniger Fehlversuchen als beim letzten Mal zu schaffen.']]]
];
function profileQuests(p){if(!p)return [];let text=p.genres+' '+p.description+' '+p.categories;let list=profileRules.filter(r=>r[0].test(text)).flatMap(r=>r[1]);return [...new Map(list.map(q=>[q[1],q])).values()].slice(0,6).map(q=>[...q,p.source])}
async function research(game,fetcher=fetch){
 let name=game.trim(),norm=canonical(name),sub=subreddits[norm],terms=aliases[norm]||[norm],search='"'+(gameAliases[normalize(name)]||name)+'" challenge gameplay';
 const redditBase=sub?'https://www.reddit.com/r/'+sub+'/search.rss':'https://www.reddit.com/search.rss';
 const reddit=redditBase+'?q='+encodeURIComponent(sub?'challenge':search)+'&sort=relevance&t=year'+(sub?'&restrict_sr=on':'');
 const news='https://news.google.com/rss/search?q='+encodeURIComponent(search)+'&hl=en-US&gl=US&ceid=US:en';
 let [redditResult,newsResult,steam]=await Promise.all([feed(reddit,'Reddit',fetcher),feed(news,'Gaming-News',fetcher),steamProfile(name,fetcher)]);
 let results=[redditResult,newsResult];let profile=steam.profile,profileResults=[{provider:'Steam Store',ok:steam.ok}];
 if(profile?.id){results.push(await steamGuides(profile.id,fetcher))}
 else{let wiki=await wikiProfile(name,fetcher);profile=wiki.profile;profileResults.push({provider:'Wikipedia',ok:wiki.ok})}
 let items=results.flatMap(r=>r.items).filter(x=>{if(x.provider==='Steam-Guides')return true;let text=normalize(x.title+' '+(x.summary||'')+' '+x.url);return (sub&&x.provider==='Reddit'&&text.includes(normalize(sub)))||terms.some(t=>text.includes(normalize(t)))});
 items=items.filter(x=>/challenge|speedrun|zero.to.hero|solo.self.found|\bssf\b|nuzlocke|no.hit|win.streak|iron.man|randomizer|hardcore|hard force|build|loadout|deck|guide|achievement|dungeon|personal best|time trial/i.test(x.title+' '+(x.summary||'')));
 const unique=[...new Map(items.map(x=>[x.url,x])).values()].slice(0,20);
 let quests=generate(unique),derived=profileQuests(profile);
 return {checkedAt:new Date().toISOString(),providers:[...results.map(({provider,ok})=>({provider,ok})),...profileResults],sources:unique.slice(0,6),quests:[...quests,...derived],status:quests.length?'found':derived.length?'profile':results.some(r=>r.ok)||profileResults.some(r=>r.ok)?'no-match':'unavailable',profile:profile?.name||null};
}

window.desktopResearch=(name)=>research(name,(url)=>fetch('/api/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(11000)}));
})();
