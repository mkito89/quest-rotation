(async function(){
 const status=document.getElementById('connectionBadge');
 function online(){status.textContent=navigator.onLine?'Online · lokal':'Offline · lokal';status.title='Deine Daten werden immer lokal gespeichert. Online bedeutet, dass eine Netzwerkverbindung erkannt wurde; Quellen können trotzdem nicht erreichbar sein.'}
 online();window.addEventListener('online',online);window.addEventListener('offline',online);
 let loaded=null,sequence=0,queue=Promise.resolve();
 try{const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok)throw Error('Datenspeicher nicht verfügbar');loaded=await r.json()}catch(e){let el=document.getElementById('desktopError');el.classList.remove('hidden');el.textContent='Der lokale Datenspeicher ist nicht verfügbar. Bitte starte Quest Rotation neu.';return}
 try{let backup=JSON.parse(localStorage.getItem('qr-desktop-backup')||'null');if(backup&&backup.savedAt>(loaded?.savedAt||0))loaded=backup}catch{}
 window.questDesktop={load:()=>loaded?.data||null,save:(data)=>{
   const now=Math.max(Date.now(),sequence+1,Number(loaded?.savedAt||0)+1);sequence=now;let envelope={savedAt:now,data};let body=JSON.stringify(envelope);loaded=envelope;
   try{localStorage.setItem('qr-desktop-backup',body)}catch{}
   queue=queue.catch(()=>{}).then(async()=>{let r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<55000});if(!r.ok)throw Error('Speichern fehlgeschlagen')}).catch(()=>{status.textContent='Speicherung ausstehend';status.title='Browser-Sicherung vorhanden; starte die App bei Bedarf neu.';});
 }};
 const beat=()=>fetch('/api/ping',{method:'POST',keepalive:true}).catch(()=>{});
 beat();setInterval(beat,15000);document.addEventListener('visibilitychange',beat);
 const script=document.createElement('script');script.src='app.js';document.head.appendChild(script);
})();
