const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const E=require('../web/engine'),C=require('../web/catalog');
const store=process.env.QR_TEST_STORE==='1',requests=[];
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.QR_CHROMIUM_PATH?{executablePath:process.env.QR_CHROMIUM_PATH}:{})});try{
 const page=await browser.newPage({viewport:{width:1250,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const s=E.defaultState();s.settings.online=false;s.settings.sound=false;s.settings.target=4;
 for(const [name,id] of [['CS2','730'],['TFT',''],['EA FC 27',''],['Assetto Corsa EVO','']])E.addGame(s,{name,steamAppId:id,quests:C.ideas(name,'',id)});
 E.generate(s,{rng:()=>.1});let saved={savedAt:1,data:s};
 await page.route('**/*',async route=>{const url=new URL(route.request().url()),p=url.pathname;if(url.hostname!=='127.0.0.1')return route.abort();if(p==='/api/state'){if(route.request().method()==='POST'){saved=route.request().postDataJSON();return route.fulfill({status:204})}return route.fulfill({json:saved})}if(p.startsWith('/api/')){requests.push(p);return route.fulfill({status:p==='/api/store/open'?204:503})}const f=path.join(__dirname,'../web',p==='/'?'index.html':p);if(!fs.existsSync(f))return route.fulfill({status:404});return route.fulfill({body:p==='/'?fs.readFileSync(f,'utf8').replace('__QR_UPDATE_CHANNEL__',store?'store':'portable'):fs.readFileSync(f),contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'text/html'})});
 await page.goto('http://127.0.0.1:32123/');await page.locator('.quest-outcomes button.check').first().waitFor();
 for(let i=0;i<4;i++)await page.locator('.quest-outcomes button.check').first().click();
 await page.waitForFunction(()=>document.querySelector('#balance').textContent==='700');assert.match(await page.locator('#toast').innerText(),/Erfolg freigeschaltet/);
 await page.locator('nav button[data-view="profile"]').click();const cards=page.locator('.mastery-card');assert.equal(await cards.count(),4);for(const card of await cards.all()){assert.match(await card.innerText(),/175 XP/);assert.match(await card.innerText(),/1 Challenges erledigt/)}
 await cards.filter({hasText:'CS2'}).locator('summary').click();assert.equal(await cards.filter({hasText:'CS2'}).locator('.mastery-achievement.unlocked').count(),1);assert.match(await cards.filter({hasText:'CS2'}).innerText(),/Deathmatch-Spezialist/);
 await page.locator('#mastery-filter').fill('TFT');assert.equal(await cards.count(),1);await page.locator('#mastery-filter').clear();assert.equal(await cards.count(),4);
 await page.locator('nav button[data-view="games"]').click();assert.equal(await page.locator('.mastery-mini').count(),4);await page.locator('.game-card').filter({hasText:'CS2'}).locator('.mastery-link').click();assert.equal(await cards.filter({hasText:'CS2'}).locator('details[open]').count(),1);
 await page.locator('nav button[data-view="settings"]').click();if(store){
  assert.equal(await page.locator('#check-update').innerText(),'Update im Store prüfen');assert(!requests.includes('/api/update'));assert(!requests.includes('/api/store/open'));
  await page.locator('#check-update').click();await page.waitForFunction(()=>document.querySelector('#update-status').textContent.includes('Microsoft Store geöffnet'));
  assert.equal(requests.filter(x=>x==='/api/store/open').length,1);assert(!requests.includes('/api/update'));
 }else{assert.equal(await page.locator('#check-update').innerText(),'Nach Updates suchen');assert(!requests.includes('/api/store/open'))}
 await page.locator('#language').selectOption('en');assert.equal(await page.locator('#check-update').innerText(),store?'Check for updates in Store':'Check for updates');await page.locator('nav button[data-view="profile"]').click();assert.match(await page.locator('.mastery-panel').innerText(),/Your games · Achievements/);assert.match(await cards.filter({hasText:'CS2'}).innerText(),/challenges completed/);
 await page.setViewportSize({width:540,height:850});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await page.locator('nav button[data-view="today"]').click();await page.locator('.quest-outcomes button').first().click();assert.equal(await page.locator('#balance').innerText(),'0');await page.locator('.quest-outcomes button.check').first().click();assert.equal(await page.locator('#balance').innerText(),'700');
 await page.reload();await page.waitForFunction(()=>document.querySelector('#balance').textContent==='700');await page.locator('nav button[data-view="profile"]').click();assert.equal(await cards.count(),4);
 page.on('dialog',d=>d.accept());await page.locator('nav button[data-view="today"]').click();await page.locator('#delete-session').click();await page.locator('nav button[data-view="profile"]').click();for(const card of await cards.all()){assert.match(await card.innerText(),/0 XP/);assert.match(await card.innerText(),/0 challenges completed/)}
 assert.deepEqual(errors,[]);if(store){assert(!requests.includes('/api/update'));assert(!requests.includes('/api/update/apply'))}console.log((store?'PASS Store: ':'PASS Portable: ')+ ' actual Chromium UI, existing XP, game cards, unlocked/locked achievements, filters, navigation, EN labels, narrow viewport, reload, undo and delete');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
