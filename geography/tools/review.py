"""Build an offline comparison desk. Originals stay in the local output."""
import argparse
import base64
import hashlib
import json
import re
from pathlib import Path

base = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--manifest', type=Path, help='Local task list with images relative to its folder')
args = parser.parse_args()


def original(row, data, mime):
    row['sha'] = hashlib.sha256(data).hexdigest()
    row['ref'] = 'data:image/' + mime + ';base64,' + base64.b64encode(data).decode()
    return row


def sample(code, title, reverse=False):
    direction = 'M270 70H50m18 -15L50 70l18 15' if reverse else 'M50 70H270m-18 -15L270 70l-18 15'
    drawing = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140"><rect width="320" height="140" fill="#eef6f1"/><path d="{direction}" fill="none" stroke="#227368" stroke-width="6"/></svg>'
    row = dict(id=code, title=title, chapter='四', priority='示例', target=code+'.svg',
               material='原创功能演示，箭头表示水流方向。', prompt='核对箭头起点、终点与方向，保留原图构图。')
    return original(row, drawing.encode(), 'svg+xml')


if args.manifest:
    root = args.manifest.resolve().parent
    tasks = json.loads(args.manifest.read_text(encoding='utf-8-sig'))
    seen = set()
    for task in tasks:
        key = task['id']
        if not re.fullmatch(r'[DRNWG][0-9]{2}', key) or key in seen:
            raise ValueError('Invalid or repeated task ID')
        seen.add(key)
        if task['chapter'] not in ('一', '二', '三', '四', '五') or not all(isinstance(task.get(k),str) for k in ('title','material','prompt','priority')):
            raise ValueError(key)
        if key == 'N01':
            task.update(ref=None, sha=None, target=None)
            continue
        path = (root / task['target']).resolve()
        mime = {'.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.webp':'webp'}.get(path.suffix.lower())
        if not mime or not path.is_relative_to(root) or Path(task['target']).is_absolute():
            raise ValueError('Expected an image inside the manifest folder')
        original(task, path.read_bytes(), mime)
else:
    tasks = [sample('W01', '向右流动'), sample('W02','向左流动',True)]

if not tasks:
    raise ValueError('Empty task list')
template = Path(__file__).with_name('review.html').read_text(encoding='utf-8-sig')
payload = json.dumps(tasks, ensure_ascii=False).replace('<', r'\u003c')
output = base / 'dist' / 'review.html'
output.parent.mkdir(exist_ok=True)
output.write_text(template.replace('/*MANIFEST*/[]',payload), encoding='utf-8')
print(output.name, len(tasks))
