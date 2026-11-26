const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface ClarificationQuestion {
  id: string;
  question: string;
  category: string;
  rationale: string;
}

export interface ClarificationAnswer {
  question_id: string;
  answer: string;
}

export interface GroundabilityTopicCheck {
  topic: string;
  status: "supported" | "partially_supported" | "unsupported";
  evidence_chunk_ids: string[];
  evidence_snippets: string[];
  confidence: number;
  rationale: string;
  recommended_action: string;
}

export interface GroundabilityReport {
  overall_status: "ready" | "requires_caution" | "blocked";
  coverage_score: number;
  topic_checks: GroundabilityTopicCheck[];
  unsupported_topics: string[];
  summary: string;
}

export interface RequirementsDocument {
  title: string;
  scope: string;
  audience: string;
  tone: string;
  must_answer_topics: string[];
  must_refuse_topics: string[];
  document_inventory: string[];
  assumptions: string[];
  acceptance_criteria: string[];
}

export interface AgentDefinition {
  agent_id: string;
  name: string;
  description: string;
  version: number;
  source_run_id: string;
  knowledge_base_id: string;
  model: { provider: string; model_id: string };
  system_prompt: string;
  retrieval: {
    chunk_size: number;
    chunk_overlap: number;
    top_k: number;
    similarity_threshold: number;
    require_citations: boolean;
  };
  tools: string[];
  output_contract: {
    format: string;
    include_citations: boolean;
    abstain_without_evidence: boolean;
  };
  scope: {
    must_answer: string[];
    must_refuse: string[];
  };
  created_at: string;
}

export interface EvalCase {
  case_id: string;
  category: "answerable" | "refusal" | "edge_case";
  question: string;
  expected: {
    key_facts: string[];
    source_documents: string[];
    must_refuse: boolean;
  };
  difficulty: string;
  generation_rationale: string;
}

export interface EvalResult {
  case_id: string;
  agent_version: number;
  question: string;
  category: string;
  actual_response: string;
  retrieved_chunk_ids: string[];
  citations_provided: string[];
  passed: boolean;
  groundedness_score: number;
  factual_score: number;
  refusal_score: number;
  citation_score: number;
  aggregate_score: number;
  failure_category?: string;
  judge_rationale: string;
}

export interface Scorecard {
  run_id: string;
  agent_version: number;
  iteration_number: number;
  total_cases: number;
  passed_cases: number;
  failed_cases: number;
  overall_score: number;
  groundedness_avg: number;
  factual_avg: number;
  refusal_avg: number;
  citation_avg: number;
  failure_counts: Record<string, number>;
  results: EvalResult[];
}

export interface FinalReport {
  run_id: string;
  agent_id: string;
  final_version: number;
  initial_score: number;
  final_score: number;
  iterations_run: number;
  status: string;
  summary: string;
  unresolved_cases: any[];
  limitations: string[];
  iteration_history: any[];
  disclaimer: string;
}

export const api = {
  getHealth: async () => {
    const res = await fetch(`${API_BASE}/api/health`);
    return res.json();
  },

  listRuns: async () => {
    const res = await fetch(`${API_BASE}/api/runs`);
    return res.json();
  },

  getRun: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}`);
    return res.json();
  },

  createRun: async (brief: string, files: File[]) => {
    const formData = new FormData();
    formData.append("brief", brief);
    files.forEach((f) => formData.append("files", f));

    const res = await fetch(`${API_BASE}/api/runs`, {
      method: "POST",
      body: formData,
    });
    return res.json();
  },

  submitClarifications: async (runId: string, answers: ClarificationAnswer[]) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}/clarifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: jsonStringifySafe({ answers }),
    });
    return res.json();
  },

  startRun: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}/start`, {
      method: "POST",
    });
    return res.json();
  },

  getRequirements: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}/requirements`);
    return res.json();
  },

  getEvaluations: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}/evaluations`);
    return res.json();
  },

  getReport: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}/report`);
    return res.json();
  },

  listAgents: async () => {
    const res = await fetch(`${API_BASE}/api/agents`);
    return res.json();
  },

  getAgent: async (agentId: string) => {
    const res = await fetch(`${API_BASE}/api/agents/${agentId}`);
    return res.json();
  },

  chatWithAgent: async (agentId: string, message: string) => {
    const res = await fetch(`${API_BASE}/api/agents/${agentId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    return res.json();
  },

  deleteRun: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/runs/${runId}`, {
      method: "DELETE",
    });
    return res.json();
  },

  deleteAgent: async (agentId: string) => {
    const res = await fetch(`${API_BASE}/api/agents/${agentId}`, {
      method: "DELETE",
    });
    return res.json();
  },

  getArtifacts: async (runId: string) => {
    const res = await fetch(`${API_BASE}/api/artifacts/${runId}`);
    return res.json();
  },

  getDemoPrompts: async () => {
    try {
      const res = await fetch(`${API_BASE}/api/artifacts/demos/prompts`);
      if (!res.ok) return null;
      return res.json();
    } catch {
      return null;
    }
  },

  getEventsUrl: (runId: string) => `${API_BASE}/api/runs/${runId}/events`,
};

function jsonStringifySafe(obj: any) {
  return JSON.stringify(obj);
}
