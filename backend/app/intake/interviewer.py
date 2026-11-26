import json
import logging
from typing import List, Dict, Any
from pydantic import BaseModel, Field
from backend.app.schemas.contracts import ClarificationQuestion, ClarificationAnswer, RequirementsDocument
from backend.app.core.gemini import gemini_service

logger = logging.getLogger("forgeai.intake")

class QuestionsListWrapper(BaseModel):
    questions: List[ClarificationQuestion] = Field(max_length=5)

class IntakeInterviewer:
    MAX_QUESTIONS = 5

    @classmethod
    def generate_clarification_questions(
        cls,
        brief: str,
        document_inventory: List[Dict[str, Any]]
    ) -> List[ClarificationQuestion]:
        """
        Generates at most 5 clarifying questions for material ambiguity.
        Code strictly enforces len(questions) <= 5.
        """
        doc_names = [d.get("filename", "") for d in document_inventory]
        doc_snippets = []
        for d in document_inventory[:5]:
            secs = d.get("sections", [])
            for s in secs[:2]:
                doc_snippets.append(f"[{d.get('filename')}]: {s.get('text', '')[:150]}")
        
        context_preview = "\n".join(doc_snippets)[:1200]

        prompt = (
            f"You are the Intake Interviewer for ForgeAI, an AI agent factory.\n"
            f"Requester Brief: \"{brief}\"\n"
            f"Uploaded Documents: {', '.join(doc_names)}\n"
            f"Document Snippets:\n{context_preview}\n\n"
            f"Generate at most {cls.MAX_QUESTIONS} clarifying questions to resolve material ambiguities "
            f"in audience, scope boundaries, tone, or must-refuse topics.\n"
            f"RULES:\n"
            f"1. DO NOT ask questions whose answers are already explicit in the brief or document snippets.\n"
            f"2. Strict maximum of {cls.MAX_QUESTIONS} questions.\n"
            f"3. Each question must have an id (e.g. 'q1'), category, and rationale."
        )

        if gemini_service.is_configured:
            try:
                result = gemini_service.generate_structured(prompt, QuestionsListWrapper)
                # Enforce hard ceiling in code
                return result.questions[:cls.MAX_QUESTIONS]
            except Exception as e:
                logger.warning(f"Gemini structured questions generation failed: {e}; falling back to deterministic extraction.")

        # Deterministic domain-aware fallback questions
        fallback_questions: List[ClarificationQuestion] = []
        brief_lower = brief.lower()
        
        if "audience" not in brief_lower and "who" not in brief_lower:
            fallback_questions.append(ClarificationQuestion(
                id="q1",
                question="Who is the primary target audience for this agent (e.g. shore employees, vessel crew, general public)?",
                category="audience",
                rationale="Brief does not specify exact target user persona."
            ))
        
        if "tone" not in brief_lower:
            fallback_questions.append(ClarificationQuestion(
                id="q2",
                question="What tone of voice should the assistant adopt (e.g. formal, friendly, strictly technical)?",
                category="tone",
                rationale="Tone was not specified in the brief."
            ))

        if "refuse" not in brief_lower and "restrict" not in brief_lower:
            fallback_questions.append(ClarificationQuestion(
                id="q3",
                question="Are there specific sensitive topics the agent must strictly refuse (e.g. legal advice, medical claims, salary negotiations)?",
                category="must_refuse",
                rationale="Refusal guardrails must be explicitly defined."
            ))

        if len(doc_names) > 0 and len(fallback_questions) < cls.MAX_QUESTIONS:
            fallback_questions.append(ClarificationQuestion(
                id=f"q{len(fallback_questions)+1}",
                question="Should the agent strictly abstain when an answer cannot be found in the provided documents?",
                category="scope",
                rationale="Need to confirm strict evidence-only abstention policy."
            ))

        return fallback_questions[:cls.MAX_QUESTIONS]

    @classmethod
    def generate_requirements(
        cls,
        brief: str,
        clarification_answers: List[ClarificationAnswer],
        document_inventory: List[Dict[str, Any]]
    ) -> RequirementsDocument:
        """
        Synthesizes the brief, answers, and document inventory into a formal RequirementsDocument.
        """
        doc_names = [d.get("filename", "") for d in document_inventory]
        qa_pairs = [f"Q: {ans.question_id} | A: {ans.answer}" for ans in clarification_answers]

        prompt = (
            f"Generate a formal, structured RequirementsDocument for an AI agent.\n"
            f"User Brief: \"{brief}\"\n"
            f"Clarification Q&A:\n" + "\n".join(qa_pairs) + f"\n"
            f"Document Inventory: {', '.join(doc_names)}\n\n"
            f"Extract:\n"
            f"- Title\n- Scope description\n- Target audience\n- Tone\n"
            f"- must_answer_topics (list of specific topics covered by documents)\n"
            f"- must_refuse_topics (topics outside scope or forbidden)\n"
            f"- assumptions\n- unresolved_questions\n- acceptance_criteria"
        )

        if gemini_service.is_configured:
            try:
                res = gemini_service.generate_structured(prompt, RequirementsDocument)
                res.document_inventory = doc_names
                return res
            except Exception as e:
                logger.warning(f"Gemini requirements generation failed: {e}; falling back to structured synthesis.")

        # Robust deterministic synthesis fallback
        is_hr = any("hr" in x.lower() or "leave" in x.lower() or "policy" in x.lower() for x in [brief] + doc_names)
        is_procurement = any("spare" in x.lower() or "part" in x.lower() or "catalogue" in x.lower() or "procure" in x.lower() for x in [brief] + doc_names)

        if is_hr:
            return RequirementsDocument(
                title="HR Policy Assistant",
                scope="Answering employee inquiries on leave, attendance, medical benefits, and workplace standards.",
                audience="Shore and corporate employees",
                tone="Professional, polite, and authoritative",
                must_answer_topics=["Annual Leave", "Sick Leave", "Medical Benefits", "Working Hours and Attendance", "Public Holidays"],
                must_refuse_topics=["Legal or employment contract disputes", "Salary compensation negotiations", "Personal medical advice", "Investment and pension planning"],
                document_inventory=doc_names,
                assumptions=["Policies apply to full-time employees unless specified."],
                unresolved_questions=[],
                acceptance_criteria=[
                    "Answers must cite exact policy sections.",
                    "Must refuse non-HR or out-of-scope personal inquiries."
                ]
            )
        elif is_procurement:
            return RequirementsDocument(
                title="Ship-Spares Procurement Assistant",
                scope="Assisting marine technical staff in locating spare parts, part numbers, suppliers, and specifications.",
                audience="Marine engineers, vessel superintendents, and procurement officers",
                tone="Technical, exact, and concise",
                must_answer_topics=["Part Numbers and Identifiers", "Equipment Compatibility", "Supplier Information", "Stock Availability and Lead Times"],
                must_refuse_topics=["Safety-critical vessel modifications without certification", "Direct unauthorized financial purchasing approval", "Unverified third-party supplier claims"],
                document_inventory=doc_names,
                assumptions=["Part numbers adhere to marine catalog naming standards."],
                unresolved_questions=[],
                acceptance_criteria=[
                    "Must provide exact part numbers and catalogue references.",
                    "Must refuse to fabricate part specs or availability."
                ]
            )
        else:
            return RequirementsDocument(
                title="Document Intelligence Assistant",
                scope=f"Answering questions directly supported by {', '.join(doc_names)}.",
                audience="Authorized personnel",
                tone="Professional and factual",
                must_answer_topics=["Document Overview", "Operational Policies", "Key Reference Facts"],
                must_refuse_topics=["Speculation on unmentioned topics", "External financial or legal guidance"],
                document_inventory=doc_names,
                assumptions=["Only uploaded documentation is authoritative."],
                unresolved_questions=[],
                acceptance_criteria=["Must abstain when facts are absent from the documents."]
            )
