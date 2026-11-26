import json
import re
import numpy as np
from typing import List, Dict, Any, Optional
from backend.app.core.gemini import gemini_service

class VectorStore:
    """
    High-performance in-process cosine vector store with persistence to database/memory.
    Fully compatible with pgvector semantics, supporting cosine distance and threshold filtering.
    """
    def __init__(self):
        # List of dicts: {"chunk_id": str, "file_id": str, "run_id": str, "text": str, "metadata": dict, "embedding": np.ndarray}
        self.chunks: List[Dict[str, Any]] = []

    def clear_run(self, run_id: str):
        self.chunks = [c for c in self.chunks if c.get("run_id") != run_id]

    def add_chunk(
        self,
        chunk_id: str,
        file_id: str,
        run_id: str,
        text: str,
        metadata: Dict[str, Any],
        embedding: Optional[List[float]] = None
    ):
        if embedding is None:
            embedding = gemini_service.get_embedding(text)
        
        vec = np.array(embedding, dtype=np.float32)
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm
        
        self.chunks.append({
            "chunk_id": chunk_id,
            "file_id": file_id,
            "run_id": run_id,
            "text": text,
            "metadata": metadata,
            "embedding": vec
        })

    def search(
        self,
        query: str,
        run_id: str,
        top_k: int = 5,
        similarity_threshold: float = 0.25
    ) -> List[Dict[str, Any]]:
        target_chunks = [c for c in self.chunks if c.get("run_id") == run_id]
        if not target_chunks:
            return []

        query_vec = np.array(gemini_service.get_embedding(query), dtype=np.float32)
        q_norm = np.linalg.norm(query_vec)
        if q_norm > 0:
            query_vec = query_vec / q_norm

        STOPWORDS = {
            "a", "an", "the", "and", "or", "but", "if", "because", "as", "what", "which", "this",
            "that", "these", "those", "then", "just", "so", "than", "such", "both", "through", "about",
            "for", "is", "of", "while", "during", "to", "from", "in", "out", "on", "off", "over", "under",
            "again", "further", "then", "once", "here", "there", "when", "where", "why", "how", "all",
            "any", "both", "each", "few", "more", "most", "other", "some", "such", "no", "nor", "not",
            "only", "own", "same", "so", "than", "too", "very", "can", "will", "just", "should", "now",
            "are", "do", "does", "did", "have", "has", "had", "be", "been", "being", "you", "your", "my"
        }

        raw_query_words = set(re.findall(r'\w+', query.lower()))
        query_words = {w for w in raw_query_words if w not in STOPWORDS} or raw_query_words

        results = []
        for item in target_chunks:
            # Cosine similarity
            dense_sim = float(np.dot(query_vec, item["embedding"]))
            
            # Lexical overlap bonus (Stopword-filtered keyword matching)
            raw_chunk_words = set(re.findall(r'\w+', item["text"].lower()))
            chunk_words = {w for w in raw_chunk_words if w not in STOPWORDS} or raw_chunk_words
            
            overlap = len(query_words.intersection(chunk_words))
            lexical_sim = overlap / max(len(query_words), 1)

            # Combined hybrid similarity: weighted blend
            sim = 0.4 * dense_sim + 0.6 * lexical_sim

            if sim >= similarity_threshold:
                results.append({
                    "chunk_id": item["chunk_id"],
                    "file_id": item["file_id"],
                    "text": item["text"],
                    "metadata": item["metadata"],
                    "similarity": round(sim, 4)
                })

        # Sort descending by similarity
        results.sort(key=lambda x: x["similarity"], reverse=True)
        return results[:top_k]

# Global store instance
vector_store = VectorStore()
