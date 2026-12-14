// Unified Arcade Lobby + 4 Real-Time Multiplayer Games (kripusek.top)
(function () {
    const DICT = {
        pl: {
            arcade_title: 'salon gier multiplayer',
            arcade_connecting: 'łączenie...',
            arcade_online: 'połączono live',
            arcade_offline: 'rozłączono',
            btn_quick_play: '⚡ Szybka gra',
            btn_create_room: '➕ Utwórz pokój',
            join_code_ph: 'KOD (4 zn.)',
            btn_join_code: '🔑 Dołącz',
            btn_refresh_rooms: '🔄 Odśwież',
            open_rooms_title: '🚪 Otwarte pokoje',
            no_open_rooms: 'Brak otwartych pokoi — utwórz nowy albo kliknij Szybka gra!',
            btn_join_room: 'Dołącz',
            btn_start_match: '▶ Start',
            btn_rematch: '🔁 Rewanż',
            btn_leave_room: '🚪 Wyjdź',
            waiting_hint: 'Poczekaj na graczy i naciśnij Start (host), aby rozpocząć.',
            waiting_need_players: 'Potrzeba co najmniej 2 graczy, aby wystartować. Podaj kod znajomemu:',
            waiting_ready_host: 'Gracze gotowi! Kliknij Start, aby zacząć grę.',
            waiting_ready_guest: 'Czekanie na start od hosta...',
            status_waiting: 'oczekiwanie',
            status_playing: 'w trakcie',
            status_finished: 'zakończono',
            you_tag: 'ty',
            host_tag: 'host',
            score_short: 'pkt',
            win_banner: '🏆 Wygrywa:',
            forfeit_banner: '🏆 Wygrana walkowerem:',
            draw_banner: '🤝 Remis!',
            your_turn: '🎯 Twoja tura!',
            opponent_turn: '⏳ Tura gracza:',
            game_snowball_title: 'Bitwa na śnieżki',
            game_snowball_desc: 'Arena 2D na żywo: rzucaj śnieżkami, niszcz lód i zbieraj bonusy.',
            game_connect4_title: 'Świąteczne 4 w rzędzie',
            game_connect4_desc: 'Klasyczna strategia 6×7: ułóż cztery bombki w jednej linii.',
            game_memory_title: 'Świąteczne Memory',
            game_memory_desc: 'Plansza 4×4 dla 2–4 graczy: zapamiętaj i zbierz najwięcej par.',
            game_sketch_title: 'Zimowe Kalambury',
            game_sketch_desc: 'Rysuj i zgaduj zimowe hasła na żywo (PL/EN) w 2–6 osób.',
            sb_throw_btn: '❄️ Rzuć śnieżką!',
            sb_controls_hint: 'WASD / Strzałki: ruch • Mysz + klik lub Spacja: rzut • Telefon: D-pad + dotknij areny',
            c4_drop_hint: 'Kliknij kolumnę, aby wrzucić bombkę',
            mem_locked: '⏳ Chwila, sprawdzam parę...',
            sk_clear: '🧽 Wyczyść',
            sk_eraser: 'Gumka',
            sk_guess_ph: 'Wpisz hasło lub czat...',
            sk_guess_disabled_drawer: 'Teraz rysujesz!',
            sk_guess_disabled_done: 'Hasło odgadnięte!',
            sk_send: 'Wyślij',
            sk_you_draw: '🎨 Rysujesz:',
            sk_guess_word: '🔍 Zgadnij hasło:',
            sk_guessed_msg: '🎉 {nick} odgadł(a) hasło! (+{pts} pkt)',
            sk_round_end_msg: '🔔 Koniec rundy! Hasło to: {word}',
            sk_reason_all: 'Wszyscy odgadli!',
            sk_reason_timeout: 'Czas minął!',
            sk_reason_drawer_left: 'Rysujący wyszedł z pokoju.',
            sk_game_over: '🏁 Koniec gry!',
            err_ws_reconnected: 'Połączenie zostało odświeżone — wrócono do lobby.',
            err_bad_payload: 'Nieprawidłowe dane akcji.',
            err_rate_limited: 'Za szybko! Zwolnij na sekundę.',
            err_room_not_found: 'Nie znaleziono pokoju o takim kodzie.',
            err_room_full: 'Ten pokój jest już pełny.',
            err_room_started: 'Gra w tym pokoju już trwa.',
            err_not_host: 'Tylko host może wykonać tę akcję.',
            err_need_players: 'Potrzeba co najmniej 2 graczy.',
            err_not_your_turn: 'Poczekaj na swoją turę!',
            err_invalid_move: 'Niedozwolony ruch.',
            err_not_drawer: 'Tylko rysujący może teraz rysować.'
        },
        en: {
            arcade_title: 'multiplayer arcade',
            arcade_connecting: 'connecting...',
            arcade_online: 'live connected',
            arcade_offline: 'disconnected',
            btn_quick_play: '⚡ Quick Play',
            btn_create_room: '➕ Create Room',
            join_code_ph: 'CODE (4 ch.)',
            btn_join_code: '🔑 Join',
            btn_refresh_rooms: '🔄 Refresh',
            open_rooms_title: '🚪 Open Rooms',
            no_open_rooms: 'No open rooms right now — create one or click Quick Play!',
            btn_join_room: 'Join',
            btn_start_match: '▶ Start',
            btn_rematch: '🔁 Rematch',
            btn_leave_room: '🚪 Leave',
            waiting_hint: 'Wait for players and press Start (host) to begin.',
            waiting_need_players: 'Need at least 2 players to start. Share room code:',
            waiting_ready_host: 'Players ready! Click Start to launch the match.',
            waiting_ready_guest: 'Waiting for host to start the match...',
            status_waiting: 'waiting',
            status_playing: 'playing',
            status_finished: 'finished',
            you_tag: 'you',
            host_tag: 'host',
            score_short: 'pts',
            win_banner: '🏆 Winner:',
            forfeit_banner: '🏆 Win by forfeit:',
            draw_banner: '🤝 Draw!',
            your_turn: '🎯 Your turn!',
            opponent_turn: '⏳ Turn:',
            game_snowball_title: 'Snowball Duel',
            game_snowball_desc: 'Real-time 2D arena: toss snowballs, shatter ice & grab buffs.',
            game_connect4_title: 'Holiday 4-in-a-Row',
            game_connect4_desc: 'Classic 6×7 strategy: align four festive ornaments in a row.',
            game_memory_title: 'Holiday Memory Duel',
            game_memory_desc: '4×4 board for 2–4 players: flip cards and collect the most pairs.',
            game_sketch_title: 'Winter Sketch & Guess',
            game_sketch_desc: 'Draw and guess winter prompts live (PL/EN) for 2–6 players.',
            sb_throw_btn: '❄️ Throw Snowball!',
            sb_controls_hint: 'WASD / Arrows: move • Mouse + click or Space: throw • Mobile: D-pad + tap arena',
            c4_drop_hint: 'Click a column to drop your ornament',
            mem_locked: '⏳ Checking pair...',
            sk_clear: '🧽 Clear',
            sk_eraser: 'Eraser',
            sk_guess_ph: 'Type guess or chat...',
            sk_guess_disabled_drawer: 'You are drawing!',
            sk_guess_disabled_done: 'You guessed it!',
            sk_send: 'Send',
            sk_you_draw: '🎨 Draw:',
            sk_guess_word: '🔍 Guess:',
            sk_guessed_msg: '🎉 {nick} guessed the word! (+{pts} pts)',
            sk_round_end_msg: '🔔 Round over! Word was: {word}',
            sk_reason_all: 'Everyone guessed!',
            sk_reason_timeout: 'Time is up!',
            sk_reason_drawer_left: 'Drawer left the room.',
            sk_game_over: '🏁 Game Over!',
            err_ws_reconnected: 'Connection refreshed — returned to lobby.',
            err_bad_payload: 'Invalid action payload.',
            err_rate_limited: 'Too fast! Slow down for a moment.',
            err_room_not_found: 'Room code not found.',
            err_room_full: 'That room is already full.',
            err_room_started: 'Match already started in that room.',
            err_not_host: 'Only the host can do that.',
            err_need_players: 'Need at least 2 players to start.',
            err_not_your_turn: 'Wait for your turn!',
            err_invalid_move: 'Invalid move.',
            err_not_drawer: 'Only the drawer can draw right now.'
        }
    };

    if (typeof window.kripRegisterTranslations === 'function') {
        window.kripRegisterTranslations(DICT);
    }

    function getLang() {
        return (typeof window.kripGetLang === 'function') ? window.kripGetLang() : 'pl';
    }

    function t(key) {
        if (typeof window.kripGetText === 'function') {
            const res = window.kripGetText(key);
            if (res && res !== key) return res;
        }
        const lang = getLang();
        return (DICT[lang] && DICT[lang][key]) || DICT.pl[key] || key;
    }

    function getMyId() {
        return (window.kripLive && window.kripLive.getClientId) ? window.kripLive.getClientId() : lastClientId;
    }

    const GAMES = [
        { id: 'snowball', icon: '❄️', cap: '2P', titleKey: 'game_snowball_title', descKey: 'game_snowball_desc' },
        { id: 'connect4', icon: '🔴', cap: '2P', titleKey: 'game_connect4_title', descKey: 'game_connect4_desc' },
        { id: 'memory', icon: '🃏', cap: '2-4P', titleKey: 'game_memory_title', descKey: 'game_memory_desc' },
        { id: 'sketch', icon: '🎨', cap: '2-6P', titleKey: 'game_sketch_title', descKey: 'game_sketch_desc' }
    ];

    // State
    let selectedGame = 'snowball';
    let openRooms = [];
    let currentRoom = null;
    let lastMatchGen = -1;
    let lastClientId = null;
    let noticeState = { text: '', errCode: '', isError: false };

    // DOM refs
    const wsBadge = document.getElementById('arcade-ws-badge');
    const lobbyEl = document.getElementById('arcade-lobby');
    const roomEl = document.getElementById('arcade-room');
    const gamePickerEl = document.getElementById('game-picker');
    const quickPlayBtn = document.getElementById('btn-quick-play');
    const createRoomBtn = document.getElementById('btn-create-room');
    const joinCodeForm = document.getElementById('join-code-form');
    const joinCodeInput = document.getElementById('join-code-input');
    const refreshRoomsBtn = document.getElementById('btn-refresh-rooms');
    const lobbyNoticeEl = document.getElementById('lobby-notice');
    const openRoomsListEl = document.getElementById('open-rooms-list');

    const roomCodeEl = document.getElementById('room-code-display');
    const roomGameEl = document.getElementById('room-game-display');
    const roomStatusEl = document.getElementById('room-status-display');
    const startBtn = document.getElementById('btn-room-start');
    const rematchBtn = document.getElementById('btn-room-rematch');
    const leaveBtn = document.getElementById('btn-room-leave');
    const roomPlayersEl = document.getElementById('room-players-list');
    const roomBannerEl = document.getElementById('room-banner');

    const stages = {
        waiting: document.getElementById('stage-waiting'),
        snowball: document.getElementById('stage-snowball'),
        connect4: document.getElementById('stage-connect4'),
        memory: document.getElementById('stage-memory'),
        sketch: document.getElementById('stage-sketch')
    };
    const waitingHintEl = document.getElementById('waiting-hint');

    function setNotice(opts) {
        noticeState = {
            text: opts.text || '',
            errCode: opts.errCode || '',
            isError: Boolean(opts.isError)
        };
        const msg = noticeState.errCode ? t('err_' + noticeState.errCode) : noticeState.text;
        if (currentRoom && noticeState.isError && roomBannerEl) {
            roomBannerEl.textContent = msg;
            roomBannerEl.className = 'arcade-banner error';
            if (lobbyNoticeEl) { lobbyNoticeEl.textContent = ''; lobbyNoticeEl.className = 'arcade-notice'; }
        } else if (lobbyNoticeEl) {
            lobbyNoticeEl.textContent = msg;
            lobbyNoticeEl.className = 'arcade-notice' + (noticeState.isError ? ' error' : '');
        }
    }

    function clearNotice() {
        noticeState = { text: '', errCode: '', isError: false };
        if (lobbyNoticeEl) {
            lobbyNoticeEl.textContent = '';
            lobbyNoticeEl.className = 'arcade-notice';
        }
    }

    function updateWsBadge() {
        if (!wsBadge) return;
        const connected = Boolean(window.kripLive && window.kripLive.isConnected && window.kripLive.isConnected());
        wsBadge.textContent = t(connected ? 'arcade_online' : 'arcade_offline');
        wsBadge.className = 'tag ' + (connected ? 'green' : 'rose');
    }

    function sendMsg(obj) {
        if (!window.kripLive || !window.kripLive.isConnected || !window.kripLive.isConnected()) {
            setNotice({ text: t('arcade_offline'), isError: true });
            return false;
        }
        window.kripLive.send(obj);
        return true;
    }

    // Game picker rendering
    function renderGamePicker() {
        if (!gamePickerEl) return;
        gamePickerEl.innerHTML = '';
        for (const g of GAMES) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'game-card' + (selectedGame === g.id ? ' selected' : '');
            btn.dataset.game = g.id;

            const top = document.createElement('div');
            top.className = 'game-card-top';
            const title = document.createElement('span');
            title.className = 'game-card-title';
            title.textContent = `${g.icon} ${t(g.titleKey)}`;
            const cap = document.createElement('span');
            cap.className = 'tag blue';
            cap.textContent = g.cap;
            top.appendChild(title);
            top.appendChild(cap);

            const desc = document.createElement('p');
            desc.className = 'game-card-desc';
            desc.textContent = t(g.descKey);

            btn.appendChild(top);
            btn.appendChild(desc);
            btn.addEventListener('click', () => {
                selectedGame = g.id;
                renderGamePicker();
            });
            gamePickerEl.appendChild(btn);
        }
    }

    function getGameDef(gameId) {
        return GAMES.find(g => g.id === gameId) || GAMES[0];
    }

    function renderOpenRooms(rooms) {
        openRooms = Array.isArray(rooms) ? rooms : [];
        if (!openRoomsListEl) return;
        openRoomsListEl.innerHTML = '';
        if (!openRooms.length) {
            const empty = document.createElement('div');
            empty.className = 'controls-hint';
            empty.textContent = t('no_open_rooms');
            openRoomsListEl.appendChild(empty);
            return;
        }
        for (const r of openRooms) {
            const row = document.createElement('div');
            row.className = 'room-row';

            const info = document.createElement('div');
            info.className = 'room-row-info';

            const codeEl = document.createElement('span');
            codeEl.className = 'room-code-pill';
            codeEl.textContent = String(r.code || '----');

            const gDef = getGameDef(r.game);
            const titleEl = document.createElement('strong');
            titleEl.textContent = `${gDef.icon} ${t(gDef.titleKey)}`;

            const hostEl = document.createElement('span');
            hostEl.textContent = `• ${String(r.hostNick || '?')}`;

            const countEl = document.createElement('span');
            countEl.className = 'tag';
            countEl.textContent = `${r.playerCount}/${r.maxPlayers}`;

            const statusEl = document.createElement('span');
            statusEl.className = 'tag ' + (r.status === 'waiting' ? 'green' : 'rose');
            statusEl.textContent = t('status_' + (r.status || 'waiting'));

            info.appendChild(codeEl);
            info.appendChild(titleEl);
            info.appendChild(hostEl);
            info.appendChild(countEl);
            info.appendChild(statusEl);

            const joinBtn = document.createElement('button');
            joinBtn.type = 'button';
            joinBtn.className = 'arcade-btn primary';
            joinBtn.textContent = t('btn_join_room');
            joinBtn.disabled = r.status !== 'waiting' || r.playerCount >= r.maxPlayers;
            joinBtn.addEventListener('click', () => {
                clearNotice();
                sendMsg({ type: 'room_join', code: r.code });
            });

            row.appendChild(info);
            row.appendChild(joinBtn);
            openRoomsListEl.appendChild(row);
        }
    }

    // Lobby controls
    if (quickPlayBtn) {
        quickPlayBtn.addEventListener('click', () => {
            clearNotice();
            sendMsg({ type: 'quick_play', game: selectedGame });
        });
    }
    if (createRoomBtn) {
        createRoomBtn.addEventListener('click', () => {
            clearNotice();
            sendMsg({ type: 'room_create', game: selectedGame });
        });
    }
    if (joinCodeForm) {
        joinCodeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            clearNotice();
            const code = (joinCodeInput ? joinCodeInput.value : '').trim().toUpperCase();
            if (!code) return;
            sendMsg({ type: 'room_join', code });
        });
    }
    if (refreshRoomsBtn) {
        refreshRoomsBtn.addEventListener('click', () => {
            sendMsg({ type: 'rooms_list' });
        });
    }
    if (startBtn) {
        startBtn.addEventListener('click', () => sendMsg({ type: 'room_start' }));
    }
    if (rematchBtn) {
        rematchBtn.addEventListener('click', () => sendMsg({ type: 'room_rematch' }));
    }
    if (leaveBtn) {
        leaveBtn.addEventListener('click', () => sendMsg({ type: 'room_leave' }));
    }

    function getPlayerNick(clientId) {
        if (!currentRoom || !Array.isArray(currentRoom.players)) return '?';
        const p = currentRoom.players.find(pl => pl.clientId === clientId);
        return p ? p.nick : '?';
    }

    function renderPlayersStrip(room) {
        if (!roomPlayersEl) return;
        roomPlayersEl.innerHTML = '';
        const myId = getMyId();
        const st = room.state || {};
        const turnId = st.turnId || st.drawerId || null;

        for (const p of (room.players || [])) {
            const chip = document.createElement('div');
            chip.className = 'player-chip';
            if (room.status === 'playing' && turnId === p.clientId) chip.classList.add('turn');
            if (p.clientId === myId) chip.classList.add('me');
            if (p.connected === false) chip.classList.add('offline');

            let prefix = '';
            if (room.game === 'snowball') prefix = p.seat === 0 ? '🔵 ' : '🔴 ';
            else if (room.game === 'connect4') prefix = p.seat === 0 ? '🔴 ' : '🟢 ';
            else if (room.game === 'sketch' && st.drawerId === p.clientId && room.status === 'playing') prefix = '🎨 ';

            const nameSpan = document.createElement('span');
            nameSpan.textContent = `${prefix}${p.nick}`;
            chip.appendChild(nameSpan);

            if (p.clientId === room.hostId) {
                const hostTag = document.createElement('span');
                hostTag.className = 'tag';
                hostTag.textContent = '👑';
                hostTag.title = t('host_tag');
                chip.appendChild(hostTag);
            }
            if (p.clientId === myId) {
                const youTag = document.createElement('span');
                youTag.className = 'tag blue';
                youTag.textContent = t('you_tag');
                chip.appendChild(youTag);
            }
            if (room.game === 'memory' || room.game === 'sketch') {
                const scTag = document.createElement('span');
                scTag.className = 'tag green';
                scTag.textContent = `${p.score || 0} ${t('score_short')}`;
                chip.appendChild(scTag);
            }

            roomPlayersEl.appendChild(chip);
        }
    }

    function renderRoomBanner(room) {
        if (!roomBannerEl) return;
        roomBannerEl.className = 'arcade-banner';
        const myId = getMyId();
        const st = room.state || {};

        if (room.status === 'waiting') {
            if ((room.players || []).length < 2) {
                roomBannerEl.textContent = `${t('waiting_need_players')} ${room.code}`;
            } else if (room.hostId === myId) {
                roomBannerEl.textContent = t('waiting_ready_host');
            } else {
                roomBannerEl.textContent = t('waiting_ready_guest');
            }
            return;
        }

        if (room.status === 'finished') {
            roomBannerEl.classList.add('win');
            if (room.forfeit && room.winnerId) {
                roomBannerEl.textContent = `${t('forfeit_banner')} ${getPlayerNick(room.winnerId)}`;
            } else if (room.isDraw) {
                roomBannerEl.textContent = t('draw_banner');
            } else if (room.winnerId) {
                roomBannerEl.textContent = `${t('win_banner')} ${getPlayerNick(room.winnerId)}`;
            } else {
                roomBannerEl.textContent = t('status_finished');
            }
            return;
        }

        // Playing status
        if (room.game === 'connect4' || room.game === 'memory') {
            if (st.locked) {
                roomBannerEl.textContent = t('mem_locked');
            } else if (st.turnId === myId) {
                roomBannerEl.textContent = t('your_turn');
            } else {
                roomBannerEl.textContent = `${t('opponent_turn')} ${getPlayerNick(st.turnId)}`;
            }
        } else if (room.game === 'sketch') {
            if (st.drawerId === myId) {
                roomBannerEl.textContent = t('sk_you_draw').replace(':', '');
            } else {
                roomBannerEl.textContent = `${t('sk_guess_word')} ${getPlayerNick(st.drawerId)}`;
            }
        } else {
            roomBannerEl.textContent = '';
        }
    }

    function showRoomView(room) {
        const isNewMatch = !currentRoom || room.code !== currentRoom.code || room.matchGen !== lastMatchGen;
        currentRoom = room;
        lastMatchGen = room.matchGen;

        if (lobbyEl) lobbyEl.classList.add('hidden');
        if (roomEl) roomEl.classList.remove('hidden');

        const myId = getMyId();
        const gDef = getGameDef(room.game);
        if (roomCodeEl) roomCodeEl.textContent = room.code;
        if (roomGameEl) roomGameEl.textContent = `${gDef.icon} ${t(gDef.titleKey)}`;
        if (roomStatusEl) {
            roomStatusEl.textContent = t('status_' + room.status);
            roomStatusEl.className = 'tag ' + (room.status === 'playing' ? 'green' : (room.status === 'finished' ? 'rose' : 'blue'));
        }

        if (startBtn) {
            const showStart = room.status === 'waiting' && room.hostId === myId;
            startBtn.classList.toggle('hidden', !showStart);
            startBtn.disabled = (room.players || []).length < 2;
        }
        if (rematchBtn) {
            const showRematch = room.status === 'finished' && (room.players || []).length >= 2;
            rematchBtn.classList.toggle('hidden', !showRematch);
        }

        renderPlayersStrip(room);
        renderRoomBanner(room);

        // Toggle active stage
        const activeStageKey = room.status === 'waiting' ? 'waiting' : room.game;
        Object.keys(stages).forEach((k) => {
            if (stages[k]) stages[k].classList.toggle('hidden', k !== activeStageKey);
        });

        if (waitingHintEl && room.status === 'waiting') {
            waitingHintEl.textContent = t('waiting_hint');
        }

        if (isNewMatch) {
            resetTransientMatchState(room);
        }

        if (room.status !== 'waiting') {
            if (room.game === 'snowball') syncSnowballFromRoom(room);
            else if (room.game === 'connect4') renderConnect4(room);
            else if (room.game === 'memory') renderMemory(room);
            else if (room.game === 'sketch') syncSketchFromRoom(room, isNewMatch);
        } else {
            stopSnowballLoop();
            stopSketchTimer();
        }
    }

    function exitToLobby() {
        currentRoom = null;
        clearNotice();
        lastMatchGen = -1;
        stopSnowballLoop();
        stopSketchTimer();
        if (roomEl) roomEl.classList.add('hidden');
        if (lobbyEl) lobbyEl.classList.remove('hidden');
        Object.keys(stages).forEach((k) => {
            if (stages[k]) stages[k].classList.add('hidden');
        });
    }

    function resetTransientMatchState(room) {
        sbTickData = null;
        sbInput.dx = 0;
        sbInput.dy = 0;
        sbInput.throwQueued = false;
        Object.keys(sbKeys).forEach(k => { sbKeys[k] = false; });
        Object.keys(sbDpad).forEach(k => { sbDpad[k] = false; });
        c4HoverCol = -1;
        skSecret = null;
        skLastRoundGen = -1;
        if (skChatLogEl) skChatLogEl.innerHTML = '';
        if (skOverlayEl) skOverlayEl.classList.add('hidden');
        if (sbOverlayEl) sbOverlayEl.classList.add('hidden');
        clearSketchCanvasLocal();
        if (room.game === 'snowball' && room.state) {
            sbTickData = room.state;
        }
    }

    // =========================================================
    // GAME 1: SNOWBALL DUEL
    // =========================================================
    const sbCanvas = document.getElementById('snowball-canvas');
    const sbCtx = sbCanvas ? sbCanvas.getContext('2d') : null;
    const sbTimerEl = document.getElementById('sb-timer');
    const sbP1HudEl = document.getElementById('sb-p1-hud');
    const sbP2HudEl = document.getElementById('sb-p2-hud');
    const sbOverlayEl = document.getElementById('sb-overlay');
    const sbDpadEl = document.getElementById('snowball-dpad');
    const sbThrowBtn = document.getElementById('snowball-throw-btn');

    let sbTickData = null;
    let sbLoopId = null;
    const sbKeys = { up: false, down: false, left: false, right: false };
    const sbDpad = { up: false, down: false, left: false, right: false };
    const sbInput = { dx: 0, dy: 0, aimX: 320, aimY: 190, aimDirty: false, throwQueued: false };

    function recomputeSbDir() {
        const up = sbKeys.up || sbDpad.up;
        const down = sbKeys.down || sbDpad.down;
        const left = sbKeys.left || sbDpad.left;
        const right = sbKeys.right || sbDpad.right;
        let dx = (right ? 1 : 0) - (left ? 1 : 0);
        let dy = (down ? 1 : 0) - (up ? 1 : 0);
        if (dx !== 0 && dy !== 0) {
            const inv = 1 / Math.SQRT2;
            dx *= inv;
            dy *= inv;
        }
        sbInput.dx = dx;
        sbInput.dy = dy;
    }

    function sendSbInputNow() {
        if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') return;
        sendMsg({
            type: 'game_action',
            action: 'input',
            dx: sbInput.dx,
            dy: sbInput.dy,
            aimX: Math.round(sbInput.aimX),
            aimY: Math.round(sbInput.aimY),
            throw: sbInput.throwQueued
        });
        sbInput.throwQueued = false;
        sbInput.aimDirty = false;
    }

    function startSnowballLoop() {
        if (sbLoopId) return;
        sbLoopId = setInterval(() => {
            if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') {
                stopSnowballLoop();
                return;
            }
            if (sbInput.dx !== 0 || sbInput.dy !== 0 || sbInput.throwQueued || sbInput.aimDirty) {
                sendSbInputNow();
            }
        }, 50);
    }

    function stopSnowballLoop() {
        if (sbLoopId) {
            clearInterval(sbLoopId);
            sbLoopId = null;
        }
    }

    window.addEventListener('keydown', (e) => {
        if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') return;
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

        const key = e.key;
        const lower = key.toLowerCase();
        if (key === 'ArrowUp' || key === 'ArrowDown' || key === 'ArrowLeft' || key === 'ArrowRight' || key === ' ') {
            e.preventDefault();
        }
        let changed = false;
        if (lower === 'w' || key === 'ArrowUp') { if (!sbKeys.up) changed = true; sbKeys.up = true; }
        else if (lower === 's' || key === 'ArrowDown') { if (!sbKeys.down) changed = true; sbKeys.down = true; }
        else if (lower === 'a' || key === 'ArrowLeft') { if (!sbKeys.left) changed = true; sbKeys.left = true; }
        else if (lower === 'd' || key === 'ArrowRight') { if (!sbKeys.right) changed = true; sbKeys.right = true; }
        else if (key === ' ' && !e.repeat) {
            sbInput.throwQueued = true;
            sendSbInputNow();
            return;
        }
        if (changed) {
            recomputeSbDir();
            sendSbInputNow();
        }
    });

    window.addEventListener('keyup', (e) => {
        const key = e.key;
        const lower = key.toLowerCase();
        let changed = false;
        if (lower === 'w' || key === 'ArrowUp') { if (sbKeys.up) changed = true; sbKeys.up = false; }
        else if (lower === 's' || key === 'ArrowDown') { if (sbKeys.down) changed = true; sbKeys.down = false; }
        else if (lower === 'a' || key === 'ArrowLeft') { if (sbKeys.left) changed = true; sbKeys.left = false; }
        else if (lower === 'd' || key === 'ArrowRight') { if (sbKeys.right) changed = true; sbKeys.right = false; }
        if (changed) {
            recomputeSbDir();
            sendSbInputNow();
        }
    });

    if (sbCanvas) {
        function getSbPoint(ev) {
            const rect = sbCanvas.getBoundingClientRect();
            return {
                x: Math.max(0, Math.min(640, (ev.clientX - rect.left) * (640 / rect.width))),
                y: Math.max(0, Math.min(380, (ev.clientY - rect.top) * (380 / rect.height)))
            };
        }

        sbCanvas.addEventListener('pointermove', (ev) => {
            if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') return;
            const pt = getSbPoint(ev);
            sbInput.aimX = pt.x;
            sbInput.aimY = pt.y;
            sbInput.aimDirty = true;
        });

        sbCanvas.addEventListener('pointerdown', (ev) => {
            if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') return;
            const pt = getSbPoint(ev);
            sbInput.aimX = pt.x;
            sbInput.aimY = pt.y;
            sbInput.throwQueued = true;
            sendSbInputNow();
        });
    }

    if (sbDpadEl) {
        const dpadBtns = sbDpadEl.querySelectorAll('.dpad-btn[data-dir]');
        dpadBtns.forEach((btn) => {
            const dir = btn.dataset.dir;
            if (!['up', 'down', 'left', 'right'].includes(dir)) return;
            const press = (ev) => {
                ev.preventDefault();
                sbDpad[dir] = true;
                btn.classList.add('active');
                recomputeSbDir();
                sendSbInputNow();
            };
            const release = () => {
                if (!sbDpad[dir]) return;
                sbDpad[dir] = false;
                btn.classList.remove('active');
                recomputeSbDir();
                sendSbInputNow();
            };
            btn.addEventListener('pointerdown', press);
            btn.addEventListener('pointerup', release);
            btn.addEventListener('pointercancel', release);
            btn.addEventListener('pointerleave', release);
        });
    }

    if (sbThrowBtn) {
        sbThrowBtn.addEventListener('click', () => {
            if (!currentRoom || currentRoom.game !== 'snowball' || currentRoom.status !== 'playing') return;
            sbInput.throwQueued = true;
            sendSbInputNow();
        });
    }

    function syncSnowballFromRoom(room) {
        if (room.state) sbTickData = room.state;
        if (room.status === 'playing') {
            if (sbOverlayEl) sbOverlayEl.classList.add('hidden');
            startSnowballLoop();
        } else {
            stopSnowballLoop();
            if (sbOverlayEl && room.status === 'finished') {
                sbOverlayEl.classList.remove('hidden');
                if (room.forfeit && room.winnerId) {
                    sbOverlayEl.textContent = `${t('forfeit_banner')} ${getPlayerNick(room.winnerId)}`;
                } else if (room.isDraw) {
                    sbOverlayEl.textContent = t('draw_banner');
                } else if (room.winnerId) {
                    sbOverlayEl.textContent = `${t('win_banner')} ${getPlayerNick(room.winnerId)}`;
                }
            }
        }
        drawSnowballArena(sbTickData);
    }

    function drawSnowballArena(data) {
        if (!sbCtx || !data) return;
        const theme = (typeof window.kripGetTheme === 'function') ? window.kripGetTheme() : 'light';
        const isDark = theme === 'dark';
        const isXmas = theme === 'xmas';

        const bgCol = isXmas ? '#183428' : isDark ? '#1a2639' : '#e8f3ff';
        const gridCol = isXmas ? 'rgba(200, 162, 83, 0.14)' : isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(37, 99, 235, 0.08)';
        const inkCol = isDark || isXmas ? '#f1f5f9' : '#1e2430';

        sbCtx.fillStyle = bgCol;
        sbCtx.fillRect(0, 0, 640, 380);

        // Snow field grid
        sbCtx.strokeStyle = gridCol;
        sbCtx.lineWidth = 1;
        for (let x = 32; x < 640; x += 32) {
            sbCtx.beginPath(); sbCtx.moveTo(x, 0); sbCtx.lineTo(x, 380); sbCtx.stroke();
        }
        for (let y = 32; y < 380; y += 32) {
            sbCtx.beginPath(); sbCtx.moveTo(0, y); sbCtx.lineTo(640, y); sbCtx.stroke();
        }
        sbCtx.setLineDash([6, 6]);
        sbCtx.strokeStyle = gridCol;
        sbCtx.lineWidth = 2;
        sbCtx.beginPath(); sbCtx.moveTo(320, 0); sbCtx.lineTo(320, 380); sbCtx.stroke();
        sbCtx.setLineDash([]);

        // Destructible ice blocks
        for (const b of (data.blocks || [])) {
            if (b.hp <= 0) continue;
            const ratio = Math.max(0.25, (b.hp || 1) / (b.maxHp || 4));
            sbCtx.fillStyle = isDark ? `rgba(125, 211, 252, ${0.35 + ratio * 0.4})` : `rgba(147, 197, 253, ${0.45 + ratio * 0.45})`;
            sbCtx.fillRect(b.x, b.y, b.w, b.h);
            sbCtx.strokeStyle = '#0284c7';
            sbCtx.lineWidth = 2;
            sbCtx.strokeRect(b.x, b.y, b.w, b.h);
            if (b.hp < (b.maxHp || 4)) {
                sbCtx.strokeStyle = '#1e3a8a';
                sbCtx.lineWidth = 1.5;
                sbCtx.beginPath();
                sbCtx.moveTo(b.x + 6, b.y + 8);
                sbCtx.lineTo(b.x + b.w * 0.6, b.y + b.h * 0.5);
                sbCtx.lineTo(b.x + b.w - 6, b.y + b.h - 10);
                sbCtx.stroke();
            }
        }

        // Power-ups
        for (const pu of (data.powerups || [])) {
            sbCtx.save();
            sbCtx.fillStyle = pu.kind === 'shield' ? '#bfdbfe' : pu.kind === 'rapid' ? '#fef08a' : '#fecaca';
            sbCtx.strokeStyle = '#1e2430';
            sbCtx.lineWidth = 2;
            sbCtx.beginPath();
            sbCtx.arc(pu.x, pu.y, pu.r || 14, 0, Math.PI * 2);
            sbCtx.fill();
            sbCtx.stroke();
            sbCtx.font = '15px sans-serif';
            sbCtx.textAlign = 'center';
            sbCtx.textBaseline = 'middle';
            const ico = pu.kind === 'shield' ? '🛡️' : pu.kind === 'rapid' ? '⚡' : '❤️';
            sbCtx.fillText(ico, pu.x, pu.y + 1);
            sbCtx.restore();
        }

        const nowMs = data.serverTime || Date.now();
        const myId = getMyId();
        const players = data.players || [];

        // Players
        for (const pl of players) {
            const isP1 = pl.seat === 0;
            const scarfCol = isP1 ? '#2563eb' : '#dc2626';
            const hasShield = pl.shieldUntil && pl.shieldUntil > nowMs;
            const hasRapid = pl.rapidUntil && pl.rapidUntil > nowMs;

            if (pl.clientId === myId && typeof pl.aimAngle === 'number') {
                sbCtx.save();
                sbCtx.setLineDash([4, 5]);
                sbCtx.strokeStyle = isP1 ? 'rgba(37, 99, 235, 0.55)' : 'rgba(220, 38, 38, 0.55)';
                sbCtx.lineWidth = 2;
                sbCtx.beginPath();
                sbCtx.moveTo(pl.x, pl.y);
                sbCtx.lineTo(pl.x + Math.cos(pl.aimAngle) * 52, pl.y + Math.sin(pl.aimAngle) * 52);
                sbCtx.stroke();
                sbCtx.restore();
            }

            if (hasShield) {
                sbCtx.save();
                sbCtx.strokeStyle = '#38bdf8';
                sbCtx.lineWidth = 3;
                sbCtx.beginPath();
                sbCtx.arc(pl.x, pl.y, 23, 0, Math.PI * 2);
                sbCtx.stroke();
                sbCtx.restore();
            }

            sbCtx.fillStyle = '#ffffff';
            sbCtx.strokeStyle = '#1e2430';
            sbCtx.lineWidth = 2.5;
            sbCtx.beginPath();
            sbCtx.arc(pl.x, pl.y, 16, 0, Math.PI * 2);
            sbCtx.fill();
            sbCtx.stroke();

            sbCtx.strokeStyle = scarfCol;
            sbCtx.lineWidth = 5;
            sbCtx.beginPath();
            sbCtx.arc(pl.x, pl.y, 12, 0.25 * Math.PI, 0.85 * Math.PI);
            sbCtx.stroke();

            const ang = typeof pl.aimAngle === 'number' ? pl.aimAngle : (isP1 ? 0 : Math.PI);
            const ex = pl.x + Math.cos(ang) * 6;
            const ey = pl.y + Math.sin(ang) * 6;
            sbCtx.fillStyle = '#1e2430';
            sbCtx.beginPath();
            sbCtx.arc(ex, ey, 3, 0, Math.PI * 2);
            sbCtx.fill();

            sbCtx.font = 'bold 11px "Courier New", monospace';
            sbCtx.textAlign = 'center';
            sbCtx.fillStyle = inkCol;
            const label = getPlayerNick(pl.clientId) + (hasRapid ? ' ⚡' : '');
            sbCtx.fillText(label, pl.x, pl.y - 24);
        }

        // Snowballs
        for (const sb of (data.snowballs || [])) {
            sbCtx.fillStyle = '#ffffff';
            sbCtx.strokeStyle = sb.seat === 0 ? '#1d4ed8' : '#b91c1c';
            sbCtx.lineWidth = 2;
            sbCtx.beginPath();
            sbCtx.arc(sb.x, sb.y, sb.r || 7, 0, Math.PI * 2);
            sbCtx.fill();
            sbCtx.stroke();
        }

        if (sbTimerEl) sbTimerEl.textContent = `⏱️ ${Math.max(0, Math.ceil(data.timeLeft || 0))}s`;
        const p1 = players.find(p => p.seat === 0);
        const p2 = players.find(p => p.seat === 1);
        if (sbP1HudEl && p1) {
            const hearts = '❤️'.repeat(Math.max(0, p1.hp)) + '🖤'.repeat(Math.max(0, (p1.maxHp || 5) - p1.hp));
            sbP1HudEl.textContent = `🔵 ${getPlayerNick(p1.clientId)}: ${hearts}`;
        }
        if (sbP2HudEl && p2) {
            const hearts = '❤️'.repeat(Math.max(0, p2.hp)) + '🖤'.repeat(Math.max(0, (p2.maxHp || 5) - p2.hp));
            sbP2HudEl.textContent = `🔴 ${getPlayerNick(p2.clientId)}: ${hearts}`;
        }
    }

    // =========================================================
    // GAME 2: HOLIDAY 4-IN-A-ROW
    // =========================================================
    const c4BoardEl = document.getElementById('connect4-board');
    const c4StatusEl = document.getElementById('c4-status-bar');
    let c4HoverCol = -1;

    function renderConnect4(room) {
        if (!c4BoardEl || !room || !room.state) return;
        const st = room.state;
        const rows = st.rows || 6;
        const cols = st.cols || 7;
        const board = st.board || [];
        const myId = getMyId();
        const isMyTurn = room.status === 'playing' && st.turnId === myId;
        const myPlayer = (room.players || []).find(p => p.clientId === myId);
        const myToken = myPlayer && myPlayer.seat === 0 ? '🔴' : '🟢';

        if (c4StatusEl) {
            if (room.status === 'playing') {
                c4StatusEl.textContent = isMyTurn ? `${t('your_turn')} (${t('c4_drop_hint')})` : `${t('opponent_turn')} ${getPlayerNick(st.turnId)}`;
            } else {
                c4StatusEl.textContent = roomBannerEl ? roomBannerEl.textContent : '';
            }
        }

        const winSet = new Set((st.winCells || []).map(([r, c]) => `${r},${c}`));
        const seatById = {};
        for (const p of (room.players || [])) seatById[p.clientId] = p.seat;

        let previewRow = -1;
        if (isMyTurn && c4HoverCol >= 0 && c4HoverCol < cols) {
            for (let r = rows - 1; r >= 0; r--) {
                if (!board[r] || board[r][c4HoverCol] === null) {
                    previewRow = r;
                    break;
                }
            }
        }

        c4BoardEl.innerHTML = '';
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const owner = board[r] ? board[r][c] : null;
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'c4-cell';
                cell.dataset.row = String(r);
                cell.dataset.col = String(c);

                if (isMyTurn && c === c4HoverCol) cell.classList.add('col-hover');
                if (st.lastMove && st.lastMove.r === r && st.lastMove.c === c) cell.classList.add('last');
                if (winSet.has(`${r},${c}`)) cell.classList.add('win');

                if (owner) {
                    cell.textContent = seatById[owner] === 0 ? '🔴' : '🟢';
                } else if (isMyTurn && r === previewRow && c === c4HoverCol) {
                    cell.textContent = myToken;
                    cell.classList.add('preview');
                }

                cell.disabled = !isMyTurn || (board[0] && board[0][c] !== null);
                cell.addEventListener('mouseenter', () => {
                    if (c4HoverCol !== c) {
                        c4HoverCol = c;
                        renderConnect4(currentRoom);
                    }
                });
                cell.addEventListener('click', () => {
                    if (!currentRoom || currentRoom.game !== 'connect4' || currentRoom.status !== 'playing') return;
                    sendMsg({ type: 'game_action', action: 'drop', col: c });
                });

                c4BoardEl.appendChild(cell);
            }
        }
    }

    if (c4BoardEl) {
        c4BoardEl.addEventListener('mouseleave', () => {
            if (c4HoverCol !== -1) {
                c4HoverCol = -1;
                if (currentRoom && currentRoom.game === 'connect4') renderConnect4(currentRoom);
            }
        });
    }

    // =========================================================
    // GAME 3: HOLIDAY MEMORY DUEL
    // =========================================================
    const memBoardEl = document.getElementById('memory-board');
    const memStatusEl = document.getElementById('mem-status-bar');

    function renderMemory(room) {
        if (!memBoardEl || !room || !room.state) return;
        const st = room.state;
        const myId = getMyId();
        const isMyTurn = room.status === 'playing' && st.turnId === myId && !st.locked;

        if (memStatusEl) {
            if (room.status === 'playing') {
                if (st.locked) memStatusEl.textContent = t('mem_locked');
                else if (st.turnId === myId) memStatusEl.textContent = t('your_turn');
                else memStatusEl.textContent = `${t('opponent_turn')} ${getPlayerNick(st.turnId)}`;
            } else {
                memStatusEl.textContent = roomBannerEl ? roomBannerEl.textContent : '';
            }
        }

        memBoardEl.classList.toggle('locked', Boolean(st.locked));
        memBoardEl.innerHTML = '';

        for (const card of (st.cards || [])) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mem-card';
            btn.dataset.index = String(card.index);

            const showFace = card.icon !== null && (card.revealed || card.matched);
            if (card.revealed) btn.classList.add('revealed');
            if (card.matched) btn.classList.add('matched');

            const faceSpan = document.createElement('span');
            faceSpan.textContent = showFace ? card.icon : '❄️';
            btn.appendChild(faceSpan);

            if (card.matched && card.ownerId) {
                const ownerTag = document.createElement('span');
                ownerTag.className = 'mem-owner-tag';
                ownerTag.textContent = getPlayerNick(card.ownerId);
                btn.appendChild(ownerTag);
            }

            btn.disabled = !isMyTurn || Boolean(card.revealed) || Boolean(card.matched);
            btn.addEventListener('click', () => {
                if (!currentRoom || currentRoom.game !== 'memory' || currentRoom.status !== 'playing') return;
                sendMsg({ type: 'game_action', action: 'flip', index: card.index });
            });

            memBoardEl.appendChild(btn);
        }
    }

    // =========================================================
    // GAME 4: WINTER SKETCH & GUESS
    // =========================================================
    const skCanvas = document.getElementById('sketch-canvas');
    const skCtx = skCanvas ? skCanvas.getContext('2d') : null;
    const skRoundEl = document.getElementById('sk-round');
    const skPromptEl = document.getElementById('sk-prompt-banner');
    const skTimerEl = document.getElementById('sk-timer');
    const skToolsEl = document.getElementById('sketch-tools');
    const skColorsEl = document.getElementById('sk-colors');
    const skSizesEl = document.getElementById('sk-sizes');
    const skClearBtn = document.getElementById('sk-clear-btn');
    const skChatLogEl = document.getElementById('sketch-chat-log');
    const skChatForm = document.getElementById('sketch-chat-form');
    const skChatInput = document.getElementById('sketch-chat-input');
    const skChatSend = document.getElementById('sketch-chat-send');
    const skOverlayEl = document.getElementById('sk-overlay');

    const SK_COLORS = ['#1b1b1b', '#c0392b', '#2980b9', '#27ae60', '#e67e22', '#f1c40f', '#8e44ad', '#8b5a2b', '#fffdf9'];
    const SK_SIZES = [3, 6, 11, 16];

    let skColor = '#1b1b1b';
    let skSize = 6;
    let skDrawing = false;
    let skPrevX = 0;
    let skPrevY = 0;
    let skLastEmitAt = 0;
    let skSecret = null;
    let skLastRoundGen = -1;
    let skCountdownId = null;
    let skLocalTimeLeft = 60;

    function buildSketchPalette() {
        if (skColorsEl) {
            skColorsEl.innerHTML = '';
            for (const c of SK_COLORS) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sk-color-btn' + (c === skColor ? ' active' : '');
                btn.style.background = c;
                if (c === '#fffdf9') { btn.dataset.eraser = '1'; btn.title = t('sk_eraser'); btn.setAttribute('aria-label', t('sk_eraser')); } else { btn.title = c; }
                btn.addEventListener('click', () => {
                    skColor = c;
                    skColorsEl.querySelectorAll('.sk-color-btn').forEach(b => b.classList.toggle('active', b === btn));
                });
                skColorsEl.appendChild(btn);
            }
        }
        if (skSizesEl) {
            skSizesEl.innerHTML = '';
            for (const s of SK_SIZES) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sk-size-btn' + (s === skSize ? ' active' : '');
                btn.textContent = `${s}px`;
                btn.addEventListener('click', () => {
                    skSize = s;
                    skSizesEl.querySelectorAll('.sk-size-btn').forEach(b => b.classList.toggle('active', b === btn));
                });
                skSizesEl.appendChild(btn);
            }
        }
    }

    function clearSketchCanvasLocal() {
        if (!skCtx) return;
        skCtx.fillStyle = '#fffdf9';
        skCtx.fillRect(0, 0, 600, 360);
    }

    function drawSketchStrokeLocal(x0, y0, x1, y1, color, size) {
        if (!skCtx) return;
        skCtx.save();
        skCtx.strokeStyle = color || '#1b1b1b';
        skCtx.lineWidth = size || 6;
        skCtx.lineCap = 'round';
        skCtx.lineJoin = 'round';
        skCtx.beginPath();
        skCtx.moveTo(x0, y0);
        skCtx.lineTo(x1, y1);
        skCtx.stroke();
        skCtx.restore();
    }

    function stopSketchTimer() {
        if (skCountdownId) {
            clearInterval(skCountdownId);
            skCountdownId = null;
        }
    }

    function startSketchTimer(seconds) {
        stopSketchTimer();
        skLocalTimeLeft = Math.max(0, Math.round(seconds || 0));
        if (skTimerEl) skTimerEl.textContent = `⏱️ ${skLocalTimeLeft}s`;
        skCountdownId = setInterval(() => {
            if (!currentRoom || currentRoom.game !== 'sketch' || currentRoom.status !== 'playing') {
                stopSketchTimer();
                return;
            }
            if (skLocalTimeLeft > 0) skLocalTimeLeft -= 1;
            if (skTimerEl) skTimerEl.textContent = `⏱️ ${skLocalTimeLeft}s`;
        }, 1000);
    }

    function appendSketchChat(text, cls) {
        if (!skChatLogEl) return;
        while (skChatLogEl.childElementCount >= 80) {
            skChatLogEl.removeChild(skChatLogEl.firstElementChild);
        }
        const div = document.createElement('div');
        div.className = 'sk-chat-line' + (cls ? ' ' + cls : '');
        div.textContent = text;
        skChatLogEl.appendChild(div);
        skChatLogEl.scrollTop = skChatLogEl.scrollHeight;
    }

    function updateSketchPromptUi() {
        if (!currentRoom || currentRoom.game !== 'sketch') return;
        const st = currentRoom.state || {};
        const myId = getMyId();
        const lang = getLang();
        const isDrawer = st.drawerId === myId;
        const alreadyGuessed = Array.isArray(st.guessedIds) && st.guessedIds.includes(myId);

        if (skRoundEl) {
            skRoundEl.textContent = `${st.round || 1} / ${st.totalRounds || 1}`;
        }
        if (skPromptEl) {
            if (isDrawer && skSecret && skSecret.roundGen === st.roundGen) {
                const word = lang === 'pl' ? skSecret.pl : skSecret.en;
                skPromptEl.textContent = `${t('sk_you_draw')} ${word}`;
            } else {
                const mask = lang === 'pl' ? (st.maskPl || '') : (st.maskEn || '');
                skPromptEl.textContent = `${t('sk_guess_word')} ${mask}`;
            }
        }
        if (skToolsEl) {
            const canDraw = currentRoom.status === 'playing' && isDrawer;
            skToolsEl.classList.toggle('disabled', !canDraw);
            if (skClearBtn) skClearBtn.disabled = !canDraw;
        }
        if (skChatInput && skChatSend) {
            const disableInput = currentRoom.status !== 'playing' || isDrawer || alreadyGuessed;
            skChatInput.disabled = disableInput;
            skChatSend.disabled = disableInput;
            if (isDrawer) {
                skChatInput.placeholder = t('sk_guess_disabled_drawer');
            } else if (alreadyGuessed) {
                skChatInput.placeholder = t('sk_guess_disabled_done');
            } else {
                skChatInput.placeholder = t('sk_guess_ph');
            }
        }
    }

    function syncSketchFromRoom(room, isNewMatch) {
        const st = room.state || {};
        if (isNewMatch || (typeof st.roundGen === 'number' && st.roundGen !== skLastRoundGen)) {
            if (typeof st.roundGen === 'number') skLastRoundGen = st.roundGen;
            if (skSecret && skSecret.roundGen !== st.roundGen) skSecret = null;
            clearSketchCanvasLocal();
            if (skOverlayEl) skOverlayEl.classList.add('hidden');
        }
        if (room.status === 'playing') {
            startSketchTimer(st.timeLeft != null ? st.timeLeft : 60);
        } else {
            stopSketchTimer();
        }
        updateSketchPromptUi();
    }

    if (skCanvas) {
        function getSkPoint(ev) {
            const rect = skCanvas.getBoundingClientRect();
            return {
                x: Math.max(0, Math.min(600, (ev.clientX - rect.left) * (600 / rect.width))),
                y: Math.max(0, Math.min(360, (ev.clientY - rect.top) * (360 / rect.height)))
            };
        }

        skCanvas.addEventListener('pointerdown', (ev) => {
            if (!currentRoom || currentRoom.game !== 'sketch' || currentRoom.status !== 'playing') return;
            const st = currentRoom.state || {};
            if (st.drawerId !== getMyId()) return;
            skDrawing = true;
            skCanvas.setPointerCapture(ev.pointerId);
            const pt = getSkPoint(ev);
            skPrevX = pt.x;
            skPrevY = pt.y;
            drawSketchStrokeLocal(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, skColor, skSize);
            sendMsg({
                type: 'game_action',
                action: 'stroke',
                x0: Math.round(pt.x),
                y0: Math.round(pt.y),
                x1: Math.round(pt.x),
                y1: Math.round(pt.y),
                color: skColor,
                size: skSize
            });
            skLastEmitAt = performance.now();
        });

        skCanvas.addEventListener('pointermove', (ev) => {
            if (!skDrawing) return;
            if (!currentRoom || currentRoom.game !== 'sketch' || currentRoom.status !== 'playing') {
                skDrawing = false;
                return;
            }
            const pt = getSkPoint(ev);
            const dist = Math.hypot(pt.x - skPrevX, pt.y - skPrevY);
            const now = performance.now();
            if (dist < 2 || now - skLastEmitAt < 18) return;

            drawSketchStrokeLocal(skPrevX, skPrevY, pt.x, pt.y, skColor, skSize);
            sendMsg({
                type: 'game_action',
                action: 'stroke',
                x0: Math.round(skPrevX),
                y0: Math.round(skPrevY),
                x1: Math.round(pt.x),
                y1: Math.round(pt.y),
                color: skColor,
                size: skSize
            });
            skPrevX = pt.x;
            skPrevY = pt.y;
            skLastEmitAt = now;
        });

        const stopSkDraw = () => { skDrawing = false; };
        skCanvas.addEventListener('pointerup', stopSkDraw);
        skCanvas.addEventListener('pointercancel', stopSkDraw);
    }

    if (skClearBtn) {
        skClearBtn.addEventListener('click', () => {
            if (!currentRoom || currentRoom.game !== 'sketch' || currentRoom.status !== 'playing') return;
            if ((currentRoom.state || {}).drawerId !== getMyId()) return;
            clearSketchCanvasLocal();
            sendMsg({ type: 'game_action', action: 'clear_canvas' });
        });
    }

    if (skChatForm) {
        skChatForm.addEventListener('submit', (ev) => {
            ev.preventDefault();
            if (!currentRoom || currentRoom.game !== 'sketch' || currentRoom.status !== 'playing') return;
            const text = (skChatInput ? skChatInput.value : '').trim();
            if (!text) return;
            sendMsg({ type: 'game_action', action: 'guess', text });
            if (skChatInput) skChatInput.value = '';
        });
    }

    function handleGameEvent(msg) {
        if (!msg || !currentRoom || msg.code !== currentRoom.code) return;
        const kind = msg.kind;
        const p = msg.payload || {};

        if (msg.game === 'snowball' && kind === 'tick') {
            sbTickData = p;
            drawSnowballArena(sbTickData);
            return;
        }

        if (msg.game === 'sketch') {
            if (kind === 'prompt_secret') {
                skSecret = p;
                updateSketchPromptUi();
            } else if (kind === 'round_start') {
                currentRoom.state = Object.assign({}, currentRoom.state || {}, {
                    round: p.round,
                    totalRounds: p.totalRounds,
                    roundGen: p.roundGen,
                    drawerId: p.drawerId,
                    maskPl: p.maskPl,
                    maskEn: p.maskEn,
                    guessedIds: [],
                    timeLeft: p.timeLeft
                });
                if (skLastRoundGen !== p.roundGen) {
                    skLastRoundGen = p.roundGen;
                    clearSketchCanvasLocal();
                }
                if (skSecret && skSecret.roundGen !== p.roundGen) skSecret = null;
                if (skOverlayEl) skOverlayEl.classList.add('hidden');
                startSketchTimer(p.timeLeft);
                renderPlayersStrip(currentRoom);
                renderRoomBanner(currentRoom);
                updateSketchPromptUi();
            } else if (kind === 'stroke') {
                if (p.clientId !== getMyId()) {
                    drawSketchStrokeLocal(p.x0, p.y0, p.x1, p.y1, p.color, p.size);
                }
            } else if (kind === 'clear_canvas') {
                clearSketchCanvasLocal();
            } else if (kind === 'guess_correct') {
                if (currentRoom.state && Array.isArray(p.guessedIds)) {
                    currentRoom.state.guessedIds = p.guessedIds;
                }
                const line = t('sk_guessed_msg')
                    .replace('{nick}', String(p.nick || '?'))
                    .replace('{pts}', String(p.points || 10));
                appendSketchChat(line, 'correct');
                updateSketchPromptUi();
            } else if (kind === 'chat') {
                appendSketchChat(`${String(p.nick || '?')}: ${String(p.text || '')}`, '');
            } else if (kind === 'round_end') {
                stopSketchTimer();
                const word = getLang() === 'pl' ? p.wordPl : p.wordEn;
                const msgTxt = t('sk_round_end_msg').replace('{word}', String(word || '?'));
                appendSketchChat(msgTxt, 'system');
                if (skOverlayEl) {
                    skOverlayEl.classList.remove('hidden');
                    const reasonKey = p.reason === 'all_guessed' ? 'sk_reason_all' : (p.reason === 'drawer_left' ? 'sk_reason_drawer_left' : 'sk_reason_timeout');
                    skOverlayEl.textContent = `${t(reasonKey)} — ${word}`;
                }
            } else if (kind === 'game_over') {
                stopSketchTimer();
                if (skOverlayEl) {
                    skOverlayEl.classList.remove('hidden');
                    const lines = [t('sk_game_over')];
                    if (p.winnerId) {
                        lines.push(`${t('win_banner')} ${getPlayerNick(p.winnerId)}`);
                    }
                    if (Array.isArray(p.scores)) {
                        lines.push(p.scores.map((s, idx) => `#${idx + 1} ${s.nick}: ${s.score}`).join(' • '));
                    }
                    skOverlayEl.textContent = lines.join('\n');
                }
            }
        }
    }

    // Wire up kripLive events
    if (window.kripLive) {
        const live = window.kripLive;
        live.on('welcome', (msg) => {
            updateWsBadge();
            if (currentRoom && lastClientId && msg && msg.clientId && msg.clientId !== lastClientId) {
                exitToLobby();
                setNotice({ errCode: 'ws_reconnected', isError: true });
            }
            if (msg && msg.clientId) lastClientId = msg.clientId;
            if (msg && msg.rooms && Array.isArray(msg.rooms.rooms)) {
                renderOpenRooms(msg.rooms.rooms);
            }
        });
        live.on('rooms_state', (msg) => {
            if (msg && Array.isArray(msg.rooms)) renderOpenRooms(msg.rooms);
        });
        live.on('room_joined', (msg) => {
            clearNotice();
            if (msg && msg.room) showRoomView(msg.room);
        });
        live.on('room_state', (msg) => {
            if (msg && msg.room) showRoomView(msg.room);
        });
        live.on('room_left', () => {
            exitToLobby();
            sendMsg({ type: 'rooms_list' });
        });
        live.on('game_event', handleGameEvent);
        live.on('error_msg', (msg) => {
            const code = (msg && msg.code) ? String(msg.code) : '';
            setNotice({ errCode: code, text: (msg && msg.message) || code, isError: true });
        });

        if (live.isConnected && live.isConnected()) {
            live.send({ type: 'rooms_list' });
        }
    }

    // Keep WS badge synchronized if connection drops/recovers
    setInterval(updateWsBadge, 1500);

    // Language & Theme listeners
    window.addEventListener('krip:langchange', () => {
        updateWsBadge();
        renderGamePicker();
        renderOpenRooms(openRooms);
        if (skColorsEl) {
            skColorsEl.querySelectorAll('[data-eraser="1"]').forEach(b => {
                b.title = t('sk_eraser');
                b.setAttribute('aria-label', t('sk_eraser'));
            });
        }
        if (noticeState.errCode || noticeState.text) {
            setNotice(noticeState);
        }
        if (currentRoom) {
            showRoomView(currentRoom);
        }
    });

    window.addEventListener('krip:themechange', () => {
        if (currentRoom && currentRoom.game === 'snowball' && sbTickData) {
            drawSnowballArena(sbTickData);
        }
    });

    // Init
    updateWsBadge();
    renderGamePicker();
    renderOpenRooms(openRooms);
    buildSketchPalette();
    clearSketchCanvasLocal();
})();
