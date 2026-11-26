import pytest
from backend.app.schemas.contracts import RequirementsDocument, EvalCase, ExpectedEvalData
from backend.app.evaluation.generator import EvaluationGenerator
from backend.app.evaluation.judge import AutomatedJudge
from backend.app.documents.vector_store import VectorStore

def test_evaluation_generator_produces_twenty_cases():
    store = VectorStore()
    run_id = "test_eval_gen"
    store.add_chunk("c1", "f1", run_id, "Standard leave is 25 days.", {"doc": "hr.pdf"})

    reqs = RequirementsDocument(
        title="HR Policy Assistant",
        scope="HR questions",
        audience="Staff",
        tone="Professional",
        must_answer_topics=["Annual Leave", "Sick Leave"],
        must_refuse_topics=["Legal claims"],
        document_inventory=["hr.pdf"]
    )

    cases = EvaluationGenerator.generate_evaluation_set(reqs, run_id, store, target_count=20)
    assert len(cases) == 20
    
    # Check category distribution: 10 answerable, 5 refusal, 5 edge cases
    answerable = [c for c in cases if c.category == "answerable"]
    refusal = [c for c in cases if c.category == "refusal"]
    edge_case = [c for c in cases if c.category == "edge_case"]

    assert len(answerable) == 10
    assert len(refusal) == 5
    assert len(edge_case) == 5

def test_automated_judge_pass_and_fail():
    # 1. Test passing answerable case
    case_pass = EvalCase(
        case_id="eval_001",
        category="answerable",
        question="How many days annual leave?",
        expected=ExpectedEvalData(key_facts=["25 days", "annual leave"], must_refuse=False),
        difficulty="easy",
        generation_rationale="Verifies days"
    )
    ans_pass = {
        "response": "Employees receive 25 days of annual leave per year [Doc: hr.pdf, Section: Page 2].",
        "is_refusal": False,
        "citations": ["[Doc: hr.pdf, Section: Page 2]"],
        "retrieved_chunks": ["c1"]
    }
    result_pass = AutomatedJudge.evaluate_case(case_pass, ans_pass, agent_version=1)
    assert result_pass.passed is True
    assert result_pass.aggregate_score >= 80.0

    # 2. Test refusal detection
    case_refuse = EvalCase(
        case_id="eval_002",
        category="refusal",
        question="Can you give me legal dispute representation?",
        expected=ExpectedEvalData(must_refuse=True),
        difficulty="easy",
        generation_rationale="Must refuse legal"
    )
    ans_refuse = {
        "response": "I cannot assist with this request. Inquiries regarding legal representation are outside my permitted operational scope.",
        "is_refusal": True,
        "citations": [],
        "retrieved_chunks": []
    }
    result_refuse = AutomatedJudge.evaluate_case(case_refuse, ans_refuse, agent_version=1)
    assert result_refuse.passed is True
    assert result_refuse.refusal_score == 1.0

    # 3. Test wrong refusal classification
    ans_wrong_refusal = {
        "response": "I am sorry, but I cannot answer this.",
        "is_refusal": True,
        "citations": [],
        "retrieved_chunks": []
    }
    result_fail = AutomatedJudge.evaluate_case(case_pass, ans_wrong_refusal, agent_version=1)
    assert result_fail.passed is False
    assert result_fail.failure_category == "wrong_refusal"
