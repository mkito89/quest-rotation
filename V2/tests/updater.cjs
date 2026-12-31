const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync(require('node:path').join(__dirname,'../web/app.js'),'utf8');
const code=app.slice(app.indexOf('let checkingUpdate=false,'),app.indexOf('function importData'));
const elements=new Map(),calls=[];
const element=()=>({hidden:false,disabled:false,textContent:'',classList:{toggle(){},add(){}},replaceChildren(){},append(){},removeAttribute(){}});
const $=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id)};
let meta={tag:'v2.4.0-beta.12',available:true,integrated:true};
let phases=[{phase:'downloading',bytes:5,total:10},{phase:'ready',bytes:10,total:10},{phase:'error'}];
const ctx={storeBuild:false,$ ,t:(de,en)=>de,canOnline:()=>true,el:element,button:element,document:{createTextNode:x=>x},AbortSignal,Promise,setTimeout:resolve=>resolve(),
fetch:async(url)=>{calls.push(url);return {ok:true,json:async()=>url.endsWith('/status')?phases.shift():meta}}};
vm.createContext(ctx);vm.runInContext(code,ctx);
(async()=>{
 await vm.runInContext('checkUpdate()',ctx);
 assert.deepEqual(calls,['/api/update'],'background check never downloads or installs');
 assert.equal($('update-install').hidden,false);
 await vm.runInContext('startPortableUpdate()',ctx);
 assert.deepEqual(calls,['/api/update','/api/update/prepare','/api/update/status','/api/update/status','/api/update/apply','/api/update/status']);
 assert.equal($('update-progress').hidden,true);assert.match($('update-status').textContent,/nicht abgeschlossen/);
 calls.length=0;meta={store:true,available:false};
 await vm.runInContext('checkUpdate()',ctx);assert.equal($('update-install').hidden,true);assert.match($('update-status').textContent,/Microsoft Store/);
 await vm.runInContext('startPortableUpdate()',ctx);assert.deepEqual(calls,['/api/update']);
 calls.length=0;ctx.storeBuild=true;ctx.canOnline=()=>false;
 await vm.runInContext('updateUi();checkUpdate()',ctx);
 assert.equal($('check-update').textContent,'Update im Store prüfen');assert.deepEqual(calls,[],'Store never auto-checks GitHub or opens on startup');
 await vm.runInContext('checkUpdate(true)',ctx);assert.deepEqual(calls,['/api/store/open']);assert.match($('update-status').textContent,/Microsoft Store geöffnet/);
 ctx.t=(de,en)=>en;await vm.runInContext('updateUi()',ctx);assert.equal($('check-update').textContent,'Check for updates in Store');
 await vm.runInContext('startPortableUpdate()',ctx);assert.deepEqual(calls,['/api/store/open']);
 console.log('PASS: explicit update opt-in, download/verify/apply phases, recovery message, and Store separation');
})().catch(err=>{console.error(err);process.exitCode=1});
