const assert=require('node:assert/strict');
const C=require('../web/catalog.js'),E=require('../web/engine.js');
const bundled=require('../web/catalog24-data.js'),json=require('../catalog/challenges.json');
global.QRCatalog=C;const R=require('../web/research.js');
assert.deepEqual(bundled,json,'offline pack and remote source must match');
assert(C.validSnapshot(bundled));assert.equal(C.revision,bundled.revision);
assert.equal(bundled.profiles.length,10);assert.equal(bundled.profiles.reduce((n,p)=>n+p.quests.length,0),200);
assert(C.profiles.length>=40);
for(const p of bundled.profiles){assert.equal(p.quests.length,20);assert.equal(new Set(p.quests.map(q=>q.title)).size,20);assert(p.quests.every(q=>q.anchor&&q.requirement&&q.source.kind==='mechanic'&&q.quality==='game'));}
assert(C.ideas('Assetto Corsa EVO').some(q=>q.title==='König von Spa'));
assert(C.ideas('Assetto Corsa EVO').some(q=>q.anchor==='Circuit of the Americas'));
for(const role of ['Driver','Pilot','Medic'])assert(C.ideas('WARDOGS').some(q=>q.anchor===role));
assert(C.ideas('Path of Exile 2').some(q=>q.anchor==='Regal Orb'));
assert.equal(C.find('cs2').names[0],'Counter-Strike 2');assert.equal(C.find('localized title','730').names[0],'Counter-Strike 2');
assert.equal(C.find('PoE').names[0],'Path of Exile');assert.equal(C.find('PoE2').names[0],'Path of Exile 2');
assert.equal(C.ideas('Unknown game','racing').length,0);assert.equal(C.ideas('Unknown game','').length,0);
assert.equal(R.generate([{title:'Win two matches'}],{name:'CS2'},'shooter').length,0);
assert.equal(R.profileQuests({name:'Unknown title',source:{url:'https://example.com'}},'racing').length,0);
const s=E.defaultState();const unknown=E.addGame(s,{name:'Unknown',quests:C.ideas('Unknown')});assert(unknown);assert.equal(E.eligible(s).length,0);assert.equal(E.generate(s),null);
let g=E.addGame(s,{name:'Assetto Corsa EVO',quests:[{title:'Zeitvergleich',description:'Old quest',quality:'genre'}]});
E.addGame(s,{name:'WARDOGS',quests:[{title:'Projekt abschließen',description:'Old quest',quality:'genre'}]});s.settings.target=2;
const p=E.generate(s,{rng:()=>.1});const protectedTask=p.quests[0];E.setProgress(p,0,50);E.refreshPool(s,C);assert.equal(p.quests[0],protectedTask);assert(p.quests[1].revision===C.revision);assert(p.quests[1].anchor);assert.equal(g.quests.length,20);
E.toggle(p,0);E.toggle(p,1);const xp=E.balance(s);E.refreshPool(s,C);assert.equal(E.balance(s),xp);assert.equal(p.quests[0],protectedTask);assert(E.closeSession(s,p));
let next=E.generate(s,{rng:()=>.1});assert(next.quests.every(q=>q.revision===C.revision));let task=next.quests[0];assert(E.rate(s,task,-2));assert(E.swap(s,next,0,'quest',()=>.1));assert.notEqual(next.quests[0].title,task.title);let saved=E.restore(JSON.parse(JSON.stringify(s)));assert.equal(E.rating(saved,task),-2);assert(saved.plans[1].quests[0].requirement);assert.equal(saved.plans[1].quests[0].source.kind,'mechanic');
// Bad snapshots are atomic, stale catalogs cannot overwrite newer content.
const broken=structuredClone(bundled);broken.revision++;broken.profiles[0].quests[0].source.url='javascript:alert(1)';assert(!C.install(broken));assert.equal(C.revision,bundled.revision);
const update=structuredClone(bundled);update.revision++;update.profiles.forEach(p=>p.quests.forEach(q=>q.revision=update.revision));update.profiles[0].quests[0].title='Spa Updated';assert(C.install(update));assert.equal(C.revision,update.revision);assert(C.ideas('Assetto Corsa EVO').some(q=>q.title==='Spa Updated'));assert(!C.install(bundled));
const dup=structuredClone(update);dup.revision++;dup.profiles.forEach(p=>p.quests.forEach(q=>q.revision=dup.revision));dup.profiles[1].names.push('Assetto Corsa EVO');assert(!C.install(dup));assert.equal(C.revision,update.revision);
console.log('PASS: complete offline/remote data parity, 200 reviewed tasks, 10 packs, exact aliases, unknown-game retention, no generic headlines, revision ordering, atomic validation, feedback, migration and XP protection');
