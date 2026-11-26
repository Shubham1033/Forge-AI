import os
import hashlib
from typing import Dict, Any, List
from datetime import datetime
import pandas as pd

class DocumentParser:
    @staticmethod
    def get_file_checksum(filepath: str) -> str:
        sha256 = hashlib.sha256()
        with open(filepath, "rb") as f:
            while chunk := f.read(8192):
                sha256.update(chunk)
        return sha256.hexdigest()

    @classmethod
    def parse_file(cls, filepath: str, filename: str) -> Dict[str, Any]:
        ext = os.path.splitext(filename)[1].lower()
        checksum = cls.get_file_checksum(filepath)
        size_bytes = os.path.getsize(filepath)

        parsed_sections: List[Dict[str, Any]] = []

        try:
            if ext == ".pdf":
                parsed_sections = cls._parse_pdf(filepath)
            elif ext == ".docx":
                parsed_sections = cls._parse_docx(filepath)
            elif ext == ".csv":
                parsed_sections = cls._parse_csv(filepath)
            elif ext in [".txt", ".md", ".json"]:
                parsed_sections = cls._parse_txt(filepath)
            else:
                raise ValueError(f"Unsupported file type: {ext}. Supported: PDF, DOCX, CSV, TXT, MD, JSON")

            return {
                "filename": filename,
                "extension": ext,
                "size_bytes": size_bytes,
                "checksum": checksum,
                "status": "parsed",
                "error": None,
                "sections": parsed_sections,
                "timestamp": datetime.utcnow().isoformat()
            }
        except Exception as e:
            return {
                "filename": filename,
                "extension": ext,
                "size_bytes": size_bytes,
                "checksum": checksum,
                "status": "failed",
                "error": str(e),
                "sections": [],
                "timestamp": datetime.utcnow().isoformat()
            }

    @staticmethod
    def _parse_pdf(filepath: str) -> List[Dict[str, Any]]:
        try:
            import pymupdf as fitz
        except ImportError:
            import fitz
        doc = fitz.open(filepath)
        sections = []
        for page_idx in range(len(doc)):
            page = doc[page_idx]
            text = page.get_text("text").strip()
            if text:
                sections.append({
                    "page_or_row": f"Page {page_idx + 1}",
                    "section_title": f"Page {page_idx + 1}",
                    "text": text
                })
        doc.close()
        return sections

    @staticmethod
    def _parse_docx(filepath: str) -> List[Dict[str, Any]]:
        import docx
        doc = docx.Document(filepath)
        sections = []
        current_heading = "General"
        current_paragraphs = []

        for p in doc.paragraphs:
            text = p.text.strip()
            if not text:
                continue
            if p.style.name.startswith("Heading"):
                if current_paragraphs:
                    sections.append({
                        "page_or_row": current_heading,
                        "section_title": current_heading,
                        "text": "\n".join(current_paragraphs)
                    })
                    current_paragraphs = []
                current_heading = text
            else:
                current_paragraphs.append(text)

        if current_paragraphs:
            sections.append({
                "page_or_row": current_heading,
                "section_title": current_heading,
                "text": "\n".join(current_paragraphs)
            })
        return sections

    @staticmethod
    def _parse_csv(filepath: str) -> List[Dict[str, Any]]:
        df = pd.read_csv(filepath)
        sections = []
        # Group rows into manageable chunks of rows or summarize tabular data
        headers = list(df.columns)
        for idx, row in df.iterrows():
            row_summary = "; ".join([f"{col}: {row[col]}" for col in headers if pd.notna(row[col])])
            sections.append({
                "page_or_row": f"Row {idx + 1}",
                "section_title": f"Row {idx + 1} Record",
                "text": row_summary
            })
        return sections

    @staticmethod
    def _parse_txt(filepath: str) -> List[Dict[str, Any]]:
        encodings = ["utf-8", "latin-1", "cp1252"]
        content = None
        for enc in encodings:
            try:
                with open(filepath, "r", encoding=enc) as f:
                    content = f.read()
                break
            except UnicodeDecodeError:
                continue
        if content is None:
            raise ValueError("Unable to decode text file with utf-8, latin-1, or cp1252")

        # Split by double newlines into logical sections
        paragraphs = [p.strip() for p in content.split("\n\n") if p.strip()]
        sections = []
        for i, p in enumerate(paragraphs):
            sections.append({
                "page_or_row": f"Section {i + 1}",
                "section_title": f"Paragraph {i + 1}",
                "text": p
            })
        return sections
