const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.QR_CHROMIUM_PATH?{executablePath:process.env.QR_CHROMIUM_PATH}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1250,height:800}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('UI error:',e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('Browser:',m.text())});
 page.on('requestfailed',r=>console.log('Failed request:',r.url(),r.failure()));
 const E=require('../web/engine.js'),initial=E.defaultState();
 E.addGame(initial,{name:'Metroid Prime',genre:'shooter',platforms:['nintendo'],quests:[{title:'Explore a new place'}]});
 let saved={savedAt:1,data:initial},searches=[];
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMILTcGAAIkAQBvR3dNAAAAAElFTkSuQmCC','base64');
 await page.route('http://127.0.0.1:32123/**',async route=>{
  const url=new URL(route.request().url()),p=url.pathname;
  if(p==='/api/state'){
   if(route.request().method()==='POST'){saved=route.request().postDataJSON();return route.fulfill({status:204})}
   return route.fulfill({body:JSON.stringify(saved),contentType:'application/json'});
  }
  if(p==='/api/games/search'){
   const q=route.request().postDataJSON().q;searches.push(q);
   if(q==='unavailable')return route.fulfill({status:503});
   if(q==='Metroid Prime')return route.fulfill({json:{games:[{name:'Metroid Prime',igdbId:'201',coverId:'co201',year:2002,platforms:['Nintendo GameCube']}]}});
   return route.fulfill({json:{games:[{name:'The Legend of Zelda: Breath of the Wild',igdbId:'101',coverId:'co123',year:2017,platforms:['Nintendo Switch','Wii U'],genres:['Adventure']},{name:'The Legend of Zelda: Tears of the Kingdom',igdbId:'102',coverId:'co124',year:2023,platforms:['Nintendo Switch']}]}})
  }
  if(p.startsWith('/api/cover/'))return route.fulfill({body:png,contentType:'image/png'});
  if(p.startsWith('/api/'))return route.fulfill({status:503});
  const filename=path.join(__dirname,'../web',p==='/'?'index.html':p);
  if(!fs.existsSync(filename))return route.fulfill({status:404});
  return route.fulfill({body:fs.readFileSync(filename),contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'text/html'});
 });
 await page.goto('http://127.0.0.1:32123/');
 try{await page.waitForFunction(()=>typeof document.getElementById('add-game')?.onclick==='function'&&typeof document.querySelector('nav button[data-view=games]')?.onclick==='function',{},{timeout:10000})}catch(e){console.error('Startup:',await page.evaluate(()=>({desktop:!!window.questDesktop,engine:!!window.QR,catalog:!!window.QRCatalog,error:document.getElementById('desktopError')?.textContent,scripts:Array.from(document.scripts).map(x=>x.src)})));throw e}
 await page.locator('nav button[data-view="games"]').click();
 assert.equal(await page.locator('#repair-covers').count(),0);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.games.some(g=>g.igdbId==='201'&&g.coverId==='co201'&&g.coverLookupAt>0));
 await page.locator('#add-game').click();
 assert.equal(await page.locator('#importSteam').isVisible(),true);
 await page.locator('#game-name').fill('zelda');
 await page.locator('.search-result').first().waitFor();
 assert.ok(await page.locator('.search-result').count()>=2);
 assert.ok(await page.locator('.search-result').first().innerText().then(x=>x.includes('2017')&&x.includes('Nintendo Switch')));
 await page.locator('.search-result').first().locator('img').waitFor();
 await page.waitForFunction(()=>document.querySelector('.search-result img')?.naturalWidth>0);
 await page.locator('.search-result').first().click();
 await page.locator('#game-platform').selectOption('nintendo');
 await page.locator('#add-submit').click();
 await page.locator('.game-card h3').filter({hasText:'Breath of the Wild'}).waitFor();
 assert.equal(await page.locator('.game-card [data-steam-launch]').count(),0);
 assert.equal(searches.filter(x=>x==='Metroid Prime').length,1);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.games.some(g=>g.igdbId==='101'&&g.coverId==='co123'&&g.genre==='adventure'&&g.platforms.includes('nintendo')));
 await page.locator('#add-game').click();
 await page.locator('#importSteam').click();
 await page.locator('#platformImportDialog').waitFor({state:'visible'});
 await page.locator('#platformImportList button').filter({hasText:'Nintendo'}).click();
 await page.locator('#add-dialog').waitFor({state:'visible'});
 assert.equal(await page.locator('#game-platform').inputValue(),'nintendo');
 await page.locator('#game-name').fill('unavailable');
 await page.locator('#search-status').filter({hasText:'Online-Spielsuche nicht verfügbar'}).waitFor();
 assert.equal(await page.locator('#add-submit').innerText(),'Manuell hinzufügen');
 // Profile styling must react immediately; a session's history must retain the actual generated profile.
 await page.locator('#add-submit').click();
 await page.locator('.game-card h3').filter({hasText:'unavailable'}).waitFor();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.games.some(g=>g.name==='unavailable'&&!g.quests.length));
 await page.getByLabel('Spieltyp für unavailable',{exact:true}).selectOption('racing');
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.games.some(g=>g.name==='unavailable'&&g.genre==='racing'&&g.quests.length>0&&g.quests.every(q=>q.quality==='genre')));
 await page.locator('nav button[data-view="today"]').click();
 const hero=page.locator('#rotation-hero'),colors=new Set();
 for(const profile of ['balanced','chill','competitive','adventure','random']){
  await page.locator('#game-profile').selectOption(profile);
  assert.equal(await hero.getAttribute('data-profile'),profile);
  colors.add(await hero.evaluate(e=>getComputedStyle(e).getPropertyValue('--profile-accent').trim()));
 }
 assert.equal(colors.size,5);
 await page.locator('#game-profile').selectOption('chill');
 assert.ok(await page.locator('#hero-profile-context').innerText().then(x=>x.includes('Balanced')&&x.includes('Chill')));
 await page.locator('#generate').click();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.plans.some(p=>!p.archived&&p.profile==='chill'));
 assert.equal(await page.locator('#hero-profile-context').isVisible(),false);
 await page.locator('#quests .quest-outcomes button').filter({hasText:'Erledigt'}).first().click();
 await page.locator('#game-profile').selectOption('competitive');
 assert.equal(await hero.getAttribute('data-profile'),'competitive');
 assert.ok(await page.locator('#hero-profile-context').innerText().then(x=>x.includes('Chill')&&x.includes('Competitive')));
 await page.locator('nav button[data-view="history"]').click();
 const history=page.locator('.history-row[data-profile="chill"]');
 await history.waitFor({state:'visible'});assert.ok((await history.innerText()).includes('Chill'));
 assert.equal(await page.locator('.history-row[data-profile="competitive"]').count(),0);
 await page.locator('nav button[data-view="today"]').click();
 while(await page.locator('#quests .quest-outcomes button').filter({hasText:'Nächstes Mal'}).count())
  await page.locator('#quests .quest-outcomes button').filter({hasText:'Nächstes Mal'}).first().click();
 await page.locator('#generate').click();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.plans.some(p=>p.archived&&p.profile==='chill')&&JSON.parse(localStorage.getItem('qr-v2-backup')).data.plans.some(p=>!p.archived&&p.profile==='competitive'));
 await page.locator('nav button[data-view="history"]').click();
 await page.locator('.history-row[data-profile="chill"]').waitFor({state:'visible'});
 // Result images use the actual shared app logo rather than a substitute glyph.
 await page.evaluate(()=>{window.qrLogoDrawn=false;const original=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img,...args){if(img instanceof HTMLImageElement&&img.classList.contains('logo'))window.qrLogoDrawn=true;return original.call(this,img,...args)}});
 const downloadPromise=page.waitForEvent('download');
 await page.locator('.history-row[data-profile="chill"] button').filter({hasText:'Ergebnisbild speichern'}).click();
 const imageDownload=await downloadPromise;
 assert.ok(/^QuestRotation-result-.*\.png$/.test(imageDownload.suggestedFilename()));
 assert.equal(await page.evaluate(()=>window.qrLogoDrawn),true);
 assert.equal(fs.readFileSync(await imageDownload.path()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 console.log('PASS: result PNG uses the common QuestRotation icon');
 console.log('PASS: five profile color themes, immediate selection preview, immutable history profile and next-session behavior');
 // The regular WebView scrollbar is still functional, but uses the small rounded thumb without buttons.
 await page.locator('nav button[data-view="today"]').click();
 await page.setViewportSize({width:1250,height:500});
 await page.mouse.move(900,400);
 const scrollbar=await page.evaluate(()=>({width:getComputedStyle(document.documentElement,'::-webkit-scrollbar').width,button:getComputedStyle(document.documentElement,'::-webkit-scrollbar-button').display,thumb:getComputedStyle(document.documentElement,'::-webkit-scrollbar-thumb').backgroundColor,overflow:document.scrollingElement.scrollHeight>innerHeight}));
 assert.equal(scrollbar.width,'10px');assert.equal(scrollbar.button,'none');assert.ok(['rgb(70, 84, 79)','rgb(114, 132, 122)'].includes(scrollbar.thumb));assert.equal(scrollbar.overflow,true);
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.mouse.move(900,400);await page.mouse.wheel(0,350);
 await page.waitForFunction(()=>window.scrollY>0);
 await page.locator('#rotation-hero').evaluate(e=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur()});
 await page.keyboard.press('Control+Home');
 await page.waitForFunction(()=>window.scrollY===0);
 console.log('PASS: slim arrowless scrollbar, wheel and keyboard scrolling');
 assert.deepEqual(errors,[]);
 console.log('PASS: real Chromium UI with mocked API; cover preview, titles/year/platform, Nintendo save without launch URI, unified import, unavailable search fallback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

