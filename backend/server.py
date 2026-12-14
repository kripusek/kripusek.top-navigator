import asyncio
import json
import math
import os
import re
import secrets
import sqlite3
import time
from collections import deque
from contextlib import contextmanager
from dataclasses import dataclass, field
from typing import Any, Optional

from aiohttp import WSMsgType, web

from games import RoomManager, is_finite_num

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get("GUESTBOOK_DB", os.path.join(BASE_DIR, "guestbook.db"))
HOST = os.environ.get("HOST", "127.0.0.1")
PORT = int(os.environ.get("PORT", "8790"))

ALLOWED_MOODS = {"cocoa", "snow", "arcade", "coding"}
ALLOWED_WAVES = {"👋", "❄️", "🔔", "☕", "🎄"}
ALLOWED_ORNAMENTS = {"red", "gold", "blue", "star", "ribbon", "candle", "gift", "snow"}
ALLOWED_BELLS = {"C5", "D5", "E5", "G5", "A5", "C6", "D6", "E6"}
MAX_ORNAMENTS = 90

RATE_LIMIT: dict[str, float] = {}


def sanitize_nick(raw: Any, fallback: str = "SnowGuest") -> str:
    if not isinstance(raw, str):
        return fallback
    cleaned = re.sub(r"[\x00-\x1f\x7f]", "", raw)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()[:20]
    return cleaned or fallback


def sanitize_page(raw: Any) -> str:
    if not isinstance(raw, str):
        return "home"
    cleaned = re.sub(r"[^A-Za-z0-9_-]", "", raw.strip())[:24]
    return cleaned or "home"


def sanitize_client_key(raw: Any) -> Optional[str]:
    if not isinstance(raw, str):
        return None
    s = raw.strip()
    if re.fullmatch(r"[A-Za-z0-9_-]{8,32}", s):
        return s
    return None


def clamp_tree_coords(x: float, y: float) -> tuple[float, float]:
    y = max(0.12, min(0.94, y))
    if 0.78 < y < 0.80:
        y = 0.78 if y < 0.79 else 0.80
    if y <= 0.78:
        max_dx = 0.06 + (y - 0.12) * 0.56
        x = max(0.50 - max_dx, min(0.50 + max_dx, x))
    else:
        x = max(0.22, min(0.78, x))
    return round(x, 4), round(y, 4)


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA busy_timeout=5000")
        with conn:
            yield conn
    finally:
        conn.close()


def init_db() -> None:
    db_dir = os.path.dirname(DB_PATH)
    if db_dir:
        os.makedirs(db_dir, exist_ok=True)
    with get_conn() as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("""
            CREATE TABLE IF NOT EXISTS entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M', 'now', 'localtime'))
            )
        """)
        count = conn.execute("SELECT COUNT(*) FROM entries").fetchone()[0]
        if count == 0:
            conn.execute(
                "INSERT INTO entries (name, message, created_at) VALUES (?, ?, ?)",
                ("kripusek", "Welcome to the kripusek.top guestbook! Leave a note below.", "2026-12-14 15:00"),
            )
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tree_ornaments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                x REAL NOT NULL,
                y REAL NOT NULL,
                kind TEXT NOT NULL,
                nick TEXT NOT NULL,
                owner_key TEXT NOT NULL,
                created_at INTEGER NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS shared_counters (
                key TEXT PRIMARY KEY,
                value INTEGER NOT NULL DEFAULT 0
            )
        """)
        conn.execute(
            "INSERT OR IGNORE INTO shared_counters (key, value) VALUES ('hearth_stokes', 0), ('global_cocoa', 0)"
        )
        conn.execute("""
            CREATE TABLE IF NOT EXISTS clicker_scores (
                owner_key TEXT PRIMARY KEY,
                nick TEXT NOT NULL,
                score REAL NOT NULL,
                stars INTEGER NOT NULL DEFAULT 0,
                updated_at INTEGER NOT NULL
            )
        """)
        conn.commit()


def db_fetch_guestbook() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, name, message, created_at FROM entries ORDER BY id DESC LIMIT 50"
        ).fetchall()
    return [dict(r) for r in rows]


def db_insert_guestbook(name: str, message: str) -> dict[str, Any]:
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO entries (name, message) VALUES (?, ?)",
            (name, message),
        )
        conn.commit()
        row = conn.execute(
            "SELECT id, name, message, created_at FROM entries WHERE id = ?",
            (cur.lastrowid,),
        ).fetchone()
    return dict(row)


def db_fetch_ornaments() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, x, y, kind, nick, owner_key FROM tree_ornaments ORDER BY id ASC"
        ).fetchall()
    return [dict(r) for r in rows]


def db_insert_ornament(x: float, y: float, kind: str, nick: str, owner_key: str) -> list[dict[str, Any]]:
    now_ms = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO tree_ornaments (x, y, kind, nick, owner_key, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (x, y, kind, nick, owner_key, now_ms),
        )
        conn.execute(
            """
            DELETE FROM tree_ornaments
            WHERE id NOT IN (
                SELECT id FROM tree_ornaments ORDER BY id DESC LIMIT ?
            )
            """,
            (MAX_ORNAMENTS,),
        )
        conn.commit()
        rows = conn.execute(
            "SELECT id, x, y, kind, nick, owner_key FROM tree_ornaments ORDER BY id ASC"
        ).fetchall()
    return [dict(r) for r in rows]


def db_delete_ornament(ornament_id: int, owner_key: str) -> tuple[bool, list[dict[str, Any]]]:
    with get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM tree_ornaments WHERE id = ? AND owner_key = ?",
            (ornament_id, owner_key),
        )
        deleted = cur.rowcount > 0
        conn.commit()
        rows = conn.execute(
            "SELECT id, x, y, kind, nick, owner_key FROM tree_ornaments ORDER BY id ASC"
        ).fetchall()
    return deleted, [dict(r) for r in rows]


def db_get_counters() -> tuple[int, int]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT key, value FROM shared_counters WHERE key IN ('hearth_stokes', 'global_cocoa')"
        ).fetchall()
    data = {r["key"]: int(r["value"]) for r in rows}
    return data.get("hearth_stokes", 0), data.get("global_cocoa", 0)


def db_increment_counter(key: str) -> tuple[int, int]:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO shared_counters (key, value) VALUES (?, 1) "
            "ON CONFLICT(key) DO UPDATE SET value = shared_counters.value + 1",
            (key,),
        )
        conn.commit()
        rows = conn.execute(
            "SELECT key, value FROM shared_counters WHERE key IN ('hearth_stokes', 'global_cocoa')"
        ).fetchall()
    data = {r["key"]: int(r["value"]) for r in rows}
    return data.get("hearth_stokes", 0), data.get("global_cocoa", 0)


def db_fetch_leaderboard() -> list[dict[str, Any]]:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT nick, score, stars, updated_at FROM clicker_scores "
            "ORDER BY score DESC, stars DESC, updated_at ASC LIMIT 15"
        ).fetchall()
    return [
        {
            "nick": r["nick"],
            "score": r["score"],
            "stars": int(r["stars"]),
            "updatedAt": int(r["updated_at"]),
        }
        for r in rows
    ]


def db_upsert_clicker_score(owner_key: str, nick: str, score: float, stars: int) -> list[dict[str, Any]]:
    now_ms = int(time.time() * 1000)
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO clicker_scores (owner_key, nick, score, stars, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(owner_key) DO UPDATE SET
                nick = excluded.nick,
                score = MAX(clicker_scores.score, excluded.score),
                stars = MAX(clicker_scores.stars, excluded.stars),
                updated_at = excluded.updated_at
            """,
            (owner_key, nick, score, stars, now_ms),
        )
        conn.commit()
    return db_fetch_leaderboard()


@dataclass
class ClientSession:
    client_id: str
    ws: web.WebSocketResponse
    nick: str = "SnowGuest"
    mood: str = "cocoa"
    page: str = "home"
    client_key: Optional[str] = None
    room_code: Optional[str] = None
    last_wave_ts: float = 0.0
    last_tree_place_ts: float = 0.0
    last_twinkle_ts: float = 0.0
    last_hearth_ts: float = 0.0
    last_cocoa_ts: float = 0.0
    last_clicker_ts: float = 0.0
    bell_window: deque = field(default_factory=deque)

    def owner_key(self) -> str:
        return self.client_key or self.client_id

    def to_presence(self) -> dict[str, str]:
        return {
            "clientId": self.client_id,
            "nick": self.nick,
            "mood": self.mood,
            "page": self.page,
        }


class LiveServerState:
    def __init__(self) -> None:
        self.clients: dict[str, ClientSession] = {}
        self.db_write_lock = asyncio.Lock()
        self.warmth: int = 35
        self.hearth_stokes: int = 0
        self.global_cocoa: int = 0
        self.last_actor: str = ""
        self.room_manager = RoomManager(
            send_to_client=self.send_to_client,
            broadcast_all=self.broadcast_all,
        )
        self.bg_tasks: list[asyncio.Task] = []

    def load_initial_counters(self) -> None:
        self.hearth_stokes, self.global_cocoa = db_get_counters()

    def presence_payload(self) -> dict[str, Any]:
        users = [c.to_presence() for c in self.clients.values()]
        return {"onlineCount": len(users), "users": users}

    def hearth_payload(self) -> dict[str, Any]:
        return {
            "warmth": self.warmth,
            "stokes": self.hearth_stokes,
            "globalCocoa": self.global_cocoa,
            "lastActor": self.last_actor,
        }

    @staticmethod
    def personalize_tree(rows: list[dict[str, Any]], owner_key: Optional[str]) -> dict[str, Any]:
        ornaments = [
            {
                "id": int(r["id"]),
                "x": float(r["x"]),
                "y": float(r["y"]),
                "kind": r["kind"],
                "nick": r["nick"],
                "isMine": bool(owner_key and r["owner_key"] == owner_key),
            }
            for r in rows
        ]
        return {"ornaments": ornaments}

    async def send_to_client(self, client_id: str, msg: dict[str, Any]) -> None:
        client = self.clients.get(client_id)
        if not client or client.ws.closed:
            return
        try:
            await client.ws.send_json(msg)
        except Exception:
            pass

    async def broadcast_all(self, msg: dict[str, Any]) -> None:
        if not self.clients:
            return
        raw = json.dumps(msg)
        for client in list(self.clients.values()):
            if not client.ws.closed:
                try:
                    await client.ws.send_str(raw)
                except Exception:
                    pass

    async def broadcast_tree(self, rows: list[dict[str, Any]]) -> None:
        for client in list(self.clients.values()):
            if not client.ws.closed:
                try:
                    await client.ws.send_json({
                        "type": "tree_state",
                        **self.personalize_tree(rows, client.owner_key()),
                    })
                except Exception:
                    pass

    async def send_error(self, client: ClientSession, code: str, message: str) -> None:
        await self.send_to_client(client.client_id, {
            "type": "error_msg",
            "code": code,
            "message": message,
        })

    async def hearth_decay_loop(self) -> None:
        try:
            while True:
                await asyncio.sleep(4.0)
                if self.warmth > 0:
                    self.warmth -= 1
                    await self.broadcast_all({
                        "type": "hearth_state",
                        **self.hearth_payload(),
                    })
        except asyncio.CancelledError:
            pass

    async def room_reaper_loop(self) -> None:
        try:
            while True:
                await asyncio.sleep(60.0)
                await self.room_manager.reap_idle_rooms(1800.0)
        except asyncio.CancelledError:
            pass


@web.middleware
async def cors_middleware(request: web.Request, handler):
    if request.method == "OPTIONS":
        return web.Response(
            status=204,
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        )
    try:
        resp = await handler(request)
    except web.HTTPException as ex:
        resp = ex
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return resp


async def handle_health(request: web.Request) -> web.Response:
    state: LiveServerState = request.app["state"]
    return web.json_response({
        "ok": True,
        "online": len(state.clients),
        "rooms": len(state.room_manager.rooms),
    })


async def handle_guestbook_get(request: web.Request) -> web.Response:
    rows = await asyncio.to_thread(db_fetch_guestbook)
    return web.json_response(rows)


async def handle_guestbook_post(request: web.Request) -> web.Response:
    state: LiveServerState = request.app["state"]
    ip = request.headers.get("CF-Connecting-IP") or request.remote or "unknown"
    now = time.time()

    # Prune stale rate-limit entries older than 5 minutes
    stale_ips = [k for k, ts in RATE_LIMIT.items() if now - ts > 300.0]
    for k in stale_ips:
        RATE_LIMIT.pop(k, None)

    if now - RATE_LIMIT.get(ip, 0.0) < 15.0:
        return web.json_response({"error": "Slow down! Wait 15s between messages."}, status=429)

    try:
        raw = await request.read()
        if len(raw) == 0 or len(raw) > 4096:
            return web.json_response({"error": "Invalid payload size"}, status=400)
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            return web.json_response({"error": "Invalid JSON"}, status=400)
    except Exception:
        return web.json_response({"error": "Invalid JSON"}, status=400)

    raw_name = str(data.get("name", ""))
    raw_message = str(data.get("message", ""))
    name = re.sub(r"[\x00-\x1f\x7f]", "", raw_name).strip()[:32]
    message = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw_message).strip()[:280]
    if not name or not message:
        return web.json_response({"error": "Name and message are required."}, status=400)

    RATE_LIMIT[ip] = now
    async with state.db_write_lock:
        entry = await asyncio.to_thread(db_insert_guestbook, name, message)

    await state.broadcast_all({"type": "gb_entry", "entry": entry})
    return web.json_response(entry, status=201)


async def handle_live_snapshot(request: web.Request) -> web.Response:
    state: LiveServerState = request.app["state"]
    ornament_rows, leaderboard = await asyncio.gather(
        asyncio.to_thread(db_fetch_ornaments),
        asyncio.to_thread(db_fetch_leaderboard),
    )
    presence = state.presence_payload()
    tree = state.personalize_tree(ornament_rows, owner_key=None)
    return web.json_response({
        "onlineCount": presence["onlineCount"],
        "users": presence["users"],
        "ornaments": tree["ornaments"],
        "hearth": state.hearth_payload(),
        "leaderboard": leaderboard,
    })


async def handle_ws(request: web.Request) -> web.WebSocketResponse:
    state: LiveServerState = request.app["state"]
    ws = web.WebSocketResponse(heartbeat=25.0, max_msg_size=65536)
    await ws.prepare(request)

    client_id = secrets.token_hex(4)
    while client_id in state.clients:
        client_id = secrets.token_hex(4)

    client = ClientSession(client_id=client_id, ws=ws)
    state.clients[client_id] = client

    try:
        ornament_rows, leaderboard, guestbook = await asyncio.gather(
            asyncio.to_thread(db_fetch_ornaments),
            asyncio.to_thread(db_fetch_leaderboard),
            asyncio.to_thread(db_fetch_guestbook),
        )
        await state.send_to_client(client_id, {
            "type": "welcome",
            "clientId": client_id,
            "serverTime": int(time.time() * 1000),
            "presence": state.presence_payload(),
            "tree": state.personalize_tree(ornament_rows, client.owner_key()),
            "hearth": state.hearth_payload(),
            "leaderboard": {"entries": leaderboard},
            "rooms": state.room_manager.rooms_summary(),
            "guestbook": guestbook,
        })
        await state.broadcast_all({
            "type": "presence_state",
            **state.presence_payload(),
        })

        async for msg in ws:
            if msg.type != WSMsgType.TEXT:
                continue
            try:
                data = json.loads(msg.data)
            except Exception:
                await state.send_error(client, "bad_payload", "Invalid JSON message.")
                continue
            if not isinstance(data, dict) or not isinstance(data.get("type"), str):
                await state.send_error(client, "bad_payload", "Missing message type.")
                continue

            msg_type = data["type"]
            now = time.time()

            if msg_type == "ping":
                await state.send_to_client(client_id, {
                    "type": "pong",
                    "ts": int(now * 1000),
                })
                continue

            if msg_type == "hello":
                prev_owner = client.owner_key()
                if "nick" in data:
                    client.nick = sanitize_nick(data.get("nick"), client.nick)
                mood = data.get("mood")
                if isinstance(mood, str) and mood in ALLOWED_MOODS:
                    client.mood = mood
                if "page" in data:
                    client.page = sanitize_page(data.get("page"))
                ck = sanitize_client_key(data.get("clientKey"))
                if ck:
                    client.client_key = ck

                await state.broadcast_all({
                    "type": "presence_state",
                    **state.presence_payload(),
                })
                await state.room_manager.sync_player_nick(client)
                if client.owner_key() != prev_owner:
                    rows = await asyncio.to_thread(db_fetch_ornaments)
                    await state.send_to_client(client_id, {
                        "type": "tree_state",
                        **state.personalize_tree(rows, client.owner_key()),
                    })
                continue

            if msg_type == "presence_update":
                if "nick" in data:
                    client.nick = sanitize_nick(data.get("nick"), client.nick)
                mood = data.get("mood")
                if isinstance(mood, str) and mood in ALLOWED_MOODS:
                    client.mood = mood
                if "page" in data:
                    client.page = sanitize_page(data.get("page"))
                await state.broadcast_all({
                    "type": "presence_state",
                    **state.presence_payload(),
                })
                await state.room_manager.sync_player_nick(client)
                continue

            if msg_type == "wave":
                emoji = data.get("emoji")
                if not isinstance(emoji, str) or emoji not in ALLOWED_WAVES:
                    await state.send_error(client, "bad_payload", "Unsupported wave emoji.")
                    continue
                if now - client.last_wave_ts < 2.0:
                    await state.send_error(client, "rate_limited", "Wave cooldown active.")
                    continue
                client.last_wave_ts = now
                await state.broadcast_all({
                    "type": "wave_event",
                    "clientId": client_id,
                    "nick": client.nick,
                    "emoji": emoji,
                    "ts": int(now * 1000),
                })
                continue

            if msg_type == "tree_place":
                x, y, kind = data.get("x"), data.get("y"), data.get("kind")
                if not (is_finite_num(x) and is_finite_num(y)) or not isinstance(kind, str) or kind not in ALLOWED_ORNAMENTS:
                    await state.send_error(client, "bad_payload", "Invalid ornament payload.")
                    continue
                if now - client.last_tree_place_ts < 0.6:
                    await state.send_error(client, "rate_limited", "Tree placement cooldown active.")
                    continue
                client.last_tree_place_ts = now
                cx, cy = clamp_tree_coords(float(x), float(y))
                async with state.db_write_lock:
                    rows = await asyncio.to_thread(
                        db_insert_ornament, cx, cy, kind, client.nick, client.owner_key()
                    )
                await state.broadcast_tree(rows)
                continue

            if msg_type == "tree_remove":
                oid = data.get("id")
                if not isinstance(oid, int) or isinstance(oid, bool):
                    await state.send_error(client, "bad_payload", "Invalid ornament id.")
                    continue
                async with state.db_write_lock:
                    deleted, rows = await asyncio.to_thread(db_delete_ornament, oid, client.owner_key())
                if deleted:
                    await state.broadcast_tree(rows)
                continue

            if msg_type == "tree_twinkle":
                if now - client.last_twinkle_ts < 3.0:
                    await state.send_error(client, "rate_limited", "Twinkle cooldown active.")
                    continue
                client.last_twinkle_ts = now
                await state.broadcast_all({
                    "type": "tree_twinkle_event",
                    "clientId": client_id,
                    "nick": client.nick,
                })
                continue

            if msg_type == "hearth_stoke":
                if now - client.last_hearth_ts < 1.5:
                    await state.send_error(client, "rate_limited", "Hearth cooldown active.")
                    continue
                client.last_hearth_ts = now
                async with state.db_write_lock:
                    stokes, cocoa = await asyncio.to_thread(db_increment_counter, "hearth_stokes")
                state.hearth_stokes = stokes
                state.global_cocoa = cocoa
                state.warmth = min(100, state.warmth + 15)
                state.last_actor = client.nick
                await state.broadcast_all({
                    "type": "hearth_state",
                    **state.hearth_payload(),
                })
                continue

            if msg_type == "cocoa_cheers":
                if now - client.last_cocoa_ts < 1.5:
                    await state.send_error(client, "rate_limited", "Cocoa cooldown active.")
                    continue
                client.last_cocoa_ts = now
                async with state.db_write_lock:
                    stokes, cocoa = await asyncio.to_thread(db_increment_counter, "global_cocoa")
                state.hearth_stokes = stokes
                state.global_cocoa = cocoa
                state.last_actor = client.nick
                await state.broadcast_all({
                    "type": "hearth_state",
                    **state.hearth_payload(),
                })
                continue

            if msg_type == "bell_note":
                note = data.get("note")
                if not isinstance(note, str) or note not in ALLOWED_BELLS:
                    await state.send_error(client, "bad_payload", "Invalid bell note.")
                    continue
                while client.bell_window and now - client.bell_window[0] > 1.0:
                    client.bell_window.popleft()
                if len(client.bell_window) >= 6:
                    await state.send_error(client, "rate_limited", "Too many bell notes.")
                    continue
                client.bell_window.append(now)
                await state.broadcast_all({
                    "type": "bell_played",
                    "note": note,
                    "clientId": client_id,
                    "nick": client.nick,
                })
                continue

            if msg_type == "clicker_score":
                score = data.get("score")
                stars = data.get("stars", 0)
                if (
                    not is_finite_num(score)
                    or not is_finite_num(stars)
                    or score < 0
                    or score > 1e15
                    or stars < 0
                    or stars > 1000
                ):
                    await state.send_error(client, "bad_payload", "Invalid clicker score.")
                    continue
                if now - client.last_clicker_ts < 3.0:
                    await state.send_error(client, "rate_limited", "Leaderboard sync cooldown active.")
                    continue
                client.last_clicker_ts = now
                async with state.db_write_lock:
                    entries = await asyncio.to_thread(
                        db_upsert_clicker_score,
                        client.owner_key(),
                        client.nick,
                        float(score),
                        int(stars),
                    )
                await state.broadcast_all({
                    "type": "leaderboard_state",
                    "entries": entries,
                })
                continue

            if msg_type in (
                "rooms_list",
                "room_create",
                "room_join",
                "quick_play",
                "room_leave",
                "room_start",
                "room_rematch",
                "game_action",
            ):
                await state.room_manager.handle_message(client, msg_type, data)
                continue

            await state.send_error(client, "bad_payload", "Unknown message type.")
    finally:
        state.clients.pop(client_id, None)
        await state.room_manager.handle_disconnect(client)
        await state.broadcast_all({
            "type": "presence_state",
            **state.presence_payload(),
        })

    return ws


async def on_startup(app: web.Application) -> None:
    state: LiveServerState = app["state"]
    state.load_initial_counters()
    state.bg_tasks.append(asyncio.create_task(state.hearth_decay_loop()))
    state.bg_tasks.append(asyncio.create_task(state.room_reaper_loop()))


async def on_cleanup(app: web.Application) -> None:
    state: LiveServerState = app["state"]
    for task in state.bg_tasks:
        task.cancel()
    for room in list(state.room_manager.rooms.values()):
        room.cancel_tasks()


def create_app() -> web.Application:
    init_db()
    app = web.Application(middlewares=[cors_middleware])
    app["state"] = LiveServerState()
    app.router.add_get("/api/health", handle_health)
    app.router.add_get("/api/guestbook", handle_guestbook_get)
    app.router.add_post("/api/guestbook", handle_guestbook_post)
    app.router.add_get("/api/live/snapshot", handle_live_snapshot)
    app.router.add_get("/ws", handle_ws)
    app.on_startup.append(on_startup)
    app.on_cleanup.append(on_cleanup)
    return app


if __name__ == "__main__":
    web.run_app(create_app(), host=HOST, port=PORT, access_log=None)
