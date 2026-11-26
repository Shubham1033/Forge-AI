"use client";

import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { Settings, Shield, Cpu, Layers, CheckCircle2, Lock } from "lucide-react";

export default function SettingsPage() {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await api.getHealth();
        setHealth(data);
      } catch (e) {
        console.error("Failed to load health:", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div className="border-b-2 border-[var(--ink)] pb-4 space-y-1">
        <span className="badge-rubik bg-[var(--yellow)] text-[var(--ink)]">
          FACTORY INFRASTRUCTURE
        </span>
        <h1 className="heading-serif text-4xl sm:text-5xl text-[var(--ink)]">
          System <span className="italic text-[var(--blue)]">Settings.</span>
        </h1>
        <p className="text-xs text-[var(--ink-soft)] font-medium max-w-xl">
          Server-side AI configuration, active model parameters, and allowlisted tool descriptors.
        </p>
      </div>

      {/* AI Model Config */}
      <div className="card-rubik p-6 sm:p-8 space-y-4 bg-white">
        <h2 className="heading-serif text-2xl text-[var(--ink)] flex items-center gap-2">
          <Cpu className="w-5 h-5 text-[var(--blue)]" />
          Google Gemini Configuration
        </h2>

        <div className="space-y-3 text-xs font-sans">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5F5F3] border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
            <span className="font-bold text-[var(--ink)]">Gemini API Key Security:</span>
            <span className="badge-rubik bg-[var(--green)] text-white text-[10px]">
              <Lock className="w-3 h-3" />
              SERVER-SIDE ONLY (NEVER EXPOSED TO BROWSER)
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5F5F3] border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
            <span className="font-bold text-[var(--ink)]">Active Generation Model:</span>
            <span className="font-mono font-bold text-[var(--blue)] text-sm">
              gemini-3.5-flash-lite
            </span>
          </div>

          <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F5F5F3] border-2 border-[var(--ink)] shadow-[2px_2px_0_var(--ink)]">
            <span className="font-bold text-[var(--ink)]">Dense Embedding Model:</span>
            <span className="font-mono font-bold text-[var(--ink)] text-sm">
              gemini-embedding-001 (3072-dimensional)
            </span>
          </div>
        </div>
      </div>

      {/* Tool Registry */}
      <div className="card-rubik p-6 sm:p-8 space-y-4 bg-white">
        <h2 className="heading-serif text-2xl text-[var(--ink)] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[var(--green)]" />
          Allowlisted Tool Capabilities
        </h2>

        <div className="space-y-2.5 text-xs font-sans">
          {[
            {
              name: "csv_lookup",
              desc: "Sandboxed SQL/Pandas querying against uploaded structured CSV catalogues.",
            },
            {
              name: "calculator",
              desc: "Deterministic arithmetic evaluation for pricing and currency calculations.",
            },
            {
              name: "current_date",
              desc: "System clock querying for date-relative leave calculations and lead times.",
            },
            {
              name: "weather_api",
              desc: "Mock port and sea-route weather forecasting service.",
            },
          ].map((tool) => (
            <div
              key={tool.name}
              className="p-3.5 rounded-xl bg-[#F5F5F3] border-2 border-[var(--ink)] flex items-center justify-between shadow-[2px_2px_0_var(--ink)]"
            >
              <div>
                <span className="font-mono font-bold text-[var(--ink)] text-sm block">
                  ⚡ {tool.name}
                </span>
                <span className="text-[11px] text-[var(--ink-soft)] mt-0.5 block">{tool.desc}</span>
              </div>
              <span className="badge-rubik bg-[var(--green)] text-white text-[9px]">
                SANDBOXED
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
