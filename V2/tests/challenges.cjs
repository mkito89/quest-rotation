const assert=require('node:assert/strict');
const C=require('../web/catalog.js'),E=require('../web/engine.js');
const bundled=require('../web/catalog24-data.js'),json=require('../catalog/challenges.json');
global.QRCatalog=C;const R=require('../web/research.js');
assert.deepEqual(bundled,json,'offline pack and remote source must match');
assert(C.validSnapshot(bundled));assert.equal(C.revision,bundled.revision);
assert.equal(bundled.profiles.length,26);assert.equal(bundled.profiles.reduce((n,p)=>n+p.quests.length,0),866);
assert(C.profiles.length>=40);
assert.equal(C.profiles.reduce((n,p)=>n+p.quests.length,0),1003);
for(const p of bundled.profiles){assert(p.quests.length>=20&&p.quests.length<=60);assert.equal(new Set(p.quests.map(q=>q.title)).size,p.quests.length);assert(p.quests.every(q=>q.anchor&&q.requirement&&q.source.kind==='mechanic'&&q.quality==='game'));}
assert(C.ideas('Assetto Corsa EVO').some(q=>q.title==='König von Spa'));
assert(C.ideas('Assetto Corsa EVO').some(q=>q.anchor==='Circuit of the Americas'));
for(const role of ['Driver','Pilot','Medic'])assert(C.ideas('WARDOGS').some(q=>q.anchor===role));
assert(C.ideas('Path of Exile 2').some(q=>q.anchor==='Regal Orb'));
assert.equal(C.find('cs2').names[0],'Counter-Strike 2');assert.equal(C.find('localized title','730').names[0],'Counter-Strike 2');
assert.equal(C.find('PoE').names[0],'Path of Exile');assert.equal(C.find('PoE2').names[0],'Path of Exile 2');
assert(C.ideas('Unknown game','racing').every(q=>q.quality==='genre'));assert.equal(C.ideas('Unknown game','').length,0);
for(const [genre,pool] of Object.entries(C.genrePools)){
 assert(pool.length>=4,genre);assert(pool.every(q=>q.quality==='genre'&&q.anchor&&q.requirement&&q.description),genre);
 assert(pool.some(q=>q.difficulty==='easy'),genre);assert(pool.some(q=>q.difficulty==='hard'),genre);
 assert(pool.some(q=>q.type==='experiment'||q.type==='discovery'),genre);
 const state=E.defaultState();E.addGame(state,{name:'Unprofiled '+genre,genre,quests:C.ideas('Unprofiled '+genre,genre)});
 for(const profile of ['balanced','chill','competitive','adventure','random']){
  state.settings.profile=profile;const rotation=E.generate(state,{date:'2099-01-0'+(['balanced','chill','competitive','adventure','random'].indexOf(profile)+1),rng:()=>.1,force:true});assert.equal(rotation.profile,profile);assert(rotation.quests.every(q=>q.quality==='genre'&&pool.some(x=>x.title===q.title)));
 }
}
assert.equal(R.detectGenre({genres:'Action',description:'A tactical extraction shooter'}),'extraction');
assert.equal(R.detectGenre({genres:['Role-playing (RPG)','Adventure'],description:'An action RPG'}),'arpg');
assert.equal(R.detectGenre({genres:'Massively Multiplayer',description:'An MMORPG'}),'mmo');
assert.equal(R.detectGenre({genres:['Racing','Simulator']}),'racing');
assert.equal(R.detectGenre({description:'A journey requiring strategy and survival'}),'');
assert.equal(C.refineGenre('shooter','extraction'), 'extraction');assert.equal(C.refineGenre('shooter','extraction',true), 'shooter');assert.equal(C.refineGenre('rpg','racing'), 'rpg');
assert(C.ideas('EA FC 26','sports').every(q=>q.description.includes('Ultimate-Team')||q.requirement.includes('Ultimate Team')));
assert(C.ideas('FIFA 23','').every(q=>q.requirement.includes('Ultimate Team')));
const fc=C.ideas('EA FC 27');assert.equal(fc.length,40);
assert(fc.every(q=>/Ultimate Team|Rivals|Squad Battles|Moments/.test(q.requirement)));
assert(!fc.some(q=>/Anstoß|Karriere|Training Centre|Clubs|The Grounds/.test(q.description)));
assert(fc.some(q=>q.title==='Bronze-Überraschung'&&q.description.includes('Rivals')));
assert(fc.some(q=>q.title==='Der Joker'&&q.description.includes('eingewechselten')));
assert(C.ideas('CS2').some(q=>q.title==='Deathmatch Top 5'));
assert(C.ideas('Teamfight Tactics').length===32);
assert(C.ideas('TFT').some(q=>q.title==='Item Completion'));
for(const name of ['EA FC 27','EA FC 26','FIFA 23','FIFA 18','EA SPORTS FC 24'])assert(C.ideas(name,'sports').some(q=>q.title==='Lieblingsverein'&&q.requirement.includes('Ultimate Team')),name);
assert(C.ideas('CS2').find(q=>q.title==='Clutch-Moment').description.includes('1vX'));
assert(C.ideas('AC EVO').find(q=>q.title==='Leichtgewicht Spa').description.includes('10 Liter'));
assert(C.ideas('PoE2').some(q=>q.title==='Neue Klasse, neuer Start'));
assert.equal(C.find('localized title','3405340').names[0],'Megabonk');assert.equal(C.ideas('Megabonk').length,32);assert(C.ideas('Megabonk').every(q=>q.quality==='game'));
assert.equal(R.generate([{title:'Win two matches'}],{name:'CS2'},'shooter').length,0);
assert.equal(R.profileQuests({name:'Unknown title',source:{url:'https://example.com'}},'racing').length,0);
const u=E.defaultState();const unknown=E.addGame(u,{name:'Unknown',quests:[]});assert(unknown);E.refreshPool(u,C);assert.equal(E.eligible(u).length,0);assert.equal(E.generate(u),null);
unknown.genre='racing';E.refreshPool(u,C);assert.equal(E.eligible(u).length,1);const generic=E.generate(u,{rng:()=>.1});assert.equal(generic.quests[0].quality,'genre');assert(E.toggle(generic,0));assert.equal(E.balance(u),100);assert(E.closeSession(u,generic));for(const q of unknown.quests)E.rate(u,{...q,game:unknown.id},-2);assert.equal(E.eligible(u).length,0);const s=E.defaultState();
let g=E.addGame(s,{name:'Assetto Corsa EVO',quests:[{title:'Zeitvergleich',description:'Old quest',quality:'genre'}]});
E.addGame(s,{name:'WARDOGS',quests:[{title:'Projekt abschließen',description:'Old quest',quality:'genre'}]});s.settings.target=2;
const p=E.generate(s,{rng:()=>.1});const protectedTask=p.quests[0];E.setProgress(p,0,50);E.refreshPool(s,C);assert.equal(p.quests[0],protectedTask);assert(p.quests[1].revision===C.revision);assert(p.quests[1].anchor);assert.equal(g.quests.length,40);
E.toggle(p,0);E.toggle(p,1);const xp=E.balance(s);E.refreshPool(s,C);assert.equal(E.balance(s),xp);assert.equal(p.quests[0],protectedTask);assert(E.closeSession(s,p));
let next=E.generate(s,{rng:()=>.1});assert(next.quests.every(q=>q.revision===C.revision));let task=next.quests[0];assert(E.rate(s,task,-2));assert(E.swap(s,next,0,'quest',()=>.1));assert.notEqual(next.quests[0].title,task.title);let saved=E.restore(JSON.parse(JSON.stringify(s)));assert.equal(E.rating(saved,task),-2);assert(saved.plans[1].quests[0].requirement);assert.equal(saved.plans[1].quests[0].source.kind,'mechanic');
// A formerly unknown game gains a curated catalog without altering protected progress.
const migration=E.defaultState();const mb=E.addGame(migration,{name:'Megabonk',quests:[{title:'Kleine Spielrunde',description:'Old fallback',quality:'fallback'}]});const mp=E.generate(migration,{rng:()=>.1});assert.equal(mp.quests[0].quality,'fallback');E.refreshPool(migration,C);assert.equal(mp.quests[0].quality,'game');assert.equal(mb.quests.length,32);
const protectedState=E.defaultState();E.addGame(protectedState,{name:'Megabonk',quests:[{title:'Kleine Spielrunde',description:'Old fallback',quality:'fallback'}]});const pp=E.generate(protectedState,{rng:()=>.1});E.setProgress(pp,0,25);const before=pp.quests[0];E.refreshPool(protectedState,C);assert.equal(pp.quests[0],before);assert.equal(E.progress(pp.quests[0]),25);
const legacyGenre=E.defaultState();const racing=E.addGame(legacyGenre,{name:'Unprofiled racing title',genre:'racing',quests:[{title:'Kleine Spielrunde',description:'Old fallback',quality:'fallback'}]});const oldGenre=E.generate(legacyGenre,{rng:()=>.1});E.refreshPool(legacyGenre,C);assert.equal(oldGenre.quests[0].quality,'genre');assert(C.genrePools.racing.some(q=>q.title===oldGenre.quests[0].title));
const curated=E.defaultState();const curatedGame=E.addGame(curated,{name:'CS2',quests:[{title:'Clutch-Moment',description:'Win 1v2',quality:'game',revision:C.revision-1}]});const curatedPlan=E.generate(curated,{rng:()=>.1});const sameId=curatedPlan.quests[0].id;E.refreshPool(curated,C);assert.equal(curatedPlan.quests[0].id,sameId);assert(curatedPlan.quests[0].description.includes('1vX'));
// Bad snapshots are atomic, stale catalogs cannot overwrite newer content.
const broken=structuredClone(bundled);broken.revision++;broken.profiles[0].quests[0].source.url='javascript:alert(1)';assert(!C.install(broken));assert.equal(C.revision,bundled.revision);
const update=structuredClone(bundled);update.revision++;update.profiles.forEach(p=>p.quests.forEach(q=>q.revision=update.revision));update.profiles[0].quests[0].title='Spa Updated';assert(C.install(update));assert.equal(C.revision,update.revision);assert(C.ideas('Assetto Corsa EVO').some(q=>q.title==='Spa Updated'));assert(!C.install(bundled));
const dup=structuredClone(update);dup.revision++;dup.profiles.forEach(p=>p.quests.forEach(q=>q.revision=dup.revision));dup.profiles[1].names.push('Assetto Corsa EVO');assert(!C.install(dup));assert.equal(C.revision,update.revision);
console.log('PASS: complete offline/remote data parity, 866 source-linked tasks, 26 packs, exact aliases, genre selection and unknown-game retention, no generic headlines, revision ordering, atomic validation, feedback, migration and XP protection');
