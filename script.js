(() => {

    "use strict";

    // Helper animasi bareng (spring, rolling number, dll) ada di motion.js
    const M = window.Motion;

    const root = document.documentElement;
    const params = new URLSearchParams(location.search);

    // Kartu/tombol pakai transform yang digerakkan spring (lihat CSS .springy)
    root.classList.add("springy");

    // Reduced motion: lihat motion.js + motion.css
    //   ?motion=on  -> paksa animasi nyala (walau OS set "reduce motion")
    //   ?motion=off -> paksa animasi dikurangi
    //   atau pakai tombol "Kurangi animasi" di footer


    /* =====================================
       MODE LITE (otomatis kalau FPS jelek)
       ?lite=on  -> paksa nyala
       ?lite=off -> paksa mati
       ?fps=on   -> tampilkan counter FPS
    ===================================== */

    const liteParam = params.get("lite");

    let lite = false;

    function setLite(on) {

        lite = on;
        root.classList.toggle("lite", on);

        if (on) {
            document.querySelectorAll(".card, .tier-card, .stat").forEach(el => {
                el.style.removeProperty("--rx");
                el.style.removeProperty("--ry");
                el.style.removeProperty("--lift");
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

    const WA_LINK = "https://wa.me/message/SXNUMIQEDR6JE1?src=qr";

    const waLink = () => WA_LINK;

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
       REVEAL SAAT SCROLL + STAGGER
       Delay dihitung dari kolom di grid, jadi
       satu baris muncul kiri -> kanan
       (.reveal + .visible diatur di CSS)
    ===================================== */

    const revealTargets = document.querySelectorAll(
        ".reveal, .section-head, .stat, footer .glass"
    );

    revealTargets.forEach(el => el.classList.add("reveal"));

    function columnDelay(el) {

        const siblings = [...el.parentElement.children].filter(c =>
            c.classList.contains("reveal") && !c.hidden
        );

        if (siblings.length < 2) return 0;

        const first = siblings[0];

        const cols = siblings.filter(c =>
            Math.abs(c.offsetTop - first.offsetTop) < 4
        ).length || 1;

        return (siblings.indexOf(el) % cols) * 0.09;

    }

    if ("IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(entries => {

            entries
                .filter(entry => entry.isIntersecting)
                .forEach(entry => {

                    entry.target.style.setProperty("--d", `${columnDelay(entry.target).toFixed(2)}s`);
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
       ROLLING NUMBER (odometer) DI STATISTIK
       Digit berputar dari 0 ke angka akhir,
       digit lain ("/", "★", "+", "%") diam.
    ===================================== */

    const rollers = new Map();

    document.querySelectorAll(".stat h2").forEach(el => {

        const raw = el.textContent.trim();
        const plain = raw.match(/^(\d+)([+%]?)$/);

        const finalText = plain
            ? Number(plain[1]).toLocaleString("id-ID") + plain[2]
            : raw;

        const roller = M.roll(el);

        // Mulai dari struktur yang sama tapi semua digit 0
        // (kalau animasi dikurangi, langsung tampil angka akhir)
        roller.set(
            M.reduced ? finalText : finalText.replace(/\d/g, "0"),
            { instant: true }
        );

        rollers.set(el, { roller, finalText });

    });

    if ("IntersectionObserver" in window) {

        const rollObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (!entry.isIntersecting) return;

                const { roller, finalText } = rollers.get(entry.target);

                roller.set(finalText);

                rollObserver.unobserve(entry.target);

            });

        }, { threshold: .6 });

        rollers.forEach((_, el) => rollObserver.observe(el));

    } else {

        rollers.forEach(({ roller, finalText }) => roller.set(finalText, { instant: true }));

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

        if (M.reduced || Math.abs(dist) < 2) {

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
       (kalau animasi dikurangi, CSS yang
       matiin animasinya, teks tetap tampil)
    ===================================== */

    const heroTitle = document.querySelector(".inti-text h1");

    if (heroTitle) {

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
       (disembunyikan CSS kalau animasi dikurangi)
    ===================================== */

    {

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
       Semua pakai SPRING (fisika pegas):
       glow ngikutin mouse, orb parallax,
       kartu miring + terangkat, tombol magnetik.
       Loop berhenti sendiri kalau semua diam.
    ===================================== */

    if (canHover) {

        const glow = document.createElement("div");
        glow.className = "cursor-glow";
        document.body.append(glow);

        const orbGlass = document.querySelector(".orb-glass");

        let seen = false;

        const glowSpring = M.spring(
            [window.innerWidth / 2, window.innerHeight / 2],
            { stiffness: 140, damping: 21 },
            ([x, y]) => {
                glow.style.transform =
                    `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
            }
        );

        const orbSpring = M.spring(
            [0, 0],
            { stiffness: 70, damping: 13 },
            ([x, y]) => {
                if (orbGlass) orbGlass.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
            }
        );

        // Naik tiap scroll -> rect card yang di-cache dianggap basi
        let scrollVersion = 0;
        window.addEventListener("scroll", () => scrollVersion++, { passive: true });

        window.addEventListener("pointermove", e => {

            if (lite || M.reduced) return;

            glow.classList.add("on");

            if (!seen) {
                seen = true;
                glowSpring.snap([e.clientX, e.clientY]);
            }

            glowSpring.to([e.clientX, e.clientY]);

            orbSpring.to([
                (e.clientX / window.innerWidth - .5) * 28,
                (e.clientY / window.innerHeight - .5) * 28
            ]);

        }, { passive: true });

        document.addEventListener("pointerleave", () => glow.classList.remove("on"));


        // Cahaya + tilt 3D + lift di card
        document.querySelectorAll(".card, .tier-card, .stat").forEach(el => {

            let rect = null;
            let rectVersion = -1;
            let pending = false;
            let lastX = 0, lastY = 0;

            const tilt = M.spring(
                [0, 0, 0],
                { stiffness: 240, damping: 18 },
                ([rx, ry, lift]) => {
                    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
                    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
                    el.style.setProperty("--lift", `${lift.toFixed(2)}px`);
                }
            );

            const aim = () => {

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

                tilt.to([(.5 - py) * 8, (px - .5) * 8, -8]);

            };

            el.addEventListener("pointermove", e => {

                if (lite || M.reduced) return;

                lastX = e.clientX;
                lastY = e.clientY;

                if (pending) return;

                pending = true;
                requestAnimationFrame(aim);

            }, { passive: true });

            el.addEventListener("pointerleave", () => {

                rect = null;

                tilt.to([0, 0, 0]); // balik pelan, sedikit mantul

            });

        });


        // Tombol ketarik dikit ke arah kursor, lepas -> mantul balik
        document.querySelectorAll(".button").forEach(btn => {

            const pull = M.spring(
                [0, 0],
                { stiffness: 300, damping: 17 },
                ([x, y]) => {
                    btn.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
                }
            );

            btn.addEventListener("pointermove", e => {

                if (lite || M.reduced) return;

                const r = btn.getBoundingClientRect();
                const dx = e.clientX - (r.left + r.width / 2);
                const dy = e.clientY - (r.top + r.height / 2);

                pull.to([dx * .18, dy * .25]);

            }, { passive: true });

            btn.addEventListener("pointerleave", () => pull.to([0, 0]));

        });

    }


    /* =====================================
       ORB: EMBLEM BERUBAH BENTUK (MORPH)
       Bentuk = 64 titik radius. Ganti rank ->
       tiap titik ditarik spring ke radius
       barunya, jadi bentuknya mulur + mantul.
       Auto ganti tiap ±3.4 dtk (berhenti kalau
       animasi dikurangi, tab disembunyikan,
       orb di luar layar, atau lagi di-hover).
       Klik / Enter / Spasi = ganti manual.
    ===================================== */

    (function orbMorph() {

        const orbWrap = document.querySelector(".orb-wrap");
        const path = document.querySelector(".rank-emblem path");
        const rankName = document.querySelector(".rank-name");

        if (!orbWrap || !path || !rankName) return;

        const N = 64;
        const R = 28;

        const ranks = [
            { name: "Epic",     k: 4, a: .40, p: 1.6 },
            { name: "Legend",   k: 5, a: .40, p: 2.0 },
            { name: "Mythic",   k: 6, a: .44, p: 2.6 },
            { name: "Immortal", k: 8, a: .50, p: 3.2 }
        ];

        // radius tiap titik: bintang dengan k ujung, ujung pertama ke atas
        const radii = rank => Array.from({ length: N }, (_, i) => {

            const th = (i / N) * Math.PI * 2;
            const c = Math.abs(Math.cos(rank.k * (th + Math.PI / 2) / 2));

            return R * (1 - rank.a + rank.a * Math.pow(c, rank.p));

        });

        const draw = values => {

            let d = "";

            for (let i = 0; i < N; i++) {

                const th = (i / N) * Math.PI * 2;
                const r = Math.max(values[i], 2); // overshoot spring jangan sampai negatif

                d += (i ? "L" : "M") +
                    (Math.cos(th) * r).toFixed(2) + " " +
                    (Math.sin(th) * r).toFixed(2);

            }

            path.setAttribute("d", d + "Z");

        };

        let index = rankName.textContent.trim() === "Mythic" ? 2 : 2;

        const morph = M.spring(radii(ranks[index]), { stiffness: 90, damping: 11 }, draw);

        morph.snap(radii(ranks[index]));

        const go = next => {

            index = (next + ranks.length) % ranks.length;

            morph.to(radii(ranks[index]));
            M.swapText(rankName, ranks[index].name);

        };

        let hovering = false;
        let visible = true;

        if ("IntersectionObserver" in window) {
            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
            }, { threshold: .3 }).observe(orbWrap);
        }

        setInterval(() => {

            if (M.reduced || document.hidden || !visible || hovering) return;

            go(index + 1);

        }, 3400);

        orbWrap.addEventListener("pointerenter", () => hovering = true);
        orbWrap.addEventListener("pointerleave", () => hovering = false);
        orbWrap.addEventListener("focus", () => hovering = true);
        orbWrap.addEventListener("blur", () => hovering = false);

        orbWrap.addEventListener("click", () => go(index + 1));

        orbWrap.addEventListener("keydown", e => {

            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                go(index + 1);
            }

        });

    })();


    /* =====================================
       FILTER HARGA
       - chip aktif = indikator yang GESER
         (shared element)
       - kartu yang nggak cocok KELUAR dulu
         (exit animation)
       - kartu yang tersisa PINDAH posisi
         dengan spring (layout animation / FLIP)
       - kartu yang masuk muncul berurutan
         (stagger), tinggi grid ikut dianimasikan
    ===================================== */

    (function priceFilter() {

        const grid = document.querySelector(".price-grid");
        const box = document.querySelector(".filter");
        const indicatorEl = document.querySelector(".chip-ind");
        const chips = [...document.querySelectorAll(".chip")];
        const status = document.querySelector("#filter-status");

        if (!grid || !box || !indicatorEl || !chips.length) return;

        const cards = [...grid.children];
        const indicator = M.indicator(box, indicatorEl);

        const activeChip = () => chips.find(c => c.getAttribute("aria-pressed") === "true");

        indicator.to(activeChip(), { instant: true });

        let current = "all";
        let pending = null;
        let busy = false;

        async function run(key) {

            const keep = c => key === "all" || c.dataset.group === key;

            const shown = cards.filter(c => !c.hidden);
            const leaving = shown.filter(c => !keep(c));
            const entering = cards.filter(c => c.hidden && keep(c));

            const animate = !M.reduced;

            // posisi layout (offset* nggak kena transform tilt)
            const before = new Map(shown.map(c => [c, { x: c.offsetLeft, y: c.offsetTop }]));
            const heightBefore = grid.offsetHeight;

            // 1) EXIT
            if (animate && leaving.length) {

                await Promise.all(leaving.map((c, i) =>
                    c.animate([
                        { opacity: 1, transform: "none" },
                        { opacity: 0, transform: "scale(.9) translateY(12px)" }
                    ], {
                        duration: M.dur(240),
                        delay: i * 45,
                        easing: "ease-in",
                        fill: "forwards"
                    }).finished.catch(() => {})
                ));

            }

            // 2) ubah isi grid
            leaving.forEach(c => {
                c.getAnimations().forEach(a => a.cancel());
                c.hidden = true;
            });

            entering.forEach(c => {
                c.hidden = false;
            });

            cards.forEach(c => c.classList.add("visible"));

            const heightAfter = grid.offsetHeight;

            // 3) LAYOUT (FLIP): kartu yang tersisa meluncur ke posisi baru
            if (animate) {

                shown.filter(c => !c.hidden).forEach(c => {

                    const from = before.get(c);
                    const dx = from.x - c.offsetLeft;
                    const dy = from.y - c.offsetTop;

                    if (!dx && !dy) return;

                    c.animate([
                        { transform: `translate(${dx}px, ${dy}px)` },
                        { transform: "none" }
                    ], { duration: M.dur(700), easing: M.ease.spring });

                });

                // 4) ENTER + STAGGER
                entering.forEach((c, i) => {

                    c.animate([
                        { opacity: 0, transform: "scale(.9) translateY(16px)" },
                        { opacity: 1, transform: "none" }
                    ], {
                        duration: M.dur(600),
                        delay: 120 + i * 70,
                        easing: M.ease.spring,
                        fill: "backwards"
                    });

                });

                if (heightBefore !== heightAfter) {

                    grid.animate([
                        { height: heightBefore + "px" },
                        { height: heightAfter + "px" }
                    ], { duration: M.dur(600), easing: M.ease.soft });

                }

            }

            if (status) {
                const count = cards.filter(c => !c.hidden).length;
                status.textContent = `Menampilkan ${count} paket`;
            }

        }

        async function drain() {

            busy = true;

            while (pending !== null) {

                const key = pending;
                pending = null;

                if (key === current) continue;

                await run(key);

                current = key;

            }

            busy = false;

        }

        chips.forEach(chip => {

            chip.addEventListener("click", () => {

                const key = chip.dataset.filter;

                if (chip.getAttribute("aria-pressed") === "true") return;

                chips.forEach(c => c.setAttribute("aria-pressed", String(c === chip)));

                indicator.to(chip);

                pending = key;

                if (!busy) drain();

            });

        });

    })();


    /* =====================================
       SHARED ELEMENT ANTAR HALAMAN
       Klik "Pilih Paket" -> kartu, badge, dan
       harga di kartu itu "terbang" jadi
       ringkasan order di payment.html
       (View Transitions, cuma jalan lewat http/https).
       Nama transisi dipasang pas mau pindah
       halaman aja, supaya nggak dobel.
    ===================================== */

    let pendingCard = null;
    let pendingCta = null;

    document.addEventListener("click", e => {

        const link = e.target.closest('a[href*="payment.html"]');

        pendingCard = link ? link.closest(".tier-card, .tier-immortal") : null;
        pendingCta = link && link.classList.contains("nav-cta") ? link : null;

    });

    window.addEventListener("pageswap", e => {

        if (!e.viewTransition || !(pendingCard || pendingCta)) return;

        const target = new URL(e.activation?.entry?.url || location.href);

        if (!target.pathname.endsWith("payment.html")) return;

        // Kartu paket: kartu + badge + harga. Tombol Bayar di nav: tombolnya morph jadi panel ringkasan.
        const tagged = (pendingCard ? [
            [pendingCard, "pkg-card"],
            [pendingCard.querySelector(".tier-badge"), "pkg-title"],
            [pendingCard.querySelector("h3"), "pkg-total"]
        ] : [
            [pendingCta, "pkg-card"]
        ]).filter(([el]) => el);

        tagged.forEach(([el, name]) => el.style.setProperty("view-transition-name", name));

        e.viewTransition.finished.finally(() => {
            tagged.forEach(([el]) => el.style.removeProperty("view-transition-name"));
        });

    });

})();
