// Community progress lives in settings so backups retain it without modifying game records.
window.createCommunity = ({getState, $, el, button, t, save, render, plan, share, lastComplete, show}) => {
 const site='https://quest-rotation.pages.dev/', address='mkito89@gmail.com';
 const settings=()=>getState().settings;
 const tasks=()=>[
  ['friend','Sharing is Caring',100,t('Empfehle QuestRotation einem Freund.','Recommend QuestRotation to a friend.'),'link'],
  ['image','Show Your Rotation',100,t('Teile ein Ergebnisbild deiner Rotation.','Share a rotation result image.'),'png'],
  ['idea','Creative Mind',150,t('Schlage eine Challenge vor.','Suggest a challenge.'),'challenge'],
  ['bug','Bug Hunter',200,t('Du hast einen Fehler entdeckt? Melde ihn uns.','Found a bug? Tell us about it.'),'bug'],
  ['voice','Your Voice',100,t('Gib uns konstruktives Feedback.','Give us constructive feedback.'),'feedback'],
  ['duo','Better Together',100,t('Spiele eine Challenge mit einem Freund.','Play a challenge with a friend.')],
  ['group','Spread the Word',200,t('Stelle QuestRotation in einer Gaming-Community vor, wenn es dort erlaubt ist.','Introduce QuestRotation to a gaming community where permitted.'),'link'],
  ['beta','Beta Tester',250,t('Teste eine neue Beta und gib uns Feedback.','Test a new beta and give us feedback.'),'feedback']
 ];
 const levels=['Rookie','Supporter','Contributor','Ambassador','QuestRotation Legend'];
 const thresholds=[0,100,350,700,1200];
 function progress(){
  const raw=settings().supportDone, all=tasks();
  const done=all.filter(([id])=>Array.isArray(raw)&&raw.includes(id));
  const xp=done.reduce((sum,row)=>sum+row[2],0);
  const level=thresholds.filter(limit=>xp>=limit).length;
  return {all,ids:done.map(row=>row[0]),xp,level};
 }
 function meter(){
  const {xp,level,ids,all}=progress(), box=el('div','qr-meter');
  const bar=el('div','progress-track'), fill=el('div');
  fill.style.width=(100*xp/1200)+'%';bar.append(fill);
  box.append(el('strong','accent','Lv. '+level+' · '+levels[level-1]),bar,
    el('small','muted',ids.length+'/'+all.length+' Quests · '+xp+' / 1200 XP'));
  if(level<5)box.append(el('small','',levels[level]+' · '+thresholds[level]+' XP'));
  return box;
 }
 const dialog=$('qr-community'), open=()=>{draw();if(!dialog.open)dialog.showModal()};
 function toggle(label,checked,change){
  const line=el('label','qr-toggle'),input=el('input');input.type='checkbox';input.checked=checked;
  input.onchange=()=>{change(input.checked);save();render();if(dialog.open)draw()};
  line.append(input,el('span','',label));return line;
 }
 function feedback(box,selected='feedback'){
  const choices=[
   ['bug',t('Fehler melden','Report a bug'),t('Schritte, erwartetes und tatsächliches Ergebnis','Steps, expected and actual result')],
   ['challenge',t('Challenge vorschlagen','Suggest a challenge'),t('Spiel, Modus und Ziel','Game, mode and objective')],
   ['game',t('Spiel vorschlagen','Suggest a game'),t('Spiel und Plattform','Game and platform')],
   ['feedback',t('Verbesserung vorschlagen','Suggest an improvement'),t('Meine Idee für QuestRotation','My idea for QuestRotation')]
  ];
  const select=el('select'), link=el('a','secondary',t('E-Mail entwerfen','Draft email'));
  select.setAttribute('aria-label',t('Feedback-Art','Feedback type'));
  for(const [id,title] of choices){const option=el('option','',title);option.value=id;select.append(option)}
  select.value=selected;link.target='_blank';link.rel='noopener';
  select.onchange=()=>{
   const [,title,hint]=choices.find(row=>row[0]===select.value);
   link.href='mailto:'+address+'?subject='+encodeURIComponent('QuestRotation – '+title)+'&body='+encodeURIComponent(hint+': ');
  };
  select.onchange();const controls=el('div','actions');controls.append(select,link);
  box.append(controls,el('small','muted',address+' · '+t('Versand erst im Mailprogramm.','Send from your email app.')));
 }
 function task(row,session){
  const [id,title,xp,desc,action]=row, done=progress().ids.includes(id);
  const box=el('article','qr-task'), head=el('div','section-head');
  head.append(el('strong','',title),el('strong','accent',(done?'✓ ':'')+xp+' XP'));
  box.append(head,el('div','muted',desc));if(done)return box;
  const actions=el('div','actions');
  if(action==='link')actions.append(button(t('Link kopieren','Copy link'),'secondary',async e=>{
   const b=e.currentTarget;try{await navigator.clipboard.writeText(site);b.textContent=t('Kopiert','Copied')}catch{b.replaceWith(el('span','',site))}
  }));
  if(action==='png'){
   const recent=lastComplete();
   if(recent)actions.append(button(t('Letztes Ergebnis speichern','Save latest result'),'secondary',()=>share(recent)));
   else box.append(el('small','',t('Ein PNG gibt es nach deiner ersten fertigen Rotation.','Finish a rotation to unlock its PNG.')));
  }
  if(['challenge','bug','feedback'].includes(action))feedback(box,action);
  const finish=accepted=>{
   const prefs=settings();
   if(accepted)prefs.supportDone=[...new Set([...progress().ids,id])];
   if(session)prefs.supportClosed=session.id;
   save();render();if(dialog.open)draw();
  };
  actions.append(button(t('✓ Erledigt','✓ Done'),'primary',()=>finish(true)),
    button(t('Nächstes Mal','Next time'),'secondary',()=>session?finish(false):dialog.close()));
  box.append(actions);return box;
 }
 function draw(){
  const close=button(t('Schließen','Close'),'secondary',()=>dialog.close());
  const head=el('div','section-head');head.append(el('h2','','Community Mastery'),close);
  dialog.replaceChildren(head,el('p','muted',t('Hilf uns, QuestRotation zu verbessern. Alles ist freiwillig. Deine Community-XP zählen nur hier.','Help improve QuestRotation. Everything is optional. Community XP count only here.')),meter(),
   toggle(t('Eine Zusatzaufgabe pro Rotation','One bonus quest per rotation'),settings().supportOptIn===true,v=>settings().supportOptIn=v),
   ...tasks().map(row=>task(row)),button(t('Karte ausblenden','Hide card'),'secondary',()=>{hide(true);dialog.close();save();render()}));
 }
 function hide(v){settings().supportHidden=v;if(v)settings().supportOptIn=false}
 function card(grid,filter){
  if(settings().supportHidden===true||!'questrotation community'.includes(filter))return;
  const box=el('article','panel qr-card'),cover=el('div','qr-cover'),logo=el('img');
  logo.src='brand-mark.png';logo.alt='';cover.append(logo,el('strong','','QuestRotation'));
  box.append(cover,el('h3','','Community Mastery'),meter(),button(t('Community Quests ansehen','View community quests'),'primary',open));
  grid.append(box);
 }
 function refresh(){
  const prefs=settings(), p=plan(), slot=$('qr-extra'), options=$('qr-options');
  options.replaceChildren(el('h2','','Community'),
   toggle(t('QuestRotation unter „Meine Spiele“ anzeigen','Show QuestRotation in My games'),prefs.supportHidden!==true,v=>hide(!v)));
  feedback(options);
  slot.replaceChildren();slot.hidden=true;
  if(prefs.supportOptIn===true&&prefs.supportHidden!==true&&p&&!p.paused&&prefs.supportClosed!==p.id){
   const {all,ids}=progress(), remaining=all.filter(row=>!ids.includes(row[0]));
   if(remaining.length){
    const row=remaining[[...p.id].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%remaining.length];
    slot.hidden=false;slot.append(el('div','eyebrow',t('Community Quest · freiwillig','Community quest · optional')),task(row,p));
   }
  }
  const news=$('qr-news');if(news.childElementCount)return;
  if(prefs.newsSeen!=='community-22'){
   news.append(el('strong','accent',t('Was ist neu? · Community Update','What’s new? · Community Update')),
    el('div','',t('Unter „Meine Spiele“ warten acht freiwillige Community Quests mit eigener Mastery. Ergebnisbilder zeigen jetzt Level und QR-Code. Feedback findest du in den Einstellungen.','Find eight optional community quests with their own mastery in My games. Result images now include levels and a QR code. Send feedback from Settings.')),
    button(t('Verstanden','Got it'),'secondary',()=>{news.replaceChildren()}));
   prefs.newsSeen='community-22';save();
  }
 }
 return {card,refresh};
};
