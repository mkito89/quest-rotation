const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
(async()=>{
 const events={}, calls=[], beacons=[], storage=new Map();
 const element=()=>({classList:{add(){},remove(){},toggle(){}},textContent:''});
 const window={addEventListener:(name,fn)=>events[name]=fn};
 const ctx={window, Blob, location:{protocol:'http:'},document:{getElementById:element,createElement:()=>({}),head:{appendChild(){}}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  fetch:async(url,options)=>{calls.push({url,options});return {ok:true,headers:{get:()=> 'application/json'},json:async()=>null}},
  navigator:{onLine:true,sendBeacon:(url,body)=>{beacons.push({url,body});return true}},
  setInterval:()=>0};
 await vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/desktop.js'),'utf8'),ctx);
 const api=window.questDesktop;
 assert.equal(api.load(),null);
 api.save({xp:100});
 const saved=api.prepareClose();
 assert.equal(saved.data.xp,100);
 api.save({xp:500});
 assert.equal(api.load().xp,100);
 events.pagehide({persisted:false});
 assert.equal(beacons.length,0);
 api.resumeAfterClose();
 api.save({xp:150});
 assert.equal(api.load().xp,150);
 assert.ok(api.prepareClose().savedAt>saved.savedAt);
 api.resumeAfterClose();
 events.pagehide({persisted:true});
 assert.equal(beacons.length,0);
 events.pagehide({persisted:false});
 assert.deepEqual(beacons.map(x=>x.url),['/api/state','/api/browser-close']);
 assert.equal(JSON.parse(await beacons[0].body.text()).data.xp,150);
 events.pageshow();
 assert.ok(calls.filter(x=>x.url==='/api/ping').length>=2);
 console.log('Shutdown frontend tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1});
