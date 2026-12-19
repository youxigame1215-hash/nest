// The bookshelf occupies the second tab. Reading uses the full page.
let geoStudy=null, agendaOpen=false
const shelfPosition=new WeakMap()
function showAgenda(){
 slot=0
 agendaOpen=true
 modal(lang==='zh'?'今日日程':'Today’s plans','<div id="agendaList">'+taskPage()+'</div>')
 $('#sheet').classList.add('agenda')
}
function refreshAgenda(){
 const list=$('#agendaList')
 if(!list)return
 const old=$('#sheet').scrollTop, focus=document.activeElement?.dataset.a
 list.innerHTML=taskPage()
 if(focus)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.a===focus)?.focus({preventScroll:true})
 $('#sheet').scrollTop=old
}
function reading(active){
 $('nav').hidden=active
 pg.style.height=active?'100%':''
}
function syncLibrary(){
 $('.pageTop').hidden=view.hidden=tab===1
 if(tab!==1){
  geoStudy?.dispose();geoStudy=null
  $('#geoLayer')?.remove()
  reading(false)
  return
 }
 if(geoStudy){geoStudy.refresh();refreshAgenda();return}
 const host=document.createElement('div')
 host.id='geoLayer'
 host.style.cssText='position:absolute;inset:0;text-align:left;letter-spacing:normal'
 pg.append(host)
 geoStudy=mountStudy(host,{
  read:key=>db[key],write:(key,value)=>{db[key]=value;save()},
  lastBook:()=>shelfPosition.get(db),remember:key=>shelfPosition.set(db,key),
  clock:()=>timer.end?'◷ '+pad(Math.floor(timer.left/60))+':'+pad(timer.left%60):'',
  label:mode==='guest'?'访客记录仅本次有效':'记录保存在个人小窝',
  reading,close:()=>go(0),settings,agenda:showAgenda,
  english:()=>lang==='en',
  pending:()=>planned('task').filter(p=>!log(p)).length,
  total:()=>planned('task').length
 },books,studyStyle)
}
