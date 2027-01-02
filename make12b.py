import json, re, subprocess, os

BUILD = "/workspace/science/build"
DUR = []
for i in range(1, 11):
    p = os.path.join(BUILD, "audio", "audio-12b-%02d.mp3" % i)
    if os.path.exists(p):
        DUR.append(round(float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout.strip()), 2))
    else:
        DUR.append(0.0)
TXT = ["/tmp/eg2/b12b-%02d.txt" % i for i in range(1, 11)]
texts = [open(t, encoding="utf-8").read().strip() if os.path.exists(t) else "" for t in TXT]

CAPS = [
    "مروحة معاذ الضعيفة",
    "شدة التيار",
    "نزوّد البطاريات",
    "توالي وتوازي",
    "قاعدة التوالي",
    "مسار واحد",
    "تأثير التوالي",
    "علل وطبّق",
    "التجربة",
    "النتايج والخلاصة",
]

# (beat index, anchor phrase in that beat's text, action)
PLAN = [
    (0, "فدارت", ("sw", "on")),
    (0, "بسرعة أكبر", ("series", "one")),
    (1, "شدة التيار تزيد", ("sw", "on")),
    (1, "التيار نفسه يزيد", ("hint", "الشدة بتزيد → المروحة أسرع")),
    (2, "نحط اتنين", ("series", "two")),
    (2, "إزاي نوصل البطاريات", ("hint", "التوصيل الصح هو اللي يزوّد الشدة")),
    (3, "التوصيل على التوالي", ("layout", "row")),
    (3, "جنب بعضها", ("hint", "توالي = ورا بعض · توازي = جنب بعض (درس ١٢ج)")),
    (4, "بالقطب السالب", ("series", "two")),
    (4, "طرف حر", ("hint", "موجب الأولى ← سالب التانية")),
    (5, "مسار واحد", ("paths", "one")),
    (5, "في التوازي التيار بيتفرّع", ("paths", "many")),
    (6, "ببطارية واحدة", ("series", "one")),
    (6, "بينوّر أكثر سطوعًا", ("series", "two")),
    (6, "بيلف بسرعة أكبر", ("hint", "بطاريتين على التوالي = شدة أكبر")),
    (7, "هتزيد", ("series", "two")),
    (8, "نقفل المفتاح", ("sw", "on")),
    (8, "نضيف البطارية التانية", ("series", "two")),
    (9, "سرعة المروحة أكبر", ("series", "two")),
    (9, "انحراف مؤشر الجلفانومتر زاد", ("hint", "الجلفانومتر أثبت إن الشدة زادت")),
]

LEAD = 0.6
steps = {i: [] for i in range(10)}
missing = []
for bi, kw, act in PLAN:
    t = texts[bi]
    pos = t.find(kw)
    if pos < 0:
        missing.append("beat %d: %s" % (bi + 1, kw))
        continue
    if DUR[bi] <= 0:
        continue
    frac = pos / max(1, len(t))
    at = round(max(0.8, frac * DUR[bi] - LEAD), 1)
    steps[bi].append({"at": at, "set": {act[0]: act[1]}})

beats = []
for i in range(10):
    ss = sorted(steps[i], key=lambda s: s["at"])
    out = []
    for s in ss:
        if out and abs(out[-1]["at"] - s["at"]) < 0.4:
            out[-1] = s
            continue
        out.append(s)
    beats.append({
        "cap": CAPS[i],
        "dur": DUR[i],
        "set": {"word": CAPS[i]},
        "steps": out,
        "audio": "audio-12b-%02d.mp3" % (i + 1),
    })

QUIZ = {"items": [
    {"src": "ص١١٠", "q": "إزاي نوصل بطاريتين على التوالي لإضاءة المصباح؟", "o": ["موجب الأولى بسالب التانية", "موجب الأولى بموجب التانية", "سالب الأولى بسالب التانية", "كل قطب لوحده"], "a": 0, "w": "التوالي = موجب الأولى بسالب التانية، فيبقى مسار واحد."},
    {"src": "ص١١٠", "q": "لو استبدلنا بطارية واحدة ببطاريتين على التوالي، إيه اللي يحصل؟", "o": ["الشدة تقل والسرعة تزيد", "الشدة تزيد والسرعة تزيد", "الشدة تزيد والسرعة تقل", "الاتنين يثبتوا"], "a": 1, "w": "التوالي بيزوّد شدة التيار، فالسرعة تزيد."},
    {"src": "ص١١٠", "q": "قراءة الجلفانومتر ببطاريتين على التوالي مقارنة ببطارية واحدة؟", "o": ["انحراف أكبر", "انحراف أقل", "نفس الانحراف", "المؤشر ما يتحركش"], "a": 0, "w": "زيادة الشدة = انحراف أكبر للمؤشر."},
    {"src": "ص١١٠", "q": "صح أم خطأ: في التوصيل على التوالي القطب الموجب لإحدى البطاريتين يتصل بالقطب الموجب للأخرى.", "o": ["صح", "خطأ"], "a": 1, "w": "لا، يتصل بالسالب — الموجب بالسالب."},
    {"src": "ص١١٠", "q": "صح أم خطأ: استخدام المحرك نفسه مع تثبيت باقي المكونات يساعد على تحديد أثر البطارية التانية.", "o": ["صح", "خطأ"], "a": 0, "w": "بنثبّت كل حاجة ونغيّر حاجة واحدة."},
    {"src": "ص١١٠", "q": "صح أم خطأ: يكفي تسجيل سرعة المروحة لوحدها للتحقق من سرعة المحرك وشدة التيار.", "o": ["صح", "خطأ"], "a": 1, "w": "لازم نقيس الشدة كمان بالجلفانومتر."},
    {"src": "ص١١٠", "q": "أكمل: لتوصيل بطاريتين على التوالي، نصل القطب الموجب لإحداهما بالقطب ……… للأخرى.", "o": ["السالب", "الموجب", "نفس القطب", "أي قطب"], "a": 0, "w": "الموجب بالسالب."},
    {"src": "ص١١١", "q": "اكتب المصطلح: طريقة توصيل يُوصَل فيها القطب الموجب لبطارية بالقطب السالب للبطارية التالية.", "o": ["التوصيل على التوالي", "التوصيل على التوازي", "الدائرة القصيرة", "الدائرة المفتوحة"], "a": 0, "w": "ده تعريف التوصيل على التوالي."},
]}

data = {
    "id": "12b",
    "order": 10,
    "title": "طرق توصيل البطاريات (١) — التوالي",
    "subtitle": "العلوم · الصف الرابع · الفصل ١٢",
    "icon": "🔋",
    "icon_asset": "comp-battery.png",
    "cta": "خذ الأسئلة",
    "start_gate": True,
    "hint": "زوّد بطارية على التوالي وشوف المروحة بقت أسرع",
    "scene": {
        "type": "series",
        "battery": "comp-battery.png",
        "switch_open": "comp-switch.png",
        "switch_closed": "comp-switch-closed.png",
        "battery1_pos": {"x": 0.14, "y": 0.735},
        "battery2_pos": {"x": 0.34, "y": 0.735},
        "switch_pos": {"x": 0.56, "y": 0.80},
        "motor_pos": {"x": 0.80, "y": 0.72},
        "gal_pos": {"x": 0.30, "y": 0.40},
        "tip_pos": {"x": 0.5, "y": 0.178},
    },
    "stepper": [{"label": "١", "icon": "ic1.png"}, {"label": "٢", "icon": "ic2.png"},
                {"label": "٣", "icon": "ic3.png"}, {"label": "٤", "icon": "ic4.png"},
                {"label": "٥", "icon": "ic5.png"}],
    "narration": {"beats": beats},
    "quiz": QUIZ,
}

json.dump(data, open(os.path.join(BUILD, "12b.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("DUR", DUR)
print("missing:", missing if missing else "none")
for i, b in enumerate(beats):
    print("beat %02d %.2f %s" % (i + 1, b["dur"], json.dumps(b["steps"], ensure_ascii=False)))
