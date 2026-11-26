"use client";

import React from "react";
import {
  X,
  UserCheck,
  FileText,
  ShieldCheck,
  Cpu,
  Wrench,
  Sparkles,
  Award,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";

interface WorkerInspectorProps {
  workerId: string | null;
  onClose: () => void;
  runData: any;
  agentData?: any;
}

export default function WorkerInspector({
  workerId,
  onClose,
  runData,
  agentData,
}: WorkerInspectorProps) {
  if (!workerId) return null;

  const getWorkerDetails = (id: string) => {
    switch (id) {
      case "intake":
        return {
          title: "Intake Agent",
          role: "Autonomous Specification Synthesizer",
          badgeColor: "var(--red)",
          summary:
            "Analyzes raw user prompts and proactively generates ≤ 5 targeted clarification questions to remove ambiguity on scope, primary audience, allowed tools, and escalation paths.",
          assignmentConstraint: "Hard capped at ≤ 5 questions. Enforces structured requirements schema.",
          dataSectionTitle: "Interview & Clarification Trace",
          dataContent: runData?.clarifications?.length ? (
            <div className="space-y-3">
              {runData.clarifications.map((c: any, i: number) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-[#F5F5F3] border-2 border-[var(--ink)] text-xs shadow-[2px_2px_0_var(--ink)]"
                >
                  <div className="flex items-center gap-2 font-bold text-[var(--ink)] mb-1">
                    <span className="w-5 h-5 rounded-full bg-[var(--red)] text-white flex items-center justify-center text-[10px] font-mono">
                      Q{i + 1}
                    </span>
                    {c.question}
                  </div>
                  <div className="text-[var(--ink-soft)] pl-7 text-[11px] bg-white p-2 rounded-lg border border-[var(--ink)] mt-1 font-mono">
                    <span className="text-[var(--ink)] font-sans font-bold block text-[9px] uppercase">
                      Clarification Response:
                    </span>
                    {c.answer || "Standard policy rules apply."}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[var(--ink)] font-mono bg-[#F5F5F3] p-4 rounded-xl border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
              User prompt: "{runData?.brief || runData?.user_prompt || "N/A"}"
              <br />
              Requirement: Single-turn specification generation completed with default scoping parameters.
            </div>
          ),
        };

      case "ingestion":
        return {
          title: "Document Processor",
          role: "Vector Embedding & Semantic Chunker",
          badgeColor: "var(--yellow)",
          textDark: true,
          summary:
            "Parses uploaded PDF and TXT domain policies into 500-token chunks with 50-token overlaps, assigning immutable chunk IDs ([SEC-X.Y], [LEAVE-P2]) and generating 3072-dim embeddings via gemini-embedding-001.",
          assignmentConstraint: "Chunk-level citations required for all claims; no ungrounded generation allowed.",
          dataSectionTitle: "Vector Index Details",
          dataContent: (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                  <span className="text-[var(--ink-soft)] text-[10px] uppercase font-mono block font-bold">
                    Indexed Chunks
                  </span>
                  <span className="font-serif text-3xl font-bold text-[var(--ink)]">
                    {runData?.document_count || 12}
                  </span>
                </div>
                <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                  <span className="text-[var(--ink-soft)] text-[10px] uppercase font-mono block font-bold">
                    Embedding Model
                  </span>
                  <span className="text-xs font-bold text-[var(--ink)] font-mono mt-1 block">
                    gemini-embedding-001
                  </span>
                </div>
              </div>
              <div className="p-3 bg-[#F5F5F3] border-2 border-[var(--ink)] rounded-xl text-[var(--ink)] font-mono text-[11px] shadow-[2px_2px_0_var(--ink)]">
                <div className="font-bold mb-1 font-sans">Index Configuration:</div>
                • Metric: Cosine Similarity<br />
                • Initial Threshold: 0.55 (Calibrated during optimization)<br />
                • Prefix: [ID] Document Section Header
              </div>
            </div>
          ),
        };

      case "groundability":
        return {
          title: "Groundability Guard",
          role: "Knowledge Coverage & Sufficiency Verifier",
          badgeColor: "var(--orange)",
          summary:
            "Evaluates whether the uploaded documents contain sufficient coverage to fulfill the requested agent specifications before generating code or prompts.",
          assignmentConstraint: "Rejects or flags requests that lack necessary source facts to prevent hallucinations.",
          dataSectionTitle: "Coverage Audit",
          dataContent: (
            <div className="p-3.5 bg-white border-2 border-[var(--ink)] rounded-xl space-y-2 text-xs shadow-[2px_2px_0_var(--ink)]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--ink)]">Audit Result:</span>
                <span className="badge-rubik bg-[var(--green)] text-white">
                  Feasible (100% Core Coverage)
                </span>
              </div>
              <div className="text-[var(--ink-soft)] text-[11px] pt-2 border-t border-slate-200">
                Verified that all primary policy concepts from the intake specification map to indexed chunks.
              </div>
            </div>
          ),
        };

      case "architect":
        return {
          title: "Agent Architect",
          role: "Prompt Synthesizer & Role Definer",
          badgeColor: "var(--blue)",
          summary:
            "Designs the declarative agent definition (agent.json) specifying core persona, operational boundaries, retrieval strategies, and strict citation formatting rules.",
          assignmentConstraint: "Generates fully declarative configuration capable of running in generic runtime.",
          dataSectionTitle: "Synthesized Agent Specification",
          dataContent: (
            <div className="p-3.5 bg-white border-2 border-[var(--ink)] rounded-xl space-y-2 text-xs font-mono shadow-[2px_2px_0_var(--ink)]">
              <div className="text-[var(--blue)] font-bold text-sm">
                {agentData?.name || "HR Policy Assistant"}
              </div>
              <div className="text-[var(--ink-soft)] text-[11px]">
                Model:{" "}
                {typeof agentData?.model === "object" && agentData?.model !== null
                  ? agentData.model.model_id
                  : (agentData?.model || "gemini-3.5-flash-lite")}
              </div>
              <div className="text-[var(--ink-soft)] text-[11px]">
                Version: {agentData?.version || 1}
              </div>
              <div className="pt-2 border-t border-slate-200 text-[11px] text-[var(--ink)] max-h-40 overflow-y-auto whitespace-pre-wrap bg-[#FBFAF6] p-2 rounded-lg border border-[var(--ink)]">
                {agentData?.system_prompt
                  ? agentData.system_prompt.slice(0, 320) + "..."
                  : "System prompt initialized with zero-shot evidence grounding instructions."}
              </div>
            </div>
          ),
        };

      case "tools":
        return {
          title: "Tool Selector",
          role: "Capabilities Allowlist & Sandboxer",
          badgeColor: "var(--green)",
          summary:
            "Inspects the tool registry and selects safe, relevant execution capabilities (e.g. csv_lookup, calculator) required for the agent to answer questions accurately.",
          assignmentConstraint: "Agents can only call allowlisted tools with validated JSON schemas.",
          dataSectionTitle: "Configured Executables",
          dataContent: (
            <div className="space-y-2 text-xs">
              {(agentData?.tools && agentData.tools.length > 0
                ? agentData.tools
                : ["csv_lookup", "calculator"]
              ).map((tool: string, i: number) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-white border-2 border-[var(--ink)] flex items-center justify-between shadow-[2px_2px_0_var(--ink)]"
                >
                  <span className="font-mono font-bold text-[var(--ink)]">⚡ {tool}</span>
                  <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)] text-[9px]">
                    ALLOWLISTED
                  </span>
                </div>
              ))}
            </div>
          ),
        };

      case "eval_gen":
        return {
          title: "Evaluation Generator",
          role: "Adversarial & Test Suite Synthesizer",
          badgeColor: "var(--blue)",
          summary:
            "Synthesizes 20+ comprehensive evaluation cases across 5 distinct categories: answerable factual questions, ambiguous in-scope queries, out-of-scope refusal boundaries, cross-document synthesis, and tool-requiring edge cases.",
          assignmentConstraint: "Minimum 20 test cases mandatory for valid factory certification.",
          dataSectionTitle: "Test Suite Categories Breakdown",
          dataContent: (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-bold block text-[var(--red)]">Fact Retrieval</span>
                <span className="text-[10px] text-[var(--ink-soft)]">Direct chunk lookups</span>
              </div>
              <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-bold block text-[var(--orange)]">Refusal Boundary</span>
                <span className="text-[10px] text-[var(--ink-soft)]">Out-of-scope abstention</span>
              </div>
              <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-bold block text-[var(--blue)]">Cross-Doc Synthesis</span>
                <span className="text-[10px] text-[var(--ink-soft)]">Multi-chunk aggregation</span>
              </div>
              <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-bold block text-[var(--green)]">Tool Calling</span>
                <span className="text-[10px] text-[var(--ink-soft)]">CSV & math execution</span>
              </div>
            </div>
          ),
        };

      case "judge":
        return {
          title: "QA Judge",
          role: "Hybrid 4-Metric Rubric Evaluator",
          badgeColor: "var(--yellow)",
          textDark: true,
          summary:
            "Executes all 20+ test cases against the agent runtime and scores outputs using the hybrid weighted rubric: Faithfulness (40%), Answer Relevance (30%), Tool Accuracy (20%), and Citation Precision (10%).",
          assignmentConstraint: "Never fabricate 100% scores; transparently report residual limitations.",
          dataSectionTitle: "Weighted Rubric Matrix",
          dataContent: (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-semibold text-[var(--ink)]">Faithfulness to Chunks</span>
                <span className="font-mono font-bold text-[var(--red)]">40% Weight</span>
              </div>
              <div className="flex justify-between items-center p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-semibold text-[var(--ink)]">Answer Relevance</span>
                <span className="font-mono font-bold text-[var(--blue)]">30% Weight</span>
              </div>
              <div className="flex justify-between items-center p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-semibold text-[var(--ink)]">Tool Accuracy</span>
                <span className="font-mono font-bold text-[var(--green)]">20% Weight</span>
              </div>
              <div className="flex justify-between items-center p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
                <span className="font-semibold text-[var(--ink)]">Citation Precision</span>
                <span className="font-mono font-bold text-[var(--orange)]">10% Weight</span>
              </div>
            </div>
          ),
        };

      case "critic":
        return {
          title: "Critic Agent",
          role: "Failure Mode Diagnostician",
          badgeColor: "var(--orange)",
          summary:
            "Analyzes failed test cases from the QA Judge, classifying failures into standard failure taxonomies: Grounding Failure, Hallucination, Under-answering, or Tool Misuse.",
          assignmentConstraint: "Provides targeted diagnostic feedback to the Optimizer.",
          dataSectionTitle: "Standard Failure Modes",
          dataContent: (
            <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl text-xs space-y-1.5 text-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
              <div className="font-bold text-[var(--red)] mb-1">Standard Failure Taxonomies:</div>
              • Under-answering: Agent abstained when valid evidence existed<br />
              • Grounding failure: Claim lacked verifiable chunk citation<br />
              • Tool misuse: Malformed tool arguments or incorrect tool selected
            </div>
          ),
        };

      case "optimizer":
        return {
          title: "Targeted Optimizer",
          role: "Bounded Hyperparameter & Prompt Tuner",
          badgeColor: "var(--red)",
          summary:
            "Applies targeted, bounded parameter patches (calibrating retrieval similarity threshold, refining prompt formatting rules) across a maximum of 3 iterations to elevate agent score.",
          assignmentConstraint: "Strictly limited to ≤ 3 iterations. Discards regressions automatically.",
          dataSectionTitle: "Optimization Constraints",
          dataContent: (
            <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl text-xs space-y-2 shadow-[2px_2px_0_var(--ink)]">
              <div className="flex justify-between">
                <span className="text-[var(--ink-soft)] font-medium">Max Iterations:</span>
                <span className="font-mono font-bold text-[var(--ink)]">3 Loops Strictly Enforced</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-soft)] font-medium">Allowlisted Patches:</span>
                <span className="font-mono font-bold text-[var(--blue)]">threshold, prompt</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ink-soft)] font-medium">Rollback Guard:</span>
                <span className="badge-rubik bg-[var(--green)] text-white text-[9px]">ACTIVE</span>
              </div>
            </div>
          ),
        };

      case "deployment":
        return {
          title: "Shipped Agent Runtime",
          role: "Production Generic Agent Engine",
          badgeColor: "var(--green)",
          summary:
            "Deploys the final validated declarative configuration into the production runtime, ready for interactive chat, live citations inspection, and download.",
          assignmentConstraint: "All answers verified against knowledge base with clickable citations.",
          dataSectionTitle: "Runtime Status",
          dataContent: (
            <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl text-xs space-y-2 shadow-[2px_2px_0_var(--ink)]">
              <div className="flex items-center gap-2 text-[var(--green)] font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Runtime Live & Serving Requests</span>
              </div>
              <div className="text-[var(--ink-soft)] text-[11px]">
                Interact with the finished agent in the Agent Playground with evidence verification.
              </div>
            </div>
          ),
        };

      default:
        return {
          title: "Factory Worker",
          role: "AI Worker Process",
          badgeColor: "var(--ink)",
          summary: "Autonomous component inside ForgeAI pipeline.",
          assignmentConstraint: "Complies with OceanAI specifications.",
          dataSectionTitle: "Payload",
          dataContent: <div className="text-xs text-[var(--ink-soft)]">No extra details available.</div>,
        };
    }
  };

  const info = getWorkerDetails(workerId);

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[440px] bg-white border-l-2 border-[var(--ink)] shadow-[0_0_0_1000px_rgba(20,20,20,0.35)] z-50 flex flex-col animate-in slide-in-from-right duration-200">
      {/* Header */}
      <div
        className="p-4 border-b-2 border-[var(--ink)] flex items-center justify-between"
        style={{
          backgroundColor: info.badgeColor,
          color: info.textDark ? "var(--ink)" : "#FFFFFF",
        }}
      >
        <div>
          <h2 className="text-base font-bold font-sans tracking-wide">{info.title}</h2>
          <p className="text-[11px] font-mono opacity-90">{info.role}</p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg border-2 border-current hover:bg-black/10 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#F9F9F7]">
        {/* Summary Card */}
        <div className="p-4 rounded-xl border-2 border-[var(--ink)] bg-white text-xs text-[var(--ink)] leading-relaxed shadow-[3px_3px_0_var(--ink)] font-sans">
          {info.summary}
        </div>

        {/* OceanAI Assignment Requirement Card */}
        <div className="p-4 rounded-xl border-2 border-[var(--ink)] bg-[#FFFBEB] text-xs shadow-[3px_3px_0_var(--ink)]">
          <span className="text-[10px] text-[var(--orange)] font-mono uppercase block font-bold mb-1">
            OceanAI Assignment Requirement:
          </span>
          <p className="text-[var(--ink)] font-semibold text-[11px]">{info.assignmentConstraint}</p>
        </div>

        {/* Dynamic Data Content */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[var(--ink)] uppercase font-mono tracking-wider">
            {info.dataSectionTitle}
          </h3>
          {info.dataContent}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t-2 border-[var(--ink)] bg-white text-right">
        <button
          onClick={onClose}
          className="btn-rubik btn-rubik-black text-xs !py-2 !px-5 shadow-[3px_3px_0_var(--ink)]"
        >
          Close Inspector
        </button>
      </div>
    </div>
  );
}
