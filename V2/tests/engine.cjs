const assert=require('node:assert/strict'),E=require('../web/engine.js');
const make=(name,n=3)=>({name,quests:Array.from({length:n},(_,i)=>({title:'Quest '+i,description:'Test '+i,minutes:20}))});
let s=E.defaultState();assert.equal(E.generate(s),null);
for(const name of ['Alpha','Bravo','Charlie','Delta','Echo'])E.addGame(s,make(name));
assert.equal(s.games.length,5);E.addGame(s,make('alpha'));assert.equal(s.games.length,5);
const p=E.generate(s,{rng:()=>.1});assert.equal(p.quests.length,3);assert.equal(new Set(p.quests.map(q=>q.game)).size,3);
assert.equal(E.generate(s),p);const before=p.quests[0].title;assert(E.swap(s,p,0,'quest',()=>.1));assert.notEqual(p.quests[0].title,before);
p.quests[0].locked=true;assert(!E.swap(s,p,0,'game'));p.quests[0].locked=false;
const beforeGame=p.quests[0].game;assert(E.swap(s,p,0,'game',()=>.1));assert.notEqual(p.quests[0].game,beforeGame);
p.paused=true;assert(!E.toggle(p,0));p.paused=false;
for(let i=0;i<3;i++)assert(E.toggle(p,i));assert.equal(E.balance(s),450);assert.equal(E.generate(s,{force:true}),p);assert(E.toggle(p,0));assert.equal(E.balance(s),0);assert(E.toggle(p,0));assert.equal(E.balance(s),450);
let next=E.generate(s,{date:'2099-01-01',rng:()=>.1});assert(next.quests.some(q=>!p.quests.some(x=>x.game===q.game)));assert.equal(E.history(s).length,1);
const old={version:3,target:2,sound:false,games:[{id:'a',name:'Alpha',quests:[[20,'Old Quest','Description']]}],archive:[],days:{'2025-01-01':{quests:[{game:'a',name:'Alpha',title:'Old Quest',done:true,minutes:20}],reward:100}}};
const migrated=E.restore(old);assert.equal(E.balance(migrated),100);assert.equal(migrated.settings.sound,false);assert.equal(migrated.settings.target,2);assert.equal(migrated.games[0].quests[0].title,'Old Quest');
assert.equal(E.balance(E.restore(JSON.parse(JSON.stringify(migrated)))),100);
assert.equal(E.source({url:'javascript:alert(1)'}),null);assert.equal(E.appid('0'),'');assert.equal(E.appid('730'),'730');
assert.throws(()=>E.restore({games:[]}));
assert.equal(E.reward(1),100);assert.equal(E.reward(2),250);assert.equal(E.reward(3),450);assert.equal(E.reward(5),1000);
console.log('PASS: empty library, no duplicates, unique games, stable daily rotation, swaps, locking, pause, rewards/undo, recency, history, migration and save validation');

// Multiple sessions per day: closing a session is explicit and persists across restart.
let multi=E.defaultState();for(const n of ['A','B','C','D','E','F'])E.addGame(multi,make(n));
let first=E.generate(multi,{rng:()=>.1});assert(!E.closeSession(multi,first));assert.equal(E.startNext(multi),null);
first.quests.forEach((q,i)=>E.toggle(first,i));
let second=E.startNext(multi,()=>.1);
assert(second&&second.id!==first.id&&second.date===first.date);assert(first.archived);assert.equal(E.current(multi),second);assert.equal(E.balance(multi),450);assert.equal(E.history(multi).length,1);assert(!E.toggle(first,0));assert(second.quests.every(q=>!first.quests.some(x=>x.game===q.game)));
second.quests.forEach((q,i)=>E.toggle(second,i));assert.equal(E.balance(multi),900);
assert(E.closeSession(multi,second));assert(!E.closeSession(multi,second));assert.equal(E.current(multi),null);
multi=E.restore(JSON.parse(JSON.stringify(multi)));assert.equal(E.autoGenerate(multi),null);assert.equal(E.balance(multi),900);assert.equal(E.history(multi).length,2);
let third=E.generate(multi);assert(third&&third.date===E.day());third.quests.forEach((q,i)=>E.toggle(third,i));assert.equal(E.balance(multi),1350);
assert(E.closeSession(multi,third,'delete'));assert.equal(E.balance(multi),900);assert.equal(E.history(multi).length,2);assert.equal(E.stats(multi).rotations,2);
multi=E.restore(JSON.parse(JSON.stringify(multi)));assert.equal(E.current(multi),null);assert.equal(E.autoGenerate(multi),null);assert(E.autoGenerate(multi,'2099-01-02'));
let blocked=E.defaultState();E.addGame(blocked,make('Only'));let single=E.generate(blocked);E.toggle(single,0);blocked.games[0].enabled=false;
assert.equal(E.startNext(blocked),null);assert.equal(E.current(blocked),single);assert(E.closeSession(blocked,single));assert.equal(E.balance(blocked),100);
console.log('PASS: same-day sessions, archive and restart, persistent manual closure, delete XP/history, immutable archive, next-day auto-generation and empty-library handling');

// 2.3 progression and viewer choice
let advanced=E.defaultState();for(const n of ['A','B','C','D','E'])E.addGame(advanced,make(n));
let session=E.generate(advanced), task=session.quests[0];assert(E.setProgress(session,0,50));assert.equal(E.progress(task),50);
assert(!E.swap(advanced,session,0,'game'));assert.equal(E.generate(advanced,{force:true}),session);
assert(E.rate(advanced,task,1));assert.equal(E.rating(advanced,task),1);
E.toggle(session,0);assert.equal(E.progress(task),100);E.toggle(session,0);assert.equal(E.progress(task),50);
advanced.settings.profile='adventure';advanced=E.restore(JSON.parse(JSON.stringify(advanced)));session=E.current(advanced);
assert.equal(advanced.settings.profile,'adventure');assert.equal(E.progress(session.quests[0]),50);assert.equal(E.rating(advanced,session.quests[0]),1);
const alt=advanced.games.find(g=>!session.quests.some(q=>q.game===g.id));
assert(!E.chooseGame(advanced,session,0,alt.id));assert(!E.chooseGame(advanced,session,1,session.quests[2].game));
assert(E.chooseGame(advanced,session,1,alt.id));assert.equal(new Set(session.quests.map(q=>q.game)).size,3);
assert.equal(E.rank(2500).name,'Explorer');assert.equal(E.rank(100000).next,null);
const prior=session.quests[2];E.refreshPool(advanced,{enrich:g=>g.quests});assert.equal(session.quests[2],prior);
assert.equal(E.restore({version:4,games:[],plans:[],settings:{}}).settings.profile,'balanced');
console.log('PASS: V2.3 profiles, ratings, ranks, progress, viewer choice and migration');


// Buddy outcomes: no obligation, no automatic rating, no loss of existing XP.
let buddy=E.defaultState();for(const n of ['One','Two','Three','Four'])E.addGame(buddy,make(n));
let priorBuddy=E.generate(buddy);priorBuddy.quests.forEach((q,i)=>E.toggle(priorBuddy,i));assert(E.closeSession(buddy,priorBuddy));const priorXp=E.balance(buddy);
let bp=E.generate(buddy);assert(E.toggle(bp,0));assert(E.setProgress(bp,1,75));bp.quests[1].locked=true;
const savedQuest=bp.quests[1];assert(E.nextTime(bp,1));assert(!E.nextTime(bp,1));assert(!E.toggle(bp,1));assert(!E.setProgress(bp,1,25));assert(!E.swap(buddy,bp,1,'quest'));assert.equal(E.rating(buddy,savedQuest),0);
E.refreshPool(buddy,{enrich:g=>g.quests});assert.equal(bp.quests[1],savedQuest);assert.equal(E.generate(buddy,{force:true}),bp);
buddy=E.restore(JSON.parse(JSON.stringify(buddy)));bp=E.current(buddy);assert(bp.quests[1].nextTime);assert.equal(E.progress(bp.quests[1]),75);assert.equal(E.balance(buddy),priorXp);
assert(E.undoNextTime(bp,1));assert(!bp.quests[1].nextTime);assert(E.nextTime(bp,1));bp.paused=true;assert(E.nextTime(bp,2));assert(!bp.paused);
assert(E.resolved(bp));assert(!E.completed(bp));assert.equal(bp.reward,100);assert.equal(E.balance(buddy),priorXp+100);assert.equal(E.stats(buddy).done,4);
assert(E.startNext(buddy));assert(bp.archived);assert(!E.undoNextTime(bp,1));assert(!E.nextTime(bp,0));
let onlyLater=E.current(buddy);onlyLater.quests.forEach((q,i)=>assert(E.nextTime(onlyLater,i)));assert(E.resolved(onlyLater));assert(onlyLater.endedAt);assert.equal(onlyLater.reward,0);assert(E.history(buddy).includes(onlyLater));assert(E.closeSession(buddy,onlyLater));
buddy=E.restore(JSON.parse(JSON.stringify(buddy)));assert.equal(E.balance(buddy),priorXp+100);assert.equal(E.current(buddy),null);assert.equal(E.autoGenerate(buddy),null);
console.log('PASS: Next time, locked/started/paused tasks, persistent status, undo, no penalties or auto-rating, partial XP, all deferred, archive and next session');
