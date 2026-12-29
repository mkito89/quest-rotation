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
 assert.deepEqual(beacons.map(x=>x.url),['/api/state']);
 assert.equal(JSON.parse(await beacons[0].body.text()).data.xp,150);
 assert.ok(!beacons.some(x=>x.url==='/api/browser-close'));
 // Deliberately keep a disk write in flight, then issue rapid snapshots.
 let release;const posts=[];
 ctx.fetch=async(url,options)=>{
  if(options?.method==='POST'){
   posts.push(JSON.parse(options.body));
   if(posts.length===1)await new Promise(r=>release=r);
  }
  return {ok:true,headers:{get:()=> 'application/json'},json:async()=>null};
 };
 // Drain any earlier writes before exercising a fresh VM.
 await new Promise(r=>setImmediate(r));
 const ctx2={...ctx,window:{addEventListener(){}},localStorage:{getItem:()=>null,setItem(){}}};
 await vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/desktop.js'),'utf8'),ctx2);
 const second=ctx2.window.questDesktop;
 second.save({xp:1});second.save({xp:2});second.save({xp:3});second.save({xp:4});
 assert.equal(posts.length,1);assert.equal(second.prepareClose().data.xp,4);second.resumeAfterClose();
 release();await new Promise(r=>setImmediate(r));
 assert.deepEqual(posts.map(p=>p.data.xp),[1,4]);assert(posts[1].savedAt>posts[0].savedAt);
 console.log('PASS: shutdown snapshot and rapid save coalescing keep the most recent data.');

})().catch(err=>{console.error(err);process.exitCode=1});
