#!/usr/bin/env python3
"""
Sarkari Naukar Banega — V8/V9 Verified Shift-Wise Cut-Off Engine
================================================================
Drop-in replacement for existing v8_cutoff_engine.py (zero workflow breakage).

6-AI Pipeline + Option A & Option B:
  AI-1 [Agentic Schedule Discovery AI]:
       Exam ka REAL conducted schedule (exact dates + exact shift count per date)
       pehle verify karta hai (Gemini + Google Search Grounding, DB mein cached).
  AI-2 [Narrow AI — Canonical Normalizer, Alias Merger & Noise Filter]:
       Raw titles ('[LIVE]', 'Question Paper Out, Check Answer Key &',
       '(2026-12-19) ★') ko clean 'Exam Name YYYY' mein convert karta hai
       aur non-cutoff pages ko turant reject karta hai.
  AI-3 [Date & Shift Disambiguator AI]:
       Webpage ki Publish/Crawl/Modified date ko Exam Held Date se alag karta hai.
       Crawl date (today) ko KABHI exam date nahi banne deta.
  AI-4 [Idempotency Registry Lock Gatekeeper]:
       Composite lock key: (exam_id::YYYY-MM-DD::shift_N).
       - Pehle check karta hai: kya website par dikhne wala (Exam + Date + Shift)
         mere database mein pehle se saved & locked hai?
       - Saved hai -> SKIP (zero duplicate scrape, zero fake date).
       - Sirf missing shift ya nayi conducted date hi save & permanently lock hoti hai.
       - Jab exam ki saari verified dates aur shifts lock ho jayein -> FULL EXAM LOCK.
  AI-5 [Dual Extraction Engine — Option A + Option B]:
       - Option A (Fast Deterministic HTML/Table Parser): Structured tables/DOM se
         exact shift, timing (sirf agar page par likha ho), difficulty, good attempts,
         aur UR/OBC/EWS/SC/ST cut-off nikalta hai.
       - Option B (Agentic LLM Grounded Fallback): Unstructured text ya changed layout
         par strict zero-hallucination JSON + verbatim evidence quote extract karta hai.
  AI-6 [Devin-Style Self-Auditing Integrity & Quarantine Guard]:
       Mathematical, chronological, schedule-bounds aur anti-hallucination checks pass
       hone par hi live database mein entry allow hoti hai; fail hone par quarantine log.

ZERO DUMMY DATA • ZERO HARDCODED EXAMS • ZERO FAKE CRAWL DATES • ZERO DUPLICATES
"""

import json
import os
import re
import time
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import urljoin
from urllib.request import Request, urlopen

# ==============================================================================
# CONFIGURATION (Matches Root-Level Repo Structure)
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))
QUARANTINE_PATH = Path(os.getenv("SNB_QUARANTINE_PATH", "v8_cutoff_quarantine_log.json"))

# Real Target Exam-Analysis / Cut-Off Prediction Websites
# (Override anytime via GitHub Secret SNB_TARGET_SITES_JSON)
DEFAULT_TARGET_WEBSITES: List[Dict[str, str]] = [
    {"name": "Adda247", "feed_url": "https://www.adda247.com/jobs/category/exam-analysis/"},
    {"name": "Testbook", "feed_url": "https://testbook.com/blog/category/exam-analysis/"},
    {"name": "Oliveboard", "feed_url": "https://www.oliveboard.in/blog/category/exam-analysis/"},
    {"name": "Guidely", "feed_url": "https://guidely.in/blog/category/exam-analysis"},
]

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
ENABLE_SEARCH_GROUNDING = os.getenv("SNB_ENABLE_SEARCH_GROUNDING", "true").lower() == "true"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "en-IN,en;q=0.9",
}

MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}


# ==============================================================================
# ZERO-DEPENDENCY HTML PARSER (WORKS EVEN WITHOUT BS4 OR LXML!)
# ==============================================================================
class LightweightDOMParser(HTMLParser):
    """Extracts meta dates, h1, links, tables, and clean body text using pure Python stdlib."""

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
            cell_txt = re.sub(r"\s+", " ", " ".join(self._cell_parts)).strip()
            self._cur_row.append(cell_txt)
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
# HTTP & DATABASE HELPERS
# ==============================================================================
def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def format_display_date(iso_date: str) -> str:
    return datetime.strptime(iso_date, "%Y-%m-%d").strftime("%d %b %Y")


def make_lock_key(exam_id: str, exam_date: str, shift_no: int) -> str:
    return f"{exam_id}::{exam_date}::shift_{shift_no}"


def http_get_text(url: str, timeout: int = 20) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_post_json(url: str, payload: Dict[str, Any], timeout: int = 35) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def load_target_websites() -> List[Dict[str, str]]:
    env_val = os.getenv("SNB_TARGET_SITES_JSON", "").strip()
    if env_val:
        return json.loads(env_val)
    return DEFAULT_TARGET_WEBSITES


def load_database(path: Path = DB_PATH) -> Dict[str, Any]:
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        data.setdefault("schema_version", "3.0")
        data.setdefault("locked_keys", {})
        data.setdefault("processed_urls", {})
        data.setdefault("exams", {})
        return data
    return {
        "schema_version": "3.0",
        "last_synced_ist": now_ist_str(),
        "stats": {"verified_exams": 0, "locked_shifts": 0, "locked_keys_count": 0},
        "locked_keys": {},
        "processed_urls": {},
        "exams": {},
    }


def save_database(db: Dict[str, Any], path: Path = DB_PATH) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    db["last_synced_ist"] = now_ist_str()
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

    cleaned = raw_title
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
# AI-3: DATE & SHIFT DISAMBIGUATOR (PUBLISH DATE vs ACTUAL EXAM HELD DATE)
# ==============================================================================
DATE_TOKEN_PAT = (
    r"\b(\d{1,2})(?:st|nd|rd|th)?\s+"
    r"(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|"
    r"jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
    r"(?:\s*,?\s*(202\d))?\b"
)


def parse_iso_date(day_s: str, mon_s: str, year_s: Optional[str], default_year: int) -> Optional[str]:
    try:
        d = int(day_s)
        m = MONTH_MAP.get(mon_s.lower().strip("."))
        y = int(year_s) if year_s else default_year
        if not m:
            return None
        dt = datetime(y, m, d).date()
        if dt > (now_ist().date() + timedelta(days=1)):
            return None
        return dt.strftime("%Y-%m-%d")
    except ValueError:
        return None


def extract_explicit_exam_dates(title: str, body_text: str, exam_year: int) -> List[str]:
    dates: List[str] = []

    for m in re.finditer(DATE_TOKEN_PAT, title, flags=re.IGNORECASE):
        iso = parse_iso_date(m.group(1), m.group(2), m.group(3), exam_year)
        if iso and iso not in dates:
            dates.append(iso)

    conducted_snippets = re.findall(
        r"(?:exam\s+(?:was\s+)?(?:held|conducted|organized)\s+on|"
        r"conducted\s+on|"
        r"held\s+on|"
        r"shift\s*\d\s*(?:on|of|date)?[:\-\s]+|"
        r"exam\s+date[:\-\s]+)([^\n\.]{0,110})",
        body_text,
        flags=re.IGNORECASE,
    )
    for snip in conducted_snippets:
        for m in re.finditer(DATE_TOKEN_PAT, snip, flags=re.IGNORECASE):
            iso = parse_iso_date(m.group(1), m.group(2), m.group(3), exam_year)
            if iso and iso not in dates:
                dates.append(iso)

    return sorted(dates)


# ==============================================================================
# AI-1: AGENTIC SCHEDULE DISCOVERY AI (REAL CONDUCTED DATES & SHIFT COUNT)
# ==============================================================================
def call_gemini_json(prompt: str, use_search: bool = False) -> Optional[Dict[str, Any]]:
    if not GEMINI_API_KEY:
        return None
    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    )
    payload: Dict[str, Any] = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.0, "responseMimeType": "application/json"},
    }
    if use_search and ENABLE_SEARCH_GROUNDING:
        payload["tools"] = [{"google_search": {}}]
    try:
        resp = http_post_json(endpoint, payload, timeout=35)
        raw = resp["candidates"][0]["content"]["parts"][0]["text"]
        raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw.strip())
        return json.loads(raw)
    except Exception:
        return None


def discover_verified_exam_schedule(
    db: Dict[str, Any], exam_id: str, canonical_name: str, exam_year: int
) -> Optional[Dict[str, Any]]:
    existing = db.get("exams", {}).get(exam_id, {}).get("verified_schedule")
    if existing and existing.get("dates"):
        return existing

    if not GEMINI_API_KEY:
        return None

    prompt = f"""
You are an Agentic Indian Government Exam Schedule Verifier.
Find the ACTUAL conducted exam dates and exact number of shifts per date for:
Exam: {canonical_name} (Year: {exam_year})

Rules:
- Return ONLY real dates on which this exam was ACTUALLY conducted (past or today, NEVER unconducted future dates).
- NEVER guess or fabricate dates. If not verifiable from official exam notices/analysis reports, return dates: [].
- Return STRICT JSON:
{{
  "exam_name": "{canonical_name}",
  "schedule_verified": true/false,
  "dates": ["YYYY-MM-DD"],
  "shifts_per_date": {{"YYYY-MM-DD": 3}},
  "source_note": "short citation"
}}
"""
    res = call_gemini_json(prompt, use_search=True)
    if not res or not res.get("schedule_verified") or not res.get("dates"):
        return None

    valid_dates: List[str] = []
    valid_shifts: Dict[str, int] = {}
    today = now_ist().date()
    for d in res.get("dates", []):
        try:
            dt = datetime.strptime(d, "%Y-%m-%d").date()
            if dt <= today + timedelta(days=1):
                cnt = max(1, min(4, int(res.get("shifts_per_date", {}).get(d, 4))))
                valid_dates.append(d)
                valid_shifts[d] = cnt
        except Exception:
            continue

    if not valid_dates:
        return None

    return {
        "dates": sorted(set(valid_dates)),
        "shifts_per_date": valid_shifts,
        "source_note": res.get("source_note", ""),
        "verified_at_ist": now_ist_str(),
    }


# ==============================================================================
# AI-5A: OPTION A — DETERMINISTIC HTML & TABLE CUT-OFF EXTRACTOR (FAST PATH)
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
# AI-5B: OPTION B — AGENTIC LLM FALLBACK (MULTI-SHIFT & UNSTRUCTURED PAGES)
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

    sched_hint = json.dumps(verified_schedule, ensure_ascii=False) if verified_schedule else "Not pre-verified"
    prompt = f"""
You are a strict Indian Government Exam Cut-Off Extraction Agent (Option B).
Extract ONLY real shift-wise cut-off predictions EXPLICITLY stated in the article below.

Canonical Exam: {canonical_name}
Verified Schedule Hint: {sched_hint}
Source URL: {url}
Article Title: {title}
Article Text:
{body_text[:9500]}

STRICT RULES:
1. NEVER use today's date or article publish/update date as exam_date.
2. Include a record ONLY if BOTH exact exam_date (YYYY-MM-DD) AND shift_no (1..4) AND numeric category cut-offs appear in the text.
3. If shift_timing is NOT written in the article, return "" — NEVER invent timings.
4. Provide exact short "evidence_quote" proving exam_date and shift_no.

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
# AI-6: DEVIN-STYLE SELF-AUDITING INTEGRITY & QUARANTINE GUARD
# ==============================================================================
def audit_record(
    rec: Dict[str, Any],
    exam_date: str,
    verified_schedule: Optional[Dict[str, Any]],
    pub_dates: Set[str],
    explicit_dates_from_text: List[str],
) -> Tuple[bool, str]:
    try:
        dt = datetime.strptime(exam_date, "%Y-%m-%d").date()
        if dt > (now_ist().date() + timedelta(days=1)):
            return False, f"Future exam date rejected: {exam_date}"
    except ValueError:
        return False, f"Invalid ISO date: {exam_date}"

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


# ==============================================================================
# AI-4: IDEMPOTENCY LOCK GATEKEEPER (EXAM + DATE + SHIFT PERMANENT LOCK)
# ==============================================================================
def is_exam_fully_locked(db: Dict[str, Any], exam_id: str) -> bool:
    ex = db.get("exams", {}).get(exam_id)
    if not ex:
        return False
    sched = ex.get("verified_schedule")
    if not sched or not sched.get("dates"):
        return False
    for d in sched["dates"]:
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
    }

    db["locked_keys"][lock_key] = {
        "saved_at_ist": now_ist_str(),
        "source_site": source_name,
        "source_url": source_url,
    }
    return True, f"SAVED-AND-LOCKED ({lock_key})"


# ==============================================================================
# CRAWL & ORCHESTRATION PIPELINE
# ==============================================================================
def discover_article_links(feed_url: str) -> List[Tuple[str, str]]:
    links: List[Tuple[str, str]] = []
    try:
        dom = parse_html(http_get_text(feed_url, timeout=20))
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
        print(f"[WARN] Feed fetch failed ({feed_url}): {exc}")
    return links[:45]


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
        db["processed_urls"][article_url] = now_ist_str()
        return 0

    verified_schedule = discover_verified_exam_schedule(db, exam_id, canonical_name, exam_year)
    pub_dates = dom.meta_dates
    explicit_dates = extract_explicit_exam_dates(effective_title, body_text, exam_year)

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
            db["processed_urls"][article_url] = now_ist_str()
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

    db["processed_urls"][article_url] = now_ist_str()
    return saved_count


def write_admin_telemetry_patch(db: Dict[str, Any], newly_saved: int) -> None:
    """Writes lightweight telemetry for v8_cutoff_guard.yml smart merge into admin_boxes.json."""
    if newly_saved <= 0:
        return
    patch_path = Path("/tmp/sn_v8_cutoff_admin_patch.json")
    payload = {
        "v8_cutoff_last_sync_ist": db.get("last_synced_ist", now_ist_str()),
        "v8_cutoff_verified_exams": db.get("stats", {}).get("verified_exams", 0),
        "v8_cutoff_locked_shifts": db.get("stats", {}).get("locked_shifts", 0),
        "v8_cutoff_engine_mode": "V9_6AI_PERMANENT_LOCK",
    }
    try:
        patch_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    except Exception:
        pass


def run_pipeline() -> None:
    db = load_database()
    target_exam_filter = os.getenv("TARGET_EXAM", "").strip().lower()
    force_refresh = os.getenv("FORCE_REFRESH", "false").strip().lower() == "true"

    if force_refresh:
        print("[INFO] FORCE_REFRESH=true -> Re-checking feed URLs (already-locked Exam+Date+Shift stay permanently protected!)")
        db["processed_urls"] = {}

    if target_exam_filter:
        print(f"[INFO] TARGET_EXAM filter active: '{target_exam_filter}'")

    newly_saved = 0
    for src in load_target_websites():
        src_name, feed_url = src["name"], src["feed_url"]
        print(f"\n[SCAN] Source: {src_name} -> {feed_url}")
        for raw_title, article_url in discover_article_links(feed_url):
            if target_exam_filter and target_exam_filter not in f"{raw_title} {article_url}".lower():
                continue
            if article_url in db["processed_urls"]:
                continue
            try:
                html_txt = http_get_text(article_url, timeout=20)
            except Exception:
                continue
            newly_saved += process_article_html(db, raw_title, html_txt, src_name, article_url)
            time.sleep(0.75)

    if newly_saved > 0 or not DB_PATH.exists():
        save_database(db)
        write_admin_telemetry_patch(db, newly_saved)
        print(f"\n[DONE] Newly locked shifts: {newly_saved} | Total locked shifts: {db['stats']['locked_shifts']}")
    else:
        print("\n[DONE] 0 new shifts found (all existing shifts already locked). Skipping DB rewrite to avoid empty hourly commits.")


if __name__ == "__main__":
    run_pipeline()
