import re
from typing import List, Dict, Any

class DocumentChunker:
    @staticmethod
    def chunk_text(
        text: str,
        chunk_size: int = 700,
        chunk_overlap: int = 100,
        metadata: Dict[str, Any] = None
    ) -> List[Dict[str, Any]]:
        """
        Splits text into chunks of roughly chunk_size characters with overlap.
        Preserves sentence boundaries where possible.
        """
        if not text:
            return []
        
        metadata = metadata or {}
        # Simple sentence-aware splitting
        sentences = re.split(r'(?<=[.!?])\s+', text)
        
        chunks: List[Dict[str, Any]] = []
        current_chunk: List[str] = []
        current_length = 0

        for sentence in sentences:
            sentence = sentence.strip()
            if not sentence:
                continue
            
            s_len = len(sentence)
            if current_length + s_len > chunk_size and current_chunk:
                chunk_str = " ".join(current_chunk)
                chunks.append({
                    "text": chunk_str,
                    "length": len(chunk_str),
                    "metadata": metadata.copy()
                })
                # Handle overlap: take last few sentences that fit overlap
                overlap_chunk: List[str] = []
                overlap_len = 0
                for prev_s in reversed(current_chunk):
                    if overlap_len + len(prev_s) <= chunk_overlap:
                        overlap_chunk.insert(0, prev_s)
                        overlap_len += len(prev_s)
                    else:
                        break
                current_chunk = overlap_chunk
                current_length = overlap_len

            current_chunk.append(sentence)
            current_length += s_len

        if current_chunk:
            chunk_str = " ".join(current_chunk)
            chunks.append({
                "text": chunk_str,
                "length": len(chunk_str),
                "metadata": metadata.copy()
            })

        return chunks
