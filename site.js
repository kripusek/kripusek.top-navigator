// kripusek.top shared helper (snowfall + hit counter)
(function () {
    // 1. Snowfall (off by default on subpages? No, subtle pixel snow on all pages, toggleable)
    const canvas = document.getElementById('snow-canvas');
    const snowBtn = document.getElementById('snow-toggle');
    let snowOn = localStorage.getItem('krip_snow') !== 'off';

    if (canvas) {
        const ctx = canvas.getContext('2d');
        let w = 0, h = 0;
        const flakes = Array.from({ length: 55 }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            s: Math.random() < 0.5 ? 2 : 3,
            vy: Math.random() * 0.9 + 0.4,
            vx: (Math.random() - 0.5) * 0.35
        }));

        function resize() {
            w = canvas.width = window.innerWidth;
            h = canvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        function updateSnowBtn() {
            if (snowBtn) snowBtn.textContent = snowOn ? '[snow: ON]' : '[snow: OFF]';
        }
        updateSnowBtn();

        if (snowBtn) {
            snowBtn.addEventListener('click', function () {
                snowOn = !snowOn;
                localStorage.setItem('krip_snow', snowOn ? 'on' : 'off');
                updateSnowBtn();
                if (!snowOn) ctx.clearRect(0, 0, w, h);
            });
        }

        function tick() {
            if (snowOn) {
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = 'rgba(130, 160, 200, 0.55)';
                for (const f of flakes) {
                    f.y += f.vy;
                    f.x += f.vx;
                    if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
                    if (f.x > w) f.x = 0;
                    if (f.x < 0) f.x = w;
                    ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
                }
            }
            requestAnimationFrame(tick);
        }
        tick();
    }

    // 2. Hit Counter (only increment on index, or show on all pages)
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
})();
