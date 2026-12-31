const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const E=require('../web/engine'),C=require('../web/catalog');
(async()=>{const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.QR_CHROMIUM_PATH?{executablePath:process.env.QR_CHROMIUM_PATH}:{})});try{
 const page=await browser.newPage({viewport:{width:1250,height:850}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 const s=E.defaultState();s.settings.online=false;s.settings.sound=false;s.settings.target=4;
 for(const [name,id] of [['CS2','730'],['TFT',''],['EA FC 27',''],['Assetto Corsa EVO','']])E.addGame(s,{name,steamAppId:id,quests:C.ideas(name,'',id)});
 E.generate(s,{rng:()=>.1});let saved={savedAt:1,data:s};
 await page.route('**/*',async route=>{const url=new URL(route.request().url()),p=url.pathname;if(url.hostname!=='127.0.0.1')return route.abort();if(p==='/api/state'){if(route.request().method()==='POST'){saved=route.request().postDataJSON();return route.fulfill({status:204})}return route.fulfill({json:saved})}if(p.startsWith('/api/'))return route.fulfill({status:503});const f=path.join(__dirname,'../web',p==='/'?'index.html':p);if(!fs.existsSync(f))return route.fulfill({status:404});return route.fulfill({body:fs.readFileSync(f),contentType:p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.png')?'image/png':'text/html'})});
 await page.goto('http://127.0.0.1:32123/');await page.locator('.quest-outcomes button.check').first().waitFor();

 page.setDefaultTimeout(4500);
 const nav=v=>page.locator('nav button[data-view="'+v+'"]').click();
 const modal=page.locator('#qr-community'), open=()=>page.locator('.qr-card button').click();
 assert.match(await page.innerText('#qr-news'),/Was ist neu/);
 assert.equal(await page.locator('#qr-extra').isVisible(),false);
 await nav('games');await open();
 assert.equal(await modal.locator('article').count(),8);
 await modal.locator('input').check();
 await page.keyboard.press('Escape');await nav('today');
 await page.locator('#qr-extra button.secondary').last().click();
 assert.equal(await page.locator('#qr-extra').isVisible(),false);
 await nav('games');await open();
 for(let i=0;i<8;i++)await modal.locator('button.primary').first().click();
 assert.match(await modal.innerText(),/QuestRotation Legend/);
 assert.equal(await page.innerText('#balance'),'0');
 await modal.locator('button').last().click();
 assert.equal(await page.locator('.qr-card').count(),0);
 await nav('settings');
 await page.locator('#qr-options input').check();
 for(const key of ['bug','game','challenge','feedback']){
  await page.selectOption('#qr-options select',key);
  assert.match(await page.getAttribute('#qr-options a','href'),/^mailto:mkito89@gmail\.com\?subject=QuestRotation.*&body=.+/);
 }
 await page.waitForFunction(()=>window.questDesktop.load().settings.supportDone.length===8);
 await page.reload();await nav('games');await open();
 assert.match(await modal.innerText(),/1200 \/ 1200 XP/);
 assert.equal(await page.innerText('#qr-news'),'');
 await page.keyboard.press('Escape');await nav('today');
 for(let i=0;i<4;i++)await page.locator('.quest-outcomes button.check').first().click();
 assert.equal(await page.innerText('#balance'),'700');
 const downloading=page.waitForEvent('download');await page.click('#share-session');
 const png=fs.readFileSync(await (await downloading).path());
 assert.equal(png.readUInt32BE(16),1080);
 assert.deepEqual(errors,[]);console.log('PASS community opt-in, skip, mastery, visibility, feedback, persistence, regular XP and PNG');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
