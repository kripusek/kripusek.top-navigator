// kripusek.top shared script: hit counter, festive UI, PL/EN switcher, snow pad & lightbox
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

    // 3. Festive Lights Toggle
    const lightsBtn = document.getElementById('lights-toggle');
    let lightsOn = localStorage.getItem('krip_lights') !== 'off';
    function applyLights(next) {
        lightsOn = next;
        document.documentElement.setAttribute('data-lights', lightsOn ? 'on' : 'off');
        localStorage.setItem('krip_lights', lightsOn ? 'on' : 'off');
        if (lightsBtn) lightsBtn.classList.toggle('active', lightsOn);
    }
    applyLights(lightsOn);
    if (lightsBtn) {
        lightsBtn.addEventListener('click', () => applyLights(!lightsOn));
    }

    // 4. Gentle Snowfall Background (always position:fixed inline so it never shifts layout)
    const snowBtn = document.getElementById('snow-toggle');
    const bgCanvas = document.getElementById('bg-snow');
    let snowOn = localStorage.getItem('krip_bgsnow') !== 'off';
    if (bgCanvas) {
        const sctx = bgCanvas.getContext('2d');
        let sw = 0, sh = 0;
        const flakes = Array.from({ length: 42 }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            r: Math.random() * 2 + 1.2,
            vy: Math.random() * 0.75 + 0.35,
            vx: (Math.random() - 0.5) * 0.3
        }));

        function resizeSnow() {
            sw = bgCanvas.width = window.innerWidth;
            sh = bgCanvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resizeSnow);
        resizeSnow();

        function updateSnowUi() {
            if (snowBtn) snowBtn.classList.toggle('active', snowOn);
            if (!snowOn) sctx.clearRect(0, 0, sw, sh);
        }
        updateSnowUi();

        if (snowBtn) {
            snowBtn.addEventListener('click', () => {
                snowOn = !snowOn;
                localStorage.setItem('krip_bgsnow', snowOn ? 'on' : 'off');
                updateSnowUi();
            });
        }

        function snowTick() {
            if (snowOn) {
                sctx.clearRect(0, 0, sw, sh);
                sctx.fillStyle = theme === 'dark' ? 'rgba(226, 232, 240, 0.45)' : 'rgba(100, 140, 190, 0.38)';
                for (const f of flakes) {
                    f.y += f.vy;
                    f.x += f.vx;
                    if (f.y > sh) { f.y = -4; f.x = Math.random() * sw; }
                    if (f.x > sw) f.x = 0;
                    if (f.x < 0) f.x = sw;
                    sctx.beginPath();
                    sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    sctx.fill();
                }
            }
            requestAnimationFrame(snowTick);
        }
        snowTick();
    }

    // 5. Optional 8-bit Jingle Bells chime (only on click)
    const jingleBtn = document.getElementById('jingle-btn');
    if (jingleBtn) {
        let playing = false;
        jingleBtn.addEventListener('click', () => {
            if (playing) return;
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            playing = true;
            jingleBtn.classList.add('active');
            const ctx = new AudioCtx();
            const notes = [
                [659.25, 0.16], [659.25, 0.16], [659.25, 0.32],
                [659.25, 0.16], [659.25, 0.16], [659.25, 0.32],
                [659.25, 0.16], [783.99, 0.16], [523.25, 0.22], [587.33, 0.12], [659.25, 0.48]
            ];
            let t = ctx.currentTime + 0.03;
            notes.forEach(([freq, dur]) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, t);
                gain.gain.setValueAtTime(0.08, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(t);
                osc.stop(t + dur * 0.92);
                t += dur;
            });
            setTimeout(() => {
                playing = false;
                jingleBtn.classList.remove('active');
                ctx.close();
            }, 2800);
        });
    }

    // 6. Christmas Countdown Helper
    function getXmasText(lang) {
        const now = new Date();
        const year = now.getFullYear();
        const today = new Date(year, now.getMonth(), now.getDate());
        let target = new Date(year, 11, 24);
        if (today > new Date(year, 11, 26)) {
            target = new Date(year + 1, 11, 24);
        }
        const diffDays = Math.round((target - today) / 86400000);
        if (diffDays <= 0 && today.getMonth() === 11 && today.getDate() <= 26) {
            return lang === 'pl' ? '🎄 Wesołych Świąt!' : '🎄 Merry Christmas!';
        }
        if (lang === 'pl') {
            const word = diffDays === 1 ? 'dzień' : 'dni';
            return `🎄 Do Wigilii: ${diffDays} ${word}`;
        }
        const wordEn = diffDays === 1 ? 'day' : 'days';
        return `🎄 Christmas Eve in ${diffDays} ${wordEn}`;
    }

    // 7. PL / EN Language Switcher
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
            home_tag: 'edycja zimowa 2026',
            home_intro: 'Cześć! To jest kripusek.top — moje miejsce w sieci. Cały pomysł i pierwszy napis powstał w śniegu na boisku.',
            snow_caption: 'kliknij, żeby powiększyć zdjęcie',
            card_hw_desc: 'Krip-pad, ploter z Endera, PCB i elektronika.',
            card_blog_desc: 'Notatki, devlogi i wpisy ze Stardance.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus i inne.',
            card_other_title: 'Inne',
            card_other_desc: 'CS2 autoexec, ściągawka git, prezentacje.',
            school_title: 'szkoła',
            school_tag: 'narwik.edu.pl',
            school_text: 'Link do strony mojej szkoły — narwik.edu.pl. Działa tu też nasz Narwik Hack Club.',
            school_btn: 'narwik.edu.pl ↗',
            snowpad_title: 'świąteczne rysowanie w śniegu',
            snowpad_tag: 'mini zabawa',
            snowpad_hint: 'Kliknij i przeciągnij po śniegu albo postaw bombkę/choinkę.',
            snowpad_clear: 'wyczyść śnieg',
            snowpad_save: 'zapisz PNG',
            stamp_snow: '❄️ Ślad',
            stamp_red: '🔴 Bombka',
            stamp_tree: '🌲 Choinka',
            stamp_star: '⭐ Gwiazdka',
            logbook_title: 'logbook',
            logbook_tag: 'dziennik zmian',
            log_1: 'Świąteczna aktualizacja: odliczanie do Wigilii, lampki, dżingiel, stemple w śniegu i powiększanie zdjęcia.',
            log_2: 'Pierwsza wersja kripusek.top napisana w śniegu + pierwszy wpis na blogu.',
            log_3: 'Zbudowałem Krip-pad (własny hackpad do osu!mania) podczas Hack Club Stardance.',
            gb_title: 'księga gości',
            gb_tag: 'srvcs2',
            gb_desc: 'Zostaw świąteczne życzenia albo ślad w publicznej księdze gości — bez logowania.',
            gb_name_ph: 'twój nick / imię',
            gb_msg_ph: 'napisz coś (max 280 znaków)...',
            gb_submit: 'wpisz się',
            gb_loading: 'Ładowanie księgi gości...',
            gb_empty: 'Brak wpisów — bądź pierwszy!',
            gb_sending: 'Wysyłanie...',
            gb_sent: 'Wpis dodany!',
            gb_net_err: 'Nie udało się połączyć z guestbook.kripusek.top',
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
            home_tag: 'winter edition 2026',
            home_intro: 'Hi! Welcome to kripusek.top — my corner of the internet. The whole idea started in the snow.',
            snow_caption: 'click to view full photo',
            card_hw_desc: 'Krip-pad, Ender plotter, PCBs & electronics.',
            card_blog_desc: 'Notes, devlogs & Stardance entries.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus & more.',
            card_other_title: 'Other',
            card_other_desc: 'CS2 autoexec, git cheatsheet, presentations.',
            school_title: 'school',
            school_tag: 'narwik.edu.pl',
            school_text: 'Check out my school website — narwik.edu.pl. We also run Narwik Hack Club there.',
            school_btn: 'narwik.edu.pl ↗',
            snowpad_title: 'festive snow drawing',
            snowpad_tag: 'mini toy',
            snowpad_hint: 'Click and drag in the snow, or drop baubles & trees.',
            snowpad_clear: 'reset snow',
            snowpad_save: 'save PNG',
            stamp_snow: '❄️ Footstep',
            stamp_red: '🔴 Bauble',
            stamp_tree: '🌲 Tree',
            stamp_star: '⭐ Star',
            logbook_title: 'logbook',
            logbook_tag: 'ship log',
            log_1: 'Holiday update: Christmas countdown, fairy lights, 8-bit chime, snow stamps & photo zoom.',
            log_2: 'First version of kripusek.top written in the snow + first blog post.',
            log_3: 'Built Krip-pad (custom osu!mania hackpad) during Hack Club Stardance.',
            gb_title: 'guestbook',
            gb_tag: 'srvcs2',
            gb_desc: 'Leave holiday wishes or a quick note in the guestbook — no login needed.',
            gb_name_ph: 'your name / nick',
            gb_msg_ph: 'write something (max 280 chars)...',
            gb_submit: 'sign guestbook',
            gb_loading: 'Loading guestbook...',
            gb_empty: 'No entries yet — be the first!',
            gb_sending: 'Sending...',
            gb_sent: 'Signed!',
            gb_net_err: 'Could not reach guestbook.kripusek.top',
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

    window.kripGetText = function (key) {
        const lang = localStorage.getItem('krip_lang') || 'pl';
        return (translations[lang] && translations[lang][key]) || key;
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

        const xmasEl = document.getElementById('xmas-countdown');
        if (xmasEl) xmasEl.textContent = getXmasText(lang);
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => applyLang(btn.dataset.lang));
    });

    const savedLang = localStorage.getItem('krip_lang') || 'pl';
    applyLang(savedLang);

    // 8. Photo Lightbox
    const trigger = document.getElementById('snow-photo-trigger');
    const lightbox = document.getElementById('lightbox');
    if (trigger && lightbox) {
        trigger.addEventListener('click', () => lightbox.classList.add('open'));
        lightbox.addEventListener('click', () => lightbox.classList.remove('open'));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') lightbox.classList.remove('open');
        });
    }

    // 9. Festive Snow Drawing Pad with stamps & PNG export
    const pad = document.getElementById('snow-pad');
    if (pad) {
        const pctx = pad.getContext('2d');
        const cell = 6;
        let drawing = false;
        let brush = 'snow';

        function clearPad() {
            pctx.fillStyle = '#eef4fa';
            pctx.fillRect(0, 0, pad.width, pad.height);
            pctx.fillStyle = '#b6c8dc';
            pctx.font = 'bold 14px Courier New, monospace';
            pctx.fillText('KRIPUSEK.TOP ❄️', 16, 26);
        }
        clearPad();

        document.querySelectorAll('.stamp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                brush = btn.dataset.stamp;
                document.querySelectorAll('.stamp-btn').forEach(b => b.classList.toggle('active', b === btn));
            });
        });

        function drawAt(ev, isDown) {
            const rect = pad.getBoundingClientRect();
            const scaleX = pad.width / rect.width;
            const scaleY = pad.height / rect.height;
            const px = (ev.clientX - rect.left) * scaleX;
            const py = (ev.clientY - rect.top) * scaleY;

            if (brush === 'snow') {
                const x = Math.floor(px / cell) * cell;
                const y = Math.floor(py / cell) * cell;
                pctx.fillStyle = '#94adc8';
                pctx.fillRect(x, y, cell, cell);
                pctx.fillStyle = '#6b85a3';
                pctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            } else if (isDown) {
                pctx.font = '20px sans-serif';
                pctx.textAlign = 'center';
                pctx.textBaseline = 'middle';
                const icon = brush === 'red' ? '🔴' : brush === 'tree' ? '🎄' : '⭐';
                pctx.fillText(icon, px, py);
                pctx.textAlign = 'left';
                pctx.textBaseline = 'alphabetic';
            }
        }

        pad.addEventListener('pointerdown', (e) => { drawing = true; pad.setPointerCapture(e.pointerId); drawAt(e, true); });
        pad.addEventListener('pointermove', (e) => { if (drawing && brush === 'snow') drawAt(e, false); });
        pad.addEventListener('pointerup', () => { drawing = false; });
        pad.addEventListener('pointercancel', () => { drawing = false; });

        const clearBtn = document.getElementById('snow-pad-clear');
        if (clearBtn) clearBtn.addEventListener('click', clearPad);

        const saveBtn = document.getElementById('snow-pad-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const a = document.createElement('a');
                a.download = 'kripusek-snow.png';
                a.href = pad.toDataURL('image/png');
                a.click();
            });
        }
    }
})();
