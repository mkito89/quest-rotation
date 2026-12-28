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

// Structural UI regression: everyday actions stay visible; optional controls are collapsed.
{
 const fs=require('node:fs'),vm=require('node:vm');
 const src=fs.readFileSync(require('node:path').join(__dirname,'../web/app.js'),'utf8');
 class Element {
  constructor(tag,cls='',str=''){this.tag=tag;this.className=cls;this.textContent=str;this.children=[];this.dataset={};this.style={};this.attrs={};this.open=false;this.classList={add:c=>{this.className+=' '+c}}}
  append(...xs){this.children.push(...xs)}
  replaceChildren(...xs){this.children=xs}
  setAttribute(k,v){this.attrs[k]=v}
  querySelectorAll(){return this.walk().filter(x=>x.tag==='details'&&x.className==='quest-options'&&x.open)}
  walk(){return this.children.flatMap(x=>[x,...x.walk()])}
 }
 const ui=E.defaultState();ui.settings.target=1;
 E.addGame(ui,{name:'Example',steamAppId:'730',quests:[{title:'Explore',description:'Test'}]});
 let p=E.generate(ui);const nodes=new Map(),$=id=>{if(!nodes.has(id))nodes.set(id,new Element('div'));return nodes.get(id)};
 let redraw,notices=[],textDrawn=[];
 const env={E,M:require('../web/mastery.js'),s:ui,plan:()=>p,$,t:(de,en)=>ui.settings.language==='en'?en:de,nf:String,
  el:(...args)=>new Element(...args),button:(label,cls,fn,disabled=false)=>Object.assign(new Element('button',cls,label),{onclick:fn,disabled}),
  typeLabel:()=>'',difficulty:()=>'',sourceLink:()=>new Element('span'),cover:()=>new Element('div'),
  empty:()=>new Element('div'),save:()=>{},render:()=>redraw(),sound:()=>{},notify:m=>notices.push(m),swap:()=>{},
  document:{createElement:()=>({getContext:()=>({fillRect(){},fillText(v){textDrawn.push(v)},measureText(v){return {width:v.length}}}),toBlob:fn=>fn({})})},download:()=>{}};
 vm.createContext(env);vm.runInContext(src.slice(src.indexOf('const profileVisuals='),src.indexOf('function swap(p,i,kind)'))+'\n'+src.slice(src.indexOf('function share(p){'),src.indexOf('function lastComplete()'))+'\nthis.redraw=renderToday;this.shareTest=share;',env);redraw=env.redraw;
 redraw();let tree=$('quests').walk(),main=tree.find(x=>x.className==='quest-main'),options=tree.find(x=>x.className==='quest-options');
 assert.equal(options.open,false);assert.equal(main.children[0].dataset.steamLaunch,'730');assert.equal(main.children[0].textContent,'▶ Spiel starten');
 assert.deepEqual(main.children[1].children.map(x=>x.textContent),['✓ Erledigt','Nächstes Mal']);
 assert(options.walk().some(x=>x.textContent==='Fixieren'));assert(options.walk().some(x=>x.textContent==='Spiel tauschen'));assert(options.walk().some(x=>x.tag==='select'));
 options.open=true;options.walk().find(x=>x.textContent==='Fixieren').onclick();tree=$('quests').walk();options=tree.find(x=>x.className==='quest-options');assert(options.open);assert(p.quests[0].locked);
 tree.find(x=>x.textContent==='Nächstes Mal'&&x.tag==='button').onclick();assert(E.resolved(p));assert(notices.some(x=>x.includes('Beim nächsten Mal')));
 env.shareTest(p);assert(textDrawn.some(x=>x.includes('https://quest-rotation.pages.dev')));assert(!textDrawn.some(x=>x.includes('mkito89.github.io')));
 ui.settings.language='en';redraw();assert($('quests').walk().some(x=>x.textContent==='Next time'));assert($('quests').walk().some(x=>x.textContent==='▶ Launch game'));assert($('quests').walk().some(x=>x.textContent==='More options'));
 console.log('PASS: collapsed optional controls, primary outcomes, Steam launch, expansion continuity, localized labels and current result-image URL');
}

