(function(){
 'use strict';
 const validId=id=>typeof id==='string'&&/^[1-9]\d{0,9}$/.test(id)&&Number(id)<=4294967295;
 const normalize=raw=>Array.isArray(raw)?[...new Map(raw.filter(x=>x&&validId(x.appid)&&typeof x.name==='string'&&x.name.trim()).map(x=>[x.appid,{appid:x.appid,name:x.name.trim().slice(0,160)}])).values()].sort((a,b)=>a.name.localeCompare(b.name,'de')):[];
 function init({getGames,onImport,notify}){
  const $=id=>document.getElementById(id);
  const dialog=$('steamImportDialog'),list=$('steamImportList'),status=$('steamImportStatus'),search=$('steamImportSearch'),confirm=$('steamImportConfirm'),scanAgain=$('steamScanAgain');
  let items=[],selected=new Set(),pending=false,found=false,failed=false,requestId=0;
  let launching=new Set();
  const linked=id=>getGames().some(g=>String(g.steamAppId)===id);
  function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function render(){
   const query=search.value.toLocaleLowerCase().trim();
   const visible=items.filter(x=>!query||x.name.toLocaleLowerCase().includes(query));
   list.replaceChildren();
   if(pending)status.textContent='Steam-Installationen werden gesucht …';
   else if(failed)status.textContent='Lokale Steam-Erkennung fehlgeschlagen. Bitte erneut versuchen.';
   else if(!found)status.textContent='Keine lokale Steam-Installation erkannt.';
   else status.textContent=items.length+' installierte Titel · '+selected.size+' ausgewählt';
   for(const game of visible){
    let already=linked(game.appid);
    const row=element('label','steam-import-row');
    const ctl=element('input');ctl.type='checkbox';ctl.checked=already||selected.has(game.appid);ctl.disabled=already||pending;ctl.setAttribute('aria-label',game.name);
    ctl.addEventListener('change',()=>{
     if(ctl.checked){if(selected.size>=50){ctl.checked=false;notify('Bitte höchstens 50 Titel pro Import auswählen.');return}selected.add(game.appid)}
     else selected.delete(game.appid);
     confirm.disabled=!selected.size||pending;confirm.textContent=selected.size?selected.size+' importieren':'Auswahl importieren';
     status.textContent=items.length+' installierte Titel · '+selected.size+' ausgewählt';
    });
    const text=element('span','steam-import-text');text.append(element('strong','',game.name),element('small','',already?'Bereits verknüpft':'App-ID '+game.appid));row.append(ctl,text);list.append(row);
   }
   if(!visible.length&&!pending)list.append(element('p','steam-import-empty',items.length?'Keine passenden Titel.':'Keine installierten Titel gefunden. Du kannst Spiele weiterhin manuell hinzufügen.'));
   confirm.disabled=!selected.size||pending;confirm.textContent=selected.size?selected.size+' importieren':'Auswahl importieren';
   scanAgain.disabled=pending;
  }
  async function scan(){
   const id=++requestId;pending=true;failed=false;found=false;items=[];selected.clear();render();
   try{
    const r=await fetch('/api/steam/library',{cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('Steam-Erkennung fehlgeschlagen');
    const d=await r.json();if(id!==requestId)return;
    found=d.found===true;items=normalize(d.games);
   }catch{if(id===requestId)failed=true}
   finally{if(id===requestId){pending=false;render()}}
  }
  $('importSteam').disabled=false;
  $('importSteam').onclick=()=>{search.value='';dialog.showModal();scan()};
  $('steamImportClose').onclick=$('steamImportCancel').onclick=()=>dialog.close();
  scanAgain.onclick=scan;search.oninput=render;
  confirm.onclick=()=>{
   const selection=items.filter(x=>selected.has(x.appid)&&!linked(x.appid));
   if(!selection.length)return;
   dialog.close();selected.clear();onImport(selection).catch(()=>notify('Einige Aufgaben konnten nicht aktualisiert werden.'));
  };
  document.addEventListener('click',async e=>{
   const button=e.target.closest('button[data-steam-launch]');if(!button)return;
   const appid=button.dataset.steamLaunch;
   if(!validId(appid)||launching.has(appid))return;
   launching.add(appid);button.disabled=true;
   try{
    const response=await fetch('/api/steam/launch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({appid}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('Nicht installiert oder Steam nicht verfügbar');
    notify('Startanforderung an Steam gesendet.');
   }catch{notify('Steam-Start nicht möglich. Prüfe, ob das Spiel installiert ist und Steam funktioniert.')}
   finally{launching.delete(appid);button.disabled=false}
  });
 }
 window.QRSteam={init,validId,normalize};
})();
