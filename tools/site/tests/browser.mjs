// Run against the exact candidate. Permit only local GET requests in the test browser.
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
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
  console.log("Axe audit");
  const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  assert.deepEqual(result.violations.map(v => [v.id,v.nodes.map(n=>n.target)]), []);
}
try {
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
    assert.equal(await p.locator('.listen a').getAttribute('href'),'https://open.spotify.com/track/5iMRuuSeevELqkcaErfB5X');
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
    assert(await off.page.locator('.listen a').isVisible());
    await off.c.close();
    console.log(directory,'keyboard, touch, back, tracks, quiz, sources, responsive layout and a11y OK');
  }
  const missing = await open('/a/b/z/', 360);
  assert.equal(missing.status,404);
  await fit(missing.page,'404');
  assert.equal(await missing.page.locator('main a').count(),2);
  await missing.c.close();
  assert.deepEqual(errors,[]);
  console.log('404 and request policy OK');
} finally {
  await browser.close();
  server.close();
}
