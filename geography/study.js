function mountStudy(host,api,books,css){
 let pack,cards,questions,points,state,selected,current=0
 bindBook(Math.max(0,books.findIndex(book=>book.key===api.lastBook?.())))
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+'</style><div class="shell"><header></header><main></main><footer></footer></div>'
 const $=s=>root.querySelector(s),main=$('main'),foot=$('footer')
 const save=()=>api.write(pack.key,state), byId=id=>questions.find(q=>q.id===id)
 let page='shelf',idx=0,side=0,qi=0,review=false,run=null,report,scroll=0,returnPage='toc'
 let size=5,random=true
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const btn=(act,label,cls='chip',off=false)=>'<button type="button" data-c="'+act+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>'
 const tag=s=>'<div class="tag">'+s+'</div>',meter=(n,d)=>'<div class="meter"><i style="width:'+100*n/d+'%"></i></div>'
 const linked=c=>questions.filter(q=>q.links.includes(c.id)),answered=x=>!!String(x??'').trim()
 const status=c=>linked(c).every(q=>answered(state.draft[q.id]))?'已作答':state.seen.includes(c.id)?'已浏览':''
 const image=(url,caption)=>'<button class="image" data-c="zoom"><img src="'+url+'" alt="'+esc(caption)+'"><small>'+esc(caption)+'　⊕ 放大</small></button>'
 function draw(title,html,bottom='',back='back'){
 main.className=page==='shelf'?'desk':''
 $('.shell').classList.toggle('library',page==='shelf')
 api.reading?.(page!=='shelf')
 $('header').innerHTML=(back?btn(back,'‹','circle'):'')+'<b>'+title+'</b><span id="clock"></span>'+(['card','practice'].includes(page)?btn('toc','目录'):'')
 if(back)$('header button').setAttribute('aria-label','返回')
 main.innerHTML=html;main.scrollTop=0;foot.innerHTML=bottom;foot.style.display=bottom?'flex':'none';clock()
 }
 function clock(){if($('#clock'))$('#clock').textContent=api.clock()}
 let interval=setInterval(clock,500)
 function close(){api.close?.()}
 function bindBook(i){
  current=i
  pack=books[i]
  ;({cards,questions,points}=pack)
  state=api.read(pack.key)||{seen:[],draft:{},reports:[],last:null}
  selected=new Set(Object.keys(points))
 }
 function refresh(){
  if(page!=='shelf')return
  const en=api.english?.()
  $('header b').textContent=en?'Bookshelf':'我的书架'
  const row=$('.agendaRow')
  if(row){
   const left=api.pending()
   $('.agendaRow strong').textContent=en?'Today’s plans':'今日日程'
   $('.agendaRow span').textContent=left?(en?left+' pending':left+' 项待办'):
    api.total()?(en?'All done':'已全部完成'):(en?'Add a task':'添加日程')
  }
 }
 function shelf(){
  page='shelf'
  const openBook='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'
  const agenda=api.agenda?btn('agenda','<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M8 3v4M16 3v4M3 10h18m-12 5 2 2 4-4"/></svg><strong></strong><span></span><i></i>','agendaRow'):''
  const covers=books.map((book,i)=>'<button class="cover" data-c="book:'+i+'" aria-label="'+esc(book.title)+'，打开目录">'+book.cover+'</button>').join('')
  const chooser=books.length>1?'<div class="chooser"><button aria-label="上一本">‹</button><span aria-live="polite"></span><button aria-label="下一本">›</button></div>':''
  draw('我的书架','<div class="stage"><div class="rack">'+covers+'</div>'+chooser+'</div>'+
   '<div class="shelfBody"><div class="bookInfo"></div>'+agenda+'</div>','',api.close?'leave':'')
  if(api.settings)$('header').insertAdjacentHTML('beforeend',btn('settings','<svg viewBox="0 0 24 24"><path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg>','circle settings'))
  $('.settings')?.setAttribute('aria-label',api.english?.()?'Settings':'设置')
  const rack=$('.rack')
  function describe(){
   if(books.length>1){
    $('.chooser span').textContent=(current+1)+' / '+books.length
    $('.chooser button:first-child').disabled=current===0
    $('.chooser button:last-child').disabled=current===books.length-1
    Array.from(rack.children).forEach((el,i)=>el.setAttribute('aria-current',String(i===current)))
    api.remember?.(pack.key)
   }
   const last=cards.find(c=>c.id===state.last)
   $('.bookInfo').innerHTML='<div class="tag">'+esc(pack.volume)+'　·　'+esc(pack.section)+'</div>'+
    '<h2>'+esc(pack.topic)+'</h2><div class="stats"><span>'+Object.keys(points).length+' 个主考点　·　'+questions.length+' 道练习</span><span>已浏览 '+state.seen.length+' / '+cards.length+' 张</span></div>'+
    meter(state.seen.length,cards.length)+'<div class="actions">'+(last?btn('toc','目录','secondary')+btn('resume','继续学习 · 第 '+(cards.indexOf(last)+1)+' 张','primary grow'):btn('toc',openBook+'打开教材','primary grow'))+'</div>'+
    '<small class="record">'+api.label+'</small>'
  }
  describe();refresh()
  if(books.length>1){
   const items=Array.from(rack.children)
   const center=()=>rack.scrollLeft+rack.clientWidth/2
   const distance=b=>Math.abs(b.offsetLeft+b.offsetWidth/2-center())
   function select(i){
    if(i!==current){bindBook(i);describe()}
    rack.scrollLeft=items[i].offsetLeft+(items[i].offsetWidth-rack.clientWidth)/2
   }
   select(current)
   $('.chooser button:first-child').onclick=()=>select(current-1)
   $('.chooser button:last-child').onclick=()=>select(current+1)
   rack.onscroll=()=>{
    if(page!=='shelf'||!rack.isConnected||rack.scrollWidth<=rack.clientWidth)return
    // At either end two covers can be equally close to the center.
    const end=rack.scrollWidth-rack.clientWidth
    const i=rack.scrollLeft<=1?0:rack.scrollLeft>=end-1?items.length-1:
     items.indexOf(items.reduce((a,b)=>distance(a)<=distance(b)?a:b))
    if(i!==current){bindBook(i);describe()}
   }
  }
 }
 function toc(){
 page='toc'
 draw(esc(pack.title),'<div class="panel hero">'+tag(esc(pack.chapter))+'<h2>'+esc(pack.lesson)+'</h2><small>已浏览 '+state.seen.length+' / '+cards.length+' 张 · 本节练习暂不判分</small>'+
 (state.reports.length?btn('report:0','最近复习　'+state.reports[0].date+' · 作答 '+state.reports[0].done+' / '+state.reports[0].ids.length+' ›','chip wide'):'')+'</div>'+
 Object.entries(points).map(([id,p])=>'<details open class="block"><summary>'+p+'</summary>'+cards.map((c,i)=>c.point===id?btn('card:'+i,'<span class="mark">'+c.id+'</span><span class="grow '+(status(c)==='已浏览'?'seen':'')+'">'+esc(c.title)+'</span><small>'+status(c)+'</small>›','link'):'').join('')+'</details>').join('')+
 (state.reports.length>1?'<details class="block"><summary>以往复习记录</summary>'+state.reports.map((r,i)=>btn('report:'+i,r.date+' · 作答 '+r.done+' / '+r.ids.length+' ›','link')).join('')+'</details>':'')+
 '<small>'+esc(pack.source)+'<br>试读仅开放这一节。提交与订正功能待标答补齐后开放。</small>',
 btn('shelf','书架','chip')+(state.last?btn('resume','继续学习','secondary'):'')+btn('setup','复习检测','primary grow'))
 }
 function card(i,keep=false){
 idx=i;page='card';side=0;review=false
 const c=cards[i]
 if(!state.seen.includes(c.id))state.seen.push(c.id)
 state.last=c.id;save()
 draw('知识卡片　'+(i+1)+' / '+cards.length,meter(i+1,cards.length)+'<article class="paper">'+tag(c.id+'　·　'+points[c.point])+'<h2>'+esc(c.title)+'</h2><p>'+esc(c.ask)+'</p><p class="summary">'+esc(c.summary)+'</p>'+
 c.blocks.map(b=>b.image?image(b.image,b.caption||c.title):'<p>'+esc(b.text)+'</p>').join('')+
 '<details class="source"><summary>资料出处</summary><small>'+esc(c.source)+'<br>'+esc(c.pages)+'<br>浅绿色段落为依据大纲整理的摘要。</small></details></article>',
 btn('prev','上一张','chip',!i)+btn('flip','翻面做题 · '+linked(c).length,'primary grow')+btn('next',i===cards.length-1?'回目录':'下一张','chip'))
 if(keep)main.scrollTop=scroll
 }
 function setup(){
 page='setup'
 const pool=questions.filter(q=>selected.has(q.point))
 draw('复习检测','<h2>今天练哪些考点？</h2><p class="muted">'+esc(pack.section)+' · 先选考点，再从每个考点抽题。同一轮不重复出题。</p><div class="panel">'+Object.entries(points).map(([id,p])=>'<label><input type="checkbox" data-point="'+id+'" '+(selected.has(id)?'checked':'')+'>'+p+'<small class="right">'+questions.filter(q=>q.point===id).length+' 题</small></label>').join('')+'</div><div class="panel"><h3>本轮题量</h3><div class="counts">'+[3,5,99].map(n=>btn('size:'+n,n===99?'全部':n+' 题',n===size?'primary':'chip')).join('')+'</div><label><input type="checkbox" id="random" '+(random?'checked':'')+'>随机抽取</label><small>关闭后按考点轮流选题。错题优先将在支持判分后开放。</small></div>',btn('start','开始复习 · '+Math.min(size,pool.length)+' 题','primary grow',!pool.length))
 }
 function shuffle(list){if(random)for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
 function start(){
 const pools=Object.keys(points).filter(id=>selected.has(id)).map(id=>shuffle(questions.filter(q=>q.point===id)))
 const ids=[];while(pools.some(a=>a.length)&&ids.length<size)for(const p of shuffle([...pools]))if(p.length&&ids.length<size)ids.push(p.shift().id)
 run={ids,answers:{}};qi=0;review=true;practice()
 }
 function hideNumbers(focus=false){
 const panel=$('#numbers')
 if(!panel)return
 panel.remove()
 const toggle=$('#questionCount')
 toggle.setAttribute('aria-expanded','false')
 if(focus)toggle.focus({preventScroll:true})
 }
 function toggleNumbers(){
 if($('#numbers'))return hideNumbers(true)
 const list=review?run.ids:linked(cards[idx]).map(q=>q.id)
 const answers=review?run.answers:state.draft
 const panel=document.createElement('section')
 panel.id='numbers'
 panel.setAttribute('aria-label','选择题号')
 panel.innerHTML='<div class="row"><strong>选择题号</strong><small class="right">已作答 '+list.filter(id=>answered(answers[id])).length+' / '+list.length+'</small></div><div class="numberGrid">'+
 list.map((id,i)=>{
  const done=answered(answers[id])
  return '<button data-c="jump:'+i+'" aria-label="第'+(i+1)+'题，'+(done?'已作答':'未作答')+'" class="'+(done?'done':'')+'"'+(i===qi?' aria-current="step"':'')+'>'+(i+1)+'</button>'
 }).join('')+'</div>'
 $('header').append(panel)
 $('#questionCount').setAttribute('aria-expanded','true')
 const current=panel.querySelector('[aria-current]')
 current.scrollIntoView({block:'nearest'})
 current.focus({preventScroll:true})
 }
 function practice(){
 page=review?'review':'practice'
 const list=review?run.ids.map(byId):linked(cards[idx]),q=list[qi],a=review?run.answers:state.draft
 const last=qi===list.length-1
 const count=(qi+1)+' / '+list.length
 const picker=list.length>1?'<button id="questionCount" data-c="numbers" aria-expanded="false" aria-label="选择题号，当前 '+count+'">'+count+'</button>':'　'+count
 draw((review?'复习检测':'随堂练习')+picker,
 '<article class="paper">'+tag(review?'本节自测':esc(q.fit))+'<p>'+esc(q.material)+'</p>'+q.images.map((v,i)=>image(v,'试题配图 '+(i+1))).join('')+
 '<p><strong>'+esc(q.prompt)+'</strong></p>'+
 (q.options.length?q.options.map((o,i)=>btn('pick:'+i,'<span>'+('ABCD'[i])+'</span>'+esc(o),'option'+(a[q.id]===i?' picked':''))).join(''):'<textarea maxlength="1500" placeholder="写下你的思路…" aria-label="作答">'+esc(a[q.id])+'</textarea>')+
 '<div class="note muted" id="hint">'+(answered(a[q.id])?'已记录作答':'可以跳过')+' · 本次不判分</div><details class="source"><summary>题目出处</summary><small>'+esc(q.source)+'</small></details></article>',
 (!review?btn('front','翻回知识','secondary'):'')+(qi?btn('prevQ','上一题'):'')+btn('nextQ',!last?'下一题':review?'查看报告':idx<cards.length-1?'下一张':'返回目录','primary grow'))
 const update=v=>{a[q.id]=v;if(!review)save();$('#hint').textContent=(answered(v)?'已记录作答':'可以跳过')+' · 本次不判分'}
 main.querySelectorAll('.option').forEach((b,i)=>b.onclick=()=>{update(i);main.querySelectorAll('.option').forEach((v,j)=>v.classList.toggle('picked',i===j))})
 if($('textarea'))$('textarea').oninput=e=>update(e.target.value)
 }
 function finish(){
 run.date=new Date().toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
 run.done=run.ids.filter(id=>answered(run.answers[id])).length
 state.reports.unshift(run);state.reports.length=Math.min(30,state.reports.length);save();run=null;show(0)
 }
 function show(i){
 page='report';report=state.reports[i]
 draw('本节复习记录','<div class="panel hero">'+tag(report.date)+'<h2>作答 '+report.done+' / '+report.ids.length+' 题</h2><small>涉及 '+new Set(report.ids.map(id=>byId(id).point)).size+' 个考点 · 本次仅记录作答，不计算正确率</small></div>'+
 report.ids.map((id,j)=>{let q=byId(id),v=report.answers[id]
 return '<details class="block"><summary>'+(j+1)+'. '+points[q.point]+'　'+(answered(v)?'已作答':'跳过')+'</summary><p>'+esc(q.prompt)+'</p><p>你的作答　'+(answered(v)?esc(q.options.length?'ABCD'[v]+' · '+q.options[v]:v):'—')+'</p><small>'+esc(q.source)+'</small>'+q.links.map(k=>btn('card:'+cards.findIndex(c=>c.id===k),'回看 '+k+' ›','link')).join('')+'</details>'}).join('')+'<small>仅保留最近 30 次复习。'+api.label+'。</small>',btn('toc','返回目录','secondary')+btn('setup','再练一次','primary grow'))
 }
 function back(){
 if($('#numbers'))return hideNumbers(true)
 if($('.zoom')){$('.zoom').remove();return}
 if(page==='shelf'){close();return}
 if(page==='toc')return shelf()
 if(page==='practice')return card(idx,true)
 if(page==='review'){
 if(qi){qi--;return practice()}
 if(!confirm('退出本轮复习？本轮作答不会保存。'))return
 run=null;return setup()}
 toc()
 }
 function click(e){
 const b=e.target.closest('[data-c]')
 if($('#numbers')&&!e.target.closest('#numbers,#questionCount')&&b?.dataset.c!=='back')hideNumbers()
 if(!b)return
 const [act,v]=b.dataset.c.split(':')
 switch(act){
 case 'numbers':toggleNumbers();break
 case 'jump':
  if(qi===+v)return hideNumbers(true)
  qi=+v;practice();$('#questionCount').focus({preventScroll:true});break
 case 'book':bindBook(+v);api.remember?.(pack.key);toc();break
 case 'settings':api.settings();break
 case 'agenda':api.agenda();break
 case 'leave':close();break
 case 'back':back();break
 case 'toc':toc();break
 case 'shelf':shelf();break
 case 'resume':card(Math.max(0,cards.findIndex(c=>c.id===state.last)));break
 case 'card':card(+v);break
 case 'prev':card(idx-1);break
 case 'next':idx+1<cards.length?card(idx+1):toc();break
 case 'flip':scroll=main.scrollTop;qi=0;practice();break
 case 'front':card(idx,true);break
 case 'setup':setup();break
 case 'size':size=+v;setup();break
 case 'start':start();break
 case 'report':show(+v);break
 case 'prevQ':qi--;practice();break
 case 'nextQ':if(++qi<(review?run.ids.length:linked(cards[idx]).length))practice();else if(review)finish();else idx+1<cards.length?card(idx+1):toc();break
 case 'zoom':{
 const layer=document.createElement('aside');layer.className='zoom';layer.innerHTML='<header>'+btn('back','收起')+btn('scale:0.66','缩小')+btn('scale:1.5','放大')+'</header><div></div>'
 layer.lastChild.append(b.querySelector('img').cloneNode());$('.shell').append(layer);layer.querySelector('button').focus();break}
 case 'scale':{const img=$('.zoom img');img.style.width=Math.max(100,Math.min(500,(parseFloat(img.style.width)||100)*Number(v)))+'%';break}
 }
 }
 const shell=$('.shell')
 shell.onclick=click
 shell.onchange=e=>{let input=e.target;if(input.dataset.point){if(input.checked)selected.add(input.dataset.point);else selected.delete(input.dataset.point);setup()}else if(input.id==='random')random=input.checked}
 let startXY
 shell.ontouchstart=e=>{startXY=page==='card'&&!$('.zoom')&&e.touches.length===1?e.touches[0]:null}
 shell.ontouchend=e=>{if(!startXY||e.touches.length)return;let dx=e.changedTouches[0].clientX-startXY.clientX,dy=e.changedTouches[0].clientY-startXY.clientY;startXY=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)){const j=idx+(dx<0?1:-1);if(cards[j])card(j)}}
 shelf()
 return {back,refresh,dispose(){clearInterval(interval);root.replaceChildren()}}
}
