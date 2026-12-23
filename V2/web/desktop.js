(async()=>{
'use strict';
const status=document.getElementById('connectionBadge'),error=document.getElementById('desktopError'),notice=document.getElementById('storageNotice');
let loaded=null,queue=Promise.resolve(),sequence=0,localOnly=location.protocol==='file:';
const backupKey='qr-v2-backup';
try{
 if(!localOnly){const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Storage unavailable');loaded=await r.json()}
 let backup;try{backup=JSON.parse(localStorage.getItem(backupKey)||'null')}catch{}
 if(backup?.savedAt>(loaded?.savedAt||0))loaded=backup;
}catch{error.classList.remove('hidden');error.textContent='Lokaler Datenspeicher nicht erreichbar. Starte QuestRotation2.exe neu. Keine Daten wurden überschrieben.';return}
window.questDesktop={
 load:()=>loaded?.data||null,
 save:(data)=>{
 const envelope={savedAt:Math.max(Date.now(),sequence+1,Number(loaded?.savedAt||0)+1),data};sequence=envelope.savedAt;const body=JSON.stringify(envelope);let backupOk=false;try{localStorage.setItem(backupKey,body);backupOk=true}catch{}
 loaded=JSON.parse(body);
 if(localOnly){notice.classList.toggle('hidden',backupOk);notice.textContent='Browser-Speicher nicht verfügbar.';return}
 queue=queue.catch(()=>{}).then(async()=>{let r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<55000});if(!r.ok)throw Error();notice.classList.add('hidden')}).catch(()=>{notice.classList.remove('hidden');notice.textContent=backupOk?'Speicherung auf Festplatte ausstehend – Browser-Sicherung vorhanden.':'Speichern fehlgeschlagen – bitte Backup exportieren.'})
 },
 localOnly
};
function online(){status.textContent=navigator.onLine?'Online · lokal':'Offline · lokal'}
online();window.addEventListener('online',online);window.addEventListener('offline',online);
if(!localOnly){const beat=()=>fetch('/api/ping',{method:'POST',keepalive:true}).catch(()=>{});beat();setInterval(beat,15000)}
const script=document.createElement('script');script.src='app.js';document.head.appendChild(script)
})();
