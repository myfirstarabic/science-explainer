# برنامج العلوم التفاعلي — الصف الرابع الابتدائي (ترم تاني)

محمود ياسين · منهج مصري · عربي RTL · كل درس صفحة HTML واحدة تفتح من أي موبايل أو لابتوب.

## ابدأ من هنا

**[STATE.md](STATE.md)** — الملف اللي فيه كل حاجة: خريطة الملفات، محرك الحركة، أسماء الدوال،
قواعد الشغل المتفق عليها، حالة كل درس، وإزاي تبني وترفع. **اقرأه الأول قبل أي شغل.**
و[STATE-LOG.md](STATE-LOG.md) فيه سجل العمل ساعة بساعة.

## الدروس

| الدرس | اللينك |
|---|---|
| الصفحة الرئيسية | https://myfirstarabic.github.io/science-explainer/ |
| ٩أ — كيف يبدو القمر؟ | https://myfirstarabic.github.io/science-explainer/lesson09a.html |
| ٩ب — الكوكبات النجمية | https://myfirstarabic.github.io/science-explainer/lesson09b.html |
| ٩ج — كيف تبدو النجوم؟ | https://myfirstarabic.github.io/science-explainer/lesson09c.html |
| ١٠أ — الأجسام التي تنجذب إلى المغناطيس | https://myfirstarabic.github.io/science-explainer/lesson10a.html |
| ١٠ب — خصائص أقطاب المغناطيس | https://myfirstarabic.github.io/science-explainer/lesson10b.html |

## بناء درس

```bash
python3 build_lesson.py 10a    # يطلع lesson10a.html
python3 build_index.py         # يطلع index.html
```

مفيش مجلدات في الريبو: كل الملفات في الجذر، والسكربت بيدوّر عليها في `src/` و`data/` و`assets/`
الأول وبعدين في الجذر. الصور WebP بتتولّد بـ:

```bash
magick assets/x.png -resize '320x320>' -quality 92 -method 6 assets/webp/x.webp
```
