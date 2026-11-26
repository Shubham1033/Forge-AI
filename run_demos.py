import os
import sys
import json
import asyncio
from datetime import datetime
from typing import Dict, Any, List

sys.path.insert(0, os.path.abspath("."))

from backend.app.schemas.contracts import (
    ClarificationAnswer,
    RequirementsDocument,
    GroundabilityReport,
    AgentDefinition,
    Scorecard,
    FinalReport
)
from backend.app.intake.interviewer import IntakeInterviewer
from backend.app.groundability.guard import GroundabilityGuard
from backend.app.generator.agent_factory import AgentFactory
from backend.app.evaluation.generator import EvaluationGenerator
from backend.app.evaluation.judge import AutomatedJudge
from backend.app.optimizer.critic import CriticOptimizer
from backend.app.reporting.report_builder import ReportBuilder
from backend.app.documents.parser import DocumentParser
from backend.app.documents.chunker import DocumentChunker
from backend.app.documents.vector_store import vector_store
from backend.app.runtime.generic_agent import GenericAgentRuntime
import backend.app.tools.implementations  # register tools

def run_factory_demo(
    demo_name: str,
    brief: str,
    doc_paths: List[str],
    artifact_dir: str
) -> Dict[str, Any]:
    print(f"\n{'='*70}\n[DEMO START] Running Factory for: {demo_name}\n{'='*70}")
    os.makedirs(artifact_dir, exist_ok=True)
    run_id = f"demo_{demo_name.lower().replace(' ', '_')}"

    # 1. Parse & Ingest Documents
    print(f"[*] Step 1: Ingesting & Chunking {len(doc_paths)} documents...")
    vector_store.clear_run(run_id)
    doc_inventory = []
    total_chunks = 0

    for path in doc_paths:
        fname = os.path.basename(path)
        parsed = DocumentParser.parse_file(path, fname)
        doc_inventory.append(parsed)
        for sec in parsed["sections"]:
            chunks = DocumentChunker.chunk_text(
                sec["text"],
                chunk_size=700,
                chunk_overlap=100,
                metadata={"filename": fname, "page_or_row": sec["page_or_row"]}
            )
            for ch in chunks:
                total_chunks += 1
                vector_store.add_chunk(
                    chunk_id=f"c_{total_chunks}",
                    file_id=f"f_{fname}",
                    run_id=run_id,
                    text=ch["text"],
                    metadata=ch["metadata"]
                )

    print(f"    Indexed {total_chunks} chunks into vector store.")

    # 2. Intake Clarification Interview (Hard limit ≤ 5 questions)
    print(f"[*] Step 2: Intake Interviewer generating clarifying questions (≤ 5)...")
    questions = IntakeInterviewer.generate_clarification_questions(brief, doc_inventory)
    print(f"    Generated {len(questions)} clarifying questions.")
    assert len(questions) <= 5, "Violation: Interviewer generated > 5 questions!"

    clarification_answers = [
        ClarificationAnswer(question_id=q.id, answer="Standard corporate operational guidelines apply.")
        for q in questions
    ]

    # Synthesize Requirements
    requirements = IntakeInterviewer.generate_requirements(brief, clarification_answers, doc_inventory)
    print(f"    Synthesized Requirements: '{requirements.title}'")

    # 3. Groundability Guard
    print(f"[*] Step 3: Running Groundability Guard...")
    groundability = GroundabilityGuard.evaluate_groundability(requirements, run_id, vector_store)
    print(f"    Coverage Score: {groundability.coverage_score}%, Status: {groundability.overall_status}")
    if groundability.unsupported_topics:
        print(f"    Flagged Unsupported: {groundability.unsupported_topics}")

    # 4. Declarative Agent Generation & Tool Selection
    print(f"[*] Step 4: Generating declarative AgentDefinition...")
    agent_v1 = AgentFactory.generate_agent_definition(requirements, groundability, run_id, version=1)
    print(f"    Agent v1 Created: '{agent_v1.name}'. Tools: {agent_v1.tools}")

    # 5. Evaluation Generator (20+ Cases)
    print(f"[*] Step 5: Synthesizing 20+ automated evaluation test cases...")
    eval_cases = EvaluationGenerator.generate_evaluation_set(requirements, run_id, vector_store, target_count=20)
    print(f"    Synthesized {len(eval_cases)} evaluation cases.")
    assert len(eval_cases) >= 20, "Violation: Less than 20 eval cases generated!"

    # 6. Critic-Optimizer Loop (Max 3 iterations)
    print(f"[*] Step 6: Executing baseline eval & critic-optimizer loop...")
    baseline_scorecard = CriticOptimizer._evaluate_agent(agent_v1, eval_cases, run_id, iteration=0)
    print(f"    Baseline Score: {baseline_scorecard.overall_score}% (Passed {baseline_scorecard.passed_cases}/{baseline_scorecard.total_cases})")

    final_agent, iteration_logs, final_scorecard = CriticOptimizer.run_optimization_loop(agent_v1, eval_cases, run_id)
    print(f"    Final Scorecard: {final_scorecard.overall_score}% across {len(iteration_logs)} critic iterations.")

    # 7. Final Report Builder
    print(f"[*] Step 7: Building honest evidence-backed quality report...")
    report = ReportBuilder.build_final_report(
        run_id=run_id,
        initial_scorecard=baseline_scorecard,
        final_scorecard=final_scorecard,
        final_agent=final_agent,
        iteration_history=iteration_logs,
        requirements=requirements,
        groundability=groundability
    )

    # 8. Persist All Mandatory Committed Artifacts
    print(f"[*] Step 8: Persisting committed artifact bundle to: {artifact_dir}")

    # 8.1 Brief & Clarifications
    with open(os.path.join(artifact_dir, "original_brief_and_clarifications.json"), "w") as f:
        json.dump({
            "brief": brief,
            "clarification_questions": [q.model_dump() for q in questions],
            "clarification_answers": [a.model_dump() for a in clarification_answers]
        }, f, indent=2)

    # 8.2 Document Inventory Report
    with open(os.path.join(artifact_dir, "document_inventory_report.json"), "w") as f:
        json.dump([
            {
                "filename": d["filename"],
                "status": d["status"],
                "size_bytes": d["size_bytes"],
                "checksum": d["checksum"],
                "sections_count": len(d["sections"])
            }
            for d in doc_inventory
        ], f, indent=2)

    # 8.3 Structured Requirements
    with open(os.path.join(artifact_dir, "structured_requirements.json"), "w") as f:
        json.dump(requirements.model_dump(), f, indent=2)

    # 8.4 Groundability Report
    with open(os.path.join(artifact_dir, "groundability_report.json"), "w") as f:
        json.dump(groundability.model_dump(), f, indent=2)

    # 8.5 Agent Definitions (v1 and final)
    with open(os.path.join(artifact_dir, "agent_definition_v1.json"), "w") as f:
        json.dump(agent_v1.model_dump(), f, indent=2)

    with open(os.path.join(artifact_dir, "final_agent_definition.json"), "w") as f:
        json.dump(final_agent.model_dump(), f, indent=2)

    # 8.6 Eval Generation Prompt & Cases
    with open(os.path.join(artifact_dir, "evaluation_generation_prompt.txt"), "w") as f:
        with open("prompts/evaluation_generation/prompt_v1.txt", "r") as pf:
            f.write(pf.read())

    with open(os.path.join(artifact_dir, "generated_evaluation_set_20_cases.json"), "w") as f:
        json.dump([c.model_dump() for c in eval_cases], f, indent=2)

    # 8.7 Raw Responses & Judgments
    with open(os.path.join(artifact_dir, "raw_evaluation_responses_and_judgments.json"), "w") as f:
        json.dump([r.model_dump() for r in final_scorecard.results], f, indent=2)

    # 8.8 Critic Iteration Logs
    with open(os.path.join(artifact_dir, "critic_optimization_iteration_logs.json"), "w") as f:
        json.dump([l.model_dump() for l in iteration_logs], f, indent=2)

    # 8.9 Final Scorecard & Report
    with open(os.path.join(artifact_dir, "final_scorecard_and_honest_report.json"), "w") as f:
        json.dump(report.model_dump(), f, indent=2)

    # 8.10 Demo README
    with open(os.path.join(artifact_dir, "README.md"), "w") as f:
        f.write(f"# ForgeAI Demo: {demo_name}\n\n"
                f"## Executive Summary\n{report.summary}\n\n"
                f"## Quality Progression\n"
                f"- Initial Score: {report.initial_score}%\n"
                f"- Final Optimized Score: {report.final_score}%\n"
                f"- Iterations: {report.iterations_run} / 3\n"
                f"- Tools Selected: {final_agent.tools}\n\n"
                f"## Residual Limitations\n" +
                "\n".join([f"- {lim}" for lim in report.limitations]) + "\n")

    print(f"[DONE] Successfully generated all artifacts for {demo_name}!")
    return {
        "final_agent": final_agent,
        "scorecard": final_scorecard,
        "report": report
    }

def main():
    print("======================================================================")
    print("           FORGEAI MASTER DEMONSTRATION & ARTIFACT RUNNER            ")
    print("======================================================================")

    # DEMO A: HR Policy Assistant
    demo_a = run_factory_demo(
        demo_name="HR Policy Assistant",
        brief="I need an assistant that answers HR policy questions for shore staff regarding annual leave, sick leave, attendance, and health benefits.",
        doc_paths=[
            "demos/hr_policy/documents/annual_and_compassionate_leave.txt",
            "demos/hr_policy/documents/working_hours_and_medical_benefits.txt"
        ],
        artifact_dir="demos/hr_policy/artifacts"
    )

    # DEMO B: Ship-Spares Procurement Assistant
    demo_b = run_factory_demo(
        demo_name="Ship-Spares Procurement Assistant",
        brief="I need a procurement assistant that helps marine engineers search spare parts, check catalogue inventory, look up suppliers, and verify technical specifications.",
        doc_paths=[
            "demos/procurement/documents/marine_spare_parts_catalogue.csv",
            "demos/procurement/documents/supplier_technical_specifications.txt"
        ],
        artifact_dir="demos/procurement/artifacts"
    )

    # UNSEEN-BRIEF SMOKE TEST
    print(f"\n{'='*70}\n[UNSEEN-BRIEF SMOKE TEST] Running Factory on Novel Maritime Security Brief\n{'='*70}")
    os.makedirs("data_storage/unseen_test", exist_ok=True)
    unseen_doc = "data_storage/unseen_test/isps_port_security.txt"
    with open(unseen_doc, "w") as f:
        f.write(
            "INTERNATIONAL SHIP AND PORT FACILITY SECURITY (ISPS) CODE\n\n"
            "1. Access Control: Security Level 1 requires identification checks for all shore visitors.\n"
            "2. Restricted Areas: The navigation bridge and engine control room require escort badges.\n"
            "3. Emergency Protocol: In case of security breaches, activate the Ship Security Alert System (SSAS)."
        )

    demo_unseen = run_factory_demo(
        demo_name="Maritime Security Officer",
        brief="I need an assistant that answers questions about port security levels, visitor ID checks, and restricted shipboard areas under ISPS code.",
        doc_paths=[unseen_doc],
        artifact_dir="data_storage/unseen_test/artifacts"
    )

    # Verification of generic runtime on unseen agent
    runtime = GenericAgentRuntime(demo_unseen["final_agent"])
    test_ans = runtime.chat("What are the visitor identification rules under Security Level 1?")
    print(f"Unseen Agent Query: 'What are the visitor identification rules under Security Level 1?'")
    print(f"Answer: {test_ans['response']}")
    print(f"Citations: {test_ans['citations']}")
    assert len(test_ans["citations"]) > 0, "Unseen test missing citations!"

    print("\n======================================================================")
    print("  ALL DEMOS & UNSEEN-BRIEF VERIFICATION COMPLETED WITH ZERO ERRORS!   ")
    print("======================================================================")

if __name__ == "__main__":
    main()
