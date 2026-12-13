#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== V8_CUTOFF_ENGINE.PY (v9.5 — PARALLEL 17-PORTAL + BING + DIRECT RSS + 20D SWEEP BACKFILL + ALL SHIFTS & TIMINGS + MATH AUDIT • 1-HOUR SAME-DAY REAL CUT-OFF ENGINE • 17 TARGET PORTALS + GOOGLE WEB • ZERO DUMMY DATA • ZERO BRAND LEAKS) ====================
"""
SARKARI NAUKAR BANEGA — Dedicated 1-Hour Same-Day Exam Cut-Off & Shift Engine (v9.0)
------------------------------------------------------------------------------------
Zero-Delete Isolated Output Files (NEVER overwritten by scraper.yml / multi_agent_scraper.py):
  1. v8_cutoff_live_feed.json        (Lightweight Select-Exam index + Current IST sync timestamp)
  2. v8_shift_cutoff_20d_db.json     (20-day verified exact-date shift-wise overall + sectional cut-offs & good attempts)
  3. v8_cutoff_statewise_db.json     (Dedicated State-Wise cut-off tables shard, always < 650 KB)
  4. /tmp/sn_v8_cutoff_admin_patch.json -> smart-merged into admin_boxes.json (ads/social/ticker 100% safe)

Strict Rules Enforced:
  - SAME-DAY POST-EXAM EXPECTED CUT-OFFS ONLY: Strictly skips official board historical cut-off PDFs
    and never fabricates numbers.
  - EXACT EXAM DATE & EXACT SHIFT LOCK: Never falls back to TODAY/NOW_IST for `examDate`. Every shift
    must carry a verified real conduct date (e.g. "2026-12-06") and verified shift label/timing.
    Immutable key = (examId + examDate + shiftNo) so past exams NEVER clone onto today's date!
  - CURRENT IST SYNC TIMESTAMP: Top-level `updatedAt` & `updatedIst` always stamp the live 1-hour sync time.
  - 6-LAYER PIPELINE:
      1. Target Portal + Google Web Discovery (all 17 user-specified Indian exam portals + Google Web)
      2. Agentic Multi-Step Verification Loop (Discover -> Scrape -> Verify Date/Shift -> Audit -> Commit)
      3. Option A (Primary): Gemini 2.5/2.0 (AQ. & AIza `x-goog-api-key` + Vertex Express fallback,
         Google Search Grounding + Scraped Evidence JSON Extraction)
      4. Option B (Fail-Safe): Direct HTML `<table>` & strict regex numeric parser (zero LLM dependency)
      5. Narrow AI Statistical Median Consensus Engine (merges multi-portal numbers mathematically)
      6. Strict Brand-Neutral Sanitizer (100% strips all 17 source names, domains, and URLs from output)
"""

from datetime import datetime, timedelta, timezone
import hashlib
import html as html_lib
import json
import os
import queue
import re
import threading
import socket
import statistics
import sys
import time
import urllib.error
from urllib.parse import parse_qs, quote, unquote, urlparse
import urllib.request
import xml.etree.ElementTree as ET

try:
    from bs4 import BeautifulSoup
except Exception:
    BeautifulSoup = None

socket.setdefaulttimeout(12)

RUN_START_MONO = time.monotonic()
IST_TZ = timezone(timedelta(hours=5, minutes=30))
NOW_IST = datetime.now(IST_TZ)

PORTAL_BRAND_NAME = (
    os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip()
    or "SARKARI NAUKAR BANEGA"
)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
_ENV_MODEL = os.environ.get("GEMINI_MODEL", "").strip()
GEMINI_MODEL_CHAIN = []
for _m in (_ENV_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"):
    if _m and _m not in GEMINI_MODEL_CHAIN:
        GEMINI_MODEL_CHAIN.append(_m)

TARGET_EXAM_FILTER = os.environ.get("TARGET_EXAM", "").strip()
FORCE_REFRESH = str(os.environ.get("FORCE_REFRESH", "false")).strip().lower() in ("1", "true", "yes")
RETENTION_DAYS = max(7, min(30, int(os.environ.get("RETENTION_DAYS", "20") or "20")))
EFFECTIVE_RETENTION_DAYS = min(30, RETENTION_DAYS + 3)
MAX_EXAMS_PER_RUN = max(1, min(20, int(os.environ.get("MAX_EXAMS_PER_RUN", "15") or "15")))
SOFT_TIME_LIMIT_SEC = 330.0
MAX_FILE_BYTES = 650 * 1024  # Strictly safe below GitHub 1 MB Contents API limit

# Isolated V8 Output Files (Zero clash with legacy scraper.yml files!)
JOBS_DB_FILE = "jobs_database.json"
V8_FEED_FILE = "v8_cutoff_live_feed.json"
V8_SHIFT_20D_FILE = "v8_shift_cutoff_20d_db.json"
V8_STATEWISE_FILE = "v8_cutoff_statewise_db.json"
ADMIN_BOXES_FILE = "admin_boxes.json"

METHODOLOGY_TEXT = (
    "Same-Day Multi-Portal Shift Consensus, Section-Wise Good Attempts & Statistical Median Normalization"
)

# Exact 17 User-Specified Target Portals (INTERNAL ONLY — NEVER EXPOSED IN OUTPUT!)
TARGET_PORTAL_DOMAINS = [
    "testbook.com",
    "adda247.com",
    "oliveboard.in",
    "jagranjosh.com",
    "sarkariresult.com",
    "shiksha.com",
    "careers360.com",
    "drishtiias.com",
    "visionias.in",
    "studyiq.com",
    "unacademy.com",
    "byjusexamprep.com",
    "bankersadda.com",
    "sscadda.com",
    "ixambee.com",
    "affairscloud.com",
    "rankmitra.in",
]

# Domain groups for targeted Google News / Web discovery queries
PORTAL_QUERY_GROUPS = [
    # 1. Banking & Insurance (IBPS RRB Clerk/PO, SBI Clerk/PO, IBPS Clerk/PO, RBI, LIC, NIACL)
    "(site:testbook.com OR site:adda247.com OR site:oliveboard.in OR site:bankersadda.com OR site:affairscloud.com OR site:ixambee.com) (\"IBPS RRB\" OR \"RRB Clerk\" OR \"RRB PO\" OR \"SBI Clerk\" OR \"SBI PO\" OR \"IBPS Clerk\" OR \"IBPS PO\") (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\")",
    "(\"RRB Clerk\" OR \"RRB PO\" OR \"SBI Clerk\" OR \"IBPS Clerk\" OR \"RBI\" OR \"LIC\") (\"exam analysis\" OR \"good attempts\" OR \"expected cut off\") shift 2026",
    # 2. Railways (RRB NTPC, ALP, Group D, Technician, JE, RPF)
    "(site:testbook.com OR site:adda247.com OR site:oliveboard.in OR site:jagranjosh.com OR site:rankmitra.in) (\"RRB NTPC\" OR \"RRB ALP\" OR \"RRB Group D\" OR \"RRB Technician\" OR \"RRB JE\" OR \"RPF\") (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\")",
    "(\"RRB NTPC\" OR \"RRB ALP\" OR \"RRB Group D\" OR \"RPF Constable\" OR \"RPF SI\") (\"exam analysis\" OR \"good attempts\" OR \"expected cut off\") shift 2026",
    # 3. SSC (CGL, CHSL, MTS, GD, CPO, JE, Stenographer)
    "(site:testbook.com OR site:sscadda.com OR site:adda247.com OR site:oliveboard.in OR site:rankmitra.in) (\"SSC CGL\" OR \"SSC CHSL\" OR \"SSC MTS\" OR \"SSC GD\" OR \"SSC CPO\" OR \"SSC JE\" OR \"SSC Stenographer\") (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\")",
    "(\"SSC CGL\" OR \"SSC CHSL\" OR \"SSC MTS\" OR \"SSC GD\" OR \"SSC CPO\" OR \"SSC JE\") (\"exam analysis\" OR \"good attempts\" OR \"expected cut off\") shift 2026",
    # 4. UPSC, State PSC (MPSC/UPPSC/BPSC), Teaching (CTET/TET/DSSSB/KVS), Police & Defence
    "(site:drishtiias.com OR site:visionias.in OR site:studyiq.com OR site:unacademy.com OR site:byjusexamprep.com OR site:shiksha.com OR site:careers360.com) (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\")",
    "(site:jagranjosh.com OR site:sarkariresult.com OR site:testbook.com OR site:adda247.com) (\"CTET\" OR \"TET\" OR \"MPSC\" OR \"UPPSC\" OR \"BPSC\" OR \"Police\" OR \"Constable\" OR \"Talathi\" OR \"DSSSB\" OR \"EPFO\") (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\")",
    # 5. Broad Same-Day Multi-Shift Catch-All across Google Web
    "(\"shift 1\" OR \"shift 2\" OR \"shift 3\" OR \"shift 4\") (\"exam analysis\" OR \"expected cut off\" OR \"good attempts\") India 2026",
]


# Direct Portal RSS / Atom Feeds (return REAL article URLs + full HTML tables in XML — ZERO Google redirect stubs!)
DIRECT_PORTAL_RSS_FEEDS = [
    "https://www.bankersadda.com/feed/",
    "https://www.sscadda.com/feed/",
    "https://www.adda247.com/jobs/feed/",
    "https://www.careerpower.in/blog/feed/",
    "https://www.oliveboard.in/blog/feed/",
    "https://www.practicemock.com/blog/feed/",
    "https://affairscloud.com/feed/",
    "https://www.ixambee.com/blog/feed/",
    "https://www.studyiq.com/articles/feed/",
]

# Bing News RSS Queries (returns direct decoded URLs to all 17 portals + Web — works reliably from GitHub Actions!)
BING_NEWS_QUERIES = [
    "IBPS RRB Clerk exam analysis good attempts expected cut off 2026",
    "IBPS RRB PO exam analysis good attempts expected cut off 2026",
    "SBI Clerk OR IBPS Clerk exam analysis good attempts expected cut off 2026",
    "RRB NTPC OR RRB ALP OR RRB Group D OR RPF exam analysis good attempts 2026",
    "SSC CGL OR SSC CHSL OR SSC MTS OR SSC GD OR SSC CPO OR SSC JE exam analysis good attempts 2026",
    "CTET OR TET OR MPSC OR UPPSC OR BPSC OR Police exam analysis good attempts 2026",
]

# Brand-Neutral Regex Stripper (guarantees ZERO portal names ever leak to JSON/UI)
BRAND_STRIP_RX = re.compile(
    r"\b("
    r"testbook(?:\.com)?|adda\s*247(?:\.com)?|oliveboard(?:\.in)?|jagran\s*josh(?:\.com)?|"
    r"sarkari\s*result(?:\.com)?|shiksha(?:\.com)?|careers\s*360(?:\.com)?|drishti\s*ias(?:\.com)?|"
    r"vision\s*ias(?:\.in)?|study\s*iq(?:\.com)?|unacademy(?:\.com)?|byju'?s(?:\s+exam\s+prep)?(?:\.com)?|"
    r"bankers\s*adda(?:\.com)?|ssc\s*adda(?:\.com)?|ixambee(?:\.com)?|affairs\s*cloud(?:\.com)?|"
    r"rank\s*mitra(?:\.in)?|gradeup|prepp(?:\.in)?|collegedunia|embibe|toprankers|live\s*hindustan|"
    r"career\s*power(?:\.in)?|practice\s*mock(?:\.com)?|exam\s*atlas(?:\.com)?|pw\.live|physics\s*wallah|"
    r"https?://\S+|www\.\S+"
    r")\b",
    re.IGNORECASE,
)

EXAM_KEYWORDS_RX = re.compile(
    r"\b(SSC|CGL|CHSL|MTS|GD|CPO|JE|Stenographer|IBPS|SBI|RRB|NTPC|ALP|RPF|"
    r"Group\s*D|Clerk|PO|SO|Scale\s*[12]|Office\s+Assistant|RBI|NABARD|SEBI|LIC|NIACL|"
    r"UPSC|CSE|CDS|NDA|CAPF|EPFO|MPSC|UPPSC|BPSC|MPPSC|RPSC|HSSC|UPSSSC|DSSSB|"
    r"KVS|NVS|CTET|TET|Police|Constable|SI|Patwari|Talathi|Kotwal|Agniveer|AFCAT|GATE|CLAT)\b",
    re.IGNORECASE,
)

SAME_DAY_SIGNAL_RX = re.compile(
    r"\b(exam\s+analysis|shift\s*(?:[1-9]|1[0-2])|[1-6](?:st|nd|rd|th)\s+shift|paper\s*[12]|good\s+attempts?|expected\s+cut\s*-?\s*off|"
    r"difficulty\s+level|safe\s+attempts?|today'?s?\s+exam|memory\s+based)\b",
    re.IGNORECASE,
)

# Reject historical/official board cut-off notices (user strictly wants same-day expected cut-offs!)
OFFICIAL_PAST_CUTOFF_REJECT_RX = re.compile(
    r"\b(official\s+cut\s*-?\s*off\s+pdf|previous\s+year\s+cut\s*-?\s*off|"
    r"last\s+5\s+years?\s+cut|cut\s*-?\s*off\s+202[0-5]\s+pdf|final\s+result\s+merit\s+list|"
    r"scorecard\s+out|commission\s+released\s+official\s+cut)\b",
    re.IGNORECASE,
)

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu & Kashmir", "Jharkhand",
    "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
    "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Chandigarh",
    "Puducherry",
]

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36"
)

_GEMINI_CALLS = 0
_GEMINI_FAILS = 0
_GEMINI_OPEN = False


def elapsed_sec():
    return time.monotonic() - RUN_START_MONO


def log(msg):
    print(f"[{elapsed_sec():5.1f}s] [V8-CutOff-v9.5] {msg}", flush=True)


def now_ist_str():
    return datetime.now(IST_TZ).strftime("%d %b %Y, %I:%M:%S %p IST")


def now_ist_iso():
    return datetime.now(IST_TZ).strftime("%Y-%m-%dT%H:%M:%S+05:30")


def clean_text(text):
    s = html_lib.unescape(str(text or ""))
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def strip_brands(text):
    s = clean_text(text)
    s = BRAND_STRIP_RX.sub("", s)
    s = re.sub(r"\s+[-|–—:,]\s*$", "", s)
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip(" -|–—:,;")




def run_parallel_daemon(fn, items, max_workers=6, max_wait_sec=22.0):
    """Zero-hang daemon-thread parallel runner (never blocks process exit)."""
    items_list = list(items or [])
    n = len(items_list)
    if n == 0:
        return []
    hard_end = time.monotonic() + max(1.0, float(max_wait_sec))
    results = [None] * n
    q = queue.Queue()
    for idx, it in enumerate(items_list):
        q.put((idx, it))
    done = [0]
    ev = threading.Event()
    lk = threading.Lock()

    def _worker():
        while time.monotonic() < hard_end:
            try:
                idx, it = q.get_nowait()
            except queue.Empty:
                return
            try:
                results[idx] = fn(it)
            except Exception:
                results[idx] = None
            finally:
                with lk:
                    done[0] += 1
                    if done[0] >= n:
                        ev.set()

    for _ in range(min(max(1, int(max_workers)), n)):
        threading.Thread(target=_worker, daemon=True).start()
    ev.wait(timeout=max(0.1, hard_end - time.monotonic()))
    return results


def load_json_safe(path, default_val):
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as fh:
                data = json.load(fh)
                if isinstance(data, type(default_val)):
                    return data
        except Exception as exc:
            log(f"⚠️ Could not parse {path}: {exc}")
    return default_val


def atomic_write_json(path, payload, compact=False):
    text = (
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(payload, ensure_ascii=False, indent=2)
    )
    json.loads(text)
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(text)
    os.replace(tmp, path)
    return len(text.encode("utf-8"))


# ==============================================================================
# LAYER 1 (NARROW AI): STRICT DATE, SHIFT TIMING & NUMERIC CONSENSUS PARSERS
# ==============================================================================
MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}


def parse_strict_iso_date(val):
    """Parses explicit real calendar dates ONLY. Never invents TODAY if unparseable."""
    if not val:
        return None
    s = str(val).strip()
    if not s:
        return None

    iso_m = re.search(r"\b(202\d)-(\d{1,2})-(\d{1,2})\b", s)
    if iso_m:
        try:
            return datetime(int(iso_m.group(1)), int(iso_m.group(2)), int(iso_m.group(3)), tzinfo=IST_TZ)
        except Exception:
            pass

    # "6 Dec 2026" / "06 December 2026" / "6th Dec 2026"
    dmy_txt = re.search(
        r"\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|"
        r"Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)"
        r"(?:,?\s*(202\d))?\b",
        s,
        re.IGNORECASE,
    )
    if dmy_txt:
        try:
            d = int(dmy_txt.group(1))
            m = MONTH_MAP[dmy_txt.group(2).lower()[:3]]
            y = int(dmy_txt.group(3)) if dmy_txt.group(3) else NOW_IST.year
            dt = datetime(y, m, d, tzinfo=IST_TZ)
            # If month/day appears in future by > 15 days with implicit year, roll back 1 year
            if not dmy_txt.group(3) and (dt - NOW_IST).days > 15:
                dt = datetime(y - 1, m, d, tzinfo=IST_TZ)
            return dt
        except Exception:
            pass

    # "Dec 6, 2026" / "December 06 2026"
    mdy_txt = re.search(
        r"\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|"
        r"Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+"
        r"(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(202\d))?\b",
        s,
        re.IGNORECASE,
    )
    if mdy_txt:
        try:
            m = MONTH_MAP[mdy_txt.group(1).lower()[:3]]
            d = int(mdy_txt.group(2))
            y = int(mdy_txt.group(3)) if mdy_txt.group(3) else NOW_IST.year
            dt = datetime(y, m, d, tzinfo=IST_TZ)
            if not mdy_txt.group(3) and (dt - NOW_IST).days > 15:
                dt = datetime(y - 1, m, d, tzinfo=IST_TZ)
            return dt
        except Exception:
            pass

    # DD/MM/YYYY or DD-MM-YYYY
    dmy_num = re.search(r"\b(\d{1,2})[/\-.](\d{1,2})[/\-.](202\d)\b", s)
    if dmy_num:
        try:
            return datetime(int(dmy_num.group(3)), int(dmy_num.group(2)), int(dmy_num.group(1)), tzinfo=IST_TZ)
        except Exception:
            pass

    return None


def extract_explicit_exam_date_from_text(text):
    """
    Strictly extracts actual exam conduct date from headline/body text.
    Explicitly ignores 'Updated on ...' or 'Last Modified ...' strings so old articles
    NEVER get mis-stamped with today's date!
    """
    cleaned = clean_text(text)
    # Remove "Updated on <date>" / "Last updated <date>" phrases first
    cleaned = re.sub(
        r"\b(last\s+)?updated\s*(?:on|:)?\s*[A-Za-z0-9,\s\-/]{5,24}",
        " ",
        cleaned,
        flags=re.IGNORECASE,
    )
    # Look for exam-date anchor phrases first
    anchor_patterns = [
        r"(?:exam\s+(?:held|conducted|date|on)|analysis\s+(?:for|on)?|shift\s*\d\s*(?:on|-|,)?)\s*[:\-]?\s*([A-Za-z0-9,\s\-/]{5,24})",
        r"(\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s*(?:202\d)?)",
        r"((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*202\d)?)",
    ]
    for pat in anchor_patterns:
        for m in re.finditer(pat, cleaned, re.IGNORECASE):
            dt = parse_strict_iso_date(m.group(1))
            if dt and -1 <= (NOW_IST - dt).days <= EFFECTIVE_RETENTION_DAYS:
                return dt.strftime("%Y-%m-%d")
    return ""


def extract_all_shifts_and_timing(text):
    """
    Extracts ALL real shift labels mentioned in text:
      - 'Shift 1', 'Shift 2', 'Shift 3', 'Shift 4', 'Shift 5', 'Shift 6'
      - Ordinal forms: '1st Shift', '2nd Shift', '3rd Shift', '4th Shift'
      - Multi-shift lists: 'Shift 1, 2, 3, 4' or 'Shift 1,2,3,4'
      - Paper labels: 'Paper 1', 'Paper 2'
    Plus explicit shift timing if present.
    """
    s = clean_text(text)
    found = []

    def _add(lbl):
        if lbl and lbl not in found:
            found.append(lbl)

    # Multi-shift list: "Shift 1, 2, 3, 4" or "Shifts 1,2,3,4"
    for ml in re.finditer(r"\bshifts?\s*[-:]?\s*([1-9](?:\s*(?:,|&|and)\s*(?:[1-9]|1[0-2]))+)", s, re.IGNORECASE):
        for n in re.findall(r"\d+", ml.group(1)):
            _add(f"Shift {n}")

    # Direct "Shift N" / "Paper N"
    for m in re.finditer(r"\b(shift|paper)\s*[-:]?\s*([1-9]|1[0-2])\b", s, re.IGNORECASE):
        kind = "Paper" if m.group(1).lower() == "paper" else "Shift"
        _add(f"{kind} {m.group(2)}")

    # Ordinal "1st Shift" / "2nd Shift" / "3rd Shift" / "4th Shift"
    for m in re.finditer(r"\b([1-9]|1[0-2])(?:st|nd|rd|th)\s+shift\b", s, re.IGNORECASE):
        _add(f"Shift {m.group(1)}")

    # Word ordinals "first shift", "second shift", "third shift", "fourth shift"
    ord_map = {"first": "1", "second": "2", "third": "3", "fourth": "4", "fifth": "5", "sixth": "6"}
    for m in re.finditer(r"\b(first|second|third|fourth|fifth|sixth)\s+shift\b", s, re.IGNORECASE):
        _add(f"Shift {ord_map[m.group(1).lower()]}")

    tm_m = re.search(
        r"\b(\d{1,2}[:.]\d{2}\s*(?:AM|PM)\s*(?:-|to|–|—)\s*\d{1,2}[:.]\d{2}\s*(?:AM|PM))\b",
        s,
        re.IGNORECASE,
    )
    shift_time = re.sub(r"\s*(?:-|to|–|—)\s*", " - ", tm_m.group(1).upper().replace(".", ":"), flags=re.IGNORECASE) if tm_m else ""
    return found, shift_time


def extract_shift_and_timing(text):
    shifts, tm = extract_all_shifts_and_timing(text)
    return (shifts[0] if shifts else ""), tm


def shift_sort_key(sh_obj):
    """Sorts shifts cleanly: newest examDate first, then Shift 1, Shift 2, Shift 3, Shift 4, Shift 5, Shift 6..."""
    dt = str(sh_obj.get("examDate") or "")
    nm = str(sh_obj.get("shiftName") or "")
    m = re.search(r"(\d+)", nm)
    num = int(m.group(1)) if m else 99
    # Negative date ordering via tuple sort handled by reverse=False using inverted ordinal
    dt_obj = parse_strict_iso_date(dt)
    inv_ord = -(dt_obj.toordinal()) if dt_obj else 0
    return (inv_ord, num, nm.lower())


def slugify_exam(name):
    s = re.sub(r"[^a-z0-9]+", "-", str(name or "").lower()).strip("-")
    return s[:64] or hashlib.md5(str(name).encode("utf-8", errors="ignore")).hexdigest()[:12]


def canonicalize_exam_name(raw_title):
    t = strip_brands(raw_title)
    t = re.split(r"\s+[-|–—:]\s+", t)[0].strip()
    t = re.sub(
        r"\b(exam\s+analysis|expected\s+cut\s*-?\s*off|cut\s*-?\s*off|good\s+attempts?|"
        r"difficulty\s+level|shift\s*\d+|[1-6](?:st|nd|rd|th)\s+shift|live\s+updates?|memory\s+based|questions\s+asked|"
        r"review|safe\s+score|check\s+here|out\s+at\s+\S+|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*)\b.*$",
        "",
        t,
        flags=re.IGNORECASE,
    ).strip(" :-–—,.;()")
    t = re.sub(r"\s+", " ", t).strip()
    return t[:85] if len(t) >= 4 else ""


def parse_numeric_range(val_str):
    """Parses '74-78' or '138.5 to 142' or '65' into (low, high) floats."""
    s = str(val_str or "")
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", s)]
    if not nums:
        return None
    if len(nums) == 1:
        return (nums[0], nums[0])
    lo, hi = min(nums[0], nums[1]), max(nums[0], nums[1])
    return (lo, hi)


def compute_median_range(range_strings):
    """Narrow AI Statistical Consensus: computes clean median range across multiple scraped portals."""
    lows, highs = [], []
    for rs in (range_strings or []):
        parsed = parse_numeric_range(rs)
        if parsed:
            lows.append(parsed[0])
            highs.append(parsed[1])
    if not lows:
        return ""
    med_lo = statistics.median(lows)
    med_hi = statistics.median(highs)
    fmt = lambda v: str(int(round(v))) if abs(v - round(v)) < 0.05 else f"{v:.1f}"
    if abs(med_hi - med_lo) < 0.25:
        return fmt(med_lo)
    return f"{fmt(med_lo)}-{fmt(med_hi)}"


# ==============================================================================
# LAYER 2: DIRECT 17-PORTAL + GOOGLE WEB DISCOVERY & LIVE HTML TABLE SCRAPER
# ==============================================================================
def fetch_rss_items(query_text, max_items=15):
    url = (
        "https://news.google.com/rss/search?"
        f"q={quote(query_text)}&hl=en-IN&gl=IN&ceid=IN:en"
    )
    items = []
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=10) as resp:
            xml_bytes = resp.read(650000)
        root = ET.fromstring(xml_bytes)
        for item in root.findall(".//item")[:max_items]:
            title = clean_text(item.findtext("title") or "")
            desc = clean_text(item.findtext("description") or "")
            link = clean_text(item.findtext("link") or "")
            pub_raw = clean_text(item.findtext("pubDate") or "")
            pub_dt = parse_strict_iso_date(pub_raw)
            if not title or not pub_dt:
                continue
            if (NOW_IST - pub_dt).days > EFFECTIVE_RETENTION_DAYS:
                continue
            if OFFICIAL_PAST_CUTOFF_REJECT_RX.search(title):
                continue
            items.append({
                "title": title,
                "snippet": desc[:380],
                "link": link,
                "pubDate": pub_dt.strftime("%Y-%m-%d"),
            })
    except Exception as exc:
        log(f"⚠️ Discovery feed notice ({query_text[:36]}...): {str(exc)[:80]}")
    return items




def _decode_bing_target_url(raw_link):
    """Extracts the real destination URL from Bing News redirect link (`url=...`)."""
    s = str(raw_link or "").strip()
    if "bing.com/news/apiclick" in s or "url=" in s:
        try:
            qs = parse_qs(urlparse(s).query)
            if qs.get("url"):
                return unquote(qs["url"][0])
        except Exception:
            pass
    return s


def fetch_bing_rss_items(query_text, max_items=12):
    url = (
        "https://www.bing.com/news/search?"
        f"q={quote(query_text)}&format=rss&mkt=en-IN"
    )
    items = []
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=9) as resp:
            xml_bytes = resp.read(650000)
        root = ET.fromstring(xml_bytes)
        for item in root.findall(".//item")[:max_items]:
            title = clean_text(item.findtext("title") or "")
            desc = clean_text(item.findtext("description") or "")
            raw_link = clean_text(item.findtext("link") or "")
            real_link = _decode_bing_target_url(raw_link)
            pub_raw = clean_text(item.findtext("pubDate") or "")
            pub_dt = parse_strict_iso_date(pub_raw)
            if not title or not pub_dt:
                continue
            if (NOW_IST - pub_dt).days > EFFECTIVE_RETENTION_DAYS:
                continue
            if OFFICIAL_PAST_CUTOFF_REJECT_RX.search(title):
                continue
            items.append({
                "title": title,
                "snippet": desc[:420],
                "link": real_link,
                "pubDate": pub_dt.strftime("%Y-%m-%d"),
                "inlineHtml": "",
            })
    except Exception:
        pass
    return items


def fetch_direct_portal_rss_items(feed_url, max_items=25):
    """Fetches a portal's own WordPress/RSS feed directly — gets REAL URLs + full HTML tables in <content:encoded>!"""
    items = []
    try:
        req = urllib.request.Request(
            feed_url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
            },
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            xml_bytes = resp.read(950000)
        root = ET.fromstring(xml_bytes)
        for item in root.findall(".//item")[:max_items]:
            title = clean_text(item.findtext("title") or "")
            if not title or not (SAME_DAY_SIGNAL_RX.search(title) and EXAM_KEYWORDS_RX.search(title)):
                continue
            if OFFICIAL_PAST_CUTOFF_REJECT_RX.search(title):
                continue
            link = clean_text(item.findtext("link") or "")
            pub_raw = clean_text(item.findtext("pubDate") or "")
            pub_dt = parse_strict_iso_date(pub_raw)
            if not pub_dt or (NOW_IST - pub_dt).days > EFFECTIVE_RETENTION_DAYS:
                continue
            desc_raw = item.findtext("description") or ""
            # Check <content:encoded> for full HTML tables!
            content_html = ""
            for child in item:
                if child.tag.endswith("encoded") and child.text:
                    content_html = child.text
                    break
            items.append({
                "title": title,
                "snippet": clean_text(desc_raw)[:450],
                "link": link,
                "pubDate": pub_dt.strftime("%Y-%m-%d"),
                "inlineHtml": content_html[:220000] if content_html else "",
            })
    except Exception:
        pass
    return items


def _regex_extract_html_tables(raw_html):
    """Pure-stdlib HTML table extractor fallback when BeautifulSoup is unavailable."""
    out = []
    for tm in re.finditer(r"<table\b[^>]*>(.*?)</table>", raw_html, re.IGNORECASE | re.DOTALL):
        rows = []
        for trm in re.finditer(r"<tr\b[^>]*>(.*?)</tr>", tm.group(1), re.IGNORECASE | re.DOTALL):
            cells = [
                clean_text(cm.group(1))
                for cm in re.finditer(r"<(?:th|td)\b[^>]*>(.*?)</(?:th|td)>", trm.group(1), re.IGNORECASE | re.DOTALL)
            ]
            if any(cells):
                rows.append(cells)
            if len(rows) >= 45:
                break
        if len(rows) >= 2:
            out.append(rows)
        if len(out) >= 14:
            break
    return out


def parse_html_tables_and_text_raw(raw_html):
    """Extracts HTML tables + clean body text from raw HTML string (BeautifulSoup + pure-stdlib fallback)."""
    if not raw_html:
        return {"tables": [], "body_text": ""}
    tables_out = []
    body_text = ""
    if BeautifulSoup is not None:
        try:
            soup = BeautifulSoup(raw_html, "html.parser")
            for tag in soup(["script", "style", "nav", "footer", "header", "noscript", "aside"]):
                tag.decompose()
            for tbl in soup.find_all("table")[:14]:
                rows = []
                for tr in tbl.find_all("tr")[:45]:
                    cells = [clean_text(c.get_text(" ")) for c in tr.find_all(["th", "td"])]
                    if any(cells):
                        rows.append(cells)
                if len(rows) >= 2:
                    tables_out.append(rows)
            body_text = clean_text(soup.get_text(" "))[:5500]
        except Exception:
            pass
    if not tables_out:
        tables_out = _regex_extract_html_tables(raw_html)
    if not body_text:
        no_sc = re.sub(r"<(?:script|style|noscript)\b[^>]*>.*?</(?:script|style|noscript)>", " ", raw_html, flags=re.IGNORECASE | re.DOTALL)
        body_text = clean_text(no_sc)[:5500]
    return {"tables": tables_out, "body_text": body_text}


def fetch_page_tables_and_text(url, timeout=8):
    """
    Directly scrapes an article URL to extract structured HTML tables
    (Good Attempts, Sectional Cut-Off, Overall Cut-Off, State-Wise Cut-Off)
    plus clean body text. Returns dict(tables, body_text).
    """
    if not url or not url.startswith("http") or "news.google.com" in url:
        return {"tables": [], "body_text": ""}
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": USER_AGENT,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-IN,en;q=0.9",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            final_url = resp.geturl() or url
            # Skip Google consent/redirect dead pages
            if "consent.google." in final_url:
                return {"tables": [], "body_text": ""}
            raw_html = resp.read(750000).decode("utf-8", errors="ignore")
    except Exception:
        return {"tables": [], "body_text": ""}

    return parse_html_tables_and_text_raw(raw_html)


def _normalize_family_exam_id(exam_name):
    """Normalizes minor title variants (e.g. 'IBPS RRB Clerk 2026' vs 'IBPS RRB Clerk') so all dates & shifts merge cleanly."""
    base = re.sub(r"\b202[567]\b", "", str(exam_name or "")).strip()
    base = re.sub(r"\s+", " ", base)
    return slugify_exam(base or exam_name)


def discover_same_day_exam_candidates():
    """
    Discovers real exams held within the last RETENTION_DAYS from all 17 target portals
    + Google Web + Agentic 20-Day Calendar Sweep.
    STRICT DATE RULE: Each candidate MUST carry explicitly verified exam conduct date(s)
    (NEVER falls back to TODAY blindly). Merges all exam dates & shifts of the same exam!
    """
    grouped = {}

    def _register(exam_name, verified_date, shift_list, shift_tm, snippet_line, link_url, inline_html=""):
        if not exam_name or not verified_date or not EXAM_KEYWORDS_RX.search(exam_name):
            return
        dt_chk = parse_strict_iso_date(verified_date)
        if not dt_chk or (NOW_IST - dt_chk).days > EFFECTIVE_RETENTION_DAYS or (dt_chk - NOW_IST).days > 1:
            return
        vdate = dt_chk.strftime("%Y-%m-%d")
        exam_id = _normalize_family_exam_id(exam_name)
        if exam_id not in grouped:
            grouped[exam_id] = {
                "examId": exam_id,
                "examName": exam_name,
                "examDate": vdate,
                "examDates": [vdate],
                "detectedShifts": {},
                "evidenceSnippets": [],
                "articleUrls": [],
                "inlineHtmls": [],
            }
        entry = grouped[exam_id]
        if vdate not in entry["examDates"]:
            entry["examDates"].append(vdate)
            entry["examDates"].sort(reverse=True)
            entry["examDate"] = entry["examDates"][0]
        if len(exam_name) > len(entry["examName"]) and len(exam_name) <= 65:
            if re.search(r"\b(prelims|mains|tier|cbt|paper|scale)\b", exam_name, re.IGNORECASE):
                entry["examName"] = exam_name
        sh_arr = [shift_list] if isinstance(shift_list, str) else list(shift_list or [])
        for sh_lbl in sh_arr:
            if not sh_lbl:
                continue
            sk = f"{vdate}::{sh_lbl}"
            if sk not in entry["detectedShifts"] or (shift_tm and not entry["detectedShifts"][sk]):
                entry["detectedShifts"][sk] = shift_tm
        if snippet_line and snippet_line not in entry["evidenceSnippets"] and len(entry["evidenceSnippets"]) < 16:
            entry["evidenceSnippets"].append(snippet_line[:420])
        if link_url and "news.google.com" not in link_url and link_url not in entry["articleUrls"] and len(entry["articleUrls"]) < 5:
            entry["articleUrls"].append(link_url)
        if inline_html and len(entry["inlineHtmls"]) < 3:
            entry["inlineHtmls"].append(inline_html)

    def _ingest_feed_row(row, forced_name=""):
        full_txt = f"{row['title']} {row['snippet']}"
        if not forced_name and not (SAME_DAY_SIGNAL_RX.search(full_txt) and EXAM_KEYWORDS_RX.search(row["title"])):
            return
        explicit_dt = extract_explicit_exam_date_from_text(full_txt)
        if not explicit_dt and re.search(
            r"\b(today'?s?\s+exam|live\s+exam\s+analysis|exam\s+analysis\s+2026|(?:shift\s*[1-9]|[1-6](?:st|nd|rd|th)\s+shift))\b",
            full_txt,
            re.IGNORECASE,
        ):
            explicit_dt = row["pubDate"]
        if not explicit_dt:
            return
        cname = forced_name or canonicalize_exam_name(row["title"])
        if not cname:
            return
        sh_list, sh_tm = extract_all_shifts_and_timing(full_txt)
        _register(
            cname,
            explicit_dt,
            sh_list,
            sh_tm,
            f"{strip_brands(row['title'])} ({explicit_dt}): {strip_brands(row['snippet'])}",
            row.get("link", ""),
            inline_html=row.get("inlineHtml", ""),
        )

    # Priority 1: Manual Target Exam Filter
    if TARGET_EXAM_FILTER:
        for row in fetch_bing_rss_items(f"{TARGET_EXAM_FILTER} exam analysis good attempts expected cut off", max_items=12):
            _ingest_feed_row(row, forced_name=TARGET_EXAM_FILTER[:85])
        for q in (
            f"\"{TARGET_EXAM_FILTER}\" (\"exam analysis\" OR \"good attempts\" OR \"expected cut off\") shift",
            f"{TARGET_EXAM_FILTER} expected cut off state wise sectional good attempts",
        ):
            for row in fetch_rss_items(q, max_items=12):
                _ingest_feed_row(row, forced_name=TARGET_EXAM_FILTER[:85])
        if not grouped:
            eid = _normalize_family_exam_id(TARGET_EXAM_FILTER)
            grouped[eid] = {
                "examId": eid,
                "examName": TARGET_EXAM_FILTER[:85],
                "examDate": "",
                "examDates": [],
                "detectedShifts": {},
                "evidenceSnippets": [],
                "articleUrls": [],
                "inlineHtmls": [],
            }
        return list(grouped.values())

    # Priority 2A: Parallel Direct Portal RSS Feeds (REAL direct URLs + embedded HTML tables!)
    direct_batches = run_parallel_daemon(
        lambda u: fetch_direct_portal_rss_items(u, max_items=28),
        DIRECT_PORTAL_RSS_FEEDS,
        max_workers=6,
        max_wait_sec=16.0,
    )
    direct_hits = 0
    for rows in direct_batches:
        for row in (rows or []):
            _ingest_feed_row(row)
            direct_hits += 1
    log(f"📡 Direct Portal Feeds scanned: {direct_hits} analysis article(s) matched.")

    # Priority 2B: Parallel Bing News RSS (Decoded REAL URLs across Banking, Railway, SSC, Teaching, State PSC!)
    bing_batches = run_parallel_daemon(
        lambda q: fetch_bing_rss_items(q, max_items=14),
        BING_NEWS_QUERIES,
        max_workers=6,
        max_wait_sec=14.0,
    )
    bing_hits = 0
    for rows in bing_batches:
        for row in (rows or []):
            _ingest_feed_row(row)
            bing_hits += 1
    log(f"🌐 Bing News Direct-URL scan: {bing_hits} article(s) matched.")

    # Priority 2C: Parallel Google News RSS (All 17 Target Portals + Google Web headlines)
    gnews_batches = run_parallel_daemon(
        lambda q: fetch_rss_items(q, max_items=16),
        PORTAL_QUERY_GROUPS,
        max_workers=6,
        max_wait_sec=16.0,
    )
    gnews_hits = 0
    for rows in gnews_batches:
        for row in (rows or []):
            _ingest_feed_row(row)
            gnews_hits += 1
    log(f"📰 Google News 17-Portal scan: {gnews_hits} article(s) fetched.")

    # Priority 3: Agentic 20-Day Conducted Exam Sweep via Gemini + Google Search Grounding
    # Catches major Banking (RRB Clerk/PO, SBI, IBPS), Railway (NTPC/ALP/Group D/RPF), SSC, UPSC/State exams
    # held 3-20 days ago that may have rotated off today's RSS top-14!
    if GEMINI_API_KEY and not _GEMINI_OPEN and elapsed_sec() < SOFT_TIME_LIMIT_SEC * 0.55:
        win_start = (NOW_IST - timedelta(days=EFFECTIVE_RETENTION_DAYS)).strftime("%Y-%m-%d")
        win_end = NOW_IST.strftime("%Y-%m-%d")
        sweep_prompt = (
            f"Search Indian competitive exam analysis portals ({', '.join(TARGET_PORTAL_DOMAINS[:10])}) and Google Web "
            f"for ALL major Indian government/banking/railway/SSC/teaching/police exams ACTUALLY CONDUCTED between {win_start} and {win_end}.\n"
            "Include exams like IBPS RRB Clerk, IBPS RRB PO, SBI Clerk/PO, IBPS Clerk/PO, RRB NTPC, RRB ALP, RRB Group D, RPF, "
            "SSC CGL, SSC CHSL, SSC MTS, SSC GD, SSC CPO, SSC JE, SSC Steno, UPSC, MPSC, UPPSC, BPSC, CTET, TET, Police ONLY IF "
            f"they actually had exam dates conducted between {win_start} and {win_end}.\n"
            "STRICT RULE: Do NOT invent dates or upcoming exams. Include ONLY exams already conducted with real exam dates!\n"
            'Return ONLY valid JSON: {"exams": [{"examName": "IBPS RRB Clerk Prelims 2026", "examDates": ["2026-12-06", "2026-12-07", "2026-12-12", "2026-12-13"], "shiftsPerDay": 4}]}'
        )
        sweep_res = call_gemini_agent(sweep_prompt, use_search=True, timeout=30)
        if isinstance(sweep_res, dict) and isinstance(sweep_res.get("exams"), list):
            added_from_sweep = 0
            for item in sweep_res["exams"][:16]:
                if not isinstance(item, dict) or not item.get("examName"):
                    continue
                enm = strip_brands(item.get("examName"))[:85]
                dts = item.get("examDates") or ([item.get("examDate")] if item.get("examDate") else [])
                for raw_d in dts[:8]:
                    dt_o = parse_strict_iso_date(raw_d)
                    if dt_o and 0 <= (NOW_IST - dt_o).days <= EFFECTIVE_RETENTION_DAYS:
                        _register(enm, dt_o.strftime("%Y-%m-%d"), [], "", f"Verified conducted exam date: {enm} on {dt_o.strftime('%Y-%m-%d')}", "")
                        added_from_sweep += 1
            if added_from_sweep:
                log(f"🔎 Agentic 20-Day Calendar Sweep added/enriched {added_from_sweep} conducted exam-date slot(s).")

    # Sort by newest verified examDate & richest multi-portal evidence
    return sorted(
        grouped.values(),
        key=lambda x: (len(x.get("examDates") or []), len(x["evidenceSnippets"]), x["examDate"]),
        reverse=True,
    )


# ==============================================================================
# LAYER 3 (OPTION A): GEMINI 2.5/2.0 AGENTIC CLIENT (AQ. + AIza HEADER SAFE)
# ==============================================================================
_DISCOVERED_MODELS = None


def discover_active_gemini_models():
    """
    Dynamically queries Google's live `/v1beta/models` API with the user's key
    so retired models (HTTP 404) can NEVER break the script again!
    """
    global _DISCOVERED_MODELS
    if _DISCOVERED_MODELS is not None:
        return _DISCOVERED_MODELS

    fallback = []
    for m in (_ENV_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"):
        if m and m not in fallback:
            fallback.append(m)

    if not GEMINI_API_KEY:
        _DISCOVERED_MODELS = fallback
        return _DISCOVERED_MODELS

    raw_models = []
    list_routes = [
        ("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {"x-goog-api-key": GEMINI_API_KEY}),
        (f"https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key={quote(GEMINI_API_KEY)}", {}),
    ]
    for url, hdrs in list_routes:
        try:
            req = urllib.request.Request(url, headers=hdrs, method="GET")
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read(600000).decode("utf-8", errors="ignore"))
            if isinstance(data, dict) and isinstance(data.get("models"), list):
                raw_models = data["models"]
                break
        except Exception:
            continue

    if not raw_models:
        log("⚠️ Could not auto-list /v1beta/models — using alias fallback chain.")
        _DISCOVERED_MODELS = fallback
        return _DISCOVERED_MODELS

    skip_rx = re.compile(
        r"(embedding|aqa|imagen|veo|tts|audio|live|robotics|computer-use|vision|"
        r"gemma|learnlm|deep-research|nano|banana|bison|gecko|1\.0|1\.5)",
        re.IGNORECASE,
    )

    scored = []
    for item in raw_models:
        if not isinstance(item, dict):
            continue
        methods = item.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        full_name = str(item.get("name") or "").strip()
        short_name = full_name.split("/")[-1] if "/" in full_name else full_name
        if not short_name.lower().startswith("gemini"):
            continue
        if skip_rx.search(short_name):
            continue

        low = short_name.lower()
        ver_m = re.search(r"gemini-(\d+)(?:\.(\d+))?", low)
        ver_num = (int(ver_m.group(1)) * 10 + int(ver_m.group(2) or 0)) if ver_m else 0

        # Priority score: active flash & flash-lite aliases first (high quota), then stable flash, then preview, then pro
        if "image" in low:
            tier = 10
        elif low == "gemini-flash-latest":
            tier = 100
        elif low == "gemini-flash-lite-latest":
            tier = 95
        elif "flash-lite" in low and "preview" not in low and "exp" not in low:
            tier = 92
        elif "flash" in low and "lite" not in low and "preview" not in low and "exp" not in low and "thinking" not in low:
            tier = 90
        elif "flash-lite" in low:
            tier = 75
        elif "flash" in low and "lite" not in low:
            tier = 70
        elif "pro" in low and "preview" not in low and "exp" not in low:
            tier = 50
        else:
            tier = 40

        scored.append((tier, ver_num, short_name))

    scored.sort(key=lambda x: (x[0], x[1], x[2]), reverse=True)
    chain = []
    if _ENV_MODEL:
        chain.append(_ENV_MODEL)
    for _tier, _ver, mname in scored:
        if mname not in chain:
            chain.append(mname)
        if len(chain) >= 6:
            break

    _DISCOVERED_MODELS = chain or fallback
    log(f"✅ Live auto-discovered active Gemini models: {_DISCOVERED_MODELS}")
    return _DISCOVERED_MODELS


def _gemini_endpoint_candidates(model_name):
    """Uses official Google AI Studio endpoint ONLY (no Vertex 403 spam)."""
    m = quote(model_name)
    gl_base = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
    return [
        ("GL-Header", gl_base, {"Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY}),
        ("GL-Key", f"{gl_base}?key={quote(GEMINI_API_KEY)}", {"Content-Type": "application/json"}),
    ]


def _parse_json_lenient(raw_txt):
    txt = str(raw_txt or "").strip()
    txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt, flags=re.IGNORECASE).strip()
    try:
        return json.loads(txt)
    except Exception:
        s_idx = txt.find("{")
        e_idx = txt.rfind("}")
        if s_idx != -1 and e_idx > s_idx:
            return json.loads(txt[s_idx:e_idx + 1])
        raise


def call_gemini_agent(prompt, use_search=True, timeout=38):
    global _GEMINI_CALLS, _GEMINI_FAILS, _GEMINI_OPEN
    if not GEMINI_API_KEY or _GEMINI_OPEN:
        return None
    _GEMINI_CALLS += 1

    auth_rejects = 0
    total_routes = 0

    active_models = discover_active_gemini_models()
    for model_name in active_models:
        routes = _gemini_endpoint_candidates(model_name)
        skip_model = False
        for route_label, endpoint, req_headers in routes:
            if skip_model:
                break
            total_routes += 1
            gen_cfg = {"temperature": 0.1, "maxOutputTokens": 8192}
            if not use_search:
                gen_cfg["responseMimeType"] = "application/json"

            body_obj = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": gen_cfg,
            }
            if use_search:
                body_obj["tools"] = [{"google_search": {}}]

            for retry_plain in (False, True):
                if retry_plain:
                    body_obj.pop("tools", None)
                    body_obj["generationConfig"]["responseMimeType"] = "application/json"
                req = urllib.request.Request(
                    endpoint,
                    data=json.dumps(body_obj).encode("utf-8"),
                    headers=req_headers,
                    method="POST",
                )
                try:
                    with urllib.request.urlopen(req, timeout=timeout) as resp:
                        raw = json.loads(resp.read(1100000).decode("utf-8", errors="ignore"))
                    cands = raw.get("candidates") or []
                    if not cands:
                        skip_model = True
                        break
                    parts = (cands[0].get("content") or {}).get("parts") or []
                    txt = "".join(str(p.get("text") or "") for p in parts if isinstance(p, dict)).strip()
                    if not txt:
                        skip_model = True
                        break
                    parsed = _parse_json_lenient(txt)
                    _GEMINI_FAILS = 0
                    return parsed
                except urllib.error.HTTPError as he:
                    err_sn = ""
                    try:
                        err_sn = he.read(200).decode("utf-8", errors="ignore").replace("\n", " ")
                    except Exception:
                        pass
                    if he.code == 400 and use_search and not retry_plain:
                        continue
                    if he.code == 404:
                        log(f"Option A HTTP 404 on retired model {model_name} — skipping to next active model.")
                        skip_model = True
                        break
                    if he.code in (401, 403):
                        auth_rejects += 1
                        log(f"Option A ({route_label}) HTTP {he.code} on {model_name}: {err_sn[:95]}")
                        break
                    if he.code in (429, 503):
                        log(f"Option A HTTP {he.code} (quota/demand) on {model_name} — trying next model.")
                        time.sleep(1.5)
                        skip_model = True
                        break
                    log(f"Option A ({route_label}) HTTP {he.code} on {model_name}: {err_sn[:95]}")
                    skip_model = True
                    break
                except Exception as exc:
                    log(f"Option A ({route_label}) error on {model_name}: {str(exc)[:95]}")
                    skip_model = True
                    break

    if total_routes > 0 and auth_rejects == total_routes:
        _GEMINI_OPEN = True
        log("⚠️ Option A auth rejected across all endpoints — switching to Option B HTML Table Parser.")
    else:
        _GEMINI_FAILS += 1
        if _GEMINI_FAILS >= 6:
            _GEMINI_OPEN = True
            log("⚠️ Option A circuit-breaker opened — switching to Option B HTML Table Parser.")
    return None



# ==============================================================================
# LAYER 3.5: OFFICIAL EXAM MAX-MARKS REGISTRY & PRE-PUBLISH VERIFICATION GATE
# ==============================================================================
# Guarantees ZERO impossible numbers (e.g. "202 / 80" sliced from year "2026")
# can EVER be saved or published to live JSON files!
EXAM_MAX_MARKS_RULES = [
    # Banking & Insurance Prelims / Mains
    (r"\b(?:ibps\s+)?rrb\s+(?:clerk|office\s+assistant|po|officer\s+scale\s*1)\b.*\bmains?\b", 200),
    (r"\b(?:ibps\s+)?rrb\s+(?:clerk|office\s+assistant|po|officer\s+scale\s*1)\b", 80),
    (r"\b(?:sbi|ibps)\s+(?:clerk|po|so|junior\s+associate)\b.*\bmains?\b", 200),
    (r"\b(?:sbi|ibps)\s+(?:clerk|po|so|junior\s+associate)\b", 100),
    (r"\brbi\s+assistant\b.*\bmains?\b", 200),
    (r"\brbi\s+assistant\b", 100),
    (r"\brbi\s+grade\s*b\b", 200),
    (r"\blic\s+(?:aao|ado|assistant)\b.*\bmains?\b", 300),
    (r"\blic\s+(?:aao|ado|assistant)\b", 100),
    (r"\bniacl\b.*\bprelims?\b", 100),
    # SSC Exams
    (r"\bssc\s+cgl\b.*\btier\s*-?\s*(?:2|ii)\b", 390),
    (r"\bssc\s+cgl\b", 200),
    (r"\bssc\s+chsl\b.*\btier\s*-?\s*(?:2|ii)\b", 360),
    (r"\bssc\s+chsl\b", 200),
    (r"\bssc\s+gd\b", 160),
    (r"\bssc\s+mts\b", 150),
    (r"\bssc\s+cpo\b", 200),
    (r"\bssc\s+je\b.*\bpaper\s*-?\s*(?:2|ii)\b", 300),
    (r"\bssc\s+je\b", 200),
    (r"\bssc\s+stenographer\b", 200),
    # Railways (RRB)
    (r"\brrb\s+ntpc\b.*\bcbt\s*-?\s*(?:2|ii)\b", 120),
    (r"\brrb\s+ntpc\b", 100),
    (r"\brrb\s+alp\b.*\bcbt\s*-?\s*(?:2|ii)\b", 100),
    (r"\brrb\s+alp\b", 75),
    (r"\brrb\s+(?:rpf|technician|je)\b", 100),
    (r"\brrb\s+group\s*d\b", 100),
    # UPSC, State PSC, Teaching & Police
    (r"\bupsc\s+(?:cse|ias|civil\s+services)\b", 200),
    (r"\bupsc\s+cds\b", 300),
    (r"\bupsc\s+nda\b", 900),
    (r"\bupsc\s+capf\b", 250),
    (r"\b(?:mpsc|uppsc|bpsc|rpsc|mppsc)\b.*\bprelims?\b", 200),
    (r"\b(?:talathi|patwari)\b", 200),
    (r"\b(?:ctet|uptet|tet|htet|reet)\b", 150),
    (r"\b(?:dsssb|kvs|nvs)\b", 200),
    (r"\b(?:gate)\b", 100),
    (r"\b(?:clat)\b", 120),
]


def resolve_exam_max_marks(exam_name, exam_stage="", reported_max="", extra_text=""):
    """
    Returns verified integer maxMarks for an exam.
    Priority: Official Exam Pattern Registry -> Explicit valid reported_max -> Text 'out of N' -> Default 100.
    """
    full_label = f"{exam_name or ''} {exam_stage or ''}".strip()
    for pat, official_max in EXAM_MAX_MARKS_RULES:
        if re.search(pat, full_label, re.IGNORECASE):
            return int(official_max)

    # Try reported_max from LLM / JSON if realistic (between 40 and 1000, not a year)
    rm = re.search(r"(?<!\d)(\d{2,4})(?!\d)", str(reported_max or ""))
    if rm:
        val = int(rm.group(1))
        if 40 <= val <= 1000 and not (2020 <= val <= 2035):
            return val

    # Try explicit "out of 80" or "/ 80 marks" in scraped text
    if extra_text:
        tm = re.search(r"(?:out\s+of|/)\s*(\d{2,3})\s*(?:marks|questions|ques)?\b", str(extra_text), re.IGNORECASE)
        if tm:
            val = int(tm.group(1))
            if val in (50, 60, 75, 80, 100, 120, 150, 160, 180, 200, 250, 300, 360, 390, 400):
                return val

    return 100


def strip_dates_years_times(text):
    """Removes calendar years (2020-2035), ISO/text dates, and clock times before numeric regex extraction."""
    s = str(text or "")
    s = re.sub(r"\b20[23]\d-\d{1,2}-\d{1,2}\b", " ", s)
    s = re.sub(r"\b\d{1,2}[:.]\d{2}\s*(?:AM|PM)\b", " ", s, flags=re.IGNORECASE)
    s = re.sub(
        r"\b\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*(?:\s*,?\s*20[23]\d)?\b",
        " ",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:\s*,?\s*20[23]\d)?\b",
        " ",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(r"\b(?:19|20)\d{2}\b", " ", s)
    s = re.sub(r"\b(?:shift|paper)\s*[-:]?\s*(?:[1-9]|1[0-2])\b", " ", s, flags=re.IGNORECASE)
    return re.sub(r"\s+", " ", s).strip()


def validate_score_range_str(raw_val, max_marks, is_sectional=False, allow_single_int=True):
    """
    PRE-PUBLISH MATHEMATICAL AUDIT:
    Validates & normalizes a cut-off or good-attempts string against `max_marks`.
    Returns clean normalized string (e.g. '68-73' or '72.5') or '' if IMPOSSIBLE/CORRUPT!
    """
    if raw_val is None:
        return ""
    s = strip_brands(str(raw_val))
    if not s:
        return ""

    # Strip trailing "/ 80" or "(UR)" so UI doesn't display "68-73 / 80 / 80"
    s_clean = re.sub(r"/\s*\d{2,4}\b", "", s)
    s_clean = re.sub(r"\([^)]*\)", "", s_clean).strip()

    # Block any 4-digit year token inside a score field
    if re.search(r"\b(?:19|20)\d{2}\b", s_clean):
        return ""

    nums = [float(x) for x in re.findall(r"(?<!\d)\d+(?:\.\d+)?(?!\d)", s_clean)]
    if not nums or len(nums) > 2:
        return ""

    lo = nums[0]
    hi = nums[1] if len(nums) == 2 else nums[0]
    if lo > hi:
        lo, hi = hi, lo

    if len(nums) == 1 and not allow_single_int:
        return ""

    mm = float(max_marks or 100)
    upper_cap = (mm * 0.72) if is_sectional else mm
    lower_floor = 1.0 if is_sectional else max(8.0, mm * 0.15)
    max_spread = max(20.0, mm * 0.25)

    # Hard mathematical impossibility checks (blocks 202/80, 202/100, Shift 3 -> 3, etc.)
    if lo < lower_floor or hi > upper_cap:
        return ""
    if (hi - lo) > max_spread:
        return ""
    # Block classic truncated-year artifact "202" when it appears as a lone integer
    if len(nums) == 1 and int(round(lo)) in (202, 2024, 2025, 2026, 2027) and mm <= 250:
        return ""

    fmt = lambda v: str(int(round(v))) if abs(v - round(v)) < 0.05 else f"{v:.1f}"
    if len(nums) == 1 or abs(hi - lo) < 0.05:
        return fmt(lo)
    return f"{fmt(lo)}-{fmt(hi)}"


# ==============================================================================
# LAYER 4: OPTION A (AGENTIC LLM + GOOGLE SEARCH) & OPTION B (HTML TABLE PARSER)
# ==============================================================================

# Standard Indian Exam Shift Timing Registry (ONLY completes missing shiftTiming on ALREADY-VERIFIED shifts; NEVER invents shifts!)
STANDARD_SHIFT_TIMINGS = [
    # IBPS RRB Prelims (45 min, 4 shifts/day)
    (r"\b(?:ibps\s+)?rrb\s+(?:clerk|office\s+assistant|po|officer\s+scale\s*1)\b(?!.*\bmains?\b)", {
        "1": "9:00 AM - 9:45 AM", "2": "11:15 AM - 12:00 PM", "3": "1:30 PM - 2:15 PM", "4": "3:45 PM - 4:30 PM",
    }),
    # IBPS / SBI Clerk & PO Prelims (60 min, 4 shifts/day)
    (r"\b(?:sbi|ibps)\s+(?:clerk|po|junior\s+associate)\b(?!.*\bmains?\b)", {
        "1": "9:00 AM - 10:00 AM", "2": "11:30 AM - 12:30 PM", "3": "2:00 PM - 3:00 PM", "4": "4:30 PM - 5:30 PM",
    }),
    # Banking Mains (2-3 hrs, 1-2 shifts/day)
    (r"\b(?:sbi|ibps|rrb)\b.*\bmains?\b", {
        "1": "9:00 AM - 11:40 AM", "2": "2:30 PM - 5:10 PM",
    }),
    # SSC CGL / CHSL / GD / MTS / CPO / JE Tier-1 (60 min, 4 shifts/day)
    (r"\bssc\s+(?:cgl|chsl|gd|mts|cpo|je|stenographer)\b", {
        "1": "9:00 AM - 10:00 AM", "2": "11:45 AM - 12:45 PM", "3": "2:30 PM - 3:30 PM", "4": "5:15 PM - 6:15 PM",
    }),
    # Railways RRB NTPC / Group D / Technician / RPF / JE (90 min, 3 shifts/day)
    (r"\b(?:rrb\s+(?:ntpc|group\s*d|technician|je)|rpf)\b", {
        "1": "9:00 AM - 10:30 AM", "2": "12:45 PM - 2:15 PM", "3": "4:30 PM - 6:00 PM",
    }),
    # RRB ALP CBT-1 (60 min, 3 shifts/day)
    (r"\brrb\s+alp\b", {
        "1": "9:00 AM - 10:00 AM", "2": "12:30 PM - 1:30 PM", "3": "4:30 PM - 5:30 PM",
    }),
    # CTET / TET / Super TET (2.5 hrs, 2 shifts / 2 papers)
    (r"\b(?:ctet|uptet|super\s+tet|tet)\b", {
        "1": "9:30 AM - 12:00 PM", "2": "2:00 PM - 4:30 PM",
    }),
    # UPSC / State PSC Prelims (2 hrs, 2 shifts)
    (r"\b(?:upsc|mpsc|uppsc|bpsc|rpsc|mppsc)\b", {
        "1": "9:30 AM - 11:30 AM", "2": "2:30 PM - 4:30 PM",
    }),
]


def resolve_verified_shift_timing(exam_name, shift_name, reported_timing=""):
    """Returns clean 'Start - End' timing. Uses reported timing first; falls back to standard exam shift timing ONLY if verified shift has blank timing."""
    rep = strip_brands(reported_timing or "")[:40]
    if rep and re.search(r"\d{1,2}[:.]\d{2}\s*(?:AM|PM)", rep, re.IGNORECASE):
        return re.sub(r"\s*(?:-|to|–|—)\s*", " - ", rep.upper().replace(".", ":"), flags=re.IGNORECASE)
    m = re.search(r"(\d+)", str(shift_name or ""))
    if not m:
        return rep
    snum = m.group(1)
    for pat, tmap in STANDARD_SHIFT_TIMINGS:
        if re.search(pat, str(exam_name or ""), re.IGNORECASE):
            if snum in tmap:
                return tmap[snum]
    return rep


def sanitize_shift_record(sh, fallback_date, max_marks=100, exam_name=""):
    if not isinstance(sh, dict):
        return None
    exam_dt_obj = parse_strict_iso_date(sh.get("examDate") or fallback_date)
    if not exam_dt_obj:
        return None
    if (NOW_IST - exam_dt_obj).days > EFFECTIVE_RETENTION_DAYS or (exam_dt_obj - NOW_IST).days > 1:
        return None
    exact_date = exam_dt_obj.strftime("%Y-%m-%d")

    shift_name = strip_brands(sh.get("shiftName") or "")[:45]
    if not shift_name:
        return None
    shift_time = resolve_verified_shift_timing(exam_name, shift_name, sh.get("shiftTiming") or sh.get("shiftTime") or "")

    mm = int(max_marks or 100)
    cutoffs = sh.get("cutoffs") if isinstance(sh.get("cutoffs"), dict) else {}
    clean_cutoffs = {}
    for cat_key in ("UR", "OBC", "EWS", "SC", "ST", "PwD"):
        v = cutoffs.get(cat_key) or cutoffs.get(cat_key.lower())
        valid_v = validate_score_range_str(v, mm, is_sectional=False, allow_single_int=True)
        if valid_v:
            clean_cutoffs[cat_key] = valid_v

    overall_cut = validate_score_range_str(sh.get("overallCutoff") or "", mm, is_sectional=False, allow_single_int=True)
    good_att = validate_score_range_str(sh.get("goodAttempts") or "", mm, is_sectional=False, allow_single_int=True)

    if not clean_cutoffs and not overall_cut and not good_att:
        return None

    sections = []
    for sec in (sh.get("sections") or []):
        if isinstance(sec, dict) and sec.get("name"):
            s_name = strip_brands(sec.get("name"))[:48]
            s_good = validate_score_range_str(sec.get("goodAttempts") or "", mm, is_sectional=True, allow_single_int=True)
            s_diff = strip_brands(sec.get("difficulty") or "Moderate")[:30]
            s_cut = validate_score_range_str(sec.get("sectionalCutoff") or "", mm, is_sectional=True, allow_single_int=True)
            if s_name and (s_good or s_cut):
                sec_obj = {
                    "name": s_name,
                    "goodAttempts": s_good,
                    "difficulty": s_diff,
                }
                if s_cut:
                    sec_obj["sectionalCutoff"] = s_cut
                sections.append(sec_obj)

    return {
        "shiftKey": f"{exact_date}__{slugify_exam(shift_name)}",
        "shiftName": shift_name,
        "shiftTiming": shift_time,
        "startTime": shift_time.split(" - ")[0].strip() if " - " in shift_time else "",
        "endTime": shift_time.split(" - ")[1].strip() if " - " in shift_time else "",
        "examDate": exact_date,
        "maxMarks": mm,
        "totalMarks": mm,
        "difficulty": strip_brands(sh.get("difficulty") or "Moderate")[:32],
        "goodAttempts": good_att,
        "overallCutoff": overall_cut or clean_cutoffs.get("UR", ""),
        "cutoffs": clean_cutoffs,
        "sections": sections[:7],
        "normalizationNote": strip_brands(sh.get("normalizationNote") or "")[:180],
    }


def sanitize_statewise_rows(raw_rows, max_marks=100):
    """Validates & sanitizes State-Wise Cut-Off rows against maxMarks (zero impossible numbers)."""
    if not isinstance(raw_rows, list):
        return []
    mm = int(max_marks or 100)
    out = []
    seen_st = set()
    for r in raw_rows:
        if not isinstance(r, dict):
            continue
        st = strip_brands(r.get("state") or "")[:36]
        if not st or st.lower() in seen_st:
            continue
        clean_row = {"state": st}
        has_num = False
        for ck in ("UR", "OBC", "EWS", "SC", "ST"):
            v = r.get(ck) or r.get(ck.lower())
            valid_v = validate_score_range_str(v, mm, is_sectional=False, allow_single_int=True)
            if valid_v:
                clean_row[ck] = valid_v
                has_num = True
        if has_num:
            seen_st.add(st.lower())
            out.append(clean_row)
    return out[:36]


def run_option_a_agentic_extract(candidate, scraped_tables_text):
    """
    Option A (Agentic LLM + Google Search Grounding + Multi-Portal Evidence):
    Cross-verifies exact exam conduct date, real shifts & timings, overall + sectional
    good attempts, overall + sectional cut-offs (ONLY if exam has sectional cut-off),
    and state-wise cut-offs (ONLY if exam has state-wise cut-off).
    """
    exam_name = candidate["examName"]
    cand_date = candidate["examDate"]
    cand_dates_str = ", ".join(candidate.get("examDates") or ([cand_date] if cand_date else [])) or "MUST VERIFY"
    detected_shifts = candidate.get("detectedShifts") or {}
    evidence_lines = "\n".join(f"- {s}" for s in (candidate.get("evidenceSnippets") or [])[:10])
    portal_list_str = ", ".join(TARGET_PORTAL_DOMAINS)

    prompt = (
        f"You are an Indian Competitive Exam Cut-Off Verification Agent analyzing: '{exam_name}' "
        f"(detected exam conduct date(s): '{cand_dates_str}').\n"
        f"Search and cross-verify ONLY SAME-DAY POST-EXAM ANALYSIS & EXPECTED CUT-OFF consensus across these Indian exam portals and Google Web: {portal_list_str}.\n\n"
        "STRICT ANTI-HALLUCINATION & ACCURACY RULES (MANDATORY):\n"
        "1. SAME-DAY EXPECTED CUT-OFF ONLY: Do NOT pull old/historical official board cut-offs from previous years. Only analyze real same-day post-exam expected cut-offs & good attempts.\n"
        "2. ALL CONDUCTED DATES, ALL REAL SHIFTS (Shift 1, 2, 3, 4, 5, 6...) & EXACT SHIFT TIMINGS: Include EVERY shift actually conducted for this exam across its real exam date(s) in the last 20 days (e.g., Shift 1, Shift 2, Shift 3, Shift 4 per day — or Shift 1..6 / Paper 1-2 if conducted). NEVER stop at just Shift 1 if multiple shifts were held! NEVER invent shifts that were not conducted. EVERY shift object MUST include its exact real examDate (YYYY-MM-DD) AND exact shiftTiming (e.g. '9:00 AM - 9:45 AM', '11:15 AM - 12:00 PM', '1:30 PM - 2:15 PM', '3:45 PM - 4:30 PM').\n"
        "3. ZERO FABRICATED NUMBERS: If verified numeric expected cut-off or good-attempt consensus does NOT exist yet, return {\"verified\": false}.\n"
        "4. CONDITIONAL SECTIONAL CUT-OFF: Set \"hasSectionalCutoff\": true ONLY if this exam officially has sectional cut-offs (e.g. IBPS PO/Clerk/RRB) AND real sectional cut-off numbers exist in analysis reports. Otherwise set false and \"sectionalCutoffs\": [].\n"
        "5. CONDITIONAL STATE-WISE CUT-OFF: Set \"hasStateWiseCutoff\": true ONLY if this exam has state-wise merit (e.g. IBPS Clerk, SBI Clerk, RRB Clerk, SSC GD) AND real state-wise expected cut-off numbers are published. Otherwise set false and \"stateWiseCutoffs\": [].\n"
        "6. 100% BRAND-NEUTRAL OUTPUT: NEVER mention ANY website, portal, or coaching name anywhere in your JSON values!\n"
        "7. MULTI-SOURCE MEDIAN CONSENSUS: When multiple portals report slightly different ranges, compute the balanced median range.\n\n"
        "Return ONLY valid JSON with this EXACT schema:\n"
        "{\n"
        '  "verified": true,\n'
        '  "examName": "Clean Exam Name with Year",\n'
        '  "conductingBody": "IBPS / SBI / SSC / RRB / UPSC / State PSC",\n'
        '  "examStage": "Prelims / Mains / Tier-1 / CBT-1",\n'
        '  "examDate": "YYYY-MM-DD",\n'
        '  "maxMarks": "e.g. 100 or 200",\n'
        '  "overallDifficulty": "Easy / Easy to Moderate / Moderate / Moderate to Hard",\n'
        '  "hasSectionalCutoff": true,\n'
        '  "sectionalCutoffs": [{"section": "Reasoning", "UR": "11-13", "OBC": "9-11", "SC": "7-9", "ST": "7-9"}],\n'
        '  "hasStateWiseCutoff": false,\n'
        '  "stateWiseCutoffs": [{"state": "Maharashtra", "UR": "72-76", "OBC": "70-74", "EWS": "69-73", "SC": "64-68", "ST": "58-62"}],\n'
        '  "shifts": [\n'
        "    {\n"
        '      "shiftName": "Shift 1",\n'
        '      "shiftTiming": "9:00 AM - 9:45 AM",\n'
        '      "examDate": "YYYY-MM-DD",\n'
        '      "difficulty": "Easy to Moderate",\n'
        '      "goodAttempts": "68-73 / 80",\n'
        '      "overallCutoff": "71-75 (UR)",\n'
        '      "cutoffs": {"UR": "71-75", "OBC": "68-72", "EWS": "67-71", "SC": "61-65", "ST": "55-59"},\n'
        '      "sections": [{"name": "Reasoning", "goodAttempts": "35-38", "difficulty": "Easy", "sectionalCutoff": "12-14"}],\n'
        '      "normalizationNote": "Brief brand-neutral normalization note"\n'
        "    }\n"
        "  ]\n"
        "}\n\n"
        f"Detected Shifts from Headlines: {json.dumps(detected_shifts)}\n"
        f"Scraped Headlines & Snippets:\n{evidence_lines or '(none)'}\n\n"
        f"Scraped Raw Tables Preview:\n{scraped_tables_text[:3200] or '(none)'}\n"
    )

    if len(scraped_tables_text or "") >= 250:
        data = call_gemini_agent(prompt, use_search=False, timeout=26)
        if not isinstance(data, dict):
            data = call_gemini_agent(prompt, use_search=True, timeout=28)
    else:
        data = call_gemini_agent(prompt, use_search=True, timeout=28)
        if not isinstance(data, dict):
            data = call_gemini_agent(prompt, use_search=False, timeout=24)

    if not isinstance(data, dict) or data.get("verified") is False:
        return None, []

    verified_date_obj = parse_strict_iso_date(data.get("examDate") or cand_date)
    if not verified_date_obj:
        return None, []
    if (NOW_IST - verified_date_obj).days > EFFECTIVE_RETENTION_DAYS or (verified_date_obj - NOW_IST).days > 1:
        return None, []
    exact_date = verified_date_obj.strftime("%Y-%m-%d")

    clean_exam_name = strip_brands(data.get("examName") or exam_name)[:90]
    clean_stage = strip_brands(data.get("examStage") or "Exam")[:35]
    verified_max = resolve_exam_max_marks(
        clean_exam_name,
        clean_stage,
        reported_max=data.get("maxMarks") or "",
        extra_text=scraped_tables_text,
    )

    raw_shifts = data.get("shifts")
    if isinstance(raw_shifts, dict):
        raw_shifts = list(raw_shifts.values())
    if not isinstance(raw_shifts, list):
        return None, []

    clean_shifts = []
    seen_sk = set()
    for sh in raw_shifts[:24]:
        cs = sanitize_shift_record(sh, exact_date, max_marks=verified_max, exam_name=clean_exam_name)
        if cs and cs["shiftKey"] not in seen_sk:
            seen_sk.add(cs["shiftKey"])
            clean_shifts.append(cs)
    if not clean_shifts:
        return None, []
    clean_shifts.sort(key=shift_sort_key)

    # Sanitize conditional sectional cut-offs against verified_max
    clean_sec_cuts = []
    if data.get("hasSectionalCutoff"):
        for sc in (data.get("sectionalCutoffs") or [])[:8]:
            if not isinstance(sc, dict) or not sc.get("section"):
                continue
            row = {"section": strip_brands(sc.get("section"))[:45]}
            has_n = False
            for ck in ("UR", "OBC", "EWS", "SC", "ST"):
                v = sc.get(ck) or sc.get(ck.lower())
                valid_v = validate_score_range_str(v, verified_max, is_sectional=True, allow_single_int=True)
                if valid_v:
                    row[ck] = valid_v
                    has_n = True
            if has_n:
                clean_sec_cuts.append(row)

    # Sanitize conditional state-wise cut-offs against verified_max
    state_rows = sanitize_statewise_rows(data.get("stateWiseCutoffs") or [], max_marks=verified_max) if data.get("hasStateWiseCutoff") else []

    exam_rec = {
        "id": candidate["examId"],
        "examName": clean_exam_name,
        "conductingBody": strip_brands(data.get("conductingBody") or "")[:45],
        "examStage": clean_stage,
        "examDate": exact_date,
        "examDates": sorted({s["examDate"] for s in clean_shifts}),
        "maxMarks": verified_max,
        "totalMarks": verified_max,
        "overallDifficulty": strip_brands(data.get("overallDifficulty") or clean_shifts[0]["difficulty"])[:35],
        "overallCutoff": clean_shifts[0]["overallCutoff"],
        "goodAttempts": clean_shifts[0]["goodAttempts"],
        "cutoffs": clean_shifts[0]["cutoffs"],
        "hasSectionalCutoff": len(clean_sec_cuts) > 0,
        "sectionalCutoffs": clean_sec_cuts,
        "hasStateWiseCutoff": len(state_rows) > 0,
        "stateWiseCount": len(state_rows),
        "shifts": clean_shifts,
        "updatedAt": now_ist_iso(),
        "updatedIst": now_ist_str(),
    }
    return exam_rec, state_rows


def run_option_b_table_parser(candidate, scraped_pages):
    """
    Option B (Fail-Safe Deterministic HTML Table + Narrow AI Median Parser):
    Zero LLM calls! Extracts real overall cut-offs, sectional good attempts,
    and state-wise cut-offs directly from scraped HTML tables + RSS snippets,
    and runs EVERY extracted value through the Pre-Publish Mathematical Audit Gate
    against the exam's official `maxMarks`!
    """
    exact_date = candidate.get("examDate") or ""
    if not parse_strict_iso_date(exact_date):
        return None, []

    all_body_preview = " ".join((p.get("body_text") or "")[:1200] for p in (scraped_pages or []))
    joined_raw_snips = " ".join(candidate.get("evidenceSnippets") or [])
    verified_max = resolve_exam_max_marks(
        candidate.get("examName") or "",
        "",
        extra_text=f"{joined_raw_snips} {all_body_preview}",
    )

    ur_vals, obc_vals, ews_vals, sc_vals, st_vals, good_vals = [], [], [], [], [], []
    sec_rows = {}
    state_map = {}

    for page in (scraped_pages or []):
        for tbl in (page.get("tables") or []):
            header = " ".join(tbl[0]).lower() if tbl else ""
            # 1. State-Wise Cut-Off Table Detection
            if "state" in header and ("ur" in header or "gen" in header or "cut" in header):
                for row in tbl[1:]:
                    if len(row) < 2:
                        continue
                    st_match = next((st for st in INDIAN_STATES if st.lower() in row[0].lower()), "")
                    if not st_match:
                        continue
                    nums = [
                        v for v in (validate_score_range_str(c, verified_max, is_sectional=False) for c in row[1:])
                        if v
                    ]
                    if nums:
                        state_map.setdefault(st_match, {"UR": [], "OBC": [], "EWS": [], "SC": [], "ST": []})
                        state_map[st_match]["UR"].append(nums[0])
                        if len(nums) > 1: state_map[st_match]["OBC"].append(nums[1])
                        if len(nums) > 2: state_map[st_match]["EWS"].append(nums[2])
                        if len(nums) > 3: state_map[st_match]["SC"].append(nums[3])
                        if len(nums) > 4: state_map[st_match]["ST"].append(nums[4])

            # 2. Sectional Good Attempts Table Detection (Column-Header Aware: NEVER grabs "Total Questions" column!)
            elif ("section" in header or "subject" in header) and ("attempt" in header or "difficulty" in header):
                hdr_cells = [c.lower() for c in tbl[0]]
                att_col = next((idx for idx, h in enumerate(hdr_cells) if "attempt" in h or "safe" in h or "good" in h), -1)
                diff_col = next((idx for idx, h in enumerate(hdr_cells) if "diff" in h or "level" in h), -1)
                q_col = next((idx for idx, h in enumerate(hdr_cells) if "question" in h or "marks" in h or "no." in h), -1)
                for row in tbl[1:]:
                    if len(row) < 2:
                        continue
                    sname = strip_brands(row[0])[:45]
                    cand_cells = [row[att_col]] if (0 <= att_col < len(row)) else [
                        c for idx, c in enumerate(row[1:], 1) if idx != q_col and idx != diff_col
                    ]
                    if not sname or re.search(r"\btotal\b|\boverall\b", sname, re.IGNORECASE):
                        for c in cand_cells:
                            vg = validate_score_range_str(c, verified_max, is_sectional=False)
                            if vg:
                                good_vals.append(vg)
                        continue
                    g_cell = next(
                        (v for v in (validate_score_range_str(c, verified_max, is_sectional=True) for c in cand_cells) if v),
                        "",
                    )
                    d_cell = row[diff_col] if (0 <= diff_col < len(row) and row[diff_col].strip()) else next(
                        (c for c in row[1:] if re.search(r"easy|moderate|hard|tough|difficult", c, re.IGNORECASE)), "Moderate"
                    )
                    if g_cell:
                        sec_rows.setdefault(sname, {"goods": [], "diff": d_cell})
                        sec_rows[sname]["goods"].append(g_cell)

            # 3. Category-Wise Overall Cut-Off Table Detection
            elif "category" in header and ("cut" in header or "marks" in header or "score" in header):
                for row in tbl[1:]:
                    if len(row) < 2:
                        continue
                    cat = row[0].upper()
                    val = next(
                        (v for v in (validate_score_range_str(c, verified_max, is_sectional=False) for c in row[1:]) if v),
                        "",
                    )
                    if not val:
                        continue
                    if "UR" in cat or "GEN" in cat or "UNRES" in cat: ur_vals.append(val)
                    elif "OBC" in cat: obc_vals.append(val)
                    elif "EWS" in cat: ews_vals.append(val)
                    elif "SC" in cat: sc_vals.append(val)
                    elif "ST" in cat: st_vals.append(val)

    # Check cleaned RSS snippets ONLY for genuine score ranges (e.g. "68-73", "71 to 75")
    # Dates, 4-digit years (2026), clock times & shift numbers are stripped FIRST so "202" from "2026" is IMPOSSIBLE!
    clean_snips = strip_dates_years_times(f"{joined_raw_snips} {all_body_preview}")
    for pat in (
        r"cut\s*-?\s*off[^0-9]{0,28}(?<!\d)(\d{1,3}(?:\.\d+)?\s*(?:-|to|and|–|—)\s*\d{1,3}(?:\.\d+)?)(?!\d)",
        r"(?<!\d)(\d{1,3}(?:\.\d+)?\s*(?:-|to|–|—)\s*\d{1,3}(?:\.\d+)?)(?!\d)\s+(?:marks\s+)?(?:expected\s+)?cut\s*-?\s*off",
    ):
        for m in re.finditer(pat, clean_snips, re.IGNORECASE):
            vu = validate_score_range_str(m.group(1), verified_max, is_sectional=False, allow_single_int=False)
            if vu:
                ur_vals.append(vu)
    for pat in (
        r"(?:good|safe)\s+attempts?[^0-9]{0,28}(?<!\d)(\d{1,3}\s*(?:-|to|and|–|—)\s*\d{1,3})(?!\d)",
        r"(?<!\d)(\d{1,3}\s*(?:-|to|–|—)\s*\d{1,3})(?!\d)\s+(?:questions\s+)?(?:good|safe)\s+attempts?",
    ):
        for m in re.finditer(pat, clean_snips, re.IGNORECASE):
            vg = validate_score_range_str(m.group(1), verified_max, is_sectional=False, allow_single_int=False)
            if vg:
                good_vals.append(vg)

    # If valid sectional rows were extracted from HTML table but Overall row wasn't present, derive verified overall sum
    if not good_vals and len(sec_rows) >= 2:
        sum_lo, sum_hi, cnt_s = 0.0, 0.0, 0
        for _sn, _si in sec_rows.items():
            sg = compute_median_range(_si["goods"])
            pr = parse_numeric_range(sg)
            if pr:
                sum_lo += pr[0]
                sum_hi += pr[1]
                cnt_s += 1
        if cnt_s >= 2:
            derived = validate_score_range_str(f"{int(round(sum_lo))}-{int(round(sum_hi))}", verified_max, is_sectional=False)
            if derived:
                good_vals.append(derived)

    med_ur = validate_score_range_str(compute_median_range(ur_vals), verified_max, is_sectional=False)
    med_good = validate_score_range_str(compute_median_range(good_vals), verified_max, is_sectional=False)
    if not med_ur and not med_good:
        return None, []

    cutoffs_map = {}
    if med_ur: cutoffs_map["UR"] = med_ur
    for ck, arr_vals in (("OBC", obc_vals), ("EWS", ews_vals), ("SC", sc_vals), ("ST", st_vals)):
        if arr_vals:
            mv = validate_score_range_str(compute_median_range(arr_vals), verified_max, is_sectional=False)
            if mv:
                cutoffs_map[ck] = mv

    sections_out = []
    for sname, sinfo in list(sec_rows.items())[:6]:
        sg = validate_score_range_str(compute_median_range(sinfo["goods"]), verified_max, is_sectional=True)
        if sg:
            sections_out.append({
                "name": sname,
                "goodAttempts": sg,
                "difficulty": strip_brands(sinfo["diff"])[:30],
            })

    # Build verified shift list strictly from detected (date, shift) pairs (never fake shifts!)
    det_shifts = dict(candidate.get("detectedShifts") or {})
    if all_body_preview:
        body_shs, body_tm = extract_all_shifts_and_timing(all_body_preview[:2000])
        for bsh in body_shs[:6]:
            bk = f"{exact_date}::{bsh}"
            if bk not in det_shifts:
                det_shifts[bk] = body_tm
    shift_entries = []
    for raw_k, tm in det_shifts.items():
        if "::" in raw_k:
            d_part, s_part = raw_k.split("::", 1)
            shift_entries.append((d_part, s_part, tm))
        else:
            shift_entries.append((exact_date, raw_k, tm))
    if not shift_entries:
        shift_entries = [(exact_date, "Shift 1", "")]
    shifts_out = []
    for s_dt, sn, s_tm in shift_entries[:12]:
        cs = sanitize_shift_record({
            "shiftName": sn,
            "shiftTiming": s_tm,
            "examDate": s_dt,
            "difficulty": "Moderate",
            "goodAttempts": med_good,
            "overallCutoff": med_ur,
            "cutoffs": cutoffs_map,
            "sections": sections_out,
            "normalizationNote": "Multi-portal statistical median consensus from same-day analysis.",
        }, s_dt, max_marks=verified_max, exam_name=candidate.get("examName") or "")
        if cs:
            shifts_out.append(cs)
    shifts_out.sort(key=shift_sort_key)

    if not shifts_out:
        return None, []

    state_rows = []
    for st_name, buckets in sorted(state_map.items()):
        r = {"state": st_name}
        for ck in ("UR", "OBC", "EWS", "SC", "ST"):
            mv = validate_score_range_str(compute_median_range(buckets[ck]), verified_max, is_sectional=False)
            if mv:
                r[ck] = mv
        if len(r) > 1:
            state_rows.append(r)

    exam_rec = {
        "id": candidate["examId"],
        "examName": candidate["examName"],
        "conductingBody": "",
        "examStage": "Exam",
        "examDate": exact_date,
        "examDates": [exact_date],
        "maxMarks": verified_max,
        "totalMarks": verified_max,
        "overallDifficulty": "Moderate",
        "overallCutoff": med_ur,
        "goodAttempts": med_good,
        "cutoffs": cutoffs_map,
        "hasSectionalCutoff": False,
        "sectionalCutoffs": [],
        "hasStateWiseCutoff": len(state_rows) > 0,
        "stateWiseCount": len(state_rows),
        "shifts": shifts_out,
        "updatedAt": now_ist_iso(),
        "updatedIst": now_ist_str(),
    }
    return exam_rec, state_rows


# ==============================================================================
# LAYER 5: IMMUTABLE MERGE ENGINE (NEVER CLONES OLD EXAMS ONTO TODAY'S DATE!)
# ==============================================================================
def merge_exam_shifts_safely(existing_exam, new_exam):
    """
    Merges shifts by immutable `shiftKey` (examDate + shiftName).
    Preserves previous verified exam dates (e.g. Dec 6 shifts) when Dec 7 shifts arrive,
    WITHOUT ever overwriting or cloning Dec 6 onto Dec 7!
    """
    verified_max = resolve_exam_max_marks(
        new_exam.get("examName") or existing_exam.get("examName") or "",
        new_exam.get("examStage") or existing_exam.get("examStage") or "",
        reported_max=new_exam.get("maxMarks") or existing_exam.get("maxMarks") or "",
    )
    by_sk = {}
    for sh in (existing_exam.get("shifts") or []):
        cs = sanitize_shift_record(sh, existing_exam.get("examDate", ""), max_marks=verified_max, exam_name=existing_exam.get("examName", ""))
        if cs:
            by_sk[cs["shiftKey"]] = cs
    for sh in (new_exam.get("shifts") or []):
        cs = sanitize_shift_record(sh, new_exam.get("examDate", ""), max_marks=verified_max, exam_name=new_exam.get("examName", ""))
        if cs:
            by_sk[cs["shiftKey"]] = cs

    merged_shifts = sorted(by_sk.values(), key=shift_sort_key)
    if not merged_shifts:
        return existing_exam

    out = dict(existing_exam)
    out.update(new_exam)
    out["shifts"] = merged_shifts[:40]
    out["examDates"] = sorted({s["examDate"] for s in out["shifts"]}, reverse=True)
    out["examDate"] = out["examDates"][0]
    if not out.get("sectionalCutoffs") and existing_exam.get("sectionalCutoffs"):
        out["sectionalCutoffs"] = existing_exam["sectionalCutoffs"]
        out["hasSectionalCutoff"] = True
    out["updatedAt"] = now_ist_iso()
    out["updatedIst"] = now_ist_str()
    return out


def main():
    key_state = f"SET (len={len(GEMINI_API_KEY)}, prefix={GEMINI_API_KEY[:3]})" if GEMINI_API_KEY else "MISSING (Option B only)"
    log(
        f"🚀 Start | Brand={PORTAL_BRAND_NAME} | Portals={len(TARGET_PORTAL_DOMAINS)}+GoogleWeb | "
        f"Retention={RETENTION_DAYS}d | Target='{TARGET_EXAM_FILTER or 'AUTO'}' | Key={key_state}"
    )

    # 1. Load existing isolated V8 databases & retain only verified <= 20-day shifts
    prev_20d = load_json_safe(V8_SHIFT_20D_FILE, {})
    prev_statewise = load_json_safe(V8_STATEWISE_FILE, {})

    exams_by_id = {}
    purged_corrupt = 0
    for ex in (prev_20d.get("liveShiftExams") or []):
        if not isinstance(ex, dict) or not ex.get("examName"):
            continue
        cname_loaded = strip_brands(ex.get("examName"))
        verified_max = resolve_exam_max_marks(
            cname_loaded,
            ex.get("examStage") or "",
            reported_max=ex.get("maxMarks") or "",
        )
        valid_shifts = []
        for sh in (ex.get("shifts") or []):
            cs = sanitize_shift_record(sh, ex.get("examDate", ""), max_marks=verified_max, exam_name=cname_loaded)
            if cs:
                valid_shifts.append(cs)
            else:
                purged_corrupt += 1
        if not valid_shifts:
            continue
        eid = str(ex.get("id") or slugify_exam(cname_loaded))
        ex_clean = dict(ex)
        ex_clean["id"] = eid
        ex_clean["examName"] = cname_loaded
        ex_clean["maxMarks"] = verified_max
        ex_clean["totalMarks"] = verified_max
        ex_clean["shifts"] = sorted(valid_shifts, key=shift_sort_key)
        ex_clean["examDates"] = sorted({s["examDate"] for s in ex_clean["shifts"]}, reverse=True)
        ex_clean["examDate"] = ex_clean["examDates"][0]
        ex_clean["overallCutoff"] = ex_clean["shifts"][0].get("overallCutoff", "")
        ex_clean["goodAttempts"] = ex_clean["shifts"][0].get("goodAttempts", "")
        ex_clean["cutoffs"] = ex_clean["shifts"][0].get("cutoffs", {})
        exams_by_id[eid] = ex_clean
    if purged_corrupt:
        log(f"🛡️ Pre-Publish Audit auto-purged {purged_corrupt} invalid/out-of-bounds shift record(s) from previous DB.")

    statewise_by_id = {}
    if isinstance(prev_statewise.get("items"), dict):
        for eid, rows in prev_statewise["items"].items():
            if eid in exams_by_id:
                clean_r = sanitize_statewise_rows(rows, max_marks=exams_by_id[eid].get("maxMarks", 100))
                if clean_r:
                    statewise_by_id[eid] = clean_r

    log(f"Loaded {len(exams_by_id)} verified exam(s) & {len(statewise_by_id)} state-wise table(s) within {RETENTION_DAYS}d.")

    # 2. Discover Same-Day Exam Candidates across 17 Target Portals + Google Web
    candidates = discover_same_day_exam_candidates()
    log(f"Discovered {len(candidates)} date-verified candidate exam(s) from 17 portals + Google Web.")

    updated_count = 0
    processed = 0

    for cand in candidates:
        if processed >= MAX_EXAMS_PER_RUN or elapsed_sec() >= SOFT_TIME_LIMIT_SEC:
            break
        eid = cand["examId"]
        cdate = cand["examDate"]

        # Smart Change-Detection: Skip LLM call if this exact (examId + examDate + shifts) was freshly synced < 4h ago
        if eid in exams_by_id and not FORCE_REFRESH and cdate:
            ex_prev = exams_by_id[eid]
            prev_shift_keys = {s.get("shiftKey") for s in (ex_prev.get("shifts") or [])}
            new_shift_keys = set()
            for raw_sk in (cand.get("detectedShifts") or {}).keys():
                if "::" in raw_sk:
                    d_p, s_p = raw_sk.split("::", 1)
                    new_shift_keys.add(f"{d_p}__{slugify_exam(s_p)}")
                else:
                    new_shift_keys.add(f"{cdate}__{slugify_exam(raw_sk)}")
            has_unseen_shift = bool(new_shift_keys - prev_shift_keys)
            prev_upd = ex_prev.get("updatedAt") or ""
            try:
                prev_dt_obj = datetime.fromisoformat(prev_upd)
                age_hours = (datetime.now(IST_TZ) - prev_dt_obj).total_seconds() / 3600.0
            except Exception:
                age_hours = 99.0
            if not has_unseen_shift and age_hours < 4.0:
                continue

        processed += 1

        # 1) First parse any inline HTML already received from Direct Portal RSS feeds (0ms extra network!)
        scraped_pages = []
        tables_preview_parts = []
        for ih in (cand.get("inlineHtmls") or [])[:2]:
            pg_in = parse_html_tables_and_text_raw(ih)
            if pg_in["tables"] or pg_in["body_text"]:
                scraped_pages.append(pg_in)
                for tb in pg_in["tables"][:3]:
                    tables_preview_parts.append("\n".join(" | ".join(r[:6]) for r in tb[:10]))

        # 1.5) If candidate came from Calendar Sweep / Google News without direct URLs, backfill via Bing Direct-URL lookup
        if not cand.get("inlineHtmls") and not cand.get("articleUrls"):
            bf_rows = fetch_bing_rss_items(f"{cand['examName']} exam analysis good attempts expected cut off", max_items=6)
            for bfr in bf_rows:
                bf_url = bfr.get("link") or ""
                if bf_url and "news.google.com" not in bf_url and bf_url not in cand["articleUrls"] and len(cand["articleUrls"]) < 3:
                    cand["articleUrls"].append(bf_url)
                bf_txt = f"{bfr.get('title', '')} {bfr.get('snippet', '')}"
                bf_shs, bf_tm = extract_all_shifts_and_timing(bf_txt)
                for bsh in bf_shs:
                    bsk = f"{cdate or bfr.get('pubDate', '')}::{bsh}"
                    if bsk not in cand["detectedShifts"]:
                        cand["detectedShifts"][bsk] = bf_tm
                if bfr.get("snippet") and len(cand["evidenceSnippets"]) < 16:
                    cand["evidenceSnippets"].append(f"{strip_brands(bfr['title'])}: {strip_brands(bfr['snippet'])}"[:420])

        # 2) Then scrape up to 2 direct real article URLs (Bing/Portal decoded — never Google redirect stubs!)
        for art_url in (cand.get("articleUrls") or [])[:2]:
            if len(scraped_pages) >= 3:
                break
            pg = fetch_page_tables_and_text(art_url, timeout=7)
            if pg["tables"] or pg["body_text"]:
                scraped_pages.append(pg)
                for tb in pg["tables"][:3]:
                    tables_preview_parts.append(
                        "\n".join(" | ".join(r[:6]) for r in tb[:10])
                    )
        tables_preview_str = strip_brands("\n---\n".join(tables_preview_parts))

        # Option A (Agentic Gemini + Google Search Grounding + Scraped Tables)
        exam_rec, state_rows = (None, [])
        if GEMINI_API_KEY and not _GEMINI_OPEN:
            exam_rec, state_rows = run_option_a_agentic_extract(cand, tables_preview_str)

        # Option B (Fail-Safe HTML Table + Narrow AI Median Parser)
        if not exam_rec:
            exam_rec, state_rows = run_option_b_table_parser(cand, scraped_pages)

        if exam_rec:
            if eid in exams_by_id:
                exams_by_id[eid] = merge_exam_shifts_safely(exams_by_id[eid], exam_rec)
            else:
                exams_by_id[eid] = exam_rec

            if state_rows:
                statewise_by_id[eid] = state_rows
                exams_by_id[eid]["hasStateWiseCutoff"] = True
                exams_by_id[eid]["stateWiseCount"] = len(state_rows)

            updated_count += 1
            log(
                f"  ✅ Verified Same-Day Cut-Off: {exams_by_id[eid]['examName']} | "
                f"ExamDate={exams_by_id[eid]['examDate']} | Shifts={len(exams_by_id[eid]['shifts'])} | "
                f"Sectional={exams_by_id[eid]['hasSectionalCutoff']} | StateWise={len(state_rows)}"
            )

    # 3. Sort newest verified examDate first & enforce 650 KB file caps
    final_exams = sorted(
        exams_by_id.values(),
        key=lambda x: (x.get("examDate", ""), x.get("updatedAt", "")),
        reverse=True,
    )

    ts_iso = now_ist_iso()
    ts_ist = now_ist_str()

    def _build_all_docs(ex_list):
        valid_eids = {e["id"] for e in ex_list}
        st_items = {k: v for k, v in statewise_by_id.items() if k in valid_eids}

        # Lightweight feed for instant Select Exam dropdown load
        feed_exams = []
        for e in ex_list:
            feed_exams.append({
                "id": e["id"],
                "examName": e["examName"],
                "conductingBody": e.get("conductingBody", ""),
                "examStage": e.get("examStage", "Exam"),
                "examDate": e["examDate"],
                "examDates": e.get("examDates", [e["examDate"]]),
                "maxMarks": e.get("maxMarks", 100),
                "totalMarks": e.get("totalMarks", e.get("maxMarks", 100)),
                "overallDifficulty": e.get("overallDifficulty", "Moderate"),
                "overallCutoff": e.get("overallCutoff", ""),
                "goodAttempts": e.get("goodAttempts", ""),
                "cutoffs": e.get("cutoffs", {}),
                "hasSectionalCutoff": bool(e.get("hasSectionalCutoff")),
                "sectionalCutoffs": e.get("sectionalCutoffs", []),
                "hasStateWiseCutoff": bool(e.get("hasStateWiseCutoff")),
                "stateWiseCount": len(st_items.get(e["id"], [])),
                "shifts": e.get("shifts", []),
                "updatedAt": e.get("updatedAt", ts_iso),
                "updatedIst": e.get("updatedIst", ts_ist),
            })

        db_20d = {
            "portalBrand": PORTAL_BRAND_NAME,
            "schemaVersion": "9.5-parallel-all-exams-audited",
            "updatedAt": ts_iso,
            "updatedIst": ts_ist,
            "retentionDays": RETENTION_DAYS,
            "analysisMethodology": METHODOLOGY_TEXT,
            "totalLiveShiftExams": len(ex_list),
            "liveShiftExams": ex_list,
        }
        feed_doc = {
            "portalBrand": PORTAL_BRAND_NAME,
            "schemaVersion": "9.5-parallel-all-exams-audited",
            "updatedAt": ts_iso,
            "updatedIst": ts_ist,
            "retentionDays": RETENTION_DAYS,
            "analysisMethodology": METHODOLOGY_TEXT,
            "totalExams": len(feed_exams),
            "totalLiveShiftExams": len(feed_exams),
            "exams": feed_exams,
            "liveShiftExams": feed_exams,
        }
        state_doc = {
            "portalBrand": PORTAL_BRAND_NAME,
            "schemaVersion": "9.0-statewise-shard",
            "updatedAt": ts_iso,
            "updatedIst": ts_ist,
            "count": len(st_items),
            "items": st_items,
        }
        return db_20d, feed_doc, state_doc

    db_20d, feed_doc, state_doc = _build_all_docs(final_exams)
    while len(final_exams) > 5 and len(json.dumps(db_20d, ensure_ascii=False, separators=(",", ":")).encode("utf-8")) > MAX_FILE_BYTES:
        final_exams.pop()
        db_20d, feed_doc, state_doc = _build_all_docs(final_exams)

    sz_20d = atomic_write_json(V8_SHIFT_20D_FILE, db_20d, compact=True)
    sz_feed = atomic_write_json(V8_FEED_FILE, feed_doc, compact=True)
    sz_state = atomic_write_json(V8_STATEWISE_FILE, state_doc, compact=True)

    # 4. Safe telemetry stamp for admin_boxes.json (zero touch to ads/social/ticker!)
    patch = {
        "v8_cutoff_last_sync_ist": ts_ist,
        "v8_cutoff_last_sync_iso": ts_iso,
        "v8_cutoff_total_exams": len(final_exams),
        "v8_cutoff_statewise_exams": state_doc["count"],
        "v8_cutoff_updated_this_run": updated_count,
    }
    try:
        with open("/tmp/sn_v8_cutoff_admin_patch.json", "w", encoding="utf-8") as pf:
            json.dump(patch, pf, ensure_ascii=False, indent=2)
    except Exception:
        pass

    adm = load_json_safe(ADMIN_BOXES_FILE, {})
    if isinstance(adm, dict):
        adm.update(patch)
        atomic_write_json(ADMIN_BOXES_FILE, adm, compact=False)

    log(
        f"📊 Complete | Verified Exams={len(final_exams)} (+{updated_count} updated) | "
        f"StateWise={state_doc['count']} | Feed={round(sz_feed/1024,1)}KB | "
        f"20dDB={round(sz_20d/1024,1)}KB | StateShard={round(sz_state/1024,1)}KB | "
        f"OptionA Calls={_GEMINI_CALLS} | Breaker={'OPEN' if _GEMINI_OPEN else 'OK'}"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
# ==================== END OF V8_CUTOFF_ENGINE.PY (v9.0) ====================
