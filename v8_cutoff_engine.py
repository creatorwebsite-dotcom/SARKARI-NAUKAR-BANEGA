#!/usr/bin/env python3
"""
Sarkari Naukar Banega — V9.4 Strict 20-Day Auto-Purge Verified Cut-Off Engine
=============================================================================
Drop-in replacement for v8_cutoff_engine.py (pure Python stdlib — zero pip crashes!).

Key Enforcement in V9.4:
  1. STRICT 20-DAY ROLLING WINDOW (Current IST Date & Timestamp - 20 Days):
     - ONLY exams actually conducted within the last 20 days (min_date .. today_ist)
       are allowed to be fetched, audited, or saved.
     - Anything older than 20 days (e.g., 2025 archives like 22 Feb 2025) is
       INSTANTLY REJECTED at parse, discovery, and audit stages.
  2. INSTANT AUTOMATIC PERMANENT DELETE (AUTO-PURGE):
     - On EVERY run (before and after scraping), `purge_expired_records()` checks
       every saved exam date, shift, and lock key against `now_ist() - 20 days`.
     - Any date/shift older than 20 days is PERMANENTLY DELETED from `exams`,
       `dates`, `shifts`, `locked_keys`, and `processed_urls`.
     - If all dates of an exam expire, the entire exam is PERMANENTLY DELETED.
     - Even if 0 new shifts are found, any purge triggers an immediate DB save +
       GitHub commit so expired records disappear from the live site immediately.
  3. FULL 6-AI PIPELINE + OPTION A & OPTION B + LIVE GEMINI AUTO-ROTATION:
     - AI-1 [Agentic Schedule Discovery AI]: real dates (last 20 days only) + shift count
     - AI-2 [Narrow AI]: canonical 'Exam Name YYYY' normalizer, alias merger & noise filter
     - AI-3 [Date Disambiguator AI]: blocks publish/crawl date from becoming exam date
     - AI-4 [Idempotency Lock Gatekeeper]: composite lock exam_id::YYYY-MM-DD::shift_N
     - AI-5 [Option A DOM Table Parser + Option B Agentic LLM Fallback]
     - AI-6 [Devin-Style Self-Auditing Guard & Quarantine Log]
"""

import json
import os
import re
import time
import urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import quote_plus, urljoin
from urllib.request import Request, urlopen

# ==============================================================================
# CONFIGURATION
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))
QUARANTINE_PATH = Path(os.getenv("SNB_QUARANTINE_PATH", "v8_cutoff_quarantine_log.json"))

# STRICT 20-DAY RETENTION WINDOW (exact rolling window from current IST timestamp)
RETENTION_DAYS = max(1, int(os.getenv("RETENTION_DAYS", "20")))

DEFAULT_TARGET_WEBSITES: List[Dict[str, str]] = [
    {"name": "Adda247", "feed_url": "https://www.adda247.com/jobs/category/exam-analysis/"},
    {"name": "BankersAdda", "feed_url": "https://www.bankersadda.com/category/exam-analysis/"},
    {"name": "SSCAdda", "feed_url": "https://www.sscadda.com/category/exam-analysis/"},
    {"name": "Testbook", "feed_url": "https://testbook.com/blog/category/exam-analysis/"},
    {"name": "Oliveboard", "feed_url": "https://www.oliveboard.in/blog/category/exam-analysis/"},
    {"name": "Guidely", "feed_url": "https://guidely.in/blog/category/exam-analysis"},
    {"name": "CareerPower", "feed_url": "https://www.careerpower.in/blog/category/exam-analysis"},
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
ENABLE_SEARCH_GROUNDING = os.getenv("SNB_ENABLE_SEARCH_GROUNDING", "true").lower() == "true"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("SNB_MAX_RUNTIME_SECONDS", "240"))
MAX_GEMINI_CALLS = int(os.getenv("SNB_MAX_GEMINI_CALLS", "18"))
_GEMINI_CALLS_USED = 0

_MODEL_CHAIN: Optional[List[str]] = None
_ACTIVE_MODEL: Optional[str] = None
_DEAD_MODELS: Set[str] = set()
_SEARCH_UNSUPPORTED_MODELS: Set[str] = set()

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}


# ==============================================================================
# TIME & STRICT 20-DAY WINDOW HELPERS
# ==============================================================================
def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def window_bounds_ist(retention_days: int = RETENTION_DAYS) -> Tuple[datetime, datetime]:
    """Returns exact (cutoff_dt_ist, now_dt_ist) for the rolling 20-day window."""
    cur = now_ist()
    cutoff = cur - timedelta(days=retention_days)
    return cutoff, cur


def is_date_within_retention_window(iso_date: str, retention_days: int = RETENTION_DAYS) -> bool:
    """
    Strictly validates YYYY-MM-DD against current IST date & timestamp:
      - Must NOT be older than `retention_days` (strictly > 20 days ago -> EXPIRED/REJECTED)
      - Must NOT be in the future (> today_ist -> REJECTED)
    """
    try:
        exam_d = datetime.strptime(iso_date, "%Y-%m-%d").date()
    except ValueError:
        return False
    cutoff_dt, cur_dt = window_bounds_ist(retention_days)
    # Use end-of-day IST for exam_date vs exact cutoff_dt so a date is kept for full 20 days
    exam_end_ist = datetime(exam_d.year, exam_d.month, exam_d.day, 23, 59, 59, tzinfo=IST)
    if exam_end_ist < cutoff_dt:
        return False
    if exam_d > cur_dt.date():
        return False
    return True


def compute_expiry_iso(iso_date: str, retention_days: int = RETENTION_DAYS) -> str:
    d = datetime.strptime(iso_date, "%Y-%m-%d").date() + timedelta(days=retention_days)
    return datetime(d.year, d.month, d.day, 23, 59, 59, tzinfo=IST).isoformat()


def format_display_date(iso_date: str) -> str:
    return datetime.strptime(iso_date, "%Y-%m-%d").strftime("%d %b %Y")


def make_lock_key(exam_id: str, exam_date: str, shift_no: int) -> str:
    return f"{exam_id}::{exam_date}::shift_{shift_no}"


def time_budget_exceeded(margin_sec: int = 10) -> bool:
    return (time.monotonic() - START_TIME) >= max(30, MAX_RUNTIME_SECONDS - margin_sec)


# ==============================================================================
# INSTANT AUTOMATIC PERMANENT DELETE (PURGE > 20 DAYS OLD)
# ==============================================================================
def purge_expired_records(db: Dict[str, Any], retention_days: int = RETENTION_DAYS) -> Dict[str, int]:
    """
    Scans EVERY exam, date, shift, lock key, and processed URL against current IST timestamp.
    Permanently deletes anything older than `retention_days` (default 20 days).
    """
    cutoff_dt, cur_dt = window_bounds_ist(retention_days)
    purged_dates = 0
    purged_shifts = 0
    purged_exams = 0
    purged_locks = 0
    purged_urls = 0

    exams = db.get("exams", {})
    for exam_id in list(exams.keys()):
        ex_obj = exams[exam_id]
        dates_map = ex_obj.get("dates", {})

        # 1. Purge expired dates & shifts inside exam
        for d_iso in list(dates_map.keys()):
            if not is_date_within_retention_window(d_iso, retention_days):
                shift_cnt = len(dates_map[d_iso].get("shifts", {}))
                del dates_map[d_iso]
                purged_dates += 1
                purged_shifts += shift_cnt
                print(f"  [AUTO-PURGE >{retention_days}d] Permanently deleted {exam_id} :: {d_iso} ({shift_cnt} shift(s))")
                continue

            # Also verify individual shift timestamp if explicitly expired
            shifts_map = dates_map[d_iso].get("shifts", {})
            for sk in list(shifts_map.keys()):
                exp_iso = shifts_map[sk].get("expires_at_ist")
                if exp_iso:
                    try:
                        if datetime.fromisoformat(exp_iso) < cur_dt:
                            del shifts_map[sk]
                            purged_shifts += 1
                            print(f"  [AUTO-PURGE-TS] Permanently deleted expired shift {exam_id} :: {d_iso} :: {sk}")
                    except Exception:
                        pass
            if not shifts_map:
                del dates_map[d_iso]
                purged_dates += 1

        # 2. Trim verified_schedule dates to current 20-day window
        sched = ex_obj.get("verified_schedule")
        if isinstance(sched, dict) and isinstance(sched.get("dates"), list):
            kept_sd = [d for d in sched["dates"] if is_date_within_retention_window(d, retention_days)]
            sched["dates"] = kept_sd
            if isinstance(sched.get("shifts_per_date"), dict):
                sched["shifts_per_date"] = {
                    k: v for k, v in sched["shifts_per_date"].items() if k in kept_sd
                }

        # 3. Permanently delete entire exam if 0 active dates remain
        if not dates_map:
            del exams[exam_id]
            purged_exams += 1
            print(f"  [AUTO-PURGE-EXAM] Permanently deleted expired exam: {exam_id}")

    # 4. Permanently delete expired composite lock keys
    locked_keys = db.get("locked_keys", {})
    for lk in list(locked_keys.keys()):
        parts = lk.split("::")
        if len(parts) >= 2:
            d_iso = parts[1]
            if not is_date_within_retention_window(d_iso, retention_days):
                del locked_keys[lk]
                purged_locks += 1
        else:
            del locked_keys[lk]
            purged_locks += 1

    # 5. Clean up processed_urls older than retention_days
    proc_urls = db.get("processed_urls", {})
    for u in list(proc_urls.keys()):
        ts_val = str(proc_urls[u] or "")
        try:
            # Supports both ISO and "%d %b %Y, %I:%M:%S %p IST"
            if "T" in ts_val:
                dt_u = datetime.fromisoformat(ts_val)
            else:
                dt_u = datetime.strptime(ts_val.replace(" IST", ""), "%d %b %Y, %I:%M:%S %p").replace(tzinfo=IST)
            if dt_u < cutoff_dt:
                del proc_urls[u]
                purged_urls += 1
        except Exception:
            continue

    return {
        "purged_exams": purged_exams,
        "purged_dates": purged_dates,
        "purged_shifts": purged_shifts,
        "purged_locks": purged_locks,
        "purged_urls": purged_urls,
    }


# ==============================================================================
# ZERO-DEPENDENCY HTML PARSER
# ==============================================================================
class LightweightDOMParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta_dates: Set[str] = set()
        self.h1_parts: List[str] = []
        self.links: List[Tuple[str, str]] = []
        self.tables: List[List[List[str]]] = []
        self.body_chunks: List[str] = []

        self._in_h1 = False
        self._in_a = False
        self._a_href = ""
        self._a_parts: List[str] = []
        self._in_skip = 0
        self._in_table = False
        self._cur_table: List[List[str]] = []
        self._in_tr = False
        self._cur_row: List[str] = []
        self._in_cell = False
        self._cell_parts: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[Tuple[str, Optional[str]]]) -> None:
        t = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        if t in ("script", "style", "noscript"):
            self._in_skip += 1
            return
        if t == "meta":
            prop = attr_map.get("property", "").lower()
            name = attr_map.get("name", "").lower()
            content = attr_map.get("content", "")
            if prop in ("article:published_time", "article:modified_time") or name in ("publish-date", "date"):
                m = re.search(r"(\d{4}-\d{2}-\d{2})", content)
                if m:
                    self.meta_dates.add(m.group(1))
        elif t == "h1" and not self.h1_parts:
            self._in_h1 = True
        elif t == "a" and attr_map.get("href"):
            self._in_a = True
            self._a_href = attr_map["href"]
            self._a_parts = []
        elif t == "table":
            self._in_table = True
            self._cur_table = []
        elif t == "tr" and self._in_table:
            self._in_tr = True
            self._cur_row = []
        elif t in ("td", "th") and self._in_tr:
            self._in_cell = True
            self._cell_parts = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in ("script", "style", "noscript"):
            self._in_skip = max(0, self._in_skip - 1)
            return
        if t == "h1" and self._in_h1:
            self._in_h1 = False
        elif t == "a" and self._in_a:
            self._in_a = False
            txt = re.sub(r"\s+", " ", " ".join(self._a_parts)).strip()
            if txt and self._a_href:
                self.links.append((txt, self._a_href))
        elif t in ("td", "th") and self._in_cell:
            self._in_cell = False
            self._cur_row.append(re.sub(r"\s+", " ", " ".join(self._cell_parts)).strip())
        elif t == "tr" and self._in_tr:
            self._in_tr = False
            if self._cur_row:
                self._cur_table.append(self._cur_row)
        elif t == "table" and self._in_table:
            self._in_table = False
            if self._cur_table:
                self.tables.append(self._cur_table)

    def handle_data(self, data: str) -> None:
        if self._in_skip > 0:
            return
        clean = data.strip()
        if not clean:
            return
        self.body_chunks.append(clean)
        if self._in_h1:
            self.h1_parts.append(clean)
        if self._in_a:
            self._a_parts.append(clean)
        if self._in_cell:
            self._cell_parts.append(clean)


def parse_html(html_content: str) -> LightweightDOMParser:
    p = LightweightDOMParser()
    p.feed(html_content)
    p.close()
    return p


# ==============================================================================
# HTTP, JSON EXTRACTION & DATABASE I/O
# ==============================================================================
def http_get_text(url: str, timeout: int = 18) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_get_json(url: str, timeout: int = 18) -> Dict[str, Any]:
    req = Request(url, headers={"Accept": "application/json"})
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def http_post_json(url: str, payload: Dict[str, Any], timeout: int = 45) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def extract_first_json_object(raw_text: str) -> Optional[Dict[str, Any]]:
    if not raw_text:
        return None
    cleaned = re.sub(r"```(?:json)?", "", raw_text).replace("```", "").strip()
    try:
        obj = json.loads(cleaned)
        if isinstance(obj, dict):
            return obj
    except Exception:
        pass

    start = cleaned.find("{")
    while start != -1:
        depth = 0
        in_str = False
        esc = False
        for idx in range(start, len(cleaned)):
            ch = cleaned[idx]
            if esc:
                esc = False
                continue
            if ch == "\\" and in_str:
                esc = True
                continue
            if ch == '"':
                in_str = not in_str
                continue
            if not in_str:
                if ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                    if depth == 0:
                        candidate = cleaned[start : idx + 1]
                        try:
                            obj = json.loads(candidate)
                            if isinstance(obj, dict):
                                return obj
                        except Exception:
                            break
        start = cleaned.find("{", start + 1)
    return None


def load_target_websites() -> List[Dict[str, str]]:
    env_val = os.getenv("SNB_TARGET_SITES_JSON", "").strip()
    if env_val:
        return json.loads(env_val)
    return DEFAULT_TARGET_WEBSITES


def load_database(path: Path = DB_PATH) -> Dict[str, Any]:
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        data.setdefault("schema_version", "3.4")
        data.setdefault("retention_days", RETENTION_DAYS)
        data.setdefault("locked_keys", {})
        data.setdefault("processed_urls", {})
        data.setdefault("exams", {})
        return data
    return {
        "schema_version": "3.4",
        "retention_days": RETENTION_DAYS,
        "window_start_iso": cutoff_dt.strftime("%Y-%m-%d"),
        "window_end_iso": cur_dt.strftime("%Y-%m-%d"),
        "last_synced_ist": now_ist_str(),
        "last_checked_ist": now_ist_str(),
        "stats": {"verified_exams": 0, "locked_shifts": 0, "locked_keys_count": 0},
        "locked_keys": {},
        "processed_urls": {},
        "exams": {},
    }


def save_database(db: Dict[str, Any], path: Path = DB_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    ts = now_ist_str()
    db["schema_version"] = "3.4"
    db["retention_days"] = RETENTION_DAYS
    db["window_start_iso"] = cutoff_dt.strftime("%Y-%m-%d")
    db["window_end_iso"] = cur_dt.strftime("%Y-%m-%d")
    db["last_synced_ist"] = ts
    db["last_checked_ist"] = ts

    total_exams = 0
    total_shifts = 0
    for ex in db["exams"].values():
        valid_dates = [d for d, dobj in ex.get("dates", {}).items() if dobj.get("shifts")]
        if valid_dates:
            total_exams += 1
            for d in valid_dates:
                total_shifts += len(ex["dates"][d]["shifts"])
    db["stats"] = {
        "verified_exams": total_exams,
        "locked_shifts": total_shifts,
        "locked_keys_count": len(db["locked_keys"]),
    }
    path.write_text(json.dumps(db, indent=2, ensure_ascii=False), encoding="utf-8")


def log_quarantine(record: Dict[str, Any], reason: str, path: Path = QUARANTINE_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    existing: List[Dict[str, Any]] = []
    if path.exists():
        try:
            existing = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            existing = []
    existing.append({"timestamp_ist": now_ist_str(), "reason": reason, "record": record})
    path.write_text(json.dumps(existing[-300:], indent=2, ensure_ascii=False), encoding="utf-8")


# ==============================================================================
# LIVE GEMINI MODEL DISCOVERY & FALLBACK ROTATOR
# ==============================================================================
def normalize_model_name(name: str) -> str:
    n = (name or "").strip()
    return n[len("models/"):] if n.startswith("models/") else n


def build_gemini_model_chain() -> List[str]:
    global _MODEL_CHAIN
    if _MODEL_CHAIN is not None:
        return _MODEL_CHAIN

    chain: List[str] = []

    def add_unique(m: str) -> None:
        clean = normalize_model_name(m)
        if clean and clean not in chain and clean not in _DEAD_MODELS:
            chain.append(clean)

    if ENV_GEMINI_MODEL:
        add_unique(ENV_GEMINI_MODEL)
    add_unique(DEFAULT_GEMINI_MODEL)
    add_unique("gemini-flash-latest")
    add_unique("gemini-flash-lite-latest")

    if GEMINI_API_KEY:
        try:
            meta = http_get_json(
                f"https://generativelanguage.googleapis.com/v1beta/models?key={GEMINI_API_KEY}&pageSize=100",
                timeout=15,
            )
            discovered: List[str] = []
            for item in meta.get("models", []):
                if "generateContent" not in (item.get("supportedGenerationMethods") or []):
                    continue
                nm = normalize_model_name(item.get("name", ""))
                low = nm.lower()
                if "gemini" not in low or "flash" not in low:
                    continue
                if any(bad in low for bad in ("embedding", "imagen", "veo", "tts", "audio", "live", "thinking", "vision", "learnlm")):
                    continue
                if low == "gemini-2.5-flash":
                    continue
                discovered.append(nm)
            for nm in sorted(discovered, reverse=True):
                add_unique(nm)
        except Exception as exc:
            print(f"[WARN] Live model discovery failed: {exc}")

    _MODEL_CHAIN = chain
    print(f"[MODELS] Active fallback chain: {_MODEL_CHAIN[:6]}")
    return _MODEL_CHAIN


def call_gemini_json(prompt: str, use_search: bool = False) -> Optional[Dict[str, Any]]:
    global _ACTIVE_MODEL, _GEMINI_CALLS_USED
    if not GEMINI_API_KEY:
        return None
    if time_budget_exceeded(margin_sec=15):
        print("[BUDGET] Runtime cap reached; skipping further Gemini calls.")
        return None
    if _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
        print(f"[BUDGET] Gemini call cap ({MAX_GEMINI_CALLS}) reached for this run.")
        return None

    chain = build_gemini_model_chain()
    ordered = ([_ACTIVE_MODEL] if _ACTIVE_MODEL and _ACTIVE_MODEL not in _DEAD_MODELS else []) + [
        m for m in chain if m != _ACTIVE_MODEL and m not in _DEAD_MODELS
    ]

    for model_name in ordered:
        if use_search and ENABLE_SEARCH_GROUNDING and model_name in _SEARCH_UNSUPPORTED_MODELS:
            continue
        if time_budget_exceeded(margin_sec=10):
            return None

        endpoint = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={GEMINI_API_KEY}"
        )
        gen_cfg: Dict[str, Any] = {"temperature": 0.0}
        payload: Dict[str, Any] = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": gen_cfg,
        }
        if use_search and ENABLE_SEARCH_GROUNDING:
            payload["tools"] = [{"google_search": {}}]
        else:
            gen_cfg["responseMimeType"] = "application/json"

        _GEMINI_CALLS_USED += 1
        try:
            resp = http_post_json(endpoint, payload, timeout=40)
            candidates = resp.get("candidates") or []
            if not candidates:
                print(f"[WARN] Gemini ({model_name}, search={use_search}) returned 0 candidates.")
                return None
            parts = candidates[0].get("content", {}).get("parts", [])
            raw = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text"))
            parsed = extract_first_json_object(raw)
            if parsed is not None:
                _ACTIVE_MODEL = model_name
                return parsed
            print(f"[WARN] Gemini ({model_name}, search={use_search}) JSON parse failed. Sample: {raw[:160]!r}")
            return None
        except urllib.error.HTTPError as exc:
            body = ""
            try:
                body = exc.read().decode("utf-8", errors="ignore")[:260]
            except Exception:
                pass
            print(f"[WARN] Gemini HTTP {exc.code} on {model_name} (search={use_search}): {body}")
            if exc.code == 404 or "no longer available" in body.lower():
                _DEAD_MODELS.add(model_name)
                if _ACTIVE_MODEL == model_name:
                    _ACTIVE_MODEL = None
                continue
            if exc.code == 400 and use_search and ("tool" in body.lower() or "search" in body.lower()):
                _SEARCH_UNSUPPORTED_MODELS.add(model_name)
                continue
            if exc.code in (429, 503):
                continue
            return None
        except Exception as exc:
            print(f"[WARN] Gemini error on {model_name} (search={use_search}): {exc}")
            continue

    print("[WARN] All candidate Gemini models exhausted for this request.")
    return None


# ==============================================================================
# AI-2: NARROW AI — CANONICAL NORMALIZER, ALIAS MERGER & NOISE FILTER
# ==============================================================================
NOISE_PATTERNS = [
    r"\[\s*LIVE\s*\]",
    r"\bLIVE\b",
    r"★",
    r"\(\s*\d{4}-\d{2}-\d{2}\s*\)",
    r"\bQuestion\s+Paper\b.*",
    r"\bCheck\s+Answer\s+Key\b.*",
    r"\bAnswer\s+Key\b.*",
    r"\bMemory\s+Based\b.*",
    r"\bExam\s+Analysis\b.*",
    r"\bExpected\s+Cut[\s-]*Off\b.*",
    r"\bCut[\s-]*Off\b.*",
    r"\bGood\s+Attempts\b.*",
    r"\bShift\s*[\-:]?\s*\d+.*",
    r"\bAll\s+Shifts\b.*",
    r"\bPDF\s+Download\b.*",
    r"\bOut\b\s*[,:\-].*",
    r"\bOut\b$",
    r"[,|:\-&–—]+$",
]

REJECT_TITLE_KEYWORDS = [
    "admit card download",
    "notification pdf",
    "apply online",
    "syllabus pdf",
    "salary structure",
    "eligibility criteria",
    "how to apply",
    "vacancy details",
    "question paper",
    "check answer key",
]

REQUIRED_CUTOFF_SIGNALS = [
    "cut off", "cut-off", "cutoff", "expected cut", "exam analysis", "good attempts"
]

ACRONYM_FIX = {
    "ibps": "IBPS", "rrb": "RRB", "sbi": "SBI", "ssc": "SSC", "cgl": "CGL",
    "chsl": "CHSL", "cpo": "CPO", "mts": "MTS", "gd": "GD", "je": "JE",
    "alp": "ALP", "ntpc": "NTPC", "cbt": "CBT", "po": "PO", "so": "SO",
    "ao": "AO", "uiic": "UIIC", "nicl": "NICL", "lic": "LIC", "rbi": "RBI",
    "upsc": "UPSC", "uppcs": "UPPCS", "upsssc": "UPSSSC", "pet": "PET",
    "ctet": "CTET", "stet": "STET", "ugc": "UGC", "net": "NET", "tnpsc": "TNPSC",
    "bpsc": "BPSC", "rpsc": "RPSC", "nda": "NDA", "cds": "CDS", "afcat": "AFCAT",
}

CANONICAL_ALIAS_MAP = {
    "rrb alp": "RRB ALP CBT 1",
    "rrb alp cbt 1": "RRB ALP CBT 1",
    "ibps rrb office assistant": "IBPS RRB Clerk",
    "ibps rrb clerk": "IBPS RRB Clerk",
    "ibps rrb officer scale 1": "IBPS RRB PO",
    "ibps rrb po": "IBPS RRB PO",
    "ibps clerk": "IBPS Clerk Prelims",
    "ibps clerk prelims": "IBPS Clerk Prelims",
    "ugc net commerce": "UGC NET",
}


def smart_title_case(text: str) -> str:
    out = []
    for tok in text.split():
        low = tok.lower()
        if low in ACRONYM_FIX:
            out.append(ACRONYM_FIX[low])
        elif re.fullmatch(r"[ivx]+", low):
            out.append(tok.upper())
        else:
            out.append(tok[0].upper() + tok[1:].lower() if tok else "")
    return " ".join(out)


def normalize_exam_identity(raw_title: str, page_text: str = "") -> Optional[Tuple[str, str, int]]:
    low_t = raw_title.lower()
    low_intro = page_text[:2000].lower()

    if any(bad in low_t for bad in REJECT_TITLE_KEYWORDS):
        if "cut off" not in low_t and "cut-off" not in low_t and "cutoff" not in low_t:
            return None
    if not any(sig in low_t or sig in low_intro for sig in REQUIRED_CUTOFF_SIGNALS):
        return None

    ym = re.search(r"\b(202[4-9])\b", raw_title) or re.search(r"\b(202[4-9])\b", page_text[:1000])
    if not ym:
        return None
    exam_year = int(ym.group(1))

    # Reject previous-year exams immediately unless we are in early Jan (within 20 days of Dec!)
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    valid_years = {cutoff_dt.year, cur_dt.year}
    # Allow exam_year to be at most 1 year behind only if conducted in current 20-day window (e.g. 2025 recruitment exam held in Dec 2026)
    if exam_year < cutoff_dt.year - 1:
        return None

    cleaned = raw_title
    cleaned = re.sub(
        r"\s*[\-|–—]\s*(?:Adda247|Testbook|Oliveboard|Guidely|CareerPower|BankersAdda|SSCAdda|Jagran Josh).*$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    for pat in NOISE_PATTERNS:
        cleaned = re.sub(pat, "", cleaned, flags=re.IGNORECASE)

    cleaned = re.sub(
        r"\b\d{1,2}(?:st|nd|rd|th)?\s+"
        r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
        r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
        r"(?:\s*,?\s*202\d)?\b",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
        r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
        r"\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*202\d)?\b",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\b202\d\b", "", cleaned)
    cleaned = re.sub(r"[^A-Za-z0-9\s\-]", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" -")

    words = cleaned.split()
    if len(words) < 2 or len(words) > 6:
        return None

    base = CANONICAL_ALIAS_MAP.get(cleaned.lower(), smart_title_case(cleaned))
    canonical_name = f"{base} {exam_year}"
    exam_id = re.sub(r"[^a-z0-9]+", "_", canonical_name.lower()).strip("_")
    return exam_id, canonical_name, exam_year


# ==============================================================================
# AI-3: MULTI-FORMAT DATE DISAMBIGUATOR (STRICT LAST 20 DAYS ONLY!)
# ==============================================================================
MON_REGEX = (
    r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
    r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
)
DMY_PAT = rf"\b(\d{{1,2}})(?:st|nd|rd|th)?\s+{MON_REGEX}(?:\s*,?\s*(202\d))?\b"
MDY_PAT = rf"\b{MON_REGEX}\s+(\d{{1,2}})(?:st|nd|rd|th)?(?:\s*,?\s*(202\d))?\b"
NUM_DMY_PAT = r"\b(\d{1,2})[/\-](\d{1,2})[/\-](202\d)\b"


def parse_ymd_in_window(y: int, m: int, d: int) -> Optional[str]:
    try:
        iso = datetime(y, m, d).strftime("%Y-%m-%d")
    except ValueError:
        return None
    # STRICT 20-DAY GATE: reject anything older than 20 days OR in the future!
    if not is_date_within_retention_window(iso, RETENTION_DAYS):
        return None
    return iso


def extract_dates_from_text_snippet(snippet: str, default_year: int) -> List[str]:
    found: List[str] = []
    for m in re.finditer(DMY_PAT, snippet, flags=re.IGNORECASE):
        mon = MONTH_MAP.get(m.group(2).lower().strip("."))
        if mon:
            iso = parse_ymd_in_window(int(m.group(3)) if m.group(3) else default_year, mon, int(m.group(1)))
            if iso and iso not in found:
                found.append(iso)
    for m in re.finditer(MDY_PAT, snippet, flags=re.IGNORECASE):
        mon = MONTH_MAP.get(m.group(1).lower().strip("."))
        if mon:
            iso = parse_ymd_in_window(int(m.group(3)) if m.group(3) else default_year, mon, int(m.group(2)))
            if iso and iso not in found:
                found.append(iso)
    for m in re.finditer(NUM_DMY_PAT, snippet):
        iso = parse_ymd_in_window(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        if iso and iso not in found:
            found.append(iso)
    return found


def extract_explicit_exam_dates(title: str, body_text: str, exam_year: int) -> List[str]:
    dates: List[str] = []
    for iso in extract_dates_from_text_snippet(title, exam_year):
        if iso not in dates:
            dates.append(iso)

    conducted_snippets = re.findall(
        r"(?:exam\s+(?:was\s+)?(?:held|conducted|organized)\s+on|"
        r"conducted\s+on|"
        r"held\s+on|"
        r"shift\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"exam\s+date[:\-\s]+)([^\n\.]{0,120})",
        body_text,
        flags=re.IGNORECASE,
    )
    for snip in conducted_snippets:
        for iso in extract_dates_from_text_snippet(snip, exam_year):
            if iso not in dates:
                dates.append(iso)
    return sorted(dates)


# ==============================================================================
# AI-1: AGENTIC SCHEDULE DISCOVERY & GROUNDED CUT-OFF DISCOVERY (LAST 20 DAYS!)
# ==============================================================================
def discover_verified_exam_schedule(
    db: Dict[str, Any], exam_id: str, canonical_name: str, exam_year: int
) -> Optional[Dict[str, Any]]:
    existing = db.get("exams", {}).get(exam_id, {}).get("verified_schedule")
    if existing and existing.get("dates"):
        kept = [d for d in existing["dates"] if is_date_within_retention_window(d, RETENTION_DAYS)]
        if kept:
            return existing
    if not GEMINI_API_KEY:
        return None

    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    min_d = cutoff_dt.strftime("%Y-%m-%d")
    max_d = cur_dt.strftime("%Y-%m-%d")

    prompt = f"""
You are an Agentic Indian Government Exam Schedule Verifier.
Search and verify the ACTUAL conducted exam dates and exact shift count per date for:
Exam: {canonical_name} (Year: {exam_year})
STRICT ALLOWED DATE WINDOW (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}

Rules:
- Return ONLY real conducted dates strictly between {min_d} and {max_d}.
- NEVER return dates older than {min_d} (no 2025 or old months!) and NEVER return future dates after {max_d}.
- NEVER guess or fabricate dates. If not conducted in this {RETENTION_DAYS}-day window, return "schedule_verified": false and "dates": [].
- Respond with ONLY a valid JSON object:
{{
  "exam_name": "{canonical_name}",
  "schedule_verified": true,
  "dates": ["YYYY-MM-DD"],
  "shifts_per_date": {{"YYYY-MM-DD": 4}},
  "source_note": "short citation"
}}
"""
    res = call_gemini_json(prompt, use_search=True)
    if not res or not res.get("schedule_verified") or not res.get("dates"):
        return None

    valid_dates: List[str] = []
    valid_shifts: Dict[str, int] = {}
    for d in res.get("dates", []):
        if is_date_within_retention_window(d, RETENTION_DAYS):
            cnt = max(1, min(4, int((res.get("shifts_per_date") or {}).get(d, 4))))
            valid_dates.append(d)
            valid_shifts[d] = cnt

    if not valid_dates:
        return None

    return {
        "dates": sorted(set(valid_dates)),
        "shifts_per_date": valid_shifts,
        "source_note": str(res.get("source_note", "")),
        "verified_at_ist": now_ist_str(),
    }


def agentic_discover_recent_conducted_cutoffs(
    db: Dict[str, Any], target_exam: str = ""
) -> int:
    if not GEMINI_API_KEY or not ENABLE_SEARCH_GROUNDING:
        print("[INFO] Skipping direct agentic discovery (GEMINI_API_KEY missing or grounding disabled).")
        return 0

    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    min_d = cutoff_dt.strftime("%Y-%m-%d")
    max_d = cur_dt.strftime("%Y-%m-%d")
    focus = (
        f'Focus strictly on this exam: "{target_exam}".'
        if target_exam
        else f"Find Indian government exams ACTUALLY conducted strictly between {min_d} and {max_d} (LAST {RETENTION_DAYS} DAYS ONLY) that have published shift-wise expected cut-off predictions on trusted Indian portals (Adda247, Testbook, Oliveboard, Guidely, BankersAdda, SSCAdda, CareerPower)."
    )
    already_locked_sample = list(db.get("locked_keys", {}).keys())[:60]

    prompt = f"""
You are a strict Indian Government Exam Cut-Off Verification Agent.
Current IST Date & Time: {now_ist_str()}
STRICT ALLOWED EXAM CONDUCTED WINDOW (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}
{focus}

Already locked (exam_id::date::shift) keys (DO NOT repeat these):
{json.dumps(already_locked_sample)}

STRICT ZERO-HALLUCINATION & 20-DAY WINDOW RULES:
1. Include an exam ONLY if you verify via web search that it was ACTUALLY conducted on a date strictly between {min_d} and {max_d}.
2. NEVER return any exam from 2025 or any date earlier than {min_d}! NEVER use today's date unless the exam actually took place today!
3. If NO Indian govt exam with published shift-wise cut-offs was conducted between {min_d} and {max_d}, return {{"exams": []}}.
4. Use canonical exam name + year format ONLY (e.g., "IBPS RRB Clerk 2026", "SSC CGL 2026").
5. Include exact source_site and real source_url (starting with https://).
6. If shift_timing is not confirmed by search results, return "" (empty string).
7. Return ONLY valid JSON:
{{
  "exams": [
    {{
      "exam_name": "IBPS RRB Clerk 2026",
      "exam_year": {cur_dt.year},
      "verified_dates": ["YYYY-MM-DD"],
      "shifts_per_date": {{"YYYY-MM-DD": 4}},
      "source_note": "citation",
      "shifts": [
        {{
          "exam_date": "YYYY-MM-DD",
          "shift_no": 1,
          "shift_timing": "09:00 AM - 10:00 AM",
          "difficulty": "Easy to Moderate",
          "good_attempts": "72 - 78",
          "source_site": "Adda247",
          "source_url": "https://...",
          "cutoffs": {{
            "UR": {{"min": 72.0, "max": 76.0}},
            "OBC": {{"min": 69.0, "max": 73.0}},
            "EWS": {{"min": 70.0, "max": 74.0}},
            "SC": {{"min": 63.0, "max": 67.0}},
            "ST": {{"min": 56.0, "max": 60.0}}
          }}
        }}
      ]
    }}
  ]
}}
"""
    print(f"[AGENTIC-SEARCH] Grounded search strictly within {min_d} .. {max_d} (Last {RETENTION_DAYS} days)...")
    res = call_gemini_json(prompt, use_search=True)
    if not res or not isinstance(res.get("exams"), list):
        print("[AGENTIC-SEARCH] No verifiable JSON returned.")
        return 0

    newly_saved = 0
    for ex_item in res["exams"]:
        raw_name = str(ex_item.get("exam_name", "")).strip()
        year_val = ex_item.get("exam_year")
        if not raw_name or not year_val:
            continue
        try:
            exam_year = int(year_val)
        except Exception:
            continue
        clean_base = re.sub(r"\b202\d\b", "", raw_name).strip()
        clean_base = CANONICAL_ALIAS_MAP.get(clean_base.lower(), smart_title_case(clean_base))
        canonical_name = f"{clean_base} {exam_year}"
        exam_id = re.sub(r"[^a-z0-9]+", "_", canonical_name.lower()).strip("_")

        if is_exam_fully_locked(db, exam_id):
            print(f"  [EXAM-COMPLETE-SKIP] {canonical_name}")
            continue

        sched_dates = []
        sched_shifts: Dict[str, int] = {}
        for d in ex_item.get("verified_dates", []):
            if is_date_within_retention_window(d, RETENTION_DAYS):
                cnt = max(1, min(4, int((ex_item.get("shifts_per_date") or {}).get(d, 4))))
                sched_dates.append(d)
                sched_shifts[d] = cnt
        if not sched_dates:
            print(f"  [REJECTED-OUTSIDE-20D] {canonical_name}: no dates within {min_d}..{max_d}")
            continue

        sched = {
            "dates": sorted(set(sched_dates)),
            "shifts_per_date": sched_shifts,
            "source_note": str(ex_item.get("source_note", "")),
            "verified_at_ist": now_ist_str(),
        }

        for s in ex_item.get("shifts", []):
            ed = str(s.get("exam_date", "")).strip()
            src_url = str(s.get("source_url", "")).strip()
            src_site = str(s.get("source_site", "WebSearch")).strip() or "WebSearch"
            if not ed or not src_url.startswith("http"):
                continue
            try:
                shift_no = int(s.get("shift_no", 0))
            except Exception:
                continue
            rec = {
                "shift_no": shift_no,
                "shift_timing": str(s.get("shift_timing", "") or ""),
                "difficulty": str(s.get("difficulty", "Verified Analysis") or "Verified Analysis"),
                "good_attempts": str(s.get("good_attempts", "") or ""),
                "cutoffs": s.get("cutoffs") or {},
                "extraction_mode": "OPTION_B_AGENTIC_SEARCH",
            }
            saved, msg = upsert_verified_shift(
                db, exam_id, canonical_name, exam_year, ed,
                rec, src_site, src_url, sched, set(), [ed]
            )
            print(f"  [AGENTIC-SEARCH] {msg}")
            if saved:
                newly_saved += 1
    return newly_saved


# ==============================================================================
# AI-5A: OPTION A — DETERMINISTIC HTML & TABLE CUT-OFF EXTRACTOR
# ==============================================================================
CAT_ALIASES = {
    "UR": ["ur", "general", "gen", "unreserved"],
    "OBC": ["obc", "obc-ncl", "obc (ncl)", "bc"],
    "EWS": ["ews"],
    "SC": ["sc"],
    "ST": ["st"],
}


def parse_cutoff_range(cell_text: str) -> Optional[Dict[str, float]]:
    nums = [float(x) for x in re.findall(r"\b(\d{1,3}(?:\.\d{1,2})?)\b", cell_text)]
    if not nums:
        return None
    if len(nums) == 1:
        return {"min": nums[0], "max": nums[0]}
    lo, hi = min(nums[0], nums[1]), max(nums[0], nums[1])
    if hi - lo > 40:
        return None
    return {"min": lo, "max": hi}


def option_a_extract_from_dom(
    dom: LightweightDOMParser, title: str, body_text: str
) -> Optional[Dict[str, Any]]:
    shift_m = (
        re.search(r"\bshift[\s\-:]*([1-4])\b", title, flags=re.IGNORECASE)
        or re.search(r"\bshift[\s\-:]*([1-4])\b", body_text[:1200], flags=re.IGNORECASE)
    )
    if not shift_m:
        return None
    shift_no = int(shift_m.group(1))

    tm = re.search(
        r"\b(\d{1,2}:\d{2}\s*(?:AM|PM)\s*[\-–to]+\s*\d{1,2}:\d{2}\s*(?:AM|PM))\b",
        body_text[:2500],
        flags=re.IGNORECASE,
    )
    shift_timing = re.sub(r"\s+", " ", tm.group(1).upper()) if tm else ""

    dm = re.search(
        r"\b(Easy to Moderate|Moderate to Difficult|Moderate to Tough|Easy|Moderate|Difficult)\b",
        body_text[:3000],
        flags=re.IGNORECASE,
    )
    difficulty = dm.group(1).title() if dm else "Verified Analysis"

    gm = re.search(
        r"good\s+attempts?[^\d]{0,30}(\d{2,3}\s*[\-–]\s*\d{2,3})",
        body_text[:4000],
        flags=re.IGNORECASE,
    )
    good_attempts = gm.group(1) if gm else ""

    cutoffs: Dict[str, Dict[str, float]] = {}
    for table in dom.tables:
        t_low = " ".join(" ".join(r) for r in table).lower()
        if not any(k in t_low for k in ("cut", "general", "obc", "ews", "ur")):
            continue
        for row in table:
            if len(row) < 2:
                continue
            label = row[0].lower().strip()
            for std_cat, aliases in CAT_ALIASES.items():
                if any(re.fullmatch(rf"{re.escape(a)}(?:\s*\([^)]*\))?", label) for a in aliases):
                    rng = parse_cutoff_range(row[1])
                    if rng:
                        cutoffs[std_cat] = rng

    if "UR" not in cutoffs or len(cutoffs) < 2:
        return None

    return {
        "shift_no": shift_no,
        "shift_timing": shift_timing,
        "difficulty": difficulty,
        "good_attempts": good_attempts,
        "cutoffs": cutoffs,
        "extraction_mode": "OPTION_A_DOM_TABLE",
    }


# ==============================================================================
# AI-5B: OPTION B — AGENTIC LLM FALLBACK (STRICT LAST 20 DAYS!)
# ==============================================================================
def option_b_agentic_extract(
    title: str,
    url: str,
    body_text: str,
    canonical_name: str,
    verified_schedule: Optional[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    if not GEMINI_API_KEY:
        return []

    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    min_d = cutoff_dt.strftime("%Y-%m-%d")
    max_d = cur_dt.strftime("%Y-%m-%d")
    sched_hint = json.dumps(verified_schedule, ensure_ascii=False) if verified_schedule else "Not pre-verified"

    prompt = f"""
You are a strict Indian Government Exam Cut-Off Extraction Agent (Option B).
Extract ONLY real shift-wise cut-off predictions EXPLICITLY stated in the article below.

Canonical Exam: {canonical_name}
Allowed Exam Date Window (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}
Verified Schedule Hint: {sched_hint}
Source URL: {url}
Article Title: {title}
Article Text:
{body_text[:9500]}

STRICT RULES:
1. NEVER use today's date or article publish/update date as exam_date.
2. ONLY include records whose exact exam_date is strictly between {min_d} and {max_d}. If the exam was held before {min_d}, return {{"records": []}}.
3. Include a record ONLY if BOTH exact exam_date (YYYY-MM-DD) AND shift_no (1..4) AND numeric category cut-offs appear in the text.
4. If shift_timing is NOT written in the article, return "" — NEVER invent timings.
5. Provide exact short "evidence_quote" proving exam_date and shift_no.

Return STRICT JSON:
{{
  "records": [
    {{
      "exam_date": "YYYY-MM-DD",
      "shift_no": 1,
      "shift_timing": "",
      "difficulty": "Easy to Moderate",
      "good_attempts": "76 - 82",
      "cutoffs": {{
        "UR": {{"min": 74.0, "max": 78.0}},
        "OBC": {{"min": 71.0, "max": 75.0}},
        "EWS": {{"min": 72.0, "max": 76.0}},
        "SC": {{"min": 65.0, "max": 69.0}},
        "ST": {{"min": 58.0, "max": 62.0}}
      }},
      "evidence_quote": "exact quote"
    }}
  ]
}}
"""
    res = call_gemini_json(prompt, use_search=False)
    if not res or not isinstance(res.get("records"), list):
        return []
    for r in res["records"]:
        r["extraction_mode"] = "OPTION_B_AGENTIC_LLM"
    return res["records"]


# ==============================================================================
# AI-6: INTEGRITY AUDITOR (ENFORCES STRICT 20-DAY WINDOW + ZERO FAKE DATA)
# ==============================================================================
def audit_record(
    rec: Dict[str, Any],
    exam_date: str,
    verified_schedule: Optional[Dict[str, Any]],
    pub_dates: Set[str],
    explicit_dates_from_text: List[str],
) -> Tuple[bool, str]:
    # 1. STRICT 20-DAY ROLLING WINDOW GATE
    if not is_date_within_retention_window(exam_date, RETENTION_DAYS):
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        return (
            False,
            f"Outside strict {RETENTION_DAYS}-day window ({cutoff_dt.strftime('%Y-%m-%d')}..{cur_dt.strftime('%Y-%m-%d')}): {exam_date}",
        )

    # 2. Anti-publish/crawl date spoofing
    if exam_date in pub_dates and exam_date not in explicit_dates_from_text:
        if not (verified_schedule and exam_date in verified_schedule.get("dates", [])):
            return False, f"Rejected unverified publish-date match: {exam_date}"

    # 3. Valid shift number + verified schedule bounds
    shift_no = rec.get("shift_no")
    if not isinstance(shift_no, int) or shift_no not in (1, 2, 3, 4):
        return False, f"Invalid shift_no: {shift_no}"

    if verified_schedule and verified_schedule.get("dates"):
        if exam_date not in verified_schedule["dates"]:
            return False, f"Date {exam_date} not in verified schedule {verified_schedule['dates']}"
        max_shifts = int(verified_schedule.get("shifts_per_date", {}).get(exam_date, 4))
        if shift_no > max_shifts:
            return False, f"Shift {shift_no} exceeds verified shifts ({max_shifts}) on {exam_date}"

    # 4. Numerical sanity checks
    cutoffs = rec.get("cutoffs") or {}
    if "UR" not in cutoffs:
        return False, "Missing UR category cut-off"
    ur_min = float(cutoffs["UR"]["min"])
    ur_max = float(cutoffs["UR"]["max"])
    if ur_min <= 0 or ur_max < ur_min or ur_max > 1000:
        return False, f"Invalid UR range: {ur_min}-{ur_max}"

    for cat, rng in cutoffs.items():
        lo, hi = float(rng["min"]), float(rng["max"])
        if lo <= 0 or hi < lo or hi > 1000:
            return False, f"Invalid {cat} range: {lo}-{hi}"
    for cat in ("SC", "ST"):
        if cat in cutoffs and float(cutoffs[cat]["min"]) > ur_max + 2.0:
            return False, f"Impossible ordering: {cat} ({cutoffs[cat]['min']}) > UR ({ur_max})"

    return True, "OK"


# ==============================================================================
# AI-4: IDEMPOTENCY LOCK GATEKEEPER
# ==============================================================================
def is_exam_fully_locked(db: Dict[str, Any], exam_id: str) -> bool:
    ex = db.get("exams", {}).get(exam_id)
    if not ex:
        return False
    sched = ex.get("verified_schedule")
    if not sched or not sched.get("dates"):
        return False
    for d in sched["dates"]:
        if not is_date_within_retention_window(d, RETENTION_DAYS):
            continue
        expected_shifts = int(sched.get("shifts_per_date", {}).get(d, 0))
        if expected_shifts <= 0:
            return False
        for s in range(1, expected_shifts + 1):
            if make_lock_key(exam_id, d, s) not in db["locked_keys"]:
                return False
    return True


def upsert_verified_shift(
    db: Dict[str, Any],
    exam_id: str,
    canonical_name: str,
    exam_year: int,
    exam_date: str,
    rec: Dict[str, Any],
    source_name: str,
    source_url: str,
    verified_schedule: Optional[Dict[str, Any]],
    pub_dates: Set[str],
    explicit_dates_from_text: List[str],
    quarantine_path: Path = QUARANTINE_PATH,
) -> Tuple[bool, str]:
    shift_no = int(rec["shift_no"])
    lock_key = make_lock_key(exam_id, exam_date, shift_no)

    if lock_key in db["locked_keys"]:
        return False, f"SKIP-LOCKED ({lock_key})"

    ok, reason = audit_record(rec, exam_date, verified_schedule, pub_dates, explicit_dates_from_text)
    if not ok:
        log_quarantine({"exam_id": exam_id, "exam_date": exam_date, "source_url": source_url, **rec}, reason, quarantine_path)
        return False, f"QUARANTINED ({reason})"

    exam_obj = db["exams"].setdefault(
        exam_id,
        {
            "exam_id": exam_id,
            "exam_name": canonical_name,
            "exam_year": exam_year,
            "verified_schedule": verified_schedule or {"dates": [], "shifts_per_date": {}},
            "dates": {},
        },
    )
    if verified_schedule and verified_schedule.get("dates"):
        exam_obj["verified_schedule"] = verified_schedule

    date_obj = exam_obj["dates"].setdefault(
        exam_date,
        {
            "date": exam_date,
            "display_date": format_display_date(exam_date),
            "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
            "shifts": {},
        },
    )

    date_obj["shifts"][f"shift_{shift_no}"] = {
        "shift_no": shift_no,
        "shift_label": f"Shift {shift_no}",
        "shift_timing": rec.get("shift_timing", ""),
        "difficulty": rec.get("difficulty", "Verified Analysis"),
        "good_attempts": rec.get("good_attempts", ""),
        "cutoffs": rec["cutoffs"],
        "sources": [{"site": source_name, "url": source_url}],
        "verified": True,
        "locked": True,
        "extraction_mode": rec.get("extraction_mode", "OPTION_A_DOM_TABLE"),
        "scraped_at_ist": now_ist_str(),
        "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
    }

    db["locked_keys"][lock_key] = {
        "saved_at_ist": now_ist_str(),
        "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
        "source_site": source_name,
        "source_url": source_url,
    }
    return True, f"SAVED-AND-LOCKED ({lock_key})"


# ==============================================================================
# LINK DISCOVERY (PORTAL HTML + GOOGLE NEWS RSS WITH `when:20d`)
# ==============================================================================
def discover_article_links(feed_url: str) -> List[Tuple[str, str]]:
    links: List[Tuple[str, str]] = []
    try:
        dom = parse_html(http_get_text(feed_url, timeout=16))
        seen: Set[str] = set()
        for txt, raw_href in dom.links:
            href = urljoin(feed_url, raw_href)
            if len(txt) < 12 or href in seen:
                continue
            low = f"{txt} {href}".lower()
            if any(sig in low for sig in REQUIRED_CUTOFF_SIGNALS):
                seen.add(href)
                links.append((txt, href))
    except Exception as exc:
        print(f"[WARN] HTML feed failed ({feed_url}): {exc}")
    return links[:25]


def parse_rss_links(xml_text: str) -> List[Tuple[str, str]]:
    items: List[Tuple[str, str]] = []
    try:
        root = ET.fromstring(xml_text)
        for item in root.findall(".//item"):
            title_el = item.find("title")
            link_el = item.find("link")
            if title_el is None or link_el is None:
                continue
            title = (title_el.text or "").strip()
            href = (link_el.text or "").strip()
            if title and href.startswith("http"):
                items.append((title, href))
    except Exception as exc:
        print(f"[WARN] RSS XML parse error: {exc}")
    return items[:20]


def discover_rss_links(query: str) -> List[Tuple[str, str]]:
    # Restrict Google News RSS strictly to the last 20 days using `when:20d`!
    q_windowed = f"{query} when:{RETENTION_DAYS}d"
    rss_url = f"https://news.google.com/rss/search?q={quote_plus(q_windowed)}&hl=en-IN&gl=IN&ceid=IN:en"
    try:
        return parse_rss_links(http_get_text(rss_url, timeout=16))
    except Exception as exc:
        print(f"[WARN] RSS fetch failed ({query}): {exc}")
        return []


def process_article_html(
    db: Dict[str, Any],
    raw_title: str,
    html_content: str,
    source_name: str,
    article_url: str,
    quarantine_path: Path = QUARANTINE_PATH,
) -> int:
    dom = parse_html(html_content)
    effective_title = re.sub(r"\s+", " ", " ".join(dom.h1_parts)).strip() or raw_title
    body_text = "\n".join(dom.body_chunks)

    ident = normalize_exam_identity(effective_title, body_text)
    if not ident:
        return 0
    exam_id, canonical_name, exam_year = ident

    if is_exam_fully_locked(db, exam_id):
        print(f"  [EXAM-COMPLETE-SKIP] All verified dates & shifts locked for {canonical_name}")
        db["processed_urls"][article_url] = now_ist().isoformat()
        return 0

    pub_dates = dom.meta_dates
    # Only keep explicit exam dates strictly within last 20 days!
    explicit_dates = extract_explicit_exam_dates(effective_title, body_text, exam_year)

    # Fast-reject old articles whose meta publish date is > 25 days old AND no date in last 20 days!
    if not explicit_dates and pub_dates:
        if all(not is_date_within_retention_window(pd, RETENTION_DAYS + 5) for pd in pub_dates):
            db["processed_urls"][article_url] = now_ist().isoformat()
            return 0

    verified_schedule = discover_verified_exam_schedule(db, exam_id, canonical_name, exam_year)
    saved_count = 0

    if len(explicit_dates) == 1:
        opt_a = option_a_extract_from_dom(dom, effective_title, body_text)
        if opt_a:
            saved, msg = upsert_verified_shift(
                db, exam_id, canonical_name, exam_year, explicit_dates[0],
                opt_a, source_name, article_url, verified_schedule, pub_dates, explicit_dates, quarantine_path
            )
            print(f"  [{source_name}] {msg}")
            if saved:
                saved_count += 1
            db["processed_urls"][article_url] = now_ist().isoformat()
            return saved_count

    for rec in option_b_agentic_extract(effective_title, article_url, body_text, canonical_name, verified_schedule):
        ed = rec.get("exam_date", "")
        if not ed or not rec.get("shift_no"):
            continue
        saved, msg = upsert_verified_shift(
            db, exam_id, canonical_name, exam_year, ed,
            rec, source_name, article_url, verified_schedule, pub_dates, explicit_dates, quarantine_path
        )
        print(f"  [{source_name}] {msg}")
        if saved:
            saved_count += 1

    db["processed_urls"][article_url] = now_ist().isoformat()
    return saved_count


def write_admin_telemetry_patch(db: Dict[str, Any]) -> None:
    patch_path = Path("/tmp/sn_v8_cutoff_admin_patch.json")
    payload = {
        "v8_cutoff_last_sync_ist": db.get("last_synced_ist", now_ist_str()),
        "v8_cutoff_verified_exams": db.get("stats", {}).get("verified_exams", 0),
        "v8_cutoff_locked_shifts": db.get("stats", {}).get("locked_shifts", 0),
        "v8_cutoff_retention_days": RETENTION_DAYS,
        "v8_cutoff_engine_mode": "V9_4_STRICT_20D_AUTOPURGE",
        "v8_cutoff_active_model": _ACTIVE_MODEL or ENV_GEMINI_MODEL or DEFAULT_GEMINI_MODEL,
    }
    try:
        patch_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def run_pipeline() -> None:
    db = load_database()
    target_exam_filter = os.getenv("TARGET_EXAM", "").strip().lower()
    force_refresh = os.getenv("FORCE_REFRESH", "false").strip().lower() == "true"
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)

    print(
        f"[BOOT] SNB V9.4 Cut-Off Engine | IST: {now_ist_str()} | "
        f"Strict Window: {cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')} ({RETENTION_DAYS}d) | "
        f"GEMINI_API_KEY: {'SET' if GEMINI_API_KEY else 'MISSING'}"
    )

    # STEP 0: INSTANT AUTOMATIC PERMANENT DELETE OF ALL >20-DAY EXPIRED DATA!
    purge_stats = purge_expired_records(db, RETENTION_DAYS)
    purged_total = purge_stats["purged_exams"] + purge_stats["purged_dates"] + purge_stats["purged_shifts"] + purge_stats["purged_locks"]
    if purged_total > 0:
        print(f"[AUTO-PURGE SUMMARY] Permanently deleted expired records: {purge_stats}")

    if force_refresh:
        print("[INFO] FORCE_REFRESH=true -> Re-checking feed URLs (active locked shifts within 20d stay protected).")
        db["processed_urls"] = {}

    newly_saved = 0
    total_links_checked = 0
    cur_yr = cur_dt.year

    # PASS 1: Direct HTML Portal Feeds
    for src in load_target_websites():
        if time_budget_exceeded(margin_sec=60):
            print("[BUDGET] Leaving HTML pass early to reserve time for Agentic Search.")
            break
        src_name, feed_url = src["name"], src["feed_url"]
        links = discover_article_links(feed_url)
        print(f"[SCAN-HTML] {src_name}: {len(links)} candidate links")
        for raw_title, article_url in links:
            if time_budget_exceeded(margin_sec=60):
                break
            if target_exam_filter and target_exam_filter not in f"{raw_title} {article_url}".lower():
                continue
            if article_url in db["processed_urls"]:
                continue
            total_links_checked += 1
            try:
                html_txt = http_get_text(article_url, timeout=16)
            except Exception as exc:
                print(f"  [WARN] Article fetch failed ({article_url}): {exc}")
                continue
            newly_saved += process_article_html(db, raw_title, html_txt, src_name, article_url)
            time.sleep(0.35)

    # PASS 2: Windowed Google News RSS (`when:20d`)
    if newly_saved == 0 and not time_budget_exceeded(margin_sec=50):
        rss_queries = (
            [f"{target_exam_filter} expected cut off {cur_yr}"]
            if target_exam_filter
            else [
                f"expected cut off exam analysis {cur_yr} IBPS OR RRB OR SBI",
                f"expected cut off exam analysis {cur_yr} SSC CGL OR CHSL OR CPO OR JE",
                f"expected cut off exam analysis {cur_yr} CTET OR UPPCS OR UPSSSC OR UGC NET",
            ]
        )
        for q in rss_queries:
            if time_budget_exceeded(margin_sec=50):
                break
            rss_items = discover_rss_links(q)
            print(f"[SCAN-RSS] '{q}': {len(rss_items)} items (last {RETENTION_DAYS}d)")
            for raw_title, article_url in rss_items:
                if time_budget_exceeded(margin_sec=50):
                    break
                if article_url in db["processed_urls"]:
                    continue
                total_links_checked += 1
                try:
                    html_txt = http_get_text(article_url, timeout=16)
                except Exception:
                    continue
                newly_saved += process_article_html(db, raw_title, html_txt, "GoogleNewsRSS", article_url)
                time.sleep(0.3)

    # PASS 3: Direct Search-Grounded Agentic Discovery (STRICT LAST 20 DAYS ONLY!)
    if ((newly_saved == 0 and db.get("stats", {}).get("locked_shifts", 0) == 0) or target_exam_filter) and not time_budget_exceeded(margin_sec=15):
        newly_saved += agentic_discover_recent_conducted_cutoffs(db, target_exam=target_exam_filter)

    # Final safety purge before saving
    purge_expired_records(db, RETENTION_DAYS)

    # Save immediately if ANY shift added OR ANY expired record permanently deleted OR DB empty
    if newly_saved > 0 or purged_total > 0 or not DB_PATH.exists() or len(db.get("locked_keys", {})) == 0:
        save_database(db)
        write_admin_telemetry_patch(db)
        print(
            f"[DONE] Newly locked: {newly_saved} | Permanently purged: {purged_total} | "
            f"Active locked shifts (last {RETENTION_DAYS}d): {db['stats']['locked_shifts']} | "
            f"Active model: {_ACTIVE_MODEL or 'none'} | Elapsed: {time.monotonic() - START_TIME:.1f}s"
        )
    else:
        print(
            f"[DONE] 0 new shifts, 0 expired (all active shifts within last {RETENTION_DAYS}d already locked). "
            f"Elapsed: {time.monotonic() - START_TIME:.1f}s"
        )


if __name__ == "__main__":
    run_pipeline()
