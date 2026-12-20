#!/usr/bin/env python3
"""
Sarkari Naukar Banega — V11.0 Six-AI Real Shift-Wise Cut-Off & Sectional Engine
===============================================================================
Pure Python stdlib + system curl (zero pip crashes, zero dummy/hardcoded data).
Works with v8_cutoff_guard.yml and snb_cutoff_v9_patch.js (V11.0).

REAL WORKING 6-AI ARCHITECTURE + OPTION A & OPTION B (Every module executes real logic):
  1. AGENTIC AI (`AgenticDiscoveryOrchestrator`):
     - Autonomous multi-channel planner backed by `v8_cutoff_exam_registry.json`.
     - Scans WordPress REST APIs, WP RSS feeds, and Bing News/Web RSS across trusted
       Indian exam portals (Adda247, BankersAdda, SSCAdda, Testbook, Oliveboard,
       PracticeMock, Guidely, CareerPower, Ixambee, Entri, Jagran Josh, Prepp).
     - Detects incomplete shifts (analysis-only awaiting cut-offs, missing shifts,
       or missing sectional breakdowns) and autonomously spawns targeted companion
       article fetches via 3-tier anti-403 transport (Direct -> curl --http2 -> r.jina.ai).
  2. NARROW AI (`NarrowDeterministicClassifier`):
     - Canonical exam normalizer & alias merger (clean "Exam Name YYYY" format).
     - Hard-disqualifier filter (rejects Notifications, Admit Cards, Syllabus,
       Shortlists, Final Merit Lists, Previous-Year Cut-Offs, JAIIB/CAIIB).
     - Multi-format Indian date/range disambiguator ("6, 7, 13 & 14 Dec 2026",
       "10 to 12 Dec", DD/MM/YYYY, URL slug dates) enforcing the strict 20-day
       IST rolling window and blocking publish/crawl dates from becoming exam dates.
  3. OPTION A (`OptionADeterministicExtractor`):
     - Zero-LLM, zero-quota HTML `<table>` + Markdown `| ... |` pipe-table + inline
       extractor for Overall Cut-Offs (vertical & horizontal tables), Overall Good
       Attempts, Shift Timings, Difficulty, Section-Wise Good Attempts, and
       Sectional Cut-Offs (only when applicable & present).
  4. GENERATIVE AI — OPTION B (`OptionBGenerativeExtractor`):
     - Strict zero-hallucination `gemini-3.5-flash-lite` (with automatic HTTP
       503/404/429 model rotation & circuit breaker) running ONLY on combined real
       downloaded article text bundles when Option A misses shifts/sections/cut-offs.
  5. DEVINE AI (`DevineSelfAuditingGuard`):
     - Autonomous mathematical, structural & chronological auditor + auto-sanitizer
       (prevents null/string/swapped-range crashes, checks UR/OBC/EWS/SC/ST bounds
       & ordering, validates sectional data, and permanently purges expired >20-day
       records from DB, Registry, Lock Keys & Processed URLs on every run).
  6. SKYDIVE AI (`SkydiveCrossSourceReconciler`):
     - Deep cross-source reconciliation & shift-intelligence engine: merges multi-portal
       ranges into consensus cut-off bands, computes shift normalization potential,
       ranks real sections into Scoring vs Tough/Risk sections from actual sectional
       data, and builds real data-driven Next-Step Action Plans (zero dummy text).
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
from urllib.parse import parse_qs, quote_plus, unquote, urlparse
from urllib.request import Request, urlopen

# ==============================================================================
# GLOBAL CONFIGURATION
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))
REGISTRY_PATH = Path(os.getenv("SNB_REGISTRY_PATH", "v8_cutoff_exam_registry.json"))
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
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("SNB_MAX_RUNTIME_SECONDS", "250"))
MAX_GEMINI_CALLS = int(os.getenv("SNB_MAX_GEMINI_CALLS", "12"))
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


# ==============================================================================
# TIME & STRICT 20-DAY ROLLING WINDOW UTILITIES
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
# LOW-LEVEL TRANSPORT & HTML/MARKDOWN PARSING
# ==============================================================================
class LightweightDOMParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.meta_dates: Set[str] = set()
        self.h1_parts: List[str] = []
        self.tables: List[Dict[str, Any]] = []
        self.body_chunks: List[str] = []

        self._in_h1 = False
        self._in_heading = False
        self._heading_parts: List[str] = []
        self._last_heading = ""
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
        if self._in_cell:
            self._cell_parts.append(clean)


def extract_markdown_tables(md_text: str) -> List[Dict[str, Any]]:
    tables: List[Dict[str, Any]] = []
    lines = md_text.splitlines()
    last_heading = ""
    i, n = 0, len(lines)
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
    """3-Tier Anti-403 Fetcher: Direct HTTP -> curl --http2 -> r.jina.ai Markdown reader."""
    try:
        txt = http_get_text(url, timeout=12)
        if len(txt) > 800 and "just a moment..." not in txt.lower()[:1200]:
            return txt, False
    except Exception:
        pass

    if _HAS_CURL:
        try:
            proc = subprocess.run(
                [
                    "curl", "-sL", "--max-time", "12", "--http2",
                    "-H", f"User-Agent: {HEADERS['User-Agent']}",
                    "-H", "Accept-Language: en-IN,en;q=0.9",
                    url,
                ],
                capture_output=True, text=True, timeout=15,
            )
            txt = proc.stdout or ""
            if proc.returncode == 0 and len(txt) > 800 and "just a moment..." not in txt.lower()[:1200] and "403 forbidden" not in txt.lower()[:600]:
                return txt, False
        except Exception:
            pass

    try:
        req = Request(f"https://r.jina.ai/{url}", headers={"User-Agent": HEADERS["User-Agent"], "Accept": "text/plain"})
        with urlopen(req, timeout=18) as resp:
            md_txt = resp.read().decode("utf-8", errors="ignore")
        if len(md_txt) > 500 and "warning: target url returned error 403" not in md_txt.lower()[:600]:
            return md_txt, True
    except Exception:
        pass

    return None, False


# ==============================================================================
# AI MODULE 2: NARROW AI (`NarrowDeterministicClassifier`)
# Canonical Normalizer, Hard-Disqualifier & Strict 20-Day Date Disambiguator
# ==============================================================================
class NarrowDeterministicClassifier:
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

    TITLE_MUST_HAVE = (
        "exam analysis", "expected cut off", "expected cut-off", "expected cutoff",
        "cut off", "cut-off", "cutoff", "good attempts", "shift 1", "shift 2", "shift 3", "shift 4",
    )

    HARD_DISQUALIFY = (
        "shortlist", "final cut off", "final cut-off", "final cutoff",
        "selection list", "waiting list", "jaiib", "caiib", "previous year",
        "notification", "admit card", "syllabus", "salary", "eligibility",
        "apply online", "mock test", "study plan", "books for", "merit list",
        "final result", "how to prepare", "preparation strategy", "exam pattern",
        "score card", "scorecard", "answer key", "vacancy", "application form",
    )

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
        "sidbi": "SIDBI", "irdai": "IRDAI", "pfrda": "PFRDA", "fci": "FCI", "ecgc": "ECGC",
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

    EXAMS_WITH_SECTIONAL_CO = (
        "ibps rrb", "ibps clerk", "ibps po", "ibps so", "rbi ", "nabard",
        "lic aao", "niacl", "uiic", "nicl", "oicl", "gicl",
    )
    EXAMS_WITHOUT_SECTIONAL_CO = (
        "sbi clerk", "sbi po", "ssc cgl", "ssc chsl", "ssc cpo", "ssc mts",
        "ssc je", "ssc gd", "rrb ntpc", "rrb alp", "rrb je", "rrb group d",
        "ctet", "upsc", "uppcs", "bpsc", "upsssc",
    )

    MON_REGEX = (
        r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
        r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
    )
    DMY_PAT = rf"\b(\d{{1,2}})(?:st|nd|rd|th)?[\s\-]+{MON_REGEX}(?:[\s,\-]+(202\d))?\b"
    MDY_PAT = rf"\b{MON_REGEX}[\s\-]+(\d{{1,2}})(?:st|nd|rd|th)?(?:[\s,\-]+(202\d))?\b"
    MULTI_DAY_PAT = rf"\b((?:\d{{1,2}}(?:st|nd|rd|th)?\s*(?:,|&|and|to|\-)\s*)+\d{{1,2}}(?:st|nd|rd|th)?)\s+{MON_REGEX}(?:[\s,\-]+(202\d))?\b"
    NUM_DMY_PAT = r"\b(\d{1,2})[/\-](\d{1,2})[/\-](202\d)\b"
    ISO_PAT = r"\b(202\d)-(\d{2})-(\d{2})\b"

    @classmethod
    def is_relevant_title(cls, title: str) -> bool:
        low = (title or "").lower()
        if not any(sig in low for sig in cls.TITLE_MUST_HAVE):
            return False
        if any(hard in low for hard in cls.HARD_DISQUALIFY):
            return False
        return True

    @classmethod
    def infer_has_sectional_cutoff(cls, canonical_name: str, body_text: str = "") -> Optional[bool]:
        low = canonical_name.lower()
        if any(k in low for k in cls.EXAMS_WITHOUT_SECTIONAL_CO):
            return False
        if any(k in low for k in cls.EXAMS_WITH_SECTIONAL_CO):
            return True
        b_low = body_text.lower()
        if "no sectional cut" in b_low or "without sectional cut" in b_low:
            return False
        if "sectional cut off" in b_low or "sectional cut-off" in b_low or "sectional cutoff" in b_low:
            return True
        return None

    @classmethod
    def smart_title_case(cls, text: str) -> str:
        out = []
        for tok in text.split():
            low = tok.lower()
            if low in cls.ACRONYM_FIX:
                out.append(cls.ACRONYM_FIX[low])
            elif re.fullmatch(r"[ivx]+", low):
                out.append(tok.upper())
            else:
                out.append(tok[0].upper() + tok[1:].lower() if tok else "")
        return " ".join(out)

    @classmethod
    def canonicalize(cls, raw_name: str, exam_year: int) -> Tuple[str, str]:
        clean_base = re.sub(r"\b202\d\b", "", raw_name)
        clean_base = re.sub(r"[^A-Za-z0-9\s\-]", " ", clean_base)
        clean_base = re.sub(r"\s+", " ", clean_base).strip(" -")
        base = cls.CANONICAL_ALIAS_MAP.get(clean_base.lower(), cls.smart_title_case(clean_base))
        canonical_name = f"{base} {exam_year}"
        exam_id = re.sub(r"[^a-z0-9]+", "_", canonical_name.lower()).strip("_")
        return exam_id, canonical_name

    @classmethod
    def normalize_identity(cls, raw_title: str, page_text: str = "") -> Optional[Tuple[str, str, int]]:
        if not cls.is_relevant_title(raw_title):
            return None
        ym = re.search(r"\b(202[4-9])\b", raw_title) or re.search(r"\b(202[4-9])\b", page_text[:1000])
        if not ym:
            return None
        exam_year = int(ym.group(1))
        cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS)
        if exam_year < cutoff_dt.year - 1:
            return None

        cleaned = re.sub(
            r"\s*[\-|–—]\s*(?:Adda247|Testbook|Oliveboard|Guidely|CareerPower|BankersAdda|SSCAdda|PracticeMock|Ixambee|Jagran Josh|Shiksha|Careers360|Prepp|Collegedunia|Embibe|Entri|Live Hindustan|Times of India|Hindustan Times).*$",
            "",
            raw_title,
            flags=re.IGNORECASE,
        )
        for pat in cls.NOISE_PATTERNS:
            cleaned = re.sub(pat, "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(cls.DMY_PAT, "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(cls.MDY_PAT, "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\b202\d\b", "", cleaned)
        cleaned = re.sub(r"[^A-Za-z0-9\s\-]", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip(" -")

        words = cleaned.split()
        if len(words) < 2 or len(words) > 7:
            return None
        exam_id, canonical_name = cls.canonicalize(cleaned, exam_year)
        return exam_id, canonical_name, exam_year

    @classmethod
    def _parse_ymd_window(cls, y: int, m: int, d: int) -> Optional[str]:
        try:
            iso = datetime(y, m, d).strftime("%Y-%m-%d")
        except ValueError:
            return None
        return iso if is_date_within_retention_window(iso, RETENTION_DAYS) else None

    @classmethod
    def extract_dates_from_snippet(cls, snippet: str, default_year: int) -> List[str]:
        found: List[str] = []
        for m in re.finditer(cls.MULTI_DAY_PAT, snippet, flags=re.IGNORECASE):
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
                        iso = cls._parse_ymd_window(yr, mon, dd)
                        if iso and iso not in found:
                            found.append(iso)
            else:
                for d_tok in re.findall(r"\d{1,2}", days_part):
                    iso = cls._parse_ymd_window(yr, mon, int(d_tok))
                    if iso and iso not in found:
                        found.append(iso)
        for m in re.finditer(cls.ISO_PAT, snippet):
            iso = cls._parse_ymd_window(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            if iso and iso not in found:
                found.append(iso)
        for m in re.finditer(cls.DMY_PAT, snippet, flags=re.IGNORECASE):
            mon = MONTH_MAP.get(m.group(2).lower().strip("."))
            if mon:
                iso = cls._parse_ymd_window(int(m.group(3)) if m.group(3) else default_year, mon, int(m.group(1)))
                if iso and iso not in found:
                    found.append(iso)
        for m in re.finditer(cls.MDY_PAT, snippet, flags=re.IGNORECASE):
            mon = MONTH_MAP.get(m.group(1).lower().strip("."))
            if mon:
                iso = cls._parse_ymd_window(int(m.group(3)) if m.group(3) else default_year, mon, int(m.group(2)))
                if iso and iso not in found:
                    found.append(iso)
        for m in re.finditer(cls.NUM_DMY_PAT, snippet):
            iso = cls._parse_ymd_window(int(m.group(3)), int(m.group(2)), int(m.group(1)))
            if iso and iso not in found:
                found.append(iso)
        return sorted(set(found))

    @classmethod
    def extract_unfiltered_dates(cls, snippet: str, default_year: int) -> List[str]:
        found: List[str] = []
        for m in re.finditer(cls.DMY_PAT, snippet, flags=re.IGNORECASE):
            mon = MONTH_MAP.get(m.group(2).lower().strip("."))
            if mon:
                yr = int(m.group(3)) if m.group(3) else default_year
                try:
                    iso = datetime(yr, mon, int(m.group(1))).strftime("%Y-%m-%d")
                    if iso not in found:
                        found.append(iso)
                except ValueError:
                    pass
        for m in re.finditer(cls.MDY_PAT, snippet, flags=re.IGNORECASE):
            mon = MONTH_MAP.get(m.group(1).lower().strip("."))
            if mon:
                yr = int(m.group(3)) if m.group(3) else default_year
                try:
                    iso = datetime(yr, mon, int(m.group(2))).strftime("%Y-%m-%d")
                    if iso not in found:
                        found.append(iso)
                except ValueError:
                    pass
        return found

    @classmethod
    def is_explicitly_expired(cls, title: str, body_text: str, exam_year: int) -> bool:
        t_dates = cls.extract_unfiltered_dates(title, exam_year)
        if t_dates:
            return all(not is_date_within_retention_window(d, RETENTION_DAYS) for d in t_dates)
        snips = re.findall(
            r"(?:exam\s+(?:was\s+)?(?:held|conducted|organized)\s+on|conducted\s+on|held\s+on)([^\n\.]{0,90})",
            body_text[:2500],
            flags=re.IGNORECASE,
        )
        b_dates: List[str] = []
        for s in snips:
            b_dates.extend(cls.extract_unfiltered_dates(s, exam_year))
        if b_dates:
            return all(not is_date_within_retention_window(d, RETENTION_DAYS) for d in b_dates)
        return False

    @classmethod
    def extract_conducted_dates(cls, title: str, body_text: str, exam_year: int, article_url: str = "") -> List[str]:
        dates: List[str] = []
        for iso in cls.extract_dates_from_snippet(title, exam_year):
            if iso not in dates:
                dates.append(iso)
        if article_url:
            slug = urlparse(article_url).path.replace("/", " ").replace("_", " ")
            for iso in cls.extract_dates_from_snippet(slug, exam_year):
                if iso not in dates:
                    dates.append(iso)
        snips = re.findall(
            r"(?:exam\s+(?:was\s+|is\s+|has\s+been\s+)?(?:held|conducted|organized|scheduled)\s+on|"
            r"conducted\s+on|held\s+on|shift\s*\d\s*(?:on|of|date)?[:\-\s]+|"
            r"day\s*\d\s*(?:on|of|date)?[:\-\s]+|exam\s+dates?[:\-\s]+)([^\n\.]{0,150})",
            body_text,
            flags=re.IGNORECASE,
        )
        for snip in snips:
            for iso in cls.extract_dates_from_snippet(snip, exam_year):
                if iso not in dates:
                    dates.append(iso)
        return sorted(set(dates))[:8]

    @classmethod
    def relevance_score(cls, title: str, explicit_dates: List[str]) -> int:
        low = (title or "").lower()
        score = 0
        if "exam analysis" in low:
            score += 4
        if "expected cut" in low or "cut off" in low or "cut-off" in low:
            score += 4
        if re.search(r"\bshift\s*[1-4]\b", low):
            score += 3
        if "good attempts" in low:
            score += 2
        if explicit_dates:
            score += 5
        return score


# ==============================================================================
# AI MODULE 3A: OPTION A (`OptionADeterministicExtractor` — ZERO-LLM ENGINE)
# ==============================================================================
class OptionADeterministicExtractor:
    CAT_ALIASES = {
        "UR": ["ur", "general", "gen", "unreserved", "ur / general", "general / ur", "general (ur)"],
        "OBC": ["obc", "obc-ncl", "obc (ncl)", "bc", "obc/ncl"],
        "EWS": ["ews"],
        "SC": ["sc"],
        "ST": ["st"],
    }

    @classmethod
    def match_category(cls, cell_text: str) -> Optional[str]:
        label = re.sub(r"\s+", " ", cell_text.lower()).strip(" :-*")
        for std_cat, aliases in cls.CAT_ALIASES.items():
            if any(re.fullmatch(rf"{re.escape(a)}(?:\s*\([^)]*\))?", label) for a in aliases):
                return std_cat
        return None

    @classmethod
    def parse_range(cls, cell_text: str, allow_small: bool = False) -> Optional[Dict[str, float]]:
        nums = [float(x) for x in re.findall(r"\b(\d{1,3}(?:\.\d{1,2})?)\b", cell_text)]
        if not nums:
            return None
        floor = 1.0 if allow_small else 10.0
        if len(nums) == 1:
            val = nums[0]
            return {"min": val, "max": val} if floor <= val <= 1000.0 else None
        lo, hi = min(nums[0], nums[1]), max(nums[0], nums[1])
        if lo < floor or hi > 1000.0 or (hi - lo) > 55.0:
            return None
        return {"min": round(lo, 2), "max": round(hi, 2)}

    @classmethod
    def extract_overall_cutoffs_from_tables(cls, tables: List[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
        for tbl in tables:
            if "sectional" in tbl.get("heading", "").lower():
                continue
            rows = tbl.get("rows") or []
            if len(rows) < 2:
                continue
            t_low = " ".join(" ".join(r) for r in rows).lower()
            if not any(k in t_low for k in ("cut", "general", "obc", "ews", "ur")):
                continue

            # Vertical layout
            v_map: Dict[str, Dict[str, float]] = {}
            for row in rows:
                if len(row) < 2:
                    continue
                std_cat = cls.match_category(row[0])
                if std_cat:
                    rng = cls.parse_range(row[1]) or (cls.parse_range(row[-1]) if len(row) > 2 else None)
                    if rng:
                        v_map[std_cat] = rng
            if "UR" in v_map and len(v_map) >= 2:
                return v_map

            # Horizontal layout
            header = rows[0]
            col_map = {idx: sc for idx, h in enumerate(header) if (sc := cls.match_category(h))}
            if "UR" in col_map.values() and len(col_map) >= 2:
                h_vals: Dict[str, List[float]] = {c: [] for c in col_map.values()}
                for row in rows[1:]:
                    for c_idx, std_cat in col_map.items():
                        if c_idx < len(row):
                            rng = cls.parse_range(row[c_idx])
                            if rng:
                                h_vals[std_cat].extend([rng["min"], rng["max"]])
                h_map: Dict[str, Dict[str, float]] = {}
                for std_cat, vals in h_vals.items():
                    if vals:
                        lo, hi = round(min(vals), 2), round(max(vals), 2)
                        if hi - lo <= 55.0:
                            h_map[std_cat] = {"min": lo, "max": hi}
                if "UR" in h_map and len(h_map) >= 2:
                    return h_map
        return {}

    @classmethod
    def extract_sectional_good_attempts(cls, tables: List[Dict[str, Any]]) -> Tuple[List[Dict[str, str]], str, str]:
        """Returns (sectional_rows, overall_good_attempts, overall_max_marks)."""
        for tbl in tables:
            rows = tbl.get("rows") or []
            if len(rows) < 2:
                continue
            hdr = [h.lower() for h in rows[0]]
            sec_col = next((i for i, h in enumerate(hdr) if any(k in h for k in ("section", "subject", "paper"))), -1)
            ga_col = next((i for i, h in enumerate(hdr) if "good attempt" in h or "attempts" in h), -1)
            diff_col = next((i for i, h in enumerate(hdr) if "difficul" in h or "level" in h), -1)
            mm_col = next((i for i, h in enumerate(hdr) if "max" in h or "total q" in h or "marks" in h or "questions" in h), -1)
            if sec_col == -1 or ga_col == -1:
                continue

            rows_out: List[Dict[str, str]] = []
            overall_ga = ""
            overall_mm = ""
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
                    if mm_txt and re.search(r"\d", mm_txt):
                        overall_mm = re.search(r"\d+", mm_txt).group(0)
                    continue
                rows_out.append({
                    "section": sec_txt[:60],
                    "difficulty": diff_txt[:35] or "Moderate",
                    "good_attempts": ga_txt[:30],
                    "max_marks": mm_txt[:15],
                })
            if rows_out:
                return DevineSelfAuditingGuard.sanitize_sectional_good_attempts(rows_out), overall_ga, overall_mm
        return [], "", ""

    @classmethod
    def extract_sectional_cutoffs(cls, tables: List[Dict[str, Any]], has_sec_co: Optional[bool]) -> List[Dict[str, Any]]:
        if has_sec_co is False:
            return []
        for tbl in tables:
            heading_low = tbl.get("heading", "").lower()
            rows = tbl.get("rows") or []
            if len(rows) < 2:
                continue
            header = rows[0]
            hdr_low = [h.lower() for h in header]
            sec_col = next((i for i, h in enumerate(hdr_low) if any(k in h for k in ("section", "subject", "name of test"))), -1)
            if sec_col == -1 or ("sectional" not in heading_low and not any("cut" in h for h in hdr_low)):
                continue
            col_map = {idx: sc for idx, h in enumerate(header) if (sc := cls.match_category(h))}
            mm_col = next((i for i, h in enumerate(hdr_low) if "max" in h or "marks" in h), -1)
            out: List[Dict[str, Any]] = []
            if col_map:
                for row in rows[1:]:
                    if sec_col >= len(row):
                        continue
                    sec_name = row[sec_col].strip()
                    if not sec_name or sec_name.lower() in ("total", "overall"):
                        continue
                    cats = {
                        std_cat: rng
                        for c_idx, std_cat in col_map.items()
                        if c_idx < len(row) and (rng := cls.parse_range(row[c_idx], allow_small=True))
                    }
                    if cats:
                        out.append({
                            "section": sec_name,
                            "max_marks": row[mm_col].strip() if (mm_col != -1 and mm_col < len(row)) else "",
                            "cutoffs": cats,
                        })
            if out:
                return DevineSelfAuditingGuard.sanitize_sectional_cutoffs(out, True)
        return []

    @classmethod
    def extract_inline_cutoffs(cls, text: str) -> Dict[str, Dict[str, float]]:
        windows = [m.group(0) for m in re.finditer(r"(?:expected\s+)?cut[\s-]*off[\s\S]{0,650}", text, flags=re.IGNORECASE)]
        cat_pats = {
            "UR":  r"\b(?:UR|General|Unreserved)(?:\s*\([^)]*\))?\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
            "OBC": r"\b(?:OBC(?:\-NCL)?)\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
            "EWS": r"\bEWS\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
            "SC":  r"\bSC\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
            "ST":  r"\bST\s*[:\-–]\s*(\d{2,3}(?:\.\d{1,2})?(?:\s*(?:to|[\-–])\s*\d{2,3}(?:\.\d{1,2})?)?)",
        }
        for win in windows[:5]:
            found: Dict[str, Dict[str, float]] = {}
            for std_cat, pat in cat_pats.items():
                m = re.search(pat, win, flags=re.IGNORECASE)
                if m and (rng := cls.parse_range(m.group(1))):
                    found[std_cat] = rng
            if "UR" in found and len(found) >= 2:
                return found
        return {}

    @classmethod
    def extract_shift_meta(cls, chunk: str) -> Tuple[str, str, str]:
        tm = re.search(r"\b(\d{1,2}:\d{2}\s*(?:AM|PM)\s*[\-–to]+\s*\d{1,2}:\d{2}\s*(?:AM|PM))\b", chunk[:2500], flags=re.IGNORECASE)
        shift_timing = re.sub(r"\s+", " ", tm.group(1).upper()) if tm else ""
        dm = re.search(r"\b(Easy to Moderate|Moderate to Difficult|Moderate to Tough|Easy-Moderate|Moderate-Difficult|Easy|Moderate|Difficult)\b", chunk[:3000], flags=re.IGNORECASE)
        difficulty = dm.group(1).title() if dm else "Moderate"
        gm = re.search(r"(?:overall\s+)?good\s+attempts?[^\d]{0,30}(\d{2,3}\s*[\-–]\s*\d{2,3})", chunk[:4500], flags=re.IGNORECASE)
        good_attempts = gm.group(1) if gm else ""
        return shift_timing, difficulty, good_attempts


# ==============================================================================
# AI MODULE 4: DEVINE AI (`DevineSelfAuditingGuard`)
# Self-Auditing Sanitizer, Mathematical Guard & Permanent 20-Day Auto-Purge
# ==============================================================================
class DevineSelfAuditingGuard:
    @staticmethod
    def parse_shift_no(val: Any) -> Optional[int]:
        if isinstance(val, bool) or val is None:
            return None
        if isinstance(val, int):
            return val if val in (1, 2, 3, 4) else None
        m = re.search(r"([1-4])", str(val))
        return int(m.group(1)) if m else None

    @staticmethod
    def sanitize_overall_cutoffs(raw_cutoffs: Any) -> Dict[str, Dict[str, float]]:
        if not isinstance(raw_cutoffs, dict):
            return {}
        clean: Dict[str, Dict[str, float]] = {}
        for raw_k, raw_v in raw_cutoffs.items():
            if raw_v is None:
                continue
            std_cat = OptionADeterministicExtractor.match_category(str(raw_k)) or str(raw_k).strip().upper()
            if std_cat not in ("UR", "OBC", "EWS", "SC", "ST"):
                continue
            if isinstance(raw_v, dict):
                lo_v, hi_v = raw_v.get("min"), raw_v.get("max")
                if lo_v is None and hi_v is None:
                    continue
                if lo_v is None:
                    lo_v = hi_v
                if hi_v is None:
                    hi_v = lo_v
                try:
                    lo, hi = float(lo_v), float(hi_v)
                    if lo > hi:
                        lo, hi = hi, lo
                    if 1.0 <= lo <= hi <= 1000.0 and (hi - lo) <= 60.0:
                        clean[std_cat] = {"min": round(lo, 2), "max": round(hi, 2)}
                except Exception:
                    continue
            elif isinstance(raw_v, (int, float)) and not isinstance(raw_v, bool):
                fv = float(raw_v)
                if 1.0 <= fv <= 1000.0:
                    clean[std_cat] = {"min": round(fv, 2), "max": round(fv, 2)}
            elif isinstance(raw_v, str):
                rng = OptionADeterministicExtractor.parse_range(raw_v)
                if rng:
                    clean[std_cat] = rng
        return clean

    @staticmethod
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

    @staticmethod
    def sanitize_sectional_cutoffs(raw_list: Any, has_sec_co: Optional[bool]) -> List[Dict[str, Any]]:
        if has_sec_co is False or not isinstance(raw_list, list):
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
                elif isinstance(val, (int, float)) and not isinstance(val, bool):
                    fv = float(val)
                    if 0 < fv <= 300:
                        cats[cat] = {"min": round(fv, 2), "max": round(fv, 2)}
                elif isinstance(val, str):
                    rng = OptionADeterministicExtractor.parse_range(val, allow_small=True)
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

    @classmethod
    def audit_shift_record(cls, rec: Dict[str, Any], exam_date: str) -> Tuple[bool, str, str]:
        """
        Audits a shift record and returns (is_valid, status_code, reason).
        Two valid real-world states (zero fabrication!):
          - 'VERIFIED_CUTOFF_LOCKED': Has real verified UR/category cut-offs within 20-day window.
          - 'ANALYSIS_LIVE_AWAITING_CUTOFF': Conducted within 20-day window with real verified
             Overall Good Attempts + Section-Wise Good Attempts (awaiting portal cut-off publication).
        """
        if not is_date_within_retention_window(exam_date, RETENTION_DAYS):
            cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
            return False, "REJECTED", f"Outside strict {RETENTION_DAYS}-day window ({cutoff_dt.strftime('%Y-%m-%d')}..{cur_dt.strftime('%Y-%m-%d')}): {exam_date}"

        shift_no = cls.parse_shift_no(rec.get("shift_no"))
        if shift_no is None:
            return False, "REJECTED", f"Invalid shift_no: {rec.get('shift_no')}"
        rec["shift_no"] = shift_no

        cutoffs = cls.sanitize_overall_cutoffs(rec.get("cutoffs"))
        rec["cutoffs"] = cutoffs
        sec_ga = cls.sanitize_sectional_good_attempts(rec.get("sectional_good_attempts"))
        rec["sectional_good_attempts"] = sec_ga
        rec["sectional_cutoffs"] = cls.sanitize_sectional_cutoffs(rec.get("sectional_cutoffs"), rec.get("has_sectional_cutoff"))

        # Path 1: Real verified cut-offs present
        if "UR" in cutoffs:
            try:
                ur_min, ur_max = float(cutoffs["UR"]["min"]), float(cutoffs["UR"]["max"])
                if ur_min <= 0 or ur_max < ur_min or ur_max > 1000:
                    return False, "REJECTED", f"Invalid UR range: {ur_min}-{ur_max}"
                for cat, rng in cutoffs.items():
                    lo, hi = float(rng["min"]), float(rng["max"])
                    if lo <= 0 or hi < lo or hi > 1000:
                        return False, "REJECTED", f"Invalid {cat} range: {lo}-{hi}"
                for cat in ("SC", "ST"):
                    if cat in cutoffs and float(cutoffs[cat]["min"]) > ur_max + 2.0:
                        return False, "REJECTED", f"Impossible ordering: {cat} > UR"
            except Exception as exc:
                return False, "REJECTED", f"Malformed cutoffs: {exc}"
            return True, "VERIFIED_CUTOFF_LOCKED", "OK"

        # Path 2: Real conducted Exam Analysis (Good Attempts + Sectional Breakdown) live before portals post cut-offs
        if rec.get("good_attempts") and len(sec_ga) >= 2:
            return True, "ANALYSIS_LIVE_AWAITING_CUTOFF", "OK_ANALYSIS_ONLY"

        return False, "REJECTED", "Missing both verified UR cut-offs and complete sectional analysis"

    @staticmethod
    def purge_expired_everywhere(
        db: Dict[str, Any], registry: Dict[str, Any], retention_days: int = RETENTION_DAYS
    ) -> Dict[str, int]:
        cutoff_dt, cur_dt = window_bounds_ist(retention_days)
        stats = {"purged_exams": 0, "purged_dates": 0, "purged_shifts": 0, "purged_locks": 0, "purged_registry": 0}

        # 1. Purge live DB
        exams = db.get("exams", {})
        for exam_id in list(exams.keys()):
            dates_map = exams[exam_id].get("dates", {})
            for d_iso in list(dates_map.keys()):
                if not is_date_within_retention_window(d_iso, retention_days):
                    stats["purged_shifts"] += len(dates_map[d_iso].get("shifts", {}))
                    del dates_map[d_iso]
                    stats["purged_dates"] += 1
                    print(f"  [DEVINE-PURGE >{retention_days}d] Permanently deleted {exam_id} :: {d_iso}")
                    continue
                shifts_map = dates_map[d_iso].get("shifts", {})
                for sk in list(shifts_map.keys()):
                    exp_iso = shifts_map[sk].get("expires_at_ist")
                    if exp_iso:
                        try:
                            if datetime.fromisoformat(exp_iso) < cur_dt:
                                del shifts_map[sk]
                                stats["purged_shifts"] += 1
                        except Exception:
                            pass
                if not shifts_map:
                    del dates_map[d_iso]
                    stats["purged_dates"] += 1
            if not dates_map:
                del exams[exam_id]
                stats["purged_exams"] += 1

        # 2. Purge composite lock keys
        locked_keys = db.get("locked_keys", {})
        for lk in list(locked_keys.keys()):
            parts = lk.split("::")
            if len(parts) < 2 or not is_date_within_retention_window(parts[1], retention_days):
                del locked_keys[lk]
                stats["purged_locks"] += 1

        # 3. Purge processed URLs > retention_days
        proc_urls = db.get("processed_urls", {})
        for u in list(proc_urls.keys()):
            ts_val = str(proc_urls[u] or "")
            try:
                dt_u = datetime.fromisoformat(ts_val) if "T" in ts_val else datetime.strptime(ts_val.replace(" IST", ""), "%d %b %Y, %I:%M:%S %p").replace(tzinfo=IST)
                if dt_u < cutoff_dt:
                    del proc_urls[u]
            except Exception:
                continue

        # 4. Purge GitHub Exam Registry (`v8_cutoff_exam_registry.json`)
        reg_exams = registry.get("tracked_exams", {})
        for ex_id in list(reg_exams.keys()):
            d_list = reg_exams[ex_id].get("dates", {})
            for d_iso in list(d_list.keys()):
                if not is_date_within_retention_window(d_iso, retention_days):
                    del d_list[d_iso]
                    stats["purged_registry"] += 1
            if not d_list:
                del reg_exams[ex_id]

        return stats


# ==============================================================================
# AI MODULE 5: SKYDIVE AI (`SkydiveCrossSourceReconciler`)
# Multi-Source Consensus Cut-Offs + Shift Normalization + Data-Driven Next Plan
# ==============================================================================
class SkydiveCrossSourceReconciler:
    DIFFICULTY_WEIGHT = {
        "easy": 1,
        "easy to moderate": 2,
        "easy-moderate": 2,
        "moderate": 3,
        "moderate to difficult": 4,
        "moderate-difficult": 4,
        "moderate to tough": 4,
        "difficult": 5,
        "tough": 5,
    }

    @classmethod
    def reconcile_cutoffs(
        cls, existing_cutoffs: Dict[str, Dict[str, float]], new_cutoffs: Dict[str, Dict[str, float]]
    ) -> Dict[str, Dict[str, float]]:
        """Computes cross-portal consensus bands when multiple portals report ranges for the same shift."""
        if not existing_cutoffs:
            return dict(new_cutoffs)
        if not new_cutoffs:
            return dict(existing_cutoffs)
        merged: Dict[str, Dict[str, float]] = {}
        for cat in ("UR", "OBC", "EWS", "SC", "ST"):
            e_r = existing_cutoffs.get(cat)
            n_r = new_cutoffs.get(cat)
            if e_r and n_r:
                merged[cat] = {
                    "min": round((float(e_r["min"]) + float(n_r["min"])) / 2.0, 2),
                    "max": round((float(e_r["max"]) + float(n_r["max"])) / 2.0, 2),
                }
            elif e_r:
                merged[cat] = e_r
            elif n_r:
                merged[cat] = n_r
        return merged

    @classmethod
    def compute_shift_analytics_and_next_plan(
        cls, canonical_name: str, shift_rec: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Real analytical engine (ZERO dummy templates):
        Computes normalization potential, identifies actual toughest & highest-scoring
        sections from that shift's real sectional breakdown, and generates a tailored
        3-step Next Plan grounded in the exam's real stage (Prelims/Mains/Tier-1/Tier-2).
        """
        diff_raw = str(shift_rec.get("difficulty", "Moderate") or "Moderate").strip()
        diff_w = cls.DIFFICULTY_WEIGHT.get(diff_raw.lower(), 3)

        if diff_w >= 4:
            norm_note = "Tough shift — High positive normalization bonus possible if accuracy stays above 90%."
        elif diff_w == 3:
            norm_note = "Balanced shift — Moderate normalization swing; accuracy and sectional balance will decide."
        else:
            norm_note = "Scoring shift — High attempts expected; negative marking control is critical."

        sec_list = shift_rec.get("sectional_good_attempts") or []
        scoring_secs: List[str] = []
        tough_secs: List[str] = []
        for s in sec_list:
            sw = cls.DIFFICULTY_WEIGHT.get(str(s.get("difficulty", "Moderate")).lower(), 3)
            if sw <= 2:
                scoring_secs.append(s["section"])
            elif sw >= 4:
                tough_secs.append(s["section"])
        if not tough_secs and sec_list:
            # Pick section with highest difficulty weight
            ranked = sorted(sec_list, key=lambda x: cls.DIFFICULTY_WEIGHT.get(str(x.get("difficulty", "Moderate")).lower(), 3), reverse=True)
            tough_secs = [ranked[0]["section"]]

        low_name = canonical_name.lower()
        is_mains = any(k in low_name for k in ("mains", "tier 2", "tier-2", "cbt 2", "phase 2"))
        next_stage = "Interview / Document Verification & Skill Test" if is_mains else "Mains / Tier-2 Full-Length Mock & High-Level Revision"

        ga_txt = shift_rec.get("good_attempts") or ""
        plan_steps: List[str] = []

        # Step 1: Benchmark check based on real overall good attempts & normalization
        if ga_txt:
            plan_steps.append(f"Safe Attempt Benchmark ({ga_txt}): {norm_note}")
        else:
            plan_steps.append(norm_note)

        # Step 2: Section-specific action grounded in real shift sections
        if tough_secs:
            plan_steps.append(
                f"Focus Revision on Challenging Section ({', '.join(tough_secs[:2])}): "
                f"Re-attempt memory-based questions from this shift and log accuracy errors before the next stage."
            )
        elif scoring_secs:
            plan_steps.append(
                f"Leverage Scoring Section ({', '.join(scoring_secs[:2])}): "
                f"Maintain speed drills to protect accuracy advantage in upcoming stages."
            )

        # Step 3: Next-stage progression grounded in Prelims vs Mains
        plan_steps.append(
            f"Immediate Next Stage ({next_stage}): "
            f"{'Keep official documents ready and practice current affairs / panel questions daily.' if is_mains else 'Shift immediately to timed Mains/Tier-2 sectional mocks and daily GA/current affairs without waiting for official result.'}"
        )

        return {
            "normalization_outlook": norm_note,
            "scoring_sections": scoring_secs[:3],
            "challenging_sections": tough_secs[:3],
            "next_stage": next_stage,
            "next_plan_steps": plan_steps,
        }


# ==============================================================================
# AI MODULE 3B: GENERATIVE AI — OPTION B (`OptionBGenerativeExtractor`)
# Non-Search `gemini-3.5-flash-lite` Extractor on Real Downloaded Portal Texts
# ==============================================================================
class OptionBGenerativeExtractor:
    @staticmethod
    def _extract_json(raw_text: str) -> Optional[Dict[str, Any]]:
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
            depth, in_str, esc = 0, False, False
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

    @staticmethod
    def _model_chain() -> List[str]:
        global _MODEL_CHAIN
        if _MODEL_CHAIN is not None:
            return _MODEL_CHAIN
        chain: List[str] = []
        for raw_m in (DEFAULT_GEMINI_MODEL, "gemini-flash-lite-latest", ENV_GEMINI_MODEL, "gemini-flash-latest"):
            c = (raw_m or "").strip()
            if c.startswith("models/"):
                c = c[len("models/"):]
            if c and c not in chain and c not in _DEAD_MODELS and c not in _QUOTA_MODELS:
                chain.append(c)
        _MODEL_CHAIN = chain
        return _MODEL_CHAIN

    @classmethod
    def call_json(cls, prompt: str) -> Optional[Dict[str, Any]]:
        global _ACTIVE_MODEL, _GEMINI_CALLS_USED, _LAST_ERROR, _CONSECUTIVE_429, _GEMINI_DISABLED_FOR_RUN
        if not GEMINI_API_KEY or _GEMINI_DISABLED_FOR_RUN:
            return None
        if time_budget_exceeded(margin_sec=12) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
            return None

        chain = cls._model_chain()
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
                resp = http_post_json(endpoint, payload, timeout=40)
                cands = resp.get("candidates") or []
                if not cands:
                    return None
                _CONSECUTIVE_429 = 0
                raw = "\n".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []) if isinstance(p, dict) and p.get("text"))
                parsed = cls._extract_json(raw)
                if parsed is not None:
                    _ACTIVE_MODEL = model_name
                    time.sleep(1.8)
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
                        return None
                    time.sleep(2.5)
                    continue
                if exc.code in (500, 502, 503, 504):
                    time.sleep(2.5)
                    continue
                return None
            except Exception as exc:
                _LAST_ERROR = f"{model_name}: {exc}"
                continue
        return None

    @classmethod
    def extract_bundle(
        cls, canonical_name: str, combined_text: str, has_sec_co: Optional[bool]
    ) -> Optional[Dict[str, Any]]:
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        min_d, max_d = cutoff_dt.strftime("%Y-%m-%d"), cur_dt.strftime("%Y-%m-%d")
        sec_hint = (
            "True (this exam officially enforces sectional cut-offs)" if has_sec_co is True
            else ("False (this exam has NO sectional cut-offs)" if has_sec_co is False else "Determine strictly from text")
        )
        prompt = f"""
You are a strict Indian Government Exam Cut-Off & Sectional Analysis Extractor.
Analyze ONLY the real downloaded exam-portal articles below for:
Exam: {canonical_name}
STRICT ALLOWED CONDUCTED DATE WINDOW (LAST {RETENTION_DAYS} DAYS ONLY): {min_d} to {max_d}
Sectional Cut-Off Rule: {sec_hint}

Downloaded Real Portal Articles:
{combined_text[:13500]}

STRICT ZERO-HALLUCINATION RULES:
1. Extract records ONLY if the articles confirm this exam was ACTUALLY CONDUCTED on dates strictly inside {min_d}..{max_d}.
   If articles are only about past years (2024/2025) or upcoming/unconducted exams, return {{"records": []}}.
2. Combine information across ALL articles above:
   - Include ALL conducted dates inside {min_d}..{max_d} and ALL shifts (Shift 1..4) mentioned.
   - Extract category-wise overall expected cut-offs (UR, OBC, EWS, SC, ST) ONLY if written in the articles; if not yet published in the articles, set "cutoffs": {{}}.
   - Extract overall good_attempts, difficulty, shift_timing (only if stated, else ""), and max_marks.
   - Extract ALL sections in sectional_good_attempts (section, difficulty, good_attempts, max_marks).
   - Extract sectional_cutoffs ONLY if has_sectional_cutoff is true AND sectional cut-off numbers appear in the articles.
3. NEVER invent fake dates, fake shifts, or fake cut-offs.

Return STRICT JSON:
{{
  "has_sectional_cutoff": true/false,
  "max_marks": "80",
  "records": [
    {{
      "exam_date": "YYYY-MM-DD",
      "shift_no": 1,
      "shift_timing": "09:00 AM - 09:45 AM",
      "difficulty": "Easy to Moderate",
      "good_attempts": "68 - 73",
      "cutoffs": {{
        "UR": {{"min": 71.0, "max": 75.0}},
        "OBC": {{"min": 68.0, "max": 72.0}},
        "EWS": {{"min": 69.0, "max": 73.0}},
        "SC": {{"min": 61.0, "max": 65.0}},
        "ST": {{"min": 54.0, "max": 58.0}}
      }},
      "sectional_good_attempts": [
        {{"section": "Reasoning Ability", "difficulty": "Easy", "good_attempts": "35 - 38", "max_marks": "40"}}
      ],
      "sectional_cutoffs": [
        {{"section": "Reasoning Ability", "max_marks": "40", "UR": {{"min": 14.0, "max": 17.0}}}}
      ]
    }}
  ]
}}
"""
        return cls.call_json(prompt)


# ==============================================================================
# AI MODULE 6: IDEMPOTENCY REGISTRY GATEKEEPER (`IdempotencyRegistryGatekeeper`)
# Manages BOTH `v8_cutoff_verified_db.json` AND `v8_cutoff_exam_registry.json`
# ==============================================================================
class IdempotencyRegistryGatekeeper:
    @staticmethod
    def load_db(path: Path = DB_PATH) -> Dict[str, Any]:
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            data.setdefault("schema_version", "4.1")
            data.setdefault("retention_days", RETENTION_DAYS)
            data.setdefault("locked_keys", {})
            data.setdefault("processed_urls", {})
            data.setdefault("exams", {})
            return data
        return {
            "schema_version": "4.1",
            "retention_days": RETENTION_DAYS,
            "window_start_iso": cutoff_dt.strftime("%Y-%m-%d"),
            "window_end_iso": cur_dt.strftime("%Y-%m-%d"),
            "last_synced_ist": now_ist_str(),
            "last_checked_ist": now_ist_str(),
            "stats": {"verified_exams": 0, "locked_shifts": 0, "analysis_only_shifts": 0, "locked_keys_count": 0},
            "locked_keys": {},
            "processed_urls": {},
            "exams": {},
        }

    @staticmethod
    def load_registry(path: Path = REGISTRY_PATH) -> Dict[str, Any]:
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            data.setdefault("schema_version", "1.0")
            data.setdefault("retention_days", RETENTION_DAYS)
            data.setdefault("tracked_exams", {})
            return data
        return {
            "schema_version": "1.0",
            "retention_days": RETENTION_DAYS,
            "window_start_iso": cutoff_dt.strftime("%Y-%m-%d"),
            "window_end_iso": cur_dt.strftime("%Y-%m-%d"),
            "last_synced_ist": now_ist_str(),
            "tracked_exams": {},
        }

    @staticmethod
    def save_db_and_registry(
        db: Dict[str, Any], registry: Dict[str, Any],
        db_path: Path = DB_PATH, reg_path: Path = REGISTRY_PATH
    ) -> None:
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)
        ts = now_ist_str()

        # Sync registry snapshot cleanly from active DB exams (20-day rolling window!)
        reg_exams = registry.setdefault("tracked_exams", {})
        total_exams = 0
        locked_shifts = 0
        analysis_only_shifts = 0

        for ex_id, ex in db.get("exams", {}).items():
            valid_dates = [d for d, dobj in ex.get("dates", {}).items() if dobj.get("shifts")]
            if not valid_dates:
                continue
            total_exams += 1
            reg_entry = reg_exams.setdefault(ex_id, {
                "exam_id": ex_id,
                "exam_name": ex.get("exam_name", ex_id),
                "exam_year": ex.get("exam_year"),
                "has_sectional_cutoff": ex.get("has_sectional_cutoff"),
                "dates": {},
            })
            reg_entry["exam_name"] = ex.get("exam_name", ex_id)
            reg_entry["has_sectional_cutoff"] = ex.get("has_sectional_cutoff")

            for d_iso in sorted(valid_dates):
                d_obj = ex["dates"][d_iso]
                reg_d = reg_entry["dates"].setdefault(d_iso, {
                    "display_date": d_obj.get("display_date", format_display_date(d_iso)),
                    "expires_at_ist": d_obj.get("expires_at_ist", compute_expiry_iso(d_iso, RETENTION_DAYS)),
                    "shifts": {},
                })
                for sk, sh in d_obj.get("shifts", {}).items():
                    has_co = bool(sh.get("cutoffs") and "UR" in sh.get("cutoffs"))
                    if has_co:
                        locked_shifts += 1
                    else:
                        analysis_only_shifts += 1
                    reg_d["shifts"][sk] = {
                        "shift_no": sh.get("shift_no"),
                        "cutoff_status": sh.get("cutoff_status", "VERIFIED_CUTOFF_LOCKED" if has_co else "ANALYSIS_LIVE_AWAITING_CUTOFF"),
                        "has_cutoffs": has_co,
                        "good_attempts": sh.get("good_attempts", ""),
                        "sections_count": len(sh.get("sectional_good_attempts") or []),
                        "sectional_cutoffs_count": len(sh.get("sectional_cutoffs") or []),
                        "ur_cutoff": (sh.get("cutoffs") or {}).get("UR"),
                        "locked": bool(sh.get("v11_locked", False)),
                        "updated_at_ist": sh.get("scraped_at_ist", ts),
                    }

        db["schema_version"] = "4.1"
        db["retention_days"] = RETENTION_DAYS
        db["window_start_iso"] = cutoff_dt.strftime("%Y-%m-%d")
        db["window_end_iso"] = cur_dt.strftime("%Y-%m-%d")
        db["last_synced_ist"] = ts
        db["last_checked_ist"] = ts
        db["stats"] = {
            "verified_exams": total_exams,
            "locked_shifts": locked_shifts,
            "analysis_only_shifts": analysis_only_shifts,
            "total_active_shifts": locked_shifts + analysis_only_shifts,
            "locked_keys_count": len(db["locked_keys"]),
        }

        registry["schema_version"] = "1.0"
        registry["retention_days"] = RETENTION_DAYS
        registry["window_start_iso"] = cutoff_dt.strftime("%Y-%m-%d")
        registry["window_end_iso"] = cur_dt.strftime("%Y-%m-%d")
        registry["last_synced_ist"] = ts

        db_path.parent.mkdir(parents=True, exist_ok=True)
        reg_path.parent.mkdir(parents=True, exist_ok=True)
        db_path.write_text(json.dumps(db, indent=2, ensure_ascii=False), encoding="utf-8")
        reg_path.write_text(json.dumps(registry, indent=2, ensure_ascii=False), encoding="utf-8")

    @classmethod
    def upsert_shift(
        cls,
        db: Dict[str, Any],
        exam_id: str,
        canonical_name: str,
        exam_year: int,
        exam_date: str,
        rec: Dict[str, Any],
        source_name: str,
        source_url: str,
        quarantine_path: Path = QUARANTINE_PATH,
    ) -> Tuple[bool, str]:
        ok, status_code, reason = DevineSelfAuditingGuard.audit_shift_record(rec, exam_date)
        if not ok:
            log_quarantine({"exam_id": exam_id, "exam_date": exam_date, "source_url": source_url, **rec}, reason, quarantine_path)
            return False, f"QUARANTINED ({reason})"

        shift_no = int(rec["shift_no"])
        lock_key = make_lock_key(exam_id, exam_date, shift_no)

        # Compute Skydive AI analytics & real Next Plan
        skydive_meta = SkydiveCrossSourceReconciler.compute_shift_analytics_and_next_plan(canonical_name, rec)
        is_fully_locked = (
            status_code == "VERIFIED_CUTOFF_LOCKED"
            and bool(rec.get("good_attempts"))
            and len(rec.get("sectional_good_attempts") or []) >= 2
        )

        # Check existing shift for upgrade/reconciliation vs permanent lock skip
        existing_sh = db.get("exams", {}).get(exam_id, {}).get("dates", {}).get(exam_date, {}).get("shifts", {}).get(f"shift_{shift_no}")
        if existing_sh:
            if existing_sh.get("v11_locked") and lock_key in db["locked_keys"]:
                return False, f"SKIP-LOCKED ({lock_key})"

            changed = False
            # Upgrade ANALYSIS_ONLY -> VERIFIED_CUTOFF_LOCKED OR reconcile multi-portal cut-offs!
            if rec["cutoffs"]:
                if not existing_sh.get("cutoffs"):
                    existing_sh["cutoffs"] = rec["cutoffs"]
                    existing_sh["cutoff_status"] = "VERIFIED_CUTOFF_LOCKED"
                    changed = True
                elif source_url not in [s.get("url") for s in existing_sh.get("sources", [])]:
                    existing_sh["cutoffs"] = SkydiveCrossSourceReconciler.reconcile_cutoffs(existing_sh["cutoffs"], rec["cutoffs"])
                    changed = True
            if rec.get("good_attempts") and not existing_sh.get("good_attempts"):
                existing_sh["good_attempts"] = rec["good_attempts"]; changed = True
            if rec.get("shift_timing") and not existing_sh.get("shift_timing"):
                existing_sh["shift_timing"] = rec["shift_timing"]; changed = True
            if rec.get("difficulty"):
                existing_sh["difficulty"] = rec["difficulty"]
            if rec.get("sectional_good_attempts") and len(rec["sectional_good_attempts"]) > len(existing_sh.get("sectional_good_attempts") or []):
                existing_sh["sectional_good_attempts"] = rec["sectional_good_attempts"]; changed = True
            if rec.get("has_sectional_cutoff") is not None:
                existing_sh["has_sectional_cutoff"] = rec["has_sectional_cutoff"]
                db["exams"][exam_id]["has_sectional_cutoff"] = rec["has_sectional_cutoff"]
                changed = True
            if rec.get("sectional_cutoffs") and len(rec["sectional_cutoffs"]) > len(existing_sh.get("sectional_cutoffs") or []):
                existing_sh["sectional_cutoffs"] = rec["sectional_cutoffs"]; changed = True
            if rec.get("max_marks") and not existing_sh.get("max_marks"):
                existing_sh["max_marks"] = str(rec["max_marks"]); changed = True

            if changed:
                existing_sh["skydive_analytics"] = SkydiveCrossSourceReconciler.compute_shift_analytics_and_next_plan(canonical_name, existing_sh)
                existing_sh["scraped_at_ist"] = now_ist_str()
                if source_url not in [s.get("url") for s in existing_sh.get("sources", [])]:
                    existing_sh.setdefault("sources", []).append({"site": source_name, "url": source_url})
                if existing_sh.get("cutoffs") and existing_sh.get("good_attempts") and len(existing_sh.get("sectional_good_attempts") or []) >= 2:
                    existing_sh["v11_locked"] = True
                    existing_sh["locked"] = True
                    db["locked_keys"][lock_key] = {
                        "saved_at_ist": now_ist_str(),
                        "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
                        "source_site": source_name,
                        "source_url": source_url,
                    }
                return True, f"UPGRADED-AND-RECONCILED ({lock_key} | {existing_sh.get('cutoff_status', status_code)})"
            return False, f"SKIP-NO-NEW-FIELDS ({lock_key})"

        # Create brand-new exam / date / shift entry
        exam_obj = db["exams"].setdefault(
            exam_id,
            {
                "exam_id": exam_id,
                "exam_name": canonical_name,
                "exam_year": exam_year,
                "has_sectional_cutoff": rec.get("has_sectional_cutoff"),
                "max_marks": str(rec.get("max_marks", "") or ""),
                "dates": {},
            },
        )
        if rec.get("has_sectional_cutoff") is not None:
            exam_obj["has_sectional_cutoff"] = rec["has_sectional_cutoff"]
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
            "has_sectional_cutoff": rec.get("has_sectional_cutoff"),
            "sectional_good_attempts": rec.get("sectional_good_attempts") or [],
            "sectional_cutoffs": rec.get("sectional_cutoffs") or [],
            "cutoffs": rec["cutoffs"],
            "cutoff_status": status_code,
            "skydive_analytics": skydive_meta,
            "sources": [{"site": source_name, "url": source_url}],
            "verified": True,
            "locked": is_fully_locked,
            "v11_locked": is_fully_locked,
            "extraction_mode": rec.get("extraction_mode", "OPTION_A_BUNDLE"),
            "scraped_at_ist": now_ist_str(),
            "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
        }

        if status_code == "VERIFIED_CUTOFF_LOCKED":
            db["locked_keys"][lock_key] = {
                "saved_at_ist": now_ist_str(),
                "expires_at_ist": compute_expiry_iso(exam_date, RETENTION_DAYS),
                "source_site": source_name,
                "source_url": source_url,
            }
        return True, f"SAVED ({lock_key} | {status_code})"


# ==============================================================================
# DIAGNOSTICS & TELEMETRY HELPERS
# ==============================================================================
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


def write_admin_telemetry_patch(db: Dict[str, Any]) -> None:
    patch_path = Path("/tmp/sn_v8_cutoff_admin_patch.json")
    payload = {
        "v8_cutoff_last_sync_ist": db.get("last_synced_ist", now_ist_str()),
        "v8_cutoff_verified_exams": db.get("stats", {}).get("verified_exams", 0),
        "v8_cutoff_locked_shifts": db.get("stats", {}).get("locked_shifts", 0),
        "v8_cutoff_total_active_shifts": db.get("stats", {}).get("total_active_shifts", 0),
        "v8_cutoff_retention_days": RETENTION_DAYS,
        "v8_cutoff_active_model": _ACTIVE_MODEL or "zero-llm-option-a",
    }
    try:
        patch_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


# ==============================================================================
# AI MODULE 1: AGENTIC AI (`AgenticDiscoveryOrchestrator`)
# Autonomous Multi-Channel Discovery + Companion Article Planning + Bundle Execution
# ==============================================================================
class AgenticDiscoveryOrchestrator:
    @staticmethod
    def collect_wp_rest_articles() -> List[Dict[str, Any]]:
        cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 2)
        after_iso = cutoff_dt.strftime("%Y-%m-%dT00:00:00")
        out: List[Dict[str, Any]] = []
        seen: Set[str] = set()
        for src in WP_REST_SOURCES:
            if time_budget_exceeded(margin_sec=140):
                break
            src_name, base = src["name"], src["api_base"]
            for term in ("exam analysis", "expected cut off", "cut off"):
                url = f"{base}?search={quote_plus(term)}&after={quote_plus(after_iso)}&per_page=15"
                try:
                    posts = http_get_json(url, timeout=14)
                    if not isinstance(posts, list):
                        continue
                    for p in posts:
                        link = str(p.get("link", "")).strip()
                        title = html_lib.unescape(re.sub(r"<[^>]+>", "", str((p.get("title") or {}).get("rendered", "")))).strip()
                        if not link or not title or link in seen or not NarrowDeterministicClassifier.is_relevant_title(title):
                            continue
                        seen.add(link)
                        content = str((p.get("content") or {}).get("rendered", ""))
                        out.append({
                            "title": title, "url": link, "site": src_name,
                            "pub_iso": str(p.get("date", ""))[:10],
                            "content": f"<html><body><h1>{title}</h1>{content}</body></html>",
                            "is_markdown": False,
                        })
                except Exception as exc:
                    print(f"[WARN] WP-REST skipped ({src_name}, '{term}'): {exc}")
        print(f"[AGENTIC-WP-REST] Kept {len(out)} relevant articles")
        return out

    @staticmethod
    def collect_wp_rss_articles() -> List[Dict[str, Any]]:
        cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 2)
        out: List[Dict[str, Any]] = []
        seen: Set[str] = set()
        for src in WP_RSS_FEEDS:
            if time_budget_exceeded(margin_sec=120):
                break
            src_name, rss_url = src["name"], src["rss_url"]
            try:
                xml_txt = http_get_text(rss_url, timeout=12)
                root = ET.fromstring(xml_txt)
                for item in root.findall(".//item")[:20]:
                    title = (item.findtext("title") or "").strip()
                    link = (item.findtext("link") or "").strip()
                    pub_raw = (item.findtext("pubDate") or "").strip()
                    if not title or not link.startswith("http") or link in seen or not NarrowDeterministicClassifier.is_relevant_title(title):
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
                    body_html = ""
                    for ch in item:
                        if ch.tag.endswith("encoded") or ch.tag == "description":
                            if ch.text and len(ch.text) > len(body_html):
                                body_html = ch.text
                    seen.add(link)
                    out.append({
                        "title": title, "url": link, "site": src_name, "pub_iso": pub_iso,
                        "content": f"<html><body><h1>{title}</h1>{body_html}</body></html>" if len(body_html) >= 350 else "",
                        "is_markdown": False,
                    })
            except Exception as exc:
                print(f"[WARN] WP-RSS skipped ({src_name}): {exc}")
        print(f"[AGENTIC-WP-RSS] Kept {len(out)} relevant articles")
        return out

    @staticmethod
    def collect_bing_news_urls(target_exam: str = "") -> List[Dict[str, str]]:
        cur_dt = now_ist()
        mon_name = cur_dt.strftime("%B")
        cur_yr = cur_dt.year
        queries = (
            [f"{target_exam} exam analysis {cur_yr}", f"{target_exam} expected cut off {cur_yr}"]
            if target_exam
            else [
                f"IBPS RRB Clerk exam analysis expected cut off {cur_yr}",
                f"IBPS RRB PO Mains exam analysis expected cut off {cur_yr}",
                f"UIIC AO Mains expected cut off exam analysis {cur_yr}",
                f"UPSC EPFO APFC expected cut off exam analysis {cur_yr}",
                f"SSC exam analysis expected cut off {mon_name} {cur_yr}",
                f"RRB exam analysis expected cut off {mon_name} {cur_yr}",
                f"CTET UGC NET UPPCS expected cut off {mon_name} {cur_yr}",
            ]
        )
        items: List[Dict[str, str]] = []
        seen: Set[str] = set()
        cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 2)
        for q in queries:
            rss_url = f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN"
            try:
                xml_txt = http_get_text(rss_url, timeout=14)
                root = ET.fromstring(xml_txt)
                for it in root.findall(".//item")[:12]:
                    title = (it.findtext("title") or "").strip()
                    raw_link = (it.findtext("link") or "").strip()
                    pub_raw = (it.findtext("pubDate") or "").strip()
                    if not title or not raw_link.startswith("http") or not NarrowDeterministicClassifier.is_relevant_title(title):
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
                    if direct_url in seen or "youtube.com" in direct_url.lower():
                        continue
                    seen.add(direct_url)
                    items.append({
                        "title": title, "url": direct_url,
                        "site": source_site_from_url(direct_url, "BingNews"),
                        "pub_iso": pub_iso,
                    })
            except Exception as exc:
                print(f"[WARN] BingNews skipped ({q[:35]}...): {exc}")
        print(f"[AGENTIC-BING] Collected {len(items)} direct publisher URLs")
        return items[:25]

    @staticmethod
    def fetch_companion_articles(
        canonical_name: str, existing_urls: Set[str], max_new: int = 3
    ) -> List[Dict[str, Any]]:
        queries = [
            f"{canonical_name} expected cut off category wise",
            f"{canonical_name} exam analysis all shifts good attempts",
        ]
        cand_links: List[Tuple[str, str, str]] = []
        seen = set(existing_urls)
        cutoff_dt, _ = window_bounds_ist(RETENTION_DAYS + 4)

        for q in queries:
            for rss_url in (
                f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN",
                f"https://www.bing.com/search?q={quote_plus(q)}&format=rss&mkt=en-IN",
            ):
                try:
                    xml_txt = http_get_text(rss_url, timeout=12)
                    root = ET.fromstring(xml_txt)
                    for it in root.findall(".//item")[:8]:
                        title = (it.findtext("title") or "").strip()
                        raw_link = (it.findtext("link") or "").strip()
                        pub_raw = (it.findtext("pubDate") or "").strip()
                        if not title or not raw_link.startswith("http") or not NarrowDeterministicClassifier.is_relevant_title(title):
                            continue
                        if pub_raw:
                            try:
                                dt_p = email.utils.parsedate_to_datetime(pub_raw)
                                if dt_p.tzinfo is None:
                                    dt_p = dt_p.replace(tzinfo=IST)
                                if dt_p.astimezone(IST) < cutoff_dt:
                                    continue
                            except Exception:
                                pass
                        direct_url = unwrap_news_redirect_url(raw_link)
                        low_u = direct_url.lower()
                        if direct_url in seen or "youtube.com" in low_u or "news.google.com" in low_u:
                            continue
                        key_tokens = [tok.lower() for tok in canonical_name.split() if len(tok) >= 2 and not tok.isdigit()]
                        if sum(1 for tok in key_tokens if tok in f"{title} {low_u}".lower()) < min(2, len(key_tokens)):
                            continue
                        seen.add(direct_url)
                        cand_links.append((title, direct_url, source_site_from_url(direct_url, "Portal")))
                except Exception:
                    continue

        fetched: List[Dict[str, Any]] = []
        for title, url, site in cand_links[: max_new + 2]:
            if len(fetched) >= max_new or time_budget_exceeded(margin_sec=35):
                break
            content, is_md = fetch_article_resilient(url)
            if not content:
                continue
            try:
                p_title, body_text, tables, _ = parse_document(content, is_markdown=is_md)
            except Exception:
                continue
            eff_title = p_title or title
            yr_m = re.search(r"(202\d)", canonical_name)
            exam_yr = int(yr_m.group(1)) if yr_m else now_ist().year
            if NarrowDeterministicClassifier.is_explicitly_expired(eff_title, body_text, exam_yr):
                continue
            exp_dates = NarrowDeterministicClassifier.extract_conducted_dates(eff_title, body_text, exam_yr, url)
            fetched.append({
                "title": eff_title, "url": url, "site": site,
                "body": body_text, "tables": tables, "explicit_dates": exp_dates,
                "score": NarrowDeterministicClassifier.relevance_score(eff_title, exp_dates),
            })
            print(f"  [AGENTIC-COMPANION | {canonical_name}] Loaded {site}: {eff_title[:65]}")
        return fetched

    @classmethod
    def process_exam_bundle(
        cls,
        db: Dict[str, Any],
        exam_id: str,
        canonical_name: str,
        exam_year: int,
        bundle_docs: List[Dict[str, Any]],
        quarantine_path: Path = QUARANTINE_PATH,
    ) -> int:
        existing_urls = {d["url"] for d in bundle_docs}
        has_co_table = bool(OptionADeterministicExtractor.extract_overall_cutoffs_from_tables([t for d in bundle_docs for t in d.get("tables", [])]))
        if (len(bundle_docs) < 2 or not has_co_table) and not time_budget_exceeded(margin_sec=40):
            bundle_docs = list(bundle_docs) + cls.fetch_companion_articles(canonical_name, existing_urls, max_new=3)
        if not bundle_docs:
            return 0

        all_dates: Set[str] = set()
        all_tables: List[Dict[str, Any]] = []
        all_shifts: Set[int] = set()
        chunks: List[str] = []
        primary_url, primary_site = bundle_docs[0]["url"], bundle_docs[0]["site"]

        for doc in bundle_docs:
            all_dates.update(doc["explicit_dates"])
            all_tables.extend(doc["tables"])
            for s in re.findall(r"\bshift[\s\-:]*([1-4])\b", doc["title"] + " " + doc["body"][:4500], flags=re.IGNORECASE):
                all_shifts.add(int(s))
            chunks.append(f"=== SOURCE: {doc['site']} | URL: {doc['url']} | TITLE: {doc['title']} ===\n{doc['body'][:4200]}")

        existing_ex = db.get("exams", {}).get(exam_id)
        if existing_ex:
            for d_iso in existing_ex.get("dates", {}).keys():
                if is_date_within_retention_window(d_iso, RETENTION_DAYS):
                    all_dates.add(d_iso)

        sorted_dates = sorted(all_dates)
        combined_text = "\n\n".join(chunks)
        has_sec_co = NarrowDeterministicClassifier.infer_has_sectional_cutoff(canonical_name, combined_text)
        saved_count = 0

        # --- OPTION A (ZERO-LLM DETERMINISTIC EXTRACTOR) ---
        overall_co = OptionADeterministicExtractor.extract_overall_cutoffs_from_tables(all_tables) or OptionADeterministicExtractor.extract_inline_cutoffs(combined_text)
        sec_ga, tbl_ga, tbl_mm = OptionADeterministicExtractor.extract_sectional_good_attempts(all_tables)
        sec_co = OptionADeterministicExtractor.extract_sectional_cutoffs(all_tables, has_sec_co)
        st_meta, diff_meta, txt_ga = OptionADeterministicExtractor.extract_shift_meta(combined_text)
        final_ga = tbl_ga or txt_ga

        if sorted_dates and (overall_co or (final_ga and len(sec_ga) >= 2)):
            shifts_to_use = sorted(all_shifts) if all_shifts else [1]
            for d_iso in sorted_dates:
                for sn in shifts_to_use:
                    rec = {
                        "shift_no": sn,
                        "shift_timing": st_meta,
                        "difficulty": diff_meta,
                        "good_attempts": final_ga,
                        "max_marks": tbl_mm,
                        "has_sectional_cutoff": has_sec_co,
                        "sectional_good_attempts": sec_ga,
                        "sectional_cutoffs": sec_co,
                        "cutoffs": overall_co,
                        "extraction_mode": "OPTION_A_ZERO_LLM",
                    }
                    saved, msg = IdempotencyRegistryGatekeeper.upsert_shift(
                        db, exam_id, canonical_name, exam_year, d_iso,
                        rec, primary_site, primary_url, quarantine_path
                    )
                    print(f"  [OPTION-A | {canonical_name}] {msg}")
                    if saved:
                        saved_count += 1

        # --- OPTION B (GENERATIVE AI NON-SEARCH EXTRACTOR ON REAL BUNDLE TEXT) ---
        needs_opt_b = (
            not overall_co
            or not sorted_dates
            or len(sec_ga) < 2
            or (has_sec_co is True and not sec_co)
        )
        if needs_opt_b and GEMINI_API_KEY and not _GEMINI_DISABLED_FOR_RUN:
            print(f"[OPTION-B | {canonical_name}] Running Generative AI extraction on {len(bundle_docs)} real article(s)...")
            res = OptionBGenerativeExtractor.extract_bundle(canonical_name, combined_text, has_sec_co)
            if res and isinstance(res.get("records"), list):
                llm_has_sec = res.get("has_sectional_cutoff")
                if llm_has_sec is None:
                    llm_has_sec = has_sec_co
                max_m = str(res.get("max_marks", "") or tbl_mm or "")
                for r in res["records"]:
                    if not isinstance(r, dict):
                        continue
                    ed = str(r.get("exam_date", "") or "").strip()
                    sn = DevineSelfAuditingGuard.parse_shift_no(r.get("shift_no"))
                    if not ed or sn is None:
                        continue
                    rec = {
                        "shift_no": sn,
                        "shift_timing": str(r.get("shift_timing", "") or ""),
                        "difficulty": str(r.get("difficulty", "Moderate") or "Moderate"),
                        "good_attempts": str(r.get("good_attempts", "") or final_ga),
                        "max_marks": max_m,
                        "has_sectional_cutoff": llm_has_sec,
                        "sectional_good_attempts": r.get("sectional_good_attempts") or sec_ga,
                        "sectional_cutoffs": r.get("sectional_cutoffs") or sec_co,
                        "cutoffs": r.get("cutoffs") or overall_co,
                        "extraction_mode": "OPTION_B_GENERATIVE_AI",
                    }
                    saved, msg = IdempotencyRegistryGatekeeper.upsert_shift(
                        db, exam_id, canonical_name, exam_year, ed,
                        rec, primary_site, primary_url, quarantine_path
                    )
                    print(f"  [OPTION-B | {canonical_name}] {msg}")
                    if saved:
                        saved_count += 1

        for doc in bundle_docs:
            db["processed_urls"][doc["url"]] = now_ist().isoformat()
        return saved_count

    @classmethod
    def run_pipeline(cls) -> None:
        db = IdempotencyRegistryGatekeeper.load_db()
        registry = IdempotencyRegistryGatekeeper.load_registry()
        target_exam_filter = os.getenv("TARGET_EXAM", "").strip().lower()
        force_refresh = os.getenv("FORCE_REFRESH", "false").strip().lower() == "true"
        cutoff_dt, cur_dt = window_bounds_ist(RETENTION_DAYS)

        print(
            f"[BOOT] SNB V11.0 Six-AI Engine | IST: {now_ist_str()} | "
            f"Strict Window: {cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')} ({RETENTION_DAYS}d)"
        )

        # STEP 0: DEVINE AI PERMANENT >20-DAY AUTO-PURGE
        purge_stats = DevineSelfAuditingGuard.purge_expired_everywhere(db, registry, RETENTION_DAYS)
        purged_total = sum(purge_stats.values())
        if purged_total > 0:
            print(f"[DEVINE-PURGE] Permanently removed expired entries: {purge_stats}")

        if force_refresh:
            db["processed_urls"] = {}

        # STEP 1: AGENTIC MULTI-CHANNEL DISCOVERY (STRICT NARROW AI TITLE FILTER)
        raw_items: List[Dict[str, Any]] = []
        seen_urls: Set[str] = set()
        for it in cls.collect_wp_rest_articles() + cls.collect_wp_rss_articles():
            if target_exam_filter and target_exam_filter not in f"{it['title']} {it['url']}".lower():
                continue
            if it["url"] not in seen_urls:
                seen_urls.add(it["url"])
                raw_items.append(it)

        bing_items = cls.collect_bing_news_urls(target_exam=target_exam_filter)
        for b in bing_items:
            if b["url"] not in seen_urls:
                seen_urls.add(b["url"])
                raw_items.append({
                    "title": b["title"], "url": b["url"], "site": b["site"],
                    "pub_iso": b["pub_iso"], "content": "", "is_markdown": False,
                })

        # STEP 2: FETCH & GROUP INTO CANONICAL PER-EXAM BUNDLES
        exam_bundles: Dict[str, Dict[str, Any]] = {}
        fetched_ok = fetched_md = fetch_failed = 0
        sample_titles: List[str] = []

        for it in raw_items:
            if time_budget_exceeded(margin_sec=80):
                break
            url = it["url"]
            if url in db["processed_urls"] and not force_refresh:
                continue
            content = it.get("content", "")
            is_md = bool(it.get("is_markdown", False))
            if not content:
                content, is_md = fetch_article_resilient(url)
                if not content:
                    fetch_failed += 1
                    continue
                if is_md:
                    fetched_md += 1
            fetched_ok += 1

            try:
                p_title, body_text, tables, _ = parse_document(content, is_markdown=is_md)
            except Exception as exc:
                print(f"  [WARN] Parse skipped ({url[:60]}): {exc}")
                continue
            eff_title = p_title or it["title"]
            ident = NarrowDeterministicClassifier.normalize_identity(eff_title, body_text)
            if not ident:
                continue
            exam_id, canonical_name, exam_year = ident
            if NarrowDeterministicClassifier.is_explicitly_expired(eff_title, body_text, exam_year):
                db["processed_urls"][url] = now_ist().isoformat()
                continue

            exp_dates = NarrowDeterministicClassifier.extract_conducted_dates(eff_title, body_text, exam_year, url)
            score = NarrowDeterministicClassifier.relevance_score(eff_title, exp_dates)
            if len(sample_titles) < 10:
                sample_titles.append(f"{canonical_name} | {eff_title[:65]}")

            bundle = exam_bundles.setdefault(exam_id, {
                "exam_id": exam_id, "exam_name": canonical_name, "exam_year": exam_year,
                "max_score": 0, "docs": [],
            })
            bundle["max_score"] = max(bundle["max_score"], score)
            bundle["docs"].append({
                "title": eff_title, "url": url, "site": it["site"],
                "body": body_text, "tables": tables, "explicit_dates": exp_dates, "score": score,
            })

        # STEP 2B: RE-QUEUE ANY ACTIVE UNLOCKED / AWAITING-CUTOFF EXAMS FROM DB/REGISTRY!
        for ex_id, ex_obj in db.get("exams", {}).items():
            if target_exam_filter and target_exam_filter not in ex_obj.get("exam_name", "").lower():
                continue
            active_dates = [d for d in ex_obj.get("dates", {}).keys() if is_date_within_retention_window(d, RETENTION_DAYS)]
            if not active_dates:
                continue
            has_unlocked = any(
                not sh.get("v11_locked")
                for d in active_dates
                for sh in ex_obj["dates"][d].get("shifts", {}).values()
            )
            if has_unlocked and ex_id not in exam_bundles:
                exam_bundles[ex_id] = {
                    "exam_id": ex_id,
                    "exam_name": ex_obj.get("exam_name", ex_id),
                    "exam_year": int(ex_obj.get("exam_year") or cur_dt.year),
                    "max_score": 15,
                    "docs": [],
                }

        # STEP 3: PROCESS RANKED BUNDLES (OPTION A -> OPTION B -> DEVINE -> SKYDIVE -> LOCK)
        ranked = sorted(exam_bundles.values(), key=lambda b: (b["max_score"], len(b["docs"])), reverse=True)
        print(f"[AGENTIC-BUNDLES] Processing {len(ranked)} candidate exam(s): {[b['exam_name'] for b in ranked[:10]]}")

        newly_saved = 0
        bundle_errors: List[str] = []
        for b in ranked:
            if time_budget_exceeded(margin_sec=18):
                break
            try:
                b["docs"].sort(key=lambda d: d["score"], reverse=True)
                newly_saved += cls.process_exam_bundle(db, b["exam_id"], b["exam_name"], b["exam_year"], b["docs"][:4])
            except Exception as exc:
                err_s = f"{b.get('exam_name', '?')}: {type(exc).__name__}: {exc}"
                bundle_errors.append(err_s[:180])
                print(f"  [BUNDLE-ERR] {err_s}")

        DevineSelfAuditingGuard.purge_expired_everywhere(db, registry, RETENTION_DAYS)

        if newly_saved > 0 or purged_total > 0 or not DB_PATH.exists() or not REGISTRY_PATH.exists() or len(db.get("locked_keys", {})) == 0:
            IdempotencyRegistryGatekeeper.save_db_and_registry(db, registry)
            write_admin_telemetry_patch(db)

        diag = {
            "run_at_ist": now_ist_str(),
            "window": f"{cutoff_dt.strftime('%Y-%m-%d')} .. {cur_dt.strftime('%Y-%m-%d')}",
            "bing_news_urls": len(bing_items),
            "relevant_articles_fetched": fetched_ok,
            "articles_via_md_reader": fetched_md,
            "articles_fetch_failed": fetch_failed,
            "grouped_exams_found": [b["exam_name"] for b in ranked[:12]],
            "sample_titles": sample_titles[:8],
            "gemini_calls_used": _GEMINI_CALLS_USED,
            "active_model": _ACTIVE_MODEL or "zero-llm-option-a",
            "newly_saved_or_upgraded_shifts": newly_saved,
            "purged_total": purged_total,
            "total_active_exams": db.get("stats", {}).get("verified_exams", len(db.get("exams", {}))),
            "locked_cutoff_shifts": db.get("stats", {}).get("locked_shifts", 0),
            "analysis_live_shifts": db.get("stats", {}).get("analysis_only_shifts", 0),
            "bundle_errors": bundle_errors[:6],
            "last_error": _LAST_ERROR,
            "elapsed_sec": round(time.monotonic() - START_TIME, 1),
        }
        write_run_diagnostics(diag)
        print(f"[DONE] Diagnostics: {json.dumps(diag, ensure_ascii=False)}")


if __name__ == "__main__":
    try:
        AgenticDiscoveryOrchestrator.run_pipeline()
    except Exception as fatal_exc:
        import traceback
        print(f"[FATAL-RECOVERED] {fatal_exc}\n{traceback.format_exc()}")
        try:
            write_run_diagnostics({"run_at_ist": now_ist_str(), "fatal_error": f"{type(fatal_exc).__name__}: {fatal_exc}"})
        except Exception:
            pass
        raise
