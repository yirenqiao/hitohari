# Cuts the Murecho font down to the characters this page uses. Needs: npm i @fontsource/murecho, pip install fonttools brotli
import pathlib, sys
from fontTools import subset
from fontTools.ttLib import TTFont
root = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]) / "murecho" / "files"
text = "".join(p.read_text("utf-8") for p in [root / "index.html", *root.glob("src/**/*.js")])
chars = "".join(sorted(set(text) | {chr(i) for i in range(32, 127)} | set("０１２３４５６７８９年月日火水木金土曜‐–—“”‘’…、。「」・（）％〜／：")))
for w in (400, 500, 700):
    o = subset.Options(); o.flavor = "woff2"; o.layout_features = ["*"]
    f = TTFont(src / f"murecho-japanese-{w}-normal.woff")
    s = subset.Subsetter(o); s.populate(text=chars); s.subset(f); f.flavor = "woff2"
    out = root / "fonts" / f"murecho-{w}.woff2"; f.save(out)
    print(out.name, out.stat().st_size // 1024, "KB", "missing:", "".join(c for c in chars if ord(c) > 32 and ord(c) not in f.getBestCmap())[:60])
