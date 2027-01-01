function mountStudy(host,api,books,css){
 let pack,cards,questions,points,state,selected,sections,chapterTitles,current=0
 bindBook(Math.max(0,books.findIndex(book=>book.key===api.lastBook?.())))
 const root=host.shadowRoot||host.attachShadow({mode:'open'})
 root.innerHTML='<style>'+css+'</style><div class="shell"><header></header><main></main><footer></footer></div>'
 const $=s=>root.querySelector(s),main=$('main'),foot=$('footer')
 const save=()=>api.write(pack.key,state), byId=id=>questions.find(q=>q.id===id)||questions.find(q=>q.previous?.id===id)?.previous
 let page='shelf',idx=0,side=0,qi=0,review=false,run=null,report,scroll=0,returnPage='toc'
 let size=5,random=true,prioritize=false,onlyWrong=false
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
  if(list.some(q=>gradable(q)&&!state.grades?.[q.id]&&answered(state.draft[q.id])))return '待提交'
  return list.every(q=>answered(state.draft[q.id]))?'已作答':'已浏览'
 }
 const image=(url,caption)=>'<button class="image" data-c="zoom"><img src="'+url+'" alt="'+esc(caption)+'"><small>'+esc(caption)+'　⊕ 放大</small></button>'
 function questionImage(q,url,i){
  const details=(q.imageDetails||[]).filter(d=>d.index===i)
  const photo=image(url,q.imageLabels?.[i]||'试题配图 '+(i+1))
  if(i===q.supplementIndex)return '<details class="frontExtra routeMap"><summary>查看两地位置与迁徙路线</summary>'+photo+'</details>'
  if(!details.length)return photo
  return '<div class="figureDetail">'+photo+details.map(d=>
   '<button class="chip" data-c="detail" data-rect="'+esc(d.rect.join(','))+'">'+esc(d.label)+'</button>'
  ).join('')+'</div>'
 }
 function draw(title,html,bottom='',back='back'){
 stopRiver?.();stopRiver=null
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
 // 旧进度中的两张卡在目录和续读时合并，保留题号、原作答和历次报告。
 function normalizeCards(progress){
  if(!Array.isArray(progress?.seen))return progress
  const aliases=new Map(cards.flatMap(c=>(c.legacyIds||[]).map(old=>[old,c.id])))
  if(!aliases.size)return progress
  const currentId=id=>aliases.get(id)??id
  return {...progress,seen:[...new Set(progress.seen.map(currentId))],last:currentId(progress.last)}
 }
 function bindBook(i){
  current=i
  pack=books[i]
  ;({cards,questions,points,sections,chapterTitles}=pack)
  state=normalizeCards(api.read(pack.key))||{seen:[],draft:{},reports:[],last:null}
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
  const {scored,wrong,fixed}=tally(r)
  const detail=scored?'<small>首次正确 '+Math.round(100*(scored-wrong)/scored)+'%　'+(wrong?'订正 '+fixed+'/'+wrong:'无须订正')+'</small>':''
  return btn('report:'+n,'上次复习　'+esc(r.date)+' · 作答 '+r.done+'/'+r.ids.length+' ›'+detail,'chip wide recent')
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
   '<small>'+esc(pack.source)+'<br>阅读卡可直接翻到下一张。文字题可展开参考答案自行核对，不计入正确率。</small>',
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
  scope=id;onlyWrong=false
  selected=new Set(Object.keys(points).filter(k=>inScope(k,scope)&&questions.some(q=>q.point===k)))
  setup()
 }
 function questionContext(q){
  const [intro,hint]=String(q.material||'').split('\n【知识提示】')
  const note=hint?'<aside class="summary studyHint"><b>知识提示'+(q.hintTopic?' · '+esc(q.hintTopic):'')+'</b>'+esc(hint)+'</aside>':''
  const grid=q.materialTable?'<div class="questionGrid">'+renderBlock(q.materialTable,'')+'</div>':''
  return material(intro)+note+q.images.map((v,i)=>questionImage(q,v,i)).join('')+grid
 }
 function material(value){
  const lines=String(value||'').split('\n')
  const start=lines.findIndex(l=>l.includes('｜'))
  if(start<0)return '<p>'+esc(value)+'</p>'
  const cells=lines.slice(start).map((l,i)=>'<tr>'+l.split('｜').map(x=>i?'<td>'+esc(x)+'</td>':'<th>'+esc(x)+'</th>').join('')+'</tr>').join('')
  return '<p>'+esc(lines.slice(0,start).join('\n'))+'</p><div class="dataTable" tabindex="0"><table>'+cells+'</table></div>'
 }

 // Cross section, dipping right. The same marker bed is offset along one fault plane.
 function faultDiagram(reverse){
  const left=reverse?129:81, right=210-left
  const planeX=y=>180+(y-105)/2
  const bed=(outer,y,h,fill)=>{
   const a=planeX(y),b=planeX(y+h)
   return '<path d="M'+outer+' '+y+'H'+a+'L'+b+' '+(y+h)+'H'+outer+'Z" fill="'+fill+'"/>'
  }
  function block(outer,y){
   return bed(outer,10,y-22,'#efe3c4')+bed(outer,y-12,24,'#e9a16a')+
    bed(outer,y+12,183-y,'#bdd9ce')
  }
  function motion(x,up){
   return '<g transform="translate('+x+' 105) rotate('+(up?153.435:-26.565)+')" fill="#254d47">'+
    '<path d="M-2.5 -35H2.5V18H10L0 36 -10 18H-2.5Z" stroke="#fffaf0" stroke-width="1"/></g>'
  }
  const label=(x,y,s,size=17)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+s+'</text>'
  const leftText=reverse?'相对下降':'相对上升',rightText=reverse?'相对上升':'相对下降'
  const planeLabel='<g fill="#604229" stroke="#604229"><path d="M'+planeX(37)+' 37H166" stroke-width="2"/>'+
   '<circle cx="'+planeX(37)+'" cy="37" r="3.5"/><rect x="166" y="21" width="76" height="32" rx="6" fill="#fffaf0" stroke-width="1.4"/>'+
   '<g stroke="none">'+label(204,44,'断裂面',19)+'</g></g>'
  const alt='中间的斜线表示断裂面，向右下方倾斜。左侧为下盘，'+leftText+'。右侧为上盘，'+rightText+'。'
  const art=block(0,left)+block(360,right)+'<path d="M132.5 10L225 195" stroke="#483d32" stroke-width="3"/>'+
   planeLabel+motion(145,!reverse)+motion(215,reverse)+label(56,46,'下盘',21)+label(304,46,'上盘',21)+
   label(56,left+6,'标志层',16)+label(304,right+6,'标志层',16)+label(56,178,leftText)+label(304,178,rightText)
  return '<svg viewBox="0 10 360 185" role="img" aria-label="'+esc(alt)+'" style="width:100%;max-width:460px;margin:auto;display:block;border-radius:12px" text-anchor="middle" fill="#233d37" font-weight="600">'+art+'</svg><small>橙色带为同一标志层，箭头表示相对运动方向</small>'
 }
 // Read across the strike on a schematic map, or compare the five dated survey points.
 function foldDiagram(survey){
  const tones=['#b7d8d1','#e6dfba','#f5c8a3']
  const caption=survey?'调查点按 A 到 E 的顺序排列':'平面地质示意图 · 图例按地层由老到新排列'
  const alt=survey?'A、E最晚，B、D次之，C最早，核部老、两翼新。':'从左到右依次为志留纪、泥盆纪、石炭纪、泥盆纪、志留纪，核部新、两翼老。'
  const centers=[40,108,180,252,320]
  const txt=(x,y,s,size=18)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+s+'</text>'
  const box=(x,y,w,h,r,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
  let art=box(0,0,360,206,13,'#f6f5ed')
  if(survey){
   art+=txt(180,30,'沿 A—E 线调查岩层形成时间',18)
   art+='<path d="M40 91H320" stroke="#56766a" stroke-width="2"/>'
   const ages=['最晚','次之','最早','次之','最晚']
   centers.forEach((x,i)=>{
    art+=txt(x,72,'ABCDE'[i],21)+'<circle cx="'+x+'" cy="91" r="5" fill="#294f46"/>'
    art+=box(x-29,110,58,38,7,tones[Math.abs(i-2)])+txt(x,136,ages[i])
   })
  }else{
   // The map is an idealized fold. Its boundaries are independent of the exam artwork.
   const keys=['S','D','C']
   ;['志留纪','泥盆纪','石炭纪'].forEach((s,i)=>{
    art+=box(8+118*i,7,108,34,7,tones[i])+txt(62+118*i,30,keys[i]+' '+s,17)
   })
   art+=txt(24,65,'老',16)+txt(336,65,'新',16)
   art+='<path d="M43 59H317l-8-5m8 5-8 5" fill="none" stroke="#58756b" stroke-width="2"/>'
   art+=box(8,77,344,79,7,tones[0])
   art+='<path d="M73 77C67 109 83 122 72 156H288C298 129 274 103 287 77Z" fill="'+tones[1]+'" stroke="#967c51"/>'+
    '<path d="M141 77C130 104 159 126 142 156H218C236 125 201 100 219 77Z" fill="'+tones[2]+'" stroke="#a46b48"/>'
   centers.forEach((x,i)=>{art+=txt(x,113,keys[2-Math.abs(i-2)],21)})
   art+='<path d="M22 133H337l-8-5m8 5-8 5" fill="none" stroke="#274e45" stroke-width="2"/>'
  }
  art+='<path d="M12 163v5h123v-5m12 0v5h66v-5m12 0v5h123v-5" stroke="#668076" stroke-width="1.5" fill="none"/>'
  art+=txt(74,193,'一翼',17)+txt(180,193,'核部',17)+txt(286,193,'另一翼',17)
  return '<svg viewBox="0 0 360 206" role="img" aria-label="'+esc(alt)+'" style="width:100%;display:block;max-width:460px;margin:auto" fill="#243f39" text-anchor="middle" font-weight="600">'+art+'</svg><small>'+esc(caption)+'</small>'
 }
 function diagram(id,n){
  if(id==='Q35')return airColumn(n)
  if(id==='C2S2-05')return faultDiagram(n)
  if(id==='C2S2-02')return foldDiagram(n)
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
 // 上方的地面图和下方教材剖面都采用左冷、右暖。锋线符号随主动推进方切换。
 function frontMap(warm){
  const color=warm?'#c93936':'#1664b3',type=warm?'暖锋':'冷锋'
  const mark=warm?'M180 -12 a12 12 0 0 0 0 24Z':'M180 -12L201 0 180 12Z'
  const symbols=[58,98,138,178].map(y=>'<path fill="'+color+'" transform="translate(0 '+y+')" d="'+mark+'"/>').join('')
  const active=warm?'暖气团向左推进':'冷气团向右推进'
  const rain=warm?'锋前':'锋后及锋线附近'
  const start=warm?43:105
  const title=type+' · '+active+'，雨区多在'+rain
  const chart='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="508" viewBox="0 0 360 254" font-family="Microsoft YaHei,PingFang SC,sans-serif" text-anchor="middle">'+
   '<rect width="360" height="254" rx="12" fill="#f6f7f1"/>'+
   '<g font-size="17" font-weight="bold"><text x="62" y="26" fill="#365c52">地面天气图</text><text x="267" y="26" fill="'+color+'">'+active+'</text></g>'+
   '<path fill="#dbedfd" d="M0 38H180V200H0Z"/><path fill="#ffe5d5" d="M180 38H360V200H180Z"/>'+
   '<g font-size="22" font-weight="bold"><text x="80" y="88" fill="#195c96">冷气团</text><text x="280" y="88" fill="#a1342c">暖气团</text></g>'+
   '<path fill="'+color+'" d="'+(warm?'M322 109H250V99L226 116L250 133V123H322Z':'M38 109H110V99L134 116L110 133V123H38Z')+'"/>'+
   '<path stroke="'+color+'" stroke-width="4" d="M180 38V200"/>'+symbols+
   '<g font-size="18" fill="#3e4d52"><text x="80" y="159">'+(warm?'锋前':'锋后')+'</text><text x="280" y="159">'+(warm?'锋后':'锋前')+'</text></g>'+
   '<path fill="#206f83" opacity=".18" d="M'+start+' 174H178V200H'+start+'Z"/>'+
   '<path stroke="#2b7080" stroke-width="2" d="M'+start+' 202v7H178v-7" fill="none"/>'+
   '<text x="'+((start+178)/2)+'" y="233" font-size="17" fill="#225e70">主要雨区</text>'+
   '<path stroke="'+color+'" stroke-width="1.6" fill="none" d="M181 200l19 23h14"/>'+
   '<text x="250" y="230" font-size="18" font-weight="bold" fill="'+color+'">锋线</text></svg>'
  return '<div class="frontMap">'+image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(chart),title)+'</div>'
 }
 // 同一空气块在不同高度的示意快照。圆点总数相同，间距随体积增大。
 function airColumn(n){
  const stages=['近地面受热','上升时膨胀','达到露点','云滴长大']
  const parcel=(y,r,fill,ink)=>{
   const dots=[[0,0],[-.52,-.32],[.5,-.34],[.42,.44],[-.45,.36],[.04,-.64],[-.02,.68]]
   return '<g transform="translate(95 '+y+')"><circle r="'+r+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="2.2"/>'+
    dots.map(([x,h])=>'<circle cx="'+x*r+'" cy="'+h*r+'" r="2.9" fill="'+ink+'"/>').join('')+'</g>'
  }
  const box=(k,y,title,a,b)=>{
   const ink=['#964813','#286881','#276781','#225a7c'][k],on=k===n
   return '<g transform="translate(188 '+y+')"><rect width="164" height="79" rx="9" fill="'+(on?'#fffef9':'#ffffff65')+'" stroke="'+(on?ink:'none')+'" stroke-width="1.8"/>'+
    '<text x="12" y="22" font-weight="bold" font-size="16" fill="'+ink+'">'+(k+1)+'　'+title+'</text>'+
    '<g fill="#294b4e" font-size="15"><text x="12" y="46">'+a+'</text><text x="12" y="66">'+b+'</text></g></g>'
  }
  const up=y=>'<path fill="#457889" d="M92 '+y+'v-15h-5l8-11 8 11h-5v15Z"/>'
  const chart='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="768" viewBox="0 0 360 384" font-family="Microsoft YaHei,PingFang SC,sans-serif">'+
   '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#cce6f5"/><stop offset=".6" stop-color="#e9f6f5"/><stop offset="1" stop-color="#fff1cf"/></linearGradient></defs>'+
   '<rect width="360" height="384" fill="url(#sky)"/>'+
   '<path d="M16 354V20H174V354" stroke="#537b88" stroke-width="1.4" stroke-dasharray="5 5" fill="none"/>'+
   '<g text-anchor="middle"><rect x="40" y="6" width="110" height="27" rx="13" fill="#f7fcff"/><text x="95" y="25" fill="#275b6c" font-size="16" font-weight="bold">空气柱</text></g>'+
   '<g fill="#fff" stroke="#6294ad" stroke-width="1.4"><path d="M55 82C18 80 29 50 54 52C64 27 101 31 110 47C123 38 146 46 144 56C169 59 169 82 143 82Z"/></g>'+
   '<g stroke="#4486ad" stroke-width="2.5" stroke-linecap="round">'+[49,76,103,130,150].map((x,i)=>'<path d="M'+x+' 88l-4 10m0 7l-3 '+(i%2?6:10)+'"/>').join('')+'</g>'+
   parcel(156,38,'#dfecff','#4880b2')+parcel(249,28,'#ffe4be','#c97831')+parcel(324,19,'#ffdd97','#b8531e')+
   '<g stroke="#4786ae" fill="#fff">'+[[-25,4],[-12,-20],[11,-15],[18,8],[-3,23]].map(([x,y])=>'<circle cx="'+(x+95)+'" cy="'+(y+156)+'" r="4"/>').join('')+'</g>'+
   up(301)+up(220)+'<path d="M95 117V88" stroke="#47768f" stroke-width="1.8" stroke-dasharray="3 4"/>'+
   '<path d="M58 249H27m0 0l9 -6m-9 6l9 6 M132 249H163m0 0l-9 -6m9 6l-9 6" fill="none" stroke="#bf6324" stroke-width="2.6"/>'+
   '<g fill="none" stroke="#e48238" stroke-width="2.6" stroke-linecap="round"><path d="M48 353q-7 -7 0 -13t0 -13m-5 7l5 -7 6 5M141 353q-7 -7 0 -13t0 -13m-5 7l5 -7 6 5"/></g>'+
   '<rect y="355" width="360" height="29" fill="#efce9e"/><path d="M0 355H360" stroke="#b98043" stroke-width="2"/>'+
   '<text x="95" y="375" text-anchor="middle" fill="#724621" font-size="15" font-weight="bold">地面受热</text>'+
   '<text x="270" y="375" text-anchor="middle" fill="#724621" font-size="14">从下往上读 ↑</text>'+
   box(0,270,'受热上升','空气受热膨胀','密度减小，向上升')+
   box(1,182,'膨胀降温','外界气压降低','空气块对外做功')+
   box(2,95,'凝结成云','气温降到露点','水汽凝结成云滴')+
   box(3,8,'形成降雨','云滴碰并长大','落到地面形成雨')+'</svg>'
  return '<div class="airColumn">'+image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(chart),'空气柱示意 · '+stages[n])+'</div>'
 }
 function statePanel(c,b,n=0){
  const s=b.states[n]
  return '<div class="states'+(b.fronts?' frontPair':'')+'" data-block="'+c.blocks.indexOf(b)+'"><div class="switches">'+b.states.map((v,i)=>'<button aria-pressed="'+(n===i)+'" data-c="state:'+i+'">'+esc(v.label)+'</button>').join('')+'</div><div aria-live="polite">'+
   (b.fronts?frontMap(n===1):'')+(s.image?image(s.image,s.caption||s.label):diagram(c.id,n))+'<p>'+esc(s.text)+'</p></div></div>'
 }
 // 四期原图只按年换帧。推演的裁弯、淤塞过程单独绘制，不插值真实年份。
 let stopRiver
 function riverPanel(){
  return '<section class="river" aria-label="河道变迁演示">'+
   '<div class="riverModes"><button data-river="years" aria-pressed="true">四期河道</button><button data-river="model" aria-pressed="false">成湖示意</button></div>'+
   '<button class="riverMap" data-c="zoom"><img alt="黄河中游河道示意"><span>⊕ 放大</span></button>'+
   '<svg hidden class="riverModel" role="img" aria-label="曲流颈收窄、裁弯取直和牛轭湖形成的过程示意" viewBox="0 0 360 220">'+
   '<rect width="360" height="220" fill="#f4f0df"/>'+
   '<path fill="#e3e9d4" d="M0 0H134Q65 36 75 88T0 110ZM360 0H250Q315 38 295 85T360 116ZM0 180Q60 179 93 207T213 220H0Z"/>'+
   '<g fill="none" stroke="#c8d6bb" stroke-width="1.4"><path d="M-5 89Q49 102 57 64T87 -4M-5 77Q43 86 46 59T70 -4M288 -4Q320 36 313 58T365 102M303 -4Q331 35 324 58T365 90"/></g>'+
   '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'+
   '<path class="oldBed" stroke="#dca45b" stroke-width="19"/><path class="sand" stroke="#f0c57d" stroke-width="14"/>'+
   '<path class="lakeEdge" stroke="#287a95" stroke-width="21"/><path class="lake" stroke="#5abada" stroke-width="18"/>'+
   '<path class="channelEdge" stroke="#287a95" stroke-width="21"/><path class="channel" stroke="#5abada" stroke-width="18"/>'+
   '<path class="cut" stroke="#5abada"/><path class="flow" stroke="#ecfcff" stroke-width="2.7" stroke-dasharray="7 16"/>'+
   '<path stroke="#fff" stroke-width="3" d="M22 149l7 6-8 5 M322 167l7 -5-8 -6"/></g>'+
   '<g fill="#285e58" font-size="15" text-anchor="middle" font-weight="bold"><text x="180" y="82" class="riverLabel"/>'+
   '<path class="leader" fill="none" stroke="#5d7561" stroke-width="1.5" stroke-dasharray="3 3" d="M180 100 V164"/>'+
   '<g class="plugs" fill="#85562d"><text x="180" y="144">淤塞</text><path stroke="#85562d" d="M162 139h-6M198 139h6"/></g>'+
   '<text x="180" y="209" class="riverDetail" font-size="14"/></g></svg>'+
   '<div class="riverKeys"><button data-river="play"></button>'+[0,1,2,3].map(n=>'<button data-river="'+n+'"></button>').join('')+'</div>'+
   '<div class="riverTime"><i></i></div><div class="riverNote"></div></section>'
 }
 function mountRiver(el,frames){
  const find=s=>el.querySelector(s), map=find('.riverMap'), img=map.querySelector('img'), svg=find('svg')
  const play=find('[data-river="play"]'), buttons=Array.from(el.querySelectorAll('.riverKeys button')).slice(1)
  const years=['1990','1996','2006','2016'], steps=['河弯','缩颈','改道','成湖']
  const hints=['凹岸受侵蚀，凸岸泥沙堆积，河弯逐渐发展。','相邻河段越来越近，中间的陆地称为曲流颈。','洪水冲开曲流颈，主流改走较短的新河道。','旧河道两端逐渐淤塞，留下的弯月形水体成为牛轭湖。']
  const line=find, path=(sel,d)=>line(sel).setAttribute('d',d)
  const modelOnly=frames.length===0
  if(modelOnly){
   find('.riverModes').hidden=true
   map.hidden=true
   svg.removeAttribute('hidden')
  }
  let model=modelOnly, playing=!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let t=0, frame=-1, last=0, raf=0, visible=false, stopped=false
  const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
  function sketch(){
   const narrow=ease((t-.33)/1.45),cut=ease((t-2)/.54),seal=ease((t-2.74)/.91)
   const gap=53-39*narrow,L=180-gap,R=180+gap
   const left='M-10 165 C39 125 70 198 111 178 Q'+(L-6)+' 174 '+L+' 166'
   const right='M'+R+' 166 Q'+(R+8)+' 154 252 166 C295 194 312 145 373 175'
   const bend=y=>'M'+L+' '+y+' C'+L+' '+(y-17)+' 96 117 96 76 C96 2 264 2 264 76 C264 117 '+R+' '+(y-17)+' '+R+' '+y
   const loop=bend(166-46*seal), river=left+' '+right
   const link='M'+L+' 166 L'+R+' 166'
   const plugs='M'+L+' 166 V'+(166-46*seal)+' M'+R+' 166 V'+(166-46*seal)
   path('.oldBed',plugs);path('.sand',plugs)
   path('.lakeEdge',loop);path('.lake',loop)
   path('.channelEdge',river);path('.channel',river)
   path('.cut',cut?link:'');line('.cut').setAttribute('stroke-width',19*cut)
   path('.flow',river+' '+(cut>.5?link:loop))
   line('.flow').setAttribute('stroke-dashoffset',-t*115)
   line('.leader').style.display=t<2.6?'':'none'
   line('.plugs').style.display=seal>.68?'':'none'
  }
  function paint(){
   const k=Math.floor(t)
   if(frame!==k){
    frame=k
    buttons.forEach((b,i)=>{
     b.textContent=(model?steps:years)[i]
     b.setAttribute('aria-pressed',i===k)
     b.setAttribute('aria-label',model?steps[i]:years[i]+' 年')
    })
    if(!model){img.src=frames[k].image;img.alt=frames[k].caption}
    find('.riverNote').textContent=model?hints[k]:'图 2.34　黄河中游河道示意 · '+years[k]+' 年'
    find('.riverLabel').textContent=['曲流颈','曲流颈','旧河道','牛轭湖'][k]
    find('.riverDetail').textContent=['水流方向 →','曲流颈变窄','裁弯取直','新河道 →'][k]
   }
   if(model)sketch()
   find('.riverTime i').style.transform='scaleX('+(t/4)+')'
  }
  function tick(now){
   if(last&&now-last<40){raf=requestAnimationFrame(tick);return}
   if(last)t=(t+Math.min(now-last,130)/(model?3100:1850))%4
   last=now;paint();raf=requestAnimationFrame(tick)
  }
  function run(){
   cancelAnimationFrame(raf);last=0
   play.textContent=playing?'暂停':'播放'
   if(!stopped&&playing&&visible&&!document.hidden)raf=requestAnimationFrame(tick)
  }
  el.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   const key=b.dataset.river
   if(modelOnly&&['years','model'].includes(key))return
   if(key==='play')playing=!playing
   else if(key==='model'||key==='years'){
    if(model===(key==='model'))return
    model=!model;t=0;frame=-1
    map.hidden=model;svg.toggleAttribute('hidden',!model)
    find('[data-river="model"]').setAttribute('aria-pressed',model)
    find('[data-river="years"]').setAttribute('aria-pressed',!model)
   }else{
    playing=false
    if(key!==undefined)t=Number(key)+(model ? .82 : .5)
   }
   paint();run()
  }
  const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
   visible=entries[entries.length-1].isIntersecting;run()
  },{root:main}):null
  if(observer)observer.observe(el);else visible=true
  document.addEventListener('visibilitychange',run)
  paint();run()
  return ()=>{stopped=true;cancelAnimationFrame(raf);observer?.disconnect();document.removeEventListener('visibilitychange',run)}
 }
 function renderBlocks(c){
  let html=''
  for(let i=0;i<c.blocks.length;i++){
   const first=c.blocks[i]
   if(c.id==='Q30'&&first.image&&c.blocks[i+1]?.originalTable){
    html+='<details class="frontExtra"><summary>查看锋面立体图</summary>'+renderBlock(first,c.title)+'</details>'
    continue
   }
   if(first.riverModel){html+=riverPanel();continue}
   if(first.states){html+=statePanel(c,first);continue}
   if(!first.image||!c.blocks[i+1]?.image){html+=renderBlock(first,c.title);continue}
   let figures=renderBlock(first,c.title)
   while(c.blocks[i+1]?.image)figures+=renderBlock(c.blocks[++i],c.title)
   if(c.id==='Q34'&&c.blocks.length===3){
    html+='<figure class="airPair"><div>'+figures+'</div><figcaption>北半球气旋　·　点左右图分别放大</figcaption></figure>'
    continue
   }
   if(c.id==='C2S3-06'&&c.blocks.filter(b=>b.image).length===4){
    html+=riverPanel()+'<details class="riverCompare"><summary>四期原图并排对照</summary><div class="comparison">'+figures+'</div></details>'
    continue
   }
   html+='<div class="gallery"><button class="chip" data-c="compare" aria-pressed="false">并排对照</button><div>'+figures+'</div></div>'
  }
  return html
 }
 const foehnSection="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1440\" height=\"1152\" viewBox=\"0 0 600 480\" font-family=\"Microsoft YaHei,PingFang SC,sans-serif\" text-anchor=\"middle\"><title>迎风坡凝结降雨，背风坡干绝热增温</title><defs><linearGradient id=\"sky\" x2=\"0\" y2=\"1\"><stop stop-color=\"#dceefa\"/><stop offset=\"1\" stop-color=\"#fffdf3\"/></linearGradient><linearGradient id=\"wet\" x2=\".4\" y2=\"1\"><stop stop-color=\"#8daea8\"/><stop offset=\"1\" stop-color=\"#c2d99e\"/></linearGradient><linearGradient id=\"dry\" x2=\".3\" y2=\"1\"><stop stop-color=\"#c79571\"/><stop offset=\"1\" stop-color=\"#efc889\"/></linearGradient><symbol id=\"tree\" viewBox=\"0 0 20 42\"><path d=\"M10 31v11\" stroke=\"#6a6346\" stroke-width=\"3\"/><path fill=\"#3a775c\" d=\"M10 0 2 18h4L0 34h20l-6-16h4Z\"/></symbol><symbol id=\"drop\" viewBox=\"0 0 9 15\"><path fill=\"#3987b3\" d=\"M6 0Q-5 13 4 14Q11 14 6 0\"/></symbol></defs><rect width=\"600\" height=\"480\" rx=\"16\" fill=\"#faf8ee\"/><path d=\"M0 0H600V350H0Z\" fill=\"url(#sky)\"/><circle cx=\"516\" cy=\"89\" r=\"44\" fill=\"#ffedba\"/><circle cx=\"516\" cy=\"89\" r=\"31\" fill=\"#f7c763\"/><g stroke=\"#99aeba\" fill=\"none\" stroke-width=\"1.6\" stroke-dasharray=\"6 6\"><path d=\"M13 72H295M13 195H335M12 318H588\"/></g><path fill=\"url(#wet)\" d=\"M0 339 61 336 104 326 139 292 168 266 187 246 218 219 241 183 269 156 289 124 302 110 322 350H0Z\"/><path fill=\"url(#dry)\" d=\"M302 110 322 131 345 174 379 201 399 227 429 249 459 293 493 316 521 333 600 337V351H289L305 283 284 233 305 184Z\"/><path fill=\"#658c7f\" opacity=\".5\" d=\"M302 110 257 197 229 253 207 268 163 319 227 223 248 177 269 156 289 124Z\"/><path fill=\"#b07d5d\" opacity=\".56\" d=\"M302 110 342 202 368 226 402 284 439 306 383 235 361 210 345 174 322 131Z\"/><path fill=\"#fbfcf7\" d=\"M268 158 289 124 302 110 322 131 341 167 312 144 301 157 291 140Z\"/><g opacity=\".99\"><use href=\"#tree\" x=\"120\" y=\"275\" width=\"20\" height=\"48\"/><use href=\"#tree\" x=\"147\" y=\"260\" width=\"16\" height=\"38\"/><use href=\"#tree\" x=\"172\" y=\"242\" width=\"15\" height=\"34\"/><use href=\"#tree\" x=\"188\" y=\"231\" width=\"12\" height=\"28\"/><use href=\"#tree\" x=\"98\" y=\"301\" width=\"14\" height=\"35\"/></g><path d=\"M459 326l-7-15 11 9 5-10 1 13 10-5-6 10m35 12-7-14 11 9 6-8-2 13\" fill=\"#9c8441\"/><path d=\"M76 314 Q106 275 165 204\" fill=\"none\" stroke=\"#258482\" stroke-width=\"9\" stroke-linecap=\"round\"/><path fill=\"#258482\" d=\"M149 199 178 188 166 217Z\"/><path d=\"M182 187Q250 71 303 72\" stroke=\"#1971a3\" stroke-width=\"9\" fill=\"none\" stroke-linecap=\"round\"/><path fill=\"#1971a3\" d=\"M227 101 258 90 248 119Z\"/><path d=\"M303 72C381 78 416 213 491 280\" fill=\"none\" stroke-linecap=\"round\" stroke=\"#c6562c\" stroke-width=\"9\"/><path fill=\"#c6562c\" d=\"M411 167 423 203 391 189Z M495 265 510 296 477 283Z\"/><path d=\"M97 138C78 137 76 109 99 106 102 76 135 72 148 92 164 64 202 76 204 103 231 101 237 132 215 138Z\" fill=\"#f9fcff\" stroke=\"#80a8c0\" stroke-width=\"2.5\"/><g><use href=\"#drop\" x=\"111\" y=\"145\" width=\"9\" height=\"15\"/><use href=\"#drop\" x=\"138\" y=\"148\" width=\"9\" height=\"15\"/><use href=\"#drop\" x=\"164\" y=\"142\" width=\"9\" height=\"15\"/><use href=\"#drop\" x=\"180\" y=\"153\" width=\"9\" height=\"15\"/><use href=\"#drop\" x=\"127\" y=\"168\" width=\"9\" height=\"15\"/><use href=\"#drop\" x=\"151\" y=\"164\" width=\"9\" height=\"15\"/></g><g font-size=\"21\" fill=\"#315669\"><text x=\"60\" y=\"64\">升高 2 km</text><text x=\"60\" y=\"187\">升高 1 km</text></g><g font-size=\"24\" font-weight=\"bold\"><text x=\"137\" y=\"32\" fill=\"#185f8f\">湿绝热降温</text><text x=\"153\" y=\"123\" fill=\"#185f8f\">凝结降雨</text><text x=\"480\" y=\"33\" fill=\"#a94423\">干绝热增温</text><text x=\"55\" y=\"252\" fill=\"#186b6d\">干绝热</text><text x=\"55\" y=\"280\" fill=\"#186b6d\">降温</text><text x=\"509\" y=\"170\" fill=\"#a94423\">下沉受压</text><text x=\"509\" y=\"199\" fill=\"#a94423\">湿度降低</text></g><g fill=\"#fff\" stroke-width=\"2.2\"><rect x=\"267\" y=\"16\" width=\"73\" height=\"38\" rx=\"11\" stroke=\"#1971a3\"/><rect x=\"77\" y=\"196\" width=\"73\" height=\"36\" rx=\"11\" stroke=\"#1971a3\"/><rect x=\"7\" y=\"289\" width=\"76\" height=\"39\" rx=\"11\" stroke=\"#258482\"/><rect x=\"515\" y=\"289\" width=\"78\" height=\"39\" rx=\"11\" stroke=\"#c6562c\"/></g><g font-size=\"25\" font-weight=\"bold\"><text x=\"304\" y=\"44\" fill=\"#185f8f\">4℃</text><text x=\"113\" y=\"222\" fill=\"#185f8f\">10℃</text><text x=\"45\" y=\"317\" fill=\"#186b6d\">20℃</text><text x=\"554\" y=\"317\" fill=\"#a94423\">24℃</text></g><path d=\"M0 350H600\" stroke=\"#cdcbb7\" stroke-width=\"1.6\"/><g font-size=\"24\" font-weight=\"bold\"><text x=\"150\" y=\"384\" fill=\"#1e685c\">迎风坡 · 湿润</text><text x=\"450\" y=\"384\" fill=\"#9a4626\">背风坡 · 干热</text></g><path stroke=\"#d7cdb6\" d=\"M300 365V430\"/><g font-size=\"22\" fill=\"#474b44\"><text x=\"150\" y=\"419\">上升 2 km，降温 16℃</text><text x=\"450\" y=\"419\">下降 2 km，增温 20℃</text></g><path d=\"M20 436H580\" stroke=\"#d7cdb6\"/><text x=\"300\" y=\"465\" font-size=\"22\" font-weight=\"bold\" fill=\"#354f4d\">回到相同海拔，气温比出发时高 4℃</text></svg>"
 function renderBlock(b,title){
  if(b.foehn)return '<div class="foehn">'+image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(foehnSection),'焚风效应 · 同一团空气从左向右越过山脊')+'</div><p>'+esc(b.text)+'</p>'
  if(b.climateTables)return '<details class="frontExtra climateAtlas"><summary>展开'+esc(b.text)+'</summary><p>'+esc(b.note)+'</p>'+b.climateTables.map(v=>renderBlock(v,'')).join('')+'</details>'
  if(b.frontalMap)return '<div class="cycloneMap">'+image(b.image,b.caption)+'</div>'
  if(b.sourceMap)return '<details class="frontExtra cycloneSource"><summary>对照教材原图和图注</summary>'+image(b.image,b.caption)+'<p>'+esc(b.note)+'</p><small>图 12.1 © Roland Stull，2017。原图及中文改绘图采用 CC BY-NC-SA 4.0 许可。原书见 www.eoas.ubc.ca/books/Practical_Meteorology/。</small></details>'
  if(b.summaryHeading)return '<p class="summary"><strong>'+esc(b.summaryHeading)+'</strong>'+esc(b.text)+'</p>'
  if(b.image)return image(b.image,b.caption||title)
  if(b.pair)return '<div class="comparison">'+b.pair.map(x=>image(x.image,x.caption||title)).join('')+'</div>'
  if(b.steps)return '<ol class="steps">'+b.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>'
  if(b.headers)return '<div class="dataTable compareTable'+((b.nativeTable||b.originalTable||/^(?:03|04)-/.test(cards[idx]?.point))?' nativeTable cols'+b.headers.length:'')+'" tabindex="0"><table>'+(b.caption?'<caption>'+esc(b.caption)+'</caption>':'')+'<thead><tr>'+b.headers.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+b.rows.map(row=>'<tr>'+row.map((x,i)=>i?'<td>'+esc(x)+'</td>':'<th scope="row">'+esc(x)+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>'
  return '<p>'+esc(b.text)+'</p>'
 }
 function card(i,keep=false){
 idx=i;page='card';side=0;review=false
 const c=cards[i]
 expanded=secOf(c)
 if(!state.seen.includes(c.id))state.seen.push(c.id)
 state.last=c.id;save()
 draw('知识卡片　'+(i+1)+' / '+cards.length,meter(i+1,cards.length)+'<article class="paper">'+tag(esc(scopeName(secOf(c))+'　·　'+c.id+'　·　'+points[c.point]))+(c.pressureLesson?'<div class="pressureTitle"><h2>'+esc(c.title)+'</h2>'+btn('pressure','课堂追问','chip')+'</div>':'<h2>'+esc(c.title)+'</h2>')+'<p>'+esc(c.ask)+'</p><p class="summary">'+(c.summaryTitle?'<strong>'+esc(c.summaryTitle)+'</strong>':'')+esc(c.summary)+'</p>'+
 renderBlocks(c)+
 '<details class="source"><summary>教师设问与资料出处</summary><small>'+(c.teacher?'原设问　'+esc(c.teacher)+'<br>':'')+esc(c.source)+'<br>'+esc(c.pages)+c.blocks.flatMap(b=>b.pair||b.states||[b]).filter(b=>b.origin).map(b=>'<br>'+(b.originalTable?'表格来源':'配图')+'　'+esc(b.origin)).join('')+'<br>卡片文字根据以上资料整理。</small></details></article>',
 btn('prev','上一张','chip',!i)+(linked(c).length?btn('flip','翻面做题 · '+linked(c).length,'primary grow'):'<span class="readOnly">阅读卡 · 暂无题</span>')+btn('next',i===cards.length-1?'回目录':cards[i+1].point.slice(0,2)!==c.point.slice(0,2)?'下一章':secOf(cards[i+1])!==secOf(c)?'下一节':'下一张',linked(c).length?'chip':'primary'))
 const river=main.querySelector('.river')
 if(river)stopRiver=mountRiver(river,c.blocks.some(b=>b.riverModel)?[]:c.blocks.filter(b=>b.image))
 if(keep)main.scrollTop=scroll
 }
 // A fresh review is independent of earlier attempts. Never infer a grade
 // from a legacy draft, an unanswered question or an imported old report.
 function missed(q){
  return gradable(q)&&[state,...state.reports].some(r=>{
   const attempt=r.grades?.[q.id]
   return attempt&&attempt.first!==q.gradeKey
  })
 }
 function setup(){
 const pageBeforeSetup=page
 page='setup'
 const pos=pageBeforeSetup==='setup'?main.scrollTop:0
 const pool=questions.filter(q=>selected.has(q.point))
 const wrongCount=pool.filter(missed).length
 const limit=onlyWrong?wrongCount:pool.length
 const filters=pool.some(gradable)||onlyWrong?
  '<label><input type="checkbox" id="retryFirst" '+(prioritize?'checked ':'')+(onlyWrong?'disabled':'')+'>优先复习错题</label>'+
  '<label><input type="checkbox" id="onlyWrong" '+(onlyWrong?'checked':'')+'>仅练错题<small class="right">'+wrongCount+' 题</small></label>'+
  '<small>'+(onlyWrong&&!wrongCount?'当前范围没有历史错题，请换考点或取消「仅练错题」。':'错题含随堂练习及最近 30 次复习中首次答错的题，订正后仍可重练。')+'</small>':
  (pool.some(q=>q.reference)?'<small>文字题可展开参考答案自行核对，不计分。</small>':'<small>本轮仅记录作答，不计分。</small>')
 const available=Object.entries(points).filter(([k])=>inScope(k,scope)&&questions.some(q=>q.point===k))
 const chapterChoices=scope!=='all'?'':'<div class="chapterChoices">'+activeChapters().map(id=>{
  const keys=available.filter(([k])=>k.startsWith(id)).map(([k])=>k),all=keys.length&&keys.every(k=>selected.has(k))
  return btn('selectChap:'+id,(all?'✓ ':'')+chapterNo(id),all?'primary':'chip',!keys.length)
 }).join('')+'</div>'
 draw('复习检测','<h2>今天练哪些考点？</h2><p class="muted">'+scopeName(scope)+' · 先选考点，再从每个考点抽题。同一轮不重复出题。</p><div class="panel">'+chapterChoices+available.map(([id,p],i)=>(available[i-1]?.[0].slice(0,5)===id.slice(0,5)?'':'<h3 class="practiceGroup">'+scopeName(id.slice(0,5))+'</h3>')+'<label><input type="checkbox" data-point="'+id+'" '+(selected.has(id)?'checked':'')+'>'+esc(p)+'<small class="right">'+questions.filter(q=>q.point===id).length+' 题</small></label>').join('')+'</div><div class="panel"><h3>本轮题量</h3><div class="counts">'+[3,5,Infinity].map(n=>btn('size:'+n,n===Infinity?'全部':n+' 题',n===size?'primary':'chip')).join('')+'</div><label><input type="checkbox" id="random" '+(random?'checked':'')+'>随机抽取</label>'+filters+'</div>',btn('start','开始复习 · '+Math.min(size,limit)+' 题','primary grow',!limit))
 main.scrollTop=pos
 }
 function shuffle(list){if(random)for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
 function start(){
 const eligible=questions.filter(q=>selected.has(q.point))
 const misses=new Set(eligible.filter(missed))
 const ids=[]
 function sample(pool){
  // One question per point on each pass, without repeating shared cards.
  const pools=Object.keys(points).filter(id=>selected.has(id)).map(id=>shuffle(pool.filter(q=>q.point===id)))
  while(ids.length<size){
   const round=shuffle(pools.filter(p=>p.length))
   if(!round.length)break
   for(const p of round)if(ids.length<size)ids.push(p.shift().id)
  }
 }
 if(prioritize||onlyWrong)sample(eligible.filter(q=>misses.has(q)))
 if(!onlyWrong)sample(prioritize?eligible.filter(q=>!misses.has(q)):eligible)
 if(!ids.length)return
 begin(ids)
 }
 function begin(ids){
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
 const grades=(review?run:state).grades
 const done=id=>gradable(byId(id))?!!grades?.[id]:answered(answers[id])
 const panel=document.createElement('section')
 panel.id='numbers'
 panel.setAttribute('aria-label','选择题号')
 panel.innerHTML='<div class="row"><strong>选择题号</strong><small class="right">已作答 '+list.filter(done).length+' / '+list.length+'</small></div><div class="numberGrid">'+
 list.map((id,i)=>{
  const g=grades?.[id],q=byId(id)
  const label=g?outcome(q,g):done(id)?'已作答':'未作答'
  const mark=g?(g.last!==q.gradeKey?'wrong':g.first===g.last?'rightAnswer':'fixed'):done(id)?'recorded':''
  return '<button data-c="jump:'+i+'" aria-label="第'+(i+1)+'题，'+(g?'已作答，':'')+label+'" class="'+(mark?'done '+mark:'')+'"'+(i===qi?' aria-current="step"':'')+'>'+(i+1)+'</button>'
 }).join('')+'</div>'
 if(list.some(id=>grades?.[id]))panel.insertAdjacentHTML('beforeend','<small class="legend">✓ 首答正确　× 待订正　↻ 已订正　· 已记录</small>')
 $('header').append(panel)
 $('#questionCount').setAttribute('aria-expanded','true')
 const current=panel.querySelector('[aria-current]')
 current.scrollIntoView({block:'nearest'})
 current.focus({preventScroll:true})
 }
 function gradable(q){
  return !!q&&Number.isInteger(q.gradeKey)&&q.gradeKey>=0&&q.gradeKey<q.options.length&&typeof q.explanation==='string'&&!!q.explanation.trim()
 }
 function outcome(q,g){
  return g.last!==q.gradeKey?'回答有误':g.first===q.gradeKey?'回答正确':'已订正'
 }
 const letter=i=>String.fromCharCode(65+i)
 function gradeText(q,record){
  const status=outcome(q,record),correct=record.last===q.gradeKey
  const symbol=correct?(record.first===record.last?'✓':'↻'):'×'
  const mood=correct?(record.first===record.last?'rightAnswer':'fixed'):'retry'
  return '<div class="result '+mood+'" role="status"><div class="verdict"><i aria-hidden="true">'+symbol+'</i><b>'+status+'</b><strong>正确选项 '+letter(q.gradeKey)+'</strong></div>'+
   '<p class="keyText">'+esc(q.options[q.gradeKey])+'</p><p class="reason"><b>解析</b>　'+esc(q.explanation)+'</p>'+
   '<small>首次选择 '+letter(record.first)+(record.count>1?'　·　末次 '+letter(record.last):'')+'　·　已提交 '+record.count+' 次</small></div>'
 }
 function gradePanel(q,answers){
  const data=review?run:state
  data.grades??={}
  const hint=$('#hint'),buttons=[...main.querySelectorAll('.option')]
  const legacy=!data.grades[q.id]&&Number.isInteger(answers[q.id])
  let pick=legacy?answers[q.id]:null
  function paint(editing=false){
   const record=data.grades[q.id],locked=!!record&&!editing
   buttons.forEach((button,i)=>{
    button.disabled=locked
    button.classList.toggle('picked',locked?record.last===i:pick===i)
    button.setAttribute('aria-pressed',String(locked?record.last===i:pick===i))
    const answer=locked&&i===q.gradeKey,wrong=locked&&i===record.last&&!answer
    button.classList.toggle('correctChoice',answer)
    button.classList.toggle('incorrectChoice',wrong)
    button.setAttribute('aria-label',letter(i)+' '+q.options[i]+(answer?'，正确选项':wrong?'，你的错误选择':''))
    button.onclick=()=>{pick=i;paint(true)}
   })
   if(locked){
    hint.innerHTML=gradeText(q,record)+(record.last!==q.gradeKey?btn('retry','重新作答','secondary wide'):'')
    const again=hint.querySelector('button')
    if(again)again.onclick=()=>{pick=null;paint(true);buttons[0].focus()}
   }else{
    hint.innerHTML=btn('submit',record?'提交订正':'提交答案','primary wide',pick===null)+'<small>'+(legacy?'已保留旧版选择，本次提交后才计入首次成绩。':'提交后查看解析，未提交不计分。')+'</small>'
    hint.querySelector('button').onclick=()=>{
     if(pick===null)return
     answers[q.id]=pick
     data.grades[q.id]={first:record?.first??pick,last:pick,count:(record?.count||0)+1}
     if(!review)save()
     paint()
     const result=hint.querySelector('.result')
     if(result.getBoundingClientRect().bottom>main.getBoundingClientRect().bottom)
      main.scrollTop+=result.getBoundingClientRect().top-main.getBoundingClientRect().top-12
    }
   }
  }
  paint()
 }
 function tally(r){
  const ids=r.ids.filter(id=>gradable(byId(id))&&r.grades?.[id])
  const wrong=ids.filter(id=>r.grades[id].first!==byId(id).gradeKey)
  const pending=wrong.filter(id=>r.grades[id].last!==byId(id).gradeKey)
  return {scored:ids.length,wrong:wrong.length,fixed:wrong.length-pending.length,pending}
 }
 function statistics(r){
  const {scored,wrong,fixed,pending}=tally(r)
  if(!scored)return ''
  function rate(label,n,total){
   return '<div class="rate"><div class="row">'+label+'<strong class="right">'+(total?Math.round(n*100/total)+'%':'无须订正')+'</strong></div>'+
    (total?meter(n,total)+'<small>'+n+' / '+total+' 题</small>':'')+'</div>'
  }
  return '<section class="panel summaryRates">'+rate('首次正确率',scored-wrong,scored)+rate('订正完成率',fixed,wrong)+
   '<small>首次答错 '+wrong+' 题，仍需订正 '+pending.length+' 题。未判分与跳过的题不计入。</small>'+
   (pending.length?btn('redo','重练本次错题 · '+pending.length+' 题','secondary wide recent')+'<small>另开一轮，只练本次未订正的题。原报告保留。</small>':'')+'</section>'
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
 function referencePanel(q,inReport=false){
  if(!q.reference||q.options.length)return ''
  const source=({'原卷':'据原卷答案整理','附答':'据题目附答整理','讲评':'据教师讲评整理','编写':'参考作答示例','教师审定':'教师审定','部分':'部分作答与判读依据'})[q.referenceKind]
  const title=q.referenceKind==='部分'?'参考答案（部分）':q.referenceKind==='教师审定'?'参考答案（教师审定）':'参考答案'
  const text='<p>'+esc(q.reference)+'</p>'+(q.referenceImage?image(q.referenceImage,q.referenceCaption):'')+'<small>'+(q.referenceKind==='教师审定'?'':esc(source)+' · ')+'供自查，不计分</small>'
  return inReport?'<section class="reference"><b>'+title+'</b>'+text+'</section>':
   '<details class="reference"><summary>'+title+'</summary>'+text+'</details>'
 }
 function practice(){
 page=review?'review':'practice'
 const list=review?run.ids.map(byId):linked(cards[idx]),q=list[qi],a=review?run.answers:state.draft
 const last=qi===list.length-1
 const count=(qi+1)+' / '+list.length
 const picker=list.length>1?'<button id="questionCount" data-c="numbers" aria-expanded="false" aria-label="选择题号，当前 '+count+'">'+count+'</button>':'　'+count
 draw((pack.isDemo?'模拟 · ':'')+(review?'复习检测':'随堂练习')+picker,
 '<article class="paper">'+tag(review?scopeName(scope)+'自测':esc(q.fit))+questionContext(q)+
 '<p class="taskPrompt"><strong>'+esc(q.prompt)+'</strong></p>'+
 (q.options.length?q.options.map((o,i)=>btn('pick:'+i,'<span>'+String.fromCharCode(65+i)+'</span>'+esc(o),'option'+(a[q.id]===i?' picked':''))).join(''):'<textarea maxlength="1500" placeholder="写下你的思路…" aria-label="作答">'+esc(a[q.id])+'</textarea>')+
 '<div class="note muted" id="hint">'+(answered(a[q.id])?'已记录作答':'可以跳过')+' · 本次不判分</div>'+referencePanel(q)+'<details class="source"><summary>题目出处</summary><small>'+esc(q.source)+'</small></details></article>',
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
 draw(scopeName(scope)+'复习记录','<div class="panel hero">'+tag(esc(report.date))+'<h2>作答 '+report.done+' / '+report.ids.length+' 题</h2><small>涉及 '+new Set(report.ids.map(id=>byId(id).point)).size+' 个考点</small><small>已判分 '+tally(report).scored+' 题　未判分 '+(report.done-tally(report).scored)+' 题　跳过 '+(report.ids.length-report.done)+' 题'+(tally(report).scored?'':'<br>本次仅记录作答，不计算正确率')+'</small></div>'+statistics(report)+
 report.ids.map((id,j)=>{let q=byId(id),v=report.answers[id],g=report.grades?.[id]
 const label=g?(g.last!==q.gradeKey?'待订正':outcome(q,g)):answered(v)?'已作答 · 未判分':'跳过'
 return '<details class="block"><summary>'+ (j+1)+'. '+esc(points[q.point])+'　'+'<span class="outcome '+(g&&g.last!==q.gradeKey?'pending':'')+'">'+label+'</span></summary><p>'+esc(q.prompt)+'</p><p class="yourAnswer">你的作答　'+(answered(v)?esc(q.options.length?String.fromCharCode(65+v)+' · '+q.options[v]:v):'—')+'</p>'+(gradable(q)&&report.grades?.[id]?gradeText(q,report.grades[id]):referencePanel(q,true))+'<small>'+esc(q.source)+'</small>'+q.links.map(k=>btn('card:'+cards.findIndex(c=>c.id===k),'回看 '+k+' ›','link')).join('')+'</details>'}).join('')+'<small>仅保留最近 30 次复习。'+api.label+'。</small>',btn('toc','返回目录','secondary')+btn('setup','再练一次','primary grow'))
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
  const v=normalizeCards(file.progress)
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

 // 气旋与反气旋的课堂追问，局部演示不写入学生成绩。
 function openPressure(){
  if($('.pressureLesson'))return
  const lesson=document.createElement('template')
  lesson.innerHTML=`<dialog class="pressureLesson" aria-labelledby="lesson">
<div class="pressureHead"><h2 id="lesson">低压与高压</h2><button id="done">关闭</button></div>
<p>在同一时刻、同一高度，中心气压低于四周的区域称为低压区，中心气压高于四周的区域称为高压区。</p>
<table aria-label="中心与四周的气压比较"><thead><tr><th>中心气压</th><th>四周气压</th><th>气压系统</th></tr></thead><tbody>
<tr><td>1000 百帕</td><td>1001 百帕</td><td>低压</td></tr>
<tr><td>1000 百帕</td><td>999 百帕</td><td>高压</td></tr></tbody></table>
<aside class="pressureNote"><p>一个标准大气压为 <span>1013.25 百帕（hPa）</span>。</p><p>判别高、低压时，应比较<strong>中心与四周的气压高低</strong>，不以标准大气压为界。</p></aside>
<h3>空气柱质量与地面气压</h3>
<p>地面气压近似等于单位面积上方空气柱的重量。</p>
<p>假设从地面到大气顶的空气柱与外界没有空气交换。柱内部分空气上升，低层减少的空气质量与高层增加的空气质量相等。<strong>空气柱的总质量不变，地面气压基本不变。</strong></p>
<p>若高空流出的空气比近地面流入的多，空气柱的总质量减少，地面气压降低。</p>
<details id="exchange"><summary>例题　地面气压的变化</summary>
<p>一段时间内，近地面流入 5 份空气，高空分别流出 3 份、5 份或 7 份空气。各份空气的质量相同。判断三种情况下地面气压的变化。</p>
<div id="cases"><button data-out="3">流出 3 份</button><button data-out="5">流出 5 份</button><button data-out="7">流出 7 份</button></div>
<div id="demo" aria-live="polite"></div>
</details>
</dialog>`
  const panel=lesson.content.firstElementChild
  const values={3:'流入量大于流出量，空气柱总质量增加，地面气压升高。',5:'流入量与流出量相等，空气柱总质量不变，地面气压保持不变。',7:'流出量大于流入量，空气柱总质量减少，地面气压降低。'}
  function volume(x){
   for(const b of panel.querySelectorAll('[data-out]'))b.setAttribute('aria-pressed',String(+b.dataset.out===x))
   panel.querySelector('#demo').textContent=values[x]
  }
  panel.querySelector('#done').onclick=()=>panel.close()
  for(const b of panel.querySelectorAll('[data-out]'))b.onclick=()=>{
   volume(+b.dataset.out)
   panel.querySelector('#demo').scrollIntoView({block:'nearest'})
  }
  panel.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();panel.close()}}
  panel.onclose=()=>panel.remove()
  volume(5)
  root.append(panel)
  panel.showModal()
 }
 function back(){
 const lesson=$('.pressureLesson[open]')
 if(lesson){lesson.close();return}
 if($('#numbers'))return hideNumbers(true)
 const zoom=$('.zoom')
 if(zoom){zoom.remove();zoom.opener?.focus({preventScroll:true});return}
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
 case 'pressure':openPressure();break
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
 case 'redo':begin(tally(report).pending);break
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
 layer.opener=b
 layer.setAttribute('role','dialog')
 layer.setAttribute('aria-modal','true')
 layer.setAttribute('aria-label',enlarged.alt||'放大图片')
 const controls=layer.querySelectorAll('button')
 layer.onkeydown=event=>{
  if(event.key==='Escape'){event.stopPropagation();event.preventDefault();back();return}
  if(event.key!=='Tab')return
  const last=controls.length-1
  if(event.target===controls[event.shiftKey?0:last]){
   event.preventDefault()
   controls[event.shiftKey?last:0].focus()
  }
 }
 layer.lastChild.append(enlarged);$('.shell').append(layer);controls[0].focus();break}
 case 'scale':{const img=$('.zoom img');img.style.width=Math.max(100,Math.min(500,(parseFloat(img.style.width)||100)*Number(v)))+'%';break}
 }
 }
 const shell=$('.shell')
 shell.onclick=click
 shell.onchange=e=>{let input=e.target;if(input.dataset.point){if(input.checked)selected.add(input.dataset.point);else selected.delete(input.dataset.point);setup()}else if(input.id==='random')random=input.checked;else if(input.id==='retryFirst')prioritize=input.checked;else if(input.id==='onlyWrong'){onlyWrong=input.checked;setup()}}
 let startXY
 shell.ontouchstart=e=>{startXY=!e.target.closest('.dataTable,.switches,.river')&&page==='card'&&!$('.zoom')&&e.touches.length===1?e.touches[0]:null}
 shell.ontouchend=e=>{if(!startXY||e.touches.length)return;let dx=e.changedTouches[0].clientX-startXY.clientX,dy=e.changedTouches[0].clientY-startXY.clientY;startXY=null;if(Math.abs(dx)>70&&Math.abs(dx)>2*Math.abs(dy)){const j=idx+(dx<0?1:-1);if(cards[j])card(j)}}
 const landing=api.openCard ? cards.findIndex(c=>c.id===api.openCard) : -1
 if(landing>=0)card(landing)
 else shelf()
 return {back,refresh,dispose(){stopRiver?.();clearInterval(interval);root.replaceChildren()}}
}
