"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "../../lib/api";
import { Bot, ArrowRight, Layers, FileCode, Clock, PlusCircle, Trash2 } from "lucide-react";

export default function AgentsDirectoryPage() {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.listAgents();
        setAgents(data || []);
      } catch (e) {
        console.error("Failed to load agents:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleDeleteAgent = async (agentId: string) => {
    if (!confirm(`Are you sure you want to delete agent ${agentId}?`)) {
      return;
    }
    try {
      await api.deleteAgent(agentId);
      setAgents((prev) => prev.filter((a) => a.agent_id !== agentId));
    } catch (e: any) {
      alert("Failed to delete agent: " + e.message);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
        <div>
          <span className="badge-rubik bg-[var(--blue)] text-white mb-1">
            SHIPPED REPOSITORY
          </span>
          <h1 className="heading-serif text-4xl sm:text-5xl text-[var(--ink)]">
            My <span className="italic text-[var(--red)]">Agents.</span>
          </h1>
          <p className="text-xs text-[var(--ink-soft)] font-medium mt-1 max-w-xl">
            Declarative, immutable agent definitions synthesized and certified by ForgeAI. Each definition runs seamlessly on the generic runtime.
          </p>
        </div>

        <Link
          href="/create"
          className="btn-rubik btn-rubik-black text-xs !py-2.5 !px-5 shadow-[4px_4px_0_var(--red)]"
        >
          <PlusCircle className="w-4 h-4" />
          Build New Agent
        </Link>
      </div>

      {loading ? (
        <div className="card-rubik p-12 text-center text-sm font-bold text-[var(--ink-soft)] bg-white">
          Loading certified agent definitions...
        </div>
      ) : agents.length === 0 ? (
        <div className="card-rubik p-12 text-center bg-white space-y-4">
          <p className="text-sm text-[var(--ink-soft)] font-medium">No agents manufactured yet.</p>
          <Link
            href="/create"
            className="btn-rubik btn-rubik-yellow text-xs !py-3 !px-6 shadow-[3px_3px_0_var(--ink)]"
          >
            Launch Your First Factory Run →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <div
              key={agent.agent_id}
              className="card-rubik card-rubik-hover p-6 flex flex-col justify-between space-y-5 bg-white"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="badge-rubik bg-[var(--green)] text-white text-[10px]">
                    v{agent.version} CERTIFIED
                  </span>
                  <span className="font-mono text-[10px] text-[var(--ink-soft)] font-bold">
                    {agent.agent_id}
                  </span>
                </div>

                <h3 className="heading-serif text-3xl text-[var(--ink)] leading-tight">
                  {agent.name}
                </h3>

                <p className="text-xs text-[var(--ink-soft)] line-clamp-2 leading-relaxed">
                  {agent.description || "Evidence-grounded assistant for domain policy questions."}
                </p>

                {/* Metadata Pills */}
                <div className="pt-2 flex flex-wrap gap-1.5 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded border border-[var(--ink)] bg-[#F5F5F3] font-bold text-[var(--ink)]">
                    Model: {typeof agent.model === "object" && agent.model !== null ? agent.model.model_id : (agent.model || "gemini-3.5-flash-lite")}
                  </span>
                  <span className="px-2 py-0.5 rounded border border-[var(--ink)] bg-[var(--yellow)] font-bold text-[var(--ink)]">
                    Threshold: {agent.similarity_threshold ?? 0.55}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t-2 border-dashed border-[var(--ink)] flex items-center justify-between">
                <div className="text-[10px] font-mono font-bold text-[var(--ink)]">
                  {agent.tools?.length || 0} Tools Enabled
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDeleteAgent(agent.agent_id)}
                    title={`Delete Agent ${agent.agent_id}`}
                    className="p-1.5 rounded-lg border-2 border-[var(--ink)] bg-white text-[var(--red)] hover:bg-[#FFF5F5] shadow-[2px_2px_0_var(--ink)] transition-all cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <Link
                    href={`/agents/${agent.agent_id}`}
                    className="btn-rubik btn-rubik-black text-xs !py-2 !px-4 shadow-[3px_3px_0_var(--ink)]"
                  >
                    Playground →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
