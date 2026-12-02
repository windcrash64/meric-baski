// Acceptance checks for the corporate site and its independently deployed product brand.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [corporate, brand, output] = process.argv.slice(2);
if (!corporate || !brand) throw new Error('Pass the corporate and brand base URLs, then an optional screenshot folder.');
if (output) await mkdir(output, { recursive:true });
const browser = await chromium.launch(process.env.CHROME_CHANNEL ? {channel: process.env.CHROME_CHANNEL} : {});
const page = await browser.newPage({reducedMotion:'reduce'});
const problems = [];
page.on('pageerror',error => problems.push(error.message));

async function visit(site, path) {
  const response = await page.goto(new URL(path, site).href);
  assert.equal(response?.status(), 200, path);
  await page.evaluate(() => document.fonts.ready);
}

async function inspect(site, path, title) {
  await visit(site,path);
  assert.equal(await page.locator('h1').count(),1,path);
  for (const [width,height] of [[320,568],[390,844],[667,375],[768,1024],[1024,768],[1440,900]]) {
    await page.setViewportSize({width,height});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),path+' '+width);
    if (output && (width===390 || width===1440)) {
      await page.screenshot({path:join(output,title+'-'+width+'.png'),animations:'disabled'});
    }
  }
}

try {
  await inspect(corporate,'/','maven');
  const slide = page.locator('[data-hero-slide][data-active="true"] h2');
  const initial = await slide.innerText();
  await page.locator('[data-hero-next]').click();
  assert.notEqual(await slide.innerText(), initial);
  await inspect(corporate,'/uygulamalar/','uygulamalar');
  assert.equal(await page.locator('.sector-index a').count(),6);
  await visit(corporate,'/belgeler/');
  assert.equal(await page.locator('.guide-rows a').count(), await page.locator('.guide-rows a').evaluateAll(links=>new Set(links.map(a=>a.href)).size));
  assert.ok(await page.locator('.guide-rows a').count() >= 53);
  await inspect(corporate,'/murekkep-sarf/','sarf');
  await inspect(corporate,'/teknik-servis/','servis');
  await visit(corporate,'/kurumsal/');
  assert.equal(new URL(await page.locator('.brand-directory a').getAttribute('href')).hostname, 'maven-baski-sistemleri.vercel.app');
  await inspect(brand,'/','marka');
  const cards = page.locator('article.product');
  const series = await cards.evaluateAll(items=>items.map(item=>({id:item.id, path:item.querySelector('h3 a').pathname})));
  assert.ok(series.length >= 3);
  await inspect(brand,'/karsilastir/','karsilastirma');
  assert.ok(await page.locator('.compare-table tbody tr').count()>0);
  await inspect(brand,'/uygulamalar/','baski-ornekleri');
  await inspect(brand,'/marka/','marka-hakkinda');
  for (const entry of series) {
    await inspect(brand,entry.path,entry.id);
    const quote = new URL(await page.getByRole('link',{name:/Maven’de teklif/}).getAttribute('href'));
    assert.equal(quote.searchParams.get('model'),entry.id);
    await visit(corporate,quote.pathname+quote.search);
    assert.equal(await page.locator('[data-model]').inputValue(),entry.id);
  }
  assert.deepEqual(problems,[]);
  console.log('Corporate navigation, brand series, comparison, mobile layouts and quote selections passed.');
} finally {
  await browser.close();
}
