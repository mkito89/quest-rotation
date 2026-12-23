(function(){
 'use strict';
 const endpoint='https://store.steampowered.com/api/featuredcategories?cc=DE&l=german';
 const cacheKey='questrotation-steam-v1';
 const maxCacheAge=24*60*60*1000;
 const refreshMs=90*60*1000;
 const $=id=>document.getElementById(id);
 const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function safeImage(s){try{let u=new URL(s);return u.protocol==='https:'&&u.hostname.endsWith('.steamstatic.com')&&!u.username&&!u.password&&!u.port?u.href:''}catch{return ''}}
 function normalizeItem(x,offer){
  if(!x||!/^\d{1,10}$/.test(String(x.id))||!String(x.name||'').trim()||x.windows_available===false)return null;
  let id=String(x.id),image=[x.header_image,x.large_capsule_image,x.small_capsule_image].map(safeImage).find(Boolean)||'';
  const path=image?new URL(image).pathname:'';
  let match=path.match(/\/(apps|subs|bundles)\/(\d+)\//);
  let kind=match&&match[2]===id?({apps:'app',subs:'sub',bundles:'bundle'})[match[1]]:(!match&&x.type===0?'app':null);
  if(!kind||(!offer&&kind!=='app'))return null;
  let discount=Number(x.discount_percent)||0,expires=Number(x.discount_expiration)||0;
  if(offer&&(discount<=0||discount>100||(expires>0&&expires*1000<=Date.now())))return null;
  let price=x.currency==='EUR'&&Number.isInteger(x.final_price)&&x.final_price>=0?x.final_price:null;
  return {id,kind,name:String(x.name).trim().slice(0,160),image,url:'https://store.steampowered.com/'+kind+'/'+id+'/',discount,price,expires};
 }
 function normalize(payload){
  const read=(key,offer)=>[...new Map((Array.isArray(payload?.[key]?.items)?payload[key].items:[]).map(x=>normalizeItem(x,offer)).filter(Boolean).map(x=>[x.kind+':'+x.id,x])).values()].slice(0,12);
  return {releases:read('new_releases',false),offers:read('specials',true)};
 }
 function formatPrice(cents){return new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(cents/100)}
 function loadCache(){try{const raw=JSON.parse(localStorage.getItem(cacheKey)||'null');if(!raw||!Number.isFinite(raw.savedAt)||!raw.raw||Date.now()-raw.savedAt>maxCacheAge)return null;return raw}catch{return null}}
 let cached=loadCache(),data=cached?normalize(cached.raw):{releases:[],offers:[]},isStale=!!cached,fetching=false,lastFetch=cached?.savedAt||0,releaseIndex=0,offerIndex=0;
 function empty(kind){return '<a class="steam-empty" target="_blank" rel="noopener noreferrer" href="'+(kind==='release'?'https://store.steampowered.com/search/?sort_by=Released_DESC':'https://store.steampowered.com/search/?specials=1')+'">'+(kind==='release'?'Neuerscheinungen auf Steam ansehen':'Angebote auf Steam ansehen')+'</a>'}
 function renderCard(item,kind,stale){
  if(!item)return empty(kind);
  let meta='';
  if(stale&&kind==='offer')meta='<span class="steam-muted">Preis auf Steam prüfen</span>';
  else if(kind==='offer')meta='<span class="steam-discount">−'+item.discount+'%</span>'+(item.price!==null?'<span class="steam-price">'+formatPrice(item.price)+'</span>':'');
  else if(item.price!==null&&!stale)meta='<span class="steam-price">'+formatPrice(item.price)+'</span>';
  return '<a class="steam-card" href="'+escapeText(item.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+escapeText(item.name)+' im Steam Store ansehen">'+(item.image?'<img class="steam-img" src="'+escapeText(item.image)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'')+'<div class="steam-card-info"><strong>'+escapeText(item.name)+'</strong>'+(meta?'<div class="steam-meta">'+meta+'</div>':'')+'</div></a>';
 }
 function render(){
  data.offers=data.offers.filter(x=>!x.expires||x.expires*1000>Date.now());
  const release=data.releases.length?data.releases[releaseIndex%data.releases.length]:null;
  const offer=data.offers.length?data.offers[offerIndex%data.offers.length]:null;
  $('steamRelease').innerHTML=renderCard(release,'release',isStale);
  $('steamOffer').innerHTML=renderCard(offer,'offer',isStale);
  $('steamNextRelease').disabled=data.releases.length<2;$('steamNextOffer').disabled=data.offers.length<2;
  for(const id of ['steamRelease','steamOffer']){const el=$(id);if(el.querySelector){const img=el.querySelector('img');if(img)img.addEventListener('error',()=>img.remove(),{once:true})}}
  $('steamRefresh').disabled=fetching;
  $('steamStatus').textContent=fetching?'Steam wird aktualisiert …':isStale&&lastFetch?'Gespeichert: '+new Date(lastFetch).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' · Preise prüfen':(!data.releases.length&&!data.offers.length?'Steam-Daten nicht verfügbar.':'Quelle: Steam Store · nicht gesponsert');
 }
 async function refresh(){
  if(fetching)return;
  if(!navigator.onLine){isStale=true;render();return}
  fetching=true;render();
  try{
   const response=await fetch('/api/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:endpoint}),signal:AbortSignal.timeout(11000)});
   if(!response.ok)throw Error('steam unavailable');
   const raw=await response.json(),next=normalize(raw);
   if(!next.releases.length&&!next.offers.length)throw Error('no supported items');
   data=next;lastFetch=Date.now();isStale=false;releaseIndex=0;offerIndex=0;
   try{localStorage.setItem(cacheKey,JSON.stringify({raw,savedAt:lastFetch}))}catch{}
  }catch{isStale=true}
  finally{fetching=false;render()}
 }
 $('steamRefresh').onclick=refresh;
 $('steamNextRelease').onclick=()=>{releaseIndex++;render()};
 $('steamNextOffer').onclick=()=>{offerIndex++;render()};
 render();refresh();window.addEventListener('online',refresh);window.addEventListener('offline',()=>{isStale=true;render()});
 setInterval(()=>{if(navigator.onLine&&Date.now()-lastFetch>=refreshMs)refresh();else render()},refreshMs);
})();
