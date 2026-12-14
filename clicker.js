// Winter Workshop Clicker + Arcade Mode Tabs (kripusek.top)
(function () {
    const STORAGE_KEY = 'krip_clicker_v1';
    const PRESTIGE_REQ = 25000;

    const DICT = {
        pl: {
            arcade_tab_all: '🎮 Wszystko',
            arcade_tab_clicker: '❄️ Warsztat Clicker',
            arcade_tab_multi: '🕹️ Gry Multiplayer',
            clicker_title: 'zimowy warsztat clicker',
            clicker_tag: 'solo + ranking live',
            clicker_cookies_lbl: 'Śnieżynki / Ciastka',
            clicker_cps_lbl: 'Na sekundę',
            clicker_cpc_lbl: 'Na klik',
            clicker_combo_lbl: 'Kombo',
            clicker_stars_lbl: 'Gwiazdy przesilenia',
            clicker_lifetime_lbl: 'Łącznie w karierze',
            clicker_btn_label: 'Piecz i pakuj!',
            clicker_prestige_title: '✨ Prestiż Przesilenia',
            clicker_prestige_desc: 'Wymaga 25 000 w tej serii. Resetuje ulepszenia na stałe +25% za każdą ⭐ gwiazdkę (ranking życiowy zostaje!).',
            clicker_prestige_btn: '✨ Prestiż (+1 ⭐)',
            clicker_prestige_ready: '✨ Aktywuj Prestiż (+1 ⭐)!',
            clicker_badges_title: '🏅 Odznaki warsztatu',
            clicker_upgrades_title: '🛠️ Ulepszenia warsztatu',
            clicker_lb_title: '🏆 Ranking na żywo',
            clicker_sync_btn: '📤 Wyślij wynik',
            clicker_sync_ok: 'Wysłano do rankingu!',
            clicker_sync_offline: 'Brak połączenia z serwerem live.',
            clicker_lb_empty: 'Brak wyników — wyślij swój jako pierwszy!',
            clicker_golden_btn: '🌟 Złota Śnieżynka!',
            clicker_per_click: 'klik',
            clicker_per_sec: 'sek',
            clicker_owned: 'Posiadane:',
            upg_mittens: 'Wełniane rękawiczki',
            upg_snowman: 'Mały bałwanek',
            upg_kettle: 'Czajnik z kakao',
            upg_elf: 'Elf z warsztatu',
            upg_sleigh: 'Ekspresowe sanie',
            upg_oven: 'Piec do pierników',
            upg_aurora: 'Generator zorzy',
            upg_server: 'Serwer Bieguna Płn.',
            badge_p100: '100 w warsztacie',
            badge_p1k: '1 000 w warsztacie',
            badge_p10k: '10 000 w warsztacie',
            badge_combo3: 'Kombo 3.0x',
            badge_upg10: '10 ulepszeń',
            badge_prestige: 'Prestiż Przesilenia'
        },
        en: {
            arcade_tab_all: '🎮 All',
            arcade_tab_clicker: '❄️ Workshop Clicker',
            arcade_tab_multi: '🕹️ Multiplayer Games',
            clicker_title: 'winter workshop clicker',
            clicker_tag: 'solo + live leaderboard',
            clicker_cookies_lbl: 'Snowflakes / Treats',
            clicker_cps_lbl: 'Per second',
            clicker_cpc_lbl: 'Per click',
            clicker_combo_lbl: 'Combo',
            clicker_stars_lbl: 'Solstice Stars',
            clicker_lifetime_lbl: 'Lifetime total',
            clicker_btn_label: 'Bake & Pack!',
            clicker_prestige_title: '✨ Solstice Prestige',
            clicker_prestige_desc: 'Requires 25,000 in current run. Resets upgrades for a permanent +25% boost per ⭐ star (lifetime rank is kept!).',
            clicker_prestige_btn: '✨ Prestige (+1 ⭐)',
            clicker_prestige_ready: '✨ Claim Prestige (+1 ⭐)!',
            clicker_badges_title: '🏅 Workshop Badges',
            clicker_upgrades_title: '🛠️ Workshop Upgrades',
            clicker_lb_title: '🏆 Live Leaderboard',
            clicker_sync_btn: '📤 Sync Score',
            clicker_sync_ok: 'Synced to live leaderboard!',
            clicker_sync_offline: 'Not connected to live server.',
            clicker_lb_empty: 'No scores yet — sync yours first!',
            clicker_golden_btn: '🌟 Golden Snowflake!',
            clicker_per_click: 'click',
            clicker_per_sec: 'sec',
            clicker_owned: 'Owned:',
            upg_mittens: 'Wool Mittens',
            upg_snowman: 'Little Snowman',
            upg_kettle: 'Cocoa Kettle',
            upg_elf: 'Workshop Elf',
            upg_sleigh: 'Sleigh Express',
            upg_oven: 'Gingerbread Oven',
            upg_aurora: 'Aurora Generator',
            upg_server: 'North Pole Server',
            badge_p100: '100 produced',
            badge_p1k: '1,000 produced',
            badge_p10k: '10,000 produced',
            badge_combo3: '3.0x Combo',
            badge_upg10: '10 upgrades',
            badge_prestige: 'Solstice Prestige'
        }
    };

    if (typeof window.kripRegisterTranslations === 'function') {
        window.kripRegisterTranslations(DICT);
    }

    function t(key) {
        if (typeof window.kripGetText === 'function') return window.kripGetText(key);
        const lang = (typeof window.kripGetLang === 'function') ? window.kripGetLang() : 'pl';
        return (DICT[lang] && DICT[lang][key]) || DICT.pl[key] || key;
    }

    // Mode tabs (All / Clicker / Multiplayer)
    const tabBtns = document.querySelectorAll('.arcade-tab');
    const clickerSection = document.getElementById('clicker-section');
    const multiSection = document.getElementById('multiplayer-section');

    function setArcadeMode(mode) {
        tabBtns.forEach(btn => btn.classList.toggle('active', btn.dataset.arcadeMode === mode));
        if (clickerSection) clickerSection.classList.toggle('hidden', mode === 'multiplayer');
        if (multiSection) multiSection.classList.toggle('hidden', mode === 'clicker');
    }

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => setArcadeMode(btn.dataset.arcadeMode || 'all'));
    });

    // Upgrades & Badges definitions
    const UPGRADES = [
        { id: 'mittens', icon: '🧤', key: 'upg_mittens', base: 15, clickAdd: 1, cpsAdd: 0 },
        { id: 'snowman', icon: '☃️', key: 'upg_snowman', base: 50, clickAdd: 0, cpsAdd: 1 },
        { id: 'kettle', icon: '☕', key: 'upg_kettle', base: 220, clickAdd: 0, cpsAdd: 5 },
        { id: 'elf', icon: '🧝', key: 'upg_elf', base: 950, clickAdd: 0, cpsAdd: 22 },
        { id: 'sleigh', icon: '🛷', key: 'upg_sleigh', base: 4200, clickAdd: 0, cpsAdd: 95 },
        { id: 'oven', icon: '🏭', key: 'upg_oven', base: 18000, clickAdd: 0, cpsAdd: 420 },
        { id: 'aurora', icon: '🌌', key: 'upg_aurora', base: 75000, clickAdd: 0, cpsAdd: 1800 },
        { id: 'server', icon: '🎅', key: 'upg_server', base: 320000, clickAdd: 0, cpsAdd: 8500 }
    ];

    const BADGES = [
        { id: 'p100', icon: '🍪', key: 'badge_p100' },
        { id: 'p1k', icon: '❄️', key: 'badge_p1k' },
        { id: 'p10k', icon: '🎄', key: 'badge_p10k' },
        { id: 'combo3', icon: '⚡', key: 'badge_combo3' },
        { id: 'upg10', icon: '🛠️', key: 'badge_upg10' },
        { id: 'prestige', icon: '⭐', key: 'badge_prestige' }
    ];

    function defaultState() {
        return {
            currentScore: 0,
            runTotal: 0,
            lifetimeScore: 0,
            stars: 0,
            upgrades: UPGRADES.map(() => 0),
            badges: {
                p100: false,
                p1k: false,
                p10k: false,
                combo3: false,
                upg10: false,
                prestige: false
            }
        };
    }

    function loadState() {
        const base = defaultState();
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return base;
            const parsed = JSON.parse(raw);
            if (typeof parsed !== 'object' || !parsed) return base;
            base.currentScore = Number.isFinite(parsed.currentScore) && parsed.currentScore >= 0 ? parsed.currentScore : 0;
            base.runTotal = Number.isFinite(parsed.runTotal) && parsed.runTotal >= 0 ? parsed.runTotal : base.currentScore;
            base.lifetimeScore = Number.isFinite(parsed.lifetimeScore) && parsed.lifetimeScore >= 0 ? parsed.lifetimeScore : base.runTotal;
            base.stars = Number.isFinite(parsed.stars) && parsed.stars >= 0 ? Math.min(1000, Math.floor(parsed.stars)) : 0;
            if (Array.isArray(parsed.upgrades)) {
                for (let i = 0; i < UPGRADES.length; i++) {
                    const n = parsed.upgrades[i];
                    base.upgrades[i] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
                }
            }
            if (parsed.badges && typeof parsed.badges === 'object') {
                for (const b of BADGES) {
                    base.badges[b.id] = Boolean(parsed.badges[b.id]);
                }
            }
        } catch (_) {}
        return base;
    }

    let state = loadState();
    let combo = 1.0;
    let lastClickAt = 0;
    let dirty = false;
    let lastSyncedScore = -1;
    let lastSyncedStars = -1;
    let leaderboardEntries = [];

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
            dirty = false;
        } catch (_) {}
    }

    function getPrestigeMult() {
        return 1 + state.stars * 0.25;
    }

    function getBaseClick() {
        return 1 + (state.upgrades[0] || 0) * UPGRADES[0].clickAdd;
    }

    function getBaseCps() {
        let sum = 0;
        for (let i = 0; i < UPGRADES.length; i++) {
            sum += (state.upgrades[i] || 0) * UPGRADES[i].cpsAdd;
        }
        return sum;
    }

    function getEffectiveCps() {
        return getBaseCps() * getPrestigeMult();
    }

    function getEffectiveClick() {
        return getBaseClick() * combo * getPrestigeMult();
    }

    function getUpgradeCost(idx) {
        return Math.floor(UPGRADES[idx].base * Math.pow(1.15, state.upgrades[idx] || 0));
    }

    function fmtNum(n) {
        const val = Math.floor(n);
        const lang = (typeof window.kripGetLang === 'function') ? window.kripGetLang() : 'pl';
        return val.toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-US');
    }

    function fmtRate(n) {
        const rounded = Math.round(n * 10) / 10;
        const lang = (typeof window.kripGetLang === 'function') ? window.kripGetLang() : 'pl';
        return rounded.toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-US', {
            minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
            maximumFractionDigits: 1
        });
    }

    function checkBadges() {
        let changed = false;
        const totalUpg = state.upgrades.reduce((a, b) => a + b, 0);
        if (!state.badges.p100 && state.lifetimeScore >= 100) { state.badges.p100 = true; changed = true; }
        if (!state.badges.p1k && state.lifetimeScore >= 1000) { state.badges.p1k = true; changed = true; }
        if (!state.badges.p10k && state.lifetimeScore >= 10000) { state.badges.p10k = true; changed = true; }
        if (!state.badges.combo3 && combo >= 2.99) { state.badges.combo3 = true; changed = true; }
        if (!state.badges.upg10 && totalUpg >= 10) { state.badges.upg10 = true; changed = true; }
        if (!state.badges.prestige && state.stars >= 1) { state.badges.prestige = true; changed = true; }
        if (changed) {
            renderBadges();
            dirty = true;
        }
    }

    // DOM elements
    const scoreEl = document.getElementById('clicker-score');
    const cpsEl = document.getElementById('clicker-cps');
    const cpcEl = document.getElementById('clicker-cpc');
    const comboEl = document.getElementById('clicker-combo');
    const starsEl = document.getElementById('clicker-stars');
    const lifetimeEl = document.getElementById('clicker-lifetime');
    const mainBtn = document.getElementById('clicker-main-btn');
    const arenaEl = document.getElementById('clicker-arena');
    const floatLayer = document.getElementById('clicker-float-layer');
    const goldenSlot = document.getElementById('clicker-golden-slot');
    const prestigeBar = document.getElementById('clicker-prestige-bar');
    const prestigeText = document.getElementById('clicker-prestige-progress-text');
    const prestigeBtn = document.getElementById('clicker-prestige-btn');
    const badgesEl = document.getElementById('clicker-badges');
    const upgradesEl = document.getElementById('clicker-upgrades');
    const syncBtn = document.getElementById('clicker-sync-btn');
    const syncStatusEl = document.getElementById('clicker-sync-status');
    const lbListEl = document.getElementById('clicker-leaderboard');

    let upgradeRowNodes = [];

    function buildUpgradesDom() {
        if (!upgradesEl) return;
        upgradesEl.innerHTML = '';
        upgradeRowNodes = UPGRADES.map((u, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'upgrade-item';
            btn.dataset.upgradeId = u.id;

            const main = document.createElement('div');
            main.className = 'upgrade-main';

            const icon = document.createElement('span');
            icon.className = 'upgrade-icon';
            icon.textContent = u.icon;

            const info = document.createElement('div');
            const nameEl = document.createElement('div');
            nameEl.className = 'upgrade-name';
            const descEl = document.createElement('div');
            descEl.className = 'upgrade-desc';

            info.appendChild(nameEl);
            info.appendChild(descEl);
            main.appendChild(icon);
            main.appendChild(info);

            const meta = document.createElement('div');
            meta.className = 'upgrade-meta';
            const costEl = document.createElement('div');
            costEl.className = 'upgrade-cost';
            const ownedEl = document.createElement('div');
            ownedEl.className = 'upgrade-owned';
            meta.appendChild(costEl);
            meta.appendChild(ownedEl);

            btn.appendChild(main);
            btn.appendChild(meta);

            btn.addEventListener('click', () => buyUpgrade(idx));
            upgradesEl.appendChild(btn);

            return { btn, nameEl, descEl, costEl, ownedEl, def: u, idx };
        });
    }

    function updateUpgradesUi() {
        for (const row of upgradeRowNodes) {
            const u = row.def;
            const cost = getUpgradeCost(row.idx);
            const owned = state.upgrades[row.idx] || 0;
            row.nameEl.textContent = t(u.key);
            if (u.clickAdd > 0) {
                row.descEl.textContent = `+${u.clickAdd} / ${t('clicker_per_click')}`;
            } else {
                row.descEl.textContent = `+${fmtNum(u.cpsAdd)} / ${t('clicker_per_sec')}`;
            }
            row.costEl.textContent = `${fmtNum(cost)} ❄️`;
            row.ownedEl.textContent = `${t('clicker_owned')} ${owned}`;
            row.btn.disabled = state.currentScore < cost;
        }
    }

    function renderBadges() {
        if (!badgesEl) return;
        badgesEl.innerHTML = '';
        for (const b of BADGES) {
            const unlocked = Boolean(state.badges[b.id]);
            const chip = document.createElement('div');
            chip.className = 'badge-chip' + (unlocked ? ' unlocked' : '');
            const ico = document.createElement('span');
            ico.textContent = unlocked ? b.icon : '🔒';
            const lbl = document.createElement('span');
            lbl.textContent = t(b.key);
            chip.appendChild(ico);
            chip.appendChild(lbl);
            badgesEl.appendChild(chip);
        }
    }

    function updateStatsUi() {
        if (scoreEl) scoreEl.textContent = fmtNum(state.currentScore);
        if (cpsEl) cpsEl.textContent = `${fmtRate(getEffectiveCps())} /s`;
        if (cpcEl) cpcEl.textContent = fmtRate(getEffectiveClick());
        if (comboEl) {
            comboEl.textContent = `${combo.toFixed(1)}x`;
            comboEl.classList.toggle('hot', combo >= 2.0);
        }
        if (starsEl) starsEl.textContent = `⭐ ${state.stars} (+${state.stars * 25}%)`;
        if (lifetimeEl) lifetimeEl.textContent = fmtNum(state.lifetimeScore);

        const pct = Math.min(100, (state.runTotal / PRESTIGE_REQ) * 100);
        if (prestigeBar) prestigeBar.style.width = `${pct.toFixed(1)}%`;
        if (prestigeText) prestigeText.textContent = `${fmtNum(Math.min(state.runTotal, PRESTIGE_REQ))} / ${fmtNum(PRESTIGE_REQ)}`;
        if (prestigeBtn) {
            const canPrestige = state.runTotal >= PRESTIGE_REQ;
            prestigeBtn.disabled = !canPrestige;
            prestigeBtn.textContent = t(canPrestige ? 'clicker_prestige_ready' : 'clicker_prestige_btn');
        }
    }

    function spawnFloat(text, x, y, isGolden) {
        if (!floatLayer) return;
        while (floatLayer.childElementCount >= 18) {
            floatLayer.removeChild(floatLayer.firstElementChild);
        }
        const el = document.createElement('span');
        el.className = 'clicker-float-popup' + (isGolden ? ' golden' : '');
        el.textContent = text;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        floatLayer.appendChild(el);
        setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 760);
    }

    function buyUpgrade(idx) {
        const cost = getUpgradeCost(idx);
        if (state.currentScore < cost) return;
        state.currentScore -= cost;
        state.upgrades[idx] = (state.upgrades[idx] || 0) + 1;
        dirty = true;
        checkBadges();
        saveState();
        updateStatsUi();
        updateUpgradesUi();
    }

    if (mainBtn) {
        mainBtn.addEventListener('click', (ev) => {
            const now = Date.now();
            if (now - lastClickAt <= 1250) {
                combo = Math.min(3.0, Math.round((combo + 0.1) * 10) / 10);
            } else {
                combo = 1.0;
            }
            lastClickAt = now;

            const gain = getEffectiveClick();
            state.currentScore += gain;
            state.runTotal += gain;
            state.lifetimeScore += gain;
            dirty = true;

            mainBtn.classList.remove('pop');
            void mainBtn.offsetWidth;
            mainBtn.classList.add('pop');
            setTimeout(() => mainBtn.classList.remove('pop'), 90);

            if (arenaEl) {
                const rect = arenaEl.getBoundingClientRect();
                const hasPointer = ev.clientX > 0 || ev.clientY > 0;
                const x = hasPointer ? (ev.clientX - rect.left) : (rect.width * 0.5 + (Math.random() - 0.5) * 40);
                const y = hasPointer ? (ev.clientY - rect.top - 10) : (rect.height * 0.38);
                spawnFloat(`+${fmtRate(gain)}`, x, y, false);
            }

            checkBadges();
            updateStatsUi();
            updateUpgradesUi();
        });
    }

    if (prestigeBtn) {
        prestigeBtn.addEventListener('click', () => {
            if (state.runTotal < PRESTIGE_REQ) return;
            state.stars = Math.min(1000, state.stars + 1);
            state.currentScore = 0;
            state.runTotal = 0;
            state.upgrades = UPGRADES.map(() => 0);
            state.badges.prestige = true;
            combo = 1.0;
            saveState();
            renderBadges();
            updateStatsUi();
            updateUpgradesUi();
            syncLeaderboard(true);
        });
    }

    // Golden Snowflake random event (every 35-55s)
    let goldenTimer = null;
    function scheduleGolden() {
        if (goldenTimer) clearTimeout(goldenTimer);
        const delay = 35000 + Math.random() * 20000;
        goldenTimer = setTimeout(spawnGoldenSnowflake, delay);
    }

    function spawnGoldenSnowflake() {
        if (!goldenSlot || !arenaEl) return;
        goldenSlot.innerHTML = '';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'clicker-golden-btn';
        btn.className = 'clicker-golden-btn';
        btn.textContent = t('clicker_golden_btn');
        btn.style.left = `${10 + Math.random() * 55}%`;
        btn.style.top = `${12 + Math.random() * 62}%`;

        const expireTimer = setTimeout(() => {
            if (btn.parentNode) btn.parentNode.removeChild(btn);
            scheduleGolden();
        }, 10000);

        btn.addEventListener('click', () => {
            clearTimeout(expireTimer);
            const bonus = Math.max(25, Math.round(getEffectiveCps() * 15));
            state.currentScore += bonus;
            state.runTotal += bonus;
            state.lifetimeScore += bonus;
            dirty = true;
            if (arenaEl) {
                const rect = arenaEl.getBoundingClientRect();
                spawnFloat(`+${fmtNum(bonus)} 🌟`, rect.width * 0.5, rect.height * 0.35, true);
            }
            if (btn.parentNode) btn.parentNode.removeChild(btn);
            checkBadges();
            saveState();
            updateStatsUi();
            updateUpgradesUi();
            scheduleGolden();
        });

        goldenSlot.appendChild(btn);
    }

    // Leaderboard rendering & sync
    function renderLeaderboard(entries) {
        leaderboardEntries = Array.isArray(entries) ? entries : [];
        if (!lbListEl) return;
        lbListEl.innerHTML = '';
        if (!leaderboardEntries.length) {
            const li = document.createElement('li');
            li.textContent = t('clicker_lb_empty');
            lbListEl.appendChild(li);
            return;
        }
        leaderboardEntries.forEach((entry) => {
            const li = document.createElement('li');
            const nameSpan = document.createElement('strong');
            nameSpan.textContent = String(entry.nick || '?');
            const scoreSpan = document.createElement('span');
            const starsPart = entry.stars > 0 ? ` (⭐ ${entry.stars})` : '';
            scoreSpan.textContent = ` — ${fmtNum(Number(entry.score) || 0)} ❄️${starsPart}`;
            li.appendChild(nameSpan);
            li.appendChild(scoreSpan);
            lbListEl.appendChild(li);
        });
    }

    function syncLeaderboard(manual) {
        const live = window.kripLive;
        if (!live || !live.isConnected || !live.isConnected()) {
            if (manual && syncStatusEl) {
                syncStatusEl.textContent = t('clicker_sync_offline');
            }
            return;
        }
        const score = Math.floor(state.lifetimeScore);
        if (!manual && score <= 0) return;
        if (!manual && score === lastSyncedScore && state.stars === lastSyncedStars) return;

        lastSyncedScore = score;
        lastSyncedStars = state.stars;
        live.send({
            type: 'clicker_score',
            score,
            stars: state.stars
        });
        if (manual && syncStatusEl) {
            syncStatusEl.textContent = t('clicker_sync_ok');
            setTimeout(() => {
                if (syncStatusEl && syncStatusEl.textContent === t('clicker_sync_ok')) {
                    syncStatusEl.textContent = '';
                }
            }, 3000);
        }
    }

    if (syncBtn) {
        syncBtn.addEventListener('click', () => syncLeaderboard(true));
    }

    if (window.kripLive) {
        window.kripLive.on('welcome', (msg) => {
            if (msg && msg.leaderboard && Array.isArray(msg.leaderboard.entries)) {
                renderLeaderboard(msg.leaderboard.entries);
            }
            if (state.lifetimeScore > 0) {
                syncLeaderboard(false);
            }
        });
        window.kripLive.on('leaderboard_state', (msg) => {
            if (msg && Array.isArray(msg.entries)) {
                renderLeaderboard(msg.entries);
            }
        });
    }

    // 10Hz production tick + combo decay + periodic save & sync
    let tickCount = 0;
    setInterval(() => {
        const cps = getEffectiveCps();
        if (cps > 0) {
            const delta = cps / 10;
            state.currentScore += delta;
            state.runTotal += delta;
            state.lifetimeScore += delta;
            dirty = true;
        }

        if (combo > 1.0 && Date.now() - lastClickAt > 1250 && tickCount % 2 === 0) {
            combo = Math.max(1.0, Math.round((combo - 0.1) * 10) / 10);
        }

        checkBadges();
        updateStatsUi();
        if (tickCount % 3 === 0) {
            updateUpgradesUi();
        }
        if (tickCount % 20 === 0 && dirty) {
            saveState();
        }
        if (tickCount % 150 === 0) {
            syncLeaderboard(false);
        }
        tickCount += 1;
    }, 100);

    window.addEventListener('beforeunload', saveState);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') saveState();
    });

    window.addEventListener('krip:langchange', () => {
        renderBadges();
        updateStatsUi();
        updateUpgradesUi();
        renderLeaderboard(leaderboardEntries);
        const goldenBtn = document.getElementById('clicker-golden-btn');
        if (goldenBtn) goldenBtn.textContent = t('clicker_golden_btn');
        if (syncStatusEl) syncStatusEl.textContent = '';
    });

    // Init
    buildUpgradesDom();
    renderBadges();
    updateStatsUi();
    updateUpgradesUi();
    renderLeaderboard(leaderboardEntries);
    scheduleGolden();
})();