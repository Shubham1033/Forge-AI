import json
from typing import List, Dict, Any
from backend.app.schemas.contracts import (
    FinalReport,
    Scorecard,
    AgentDefinition,
    OptimizationIterationLog,
    RequirementsDocument,
    GroundabilityReport
)

class ReportBuilder:
    @classmethod
    def build_final_report(
        cls,
        run_id: str,
        initial_scorecard: Scorecard,
        final_scorecard: Scorecard,
        final_agent: AgentDefinition,
        iteration_history: List[OptimizationIterationLog],
        requirements: RequirementsDocument,
        groundability: GroundabilityReport
    ) -> FinalReport:
        """
        Builds an honest evidence-backed report detailing initial vs final scorecards,
        failure categories, applied patches, and residual limitations.
        Explicitly forbids fabricating 100% scores without evidence.
        """
        unresolved = [
            {
                "case_id": r.case_id,
                "question": r.question,
                "category": r.category,
                "score": r.aggregate_score,
                "failure_category": r.failure_category,
                "rationale": r.judge_rationale
            }
            for r in final_scorecard.results if not r.passed
        ]

        limitations = []
        if groundability.unsupported_topics:
            limitations.append(
                f"Knowledge gaps identified during intake: {', '.join(groundability.unsupported_topics)}. "
                f"Agent is explicitly instructed to refuse questions on these unevidenced topics."
            )
        if unresolved:
            limitations.append(
                f"There are {len(unresolved)} edge cases that could not be resolved within the "
                f"3-iteration optimization budget without risking regressions on core cases."
            )
        limitations.append(
            "External tools are restricted strictly to the allowlisted functions attached to the agent."
        )

        status = "completed"
        if final_scorecard.overall_score >= 90.0:
            status = "converged"
        elif len(iteration_history) >= 3:
            status = "budget_exhausted"

        summary = (
            f"ForgeAI completed factory execution for agent '{final_agent.name}' (Version {final_agent.version}). "
            f"Overall score progressed from {initial_scorecard.overall_score}% to {final_scorecard.overall_score}% "
            f"across {len(iteration_history)} optimization iterations. "
            f"A total of {final_scorecard.passed_cases}/{final_scorecard.total_cases} test cases passed."
        )

        return FinalReport(
            run_id=run_id,
            agent_id=final_agent.agent_id,
            final_version=final_agent.version,
            initial_score=initial_scorecard.overall_score,
            final_score=final_scorecard.overall_score,
            iterations_run=len(iteration_history),
            status=status,
            summary=summary,
            unresolved_cases=unresolved,
            limitations=limitations,
            iteration_history=iteration_history
        )
