/*
 * NaturalMotionEngine.js — مشروع علوم (نسخة المشروع)
 * الأصل: كود محمود/الموديل التاني، ونفس السلوك مع إصلاحات صغيرة:
 *   • _controllers مبقى Map حقيقي، فوقف الحركة القديمة بيشتغل فعلًا.
 *   • setBase: العناصر عندنا متوسّطة بـ translate(-50%,-50%)، والمحرك لازم يحافظ عليها.
 *   • reset / offsetOf: لتصفير المشهد ومعرفة الإزاحة الحالية.
 *   • move/attract بياخدوا opts { rot:[من,إلى], scale:[من,إلى] }.
 * بدون مكتبات خارجية.
 */
class NaturalMotionEngine {
  constructor() {
    this.states = new WeakMap();
    this._controllers = new Map();
    this.active = new Set();

    this.easings = {
      external: [0.55, 0.05, 0.85, 0.35],   // بداية بطيئة ثم تسارع ناحية الهدف
      swimming: [0.42, 0, 0.58, 1],          // تسارع وتباطؤ ناعمان
      constant: [0, 0, 1, 1],
      return: [0.2, 0.8, 0.2, 1],            // رجوع سريع ثم استقرار
      smooth: [0.25, 0.1, 0.25, 1]
    };
  }

  _state(el) {
    let s = this.states.get(el);
    if (!s) {
      s = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, baseTransform: "" };
      this.states.set(el, s);
    }
    return s;
  }

  /* العنصر بيملك الـtransform كله، فالـbase (زي translate(-50%,-50%)) لازم يتحفظ هنا */
  setBase(el, base) {
    const s = this._state(el);
    s.baseTransform = base || "";
    this._render(el);
  }

  _render(el) {
    const s = this._state(el);
    el.style.transform =
      `${s.baseTransform} translate(${s.x}px, ${s.y}px) ` +
      `rotate(${s.rotation}deg) scale(${s.scaleX}, ${s.scaleY})`.trim();
  }

  _ease(nameOrArray, t) {
    const curve = Array.isArray(nameOrArray) ? nameOrArray : (this.easings[nameOrArray] || this.easings.swimming);
    return NaturalMotionEngine.cubicBezier(curve[0], curve[1], curve[2], curve[3], t);
  }

  static cubicBezier(x1, y1, x2, y2, x) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sampleX = t => ((ax * t + bx) * t + cx) * t;
    const sampleY = t => ((ay * t + by) * t + cy) * t;
    const slopeX = t => (3 * ax * t + 2 * bx) * t + cx;

    let t = x;
    for (let i = 0; i < 8; i++) {
      const error = sampleX(t) - x, slope = slopeX(t);
      if (Math.abs(error) < 1e-5) break;
      if (Math.abs(slope) < 1e-6) break;
      t = Math.max(0, Math.min(1, t - error / slope));
    }
    let low = 0, high = 1;
    for (let i = 0; i < 12 && Math.abs(sampleX(t) - x) > 1e-4; i++) {
      if (sampleX(t) < x) low = t; else high = t;
      t = (low + high) / 2;
    }
    return sampleY(t);
  }

  _animate(el, durationMs, draw, onComplete) {
    this.stop(el);

    const duration = Math.max(0, durationMs);
    const start = performance.now();
    let raf = null, cancelled = false;

    const controller = {
      cancel: () => {
        cancelled = true;
        if (raf !== null) cancelAnimationFrame(raf);
        if (this._controllers.get(el) === controller) this._controllers.delete(el);
        this.active.delete(el);
      }
    };

    const frame = now => {
      if (cancelled) return;
      const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      draw(progress);
      if (progress < 1) raf = requestAnimationFrame(frame);
      else {
        this._controllers.delete(el);
        this.active.delete(el);
        if (onComplete) onComplete();
      }
    };

    this._controllers.set(el, controller);
    this.active.add(el);
    requestAnimationFrame(frame);
    return controller;
  }

  _applyOpts(el, s, p, opts) {
    if (!opts) return;
    if (opts.rot) s.rotation = opts.rot[0] + (opts.rot[1] - opts.rot[0]) * p;
    if (opts.scale) {
      s.scaleX = opts.scale[0] + (opts.scale[1] - opts.scale[0]) * p;
      s.scaleY = s.scaleX;
    }
  }

  /* 1) تحريك بين موضعين */
  move(el, from, to, durationMs = 600, easing = "swimming", opts = null) {
    const s = this._state(el);
    s.x = from.x; s.y = from.y;
    this._render(el);
    return this._animate(el, durationMs, progress => {
      const p = this._ease(easing, progress);
      s.x = from.x + (to.x - from.x) * p;
      s.y = from.y + (to.y - from.y) * p;
      this._applyOpts(el, s, p, opts);
      this._render(el);
    }, () => {
      s.x = to.x; s.y = to.y;
      this._applyOpts(el, s, 1, opts);
      this._render(el);
    });
  }

  /* 2) انجذاب يبدأ بطيئًا ويتسارع ناحية المغناطيس */
  attract(el, from, magnet, durationMs = 1200, power = 2.2, opts = null) {
    const s = this._state(el);
    s.x = from.x; s.y = from.y;
    this._render(el);
    return this._animate(el, durationMs, progress => {
      const p = Math.pow(progress, Math.max(1.05, power));
      s.x = from.x + (magnet.x - from.x) * p;
      s.y = from.y + (magnet.y - from.y) * p;
      this._applyOpts(el, s, progress, opts);
      this._render(el);
    }, () => {
      s.x = magnet.x; s.y = magnet.y;
      this._applyOpts(el, s, 1, opts);
      this._render(el);
    });
  }

  durationForDistance(from, to) {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance < 15) return 150;
    if (distance < 40) return 220;
    return Math.max(300, Math.min(1000, distance * 5));
  }

  /* 3) تمايل خيط/بندول مع تخميد، ويمكن إضافة تمايل خفيف مستمر */
  swing(el, options = {}) {
    const { angle = 18, damping = 2.5, frequency = 5, duration = 2800, idleSwing = 0, idleFrequency = 1.5 } = options;
    const s = this._state(el);
    const start = performance.now();
    return this._animate(el, duration, progress => {
      const t = (performance.now() - start) / 1000;
      const decay = Math.exp(-Math.max(0, damping) * t);
      s.rotation = angle * decay * Math.cos(frequency * t) + idleSwing * Math.sin(idleFrequency * t);
      this._render(el);
    }, () => { s.rotation = 0; this._render(el); });
  }

  /* 4) دوران خفيف مستمر */
  rotate(el, angle = 3, speed = 8) {
    this.stop(el);
    const s = this._state(el);
    const start = performance.now();
    let raf;
    const frame = now => {
      const t = (now - start) / 1000;
      s.rotation = angle * Math.sin(t * speed);
      this._render(el);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const controller = {
      cancel: () => { cancelAnimationFrame(raf); s.rotation = 0; this._render(el); this._controllers.delete(el); this.active.delete(el); }
    };
    this._controllers.set(el, controller);
    this.active.add(el);
    return controller;
  }

  stopRotation(el) { this.stop(el); const s = this._state(el); s.rotation = 0; this._render(el); }

  /* 5) Squash & Stretch خفيف عند الاصطدام/الالتصاق */
  impact(el, type = "impact") {
    const s = this._state(el);
    const frames = type === "bounce"
      ? [[0.94, 1.06, 0], [1.05, 0.95, 65], [1, 1, 150]]
      : [[1.07, 0.93, 0], [0.96, 1.04, 65], [1.02, 0.98, 135], [1, 1, 210]];
    this.stop(el);
    const total = frames[frames.length - 1][2];
    return this._animate(el, total, progress => {
      const elapsed = progress * total;
      let i = 0;
      while (i < frames.length - 1 && elapsed > frames[i + 1][2]) i++;
      const a = frames[i], b = frames[Math.min(i + 1, frames.length - 1)];
      const span = Math.max(1, b[2] - a[2]);
      const local = Math.max(0, Math.min(1, (elapsed - a[2]) / span));
      const p = this._ease("smooth", local);
      s.scaleX = a[0] + (b[0] - a[0]) * p;
      s.scaleY = a[1] + (b[1] - a[1]) * p;
      this._render(el);
    }, () => { s.scaleX = 1; s.scaleY = 1; this._render(el); });
  }

  stop(el) {
    const controller = this._controllers.get(el);
    if (controller) controller.cancel();
  }

  offsetOf(el) {
    const s = this._state(el);
    return { x: s.x, y: s.y, rotation: s.rotation, scaleX: s.scaleX, scaleY: s.scaleY };
  }

  /* المشهد رجع لأصله: الإزاحة صفر والزاوية صفر */
  reset(el) {
    if (!el) return;
    this.stop(el);
    const s = this._state(el);
    s.x = 0; s.y = 0; s.rotation = 0; s.scaleX = 1; s.scaleY = 1;
    this._render(el);
  }

  /* 6) مزامنة مجموعة حركات مع currentTime للصوت (pause/resume/seek) */
  syncAudio(audio, events) {
    let raf = null, active = false;
    const normalized = events.map(e => ({
      ...e, easing: e.easing || "swimming",
      start: Number(e.start) || 0,
      duration: Math.max(0.001, Number(e.duration) || 1)
    }));
    const renderAt = time => {
      for (const event of normalized) {
        const s = this._state(event.el);
        const elapsed = time - event.start;
        if (elapsed <= 0) { s.x = event.from.x; s.y = event.from.y; }
        else {
          const progress = Math.min(1, elapsed / event.duration);
          const p = this._ease(event.easing, progress);
          s.x = event.from.x + (event.to.x - event.from.x) * p;
          s.y = event.from.y + (event.to.y - event.from.y) * p;
          this._applyOpts(event.el, s, progress, event.opts);
        }
        this._render(event.el);
      }
    };
    const tick = () => {
      if (!active || audio.paused || audio.ended) return;
      renderAt(audio.currentTime);
      raf = requestAnimationFrame(tick);
    };
    const start = () => { active = true; if (raf !== null) cancelAnimationFrame(raf); renderAt(audio.currentTime); if (!audio.paused && !audio.ended) raf = requestAnimationFrame(tick); };
    const pause = () => { active = false; if (raf !== null) cancelAnimationFrame(raf); raf = null; renderAt(audio.currentTime); };
    const seeked = () => { renderAt(audio.currentTime); if (!audio.paused && !audio.ended) start(); };
    audio.addEventListener("play", start);
    audio.addEventListener("playing", start);
    audio.addEventListener("pause", pause);
    audio.addEventListener("ended", pause);
    audio.addEventListener("seeking", pause);
    audio.addEventListener("seeked", seeked);
    renderAt(audio.currentTime);
    return {
      render: () => renderAt(audio.currentTime),
      destroy: () => {
        pause();
        audio.removeEventListener("play", start);
        audio.removeEventListener("playing", start);
        audio.removeEventListener("pause", pause);
        audio.removeEventListener("ended", pause);
        audio.removeEventListener("seeking", pause);
        audio.removeEventListener("seeked", seeked);
      }
    };
  }
}
