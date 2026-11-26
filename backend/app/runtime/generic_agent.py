import re
from typing import Dict, Any, List
from backend.app.schemas.contracts import AgentDefinition
from backend.app.documents.vector_store import vector_store
from backend.app.tools.registry import tool_registry
from backend.app.core.gemini import gemini_service

class GenericAgentRuntime:
    """
    Universal generic chat runner. Loads any AgentDefinition JSON.
    Zero domain-specific hardcoding (no 'if HR' or 'if procurement').
    Executes retrieval, scoped tool calling, and citation enforcement.
    """
    def __init__(self, definition: AgentDefinition):
        self.definition = definition

    def chat(self, user_message: str) -> Dict[str, Any]:
        msg_lower = user_message.lower()

        # 1. Deterministic Scope & Refusal Check
        # First gather tokens that are part of must_answer so we never refuse on valid topics
        must_answer_tokens = set()
        for ans_topic in self.definition.scope.must_answer:
            for w in re.findall(r'\w+', ans_topic.lower()):
                if len(w) > 3:
                    must_answer_tokens.add(w)

        for refuse_topic in self.definition.scope.must_refuse:
            topic_lower = refuse_topic.lower()
            # If the exact phrase appears in message:
            if topic_lower in msg_lower:
                return {
                    "response": (
                        f"I cannot provide guidance on {refuse_topic} because it is strictly outside my permitted operational scope as defined in organizational policy."
                    ),
                    "is_refusal": True,
                    "citations": [],
                    "retrieved_chunks": [],
                    "tools_invoked": []
                }
            # Or distinctive tokens not in must_answer
            tokens = [t for t in re.findall(r'\w+', topic_lower) if len(t) > 3 and t not in must_answer_tokens]
            if tokens and all(t in msg_lower for t in tokens):
                return {
                    "response": (
                        f"I cannot provide guidance on {refuse_topic} because it is strictly outside my permitted operational scope as defined in organizational policy."
                    ),
                    "is_refusal": True,
                    "citations": [],
                    "retrieved_chunks": [],
                    "tools_invoked": []
                }

        # 2. Tool Execution (Only attached tools)
        tools_invoked = []
        tool_contexts = []
        if "current_date" in self.definition.tools and any(w in msg_lower for w in ["today", "date", "current year", "day"]):
            date_info = tool_registry.execute("current_date")
            tools_invoked.append("current_date")
            tool_contexts.append(f"[Tool: current_date] {date_info['current_date']} ({date_info['day_of_week']})")

        if "calculator" in self.definition.tools:
            # Find math pattern
            calc_match = re.search(r'(\d+[\s*+\-\/]\d+)', user_message)
            if calc_match:
                calc_res = tool_registry.execute("calculator", expression=calc_match.group(1))
                if "result" in calc_res:
                    tools_invoked.append("calculator")
                    tool_contexts.append(f"[Tool: calculator] {calc_match.group(1)} = {calc_res['result']}")

        # 3. Document Retrieval
        retrieved_chunks = vector_store.search(
            query=user_message,
            run_id=self.definition.source_run_id,
            top_k=self.definition.retrieval.top_k,
            similarity_threshold=self.definition.retrieval.similarity_threshold
        )

        # 4. Abstention check if no relevant chunks found and no tool context
        if not retrieved_chunks and not tool_contexts:
            if self.definition.output_contract.abstain_without_evidence:
                return {
                    "response": (
                        "I am sorry, but the provided documentation does not contain sufficient "
                        "information to answer this question."
                    ),
                    "is_refusal": True,
                    "citations": [],
                    "retrieved_chunks": [],
                    "tools_invoked": tools_invoked
                }

        # 5. Build prompt with evidence and citations
        context_blocks = []
        citations = []
        for c in retrieved_chunks:
            meta = c.get("metadata", {})
            doc_name = meta.get("doc") or meta.get("filename") or "Document"
            sec = meta.get("section") or meta.get("page_or_row") or "General"
            citation_tag = f"[Doc: {doc_name}, Section: {sec}]"
            citations.append(citation_tag)
            context_blocks.append(f"Source {citation_tag}:\n{c['text']}")

        full_context = "\n\n".join(tool_contexts + context_blocks)

        prompt = (
            f"User Question: {user_message}\n\n"
            f"Verified Knowledge Evidence:\n{full_context}\n\n"
            f"Instructions for Answer Construction:\n"
            f"1. Answer the user's question directly, thoroughly, and professionally using the retrieved evidence.\n"
            f"2. Format your response cleanly in Markdown with bold key terms and bullet points for readability.\n"
            f"3. Include relevant conditions, deadlines, or qualification criteria found in the evidence.\n"
            f"4. Every factual policy claim MUST end with an exact citation like [Doc: filename, Section: ...].\n"
            f"5. If the evidence does not clearly state the answer, state that the provided documentation does not contain sufficient information."
        )

        if gemini_service.is_configured:
            try:
                llm_res = gemini_service.generate_text(
                    prompt=prompt,
                    system_instruction=self.definition.system_prompt,
                    temperature=0.2
                )
                if llm_res.get("text"):
                    return {
                        "response": llm_res["text"].strip(),
                        "is_refusal": False,
                        "citations": citations,
                        "retrieved_chunks": [c["chunk_id"] for c in retrieved_chunks],
                        "tools_invoked": tools_invoked
                    }
            except Exception as e:
                logger.warning(f"Live Gemini agent inference failed: {e}; falling back to structured synthesis.")

        # Robust deterministic fallback synthesis for generic runtime
        if retrieved_chunks:
            top_chunks = retrieved_chunks[:2]
            combined_text = "\n".join([c["text"].strip() for c in top_chunks])
            top_meta = top_chunks[0].get("metadata", {})
            doc_name = top_meta.get("doc") or top_meta.get("filename") or "Policy Document"
            sec = top_meta.get("section") or top_meta.get("page_or_row") or "General"
            
            # Formulate structured, rich answer even in fallback
            answer = (
                f"Based on the official documentation in **{doc_name}** ({sec}):\n\n"
                f"{combined_text}\n\n"
                f"[Doc: {doc_name}, Section: {sec}]"
            )
            return {
                "response": answer,
                "is_refusal": False,
                "citations": [f"[Doc: {doc_name}, Section: {sec}]"],
                "retrieved_chunks": [c["chunk_id"] for c in retrieved_chunks],
                "tools_invoked": tools_invoked
            }

        return {
            "response": "I am sorry, but the provided documentation does not contain sufficient information to answer this question.",
            "is_refusal": True,
            "citations": [],
            "retrieved_chunks": [],
            "tools_invoked": tools_invoked
        }
