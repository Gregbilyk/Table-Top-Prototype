#!/usr/bin/env python3
"""Rebuild "TableTop - Turn Order.html" (the single-file version) from src/ and styles/.

Run from anywhere:  python3 build-standalone.py
React, Babel and the fonts are already packed in the file; this swaps in the
current .jsx and .css. No installs needed.
"""
import base64, gzip, json, re
from pathlib import Path

here = Path(__file__).resolve().parent
out = here / "TableTop - Turn Order.html"
JSX = ["tweaks-panel.jsx", "src/ui.jsx", "src/game.jsx", "src/screens.jsx", "src/app.jsx"]

page = out.read_text(encoding="utf8")
def block(kind):
    return re.search(r'(<script type="__bundler/%s">\n)(.*?)(\n\s*</script>)' % kind, page, re.S)

manifest = json.loads(block("manifest").group(2))
template = json.loads(block("template").group(2))

# scripts: the template lists them in the same order as index.html
ids = re.findall(r'<script type="text/babel" src="([^"]+)"', template)
assert len(ids) == len(JSX), "script list changed: update JSX above"
for uid, name in zip(ids, JSX):
    data = gzip.compress((here / name).read_bytes(), mtime=0)
    manifest[uid].update(compressed=True, data=base64.b64encode(data).decode())

# styles: tokens.css (with packed fonts), app.css, screens.css, fonts
styles = list(re.finditer(r"(<style[^>]*>)(.*?)(</style>)", template, re.S))
for m, name in reversed([(styles[1], "app.css"), (styles[2], "screens.css")]):
    template = template[:m.start(2)] + (here / "styles" / name).read_text(encoding="utf8") + template[m.end(2):]

def dump(value):
    return json.dumps(value, ensure_ascii=False).replace("</", "<\\u002F")
for kind, value in (("manifest", manifest), ("template", template)):
    m = block(kind)
    page = page[:m.start(2)] + dump(value) + page[m.end(2):]
out.write_text(page, encoding="utf8")
print("Rebuilt", out.name)
