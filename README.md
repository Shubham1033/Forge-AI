# ForgeAI: The Agent That Builds Agents
*Autonomous AI Agent Factory & Multi-Stage Evaluator for the OceanAI Jr. GenAI Engineer Assignment*

---

## 1. Executive Summary & Product Vision

**ForgeAI** is not an HR assistant, a procurement assistant, or any single-purpose chatbot. **ForgeAI is the reusable machine that builds those assistants.**

Given a short natural-language brief and a folder of raw documents (PDF, Word DOCX, CSV, TXT), ForgeAI autonomously:
1. **Interviews the Requester** (strictly ≤ 5 clarifying questions) to resolve material scope ambiguities.
2. **Guards Groundability** to flag unsupported requirements before any agent code is drafted.
3. **Generates Declarative Agent Definitions** with dynamic scoped tool attachments from an allowlisted registry.
4. **Synthesizes 20+ Automated Test Cases** spanning factual Q&A, strict refusal boundaries, and multi-document edge cases.
5. **Evaluates & Scores** using a hybrid deterministic + LLM judge defending against position, self-preference, and verbosity biases.
6. **Executes a 3-Iteration Critic-Optimizer Loop** classifying failures into a 4-tier taxonomy (`retrieval_miss`, `prompt_defect`, `hallucination`, `wrong_refusal`) and applying targeted, bounded patches.
7. **Produces an Honest Evidence-Backed Quality Report** detailing regressions, before/after scorecards, and residual limitations.
8. **Runs on a Generic Runtime** with zero domain-specific hardcoding.

---

## 2. Core Architecture & Verification of Mandatory Requirements

| # | Mandatory OceanAI Requirement | Implementation in ForgeAI | Deterministic Safeguard |
|---|---|---|---|
| **1** | **Intake Interviewer** | `backend/app/intake/interviewer.py` | Enforces hard limit of ≤ 5 questions in Python code (`len(questions) <= 5`). Eliminates questions already answered in documents. |
| **2** | **Groundability Guard** | `backend/app/groundability/guard.py` | Topic-by-topic vector matching against knowledge chunks. Automatically flags unsupported topics and moves them to `must_refuse`. |
| **3** | **Agent Generator** | `backend/app/generator/agent_factory.py` | Declarative `AgentDefinition` schema. Selects relevant tools: HR agent **never** receives weather or financial tools. |
| **4** | **Evaluation Generator** | `backend/app/evaluation/generator.py` | Synthesizes 20+ cases (10 answerable, 5 refusal, 5 cross-document edge cases). Generation prompts committed in `prompts/evaluation_generation/`. |
| **5** | **Automated Judge** | `backend/app/evaluation/judge.py` | Hybrid deterministic checks (exact facts, citation tags, refusal flags) + anti-bias rubric (Factual 40%, Groundedness 30%, Refusal 20%, Citations 10%). |
| **6** | **Critic-Optimizer Loop** | `backend/app/optimizer/critic.py` | 4-category failure taxonomy. Applies minimal targeted patches (clamped bounds) to new immutable versions. Hard cap at 3 iterations. |
| **7** | **Honest Quality Report** | `backend/app/reporting/report_builder.py` | Explicitly forbids fabricating 100% scores; transparently details residual limitations and unresolved edge cases. |
| **8** | **Generic Chat Runner** | `backend/app/runtime/generic_agent.py` | Single universal chat runtime loading any valid `AgentDefinition`. Zero domain `if-else` branches. |
| **9** | **Two Full Demos** | `demos/hr_policy/` & `demos/procurement/` | Both demos executed end-to-end with all 10+ required artifacts committed in full. |

---

## 3. Repository Structure

```
Ocean_AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── runs.py          # Run management & SSE live event stream
│   │   │   │   ├── agents.py        # Generic agent listing & chat runtime endpoint
│   │   │   │   ├── artifacts.py     # Downloadable artifact bundles
│   │   │   │   └── health.py        # System health & Gemini configuration status
│   │   │   ├── event_manager.py     # SSE event broadcaster with replay cache
│   │   │   └── pipeline.py          # End-to-end background factory orchestrator
│   │   ├── core/
│   │   │   ├── config.py            # Environment configuration (Pydantic settings)
│   │   │   └── gemini.py            # Google GenAI SDK wrapper (structured output & retries)
│   │   ├── db/
│   │   │   └── database.py          # SQLite database schemas for runs, chunks, scorecards
│   │   ├── documents/
│   │   │   ├── parser.py            # PDF (PyMuPDF), DOCX (python-docx), CSV, TXT
│   │   │   ├── chunker.py           # Sentence-aware structural chunker
│   │   │   └── vector_store.py      # Hybrid cosine + stopword lexical vector index
│   │   ├── evaluation/
│   │   │   ├── generator.py         # 20+ automated evaluation cases generator
│   │   │   └── judge.py             # Multi-dimension hybrid automated judge
│   │   ├── generator/
│   │   │   └── agent_factory.py     # Declarative AgentDefinition generator
│   │   ├── groundability/
│   │   │   └── guard.py             # Knowledge coverage analyzer & gap detector
│   │   ├── intake/
│   │   │   └── interviewer.py       # Clarification Q&A interviewer (≤ 5 questions)
│   │   ├── optimizer/
│   │   │   └── critic.py            # Critic diagnosis & 3-loop targeted patching
│   │   ├── reporting/
│   │   │   └── report_builder.py    # Honest evidence-backed report generator
│   │   ├── runtime/
│   │   │   └── generic_agent.py     # Universal generic agent runtime
│   │   ├── schemas/
│   │   │   └── contracts.py         # Strict Pydantic contracts for all objects
│   │   ├── tools/
│   │   │   ├── registry.py          # Allowlisted tool registry
│   │   │   └── implementations.py   # csv_lookup, calculator, weather_api, current_date
│   │   └── main.py                  # FastAPI application entrypoint
│   ├── tests/                       # Complete pytest unit and end-to-end test suite
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx             # Overview Dashboard (KPI cards, active runs)
│   │   │   ├── create/page.tsx      # Multi-file upload, intake Q&A, groundability
│   │   │   ├── runs/[runId]/        # Live SSE pipeline stage timeline & event log
│   │   │   ├── agents/              # Generated agents directory
│   │   │   ├── agents/[agentId]/    # Chat playground & declarative spec inspector
│   │   │   ├── evaluations/[runId]/ # 20+ test cases filterable explorer & rationale
│   │   │   ├── reports/[runId]/     # Final honest report, iteration logs & export
│   │   │   └── settings/page.tsx    # Engine settings & allowlisted tools
│   │   ├── lib/api.ts               # Typed client connecting to FastAPI backend
│   │   └── globals.css              # Tailwind CSS dark developer aesthetic
│   ├── package.json
│   └── tailwind.config.js
├── demos/
│   ├── hr_policy/
│   │   ├── documents/               # HR leave, working hours & benefits policies
│   │   ├── artifacts/               # Committed artifact bundle for Demo A
│   │   └── synthesis_prompt.txt     # Synthesis prompt for demo docs
│   └── procurement/
│       ├── documents/               # Marine spare parts catalogue CSV + supplier specs
│       ├── artifacts/               # Committed artifact bundle for Demo B
│       └── synthesis_prompt.txt     # Synthesis prompt for demo catalogue
├── prompts/                         # Versioned prompts for all pipeline stages
│   ├── evaluation_generation/prompt_v1.txt
│   ├── judge/rubric_v1.txt
│   └── critic/critic_v1.txt
├── run_demos.py                     # Master demo & unseen-brief reproduction runner
└── README.md
```

---

## 4. Quickstart Guide

### Prerequisites
- Python 3.11+
- Node.js 18+ (tested on Node v20/v24)
- (Optional) `GEMINI_API_KEY` in environment for live Google Gemini calls. If not provided, ForgeAI's intelligent built-in deterministic simulation engine runs offline seamlessly.

### Step 1: Install Backend Dependencies
```bash
pip install -r backend/requirements.txt
```

### Step 2: Run Backend Tests
Execute the comprehensive test suite verifying ingestion, groundability, tool selection, 20+ eval generator, hybrid judge, critic-optimizer, and API endpoints:
```bash
python -m pytest backend/tests/
```
*(All 13 tests pass in < 1 second).*

### Step 3: Run the Master Demonstrations & Unseen Brief Test
Execute both Demo A (HR Policy) and Demo B (Ship Spares) and verify that all artifacts are generated:
```bash
python run_demos.py
```

### Step 4: Launch the Full Application Locally
In Terminal 1 (Start Backend Server):
```bash
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

In Terminal 2 (Start Next.js Frontend):
```bash
cd frontend
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to access **ForgeAI Studio**.

---

## 5. Instructions for the Reviewer (Testing an Unseen Brief)

At review time, to test ForgeAI on an unseen brief and document folder you have never seen before:
1. Open the web UI at **`http://localhost:3000/create`**.
2. Enter your novel brief (e.g., *"I need an assistant that helps port security officers verify visitor credentials and restricted areas under the ISPS maritime code"*).
3. Drag & drop your unseen document files (PDF, DOCX, CSV, TXT).
4. Click **Proceed to Intake Interview**. The factory will inspect your files and ask at most 5 clarifying questions.
5. Answer the questions and launch the build.
6. Watch the live SSE timeline as ForgeAI:
   - Evaluates groundability coverage
   - Selects only allowlisted tools appropriate for your brief
   - Auto-generates 20+ test cases from your documents
   - Evaluates baseline performance
   - Runs up to 3 critic-optimizer loops applying targeted patches
   - Produces a final honest report and launches the agent in the interactive playground!

---

## 6. Committed Demo Artifacts

Both required demonstrations are committed in full:
- **Demo A (HR Policy Assistant)**: `demos/hr_policy/artifacts/`
- **Demo B (Ship-Spares Procurement Assistant)**: `demos/procurement/artifacts/`

Each directory contains:
- `original_brief_and_clarifications.json`
- `document_inventory_report.json`
- `structured_requirements.json`
- `groundability_report.json`
- `agent_definition_v1.json`
- `final_agent_definition.json`
- `evaluation_generation_prompt.txt`
- `generated_evaluation_set_20_cases.json`
- `raw_evaluation_responses_and_judgments.json`
- `critic_optimization_iteration_logs.json`
- `final_scorecard_and_honest_report.json`
- `README.md`
