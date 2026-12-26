(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.QRSteam=api})(globalThis,()=>{
 'use strict';
 const platforms=[
  {id:'steam',name:'Steam',scan:true,group:'pc'},
  {id:'epic',name:'Epic Games',scan:true,group:'pc'},
  {id:'gog',name:'GOG',scan:true,group:'pc'},
  {id:'riot',name:'Riot Games',scan:true,group:'pc',suggestions:true},
  {id:'battlenet',name:'Battle.net',scan:true,group:'pc',suggestions:true},
  {id:'ea',name:'EA app',scan:true,group:'pc',suggestions:true},
  {id:'ubisoft',name:'Ubisoft Connect',scan:true,group:'pc',suggestions:true},
  {id:'xboxpc',name:'Xbox / Microsoft Store (PC)',group:'pc'},
  {id:'playstation',name:'PlayStation',group:'console'},{id:'xbox',name:'Xbox',group:'console'},
  {id:'nintendo',name:'Nintendo',group:'console'},{id:'other',name:'Andere / Other',group:'console'}
 ];
 const validId=id=>typeof id==='string'&&/^[1-9]\d{0,9}$/.test(id)&&Number(id)<=4294967295;
 const norm=name=>String(name||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const platform=id=>platforms.find(x=>x.id===id);
 const normalize=(raw,source='steam')=>{
  if(!Array.isArray(raw)||!platform(source)?.scan)return [];
  return [...new Map(raw.slice(0,1200).filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&(source!=='steam'||validId(x.appid))).map(x=>{
   const name=x.name.trim().slice(0,160);
   const id=source==='steam'?x.appid:norm(name)||name;
   return [id,{id,name,appid:source==='steam'?x.appid:'',platform:source}]
  })).values()].sort((a,b)=>a.name.localeCompare(b.name,'de'));
 };
 const linked=(games,item)=>games.some(g=>(item.platform==='steam'&&item.appid&&String(g.steamAppId)===item.appid)||((norm(g.name)||String(g.name).trim().toLowerCase())===(norm(item.name)||String(item.name).trim().toLowerCase())&&(g.platforms||[]).includes(item.platform)));
 function init({getGames,onImport,onManual,notify,t,localOnly=false}){
  const $=id=>document.getElementById(id);
  const chooser=$('platformImportDialog'),dialog=$('steamImportDialog'),list=$('steamImportList'),status=$('steamImportStatus'),search=$('steamImportSearch'),confirm=$('steamImportConfirm'),scanAgain=$('steamScanAgain');
  let active=platform('steam'),items=[],selected=new Set(),pending=false,failed=false,requestId=0;
  let launching=new Set();
  function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
  function manual(){if(dialog.open)dialog.close();if(chooser.open)chooser.close();onManual(active.id)}
  function showChooser(){
   const choices=$('platformImportList');choices.replaceChildren();
   for(const [group,label] of [['pc',t('PC / Desktop','PC / desktop')],['console',t('Konsole & weitere Plattformen','Console & other platforms')]]){
    choices.append(element('p','platform-group-title',label));
    for(const p of platforms.filter(x=>x.group===group)){
     const button=element('button','platform-choice');button.type='button';
     button.append(element('strong','',p.id==='other'?t('Andere Plattform','Other platform'):p.name),element('small','',p.scan&&!localOnly?(p.suggestions?t('Lokale Vorschläge suchen','Find local suggestions'):t('Installierte Spiele suchen','Find installed games')):t('Manuell hinzufügen','Add manually')));
     button.onclick=()=>{active=p;chooser.close();if(p.scan&&!localOnly){search.value='';dialog.showModal();scan()}else manual()};
     choices.append(button);
    }
   }
   chooser.showModal();
  }
  function updateSelection(){confirm.disabled=!selected.size||pending;confirm.textContent=selected.size?selected.size+' '+t('importieren','import'):t('Auswahl importieren','Import selection')}
  function render(){
   const query=search.value.toLocaleLowerCase().trim(),visible=items.filter(x=>!query||x.name.toLocaleLowerCase().includes(query));
   list.replaceChildren();$('steamImportTitle').textContent=active.name+' · '+t('Import','Import');
   $('steamAddManual').textContent=t('Manuell hinzufügen','Add manually');$('steamImportCancel').textContent=t('Zurück','Back');scanAgain.textContent=t('↻ Erneut suchen','↻ Rescan');
   if(pending)status.textContent=t('Lokale Spiele werden gesucht …','Looking for local games…');
   else if(failed)status.textContent=t('Lokale Erkennung nicht verfügbar. Spiele können manuell hinzugefügt werden.','Local detection unavailable. You can add games manually.');
   else status.textContent=items.length+' '+t(active.suggestions?'lokale Vorschläge':'installierte Titel',active.suggestions?'local suggestions':'installed titles')+' · '+selected.size+' '+t('ausgewählt','selected');
   for(const game of visible){
    let already=linked(getGames(),game);const row=element('label','steam-import-row');
    const ctl=element('input');ctl.type='checkbox';ctl.checked=already||selected.has(game.id);ctl.disabled=already||pending;ctl.setAttribute('aria-label',game.name);
    ctl.addEventListener('change',()=>{
     if(ctl.checked){if(selected.size>=50){ctl.checked=false;notify(t('Bitte höchstens 50 Titel pro Import auswählen.','Select no more than 50 titles per import.'));return}selected.add(game.id)}
     else selected.delete(game.id);
     updateSelection();status.textContent=items.length+' '+t('Titel','titles')+' · '+selected.size+' '+t('ausgewählt','selected');
    });
    const text=element('span','steam-import-text');text.append(element('strong','',game.name),element('small','',already?t('Bereits hinzugefügt','Already added'):active.name));row.append(ctl,text);list.append(row);
   }
   if(!visible.length&&!pending)list.append(element('p','steam-import-empty',items.length?t('Keine passenden Titel.','No matching titles.'):t('Keine Titel gefunden. Du kannst jedes Spiel manuell hinzufügen.','No titles found. You can add any game manually.')));
   updateSelection();scanAgain.disabled=pending;
  }
  async function scan(){
   const id=++requestId,p=active;pending=true;failed=false;items=[];selected.clear();render();
   try{
    const url=p.id==='steam'?'/api/steam/library':'/api/games/library/'+p.id;
    const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('Local scan unavailable');
    const d=await r.json();if(id!==requestId)return;items=normalize(d.games,p.id);
   }catch{if(id===requestId)failed=true}
   finally{if(id===requestId){pending=false;render()}}
  }
  $('importSteam').onclick=()=>{document.getElementById('add-dialog').close();showChooser()};$('platformImportClose').onclick=()=>{chooser.close();onManual()};
  $('steamImportClose').onclick=$('steamImportCancel').onclick=()=>{dialog.close();showChooser()};
  dialog.addEventListener('close',()=>{if(!dialog.open){requestId++;pending=false}});
  $('steamAddManual').onclick=manual;scanAgain.onclick=scan;search.oninput=render;
  confirm.onclick=()=>{
   const selection=items.filter(x=>selected.has(x.id)&&!linked(getGames(),x));
   if(!selection.length)return;
   dialog.close();selected.clear();Promise.resolve(onImport(selection)).catch(()=>notify(t('Import konnte nicht abgeschlossen werden.','Import could not be completed.')));
  };
  document.addEventListener('click',async e=>{
   const button=e.target.closest('button[data-steam-launch]');if(!button)return;
   const appid=button.dataset.steamLaunch;
   if(!validId(appid)||launching.has(appid))return;
   launching.add(appid);button.disabled=true;
   try{
    const response=await fetch('/api/steam/launch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({appid}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('Steam unavailable');
    notify(t('Startanforderung an Steam gesendet.','Launch request sent to Steam.'));
   }catch{notify(t('Steam-Start nicht möglich. Prüfe, ob das Spiel installiert ist und Steam funktioniert.','Steam launch unavailable. Check that the game is installed and Steam is running.'))}
   finally{launching.delete(appid);button.disabled=false}
  });
 }
 return {init,validId,normalize,platforms,platform,linked};
});

