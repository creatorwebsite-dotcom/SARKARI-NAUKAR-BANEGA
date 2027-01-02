#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Dedicated 2-Hourly "Today Trending" Admin Engine (V5.1)
===============================================================================
21 APPROVED PORTALS ONLY (ZERO General News Sites!):
  - Tier 1 (Official Govt — 0 Score Limit, 0% Gate, 7-Day Fresh Issue Window):
      1. employmentnews.gov.in
      2. rojgarsamachar.gov.in
  - Tier 2 (19 Approved Dedicated Govt Job Portals — Score >= 30, Priority >= 50, < 30 Permanently Deleted):
      3. freejobalert.com         4. sarkarinaukriexams.com    5. sarkarialert.net
      6. govtjobguru.in           7. jobrasta.com              8. sarkarinaukridaily.co.in
      9. freesarkarialert.net    10. sarkariprep.in           11. sarkarijobfind.com
     12. vacancyguru.in          13. sarkarisangam.com        14. karmakshetra.org
     15. naukrinama.com          16. majhinaukri.in           17. mahasarkar.co.in
     18. mahanmk.com             19. sarkariujala.com         20. sarkaridishayen.com
     21. govtjobsportal.in

KEY ENGINE RULES (100% REAL DATA, ZERO DUMMY/HARDCODED):
  1. 3-Layer Anti-Bot Parallel Scraping (10 Threads):
       Layer 1: Direct RSS / Atom Feed (/feed/, /rss, /feeds/posts/default?alt=rss)
       Layer 2: curl_cffi Chrome TLS Impersonation HTML Listing Scrape
       Layer 3: Domain-Locked Scoped Feed Fallback (site:domain.com) if blocked by WAF/403
  2. Real-Time Google Search Demand Signal (Background Boost ONLY — ZERO News Articles Added!):
       - Matches discovered portal posts against live Google Trends India RSS + Google Suggest
         India Autocomplete to detect what aspirants are searching RIGHT NOW.
  3. Strict Score & Priority Rules:
       - Employment News & Rojgar Samachar: NO score limit (100% picked across all 5 categories).
       - Approved Job Portals: Score >= 50 given TOP preference; Score 30-49 secondary;
         Score < 30 PERMANENTLY DELETED (never stored in trash, archive, or logs).
  4. Strict 48-Hour (2-Day) Hard Permanent Delete (ZERO Trash / ZERO Archive) + Cross-Day Dedup.
  5. Auto-Hide Already Live Published Posts (reads jobs_database.json read-only) + UI Status Buckets
     (`ready_100`, `official_emp`, `high_50`, `portal_30`, `manual_hold`) for Admin color-coded filters.
"""

import concurrent.futures
import email.utils
import hashlib
import html as html_lib
import json
import os
import re
import time
import urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import parse_qs, quote_plus, unquote, urljoin, urlparse
from urllib.request import Request, urlopen

try:
    import requests
    import urllib3
    urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    HAS_REQUESTS = True
except Exception:
    requests = None
    HAS_REQUESTS = False

try:
    from bs4 import BeautifulSoup
    HAS_BS4 = True
except Exception:
    BeautifulSoup = None
    HAS_BS4 = False

try:
    from lxml import html as lxml_html
    HAS_LXML_HTML = True
except Exception:
    lxml_html = None
    HAS_LXML_HTML = False

try:
    from curl_cffi import requests as cffi_requests
    HAS_CURL_CFFI = True
except Exception:
    cffi_requests = None
    HAS_CURL_CFFI = False

# ==============================================================================
# CONFIGURATION & 21 APPROVED SOURCES
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
REPO_ROOT = Path(os.getenv("SNB_REPO_ROOT", ".")).resolve()
OUTPUT_JSON_PATH = REPO_ROOT / os.getenv("SNB_TODAY_TRENDING_JSON", "today_trending_2day.json")
JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
REVIEW_QUEUE_PATH = REPO_ROOT / "snb_trending_review_queue.json"

RETENTION_HOURS = 48             # Strict 2 days -> older permanently deleted (zero trash!)
PORTAL_WINDOW_HOURS = 24         # Fresh portal posts within last 24h
GOVT_ISSUE_WINDOW_HOURS = 168    # 7-day fresh-issue window for weekly Employment News / Rojgar Samachar
MIN_PORTAL_SCORE = max(0, min(100, int(os.getenv("SNB_MIN_PORTAL_SCORE", "30"))))
HIGH_PRIORITY_SCORE = 50
MAX_ITEMS_PER_DAY = 75
OFFLINE_DRY_RUN = os.getenv("SNB_OFFLINE_DRY_RUN", "false").lower() == "true"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("TREND_MAX_RUNTIME_SECONDS", "240"))

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)
HEADERS = {
    "User-Agent": USER_AGENT,
    "Accept": "application/rss+xml,application/xml,text/xml,text/html,application/json,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}

# TIER 1: Official Govt Portals (Zero Score Limit, Zero % Gate)
OFFICIAL_GOVT_PORTALS: List[Dict[str, Any]] = [
    {
        "name": "Employment News",
        "domain": "employmentnews.gov.in",
        "tier": "employment_news",
        "urls": [
            "https://www.employmentnews.gov.in/NewEmp/MoreJobs.aspx",
            "https://www.employmentnews.gov.in/NewEmp/Home.aspx",
            "https://www.employmentnews.gov.in/NewEmp/WhatsNew.aspx",
            "https://employmentnews.gov.in/NewEmp/MoreJobs.aspx",
            "https://www.employmentnews.gov.in/",
        ],
        "rss": [],
    },
    {
        "name": "Rojgar Samachar",
        "domain": "rojgarsamachar.gov.in",
        "tier": "employment_news",
        "urls": [
            "https://rojgarsamachar.gov.in/NewRS/MoreJobs.aspx",
            "https://rojgarsamachar.gov.in/NewRS/Home.aspx",
            "https://rojgarsamachar.gov.in/NewRS/WhatsNew.aspx",
            "https://rojgarsamachar.gov.in/",
        ],
        "rss": [],
    },
]

# Dedicated Weekly Employment News / Rozgar Samachar pages on APPROVED portals ONLY (Zero general news!)
EMPLOYMENT_NEWS_WEEKLY_PAGES: List[Dict[str, str]] = [
    {"name": "FreeJobAlert", "domain": "freejobalert.com", "url": "https://www.freejobalert.com/employment-news/"},
    {"name": "GovtJobGuru", "domain": "govtjobguru.in", "url": "https://www.govtjobguru.in/employment-news/"},
    {"name": "SarkariNaukriExams", "domain": "sarkarinaukriexams.com", "url": "https://www.sarkarinaukriexams.com/employment-news/"},
    {"name": "SarkariPrep", "domain": "sarkariprep.in", "url": "https://www.sarkariprep.in/employment-news/"},
    {"name": "JobRasta", "domain": "jobrasta.com", "url": "https://www.jobrasta.com/employment-news/"},
    {"name": "SarkariAlert", "domain": "sarkarialert.net", "url": "https://www.sarkarialert.net/employment-news/"},
    {"name": "SarkariUjala", "domain": "sarkariujala.com", "url": "https://www.sarkariujala.com/employment-news/"},
]

EMPLOYMENT_NEWS_SIGNAL_RE = re.compile(
    r"(employment\s*news|employmentnews\.gov\.in|rojgar\s*samachar|rozgar\s*samachar|"
    r"rojgarsamachar\.gov\.in|रोजगार\s*समाचार|एम्प्लॉयमेंट\s*न्यूज़|weekly\s*employment\s*news)",
    re.I,
)

# TIER 2: 19 Approved Dedicated Govt Job Portals (Score >= 30, Priority >= 50, < 30 Permanently Deleted)
APPROVED_JOB_PORTALS: List[Dict[str, Any]] = [
    {"name": "FreeJobAlert", "domain": "freejobalert.com", "urls": ["https://www.freejobalert.com/"], "rss": ["https://www.freejobalert.com/feed/"]},
    {"name": "SarkariNaukriExams", "domain": "sarkarinaukriexams.com", "urls": ["https://www.sarkarinaukriexams.com/"], "rss": ["https://www.sarkarinaukriexams.com/feed/"]},
    {"name": "SarkariAlert", "domain": "sarkarialert.net", "urls": ["https://www.sarkarialert.net/"], "rss": ["https://www.sarkarialert.net/feed/"]},
    {"name": "GovtJobGuru", "domain": "govtjobguru.in", "urls": ["https://www.govtjobguru.in/"], "rss": ["https://www.govtjobguru.in/feed/"]},
    {"name": "JobRasta", "domain": "jobrasta.com", "urls": ["https://www.jobrasta.com/"], "rss": ["https://www.jobrasta.com/feed/"]},
    {"name": "SarkariNaukriDaily", "domain": "sarkarinaukridaily.co.in", "urls": ["https://sarkarinaukridaily.co.in/"], "rss": ["https://sarkarinaukridaily.co.in/feed/"]},
    {"name": "FreeSarkariAlert", "domain": "freesarkarialert.net", "urls": ["https://freesarkarialert.net/"], "rss": ["https://freesarkarialert.net/feed/"]},
    {"name": "SarkariPrep", "domain": "sarkariprep.in", "urls": ["https://www.sarkariprep.in/"], "rss": ["https://www.sarkariprep.in/feed/"]},
    {"name": "SarkariJobFind", "domain": "sarkarijobfind.com", "urls": ["https://www.sarkarijobfind.com/"], "rss": ["https://www.sarkarijobfind.com/feed/"]},
    {"name": "VacancyGuru", "domain": "vacancyguru.in", "urls": ["https://www.vacancyguru.in/"], "rss": ["https://www.vacancyguru.in/feed/"]},
    {"name": "SarkariSangam", "domain": "sarkarisangam.com", "urls": ["https://www.sarkarisangam.com/"], "rss": ["https://www.sarkarisangam.com/feed/"]},
    {"name": "Karmakshetra", "domain": "karmakshetra.org", "urls": ["https://karmakshetra.org/"], "rss": ["https://karmakshetra.org/feed/"], "regional": True},
    {"name": "NaukriNama", "domain": "naukrinama.com", "urls": ["https://www.naukrinama.com/"], "rss": ["https://www.naukrinama.com/feed/"]},
    {"name": "MajhiNaukri", "domain": "majhinaukri.in", "urls": ["https://www.majhinaukri.in/"], "rss": ["https://www.majhinaukri.in/feed/"], "regional": True},
    {"name": "MahaSarkar", "domain": "mahasarkar.co.in", "urls": ["https://www.mahasarkar.co.in/"], "rss": ["https://www.mahasarkar.co.in/feed/"], "regional": True},
    {"name": "MahaNMK", "domain": "mahanmk.com", "urls": ["https://www.mahanmk.com/"], "rss": ["https://www.mahanmk.com/feed/"], "regional": True},
    {"name": "SarkariUjala", "domain": "sarkariujala.com", "urls": ["https://www.sarkariujala.com/"], "rss": ["https://www.sarkariujala.com/feed/"]},
    {"name": "SarkariDishayen", "domain": "sarkaridishayen.com", "urls": ["https://sarkaridishayen.com/"], "rss": ["https://sarkaridishayen.com/feed/"]},
    {"name": "GovtJobsPortal", "domain": "govtjobsportal.in", "urls": ["https://www.govtjobsportal.in/"], "rss": ["https://www.govtjobsportal.in/feeds/posts/default?alt=rss", "https://www.govtjobsportal.in/feed/"]},
]

ALL_APPROVED_DOMAINS: Set[str] = {p["domain"] for p in OFFICIAL_GOVT_PORTALS + APPROVED_JOB_PORTALS}
GOVT_DOMAINS: Set[str] = {p["domain"] for p in OFFICIAL_GOVT_PORTALS}


# ==============================================================================
# HELPERS & SAFE UTF-8 ATOMIC IO
# ==============================================================================
def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def now_epoch_ms() -> int:
    return int(time.time() * 1000)


def time_budget_exceeded(margin_sec: int = 12) -> bool:
    return (time.monotonic() - START_TIME) >= max(45, MAX_RUNTIME_SECONDS - margin_sec)


def clean_utf8(s: Any) -> str:
    return str(s or "").encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")


def safe_write_json(path: Path, obj: Any, compact: bool = False) -> None:
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, indent=2, ensure_ascii=False)
    safe_txt = clean_utf8(raw)
    json.loads(safe_txt)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(safe_txt, encoding="utf-8")
    os.replace(tmp, path)


def load_json_safe(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def is_ascii_english_heavy(text: str) -> bool:
    if not text:
        return False
    ascii_alpha = sum(1 for ch in text if "a" <= ch.lower() <= "z")
    non_ascii = sum(1 for ch in text if ord(ch) > 127)
    return ascii_alpha >= max(8, non_ascii * 2)


def smart_http_get(url: str, timeout: int = 11, prefer_cffi: bool = False) -> Tuple[int, str, str]:
    """Anti-bot 3-layer HTTP fetch: curl_cffi Chrome impersonation <-> requests <-> urllib."""
    if OFFLINE_DRY_RUN:
        return 0, url, ""
    if prefer_cffi and HAS_CURL_CFFI:
        try:
            r = cffi_requests.get(url, impersonate="chrome124", headers=HEADERS, timeout=timeout, allow_redirects=True)
            if 200 <= r.status_code < 400 and len(r.text or "") > 100:
                return r.status_code, str(r.url or url), clean_utf8(r.text)
        except Exception:
            pass
    if HAS_REQUESTS:
        try:
            r = requests.get(url, headers=HEADERS, timeout=timeout, allow_redirects=True, verify=False)
            if 200 <= r.status_code < 400 and len(r.text or "") > 100:
                return r.status_code, str(r.url or url), clean_utf8(r.text)
        except Exception:
            pass
    if not prefer_cffi and HAS_CURL_CFFI:
        try:
            r = cffi_requests.get(url, impersonate="chrome124", headers=HEADERS, timeout=timeout, allow_redirects=True)
            if 200 <= r.status_code < 400 and len(r.text or "") > 100:
                return r.status_code, str(r.url or url), clean_utf8(r.text)
        except Exception:
            pass
    try:
        req = Request(url, headers=HEADERS)
        with urlopen(req, timeout=timeout) as resp:
            txt = clean_utf8(resp.read().decode("utf-8", errors="ignore"))
            return int(getattr(resp, "status", 200) or 200), str(resp.geturl() or url), txt
    except Exception:
        return 0, url, ""


def unwrap_url(raw_url: str) -> str:
    try:
        parsed = urlparse(raw_url)
        if "bing.com" in parsed.netloc.lower() and "apiclick" in parsed.path.lower():
            qs = parse_qs(parsed.query)
            if qs.get("url"):
                t = unquote(qs["url"][0])
                if t.startswith("http"):
                    return t
    except Exception:
        pass
    return raw_url


def url_matches_domain(url: str, domain: str) -> bool:
    try:
        host = urlparse(url).netloc.lower().replace("www.", "")
        d = domain.lower().replace("www.", "")
        return host == d or host.endswith("." + d)
    except Exception:
        return False


# ==============================================================================
# NARROW AI: STRICT GOVT EXAM / JOB CLASSIFIER & NON-JOB NOISE BLOCKER
# ==============================================================================
class NarrowGovExamFilter:
    GOVT_SIGNALS = (
        "sarkari", "govt job", "government job", "recruitment", "vacancy", "vacancies",
        "bharti", "admit card", "hall ticket", "call letter", "city intimation",
        "exam result", "result 202", "merit list", "scorecard", "score card", "shortlist",
        "answer key", "response sheet", "admission", "counselling", "counseling",
        "apply online", "online form", "offline form", "notification", "walk-in", "apprentice",
        "ibps", "sbi ", "rrb ", "rrc ", "ssc ", "upsc", "rbi ", "lic ", "niacl", "uiic",
        "nicl", "oicl", "nabard", "ntpc", "alp ", "cgl", "chsl", "cpo ", "mts ", "gd ",
        "rpf ", "ctet", "stet", "uptet", "reet", "htet", "ugc net", "csir net", "kvs",
        "nvs", "emrs", "mpsc", "uppcs", "uppsc", "bpsc", "rpsc", "mppsc", "wbpsc",
        "tnpsc", "kpsc", "appsc", "tspsc", "opsc", "ossc", "osssc", "hssc", "hpsc",
        "jkssb", "jkpsc", "jkbose", "upsssc", "upessc", "talathi", "kotwal", "police",
        "constable", "sub inspector", "si ", "asi ", "nda ", "cds ", "afcat", "agniveer",
        "dsssb", "epfo", "esic", "fci ", "isro", "drdo", "gate ", "neet", "jee ",
        "cuet", "cmat", "clat", "aiims", "bhel", "ongc", "barc", "cisf", "crpf", "bsf",
        "itbp", "ssb ", "bank ", "high court", "district court", "post office", "gds",
        "indian army", "indian navy", "air force", "coast guard", "npcil", "nhm ",
        "scientist", "assistant professor", "engineer", "clerk", "peon", "helper", "nurse",
    )

    HARD_REJECT_RE = re.compile(
        r"\b(ipl|cricket|virat\s+kohli|rohit\s+sharma|bollywood|box\s+office|movie\s+review|"
        r"web\s+series|bigg\s+boss|share\s+price|stock\s+market|sensex|nifty|gold\s+price|"
        r"horoscope|rashifal|weather|rainfall|dream11|crypto|bitcoin|iphone|samsung\s+galaxy|"
        r"marks\s+vs\.?\s+rank|expected\s+scores?|rank\s+analysis|admission\s+guide|"
        r"expected\s+cut[\s-]*off|previous\s+year\s+trends|safe\s+score|good\s+attempts|"
        r"exam\s+analysis|toughest\s+shift|how\s+to\s+prepare|preparation\s+tips|"
        r"tips\s*(?:&|and)\s*tricks|policy\s+202\d[\-–]\d{2,4}\s+soon|coming\s+soon|"
        r"releasing\s+soon|expected\s+soon|likely\s+soon|about\s+us|contact\s+us|"
        r"privacy\s+policy|disclaimer|terms\s+of\s+use|sitemap|home\s*page|login|sign\s*up|"
        r"telegram\s+channel|whatsapp\s+group|join\s+whatsapp|subscribe|copyright)\b",
        re.I,
    )

    CATEGORY_RULES: List[Tuple[str, Tuple[str, ...]]] = [
        ("Admit Card", ("admit card", "hall ticket", "call letter", "city intimation", "exam city", "exam date")),
        ("Answer Key", ("answer key", "response sheet", "omr sheet")),
        ("Result", ("result", "scorecard", "score card", "merit list", "shortlist", "selection list")),
        ("Admission", ("admission", "counselling", "counseling", "cuet", "neet ", "jee ", "cmat", "allotment", "cet ")),
        ("Latest Job", ("recruitment", "vacancy", "vacancies", "notification", "apply online", "govt job", "sarkari job", "bharti", "online form", "offline form", "apprentice", "walk-in", "posts", "jobs")),
    ]

    STOP_WORDS = {
        "the", "and", "for", "with", "from", "out", "check", "here", "direct", "link",
        "download", "pdf", "live", "updates", "update", "news", "latest", "official",
        "how", "to", "in", "on", "of", "at", "by", "new", "details", "know", "all",
        "apply", "online", "form", "recruitment", "vacancy", "vacancies", "posts", "post",
        "notification", "exam", "bharti", "jobs", "job", "sarkari", "govt", "government",
        "india", "date", "dates", "last", "day", "days", "left", "soon", "now", "today",
        "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
        "january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december",
        "staff", "various", "positions", "position", "released", "declared", "notice", "result", "admit", "card", "answer", "key",
    }

    @classmethod
    def clean_title(cls, raw: str) -> str:
        t = html_lib.unescape(re.sub(r"<[^>]+>", " ", clean_utf8(raw)))
        t = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,36}$", "", t).strip()
        t = re.sub(r"^\s*(?:new|hot|latest|update|urgent)\s*[:\-–|]*\s*", "", t, flags=re.I)
        return re.sub(r"\s+", " ", t).strip(" -:|•»►")

    @classmethod
    def is_valid_topic(cls, title: str, snippet: str = "", is_official_govt: bool = False) -> bool:
        t = title.strip()
        if len(t) < 12 or len(t) > 190:
            return False
        blob = f"{t} {snippet}".lower()
        if cls.HARD_REJECT_RE.search(blob):
            return False
        if is_official_govt:
            # Employment News / Rojgar Samachar (English + Hindi/Devanagari notices — 0 score limit)
            return bool(re.search(
                r"(recruit|vacanc|post|job|apply|exam|result|admit|answer|admission|apprentice|"
                r"fellow|officer|assistant|clerk|engineer|teacher|faculty|constable|manager|"
                r"director|scientist|advt|notice|engagement|consultant|specialist|professor|"
                r"bharti|naukri|भर्ती|रिक्ति|पदों|पद|आवेदन|परीक्षा|परिणाम|प्रवेश|विज्ञापन|अधिसूचना|नियुक्ति)",
                blob, re.I
            ))
        if not any(sig in blob for sig in cls.GOVT_SIGNALS):
            return False
        if not any(any(k in blob for k in kws) for _, kws in cls.CATEGORY_RULES):
            return False
        return True

    @classmethod
    def classify(cls, title: str, snippet: str = "") -> str:
        lt = title.lower()
        la = f"{title} {snippet}".lower()
        for cat, kws in cls.CATEGORY_RULES:
            if any(k in lt for k in kws):
                return cat
        for cat, kws in cls.CATEGORY_RULES:
            if any(k in la for k in kws):
                return cat
        return "Latest Job"

    @classmethod
    def intent_of(cls, title: str, cat: str = "") -> str:
        c = (cat or cls.classify(title)).lower()
        if "admit" in c:
            return "admit_card"
        if "answer" in c:
            return "answer_key"
        if "result" in c:
            return "result"
        if "admission" in c:
            return "admission"
        return "latest_job"

    @classmethod
    def core_tokens(cls, title: str) -> Set[str]:
        s = cls.clean_title(title).lower()
        s = re.sub(r"\bunder\s*graduate\b|\bundergraduate\b", "ug", s)
        s = re.sub(r"\bpost\s*graduate\b|\bpostgraduate\b", "pg", s)
        s = re.sub(r"\bsub[\s-]*inspector\b", "si", s)
        ascii_toks = {
            t for t in re.findall(r"[a-z0-9]+", s)
            if len(t) >= 2 and t not in cls.STOP_WORDS and not re.match(r"^202\d$", t) and not re.match(r"^\d+$", t)
        }
        if len(ascii_toks) >= 2:
            return ascii_toks
        # Support Hindi/Devanagari/Regional Rojgar Samachar headlines cleanly!
        uni_toks = {
            t for t in re.findall(r"[a-z0-9\u0900-\u097f\u0980-\u09ff]+", s)
            if len(t) >= 2 and t not in cls.STOP_WORDS and not re.match(r"^202\d$", t) and not re.match(r"^\d+$", t)
        }
        return uni_toks

    @classmethod
    def extract_year(cls, title: str) -> str:
        m = re.search(r"\b(202[4-9])\b", str(title or ""))
        return m.group(1) if m else ""

    @classmethod
    def make_slug(cls, title: str, cat: str) -> str:
        clean = re.sub(r"[^a-z0-9\s]+", " ", title.lower())
        words = [w for w in clean.split() if w not in ("check", "here", "direct", "link", "live", "updates")]
        slug = "-".join(words[:10]).strip("-")
        if len(slug) < 6:
            base_c = re.sub(r"[^a-z0-9]+", "-", str(cat or "govt-job").lower()).strip("-")
            slug = f"{base_c}-{hashlib.sha1(title.encode('utf-8', errors='ignore')).hexdigest()[:10]}"
        return slug[:72].strip("-")

    @classmethod
    def extract_keywords(cls, title: str, cat: str) -> List[str]:
        yr = str(now_ist().year)
        base = re.sub(r"\s+", " ", re.sub(r"[^A-Za-z0-9\s\-]+", " ", title)).strip()
        short_b = " ".join(base.split()[:6])
        raw_kws = [
            short_b,
            f"{short_b} {yr}" if yr not in short_b else short_b,
            f"{cat} {yr}",
            "Govt Job",
        ]
        seen: Set[str] = set()
        out: List[str] = []
        for k in raw_kws:
            kl = k.lower().strip()
            if kl and kl not in seen:
                seen.add(kl)
                out.append(k.strip())
        return out[:5]


# ==============================================================================
# LIVE & REVIEW INDEX LOADER (AUTO-HIDE ALREADY LIVE + COLOR STATUS BUCKETS)
# ==============================================================================
def load_live_posts_index() -> List[Dict[str, Any]]:
    db = load_json_safe(JOBS_DB_PATH, [])
    if not isinstance(db, list):
        return []
    out: List[Dict[str, Any]] = []
    for p in db:
        if not isinstance(p, dict) or not p.get("title"):
            continue
        st = str(p.get("status") or "").strip().lower()
        if st not in ("live", "published", "active", "approved") and p.get("published") is not True:
            continue
        t = str(p["title"])
        cat = str(p.get("category") or "")
        out.append({
            "id": str(p.get("id") or ""),
            "slug": NarrowGovExamFilter.make_slug(t, cat),
            "tokens": NarrowGovExamFilter.core_tokens(t),
            "year": NarrowGovExamFilter.extract_year(t),
            "intent": NarrowGovExamFilter.intent_of(t, cat),
        })
    return out


def load_review_queue_status_index() -> List[Dict[str, Any]]:
    doc = load_json_safe(REVIEW_QUEUE_PATH, {})
    items = doc.get("items") if isinstance(doc, dict) and isinstance(doc.get("items"), list) else []
    out: List[Dict[str, Any]] = []
    for it in items:
        if not isinstance(it, dict) or not it.get("title"):
            continue
        t = str(it["title"])
        vm = it.get("verification_meta") if isinstance(it.get("verification_meta"), dict) else {}
        sc = max(int(vm.get("verification_score") or 0), int(vm.get("stage2_score") or 0))
        blockers = list(vm.get("stage2_blockers") or vm.get("needs_manual_check") or [])
        out.append({
            "id": str(it.get("id") or ""),
            "slug": NarrowGovExamFilter.make_slug(t, str(it.get("category") or "")),
            "tokens": NarrowGovExamFilter.core_tokens(t),
            "year": NarrowGovExamFilter.extract_year(t),
            "intent": NarrowGovExamFilter.intent_of(t, str(it.get("category") or "")),
            "verification_score": sc,
            "double_verified": bool(vm.get("double_verified")),
            "blockers": blockers,
        })
    return out


def match_in_index(title: str, intent: str, index_list: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    slug = NarrowGovExamFilter.make_slug(title, intent)
    toks = NarrowGovExamFilter.core_tokens(title)
    yr = NarrowGovExamFilter.extract_year(title)
    if len(toks) < 2:
        return None
    for ex in index_list:
        if ex["slug"] == slug:
            return ex
        if yr and ex["year"] and yr != ex["year"]:
            continue
        if intent != ex["intent"]:
            continue
        shared = len(toks & ex["tokens"])
        if shared < 2:
            continue
        ratio = shared / max(1, min(len(toks), len(ex["tokens"])))
        if (shared >= 3 and ratio >= 0.65) or (shared >= 2 and ratio >= 0.85):
            return ex
    return None


# ==============================================================================
# REAL-TIME GOOGLE DEMAND SIGNAL (BACKGROUND BOOST ONLY — ZERO NEWS INJECTION!)
# ==============================================================================
class GoogleSearchDemandPulse:
    @staticmethod
    def fetch_google_trends_token_sets() -> List[Set[str]]:
        """Reads live Google Trends India RSS ONLY as background popularity signals (NEVER adds news items!)."""
        if OFFLINE_DRY_RUN:
            return []
        token_sets: List[Set[str]] = []
        st, _, xml_txt = smart_http_get("https://trends.google.com/trending/rss?geo=IN", timeout=10)
        if not (200 <= st < 400 and xml_txt):
            return token_sets
        try:
            root = ET.fromstring(xml_txt)
            for item in root.findall(".//item")[:45]:
                chunks = [item.findtext("title") or ""]
                for ch in item.iter():
                    if ch.tag.lower().endswith("news_item_title") and ch.text:
                        chunks.append(ch.text)
                toks = NarrowGovExamFilter.core_tokens(" ".join(chunks))
                if len(toks) >= 2:
                    token_sets.append(toks)
        except Exception:
            pass
        return token_sets

    @staticmethod
    def is_in_google_trends(tokens: Set[str], gt_sets: List[Set[str]]) -> bool:
        if not tokens or not gt_sets:
            return False
        for gs in gt_sets:
            shared = len(tokens & gs)
            if shared >= 2 and (shared / max(1, min(len(tokens), len(gs)))) >= 0.55:
                return True
        return False

    @staticmethod
    def check_google_suggest_active(title: str, yr: int) -> bool:
        """Checks live Google India Autocomplete to confirm active real-time user search interest."""
        if OFFLINE_DRY_RUN or time_budget_exceeded(margin_sec=35):
            return False
        clean_w = re.sub(r"[^A-Za-z0-9\s]", " ", title).split()[:4]
        if len(clean_w) < 2:
            return False
        q = " ".join(clean_w)
        if str(yr) not in q and str(yr - 1) not in q:
            q = f"{q} {yr}"
        url = f"https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=in&q={quote_plus(q)}"
        st, _, txt = smart_http_get(url, timeout=5)
        if not (200 <= st < 400 and txt):
            return False
        try:
            arr = json.loads(txt)
            sugs = arr[1] if isinstance(arr, list) and len(arr) > 1 and isinstance(arr[1], list) else []
            return len(sugs) >= 3
        except Exception:
            return False


# ==============================================================================
# 3-LAYER ANTI-BOT PORTAL HARVESTER (21 APPROVED SOURCES ONLY!)
# ==============================================================================
class ApprovedPortalHarvester:
    @staticmethod
    def parse_pub_dt(raw: str, fallback_dt: datetime) -> datetime:
        if raw:
            s = raw.strip()
            try:
                dt_p = email.utils.parsedate_to_datetime(s)
                if dt_p.tzinfo is None:
                    dt_p = dt_p.replace(tzinfo=IST)
                return dt_p.astimezone(IST)
            except Exception:
                pass
            for fmt in ("%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d"):
                try:
                    dt_p = datetime.strptime(s[:25], fmt)
                    if dt_p.tzinfo is None:
                        dt_p = dt_p.replace(tzinfo=IST)
                    return dt_p.astimezone(IST)
                except Exception:
                    pass
        return fallback_dt

    @classmethod
    def parse_rss_xml(
        cls,
        xml_txt: str,
        portal: Dict[str, Any],
        cur_dt: datetime,
        window_hours: int,
        strict_domain_check: bool = False,
    ) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        if not xml_txt or "<" not in xml_txt:
            return out
        cutoff_dt = cur_dt - timedelta(hours=window_hours)
        is_govt = portal.get("tier") == "employment_news"
        try:
            root = ET.fromstring(xml_txt.strip())
        except Exception:
            return out

        items = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
        for it in items[:25]:
            title = (it.findtext("title") or it.findtext("{http://www.w3.org/2005/Atom}title") or "").strip()
            link = (it.findtext("link") or "").strip()
            if not link:
                lk_el = it.find("{http://www.w3.org/2005/Atom}link")
                if lk_el is not None:
                    link = str(lk_el.attrib.get("href") or "").strip()
            desc = (
                it.findtext("description")
                or it.findtext("{http://www.w3.org/2005/Atom}summary")
                or it.findtext("{http://www.w3.org/2005/Atom}content")
                or ""
            ).strip()
            raw_pub = (
                it.findtext("pubDate")
                or it.findtext("{http://www.w3.org/2005/Atom}updated")
                or it.findtext("{http://www.w3.org/2005/Atom}published")
                or ""
            ).strip()
            pub_dt = cls.parse_pub_dt(raw_pub, cur_dt)
            if pub_dt < cutoff_dt:
                continue

            clean_u = unwrap_url(link)
            if strict_domain_check and clean_u and not url_matches_domain(clean_u, portal["domain"]):
                # Allow Google News redirect links ONLY if <source url="..."> matches approved domain
                src_el = it.find("source")
                src_u = str(src_el.attrib.get("url") or "") if src_el is not None else ""
                if not url_matches_domain(src_u, portal["domain"]):
                    continue

            t_clean = NarrowGovExamFilter.clean_title(title)
            if not NarrowGovExamFilter.is_valid_topic(t_clean, desc, is_official_govt=is_govt):
                continue

            out.append({
                "title": t_clean,
                "snippet": html_lib.unescape(re.sub(r"<[^>]+>", " ", desc))[:320].strip(),
                "url": clean_u or portal["urls"][0],
                "source": portal["name"],
                "domain": portal["domain"],
                "source_tier": portal.get("tier") or "job_portal",
                "pub_dt": pub_dt,
            })
        return out

    @classmethod
    def scrape_html_links(cls, html_txt: str, base_url: str, portal: Dict[str, Any], cur_dt: datetime) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        if not html_txt or not HAS_BS4:
            return out
        is_govt = portal.get("tier") == "employment_news"
        try:
            soup = BeautifulSoup(html_txt, "lxml")
        except Exception:
            return out
        for tag in soup(["script", "style", "noscript", "footer", "svg"]):
            tag.decompose()

        seen_t: Set[str] = set()
        for a in soup.find_all("a", href=True):
            raw_t = a.get_text(" ", strip=True)
            href = str(a.get("href") or "").strip()
            if not raw_t or not href or href.startswith(("#", "javascript:", "mailto:", "tel:")):
                continue
            t_clean = NarrowGovExamFilter.clean_title(raw_t)
            if len(t_clean) < 14 or len(t_clean) > 160:
                continue
            tk = t_clean.lower()
            if tk in seen_t:
                continue
            if not NarrowGovExamFilter.is_valid_topic(t_clean, "", is_official_govt=is_govt):
                continue
            abs_u = urljoin(base_url, href)
            if not abs_u.startswith(("http://", "https://")):
                continue
            # Reject generic category navigation links
            path_low = urlparse(abs_u).path.strip("/").lower()
            if path_low in ("", "latest-jobs", "admit-card", "result", "results", "answer-key", "syllabus", "admission", "home", "category"):
                continue
            seen_t.add(tk)
            out.append({
                "title": t_clean,
                "snippet": f"{t_clean} — Official listing from {portal['name']}",
                "url": abs_u,
                "source": portal["name"],
                "domain": portal["domain"],
                "source_tier": portal.get("tier") or "job_portal",
                "pub_dt": cur_dt,
            })
            if len(out) >= 24:
                break
        return out

    @classmethod
    def fetch_single_portal(cls, portal: Dict[str, Any], cur_dt: datetime) -> Tuple[str, List[Dict[str, Any]], str]:
        """3-Layer Anti-Bot Fetch for ONE approved portal."""
        name = portal["name"]
        domain = portal["domain"]
        is_govt = portal.get("tier") == "employment_news"
        win_h = GOVT_ISSUE_WINDOW_HOURS if is_govt else PORTAL_WINDOW_HOURS
        found: List[Dict[str, Any]] = []
        layer_used = "none"

        # Layer 1: Direct Portal RSS/Atom Feed (Fastest, rarely bot-blocked!)
        for rss_u in (portal.get("rss") or []):
            st, _, xml_txt = smart_http_get(rss_u, timeout=10, prefer_cffi=False)
            if 200 <= st < 400 and xml_txt:
                parsed = cls.parse_rss_xml(xml_txt, portal, cur_dt, win_h, strict_domain_check=False)
                if parsed:
                    found.extend(parsed)
                    layer_used = "L1_RSS"
                    break

        # Layer 2: Chrome TLS Impersonation HTML Scrape (for Employment News, Rojgar Samachar, or RSS-less portals)
        if not found or is_govt:
            for page_u in (portal.get("urls") or []):
                st, final_u, html_txt = smart_http_get(page_u, timeout=12, prefer_cffi=True)
                if 200 <= st < 400 and html_txt:
                    html_items = cls.scrape_html_links(html_txt, final_u, portal, cur_dt)
                    if html_items:
                        found.extend(html_items)
                        layer_used = "L2_HTML_CFFI" if layer_used == "none" else f"{layer_used}+L2_HTML"
                        break

        # Layer 3: Domain-Locked Scoped Search Fallback (STRICTLY site:approved-domain ONLY — zero general news!)
        if not found and not time_budget_exceeded(margin_sec=40):
            when_str = "when:7d" if is_govt else "when:1d"
            q = f"site:{domain} {when_str}"
            fallback_feeds = [
                f"https://news.google.com/rss/search?q={quote_plus(q)}&hl=en-IN&gl=IN&ceid=IN:en",
                f"https://www.bing.com/news/search?q={quote_plus('site:' + domain)}&format=rss&mkt=en-IN",
            ]
            for fb_u in fallback_feeds:
                st, _, xml_txt = smart_http_get(fb_u, timeout=10, prefer_cffi=False)
                if 200 <= st < 400 and xml_txt:
                    parsed_fb = cls.parse_rss_xml(xml_txt, portal, cur_dt, win_h, strict_domain_check=True)
                    if parsed_fb:
                        found.extend(parsed_fb)
                        layer_used = "L3_DOMAIN_SCOPED_FALLBACK"
                        break

        return name, found, layer_used




# ==============================================================================
# TARGETED OFFICIAL EMPLOYMENT NEWS & ROJGAR SAMACHAR HARVESTER (4-LAYER)
#   Layer 1: Direct ASPX Subpages (MoreJobs.aspx, Home.aspx, WhatsNew.aspx) incl. <tr>/<li>/marquee
#   Layer 2: DuckDuckGo Web Search (html.duckduckgo.com + lite.duckduckgo.com)
#   Layer 3: Bing Web Search (bing.com/search HTML + RSS — NOT news-only!)
#   Layer 4: Approved Portals' Dedicated Weekly /employment-news/ Pages (Zero General News!)
# ==============================================================================
class OfficialEmploymentNewsHarvester:
    GENERIC_NAV_RX = re.compile(
        r"^(home|about\s*us|contact|archive|subscribe|editorial|feedback|sitemap|more\s*jobs|"
        r"view\s*all|click\s*here|read\s*more|download|previous|next|e-?version|subscription|"
        r"advertise|disclaimer|privacy|terms|hindi|english|login|register|search|jobs|employment\s*news|"
        r"rojgar\s*samachar|whats?\s*new|current\s*issue|back\s*issues|skip\s*to\s*main)$",
        re.I,
    )

    @staticmethod
    def decode_ddg_url(raw_href: str) -> str:
        href = str(raw_href or "").strip()
        m = re.search(r"[?&]uddg=([^&]+)", href)
        if m:
            return unquote(m.group(1))
        return href

    @classmethod
    def url_in_allowed(cls, url: str, allowed_domains: Set[str]) -> bool:
        if not url or not url.startswith(("http://", "https://")):
            return False
        for d in allowed_domains:
            if url_matches_domain(url, d):
                return True
        return False

    @classmethod
    def scrape_official_aspx_page(
        cls,
        html_txt: str,
        base_url: str,
        portal: Dict[str, Any],
        cur_dt: datetime,
    ) -> List[Dict[str, Any]]:
        """Parses ASPX govt pages (<a>, <tr> tables, <li>, <marquee>) even when links use javascript:__doPostBack."""
        out: List[Dict[str, Any]] = []
        if not html_txt or (not HAS_BS4 and not HAS_LXML_HTML):
            return out

        seen: Set[str] = set()

        def _add_candidate(raw_title: str, href: str, extra_snip: str = "") -> None:
            t_clean = NarrowGovExamFilter.clean_title(raw_title)
            if len(t_clean) < 14 or len(t_clean) > 180 or cls.GENERIC_NAV_RX.match(t_clean):
                return
            if not NarrowGovExamFilter.is_valid_topic(t_clean, extra_snip, is_official_govt=True):
                return
            k = t_clean.lower()
            if k in seen:
                return
            seen.add(k)
            eff_u = base_url
            if href and not href.startswith(("#", "javascript:", "mailto:", "tel:")):
                cand_u = urljoin(base_url, href)
                if cand_u.startswith(("http://", "https://")):
                    eff_u = cand_u
            out.append({
                "title": t_clean,
                "snippet": (extra_snip or f"{t_clean} — Official {portal['name']} ({portal['domain']})")[:320],
                "url": eff_u,
                "source": portal["name"],
                "domain": portal["domain"],
                "source_tier": "employment_news",
                "pub_dt": cur_dt,
            })

        if HAS_BS4:
            try:
                soup = BeautifulSoup(html_txt, "lxml")
            except Exception:
                return out
            for tag in soup(["script", "style", "noscript", "footer", "svg", "nav"]):
                tag.decompose()
            for tr in soup.find_all("tr"):
                cells = [re.sub(r"\s+", " ", td.get_text(" ", strip=True)) for td in tr.find_all(["td", "th"])]
                cells = [c for c in cells if c and len(c) >= 3]
                if len(cells) >= 2:
                    joined = " — ".join(cells[:3])
                    a_el = tr.find("a", href=True)
                    href = str(a_el.get("href") or "") if a_el else ""
                    _add_candidate(joined, href, " | ".join(cells))
                if len(out) >= 30:
                    return out
            for a in soup.find_all("a", href=True):
                _add_candidate(a.get_text(" ", strip=True), str(a.get("href") or ""))
                if len(out) >= 30:
                    return out
            for el in soup.find_all(["li", "marquee"]):
                a_el = el.find("a", href=True)
                href = str(a_el.get("href") or "") if a_el else ""
                _add_candidate(el.get_text(" ", strip=True), href)
                if len(out) >= 30:
                    return out
            return out

        # Fallback: lxml.html parser (zero bs4 dependency)
        try:
            doc = lxml_html.fromstring(html_txt)
        except Exception:
            return out
        for bad in doc.xpath("//script|//style|//noscript|//footer|//svg|//nav"):
            par = bad.getparent()
            if par is not None:
                par.remove(bad)
        for tr in doc.xpath(".//tr"):
            cells = [re.sub(r"\s+", " ", "".join(td.itertext())).strip() for td in tr.xpath("./td|./th")]
            cells = [c for c in cells if c and len(c) >= 3]
            if len(cells) >= 2:
                joined = " — ".join(cells[:3])
                a_els = tr.xpath(".//a[@href]")
                href = str(a_els[0].get("href") or "") if a_els else ""
                _add_candidate(joined, href, " | ".join(cells))
            if len(out) >= 30:
                return out
        for a in doc.xpath(".//a[@href]"):
            _add_candidate("".join(a.itertext()), str(a.get("href") or ""))
            if len(out) >= 30:
                return out
        for el in doc.xpath(".//li|.//marquee"):
            a_els = el.xpath(".//a[@href]")
            href = str(a_els[0].get("href") or "") if a_els else ""
            _add_candidate("".join(el.itertext()), href)
            if len(out) >= 30:
                return out
        return out

    @classmethod
    def search_ddg_web(
        cls,
        query: str,
        allowed_domains: Set[str],
        source_name: str,
        cur_dt: datetime,
        max_results: int = 12,
    ) -> List[Dict[str, Any]]:
        """DuckDuckGo HTML/Lite web search strictly restricted to allowed official/approved domains."""
        out: List[Dict[str, Any]] = []
        if OFFLINE_DRY_RUN or not HAS_BS4 or time_budget_exceeded(margin_sec=25):
            return out

        endpoints = [
            f"https://html.duckduckgo.com/html/?q={quote_plus(query)}",
            f"https://lite.duckduckgo.com/lite/?q={quote_plus(query)}",
        ]
        for ep in endpoints:
            st, _, html_txt = smart_http_get(ep, timeout=11, prefer_cffi=True)
            if not (200 <= st < 400 and html_txt and len(html_txt) > 300):
                continue
            try:
                soup = BeautifulSoup(html_txt, "lxml")
            except Exception:
                continue

            links = soup.select("a.result__a") or soup.select("a.result-link")
            if not links:
                continue
            for a in links:
                raw_u = cls.decode_ddg_url(a.get("href") or "")
                if not cls.url_in_allowed(raw_u, allowed_domains):
                    continue
                t_clean = NarrowGovExamFilter.clean_title(a.get_text(" ", strip=True))
                if cls.GENERIC_NAV_RX.match(t_clean):
                    continue
                parent = a.find_parent("div", class_=re.compile("result")) or a.find_parent("tr")
                snip = ""
                if parent:
                    sn_el = parent.select_one(".result__snippet, .result-snippet")
                    snip = sn_el.get_text(" ", strip=True) if sn_el else ""
                if not NarrowGovExamFilter.is_valid_topic(t_clean, snip, is_official_govt=True):
                    continue
                dom = urlparse(raw_u).netloc.lower().replace("www.", "")
                out.append({
                    "title": t_clean,
                    "snippet": (snip or f"{t_clean} — {source_name} Weekly Govt Jobs")[:320],
                    "url": raw_u,
                    "source": source_name,
                    "domain": dom,
                    "source_tier": "employment_news",
                    "pub_dt": cur_dt,
                })
                if len(out) >= max_results:
                    break
            if out:
                break
        return out

    @classmethod
    def search_bing_web(
        cls,
        query: str,
        allowed_domains: Set[str],
        source_name: str,
        cur_dt: datetime,
        max_results: int = 12,
    ) -> List[Dict[str, Any]]:
        """Bing Web Search (RSS + HTML) strictly restricted to allowed official/approved domains (NOT News RSS!)."""
        out: List[Dict[str, Any]] = []
        if OFFLINE_DRY_RUN or time_budget_exceeded(margin_sec=25):
            return out

        # 1. Bing Web RSS (clean XML, indexes .gov.in pages reliably)
        rss_u = f"https://www.bing.com/search?q={quote_plus(query)}&format=rss&mkt=en-IN"
        st, _, xml_txt = smart_http_get(rss_u, timeout=11, prefer_cffi=False)
        if 200 <= st < 400 and xml_txt and "<item>" in xml_txt:
            try:
                root = ET.fromstring(xml_txt.strip())
                for it in root.findall(".//item")[:20]:
                    title = (it.findtext("title") or "").strip()
                    link = unwrap_url((it.findtext("link") or "").strip())
                    desc = (it.findtext("description") or "").strip()
                    if not cls.url_in_allowed(link, allowed_domains):
                        continue
                    t_clean = NarrowGovExamFilter.clean_title(title)
                    if cls.GENERIC_NAV_RX.match(t_clean):
                        continue
                    if not NarrowGovExamFilter.is_valid_topic(t_clean, desc, is_official_govt=True):
                        continue
                    dom = urlparse(link).netloc.lower().replace("www.", "")
                    out.append({
                        "title": t_clean,
                        "snippet": html_lib.unescape(re.sub(r"<[^>]+>", " ", desc))[:320].strip() or f"{t_clean} — {source_name}",
                        "url": link,
                        "source": source_name,
                        "domain": dom,
                        "source_tier": "employment_news",
                        "pub_dt": cur_dt,
                    })
                    if len(out) >= max_results:
                        return out
            except Exception:
                pass

        # 2. Bing Web HTML fallback
        if not out and HAS_BS4:
            html_u = f"https://www.bing.com/search?q={quote_plus(query)}&mkt=en-IN&setlang=en-IN"
            st2, _, html_txt = smart_http_get(html_u, timeout=11, prefer_cffi=True)
            if 200 <= st2 < 400 and html_txt:
                try:
                    soup = BeautifulSoup(html_txt, "lxml")
                    for li in soup.select("li.b_algo")[:20]:
                        a = li.select_one("h2 a")
                        if not a:
                            continue
                        link = unwrap_url(str(a.get("href") or "").strip())
                        if not cls.url_in_allowed(link, allowed_domains):
                            continue
                        t_clean = NarrowGovExamFilter.clean_title(a.get_text(" ", strip=True))
                        if cls.GENERIC_NAV_RX.match(t_clean):
                            continue
                        p_el = li.select_one(".b_caption p") or li.select_one("p")
                        desc = p_el.get_text(" ", strip=True) if p_el else ""
                        if not NarrowGovExamFilter.is_valid_topic(t_clean, desc, is_official_govt=True):
                            continue
                        dom = urlparse(link).netloc.lower().replace("www.", "")
                        out.append({
                            "title": t_clean,
                            "snippet": (desc or f"{t_clean} — {source_name}")[:320],
                            "url": link,
                            "source": source_name,
                            "domain": dom,
                            "source_tier": "employment_news",
                            "pub_dt": cur_dt,
                        })
                        if len(out) >= max_results:
                            break
                except Exception:
                    pass
        return out

    @classmethod
    def scrape_weekly_employment_news_page(
        cls,
        page_cfg: Dict[str, str],
        cur_dt: datetime,
    ) -> Tuple[str, List[Dict[str, Any]]]:
        """Scrapes dedicated /employment-news/ weekly job listing page on an APPROVED job portal."""
        out: List[Dict[str, Any]] = []
        if OFFLINE_DRY_RUN or not HAS_BS4 or time_budget_exceeded(margin_sec=20):
            return page_cfg["name"], out
        st, final_u, html_txt = smart_http_get(page_cfg["url"], timeout=11, prefer_cffi=True)
        if not (200 <= st < 400 and html_txt):
            return page_cfg["name"], out
        try:
            soup = BeautifulSoup(html_txt, "lxml")
        except Exception:
            return page_cfg["name"], out
        for tag in soup(["script", "style", "noscript", "footer", "svg", "header", "nav"]):
            tag.decompose()

        # Focus on main content area so sidebar/menu links don't pollute weekly Employment News!
        content_root = (
            soup.select_one("article, main, .entry-content, .post-content, #content, .content")
            or soup
        )
        seen: Set[str] = set()

        # 1. Structured weekly Employment News tables (Organization | Post | Last Date | Link)
        for tr in content_root.find_all("tr"):
            cells = [re.sub(r"\s+", " ", td.get_text(" ", strip=True)) for td in tr.find_all(["td", "th"])]
            cells = [c for c in cells if c and len(c) >= 2]
            if len(cells) < 2:
                continue
            header_blob = " ".join(cells[:2]).lower()
            if any(h in header_blob for h in ("organization name", "post name", "board name", "sl. no", "sr. no")):
                continue
            a_el = tr.find("a", href=True)
            href = urljoin(final_u, str(a_el.get("href") or "")) if a_el else final_u
            title_cand = NarrowGovExamFilter.clean_title(" — ".join(cells[:2]))
            if len(title_cand) < 14 or len(title_cand) > 170 or cls.GENERIC_NAV_RX.match(title_cand):
                continue
            if not NarrowGovExamFilter.is_valid_topic(title_cand, " ".join(cells), is_official_govt=True):
                continue
            k = title_cand.lower()
            if k in seen:
                continue
            seen.add(k)
            out.append({
                "title": title_cand,
                "snippet": f"Employment News Weekly ({page_cfg['name']}): {' | '.join(cells[:4])}"[:320],
                "url": href if href.startswith("http") else final_u,
                "source": "Employment News",
                "domain": page_cfg["domain"],
                "source_tier": "employment_news",
                "pub_dt": cur_dt,
            })
            if len(out) >= 18:
                return page_cfg["name"], out

        # 2. Direct job links inside the weekly Employment News article
        for a in content_root.find_all("a", href=True):
            href = str(a.get("href") or "").strip()
            if not href or href.startswith(("#", "javascript:", "mailto:", "tel:")):
                continue
            abs_u = urljoin(final_u, href)
            if not abs_u.startswith(("http://", "https://")):
                continue
            t_clean = NarrowGovExamFilter.clean_title(a.get_text(" ", strip=True))
            if len(t_clean) < 16 or len(t_clean) > 165 or cls.GENERIC_NAV_RX.match(t_clean):
                continue
            if not NarrowGovExamFilter.is_valid_topic(t_clean, "", is_official_govt=True):
                continue
            k = t_clean.lower()
            if k in seen:
                continue
            seen.add(k)
            out.append({
                "title": t_clean,
                "snippet": f"Employment News Weekly Listing via {page_cfg['name']}",
                "url": abs_u,
                "source": "Employment News",
                "domain": page_cfg["domain"],
                "source_tier": "employment_news",
                "pub_dt": cur_dt,
            })
            if len(out) >= 18:
                break

        return page_cfg["name"], out

    @classmethod
    def harvest_all(cls, cur_dt: datetime) -> Tuple[List[Dict[str, Any]], Dict[str, str]]:
        """Runs all 4 official Employment News & Rojgar Samachar layers in parallel."""
        all_items: List[Dict[str, Any]] = []
        telemetry: Dict[str, str] = {}
        yr = cur_dt.year
        mon = cur_dt.strftime("%B")

        # Layer 1: Direct ASPX scrape of employmentnews.gov.in & rojgarsamachar.gov.in
        def _direct_govt(portal: Dict[str, Any]) -> Tuple[str, List[Dict[str, Any]], str]:
            for page_u in portal["urls"]:
                st, final_u, html_txt = smart_http_get(page_u, timeout=11, prefer_cffi=True)
                if 200 <= st < 400 and html_txt:
                    found = cls.scrape_official_aspx_page(html_txt, final_u, portal, cur_dt)
                    if found:
                        return portal["name"], found, f"L1_DIRECT_ASPX({len(found)})"
            return portal["name"], [], "L1_DIRECT_0"

        # Layer 2 & 3: Targeted DuckDuckGo + Bing Web Search (strictly .gov.in + approved job portals ONLY!)
        web_tasks = [
            ("EmpNews_DDG_Gov", cls.search_ddg_web, f"site:employmentnews.gov.in recruitment OR vacancy OR jobs {yr}", {"employmentnews.gov.in"}, "Employment News"),
            ("EmpNews_Bing_Gov", cls.search_bing_web, f"site:employmentnews.gov.in recruitment OR vacancy OR jobs {yr}", {"employmentnews.gov.in"}, "Employment News"),
            ("Rojgar_DDG_Gov", cls.search_ddg_web, f"site:rojgarsamachar.gov.in recruitment OR vacancy OR bharti {yr}", {"rojgarsamachar.gov.in"}, "Rojgar Samachar"),
            ("Rojgar_Bing_Gov", cls.search_bing_web, f"site:rojgarsamachar.gov.in recruitment OR vacancy OR bharti {yr}", {"rojgarsamachar.gov.in"}, "Rojgar Samachar"),
            ("EmpNews_DDG_Weekly", cls.search_ddg_web, f'"Employment News" {mon} {yr} recruitment OR vacancy site:freejobalert.com OR site:govtjobguru.in OR site:sarkarinaukriexams.com OR site:jobrasta.com', ALL_APPROVED_DOMAINS, "Employment News"),
            ("EmpNews_Bing_Weekly", cls.search_bing_web, f'"Employment News" {yr} recruitment OR vacancy site:freejobalert.com OR site:sarkariujala.com OR site:sarkarialert.net OR site:sarkariprep.in', ALL_APPROVED_DOMAINS, "Employment News"),
            ("Rojgar_Bing_Weekly", cls.search_bing_web, f'"Rojgar Samachar" {yr} recruitment OR bharti site:freejobalert.com OR site:sarkariujala.com OR site:sarkaridishayen.com OR site:govtjobguru.in', ALL_APPROVED_DOMAINS, "Rojgar Samachar"),
        ]

        if OFFLINE_DRY_RUN:
            return all_items, telemetry

        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            futs_direct = [ex.submit(_direct_govt, p) for p in OFFICIAL_GOVT_PORTALS]
            futs_weekly = [ex.submit(cls.scrape_weekly_employment_news_page, w, cur_dt) for w in EMPLOYMENT_NEWS_WEEKLY_PAGES]
            futs_web = [(lbl, ex.submit(fn, q, doms, sname, cur_dt)) for lbl, fn, q, doms, sname in web_tasks]

            for fut in futs_direct:
                try:
                    nm, items, tag = fut.result()
                    all_items.extend(items)
                    telemetry[nm] = tag
                except Exception:
                    pass

            weekly_total = 0
            for fut in futs_weekly:
                try:
                    wnm, witems = fut.result()
                    all_items.extend(witems)
                    weekly_total += len(witems)
                    if witems:
                        telemetry[f"WeeklyEmp({wnm})"] = str(len(witems))
                except Exception:
                    pass

            web_total = 0
            for lbl, fut in futs_web:
                try:
                    items = fut.result()
                    all_items.extend(items)
                    web_total += len(items)
                    if items:
                        telemetry[lbl] = str(len(items))
                except Exception:
                    pass

        telemetry["TOTAL_OFFICIAL_EMP"] = f"{len(all_items)} (weekly_pages={weekly_total}, ddg_bing_web={web_total})"
        return all_items, telemetry

# ==============================================================================
# SKYDIVE AI: CROSS-PORTAL CLUSTERING, GOOGLE POPULARITY BOOST & TIER SCORING
# ==============================================================================
class SkydiveVelocityClusterer:
    @staticmethod
    def jaccard(a: Set[str], b: Set[str]) -> float:
        if not a or not b:
            return 0.0
        u = len(a | b)
        return (len(a & b) / u) if u else 0.0

    @classmethod
    def cluster_and_score(
        cls,
        raw_signals: List[Dict[str, Any]],
        gt_token_sets: List[Set[str]],
        scrape_dt: datetime,
        scrape_epoch_ms: int,
    ) -> Tuple[List[Dict[str, Any]], int]:
        clusters: List[Dict[str, Any]] = []

        for sig in raw_signals:
            title = NarrowGovExamFilter.clean_title(sig.get("title", ""))
            snippet = clean_utf8(sig.get("snippet", ""))[:360]
            sig_url_chk = str(sig.get("url") or "")
            is_govt = (
                sig.get("source_tier") == "employment_news"
                or bool(EMPLOYMENT_NEWS_SIGNAL_RE.search(f"{title} {snippet} {sig_url_chk}"))
            )
            if not NarrowGovExamFilter.is_valid_topic(title, snippet, is_official_govt=is_govt):
                continue

            cat = sig.get("category") or NarrowGovExamFilter.classify(title, snippet)
            intent = NarrowGovExamFilter.intent_of(title, cat)
            tokens = NarrowGovExamFilter.core_tokens(title)
            if len(tokens) < 2:
                continue

            matched = None
            for cl in clusters:
                if cl["intent"] != intent:
                    continue
                if cls.jaccard(tokens, cl["tokens"]) >= 0.48:
                    matched = cl
                    break

            src_name = str(sig.get("source") or "JobPortal")
            src_url = str(sig.get("url") or "").strip()
            pub_dt: datetime = sig.get("pub_dt") or scrape_dt

            if matched:
                matched["tokens"] |= tokens
                if is_govt:
                    matched["source_tier"] = "employment_news"
                if src_name not in matched["sources"]:
                    matched["sources"].append(src_name)
                if src_url and src_url not in matched["source_urls"]:
                    matched["source_urls"].append(src_url)
                if pub_dt > matched["pub_dt"]:
                    matched["pub_dt"] = pub_dt
                # Prefer clean English title over regional Marathi/Bengali title when same exam matches!
                if is_ascii_english_heavy(title) and not is_ascii_english_heavy(matched["title"]):
                    matched["title"] = title
                    matched["slug"] = NarrowGovExamFilter.make_slug(title, cat)
                if len(snippet) > len(matched["snippet"]):
                    matched["snippet"] = snippet
            else:
                clusters.append({
                    "title": title,
                    "category": cat,
                    "intent": intent,
                    "slug": NarrowGovExamFilter.make_slug(title, cat),
                    "tokens": set(tokens),
                    "snippet": snippet,
                    "sources": [src_name],
                    "source_urls": [src_url] if src_url else [],
                    "source_tier": "employment_news" if is_govt else "job_portal",
                    "pub_dt": pub_dt,
                })

        # Check live Google Suggest demand pulse ONLY on top multi-portal candidates (fast parallel)
        clusters.sort(key=lambda c: (1 if c["source_tier"] == "employment_news" else 0, len(c["sources"])), reverse=True)
        suggest_hits: Dict[str, bool] = {}
        top_for_suggest = [c for c in clusters[:18] if c["source_tier"] != "employment_news"]
        if top_for_suggest and not OFFLINE_DRY_RUN:
            with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
                fmap = {ex.submit(GoogleSearchDemandPulse.check_google_suggest_active, c["title"], scrape_dt.year): c["slug"] for c in top_for_suggest}
                for fut in concurrent.futures.as_completed(fmap):
                    try:
                        suggest_hits[fmap[fut]] = bool(fut.result())
                    except Exception:
                        pass

        out: List[Dict[str, Any]] = []
        permanently_dropped_low = 0
        scrape_date_iso = scrape_dt.strftime("%Y-%m-%d")
        scrape_date_display = scrape_dt.strftime("%d %b %Y")
        scrape_ts_ist = scrape_dt.strftime("%d %b %Y, %I:%M:%S %p IST")

        for idx, cl in enumerate(clusters):
            is_govt = cl["source_tier"] == "employment_news"
            age_min = max(1, int((scrape_dt - cl["pub_dt"]).total_seconds() // 60))
            in_gt = GoogleSearchDemandPulse.is_in_google_trends(cl["tokens"], gt_token_sets)
            in_suggest = bool(suggest_hits.get(cl["slug"], False))

            # Transparent Real-Time Popularity Score (0-100):
            #   Recency (max 28) + Multi-Portal Consensus (max 36) + Google Trends (25) + Google Suggest (12) + Action Signal (8)
            recency_pts = 28 if age_min <= 120 else (22 if age_min <= 360 else (16 if age_min <= 720 else 10))
            src_pts = min(36, len(cl["sources"]) * 12)
            gt_pts = 25 if in_gt else 0
            sug_pts = 12 if in_suggest else 0
            action_pts = 8 if re.search(r"\b(out|released|declared|apply|admit\s*card|result|answer\s*key|notification)\b", cl["title"], re.I) else 3
            score = min(100, recency_pts + src_pts + gt_pts + sug_pts + action_pts)

            # STRICT PERMANENT DELETE RULE:
            #   - Employment News / Rojgar Samachar -> ZERO score gate (ALWAYS KEPT!)
            #   - Approved Job Portals -> Score < 30 PERMANENTLY DELETED (never stored anywhere!)
            if (not is_govt) and (score < MIN_PORTAL_SCORE):
                permanently_dropped_low += 1
                continue

            if is_govt:
                heat = "🏛️ Official Employment News (0-Limit)"
                priority_tier = 1
            elif score >= HIGH_PRIORITY_SCORE:
                heat = "🔥 High Priority (50+ Search Viral)" if (in_gt or in_suggest) else "⚡ High Priority (50+)"
                priority_tier = 2
            else:
                heat = "📈 Active Portal (30–49)"
                priority_tier = 3

            out.append({
                "id": hashlib.sha1(f"{scrape_date_iso}::{cl['slug']}".encode("utf-8")).hexdigest()[:14],
                "slug": cl["slug"],
                "title": cl["title"],
                "category": cl["category"],
                "intent": cl["intent"],
                "snippet": cl["snippet"],
                "source_tier": cl["source_tier"],
                "priority_tier": priority_tier,
                "trend_score": score,
                "trend_heat": heat,
                "google_search_trending": bool(in_gt or in_suggest),
                "in_last_2_hours": age_min <= 120,
                "date_iso": scrape_date_iso,
                "date_display": scrape_date_display,
                "fetched_at_ist": scrape_ts_ist,
                "fetched_epoch_ms": scrape_epoch_ms - idx,
                "published_at_ist": cl["pub_dt"].strftime("%d %b %Y, %I:%M %p IST"),
                "sources": cl["sources"][:6],
                "sources_count": len(cl["sources"]),
                "primary_url": cl["source_urls"][0] if cl["source_urls"] else "",
                "backup_url": cl["source_urls"][1] if len(cl["source_urls"]) > 1 else "",
                "keywords": NarrowGovExamFilter.extract_keywords(cl["title"], cl["category"]),
            })

        # Priority Sort: Official Employment News -> 50+ High Priority -> 30-49 Active Portals
        out.sort(key=lambda x: (-x["priority_tier"], x["trend_score"], x["fetched_epoch_ms"]), reverse=True)
        return out[:MAX_ITEMS_PER_DAY], permanently_dropped_low


# ==============================================================================
# DEVINE AI: STRICT 48-HOUR PERMANENT PURGE + AUTO-HIDE LIVE + UI STATUS TAGGING
# ==============================================================================
class Devine48HourPurgeAuditor:
    @staticmethod
    def assign_ui_status(item: Dict[str, Any], rev_match: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """Assigns exact color-coded UI bucket for Admin Panel clickable filter boxes."""
        is_govt = item.get("source_tier") == "employment_news"
        score = int(item.get("trend_score") or 0)

        if rev_match:
            v_sc = int(rev_match.get("verification_score") or 0)
            blockers = rev_match.get("blockers") or []
            if v_sc >= 100 and not blockers:
                item["ui_status_bucket"] = "ready_100"
                item["ui_status_label"] = "100% Verified Ready to Publish"
                item["verification_score"] = 100
                return item
            if blockers:
                item["ui_status_bucket"] = "manual_hold"
                item["ui_status_label"] = f"Manual Check Hold ({v_sc}/100)"
                item["verification_score"] = v_sc
                item["verification_blockers"] = blockers[:4]
                return item

        if is_govt:
            item["ui_status_bucket"] = "official_emp"
            item["ui_status_label"] = "Employment News / Rojgar Samachar"
        elif score >= HIGH_PRIORITY_SCORE:
            item["ui_status_bucket"] = "high_50"
            item["ui_status_label"] = f"High Priority ({score}/100)"
        else:
            item["ui_status_bucket"] = "portal_30"
            item["ui_status_label"] = f"Active Portal ({score}/100)"
        return item

    @classmethod
    def purge_merge_and_tag(
        cls,
        existing_items: List[Dict[str, Any]],
        fresh_items: List[Dict[str, Any]],
        live_index: List[Dict[str, Any]],
        review_index: List[Dict[str, Any]],
        cur_dt: datetime,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, List[Dict[str, Any]]], Dict[str, int]]:
        cutoff_ms = int((cur_dt - timedelta(hours=RETENTION_HOURS)).timestamp() * 1000)
        allowed_dates = {
            cur_dt.strftime("%Y-%m-%d"),
            (cur_dt - timedelta(days=1)).strftime("%Y-%m-%d"),
        }

        merged_by_slug: Dict[str, Dict[str, Any]] = {}
        stats = {"purged_older_than_48h": 0, "purged_below_threshold": 0, "hidden_already_live": 0}

        # 1. Retain ONLY non-expired (<48h), approved-tier, threshold-passing, unpublished existing items
        for it in existing_items:
            if not isinstance(it, dict) or not it.get("slug") or not it.get("title"):
                continue
            f_ms = int(it.get("fetched_epoch_ms") or 0)
            d_iso = str(it.get("date_iso") or "")
            if f_ms < cutoff_ms or d_iso not in allowed_dates:
                stats["purged_older_than_48h"] += 1
                continue

            # Purge legacy general news or < threshold items permanently
            tier = str(it.get("source_tier") or "")
            sc = int(it.get("trend_score") or 0)
            if tier == "employment_news":
                pass
            elif tier == "job_portal":
                if sc < MIN_PORTAL_SCORE:
                    stats["purged_below_threshold"] += 1
                    continue
            else:
                # Legacy un-tiered news item -> drop if < 50 or non-approved source
                if sc < HIGH_PRIORITY_SCORE:
                    stats["purged_below_threshold"] += 1
                    continue

            intent = str(it.get("intent") or NarrowGovExamFilter.intent_of(str(it["title"]), str(it.get("category") or "")))
            if match_in_index(str(it["title"]), intent, live_index):
                stats["hidden_already_live"] += 1
                continue

            merged_by_slug[f"{it['slug']}__{intent}"] = it

        # 2. Merge fresh items (cross-day dedup prevents Today + Yesterday duplicate!)
        for it in fresh_items:
            intent = it["intent"]
            if match_in_index(it["title"], intent, live_index):
                stats["hidden_already_live"] += 1
                continue
            k = f"{it['slug']}__{intent}"
            if k in merged_by_slug:
                prev = merged_by_slug[k]
                srcs = list(dict.fromkeys((it.get("sources") or []) + (prev.get("sources") or [])))[:6]
                it["sources"] = srcs
                it["sources_count"] = len(srcs)
                if prev.get("source_tier") == "employment_news":
                    it["source_tier"] = "employment_news"
                    it["priority_tier"] = 1
                if not it.get("primary_url") and prev.get("primary_url"):
                    it["primary_url"] = prev["primary_url"]
                if not it.get("backup_url") and prev.get("backup_url"):
                    it["backup_url"] = prev["backup_url"]
                # Score can grow across runs when more portals pick it up!
                boosted = min(100, max(int(it.get("trend_score", 0)), int(prev.get("trend_score", 0))) + (6 if len(srcs) > int(prev.get("sources_count", 1)) else 0))
                it["trend_score"] = boosted
                if it["source_tier"] != "employment_news" and boosted >= HIGH_PRIORITY_SCORE:
                    it["priority_tier"] = 2
            merged_by_slug[k] = it

        # 3. Assign color-coded UI buckets from review queue status
        tagged: List[Dict[str, Any]] = []
        for it in merged_by_slug.values():
            intent = str(it.get("intent") or NarrowGovExamFilter.intent_of(str(it["title"]), str(it.get("category") or "")))
            rev_m = match_in_index(str(it["title"]), intent, review_index)
            tagged.append(cls.assign_ui_status(it, rev_m))

        # 4. Group into exact 2 IST date columns (Priority: ready_100 -> official_emp -> 50+ -> 30-49 -> latest timestamp)
        bucket_rank = {"ready_100": 5, "official_emp": 4, "high_50": 3, "manual_hold": 2, "portal_30": 1}
        date_columns: Dict[str, List[Dict[str, Any]]] = {}
        for d_iso in sorted(allowed_dates, reverse=True):
            col_items = [x for x in tagged if x.get("date_iso") == d_iso]
            col_items.sort(
                key=lambda x: (
                    bucket_rank.get(str(x.get("ui_status_bucket") or ""), 0),
                    int(x.get("trend_score") or 0),
                    int(x.get("fetched_epoch_ms") or 0),
                ),
                reverse=True,
            )
            date_columns[d_iso] = col_items[:MAX_ITEMS_PER_DAY]

        final_flat = [x for d_iso in sorted(date_columns.keys(), reverse=True) for x in date_columns[d_iso]]
        return final_flat, date_columns, stats


# ==============================================================================
# MAIN ENGINE ORCHESTRATOR
# ==============================================================================
def run_engine() -> int:
    cur_dt = now_ist()
    cur_ms = now_epoch_ms()
    print(f"[BOOT] SNB Today Trending 21-Portal + 4-Layer Official Employment News Engine (V5.1) | IST: {now_ist_str()}")

    old_doc = load_json_safe(OUTPUT_JSON_PATH, {})
    prior_items = old_doc.get("items") if isinstance(old_doc, dict) and isinstance(old_doc.get("items"), list) else []

    live_index = load_live_posts_index()
    review_index = load_review_queue_status_index()
    print(f"[INDEX] Live posts loaded (auto-hide): {len(live_index)} | Review queue items: {len(review_index)}")

    # 1. Fetch background Google Trends India demand tokens (NEVER adds news links!)
    gt_token_sets = GoogleSearchDemandPulse.fetch_google_trends_token_sets()
    print(f"[DEMAND] Loaded {len(gt_token_sets)} live Google Trends India demand signals (background boost only)")

    # 2A. Targeted 4-Layer Official Employment News & Rojgar Samachar Harvest (Direct ASPX + DDG Web + Bing Web + Weekly Pages)
    raw_signals: List[Dict[str, Any]] = []
    portal_telemetry: Dict[str, str] = {}
    emp_signals, emp_telemetry = OfficialEmploymentNewsHarvester.harvest_all(cur_dt)
    raw_signals.extend(emp_signals)
    print(f"[OFFICIAL EMP NEWS] Harvested {len(emp_signals)} signals | Telemetry: {emp_telemetry}")

    # 2B. Parallel 3-layer scrape of ALL 19 Approved Dedicated Job Portals (incl. FreeJobAlert)
    all_portals = OFFICIAL_GOVT_PORTALS + APPROVED_JOB_PORTALS
    if not OFFLINE_DRY_RUN:
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
            futs = [ex.submit(ApprovedPortalHarvester.fetch_single_portal, p, cur_dt) for p in APPROVED_JOB_PORTALS]
            for fut in concurrent.futures.as_completed(futs):
                try:
                    p_name, p_items, layer = fut.result()
                    raw_signals.extend(p_items)
                    portal_telemetry[p_name] = f"{len(p_items)} ({layer})"
                except Exception as exc:
                    print(f"[WARN] Portal worker error: {exc}")

    emp_ok = 0
    if any(x.get("source") == "Employment News" for x in emp_signals):
        emp_ok += 1
        portal_telemetry["Employment News"] = f"{sum(1 for x in emp_signals if x.get('source') == 'Employment News')} (4-Layer)"
    else:
        portal_telemetry["Employment News"] = "0 (blocked)"
    if any(x.get("source") == "Rojgar Samachar" for x in emp_signals):
        emp_ok += 1
        portal_telemetry["Rojgar Samachar"] = f"{sum(1 for x in emp_signals if x.get('source') == 'Rojgar Samachar')} (4-Layer)"
    else:
        portal_telemetry["Rojgar Samachar"] = "0 (blocked)"

    ok_portals = sum(1 for v in portal_telemetry.values() if not v.startswith("0 "))
    print(f"[SCAN] Collected {len(raw_signals)} fresh signals from {ok_portals}/{len(all_portals)} approved portals (ZERO general news sites!)")

    # 3. Cluster, boost with Google search popularity, & permanently drop <30 non-govt items
    fresh_items, dropped_low_fresh = SkydiveVelocityClusterer.cluster_and_score(
        raw_signals, gt_token_sets, cur_dt, cur_ms
    )
    print(f"[CLUSTER] Kept {len(fresh_items)} qualified trends | Permanently deleted {dropped_low_fresh} portal items (<{MIN_PORTAL_SCORE} score)")

    # 4. Strict 48h permanent delete + auto-hide already-live + assign UI color buckets
    final_items, date_columns, p_stats = Devine48HourPurgeAuditor.purge_merge_and_tag(
        prior_items, fresh_items, live_index, review_index, cur_dt
    )

    # Compute color-coded filter counts for Admin Panel boxes
    ui_counts = {
        "all": len(final_items),
        "ready_100": sum(1 for x in final_items if x.get("ui_status_bucket") == "ready_100"),
        "official_emp": sum(1 for x in final_items if x.get("ui_status_bucket") == "official_emp"),
        "high_50": sum(1 for x in final_items if x.get("ui_status_bucket") == "high_50"),
        "portal_30": sum(1 for x in final_items if x.get("ui_status_bucket") == "portal_30"),
        "manual_hold": sum(1 for x in final_items if x.get("ui_status_bucket") == "manual_hold"),
    }

    cols_meta = []
    today_iso = cur_dt.strftime("%Y-%m-%d")
    yest_iso = (cur_dt - timedelta(days=1)).strftime("%Y-%m-%d")
    for d_iso in sorted(date_columns.keys(), reverse=True):
        d_obj = datetime.strptime(d_iso, "%Y-%m-%d")
        day_tag = "Today" if d_iso == today_iso else ("Yesterday" if d_iso == yest_iso else d_obj.strftime("%d %b"))
        cols_meta.append({
            "date_iso": d_iso,
            "date_display": d_obj.strftime("%d %b %Y"),
            "day_label": f"{day_tag} ({d_obj.strftime('%d %b %Y')})",
            "count": len(date_columns[d_iso]),
            "items": date_columns[d_iso],
        })

    payload = {
        "schema_version": "5.0",
        "engine": "SNB 21-Portal + Official Employment News Engine (Zero General News)",
        "retention_hours": RETENTION_HOURS,
        "retention_days": 2,
        "min_portal_score": MIN_PORTAL_SCORE,
        "high_priority_score": HIGH_PRIORITY_SCORE,
        "last_synced_ist": now_ist_str(),
        "last_synced_epoch_ms": cur_ms,
        "total_active_2day": len(final_items),
        "permanently_deleted_older_than_2days": p_stats["purged_older_than_48h"],
        "permanently_deleted_below_score": dropped_low_fresh + p_stats["purged_below_threshold"],
        "hidden_already_live_count": p_stats["hidden_already_live"],
        "ui_bucket_counts": ui_counts,
        "portals_responded": f"{ok_portals}/{len(all_portals)}",
        "date_columns": cols_meta,
        "items": final_items,
    }

    if not OFFLINE_DRY_RUN:
        safe_write_json(OUTPUT_JSON_PATH, payload, compact=False)

    print(
        f"[DONE] Saved {len(final_items)} unpublished active 2-day trends | UI counts: {ui_counts} | "
        f"Hidden already-live: {p_stats['hidden_already_live']} | Permanently deleted: "
        f"{p_stats['purged_older_than_48h']} (>48h) + {dropped_low_fresh + p_stats['purged_below_threshold']} (<{MIN_PORTAL_SCORE} score) — 0 trash."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(run_engine())
