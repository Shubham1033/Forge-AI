"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ClarificationQuestion, RequirementsDocument, GroundabilityReport } from "../../lib/api";
import {
  UploadCloud,
  FileCheck,
  HelpCircle,
  ShieldCheck,
  Play,
  Sparkles,
  AlertCircle,
  FileText,
  Trash2,
  CheckCircle2,
  ArrowRight,
  UserCheck,
} from "lucide-react";

function CreateAgentContent() {
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"brief" | "clarifications" | "ready">("brief");

  // Intake states
  const [runId, setRunId] = useState<string>("");
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [requirements, setRequirements] = useState<RequirementsDocument | null>(null);
  const [groundability, setGroundability] = useState<GroundabilityReport | null>(null);

  const searchParams = useSearchParams();
  const [demoPrompts, setDemoPrompts] = useState<{ hr_policy?: string; procurement?: string }>({});

  useEffect(() => {
    async function loadPrompts() {
      try {
        const p = await api.getDemoPrompts();
        if (p) setDemoPrompts(p);
      } catch (err) {
        console.error("Failed to load demo prompts:", err);
      }
    }
    loadPrompts();
  }, []);

  const setPreset = (type: "hr" | "procurement") => {
    if (type === "hr") {
      setBrief(
        demoPrompts.hr_policy ||
        `Build an enterprise-grade HR Policy Assistant for shore-based employees of a maritime shipping corporation.
The assistant must provide authoritative, evidence-grounded answers based strictly on the verified HR Policy manual.

Expected Assistant Behavior:
The assistant should provide concise and employee-friendly answers, use only the supplied HR policy information, perform simple calculations such as pro-rata leave or overtime compensation when sufficient information is available, and clearly state when a question falls outside the available policies.

It should not invent HR rules, exceptions, eligibility requirements, monetary limits, approval procedures, or other information that is not explicitly provided in the policy. For unclear, exceptional, or unsupported cases, it should recommend contacting HR for confirmation.

Mandatory Formatting:
Every factual policy claim must cite its verified source document and page number: [Doc: filename, Section: page].

Strict Refusal Directives:
Strictly refuse personal stock/cryptocurrency investment advice, salary raise negotiations, or legal dispute representation using standard refusal language: 'I cannot provide guidance on [Topic] because it is strictly outside my operational scope as defined in organizational policy.'`
      );
    } else {
      setBrief(
        demoPrompts.procurement ||
        `Build an autonomous Ship Spares & Technical Procurement Specialist for vessel Chief Engineers and marine superintendents.
The assistant must interact with the equipment catalogue CSV and supplier technical specification datasheets.

Scope & Tool Capabilities:
1. Equipment Catalogue Search: Look up spare parts across marine equipment inventories by Part Number, Equipment Name, Manufacturer/Maker, Standard Lead Time, Unit Cost USD, Minimum Order Quantity, and Criticality Class.
2. Warehouse Stock Verification: Query stock availability in the Singapore Central Warehouse and calculate total batch requisition costs using sandboxed calculator tools.
3. Technical Metallurgy & Warranty: Verify pressure tolerances, metallurgy grades (e.g. 316L stainless steel, nitrile rubber NBR seals), OEM warranty terms (12 months), and expedited air freight delivery clauses.

Mandatory Formatting:
Every factual claim and part quote must cite exact catalog/specification rows: [Doc: filename, Section: Row/Page].

Strict Refusal Directives:
Strictly refuse uncertified emergency life-saving apparatus (LSA/FFA) substitutions, direct unauthorized wire payments, and boiler operation exceeding maker bar ratings using standard refusal language: 'I cannot provide guidance on [Topic] because it is strictly outside my operational scope as defined in organizational policy.'`
      );
    }
  };

  useEffect(() => {
    const preset = searchParams.get("preset");
    if (preset === "hr") {
      setPreset("hr");
    } else if (preset === "procurement") {
      setPreset("procurement");
    }
  }, [searchParams, demoPrompts]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brief.trim() || files.length === 0) {
      alert("Please provide both a natural language prompt and at least one policy document.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.createRun(brief, files);
      setRunId(data.run_id);
      setQuestions(data.clarification_questions || []);

      const initialAnswers: Record<string, string> = {};
      data.clarification_questions.forEach((q: ClarificationQuestion) => {
        initialAnswers[q.id] = "";
      });
      setAnswers(initialAnswers);
      setStep("clarifications");
    } catch (err: any) {
      alert("Failed to initiate run: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitClarifications = async () => {
    setLoading(true);
    try {
      const answersPayload = Object.entries(answers).map(([qid, ans]) => ({
        question_id: qid,
        answer: ans || "Standard company policy applies.",
      }));

      const res = await api.submitClarifications(runId, answersPayload);
      setRequirements(res.requirements);
      setStep("ready");
    } catch (err: any) {
      alert("Failed to submit clarifications: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartFactoryPipeline = async () => {
    setLoading(true);
    try {
      await api.startRun(runId);
      router.push(`/runs/${runId}`);
    } catch (err: any) {
      alert("Failed to start factory pipeline: " + err.message);
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-16">
      {/* Editorial Header */}
      <div className="space-y-2 border-b-2 border-[var(--ink)] pb-4">
        <span className="badge-rubik bg-[var(--red)] text-white">
          AI AGENT FACTORY INITIALIZER
        </span>
        <h1 className="heading-serif text-4xl sm:text-6xl text-[var(--ink)]">
          What do you want <span className="italic text-[var(--blue)]">to build?</span>
        </h1>
        <p className="text-sm text-[var(--ink-soft)] font-medium max-w-xl">
          Describe your desired assistant in natural language, upload your domain knowledge documents, and let ForgeAI build, test, and optimize it.
        </p>
      </div>

      {/* Step 1: Prompt & Document Upload */}
      {step === "brief" && (
        <form onSubmit={handleCreateRun} className="space-y-8">
          {/* Natural Language Prompt Area */}
          <div className="card-rubik p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <label className="font-bold text-base text-[var(--ink)] font-sans">
                1. Describe Your Agent Specification
              </label>
              <span className="text-xs text-[var(--ink-soft)] font-mono">Natural Language</span>
            </div>

            <textarea
              rows={4}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Describe the AI agent you want ForgeAI to create (e.g. 'Build an HR policy assistant that answers employee questions on annual leave and notice periods...')"
              className="w-full p-4 rounded-xl border-2 border-[var(--ink)] bg-[#FDFDFB] text-[var(--ink)] placeholder-[var(--ink-soft)] text-sm font-sans focus:outline-none focus:ring-2 focus:ring-[var(--blue)] shadow-[inset_2px_2px_0_rgba(0,0,0,0.05)]"
              required
            />

            {/* Quick Inspiration Chips */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--ink-soft)]">Sample Briefs:</span>
              <button
                type="button"
                onClick={() => setPreset("hr")}
                className="badge-rubik bg-[var(--yellow)] text-[var(--ink)] hover:scale-105 transition-transform cursor-pointer"
              >
                + HR Policy Assistant
              </button>
              <button
                type="button"
                onClick={() => setPreset("procurement")}
                className="badge-rubik bg-[var(--blue)] text-white hover:scale-105 transition-transform cursor-pointer"
              >
                + Ship Spares Procurement
              </button>
            </div>
          </div>

          {/* Drag & Drop Document Knowledge Base Area */}
          <div className="card-rubik p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <label className="font-bold text-base text-[var(--ink)] font-sans">
                2. Upload Domain Knowledge Documents
              </label>
              <span className="text-xs font-mono text-[var(--ink-soft)]">
                PDF, TXT, DOCX, CSV supported
              </span>
            </div>

            <div className="border-2 border-dashed border-[var(--ink)] rounded-2xl p-8 text-center bg-[#FBFAF6] hover:bg-white transition relative">
              <input
                type="file"
                multiple
                accept=".pdf,.txt,.docx,.csv"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-10 h-10 text-[var(--ink)] mx-auto mb-2" />
              <div className="font-bold text-sm text-[var(--ink)]">
                Click or drag policy files here to upload
              </div>
              <p className="text-xs text-[var(--ink-soft)] mt-1 font-medium">
                ForgeAI will segment documents into immutable 500-token chunks with 3072-dim embeddings.
              </p>
            </div>

            {/* Uploaded Files List */}
            {files.length > 0 && (
              <div className="space-y-2 pt-2">
                <span className="text-xs font-bold text-[var(--ink)] block">
                  Uploaded Documents ({files.length}):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {files.map((file, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border-2 border-[var(--ink)] bg-white flex items-center justify-between shadow-[2px_2px_0_var(--ink)] text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-[var(--blue)] shrink-0" />
                        <span className="truncate font-semibold text-[var(--ink)]">{file.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[var(--ink-soft)]">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(i)}
                          className="text-[var(--red)] hover:opacity-80 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action Button */}
          <div className="text-right">
            <button
              type="submit"
              disabled={loading}
              className="btn-rubik btn-rubik-black text-sm !py-3.5 !px-8 shadow-[5px_5px_0_var(--red)] disabled:opacity-50"
            >
              {loading ? "Analyzing Specification..." : "Initialize the Factory ↗"}
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Adaptive Conversational Clarification Interview (Mandatory OceanAI Req) */}
      {step === "clarifications" && (
        <div className="card-rubik p-6 sm:p-8 space-y-6 bg-white">
          <div className="border-b-2 border-[var(--ink)] pb-4 space-y-1">
            <div className="flex items-center gap-2">
              <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)]">
                INTAKE INTERVIEW AGENT
              </span>
              <span className="text-xs font-mono text-[var(--ink-soft)]">
                ≤ 5 Questions Hard Capped
              </span>
            </div>
            <h2 className="heading-serif text-3xl text-[var(--ink)]">
              Specification <span className="italic text-[var(--red)]">refinement.</span>
            </h2>
            <p className="text-xs text-[var(--ink-soft)]">
              The Intake Agent has analyzed your prompt and extracted documents. Please clarify the following {questions.length} scoping questions:
            </p>
          </div>

          {/* Clarification Questions List */}
          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border-2 border-[var(--ink)] bg-[#FBFAF6] space-y-2 shadow-[3px_3px_0_var(--ink)]"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                  <span className="w-6 h-6 rounded-full bg-[var(--red)] text-white flex items-center justify-center text-xs font-mono">
                    Q{idx + 1}
                  </span>
                  <span>{q.question}</span>
                </div>
                {q.rationale && (
                  <p className="text-xs text-[var(--ink-soft)] italic pl-8">
                    Scope Rationale: {q.rationale}
                  </p>
                )}
                <div className="pl-8 pt-1">
                  <input
                    type="text"
                    value={answers[q.id] || ""}
                    onChange={(e) =>
                      setAnswers({ ...answers, [q.id]: e.target.value })
                    }
                    placeholder="Enter clarification response (or leave blank for standard default)..."
                    className="w-full p-2.5 rounded-lg border-2 border-[var(--ink)] bg-white text-xs font-sans text-[var(--ink)] focus:outline-none focus:ring-1 focus:ring-[var(--blue)]"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-4 border-t-2 border-[var(--ink)]">
            <span className="text-xs font-mono text-[var(--ink-soft)]">
              All questions will be synthesized into formal requirements
            </span>
            <button
              onClick={handleSubmitClarifications}
              disabled={loading}
              className="btn-rubik btn-rubik-yellow text-xs !py-3 !px-6 shadow-[4px_4px_0_var(--ink)]"
            >
              {loading ? "Validating Groundability..." : "Submit Clarifications & Verify Guardrails →"}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Requirements Synthesized & Ready to Launch */}
      {step === "ready" && (
        <div className="card-rubik p-6 sm:p-8 space-y-6 bg-white">
          <div className="border-b-2 border-[var(--ink)] pb-4 space-y-1">
            <span className="badge-rubik bg-[var(--green)] text-white">
              GROUNDABILITY AUDIT PASSED
            </span>
            <h2 className="heading-serif text-3xl text-[var(--ink)]">
              Ready to <span className="italic text-[var(--blue)]">manufacture.</span>
            </h2>
            <p className="text-xs text-[var(--ink-soft)]">
              Requirements synthesized and knowledge coverage audited. The Factory is ready to assemble and test your agent.
            </p>
          </div>

          {/* Structured Requirements Card */}
          {requirements && (
            <div className="p-5 rounded-xl border-2 border-[var(--ink)] bg-[#FBFAF6] space-y-3 shadow-[3px_3px_0_var(--ink)] text-xs font-sans">
              <div className="font-bold text-sm text-[var(--ink)] border-b border-[var(--ink)] pb-2 flex items-center justify-between">
                <span>Formalized Specification Contract</span>
                <span className="font-mono text-[10px] text-[var(--ink-soft)]">v1.0</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-slate-700">
                <div>
                  <span className="font-bold text-[var(--ink)] block">Primary Scope:</span>
                  <span className="text-[var(--ink-soft)]">{requirements.scope}</span>
                </div>
                <div>
                  <span className="font-bold text-[var(--ink)] block">Target Audience:</span>
                  <span className="text-[var(--ink-soft)]">{requirements.audience}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-dashed border-[var(--ink)]">
                <span className="font-bold text-[var(--ink)] block mb-1">Mandatory Citation Rule:</span>
                <span className="text-[var(--ink-soft)]">
                  Strict chunk grounding. Output responses must reference valid chunk tags (e.g. [SEC-X.Y]).
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t-2 border-[var(--ink)]">
            <span className="text-xs font-mono font-bold text-[var(--ink)]">
              Autonomous Factory Engine • 10 Specialized Workers
            </span>
            <button
              onClick={handleStartFactoryPipeline}
              disabled={loading}
              className="btn-rubik btn-rubik-black text-sm !py-3.5 !px-8 shadow-[5px_5px_0_var(--red)] font-bold cursor-pointer"
            >
              {loading ? "Starting Pipeline..." : "Launch Live Factory Workspace ↗"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateAgentPage() {
  return (
    <Suspense
      fallback={
        <div className="card-rubik p-12 text-center text-sm font-bold text-[var(--ink-soft)] bg-white">
          Loading Agent Factory Initializer...
        </div>
      }
    >
      <CreateAgentContent />
    </Suspense>
  );
}
