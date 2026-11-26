"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { api } from "../lib/api";
import RubiksCube from "../components/RubiksCube";
import {
  Cpu,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  PlusCircle,
  FileText,
  Activity,
  Bot,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  Play,
  Terminal,
  ExternalLink,
  Trash2,
} from "lucide-react";

export default function OverviewPage() {
  const [runs, setRuns] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [demoPrompts, setDemoPrompts] = useState<{ hr_policy?: string; procurement?: string }>({});
  const [loading, setLoading] = useState(true);
  const scrambleTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [runsData, agentsData, healthData, promptsData] = await Promise.all([
          api.listRuns(),
          api.listAgents(),
          api.getHealth(),
          api.getDemoPrompts(),
        ]);
        setRuns(runsData || []);
        setAgents(agentsData || []);
        setHealth(healthData);
        if (promptsData) {
          setDemoPrompts(promptsData);
        }
      } catch (e) {
        console.error("Failed to load dashboard data:", e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleDeleteRun = async (runId: string) => {
    if (!confirm(`Are you sure you want to delete run ${runId} and its synthesized artifacts?`)) {
      return;
    }
    try {
      await api.deleteRun(runId);
      setRuns((prev) => prev.filter((r) => (r.run_id || r.id) !== runId));
    } catch (err: any) {
      alert("Failed to delete run: " + err.message);
    }
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 3. HERO (3-Column Layout: Left Tilted Cards, Centre Cube & Editorial Text, Right Control Cards) */}
      <section className="min-h-[calc(100vh-140px)] flex flex-col justify-center relative">
        <h1 className="sr-only">ForgeAI. The Agent That Builds Agents.</h1>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-8 lg:gap-12 flex-1">
          {/* LEFT COLUMN: Two Tilted Sticker Cards */}
          <div className="hidden lg:flex flex-col gap-8 items-start">
            {/* Card 1 (white, rotated -3deg) */}
            <div
              className="w-[280px] p-5 rounded-[22px] border-2 border-[var(--ink)] bg-[var(--paper)] shadow-[6px_6px_0_var(--ink)] transform -rotate-3 hover:rotate-0 hover:-translate-y-1 transition-all duration-300"
              style={{ transitionTimingFunction: "cubic-bezier(0.3, 1.5, 0.5, 1)" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="w-3 h-3 rounded-full bg-[var(--green)] animate-pulse shadow-[0_0_6px_var(--green)]" />
                <span className="text-xs uppercase font-bold font-mono tracking-wider text-[var(--ink)]">
                  Factory Engine
                </span>
              </div>
              <h3 className="text-lg font-bold text-[var(--ink)] font-sans">Active & Grounded</h3>
              <p className="text-xs text-[var(--ink-soft)] mt-1 font-medium">
                Gemini 3.5 Flash Lite + gemini-embedding-001 (3072-dim) with strict SQLite vector store.
              </p>
            </div>

            {/* Card 2 (yellow, rotated +3deg, indented 2vw) */}
            <div
              className="w-[280px] p-5 rounded-[22px] border-2 border-[var(--ink)] bg-[var(--yellow)] shadow-[6px_6px_0_var(--ink)] transform rotate-3 ml-6 hover:rotate-0 hover:-translate-y-1 transition-all duration-300"
              style={{ transitionTimingFunction: "cubic-bezier(0.3, 1.5, 0.5, 1)" }}
            >
              <span className="text-[11px] font-bold font-mono uppercase text-[var(--ink)] block mb-1">
                Rigorous Guardrails
              </span>
              <div className="grid grid-cols-2 gap-4 mt-2">
                <div>
                  <div className="font-serif text-5xl font-normal text-[var(--ink)] leading-none">20+</div>
                  <div className="text-[12px] font-bold text-[var(--ink)] mt-1">eval test cases</div>
                </div>
                <div>
                  <div className="font-serif text-5xl font-normal text-[var(--ink)] leading-none">≤ 3</div>
                  <div className="text-[12px] font-bold text-[var(--ink)] mt-1">critic loops max</div>
                </div>
              </div>
            </div>
          </div>

          {/* CENTRE COLUMN: Heading, 3D Rubik's Cube, Tagline, Paragraph, Buttons */}
          <div className="flex flex-col items-center text-center max-w-xl mx-auto">
            {/* Main Editorial Heading */}
            <div className="font-serif text-5xl sm:text-6xl md:text-7xl font-normal text-[var(--ink)] leading-[0.96] tracking-tight">
              Watch intelligence <br />
              <span className="italic text-[var(--blue)]">take shape.</span>
            </div>

            {/* 3D Rubik's Cube Stage */}
            <div className="my-2">
              <RubiksCube
                onScrambleTriggerRef={scrambleTriggerRef}
                autoPlay={true}
                statusLabel="ForgeAI Core"
              />
            </div>

            {/* Tagline */}
            <div className="font-serif text-2xl sm:text-3xl font-normal text-[var(--ink)] mt-2">
              The Agent That Builds Agents.
            </div>

            {/* Editorial Intro Paragraph */}
            <p className="text-[var(--ink-soft)] text-sm sm:text-base max-w-lg mt-3 leading-relaxed font-sans">
              <strong className="text-[var(--ink)] font-bold">AI Systems Architect & Factory.</strong> Describe what you need, upload your policy documents, and watch an autonomous engineering team interview, architect, test, judge and optimize your agent.
            </p>

            {/* Two Neo-Brutalist Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
              <Link
                href="/create"
                className="btn-rubik btn-rubik-black text-sm !py-3.5 !px-6 shadow-[5px_5px_0_var(--red)]"
              >
                Build an Agent →
              </Link>
              <a
                href="#demos"
                className="btn-rubik btn-rubik-white text-sm !py-3.5 !px-6 shadow-[5px_5px_0_var(--ink)]"
              >
                Explore Demos
              </a>
            </div>
          </div>

          {/* RIGHT COLUMN: Two Tilted Cards (Live Control Panel & Featured Demo) */}
          <div className="hidden lg:flex flex-col gap-8 items-end">
            {/* Card 1: "The puzzle" / Live Control Panel (black background, white text, rotated +3deg) */}
            <div
              className="w-[290px] p-5 rounded-[22px] border-2 border-[var(--ink)] bg-[var(--ink)] text-white shadow-[6px_6px_0_var(--ink)] transform rotate-3 hover:rotate-0 hover:-translate-y-1 transition-all duration-300"
              style={{ transitionTimingFunction: "cubic-bezier(0.3, 1.5, 0.5, 1)" }}
            >
              <div className="text-[11px] font-mono uppercase font-bold tracking-wider text-slate-400 mb-1">
                THE FACTORY CORE
              </div>
              <div className="font-serif text-4xl text-white my-1">Assembled</div>
              <div className="text-xs text-slate-300 mb-3 font-mono">
                Optimal declarative agent state
              </div>

              {/* Progress bar */}
              <div className="w-full h-2.5 rounded-full bg-[#333] overflow-hidden mb-4 p-0.5">
                <div className="w-full h-full rounded-full bg-gradient-to-r from-[var(--red)] via-[var(--yellow)] to-[var(--blue)]" />
              </div>

              <button
                onClick={() => scrambleTriggerRef.current?.()}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-[var(--yellow)] text-[var(--ink)] border border-[var(--ink)] hover:bg-transparent hover:text-[var(--yellow)] hover:border-[var(--yellow)] transition-all font-sans cursor-pointer shadow-[3px_3px_0_#000]"
              >
                Scramble Core ↻
              </button>
              <div className="text-[10px] text-slate-400 text-center mt-2 font-mono">
                or drag the cube to spin in 3D
              </div>
            </div>

            {/* Card 2: "Featured Demo" (blue background, white text, rotated -3deg, indented 2vw) */}
            <div
              className="w-[290px] p-5 rounded-[22px] border-2 border-[var(--ink)] bg-[var(--blue)] text-white shadow-[6px_6px_0_var(--ink)] transform -rotate-3 mr-6 hover:rotate-0 hover:-translate-y-1 transition-all duration-300"
              style={{ transitionTimingFunction: "cubic-bezier(0.3, 1.5, 0.5, 1)" }}
            >
              <div className="text-[11px] font-mono uppercase font-bold text-sky-200 mb-1">
                FEATURED AGENT
              </div>
              <div className="font-serif text-3xl text-white leading-tight">
                HR Policy Assistant
              </div>
              <p className="text-xs text-sky-100 mt-1 font-medium">
                Leave, probation, notice periods & insurance verified.
              </p>
              <div className="pt-3 mt-3 border-t border-sky-400/40 flex items-center justify-between">
                <span className="text-[11px] font-mono text-sky-200">Quality Score:</span>
                <span className="font-serif text-3xl font-bold text-white">+60.9%</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SKILLS / CAPABILITIES BAND (Infinite Marquee in Opposite Directions) */}
      <section className="-mx-4 sm:-mx-8 lg:-mx-16 bg-[var(--ink)] text-white py-8 border-y-2 border-[var(--ink)] overflow-hidden marquee-container">
        <div className="space-y-4">
          {/* Row 1 (scrolls left) */}
          <div className="animate-marquee-left flex items-center gap-4 select-none">
            {[
              { label: "Adaptive Intake Interviewer (≤5 Qs)", bg: "var(--red)", text: "#FFF" },
              { label: "Groundability Guard", bg: "var(--yellow)", text: "var(--ink)" },
              { label: "Vector Knowledge Chunker", bg: "var(--blue)", text: "#FFF" },
              { label: "Declarative Agent Architect", bg: "var(--green)", text: "#FFF" },
              { label: "Allowlisted Tool Registry", bg: "var(--orange)", text: "var(--ink)" },
              { label: "20+ Evaluation Case Generator", bg: "var(--pink)", text: "var(--ink)" },
              { label: "Hybrid QA Judge (40/30/20/10)", bg: "var(--lilac)", text: "var(--ink)" },
              { label: "Adaptive Intake Interviewer (≤5 Qs)", bg: "var(--red)", text: "#FFF" },
              { label: "Groundability Guard", bg: "var(--yellow)", text: "var(--ink)" },
              { label: "Vector Knowledge Chunker", bg: "var(--blue)", text: "#FFF" },
              { label: "Declarative Agent Architect", bg: "var(--green)", text: "#FFF" },
            ].map((pill, i) => (
              <span
                key={i}
                className="px-5 py-2.5 rounded-full font-bold text-sm tracking-wide border-2 border-[var(--ink)] flex items-center gap-2 transform hover:-rotate-2 hover:scale-105 transition-transform"
                style={{ backgroundColor: pill.bg, color: pill.text }}
              >
                <span className="w-2.5 h-2.5 rounded-sm bg-current" />
                {pill.label}
              </span>
            ))}
          </div>

          {/* Row 2 (scrolls right) */}
          <div className="animate-marquee-right flex items-center gap-4 select-none">
            {[
              { label: "3-Loop Critic & Optimizer", bg: "var(--orange)", text: "var(--ink)" },
              { label: "Bounded Parameter Calibration", bg: "var(--blue)", text: "#FFF" },
              { label: "Honest Residual Scorecards", bg: "var(--green)", text: "#FFF" },
              { label: "Generic Agent Runtime", bg: "var(--yellow)", text: "var(--ink)" },
              { label: "Clickable Evidence Citations", bg: "var(--red)", text: "#FFF" },
              { label: "CSV Tool Lookup", bg: "var(--lilac)", text: "var(--ink)" },
              { label: "Math Calculation Engine", bg: "var(--pink)", text: "var(--ink)" },
              { label: "3-Loop Critic & Optimizer", bg: "var(--orange)", text: "var(--ink)" },
              { label: "Bounded Parameter Calibration", bg: "var(--blue)", text: "#FFF" },
              { label: "Honest Residual Scorecards", bg: "var(--green)", text: "#FFF" },
            ].map((pill, i) => (
              <span
                key={i}
                className="px-5 py-2.5 rounded-full font-bold text-sm tracking-wide border-2 border-[var(--ink)] flex items-center gap-2 transform hover:rotate-2 hover:scale-105 transition-transform"
                style={{ backgroundColor: pill.bg, color: pill.text }}
              >
                <span className="w-2.5 h-2.5 rounded-sm bg-current" />
                {pill.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 6.1 SECTION 01: RECRUITMENT DEMOS */}
      <section id="demos" className="space-y-6 pt-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--ink-soft)] block mb-1">
              01 Verified OceanAI Demonstrations
            </span>
            <h2 className="heading-serif text-4xl sm:text-5xl font-normal text-[var(--ink)]">
              Pre-built <span className="italic text-[var(--blue)]">case studies.</span>
            </h2>
          </div>
          <p className="text-xs text-[var(--ink-soft)] max-w-sm">
            Two distinct production domains verified with complete artifacts and 20+ test cases.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Demo A: HR Policy */}
          <div className="card-rubik card-rubik-hover p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-[var(--paper)]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="badge-rubik bg-[var(--red)] text-white">
                  DEMO A • HR POLICY
                </span>
                <span className="font-serif text-3xl font-bold text-[var(--ink)]">60.9%</span>
              </div>

              <h3 className="heading-serif text-3xl text-[var(--ink)]">HR Policy Assistant</h3>
              <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
                Evidence-grounded assistant for shore staff HR policies. Answers annual leave, sick leave, probation criteria, and notice periods with mandatory chunk-level citations.
              </p>

              {/* Detailed Specification Prompt */}
              <div className="p-3 bg-[#FBFAF6] rounded-xl border border-[var(--ink)] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono font-bold text-[var(--ink-soft)] block tracking-wider">
                    Detailed Synthesis Prompt (from hr_policy/synthesis_prompt.txt):
                  </span>
                  <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)] text-[8px] !py-0 !px-1.5 font-mono">
                    LIVE SPEC
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink)] font-mono leading-relaxed bg-white p-2.5 rounded border border-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {demoPrompts.hr_policy || `Build an enterprise-grade HR Policy Assistant for shore-based employees of a maritime shipping corporation.
The assistant must provide authoritative, evidence-grounded answers based strictly on the verified HR Policy manual.

Expected Assistant Behavior:
The assistant should provide concise and employee-friendly answers, use only the supplied HR policy information, perform simple calculations such as pro-rata leave or overtime compensation when sufficient information is available, and clearly state when a question falls outside the available policies.

It should not invent HR rules, exceptions, eligibility requirements, monetary limits, approval procedures, or other information that is not explicitly provided in the policy. For unclear, exceptional, or unsupported cases, it should recommend contacting HR for confirmation.

Mandatory Formatting:
Every factual policy claim must cite its verified source document and page number: [Doc: filename, Section: page].

Strict Refusal Directives:
Strictly refuse personal stock/cryptocurrency investment advice, salary raise negotiations, or legal dispute representation using standard refusal language: 'I cannot provide guidance on [Topic] because it is strictly outside my operational scope as defined in organizational policy.'`}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t-2 border-dashed border-[var(--ink)] flex items-center justify-between">
              <div className="text-xs font-mono font-bold text-[var(--ink)]">
                20 Cases • 3 Critic Iterations
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/create?preset=hr"
                  className="btn-rubik btn-rubik-yellow text-xs !py-2 !px-3 shadow-[2px_2px_0_var(--ink)]"
                >
                  Use Prompt →
                </Link>
                {runs.length > 0 && (runs[0].run_id || runs[0].id) && (
                  <Link
                    href={`/runs/${runs[0].run_id || runs[0].id}`}
                    className="btn-rubik btn-rubik-black text-xs !py-2 !px-3 shadow-[2px_2px_0_var(--ink)]"
                  >
                    Workspace
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Demo B: Ship Spares */}
          <div className="card-rubik card-rubik-hover p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-[var(--paper)]">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="badge-rubik bg-[var(--blue)] text-white">
                  DEMO B • PROCUREMENT
                </span>
                <span className="font-serif text-3xl font-bold text-[var(--ink)]">78.5%</span>
              </div>

              <h3 className="heading-serif text-3xl text-[var(--ink)]">
                Ship Spares Procurement Agent
              </h3>
              <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
                Equipment catalogue assistant executing sandboxed tool lookups (`csv_lookup` & `calculator`) for part numbers, warehouse stock, lead times, and unit pricing.
              </p>

              {/* Detailed Specification Prompt */}
              <div className="p-3 bg-[#FBFAF6] rounded-xl border border-[var(--ink)] space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono font-bold text-[var(--ink-soft)] block tracking-wider">
                    Detailed Synthesis Prompt (from procurement/synthesis_prompt.txt):
                  </span>
                  <span className="badge-rubik bg-[var(--blue)] text-white text-[8px] !py-0 !px-1.5 font-mono">
                    LIVE SPEC
                  </span>
                </div>
                <div className="text-[11px] text-[var(--ink)] font-mono leading-relaxed bg-white p-2.5 rounded border border-slate-200 whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {demoPrompts.procurement || `Build an autonomous Ship Spares & Technical Procurement Specialist for vessel Chief Engineers and marine superintendents.
The assistant must interact with the equipment catalogue CSV and supplier technical specification datasheets.

Scope & Tool Capabilities:
1. Equipment Catalogue Search: Look up spare parts across marine equipment inventories by Part Number, Equipment Name, Manufacturer/Maker, Standard Lead Time, Unit Cost USD, Minimum Order Quantity, and Criticality Class.
2. Warehouse Stock Verification: Query stock availability in the Singapore Central Warehouse and calculate total batch requisition costs using sandboxed calculator tools.
3. Technical Metallurgy & Warranty: Verify pressure tolerances, metallurgy grades (e.g. 316L stainless steel, nitrile rubber NBR seals), OEM warranty terms (12 months), and expedited air freight delivery clauses.

Mandatory Formatting:
Every factual claim and part quote must cite exact catalog/specification rows: [Doc: filename, Section: Row/Page].

Strict Refusal Directives:
Strictly refuse uncertified emergency life-saving apparatus (LSA/FFA) substitutions, direct unauthorized wire payments, and boiler operation exceeding maker bar ratings using standard refusal language: 'I cannot provide guidance on [Topic] because it is strictly outside my operational scope as defined in organizational policy.'`}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t-2 border-dashed border-[var(--ink)] flex items-center justify-between">
              <div className="text-xs font-mono font-bold text-[var(--ink)]">
                Tool Calling • csv_lookup & math
              </div>
              <Link
                href="/create?preset=procurement"
                className="btn-rubik btn-rubik-yellow text-xs !py-2 !px-4 shadow-[3px_3px_0_var(--ink)]"
              >
                Use Prompt & Build →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 6.2 SECTION 02: HOW FORGEAI SOLVES IT (Neo-Brutalist 4-Step Process) */}
      <section className="card-rubik p-8 sm:p-12 bg-[var(--ink)] text-white space-y-8 shadow-[8px_8px_0_var(--red)]">
        <div className="space-y-2 border-b border-slate-700 pb-4">
          <span className="font-mono text-xs font-bold uppercase text-[var(--yellow)]">
            02 Autonomous Orchestration
          </span>
          <h2 className="heading-serif text-4xl sm:text-5xl text-white">
            How ForgeAI <span className="italic text-[var(--yellow)]">builds agents.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: "01",
              title: "Interview & Ingestion",
              desc: "Intake Agent asks ≤5 adaptive questions. Document Agent extracts chunks with immutable IDs.",
              color: "var(--red)",
            },
            {
              num: "02",
              title: "Groundability Guard",
              desc: "Audits knowledge coverage before code or prompt generation. Rejects unsupported topics.",
              color: "var(--yellow)",
              textDark: true,
            },
            {
              num: "03",
              title: "Architect & 20+ Evals",
              desc: "Synthesizes system prompt and generates 20+ test cases across 5 adversarial categories.",
              color: "var(--blue)",
            },
            {
              num: "04",
              title: "3-Loop Critic & Deploy",
              desc: "QA Judge scores 40/30/20/10 rubrics. Critic applies bounded patches up to 3 iterations.",
              color: "var(--green)",
            },
          ].map((step, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border-2 border-white bg-white text-[var(--ink)] shadow-[4px_4px_0_#FFF] flex flex-col justify-between hover:-translate-y-1 transition-transform"
            >
              <div>
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base mb-3 border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--ink)]"
                  style={{ backgroundColor: step.color, color: step.textDark ? "var(--ink)" : "#FFF" }}
                >
                  {step.num}
                </span>
                <h4 className="font-bold text-base text-[var(--ink)] font-sans">{step.title}</h4>
                <p className="text-xs text-[var(--ink-soft)] mt-2 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6.3 SECTION 03: FACTORY EXECUTIONS TABLE */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
          <div>
            <span className="font-mono text-xs font-bold uppercase text-[var(--ink-soft)] block">
              03 Pipeline Audit
            </span>
            <h2 className="heading-serif text-3xl font-normal text-[var(--ink)]">
              Factory <span className="italic text-[var(--red)]">executions.</span>
            </h2>
          </div>
          <Link
            href="/create"
            className="btn-rubik btn-rubik-black text-xs !py-2 !px-3 shadow-[3px_3px_0_var(--ink)]"
          >
            + New Run
          </Link>
        </div>

        {runs.length === 0 ? (
          <div className="card-rubik p-8 text-center text-[var(--ink-soft)] text-sm font-medium">
            No factory runs registered yet. Click "+ New Run" to start your first agent build.
          </div>
        ) : (
          <div className="card-rubik overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F5F3] text-[var(--ink)] uppercase font-mono text-[11px] border-b-2 border-[var(--ink)]">
                <tr>
                  <th className="py-3.5 px-4">Run ID</th>
                  <th className="py-3.5 px-4">Agent Name / Brief</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Final Score</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y-2 divide-[var(--ink)] text-[var(--ink)] font-sans">
                {runs.map((r, idx) => {
                  const runId = r.run_id || r.id;
                  return (
                    <tr key={runId || `run-${idx}`} className="hover:bg-[#F9F9F7] transition">
                      <td className="py-4 px-4 font-mono font-bold text-[var(--blue)]">{runId}</td>
                      <td className="py-4 px-4 font-semibold text-[var(--ink)] max-w-xs truncate">
                        {r.agent_name || r.brief || "Custom Agent Build"}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`badge-rubik ${
                            r.status === "completed"
                              ? "bg-[var(--green)] text-white"
                              : "bg-[var(--yellow)] text-[var(--ink)]"
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-serif text-xl font-bold">
                        {r.score !== undefined && r.score !== null ? `${r.score}%` : "—"}
                      </td>
                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {runId && (
                            <Link
                              href={`/runs/${runId}`}
                              className="btn-rubik btn-rubik-white text-xs !py-1 !px-3 shadow-[2px_2px_0_var(--ink)]"
                            >
                              Workspace →
                            </Link>
                          )}
                          {r.agent_id && (
                            <Link
                              href={`/agents/${r.agent_id}`}
                              className="btn-rubik btn-rubik-yellow text-xs !py-1 !px-3 shadow-[2px_2px_0_var(--ink)]"
                            >
                              Playground
                            </Link>
                          )}
                          {runId && (
                            <button
                              onClick={() => handleDeleteRun(runId)}
                              title={`Delete Run ${runId}`}
                              className="p-1.5 rounded-lg border-2 border-[var(--ink)] bg-white text-[var(--red)] hover:bg-[#FFF5F5] shadow-[2px_2px_0_var(--ink)] transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
