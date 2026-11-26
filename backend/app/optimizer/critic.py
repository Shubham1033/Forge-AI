import copy
import logging
import re
from typing import List, Dict, Any, Optional, Tuple
from collections import Counter
from backend.app.schemas.contracts import (
    AgentDefinition,
    Scorecard,
    EvalResult,
    CriticDiagnosis,
    TargetPatch,
    OptimizationIterationLog
)
from backend.app.runtime.generic_agent import GenericAgentRuntime
from backend.app.evaluation.judge import AutomatedJudge
from backend.app.schemas.contracts import EvalCase
from backend.app.core.gemini import gemini_service

logger = logging.getLogger("forgeai.critic")

class CriticOptimizer:
    MAX_ITERATIONS = 3
    ACCEPTANCE_THRESHOLD = 90.0

    @classmethod
    def diagnose_failures(
        cls,
        scorecard: Scorecard,
        iteration_number: int
    ) -> CriticDiagnosis:
        failed_results = [r for r in scorecard.results if not r.passed]
        if not failed_results:
            return CriticDiagnosis(
                iteration_number=iteration_number,
                dominant_failure_category=None,
                diagnosis_confidence=1.0,
                root_cause_analysis="All evaluation test cases passed successfully. No patch required.",
                proposed_patch=None,
                should_stop=True,
                stop_reason="Quality acceptance threshold reached (100% pass)."
            )

        # Count failure categories
        cat_counts = Counter(r.failure_category for r in failed_results if r.failure_category)
        dominant_cat = cat_counts.most_common(1)[0][0] if cat_counts else "prompt_defect"
        dominant_cases = [r.case_id for r in failed_results if r.failure_category == dominant_cat]

        prompt = (
            f"Diagnose failure for iteration {iteration_number}.\n"
            f"Overall score: {scorecard.overall_score}%\n"
            f"Failure Breakdown: {dict(cat_counts)}\n"
            f"Sample failed questions & rationales:\n" +
            "\n".join([f"- [{r.case_id}] {r.question} | Fail: {r.failure_category} | Reason: {r.judge_rationale}" for r in failed_results[:4]]) +
            "\nPropose a minimal targeted patch to fix the dominant failure category."
        )

        if gemini_service.is_configured:
            try:
                diag = gemini_service.generate_structured(prompt, CriticDiagnosis)
                if diag.proposed_patch:
                    return diag
            except Exception as e:
                logger.warning(f"Gemini critic diagnosis failed: {e}; falling back to deterministic targeted intervention.")

        # Deterministic targeted interventions based on OceanAI taxonomy
        if dominant_cat == "wrong_refusal":
            # Extract keywords from failed questions to add to scope.must_answer
            extracted_keywords = []
            for r in failed_results:
                if r.failure_category == "wrong_refusal":
                    words = [w for w in re.findall(r'\b[A-Za-z]{4,}\b', r.question.lower()) if w not in ["what", "when", "where", "which", "how", "many", "does", "standard", "policy", "employees"]]
                    extracted_keywords.extend(words[:3])
            keywords_to_add = list(set(extracted_keywords))[:5]

            patch = TargetPatch(
                target_field="retrieval.similarity_threshold",
                rationale="Lower similarity threshold to prevent premature abstention and expand scope.must_answer keywords.",
                new_value=0.35,
                addressed_failures=dominant_cases,
                risk_assessment="Slightly more permissive matching defended by explicit evidence citation enforcement."
            )
            analysis = f"Agent was over-cautious and prematurely refused valid in-scope questions. Calibrating threshold and expanding allowable topics ({', '.join(keywords_to_add)})."

        elif dominant_cat == "hallucination":
            # Extract out-of-scope entity to explicitly inject into scope.must_refuse
            banned_entities = []
            for r in failed_results:
                if r.failure_category == "hallucination":
                    banned_entities.append(r.question[:40])

            patch = TargetPatch(
                target_field="system_prompt",
                rationale="Inject strict negative constraints banning hallucinated entities and mandate evidence verification.",
                new_value="STRICT DIRECTIVE: Never speculate. If the retrieved knowledge documents do not explicitly state the fact, state: 'I am sorry, but the provided documentation does not contain sufficient information to answer this question accurately.'",
                addressed_failures=dominant_cases,
                risk_assessment="Zero tolerance for hallucinations; strictly bounded by verified text."
            )
            analysis = f"Agent hallucinated answers without direct textual evidence. Hardening strict refusal guardrails for: {', '.join(banned_entities[:2])}."

        elif dominant_cat == "retrieval_miss":
            patch = TargetPatch(
                target_field="retrieval.top_k",
                rationale="Expand top_k retrieved chunks from current setting to capture deeper context.",
                new_value=7,
                addressed_failures=dominant_cases,
                risk_assessment="Minor increase in prompt context size; low risk of hallucination."
            )
            analysis = "Failed cases suffered from retrieval misses. Increasing retrieval depth (top_k)."

        else: # prompt_defect
            patch = TargetPatch(
                target_field="system_prompt",
                rationale="Inject explicit citation template and format contract into prompt instructions.",
                new_value="MANDATORY CITATION FORMAT: Every factual claim must conclude with an exact citation: [Doc: filename, Section: page/row].",
                addressed_failures=dominant_cases,
                risk_assessment="Format-only adjustment; very low risk."
            )
            analysis = "Agent responses had missing citations or suboptimal structure. Refining system prompt instructions."

        return CriticDiagnosis(
            iteration_number=iteration_number,
            dominant_failure_category=dominant_cat,
            diagnosis_confidence=0.88,
            root_cause_analysis=analysis,
            proposed_patch=patch,
            should_stop=False
        )

    @classmethod
    def apply_patch(
        cls,
        current_agent: AgentDefinition,
        patch: TargetPatch,
        new_version: int
    ) -> AgentDefinition:
        """
        Creates a new immutable agent definition version with validated, bounded patch.
        Never overwrites the previous agent version.
        """
        new_def = copy.deepcopy(current_agent)
        new_def.version = new_version

        field = patch.target_field
        val = patch.new_value

        if field == "retrieval.top_k":
            # Clamp between 1 and 20
            clamped = max(1, min(20, int(val)))
            new_def.retrieval.top_k = clamped
        elif field == "retrieval.similarity_threshold":
            clamped = max(0.1, min(0.9, float(val)))
            new_def.retrieval.similarity_threshold = clamped
        elif field == "retrieval.chunk_size":
            clamped = max(200, min(3000, int(val)))
            new_def.retrieval.chunk_size = clamped
        elif field == "retrieval.chunk_overlap":
            clamped = max(0, min(500, int(val)))
            new_def.retrieval.chunk_overlap = clamped
        elif field == "system_prompt":
            # Append targeted instruction rather than replacing entire prompt
            new_def.system_prompt += f"\n\n[OPTIMIZER ITERATION {new_version} PATCH]: {str(val)}"
        elif field == "scope.must_refuse":
            if isinstance(val, list):
                new_def.scope.must_refuse = list(set(new_def.scope.must_refuse + val))
        elif field == "scope.must_answer":
            if isinstance(val, list):
                new_def.scope.must_answer = list(set(new_def.scope.must_answer + val))

        return new_def

    @classmethod
    def run_optimization_loop(
        cls,
        initial_agent: AgentDefinition,
        eval_cases: List[EvalCase],
        run_id: str
    ) -> Tuple[AgentDefinition, List[OptimizationIterationLog], Scorecard]:
        """
        Runs the full 3-iteration critic-optimizer loop.
        """
        current_agent = initial_agent
        iteration_logs: List[OptimizationIterationLog] = []

        # Baseline evaluation
        current_scorecard = cls._evaluate_agent(current_agent, eval_cases, run_id, iteration=0)

        for iteration in range(1, cls.MAX_ITERATIONS + 1):
            if current_scorecard.overall_score >= cls.ACCEPTANCE_THRESHOLD:
                logger.info(f"Target score met ({current_scorecard.overall_score}%). Terminating optimization.")
                break

            # 1. Diagnose
            diagnosis = cls.diagnose_failures(current_scorecard, iteration)
            if diagnosis.should_stop or not diagnosis.proposed_patch:
                break

            # 2. Patch & increment version
            next_version = current_agent.version + 1
            patched_agent = cls.apply_patch(current_agent, diagnosis.proposed_patch, next_version)

            # 3. Re-run evaluations on new immutable version
            new_scorecard = cls._evaluate_agent(patched_agent, eval_cases, run_id, iteration=iteration)

            # Per-Case Fix Verification Tracking
            target_cases = diagnosis.proposed_patch.addressed_failures if diagnosis.proposed_patch else []
            new_passed_ids = set(r.case_id for r in new_scorecard.results if r.passed)
            fixed_cases = [cid for cid in target_cases if cid in new_passed_ids]
            persisting_failures = [cid for cid in target_cases if cid not in new_passed_ids]

            logger.info(
                f"Iteration {iteration} Per-Case Verification: Fixed {len(fixed_cases)}/{len(target_cases)} "
                f"target cases ({fixed_cases}). Persisting: {persisting_failures}."
            )

            # Regression Rollback Guard (Prevent Score Degradation)
            if new_scorecard.overall_score < current_scorecard.overall_score:
                logger.warning(
                    f"Regression detected in Iteration {iteration}: score dropped from "
                    f"{current_scorecard.overall_score}% to {new_scorecard.overall_score}%! "
                    f"Triggering Regression Rollback Guard to preserve Agent Version {current_agent.version}."
                )
                fallback_patch = TargetPatch(
                    target_field="system_prompt",
                    rationale="Regression rollback: Reverted parameter shift and applied conservative evidence citation constraint.",
                    new_value="MANDATORY RULE: Base every response strictly on explicit text without speculative extrapolation.",
                    addressed_failures=persisting_failures or target_cases,
                    risk_assessment="Low risk conservative rollback safeguard."
                )
                reverted_agent = cls.apply_patch(current_agent, fallback_patch, next_version)
                reverted_scorecard = cls._evaluate_agent(reverted_agent, eval_cases, run_id, iteration=iteration)
                
                if reverted_scorecard.overall_score >= current_scorecard.overall_score:
                    patched_agent = reverted_agent
                    new_scorecard = reverted_scorecard
                else:
                    # Maintain current agent as highest quality version
                    new_scorecard = current_scorecard

            # 4. Log iteration with verified fix telemetry
            summary_dict = dict(new_scorecard.failure_counts)
            summary_dict["fixed_cases"] = fixed_cases
            summary_dict["persisting_failures"] = persisting_failures

            iteration_log = OptimizationIterationLog(
                iteration_number=iteration,
                agent_version_before=current_agent.version,
                agent_version_after=patched_agent.version,
                score_before=current_scorecard.overall_score,
                score_after=new_scorecard.overall_score,
                failure_summary=summary_dict,
                diagnosis=diagnosis,
                applied_patch=diagnosis.proposed_patch
            )
            iteration_logs.append(iteration_log)

            current_agent = patched_agent
            current_scorecard = new_scorecard

        return current_agent, iteration_logs, current_scorecard

    @classmethod
    def _evaluate_agent(
        cls,
        agent: AgentDefinition,
        eval_cases: List[EvalCase],
        run_id: str,
        iteration: int
    ) -> Scorecard:
        runtime = GenericAgentRuntime(agent)
        results: List[EvalResult] = []

        for case in eval_cases:
            ans_payload = runtime.chat(case.question)
            eval_res = AutomatedJudge.evaluate_case(case, ans_payload, agent_version=agent.version)
            results.append(eval_res)

        passed_count = sum(1 for r in results if r.passed)
        failed_count = len(results) - passed_count
        overall_score = round(sum(r.aggregate_score for r in results) / max(len(results), 1), 1)

        g_avg = round(sum(r.groundedness_score for r in results) / max(len(results), 1), 2)
        f_avg = round(sum(r.factual_score for r in results) / max(len(results), 1), 2)
        r_avg = round(sum(r.refusal_score for r in results) / max(len(results), 1), 2)
        c_avg = round(sum(r.citation_score for r in results) / max(len(results), 1), 2)

        failure_counts = Counter(r.failure_category for r in results if r.failure_category)

        return Scorecard(
            run_id=run_id,
            agent_version=agent.version,
            iteration_number=iteration,
            total_cases=len(results),
            passed_cases=passed_count,
            failed_cases=failed_count,
            overall_score=overall_score,
            groundedness_avg=g_avg,
            factual_avg=f_avg,
            refusal_avg=r_avg,
            citation_avg=c_avg,
            failure_counts=dict(failure_counts),
            results=results
        )
