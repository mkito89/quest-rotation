(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const grid=$('chartsGrid'),status=$('chartsStatus'),refreshButton=$('chartsRefresh');
 const cacheKey='questrotation-charts-v1',refreshMs=15*60*1000,maxAge=24*60*60*1000;
 const api='https://api.steampowered.com/ISteamChartsService/GetGamesByConcurrentPlayers/v1/';
 const page='https://store.steampowered.com/charts/mostplayed?l=english';
 const nf=new Intl.NumberFormat('de-DE');
 const dateFormat=new Intl.DateTimeFormat('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
 function nameOf(x){return typeof x==='string'?x.trim().slice(0,160):''}
 function idOf(x){return /^\d{1,10}$/.test(String(x))&&Number(x)>0?String(x):''}
 function countOf(x){const s=String(x??'').trim();if(!/^\d+$/.test(s)&&!/^\d{1,3}([.,'’\u00a0\u202f ]\d{3})+$/.test(s))return null;const n=Number(s.replace(/[^\d]/g,''));return Number.isSafeInteger(n)&&n>=0&&n<=100000000?n:null}
 function validate(rows){
  if(!Array.isArray(rows)||rows.length!==5)return null;
  let ids=new Set();
  for(let i=0;i<rows.length;i++){const r=rows[i];if(!r||!idOf(r.id)||!nameOf(r.name)||countOf(r.count)===null||typeof r.count!=='number'||ids.has(r.id)||(i&&rows[i-1].count<r.count))return null;ids.add(r.id)}
  return rows;
 }
 function apiRows(payload){
  const root=payload?.response||payload,raw=root?.ranks||root?.games||root?.items;
  if(!Array.isArray(raw))return null;
  const rows=raw.map(r=>({rank:Number(r.rank),id:idOf(r.appid||r.app_id||r.item?.appid),name:nameOf(r.item?.name||r.store_item?.name||r.name),count:countOf(r.concurrent_in_game??r.concurrent_players??r.player_count)})).sort((a,b)=>a.rank-b.rank).slice(0,5);
  if(rows.length!==5||rows.some((r,i)=>r.rank!==i+1||!r.id||r.count===null))return null;
  return rows;
 }
 function htmlRows(html){
  const doc=new DOMParser().parseFromString(html,'text/html');
  for(const table of doc.querySelectorAll('table')){
   const head=Array.from(table.querySelectorAll('th')).map(t=>t.textContent.trim().toLowerCase());
   if(!head.some(t=>t.includes('current players')))continue;
   const rows=[];
   for(const tr of table.querySelectorAll('tr')){
    const cells=Array.from(tr.querySelectorAll('td')),a=tr.querySelector('a[href*="/app/"]');
    if(!a||cells.length<4)continue;
    const id=idOf(a.getAttribute('href')?.match(/\/app\/(\d+)/)?.[1]);
    const rank=Number(cells[0].textContent.trim());
    const count=countOf(cells[cells.length-2].textContent);
    const name=nameOf(a.textContent||a.querySelector('img')?.alt);
    if(rank===rows.length+1&&id&&count!==null&&name)rows.push({id,count,name});
    if(rows.length===5)break;
   }
   if(validate(rows))return rows;
  }
  return null;
 }
 async function fetchSource(url){
  const response=await fetch('/api/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Quelle nicht erreichbar');
  return response.text();
 }
 let rows=[],savedAt=0,stale=true,fetching=false;
 try{const c=JSON.parse(localStorage.getItem(cacheKey)||'null');if(c&&Number.isFinite(c.savedAt)&&c.savedAt<=Date.now()&&Date.now()-c.savedAt<=maxAge&&validate(c.rows)){rows=c.rows;savedAt=c.savedAt}}catch{}
 async function fetchRanking(){
  try{
   const url=api+'?input_json='+encodeURIComponent(JSON.stringify({context:{language:'german',country_code:'DE'},data_request:{include_basic_info:true}}));
   let data;
   try{data=apiRows(JSON.parse(await fetchSource(url)))}catch{}
   if(!data)data=apiRows(JSON.parse(await fetchSource(api)));
   if(!data)throw Error('API format');
   const names=new Map(rows.map(r=>[r.id,r.name]));
   await Promise.all(data.map(async r=>{
    if(r.name)return;
    r.name=names.get(r.id)||'';
    if(!r.name){try{const d=JSON.parse(await fetchSource('https://store.steampowered.com/api/appdetails/?appids='+r.id+'&l=german&cc=DE&filters=basic'));r.name=nameOf(d?.[r.id]?.data?.name)}catch{}}
   }));
   if(validate(data))return data;
  }catch{}
  const data=htmlRows(await fetchSource(page));
  if(!validate(data))throw Error('Keine verifizierbare Rangliste');
  return data;
 }
 function el(tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;return e}
 function render(){
  if(savedAt&&Date.now()-savedAt>maxAge){rows=[];savedAt=0;stale=true}
  grid.replaceChildren();
  grid.classList.toggle('charts-stale',stale);
  if(rows.length){
   rows.forEach((r,i)=>{
    const card=el('a','chart-game');card.href='https://store.steampowered.com/app/'+r.id+'/';card.target='_blank';card.rel='noopener noreferrer';card.title=r.name+' – '+nf.format(r.count)+' Spieler';
    const bar=el('div','chart-bar'),fill=el('i');fill.style.width=(rows[0].count?100*r.count/rows[0].count:0)+'%';bar.append(fill);
    card.append(el('span','chart-rank','#'+(i+1)),el('strong','chart-name',r.name),el('span','chart-count',nf.format(r.count)),bar);grid.append(card);
   });
  }else grid.append(el('p','charts-placeholder',fetching?'Spielerzahlen werden geladen …':'Spielerzahlen derzeit nicht verfügbar.'));
  refreshButton.disabled=fetching;
  status.textContent=fetching?'Aktualisiere …':savedAt?(stale?'Gespeichert (nicht live): ':'Abgerufen: ')+dateFormat.format(savedAt)+(stale?'':' Uhr'):navigator.onLine?'Live-Daten nicht erreichbar':'Offline · keine gespeicherten Zahlen';
 }
 async function refresh(){
  if(fetching)return;
  if(!navigator.onLine||window.qrOnline?.()===false){stale=true;render();return}
  fetching=true;render();
  try{const next=await fetchRanking();rows=next;savedAt=Date.now();stale=false;try{localStorage.setItem(cacheKey,JSON.stringify({rows,savedAt}))}catch{}}
  catch{stale=true}finally{fetching=false;if(!navigator.onLine)stale=true;render()}
 }
 refreshButton.addEventListener('click',refresh);
 window.addEventListener('online',refresh);window.addEventListener('offline',()=>{stale=true;render()});
 render();refresh();setInterval(refresh,refreshMs);
})();
