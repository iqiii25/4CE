(() => {

    "use strict";

    // Buka halaman dengan ?motion=on buat maksa animasi nyala
    // (berguna kalau OS lu set "reduce motion" tapi pengen lihat animasinya)
    const forceMotion = new URLSearchParams(location.search).get("motion") === "on";

    const reduceMotion =
        !forceMotion &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (forceMotion) document.documentElement.classList.add("force-motion");

    /* =====================================
       MODE LITE (otomatis kalau FPS jelek)
       ?lite=on  -> paksa nyala
       ?lite=off -> paksa mati
       ?fps=on   -> tampilkan counter FPS
    ===================================== */

    const params = new URLSearchParams(location.search);
    const liteParam = params.get("lite");
    const root = document.documentElement;

    let lite = false;

    function setLite(on) {

        lite = on;
        root.classList.toggle("lite", on);

        if (on) {
            document.querySelectorAll(".card, .tier-card, .stat").forEach(el => {
                el.style.removeProperty("--rx");
                el.style.removeProperty("--ry");
                el.style.removeProperty("--mx");
                el.style.removeProperty("--my");
            });

            document.querySelectorAll(".button").forEach(button => {
                button.style.removeProperty("translate");
            });
        }

    }

    if (liteParam === "on") setLite(true);

    (function monitorFps() {

        const box = params.get("fps") === "on" ? document.createElement("div") : null;

        if (box) {
            box.className = "fps-box";
            document.body.append(box);
        }

        const start = performance.now();
        let last = start;
        let frames = 0;
        let bad = 0;
        let activeUntil = start + 10000;
        let watchRunning = false;

        const tick = now => {

            frames++;

            if (now - last >= 1000) {

                const fps = Math.round(frames * 1000 / (now - last));

                frames = 0;
                last = now;

                if (box) box.textContent = fps + " FPS" + (lite ? " | lite" : "");

                // Abaikan intro; aktifkan mode ringan kalau drop terasa saat halaman dipakai.
                if (liteParam === null && !lite && now - start > 2500) {

                    if (document.hidden) {
                        bad = 0;
                    } else if (fps < 50) {
                        if (++bad >= 2) setLite(true);
                    } else {
                        bad = 0;
                    }

                }

            }

            const stillWatching =
                box || (liteParam === null && !lite && !document.hidden && now < activeUntil);

            if (stillWatching) {
                requestAnimationFrame(tick);
            } else {
                watchRunning = false;
            }

        };

        const watchDuringActivity = () => {

            if (liteParam !== null || lite || document.hidden) return;

            activeUntil = performance.now() + 4000;

            if (!watchRunning) {
                watchRunning = true;
                last = performance.now();
                frames = 0;
                requestAnimationFrame(tick);
            }

        };

        if (box || (liteParam === null && !lite)) {
            watchRunning = true;
            requestAnimationFrame(tick);
        }

        // Periksa FPS saat ada interaksi, bukan menjalankan loop monitor terus-menerus.
        ["scroll", "wheel", "pointermove", "keydown", "touchstart"].forEach(eventName => {
            window.addEventListener(eventName, watchDuringActivity, { passive: true });
        });

        document.addEventListener("visibilitychange", () => {
            if (!document.hidden) watchDuringActivity();
        });

    })();
    const canHover = window.matchMedia("(hover: hover)").matches;

    // Scroll anchor dihandle JS (easing sendiri), bukan bawaan browser
    document.documentElement.style.scrollBehavior = "auto";


    /* =====================================
       WHATSAPP
    ===================================== */

    const WA_NUMBER = "6283184140131";

    const waLink = (text = "Halo Admin, Saya ingin order Jasa Joki Rank") =>
        `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

    const openInNewTab = el => {
        el.target = "_blank";
        el.rel = "noopener noreferrer";
    };

    // Tombol "Pesan Sekarang" -> chat WA bawa nama paketnya
    document.querySelectorAll('.button[href="#"]').forEach(button => {

        const title = button
            .closest(".card")
            ?.querySelector("h3")
            ?.textContent.trim();

        button.href = waLink(
            title ? `Halo Admin, Saya ingin order ${title}` : undefined
        );

        openInNewTab(button);

    });

    const wa = document.querySelector(".whatsapp");

    if (wa) {
        wa.href = waLink();
        openInNewTab(wa);
    }


    /* =====================================
       NAVBAR: shadow, progress bar,
       pill yang geser ke menu aktif
    ===================================== */

    const navbar = document.querySelector("nav");
    const navList = navbar.querySelector("ul");

    const progress = document.createElement("div");
    progress.className = "scroll-progress";
    document.body.append(progress);

    const pill = document.createElement("span");
    pill.className = "nav-pill";
    navList.prepend(pill);

    // Pasangan link <-> section dibaca dari href, jadi nggak perlu daftar id manual
    const items = [...navbar.querySelectorAll('a[href^="#"]')]
        .map(link => ({
            link,
            section: document.querySelector(link.hash)
        }))
        .filter(item => item.section);

    let activeItem = null;
    let autoScrolling = false; // true selama scroll hasil klik menu

    function movePill(link) {

        pill.style.width = link.offsetWidth + "px";
        pill.style.transform = `translateX(${link.offsetLeft}px)`;

    }

    function setActive(item) {

        if (!item || item === activeItem) return;

        activeItem = item;

        items.forEach(i => {
            i.link.classList.toggle("active", i === item);
        });

        movePill(item.link);

    }

    function updateActiveMenu() {

        if (!items.length || autoScrolling) return;

        let current = items[0];

        const scrollPosition = window.scrollY + 180;

        items.forEach(item => {

            if (scrollPosition >= item.section.offsetTop) {
                current = item;
            }

        });

        // Mentok bawah (footer) -> tetap tandai menu terakhir
        const atBottom =
            window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 10;

        if (atBottom) current = items[items.length - 1];

        setActive(current);

    }

    let ticking = false;

    function onScroll() {

        if (ticking) return;

        ticking = true;

        requestAnimationFrame(() => {

            const y = window.scrollY;
            const max = document.documentElement.scrollHeight - window.innerHeight;

            navbar.classList.toggle("scrolled", y > 40);

            progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;

            updateActiveMenu();

            ticking = false;

        });

    }

    window.addEventListener("scroll", onScroll, { passive: true });

    window.addEventListener("resize", () => {

        if (activeItem) movePill(activeItem.link);

    });

    function initNav() {

        updateActiveMenu();
        onScroll();

        // Posisi awal pill tanpa animasi, baru aktifkan transisi
        if (activeItem) movePill(activeItem.link);

        requestAnimationFrame(() => pill.classList.add("ready"));

    }

    // Tunggu font kebaca biar lebar link akurat
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(initNav);
    } else {
        window.addEventListener("load", initNav);
    }


    /* =====================================
       REVEAL SAAT SCROLL
       (.reveal + .visible diatur di CSS)
    ===================================== */

    const revealTargets = document.querySelectorAll(
        ".reveal, .section-head, .stat, footer .glass"
    );

    revealTargets.forEach(el => el.classList.add("reveal"));

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(entries => {

            // Elemen yang muncul barengan dikasih jeda berurutan
            entries
                .filter(entry => entry.isIntersecting)
                .forEach((entry, i) => {

                    entry.target.style.setProperty("--d", `${Math.min(i, 5) * 0.1}s`);
                    entry.target.classList.add("visible");

                    revealObserver.unobserve(entry.target);

                });

        }, {
            threshold: .15,
            rootMargin: "0px 0px -6% 0px"
        });

        revealTargets.forEach(el => revealObserver.observe(el));

    } else {

        revealTargets.forEach(el => el.classList.add("visible"));

    }


    /* =====================================
       COUNTER ANGKA STATISTIK
       (cuma yang formatnya 123, 123+, 99%)
    ===================================== */

    const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

    function runCounter(el, target, suffix) {

        const duration = 1800;
        const start = performance.now();

        const frame = now => {

            const t = Math.min((now - start) / duration, 1);

            el.textContent =
                Math.round(target * easeOutCubic(t)).toLocaleString("id-ID") + suffix;

            if (t < 1) requestAnimationFrame(frame);

        };

        requestAnimationFrame(frame);

    }

    const counters = new Map();

    document.querySelectorAll(".stat h2").forEach(el => {

        const match = el.textContent.trim().match(/^(\d+)([+%]?)$/);

        if (!match) return; // "24/7" dan "5★" dibiarin apa adanya

        counters.set(el, {
            target: parseInt(match[1], 10),
            suffix: match[2]
        });

        // Mulai dari 0 supaya nggak "loncat" dari angka akhir
        if (!reduceMotion) el.textContent = "0" + match[2];

    });

    if (!reduceMotion && "IntersectionObserver" in window) {

        const counterObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                const { target, suffix } = counters.get(entry.target);

                runCounter(entry.target, target, suffix);

                counterObserver.unobserve(entry.target);

            });

        }, { threshold: .6 });

        counters.forEach((_, el) => counterObserver.observe(el));

    } else {

        counters.forEach(({ target, suffix }, el) => {
            el.textContent = target.toLocaleString("id-ID") + suffix;
        });

    }


    /* =====================================
       SMOOTH SCROLL (klik menu / tombol #)
    ===================================== */

    const easeInOutQuart = t =>
        t < .5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;

    const cancelEvents = ["wheel", "touchstart", "keydown", "mousedown"];
    let scrollRaf = 0;

    function endAutoScroll() {

        cancelAnimationFrame(scrollRaf);
        cancelEvents.forEach(ev => window.removeEventListener(ev, stopAutoScroll));

        autoScrolling = false;

        updateActiveMenu();

    }

    // User scroll sendiri di tengah jalan -> animasi berhenti, nggak rebutan
    function stopAutoScroll() {

        if (autoScrolling) endAutoScroll();

    }

    function smoothScrollTo(targetY, onDone) {

        const maxY = document.documentElement.scrollHeight - window.innerHeight;
        const y = Math.max(0, Math.min(targetY, maxY));
        const startY = window.scrollY;
        const dist = y - startY;

        if (reduceMotion || Math.abs(dist) < 2) {

            window.scrollTo(0, y);
            if (onDone) onDone();
            return;

        }

        if (lite) {

            autoScrolling = true;

            let finished = false;

            const finish = () => {

                if (finished) return;

                finished = true;

                window.removeEventListener("scrollend", finish);
                clearTimeout(fallback);

                autoScrolling = false;
                updateActiveMenu();

                if (onDone) onDone();

            };

            const fallback = setTimeout(finish, 1400);

            window.addEventListener("scrollend", finish);
            window.scrollTo({ top: y, behavior: "smooth" });

            return;

        }

        // Makin jauh makin lama, tapi dibatasi
        const duration = Math.min(1500, Math.max(750, Math.abs(dist) * .7));
        const t0 = performance.now();

        autoScrolling = true;

        cancelEvents.forEach(ev =>
            window.addEventListener(ev, stopAutoScroll, { passive: true })
        );

        const step = now => {

            const t = Math.min((now - t0) / duration, 1);

            window.scrollTo(0, startY + dist * easeInOutQuart(t));

            if (t < 1) {

                scrollRaf = requestAnimationFrame(step);

            } else {

                endAutoScroll();
                if (onDone) onDone();

            }

        };

        scrollRaf = requestAnimationFrame(step);

    }

    // Judul section "nyala" sebentar pas scroll-nya nyampe
    function arrive(target) {

        const el = target.querySelector(".section-head, footer .glass") ||
            (target.matches("footer") ? target.querySelector(".glass") : null);

        if (!el) return;

        el.classList.remove("arrive");
        void el.offsetWidth; // restart animasi
        el.classList.add("arrive");

        setTimeout(() => el.classList.remove("arrive"), 1200);

    }

    document.addEventListener("click", e => {

        const a = e.target.closest('a[href^="#"]');

        if (!a || !a.hash || e.defaultPrevented) return;

        let target = null;

        try {
            target = document.querySelector(a.hash);
        } catch (_) {}

        if (!target) return;

        e.preventDefault();

        const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        const y = target.getBoundingClientRect().top + window.scrollY - offset;

        const item = items.find(i => i.section === target);

        // Pill langsung loncat ke tujuan, nggak nyapu semua menu di jalan
        if (item) setActive(item);

        history.pushState(null, "", a.hash);

        smoothScrollTo(y, () => arrive(target));

    });


    /* =====================================
       JUDUL HERO MUNCUL KATA PER KATA
    ===================================== */

    const heroTitle = document.querySelector(".inti-text h1");

    if (heroTitle && !reduceMotion) {

        const frag = document.createDocumentFragment();
        let i = 0;

        [...heroTitle.childNodes].forEach(node => {

            if (node.nodeType === Node.TEXT_NODE) {

                node.textContent.split(/\s+/).filter(Boolean).forEach(word => {

                    const w = document.createElement("span");
                    w.className = "w";
                    w.style.setProperty("--i", i++);
                    w.textContent = word;

                    frag.append(w, " ");

                });

            } else if (node.nodeType === Node.ELEMENT_NODE) {

                node.classList.add("w");
                node.style.setProperty("--i", i++);

                frag.append(node, " ");

            }

        });

        heroTitle.replaceChildren(frag);

    }


    /* =====================================
       FITUR DI CARD MUNCUL BERURUTAN
    ===================================== */

    revealTargets.forEach(el => {

        el.querySelectorAll(".feature").forEach((f, idx) => {
            f.style.setProperty("--i", idx);
        });

    });


    /* =====================================
       PARTIKEL MELAYANG
    ===================================== */

    if (!reduceMotion) {

        const wrap = document.createElement("div");
        wrap.className = "particles";

        const rand = (min, max) => min + Math.random() * (max - min);

        for (let n = 0; n < 18; n++) {

            const p = document.createElement("span");
            const dur = rand(14, 28);

            p.style.left = rand(0, 100) + "%";
            p.style.width = p.style.height = rand(2, 5) + "px";
            p.style.setProperty("--dur", dur + "s");
            p.style.setProperty("--delay", -rand(0, dur) + "s"); // mulai di posisi acak
            p.style.setProperty("--dx", rand(-60, 60) + "px");
            p.style.setProperty("--o", rand(.3, .8).toFixed(2));

            wrap.append(p);

        }

        document.body.prepend(wrap);

    }


    /* =====================================
       INTERAKSI KURSOR (desktop aja)
       glow ngikutin mouse, orb parallax,
       tilt 3D di card, tombol magnetik

       Catatan performa: loop animasi cuma
       jalan pas mouse gerak, dan update
       card di-throttle 1x per frame.
    ===================================== */

    if (canHover && !reduceMotion) {

        const glow = document.createElement("div");
        glow.className = "cursor-glow";
        document.body.append(glow);

        const orbGlass = document.querySelector(".orb-glass");

        let mx = window.innerWidth / 2;
        let my = window.innerHeight / 2;
        let gx = mx, gy = my;
        let ox = 0, oy = 0;
        let running = false;

        // Naik tiap scroll -> rect card yang di-cache dianggap basi
        let scrollVersion = 0;
        window.addEventListener("scroll", () => scrollVersion++, { passive: true });

        const loop = () => {

            const tx = (mx / window.innerWidth - .5) * 28;
            const ty = (my / window.innerHeight - .5) * 28;

            // lerp: nyusul pelan, bukan loncat
            gx += (mx - gx) * .12;
            gy += (my - gy) * .12;
            ox += (tx - ox) * .08;
            oy += (ty - oy) * .08;

            glow.style.transform =
                `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0) translate(-50%, -50%)`;

            if (orbGlass) {
                orbGlass.style.translate = `${ox.toFixed(2)}px ${oy.toFixed(2)}px`;
            }

            const moving =
                Math.abs(mx - gx) > .3 || Math.abs(my - gy) > .3 ||
                Math.abs(tx - ox) > .05 || Math.abs(ty - oy) > .05;

            if (moving) {
                requestAnimationFrame(loop);
            } else {
                running = false; // diem = nggak ngabisin CPU
            }

        };

        const kick = () => {

            if (running) return;

            running = true;
            requestAnimationFrame(loop);

        };

        window.addEventListener("pointermove", e => {

            if (lite) return;

            mx = e.clientX;
            my = e.clientY;

            glow.classList.add("on");

            kick();

        }, { passive: true });

        document.addEventListener("pointerleave", () => glow.classList.remove("on"));


        // Cahaya + tilt 3D di card
        document.querySelectorAll(".card, .tier-card, .stat").forEach(el => {

            let rect = null;
            let rectVersion = -1;
            let pending = false;
            let lastX = 0, lastY = 0;

            const apply = () => {

                pending = false;

                // Rect di-cache: kalau dibaca terus pas card miring,
                // posisinya geser dikit dan bikin gerakan getar
                if (!rect || rectVersion !== scrollVersion) {
                    rect = el.getBoundingClientRect();
                    rectVersion = scrollVersion;
                }

                const px = (lastX - rect.left) / rect.width;
                const py = (lastY - rect.top) / rect.height;

                el.style.setProperty("--mx", `${(lastX - rect.left).toFixed(0)}px`);
                el.style.setProperty("--my", `${(lastY - rect.top).toFixed(0)}px`);
                el.style.setProperty("--ry", `${((px - .5) * 8).toFixed(2)}deg`);
                el.style.setProperty("--rx", `${((.5 - py) * 8).toFixed(2)}deg`);

            };

            el.addEventListener("pointermove", e => {

                if (lite) return;

                lastX = e.clientX;
                lastY = e.clientY;

                if (pending) return;

                pending = true;
                requestAnimationFrame(apply);

            }, { passive: true });

            el.addEventListener("pointerleave", () => {

                rect = null;

                el.style.removeProperty("--rx");
                el.style.removeProperty("--ry");

            });

        });


        // Tombol ketarik dikit ke arah kursor
        document.querySelectorAll(".button").forEach(btn => {

            btn.addEventListener("pointermove", e => {

                const r = btn.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);

                btn.style.translate = `${dx * .18}px ${dy * .25}px`;

            }, { passive: true });

            btn.addEventListener("pointerleave", () => {
                btn.style.translate = "";
            });

        });

    }

})();
