import os
from collections import defaultdict
from contextlib import asynccontextmanager
from typing import Dict, List
from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from app.routes.api import router as api_router
from app.services.feedback_db import init_db

load_dotenv()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SignBridge AI API",
    version="1.0.0",
    description="Privacy-first backend for optional sentence refinement and consented feedback.",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:4173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

app.include_router(api_router)


class ConversationRoomManager:
    """In-memory WebSocket relay for real-time two-way ASL communication rooms."""

    def __init__(self) -> None:
        self.rooms: Dict[str, List[WebSocket]] = defaultdict(list)

    async def connect(self, room_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.rooms[room_id].append(websocket)

    def disconnect(self, room_id: str, websocket: WebSocket) -> None:
        if websocket in self.rooms.get(room_id, []):
            self.rooms[room_id].remove(websocket)
        if not self.rooms.get(room_id):
            self.rooms.pop(room_id, None)

    async def broadcast(self, room_id: str, payload: dict, sender: WebSocket) -> None:
        for conn in list(self.rooms.get(room_id, [])):
            if conn is not sender:
                try:
                    await conn.send_json(payload)
                except Exception:
                    self.disconnect(room_id, conn)


room_manager = ConversationRoomManager()


@app.websocket("/ws/conversation/{room_id}")
async def conversation_websocket(websocket: WebSocket, room_id: str) -> None:
    safe_room = "".join(ch for ch in room_id if ch.isalnum() or ch in "-_")[:48] or "lobby"
    await room_manager.connect(safe_room, websocket)
    try:
        while True:
            data = await websocket.receive_json()
            if isinstance(data, dict):
                await room_manager.broadcast(safe_room, data, websocket)
    except WebSocketDisconnect:
        room_manager.disconnect(safe_room, websocket)
    except Exception:
        room_manager.disconnect(safe_room, websocket)
