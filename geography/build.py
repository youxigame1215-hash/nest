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
pack=js(dict(key='geoXB1',title='自然地理基础',volume='选择性必修 1',section='第三章第二节',
             topic='气压带和风带',chapter='第三章　大气的运动 · 试读',lesson='第二节　气压带和风带',
             source='NEST 原创交互示例' if content==(base/'demo').resolve() else '资料来源见各张卡片',
             cards=cards,questions=questions,points=points,cover=read('cover.svg')))
wood='data:image/webp;base64,'+base64.b64encode((base/'shelf.webp').read_bytes()).decode('ascii')
style=read('study.css')+'\n'+read('shelf.css').replace('shelf.webp',wood)
script=read('study.js')+'''
const books=['''+pack+'''], studyStyle='''+js(style)+''';
{
 const assets='''+js(assets)+'''
 for(const book of books){
  for(const c of book.cards)for(const b of c.blocks)if(b.image)b.image=assets[b.image]
  for(const q of book.questions)q.images=q.images.map(i=>assets[i])
 }
}
'''
preview='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NEST · 地理书架</title>
<style>body{margin:0;background:#f1e5d6;display:grid;place-items:center;height:100dvh}#book{position:relative;width:min(100vw,510px);height:100dvh;overflow:hidden}@media(min-width:560px){#book{border-radius:26px;height:min(94dvh,940px);box-shadow:0 12px 55px #67352e29}}</style>
<div id="book"></div><script>'''+script+'''
const progress={}
const study=mountStudy(document.querySelector('#book'),{read:k=>progress[k],write:(k,v)=>progress[k]=v,clock:()=>'',label:'试读记录仅本次有效'},books,studyStyle)
document.addEventListener('keydown',e=>{if(e.key==='Escape')study.back()})
</script></html>'''
(out/'preview.html').write_text(preview,encoding='utf-8')
nest=read('../index.html')
def inject(old,new):
 global nest
 assert nest.count(old)==1,old
 nest=nest.replace(old,new)
inject("plans:['日程','Plans']", "plans:['书架','Bookshelf']")
inject("['home','task','time','leaf','paw']", "['home','bookcase','time','leaf','paw']")
inject(" book:'M12 6", " bookcase:'M2 21h20M3 4h5v14H3zM8 2h5v16H8zM14 5l4-1 4 13-4 1zM4 8h3M9 14h3',\n book:'M12 6")
inject("view.innerHTML=[null,taskPage,", "view.innerHTML=[null,()=>'',")
inject(' musicUI();updateFocus();',' syncLibrary();musicUI();updateFocus();')
inject("btn('tab:1','<b>'+esc(p.n)", "btn('agenda','<b>'+esc(p.n)")
inject("case 'focusHome':","case 'agenda':go(1);return showAgenda()\n  case 'focusHome':")
inject("function back(){", "function back(){\n if(geoStudy&&$('#shade').hidden){geoStudy.back();return true}")
# Restore the agenda when closing its editor or delete confirmation.
inject("function closeSheet(){", """function closeSheet(){
 if(agendaOpen){
  const returnToList=tab===1&&mode!=='locked'&&!$('#agendaList')
  agendaOpen=false
  if(returnToList){confirmAction=null;return showAgenda()}
  $('#geoLayer')?.shadowRoot?.querySelector('.agendaRow')?.focus({preventScroll:true})
 }
 """)
inject("function exitSession(notice='',keepTimer=false){","function exitSession(notice='',keepTimer=false){\n agendaOpen=false")
inject('</style>',"""#sheet.agenda{max-height:min(74%,630px)}
#agendaList .banner{margin:0 0 12px}
#agendaList .planSummary h2{font-size:15px}
#agendaList .empty{padding:13px 6px}
#agendaList .list{margin-block:12px}
#agendaList .tile{min-height:48px}
</style>""")
inject('initLight();staticText()',script+read('library.js')+'\ninitLight();staticText()')
# Keep the unmodified attic available alongside the local Claude cover.
(out/'xiaochun.html').write_text(nest,encoding='utf-8')
painting = '<image id="painting" width="841" height="1870" href="data:image/png;base64,'
start = nest.index(painting) + len(painting)
end = nest.index('"', start)
cover = base64.b64encode((base/'claude.png').read_bytes()).decode('ascii')
nest = nest[:start] + cover + nest[end:]
# The old mouth overlay belongs to the original pose. Keep the cat's eye layer.
face = nest.index('<g id="face"')
awake = nest.index('<g id="awake"', face)
assert 'id="mouth"' in nest[face:awake] and awake - face < 1000
nest = nest[:face] + nest[awake:]
(out/'index.html').write_text(nest,encoding='utf-8')
shutil.copyfile(base/'../privacy.html',out/'privacy.html')
print(len(cards),len(questions),len(assets),len(nest))
