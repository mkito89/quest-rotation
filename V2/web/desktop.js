(async()=>{
'use strict';
const status=document.getElementById('connectionBadge'),error=document.getElementById('desktopError'),notice=document.getElementById('storageNotice');
let loaded=null,pending=null,writing=false,sequence=0,closing=false,localOnly=location.protocol==='file:';
const backupKey='qr-v2-backup';
try{
 if(!localOnly){const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Storage unavailable');loaded=await r.json()}
 let backup;try{backup=JSON.parse(localStorage.getItem(backupKey)||'null')}catch{}
 if(backup?.savedAt>(loaded?.savedAt||0))loaded=backup;
}catch{error.classList.remove('hidden');error.textContent='Lokaler Datenspeicher nicht erreichbar. Starte QuestRotation.exe neu. Keine Daten wurden überschrieben.';return}
// Keep the newest snapshot while the previous write is in flight. All
// saves still update the synchronous local backup and native close snapshot.
async function flush(){
 if(writing)return;writing=true;
 try{
  while(pending){
   const {body,backupOk}=pending;pending=null;
   try{const r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:new Blob([body]).size<55000});if(!r.ok)throw Error();if(!pending)notice.classList.add('hidden')}
   catch{if(!pending){notice.classList.remove('hidden');notice.textContent=backupOk?'Speicherung auf Festplatte ausstehend – Browser-Sicherung vorhanden.':'Speichern fehlgeschlagen – bitte Backup exportieren.'}}
  }
 }finally{writing=false}
}
window.questDesktop={
 load:()=>loaded?.data||null,
 save:(data)=>{
 if(closing)return;
 const envelope={savedAt:Math.max(Date.now(),sequence+1,Number(loaded?.savedAt||0)+1),data};sequence=envelope.savedAt;const body=JSON.stringify(envelope);let backupOk=false;try{localStorage.setItem(backupKey,body);backupOk=true}catch{}
 loaded=JSON.parse(body);
 if(localOnly){notice.classList.toggle('hidden',backupOk);notice.textContent='Browser-Speicher nicht verfügbar.';return}
 pending={body,backupOk};void flush()
 },
 prepareClose:()=>{closing=true;return loaded},
 resumeAfterClose:()=>{closing=false},
 localOnly
};
function online(){status.textContent=navigator.onLine?'Online · lokal':'Offline · lokal'}
online();window.addEventListener('online',online);window.addEventListener('offline',online);
if(!localOnly){
 window.addEventListener('pagehide',event=>{
  if(event.persisted||closing)return;
  // Best-effort last snapshot if the page reloads. Native closure saves explicitly.
  try{const raw=JSON.stringify(loaded);if(loaded&&new Blob([raw]).size<55000)navigator.sendBeacon('/api/state',new Blob([raw],{type:'application/json'}))}catch{}
 });
}
const script=document.createElement('script');script.src='app.js';document.head.appendChild(script)
})();
