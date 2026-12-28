/* Local, derived Game Mastery. Never writes saves or changes rotation XP. */
(function(root,factory){if(typeof module==='object')module.exports=factory(require('./engine'),require('./mastery-data'));else root.QRMastery=factory(root.QR,root.QRMasteryData)})(globalThis,(E,data)=>{
'use strict';
const LEVEL_XP=500;
// Every specific rule below is an explicit selection of reviewed catalog entries.
// A historical entry must still match title, anchor AND the actual objective;
// no inference from a generic title, a difficulty or the player's other games.
const names=s=>E.norm(s)||String(s||'').trim().toLowerCase();
const signature=q=>JSON.stringify([q.title,q.anchor||'',q.description]);
const def=(id,de,en,detailDe,detailEn,target,kind,selector,days=1,extra={})=>({id,de,en,detailDe,detailEn,target,kind,selector,days,...extra});
const anchors=(...values)=>q=>values.includes(q.anchor);
const titles=(...values)=>q=>values.includes(q.title);
const definitions={
 'Counter-Strike 2':[
  def('dm','Deathmatch-Spezialist','Deathmatch specialist','5 verschiedene Deathmatch-Challenges an 3 Tagen','5 different Deathmatch challenges on 3 days',5,'unique',anchors('Deathmatch'),3),
  def('clutch','Clutch Master','Clutch Master','5 bestätigte 1vX-Challenges an 5 Tagen','5 confirmed 1vX challenges on 5 days',5,'count',titles('Clutch-Moment'),5),
  def('modes','Multimodus','Multimode','3 verschiedene Spielmodi an 3 Tagen','3 different game modes on 3 days',3,'groups',anchors('Deathmatch','Premier','Competitive','Wingman','Gelegenheitsspiel','Retakes','Arms Race','Mirage','Dust II','Inferno','Nuke','Wettkampf','Bombenmodus'),3,{group:q=>['Mirage','Dust II','Inferno','Nuke','Wettkampf','Bombenmodus'].includes(q.anchor)?'Competitive':q.anchor})
 ],
 'EA SPORTS FC 27':[
  def('club','Vereinsliebe','Club loyalty','5 verschiedene Team-Challenges an 3 Tagen','5 different squad challenges on 3 days',5,'unique',titles('Lieblingsverein','Heimatelf','Lieblingsliga','Vereinsblock','Eine Nation','Gleiche Nation'),3),
  def('squad','Taktik-Tüftler','Squad tinkerer','5 verschiedene Aufstellungs- und Teambau-Challenges an 3 Tagen','5 different squad-building challenges on 3 days',5,'unique',titles('Formationstausch','Chemie-Feinschliff','Doppelspitze','Ohne Verkauf','Bronze-Überraschung','Bronze-Torwart','Silberstreifen','Bronze-Defensive','Team ohne Stars','Heimatelf'),3)
 ],
 'Assetto Corsa EVO':[
  def('tracks','Streckenkenner','Track explorer','4 verschiedene benannte Rennstrecken bei Challenges an 3 Tagen','4 named circuits in challenges on 3 days',4,'groups',anchors('Spa-Francorchamps','Circuit of the Americas','Donington Park','Nordschleife'),3,{group:q=>q.anchor}),
  def('consistency','Konstanz','Consistency','Eine Challenge mit fünf gültigen Runden am Stück abschließen','Complete a five-valid-lap challenge in one stint',1,'unique',titles('Fünf-Runden-Stint'))
 ],
 'Teamfight Tactics':[
  def('board','Board-Architekt','Board architect','5 verschiedene Teamaufbau-Challenges an 3 Tagen','5 different board-building challenges on 3 days',5,'unique',anchors('Traits','Carry','Sterne','Teamaufbau'),3),
  def('items','Item-Tüftler','Item tinkerer','3 verschiedene Item-Challenges an 3 Tagen','3 different item challenges on 3 days',3,'unique',anchors('Items'),3)
 ],
 'Path of Exile 2':[
  def('build','Build-Labor','Build lab','5 verschiedene Skill- und Build-Challenges an 3 Tagen','5 different skill and build challenges on 3 days',5,'unique',anchors('Support Gem','Skill und Support Gems','Skill Gem','Skill Gems','Waffen','Ausrüstung'),3),
  def('atlas','Atlas-Entdecker','Atlas explorer','5 verschiedene Atlas-/Waystone-Challenges an 3 Tagen','5 different Atlas / Waystone challenges on 3 days',5,'unique',anchors('Waystone','Atlas','Atlas-Boss'),3)
 ],
 'ARC Raiders':[
  def('extraction','Sicher heim','Safe return','3 verschiedene Extraktions-Challenges an 3 Tagen','3 different extraction challenges on 3 days',3,'unique',anchors('Extraktion'),3),
  def('workshop','Werkstattprofi','Workshop expert','4 verschiedene Werkstatt-Challenges an 3 Tagen','4 different workshop challenges on 3 days',4,'unique',anchors('Workshop'),3)
 ],
 'League of Legends':[
  def('roles','Rollenwechsel','Role explorer','3 verschiedene Rollen-Challenges an 3 Tagen','3 different role challenges on 3 days',3,'unique',anchors('Rollen','Support','Toplane','MidLane','Midlane','ADC','Jungle'),3),
  def('aram','ARAM-Abenteurer','ARAM adventurer','3 verschiedene ARAM-Challenges an 3 Tagen','3 different ARAM challenges on 3 days',3,'unique',anchors('ARAM'),3)
 ],
 'Elden Ring':[
  def('boss','Bossjäger','Boss hunter','3 verschiedene Boss-Challenges an 3 Tagen','3 different boss challenges on 3 days',3,'unique',anchors('Bosskampf'),3),
  def('explore','Zwischenland-Entdecker','Lands Between explorer','4 verschiedene Erkundungs-Challenges an 3 Tagen','4 different exploration challenges on 3 days',4,'unique',anchors('Erkundung','Orte der Gnade','Minen','Karte','Händler','NPCs'),3)
 ],
 'Rocket League':[
  def('team','Teamplayer','Team player','4 verschiedene Teamplay-Challenges an 3 Tagen','4 different teamplay challenges on 3 days',4,'unique',titles('Playmaker','Goalkeeper','Tor und Vorlage','Allrounder','Dem Team geholfen','Freundesduo'),3),
  def('training','Trainingsprofi','Training expert','4 verschiedene Trainings-Challenges an 3 Tagen','4 different training challenges on 3 days',4,'unique',anchors('Custom Training','Training','Aerial Targets','Free Play'),3)
 ],
 'World of Warcraft':[
  def('dungeons','Dungeon-Routinier','Dungeon regular','3 verschiedene Dungeon-Challenges an 3 Tagen','3 different dungeon challenges on 3 days',3,'unique',anchors('Dungeon','Follower Dungeons'),3),
  def('craft','Handwerksmeister','Crafting master','3 verschiedene Berufs-Challenges an 3 Tagen','3 different profession challenges on 3 days',3,'unique',anchors('Berufe','Kochen','Angeln'),3)
 ],
 'Minecraft':[
  def('build','Baumeister','Master builder','4 verschiedene Bau-Challenges an 3 Tagen','4 different building challenges on 3 days',4,'unique',anchors('Bauen','Redstone','Trichter','Schienen','Bücherregal'),3),
  def('explore','Weltentdecker','World explorer','4 verschiedene Erkundungs-Challenges an 3 Tagen','4 different exploration challenges on 3 days',4,'unique',anchors('Biom','Höhle','Nether','Schatzkarte','Karte','Amethyst'),3)
 ],
 'Hearthstone':[
  def('deck','Deck-Tüftler','Deck tinkerer','4 verschiedene Deckbau-Challenges an 3 Tagen','4 different deck-building challenges on 3 days',4,'unique',titles('Deck Experiment','Staubfrei','Bestien-Fan','Zauberbuch','Singleton','Neutrale Truppe'),3),
  def('bg','Schlachtfeld-Profi','Battlegrounds expert','4 verschiedene Schlachtfeld-Challenges an 3 Tagen','4 different Battlegrounds challenges on 3 days',4,'unique',anchors('Battlegrounds'),3)
 ]
};
const general=[
 def('first','Erste Schritte','First steps','1 Challenge abschließen','Complete 1 challenge',1,'count',null),
 def('regular','Stammspieler','Regular','10 gewertete Challenges an 3 Tagen','10 eligible challenges on 3 days',10,'count',null,3),
 def('variety','Abwechslung','Variety','5 verschiedene Challenges an 3 Tagen','5 different challenges on 3 days',5,'unique',null,3),
 def('veteran','Veteran','Veteran','50 gewertete Challenges an 10 Tagen, davon 5 verschieden','50 eligible challenges on 10 days, including 5 different ones',50,'count',null,10,{unique:5})
];
const profiles=data.profiles.filter(p=>definitions[p.names[0]]).map(p=>({...p,definitions:definitions[p.names[0]],lookup:new Map(p.quests.map(q=>[signature(q),q]))}));
// Older editions use a separate reviewed snapshot of conditional Ultimate Team objectives, never FC 27-only objectives.
const olderFootball=data.olderFootball.quests;
const footballProfile={names:[],ids:[],definitions:definitions['EA SPORTS FC 27'],quests:olderFootball,lookup:new Map(olderFootball.map(q=>[signature(q),q]))};
function profileFor(q){
 const n=names(q.name),id=E.appid(q.steamAppId);
 return profiles.find(p=>p.ids.includes(id)||p.names.some(x=>names(x)===n))||(/^(?:(?:ea sports |ea )?fc|(?:ea sports )?fifa) (?:\d{2}|20\d{2})$/.test(n)?footballProfile:null);
}
function evaluate(d,rows,profile){
 const selected=d.selector?rows.map(row=>({row,q:profile?.lookup.get(signature(row.q))})).filter(x=>x.q&&d.selector(x.q)):rows.map(row=>({row,q:row.q}));
 const days=new Set(selected.map(x=>x.row.date)).size,unique=new Set(selected.map(x=>names(x.row.q.title))).size;
 const value=d.kind==='unique'?unique:d.kind==='groups'?new Set(selected.map(x=>d.group(x.q))).size:selected.length;
 const conditions=[{value,target:d.target},{value:days,target:d.days}];if(d.unique)conditions.push({value:unique,target:d.unique});
 return {id:d.id,de:d.de,en:d.en,detailDe:d.detailDe,detailEn:d.detailEn,value:Math.min(value,d.target),target:d.target,days:Math.min(days,d.days),daysTarget:d.days,unique:Math.min(unique,d.unique||0),uniqueTarget:d.unique||0,unlocked:conditions.every(x=>x.value>=x.target),percent:Math.min(...conditions.map(x=>Math.min(1,x.value/x.target)))*100};
}
function makeRecord(g,active){return {id:g.game||g.id,name:g.name,steamAppId:E.appid(g.steamAppId),active,xp:0,done:0,rows:[],seen:new Set()}}
function calculate(s){
 const records=new Map(),byId=new Map();
 for(const g of s.games){const r=makeRecord(g,true);records.set(r.id,r);byId.set(r.id,r)}
 function record(q){
  if(byId.has(q.game))return byId.get(q.game);
  const id=E.appid(q.steamAppId),name=names(q.name),all=[...records.values()];
  const steam=id?all.filter(r=>r.steamAppId===id):[];
  const exact=all.filter(r=>name&&names(r.name)===name&&(!id||!r.steamAppId||r.steamAppId===id));
  const r=steam.length===1?steam[0]:exact.length===1?exact[0]:makeRecord(q,false);
  if(!records.has(r.id))records.set(r.id,r);byId.set(q.game,r);return r;
 }
 for(const p of s.plans){
  const done=p.quests.filter(q=>q.done&&!q.nextTime),ids=[...new Set(done.map(q=>q.game))];
  const reward=Math.max(0,Number(p.reward)||0),each=ids.length?Math.floor(reward/ids.length):0;let allocated=0;
  const perId=new Map(ids.map((id,i)=>{const amount=i===ids.length-1?reward-allocated:each;allocated+=amount;return [id,amount]}));
  const paid=new Set();
  for(const q of done){const r=record(q);r.done++;
   if(!paid.has(q.game)){r.xp+=perId.get(q.game)||0;paid.add(q.game)}
   // Only settled sessions count towards achievements; Next time never does.
   if(!E.resolved(p))continue;
   const date=p.date,key=JSON.stringify([date,names(q.title)]);
   if(!r.seen.has(key)){r.seen.add(key);r.rows.push({date,q})}
  }
 }
 const result=[...records.values()].map(r=>{
  const profile=profileFor(r),special=profile?.definitions||[];
  const achievements=[...general,...special].map(d=>evaluate(d,r.rows,profile));
  // CS2 Veteran additionally requires three explicitly known modes.
  if(profile?.names[0]==='Counter-Strike 2'){
   const veteran=achievements.find(a=>a.id==='veteran'),modes=achievements.find(a=>a.id==='modes');
   veteran.detailDe+=' und 3 Modi';veteran.detailEn+=' and 3 modes';veteran.unlocked=veteran.unlocked&&modes.value>=3;veteran.percent=Math.min(veteran.percent,modes.value/3*100);veteran.modes=modes.value;
  }
  return {id:r.id,name:r.name,steamAppId:r.steamAppId,active:r.active,xp:r.xp,level:1+Math.floor(r.xp/LEVEL_XP),levelXP:r.xp%LEVEL_XP,nextXP:LEVEL_XP,done:r.done,eligible:r.rows.length,days:new Set(r.rows.map(x=>x.date)).size,unique:new Set(r.rows.map(x=>names(x.q.title))).size,achievements,unlocked:achievements.filter(a=>a.unlocked).length};
 });
 return result.sort((a,b)=>b.xp-a.xp||b.done-a.done||a.name.localeCompare(b.name));
}
function newUnlocks(before,after){const old=new Set(before.flatMap(r=>r.achievements.filter(a=>a.unlocked).map(a=>JSON.stringify([r.id,a.id]))));return after.flatMap(r=>r.achievements.filter(a=>a.unlocked&&!old.has(JSON.stringify([r.id,a.id]))).map(a=>({...a,game:r.name})));}
return {calculate,newUnlocks,LEVEL_XP,definitions,profiles,footballProfile};
});
