(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.QR=api})(globalThis,()=>{
'use strict';
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const titleKey=s=>norm(s)||String(s||'').trim().toLowerCase();
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const reward=n=>n>0?Math.round(100*n*(1+(n-1)*.25)):0;
const multiplier=n=>n>0?1+(n-1)*.25:0;
const profiles=['balanced','chill','competitive','adventure','random'];
const profileKey=v=>profiles.includes(v)?v:null;
const defaultState=()=>({version:4,games:[],plans:[],closedDay:null,ratings:{},settings:{target:3,sound:true,volume:.45,language:'de',online:true,mode:'balanced',profile:'balanced',stream:false},migration:false});
const text=(v,max=200)=>String(v??'').trim().slice(0,max);
const platforms=['steam','epic','gog','riot','battlenet','ea','ubisoft','xboxpc','playstation','xbox','nintendo','other'];
const platformList=v=>[...new Set((Array.isArray(v)?v:[]).filter(x=>platforms.includes(x)))];
const appid=v=>/^[1-9]\d{0,9}$/.test(String(v))&&Number(v)<=4294967295?String(v):'';
const igdbCover=v=>/^co[a-z0-9]{1,30}$/.test(String(v))?String(v):'';
const source=s=>{try{if(!s||new URL(s.url).protocol!=='https:')return null;return {url:text(s.url,1000),title:text(s.title),provider:text(s.provider,60),kind:s.kind==='mechanic'?'mechanic':s.kind==='profile'?'profile':'community',date:text(s.date,60)}}catch{return null}};
const quest=q=>({title:text(Array.isArray(q)?q[1]:q?.title),description:text(Array.isArray(q)?q[2]:q?.description,1400),anchor:text(q?.anchor,100),requirement:text(q?.requirement,200),revision:Number.isSafeInteger(q?.revision)?q.revision:0,minutes:Math.max(1,Math.min(180,Number(Array.isArray(q)?q[0]:q?.minutes)||20)),source:source(Array.isArray(q)?q[3]:q?.source),difficulty:['easy','normal','hard'].includes(q?.difficulty)?q.difficulty:'normal',quality:['game','genre','fallback'].includes(q?.quality)?q.quality:'fallback',type:['win','skill','progress','discovery','experiment'].includes(q?.type)?q.type:'progress'});
const unique=(arr,key)=>[...new Map(arr.map(x=>[key(x),x])).values()];
function game(g){return {id:text(g.id)||uid(),name:text(g.name,160),steamAppId:appid(g.steamAppId),igdbId:appid(g.igdbId),coverId:igdbCover(g.coverId),coverLookupAt:Number.isSafeInteger(g.coverLookupAt)&&g.coverLookupAt>0&&g.coverLookupAt<=Date.now()?g.coverLookupAt:0,platforms:platformList(g.platforms),enabled:g.enabled!==false,pinned:g.pinned===true,genre:text(g.genre,80),genreManual:g.genreManual===true,quests:unique((Array.isArray(g.quests)?g.quests:[]).map(quest).filter(q=>q.title),q=>norm(q.title)),research:g.research&&typeof g.research==='object'?{status:text(g.research.status,40),checkedAt:text(g.research.checkedAt,60)}:null}}
function addGame(s,g){const x=game(g);if(!x.name)return null;const dup=s.games.find(y=>(x.steamAppId&&y.steamAppId===x.steamAppId)||(x.igdbId&&y.igdbId===x.igdbId)||((!x.igdbId||!y.igdbId)&&titleKey(y.name)===titleKey(x.name)));if(dup){if(!dup.steamAppId)dup.steamAppId=x.steamAppId;if(!dup.igdbId)dup.igdbId=x.igdbId;if(!dup.coverId)dup.coverId=x.coverId;if(!dup.genre||x.genreManual){dup.genre=x.genre;dup.genreManual=x.genreManual;}dup.platforms=platformList([...(dup.platforms||[]),...x.platforms]);return dup} s.games.push(x);return x}
const eligible=s=>s.games.filter(g=>g.enabled&&g.quests.some(q=>![-2,-3].includes(s.ratings[ratingKey(g.id,q.title)])));
// Today's session takes precedence. The most recent unfinished session
// remains active across midnight/restart; untouched suggestions can be redrawn.
const interacted=p=>!!p&&(p.paused||p.quests.some(q=>answered(q)||q.locked||progress(q)>0));
function current(s,date=day()){
 const today=s.plans.find(p=>p.date===date&&!p.archived);if(today)return today;
 let latest=null;for(const p of s.plans)if(p.date<date&&(!latest||p.date>=latest.date))latest=p;
 if(!latest||latest.archived||(s.closedDay&&s.closedDay>=latest.date&&s.closedDay<=date))return null;
 // A carried session that finishes today remains visible for Undo/Archive/PNG.
 if(resolved(latest))return latest.endedAt&&day(new Date(latest.endedAt))===date?latest:null;
 return latest;
}
const count=p=>p?.quests.filter(q=>q.done).length||0;
const answered=q=>!!(q?.done||q?.nextTime);
const resolved=p=>!!p?.quests.length&&p.quests.every(answered);
const earned=p=>reward(new Set((p?.quests||[]).filter(q=>q.done).map(q=>q.game)).size);
const finish=p=>{p.reward=resolved(p)?earned(p):0;p.endedAt=resolved(p)?new Date().toISOString():null};
const progress=q=>q.done?100:Math.max(0,Math.min(75,Math.floor((Number(q.progress)||0)/25)*25));
const ratingKey=(g,title)=>g+'|'+norm(title);
function rate(s,q,value){if(!q||![1,0,-1,-2,-3].includes(value))return false;const key=ratingKey(q.game,q.title);if(value)s.ratings[key]=value;else delete s.ratings[key];return true}
const rating=(s,q)=>s.ratings[ratingKey(q.game,q.title)]||0;
function setProgress(p,i,value){const q=p?.quests[i];if(!q||p.archived||answered(q)||p.paused||![0,25,50,75].includes(value))return false;q.progress=value;return true}
const ranks=[[0,'Recruit'],[2500,'Explorer'],[7500,'Adventurer'],[15000,'Veteran'],[30000,'Elite'],[50000,'Legend'],[100000,'Rotation Master']];
function rank(points){let i=0;while(i+1<ranks.length&&points>=ranks[i+1][0])i++;return {name:ranks[i][1],floor:ranks[i][0],next:ranks[i+1]?.[0]??null,nextName:ranks[i+1]?.[1]??null,index:i}}
const completed=p=>!!p?.quests.length&&p.quests.every(q=>q.done);
const balance=s=>s.plans.reduce((a,p)=>a+Math.max(0,Number(p.reward)||0),0);
function chooseQuest(s,g,exclude=[],rng=Math.random,profile=s.settings.profile){
 // Count the last eight distinct objectives for this game, not eight global
 // rotations (which could contain completely unrelated titles).
 const recent=new Map();
 for(let i=s.plans.length-1;i>=0&&recent.size<8;i--){
  for(const q of s.plans[i].quests)if(q.game===g.id&&!recent.has(norm(q.title))&&recent.size<8)recent.set(norm(q.title),recent.size);
 }
 let pool=g.quests.filter(q=>!exclude.includes(norm(q.title))&&![-2,-3].includes(s.ratings[ratingKey(g.id,q.title)]));
 if(!pool.length)return null;
 const best=pool.filter(q=>q.quality==='game');if(best.length)pool=best;else {const genre=pool.filter(q=>q.quality==='genre');if(genre.length)pool=genre;}
 const mode=profile==='chill'?'relaxed':profile==='competitive'?'challenge':profile==='random'?'random':s.settings.mode;
 // Keep Chill approachable; a hard task is only a fallback if no other
 // suitable objective exists. Other profiles favour, rather than exclude.
 if(mode==='relaxed'&&pool.some(q=>q.difficulty!=='hard'))pool=pool.filter(q=>q.difficulty!=='hard');
 const fresh=pool.filter(q=>!recent.has(norm(q.title)));
 if(fresh.length)pool=fresh;
 else if(pool.length>1){
  const cutoff=Math.max(...pool.map(q=>recent.get(norm(q.title))))-1;
  pool=pool.filter(q=>recent.get(norm(q.title))>=cutoff&&recent.get(norm(q.title))!==0);
 }
 const difficultyWeights=mode==='relaxed'?{easy:5,normal:1,hard:1}:mode==='challenge'?{easy:1,normal:3,hard:7}:mode==='random'?{easy:1,normal:1,hard:1}:{easy:3,normal:4,hard:1};
 const weights=pool.map(q=>{
  const rating=s.ratings[ratingKey(g.id,q.title)]||0;
  let w=difficultyWeights[q.difficulty]*(rating===1?2:rating===-1?.2:1);
  if(profile==='adventure'&&['discovery','experiment'].includes(q.type))w*=4;
  if(mode==='challenge'&&['win','skill'].includes(q.type))w*=3;
  return w;
 });
 let pick=rng()*weights.reduce((a,b)=>a+b,0),chosen=pool[pool.length-1];for(let i=0;i<pool.length;i++){pick-=weights[i];if(pick<0){chosen=pool[i];break}}
 return {...chosen,id:uid(),game:g.id,name:g.name,steamAppId:g.steamAppId,platforms:platformList(g.platforms),done:false,nextTime:false,locked:false,progress:0}
}
function selectGames(s,n,exclude=[],rng=Math.random){
 const last=new Map();s.plans.slice(-30).forEach((p,i)=>p.quests.forEach(q=>last.set(q.game,i)));
 return eligible(s).filter(g=>!exclude.includes(g.id)).map(g=>({g,rank:last.get(g.id)??-1,jitter:rng()})).sort((a,b)=>Number(b.g.pinned)-Number(a.g.pinned)||a.rank-b.rank||a.jitter-b.jitter).slice(0,n).map(x=>x.g)
}
function generate(s,{date=day(),rng=Math.random,force=false}={}){
 const existing=current(s,date);if(existing&&!force)return existing;
 if(interacted(existing))return existing;
 if(existing)s.plans=s.plans.filter(p=>p!==existing);
 const n=Math.min(10,Math.max(1,Math.floor(s.settings.target)||1));const games=selectGames(s,n,[],rng);if(!games.length)return null;
 const profile=profileKey(s.settings.profile)||'balanced';
 const p={id:uid(),date,profile,startedAt:new Date().toISOString(),quests:games.map(g=>chooseQuest(s,g,[],rng,profile)),reward:0,paused:false,archived:false,endedAt:null};
 s.plans.push(p);if(s.closedDay===date)s.closedDay=null;return p
}
// Explicitly close a resolved session, without changing any other rotation.
function closeSession(s,p,action='archive'){
 if(!p||current(s)!==p||!resolved(p)||!['archive','delete'].includes(action))return false;
 if(action==='archive')p.archived=true;else s.plans=s.plans.filter(x=>x!==p);
 s.closedDay=day();return true
}
function startNext(s,rng=Math.random){
 const p=current(s);if(!resolved(p)||!eligible(s).length)return null;
 if(!closeSession(s,p,'archive'))return null;
 return generate(s,{rng})
}
function autoGenerate(s,date=day()){
 const active=current(s,date);if(active)return active;
 if(s.closedDay===date)return null;
 return generate(s,{date})
}
function swap(s,p,i,kind,rng=Math.random){const q=p?.quests[i];if(!q||p.archived||answered(q)||q.locked||progress(q)>0||p.paused||resolved(p))return false;
 const g=kind==='game'?selectGames(s,1,p.quests.map(q=>q.game),rng)[0]:s.games.find(g=>g.id===q.game);
 if(!g)return false;const next=chooseQuest(s,g,kind==='game'?[]:[norm(q.title)],rng,p.profile||s.settings.profile);if(!next)return false;p.quests[i]=next;return true
}
function chooseGame(s,p,i,gameId,rng=Math.random){const q=p?.quests[i],g=eligible(s).find(x=>x.id===gameId);if(!q||p.archived||p.paused||answered(q)||q.locked||progress(q)>0||!g||p.quests.some(x=>x.game===g.id))return false;const next=chooseQuest(s,g,[],rng,p.profile||s.settings.profile);if(!next)return false;p.quests[i]=next;return true}
function toggle(p,i){const q=p?.quests[i];if(!q||p.archived||p.paused||q.nextTime)return false;q.done=!q.done;q.nextTime=false;q.completedAt=q.done?new Date().toISOString():null;finish(p);return true}
function nextTime(p,i){const q=p?.quests[i];if(!q||p.archived||answered(q))return false;q.nextTime=true;q.completedAt=null;finish(p);if(resolved(p))p.paused=false;return true}
function undoNextTime(p,i){const q=p?.quests[i];if(!q||p.archived||p.paused||!q.nextTime)return false;q.nextTime=false;finish(p);return true}
function normalizePlan(p,date){const qs=(Array.isArray(p?.quests)?p.quests:[]).map(q=>({...quest(q),id:text(q.id)||uid(),game:text(q.game),name:text(q.name,160),steamAppId:appid(q.steamAppId),platforms:platformList(q.platforms),done:q.done===true,nextTime:q.done!==true&&q.nextTime===true,locked:q.locked===true,progress:Math.min(75,progress({...q,done:false})),completedAt:text(q.completedAt,60)||null})).filter(q=>q.game&&q.title);
 if(!qs.length)return null;return {id:text(p.id)||uid(),date:/^\d{4}-\d{2}-\d{2}$/.test(date)?date:day(),profile:profileKey(p.profile),startedAt:text(p.startedAt,60),endedAt:text(p.endedAt,60)||null,quests:qs,archived:!!p.archived,paused:!!p.paused,reward:Math.max(0,Math.min(100000000,Number(p.reward)||0))}}
function restore(raw){if(!raw||typeof raw!=='object')throw Error('Invalid save');const s=defaultState();if(!Array.isArray(raw.games))throw Error('Invalid games');
 if(raw.version===4&&Array.isArray(raw.plans)){s.games=unique(raw.games.map(game).filter(g=>g.name),g=>g.id);s.plans=unique(raw.plans.map(p=>normalizePlan(p,p.date)).filter(Boolean),p=>p.id);s.settings={...s.settings,...raw.settings};s.migration=!!raw.migration;if(raw.ratings&&typeof raw.ratings==='object')for(const [k,v] of Object.entries(raw.ratings).slice(0,4000))if(k.length<=400&&[1,-1,-2,-3].includes(v))s.ratings[k]=v;s.closedDay=/^\d{4}-\d{2}-\d{2}$/.test(raw.closedDay||'')?raw.closedDay:null}
 else if(raw.days&&typeof raw.days==='object'){s.games=raw.games.map(g=>game({...g,quests:[...(g.quests||[]),...(g.community||[]),...(g.profileQuests||[])]})).filter(g=>g.name);s.plans=[...(raw.archive||[]).map(p=>normalizePlan({...p,archived:true},p.date)),...Object.entries(raw.days).map(([d,p])=>normalizePlan(p,d))].filter(Boolean);s.settings.target=Number(raw.target)||3;s.settings.sound=raw.sound!==false;s.migration=true}
 else throw Error('Unsupported save format');
 s.settings.target=Math.min(10,Math.max(1,Math.floor(Number(s.settings.target)||3)));s.settings.volume=Math.min(1,Math.max(0,Number(s.settings.volume)||0));s.settings.language=s.settings.language==='en'?'en':'de';s.settings.sound=s.settings.sound!==false;s.settings.online=s.settings.online!==false;s.settings.mode=['balanced','relaxed','challenge'].includes(s.settings.mode)?s.settings.mode:'balanced';s.settings.profile=profileKey(s.settings.profile)||'balanced';s.settings.stream=s.settings.stream===true;return s
}

function refreshPool(s,catalog,gameId=null){
 for(const g of s.games)if(!gameId||g.id===gameId)g.quests=catalog.enrich(g).map(quest);
 const p=current(s);if(!p||p.paused)return;
 p.quests=p.quests.map(q=>{
  if((gameId&&q.game!==gameId)||answered(q)||q.locked||progress(q)>0)return q;
  const g=s.games.find(g=>g.id===q.game);if(!g)return q;
  const same=g.quests.find(x=>norm(x.title)===norm(q.title));
  const gameSpecific=g.quests.some(x=>x.quality==='game');
  // Keep the accepted objective when it is still valid; refresh its revised
  // wording/requirements without silently swapping to an unrelated challenge.
  if(same&&(!gameSpecific||same.quality==='game')){
   if(same.quality===q.quality&&same.revision===q.revision&&same.description===q.description&&same.requirement===q.requirement)return q;
   return {...q,...same};
  }
  // Old fallback suggestions are replaced by actual genre or game pools.
  const candidate=chooseQuest(s,g,[norm(q.title)],Math.random,p.profile||s.settings.profile);
  return candidate&&['game','genre'].includes(candidate.quality)?candidate:q
 });
}
const history=s=>s.plans.filter(p=>p.quests.some(answered)).slice().reverse().sort((a,b)=>String(b.endedAt||b.startedAt||b.date).localeCompare(String(a.endedAt||a.startedAt||a.date)));
function stats(s){let points=0,done=0,rotations=0,minutes=0,bestReward=0;const games=new Set();
 for(const p of s.plans){const xp=Math.max(0,Number(p.reward)||0);points+=xp;bestReward=Math.max(bestReward,xp);if(resolved(p))rotations++;for(const q of p.quests)if(q.done){done++;games.add(q.game);minutes+=q.minutes}}
 return {points,level:1+Math.floor(points/1000),xp:points%1000,done,games:games.size,rotations,minutes,bestReward,rank:rank(points)}}
return {uid,norm,day,reward,profileKey,platformList,igdbCover,multiplier,defaultState,appid,source,quest,game,addGame,eligible,current,count,completed,answered,resolved,earned,balance,progress,rating,rate,setProgress,rank,ranks,chooseGame,generate,closeSession,startNext,autoGenerate,swap,toggle,nextTime,undoNextTime,restore,refreshPool,history,stats};
});



