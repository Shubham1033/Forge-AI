from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.app.schemas.contracts import AgentDefinition
from backend.app.api.pipeline import AGENTS_STORE
from backend.app.runtime.generic_agent import GenericAgentRuntime

router = APIRouter(prefix="/api/agents", tags=["agents"])

class ChatRequest(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    is_refusal: bool
    citations: List[str]
    retrieved_chunks: List[str]
    tools_invoked: List[str]

@router.get("", response_model=List[Dict[str, Any]])
def list_agents():
    import json
    from backend.app.db.database import get_connection
    res_map = {}
    
    # 1. Database agents
    try:
        conn = get_connection()
        c = conn.cursor()
        c.execute("SELECT id, run_id, version, definition_json, created_at FROM agent_definitions ORDER BY created_at DESC")
        rows = c.fetchall()
        conn.close()
        for r in rows:
            data = json.loads(r["definition_json"]) if r["definition_json"] else {}
            aid = data.get("agent_id") or r["id"].split("_v")[0]
            if aid not in res_map:
                res_map[aid] = {
                    "agent_id": aid,
                    "name": data.get("name", "Custom Agent"),
                    "description": data.get("description", ""),
                    "version": r["version"],
                    "source_run_id": r["run_id"],
                    "tools": data.get("tools", []),
                    "created_at": r["created_at"],
                    "model": data.get("model", {"provider": "google", "model_id": "gemini-3.5-flash-lite"})
                }
    except Exception:
        pass

    # 2. In-memory override
    for aid, agent in AGENTS_STORE.items():
        res_map[aid] = {
            "agent_id": agent.agent_id,
            "name": agent.name,
            "description": agent.description,
            "version": agent.version,
            "source_run_id": agent.source_run_id,
            "tools": agent.tools,
            "created_at": agent.created_at,
            "model": agent.model
        }
    return list(res_map.values())

@router.get("/{agent_id}")
def get_agent(agent_id: str):
    import json
    agent = AGENTS_STORE.get(agent_id)
    if not agent:
        # Fallback to database
        from backend.app.db.database import get_connection
        conn = get_connection()
        c = conn.cursor()
        c.execute("SELECT definition_json FROM agent_definitions WHERE id LIKE ? OR id = ? ORDER BY version DESC LIMIT 1", (f"{agent_id}%", agent_id))
        row = c.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="Agent not found")
        data = json.loads(row["definition_json"])
        return data
    return agent.model_dump()

@router.post("/{agent_id}/chat", response_model=ChatResponse)
def chat_with_agent(agent_id: str, payload: ChatRequest):
    import json
    agent = AGENTS_STORE.get(agent_id)
    if not agent:
        from backend.app.db.database import get_connection
        conn = get_connection()
        c = conn.cursor()
        c.execute("SELECT definition_json FROM agent_definitions WHERE id LIKE ? OR id = ? ORDER BY version DESC LIMIT 1", (f"{agent_id}%", agent_id))
        row = c.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="Agent not found")
        data = json.loads(row["definition_json"])
        agent = AgentDefinition(**data)
        AGENTS_STORE[agent_id] = agent
    
    runtime = GenericAgentRuntime(agent)
    result = runtime.chat(payload.message)
    return ChatResponse(**result)

@router.delete("/{agent_id}")
def delete_agent(agent_id: str):
    """Deletes an agent definition from memory and database."""
    from backend.app.db.repository import db_repo
    if agent_id in AGENTS_STORE:
        del AGENTS_STORE[agent_id]
    db_repo.delete_agent(agent_id)
    return {"status": "deleted", "agent_id": agent_id}
