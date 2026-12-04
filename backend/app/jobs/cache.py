import json
import sqlite3
import time
import hashlib
from pathlib import Path
from typing import Any, Dict, List, Optional

CACHE_DIR = Path(__file__).resolve().parents[2] / ".cache"
CACHE_DB = CACHE_DIR / "matchstack_jobs.db"


class JobSearchCache:
    """
    Lightweight local SQLite cache for aggregated job searches and provider quotas.
    Allows instant dynamic faceting, sorting, and pagination without burning SearchApi/JSearch credits.
    """

    def __init__(self, db_path: Path = CACHE_DB):
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(str(self.db_path), timeout=5.0)

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS job_search_cache (
                    cache_key TEXT PRIMARY KEY,
                    query TEXT,
                    location TEXT,
                    country TEXT,
                    date_posted TEXT,
                    created_at REAL,
                    providers_json TEXT,
                    jobs_json TEXT
                )
                """
            )
            conn.commit()

    @staticmethod
    def build_key(query: str, location: str, country: str, date_posted: str, include_deep_web: bool) -> str:
        raw = json.dumps(
            {
                "q": (query or "").strip().lower(),
                "loc": (location or "").strip().lower(),
                "country": (country or "all").strip().lower(),
                "date": (date_posted or "all").strip().lower(),
                "deep": bool(include_deep_web),
            },
            sort_keys=True,
        )
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()

    def get(
        self,
        query: str,
        location: str,
        country: str,
        date_posted: str,
        include_deep_web: bool = False,
        ttl_seconds: int = 3600,
    ) -> Optional[Dict[str, Any]]:
        key = self.build_key(query, location, country, date_posted, include_deep_web)
        with self._connect() as conn:
            cur = conn.execute(
                "SELECT created_at, providers_json, jobs_json FROM job_search_cache WHERE cache_key = ?",
                (key,),
            )
            row = cur.fetchone()
            if not row:
                return None
            created_at, providers_json, jobs_json = row
            if (time.time() - float(created_at)) > ttl_seconds:
                return None
            return {
                "cached": True,
                "cached_at": created_at,
                "providers_used": json.loads(providers_json or "[]"),
                "jobs": json.loads(jobs_json or "[]"),
            }

    def set(
        self,
        query: str,
        location: str,
        country: str,
        date_posted: str,
        include_deep_web: bool,
        providers_used: List[str],
        jobs: List[Dict[str, Any]],
    ) -> None:
        key = self.build_key(query, location, country, date_posted, include_deep_web)
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO job_search_cache
                (cache_key, query, location, country, date_posted, created_at, providers_json, jobs_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    key,
                    query,
                    location,
                    country,
                    date_posted,
                    time.time(),
                    json.dumps(providers_used),
                    json.dumps(jobs),
                ),
            )
            conn.commit()

    def clear_all(self) -> int:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM job_search_cache")
            conn.commit()
            return cur.rowcount or 0


job_cache = JobSearchCache()
