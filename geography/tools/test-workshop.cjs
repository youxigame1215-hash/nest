// Exercise the two offline artifacts directly, including the guest entry.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const chrome = process.env.CHROME_PATH || (process.platform === 'win32' ?
  path.join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe') : undefined);
const source = path.resolve(__dirname, '..');
const pictures = process.env.NEST_SAMPLE_SCREENSHOTS;

async function check(browser, file, width) {
  const page = await browser.newPage({offline:true, hasTouch:true, isMobile:true,
    reducedMotion:'reduce', viewport:{width, height:960}, deviceScaleFactor:2});
  const errors = [];
  page.setDefaultTimeout(7000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
  await page.goto(pathToFileURL(path.join(source, file)).href);
  if (file === 'NEST.html') {
    await page.locator('[data-a="guest"]').click();
    await page.locator('nav [data-a="tab:1"]').click();
  }
  const tap = action => page.locator('[data-c="'+action+'"]').first().click();
  const snap = async (sel,name) => {
    if (!pictures || file!=='preview.html'||width!==390) return;
    fs.mkdirSync(pictures, {recursive:true});
    const node = page.locator(sel).first();
    await node.evaluate(el=>el.scrollIntoView({block:'center'}));
    await node.screenshot({path:path.join(pictures,name+'.png')});
  };
  await tap('book:0');
  const cards = await page.evaluate(() => books[0].cards.map(c => c.id));
  assert.equal(cards.length,20);
  for(const id of ['C2S2-05','C2S3-06','Q30','Q35','Q34','Q34b','Q42b','T62']){
    const row=page.locator('[data-c="card:'+cards.indexOf(id)+'"]');
    await row.evaluate(el => {el.closest('details').open=true});
    await row.click();
    const states=page.locator('.states .switches button');
    if (['C2S2-05','Q30','Q35'].includes(id)){
      const n=id==='Q35'?4:2;
      assert.equal(await states.count(),n);
      const frames = new Set();
      for(let i=0;i<n;i++){
        await states.nth(i).click();
        const img=page.locator('.states img').first();
        if(await img.count())await img.evaluate(e=>e.decode());
        frames.add(await page.locator('.states [aria-live]').innerHTML());
        if(id==='C2S2-05') await snap('.states', i?'reverse':'normal');
        if(id==='Q30')await snap('.states',i?'warm':'cold');
        if(id==='Q35'&&i===1)await snap('.states','rise');
      }
      assert.equal(frames.size,n);
    }
    if(id==='C2S3-06'){
      assert(await page.locator('.riverModel').isVisible());
      assert(!(await page.locator('.riverMap').isVisible()));
      const drawings=new Set();
      for(let i=0;i<4;i++){
        await page.locator('[data-river="'+i+'"]').click();
        drawings.add(await page.locator('.riverModel').innerHTML());
        if(i===2||i===3)await snap('.river',i===2?'cutoff':'lake');
      }
      assert.equal(drawings.size,4);
      await page.locator('[data-river="play"]').click();
      assert.equal(await page.locator('[data-river="play"]').textContent(),'暂停');
    }
    if(id==='Q42b') {
      await page.locator('.foehn img').evaluate(el=>el.decode());
      await snap('.foehn','foehn');
    }
    assert(await page.locator('article.paper').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1), id);
    if(id==='Q34'||id==='Q34b'){
      await tap('pressure');
      const dlg=page.locator('.pressureLesson');
      assert.match(await dlg.innerText(),/1013.25 百帕/);
      await dlg.locator('summary').click();
      for(const [n,word] of [[3,'升高'],[5,'保持不变'],[7,'降低']]){
        await dlg.locator('[data-out="'+n+'"]').click();
        assert((await dlg.locator('#demo').textContent()).includes(word));
      }
      await dlg.locator('#done').click();
      await tap('flip'); await tap(id==='Q34'?'pick:2':'pick:1'); await tap('submit');
      assert.match(await page.getByRole('status').textContent(),/回答正确/);
      await tap('toc');
      continue;
    }
    await tap('flip');
    if(id==='T62'){
      assert.match(await page.locator('.studyHint').textContent(),/ITCZ/);
      assert.equal(await page.locator('.questionGrid tr').count(),3);
      assert(await page.locator('.questionGrid .dataTable').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await snap('.questionGrid','table');
    }
    if(['C2S2-05','Q30'].includes(id)){
      await tap('pick:0');await tap('submit');
      assert.match(await page.getByRole('status').textContent(),/回答有误/);
      await tap('retry');await tap('pick:1');await tap('submit');
      assert.match(await page.getByRole('status').textContent(),/已订正/);
    }else{
      assert.equal(await page.locator('textarea').count(),1);
      assert.equal(await page.locator('[data-c="submit"]').count(),0);
      await page.locator('details.reference summary').click();
      assert((await page.locator('details.reference p').textContent()).length>25);
    }
    await tap('toc');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',file,width,'eight lessons, diagrams, table, correction and references offline');
  await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:chrome});
 try {
   await check(browser,'preview.html',390);
   await check(browser,'NEST.html',320);
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
