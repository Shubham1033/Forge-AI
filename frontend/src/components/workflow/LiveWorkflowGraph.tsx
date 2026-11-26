"use client";

import React, { useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  Node,
  Edge,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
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
  Clock,
  Loader2,
} from "lucide-react";

export interface WorkerNodeData {
  label: string;
  role: string;
  workerId: string;
  color: string;
  textDark?: boolean;
  status: "idle" | "queued" | "running" | "completed" | "failed";
  metric?: string;
}

// Custom Neo-Brutalist Rubik Worker Node
function RubikWorkerNode({ data, selected }: { data: WorkerNodeData; selected?: boolean }) {
  const isRunning = data.status === "running";
  const isCompleted = data.status === "completed";
  const isFailed = data.status === "failed";

  return (
    <div
      className={`relative w-60 rounded-2xl border-2 border-[var(--ink)] bg-white transition-all duration-200 select-none cursor-pointer ${
        selected
          ? "shadow-[8px_8px_0_var(--ink)] -translate-x-1 -translate-y-1 ring-2 ring-[var(--blue)]"
          : "shadow-[4px_4px_0_var(--ink)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--ink)]"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-[var(--ink)] !w-2.5 !h-2.5 !border-2 !border-white"
      />

      {/* Header Band with Signature Rubik Color */}
      <div
        className="px-3.5 py-2 border-b-2 border-[var(--ink)] rounded-t-[14px] flex items-center justify-between"
        style={{
          backgroundColor: data.color,
          color: data.textDark ? "var(--ink)" : "#FFFFFF",
        }}
      >
        <span className="font-bold text-xs uppercase font-mono tracking-wider truncate max-w-[140px]">
          {data.label}
        </span>

        {/* State Badge */}
        {isRunning ? (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[var(--ink)] border border-[var(--ink)] animate-pulse shadow-[1px_1px_0_var(--ink)]">
            <Loader2 className="w-2.5 h-2.5 animate-spin" />
            <span>RUN</span>
          </span>
        ) : isCompleted ? (
          <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[var(--ink)] border border-[var(--ink)] shadow-[1px_1px_0_var(--ink)]">
            <CheckCircle2 className="w-2.5 h-2.5 text-[var(--green)]" />
            <span>DONE</span>
          </span>
        ) : isFailed ? (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[var(--red)] border border-[var(--ink)]">
            FAIL
          </span>
        ) : (
          <span className="text-[10px] font-bold uppercase font-mono opacity-80">
            {data.status}
          </span>
        )}
      </div>

      {/* Node Body */}
      <div className="p-3 bg-white rounded-b-[14px] space-y-1.5 text-[var(--ink)]">
        <p className="text-xs text-[var(--ink-soft)] font-medium line-clamp-1">
          {data.role}
        </p>

        {data.metric && (
          <div className="pt-1.5 border-t border-slate-200 flex items-center justify-between text-[11px] font-mono">
            <span className="font-bold text-[var(--ink)] truncate">{data.metric}</span>
            <span className="text-[10px] text-[var(--ink-soft)] font-sans">Inspect →</span>
          </div>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-[var(--ink)] !w-2.5 !h-2.5 !border-2 !border-white"
      />
    </div>
  );
}

const nodeTypes = {
  rubikWorker: RubikWorkerNode,
};

interface LiveWorkflowGraphProps {
  currentStage: string;
  isCompleted?: boolean;
  score?: number | null;
  runData?: any;
  onSelectWorker?: (workerId: string) => void;
  selectedWorkerId?: string | null;
}

export default function LiveWorkflowGraph({
  currentStage,
  isCompleted = false,
  score,
  runData,
  onSelectWorker,
  selectedWorkerId,
}: LiveWorkflowGraphProps) {
  const getStageStatus = (stageKey: string): "idle" | "running" | "completed" | "failed" => {
    if (isCompleted) return "completed";

    const stageOrder = [
      "intake",
      "ingestion",
      "groundability",
      "architect",
      "tools",
      "eval_gen",
      "judge",
      "critic",
      "optimizer",
      "deployment",
    ];

    const currentMap: Record<string, string> = {
      intake: "intake",
      ingestion: "ingestion",
      groundability: "groundability",
      agent_generation: "architect",
      eval_generation: "eval_gen",
      optimization: "optimizer",
      reporting: "deployment",
    };

    const activeKey = currentMap[currentStage] || "ingestion";
    const currentIndex = stageOrder.indexOf(activeKey);
    const targetIndex = stageOrder.indexOf(stageKey);

    if (targetIndex < currentIndex) return "completed";
    if (targetIndex === currentIndex) return "running";
    return "idle";
  };

  const nodes: Node[] = useMemo(() => {
    // 10 Conceptual Workers aligned with PDF specification colors
    const rawNodes = [
      {
        id: "intake",
        label: "Intake Agent",
        role: "Scoping interview (≤5 questions)",
        color: "var(--red)",
        x: 120,
        y: 20,
        metric: runData?.clarifications?.length ? `${runData.clarifications.length} scoping Qs` : "Interactive",
      },
      {
        id: "ingestion",
        label: "Document Processor",
        role: "Vector chunking & embedding",
        color: "var(--yellow)",
        textDark: true,
        x: 420,
        y: 20,
        metric: runData?.document_count ? `${runData.document_count} chunks indexed` : "Vector Indexing",
      },
      {
        id: "groundability",
        label: "Groundability Guard",
        role: "Knowledge coverage audit",
        color: "var(--orange)",
        x: 270,
        y: 130,
        metric: "Coverage Audit",
      },
      {
        id: "architect",
        label: "Agent Architect",
        role: "System prompt synthesis",
        color: "var(--blue)",
        x: 120,
        y: 240,
        metric: "Gemini 3.5 Flash Lite",
      },
      {
        id: "tools",
        label: "Tool Selector",
        role: "Allowlisted capabilities",
        color: "var(--green)",
        x: 420,
        y: 240,
        metric: "csv_lookup, calculator",
      },
      {
        id: "eval_gen",
        label: "Evaluation Generator",
        role: "20+ test cases synthesis",
        color: "var(--blue)",
        x: 270,
        y: 350,
        metric: "20+ Multi-Category Cases",
      },
      {
        id: "judge",
        label: "QA Judge",
        role: "40/30/20/10 rubric scoring",
        color: "var(--yellow)",
        textDark: true,
        x: 270,
        y: 460,
        metric: "Hybrid 4-Metric Rubric",
      },
      {
        id: "critic",
        label: "Critic Agent",
        role: "Root-cause diagnosis",
        color: "var(--orange)",
        x: 120,
        y: 570,
        metric: "Failure Taxonomies",
      },
      {
        id: "optimizer",
        label: "Targeted Optimizer",
        role: "Bounded tuning (≤3 loops)",
        color: "var(--red)",
        x: 420,
        y: 570,
        metric: "Patches Threshold & Rules",
      },
      {
        id: "deployment",
        label: "Shipped Agent",
        role: "Production runtime with citations",
        color: "var(--green)",
        x: 270,
        y: 680,
        metric: score !== undefined && score !== null ? `Final Score: ${score}%` : "Playground Ready",
      },
    ];

    return rawNodes.map((n) => ({
      id: n.id,
      type: "rubikWorker",
      position: { x: n.x, y: n.y },
      selected: selectedWorkerId === n.id,
      data: {
        workerId: n.id,
        label: n.label,
        role: n.role,
        color: n.color,
        textDark: n.textDark,
        status: getStageStatus(n.id),
        metric: n.metric,
      },
    }));
  }, [currentStage, isCompleted, score, runData, selectedWorkerId]);

  const edges: Edge[] = useMemo(() => {
    return [
      { id: "e-intake-guard", source: "intake", target: "groundability", animated: true },
      { id: "e-doc-guard", source: "ingestion", target: "groundability", animated: true },
      { id: "e-guard-arch", source: "groundability", target: "architect", animated: true },
      { id: "e-guard-tools", source: "groundability", target: "tools", animated: true },
      { id: "e-arch-eval", source: "architect", target: "eval_gen", animated: true },
      { id: "e-tools-eval", source: "tools", target: "eval_gen", animated: true },
      { id: "e-eval-judge", source: "eval_gen", target: "judge", animated: true },
      { id: "e-judge-critic", source: "judge", target: "critic", animated: true },
      { id: "e-critic-opt", source: "critic", target: "optimizer", animated: true },
      { id: "e-opt-judge", source: "optimizer", target: "judge", animated: true, type: "smoothstep" },
      { id: "e-judge-deploy", source: "judge", target: "deployment", animated: true },
    ].map((e) => ({
      ...e,
      style: { stroke: "#141414", strokeWidth: 2.5 },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: "#141414",
        width: 16,
        height: 16,
      },
    }));
  }, []);

  return (
    <div className="card-rubik overflow-hidden w-full h-[620px] relative bg-[#FBFAF6]">
      {/* Top Banner */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 border-[var(--ink)] bg-white text-xs font-bold text-[var(--ink)] shadow-[3px_3px_0_var(--ink)]">
        <span className="w-2.5 h-2.5 rounded-full bg-[var(--green)] animate-pulse" />
        <span>Live Multi-Agent Workflow Canvas</span>
        <span className="text-[var(--ink-soft)] text-[10px] font-mono">(@xyflow)</span>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => {
          if (onSelectWorker) onSelectWorker(node.id);
        }}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        minZoom={0.5}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#141414" gap={28} size={1} />
        <Controls className="!bg-white !border-2 !border-[var(--ink)] !shadow-[3px_3px_0_var(--ink)] !rounded-xl" />
      </ReactFlow>
    </div>
  );
}
