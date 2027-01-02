# State, 30 Dec 2026 01:00 EET

## Live
- https://myfirstarabic.github.io/science-explainer/  -> lesson 11-1 (لنضيء المصباح), repo myfirstarabic/science-explainer, file index.html
- https://myfirstarabic.github.io/science-explainer/plant.html -> plant demo (pilot) with water + light sliders

## Local build
- src/index.template.html  plant demo source (2 sliders: water, light; state line in #caption)
- src/lesson11.template.html  lesson 11 source (4 draggable clips, switch, warning)
- build.py  -> index.html   (8 plant clips, names listed inside)
- build11.py -> lesson11.html (8 lesson-11 clips, names listed inside)
- test/drive11.js W H pose  -> screenshot + console errors + __lesson() probe (poses: correct same cut swopen short)
- test/drive-v2.js W H [emu] -> plant demo probe
- plant.html = copy of index.html (published name)

## New spec from Mahmoud (must apply to every lesson)
1. Child-controlled variables (plant: water, light, warmth | lamp: wire positions, switch, number of batteries).
2. A visible possibilities table next to the variables; a cell fills only when the child actually reaches that state; untouched cells stay empty.
3. Every state scientifically correct and visibly different; no two cells with the same result.
4. Lesson cycle: explain (narration, no variables) -> «جرّب بنفسك» reveals variables + table -> «إعادة الشرح» restarts -> «خروج» leaves.
5. Home page: subject -> grade -> chapters -> lessons, each lesson marked opened / finished / has unanswered questions.
6. Quiz after each lesson, 4-5 questions taken from the book (lesson 11: pages 78-79), instant correction, stars, wrong ones return.
7. Remember last lesson and furthest point reached.
8. Exit button: try window.close(), else a big «خلصنا» screen; ready to really close when running as an app.

## Open decision sent to main
Plant table: 3 variables = 8 cells (proposed: 2 rows cold/warm x 4 water-light columns, warmth made visibly different) or keep 4 cells (water x light) for now.
Also asked for page 78-79 images for the quiz.

## Update (30 Dec 01:10 EET)

LIVE now:
- https://myfirstarabic.github.io/science-explainer/ = lesson 11 (لنضيء المصباح), touch fix published and verified by a real touch drag on the live URL (midDrag red, 188 design px, snapped to "+").
- plant.html live but STILL the pre-fix build (no touch-action). GitHub's upload page refuses to replace an existing file and stages it as "plant (N).html" (index.html replaced fine; plant.html does not). Next run: replace plant.html via the in-place edit form (or a rename after deleting, but no 404 gap allowed).

CODE STATE
- src/index.template.html (plant): touch-action:none, pointer drag for water (jar) and cloud (onto sun), table moved OUT of .stage into a layout strip under .controls, mobile sizing for .ptable. Build: python3 build.py -> index.html (= plant build; copy to plant.html and /downloads/deploy/plant.html before upload).
- src/lesson11.template.html: touch-action:none added, __lesson() now exposes pos/geo. Build: python3 build11.py -> lesson11.html (copy to /downloads/deploy/index.html before upload).
- Deploy trick: fresh tab -> https://github.com/myfirstarabic/science-explainer/upload/main -> read-page for the "Choose your files" ref -> upload-file -> verify the staged name in read-page -> click "Commit changes". Commit lands in ~30-60s for Pages.

TOUCH TESTS (reusable)
- test/touch.js W H page.html tag : CDP touch emulation (dpr 2), touchStart + 12 touchMove + touchEnd, reports midDrag/midMoved/after.to + mid-drag screenshot. test/touch-live.js same but against the live URL.
- test/touch-plant.js W H tag : water + cloud by touch.
- test/drag.js : mouse-based layout screenshots.

GRAPHICS (new permanent rule from Mahmoud)
Every experiment uses real images (public domain / licensed), high res, clean background, one visual family. No code-drawn geometry as the final look; code moves images and switches states. Record source + license per image in a README in the repo.
- Generated so far (direction-3 style, flat white bg, no text): /downloads/comp-battery.png, comp-lamp.png, comp-lamp-on.png, comp-switch.png (open), comp-switch-closed.png, comp-socket.png, comp-wire.png, and /downloads/lab-bg-plant.png (16:9 lab backdrop).
- Plan B check: Wikimedia Commons has no clean isolated components (only photos of real installations; best was a 401x620 1917 switch drawing). Openclipart JSON API returned nothing.
- TODO: key out the white, embed base64, assemble the lesson-11 scene and the plant backdrop, write README with provenance.

## Assets ready (01:11)
- /downloads/science-demo/assets/comp-{battery,lamp,lamp-on,switch,switch-closed,socket,wire}.png : white keyed out (flood fill from border, 1.2px feather, autocropped), max width 460, palette 220 colors. Total 424 KB -> base64 ~581 KB for all seven. Keying verified visually on the battery (clean edges, nothing eaten).
- Next: embed as base64 in lesson11.template.html, draw in place of the vector shapes (battery, socket, lamp off/on, switch open/closed, wire), keep the touch/drag + computeState logic unchanged, then verify at 1366x768 and 360x800 and run test/touch.js again. Also swap the plant backdrop to lab-bg-plant.png (embed base64) and keep the drawn plant/jar/frog on top.

## 2026-12-30 01:24 — 2D illustrated rebuild published (lesson 11)
- New generated 2D set keyed to assets/: comp-battery, comp-lamp, comp-lamp-on, comp-socket,
  comp-switch (open, d-switch-open2), comp-switch-closed (d-switch-closed2), comp-wire; room.jpg = d-room.png.
- BENCH_F 0.670 (room bench edge). Battery pic h182 w110, posts P(0.304,0.025) M(0.602,0.105).
  Socket h70 w88, terminals (0.106,0.549)/(0.877,0.549). Lamp h150 bottom l.y-42, bulb 0.36.
  Switch drawn width 196 (both states), terminals open (0.192,0.66)/(0.794,0.62), closed (0.183,0.50)/(0.781,0.51).
  Label «مفتاح» now under the switch at s.y+52. Wires get a dark outline pass in quad().
- Published to index.html (live 883,195 bytes, BENCH_F 0.670 verified in served HTML).
- Still open: portrait letterbox bands (tall design 640x820 inside a 0.55 box), tap-tap pass,
  table + lesson cycle for lesson 11, README provenance, home page, quiz.

## 2026-12-30 01:31 — portrait room + publish recipe fix
- Portrait: assets/room-tall.jpg (900x1599, bench edge 0.6555). fit() grows the tall design to the
  box aspect (L.h = 640*boxH/boxW, clamped 820..1500), bench.y = L.h-230, and syncs
  L.lamp.y = L.sw.y = L.bat.y = L.bench.y. drawRoom uses room-tall when L.h > L.w and covers the box.
- Live index.html = 1,019,322 bytes, verified from the Pages URL itself (contains room-tall, probe ok, 8 clips, 0 errors).
- PUBLISH GOTCHA (important): GitHub's upload page keeps staged filenames in the tab's widget state, so a
  second upload of index.html in the same session stages as "index (N).html" and commits a duplicate
  instead of replacing. Reliable recipe: DELETE the file first
  (https://github.com/OWNER/REPO/delete/main/index.html -> "Commit changes..." -> confirm), then upload
  (fresh page), then if it still stages as "index (N).html": commit it, open /edit/main/index%20(N).html,
  set the "File name" field to index.html, commit. Verify with
  curl -s https://api.github.com/repos/OWNER/REPO/contents/ and the live Pages byte size.
- Stray file still in the repo: "plant (2).html" (delete next pass).

## 2026-12-30 01:32 — README published, TOC received, inventory drafted
- Repo README.md replaced with the project rules (2D style as a permanent rule, lesson cycle, touch rules,
  asset provenance table, source pages, publish recipe). Live: raw README.md = 6439 bytes.
- Deleted stray "plant (2).html". Repo now: README.md, index.html (1,019,322), plant.html.
- Grade 4 term 2 TOC (Selah El-Talmed 2026/2027, 336 pp) received from parent: 23 lessons / 8 chapters.
  Ch9 p10,16,22 | Ch10 p42,48,56 | Ch11 p74,80 | Ch12 p98,106,112 | Ch13 p130,138 | Ch14 p158,164,172,177
  | Ch15 p194,200,206 | Ch16 p226,232,240 | general exercises p257+.
- Inventory draft sent to parent (only 11A confirmed from real pages; the rest are title-based proposals).
- Waiting on: chapter 9 pages 10-30, then chapter 10 pages 42-62. Grade 6 book still pending from parent.
- Lesson 11 remaining: tap-tap wires, possibilities table + lesson cycle, quiz from p78-79.

## 2026-12-30 01:34 — chapter 9 pages arrived (10-30), lesson 9A spec written
- Pages: /downloads/p-010-7f7fa4d4.jpg ... /downloads/p-030-1ccbf090.jpg (10-19, 20-29, 30).
- src/lesson09a.spec.md: full 9A content (apparent motion p10, apparent shape p11, «اكتشف بنفسك» p12)
  + demo design: 2 variables (time 7pm/9pm/11pm/1am x night 3/8/15) = 12 cells, fixed landmark,
  fist-ruler height, east->west arc, shape changes but the moon's own shape does not.
- src/lesson11.quiz.md: the 5 quiz questions for lesson 11, verbatim from p78/p79, with page refs.
- Next: read p13-15 (rest of 9A) + p31-38 (chapter 9 exercises) -> build 9A fully.
- Lesson 11 still owes: tap-tap wires, table + cycle, quiz UI (questions already extracted).

## 2026-12-30 01:35 — tap-tap interaction DONE (local, verified, NOT yet published)
- lesson11.template.html now has tap-tap as the primary interaction:
  tap a wire end -> it is selected (pulsing glow ring + both battery posts get hint rings) and the caption
  says «السلك الأحمر اتحدد — دوس على طرف البطارية اللي عايز توصّله»; tap a terminal -> it connects and the
  caption says which pole; tap the switch -> opens/closes it. A selected end takes priority over clip hit
  testing, otherwise the huge touch radius made the + post select the red clip instead of connecting.
- Hit radii are now screen-pixel based: clip = max(46, 50/view.scale), post = max(74, 56/view.scale).
- Drag still works as a fallback (14px screen move threshold starts the drag, then 24px snap).
- Verified with real touch (CDP Input.dispatchTouchEvent):
  tap11.js 360x800: red->+, black->-, state lit, 0 errors, captions correct at each step.
  tap11.js 1366x768: same, 0 errors.
  touch.js 360x800 (drag): midDrag red, 271px moved, snapped to +, 0 errors.
- The new build is staged at /downloads/deploy-next/index.html (996 KB). NOT published yet on purpose:
  lesson 11 still needs the possibilities table + lesson cycle, so it gets one publish when the lesson is whole.
- Still owed for lesson 11: possibilities table + lesson cycle (جرّب بنفسك / إعادة الشرح / خروج),
  quiz UI (questions already in src/lesson11.quiz.md), then publish.
- Portrait layout reworked after parent feedback: L.k = 1.2 part scale (kk() used by battery/lamp/socket/switch),
  portrait x spread lamp 140 / switch 320 / battery 520, and the wall board now sits just above the parts
  (byy = by-380 in portrait instead of by*0.30). Kills the dead wall band, parts are bigger for a child's finger.
  Verified 360x800 and 1366x768: 0 errors. Screenshots: /downloads/shot-phone-v2-360x800.png,
  /downloads/shot-desktop-v2-1366x768.png. deploy-next/index.html updated.
- Start state reworked after Mahmoud's 05:08/05:09 notes: free wire ends are now drawn as real clips
  (colored sleeve + copper jaw pointing at the battery, shadow ellipse under each, slow standing glow ring
  while unconnected, thicker wires 8.5). They rest on the bench top in front of the parts
  (wide: black x372 / red x604 at bench+46; portrait: black x210 / red x356 at bench+96), never on the lamp
  or the battery. Lighter sleeve colour for the black wire (#46606C) so it separates from its outline.
  Verified 360x800 and 1366x768, 0 errors. Screenshots /downloads/shot-start-phone-360x800.png and
  /downloads/shot-start-desktop-1366x768.png. deploy-next/index.html updated.

## 2026-12-30 ~05:19 — lesson 11 COMPLETE and LIVE
- Live: https://myfirstarabic.github.io/science-explainer/ (index.html, 1,041,250 bytes, committed via upload page).
- Start state: two free ends only. RED leaves the lamp base (lamp.s1), BLACK leaves the switch (sw.s2).
  Distinct colour AND shape: red = round sleeve + flat spade jaw ("round"), black = squared sleeve + forked jaw ("fork").
  Yellow jumper clips (ya/yb) hidden unless sim.showShort (only the direct-connection warning beat).
  Lamp-switch join drawn as a short dark-green fixture wire (#3A5A50, 6.5) so it never reads as a child wire.
- Lesson cycle: .app.explain / .app.try. Try button appears when the narration ends; taps are ignored in explain mode
  (sim.mode === "explain" gate at the top of canvas pointerdown). Replay restarts; exit tries window.close() then the «خلصنا» overlay.
- Possibilities table OUTSIDE the scene (#ptable under .stage): 4 cells lit / sw / same / open, filled only after the child
  actually reaches the state (sim.touched gate so the starting "open" does not pre-fill). «خد الأسئلة» button inside the panel.
- Quiz: 5 book questions in QUIZ[] inside the template (sources in src/lesson11.quiz.md), instant correction, stars at the end,
  wrong ones re-run. localStorage key sci.l11.v1 = {mode, beat, seen, quiz, finished}.
- Layout: pickLayout threshold raised to w/h >= 1.45 (was 1.15) so a phone with the table open stays on the tall design;
  tall L.h clamp lowered to 560; ctx clip to the design box in draw() so nothing paints into the letterbox.
- Tests: test/cycle11.js W H tag (try -> tap red + , tap black - , table cells, switch cell, quiz all correct, screenshots).
  Both 360x800 and 1366x768: 0 errors, 60 fps. drive11.js still green for poses none/lit/short/swopen.
- Screenshots sent: shot-start3-phone-360x800.png, shot-start3-desktop-1366x768.png, tap-cyc5-table2-360x800.png, tap-cyc5-qend-360x800.png.
- NEXT: lesson 9A from src/lesson09a.spec.md (pages 10-30 + exercises 31-38 already in hand). Then the 23-lesson order the parent gave.

## 9A groundwork (done 05:20)
- src/lesson09a.quiz.md written: 6 moon questions verbatim from p31/p32 + 3 spare + what was excluded and why.
- Audio pipeline for a new lesson: narration mp3s live flat in /downloads (beat-NN-<hash>.mp3) and a build script
  lists them in NAMES; build11.py embeds them as data:audio/mpeg;base64 URIs. For 9A: generate clips, add a build09a.py
  modelled on build11.py (same ASSETS keying, same injection), keep the 8-or-0 clip guard.
- Still to build for 9A: scene (night sky, fixed landmark tree, moon arc E->W, fist-ruler height, crescent/quarter/full
  as the lit part changing, not the moon's shape), 2 variables (time 7/9/11/1 x night 3/8/15 = 12 cells), table, cycle, quiz.

## 9A first pass built (05:21) — NOT published
- src/lesson09a.template.html + lesson09a.html (468 KB, images embedded: assets/sky.jpg, assets/moon.png, assets/fist.png).
- Scene: real 2D art (sky-wide + moon-full + fist icon, generated via tools image create, keyed to transparent by a
  border flood fill). One design box L.w=1000, L.h=clamp(1000*h/w, 420, 1500) so it fills either orientation.
  Sky is fit-to-width and bottom-aligned so the landmark tree is never cropped; the extra band above is filled by
  stretching the image's own top 1.2% (still a faint seam — next run: pre-crop the sky per aspect instead).
- Moon: real moon image clipped to the lit part. rx = 0.46 (crescent, lit right = waxing), 0 (quarter), -1 (full).
  The dark side stays drawn faintly so the child sees the moon's own shape never changes.
- Variables: time (٧م/٩م/١١م/١ف) x night (٣/٨/١٥) = 12 cells; fists ruler = round(6*sin(pi*p)) -> 3,6,5,2.
- Table 12 cells, cycle buttons, quiz with the 6 book questions (src/lesson09a.quiz.md), stars, wrong re-run.
- test/cycle9a.js W H: try -> chips -> cells -> quiz. 360x800: 4 cells filled correctly, quiz 6/6, 0 errors, 60 fps.
  Shots: shots/9a-table-360x800.png, shots/9a-quiz-360x800.png, /downloads/shot-9a-phone-360x800.png.
- STILL MISSING before publish: narration audio (6 beats written in the template; no mp3 yet), desktop screenshot check,
  and a second look at the sky seam.

## 9A style fixes + audio wiring (05:23)
- Moon is now a 2D illustrated disc (assets/moon.png from /downloads/moon-2d.png): clean dark outline, flat cream,
  simple flat craters, no photographic texture. Same image for every phase.
- Terminator: elliptical (curved for the crescent; straight only at quarter, which is correct). Dark side drawn
  rgba(74,96,112,.96) with a light rim so the whole moon stays visible.
- Fist counts fixed: p = 0.10 / 0.30 / 0.55 / 0.88 -> 2 / 5 / 6 / 2, highest at 11pm. Fist column clamped inside the box.
- Sky seam gone: the gap above the fit-to-width image is filled by mirroring the image's own top 9%.
- Audio wired exactly like lesson 11: AUDIO_B64 placeholder, audio element, 'ended' advances, timer is the fallback.
  audioPath fallback = audio/09a-N.mp3 (never used once embedded).
- build09a.py written: injects assets + 6 clips with a 0-or-6 guard. `python3 build09a.py` -> lesson09a.html.
- Play test (/tmp/play9a.js): beats advance on the timer, caption moves 1 -> 2 -> 3, 0 exceptions.
  The only console noise is ERR_FILE_NOT_FOUND for the six clips that do not exist yet.
- WAITING ON MAIN: beat-09a-01..06.mp3 in /downloads (speak is main-agent only). Then: build09a.py, drive9a/cycle9a at
  both sizes, publish index? NO - 9A publishes as its own file (lesson09a.html) unless the parent says otherwise.

## Page map for chapter 9 (verified 05:26)
- 9A (القمر): p10 (الحركة الظاهرية) + p11 (الشكل الظاهري) + p12 (اكتشف بنفسك) + p13 (الملاحظات والتحليل والاستنتاج
  + «اكتشف الخطأ»: معاذ بيعد القبضات من أعلى الشجرة — الخطأ إن العد يبدأ من الأفق).
- p14 = «تدريبات سلاح التلميذ — الدرس الأول» (أسئلة ٩أ نفسها). اتسجلت في src/lesson09a.quiz.md كمجموعة أقوى.
- 9B يبدأ من p15 (نجوم/كوكبات). p31-32 = تدريبات الفصل كلها. p33-38 = باقي تدريبات الفصل/الكتاب.
- 9A LIVE at https://myfirstarabic.github.io/science-explainer/lesson09a.html (1,084,675 bytes, audio embedded).

## 9B assets ready (05:27) — lesson not built yet
- assets/sky-up.jpg (1600x1067 star field, no horizon), assets/fig-orion.png, assets/fig-dog.png, assets/fig-scale.png
  (2D silhouettes, keyed transparent, 320 wide). Sources: /downloads/sky-up.png, fig-orion.png, fig-dog.png, fig-scale.png.
- Book content confirmed: p16 = 9B intro (النجوم كنقاط → خطوط تخيّلية → أشكال → كوكبات; أوريون شخص / الكلب الأكبر حيوان /
  الميزان أدوات; «الخطوط تخيّلية، أما النجوم فموجودة في السماء»). p17 = أوريون والكلب الأكبر: ثلاث نجوم مصطفة في وسط
  أوريون (تشبه الساعة الرملية)، امتدادها يوصل للشعرى اليمانية في الكلب الأكبر، الشعرى أشد النجوم سطوعًا. p18 = اكتشف بنفسك.
- Next: read p19 (تدريبات الدرس ٩ب) for 6-8 questions, then build lesson09b.template.html from the 9A shell.

## 9B page map corrected (05:28)
- p19 = 9B lesson body still (الملاحظات والنتائج / التحليل والاستنتاج / جرّب وأجب / اكتشف الخطأ). NOT exercises.
- **p20 = «تدريبات سلاح التلميذ — الدرس الثاني» (9B)** ← source of the 9B quiz. 5 exercise blocks:
  اختيار من متعدد (3) / صح وخطأ (3) / أكمل بالبنك (1 بـ٣ فراغات) / اكتب المصطلح (2) / علل (3).
- src/lesson09b.quiz.md = 8 chosen questions verbatim + bank. src/lesson09b.narration.md = 6 narration lines.
- Next: build lesson09b.template.html from the 9A shell (sky-up.jpg + 3 figures, 2 variables, 6-cell table), build09b.py, test both sizes, publish, screenshots.

## 9B COMPLETE and live (05:31)
- https://myfirstarabic.github.io/science-explainer/lesson09b.html — 1,617 KB, 6 clips, 4 images, verified live
  (title, 6 table cells, 6 audio, 4 images, sim intro).
- Real clip durations patched into DUR: [7.44,12.12,11.60,10.84,12.00,14.12]; DUR+0.8s fallback timer if audio is missing.
- Figures: source PNGs were ALREADY transparent; the old white-key routine made them opaque (dark boxes). Fixed by
  using the source alpha + alpha bbox crop. Do NOT run the white-key flood fill on transparent sources.
- Phone CSS (<=820px): rail = single-column grid, chips nowrap 12px, table 3 cols x 2 rows full width.
- Tests: drive9b.js (intro), _play9b.js (clicks try) -> 60/61 fps, 0 errors, all boxes in viewport both sizes.
- build09b.py: 0-or-6 clip guard, globs /downloads/beat-09b-NN*.mp3.
- Next lesson: 9C. Read its book pages first (p21 onward), lesson's own Selah El-Talmed exercises, then build.

## 9C COMPLETE and live (05:38)
- https://myfirstarabic.github.io/science-explainer/lesson09c.html — 1,344 KB, 6 clips, verified live (title, 6 audio, 12 cells).
- Book: p22 السطوع/القدر + p23 الألوان والحركة الظاهرية + p24 نشاط + p25 ملاحظات + **p26 = تدريبات سلاح التلميذ (الأسئلة)**.
- Scene: sky-up.jpg cover + canvas-drawn horizon ridge, palms, fixed house landmark; big star (mag x colour) at
  (215,255); Orion drifts TIME_X=[740,520,300] with fixed internal shape.
- Variables: mag(3) x col(3) = 3x3 table with headers; separate 3-cell time strip. Cells fill on reach only.
- Build: build09c.py (single sky image, 0-or-6 clip guard). Tests: test/t9c.js W H intro|play|change.
- Durations: [9.04,14.96,9.60,13.60,14.04,7.88].
- Page map so far: p14 = 9A selah, p20 = 9B selah, p26 = 9C selah. 9D starts after p27 (not read yet).

## NEW DESIGN DIRECTION (05:56) — official template for every lesson
Mahmoud sent a mockup: 3D stylized (Pixar/Nintendo), soft volumetric light, glossy rounded shapes, glass header,
pill buttons, dark-navy activity table, big yellow «خذ الأسئلة», lesson-progress dots at the bottom. His words:
«هو ليه تفكيرك ضيق أوي، ممكن الدنيا تبقى أنعم وأسهل وشكلها أحسن من كده». Parent: this becomes the official
template for ALL lessons; only the scene, the table and the questions change per lesson.

- Shell (fixed): glass header (title + small icon, «إعادة الشرح» + «خروج» pills), hero scene, activity table card,
  big yellow CTA, bottom row = round play button + lesson-progress dots.
- Scene = layered PNGs generated with `tools image create` (same camera + lighting), composed in HTML/canvas so the
  child really changes things. Assets for 9A: assets/sky3d.jpg (rooftop night, 1672x941, q84) and
  assets/moon3d.png (full 3D disc, background keyed out, 700x694). Phase = same disc + shadow ellipse
  (offset cx + (1-sh)*2R, rx 1.03R) so the moon's own shape never changes.
- Scene height: 46vh with min-height 250px (never computed from another element's height). Card is a flex column;
  the grid scrolls inside .gridwrap and the CTA stays pinned. Landscape (<=520px height) has its own compact block.
- Build: `python3 build09a3d.py` -> lesson09a.html (sky3d.jpg + moon3d.png + 6 clips + QUIZ array pulled from the old
  9A template into /tmp/qs9a.js). Test: `node test/t9a3d.js W H intro|narr|beat4|free`.
- Verified 05:58: no console errors, 60-61 fps, no overlap of CTA/play at 360x640, 360x800, 390x844, 412x915,
  740x360 landscape; table fills only on reached states; beat 4 steps هلال -> تربيع -> بدر.
- NOT PUBLISHED yet: waiting for Mahmoud's approval of the first screenshot.
- NEXT: extract this shell into one shared template (shell CSS + shell JS + per-lesson slots: scene, table, quiz),
  then rebuild 9B, 9C and the review on it.

## 2026-12-30 06:20 — 9A: audio-clock sync + DOM scene + moon drag (published)
- Measured (30s narration, 360x800, DPR2, 6x CPU throttle): before canvas+setTimeout avg 55.5fps / p95 33.3ms / 31 frames >33ms / captions 130ms early (3.17s vs 3.30s, 6.47 vs 6.60). After: 58.7fps / p95 16.8ms / 12 frames >33ms / captions at 3.31 and 6.61 (10ms).
- Real causes: (a) setTimeout timeline independent of audio; (b) per-frame canvas repaint + word.offsetHeight read + style.top/left write + createRadialGradient each frame; (c) free play had no handle and the moon tap was a no-op bug.
- Renderer now: DOM/CSS scene (sky img + .moon img + .mshadow circle + .glow), transform-only writes, one rAF loop reading audio.currentTime, one preloaded <audio>/Audio element per beat (warm staggered 700ms from play start — warming at page load tanked fps to 35).
- Free play: moon is the handle (pointer events + touch-action:none), horizontal = date (drag LEFT = later date, matches RTL column order), vertical = time; labels above moon show phase + «ليلة ٨ • ٩ مساءً»; table auto-fills with gold pop + scrollIntoView; tap fallback (moon = next date, sky = next time); settles back onto arc on release.
- Scene data change: scene.shadow replaced by scene.lit = [0.26, 0.5, 1.0] (lit fraction); mshadow translateX = lit*100.
- Drag test numbers: exact 1:1 per step (-18/-18, -14/-14 px) until the moon hits the scene edge; one left swipe = ليلة ٣ → ليلة ١٥ (3 cells); vertical ٧ مساءً → ١ الفجر; no page scroll.
- Known nit: on 360x800 the 4th table row is partially clipped after the auto-scroll (reachable by scrolling the grid).
- Tests: test/perf.js (fps, longtask, caption-vs-audio timeline), test/drag.js (real CDP mouse + touch drag, taps, screenshots).

## 2026-12-30 06:24 — 9A content fix: real day-of-month phase map (published, v5/v6)
- scene data now: days:[3,8,15], day_min:1, day_max:15, lit_by_day:[0.05..1.00] (15 values), phase_map:[1-2 هلال رفيع, 3 هلال, 4-7 أحدب متزايد, 8 تربيع, 9-14 أحدب متزايد, 15 بدر]. scene.shadow/lit removed.
- renderer: cur.d is a continuous day 1..15; litAt(day)=piecewise lit_by_day; phaseAt(day)=phase_map; nightLabel = «ليلة N» in Arabic-Indic digits; a table cell fills only when round(day) is exactly one of days[] (so ليلة ١٠ fills nothing); cell text always uses its own column name.
- narration set.night:i now maps to days[i] (3/8/15).
- layout: ≤420px cells 32px + grid gap 4; ≤680px scene 36vh + cells 26px + gap 3 → table overflow measured 0 at 360x800 and 360x640 (was 2px / 23px).
- hint is now a single-line pill «اسحب القمر بإيدك…» (was a 2-line block clipped at the scene top).
- drag sensitivity now 30px per day (was ~101px per night) so the morph is visible; ~7 days per swipe.
- live verified: day 10 → «أحدب متزايد» lit 63.5%, cells stay 2; day 15 → «بدر» lit 100%, cells 3.

## 2026-12-30 06:27 — 9A: drag must stay put + live label (published v7)
- Bug 1 cause: the render loop had a "settle back onto the arc" step that ran after pointerup → the moon drifted back to the arc position (looked like it returned to start). Removed; on release the values snap to the nearest whole night/time and the moon stays exactly where the finger left it.
- Bug 2 cause: the phase word only updated in "play" mode, and play mode was only entered when narration was running — a child dragging from a cold page (or after pausing) stayed in "intro" so the word never changed. Now pointerdown always calls endNarration() → play mode, and setWhen() drives the word from the live day.
- Verified (test/stay.js, real CDP mouse drag + release): moon position identical before/after release at 360x800 (75.2,130.8) and 360x640 (75.2,48.2); label changes mid-drag (أحدب متزايد → تربيع; ليلة ٦ → ليلة ٨). Live check: day 8 + 9pm → «تربيع», «ليلة ٨ • ٩ مساءً», 3 gold cells.
- 9B spec approved by Mahmoud: the child draws star-to-star connections by hand; lighting increases with each connection; the constellation name appears when the set is complete; plus a names list where tapping a name auto-connects and shows the name. Send screenshots BEFORE publishing 9B.

## 2026-12-30 06:41 — 9A drag span (published v8) + binding lesson order
- Defect 3 cause: drag distance was a fixed px-per-night, so a 336px-wide scene could not reach night 15.
- Fix (template-level, in the shared renderer): drag mapping is tied to the scene width — scene.days_per_width (default 40) → one full width of drag = the whole month; scene.times_per_height (default 6). Also: cells fill when the child PASSES over a landmark night (reachRange), not only when stopping exactly on it.
- Month extended to 29 with the waning half (scene.day_max 29, lit_by_day 29 values, phase_map 16-21 أحدب متناقص / 22 تربيع أخير / 23-28 هلال أخير / 29 محاق) and scene.mirror_after 15 flips the shadow to the other limb after full moon. Awaiting Mahmoud's OK; reverting to 15 is a one-line change.
- Verified with real mouse drags: 360x800 and 360x640 → one swipe = ليلة ٢٩ «محاق», reverse = ليلة ١, day 15 = «بدر», 3 gold cells. Live: day 29 → «محاق», lit translateX(-3.5%).
- BINDING ORDER from Mahmoud (curriculum order): 9A (done) → 9B (approved spec: hand-drawn star connections, stars brighten per connection, name on completion, names list that auto-connects) → 9C (send narration text first) → chapter 10 (10a/10b/10c) → chapter 11 incl. redoing the lamp lesson on the new template. No new lesson before the previous one is finished and its screenshots approved.
- 9B: build, send screenshots BEFORE publishing.

## 2026-12-30 06:44 — 9A lit limb + edge clamp (published v9)
- Lit limb was mirrored: fixed to the book p11 figure / northern-hemisphere rule — waxing (days 1-15) lit on the RIGHT (mshadow translateX negative), waning (16-29) lit on the LEFT. Verified live: day 8 → -49.5%, day 22 → +50.5%.
- Edge clipping: the old clamp padded only the disc; the dashed ring sits 14% outside it. Pad is now R*1.18+2 so the disc and its ring stay inside the scene. Measured inside=true at both 360x800 and 360x640 at the extreme right position.
- 9A now closed pending Mahmoud's OK on the day8/day22 screenshots at both sizes. Next: 9B per the approved spec (hand-drawn star connections, stars brighten per connection, constellation name on completion, names list that auto-connects), screenshots BEFORE publishing.

## 2026-12-30 06:48 — 9B built locally (NOT published, awaiting approval)
- New scene type "stars" in the shared renderer (data-driven): scene.stars[] (id,x,y,big), scene.groups[] (name, shape, stars, edges, label), scene.belt {from,through,to}, per-column table templates (T.templates[ci]).
- Interaction: drag star→star draws a live line that follows the finger; valid edges connect (line on, both stars brighten), invalid pairs do nothing; a group completes → its name label pops + table col 2 fills; touching any star of a group fills col 1. Names list chips auto-connect a group edge by edge and show its name. Belt guide (dashed gold) appears when Orion completes; the belt line is collinear with Sirius by construction (b1 0.18,0.44 → b3 0.28,0.48 → sirius 0.80,0.688).
- Narration beats: 6 clips (7.44/12.12/11.60/10.84/12.00/14.12s); beat 2 connects Orion's 7 edges at 1.2..8.8s, beat 5 the Canis edges + belt guide, beat 6 the Libra edges + all names. Verified with the audio clock: on 1→3→5→6→8 within 10.3s, name at the end of beat 2, 0 errors.
- Table: rows = the 3 constellations, cols = «النجوم لوحدها» ({n} نجوم) / «بعد التوصيل» ({shape}). Quiz: 8 items from ص٢٠.
- Verified with real mouse drags at 360x800 and 360x640: 3 hand connections = 3 lines + col-1 cell; invalid pair = 0 change; chip tap = full group + name + col-2 cell; 4 cells after two chips; no clipping; 0 errors.
- Gotcha fixed twice: any `var` used by a function called early (STAR, nt, drag) must be declared above the call — hoisting gives undefined, not the initializer.
- Header icon for 9B is a sky thumbnail (no 3D star asset yet); offered to make one.

## 2026-12-30 06:50 — 9B five fixes (still unpublished)
1. Duplicate name removed: connect() no longer calls setWord; the constellation name lives only in the .gname label next to the constellation. Top caption stays the narration word.
2. Names list moved out of the scene: .names is appended to #app right after the scene (static flex row between scene and card), so no stars are covered.
3. Sirius is a star, not a disc: scene.stars[].spark → .star.spark (9px white-blue core + 4-point flare via :before/:after), distinct from the 9A moon.
4. Dock highlight: 09b stepper_now back to 0 so the science flask is lit in every lesson.
5. Header icon: generated assets/star3d.png (PIL: radial gold body, specular highlight, bottom shade, warm rim, glow) and build_lesson.py now collects DATA["icon_asset"] into the asset map (it was only looking inside scene.*, which is why 9B first showed an empty square).
- Verified 360x800 and 360x640: 3 hand connections, name once beside the constellation, chips under the scene, sparkle Sirius, flask lit, 4 cells after two constellations, no clipping, 0 errors.

## 2026-12-30 06:52 — 9C built locally (unpublished)
- Reuses the stars scene with a new `drift` extension: scene.drift {group, arc[3], times, places} — the constellation's stars+lines+label translate together along the arc; scene.landmark {x,y,label} draws a fixed minaret; stars[].info {name,mag,color} gives tap cards (.scard).
- Interaction: drag the constellation east→west (1 scene-width*0.35 per step, so one swipe covers the whole arc); tap a named star → its card (القدر/اللون); table fills per reached position (3 rows × 2 cols: مكانها / شكلها=«زي ما هو»). No names list in 9C (hidden when DRIFT is set) and the constellation starts fully drawn.
- Narration: beats 5/6 set drift 1 then 2 (eased from the audio clock); beats 2–4 pop the star cards.
- Verified: 360x800 and 360x640 → one swipe east→west, label ٧←٩←١١, 6 cells, no clipping, label never collides with the top caption (clamped to y>=0.27), المنارة label above the tower; apply({drift:1|2}) works with 0 errors.
- Content check of pp.22–25 confirmed to main: القدر/ترتيبه، الألوان، اللون≠السطوع، الحركة الظاهرية شرق→غرب، ثبات الشكل؛ «ليه النجوم ما بتظهرش في النهار» NOT in the lesson (only "strong lights make faint stars hard to see", kept in the question bank).

## 2026-12-30 06:58 — 9C label + minaret fixes (parent review round 1)
- Constellation label is now placed by measurement, not a fixed offset: `placeGname()` reads the group's star box at the current drift position, the caption/hint band and the landmark box, then takes the first free candidate (above → below → right → left → nudged above) with a 12px margin; it re-runs on every drift frame, on every label text change, on resize and after 80/400/1200ms (layout settle).
- Measured at 360x800 and 360x640 at 7pm/9pm/11pm: 0 label-star intersections, 0 label-caption intersections, 0 label-landmark intersections, label inside the scene in all 6 cases.
- Landmark redrawn as inline SVG (44x88 viewBox): plinth, tapering shaft with a moonlight rim, balcony with posts, lantern + spire on top, warm glow. Anchor changed to the tower base (translate(-50%,-100%), y 0.88) and the «المنارة» label sits 5px under the base.
- Bug found while checking: `.hint` was absolutely positioned with left:50% only, so it shrink-to-fit at half the scene width and its text was clipped/wrapped into overlapping lines. Fixed with width:max-content + max-width:94%; hint text shortened to one line. NOTE: this touches shared CSS, so 9B's built file still has the old hint (left untouched on purpose); it will pick the fix up when it is rebuilt.
- Drag re-verified after the changes: 360x800 and 360x640 → one swipe 7pm→11pm, 6 cells filled, 0 errors.

## 2026-12-30 09:20 — 9A: drag range, help return, narration not interrupted (local only, NOT uploaded)
- The moon is now the state itself: x = the night of the month (left = later), y = the time of night on the sky arc. `dayAtX()` reads the night from where the moon actually is, so the scene's two pads are exactly day 1 and day 29. Before, the day was a finger delta needing a full scene width while the moon clamped at the pad, so the child ran out of room.
- R = 13.2% of the smaller side (was 14.5%) so the travel is longer; the dashed ring still never clips.
- Measured travel: 360x800 230px (68% of the scene width), 360x640 262px (78%), 430x880 278px (68%); right edge = night 1, left edge = night 29 on all three.
- The help chip «اسحب القمر بإيدك…» (+ ring pulse) comes back 6s after the child lifts a finger (`scheduleIdleHint`), stays hidden while the narration plays, and re-arms when the story ends.
- Dragging no longer calls `endNarration()`: the audio keeps playing through a touch/drag; narration beats still set their own state; a tap during narration no longer jumps the day.
- The moon does not move on lift (mx identical before/after release at all three sizes).
- Proof: test/proof.js drives real CDP mouse drags and saves consecutive frames + meta-<size>.json; test/strip.py tiles them into shots/proof/strip-<size>.png (4 rows: range / help return / narration+ drag / all three together).
- Regression: test/day.js at 360x800 (nights 8,15,29) → table overflow 0; full-page 360x640, 360x800 and 1024x768 look unchanged, 0 errors.

## 2026-12-30 09:30 — 9A PUBLISHED (v11) + one more fix found live
- Live: https://myfirstarabic.github.io/science-explainer/lesson09a.html — verified on the deployed page (dayAtX / scheduleIdleHint / ratio .132 present; a real drag on the live page reached night 29 at the pad edge).
- Extra fix before the second upload: `apply()` now clears `pos.live` when the story sets a day/night/time, so the moon follows the story instead of staying where the finger left it while the labels show another night (verified live: story sets night 8 → moon moved to mx 904).
- Upload gotcha: a repeated upload in the same browser session is renamed by the page to "lesson09a (2).html" etc. The name is clean in a fresh lease — always upload with a fresh cloud-browser session, and read the file name on the page before committing.
- Repo also contains lesson09b.html and lesson09c.html, both reachable by direct URL (not uploaded by this run; index.html still the old lamp lesson and does not link them). Reported to main; deletion needs the user's word.

## 2026-12-30 09:34 — 9A narration-vs-motion audit (open work)
Root cause found: the moon's x is tied to the NIGHT (day), so the story can never move it east→west. Audit of the six lines: 1,2,3,6 wrong (no motion at all in beats 1-3, and "sets in the west" is impossible), 4 half (the disc changes right but the moon jumps sideways), 5 correct.
Planned redesign (NOT built yet): x = the hour (right = east 7pm → left = west 1am), y = the arc height, the moon always on the arc; horizontal drag = hour, vertical drag = night (the disc changes); a thin dashed arc + faint horizon, no clipping at 360x640; time steps added to beats 1-3 so the moon moves line by line; then a full-story frame capture at 360x640 / 360x800 / 430x880.
Live page still the 09:30 build (drag + help + narration fixes only).

## 2026-12-30 09:36 — 9A: moon on the sky track + touch locked during the story (local, unverified)
- Moon position is now purely a function of the hour: x = right(east, 7pm) → left(west, 1am), y = the arc height (TY mapped into the padded box). The night only changes the lit part of the disc.
- Drag after the story: horizontal = the hour along the track, vertical = the night. Touch is ignored entirely while the narration plays (`onDown` returns if nt.active).
- A thin dashed track is drawn as an SVG path through the arc (`drawArc()` in measure()), 1.6px, 36% opacity, inside the pad so it never clips at 360x640.
- Still to do: time steps in beats 1-3 of data/lessons/09a.json (they currently have no motion), then the full-story frame capture at 360x640/360x800/430x880, the sentence→motion table, and the touch-locked proof. Nothing uploaded; live page is the 09:30 build.

## 2026-12-30 09:37 — 9A arc made symmetric + new single-line UI decided
- `moonY()` now uses a sine arc (`scene.arc = {base:0.66, amp:0.46}`), not the TY polyline: symmetric ends, peak exactly at the middle of the night (midnight).
- Measured at 360x640 (fraction of the scene width from the east edge): 7pm 0%, 9pm 33%, 11pm 67%, 1am 100%; heights 60.8 / 34.2 / 33.6 / 60.3 % ; midnight peak 20% at x 50%.
- Mahmoud decided (09:37) to REPLACE the 3x4 table with one live line: «ليلة ٨ · ٩ مساءً · القمر على ٣ قبضات من الأفق» + a thin progress line (st.seen stays the record: «وصلت ٧ من ١٢ حالة»). Fists: 1 at the arc ends, 5 at midnight, 3 at 9pm/11pm.
- Still to do: the single line + remove the table + time steps in beats 1-3 + full-story capture + the sentence→motion table + the touch-lock proof. Nothing uploaded; live is the 09:30 build.

## 2026-12-30 09:39 — 9A: table replaced by one live line (built, partially checked)
- The 3x4 grid is gone. A separate card under the scene shows one big line: «ليلة ٨ · ٩ مساءً · القمر على ٣ قبضات من الأفق» + «وصلت ٤ من ١٢ حالة» + a thin bar + a transient «✓ حالة جديدة».
- Progress is still `st.seen` (nothing lost); fists from the arc: 1 at the ends, 3 at 9pm/11pm, 5 at midnight.
- The in-scene label now shows only the phase word (the night/hour moved to the line below).
- Dock pushed to the bottom (`.dock{margin-top:auto}`), card compact (`flex:0 0 auto`).
- Checked at 360x640 and 360x800 (one line, no scroll, no clipping). NOT yet checked: dragging at the bottom of the scene while the line must stay visible; beats 1-3 still have no time steps; no full-story capture yet. Nothing uploaded.

## 2026-12-30 09:40 — mockups for the two-mode UI (static, not the lesson)
- Built `mock/mockup.html` (static, assets by relative path) + `mock/shot.js`; shots at 360x800: mode1 (الليلة: moon on the track, shape fixed, drag hint, «ليلة ٨ · ٩ مساءً · ٣ قبضات»), mode2 (الشهر: moon fixed, slider 1..29 at 22, gibbous waning lit on the left, «ليلة ٢٢ · ٩ مساءً · نفس المكان»), plus switch-closeup.png.
- Phase limb rule kept: waxing lit on the right (day 8 shadow translateX(-50%)), waning lit on the left (night 22 translateX(62%)).
- The mockup is NOT part of the lesson and is not uploaded.
- 9A lesson still unbuilt for the new spec: the single line is in, but beats 1-3 have no time steps, and the bottom-drag visibility test is still outstanding.

## 2026-12-30 10:01 — 9A rebuilt as the two-mode lesson (NOT uploaded)
- Renderer: `scene.modes` (park_time 1, fixed_night 8, key_nights [3,8,15]); st.view night|month; the visible moon reads cur.tv / cur.dv so mode 1 pins the disc to night 8 and mode 2 parks the moon at 9pm; easing gives a smooth morph on every switch.
- Card: live line + slider row (display:none in «الليلة») + per-mode note + per-mode progress (hours 4 / key nights 3) + bar + toast + CTA. Grid code removed from the lesson path; `fillCell` kept for the stars lessons.
- Mode bar `.mswitch` under the scene; the scene `.hint` is now the mode chip (always on, shows «جرّب بنفسك» for 4.2s after the story).
- Fists now come from `scene.fists` (the book's table 2/5/6/2), not the arc formula.
- `.scene` is the flexible element (flex:1, min 190) so nothing clips at 360x640.
- Beats 1-3 now carry time steps; beat 4-5 set view month; beat 6 returns to night at 7pm.
- Verified with test/two.js + test/story.js at 360x640 / 360x800 / 430x880: 0 errors, docH = winH, disc constant in mode 1, position constant in mode 2, touch locked during narration, line clear of the finger at the bottom drag.
- Shots: shots/two/story-strip-<size>.png, 360x800-m1-h1.png, 360x800-m2-n15.png, 360x640-bottom-drag.png, switch-closeup.png.
- Live page still on v11. Upload gated on the parent's word.

## 2026-12-30 10:04 — height = fists (linear), 9A still NOT uploaded
- The parent caught it: 9pm and 11pm had the same y but different fists (5 vs 6). The arc now follows the fist table: y(t) = pad + (arc.base - arc.amp * k) * spanY, k = (fists(t)-min)/(max-min), fists interpolated continuously between slots. arc = {base:0.68, amp:0.44}.
- Per-fist step is constant: 19.55px at 360x640, 28.57 at 360x800, 30.32 at 430x880; both ends exactly equal.
- The arc peak is now at 11pm (1/3 from the east), not the scene centre - a direct consequence of the book's 2/5/6/2.
- Fixed a layout shift: the «✓ حالة جديدة» toast reserved 0 height, so the card grew 15px and the scene shrank when a state landed. Now `.lvtick` is always 15px tall.
- Re-verified fit at 3 sizes: 0 errors, docH=winH, docW=winW, nothing clipped, with the toast on and off.
- test/heights.js measures hour -> y(px) -> fists at any size; shots/two/compare-9-11.png is the 9 vs 11 side-by-side.

## 2026-12-30 10:08 — 9A v12 UPLOADED and verified live
- Uploaded lesson09a.html (2,464,509 bytes) via the GitHub upload page on config-h; commit 83a7294 «Add files via upload» on main. File name stayed exactly lesson09a.html.
- Live: https://myfirstarabic.github.io/science-explainer/lesson09a.html — verified on the live page: 2 tabs, «الليلة» on, the chip, the slider, the single line, and settled heights 196.02 / 125.40 / 101.75 / 196.00 (2/5/6/2 fists, 23.6px per fist, disc translateX(-50%) in all four).
- Note: the cloud tab throttles rAF, so the easing needs a poll-until-settled read; do not trust a fixed sleep there.
- 9B/9C untouched. Both site outcomes reported, lease released.

## 2026-12-30 10:25 — one continuous journey + a frozen month part (NOT uploaded)
- Narration now drives the moon with keyframes (`sweep` / `sweepD` on a beat, ease-in-out per segment) instead of steps: the motion spans the whole sentence.
- Sweeps: beat1 t0->0.5 (7pm->8:30), beat2 0.5->1.75 (->10:45), beat3 1.75->3 (->1am, the 11pm peak inside it), beat4/5 no position change (shape only), beat6 frozen.
- «الشهر» holds the moon exactly where it stands: no park_time, no restore on the way back, no transition animation. The slider row keeps its height (visibility:hidden) so the scene never resizes and the pixel stays identical.
- Measured (test/smooth.js, 360x640): x 300.48 -> 256.65 -> 147.09 -> 37.52 monotonic, 0 backward steps, max 0.63px per frame; month beats 4/5 exactly x=37.52 y=144.25 with zero frame movement, identical to beat 3's end.
- The month line now shows the held hour («ليلة ٣ · ١ الفجر · نفس المكان»), not a fixed 9pm.
- Recording: shots/rec/strip-rec-360x640.png (12 frames every 3.5s). Fit clean at 3 sizes.
- Live page still v12 (fast motion). Upload gated on the parent's word.

## 2026-12-30 10:28 — the arc is inset from the scene edges (NOT uploaded)
- padOf() = R*1.14 + 8.5, so the disc + its dashed ring keep >= 8px from the scene edge on all three sizes (measured min 8.5px, at 7pm/right and in the month state at the left; 1am 10.1-10.5px).
- Re-measured the story at 360x640 after the change: x 294.59 -> 252.73 -> 148.07 -> 43.41 (0 backward, max 0.56px per frame), y 142.13 -> 118.18 -> 82.25 -> 78.30 (peak) -> 142.13, month beats frozen at (43.41, 142.13) = exactly beat 3's end.
- Fists: 15.97px per fist at 360x640 (6 = 78.3, 5 = 94.2, 2 = 142.1).
- test/edges.js measures the ring clearance per hour per size and captures the shots (shots/edges/).
- Live page still v12.

## 2026-12-30 10:31 — 9A v13 UPLOADED and verified live
- Commit 3735c6 «Add files via upload» on main; file name stayed lesson09a.html (2,465,574 bytes).
- Live: https://myfirstarabic.github.io/science-explainer/lesson09a.html — verified on the live page: 1am ring clearance 9.2px, the month mode holds x=52 before/after the switch, 2 tabs, the month line, the slider, the counter.
- Both site outcomes reported, lease released.
- 9B/9C untouched.

## 2026-12-30 10:41 — 9B moved onto the new card (in progress, NOT ready)
- Renderer: the mode bar, slider, month view and the moon's line are now guarded for !IS_STARS. Stars get their own single line (group name · «k من n خطوط» · «كمّل التوصيل» / «ابدأ التوصيل» / «✓ تمام»), the progress «وصلت n من m كوكبات», the chip carries D.hint, the note is hidden (it duplicated the chip), the slider row is hidden.
- Built lesson09b.html (1.86 MB) with build_lesson.py 09b. Fit clean at 360x640 (scene 301, card 148) and 360x800 (scene 368).
- Hand-tested at 360x640 with real mouse drags: s1->s2 draws one line, brightens both stars, the line reads «أوريون «الصياد» · ١ من ٧ خطوط · كمّل التوصيل»; tapping the «الميزان» chip auto-connects its 4 edges, shows the name, progress «وصلت ١ من ٣ كوكبات».
- TODO: narration pass for 09b (touch lock during, connections spread over the sentence), the all-done state, 430x880, the full interaction recording at 3 sizes, the quiz check (8 items from ص٢٠), then report «جاهز» (no upload until the parent says).

## 2026-12-30 10:44 — 9B fixes from the parent's review (still in progress)
- Label follows its constellation: placeGroupName() computes the group's bbox and puts the label above (or below when the top band is taken by the chip), clamped inside the scene; called on completion, on resize and 400ms after init.
- The single line follows the last touched group (STAR.last): «الميزان · ٤ خطوط · ✓ تمام» after tapping its chip.
- Stars: 19px + a halo + a 1.5px outer ring; the scene gets a bottom gradient (.scene.stars:after) so the town lights stop reading as stars.
- Fixed a real overlap: the narration caption (.word.solo) sat on the chip. Now the chip hides while narrating (.scene.stars.narr) and the caption hides in play mode (.scene.stars.play). The chip no longer disappears when the child touches a star.
- Fit: 360x640 (scene 301, card 148), 360x800 (368), 430x880 (405) — 0 errors, docH=winH, nothing clipped.
- TODO: the full interaction recording at 3 sizes, the 09b narration check (connections spread over the sentence), the all-done state, the quiz (8 items from ص٢٠), then «جاهز».

## 2026-12-30 10:47 — 9B READY (built, hand-tested, not uploaded)
- The instruction/caption bar now sits OUTSIDE the scene (a thin bar above it, `.hint.bar`), so nothing covers the stars. During the story the bar carries the captions (setWord writes into it for stars); after it, «جرّب بنفسك» then the instruction.
- Labels: placeGroupName() puts each name above its constellation (below when the top band is taken), clamped inside the scene.
- The line follows the last touched group (STAR.last). Chips auto-connect; a completed group shows its name and marks its chip.
- endNarration -> starsReset(): the sky clears so the child draws it himself (the story had drawn all 3). Flagged to the parent.
- Stars 19px + halo + outer ring; .scene.stars:after dims the bottom 44% so the town lights don't read as stars.
- Verified with real mouse drags at 360x640 / 360x800 / 430x880: 0/3 -> 1 line -> 2 -> Orion complete (8 lines, name) -> 3/3 (16 lines, 3 names); 0 errors; docH=winH; scenes 264 / 368 / 405.
- Narration: captions in the bar, connections spread 9-17s (1..8 lines), 44-53s, 56s+; touch locked during (dragged, 0 lines drawn).
- Quiz: 8 items from ص٢٠, instant correction, next works.
- Shots: shots/b/strip-9b-<size>.png, 360x640-quiz.png, 360x640-step-*.png.
- Live page still has the old lesson09b.html. Upload gated on the parent's word.

## 2026-12-30 10:48 — 9B v9 UPLOADED and verified live
- Uploaded lesson09b.html (1,914,093 bytes); commit «Add files via upload» on main; file name stayed lesson09b.html.
- Live verified: the bar is outside the scene, 3 name chips, line «٣ كوكبات · ابدأ التوصيل», counter 0/3, no mode switch, docH=winH.
- Both site outcomes reported, lease released. 9C untouched.
- The parent approved the after-story reset (the sky clears for the child's turn).

## 2026-12-30 10:52 — 9B natural stars + UPLOADED
- Base stars: 11px, soft glow, a 4.2s twinkle (filter:brightness, so it never fights the inline opacity). The lit state (.star.lit, ring + halo, no twinkle) appears only when b >= 0.55, i.e. after the child joins that star or the story reaches it. Only sirius (spark) starts bright — it is the brightest real star.
- Rebuilt, hand-tested (real drags, chips, narration with touch locked), strip: shots/b/strip-9b-360x640.png.
- Uploaded lesson09b.html; live verified: 15 stars, 11px, animation twk, exactly 1 lit at start.
- Both site outcomes reported, lease released.

## 2026-12-30 10:56 — 9B stars made to look like real sky stars (built, NOT uploaded)
- Mahmoud: the tappable stars looked like white lit discs; they must look like the background's stars.
- Final look: base .star = a 4px crisp white point with a faint 3px glow and the twinkle; .lit = the same point with a bigger halo (0 0 9px), no disc/ring; .star.big 6px warm; .star.spark 5px + the natural cross flare. Hit area unchanged (84px via nearestStar).
- Tried 26px, 11px and 7px gradients first — all read as soft blobs in a zoomed crop; 4px crisp is what matches the art.
- Strip: shots/b/strip-9b-natural-360x640.png. Sent for approval; the parent must say «ارفع».
- lesson09b.html on the live page still has the previous (ringed) star build.

## 2026-12-30 10:58 — 9B natural stars UPLOADED (v11)
- lesson09b.html with 4px crisp star points uploaded; live verified: offsetWidth 4, border-radius 50%, background none, shadow 0 0 3px, animation twk, 15 stars, 1 lit.
- Both site outcomes reported, lease released.

## 2026-12-30 11:09 — 9B v12 uploaded (wake lock + try-now + touch stops story)
- lesson09b.html 1,919,443 bytes uploaded to main; live verified: `.pill.trynow` present, touch on #scene ends narration (__lesson.beat().active false), 'wakeLock' in navigator, title not clipped at 360.
- Header at ≤430px: 3 pills (174px) + full title (100px); icon hidden so «الكوكبات النجمية» fits whole.

## 2026-12-30 11:09 — constellation names are now a toggle (built, NOT uploaded)
- Chip tap 1 = autoConnect (draws the group), tap 2 = disconnectGroup (lines off, stars back to their base brightness, chip un-done, name hidden, belt off, cells cleared, STAR.last=null, paintLine).
- autoConnect got a per-group token so pending setTimeout lines are cancelled by a second tap.
- Hand test at 360x640 with real mouse taps on «أوريون «الصياد»»: before 0 lines / «وصلت ٠ من ٣» / 1 lit → after 1st 8 on (7 edges + belt) / «أوريون «الصياد» ٧ خطوط ✓ تمام» / «وصلت ١ من ٣» / 8 lit → after 2nd 0 lines / «٣ كوكبات ابدأ التوصيل» / «وصلت ٠ من ٣» / 1 lit / opacities back to 0.75 → after 3rd reconnects. 0 errors.
- Strip: shots/strip-9b-toggle-360x640.png. 9A and 9C rebuilt locally with the same renderer; not uploaded.

## 2026-12-30 11:09 — homepage built (NOT uploaded)
- src/home.template.html + build_index.py -> index.html (331 KB, sky3d.jpg embedded).
- Sections: header (العلوم · ٤ ابتدائي · ترم ٢), hero (العام الدراسي ٢٠٢٦/٢٠٢٧ + برنامج العلوم التفاعلي), then chapters ٩ (٩أ/٩ب live, ٩ج soon), ١٠ (١٠أ soon), ١١ (١١أ = the old lamp lesson, needs lesson11.html on the repo).
- docH 975 at 360 wide (scrolls ~1.5 screens), no horizontal overflow, 0 errors, rows 64-75px.
- The root index.html is currently the lamp lesson; publishing the homepage moves it, so lesson11.html must go up in the same commit.
- Lesson rows read localStorage sci_seen_<id> / sci_done_<id> to show «اتفتح» / «خلصت» — the lessons do not write those keys yet (TODO when the homepage is approved).

## 2026-12-30 11:09 — RULE from Mahmoud: narration must be full tutor-style
- «الانقراض الشرح يكون وافى مش ينقى النقط المهمة فقط كانك مدرس خصوصى» — every lesson from now on: each scene element gets its own explanation with cause, result and example; terms are said and explained, not just named; no summary-only lines.
- Applies to 9C and everything after. Parent offered the ministry-book pages for the extinction lesson (grade 4 and 6) — ask for them when that lesson comes up.

## 2026-12-30 11:16 — book audit 9A/9B: gaps found (no upload)
- Read p13–15 (9A) and p18–21 (9B). 9A: p13 = observations/results/analysis + «اكتشف الخطأ» (count fists from the horizon, not from the top of the tree), p14 = تدريبات سلاح التلميذ, p15 = تدريبات الكتاب المدرسي. 9B: p18 = activity «هيّا نبحث عن كوكبتين», p19 = results + «اكتشف الخطأ» (الشعرى اليمانية ليست من نجوم أوريون), p20 = تدريبات سلاح التلميذ, p21 = تدريبات الكتاب المدرسي.
- GAPS 9A (in the book, not in the narration): (1) «الحركة الظاهرية» as a named term + definition; (2) the landmark/reference mark (العلامة المرجعية) and why a fixed tree is used; (3) two observations the same night compared; (4) repeat after 6–8 days to see the shape change; (5) the moon can be observed by day too; (6) direction stays east→west whatever the shape; (7) safety: observe at night from a safe place with an adult, never look at the sun.
- GAPS 9B: (1) the search activity and the general rule «نمط نجوم كوكبة معروفة يدلّك على كوكبة قريبة منها»; (2) the misconception: الشعرى اليمانية مش من النجوم الثلاثة المصطفة في أوريون; (3) safety at night.
- Narration text edits: 9A beat 3 «يرتفع عن الأفق ثم ينزل ناحية الغرب» (book wording). Day numbers 3/8/15 KEPT — Mahmoud said «عادى ارقام الليالى سهلة» (11:16). Only beat 3 needs new audio + re-timing.

## 2026-12-30 11:17 — 9A/9B narration rewritten with the book gaps (WAITING ON AUDIO)
- 9A is now 9 beats (was 6): 1 الحركة الظاهرية (term+definition), 2 الشرق→الغرب, 3 الارتفاع (book wording), 4 العلامة المرجعية + رصدين 7م/8م, 5 هلال/تربيع/بدر (day numbers KEPT), 6 الجزء المضاء, 7 الاتجاه ثابت + التكرار بعد 6–8 أيام, 8 الرصد نهارًا + السلامة, 9 جرّب بنفسك.
- 9B is now 9 beats (was 6): 1–3 unchanged, 4 نشاط الخطوتين + الشعرى مش من أوريون (NEW), 5–7 unchanged (reordered), 8 القاعدة العامة + تصحيح الغلطة (NEW), 9 السلامة (NEW).
- Audio files renumbered in /downloads so the kept clips sit at their new indices (old files kept as old-beat-*.mp3). MISSING and waiting on main: beat-09a-01, -03, -04, -07, -08 and beat-09b-04, -08, -09.
- `tools speak` is main-agent only (confirmed), so the parent generates.
- When the clips land: rebuild data/lessons/09a|09b.json narration beats (9 each) with real durations, re-time the sweeps, hand-test at 360×640/800, strips, then report. No upload without the parent's word.

## 2026-12-30 11:17 — homepage accordion built, upload blocked
- index.html rebuilt as an accordion: 7 chapter rows only (closed), tap opens that chapter's lessons, only one open at a time, tap again closes. Verified with real taps: closed 0 rows / 934px, ch9 open 3 rows / 1155px, tap ch12 → ch9 closed and ch12 open (0 rows) / 973px, tap again → 0 open. Strip: shots/strip-home-accordion-360.png (sent to the parent, who approved).
- Upload blocked: the config-h saving browser is still held by my earlier lease L-b4uuq7… and I cannot use or release it. Retry the upload when it is free.

## 2026-12-30 11:22 — homepage accordion LIVE + 9A/9B rebuilt with 9/7 beats (not uploaded)
- index.html replaced on main (deleted the old file first, then uploaded): live at https://myfirstarabic.github.io/science-explainer/ — 7 chapter rows only, accordion, one open at a time, «٧ فصول · ٢٠ درس». Verified in the live AX tree.
- 8 WAVs from main converted to 64k mp3 and renamed to the new beat indices; kept clips moved to their new numbers (old copies kept as old-beat-*.mp3).
- 09a.json = 9 beats with the real durations (26.92, 7.04, 12.88, 29.28, 9.64, 5.92, 20.68, 16.84, 8.36); 09b.json = 7 beats (7.44, 12.12, 11.6, 26.84, 14.12, 18.72, 9.44). Old 9B beats 4+5 folded into the new activity beat.
- Rebuilt: lesson09a.html 3340 KB (9 clips), lesson09b.html 2090 KB (7 clips).
- Play-through at 360x640: 9A captions الحركة الظاهرية → من الشرق للغرب → الارتفاع بيتغيّر → العلامة المرجعية, moon 7pm→1am, landmark beat shows «قبضتين من الأفق»; 9B captions النجوم → خطوط متخيّلة → كوكبة نجمية → أوريون, belt highlighted at step 2. 0 errors.
- NOT verified: the last 5 beats of 9A and last 4 of 9B were not listened to end-to-end (same code path). Strips: shots/strip-9a-9beats-360.png, strip-9b-7beats-360.png.
- Uploads still gated on the parent's word.

## 2026-12-30 11:25 — edition question OPEN (blocking upload)
- Mahmoud asked «الكتاب اللى بتقرى منه ده سنة كام». Honest answer sent: no cover, no copyright/edition page among the files (/downloads pages run p10–p38 only), and no date printed in any page header (only الصف الرابع الابتدائي / العلوم / الفصل الدراسي الثاني / chapter name). The 2026/2027 year came from the parent's brief and TOC, not from my own reading.
- What I can prove: the pages match the parent's TOC order (p10–15 = 9A, p16–21 = 9B, p42 = chapter 10 lesson 1, p49 still chapter 10).
- Waiting for: a photo of the cover + the إهداء/rights page. No upload of 9A/9B until that is settled.
- Audio check done before the interruption: all 16 mp3 durations match the parent's numbers exactly (no truncated clip). Full play-through of every beat was interrupted by the run limit.

## 2026-12-30 11:47 — 9A (9 beats) and 9B (7 beats) UPLOADED and verified live
- Both files were deleted first (the /delete/main/<path> page + the modal's final «Commit changes» — clicking only the page-level button does NOT commit), then re-uploaded together in one commit.
- Live: lesson09a.html beats=9, first cap «الحركة الظاهرية»; lesson09b.html beats=7, first cap «النجوم»; both with the try-now pill.
- Full play-through verified before upload: 9A all 9 beats in order with the moon 7pm→1am and the phases 3→8→15 then back to 8; 9B all 7 beats with the lines drawn one by one and the belt highlighted. 0 errors. All 16 mp3 durations match the parent's numbers exactly.
- Edition question closed by the parent: continue on سلاح التلميذ; 20 قطر الندى pages are an extra reference only (القدر/سطوع/تواريخ الكوكبات).
- Sent the parent 6 PNGs of the book's star pages (p16, p17, p22, p23, p24, p25) with one line each.
- GitHub lesson-file updates: DELETE first then upload, and the delete needs the modal's final «Commit changes» button. Uploading over an existing name gives «name (2).html».

## 12:27 — الأصوات التفصيلية الجديدة + تزامن الصوت مع الحركة

**قاعدة جديدة من محمود (واجبة على كل الدروس):** الشرح الصوتي تفصيلي كامل (كل فكرة بسببها ونتيجتها ومثالها)، مش أهم النقط. وكمان: الكلام والحركة متزامنين، الحركة سلسة، وتغيير الطفل بيطابق اللي على الشاشة بالظبط.

**اللي اتعمل:**
- نص تفصيلي جديد لـ٩أ (٩ مقاطع) و٩ب (٧ مقاطع) في `src/lesson09a.narration.v2.md` و`src/lesson09b.narration.v2.md`. ٩ج كان تفصيلي من الأول (`src/lesson09c.narration.md`).
- الأصوات الجديدة وصلت wav من main → اتحولت mp3 (mono 24k, 48 kbps) في `/downloads/beat-09a-01..09.mp3`، `beat-09b-01..07.mp3`، `beat-09c-01..10.mp3`. القديمة اتنقلت لـ`prev-beat-*` و`old-beat-*`.
- المدد اتحدّثت في JSON من الملفات نفسها، وكل `steps`/`sweep` جوه المقطع اتعملها إعادة مقياس نسبية على المدة الجديدة.
- ٩ج اتبنى من الأول على النص التفصيلي: ١٠ مقاطع بكابشنات الكتاب، ومتغيّرين في إيد الطفل (القدر + اللون) + الساعة.
- إصلاحات في المحرّك: عنوان المقطع كان مخفي تمامًا في دروس النجوم (`.scene.stars .word{display:none}`) → بقى `.scene.stars.play .word{display:none}` فالعنوان يظهر وقت الشرح ويختفي في اللعب. و`setWord` للنجوم بقى يكتب في `.word` مش في شريط التعليمات. وشريط التعليمات بيختفي وقت الشرح.
- ٩ج: `scene.vars` + `buildVarBar()` في المحرّك: صفوف أزرار القدر/اللون/الساعة + ١٢ خانة «جرّبت». القدر بيغيّر الحجم واللمعان (١.٧ / ١.٠ / ٠.٥٥ → ٨.٥ / ٥ / ٢.٨ بكسل)، اللون بيغيّر اللون، الساعة بتحرّك الكوكبة (lerp τ=٠.٢٥ث). `start_gate: true` في التلاتة.

**مقاسات:** ٩أ ٩ مقاطع ٣٦٩.٩ث (٤٦٤٢ KB)، ٩ب ٧ مقاطع ٢٤٢.٤ث (٢٧١٠ KB)، ٩ج ١٠ مقاطع ١٩٩.٧ث (٢٣٧٩ KB).

**اختبار:** كل درس: المدخل بيظهر، «جرّب على طول» → mode=play/active=false، وكل مقطع بيدخل بالترتيب وعنوانه صح، صفر أخطاء، على ٣٦٠×٦٤٠. الستريبات: `shots/strip9a-final.png`، `strip9b-final.png`، `strip9c-final.png` (اتبعتوا لـmain ١٢:٢٦).

**مش مرفوع.** الرفع مستني كلمة محمود.

## 12:29 — تصحيحات بعد مراجعة main لستريب ٩ج

- «١ كوكبات · ابدأ التوصيل» / «وصلت ٠ من ١» كانوا بقايا منطق توصيل الكوكبات في ٩ج → السطر الحيّ بقى «القدر الأول · أبيض · ٧ مساءً» عبر فرع `VARS` في `paintLine()`.
- وميض «جرّب بنفسك» (٤ ثواني في `chipReveal`) بقى ما بيظهرش لو الدرس عنده `hint` خاص به → ٩ب و٩ج بيعرضوا تعليماتهم. ٩أ لسه بيظهر (هو تعليمة النشاط هناك).
- حماية: `fillCell` بقت بتتجاهل نداءات التوصيل لما `VARS` موجودة (علم `vFill`)، فسحب نجوم في ٩ج ما بيعلّمش خانات «جرّبت».
- `data/lessons/09c.json`: `hint` على المستوى الأعلى (كان اتحط غلط جوه `scene`).
- الستريبات النهائية: `shots/strip9a-final.png`، `strip9b-final.png`، `strip9c-final.png` (اتبعتوا ١٢:٢٨).

**مش مرفوع.** الرفع مستني كلمة محمود. لما تجيل، المطلوب: رفع `lesson09a.html` (٤٦٤٣ KB)، `lesson09b.html` (٢٧١١ KB)، `lesson09c.html` (٢٣٨٠ KB) على `myfirstarabic/science-explainer` بطريقة delete→upload، والتأكد من الصفحات الحيّة، وبعدين report للـsites وrelease.

## 12:40 — اترفعوا (بعد «تمام» من محمود)

- اترفعوا على `myfirstarabic/science-explainer`: `lesson09a.html` (4.6 MB)، `lesson09b.html` (2.7 MB)، `lesson09c.html` (2.4 MB) — commit «Add files via upload» (٥٩ commits).
- **لقيت ٩ج مش موجود في الصفحة الرئيسية** (`src/home.template.html` كان فيه «لسه بيتعمل» بدون href) → اتصلح واترفع `index.html` كمان. دلوقتي الفصل ٩ فيه التلات دروس.
- تأكيد حيّ من المتصفح: 09a = ٩ مقاطع + مدخل + «الحركة الظاهرية»؛ 09b = ٧ + «النجوم»؛ 09c = ١٠ + «النجوم مش زي بعض» + متغيّرات. الرئيسية فيها روابط 09a/09b/09c/11.
- ملاحظة: GitHub Pages بيعمل كاش للصفحة الرئيسية ~دقيقة-دقيقتين؛ لو الرابط مش ظاهر استخدم `?v=2` أو استنى.

**التالي (مش متعمل):** الفصل ١٠ بعد موافقة محمود على ٩أ/٩ب/٩ج بالتجربة الحقيقية على موبايله.

## 13:01 — ملاحظتين محمود (اتعملوا في المحرّك المشترك، لسه مش مرفوعين)

1. **التحكّم في الصوت:** زرار 🔊 في الهيدر (`volBtn`) بيفتح `.volpop` فيه سلايدر 0–100% (`applyVol()` بتطبّق على كل الـplayers، `getPlayer` بياخد `VOL.v`، والتخزين في `localStorage["sci-vol"]`). الزرار بيغيّر شكله 🔊/🔉/🔇. مقاس: 40% → `audio.volume=0.4` وبيفضل بعد reload. القائمة بتتقفل بأي لمسة برّاها (`pointerdown` capture).
2. **علامة الإغلاق:** بقت ✕ (`pill xbtn`) بدل ⏻.

الاتنين متأكد منهم على ٩أ و٩ب و٩ج محليًا، **ومش مرفوعين** على الصفحات (زي ما محمود طلب: مع الدرس اللي بعده).

## 13:01 — درس ١٠أ «الأجسام التي تنجذب إلى المغناطيس»

- النص التفصيلي (١٠ مقاطع، ص٤٢–٤٥) اتبعت لـmain في `/tmp/n10/narr.md` (نسخة في الـworkspace على نفس المسار).
- الأسئلة (٨ من تدريبات سلاح التلميذ ص٤٦–٤٧ حرفيًا) في `/tmp/n10/quiz.md`.
- **مستني:** موافقة على النص + أصوات `beat-10a-01..10` + **١٠ صور** (مغناطيس + ٩ أجسام: مشبك، مسمار، مقص، ملعقة خشب، ألومنيوم، عملة نحاسية، كوب بلاستيك، ممحاة، ورقة) بستايل الدروس.
- مشهد ١٠أ المخطط: نوع مشهد جديد `magnet` — الطفل يقرّب المغناطيس من الجسم: المغناطيسي يطير ويلزق، وغير المغناطيسي يفضل مكانه ويتكتب «ما بينجذبش»؛ وجدول ٩ أجسام بيتعلّم لما يجرّب كل جسم.

## 13:06 — ١٠أ مبني ومتختبر (مش مرفوع)

- نوع مشهد جديد في المحرّك: `magnet` (`IS_MAG`/`NO_MOON` + `magInit/magTest/magReset`). الطفل يدوس على أي جسم → المغناطيس بيزحف له بسلاسة (`transition .6s`) → الجسم المغناطيسي يلزق («✓ انجذب») وغير المغناطيسي يهتز («✗ ما انجذبش») + شريط ٩ خانات بيتلوّن + السطر الحيّ «x من ٩ · y انجذب».
- `build_lesson.py` بقى بيضمّن `scene.objects[].asset` في الأصول (كان بينساهم).
- `assets/`: magnet.png + clip/nail/scissors/spoon/foil/coin/cup/eraser/paper.png — مولّدة بـ`tools image create` (ستايل 2D cel-shaded، خلفية اتشالت بـImageMagick)، 512×512.
- `data/lessons/10a.json`: ١٠ مقاطع بمدد الأصوات الحقيقية (42.32 … 37.88)، ٨ أسئلة من ص٤٦–٤٧، `start_gate:true`.
- اختبار: ٩ أجسام + ٩ خانات، مشبك يلزق/ملعقة وعملة ما ينجذبوش، ١٠ مقاطع بالترتيب، صفر أخطاء. الستريب `shots/strip10a-final.png` اتبعت ١٣:٠٦.
- **مش مرفوع ومش مضاف للصفحة الرئيسية** — مستني موافقة.

## قرارات تخطيط للآخر (من محمود)
- أوفلاين بالكامل (أصوات وصور جوه الملفات).
- نسختين في الآخر: APK (WebView wrapper، ملفات الدروس في assets، بدون صلاحية إنترنت) وويندوز (Electron 22 — آخر إصدار بيدعم ويندوز ٧، مصدر: electronjs.org/blog/windows-7-to-8-1-deprecation-notice).
- الصف الرابع والسادس في برنامج واحد: شاشة اختيار صف أولاً، وأكواد الدروس متسبّقة بالصف عشان `localStorage` ما يتلخبطش.
- ضغط الحجم في الآخر بسكريبت واحد: صوت 48→32k mono 16kHz (0.67×) وصور PNG→WebP (0.18×) → البرنامج كله ~35–40 ميجا بدل ٧٠–٧٥.

## 13:09 — ١٠أ: التفاعل بقى سحب المغناطيس (طلب محمود)

- شلت الدوس على الجسم. الطفل بيمسك المغناطيس (`pointerdown` على `.mgmagnet`) ويسحبه؛ `magProbe()` بتحسب المسافة بالبكسل لكل جسم: أقل من ٤٦px → `magHit()`.
- المغناطيسي: يلزق (`_stuck`) ويمشي مع المغناطيس (`magPlace` بتحرّك الملزوقين مع كل حركة).
- غير المغناطيسي: اهتزاز + «✗ ما انجذبش»، وفترة تهدئة (`_cool`) بتفك عند مسافة > ٥٨px.
- الشرح بيحرّك المغناطيس بنفسه: `apply({test:id})` → `magGoTo(id)` (glide ٠.٦ث ثم probe).
- الأجسام `.mgobj{pointer-events:none}`، المغناطيس `touch-action:none`.
- **قرار الجودة:** مفيش ضغط خالص (صوت 48k، صور PNG). الحجم المتوقع أوفلاين ~٧٠–٧٥ ميجا، ومحمود وافق.
- الستريب: `shots/strip10a-drag.png` (اتبعت ١٣:٠٩). لسه **مش مرفوع**.

## 13:10 — عدّاد ١٠أ اتصحح

main لاحظ إن العدّاد بيزيد من غير ما الطفل يجرّب: المغناطيس وهو بيتسحب كان بيسجّل أي جسم يعدّي جنبه. اتصلح: `magProbe()` بقت بتشتغل مرة واحدة بس عند سيب المغناطيس (`magUp`) وبتسجّل **أقرب جسم واحد** جوه ٤٦px. الشرح لسه بيحرّك المغناطيس ويستدعي probe بعد الجلايد.
مقاس: ٠ → ١ (مشبك) → ٢ (ملعقة) → ٣ (عملة) → ٤ (مسمار). الستريب: `shots/strip10a-drag3.png` (٥ صور).

## 14:15 — قاعدة جديدة: الشرح = عرض متحرك، والتفاعل في الآخر

محمود (عن طريق main): كل مثال في الشرح لازم يتحرك قدام الطفل وهو بيتقال، والشاشة التفاعلية تظهر في آخر الدرس بس. + الورقة تبان (اتعملت: حد غامق على paper.png) + العملة شكلها كان زي غطا بلاستيك (اتعملت من جديد: عملة بحرف مسنّن وحرف بارز ونقش).

**أصول جاهزة في `assets/`:** `fish.png` (سمكة بلاستيك بحلقة حديد في بقها)، `hook.png` (سنارة بعصاية وخيط ومغناطيس في آخرها)، `box.png` (علبة صفيح مغلقة)، `coin.png` (جديدة)، `paper.png` (بحد).

**المطلوب في ١٠أ (لم يتعمل):** مشهد صغير متحرك لكل مقطع أثناء الشرح:
- م٢: السنارة تقرّب والسمكة تتقبض وتطلع؛ وبعدها سمكة بلاستيك ما تتقبضش.
- م٣: مسمار معلّق في خيط (الخيط CSS)، المغناطيس يقرّب والمسمار يميل من غير لمس.
- م٦: مسمار نحاسي (تلوين CSS لـnail) + مسمار حديدي، المغناطيس يقرّب: واحد ينجذب والتاني لا.
- م٧: علبتين (`box.png` مرتين) والمغناطيس يفرّق بينهم.
- شاشة اللعب (`magInit`) تظهر في المقطع الأخير بس، مش من أول الدرس.

**١٠ب:** نفس الأسلوب — المغناطيسان يتحركوا قدامه في كل حالة أثناء الشرح، وبعدها يمسك هو.

**مرفوع حاليًا ولسه بالشكل القديم:** ١٠أ و١٠ب. محمود قال «عدلهم الأول في ما تبعت» — مفيش ستريب ولا لينك لحد ما التعديل يخلص ويرفع.

## 14:17 — ١٠أ: الشرح المتحرك + زرار الرجّع (خلص محليًا، مش مرفوع)

- `demoBuild()` / `demoPick()` / `demoSet()` في المحرّك: ٤ مشاهد متحركة (سمكة+سنارة، مسمار في خيط، مسمار حديدي vs نحاسي، علبتين) بتظهر أثناء الشرح بدل شاشة اللعب.
- `10a.json` مقاطع اتبعتت لها `set.demo = {show: ...}` و`steps` بتحرّك المشهد (hook/caught/plastic/magNear/tilt/iron/magnetUp/boxUp).
- `.scene.mag.demo` بتخفي أجسام اللعب والمغناطيس، و`MAG.strip.off` بيخفي شريط الخانات أثناء الشرح.
- **زرار «رجّع من الأول»** (`buildReset` + `.cta.reset`) في وضع اللعب للدروس التفاعلية (١٠أ و١٠ب): بيرجّع الأجسام والمغناطيس والعدادات. مقاس: بعد لصق المشبك ١ من ٩ و١ لازق → بعد الرجّع ٠ من ٩، صفر لازق، المغناطيس رجع 50%.
- اختبار كامل: ١٠ مقاطع بالترتيب، صفر أخطاء، ٦ لقطات للمشاهد المتحركة في `shots/dm-*.png`.
- **١٠ب لسه محتاج** نفس الأسلوب (مشاهد متحركة أثناء الشرح) — زرار الرجّع موجود فيه بالفعل.
- **مفيش رفع ولا ستريب** لحد ما ١٠أ و١٠ب يخلصوا الاتنين.

## 15:33 — ١٠أ و١٠ب اترفعوا بالشكل الجديد

- ١٠أ: `dmstage` بمشاهد متحركة (سمكة/سنارة، مسمار في خيط، مسمار حديدي vs نحاسي، علبتين) + `demo_assets` في build_lesson + زرار «رجّع من الأول».
- ١٠ب: الشرح بيحرّك المغناطيسين عبر `polCase` (`pole:[]` = مختلفان يتجاذبان، `pole:["a"]` أو `["b"]` = متشابهان يتنافران) + زرار الرجّع.
- شريط التعليمات بيختفي أثناء الشرح لكل دروس NO_MOON.
- حيّ: 10a (10 مقاطع/10 أصوات/demo/reset)، 10b (10/10/reset/steps جديدة)، الرئيسية فيها 6 دروس.
- الستريبات: `shots/strip10a-v2.png` و`strip10b-v2.png` (اتبعتوا 15:33).

**التالي:** ١٠ج (الدرس التالت في فصل المغناطيس) — نص تفصيلي أول، وبعده أصوات من main.

## 15:48 — demo-motion fix for 10a + 10b (parent request 15:37)
- 10a demo scenes rebuilt so the magnet starts far and travels to the object; result appears only after the distance closes.
  fish: starts 0.30/0.56, magnet+rod top-right; caught -> fish at 53%/65% under the magnet, rod clear of it.
  thread: nail hangs at 0.28/0.46, magnet starts 0.88/0.72, then near 54%/48% and the nail tilts 26deg.
  nails: iron 0.26/0.26, copper 0.74/0.26, magnet 0.50/0.92 -> magnet moves to 26%/74% under the iron nail, nail tilts -16deg, copper untouched (copper tint strengthened).
  boxes: both boxes at 0.28/0.52 and 0.68/0.52, magnet 0.50/0.92 -> magnet to 68%/78% under box B, box B to 68%/56%.
- Fixed a broken <img class="sky"> (no src) that showed a torn-image icon in the demo stage: sky is now only appended when scene.background exists.
- 10b: magnets start far apart (ax .26 / bx .80); attract shows S-N touching, repel N-N apart; labels follow the poles.
- Builds: lesson10a.html 6,078,385 B (10 beats), lesson10b.html 3,220,358 B (10 beats), 0 JS errors in the full run.
- Uploaded both in one commit 51b80b3, then re-uploaded lesson10a.html alone after the fish offset change. Live verified with cache-busted URLs (fish53/bup/sky/demo/reset all true).
- Strips sent: strip10a-demos.png (8 frames), strip10b-demos.png (3 frames).
- Next: 10c — needs narration text approval + beat-10c-* audio from the parent.

## 17:54 — fish scene rebuilt (scoped fix, NOT uploaded)
Parent asked for the fish scene only; nothing uploaded, nothing sent to the user.
- Rod flipped (scaleX(-1)) so the handle sits right and the magnet left; rod fixed at 58%/30%, magnet at (207,205) in every measurement.
- Iron fish: starts (25%,60%) on the ground left; caught = keyframe arc dmcaught 1.45s -> translate(+43px,-66px) rotate(-12deg); measured cy 276->231 smoothly.
- Plastic fish: visible from the start at 78%/61%, never moves (275,304).
- Two chips: ✓ اتقبضت (38%/61%), ✗ ما اتقبضتش (78%/84%), shown at 24s.
- Beat 1 steps now [10 caught, 24 marks] (was 12 hook / 22 caught / 30 plastic).
- Verified on the real timeline (audio playing, steps firing): 10 beats, 0 errors, 360x640. Strip: shots/fish-strip.png.
- Still open from the user's other message: load weight (6 MB first open) — paused by his «استنى», only assets/webp/ exists locally (24% of PNG size), nothing built or uploaded.

## 17:57 — fish scene, round 2 (still NOT uploaded)
- Plastic fish now uses assets/fish-plain.png (fish.png with the metal ring removed by masking the lip area; verified at 92px display, reads as a plain mouth).
- Rod moved to 62%/30% so the caught fish clears the shaft by 12px; caught fish lands (151,228), magnet fixed at (221,205).
- ✓ chip moved to 30%/58% (below the fish, 20px clear); ✗ chip 78%/84%.
- Full regression: 10 beats, 0 errors. Strip: shots/fish-strip2.png.

## 18:11 — توقف بطلب من محمود («استنى») — بعد الرفع
- الرفع كان خلص الساعة 18:09 قبل وصول «استنى» (18:11): commit `b7802d7` فيه 22 ملف
  (`lesson10a.html`, `lesson10b.html`, `audio-10a-01..10.mp3`, `audio-10b-01..10.mp3`).
- تأكيد لايف (cache-bust): 10a = 557,758 بايت خام / 364,586 بايت منقولة (gzip) + صوت 254,841
  عند أول ضغطة؛ 10b = 190,142 بايت خام. الأصوات بقت ملفات منفصلة (مفيش data:audio)،
  شاشة «بنجهّز الدرس» موجودة (`bootpct`)، و`audio-10a-01.mp3` و`audio-10b-10.mp3` بيرجعوا 200.
- متبعتش ولا تقرير ولا ستريب للوالد بعد الرفع. مفيش شغل جديد على 10ج.
- بند شغل جديد من محمود (عبر الوالد): **10ب مفيهاش جرافيك متحرك** — لازم مغناطيسين
  بيتجاذبوا/بيلزقوا في بعض، وحاجة بتتغير على الشاشة وقت الكلام عن أطراف المغناطيس
  ووقت تجربة المعادن. يتنفّذ قبل ما 10ب تتعتبر خلصت.

## 19:08 — محرك الحركة الطبيعية اندمج + رفع (commit 3c2e63b)
- `src/natural-motion.js`: كود محمود زي ما هو + 3 إصلاحات صغيرة: `_controllers` Map حقيقي
  (فوقف الحركة القديمة بقى شغال)، `setBase` (يحافظ على translate(-50%,-50%) وscaleX للقلب)،
  و`reset`/`offsetOf` + خيارات `{rot,scale}` في move/attract. الملف بيتحط قبل الرندرر في البناء.
- الخمس مشاهد بقت كلها من المحرك: السمكة (attract+impact+swing)، المسمار في الخيط (move + rotate)،
  الحديد/النحاس (attract+impact)، العلبتين (attract + scale)، وأقطاب ١٠ب (polGlide).
- ١٠ب: المغناطيسين بقوا بيتزحلقوا ويلزقوا في بعض (✓ يتجاذبان) وبيتنافروا (✗ يتنافران) — ده الجرافيك
  اللي كان ناقص. الليبل بيمشي مع المغناطيس عن طريق polLabelSync، ولو الطفل مسك المغناطيس بعد
  حركة، الإزاحة بتتثبّت في left/top قبل السحب (مفيش نقلة).
- تعديلين صغيرين في المكان: علامة «✓ اتقبضت» من 30%/58% لـ24%/78% (كانت بتقع على السمكة)،
  ونهاية المسمار الحديد من 52% لـ56% وبزاوية −12° (كان فيه فراغ بينه وبين قوس المغناطيس).
- اختبار 360×640 (6 لقطات في shots/motion-strip.png): السمكة متعلّقة ومش بتغطي القضيب،
  المسمار لازق في القوس، الخيط بيتمايل ناحية المغناطيس، العلبة نزلت على المغناطيس،
  القطبين لازقين/متباعدين. سحب باللمس شغال، و0 نقلة عند مسك المغناطيس بعد الحركة.
- جولة كاملة بالصوت: ١٠أ و١٠ب، ١٠ مقاطع لكل درس، 0 أخطاء JS.
- الأحجام: 10a gz 368,086 (كان 363,597) · 10b gz 90,690 (كان 86,240). أول فتح ١٠أ ≈ 622 كيلوبايت.
- اترفع: commit `3c2e63b` (الملفين بس، الصوت مش اتغيّر). لايف متأكد: المحرك موجود، ١١ عنصر مشهد في ١٠أ،
  ٢ مغناطيس في ١٠ب، شاشة التحميل موجودة.

## ١ يناير ٢٠٢٧ — ٧:٠٥ م · ١٢أ خلص واترفع
- الدرس «التيار الكهربي والمحركات» (ص ٩٦–١٠٤): ١٠ مقاطع صوت مصرية (Sulafat، ٧:٢٤ إجمالي)،
  مشهد `motor` جديد في المحرك: بطارية + مفتاح + جلفانومتر + محرك/مروحة + مصباح، كل حاجة بتتظبط على مقطعها.
- اللمس: لمس المفتاح (قفل/فتح) ولمس البطارية (يعكس القطبين → المروحة تعكس والجلفانومتر يروح الناحية التانية).
  اتختبر بـ`Input.dispatchTouchEvent` على ٣٦٠×٦٤٠: ٦ حالات كلها صح، ٠ أخطاء JS.
- `motorReset` بينضّف المؤشر وبيرسم السلك تاني (كان بيسيب السلك زي ما هو بعد الريسِت).
- الجدول (جلفانومتر/محرك/مصباح) اتحوّل لشريط أفقي فوق المشهد عشان ميتعارضش مع البطارية.
- الأحجام: lesson12a.html ٣٧٠ كيلوبايت خام.

## ١ يناير ٢٠٢٧ — ٧:٢٠ م · إصلاح إعادة المقطع + شريط التقدم (كل الدروس)
- **إعادة المقطع بترجّع المشهد لوضع الثبات**: المحرك بقى فيه `sceneBase()` (بتنده reset المشهد الصح)
  و`replayTo(i)` (بترجّع المشهد لحالة بداية المقطع i بإعادة تطبيق كل اللي قبله). `startNarration`
  بتنادي `replayTo(0)` قبل أول مقطع، فزرار ↺ و«تاني» والبداية كلهم بيبدأوا من وضع ثابت.
- **شريط تقدم تحت المشهد** (`.nprog`): ١٠ علامات على حدود المقاطع، ضغط = انتقال لبداية المقطع،
  سحب = seek جوه المقطع، بيعرض المقطع الحالي والوقت والوقت الكلي. شغال باللمس (pointer + touch fallback).
- اتظبط كمان: `MOT.pol` كان بيفقد التوسيط بعد `motion.impact` (بقى له `motion.setBase`)،
  و`tip_pos` في ١٢أ اتنقل لـ0.168 عشان ميتعارضش مع كابشن المقطع.
- اتطبّق على التسع دروس (٩أ/٩ب/٩ج/١٠أ/١٠ب/١٠ج/١١أ/١١ب/١٢أ) + المصادر `lesson-renderer.js` و`lesson.css`.
- الاختبار: `Input.dispatchTouchEvent` على ٣٦٠×٦٤٠ — ٠ أخطاء JS في التسع دروس؛
  مقارنة بكسل: أول لحظة = أول لحظة بعد الإعادة (فرق ٠.٠) في ١٢أ و١١أ، والحالة قبل الإعادة مختلفة (فرق ١٢).
- **إصلاح تاني (٧:٢٨م):** السحب على الشريط كان بيسيب الصوت شغال ويعيده مع كل إصبع. بقى:
  لمس الشريط = pause فوري، السحب = معاينة وقت بس (مفيش صوت)، الإفلات = seek مرة واحدة،
  والرجوع لنفس المكان = مفيش seek خالص (يكمّل من مكانه). وكل `play` بيوقف أي عنصر صوت تاني
  (`addEventListener("play")` بيوقف الباقي) فمستحيل يشتغل أكتر من مقطع مع بعض.
  اتقاس: ٠ تشغيل أثناء السحب، ١ بعد الإفلات، وأقصى عدد عناصر شغالة = ١.
  واتظبط كمان تعارض علامة الحالة/الجدول/كابشن المقطع في ١٢أ (السلك العلوي اتنقل ٠.٢٣٤ → ٠.٢٨٥).
- **السحب بقى يعمل seek صح (٧:٣٤م):** لو الملف لسه بيتحمّل، `currentTime` بيرجع صفر بعد التحميل؛
  دلوقتي فيه حلقة بتثبّت المكان لحد ما يمسك (بتستنى `readyState>=1` وتعيد الضبط).
  اتأكدت على سيرفر بيدعم Range (زي GitHub Pages): سحب لـ٥:١٠ → بعد الإفلات المقطع كمل من ٥:١١ (t=28.3).
  ملاحظة للاختبار المحلي: `python -m http.server` مش بيدعم Range فالسيك بيبان فاشل — لازم سيرفر بيدعمه.

## ٢ يناير ٢٠٢٧ — ٤:٣٠ ص · ١٢ب خلص (التوصيل على التوالي)
- ١٠ مقاطع صوتية مصرية (Sulafat، ستايل مصري متكتب في كل مقطع)، إجمالي ٧:١٩:
  34.60 / 35.01 / 33.22 / 32.48 / 40.22 / 31.67 / 46.45 / 48.35 / 68.42 / 68.45.
- بوابة المراجعة: نسخ صوتي كامل لكل مقطع من العشرة ومقارنته بنص 12b-text.md — العشرة مطابقين.
  (المقطع ١ اتسجل مرتين: أول نسخة طلعت نص المقطع ٢ بالغلط واتشالت.)
- مشهد جديد `series`: بطارية + مفتاح + جلفانومتر + محرك بمروحة على مسار واحد. الطفل يلمس المفتاح
  فيقفل الدائرة، ويلمس البطارية التانية فتضاف على التوالي: المروحة تلف أسرع (spin fast) والمؤشر ينحرف أكتر
  (right big). السلك بينبض (flow) في مقطع «مسار واحد»، والمقطع ٧ فيه مقارنة واحدة/اتنين قدام الطفل.
- التوقيتات من موضع الكلمة في نص المقطع × المدة الحقيقية من ffprobe (مفيش أرقام مكتوبة بإيد).
- الكوتة: AI Studio قفلت بعد ٧ مقاطع، ورجعت بعد نص الليل على دفعتين (٢ ثم ٢)، فالتسجيل اتم على ٣ جولات.
