"use client";

import { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "../../../lib/api";
import LiveWorkflowGraph from "../../../components/workflow/LiveWorkflowGraph";
import WorkerInspector from "../../../components/workflow/WorkerInspector";
import AgentAssemblyCube from "../../../components/assembly/AgentAssemblyCube";
import {
  Activity,
  CheckCircle2,
  Clock,
  AlertCircle,
  Bot,
  FileCheck,
  TrendingUp,
  Download,
  Terminal,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Filter,
  Search,
} from "lucide-react";

interface SSEEvent {
  run_id: string;
  stage: string;
  event_type: string;
  level: string;
  message: string;
  payload: any;
  timestamp: string;
}

export default function RunLivePage() {
  const { runId } = useParams() as { runId: string };
  const [events, setEvents] = useState<SSEEvent[]>([]);
  const [runInfo, setRunInfo] = useState<any>(null);
  const [agentData, setAgentData] = useState<any>(null);
  const [currentStage, setCurrentStage] = useState<string>("ingestion");
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [score, setScore] = useState<number | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [logFilter, setLogFilter] = useState<string>("all");
  const [logSearch, setLogSearch] = useState<string>("");
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!runId || runId === "undefined") return;
    let es: EventSource | null = null;

    async function init() {
      try {
        const info = await api.getRun(runId);
        setRunInfo(info);
        if (info.current_stage) setCurrentStage(info.current_stage);
        if (info.status === "completed") {
          setIsCompleted(true);
          setScore(info.score);
        }
        if (info.agent_id) {
          try {
            const agent = await api.getAgent(info.agent_id);
            setAgentData(agent);
          } catch (err) {
            console.error("Failed to load agent:", err);
          }
        }
      } catch (e) {
        console.error("Failed to load run info:", e);
      }

      es = new EventSource(api.getEventsUrl(runId));

      es.onmessage = (e) => {
        try {
          const event: SSEEvent = JSON.parse(e.data);
          setEvents((prev) => [...prev, event]);

          if (event.stage) setCurrentStage(event.stage);

          if (event.payload?.final_score !== undefined) {
            setScore(event.payload.final_score);
          } else if (event.payload?.score_after !== undefined) {
            setScore(event.payload.score_after);
          }

          if (event.event_type === "run.completed" || event.event_type === "run.failed") {
            setIsCompleted(true);
            if (es) es.close();
            api.getRun(runId).then((r) => {
              setRunInfo(r);
              if (r.agent_id) {
                api.getAgent(r.agent_id).then(setAgentData).catch(console.error);
              }
            });
          }
        } catch (err) {
          console.error("SSE parse error:", err);
        }
      };

      es.onerror = () => {
        if (es) es.close();
        api.getRun(runId).then((r) => {
          setRunInfo(r);
          if (r.status === "completed") {
            setIsCompleted(true);
            setScore(r.score);
            if (r.agent_id) {
              api.getAgent(r.agent_id).then(setAgentData).catch(console.error);
            }
          }
        });
      };
    }

    init();

    return () => {
      if (es) es.close();
    };
  }, [runId]);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events]);

  const filteredEvents = events.filter((ev) => {
    if (logFilter !== "all" && ev.level.toLowerCase() !== logFilter.toLowerCase()) {
      return false;
    }
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase();
      return (
        ev.message.toLowerCase().includes(q) ||
        ev.stage.toLowerCase().includes(q) ||
        ev.event_type.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (!runId || runId === "undefined") {
    return (
      <div className="card-rubik p-12 text-center text-[var(--ink-soft)] text-sm font-bold bg-white">
        Invalid run ID specified. Please select a valid run from the{" "}
        <Link href="/" className="text-[var(--blue)] underline">
          Factory Overview
        </Link>.
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-16">
      {/* Editorial Header Card */}
      <div className="card-rubik p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`badge-rubik ${
                isCompleted
                  ? "bg-[var(--green)] text-white"
                  : "bg-[var(--yellow)] text-[var(--ink)] animate-pulse"
              }`}
            >
              {isCompleted ? "FACTORY COMPLETE" : "SYNTHESIS ACTIVE"}
            </span>
            <span className="font-mono text-xs text-[var(--ink-soft)]">ID: {runId}</span>
          </div>

          <h1 className="heading-serif text-3xl sm:text-4xl text-[var(--ink)]">
            Factory Run: <span className="italic text-[var(--blue)]">{runInfo?.agent_name || "Agent Factory"}</span>
          </h1>
          <p className="text-xs text-[var(--ink-soft)] font-medium max-w-2xl line-clamp-1">
            {runInfo?.brief || "Autonomous agent synthesis, evaluation, and calibration pipeline"}
          </p>
        </div>

        {/* Live Score Badge & Links */}
        <div className="flex flex-wrap items-center gap-3">
          {score !== null && (
            <div className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[#FBFAF6] shadow-[3px_3px_0_var(--ink)] text-center min-w-[110px]">
              <span className="text-[10px] text-[var(--ink-soft)] font-bold block uppercase font-mono">
                Final Score
              </span>
              <span className="font-serif text-3xl font-bold text-[var(--ink)]">{score}%</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <Link
              href={`/evaluations/${runId}`}
              className="btn-rubik btn-rubik-white text-xs !py-2.5 !px-4 shadow-[3px_3px_0_var(--ink)]"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--blue)]" />
              Eval Arena
            </Link>

            {runInfo?.agent_id && (
              <Link
                href={`/agents/${runInfo.agent_id}`}
                className="btn-rubik btn-rubik-black text-xs !py-2.5 !px-4 shadow-[3px_3px_0_var(--red)]"
              >
                <Bot className="w-4 h-4" />
                Playground →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Multi-Agent Live Workflow Canvas */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[var(--red)]" />
            <h2 className="heading-serif text-2xl text-[var(--ink)]">
              Interactive Workflow <span className="italic text-[var(--blue)]">Canvas.</span>
            </h2>
          </div>
          <span className="text-xs font-mono text-[var(--ink-soft)]">
            Click any worker card to inspect technical payloads
          </span>
        </div>

        <LiveWorkflowGraph
          currentStage={currentStage}
          isCompleted={isCompleted}
          score={score}
          runData={runInfo}
          onSelectWorker={(workerId) => setSelectedWorkerId(workerId)}
          selectedWorkerId={selectedWorkerId}
        />
      </div>

      {/* Worker Inspector Slide-over */}
      <WorkerInspector
        workerId={selectedWorkerId}
        onClose={() => setSelectedWorkerId(null)}
        runData={runInfo}
        agentData={agentData}
      />

      {/* Synthesized Agent Assembly Matrix */}
      <AgentAssemblyCube agent={agentData} />

      {/* Critic-Optimizer Iteration History Card */}
      {runInfo?.optimization_history?.length > 0 && (
        <div className="card-rubik p-6 sm:p-8 space-y-4 bg-white">
          <div className="flex items-center justify-between border-b-2 border-[var(--ink)] pb-3">
            <div className="flex items-center gap-2">
              <span className="badge-rubik bg-[var(--orange)] text-white">OPTIMIZER HISTORY</span>
              <h3 className="heading-serif text-2xl text-[var(--ink)]">
                Critic-Optimizer <span className="italic text-[var(--red)]">Loops.</span>
              </h3>
            </div>
            <span className="text-xs font-mono font-bold text-[var(--ink)]">
              {runInfo.optimization_history.length} / 3 Iterations Executed
            </span>
          </div>

          <div className="space-y-3">
            {runInfo.optimization_history.map((opt: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-xl border-2 border-[var(--ink)] bg-[#FBFAF6] space-y-2 text-xs shadow-[3px_3px_0_var(--ink)] font-sans"
              >
                <div className="flex items-center justify-between font-mono">
                  <span className="font-bold text-[var(--blue)] text-sm">
                    Loop {idx + 1}: Version {opt.iteration} → Version {opt.iteration + 1}
                  </span>
                  <span className="font-bold text-[var(--green)] text-sm font-serif">
                    Score: {opt.score_before}% → {opt.score_after}%
                  </span>
                </div>
                <div className="text-[var(--ink)]">
                  <span className="text-[var(--ink-soft)] uppercase text-[10px] block font-mono font-bold">
                    Root Cause Diagnosis:
                  </span>
                  {opt.root_cause}
                </div>
                <div className="p-2.5 rounded-lg border border-[var(--ink)] bg-white font-mono text-[11px] text-[var(--ink)]">
                  <span className="text-[var(--red)] font-bold">Targeted Patch:</span>{" "}
                  {opt.patch_description || "Calibrated retrieval threshold & prompt grounding rules."}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Event Terminal Console */}
      <div className="card-rubik overflow-hidden bg-[var(--ink)] text-white shadow-[6px_6px_0_var(--ink)]">
        {/* Console Toolbar */}
        <div className="p-4 bg-[#1e1e1e] border-b-2 border-black flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <Terminal className="w-4 h-4 text-[var(--yellow)]" />
            <span className="font-bold">Live Execution Trace</span>
            <span className="text-slate-400">({filteredEvents.length} events logged)</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search trace..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="pl-8 pr-3 py-1 bg-black border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-[var(--yellow)] w-36 sm:w-48"
              />
            </div>

            <div className="flex items-center gap-1 text-[10px] font-mono">
              {["all", "info", "warning", "error"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLogFilter(lvl)}
                  className={`px-2 py-1 rounded uppercase font-bold cursor-pointer ${
                    logFilter === lvl
                      ? "bg-[var(--yellow)] text-[var(--ink)]"
                      : "bg-black text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Console Stream Body */}
        <div className="p-4 font-mono text-xs max-h-72 overflow-y-auto space-y-2 bg-[#141414]">
          {filteredEvents.length === 0 ? (
            <div className="text-slate-500 italic py-4 text-center">
              Awaiting worker event stream...
            </div>
          ) : (
            filteredEvents.map((e, idx) => (
              <div key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <span className="text-slate-500 text-[10px] whitespace-nowrap pt-0.5">
                  {new Date(e.timestamp).toLocaleTimeString()}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase select-none ${
                    e.level === "ERROR"
                      ? "bg-[var(--red)] text-white"
                      : e.level === "WARNING"
                      ? "bg-[var(--orange)] text-white"
                      : "bg-[#222] text-[var(--yellow)]"
                  }`}
                >
                  {e.stage}
                </span>
                <span className="text-slate-200 flex-1 break-words">{e.message}</span>
              </div>
            ))
          )}
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
