#!/usr/bin/env python3
"""Build one lesson HTML from data/lessons/<id>.json + shared css/js + assets."""
import base64, glob, json, os, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
LID = sys.argv[1] if len(sys.argv) > 1 else "09a"

def find(*cands):
    """المشروع بيتبني من مجلد منظم (src/، data/، assets/) أو من ريبو كل ملفاته في الجذر."""
    for c in cands:
        p = os.path.join(HERE, *c)
        if os.path.exists(p):
            return p
    raise SystemExit("مش لاقي الملف: " + " أو ".join("/".join(c) for c in cands))

def rd(*cands):
    return open(find(*cands), encoding="utf-8").read()

DATA = json.loads(rd(("data", "lessons", LID + ".json"), (LID + ".json",)))
UI = json.loads(rd(("data", "ui.json"), ("ui.json",)))
CSS = rd(("src", "lesson.css"), ("lesson.css",))
NM = rd(("src", "natural-motion.js"), ("natural-motion.js",))
JS = NM + "\n" + rd(("src", "lesson-renderer.js"), ("lesson-renderer.js",))
TPL = rd(("src", "lesson.template.html"), ("lesson.template.html",))

def uri(path, mime):
    return "data:%s;base64,%s" % (mime, base64.b64encode(open(path, "rb").read()).decode("ascii"))

def first(*cands):
    for c in cands:
        p = os.path.join(HERE, *c)
        if os.path.exists(p):
            return p
    return None

def asset(name):
    stem = name.rsplit(".", 1)[0]
    wp = first(("assets", "webp", stem + ".webp"), ("webp", stem + ".webp"), (stem + ".webp",))
    p = first(("assets", name), (name,))
    if wp and (not p or os.path.getmtime(wp) >= 0):   # نفس الصورة بربع الحجم
        return uri(wp, "image/webp")
    if not p:
        return None
    mime = "image/png" if name.lower().endswith(".png") else "image/jpeg"
    return uri(p, mime)

names = set()
sc = DATA.get("scene", {})
if DATA.get("icon_asset"): names.add(DATA["icon_asset"])
for k in ("background", "moon", "magnet", "magnet_asset", "nail_asset", "clip_asset"):
    if sc.get(k): names.add(sc[k])
for k in ("battery", "lamp", "lamp_on", "bulb", "glove", "tape", "switch", "switch_open", "switch_closed", "socket"):
    if sc.get(k): names.add(sc[k])
for a in sc.get("demo_assets", []):
    names.add(a)
for o in sc.get("objects", []):
    if o.get("asset"): names.add(o["asset"])
for s in DATA.get("stepper", []):
    if s.get("icon"): names.add(s["icon"])
assets = {n: asset(n) for n in names if asset(n)}

clips = []
BEATS = DATA.get("narration", {}).get("beats", [])
for i, b in enumerate(BEATS, 1):
    # a beat can name its own clip ("audio": "audio-10b-11.mp3") when beats are inserted
    # in the middle without renumbering the recordings that already exist.
    if b.get("audio"):
        fn = b["audio"]
        if not os.path.exists(os.path.join(HERE, fn)):
            src = None
            for d in ("/downloads", HERE, os.path.join(HERE, "audio")):
                q = os.path.join(d, fn)
                if os.path.exists(q):
                    src = q
                    break
            if src:
                shutil.copyfile(src, os.path.join(HERE, fn))
        if os.path.exists(os.path.join(HERE, fn)):
            clips.append(fn)
        continue
    hits = sorted(glob.glob("/downloads/beat-%s-%02d*.mp3" % (LID, i))) \
        or sorted(glob.glob(os.path.join(HERE, "beat-%s-%02d*.mp3" % (LID, i)))) \
        or sorted(glob.glob(os.path.join(HERE, "audio", "beat-%s-%02d*.mp3" % (LID, i))))
    if hits:
        fn = "audio-%s-%02d.mp3" % (LID, i)
        shutil.copyfile(hits[0], os.path.join(HERE, fn))   # fetched per beat, not at open
        clips.append(fn)
    elif os.path.exists(os.path.join(HERE, "audio-%s-%02d.mp3" % (LID, i))):
        clips.append("audio-%s-%02d.mp3" % (LID, i))       # already in the repo: keep it

out = TPL.replace("__TITLE__", DATA.get("title", "") + " — " + LID)
out = out.replace("__CSS__", CSS).replace("__JS__", JS)
out = out.replace("__DATA__", json.dumps(DATA, ensure_ascii=False))
out = out.replace("__UI__", json.dumps(UI, ensure_ascii=False))
out = out.replace("__ASSETS__", json.dumps(assets, ensure_ascii=False))
out = out.replace("__AUDIO__", ",".join('"%s"' % c for c in clips))
dst = os.path.join(HERE, "lesson%s.html" % LID.replace("a", "a").replace("09a", "09a"))
dst = os.path.join(HERE, "lesson%s.html" % LID)
open(dst, "w", encoding="utf-8").write(out)
print("lesson %s -> %s | assets %d | clips %d | %d KB" % (LID, os.path.basename(dst), len(assets), len(clips), len(out)//1024))
