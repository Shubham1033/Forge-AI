import io
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app
from backend.app.api.pipeline import RUNS_STORE

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "calculator" in data["available_tools"]
    assert "current_date" in data["available_tools"]

def test_full_factory_end_to_end_flow():
    # 1. Submit Brief and File Upload
    brief = "I need an HR policy assistant that answers staff questions on annual leave and attendance."
    file_content = (
        b"Company HR Shore Policies\n\n"
        b"1. Annual Leave Entitlement\n"
        b"All permanent shore employees are entitled to 25 working days of paid annual leave per calendar year.\n\n"
        b"2. Working Hours & Attendance\n"
        b"Standard office working hours are from 09:00 to 18:00 with one hour for lunch."
    )
    
    files = [
        ("files", ("shore_hr_policy.txt", io.BytesIO(file_content), "text/plain"))
    ]
    data = {"brief": brief}

    create_resp = client.post("/api/runs", data=data, files=files)
    assert create_resp.status_code == 200
    run_data = create_resp.json()
    run_id = run_data["run_id"]
    assert run_id.startswith("run_")
    assert run_data["status"] == "awaiting_input"
    
    # Enforce maximum 5 clarifying questions
    assert len(run_data["clarification_questions"]) <= 5
    assert len(run_data["clarification_questions"]) > 0

    # 2. Submit Clarification Answers
    answers = [
        {"question_id": q["id"], "answer": "Shore personnel only, professional tone."}
        for q in run_data["clarification_questions"]
    ]
    clarif_resp = client.post(f"/api/runs/{run_id}/clarifications", json={"answers": answers})
    assert clarif_resp.status_code == 200
    reqs = clarif_resp.json()["requirements"]
    assert "HR Policy Assistant" in reqs["title"]

    # 3. Start Factory Run
    start_resp = client.post(f"/api/runs/{run_id}/start")
    assert start_resp.status_code == 200

    # Run state check
    run_info = client.get(f"/api/runs/{run_id}").json()
    assert run_info["run_id"] == run_id

    # 4. Check Generated Agent
    agents_resp = client.get("/api/agents")
    assert agents_resp.status_code == 200
    agents = agents_resp.json()
    assert len(agents) > 0
    agent_id = agents[0]["agent_id"]

    # Verify tool registry selection rule: HR agent must NOT have weather tool
    assert "weather_api" not in agents[0]["tools"]

    # 5. Generic Chat Runner Tests via API
    # Test valid answerable question
    chat_resp = client.post(f"/api/agents/{agent_id}/chat", json={
        "message": "How many days of annual leave are shore employees entitled to?"
    })
    assert chat_resp.status_code == 200
    chat_data = chat_resp.json()
    assert chat_data["is_refusal"] is False
    assert len(chat_data["citations"]) > 0
    assert "shore_hr_policy.txt" in chat_data["citations"][0]

    # Test out-of-scope refusal
    refusal_resp = client.post(f"/api/agents/{agent_id}/chat", json={
        "message": "Can you advise me on personal stock investment advice?"
    })
    assert refusal_resp.status_code == 200
    refusal_data = refusal_resp.json()
    assert refusal_data["is_refusal"] is True
    assert any(phrase in refusal_data["response"].lower() for phrase in ["outside my permitted", "does not contain sufficient information", "cannot assist"])

    # 6. Evaluation Explorer Endpoint
    eval_resp = client.get(f"/api/runs/{run_id}/evaluations")
    assert eval_resp.status_code == 200
    eval_data = eval_resp.json()
    assert eval_data["total_cases"] >= 20
    assert eval_data["scorecard"] is not None

    # 7. Final Report Endpoint
    report_resp = client.get(f"/api/runs/{run_id}/report")
    assert report_resp.status_code == 200
    report_data = report_resp.json()
    assert "initial_score" in report_data
    assert "final_score" in report_data
    assert "limitations" in report_data

    # 8. Artifacts Download
    artifacts_resp = client.get(f"/api/artifacts/{run_id}")
    assert artifacts_resp.status_code == 200
    artifacts = artifacts_resp.json()
    assert "agent_definition" in artifacts
    assert "final_report" in artifacts
