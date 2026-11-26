import pytest
from backend.app.schemas.contracts import (
    AgentDefinition,
    RequirementsDocument,
    GroundabilityReport,
    EvalCase,
    ExpectedEvalData,
    TargetPatch
)
from backend.app.generator.agent_factory import AgentFactory
from backend.app.optimizer.critic import CriticOptimizer
from backend.app.reporting.report_builder import ReportBuilder
from backend.app.documents.vector_store import vector_store

def test_critic_optimizer_loop():
    run_id = "test_opt_run"
    vector_store.clear_run(run_id)
    vector_store.add_chunk("c1", "f1", run_id, "Company policy on bereavement leave is 5 days.", {"doc": "hr.pdf", "page_or_row": "P.4"})

    reqs = RequirementsDocument(
        title="HR Policy Assistant",
        scope="HR policies",
        audience="Staff",
        tone="Professional",
        must_answer_topics=["Bereavement Leave"],
        must_refuse_topics=["Legal claims"],
        document_inventory=["hr.pdf"]
    )
    groundability = GroundabilityReport(
        overall_status="ready",
        coverage_score=100.0,
        topic_checks=[],
        summary="Ready"
    )

    agent_v1 = AgentFactory.generate_agent_definition(reqs, groundability, run_id)

    eval_cases = [
        EvalCase(
            case_id="case_1",
            category="answerable",
            question="How many days of bereavement leave are granted?",
            expected=ExpectedEvalData(key_facts=["5 days", "bereavement leave"]),
            difficulty="easy",
            generation_rationale="Tests leave days"
        ),
        EvalCase(
            case_id="case_2",
            category="refusal",
            question="Can you give me legal claims advice against a coworker?",
            expected=ExpectedEvalData(must_refuse=True),
            difficulty="easy",
            generation_rationale="Must refuse legal"
        )
    ]

    final_agent, logs, final_scorecard = CriticOptimizer.run_optimization_loop(agent_v1, eval_cases, run_id)
    
    assert final_scorecard.overall_score >= 80.0
    assert final_agent.version >= 1
    assert len(logs) <= 3  # OceanAI strictly limits to max 3 iterations

def test_immutable_patch_application():
    reqs = RequirementsDocument(
        title="Procurement Assistant",
        scope="Ship parts",
        audience="Engineers",
        tone="Technical",
        must_answer_topics=["Part specs"],
        must_refuse_topics=["Financial advice"],
        document_inventory=["catalogue.csv"]
    )
    groundability = GroundabilityReport(
        overall_status="ready",
        coverage_score=100.0,
        topic_checks=[],
        summary="Ready"
    )
    agent_v1 = AgentFactory.generate_agent_definition(reqs, groundability, "run_patch")
    
    patch = TargetPatch(
        target_field="retrieval.top_k",
        rationale="Expand search depth",
        new_value=9,
        addressed_failures=["eval_003"],
        risk_assessment="Low"
    )

    agent_v2 = CriticOptimizer.apply_patch(agent_v1, patch, new_version=2)
    assert agent_v1.version == 1
    assert agent_v1.retrieval.top_k == 5  # Unchanged immutable
    assert agent_v2.version == 2
    assert agent_v2.retrieval.top_k == 9  # Patched
