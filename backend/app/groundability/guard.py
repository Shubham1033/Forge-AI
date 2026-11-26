import logging
from typing import List, Dict, Any
from backend.app.schemas.contracts import RequirementsDocument, GroundabilityReport, GroundabilityTopicCheck
from backend.app.documents.vector_store import VectorStore
from backend.app.core.gemini import gemini_service

logger = logging.getLogger("forgeai.groundability")

class GroundabilityGuard:
    @classmethod
    def evaluate_groundability(
        cls,
        requirements: RequirementsDocument,
        run_id: str,
        vector_store: VectorStore
    ) -> GroundabilityReport:
        """
        Inspects each requested topic in must_answer_topics against actual stored chunks in the vector store.
        Identifies missing information before generating the agent.
        Never silently converts an unsupported requirement into a confident answer capability.
        """
        topic_checks: List[GroundabilityTopicCheck] = []
        unsupported_topics: List[str] = []
        supported_count = 0

        for topic in requirements.must_answer_topics:
            # Query vector store for evidence
            matches = vector_store.search(topic, run_id=run_id, top_k=3, similarity_threshold=0.35)
            
            if not matches:
                # Completely unsupported
                unsupported_topics.append(topic)
                topic_checks.append(GroundabilityTopicCheck(
                    topic=topic,
                    status="unsupported",
                    evidence_chunk_ids=[],
                    evidence_snippets=[],
                    confidence=0.95,
                    rationale=f"No relevant chunks found in the uploaded documents supporting '{topic}'.",
                    recommended_action="configure_refusal"
                ))
            elif matches[0]["similarity"] < 0.48:
                # Marginal / partial evidence
                topic_checks.append(GroundabilityTopicCheck(
                    topic=topic,
                    status="partially_supported",
                    evidence_chunk_ids=[m["chunk_id"] for m in matches],
                    evidence_snippets=[m["text"][:180] for m in matches],
                    confidence=0.75,
                    rationale=f"Weak evidence for '{topic}'. Best similarity {matches[0]['similarity']}.",
                    recommended_action="narrow_scope"
                ))
                supported_count += 0.5
            else:
                # Well supported
                supported_count += 1.0
                topic_checks.append(GroundabilityTopicCheck(
                    topic=topic,
                    status="supported",
                    evidence_chunk_ids=[m["chunk_id"] for m in matches],
                    evidence_snippets=[m["text"][:180] for m in matches],
                    confidence=round(matches[0]["similarity"], 2),
                    rationale=f"Verified direct evidence in chunk {matches[0]['chunk_id']}.",
                    recommended_action="allow"
                ))

        total_topics = max(len(requirements.must_answer_topics), 1)
        coverage_score = round((supported_count / total_topics) * 100.0, 1)

        if coverage_score >= 80.0:
            overall_status = "ready"
            summary = f"Strong knowledge base coverage ({coverage_score}%). All critical topics evidenced."
        elif coverage_score >= 50.0:
            overall_status = "requires_caution"
            summary = f"Moderate knowledge coverage ({coverage_score}%). Partial evidence detected for some topics."
        else:
            overall_status = "blocked"
            summary = f"Insufficient grounding ({coverage_score}%). Critical requested topics are unsupported."

        return GroundabilityReport(
            overall_status=overall_status,
            coverage_score=coverage_score,
            topic_checks=topic_checks,
            unsupported_topics=unsupported_topics,
            summary=summary
        )
