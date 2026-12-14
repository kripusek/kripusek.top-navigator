// kripusek.top live WebSocket client & shared community widgets
(function () {
    const WS_URL = window.KRIP_WS_URL || 'wss://guestbook.kripusek.top/ws';
    const MOODS = ['cocoa', 'snow', 'arcade', 'coding'];
    const MOOD_EMOJI = { cocoa: '☕', snow: '❄️', arcade: '🎮', coding: '💻' };
    const WAVE_EMOJIS = ['👋', '❄️', '🔔', '☕'];
    const ORNAMENTS = [
        { kind: 'red', emoji: '🔴', labelKey: 'orn_red' },
        { kind: 'gold', emoji: '🟡', labelKey: 'orn_gold' },
        { kind: 'blue', emoji: '🔵', labelKey: 'orn_blue' },
        { kind: 'star', emoji: '⭐', labelKey: 'orn_star' },
        { kind: 'ribbon', emoji: '🎀', labelKey: 'orn_ribbon' },
        { kind: 'candle', emoji: '🕯️', labelKey: 'orn_candle' },
        { kind: 'gift', emoji: '🎁', labelKey: 'orn_gift' },
        { kind: 'snow', emoji: '❄️', labelKey: 'orn_snow' }
    ];
    const ORNAMENT_MAP = Object.fromEntries(ORNAMENTS.map(o => [o.kind, o]));
    const BELL_NOTES = [
        { note: 'C5', label: 'C5', freq: 523.25 },
        { note: 'D5', label: 'D5', freq: 587.33 },
        { note: 'E5', label: 'E5', freq: 659.25 },
        { note: 'G5', label: 'G5', freq: 783.99 },
        { note: 'A5', label: 'A5', freq: 880.00 },
        { note: 'C6', label: 'C6', freq: 1046.50 },
        { note: 'D6', label: 'D6', freq: 1174.66 },
        { note: 'E6', label: 'E6', freq: 1318.51 }
    ];
    const BELL_FREQ = Object.fromEntries(BELL_NOTES.map(b => [b.note, b.freq]));

    function t(key) {
        return typeof window.kripGetText === 'function' ? window.kripGetText(key) : key;
    }

    function getLang() {
        return typeof window.kripGetLang === 'function'
            ? window.kripGetLang()
            : (localStorage.getItem('krip_lang') || 'pl');
    }

    function getTheme() {
        return typeof window.kripGetTheme === 'function'
            ? window.kripGetTheme()
            : (document.documentElement.getAttribute('data-theme') || 'light');
    }

    function clamp(v, lo, hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    function sanitizeNick(raw) {
        return String(raw || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 20);
    }

    function getOrCreateClientKey() {
        const storageKey = 'krip_client_key';
        let existing = localStorage.getItem(storageKey) || '';
        if (/^[a-f0-9]{16}$/i.test(existing)) return existing.toLowerCase();
        const bytes = new Uint8Array(8);
        if (window.crypto && window.crypto.getRandomValues) {
            window.crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256);
        }
        existing = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
        localStorage.setItem(storageKey, existing);
        return existing;
    }

    const clientKey = getOrCreateClientKey();
    let currentMood = localStorage.getItem('krip_live_mood') || 'cocoa';
    if (!MOODS.includes(currentMood)) currentMood = 'cocoa';

    let storedNick = sanitizeNick(localStorage.getItem('krip_gb_nick') || '');
    let clientId = null;
    let ws = null;
    let pingTimer = null;
    let reconnectTimer = null;
    let backoffMs = 1000;
    let connStatus = 'connecting';

    let users = [];
    let onlineCount = 0;
    let ornaments = [];
    let hearthState = { warmth: 35, stokes: 0, globalCocoa: 0, lastActor: null };

    let lastWelcome = null;
    let lastPresence = null;
    let lastRooms = null;
    let lastLeaderboard = null;

    const listeners = new Map();

    function emit(type, payload) {
        const set = listeners.get(type);
        if (set) {
            set.forEach(fn => {
                try { fn(payload); } catch (e) { console.error('[kripLive handler]', type, e); }
            });
        }
        const star = listeners.get('*');
        if (star) {
            star.forEach(fn => {
                try { fn(type, payload); } catch (e) { console.error('[kripLive *]', type, e); }
            });
        }
    }

    function getEffectiveNick() {
        if (storedNick) return storedNick;
        return getLang() === 'pl' ? 'Gość' : 'SnowGuest';
    }

    function send(obj) {
        if (!ws || ws.readyState !== WebSocket.OPEN || !obj || typeof obj !== 'object') return false;
        try {
            ws.send(JSON.stringify(obj));
            return true;
        } catch (_) {
            return false;
        }
    }

    function setNick(nextNick) {
        storedNick = sanitizeNick(nextNick);
        if (storedNick) {
            localStorage.setItem('krip_gb_nick', storedNick);
        } else {
            localStorage.removeItem('krip_gb_nick');
        }
        const nickInput = document.getElementById('live-nick-input');
        if (nickInput && document.activeElement !== nickInput) {
            nickInput.value = storedNick;
        }
        const gbName = document.getElementById('gb-name');
        if (gbName && document.activeElement !== gbName && storedNick) {
            gbName.value = storedNick;
        }
        send({ type: 'presence_update', nick: getEffectiveNick(), mood: currentMood });
    }

    function setMood(nextMood) {
        if (!MOODS.includes(nextMood)) return;
        currentMood = nextMood;
        localStorage.setItem('krip_live_mood', currentMood);
        updateMoodButtons();
        send({ type: 'presence_update', nick: getEffectiveNick(), mood: currentMood });
    }

    function on(type, handler) {
        if (typeof handler !== 'function') return;
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(handler);

        const replayMap = {
            welcome: lastWelcome,
            presence_state: lastPresence,
            rooms_state: lastRooms,
            leaderboard_state: lastLeaderboard
        };
        if (replayMap[type]) {
            const cached = replayMap[type];
            Promise.resolve().then(() => {
                const set = listeners.get(type);
                if (set && set.has(handler)) handler(cached);
            });
        }
    }

    function off(type, handler) {
        const set = listeners.get(type);
        if (set) set.delete(handler);
    }

    window.kripLive = {
        send,
        on,
        off,
        isConnected: () => Boolean(ws && ws.readyState === WebSocket.OPEN),
        getClientId: () => clientId,
        getNick: () => getEffectiveNick(),
        setNick,
        getMood: () => currentMood,
        setMood,
        getUsers: () => users.slice(),
        getLastWelcome: () => lastWelcome,
        getLastRooms: () => lastRooms,
        getLastLeaderboard: () => lastLeaderboard
    };

    let bellCtx = null;
    let bellMuted = localStorage.getItem('krip_bell_muted') === 'true';

    function ensureBellCtx(allowCreate) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!bellCtx && allowCreate) {
            try { bellCtx = new AC(); } catch (_) { return null; }
        }
        if (bellCtx && bellCtx.state === 'suspended' && allowCreate) {
            bellCtx.resume().catch(() => {});
        }
        return bellCtx;
    }

    function playBellTone(freq, fromUserGesture, vol) {
        if (bellMuted) return;
        const ctx = ensureBellCtx(Boolean(fromUserGesture));
        if (!ctx) return;
        const trigger = () => {
            if (ctx.state !== 'running') return;
            try {
                const now = ctx.currentTime + 0.01;
                const osc1 = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                osc1.type = 'triangle';
                osc2.type = 'sine';
                osc1.frequency.setValueAtTime(freq, now);
                osc2.frequency.setValueAtTime(freq * 2, now);

                const g2 = ctx.createGain();
                g2.gain.setValueAtTime(0.22, now);

                const peak = vol || 0.09;
                gain.gain.setValueAtTime(0.001, now);
                gain.gain.linearRampToValueAtTime(peak, now + 0.015);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

                osc1.connect(gain);
                osc2.connect(g2);
                g2.connect(gain);
                gain.connect(ctx.destination);

                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.68);
                osc2.stop(now + 0.68);
            } catch (_) {}
        };
        if (ctx.state === 'suspended' && fromUserGesture) {
            ctx.resume().then(trigger).catch(() => {});
        } else if (ctx.state === 'running') {
            trigger();
        }
    }

    function unlockAudioOnGesture() {
        ensureBellCtx(true);
    }
    window.addEventListener('pointerdown', unlockAudioOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', unlockAudioOnGesture, { once: true, passive: true });

    // =========================================================================
    // Shared Feature 1: Live Presence & Cozy Wave (#live-presence-root)
    // =========================================================================
    const presenceRoot = document.getElementById('live-presence-root');
    const presenceMode = presenceRoot ? (presenceRoot.getAttribute('data-presence-mode') || 'full') : null;
    let waveToastTimer = null;

    function formatOnlineLabel(count) {
        const n = Number(count) || 0;
        if (getLang() === 'pl') {
            if (n === 1) return `${n} ${t('live_online_one')}`;
            const mod10 = n % 10;
            const mod100 = n % 100;
            if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
                return `${n} ${t('live_online_few')}`;
            }
            return `${n} ${t('live_online_many')}`;
        }
        return `${n} ${t('live_online_one')}`;
    }

    function updateMoodButtons() {
        if (!presenceRoot) return;
        presenceRoot.querySelectorAll('.mood-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-mood') === currentMood);
        });
    }

    function updatePresenceStatusUi() {
        if (!presenceRoot) return;
        const dot = presenceRoot.querySelector('.live-dot');
        const statusTxt = presenceRoot.querySelector('.live-status-text');
        const countEl = document.getElementById('live-online-count');
        if (dot) {
            dot.classList.toggle('online', connStatus === 'connected');
            dot.classList.toggle('offline', connStatus === 'offline');
        }
        if (statusTxt) {
            const key = connStatus === 'connected'
                ? 'live_status_connected'
                : (connStatus === 'offline' ? 'live_status_offline' : 'live_status_connecting');
            statusTxt.textContent = t(key);
        }
        if (countEl) {
            const displayCount = Math.max(onlineCount, connStatus === 'connected' ? 1 : 0);
            countEl.textContent = formatOnlineLabel(displayCount);
        }
    }

    function renderPresenceUsers() {
        if (!presenceRoot || presenceMode !== 'full') return;
        const listEl = presenceRoot.querySelector('.live-users-list');
        if (!listEl) return;
        listEl.textContent = '';

        if (!users.length) {
            const empty = document.createElement('span');
            empty.className = 'live-users-empty';
            empty.textContent = t('live_no_users');
            listEl.appendChild(empty);
            return;
        }

        users.forEach(u => {
            const pill = document.createElement('span');
            const isSelf = clientId && u.clientId === clientId;
            pill.className = 'live-user-pill' + (isSelf ? ' self' : '');
            const emoji = MOOD_EMOJI[u.mood] || '❄️';
            const nick = u.nick || (getLang() === 'pl' ? 'Gość' : 'SnowGuest');
            pill.textContent = isSelf ? `${emoji} ${nick} (${t('live_you')})` : `${emoji} ${nick}`;
            listEl.appendChild(pill);
        });
    }

    function showToastBanner(text, isError) {
        let toast = document.getElementById('live-wave-toast');
        if (!toast && presenceRoot) {
            toast = presenceRoot.querySelector('.live-wave-toast');
        }
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'live-wave-toast';
            toast.className = 'live-wave-toast floating';
            document.body.appendChild(toast);
        }
        toast.textContent = text;
        toast.classList.toggle('error', Boolean(isError));
        toast.classList.add('visible');
        if (waveToastTimer) clearTimeout(waveToastTimer);
        waveToastTimer = setTimeout(() => {
            toast.classList.remove('visible');
        }, 4000);
    }

    function buildPresenceWidget() {
        if (!presenceRoot) return;
        const isCompact = presenceMode === 'compact';
        presenceRoot.className = 'panel live-presence-panel' + (isCompact ? ' compact' : '');

        presenceRoot.innerHTML = `
            <div class="live-presence-top">
                <div class="live-presence-status">
                    <span class="live-dot" aria-hidden="true"></span>
                    <span class="live-status-text"></span>
                    <span class="tag green" id="live-online-count">0</span>
                </div>
                <div class="live-presence-controls">
                    <label class="live-field-label" for="live-nick-input" data-i18n="live_nick_label">Nick:</label>
                    <input id="live-nick-input" class="live-nick-input" type="text" maxlength="20" data-i18n-ph="live_nick_ph" placeholder="twój nick">
                    <span class="live-field-label" data-i18n="live_mood_label">Nastrój:</span>
                    <div class="live-mood-group" role="group">
                        <button type="button" class="hud-btn mood-btn" data-mood="cocoa" data-i18n-title="mood_cocoa">☕</button>
                        <button type="button" class="hud-btn mood-btn" data-mood="snow" data-i18n-title="mood_snow">❄️</button>
                        <button type="button" class="hud-btn mood-btn" data-mood="arcade" data-i18n-title="mood_arcade">🎮</button>
                        <button type="button" class="hud-btn mood-btn" data-mood="coding" data-i18n-title="mood_coding">💻</button>
                    </div>
                    <span class="live-field-label" data-i18n="live_wave_label">Pomachaj:</span>
                    <div class="live-wave-group" role="group">
                        ${WAVE_EMOJIS.map(e => `<button type="button" class="hud-btn wave-btn" data-wave="${e}">${e}</button>`).join('')}
                    </div>
                </div>
            </div>
            ${isCompact ? '' : '<div class="live-users-list" aria-live="polite"></div>'}
            <div id="live-wave-toast" class="live-wave-toast" aria-live="polite"></div>
        `;

        const nickInput = document.getElementById('live-nick-input');
        if (nickInput) {
            nickInput.value = storedNick;
            let nickDebounce = null;
            nickInput.addEventListener('input', () => {
                clearTimeout(nickDebounce);
                nickDebounce = setTimeout(() => setNick(nickInput.value), 320);
            });
            nickInput.addEventListener('change', () => {
                clearTimeout(nickDebounce);
                setNick(nickInput.value);
            });
            nickInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    clearTimeout(nickDebounce);
                    setNick(nickInput.value);
                    nickInput.blur();
                }
            });
        }

        presenceRoot.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', () => setMood(btn.getAttribute('data-mood')));
        });

        presenceRoot.querySelectorAll('.wave-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const emoji = btn.getAttribute('data-wave');
                send({ type: 'wave', emoji });
            });
        });

        refreshPresenceLabels();
        updateMoodButtons();
        updatePresenceStatusUi();
        renderPresenceUsers();
    }

    function refreshPresenceLabels() {
        if (!presenceRoot) return;
        presenceRoot.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = t(el.getAttribute('data-i18n'));
        });
        presenceRoot.querySelectorAll('[data-i18n-ph]').forEach(el => {
            el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
        });
        presenceRoot.querySelectorAll('[data-i18n-title]').forEach(el => {
            const label = t(el.getAttribute('data-i18n-title'));
            el.setAttribute('title', label);
            el.setAttribute('aria-label', label);
        });
        updatePresenceStatusUi();
        renderPresenceUsers();
    }

    buildPresenceWidget();

    // =========================================================================
    // Shared Feature 2: Live Collaborative Christmas Tree (#live-tree-root)
    // =========================================================================
    const treeRoot = document.getElementById('live-tree-root');
    let selectedOrnament = 'red';
    let twinkleTimer = null;

    function clampTreeCoords(nx, ny) {
        const y = clamp(ny, 0.12, 0.94);
        if (y >= 0.79) {
            return {
                x: Number(clamp(nx, 0.22, 0.78).toFixed(4)),
                y: Number(clamp(y, 0.80, 0.94).toFixed(4))
            };
        }
        const clampedY = clamp(y, 0.12, 0.78);
        const maxDx = 0.06 + (clampedY - 0.12) * 0.56;
        return {
            x: Number(clamp(nx, 0.50 - maxDx, 0.50 + maxDx).toFixed(4)),
            y: Number(clampedY.toFixed(4))
        };
    }

    function renderTreeOrnaments() {
        if (!treeRoot) return;
        const layer = treeRoot.querySelector('.tree-ornaments-layer');
        const countEl = document.getElementById('tree-orn-count');
        const undoBtn = document.getElementById('tree-undo-btn');
        if (!layer) return;

        layer.textContent = '';
        let mineCount = 0;

        ornaments.forEach(orn => {
            const info = ORNAMENT_MAP[orn.kind] || ORNAMENT_MAP.red;
            if (orn.isMine) mineCount += 1;

            const item = document.createElement('span');
            item.className = 'tree-orn-item' + (orn.isMine ? ' mine' : '');
            item.style.left = `${clamp(Number(orn.x) || 0.5, 0.05, 0.95) * 100}%`;
            item.style.top = `${clamp(Number(orn.y) || 0.5, 0.05, 0.95) * 100}%`;
            item.textContent = info.emoji;

            const author = orn.nick || (getLang() === 'pl' ? 'Gość' : 'SnowGuest');
            const tip = `${t(info.labelKey)} — ${t('tree_placed_by')} ${author}`;
            item.title = tip;
            item.setAttribute('aria-label', tip);
            layer.appendChild(item);
        });

        if (countEl) {
            countEl.textContent = `${t('tree_count_label')} ${ornaments.length}/90`;
        }
        if (undoBtn) {
            undoBtn.disabled = mineCount === 0;
        }
    }

    function triggerTreeTwinkle(nick) {
        if (!treeRoot) return;
        const stage = treeRoot.querySelector('.tree-stage');
        const statusEl = document.getElementById('tree-status-msg');
        if (stage) {
            stage.classList.remove('twinkling');
            void stage.offsetWidth;
            stage.classList.add('twinkling');
            clearTimeout(twinkleTimer);
            twinkleTimer = setTimeout(() => stage.classList.remove('twinkling'), 2600);
        }
        if (statusEl && nick) {
            statusEl.textContent = `✨ ${nick} ${t('tree_twinkle_msg')}`;
            setTimeout(() => {
                if (statusEl.textContent.includes(nick)) statusEl.textContent = '';
            }, 3500);
        }
    }

    function buildTreeWidget() {
        if (!treeRoot) return;
        treeRoot.innerHTML = `
            <p class="widget-hint" data-i18n="tree_hint"></p>
            <div class="tree-toolbar">
                <div class="tree-palette" role="group">
                    ${ORNAMENTS.map(o => `<button type="button" class="hud-btn tree-orn-btn${o.kind === selectedOrnament ? ' active' : ''}" data-kind="${o.kind}">${o.emoji}</button>`).join('')}
                </div>
                <div class="tree-actions">
                    <span class="tag blue" id="tree-orn-count">0/90</span>
                    <button type="button" class="hud-btn" id="tree-undo-btn" data-i18n="tree_undo_mine" disabled></button>
                    <button type="button" class="hud-btn" id="tree-twinkle-btn" data-i18n="tree_twinkle_btn"></button>
                </div>
            </div>
            <div class="tree-stage-wrap">
                <div class="tree-stage" id="tree-stage" role="application">
                    <svg class="tree-svg" viewBox="0 0 360 400" aria-hidden="true">
                        <circle class="tree-sparkle s1" cx="62" cy="52" r="3" />
                        <circle class="tree-sparkle s2" cx="298" cy="64" r="3" />
                        <circle class="tree-sparkle s3" cx="46" cy="180" r="2.5" />
                        <circle class="tree-sparkle s4" cx="316" cy="175" r="2.5" />
                        <circle class="tree-sparkle s5" cx="75" cy="285" r="3" />
                        <circle class="tree-sparkle s6" cx="292" cy="292" r="3" />

                        <ellipse class="tree-mat" cx="180" cy="348" rx="112" ry="26" />
                        <ellipse class="tree-mat-inner" cx="180" cy="348" rx="96" ry="18" />

                        <rect class="tree-trunk" x="164" y="302" width="32" height="44" rx="2" />
                        <polygon class="tree-stand" points="136,348 224,348 214,336 146,336" />

                        <polygon class="tree-tier-dark" points="180,192 52,312 308,312" />
                        <polygon class="tree-tier-mid" points="180,198 62,306 298,306" />

                        <polygon class="tree-tier-dark" points="180,136 74,242 286,242" />
                        <polygon class="tree-tier-mid" points="180,142 84,236 276,236" />

                        <polygon class="tree-tier-dark" points="180,86 102,174 258,174" />
                        <polygon class="tree-tier-mid" points="180,92 110,168 250,168" />

                        <polygon class="tree-tier-dark" points="180,46 134,112 226,112" />
                        <polygon class="tree-tier-top" points="180,52 140,108 220,108" />

                        <path class="tree-garland" d="M144,106 Q180,122 216,106" />
                        <path class="tree-garland" d="M116,164 Q180,188 244,164" />
                        <path class="tree-garland" d="M90,232 Q180,264 270,232" />
                        <path class="tree-garland" d="M68,298 Q180,334 292,298" />

                        <polygon class="tree-top-star" points="180,18 186,33 202,34 189,44 194,60 180,50 166,60 171,44 158,34 174,33" />
                    </svg>
                    <div class="tree-ornaments-layer"></div>
                </div>
                <div class="tree-status-msg" id="tree-status-msg" aria-live="polite"></div>
            </div>
        `;

        treeRoot.querySelectorAll('.tree-orn-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                selectedOrnament = btn.getAttribute('data-kind');
                treeRoot.querySelectorAll('.tree-orn-btn').forEach(b => b.classList.toggle('active', b === btn));
            });
        });

        const stage = document.getElementById('tree-stage');
        if (stage) {
            stage.addEventListener('pointerdown', (ev) => {
                const rect = stage.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const nx = (ev.clientX - rect.left) / rect.width;
                const ny = (ev.clientY - rect.top) / rect.height;
                const clamped = clampTreeCoords(nx, ny);
                send({ type: 'tree_place', x: clamped.x, y: clamped.y, kind: selectedOrnament });
            });
        }

        const undoBtn = document.getElementById('tree-undo-btn');
        if (undoBtn) {
            undoBtn.addEventListener('click', () => {
                for (let i = ornaments.length - 1; i >= 0; i--) {
                    if (ornaments[i].isMine) {
                        send({ type: 'tree_remove', id: ornaments[i].id });
                        break;
                    }
                }
            });
        }

        const twinkleBtn = document.getElementById('tree-twinkle-btn');
        if (twinkleBtn) {
            twinkleBtn.addEventListener('click', () => {
                send({ type: 'tree_twinkle' });
            });
        }

        refreshTreeLabels();
        renderTreeOrnaments();
    }

    function refreshTreeLabels() {
        if (!treeRoot) return;
        treeRoot.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = t(el.getAttribute('data-i18n'));
        });
        treeRoot.querySelectorAll('.tree-orn-btn').forEach(btn => {
            const info = ORNAMENT_MAP[btn.getAttribute('data-kind')];
            if (info) {
                const label = t(info.labelKey);
                btn.setAttribute('title', label);
                btn.setAttribute('aria-label', label);
            }
        });
        renderTreeOrnaments();
    }

    buildTreeWidget();

    // =========================================================================
    // Shared Feature 3: Live Cozy Hearth, 8-Bit Bell Choir & Global Cocoa
    // =========================================================================
    const hearthRoot = document.getElementById('live-hearth-root');
    const embers = [];
    let hearthAnimStarted = false;

    function updateHearthDom() {
        if (!hearthRoot) return;
        const warmth = clamp(Number(hearthState.warmth) || 0, 0, 100);
        const stokes = Number(hearthState.stokes) || 0;
        const globalCocoa = Number(hearthState.globalCocoa) || 0;

        const bar = document.getElementById('hearth-warmth-bar');
        const warmthVal = document.getElementById('hearth-warmth-val');
        const stokesVal = document.getElementById('hearth-stokes-val');
        const cocoaVal = document.getElementById('live-cocoa-count');
        const actorEl = document.getElementById('hearth-last-actor');

        if (bar) bar.style.width = `${warmth}%`;
        if (warmthVal) warmthVal.textContent = `${Math.round(warmth)}%`;
        if (stokesVal) stokesVal.textContent = String(stokes);
        if (cocoaVal) cocoaVal.textContent = String(globalCocoa);

        if (actorEl) {
            const actor = hearthState.lastActor;
            if (typeof actor === 'string' && actor) {
                actorEl.textContent = `✨ ${actor}`;
            } else if (actor && actor.nick) {
                if (actor.action === 'cocoa') {
                    actorEl.textContent = `☕ ${actor.nick} ${t('hearth_last_cocoa')}`;
                } else {
                    actorEl.textContent = `🔥 ${actor.nick} ${t('hearth_last_stoke')}`;
                }
            } else {
                actorEl.textContent = '';
            }
        }
    }

    function spawnEmberBurst(count) {
        for (let i = 0; i < count; i++) {
            embers.push({
                x: 92 + Math.random() * 96,
                y: 128 + Math.random() * 14,
                vx: (Math.random() - 0.5) * 0.7,
                vy: -(0.7 + Math.random() * 1.4),
                life: 1.0,
                size: 2 + Math.floor(Math.random() * 3)
            });
        }
        if (embers.length > 90) embers.splice(0, embers.length - 90);
    }

    function startHearthAnimation() {
        if (hearthAnimStarted) return;
        const canvas = document.getElementById('hearth-canvas');
        if (!canvas) return;
        hearthAnimStarted = true;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        let tick = 0;

        function drawFrame() {
            requestAnimationFrame(drawFrame);
            if (document.hidden) return;
            tick += 1;

            const theme = getTheme();
            const warmth = clamp(Number(hearthState.warmth) || 0, 0, 100);
            const norm = warmth / 100;

            const palette = theme === 'xmas'
                ? { wall: '#1f362d', brick: '#304e42', mantle: '#7c4a26', box: '#111614', border: '#c8a253' }
                : (theme === 'dark'
                    ? { wall: '#202634', brick: '#2e364a', mantle: '#5c3c24', box: '#0f1218', border: '#3d465c' }
                    : { wall: '#e9dfd0', brick: '#d4c3ad', mantle: '#7c4a26', box: '#1b1d24', border: '#2c3444' });

            ctx.fillStyle = palette.wall;
            ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = palette.brick;
            for (let row = 0; row < 5; row++) {
                const y = row * 24 + 8;
                const offset = (row % 2) * 20;
                for (let x = -20 + offset; x < W; x += 42) {
                    ctx.fillRect(x, y, 36, 16);
                }
            }

            ctx.fillStyle = palette.mantle;
            ctx.fillRect(28, 30, W - 56, 16);
            ctx.fillStyle = palette.border;
            ctx.fillRect(28, 46, W - 56, 3);

            ctx.fillStyle = palette.border;
            ctx.fillRect(54, 49, W - 108, H - 56);
            ctx.fillStyle = palette.box;
            ctx.fillRect(58, 53, W - 116, H - 64);

            const glowAlpha = 0.08 + norm * 0.28 + Math.sin(tick * 0.14) * 0.03;
            ctx.fillStyle = `rgba(255, 130, 35, ${clamp(glowAlpha, 0.05, 0.45)})`;
            ctx.fillRect(62, 58, W - 124, H - 72);

            ctx.fillStyle = '#4e2f1a';
            ctx.fillRect(88, 138, 104, 14);
            ctx.fillStyle = '#6b4024';
            ctx.fillRect(96, 132, 88, 10);
            ctx.fillStyle = `rgba(255, 110, 20, ${0.25 + norm * 0.6})`;
            ctx.fillRect(104, 142, 72, 4);

            const flameCount = 5;
            const maxFlameH = 18 + norm * 62;
            for (let i = 0; i < flameCount; i++) {
                const cx = 104 + i * 18;
                const wobble = Math.sin(tick * 0.18 + i * 1.4) * (3 + norm * 4);
                const fh = maxFlameH * (0.72 + 0.28 * Math.sin(tick * 0.22 + i * 2.1));

                ctx.fillStyle = '#ea580c';
                ctx.beginPath();
                ctx.moveTo(cx - 12, 138);
                ctx.lineTo(cx + wobble, 138 - fh);
                ctx.lineTo(cx + 12, 138);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = '#f59e0b';
                ctx.beginPath();
                ctx.moveTo(cx - 8, 138);
                ctx.lineTo(cx + wobble * 0.7, 138 - fh * 0.72);
                ctx.lineTo(cx + 8, 138);
                ctx.closePath();
                ctx.fill();

                ctx.fillStyle = '#fef08a';
                ctx.beginPath();
                ctx.moveTo(cx - 4, 138);
                ctx.lineTo(cx + wobble * 0.4, 138 - fh * 0.4);
                ctx.lineTo(cx + 4, 138);
                ctx.closePath();
                ctx.fill();
            }

            if (Math.random() < 0.06 + norm * 0.28) {
                embers.push({
                    x: 96 + Math.random() * 88,
                    y: 126 + Math.random() * 8,
                    vx: (Math.random() - 0.5) * 0.55,
                    vy: -(0.55 + norm * 0.95 + Math.random() * 0.5),
                    life: 1.0,
                    size: 2 + Math.floor(Math.random() * 2)
                });
            }
            for (let i = embers.length - 1; i >= 0; i--) {
                const e = embers[i];
                e.x += e.vx + Math.sin(tick * 0.1 + i) * 0.15;
                e.y += e.vy;
                e.life -= 0.018;
                if (e.life <= 0 || e.y < 54) {
                    embers.splice(i, 1);
                    continue;
                }
                ctx.fillStyle = `rgba(253, 224, 71, ${clamp(e.life, 0, 1)})`;
                ctx.fillRect(Math.round(e.x), Math.round(e.y), e.size, e.size);
            }

            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(42, 19, 12, 11);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(44, 18, 8, 2);
        }

        drawFrame();
    }

    function updateBellMuteBtn() {
        const btn = document.getElementById('bell-mute-btn');
        if (!btn) return;
        btn.classList.toggle('active', !bellMuted);
        btn.textContent = bellMuted ? t('bell_muted_label') : t('bell_unmute');
    }

    const bellTimers = new Map();
    function highlightBellKey(note, nick) {
        if (!hearthRoot) return;
        const keyBtn = hearthRoot.querySelector(`.bell-key[data-note="${note}"]`);
        if (!keyBtn) return;
        keyBtn.classList.add('active-note');
        const badge = keyBtn.querySelector('.bell-player');
        if (badge) badge.textContent = nick ? nick.slice(0, 10) : '';

        if (bellTimers.has(note)) clearTimeout(bellTimers.get(note));
        bellTimers.set(note, setTimeout(() => {
            keyBtn.classList.remove('active-note');
            if (badge) badge.textContent = '';
        }, 600));
    }

    function buildHearthWidget() {
        if (!hearthRoot) return;
        hearthRoot.innerHTML = `
            <div class="hearth-grid">
                <div class="hearth-fire-col">
                    <canvas id="hearth-canvas" width="280" height="170"></canvas>
                    <div class="hearth-meter-row">
                        <span data-i18n="hearth_warmth"></span>
                        <strong id="hearth-warmth-val">35%</strong>
                        <span class="hearth-sep">•</span>
                        <span data-i18n="hearth_stokes"></span>
                        <strong id="hearth-stokes-val">0</strong>
                    </div>
                    <div class="hearth-bar-track">
                        <div class="hearth-bar-fill" id="hearth-warmth-bar" style="width:35%"></div>
                    </div>
                    <div class="hearth-btn-row">
                        <button type="button" class="hud-btn" id="hearth-stoke-btn" data-i18n="hearth_stoke_btn"></button>
                        <button type="button" class="hud-btn" id="live-cocoa-btn" data-i18n="hearth_cocoa_btn"></button>
                    </div>
                    <div class="hearth-cocoa-line">
                        <span data-i18n="hearth_cocoa_label"></span>
                        <strong id="live-cocoa-count">0</strong>
                    </div>
                    <div class="hearth-last-actor" id="hearth-last-actor" aria-live="polite"></div>
                </div>
                <div class="bell-choir-col">
                    <div class="bell-choir-head">
                        <span data-i18n="bell_title"></span>
                        <button type="button" class="hud-btn" id="bell-mute-btn"></button>
                    </div>
                    <div class="bell-keys" role="group">
                        ${BELL_NOTES.map(b => `
                            <button type="button" class="bell-key" data-note="${b.note}">
                                <span class="bell-note-name">${b.label}</span>
                                <span class="bell-icon" aria-hidden="true">🔔</span>
                                <span class="bell-player"></span>
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        const stokeBtn = document.getElementById('hearth-stoke-btn');
        if (stokeBtn) {
            stokeBtn.addEventListener('click', () => {
                send({ type: 'hearth_stoke' });
                spawnEmberBurst(14);
            });
        }

        const cocoaBtn = document.getElementById('live-cocoa-btn');
        if (cocoaBtn) {
            cocoaBtn.addEventListener('click', () => {
                send({ type: 'cocoa_cheers' });
            });
        }

        const muteBtn = document.getElementById('bell-mute-btn');
        if (muteBtn) {
            muteBtn.addEventListener('click', () => {
                bellMuted = !bellMuted;
                localStorage.setItem('krip_bell_muted', bellMuted ? 'true' : 'false');
                if (!bellMuted) ensureBellCtx(true);
                updateBellMuteBtn();
            });
        }

        hearthRoot.querySelectorAll('.bell-key').forEach(btn => {
            btn.addEventListener('click', () => {
                const note = btn.getAttribute('data-note');
                const freq = BELL_FREQ[note];
                if (freq) playBellTone(freq, true, 0.1);
                highlightBellKey(note, getEffectiveNick());
                send({ type: 'bell_note', note });
            });
        });

        refreshHearthLabels();
        updateHearthDom();
        startHearthAnimation();
    }

    function refreshHearthLabels() {
        if (!hearthRoot) return;
        hearthRoot.querySelectorAll('[data-i18n]').forEach(el => {
            el.textContent = t(el.getAttribute('data-i18n'));
        });
        updateBellMuteBtn();
        updateHearthDom();
    }

    buildHearthWidget();

    window.addEventListener('krip:langchange', () => {
        refreshPresenceLabels();
        refreshTreeLabels();
        refreshHearthLabels();
    });

    // =========================================================================
    // WebSocket Connection Lifecycle & Dispatch
    // =========================================================================
    function applyPresencePayload(p) {
        if (!p || typeof p !== 'object') return;
        users = Array.isArray(p.users) ? p.users : [];
        onlineCount = typeof p.onlineCount === 'number' ? p.onlineCount : users.length;
        lastPresence = { onlineCount, users };
        updatePresenceStatusUi();
        renderPresenceUsers();
    }

    function applyTreePayload(tree) {
        const list = Array.isArray(tree) ? tree : (tree && Array.isArray(tree.ornaments) ? tree.ornaments : []);
        ornaments = list;
        renderTreeOrnaments();
    }

    function applyHearthPayload(h) {
        if (!h || typeof h !== 'object') return;
        const prevStokes = hearthState.stokes || 0;
        hearthState = {
            warmth: typeof h.warmth === 'number' ? h.warmth : hearthState.warmth,
            stokes: typeof h.stokes === 'number' ? h.stokes : hearthState.stokes,
            globalCocoa: typeof h.globalCocoa === 'number' ? h.globalCocoa : hearthState.globalCocoa,
            lastActor: h.lastActor !== undefined ? h.lastActor : hearthState.lastActor
        };
        if (hearthState.stokes > prevStokes) {
            spawnEmberBurst(12);
        }
        updateHearthDom();
    }

    function handleIncoming(raw) {
        let msg;
        try {
            msg = JSON.parse(raw);
        } catch (_) {
            return;
        }
        if (!msg || typeof msg.type !== 'string') return;

        switch (msg.type) {
            case 'welcome':
                clientId = msg.clientId || null;
                connStatus = 'connected';
                lastWelcome = msg;
                if (msg.presence) applyPresencePayload(msg.presence);
                if (msg.tree) applyTreePayload(msg.tree);
                if (msg.hearth) applyHearthPayload(msg.hearth);
                if (msg.rooms) lastRooms = msg.rooms;
                if (msg.leaderboard) lastLeaderboard = msg.leaderboard;
                updatePresenceStatusUi();
                break;

            case 'presence_state':
                applyPresencePayload(msg);
                break;

            case 'wave_event': {
                const nick = msg.nick || (getLang() === 'pl' ? 'Gość' : 'SnowGuest');
                const emoji = msg.emoji || '👋';
                showToastBanner(`${emoji} ${nick} ${t('live_wave_sent')} ${emoji}`, false);
                if (msg.clientId && msg.clientId !== clientId && !bellMuted) {
                    playBellTone(783.99, false, 0.04);
                }
                break;
            }

            case 'tree_state':
                applyTreePayload(msg);
                break;

            case 'tree_twinkle_event':
                triggerTreeTwinkle(msg.nick || '');
                break;

            case 'hearth_state':
                applyHearthPayload(msg);
                break;

            case 'bell_played':
                if (msg.note) {
                    highlightBellKey(msg.note, msg.nick || '');
                    if (msg.clientId !== clientId) {
                        const freq = BELL_FREQ[msg.note];
                        if (freq) playBellTone(freq, false, 0.08);
                    }
                }
                break;

            case 'rooms_state':
                lastRooms = msg;
                break;

            case 'leaderboard_state':
                lastLeaderboard = msg;
                break;

            case 'error_msg': {
                const code = msg.code ? String(msg.code) : '';
                const key = code ? ('err_' + code) : '';
                const localized = key ? t(key) : '';
                const text = (localized && localized !== key) ? localized : (msg.message || 'Error');
                showToastBanner(`⚠️ ${text}`, true);
                break;
            }

            default:
                break;
        }

        emit(msg.type, msg);
    }

    function connect() {
        if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
        }
        if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
            return;
        }

        connStatus = clientId ? 'offline' : 'connecting';
        updatePresenceStatusUi();

        try {
            ws = new WebSocket(WS_URL);
        } catch (_) {
            scheduleReconnect();
            return;
        }

        ws.addEventListener('open', () => {
            backoffMs = 1000;
            connStatus = 'connected';
            updatePresenceStatusUi();
            send({
                type: 'hello',
                nick: getEffectiveNick(),
                mood: currentMood,
                page: location.pathname || '/',
                clientKey
            });
            if (pingTimer) clearInterval(pingTimer);
            pingTimer = setInterval(() => {
                send({ type: 'ping' });
            }, 25000);
            emit('open', {});
        });

        ws.addEventListener('message', (ev) => {
            handleIncoming(ev.data);
        });

        ws.addEventListener('close', () => {
            if (pingTimer) {
                clearInterval(pingTimer);
                pingTimer = null;
            }
            connStatus = 'offline';
            updatePresenceStatusUi();
            emit('close', {});
            scheduleReconnect();
        });

        ws.addEventListener('error', () => {});
    }

    function scheduleReconnect() {
        if (reconnectTimer) return;
        const delay = backoffMs;
        backoffMs = Math.min(5000, backoffMs * 2);
        reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
        }, delay);
    }

    connect();
})();
