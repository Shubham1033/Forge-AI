from fastapi import APIRouter, HTTPException
from fastapi.responses import JSONResponse
import os
from backend.app.api.pipeline import ARTIFACTS_STORE

router = APIRouter(prefix="/api/artifacts", tags=["artifacts"])

@router.get("/demos/prompts")
def get_demo_prompts():
    """Reads and returns the synthesis prompts directly from demos directory."""
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "..", "demos"))
    hr_prompt_file = os.path.join(base_dir, "hr_policy", "synthesis_prompt.txt")
    procurement_prompt_file = os.path.join(base_dir, "procurement", "synthesis_prompt.txt")

    hr_text = ""
    if os.path.exists(hr_prompt_file):
        with open(hr_prompt_file, "r", encoding="utf-8") as f:
            hr_text = f.read().strip()

    procurement_text = ""
    if os.path.exists(procurement_prompt_file):
        with open(procurement_prompt_file, "r", encoding="utf-8") as f:
            procurement_text = f.read().strip()

    def clean_prompt(raw: str) -> str:
        if not raw:
            return ""
        # Strip header like 'SYNTHESIS PROMPT FOR ...:\n\n'
        if ":" in raw and "SYNTHESIS PROMPT" in raw:
            parts = raw.split(":", 1)
            raw = parts[1].strip()
        # Strip outer quotes if any
        if raw.startswith('"') and raw.endswith('"'):
            raw = raw[1:-1].strip()
        return raw

    return JSONResponse(content={
        "hr_policy": clean_prompt(hr_text),
        "procurement": clean_prompt(procurement_text),
        "hr_policy_raw": hr_text,
        "procurement_raw": procurement_text
    })

@router.get("/{run_id}")
def get_run_artifacts(run_id: str):
    artifacts = ARTIFACTS_STORE.get(run_id)
    if not artifacts:
        raise HTTPException(status_code=404, detail="Artifacts not found for this run")
    return JSONResponse(content=artifacts)

@router.get("/{run_id}/{artifact_type}")
def get_specific_artifact(run_id: str, artifact_type: str):
    artifacts = ARTIFACTS_STORE.get(run_id)
    if not artifacts or artifact_type not in artifacts:
        raise HTTPException(status_code=404, detail=f"Artifact '{artifact_type}' not found for run {run_id}")
    return JSONResponse(content=artifacts[artifact_type])
