#!/usr/bin/env python3
"""
Sarkari Naukar Banega — V9.9 Zero-429 / Anti-403 Multi-Exam & Sectional Engine
==============================================================================
Drop-in replacement for v8_cutoff_engine.py (pure Python stdlib + system curl).
Works directly with existing v8_cutoff_guard.yml and snb_cutoff_v9_patch.js (V9.8).

Fixes EVERY bottleneck seen in GitHub Actions logs:
  1. ZERO DEPENDENCY ON GEMINI SEARCH GROUNDING (NO MORE HTTP 429 BLOCKS!):
     - Discovers real last-20-day conducted exams via:
         (A) WordPress REST API (`/wp-json/wp/v2/posts`) — returns full HTML
             directly in JSON with exact publish date (Oliveboard, PracticeMock, etc.)
         (B) WordPress Category RSS `/feed/` XML
         (C) Bing Web Search RSS (`bing.com/search?format=rss`) — returns 10-15
             direct publisher URLs per query (Adda247, BankersAdda, SSCAdda,
             Testbook, Oliveboard, Guidely, CareerPower, Jagran Josh, Prepp)
         (D) Bing News RSS (direct publisher URL unwrapping)
  2. 3-TIER ANTI-403 REAL ARTICLE FETCHER:
     - Tier 1: Direct Python HTTP GET
     - Tier 2: System `curl --http2` (Chrome headers & OpenSSL TLS fingerprint)
     - Tier 3: `https://r.jina.ai/<url>` (clean Markdown with intact tables for
       Cloudflare-protected portals like Adda247, BankersAdda, SSCAdda, CareerPower)
  3. DUAL HTML + MARKDOWN TABLE ZERO-LLM PARSER (OPTION A):
     - Parses HTML `<table>` AND Markdown `| col | col |` tables identically for:
         * Category-wise Overall Expected Cut-Offs (UR, OBC, EWS, SC, ST)
         * Overall Good Attempts & Shift Difficulty
         * Sectional Good Attempts (`Section | Difficulty | Good Attempts`)
         * Sectional Expected Cut-Offs (ONLY when real sectional cut-off data
           is explicitly present on the page — zero fabrication!)
  4. MULTI-DATE & MULTI-SHIFT PARSER (FIXES "ONLY 1 EXAM / 1 SHIFT" BUG!):
     - Parses comma/range dates like "6, 7, 13 & 14 Dec 2026" or "12 to 14 Dec 2026"
       strictly inside the last-20-day rolling window.
     - Extracts all conducted shifts (Shift 1..4) reported in each article.
  5. STRICT 20-DAY ROLLING WINDOW + INSTANT AUTO-PURGE + PERMANENT LOCK:
     - Anything older than 20 days from current IST timestamp is permanently deleted.
     - Composite lock key `exam_id::YYYY-MM-DD::shift_N` prevents duplicate scrapes.
     - Optional non-search Gemini (`search=False`) fallback ONLY when Option A
       cannot parse an article, with an immediate HTTP 429 circuit breaker.
"""

import email.utils
import html as html_lib
import json
import os
import re
import shutil
import subprocess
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

WP_REST_SOURCES: List[Dict[str, str]] = [
    {"name": "Oliveboard", "api_base": "https://www.oliveboard.in/blog/wp-json/wp/v2/posts"},
    {"name": "PracticeMock", "api_base": "https://www.practicemock.com/blog/wp-json/wp/v2/posts"},
    {"name": "Ixambee", "api_base": "https://www.ixambee.com/blog/wp-json/wp/v2/posts"},
    {"name": "Entri", "api_base": "https://entri.app/blog/wp-json/wp/v2/posts"},
]

WP_RSS_FEEDS: List[Dict[str, str]] = [
    {"name": "Oliveboard", "rss_url": "https://www.oliveboard.in/blog/category/exam-analysis/feed/"},
    {"name": "OliveboardCutOff", "rss_url": "https://www.oliveboard.in/blog/category/cut-off/feed/"},
    {"name": "PracticeMock", "rss_url": "https://www.practicemock.com/blog/feed/"},
    {"name": "CareerPower", "rss_url": "https://www.careerpower.in/blog/category/exam-analysis/feed/"},
    {"name": "Adda247", "rss_url": "https://www.adda247.com/jobs/category/exam-analysis/feed/"},
    {"name": "BankersAdda", "rss_url": "https://www.bankersadda.com/category/exam-analysis/feed/"},
    {"name": "SSCAdda", "rss_url": "https://www.sscadda.com/category/exam-analysis/feed/"},
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("SNB_MAX_RUNTIME_SECONDS", "250"))
MAX_GEMINI_CALLS = int(os.getenv("SNB_MAX_GEMINI_CALLS", "10"))
_GEMINI_CALLS_USED = 0

_MODEL_CHAIN: Optional[List[str]] = None
_ACTIVE_MODEL: Optional[str] = None
_DEAD_MODELS: Set[str] = set()
_QUOTA_MODELS: Set[str] = set()
_CONSECUTIVE_429 = 0
_GEMINI_DISABLED_FOR_RUN = False
_LAST_ERROR: str = ""
_HAS_CURL = shutil.which("curl") is not None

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

# Known Indian competitive exam patterns for sectional cut-off awareness
EXAMS_WITH_SECTIONAL_CUTOFF_KEYWORDS = (
    "ibps rrb", "ibps clerk", "ibps po", "ibps so", "rbi ", "nabard", "lic aao", "niacl", "uiic", "nicl"
)
EXAMS_WITHOUT_SECTIONAL_CUTOFF_KEYWORDS = (
    "sbi clerk", "sbi po", "ssc cgl", "ssc chsl", "ssc cpo", "ssc mts", "ssc je", "ssc gd",
    "rrb ntpc", "rrb alp", "rrb je", "rrb group d", "ctet", "upsc", "uppcs", "bpsc", "upsssc"
)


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


def infer_has_sectional_cutoff(canonical_name: str, body_text: str) -> bool:
    low = canonical_name.lower()
    if any(k in low for k in EXAMS_WITHOUT_SECTIONAL_CUTOFF_KEYWORDS):
        return False
    if any(k in low for k in EXAMS_WITH_SECTIONAL_CUTOFF_KEYWORDS):
        return True
    b_low = body_text.lower()
    if "no sectional cut" in b_low or "without sectional cut" in b_low:
        return False
    if "sectional cut off" in b_low or "sectional cut-off" in b_low or "sectional cutoff" in b_low:
        return True
    return False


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
# HTML + MARKDOWN TABLE PARSER (ZERO DEPENDENCIES)
# ==============================================================================
class LightweightDOMParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta_dates: Set[str] = set()
        self.h1_parts: List[str] = []
        self.links: List[Tuple[str, str]] = []
        self.tables: List[Dict[str, Any]] = []  # [{"heading": "...", "rows": [[...]]}]
        self.body_chunks: List[str] = []

        self._in_h1 = False
        self._in_heading = False
        self._heading_parts: List[str] = []
        self._last_heading = ""
        self._in_a = False
        self._a_href = ""
        self._a_parts: List[str] = []
        self._in_skip = 0
        self._in_table = False
        self._cur_table: List[List[str]] = []
        self._cur_table_heading = ""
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
            self._in_heading = True
            self._heading_parts = []
        elif t in ("h2", "h3", "h4"):
            self._in_heading = True
            self._heading_parts = []
        elif t == "a" and attr_map.get("href"):
            self._in_a = True
            self._a_href = attr_map["href"]
            self._a_parts = []
        elif t == "table":
            self._in_table = True
            self._cur_table = []
            self._cur_table_heading = self._last_heading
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
        if t in ("h1", "h2", "h3", "h4") and self._in_heading:
            self._in_heading = False
            h_txt = re.sub(r"\s+", " ", " ".join(self._heading_parts)).strip()
            if h_txt:
                self._last_heading = h_txt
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
                self.tables.append({"heading": self._cur_table_heading, "rows": self._cur_table})

    def handle_data(self, data: str) -> None:
        if self._in_skip > 0:
            return
        clean = data.strip()
        if not clean:
            return
        self.body_chunks.append(clean)
        if self._in_h1:
            self.h1_parts.append(clean)
        if self._in_heading:
            self._heading_parts.append(clean)
        if self._in_a:
            self._a_parts.append(clean)
        if self._in_cell:
            self._cell_parts.append(clean)


def extract_markdown_tables(md_text: str) -> List[Dict[str, Any]]:
    """Extracts Markdown pipe tables (`| A | B |`) along with the nearest preceding heading."""
    tables: List[Dict[str, Any]] = []
    lines = md_text.splitlines()
    last_heading = ""
    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i].strip()
        if ln.startswith("#"):
            last_heading = ln.lstrip("# ").strip()
            i += 1
            continue
        if "|" in ln and i + 1 < n and re.match(r"^\|?[\s:\-|\+]+\|?$", lines[i + 1].strip()) and "-" in lines[i + 1]:
            cur_rows: List[List[str]] = []
            while i < n and "|" in lines[i]:
                raw_ln = lines[i].strip()
                if re.match(r"^\|?[\s:\-|\+]+\|?$", raw_ln) and "-" in raw_ln:
                    i += 1
                    continue
                cells = [re.sub(r"\*+", "", c).strip() for c in raw_ln.strip("|").split("|")]
                if any(cells):
                    cur_rows.append(cells)
                i += 1
            if len(cur_rows) >= 2:
                tables.append({"heading": last_heading, "rows": cur_rows})
            continue
        i += 1
    return tables


def parse_document(content: str, is_markdown: bool = False) -> Tuple[str, str, List[Dict[str, Any]], Set[str]]:
    """Unified parser for HTML OR r.jina.ai Markdown. Returns (title, body_text, tables, meta_dates)."""
    if is_markdown:
        title = ""
        m_title = re.search(r"^Title:\s*(.+)$", content, flags=re.MULTILINE)
        if m_title:
            title = m_title.group(1).strip()
        else:
            m_h1 = re.search(r"^#\s+(.+)$", content, flags=re.MULTILINE)
            if m_h1:
                title = m_h1.group(1).strip()
        tables = extract_markdown_tables(content)
        clean_body = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", content)
        return title, clean_body, tables, set()

    dom = LightweightDOMParser()
    dom.feed(content)
    dom.close()
    title = re.sub(r"\s+", " ", " ".join(dom.h1_parts)).strip()
    body_text = "\n".join(dom.body_chunks)
    tables = list(dom.tables)
    if not tables and "|" in body_text:
        tables.extend(extract_markdown_tables(body_text))
    return title, body_text, tables, dom.meta_dates


# ==============================================================================
# 3-TIER ANTI-403 REAL ARTICLE FETCHER (DIRECT -> CURL HTTP/2 -> R.JINA.AI)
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
            "careerpower.in": "CareerPower", "practicemock.com": "PracticeMock",
            "ixambee.com": "Ixambee", "jagranjosh.com": "Jagran Josh",
            "shiksha.com": "Shiksha", "prepp.in": "Prepp",
            "careers360.com": "Careers360", "collegedunia.com": "Collegedunia",
            "embibe.com": "Embibe", "entri.app": "Entri", "pw.live": "Physics Wallah",
        }
        for dom_k, label in known.items():
            if host.endswith(dom_k):
                return label
        return host.split(".")[0].title()
    except Exception:
        return fallback


def http_get_text(url: str, timeout: int = 14) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_get_json(url: str, timeout: int = 14) -> Any:
    req = Request(url, headers={"User-Agent": HEADERS["User-Agent"], "Accept": "application/json"})
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def http_post_json(url: str, payload: Dict[str, Any], timeout: int = 40) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def fetch_article_resilient(url: str) -> Tuple[Optional[str], bool]:
    """
    3-Tier Anti-403 Fetcher for real exam articles.
    Returns (content_text, is_markdown).
    """
    # Tier 1: Direct Python HTTP
    try:
        txt = http_get_text(url, timeout=12)
        if len(txt) > 800 and "just a moment..." not in txt.lower()[:1200]:
            return txt, False
    except Exception:
        pass

    # Tier 2: System curl --http2 (bypasses urllib TLS fingerprint blocks)
    if _HAS_CURL:
        try:
            proc = subprocess.run(
                [
                    "curl", "-sL", "--max-time", "12", "--http2",
                    "-H", f"User-Agent: {HEADERS['User-Agent']}",
                    "-H", "Accept-Language: en-IN,en;q=0.9",
                    url,
                ],
                capture_output=True,
                text=True,
                timeout=15,
            )
            txt = proc.stdout or ""
            if proc.returncode == 0 and len(txt) > 800 and "just a moment..." not in txt.lower()[:1200] and "403 forbidden" not in txt.lower()[:600]:
                return txt, False
        except Exception:
            pass

    # Tier 3: Clean Markdown Reader (bypasses Cloudflare 403 on Adda247/BankersAdda/SSCAdda/CareerPower)
    try:
        jina_url = f"https://r.jina.ai/{url}"
        req = Request(jina_url, headers={"User-Agent": HEADERS["User-Agent"], "Accept": "text/plain"})
        with urlopen(req, timeout=18) as resp:
            md_txt = resp.read().decode("utf-8", errors="ignore")
        if len(md_txt) > 500 and "warning: target url returned error 403" not in md_txt.lower()[:600]:
            return md_txt, True
    except Exception:
        pass

    return None, False


# ==============================================================================
# DATABASE I/O
# ==============================================================================
def load_database(path: Path = DB_PATH) -> Dict[str, Any]:
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        data.setdefault("schema_version", "3.9")
        data.setdefault("retention_days", RETENTION_DAYS)
        data.setdefault("locked_keys", {})
        data.setdefault("processed_urls", {})
        data.setdefault("exams", {})
        return data
    return {
        "schema_version": "3.9",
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
    db["schema_version"] = "3.9"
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
            existing = loaded if isinstance(loaded, list) else loaded.get("quarantined", [])
        except Exception:
            existing = []
    existing.append({"timestamp_ist": now_ist_str(), "reason": reason, "record": record})
    path.write_text(json.dumps({"last_updated_ist": now_ist_str(), "quarantined": existing[-200:]}, indent=2, ensure_ascii=False), encoding="utf-8")


def write_run_diagnostics(diag: Dict[str, Any], path: Path = QUARANTINE_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    quarantined: List[Dict[str, Any]] = []
    if path.exists():
        try:
            loaded = json.loads(path.read_text(encoding="utf-8"))
            quarantined = loaded if isinstance(loaded, list) else loaded.get("quarantined", [])
        except Exception:
            quarantined = []
    payload = {"last_updated_ist": now_ist_str(), "last_run_diagnostics": diag, "quarantined": quarantined[-200:]}
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")


# ==============================================================================
# OPTIONAL NON-SEARCH GEMINI FALLBACK (ZERO SEARCH GROUNDING QUOTA BURN!)
# ==============================================================================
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
                esc = False; continue
            if ch == "\\" and in_str:
                esc = True; continue
            if ch == '"':
                in_str = not in_str; continue
            if not in_str:
                if ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                    if depth == 0:
                        try:
                            obj = json.loads(cleaned[start : idx + 1])
                            if isinstance(obj, dict):
                                return obj
                        except Exception:
                            break
        start = cleaned.find("{", start + 1)
    return None


def normalize_model_name(name: str) -> str:
    n = (name or "").strip()
    return n[len("models/"):] if n.startswith("models/") else n


def build_gemini_model_chain() -> List[str]:
    global _MODEL_CHAIN
    if _MODEL_CHAIN is not None:
        return _MODEL_CHAIN
    chain: List[str] = []

    def add_u(m: str) -> None:
        c = normalize_model_name(m)
        if c and c not in chain and c not in _DEAD_MODELS and c not in _QUOTA_MODELS:
            chain.append(c)

    # Prefer Flash-Lite first (highest free-tier RPM/RPD quota!)
    add_u(DEFAULT_GEMINI_MODEL)
    add_u("gemini-flash-lite-latest")
    if ENV_GEMINI_MODEL:
        add_u(ENV_GEMINI_MODEL)
    add_u("gemini-flash-latest")
    _MODEL_CHAIN = chain
    return _MODEL_CHAIN


def call_gemini_non_search(prompt: str) -> Optional[Dict[str, Any]]:
    """Plain non-search JSON extraction on downloaded article text (with 429 circuit breaker)."""
    global _ACTIVE_MODEL, _GEMINI_CALLS_USED, _LAST_ERROR, _CONSECUTIVE_429, _GEMINI_DISABLED_FOR_RUN
    if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN:
        return None
    if time_budget_exceeded(margin_sec=12) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
        return None

    chain = build_gemini_model_chain()
    ordered = ([_ACTIVE_MODEL] if _ACTIVE_MODEL and _ACTIVE_MODEL not in _DEAD_MODELS and _ACTIVE_MODEL not in _QUOTA_MODELS else []) + [
        m for m in chain if m != _ACTIVE_MODEL and m not in _DEAD_MODELS and m not in _QUOTA_MODELS
    ]

    for model_name in ordered[:3]:
        if time_budget_exceeded(margin_sec=8) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
            return None
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.0, "responseMimeType": "application/json"},
        }
        _GEMINI_CALLS_USED += 1
        try:
            resp = http_post_json(endpoint, payload, timeout=35)
            cands = resp.get("candidates") or []
            if not cands:
                return None
            _CONSECUTIVE_429 = 0
            raw = "\n".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []) if isinstance(p, dict) and p.get("text"))
            parsed = extract_first_json_object(raw)
            if parsed is not None:
                _ACTIVE_MODEL = model_name
                time.sleep(2.0)
                return parsed
            return None
        except urllib.error.HTTPError as exc:
            body = ""
            try:
                body = exc.read().decode("utf-8", errors="ignore")[:200]
            except Exception:
                pass
            _LAST_ERROR = f"HTTP {exc.code} on {model_name}: {body[:100]}"
            print(f"[WARN] {_LAST_ERROR}")
            if exc.code == 404 or "no longer available" in body.lower():
                _DEAD_MODELS.add(model_name)
                if _ACTIVE_MODEL == model_name:
                    _ACTIVE_MODEL = None
                continue
            if exc.code == 429:
                _CONSECUTIVE_429 += 1
                _QUOTA_MODELS.add(model_name)
                if _CONSECUTIVE_429 >= 2:
                    _GEMINI_DISABLED_FOR_RUN = True
                    print("[CIRCUIT-BREAKER] Gemini HTTP 429 -> continuing 100% with Zero-LLM Option A.")
                    return None
                continue
            return None
        except Exception as exc:
            _LAST_ERROR = f"{model_name}: {exc}"
            continue
    return None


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
    r"\bState[\s-]*Wise.*", r"\bReview\b.*", r"\bDifficulty\s+Level.*",
    r"[,|:\-&–—]+$",
]

REJECT_TITLE_KEYWORDS = [
    "admit card download", "notification pdf", "apply online", "syllabus pdf",
    "salary structure", "eligibility criteria", "how to apply", "vacancy details",
    "question paper", "check answer key", "previous year",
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
    "apfc": "APFC", "uppcl": "UPPCL", "jssc": "JSSC", "hssc": "HSSC", "ossc": "OSSC",
    "wbpsc": "WBPSC", "kpsc": "KPSC", "appsc": "APPSC", "tspsc": "TSPSC", "cgpsc": "CGPSC",
    "isro": "ISRO", "drdo": "DRDO", "cat": "CAT", "clat": "CLAT", "gate": "GATE",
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
        if "expected cut" not in low_t and "exam analysis" not in low_t:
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
        r"\s*[\-|–—]\s*(?:Adda247|Testbook|Oliveboard|Guidely|CareerPower|BankersAdda|SSCAdda|PracticeMock|Ixambee|Jagran Josh|Shiksha|Careers360|Prepp|Collegedunia|Embibe|Entri|Live Hindustan|Times of India|Hindustan Times).*$",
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
# AI-3: MULTI-DATE & RANGE DATE DISAMBIGUATOR (STRICT LAST 20 DAYS ONLY!)
# ==============================================================================
MON_REGEX = (
    r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
    r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
)
DMY_PAT = rf"\b(\d{{1,2}})(?:st|nd|rd|th)?[\s\-]+{MON_REGEX}(?:[\s,\-]+(202\d))?\b"
MDY_PAT = rf"\b{MON_REGEX}[\s\-]+(\d{{1,2}})(?:st|nd|rd|th)?(?:[\s,\-]+(202\d))?\b"
MULTI_DAY_SAME_MON_PAT = rf"\b((?:\d{{1,2}}(?:st|nd|rd|th)?\s*(?:,|&|and|to|\-)\s*)+\d{{1,2}}(?:st|nd|rd|th)?)\s+{MON_REGEX}(?:[\s,\-]+(202\d))?\b"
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

    # 1. Multi-day lists/ranges sharing a month: e.g. "6, 7, 13 & 14 Dec 2026" or "12 to 14 Dec 2026"
    for m in re.finditer(MULTI_DAY_SAME_MON_PAT, snippet, flags=re.IGNORECASE):
        days_part, mon_str, yr_str = m.group(1), m.group(2), m.group(3)
        mon = MONTH_MAP.get(mon_str.lower().strip("."))
        yr = int(yr_str) if yr_str else default_year
        if not mon:
            continue
        rng_m = re.fullmatch(r"(\d{1,2})(?:st|nd|rd|th)?\s*(?:to|\-)\s*(\d{1,2})(?:st|nd|rd|th)?", days_part.strip(), flags=re.I)
        if rng_m:
            d_lo, d_hi = int(rng_m.group(1)), int(rng_m.group(2))
            if 1 <= d_lo <= d_hi <= 31 and (d_hi - d_lo) <= 7:
                for dd in range(d_lo, d_hi + 1):
                    iso = parse_ymd_in_window(yr, mon, dd)
                    if iso and iso not in found:
                        found.append(iso)
        else:
            for d_tok in re.findall(r"\d{1,2}", days_part):
                iso = parse_ymd_in_window(yr, mon, int(d_tok))
                if iso and iso not in found:
                    found.append(iso)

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
    return sorted(set(found))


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
        r"(?:exam\s+(?:was\s+|is\s+|has\s+been\s+)?(?:held|conducted|organized|scheduled)\s+on|"
        r"conducted\s+on|"
        r"held\s+on|"
        r"shift\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"day\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"exam\s+dates?[:\-\s]+)([^\n\.]{0,150})",
        body_text,
        flags=re.IGNORECASE,
    )
    for snip in conducted_snippets:
        for iso in extract_dates_from_text_snippet(snip, exam_year):
            if iso not in dates:
                dates.append(iso)
    return sorted(set(dates))[:6]


# ==============================================================================
# SECTIONAL SANITIZERS & ZERO-LLM OPTION-A PARSER (OVERALL + SECTIONAL!)
# ==============================================================================
CAT_ALIASES = {
    "UR": ["ur", "general", "gen", "unreserved", "ur / general", "general / ur", "general (ur)"],
    "OBC": ["obc", "obc-ncl", "obc (ncl)", "bc", "obc/ncl"],
    "EWS": ["ews"],
    "SC": ["sc"],
    "ST": ["st"],
}


def match_std_category(cell_text: str) -> Optional[str]:
    label = re.sub(r"\s+", " ", cell_text.lower()).strip(" :-*")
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


def extract_overall_cutoffs_from_tables(tables: List[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
    for tbl in tables:
        heading_low = tbl.get("heading", "").lower()
        rows = tbl.get("rows") or []
        if len(rows) < 2:
            continue
        if "sectional" in heading_low:
            continue
        t_low = " ".join(" ".join(r) for r in rows).lower()
        if not any(k in t_low for k in ("cut", "general", "obc", "ews", "ur")):
            continue

        # 1. Vertical [Category | Cut-Off]
        v_map: Dict[str, Dict[str, float]] = {}
        for row in rows:
            if len(row) < 2:
                continue
            std_cat = match_std_category(row[0])
            if std_cat:
                rng = parse_cutoff_range(row[1]) or (parse_cutoff_range(row[-1]) if len(row) > 2 else None)
                if rng:
                    v_map[std_cat] = rng
        if "UR" in v_map and len(v_map) >= 2:
            return v_map

        # 2. Horizontal [State/Exam | UR | OBC | EWS | SC | ST]
        header = rows[0]
        col_cat_map: Dict[int, str] = {}
        for idx, h_cell in enumerate(header):
            sc = match_std_category(h_cell)
            if sc:
                col_cat_map[idx] = sc
        if "UR" in col_cat_map.values() and len(col_cat_map) >= 2:
            h_vals: Dict[str, List[float]] = {c: [] for c in col_cat_map.values()}
            for row in rows[1:]:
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
    tables: List[Dict[str, Any]]
) -> Tuple[List[Dict[str, str]], str]:
    for tbl in tables:
        rows = tbl.get("rows") or []
        if len(rows) < 2:
            continue
        header_low = [h.lower() for h in rows[0]]
        sec_col = next((i for i, h in enumerate(header_low) if any(k in h for k in ("section", "subject", "paper"))), -1)
        ga_col = next((i for i, h in enumerate(header_low) if "good attempt" in h or "attempts" in h), -1)
        diff_col = next((i for i, h in enumerate(header_low) if "difficul" in h or "level" in h), -1)
        mm_col = next((i for i, h in enumerate(header_low) if "max" in h or "total q" in h or "marks" in h), -1)
        if sec_col == -1 or ga_col == -1:
            continue

        rows_out: List[Dict[str, str]] = []
        overall_ga = ""
        for row in rows[1:]:
            if max(sec_col, ga_col) >= len(row):
                continue
            sec_txt = row[sec_col].strip()
            ga_txt = row[ga_col].strip()
            diff_txt = row[diff_col].strip() if (diff_col != -1 and diff_col < len(row)) else "Moderate"
            mm_txt = row[mm_col].strip() if (mm_col != -1 and mm_col < len(row)) else ""
            if not sec_txt or not re.search(r"\d", ga_txt):
                continue
            if sec_txt.lower() in ("total", "overall", "grand total"):
                overall_ga = ga_txt
                continue
            rows_out.append({"section": sec_txt, "difficulty": diff_txt, "good_attempts": ga_txt, "max_marks": mm_txt})
        if rows_out:
            return sanitize_sectional_good_attempts(rows_out), overall_ga
    return [], ""


def extract_sectional_cutoffs_from_tables(
    tables: List[Dict[str, Any]], has_sectional_cutoff: bool
) -> List[Dict[str, Any]]:
    if not has_sectional_cutoff:
        return []
    for tbl in tables:
        heading_low = tbl.get("heading", "").lower()
        rows = tbl.get("rows") or []
        if len(rows) < 2:
            continue
        header = rows[0]
        header_low = [h.lower() for h in header]
        sec_col = next((i for i, h in enumerate(header_low) if any(k in h for k in ("section", "subject", "name of test"))), -1)
        if sec_col == -1:
            continue
        if "sectional" not in heading_low and not any("cut" in h for h in header_low):
            continue

        col_cat_map: Dict[int, str] = {}
        for idx, h_cell in enumerate(header):
            sc = match_std_category(h_cell)
            if sc:
                col_cat_map[idx] = sc

        mm_col = next((i for i, h in enumerate(header_low) if "max" in h or "marks" in h), -1)
        out: List[Dict[str, Any]] = []
        if col_cat_map:
            for row in rows[1:]:
                if sec_col >= len(row):
                    continue
                sec_name = row[sec_col].strip()
                if not sec_name or sec_name.lower() in ("total", "overall"):
                    continue
                cats: Dict[str, Any] = {}
                for c_idx, std_cat in col_cat_map.items():
                    if c_idx < len(row):
                        rng = parse_cutoff_range(row[c_idx], allow_small=True)
                        if rng:
                            cats[std_cat] = rng
                if cats:
                    out.append({
                        "section": sec_name,
                        "max_marks": row[mm_col].strip() if (mm_col != -1 and mm_col < len(row)) else "",
                        "cutoffs": cats,
                    })
        else:
            co_col = next((i for i, h in enumerate(header_low) if "cut" in h), -1)
            if co_col != -1:
                for row in rows[1:]:
                    if max(sec_col, co_col) >= len(row):
                        continue
                    sec_name = row[sec_col].strip()
                    rng = parse_cutoff_range(row[co_col], allow_small=True)
                    if sec_name and rng and sec_name.lower() not in ("total", "overall"):
                        out.append({
                            "section": sec_name,
                            "max_marks": row[mm_col].strip() if (mm_col != -1 and mm_col < len(row)) else "",
                            "cutoffs": {"UR": rng},
                        })
        if out:
            return sanitize_sectional_cutoffs(out, True)
    return []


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
        chunk[:4500],
        flags=re.IGNORECASE,
    )
    good_attempts = gm.group(1) if gm else ""
    return shift_timing, difficulty, good_attempts


def option_a_extract_records(
    canonical_name: str, tables: List[Dict[str, Any]], title: str, body_text: str
) -> List[Dict[str, Any]]:
    cutoffs = extract_overall_cutoffs_from_tables(tables)
    mode = "OPTION_A_TABLE"
    if not cutoffs:
        cutoffs = extract_cutoffs_from_inline_text(body_text)
        mode = "OPTION_A_INLINE_TEXT"
    if not cutoffs:
        return []

    has_sec_co = infer_has_sectional_cutoff(canonical_name, body_text)
    sec_ga, tbl_overall_ga = extract_sectional_good_attempts_from_tables(tables)
    sec_co = extract_sectional_cutoffs_from_tables(tables, has_sec_co)

    # 1. Explicit single shift in title (e.g. "... Shift 2 Analysis")
    title_shift = re.search(r"\bshift[\s\-:]*([1-4])\b", title, flags=re.IGNORECASE)
    if title_shift:
        sn = int(title_shift.group(1))
        st, diff, ga = extract_shift_metadata_from_chunk(body_text)
        return [{
            "shift_no": sn,
            "shift_timing": st,
            "difficulty": diff,
            "good_attempts": tbl_overall_ga or ga,
            "has_sectional_cutoff": has_sec_co,
            "sectional_good_attempts": sec_ga,
            "sectional_cutoffs": sec_co,
            "cutoffs": cutoffs,
            "extraction_mode": mode,
            "v99_complete": bool(sec_ga or tbl_overall_ga or ga),
        }]

    # 2. Multi-shift article (explicitly mentions Shift 1, Shift 2... OR "in 4 shifts" / "across 3 shifts")
    body_shifts = sorted({int(x) for x in re.findall(r"\bshift[\s\-:]*([1-4])\b", body_text[:6000], flags=re.IGNORECASE)})
    if not body_shifts:
        m_cnt = re.search(r"\b(?:across|in)\s+([2-4])\s+shifts?\b", body_text[:4000], flags=re.IGNORECASE)
        if m_cnt:
            body_shifts = list(range(1, int(m_cnt.group(1)) + 1))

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
                "has_sectional_cutoff": has_sec_co,
                "sectional_good_attempts": sec_ga,
                "sectional_cutoffs": sec_co,
                "cutoffs": local_cut,
                "extraction_mode": mode,
                "v99_complete": bool(sec_ga or ga or tbl_overall_ga),
            })
        return records

    # 3. Single-shift / overall exam-day analysis
    st, diff, ga = extract_shift_metadata_from_chunk(body_text)
    return [{
        "shift_no": 1,
        "shift_timing": st,
        "difficulty": diff,
        "good_attempts": tbl_overall_ga or ga,
        "has_sectional_cutoff": has_sec_co,
        "sectional_good_attempts": sec_ga,
        "sectional_cutoffs": sec_co,
        "cutoffs": cutoffs,
        "extraction_mode": mode,
        "v99_complete": bool(sec_ga or tbl_overall_ga or ga),
    }]


# ==============================================================================
# OPTIONAL OPTION-B (NON-SEARCH GEMINI ON DOWNLOADED ARTICLE TEXT)
# ==============================================================================
def option_b_extract_from_article_text(
    title: str, url: str, body_text: str, canonical_name: str
) -> List[Dict[str, Any]]:
    if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN:
        return []
    cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
    min_d = cutoff_dt.strftime("%Y-%m-%d")
    max_d = cur_dt.strftime("%Y-%m-%d")
    has_sec_co = infer_has_sectional_cutoff(canonical_name, body_text)

    prompt = f"""
Extract ONLY real shift-wise expected cut-offs and sectional good attempts EXPLICITLY written in this article.
Canonical Exam: {canonical_name}
Strict Allowed Exam Date Window (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}
Source URL: {url}
Title: {title}
Article Text:
{body_text[:9000]}

STRICT RULES:
1. Extract ONLY records whose exam_date is strictly inside {min_d}..{max_d}.
2. Include overall category cut-offs (UR, OBC, EWS, SC, ST), overall good_attempts, difficulty, sectional_good_attempts, and sectional_cutoffs (ONLY if explicitly present in the text).
3. Never guess or fabricate numbers.

Return STRICT JSON:
{{
  "has_sectional_cutoff": {str(has_sec_co).lower()},
  "records": [
    {{
      "exam_date": "YYYY-MM-DD",
      "shift_no": 1,
      "shift_timing": "",
      "difficulty": "Easy to Moderate",
      "good_attempts": "68 - 73",
      "cutoffs": {{"UR": {{"min": 71.0, "max": 75.0}}, "OBC": {{"min": 68.0, "max": 72.0}}}},
      "sectional_good_attempts": [{{"section": "Reasoning", "difficulty": "Easy", "good_attempts": "35 - 38", "max_marks": "40"}}],
      "sectional_cutoffs": []
    }}
  ]
}}
"""
    res = call_gemini_non_search(prompt)
    if not res or not isinstance(res.get("records"), list):
        return []
    exam_has_sec = bool(res.get("has_sectional_cutoff", has_sec_co))
    out: List[Dict[str, Any]] = []
    for r in res["records"]:
        r["has_sectional_cutoff"] = exam_has_sec
        r["sectional_good_attempts"] = sanitize_sectional_good_attempts(r.get("sectional_good_attempts"))
        r["sectional_cutoffs"] = sanitize_sectional_cutoffs(r.get("sectional_cutoffs"), exam_has_sec)
        r["extraction_mode"] = "OPTION_B_LLM_ARTICLE"
        r["v99_complete"] = True
        out.append(r)
    return out


# ==============================================================================
# AI-6: INTEGRITY AUDITOR & AI-4 PERMANENT LOCK GATEKEEPER
# ==============================================================================
def audit_record(
    rec: Dict[str, Any],
    exam_date: str,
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
        return False, f"Rejected unverified publish-date match: {exam_date}"

    shift_no = rec.get("shift_no")
    if not isinstance(shift_no, int) or shift_no not in (1, 2, 3, 4):
        return False, f"Invalid shift_no: {shift_no}"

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


def upsert_verified_shift(
    db: Dict[str, Any],
    exam_id: str,
    canonical_name: str,
    exam_year: int,
    exam_date: str,
    rec: Dict[str, Any],
    source_name: str,
    source_url: str,
    pub_dates: Set[str],
    explicit_dates_from_text: List[str],
    quarantine_path: Path = QUARANTINE_PATH,
) -> Tuple[bool, str]:
    shift_no = int(rec["shift_no"])
    lock_key = make_lock_key(exam_id, exam_date, shift_no)

    if lock_key in db["locked_keys"]:
        existing_sh = db.get("exams", {}).get(exam_id, {}).get("dates", {}).get(exam_date, {}).get("shifts", {}).get(f"shift_{shift_no}")
        # One-time enrichment ONLY if existing shift lacks good_attempts/sectional data AND new record brings real data
        if existing_sh and not existing_sh.get("v99_complete") and (rec.get("good_attempts") or rec.get("sectional_good_attempts") or rec.get("sectional_cutoffs")):
            changed = False
            if rec.get("good_attempts") and not existing_sh.get("good_attempts"):
                existing_sh["good_attempts"] = rec["good_attempts"]
                changed = True
            if rec.get("shift_timing") and not existing_sh.get("shift_timing"):
                existing_sh["shift_timing"] = rec["shift_timing"]
                changed = True
            if rec.get("sectional_good_attempts") and not existing_sh.get("sectional_good_attempts"):
                existing_sh["sectional_good_attempts"] = rec["sectional_good_attempts"]
                changed = True
            if rec.get("sectional_cutoffs") and not existing_sh.get("sectional_cutoffs"):
                existing_sh["sectional_cutoffs"] = rec["sectional_cutoffs"]
                existing_sh["has_sectional_cutoff"] = True
                db["exams"][exam_id]["has_sectional_cutoff"] = True
                changed = True
            if changed:
                existing_sh["v99_complete"] = True
                return True, f"ENRICHED-ONCE-AND-LOCKED ({lock_key})"
        return False, f"SKIP-LOCKED ({lock_key})"

    ok, reason = audit_record(rec, exam_date, pub_dates, explicit_dates_from_text)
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
            "dates": {},
        },
    )
    if rec.get("has_sectional_cutoff"):
        exam_obj["has_sectional_cutoff"] = True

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
        "v99_complete": bool(rec.get("v99_complete", False)),
        "extraction_mode": rec.get("extraction_mode", "OPTION_A_TABLE"),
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
# MULTI-CHANNEL REAL DISCOVERY (WP REST API + BING WEB RSS + WP RSS + BING NEWS)
# ==============================================================================
def collect_wp_rest_articles() -> List[Dict[str, str]]:
    """Fetches recent last-20-days posts directly from WordPress REST APIs (with full HTML!)."""
    cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 2)
    after_iso = cutoff_dt.strftime("%Y-%m-%dT00:00:00")
    out: List[Dict[str, str]] = []
    seen: Set[str] = set()

    for src in WP_REST_SOURCES:
        if time_budget_exceeded(margin_sec=130):
            break
        src_name = src["name"]
        base = src["api_base"]
        for term in ("cut off", "exam analysis"):
            url = f"{base}?search={quote_plus(term)}&after={quote_plus(after_iso)}&per_page=15"
            try:
                posts = http_get_json(url, timeout=14)
                if not isinstance(posts, list):
                    continue
                for p in posts:
                    link = str(p.get("link", "")).strip()
                    title = html_lib.unescape(re.sub(r"<[^>]+>", "", str((p.get("title") or {}).get("rendered", "")))).strip()
                    content = str((p.get("content") or {}).get("rendered", ""))
                    pub_iso = str(p.get("date", ""))[:10]
                    if not link or not title or link in seen:
                        continue
                    seen.add(link)
                    out.append({"title": title, "url": link, "site": src_name, "pub_iso": pub_iso, "html": content})
            except Exception as exc:
                print(f"[WARN] WP-REST skipped ({src_name}, '{term}'): {exc}")
    print(f"[WP-REST] Collected {len(out)} full-HTML articles within last {RETENTION_DAYS}d")
    return out


def collect_bing_web_and_news_urls(target_exam: str = "") -> List[Dict[str, str]]:
    """
    Bing Web Search RSS (`bing.com/search?format=rss`) + Bing News RSS:
    Returns direct publisher URLs across Adda247, BankersAdda, SSCAdda, Testbook,
    Oliveboard, PracticeMock, Guidely, CareerPower, Jagran Josh, Prepp!
    """
    cur_dt = now_ist()
    mon_name = cur_dt.strftime("%B")
    prev_mon = (cur_dt - timedelta(days=RETENTION_DAYS)).strftime("%B")
    cur_yr = cur_dt.year
    mon_expr = f"{mon_name}" if mon_name == prev_mon else f"({mon_name} OR {prev_mon})"

    queries = (
        [
            f"{target_exam} expected cut off {cur_yr} {mon_expr} exam analysis",
            f"{target_exam} shift 1 shift 2 good attempts expected cut off {cur_yr}",
        ]
        if target_exam
        else [
            f"expected cut off exam analysis {mon_expr} {cur_yr} IBPS OR RRB OR SBI site:oliveboard.in OR site:testbook.com OR site:bankersadda.com OR site:adda247.com",
            f"expected cut off exam analysis {mon_expr} {cur_yr} SSC OR Railway OR NTPC OR ALP OR JE site:oliveboard.in OR site:testbook.com OR site:sscadda.com OR site:adda247.com",
            f"expected cut off exam analysis {mon_expr} {cur_yr} CTET OR UGC NET OR UPPCS OR BPSC OR Police site:testbook.com OR site:adda247.com OR site:jagranjosh.com",
            f"shift 1 shift 2 exam analysis good attempts {mon_expr} {cur_yr} site:practicemock.com OR site:oliveboard.in OR site:testbook.com",
        ]
    )

    items: List[Dict[str, str]] = []
    seen: Set[str] = set()
    cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 3)

    for q in queries:
        rss_endpoints = [
            ("BingWeb", f"https://www.bing.com/search?q={quote_plus(q)}&format=rss&mkt=en-IN"),
            ("BingNews", f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN"),
        ]
        for origin, rss_url in rss_endpoints:
            try:
                xml_txt = http_get_text(rss_url, timeout=14)
                root = ET.fromstring(xml_txt)
                for it in root.findall(".//item")[:14]:
                    title = (it.findtext("title") or "").strip()
                    raw_link = (it.findtext("link") or "").strip()
                    pub_raw = (it.findtext("pubDate") or "").strip()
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
                    if direct_url in seen or "news.google.com" in low or "youtube.com" in low:
                        continue
                    seen.add(direct_url)
                    items.append({
                        "title": title,
                        "url": direct_url,
                        "site": source_site_from_url(direct_url, origin),
                        "pub_iso": pub_iso,
                    })
            except Exception as exc:
                print(f"[WARN] {origin} RSS skipped: {exc}")

    print(f"[BING-DISCOVERY] Collected {len(items)} direct publisher URLs")
    return items[:45]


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


# ==============================================================================
# ARTICLE PROCESSOR (MULTI-DATE + MULTI-SHIFT + SECTIONAL ZERO-LLM FIRST!)
# ==============================================================================
def process_article_content(
    db: Dict[str, Any],
    raw_title: str,
    content: str,
    source_name: str,
    article_url: str,
    is_markdown: bool = False,
    extra_pub_iso: str = "",
    allow_llm: bool = True,
    quarantine_path: Path = QUARANTINE_PATH,
) -> int:
    parsed_title, body_text, tables, meta_dates = parse_document(content, is_markdown=is_markdown)
    effective_title = parsed_title or raw_title

    ident = normalize_exam_identity(effective_title, body_text)
    if not ident:
        return 0
    exam_id, canonical_name, exam_year = ident

    pub_dates = set(meta_dates)
    if extra_pub_iso:
        pub_dates.add(extra_pub_iso)

    explicit_dates = extract_explicit_exam_dates(effective_title, body_text, exam_year, article_url)
    if not explicit_dates and pub_dates:
        if all(not is_date_within_retention_window(pd, RETENTION_DAYS + 3) for pd in pub_dates):
            db["processed_urls"][article_url] = now_ist().isoformat()
            return 0

    saved_count = 0

    # OPTION A (100% ZERO-LLM — handles SINGLE-DATE AND MULTI-DATE articles!)
    if explicit_dates:
        opt_a_records = option_a_extract_records(canonical_name, tables, effective_title, body_text)
        if opt_a_records:
            for d_iso in explicit_dates:
                for rec in opt_a_records:
                    saved, msg = upsert_verified_shift(
                        db, exam_id, canonical_name, exam_year, d_iso,
                        rec, source_name, article_url, pub_dates, explicit_dates, quarantine_path
                    )
                    print(f"  [OPTION-A | {source_name}] {msg}")
                    if saved:
                        saved_count += 1
            db["processed_urls"][article_url] = now_ist().isoformat()
            return saved_count

    # OPTION B (Optional Non-Search Gemini fallback ONLY when Option A couldn't parse & no 429!)
    if allow_llm and not _GEMINI_DISABLED_FOR_RUN and (explicit_dates or any(is_date_within_retention_window(pd, RETENTION_DAYS) for pd in pub_dates)):
        for rec in option_b_extract_from_article_text(effective_title, article_url, body_text, canonical_name):
            ed = str(rec.get("exam_date", "")).strip()
            if not ed or not rec.get("shift_no"):
                continue
            saved, msg = upsert_verified_shift(
                db, exam_id, canonical_name, exam_year, ed,
                rec, source_name, article_url, pub_dates, explicit_dates or [ed], quarantine_path
            )
            print(f"  [OPTION-B | {source_name}] {msg}")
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
        f"[BOOT] SNB V9.9 Zero-429 Anti-403 Engine | IST: {now_ist_str()} | "
        f"Window: {cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')} ({RETENTION_DAYS}d) | "
        f"curl={_HAS_CURL}"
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
    fetched_ok = 0
    fetched_via_md = 0
    fetch_failed = 0

    # PASS 1: WordPress REST API (Direct JSON + Full HTML — Zero 403, Zero LLM!)
    for art in collect_wp_rest_articles():
        if time_budget_exceeded(margin_sec=110):
            break
        if target_exam_filter and target_exam_filter not in f"{art['title']} {art['url']}".lower():
            continue
        if art["url"] in db["processed_urls"]:
            continue
        fetched_ok += 1
        newly_saved += process_article_content(
            db, art["title"], f"<html><body><h1>{art['title']}</h1>{art['html']}</body></html>",
            art["site"], art["url"], is_markdown=False, extra_pub_iso=art["pub_iso"], allow_llm=True
        )

    # PASS 2: WordPress Category RSS `/feed/` XML (Oliveboard, PracticeMock, etc.)
    for src in WP_RSS_FEEDS:
        if time_budget_exceeded(margin_sec=90):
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
            if time_budget_exceeded(margin_sec=85):
                break
            if target_exam_filter and target_exam_filter not in f"{it['title']} {it['link']}".lower():
                continue
            if it["link"] in db["processed_urls"]:
                continue
            html_body = it["content_html"]
            is_md = False
            if len(html_body) < 400:
                html_body, is_md = fetch_article_resilient(it["link"])
                if not html_body:
                    fetch_failed += 1
                    continue
                if is_md:
                    fetched_via_md += 1
            fetched_ok += 1
            content = html_body if is_md else f"<html><body><h1>{it['title']}</h1>{html_body}</body></html>"
            newly_saved += process_article_content(
                db, it["title"], content, src_name, it["link"], is_markdown=is_md, extra_pub_iso=it["pub_iso"], allow_llm=True
            )

    # PASS 3: Bing Web Search RSS + Bing News RSS + 3-Tier Anti-403 Resilient Fetcher!
    bing_items = collect_bing_web_and_news_urls(target_exam=target_exam_filter)
    for art in bing_items:
        if time_budget_exceeded(margin_sec=20):
            break
        url = art["url"]
        if url in db["processed_urls"]:
            continue
        content, is_md = fetch_article_resilient(url)
        if not content:
            fetch_failed += 1
            print(f"  [FETCH-FAIL] {art['site']}: {url[:70]}")
            continue
        fetched_ok += 1
        if is_md:
            fetched_via_md += 1
        newly_saved += process_article_content(
            db, art["title"], content, art["site"], url, is_markdown=is_md, extra_pub_iso=art["pub_iso"], allow_llm=True
        )
        time.sleep(0.3)

    purge_expired_records(db, RETENTION_DAYS)

    diag = {
        "run_at_ist": now_ist_str(),
        "window": f"{cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')}",
        "bing_urls_discovered": len(bing_items),
        "articles_fetched_ok": fetched_ok,
        "articles_via_md_reader": fetched_via_md,
        "articles_fetch_failed": fetch_failed,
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
