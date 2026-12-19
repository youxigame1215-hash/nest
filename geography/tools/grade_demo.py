"""Build a separate, in-memory example with no real coursework or account data."""
from pathlib import Path
import json
base=Path(__file__).resolve().parents[1]
read=lambda name:(base/name).read_text(encoding='utf-8-sig')
cases=[
 ('图例用蓝色实线表示河流，用棕色虚线表示小路。蓝色实线代表什么？',['河流','小路','铁路','分水岭'],0,'本图图例给出的蓝色实线代表河流。读图要同时核对颜色和线型。'),
 ('示意图注明“上北下南，左西右东”。从图中心向右上方走，是朝哪个方向？',['西北','东北','东南','西南'],1,'向上是北，向右是东。两个方向合在一起就是东北。'),
 ('图上 1 厘米代表实地 2 千米。沿直线量得图上距离 3 厘米，实地距离是多少？',['2 千米','3 千米','6 千米','9 千米'],2,'图上每厘米对应 2 千米，3 厘米对应 3 × 2 = 6 千米。')]
point='01-01-01'
demo=dict(isDemo=True,key='demoOnly',title='判分体验 · 独立样题',volume='教学演示',topic='读图小练习',section='仅本次有效',source='原创功能演示，不计入教材进度',cover=read('cover.svg'),points={point:'地图判读'},chapterTitles=['读图小练习'],sections=[['01-01','第一节','读图方法']])
demo['cards']=[dict(id='DEMO',title='地图判读',point=point,ask='观察图例、方向和比例尺。',summary='本页演示判分，不会影响教材进度。',blocks=[dict(text='可试着先答错一题，再订正并对比两项统计。')],source='功能演示')]
demo['questions']=[dict(id='demo'+str(i),point=point,links=['DEMO'],images=[],material='',prompt=q,options=o,gradeKey=k,explanation=x,fit='模拟题',source='原创功能演示') for i,(q,o,k,x) in enumerate(cases)]
start="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>NEST · 判分与订正体验</title>
<style>body{margin:0;display:grid;place-items:center;background:#efe4d6;height:100dvh}#demo{position:relative;width:min(100vw,500px);height:min(940px,100dvh);overflow:hidden;box-shadow:0 10px 40px #54372924}</style><div id="demo"></div><script>"""
boot="""const host=document.querySelector('#demo'),cache={}
mountStudy(host,{read:k=>cache[k],write:(k,v)=>cache[k]=v,clock:()=>'',label:'独立模拟 · 刷新清空，仅用于体验'},[demo],css)
const click=s=>host.shadowRoot.querySelector('[data-c="'+s+'"]').click()
click('book:0');click('review:01')
const random=host.shadowRoot.querySelector('#random')
if(random.checked)random.click()
click('start')

</script></html>"""
html=start+read('study.js')+'\nconst demo='+json.dumps(demo,ensure_ascii=False)+',css='+json.dumps(read('study.css')+read('shelf.css'),ensure_ascii=False)+'\n'+boot
(base/'dist').mkdir(exist_ok=True)
(base/'dist'/'grading.html').write_text(html,encoding='utf8')
