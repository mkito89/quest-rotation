const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const E=require('../web/engine'),C=require('../web/catalog');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.QR_CHROMIUM_PATH?{executablePath:process.env.QR_CHROMIUM_PATH}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1250,height:850}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));const now=new Date(),yesterday=new Date(now);yesterday.setDate(yesterday.getDate()-1);
 const s=E.defaultState();s.settings.online=false;s.settings.sound=false;s.settings.target=4;
 for(const [name,id] of [['CS2','730'],['Teamfight Tactics',''],['EA FC 27',''],['Assetto Corsa EVO','']])E.addGame(s,{name,steamAppId:id,quests:C.ideas(name,'',id)});
 for(let i=0;i<196;i++)E.addGame(s,{name:'Synthetic RPG '+i,genre:'rpg',enabled:false,quests:C.ideas('Synthetic RPG '+i,'rpg')});
 const p=E.generate(s,{date:E.day(yesterday),rng:()=>.1});const oldId=p.id;E.setProgress(p,0,50);
 let saved={savedAt:1,data:s};
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),p=url.pathname;if(url.hostname!=='127.0.0.1'){requests.push(url.href);return route.abort()}
  if(p==='/api/state'){if(route.request().method()==='POST'){saved=route.request().postDataJSON();return route.fulfill({status:204})}return route.fulfill({json:saved})}
  if(p.startsWith('/api/'))return route.fulfill({status:503});
  const f=path.join(__dirname,'../web',p==='/'?'index.html':p);
  if(!fs.existsSync(f))return route.fulfill({status:404});
  return route.fulfill({body:fs.readFileSync(f),contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'text/html'});
 });
 await page.goto('http://127.0.0.1:32123/');
 const first=page.locator('.quest').first();await first.waitFor();assert.match(await page.locator('#hero-title').innerText(),/fortsetzen/);
 assert.equal(await page.locator('#game-grid .game-card').count(),0);
 assert.equal(await page.locator('#stat-grid .panel').count(),0);
 assert.equal(await page.locator('#history-list .history-row').count(),0);
 assert.match(await page.locator('#hero-progress').innerText(),/~\d+ min/);assert.equal(await page.locator('#generate').isDisabled(),true);
 await first.locator('summary').click();assert.equal(await first.locator('select').inputValue(),'50');
 await first.locator('button.check').click();assert.equal(await first.locator('[data-action=undo]').evaluate(e=>e===document.activeElement),true);
 await page.reload();await first.waitFor();assert.match(await first.innerText(),/Erledigt/);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.plans[0].id),oldId);
 const second=page.locator('.quest').nth(1);await second.locator('summary').click();const title=await second.locator('h3').innerText();await second.locator('[data-action=swap-quest]').click();assert.notEqual(await second.locator('h3').innerText(),title);assert.equal(await second.locator('details').evaluate(e=>e.open),true);
 while(await page.locator('.quest button.check').count())await page.locator('.quest button.check').first().click();
 assert.equal(await page.locator('#balance').innerText(),'700');assert.equal(await page.locator('#archive-session').isVisible(),true);assert.equal(await page.locator('#share-session').isVisible(),true);
 await page.locator('#archive-session').click();await page.reload();await page.locator('#hero-title').filter({hasText:'Bereit'}).waitFor();assert.equal(await page.locator('#balance').innerText(),'700');
 await page.locator('nav button[data-view=history]').click();assert.equal(await page.locator('.history-row').count(),1);
 await page.locator('nav button[data-view=profile]').click();assert.equal(await page.locator('.stat-val').first().innerText(),'700');
 await page.locator('nav button[data-view=games]').click();assert.equal(await page.locator('.game-card').count(),200);assert.equal(await page.locator('#game-grid details p').count(),0);
 await page.locator('#game-filter').fill('CS2');assert.equal(await page.locator('.game-card').count(),1);
 const card=page.locator('.game-card').first();await card.locator('summary').click();await page.waitForFunction(()=>document.querySelectorAll('#game-grid details p').length===40);
 await card.getByRole('button',{name:'Spiel bevorzugen: CS2'}).click();assert.equal(await card.locator('details').evaluate(e=>e.open),true);assert.equal(await card.getByRole('button',{name:'Spiel bevorzugen: CS2'}).getAttribute('aria-pressed'),'true');
 await page.locator('#game-filter').clear();await page.locator('nav button[data-view=today]').click();await page.locator('#generate').click();
 await page.setViewportSize({width:540,height:850});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.locator('nav button[data-view=settings]').click();await page.locator('#language').selectOption('en');
 await page.locator('nav button[data-view=today]').click();assert.match(await page.locator('#hero-progress').innerText(),/open challenges/);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS: actual Chromium, 200-game library, lazy details, midnight carry, keyboard focus, active session swap, reload, 700 XP, history, archive, compact screen and offline behavior');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
