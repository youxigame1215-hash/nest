function mountStudy(host,api,books,css){
 let pack,cards,questions,points,state,selected,sections,chapterTitles,current=0
 bindBook(Math.max(0,books.findIndex(book=>book.key===api.lastBook?.())))
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+'</style><div class="shell"><header></header><main></main><footer></footer></div>'
 const $=s=>root.querySelector(s),main=$('main'),foot=$('footer')
 const save=()=>api.write(pack.key,state), byId=id=>questions.find(q=>q.id===id)
 let page='shelf',idx=0,side=0,qi=0,review=false,run=null,report,scroll=0,returnPage='toc'
 let size=5,random=true,prioritize=false
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const btn=(act,label,cls='chip',off=false)=>'<button type="button" data-c="'+act+'" class="'+cls+'" '+(off?'disabled':'')+'>'+label+'</button>'
 const tag=s=>'<div class="tag">'+s+'</div>',meter=(n,d)=>'<div class="meter"><i style="width:'+100*n/d+'%"></i></div>'
 const linked=c=>questions.filter(q=>q.links.includes(c.id)),answered=x=>!!String(x??'').trim()
 const status=c=>{
  if(!state.seen.includes(c.id))return ''
  const list=linked(c)
  if(!list.length)return '已浏览'
  if(list.some(q=>gradable(q)&&state.grades?.[q.id]&&state.grades[q.id].last!==q.gradeKey))return '待订正'
  if(list.every(q=>gradable(q)&&state.grades?.[q.id]?.last===q.gradeKey))return '已完成'
  return list.every(q=>answered(state.draft[q.id]))?'已作答':'已浏览'
 }
 const image=(url,caption)=>'<button class="image" data-c="zoom"><img src="'+url+'" alt="'+esc(caption)+'"><small>'+esc(caption)+'　⊕ 放大</small></button>'
 function questionImage(q,url,i){
  const details=(q.imageDetails||[]).filter(d=>d.index===i)
  const photo=image(url,'试题配图 '+(i+1))
  if(!details.length)return photo
  return '<div class="figureDetail">'+photo+details.map(d=>
   '<button class="chip" data-c="detail" data-rect="'+esc(d.rect.join(','))+'">'+esc(d.label)+'</button>'
  ).join('')+'</div>'
 }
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
  ;({cards,questions,points,sections,chapterTitles}=pack)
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
  expanded=null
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
    '<h2>'+esc(pack.topic)+'</h2><div class="stats"><span>'+Object.keys(points).length+' 个主考点　·　'+questions.length+' 道练习</span><span>已浏览 '+countSeen(cards)+' / '+cards.length+' 张</span></div>'+
    meter(countSeen(cards),cards.length)+'<div class="actions">'+(last?btn('toc','目录','secondary')+btn('resume','继续学习 · 第 '+(cards.indexOf(last)+1)+' 张','primary grow'):btn('toc',openBook+'打开教材','primary grow'))+'</div>'+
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
 const shortId=id=>/^C[15]-/.test(id)?String(cards.filter(c=>c.point.slice(0,2)===('0'+id[1])).findIndex(c=>c.id===id)+1).padStart(2,'0'):id.replace(/^C[1-5]S[1-3]-/,'')
 const secOf=c=>c.point.slice(0,5)
 const sectionCards=id=>cards.filter(c=>secOf(c)===id)
 const countSeen=list=>list.filter(c=>state.seen.includes(c.id)).length
 const chapterNo=id=>'第'+'一二三四五'[Number(id.slice(0,2))-1]+'章'
 const scopeName=id=>id==='all'?'跨章':chapterNo(id)+(sections.find(s=>s[0]===id)?.[1]||'')
 const inScope=(point,id)=>id==='all'||point.startsWith(id)
 const activeChapters=()=>[...new Set(cards.map(c=>c.point.slice(0,2)))]
 let expanded=null,scope=''
 function latest(id){
  const n=state.reports.findIndex(r=>(r.scope||'03-02')===id)
  if(n<0)return ''
  const r=state.reports[n]
  return btn('report:'+n,'上次复习　'+esc(r.date)+' · 作答 '+r.done+'/'+r.ids.length+' ›','chip wide recent')
 }
 function toc(){
  page='toc'
  const open=expanded
  const rows=chapter=>sections.filter(([id])=>id.startsWith(chapter)&&sectionCards(id).length).map(([id,no,name])=>{
   const list=sectionCards(id),n=countSeen(list)
   const groups=Object.entries(points).filter(([k])=>k.startsWith(id)).map(([k,label])=>
    '<section class="unit"><h3>'+esc(label)+'</h3>'+list.filter(c=>c.point===k).map(c=>{
     const s=status(c)
     return btn('card:'+cards.indexOf(c),'<span class="mark">'+esc(shortId(c.id))+'</span><span class="grow '+(s?'seen':'')+'">'+esc(c.title)+'</span><small>'+(linked(c).length?s||linked(c).length+' 题':s||'阅读')+'</small>›','link')
    }).join('')+'</section>').join('')
   return '<details class="block lesson" data-id="'+id+'" '+(open===id?'open':'')+'><summary><small>'+no+'　·　已浏览 '+n+'/'+list.length+' 张'+(state.last&&list.some(c=>c.id===state.last)?'　·　上次阅读':'')+'</small><strong>'+name+'</strong></summary>'+
    latest(id)+btn('review:'+id,'复习'+no+' · '+questions.filter(q=>q.point.startsWith(id)).length+' 题','secondary wide recent',!questions.some(q=>q.point.startsWith(id)))+groups+'</details>'
  }).join('')
  const upcoming=i=>'<div class="upcoming">第'+'一二三四五'[i]+'章　'+chapterTitles[i]+'<small>待整理</small></div>'
  const chapters=activeChapters()
  const contents=chapterTitles.map((name,i)=>{
   const id=String(i+1).padStart(2,'0'),list=cards.filter(c=>c.point.startsWith(id))
   if(!list.length)return upcoming(i)
   const n=countSeen(list),total=questions.filter(q=>q.point.startsWith(id)).length
   return '<div class="panel hero">'+tag(chapterNo(id)+'　·　'+new Set(list.map(secOf)).size+' 节　·　'+total+' 道练习')+
    '<h2>'+esc(name)+'</h2>'+meter(n,list.length)+'<div class="row"><small>已浏览 '+n+' / '+list.length+' 张</small>'+
    btn('review:'+id,'整章复习','chip right',!total)+'</div>'+latest(id)+'</div>'+rows(id)
  }).join('')
  draw(esc(pack.title),contents+latest('all')+
   (state.reports.length?'<details class="block"><summary>复习记录（'+state.reports.length+'）</summary>'+state.reports.map((r,i)=>btn('report:'+i,scopeName(r.scope||'03-02')+' · '+esc(r.date)+' · 作答 '+r.done+' / '+r.ids.length+' ›','link')).join('')+'</details>':'')+
   '<small>'+esc(pack.source)+'<br>阅读卡可直接翻到下一张。未配标答的练习只记录作答与跳过。</small>',
   btn('backup','进度备份')+(state.last?btn('resume','继续学习','secondary'):'')+btn('review:'+(chapters.length>1?'all':chapters[0]),chapters.length>1?'跨章复习':'整章复习','primary grow',!questions.length))
  for(const el of main.querySelectorAll('.lesson'))el.ontoggle=()=>{
   if(!el.isConnected)return
   if(el.open){
    expanded=el.dataset.id
    for(const other of main.querySelectorAll('.lesson'))if(other!==el)other.open=false
    main.scrollTop=el.offsetTop-main.offsetTop-12
   }else if(expanded===el.dataset.id)expanded=null
  }
  if(expanded){
   const dest=main.querySelector('.lesson[open]')
   if(dest)main.scrollTop=Math.max(0,dest.offsetTop-main.offsetTop-12)
  }
 }
 function openReview(id){
  scope=id
  selected=new Set(Object.keys(points).filter(k=>inScope(k,scope)&&questions.some(q=>q.point===k)))
  setup()
 }
 function material(value){
  const lines=String(value||'').split('\n')
  const start=lines.findIndex(l=>l.includes('｜'))
  if(start<0)return '<p>'+esc(value)+'</p>'
  const cells=lines.slice(start).map((l,i)=>'<tr>'+l.split('｜').map(x=>i?'<td>'+esc(x)+'</td>':'<th>'+esc(x)+'</th>').join('')+'</tr>').join('')
  return '<p>'+esc(lines.slice(0,start).join('\n'))+'</p><div class="dataTable" tabindex="0"><table>'+cells+'</table></div>'
 }

 function diagram(id,n){
  if(!['C4S1-Q52','C4S3-03B'].includes(id))return ''
  const label=(x,y,str,fill='#2b4f49')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+fill+'">'+str+'</text>'
  const arrow=(x,y,x1,y1,color,width=3)=>{
   const angle=Math.atan2(y1-y,x1-x)*180/Math.PI,length=Math.hypot(x1-x,y1-y)
   return '<g transform="translate('+x+' '+y+') rotate('+angle+')" fill="'+color+'"><path stroke="'+color+'" stroke-width="'+width+'" d="M0 0H'+(length-7)+'"/><path transform="translate('+length+' 0)" d="M0 0 -11 -6 -11 6Z"/></g>'
  }
  let art='',alt=''
  if(id==='C4S1-Q52'){
   alt=n?'湖水沿洞里萨河向东南汇入湄公河':'湄公河水沿洞里萨河向西北流入洞里萨湖'
   art='<rect width="360" height="207" fill="#edf1df"/><path d="M229 -8Q218 39 265 75T286 143Q273 159 330 215M86 63Q136 101 174 98T289 139" fill="none" stroke="#70b2bf" stroke-width="'+(n?12:23)+'"/>'+
    '<ellipse cx="83" cy="61" rx="'+(n?44:69)+'" ry="'+(n?22:39)+'" transform="rotate(24 83 61)" fill="#89c7cd"/>'+
    label(81,66,'洞里萨湖','#143e45')+label(301,38,'湄公河')+label(196,77,'洞里萨河')+
    (n?arrow(134,91,252,113,'#903f28',4):arrow(252,113,134,91,'#75341f',4))+
    label(81,137,n?'退水 · 补给河流':'蓄水 · 湖面扩大')+label(183,185,n?'西北 → 东南':'西北 ← 东南')+arrow(333,120,333,82,'#355d53',2)+label(333,74,'北')
  }else{
   const target=[81,201,61][n],boundary=[108,128,102][n],west=[166,144,180][n],wind=[4,2,6][n]
   alt=['正常年，暖水偏西，东部上涌','厄尔尼诺，中东部偏暖，信风通常偏弱','拉尼娜，中东部偏冷，信风通常偏强'][n]
   art='<rect width="360" height="207" fill="#eef4f4"/><path fill="#64a9c4" d="M0 101H360V207H0Z"/>'+
     '<path fill="#eeae78" d="M0 101H360V'+boundary+' Q195 '+(n===1?142:120)+' 0 '+west+'Z"/>'+
     arrow(302,77,n===1?177:55,77,'#785036',wind)+label(195,64,['偏东信风','信风偏弱','信风偏强'][n])+
     arrow(target,n===1?45:61,target,13,'#357d75',wind)+label(target+46,30,'对流')+
     arrow(320,177,320,n===1?149:111,'#164765',wind)+label(259,171,n===1?'上涌弱':n===2?'上涌强':'冷水上涌','#123b4a')+
     label(51,125,'暖水','#703c29')+label(50,197,'西太平洋','#0e3848')+label(301,197,'东太平洋','#0e3848')
  }
  return '<svg viewBox="0 0 360 207" role="img" aria-label="'+esc(alt)+'" style="display:block;width:100%;font-size:15px;font-weight:600;border-radius:12px">'+art+'</svg><small>位置与强弱示意，未按比例绘制</small>'
 }
 function statePanel(c,b,n=0){
  const s=b.states[n]
  return '<div class="states" data-block="'+c.blocks.indexOf(b)+'"><div class="switches">'+b.states.map((v,i)=>'<button aria-pressed="'+(n===i)+'" data-c="state:'+i+'">'+esc(v.label)+'</button>').join('')+'</div><div aria-live="polite">'+
   (s.image?image(s.image,s.caption||s.label):diagram(c.id,n))+'<p>'+esc(s.text)+'</p></div></div>'
 }
 function renderBlocks(c){
  let html=''
  for(let i=0;i<c.blocks.length;i++){
   const first=c.blocks[i]
   if(first.states){html+=statePanel(c,first);continue}
   if(!first.image||!c.blocks[i+1]?.image){html+=renderBlock(first,c.title);continue}
   let figures=renderBlock(first,c.title)
   while(c.blocks[i+1]?.image)figures+=renderBlock(c.blocks[++i],c.title)
   html+='<div class="gallery"><button class="chip" data-c="compare" aria-pressed="false">并排对照</button><div>'+figures+'</div></div>'
  }
  return html
 }
 function renderBlock(b,title){
  if(b.image)return image(b.image,b.caption||title)
  if(b.pair)return '<div class="comparison">'+b.pair.map(x=>image(x.image,x.caption||title)).join('')+'</div>'
  if(b.steps)return '<ol class="steps">'+b.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'
  if(b.headers)return '<div class="dataTable compareTable" tabindex="0"><table><thead><tr>'+b.headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.map(row=>'<tr>'+row.map((x,i)=>i?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>'
  return '<p>'+esc(b.text)+'</p>'
 }
 function card(i,keep=false){
 idx=i;page='card';side=0;review=false
 const c=cards[i]
 expanded=secOf(c)
 if(!state.seen.includes(c.id))state.seen.push(c.id)
 state.last=c.id;save()
 draw('知识卡片　'+(i+1)+' / '+cards.length,meter(i+1,cards.length)+'<article class="paper">'+tag(esc(scopeName(secOf(c))+'　·　'+c.id+'　·　'+points[c.point]))+'<h2>'+esc(c.title)+'</h2><p>'+esc(c.ask)+'</p><p class="summary">'+esc(c.summary)+'</p>'+
 renderBlocks(c)+
 '<details class="source"><summary>教师设问与资料出处</summary><small>'+(c.teacher?'原设问　'+esc(c.teacher)+'<br>':'')+esc(c.source)+'<br>'+esc(c.pages)+c.blocks.flatMap(b=>b.pair||b.states||[b]).filter(b=>b.origin).map(b=>'<br>配图　'+esc(b.origin)).join('')+'<br>卡片文字根据以上资料整理。</small></details></article>',
 btn('prev','上一张','chip',!i)+(linked(c).length?btn('flip','翻面做题 · '+linked(c).length,'primary grow'):'<span class="readOnly">阅读卡 · 暂无题</span>')+btn('next',i===cards.length-1?'回目录':cards[i+1].point.slice(0,2)!==c.point.slice(0,2)?'下一章':secOf(cards[i+1])!==secOf(c)?'下一节':'下一张',linked(c).length?'chip':'primary'))
 if(keep)main.scrollTop=scroll
 }
 function setup(){
 const pageBeforeSetup=page
 page='setup'
 const pos=pageBeforeSetup==='setup'?main.scrollTop:0
 const pool=questions.filter(q=>selected.has(q.point))
 const available=Object.entries(points).filter(([k])=>inScope(k,scope)&&questions.some(q=>q.point===k))
 const chapterChoices=scope!=='all'?'':'<div class="chapterChoices">'+activeChapters().map(id=>{
  const keys=available.filter(([k])=>k.startsWith(id)).map(([k])=>k),all=keys.length&&keys.every(k=>selected.has(k))
  return btn('selectChap:'+id,(all?'✓ ':'')+chapterNo(id),all?'primary':'chip',!keys.length)
 }).join('')+'</div>'
 draw('复习检测','<h2>今天练哪些考点？</h2><p class="muted">'+scopeName(scope)+' · 先选考点，再从每个考点抽题。同一轮不重复出题。</p><div class="panel">'+chapterChoices+available.map(([id,p],i)=>(available[i-1]?.[0].slice(0,5)===id.slice(0,5)?'':'<h3 class="practiceGroup">'+scopeName(id.slice(0,5))+'</h3>')+'<label><input type="checkbox" data-point="'+id+'" '+(selected.has(id)?'checked':'')+'>'+esc(p)+'<small class="right">'+questions.filter(q=>q.point===id).length+' 题</small></label>').join('')+'</div><div class="panel"><h3>本轮题量</h3><div class="counts">'+[3,5,Infinity].map(n=>btn('size:'+n,n===Infinity?'全部':n+' 题',n===size?'primary':'chip')).join('')+'</div><label><input type="checkbox" id="random" '+(random?'checked':'')+'>随机抽取</label>'+(pool.some(gradable)?'<label><input type="checkbox" id="retryFirst" '+(prioritize?'checked':'')+'>优先复习错题</label><small>先抽有过首答错误的考点，仍可同时随机抽取。</small>':'<small>未收录标答的试题仅记录作答。</small>')+'</div>',btn('start','开始复习 · '+Math.min(size,pool.length)+' 题','primary grow',!pool.length))
 main.scrollTop=pos
 }
 function shuffle(list){if(random)for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
 function start(){
 const pools=Object.keys(points).filter(id=>selected.has(id)).map(id=>shuffle(questions.filter(q=>q.point===id)))
 const missed=q=>gradable(q)&&[state,...state.reports].some(r=>r.grades?.[q.id]&&r.grades[q.id].first!==q.gradeKey)
 const prefer=(a,b)=>Number(missed(b))-Number(missed(a))
 if(prioritize)for(const p of pools)p.sort(prefer)
 const ids=[]
 while(pools.some(p=>p.length)&&ids.length<size){
  const round=shuffle(pools.filter(p=>p.length))
  if(prioritize)round.sort((a,b)=>prefer(a[0],b[0]))
  for(const p of round)if(ids.length<size)ids.push(p.shift().id)
 }
 run={ids,answers:{},scope};qi=0;review=true;practice()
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
 function gradable(q){
  return !!q&&Number.isInteger(q.gradeKey)&&q.gradeKey>=0&&q.gradeKey<q.options.length&&typeof q.explanation==='string'&&!!q.explanation.trim()
 }
 function gradeText(q,record){
  const correct=record.last===q.gradeKey
  return '<div class="result'+(correct?'':' retry')+'" role="status"><b>'+(correct?(record.first===q.gradeKey?'回答正确':'已订正'):'回答有误')+'　·　正确选项 '+String.fromCharCode(65+q.gradeKey)+'</b>'+
   '<p>解析　'+esc(q.explanation)+'</p><small>首次选择 '+String.fromCharCode(65+record.first)+'　·　已提交 '+record.count+' 次</small></div>'
 }
 function gradePanel(q,answers){
  const data=review?run:state
  data.grades??={}
  const hint=$('#hint'),buttons=[...main.querySelectorAll('.option')]
  let pick=null
  function paint(editing=false){
   const record=data.grades[q.id],locked=!!record&&!editing
   buttons.forEach((button,i)=>{
    button.disabled=locked
    button.classList.toggle('picked',locked?record.last===i:pick===i)
    button.onclick=()=>{pick=i;paint(true)}
   })
   if(locked){
    hint.innerHTML=gradeText(q,record)+(record.last!==q.gradeKey?btn('retry','重新作答','secondary wide'):'')
    const again=hint.querySelector('button')
    if(again)again.onclick=()=>{pick=null;paint(true);buttons[0].focus()}
   }else{
    hint.innerHTML=btn('submit',record?'提交订正':'提交答案','primary wide',pick===null)+'<small>提交后显示解析，未提交的选择不计入作答。</small>'
    hint.querySelector('button').onclick=()=>{
     if(pick===null)return
     answers[q.id]=pick
     data.grades[q.id]={first:record?.first??pick,last:pick,count:(record?.count||0)+1}
     if(!review)save()
     paint()
     hint.scrollIntoView({block:'nearest'})
    }
   }
  }
  paint()
 }
 function statistics(r){
  const scored=r.ids.filter(id=>gradable(byId(id))&&r.grades?.[id])
  if(!scored.length)return ''
  const wrong=scored.filter(id=>r.grades[id].first!==byId(id).gradeKey)
  const fixed=wrong.filter(id=>r.grades[id].last===byId(id).gradeKey)
  function rate(label,n,total){
   return '<div class="rate"><div class="row">'+label+'<strong class="right">'+(total?Math.round(n*100/total)+'%':'无须订正')+'</strong></div>'+
    (total?meter(n,total)+'<small>'+n+' / '+total+' 题</small>':'')+'</div>'
  }
  return '<section class="panel">'+rate('首次正确率',scored.length-wrong.length,scored.length)+rate('订正完成率',fixed.length,wrong.length)+
   '<small>首次答错 '+wrong.length+' 题，仍需订正 '+(wrong.length-fixed.length)+' 题。未判分与跳过的题不计入。</small></section>'
 }
 function verifyGrades(raw,answers,valid){
  const grades={}
  if(raw===undefined)return grades
  valid(raw&&typeof raw==='object'&&!Array.isArray(raw))
  for(const [id,r] of Object.entries(raw)){
   const q=byId(id)
   valid(gradable(q)&&r&&Number.isInteger(r.first)&&r.first>=0&&r.first<q.options.length&&Number.isInteger(r.last)&&r.last===answers[id]&&Number.isSafeInteger(r.count)&&r.count>0)
   valid(r.count===1?r.first===r.last:r.first!==q.gradeKey)
   grades[id]={first:r.first,last:r.last,count:r.count}
  }
  return grades
 }
 function practice(){
 page=review?'review':'practice'
 const list=review?run.ids.map(byId):linked(cards[idx]),q=list[qi],a=review?run.answers:state.draft
 const last=qi===list.length-1
 const count=(qi+1)+' / '+list.length
 const picker=list.length>1?'<button id="questionCount" data-c="numbers" aria-expanded="false" aria-label="选择题号，当前 '+count+'">'+count+'</button>':'　'+count
 draw((pack.isDemo?'模拟 · ':'')+(review?'复习检测':'随堂练习')+picker,
 '<article class="paper">'+tag(review?scopeName(scope)+'自测':esc(q.fit))+material(q.material)+q.images.map((v,i)=>questionImage(q,v,i)).join('')+
 '<p><strong>'+esc(q.prompt)+'</strong></p>'+
 (q.options.length?q.options.map((o,i)=>btn('pick:'+i,'<span>'+String.fromCharCode(65+i)+'</span>'+esc(o),'option'+(a[q.id]===i?' picked':''))).join(''):'<textarea maxlength="1500" placeholder="写下你的思路…" aria-label="作答">'+esc(a[q.id])+'</textarea>')+
 '<div class="note muted" id="hint">'+(answered(a[q.id])?'已记录作答':'可以跳过')+' · 本次不判分</div><details class="source"><summary>题目出处</summary><small>'+esc(q.source)+'</small></details></article>',
 (!review?btn('front','翻回知识','secondary'):'')+(qi?btn('prevQ','上一题'):'')+btn('nextQ',!last?'下一题':review?'查看报告':idx<cards.length-1?(cards[idx].point.slice(0,2)!==cards[idx+1].point.slice(0,2)?'下一章':secOf(cards[idx])!==secOf(cards[idx+1])?'下一节':'下一张'):'返回目录','primary grow'))
 if(gradable(q)){gradePanel(q,a);return}
 const update=v=>{a[q.id]=v;if(!review)save();$('#hint').textContent=(answered(v)?'已记录作答':'可以跳过')+' · 本次不判分'}
 main.querySelectorAll('.option').forEach((b,i)=>b.onclick=()=>{update(i);main.querySelectorAll('.option').forEach((v,j)=>v.classList.toggle('picked',i===j))})
 if($('textarea'))$('textarea').oninput=e=>update(e.target.value)
 }
 function finish(){
 run.date=new Date().toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
 run.done=run.ids.filter(id=>answered(run.answers[id])).length
 if(scope.length!==5)expanded=null
 state.reports.unshift(run);state.reports.length=Math.min(30,state.reports.length);save();run=null;show(0)
 }
 function show(i){
 page='report';report=state.reports[i]
 scope=report.scope||'03-02'
 expanded=scope.length===5?scope:null
 draw(scopeName(scope)+'复习记录','<div class="panel hero">'+tag(esc(report.date))+'<h2>作答 '+report.done+' / '+report.ids.length+' 题</h2><small>涉及 '+new Set(report.ids.map(id=>byId(id).point)).size+' 个考点'+(statistics(report)?'':' · 本次仅记录作答，不计算正确率')+'</small></div>'+statistics(report)+
 report.ids.map((id,j)=>{let q=byId(id),v=report.answers[id]
 return '<details class="block"><summary>'+ (j+1)+'. '+esc(points[q.point])+'　'+(answered(v)?'已作答':'跳过')+'</summary><p>'+esc(q.prompt)+'</p><p>你的作答　'+(answered(v)?esc(q.options.length?String.fromCharCode(65+v)+' · '+q.options[v]:v):'—')+'</p>'+(gradable(q)&&report.grades?.[id]?gradeText(q,report.grades[id]):'')+'<small>'+esc(q.source)+'</small>'+q.links.map(k=>btn('card:'+cards.findIndex(c=>c.id===k),'回看 '+k+' ›','link')).join('')+'</details>'}).join('')+'<small>仅保留最近 30 次复习。'+api.label+'。</small>',btn('toc','返回目录','secondary')+btn('setup','再练一次','primary grow'))
 }
// Backup files never include the account, activity diary or course assets.
 let pendingImport=null
 function backup(note=''){
  page='backup'
  pendingImport=null
  draw('进度备份','<div class="panel hero">'+tag(esc(pack.volume))+'<h2>'+esc(pack.title)+'</h2><small>浏览 '+countSeen(cards)+' 张　·　随堂作答 '+questions.filter(q=>answered(state.draft[q.id])).length+' 题　·　复习 '+state.reports.length+' 次</small></div>'+
   '<div class="paper"><h3>带走学习记录</h3><p>导出本册的阅读位置、随堂作答和最近 30 次复习记录。文件含你的作答内容，请妥善保管。</p>'+
   btn('export','导出进度文件','primary wide')+'<p class="muted">'+esc(api.label)+'</p></div>'+
   '<div class="paper"><h3>从文件恢复</h3><p>选择本册的 JSON 备份，预览后再合并。同一道题已有作答时保留当前答案。</p>'+
   '<input type="file" accept=".json,application/json" hidden id="pickBackup">'+btn('import','选择备份文件','secondary wide')+
   '<div id="importNote" role="status">'+esc(note)+'</div></div>',btn('toc','返回目录','chip grow'))
  $('#pickBackup').onchange=previewImport
 }
 function exportProgress(){
  const blob=new Blob([JSON.stringify({format:'NEST.study',version:1,book:pack.key,created:new Date().toISOString(),progress:state})],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='NEST-'+pack.key+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
  root.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function mergeProgress(file){
  const requireValid=ok=>{if(!ok)throw new Error('文件格式或内容与当前教材不匹配，未修改进度。')}
  const isObject=x=>x&&typeof x==='object'&&!Array.isArray(x)
  requireValid(file?.format==='NEST.study'&&file.version===1&&file.book===pack.key)
  const v=file.progress
  const cardIds=new Set(cards.map(c=>c.id))
  requireValid(Array.isArray(v?.seen)&&v.seen.every(id=>cardIds.has(id))&&(v.last===null||v.seen.includes(v.last)))
  const decode=(source,allowed)=>{
   requireValid(isObject(source))
   const out={}
   for(const [id,value] of Object.entries(source)){
    const q=byId(id)
    requireValid(q&&(!allowed||allowed.includes(id)))
    requireValid(q.options.length?Number.isInteger(value)&&value>=0&&value<q.options.length:typeof value==='string'&&value.length<=1500)
    if(answered(value))out[id]=value
   }
   return out
  }
  const draft=decode(v.draft)
  const grades=verifyGrades(v.grades,draft,requireValid)
  for(const [id,value] of Object.entries(state.draft))if(answered(value))delete grades[id]
  Object.assign(grades,state.grades||{})
  let conflicts=0,added=0
  for(const id of Object.keys(draft)){
   if(!answered(state.draft[id]))added++
   else if(state.draft[id]!==draft[id])conflicts++
  }
  for(const [id,value] of Object.entries(state.draft))if(answered(value))draft[id]=value
  requireValid(Array.isArray(v.reports)&&v.reports.length<=30)
  const reports=state.reports.slice()
  const signature=r=>JSON.stringify([r.scope||'03-02',r.date,r.ids.map(id=>[id,answered(r.answers[id])?r.answers[id]:'',r.grades?.[id]||null])])
  const known=new Set(reports.map(signature))
  let omitted=0
  for(const r of v.reports){
   const key=r?.scope??'03-02'
   requireValid(typeof key==='string'&&(key==='all'||/^[0-9]{2}(-[0-9]{2})?$/.test(key)))
   requireValid(typeof r?.date==='string'&&r.date.length<=64&&Array.isArray(r.ids)&&r.ids.length&&r.ids.length<=questions.length)
   requireValid(new Set(r.ids).size===r.ids.length&&r.ids.every(id=>byId(id)&&inScope(byId(id).point,key)))
   const answers=decode(r.answers,r.ids)
   const item={scope:key,ids:r.ids,date:r.date,answers,done:Object.keys(answers).length}
   if(r.grades!==undefined)item.grades=verifyGrades(r.grades,answers,requireValid)
   const sig=signature(item)
   if(known.has(sig))continue
   known.add(sig)
   if(reports.length<30)reports.push(item);else omitted++
  }
  const seen=[...new Set([...state.seen,...v.seen])]
  return {data:{seen,draft,...(Object.keys(grades).length?{grades}:{}),reports,last:state.last||v.last},added,conflicts,omitted}
 }
 async function previewImport(e){
  const input=e.target,file=input.files[0],notice=$('#importNote')
  if(!file)return
  input.value='';pendingImport=null;notice.textContent='正在核对备份…'
  const trigger=$('[data-c="import"]');trigger.disabled=true
  try{
   if(file.size>8*1024*1024)throw new Error()
   const data=JSON.parse(await file.text())
   if(!input.isConnected)return
   const result=mergeProgress(data)
   pendingImport=result.data
   notice.innerHTML='<h3>合并预览</h3><p>新增浏览 '+(pendingImport.seen.length-state.seen.length)+' 张、作答 '+result.added+' 题、复习 '+(pendingImport.reports.length-state.reports.length)+' 次。</p>'+
    (result.conflicts?'<p>有 '+result.conflicts+' 道题的答案不同，将保留本机作答。</p>':'')+
    (result.omitted?'<p>已达 30 次记录上限，将跳过备份中 '+result.omitted+' 次复习。</p>':'')+
    '<small>保留本机阅读位置，原有复习记录排在前面。</small><div class="row">'+btn('backup','取消')+btn('merge','确认合并','primary grow')+'</div>'
  }catch{notice.textContent='无法导入。请确认文件来自本册，且所含章节已收录。当前记录未改动。'}
  finally{trigger.disabled=false;notice.scrollIntoView({block:'nearest'})}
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
 case 'backup':backup();break
 case 'export':exportProgress();break
 case 'import':$('#pickBackup').click();break
 case 'merge':if(pendingImport){state=pendingImport;save();backup('进度已合并，可返回目录继续学习。')}break
 case 'numbers':toggleNumbers();break
 case 'jump':
  if(qi===+v)return hideNumbers(true)
  qi=+v;practice();$('#questionCount').focus({preventScroll:true});break
 case 'book':expanded=null;bindBook(+v);api.remember?.(pack.key);toc();break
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
 case 'flip':if(!linked(cards[idx]).length)return;scroll=main.scrollTop;qi=0;practice();break
 case 'front':card(idx,true);break
 case 'review':openReview(v);break
 case 'setup':openReview(scope);break
 case 'selectChap':{
  const keys=Object.keys(points).filter(k=>k.startsWith(v)&&questions.some(q=>q.point===k))
  const all=keys.every(k=>selected.has(k))
  for(const key of keys)all?selected.delete(key):selected.add(key)
  setup();break
 }
 case 'size':size=+v;setup();break
 case 'start':start();break
 case 'report':show(+v);break
 case 'prevQ':qi--;practice();break
 case 'nextQ':if(++qi<(review?run.ids.length:linked(cards[idx]).length))practice();else if(review)finish();else idx+1<cards.length?card(idx+1):toc();break
 case 'state':{
  const panel=b.closest('.states'),block=cards[idx].blocks[+panel.dataset.block],parent=panel.parentNode
  panel.outerHTML=statePanel(cards[idx],block,+v)
  parent.querySelector('[data-block="'+cards[idx].blocks.indexOf(block)+'"] [aria-pressed="true"]').focus({preventScroll:true})
  break
 }
 case 'compare':{
  const enabled=b.nextElementSibling.classList.toggle('comparison')
  b.setAttribute('aria-pressed',String(enabled))
  b.textContent=enabled?'逐图阅读':'并排对照'
  break
 }
 case 'detail':
 case 'zoom':{
 const source=act==='detail'?b.closest('.figureDetail').querySelector('img'):b.querySelector('img')
 const enlarged=source.cloneNode()
 if(act==='detail'&&source.naturalWidth){
  const [x,y,w,h]=b.dataset.rect.split(',').map(Number)
  if([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=source.naturalWidth&&y+h<=source.naturalHeight){
   const crop=document.createElement('canvas')
   crop.width=w;crop.height=h
   crop.getContext('2d').drawImage(source,x,y,w,h,0,0,w,h)
   enlarged.src=crop.toDataURL()
   enlarged.alt=b.textContent
  }
 }
 const layer=document.createElement('aside');layer.className='zoom';layer.innerHTML='<header>'+btn('back','收起')+btn('scale:0.66','缩小')+btn('scale:1.5','放大')+'</header><div></div>'
 layer.lastChild.append(enlarged);$('.shell').append(layer);layer.querySelector('button').focus();break}
 case 'scale':{const img=$('.zoom img');img.style.width=Math.max(100,Math.min(500,(parseFloat(img.style.width)||100)*Number(v)))+'%';break}
 }
 }
 const shell=$('.shell')
 shell.onclick=click
 shell.onchange=e=>{let input=e.target;if(input.dataset.point){if(input.checked)selected.add(input.dataset.point);else selected.delete(input.dataset.point);setup()}else if(input.id==='random')random=input.checked;else if(input.id==='retryFirst')prioritize=input.checked}
 let startXY
 shell.ontouchstart=e=>{startXY=!e.target.closest('.dataTable,.switches')&&page==='card'&&!$('.zoom')&&e.touches.length===1?e.touches[0]:null}
 shell.ontouchend=e=>{if(!startXY||e.touches.length)return;let dx=e.changedTouches[0].clientX-startXY.clientX,dy=e.changedTouches[0].clientY-startXY.clientY;startXY=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)){const j=idx+(dx<0?1:-1);if(cards[j])card(j)}}
 shelf()
 return {back,refresh,dispose(){clearInterval(interval);root.replaceChildren()}}
}
