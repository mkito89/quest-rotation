const assert=require('node:assert/strict');
const endpoint='https://quest-rotation.pages.dev/api/game-search?q=';
async function search(q){
 const res=await fetch(endpoint+encodeURIComponent(q),{signal:AbortSignal.timeout(20000),headers:{'accept':'application/json'}});
 assert.equal(res.status,200,'IGDB endpoint HTTP '+res.status);const data=await res.json();assert.ok(Array.isArray(data.games));return data.games;
}
(async()=>{
 const exact=await search('The Legend of Zelda: Breath of the Wild');
 const game=exact.find(x=>x.name==='The Legend of Zelda: Breath of the Wild');
 assert.ok(game?.platforms.includes('Nintendo Switch')&&/^co[a-z0-9]+$/.test(game.coverId),'Exact Nintendo Switch match and cover required');
 const res=await fetch('https://images.igdb.com/igdb/image/upload/t_cover_big/'+game.coverId+'.jpg',{signal:AbortSignal.timeout(15000)});
 assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/^image\/jpeg/i);
 const bytes=new Uint8Array(await res.arrayBuffer());assert.ok(bytes.length>1000&&bytes.length<1024*1024&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255);
 const broad=await search('zelda');
 assert.ok(broad.some(x=>x.name==='The Legend of Zelda: Breath of the Wild'||x.name==='The Legend of Zelda: Tears of the Kingdom'),'Popular Zelda title in broad results');
 for(const name of ['Teamfight Tactics','League of Legends']){
  const rows=await search(name);const exact=rows.find(x=>x.name.toLowerCase()===name.toLowerCase());
  assert.ok(exact,'Expected Riot title');assert.equal(exact.coverId,'','Riot artwork awaiting permission');
 }
 console.log('PASS: live IGDB title, platform, actual JPEG, broad search, Riot artwork remains disabled');
})().catch(e=>{console.error(e);process.exit(1)});
