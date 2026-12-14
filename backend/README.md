# kripusek.top Real-Time Backend

Asynchronous HTTP + WebSocket backend built with Python `aiohttp` and SQLite (WAL mode) powering the guestbook, shared live features, clicker leaderboard, and 4 multiplayer arcade games.

## Requirements

- Python 3.11+
- `aiohttp` (`python3-aiohttp` on Ubuntu/Debian or `pip install aiohttp`)

## Running Locally

```bash
python3 server.py
```

Environment variables (optional):
- `HOST` (default `127.0.0.1`)
- `PORT` (default `8790`)
- `GUESTBOOK_DB` (default `./guestbook.db` alongside `server.py`)

## HTTP Endpoints

- `GET /api/health` — Returns `{ ok, online, rooms }`
- `GET /api/guestbook` — Returns the latest 50 guestbook entries (`{ id, name, message, created_at }`)
- `POST /api/guestbook` — Validates (`name` max 32, `message` max 280, 15s IP rate limit), persists to SQLite, and broadcasts `gb_entry` over WebSocket
- `GET /api/live/snapshot` — Read-only snapshot `{ onlineCount, users, ornaments, hearth, leaderboard }`

## WebSocket Endpoint (`/ws`)

Supports real-time synchronization for:
- **Presence & Wave** (`hello`, `presence_update`, `wave`)
- **Collaborative Christmas Tree** (`tree_place`, `tree_remove`, `tree_twinkle`, persisted up to 90 ornaments FIFO)
- **Cozy Hearth, Global Cocoa & 8-Bit Bell Choir** (`hearth_stoke`, `cocoa_cheers`, `bell_note`, with background warmth decay)
- **Winter Workshop Clicker Leaderboard** (`clicker_score`, top 15 persisted in `clicker_scores`)
- **Multiplayer Arcade Lobby & 4 Games** (`backend/games.py`):
  - `snowball` — 2P real-time 20Hz arena duel
  - `connect4` — 2P 6×7 strategy
  - `memory` — 2–4P shared memory duel with server-side card redaction
  - `sketch` — 2–6P bilingual PL/EN drawing & guessing
