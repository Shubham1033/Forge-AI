import os
import json
import time
import logging
from typing import Type, TypeVar, Optional, List, Dict, Any
from pydantic import BaseModel
from backend.app.core.config import settings

logger = logging.getLogger("forgeai.gemini")

T = TypeVar("T", bound=BaseModel)

class GeminiService:
    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self.api_key = api_key or os.environ.get("GEMINI_API_KEY") or settings.GEMINI_API_KEY
        self.model_id = model or os.environ.get("GEMINI_MODEL") or settings.GEMINI_MODEL
        self._client = None
        if self.api_key and self.api_key != "your_gemini_api_key_here":
            try:
                from google import genai
                self._client = genai.Client(api_key=self.api_key)
                logger.info(f"Gemini client initialized with model: {self.model_id}")
            except Exception as e:
                logger.warning(f"Failed to initialize google-genai Client: {e}")

    @property
    def is_configured(self) -> bool:
        return bool(self._client and self.api_key and self.api_key != "your_gemini_api_key_here")

    def generate_text(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2,
        max_output_tokens: int = 2048,
        retries: int = 3
    ) -> Dict[str, Any]:
        """Generate text with metadata (latency, tokens)."""
        start_time = time.time()
        
        if not self.is_configured:
            # Deterministic intelligent fallback when key is not yet configured
            logger.info("Gemini not configured; executing fallback simulation response.")
            return {
                "text": "Simulated Gemini Response. Please configure GEMINI_API_KEY for live LLM execution.",
                "latency_ms": round((time.time() - start_time) * 1000, 2),
                "model_id": self.model_id,
                "token_usage": {"input_tokens": 100, "output_tokens": 50, "total_tokens": 150}
            }

        delay = 1.0
        for attempt in range(retries):
            try:
                config: Dict[str, Any] = {
                    "temperature": temperature,
                    "max_output_tokens": max_output_tokens,
                }
                if system_instruction:
                    config["system_instruction"] = system_instruction

                response = self._client.models.generate_content(
                    model=self.model_id,
                    contents=prompt,
                    config=config
                )
                latency_ms = round((time.time() - start_time) * 1000, 2)
                
                usage = {}
                if hasattr(response, "usage_metadata") and response.usage_metadata:
                    usage = {
                        "input_tokens": getattr(response.usage_metadata, "prompt_token_count", 0),
                        "output_tokens": getattr(response.usage_metadata, "candidates_token_count", 0),
                        "total_tokens": getattr(response.usage_metadata, "total_token_count", 0),
                    }

                return {
                    "text": response.text or "",
                    "latency_ms": latency_ms,
                    "model_id": self.model_id,
                    "token_usage": usage
                }
            except Exception as e:
                logger.warning(f"Gemini API attempt {attempt+1} failed: {e}")
                if attempt == retries - 1:
                    raise RuntimeError(f"Gemini API call failed after {retries} retries: {e}")
                time.sleep(delay)
                delay *= 2

    def generate_structured(
        self,
        prompt: str,
        schema: Type[T],
        system_instruction: Optional[str] = None,
        retries: int = 3
    ) -> T:
        """Generate strictly validated Pydantic structured output."""
        json_schema_prompt = (
            f"{prompt}\n\n"
            f"IMPORTANT: You must output ONLY a valid JSON object matching this schema:\n"
            f"{json.dumps(schema.model_json_schema(), indent=2)}\n"
            f"Do not include markdown triple backticks around the json, or if you do, wrap strictly in ```json ... ```."
        )

        for attempt in range(retries):
            try:
                res = self.generate_text(
                    prompt=json_schema_prompt,
                    system_instruction=system_instruction,
                    temperature=0.1
                )
                text = res["text"].strip()
                if text.startswith("```json"):
                    text = text[7:]
                if text.startswith("```"):
                    text = text[3:]
                if text.endswith("```"):
                    text = text[:-3]
                text = text.strip()

                parsed_json = json.loads(text)
                return schema.model_validate(parsed_json)
            except Exception as e:
                logger.warning(f"Structured output parsing attempt {attempt+1} failed: {e}")
                if attempt == retries - 1:
                    raise

    def get_embedding(self, text: str) -> List[float]:
        """Generate embedding vector using Gemini or fast fallback vectorizer."""
        if self.is_configured:
            try:
                result = self._client.models.embed_content(
                    model="gemini-embedding-001",
                    contents=text
                )
                if hasattr(result, "embeddings") and result.embeddings:
                    return result.embeddings[0].values
                if hasattr(result, "embedding") and result.embedding:
                    return result.embedding.values
            except Exception as e:
                logger.warning(f"Gemini embedding failed, falling back to local hash vector: {e}")
        
        # Consistent deterministic local vector representation (768 dimensions)
        import hashlib
        import numpy as np
        
        vec = np.zeros(768, dtype=np.float32)
        tokens = text.lower().split()
        if not tokens:
            return vec.tolist()
        
        for i, token in enumerate(tokens):
            h = int(hashlib.sha256(token.encode("utf-8")).hexdigest(), 16)
            idx = h % 768
            val = ((h >> 10) % 1000) / 1000.0 - 0.5
            vec[idx] += val
        
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec.tolist()

gemini_service = GeminiService()
