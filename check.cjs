const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
(async()=>{
 fs.mkdirSync(path.join(__dirname,'design'),{recursive:true});
 const browser = await chromium.launch({headless:true});
 const errors=[];
 const base=process.env.CHECK_URL || 'http://localhost:8765/';
 for (const width of [320,390,430,768,1440]) {
  const page=await browser.newPage({viewport:{width,height:900},hasTouch:width<500});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  await page.goto(base);
  await page.locator('.photo-button').first().waitFor();
  assert.equal(await page.locator('.photo-button').count(),8);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow at '+width);
  await page.getByRole('button',{name:'Детство',exact:true}).click();
  await page.locator('.photo-button').first().click();
  assert(await page.locator('dialog').evaluate(e=>e.open));
  assert.equal(await page.locator('#photo-counter').textContent(),'1 / 20');
  await page.getByRole('button',{name:'Следующее фото',exact:true}).click();
  assert.equal(await page.locator('#photo-counter').textContent(),'2 / 20');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#photo-counter').textContent(),'1 / 20');
  if(width===390){
   await page.locator('#full-photo').dispatchEvent('touchstart',{changedTouches:[{identifier:0,clientX:240}]});
   await page.locator('#full-photo').dispatchEvent('touchend',{changedTouches:[{identifier:0,clientX:80}]});
   assert.equal(await page.locator('#photo-counter').textContent(),'2 / 20');
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('dialog').evaluate(e=>e.open),false);
  await page.waitForFunction(()=>!document.body.classList.contains('modal-open'));
  assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('modal-open')),false);
  await page.getByRole('button',{name:'Все',exact:true}).click();
  await page.locator('#more').click();
  assert.equal(await page.locator('.photo-button').count(),20);
  await page.locator('#wish').click();
  assert.match(await page.locator('#wish-message').textContent(),/С 25-летием, Янусик/);
  assert.match(await page.locator('.letter-copy').textContent(),/У меня есть ты/);
  assert.match(await page.locator('.letter-copy').textContent(),/Твой Тимош/);
  assert.equal(await page.locator('.tracks button').count(),8);
  await page.route('https://www.youtube.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<p>YouTube embed test stub</p>'}));
  for(const button of await page.locator('.tracks button').all()){
   const video=await button.getAttribute('data-video');
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#song-frame').getAttribute('src'),'https://www.youtube.com/embed/'+video+'?playsinline=1&rel=0');
   assert(await page.locator('#music-player').isVisible());
  }
  await page.locator('.tracks button').filter({hasText:'Чёрный пистолет'}).click();
  assert.match(await page.locator('#selected-song').textContent(),/Чёрный пистолет/);
  assert.equal(await page.locator('.tracks button[aria-pressed=true]').count(),1);
  await page.locator('.ringtone-play').click();
  assert.match(await page.locator('#selected-song').textContent(),/Тигр/);
  await page.route('https://music.yandex.ru/iframe/**',route=>route.fulfill({contentType:'text/html',body:'<p>Yandex embed test stub</p>'}));
  await page.locator('#yandex-preview').click();
  assert.equal(await page.locator('#song-frame').getAttribute('src'),'https://music.yandex.ru/iframe/#track/28056553/3350279');
  assert.match(await page.locator('.ringtone').textContent(),/Когда звонит Тимош/);
  assert.match(await page.locator('.ringtone a').getAttribute('href'),/album\/3350279\/track\/28056553/);
  await page.locator('.wish-note summary').click();
  assert.equal(await page.locator('.wish-note').getAttribute('open'),'');
  assert.match(await page.locator('.wish-note p').textContent(),/И я тебя люблю/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base);
  if(width===390 || width===1440){
   for(const img of await page.locator('.hero img,.gallery img,.letter img').all()){
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(e=>e.decode());
   }
   await page.evaluate(()=>scrollTo(0,0));
   await page.screenshot({path:path.join(__dirname,'design',`render-${width}.png`),fullPage:true});
   if(width===390)await page.screenshot({path:path.join(__dirname,'design','mobile-preview.png')});
  }
  await page.close();
  console.log('PASS '+width+'px: layout, filter, modal, arrows, Escape, pagination, wish');
 }
 assert.deepEqual(errors,[]);
 const source=fs.readFileSync(path.join(__dirname,'assets/photos.js'),'utf8');
 const photos=JSON.parse(source.replace(/^const PHOTOS = /,'').replace(/;\s*$/,''));
 assert.equal(photos.length,48);
 const removedPhotos=["10.webp", "12.webp", "18.webp", "22.webp", "27.webp", "28.webp", "31.webp", "32.webp", "37.webp", "38.webp", "39.webp", "42.webp", "45.webp", "49.webp", "50.webp", "friend.webp"];
 for(const name of removedPhotos){
  assert(!photos.some(photo=>photo.src.endsWith('/'+name)),name+' still in album');
  assert(!fs.existsSync(path.join(__dirname,'assets/photos',name)),name+' still published');
 }
 for(const photo of photos){assert(fs.existsSync(path.join(__dirname,photo.src)),photo.src);}
 await browser.close();
 console.log('PASS all 48 album files, no JS/network errors');
})().catch(e=>{console.error(e);process.exit(1);});
