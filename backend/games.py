import asyncio
import math
import random
import re
import secrets
import time
from collections import deque
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, Optional

GAME_MAX_PLAYERS = {
    "snowball": 2,
    "connect4": 2,
    "memory": 4,
    "sketch": 6,
}

ARENA_W = 640
ARENA_H = 380
PLAYER_RADIUS = 16
BALL_RADIUS = 7
POWERUP_RADIUS = 14
PLAYER_SPEED = 220.0
BALL_SPEED = 420.0
THROW_COOLDOWN_MS = 450
RAPID_COOLDOWN_MS = 200
MAX_HP = 5
SNOWBALL_DURATION_S = 90.0

MEMORY_ICONS = ["🎄", "⛄", "🎁", "🔔", "❄️", "☕", "🦌", "⭐"]

SKETCH_COLORS = {
    "#1b1b1b", "#1a1a1a", "#1d1d1b", "#000000", "#2c3e50",
    "#c0392b", "#d63031", "#e74c3c", "#e67e22", "#d35400",
    "#f1c40f", "#f39c12", "#fdcb6e", "#27ae60", "#00b894",
    "#2980b9", "#0984e3", "#8e44ad", "#6c5ce7", "#8b5a2b",
    "#795548", "#7f8c8d", "#ffffff", "#fffdf9",
}

WORD_BANK = [
    {"pl": "bałwan", "en": "snowman"},
    {"pl": "choinka", "en": "christmas tree"},
    {"pl": "sanie", "en": "sleigh"},
    {"pl": "piernik", "en": "gingerbread"},
    {"pl": "renifer", "en": "reindeer"},
    {"pl": "płatek śniegu", "en": "snowflake"},
    {"pl": "prezent", "en": "present"},
    {"pl": "skarpeta", "en": "stocking"},
    {"pl": "kominek", "en": "fireplace"},
    {"pl": "gorące kakao", "en": "hot cocoa"},
    {"pl": "dzwonek", "en": "jingle bell"},
    {"pl": "gwiazda", "en": "star"},
    {"pl": "igloo", "en": "igloo"},
    {"pl": "łyżwy", "en": "ice skates"},
    {"pl": "narty", "en": "skis"},
    {"pl": "rękawiczki", "en": "mittens"},
    {"pl": "szalik", "en": "scarf"},
    {"pl": "czapka", "en": "beanie"},
    {"pl": "świeczka", "en": "candle"},
    {"pl": "wieniec", "en": "wreath"},
    {"pl": "pingwin", "en": "penguin"},
    {"pl": "miś polarny", "en": "polar bear"},
    {"pl": "zorza polarna", "en": "aurora"},
    {"pl": "kula śnieżna", "en": "snow globe"},
    {"pl": "aniołek", "en": "angel"},
    {"pl": "cukrowa laska", "en": "candy cane"},
    {"pl": "herbata", "en": "hot tea"},
    {"pl": "chata w górach", "en": "mountain cabin"},
]

_PL_TRANS = str.maketrans({
    "ą": "a", "ć": "c", "ę": "e", "ł": "l", "ń": "n",
    "ó": "o", "ś": "s", "ź": "z", "ż": "z",
})


def normalize_guess(text: str) -> str:
    s = text.lower().translate(_PL_TRANS)
    s = re.sub(r"[^a-z0-9\s]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def mask_word(word: str) -> str:
    return "".join(" " if ch == " " else "_" for ch in word)


def sanitize_chat_text(raw: Any, max_len: int = 64) -> str:
    if not isinstance(raw, str):
        return ""
    cleaned = re.sub(r"[\x00-\x1f\x7f]", "", raw)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned[:max_len]


def is_finite_num(val: Any) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool) and math.isfinite(val)


@dataclass
class RoomPlayer:
    client_id: str
    nick: str
    seat: int
    score: int = 0
    connected: bool = True

    def to_wire(self) -> dict:
        return {
            "clientId": self.client_id,
            "nick": self.nick,
            "seat": self.seat,
            "score": self.score,
            "connected": self.connected,
        }


@dataclass
class Room:
    code: str
    game: str
    host_id: str
    max_players: int
    status: str = "waiting"
    match_gen: int = 1
    players: list[RoomPlayer] = field(default_factory=list)
    winner_id: Optional[str] = None
    is_draw: bool = False
    forfeit: bool = False
    state: dict[str, Any] = field(default_factory=dict)
    connect4_starter_seat: int = 0
    loop_task: Optional[asyncio.Task] = None
    timer_task: Optional[asyncio.Task] = None
    last_activity: float = field(default_factory=time.time)

    def cancel_tasks(self, exclude_current: bool = False) -> None:
        curr = asyncio.current_task() if exclude_current else None
        for attr in ("loop_task", "timer_task"):
            task = getattr(self, attr)
            if task is not None and task is not curr and not task.done():
                task.cancel()
            if task is not curr:
                setattr(self, attr, None)

    def cancel_timer(self, exclude_current: bool = False) -> None:
        curr = asyncio.current_task() if exclude_current else None
        task = self.timer_task
        if task is not None and task is not curr and not task.done():
            task.cancel()
        if task is not curr:
            self.timer_task = None

    def get_player(self, client_id: str) -> Optional[RoomPlayer]:
        for p in self.players:
            if p.client_id == client_id:
                return p
        return None

    def public_state(self) -> dict[str, Any]:
        if not self.state:
            return {}
        if self.game == "memory":
            return {
                "cards": [
                    {
                        "index": i,
                        "revealed": c["revealed"],
                        "matched": c["matched"],
                        "ownerId": c["ownerId"],
                        "icon": c["_icon"] if (c["revealed"] or c["matched"]) else None,
                    }
                    for i, c in enumerate(self.state.get("cards", []))
                ],
                "flipped": list(self.state.get("flipped", [])),
                "locked": bool(self.state.get("locked", False)),
                "turnId": self.state.get("turnId"),
            }
        if self.game == "sketch":
            return {
                "round": self.state.get("round", 1),
                "totalRounds": self.state.get("totalRounds", 1),
                "roundGen": self.state.get("roundGen", 1),
                "drawerId": self.state.get("drawerId"),
                "maskPl": self.state.get("maskPl", ""),
                "maskEn": self.state.get("maskEn", ""),
                "guessedIds": list(self.state.get("guessedIds", [])),
                "timeLeft": self.state.get("timeLeft", 60),
            }
        if self.game == "snowball":
            return {
                "timeLeft": round(float(self.state.get("timeLeft", SNOWBALL_DURATION_S)), 1),
                "serverTime": int(time.time() * 1000),
                "players": [
                    {
                        "clientId": p["clientId"],
                        "seat": p["seat"],
                        "x": round(p["x"], 1),
                        "y": round(p["y"], 1),
                        "hp": p["hp"],
                        "maxHp": MAX_HP,
                        "shieldUntil": p["shieldUntil"],
                        "rapidUntil": p["rapidUntil"],
                        "aimAngle": round(p["aimAngle"], 3),
                    }
                    for p in self.state.get("players", [])
                ],
                "snowballs": [
                    {
                        "id": b["id"],
                        "ownerId": b["ownerId"],
                        "seat": b["seat"],
                        "x": round(b["x"], 1),
                        "y": round(b["y"], 1),
                        "vx": round(b["vx"], 1),
                        "vy": round(b["vy"], 1),
                        "r": BALL_RADIUS,
                    }
                    for b in self.state.get("snowballs", [])
                ],
                "blocks": list(self.state.get("blocks", [])),
                "powerups": list(self.state.get("powerups", [])),
            }
        return self.state

    def to_wire(self) -> dict[str, Any]:
        return {
            "code": self.code,
            "game": self.game,
            "status": self.status,
            "hostId": self.host_id,
            "maxPlayers": self.max_players,
            "matchGen": self.match_gen,
            "players": [p.to_wire() for p in self.players],
            "winnerId": self.winner_id,
            "isDraw": self.is_draw,
            "forfeit": self.forfeit,
            "state": self.public_state(),
        }

    def summary(self) -> dict[str, Any]:
        host = self.get_player(self.host_id)
        host_nick = host.nick if host else (self.players[0].nick if self.players else "")
        return {
            "code": self.code,
            "game": self.game,
            "status": self.status,
            "playerCount": len(self.players),
            "maxPlayers": self.max_players,
            "hostNick": host_nick,
        }


class RoomManager:
    def __init__(
        self,
        send_to_client: Callable[[str, dict[str, Any]], Awaitable[None]],
        broadcast_all: Callable[[dict[str, Any]], Awaitable[None]],
    ):
        self.rooms: dict[str, Room] = {}
        self.send_to_client = send_to_client
        self.broadcast_all = broadcast_all

    def rooms_summary(self) -> dict[str, Any]:
        items = [r.summary() for r in self.rooms.values()]
        items.sort(key=lambda r: (r["status"] != "waiting", r["code"]))
        return {"rooms": items}

    def _generate_code(self) -> str:
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        for _ in range(100):
            code = "".join(secrets.choice(alphabet) for _ in range(4))
            if code not in self.rooms:
                return code
        return secrets.token_hex(2).upper()

    async def send_error(self, client_id: str, code: str, message: str) -> None:
        await self.send_to_client(client_id, {
            "type": "error_msg",
            "code": code,
            "message": message,
        })

    async def broadcast_room(self, room: Room, msg: dict[str, Any]) -> None:
        for p in list(room.players):
            await self.send_to_client(p.client_id, msg)

    async def broadcast_room_state(self, room: Room) -> None:
        await self.broadcast_room(room, {
            "type": "room_state",
            "room": room.to_wire(),
        })

    async def broadcast_rooms_list(self) -> None:
        await self.broadcast_all({
            "type": "rooms_state",
            **self.rooms_summary(),
        })

    async def sync_player_nick(self, client: Any) -> None:
        if not client.room_code:
            return
        room = self.rooms.get(client.room_code)
        if not room:
            return
        player = room.get_player(client.client_id)
        if not player or player.nick == client.nick:
            return
        player.nick = client.nick
        await self.broadcast_room_state(room)
        if room.host_id == client.client_id:
            await self.broadcast_rooms_list()

    async def handle_message(self, client: Any, msg_type: str, data: dict[str, Any]) -> None:
        if msg_type == "rooms_list":
            await self.send_to_client(client.client_id, {
                "type": "rooms_state",
                **self.rooms_summary(),
            })
            return

        if msg_type == "room_create":
            game = data.get("game")
            if game not in GAME_MAX_PLAYERS:
                await self.send_error(client.client_id, "bad_payload", "Unknown game type.")
                return
            await self.leave_room(client, notify_leaver=False)
            code = self._generate_code()
            room = Room(
                code=code,
                game=game,
                host_id=client.client_id,
                max_players=GAME_MAX_PLAYERS[game],
                players=[RoomPlayer(client_id=client.client_id, nick=client.nick, seat=0)],
            )
            self.rooms[code] = room
            client.room_code = code
            await self.send_to_client(client.client_id, {
                "type": "room_joined",
                "room": room.to_wire(),
            })
            await self.broadcast_rooms_list()
            return

        if msg_type == "room_join":
            raw_code = data.get("code")
            if not isinstance(raw_code, str):
                await self.send_error(client.client_id, "bad_payload", "Invalid room code.")
                return
            code = raw_code.strip().upper()
            room = self.rooms.get(code)
            if not room:
                await self.send_error(client.client_id, "room_not_found", "Room not found.")
                return
            if room.get_player(client.client_id):
                await self.send_to_client(client.client_id, {
                    "type": "room_joined",
                    "room": room.to_wire(),
                })
                return
            if room.status != "waiting":
                await self.send_error(client.client_id, "room_started", "Match already started.")
                return
            if len(room.players) >= room.max_players:
                await self.send_error(client.client_id, "room_full", "Room is full.")
                return
            await self.leave_room(client, notify_leaver=False)
            await self._join_existing_room(client, room)
            return

        if msg_type == "quick_play":
            game = data.get("game")
            if game not in GAME_MAX_PLAYERS:
                await self.send_error(client.client_id, "bad_payload", "Unknown game type.")
                return
            await self.leave_room(client, notify_leaver=False)
            candidates = [
                r for r in self.rooms.values()
                if r.game == game and r.status == "waiting" and len(r.players) < r.max_players
            ]
            candidates.sort(key=lambda r: -len(r.players))
            if candidates:
                await self._join_existing_room(client, candidates[0])
            else:
                code = self._generate_code()
                room = Room(
                    code=code,
                    game=game,
                    host_id=client.client_id,
                    max_players=GAME_MAX_PLAYERS[game],
                    players=[RoomPlayer(client_id=client.client_id, nick=client.nick, seat=0)],
                )
                self.rooms[code] = room
                client.room_code = code
                await self.send_to_client(client.client_id, {
                    "type": "room_joined",
                    "room": room.to_wire(),
                })
                await self.broadcast_rooms_list()
            return

        if msg_type == "room_leave":
            await self.leave_room(client, notify_leaver=True, reason="left")
            return

        if msg_type == "room_start":
            room = self.rooms.get(client.room_code or "")
            if not room:
                await self.send_error(client.client_id, "room_not_found", "Not in a room.")
                return
            if room.host_id != client.client_id:
                await self.send_error(client.client_id, "not_host", "Only host can start.")
                return
            if room.status != "waiting":
                await self.send_error(client.client_id, "room_started", "Match already started.")
                return
            if len(room.players) < 2:
                await self.send_error(client.client_id, "need_players", "Need at least 2 players.")
                return
            room.last_activity = time.time()
            await self._start_match(room, is_rematch=False)
            return

        if msg_type == "room_rematch":
            room = self.rooms.get(client.room_code or "")
            if not room or not room.get_player(client.client_id):
                await self.send_error(client.client_id, "room_not_found", "Not in a room.")
                return
            if room.status != "finished":
                await self.send_error(client.client_id, "invalid_move", "Match is not finished.")
                return
            if len(room.players) < 2:
                await self.send_error(client.client_id, "need_players", "Need at least 2 players.")
                return
            room.last_activity = time.time()
            await self._start_match(room, is_rematch=True)
            return

        if msg_type == "game_action":
            room = self.rooms.get(client.room_code or "")
            if not room or not room.get_player(client.client_id):
                await self.send_error(client.client_id, "room_not_found", "Not in a room.")
                return
            if room.status != "playing":
                await self.send_error(client.client_id, "invalid_move", "Match is not active.")
                return
            room.last_activity = time.time()
            await self._dispatch_game_action(client, room, data)
            return

    async def _join_existing_room(self, client: Any, room: Room) -> None:
        used_seats = {p.seat for p in room.players}
        seat = 0
        while seat in used_seats:
            seat += 1
        room.players.append(RoomPlayer(client_id=client.client_id, nick=client.nick, seat=seat))
        room.players.sort(key=lambda p: p.seat)
        room.last_activity = time.time()
        client.room_code = room.code
        await self.send_to_client(client.client_id, {
            "type": "room_joined",
            "room": room.to_wire(),
        })
        await self.broadcast_room_state(room)
        await self.broadcast_rooms_list()

    async def handle_disconnect(self, client: Any) -> None:
        await self.leave_room(client, notify_leaver=False)

    async def leave_room(self, client: Any, notify_leaver: bool, reason: str = "left") -> None:
        code = client.room_code
        client.room_code = None
        if not code:
            if notify_leaver:
                await self.send_to_client(client.client_id, {"type": "room_left", "reason": reason})
            return

        room = self.rooms.get(code)
        if not room:
            if notify_leaver:
                await self.send_to_client(client.client_id, {"type": "room_left", "reason": reason})
            return

        idx = next((i for i, p in enumerate(room.players) if p.client_id == client.client_id), None)
        if idx is None:
            if notify_leaver:
                await self.send_to_client(client.client_id, {"type": "room_left", "reason": reason})
            return

        room.players.pop(idx)
        room.last_activity = time.time()

        if notify_leaver:
            await self.send_to_client(client.client_id, {"type": "room_left", "reason": reason})

        if not room.players:
            room.cancel_tasks()
            self.rooms.pop(code, None)
            await self.broadcast_rooms_list()
            return

        if room.host_id == client.client_id:
            room.host_id = room.players[0].client_id

        if room.status != "playing":
            if room.status == "waiting":
                for i, p in enumerate(room.players):
                    p.seat = i
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        if room.game in ("snowball", "connect4"):
            room.cancel_tasks()
            room.status = "finished"
            room.winner_id = room.players[0].client_id
            room.is_draw = False
            room.forfeit = True
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        if room.game == "memory":
            room.cancel_tasks()
            cards = room.state.get("cards", [])
            for idx_card in room.state.get("flipped", []):
                if 0 <= idx_card < len(cards) and not cards[idx_card]["matched"]:
                    cards[idx_card]["revealed"] = False
            room.state["flipped"] = []
            room.state["locked"] = False
            if len(room.players) < 2:
                room.status = "finished"
                room.winner_id = room.players[0].client_id
                room.is_draw = False
                room.forfeit = True
                await self.broadcast_room_state(room)
                await self.broadcast_rooms_list()
            else:
                if room.state.get("turnId") == client.client_id:
                    room.state["turnId"] = room.players[idx % len(room.players)].client_id
                await self.broadcast_room_state(room)
            return

        if room.game == "sketch":
            if len(room.players) < 2:
                room.cancel_tasks()
                room.status = "finished"
                room.winner_id = room.players[0].client_id
                room.is_draw = False
                room.forfeit = True
                await self.broadcast_room(room, {
                    "type": "game_event",
                    "code": room.code,
                    "game": "sketch",
                    "kind": "game_over",
                    "payload": {
                        "winnerId": room.winner_id,
                        "scores": self._sketch_scores(room),
                    },
                })
                await self.broadcast_room_state(room)
                await self.broadcast_rooms_list()
                return

            guessed_ids = room.state.get("guessedIds", [])
            if client.client_id in guessed_ids:
                guessed_ids.remove(client.client_id)

            if room.state.get("drawerId") == client.client_id:
                await self._finish_sketch_round(room, reason="drawer_left", pause_s=1.0)
            else:
                if (
                    not room.state.get("roundTransition")
                    and len(guessed_ids) >= max(1, len(room.players) - 1)
                ):
                    await self._finish_sketch_round(room, reason="all_guessed", pause_s=2.5)
                else:
                    await self.broadcast_room_state(room)

    async def _start_match(self, room: Room, is_rematch: bool) -> None:
        room.cancel_tasks()
        room.match_gen += 1
        room.winner_id = None
        room.is_draw = False
        room.forfeit = False
        room.status = "playing"
        for i, p in enumerate(room.players):
            p.seat = i
            p.score = 0

        if room.game == "snowball":
            self._init_snowball(room)
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            captured_gen = room.match_gen
            room.loop_task = asyncio.create_task(self._snowball_loop(room, captured_gen))
            return

        if room.game == "connect4":
            if is_rematch:
                room.connect4_starter_seat = (room.connect4_starter_seat + 1) % len(room.players)
            else:
                room.connect4_starter_seat = 0
            starter = room.players[room.connect4_starter_seat]
            room.state = {
                "rows": 6,
                "cols": 7,
                "board": [[None for _ in range(7)] for _ in range(6)],
                "turnId": starter.client_id,
                "lastMove": None,
                "winCells": [],
            }
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        if room.game == "memory":
            deck = MEMORY_ICONS * 2
            random.shuffle(deck)
            room.state = {
                "cards": [
                    {"_icon": icon, "revealed": False, "matched": False, "ownerId": None}
                    for icon in deck
                ],
                "flipped": [],
                "locked": False,
                "turnId": room.players[0].client_id,
            }
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        if room.game == "sketch":
            total_rounds = len(room.players) if len(room.players) >= 3 else 4
            room.state = {
                "round": 0,
                "totalRounds": total_rounds,
                "roundGen": 0,
                "drawerCursor": -1,
                "drawerId": None,
                "wordPl": "",
                "wordEn": "",
                "maskPl": "",
                "maskEn": "",
                "guessedIds": [],
                "timeLeft": 60,
                "usedWords": [],
                "roundTransition": False,
                "strokeWindows": {},
                "chatTimestamps": {},
            }
            await self._start_next_sketch_round(room)
            await self.broadcast_rooms_list()

    async def _dispatch_game_action(self, client: Any, room: Room, data: dict[str, Any]) -> None:
        if room.game == "snowball":
            await self._handle_snowball_action(client, room, data)
        elif room.game == "connect4":
            await self._handle_connect4_action(client, room, data)
        elif room.game == "memory":
            await self._handle_memory_action(client, room, data)
        elif room.game == "sketch":
            await self._handle_sketch_action(client, room, data)

    def _init_snowball(self, room: Room) -> None:
        p0 = room.players[0]
        p1 = room.players[1]
        room.state = {
            "timeLeft": SNOWBALL_DURATION_S,
            "nextBallId": 1,
            "nextPowerupId": 1,
            "powerupTimer": 6.0,
            "players": [
                {
                    "clientId": p0.client_id,
                    "seat": 0,
                    "x": 90.0,
                    "y": 190.0,
                    "hp": MAX_HP,
                    "shieldUntil": 0,
                    "rapidUntil": 0,
                    "aimAngle": 0.0,
                    "dx": 0.0,
                    "dy": 0.0,
                    "throwQueued": False,
                    "lastThrowMs": 0,
                },
                {
                    "clientId": p1.client_id,
                    "seat": 1,
                    "x": 550.0,
                    "y": 190.0,
                    "hp": MAX_HP,
                    "shieldUntil": 0,
                    "rapidUntil": 0,
                    "aimAngle": math.pi,
                    "dx": 0.0,
                    "dy": 0.0,
                    "throwQueued": False,
                    "lastThrowMs": 0,
                },
            ],
            "snowballs": [],
            "blocks": [
                {"id": 0, "x": 302, "y": 64, "w": 36, "h": 54, "hp": 4, "maxHp": 4},
                {"id": 1, "x": 302, "y": 163, "w": 36, "h": 54, "hp": 4, "maxHp": 4},
                {"id": 2, "x": 302, "y": 262, "w": 36, "h": 54, "hp": 4, "maxHp": 4},
            ],
            "powerups": [],
        }

    async def _handle_snowball_action(self, client: Any, room: Room, data: dict[str, Any]) -> None:
        if data.get("action") != "input":
            await self.send_error(client.client_id, "bad_payload", "Invalid snowball action.")
            return
        sp = next((p for p in room.state["players"] if p["clientId"] == client.client_id), None)
        if not sp:
            return
        dx = data.get("dx", 0.0)
        dy = data.get("dy", 0.0)
        if is_finite_num(dx) and is_finite_num(dy):
            dx = max(-1.0, min(1.0, float(dx)))
            dy = max(-1.0, min(1.0, float(dy)))
            mag = math.hypot(dx, dy)
            if mag > 1.0:
                dx /= mag
                dy /= mag
            sp["dx"] = dx
            sp["dy"] = dy
        aim_x = data.get("aimX")
        aim_y = data.get("aimY")
        if is_finite_num(aim_x) and is_finite_num(aim_y):
            ax = max(0.0, min(float(ARENA_W), float(aim_x)))
            ay = max(0.0, min(float(ARENA_H), float(aim_y)))
            if math.hypot(ax - sp["x"], ay - sp["y"]) > 1e-3:
                sp["aimAngle"] = math.atan2(ay - sp["y"], ax - sp["x"])
        if data.get("throw"):
            sp["throwQueued"] = True

    @staticmethod
    def _circle_rect_hit(cx: float, cy: float, cr: float, rect: dict[str, Any]) -> bool:
        closest_x = max(rect["x"], min(cx, rect["x"] + rect["w"]))
        closest_y = max(rect["y"], min(cy, rect["y"] + rect["h"]))
        return math.hypot(cx - closest_x, cy - closest_y) <= cr

    async def _snowball_loop(self, room: Room, captured_gen: int) -> None:
        dt = 0.05
        try:
            while room.status == "playing" and room.match_gen == captured_gen and room.code in self.rooms:
                await asyncio.sleep(dt)
                if room.status != "playing" or room.match_gen != captured_gen or room.code not in self.rooms:
                    break

                st = room.state
                now_ms = int(time.time() * 1000)
                st["timeLeft"] = max(0.0, st["timeLeft"] - dt)
                active_blocks = [b for b in st["blocks"] if b["hp"] > 0]

                for sp in st["players"]:
                    nx = sp["x"] + sp["dx"] * PLAYER_SPEED * dt
                    ny = sp["y"] + sp["dy"] * PLAYER_SPEED * dt
                    nx = max(PLAYER_RADIUS, min(ARENA_W - PLAYER_RADIUS, nx))
                    ny = max(PLAYER_RADIUS, min(ARENA_H - PLAYER_RADIUS, ny))

                    if not any(self._circle_rect_hit(nx, sp["y"], PLAYER_RADIUS, b) for b in active_blocks):
                        sp["x"] = nx
                    if not any(self._circle_rect_hit(sp["x"], ny, PLAYER_RADIUS, b) for b in active_blocks):
                        sp["y"] = ny

                    cooldown = RAPID_COOLDOWN_MS if sp["rapidUntil"] > now_ms else THROW_COOLDOWN_MS
                    if sp["throwQueued"] and (now_ms - sp["lastThrowMs"] >= cooldown):
                        sp["throwQueued"] = False
                        sp["lastThrowMs"] = now_ms
                        ang = sp["aimAngle"]
                        spawn_dist = PLAYER_RADIUS + BALL_RADIUS + 2
                        bx = sp["x"] + math.cos(ang) * spawn_dist
                        by = sp["y"] + math.sin(ang) * spawn_dist
                        st["snowballs"].append({
                            "id": st["nextBallId"],
                            "ownerId": sp["clientId"],
                            "seat": sp["seat"],
                            "x": bx,
                            "y": by,
                            "vx": math.cos(ang) * BALL_SPEED,
                            "vy": math.sin(ang) * BALL_SPEED,
                        })
                        st["nextBallId"] += 1

                st["powerupTimer"] -= dt
                if st["powerupTimer"] <= 0:
                    st["powerupTimer"] = random.uniform(8.0, 12.0)
                    if len(st["powerups"]) < 2:
                        px = random.choice([random.uniform(140, 250), random.uniform(390, 500)])
                        py = random.uniform(60, ARENA_H - 60)
                        kind = random.choice(["rapid", "shield", "heal"])
                        st["powerups"].append({
                            "id": st["nextPowerupId"],
                            "x": round(px, 1),
                            "y": round(py, 1),
                            "kind": kind,
                            "r": POWERUP_RADIUS,
                        })
                        st["nextPowerupId"] += 1

                remaining_powerups = []
                for pu in st["powerups"]:
                    picked = False
                    for sp in st["players"]:
                        if math.hypot(sp["x"] - pu["x"], sp["y"] - pu["y"]) <= PLAYER_RADIUS + POWERUP_RADIUS:
                            if pu["kind"] == "heal":
                                sp["hp"] = min(MAX_HP, sp["hp"] + 1)
                            elif pu["kind"] == "rapid":
                                sp["rapidUntil"] = now_ms + 8000
                            elif pu["kind"] == "shield":
                                sp["shieldUntil"] = now_ms + 7000
                            picked = True
                            break
                    if not picked:
                        remaining_powerups.append(pu)
                st["powerups"] = remaining_powerups

                remaining_balls = []
                for b in st["snowballs"]:
                    b["x"] += b["vx"] * dt
                    b["y"] += b["vy"] * dt
                    if b["x"] < -BALL_RADIUS or b["x"] > ARENA_W + BALL_RADIUS or b["y"] < -BALL_RADIUS or b["y"] > ARENA_H + BALL_RADIUS:
                        continue

                    hit_block = False
                    for blk in st["blocks"]:
                        if blk["hp"] > 0 and self._circle_rect_hit(b["x"], b["y"], BALL_RADIUS, blk):
                            blk["hp"] = max(0, blk["hp"] - 1)
                            hit_block = True
                            break
                    if hit_block:
                        continue

                    hit_player = False
                    for sp in st["players"]:
                        if sp["clientId"] == b["ownerId"]:
                            continue
                        if math.hypot(sp["x"] - b["x"], sp["y"] - b["y"]) <= PLAYER_RADIUS + BALL_RADIUS:
                            hit_player = True
                            if sp["shieldUntil"] > now_ms:
                                sp["shieldUntil"] = 0
                            else:
                                sp["hp"] = max(0, sp["hp"] - 1)
                                owner_rp = room.get_player(b["ownerId"])
                                if owner_rp:
                                    owner_rp.score += 1
                            break
                    if not hit_player:
                        remaining_balls.append(b)
                st["snowballs"] = remaining_balls

                p0, p1 = st["players"][0], st["players"][1]
                finished = False
                if p0["hp"] <= 0 and p1["hp"] <= 0:
                    room.is_draw = True
                    room.winner_id = None
                    finished = True
                elif p0["hp"] <= 0:
                    room.winner_id = p1["clientId"]
                    finished = True
                elif p1["hp"] <= 0:
                    room.winner_id = p0["clientId"]
                    finished = True
                elif st["timeLeft"] <= 0.0:
                    if p0["hp"] > p1["hp"]:
                        room.winner_id = p0["clientId"]
                    elif p1["hp"] > p0["hp"]:
                        room.winner_id = p1["clientId"]
                    else:
                        room.is_draw = True
                        room.winner_id = None
                    finished = True

                pub = room.public_state()
                await self.broadcast_room(room, {
                    "type": "game_event",
                    "code": room.code,
                    "game": "snowball",
                    "kind": "tick",
                    "payload": pub,
                })

                if finished:
                    room.status = "finished"
                    room.loop_task = None
                    await self.broadcast_room_state(room)
                    await self.broadcast_rooms_list()
                    break
        except asyncio.CancelledError:
            pass

    async def _handle_connect4_action(self, client: Any, room: Room, data: dict[str, Any]) -> None:
        if data.get("action") != "drop":
            await self.send_error(client.client_id, "bad_payload", "Invalid connect4 action.")
            return
        st = room.state
        if st.get("turnId") != client.client_id:
            await self.send_error(client.client_id, "not_your_turn", "Not your turn.")
            return
        col = data.get("col")
        if not isinstance(col, int) or isinstance(col, bool) or col < 0 or col >= 7:
            await self.send_error(client.client_id, "invalid_move", "Invalid column.")
            return

        board = st["board"]
        target_row = None
        for r in range(5, -1, -1):
            if board[r][col] is None:
                target_row = r
                break
        if target_row is None:
            await self.send_error(client.client_id, "invalid_move", "Column is full.")
            return

        board[target_row][col] = client.client_id
        st["lastMove"] = {"r": target_row, "c": col, "clientId": client.client_id}

        win_cells = self._find_connect4_win(board, target_row, col, client.client_id)
        if win_cells:
            st["winCells"] = win_cells
            room.status = "finished"
            room.winner_id = client.client_id
            rp = room.get_player(client.client_id)
            if rp:
                rp.score += 1
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        if all(cell is not None for cell in board[0]):
            room.status = "finished"
            room.is_draw = True
            room.winner_id = None
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        other = next((p for p in room.players if p.client_id != client.client_id), None)
        if other:
            st["turnId"] = other.client_id
        await self.broadcast_room_state(room)

    @staticmethod
    def _find_connect4_win(board: list[list[Optional[str]]], r: int, c: int, cid: str) -> list[list[int]]:
        for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
            cells = [[r, c]]
            for sign in (1, -1):
                nr, nc = r + dr * sign, c + dc * sign
                while 0 <= nr < 6 and 0 <= nc < 7 and board[nr][nc] == cid:
                    cells.append([nr, nc])
                    nr += dr * sign
                    nc += dc * sign
            if len(cells) >= 4:
                cells.sort()
                return cells
        return []

    async def _handle_memory_action(self, client: Any, room: Room, data: dict[str, Any]) -> None:
        if data.get("action") != "flip":
            await self.send_error(client.client_id, "bad_payload", "Invalid memory action.")
            return
        st = room.state
        if st.get("turnId") != client.client_id:
            await self.send_error(client.client_id, "not_your_turn", "Not your turn.")
            return
        if st.get("locked") or len(st.get("flipped", [])) >= 2:
            await self.send_error(client.client_id, "invalid_move", "Board is locked.")
            return
        idx = data.get("index")
        cards = st["cards"]
        if not isinstance(idx, int) or isinstance(idx, bool) or idx < 0 or idx >= len(cards):
            await self.send_error(client.client_id, "invalid_move", "Invalid card index.")
            return
        card = cards[idx]
        if card["revealed"] or card["matched"]:
            await self.send_error(client.client_id, "invalid_move", "Card already revealed.")
            return

        card["revealed"] = True
        st["flipped"].append(idx)

        if len(st["flipped"]) == 1:
            await self.broadcast_room_state(room)
            return

        i1, i2 = st["flipped"]
        c1, c2 = cards[i1], cards[i2]
        if c1["_icon"] == c2["_icon"]:
            c1["matched"] = True
            c2["matched"] = True
            c1["ownerId"] = client.client_id
            c2["ownerId"] = client.client_id
            st["flipped"] = []
            rp = room.get_player(client.client_id)
            if rp:
                rp.score += 1

            if all(c["matched"] for c in cards):
                room.status = "finished"
                max_score = max(p.score for p in room.players)
                leaders = [p for p in room.players if p.score == max_score]
                if len(leaders) == 1:
                    room.winner_id = leaders[0].client_id
                    room.is_draw = False
                else:
                    room.winner_id = None
                    room.is_draw = True
                await self.broadcast_room_state(room)
                await self.broadcast_rooms_list()
            else:
                await self.broadcast_room_state(room)
            return

        st["locked"] = True
        await self.broadcast_room_state(room)
        captured_gen = room.match_gen
        room.cancel_timer()
        room.timer_task = asyncio.create_task(
            self._memory_mismatch_reset(room, captured_gen, i1, i2, client.client_id)
        )

    async def _memory_mismatch_reset(
        self,
        room: Room,
        captured_gen: int,
        i1: int,
        i2: int,
        current_turn_id: str,
    ) -> None:
        try:
            await asyncio.sleep(0.9)
            if room.match_gen != captured_gen or room.status != "playing" or room.code not in self.rooms:
                return
            st = room.state
            cards = st["cards"]
            if not cards[i1]["matched"]:
                cards[i1]["revealed"] = False
            if not cards[i2]["matched"]:
                cards[i2]["revealed"] = False
            st["flipped"] = []
            st["locked"] = False
            if room.players:
                cur_idx = next((i for i, p in enumerate(room.players) if p.client_id == current_turn_id), 0)
                st["turnId"] = room.players[(cur_idx + 1) % len(room.players)].client_id
            room.timer_task = None
            await self.broadcast_room_state(room)
        except asyncio.CancelledError:
            pass

    @staticmethod
    def _sketch_scores(room: Room) -> list[dict[str, Any]]:
        items = [
            {"clientId": p.client_id, "nick": p.nick, "score": p.score}
            for p in room.players
        ]
        items.sort(key=lambda x: -x["score"])
        return items

    async def _start_next_sketch_round(self, room: Room) -> None:
        st = room.state
        st["round"] += 1
        st["roundGen"] += 1
        st["roundTransition"] = False
        st["drawerCursor"] = (st["drawerCursor"] + 1) % len(room.players)
        drawer = room.players[st["drawerCursor"]]
        st["drawerId"] = drawer.client_id

        available = [w for w in WORD_BANK if w["en"] not in st["usedWords"]]
        if not available:
            st["usedWords"] = []
            available = list(WORD_BANK)
        choice = random.choice(available)
        st["usedWords"].append(choice["en"])

        st["wordPl"] = choice["pl"]
        st["wordEn"] = choice["en"]
        st["maskPl"] = mask_word(choice["pl"])
        st["maskEn"] = mask_word(choice["en"])
        st["guessedIds"] = []
        st["timeLeft"] = 60

        await self.broadcast_room_state(room)
        await self.broadcast_room(room, {
            "type": "game_event",
            "code": room.code,
            "game": "sketch",
            "kind": "round_start",
            "payload": {
                "round": st["round"],
                "totalRounds": st["totalRounds"],
                "roundGen": st["roundGen"],
                "drawerId": st["drawerId"],
                "maskPl": st["maskPl"],
                "maskEn": st["maskEn"],
                "timeLeft": st["timeLeft"],
            },
        })
        await self.send_to_client(drawer.client_id, {
            "type": "game_event",
            "code": room.code,
            "game": "sketch",
            "kind": "prompt_secret",
            "payload": {
                "pl": st["wordPl"],
                "en": st["wordEn"],
                "roundGen": st["roundGen"],
            },
        })

        captured_match_gen = room.match_gen
        captured_round_gen = st["roundGen"]
        room.cancel_timer(exclude_current=True)
        room.timer_task = asyncio.create_task(
            self._sketch_round_timer(room, captured_match_gen, captured_round_gen)
        )

    async def _sketch_round_timer(self, room: Room, captured_match_gen: int, captured_round_gen: int) -> None:
        try:
            while (
                room.status == "playing"
                and room.match_gen == captured_match_gen
                and room.state.get("roundGen") == captured_round_gen
                and not room.state.get("roundTransition")
                and room.code in self.rooms
            ):
                await asyncio.sleep(1.0)
                if (
                    room.status != "playing"
                    or room.match_gen != captured_match_gen
                    or room.state.get("roundGen") != captured_round_gen
                    or room.state.get("roundTransition")
                    or room.code not in self.rooms
                ):
                    break
                room.state["timeLeft"] = max(0, room.state["timeLeft"] - 1)
                if room.state["timeLeft"] <= 0:
                    await self._finish_sketch_round(room, reason="timeout", pause_s=2.5)
                    break
        except asyncio.CancelledError:
            pass

    async def _finish_sketch_round(self, room: Room, reason: str, pause_s: float) -> None:
        st = room.state
        if st.get("roundTransition"):
            return
        st["roundTransition"] = True
        room.cancel_timer(exclude_current=True)

        scores = self._sketch_scores(room)
        await self.broadcast_room(room, {
            "type": "game_event",
            "code": room.code,
            "game": "sketch",
            "kind": "round_end",
            "payload": {
                "wordPl": st["wordPl"],
                "wordEn": st["wordEn"],
                "reason": reason,
                "scores": scores,
            },
        })

        if st["round"] >= st["totalRounds"] or len(room.players) < 2:
            room.status = "finished"
            if room.players:
                max_score = max(p.score for p in room.players)
                leaders = [p for p in room.players if p.score == max_score]
                if len(leaders) == 1:
                    room.winner_id = leaders[0].client_id
                    room.is_draw = False
                else:
                    room.winner_id = None
                    room.is_draw = True
            await self.broadcast_room(room, {
                "type": "game_event",
                "code": room.code,
                "game": "sketch",
                "kind": "game_over",
                "payload": {
                    "winnerId": room.winner_id,
                    "scores": scores,
                },
            })
            await self.broadcast_room_state(room)
            await self.broadcast_rooms_list()
            return

        captured_match_gen = room.match_gen
        captured_round_gen = st["roundGen"]
        room.timer_task = asyncio.create_task(
            self._sketch_advance_after_pause(room, captured_match_gen, captured_round_gen, pause_s)
        )

    async def _sketch_advance_after_pause(
        self,
        room: Room,
        captured_match_gen: int,
        captured_round_gen: int,
        pause_s: float,
    ) -> None:
        try:
            await asyncio.sleep(pause_s)
            if (
                room.status != "playing"
                or room.match_gen != captured_match_gen
                or room.state.get("roundGen") != captured_round_gen
                or room.code not in self.rooms
            ):
                return
            if len(room.players) < 2:
                return
            await self._start_next_sketch_round(room)
        except asyncio.CancelledError:
            pass

    async def _handle_sketch_action(self, client: Any, room: Room, data: dict[str, Any]) -> None:
        st = room.state
        action = data.get("action")

        if action == "stroke":
            if st.get("drawerId") != client.client_id:
                await self.send_error(client.client_id, "not_drawer", "Only the drawer can draw.")
                return
            if st.get("roundTransition"):
                return
            now = time.time()
            win = st["strokeWindows"].setdefault(client.client_id, deque())
            while win and now - win[0] > 1.0:
                win.popleft()
            if len(win) >= 60:
                await self.send_error(client.client_id, "rate_limited", "Drawing too fast.")
                return
            win.append(now)

            x0, y0 = data.get("x0"), data.get("y0")
            x1, y1 = data.get("x1"), data.get("y1")
            size = data.get("size", 4)
            color = data.get("color", "#1b1b1b")
            if not (is_finite_num(x0) and is_finite_num(y0) and is_finite_num(x1) and is_finite_num(y1) and is_finite_num(size)):
                await self.send_error(client.client_id, "bad_payload", "Invalid stroke coordinates.")
                return
            if not isinstance(color, str) or color.lower() not in SKETCH_COLORS:
                color = "#1b1b1b"
            else:
                color = color.lower()

            payload = {
                "x0": round(max(0.0, min(600.0, float(x0))), 2),
                "y0": round(max(0.0, min(360.0, float(y0))), 2),
                "x1": round(max(0.0, min(600.0, float(x1))), 2),
                "y1": round(max(0.0, min(360.0, float(y1))), 2),
                "color": color,
                "size": round(max(2.0, min(18.0, float(size))), 1),
            }
            await self.broadcast_room(room, {
                "type": "game_event",
                "code": room.code,
                "game": "sketch",
                "kind": "stroke",
                "payload": payload,
            })
            return

        if action == "clear_canvas":
            if st.get("drawerId") != client.client_id:
                await self.send_error(client.client_id, "not_drawer", "Only the drawer can clear canvas.")
                return
            if st.get("roundTransition"):
                return
            await self.broadcast_room(room, {
                "type": "game_event",
                "code": room.code,
                "game": "sketch",
                "kind": "clear_canvas",
                "payload": {},
            })
            return

        if action == "guess":
            if st.get("roundTransition"):
                return
            if st.get("drawerId") == client.client_id:
                await self.send_error(client.client_id, "invalid_move", "Drawer cannot guess.")
                return
            text = sanitize_chat_text(data.get("text"), max_len=64)
            if not text:
                await self.send_error(client.client_id, "bad_payload", "Empty guess.")
                return

            now = time.time()
            last_chat = st["chatTimestamps"].get(client.client_id, 0.0)
            if now - last_chat < 0.35:
                await self.send_error(client.client_id, "rate_limited", "Slow down!")
                return
            st["chatTimestamps"][client.client_id] = now

            norm_guess = normalize_guess(text)
            norm_pl = normalize_guess(st["wordPl"])
            norm_en = normalize_guess(st["wordEn"])

            if client.client_id in st["guessedIds"]:
                if (norm_pl and norm_pl in norm_guess) or (norm_en and norm_en in norm_guess):
                    await self.send_error(client.client_id, "invalid_move", "Do not spoil the secret word!")
                    return
                await self.broadcast_room(room, {
                    "type": "game_event",
                    "code": room.code,
                    "game": "sketch",
                    "kind": "chat",
                    "payload": {
                        "clientId": client.client_id,
                        "nick": client.nick,
                        "text": text,
                    },
                })
                return

            if norm_guess and (norm_guess == norm_pl or norm_guess == norm_en):
                st["guessedIds"].append(client.client_id)
                guesser_rp = room.get_player(client.client_id)
                drawer_rp = room.get_player(st["drawerId"])
                if guesser_rp:
                    guesser_rp.score += 10
                if drawer_rp:
                    drawer_rp.score += 5

                await self.broadcast_room(room, {
                    "type": "game_event",
                    "code": room.code,
                    "game": "sketch",
                    "kind": "guess_correct",
                    "payload": {
                        "clientId": client.client_id,
                        "nick": client.nick,
                        "points": 10,
                        "guessedIds": list(st["guessedIds"]),
                    },
                })
                await self.broadcast_room_state(room)

                if len(st["guessedIds"]) >= max(1, len(room.players) - 1):
                    await self._finish_sketch_round(room, reason="all_guessed", pause_s=2.5)
                return

            await self.broadcast_room(room, {
                "type": "game_event",
                "code": room.code,
                "game": "sketch",
                "kind": "chat",
                "payload": {
                    "clientId": client.client_id,
                    "nick": client.nick,
                    "text": text,
                },
            })
            return

        await self.send_error(client.client_id, "bad_payload", "Unknown sketch action.")

    async def reap_idle_rooms(self, max_idle_s: float = 1800.0) -> None:
        now = time.time()
        expired = [code for code, r in self.rooms.items() if now - r.last_activity > max_idle_s]
        if not expired:
            return
        for code in expired:
            room = self.rooms.pop(code, None)
            if not room:
                continue
            room.cancel_tasks()
            for p in list(room.players):
                await self.send_to_client(p.client_id, {"type": "room_left", "reason": "expired"})
        await self.broadcast_rooms_list()
