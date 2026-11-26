"use client";

import React, { useState } from "react";
import {
  Cpu,
  Database,
  Wrench,
  ShieldAlert,
  FileCheck2,
  CheckCircle2,
  Layers,
  ChevronRight,
} from "lucide-react";

interface AgentAssemblyCubeProps {
  agent: any;
}

export default function AgentAssemblyCube({ agent }: AgentAssemblyCubeProps) {
  const [selectedModule, setSelectedModule] = useState<number>(0);

  const modules = [
    {
      id: 0,
      title: "1. Persona & Instructions",
      subtitle: "System Prompt & Operational Boundary",
      badgeColor: "var(--blue)",
      content: (
        <div className="space-y-3 text-xs font-sans">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
              <span className="text-[var(--ink-soft)] text-[10px] uppercase font-mono block font-bold">
                Base Model
              </span>
              <span className="font-bold text-[var(--ink)] font-mono text-sm">
                {typeof agent?.model === "object" && agent?.model !== null
                  ? agent.model.model_id
                  : (agent?.model || "gemini-3.5-flash-lite")}
              </span>
            </div>
            <div className="p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
              <span className="text-[var(--ink-soft)] text-[10px] uppercase font-mono block font-bold">
                Temperature
              </span>
              <span className="font-bold text-[var(--ink)] font-mono text-sm">
                {agent?.temperature ?? 0.1}
              </span>
            </div>
          </div>
          <div className="p-3.5 bg-[#F9F9F7] rounded-xl border-2 border-[var(--ink)] font-mono text-[11px] max-h-40 overflow-y-auto whitespace-pre-wrap shadow-[2px_2px_0_var(--ink)]">
            {agent?.system_prompt || "You are an accurate, evidence-grounded AI agent..."}
          </div>
        </div>
      ),
    },
    {
      id: 1,
      title: "2. Knowledge & Vector Store",
      subtitle: "Chunk Retrieval & Embedding Config",
      badgeColor: "var(--yellow)",
      textDark: true,
      content: (
        <div className="space-y-3 text-xs font-sans">
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
              <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono block font-bold">
                Embedding Model
              </span>
              <span className="font-bold text-[var(--ink)] font-mono text-xs">gemini-001</span>
            </div>
            <div className="p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
              <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono block font-bold">
                Cosine Threshold
              </span>
              <span className="font-bold text-[var(--ink)] font-mono text-sm">
                {agent?.retrieval?.similarity_threshold ?? 0.55}
              </span>
            </div>
            <div className="p-2.5 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
              <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono block font-bold">
                Top-K Chunks
              </span>
              <span className="font-bold text-[var(--ink)] font-mono text-sm">
                {agent?.retrieval?.top_k ?? 5}
              </span>
            </div>
          </div>
          <div className="p-3 bg-[#F9F9F7] rounded-xl border-2 border-[var(--ink)] text-[11px] text-[var(--ink)] font-mono shadow-[2px_2px_0_var(--ink)]">
            Immutable chunk tags: <code className="font-bold text-[var(--blue)]">[SEC-X.Y]</code> and{" "}
            <code className="font-bold text-[var(--blue)]">[LEAVE-P2]</code>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: "3. Tool Permissions & Sandbox",
      subtitle: "Allowlisted Executables & Schemas",
      badgeColor: "var(--green)",
      content: (
        <div className="space-y-3 text-xs font-sans">
          <div className="font-bold text-[var(--ink)]">Granted Executables:</div>
          <div className="grid grid-cols-2 gap-2">
            {(agent?.tools?.length ? agent.tools : ["csv_lookup", "calculator"]).map(
              (tool: string, i: number) => (
                <div
                  key={i}
                  className="px-3 py-2 bg-white border-2 border-[var(--ink)] rounded-xl font-mono text-[var(--ink)] text-xs font-bold shadow-[2px_2px_0_var(--ink)] flex items-center justify-between"
                >
                  <span>⚡ {tool}</span>
                  <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)] text-[9px]">
                    SCHEMA VALIDATED
                  </span>
                </div>
              )
            )}
          </div>
          <div className="text-[11px] text-[var(--ink-soft)]">
            Strict JSON Schema validation is enforced on all tool arguments prior to execution.
          </div>
        </div>
      ),
    },
    {
      id: 3,
      title: "4. Grounding & Refusal Guardrails",
      subtitle: "Abstention Thresholds & Scope Checks",
      badgeColor: "var(--orange)",
      content: (
        <div className="space-y-3 text-xs font-sans">
          <div className="flex justify-between items-center p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
            <span className="font-bold text-[var(--ink)]">Refusal on Insufficient Evidence:</span>
            <span className="badge-rubik bg-[var(--red)] text-white">STRICT ENFORCEMENT</span>
          </div>
          <div className="p-3 bg-[#F9F9F7] rounded-xl border-2 border-[var(--ink)] text-[11px] text-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
            If no retrieved chunk satisfies the similarity threshold, the agent explicitly abstains:{" "}
            <span className="italic font-bold text-[var(--ink)]">
              "I cannot find sufficient evidence in the uploaded policy documents to answer this question."
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      title: "5. Structured Output Contract",
      subtitle: "Mandatory Citations & Evidence Tags",
      badgeColor: "var(--red)",
      content: (
        <div className="space-y-3 text-xs font-sans">
          <div className="flex justify-between items-center p-3 bg-white border-2 border-[var(--ink)] rounded-xl shadow-[2px_2px_0_var(--ink)]">
            <span className="font-bold text-[var(--ink)]">Citation Tag Format:</span>
            <span className="font-mono font-bold text-[var(--blue)]">[CHUNK_ID]</span>
          </div>
          <div className="p-3 bg-[#F9F9F7] rounded-xl border-2 border-[var(--ink)] text-[11px] text-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
            Output responses are rendered with clickable citation chips that verify against the SQLite vector chunk table.
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="card-rubik p-6 sm:p-8 space-y-6 bg-white">
      {/* Title */}
      <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-4">
        <div>
          <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)] mb-1">
            DECLARATIVE ARCHITECTURE
          </span>
          <h2 className="heading-serif text-3xl text-[var(--ink)]">
            Synthesized Agent <span className="italic text-[var(--blue)]">Assembly Matrix.</span>
          </h2>
        </div>
        <span className="text-xs font-mono font-bold text-[var(--ink-soft)]">
          5 Modular Faces
        </span>
      </div>

      {/* Assembly Grid: 5 Modular Blocks */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        {modules.map((m) => {
          const isSelected = selectedModule === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setSelectedModule(m.id)}
              className={`p-4 rounded-xl border-2 border-[var(--ink)] text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? "bg-white shadow-[6px_6px_0_var(--ink)] -translate-x-1 -translate-y-1 ring-2 ring-[var(--blue)]"
                  : "bg-[#FBFAF6] shadow-[2px_2px_0_var(--ink)] hover:bg-white hover:shadow-[4px_4px_0_var(--ink)]"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-[var(--ink)]"
                  style={{ backgroundColor: m.badgeColor }}
                />
                {isSelected && <span className="badge-rubik bg-[var(--ink)] text-white text-[8px] !py-0.5 !px-1.5">ACTIVE</span>}
              </div>
              <div>
                <span className="text-xs font-bold text-[var(--ink)] font-sans block line-clamp-1">
                  {m.title}
                </span>
                <span className="text-[10px] text-[var(--ink-soft)] block truncate mt-0.5 font-medium">
                  {m.subtitle}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Module Details */}
      <div className="p-5 rounded-xl border-2 border-[var(--ink)] bg-[#FBFAF6] shadow-[3px_3px_0_var(--ink)]">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)] mb-3 pb-2 border-b border-slate-300">
          <span
            className="w-3 h-3 rounded-sm border border-[var(--ink)]"
            style={{ backgroundColor: modules[selectedModule].badgeColor }}
          />
          <span>{modules[selectedModule].title}</span>
        </div>
        {modules[selectedModule].content}
      </div>
    </div>
  );
}
