#!/usr/bin/env python3
"""Rebuild "TableTop - Turn Order.html" (the single-file version) from src/ and styles/.

Run from anywhere:  python3 build-standalone.py
React, Babel and the fonts are already inside the file; this swaps in the
current .jsx and .css wherever a tag is marked data-file="...". No installs.
"""
import re
from pathlib import Path

here = Path(__file__).resolve().parent
out = here / "TableTop - Turn Order.html"
FILES = ["styles/app.css", "styles/screens.css",
         "tweaks-panel.jsx", "src/ui.jsx", "src/game.jsx", "src/screens.jsx", "src/app.jsx"]

page = out.read_text(encoding="utf8")
for name in FILES:
    tag = "style" if name.endswith(".css") else "script"
    code = (here / name).read_text(encoding="utf8")
    assert "</" + tag not in code.lower(), f"{name} contains a closing {tag} tag"
    pattern = re.compile(r'(<%s[^>]*data-file="%s">).*?(</%s>)' % (tag, re.escape(name), tag), re.S)
    page, n = pattern.subn(lambda m: m.group(1) + "\n" + code + "\n" + m.group(2), page)
    assert n == 1, f"{name}: expected one marked tag, found {n}"
out.write_text(page, encoding="utf8")
print("Rebuilt", out.name)
