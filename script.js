(() => {

    "use strict";

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover)").matches;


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

        if (!items.length) return;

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
       CAHAYA IKUT KURSOR DI CARD
    ===================================== */

    if (canHover && !reduceMotion) {

        document.querySelectorAll(".card, .tier-card, .stat").forEach(el => {

            el.addEventListener("pointermove", e => {

                const rect = el.getBoundingClientRect();

                el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
                el.style.setProperty("--my", `${e.clientY - rect.top}px`);

            });

        });

    }

})();
