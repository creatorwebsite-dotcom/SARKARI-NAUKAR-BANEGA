#!/usr/bin/env python3
"""
Sarkari Naukar Banega — V9.8 Multi-Exam, Multi-Shift & Sectional Cut-Off Engine
===============================================================================
Drop-in replacement for v8_cutoff_engine.py (pure Python stdlib — zero pip crashes!).
Works directly with existing v8_cutoff_guard.yml (zero workflow edits needed).

Upgrades in V9.8:
  1. MULTI-EXAM & MULTI-SHIFT COVERAGE (Fixes "only 1 exam / 1 shift" issue):
     - Runs 2 compact grounded discovery calls (Batch 1: Banking/Insurance/Regulatory;
       Batch 2: SSC/Railways/Teaching/Police/State PSC) fed with real last-20-day
       Bing + Google News RSS headlines to find EVERY real exam conducted in the
       strict last-20-day window along with ALL its conducted dates & exact shifts/day.
     - Then runs focused per-exam grounded extraction for each discovered exam
       (and any existing exam with missing shifts) so ALL real dates & ALL shifts
       (Shift 1, Shift 2, Shift 3, Shift 4) are populated accurately.
  2. FULL ANALYTICS SCHEMA (ZERO DUMMY / ZERO HARDCODED):
     - Category-wise Overall Expected Cut-Offs (UR, OBC, EWS, SC, ST)
     - Overall Good Attempts & Difficulty Level
     - Sectional Good Attempts Breakdown (Section, Difficulty, Good Attempts, Max Marks)
     - Sectional Cut-Offs (ONLY when `has_sectional_cutoff == True` and real published
       sectional cut-off data exists for that exam — never fabricated!)
  3. ZERO-LLM OPTION A + 429 CIRCUIT BREAKER:
     - Parses WP RSS (`/feed/`) & direct articles (vertical tables, horizontal tables,
       sectional good attempts tables, inline text) with zero LLM calls.
     - Smart HTTP 429 circuit breaker prevents quota burn.
  4. STRICT 20-DAY ROLLING WINDOW + INSTANT PERMANENT AUTO-PURGE + PERMANENT LOCK:
     - Permanently deletes anything older than 20 days on every run.
     - Composite lock key `exam_id::YYYY-MM-DD::shift_N` stops duplicate re-scraping.
"""

import email.utils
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
from urllib.parse import parse_qs, quote_plus, unquote, urljoin, urlparse
from urllib.request import Request, urlopen

# ==============================================================================
# CONFIGURATION
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))
QUARANTINE_PATH = Path(os.getenv("SNB_QUARANTINE_PATH", "v8_cutoff_quarantine_log.json"))
RETENTION_DAYS = max(1, int(os.getenv("RETENTION_DAYS", "20")))

WP_RSS_FEEDS: List[Dict[str, str]] = [
    {"name": "Oliveboard", "rss_url": "https://www.oliveboard.in/blog/category/exam-analysis/feed/"},
    {"name": "CareerPower", "rss_url": "https://www.careerpower.in/blog/category/exam-analysis/feed/"},
    {"name": "Adda247", "rss_url": "https://www.adda247.com/jobs/category/exam-analysis/feed/"},
    {"name": "BankersAdda", "rss_url": "https://www.bankersadda.com/category/exam-analysis/feed/"},
    {"name": "SSCAdda", "rss_url": "https://www.sscadda.com/category/exam-analysis/feed/"},
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
ENABLE_SEARCH_GROUNDING = os.getenv("SNB_ENABLE_SEARCH_GROUNDING", "true").lower() == "true"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("SNB_MAX_RUNTIME_SECONDS", "250"))
MAX_GEMINI_CALLS = int(os.getenv("SNB_MAX_GEMINI_CALLS", "12"))
_GEMINI_CALLS_USED = 0

_MODEL_CHAIN: Optional[List[str]] = None
_ACTIVE_MODEL: Optional[str] = None
_DEAD_MODELS: Set[str] = set()
_QUOTA_MODELS: Set[str] = set()
_SEARCH_UNSUPPORTED_MODELS: Set[str] = set()
_CONSECUTIVE_429 = 0
_SEARCH_DISABLED_FOR_RUN = False
_GEMINI_DISABLED_FOR_RUN = False
_LAST_ERROR: str = ""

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
# TIME & STRICT 20-DAY ROLLING WINDOW HELPERS
# ==============================================================================
def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def window_bounds_ist(retention_days: int = RETENTION_DAYS) -> Tuple[datetime, datetime]:
    cur = now_ist()
    return cur - timedelta(days=retention_days), cur


def is_date_within_retention_window(iso_date: str, retention_days: int = RETENTION_DAYS) -> bool:
    try:
        exam_d = datetime.strptime(iso_date, "%Y-%m-%d").date()
    except ValueError:
        return False
    cutoff_dt, cur_dt = window_bounds_ist(retention_days)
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
# INSTANT AUTOMATIC PERMANENT DELETE (>20 DAYS EXPIRED)
# ==============================================================================
def purge_expired_records(db: Dict[str, Any], retention_days: int = RETENTION_DAYS) -> Dict[str, int]:
    cutoff_dt, cur_dt = window_bounds_ist(retention_days)
    purged_dates = purged_shifts = purged_exams = purged_locks = purged_urls = 0

    exams = db.get("exams", {})
    for exam_id in list(exams.keys()):
        ex_obj = exams[exam_id]
        dates_map = ex_obj.get("dates", {})

        for d_iso in list(dates_map.keys()):
            if not is_date_within_retention_window(d_iso, retention_days):
                shift_cnt = len(dates_map[d_iso].get("shifts", {}))
                del dates_map[d_iso]
                purged_dates += 1
                purged_shifts += shift_cnt
                print(f"  [AUTO-PURGE >{retention_days}d] Deleted {exam_id} :: {d_iso} ({shift_cnt} shift(s))")
                continue

            shifts_map = dates_map[d_iso].get("shifts", {})
            for sk in list(shifts_map.keys()):
                exp_iso = shifts_map[sk].get("expires_at_ist")
                if exp_iso:
                    try:
                        if datetime.fromisoformat(exp_iso) < cur_dt:
                            del shifts_map[sk]
                            purged_shifts += 1
                    except Exception:
                        pass
            if not shifts_map:
                del dates_map[d_iso]
                purged_dates += 1

        sched = ex_obj.get("verified_schedule")
        if isinstance(sched, dict) and isinstance(sched.get("dates"), list):
            kept_sd = [d for d in sched["dates"] if is_date_within_retention_window(d, retention_days)]
            sched["dates"] = kept_sd
            if isinstance(sched.get("shifts_per_date"), dict):
                sched["shifts_per_date"] = {k: v for k, v in sched["shifts_per_date"].items() if k in kept_sd}

        if not dates_map:
            del exams[exam_id]
            purged_exams += 1
            print(f"  [AUTO-PURGE-EXAM] Deleted expired exam: {exam_id}")

    locked_keys = db.get("locked_keys", {})
    for lk in list(locked_keys.keys()):
        parts = lk.split("::")
        if len(parts) < 2 or not is_date_within_retention_window(parts[1], retention_days):
            del locked_keys[lk]
            purged_locks += 1

    proc_urls = db.get("processed_urls", {})
    for u in list(proc_urls.keys()):
        ts_val = str(proc_urls[u] or "")
        try:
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
# HTTP, URL UNWRAPPING, JSON EXTRACTION & DATABASE I/O
# ==============================================================================
def unwrap_news_redirect_url(raw_url: str) -> str:
    try:
        parsed = urlparse(raw_url)
        if "bing.com" in parsed.netloc.lower() and "apiclick" in parsed.path.lower():
            qs = parse_qs(parsed.query)
            if qs.get("url"):
                target = unquote(qs["url"][0])
                if target.startswith("http"):
                    return target
    except Exception:
        pass
    return raw_url


def source_site_from_url(url: str, fallback: str = "WebPortal") -> str:
    try:
        host = urlparse(url).netloc.lower().replace("www.", "")
        if not host:
            return fallback
        known = {
            "adda247.com": "Adda247", "bankersadda.com": "BankersAdda",
            "sscadda.com": "SSCAdda", "testbook.com": "Testbook",
            "oliveboard.in": "Oliveboard", "guidely.in": "Guidely",
            "careerpower.in": "CareerPower", "jagranjosh.com": "Jagran Josh",
            "shiksha.com": "Shiksha", "prepp.in": "Prepp",
            "careers360.com": "Careers360", "collegedunia.com": "Collegedunia",
            "embibe.com": "Embibe", "pw.live": "Physics Wallah",
        }
        for dom_k, label in known.items():
            if host.endswith(dom_k):
                return label
        return host.split(".")[0].title()
    except Exception:
        return fallback


def http_get_text(url: str, timeout: int = 16) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_get_json(url: str, timeout: int = 16) -> Dict[str, Any]:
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


def load_database(path: Path = DB_PATH) -> Dict[str, Any]:
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        data.setdefault("schema_version", "3.8")
        data.setdefault("retention_days", RETENTION_DAYS)
        data.setdefault("locked_keys", {})
        data.setdefault("processed_urls", {})
        data.setdefault("exams", {})
        return data
    return {
        "schema_version": "3.8",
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
    db["schema_version"] = "3.8"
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
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                existing = loaded
            elif isinstance(loaded, dict):
                existing = loaded.get("quarantined", [])
        except Exception:
            existing = []
    existing.append({"timestamp_ist": now_ist_str(), "reason": reason, "record": record})
    payload = {"last_updated_ist": now_ist_str(), "quarantined": existing[-200:]}
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


def write_run_diagnostics(diag: Dict[str, Any], path: Path = QUARANTINE_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    quarantined: List[Dict[str, Any]] = []
    if path.exists():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(loaded, list):
                quarantined = loaded
            elif isinstance(loaded, dict):
                quarantined = loaded.get("quarantined", [])
        except Exception:
            quarantined = []
    payload = {
        "last_updated_ist": now_ist_str(),
        "last_run_diagnostics": diag,
        "quarantined": quarantined[-200:],
    }
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


# ==============================================================================
# QUOTA-SAFE GEMINI CLIENT WITH HTTP 429 CIRCUIT BREAKER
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
        if clean and clean not in chain and clean not in _DEAD_MODELS and clean not in _QUOTA_MODELS:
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
                timeout=14,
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
                if low in ("gemini-2.5-flash", "gemini-2.5-flash-lite"):
                    continue
                discovered.append(nm)
            for nm in sorted(discovered, reverse=True):
                add_unique(nm)
        except Exception as exc:
            print(f"[WARN] Live model discovery failed: {exc}")

    _MODEL_CHAIN = chain
    print(f"[MODELS] Active fallback chain: {_MODEL_CHAIN[:5]}")
    return _MODEL_CHAIN


def call_gemini_with_meta(
    prompt: str, use_search: bool = False
) -> Tuple[Optional[Dict[str, Any]], List[Dict[str, str]], List[str]]:
    global _ACTIVE_MODEL, _GEMINI_CALLS_USED, _LAST_ERROR, _CONSECUTIVE_429
    global _SEARCH_DISABLED_FOR_RUN, _GEMINI_DISABLED_FOR_RUN

    if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN:
        return None, [], []
    if use_search and _SEARCH_DISABLED_FOR_RUN:
        return None, [], []
    if time_budget_exceeded(margin_sec=12) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
        return None, [], []

    chain = build_gemini_model_chain()
    ordered = ([_ACTIVE_MODEL] if _ACTIVE_MODEL and _ACTIVE_MODEL not in _DEAD_MODELS and _ACTIVE_MODEL not in _QUOTA_MODELS else []) + [
        m for m in chain if m != _ACTIVE_MODEL and m not in _DEAD_MODELS and m not in _QUOTA_MODELS
    ]

    for model_name in ordered[:4]:
        if use_search and ENABLE_SEARCH_GROUNDING and model_name in _SEARCH_UNSUPPORTED_MODELS:
            continue
        if time_budget_exceeded(margin_sec=8) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
            return None, [], []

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
            resp = http_post_json(endpoint, payload, timeout=45)
            candidates = resp.get("candidates") or []
            if not candidates:
                return None, [], []

            _CONSECUTIVE_429 = 0
            cand = candidates[0]
            parts = cand.get("content", {}).get("parts", [])
            raw = "\n".join(p.get("text", "") for p in parts if isinstance(p, dict) and p.get("text"))

            g_sources: List[Dict[str, str]] = []
            g_meta = cand.get("groundingMetadata") or {}
            search_queries = [str(q) for q in (g_meta.get("webSearchQueries") or []) if q]
            for chunk in g_meta.get("groundingChunks") or []:
                web = chunk.get("web") or {}
                uri = str(web.get("uri", "")).strip()
                title = str(web.get("title", "")).strip() or "WebSource"
                if uri.startswith("http"):
                    g_sources.append({"site": title, "url": uri})

            parsed = extract_first_json_object(raw)
            if parsed is not None:
                _ACTIVE_MODEL = model_name
                time.sleep(2.5)  # Polite free-tier RPM spacing
                return parsed, g_sources, search_queries
            _LAST_ERROR = f"{model_name}: JSON parse failed ({raw[:100]})"
            print(f"[WARN] {_LAST_ERROR}")
            return None, g_sources, search_queries
        except urllib.error.HTTPError as exc:
            body = ""
            try:
                body = exc.read().decode("utf-8", errors="ignore")[:240]
            except Exception:
                pass
            _LAST_ERROR = f"HTTP {exc.code} on {model_name} (search={use_search}): {body[:110]}"
            print(f"[WARN] {_LAST_ERROR}")

            if exc.code == 404 or "no longer available" in body.lower():
                _DEAD_MODELS.add(model_name)
                if _ACTIVE_MODEL == model_name:
                    _ACTIVE_MODEL = None
                continue
            if exc.code == 429:
                _CONSECUTIVE_429 += 1
                if use_search:
                    _SEARCH_UNSUPPORTED_MODELS.add(model_name)
                    if _CONSECUTIVE_429 >= 2:
                        _SEARCH_DISABLED_FOR_RUN = True
                        print("[CIRCUIT-BREAKER] Search grounding hit HTTP 429 -> disabling search for this run.")
                        return None, [], []
                else:
                    _QUOTA_MODELS.add(model_name)
                    if _CONSECUTIVE_429 >= 3:
                        _GEMINI_DISABLED_FOR_RUN = True
                        print("[CIRCUIT-BREAKER] Gemini quota exhausted (429) -> Option A continues cleanly.")
                        return None, [], []
                time.sleep(3.5)
                continue
            if exc.code == 400 and use_search and ("tool" in body.lower() or "search" in body.lower()):
                _SEARCH_UNSUPPORTED_MODELS.add(model_name)
                continue
            if exc.code == 503:
                time.sleep(2.0)
                continue
            return None, [], []
        except Exception as exc:
            _LAST_ERROR = f"{model_name}: {exc}"
            print(f"[WARN] {_LAST_ERROR}")
            continue

    return None, [], []


def call_gemini_json(prompt: str, use_search: bool = False) -> Optional[Dict[str, Any]]:
    parsed, _, _ = call_gemini_with_meta(prompt, use_search=use_search)
    return parsed


# ==============================================================================
# AI-2: CANONICAL NORMALIZER, ALIAS MERGER & NOISE FILTER
# ==============================================================================
NOISE_PATTERNS = [
    r"\[\s*LIVE\s*\]", r"\bLIVE\b", r"★", r"\(\s*\d{4}-\d{2}-\d{2}\s*\)",
    r"\bQuestion\s+Paper\b.*", r"\bCheck\s+Answer\s+Key\b.*", r"\bAnswer\s+Key\b.*",
    r"\bMemory\s+Based\b.*", r"\bExam\s+Analysis\b.*", r"\bExpected\s+Cut[\s-]*Off\b.*",
    r"\bCut[\s-]*Off\b.*", r"\bGood\s+Attempts\b.*", r"\bShift\s*[\-:]?\s*\d+.*",
    r"\bAll\s+Shifts\b.*", r"\bPDF\s+Download\b.*", r"\bOut\b\s*[,:\-].*",
    r"\bOut\b$", r"\bCheck\s+Category[\s-]*Wise.*", r"\bCategory[\s-]*Wise.*",
    r"[,|:\-&–—]+$",
]

REJECT_TITLE_KEYWORDS = [
    "admit card download", "notification pdf", "apply online", "syllabus pdf",
    "salary structure", "eligibility criteria", "how to apply", "vacancy details",
    "question paper", "check answer key",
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
    "niacl": "NIACL", "nabard": "NABARD", "sebi": "SEBI", "rpf": "RPF", "dsssb": "DSSSB",
    "kvs": "KVS", "nvs": "NVS", "emrs": "EMRS", "htet": "HTET", "reet": "REET",
    "mppsc": "MPPSC", "ukpsc": "UKPSC", "mpsc": "MPSC", "cisf": "CISF", "bsf": "BSF",
    "crpf": "CRPF", "itbp": "ITBP", "esic": "ESIC", "epfo": "EPFO", "aai": "AAI",
    "cat": "CAT", "gate": "GATE", "clat": "CLAT", "isro": "ISRO", "drdo": "DRDO",
    "uppcl": "UPPCL", "jssc": "JSSC", "hssc": "HSSC", "ossc": "OSSC", "wbpsc": "WBPSC",
    "kpsc": "KPSC", "appsc": "APPSC", "tspsc": "TSPSC", "cgpsc": "CGPSC", "apfc": "APFC",
}

CANONICAL_ALIAS_MAP = {
    "rrb alp": "RRB ALP CBT 1",
    "rrb alp cbt 1": "RRB ALP CBT 1",
    "ibps rrb office assistant": "IBPS RRB Clerk",
    "ibps rrb clerk": "IBPS RRB Clerk",
    "ibps rrb clerk prelims": "IBPS RRB Clerk",
    "ibps rrb officer scale 1": "IBPS RRB PO",
    "ibps rrb po": "IBPS RRB PO",
    "ibps rrb po prelims": "IBPS RRB PO",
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


def canonicalize_exam_name(raw_name: str, exam_year: int) -> Tuple[str, str]:
    clean_base = re.sub(r"\b202\d\b", "", raw_name)
    clean_base = re.sub(r"[^A-Za-z0-9\s\-]", " ", clean_base)
    clean_base = re.sub(r"\s+", " ", clean_base).strip(" -")
    base = CANONICAL_ALIAS_MAP.get(clean_base.lower(), smart_title_case(clean_base))
    canonical_name = f"{base} {exam_year}"
    exam_id = re.sub(r"[^a-z0-9]+", "_", canonical_name.lower()).strip("_")
    return exam_id, canonical_name


def normalize_exam_identity(raw_title: str, page_text: str = "") -> Optional[Tuple[str, str, int]]:
    low_t = raw_title.lower()
    low_intro = page_text[:2000].lower()

    if any(bad in low_t for bad in REJECT_TITLE_KEYWORDS):
        if "cut off" not in low_t and "cut-off" not in low_t and "cutoff" not in low_t:
            return None
    if not any(sig in low_t or sig in low_intro for sig in REQUIRED_CUTOFF_SIGNALS):
        return None

    ym = re.search(r"\b(202[4-9])\b", raw_title) or re.search(r"\b(202[4-9])\b", page_text[:1200])
    if not ym:
        return None
    exam_year = int(ym.group(1))

    cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS)
    if exam_year < cutoff_dt.year - 1:
        return None

    cleaned = raw_title
    cleaned = re.sub(
        r"\s*[\-|–—]\s*(?:Adda247|Testbook|Oliveboard|Guidely|CareerPower|BankersAdda|SSCAdda|Jagran Josh|Shiksha|Careers360|Prepp|Collegedunia|Embibe|Live Hindustan|Times of India|Hindustan Times).*$",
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
    if len(words) < 2 or len(words) > 7:
        return None

    exam_id, canonical_name = canonicalize_exam_name(cleaned, exam_year)
    return exam_id, canonical_name, exam_year


# ==============================================================================
# AI-3: DATE DISAMBIGUATOR (STRICT LAST 20 DAYS ONLY)
# ==============================================================================
MON_REGEX = (
    r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
    r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
)
DMY_PAT = rf"\b(\d{{1,2}})(?:st|nd|rd|th)?[\s\-]+{MON_REGEX}(?:[\s,\-]+(202\d))?\b"
MDY_PAT = rf"\b{MON_REGEX}[\s\-]+(\d{{1,2}})(?:st|nd|rd|th)?(?:[\s,\-]+(202\d))?\b"
NUM_DMY_PAT = r"\b(\d{1,2})[/\-](\d{1,2})[/\-](202\d)\b"
ISO_PAT = r"\b(202\d)-(\d{2})-(\d{2})\b"


def parse_ymd_in_window(y: int, m: int, d: int) -> Optional[str]:
    try:
        iso = datetime(y, m, d).strftime("%Y-%m-%d")
    except ValueError:
        return None
    return iso if is_date_within_retention_window(iso, RETENTION_DAYS) else None


def extract_dates_from_text_snippet(snippet: str, default_year: int) -> List[str]:
    found: List[str] = []
    for m in re.finditer(ISO_PAT, snippet):
        iso = parse_ymd_in_window(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if iso and iso not in found:
            found.append(iso)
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


def extract_explicit_exam_dates(title: str, body_text: str, exam_year: int, article_url: str = "") -> List[str]:
    dates: List[str] = []
    for iso in extract_dates_from_text_snippet(title, exam_year):
        if iso not in dates:
            dates.append(iso)
    if article_url:
        slug_text = urlparse(article_url).path.replace("/", " ").replace("_", " ")
        for iso in extract_dates_from_text_snippet(slug_text, exam_year):
            if iso not in dates:
                dates.append(iso)
    conducted_snippets = re.findall(
        r"(?:exam\s+(?:was\s+)?(?:held|conducted|organized|scheduled)\s+on|"
        r"conducted\s+on|"
        r"held\s+on|"
        r"shift\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"day\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"exam\s+date[:\-\s]+)([^\n\.]{0,130})",
        body_text,
        flags=re.IGNORECASE,
    )
    for snip in conducted_snippets:
        for iso in extract_dates_from_text_snippet(snip, exam_year):
            if iso not in dates:
                dates.append(iso)
    return sorted(dates)


# ==============================================================================
# SECTIONAL SANITIZERS (STRICT ZERO-DUMMY VALIDATION FOR SECTIONAL ARRAYS)
# ==============================================================================
def sanitize_sectional_good_attempts(raw_list: Any) -> List[Dict[str, str]]:
    if not isinstance(raw_list, list):
        return []
    out: List[Dict[str, str]] = []
    seen: Set[str] = set()
    for item in raw_list:
        if not isinstance(item, dict):
            continue
        sec = re.sub(r"\s+", " ", str(item.get("section", "")).strip())
        ga = re.sub(r"\s+", " ", str(item.get("good_attempts", "")).strip())
        diff = re.sub(r"\s+", " ", str(item.get("difficulty", "")).strip())
        max_m = re.sub(r"\s+", " ", str(item.get("max_marks", "")).strip())
        if not sec or not ga or not re.search(r"\d", ga):
            continue
        if sec.lower() in ("total", "overall", "grand total") or sec.lower() in seen:
            continue
        seen.add(sec.lower())
        out.append({
            "section": sec[:60],
            "difficulty": diff[:35] or "Moderate",
            "good_attempts": ga[:30],
            "max_marks": max_m[:15],
        })
    return out[:10]


def sanitize_sectional_cutoffs(raw_list: Any, has_sectional_cutoff: bool) -> List[Dict[str, Any]]:
    if not has_sectional_cutoff or not isinstance(raw_list, list):
        return []
    out: List[Dict[str, Any]] = []
    seen: Set[str] = set()
    for item in raw_list:
        if not isinstance(item, dict):
            continue
        sec = re.sub(r"\s+", " ", str(item.get("section", "")).strip())
        if not sec or sec.lower() in ("total", "overall") or sec.lower() in seen:
            continue
        cats: Dict[str, Dict[str, float]] = {}
        # Accept either nested item["cutoffs"] or top-level UR/OBC/EWS/SC/ST keys
        src_map = item.get("cutoffs") if isinstance(item.get("cutoffs"), dict) else item
        for cat in ("UR", "OBC", "EWS", "SC", "ST"):
            val = src_map.get(cat)
            if isinstance(val, dict) and "min" in val and "max" in val:
                try:
                    lo, hi = float(val["min"]), float(val["max"])
                    if 0 < lo <= hi <= 300:
                        cats[cat] = {"min": round(lo, 2), "max": round(hi, 2)}
                except Exception:
                    pass
            elif isinstance(val, (int, float)):
                fv = float(val)
                if 0 < fv <= 300:
                    cats[cat] = {"min": round(fv, 2), "max": round(fv, 2)}
            elif isinstance(val, str):
                rng = parse_cutoff_range(val, allow_small=True)
                if rng:
                    cats[cat] = rng
        if cats:
            seen.add(sec.lower())
            out.append({
                "section": sec[:60],
                "max_marks": str(item.get("max_marks", "") or "")[:15],
                "cutoffs": cats,
            })
    return out[:10]


# ==============================================================================
# AI-5A: ZERO-LLM OPTION-A EXTRACTOR (OVERALL + SECTIONAL TABLES + INLINE TEXT)
# ==============================================================================
CAT_ALIASES = {
    "UR": ["ur", "general", "gen", "unreserved", "ur / general", "general / ur", "general (ur)"],
    "OBC": ["obc", "obc-ncl", "obc (ncl)", "bc", "obc/ncl"],
    "EWS": ["ews"],
    "SC": ["sc"],
    "ST": ["st"],
}


def match_std_category(cell_text: str) -> Optional[str]:
    label = re.sub(r"\s+", " ", cell_text.lower()).strip(" :-")
    for std_cat, aliases in CAT_ALIASES.items():
        if any(re.fullmatch(rf"{re.escape(a)}(?:\s*\([^)]*\))?", label) for a in aliases):
            return std_cat
    return None


def parse_cutoff_range(cell_text: str, allow_small: bool = False) -> Optional[Dict[str, float]]:
    nums = [float(x) for x in re.findall(r"\b(\d{1,3}(?:\.\d{1,2})?)\b", cell_text)]
    if not nums:
        return None
    min_floor = 1.0 if allow_small else 10.0
    if len(nums) == 1:
        val = nums[0]
        if val < min_floor or val > 1000:
            return None
        return {"min": val, "max": val}
    lo, hi = min(nums[0], nums[1]), max(nums[0], nums[1])
    if lo < min_floor or hi > 1000 or (hi - lo > 45):
        return None
    return {"min": lo, "max": hi}


def extract_cutoffs_from_tables(tables: List[List[List[str]]]) -> Dict[str, Dict[str, float]]:
    for table in tables:
        if len(table) < 2:
            continue
        t_low = " ".join(" ".join(r) for r in table).lower()
        if not any(k in t_low for k in ("cut", "general", "obc", "ews", "ur")):
            continue

        v_map: Dict[str, Dict[str, float]] = {}
        for row in table:
            if len(row) < 2:
                continue
            std_cat = match_std_category(row[0])
            if std_cat:
                rng = parse_cutoff_range(row[1]) or (parse_cutoff_range(row[-1]) if len(row) > 2 else None)
                if rng:
                    v_map[std_cat] = rng
        if "UR" in v_map and len(v_map) >= 2:
            return v_map

        header = table[0]
        col_cat_map: Dict[int, str] = {}
        for idx, h_cell in enumerate(header):
            sc = match_std_category(h_cell)
            if sc:
                col_cat_map[idx] = sc
        if "UR" in col_cat_map.values() and len(col_cat_map) >= 2:
            h_vals: Dict[str, List[float]] = {c: [] for c in col_cat_map.values()}
            for row in table[1:]:
                for col_idx, std_cat in col_cat_map.items():
                    if col_idx < len(row):
                        rng = parse_cutoff_range(row[col_idx])
                        if rng:
                            h_vals[std_cat].extend([rng["min"], rng["max"]])
            h_map: Dict[str, Dict[str, float]] = {}
            for std_cat, vals in h_vals.items():
                if vals:
                    lo, hi = round(min(vals), 2), round(max(vals), 2)
                    if hi - lo <= 45:
                        h_map[std_cat] = {"min": lo, "max": hi}
            if "UR" in h_map and len(h_map) >= 2:
                return h_map
    return {}


def extract_sectional_good_attempts_from_tables(
    tables: List[List[List[str]]]
) -> Tuple[List[Dict[str, str]], str]:
    """Parses HTML tables with columns like [Section | Good Attempts | Difficulty]."""
    for table in tables:
        if len(table) < 2:
            continue
        header_low = [h.lower() for h in table[0]]
        sec_col = next((i for i, h in enumerate(header_low) if any(k in h for k in ("section", "subject", "paper"))), -1)
        ga_col = next((i for i, h in enumerate(header_low) if "good attempt" in h or "attempts" in h), -1)
        diff_col = next((i for i, h in enumerate(header_low) if "difficul" in h or "level" in h), -1)
        if sec_col == -1 or ga_col == -1:
            continue

        rows_out: List[Dict[str, str]] = []
        overall_ga = ""
        for row in table[1:]:
            if max(sec_col, ga_col) >= len(row):
                continue
            sec_txt = row[sec_col].strip()
            ga_txt = row[ga_col].strip()
            diff_txt = row[diff_col].strip() if (diff_col != -1 and diff_col < len(row)) else "Moderate"
            if not sec_txt or not re.search(r"\d", ga_txt):
                continue
            if sec_txt.lower() in ("total", "overall", "grand total"):
                overall_ga = ga_txt
                continue
            rows_out.append({"section": sec_txt, "difficulty": diff_txt, "good_attempts": ga_txt, "max_marks": ""})
        if rows_out:
            return sanitize_sectional_good_attempts(rows_out), overall_ga
    return [], ""


def extract_cutoffs_from_inline_text(text: str) -> Dict[str, Dict[str, float]]:
    windows = [m.group(0) for m in re.finditer(r"(?:expected\s+)?cut[\s-]*off[\s\S]{0,650}", text, flags=re.IGNORECASE)]
    if not windows:
        return {}
    cat_patterns = {
        "UR":  r"\b(?:UR|General|Unreserved)(?:\s*\([^)]*\))?\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
        "OBC": r"\b(?:OBC(?:\-NCL)?)\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
        "EWS": r"\bEWS\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
        "SC":  r"\bSC\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
        "ST":  r"\bST\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
    }
    for win in windows[:4]:
        found: Dict[str, Dict[str, float]] = {}
        for std_cat, pat in cat_patterns.items():
            m = re.search(pat, win, flags=re.IGNORECASE)
            if m:
                rng = parse_cutoff_range(m.group(1))
                if rng:
                    found[std_cat] = rng
        if "UR" in found and len(found) >= 2:
            return found
    return {}


def extract_shift_metadata_from_chunk(chunk: str) -> Tuple[str, str, str]:
    tm = re.search(
        r"\b(\d{1,2}:\d{2}\s*(?:AM|PM)\s*[\-–to]+\s*\d{1,2}:\d{2}\s*(?:AM|PM))\b",
        chunk[:2500],
        flags=re.IGNORECASE,
    )
    shift_timing = re.sub(r"\s+", " ", tm.group(1).upper()) if tm else ""

    dm = re.search(
        r"\b(Easy to Moderate|Moderate to Difficult|Moderate to Tough|Easy|Moderate|Difficult)\b",
        chunk[:3000],
        flags=re.IGNORECASE,
    )
    difficulty = dm.group(1).title() if dm else "Moderate"

    gm = re.search(
        r"(?:overall\s+)?good\s+attempts?[^\d]{0,30}(\d{2,3}\s*[\-–]\s*\d{2,3})",
        chunk[:4000],
        flags=re.IGNORECASE,
    )
    good_attempts = gm.group(1) if gm else ""
    return shift_timing, difficulty, good_attempts


def option_a_extract_records(
    dom: LightweightDOMParser, title: str, body_text: str
) -> List[Dict[str, Any]]:
    cutoffs = extract_cutoffs_from_tables(dom.tables)
    mode = "OPTION_A_DOM_TABLE"
    if not cutoffs:
        cutoffs = extract_cutoffs_from_inline_text(body_text)
        mode = "OPTION_A_INLINE_TEXT"
    if not cutoffs:
        return []

    sec_ga, tbl_overall_ga = extract_sectional_good_attempts_from_tables(dom.tables)

    title_shift = re.search(r"\bshift[\s\-:]*([1-4])\b", title, flags=re.IGNORECASE)
    if title_shift:
        sn = int(title_shift.group(1))
        st, diff, ga = extract_shift_metadata_from_chunk(body_text)
        return [{
            "shift_no": sn,
            "shift_timing": st,
            "difficulty": diff,
            "good_attempts": tbl_overall_ga or ga,
            "sectional_good_attempts": sec_ga,
            "has_sectional_cutoff": False,
            "sectional_cutoffs": [],
            "cutoffs": cutoffs,
            "extraction_mode": mode,
        }]

    body_shifts = sorted({int(x) for x in re.findall(r"\bshift[\s\-:]*([1-4])\b", body_text[:4500], flags=re.IGNORECASE)})
    if body_shifts:
        records: List[Dict[str, Any]] = []
        for sn in body_shifts:
            m_pos = re.search(rf"\bshift[\s\-:]*{sn}\b", body_text, flags=re.IGNORECASE)
            local_chunk = body_text[m_pos.start():m_pos.start() + 1800] if m_pos else body_text
            local_cut = extract_cutoffs_from_inline_text(local_chunk) or cutoffs
            st, diff, ga = extract_shift_metadata_from_chunk(local_chunk)
            records.append({
                "shift_no": sn,
                "shift_timing": st,
                "difficulty": diff,
                "good_attempts": ga or tbl_overall_ga,
                "sectional_good_attempts": sec_ga,
                "has_sectional_cutoff": False,
                "sectional_cutoffs": [],
                "cutoffs": local_cut,
                "extraction_mode": mode,
            })
        return records

    st, diff, ga = extract_shift_metadata_from_chunk(body_text)
    return [{
        "shift_no": 1,
        "shift_timing": st,
        "difficulty": diff,
        "good_attempts": tbl_overall_ga or ga,
        "sectional_good_attempts": sec_ga,
        "has_sectional_cutoff": False,
        "sectional_cutoffs": [],
        "cutoffs": cutoffs,
        "extraction_mode": mode,
    }]


# ==============================================================================
# AI-1 + AI-5B: 2-STEP MULTI-EXAM + MULTI-SHIFT + SECTIONAL GROUNDED DISCOVERY
# ==============================================================================
DISCOVERY_BATCHES: List[Tuple[str, str]] = [
    (
        "Banking, Insurance & Regulatory",
        "IBPS RRB Clerk Prelims/Mains, IBPS RRB PO Prelims/Mains, IBPS Clerk, IBPS PO, SBI Clerk, SBI PO, RBI, LIC, NIACL, UIIC, NICL, NABARD, SEBI",
    ),
    (
        "SSC, Railways, Teaching & State PSC",
        "SSC CGL, SSC CHSL, SSC CPO, SSC MTS, SSC JE, SSC GD, RRB NTPC, RRB ALP, RRB JE, RRB Group D, RPF, CTET, Bihar STET, UGC NET, UPPCS, BPSC, UPSSSC, Police SI/Constable, UPSC EPFO/APFC",
    ),
]


def stage2a_discover_all_recent_exams(
    db: Dict[str, Any], rss_titles: List[str], target_exam: str = ""
) -> List[Dict[str, Any]]:
    """
    2 compact grounded calls to find EVERY real Indian govt exam conducted
    strictly within the last 20 days + ALL its conducted dates + exact shifts/day
    + whether that exam has sectional cut-offs.
    """
    if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN or _SEARCH_DISABLED_FOR_RUN:
        return []

    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    min_d = cutoff_dt.strftime("%Y-%m-%d")
    max_d = cur_dt.strftime("%Y-%m-%d")
    hints_block = "\n".join(f"- {h}" for h in rss_titles[:22]) if rss_titles else "(Search web directly)"

    batches = [("Targeted Exam", target_exam)] if target_exam else DISCOVERY_BATCHES
    discovered_map: Dict[str, Dict[str, Any]] = {}

    for batch_label, scope_txt in batches:
        if time_budget_exceeded(margin_sec=60) or _SEARCH_DISABLED_FOR_RUN:
            break

        prompt = f"""
You are a strict Indian Government Exam Calendar & Pattern Verifier.
Current IST Date: {now_ist_str()}
STRICT CONDUCTED WINDOW (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}
Focus Category: {batch_label} ({scope_txt})

Recent headlines from last {RETENTION_DAYS} days (verify via Google Search before including):
{hints_block}

STRICT RULES:
1. Find ALL real Indian government exams in [{batch_label}] that were ACTUALLY CONDUCTED on ANY date between {min_d} and {max_d}.
2. List EVERY conducted date inside {min_d}..{max_d} and the EXACT number of shifts (1..4) held on each date (do NOT list only 1 shift if 2, 3, or 4 shifts were held!).
3. Set "has_sectional_cutoff": true ONLY if that specific exam officially enforces sectional cut-offs (e.g. IBPS RRB Clerk/PO, IBPS Clerk/PO, IBPS SO); set false if NO sectional cut-off exists (e.g. SBI Clerk/PO, SSC CGL/CHSL/CPO/JE, Railway NTPC/ALP/JE, CTET).
4. NEVER include 2025 exams or dates before {min_d}. NEVER fabricate dates.

Return ONLY valid JSON:
{{
  "exams": [
    {{
      "exam_name": "IBPS RRB Clerk {cur_dt.year}",
      "exam_year": {cur_dt.year},
      "has_sectional_cutoff": true,
      "max_marks": 80,
      "verified_dates": ["YYYY-MM-DD"],
      "shifts_per_date": {{"YYYY-MM-DD": 4}},
      "source_note": "Adda247 / Testbook / Oliveboard"
    }}
  ]
}}
"""
        print(f"[STAGE-2A] Discovering conducted exams in [{batch_label}] ({min_d}..{max_d})...")
        res, g_sources, g_queries = call_gemini_with_meta(prompt, use_search=True)
        print(f"  [STAGE-2A GROUNDING] chunks={len(g_sources)}, queries={len(g_queries)}")
        if not res or not isinstance(res.get("exams"), list):
            continue

        for item in res["exams"][:6]:
            raw_name = str(item.get("exam_name", "")).strip()
            if not raw_name:
                continue
            try:
                exam_year = int(item.get("exam_year") or cur_dt.year)
            except Exception:
                exam_year = cur_dt.year

            valid_dates: List[str] = []
            valid_shifts: Dict[str, int] = {}
            for d in item.get("verified_dates") or []:
                if is_date_within_retention_window(str(d), RETENTION_DAYS):
                    cnt = max(1, min(4, int((item.get("shifts_per_date") or {}).get(d, 1))))
                    valid_dates.append(str(d))
                    valid_shifts[str(d)] = cnt
            if not valid_dates:
                continue

            exam_id, canonical_name = canonicalize_exam_name(raw_name, exam_year)
            discovered_map[exam_id] = {
                "exam_id": exam_id,
                "exam_name": canonical_name,
                "exam_year": exam_year,
                "has_sectional_cutoff": bool(item.get("has_sectional_cutoff", False)),
                "max_marks": item.get("max_marks", ""),
                "verified_schedule": {
                    "dates": sorted(set(valid_dates)),
                    "shifts_per_date": valid_shifts,
                    "source_note": str(item.get("source_note", "")),
                    "verified_at_ist": now_ist_str(),
                },
            }
            print(f"  [STAGE-2A VERIFIED] {canonical_name} | dates={sorted(set(valid_dates))} | shifts={valid_shifts} | sectional_cutoff={bool(item.get('has_sectional_cutoff', False))}")

    # Also include any existing exam in DB whose shifts lack v9.8 sectional enrichment
    for ex_id, ex_obj in db.get("exams", {}).items():
        if ex_id in discovered_map:
            continue
        active_dates = [d for d in ex_obj.get("dates", {}).keys() if is_date_within_retention_window(d, RETENTION_DAYS)]
        if not active_dates:
            continue
        needs_enrich = any(
            not sh.get("v98_enriched")
            for d in active_dates
            for sh in ex_obj["dates"][d].get("shifts", {}).values()
        )
        if needs_enrich:
            sched = ex_obj.get("verified_schedule") or {}
            s_dates = [d for d in (sched.get("dates") or active_dates) if is_date_within_retention_window(d, RETENTION_DAYS)]
            s_map = sched.get("shifts_per_date") or {d: max(1, len(ex_obj["dates"].get(d, {}).get("shifts", {}))) for d in s_dates}
            discovered_map[ex_id] = {
                "exam_id": ex_id,
                "exam_name": ex_obj.get("exam_name", ex_id),
                "exam_year": int(ex_obj.get("exam_year") or cur_dt.year),
                "has_sectional_cutoff": bool(ex_obj.get("has_sectional_cutoff", False)),
                "max_marks": ex_obj.get("max_marks", ""),
                "verified_schedule": {"dates": sorted(set(s_dates)), "shifts_per_date": s_map, "source_note": sched.get("source_note", "")},
            }

    return list(discovered_map.values())


def stage2b_fetch_multi_shift_and_sectional(db: Dict[str, Any], exam_meta: Dict[str, Any]) -> int:
    """
    Focused single-exam grounded call that fetches ALL missing shifts (up to 4 shifts/day)
    PLUS:
      - Overall Expected Cut-Offs (UR, OBC, EWS, SC, ST)
      - Overall Good Attempts & Difficulty
      - Sectional Good Attempts (Section, Difficulty, Good Attempts, Max Marks)
      - Sectional Cut-Offs (ONLY if has_sectional_cutoff is true and real data exists!)
    """
    if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN or _SEARCH_DISABLED_FOR_RUN:
        return 0

    exam_id = exam_meta["exam_id"]
    canonical_name = exam_meta["exam_name"]
    exam_year = exam_meta["exam_year"]
    has_sec_co = bool(exam_meta.get("has_sectional_cutoff", False))
    sched = exam_meta["verified_schedule"]

    # Collect slots that are either missing OR need one-time v9.8 sectional enrichment
    target_slots: List[Dict[str, Any]] = []
    for d in sched["dates"]:
        max_s = int(sched["shifts_per_date"].get(d, 1))
        for s in range(1, max_s + 1):
            lk = make_lock_key(exam_id, d, s)
            existing_shift = db.get("exams", {}).get(exam_id, {}).get("dates", {}).get(d, {}).get("shifts", {}).get(f"shift_{s}")
            if lk not in db["locked_keys"] or (existing_shift and not existing_shift.get("v98_enriched")):
                target_slots.append({"exam_date": d, "shift_no": s})

    if not target_slots:
        print(f"  [STAGE-2B COMPLETE] {canonical_name} all shifts & sectional details already locked.")
        return 0

    sec_co_rule = (
        'This exam officially HAS sectional cut-offs. Extract real published "sectional_cutoffs" per section (UR/OBC/EWS/SC/ST) ONLY if found in search results; if portals did not publish sectional cut-offs yet, return "sectional_cutoffs": [].'
        if has_sec_co
        else 'This exam does NOT have sectional cut-offs. Return "has_sectional_cutoff": false and "sectional_cutoffs": [].'
    )

    prompt = f"""
You are a strict Indian Government Exam Analysis & Cut-Off Verification Specialist.
Search trusted Indian exam portals (Adda247, BankersAdda, SSCAdda, Testbook, Oliveboard, Guidely, CareerPower) for:

Exam: {canonical_name}
Conducted Dates & Shifts to extract:
{json.dumps(target_slots[:16])}

STRICT ZERO-DUMMY RULES:
1. Extract REAL shift-wise analysis published on trusted Indian exam portals for EACH listed (exam_date, shift_no):
   - "cutoffs": Overall category-wise expected cut-offs (UR, OBC, EWS, SC, ST).
   - "good_attempts": Overall good attempts range (e.g. "68 - 73").
   - "difficulty": Shift difficulty (e.g. "Easy to Moderate").
   - "shift_timing": Exact shift timing ONLY if confirmed (else "").
   - "sectional_good_attempts": Exact subject-wise breakdown from exam analysis (e.g. Reasoning, Quantitative Aptitude / Numerical Ability, English, General Awareness — with each section's difficulty, good_attempts, and max_marks).
   - {sec_co_rule}
2. NEVER invent fake shifts or dates outside {json.dumps(sched['dates'])}. If a shift has not happened or has no published analysis yet, omit it.
3. Include real "source_site" and "source_url".

Return ONLY valid JSON:
{{
  "has_sectional_cutoff": {str(has_sec_co).lower()},
  "max_marks": "{exam_meta.get('max_marks', '')}",
  "shifts": [
    {{
      "exam_date": "YYYY-MM-DD",
      "shift_no": 1,
      "shift_timing": "09:00 AM - 09:45 AM",
      "difficulty": "Easy to Moderate",
      "good_attempts": "68 - 73",
      "source_site": "Adda247",
      "source_url": "https://...",
      "cutoffs": {{
        "UR": {{"min": 71.0, "max": 75.0}},
        "OBC": {{"min": 68.0, "max": 72.0}},
        "EWS": {{"min": 69.0, "max": 73.0}},
        "SC": {{"min": 61.0, "max": 65.0}},
        "ST": {{"min": 54.0, "max": 58.0}}
      }},
      "sectional_good_attempts": [
        {{"section": "Reasoning Ability", "difficulty": "Easy", "good_attempts": "35 - 38", "max_marks": "40"}},
        {{"section": "Numerical Ability", "difficulty": "Easy to Moderate", "good_attempts": "33 - 35", "max_marks": "40"}}
      ],
      "sectional_cutoffs": [
        {{"section": "Reasoning Ability", "max_marks": "40", "UR": {{"min": 14.5, "max": 17.5}}, "OBC": {{"min": 12.0, "max": 15.0}}, "EWS": {{"min": 13.0, "max": 16.0}}, "SC": {{"min": 10.0, "max": 13.0}}, "ST": {{"min": 8.0, "max": 11.0}}}}
      ]
    }}
  ]
}}
"""
    print(f"[STAGE-2B] Fetching {len(target_slots)} shift(s) + sectional analytics for {canonical_name}...")
    res, g_sources, g_queries = call_gemini_with_meta(prompt, use_search=True)
    print(f"  [STAGE-2B GROUNDING] chunks={len(g_sources)}, queries={len(g_queries)}")
    if not res or not isinstance(res.get("shifts"), list):
        return 0

    exam_has_sec_co = bool(res.get("has_sectional_cutoff", has_sec_co))
    fallback_url = g_sources[0]["url"] if g_sources else (
        f"https://www.google.com/search?q={quote_plus(g_queries[0])}" if g_queries else ""
    )
    fallback_site = g_sources[0]["site"] if g_sources else (sched.get("source_note") or "VerifiedPortal")

    saved_n = 0
    for s in res["shifts"]:
        ed = str(s.get("exam_date", "")).strip()
        src_url = str(s.get("source_url", "")).strip() or fallback_url
        src_site = str(s.get("source_site", "")).strip() or fallback_site
        if not ed or not src_url.startswith("http"):
            continue
        try:
            sn = int(s.get("shift_no", 0))
        except Exception:
            continue

        sec_ga = sanitize_sectional_good_attempts(s.get("sectional_good_attempts"))
        sec_co = sanitize_sectional_cutoffs(s.get("sectional_cutoffs"), exam_has_sec_co)

        rec = {
            "shift_no": sn,
            "shift_timing": str(s.get("shift_timing", "") or ""),
            "difficulty": str(s.get("difficulty", "Moderate") or "Moderate"),
            "good_attempts": str(s.get("good_attempts", "") or ""),
            "max_marks": str(res.get("max_marks", exam_meta.get("max_marks", "")) or ""),
            "has_sectional_cutoff": exam_has_sec_co,
            "sectional_good_attempts": sec_ga,
            "sectional_cutoffs": sec_co,
            "cutoffs": s.get("cutoffs") or {},
            "extraction_mode": "OPTION_B_V98_GROUNDED",
            "v98_enriched": True,
        }
        saved, msg = upsert_verified_shift(
            db, exam_id, canonical_name, exam_year, ed,
            rec, src_site, src_url, sched, set(), [ed],
            allow_enrich_existing=True,
        )
        print(f"  [STAGE-2B] {msg}")
        if saved:
            saved_n += 1

    return saved_n


# ==============================================================================
# AI-6: INTEGRITY AUDITOR & AI-4 PERMANENT LOCK GATEKEEPER
# ==============================================================================
def audit_record(
    rec: Dict[str, Any],
    exam_date: str,
    verified_schedule: Optional[Dict[str, Any]],
    pub_dates: Set[str],
    explicit_dates_from_text: List[str],
) -> Tuple[bool, str]:
    if not is_date_within_retention_window(exam_date, RETENTION_DAYS):
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        return (
            False,
            f"Outside strict {RETENTION_DAYS}-day window ({cutoff_dt.strftime('%Y-%m-%d')}..{cur_dt.strftime('%Y-%m-%d')}): {exam_date}",
        )

    if exam_date in pub_dates and exam_date not in explicit_dates_from_text:
        if not (verified_schedule and exam_date in verified_schedule.get("dates", [])):
            return False, f"Rejected unverified publish-date match: {exam_date}"

    shift_no = rec.get("shift_no")
    if not isinstance(shift_no, int) or shift_no not in (1, 2, 3, 4):
        return False, f"Invalid shift_no: {shift_no}"

    if verified_schedule and verified_schedule.get("dates"):
        if exam_date not in verified_schedule["dates"]:
            return False, f"Date {exam_date} not in verified schedule {verified_schedule['dates']}"
        max_shifts = int(verified_schedule.get("shifts_per_date", {}).get(exam_date, 4))
        if shift_no > max_shifts:
            return False, f"Shift {shift_no} exceeds verified shifts ({max_shifts}) on {exam_date}"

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
            lk = make_lock_key(exam_id, d, s)
            sh = ex.get("dates", {}).get(d, {}).get("shifts", {}).get(f"shift_{s}")
            if lk not in db["locked_keys"] or not (sh and sh.get("v98_enriched")):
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
    allow_enrich_existing: bool = False,
) -> Tuple[bool, str]:
    shift_no = int(rec["shift_no"])
    lock_key = make_lock_key(exam_id, exam_date, shift_no)

    if lock_key in db["locked_keys"]:
        existing_sh = db.get("exams", {}).get(exam_id, {}).get("dates", {}).get(exam_date, {}).get("shifts", {}).get(f"shift_{shift_no}")
        if not allow_enrich_existing or (existing_sh and existing_sh.get("v98_enriched")):
            return False, f"SKIP-LOCKED ({lock_key})"
        # One-time enrichment of an older V9.7 shift missing sectional/good-attempt analytics
        if existing_sh:
            if rec.get("good_attempts") and not existing_sh.get("good_attempts"):
                existing_sh["good_attempts"] = rec["good_attempts"]
            if rec.get("shift_timing") and not existing_sh.get("shift_timing"):
                existing_sh["shift_timing"] = rec["shift_timing"]
            if rec.get("difficulty"):
                existing_sh["difficulty"] = rec["difficulty"]
            if rec.get("sectional_good_attempts"):
                existing_sh["sectional_good_attempts"] = rec["sectional_good_attempts"]
            existing_sh["has_sectional_cutoff"] = bool(rec.get("has_sectional_cutoff", False))
            if rec.get("sectional_cutoffs"):
                existing_sh["sectional_cutoffs"] = rec["sectional_cutoffs"]
            if rec.get("max_marks"):
                existing_sh["max_marks"] = rec["max_marks"]
            existing_sh["v98_enriched"] = True
            if verified_schedule and verified_schedule.get("dates"):
                db["exams"][exam_id]["verified_schedule"] = verified_schedule
            db["exams"][exam_id]["has_sectional_cutoff"] = bool(rec.get("has_sectional_cutoff", False))
            return True, f"ENRICHED-ONCE-AND-LOCKED ({lock_key})"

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
            "has_sectional_cutoff": bool(rec.get("has_sectional_cutoff", False)),
            "max_marks": str(rec.get("max_marks", "") or ""),
            "verified_schedule": verified_schedule or {"dates": [], "shifts_per_date": {}},
            "dates": {},
        },
    )
    if verified_schedule and verified_schedule.get("dates"):
        exam_obj["verified_schedule"] = verified_schedule
    if rec.get("has_sectional_cutoff"):
        exam_obj["has_sectional_cutoff"] = True
    if rec.get("max_marks"):
        exam_obj["max_marks"] = str(rec["max_marks"])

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
        "difficulty": rec.get("difficulty", "Moderate"),
        "good_attempts": rec.get("good_attempts", ""),
        "max_marks": str(rec.get("max_marks", "") or ""),
        "has_sectional_cutoff": bool(rec.get("has_sectional_cutoff", False)),
        "sectional_good_attempts": rec.get("sectional_good_attempts") or [],
        "sectional_cutoffs": rec.get("sectional_cutoffs") or [],
        "cutoffs": rec["cutoffs"],
        "sources": [{"site": source_name, "url": source_url}],
        "verified": True,
        "locked": True,
        "v98_enriched": bool(rec.get("v98_enriched", False)),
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
# RSS COLLECTORS (BING NEWS + GOOGLE NEWS + WP RSS)
# ==============================================================================
def collect_bing_and_google_rss_articles(target_exam: str = "") -> List[Dict[str, str]]:
    cur_yr = now_ist().year
    queries = (
        [f"{target_exam} expected cut off exam analysis {cur_yr}"]
        if target_exam
        else [
            f"expected cut off exam analysis {cur_yr} IBPS OR SBI OR RRB OR LIC",
            f"expected cut off exam analysis {cur_yr} SSC OR Railway OR NTPC OR ALP OR JE",
            f"expected cut off exam analysis {cur_yr} CTET OR UGC NET OR UPPCS OR Police OR BPSC",
            f"shift 1 exam analysis expected cut off {cur_yr} adda247 OR testbook OR oliveboard",
        ]
    )
    items: List[Dict[str, str]] = []
    seen_urls: Set[str] = set()
    cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 2)

    for q in queries:
        rss_sources = [
            ("BingNews", f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN"),
            ("GoogleNews", f"https://news.google.com/rss/search?q={quote_plus(q + f' when:{RETENTION_DAYS}d')}&hl=en-IN&gl=IN&ceid=IN:en"),
        ]
        for origin, rss_url in rss_sources:
            try:
                xml_txt = http_get_text(rss_url, timeout=14)
                root = ET.fromstring(xml_txt)
                for it in root.findall(".//item")[:15]:
                    title = (it.findtext("title") or "").strip()
                    raw_link = (it.findtext("link") or "").strip()
                    pub_raw = (it.findtext("pubDate") or "").strip()
                    desc = (it.findtext("description") or "").strip()
                    if not title or not raw_link.startswith("http"):
                        continue

                    pub_iso = ""
                    if pub_raw:
                        try:
                            dt_p = email.utils.parsedate_to_datetime(pub_raw)
                            if dt_p.tzinfo is None:
                                dt_p = dt_p.replace(tzinfo=IST)
                            if dt_p.astimezone(IST) < cutoff_dt:
                                continue
                            pub_iso = dt_p.astimezone(IST).strftime("%Y-%m-%d")
                        except Exception:
                            pass

                    direct_url = unwrap_news_redirect_url(raw_link)
                    low = f"{title} {direct_url}".lower()
                    if not any(sig in low for sig in REQUIRED_CUTOFF_SIGNALS):
                        continue
                    if direct_url in seen_urls:
                        continue
                    seen_urls.add(direct_url)
                    items.append({
                        "title": title,
                        "url": direct_url,
                        "site": source_site_from_url(direct_url, origin),
                        "pub_iso": pub_iso,
                        "desc": desc,
                        "is_google_redirect": "news.google.com" in direct_url.lower(),
                    })
            except Exception as exc:
                print(f"[WARN] {origin} RSS failed ({q[:40]}...): {exc}")

    items.sort(key=lambda x: (1 if x["is_google_redirect"] else 0))
    print(f"[RSS-ARTICLES] Collected {len(items)} recent items (direct publisher URLs: {sum(1 for x in items if not x['is_google_redirect'])})")
    return items[:40]


def parse_wp_rss_recent_items(xml_text: str, retention_days: int = RETENTION_DAYS) -> List[Dict[str, str]]:
    out: List[Dict[str, str]] = []
    cutoff_dt, _ = window_bounds_ist(retention_days + 2)
    try:
        root = ET.fromstring(xml_text)
        for item in root.findall(".//item"):
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            pub_raw = (item.findtext("pubDate") or "").strip()
            content_html = ""
            for child in item:
                if child.tag.endswith("encoded") or child.tag == "description":
                    if child.text and len(child.text) > len(content_html):
                        content_html = child.text
            pub_iso = ""
            if pub_raw:
                try:
                    dt_pub = email.utils.parsedate_to_datetime(pub_raw)
                    if dt_pub.tzinfo is None:
                        dt_pub = dt_pub.replace(tzinfo=IST)
                    if dt_pub.astimezone(IST) < cutoff_dt:
                        continue
                    pub_iso = dt_pub.astimezone(IST).strftime("%Y-%m-%d")
                except Exception:
                    pass
            if title and link.startswith("http"):
                out.append({"title": title, "link": link, "pub_iso": pub_iso, "content_html": content_html})
    except Exception as exc:
        print(f"[WARN] WP RSS XML parse error: {exc}")
    return out[:20]


def process_article_html(
    db: Dict[str, Any],
    raw_title: str,
    html_content: str,
    source_name: str,
    article_url: str,
    extra_pub_iso: str = "",
    quarantine_path: Path = QUARANTINE_PATH,
) -> int:
    """Zero-LLM Option-A processor on downloaded HTML/WP RSS articles."""
    dom = parse_html(html_content)
    effective_title = re.sub(r"\s+", " ", " ".join(dom.h1_parts)).strip() or raw_title
    body_text = "\n".join(dom.body_chunks)

    ident = normalize_exam_identity(effective_title, body_text)
    if not ident:
        return 0
    exam_id, canonical_name, exam_year = ident

    if is_exam_fully_locked(db, exam_id):
        db["processed_urls"][article_url] = now_ist().isoformat()
        return 0

    pub_dates = set(dom.meta_dates)
    if extra_pub_iso:
        pub_dates.add(extra_pub_iso)

    explicit_dates = extract_explicit_exam_dates(effective_title, body_text, exam_year, article_url)
    if not explicit_dates and pub_dates:
        if all(not is_date_within_retention_window(pd, RETENTION_DAYS + 3) for pd in pub_dates):
            db["processed_urls"][article_url] = now_ist().isoformat()
            return 0

    saved_count = 0
    sched = db.get("exams", {}).get(exam_id, {}).get("verified_schedule")

    if len(explicit_dates) == 1:
        for rec in option_a_extract_records(dom, effective_title, body_text):
            saved, msg = upsert_verified_shift(
                db, exam_id, canonical_name, exam_year, explicit_dates[0],
                rec, source_name, article_url, sched, pub_dates, explicit_dates, quarantine_path
            )
            print(f"  [OPTION-A | {source_name}] {msg}")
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
        "v8_cutoff_active_model": _ACTIVE_MODEL or "zero-llm-option-a",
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
        f"[BOOT] SNB V9.8 Multi-Exam & Sectional Engine | IST: {now_ist_str()} | "
        f"Window: {cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')} ({RETENTION_DAYS}d)"
    )

    # STEP 0: INSTANT AUTOMATIC PERMANENT DELETE (>20 days old)
    purge_stats = purge_expired_records(db, RETENTION_DAYS)
    purged_total = (
        purge_stats["purged_exams"] + purge_stats["purged_dates"]
        + purge_stats["purged_shifts"] + purge_stats["purged_locks"]
    )
    if purged_total > 0:
        print(f"[AUTO-PURGE] Deleted expired records: {purge_stats}")

    if force_refresh:
        db["processed_urls"] = {}

    newly_saved = 0

    # STEP 1 (ZERO-LLM): Collect real last-20-day RSS headlines + direct articles
    rss_articles = collect_bing_and_google_rss_articles(target_exam=target_exam_filter)
    for art in rss_articles:
        if time_budget_exceeded(margin_sec=110) or art["is_google_redirect"]:
            continue
        url = art["url"]
        if url in db["processed_urls"]:
            continue
        try:
            html_txt = http_get_text(url, timeout=12)
        except Exception:
            continue
        newly_saved += process_article_html(db, art["title"], html_txt, art["site"], url, extra_pub_iso=art["pub_iso"])

    # STEP 2 (ZERO-LLM): WordPress Category RSS `/feed/` XML (Oliveboard etc.)
    for src in WP_RSS_FEEDS:
        if time_budget_exceeded(margin_sec=95):
            break
        src_name, rss_url = src["name"], src["rss_url"]
        try:
            xml_txt = http_get_text(rss_url, timeout=12)
        except Exception as exc:
            print(f"[WARN] WP RSS skipped ({src_name}): {exc}")
            continue
        items = parse_wp_rss_recent_items(xml_txt, RETENTION_DAYS)
        print(f"[SCAN-WP-RSS] {src_name}: {len(items)} recent items within {RETENTION_DAYS}d")
        for it in items:
            if time_budget_exceeded(margin_sec=90):
                break
            if target_exam_filter and target_exam_filter not in f"{it['title']} {it['link']}".lower():
                continue
            if it["link"] in db["processed_urls"]:
                continue
            html_body = it["content_html"]
            if len(html_body) < 300:
                try:
                    html_body = http_get_text(it["link"], timeout=12)
                except Exception:
                    continue
            newly_saved += process_article_html(
                db, it["title"], f"<html><body><h1>{it['title']}</h1>{html_body}</body></html>",
                src_name, it["link"], extra_pub_iso=it["pub_iso"]
            )

    # STEP 3 (DEDICATED KEY 2-STEP GROUNDED DISCOVERY — MULTI-EXAM + ALL SHIFTS + SECTIONAL DATA!)
    rss_titles = [a["title"] for a in rss_articles]
    discovered_exams = stage2a_discover_all_recent_exams(db, rss_titles, target_exam=target_exam_filter)
    for ex_meta in discovered_exams:
        if time_budget_exceeded(margin_sec=20) or _SEARCH_DISABLED_FOR_RUN or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
            break
        newly_saved += stage2b_fetch_multi_shift_and_sectional(db, ex_meta)

    # Final safety purge before commit
    purge_expired_records(db, RETENTION_DAYS)

    diag = {
        "run_at_ist": now_ist_str(),
        "window": f"{cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')}",
        "rss_articles_collected": len(rss_articles),
        "stage2a_exams_discovered": [e["exam_name"] for e in discovered_exams],
        "gemini_calls_used": _GEMINI_CALLS_USED,
        "active_model": _ACTIVE_MODEL or "zero-llm-option-a",
        "newly_locked_or_enriched_shifts": newly_saved,
        "purged_total": purged_total,
        "total_active_exams": len(db.get("exams", {})),
        "total_active_shifts": sum(
            len(d.get("shifts", {}))
            for ex in db.get("exams", {}).values()
            for d in ex.get("dates", {}).values()
        ),
        "last_error": _LAST_ERROR,
        "elapsed_sec": round(time.monotonic() - START_TIME, 1),
    }
    write_run_diagnostics(diag)

    if newly_saved > 0 or purged_total > 0 or not DB_PATH.exists() or len(db.get("locked_keys", {})) == 0:
        save_database(db)
        write_admin_telemetry_patch(db)

    print(f"[DONE] Diagnostics: {json.dumps(diag, ensure_ascii=False)}")


if __name__ == "__main__":
    run_pipeline()
