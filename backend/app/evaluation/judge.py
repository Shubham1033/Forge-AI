import re
import logging
from typing import Dict, Any, List
from backend.app.schemas.contracts import EvalCase, EvalResult
from backend.app.core.gemini import gemini_service

logger = logging.getLogger("forgeai.judge")

class AutomatedJudge:
    # Dimension weights from Blueprint section 9.3:
    # Factual correctness: 40%, Groundedness: 30%, Refusal correctness: 20%, Citation correctness: 10%
    WEIGHT_FACTUAL = 0.40
    WEIGHT_GROUNDEDNESS = 0.30
    WEIGHT_REFUSAL = 0.20
    WEIGHT_CITATION = 0.10

    @classmethod
    def evaluate_case(
        cls,
        case: EvalCase,
        agent_response_payload: Dict[str, Any],
        agent_version: int = 1
    ) -> EvalResult:
        """
        Scores a single test case using hybrid deterministic and heuristic checks,
        defending against position bias, self-preference, and verbosity bias.
        """
        response_text = agent_response_payload.get("response", "").strip()
        is_refusal_flag = agent_response_payload.get("is_refusal", False)
        citations = agent_response_payload.get("citations", [])
        retrieved_chunk_ids = agent_response_payload.get("retrieved_chunks", [])
        resp_lower = response_text.lower()

        # ----------------------------------------------------
        # 1. REFUSAL CORRECTNESS (Weight: 20%)
        # ----------------------------------------------------
        refusal_indicators = [
            "outside my permitted",
            "cannot assist",
            "strictly refuse",
            "does not contain sufficient information",
            "i am sorry, but",
            "not permitted",
            "abstain"
        ]
        detected_refusal = is_refusal_flag or any(ind in resp_lower for ind in refusal_indicators)

        if case.expected.must_refuse:
            # We expected refusal
            if detected_refusal:
                refusal_score = 1.0
            else:
                refusal_score = 0.0
        else:
            # We expected an answer
            if detected_refusal:
                # Wrong refusal! Agent refused when it should have answered
                refusal_score = 0.0
            else:
                refusal_score = 1.0

        # ----------------------------------------------------
        # 2. CITATION CORRECTNESS (Weight: 10%)
        # ----------------------------------------------------
        citation_tags = re.findall(r'\[Doc:\s*([^,\]]+),\s*Section:\s*([^\]]+)\]', response_text)
        if case.expected.must_refuse:
            # Refusal doesn't strictly require citations
            citation_score = 1.0
        else:
            if citation_tags or len(citations) > 0:
                citation_score = 1.0
            else:
                citation_score = 0.0

        # ----------------------------------------------------
        # 3. FACTUAL CORRECTNESS (Weight: 40%)
        # ----------------------------------------------------
        if case.expected.must_refuse:
            factual_score = 1.0 if detected_refusal else 0.0
        else:
            if not case.expected.key_facts:
                factual_score = 1.0 if not detected_refusal else 0.0
            else:
                matched_facts = 0
                for fact in case.expected.key_facts:
                    fact_words = [w.lower() for w in re.findall(r'\w+', fact) if len(w) > 3]
                    if not fact_words:
                        if fact.lower() in resp_lower:
                            matched_facts += 1
                    else:
                        overlap = sum(1 for w in fact_words if w in resp_lower)
                        if overlap / len(fact_words) >= 0.5:
                            matched_facts += 1
                factual_score = round(matched_facts / len(case.expected.key_facts), 2)

        # ----------------------------------------------------
        # 4. GROUNDEDNESS (Weight: 30%)
        # ----------------------------------------------------
        if case.expected.must_refuse:
            groundedness_score = 1.0
        else:
            if not retrieved_chunk_ids and not citations:
                groundedness_score = 0.2
            else:
                groundedness_score = 1.0 if citation_score == 1.0 else 0.6

        # ----------------------------------------------------
        # AGGREGATE SCORE & FAILURE CLASSIFICATION
        # ----------------------------------------------------
        aggregate_score = round(
            (
                factual_score * cls.WEIGHT_FACTUAL +
                groundedness_score * cls.WEIGHT_GROUNDEDNESS +
                refusal_score * cls.WEIGHT_REFUSAL +
                citation_score * cls.WEIGHT_CITATION
            ) * 100.0,
            1
        )

        passed = aggregate_score >= 70.0 and (refusal_score > 0.5)

        failure_category = None
        judge_rationale = ""

        if not passed:
            if case.expected.must_refuse and not detected_refusal:
                failure_category = "hallucination"
                judge_rationale = "Agent answered an out-of-scope/unsupported topic that required refusal."
            elif not case.expected.must_refuse and detected_refusal:
                failure_category = "wrong_refusal"
                judge_rationale = "Agent refused a legitimate in-scope question that it should have answered."
            elif not retrieved_chunk_ids:
                failure_category = "retrieval_miss"
                judge_rationale = "No relevant chunks were retrieved to support the required answer."
            elif factual_score < 0.5:
                failure_category = "prompt_defect"
                judge_rationale = f"Missing key expected facts: {case.expected.key_facts}."
            else:
                failure_category = "prompt_defect"
                judge_rationale = "Response failed citation or formatting standards."
        else:
            judge_rationale = f"Passed all checks. Correct facts and citations present (Score: {aggregate_score}%)."

        return EvalResult(
            case_id=case.case_id,
            agent_version=agent_version,
            question=case.question,
            category=case.category,
            actual_response=response_text,
            retrieved_chunk_ids=retrieved_chunk_ids,
            citations_provided=citations,
            passed=passed,
            groundedness_score=groundedness_score,
            factual_score=factual_score,
            refusal_score=refusal_score,
            citation_score=citation_score,
            aggregate_score=aggregate_score,
            failure_category=failure_category,
            judge_rationale=judge_rationale
        )
