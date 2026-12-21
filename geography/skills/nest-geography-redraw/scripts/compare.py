"""Create a local, read-only contact sheet. Requires Pillow. No image is changed."""
import argparse
from collections import defaultdict
from html import escape
from pathlib import Path
import re

from PIL import Image


def index(folder):
    groups = defaultdict(list)
    if folder is None:
        return groups
    if not folder.is_dir():
        raise SystemExit(f"找不到目录 {folder}")
    for p in sorted(folder.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in {".png", ".jpg", ".jpeg", ".webp"}:
            continue
        m = re.fullmatch(r"([a-z]+\d+[a-z]?)(?:_(原图|v[1-9]\d*))?", p.stem, re.I)
        if m:
            groups[m[1].upper(), (m[2] or "").lower()].append(p)
    return groups


def cell(label, files):
    if len(files) != 1:
        msg = "缺件" if not files else f"同号冲突 × {len(files)}"
        return f"<div><b>{label}</b><p>{msg}</p></div>", False
    f = files[0]
    try:
        with Image.open(f) as im:
            if im.format not in {"JPEG", "PNG", "WEBP"}:
                raise ValueError("格式不支持")
            im.load()
            w, h = im.size
    except (OSError, ValueError, Image.DecompressionBombError):
        return f"<div><b>{label}</b><p>无法读取 {escape(f.name)}</p></div>", False
    url = escape(f.resolve().as_uri(), quote=True)
    return (f'<div><b>{label} · {escape(f.name)} · {w} × {h}</b>'
            f'<a target="_blank" rel="noopener" href="{url}">'
            f'<img loading="lazy" src="{url}" alt="{label}"></a></div>'), True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for role in ("originals", "current", "previous", "out"):
        parser.add_argument("--" + role, type=Path, required=role != "previous")
    parser.add_argument("--version", type=int, required=True)
    parser.add_argument("--old-version", type=int)
    parser.add_argument("--ids", nargs="+", required=True)
    a = parser.parse_args()
    if bool(a.previous) != (a.old_version is not None) or a.version < 1 or (
        a.previous and not 0 < a.old_version < a.version
    ):
        parser.error("请指定正确的本次版本，旧稿目录及较早的版本号须一起提供")
    ids = [i.upper() for i in a.ids]
    if len(set(ids)) != len(ids) or not all(re.fullmatch("[A-Z]+[0-9]+[A-Z]?", i) for i in ids):
        parser.error("编号应唯一，形如 D05 或 G03b")
    if a.out.suffix.lower() != ".html" or a.out.exists():
        parser.error("请指定未使用的 .html 文件名")
    raw, new, old = map(index, [a.originals, a.current, a.previous])
    ver = f"v{a.version}"
    other = sorted(k for k, v in new if v == ver and k not in ids)
    sections, issues = [], []
    for i in ids:
        columns = [("原图", raw[i, "原图"] + raw[i, ""])]
        if a.previous:
            columns.append(("上一稿", old[i, f"v{a.old_version}"]))
        columns.append(("本次稿", new[i, ver]))
        row = [cell(label, paths) for label, paths in columns]
        if not all(ok for _, ok in row):
            issues.append(i)
        sections.append(f'<h2 id="{i}">{i}</h2><section>' +
                        "".join(c for c, _ in row) + "</section>")
    summary = (f"应核 {len(ids)} 组 · 配齐且可读取 {len(ids)-len(issues)} 组 · "
               f"需查文件 {', '.join(issues) or '无'} · 同版本范围外 {', '.join(other) or '无'}")
    page = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>地理题图对照</title><style>
body{font:16px/1.6 system-ui;background:#faf8f2;color:#233e39;margin:24px}
section{display:flex;overflow:auto;gap:14px}div{flex:0 0 365px}
img{width:100%;display:block;margin-top:8px}div p{color:#a13423}
a{color:#295c58}h2{border-top:1px solid #cfcfc2}
</style><body><h1>地理题图对照</h1>""" + summary + """
<p>仅核对文件。请按题干检查各图。图宽 365 像素，点击可另开原件。</p>"""
    page += " · ".join(f'<a href="#{i}">{i}</a>' for i in ids)
    with a.out.open("x", encoding="utf-8") as stream:
        stream.write(page + "".join(sections) + "</body></html>")
    print(summary)
    if issues:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
