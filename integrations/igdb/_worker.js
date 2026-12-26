// Cloudflare Pages advanced-mode worker. Deploy only with IGDB secrets configured.
let token, tokenUntil=0, tokenRequest, nextRequest=0;
const json=(value,status=200,cache='no-store')=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':cache,'X-Content-Type-Options':'nosniff'}});
const titleKey=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g,'');
const restricted=name=>/^(leagueoflegends|teamfighttactics|tft$|lol$)/.test(titleKey(name));
const validQuery=q=>typeof q==='string'&&q.trim().length>=2&&q.length<=100&&!/[\x00-\x1f\x7f]/.test(q);
const imageId=id=>typeof id==='string'&&/^co[a-z0-9]{1,30}$/.test(id)?id:'';
export function normalizeGames(rows,query=""){
 const key=titleKey(query),specific=query.trim().split(/\s+/).length>1;
 const score=g=>(key&&titleKey(g.name)===key?(specific?1000000:20):0)+(key&&titleKey(g.name).includes(key)?100:0)+Math.min(100000,Math.max(0,Number(g.total_rating_count)||0));
 return (Array.isArray(rows)?rows:[]).filter(g=>Number.isSafeInteger(g?.id)&&g.id>0&&typeof g.name==='string'&&g.name.trim()).sort((a,b)=>score(b)-score(a)).slice(0,12).map(g=>({
  igdbId:String(g.id),name:g.name.trim().slice(0,160),
  year:Number.isFinite(g.first_release_date)?new Date(g.first_release_date*1000).getUTCFullYear():null,
  platforms:(Array.isArray(g.platforms)?g.platforms:[]).map(p=>typeof p?.name==='string'?p.name.slice(0,80):'').filter(Boolean).slice(0,20),
  genres:(Array.isArray(g.genres)?g.genres:[]).map(x=>typeof x?.name==='string'?x.name.slice(0,80):'').filter(Boolean).slice(0,20),
  coverId:restricted(g.name)?'':imageId(g.cover?.image_id)
 }));
}
async function auth(env){
 if(token&&Date.now()<tokenUntil)return token;
 if(!tokenRequest)tokenRequest=(async()=>{
  const r=await fetch('https://id.twitch.tv/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.IGDB_CLIENT_ID,client_secret:env.IGDB_CLIENT_SECRET,grant_type:'client_credentials'}),redirect:'error',signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('Authentication unavailable');
  const data=await r.json();if(typeof data.access_token!=='string'||!Number.isFinite(data.expires_in))throw Error('Invalid token');
  token=data.access_token;tokenUntil=Date.now()+Math.max(0,data.expires_in-60)*1000;return token;
 })().finally(()=>{tokenRequest=null});
 return tokenRequest;
}
export default {async fetch(request,env,ctx){
 const url=new URL(request.url);
 if(url.pathname!=='/api/game-search')return env.ASSETS.fetch(request);
 if(request.method!=='GET')return json({error:'Method not allowed'},405);
 if(!env.IGDB_CLIENT_ID||!env.IGDB_CLIENT_SECRET)return json({error:'Search not configured'},503);
 const q=url.searchParams.get('q')?.trim();
 if(!validQuery(q))return json({error:'Invalid search'},400);
 // No APICalypse syntax from the user; remove delimiters and escape quoted strings.
 const safe=q.replace(/["\\;{}]/g,' ').replace(/\s+/g,' ').trim();
 if(safe.length<2)return json({error:'Invalid search'},400);
 const cacheKey=new Request(url.origin+'/api/game-search?q='+encodeURIComponent(safe.toLowerCase())+'&revision=3');
 try{
  const cache=globalThis.caches?.default;
  const cached=cache&&await cache.match(cacheKey);if(cached)return cached;
  // Per-isolate pacing; production also requires an edge rate limit.
  const scheduled=Math.max(Date.now(),nextRequest);if(scheduled-Date.now()>1500)return json({error:'Search busy'},429);
  nextRequest=scheduled+300;await new Promise(r=>setTimeout(r,Math.max(0,scheduled-Date.now())));
  const bearer=await auth(env);
  const r=await fetch('https://api.igdb.com/v4/games',{method:'POST',headers:{'Client-ID':env.IGDB_CLIENT_ID,Authorization:'Bearer '+bearer,'Content-Type':'text/plain'},body:'search "'+safe+'"; fields name,cover.image_id,platforms.name,genres.name,first_release_date,total_rating_count; limit 100;',redirect:'error',signal:AbortSignal.timeout(7000)});
  if(r.status===401){token=null;tokenUntil=0;}if(!r.ok)return json({error:'Search unavailable'},503);
  const result=json({games:normalizeGames(await r.json(),safe)},200,'public, max-age=86400');
  if(cache)ctx.waitUntil(cache.put(cacheKey,result.clone()));return result;
 }catch{return json({error:'Search unavailable'},503)}
}};
