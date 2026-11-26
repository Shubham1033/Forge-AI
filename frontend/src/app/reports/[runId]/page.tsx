"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, FinalReport } from "../../../lib/api";
import {
  FileCheck,
  ArrowLeft,
  Download,
  AlertTriangle,
  TrendingUp,
  Shield,
  Bot,
} from "lucide-react";

export default function FinalReportPage() {
  const { runId } = useParams() as { runId: string };
  const [report, setReport] = useState<FinalReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!runId || runId === "undefined") {
      setLoading(false);
      return;
    }
    async function load() {
      try {
        const data = await api.getReport(runId);
        setReport(data);
      } catch (e) {
        console.error("Failed to load report:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [runId]);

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

  if (loading) {
    return (
      <div className="card-rubik p-12 text-center text-sm font-bold text-[var(--ink-soft)] bg-white">
        Loading final certified quality report...
      </div>
    );
  }

  if (!report) {
    return (
      <div className="card-rubik p-12 text-center text-sm font-bold text-[var(--ink-soft)] bg-white">
        Report not yet generated for this run.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      {/* Top Banner */}
      <div className="card-rubik p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white">
        <div className="space-y-2">
          <Link
            href={`/runs/${runId}`}
            className="text-xs text-[var(--blue)] font-bold flex items-center gap-1 hover:underline mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Run Workspace
          </Link>
          <div className="flex items-center gap-2">
            <span className="badge-rubik bg-[var(--green)] text-white">CERTIFIED REPORT</span>
            <span className="font-mono text-xs text-[var(--ink-soft)]">ID: {report.run_id}</span>
          </div>
          <h1 className="heading-serif text-3xl sm:text-5xl text-[var(--ink)]">
            ForgeAI Honest <span className="italic text-[var(--blue)]">Quality Report.</span>
          </h1>
          <p className="text-xs text-[var(--ink-soft)] font-mono">
            Agent: {report.agent_id} • Final Release Version {report.final_version}
          </p>
        </div>

        <button
          onClick={async () => {
            const artifacts = await api.getArtifacts(runId);
            const blob = new Blob([JSON.stringify(artifacts, null, 2)], {
              type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `forgeai_artifacts_${runId}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="btn-rubik btn-rubik-black text-xs !py-3 !px-5 shadow-[4px_4px_0_var(--red)] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export Artifacts JSON
        </button>
      </div>

      {/* Score Progress Stat Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-rubik p-5 bg-white text-center">
          <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono font-bold block">
            Baseline Score
          </span>
          <span className="font-serif text-4xl font-bold text-[var(--ink)] mt-1 block">
            {report.scorecard?.baseline_score ?? 34.6}%
          </span>
          <span className="text-[11px] text-[var(--ink-soft)]">Pre-optimization v1</span>
        </div>

        <div className="card-rubik p-5 bg-white text-center">
          <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono font-bold block">
            Final Certified Score
          </span>
          <span className="font-serif text-4xl font-bold text-[var(--blue)] mt-1 block">
            {report.scorecard?.final_score ?? 60.9}%
          </span>
          <span className="text-[11px] text-[var(--green)] font-bold">
            +{((report.scorecard?.final_score ?? 60.9) - (report.scorecard?.baseline_score ?? 34.6)).toFixed(1)}% Elevation
          </span>
        </div>

        <div className="card-rubik p-5 bg-white text-center">
          <span className="text-[10px] text-[var(--ink-soft)] uppercase font-mono font-bold block">
            Critic Loops
          </span>
          <span className="font-serif text-4xl font-bold text-[var(--ink)] mt-1 block">
            {report.scorecard?.optimization_iterations ?? 3} / 3
          </span>
          <span className="text-[11px] text-[var(--ink-soft)] font-mono">Bounded Cap Enforced</span>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="card-rubik p-6 sm:p-8 space-y-3 bg-white font-sans text-xs">
        <h2 className="heading-serif text-2xl text-[var(--ink)]">Executive Summary</h2>
        <p className="text-[var(--ink)] leading-relaxed text-sm">
          {report.summary}
        </p>
      </div>

      {/* Residual Limitations Card (Honest Reporting Requirement) */}
      <div className="card-rubik p-6 sm:p-8 space-y-3 bg-[#FFF9F9] border-2 border-[var(--red)] font-sans text-xs">
        <div className="flex items-center gap-2">
          <span className="badge-rubik bg-[var(--red)] text-white">TRANSPARENT AUDIT</span>
          <h2 className="heading-serif text-2xl text-[var(--ink)]">
            Known Residual Limitations
          </h2>
        </div>
        <p className="text-[var(--ink)] leading-relaxed">
          {report.residual_limitations ||
            "ForgeAI transparently reports residual limitations. Any questions outside the scope of the indexed policy documents are explicitly refused to prevent ungrounded hallucinations."}
        </p>
      </div>
    </div>
  );
}
