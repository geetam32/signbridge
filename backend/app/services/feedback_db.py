import json
import os
import sqlite3
from pathlib import Path
from typing import List


DEFAULT_DB_PATH = Path(os.getenv("DATABASE_URL", "signbridge_feedback.db").replace("sqlite:///", ""))


def init_db(db_path: Path = DEFAULT_DB_PATH) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS consented_feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tokens_json TEXT NOT NULL,
                suggested_sentence TEXT NOT NULL,
                corrected_sentence TEXT NOT NULL,
                language TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()


def save_feedback(
    tokens: List[str],
    suggested_sentence: str,
    corrected_sentence: str,
    language: str,
    db_path: Path = DEFAULT_DB_PATH,
) -> int:
    init_db(db_path)
    with sqlite3.connect(db_path) as conn:
        cur = conn.execute(
            """
            INSERT INTO consented_feedback (tokens_json, suggested_sentence, corrected_sentence, language)
            VALUES (?, ?, ?, ?)
            """,
            (json.dumps(tokens), suggested_sentence, corrected_sentence, language),
        )
        conn.commit()
        return int(cur.lastrowid or 0)


def count_feedback(db_path: Path = DEFAULT_DB_PATH) -> int:
    if not db_path.exists():
        return 0
    with sqlite3.connect(db_path) as conn:
        cur = conn.execute("SELECT COUNT(*) FROM consented_feedback")
        row = cur.fetchone()
        return int(row[0]) if row else 0
