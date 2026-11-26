import asyncio
import json
from typing import Dict, List, Any
from datetime import datetime

class EventManager:
    def __init__(self):
        # run_id -> list of event dicts
        self.history: Dict[str, List[Dict[str, Any]]] = {}
        # run_id -> list of asyncio.Queue
        self.listeners: Dict[str, List[asyncio.Queue]] = {}

    def publish(self, run_id: str, stage: str, event_type: str, message: str, level: str = "info", payload: Dict[str, Any] = None):
        event = {
            "run_id": run_id,
            "stage": stage,
            "event_type": event_type,
            "level": level,
            "message": message,
            "payload": payload or {},
            "timestamp": datetime.utcnow().isoformat()
        }
        if run_id not in self.history:
            self.history[run_id] = []
        self.history[run_id].append(event)

        # Notify active listeners
        if run_id in self.listeners:
            for q in self.listeners[run_id]:
                q.put_nowait(event)

    def subscribe(self, run_id: str) -> asyncio.Queue:
        q = asyncio.Queue()
        if run_id not in self.listeners:
            self.listeners[run_id] = []
        self.listeners[run_id].append(q)
        return q

    def unsubscribe(self, run_id: str, q: asyncio.Queue):
        if run_id in self.listeners and q in self.listeners[run_id]:
            self.listeners[run_id].remove(q)

    def get_history(self, run_id: str) -> List[Dict[str, Any]]:
        return self.history.get(run_id, [])

event_manager = EventManager()
