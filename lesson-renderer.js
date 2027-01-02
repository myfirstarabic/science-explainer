/* Generic lesson renderer: all content comes from window.LESSON_DATA / LESSON_UI / ASSETS / AUDIO.
   Scene model: DOM+CSS (no canvas) so every frame is a composited transform.
   Clock model: one rAF loop; narration state is read from audio.currentTime, never from setTimeout. */
(function () {
  "use strict";
  var D = window.LESSON_DATA || {}, UI = window.LESSON_UI || {}, A = window.ASSETS || {}, AUD = window.AUDIO || [];
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, k) { return a + (b - a) * k; };
  var app = $("app");

  /* the homepage reads these to show «اتفتح» / «خلصت» on each lesson */
  try { localStorage.setItem("sci-" + (D.id || "") + "-seen", "1"); } catch (e) {}

  /* ---------- header ---------- */
  var hdr = el("header", "hdr");
  var iconHtml = D.icon_asset && A[D.icon_asset]
    ? '<img class="ico" src="' + A[D.icon_asset] + '" alt="">'
    : '<span class="ico">' + (D.icon || "") + "</span>";
  hdr.appendChild(el("div", "h-title", iconHtml + (D.title || "")));
  var btns = el("div", "h-btns");
  var replay = el("button", "pill", '↺ <span class="pl">' + (UI.replay || "") + "</span>");
  var tryNow = el("button", "pill trynow", UI.try_now || "جرّب على طول");
  var exit = el("button", "pill xbtn", '✕ <span class="pl">' + (UI.exit || "") + "</span>");
  var volBtn = el("button", "pill volbtn", "🔊");
  volBtn.setAttribute("aria-label", "مستوى الصوت");
  btns.appendChild(volBtn); btns.appendChild(replay); btns.appendChild(tryNow); btns.appendChild(exit);
  hdr.appendChild(btns); app.appendChild(hdr);

  /* ---------- sound level: one slider the child can reach at any time ---------- */
  var VOL = { v: 1 };
  try { var _sv = localStorage.getItem("sci-vol"); if (_sv != null) VOL.v = clamp(parseFloat(_sv), 0, 1); } catch (e) {}
  var volPop = el("div", "volpop");
  volPop.innerHTML = '<span class="vi">🔈</span><input class="vr" type="range" min="0" max="100" step="5" aria-label="مستوى الصوت"><span class="vi">🔊</span>';
  app.appendChild(volPop);
  var volSlider = volPop.querySelector(".vr");
  function applyVol() {
    Object.keys(players).forEach(function (k) { var a = players[k]; if (a) { try { a.volume = VOL.v; } catch (e) {} } });
    if (volSlider) volSlider.value = String(Math.round(VOL.v * 100));
    if (volBtn) volBtn.textContent = VOL.v === 0 ? "🔇" : (VOL.v < 0.55 ? "🔉" : "🔊");
  }
  volBtn.addEventListener("click", function (ev) {
    ev.stopPropagation();
    volPop.classList.toggle("show");
    applyVol();
  });
  volSlider.addEventListener("input", function () {
    VOL.v = clamp(Number(this.value) / 100, 0, 1);
    try { localStorage.setItem("sci-vol", String(VOL.v)); } catch (e) {}
    applyVol();
  });
  volSlider.addEventListener("click", function (ev) { ev.stopPropagation(); });
  document.addEventListener("pointerdown", function (ev) {
    if (!volPop.classList.contains("show")) return;
    if (volPop.contains(ev.target) || volBtn.contains(ev.target)) return;
    volPop.classList.remove("show");
  }, true);

  /* ---------- scene (DOM layers) ---------- */
  var sceneCfg = D.scene || {};
  var IS_STARS = sceneCfg.type === "stars";
  var IS_MAG = sceneCfg.type === "magnet";
  var IS_POL = sceneCfg.type === "poles";
  var IS_TEMP = sceneCfg.type === "temp";
  var IS_CIR = sceneCfg.type === "circuit";
  var IS_LAMP = sceneCfg.type === "lamp";
  var IS_MOTOR = sceneCfg.type === "motor";
  var IS_SERIES = sceneCfg.type === "series";
  var NO_MOON = IS_STARS || IS_MAG || IS_POL || IS_TEMP || IS_CIR || IS_LAMP || IS_MOTOR || IS_SERIES;
  var motion = new NaturalMotionEngine();   /* كل حركة في المشاهد بتمشي من هنا */
  var DEMO = { box: null, on: null, sp: {} };
  var POL = { a: null, b: null, ax: 0.26, ay: 0.40, bx: 0.80, by: 0.40, af: false, bf: false, drag: null, label: null, chips: {}, tested: {} };
  var MAG = { el: {}, magnet: null, objs: [], tested: {}, label: null, strip: null, x: 0.5, y: 0.9, drag: null, stuck: [] };
  var STAR = { el: {}, b: {}, b0: {}, lines: {}, groups: [], chips: {}, from: null, temp: null, svg: null, beltEl: null, base: {}, card: null, driftDrag: null };
  var PMET = { stage: null, sp: {}, clips: [] };
  var MOT = { bat: null, sw: null, mot: null, fan: null, gal: null, needle: null, dial: null, pol: null, sock: null, bulb: null, wires: [], arrows: [], label: null, table: null, closed: false, rev: false };
  var LAMP = { bat: null, sw: null, sock: null, bulb: null, wires: [], broken: false, on: false, label: null, stage: null };
  var CIRC = { el: {}, objs: [], gap: { x: 0.5, y: 0.44 }, inGap: null, lamp: null, wires: [], strip: null, chips: {}, tested: {}, drag: null, label: null };
  var TMP = { magnet: null, nail: null, clip: null, label: null, strip: null, chips: {}, tested: {}, magPos: { x: 0.26, y: 0.82 }, nailPos: { x: 0.46, y: 0.50 }, clipPos: { x: 0.70, y: 0.68 }, mag: false, onNail: false, drag: null, fallT: 0 };
  /* a slim 3D minaret: plinth, tapering shaft with a moonlight rim, balcony, lantern on top */
  var MINARET_SVG = '<svg class="lmsvg" viewBox="0 0 44 88" aria-hidden="true">'
    + '<defs>'
    + '<linearGradient id="lmSh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1B2C36"/>'
    + '<stop offset=".3" stop-color="#43606F"/><stop offset=".52" stop-color="#93ACB9"/>'
    + '<stop offset=".74" stop-color="#4F6B7A"/><stop offset="1" stop-color="#172730"/></linearGradient>'
    + '<radialGradient id="lmGl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFD98A" stop-opacity=".5"/>'
    + '<stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="lmB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E7A89"/>'
    + '<stop offset="1" stop-color="#16242D"/></linearGradient>'
    + '</defs>'
    + '<circle cx="22" cy="13" r="22" fill="url(#lmGl)"/>'
    + '<ellipse cx="22" cy="83" rx="16" ry="3.4" fill="#FFD98A" opacity=".14"/>'
    + '<path d="M22 1.6 L25.6 7.4 L18.4 7.4 Z" fill="#F2C75C"/>'
    + '<rect x="17.4" y="6.6" width="9.2" height="8.8" rx="2.2" fill="#FFD36A"/>'
    + '<rect x="19.4" y="8.8" width="6.2" height="4.4" rx="1.4" fill="#FFF8E6"/>'
    + '<rect x="18.4" y="15" width="7.2" height="8" fill="url(#lmSh)"/>'
    + '<rect x="11.4" y="22.6" width="21.2" height="4" rx="1.6" fill="url(#lmB)"/>'
    + '<rect x="13.4" y="26.6" width="1.6" height="3.4" fill="#3C5563"/>'
    + '<rect x="21.2" y="26.6" width="1.6" height="3.4" fill="#3C5563"/>'
    + '<rect x="29" y="26.6" width="1.6" height="3.4" fill="#3C5563"/>'
    + '<path d="M17.2 29.8 L26.8 29.8 L30.6 70 L13.4 70 Z" fill="url(#lmSh)"/>'
    + '<path d="M17.2 29.8 L26.8 29.8 L27.1 33.8 L16.9 33.8 Z" fill="#000" opacity=".2"/>'
    + '<rect x="20.6" y="39.5" width="3.2" height="5.8" rx="1.6" fill="#0E1A21" opacity=".85"/>'
    + '<rect x="20.6" y="50.5" width="3.2" height="5.8" rx="1.6" fill="#0E1A21" opacity=".85"/>'
    + '<path d="M15.4 33 L14.7 68" stroke="#CFE6FF" stroke-opacity=".4" stroke-width="1.2"/>'
    + '<rect x="11" y="70" width="22" height="7" rx="2" fill="url(#lmB)"/>'
    + '<rect x="7.6" y="77" width="28.8" height="6.4" rx="2.4" fill="url(#lmB)"/>'
    + '</svg>';
  var DRIFT = sceneCfg.drift || null, driftT = 0, driftTarget = 0;
  var scene = el("div", "scene"); scene.id = "scene";
  if (sceneCfg.background) { var sky = el("img", "sky"); sky.src = A[sceneCfg.background] || ""; sky.alt = ""; scene.appendChild(sky); }

  var moonWrap = NO_MOON ? null : el("div", "moon"); if (moonWrap) moonWrap.id = "moon";
  if (!NO_MOON) {
  var glow = el("div", "glow"); moonWrap.appendChild(glow);
  var mimg = el("div", "mimg");
  var mImg = new Image(); mImg.src = A[sceneCfg.moon] || ""; mImg.alt = "";
  mimg.appendChild(mImg);
  var mshadow = el("div", "mshadow"); mimg.appendChild(mshadow);
  moonWrap.appendChild(mimg);
  var ring = el("div", "ring"); moonWrap.appendChild(ring);
  scene.appendChild(moonWrap);
  /* the moon's path across the sky: a thin dashed arc, always visible */
  var arcNS = "http://www.w3.org/2000/svg";
  var arcSvg = document.createElementNS(arcNS, "svg");
  arcSvg.setAttribute("class", "moonarc");
  var arcPath = document.createElementNS(arcNS, "path");
  arcSvg.appendChild(arcPath);
  scene.insertBefore(arcSvg, moonWrap);
  }

  var labels = NO_MOON ? null : el("div", "mlabels");
  var word = el("div", NO_MOON ? "word solo" : "word", sceneCfg.word_default || "");
  var when = NO_MOON ? null : el("div", "when", "");
  if (NO_MOON) { scene.appendChild(word); } else { labels.appendChild(word); labels.appendChild(when); scene.appendChild(labels); }
  var hint = el("div", NO_MOON ? "hint bar" : "hint", D.hint || UI.free_play_hint || "");
  if (NO_MOON) app.appendChild(hint); else scene.appendChild(hint);
  app.appendChild(scene);
  if (IS_STARS) starsInit();
  if (IS_MAG) magInit();
  if (IS_POL) polesInit();
  if (IS_TEMP) tempInit();
  if (IS_CIR) circInit();
  if (IS_LAMP) lampInit();
  if (IS_MOTOR) motorInit();
  if (IS_SERIES) seriesInit();

  /* ---------- the two modes: «الليلة» / «الشهر» ---------- */
  var MODES = UI.modes || {}, MC = sceneCfg.modes || {};
  var FIXED_N = MC.fixed_night != null ? MC.fixed_night : 8;
  var KEY_N = MC.key_nights || [3, 8, 15];
  var modeBar = null, mNight = null, mMonth = null;
  if (!NO_MOON) {
    modeBar = el("div", "mswitch");
    mNight = el("button", "mon", MODES.night || ""); mMonth = el("button", "", MODES.month || "");
    modeBar.appendChild(mNight); modeBar.appendChild(mMonth); app.appendChild(modeBar);
  }

  /* ---------- one live line under the scene (no grid) ---------- */
  var card = el("div", "card live");
  var liveLine = el("div", "livel");
  liveLine.innerHTML = '<span class="lv-night">—</span><span class="lv-dot">·</span><span class="lv-time">—</span>' +
                       '<span class="lv-dot">·</span><span class="lv-h">—</span>';
  var slideRow = el("div", "slide off");
  slideRow.innerHTML = '<span class="sl-e">١</span><input class="sl-r" type="range" step="1"><span class="sl-e">٢٩</span>';
  var slider = slideRow.querySelector("input");
  var noteEl = el("div", "note", UI.note_night || "");
  var liveBar = el("div", "livebar"); var liveBarFill = el("i"); liveBar.appendChild(liveBarFill);
  var liveProg = el("div", "liveprog");
  var toast = el("div", "lvtick");
  card.appendChild(liveLine); card.appendChild(slideRow); card.appendChild(noteEl);
  card.appendChild(liveProg); card.appendChild(liveBar); card.appendChild(toast);
  var cta = el("button", "cta", D.cta || UI.quiz_open || ""); card.appendChild(cta);
  app.appendChild(card);

  /* ---------- 9C: two variables the child owns — القَدْر and اللون (plus the hour) ---------- */
  var VARS = sceneCfg.vars || null, varBar = null, varMag = -1, varTone = -1;
  function heroInfo() {
    if (!VARS) return;
    var h = null;
    (sceneCfg.stars || []).forEach(function (s) { if (s.id === VARS.star) h = s; });
    if (!h) return;
    var tone = VARS.tones[clamp(varTone < 0 ? 0 : varTone, 0, VARS.tones.length - 1)];
    h.info = {
      name: VARS.name || "",
      mag: VARS.mags[clamp(varMag < 0 ? 0 : varMag, 0, VARS.mags.length - 1)],
      color: typeof tone === "string" ? tone : tone.name,
      tone: typeof tone === "string" ? "#FFFFFF" : tone.color
    };
  }
  function paintVars() {
    if (!varBar) return;
    Array.prototype.slice.call(varBar.querySelectorAll(".vchip")).forEach(function (c) {
      var k = c.dataset.k, i = Number(c.dataset.i), on = false;
      if (k === "mag") on = i === varMag; else if (k === "tone") on = i === varTone;
      else on = i === Math.round(driftT);
      c.classList.toggle("on", on);
    });
    Array.prototype.slice.call(varBar.querySelectorAll(".vcell")).forEach(function (c) {
      var k = c.dataset.r + "_" + c.dataset.c;
      var on = !!st.cells[k];
      c.classList.toggle("on", on);
      c.textContent = on ? "✓" : "";
    });
  }
  function setVars(m, t) {
    if (!VARS) return;
    if (m != null && m >= 0) varMag = m;
    if (t != null && t >= 0) varTone = t;
    var hero = STAR.el[VARS.star];
    if (hero) {
      var sizes = VARS.mag_size || [1.7, 1, 0.55];
      var s = sizes[clamp(varMag < 0 ? 0 : varMag, 0, sizes.length - 1)];
      var tone = VARS.tones[clamp(varTone < 0 ? 0 : varTone, 0, VARS.tones.length - 1)];
      var col = typeof tone === "string" ? "#FFFFFF" : tone.color;
      hero.style.width = hero.style.height = (5 * s).toFixed(1) + "px";
      hero.style.background = col;
      hero.style.setProperty("--tone", col);
      hero.style.boxShadow = "0 0 " + (6 + 11 * s).toFixed(0) + "px " + (0.5 + 2.2 * s).toFixed(1) + "px " + col;
      hero.style.filter = "brightness(" + (0.55 + 0.55 * s).toFixed(2) + ")";
      hero.style.opacity = String(clamp(0.45 + 0.25 * s, 0.4, 1));
    }
    heroInfo();
    if (varMag >= 0 && varTone >= 0) { vFill = true; fillCell(varMag, varTone); vFill = false; }
    paintVars(); paintLine();
  }
  var resetBtn = null;
  function buildReset() {
    if (!(IS_MAG || IS_POL || IS_TEMP || IS_CIR || IS_LAMP || IS_MOTOR)) return;
    resetBtn = el("button", "cta ghost reset", UI.reset || "رجّع من الأول");
    resetBtn.addEventListener("click", function () {
      if (IS_MAG) magReset();
      if (IS_POL) polReset();
      if (IS_TEMP) tempReset();
      if (IS_CIR) circReset();
      if (IS_LAMP) lampReset();
      if (IS_MOTOR) motorReset();
      if (IS_SERIES) seriesReset();
    });
    card.insertBefore(resetBtn, cta);
    resetBtn.classList.add("off");
  }
  function buildVarBar() {
    if (!VARS) return;
    varBar = el("div", "varbar off");
    [["mag", VARS.mag_label || "القدر", VARS.mags],
     ["tone", VARS.tone_label || "اللون", VARS.tones],
     ["time", VARS.time_label || "الساعة", VARS.times]].forEach(function (row) {
      if (!row[2]) return;
      var r = el("div", "vrow", "");
      r.appendChild(el("span", "vlab", row[1] + ":"));
      row[2].forEach(function (it, i) {
        var name = typeof it === "string" ? it : it.name;
        var dot = (row[0] === "tone" && typeof it !== "string")
          ? '<i class="dot" style="background:' + it.color + ';color:' + it.color + '"></i>' : "";
        var c = el("button", "vchip", dot + name);
        c.dataset.k = row[0]; c.dataset.i = String(i);
        c.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (nt.active) return;
          if (row[0] === "mag") setVars(i, null);
          else if (row[0] === "tone") setVars(null, i);
          else { driftTarget = i; driftApply(i); paintVars(); paintLine(); }
        });
        r.appendChild(c);
      });
      varBar.appendChild(r);
    });
    if (VARS.tones && VARS.tones.length) {
      var g = el("div", "vrow", "");
      g.appendChild(el("span", "vlab", "جرّبت:"));
      var dots = el("div", "vdots", "");
      VARS.mags.forEach(function (m, ri) {
        VARS.tones.forEach(function (t, ci) {
          var c = el("div", "vcell", "");
          c.dataset.r = String(ri); c.dataset.c = String(ci);
          c.title = m + " · " + (typeof t === "string" ? t : t.name);
          dots.appendChild(c);
        });
      });
      g.appendChild(dots); varBar.appendChild(g);
    }
    card.insertBefore(varBar, cta);
    heroInfo(); paintVars();
  }

  /* ---------- dock + stepper ---------- */
  var dock = el("div", "dock");
  var play = el("button", "round", UI.play || "▶");
  var refresh = el("button", "round alt", "↻");
  var stepper = el("div", "stepper");
  (D.stepper || []).forEach(function (s, i) {
    if (i) stepper.appendChild(el("span", "link"));
    var stp = el("div", "step" + (i === (D.stepper_now || 0) ? " now" : ""));
    if (s.icon && A[s.icon]) { var im = el("img"); im.src = A[s.icon]; im.alt = s.label || ""; stp.appendChild(im); }
    else stp.textContent = s.label || "";
    stepper.appendChild(stp);
  });
  dock.appendChild(play); dock.appendChild(refresh); dock.appendChild(stepper); app.appendChild(dock);

  /* ---------- quiz shell ---------- */
  var quiz = el("div", "quiz"); var qcard = el("div", "qcard"); quiz.appendChild(qcard); app.appendChild(quiz);
  /* the entry card: hear the lesson, or go straight to the activity */
  var gate = el("div", "gate");
  gate.innerHTML = '<div class="gcard"><div class="gtitle">' + (D.title || "") + '</div>'
    + '<div class="gsub">' + (UI.gate_sub || "") + '</div>'
    + '<button class="gbtn main" id="gStart">' + (UI.gate_start || "ابدأ الشرح") + '</button>'
    + '<button class="gbtn ghost" id="gTry">' + (UI.gate_try || "جرّب على طول") + '</button></div>';
  app.appendChild(gate);
  var bye = el("div", "bye"); bye.innerHTML = '<h2>' + (UI.bye_title || "") + '</h2><p>' + (UI.bye_body || "") + "</p>";
  var byeRow = el("div"); var byeAgain = el("button", "qbtn", UI.replay || ""); var byeClose = el("button", "qbtn ghost", UI.close || "");
  byeRow.appendChild(byeAgain); byeRow.appendChild(byeClose); bye.appendChild(byeRow); app.appendChild(bye);
  var audio = el("audio"); audio.preload = "auto"; document.body.appendChild(audio);
  var players = [audio];                     /* one element per beat, decoded ahead of time */
  audio.addEventListener("ended", function () { if (nt.active && nt.beat === 0) enterBeat(1); });
  function getPlayer(i) {
    if (!players[i]) {
      var a = new Audio(); a.preload = "auto"; a.src = AUD[i] || "";
      try { a.volume = VOL.v; } catch (e) {}
      a.addEventListener("ended", function () { if (nt.active && nt.beat === i) enterBeat(i + 1); });
      players[i] = a;
      a.addEventListener("play", function () {
        for (var q = 0; q < players.length; q++) {
          var o = players[q];
          if (o && o !== a && !o.paused) { try { o.pause(); } catch (e) {} }
        }
      });
    }
    if (!players[i].getAttribute("src") && AUD[i]) players[i].src = AUD[i];
    return players[i];
  }

  /* ---------- continuous scene state: a real day of the month (1..15) ---------- */
  var TIMES = sceneCfg.times || ["", ""], PHASES = sceneCfg.phases || [""];
  var DAYS = sceneCfg.days || [3, 8, 15];
  var D1 = sceneCfg.day_min != null ? sceneCfg.day_min : DAYS[0];
  var D2 = sceneCfg.day_max != null ? sceneCfg.day_max : DAYS[DAYS.length - 1];
  var LIT = sceneCfg.lit_by_day || [0.2, 0.5, 1];
  var PMAP = sceneCfg.phase_map || [];
  var MIRROR = sceneCfg.mirror_after != null ? sceneCfg.mirror_after : 1e9;   /* waning nights light the other limb */
  var PER_W = sceneCfg.days_per_width || 40;                                 /* one scene width of drag = the whole month */
  var PER_H = sceneCfg.times_per_height || 6;
  var TX = sceneCfg.time_x || [0.5], TY = sceneCfg.time_y || [0.5];
  var N = TIMES.length, M = DAYS.length;
  var st = { d: DAYS[0], t: 0, beat: 0, mode: "intro", running: false, paused: false, view: "night", hours: {}, nights: {}, cells: {}, tn: 0 };
  var want = { d: DAYS[0], t: 0 };
  var cur = { d: DAYS[0], t: 0, tv: 0, dv: FIXED_N };
  var beats = (D.narration && D.narration.beats) || [];
  var nt = { active: false, beat: 0, step: 0, t0: 0, pausedAt: 0, fb: false, dur: 0 };
  var drag = { on: false, free: false, sx: 0, sy: 0, sd: 0, st0: 0, moved: false, tap: null };

  var AR = "٠١٢٣٤٥٦٧٨٩";
  function ar(n) { return String(n).replace(/\d/g, function (c) { return AR[+c]; }); }
  function seg(arr, v) {
    if (arr.length === 1) return arr[0];
    var x = clamp(v, 0, arr.length - 1), i = Math.floor(x), f = x - i;
    return lerp(arr[i], arr[Math.min(i + 1, arr.length - 1)], f);
  }
  function nearestTime(v) { return Math.round(clamp(v, 0, N - 1)); }
  function dayNow(v) { return Math.round(clamp(v, D1, D2)); }
  function litAt(day) { return seg(LIT, clamp(day, D1, D2) - D1); }
  function phaseAt(day) {
    var d = dayNow(day);
    for (var i = 0; i < PMAP.length; i++) if (d >= PMAP[i].from && d <= PMAP[i].to) return PMAP[i].name;
    return PHASES[0] || "";
  }
  function nightLabel(day) { return "ليلة " + ar(dayNow(day)); }

  function arTpl(str, a, b) { return String(str || "").replace("{n}", ar(a)).replace("{m}", ar(b)); }
  function fistsAt(t) {
    var arr = sceneCfg.fists || [];                       /* the book's own count per time slot */
    if (arr.length) return clamp(arr[nearestTime(t)] || 1, 1, 9);
    return clamp(Math.round(fistsCont(t)), 1, 9);
  }
  function fistsCont(t) {
    var arr = sceneCfg.fists || [];
    if (arr.length) {
      var x = clamp(t, 0, N - 1), i = Math.floor(x), f = x - i, j = Math.min(i + 1, N - 1);
      return lerp(arr[i] || 1, arr[j] || 1, f);
    }
    var u = hourAt(t);
    var base = ARC.base, peak = Math.max(0.02, ARC.base - ARC.amp);
    var h = (base - (ARC.base - ARC.amp * Math.sin(Math.PI * u)));
    return clamp(1 + 4 * (h / Math.max(0.001, base - peak)), 1, 5);
  }
  function fistsText(t) {
    var f = fistsAt(t), one = UI.fist1 || "قبضة واحدة", two = UI.fist2 || "قبضتين";
    var n = f === 1 ? one : f === 2 ? two : ar(f) + " " + (UI.fistn || "قبضات");
    return String(UI.fists || "القمر على {n} من الأفق").replace("{n}", n);
  }
  /* progress: the four hours in «الليلة», the three key nights in «الشهر» */
  /* kept for the stars lessons: their constellations are the collectables */
  var vFill = false;   /* in 9C the grid belongs to القدر × اللون only; the constellation lines must not tick it */
  function fillCell(ri, ci) {
    if (VARS && !vFill) return false;
    var k = ri + "_" + ci;
    if (st.cells[k]) return false;
    st.cells[k] = 1;
    if (st.mode === "play" && toast) {
      toast.textContent = UI.new_state || "✓ حالة جديدة"; toast.classList.add("on");
      clearTimeout(toast._t); toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
    return true;
  }
  function noteReach() {
    if (IS_STARS) { paintLine(); return; }
    var fresh = false;
    if (st.view === "month") { var d = dayNow(cur.dv); if (KEY_N.indexOf(d) >= 0 && !st.nights[d]) { st.nights[d] = 1; fresh = true; } }
    else { var t = nearestTime(cur.tv); if (!st.hours[t]) { st.hours[t] = 1; fresh = true; } }
    if (fresh && st.mode === "play" && toast) {
      toast.textContent = UI.new_state || "✓ حالة جديدة"; toast.classList.add("on");
      clearTimeout(toast._t); toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
  }
  function starsState() {
    var gs = STAR.groups || [], done = 0, act = STAR.last || null, on = 0, n = 0, actDone = false;
    gs.forEach(function (g) {
      var es = g.edges || [], k = 0;
      es.forEach(function (e) { var key = ekey(e[0], e[1]); if (STAR.lines[key] && STAR.lines[key].classList.contains("on")) k++; });
      if (es.length && k === es.length) done++;
      if (g === act) { on = k; n = es.length; actDone = k === es.length && k > 0; }
    });
    if (!act) { for (var i = 0; i < gs.length; i++) { var es2 = gs[i].edges || [], k2 = 0; es2.forEach(function (e) { var key = ekey(e[0], e[1]); if (STAR.lines[key] && STAR.lines[key].classList.contains("on")) k2++; }); if (k2 > 0) { act = gs[i]; on = k2; n = es2.length; actDone = k2 === es2.length; break; } } }
    return { done: done, total: gs.length, act: act, on: on, n: n, actDone: actDone };
  }
  function paintLine() {
    if (!liveLine) return;
    if (IS_MOTOR) {
      var m1 = UI.motor_word || "المفتاح والمروحة";
      var m3 = !MOT.closed ? (UI.motor_off_hint || "✗ المفتاح مفتوح — مفيش تيار")
        : (MOT.rev ? (UI.motor_rev_hint || "⟲ الاتجاه اتقلب") : (UI.motor_on_hint || "✓ التيار بيمشي"));
      var w1 = liveLine.querySelector(".lv-night"), w2 = liveLine.querySelector(".lv-time"), w3 = liveLine.querySelector(".lv-h");
      if (w1 && w1.textContent !== m1) w1.textContent = m1;
      if (w2 && w2.textContent !== "") w2.textContent = "";
      if (w3 && w3.textContent !== m3) w3.textContent = m3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      if (liveProg) liveProg.textContent = "";
      return;
    }
    if (IS_SERIES) {
      var s1 = "بطاريات ومروحة";
      var s3 = !SER || !SER.closed ? "✗ المفتاح مفتوح — مفيش تيار"
        : (SER.count > 1 ? "✓ بطاريتين على التوالي — أسرع" : "✓ بطارية واحدة — بطيئة");
      var z1 = liveLine.querySelector(".lv-night"), z2 = liveLine.querySelector(".lv-time"), z3 = liveLine.querySelector(".lv-h");
      if (z1 && z1.textContent !== s1) z1.textContent = s1;
      if (z2 && z2.textContent !== "") z2.textContent = "";
      if (z3 && z3.textContent !== s3) z3.textContent = s3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      if (liveProg) liveProg.textContent = "";
      return;
    }
    if (IS_LAMP) {
      var L1 = UI.lamp_word || "المفتاح واللمبة";
      var L3 = LAMP.on ? (UI.lamp_on_hint || "✓ المسار كامل — اللمبة نوّرت")
        : (LAMP.broken ? (UI.lamp_break_hint || "✗ السلك مقطوع — المسار غير مكتمل")
                       : (UI.lamp_off_hint || "✗ المفتاح مفتوح — المسار غير مكتمل"));
      var q1 = liveLine.querySelector(".lv-night"), q2 = liveLine.querySelector(".lv-time"), q3 = liveLine.querySelector(".lv-h");
      if (q1 && q1.textContent !== L1) q1.textContent = L1;
      if (q2 && q2.textContent !== "") q2.textContent = "";
      if (q3 && q3.textContent !== L3) q3.textContent = L3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      if (liveProg) liveProg.textContent = "";
      return;
    }
    if (IS_POL) {
      var n1p = ar(Object.keys(POL.tested).length) + " " + (UI.of_word || "من") + " ٣";
      var n2p = "";
      var n3p = Object.keys(POL.tested).length >= 3 ? (UI.done_hint || "✓ تمام") : "قرّب المغناطيسين";
      var p1 = liveLine.querySelector(".lv-night"), p2 = liveLine.querySelector(".lv-time"), p3 = liveLine.querySelector(".lv-h");
      if (p1.textContent !== n1p) p1.textContent = n1p;
      if (p2.textContent !== n2p) p2.textContent = n2p;
      if (p3.textContent !== n3p) p3.textContent = n3p;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      return;
    }
    if (IS_CIR) {
      var doneC = Object.keys(CIRC.tested).length;
      var c1 = ar(doneC) + " " + (UI.of_word || "من") + " " + ar(CIRC.objs.length);
      var c3 = doneC >= CIRC.objs.length ? (UI.done_hint || "✓ تمام") : (UI.test_hint || "اسحب جسم للفتحة");
      var w1 = liveLine.querySelector(".lv-night"), w2 = liveLine.querySelector(".lv-time"), w3 = liveLine.querySelector(".lv-h");
      if (w1.textContent !== c1) w1.textContent = c1;
      if (w2.textContent !== "") w2.textContent = "";
      if (w3.textContent !== c3) w3.textContent = c3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      return;
    }
    if (IS_TEMP) {
      var doneT = Object.keys(TMP.tested).length;
      var t1 = ar(doneT) + " " + (UI.of_word || "من") + " ٣";
      var t3 = doneT >= 3 ? (UI.done_hint || "✓ تمام") : (UI.temp_hint || "قرّب المغناطيس من المسمار");
      var q1 = liveLine.querySelector(".lv-night"), q2 = liveLine.querySelector(".lv-time"), q3 = liveLine.querySelector(".lv-h");
      if (q1.textContent !== t1) q1.textContent = t1;
      if (q2.textContent !== "") q2.textContent = "";
      if (q3.textContent !== t3) q3.textContent = t3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = "none"; });
      return;
    }
    if (IS_MAG) {
      var done = Object.keys(MAG.tested).length, yes = 0;
      Object.keys(MAG.tested).forEach(function (k) { if (MAG.tested[k] === 1) yes++; });
      var n1 = ar(done) + " " + (UI.of_word || "من") + " " + ar(MAG.objs.length);
      var n2 = yes ? (ar(yes) + " " + (UI.did_stick || "انجذب")) : "";
      var n3 = done >= MAG.objs.length ? (UI.done_hint || "✓ تمام") : (UI.test_hint || "قرّب المغناطيس");
      var a1 = liveLine.querySelector(".lv-night"), a2 = liveLine.querySelector(".lv-time"), a3 = liveLine.querySelector(".lv-h");
      if (a1.textContent !== n1) a1.textContent = n1;
      if (a2.textContent !== n2) a2.textContent = n2;
      if (a3.textContent !== n3) a3.textContent = n3;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = n2 ? "" : "none"; });
      return;
    }
    if (IS_STARS && VARS) {
      var e1v = liveLine.querySelector(".lv-night"), e2v = liveLine.querySelector(".lv-time"), e3v = liveLine.querySelector(".lv-h");
      var mv = VARS.mags[clamp(varMag < 0 ? 0 : varMag, 0, VARS.mags.length - 1)];
      var tv = VARS.tones[clamp(varTone < 0 ? 0 : varTone, 0, VARS.tones.length - 1)];
      var hv = (VARS.times || [])[Math.round(driftT)] || "";
      if (e1v.textContent !== mv) e1v.textContent = mv;
      if (e2v.textContent !== (typeof tv === "string" ? tv : tv.name)) e2v.textContent = (typeof tv === "string" ? tv : tv.name);
      if (e3v.textContent !== hv) e3v.textContent = hv;
      Array.prototype.slice.call(liveLine.querySelectorAll(".lv-dot")).forEach(function (d) { d.style.display = ""; });
      return;
    }
    if (IS_STARS) {
      var ss = starsState();
      var e1s = liveLine.querySelector(".lv-night"), e2s = liveLine.querySelector(".lv-time"), e3s = liveLine.querySelector(".lv-h");
      var n1, n2, n3;
      if (ss.act && ss.actDone) { n1 = ss.act.name; n2 = ar(ss.n) + " " + (UI.lines_word || "خطوط"); n3 = UI.done_hint || "✓ تمام"; }
      else if (ss.act) { n1 = ss.act.name; n2 = ar(ss.on) + " " + (UI.of_word || "من") + " " + ar(ss.n) + " " + (UI.lines_word || "خطوط"); n3 = UI.draw_hint || "كمّل التوصيل"; }
      else if (ss.done) { n1 = (ss.done === ss.total ? (UI.all_done || "الكوكبات كلها") : ar(ss.done) + " " + (UI.done_word || "مكتملة")); n2 = ""; n3 = UI.done_hint || "✓ تمام"; }
      else { n1 = ar(ss.total) + " " + (UI.groups_word || "كوكبات"); n2 = ""; n3 = UI.start_hint || "ابدأ التوصيل"; }
      if (e1s.textContent !== n1) e1s.textContent = n1;
      if (e2s.textContent !== n2) e2s.textContent = n2;
      if (e3s.textContent !== n3) e3s.textContent = n3;
      var dts = liveLine.querySelectorAll(".lv-dot");
      if (dts[0]) dts[0].style.display = n2 ? "" : "none";
      liveProg.textContent = arTpl(UI.prog_groups || "وصلت {n} من {m} كوكبات", ss.done, ss.total);
      liveBarFill.style.width = Math.round(100 * ss.done / Math.max(1, ss.total)) + "%";
      return;
    }
    var isM = st.view === "month";
    var night = nightLabel(isM ? cur.dv : FIXED_N);
    var tm = TIMES[nearestTime(cur.tv)] || "";
    var hTxt = isM ? (UI.same_place || "") : fistsText(cur.tv);
    var e1 = liveLine.querySelector(".lv-night"), e2 = liveLine.querySelector(".lv-time"), e3 = liveLine.querySelector(".lv-h");
    if (e1.textContent !== night) e1.textContent = night;
    if (e2.textContent !== tm) e2.textContent = tm;
    if (e3.textContent !== hTxt) e3.textContent = hTxt;
    if (isM) {
      var got = 0; for (var i = 0; i < KEY_N.length; i++) if (st.nights[KEY_N[i]]) got++;
      liveProg.textContent = arTpl(UI.prog_nights || "شفت {n} من {m} ليالي", got, KEY_N.length);
      liveBarFill.style.width = Math.round(100 * got / KEY_N.length) + "%";
    } else {
      var g2 = Object.keys(st.hours).length;
      liveProg.textContent = arTpl(UI.prog_hours || "وصلت {n} من {m} ساعات", g2, N);
      liveBarFill.style.width = Math.round(100 * g2 / N) + "%";
    }
  }
  function syncSlider() {
    if (st.view !== "month" || document.activeElement === slider) return;
    var d = dayNow(cur.dv);
    if (+slider.value !== d) slider.value = d;
    slider.style.setProperty("--p", ((d - D1) / Math.max(1, D2 - D1) * 100).toFixed(1) + "%");
  }
  function applyChip() {
    if (NO_MOON) { hint.textContent = D.hint || UI.free_play_hint || ""; return; }
    hint.textContent = st.view === "month" ? (UI.chip_month || "") : (UI.chip_night || "");
  }

  /* ---------- geometry + placement ---------- */
  var geo = { w: 0, h: 0, R: 40, mx: 0, my: 0, below: false };
  var pos = { x: 0, y: 0, live: false };
  var lastKey = "";
  /* the moon sits on the sky arc: x is the hour (right = east, left = west),
     y is the arc height for that hour. The night of the month only changes the
     lit part of the disc, never the moon's place. */
  function padOf() { return geo.R * 1.14 + 8.5; }   /* the disc and its dashed ring keep 8px clear of the scene edge */
  function spanX() { return Math.max(1, geo.w - 2 * padOf()); }
  function spanY() { return Math.max(1, geo.h - 2 * padOf()); }
  function moonX(t) { return padOf() + (1 - clamp(t, 0, N - 1) / Math.max(1, N - 1)) * spanX(); }
  /* the sky arc: symmetric, its peak exactly at the middle of the night (midnight),
     both ends at the same height. hour 7pm..1am maps onto the four time slots. */
  var ARC = sceneCfg.arc || { base: 0.62, amp: 0.42 };
  function hourAt(t) { return clamp(t, 0, N - 1) / Math.max(1, N - 1); }   /* 0 = first slot, 1 = last */
  function moonY(t) {
    /* the height on screen is the fist count: every fist is the same number of pixels,
       the most fists is the top of the arc, the fewest is the bottom (both ends equal) */
    var arr = sceneCfg.fists || [];
    var k;
    if (arr.length) {
      var lo = Math.min.apply(null, arr), hi = Math.max.apply(null, arr);
      k = (fistsCont(t) - lo) / Math.max(0.001, hi - lo);
    } else { k = Math.sin(Math.PI * hourAt(t)); }
    return padOf() + clamp(ARC.base - ARC.amp * clamp(k, 0, 1), 0, 1) * spanY();
  }
  function arcX() { return moonX(cur.t); }
  function arcY() { return moonY(cur.t); }
  function measure() {
    if (NO_MOON) return;
    var w0 = scene.clientWidth || 1, h0 = scene.clientHeight || 1;
    geo.w = w0; geo.h = h0;
    geo.R = Math.max(24, Math.min(w0, h0) * 0.132);
    moonWrap.style.width = moonWrap.style.height = (geo.R * 2) + "px";
    moonWrap.style.marginLeft = moonWrap.style.marginTop = (-geo.R) + "px";
    pos.live = false; lastKey = ""; drawArc(); place(true);
  }
  function drawArc() {
    if (IS_STARS || !arcPath) return;
    var d = "", pts = [];
    for (var i = 0; i <= 28; i++) { var tt = i / 28 * (N - 1); pts.push([moonX(tt), moonY(tt)]); }
    d = "M" + pts[0][0].toFixed(1) + " " + pts[0][1].toFixed(1);
    for (var j = 1; j < pts.length; j++) d += " L" + pts[j][0].toFixed(1) + " " + pts[j][1].toFixed(1);
    arcPath.setAttribute("d", d);
  }
  function place(force) {
    if (IS_STARS) return;
    if (Math.abs(scene.clientWidth - geo.w) > 1 || Math.abs(scene.clientHeight - geo.h) > 1) { measure(); return; }
    var R = geo.R, w = geo.w, h = geo.h;
    var tx = moonX(cur.tv), ty = moonY(cur.tv);   /* always on the arc */
    var pad = padOf();                      /* the dashed ring sits outside the disc */
    tx = clamp(tx, pad, w - pad); ty = clamp(ty, pad, h - pad);
    geo.mx = tx; geo.my = ty;
    var dday = st.view === "month" ? cur.dv : FIXED_N;
    var sh = litAt(dday), dir = dday > MIRROR + 0.5 ? 1 : -1;   /* waxing: lit on the right (book p11) */
    var key = Math.round(tx) + "," + Math.round(ty) + "," + Math.round(sh * 100) + "," + dir;
    if (!force && key === lastKey) return;
    lastKey = key;
    moonWrap.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";
    mshadow.style.transform = "translateX(" + (dir * sh * 100).toFixed(1) + "%)";
    var below = (ty - R - 14) < 58;
    var ly = below ? Math.min(ty + R + 10, h - 52) : Math.max(ty - R - 12, 56);
    var lx = clamp(tx, Math.min(w * 0.42, 112), w - Math.min(w * 0.42, 112));
    if (below !== geo.below) { geo.below = below; labels.classList.toggle("below", below); }
    labels.style.transform = "translate3d(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px,0) translate(-50%," + (below ? "0" : "-100%") + ")";
  }

  /* ---------- words ---------- */
  var wordShown = sceneCfg.word_default || "", pendingWord = null, phaseTxt = "";
  function setWord(t) {
    if (!t || t === wordShown) return;
    if (typeof MOT !== "undefined" && MOT.table && MOT.table.classList.contains("on")) { wordShown = t; word.classList.remove("show"); return; }
    if (NO_MOON) { wordShown = t; word.textContent = t; word.classList.add("show"); return; }
    pendingWord = t;
    word.classList.remove("show");
  }
  function setWhen() {
    if (NO_MOON) return;
    if (when) when.style.display = "none";   /* the visible line is under the scene */
    if (st.mode === "play") setWord(phaseAt(st.view === "month" ? cur.dv : FIXED_N));
    paintLine();
  }

  /* ---------- apply a narration/data state ---------- */
  function apply(set) {
    if (!set) return;
    if (set.view) setView(set.view);
    var pd = st.d, pt = st.t;
    if (set.time != null) { want.t = set.time; st.t = set.time; }
    if (set.night != null) { var nd = DAYS[set.night]; if (nd != null) { want.d = nd; st.d = nd; } }
    if (set.day != null) { want.d = clamp(set.day, D1, D2); st.d = want.d; }
    /* the story owns the moon: when it sets a night or an hour, the moon goes there
       (unless the child's finger is on it right now) */
    if (!NO_MOON && !drag.on && (set.day != null || set.night != null || set.time != null)) pos.live = false;
    if (set.word) setWord(set.word);
    if (IS_STARS) {
      if (set.connect) connect(set.connect[0], set.connect[1]);
      if (set.belt) beltGuide(true);
      if (set.names) showNames();
      if (set.group) focusGroup(set.group);
      if (set.drift != null) { driftTarget = set.drift; paintVars(); }
      if (set.mag != null || set.tone != null) setVars(set.mag != null ? set.mag : null, set.tone != null ? set.tone : null);
      if (set.card) showCard(set.card);
    }
    if (IS_MAG) {
      if (set.test) magGoTo(set.test);
      if (set.demo) demoSet(set.demo);
    }
    if (IS_POL) {
      if (set.metals) polMetals(set.metals, set.metalsDur);
      if (set.pole) polCase(set.pole[0] === "a", set.pole[1] === "b");
      if (set.reset) polReset();
      if (set.reset) magReset();
    }
    if (IS_CIR) {
      if (set.circ) circCase(set.circ);
      if (set.reset) circReset();
    }
    if (IS_LAMP) {
      if (set.lamp) lampCase(set.lamp);
      if (set.reset) lampReset();
    }
    if (IS_MOTOR) {
      if (set.motor) motorCase(set.motor);
      if (set.reset) motorReset();
    }
    if (IS_SERIES) {
      if (set.sw) seriesSwitch(set.sw === "on" || set.sw === "closed");
      if (set.series) seriesCount(set.series === "two" ? 2 : 1);
      if (set.layout) seriesLayout(set.layout);
      if (set.paths) seriesPaths(set.paths);
      if (set.hint) seriesTip(set.hint, "warn");
      if (set.reset) seriesReset();
    }
    if (IS_TEMP) {
      if (set.tmp) tempCase(set.tmp);
      if (set.reset) tempReset();
    }
  }

  function setView(v) {
    if (IS_STARS) return;
    if (v !== "night" && v !== "month") return;
    if (st.view === v) { applyChip(); return; }
    st.view = v;
    var isM = v === "month";
    mNight.className = isM ? "" : "mon";
    mMonth.className = isM ? "mon" : "";
    noteEl.textContent = isM ? (UI.note_month || "") : (UI.note_night || "");
    slideRow.classList.toggle("off", !isM);
    want.t = st.t;                       /* «الشهر» freezes the moon where it stands */
    applyChip(); lastKey = ""; place(true); paintLine();
  }
  var revealT = 0;
  function chipReveal() {
    if (D.hint) { clearTimeout(revealT); applyChip(); return; }   /* the lesson has its own instruction: no generic flash */
    hint.textContent = UI.try_yourself || "جرّب بنفسك";
    clearTimeout(revealT);
    revealT = setTimeout(function () { applyChip(); }, 4200);
  }
  function pickMode(v) {
    if (nt.active || v === st.view) return;
    clearTimeout(revealT); setView(v); setWord(phaseAt(v === "month" ? cur.d : FIXED_N)); paintLine();
  }

  /* ---------- main loop: one rAF, time-based easing, transform-only writes ---------- */
  var lastT = 0, raf = 0;
  function loop(now) {
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    if (nt.active) tickNarration();
    if (!drag.on) {
      var k = 1 - Math.exp(-dt / 0.22);
      cur.d += (want.d - cur.d) * k;
      cur.t += (want.t - cur.t) * k;
      if (Math.abs(want.d - cur.d) < 0.0015) cur.d = want.d;
      if (Math.abs(want.t - cur.t) < 0.0015) cur.t = want.t;
    }
    var k2 = 1 - Math.exp(-dt / 0.45);
    var tv = cur.t, dv = st.view === "month" ? cur.d : FIXED_N;   /* «الشهر» freezes the moon */
    cur.tv += (tv - cur.tv) * k2; cur.dv += (dv - cur.dv) * k2;
    if (Math.abs(tv - cur.tv) < 0.001) cur.tv = tv;
    if (Math.abs(dv - cur.dv) < 0.001) cur.dv = dv;
    if (IS_STARS && DRIFT && !STAR.driftDrag) {
      if (Math.abs(driftTarget - driftT) > 0.002) {
        driftT += (driftTarget - driftT) * (1 - Math.exp(-dt / 0.25));
        driftApply(driftT);
      }
    }
    place(false); noteReach(); setWhen(); syncSlider(); npPaint();
    if (pendingWord && !word.classList.contains("show")) { word.textContent = pendingWord; wordShown = pendingWord; pendingWord = null; word.classList.add("show"); }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- narration clock: read from the audio element ---------- */
  function clock() {
    var a = players[nt.beat];
    if (!nt.fb && a && a.src) {
      if (a.paused && nt.pausedAt) return nt.pausedAt;
      return a.currentTime || 0;
    }
    return (performance.now() - nt.t0) / 1000;
  }
  /* a beat can carry keyframes: the moon travels the whole sentence, easing in and out,
     so the motion starts with the words and ends with them (never a jump in the first second) */
  function keyAt(keys, c) {
    if (!keys || !keys.length) return null;
    if (c <= keys[0].t) return keys[0].v;
    for (var i = 1; i < keys.length; i++) {
      if (c <= keys[i].t) {
        var a = keys[i - 1], b = keys[i];
        var p = (c - a.t) / Math.max(0.001, b.t - a.t);
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;   /* ease-in-out */
        return a.v + (b.v - a.v) * e;
      }
    }
    return keys[keys.length - 1].v;
  }
  function tickNarration() {
    var b = beats[nt.beat] || {}, steps = b.steps || [], c = clock();
    while (nt.step < steps.length && c >= (steps[nt.step].at || 0)) { apply(steps[nt.step].set); nt.step++; }
    if (!drag.on) {
      var tv2 = keyAt(b.sweep, c);
      if (tv2 != null) {
        want.t = tv2; st.t = tv2;
        if (st.view === "night") { cur.t = tv2; cur.tv = tv2; st.tn = tv2; }
      }
      var dv2 = keyAt(b.sweepD, c);
      if (dv2 != null) {
        want.d = dv2; st.d = dv2;
        if (st.view === "month") { cur.d = dv2; cur.dv = dv2; }
      }
    }
    if (nt.fb && c >= (nt.dur || b.dur || 6) + 0.6) enterBeat(nt.beat + 1);
  }
  function enterBeat(i) {
    if (i >= beats.length) { endNarration(); return; }
    nt.beat = i; nt.step = 0; nt.t0 = performance.now(); nt.pausedAt = 0;
    var b = beats[i] || {};
    nt.dur = b.dur || 6;
    apply(b.set);
    nt.fb = false;
    if (AUD[i]) {
      var a = getPlayer(i);
      try { a.currentTime = 0; } catch (e) {}
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { nt.fb = true; nt.t0 = performance.now(); });
    } else { nt.fb = true; nt.t0 = performance.now(); }
    warmNext(i);
  }
  function warmNext(i) {                        /* fetch the clip after this one, nothing further */
    var k = i + 1;
    if (k < AUD.length) { try { getPlayer(k); } catch (e) {} }
  }
  /* ================= إعادة المقطع + شريط التقدم ================= */
  var NP = { bar: null, fill: null, knob: null, clip: null, time: null, track: null, drag: null, durs: [], total: 0 };
  /* المشهد يرجع لحالته الأولية الثابتة (نفس زرار «رجّع من الأول») */
  function sceneBase() {
    if (typeof IS_MAG !== "undefined" && IS_MAG && typeof magReset === "function") magReset();
    if (typeof IS_POL !== "undefined" && IS_POL && typeof polReset === "function") polReset();
    if (typeof IS_TEMP !== "undefined" && IS_TEMP && typeof tempReset === "function") tempReset();
    if (typeof IS_CIR !== "undefined" && IS_CIR && typeof circReset === "function") circReset();
    if (typeof IS_LAMP !== "undefined" && IS_LAMP && typeof lampReset === "function") lampReset();
    if (typeof IS_MOTOR !== "undefined" && IS_MOTOR && typeof motorReset === "function") motorReset();
    if (typeof IS_SERIES !== "undefined" && IS_SERIES && typeof seriesReset === "function") seriesReset();
    if (typeof IS_STARS !== "undefined" && IS_STARS && typeof starsReset === "function") starsReset();
  }
  /* المشهد على حالة بداية المقطع i: نلغي كل اللي قبله ونعيد تطبيقه بالترتيب */
  function replayTo(i) {
    sceneBase();
    for (var k = 0; k < i; k++) {
      var b = beats[k] || {}, ss = b.steps || [];
      if (b.set) apply(b.set);
      for (var j = 0; j < ss.length; j++) apply(ss[j].set);
    }
    if (beats[i] && beats[i].set) apply(beats[i].set);
  }
  function npDigits(n) {
    return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); });
  }
  function npFmt(s) {
    s = Math.max(0, Math.round(s || 0));
    var m = Math.floor(s / 60), r = s % 60;
    return npDigits(m) + ":" + (r < 10 ? "٠" : "") + npDigits(r);
  }
  function npBuild() {
    if (NP.bar) return;
    var durs = [];
    for (var i = 0; i < beats.length; i++) durs.push(beats[i].dur || 6);
    NP.durs = durs;
    NP.total = durs.reduce(function (a, b) { return a + b; }, 0);
    var bar = el("div", "nprog");
    var head = el("div", "np-head");
    NP.clip = el("span", "np-clip", "—");
    NP.time = el("span", "np-time", "—");
    head.appendChild(NP.clip); head.appendChild(NP.time);
    var track = el("div", "np-track");
    NP.fill = el("i", "np-fill"); NP.knob = el("i", "np-knob");
    track.appendChild(NP.fill); track.appendChild(NP.knob);
    var acc = 0;
    for (var k = 0; k < durs.length - 1; k++) {
      acc += durs[k];
      var tk = el("span", "np-tick");
      tk.style.left = ((acc / NP.total) * 100).toFixed(2) + "%";
      track.appendChild(tk);
    }
    NP.track = track;
    bar.appendChild(head); bar.appendChild(track);
    NP.bar = bar;
    app.insertBefore(bar, scene.nextSibling);
    track.addEventListener("pointerdown", npDown);
    if (!window.PointerEvent) {
      track.addEventListener("touchstart", npDown, { passive: false });
      track.addEventListener("touchmove", npMove, { passive: false });
      track.addEventListener("touchend", npUp);
    }
    track.addEventListener("click", function (ev) { ev.stopPropagation(); });
  }
  function npShow() { if (!NP.bar) npBuild(); NP.bar.classList.remove("off"); npPaint(); }
  function npAt(px) {
    var r = NP.track.getBoundingClientRect();
    var f = clamp((px - r.left) / Math.max(1, r.width), 0, 0.9999);
    var pos = f * NP.total, acc = 0, i = 0;
    for (; i < NP.durs.length; i++) { if (pos < acc + NP.durs[i]) break; acc += NP.durs[i]; }
    if (i >= NP.durs.length) { i = NP.durs.length - 1; acc = NP.total - NP.durs[i]; }
    return { i: i, t: pos - acc };
  }
  function npStartAt() {
    stopAll();
    nt.active = true; st.mode = "intro"; nt.pausedAt = 0;
    scene.classList.remove("play"); scene.classList.add("narr");
    pos.live = false;
    play.textContent = UI.pause || "❚❚";
    if (varBar) varBar.classList.add("off");
    if (resetBtn) resetBtn.classList.add("off");
    if (MAG.strip) MAG.strip.classList.add("off");
    if (CIRC.strip) CIRC.strip.classList.add("off");
    if (TMP.strip) TMP.strip.classList.add("off");
    wakeOn();
  }
  function npPauseAll() {
    for (var i = 0; i < players.length; i++) {
      var a = players[i];
      if (a && !a.paused) { try { a.pause(); } catch (e) {} }
    }
  }
  function npSeek(i, t) {
    if (!NP.bar) return;
    npPauseAll();                       /* مفيش صوتين شغالين مع بعض */
    if (!nt.active) npStartAt();
    replayTo(i);
    var b = beats[i] || {}, ss = b.steps || [], n = 0;
    for (var j = 0; j < ss.length; j++) { if ((ss[j].at || 0) <= t) { apply(ss[j].set); n++; } }
    nt.beat = i; nt.step = n; nt.dur = NP.durs[i]; nt.fb = false;
    nt.t0 = performance.now() - t * 1000; nt.pausedAt = 0;
    var a = AUD[i] ? getPlayer(i) : null;
    if (a) {
      var put = function () { try { a.currentTime = t; } catch (e) {} };
      put();
      /* الملف ممكن يكون لسه بيتحمّل، فالمكان بيرجع صفر: نثبّته لحد ما يمسك */
      var tries = 0;
      var fix = function () {
        if (tries++ > 30) return;
        if (a.readyState < 1) { setTimeout(fix, 100); return; }   /* لسه بيتحمّل: استنى */
        if (Math.abs((a.currentTime || 0) - t) > 0.5) { put(); setTimeout(fix, 120); }
      };
      setTimeout(fix, 60);
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () { nt.fb = true; nt.t0 = performance.now() - t * 1000; });
    } else { nt.fb = true; }
    if (typeof warmNext === "function") warmNext(i); else if (typeof warmPlayers === "function") warmPlayers();
    npPaint();
  }
  function npPaintAt(px) {
    if (!NP.bar) return;
    var a = npAt(px), before = 0;
    for (var k = 0; k < a.i; k++) before += NP.durs[k];
    var f = (before + a.t) / NP.total;
    NP.fill.style.width = (f * 100).toFixed(2) + "%";
    NP.knob.style.left = (f * 100).toFixed(2) + "%";
    NP.clip.textContent = npDigits(a.i + 1) + " / " + npDigits(NP.durs.length);
    NP.time.textContent = npFmt(before + a.t) + " / " + npFmt(NP.total);
  }
  function npDown(ev) {
    if (!NP.bar) return;
    if (ev.button != null && ev.button > 0) return;
    if (ev.cancelable) ev.preventDefault();
    ev.stopPropagation();
    var px = (ev.touches && ev.touches[0]) ? ev.touches[0].clientX : ev.clientX;
    var pos = nt.active ? clock() : (nt.pausedAt || 0);
    NP.drag = { x0: px, moved: 0, at: npAt(px), pos: pos, wasActive: !!nt.active };
    if (nt.active) { nt.pausedAt = pos; npPauseAll(); }   /* ١) وقّف الصوت فورًا، مش إعادة */
    if (window.PointerEvent) {
      try { NP.track.setPointerCapture(ev.pointerId); } catch (e) {}
      NP.track.addEventListener("pointermove", npMove);
      NP.track.addEventListener("pointerup", npUp);
      NP.track.addEventListener("pointercancel", npUp);
    }
    npPaintAt(px);
  }
  function npMove(ev) {
    if (!NP.drag) return;
    if (ev.cancelable) ev.preventDefault();
    var px = (ev.touches && ev.touches[0]) ? ev.touches[0].clientX : ev.clientX;
    if (Math.abs(px - NP.drag.x0) > 4) NP.drag.moved = 1;
    NP.drag.at = npAt(px);
    npPaintAt(px);                        /* ٢) معاينة بس — مفيش صوت */
  }
  function npUp(ev) {
    if (!NP.drag) return;
    var d = NP.drag; NP.drag = null;
    if (window.PointerEvent) {
      NP.track.removeEventListener("pointermove", npMove);
      NP.track.removeEventListener("pointerup", npUp);
      NP.track.removeEventListener("pointercancel", npUp);
    }
    var tgt = d.moved ? d.at : { i: d.at.i, t: 0 };
    if (d.wasActive && tgt.i === nt.beat && Math.abs(tgt.t - d.pos) < 0.4) { npResume(); return; }  /* ٥) رجع لنفس المكان */
    npSeek(tgt.i, tgt.t);                 /* ٣) seek مرة واحدة بس */
  }
  function npResume() {
    nt.pausedAt = 0;
    var a = players[nt.beat];
    if (!a) return;
    var pr = a.play();
    if (pr && pr.catch) pr.catch(function () { nt.fb = true; });
  }
  function npPaint() {
    if (!NP || !NP.bar || NP.bar.classList.contains("off") || NP.drag) return;
    var i = clamp(nt.beat || 0, 0, NP.durs.length - 1);
    var t = nt.active ? clock() : (nt.pausedAt || 0);
    t = clamp(t, 0, NP.durs[i]);
    var before = 0;
    for (var k = 0; k < i; k++) before += NP.durs[k];
    var f = NP.total ? (before + t) / NP.total : 0;
    NP.fill.style.width = (f * 100).toFixed(2) + "%";
    NP.knob.style.left = (f * 100).toFixed(2) + "%";
    NP.clip.textContent = npDigits(i + 1) + " / " + npDigits(NP.durs.length);
    NP.time.textContent = npFmt(before + t) + " / " + npFmt(NP.total);
  }

  function startNarration() {
    stopAll(); st.mode = "intro"; nt.active = true; nt.beat = 0; nt.step = 0; wakeOn();
    scene.classList.remove("play"); scene.classList.add("narr");
    pos.live = false;
    play.textContent = UI.pause || "❚❚";
    if (varBar) varBar.classList.add("off");
    if (resetBtn) resetBtn.classList.add("off");
    if (MAG.strip) MAG.strip.classList.add("off");
    if (CIRC.strip) CIRC.strip.classList.add("off");
    if (TMP.strip) TMP.strip.classList.add("off");
    if (NO_MOON) hint.classList.remove("show");
    replayTo(0); npShow();
    enterBeat(0); warmNext(0);
  }
  /* keep the phone awake while the story plays; release it when the story stops or the child leaves */
  var WAKE_MP4 = "data:video/mp4;base64,AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAARlbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAA+gAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAA490cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAA+gAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAABAAAAAQAAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAPoAAAEAAABAAAAAAMHbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAyAAAAMgBVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAACsm1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAnJzdGJsAAAAvnN0c2QAAAAAAAAAAQAAAK5hdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAABAAEABIAAAASAAAAAAAAAABFUxhdmM2Mi4yOC4xMDMgbGlieDI2NAAAAAAAAAAAAAAAGP//AAAANGF2Y0MBZAAK/+EAF2dkAAqs2V7ARAAAAwAEAAADAMg8SJZYAQAGaOvjyyLA/fj4AAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAAB/4AAAAAAAAABhzdHRzAAAAAAAAAAEAAAAZAAACAAAAABRzdHNzAAAAAAAAAAEAAAABAAAA2GN0dHMAAAAAAAAAGQAAAAEAAAQAAAAAAQAACgAAAAABAAAEAAAAAAEAAAAAAAAAAQAAAgAAAAABAAAKAAAAAAEAAAQAAAAAAQAAAAAAAAABAAACAAAAAAEAAAoAAAAAAQAABAAAAAABAAAAAAAAAAEAAAIAAAAAAQAACgAAAAABAAAEAAAAAAEAAAAAAAAAAQAAAgAAAAABAAAKAAAAAAEAAAQAAAAAAQAAAAAAAAABAAACAAAAAAEAAAoAAAAAAQAABAAAAAABAAAAAAAAAAEAAAIAAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAZAAAAAQAAAHhzdHN6AAAAAAAAAAAAAAAZAAACtwAAAAwAAAAMAAAADAAAAAwAAAASAAAADgAAAAwAAAAMAAAAEgAAAA4AAAAMAAAADAAAABIAAAAOAAAADAAAAAwAAAASAAAADgAAAAwAAAAMAAAAEgAAAA4AAAAMAAAADAAAABRzdGNvAAAAAAAAAAEAAASVAAAAYnVkdGEAAABabWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAbWRpcmFwcGwAAAAAAAAAAAAAAAAtaWxzdAAAACWpdG9vAAAAHWRhdGEAAAABAAAAAExhdmY2Mi4xMi4xMDMAAAAIZnJlZQAABAdtZGF0AAACoAYF//+c3EXpvebZSLeWLNgg2SPu73gyNjQgLSBjb3JlIDE2NSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjUgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0xIHJlZj0zIGRlYmxvY2s9MTowOjAgYW5hbHlzZT0weDM6MHgxMTMgbWU9aGV4IHN1Ym1lPTcgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MSBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTEgOHg4ZGN0PTEgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9LTIgdGhyZWFkcz0xIGxvb2thaGVhZF90aHJlYWRzPTEgc2xpY2VkX3RocmVhZHM9MCBucj0wIGRlY2ltYXRlPTEgaW50ZXJsYWNlZD0wIGJsdXJheV9jb21wYXQ9MCBjb25zdHJhaW5lZF9pbnRyYT0wIGJmcmFtZXM9MyBiX3B5cmFtaWQ9MiBiX2FkYXB0PTEgYl9iaWFzPTAgZGlyZWN0PTEgd2VpZ2h0Yj0xIG9wZW5fZ29wPTAgd2VpZ2h0cD0yIGtleWludD0yNTAga2V5aW50X21pbj0yNSBzY2VuZWN1dD00MCBpbnRyYV9yZWZyZXNoPTAgcmNfbG9va2FoZWFkPTQwIHJjPWNyZiBtYnRyZWU9MSBjcmY9MjMuMCBxY29tcD0wLjYwIHFwbWluPTAgcXBtYXg9NjkgcXBzdGVwPTQgaXBfcmF0aW89MS40MCBhcT0xOjEuMDAAgAAAAA9liIQAO//+906/AptUwmEAAAAIQZokbEO//uAAAAAIQZ5CeIX/wYEAAAAIAZ5hdEK/xIAAAAAIAZ5jakK/xIEAAAAOQZpoSahBaJlMCHf//uEAAAAKQZ6GRREsL//BgQAAAAgBnqV0Qr/EgQAAAAgBnqdqQr/EgAAAAA5BmqxJqEFsmUwId//+4AAAAApBnspFFSwv/8GBAAAACAGe6XRCv8SAAAAACAGe62pCv8SAAAAADkGa8EmoQWyZTAhv//7hAAAACkGfDkUVLC//wYEAAAAIAZ8tdEK/xIEAAAAIAZ8vakK/xIAAAAAOQZs0SahBbJlMCGf//uAAAAAKQZ9SRRUsL//BgQAAAAgBn3F0Qr/EgAAAAAgBn3NqQr/EgAAAAA5Bm3hJqEFsmUwIV//+wQAAAApBn5ZFFSwv/8GAAAAACAGftXRCv8SBAAAACAGft2pCv8SB";
  var wakeLock = null, wakeVid = null;
  function wakeFallback() {
    if (wakeVid) return;
    try {
      wakeVid = document.createElement("video");
      wakeVid.setAttribute("playsinline", ""); wakeVid.muted = true; wakeVid.loop = true;
      wakeVid.style.cssText = "position:fixed;width:1px;height:1px;opacity:.01;pointer-events:none;left:0;bottom:0";
      wakeVid.src = WAKE_MP4; document.body.appendChild(wakeVid);
      var pr = wakeVid.play(); if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  function wakeOn() {
    if (wakeLock || wakeVid) return;
    if (navigator.wakeLock && navigator.wakeLock.request) {
      try {
        navigator.wakeLock.request("screen").then(function (wl) {
          wakeLock = wl;
          wl.addEventListener("release", function () { wakeLock = null; });
        }).catch(function () { wakeFallback(); });
        return;
      } catch (e) {}
    }
    wakeFallback();
  }
  function wakeOff() {
    if (wakeLock) { try { wakeLock.release(); } catch (e) {} wakeLock = null; }
    if (wakeVid) { try { wakeVid.pause(); if (wakeVid.parentNode) wakeVid.parentNode.removeChild(wakeVid); } catch (e) {} wakeVid = null; }
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden && nt.active && !wakeLock && !wakeVid) wakeOn(); });
  function stopAll() { nt.active = false; wakeOff(); players.forEach(function (a) { try { a.pause(); } catch (e) {} }); }
  /* the story has just shown the constellations once; the child's turn starts from a clean sky */
  function starsReset() {
    Object.keys(STAR.lines || {}).forEach(function (k) { STAR.lines[k].classList.remove("on"); });
    (STAR.groups || []).forEach(function (g) { g._active = 0; g._done = 0; if (g._el) g._el.classList.remove("on"); });
    Object.keys(STAR.chips || {}).forEach(function (n) { STAR.chips[n].classList.remove("done"); });
    Object.keys(STAR.el || {}).forEach(function (id) {
      var st2 = (sceneCfg.stars || []).filter(function (x) { return x.id === id; })[0] || {};
      STAR.b[id] = (st2.spark || st2.big) ? 0.85 : 0.4; paintStar(id);
    });
    STAR.last = null; beltGuide(false);
  }
  function endNarration() {
    stopAll(); st.mode = "play";
    if (NP.bar) { nt.pausedAt = (NP.durs[nt.beat] || 0); npPaint(); }
    if (IS_STARS) { starsReset(); paintLine(); }
    if (IS_POL && PMET.stage) polMetals("clear");
    scene.classList.add("play"); scene.classList.remove("narr");
    play.textContent = UI.play || "▶";
    chipReveal();
    if (varBar) varBar.classList.remove("off");
    if (resetBtn) resetBtn.classList.remove("off");
    if (MAG.strip) MAG.strip.classList.remove("off");
    if (CIRC.strip) CIRC.strip.classList.remove("off");
    if (TMP.strip) TMP.strip.classList.remove("off");
    if (IS_TEMP) tempPlayStart();
    if (IS_STARS) { hint.classList.add("show"); word.classList.remove("show"); }
    setVars(varMag < 0 ? 0 : null, varTone < 0 ? 0 : null);
    paintLine();
    scheduleIdleHint();
  }
  play.addEventListener("click", function () {
    if (nt.active) { stopAll(); st.paused = true; nt.pausedAt = (players[nt.beat] || {}).currentTime || 0; play.textContent = UI.play || "▶"; return; }
    if (st.paused) {
      st.paused = false; nt.active = true; play.textContent = UI.pause || "❚❚";
      var a2 = players[nt.beat]; var pr = a2 && a2.play(); if (pr && pr.catch) pr.catch(function () { nt.fb = true; });
      return;
    }
    startNarration();
  });
  refresh.addEventListener("click", function () { hideQuiz(); bye.classList.remove("show"); startNarration(); });
  tryNow.addEventListener("click", function () { hideQuiz(); bye.classList.remove("show"); endNarration(); });
  replay.addEventListener("click", function () { hideQuiz(); bye.classList.remove("show"); startNarration(); });

  /* ---------- free play: the moon itself is the handle ---------- */
  function setDate(v, instant) { var t = clamp(v, D1, D2); want.d = t; st.d = t; if (instant) { cur.d = t; if (st.view === "month") cur.dv = t; } }
  function setTime(v, instant) { var t = clamp(v, 0, N - 1); want.t = t; st.t = t; if (st.view === "night") st.tn = t; if (instant) { cur.t = t; if (st.view === "night") cur.tv = t; } }
  function ptOf(ev) { var r = scene.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function onDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    if (nt.active) return;                                  /* the story owns the moon; touch is locked */
    if (st.view === "month") return;                        /* «الشهر» is the slider's job */
    if (st.mode !== "play") endNarration();
    var p = ptOf(ev);
    var inside = Math.hypot(p.x - geo.mx, p.y - geo.my) < geo.R * 1.6;
    drag.on = true; drag.free = inside; drag.moved = false;
    drag.sx = p.x; drag.sy = p.y; drag.sd = cur.d; drag.st0 = cur.t;
    drag.tap = { x: p.x, y: p.y, inside: inside };
    if (inside) { pos.x = geo.mx; pos.y = geo.my; pos.live = true; scene.classList.add("grab"); }
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  }
  function onMove(ev) {
    if (!drag.on || !drag.free) return;
    var p = ptOf(ev), dx = p.x - drag.sx, dy = p.y - drag.sy;
    drag.sx = p.x; drag.sy = p.y;
    if (Math.abs(p.x - drag.tap.x) > 4 || Math.abs(p.y - drag.tap.y) > 4) drag.moved = true;
    /* the night is one span of finger travel across the sky; the disc never changes here */
    setTime(drag.st0 - (p.x - drag.tap.x) / spanX() * (N - 1), true);
    place(true);
    if (ev.cancelable) ev.preventDefault();
  }
  function onUp() {
    if (!drag.on) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    var wasFree = drag.free, moved = drag.moved, tap = drag.tap;
    drag.on = false; drag.free = false;
    scene.classList.remove("grab");
    if (!moved && !nt.active) setTime(nearestTime(cur.t) + 1 > N - 1 ? 0 : nearestTime(cur.t) + 1);
    if (moved) { setDate(dayNow(cur.d), true); setTime(nearestTime(cur.t), true); }
    pos.live = moved ? wasFree : false;   /* the moon stays exactly where the child let go */
    lastKey = ""; place(true);
    scheduleIdleHint();
  }
  var idleTimer = 0;
  function scheduleIdleHint() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (drag.on || nt.active || st.mode !== "play") return;
      scene.classList.remove("play"); void scene.offsetWidth; scene.classList.add("play");   /* restart the ring pulse */
    }, 6000);
  }
  if (!NO_MOON) scene.addEventListener("pointerdown", onDown);

  /* ---------- stars scene: the child draws the constellations ---------- */
  function starXY(id) {
    var list = sceneCfg.stars || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return { x: list[i].x, y: list[i].y };
    return { x: .5, y: .5 };
  }
  function ekey(a, b) { return a < b ? a + "|" + b : b + "|" + a; }
  function edgeGroup(a, b) {
    for (var i = 0; i < STAR.groups.length; i++) {
      var es = STAR.groups[i].edges || [];
      for (var j = 0; j < es.length; j++) {
        if ((es[j][0] === a && es[j][1] === b) || (es[j][0] === b && es[j][1] === a)) return STAR.groups[i];
      }
    }
    return null;
  }
  function paintStar(id) {
    var e = STAR.el[id]; if (!e) return;
    var b = STAR.b[id] || 0.4;
    e.style.opacity = Math.min(1, 0.55 + b * 0.5).toFixed(2);
    e.style.transform = "translate(-50%,-50%) scale(" + (0.8 + b * 0.5).toFixed(2) + ")";
    /* a plain sky star until the child joins it: only then does it light up and keep a ring */
    e.classList.toggle("lit", b >= 0.55);
  }
  function placeGroupName(g) {
    if (!g || !g._el) return;
    var r = scene.getBoundingClientRect();
    var xs = [], ys = [];
    (g.stars || []).forEach(function (id) {
      var b = STAR.base[id]; if (!b) return;
      xs.push(b.x * r.width); ys.push(b.y * r.height);
    });
    if (!xs.length) return;
    var lw = g._el.offsetWidth || 110, lh = g._el.offsetHeight || 24;
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
    var ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    var topBand = 54;                                    /* the chip */
    var above = (ymin - lh - 12) >= topBand;
    var ly = above ? (ymin - lh - 8) : Math.min(ymax + 10, r.height - lh - 6);
    /* keep the constellation names in the sky band, never down on the town */
    if (IS_STARS) ly = Math.min(ly, r.height * 0.46 - lh);
    var lx = clamp((xmin + xmax) / 2, lw / 2 + 8, r.width - lw / 2 - 8);
    g._el.style.left = lx + "px";
    g._el.style.top = (ly + lh / 2) + "px";               /* .gname is centred with translate(-50%,-50%) */
    g._el.dataset.side = above ? "above" : "below";
  }
  function placeAllNames() { (STAR.groups || []).forEach(placeGroupName); }
  function brighten(id, add) {
    STAR.b[id] = Math.min(1, (STAR.b[id] || 0.4) + add);
    paintStar(id);
    STAR.el[id].classList.add("hit");
    setTimeout(function () { STAR.el[id] && STAR.el[id].classList.remove("hit"); }, 420);
  }
  function connect(a, b) {
    var k = ekey(a, b);
    if (!STAR.el[a] || !STAR.el[b] || STAR.lines[k] && STAR.lines[k].classList.contains("on")) return false;
    var g = edgeGroup(a, b);
    if (!g) return false;
    var ln = STAR.lines[k];
    if (ln) ln.classList.add("on");
    brighten(a, 0.16); brighten(b, 0.16);
    STAR.last = g;
    if (!g._active) { g._active = 1; fillCell(STAR.groups.indexOf(g), 0); }
    var done = (g.edges || []).every(function (e) { return STAR.lines[ekey(e[0], e[1])] && STAR.lines[ekey(e[0], e[1])].classList.contains("on"); });
    if (done && !g._done) {
      g._done = 1;
      if (g._el) g._el.classList.add("on");
      if (STAR.chips[g.name]) STAR.chips[g.name].classList.add("done");
      fillCell(STAR.groups.indexOf(g), 1);
      placeGroupName(g);
      if (/أوريون/.test(g.name)) beltGuide(true);
    }
    return true;
  }
  function autoConnect(i) {
    var g = STAR.groups[i]; if (!g) return;
    STAR.last = g;
    g._active = 1; fillCell(i, 0);
    var tok = g._tok = (g._tok || 0) + 1;                 /* a second tap cancels the lines still on their way */
    (g.edges || []).forEach(function (e, n) {
      setTimeout(function () { if (g._tok !== tok) return; connect(e[0], e[1]); }, 160 * n);
    });
  }
  function groupLinesOn(g) {
    var k = 0;
    (g.edges || []).forEach(function (e) { var key = ekey(e[0], e[1]); if (STAR.lines[key] && STAR.lines[key].classList.contains("on")) k++; });
    return k;
  }
  function clearCells(ri) {
    Object.keys(st.cells).forEach(function (k) { if (k.indexOf(ri + "_") === 0) delete st.cells[k]; });
  }
  /* a tap on a name connects it; the next tap on the same name takes it back to a dark sky */
  function disconnectGroup(i) {
    var g = STAR.groups[i]; if (!g || !groupLinesOn(g)) return false;
    g._tok = (g._tok || 0) + 1;
    (g.edges || []).forEach(function (e) { var k = ekey(e[0], e[1]); if (STAR.lines[k]) STAR.lines[k].classList.remove("on"); });
    g._active = 0; g._done = 0;
    if (g._el) g._el.classList.remove("on");
    if (STAR.chips[g.name]) STAR.chips[g.name].classList.remove("done");
    clearCells(i);
    (g.stars || []).forEach(function (id) {
      var still = false;
      STAR.groups.forEach(function (gg) {
        (gg.edges || []).forEach(function (e) {
          if (e[0] !== id && e[1] !== id) return;
          var k = ekey(e[0], e[1]);
          if (STAR.lines[k] && STAR.lines[k].classList.contains("on")) still = true;
        });
      });
      if (!still && STAR.el[id]) { STAR.b[id] = STAR.b0[id]; paintStar(id); }
    });
    if (/أوريون/.test(g.name)) beltGuide(false);
    if (STAR.last === g) STAR.last = null;
    paintLine();
    return true;
  }
  function toggleGroup(i) {
    var g = STAR.groups[i]; if (!g) return;
    if (groupLinesOn(g)) { disconnectGroup(i); return; }
    autoConnect(i);
  }
  function focusGroup(name) {
    for (var i = 0; i < STAR.groups.length; i++) {
      var g = STAR.groups[i];
      if (g.name === name || (g.shape && name === g.shape)) {
        if (g._el) g._el.classList.add("on");
        if (STAR.chips[g.name]) STAR.chips[g.name].classList.add("done");
        fillCell(i, 1);
      }
    }
  }
  function showNames() {
    STAR.groups.forEach(function (g) { if (g._done && g._el) g._el.classList.add("on"); });
  }
  function beltGuide(on) {
    if (!STAR.beltEl) return;
    STAR.beltEl.classList[on ? "add" : "remove"]("on");
  }
  function nearestStar(px, py, maxPx) {
    var r = scene.getBoundingClientRect(), best = null, bd = 1e9;
    Object.keys(STAR.el).forEach(function (id) {
      var e = STAR.el[id], x = r.left + parseFloat(e.style.left) / 100 * r.width, y = r.top + parseFloat(e.style.top) / 100 * r.height;
      var d = Math.hypot(px - x, py - y);
      if (d < bd) { bd = d; best = id; }
    });
    return bd <= maxPx ? best : null;
  }
  function scenePt(ev) { var r = scene.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width, y: (ev.clientY - r.top) / r.height, px: ev.clientX, py: ev.clientY }; }
  function starDown(ev) {
    if (ev.button != null && ev.button !== 0) return;
    if (nt.active) endNarration();             /* a touch stops the story and hands the sky to the child */
    if (st.mode !== "play") endNarration();
    var id = nearestStar(ev.clientX, ev.clientY, 42);
    if (!id) { if (STAR.card) STAR.card.classList.remove("on"); return; }
    if (DRIFT && groupOf(id) && groupOf(id).name === DRIFT.group) {
      STAR.driftDrag = { sx: ev.clientX, t0: driftT, moved: false };
      if (STAR.card) STAR.card.classList.remove("on");
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    STAR.tapId = id;
    STAR.from = id;
    var p = starXY(id), pt = scenePt(ev);
    STAR.temp.setAttribute("x1", p.x); STAR.temp.setAttribute("y1", p.y);
    STAR.temp.setAttribute("x2", pt.x); STAR.temp.setAttribute("y2", pt.y);
    STAR.temp.classList.add("on");
    var g = null;
    STAR.groups.forEach(function (gg) { if ((gg.stars || []).indexOf(id) >= 0) g = gg; });
    if (g && !g._active) { g._active = 1; fillCell(STAR.groups.indexOf(g), 0); }
    if (ev.cancelable) ev.preventDefault();
  }
  function starMove(ev) {
    if (STAR.driftDrag) {
      var dx = ev.clientX - STAR.driftDrag.sx;
      if (Math.abs(dx) > 4) STAR.driftDrag.moved = true;
      driftApply(STAR.driftDrag.t0 + dx / (scene.getBoundingClientRect().width * 0.35));
      driftTarget = driftT;
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    if (!STAR.from) return;
    var pt = scenePt(ev);
    STAR.temp.setAttribute("x2", pt.x); STAR.temp.setAttribute("y2", pt.y);
    var tgt = nearestStar(ev.clientX, ev.clientY, 42);
    Object.keys(STAR.el).forEach(function (id) { STAR.el[id].classList.toggle("aim", id === tgt && !!edgeGroup(STAR.from, id)); });
    if (ev.cancelable) ev.preventDefault();
  }
  function starUp(ev) {
    if (STAR.driftDrag) {
      var wasMoved = STAR.driftDrag.moved;
      STAR.driftDrag = null;
      if (!wasMoved) { /* a tap on the constellation: nothing extra */ }
      return;
    }
    if (!STAR.from) { return; }
    var from = STAR.from; STAR.from = null;
    STAR.temp.classList.remove("on");
    Object.keys(STAR.el).forEach(function (id) { STAR.el[id].classList.remove("aim"); });
    var tgt = nearestStar(ev.clientX, ev.clientY, 42);
    if (tgt && tgt !== from) { connect(from, tgt); return; }
    showCard(from);
  }
  function starsInit() {
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "starlines");
    svg.setAttribute("viewBox", "0 0 1 1");
    svg.setAttribute("preserveAspectRatio", "none");
    scene.appendChild(svg); STAR.svg = svg;
    STAR.groups = sceneCfg.groups || [];
    var bg = sceneCfg.belt;
    if (bg) {
      var p1 = starXY(bg.from), p2 = starXY(bg.to);
      var bl = document.createElementNS(NS, "line");
      bl.setAttribute("x1", p1.x); bl.setAttribute("y1", p1.y);
      bl.setAttribute("x2", p2.x); bl.setAttribute("y2", p2.y);
      bl.setAttribute("class", "ln belt"); bl.setAttribute("vector-effect", "non-scaling-stroke");
      svg.appendChild(bl); STAR.beltEl = bl;
    }
    STAR.groups.forEach(function (g) {
      (g.edges || []).forEach(function (e) {
        var k = ekey(e[0], e[1]), a = starXY(e[0]), b = starXY(e[1]);
        var ln = document.createElementNS(NS, "line");
        ln.setAttribute("x1", a.x); ln.setAttribute("y1", a.y);
        ln.setAttribute("x2", b.x); ln.setAttribute("y2", b.y);
        ln.setAttribute("class", "ln"); ln.setAttribute("vector-effect", "non-scaling-stroke");
        svg.appendChild(ln); STAR.lines[k] = ln;
      });
    });
    var tp = document.createElementNS(NS, "line");
    tp.setAttribute("class", "ln temp"); tp.setAttribute("vector-effect", "non-scaling-stroke");
    svg.appendChild(tp); STAR.temp = tp;
    (sceneCfg.stars || []).forEach(function (s) {
      var d = el("div", "star" + (s.spark ? " spark" : (s.big ? " big" : "")));
      d.style.left = (s.x * 100) + "%"; d.style.top = (s.y * 100) + "%";
      d.dataset.id = s.id; scene.appendChild(d); STAR.el[s.id] = d;
      STAR.b[s.id] = (s.spark || s.big) ? 0.85 : 0.4; STAR.b0[s.id] = STAR.b[s.id]; paintStar(s.id);
    });
    STAR.groups.forEach(function (g) {
      var n = el("div", "gname", g.name), p = g.label || { x: 0.5, y: 0.12 };
      n.style.left = (p.x * 100) + "%"; n.style.top = (p.y * 100) + "%";
      scene.appendChild(n); g._el = n;
    });
    var list = el("div", "names");
    if (sceneCfg.names_list === false || DRIFT) list.style.display = "none";
    STAR.groups.forEach(function (g, i) {
      var c = el("button", "chip", g.name);
      c.addEventListener("click", function (ev) { ev.stopPropagation(); if (nt.active) return; toggleGroup(i); });
      list.appendChild(c); STAR.chips[g.name] = c;
    });
    app.appendChild(list);
    (sceneCfg.stars || []).forEach(function (st2) { STAR.base[st2.id] = { x: st2.x, y: st2.y }; });
    var lm = sceneCfg.landmark;
    if (lm) {
      var lmk = el("div", "landmark");
      lmk.style.left = (lm.x * 100) + "%"; lmk.style.top = (lm.y * 100) + "%";
      lmk.innerHTML = MINARET_SVG;
      lmk.appendChild(el("span", "lmlabel", lm.label || ""));
      scene.appendChild(lmk);
    }
    var cardEl = el("div", "scard"); scene.appendChild(cardEl); STAR.card = cardEl;
    if (DRIFT) {
      STAR.groups.forEach(function (g) {
        if (g.name !== DRIFT.group) return;
        (g.edges || []).forEach(function (e) {
          var k = ekey(e[0], e[1]);
          if (STAR.lines[k]) STAR.lines[k].classList.add("on");
        });
        if (g._el) g._el.classList.add("on");
      });
      driftApply(0);
    }
    scene.classList.add("stars");
    setTimeout(placeAllNames, 400);
    window.addEventListener("resize", placeAllNames);
    scene.addEventListener("pointerdown", starDown);
    window.addEventListener("pointermove", starMove, { passive: false });
    window.addEventListener("pointerup", starUp);
  }

  /* ---------- magnet scene (١٠أ): the child drags the magnet over the objects ---------- */
  function magHome() { return sceneCfg.magnet_home || { x: 0.5, y: 0.9 }; }
  function magPlace(x, y, glide) {
    MAG.x = clamp(x, 0.06, 0.94); MAG.y = clamp(y, 0.05, 0.95);
    if (MAG.magnet) {
      MAG.magnet.classList.toggle("glide", !!glide);
      MAG.magnet.style.left = (MAG.x * 100) + "%";
      MAG.magnet.style.top = (MAG.y * 100) + "%";
    }
    MAG.stuck.forEach(function (o) {
      var w = MAG.el[o.id]; if (!w) return;
      w.style.left = ((MAG.x + 0.075) * 100) + "%";
      w.style.top = ((MAG.y - 0.085) * 100) + "%";
    });
  }
  function magInit() {
    scene.classList.add("mag");
    scene.appendChild(el("div", "desk"));
    MAG.objs = sceneCfg.objects || [];
    MAG.magnet = el("img", "mgmagnet");
    MAG.magnet.src = A[sceneCfg.magnet] || ""; MAG.magnet.alt = "";
    MAG.magnet.draggable = false;
    scene.appendChild(MAG.magnet);
    magPlace(magHome().x, magHome().y, false);
    MAG.objs.forEach(function (o) {
      var w = el("div", "mgobj");
      w.dataset.id = o.id;
      var im = new Image(); im.src = A[o.asset] || ""; im.alt = "";
      w.appendChild(im);
      w.appendChild(el("span", "mgn", o.name || ""));
      w.style.left = (o.x * 100) + "%"; w.style.top = (o.y * 100) + "%";
      scene.appendChild(w); MAG.el[o.id] = w;
    });
    MAG.label = el("div", "mgtip"); scene.appendChild(MAG.label);
    var strip = el("div", "mgstrip");
    MAG.objs.forEach(function (o, i) {
      var c = el("div", "mgchip");
      var im2 = new Image(); im2.src = A[o.asset] || ""; im2.alt = "";
      c.appendChild(im2); c.dataset.i = String(i);
      strip.appendChild(c); o._chip = c;
    });
    MAG.strip = strip;
    MAG.magnet.addEventListener("pointerdown", magDown);
    demoBuild();
  }
  function magDown(ev) {
    if (nt.active) return;
    ev.preventDefault();
    MAG.drag = { r: scene.getBoundingClientRect() };
    MAG.magnet.classList.add("drag");
    magMove(ev);
    window.addEventListener("pointermove", magMove, { passive: false });
    window.addEventListener("pointerup", magUp);
    window.addEventListener("pointercancel", magUp);
  }
  function magMove(ev) {
    if (!MAG.drag) return;
    ev.preventDefault();
    var r = MAG.drag.r;
    magPlace((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height, false);
  }
  function magUp() {
    var wasDrag = !!MAG.drag;
    MAG.drag = null;
    if (MAG.magnet) MAG.magnet.classList.remove("drag");
    if (wasDrag) magProbe();
    window.removeEventListener("pointermove", magMove);
    window.removeEventListener("pointerup", magUp);
    window.removeEventListener("pointercancel", magUp);
  }
  /* one object per placement: the nearest one under the magnet when the child lets go */
  function magProbe() {
    var r = scene.getBoundingClientRect();
    var mx = MAG.x * r.width, my = MAG.y * r.height;
    var best = null, bestD = 1e9;
    MAG.objs.forEach(function (o) {
      if (!MAG.el[o.id] || o._stuck) return;
      var d = Math.sqrt(Math.pow(mx - o.x * r.width, 2) + Math.pow(my - o.y * r.height, 2));
      if (o._cool) { if (d > 58) o._cool = false; return; }
      if (d < 46 && d < bestD) { best = o; bestD = d; }
    });
    if (best) magHit(best);
  }
  function magHit(o) {
    var w = MAG.el[o.id];
    var hit = o.mag === true;
    MAG.tested[o.id] = hit ? 1 : 2;
    st.cells[o.id] = 1;
    if (o._chip) o._chip.className = "mgchip " + (hit ? "yes" : "no");
    if (hit) {
      o._stuck = true; MAG.stuck.push(o);
      w.classList.add("stick");
      magPlace(MAG.x, MAG.y, false);
      magTip(o, "✓ انجذب", "ok");
    } else {
      o._cool = true;
      w.classList.add("nope");
      setTimeout(function () { w.classList.remove("nope"); }, 600);
      magTip(o, "✗ ما انجذبش", "no");
    }
    if (st.mode === "play" && toast) {
      toast.textContent = (hit ? "✓ " : "✗ ") + (o.name || "") + (hit ? " انجذب" : " ما انجذبش");
      toast.classList.add("on"); clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
    paintLine();
  }
  function magTip(o, txt, cls) {
    if (!MAG.label) return;
    MAG.label.textContent = txt;
    MAG.label.className = "mgtip on " + cls;
    MAG.label.style.left = (o.x * 100) + "%";
    MAG.label.style.top = ((o.y + 0.085) * 100) + "%";
  }
  function magGoTo(id) {                      /* the story moves the magnet for the child */
    var o = null;
    MAG.objs.forEach(function (x) { if (x.id === id) o = x; });
    if (!o) return;
    magPlace(o.x, o.y - 0.02, true);
    setTimeout(function () { if (MAG.magnet) MAG.magnet.classList.remove("glide"); magProbe(); }, 700);
  }
  function magReset() {
    MAG.tested = {}; MAG.stuck = [];
    MAG.objs.forEach(function (o) {
      o._stuck = false; o._cool = false;
      var w = MAG.el[o.id];
      if (w) { w.classList.remove("stick", "nope"); w.style.left = (o.x * 100) + "%"; w.style.top = (o.y * 100) + "%"; }
      if (o._chip) o._chip.className = "mgchip";
    });
    if (MAG.label) MAG.label.className = "mgtip";
    magPlace(magHome().x, magHome().y, true);
    paintLine();
  }


  /* ---------- ١٠ب: two bar magnets — drag them together, tap one to flip it ---------- */
  function polFace(m) {                       /* the pole at the right end of A / left end of B */
    if (m === "a") return POL.af ? "N" : "S";
    return POL.bf ? "S" : "N";
  }
  function polPaint() {
    ["a", "b"].forEach(function (k) {
      var e = POL[k]; if (!e) return;
      var flip = k === "a" ? POL.af : POL.bf;
      motion.setBase(e, "translate(-50%,-50%) scaleX(" + (flip ? -1 : 1) + ")");
      var lb = POL["lab" + k];
      if (lb) lb.innerHTML = '<i>' + (flip ? "S" : "N") + '</i><i>' + (flip ? "N" : "S") + '</i>';
    });
    polLabelSync();
  }
  /* الليبل بيمشي مع المغناطيس بنفس إزاحة المحرك */
  function polLabelSync() {
    if (!POL.labb || !POL.b) return;
    var o = motion.offsetOf(POL.b);
    POL.labb.style.transform = "translate(-50%,-50%) translate(" + o.x.toFixed(1) + "px," + o.y.toFixed(1) + "px)";
  }
  /* المغناطيس التاني بيتزحلق لمكان جديد بحركة طبيعية، وبعدها بنثبّت النقطة في left/top */
  function polGlide(x, y, dur, easing, done) {
    if (!POL.b) return;
    var r = scene.getBoundingClientRect();
    var from = motion.offsetOf(POL.b);
    var to = { x: (x - POL.bx) * r.width, y: (y - POL.by) * r.height };
    var t0 = performance.now();
    var watch = function () {
      polLabelSync();
      if (performance.now() - t0 < dur + 200) { requestAnimationFrame(watch); return; }
      POL.bx = x; POL.by = y;
      POL.b.style.left = (x * 100) + "%"; POL.b.style.top = (y * 100) + "%";
      POL.labb.style.left = POL.b.style.left;
      POL.labb.style.top = ((y + 0.135) * 100) + "%";
      motion.reset(POL.b); polLabelSync();
      if (done) done();
    };
    motion.move(POL.b, { x: from.x, y: from.y }, to, dur, easing || "swimming");
    requestAnimationFrame(watch);
  }
  function polesInit() {
    scene.classList.add("poles");
    scene.appendChild(el("div", "desk"));
    ["a", "b"].forEach(function (k) {
      var e = el("img", "pmag " + k);
      e.src = A[sceneCfg.magnet_asset] || ""; e.alt = ""; e.draggable = false;
      e.style.left = ((k === "a" ? POL.ax : POL.bx) * 100) + "%";
      e.style.top = ((k === "a" ? POL.ay : POL.by) * 100) + "%";
      e.style.transition = "left .5s cubic-bezier(.2,.8,.2,1), top .5s cubic-bezier(.2,.8,.2,1)";
      e.addEventListener("pointerdown", function (ev) { polDown(k, ev); });
      scene.appendChild(e); POL[k] = e;
      var lb = el("div", "plab " + k);
      lb.style.left = e.style.left; lb.style.top = ((k === "a" ? POL.ay : POL.by) + 0.135) * 100 + "%";
      scene.appendChild(lb); POL["lab" + k] = lb;
    });
    POL.label = el("div", "mgtip"); scene.appendChild(POL.label);
    var strip = el("div", "mgstrip");
    [["N", "N"], ["N", "S"], ["S", "S"]].forEach(function (c) {
      var ch = el("div", "pchip", c[0] + " – " + c[1]);
      ch.dataset.k = c[0] + c[1];
      strip.appendChild(ch); POL.chips[c[0] + c[1]] = ch;
    });
    POL.strip = strip;
    polPaint();
  }
  function polDown(k, ev) {
    if (nt.active) return;
    ev.preventDefault();
    if (k === "b") {                          /* لو المحرك كان مزيحه، نثبّت الإزاحة في left/top الأول */
      var o = motion.offsetOf(POL.b), rr = scene.getBoundingClientRect();
      if (o.x || o.y) {
        POL.bx = clamp(POL.bx + o.x / rr.width, 0.18, 0.9);
        POL.by = clamp(POL.by + o.y / rr.height, 0.2, 0.78);
        POL.b.style.left = (POL.bx * 100) + "%"; POL.b.style.top = (POL.by * 100) + "%";
        POL.labb.style.left = POL.b.style.left; POL.labb.style.top = ((POL.by + 0.135) * 100) + "%";
      }
      motion.reset(POL.b); polLabelSync();
    }
    POL.drag = { k: k, r: scene.getBoundingClientRect(), x0: ev.clientX, y0: ev.clientY, moved: false };
    window.addEventListener("pointermove", polMove, { passive: false });
    window.addEventListener("pointerup", polUp);
    window.addEventListener("pointercancel", polUp);
  }
  function polMove(ev) {
    if (!POL.drag || POL.drag.k !== "b") return;
    var d = Math.abs(ev.clientX - POL.drag.x0) + Math.abs(ev.clientY - POL.drag.y0);
    if (d > 6) POL.drag.moved = true;
    ev.preventDefault();
    var r = POL.drag.r;
    POL.bx = clamp((ev.clientX - r.left) / r.width, 0.18, 0.9);
    POL.by = clamp((ev.clientY - r.top) / r.height, 0.2, 0.78);
    POL.b.style.left = (POL.bx * 100) + "%";
    POL.b.style.top = (POL.by * 100) + "%";
    POL.labb.style.left = POL.b.style.left;
    POL.labb.style.top = ((POL.by + 0.135) * 100) + "%";
  }
  function polUp() {
    var d = POL.drag; POL.drag = null;
    window.removeEventListener("pointermove", polMove);
    window.removeEventListener("pointerup", polUp);
    window.removeEventListener("pointercancel", polUp);
    if (!d) return;
    if (!d.moved) {                          /* a tap flips the magnet */
      if (d.k === "a") POL.af = !POL.af; else POL.bf = !POL.bf;
      polPaint(); return;
    }
    polProbe();
  }
  function polProbe() {
    var gap = POL.bx - POL.ax;
    if (gap > 0.40) return;                  /* not close enough yet */
    var a = polFace("a"), b = polFace("b");
    var key = (a === "N" ? "N" : "S") + (b === "N" ? "N" : "S");
    var alt = key === "NS" ? "SN" : (key === "SN" ? "NS" : key);
    var same = a === b;
    st.cells[key] = 1;
    if (POL.chips[key]) POL.chips[key].classList.add("on");
    if (POL.chips[alt]) POL.chips[alt].classList.add("on");
    POL.tested[key] = 1;
    if (same) {                              /* like poles push apart */
      polGlide(0.80, POL.ay, 520, "return");
      polTip("✗ يتنافران", "no", POL.ax + 0.2, POL.ay - 0.19);
    } else {                                 /* unlike poles pull together */
      polGlide(0.60, POL.ay, 620, "external", function () { motion.impact(POL.b, "bounce"); });
      polTip("✓ يتجاذبان", "ok", POL.ax + 0.13, POL.ay - 0.19);
    }
    if (st.mode === "play" && toast) {
      toast.textContent = same ? "✗ " + a + " و" + b + " يتنافران" : "✓ " + a + " و" + b + " يتجاذبان";
      toast.classList.add("on"); clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
    paintLine();
  }
  function polTip(txt, cls, x, y) {
    if (!POL.label) return;
    POL.label.textContent = txt;
    POL.label.className = "mgtip on " + cls;
    POL.label.style.left = (x * 100) + "%";
    POL.label.style.top = (y * 100) + "%";
  }
  function polCase(aFlip, bFlip) {           /* the story sets a case for the child to see */
    POL.af = !!aFlip; POL.bf = !!bFlip;
    polPaint();
    POL.by = POL.ay;
    polGlide(0.66, POL.ay, 900, "swimming", function () { setTimeout(polProbe, 140); });
  }
  function polReset() {
    POL.af = false; POL.bf = false; POL.tested = {};
    Object.keys(POL.chips).forEach(function (k) { POL.chips[k].classList.remove("on"); });
    motion.reset(POL.a); motion.reset(POL.b);
    POL.bx = 0.80; POL.by = POL.ay;
    POL.b.style.left = (POL.bx * 100) + "%"; POL.b.style.top = (POL.by * 100) + "%";
    POL.labb.style.left = POL.b.style.left; POL.labb.style.top = ((POL.by + 0.135) * 100) + "%";
    if (POL.label) POL.label.className = "mgtip";
    polPaint(); paintLine();
  }


  /* ---------- ١١ب: دائرة كهربية والطفل يختبر الأجسام في الفتحة ---------- */
  function circWire(cls, x, y, w, h) {
    var d = el("div", "cirw " + cls);
    d.style.left = (x * 100) + "%"; d.style.top = (y * 100) + "%";
    d.style.width = (w * 100) + "%"; d.style.height = (h * 100) + "%";
    scene.appendChild(d); CIRC.wires.push(d);
    return d;
  }
  function circInit() {
    scene.classList.add("cir");
    var g = sceneCfg.gap || { x: 0.5, y: 0.48 };
    CIRC.gap = { x: g.x, y: g.y };
    var topY = g.y - 0.34;
    circWire("top", 0.10, topY, 0.80, 0.006);
    circWire("left", 0.10, topY, 0.006, 0.34);
    circWire("right", 0.894, topY, 0.006, 0.34);
    circWire("bl", 0.10, g.y - 0.006, (g.x - 0.045 - 0.10), 0.006);
    circWire("br", (g.x + 0.045), g.y - 0.006, (0.90 - g.x - 0.045), 0.006);
    CIRC.lamp = el("img", "cirlamp");
    CIRC.lamp.src = A[sceneCfg.lamp] || ""; CIRC.lamp.alt = "";
    CIRC.lamp.style.left = "82%"; CIRC.lamp.style.top = ((topY + 0.20) * 100) + "%";
    scene.appendChild(CIRC.lamp);
    var bat = el("img", "cirbat");
    bat.src = A[sceneCfg.battery] || ""; bat.alt = "";
    bat.style.left = "18%"; bat.style.top = ((topY + 0.20) * 100) + "%";
    scene.appendChild(bat);
    CIRC.objs = sceneCfg.objects || [];
    var n = CIRC.objs.length, perRow = 5;
    CIRC.objs.forEach(function (o, i) {
      var row = i < perRow ? 0 : 1, col = row ? (i - perRow) : i;
      var cnt = row ? (n - perRow) : Math.min(perRow, n);
      var x = cnt === 1 ? 0.5 : 0.14 + (0.72 * col / Math.max(1, cnt - 1));
      var y = row ? 0.89 : 0.69;
      o._home = { x: x, y: y };
      var w = el("div", "cirobj");
      w.dataset.id = o.id;
      var im = new Image(); im.src = A[o.asset] || ""; im.alt = "";
      w.appendChild(im);
      w.style.left = (x * 100) + "%"; w.style.top = (y * 100) + "%";
      motion.setBase(w, "translate(-50%,-50%)");
      w.addEventListener("pointerdown", function (ev) { circDown(o, ev); });
      scene.appendChild(w); CIRC.el[o.id] = w;
    });
    CIRC.label = el("div", "mgtip"); scene.appendChild(CIRC.label);
    var strip = el("div", "mgstrip");
    CIRC.objs.forEach(function (o, i) {
      var c = el("div", "mgchip");
      var im2 = new Image(); im2.src = A[o.asset] || ""; im2.alt = "";
      c.appendChild(im2); c.dataset.i = String(i);
      strip.appendChild(c); o._chip = c; CIRC.chips[o.id] = c;
    });
    CIRC.strip = strip;
  }
  function circDown(o, ev) {
    if (nt.active) return;
    ev.preventDefault();
    var w = CIRC.el[o.id];
    CIRC.drag = { o: o, r: scene.getBoundingClientRect() };
    w.classList.add("drag");
    circMove(ev);
    window.addEventListener("pointermove", circMove, { passive: false });
    window.addEventListener("pointerup", circUp);
    window.addEventListener("pointercancel", circUp);
  }
  function circMove(ev) {
    if (!CIRC.drag) return;
    ev.preventDefault();
    var r = CIRC.drag.r, w = CIRC.el[CIRC.drag.o.id];
    w.style.left = (clamp((ev.clientX - r.left) / r.width, 0.04, 0.96) * 100) + "%";
    w.style.top = (clamp((ev.clientY - r.top) / r.height, 0.06, 0.94) * 100) + "%";
  }
  function circUp() {
    var d = CIRC.drag; CIRC.drag = null;
    window.removeEventListener("pointermove", circMove);
    window.removeEventListener("pointerup", circUp);
    window.removeEventListener("pointercancel", circUp);
    if (!d) return;
    var w = CIRC.el[d.o.id];
    w.classList.remove("drag");
    var r = scene.getBoundingClientRect();
    var x = parseFloat(w.style.left) / 100, y = parseFloat(w.style.top) / 100;
    var dx = (x - CIRC.gap.x) * r.width, dy = (y - CIRC.gap.y) * r.height;
    if (Math.sqrt(dx * dx + dy * dy) < 46) circTest(d.o);
    else circHome(d.o);
  }
  function circHome(o) {
    var w = CIRC.el[o.id];
    if (!w) return;
    w.classList.remove("in");
    w.classList.add("snap");
    w.style.left = (o._home.x * 100) + "%"; w.style.top = (o._home.y * 100) + "%";
    setTimeout(function () { w.classList.remove("snap"); }, 260);
  }
  function circLamp(on) {
    scene.classList.toggle("lit", !!on);
    if (CIRC.lamp) CIRC.lamp.src = A[on ? (sceneCfg.lamp_on || sceneCfg.lamp) : sceneCfg.lamp] || "";
  }
  function circTip(txt, cls) {
    if (!CIRC.label) return;
    CIRC.label.textContent = txt;
    CIRC.label.className = "mgtip on " + cls;
    CIRC.label.style.left = (CIRC.gap.x * 100) + "%";
    CIRC.label.style.top = ((CIRC.gap.y - 0.20) * 100) + "%";
  }
  function circTest(o) {
    if (CIRC.inGap && CIRC.inGap !== o.id) {
      var prev = null;
      CIRC.objs.forEach(function (x) { if (x.id === CIRC.inGap) prev = x; });
      var pw = CIRC.el[CIRC.inGap];
      if (pw) pw.classList.remove("in");
      if (prev) circHome(prev);
    }
    var good = o.cond === true;
    CIRC.tested[o.id] = good ? 1 : 2;
    if (o._chip) o._chip.className = "mgchip " + (good ? "yes" : "no");
    if (good) {
      CIRC.inGap = o.id;
      var w = CIRC.el[o.id];
      w.classList.add("snap");
      w.style.left = (CIRC.gap.x * 100) + "%"; w.style.top = (CIRC.gap.y * 100) + "%";
      setTimeout(function () { w.classList.remove("snap"); }, 260);
      w.classList.add("in");
      circLamp(true);
      circTip("✓ بيوصّل الكهرباء", "ok");
      motion.impact(w, "impact");
    } else {
      circLamp(false);
      circTip("✗ ما بيوصّلش", "no");
      var w2 = CIRC.el[o.id];
      w2.classList.add("nope");
      setTimeout(function () { w2.classList.remove("nope"); }, 620);
      circHome(o);
    }
    if (st.mode === "play" && toast) {
      toast.textContent = (good ? "✓ " : "✗ ") + (o.name || "");
      toast.classList.add("on"); clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
    paintLine();
  }
  function circCase(kind) {
    if (kind === "clear") { circReset(); return; }
    var o = null;
    CIRC.objs.forEach(function (x) { if (x.id === kind) o = x; });
    if (o) circTest(o);
  }
  function circReset() {
    CIRC.tested = {}; CIRC.inGap = null;
    CIRC.objs.forEach(function (o) {
      if (o._chip) o._chip.className = "mgchip";
      var w = CIRC.el[o.id];
      if (w) { w.classList.remove("in", "nope"); circHome(o); }
    });
    if (CIRC.label) CIRC.label.className = "mgtip";
    circLamp(false);
    paintLine();
  }

  /* ---------- ١٠ج: مسمار حديدي بيبقى مغناطيس مؤقت (مغناطيس + مسمار + مشبك) ---------- */
  function tmpPos(k) { return sceneCfg[k] || { x: 0.5, y: 0.5 }; }
  function tmpPlace(x, y) {
    TMP.magPos.x = clamp(x, 0.1, 0.9); TMP.magPos.y = clamp(y, 0.08, 0.94);
    TMP.magnet.style.left = (TMP.magPos.x * 100) + "%";
    TMP.magnet.style.top = (TMP.magPos.y * 100) + "%";
  }
  /* زحلقة طبيعية لنقطة جديدة، وبعدها الإزاحة بتتثبّت في left/top (زي polGlide) */
  function tmpGo(node, base, to, dur, mode, done) {
    if (!node) return;
    var r = scene.getBoundingClientRect();
    var from = motion.offsetOf(node);
    var delta = { x: (to.x - base.x) * r.width, y: (to.y - base.y) * r.height };
    var t0 = performance.now();
    var watch = function () {
      if (performance.now() - t0 < dur + 220) { requestAnimationFrame(watch); return; }
      base.x = to.x; base.y = to.y;
      node.style.left = (to.x * 100) + "%"; node.style.top = (to.y * 100) + "%";
      motion.reset(node);
      if (done) done();
    };
    if (mode === "attract") motion.attract(node, { x: from.x, y: from.y }, delta, dur, 1.7, { rot: [0, -8] });
    else motion.move(node, { x: from.x, y: from.y }, delta, dur, mode || "swimming");
    requestAnimationFrame(watch);
  }
  function tmpMark(k) {
    if (TMP.tested[k]) { paintLine(); return; }
    TMP.tested[k] = 1; st.cells[k] = 1;
    if (TMP.chips[k]) TMP.chips[k].classList.add("on");
    if (st.mode === "play" && toast && TMP.chips[k]) {
      toast.textContent = "✓ " + TMP.chips[k].textContent;
      toast.classList.add("on"); clearTimeout(toast._t);
      toast._t = setTimeout(function () { toast.classList.remove("on"); }, 1800);
    }
    paintLine();
  }
  function tmpTip(txt, cls, x, y) {
    if (!TMP.label) return;
    TMP.label.textContent = txt;
    TMP.label.className = "mgtip on " + cls;
    TMP.label.style.left = (clamp(x, 0.16, 0.84) * 100) + "%";
    TMP.label.style.top = (clamp(y, 0.08, 0.9) * 100) + "%";
  }
  function tmpClipTarget() {
    var n = TMP.nailPos, g = sceneCfg.clip_gap != null ? sceneCfg.clip_gap : 0.11;
    return { x: n.x, y: n.y - g };
  }
  function tmpNailOn() {
    if (TMP.mag) return;
    TMP.mag = true;
    TMP.nail.classList.add("mag");
    tmpMark("touch");
    var tp0 = tmpPos("tip_pos");
    tmpTip("✓ المسمار بقى مغناطيس مؤقتًا", "ok", tp0.x, tp0.y);
  }
  function tmpClipOn() {
    if (TMP.onNail) return;
    tmpGo(TMP.clip, TMP.clipPos, tmpClipTarget(), 700, "attract", function () {
      TMP.onNail = true;
      motion.impact(TMP.clip, "impact");
    });
  }
  function tmpMagnetize() { tmpNailOn(); tmpClipOn(); }
  function tmpDropClip() {
    if (!TMP.onNail) return;
    TMP.onNail = false;
    tmpGo(TMP.clip, TMP.clipPos, tmpPos("clip_pos"), 680, "external", function () { motion.impact(TMP.clip, "bounce"); });
  }
  function tmpDemag() {
    TMP.mag = false;
    if (TMP.nail) TMP.nail.classList.remove("mag");
    clearTimeout(TMP.fallT);
    tmpDropClip();
  }
  /* المغناطيس بعد عن المسمار: الخواص بتفضل شوية وبعدها تختفي */
  function tmpRelease(auto) {
    tmpMark("away");
    var tp1 = tmpPos("tip_pos");
    tmpTip("لسه متعلّق… الخواص مؤقتة", "warn", tp1.x, tp1.y);
    clearTimeout(TMP.fallT);
    if (auto === false) return;              /* الشرح بيوقّت السقوط بنفسه */
    TMP.fallT = setTimeout(function () {
      tmpDemag();
      var tp2 = tmpPos("tip_pos");
      tmpTip("✗ الخواص اختفت — المشبك وقع", "no", tp2.x, tp2.y);
    }, 4200);
  }
  function tmpClear() {
    clearTimeout(TMP.fallT);
    TMP.mag = false; TMP.onNail = false;
    if (TMP.nail) TMP.nail.classList.remove("mag");
    if (TMP.clip) {
      var cp = tmpPos("clip_pos");
      TMP.clipPos.x = cp.x; TMP.clipPos.y = cp.y;
      TMP.clip.style.left = (cp.x * 100) + "%"; TMP.clip.style.top = (cp.y * 100) + "%";
      motion.reset(TMP.clip);
    }
    if (TMP.magnet) {
      var mh = tmpPos("magnet_home");
      tmpPlace(mh.x, mh.y);
      motion.reset(TMP.magnet);
    }
    if (TMP.label) TMP.label.className = "mgtip";
  }
  function tempCase(kind) {
    if (!TMP.magnet) return;
    if (kind === "before" || kind === "reset") {
      tmpClear();
      if (kind !== "before") return;
      tmpMark("before");
      /* المشبك بيتقرّب من المسمار وما بيتعلّقش: لسه المسمار حديد عادي مش مغناطيس */
      var cp0 = { x: TMP.clipPos.x, y: TMP.clipPos.y };
      var near = { x: cp0.x - 0.11, y: cp0.y - 0.13 };
      tmpGo(TMP.clip, TMP.clipPos, near, 760, "swimming", function () {
        var tp3 = tmpPos("tip_pos");
        tmpTip("المسمار حديد عادي — مش بيجذب المشبك", "warn", tp3.x, tp3.y);
        setTimeout(function () { tmpGo(TMP.clip, TMP.clipPos, cp0, 720, "external"); }, 1400);
      });
      return;
    }
    if (kind === "near") {
      tmpGo(TMP.magnet, TMP.magPos, tmpPos("touch_pos"), 900, "swimming", tmpNailOn);
      return;
    }
    if (kind === "touch") {
      tmpGo(TMP.magnet, TMP.magPos, tmpPos("touch_pos"), 900, "swimming", tmpMagnetize);
      return;
    }
    if (kind === "clip") { tmpClipOn(); return; }
    if (kind === "away") {
      if (!TMP.mag) tmpNailOn();
      tmpGo(TMP.magnet, TMP.magPos, tmpPos("magnet_home"), 950, "swimming");
      tmpRelease(false);
      return;
    }
    if (kind === "fall") { tmpDemag(); return; }
  }
  function tempPlayStart() {
    tmpClear();
    TMP.tested = {}; st.cells = {};
    Object.keys(TMP.chips).forEach(function (k) { TMP.chips[k].classList.remove("on"); });
    tmpMark("before");
  }
  function tempReset() {
    tmpClear();
    TMP.tested = {}; st.cells = {};
    Object.keys(TMP.chips).forEach(function (k) { TMP.chips[k].classList.remove("on"); });
    paintLine();
  }
  function tempInit() {
    scene.classList.add("temp");
    scene.appendChild(el("div", "desk"));
    var mh = tmpPos("magnet_home"), np = tmpPos("nail_pos"), cp = tmpPos("clip_pos");
    TMP.magPos = { x: mh.x, y: mh.y };
    TMP.nailPos = { x: np.x, y: np.y };
    TMP.clipPos = { x: cp.x, y: cp.y };
    TMP.magnet = el("img", "tmpmagnet");
    TMP.magnet.src = A[sceneCfg.magnet] || ""; TMP.magnet.alt = ""; TMP.magnet.draggable = false;
    scene.appendChild(TMP.magnet);
    TMP.nail = el("div", "tmpnail");
    var ni = new Image(); ni.src = A[sceneCfg.nail_asset || "nail.png"] || ""; ni.alt = "";
    TMP.nail.appendChild(ni);
    TMP.nail.appendChild(el("span", "tmpglow"));
    TMP.nail.style.left = (np.x * 100) + "%"; TMP.nail.style.top = (np.y * 100) + "%";
    scene.appendChild(TMP.nail);
    TMP.clip = el("div", "tmpclip");
    var ci = new Image(); ci.src = A[sceneCfg.clip_asset || "clip.png"] || ""; ci.alt = "";
    TMP.clip.appendChild(ci);
    TMP.clip.style.left = (cp.x * 100) + "%"; TMP.clip.style.top = (cp.y * 100) + "%";
    scene.appendChild(TMP.clip);
    TMP.label = el("div", "mgtip"); scene.appendChild(TMP.label);
    motion.setBase(TMP.magnet, "translate(-50%,-50%)");
    motion.setBase(TMP.clip, "translate(-50%,-50%)");
    motion.setBase(TMP.nail, "translate(-50%,-50%)");
    var strip = el("div", "mgstrip");
    [["before", "قبل الملامسة"], ["touch", "عند الملامسة"], ["away", "بعد الإبعاد"]].forEach(function (c) {
      var ch = el("div", "tchip", c[1]);
      ch.dataset.k = c[0];
      strip.appendChild(ch); TMP.chips[c[0]] = ch;
    });
    TMP.strip = strip;
    TMP.magnet.addEventListener("pointerdown", tmpDown);
    tmpPlace(mh.x, mh.y);
  }
  function tmpDown(ev) {
    if (nt.active) return;
    ev.preventDefault();
    TMP.drag = { r: scene.getBoundingClientRect() };
    TMP.magnet.classList.add("drag");
    tmpMove(ev);
    window.addEventListener("pointermove", tmpMove, { passive: false });
    window.addEventListener("pointerup", tmpUp);
    window.addEventListener("pointercancel", tmpUp);
  }
  function tmpMove(ev) {
    if (!TMP.drag) return;
    ev.preventDefault();
    var r = TMP.drag.r;
    tmpPlace((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
  }
  function tmpUp() {
    var was = !!TMP.drag;
    TMP.drag = null;
    if (TMP.magnet) TMP.magnet.classList.remove("drag");
    if (was) tmpProbe();
    window.removeEventListener("pointermove", tmpMove);
    window.removeEventListener("pointerup", tmpUp);
    window.removeEventListener("pointercancel", tmpUp);
  }
  function tmpProbe() {
    var r = scene.getBoundingClientRect();
    var d = Math.sqrt(Math.pow((TMP.magPos.x - TMP.nailPos.x) * r.width, 2) + Math.pow((TMP.magPos.y - TMP.nailPos.y) * r.height, 2));
    if (d < 0.30 * r.height) {
      clearTimeout(TMP.fallT);
      tmpGo(TMP.magnet, TMP.magPos, tmpPos("touch_pos"), 260, "swimming", tmpMagnetize);
    }
    else if (TMP.mag) tmpRelease();
  }

  /* ---------- ١١أ: دائرة اللمبة — بطارية + مفتاح على قاعدة + لمبة في دواية ---------- */
  function lampPos(k, dx, dy) {
    var p = sceneCfg[k] || { x: dx, y: dy };
    return p;
  }
  function lampWire(cls, x, y, w, h, key) {
    var d = el("div", "lpw " + cls);
    d.style.left = (x * 100) + "%"; d.style.top = (y * 100) + "%";
    d.style.width = (w * 100) + "%"; d.style.height = (h * 100) + "%";
    scene.appendChild(d); LAMP.wires.push(d);
    if (key) LAMP[key] = d;
    return d;
  }
  function lampInit() {
    scene.classList.add("lamp");
    scene.appendChild(el("div", "desk"));
    var bp = lampPos("battery_pos", 0.13, 0.70);
    var sp = lampPos("switch_pos", 0.48, 0.79);
    var kp = lampPos("socket_pos", 0.85, 0.75);
    var lp = lampPos("bulb_pos", 0.85, 0.552);
    LAMP.bat = el("img", "lpbat"); LAMP.bat.src = A[sceneCfg.battery] || ""; LAMP.bat.alt = "";
    LAMP.bat.style.left = (bp.x * 100) + "%"; LAMP.bat.style.top = (bp.y * 100) + "%";
    scene.appendChild(LAMP.bat);
    LAMP.sw = el("img", "lpsw"); LAMP.sw.src = A[sceneCfg.switch_open] || ""; LAMP.sw.alt = "";
    LAMP.sw.style.left = (sp.x * 100) + "%"; LAMP.sw.style.top = (sp.y * 100) + "%";
    scene.appendChild(LAMP.sw);
    LAMP.sock = el("img", "lpsock"); LAMP.sock.src = A[sceneCfg.socket] || ""; LAMP.sock.alt = "";
    LAMP.sock.style.left = (kp.x * 100) + "%"; LAMP.sock.style.top = (kp.y * 100) + "%";
    scene.appendChild(LAMP.sock);
    LAMP.bulb = el("img", "lpbulb"); LAMP.bulb.src = A[sceneCfg.lamp] || ""; LAMP.bulb.alt = "";
    LAMP.bulb.style.left = (lp.x * 100) + "%"; LAMP.bulb.style.top = (lp.y * 100) + "%";
    scene.appendChild(LAMP.bulb);
    /* مسار واحد متسلسل: بطارية ← مفتاح ← دواية ← راجع للبطارية */
    var TY = 0.234, TH = 0.014;
    lampWire("bot", 0.19, 0.788, 0.16, 0.014);
    lampWire("bot", 0.60, 0.788, 0.19, 0.014);
    lampWire("ret", 0.899, TY, 0.012, 0.556);
    lampWire("ret", 0.14, TY, 0.012, 0.316);
    LAMP.topA = lampWire("ret", 0.134, TY, 0.416, TH);
    LAMP.topB = lampWire("ret", 0.546, TY, 0.365, TH);
    LAMP.label = el("div", "mgtip"); scene.appendChild(LAMP.label);
    motion.setBase(LAMP.bat, "translate(-50%,-50%)");
    motion.setBase(LAMP.sw, "translate(-50%,-50%)");
    motion.setBase(LAMP.sock, "translate(-50%,-50%)");
    motion.setBase(LAMP.bulb, "translate(-50%,-50%)");
    /* مساحة لمس واسعة للمفتاح والسلك — التاتش على الموبايل محتاج مساحة أكبر من الرسمة */
    LAMP.swHit = el("div", "lpswhit");
    LAMP.swHit.style.left = (sp.x * 100) + "%"; LAMP.swHit.style.top = (sp.y * 100) + "%";
    LAMP.swHit.style.width = "36%"; LAMP.swHit.style.height = "22%";
    scene.appendChild(LAMP.swHit);
    LAMP.swHit.addEventListener("pointerdown", function (ev) { ev.preventDefault(); ev.stopPropagation(); lampTapSwitch(); });
    LAMP.wireHit = el("div", "lpwhit");
    LAMP.wireHit.style.left = "46%"; LAMP.wireHit.style.top = "17%";
    LAMP.wireHit.style.width = "22%"; LAMP.wireHit.style.height = "12%";
    scene.appendChild(LAMP.wireHit);
    LAMP.wireHit.addEventListener("pointerdown", function (ev) { ev.preventDefault(); ev.stopPropagation(); lampTapWire(); });
  }
  function lampWires(on) {
    LAMP.wires.forEach(function (w) { w.classList.toggle("hot", !!on); });
  }
  function lampLamp(on) {
    LAMP.on = !!on;
    setTimeout(function () { try { paintLine(); } catch (e) {} }, 0);
    scene.classList.toggle("lit", !!on);
    if (LAMP.bulb) LAMP.bulb.src = A[on ? (sceneCfg.lamp_on || sceneCfg.lamp) : sceneCfg.lamp] || "";
  }
  function lampSwitch(closed) {
    LAMP.closed = !!closed;
    if (!LAMP.sw) return;
    LAMP.sw.src = A[closed ? sceneCfg.switch_closed : sceneCfg.switch_open] || "";
    motion.impact(LAMP.sw, "bounce");
  }
  function lampTip(txt, cls) {
    if (!LAMP.label) return;
    var tp = lampPos("tip_pos", 0.5, 0.30);
    LAMP.label.textContent = txt || "";
    LAMP.label.className = txt ? ("mgtip on " + cls) : "mgtip";
    LAMP.label.style.left = (tp.x * 100) + "%";
    LAMP.label.style.top = (tp.y * 100) + "%";
  }
  function lampTapSwitch() {
    if (nt.active) return;
    lampSwitch(!LAMP.closed);
    lampSync();
  }
  function lampTapWire() {
    if (nt.active) return;
    LAMP.broken = !LAMP.broken;
    if (LAMP.broken) {
      if (LAMP.topB) { LAMP.topB.style.opacity = "0"; LAMP.topB.style.display = "none"; }
      if (LAMP.topA) LAMP.topA.style.width = "36%";
    } else {
      if (LAMP.topB) { LAMP.topB.style.opacity = "1"; LAMP.topB.style.display = ""; }
      if (LAMP.topA) LAMP.topA.style.width = "41.6%";
    }
    lampSync();
  }
  function lampSync() {
    var on = !!LAMP.closed && !LAMP.broken;
    lampWires(on); lampLamp(on);
    if (on) lampTip("✓ المسار كامل — اللمبة نوّرت", "ok");
    else if (LAMP.broken) lampTip("✗ السلك مقطوع — المسار غير مكتمل", "no");
    else lampTip("✗ المفتاح مفتوح — المسار غير مكتمل", "no");
    try { paintLine(); } catch (e) {}
  }
  function lampCase(kind) {
    if (kind === "clear") { lampReset(); return; }
    if (kind === "on" || kind === "closed") {
      LAMP.broken = false;
      if (LAMP.topB) { LAMP.topB.style.opacity = "1"; LAMP.topB.style.display = ""; }
      if (LAMP.topA) LAMP.topA.style.width = "41.6%";
      lampSwitch(true);
      lampWires(true);
      lampLamp(true);
      lampTip("✓ المسار كامل — اللمبة نوّرت", "ok");
      return;
    }
    if (kind === "off" || kind === "open") {
      lampSwitch(false);
      lampWires(false);
      lampLamp(false);
      lampTip(LAMP.broken ? "✗ السلك مقطوع — المسار غير مكتمل" : "✗ المفتاح مفتوح — المسار غير مكتمل", "no");
      return;
    }
    if (kind === "break") {
      LAMP.broken = true;
      setTimeout(function () { try { paintLine(); } catch (e) {} }, 0);
      lampSwitch(false);
      if (LAMP.topB) { LAMP.topB.style.opacity = "0"; LAMP.topB.style.display = "none"; }
      if (LAMP.topA) LAMP.topA.style.width = "36%";
      lampWires(false);
      lampLamp(false);
      lampTip("✗ السلك اتقطع — المسار غير مكتمل", "no");
      return;
    }
    if (kind === "fix") {
      LAMP.broken = false;
      if (LAMP.topB) { LAMP.topB.style.opacity = "1"; LAMP.topB.style.display = ""; }
      if (LAMP.topA) LAMP.topA.style.width = "41.6%";
      lampWires(false); lampLamp(false);
      lampTip("", "");
      return;
    }
    if (kind === "bat") { motion.impact(LAMP.bat, "bounce"); lampTip("البطارية = مصدر الكهرباء", "warn"); return; }
    if (kind === "sw") { lampSwitch(true); setTimeout(function () { lampSwitch(false); }, 900); lampTip("المفتاح بيتحكم: قفل = شغل، فتح = وقف", "warn"); return; }
    if (kind === "wire") { lampWires(true); setTimeout(function () { lampWires(LAMP.on); }, 1100); lampTip("الأسلاك = طريق التيار", "warn"); return; }
    if (kind === "device") { lampSwitch(true); lampWires(true); lampLamp(true); lampTip("الجهاز = المصباح", "warn"); setTimeout(function () { lampLamp(false); lampWires(false); lampSwitch(false); }, 1600); return; }
  }
  function lampReset() {
    LAMP.broken = false;
    if (LAMP.topB) { LAMP.topB.style.opacity = "1"; LAMP.topB.style.display = ""; }
    if (LAMP.topA) LAMP.topA.style.width = "41.6%";
    LAMP.closed = false;
    if (LAMP.sw) LAMP.sw.src = A[sceneCfg.switch_open] || "";
    lampWires(false);
    lampLamp(false);
    lampTip("", "");
  }


  /* ---------- ١٢ب: التوصيل على التوالي — بطاريتين + مفتاح + جلفانومتر + مروحة ---------- */
  var SER;
  function serObj() {
    if (SER) return SER;
    SER = { bat1: null, bat2: null, sw: null, swHit: null, batHit: null, mot: null, fan: null, gal: null,
            needle: null, wires: [], tip: null, table: null, count: 1, closed: false, layout: "row", paths: "one" };
    return SER;
  }
  function serPos(k, dx, dy) {
    var p = sceneCfg[k] || { x: 0.5, y: 0.5 };
    return { x: p.x + (dx || 0), y: p.y + (dy || 0) };
  }
  function serWire(cls, x, y, w, h) {
    var d = el("div", "lpw " + cls);
    d.style.left = (x * 100) + "%"; d.style.top = (y * 100) + "%";
    d.style.width = (w * 100) + "%"; d.style.height = (h * 100) + "%";
    scene.appendChild(d); SER.wires.push(d);
    return d;
  }
  function seriesInit() {
    serObj();
    scene.classList.add("series");
    scene.appendChild(el("div", "desk"));
    var b1 = serPos("battery1_pos"), b2 = serPos("battery2_pos"), sp = serPos("switch_pos"), mp = serPos("motor_pos"), gp = serPos("gal_pos");
    /* المسار: بطارية ١ ← بطارية ٢ ← مفتاح ← محرك ← رجوع للبطارية */
    serWire("bot", 0.10, 0.788, 0.24, 0.014);
    serWire("bot", 0.42, 0.788, 0.12, 0.014);
    serWire("bot", 0.66, 0.788, 0.10, 0.014);
    serWire("ret", 0.899, 0.30, 0.012, 0.50);
    serWire("ret", 0.10, 0.30, 0.012, 0.44);
    serWire("ret", 0.096, 0.30, 0.42, 0.014);
    serWire("ret", 0.512, 0.30, 0.39, 0.014);
    SER.bat1 = el("img", "lpsw"); SER.bat1.src = A[sceneCfg.battery] || ""; SER.bat1.alt = "";
    SER.bat1.style.left = (b1.x * 100) + "%"; SER.bat1.style.top = (b1.y * 100) + "%";
    SER.bat1.style.width = "78px"; scene.appendChild(SER.bat1);
    SER.bat2 = el("img", "lmbat2"); SER.bat2.src = A[sceneCfg.battery] || ""; SER.bat2.alt = "";
    SER.bat2.style.left = (b2.x * 100) + "%"; SER.bat2.style.top = (b2.y * 100) + "%";
    scene.appendChild(SER.bat2);
    SER.sw = el("img", "lpsw"); SER.sw.src = A[sceneCfg.switch_open] || ""; SER.sw.alt = "";
    SER.sw.style.left = (sp.x * 100) + "%"; SER.sw.style.top = (sp.y * 100) + "%";
    scene.appendChild(SER.sw);
    SER.mot = el("div", "lmmot2");
    SER.mot.style.left = (mp.x * 100) + "%"; SER.mot.style.top = (mp.y * 100) + "%";
    SER.fan = el("div", "lmfan");
    for (var i = 0; i < 4; i++) { var bl = el("i", "lmblade b" + i); SER.fan.appendChild(bl); }
    SER.fan.appendChild(el("i", "lmhub"));
    SER.mot.appendChild(SER.fan);
    scene.appendChild(SER.mot);
    SER.gal = el("div", "lmgal");
    SER.gal.style.left = (gp.x * 100) + "%"; SER.gal.style.top = (gp.y * 100) + "%";
    var dial = el("div", "lmdial"); SER.needle = el("i", "lmneedle"); dial.appendChild(SER.needle);
    SER.gal.appendChild(dial); SER.gal.appendChild(el("span", "lmg", "G"));
    scene.appendChild(SER.gal);
    SER.tip = el("div", "mgtip"); scene.appendChild(SER.tip);
    motion.setBase(SER.bat1, "translate(-50%,-50%)");
    motion.setBase(SER.sw, "translate(-50%,-50%)");
    motion.setBase(SER.gal, "translate(-50%,-50%)");
    motion.setBase(SER.mot, "translate(-50%,-50%)");
    /* لمس: المفتاح + البطارية التانية */
    SER.swHit = el("div", "lpswhit");
    SER.swHit.style.left = (sp.x * 100) + "%"; SER.swHit.style.top = (sp.y * 100) + "%";
    SER.swHit.style.width = "96px"; SER.swHit.style.height = "70px";
    scene.appendChild(SER.swHit);
    SER.swHit.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    SER.swHit.addEventListener("click", function (e) { e.stopPropagation(); if (nt.active) return; seriesSwitch(!SER.closed); });
    SER.batHit = el("div", "lmbathit");
    SER.batHit.style.left = (b2.x * 100) + "%"; SER.batHit.style.top = ((b2.y - 0.02) * 100) + "%";
    SER.batHit.style.width = "84px"; SER.batHit.style.height = "96px";
    scene.appendChild(SER.batHit);
    SER.batHit.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    SER.batHit.addEventListener("click", function (e) { e.stopPropagation(); if (nt.active) return; seriesCount(SER.count === 1 ? 2 : 1); });
    seriesSync();
  }
  function seriesSwitch(on) {
    SER.closed = !!on;
    SER.sw.src = A[on ? sceneCfg.switch_closed : sceneCfg.switch_open] || "";
    motion.impact(SER.sw, "bounce");
    seriesSync();
  }
  function seriesCount(n) {
    SER.count = n;
    SER.bat2.classList.toggle("on", n > 1);
    seriesLayout(SER.layout);
    seriesSync();
  }
  function seriesLayout(kind) {
    SER.layout = kind === "side" ? "side" : "row";
    var b1 = serPos("battery1_pos"), b2 = serPos("battery2_pos");
    var x = SER.layout === "row" ? b2.x : b1.x + 0.14;
    var y = SER.layout === "row" ? b2.y : b1.y - 0.30;
    SER.bat2.style.left = (x * 100) + "%";
    SER.bat2.style.top = (y * 100) + "%";
    if (SER.batHit) {
      SER.batHit.style.left = (b2.x * 100) + "%";
      SER.batHit.style.top = ((b2.y - 0.02) * 100) + "%";
    }
  }
  function seriesPaths(kind) {
    SER.paths = kind === "many" ? "many" : "one";
    for (var i = 0; i < SER.wires.length; i++) SER.wires[i].classList.toggle("flow", SER.paths === "one" && SER.closed);
    seriesSync();
    if (SER.paths === "many") seriesTip("في التوازي التيار بيتفرّع لمسارات", "warn");
  }
  function seriesTip(txt, cls) {
    var tp = serPos("tip_pos");
    SER.tip.textContent = txt || "";
    SER.tip.className = txt ? ("mgtip on " + (cls || "")) : "mgtip";
    SER.tip.style.left = (tp.x * 100) + "%";
    SER.tip.style.top = (tp.y * 100) + "%";
  }
  function seriesSync() {
    var on = !!SER.closed, n = SER.count;
    var speed = on ? (n > 1 ? 2 : 1) : 0;
    SER.fan.className = "lmfan" + (speed ? (speed > 1 ? " spin fast" : " spin") : "");
    SER.needle.className = "lmneedle" + (on ? (n > 1 ? " right big" : " right") : "");
    for (var i = 0; i < SER.wires.length; i++) {
      SER.wires[i].classList.toggle("hot", on);
      SER.wires[i].classList.toggle("flow", on && SER.paths === "one");
    }
    if (!on) seriesTip("المفتاح مفتوح — مفيش تيار", "no");
    else if (n > 1) seriesTip("بطاريتين على التوالي — المروحة أسرع والمؤشر أبعد", "ok");
    else seriesTip("بطارية واحدة — المروحة بطيئة", "warn");
    try { paintLine(); } catch (e) {}
  }
  function seriesReset() {
    SER.count = 1; SER.closed = false; SER.layout = "row"; SER.paths = "one";
    if (SER.sw) SER.sw.src = A[sceneCfg.switch_open] || "";
    seriesLayout("row");
    if (SER.bat2) SER.bat2.classList.remove("on");
    seriesSync();
    seriesTip("", "");
  }

  /* ---------- ١٢أ: التيار الكهربي والمحركات ---------- */
  function motorWire(cls, x, y, w, h) {
    var d = el("div", "lpw " + cls);
    d.style.left = (x * 100) + "%"; d.style.top = (y * 100) + "%";
    d.style.width = (w * 100) + "%"; d.style.height = (h * 100) + "%";
    scene.appendChild(d); MOT.wires.push(d);
    return d;
  }
  function motorInit() {
    scene.classList.add("motor");
    scene.appendChild(el("div", "desk"));
    var bp = lampPos("battery_pos", 0.13, 0.74);
    var sp = lampPos("switch_pos", 0.42, 0.80);
    var mp = lampPos("motor_pos", 0.70, 0.74);
    var gp = lampPos("gal_pos", 0.34, 0.42);
    var kp = lampPos("socket_pos", 0.90, 0.74);
    var lp = lampPos("bulb_pos", 0.90, 0.595);
    MOT.bat = el("img", "lmbat"); MOT.bat.src = A[sceneCfg.battery] || ""; MOT.bat.alt = "";
    MOT.bat.style.left = (bp.x * 100) + "%"; MOT.bat.style.top = (bp.y * 100) + "%";
    scene.appendChild(MOT.bat);
    MOT.pol = el("div", "lmpol");
    MOT.pol.innerHTML = '<span class="plus">+</span><span class="minus">&minus;</span>';
    MOT.pol.style.left = (bp.x * 100) + "%"; MOT.pol.style.top = ((bp.y - 0.150) * 100) + "%";
    scene.appendChild(MOT.pol);
    try { motion.setBase(MOT.pol, "translate(-50%,-50%)"); } catch (e) {}
    MOT.sw = el("img", "lpsw"); MOT.sw.src = A[sceneCfg.switch_open] || ""; MOT.sw.alt = "";
    MOT.sw.style.left = (sp.x * 100) + "%"; MOT.sw.style.top = (sp.y * 100) + "%";
    scene.appendChild(MOT.sw);
    MOT.mot = el("div", "lmmot");
    MOT.mot.style.left = (mp.x * 100) + "%"; MOT.mot.style.top = (mp.y * 100) + "%";
    MOT.fan = el("div", "lmfan");
    for (var b = 0; b < 4; b++) { var bl = el("div", "lmblade b" + b); MOT.fan.appendChild(bl); }
    MOT.fan.appendChild(el("div", "lmhub"));
    MOT.mot.appendChild(MOT.fan);
    MOT.mot.appendChild(el("div", "lmbody"));
    scene.appendChild(MOT.mot);
    MOT.gal = el("div", "lmgal");
    MOT.gal.style.left = (gp.x * 100) + "%"; MOT.gal.style.top = (gp.y * 100) + "%";
    MOT.dial = el("div", "lmdial");
    MOT.needle = el("div", "lmneedle");
    MOT.dial.appendChild(MOT.needle);
    MOT.gal.appendChild(MOT.dial);
    MOT.gal.appendChild(el("div", "lmg")).textContent = "G";
    scene.appendChild(MOT.gal);
    MOT.sock = el("img", "lpsock"); MOT.sock.src = A[sceneCfg.socket] || ""; MOT.sock.alt = "";
    MOT.sock.style.left = (kp.x * 100) + "%"; MOT.sock.style.top = (kp.y * 100) + "%";
    scene.appendChild(MOT.sock);
    MOT.bulb = el("img", "lpbulb"); MOT.bulb.src = A[sceneCfg.lamp] || ""; MOT.bulb.alt = "";
    MOT.bulb.style.left = (lp.x * 100) + "%"; MOT.bulb.style.top = (lp.y * 100) + "%";
    scene.appendChild(MOT.bulb);
    /* مسار واحد: بطارية ← مفتاح ← محرك ← مصباح ← راجع للبطارية */
    motorWire("bot", 0.19, 0.788, 0.15, 0.014);
    motorWire("bot", 0.50, 0.788, 0.10, 0.014);
    motorWire("bot", 0.79, 0.788, 0.09, 0.014);
    motorWire("ret", 0.899, 0.285, 0.012, 0.505);
    motorWire("ret", 0.14, 0.285, 0.012, 0.265);
    motorWire("ret", 0.134, 0.285, 0.416, 0.014);
    motorWire("ret", 0.546, 0.285, 0.365, 0.014);
    /* طرفي الجلفانومتر */
    motorWire("ret", 0.300, 0.500, 0.008, 0.288);
    motorWire("ret", 0.380, 0.500, 0.008, 0.288);
    MOT.label = el("div", "mgtip"); scene.appendChild(MOT.label);
    /* أسهم التيار */
    MOT.arrows = [];
    [[0.26, 0.788, 0], [0.55, 0.788, 0], [0.905, 0.50, 90], [0.30, 0.285, 180]].forEach(function (a) {
      var r = el("div", "lmarrow");
      r.style.left = (a[0] * 100) + "%"; r.style.top = (a[1] * 100) + "%";
      r.style.transform = "translate(-50%,-50%) rotate(" + a[2] + "deg)";
      scene.appendChild(r); MOT.arrows.push(r);
    });
    /* جدول المقارنة */
    MOT.table = el("div", "lmtable");
    MOT.table.innerHTML = '<div class="r"><b>الجلفانومتر</b><span class="y">✓ بيتأثر</span></div>'
      + '<div class="r"><b>المحرك</b><span class="y">✓ بيتأثر</span></div>'
      + '<div class="r"><b>المصباح</b><span class="n">✗ ما بيتأثرش</span></div>';
    scene.appendChild(MOT.table);
    motion.setBase(MOT.bat, "translate(-50%,-50%)");
    motion.setBase(MOT.sw, "translate(-50%,-50%)");
    motion.setBase(MOT.sock, "translate(-50%,-50%)");
    motion.setBase(MOT.bulb, "translate(-50%,-50%)");
    motion.setBase(MOT.mot, "translate(-50%,-50%)");
    motion.setBase(MOT.gal, "translate(-50%,-50%)");
    /* لمس: المفتاح + البطارية */
    MOT.swHit = el("div", "lpswhit");
    MOT.swHit.style.left = (sp.x * 100) + "%"; MOT.swHit.style.top = (sp.y * 100) + "%";
    MOT.swHit.style.width = "34%"; MOT.swHit.style.height = "22%";
    scene.appendChild(MOT.swHit);
    MOT.swHit.addEventListener("pointerdown", function (ev) { ev.preventDefault(); ev.stopPropagation(); motorTapSwitch(); });
    MOT.batHit = el("div", "lmbathit");
    MOT.batHit.style.left = (bp.x * 100) + "%"; MOT.batHit.style.top = (bp.y * 100) + "%";
    MOT.batHit.style.width = "26%"; MOT.batHit.style.height = "26%";
    scene.appendChild(MOT.batHit);
    MOT.batHit.addEventListener("pointerdown", function (ev) { ev.preventDefault(); ev.stopPropagation(); motorTapBattery(); });
  }
  function motorWires(on) { MOT.wires.forEach(function (w) { w.classList.toggle("hot", !!on); }); }
  function motorFan(dir) {
    MOT.fan.className = "lmfan" + (dir > 0 ? " spin" : (dir < 0 ? " spinrev" : ""));
  }
  function motorNeedle(side) {
    MOT.needle.className = "lmneedle" + (side > 0 ? " right" : (side < 0 ? " left" : ""));
  }
  function motorBulb(on) {
    MOT.bulb.src = A[on ? (sceneCfg.lamp_on || sceneCfg.lamp) : sceneCfg.lamp] || "";
    scene.classList.toggle("lit", !!on);
  }
  function motorSwitchImg(closed) {
    MOT.sw.src = A[closed ? sceneCfg.switch_closed : sceneCfg.switch_open] || "";
    motion.impact(MOT.sw, "bounce");
  }
  function motorPol(reversed) {
    MOT.pol.classList.toggle("rev", !!reversed);
    motion.impact(MOT.pol, "bounce");
  }
  function motorTip(txt, cls) {
    var tp = lampPos("tip_pos", 0.5, 0.22);
    MOT.label.textContent = txt || "";
    MOT.label.className = txt ? ("mgtip on " + (cls || "")) : "mgtip";
    MOT.label.style.display = (txt && MOT.table && MOT.table.classList.contains("on")) ? "none" : "";
    MOT.label.style.left = (tp.x * 100) + "%";
    MOT.label.style.top = (tp.y * 100) + "%";
  }
  function motorSync() {
    var on = !!MOT.closed;
    motorWires(on);
    motorFan(on ? (MOT.rev ? -1 : 1) : 0);
    motorNeedle(on ? (MOT.rev ? -1 : 1) : 0);
    motorBulb(on);
    if (!on) motorTip("✗ المفتاح مفتوح — مفيش تيار", "no");
    else if (MOT.rev) motorTip("⟲ عكسنا التوصيل — الاتجاه اتقلب", "warn");
    else motorTip("✓ التيار بيمشي — المروحة بتدور", "ok");
    try { paintLine(); } catch (e) {}
  }
  function motorTapSwitch() {
    if (nt.active) return;
    MOT.closed = !MOT.closed;
    motorSwitchImg(MOT.closed);
    motorSync();
  }
  function motorTapBattery() {
    if (nt.active) return;
    MOT.rev = !MOT.rev;
    motorPol(MOT.rev);
    if (MOT.closed) motorSync();
    else motorTip(MOT.rev ? "البطارية معكوسة: − و +" : "البطارية: + و −", "warn");
  }
  function motorReset() {
    MOT.closed = false; MOT.rev = false;
    MOT.wires.forEach(function (w) { w.classList.remove("hot"); });
    if (MOT.sw) MOT.sw.src = A[sceneCfg.switch_open] || "";
    motorFan(0); motorNeedle(0); motorBulb(false);
    if (MOT.pol) MOT.pol.classList.remove("rev");
    MOT.arrows.forEach(function (a) { a.classList.remove("on"); });
    MOT.table.classList.remove("on");
    motorTip("", "");
    try { paintLine(); } catch (e) {}
  }
  function motorCase(kind) {
    if (kind === "clear") { motorReset(); return; }
    if (kind === "on" || kind === "closed") {
      MOT.closed = true; MOT.rev = false;
      motorSwitchImg(true); motorPol(false); motorSync(); return;
    }
    if (kind === "rev") {
      MOT.closed = true; MOT.rev = true;
      motorSwitchImg(true); motorPol(true); motorSync(); return;
    }
    if (kind === "off" || kind === "open") {
      MOT.closed = false; motorSwitchImg(false); motorSync(); return;
    }
    if (kind === "sw") { motion.impact(MOT.sw, "bounce"); motorTip("المفتاح بيفتح ويقفل المسار", "warn"); return; }
    if (kind === "bat") { motion.impact(MOT.bat, "bounce"); motorTip("البطارية: + و −", "warn"); return; }
    if (kind === "gal") { motion.impact(MOT.gal, "bounce"); motorTip("الجلفانومتر: اتجاه وشدة التيار", "warn"); return; }
    if (kind === "fan") { motion.impact(MOT.mot, "bounce"); motorTip("المحرك بيلف المروحة", "warn"); return; }
    if (kind === "lamp") { motorBulb(true); motion.impact(MOT.bulb, "bounce"); motorTip("المصباح بينوّر في الحالتين", "ok"); return; }
    if (kind === "arrows") { MOT.arrows.forEach(function (a) { a.classList.add("on"); }); motorTip("التيار من الموجب (+) للسالب (−)", "warn"); return; }
    if (kind === "table") { MOT.table.classList.add("on"); if (MOT.label) MOT.label.style.display = "none"; try { word.classList.remove("show"); } catch (e) {} return; }
  }

  /* ---------- ١٠ب: مشهد تجربة المعادن (حديد بيتأثر، نحاس ما بيتأثرش) ---------- */
  function polMetalsBuild() {
    if (PMET.stage) return;
    var g = el("div", "dmstage pmet off");
    scene.appendChild(g); PMET.stage = g;
    var sp = PMET.sp;
    sp.mag = demoEl("pmmag", "bar-magnet.png", 0.50, 0.82, 104); g.appendChild(sp.mag);
    sp.nailFe = demoEl("dmnail fe", "nail.png", 0.22, 0.40, 62); g.appendChild(sp.nailFe);
    sp.nailCu = demoEl("dmnail cu", "nail.png", 0.78, 0.40, 62); g.appendChild(sp.nailCu);
    sp.clips = [];
    [[0.42, 0.30], [0.58, 0.26], [0.35, 0.50], [0.65, 0.48], [0.50, 0.18]].forEach(function (p) {
      var c = demoEl("pmclip", "clip.png", p[0], p[1], 34);
      g.appendChild(c); PMET.clips.push(c);
    });
    sp.ok = el("div", "dmres ok", "✓ الحديد بينجذب"); g.appendChild(sp.ok);
    sp.no = el("div", "dmres no", "✗ النحاس ما بينجذش"); g.appendChild(sp.no);
  }
  function pmOff(e, tx, ty) {
    var r = scene.getBoundingClientRect();
    return { x: (tx - (+e.dataset.bx)) * r.width, y: (ty - (+e.dataset.by)) * r.height };
  }
  function polMetals(kind, dur) {
    polMetalsBuild();
    var sp = PMET.sp;
    if (kind === "clear") { PMET.stage.classList.add("off"); scene.classList.remove("pmet-on"); return; }
    PMET.stage.classList.remove("off");
    scene.classList.add("pmet-on");
    var chipsOff = function () { sp.ok.classList.remove("show"); sp.no.classList.remove("show"); };
    var home = function () {
      PMET.clips.forEach(function (c) { motion.reset(c); });
      motion.reset(sp.nailFe); motion.reset(sp.nailCu); motion.reset(sp.mag);
    };
    if (kind === "reset") { home(); chipsOff(); return; }
    if (kind === "setup") {
      home(); chipsOff();
      sp.nailFe.classList.add("off"); sp.nailCu.classList.add("off");
      return;
    }
    if (kind === "nails") {
      sp.nailFe.classList.remove("off"); sp.nailCu.classList.remove("off");
      chipsOff();
      return;
    }
    if (kind === "clips") {
      PMET.clips.forEach(function (c, i) {
        var tx = (i % 2) ? 0.575 : 0.425, ty = 0.74 - (i > 1 ? 0.02 : 0);
        motion.attract(c, { x: 0, y: 0 }, pmOff(c, tx, ty), dur || (880 + i * 110), 1.8, { rot: [0, (i % 2) ? 16 : -16] });
      });
      return;
    }
    if (kind === "iron") {
      motion.move(sp.nailFe, { x: 0, y: 0 }, pmOff(sp.nailFe, 0.36, 0.60), dur || 900, "swimming", { rot: [0, -24] });
      return;
    }
    if (kind === "copper") { sp.no.classList.add("show"); return; }
    if (kind === "ok") { sp.ok.classList.add("show"); return; }
    if (kind === "shake") {
      sp.nailCu.classList.add("nope");
      setTimeout(function () { sp.nailCu.classList.remove("nope"); }, 620);
      return;
    }
  }

  /* ---------- ١٠أ: the story shows each example moving before the child plays ---------- */
  function demoEl(cls, asset, x, y, w) {
    var e = el("div", "dm " + cls);
    if (asset) { var im = new Image(); im.src = A[asset] || ""; im.alt = ""; e.appendChild(im); }
    e.style.left = (x * 100) + "%"; e.style.top = (y * 100) + "%";
    if (w) e.style.width = w + "px";
    e.dataset.bx = x; e.dataset.by = y;
    /* المحرك بيملك transform، فمفيش transition عليه، والـbase بيتحفظ عشان التوسيط يفضل */
    e.style.transition = "opacity .45s ease";
    motion.setBase(e, cls.indexOf("dmhook") >= 0 ? "translate(-50%,-50%) scaleX(-1)" : "translate(-50%,-50%)");
    return e;
  }
  /* إزاحة بالبكسل من مكان العنصر الأصلي لنقطة على المسرح (بنسب) */
  function dmOff(e, tx, ty) {
    var r = DEMO.box.getBoundingClientRect();
    return { x: (tx - (+e.dataset.bx)) * r.width, y: (ty - (+e.dataset.by)) * r.height };
  }
  function demoBuild() {
    if (DEMO.box) return;
    var box = el("div", "dmstage"); scene.appendChild(box); DEMO.box = box;
    /* the fishing game */
    var g1 = el("div", "dmset"); box.appendChild(g1);
    DEMO.sp.hook = demoEl("dmhook", "hook.png", 0.62, 0.30, 112); g1.appendChild(DEMO.sp.hook);
    DEMO.sp.fishB = demoEl("dmfish b", "fish-plain.png", 0.78, 0.61, 92); g1.appendChild(DEMO.sp.fishB);
    DEMO.sp.fishA = demoEl("dmfish a", "fish.png", 0.25, 0.60, 92); g1.appendChild(DEMO.sp.fishA);
    var mk = el("div", "dmres ok"); mk.textContent = "✓ اتقبضت"; g1.appendChild(mk); DEMO.sp.markA = mk;
    var mn = el("div", "dmres no"); mn.textContent = "✗ ما اتقبضتش"; g1.appendChild(mn); DEMO.sp.markB = mn;
    DEMO.sp.g1 = g1;
    /* a nail hanging from a thread */
    var g2 = el("div", "dmset"); box.appendChild(g2);
    var th = el("div", "dmthread"); g2.appendChild(th); DEMO.sp.thread = th;
    DEMO.sp.nailT = demoEl("dmnail", "nail.png", 0.28, 0.46, 62); g2.appendChild(DEMO.sp.nailT);
    DEMO.sp.magT = demoEl("dmmag", "magnet.png", 0.88, 0.72, 70); g2.appendChild(DEMO.sp.magT);
    DEMO.sp.g2 = g2;
    /* iron nail and copper nail */
    var g3 = el("div", "dmset"); box.appendChild(g3);
    DEMO.sp.nailFe = demoEl("dmnail", "nail.png", 0.26, 0.26, 62); g3.appendChild(DEMO.sp.nailFe);
    DEMO.sp.nailCu = demoEl("dmnail cu", "nail.png", 0.74, 0.26, 62); g3.appendChild(DEMO.sp.nailCu);
    DEMO.sp.magN = demoEl("dmmag", "magnet.png", 0.50, 0.92, 70); g3.appendChild(DEMO.sp.magN);
    DEMO.sp.g3 = g3;
    /* two identical boxes */
    var g4 = el("div", "dmset"); box.appendChild(g4);
    DEMO.sp.boxA = demoEl("dmbox", "box.png", 0.28, 0.52, 96); g4.appendChild(DEMO.sp.boxA);
    DEMO.sp.boxB = demoEl("dmbox", "box.png", 0.68, 0.52, 96); g4.appendChild(DEMO.sp.boxB);
    DEMO.sp.magB = demoEl("dmmag", "magnet.png", 0.50, 0.92, 70); g4.appendChild(DEMO.sp.magB);
    DEMO.sp.g4 = g4;
    demoPick(null);
  }
  function demoPick(name) {
    DEMO.on = name;
    ["g1", "g2", "g3", "g4"].forEach(function (k) { if (DEMO.sp[k]) DEMO.sp[k].classList.remove("on"); });
    if (name === "fish") DEMO.sp.g1.classList.add("on");
    if (name === "thread") DEMO.sp.g2.classList.add("on");
    if (name === "nails") DEMO.sp.g3.classList.add("on");
    if (name === "boxes") DEMO.sp.g4.classList.add("on");
    scene.classList.toggle("demo", !!name);
    ["fishA", "nailT", "magT", "nailFe", "magN", "boxB", "magB"].forEach(function (k) {
      if (DEMO.sp[k]) motion.reset(DEMO.sp[k]);
    });
    if (DEMO.sp.hook) motion.reset(DEMO.sp.hook);
    if (DEMO.sp.markA) DEMO.sp.markA.classList.remove("show");
    if (DEMO.sp.markB) DEMO.sp.markB.classList.remove("show");
  }
  /* السمكة الحديد بتنجذب للمغناطيس وتتعلّق فيه، والصنارة بتتمايل */
  function demoCaught() {
    var f = DEMO.sp.fishA, h = DEMO.sp.hook;
    if (!f || !h) return;
    var to = { x: 29, y: -53 };   /* فمها عند حلقة المغناطيس، وجسمها شماله ومش بيغطي القضيب */
    motion.attract(f, { x: 0, y: 0 }, to, 1450, 2.0, { rot: [0, -12] });
    setTimeout(function () { motion.impact(f, "impact"); }, 1450);
    motion.swing(h, { angle: 3.2, damping: 2.4, frequency: 4.6, duration: 3000, idleSwing: 0.3, idleFrequency: 1.1 });
  }
  /* المسمار الحديد بيتجذب لفوق ويلزق في المغناطيس */
  function demoIron() {
    var n = DEMO.sp.nailFe;
    if (!n) return;
    motion.attract(n, { x: 0, y: 0 }, dmOff(n, 0.26, 0.56), 950, 2.0, { rot: [0, -12] });
    setTimeout(function () { motion.impact(n, "impact"); }, 950);
  }
  /* العلبة الحديد بتتسحب ناحية المغناطيس اللي تحتها */
  function demoBox() {
    var b = DEMO.sp.boxB;
    if (!b) return;
    motion.attract(b, { x: 0, y: 0 }, dmOff(b, 0.68, 0.56), 900, 1.8, { scale: [1, 0.94] });
  }
  function demoSet(d) {
    if (!d) return;
    if (d.show !== undefined) demoPick(d.show);
    if (d.caught) demoCaught();
    if (d.marks) { DEMO.sp.markA.classList.add("show"); DEMO.sp.markB.classList.add("show"); }
    if (d.magNear) motion.move(DEMO.sp.magT, { x: 0, y: 0 }, dmOff(DEMO.sp.magT, 0.54, 0.48), 950, "swimming");
    if (d.tilt) motion.move(DEMO.sp.nailT, { x: 0, y: 0 }, { x: 0, y: 0 }, 700, "swimming", { rot: [0, 26] });
    if (d.magnetUp) motion.move(DEMO.sp.magN, { x: 0, y: 0 }, dmOff(DEMO.sp.magN, 0.26, 0.74), 800, "swimming");
    if (d.iron) setTimeout(demoIron, 520);
    if (d.magBoxUp) motion.move(DEMO.sp.magB, { x: 0, y: 0 }, dmOff(DEMO.sp.magB, 0.68, 0.78), 800, "swimming");
    if (d.boxUp) setTimeout(demoBox, 520);
  }

  function groupOf(id) {
    for (var i = 0; i < STAR.groups.length; i++) if ((STAR.groups[i].stars || []).indexOf(id) >= 0) return STAR.groups[i];
    return null;
  }
  function driftPos(t) {
    var a = DRIFT.arc || [{ x: 0.5, y: 0.3 }];
    var x = clamp(t, 0, a.length - 1), i = Math.floor(x), f = x - i;
    var p0 = a[i], p1 = a[Math.min(i + 1, a.length - 1)];
    return { x: lerp(p0.x, p1.x, f), y: lerp(p0.y, p1.y, f) };
  }
  function rOverlap(a, b) {
    return !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  }
  /* Label sits clear of every star, the caption and the landmark at every drift position:
     tries above, below, right, left of the constellation and keeps the first that is free. */
  function placeGname(g, gx, gy) {
    if (!g || !g._el) return;
    var r = scene.getBoundingClientRect();
    var xs = [], ys = [];
    (g.stars || []).forEach(function (id) {
      var b = STAR.base[id]; if (!b) return;
      xs.push(b.x + gx); ys.push(b.y + gy);
    });
    if (!xs.length) return;
    var lw = g._el.offsetWidth || 110, lh = g._el.offsetHeight || 40;
    var xmin = Math.min.apply(null, xs), xmax = Math.max.apply(null, xs);
    var topPx = Math.min.apply(null, ys) * r.height, botPx = Math.max.apply(null, ys) * r.height;
    var safeTop = 4;
    [".word.solo", ".hint"].forEach(function (sel) {
      var n = scene.querySelector(sel);
      if (n && n.offsetHeight) safeTop = Math.max(safeTop, n.offsetTop + n.offsetHeight + 6);   /* reserve the top band even when the hint is hidden */
    });
    var blocks = [];
    var lmEl = scene.querySelector(".landmark");
    if (lmEl) {
      var u = null;
      [lmEl].concat(Array.prototype.slice.call(lmEl.children)).forEach(function (n) {
        var b2 = n.getBoundingClientRect(); if (!b2.width) return;
        var q = { left: b2.left - r.left, right: b2.right - r.left, top: b2.top - r.top, bottom: b2.bottom - r.top };
        u = u ? { left: Math.min(u.left, q.left), right: Math.max(u.right, q.right), top: Math.min(u.top, q.top), bottom: Math.max(u.bottom, q.bottom) } : q;
      });
      if (u) blocks.push(u);
    }
    Array.prototype.slice.call(scene.querySelectorAll(".star")).forEach(function (n) {
      var b2 = n.getBoundingClientRect(); if (!b2.width) return;
      blocks.push({ left: b2.left - r.left - 4, right: b2.right - r.left + 4, top: b2.top - r.top - 4, bottom: b2.bottom - r.top + 4 });
    });
    var pad = 12, midY = (topPx + botPx) / 2, midX = ((xmin + xmax) / 2) * r.width;
    var cands = [
      { x: midX, y: topPx - lh / 2 - pad },                      /* above  */
      { x: midX, y: botPx + lh / 2 + pad },                      /* below  */
      { x: xmax * r.width + lw / 2 + pad, y: midY },             /* right  */
      { x: xmin * r.width - lw / 2 - pad, y: midY },             /* left   */
      { x: midX, y: Math.max(topPx - lh / 2 - pad, safeTop + lh / 2 + 2) }  /* above, nudged */
    ];
    var best = null, bestScore = 1e9;
    cands.forEach(function (c) {
      var x = clamp(c.x, lw / 2 + 6, Math.max(lw / 2 + 6, r.width - lw / 2 - 6));
      var y = clamp(c.y, lh / 2 + 4, Math.max(lh / 2 + 4, r.height - lh / 2 - 4));
      var box = { left: x - lw / 2, right: x + lw / 2, top: y - lh / 2, bottom: y + lh / 2 };
      var score = 0;
      if (box.top < safeTop) score += 6;
      if (box.top < 0 || box.bottom > r.height) score += 6;
      blocks.forEach(function (b) { if (rOverlap(box, b)) score += 3; });
      if (score < bestScore) { bestScore = score; best = { x: x, y: y }; }
      if (score === 0) { best = { x: x, y: y }; bestScore = 0; }
    });
    if (!best) return;
    g._el.style.left = best.x + "px";
    g._el.style.top = best.y + "px";
    g._el.style.transform = "translate(-50%,-50%)";
    g._el.setAttribute("data-score", bestScore);
  }
  function driftApply(t) {
    if (!DRIFT) return;
    driftT = clamp(t, 0, (DRIFT.arc || []).length - 1);
    var r = scene.getBoundingClientRect();
    var a0 = (DRIFT.arc || [])[0] || { x: 0, y: 0 }, cur2 = driftPos(driftT);
    var dx = (cur2.x - a0.x) * r.width, dy = (cur2.y - a0.y) * r.height;
    var g = null;
    STAR.groups.forEach(function (gg) { if (gg.name === DRIFT.group) g = gg; });
    if (g) {
      (g.stars || []).forEach(function (id) {
        var e = STAR.el[id]; if (!e) return;
        var b = STAR.b[id] || 0.4;
        e.style.transform = "translate(-50%,-50%) translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(" + (0.85 + b * 0.45).toFixed(2) + ")";
      });
      (g.edges || []).forEach(function (e2) {
        var ln = STAR.lines[ekey(e2[0], e2[1])]; if (!ln) return;
        var A = STAR.base[e2[0]], B = STAR.base[e2[1]];
        ln.setAttribute("x1", A.x + cur2.x - a0.x); ln.setAttribute("y1", A.y + cur2.y - a0.y);
        ln.setAttribute("x2", B.x + cur2.x - a0.x); ln.setAttribute("y2", B.y + cur2.y - a0.y);
      });
      if (g._el) {
        placeGname(g, cur2.x - a0.x, cur2.y - a0.y);
      }
    }
    var i = Math.round(driftT);
    if (g && g._el && DRIFT.times) {
      var sub = DRIFT.times[i] + " · " + (DRIFT.places ? DRIFT.places[i] : "");
      if (g._el.getAttribute("data-sub") !== sub) {
        g._el.setAttribute("data-sub", sub);
        g._el.innerHTML = g.name + '<span class="sub">' + sub + "</span>";
        g._el.classList.add("on");
        if (g._el.offsetHeight) placeGname(g, cur2.x - a0.x, cur2.y - a0.y);
      }
    }
  }
  function showCard(id) {
    var st2 = null, list = sceneCfg.stars || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) st2 = list[i];
    if (!st2 || !st2.info || !STAR.card) return;
    var r = scene.getBoundingClientRect(), e = STAR.el[id];
    var x = parseFloat(e.style.left) / 100 * r.width, y = parseFloat(e.style.top) / 100 * r.height;
    STAR.card.innerHTML = '<b>' + st2.info.name + "</b><span>" + st2.info.mag + "</span><span>" + st2.info.color + "</span>";
    STAR.card.style.left = clamp(x, 78, r.width - 78) + "px";
    STAR.card.style.top = (y + 22) + "px";
    STAR.card.classList.add("on");
  }

  /* ---------- quiz ---------- */
  var items = (D.quiz && D.quiz.items) || [], qAt = 0, qWrong = [], qScore = 0, answered = false;
  function star(off) { return '<svg viewBox="0 0 24 24" style="width:22px;height:22px;opacity:' + (off ? .2 : 1) + '"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z" fill="#F3C95C"/></svg>'; }
  function hideQuiz() { quiz.classList.remove("show"); }
  function openQuiz() { if (!items.length) return; qAt = 0; qWrong = []; qScore = 0; quiz.classList.add("show"); renderQ(); }
  cta.addEventListener("click", openQuiz);
  function renderQ() {
    if (qAt >= items.length) return renderEnd();
    var q = items[qAt], h = ""; answered = false;
    h += '<div class="qhead">' + (UI.q || "") + " " + (qAt + 1) + " " + (UI.of || "") + " " + items.length + "</div>";
    h += '<div class="qtext">' + q.q + "</div>";
    (q.o || []).forEach(function (o, i) { h += '<button class="qopt" data-i="' + i + '">' + o + "</button>"; });
    h += '<div class="qfb" id="qfb"></div><button class="qnext" id="qnext" style="display:none">' + (UI.next || "") + "</button>";
    qcard.innerHTML = h;
    var opts = qcard.querySelectorAll(".qopt");
    for (var k = 0; k < opts.length; k++) opts[k].addEventListener("click", function () {
      if (answered) return; answered = true;
      var pick = Number(this.getAttribute("data-i")), good = pick === q.a;
      this.classList.add(good ? "good" : "bad");
      var fb = document.getElementById("qfb");
      if (!good) { opts[q.a].classList.add("good"); qWrong.push(q); fb.textContent = (UI.wrong || "") + "، " + (q.w || ""); fb.style.color = "#E06A5A"; }
      else { qScore++; fb.textContent = UI.right || ""; fb.style.color = "#5FC36B"; }
      var nx = document.getElementById("qnext"); nx.style.display = "inline-block";
      nx.textContent = (qAt + 1 < items.length) ? (UI.next || "") : (UI.result || "");
    });
    var nx2 = document.getElementById("qnext");
    if (nx2) nx2.addEventListener("click", function () { qAt++; renderQ(); });
  }
  function renderEnd() {
    var total = items.length, full = Math.round(qScore / total * 7), h = "";
    h += '<div class="qtext">' + (UI.quiz_done || "") + '</div><div class="qhead">' + qScore + " " + (UI.right || "") + " " + (UI.of || "") + " " + total + "</div>";
    h += '<div style="display:flex;gap:4px;margin:10px 0 16px">';
    for (var i = 0; i < 7; i++) h += star(i >= full);
    h += "</div>";
    if (qWrong.length) h += '<div class="qhead">' + qWrong.length + "</div><button class='qbtn' id='qAgain'>" + (UI.retry_wrong || "") + "</button>";
    h += '<button class="qbtn ghost" id="qDone">' + (UI.done || "") + "</button>";
    qcard.innerHTML = h;
    var ag = document.getElementById("qAgain");
    if (ag) ag.addEventListener("click", function () { items = qWrong.slice(); qWrong = []; qScore = 0; qAt = 0; renderQ(); });
    document.getElementById("qDone").addEventListener("click", function () {
      hideQuiz(); try { localStorage.setItem("sci-" + (D.id || "") + "-quiz", String(qScore)); localStorage.setItem("sci-" + (D.id || "") + "-done", "1"); } catch (e) {}
    });
  }

  /* ---------- exit ---------- */
  /* «خروج» goes back to the program homepage. A lesson saved on its own (file://) has no homepage
     next to it, so there it still tries to close the tab and otherwise shows the goodbye screen. */
  function goHome() {
    stopAll(); wakeOff();
    if (location.protocol === "file:") {
      var closed = false;
      try { window.close(); closed = window.closed; } catch (e) {}
      if (!closed) bye.classList.add("show");
      return;
    }
    location.href = "index.html";
  }
  exit.addEventListener("click", goHome);
  byeClose.addEventListener("click", function () { try { window.close(); } catch (e) {} bye.classList.remove("show"); });
  byeAgain.addEventListener("click", function () { bye.classList.remove("show"); startNarration(); });

  /* ---------- entry gate ---------- */
  document.getElementById("gStart").addEventListener("click", function () {
    gate.classList.remove("show"); hideQuiz(); startNarration();
  });
  document.getElementById("gTry").addEventListener("click", function () {
    gate.classList.remove("show"); hideQuiz(); endNarration();
  });
  function showGate() { if (D.start_gate === true) gate.classList.add("show"); }   /* opt-in per lesson until Mahmoud approves it */

  window.addEventListener("resize", function () { lastKey = ""; measure(); });
  window.addEventListener("orientationchange", function () { setTimeout(function () { lastKey = ""; measure(); }, 250); });

  if (!NO_MOON) {
    slider.min = D1; slider.max = D2; slider.value = DAYS[0];
    slider.addEventListener("input", function () {
      if (nt.active || st.view !== "month") { slider.value = dayNow(cur.dv); return; }
      setDate(+slider.value, true); paintLine();
    });
    mNight.addEventListener("click", function () { pickMode("night"); });
    mMonth.addEventListener("click", function () { pickMode("month"); });
  }
  hint.classList.add("show"); applyChip();
  noteEl.textContent = IS_STARS ? (D.hint || "") : (UI.note_night || "");
  if (NO_MOON) { slideRow.style.display = "none"; noteEl.style.display = "none"; }
  buildVarBar();
  buildReset();
  if (IS_MAG && MAG.strip && card) { card.insertBefore(MAG.strip, cta); paintLine(); }
  if (IS_POL && POL.strip && card) { card.insertBefore(POL.strip, cta); paintLine(); }
  if (IS_TEMP && TMP.strip && card) { card.insertBefore(TMP.strip, cta); paintLine(); }
  if (IS_CIR && CIRC.strip && card) { card.insertBefore(CIRC.strip, cta); paintLine(); }
  applyVol();
  showGate();
  measure(); setWord(phaseAt(FIXED_N) || sceneCfg.word_default || ""); if (!IS_STARS) word.classList.add("show"); setWhen(); syncSlider();

  /* ---------- boot: show the work, not an empty screen ---------- */
  var BOOT = { el: document.getElementById("boot"), fill: document.getElementById("bootfill"), pct: document.getElementById("bootpct"), done: 0, total: 0, closed: false };
  function bootClose() {
    if (BOOT.closed || !BOOT.el) return;
    BOOT.closed = true; BOOT.el.classList.add("off");
    setTimeout(function () { if (BOOT.el && BOOT.el.parentNode) BOOT.el.parentNode.removeChild(BOOT.el); }, 500);
  }
  function bootDraw() {
    if (!BOOT.el || BOOT.closed) return;
    var p = BOOT.total ? Math.round(BOOT.done / BOOT.total * 100) : 0;
    if (p > 100) p = 100;
    if (BOOT.fill) BOOT.fill.style.width = Math.max(6, p) + "%";
    if (BOOT.pct) BOOT.pct.textContent = ar(p) + "٪";
    if (p >= 100) bootClose();
  }
  function bootStart() {
    if (!BOOT.el) return;
    var keys = Object.keys(A);
    BOOT.total = keys.length + 1;
    bootDraw();
    keys.forEach(function (k) {
      var im = new Image(), hit = false;
      var one = function () { if (!hit) { hit = true; BOOT.done++; bootDraw(); } };
      im.onload = one; im.onerror = one; im.src = A[k];
    });
    try {
      var a = getPlayer(0), hit0 = false;
      var one0 = function () { if (!hit0) { hit0 = true; BOOT.done++; bootDraw(); } };
      a.addEventListener("canplaythrough", one0);
      a.addEventListener("error", one0);
      a.addEventListener("loadeddata", one0);
    } catch (e) {}
    setTimeout(function () { if (!BOOT.closed) { BOOT.done = BOOT.total; bootDraw(); } }, 8000);
  }
  bootStart();
  requestAnimationFrame(function () { lastKey = ""; measure(); });
  window.addEventListener("load", function () { lastKey = ""; measure(); });
  if (IS_STARS && DRIFT) {
    driftApply(driftT);
    var replace = function () { driftApply(driftT); };
    window.addEventListener("resize", replace);
    window.addEventListener("orientationchange", replace);
    [80, 400, 1200].forEach(function (ms) { setTimeout(replace, ms); });
  }
  raf = requestAnimationFrame(loop);
  window.__lesson = {
    data: D, state: st, end: endNarration, apply: apply,
    seen: function () { return { hours: st.hours, nights: st.nights }; },
    view: function () { return st.view; }, setView: function (v) { setView(v); },
    setDate: function(v){setDate(v);}, setTime: function(v){setTime(v);}, clock: clock,
    beat: function () { return { beat: nt.beat, step: nt.step, fb: nt.fb, active: nt.active, dur: nt.dur, t: (players[nt.beat] || {}).currentTime, word: word.textContent }; },
    vars: function () { return { VARS: !!VARS, bar: !!varBar, mag: varMag, tone: varTone, kids: card ? card.children.length : -1, hero: !!(VARS && STAR.el[VARS.star]) }; },
    geo: function () { return { mx: geo.mx, my: geo.my, R: geo.R, w: geo.w, h: geo.h, d: cur.dv, t: cur.tv, view: st.view, lit: mshadow.style.transform, line: liveLine.textContent, prog: liveProg.textContent }; }
  };
})();
