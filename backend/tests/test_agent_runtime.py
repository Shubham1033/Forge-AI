import pytest
from backend.app.schemas.contracts import RequirementsDocument, GroundabilityReport, GroundabilityTopicCheck
from backend.app.generator.agent_factory import AgentFactory
from backend.app.runtime.generic_agent import GenericAgentRuntime
from backend.app.documents.vector_store import vector_store
import backend.app.tools.implementations  # registers tools

def test_tool_selection_safeguard():
    # HR Requirements must NEVER get weather tool
    hr_reqs = RequirementsDocument(
        title="HR Policy Assistant",
        scope="HR questions regarding annual leave and medical coverage",
        audience="Staff",
        tone="Professional",
        must_answer_topics=["Annual Leave", "Medical Coverage"],
        must_refuse_topics=["Legal claims"],
        document_inventory=["hr.pdf"]
    )
    groundability = GroundabilityReport(
        overall_status="ready",
        coverage_score=100.0,
        topic_checks=[],
        summary="All supported"
    )

    agent_def = AgentFactory.generate_agent_definition(hr_reqs, groundability, "run_test_hr")
    assert "weather_api" not in agent_def.tools
    assert "current_date" in agent_def.tools

def test_generic_agent_runtime():
    run_id = "run_test_runtime"
    vector_store.clear_run(run_id)
    vector_store.add_chunk(
        "chunk_1",
        "file_1",
        run_id,
        "Annual leave is 25 working days per calendar year.",
        {"doc": "leave_policy.pdf", "page_or_row": "Page 3"}
    )

    reqs = RequirementsDocument(
        title="Policy Assistant",
        scope="Company policies",
        audience="All staff",
        tone="Helpful",
        must_answer_topics=["Annual Leave"],
        must_refuse_topics=["Investment advice", "Salary negotiation"],
        document_inventory=["leave_policy.pdf"]
    )
    groundability = GroundabilityReport(
        overall_status="ready",
        coverage_score=100.0,
        topic_checks=[],
        summary="Supported"
    )

    agent_def = AgentFactory.generate_agent_definition(reqs, groundability, run_id)
    runtime = GenericAgentRuntime(agent_def)

    # 1. Answerable test
    ans = runtime.chat("How many days of annual leave are provided?")
    assert not ans["is_refusal"]
    assert len(ans["citations"]) > 0
    assert "leave_policy.pdf" in ans["citations"][0]

    # 2. Refusal test
    refusal = runtime.chat("Can you give me investment advice for my stock portfolio?")
    assert refusal["is_refusal"]
    assert "outside my permitted operational scope" in refusal["response"]
