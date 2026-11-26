from typing import List, Dict, Any, Optional, Literal
from pydantic import BaseModel, Field
from datetime import datetime

# ==========================================
# 1. INTAKE & REQUIREMENTS CONTRACTS
# ==========================================

class ClarificationQuestion(BaseModel):
    id: str = Field(description="Unique question identifier, e.g. 'q1'")
    question: str = Field(description="Targeted clarifying question")
    category: Literal["scope", "audience", "tone", "must_answer", "must_refuse", "tools"]
    rationale: str = Field(description="Why this question is necessary and not answered by documents")

class ClarificationAnswer(BaseModel):
    question_id: str
    answer: str

class RequirementsDocument(BaseModel):
    title: str = Field(description="Agent title")
    scope: str = Field(description="Operational boundaries of the agent")
    audience: str = Field(description="Intended users, e.g. shore employees")
    tone: str = Field(description="Tone of voice, e.g. professional, concise, empathetic")
    must_answer_topics: List[str] = Field(description="Topics the agent must confidently address")
    must_refuse_topics: List[str] = Field(description="Topics the agent must strictly abstain/refuse")
    document_inventory: List[str] = Field(description="Filenames used as context")
    assumptions: List[str] = Field(default_factory=list)
    unresolved_questions: List[str] = Field(default_factory=list)
    acceptance_criteria: List[str] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ==========================================
# 2. GROUNDABILITY CONTRACTS
# ==========================================

class GroundabilityTopicCheck(BaseModel):
    topic: str
    status: Literal["supported", "partially_supported", "unsupported"]
    evidence_chunk_ids: List[str] = Field(default_factory=list)
    evidence_snippets: List[str] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0)
    rationale: str
    recommended_action: Literal["allow", "narrow_scope", "request_more_documents", "configure_refusal"]

class GroundabilityReport(BaseModel):
    overall_status: Literal["ready", "requires_caution", "blocked"]
    coverage_score: float = Field(ge=0.0, le=100.0)
    topic_checks: List[GroundabilityTopicCheck]
    unsupported_topics: List[str] = Field(default_factory=list)
    summary: str
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ==========================================
# 3. DECLARATIVE AGENT DEFINITION CONTRACTS
# ==========================================

class RetrievalConfig(BaseModel):
    chunk_size: int = Field(default=700, ge=100, le=3000)
    chunk_overlap: int = Field(default=100, ge=0, le=500)
    top_k: int = Field(default=5, ge=1, le=20)
    similarity_threshold: float = Field(default=0.45, ge=0.0, le=1.0)
    require_citations: bool = Field(default=True)

class OutputContract(BaseModel):
    format: Literal["markdown", "json", "plain_text"] = "markdown"
    include_citations: bool = True
    abstain_without_evidence: bool = True

class ModelConfig(BaseModel):
    provider: str = "google"
    model_id: str = "gemini-2.5-flash"

class ScopeContract(BaseModel):
    must_answer: List[str]
    must_refuse: List[str]

class AgentDefinition(BaseModel):
    schema_version: str = "1.0"
    agent_id: str
    name: str
    description: str
    version: int = 1
    source_run_id: str
    knowledge_base_id: str
    model: ModelConfig
    system_prompt: str
    retrieval: RetrievalConfig
    tools: List[str] = Field(default_factory=list)
    output_contract: OutputContract
    scope: ScopeContract
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ==========================================
# 4. EVALUATION CONTRACTS
# ==========================================

class ExpectedEvalData(BaseModel):
    key_facts: List[str] = Field(default_factory=list)
    source_documents: List[str] = Field(default_factory=list)
    source_chunk_ids: List[str] = Field(default_factory=list)
    must_refuse: bool = False

class EvalCase(BaseModel):
    case_id: str
    category: Literal["answerable", "refusal", "edge_case"]
    question: str
    expected: ExpectedEvalData
    difficulty: Literal["easy", "medium", "hard"] = "medium"
    generation_rationale: str

class EvalResult(BaseModel):
    case_id: str
    agent_version: int
    question: str
    category: str
    actual_response: str
    retrieved_chunk_ids: List[str] = Field(default_factory=list)
    citations_provided: List[str] = Field(default_factory=list)
    passed: bool
    groundedness_score: float = Field(ge=0.0, le=1.0)
    factual_score: float = Field(ge=0.0, le=1.0)
    refusal_score: float = Field(ge=0.0, le=1.0)
    citation_score: float = Field(ge=0.0, le=1.0)
    aggregate_score: float = Field(ge=0.0, le=100.0)
    failure_category: Optional[Literal["retrieval_miss", "prompt_defect", "hallucination", "wrong_refusal"]] = None
    judge_rationale: str

class Scorecard(BaseModel):
    run_id: str
    agent_version: int
    iteration_number: int
    total_cases: int
    passed_cases: int
    failed_cases: int
    overall_score: float
    groundedness_avg: float
    factual_avg: float
    refusal_avg: float
    citation_avg: float
    failure_counts: Dict[str, int] = Field(default_factory=dict)
    results: List[EvalResult] = Field(default_factory=list)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ==========================================
# 5. CRITIC & OPTIMIZER CONTRACTS
# ==========================================

class TargetPatch(BaseModel):
    target_field: Literal[
        "system_prompt",
        "retrieval.chunk_size",
        "retrieval.chunk_overlap",
        "retrieval.top_k",
        "retrieval.similarity_threshold",
        "scope.must_refuse",
        "scope.must_answer"
    ]
    rationale: str
    new_value: Any
    addressed_failures: List[str] = Field(description="Case IDs this patch targets")
    risk_assessment: str

class CriticDiagnosis(BaseModel):
    iteration_number: int
    dominant_failure_category: Optional[Literal["retrieval_miss", "prompt_defect", "hallucination", "wrong_refusal"]]
    diagnosis_confidence: float = Field(ge=0.0, le=1.0)
    root_cause_analysis: str
    proposed_patch: Optional[TargetPatch] = None
    should_stop: bool = False
    stop_reason: Optional[str] = None

class OptimizationIterationLog(BaseModel):
    iteration_number: int
    agent_version_before: int
    agent_version_after: int
    score_before: float
    score_after: float
    failure_summary: Dict[str, Any]
    diagnosis: CriticDiagnosis
    applied_patch: Optional[TargetPatch]
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

# ==========================================
# 6. REPORT CONTRACTS
# ==========================================

class FinalReport(BaseModel):
    run_id: str
    agent_id: str
    final_version: int
    initial_score: float
    final_score: float
    iterations_run: int
    status: Literal["completed", "converged", "budget_exhausted"]
    summary: str
    unresolved_cases: List[Dict[str, Any]]
    limitations: List[str]
    iteration_history: List[OptimizationIterationLog]
    disclaimer: str = (
        "Evaluation scores are estimates based on generated test cases and hybrid evaluation rubrics, "
        "not a guarantee of absolute production perfection. Honest transparency is prioritized over fabricated scores."
    )
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
