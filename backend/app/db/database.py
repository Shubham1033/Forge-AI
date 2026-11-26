import sqlite3
import json
import os
from datetime import datetime
from typing import Dict, Any, List, Optional
from backend.app.core.config import settings

DB_FILE = os.path.join(os.path.dirname(__file__), "..", "..", "forgeai.db")

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_FILE, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

async def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.executescript("""
    CREATE TABLE IF NOT EXISTS factory_runs (
        id TEXT PRIMARY KEY,
        status TEXT DEFAULT 'created',
        brief TEXT,
        current_stage TEXT DEFAULT 'created',
        iteration_count INTEGER DEFAULT 0,
        created_at TEXT,
        completed_at TEXT,
        error_summary TEXT
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        storage_key TEXT,
        filename TEXT,
        mime_type TEXT,
        size_bytes INTEGER,
        checksum TEXT,
        parse_status TEXT DEFAULT 'pending',
        parse_error TEXT
    );

    CREATE TABLE IF NOT EXISTS document_chunks (
        id TEXT PRIMARY KEY,
        file_id TEXT,
        run_id TEXT,
        chunk_index INTEGER,
        page_or_row TEXT,
        text TEXT,
        metadata_json TEXT DEFAULT '{}',
        embedding_json TEXT
    );

    CREATE TABLE IF NOT EXISTS requirements (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        requirements_json TEXT,
        version INTEGER DEFAULT 1,
        approved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS groundability_checks (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        topic TEXT,
        status TEXT,
        evidence_chunk_ids TEXT DEFAULT '[]',
        rationale TEXT,
        confidence REAL DEFAULT 1.0,
        recommended_action TEXT DEFAULT 'allow'
    );

    CREATE TABLE IF NOT EXISTS agent_definitions (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        version INTEGER DEFAULT 1,
        definition_json TEXT,
        status TEXT DEFAULT 'active',
        created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS evaluation_sets (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        version INTEGER DEFAULT 1,
        generation_prompt_version TEXT DEFAULT 'v1.0',
        case_count INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS evaluation_cases (
        id TEXT PRIMARY KEY,
        set_id TEXT,
        category TEXT,
        question TEXT,
        expected_json TEXT,
        difficulty TEXT DEFAULT 'medium',
        generation_rationale TEXT
    );

    CREATE TABLE IF NOT EXISTS evaluation_results (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        case_id TEXT,
        agent_version INTEGER,
        response TEXT,
        scores_json TEXT,
        passed INTEGER,
        judge_rationale TEXT,
        failure_category TEXT
    );

    CREATE TABLE IF NOT EXISTS optimization_iterations (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        iteration_number INTEGER,
        diagnosis_json TEXT,
        changes_json TEXT,
        score_before REAL,
        score_after REAL,
        created_at TEXT
    );

    CREATE TABLE IF NOT EXISTS run_events (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        timestamp TEXT,
        stage TEXT,
        level TEXT DEFAULT 'info',
        message TEXT,
        payload_json TEXT DEFAULT '{}'
    );

    CREATE TABLE IF NOT EXISTS artifacts (
        id TEXT PRIMARY KEY,
        run_id TEXT,
        type TEXT,
        storage_key TEXT,
        checksum TEXT,
        created_at TEXT
    );
    """)
    conn.commit()
    conn.close()
