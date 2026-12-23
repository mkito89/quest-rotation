const assert=require('node:assert/strict');
const C=require('../web/catalog.js'),E=require('../web/engine.js');
global.QRCatalog=C;const R=require('../web/research.js');
assert(C.profiles.length>=40);
assert(C.profiles.reduce((n,p)=>n+p.quests.length,0)>=250);
for(const p of C.profiles){
 assert(p.quests.length>=5,p.names[0]);
 assert.equal(new Set(p.quests.map(q=>q.title)).size,p.quests.length);
 assert(p.quests.every(q=>q.quality==='game'&&q.description.length>15&&q.minutes<=45));
 assert(p.quests.some(q=>q.type==='win'||q.type==='skill'));
 assert(p.quests.some(q=>q.difficulty==='hard'||q.difficulty==='normal'));
}
assert.equal(C.find('cs2').names[0],'Counter-Strike 2');assert.equal(C.find('localized title','730').names[0],'Counter-Strike 2');
assert.equal(C.find('PoE').names[0],'Path of Exile');assert.equal(C.find('PoE2').names[0],'Path of Exile 2');
assert.equal(C.ideas('Unknown game','racing')[0].quality,'genre');assert.equal(C.ideas('Unknown game','')[0].quality,'fallback');
assert(C.ideas('ARC Raiders','rpg').every(q=>q.quality==='game'));assert(C.ideas('ARC Raiders','').some(q=>q.title==='Zero to Hero'));
let s=E.defaultState();E.addGame(s,{name:'CS2',steamAppId:'730',quests:[{title:'Generic',description:'Old quest'}]});E.addGame(s,{name:'TFT',quests:[{title:'Generic',description:'Old quest'}]});
s.settings.target=2;const p=E.generate(s);const saved=p.quests[0];E.toggle(p,0);E.refreshPool(s,C);assert.equal(p.quests[0].title,saved.title);assert(p.quests[0].done);assert(p.quests[1].quality==='game');assert(s.games.every(g=>g.quests.every(q=>q.quality==='game')));
E.toggle(p,1);const xp=E.balance(s);E.refreshPool(s,C);assert.equal(E.balance(s),xp);
let challenge=E.defaultState();E.addGame(challenge,{name:'CS2',quests:C.ideas('CS2','')});challenge.settings.mode='challenge';assert.equal(E.generate(challenge).quests[0].difficulty,'hard');
let relaxed=E.defaultState();E.addGame(relaxed,{name:'CS2',quests:C.ideas('CS2','')});relaxed.settings.mode='relaxed';assert.equal(E.generate(relaxed).quests[0].difficulty,'easy');
assert.equal(R.generate([{title:'Best build of the season'}],{name:'CS2'},'shooter').length,0);
assert.equal(R.generate([{title:'Win 10 games challenge'}],{name:'CS2'},'shooter').length,0);
assert.equal(R.generate([{title:'Win two matches challenge',url:'https://example.com',date:'2026-12-22'}],{name:'CS2'},'shooter')[0].title,'2 Match-Siege');
assert.equal(R.generate([{title:'Get 10 headshots'}],{name:'TFT'},'strategy').length,0);
assert.equal(R.profileQuests({name:'CS2',id:'730'},'shooter').length,0);
assert(R.profileQuests({name:'Unknown title',source:{url:'https://example.com'}},'racing').every(q=>q.quality==='genre'));
assert(C.ideas('DRAGON BALL: Sparking! ZERO','').every(q=>q.quality==='game'));
console.log('PASS: 42+ game profiles, difficulty, source quality, exact identification, legacy migration and existing rewards.');
