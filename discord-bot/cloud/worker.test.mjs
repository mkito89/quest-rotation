import test from "node:test";
import assert from "node:assert/strict";
import {handle,verify,pickRelease,parseSteam,checkRelease,parseNews,checkNews} from "./worker.mjs";
const encoder=new TextEncoder();
const pair=await crypto.subtle.generateKey("Ed25519",true,["sign","verify"]);
const publicHex=Buffer.from(await crypto.subtle.exportKey("raw",pair.publicKey)).toString("hex");
const env={DISCORD_PUBLIC_KEY:publicHex};
const APP="1585348796064211096",GUILD="1585332415637885041";
async function signed(payload,stamp=String(Math.floor(Date.now()/1000)),tamper=false){
  const body=JSON.stringify(payload);
  const bytes=encoder.encode(stamp+body);
  const sig=Buffer.from(await crypto.subtle.sign("Ed25519",pair.privateKey,bytes)).toString("hex");
  return new Request("https://test.invalid/interactions",{method:"POST",headers:{"X-Signature-Ed25519":sig,"X-Signature-Timestamp":stamp},body:tamper?body+" ":body});
}
const interaction=(name,options=[])=>({type:2,application_id:APP,guild_id:GUILD,locale:"de",data:{name,options}});
test("health and signed PING",async()=>{
  assert.equal((await handle(new Request("https://test.invalid/"),env)).status,200);
  assert.deepEqual(await (await handle(await signed({type:1}),env)).json(),{type:1});
});
test("reject tampered, expired, missing signature",async()=>{
  for(const req of [await signed({type:1},undefined,true),await signed({type:1},"1000000000"),
    new Request("https://test.invalid/interactions",{method:"POST",body:"{}"})]){
    assert.equal((await handle(req,env)).status,401);
  }
  assert.equal(await verify(new Uint8Array(),"00","123",publicHex),false);
});
test("reject wrong guild, preserve private response",async()=>{
  const result=await (await handle(await signed({...interaction("help"),guild_id:"1"}),env)).json();
  assert.match(result.data.content,/only serves/);assert.equal(result.data.flags,64);
});
test("commands return safe ephemeral content and no mention parsing",async()=>{
  for(const name of ["download","challenge","roadmap","bug","feedback","help"]){
    const data=(await (await handle(await signed(interaction(name,[{name:"game",value:"<@123>"}])),env)).json()).data;
    assert.equal(data.flags,64);assert.deepEqual(data.allowed_mentions,{parse:[]});assert.ok(data.content.length>0);
    assert.ok(!data.content.includes("<@123>"));
  }
});
test("bug channel link respects configured guild and id",async()=>{
  const data=(await (await handle(await signed(interaction("bug")),{...env,BUG_CHANNEL_ID:"123456789012345678"})).json()).data;
  assert.equal(data.components[0].components[0].url,"https://discord.com/channels/"+GUILD+"/123456789012345678");
});
const ranked=Array.from({length:5},(_,i)=>({rank:i+1,appid:i+1,name:"Game "+(i+1),concurrent_in_game:100-i}));
test("steam parser validates rankings and rejects invalid",()=>{
  assert.equal(parseSteam({response:{ranks:ranked}})[0].count,100);
  assert.throws(()=>parseSteam({response:{ranks:ranked.slice(1)}}));
  assert.throws(()=>parseSteam({response:{ranks:ranked.map(r=>({...r,appid:1}))}}));
});
test("steam deferred response, mock API and interaction patch",async()=>{
  const prev=globalThis.fetch;let patch;
  globalThis.fetch=async (url,options)=>{
    if(url.startsWith("https://api.steampowered.com/"))return Response.json({response:{ranks:ranked}});
    if(url.startsWith("https://discord.com/api/v10/webhooks/")){patch=JSON.parse(options.body);return Response.json({});}
    throw Error("Unexpected URL");
  };
  try{
    let job;const res=await handle(await signed({...interaction("steam"),token:"mock-interaction-token"}),env,{waitUntil(p){job=p;}});
    assert.equal((await res.json()).type,5);await job;
    assert.match(patch.content,/Game 1/);assert.deepEqual(patch.allowed_mentions,{parse:[]});
  }finally{globalThis.fetch=prev;}
});
const release=(tag,when,draft=false,valid=true)=>({tag_name:tag,published_at:when,draft,assets:valid?[{name:"QuestRotation-Windows-demo.zip"}]:[]});
test("release selection",()=>{
  assert.equal(pickRelease([release("v1.4.0-beta.2","2026-03-01"),release("v1.4.0-beta.3","2026-04-01",true),release("v1.4.0-beta.4","2026-05-01",false,false)]).tag_name,"v1.4.0-beta.2");
});
test("release baseline, one update, no duplicate; no token needed",async()=>{
  const old=globalThis.fetch;let stored=null,posts=0,latest=release("v1.4.0-beta.2","2026-03-01");
  const env={RELEASE_WEBHOOK:"https://discord.com/api/webhooks/123456789012345678/test",RELEASE_STATE:{
    async get(){return stored?JSON.parse(stored):null;},async put(_key,value){stored=value;}
  }};
  globalThis.fetch=async(url,o)=>{
    if(url.startsWith("https://api.github.com/"))return Response.json([latest]);
    if(url.startsWith(env.RELEASE_WEBHOOK)){posts++;assert.deepEqual(JSON.parse(o.body).allowed_mentions,{parse:[]});return Response.json({});}
    throw Error("unexpected request");
  };
  try{
    assert.equal(await checkRelease({}),"not-configured");
    assert.equal(await checkRelease(env),"baseline");
    assert.equal(posts,0);
    latest=release("v1.4.0-beta.3","2026-04-01");
    assert.equal(await checkRelease(env),"announced");
    assert.equal(await checkRelease(env),"unchanged");
    assert.equal(posts,1);
  }finally{globalThis.fetch=old;}
});

test("community news validates IDs, length, schema and duplicate IDs",()=>{
  const entry={id:"2026-12-24-foundation-beta11",content:"Foundation"};
  assert.deepEqual(parseNews({schema:1,announcements:[entry]}),[entry]);
  for(const data of [{schema:2,announcements:[entry]},{schema:1,announcements:[entry,entry]},{schema:1,announcements:[{...entry,id:"invalid"}]},{schema:1,announcements:[{...entry,content:"x".repeat(1801)}]}])assert.throws(()=>parseNews(data));
});
test("news posts on first poll without release change, retries on failure, avoids duplicates and mentions",async()=>{
 const prev=globalThis.fetch,stored=new Map(),posts=[];
 const entry={id:"2026-12-24-foundation-beta11",content:"Foundation @everyone"};
 const env={RELEASE_WEBHOOK:"https://discord.com/api/webhooks/123456789012345678/test",RELEASE_STATE:{
   async get(key){return stored.has(key)?JSON.parse(stored.get(key)):null;},async put(key,value){stored.set(key,value);}
 }};
 let fail=true;
 globalThis.fetch=async (url,options)=>{
   if(url==="https://raw.githubusercontent.com/mkito89/quest-rotation/main/discord-bot/cloud/announcements.json")return Response.json({schema:1,announcements:[entry]});
   if(url.startsWith(env.RELEASE_WEBHOOK)){posts.push(JSON.parse(options.body));return fail?new Response("rate limit",{status:429}):Response.json({id:"message"});}
   throw Error("Unexpected destination");
 };
 try{
   assert.equal(await checkNews({}),"not-configured");
   await assert.rejects(checkNews(env));assert.equal(stored.size,0);
   fail=false;assert.equal(await checkNews(env),"announced");
   assert.equal(await checkNews(env),"unchanged");assert.equal(posts.length,2);
   assert.deepEqual(posts[1].allowed_mentions,{parse:[]});assert.match(posts[1].content,/Foundation/);
   assert.equal(stored.has("qr-last-release"),false);
   assert.equal(stored.has("qr-news:"+entry.id),true);
 }finally{globalThis.fetch=prev;}
});
test("bounded news batches keep pending entries for the next cron run",async()=>{
 const prev=globalThis.fetch,stored=new Map();let posts=0;
 const env={RELEASE_WEBHOOK:"https://discord.com/api/webhooks/123456789012345678/test",RELEASE_STATE:{get:async k=>stored.has(k)?true:null,put:async(k,v)=>stored.set(k,v)}};
 globalThis.fetch=async(url)=>url.startsWith(env.RELEASE_WEBHOOK)?(posts++,Response.json({})):Response.json({schema:1,announcements:[1,2,3].map(i=>({id:"2026-12-24-news-"+i,content:"News "+i}))});
 try{assert.equal(await checkNews(env),"announced");assert.equal(posts,2);assert.equal(await checkNews(env),"announced");assert.equal(posts,3);assert.equal(await checkNews(env),"unchanged");}finally{globalThis.fetch=prev;}
});
