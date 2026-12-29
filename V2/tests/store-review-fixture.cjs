// Hosted CI only. Build a deterministic save with the actual prior Store engine,
// then validate the new native app's persisted state after MSIX upgrade.
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const [mode,baseline,file]=process.argv.slice(2);
if(mode==='seed'){
 const E=require(path.resolve(baseline,'V2/web/engine.js')), C=require(path.resolve(baseline,'V2/web/catalog.js'));
 const s=E.defaultState();s.settings.profile='chill';s.settings.online=false;s.settings.sound=false;s.settings.target=4;
 for(const [name,id] of [['CS2','730'],['TFT',''],['EA FC 27',''],['Assetto Corsa EVO','']])E.addGame(s,{name,steamAppId:id,quests:C.ideas(name,'',id)});
 const p=E.generate(s,{rng:()=>.1});for(let i=0;i<4;i++)assert(E.toggle(p,i));assert.equal(E.balance(s),700);assert(E.closeSession(s,p,'archive'));
 const next=E.generate(s,{rng:()=>.1});assert(E.setProgress(next,0,50));assert.equal(E.balance(s),700);
 fs.writeFileSync(file,JSON.stringify({savedAt:Date.now(),data:s}));console.log('Seeded existing Store history: 700 XP and active 50% progress, four games.');
}else if(mode==='verify'){
 const E=require('../web/engine'),M=require('../web/mastery');const s=E.restore(JSON.parse(fs.readFileSync(file,'utf8')).data);
 assert.equal(s.settings.profile,'chill');assert.equal(s.games.length,4);assert.equal(E.balance(s),700);assert.equal(E.current(s).quests[0].progress,50);
 const mastery=M.calculate(s);assert.equal(mastery.length,4);assert(mastery.every(r=>r.xp===175&&r.done===1&&r.unlocked===1));
 assert.equal(mastery.reduce((sum,r)=>sum+r.xp,0),E.balance(s));
 console.log('PASS: Old Store save survived MSIX upgrade; existing 700 XP assigned as 175 per game, medals and active progress intact.');
}else throw Error('Expected seed or verify');
