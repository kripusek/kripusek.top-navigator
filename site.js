// kripusek.top shared script: hit counter, auto theme, PL/EN switcher, heightmap snow pad & festive toys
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

    // 2. Theme Selector with Browser Auto-Detect
    const themeSelect = document.getElementById('theme-select');
    const mediaQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    let themeMode = localStorage.getItem('krip_theme_mode') || 'auto';
    let resolvedTheme = 'light';

    function resolveTheme(mode) {
        if (mode === 'auto') {
            return (mediaQuery && mediaQuery.matches) ? 'dark' : 'light';
        }
        return mode;
    }

    function applyThemeMode(mode) {
        themeMode = mode;
        localStorage.setItem('krip_theme_mode', mode);
        resolvedTheme = resolveTheme(mode);
        document.documentElement.setAttribute('data-theme', resolvedTheme);
        if (themeSelect) themeSelect.value = mode;
        window.dispatchEvent(new CustomEvent('krip:themechange', {
            detail: { mode: themeMode, theme: resolvedTheme }
        }));
    }

    applyThemeMode(themeMode);
    if (themeSelect) {
        themeSelect.addEventListener('change', () => applyThemeMode(themeSelect.value));
    }
    if (mediaQuery) {
        const onSysChange = () => {
            if (themeMode === 'auto') applyThemeMode('auto');
        };
        if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', onSysChange);
        else if (mediaQuery.addListener) mediaQuery.addListener(onSysChange);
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

    // 4. Gentle Snowfall Background
    const snowBtn = document.getElementById('snow-toggle');
    const bgCanvas = document.getElementById('bg-snow');
    let snowOn = localStorage.getItem('krip_bgsnow') !== 'off';
    if (bgCanvas) {
        const sctx = bgCanvas.getContext('2d');
        let sw = 0, sh = 0;
        const flakes = Array.from({ length: 44 }, () => ({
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
                sctx.fillStyle = resolvedTheme === 'light' ? 'rgba(100, 140, 190, 0.38)' : 'rgba(235, 244, 255, 0.45)';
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

    // 5. Optional 8-bit Jingle Bells chime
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

    // 7. PL / EN Language Switcher (auto-detected from browser on first visit)
    const translations = {
        pl: {
            nav_home: '[start]',
            nav_arcade: '[gry]',
            nav_hw: '[hardware]',
            nav_sw: '[software]',
            nav_blog: '[blog]',
            nav_other: '[inne]',
            nav_gh: '[github ↗]',
            visits_label: 'ODWIEDZINY:',
            theme_auto: '🖥️ Auto',
            theme_light: '☀️ Jasny',
            theme_dark: '🌙 Ciemny',
            theme_xmas: '🎄 Świąteczny',
            home_title: 'nawigator',
            home_tag: 'edycja zimowa 2026',
            home_intro: 'Cześć! To jest kripusek.top — moje miejsce w sieci. Cały pomysł i pierwszy napis powstał w śniegu na boisku.',
            snow_caption: 'kliknij, żeby powiększyć zdjęcie',
            card_hw_desc: 'Krip-pad, ploter z Endera, PCB i elektronika.',
            card_blog_desc: 'Notatki, devlogi i wpisy ze Stardance.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus i inne.',
            card_other_title: 'Inne',
            card_other_desc: 'CS2 autoexec, ściągawka git, prezentacje.',
            snowpad_title: 'symulator rysowania w śniegu',
            snowpad_tag: '3D normal-mapping',
            snowpad_hint: 'Przeciągnij patykiem, przejdź się zostawiając ślady butów albo rzuć śnieżką! Cienie i zwałki śniegu liczą się na żywo.',
            snowpad_dust: '🌨️ Przyprósz',
            snowpad_undo: '↩️ Cofnij',
            snowpad_clear: '🔄 Świeży puch',
            snowpad_save: '💾 Zapisz PNG',
            snowpad_sound: '🔊 Chrup',
            stamp_stick: '✏️ Patyk',
            stamp_boot: '👣 Buty',
            stamp_ball: '❄️ Śnieżka',
            stamp_red: '🔴 Bombka',
            stamp_tree: '🌲 Choinka',
            stamp_star: '⭐ Gwiazdka',
            cocoa_label: '☕ Kubki gorącej czekolady:',
            cocoa_btn: '+1 dolej',
            logbook_title: 'logbook',
            logbook_tag: 'dziennik zmian',
            log_1: 'Realistyczne rysowanie w śniegu 3D (heightmap + cieniowanie), auto-wykrywanie motywu i tryb świąteczny.',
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
            back_home: '← powrót na kripusek.top',
            back_other: '← powrót do inne',
            back_blog: '← powrót na bloga',
            arcade_card_title: 'Zimowy Salon Gier & Clicker',
            arcade_card_tag: 'na żywo multiplayer',
            arcade_card_desc: 'Zagraj w kliker Zimowego Warsztatu albo zmierz się ze znajomymi na żywo: Bitwa na śnieżki, Świąteczne 4 w rzędzie, Świąteczne Memory i Zimowe Kalambury!',
            arcade_card_cta: 'Otwórz salon gier →',
            card_arcade_title: 'Salon Gier',
            card_arcade_desc: 'Clicker + 4 gry multiplayer na żywo.',
            live_presence_title: 'goście na żywo',
            live_status_connecting: 'łączenie...',
            live_status_connected: 'na żywo',
            live_status_offline: 'ponowne łączenie...',
            live_online_one: 'osoba online',
            live_online_few: 'osoby online',
            live_online_many: 'osób online',
            live_nick_label: 'Nick:',
            live_nick_ph: 'twój nick',
            live_mood_label: 'Nastrój:',
            mood_cocoa: '☕ Kakao',
            mood_snow: '❄️ Śnieg',
            mood_arcade: '🎮 Gry',
            mood_coding: '💻 Kod',
            live_wave_label: 'Pomachaj:',
            live_wave_sent: 'pomachał(a):',
            live_no_users: 'Brak innych gości',
            live_you: 'Ty',
            tree_title: 'wspólna choinka na żywo',
            tree_tag: 'sync dla wszystkich',
            tree_hint: 'Wybierz ozdobę i kliknij na choinkę lub matę z prezentami — zobaczą ją wszyscy odwiedzający!',
            tree_count_label: 'Ozdoby:',
            tree_undo_mine: '↩️ Usuń moją ostatnią',
            tree_twinkle_btn: '✨ Rozbłyśnij!',
            tree_twinkle_msg: 'rozświetlił(a) choinkę!',
            tree_placed_by: 'Powiesił(a):',
            orn_red: 'Czerwona bombka',
            orn_gold: 'Złota bombka',
            orn_blue: 'Niebieska bombka',
            orn_star: 'Gwiazdka',
            orn_ribbon: 'Kokardka',
            orn_candle: 'Świeczka',
            orn_gift: 'Prezent',
            orn_snow: 'Płatek śniegu',
            hearth_title: 'kominek i chór dzwonków',
            hearth_tag: 'na żywo + Web Audio',
            hearth_warmth: 'Ciepło ognia:',
            hearth_stokes: 'Podłożeń:',
            hearth_stoke_btn: '🔥 Dorzuć do ognia',
            hearth_cocoa_label: 'Globalne kakao:',
            hearth_cocoa_btn: '☕ Wznieś kakao',
            hearth_last_stoke: 'dorzucił(a) do kominka!',
            hearth_last_cocoa: 'wzniósł(a) kubek kakao!',
            bell_title: '8-bitowy chór dzwonków (kliknij klawisz, zagraj dla wszystkich)',
            bell_mute: '🔇 Wycisz',
            bell_unmute: '🔊 Dźwięk wł.',
            bell_muted_label: '🔇 Dźwięk wył.',
            gb_live_badge: 'na żywo',
            err_bad_payload: 'Nieprawidłowe dane żądania.',
            err_rate_limited: 'Zwolnij na chwilę — limit zapytań.',
            err_room_not_found: 'Nie znaleziono pokoju o tym kodzie.',
            err_room_full: 'Ten pokój jest już pełny.',
            err_room_started: 'Gra w tym pokoju już trwa.',
            err_not_host: 'Tylko gospodarz pokoju może to zrobić.',
            err_need_players: 'Potrzeba co najmniej 2 graczy, żeby zacząć.',
            err_not_your_turn: 'To nie jest jeszcze Twoja tura.',
            err_invalid_move: 'Niedozwolony ruch.',
            err_not_drawer: 'Tylko osoba rysująca może teraz rysować.',
            err_ws_reconnected: 'Połączenie WebSocket zostało odnowione — wrócono do lobby.'
        },
        en: {
            nav_home: '[home]',
            nav_arcade: '[arcade]',
            nav_hw: '[hardware]',
            nav_sw: '[software]',
            nav_blog: '[blog]',
            nav_other: '[other]',
            nav_gh: '[github ↗]',
            visits_label: 'VISITS:',
            theme_auto: '🖥️ Auto',
            theme_light: '☀️ Light',
            theme_dark: '🌙 Dark',
            theme_xmas: '🎄 Xmas',
            home_title: 'navigator',
            home_tag: 'winter edition 2026',
            home_intro: 'Hi! Welcome to kripusek.top — my corner of the internet. The whole idea started in the snow.',
            snow_caption: 'click to view full photo',
            card_hw_desc: 'Krip-pad, Ender plotter, PCBs & electronics.',
            card_blog_desc: 'Notes, devlogs & Stardance entries.',
            card_sw_desc: 'Dzwonek, NaTrasie, WebOS, Odysseus & more.',
            card_other_title: 'Other',
            card_other_desc: 'CS2 autoexec, git cheatsheet, presentations.',
            snowpad_title: 'realistic snow drawing pad',
            snowpad_tag: '3D normal-mapping',
            snowpad_hint: 'Carve with a stick, walk leaving bootprints, or throw snowballs! Shadows & snow rims update in real time.',
            snowpad_dust: '🌨️ Dust snow',
            snowpad_undo: '↩️ Undo',
            snowpad_clear: '🔄 Fresh powder',
            snowpad_save: '💾 Save PNG',
            snowpad_sound: '🔊 Crunch',
            stamp_stick: '✏️ Stick',
            stamp_boot: '👣 Boots',
            stamp_ball: '❄️ Snowball',
            stamp_red: '🔴 Bauble',
            stamp_tree: '🌲 Tree',
            stamp_star: '⭐ Star',
            cocoa_label: '☕ Cups of hot cocoa:',
            cocoa_btn: '+1 pour',
            logbook_title: 'logbook',
            logbook_tag: 'ship log',
            log_1: 'Ultra-realistic 3D heightmap snow drawing, browser auto-theme selector & cozy Xmas theme.',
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
            back_home: '← back to kripusek.top',
            back_other: '← back to other',
            back_blog: '← back to blog',
            arcade_card_title: 'Winter Arcade & Clicker',
            arcade_card_tag: 'live multiplayer',
            arcade_card_desc: 'Play Winter Workshop Clicker or challenge visitors in real time: Snowball Duel, Holiday 4-in-a-Row, Holiday Memory Duel & Winter Sketch & Guess!',
            arcade_card_cta: 'Open arcade →',
            card_arcade_title: 'Arcade',
            card_arcade_desc: 'Clicker + 4 live multiplayer games.',
            live_presence_title: 'visitors live',
            live_status_connecting: 'connecting...',
            live_status_connected: 'live',
            live_status_offline: 'reconnecting...',
            live_online_one: 'online',
            live_online_few: 'online',
            live_online_many: 'online',
            live_nick_label: 'Nick:',
            live_nick_ph: 'your nick',
            live_mood_label: 'Mood:',
            mood_cocoa: '☕ Cocoa',
            mood_snow: '❄️ Snow',
            mood_arcade: '🎮 Arcade',
            mood_coding: '💻 Coding',
            live_wave_label: 'Wave:',
            live_wave_sent: 'waved:',
            live_no_users: 'No other visitors',
            live_you: 'You',
            tree_title: 'live community tree',
            tree_tag: 'shared live',
            tree_hint: 'Pick an ornament and click on the tree or gift mat — everyone online sees it live!',
            tree_count_label: 'Ornaments:',
            tree_undo_mine: '↩️ Remove my last',
            tree_twinkle_btn: '✨ Twinkle!',
            tree_twinkle_msg: 'made the tree twinkle!',
            tree_placed_by: 'Placed by:',
            orn_red: 'Red bauble',
            orn_gold: 'Gold bauble',
            orn_blue: 'Blue bauble',
            orn_star: 'Star',
            orn_ribbon: 'Ribbon',
            orn_candle: 'Candle',
            orn_gift: 'Gift',
            orn_snow: 'Snowflake',
            hearth_title: 'cozy hearth & bell choir',
            hearth_tag: 'live + Web Audio',
            hearth_warmth: 'Hearth warmth:',
            hearth_stokes: 'Stokes:',
            hearth_stoke_btn: '🔥 Stoke fire',
            hearth_cocoa_label: 'Global cocoa:',
            hearth_cocoa_btn: '☕ Cheers cocoa',
            hearth_last_stoke: 'stoked the fire!',
            hearth_last_cocoa: 'cheered with cocoa!',
            bell_title: '8-bit bell choir (click a key to play for everyone)',
            bell_mute: '🔇 Mute',
            bell_unmute: '🔊 Sound on',
            bell_muted_label: '🔇 Sound off',
            gb_live_badge: 'live',
            err_bad_payload: 'Invalid request payload.',
            err_rate_limited: 'Slow down for a moment — rate limited.',
            err_room_not_found: 'Room with that code was not found.',
            err_room_full: 'This room is already full.',
            err_room_started: 'The match in this room has already started.',
            err_not_host: 'Only the room host can do that.',
            err_need_players: 'Need at least 2 players to start.',
            err_not_your_turn: 'It is not your turn yet.',
            err_invalid_move: 'Invalid move.',
            err_not_drawer: 'Only the current drawer can draw.',
            err_ws_reconnected: 'WebSocket reconnected — returned to the lobby.'
        }
    };

    let currentLang = 'pl';

    window.kripGetLang = function () {
        return currentLang;
    };

    window.kripGetTheme = function () {
        return resolvedTheme;
    };

    window.kripRegisterTranslations = function (dict) {
        if (!dict || typeof dict !== 'object') return;
        if (dict.pl && typeof dict.pl === 'object') {
            Object.assign(translations.pl, dict.pl);
        }
        if (dict.en && typeof dict.en === 'object') {
            Object.assign(translations.en, dict.en);
        }
        applyLang(currentLang);
    };

    window.kripGetText = function (key) {
        const lang = currentLang || localStorage.getItem('krip_lang') || ((navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en');
        return (translations[lang] && translations[lang][key]) || (translations.en && translations.en[key]) || key;
    };

    function applyLang(lang) {
        currentLang = (lang === 'en') ? 'en' : 'pl';
        const dict = translations[currentLang] || translations.pl;
        document.documentElement.lang = currentLang;

        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key]) el.textContent = dict[key];
        });

        document.querySelectorAll('[data-i18n-ph]').forEach(el => {
            const key = el.getAttribute('data-i18n-ph');
            if (dict[key]) el.setAttribute('placeholder', dict[key]);
        });

        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === currentLang);
        });

        const xmasEl = document.getElementById('xmas-countdown');
        if (xmasEl) xmasEl.textContent = getXmasText(currentLang);

        window.dispatchEvent(new CustomEvent('krip:langchange', {
            detail: { lang: currentLang }
        }));
    }

    document.querySelectorAll('.lang-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            localStorage.setItem('krip_lang', btn.dataset.lang);
            applyLang(btn.dataset.lang);
        });
    });

    const detectedLang = (navigator.language || '').toLowerCase().startsWith('pl') ? 'pl' : 'en';
    const initialLang = localStorage.getItem('krip_lang') || detectedLang;
    applyLang(initialLang);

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

    // 9. Hot Cocoa Counter
    const cocoaCountEl = document.getElementById('cocoa-count');
    const cocoaBtn = document.getElementById('cocoa-btn');
    if (cocoaCountEl && cocoaBtn) {
        let cups = parseInt(localStorage.getItem('krip_cocoa') || '3', 10) || 3;
        cocoaCountEl.textContent = String(cups);
        cocoaBtn.addEventListener('click', () => {
            cups += 1;
            localStorage.setItem('krip_cocoa', String(cups));
            cocoaCountEl.textContent = String(cups);
        });
    }

    // 10. Ultra-Realistic Heightmap 3D Snow Pad
    const pad = document.getElementById('snow-pad');
    if (pad) {
        const W = pad.width;
        const H = pad.height;
        const ctx = pad.getContext('2d');
        const imgData = ctx.createImageData(W, H);
        const px = imgData.data;

        const heightMap = new Float32Array(W * H);
        const grain = new Float32Array(W * H);
        const sparkle = new Float32Array(W * H);
        let items = []; // { x, y, icon }
        const undoStack = [];

        let tool = 'stick';
        let drawing = false;
        let prevX = 0, prevY = 0;
        let bootDist = 0;
        let bootLeft = true;
        let crunchOn = false;
        let audioCtx = null;
        let lastCrunch = 0;

        // Deterministic smooth pseudo-noise for realistic powder drifts & crystalline grain
        function hash2(x, y) {
            const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
            return n - Math.floor(n);
        }

        function initSnowSurface() {
            items = [];
            undoStack.length = 0;
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    const i = y * W + x;
                    // Gentle wind drifts + micro-texture
                    const drift = Math.sin(x * 0.025 + y * 0.015) * 0.65 + Math.cos(x * 0.01 - y * 0.03) * 0.45;
                    const fine = (hash2(x, y) - 0.5) * 0.55;
                    heightMap[i] = drift + fine * 0.35;
                    grain[i] = fine;
                    sparkle[i] = hash2(x * 1.7, y * 2.3) > 0.996 ? 1.0 : 0.0;
                }
            }
            renderSnow();
        }

        function pushUndo() {
            if (undoStack.length >= 15) undoStack.shift();
            undoStack.push({
                h: new Float32Array(heightMap),
                items: items.slice()
            });
        }

        function playCrunch(strength) {
            if (!crunchOn) return;
            const now = performance.now();
            if (now - lastCrunch < 70) return;
            lastCrunch = now;
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            if (!audioCtx) audioCtx = new AC();
            if (audioCtx.state === 'suspended') audioCtx.resume();

            const dur = 0.055;
            const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * dur), audioCtx.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < ch.length; i++) {
                ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ch.length * 0.4));
            }
            const src = audioCtx.createBufferSource();
            src.buffer = buf;
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 1400 + Math.random() * 700;
            filter.Q.value = 1.4;
            const gain = audioCtx.createGain();
            gain.gain.value = Math.min(0.06, 0.025 * strength);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(audioCtx.destination);
            src.start();
        }

        // Carve a depression + raise displaced snow rim around edges
        function carveDisk(cx, cy, radius, depth, rimBoost) {
            const rMax = Math.ceil(radius * 1.55);
            const xMin = Math.max(0, Math.floor(cx - rMax));
            const xMax = Math.min(W - 1, Math.ceil(cx + rMax));
            const yMin = Math.max(0, Math.floor(cy - rMax));
            const yMax = Math.min(H - 1, Math.ceil(cy + rMax));

            for (let y = yMin; y <= yMax; y++) {
                for (let x = xMin; x <= xMax; x++) {
                    const dx = x - cx;
                    const dy = y - cy;
                    const d = Math.hypot(dx, dy);
                    const idx = y * W + x;
                    if (d < radius) {
                        const t = d / radius;
                        const falloff = 0.5 * (Math.cos(t * Math.PI) + 1);
                        const micro = 1 + grain[idx] * 0.35;
                        heightMap[idx] = Math.max(-14, heightMap[idx] - depth * falloff * micro);
                    } else if (d < radius * 1.55 && rimBoost > 0) {
                        const rt = (d - radius) / (radius * 0.55);
                        const rim = Math.sin(rt * Math.PI);
                        heightMap[idx] = Math.min(8, heightMap[idx] + rimBoost * rim * (0.8 + grain[idx] * 0.4));
                    }
                }
            }
        }

        // Carve rotated realistic bootprint with sole + heel + tread ribs
        function carveBoot(cx, cy, angle, isLeft) {
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const lat = isLeft ? -7 : 7;
            const bx = cx - sin * lat;
            const by = cy + cos * lat;

            const halfL = 11;
            const halfW = 6;
            const bound = 16;
            const xMin = Math.max(0, Math.floor(bx - bound));
            const xMax = Math.min(W - 1, Math.ceil(bx + bound));
            const yMin = Math.max(0, Math.floor(by - bound));
            const yMax = Math.min(H - 1, Math.ceil(by + bound));

            for (let y = yMin; y <= yMax; y++) {
                for (let x = xMin; x <= xMax; x++) {
                    const dx = x - bx;
                    const dy = y - by;
                    // Local boot coords: u along forward direction, v sideways
                    const u = dx * cos + dy * sin;
                    const v = -dx * sin + dy * cos;

                    // Sole silhouette (narrower arch in middle)
                    const archNarrow = (u > -3 && u < 2) ? 0.78 : 1.0;
                    const normU = u / halfL;
                    const normV = v / (halfW * archNarrow);
                    const dist = Math.hypot(normU, normV);
                    const idx = y * W + x;

                    if (dist < 1.0) {
                        const edge = Math.min(1, (1.0 - dist) * 3.2);
                        // Tread ribs across the sole
                        const tread = (u > -2 && u < 1) ? 0.55 : (0.85 + 0.15 * Math.sin(u * 2.2));
                        heightMap[idx] = Math.max(-14, heightMap[idx] - 5.2 * edge * tread);
                    } else if (dist < 1.38) {
                        const rt = (dist - 1.0) / 0.38;
                        const rim = Math.sin(rt * Math.PI);
                        heightMap[idx] = Math.min(8, heightMap[idx] + 1.35 * rim);
                    }
                }
            }
        }

        function splashSnowball(cx, cy) {
            carveDisk(cx, cy, 13, 6.5, 2.2);
            for (let k = 0; k < 14; k++) {
                const a = Math.random() * Math.PI * 2;
                const dist = 14 + Math.random() * 20;
                const sx = cx + Math.cos(a) * dist;
                const sy = cy + Math.sin(a) * dist;
                const r = 1.8 + Math.random() * 2.5;
                // Tiny snow clumps splattered around crater
                const xMin = Math.max(0, Math.floor(sx - r));
                const xMax = Math.min(W - 1, Math.ceil(sx + r));
                const yMin = Math.max(0, Math.floor(sy - r));
                const yMax = Math.min(H - 1, Math.ceil(sy + r));
                for (let y = yMin; y <= yMax; y++) {
                    for (let x = xMin; x <= xMax; x++) {
                        const d = Math.hypot(x - sx, y - sy);
                        if (d < r) {
                            const idx = y * W + x;
                            heightMap[idx] = Math.min(8, heightMap[idx] + (1 - d / r) * 2.2);
                        }
                    }
                }
            }
        }

        function renderSnow() {
            // Virtual winter sun from top-left
            const lx = -0.58;
            const ly = -0.62;
            const lz = 0.53;

            let p = 0;
            for (let y = 0; y < H; y++) {
                for (let x = 0; x < W; x++) {
                    const i = y * W + x;
                    const hC = heightMap[i];
                    const hL = x > 0 ? heightMap[i - 1] : hC;
                    const hR = x < W - 1 ? heightMap[i + 1] : hC;
                    const hT = y > 0 ? heightMap[i - W] : hC;
                    const hB = y < H - 1 ? heightMap[i + W] : hC;

                    const dzdx = (hR - hL) * 1.45;
                    const dzdy = (hB - hT) * 1.45;
                    const invLen = 1 / Math.hypot(dzdx, dzdy, 1.0);
                    const nx = -dzdx * invLen;
                    const ny = -dzdy * invLen;
                    const nz = invLen;

                    // Diffuse + specular glint
                    const diff = Math.max(0, nx * lx + ny * ly + nz * lz);
                    const depthAO = Math.max(0.42, Math.min(1.06, 1.0 + hC * 0.045));

                    // Warm sunlit highlights vs cool winter-blue shadow troughs
                    const light = (0.34 + 0.68 * diff) * depthAO;
                    const shadowTint = Math.max(0, 1.0 - light);

                    let r = 246 * light - 34 * shadowTint + grain[i] * 8;
                    let g = 250 * light - 14 * shadowTint + grain[i] * 8;
                    let b = 255 * light + 18 * shadowTint + grain[i] * 7;

                    if (sparkle[i] > 0 && diff > 0.45 && hC > -2) {
                        r = 255; g = 255; b = 255;
                    }

                    px[p]     = r < 0 ? 0 : (r > 255 ? 255 : r);
                    px[p + 1] = g < 0 ? 0 : (g > 255 ? 255 : g);
                    px[p + 2] = b < 0 ? 0 : (b > 255 ? 255 : b);
                    px[p + 3] = 255;
                    p += 4;
                }
            }

            ctx.putImageData(imgData, 0, 0);

            // Overlay any festive ornaments / trees gently nestled into snow
            for (const it of items) {
                ctx.font = '20px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(it.icon, it.x, it.y);
            }
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';
        }

        function getCoords(ev) {
            const rect = pad.getBoundingClientRect();
            return {
                x: (ev.clientX - rect.left) * (W / rect.width),
                y: (ev.clientY - rect.top) * (H / rect.height)
            };
        }

        function strokeStick(x0, y0, x1, y1) {
            const dx = x1 - x0;
            const dy = y1 - y0;
            const dist = Math.hypot(dx, dy);
            const steps = Math.max(1, Math.ceil(dist / 2));
            for (let s = 0; s <= steps; s++) {
                const t = s / steps;
                carveDisk(x0 + dx * t, y0 + dy * t, 4.8, 1.75, 0.55);
            }
        }

        pad.addEventListener('pointerdown', (e) => {
            pushUndo();
            const pt = getCoords(e);
            prevX = pt.x;
            prevY = pt.y;
            bootDist = 0;

            if (tool === 'stick') {
                drawing = true;
                pad.setPointerCapture(e.pointerId);
                carveDisk(pt.x, pt.y, 4.8, 2.1, 0.65);
                playCrunch(0.8);
                renderSnow();
            } else if (tool === 'boot') {
                drawing = true;
                pad.setPointerCapture(e.pointerId);
                carveBoot(pt.x, pt.y, -Math.PI / 2, bootLeft);
                bootLeft = !bootLeft;
                playCrunch(1.2);
                renderSnow();
            } else if (tool === 'ball') {
                splashSnowball(pt.x, pt.y);
                playCrunch(1.6);
                renderSnow();
            } else {
                // Festive ornament / tree stamp with real snow depression underneath
                carveDisk(pt.x, pt.y + 3, 9, 3.2, 0.9);
                const icon = tool === 'red' ? '🔴' : tool === 'tree' ? '🎄' : '⭐';
                items.push({ x: pt.x, y: pt.y, icon });
                playCrunch(0.7);
                renderSnow();
            }
        });

        pad.addEventListener('pointermove', (e) => {
            if (!drawing) return;
            const pt = getCoords(e);
            const dx = pt.x - prevX;
            const dy = pt.y - prevY;
            const dist = Math.hypot(dx, dy);
            if (dist < 1.2) return;

            if (tool === 'stick') {
                strokeStick(prevX, prevY, pt.x, pt.y);
                prevX = pt.x;
                prevY = pt.y;
                playCrunch(0.9);
                renderSnow();
            } else if (tool === 'boot') {
                bootDist += dist;
                if (bootDist >= 16) {
                    const angle = Math.atan2(dy, dx);
                    carveBoot(pt.x, pt.y, angle, bootLeft);
                    bootLeft = !bootLeft;
                    bootDist = 0;
                    playCrunch(1.2);
                    renderSnow();
                }
                prevX = pt.x;
                prevY = pt.y;
            }
        });

        const stopDraw = () => { drawing = false; };
        pad.addEventListener('pointerup', stopDraw);
        pad.addEventListener('pointercancel', stopDraw);

        document.querySelectorAll('.stamp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                tool = btn.dataset.stamp;
                document.querySelectorAll('.stamp-btn').forEach(b => b.classList.toggle('active', b === btn));
            });
        });

        const dustBtn = document.getElementById('snow-pad-dust');
        if (dustBtn) {
            dustBtn.addEventListener('click', () => {
                pushUndo();
                for (let i = 0; i < heightMap.length; i++) {
                    if (heightMap[i] < 0) heightMap[i] *= 0.62;
                    else heightMap[i] *= 0.8;
                    heightMap[i] += (Math.random() - 0.35) * 0.4;
                }
                renderSnow();
            });
        }

        const undoBtn = document.getElementById('snow-pad-undo');
        if (undoBtn) {
            undoBtn.addEventListener('click', () => {
                const snap = undoStack.pop();
                if (!snap) return;
                heightMap.set(snap.h);
                items = snap.items;
                renderSnow();
            });
        }

        const clearBtn = document.getElementById('snow-pad-clear');
        if (clearBtn) clearBtn.addEventListener('click', initSnowSurface);

        const soundBtn = document.getElementById('snow-pad-sound');
        if (soundBtn) {
            soundBtn.addEventListener('click', () => {
                crunchOn = !crunchOn;
                soundBtn.classList.toggle('active', crunchOn);
            });
        }

        const saveBtn = document.getElementById('snow-pad-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                const a = document.createElement('a');
                a.download = 'kripusek-snow.png';
                a.href = pad.toDataURL('image/png');
                a.click();
            });
        }

        initSnowSurface();
    }
})();
