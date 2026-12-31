// Included in mountStudy only for the multi-file edition. Each book keeps URL strings.
 const imageProps = url => {
  const box = nestImageSizes[url]
  if(!box) return ''
  return ' width="'+box[0]+'" height="'+box[1]+'" style="height:auto" decoding="async" loading="lazy"'
 }
 const noticeStyle='position:absolute;z-index:1;top:40%;left:50%;transform:translate(-50%,-50%);background:#fffaf1;color:#513636;padding:4px 8px;border-radius:8px;font-size:13px;width:max-content;max-width:100%;pointer-events:none'
 const image=(url,caption)=>'<button class="image" data-c="zoom" style="position:relative">'+
  '<span aria-hidden="true" class="nestImageNotice" style="'+noticeStyle+'">图片加载中</span>'+
  '<img'+imageProps(url)+' src="'+esc(url)+'" alt="'+esc(caption)+'"><small>'+esc(caption)+'　⊕ 放大</small></button>'

 // Keep the first view and next question independent of outstanding fetches.
 let warming = [], warmTicket=0, zoomTicket=0
 function warmImages(urls,element,immediate=false){
  const ticket=++warmTicket
  warming=[]
  const start=()=>{
   if(ticket!==warmTicket || !element?.isConnected) return
   const list=Array.from(new Set(urls)).filter(src=>nestImageSizes[src])
   for(const src of list.slice(0,immediate?4:2)){
    const img=new Image()
    img.decoding='async'
    img.fetchPriority=immediate?'auto':'low'
    img.src=src
    warming.push(img)
   }
  }
  if(immediate) start()
  else if(window.requestIdleCallback) window.requestIdleCallback(start,{timeout:800})
  else setTimeout(start,100)
 }
 function warmCard(i){
  const article=main.querySelector('article')
  const urls=linked(cards[i]).flatMap(q=>q.images||[])
  const next=cards[i+1]?.blocks||[]
  for(const block of next) for(const it of [block,...(block.states||[]),...(block.pair||[])])
    if(it.image) urls.push(it.image)
  warmImages(urls,article)
 }
 function noteImage(img,failed){
  const button=img.closest('button.image,button.riverMap')
  if(!button)return
  let notice=button.querySelector('.nestImageNotice')
  if(!failed){notice?.remove();return}
  if(!notice){
   notice=document.createElement('span')
   notice.className='nestImageNotice'
   notice.style.cssText=noticeStyle
   button.prepend(notice)
  }
  notice.removeAttribute('aria-hidden')
  notice.setAttribute('role','status')
  notice.textContent='图片未加载，点此重试'
 }
 // The same host can be remounted, so listen on this instance's shell only.
 const imageShell=root.querySelector('.shell')
 imageShell.addEventListener('error',e=>{if(e.target instanceof HTMLImageElement) noteImage(e.target,true)},true)
 imageShell.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement) noteImage(e.target,false)},true)

 async function showFigure(source,button,detail){
  const ticket=++zoomTicket
  if(!source || !source.isConnected) return
  const url=source.getAttribute('src')
  if(!url) return
  source.loading='eager'
  if(source.complete && !source.naturalWidth){
   noteImage(source,false)
   source.src=url
  }
  try{await source.decode()}catch{
   if(!source.naturalWidth){noteImage(source,true);return}
  }
  if(ticket!==zoomTicket || !source.isConnected || !button.isConnected ||
     source.getAttribute('src')!==url || $('.zoom'))return
  let enlarged=source.cloneNode()
  enlarged.loading='eager'
  enlarged.removeAttribute('width')
  enlarged.removeAttribute('height')
  if(detail){
   const [x,y,w,h]=button.dataset.rect.split(',').map(Number)
   if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<=0||h<=0||
      x+w>source.naturalWidth||y+h>source.naturalHeight)return
   const crop=document.createElement('canvas')
   crop.width=w;crop.height=h
   crop.getContext('2d').drawImage(source,x,y,w,h,0,0,w,h)
   // file: pictures can be displayed on canvas even where reading pixels is blocked.
   if(location.protocol==='file:'){
    enlarged=crop
    crop.style.cssText='flex:none;width:100%;max-width:none;height:auto;margin:auto'
    crop.setAttribute('role','img')
    crop.setAttribute('aria-label',button.textContent)
   }else{
    enlarged.src=crop.toDataURL()
   }
   enlarged.alt=button.textContent
  }
  openFigure(enlarged,button)
 }
