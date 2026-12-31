"""Package a verified NEST offline edition without rewriting its source or re-encoding images.

Python 3.10+, Pillow. Use --demo for the public geography examples only.
The output directory must be new. Publish the whole directory as one version.
"""
import argparse
import base64
import hashlib
import io
import json
import mmap
import re
import shutil
import tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ASSETS = b'const assets='
BOOK = b'const books=['
PREFIX = 'data:image/'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def unique(pairs):
    data = dict(pairs)
    require(len(data) == len(pairs), 'Duplicate image key')
    return data


class Package:
    def __init__(self, folder):
        self.folder = folder
        (folder / 'images').mkdir()
        self.assets = {}
        self.shell = {}
        self.sizes = {}
        self.editions = {}
        self.book = None

    def save(self, uri):
        head, raw = uri.split(',', 1)
        require(head in {PREFIX+k+';base64' for k in ('jpeg','png','webp')}, 'Unsupported image header')
        data = base64.b64decode(raw, validate=True)
        digest = hashlib.sha256(data).hexdigest()
        with Image.open(io.BytesIO(data)) as im:
            require(head == PREFIX+im.format.lower()+';base64', 'Image type mismatch')
            w, h = im.size
            ext = {'JPEG':'jpg','PNG':'png','WEBP':'webp'}[im.format]
            im.verify()
        name = f'images/{digest[:24]}.{ext}'
        path = self.folder/name
        if path.exists():
            require(path.read_bytes() == data, 'Image name collision')
        else:
            path.write_bytes(data)
        self.sizes[name] = [w,h]
        return dict(file=name, width=w, height=h, bytes=len(data), sha256=digest)

    def convert(self, src, dest, public):
        with src.open('rb') as stream, mmap.mmap(stream.fileno(), 0, access=mmap.ACCESS_READ) as buf:
            start = buf.find(ASSETS)
            stop = buf.find(b'\n', start)
            require(start > 0 and stop > start and buf.find(ASSETS,stop) == -1, 'Unknown NEST asset layout')
            page = buf[:start].decode('utf8') + 'const assets=__NEST_ASSET_INDEX__' + buf[stop:].decode('utf8')
            page = page.replace('\r\n','\n')
            left = buf.find(BOOK)
            right = buf.find(b'], studyStyle=', left)
            require(0 < left < right < start, 'Book missing')
            book = json.loads(buf[left+len(BOOK):right])
            require(('公开示例' in book['volume']) == public, 'Wrong content type')
            if self.book is not None:
                require(self.book == book, 'Integrated and standalone books differ')
            self.book = book
            self.editions[dest] = dict(sourceBytes=len(buf), sourceSHA256=hashlib.sha256(buf).hexdigest())
            data = json.loads(buf[start+len(ASSETS):stop], object_pairs_hook=unique)
        if self.assets:
            require(data.keys() == self.assets.keys(), 'Image lists differ')
        for key, uri in data.items():
            if key in self.assets:
                binary = base64.b64decode(uri.split(',',1)[1], validate=True)
                require(hashlib.sha256(binary).hexdigest() == self.assets[key]['sha256'], 'Image differs: '+key)
            else:
                self.assets[key] = self.save(uri)
        del data
        used = set()
        for card in book['cards']:
            for block in card['blocks']:
                for item in [block, *block.get('states',[]), *block.get('pair',[])]:
                    if item.get('image'):
                        used.add(item['image'])
        for q in book['questions']:
            used.update(q['images'])
            for region in q.get('imageDetails', []):
                img = self.assets[q['images'][region['index']]]
                x,y,w,h = region['rect']
                require(x>=0 and y>=0 and w>0 and h>0 and x+w<=img['width'] and y+h<=img['height'],
                        'Crop outside original image: '+q['id'])
        require(self.assets.keys() == used, 'Missing or unused course images')
        page = once(page, '__NEST_ASSET_INDEX__', compact({k:v['file'] for k,v in self.assets.items()}))
        if dest == 'index.html':
            # The three large PNGs in the existing cover, pet portrait and gallery.
            for label, marker in [('gallery', 'background-image:url("'),
                                  ('pet', '<img id="petPortrait" hidden alt="" src="'),
                                  ('cover', '<image id="painting" width="841" height="1870" href="')]:
                prefix = marker+PREFIX+'png;base64,'
                require(page.count(prefix) == 1, 'Missing shell image '+label)
                a = page.index(prefix)+len(marker)
                z = page.index('"',a)
                self.shell[label] = self.save(page[a:z])
                page = page[:a]+self.shell[label]['file']+page[z:]
            page = once(page, 'img-src data: blob:;', "img-src 'self' data: blob:;")
        page = patch_view(page, {v['file']:self.sizes[v['file']] for v in self.assets.values()})
        (self.folder/dest).write_bytes(page.encode('utf-8'))
        self.editions[dest]['bytes'] = (self.folder/dest).stat().st_size

    def finish(self, privacy):
        shutil.copyfile(privacy, self.folder/'privacy.html')
        for row in [*self.assets.values(),*self.shell.values()]:
            require(hashlib.sha256((self.folder/row['file']).read_bytes()).hexdigest() == row['sha256'],
                    'Copy mismatch: '+row['file'])
        require(set(self.sizes) == {f.relative_to(self.folder).as_posix() for f in (self.folder/'images').iterdir()},
                'Unexpected image files')
        summary = dict(book=self.book['key'], cards=len(self.book['cards']), questions=len(self.book['questions']),
                       points=len(self.book['points']), paths=len(self.assets), files=len(self.sizes))
        doc = dict(schema=1, **summary, pages=self.editions, assets=self.assets, shell=self.shell)
        (self.folder/'images.json').write_bytes((json.dumps(doc,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
        print(summary, self.editions)


def once(page, key, replacement):
    require(page.count(key) == 1, 'NEST view changed. Check hook: '+key[:50])
    return page.replace(key, replacement, 1)


def patch_view(page, sizes):
    # Only the external edition receives these hooks. Fail closed on a changed template.
    def part(begin, end):
        require(page.count(begin) == page.count(end) == 1, 'Unknown template: '+begin)
        first = page.index(begin)
        return page[first:page.index(end, first)]
    render = part(' const image=(url,caption)=>', ' function questionImage(')
    zoom = part(' const enlarged=source.cloneNode()', " case 'scale':")
    overlay = zoom[zoom.index(' const layer=document.createElement'):].rstrip()
    require(overlay.endswith('break}'), 'Zoom overlay changed')
    runtime = (HERE/'app_images.js').read_text(encoding='utf8')
    page = once(page, zoom, ' showFigure(source,b,act==="detail");break}\n')
    page = once(page, render, ' const nestImageSizes='+compact(sizes)+'\n'+runtime+
                '\n function openFigure(enlarged,b){\n'+overlay[:-6]+'\n }\n')
    page = once(page, "$('.zoom img')", "$('.zoom img,.zoom canvas')")
    page = once(page, 'function mountRiver(el,frames){',
                'function mountRiver(el,frames){\n  warmImages(frames.map(f=>f.image),el,true)')
    page = once(page, "const river=main.querySelector('.river')",
                "const river=main.querySelector('.river')\n  if(!river)warmCard(i)")
    return page


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--source', type=Path, help='Verified local single-file edition folder')
    group.add_argument('--demo', action='store_true', help='Use only the repository public demo')
    parser.add_argument('--out', required=True, type=Path, help='A new output folder')
    args = parser.parse_args()
    folder = HERE.parent if args.demo else args.source.resolve()
    out = args.out.resolve()
    if out.exists() or out.is_relative_to(folder):
        parser.error('Choose a new output folder outside the source')
    if not args.demo and any((p/'.git').exists() for p in out.parents):
        parser.error('Keep private material outside Git working copies')
    app, preview, privacy = ('NEST.html','preview.html','../privacy.html') if args.demo else (
        'index.html','地理书架.html','privacy.html')
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.nest-package-',dir=out.parent) as tmp:
        stage = Path(tmp)/'app'
        stage.mkdir()
        pkg = Package(stage)
        pkg.convert(folder/app, 'index.html', args.demo)
        pkg.convert(folder/preview, 'preview.html', args.demo)
        pkg.finish(folder/privacy)
        stage.rename(out)


if __name__ == '__main__':
    main()
