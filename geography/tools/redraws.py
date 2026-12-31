"""Apply a local figure selection to the in-memory book without touching source files."""
import hashlib
import json
import re
from pathlib import Path


def _checked(root, name, expected):
    if not isinstance(name, str) or not name:
        raise ValueError("Missing image path")
    path = (root / name).resolve()
    if not path.is_relative_to(root) or path.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
        raise ValueError(f"Invalid local image path: {name}")
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Image changed since review: {name}")
    return path


def _references(cards, questions):
    for card in cards:
        for block in card['blocks']:
            for part in [block, *block.get('pair', []), *block.get('states', [])]:
                if part.get('image'):
                    yield part['image']
    for question in questions:
        yield from question['images']


def selected_images(content, cards, questions):
    """Load an unpacked review manifest, resolving old paths only on a unique hash match."""
    content = Path(content).resolve()
    folder = content / 'redraws'
    manifest = folder / 'manifest.json'
    if not manifest.exists():
        return {}
    if not folder.resolve().is_relative_to(content) or not manifest.resolve().is_relative_to(folder.resolve()):
        raise ValueError("Review files must stay inside the local content folder")
    refs = set(_references(cards, questions))
    result, codes = {}, set()
    by_hash = None
    addition = None
    for item in json.loads(manifest.read_text(encoding='utf-8-sig')):
        code = item['id']
        if not re.fullmatch(r'[DRNWG][0-9]{2}', code) or code in codes:
            raise ValueError(f"Invalid or duplicate figure ID: {code}")
        codes.add(code)
        file = _checked(folder.resolve(), item['path'], item['replacementHash'])
        target, digest = item['target'], item['originalHash']
        if item.get('adopted') is True:
            # The new art is the sole physical file. The old name and digest
            # are provenance, not a fallback that would revive a blurry scan.
            if (code == 'N01' or not isinstance(target, str) or not target
                    or not re.fullmatch(r'[0-9a-f]{64}', digest or '')
                    or item.get('alsoTargets') or target in refs):
                raise ValueError(f"Invalid retired figure for {code}: {target}")
            target = file.relative_to(content).as_posix()
            if target not in refs:
                raise ValueError(f"Unreferenced adopted figure: {code}")
        elif code == 'N01':
            matches = [card for card in cards if card['id'] == 'Q50']
            if target is not None or digest is not None or len(matches) != 1:
                raise ValueError("N01 requires the seasonal rain belt card Q50 and no original")
            target = file.relative_to(content).as_posix()
            if target in refs:
                raise ValueError("N01 already present")
            addition = matches[0], dict(image=target, caption='副高脊线与主雨带的季节移动',
                                       origin='依据 Q50 教师设问绘制的季节变化示意图')
        else:
            _checked(content, target, digest)
            if target not in refs:
                # Earlier review desks sometimes selected the unused copy in figures/.
                if by_hash is None:
                    by_hash = {}
                    for ref in refs:
                        candidate = (content / ref).resolve()
                        if not candidate.is_relative_to(content):
                            raise ValueError(f"Invalid image reference: {ref}")
                        key = hashlib.sha256(candidate.read_bytes()).hexdigest()
                        by_hash.setdefault(key, []).append(ref)
                matches = by_hash.get(digest, [])
                if len(matches) != 1:
                    raise ValueError(f"Expected one referenced original for {code}, found {matches}")
                target = matches[0]
        # A shared figure can have a copy in each chapter. Only opt in
        # explicitly named, referenced copies whose originals match.
        aliases = item.get('alsoTargets', [])
        if not isinstance(aliases, list) or (aliases and code == 'N01'):
            raise ValueError(f"Invalid shared figure list for {code}")
        for ref in [target, *aliases]:
            if ref != target:
                _checked(content, ref, digest)
                if ref not in refs:
                    raise ValueError(f"Unreferenced shared figure: {ref}")
            if ref in result:
                raise ValueError(f"Duplicate figure target: {ref}")
            result[ref] = file
    if addition:
        card, block = addition
        # Keep the explanatory paragraph between this overview and the winter/summer gallery.
        card['blocks'].insert(0, block)
    return result
