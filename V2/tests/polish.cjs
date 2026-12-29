const assert=require('node:assert/strict'),E=require('../web/engine'),C=require('../web/catalog');
const today=E.day(),prior=new Date();prior.setDate(prior.getDate()-1);const yesterday=E.day(prior);
function setup(names=['CS2','Teamfight Tactics','EA FC 27','Assetto Corsa EVO']){
 const s=E.defaultState();s.settings.target=names.length;
 for(const name of names)E.addGame(s,{name,quests:C.ideas(name)});
 return s;
}
let s=setup();let p=E.generate(s,{date:yesterday,rng:()=>.1});const id=p.id,oldTitle=p.quests[0].title;assert(E.setProgress(p,0,50));assert(E.toggle(p,1));p.paused=true;
assert.equal(E.autoGenerate(s),p);assert.equal(E.generate(s,{force:true}),p);assert.equal(s.plans.length,1);
s=E.restore(JSON.parse(JSON.stringify(s)));p=E.current(s);assert.equal(p.id,id);assert.equal(p.quests[0].title,oldTitle);assert.equal(p.quests[0].progress,50);assert(p.paused);p.paused=false;
for(let i=0;i<p.quests.length;i++)if(!p.quests[i].done)assert(E.toggle(p,i));
assert.equal(E.current(s),p);assert.equal(E.balance(s),700);assert(E.toggle(p,0));assert.equal(E.balance(s),0);assert(E.toggle(p,0));assert.equal(E.current(s),p);assert(E.closeSession(s,p));assert.equal(s.closedDay,today);assert.equal(E.autoGenerate(s),null);
let next=E.generate(s);assert.equal(next.date,today);assert.equal(E.balance(s),700);
let untouched=setup(['CS2']);const before=E.generate(untouched,{date:yesterday});assert.equal(E.autoGenerate(untouched),before);const redrawn=E.generate(untouched,{force:true});assert.notEqual(redrawn.id,before.id);assert.equal(redrawn.date,today);
let deleted=setup(['CS2']);let carry=E.generate(deleted,{date:yesterday});assert(E.toggle(carry,0));assert(E.closeSession(deleted,carry,'delete'));assert.equal(E.autoGenerate(deleted),null);assert.equal(E.balance(deleted),0);
console.log('PASS: carry untouched/started/paused rotations across midnight and restart; redraw, undo, credit 700 XP, archive, delete, same-day closure');
function sample(profile,name,n=2000){
 const data=setup([name]);data.settings.profile=profile;const picks=[];
 for(let i=0;i<n;i++){data.plans=[];const q=E.generate(data,{rng:()=>i/n}).quests[0];picks.push(q)}
 return picks;
}
const cs=sample('competitive','CS2');assert.equal(new Set(cs.map(q=>q.title)).size,40);
const poe=sample('competitive','Path of Exile 2');assert.equal(new Set(poe.map(q=>q.title)).size,40);
assert(cs.filter(q=>q.difficulty==='hard').length>cs.filter(q=>q.difficulty==='easy').length/3);
const chill=sample('chill','CS2');assert(!chill.some(q=>q.difficulty==='hard'));assert(chill.filter(q=>q.difficulty==='easy').length>chill.filter(q=>q.difficulty==='normal').length);
const adv=sample('adventure','EA FC 27'),balanced=sample('balanced','EA FC 27');assert(adv.filter(q=>q.type==='experiment'||q.type==='discovery').length>balanced.filter(q=>q.type==='experiment'||q.type==='discovery').length);
let variety=setup(['CS2']);variety.settings.profile='chill';let f=E.generate(variety,{date:'2020-01-01',rng:()=>0});E.toggle(f,0);f.archived=true;
for(let i=0;i<12;i++)variety.plans.push({date:'2020-02-'+String(i+1).padStart(2,'0'),archived:true,quests:[{game:'OTHER',title:'Unrelated',done:true}],reward:100});
assert.notEqual(E.generate(variety,{rng:()=>0}).quests[0].title,f.quests[0].title);
let finite=E.defaultState();finite.settings.target=1;let g=E.addGame(finite,{name:'Tiny pool',quests:['A','B','C'].map(title=>({title,difficulty:'normal'}))});let titles=[];
for(let i=0;i<25;i++){let p=E.generate(finite,{rng:()=>0});titles.push(p.quests[0].title);assert(E.toggle(p,0));assert(E.closeSession(finite,p))}
assert(titles.every((t,i)=>!i||t!==titles[i-1]));assert.equal(new Set(titles).size,3);
E.rate(finite,{game:g.id,title:'A'},-2);for(let i=0;i<5;i++){let p=E.generate(finite,{rng:()=>0});assert.notEqual(p.quests[0].title,'A');E.toggle(p,0);E.closeSession(finite,p)}
console.log('PASS: expanded existing profile selection (CS2/PoE 2 40/40); weighted preferences, Chill safety, game-specific recency, small-pool cooldown and negative ratings');
const large=E.defaultState();large.settings.target=10;
for(const profile of C.profiles)E.addGame(large,{name:profile.names[0],quests:profile.quests});
for(let i=0;i<151;i++)E.addGame(large,{name:'Synthetic RPG '+i,genre:'rpg',quests:C.ideas('Synthetic RPG '+i,'rpg')});
for(let i=0;i<250;i++){let z=E.generate(large,{rng:()=>.1});assert.equal(new Set(z.quests.map(q=>q.game)).size,10);for(let j=0;j<10;j++)j%3===0?E.nextTime(z,j):E.toggle(z,j);E.closeSession(large,z)}
const snapshot=JSON.stringify(large),restored=E.restore(JSON.parse(snapshot));assert.deepEqual(E.stats(restored),E.stats(large));
assert.equal(E.stats(restored).rotations,250);assert.equal(E.stats(restored).done,1500);assert.equal(E.balance(restored),250*E.reward(6));
let affected=restored.games[0],unchanged=restored.games[1].quests;E.refreshPool(restored,C,affected.id);assert.equal(restored.games[1].quests,unchanged);
console.log('PASS: 200-game library, 250 rotations, 2,500 tasks, restore/XP equality, targeted pool refresh; snapshot bytes '+Buffer.byteLength(snapshot));

const M=require('../web/mastery');const start=performance.now(),mastery=M.calculate(restored);const elapsed=performance.now()-start;assert.equal(mastery.reduce((sum,r)=>sum+r.xp,0),E.balance(restored));assert.equal(mastery.reduce((sum,r)=>sum+r.done,0),1500);assert.equal(mastery.length,200);assert.deepEqual(M.calculate(E.restore(JSON.parse(snapshot))),M.calculate(large));console.log('PASS: Mastery matches global XP and existing history in 200-game/250-rotation stress case; calculation '+elapsed.toFixed(1)+'ms');
