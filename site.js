// kripusek.top shared script: hit counter, theme toggle, PL/EN switcher & snow pad
(function () {
    // 1. Visitor Hit Counter
    const counterEl = document.getElementById('hit-count');
    if (counterEl) {
        const isHome = location.pathname === '/' || location.pathname.endsWith('/index.html');
        const action = isHome ? 'hit' : 'get';
        const endpoints = [
            `https://abacus.jasoncameron.dev/${action}/kripusek.top/visits`,
            `https://countapi.mileshilliard.com/api/v1/${action}/kripusek_top_visits`
        ];

        const localKey = 'krip_local_visits';
        let localCount = parseInt(localStorage.getItem(localKey) || '0', 10) || 0;
        if (isHome) {
            localCount += 1;
            localStorage.setItem(localKey, String(localCount));
        }

        (async function () {
            for (const url of endpoints) {
                try {
                    const res = await fetch(url, { cache: 'no-store' });
                    if (!res.ok) continue;
                    const data = await res.json();
                    if (typeof data.value === 'number') {
                        counterEl.textContent = String(data.value).padStart(6, '0');
                        return;
                    }
                } catch (_) {}
            }
            counterEl.textContent = String(localCount || 1).padStart(6, '0');
        })();
    }

    // 2. Theme Switcher (light / dark)
    const themeBtn = document.getElementById('theme-toggle');
    let theme = localStorage.getItem('krip_theme') || 'light';
    function applyTheme(next) {
        theme = next;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('krip_theme', theme);
        if (themeBtn) themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
    applyTheme(theme);
    if (themeBtn) {
        themeBtn.addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));
    }

    // 3. PL / EN Language Switcher
    const translations = {
        pl: {
            nav_home: '[start]',
            nav_hw: '[hardware]',
            nav_sw: '[software]',
            nav_blog: '[blog]',
            nav_other: '[inne]',
            nav_gh: '[github ↗]',
            visits_label: 'ODWIEDZINY:',
            home_title: 'nawigator',
            home_tag: '2026',
            home_intro: 'Cześć! To jest kripusek.top — moje miejsce w sieci. Cały pomysł i pierwszy napis powstał w śniegu na boisku.',
            snow_caption: 'kripusek.top wydeptane w śniegu',
            card_hw_desc: 'Krip-pad, ploter z Endera, PCB i elektronika.',
            card_blog_desc: 'Notatki, devlogi i wpisy ze Stardance.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus i inne.',
            card_other_desc: 'CS2 autoexec, ściągawka git, prezentacje.',
            school_title: 'szkoła',
            school_tag: 'narwik.edu.pl',
            school_text: 'Link do strony mojej szkoły — narwik.edu.pl. Działa tu też nasz Narwik Hack Club.',
            school_btn: 'narwik.edu.pl ↗',
            snowpad_title: 'rysuj w śniegu',
            snowpad_tag: 'mini zabawa',
            snowpad_hint: 'Kliknij i przeciągnij, żeby coś wydeptać w śniegu.',
            snowpad_clear: 'wyczyść śnieg',
            logbook_title: 'logbook',
            logbook_tag: 'dziennik zmian',
            log_1: 'Odświeżony wygląd, tryb jasny/ciemny, rysowanie w śniegu i przełącznik PL/EN.',
            log_2: 'Pierwsza wersja kripusek.top napisana w śniegu + pierwszy wpis na blogu.',
            log_3: 'Zbudowałem Krip-pad (własny hackpad do osu!mania) podczas Hack Club Stardance.',
            gb_title: 'księga gości',
            gb_tag: 'srvcs2',
            gb_desc: 'Zostaw po sobie ślad w publicznej księdze gości — bez logowania.',
            gb_name_ph: 'twój nick / imię',
            gb_msg_ph: 'napisz coś (max 280 znaków)...',
            gb_submit: 'wpisz się',
            hw_title: 'projekty hardware',
            hw_tag: 'PCB i elektronika',
            hw_krippad: 'Własny hackpad zbudowany do osu!mania podczas Hack Club Stardance.',
            hw_marlin: 'Modyfikacje firmware Marlin zamieniające drukarkę 3D Ender w ploter.',
            hw_config: 'Pliki konfiguracyjne, offsety i ustawienia G-code dla plotera Ender.',
            sw_web_title: 'strony i subdomeny',
            sw_android_title: 'aplikacje na Androida',
            sw_sys_title: 'systemy, AI i boty',
            sw_bio: 'Strona bio zrobiona na wyzwanie Stardance.',
            sw_webos: 'Webowy system operacyjny działający prosto w przeglądarce.',
            sw_nasa: 'Wyszukiwarka Bing ze zdjęciami NASA w tle.',
            sw_dzwonek: 'Mobilny klient Librus Synergia na Androida.',
            sw_natrasie: 'Mapa GPS autobusów i tramwajów w Warszawie na Androida.',
            sw_pelican: 'Natywny panel Pelican na Androida z administracją i zakładkami CS2.',
            sw_odysseus_mob: 'Natywny pilot na telefon do self-hosted workspace AI Odysseus po LAN.',
            sw_odysseus: 'Self-hosted środowisko AI (workspace).',
            sw_scarlett: 'Eksperymentalna warstwa zgodności Direct3D 12 i translator shaderów na Windowsa.',
            sw_slack: 'Bot na Slacka odpowiadający na wiadomości 24/7.',
            sw_kribuntu: 'Własne eksperymenty z Linuksem i dystrybucją.',
            blog_title: 'blog',
            blog_tag: 'wpisy',
            blog_first_desc: 'Pierwszy wpis na blogu — podziękowania dla Stardance ysws i mój hackpad.',
            blog_read: 'Czytaj dalej →',
            other_title: 'inne rzeczy',
            other_tag: 'różne',
            other_cs2: 'Mój config autoexec i bindy do Counter-Strike 2.',
            other_git: 'Oficjalna ściągawka z komend Gita.',
            other_pres: 'Archiwum prezentacji szkolnych i projektowych.',
            other_narwik: 'Strona i aktywności szkolnego klubu Narwik Hack Club.',
            back_home: '← powrót na kripusek.top',
            back_other: '← powrót do inne',
            back_blog: '← powrót na bloga'
        },
        en: {
            nav_home: '[home]',
            nav_hw: '[hardware]',
            nav_sw: '[software]',
            nav_blog: '[blog]',
            nav_other: '[other]',
            nav_gh: '[github ↗]',
            visits_label: 'VISITS:',
            home_title: 'navigator',
            home_tag: '2026',
            home_intro: 'Hi! Welcome to kripusek.top — my corner of the internet. The whole idea started in the snow.',
            snow_caption: 'kripusek.top stomped in the snow',
            card_hw_desc: 'Krip-pad, Ender plotter, PCBs & electronics.',
            card_blog_desc: 'Notes, devlogs & Stardance entries.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus & more.',
            card_other_desc: 'CS2 autoexec, git cheatsheet, presentations.',
            school_title: 'school',
            school_tag: 'narwik.edu.pl',
            school_text: 'Check out my school website — narwik.edu.pl. We also run Narwik Hack Club there.',
            school_btn: 'narwik.edu.pl ↗',
            snowpad_title: 'draw in the snow',
            snowpad_tag: 'mini toy',
            snowpad_hint: 'Click and drag to stomp footprints in the snow.',
            snowpad_clear: 'reset snow',
            logbook_title: 'logbook',
            logbook_tag: 'ship log',
            log_1: 'Fresh look, light/dark mode, snow drawing pad & PL/EN switcher.',
            log_2: 'First version of kripusek.top written in the snow + first blog post.',
            log_3: 'Built Krip-pad (custom osu!mania hackpad) during Hack Club Stardance.',
            gb_title: 'guestbook',
            gb_tag: 'srvcs2',
            gb_desc: 'Leave a note in the public guestbook — no login needed.',
            gb_name_ph: 'your name / nick',
            gb_msg_ph: 'write something (max 280 chars)...',
            gb_submit: 'sign guestbook',
            hw_title: 'hardware projects',
            hw_tag: 'PCBs & electronics',
            hw_krippad: 'Custom hardware hackpad built for osu!mania during Hack Club Stardance.',
            hw_marlin: 'Marlin firmware modifications for turning an Ender 3D printer into a pen plotter.',
            hw_config: 'Configuration files, offsets and G-code setup for the Ender plotter.',
            sw_web_title: 'web & subdomains',
            sw_android_title: 'android apps',
            sw_sys_title: 'systems, AI & bots',
            sw_bio: 'Personal bio site made for the Stardance challenge.',
            sw_webos: 'Web-based desktop OS running right inside the browser.',
            sw_nasa: 'Bing searcher with NASA pictures in the background.',
            sw_dzwonek: 'Mobile Librus Synergia client for Android.',
            sw_natrasie: 'Live GPS map of Warsaw buses and trams on Android.',
            sw_pelican: 'Native Pelican panel for Android with server admin & CS2 tabs.',
            sw_odysseus_mob: 'Native mobile remote for Odysseus self-hosted AI workspace over LAN.',
            sw_odysseus: 'Self-hosted AI workspace.',
            sw_scarlett: 'Experimental Windows Direct3D 12 compatibility layer and shader translator.',
            sw_slack: 'Slack bot that responds to messages 24/7.',
            sw_kribuntu: 'Custom Linux & distro experiments.',
            blog_title: 'blog',
            blog_tag: 'entries',
            blog_first_desc: 'Welcome to my blog — Stardance ysws & my hackpad.',
            blog_read: 'Read more →',
            other_title: 'other stuff',
            other_tag: 'misc',
            other_cs2: 'My Counter-Strike 2 autoexec config & binds.',
            other_git: 'Official Git cheat sheet for quick reference.',
            other_pres: 'School & project presentations archive.',
            other_narwik: 'School Hack Club website & activities.',
            back_home: '← back to kripusek.top',
            back_other: '← back to other',
            back_blog: '← back to blog'
        }
    };

    function applyLang(lang) {
        const dict = translations[lang] || translations.pl;
        document.documentElement.lang = lang;
        localStorage.setItem('krip_lang', lang);

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) el.textContent = dict[key];
        });

        document.querySelectorAll('[data-i18n-ph]').forEach(el => {
            const key = el.getAttribute('data-i18n-ph');
            if (dict[key]) el.setAttribute('placeholder', dict[key]);
        });

        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => applyLang(btn.dataset.lang));
    });

    const savedLang = localStorage.getItem('krip_lang') || 'pl';
    applyLang(savedLang);

    // 4. Mini "Draw in the snow" pixel pad
    const pad = document.getElementById('snow-pad');
    if (pad) {
        const pctx = pad.getContext('2d');
        const cell = 6;
        let drawing = false;

        function clearPad() {
            pctx.fillStyle = '#eef4fa';
            pctx.fillRect(0, 0, pad.width, pad.height);
            pctx.fillStyle = '#b6c8dc';
            pctx.font = 'bold 14px Courier New, monospace';
            pctx.fillText('KRIPUSEK.TOP', 16, 26);
        }
        clearPad();

        function stomp(ev) {
            const rect = pad.getBoundingClientRect();
            const scaleX = pad.width / rect.width;
            const scaleY = pad.height / rect.height;
            const x = Math.floor(((ev.clientX - rect.left) * scaleX) / cell) * cell;
            const y = Math.floor(((ev.clientY - rect.top) * scaleY) / cell) * cell;
            pctx.fillStyle = '#94adc8';
            pctx.fillRect(x, y, cell, cell);
            pctx.fillStyle = '#6b85a3';
            pctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }

        pad.addEventListener('pointerdown', (e) => { drawing = true; pad.setPointerCapture(e.pointerId); stomp(e); });
        pad.addEventListener('pointermove', (e) => { if (drawing) stomp(e); });
        pad.addEventListener('pointerup', () => { drawing = false; });
        pad.addEventListener('pointercancel', () => { drawing = false; });

        const clearBtn = document.getElementById('snow-pad-clear');
        if (clearBtn) clearBtn.addEventListener('click', clearPad);
    }
})();
