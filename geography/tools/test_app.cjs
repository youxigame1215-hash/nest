// Exercise the packaged files, including the local-file and HTTP zoom paths.
// NODE_PATH must contain Playwright. Set CHROME_PATH for a nonstandard browser.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http')
const {pathToFileURL} = require('node:url'), {once} = require('node:events')
const {createHash} = require('node:crypto'), assert = require('node:assert/strict')
const {chromium} = require('playwright')
const dir = path.resolve(process.argv[2] || path.join(__dirname, '..', 'app'))
const read = file => fs.readFileSync(path.join(dir, file))
const meta = JSON.parse(read('images.json'))
const files = new Map([['index.html','text/html; charset=utf-8'],['preview.html','text/html; charset=utf-8']])
const dims = {}
for (const info of [...Object.values(meta.assets),...Object.values(meta.shell)]) {
  assert.match(info.file, /^images\/[0-9a-f]{24}\.(png|jpg|webp)$/)
  assert.equal(createHash('sha256').update(read(info.file)).digest('hex'),info.sha256)
  files.set(info.file,'image/'+info.file.split('.').pop().replace('jpg','jpeg'))
  dims[info.file]=[info.width,info.height]
}
assert.equal(Object.keys(dims).length,meta.files)
const server=http.createServer((req,res)=>{
  const name=req.url.slice(1)
  if(!files.has(name))return res.writeHead(404).end()
  res.setHeader('Content-Type',files.get(name))
  fs.createReadStream(path.join(dir,name)).pipe(res)
})

async function walk({integrated,dimensions}) {
  const root = document.querySelector(integrated?'#geoLayer':'#book').shadowRoot
  const one=(sel,parent=root)=>parent.querySelector(sel)
  const all=(sel,parent=root)=>[...parent.querySelectorAll(sel)]
  const click=(action,parent=root)=>{
    const button=one('[data-c="'+action+'"]',parent)
    if(!button || button.disabled)throw Error('Missing action '+action)
    button.click()
  }
  const required=(v,m)=>{if(!v)throw Error(m)}
  const seen=new Set(),checked=new Set(),crops=new Set()
  const {cards,questions}=books[0]
  const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  async function pictures(key) {
    all('article details').forEach(el=>{el.open=true})
    for(const img of all('article img')) {
      const url=img.getAttribute('src')
      if(!url || url.startsWith('data:'))continue
      required(dimensions[url],key+' unknown asset '+url)
      if(!img.closest('.riverMap')) {
        required(img.loading==='lazy'&& img.decoding==='async',key+' lazy attrs')
        required(Number(img.getAttribute('width'))===dimensions[url][0],key+' missing layout width')
      }
      const loading=img.loading
      img.loading='eager'
      await img.decode()
      img.loading=loading
      await tick()
      required(!img.closest('button')?.querySelector('.nestImageNotice'),key+' stale image notice')
      required(img.naturalWidth===dimensions[url][0]&&img.naturalHeight===dimensions[url][1],key+' changed dimensions')
      seen.add(url)
    }
    for(const button of all('article [data-c="detail"]')){
      const img=one('img',button.closest('.figureDetail'))
      const [x,y,w,h]=button.dataset.rect.split(',').map(Number)
      button.click()
      for(let i=0;i<90&&!one('.zoom');i++) await tick()
      const part=one('.zoom img, .zoom canvas')
      required(part,key+' missing crop')
      if(part.decode)await part.decode()
      required((part.naturalWidth||part.width)===w&&(part.naturalHeight||part.height)===h,key+' wrong crop size')
      if(location.protocol!=='file:'){
        const cv=document.createElement('canvas');cv.width=w;cv.height=h
        const ctx=cv.getContext('2d')
        ctx.drawImage(img,x,y,w,h,0,0,w,h)
        required(part.src===cv.toDataURL(),key+' wrong pixels')
      }
      click('scale:1.5',one('.zoom'))
      required(part.style.width==='150%',key+' wrong scale')
      click('back',one('.zoom'))
      crops.add(key+':'+button.dataset.rect)
    }
    for(const el of all('main,footer,header'))required(el.scrollWidth<=el.clientWidth+1,key+' overflow '+el.tagName)
  }
  click('book:0')
  for(const [i,card] of cards.entries()){
    click('card:'+i)
    await pictures(card.id)
    for(const [b,block] of card.blocks.entries()) {
      if(!block.states)continue
      for(let j=0;j<block.states.length;j++){
        click('state:'+j,one('.states[data-block="'+b+'"]'))
        await pictures(card.id)
      }
    }
    const list=questions.filter(q=>q.links.includes(card.id))
    if(list.length)click('flip')
    for(const [j,q] of list.entries()){
      if(j)click('nextQ')
      if(checked.has(q.id))continue
      await pictures(q.id)
      checked.add(q.id)
    }
    click('toc')
  }
  return {cards:cards.length, questions:checked.size, crops:crops.size,
          expected:questions.reduce((n,q)=>n+(q.imageDetails||[]).length,0), images:[...seen]}
}

async function run(){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port+'/'
  const exe=process.env.CHROME_PATH || (process.platform==='win32'?path.join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'):undefined)
  const browser=await chromium.launch({executablePath:exe})
  try {
    for(const integrated of [true,false]){
      const width=integrated?320:390
      const page=await browser.newPage({viewport:{width,height:760},hasTouch:true,isMobile:true,offline:!integrated,reducedMotion:'reduce'})
      const errors=[],requests=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url().slice(0,130))})
      page.on('request',r=>requests.push(r.url()))
      page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text().slice(0,140))})
      await page.goto(integrated?base+'index.html':pathToFileURL(path.join(dir,'preview.html')).href)
      if(integrated){
        await page.locator('[data-a="guest"]').tap()
        await page.locator('nav [data-a="tab:1"]').tap()
      }
      await page.locator('[data-c="book:0"]').waitFor()
      const assets=new Set(Object.values(meta.assets).map(x=>x.file))
      assert.ok(!requests.some(url=>[...assets].some(name=>url.endsWith(name))),'course images fetched before opening book')
      const result=await page.evaluate(walk,{integrated,dimensions:dims})
      const missing=[...assets].filter(name=>!result.images.includes(name))
      assert.deepEqual(missing,[],'unvisited images '+missing.join(','))
      assert.equal(result.cards,meta.cards)
      assert.equal(result.questions,meta.questions)
      assert.equal(result.crops,result.expected)
      assert.deepEqual(errors,[])
      assert.ok(requests.every(s=>s.startsWith(base)||s.startsWith('file:')||s.startsWith('data:')))
      console.log('PASS',integrated?'HTTP app':'offline preview',width,result.cards,'cards',result.questions,'questions',result.images.length,'images',result.crops,'crops')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
