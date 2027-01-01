"""Run python build.py from any directory. Uses the local, unmodified NEST checkout."""
import argparse,json,base64,shutil
from pathlib import Path
from tools.redraws import selected_images
base=Path(__file__).resolve().parent
parser=argparse.ArgumentParser(description='Build the offline geography preview and integrated NEST page')
parser.add_argument('--content',type=Path,default=base/'demo')
parser.add_argument('--out',type=Path,default=base/'dist')
parser.add_argument('--publish-demo',action='store_true',help='Refresh only the standalone public samples from demo/')
args=parser.parse_args()
if args.publish_demo and (args.content.resolve() != (base/'demo').resolve() or args.out.resolve() != (base/'dist').resolve()):
 parser.error('Public artifacts must use the default demo and dist folders')
out=args.out.resolve()
if out==base.parent or out==base: parser.error('Use a separate output directory')
content=args.content.resolve()
if not content.is_dir(): parser.error('Content directory not found')

out.mkdir(parents=True,exist_ok=True)
def read(file):return (base/file).read_text(encoding='utf-8-sig')
def data(name):return json.loads((content/(name+'.json')).read_text(encoding='utf-8-sig'))
files=sorted(content.glob('chapter[1-5].json'))
chapters={f.stem[-1]:data(f.stem) for f in files}
# Keep the original chapter-three preview format working.
if '3' not in chapters and (content/'cards.json').exists():
 old_cards=sorted(data('cards'),key=lambda c:(c['point'],c['id']))
 for card in old_cards:card.setdefault('teacher',card['ask'])
 chapters['3']=dict(cards=old_cards,questions=data('extra')+data('questions'),
                   points={'03-02-01':'三圈环流及气压带风带','03-02-02':'气压带和风带的季节移动','03-02-03':'海陆分布与气压中心','03-02-04':'季风环流'})
if not chapters:parser.error('No chapter files found')
# Public teaching examples are separate from any local course or exam bank.
is_demo = content == (base/'demo').resolve()
if is_demo:
 for number, addition in data('workshop').items():
  chapter=chapters[number]
  for point,title in addition['points'].items():
   if point in chapter['points']:raise ValueError('Duplicate point '+point)
   chapter['points'][point]=title
  for key in ('cards','questions'):chapter[key].extend(addition[key])
  chapter['cards'].sort(key=lambda card:card['point'])
chapters=dict(sorted(chapters.items()))
cards,questions,points=[],[],{}
for num,chapter in chapters.items():
 assert chapter['cards'] and all(k.startswith('0'+num+'-') for k in chapter['points'])
 cards.extend(chapter['cards'])
 questions.extend(chapter['questions'])
 points.update(chapter['points'])
assert len({q['id'] for q in questions})==len(questions)
codes={c['id']:c['point'] for c in cards}
assert len(codes)==len(cards) and set(codes.values())==set(points)
assert set(points)==set(codes.values())
assert all(a['point'] in points and a['links'] for a in questions)
assert all(a['teacher'] or a['pages'] for a in cards)
assets={}
selected=selected_images(content,cards,questions)
if selected:print('Local figures:',len(set(selected.values())), 'paths:',len(selected))
def bind(s):
 f=selected.get(s) or (content/s).resolve()
 if not f.is_relative_to(content) or f.suffix not in ('.jpg','.png','.jpeg','.webp'):
  raise ValueError('Expected a local chapter image')
 mime='jpeg' if f.suffix in ('.jpg','.jpeg') else f.suffix[1:]
 if s not in assets:assets[s]='data:image/'+mime+';base64,'+base64.b64encode(f.read_bytes()).decode()
 return s
for c in cards:
 assert c['source'] and c['blocks'] and c['point'] in points and c['ask']
 for b in c['blocks']:
  assert any(b.get(k) for k in ('image','text','steps','headers','pair','states','riverModel')),c['id']
  if 'states' in b:
   assert len(b['states'])>=2 and all(x['label'] and x['text'] for x in b['states'])
   for x in b['states']:
    if x.get('image'):bind(x['image'])
  if 'image' in b: bind(b['image'])
  if 'pair' in b:
   for entry in b['pair']:bind(entry['image'])
  if 'headers' in b:assert b['rows'] and all(len(row)==len(b['headers']) for row in b['rows'])
  if 'steps' in b:assert isinstance(b['steps'],list) and all(isinstance(v,str) for v in b['steps'])
for q in questions:
 assert q['source'] and q['prompt'] and q['point'] in points and q['links'] and all(i in codes for i in q['links'])
 if is_demo:
  if q['options']:
   key=q.get('gradeKey')
   if type(key)!=int or not 0<=key<len(q['options']) or not q.get('explanation','').strip():
    raise ValueError('Missing demo grade or explanation for '+q['id'])
  elif not q.get('reference','').strip() or 'gradeKey' in q:
   raise ValueError('Written demo needs an ungraded reference for '+q['id'])
 if 'materialTable' in q:
  grid=q['materialTable']
  if not grid['headers'] or not grid['rows'] or any(len(r)!=len(grid['headers']) for r in grid['rows']):
   raise ValueError('Check table columns for '+q['id'])
 for image in q['images']:bind(image)
 for detail in q.get('imageDetails',[]):
  if not (type(detail['index']) is int and 0<=detail['index']<len(q['images']) and
          len(detail['rect'])==4 and all(type(v) is int and v>=0 for v in detail['rect']) and
          min(detail['rect'][2:])>0 and isinstance(detail['label'],str) and detail['label'].strip()):
   raise ValueError(f"Invalid image detail in {q['id']}")
 q.setdefault('fit','配套练习')
def js(obj):return json.dumps(obj,ensure_ascii=False).replace('</','<\\/')
topics=['地球的运动','地表形态的塑造','大气的运动','水的运动','自然环境的整体性与差异性']
sectionNames=[['地球的自转和公转','地球运动的地理意义'],['塑造地表形态的力量','构造地貌的形成','河流地貌的发育'],['常见天气系统','气压带和风带','气压带和风带对气候的影响'],['陆地水体及其相互关系','洋流','海—气相互作用'],['自然环境的整体性','自然环境的地域差异性']]
sections=[(f'{i:02}-{j:02}','第'+'一二三'[j-1]+'节',name) for i,ns in enumerate(sectionNames,1) for j,name in enumerate(ns,1)]
assert all(k[:5] in {s[0] for s in sections} for k in points)
numbers='、'.join('一二三四五'[int(k)-1] for k in chapters)
pack=js(dict(key='geoXB1',title='自然地理基础',volume='选择性必修 1 · 公开示例' if is_demo else '选择性必修 1',section=('全五章 · ' if len(chapters)==5 else '第'+numbers+'章 · ')+str(len({k[:5] for k in points}))+' 节',
             topic=topics[int(next(iter(chapters)))-1] if len(chapters)==1 else '自然地理基础',sections=sections,chapterTitles=topics,
             source='NEST 原创交互示例' if content==(base/'demo').resolve() else '资料来源见各张卡片',
             cards=cards,questions=questions,points=points,cover=read('cover.svg')))
wood='data:image/webp;base64,'+base64.b64encode((base/'shelf.webp').read_bytes()).decode('ascii')
style=read('study.css')+'\n'+read('shelf.css').replace('shelf.webp',wood)
script=read('study.js')+'''
const books=['''+pack+'''], studyStyle='''+js(style)+''';
{
 const assets='''+js(assets)+'''
 for(const book of books){
  for(const c of book.cards)for(const b of c.blocks){if(b.image)b.image=assets[b.image];for(const item of b.pair||b.states||[])if(item.image)item.image=assets[item.image]}
  for(const q of book.questions)q.images=q.images.map(i=>assets[i])
 }
}
'''
preview='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NEST · 地理书架 · '''+('公开示例' if is_demo else '离线版')+'''</title>
<style>body{margin:0;background:#f1e5d6;display:grid;place-items:center;height:100dvh}#book{position:relative;width:min(100vw,510px);height:100dvh;overflow:hidden}@media(min-width:560px){#book{border-radius:26px;height:min(94dvh,940px);box-shadow:0 12px 55px #67352e29}}</style>
<div id="book"></div><script>'''+script+'''
const progress={}
const study=mountStudy(document.querySelector('#book'),{read:k=>progress[k],write:(k,v)=>progress[k]=v,clock:()=>'',label:'试读记录仅本次有效',openCard:location.hash.slice(1)},books,studyStyle)
document.addEventListener('keydown',e=>{if(e.key==='Escape')study.back()})
</script></html>'''
(out/'preview.html').write_bytes(preview.encode('utf-8'))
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
(out/'xiaochun.html').write_bytes(nest.encode('utf-8'))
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
if content == (base/'demo').resolve():
 nest = '\n'.join(line.rstrip(' \t') for line in nest.split('\n'))
(out/'index.html').write_bytes(nest.encode('utf-8'))
shutil.copyfile(base/'../privacy.html',out/'privacy.html')
print(len(cards),len(questions),len(assets),len(nest))
if args.publish_demo:
 shutil.copyfile(out/'preview.html',base/'preview.html')
 shutil.copyfile(out/'index.html',base/'NEST.html')
