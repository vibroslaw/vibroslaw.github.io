// Run against the exact candidate. Only local GETs outside the isolated, intercepted trial.
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
import { gzipSync } from 'node:zlib';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import assert from 'node:assert/strict';

const [, , folder, executablePath] = process.argv;
const root = resolve(folder);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
  '.json':'application/json','.woff2':'font/woff2','.webp':'image/webp'};
const server = createServer(async (req,res) => {
  try {
    const uri = new URL(req.url, 'http://localhost').pathname;
    const file = resolve(root, '.' + uri + (uri.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + sep) || req.method !== 'GET') throw Error();
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type':types[extname(file)] || 'application/octet-stream'});
    res.end(body);
  } catch {
    res.writeHead(404, {'Content-Type':types['.html']});
    res.end(await readFile(root + '/404.html'));
  }
});
await new Promise(done => server.listen(0,'127.0.0.1',done));
const base = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({executablePath, args:['--disable-dev-shm-usage']});
console.log('Browser', browser.version());
const pages = ['/contact/pl/', '/contact/'];
const errors = [];
async function open(url, width, options={}) {
  console.log("Viewport",url,width,Object.keys(options).join(","));
  const c = await browser.newContext({ viewport: {width, height:860}, ...options });
  const page = await c.newPage();
  page.setDefaultTimeout(4500);
  const requests = [];
  await c.route('**/*', r => {
    const address = r.request().url();
    if (address.startsWith(base + '/') && r.request().method() === 'GET') {
      requests.push(new URL(address).pathname);
      return r.continue();
    }
    errors.push(address);
    return r.abort();
  });
  page.on('pageerror', e => errors.push(e.message));
  const status = (await page.goto(base + url)).status();
  if (options.javaScriptEnabled !== false) await page.evaluate(() => document.fonts.ready);
  return {c,page,requests,status};
}
async function fit(p, label) {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert(overflow <= 0, label + ' overflows by ' + overflow);
}
async function audit(page) {
  console.log("Axe audit",new URL(page.url()).pathname);
  // Let the browser paint the final fonts and layout after navigation or resizing.
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(ready=>requestAnimationFrame(()=>requestAnimationFrame(ready)));
  });
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  for(const v of result.violations)console.error(v.id,v.nodes[0]?.failureSummary);
  assert.deepEqual(result.violations.map(v => [v.id,v.nodes.map(n=>n.target)]), []);
}
try {
  // Verify the actual motion lifecycle and bounded transfers when a listener browses rapidly.
  for (const [route,width] of [['/swiaty/',1440],['/worlds/',390]]){
    const {page:p,c,requests}=await open(route,width,{hasTouch:width<500});
    await p.click('[data-pick=cinematic]');
    await p.waitForSelector('.motes[data-quality]');
    await p.waitForSelector('.panel-plate');
    const menu=width<500?'.mast .compact':'.mast .worlds';
    await p.click(menu+' summary');
    await p.waitForSelector('html[data-hold]',{state:'attached'});
    assert.equal(await p.locator(menu+' .directory:nth-child(3) a').count(),8);
    assert.equal(await p.locator(menu+' .directory a[href="'+(width<500?'/classroom/':'/pracownia/')+'"]').count(),1);
    await p.waitForTimeout(320);
    await fit(p,route+' menu');
    await audit(p);
    assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>
      a.effect?.getTiming().iterations===Infinity&&a.playState==='running').length),0);
    await p.keyboard.press('Escape');
    await p.waitForSelector('html[data-hold]',{state:'detached'});
    await p.click('#find');
    await p.waitForSelector('html[data-hold]',{state:'attached'});
    await p.keyboard.press('Escape');
    await p.waitForSelector('html[data-hold]',{state:'detached'});
    const start=requests.length;
    await p.evaluate(()=>[...document.querySelectorAll('[data-cut]')].slice(1).forEach(el=>el.click()));
    await p.waitForSelector('.panel-plate[data-plate="assylum"]');
    const backgrounds=requests.slice(start).filter(f=>/^\/vh\/film-/.test(f));
    assert(backgrounds.every(f=>f==='/vh/film-assylum.webp'));
    assert(backgrounds.length<=1);
    assert(await p.locator('.motes').evaluate(n=>n.width*n.height<=(innerWidth<500?430000:920000)));
    await p.click('[data-pick=lite]');
    await p.waitForFunction(()=>document.querySelector('.still-frame').naturalWidth>0&&
      document.querySelector('.still-frame').src.endsWith('frame-assylum.webp'));
    assert.equal(await p.locator('canvas.motes,.panel-plate').count(),0);
    await c.close();
  }
  {
    const {page:p,c}=await open('/swiaty/',1440);
    await p.route('**/vh/film-unbroken.webp',r=>r.abort());
    await p.click('[data-pick=cinematic]');
    await p.waitForSelector('.panel-plate');
    await p.click('[data-cut="unbroken"]');
    await p.waitForFunction(()=>!document.querySelector('.panel-plate')&&document.querySelector('.still-frame').src.endsWith('frame-unbroken.webp')&&document.querySelector('.still-frame').naturalWidth>0);
    await p.click('[data-cut="sztab"]');
    await p.waitForSelector('.panel-plate[data-plate="sztab"]');
    await c.close();
  }
  {
    const {page:p,c}=await open('/utwory/polsko-trwaj/',1440);
    await p.route('https://open.spotify.com/embed/**',r=>r.fulfill({contentType:'text/html',body:'<title>Playback fixture</title>'}));
    await p.click('[data-pick=cinematic]');
    await p.waitForSelector('canvas[data-quality]');
    await p.mouse.move(1310,260);
    await p.waitForFunction(()=>parseFloat(document.querySelector('.scene').style.getPropertyValue('--camera-x'))<-1);
    await p.click('[data-service=spotify]');
    await p.waitForSelector('html[data-hold]',{state:'attached'});
    await p.click('[data-pin]');
    assert.equal(await p.locator('html[data-pinned-player][data-hold]').count(),1);
    await p.click('[data-stop-stream]');
    await p.waitForSelector('html[data-hold]',{state:'detached'});
    assert.equal(await p.locator('html[data-motion=full] canvas.motes').count(),1);
    await c.close();
  }
  console.log('13.7 directory, overlay pause, rapid selection, fallback, camera and playback checks passed');
  for (const url of pages) {
    const { c,page:p,requests,status } = await open(url, 1440, {permissions:['clipboard-read','clipboard-write']});
    assert.equal(status,200);
    assert.equal(await p.locator('html').getAttribute('data-mode'),'lite');
    assert(!requests.some(r=>/music\.json|cinematic\.css|contact-hero/.test(r)));
    await fit(p, url);
    await audit(p);
    await p.keyboard.press('Tab');
    assert.equal(await p.locator(':focus').getAttribute('href'),'#main');
    await p.keyboard.press('Enter');
    assert.equal(await p.locator(':focus').getAttribute('id'),'main');
    await p.locator('#copy').click();
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'peter.lichwala@gmail.com');
    await p.locator('.worlds summary').click();
    await p.keyboard.press('Tab');
    assert(await p.locator('.worlds a:focus').count());
    await p.keyboard.press('Escape');
    assert(await p.locator('.worlds summary:focus').count());
    await p.locator('#find').click();
    await p.waitForSelector('dialog[open] #query:focus');
    await p.locator('#query').fill('POLSKO trwaj');
    await p.waitForSelector('#songs a svg');
    assert.equal(await p.locator('#songs a').first().getAttribute('href'),url==='/contact/pl/'?'/utwory/polsko-trwaj/':'/tracks/polsko-trwaj/');
    await audit(p);
    await p.locator('#query').fill('polaci a cesi');
    assert.equal(await p.locator('#songs a').count(),1);
    await p.keyboard.press('ArrowDown');
    assert(await p.locator('#songs a:focus').count());
    await p.locator('#query').fill('000xyzxyz000');
    assert.equal(await p.locator('#songs a').count(),0);
    await p.keyboard.press('Escape');
    await p.waitForSelector('#find:focus');
    await p.evaluate(() => scrollTo(0,0));
    for (let trial=1; trial<=10; trial++) {
      if (trial===1 || trial===10) console.log("Mode switch",trial);
      await p.locator('[data-pick="cinematic"]').click();
      await p.waitForSelector('.fine');
      assert.equal(await p.locator('.fine').count(),1);
      assert.equal(await p.locator('.motes').count(),1);
      await p.locator('[data-pick="lite"]').click();
      assert.equal(await p.locator('.fine,.motes,link[href*="cinematic"]').count(),0);
    }
    await p.locator('[data-pick="cinematic"]').click();
    console.log("Language and reduced motion");
    await p.locator('.langs a:not([aria-current])').click();
    await p.waitForURL(base + pages[1-pages.indexOf(url)]);
    await p.waitForSelector('.fine');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForSelector('[data-motion="still"]');
    assert.equal(await p.locator('.motes').count(),0);
    assert.equal(await p.evaluate(() => document.getAnimations().length),0);
    await c.close();
    const phone = await open(url,390, {hasTouch:true, isMobile:true});
    await phone.page.tap('.compact summary');
    await phone.page.waitForSelector('.compact a');
    await audit(phone.page);
    await phone.page.keyboard.press('Escape');
    assert(await phone.page.locator('.compact summary:focus').count());
    await phone.page.tap('[data-pick="cinematic"]');
    await phone.page.waitForSelector('.fine');
    assert(!phone.requests.some(r => r.endsWith('contact-hero.webp')));
    await phone.page.tap('#find');
    await phone.page.fill('#query','62933');
    await phone.page.waitForSelector('#songs a');
    await fit(phone.page,'mobile search');
    await phone.c.close();
    for (const width of [320,390,768,1024,1366]) {
      const {c,page} = await open(url,width,{javaScriptEnabled:false});
      await fit(page,url + width);
      assert.equal(await page.locator('a[href^="mailto:"][href*="subject"]').count(),5);
      assert(await page.locator('#address').isVisible());
      assert(!(await page.locator('#find').isVisible()));
      if (width <= 1024) await page.locator('.compact summary').click();
      else await page.locator('.worlds summary').click();
      assert(await page.locator('a[href$="#worlds"]:visible').count());
      await page.evaluate(() => {document.documentElement.style.fontSize='200%';});
      await fit(page,'200% ' + width);
      await c.close();
    }
    const fallback = await open(url,320);
    await fallback.page.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get:()=>{throw new Error('storage unavailable')}});
      Object.defineProperty(navigator,'clipboard',{value:undefined});
    });
    await fallback.page.route('**/music.json', r => r.abort());
    await fallback.page.reload();
    await fallback.page.locator('#copy').click();
    assert.equal(await fallback.page.evaluate(()=>String(getSelection())), 'peter.lichwala@gmail.com');
    await fallback.page.locator('[data-pick="cinematic"]').click();
    await fallback.page.waitForSelector('.fine');
    await fallback.page.locator('#find').click();
    await fallback.page.waitForSelector('#alternative');
    await fallback.c.close();
    console.log(url,'OK: menus, email, keyboard, motion, touch, no JS, blocked storage, search, axe');
  }
  for(const pl of [true,false]) {
    const directory=pl?'/szukaj/':'/search/';
    const prefix=pl?'/utwory/':'/tracks/';
    const target=prefix+'polsko-trwaj/';
    const {page:p,c,requests}=await open(directory,pl?1440:390,{hasTouch:true,permissions:['clipboard-read','clipboard-write']});
    assert.equal(await p.locator('#az .row-track').count(),112);
    await fit(p,directory);
    await audit(p);
    await p.locator('[data-search]').tap();
    await p.fill('#query','polsko trwaj');
    await p.waitForSelector('#songs a');
    assert.equal(await p.locator('#songs a').first().getAttribute('href'),target);
    if(pl){await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');}
    else await p.locator('#songs a').first().tap();
    await p.waitForURL(base+target);
    await p.waitForSelector('[data-share]');
    assert.equal(await p.locator('[data-service=spotify]').getAttribute('href'),'https://open.spotify.com/track/5iMRuuSeevELqkcaErfB5X');
    assert.equal(await p.locator('#film,#lyrics,video,iframe').count(),0);
    assert.equal(await p.locator('.movement').count(),4);
    assert.equal(await p.locator('#tracks .row-track').count(),17);
    assert.equal(await p.locator('.langs a:not([aria-current])').getAttribute('href'),(pl?'/tracks/':'/utwory/')+'polsko-trwaj/');
    await p.click('[data-share]');
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'https://piotrlichwala.com'+target);
    await p.click('[data-pick=cinematic]');
    await p.waitForSelector('.motes');
    assert(!requests.some(r=>r.includes('contact-hero')||r.includes('letter')||r.includes('lyrics.json')));
    await p.click('[data-pick=lite]');
    assert.equal(await p.locator('.motes').count(),0);
    await p.locator('#quiz summary').click();
    for(const [i,v] of [0,2,0].entries())await p.check('input[name=q'+i+'][value="'+v+'"]');
    await p.click('#quiz [type=submit]');
    assert.match(await p.innerText('#score'),/^2 \/ 3/);
    assert.equal(await p.locator('#reward:visible').count(),0);
    await p.check('input[name=q0][value="1"]');
    await p.click('#quiz [type=submit]');
    await p.waitForSelector('#reward');
    assert.match(await p.innerText('#score'),/^3 \/ 3/);
    assert.equal(await p.locator('[data-card]').count(),1);
    await p.evaluate(()=>{window.print=()=>{};});
    await p.click('[data-print]');
    await p.emulateMedia({media:'print'});
    assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(255, 255, 255)');
    assert(await p.locator('[data-card]').isVisible());
    assert(!await p.locator('form').isVisible());
    await p.emulateMedia({media:'screen'});
    await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await fit(p,target);
    await audit(p);
    await p.goBack();
    await p.waitForSelector('#search[open] #songs a');
    assert.equal(await p.inputValue('#query'),'polsko trwaj');
    await p.fill('#query','Pilecki');
    assert.equal(await p.locator('#songs a').count(),4);
    await p.locator('#songs a').first().click();
    await p.waitForURL(base+(pl?'/osoby/':'/people/')+'witold-pilecki/');
    assert.equal(await p.locator('.row-track').count(),3);
    await audit(p);
    await p.goto(base+prefix+'elzbieta-zawacka-zo-cisza-ktora-walczy-sztab-series-version/');
    for(const width of [320,360,390,412,768,820,1024,1280,1440]){
      await p.setViewportSize({width,height:810});
      await fit(p,'long single '+width);
    }
    await c.close();
    const off=await open(directory,320,{javaScriptEnabled:false});
    assert.equal(await off.page.locator('#az .row-track').count(),112);
    await off.page.locator('#az a[href="'+target+'"]').click();
    await off.page.waitForURL(base+target);
    assert(await off.page.locator('[data-service=spotify]').isVisible());
    await off.c.close();
    console.log(directory,'keyboard, touch, back, tracks, quiz, sources, responsive layout and a11y OK');
  }
  for (const pl of [true,false]) {
    const home=pl?'/pl/':'/',music='/music'+home,offer='/for-institutions'+home;
    const track=(pl?'/utwory/':'/tracks/')+'polsko-trwaj/';
    const az=pl?'/szukaj/':'/search/';
    const {page:p,c,requests}=await open(home,pl?1440:390,{hasTouch:true,permissions:['clipboard-read','clipboard-write']});
    assert(!requests.some(r=>/music\.json|cinematic\.css|contact-hero/.test(r)));
    assert.equal(await p.locator('.gallery [data-entry]').count(),8);
    assert.equal(await p.locator('.screen-link').getAttribute('href'),pl?'https://youtu.be/xmJfA3YDbCg':'/rap-ort/prawda-sumienia/');
    assert.equal(await p.locator('iframe,video,audio').count(),0);
    for(const width of [320,390,768,1024,1440]){
      await p.setViewportSize({width,height:844});
      await fit(p,home);
      assert(await p.locator('#start-query').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
      if(width===390||width===1440)await audit(p);
    }
    if(!pl)await p.setViewportSize({width:390,height:844});
    await p.tap('[data-pick="cinematic"]');
    await p.waitForSelector('.motes');
    assert(!requests.some(r=>/letter|contact-hero/.test(r)));
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForSelector('[data-motion=still]');
    assert.equal(await p.locator('.motes').count(),0);
    await p.tap('[data-pick="lite"]');
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.fill('#start-query','Quod Manet');
    await p.waitForSelector('#suggestions div a');
    assert.equal(await p.locator('#suggestions div a').first().getAttribute('href'),'/quod-manet'+home);
    await p.fill('#start-query','sztab');
    await p.click('[data-expand]');
    await p.waitForSelector('#search[open] #songs a');
    assert.equal(await p.inputValue('#query'),'sztab');
    await p.keyboard.press('Escape');
    await p.fill('#start-query','polsko trwaj');
    await p.waitForSelector('#suggestions div a[href="'+track+'"]');
    if(pl)await p.keyboard.press('Enter');
    else await p.locator('#suggestions div a').first().tap();
    await p.waitForURL(base+track);
    await p.goto(base+music);
    await audit(p);
    for (const id of ['sztab','sztab-ii','rap-ort-prawda-sumienia','niepodlegla','quod-manet','unbroken']){
      await p.tap('[data-choose="'+id+'"]');
      assert.equal(await p.locator('[data-feature]:visible').getAttribute('data-feature'),id);
      assert.equal(await p.locator('[data-photo]:visible').getAttribute('data-photo'),id);
      await fit(p,music+id);
    }
    await p.click('.langs a:not([aria-current])');
    await p.waitForSelector('[data-feature=unbroken]:visible');
    await p.click('[data-feature=unbroken] .action');
    await p.waitForSelector('#listen-guide');
    assert.equal(await p.locator('.trail a').count(),4);
    await audit(p);
    await p.goto(base+'/niepodlegla'+home);
    assert.equal(await p.locator('.act-links a').count(),4);
    assert.equal(await p.locator('#tracks .row-track').count(),17);
    await p.goto(base+'/quod-manet'+home);
    assert.equal(await p.locator('.spotlight .action').getAttribute('href'),'https://distrokid.com/hyperfollow/vibrosaw/quod-manet');
    assert.equal(await p.locator('main .row-track,main audio,main video').count(),0);
    await audit(p);
    await p.goto(base+offer);
    await audit(p);
    assert.equal(await p.locator('#school a').first().getAttribute('href'),track+'#lesson');
    for(const key of ['talk','programme','film','school']){
      await p.tap('[data-format='+key+']');
      assert.equal(await p.inputValue('#topic'),key);
    }
    await p.locator('#draft input').first().fill('Łódź & York #1');
    await p.locator('#draft input').nth(1).fill('2027');
    const draft=new URL(await p.locator('#draft-mail').getAttribute('href'));
    assert.equal(draft.protocol,'mailto:');
    assert.equal(draft.pathname,'peter.lichwala@gmail.com');
    assert.match(draft.searchParams.get('subject'),/Niepodległa/);
    assert.match(draft.searchParams.get('body'),/Łódź & York #1/);
    assert(!p.url().includes('York'));
    await p.click('#copy-text');
    assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/Łódź & York #1/);
    await p.click('#copy');
    assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'peter.lichwala@gmail.com');
    await p.emulateMedia({media:'print'});
    assert(!await p.locator('#draft').isVisible());
    assert(await p.locator('#address').isVisible());
    await p.emulateMedia({media:'screen'});
    await c.close();
    const lite=await open(home,320,{javaScriptEnabled:false});
    for(const href of [home,music,offer,'/quod-manet'+home]){
      await lite.page.goto(base+href);
      await fit(lite.page,href);
      assert(await lite.page.locator('a[href="'+az+'"]:visible').count());
      if(href===offer)assert(await lite.page.locator('#address').isVisible());
      if(href===music)assert.equal(await lite.page.locator('.editions a:visible').count(),6);
      await lite.page.evaluate(()=>{document.documentElement.style.fontSize='200%'});
      await fit(lite.page,href+' 200%');
    }
    await lite.c.close();
    console.log(home,'direct search, gallery, album retention, motion, draft, print, no JS and a11y OK');
  }
  for(const slug of ['uczestnictwo','participation','raport-swiadka/generator','witness-report/generator']) {
    const url = '/rap-ort/'+slug+'/';
    const {page:p,c,requests} = await open(url+'?event=unknown', 390);
    assert.equal(await p.inputValue('#edition-picker'),'');
    assert(!await p.isVisible('#writing'));
    assert(!await p.locator('#usage').count());
    await p.goto(base+url+'?event=syd2026&event=oswiecim20260525');
    assert.equal(await p.inputValue('#edition-picker'),'');
    for(const id of ['oswiecim20260525','syd2026']){
      await p.goto(base+url+'?event='+id+'&test=discard#generator');
      await p.waitForSelector('#proof:visible');
      await p.evaluate(()=>document.fonts.ready);
      assert.equal(await p.inputValue('#edition-picker'),id);
      assert((await p.innerText('#event-note')).includes(id==='syd2026'?'Ashfield':'Oświęcim'));
      assert((await p.locator('.langs a:not([aria-current])').getAttribute('href')).endsWith('?event='+id+'#generator'));
      assert((await p.locator('[data-peer]').getAttribute('href')).endsWith('?event='+id));
      for(const width of [320,390,768,1366]){
        await p.setViewportSize({width,height:840});
        await fit(p,url);
      }
      if(id==='syd2026'){
        await audit(p);
        await p.setViewportSize({width:320,height:760});
        await p.evaluate(()=>{document.documentElement.style.fontSize='200%'});
        await fit(p,url+' at 200%');
        await p.evaluate(()=>{document.documentElement.style.fontSize=''});
      }
      const name = p.locator('[name=participantName]');
      await name.fill('Synthetic Example');
      if(slug.includes('generator')){
        await p.fill('[name=reflection]', 'Synthetic Example');
        await p.click('#jpg');
        assert((await p.innerText('#doc-status')).length);
        await p.fill('[name=reflection]', 'Example reflection.');
      }
      await p.focus('#reset-doc');
      await p.keyboard.press('Enter');
      assert.equal(await name.inputValue(),'');
      assert.equal(await p.evaluate(()=>sessionStorage.length+localStorage.length),0);
    }
    assert(!requests.some(v=>v.includes('pdf-lib')));
    await c.close();
  }
  // Local fixture, separate from the GET-only default test contexts. No real collector.
  {
    const c = await browser.newContext({viewport:{width:1366,height:860}});
    await c.addInitScript(()=>{window.vhLocalTrial=true});
    const p = await c.newPage();
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>errors.push(e.message));
    const seen = [];
    await c.route('**/*', async r=>{
      const req=r.request();
      if(req.url()===base+'/__vh_check__' && req.method()==='POST'){
        assert(!req.headers()['referer']&&!req.headers()['cookie']);
        assert(!req.postData().includes('PRIVATE'));
        seen.push(JSON.parse(req.postData()));
        return r.fulfill({status:202,body:'accepted'});
      }
      if(req.url().startsWith(base+'/')&&req.method()==='GET')return r.continue();
      errors.push(req.url());return r.abort();
    });
    for(const url of ['/utwory/polsko-trwaj/','/rap-ort/uczestnictwo/?event=syd2026','/contact/']){
      await p.goto(base+url);
      assert.equal(await p.locator('#usage').count(),0);
    }
    await p.goto(base+'/pl/?PRIVATE=1#PRIVATE');
    await p.click('#usage summary');await p.click('#usage-off');
    assert.equal(seen.length,0);
    await p.click('#usage-on');
    await p.click('#find');await p.fill('#query','PRIVATE-never-an-existing-title');
    await p.waitForSelector('#songs[data-total="0"]',{state:'attached'});
    await p.press('#query','Enter');await p.press('#query','Enter');await p.press('#query','Escape');
    await p.click('#usage-off');await p.click('[data-pick="cinematic"]');
    await p.waitForTimeout(180);
    assert.deepEqual(seen.map(e=>[e.name,e.props]),[['pageview',{lang:'pl'}],['search_submit',{results:'0'}]]);
    assert(seen.every(e=>e.domain==='piotrlichwala.com'&&e.url==='https://piotrlichwala.com/pl/'));
    await c.close();
    console.log('Documents, invalid and duplicate screening codes, isolated analytics, opt-out OK');
  }
  for(const [path,width] of [['/sluchowiska/',390],['/audio-stories/',1366]]){
    const {page:p,c}=await open(path,width,{reducedMotion:'reduce'});
    await fit(p,path);
    await audit(p);
    assert.equal(await p.locator('.g-page:visible').count(),1);
    assert.equal(await p.locator('.g-page a[href^="https://open.spotify.com/track/"]').count(),15);
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await p.check('[data-bookmark]');
    await p.locator('.g-list nav a').nth(7).click();
    await p.waitForSelector('#rap-ort-08');
    assert.equal(await p.locator('.langs a[href$="#rap-ort-08"]').count(),2);
    await p.locator('#rap-ort-08 footer a').last().click();
    await p.waitForSelector('#rap-ort-09');
    await p.goBack();
    await p.waitForSelector('#rap-ort-08');
    await p.goto(base+path);
    await p.waitForSelector('[data-begin][href="#rap-ort-08"]');
    await p.locator('[data-begin]').click();
    await p.waitForSelector('#rap-ort-08');
    await p.uncheck('[data-bookmark]');
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await c.close();
    const plain=await open(path+'#rap-ort-15',320,{javaScriptEnabled:false});
    assert.equal(await plain.page.locator('.g-page:visible').count(),15);
    await fit(plain.page,path);
    await plain.c.close();
  }

  // Registration-free study: one track, one point on a timeline and a private note.
  {
    const {page:p,c}=await open('/edukacja/',390,{hasTouch:true,reducedMotion:'reduce'});
    assert.equal(await p.locator('[data-year]').count(),17);
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await p.click('.ac-choose [data-fan="0"]');
    assert.match(await p.innerText('[data-seat=front] strong'),/Zawacka/);
    await p.click('[data-shift="1"]');
    assert.equal(await p.innerText('[data-at]'),'02');
    await p.focus('.ac-rail [aria-current=true]');
    await p.keyboard.press('End');
    assert.equal(await p.innerText('[data-at]'),'17');
    await p.keyboard.press('Home');
    await p.click('.ac-project article:visible .ac-begin');
    await p.waitForURL(base+'/utwory/polsko-trwaj/#event-1');
    await p.click('[data-point="1"]');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('[data-chronicle]').getAttribute('data-index'),'2');
    assert.equal(await p.locator('#event-3 a').isVisible(),true);
    const note='1919 · <b>Warszawa</b>';
    await p.fill('#study-note',note);
    assert.equal(await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('vh:academy:')).length),0);
    await p.click('[data-mark]');
    await p.click('[data-save-track] button');
    await p.click('[data-save-track] a');
    await p.waitForSelector('[data-shelf=recordings] article');
    await fit(p,'Academy library');
    assert.match(await p.innerText('.ac-saved strong'),/Polsko, trwaj/);
    await p.click('#notes');
    assert.equal(await p.innerText('.ac-saved em'),note);
    assert.equal(await p.locator('.ac-saved em b').count(),0);
    await audit(p);
    await p.click('.ac-saved article button');
    assert.equal(await p.innerText('#notes span'),'0');
    await p.click('[data-undo]');
    await p.click('.ac-saved a');
    await p.waitForURL(base+'/utwory/polsko-trwaj/#event-3');
    assert.equal(await p.locator('[data-chronicle]').getAttribute('data-index'),'2');
    assert.equal(await p.inputValue('#study-note'),note);
    assert.equal(await p.locator('iframe').count(),0);
    await c.close();
    const bare=await open('/education/',320,{javaScriptEnabled:false});
    await fit(bare.page,'Static academy');
    assert.equal(await bare.page.locator('.e-file:visible').count(),17);
    assert.equal(await bare.page.locator('.ac-library:visible').count(),0);
    await bare.c.close();
    console.log('Academy chronology, bookmarks, note rendering, undo and static lesson index OK');
  }


  {
    const {page:p,c}=await open('/edukacja/',390,{reducedMotion:'reduce'});
    await fit(p,'Education');
    await audit(p);
    assert.equal(await p.locator('.e-file:visible').count(),17);
    await p.fill('.e-filters input','62933');
    assert.match(await p.innerText('.e-file:visible h3'),/Cyrankiewicz/);
    await p.click('[data-clear]');
    await p.selectOption('.e-filters select','niepodlegla');
    assert.equal(await p.locator('.e-file:visible').count(),2);
    assert.equal(await p.locator('.vh-print').count(),22);
    const filter=p.locator('[data-archive-filter] input');
    await filter.fill('Slatynski');
    assert.match(await p.locator('.vh-print:visible').innerText(),/Słatyński/);
    await filter.fill('Pilecki Armia pod pasiakiem');
    assert.equal(await p.locator('.vh-print:visible').getAttribute('href'),'/utwory/armia-pod-pasiakiem/#archive');
    await filter.fill('');
    assert.equal(await p.locator('.vh-print:visible').count(),22);
    await p.click('.e-intro a.action');
    await p.waitForURL(base+'/utwory/polsko-trwaj/');
    assert.equal(await p.locator('iframe').count(),0);
    const yt='https://www.youtube-nocookie.com/embed/S_bwv3_ed2U?playsinline=1';
    const sp='https://open.spotify.com/embed/track/5iMRuuSeevELqkcaErfB5X?theme=0';
    const embeds=[];
    for(const url of [yt,sp])await p.route(url,r=>{
      embeds.push(r.request().url());
      return r.fulfill({contentType:'text/html',body:'<title>Test fixture</title>'});
    });
    assert.equal(await p.locator('.stream-follow a').count(),2);
    assert.match(await p.locator('.stream-follow a').first().getAttribute('href'),/sub_confirmation=1$/);
    await p.click('[data-service=youtube]');
    await p.waitForSelector('.stream-slot iframe');
    assert.equal(await p.locator('iframe').getAttribute('src'),yt);
    assert.equal(await p.locator('[data-open-offsite]').getAttribute('href'),'https://www.youtube.com/watch?v=S_bwv3_ed2U');
    assert((await p.locator('iframe').boundingBox()).height>=200);
    await p.click('.chapters a[href="#lesson"]');
    assert.equal(await p.locator('iframe').count(),1);
    await p.click('[data-service=spotify]');
    assert.equal(await p.locator('iframe').getAttribute('src'),sp);
    await p.click('[data-pin]');
    assert.equal(await p.locator('.stream-stage').evaluate(e=>getComputedStyle(e).position),'fixed');
    await p.locator('#archive').scrollIntoViewIfNeeded();
    await p.waitForSelector('.vh-mat img:not([hidden])');
    await p.locator('.vh-easel').evaluate(e=>e.click());
    await p.waitForSelector('.vh-lightbox[open]');
    await p.keyboard.press('+');
    assert.equal(await p.innerText('[data-fit]'),'150%');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('iframe').count(),1);
    await p.click('[data-pin]');
    assert.equal(await p.locator('iframe').getAttribute('src'),sp);
    await p.click('[data-stop-stream]');
    assert.deepEqual(embeds,[yt,sp]);
    assert.equal(await p.locator('iframe').count(),0);
    await p.click('#quiz summary');
    for(const [i,v] of [1,2,0].entries())await p.check('input[name=q'+i+'][value="'+v+'"]');
    await p.click('#quiz button[type=submit]');
    assert(!await p.evaluate(()=>Object.keys(localStorage).some(k=>k.includes('history:card'))));
    await p.click('[data-flip]');
    assert(await p.locator('.e-back svg').isVisible());
    await p.click('[data-keep]');
    await p.click('.langs a:not([aria-current])');
    await p.waitForURL(base+'/tracks/polsko-trwaj/#reward');
    await p.waitForSelector('#reward');
    await p.click('.e-prize a[href="/education/#collection"]');
    await p.click('[data-saved-only]');
    assert.equal(await p.locator('.e-file:visible').count(),1);
    assert.match(await p.innerText('.e-file:visible h3'),/Paderewski/);
    await p.click('.e-saved:visible [data-remove]');
    assert.equal(await p.locator('.e-file:visible').count(),0);
    await p.reload();
    await p.waitForSelector('[data-saved-only]');
    assert.equal(await p.innerText('.e-shelf [data-count]'),'0 / 17');
    await c.close();
    console.log('Player opt-in, isolated embeds, source cards, PL/EN save, reset and filters OK');
  }

  for(const [path,width] of [['/swiaty/',390],['/worlds/',1440]]){
    const {page:p,c,requests}=await open(path,width,{hasTouch:true});
    await fit(p,path);
    await audit(p);
    const all=await p.locator('[data-cut]').evaluateAll(links=>links.map(a=>a.dataset.cut));
    assert.equal(new Set(all).size,8);
    assert.equal(await p.locator('.art-notes li a').count(),87);
    assert.equal(await p.locator('iframe,video,audio').count(),0);
    assert(!requests.some(r=>/projector\.js|cinematic\.css|\/vh\/film-/.test(r)));
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await p.click('[data-pick=cinematic]');
    await p.waitForSelector('.motes[data-quality]');
    await p.waitForSelector('.panel-plate');
    await p.click('[data-open-cards]');
    const gallery=p.locator('.vh-index[open]');
    assert.deepEqual(await gallery.locator('[data-entry]').evaluateAll(links=>links.map(a=>a.dataset.entry)),all);
    assert.equal(await gallery.locator('a:focus').getAttribute('data-entry'),all[0]);
    await p.keyboard.press('End');
    assert.equal(await gallery.locator('a:focus').getAttribute('data-entry'),all[7]);
    await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Enter');
    assert.equal(await p.locator('dialog[open]').count(),0);
    assert.equal(await p.getAttribute('.take:visible','id'),all[6]);
    await p.click('[data-open-cards]');
    assert.equal(await gallery.locator('a:focus').getAttribute('data-entry'),all[6]);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('[data-open-cards]:focus').count(),1);
    await p.click('[data-cut="'+all[0]+'"]');
    await p.click('[data-tour]');
    assert.equal(await p.getAttribute('[data-tour]','aria-pressed'),'true');
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.getAttribute('[data-tour]','aria-pressed'),'false');
    assert.equal(await p.getAttribute('.take:visible','id'),all[1]);
    for(const id of all){
      await p.click('[data-cut="'+id+'"]');
      assert.equal(await p.getAttribute('.take:visible','id'),id);
      assert.equal(await p.locator('canvas.motes').count(),1);
      assert.equal(await p.getAttribute('.reel','data-land'),id);
      assert((await p.getAttribute('.langs a:not([aria-current])','href')).endsWith('#'+id));
      await fit(p,path+id);
    }
    await p.click('[data-turn="1"]');
    assert.equal(await p.getAttribute('.take:visible','id'),all[0]);
    await p.click('[data-freeze]');
    assert.equal(await p.locator('canvas').count(),0);
    await p.waitForTimeout(160);
    await audit(p);
    await p.click('.take:visible [data-inspect]');
    assert.equal(await p.locator('.art-room li:visible').count(),17);
    await p.click('[data-zoom]');
    await p.waitForSelector('.magnify');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.art-room',{state:'hidden'});
    assert.equal(await p.locator('[data-inspect]:focus').count(),1);
    await p.click('[data-freeze]');
    await p.waitForSelector('canvas[data-quality]');
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.waitForSelector('[data-motion=still]');
    assert.equal(await p.locator('canvas,[data-tour]:visible').count(),0);
    await p.click('[data-pick=lite]');
    assert.equal(await p.locator('canvas,.panel-plate,link[href*="cinematic.css"]').count(),0);
    await c.close();
    const plain=await open(path,320,{javaScriptEnabled:false});
    assert.equal(await plain.page.locator('.take:visible').count(),8);
    await fit(plain.page,path+' no scripts');
    await plain.c.close();
    console.log(path,'cinema, lite, motion, deep links, covers and keyboard OK');
  }


  // New bilingual entrances reuse the same hero as individual recordings.
  for(const topic of ['authorial-profile','rap-ort','sztab']){
    for(const lang of ['pl','en']){
      const path='/'+topic+(lang==='pl'?'/pl/':'/');
      const {page:p,c,requests,status}=await open(path,lang==='pl'?390:1366,{permissions:['clipboard-read','clipboard-write']});
      assert.equal(status,200);
      assert.equal(await p.getAttribute('html','lang'),lang);
      assert.equal(await p.locator('h1').count(),1);
      await p.waitForSelector('.mode');
      await fit(p,path);
      assert.equal(await p.locator('.mast .brand img').evaluate(e=>e.naturalWidth),192);
      assert.equal(await p.locator('iframe,audio,video').count(),0);
      assert(!requests.some(r=>/\/(?:projector\.js|cinematic\.css|(?:film|frame)-[^/]+\.webp)$/.test(r)));
      await audit(p);
      await p.click('#find');
      await p.fill('#query',topic==='authorial-profile'?(lang==='pl'?'autor':'author'):topic);
      await p.waitForSelector('#songs[data-total] a[href="'+path+'"]');
      assert.equal(await p.locator('#songs a[href="'+path+'"]').count(),1);
      await p.keyboard.press('Escape');
      if(topic==='authorial-profile'){
        await p.click('.copy-bio:not([open]) summary');
        for(const button of await p.locator('[data-bio]').all()){
          await button.click();
          const text=await button.evaluate(e=>e.parentElement.querySelector('p').textContent.trim());
          assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),text);
        }
      }else{
        const staff=topic==='sztab';
        const rows=p.locator('.index-list .piece:visible');
        const total=staff?41:15;
        assert.equal(await rows.count(),total);
        if(staff){
          await p.focus('[data-volume=sztab]');
          await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
          assert.equal(await p.locator('[data-volume=sztab]:focus').count(),1);
          await p.keyboard.press('ArrowRight');
          await p.waitForSelector('#volume-1');
          assert.equal(await p.locator('.sleeve:visible img').getAttribute('src'),'/vh/c-sztab-ii.webp');
          await p.click('#volume-1 [data-jump]');
          assert.equal(await rows.count(),14);
          await p.click('[data-filter=sztab]');
          assert.equal(await rows.count(),27);
          await p.click('[data-filter=all]');
        }else{
          const links=await p.locator('.piece-links a[href*="#"]:not([href$="#lesson"])').evaluateAll(all=>all.map(a=>a.hash));
          assert.equal(new Set(links).size,15);
        }
        const input=p.locator('.local-search input');
        await input.fill(staff?'elzbieta zawacka':'cien 62933');
        assert(await rows.count()>0);
        await input.fill('zz_404_zzz');
        await p.click('.no-pieces button');
        assert.equal(await rows.count(),total);
        await p.click('[data-filter=lesson]');
        assert(await rows.count()>=1);
        assert.equal(await rows.locator('a[href$="#lesson"]').count(),await rows.count());
      }
      await p.evaluate(()=>window.scrollTo(0,0));
      await p.click('[data-pick=cinematic]');
      await p.waitForSelector('.motes[data-quality]');
      await p.waitForSelector('[data-freeze] svg:visible');
      if(topic==='sztab'){
        await p.waitForSelector('img.panel-plate[src$="-sztab-ii.webp"]');
        await p.click('[data-volume=sztab]');
        await p.waitForSelector('img.panel-plate[src$="-sztab.webp"]');
      }
      await p.click('[data-freeze]');
      assert.equal(await p.getAttribute('html','data-motion'),'still');
      await p.click('[data-pick=lite]');
      assert.equal(await p.locator('.motes,.panel-plate').count(),0);
      await c.close();
      const plain=await open(path,320,{javaScriptEnabled:false});
      await fit(plain.page,path);
      if(topic!=='authorial-profile')assert.equal(await plain.page.locator('.piece:visible').count(),topic==='sztab'?41:15);
      await plain.c.close();
    }
  }


  // A first Lite visit should not pay for external players or the animation loop.
  // Count unique response bodies. Use gzip for text only, as in the release comparison.
  {
    const {page:p,c,requests}=await open('/archiwum/',390,{hasTouch:true,reducedMotion:'reduce'});
    assert.equal(await p.locator('[data-tile]').count(),22);
    assert.equal(await p.locator('.ha-walk a').count(),17);
    await fit(p,'Archive mobile');
    await audit(p);
    await p.click('[data-seek]');
    await p.fill('#ha-field input','slatynski');
    assert.equal(await p.locator('[data-slide]:visible').getAttribute('data-slide'),'emil');
    await p.fill('#ha-field input','notinthearchive');
    assert(await p.locator('.ha-none').isVisible());
    await p.keyboard.press('Escape');
    await p.click('[data-tile="pilecki"]');
    await p.click('.ha-stage article:visible .ha-mount');
    await p.click('[data-zoom="1"]');
    assert.equal(await p.innerText('[data-zoom="0"]'),'200%');
    await audit(p);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('dialog[open]').count(),0);
    await p.click('[data-slide="pilecki"] a[href^="#map-"]');
    await p.waitForSelector('.gm-scale');
    assert.equal(await p.innerText('.gm-story h3'),'Auschwitz');
    assert.equal(await p.locator('.gm-jump option').count(),37);
    await p.click('[data-era="3"]');
    assert((await p.locator('.gm-jump option').count())<10);
    await p.click('[data-change="0"]');
    await p.click('[data-change="home"]');
    await p.click('[data-era="0"]');
    await p.selectOption('.gm-jump','map-karski-3');
    assert.equal(await p.innerText('.gm-story h3'),'Waszyngton');
    assert(requests.includes('/vh/terrain.json'));
    await audit(p);
    assert.equal(await p.getAttribute('.langs [lang=en]','href'),'/archive/#map-karski-3');
    await p.click('[data-to=story]');
    await p.waitForSelector('.ph-cinema[data-chapter="3"]');
    await p.click('[data-segment="1"]');
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.getAttribute('.ph-cinema','data-chapter'),'1');
    await p.click('[data-theater]');
    await p.click('[data-auto]');
    assert.equal(await p.getAttribute('[data-auto]','aria-pressed'),'true');
    await p.click('[data-auto]');
    await p.click('[data-skip="1"]');
    await audit(p);
    await p.keyboard.press('Escape');
    await p.waitForSelector('.ph-home .ph-cinema');
    assert.equal(await p.getAttribute('.langs [lang=en]','href'),'/people/jan-karski/#story-2');
    await p.click('.langs [lang=en]');
    await p.waitForSelector('.ph-cinema[data-chapter="2"]');
    await p.click('.ph-scenes [data-page="1"] .ph-mark');
    await p.waitForSelector('.gm-scale');
    assert.equal(await p.innerText('.gm-story h3'),'Warsaw');
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await c.close();
    const plain=await open('/archive/',320,{javaScriptEnabled:false});
    await fit(plain.page,'English archive without JavaScript');
    assert.equal(await plain.page.locator('[data-reach]:visible').count(),37);
    assert.equal(await plain.page.locator('.ha-walk a:visible').count(),17);
    await plain.c.close();
    const desk=await open('/archiwum/#map-emil-3',1440,{reducedMotion:'reduce'});
    await desk.page.waitForSelector('.gm-scale');
    assert.equal(await desk.page.innerText('.gm-story h3'),'Ziemia Ognista');
    await audit(desk.page);
    await desk.c.close();
    console.log('Archive, image viewer, map, biography, PL/EN chapter links, no-JS alternatives OK');
  }

  for(const [url,budget] of [['/authorial-profile/pl/',250000],['/rap-ort/pl/',225000],
    ['/sztab/pl/',250000],['/pl/',345000],['/swiaty/',295000],['/edukacja/',300000],
    ['/szukaj/',375000],['/utwory/polsko-trwaj/',275000]]){
    const {page,c,requests}=await open(url,390,{hasTouch:true,isMobile:true,deviceScaleFactor:2});
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('iframe,video,audio').count(),0);
    assert.equal(await page.locator('html').getAttribute('data-mode'),'lite');
    let size=0;
    for(const address of new Set(requests)){
      assert(!/\/(?:film-[^/]+\.webp|projector\.js|cinematic\.css)$/.test(address),address);
      const file=resolve(root,'.'+address+(address.endsWith('/')?'index.html':''));
      assert(file.startsWith(root+sep));
      const source=await readFile(file);
      size+=/\.(?:css|html|json|js|svg)$/.test(file)?gzipSync(source,{level:6}).length:source.length;
    }
    assert(size<=budget,url+' is over the reviewed mobile Lite budget ('+size+' > '+budget+')');
    console.log('Lite',url,size,budget);
    await c.close();
  }

  {
    const {page:p,c}=await open('/tracks/polsko-trwaj/',360,{hasTouch:true,isMobile:true});
    const yt='https://www.youtube-nocookie.com/embed/S_bwv3_ed2U?playsinline=1';
    let calls=0;
    await p.route(yt,async r=>{
      calls++;
      if(calls===1)return r.abort('failed');
      return r.fulfill({contentType:'text/html',body:'<title>Recovery fixture</title>'});
    });
    await p.tap('[data-service=youtube]');
    await p.waitForFunction(()=>!document.querySelector('.stream-stage').hasAttribute('data-loading'));
    assert(await p.locator('[data-retry]').isVisible());
    assert.equal(await p.locator('[data-open-offsite]').getAttribute('href'),'https://www.youtube.com/watch?v=S_bwv3_ed2U');
    await p.evaluate(()=>window.dispatchEvent(new Event('offline')));
    assert.match(await p.innerText('.stream-status'),/offline/);
    await p.evaluate(()=>window.dispatchEvent(new Event('online')));
    await p.tap('[data-retry]');
    await p.waitForFunction(()=>!document.querySelector('.stream-stage').hasAttribute('data-loading'));
    assert.equal(calls,2);
    assert.equal(await p.locator('iframe').count(),1);
    await p.keyboard.press('Escape');
    assert.equal(await p.locator('iframe').count(),0);
    assert(await p.locator('[data-service=youtube]').evaluate(e=>e===document.activeElement));
    await c.close();
    console.log('Blocked service, offsite fallback, retry, keyboard focus OK');
  }


  // Deliver a delayed native fullscreenchange after the second click.
  // A rejected native request still uses the accessible layout fallback.
  {
    const {page,c}=await open('/worlds/', 1440);
    const mode=await page.evaluate(async()=>{
      const doc=document.documentElement;
      const button=document.querySelector('[data-immersive]');
      let el=null, finish;
      Object.defineProperty(document,'fullscreenEnabled',{configurable:true,get:()=>true});
      Object.defineProperty(document,'fullscreenElement',{configurable:true,get:()=>el});
      doc.requestFullscreen=()=>new Promise(resolve=>{finish=()=>{
        el=doc; document.dispatchEvent(new Event('fullscreenchange'));resolve();
      }});
      document.exitFullscreen=async()=>{el=null;document.dispatchEvent(new Event('fullscreenchange'))};
      button.click();button.click();
      finish();
      await new Promise(requestAnimationFrame);
      const double=[!!el,doc.classList.contains('wide-screen'),button.getAttribute('aria-pressed')];
      doc.requestFullscreen=async()=>{throw Error('Not available')};
      button.click();await new Promise(requestAnimationFrame);
      const css=doc.classList.contains('wide-screen');
      button.click();
      return [double,css,button.getAttribute('aria-pressed')];
    });
    assert.deepEqual(mode,[[false,false,'false'],true,'false']);
    await c.close();
    console.log('Late fullscreen change, rapid cancel and CSS fallback OK');
  }
  for(const [folder,width] of [['pracownia',390],['classroom',1366]]){
    const {page:p,c}=await open('/'+folder+'/',width,{hasTouch:true,reducedMotion:'reduce'});
    await fit(p,folder);
    await audit(p);
    assert.equal(await p.locator('.st-row').count(),17);
    await p.click('[data-nudge="1"]');
    assert((await p.locator('[data-pick-plan]:visible').getAttribute('href')).includes('paderewski'));
    await p.fill('.st-filter input','slatynski');
    assert.equal(await p.locator('.st-row:visible').count(),1);
    await p.click('[data-reset]');
    await p.fill('.st-filter input','4859');
    await p.click('.st-row:visible');
    await p.click('[data-length-pick="15"]');
    assert((await p.locator('.langs a').first().getAttribute('href')).endsWith('#time-15'));
    await fit(p,p.url());
    await audit(p);
    await p.click('[data-teach]');
    await p.waitForSelector('dialog.ws-screen[open]');
    assert.equal(await p.textContent('[role=timer]'),'02:00');
    await p.click('[data-clock]');
    await p.click('[data-rewind]');
    assert.equal(await p.getAttribute('[data-clock]','aria-pressed'),'false');
    await p.click('[data-zoom]');
    await p.keyboard.press('Escape');
    assert.equal(await p.getAttribute('[data-zoom]','aria-pressed'),'false');
    await audit(p);
    await p.keyboard.press('ArrowRight');
    assert.equal(await p.locator('iframe').count(),0);
    await p.route('https://open.spotify.com/embed/track/**',r=>r.fulfill({status:200,body:'Player fixture'}));
    await p.click('[data-service=spotify]');
    await p.waitForSelector('.ws-screen iframe');
    await p.click('[data-next]');
    assert.equal(await p.locator('iframe').count(),0);
    for(const i of [1,0,2])await p.click('[data-event="'+i+'"]');
    await p.click('[data-verify]');
    assert.equal(await p.isVisible('.ws-dates'),false);
    await audit(p);
    for(const i of [1,2,1,2])await p.click('[data-event="'+i+'"]');
    await p.click('[data-verify]');
    assert(await p.isVisible('.ws-dates'));
    await p.click('[data-step="3"]');
    await p.click('.ws-read summary');
    assert(await p.isVisible('.ws-read details p'));
    await p.click('[data-next]');
    await p.click('[data-next]');
    assert.equal(await p.isVisible('.ws-screen'),false);
    assert(await p.locator('[data-teach]').evaluate(el=>el===document.activeElement));
    await p.click('[data-teach]');
    await p.click('[data-step="2"]');
    assert.equal(await p.locator('[data-event][aria-pressed=true]').count(),0);
    await p.keyboard.press('Escape');
    await c.close();
    const quiet=await open('/'+folder+'/ignacy-jan-paderewski/',320,{javaScriptEnabled:false});
    await fit(quiet.page,'static '+folder);
    assert.equal(await quiet.page.locator('.ws-outline li').count(),5);
    assert.equal(await quiet.page.locator('[data-teach]:visible').count(),0);
    await quiet.c.close();
    console.log('Classroom slides, filters, timer, order, media teardown and static plan OK',folder);
  }
  const missing = await open('/a/b/z/', 360);
  assert.equal(missing.status,404);
  await fit(missing.page,'404');
  assert.deepEqual(await missing.page.locator('main a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),
                   ['/szukaj/','/search/','/pl/','/']);
  await missing.c.close();
  assert.deepEqual(errors,[]);
  console.log('404 and request policy OK');
} finally {
  await browser.close();
  server.close();
}
