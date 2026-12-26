const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1250,height:800}}),errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error('UI error:',e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('Browser:',m.text())});
 page.on('requestfailed',r=>console.log('Failed request:',r.url(),r.failure()));
 const E=require('../web/engine.js'),initial=E.defaultState();
 E.addGame(initial,{name:'Metroid Prime',platforms:['nintendo'],quests:[{title:'Explore a new place'}]});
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
   return route.fulfill({json:{games:[{name:'The Legend of Zelda: Breath of the Wild',igdbId:'101',coverId:'co123',year:2017,platforms:['Nintendo Switch','Wii U']},{name:'The Legend of Zelda: Tears of the Kingdom',igdbId:'102',coverId:'co124',year:2023,platforms:['Nintendo Switch']}]}})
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
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('qr-v2-backup')).data.games.some(g=>g.igdbId==='101'&&g.coverId==='co123'&&g.platforms.includes('nintendo')));
 await page.locator('#add-game').click();
 await page.locator('#importSteam').click();
 await page.locator('#platformImportDialog').waitFor({state:'visible'});
 await page.locator('#platformImportList button').filter({hasText:'Nintendo'}).click();
 await page.locator('#add-dialog').waitFor({state:'visible'});
 assert.equal(await page.locator('#game-platform').inputValue(),'nintendo');
 await page.locator('#game-name').fill('unavailable');
 await page.locator('#search-status').filter({hasText:'Online-Spielsuche nicht verfügbar'}).waitFor();
 assert.equal(await page.locator('#add-submit').innerText(),'Manuell hinzufügen');
 assert.deepEqual(errors,[]);
 console.log('PASS: real Chromium UI with mocked API; cover preview, titles/year/platform, Nintendo save without launch URI, unified import, unavailable search fallback');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
