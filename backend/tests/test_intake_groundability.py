import pytest
from backend.app.intake.interviewer import IntakeInterviewer
from backend.app.groundability.guard import GroundabilityGuard
from backend.app.schemas.contracts import RequirementsDocument, ClarificationAnswer
from backend.app.documents.vector_store import VectorStore

def test_intake_interviewer_hard_limit():
    brief = "I need an assistant for shore staff HR policy."
    docs = [{"filename": "leave.pdf", "sections": [{"text": "Annual leave details"}]}]
    
    questions = IntakeInterviewer.generate_clarification_questions(brief, docs)
    assert len(questions) <= 5
    assert all(hasattr(q, "question") and hasattr(q, "category") for q in questions)

def test_groundability_guard_flags_unsupported():
    store = VectorStore()
    run_id = "test_groundability_run"
    # Populate store only with annual leave
    store.add_chunk("chunk_leave", "file_1", run_id, "Annual leave is 25 days with full pay.", {"doc": "hr.pdf"})

    reqs = RequirementsDocument(
        title="HR Assistant",
        scope="HR questions",
        audience="Staff",
        tone="Professional",
        must_answer_topics=["Annual Leave", "Crypto Investment Advice"],
        must_refuse_topics=["Legal claims"],
        document_inventory=["hr.pdf"]
    )

    report = GroundabilityGuard.evaluate_groundability(reqs, run_id, store)
    assert report.coverage_score < 100.0
    assert "Crypto Investment Advice" in report.unsupported_topics
    
    # Check that crypto is marked unsupported and recommended for refusal
    crypto_check = next(c for c in report.topic_checks if c.topic == "Crypto Investment Advice")
    assert crypto_check.status == "unsupported"
    assert crypto_check.recommended_action == "configure_refusal"
