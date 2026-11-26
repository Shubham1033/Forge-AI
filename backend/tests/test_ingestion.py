import os
import pytest
from backend.app.documents.parser import DocumentParser
from backend.app.documents.chunker import DocumentChunker
from backend.app.documents.vector_store import VectorStore

def test_document_parser_txt(tmp_path):
    txt_file = tmp_path / "sample_policy.txt"
    txt_file.write_text("Company Annual Leave Policy.\n\nEmployees receive 25 days of annual leave per year.")
    
    result = DocumentParser.parse_file(str(txt_file), "sample_policy.txt")
    assert result["status"] == "parsed"
    assert len(result["sections"]) == 2
    assert "25 days" in result["sections"][1]["text"]

def test_document_chunker():
    text = "Section 1. Leave is vital. Employees get 25 days leave. Bereavement leave is 5 days."
    chunks = DocumentChunker.chunk_text(text, chunk_size=50, chunk_overlap=10)
    assert len(chunks) >= 1
    assert all("length" in c and "text" in c for c in chunks)

def test_vector_store():
    store = VectorStore()
    run_id = "test_run_1"
    store.add_chunk("chunk_1", "file_1", run_id, "Company policy on sick leave and medical documentation.", {"doc": "hr.pdf"})
    store.add_chunk("chunk_2", "file_2", run_id, "Procurement of hydraulic pumps and valves.", {"doc": "parts.csv"})

    # Search for sick leave
    results = store.search("How many sick leave days are allowed?", run_id=run_id, top_k=2, similarity_threshold=0.1)
    assert len(results) > 0
    assert results[0]["chunk_id"] == "chunk_1"
