const assert=require('node:assert/strict');
const E=require('../web/engine.js');
const s=E.defaultState();s.settings.target=1;s.settings.profile='chill';
const g=E.addGame(s,{name:'Fixture',quests:[
 {title:'Easy one',difficulty:'easy',quality:'game'},
 {title:'Easy two',difficulty:'easy',quality:'game'},
 {title:'Hard one',difficulty:'hard',quality:'game'},
 {title:'Hard two',difficulty:'hard',quality:'game'}
]});
const p=E.generate(s,{rng:()=>0});assert.equal(p.profile,'chill');assert.equal(p.quests[0].difficulty,'easy');
s.settings.profile='competitive';assert.equal(p.profile,'chill');
assert(E.swap(s,p,0,'quest',()=>0));assert.equal(p.quests[0].difficulty,'easy');
E.toggle(p,0);assert(E.resolved(p));const xp=E.balance(s);
const next=E.startNext(s,()=>.95);assert.equal(next.profile,'competitive');assert.equal(next.quests[0].difficulty,'hard');assert.equal(p.profile,'chill');assert(p.archived);
const restored=E.restore(JSON.parse(JSON.stringify(s)));assert.equal(E.balance(restored),xp);assert.equal(E.history(restored)[0].profile,'chill');assert.equal(E.current(restored).profile,'competitive');
const old=JSON.parse(JSON.stringify(s));delete old.plans[0].profile;old.plans[1].profile='invalid value';
const legacy=E.restore(old);assert.equal(legacy.plans[0].profile,null);assert.equal(legacy.plans[1].profile,null);assert.equal(E.balance(legacy),xp);
for(const key of ['balanced','chill','competitive','adventure','random']){
 const test=E.defaultState();test.settings.profile=key;E.addGame(test,g);assert.equal(E.generate(test).profile,key);
}
console.log('PASS: per-session profile snapshot, swaps retain original style, archive/restore and legacy unknown profile, no XP change');
