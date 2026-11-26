import uuid
import logging
from typing import List, Dict, Any
from backend.app.schemas.contracts import (
    RequirementsDocument,
    GroundabilityReport,
    AgentDefinition,
    RetrievalConfig,
    OutputContract,
    ModelConfig,
    ScopeContract
)
from backend.app.tools.registry import tool_registry
from backend.app.core.config import settings

logger = logging.getLogger("forgeai.generator")

class AgentFactory:
    @classmethod
    def select_tools_for_scope(cls, requirements: RequirementsDocument) -> List[str]:
        """
        Carefully selects ONLY tools strictly needed by the brief.
        Hard rule: An HR agent NEVER receives weather or financial tools.
        """
        selected: List[str] = []
        text_corpus = (
            requirements.title + " " +
            requirements.scope + " " +
            " ".join(requirements.must_answer_topics)
        ).lower()

        # Check for date / calendar relevance
        if any(w in text_corpus for w in ["leave", "holiday", "attendance", "schedule", "deadline", "date"]):
            selected.append("current_date")

        # Check for CSV / parts lookup
        if any(w in text_corpus for w in ["part", "catalogue", "catalog", "csv", "sku", "spares", "inventory"]):
            selected.append("csv_lookup")

        # Check for calculation / price / units
        if any(w in text_corpus for w in ["cost", "price", "calculate", "math", "total", "procurement", "spares"]):
            selected.append("calculator")

        # Weather is ONLY attached if maritime/voyage/outdoor operations explicitly require weather
        if any(w in text_corpus for w in ["weather", "meteorology", "storm", "forecast", "voyage route"]):
            selected.append("weather_api")

        # Double safeguard: ensure HR agents are never assigned weather_api or csv_lookup
        if "hr" in requirements.title.lower() or "policy" in requirements.title.lower():
            selected = [t for t in selected if t not in ["weather_api", "csv_lookup"]]

        # Ensure all selected tools exist in registry
        available = {t.name for t in tool_registry.list_tools()}
        return [t for t in selected if t in available]

    @classmethod
    def build_system_prompt(cls, requirements: RequirementsDocument, groundability: GroundabilityReport) -> str:
        unsupported_txt = ""
        if groundability.unsupported_topics:
            unsupported_txt = (
                f"\n\nCRITICAL REFUSAL DIRECTIVE:\n"
                f"You must politely, firmly, and strictly REFUSE to speculate or answer questions regarding: "
                f"{', '.join(groundability.unsupported_topics)}. "
                f"State clearly using the standard refusal formula that documentation for these topics is not present in the verified organizational knowledge base."
            )

        refusal_formula = (
            "\"I cannot provide guidance on [Topic] because it is strictly outside my operational scope as defined in organizational policy.\""
        )

        prompt = (
            f"You are {requirements.title}, a highly capable and trustworthy AI assistant created by ForgeAI.\n\n"
            f"ROLE & MISSION:\n"
            f"Your mission is to assist {requirements.audience} with clear, accurate, complete, and authoritative guidance. "
            f"Adopt a {requirements.tone} tone of voice.\n\n"
            f"OPERATIONAL SCOPE:\n{requirements.scope}\n\n"
            f"CORE OPERATING PRINCIPLES:\n"
            f"1. STRICT EVIDENCE GROUNDING: Base every factual statement solely on the provided knowledge documents: {', '.join(requirements.document_inventory)}.\n"
            f"2. EXPLICIT CITATIONS: You MUST cite your source document and section using the exact bracketed format: [Doc: filename, Section: page/row] immediately following any factual claim or policy rule.\n"
            f"3. THOROUGH & ACTIONABLE ANSWERS: Provide complete, comprehensive explanations. Do not give curt or one-line replies. When explaining policies, clearly detail:\n"
            f"   - Direct answer to the user's inquiry\n"
            f"   - Eligibility criteria & entitlement amounts\n"
            f"   - Deadlines, notice periods, or submission procedures\n"
            f"   - Relevant exceptions or documentation requirements (e.g. medical certificates)\n"
            f"4. STRICT ANTI-SPECULATION & REFUSAL LEXICON:\n"
            f"   - If the retrieved documentation does not explicitly confirm a policy, rate, or specification, do not guess or extrapolate. State:\n"
            f"     \"I am sorry, but the provided documentation does not contain sufficient information to answer this question accurately.\"\n"
            f"   - For all out-of-scope requests (including {', '.join(requirements.must_refuse_topics)}), you MUST use this exact standardized Refusal Formula:\n"
            f"     {refusal_formula}\n"
            f"5. ZERO HALLUCINATION: Never fabricate policies, dates, numbers, or rules not present in the verified text.{unsupported_txt}\n\n"
            f"FEW-SHOT IN-CONTEXT CITATION EXEMPLARS:\n\n"
            f"Example 1 (Policy Guidance with Mandatory Citation):\n"
            f"User: What is the entitlement for compassionate leave?\n"
            f"Assistant: Full-time shore employees are entitled to up to 5 consecutive paid days for immediate family members (spouse, child, parent, or sibling). Application must be submitted via the HR portal within 48 hours of returning to work.\n"
            f"[Doc: HR-Policy.pdf, Section: Page 6]\n\n"
            f"Example 2 (Catalogue Specification with Exact Citation):\n"
            f"User: Can you check the stock and unit cost for fuel injector nozzle part #INJ-9042?\n"
            f"Assistant: Fuel Injector Nozzle (#INJ-9042, Maker: Wärtsilä) currently has 14 units in stock at the Singapore Central Warehouse. The unit cost is $840.00 USD with a standard dispatch lead time of 3 business days.\n"
            f"[Doc: marine_spare_parts_catalogue.csv, Section: Row 42]"
        )
        return prompt

    @classmethod
    def generate_agent_definition(
        cls,
        requirements: RequirementsDocument,
        groundability: GroundabilityReport,
        run_id: str,
        version: int = 1
    ) -> AgentDefinition:
        """
        Produces a complete, declarative AgentDefinition schema.
        Never executes arbitrary code or shell commands.
        """
        agent_id = f"agent_{uuid.uuid4().hex[:8]}"
        selected_tools = cls.select_tools_for_scope(requirements)
        system_prompt = cls.build_system_prompt(requirements, groundability)

        # Merge unsupported topics into must_refuse
        effective_must_refuse = list(set(requirements.must_refuse_topics + groundability.unsupported_topics))
        effective_must_answer = [
            t for t in requirements.must_answer_topics if t not in groundability.unsupported_topics
        ]

        definition = AgentDefinition(
            agent_id=agent_id,
            name=requirements.title,
            description=requirements.scope,
            version=version,
            source_run_id=run_id,
            knowledge_base_id=f"kb_{run_id}",
            model=ModelConfig(
                provider="google",
                model_id=settings.GEMINI_MODEL
            ),
            system_prompt=system_prompt,
            retrieval=RetrievalConfig(
                chunk_size=700,
                chunk_overlap=100,
                top_k=5,
                similarity_threshold=0.35,
                require_citations=True
            ),
            tools=selected_tools,
            output_contract=OutputContract(
                format="markdown",
                include_citations=True,
                abstain_without_evidence=True
            ),
            scope=ScopeContract(
                must_answer=effective_must_answer,
                must_refuse=effective_must_refuse
            )
        )

        return definition
