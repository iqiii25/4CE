/* =====================================
   MOTION.JS (dipakai index.html + payment.html)
   Dipasang di <head> tanpa defer supaya
   data-motion sudah ada sebelum halaman digambar.

   window.Motion:
     .reduced            true kalau animasi dikurangi
     .dur(ms)            durasi yang sudah disesuaikan (0 / lite)
     .spring(v,opt,cb)   spring fisika, v angka atau array
     .swapText(el,text)  ganti teks: yang lama keluar, yang baru masuk
     .roll(el)           angka odometer -> {set(text,{instant})}
     .indicator(box,el)  pill yang geser ke elemen aktif
     .toast(msg)         notifikasi masuk + keluar
===================================== */

(() => {

  "use strict";

  const root = document.documentElement;
  const STORE_KEY = "4ce-motion";
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- mode: reduced / full ---------- */

  let forced = new URLSearchParams(location.search).get("motion"); // on | off
  let stored = null;

  try { stored = localStorage.getItem(STORE_KEY); } catch (_) {}

  function resolveMode() {

    if (forced === "on") return "full";
    if (forced === "off") return "reduced";
    if (stored === "full" || stored === "reduced") return stored;

    return mq.matches ? "reduced" : "full";

  }

  function applyMode() {

    const mode = resolveMode();
    const changed = root.dataset.motion !== mode;

    root.dataset.motion = mode;

    document.querySelectorAll("[data-motion-toggle]").forEach(btn => {
        btn.setAttribute("aria-pressed", String(mode === "reduced"));
    });

    if (changed) {
        window.dispatchEvent(new CustomEvent("motionchange", {
            detail: { reduced: mode === "reduced" }
        }));
    }

  }

  applyMode();

  if (mq.addEventListener) mq.addEventListener("change", applyMode);

  document.addEventListener("DOMContentLoaded", () => {

    applyMode();

    document.querySelectorAll("[data-motion-toggle]").forEach(btn => {

        btn.addEventListener("click", () => {

            forced = null; // klik tombol > parameter URL
            stored = M.reduced ? "full" : "reduced";

            try { localStorage.setItem(STORE_KEY, stored); } catch (_) {}

            applyMode();

        });

    });

  });

  const M = {};

  Object.defineProperty(M, "reduced", {
    get: () => root.dataset.motion === "reduced"
  });

  // mode lite dari script.js (FPS jelek) -> durasi dipangkas
  M.dur = ms => M.reduced ? 0 : (root.classList.contains("lite") ? ms * .6 : ms);


  /* ---------- easing dari CSS variable ---------- */

  function cssEase(name, fallback) {

    const v = getComputedStyle(root).getPropertyValue(name).trim();

    return v && window.CSS && CSS.supports("transition-timing-function", v)
        ? v
        : fallback;

  }

  M.ease = {
    get spring() { return cssEase("--spring", "cubic-bezier(.34,1.45,.64,1)"); },
    get soft() { return cssEase("--spring-soft", "cubic-bezier(.25,1.1,.4,1)"); },
    out: "cubic-bezier(.2,.8,.2,1)"
  };


  /* ---------- shared element antar halaman ---------- */

  // Kalau animasi dikurangi, lewati View Transition
  window.addEventListener("pagereveal", e => {
    if (e.viewTransition && M.reduced) e.viewTransition.skipTransition();
  });

  window.addEventListener("pageswap", e => {
    if (e.viewTransition && M.reduced) e.viewTransition.skipTransition();
  });


  /* =====================================
     SPRING (fisika: gaya pegas + redaman)
     Satu loop rAF buat semua spring, berhenti
     sendiri kalau semuanya sudah diam.
  ===================================== */

  const live = new Set();
  let raf = 0;
  let last = 0;

  function frame(now) {

    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;

    live.forEach(s => {
        s.step(dt);
        if (s.rest) live.delete(s);
    });

    raf = live.size ? requestAnimationFrame(frame) : 0;

  }

  function wake(s) {

    live.add(s);

    if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
    }

  }

  class Spring {

    constructor(value, opts, cb) {

        const o = opts || {};

        this.scalar = !Array.isArray(value);
        this.x = this.scalar ? [value] : value.slice();
        this.target = this.x.slice();
        this.v = this.x.map(() => 0);

        this.k = o.stiffness ?? 170;
        this.c = o.damping ?? 20;
        this.m = o.mass ?? 1;
        this.precision = o.precision ?? .002;

        this.cb = cb;
        this.rest = true;

    }

    emit() {
        if (this.cb) this.cb(this.scalar ? this.x[0] : this.x.slice());
    }

    // lompat langsung, tanpa gerak
    snap(value) {

        const arr = Array.isArray(value) ? value : [value];

        this.x = arr.slice();
        this.target = arr.slice();
        this.v = arr.map(() => 0);
        this.rest = true;
        live.delete(this);

        this.emit();

    }

    to(value) {

        const arr = Array.isArray(value) ? value : [value];

        if (M.reduced) {
            this.snap(arr);
            return;
        }

        this.target = arr.slice();
        this.rest = false;

        wake(this);

    }

    step(dt) {

        const sub = Math.max(1, Math.ceil(dt / (1 / 120)));
        const h = dt / sub;

        for (let s = 0; s < sub; s++) {

            for (let i = 0; i < this.x.length; i++) {

                const a = (-this.k * (this.x[i] - this.target[i]) - this.c * this.v[i]) / this.m;

                this.v[i] += a * h;
                this.x[i] += this.v[i] * h;

            }

        }

        const still = this.x.every((x, i) =>
            Math.abs(x - this.target[i]) < this.precision &&
            Math.abs(this.v[i]) < this.precision
        );

        if (still) {
            this.x = this.target.slice();
            this.v = this.v.map(() => 0);
            this.rest = true;
        }

        this.emit();

    }

  }

  M.spring = (value, opts, cb) => new Spring(value, opts, cb);


  /* =====================================
     SWAP TEXT
     teks lama keluar (naik + blur), teks baru
     masuk (dari bawah). Aman dipanggil beruntun.
  ===================================== */

  M.swapText = (el, text, opts) => {

    const o = opts || {};
    const blur = o.blur !== false;

    text = String(text);

    if (el._swapTarget === text) return;
    if (el._swapTarget === undefined && el.textContent === text) {
        el._swapTarget = text;
        return;
    }

    el._swapTarget = text;

    const token = (el._swapToken || 0) + 1;
    el._swapToken = token;

    el.getAnimations().forEach(a => a.cancel());

    if (M.reduced || !el.isConnected) {
        el.textContent = text;
        return;
    }

    const shift = o.shift ?? .35;
    const hidden = { opacity: 0, filter: blur ? "blur(3px)" : "none" };

    const out = el.animate([
        { opacity: 1, transform: "none", filter: "none" },
        { ...hidden, transform: `translateY(${-shift}em)` }
    ], { duration: M.dur(150), easing: "ease-in", fill: "forwards" });

    out.finished.then(() => {

        if (token !== el._swapToken) return;

        el.textContent = text;
        out.cancel();

        el.animate([
            { ...hidden, transform: `translateY(${shift * 1.2}em)` },
            { opacity: 1, transform: "none", filter: "none" }
        ], { duration: M.dur(480), easing: M.ease.soft });

    }).catch(() => {});

  };


  /* =====================================
     ROLLING NUMBER (odometer)
     Kolom dihitung dari kanan, jadi ribuan
     tetap sejajar waktu jumlah digit berubah.
     Digit = strip 0-9 yang digeser (GPU).
     Kolom baru melebar masuk, kolom lama
     menyempit keluar.
  ===================================== */

  M.roll = host => {

    host.textContent = "";

    const sr = document.createElement("span");
    sr.className = "sr-only";

    const wrap = document.createElement("span");
    wrap.className = "roll";
    wrap.setAttribute("aria-hidden", "true");

    host.append(sr, wrap);

    const cols = []; // cols[0] = paling kanan
    const CELL = 100 / 12; // strip: 9,0-9,0 (digit pembungkus biar overshoot nggak bolong)

    function digitCol() {

        const el = document.createElement("span");
        el.className = "roll-col";

        const strip = document.createElement("span");
        strip.className = "roll-strip";

        [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].forEach(n => {
            const cell = document.createElement("span");
            cell.className = "roll-cell";
            cell.textContent = n;
            strip.append(cell);
        });

        el.append(strip);

        return { el, strip, digit: true };

    }

    function charCol(ch) {

        const el = document.createElement("span");
        el.className = "roll-col";

        const cell = document.createElement("span");
        cell.className = "roll-cell";
        cell.textContent = ch === " " ? "\u00a0" : ch;

        el.append(cell);

        return { el, digit: false, ch };

    }

    function place(col, d, delay) {

        col.strip.style.transitionDelay = delay + "ms";
        col.strip.style.transform = `translateY(${-(d + 1) * CELL}%)`;

    }

    function grow(col) {

        const w = col.el.offsetWidth;

        col.el.animate(
            [{ width: "0px", opacity: 0 }, { width: w + "px", opacity: 1 }],
            { duration: M.dur(480), easing: M.ease.out }
        );

    }

    function shrink(col) {

        if (M.reduced) {
            col.el.remove();
            return;
        }

        const w = col.el.offsetWidth;

        const a = col.el.animate(
            [{ width: w + "px", opacity: 1 }, { width: "0px", opacity: 0 }],
            { duration: M.dur(360), easing: M.ease.out, fill: "forwards" }
        );

        a.onfinish = () => col.el.remove();

    }

    function set(text, opts) {

        const instant = !!(opts && opts.instant);

        text = String(text);
        sr.textContent = text;

        const chars = [...text].reverse();
        const n = chars.length;
        const still = instant || M.reduced;

        if (instant) wrap.classList.add("no-anim");

        chars.forEach((ch, i) => {

            const isDigit = /\d/.test(ch);
            const old = cols[i];
            const delay = still ? 0 : (n - 1 - i) * 35;

            if (old && old.digit === isDigit) {

                if (isDigit) {
                    place(old, +ch, delay);
                } else if (old.ch !== ch) {
                    old.ch = ch;
                    old.el.firstChild.textContent = ch === " " ? "\u00a0" : ch;
                }

                return;

            }

            const fresh = isDigit ? digitCol() : charCol(ch);

            if (isDigit) place(fresh, +ch, 0);

            if (old) {
                old.el.replaceWith(fresh.el);
            } else {
                wrap.prepend(fresh.el);
                if (!still) grow(fresh);
            }

            cols[i] = fresh;

        });

        while (cols.length > n) shrink(cols.pop());

        if (instant) {
            void wrap.offsetWidth;
            wrap.classList.remove("no-anim");
        }

    }

    return { set };

  };


  /* =====================================
     INDIKATOR GESER
     pill yang pindah dari satu item ke item
     lain (shared element dalam satu halaman).
     `box` harus position:relative dan item
     aktif harus punya offsetParent = box.
  ===================================== */

  M.indicator = (box, el) => {

    el.classList.add("slide-ind");

    let current = null;
    let shown = false;

    function measure(t) {
        el.style.width = t.offsetWidth + "px";
        el.style.height = t.offsetHeight + "px";
        el.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop}px)`;
    }

    function to(target, opts) {

        if (!target) return;

        current = target;

        if (!shown || (opts && opts.instant)) {

            el.style.transition = "none";
            measure(target);
            void el.offsetWidth;
            el.style.transition = "";

            if (!shown) {
                shown = true;
                requestAnimationFrame(() => el.classList.add("ready"));
            }

            return;

        }

        measure(target);

    }

    const refresh = () => { if (current) to(current, { instant: true }); };

    window.addEventListener("resize", refresh);

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);

    return { to, refresh };

  };


  /* =====================================
     TOAST
  ===================================== */

  M.toast = (message, opts) => {

    const o = opts || {};

    let region = document.querySelector(".toast-region");

    if (!region) {
        region = document.createElement("div");
        region.className = "toast-region";
        region.setAttribute("role", "status");
        region.setAttribute("aria-live", "polite");
        document.body.append(region);
    }

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    region.append(toast);

    if (!M.reduced) {
        toast.animate([
            { opacity: 0, transform: "translateY(20px) scale(.94)" },
            { opacity: 1, transform: "none" }
        ], { duration: M.dur(560), easing: M.ease.spring });
    }

    setTimeout(() => {

        if (M.reduced) {
            toast.remove();
            return;
        }

        const a = toast.animate([
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "translateY(10px) scale(.96)" }
        ], { duration: M.dur(260), easing: "ease-in", fill: "forwards" });

        a.onfinish = () => toast.remove();

    }, o.duration || 3400);

  };

  window.Motion = M;

})();
