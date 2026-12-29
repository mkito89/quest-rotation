const A=require('node:assert/strict'),E=require('../web/engine'),M=require('../web/mastery'),C=require('../web/catalog');
const state=()=>E.defaultState();
const add=(s,name,steamAppId='')=>E.addGame(s,{name,steamAppId,quests:C.ideas(name,'',steamAppId)});
const task=(g,q)=>({...E.quest(q),id:E.uid(),game:g.id,name:g.name,steamAppId:g.steamAppId,done:true,nextTime:false});
function plan(s,date,quests,{reward=E.reward(new Set(quests.filter(q=>q.done).map(q=>q.game)).size),archived=true}={}){const p={id:E.uid(),date,profile:'balanced',startedAt:date+'T12:00:00Z',endedAt:date+'T13:00:00Z',quests,reward,archived,paused:false};s.plans.push(p);return p}
const row=(s,g)=>M.calculate(s).find(r=>r.id===g.id),badge=(s,g,id)=>row(s,g).achievements.find(a=>a.id===id);
const day=(i)=>`2026-12-${String(i).padStart(2,'0')}`;
let s=state();const games=[add(s,'CS2','730'),add(s,'TFT'),add(s,'EA FC 27'),add(s,'Assetto Corsa EVO')];
let p=E.generate(s,{rng:()=>.1,date:E.day()}); // default three, explicitly choose four for screenshot example
s.plans=[];s.settings.target=4;p=E.generate(s,{rng:()=>.1});
for(let i=0;i<3;i++)E.toggle(p,i);A.equal(E.balance(s),0);A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),0);A.equal(M.calculate(s).reduce((a,r)=>a+r.eligible,0),0);
let before=M.calculate(s);E.toggle(p,3);A.equal(E.balance(s),700);A.deepEqual(M.calculate(s).map(r=>r.xp),[175,175,175,175]);A.equal(M.newUnlocks(before,M.calculate(s)).length,4);
E.toggle(p,3);A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),0);A.equal(M.calculate(s).reduce((a,r)=>a+r.unlocked,0),0);E.toggle(p,3);
const snapshot=JSON.stringify(s);M.calculate(s);A.equal(JSON.stringify(s),snapshot);s=E.restore(JSON.parse(snapshot));A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),E.balance(s));A(E.closeSession(s,E.current(s),'archive'));A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),700);
let nxt=E.generate(s);E.toggle(nxt,0);for(let i=1;i<nxt.quests.length;i++)E.nextTime(nxt,i);A.equal(E.balance(s),800);A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),800);A(E.closeSession(s,nxt,'delete'));A.equal(M.calculate(s).reduce((a,r)=>a+r.xp,0),700);
// Same game/day/title dedupe, raw XP still exactly reflects the existing system.
s=state();let cs=add(s,'CS2','730'),dm=cs.quests.filter(q=>q.anchor==='Deathmatch');for(let i=0;i<50;i++)plan(s,day(1),[task(cs,dm[0])]);A.equal(row(s,cs).done,50);A.equal(row(s,cs).eligible,1);A.equal(row(s,cs).xp,5000);A.equal(badge(s,cs,'regular').unlocked,false);A.equal(badge(s,cs,'veteran').unlocked,false);A.equal(badge(s,cs,'dm').unlocked,false);
for(let i=1;i<5;i++)plan(s,day(i+1),[task(cs,dm[i])]);A.equal(badge(s,cs,'dm').unlocked,true);
const clutch=cs.quests.find(q=>q.title==='Clutch-Moment');for(let i=1;i<=5;i++)plan(s,day(i),[task(cs,clutch)]);A.equal(badge(s,cs,'clutch').unlocked,true);
// Duplicate toggle, archival or restored save never increases achievement counts.
const old=JSON.stringify(M.calculate(s));s=E.restore(JSON.parse(JSON.stringify(s)));A.equal(JSON.stringify(M.calculate(s)),old);
// An unreviewed same-name objective does not get a specialist tag.
let fake=state(),f=add(fake,'CS2','730');for(let i=1;i<=5;i++)plan(fake,day(i),[task(f,{...clutch,description:'Different objective'})]);A.equal(badge(fake,f,'clutch').value,0);
// Removal/re-add preserves history and its XP; titles sharing a franchise stay separate.
let oldId=cs.id;s.games=[];A.equal(M.calculate(s)[0].active,false);let readded=add(s,'Counter-Strike 2','730');A.notEqual(readded.id,oldId);A.equal(M.calculate(s).length,1);A.equal(row(s,readded).xp,E.balance(s));A.equal(badge(s,readded,'dm').unlocked,true);
let a=add(s,'FIFA 23'),b=add(s,'EA FC 27');plan(s,day(8),[task(a,a.quests.find(q=>q.title==='Lieblingsverein')),task(b,b.quests.find(q=>q.title==='Lieblingsverein'))]);A.equal(row(s,a).xp,125);A.equal(row(s,b).xp,125);A.equal(badge(s,a,'club').value,1);A.equal(badge(s,b,'club').value,1);
// Old legacy records without specific reviewed metadata count only generic milestones.
let legacy=E.restore({version:3,games:[{id:'old',name:'CS2',steamAppId:'730'}],days:{'2025-01-01':{quests:[{game:'old',name:'CS2',title:'Clutch-Moment',done:true,description:'Legacy'}],reward:100}}});A.equal(M.calculate(legacy)[0].xp,100);A.equal(M.calculate(legacy)[0].eligible,1);A.equal(M.calculate(legacy)[0].achievements.find(x=>x.id==='clutch').value,0);
// All named specialist goals are attainable using reviewed pool and days; no guesswork.
for(const profile of [...M.profiles,M.footballProfile]){const n=profile.names[0]||'FIFA 23',s=state(),g=add(s,n,profile.ids[0]||'');for(let i=1;i<=10;i++)for(const q of g.quests)plan(s,day(i),[task(g,q)]);const r=row(s,g);for(const d of profile.definitions){const a=r.achievements.find(x=>x.id===d.id);A(a.unlocked,`${n}: ${d.id} impossible with reviewed pool (${a.value}/${a.target}, ${a.days}/${a.daysTarget})`)}A.equal(r.achievements.find(x=>x.id==='veteran').unlocked,true)}
// No playtime interpretation and no funds; incomplete/deferred entries never create medals.
const empty=state(),g=add(empty,'Unknown game');A.equal(row(empty,g).xp,0);A.equal(row(empty,g).unlocked,0);A.equal(row(empty,g).achievements.length,4);
const fs=require('node:fs');const native=fs.readFileSync(require.resolve('../QuestRotation.cs'),'utf8'),html=fs.readFileSync(require.resolve('../web/index.html'),'utf8');for(const file of ['mastery-data.js','mastery.js']){A(html.includes('src="'+file+'"'));A(native.includes('{"/'+file+'","'+file+'"}'))}
console.log('PASS: Game Mastery XP attribution, settlement/undo/archive/delete, daily deduplication, historical migration, 12 reviewed profiles + older Ultimate Team, realistic targets and no mutation');
