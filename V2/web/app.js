(()=>{
'use strict';
const $=id=>document.getElementById(id), E=window.QR, catalog=window.QRCatalog, M=window.QRMastery;
const storeBuild=document.documentElement.dataset.updateChannel==='store';
let s, view='today',masteryFocus=null,toastTimer,queryCounter=0,selectedResult=null,repairGame=null,searchTimer,ac;
const running=new Set();
const CATALOG_KEY='qr-reviewed-catalog-v1';
try{const cached=JSON.parse(localStorage.getItem(CATALOG_KEY)||'null');if(cached)catalog.install(cached)}catch{}
let catalogLoading=false,catalogStatus='local';
try{s=window.questDesktop.load()?E.restore(window.questDesktop.load()):E.defaultState()}catch{$('desktopError').textContent='Spielstand ungültig. Bitte exportiere/sichere die Datei vor einem erneuten Start.';$('desktopError').classList.remove('hidden');return}
const t=(de,en)=>s.settings.language==='en'?en:de;
const nf=n=>Number(n).toLocaleString(s.settings.language==='en'?'en-US':'de-DE');
const save=()=>window.questDesktop.save(s);
const notify=m=>{$('toast').textContent=m;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500)};
const el=(tag,cls='',str)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(str!==undefined)a.textContent=str;return a};
const button=(label,cls,fn,disabled=false)=>{const b=el('button',cls,label);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
const empty=(title,desc,action)=>{const x=el('div','panel empty');x.append(el('h3','',title),el('p','',desc));if(action)x.append(action);return x};
const plan=()=>E.current(s);
const canOnline=()=>s.settings.online&&navigator.onLine&&!window.questDesktop.localOnly;
window.qrOnline=()=>s.settings.online&&!window.questDesktop.localOnly;
function sound(kind){if(!s.settings.sound||!s.settings.volume)return;try{ac=ac||new AudioContext();ac.resume().catch(()=>{});const now=ac.currentTime;const notes=kind==='win'?[523,659,784,1047,1319]:kind==='swap'?[440,660,880]:[660,990];notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),start=now+i*.09;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(.08*s.settings.volume,start+.015);g.gain.exponentialRampToValueAtTime(.0001,start+.19);o.connect(g);g.connect(ac.destination);o.start(start);o.stop(start+.2)})}catch{}}
function translate(){document.documentElement.lang=s.settings.language;document.querySelectorAll('[data-de]').forEach(x=>x.textContent=x.dataset[s.settings.language]);$('date').textContent=new Date().toLocaleDateString(s.settings.language==='en'?'en-US':'de-DE',{weekday:'long',day:'numeric',month:'long'});}
const covers=new Map();
function cover(g){
 const x=el('div','cover',g.name.split(/\s+/).slice(0,3).map(w=>w[0]).join('').toUpperCase());
 const linked=s.games.find(item=>item.id===(g.game||g.id));
 const steamId=E.appid(g.steamAppId||linked?.steamAppId||catalog.find(g.name)?.ids?.[0]);
 const igdbId=E.igdbCover(g.coverId||linked?.coverId);
 const id=steamId||(!restrictedArtwork(g.name)&&igdbId?'igdb-'+igdbId:'');
 if(id.startsWith('igdb-'))x.classList.add('igdb');
 if(!id)return x;
 const attach=url=>{if(!url)return;const img=el('img');img.alt='';img.onerror=()=>img.remove();img.src=url;x.append(img)};
 if(window.questDesktop.localOnly){if(s.settings.online&&steamId)attach('https://cdn.cloudflare.steamstatic.com/steam/apps/'+steamId+'/header.jpg');return x}
 let entry=covers.get(id),online=canOnline();
 if(!entry||(!entry.url&&!entry.pending&&online&&(entry.online!==online||Date.now()-entry.time>600000))){
  entry={pending:true,time:Date.now(),online};covers.set(id,entry);
  entry.promise=fetch('/api/cover/'+id+(online?'?online=1':''),{signal:AbortSignal.timeout(24000)}).then(async r=>{if(!r.ok||!/^image\/(jpeg|png)/i.test(r.headers.get('content-type')||''))return null;const blob=await r.blob();if(blob.size>1024*1024)return null;return URL.createObjectURL(blob)}).catch(()=>null).then(url=>{entry.url=url;entry.pending=false;entry.time=Date.now();return url});
  if(covers.size>256){for(const [key,val] of covers){if(key===id||val.pending)continue;if(val.url)URL.revokeObjectURL(val.url);covers.delete(key);break}}
 }
 if(entry.url)attach(entry.url);else if(entry.pending)entry.promise.then(attach);
 return x
}
const typeLabel=q=>({win:t('Sieg','Win'),skill:t('Skill','Skill'),progress:t('Fortschritt','Progress'),discovery:t('Entdeckung','Discovery'),experiment:t('Experiment','Experiment')})[q.type]||'';
const difficulty=q=>q.difficulty==='easy'?t('Entspannt','Relaxed'):q.difficulty==='hard'?t('Ambitioniert','Challenge'):t('Normal','Normal');
function sourceLink(q){const safe=E.source(q.source),label=q.quality==='game'?'Customized Challenge':q.quality==='genre'?'Genre Challenge':'Generic Challenge';if(!safe)return el('span','source',label+(q.quality==='game'?t(' · Lokaler Spielkatalog',' · Local game catalog'):(q.quality==='genre'?t(' · Genre-Muster',' · Genre template'):t(' · Ältere Spielidee',' · Legacy gameplay idea'))));const a=el('a','source',label+' · '+(safe.kind==='mechanic'?t('Mechanik-Quelle · ','Mechanic source · '):safe.kind==='profile'?t('Spielprofil · ','Game profile · '):t('Community-inspiriert · ','Community-inspired · '))+safe.provider+(safe.date?' · '+safe.date.slice(0,10):''));a.href=safe.url;a.target='_blank';a.rel='noopener noreferrer';a.title=safe.title;return a}
function show(v){view=v;document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==v);document.querySelectorAll('nav button').forEach(x=>{x.classList.toggle('selected',x.dataset.view===v);if(x.dataset.view===v)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});window.scrollTo(0,0);render();if(v==='games')scheduleCoverMatching(s.games)}
const profileVisuals={
 balanced:{label:'Balanced',symbol:'✧'},chill:{label:'Chill',symbol:'≈'},competitive:{label:'Competitive',symbol:'ϟ'},adventure:{label:'Adventure',symbol:'✥'},random:{label:'Random',symbol:'⤨'},unknown:{label:'',symbol:'·'}
};
const profileName=key=>profileVisuals[E.profileKey(key)||'unknown'].label||t('Profil nicht erfasst','Profile not recorded');
function profileBadge(key){const actual=E.profileKey(key)||'unknown',b=el('span','session-profile');b.dataset.profile=actual;b.append(el('span','profile-symbol',profileVisuals[actual].symbol),el('span','',profileName(key)));b.firstChild.setAttribute('aria-hidden','true');return b}
function renderProfileTheme(p){
 const key=E.profileKey(s.settings.profile)||'balanced',style=profileVisuals[key],hero=$('rotation-hero');
 hero.dataset.profile=key;$('hero-profile').textContent='ROTATION · '+style.label.toUpperCase();$('hero-profile-art').textContent=style.symbol;
 const context=$('hero-profile-context'),active=E.profileKey(p?.profile);
 const different=!!p&&active!==key;context.hidden=!different;
 if(different)context.textContent=active?t('Aktuelle Rotation: '+profileName(active)+' · '+style.label+' gilt für die nächste Rotation.','Current rotation: '+profileName(active)+' · '+style.label+' applies to the next rotation.'):t('Profil dieser älteren Rotation nicht erfasst. '+style.label+' gilt für die nächste Rotation.','Profile of this older rotation not recorded. '+style.label+' applies to the next rotation.');
 else context.textContent='';
}
function renderToday(){
 let p=plan(),qs=p?.quests||[],done=E.count(p),complete=E.resolved(p),n=E.eligible(s).length;
 renderProfileTheme(p);
 $('target').replaceChildren(...Array.from({length:Math.max(1,Math.min(10,n))},(_,i)=>{const o=el('option','',i+1);o.value=i+1;return o}));
 $('target').value=String(Math.min(Math.max(1,n),s.settings.target,10));$('target').disabled=!n;$('game-profile').value=s.settings.profile;
 $('generate').textContent=complete?t('Archivieren & neu starten','Archive & start new'):p?t('Rotation neu wählen','Redraw rotation'):t('Neue Session starten','Start new session');
 $('generate').disabled=!n||(!complete&&(!!p?.quests.some(q=>E.answered(q)||E.progress(q)>0)||!!p?.paused||!!p?.quests.some(q=>q.locked)));
 $('archive-session').hidden=!complete;$('archive-session').textContent=t('Archivieren','Archive');
 $('share-session').hidden=!complete;$('delete-session').hidden=!complete;$('delete-session').textContent=t('Löschen','Delete');
 $('pause').hidden=!p||complete;$('pause').textContent=p?.paused?t('Fortsetzen','Resume'):t('Pausieren','Pause');
 $('hero-title').textContent=complete?t('Zeit für etwas Neues?','Ready for something new?'):p?.paused?t('Deine Pause','Your break'):p?(p.date!==E.day()?t('Deine Rotation fortsetzen','Continue your rotation'):t('Deine aktuelle Rotation','Your current rotation')):t('Bereit, wenn du es bist.','Ready when you are.');
 $('hero-desc').textContent=complete?t((p.reward?'Deine '+nf(p.reward)+' XP sind gutgeschrieben. ':'')+'Schön, dass du dabei warst! Starte eine neue Rotation, wenn du Lust hast.',(p.reward?'Your '+nf(p.reward)+' XP have been credited. ':'')+'Glad you played! Start another rotation whenever you feel like it.'):p?.paused?t('Deine Aufgaben bleiben gespeichert.','Your tasks are saved.'):t('Spiele in deinem Tempo. Jede Challenge ist eine Einladung, kein Muss.','Play at your pace. Every challenge is an invitation, not an obligation.');
 const open=qs.filter(q=>!E.answered(q)).length;$('progress').style.width=(qs.length?(qs.length-open)/qs.length*100:0)+'%';$('hero-progress').textContent=complete?t('Deine Runde ist beendet','Your session is finished'):!p?t('Keine aktive Rotation','No active rotation'):open+' '+t(open===1?'offene Challenge':'offene Challenges',open===1?'open challenge':'open challenges')+' · ~'+qs.filter(q=>!E.answered(q)).reduce((a,q)=>a+q.minutes,0)+' min';$('hero-reward').textContent=complete&&p.reward?'+'+nf(p.reward)+' XP':done?nf(E.earned(p))+' XP '+t('vorgemerkt','pending'):t('Dein Tempo','Your pace');
 $('quest-count').textContent=qs.length+' Games';const list=$('quests'),expanded=new Set([...list.querySelectorAll('details.quest-options[open]')].map(x=>x.dataset.quest));
 const active=document.activeElement,focusedRow=active?.closest?.('[data-slot]'),focusSlot=focusedRow?.dataset.slot,focusAction=active?.dataset?.action;
 list.replaceChildren();
 if(!qs.length){list.append(empty(t('Noch keine Rotation','No rotation yet'),n?t('Starte eine neue Rotation, sobald du bereit bist.','Start a new rotation when you are ready.'):s.games.length?t('Noch kein aktives Spiel mit passendem Challenge-Pool. Unter Meine Spiele findest du den Status.','No active game has a suitable challenge pool yet. Check My games.'):t('Importiere installierte Games oder füge Spiele jeder Plattform hinzu.','Import installed games or add titles from any platform.'),button(t('Meine Spiele','My games'),'primary',()=>show('games'))));return}
 qs.forEach((q,i)=>{const row=el('article','quest'+(q.done?' done':q.nextTime?' next-time':'')),info=el('div');row.dataset.slot=String(i);const meta=el('span','tag',q.name+' · '+typeLabel(q)+' · '+difficulty(q)+' · ~'+q.minutes+' min');info.append(meta,el('h3','',q.title),el('p','',q.description));if(q.anchor)info.append(el('span','quest-anchor',q.anchor));if(q.requirement)info.append(el('p','quest-requirement',t('Voraussetzung: ','Requires: ')+q.requirement));info.append(sourceLink(q));row.append(cover(q),info);
 const actions=el('div','actions'),main=el('div','quest-main'),outcomes=el('div','quest-outcomes');
 if(q.steamAppId){const b=button(t('▶ Spiel starten','▶ Launch game'),'secondary quest-launch',()=>{});b.dataset.steamLaunch=q.steamAppId;b.dataset.action='launch';main.append(b)}
 const options=el('details','quest-options'),summary=el('summary','',t('Weitere Optionen','More options'));options.dataset.quest=q.id;options.open=expanded.has(q.id)||focusSlot===String(i)&&focusedRow?.querySelector?.('details')?.open;summary.dataset.action='options';options.append(summary);
 const optional=el('div','quest-option-content'),answered=E.answered(q),disabled=answered||q.locked||E.progress(q)>0||p.paused||complete;
 if(!answered){
  const tools=el('div','quest-tools'),lock=button(q.locked?t('🔒 Fixiert','🔒 Locked'):t('Fixieren','Lock'),'secondary',()=>{q.locked=!q.locked;save();render()},p.paused||complete);
  lock.setAttribute('aria-pressed',String(q.locked));lock.dataset.action='lock';const swapQuest=button(t('Challenge tauschen','Swap challenge'),'secondary',()=>swap(p,i,'quest'),disabled),swapGame=button(t('Spiel tauschen','Swap game'),'secondary',()=>swap(p,i,'game'),disabled);swapQuest.dataset.action='swap-quest';swapGame.dataset.action='swap-game';tools.append(lock,swapQuest,swapGame);optional.append(tools);
  const progressRow=el('div','quest-progress'),sel=el('select');sel.setAttribute('aria-label',t('Manueller Fortschritt','Manual progress'));sel.dataset.action='progress';for(const v of [0,25,50,75]){const opt=el('option','',v+' %');opt.value=v;sel.append(opt)}sel.value=E.progress(q);sel.disabled=p.paused;sel.onchange=()=>{if(E.setProgress(p,i,Number(sel.value))){save();render()}};progressRow.append(el('span','',t('Fortschritt','Progress')),sel);optional.append(progressRow);
  const indicators=[q.locked?t('Fixiert','Locked'):'',E.progress(q)>0?E.progress(q)+' %':''].filter(Boolean);if(indicators.length)info.append(el('small','quest-indicators',indicators.join(' · ')));
  const doneButton=button(t('✓ Erledigt','✓ Done'),'check',()=>{const before=p.quests.filter(q=>!E.answered(q)).length===1?M.calculate(s):null;if(E.toggle(p,i)){save();sound(E.completed(p)?'win':'check');notifyMastery(before,E.resolved(p)?t('Schöne Runde!','Nice session!'):t('Gut gemacht!','Nice work!'));render()}},p.paused),laterButton=button(t('Nächstes Mal','Next time'),'secondary',()=>{const before=p.quests.filter(q=>!E.answered(q)).length===1?M.calculate(s):null;if(E.nextTime(p,i)){save();render();notifyMastery(before,t('Für später zurückgestellt.','Saved for next time.'))}});doneButton.dataset.action='done';laterButton.dataset.action='later';outcomes.append(doneButton,laterButton);
 }else{outcomes.classList.add('quest-outcomes-resolved');const status=el('span','quest-outcome-label',q.done?t('✓ Erledigt','✓ Done'):t('Nächstes Mal','Next time'));const undo=button(t('Rückgängig','Undo'),'secondary',()=>{if(q.nextTime?E.undoNextTime(p,i):E.toggle(p,i)){save();render()}},p.paused);undo.dataset.action='undo';outcomes.append(status,undo)}
 const feedback=el('div','quest-rating'),choices=el('div','feedback-choices');feedback.append(el('span','muted',t('Challenge bewerten','Rate challenge')));
 for(const [value,label] of [[1,t('Interessant','Interesting')],[-1,t('Langweilig','Boring')],[-2,t('Unpassend','Does not fit')],[-3,t('Zu schwer','Too hard')]]){const b=button(label,'secondary'+(E.rating(s,q)===value?' rating-active':''),()=>{E.rate(s,q,E.rating(s,q)===value?0:value);save();render();notify(t('Bewertung lokal gespeichert.','Rating saved locally.'))});b.setAttribute('aria-pressed',String(E.rating(s,q)===value));b.dataset.action='rate-'+value;choices.append(b)}feedback.append(choices);optional.append(feedback);
 main.append(outcomes);options.append(optional);actions.append(main,options);
 row.append(actions);list.append(row)})
 if(focusSlot!==undefined&&focusAction){
  const row=list.querySelector?.('[data-slot="'+focusSlot+'"]');
  const same=row?.querySelector?.('[data-action="'+focusAction+'"]');
  const next=same&&!same.disabled?same:row?.querySelector?.('.quest-outcomes button:not(:disabled)')||row?.querySelector?.('summary');
  next?.focus?.({preventScroll:true});
 }
}
function notifyMastery(before,fallback){if(!before){notify(fallback);return}const unlocked=M.newUnlocks(before,M.calculate(s));if(!unlocked.length){notify(fallback);return}const first=unlocked[0];notify('🏅 '+t('Erfolg freigeschaltet: ','Achievement unlocked: ')+t(first.de,first.en)+' · '+first.game+(unlocked.length>1?' (+'+(unlocked.length-1)+')':''))}
function swap(p,i,kind){const wasOpen=$('quests').querySelectorAll('details.quest-options')[i]?.open;if(E.swap(s,p,i,kind)){save();sound('swap');render();if(wasOpen){const next=$('quests').querySelectorAll('details.quest-options')[i];if(next)next.open=true}}else notify(t('Keine passende Alternative verfügbar.','No suitable alternative available.'))}
function ideas(name,genre,appid){return catalog.ideas(name,genre,appid).map(E.quest)}
function add(name,steamAppId='',genre='',defer=false,platform='',metadata={}){const genreManual=!!catalog.genreKey(genre);genre=catalog.genreKey(genre)||catalog.detectGenre(metadata);const g=E.addGame(s,{name,steamAppId,genre,genreManual,igdbId:metadata.igdbId,coverId:restrictedArtwork(name)?'':metadata.coverId,platforms:platform?[platform]:[],quests:ideas(name,genre,steamAppId)});if(g&&!defer){E.refreshPool(s,catalog,g.id);save();render();if(canOnline()){if(researchNeeded(g))research(g);scheduleCoverMatching([g])}}return g}
function renderGames(){if(view!=='games')return;const mastery=new Map(M.calculate(s).map(r=>[r.id,r]));const q=E.norm($('game-filter').value),grid=$('game-grid'),expanded=new Set([...grid.querySelectorAll('details[open]')].map(d=>d.dataset.game));grid.replaceChildren();$('library-count').textContent=E.eligible(s).length+' / '+s.games.length+' '+t('aktiv','active');$('nav-count').textContent=s.games.length;
 community.card(grid,q);const games=s.games.filter(g=>E.norm(g.name).includes(q));if(!games.length){if(grid.childElementCount)return;grid.append(empty(t('Keine passenden Spiele','No matching games'),t('Füge einen Titel hinzu oder importiere installierte Games.','Add a title or import installed games.')));return}
 for(const g of games){const c=el('article','game-card'+(g.enabled?'':' off')),head=el('div','section-head');const pin=button(g.pinned?'★':'☆','icon',()=>{g.pinned=!g.pinned;save();render()},!g.enabled);pin.setAttribute('aria-label',t('Spiel bevorzugen: ','Prioritize game: ')+g.name);pin.setAttribute('aria-pressed',String(g.pinned));pin.title=t('Bei Rotationen bevorzugen','Prioritize in rotations');head.append(el('h3','',g.name),pin);let status=running.has(g.id)?t('Recherche läuft …','Researching…'):g.research?.status==='leads'?t('Quellen gefunden · keine automatische Freigabe','Sources found · not auto-approved'):g.research?.status==='profile'?t('Spielprofil gefunden','Game profile found'):g.research?.status==='no-match'?t('Keine neuen passenden Quellen','No new matching sources'):g.research?.status==='unavailable'?t('Quellen nicht erreichbar','Sources unavailable'):t('Lokale Ideen verfügbar','Local ideas available');
 c.append(cover(g),head);const progress=mastery.get(g.id);if(progress){const mini=el('div','mastery-mini');mini.append(masteryBar(progress),button(t('Erfolge ansehen','View achievements')+' · '+progress.unlocked+'/'+progress.achievements.length,'link-button mastery-link',()=>{masteryFocus=g.id;$('mastery-filter').value='';show('profile');$('mastery-grid').scrollIntoView({block:'start'})}));c.append(mini)}if(!g.steamAppId&&!g.coverId&&!catalog.find(g.name)?.ids?.[0]&&!restrictedArtwork(g.name))c.append(button(t('Cover / Spiel zuordnen','Match game / cover'),'link-button match-game',()=>openAddGame(g.platforms?.[0]||'',g)));if(g.coverId&&!g.steamAppId)c.append(el('small','igdb-attribution','IGDB'));const platformNames=(g.platforms||[]).map(id=>window.QRSteam.platform(id)?.name).filter(Boolean);if(platformNames.length)c.append(el('span','platform-tags',platformNames.join(' · ')));c.append(el('small','',(g.quests.some(q=>q.quality==='game')?'Customized Challenges':g.quests.length?'Genre Challenges':t('Noch kein Challenge-Pool','No challenge pool yet'))+' · '+g.quests.length+' '+t('Ideen','ideas')+' · '+status+(g.research?.checkedAt?' · '+g.research.checkedAt.slice(0,10):'')));
 if(!catalog.find(g.name,g.steamAppId)){
  const genreLabel=el('label','muted',t('Spieltyp','Game type')),select=el('select');select.setAttribute('aria-label',t('Spieltyp für ','Game type for ')+g.name);
  const automatic=el('option','',t('Nicht erkannt / Auto','Unknown / Auto'));automatic.value='';select.append(automatic);
  for(const [key,label] of Object.entries(catalog.genreNames)){const opt=el('option','',label);opt.value=key;select.append(opt)}
  select.value=catalog.genreKey(g.genre);select.onchange=()=>{g.genre=select.value;g.genreManual=!!select.value;E.refreshPool(s,catalog,g.id);save();render();if(!g.genre&&canOnline())research(g)};genreLabel.append(select);c.append(genreLabel);
  if(!g.quests.length)c.append(el('small','muted',t('Spieltyp wählen oder Recherche erneut starten. Bis dahin bleibt das Spiel in der Bibliothek, aber ohne Rotation.','Choose a game type or research again. The game stays in the library but is not rotated until then.')));
 }
 const a=el('div','actions');if(g.steamAppId){const b=button(t('▶ Spiel starten','▶ Launch game'),'secondary',()=>{});b.dataset.steamLaunch=g.steamAppId;a.append(b)}
 if(Object.keys(s.ratings).some(k=>k.startsWith(g.id+'|')))a.append(button(t('Bewertungen zurücksetzen','Reset ratings'),'secondary',()=>{if(confirm(t('Bewertungen für dieses Spiel löschen?','Reset ratings for this game?'))){for(const k of Object.keys(s.ratings))if(k.startsWith(g.id+'|'))delete s.ratings[k];save();render()}}));
 const enabled=button(g.enabled?t('Aktiv','Active'):t('Inaktiv','Inactive'),'secondary',()=>{g.enabled=!g.enabled;save();render()});enabled.setAttribute('aria-pressed',String(g.enabled));enabled.setAttribute('aria-label',t('In Rotation einbeziehen: ','Include in rotation: ')+g.name);enabled.title=g.enabled?t('Aus zukünftigen Rotationen ausschließen','Exclude from future rotations'):t('In zukünftige Rotationen aufnehmen','Include in future rotations');a.append(enabled,button('↻ '+t('Recherche','Research'),'secondary',()=>research(g),running.has(g.id)||!canOnline()),button(t('Entfernen','Remove'),'secondary',()=>{if(confirm(g.name+' '+t('entfernen? History bleibt erhalten.','remove? History stays intact.'))){s.games=s.games.filter(x=>x!==g);save();render()}}));c.append(a);
 const d=el('details');d.dataset.game=g.id;d.append(el('summary','muted',t('Challenge-Pool','Challenge pool')));let populated=false;
 const populate=()=>{if(populated)return;populated=true;if(!g.quests.length)d.append(el('p','muted',t('Für diesen Titel sind momentan keine Ideen verfügbar.','No ideas are currently available for this game.')));for(const q of g.quests){const p=el('p','muted',q.title+' · ');p.append(el('span','',q.description+' '),sourceLink(q));d.append(p)}};
 d.open=expanded.has(g.id);if(d.open)populate();d.ontoggle=()=>{if(d.open)populate()};c.append(d);grid.append(c)}
}
const researchNeeded=g=>((g.platforms||[]).includes('steam')&&!g.steamAppId)||(!catalog.find(g.name,g.steamAppId)&&!g.genreManual);
async function research(g){if(!canOnline()||running.has(g.id))return;running.add(g.id);renderGames();try{const r=await window.desktopResearch(g.name,g.steamAppId);if(!canOnline()||!s.games.includes(g))return;
 g.genre=catalog.refineGenre(g.genre,r.genre,g.genreManual);
 if((g.platforms||[]).includes('steam')&&!g.steamAppId&&E.appid(r.steamAppId)&&!s.games.some(x=>x!==g&&x.steamAppId===r.steamAppId)){g.steamAppId=r.steamAppId;const active=plan();if(active)for(const q of active.quests)if(q.game===g.id&&!q.steamAppId)q.steamAppId=g.steamAppId;}
 E.refreshPool(s,catalog,g.id);g.research={status:r.status,checkedAt:r.checkedAt||new Date().toISOString()};
 }catch{if(canOnline()&&s.games.includes(g))g.research={status:'unavailable',checkedAt:new Date().toISOString()}}finally{running.delete(g.id);if(s.games.includes(g)){save();render()}}}
let refreshing=false;
async function refresh(force=false){if(refreshing||!canOnline())return;refreshing=true;try{const games=s.games.filter(g=>g.enabled).filter(g=>force||(researchNeeded(g)&&(!g.research?.checkedAt||Date.now()-Date.parse(g.research.checkedAt)>(g.genre?7*86400000:86400000))));for(let i=0;i<games.length&&canOnline();i+=2)await Promise.all(games.slice(i,i+2).map(research));if(force)notify(t('Recherche beendet.','Research finished.'))}finally{refreshing=false}}
function historyRow(p,compact=false){const x=el('article',compact?'recent-row':'history-row'),h=el('div','section-head'),state=E.resolved(p)?t('Session beendet','Session finished'):t('Gaming-Session','Gaming session');const stamp=new Date(p.endedAt||p.startedAt||'');const time=Number.isFinite(stamp.getTime())?' · '+stamp.toLocaleTimeString(s.settings.language==='en'?'en-US':'de-DE',{hour:'2-digit',minute:'2-digit'}):'';x.dataset.profile=E.profileKey(p.profile)||'unknown';const title=el('div','history-heading');title.append(el('span','',state+' · '+p.date+time),profileBadge(p.profile));h.append(title,el('strong','', '+'+nf(p.reward)+' XP'));if(compact){x.append(h);return x}x.append(h,el('small','',E.count(p)+' '+t('erledigt','done')+' · '+p.quests.map(q=>q.name).join(' · ')));const d=el('details');d.append(el('summary','',t('Challenges anzeigen','Show challenges')));p.quests.forEach(q=>d.append(el('div','',(q.done?'✓ ':q.nextTime?'↗ ':'○ ')+q.name+' · '+q.title+(q.nextTime?' · '+t('Nächstes Mal','Next time'):''))));x.append(d);if(E.resolved(p))x.append(button(t('Ergebnisbild speichern','Save result image'),'secondary',()=>share(p)));return x}
function renderHistory(){const query=E.norm($('history-filter').value);let rows=E.history(s).filter(p=>p.quests.some(q=>E.norm(q.name+' '+q.title).includes(query)));if(!$('history-all').checked)rows=rows.slice(0,10);$('history-list').replaceChildren(...rows.map(p=>historyRow(p)));if(!rows.length)$('history-list').append(empty(t('Noch keine Einträge','No entries yet'),t('Deine Gaming-Sessions erscheinen hier.','Your gaming sessions appear here.')));}
function renderRecent(){$('recent').replaceChildren(...E.history(s).slice(0,3).map(p=>historyRow(p,true)));if(!$('recent').children.length)$('recent').append(el('p','muted',t('Noch keine Rotationen.','No rotations yet.')))}
function renderProgress(st){$('balance').textContent=nf(st.points);$('mini-level').textContent=st.level;$('mini-rank').textContent=st.rank.name+' · Level '+st.level;$('xp-progress').style.width=st.xp/10+'%';$('xp-label').textContent=nf(st.xp)+' / '+nf(1000)+' XP';}
function masteryBar(r){const box=el('div','mastery-progress'),head=el('div','mastery-meta'),track=el('div','progress-track'),fill=el('div');head.append(el('strong','accent','Level '+r.level),el('small','',nf(r.xp)+' XP'));track.setAttribute('role','progressbar');track.setAttribute('aria-label',t('Spiellevel-Fortschritt','Game level progress'));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(r.nextXP));track.setAttribute('aria-valuenow',String(r.levelXP));fill.style.width=r.levelXP/r.nextXP*100+'%';track.append(fill);box.append(head,track,el('small','muted',nf(r.levelXP)+' / '+nf(r.nextXP)+' XP · '+nf(r.done)+' '+t('Challenges erledigt','challenges completed')));return box}
function renderMastery(){if(view!=='profile')return;const grid=$('mastery-grid'),filter=E.norm($('mastery-filter').value),open=new Set([...grid.querySelectorAll('details[open]')].map(x=>x.dataset.game));const records=M.calculate(s).filter(r=>E.norm(r.name).includes(filter));grid.replaceChildren();if(!records.length){grid.append(empty(t('Noch keine Spiele','No games yet'),t('Füge Spiele hinzu und schließe Challenges ab.','Add games and complete challenges.')));return}
 for(const r of records){const card=el('article','mastery-card'),head=el('div','mastery-title'),info=el('div');info.append(el('h3','',r.name),el('small','muted',r.active?t('Spielbibliothek','Game library'):t('Aus deiner History','From your history')));head.append(cover(r),info);card.append(head,masteryBar(r));const details=el('details','mastery-achievements');details.dataset.game=r.id;details.open=open.has(r.id)||masteryFocus===r.id;details.append(el('summary','',t('Erfolge','Achievements')+' · '+r.unlocked+' / '+r.achievements.length));for(const a of r.achievements){const row=el('div','mastery-achievement'+(a.unlocked?' unlocked':'')),icon=el('span','mastery-medal',a.unlocked?'🏅':'◇'),text=el('div','mastery-achievement-text');icon.setAttribute('aria-hidden','true');text.append(el('strong','',t(a.de,a.en)),el('small','',t(a.detailDe,a.detailEn)));const metrics=[a.value+'/'+a.target];if(a.daysTarget>1)metrics.push(a.days+'/'+a.daysTarget+' '+t('Tage','days'));if(a.uniqueTarget)metrics.push(a.unique+'/'+a.uniqueTarget+' '+t('versch.','different'));if(a.modes!==undefined)metrics.push(a.modes+'/3 '+t('Modi','modes'));text.append(el('small','mastery-metric',a.unlocked?t('Freigeschaltet','Unlocked'):metrics.join(' · ')));const bar=el('div','progress-track'),fill=el('div');fill.style.width=a.percent+'%';bar.append(fill);text.append(bar);row.append(icon,text);details.append(row)}card.append(details);grid.append(card)}masteryFocus=null;
}
function renderStats(st=E.stats(s)){$('level').textContent=st.level;
 const vals=[[t('Punkte','Points'),nf(st.points)],[t('Challenges','Challenges'),st.done],[t('Spiele','Games'),st.games],[t('Rotationen','Rotations'),st.rotations],[t('Geschätzte Minuten','Estimated minutes'),st.minutes],[t('Beste Rotation','Best rotation'),nf(st.bestReward)+' XP'],[t('Rang','Rank'),st.rank.name]];
 $('stat-grid').replaceChildren(...vals.map(([l,v])=>{const x=el('article','panel');x.append(el('span','muted',l),el('strong','stat-val',v));return x}));
 const days=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-6+i);const date=E.day(d);return {label:d.toLocaleDateString(s.settings.language,{weekday:'short'}),count:s.plans.filter(p=>p.date===date).reduce((a,p)=>a+E.count(p),0)}}),max=Math.max(1,...days.map(d=>d.count));
 $('week').replaceChildren(...days.map(d=>{const x=el('div','column'),b=el('div','bar');b.style.height=(d.count/max*75)+'%';x.append(el('span','',d.count),b,el('small','',d.label));return x}));
 $('badges').replaceChildren(...[[st.done>=1,'✦',t('Erster Schritt','First step')],[st.games>=5,'◇',t('Weltenbummler','Explorer')],[st.rotations>=10,'★',t('Rotation Veteran','Rotation veteran')],[st.points>=5000,'⬡',t('5.000 XP','5,000 XP')]].map(([yes,icon,name])=>{const x=el('div','badge-row'+(yes?'':' locked'));x.append(el('strong','accent',icon),el('span','',name),el('small','',yes?t('Freigeschaltet','Unlocked'):t('Gesperrt','Locked')));return x}))
 renderMastery();
}
function renderSettings(){catalogState();updateUi();$('language').value=s.settings.language;$('mode').value=s.settings.mode;$('volume').value=s.settings.volume;$('sound-setting').checked=s.settings.sound;$('online-setting').checked=s.settings.online;$('sound').textContent=s.settings.sound?'♫':'♩';$('sound').setAttribute('aria-pressed',String(s.settings.sound));$('migrate').disabled=s.games.length>0||s.plans.length>0||window.questDesktop.localOnly}
const community=window.createCommunity({getState:()=>s,$,el,button,t,save,render,plan,share,lastComplete,show});
function render(){
 translate();$('nav-count').textContent=s.games.length;
 const points=E.balance(s);renderProgress({points,level:1+Math.floor(points/1000),xp:points%1000,rank:E.rank(points)});
 if(view==='today'){renderToday();renderRecent()}
 else if(view==='games')renderGames();
 else if(view==='history')renderHistory();
 else if(view==='profile')renderStats();
 else if(view==='stream')renderStream();
 renderSettings();community.refresh();publishObs();
}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function share(p){
 if(!E.resolved(p)){notify(t('Noch keine fertige Session.','No completed session yet.'));return}
 const canvas=document.createElement('canvas'),rows=p.quests.slice(0,10);canvas.width=1080;canvas.height=300+rows.length*82;const ctx=canvas.getContext('2d');
 function fit(value,width){let str=String(value);while(str.length>1&&ctx.measureText(str).width>width)str=str.slice(0,-2)+'…';return str}
 ctx.fillStyle='#10171b';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#243b2a';ctx.fillRect(0,0,1080,225);
 const logo=document.querySelector?.('.brand .logo');let logoX=48;
 if(logo?.complete&&logo.naturalWidth){try{ctx.drawImage(logo,48,25,48,48);logoX=108}catch{}}
 ctx.font='bold 34px Segoe UI, sans-serif';ctx.fillStyle='#e9eeed';ctx.fillText('Quest',logoX,60);ctx.fillStyle='#BFFD63';ctx.fillText('Rotation',logoX+ctx.measureText('Quest').width,60);
 ctx.fillStyle='#e9eeed';ctx.font='bold 48px Segoe UI, sans-serif';ctx.fillText(t('Deine Gaming-Session','Your gaming session'),48,128);
 ctx.fillStyle='#b6f578';ctx.font='bold 38px Segoe UI, sans-serif';ctx.fillText('+'+nf(p.reward)+' XP  ·  '+rows.length+' Games',48,190);
 // Offline QR (ReportLab, M, https://quest-rotation.pages.dev/) with 4-module quiet zone.
 const matrix='11111110001110100111101111111/10000010111101000011001000001/10111010001110010011001011101/10111010001101001010001011101/10111010110111001001001011101/10000010000100111101101000001/11111110101010101010101111111/00000000011000010100100000000/10101010001010001101100010010/11111001111001011100101001001/10110010111010111010011100111/11011100111001101111010100010/11001111011110111101101101011/11100000010010110100111001001/11010110111101000100110111011/10110101100000001111100001010/10111110111010011100011001011/00000000001111000100101001101/10010111001010101000001110011/01000000100101101111011001010/10010111001010100100111110000/00000000101110101111100010111/11111110011011000111101011011/10000010001100011110100011000/10111010111100001110111110001/10111010011000001001000010111/10111010101001001101100111001/10000010001001111100101000010/11111110101000101101110011011'.split('/');
 ctx.fillStyle='#fff';ctx.fillRect(860,20,185,185);ctx.fillStyle='#10171b';
 matrix.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')ctx.fillRect(880+x*5,40+y*5,5,5)}));
 const mastery=new Map(M.calculate(s).map(r=>[r.id,r]));
 rows.forEach((q,i)=>{const y=246+i*82;ctx.fillStyle='#1b2826';ctx.fillRect(38,y,1004,68);ctx.fillStyle='#b6f578';ctx.font='bold 24px Segoe UI, sans-serif';ctx.fillText(q.done?'✓':'↗',58,y+40);ctx.fillStyle='#e9eeed';ctx.fillText(fit(q.name,620),100,y+28);const record=mastery.get(q.game);if(record){ctx.textAlign='right';ctx.fillStyle='#b6f578';ctx.font='bold 20px Segoe UI, sans-serif';ctx.fillText('Lv. '+record.level+' · '+nf(record.xp)+' XP',1020,y+28,275);ctx.textAlign='left'} ctx.fillStyle='#aab8b2';ctx.font='20px Segoe UI, sans-serif';ctx.fillText(fit(q.title+(q.nextTime?' · '+t('Nächstes Mal','Next time'):''),925),100,y+54)});
 ctx.fillStyle='#aab8b2';ctx.font='17px Segoe UI, sans-serif';ctx.fillText(p.date+'  ·  https://quest-rotation.pages.dev',48,canvas.height-20);
 canvas.toBlob(blob=>{if(blob)download('QuestRotation-result-'+p.date+'.png',blob,'image/png');else notify(t('Bild konnte nicht gespeichert werden.','Could not save image.'))},'image/png');
}
function lastComplete(){return E.history(s).find(E.resolved)}
function renderPoll(){const p=plan(),slot=$('poll-slot'),game=$('poll-game'),oldSlot=slot.value,oldGame=game.value;slot.replaceChildren();game.replaceChildren();
 if(p&&!p.paused&&!p.archived)p.quests.forEach((q,i)=>{if(E.answered(q)||q.locked||E.progress(q)>0)return;const opt=el('option','',q.name);opt.value=i;slot.append(opt)});
 if([...slot.options].some(o=>o.value===oldSlot))slot.value=oldSlot;
 const choices=E.eligible(s).filter(g=>!p?.quests.some(q=>q.game===g.id));for(const g of choices){const opt=el('option','',g.name);opt.value=g.id;game.append(opt)}
 if([...game.options].some(o=>o.value===oldGame))game.value=oldGame;
 $('poll-apply').disabled=!slot.options.length||!game.options.length;$('poll-copy').disabled=$('poll-apply').disabled;
}
function renderStream(){$('stream-enabled').checked=s.settings.stream;$('stream-enabled').disabled=window.questDesktop.localOnly;$('obs-copy').disabled=!$('obs-url').value||!s.settings.stream;$('stream-share').disabled=!lastComplete();renderPoll()}
let obsSent='',obsQueue=Promise.resolve(),obsTemporary=false;
function publishObs(){
 if(window.questDesktop.localOnly)return;const p=plan(),payload={enabled:s.settings.stream,summary:p?E.count(p)+' '+t('erledigt','done')+' · '+nf(E.resolved(p)?p.reward:E.earned(p))+' XP':t('Keine aktive Rotation','No active rotation'),rows:p?.quests.map(q=>({game:q.name,title:q.title,done:q.done,nextTime:!!q.nextTime,nextTimeLabel:t('Nächstes Mal','Next time')}))||[]};const sig=JSON.stringify(payload);if(sig===obsSent&&!obsTemporary)return;obsSent=sig;
 obsQueue=obsQueue.catch(()=>{}).then(async()=>{const r=await fetch('/api/obs',{method:'POST',headers:{'Content-Type':'application/json'},body:sig});if(!r.ok)throw Error();if(payload.enabled){const j=await r.json();if(s.settings.stream){$('obs-url').value=j.url;$('obs-copy').disabled=false;obsTemporary=!!j.temporary;$('obs-status').textContent=obsTemporary?t('Vorübergehender Link – bisherige OBS-Quelle wird wiederhergestellt.','Temporary link – restoring the original OBS source.'):t('Lokale Quelle bereit','Local source ready')}}else{obsTemporary=false;$('obs-url').value='';$('obs-copy').disabled=true;$('obs-status').textContent=''}}).catch(()=>{obsSent='';$('obs-status').textContent=t('OBS-Quelle nicht erreichbar','OBS source unavailable')})
}
setInterval(()=>{if(obsTemporary&&s.settings.stream)publishObs()},10000);
async function copyField(input){try{await navigator.clipboard.writeText(input.value);notify(t('Kopiert','Copied'))}catch{input.hidden=false;input.focus();input.select();notify(t('Text markieren und Strg+C drücken.','Select the text and press Ctrl+C.'))}}
function catalogState(){const x=$('catalog-status');if(x)x.textContent=t('Katalogrevision ','Catalog revision ')+catalog.revision+' · '+({local:t('lokal verfügbar','available offline'),checking:t('prüfe…','checking…'),current:t('aktuell','current'),updated:t('aktualisiert','updated'),failed:t('Offline-Katalog bleibt aktiv','offline catalog retained')})[catalogStatus];const b=$('check-catalog');if(b)b.disabled=catalogLoading||!canOnline()}
async function syncCatalog(manual=false){
 if(catalogLoading||!canOnline())return;catalogLoading=true;catalogStatus='checking';catalogState();
 try{const r=await fetch('/api/catalog',{method:'POST',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('catalog unavailable');const raw=await r.text();if(raw.length>1500000)throw Error('too large');const data=JSON.parse(raw);if(!catalog.validSnapshot(data)||data.revision<catalog.revision)throw Error('invalid catalog');
 if(catalog.install(data)){try{localStorage.setItem(CATALOG_KEY,raw)}catch{}E.refreshPool(s,catalog);if(!plan()&&E.eligible(s).length)E.autoGenerate(s);save();render();catalogStatus='updated'}else catalogStatus='current';
 }catch{catalogStatus='failed'}finally{catalogLoading=false;catalogState();if(manual)notify($('catalog-status').textContent)}
}
let checkingUpdate=false,updateInfo=null,updatePhase='idle',updateProgress=0,updateIndeterminate=false,updatePollRunning=false;
function updateUi(){
 if(storeBuild){
  const check=$('check-update');check.textContent=t('Update im Store prüfen','Check for updates in Store');check.disabled=checkingUpdate;
  $('update-link').hidden=true;$('update-install').hidden=true;$('update-progress').hidden=true;$('update-notice').classList.add('hidden');
  if(!checkingUpdate)$('update-status').textContent=t('Updates werden vom Microsoft Store verwaltet.','Updates are managed by the Microsoft Store.');
  return;
 }
 const j=updateInfo,available=!!j?.available,integrated=!!j?.integrated,busy=['downloading','verifying','applying'].includes(updatePhase);
 const manual=$('update-link'),install=$('update-install'),notice=$('update-notice'),progress=$('update-progress');
 manual.hidden=!available||busy;install.hidden=!available||!integrated;install.disabled=busy||!canOnline();
 install.textContent=t('Jetzt aktualisieren','Update now');
 if(available)manual.href='https://github.com/mkito89/quest-rotation/releases/tag/'+j.tag;
 let message=j?.store?t('Updates werden vom Microsoft Store verwaltet.','Updates are managed by the Microsoft Store.'):available?t('Neue Version verfügbar: ','New version available: ')+j.tag:j?t('Du bist auf dem neuesten Stand.','You are up to date.'):'';
 if(updatePhase==='downloading')message=t('Update wird heruntergeladen …','Downloading update…')+(updateIndeterminate?'':' '+updateProgress+' %');
 if(updatePhase==='verifying')message=t('Update wird überprüft …','Verifying update…');
 if(updatePhase==='applying')message=t('Spielstand sichern und QuestRotation neu starten …','Saving progress and restarting QuestRotation…');
 if(updatePhase==='error')message=t('Update konnte nicht abgeschlossen werden. Bitte erneut versuchen oder manuell herunterladen.','Update could not be completed. Retry or download manually.');
 if(updatePhase!=='idle'||j)$('update-status').textContent=message;
 progress.hidden=!busy;
 if(busy){if(updatePhase==='downloading'&&!updateIndeterminate)progress.value=updateProgress;else progress.removeAttribute('value');}
 $('check-update').disabled=checkingUpdate||busy;
 notice.classList.toggle('hidden',!available&&!busy);notice.replaceChildren();
 if(available||busy){
  notice.append(document.createTextNode(message+' '));
  if(!busy){if(integrated){const b=button(t('Jetzt aktualisieren','Update now'),'primary update-action',startPortableUpdate,!canOnline());notice.append(b)}else{const a=el('a','',t('Release öffnen','Open release'));a.href=manual.href;a.target='_blank';a.rel='noopener noreferrer';notice.append(a)}}
 }
}
async function checkUpdate(manual=false){
 if(storeBuild){
  if(!manual||checkingUpdate)return;
  checkingUpdate=true;updateUi();
  try{
   const r=await fetch('/api/store/open',{method:'POST',signal:AbortSignal.timeout(10000)});
   if(!r.ok)throw Error();
   $('update-status').textContent=t('Microsoft Store geöffnet.','Microsoft Store opened.');
  }catch{$('update-status').textContent=t('Microsoft Store konnte nicht geöffnet werden.','Microsoft Store could not be opened.')}finally{checkingUpdate=false;$('check-update').disabled=false}
  return;
 }
 if(checkingUpdate||updatePollRunning)return;if(!canOnline()){if(manual)$('update-status').textContent=t('Online-Verbindung nötig.','Internet connection required.');return}checkingUpdate=true;$('check-update').disabled=true;$('update-status').textContent=t('Suche läuft …','Checking…');
 try{
  const r=await fetch('/api/update',{method:'POST',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();const j=await r.json();
  if(!j.store&&!/^v\d{1,4}\.\d{1,4}\.\d{1,4}(?:-beta\.\d{1,4})?$/.test(j.tag))throw Error();
  updateInfo=j;updatePhase='idle';updateUi();
 }catch{$('update-status').textContent=t('Update-Suche momentan nicht möglich.','Update check unavailable.')}finally{checkingUpdate=false;$('check-update').disabled=false}
}
async function startPortableUpdate(){
 if(storeBuild||updatePollRunning||!updateInfo?.available||!updateInfo?.integrated||!canOnline())return;
 // Explicit click only; never auto-install during a background update check.
 updatePollRunning=true;updatePhase='downloading';updateProgress=0;updateIndeterminate=true;updateUi();
 let applySent=false;
 try{
  const response=await fetch('/api/update/prepare',{method:'POST',signal:AbortSignal.timeout(10000)});
  if(!response.ok&&response.status!==409)throw Error();
  for(let i=0;i<240;i++){
   await new Promise(resolve=>setTimeout(resolve,1000));
   let data;
   try{const r=await fetch('/api/update/status',{cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error();data=await r.json()}catch{if(applySent)return;throw Error()}
   if(data.phase==='error'||data.phase==='idle')throw Error();
   updatePhase=data.phase==='ready'?'verifying':data.phase;updateIndeterminate=!(data.total>0);updateProgress=Math.max(0,Math.min(100,Math.floor(100*data.bytes/Math.max(1,data.total))));updateUi();
   if(data.phase==='ready'&&!applySent){
    const r=await fetch('/api/update/apply',{method:'POST',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();applySent=true;updatePhase='applying';updateUi();
   }
  }
  throw Error();
 }catch{updatePhase='error';updateUi()}finally{updatePollRunning=false}
}
$('update-install').onclick=startPortableUpdate;
function importData(raw){const restored=E.restore(raw?.data||raw);if((s.games.length||s.plans.length)&&!confirm(t('Aktuelles V2-Profil ersetzen? Exportiere vorher ein Backup.','Replace the current V2 profile? Export a backup first.')))return; s=restored;E.refreshPool(s,catalog);save();render();notify(t('Daten übernommen.','Data imported.'))}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=e=>{e.preventDefault();show(b.dataset.view)});
$('game-profile').onchange=()=>{s.settings.profile=$('game-profile').value;save();render();notify(t('Profil für die nächste Rotation gewählt.','Profile selected for the next rotation.'))};
$('stream-enabled').onchange=()=>{s.settings.stream=$('stream-enabled').checked;save();render()};
$('obs-copy').onclick=()=>copyField($('obs-url'));
$('poll-copy').onclick=()=>{const field=$('poll-text');field.hidden=false;field.value=[...$('poll-game').options].filter(o=>o.value).slice(0,5).map((o,i)=>(i+1)+'. '+o.textContent).join('\n');copyField(field)};
$('poll-apply').onclick=()=>{const p=plan(),i=Number($('poll-slot').value);if(E.chooseGame(s,p,i,$('poll-game').value)){save();render();notify(t('Zuschauerwahl übernommen.','Viewer choice applied.'))}};
$('share-session').onclick=()=>share(plan());$('stream-share').onclick=()=>share(lastComplete());
$('check-update').onclick=()=>checkUpdate(true);$('check-catalog').onclick=()=>syncCatalog(true);
$('target').onchange=()=>{s.settings.target=Number($('target').value);save();render()};
$('generate').onclick=()=>{const p=plan(),next=E.resolved(p)?E.startNext(s):E.generate(s,{force:true});if(next){save();sound('swap');render()}};
$('archive-session').onclick=()=>{if(E.closeSession(s,plan(),'archive')){save();render();notify(t('Session archiviert. Deine XP bleiben erhalten.','Session archived. Your XP are preserved.'))}};
$('delete-session').onclick=()=>{const p=plan();if(!E.resolved(p))return;if(!confirm(t('Diese Session wirklich löschen? '+nf(p.reward)+' XP und der History-Eintrag gehen verloren.','Really delete this session? '+nf(p.reward)+' XP and its history entry will be lost.')))return;if(E.closeSession(s,p,'delete')){save();render();notify(t('Session gelöscht.','Session deleted.'))}};
$('pause').onclick=()=>{const p=plan();if(p){p.paused=!p.paused;save();render()}};
$('mastery-filter').oninput=renderMastery;$('game-filter').oninput=renderGames;$('history-filter').oninput=renderHistory;$('history-all').onchange=renderHistory;
$('refresh-all').onclick=()=>refresh(true);
$('sound').onclick=()=>{s.settings.sound=!s.settings.sound;save();sound('check');renderSettings()};
for(const [id,key] of [['language','language'],['mode','mode'],['volume','volume'],['sound-setting','sound'],['online-setting','online']])$(id).onchange=e=>{const a=e.target;s.settings[key]=a.type==='checkbox'?a.checked:a.type==='range'?Number(a.value):a.value;save();render();if(key==='online'){if(a.checked){syncCatalog();refresh();$('chartsRefresh').click();if(view==='games')scheduleCoverMatching(s.games)}else coverQueue.clear()}};
$('export').onclick=()=>download('QuestRotation-backup-'+E.day()+'.json',JSON.stringify(s,null,2),'application/json');
$('import-backup').onclick=()=>$('backup-file').click();
$('backup-file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>16*1024*1024)throw Error();importData(JSON.parse(await f.text()))}catch{notify(t('Ungültiges Backup.','Invalid backup.'))}finally{e.target.value=''}};
$('migrate').onclick=async()=>{try{if(s.games.length||s.plans.length)return;const r=await fetch('/api/legacy');if(!r.ok)throw Error();const raw=await r.json();if(!raw?.data){notify(t('Keine Beta-Daten gefunden.','No beta data found.'));return}importData(raw)}catch{notify(t('Beta-Import nicht möglich.','Beta import failed.'))}};
$('export-history').onclick=()=>{const cell=x=>'"'+String(x??'').replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"';const lines=[['date','game','challenge','done','rotation_reward','session_id','started_at','ended_at','status','profile'],...E.history(s).flatMap(p=>p.quests.map((q,i)=>[p.date,q.name,q.title,q.done,i===0?p.reward:0,p.id,p.startedAt,p.endedAt,q.done?'done':q.nextTime?'next_time':'open',p.profile||'']))];download('QuestRotation-history.csv','\uFEFF'+lines.map(r=>r.map(cell).join(';')).join('\r\n'),'text/csv')};
const canonicalTitle=name=>({'lol':'League of Legends','tft':'Teamfight Tactics'}[E.norm(name)]||name);
function restrictedArtwork(name){return /^(leagueoflegends|teamfighttactics|tft$|lol$)/.test(E.norm(name).replace(/ /g,''))}
function normalizeSearch(raw){
 return (Array.isArray(raw?.games)?raw.games:[]).filter(x=>x&&typeof x.name==='string'&&x.name.trim()&&E.appid(x.igdbId)).slice(0,12).map(x=>({name:x.name.trim().slice(0,160),igdbId:E.appid(x.igdbId),coverId:restrictedArtwork(x.name)?'':E.igdbCover(x.coverId),year:Number.isInteger(x.year)&&x.year>=1950&&x.year<=2100?x.year:null,platforms:Array.isArray(x.platforms)?x.platforms.filter(y=>typeof y==='string').slice(0,20):[],genres:Array.isArray(x.genres)?x.genres.filter(y=>typeof y==='string').slice(0,20):[]}));
}
async function searchGames(name){
 const r=await fetch('/api/games/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({q:name.slice(0,100)}),signal:AbortSignal.timeout(14000)});
 if(!r.ok)throw Error('Search unavailable');
 const data=await r.json();if(!Array.isArray(data?.games))throw Error('Search unavailable');return normalizeSearch(data);
}
const coverQueue=new Set();let matching=false;
const coverLookupDue=g=>g&&s.games.includes(g)&&!g.steamAppId&&!g.coverId&&!catalog.find(g.name)?.ids?.[0]&&!restrictedArtwork(g.name)&&Date.now()-(g.coverLookupAt||0)>86400000;
function scheduleCoverMatching(games){
 if(!canOnline())return;
 for(const g of games.filter(coverLookupDue).slice(0,30))if(coverQueue.size<50)coverQueue.add(g);
 if(matching||!coverQueue.size)return;
 matching=true;(async()=>{
  try{
   while(coverQueue.size&&canOnline()){
    const g=coverQueue.values().next().value;coverQueue.delete(g);if(!coverLookupDue(g))continue;
    const before=g.name;let results;
    try{results=await searchGames(before)}catch{ // network errors: do not mark as a completed lookup or storm the endpoint
     coverQueue.clear();break;
    }
    if(!canOnline()||!s.games.includes(g)||g.name!==before||g.coverId)continue;
    g.coverLookupAt=Date.now();
    const hits=results.filter(x=>x.coverId&&(g.igdbId?x.igdbId===g.igdbId:E.norm(x.name)===E.norm(g.name))&&(!['zelda','mario','pokemon','final fantasy','call of duty','battlefield','forza','halo'].includes(E.norm(g.name))||g.igdbId));
    if(hits.length===1&&!s.games.some(y=>y!==g&&y.igdbId===hits[0].igdbId)){
     g.igdbId=hits[0].igdbId;g.coverId=hits[0].coverId;if(!g.genre){g.genre=catalog.detectGenre(hits[0]);E.refreshPool(s,catalog,g.id)}
    }
    save();renderGames();await new Promise(resolve=>setTimeout(resolve,350));
   }
  }finally{matching=false;coverQueue.clear()}
 })().catch(()=>{});
}
function openAddGame(platform='',game=null){
 $('add-form').reset();selectedResult=null;repairGame=game;queryCounter++;clearTimeout(searchTimer);$('suggestions').replaceChildren();$('igdb-credit').hidden=true;
 $('search-status').textContent=t('Suche nach einem Titel.','Search for a title.');
 $('add-title').textContent=game?t('Spiel / Cover zuordnen','Match game / cover'):t('Spiel hinzufügen','Add game');$('importSteam').hidden=!!game;$('genre').hidden=!!game;$('genre-label').hidden=!!game;
 const select=$('game-platform');select.replaceChildren();
 const all=el('option','',t('Nicht angegeben','Not specified'));all.value='';select.append(all);
 for(const p of window.QRSteam.platforms){const o=el('option','',p.id==='other'?t('Andere Plattform','Other platform'):p.name);o.value=p.id;select.append(o)}
 select.value=platform;
 $('add-dialog').showModal();$('game-name').value=game?.name||'';$('game-name').focus();if(game)queueSuggestions();
 updateAddLabel();
}
function updateAddLabel(){$('add-submit').textContent=repairGame?t('Zuordnung speichern','Save match'):selectedResult?t('Spiel hinzufügen','Add game'):t('Manuell hinzufügen','Add manually');$('add-submit').disabled=!!repairGame&&!selectedResult}
$('add-game').onclick=()=>openAddGame();
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$('add-dialog').addEventListener('close',()=>{if(!$('add-dialog').open){queryCounter++;clearTimeout(searchTimer);repairGame=null;selectedResult=null}});
function queueSuggestions(){selectedResult=null;clearTimeout(searchTimer);let id=++queryCounter;const name=$('game-name').value.trim();$('suggestions').replaceChildren();$('igdb-credit').hidden=true;updateAddLabel();$('search-status').textContent=name.length<2?t('Mindestens zwei Zeichen eingeben.','Enter at least two characters.'):t('Suche läuft …','Searching…');if(name.length<2)return;searchTimer=setTimeout(()=>suggest(name,id),500)}
$('game-name').oninput=queueSuggestions;$('game-platform').onchange=()=>{if(!selectedResult)queueSuggestions();else updateAddLabel()};
async function suggest(name,id){
 const query=E.norm(name),names=[...catalog.profiles.filter(p=>p.names.some(x=>E.norm(x).includes(query))).map(p=>p.names[0]),...catalog.definitions.map(d=>d[1]).filter(x=>E.norm(x).includes(query))].slice(0,6).map(name=>({name,local:true}));
 let items=[],onlineAvailable=false;
 const source=$('game-platform').value;
 if(canOnline()){
  try{items=await searchGames(name);onlineAvailable=true;}catch{}
  if(source==='steam'&&id===queryCounter)try{
   const r=await fetch('/api/feed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:'https://store.steampowered.com/api/storesearch/?term='+encodeURIComponent(name)+'&l=english&cc=DE'}),signal:AbortSignal.timeout(10000)});
   if(r.ok){const j=await r.json();const steam=(j.items||[]).filter(x=>E.appid(x.id)&&typeof x.name==='string').slice(0,6).map(x=>({name:x.name,steamAppId:String(x.id)}));
    for(const x of steam){const exact=items.find(y=>E.norm(y.name)===E.norm(x.name)&&items.filter(z=>E.norm(z.name)===E.norm(x.name)).length===1);if(exact)exact.steamAppId=x.steamAppId;else items.push(x)}
   }
  }catch{}
 }
 if(id!==queryCounter||!$('add-dialog').open)return;
 const seen=new Set(items.map(x=>E.norm(x.name)));if(!repairGame)for(const x of names){const k=E.norm(x.name);if(!seen.has(k)){seen.add(k);items.push(x)}}
 if(repairGame)items=items.filter(x=>x.igdbId&&x.coverId);
 $('igdb-credit').hidden=!items.some(x=>x.igdbId);
 $('search-status').textContent=onlineAvailable?(items.length?t('Wähle deinen Titel aus.','Choose your game.'):t('Keine passenden Treffer.','No matching results.')):t('Online-Spielsuche nicht verfügbar. Lokale Vorschläge oder manuelle Eingabe möglich.','Online game search unavailable. Local suggestions or manual entry are available.');
 for(const x of items){
  const b=button('','search-result',()=>{
   $('game-name').value=x.name;selectedResult=x;queryCounter++;$('suggestions').replaceChildren();$('search-status').textContent=x.name+(x.year?' · '+x.year:'');updateAddLabel();
  });
  const text=el('div','result-info');text.append(el('strong','',x.name));
  const info=[x.year,x.platforms?.join(' · '),x.genres?.join(' / '),x.steamAppId?'Steam':'',x.local?t('Lokaler Challenge-Katalog','Local challenge catalogue'):''].filter(Boolean).join(' · ');
  if(info)text.append(el('small','',info));b.append(cover(x),text);$('suggestions').append(b);
 }
}
$('add-form').onsubmit=e=>{
 e.preventDefault();const name=$('game-name').value.trim(),platform=$('game-platform').value;if(!name)return;
 const canonical=canonicalTitle(name),result=selectedResult;
 if(repairGame){
  const g=repairGame;if(!result?.igdbId||!result.coverId||!s.games.includes(g))return;
  if(s.games.some(y=>y!==g&&y.igdbId===result.igdbId)){notify(t('Dieser Titel ist bereits in deiner Bibliothek.','This game is already in your library.'));return}
  if(E.norm(g.name)!==E.norm(canonical)&&!confirm(t('„'+g.name+'“ durch „'+canonical+'“ präzisieren? XP und History bleiben erhalten.','Match “'+g.name+'” to “'+canonical+'”? XP and history remain intact.')))return;
  if(E.norm(g.name)!==E.norm(canonical)){g.name=canonical;g.quests=ideas(canonical,g.genre,g.steamAppId)}
  g.igdbId=result.igdbId;g.coverId=result.coverId;if(!g.genre)g.genre=catalog.detectGenre(result);E.refreshPool(s,catalog);g.coverLookupAt=Date.now();g.platforms=E.platformList([...(g.platforms||[]),platform]);save();render();$('add-dialog').close();notify(t('Spiel und Cover zugeordnet.','Game and cover matched.'));return;
 }
 add(canonical,platform==='steam'?result?.steamAppId||'':'',$('genre').value,false,platform,result||{});
 $('add-dialog').close();notify(t('Spiel hinzugefügt.','Game added.'));
};
window.QRSteam.init({getGames:()=>s.games,onManual:openAddGame,onImport:async items=>{const added=items.map(g=>add(canonicalTitle(g.name),g.appid,'',true,g.platform)).filter(Boolean);save();render();refresh();notify(items.length+' '+t('Spiele importiert','games imported'));scheduleCoverMatching(added)},notify,t,localOnly:window.questDesktop.localOnly});
let lastDay=E.day();setInterval(()=>{if(E.day()!==lastDay){lastDay=E.day();E.autoGenerate(s);save();render()}},30000);
window.addEventListener('online',()=>{syncCatalog();refresh();render();checkUpdate();if(view==='games')scheduleCoverMatching(s.games)});window.addEventListener('offline',()=>{catalogState()});E.refreshPool(s,catalog);if(!plan()&&E.eligible(s).length)E.autoGenerate(s);
save();render();const chart=document.createElement('script');chart.src='charts.js';document.head.append(chart);syncCatalog();refresh();checkUpdate();
})();




