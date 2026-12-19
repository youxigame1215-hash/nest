"""Import one local chapter from its reviewed Obsidian handoff. No uploads."""
from pathlib import Path
import argparse
import json
import re
import shutil

def check(value, message):
    if not value:
        raise ValueError(message)

def import_resource(manifest, dest):
    manifest = manifest.resolve(strict=True)
    name = manifest.stem
    check(re.fullmatch(r'chapter[1-5]', name), '请选择 chapter1.json 至 chapter5.json')
    content = json.loads(manifest.read_text(encoding='utf-8-sig'))
    prefix = f'0{name[-1]}-'
    cards, questions, points = [content[key] for key in ('cards','questions','points')]
    check(cards and all(k.startswith(prefix) for k in points), '章节与考点编号不匹配')
    check({c['point'] for c in cards} == set(points), '存在未关联卡片的考点')
    ids = {c['id'] for c in cards}
    for key in ('cards','questions'):
        own = [entry['id'] for entry in content[key]]
        check(len(own)==len(set(own)), '本章编号重复')
        for path in dest.glob('chapter[1-5].json'):
            if path.stem==name:
                continue
            prior = json.loads(path.read_text(encoding='utf-8-sig'))
            check(not set(own).intersection(item['id'] for item in prior[key]), '与已有章节编号重复')
    refs = set()
    for c in cards:
        check(c.get('source') and c['blocks'] and (c.get('teacher') or c.get('pages')), c['id'])
        for b in c['blocks']:
            for entry in b.get('pair') or b.get('states') or [b]:
                if entry.get('image'):
                    check(entry.get('origin'), '配图缺少出处 '+c['id'])
                    refs.add(entry['image'])
    for q in questions:
        check(q.get('source') and q['point'] in points and q['links'] and set(q['links']) <= ids, q['id'])
        refs.update(q['images'])
    assets = {}
    for ref in refs:
        src = (manifest.parent/ref).resolve(strict=True)
        target = (dest/ref).resolve()
        check(ref.startswith(name+'/') and src.is_relative_to(manifest.parent/name)
              and target.is_relative_to(dest/name) and src.suffix in ('.png','.jpg','.jpeg','.webp'),ref)
        check(src.stat().st_size>0,ref)
        assets[target]=src
    for target,src in assets.items():
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(src,target)
    shutil.copyfile(manifest,dest/manifest.name)
    print(name,'主考点',len(points),'卡片',len(cards),'题目',len(questions),'配图',len(assets))

if __name__=='__main__':
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument('manifest',type=Path)
    import_resource(arg.parse_args().manifest,Path(__file__).resolve().parents[1]/'content')
