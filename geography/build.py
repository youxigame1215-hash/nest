"""Run python build.py from any directory. Uses the local, unmodified NEST checkout."""
import argparse,json,base64,shutil
from pathlib import Path
base=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description='Build the offline geography preview and integrated NEST page')
parser.add_argument('--content',type=Path,default=base/'demo')
parser.add_argument('--out',type=Path,default=base/'dist')
args=parser.parse_args()
out=args.out.resolve()
if out==base.parent or out==base: parser.error('Use a separate output directory')
content=args.content.resolve()
if not content.is_dir(): parser.error('Content directory not found')

out.mkdir(parents=True,exist_ok=True)
def read(file):return (base/file).read_text(encoding='utf-8-sig')
def data(name):return json.loads((content/(name+'.json')).read_text(encoding='utf-8-sig'))
cards=sorted(data('cards'),key=lambda c:(c['point'],c['id']))
questions=data('extra')+data('questions')
points={'03-02-01':'三圈环流及气压带风带','03-02-02':'气压带和风带的季节移动','03-02-03':'海陆分布与气压中心','03-02-04':'季风环流'}
assert len({q['id'] for q in questions})==len(questions)
codes={c['id']:c['point'] for c in cards}
assert len(codes)==len(cards) and set(codes.values())==set(points)
assets={}
def bind(s):
 if not (content/s).resolve().is_relative_to(content) or Path(s).suffix.lower()!='.png':
  raise ValueError('Expected a PNG inside the content folder')
 if s not in assets:assets[s]='data:image/png;base64,'+base64.b64encode((content/s).read_bytes()).decode()
 return s
for c in cards:
 assert c['source'] and c['blocks'] and any(c['id'] in q['links'] for q in questions)
 for b in c['blocks']:
  if 'image' in b: bind(b['image'])
for q in questions:
 assert q['source'] and q['prompt'] and all(codes[i]==q['point'] for i in q['links'])
 for image in q['images']:bind(image)
 q.setdefault('fit','配套练习')
def js(obj):return json.dumps(obj,ensure_ascii=False).replace('</','<\\/')
pack=js(dict(cards=cards,questions=questions,points=points,cover=read('cover.svg')))
script=read('study.js').replace('4 个主考点　·　8 张卡片',f'{len(points)} 个主考点　·　{len(cards)} 张卡片').replace(' / 8 张',f' / {len(cards)} 张')+'''
const libraryPack='''+pack+''', studyStyle='''+js(read('study.css'))+''';
{
 const assets='''+js(assets)+'''
 for(const c of libraryPack.cards)for(const b of c.blocks)if(b.image)b.image=assets[b.image]
 for(const q of libraryPack.questions)q.images=q.images.map(i=>assets[i])
}
'''
preview='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NEST · 地理书架</title>
<style>body{margin:0;background:#f1e5d6;display:grid;place-items:center;height:100dvh}#book{position:relative;width:min(100vw,510px);height:100dvh;overflow:hidden}@media(min-width:560px){#book{border-radius:26px;height:min(94dvh,940px);box-shadow:0 12px 55px #67352e29}}</style>
<div id="book"></div><script>'''+script+'''
const study=mountStudy(document.querySelector('#book'),{read:()=>null,write:()=>{},clock:()=>'',label:'试读记录仅本次有效',closeable:false},libraryPack,studyStyle)
document.addEventListener('keydown',e=>{if(e.key==='Escape')study.back()})
</script></html>'''
(out/'preview.html').write_text(preview,encoding='utf-8')
nest=read('../index.html')
def inject(old,new):
 global nest
 assert nest.count(old)==1,old
 nest=nest.replace(old,new)
inject("function exitSession(notice='',keepTimer=false){","function exitSession(notice='',keepTimer=false){\n closeGeo()")
inject("function back(){","function back(){\n if(geoStudy){geoStudy.back();return true}")
inject("case 'focusHome':","case 'geobook':return openGeo()\n  case 'focusHome':")
inject('<div class="banner planSummary">','''<button data-a="geobook" style="background:#265853;color:#ffefd4;border-radius:17px;padding:10px 16px;width:100%;display:flex;align-items:center;text-align:left;gap:13px;margin:0 0 12px"><span style="width:42px;display:flex">'''+read('cover.svg')+'''</span><span style="flex:1"><b style="font-size:17px">学科学习 · 我的书架</b><br><span style="font-size:13px">自然地理基础　·　气压带和风带</span></span><span style="font-size:24px">›</span></button><div class="banner planSummary">''')
inject('initLight();staticText()',script+'''
let geoStudy=null
function closeGeo(){
 if(!geoStudy)return
 geoStudy.dispose();geoStudy=null
 document.getElementById('geoLayer')?.remove()
 for(const child of document.getElementById('app').children)if(child.hasAttribute('data-geo-hide')){child.inert=false;child.removeAttribute('data-geo-hide')}
}
function openGeo(){
 if(geoStudy||mode==='locked')return
 const host=document.createElement('div')
 host.id='geoLayer'
 host.style.cssText='position:absolute;inset:0;z-index:200;overflow:hidden;background:#fff7ec;text-align:left;letter-spacing:normal'
 const app=document.getElementById('app')
 for(const child of app.children)if(!child.inert&&!['shade','toast','persistWarning'].includes(child.id)){child.dataset.geoHide='';child.inert=true}
 app.append(host)
 geoStudy=mountStudy(host,{read:()=>db.geoXB1,write:v=>{db.geoXB1=v;save()},
 clock:()=>timer.end?'◷ '+pad(Math.floor(timer.left/60))+':'+pad(timer.left%60):'',
 label:mode==='guest'?'访客记录仅本次有效':'记录保存在个人小窝',closeable:true,close:closeGeo},libraryPack,studyStyle)
}
initLight();staticText()''')
(out/'index.html').write_text(nest,encoding='utf-8')
shutil.copyfile(base/'../privacy.html',out/'privacy.html')
print(len(cards),len(questions),len(assets),len(nest))
