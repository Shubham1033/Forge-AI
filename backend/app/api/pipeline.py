import os
import json
import asyncio
import logging
from typing import Dict, Any, List
from datetime import datetime

from backend.app.schemas.contracts import (
    RequirementsDocument,
    GroundabilityReport,
    AgentDefinition,
    Scorecard,
    FinalReport,
    ClarificationQuestion,
    ClarificationAnswer
)
from backend.app.documents.parser import DocumentParser
from backend.app.documents.chunker import DocumentChunker
from backend.app.documents.vector_store import vector_store
from backend.app.intake.interviewer import IntakeInterviewer
from backend.app.groundability.guard import GroundabilityGuard
from backend.app.generator.agent_factory import AgentFactory
from backend.app.evaluation.generator import EvaluationGenerator
from backend.app.optimizer.critic import CriticOptimizer
from backend.app.reporting.report_builder import ReportBuilder
from backend.app.api.event_manager import event_manager
from backend.app.db.repository import db_repo

logger = logging.getLogger("forgeai.pipeline")

# In-memory store for active runs and agents (synchronized with models)
RUNS_STORE: Dict[str, Dict[str, Any]] = {}
AGENTS_STORE: Dict[str, AgentDefinition] = {}
ARTIFACTS_STORE: Dict[str, Dict[str, Any]] = {}

def get_run_data(run_id: str) -> Dict[str, Any]:
    return RUNS_STORE.get(run_id, {})

async def execute_factory_run(run_id: str):
    run = RUNS_STORE.get(run_id)
    if not run:
        return

    try:
        run["status"] = "running"
        event_manager.publish(run_id, "initialization", "stage.started", "Factory pipeline started.")

        # ----------------------------------------------------
        # STAGE 1: DOCUMENT INGESTION & CHUNKING
        # ----------------------------------------------------
        run["current_stage"] = "ingestion"
        event_manager.publish(run_id, "ingestion", "stage.started", "Ingesting and chunking uploaded documents.")
        
        vector_store.clear_run(run_id)
        files = run.get("files", [])
        total_chunks = 0

        for file_info in files:
            filepath = file_info["filepath"]
            filename = file_info["filename"]
            parsed = DocumentParser.parse_file(filepath, filename)
            file_info["parse_status"] = parsed["status"]

            if parsed["status"] == "parsed":
                for sec in parsed["sections"]:
                    chunks = DocumentChunker.chunk_text(
                        sec["text"],
                        chunk_size=700,
                        chunk_overlap=100,
                        metadata={"filename": filename, "page_or_row": sec["page_or_row"]}
                    )
                    for c_idx, ch in enumerate(chunks):
                        cid = f"chunk_{len(vector_store.chunks) + 1}"
                        vector_store.add_chunk(
                            chunk_id=cid,
                            file_id=file_info["file_id"],
                            run_id=run_id,
                            text=ch["text"],
                            metadata=ch["metadata"]
                        )
                        db_repo.save_document_chunk(
                            chunk_id=cid,
                            file_id=file_info["file_id"],
                            run_id=run_id,
                            chunk_index=c_idx,
                            page_or_row=str(ch["metadata"].get("page_or_row", "")),
                            text=ch["text"],
                            metadata=ch["metadata"]
                        )
                        total_chunks += 1
            else:
                event_manager.publish(run_id, "ingestion", "stage.updated", f"Failed to parse {filename}: {parsed['error']}", level="warning")

        event_manager.publish(
            run_id, "ingestion", "stage.completed",
            f"Successfully parsed {len(files)} files into {total_chunks} indexed vector chunks.",
            payload={"total_chunks": total_chunks}
        )

        # ----------------------------------------------------
        # STAGE 2: GROUNDABILITY GUARD
        # ----------------------------------------------------
        run["current_stage"] = "groundability"
        event_manager.publish(run_id, "groundability", "stage.started", "Running Groundability Guard across knowledge chunks.")
        
        reqs: RequirementsDocument = run["requirements"]
        groundability: GroundabilityReport = GroundabilityGuard.evaluate_groundability(reqs, run_id, vector_store)
        run["groundability"] = groundability

        event_manager.publish(
            run_id, "groundability", "stage.completed",
            f"Groundability coverage analysis complete. Score: {groundability.coverage_score}%. Unsupported topics flagged: {len(groundability.unsupported_topics)}.",
            payload={
                "coverage_score": groundability.coverage_score,
                "unsupported_topics": groundability.unsupported_topics,
                "overall_status": groundability.overall_status
            }
        )

        # ----------------------------------------------------
        # STAGE 3: AGENT GENERATION
        # ----------------------------------------------------
        run["current_stage"] = "agent_generation"
        event_manager.publish(run_id, "agent_generation", "stage.started", "Generating declarative AgentDefinition with tool selection.")

        agent_v1 = AgentFactory.generate_agent_definition(reqs, groundability, run_id, version=1)
        run["agent_definitions"] = [agent_v1]
        AGENTS_STORE[agent_v1.agent_id] = agent_v1
        run["agent_id"] = agent_v1.agent_id
        db_repo.save_agent_definition(agent_v1.agent_id, run_id, 1, agent_v1.model_dump())

        event_manager.publish(
            run_id, "agent_generation", "stage.completed",
            f"Generated agent '{agent_v1.name}'. Tools attached: {agent_v1.tools or ['None']}.",
            payload={"agent_id": agent_v1.agent_id, "tools": agent_v1.tools}
        )

        # ----------------------------------------------------
        # STAGE 4: EVALUATION GENERATION (20+ Cases)
        # ----------------------------------------------------
        run["current_stage"] = "eval_generation"
        event_manager.publish(run_id, "eval_generation", "stage.started", "Synthesizing 20+ automated evaluation cases.")

        eval_cases = EvaluationGenerator.generate_evaluation_set(reqs, run_id, vector_store, target_count=20)
        run["eval_cases"] = eval_cases
        db_repo.save_eval_cases(run_id, [c.model_dump() for c in eval_cases])

        event_manager.publish(
            run_id, "eval_generation", "stage.completed",
            f"Generated {len(eval_cases)} test cases: 10 answerable, 5 refusal, 5 edge cases.",
            payload={"total_cases": len(eval_cases)}
        )

        # ----------------------------------------------------
        # STAGE 5: CRITIC–OPTIMIZER LOOP (Max 3 iterations)
        # ----------------------------------------------------
        run["current_stage"] = "optimization"
        event_manager.publish(run_id, "optimization", "stage.started", "Executing evaluation runner and critic-optimizer loop.")

        # Baseline evaluation
        baseline_scorecard = CriticOptimizer._evaluate_agent(agent_v1, eval_cases, run_id, iteration=0)
        run["baseline_scorecard"] = baseline_scorecard
        event_manager.publish(
            run_id, "optimization", "stage.updated",
            f"Baseline evaluation completed. Initial Score: {baseline_scorecard.overall_score}%. Passed: {baseline_scorecard.passed_cases}/{baseline_scorecard.total_cases}.",
            payload={"iteration": 0, "score": baseline_scorecard.overall_score}
        )

        final_agent, logs, final_scorecard = CriticOptimizer.run_optimization_loop(agent_v1, eval_cases, run_id)
        run["final_agent"] = final_agent
        AGENTS_STORE[final_agent.agent_id] = final_agent
        run["iteration_logs"] = logs
        run["final_scorecard"] = final_scorecard
        db_repo.save_agent_definition(final_agent.agent_id, run_id, final_agent.version, final_agent.model_dump())
        db_repo.save_eval_results(run_id, [r.model_dump() for r in final_scorecard.results], final_agent.version)

        for log in logs:
            db_repo.save_optimization_iteration(
                run_id=run_id,
                iteration_number=log.iteration_number,
                diagnosis_dict=log.diagnosis.model_dump() if log.diagnosis else {},
                patch_dict=log.applied_patch.model_dump() if log.applied_patch else {},
                score_before=log.score_before,
                score_after=log.score_after
            )
            event_manager.publish(
                run_id, "optimization", "iteration.completed",
                f"Optimization Iteration {log.iteration_number}: Patched {log.applied_patch.target_field if log.applied_patch else 'None'}. Score: {log.score_before}% -> {log.score_after}%.",
                payload={"iteration": log.iteration_number, "score_after": log.score_after}
            )

        # ----------------------------------------------------
        # STAGE 6: REPORTING & ARTIFACT PERSISTENCE
        # ----------------------------------------------------
        run["current_stage"] = "reporting"
        event_manager.publish(run_id, "reporting", "stage.started", "Compiling honest quality report and exporting artifacts.")

        report = ReportBuilder.build_final_report(
            run_id=run_id,
            initial_scorecard=baseline_scorecard,
            final_scorecard=final_scorecard,
            final_agent=final_agent,
            iteration_history=logs,
            requirements=reqs,
            groundability=groundability
        )
        run["final_report"] = report

        # Persist artifacts bundle
        ARTIFACTS_STORE[run_id] = {
            "requirements": reqs.model_dump(),
            "groundability": groundability.model_dump(),
            "agent_definition": final_agent.model_dump(),
            "eval_cases": [c.model_dump() for c in eval_cases],
            "baseline_scorecard": baseline_scorecard.model_dump(),
            "final_scorecard": final_scorecard.model_dump(),
            "final_report": report.model_dump()
        }

        run["status"] = "completed"
        run["completed_at"] = datetime.utcnow().isoformat()
        db_repo.update_run_status(run_id, "completed", "reporting")
        event_manager.publish(
            run_id, "completed", "run.completed",
            f"Factory run completed successfully. Final Agent: '{final_agent.name}' (v{final_agent.version}), Score: {final_scorecard.overall_score}%.",
            payload={"final_score": final_scorecard.overall_score, "agent_id": final_agent.agent_id}
        )

    except Exception as e:
        logger.exception(f"Factory pipeline execution failed: {e}")
        run["status"] = "failed"
        run["error_summary"] = str(e)
        event_manager.publish(run_id, "error", "run.failed", f"Factory execution failed: {str(e)}", level="error")
