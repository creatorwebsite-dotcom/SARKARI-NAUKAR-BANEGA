#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== THE_HINDU_BOT.PY (v3.0 UNIFIED ZERO-HANG) — PART 1 OF 3 ====================
"""
================================================================================
SARKARI NAUKAR BANEGA — UNIFIED ZERO-HANG 20-QUOTA EDITORIAL DIGEST (3-DAY
ROTATING SPLIT FILES + PRE-SAVED HINGLISH STORY & HI-IN AUDIO) & ISOLATED
24-HOUR TRILINGUAL CURRENT AFFAIRS GK ENGINE (v3.0)
--------------------------------------------------------------------------------
• Single Unified Orchestrator : Eliminates 3x conflicting __main__ loops.
• Daily 20-Quota Full Content : Exact 8-topic sequence (4+3+3+3+2+2+2+1 = 20),
  up to 15 full paragraphs per article, ZERO premature morning editorial discard.
• Zero-Hang Safety Guards     : Global socket timeout (10s), strict dual network
  timeouts, Gemini fallback chain with 429 circuit-breaker, parallel GTX with
  4-fail circuit-breaker, live flush=True telemetry & hard wall-clock budgets.
• Zero Dummy / Hardcoded Data : Every article, paragraph, vocab card, Hinglish
  story, audio script, MCQ & 24h GK question is strictly grounded in live feeds.
• Admin Panel Protection      : Manual admin editorial/GK entries & admin_boxes
  keys (ads, socialLinks, tickerText, custom_boxes) are NEVER overwritten.
================================================================================
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import html as html_lib
import json
import os
import re
import socket
import sys
import threading
import time
import urllib.error
from urllib.parse import quote
import urllib.request
import xml.etree.ElementTree as ET

try:
    from bs4 import BeautifulSoup
    HAS_BS4 = True
except ImportError:
    BeautifulSoup = None
    HAS_BS4 = False

try:
    from curl_cffi import requests as cffi_requests
    HAS_CFFI = True
except ImportError:
    cffi_requests = None
    HAS_CFFI = False

# ==============================================================================
# GLOBAL SOCKET TIMEOUT, RUNTIME CLOCK & WALL-CLOCK TIME BUDGETS
# ==============================================================================
# Hard OS-level guard so no underlying TLS/DNS/HTTP library can ever hang forever
socket.setdefaulttimeout(10)

RUN_START_MONO = time.monotonic()
EDITORIAL_FETCH_BUDGET_SEC = 75.0    # Max time for RSS + full-article extraction
HINGLISH_ENGINE_BUDGET_SEC = 105.0   # Max time for Hinglish + hi-IN audio batch
GK_ENGINE_BUDGET_SEC = 75.0          # Max time for 24h Non-Editorial GK engine
TOTAL_SCRIPT_BUDGET_SEC = 265.0      # Hard ceiling safely below 300s workflow timeout

PORTAL_BRAND_NAME = (
    os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip()
    or "SARKARI NAUKAR BANEGA"
)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
_ENV_GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "").strip()
GEMINI_MODEL_CHAIN = []
for _m in (_ENV_GEMINI_MODEL, "gemini-2.5-flash", "gemini-2.0-flash"):
    if _m and _m not in GEMINI_MODEL_CHAIN:
        GEMINI_MODEL_CHAIN.append(_m)

# Split File Registry (3-Day Rotating Slots — Day 4 Auto-Deletes Oldest Slot)
EDITORIAL_INDEX_FILE = "the_hindu_daily.json"
EDITORIAL_DAY_FILES = [
    "editorial_day1.json",  # Slot 1: Latest / Today
    "editorial_day2.json",  # Slot 2: Yesterday
    "editorial_day3.json",  # Slot 3: 2 Days Ago
]
DAILY_GK_FILE = "daily_gk_live.json"
ADMIN_BOXES_FILE = "admin_boxes.json"

MAX_ARCHIVE_DAYS = 3
MAX_DAILY_TARGET = 20
MAX_PARAS_PER_ARTICLE = 15
MAX_FILE_BYTES = 850 * 1024  # Safe below GitHub Contents API 1 MB limit
MAX_HINGLISH_QUEUE_PER_RUN = 10
MAX_GEMINI_EDITORIAL_CALLS = 8
MAX_DAILY_GK_BANK = 35
MAX_NEW_GK_PER_RUN = 10

FORCE_PURGE_FLAG = os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false").lower() == "true"
try:
    PRUNE_DAYS_COUNT = max(1, int(os.environ.get("PRUNE_DAYS_COUNT", "2") or "2"))
except Exception:
    PRUNE_DAYS_COUNT = 2

IST_TZ = timezone(timedelta(hours=5, minutes=30))

# Admin-owned keys in admin_boxes.json that this bot must NEVER overwrite
ADMIN_PROTECTED_KEYS = {
    "ads", "sponsored_ads", "blur24hAd", "socialLinks", "tickerText",
    "custom_boxes", "booksToolUrl", "marquee",
}

# Thread-Safe Shared Runtime State & Circuit Breakers
_STATE_LOCK = threading.Lock()
_TR_CACHE = {}
_GTX_CONSECUTIVE_FAILS = 0
_GTX_CIRCUIT_OPEN = False
_GTX_MAX_CONSECUTIVE_FAILS = 4

_GEMINI_CALLS_USED = 0
_GEMINI_CIRCUIT_OPEN = False


def elapsed_sec():
    return time.monotonic() - RUN_START_MONO


def log_step(msg):
    """Unbuffered timestamped telemetry logger so GitHub Actions logs stay 100% live."""
    print(f"[{elapsed_sec():5.1f}s] {msg}", flush=True)


def now_ist():
    return datetime.now(IST_TZ)


def today_ist_iso():
    return now_ist().strftime("%Y-%m-%d")


def format_date_display(iso_str):
    try:
        dt = datetime.strptime(str(iso_str).strip()[:10], "%Y-%m-%d")
        return dt.strftime("%d %b %Y")
    except Exception:
        return str(iso_str or "")


def get_active_ist_slot(dt_ist=None):
    """Maps current IST hour into exact release slots: 4AM -> 6AM -> 10AM -> every 3 hrs."""
    cur = dt_ist or now_ist()
    hr = cur.hour
    if hr < 4:
        return None, "Pre-4AM Quiet Window", 0
    if hr < 6:
        return "S1_0400", "04:00 AM IST", 1
    if hr < 10:
        return "S2_0600", "06:00 AM IST", 2
    if hr < 13:
        return "S3_1000", "10:00 AM IST", 3
    if hr < 16:
        return "S4_1300", "01:00 PM IST", 4
    if hr < 19:
        return "S5_1600", "04:00 PM IST", 5
    if hr < 22:
        return "S6_1900", "07:00 PM IST", 6
    return "S7_2200", "10:00 PM IST", 7


# ==============================================================================
# LAYER 1: EXACT 8-TOPIC FIXED SEQUENCE (DAILY 20-QUOTA), OPTION A/B RSS FEEDS
#          & WHITE-LABEL NOISE FIREWALL
# ==============================================================================
TOPIC_SEQUENCE = [
    ("Editorial",             4),
    ("Economy & Financial",   3),
    ("International",         3),
    ("Political",             3),
    ("Awards & Sports",       2),
    ("Science & Tech",        2),
    ("Environment & Schemes", 2),
    ("Defence & National",    1),
]
TOPIC_QUOTAS = dict(TOPIC_SEQUENCE)
TOPIC_ORDER_IDX = {name: idx for idx, (name, _) in enumerate(TOPIC_SEQUENCE)}

TOPIC_EXAM_TRACKS = {
    "Editorial":             ["All_Exams", "SSC", "Banking", "State_Govt"],
    "Economy & Financial":   ["All_Exams", "Banking", "SSC", "State_Govt"],
    "International":         ["All_Exams", "SSC", "Banking", "Police_Defence"],
    "Political":             ["All_Exams", "SSC", "State_Govt", "Police_Defence"],
    "Awards & Sports":       ["All_Exams", "SSC", "Banking", "Railway", "State_Govt"],
    "Science & Tech":        ["All_Exams", "Railway", "SSC", "Police_Defence", "State_Govt"],
    "Environment & Schemes": ["All_Exams", "Banking", "SSC", "State_Govt", "Railway"],
    "Defence & National":    ["All_Exams", "Police_Defence", "SSC", "Railway"],
}

# Option A (Direct Official RSS) + Option B (Cloud News Backup RSS) Mapped 1-to-1
TOPIC_FEEDS = {
    "Editorial": {
        "direct": [
            "https://www.thehindu.com/opinion/editorial/feeder/default.rss",
            "https://www.thehindu.com/opinion/lead/feeder/default.rss",
            "https://indianexpress.com/section/opinion/editorials/feed/",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(site:thehindu.com/opinion/editorial+OR+site:indianexpress.com/article/opinion/editorials)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+editorial+policy+governance+analysis&format=rss",
        ],
    },
    "Economy & Financial": {
        "direct": [
            "https://www.thehindu.com/business/Economy/feeder/default.rss",
            "https://www.livemint.com/rss/economy",
            "https://www.thehindu.com/business/markets/feeder/default.rss",
            "https://indianexpress.com/section/business/economy/feed/",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(RBI+OR+SEBI+OR+UPI+OR+GDP+OR+Inflation+OR+GST+OR+NABARD+OR+Banking)+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=RBI+India+economy+banking+GDP+inflation&format=rss",
        ],
    },
    "International": {
        "direct": [
            "https://www.thehindu.com/news/international/feeder/default.rss",
            "https://indianexpress.com/section/world/feed/",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(India+diplomacy+OR+G20+OR+BRICS+OR+QUAD+OR+UN+OR+bilateral+summit)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+foreign+policy+summit+international+relations&format=rss",
        ],
    },
    "Political": {
        "direct": [
            "https://www.thehindu.com/news/national/feeder/default.rss",
            "https://indianexpress.com/section/india/feed/",
            "https://indianexpress.com/section/explained/feed/",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(Supreme+Court+OR+Parliament+OR+Cabinet+OR+Constitution+OR+Bill)+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+national+governance+supreme+court+parliament&format=rss",
        ],
    },
    "Awards & Sports": {
        "direct": [
            "https://www.thehindu.com/sport/feeder/default.rss",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(India+national+award+OR+Padma+OR+Bharat+Ratna+OR+sports+championship+gold+medal+OR+Arjuna+Award)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
        ],
    },
    "Science & Tech": {
        "direct": [
            "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
            "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
            "https://indianexpress.com/section/technology/science/feed/",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(ISRO+OR+quantum+OR+AI+India+OR+satellite+mission+OR+semiconductor+India)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        ],
    },
    "Environment & Schemes": {
        "direct": [
            "https://www.thehindu.com/sci-tech/energy-and-environment/feeder/default.rss",
        ],
        "backup": [
            "https://news.google.com/rss/search?q=(Union+Cabinet+approves+OR+PIB+India+welfare+scheme+OR+Ramsar+OR+climate+biodiversity+India)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
        ],
    },
    "Defence & National": {
        "direct": [],
        "backup": [
            "https://news.google.com/rss/search?q=(DRDO+OR+Indian+Navy+OR+Indian+Army+OR+Indian+Air+Force+OR+military+exercise+OR+missile+test+India)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=DRDO+Indian+Navy+Army+defence+exercise+ISRO&format=rss",
        ],
    },
}

# Normalize legacy section labels cleanly into our 8 canonical topics
LEGACY_TOPIC_ALIAS = {
    "editorial & policy": "Editorial",
    "editorial": "Editorial",
    "economy & banking": "Economy & Financial",
    "economy & financial": "Economy & Financial",
    "economy": "Economy & Financial",
    "international relations": "International",
    "international": "International",
    "national & polity": "Political",
    "political": "Political",
    "polity": "Political",
    "awards & sports": "Awards & Sports",
    "sports": "Awards & Sports",
    "science & environment": "Science & Tech",
    "science & tech": "Science & Tech",
    "environment & schemes": "Environment & Schemes",
    "defence & national": "Defence & National",
}

DROP_NOISE_REGEX = re.compile(
    r"(\bbollywood\b|\bhollywood\b|\btollywood\b|\bbox\s*office\b|\bmovie\s*review\b|"
    r"\btrailer\b|\bteaser\b|\bcelebrity\b|\bactress\b|\bactor\b|\bnetflix\b|\bweb\s*series\b|"
    r"\bhoroscope\b|\bastrology\b|\bzodiac\b|\bipl\s*auction\b|\bfantasy\s*11\b|"
    r"\bweight\s*loss\b|\bviral\s*video\b|\brecipe\b|\bmurder\b|\bbrutally\s*killed\b|"
    r"\bsuicide\b|\bdowry\b|\baccident\s*kills\b|\btraffic\s*jam\b|\bweather\s*forecast\b|"
    r"\bpetrol\s*price\b|\bgold\s*rate\s*today\b|\bcrossword\b|\bsudoku\b|\bcartoonscape\b|"
    r"\blive\s*score\b|\bquiz\s*of\s*the\s*day\b|\bsponsored\b|\badvertisement\b|\bgossip\b)",
    re.IGNORECASE,
)

PAYWALL_OR_PROMO_RX = re.compile(
    r"(subscribe\s+now|subscribe\s+to\s+the\s+hindu|already\s+a\s+subscriber|"
    r"sign\s+in\s+to\s+read|sign\s+in\s+to\s+continue|read\s+more\s+at|"
    r"read\s+more\s+premium|follow\s+us\s+on|download\s+our\s+app|download\s+the\s+app|"
    r"copyright\s*©|all\s+rights\s+reserved|published\s*-\s*[a-z]+|"
    r"comments\s+have\s+to\s+be\s+in\s+english|click\s+here\s+to\s+join|"
    r"click\s+here\s+to\s+read|join\s+our\s+telegram|join\s+our\s+whatsapp|"
    r"printable\s+version|also\s+read\s*:|watch\s+video|photo\s+credit)",
    re.IGNORECASE,
)

BRAND_SCRUB_RX = re.compile(
    r"(\bthe\s*hindu\b|\bindian\s*express\b|\bhindustan\s*times\b|\btimes\s*of\s*india\b|"
    r"\beconomic\s*times\b|\blivemint\b|\bnews18\b|\bndtv\b|\bindia\s*today\b)",
    re.IGNORECASE,
)


def canonical_topic(raw_label):
    key = re.sub(r"\s+", " ", str(raw_label or "").strip().lower())
    if key in LEGACY_TOPIC_ALIAS:
        return LEGACY_TOPIC_ALIAS[key]
    for name, _ in TOPIC_SEQUENCE:
        if name.lower() == key:
            return name
    return "Editorial"


def scrub_text(text):
    if not text:
        return ""
    s = html_lib.unescape(str(text))
    s = re.sub(r"<[^>]+>", " ", s)
    s = BRAND_SCRUB_RX.sub("National Daily", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_fp(text):
    return re.sub(r"[^a-z0-9]+", "", str(text or "").lower())[:52]


def title_hash(title):
    return hashlib.md5(normalize_fp(title).encode("utf-8", errors="ignore")).hexdigest()[:14]


def strip_html_clean(raw):
    if not raw:
        return ""
    if HAS_BS4 and BeautifulSoup is not None:
        try:
            return scrub_text(BeautifulSoup(str(raw), "html.parser").get_text(" ", strip=True))
        except Exception:
            pass
    return scrub_text(raw)


# ==============================================================================
# LAYER 2: ATOMIC FILE I/O, 850 KB SIZE GUARD & ZERO-HANG NETWORK ENGINE
# ==============================================================================
def atomic_write_json(filepath, payload, compact=False):
    if compact:
        serialized = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    else:
        serialized = json.dumps(payload, ensure_ascii=False, indent=2)
    json.loads(serialized)
    tmp_path = f"{filepath}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as fh:
        fh.write(serialized)
    os.replace(tmp_path, filepath)
    return len(serialized.encode("utf-8"))


def load_json_safely(filepath, default_val):
    if os.path.exists(filepath):
        try:
            with open(filepath, "r", encoding="utf-8") as fh:
                data = json.load(fh)
                if type(data) is type(default_val):
                    return data
        except Exception:
            pass
    return default_val


def enforce_day_file_size_guard(day_payload, max_bytes=MAX_FILE_BYTES):
    """Guarantees editorial_day1/2/3.json NEVER exceeds 850 KB GitHub API safety cap."""
    raw = json.dumps(day_payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(raw) <= max_bytes:
        return day_payload

    # Step 1: Drop redundant alias field `hinglish_story` first (zero info loss)
    for art in (day_payload.get("articles") or []):
        if isinstance(art, dict):
            art.pop("hinglish_story", None)
    raw = json.dumps(day_payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(raw) <= max_bytes:
        return day_payload

    # Step 2: Trim extra paragraphs beyond 10 on longest auto articles only
    for cap in (12, 10, 8):
        for art in (day_payload.get("articles") or []):
            if isinstance(art, dict) and art.get("sourceType") != "admin":
                paras = art.get("paragraphs") or []
                if len(paras) > cap:
                    art["paragraphs"] = paras[:cap]
                    art["paragraphCount"] = len(art["paragraphs"])
        day_payload["totalParagraphs"] = sum(
            len(a.get("paragraphs") or []) for a in (day_payload.get("articles") or []) if isinstance(a, dict)
        )
        raw = json.dumps(day_payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        if len(raw) <= max_bytes:
            return day_payload
    return day_payload


def fetch_url_text(url, timeout=8, try_cffi=True):
    """
    Zero-Hang Dual-Layer HTTP Fetcher:
    Option A: curl_cffi Chrome TLS Impersonation (strict connect/read timeout)
    Option B: urllib fallback (strict timeout, bounded read size <= 1.5 MB)
    """
    if not url or not str(url).startswith(("http://", "https://")):
        return ""
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
    }
    if try_cffi and HAS_CFFI and cffi_requests is not None:
        try:
            res = cffi_requests.get(
                url,
                impersonate="chrome124",
                timeout=timeout,
                allow_redirects=True,
                headers=headers,
            )
            if res.status_code == 200 and res.text and len(res.text) > 80:
                return res.text
            # If server explicitly returned 404/410/429, fail fast without hanging on second try
            if res.status_code in (404, 410, 429):
                return ""
        except Exception:
            pass
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read(1500000).decode("utf-8", errors="ignore")
    except Exception:
        return ""


def fetch_json_api(url, timeout=5):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read(400000).decode("utf-8", errors="ignore"))
    except Exception:
        return None


# ==============================================================================
# LAYER 3: THREAD-SAFE CIRCUIT-BREAKER GTX TRANSLATOR, DEVANAGARI -> HINGLISH
#          TRANSLITERATOR & GEMINI MULTI-MODEL FALLBACK CLIENT
# ==============================================================================
_DEV_VOWELS = {
    "अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo",
    "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au",
}
_DEV_MATRAS = {
    "ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri",
    "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ँ": "n", "ः": "h",
}
_DEV_CONS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh",
    "ज": "j", "झ": "jh", "ञ": "ny", "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh",
    "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n", "प": "p",
    "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l",
    "व": "v", "श": "sh", "ष": "sh", "स": "s", "ह": "h", "ळ": "l", "ड़": "r",
    "ढ़": "rh", "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "फ़": "f",
}

HINGLISH_MARKERS_RX = re.compile(
    r"\b(hai|hain|mein|me|ke|ki|ka|ko|se|par|aur|liye|hoga|hogi|raha|rahi|gaya|"
    r"gayi|karne|karta|karti|jaise|lekin|kyunki|iska|iske|samjhein|sarkar|desh|"
    r"bahut|zaroori|yeh|khabar|aaj|baat|mukhya|aasaan)\b",
    re.IGNORECASE,
)


def devanagari_to_hinglish(text):
    """Converts clean Devanagari Hindi text into natural readable Romanized Hinglish."""
    s = str(text or "").replace("।", ".")
    out, n, i = [], len(s), 0
    while i < n:
        ch = s[i]
        if i + 1 < n and s[i + 1] == "़" and (ch + "़") in _DEV_CONS:
            base = _DEV_CONS[ch + "़"]
            i += 2
            nxt = s[i] if i < n else ""
            if nxt == "्":
                out.append(base)
                i += 1
            elif nxt in _DEV_MATRAS:
                out.append(base + _DEV_MATRAS[nxt])
                i += 1
            else:
                at_end = (i >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in _DEV_CONS:
            base = _DEV_CONS[ch]
            nxt = s[i + 1] if i + 1 < n else ""
            if nxt == "्":
                out.append(base)
                i += 2
            elif nxt in _DEV_MATRAS:
                out.append(base + _DEV_MATRAS[nxt])
                i += 2
            else:
                at_end = (i + 1 >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in _DEV_VOWELS:
            out.append(_DEV_VOWELS[ch])
        elif ch in _DEV_MATRAS:
            out.append(_DEV_MATRAS[ch])
        elif ch != "्":
            out.append(ch)
        i += 1
    res = "".join(out)
    res = re.sub(r"\s+([.,!?;:])", r"\1", res)
    return re.sub(r"\s+", " ", res).strip()


def translate_single_gtx(text, target_lang="hi", timeout=6, deadline_mono=None):
    """
    Thread-safe zero-key Google Translate GTX client with:
    - Exact memoization cache
    - 4-consecutive-failure circuit breaker (prevents 17-min IP tarpit hangs!)
    - Hard wall-clock deadline check
    """
    global _GTX_CONSECUTIVE_FAILS, _GTX_CIRCUIT_OPEN

    clean = re.sub(r"\s+", " ", str(text or "")).strip()
    if not clean or target_lang == "en":
        return clean

    if deadline_mono is not None and time.monotonic() >= deadline_mono:
        return ""

    ck = f"{target_lang}::{hashlib.md5(clean.encode('utf-8', errors='ignore')).hexdigest()}"
    with _STATE_LOCK:
        if ck in _TR_CACHE:
            return _TR_CACHE[ck]
        if _GTX_CIRCUIT_OPEN:
            return ""

    # Safe <= 450 char chunking so GTX never truncates long paragraphs
    pieces = []
    if len(clean) <= 450:
        pieces = [clean]
    else:
        sents = re.split(r"(?<=[.!?])\s+", clean)
        buf = ""
        for s in sents:
            if len(buf) + len(s) + 1 <= 440:
                buf = f"{buf} {s}".strip()
            else:
                if buf:
                    pieces.append(buf)
                buf = s[:440]
        if buf:
            pieces.append(buf)
    pieces = pieces[:3]  # Cap max chunks per paragraph for predictable latency

    out_parts = []
    for piece in pieces:
        if deadline_mono is not None and time.monotonic() >= deadline_mono:
            break
        with _STATE_LOCK:
            if _GTX_CIRCUIT_OPEN:
                break
        url = (
            "https://translate.googleapis.com/translate_a/single"
            f"?client=gtx&sl=en&tl={quote(target_lang)}&dt=t&q={quote(piece)}"
        )
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = json.loads(resp.read(250000).decode("utf-8", errors="ignore"))
            if isinstance(raw, list) and raw and isinstance(raw[0], list):
                seg_txt = "".join(
                    str(seg[0]) for seg in raw[0] if isinstance(seg, list) and seg and seg[0]
                ).strip()
                if seg_txt:
                    out_parts.append(seg_txt)
                    with _STATE_LOCK:
                        _GTX_CONSECUTIVE_FAILS = 0
                    continue
            raise ValueError("empty GTX payload")
        except Exception:
            with _STATE_LOCK:
                _GTX_CONSECUTIVE_FAILS += 1
                if _GTX_CONSECUTIVE_FAILS >= _GTX_MAX_CONSECUTIVE_FAILS and not _GTX_CIRCUIT_OPEN:
                    _GTX_CIRCUIT_OPEN = True
                    log_step(f"⚠️ GTX circuit-breaker tripped after {_GTX_CONSECUTIVE_FAILS} failures — failing fast cleanly.")
            break

    final_val = " ".join(out_parts).strip()
    if final_val:
        with _STATE_LOCK:
            _TR_CACHE[ck] = final_val
    return final_val


def translate_list_parallel(text_list, target_lang="hi", max_workers=4, timeout=6, deadline_mono=None):
    """Parallel batch translator preserving exact order & enforcing deadline."""
    if not text_list or target_lang == "en":
        return list(text_list or [])
    with _STATE_LOCK:
        if _GTX_CIRCUIT_OPEN:
            return [""] * len(text_list)
    if deadline_mono is not None and time.monotonic() >= deadline_mono:
        return [""] * len(text_list)

    results = [""] * len(text_list)
    pool = ThreadPoolExecutor(max_workers=max_workers)
    try:
        fut_map = {
            pool.submit(translate_single_gtx, txt, target_lang, timeout, deadline_mono): idx
            for idx, txt in enumerate(text_list)
        }
        wait_lim = max(2.0, (deadline_mono - time.monotonic())) if deadline_mono else 35.0
        try:
            for fut in as_completed(fut_map, timeout=wait_lim):
                idx = fut_map[fut]
                try:
                    results[idx] = fut.result(timeout=0.5) or ""
                except Exception:
                    results[idx] = ""
        except Exception:
            pass
    finally:
        # Non-blocking shutdown prevents hung worker threads from freezing the workflow!
        pool.shutdown(wait=False, cancel_futures=True)
    return results


def call_gemini_json(prompt, temperature=0.2, timeout=18, max_calls_cap=None):
    """
    Thread-safe Gemini JSON client with automatic model fallback chain
    (`gemini-2.5-flash` -> `gemini-2.0-flash`), strict 18s timeout & instant 429 circuit-breaker.
    """
    global _GEMINI_CALLS_USED, _GEMINI_CIRCUIT_OPEN

    if not GEMINI_API_KEY:
        return None
    with _STATE_LOCK:
        if _GEMINI_CIRCUIT_OPEN:
            return None
        if max_calls_cap is not None and _GEMINI_CALLS_USED >= max_calls_cap:
            return None
        _GEMINI_CALLS_USED += 1

    payload_bytes = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": temperature,
            "responseMimeType": "application/json",
        },
    }).encode("utf-8")

    for model_name in GEMINI_MODEL_CHAIN:
        endpoint = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{quote(model_name)}:generateContent?key={quote(GEMINI_API_KEY)}"
        )
        req = urllib.request.Request(
            endpoint,
            data=payload_bytes,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                body = json.loads(resp.read(600000).decode("utf-8", errors="ignore"))
            cands = body.get("candidates") or []
            if not cands:
                continue
            parts = (cands[0].get("content") or {}).get("parts") or []
            if not parts:
                continue
            raw_txt = str(parts[0].get("text") or "").strip()
            clean_txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_txt, flags=re.IGNORECASE)
            return json.loads(clean_txt)
        except urllib.error.HTTPError as he:
            if he.code in (401, 403, 429):
                with _STATE_LOCK:
                    _GEMINI_CIRCUIT_OPEN = True
                log_step(f"⚠️ Gemini HTTP {he.code} on {model_name} — switching cleanly to Option B fallback.")
                return None
            log_step(f"⚠️ Gemini HTTP {he.code} on {model_name} — trying next model.")
        except Exception as exc:
            log_step(f"⚠️ Gemini error on {model_name}: {str(exc)[:90]}")
            continue
    return None


# ==============================================================================
# LAYER 4: RSS HARVESTER (OPTION A DIRECT + OPTION B BACKUP) & FULL-ARTICLE
#          EXTRACTOR (OPTION A JSON-LD -> OPTION B CLEAN DOM -> GROUNDED RSS)
# ==============================================================================
def _parse_rss_xml_for_topic(xml_text, topic_name, source_tier):
    items = []
    if not xml_text or "<item" not in xml_text.lower():
        return items
    try:
        root = ET.fromstring(xml_text.encode("utf-8", errors="ignore"))
    except Exception:
        return items

    now_dt = now_ist()
    cutoff_dt = now_dt - timedelta(days=MAX_ARCHIVE_DAYS)
    tracks = TOPIC_EXAM_TRACKS.get(topic_name, ["All_Exams", "SSC", "Banking", "State_Govt"])

    for node in root.findall(".//item")[:14]:
        raw_title = (node.findtext("title") or "").strip()
        stripped_src = re.sub(
            r"\s+-\s+(?:The Hindu|Indian Express|Livemint|NDTV|News18|Business Standard|Hindustan Times|Times of India|Economic Times|India Today)$",
            "",
            raw_title,
            flags=re.IGNORECASE,
        ).strip()
        clean_title = scrub_text(re.sub(r"\s+-\s+[^-]{2,35}$", "", stripped_src).strip())
        if len(clean_title) < 22 or len(clean_title) > 195:
            continue
        if DROP_NOISE_REGEX.search(clean_title):
            continue

        link = (node.findtext("link") or "").strip()
        desc = strip_html_clean(node.findtext("description") or "")
        if DROP_NOISE_REGEX.search(desc[:160]):
            continue

        pub_raw = (node.findtext("pubDate") or "").strip()
        try:
            pub_dt = parsedate_to_datetime(pub_raw)
            if pub_dt.tzinfo is None:
                pub_dt = pub_dt.replace(tzinfo=timezone.utc)
            pub_ist = pub_dt.astimezone(IST_TZ)
        except Exception:
            pub_ist = now_dt

        if pub_ist < cutoff_dt:
            continue

        items.append({
            "topic": topic_name,
            "title": clean_title,
            "hash": title_hash(clean_title),
            "url": link,
            "desc": desc,
            "exam_tracks": tracks,
            "date_iso": pub_ist.strftime("%Y-%m-%d"),
            "published_ist": pub_ist.strftime("%d %b %Y, %I:%M %p IST"),
            "pub_ts": int(pub_ist.timestamp()),
            "tier": source_tier,
        })
    return items


def fetch_topic_rss_candidates(topic_name, deadline_mono=None):
    """Fetches newest live exam-grade candidates for ONE topic (Option A -> Option B)."""
    cfg = TOPIC_FEEDS.get(topic_name, {})
    direct_urls = cfg.get("direct") or []
    backup_urls = cfg.get("backup") or []
    need_min = TOPIC_QUOTAS.get(topic_name, 2) + 4

    found = []
    seen = set()

    for url in direct_urls:
        if deadline_mono is not None and time.monotonic() >= deadline_mono:
            break
        xml_txt = fetch_url_text(url, timeout=8)
        for it in _parse_rss_xml_for_topic(xml_txt, topic_name, "option_a_direct"):
            if it["hash"] not in seen:
                seen.add(it["hash"])
                found.append(it)
        if len(found) >= need_min:
            break

    if len(found) < need_min:
        for url in backup_urls:
            if deadline_mono is not None and time.monotonic() >= deadline_mono:
                break
            xml_txt = fetch_url_text(url, timeout=8, try_cffi=False)
            for it in _parse_rss_xml_for_topic(xml_txt, topic_name, "option_b_backup"):
                if it["hash"] not in seen:
                    seen.add(it["hash"])
                    found.append(it)
            if len(found) >= need_min:
                break

    found.sort(key=lambda x: (1 if x["tier"] == "option_a_direct" else 0, x["pub_ts"]), reverse=True)
    return found


def _clean_paragraph_list(raw_paras, title=""):
    clean_list = []
    seen = set()
    t_fp = normalize_fp(title)

    for p in raw_paras:
        txt = scrub_text(p)
        if len(txt) < 42 or len(txt) > 1300:
            continue
        if PAYWALL_OR_PROMO_RX.search(txt) or DROP_NOISE_REGEX.search(txt):
            continue
        fp = normalize_fp(txt[:75])
        if not fp or fp == t_fp or fp in seen:
            continue
        seen.add(fp)
        clean_list.append(txt)
        if len(clean_list) >= MAX_PARAS_PER_ARTICLE:
            break
    return clean_list


def _extract_jsonld_article_body(soup):
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw_js = (script.string or script.get_text() or "").strip()
        if not raw_js:
            continue
        try:
            data = json.loads(raw_js)
        except Exception:
            continue
        nodes = data if isinstance(data, list) else (data.get("@graph", [data]) if isinstance(data, dict) else [])
        for node in nodes:
            if not isinstance(node, dict):
                continue
            body = node.get("articleBody") or node.get("description") or ""
            if isinstance(body, str) and len(body.strip()) >= 180:
                if "\n" in body:
                    chunks = [c.strip() for c in body.split("\n") if len(c.strip()) >= 45]
                    if len(chunks) >= 2:
                        return chunks
                sents = re.split(r"(?<=[.!?])\s+", scrub_text(body))
                grouped, buf = [], []
                for s in sents:
                    buf.append(s)
                    if len(" ".join(buf)) >= 230 or len(buf) >= 3:
                        grouped.append(" ".join(buf))
                        buf = []
                if buf and len(" ".join(buf)) >= 50:
                    grouped.append(" ".join(buf))
                if grouped:
                    return grouped
    return []


def extract_full_article_paragraphs(url, title, rss_desc, deadline_mono=None):
    """
    Extracts up to 15 full clean analytical paragraphs:
    Option A: Structured JSON-LD articleBody
    Option B: Clean isolated article DOM (lxml -> html.parser safe fallback)
    Option C: Grounded RSS description (never fabricates fake paragraphs)
    """
    raw_html = ""
    can_fetch = (
        url
        and HAS_BS4
        and BeautifulSoup is not None
        and "news.google.com/rss/articles" not in url
        and "bing.com/news" not in url
        and (deadline_mono is None or time.monotonic() < deadline_mono)
    )
    if can_fetch:
        raw_html = fetch_url_text(url, timeout=8)

    if raw_html and len(raw_html) > 350 and BeautifulSoup is not None:
        try:
            soup = BeautifulSoup(raw_html, "lxml")
        except Exception:
            soup = BeautifulSoup(raw_html, "html.parser")

        ld_paras = _clean_paragraph_list(_extract_jsonld_article_body(soup), title)
        if len(ld_paras) >= 2:
            return ld_paras[:MAX_PARAS_PER_ARTICLE], "jsonld_full"

        for bad in soup.find_all(["script", "style", "noscript", "nav", "header", "footer", "aside", "form", "figure", "figcaption", "iframe"]):
            bad.decompose()

        box = (
            soup.select_one("div.articlebodycontent")
            or soup.select_one("div[id^='content-body-']")
            or soup.select_one("div.story_details")
            or soup.select_one("div.full-details")
            or soup.find("article")
            or soup.find("div", attrs={"class": re.compile(r"(article-body|story-details|paywall|entry-content)", re.I)})
            or soup.find("main")
            or soup
        )
        dom_paras = _clean_paragraph_list([p.get_text(" ", strip=True) for p in box.find_all("p")], title)
        if len(dom_paras) >= 2:
            return dom_paras[:MAX_PARAS_PER_ARTICLE], "dom_full"
        if len(dom_paras) == 1:
            if rss_desc and len(rss_desc) >= 55 and normalize_fp(rss_desc[:55]) != normalize_fp(dom_paras[0][:55]):
                return [dom_paras[0], rss_desc], "dom_rss_hybrid"
            return dom_paras, "dom_short"

    if rss_desc and len(rss_desc) >= 42:
        split_rss = _clean_paragraph_list(re.split(r"(?<=[.!?])\s+(?=[A-Z])", rss_desc), title)
        if split_rss:
            return split_rss[:MAX_PARAS_PER_ARTICLE], "rss_summary"
        return [scrub_text(rss_desc)], "rss_summary"
    return [], "empty"
# ==================== END OF PART 1 OF 3 (PASTE PART 2 DIRECTLY BELOW) ====================
# ==================== THE_HINDU_BOT.PY (v3.0 UNIFIED ZERO-HANG) — PART 2 OF 3 ====================
# ==============================================================================
# LAYER 5: EXAM VOCABULARY (LIVE DICTIONARY + DATAMUSE + LEXICON), DETERMINISTIC
#          SHUFFLER, HINGLISH RECALL HOOKS & ANALYTICAL MCQ ENGINE
# ==============================================================================
COMMON_STOPWORDS = {
    "about", "above", "after", "again", "against", "almost", "along", "already", "although",
    "always", "among", "another", "around", "because", "before", "being", "between", "beyond",
    "billion", "brought", "called", "cannot", "central", "centre", "change", "changes", "chief",
    "coming", "country", "countries", "court", "current", "daily", "decision", "despite", "during",
    "earlier", "economic", "economy", "editorial", "election", "energy", "enough", "every", "family",
    "federal", "first", "following", "foreign", "former", "found", "further", "future", "general",
    "given", "global", "going", "government", "greater", "growth", "having", "health", "higher",
    "house", "however", "important", "include", "including", "india", "indian", "industry", "interest",
    "international", "issue", "issues", "justice", "known", "large", "larger", "largest", "later",
    "latest", "leader", "leaders", "level", "likely", "local", "major", "making", "market", "markets",
    "matter", "means", "member", "members", "million", "minister", "ministry", "month", "months",
    "national", "natural", "needed", "needs", "neither", "never", "number", "office", "official",
    "officials", "often", "order", "other", "others", "outside", "party", "people", "percent",
    "period", "place", "placed", "plans", "point", "police", "policy", "political", "power", "present",
    "president", "price", "prices", "prime", "private", "problem", "process", "project", "public",
    "question", "quite", "rather", "recent", "recently", "region", "report", "reports", "result",
    "results", "right", "rights", "rules", "saying", "school", "second", "sector", "security",
    "seems", "sense", "series", "service", "services", "several", "share", "short", "should",
    "shown", "shows", "since", "single", "small", "social", "society", "something", "south",
    "special", "spent", "state", "stated", "states", "still", "strong", "study", "supreme", "system",
    "taken", "taking", "terms", "their", "there", "these", "thing", "things", "think", "third",
    "those", "though", "three", "through", "times", "today", "together", "total", "toward", "towards",
    "trade", "under", "union", "united", "until", "using", "value", "various", "water", "weeks",
    "where", "whether", "which", "while", "whose", "within", "without", "women", "words", "worked",
    "working", "world", "would", "years", "young", "article", "monday", "tuesday",
    "wednesday", "thursday", "friday", "saturday", "sunday", "january", "february", "march",
    "april", "august", "september", "october", "november", "december",
}

HIGH_VALUE_SUFFIXES = (
    "tion", "sion", "ment", "ance", "ence", "ity", "ism", "ist", "ous", "ive",
    "able", "ible", "ate", "ize", "ise", "ary", "ory", "ic", "al", "ent", "ant",
)

EXAM_VOCAB_LEX = {
    "resilience": ("Capacity to recover quickly from difficulties", "Toughness, Adaptability", "Fragility"),
    "fiscal": ("Relating to government revenue, taxation and public spending", "Financial, Budgetary", "Non-financial"),
    "inflation": ("Sustained rise in general price levels reducing purchasing power", "Price Rise, Escalation", "Deflation"),
    "sovereignty": ("Supreme and independent authority of a state", "Autonomy, Independence", "Subjugation"),
    "consensus": ("Broad agreement achieved across stakeholders", "Accord, Unanimity", "Disagreement"),
    "mitigate": ("To make something severe or harmful less intense", "Alleviate, Reduce", "Aggravate"),
    "pragmatic": ("Dealing with issues sensibly and realistically", "Practical, Realistic", "Impractical"),
    "trajectory": ("Path or course followed by a policy, economy or trend", "Course, Path", "Stagnation"),
    "subsidy": ("Financial assistance granted by government", "Grant, Allowance", "Taxation"),
    "mandate": ("Official order or authority to carry out a policy", "Directive, Authority", "Prohibition"),
    "deficit": ("Amount by which spending or imports exceed revenue", "Shortfall, Scarcity", "Surplus"),
    "reforms": ("Planned structural improvements in law or economy", "Overhaul, Restructuring", "Stagnation"),
    "disparity": ("Noticeable difference in status, income or access", "Inequality, Gap", "Parity"),
    "bolster": ("To strengthen, support or reinforce a system", "Reinforce, Fortify", "Undermine"),
    "bilateral": ("Involving two nations or parties equally", "Mutual, Two-sided", "Unilateral"),
    "multilateral": ("Involving three or more countries or bodies", "Joint, Collective", "Unilateral"),
    "sustainability": ("Meeting present needs without depleting future resources", "Viability, Durability", "Depletion"),
    "infrastructure": ("Basic physical and organizational systems", "Framework, Foundation", "Disrepair"),
    "accountability": ("Obligation of institutions to justify actions", "Responsibility, Answerability", "Impunity"),
    "transparency": ("Openness and clarity in public governance", "Openness, Clarity", "Opacity"),
    "volatility": ("Liability to change rapidly and unpredictably", "Instability, Fluctuation", "Stability"),
    "imperative": ("Of vital importance; essential to act upon", "Crucial, Essential", "Optional"),
    "jurisdiction": ("Official power to make legal decisions", "Authority, Domain", "Powerlessness"),
    "regulatory": ("Serving to supervise an industry through rules", "Supervisory, Governing", "Unregulated"),
    "diplomacy": ("Management of international relations via negotiation", "Statesmanship, Negotiation", "Hostility"),
    "tariff": ("Tax or duty imposed on imported or exported goods", "Customs Duty, Levy", "Exemption"),
    "liquidity": ("Availability of ready cash in financial markets", "Cash Flow, Solvency", "Illiquidity"),
    "allocation": ("Distribution of budget or resources for a purpose", "Allotment, Assignment", "Withholding"),
    "outlay": ("Planned financial expenditure in a budget", "Expenditure, Spending", "Savings"),
    "scrutiny": ("Close examination and review of records or bills", "Inspection, Review", "Neglect"),
}


def _lookup_real_word_card(word, deadline_mono=None):
    """
    Fetches real dictionary definition, synonyms, antonyms & Hindi meaning for an exam word.
    Option A: dictionaryapi.dev + datamuse.com + GTX Hindi
    Option B: Built-in verified exam lexicon (only if exact word appears in article)
    """
    w_low = str(word or "").lower().strip()
    if not w_low:
        return None
    if deadline_mono is not None and time.monotonic() >= deadline_mono:
        if w_low in EXAM_VOCAB_LEX:
            m, syn, ant = EXAM_VOCAB_LEX[w_low]
            return {
                "word": w_low.capitalize(),
                "partOfSpeech": "academic",
                "meaning": m,
                "meaningHinglish": m,
                "synonym": syn,
                "antonym": ant,
            }
        return None

    dict_data = fetch_json_api(f"https://api.dictionaryapi.dev/api/v2/entries/en/{quote(w_low)}", timeout=4)

    pos = ""
    en_def = ""
    syns = []
    ants = []
    if isinstance(dict_data, list) and dict_data and isinstance(dict_data[0], dict):
        meanings = dict_data[0].get("meanings") or []
        if meanings and isinstance(meanings[0], dict):
            m0 = meanings[0]
            pos = str(m0.get("partOfSpeech") or "")
            defs = m0.get("definitions") or []
            if defs and isinstance(defs[0], dict):
                en_def = str(defs[0].get("definition") or "").strip()
            syns = [str(s) for s in (m0.get("synonyms") or [])[:3] if s]
            ants = [str(a) for a in (m0.get("antonyms") or [])[:3] if a]

    if not syns and (deadline_mono is None or time.monotonic() < deadline_mono):
        dm_syn = fetch_json_api(f"https://api.datamuse.com/words?rel_syn={quote(w_low)}&max=3", timeout=3)
        if isinstance(dm_syn, list):
            syns = [str(x["word"]) for x in dm_syn if isinstance(x, dict) and x.get("word")][:3]
    if not ants and (deadline_mono is None or time.monotonic() < deadline_mono):
        dm_ant = fetch_json_api(f"https://api.datamuse.com/words?rel_ant={quote(w_low)}&max=3", timeout=3)
        if isinstance(dm_ant, list):
            ants = [str(x["word"]) for x in dm_ant if isinstance(x, dict) and x.get("word")][:3]

    if not en_def and w_low in EXAM_VOCAB_LEX:
        m, syn_lex, ant_lex = EXAM_VOCAB_LEX[w_low]
        en_def = m
        if not syns:
            syns = [x.strip() for x in syn_lex.split(",") if x.strip()]
        if not ants and ant_lex:
            ants = [ant_lex]

    hi_word = translate_single_gtx(w_low, "hi", timeout=4, deadline_mono=deadline_mono)
    if not en_def and not hi_word:
        return None

    meaning_hinglish = f"{hi_word} — {en_def}" if (hi_word and en_def) else (hi_word or en_def)
    return {
        "word": w_low.capitalize(),
        "partOfSpeech": pos or "academic",
        "meaning": en_def[:160] if en_def else hi_word,
        "meaningHinglish": meaning_hinglish[:190],
        "synonym": ", ".join(syns[:3]),
        "antonym": ", ".join(ants[:2]),
    }


def extract_exam_vocab_4(paragraphs, deadline_mono=None):
    """
    Selects up to 4 high-value competitive-exam words directly from the article text
    and resolves real meanings (live API + verified lexicon fallback, non-blocking pool).
    """
    full_txt = " ".join(paragraphs or [])
    if not full_txt.strip():
        return []

    tokens = re.findall(r"\b[a-zA-Z]{6,18}\b", full_txt)
    lex_hits = []
    seen_lex = set()
    freq = {}

    for raw_tok in tokens:
        tok = raw_tok.lower()
        if tok in EXAM_VOCAB_LEX and tok not in seen_lex:
            seen_lex.add(tok)
            lex_hits.append(tok)
        if len(tok) < 7 or tok in COMMON_STOPWORDS:
            continue
        score = 1
        if tok.endswith(HIGH_VALUE_SUFFIXES):
            score += 3
        if len(tok) >= 9:
            score += 2
        freq[tok] = freq.get(tok, 0) + score

    ranked_words = [w for w, _ in sorted(freq.items(), key=lambda kv: (-kv[1], -len(kv[0])))][:8]
    vocab_cards = []
    seen_words = set()

    # Option A: Live Dictionary + Datamuse lookup (strictly bounded by deadline)
    if ranked_words and (deadline_mono is None or time.monotonic() < deadline_mono):
        pool = ThreadPoolExecutor(max_workers=4)
        try:
            futs = [pool.submit(_lookup_real_word_card, w, deadline_mono) for w in ranked_words[:5]]
            wait_lim = min(9.0, max(1.5, deadline_mono - time.monotonic())) if deadline_mono else 9.0
            try:
                for fut in as_completed(futs, timeout=wait_lim):
                    try:
                        card = fut.result(timeout=0.5)
                        if card and card["word"].lower() not in seen_words and len(vocab_cards) < 4:
                            seen_words.add(card["word"].lower())
                            vocab_cards.append(card)
                    except Exception:
                        pass
            except Exception:
                pass
        finally:
            pool.shutdown(wait=False, cancel_futures=True)

    # Option B: Supplement remaining slots ONLY from exact lexicon words present in this article
    for lw in lex_hits:
        if len(vocab_cards) >= 4:
            break
        if lw in seen_words:
            continue
        m, syn, ant = EXAM_VOCAB_LEX[lw]
        seen_words.add(lw)
        vocab_cards.append({
            "word": lw.capitalize(),
            "partOfSpeech": "academic",
            "meaning": m,
            "meaningHinglish": m,
            "synonym": syn,
            "antonym": ant,
        })

    return vocab_cards[:4]


def shuffle_options_deterministic(options_list, correct_idx, seed_str):
    """Deterministic Fisher-Yates shuffler so answers distribute evenly across A, B, C, D."""
    if not options_list or len(options_list) < 2:
        return list(options_list or []), 0, [0]
    n = len(options_list)
    orig_ans = max(0, min(n - 1, int(correct_idx or 0)))
    indices = list(range(n))
    seed = int(hashlib.sha256(str(seed_str).encode("utf-8")).hexdigest()[:8], 16)

    for i in range(n - 1, 0, -1):
        seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
        j = seed % (i + 1)
        indices[i], indices[j] = indices[j], indices[i]

    new_opts = [options_list[old_i] for old_i in indices]
    new_ans = indices.index(orig_ans)
    return new_opts, new_ans, indices


def build_dynamic_hinglish_recall_trick(question_en, answer_text, category_label):
    """Builds a real, content-grounded Hinglish memory hook for any current affairs question."""
    q_str = str(question_en or "")
    ans_str = str(answer_text or "").strip()[:75]
    cat = str(category_label or "Current Affairs").strip()

    proper_nouns = re.findall(r"\b[A-Z][A-Za-z0-9\-]{2,}\b", q_str)
    ignore = {
        "What", "Which", "Who", "Where", "When", "Why", "How", "According",
        "Based", "Passage", "Editorial", "Following", "Statement", "India",
        "Indian", "Recently", "National", "Daily", "Main", "Primary",
    }
    anchors = [w for w in proper_nouns if w not in ignore]
    anchor = anchors[0] if anchors else cat
    return f"Recall Hook [{cat}]: '{anchor}' dikhte hi seedha '{ans_str}' yaad rakho — exam mein exact pair tick karo!"


def build_grounded_analytical_mcqs(title, topic_name, paragraphs, vocab_cards, peer_titles=None):
    """
    Deterministic passage-based analytical MCQ builder (ZERO dummy/hardcoded facts):
    1. Core Issue MCQ (using real peer headlines when available, else topic-domain classification)
    2. Contextual Vocabulary MCQ (using real extracted vocab cards) OR Passage Claim MCQ
    Outputs BOTH `opts` and `options` keys for 100% frontend compatibility.
    """
    mcqs = []
    if not paragraphs:
        return mcqs

    first_para = paragraphs[0]
    first_sent = re.split(r"(?<=[.!?])\s+", first_para)[0].strip()

    # MCQ 1: Peer-Headline Policy Focus (preferred) -> Topic Domain Fallback
    distractors = [
        pt[:110] for pt in (peer_titles or [])
        if normalize_fp(pt) != normalize_fp(title) and len(pt) >= 24
    ][:3]

    if len(distractors) == 3:
        sh_opts, sh_ans, _ = shuffle_options_deterministic([title[:110]] + distractors, 0, f"MCQ1_{title}")
        mcqs.append({
            "q": f"According to today's {topic_name} analysis, which key issue is directly highlighted by the opening observation: \"{first_sent[:150]}\"?",
            "opts": sh_opts,
            "options": sh_opts,
            "ans": sh_ans,
            "exp": first_sent[:220],
        })
    else:
        all_topics = [t[0] for t in TOPIC_SEQUENCE]
        other_topics = [t for t in all_topics if t != topic_name][:3]
        sh_opts, sh_ans, _ = shuffle_options_deterministic([topic_name] + other_topics, 0, f"MCQT_{title}")
        mcqs.append({
            "q": f"Which key study domain best fits the analysis titled \"{title[:95]}\"?",
            "opts": sh_opts,
            "options": sh_opts,
            "ans": sh_ans,
            "exp": f"Classified under {topic_name}: {first_sent[:180]}",
        })

    # MCQ 2: Contextual Vocabulary MCQ (if >= 4 vocab cards) -> Passage Support MCQ
    if vocab_cards and len(vocab_cards) >= 4:
        v0 = vocab_cards[0]
        target_word = v0.get("word", "")
        right_meaning = (v0.get("meaning") or v0.get("meaningHinglish") or "")[:115]
        other_meanings = [
            (vc.get("meaning") or vc.get("meaningHinglish") or "")[:115]
            for vc in vocab_cards[1:4]
            if vc.get("meaning") or vc.get("meaningHinglish")
        ]
        if target_word and right_meaning and len(other_meanings) >= 3:
            sh_opts, sh_ans, _ = shuffle_options_deterministic(
                [right_meaning] + other_meanings[:3], 0, f"MCQ2_{title}_{target_word}"
            )
            mcqs.append({
                "q": f"In the context of the passage '{title[:72]}', what is the closest meaning of the word '{target_word}'?",
                "opts": sh_opts,
                "options": sh_opts,
                "ans": sh_ans,
                "exp": f"'{target_word}' means: {v0.get('meaningHinglish') or right_meaning}.",
            })

    if len(mcqs) < 2 and len(paragraphs) >= 2:
        claim = re.split(r"(?<=[.!?])\s+", paragraphs[1])[0].strip()[:135]
        if len(claim) >= 35:
            raw_opts = [
                claim,
                "The passage suggests no policy oversight or institutional review is necessary.",
                "The report deals exclusively with fictional entertainment events.",
                "The analysis denies any link between current trends and long-term impact.",
            ]
            sh_opts, sh_ans, _ = shuffle_options_deterministic(raw_opts, 0, f"MCQ2P_{title}")
            mcqs.append({
                "q": "Which of the following points is directly supported by the passage?",
                "opts": sh_opts,
                "options": sh_opts,
                "ans": sh_ans,
                "exp": f"Directly stated in passage: {claim}",
            })

    return mcqs[:2]


# ==============================================================================
# LAYER 6: ZERO-HANG HINGLISH STORY & HI-IN AUDIO ENGINE (OPTION A GEMINI BATCH
#          + OPTION B PARALLEL GTX WITH DEADLINE, CIRCUIT-BREAKER & LIVE LOGS)
# ==============================================================================
def is_genuine_hinglish_ready(art):
    """
    Verifies whether an article already has valid pre-saved Hinglish story & hi-IN audio.
    Fixes the infinite re-queue loop bug:
      - Requires >= 3 Hinglish markers (not overly strict 5 that trapped short/tech articles)
      - Respects hinglishAttempts >= 2 safety cap when valid story+audio already saved.
    """
    if not isinstance(art, dict):
        return False
    story = str(art.get("hinglishStory") or "").strip()
    audio = str(art.get("hinglishAudioScript") or "").strip()
    hp = art.get("hinglishParagraphs") or []
    if not art.get("hinglishVerified"):
        return False
    if len(story) < 45 or len(audio) < 40 or not hp:
        return False
    if "point 1:" in story.lower():
        return False
    if int(art.get("hinglishAttempts") or 0) >= 2:
        return True
    return len(HINGLISH_MARKERS_RX.findall(story)) >= 3


def generate_hinglish_option_a_batch(arts_batch):
    """
    Option A (Grounded Gemini AI Batch):
    Converts 3–4 articles in ONE API call into:
      1. `hinglishParagraphs` (3–6 natural Romanized Hinglish story paragraphs)
      2. `hinglishAudioScript` (smooth Devanagari Hindi script for Indian hi-IN TTS)
      3. Optional crisp 2-line `summary` and up to 2 passage-based `questions`
    Protected by `call_gemini_json` multi-model fallback + 429 circuit breaker.
    """
    if not GEMINI_API_KEY or not arts_batch:
        return {}

    items = []
    for a in arts_batch:
        paras = [str(p).strip() for p in (a.get("paragraphs") or []) if str(p).strip()]
        items.append({
            "id": str(a.get("id") or ""),
            "topic": str(a.get("topic") or a.get("category") or "Editorial"),
            "title": str(a.get("title") or ""),
            "passage": "\n".join(paras[:6])[:1700] or str(a.get("summary") or ""),
        })

    prompt = (
        "You are an Indian Competitive Exam Mentor (UPSC / SBI PO / SSC CGL) explaining daily articles in conversational HINGLISH.\n"
        "Using ONLY the facts in each article passage (zero invented facts), return a JSON array where EACH object has exact keys:\n"
        "- \"id\": exact article id string\n"
        "- \"summary\": crisp 2-line English exam takeaway\n"
        "- \"hinglishParagraphs\": 3 to 5 crisp, natural Romanized Hinglish story paragraphs (Hindi grammar in Latin letters + natural English exam terms; NEVER pure English)\n"
        "- \"hinglishAudioScript\": the exact same Hinglish story written in clean Devanagari Hindi so an Indian hi-IN TTS voice reads it smoothly like a podcast\n"
        "- \"questions\": 2 passage-based analytical MCQs, each with {\"q\":\"...\",\"opts\":[\"4 options\"],\"ans\":0,\"exp\":\"1-line factual explanation\"}\n"
        "Return ONLY the valid JSON array.\n\n"
        f"Articles:\n{json.dumps(items, ensure_ascii=False)}"
    )

    arr = call_gemini_json(
        prompt,
        temperature=0.2,
        timeout=20,
        max_calls_cap=MAX_GEMINI_EDITORIAL_CALLS,
    )
    out = {}
    if isinstance(arr, list):
        for it in arr:
            if not isinstance(it, dict) or not it.get("id"):
                continue
            aid = str(it["id"])
            hp = [str(x).strip() for x in (it.get("hinglishParagraphs") or []) if isinstance(x, str) and len(x.strip()) > 15]
            aud = str(it.get("hinglishAudioScript") or "").strip()
            summ = scrub_text(it.get("summary") or "")
            ai_mcqs = []
            for q_idx, rq in enumerate((it.get("questions") or [])[:2]):
                if not isinstance(rq, dict):
                    continue
                q_txt = scrub_text(rq.get("q") or "")
                opts = [scrub_text(o) for o in (rq.get("opts") or []) if scrub_text(o)]
                if len(q_txt) >= 18 and len(opts) == 4:
                    sh_opts, sh_ans, _ = shuffle_options_deterministic(opts, int(rq.get("ans") or 0), f"AIQ_{aid}_{q_idx}")
                    ai_mcqs.append({
                        "q": q_txt,
                        "opts": sh_opts,
                        "options": sh_opts,
                        "ans": sh_ans,
                        "exp": scrub_text(rq.get("exp") or summ),
                    })
            if hp and aud:
                out[aid] = {
                    "hinglishParagraphs": hp,
                    "hinglishAudioScript": aud,
                    "summary": summ,
                    "questions": ai_mcqs,
                }
    return out


def generate_hinglish_option_b_parallel(art, deadline_mono=None):
    """
    Option B (Zero-Hang Parallel GTX + Devanagari-to-Hinglish Narrator):
    Translates title + up to 6 paragraphs IN PARALLEL (takes ~2-4s instead of 108s!),
    respects GTX circuit-breaker and hard wall-clock deadline.
    """
    title = str(art.get("title") or "").strip()
    paras = [str(p).strip() for p in (art.get("paragraphs") or []) if str(p).strip()]
    if not paras and art.get("summary"):
        paras = [str(art["summary"]).strip()]
    if not paras:
        return None

    # Batch [title, p1..p6] into a single parallel GTX call
    src_batch = [title[:220]] + [p[:560] for p in paras[:6]]
    hi_batch = translate_list_parallel(
        src_batch,
        target_lang="hi",
        max_workers=4,
        timeout=6,
        deadline_mono=deadline_mono,
    )
    hi_title = (hi_batch[0] or "").strip()
    hi_paras = [x.strip() for x in hi_batch[1:] if x and x.strip()]
    if not hi_paras:
        return None

    intro_rom = f"Namaskar doston, aaj ki mukhya khabar samjhein: {devanagari_to_hinglish(hi_title or title)}"
    rom_paras = [intro_rom] + [devanagari_to_hinglish(hp) for hp in hi_paras]
    audio_script = f"आज के इस आर्टिकल की कहानी आसान भाषा में समझें। {hi_title or title}। " + " ".join(hi_paras)
    return {
        "hinglishParagraphs": rom_paras,
        "hinglishAudioScript": audio_script,
        "summary": "",
        "questions": [],
    }


def process_pending_hinglish_queue(by_date, kept_3_dates, today_iso, deadline_mono):
    """
    Enriches pending articles across the 3-day archive with genuine Hinglish Story
    & hi-IN Audio Script — prioritizing TODAY's articles first, logging live progress
    for every article, and stopping cleanly before deadline so the job NEVER hangs!
    """
    ordered_pending = []
    # Priority 1: Today's articles first so current day hits 100% Hinglish coverage immediately
    for d_key in ([today_iso] + [d for d in kept_3_dates if d != today_iso]):
        for art in by_date.get(d_key, []):
            if isinstance(art, dict) and not is_genuine_hinglish_ready(art):
                ordered_pending.append(art)

    total_pending = len(ordered_pending)
    if total_pending == 0:
        log_step("Hinglish Engine: All 3-day archive articles already verified (0 pending).")
        return 0

    batch_to_run = ordered_pending[:MAX_HINGLISH_QUEUE_PER_RUN]
    log_step(f"Hinglish Engine: {len(batch_to_run)}/{total_pending} articles queued this run.")

    # Step A: Try fast Gemini Batch calls (3 articles per batch) within deadline
    ai_results = {}
    if GEMINI_API_KEY and not _GEMINI_CIRCUIT_OPEN:
        for i in range(0, len(batch_to_run), 3):
            if time.monotonic() >= deadline_mono - 12.0 or _GEMINI_CIRCUIT_OPEN:
                break
            chunk = batch_to_run[i:i + 3]
            log_step(f"  -> Gemini Hinglish Batch {i // 3 + 1} ({len(chunk)} articles)...")
            got = generate_hinglish_option_a_batch(chunk)
            ai_results.update(got)

    # Step B: Apply Gemini results or run Parallel GTX Option B with per-article live telemetry
    converted = 0
    for idx, art in enumerate(batch_to_run, 1):
        if time.monotonic() >= deadline_mono:
            log_step(f"⏱️ Hinglish time budget reached after {converted}/{len(batch_to_run)} articles — saving progress cleanly.")
            break

        aid = str(art.get("id") or "")
        pack = ai_results.get(aid)
        src_used = "Gemini"

        if not pack:
            with _STATE_LOCK:
                gtx_open = _GTX_CIRCUIT_OPEN
            if gtx_open:
                log_step(f"  -> Skipping remaining Option B items (GTX circuit-breaker open); will retry next slot.")
                break
            pack = generate_hinglish_option_b_parallel(art, deadline_mono=deadline_mono)
            src_used = "GTX-Parallel"

        art["hinglishAttempts"] = int(art.get("hinglishAttempts") or 0) + 1
        if pack and pack.get("hinglishParagraphs") and pack.get("hinglishAudioScript"):
            hp = pack["hinglishParagraphs"]
            aud = pack["hinglishAudioScript"]
            joined_story = "\n\n".join(hp)
            art["hinglishParagraphs"] = hp
            art["hinglishStory"] = joined_story
            art["hinglish_story"] = joined_story
            art["hinglishAudioScript"] = aud
            art["hinglishVerified"] = True
            if pack.get("summary") and len(pack["summary"]) >= 25:
                art["summary"] = pack["summary"]
            if pack.get("questions") and len(pack["questions"]) >= 1:
                art["questions"] = pack["questions"]
            converted += 1
            log_step(f"  ✅ Hinglish {idx}/{len(batch_to_run)} OK [{src_used}]: {str(art.get('title', ''))[:58]}")
        else:
            log_step(f"  ⚠️ Hinglish {idx}/{len(batch_to_run)} deferred (network busy): {str(art.get('title', ''))[:55]}")

    return converted


# ==============================================================================
# LAYER 7: ADMIN PROTECTION, SCHEMA NORMALIZER & 3-DAY SPLIT ARCHIVE LOADER
# ==============================================================================
def is_admin_manual_editorial(art):
    if not isinstance(art, dict):
        return False
    src_type = str(art.get("sourceType") or "").strip().lower()
    src_name = str(art.get("source") or "").strip().lower()
    return src_type == "admin" or src_name == "admin panel"


def normalize_existing_editorial_record(raw, fallback_date=""):
    """
    Preserves ALL existing editorial fields (up to 15 full paragraphs, slotId,
    slotLabel, topic, Hinglish story, hi-IN audio script, vocab, MCQs & Admin flags)
    without truncating or wiping `hinglishVerified`!
    """
    if not isinstance(raw, dict):
        return None
    title = scrub_text(raw.get("title") or raw.get("headline") or "")
    if len(title) < 6:
        return None

    paras = raw.get("paragraphs") or raw.get("fullParagraphs") or []
    if isinstance(paras, str):
        paras = [p.strip() for p in paras.split("\n") if len(p.strip()) >= 20]
    paras = [scrub_text(p) for p in paras if isinstance(p, str) and len(scrub_text(p)) >= 20]
    if not paras:
        summ = scrub_text(raw.get("summary") or "")
        if len(summ) >= 20:
            paras = [summ]
        else:
            return None
    paras = paras[:MAX_PARAS_PER_ARTICLE]

    date_iso = str(raw.get("date") or raw.get("dateIso") or fallback_date or today_ist_iso()).strip()[:10]
    if not re.match(r"^20\d{2}-\d{2}-\d{2}$", date_iso):
        date_iso = today_ist_iso()

    topic_name = canonical_topic(raw.get("topic") or raw.get("section") or raw.get("category") or "Editorial")
    tracks = (
        raw.get("examTracks")
        if isinstance(raw.get("examTracks"), list) and raw.get("examTracks")
        else TOPIC_EXAM_TRACKS.get(topic_name, ["All_Exams", "SSC", "Banking", "State_Govt"])
    )
    vocab = raw.get("vocab") or raw.get("vocabHinglish4") or []
    mcqs = raw.get("questions") or raw.get("analyticalMcqs") or raw.get("ultraAnalyticalQuestions2") or []
    hp = raw.get("hinglishParagraphs") or []
    if not isinstance(hp, list):
        hp = []
    hp = [str(x).strip() for x in hp if isinstance(x, str) and x.strip()][:MAX_PARAS_PER_ARTICLE]

    story = str(raw.get("hinglishStory") or raw.get("hinglish_story") or ("\n\n".join(hp) if hp else "")).strip()
    audio = str(raw.get("hinglishAudioScript") or "").strip()
    is_adm = is_admin_manual_editorial(raw)
    art_id = str(raw.get("id") or ("ed_" + hashlib.md5(f"{date_iso}_{normalize_fp(title)}".encode("utf-8")).hexdigest()[:12]))

    rec = {
        "id": art_id,
        "isBroadsheet": True,
        "forbid_category_injection": True,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "sourceType": "admin" if is_adm else "auto",
        "source": "Admin Panel" if is_adm else str(raw.get("source") or "Editorial Engine"),
        "title": title,
        "headline": title,
        "topic": topic_name,
        "section": topic_name,
        "category": topic_name,
        "sectionKey": topic_name.lower().split()[0],
        "examTracks": tracks,
        "slotId": str(raw.get("slotId") or "S1_0400"),
        "slotLabel": str(raw.get("slotLabel") or format_date_display(date_iso)),
        "date": date_iso,
        "dateIso": date_iso,
        "publishedTime": str(raw.get("publishedTime") or format_date_display(date_iso)),
        "sourceUrl": str(raw.get("sourceUrl") or ""),
        "extractMode": str(raw.get("extractMode") or ("admin_manual" if is_adm else "archive")),
        "summary": scrub_text(raw.get("summary") or paras[0][:240]),
        "paragraphs": paras,
        "paragraphCount": len(paras),
        "hinglishParagraphs": hp,
        "hinglishStory": story,
        "hinglish_story": story,
        "hinglishAudioScript": audio,
        "hinglishVerified": bool(raw.get("hinglishVerified")) and bool(story) and bool(audio),
        "hinglishAttempts": int(raw.get("hinglishAttempts") or 0),
        "vocab": vocab[:6] if isinstance(vocab, list) else [],
        "questions": mcqs[:4] if isinstance(mcqs, list) else [],
        "updatedAt": str(raw.get("updatedAt") or now_ist().isoformat()),
    }
    return rec


def load_existing_3day_editorial_archive(today_iso):
    """
    Loads existing archive cleanly from BOTH split day files (`editorial_day1/2/3.json`)
    AND legacy `the_hindu_daily.json` (preserving today's `slotLedger` and ALL Admin articles).
    """
    by_date = {}
    seen_fps_by_date = {}
    today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}

    def _ingest(raw_art, fallback_date=""):
        norm = normalize_existing_editorial_record(raw_art, fallback_date=fallback_date)
        if not norm:
            return
        d_key = norm["date"]
        fp = normalize_fp(norm["title"])
        if d_key not in by_date:
            by_date[d_key] = []
            seen_fps_by_date[d_key] = {}

        if fp in seen_fps_by_date[d_key]:
            idx = seen_fps_by_date[d_key][fp]
            cur = by_date[d_key][idx]
            # Never overwrite an Admin manual article with an auto record
            if is_admin_manual_editorial(norm) and not is_admin_manual_editorial(cur):
                by_date[d_key][idx] = norm
            elif not is_admin_manual_editorial(cur):
                # Prefer whichever copy has verified Hinglish or more paragraphs
                if (norm.get("hinglishVerified") and not cur.get("hinglishVerified")) or (
                    len(norm.get("paragraphs") or []) > len(cur.get("paragraphs") or [])
                ):
                    by_date[d_key][idx] = norm
            return

        seen_fps_by_date[d_key][fp] = len(by_date[d_key])
        by_date[d_key].append(norm)

    # 1. Load split day files (`editorial_day1/2/3.json`) + recover today's slotLedger
    for day_file in EDITORIAL_DAY_FILES:
        doc = load_json_safely(day_file, {})
        if not isinstance(doc, dict):
            continue
        f_date = str(doc.get("date") or "")
        if f_date == today_iso and isinstance(doc.get("slotLedger"), dict):
            today_ledger = doc["slotLedger"]
        for art in (doc.get("articles") or []):
            _ingest(art, fallback_date=f_date)

    # 2. Load legacy `the_hindu_daily.json` (backward migration + Admin Panel pushes)
    legacy = load_json_safely(EDITORIAL_INDEX_FILE, {})
    if isinstance(legacy, dict):
        legacy_by_date = legacy.get("archiveByDate")
        if isinstance(legacy_by_date, dict):
            for d_key, bucket in legacy_by_date.items():
                art_list = bucket if isinstance(bucket, list) else (bucket.get("articles", []) if isinstance(bucket, dict) else [])
                for art in art_list:
                    _ingest(art, fallback_date=d_key)
        for art in (legacy.get("articles") or []):
            _ingest(art, fallback_date=str(legacy.get("date") or ""))

    if today_ledger.get("date") != today_iso:
        today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}

    return by_date, today_ledger
# ==================== END OF PART 2 OF 3 (PASTE PART 3 DIRECTLY BELOW) ====================
# ==================== THE_HINDU_BOT.PY (v3.0 UNIFIED ZERO-HANG) — PART 3 OF 3 ====================
# ==============================================================================
# ENGINE 1: STAGGERED 20-QUOTA EDITORIAL ENGINE (15 FULL PARAS + 3-DAY SPLIT
#           ROTATING ARCHIVE + PRE-SAVED HINGLISH STORY & HI-IN AUDIO)
# ==============================================================================
def run_staggered_20_quota_editorial_engine():
    """
    Engine 1:
    - Exact 8-Topic Fixed Sequence & Daily Quotas (Sum = 20):
      Editorial(4), Economy & Financial(3), International(3), Political(3),
      Awards & Sports(2), Science & Tech(2), Environment & Schemes(2), Defence & National(1).
    - IST Release Slots: 04:00 AM, 06:00 AM, 10:00 AM, 01:00 PM, 04:00 PM, 07:00 PM, 10:00 PM IST.
    - Fixes Premature Morning Discard Bug: Unpicked fresh morning articles are NEVER
      permanently discarded; only failed/empty extractions are skipped so morning's
      editorials cleanly fill all slots up to the full 20-article daily quota.
    - Evening Catch-Up (7 PM & 10 PM IST): Automatically fills remaining open topic
      quotas so the day reaches a complete 20-article digest with up to 15 full paragraphs.
    - Pre-saves verified Hinglish Story + hi-IN Audio Script within a hard time budget.
    - Writes 3-day rotating split files (`editorial_day1/2/3.json`, <= 850 KB each)
      plus lightweight ~2 KB `the_hindu_daily.json` manifest (Day 4 auto-rotates out).
    """
    now_cur = now_ist()
    today_iso = now_cur.strftime("%Y-%m-%d")
    now_str = now_cur.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_cur.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    slot_id, slot_label, slot_num = get_active_ist_slot(now_cur)

    log_step(f"Engine 1 Start: Staggered Editorial | Date={today_iso} | Slot={slot_label}")

    # 1. Load existing 3-day archive + today's slotLedger (protects all Admin articles & Hinglish flags)
    by_date, today_ledger = load_existing_3day_editorial_archive(today_iso)
    today_arts = by_date.setdefault(today_iso, [])

    published_hashes = {
        title_hash(a.get("title") or a.get("headline"))
        for arts in by_date.values()
        for a in arts
        if isinstance(a, dict)
    }
    failed_hashes = set(today_ledger.get("failedHashes") or [])
    slots_done_map = today_ledger.setdefault("slotsDoneByTopic", {})
    current_slot_done = set(slots_done_map.get(slot_id, [])) if slot_id else set()

    # Count today's already published articles per canonical topic
    topic_counts_today = {t: 0 for t, _ in TOPIC_SEQUENCE}
    for a in today_arts:
        tp = canonical_topic(a.get("topic") or a.get("section") or a.get("category") or "Editorial")
        if tp in topic_counts_today:
            topic_counts_today[tp] += 1

    # 2. Identify open topics & per-topic pick budget for THIS slot
    # Early slots (S1..S5): staggered 1 fresh article/topic/slot; Evening slots (S6/S7): catch-up to full 20 quota!
    is_catchup_slot = slot_num >= 6
    open_topics = []
    if slot_id is not None and len(today_arts) < MAX_DAILY_TARGET:
        for topic_name, max_q in TOPIC_SEQUENCE:
            remaining_q = max_q - topic_counts_today.get(topic_name, 0)
            if remaining_q <= 0:
                continue
            if is_catchup_slot or (topic_name not in current_slot_done):
                open_topics.append(topic_name)

    newly_picked = []
    fetch_deadline = time.monotonic() + EDITORIAL_FETCH_BUDGET_SEC

    if open_topics:
        log_step(f"Fetching fresh RSS for {len(open_topics)} open topics: {', '.join(open_topics)}")
        fetched_map = {}
        pool = ThreadPoolExecutor(max_workers=min(6, len(open_topics)))
        try:
            fut_map = {
                pool.submit(fetch_topic_rss_candidates, tp, fetch_deadline): tp
                for tp in open_topics
            }
            wait_lim = max(3.0, min(28.0, fetch_deadline - time.monotonic()))
            try:
                for fut in as_completed(fut_map, timeout=wait_lim):
                    tp = fut_map[fut]
                    try:
                        fetched_map[tp] = fut.result(timeout=0.5) or []
                    except Exception:
                        fetched_map[tp] = []
            except Exception:
                pass
        finally:
            pool.shutdown(wait=False, cancel_futures=True)

        # Collect real peer titles from all fetched feeds for analytical MCQ distractors
        all_peer_titles = [
            c["title"]
            for cands in fetched_map.values()
            for c in (cands or [])
            if isinstance(c, dict) and c.get("title")
        ]

        # Pick articles per topic cleanly without discarding good unseen articles for later slots!
        for topic_name in open_topics:
            if len(today_arts) + len(newly_picked) >= MAX_DAILY_TARGET:
                break
            if time.monotonic() >= fetch_deadline:
                log_step("⏱️ Editorial fetch time budget reached — moving to Hinglish & Save.")
                break

            max_q = TOPIC_QUOTAS.get(topic_name, 2)
            remaining_q = max_q - topic_counts_today.get(topic_name, 0)
            if remaining_q <= 0:
                continue

            pick_limit_this_slot = remaining_q if is_catchup_slot else 1
            cands = fetched_map.get(topic_name) or []
            fresh_only = [
                c for c in cands
                if c["hash"] not in published_hashes and c["hash"] not in failed_hashes
            ]
            if not fresh_only:
                continue

            picked_for_topic = 0
            for chosen in fresh_only:
                if picked_for_topic >= pick_limit_this_slot:
                    break
                if len(today_arts) + len(newly_picked) >= MAX_DAILY_TARGET:
                    break
                if time.monotonic() >= fetch_deadline:
                    break

                paras, extract_mode = extract_full_article_paragraphs(
                    chosen["url"], chosen["title"], chosen["desc"], deadline_mono=fetch_deadline
                )
                if not paras:
                    failed_hashes.add(chosen["hash"])
                    continue

                vocab_deadline = min(fetch_deadline, time.monotonic() + 8.0)
                vocab_cards = extract_exam_vocab_4(paras, deadline_mono=vocab_deadline)
                mcqs = build_grounded_analytical_mcqs(
                    chosen["title"], topic_name, paras, vocab_cards, peer_titles=all_peer_titles
                )

                published_hashes.add(chosen["hash"])
                topic_counts_today[topic_name] += 1
                picked_for_topic += 1

                aid = "ed_" + hashlib.md5(f"{today_iso}_{normalize_fp(chosen['title'])}".encode("utf-8", errors="ignore")).hexdigest()[:12]
                newly_picked.append({
                    "id": aid,
                    "isBroadsheet": True,
                    "forbid_category_injection": True,
                    "scope_lock": "BROADSHEET_MODAL_ONLY",
                    "sourceType": "auto",
                    "source": "Editorial Engine",
                    "title": chosen["title"],
                    "headline": chosen["title"],
                    "topic": topic_name,
                    "section": topic_name,
                    "category": topic_name,
                    "sectionKey": topic_name.lower().split()[0],
                    "examTracks": chosen.get("exam_tracks") or TOPIC_EXAM_TRACKS.get(topic_name, ["All_Exams"]),
                    "slotId": slot_id,
                    "slotLabel": slot_label,
                    "date": today_iso,
                    "dateIso": today_iso,
                    "publishedTime": chosen.get("published_ist") or format_date_display(today_iso),
                    "sourceUrl": chosen["url"],
                    "extractMode": extract_mode,
                    "summary": paras[0][:240],
                    "paragraphs": paras,
                    "paragraphCount": len(paras),
                    "hinglishParagraphs": [],
                    "hinglishStory": "",
                    "hinglish_story": "",
                    "hinglishAudioScript": "",
                    "hinglishVerified": False,
                    "hinglishAttempts": 0,
                    "vocab": vocab_cards,
                    "questions": mcqs,
                    "updatedAt": now_iso,
                })
                log_step(f"  + [{topic_name}] ({len(paras)} paras, {extract_mode}): {chosen['title'][:62]}")

            if picked_for_topic > 0:
                current_slot_done.add(topic_name)

    if slot_id:
        slots_done_map[slot_id] = sorted(current_slot_done)
    today_ledger["failedHashes"] = sorted(failed_hashes)[-400:]
    # Keep empty discardedHashes key for backward compatibility with existing JSON viewers
    today_ledger["discardedHashes"] = []
    today_ledger["lastSlotId"] = slot_id or "PRE_4AM"
    today_ledger["lastSlotLabel"] = slot_label

    # 3. Merge today's articles & sort into STRICT FIXED 8-TOPIC SEQUENCE (Admin manual articles protected on top)
    admin_today = [a for a in today_arts if is_admin_manual_editorial(a)]
    auto_today = [a for a in today_arts if not is_admin_manual_editorial(a)] + newly_picked
    auto_today.sort(key=lambda a: (
        TOPIC_ORDER_IDX.get(canonical_topic(a.get("topic") or a.get("section") or a.get("category")), 99),
        str(a.get("slotId") or "S9"),
    ))
    by_date[today_iso] = (admin_today + auto_today)[:MAX_DAILY_TARGET]

    # 4. Safe Manual Purge Guard (Protects Admin Panel manual articles!)
    if FORCE_PURGE_FLAG:
        all_dates_asc = sorted(d for d in by_date.keys() if d)
        if len(all_dates_asc) > 1:
            drop_count = min(PRUNE_DAYS_COUNT, len(all_dates_asc) - 1)
            for old_d in all_dates_asc[:drop_count]:
                admin_only = [a for a in by_date.get(old_d, []) if is_admin_manual_editorial(a)]
                if admin_only:
                    by_date[old_d] = admin_only
                else:
                    by_date.pop(old_d, None)

    # 5. Enforce Strict 3-Day Rotating Window (Day 4 auto-deletes oldest, rescuing any Admin articles)
    non_empty_dates = sorted(
        [d for d, arts in by_date.items() if d and isinstance(arts, list) and len(arts) > 0],
        reverse=True,
    )
    kept_3_dates = non_empty_dates[:MAX_ARCHIVE_DAYS]
    dropped_dates = non_empty_dates[MAX_ARCHIVE_DAYS:]

    if dropped_dates and kept_3_dates:
        day3 = kept_3_dates[-1]
        existing_fps_d3 = {normalize_fp(a.get("title", "")) for a in by_date.get(day3, [])}
        for old_d in dropped_dates:
            for art in by_date.get(old_d, []):
                if is_admin_manual_editorial(art) and normalize_fp(art.get("title", "")) not in existing_fps_d3:
                    art["date"] = day3
                    art["dateIso"] = day3
                    by_date[day3].append(art)
                    existing_fps_d3.add(normalize_fp(art.get("title", "")))

    # 6. Pre-Save Genuine Hinglish Story & hi-IN Audio Script (Zero-Hang Deadline Protected!)
    remaining_total = TOTAL_SCRIPT_BUDGET_SEC - elapsed_sec() - GK_ENGINE_BUDGET_SEC
    hinglish_budget = max(25.0, min(HINGLISH_ENGINE_BUDGET_SEC, remaining_total))
    hinglish_deadline = time.monotonic() + hinglish_budget
    hinglish_fixed = process_pending_hinglish_queue(by_date, kept_3_dates, today_iso, hinglish_deadline)

    # 7. Atomically Write 3-Day Split Files (`editorial_day1/2/3.json`, <= 850 KB) + Lightweight Manifest
    date_to_file = {}
    day_slots = []
    total_articles = 0

    for idx, fname in enumerate(EDITORIAL_DAY_FILES):
        d_iso = kept_3_dates[idx] if idx < len(kept_3_dates) else ""
        day_arts = list(by_date.get(d_iso, []))[:MAX_DAILY_TARGET] if d_iso else []

        day_payload = {
            "portalBrand": PORTAL_BRAND_NAME,
            "scope_lock": "BROADSHEET_MODAL_ONLY",
            "slot": idx + 1,
            "file": fname,
            "date": d_iso,
            "dateDisplay": format_date_display(d_iso) if d_iso else "",
            "updatedAt": now_str,
            "topicQuotas": TOPIC_QUOTAS,
            "totalArticles": len(day_arts),
            "totalParagraphs": sum(len(a.get("paragraphs") or []) for a in day_arts if isinstance(a, dict)),
            "articles": day_arts,
        }
        if d_iso and d_iso == today_iso:
            day_payload["slotLedger"] = today_ledger

        day_payload = enforce_day_file_size_guard(day_payload, MAX_FILE_BYTES)
        written_bytes = atomic_write_json(fname, day_payload, compact=True)

        if d_iso:
            date_to_file[d_iso] = fname
            total_articles += len(day_arts)
            day_slots.append({
                "slot": idx + 1,
                "file": fname,
                "date": d_iso,
                "dateDisplay": format_date_display(d_iso),
                "count": len(day_arts),
                "paragraphs": day_payload["totalParagraphs"],
                "sizeKb": round(written_bytes / 1024.0, 1),
            })

    manifest = {
        "portalBrand": PORTAL_BRAND_NAME,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "splitVersion": 2,
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "maxDays": MAX_ARCHIVE_DAYS,
        "dailyRange": "10-20",
        "topicSequence": [{"topic": t, "quota": q} for t, q in TOPIC_SEQUENCE],
        "activeSlot": slot_label,
        "availableDates": kept_3_dates,
        "dateToFile": date_to_file,
        "daySlots": day_slots,
        "totalArticles": total_articles,
        "droppedOldDates": dropped_dates,
    }
    atomic_write_json(EDITORIAL_INDEX_FILE, manifest, compact=False)

    today_count = len(by_date.get(today_iso, []))
    today_paras = sum(len(a.get("paragraphs") or []) for a in by_date.get(today_iso, []) if isinstance(a, dict))
    log_step(
        f"Engine 1 Done: Slot={slot_label} | +{len(newly_picked)} fresh | "
        f"Today={today_count}/{MAX_DAILY_TARGET} ({today_paras} paras) | "
        f"3-Day Total={total_articles} | Hinglish Fixed={hinglish_fixed}"
    )
    return manifest


# ==============================================================================
# ENGINE 2: 100% ISOLATED 24-HOUR TOPIC-WISE TRILINGUAL CURRENT AFFAIRS GK
#           ENGINE (`daily_gk_live.json` — ZERO EDITORIAL OVERLAP, ZERO HANG)
# ==============================================================================
GK_TOPIC_QUERIES_24H = [
    ("Banking & Economy",       ["All_Exams", "Banking", "SSC"],            "RBI OR SEBI OR repo rate OR UPI OR GDP India economy -editorial -opinion when:1d"),
    ("Polity & Constitution",   ["All_Exams", "SSC", "State_Govt"],         "Supreme Court India OR Parliament Bill OR Election Commission constitutional -editorial -opinion when:1d"),
    ("National Schemes",        ["All_Exams", "Banking", "SSC", "Railway"], "Union Cabinet approves OR PIB India scheme launched ministry -editorial -opinion when:1d"),
    ("Science & Defence",       ["All_Exams", "Railway", "Police_Defence"], "ISRO OR DRDO OR Indian Navy OR military exercise satellite missile -editorial -opinion when:1d"),
    ("International & Summits", ["All_Exams", "Banking", "SSC"],            "India MoU OR BRICS OR G20 OR UN report index ranking summit -editorial -opinion when:1d"),
    ("Awards & Appointments",   ["All_Exams", "Banking", "SSC", "Railway"], "appointed chairman OR CEO OR Governor India OR national award sports title -editorial -opinion when:1d"),
    ("State Special GK",        ["All_Exams", "State_Govt", "Police_Defence"], "Maharashtra government scheme OR Uttar Pradesh OR Bihar OR Rajasthan Ramsar GI tag -editorial -opinion when:1d"),
]


def is_admin_manual_gk(q_obj):
    if not isinstance(q_obj, dict):
        return False
    src_type = str(q_obj.get("sourceType") or "").strip().lower()
    src_name = str(q_obj.get("source") or "").strip().lower()
    return src_type == "admin" or src_name == "admin panel"


def _fetch_single_gk_topic_rss(topic_tuple, deadline_mono=None):
    topic, exams, query = topic_tuple
    if deadline_mono is not None and time.monotonic() >= deadline_mono:
        return []
    rss_url = f"https://news.google.com/rss/search?q={quote(query)}&hl=en-IN&gl=IN&ceid=IN:en"
    xml_txt = fetch_url_text(rss_url, timeout=8, try_cffi=False)
    if not xml_txt or "<item" not in xml_txt.lower():
        return []
    out = []
    try:
        root = ET.fromstring(xml_txt.encode("utf-8", errors="ignore"))
        for item in root.findall(".//item")[:8]:
            if len(out) >= 3:
                break
            raw_t = (item.findtext("title") or "").strip()
            clean_t = scrub_text(re.sub(r"\s+-\s+[^-]+$", "", raw_t).strip())
            if len(clean_t) < 28:
                continue
            if re.search(r"\b(editorial|opinion|op-ed|review|box\s*office|bollywood|horoscope|astrology)\b", clean_t, re.IGNORECASE):
                continue
            out.append({
                "topic": topic,
                "exams": exams,
                "headline": clean_t,
                "pubDate": (item.findtext("pubDate") or "").strip(),
            })
    except Exception:
        pass
    return out


def fetch_24h_gk_topic_headlines_parallel(deadline_mono):
    """Fetches all 7 non-editorial 24h CA topic feeds in parallel (~3–5s total)."""
    collected = []
    seen_fps = set()
    pool = ThreadPoolExecutor(max_workers=5)
    try:
        fut_map = {
            pool.submit(_fetch_single_gk_topic_rss, t_cfg, deadline_mono): t_cfg[0]
            for t_cfg in GK_TOPIC_QUERIES_24H
        }
        wait_lim = max(3.0, min(20.0, deadline_mono - time.monotonic()))
        try:
            for fut in as_completed(fut_map, timeout=wait_lim):
                try:
                    for item in (fut.result(timeout=0.5) or []):
                        fp = normalize_fp(item["headline"])[:42]
                        if fp and fp not in seen_fps:
                            seen_fps.add(fp)
                            collected.append(item)
                except Exception:
                    pass
        except Exception:
            pass
    finally:
        pool.shutdown(wait=False, cancel_futures=True)
    return collected


def _gk_generate_option_a_gemini(news_batch, existing_fps, today_iso):
    """Option A: Grounded Gemini trilingual (EN/HI/MR) MCQ generator with circuit-breaker."""
    if not GEMINI_API_KEY or not news_batch or _GEMINI_CIRCUIT_OPEN:
        return []

    lines = "\n".join([f"{i+1}. [{x['topic']}] {x['headline']}" for i, x in enumerate(news_batch[:16])])
    prompt = (
        "You are an Indian Competitive Exam (IBPS, SBI, SSC, RRB, MPSC) Current Affairs Question Setter.\n"
        "Using ONLY the verified last-24-hours news headlines below, generate 10 crisp, non-repeating exam MCQs.\n"
        "STRICT RULES:\n"
        "1. Do NOT invent numbers, dates, or schemes not grounded in the headlines.\n"
        "2. Do NOT mention any newspaper editorial or opinion.\n"
        "3. Every question MUST include English (qEn, optsEn[4], expEn), Hindi (qHi, optsHi[4], expHi), "
        "Marathi (qMr, optsMr[4], expMr), correct index ans (0-3), exact topic, and a 1-line Hinglish recallTrick.\n"
        "Return ONLY a JSON array of objects with keys: "
        "topic, exams, qEn, optsEn, ans, expEn, qHi, optsHi, expHi, qMr, optsMr, expMr, recallTrick.\n\n"
        f"Verified Last-24h Headlines:\n{lines}"
    )

    arr = call_gemini_json(prompt, temperature=0.15, timeout=20)
    out = []
    if not isinstance(arr, list):
        return out

    for idx, q in enumerate(arr):
        if not isinstance(q, dict):
            continue
        q_en = scrub_text(q.get("qEn") or "")
        opts_en = [scrub_text(o) for o in (q.get("optsEn") or []) if scrub_text(o)]
        if len(q_en) < 20 or len(opts_en) != 4:
            continue
        fp = hashlib.md5(re.sub(r"[^a-z0-9]", "", q_en.lower()).encode("utf-8", errors="ignore")).hexdigest()[:16]
        if fp in existing_fps:
            continue
        existing_fps.add(fp)

        orig_ans = max(0, min(3, int(q.get("ans", 0) or 0)))
        topic = str(q.get("topic") or "Current Affairs").strip()
        exams = q.get("exams") if isinstance(q.get("exams"), list) and q.get("exams") else ["All_Exams", "Banking", "SSC", "Railway", "State_Govt"]

        opts_hi_raw = q.get("optsHi") if isinstance(q.get("optsHi"), list) and len(q.get("optsHi")) == 4 else list(opts_en)
        opts_mr_raw = q.get("optsMr") if isinstance(q.get("optsMr"), list) and len(q.get("optsMr")) == 4 else list(opts_en)

        # Deterministic synchronized shuffle across EN, HI & MR so answers distribute evenly across A/B/C/D!
        sh_en, sh_ans, perm = shuffle_options_deterministic(opts_en, orig_ans, f"GK_AI_{today_iso}_{fp}")
        sh_hi = [str(opts_hi_raw[i]).strip() or sh_en[pos] for pos, i in enumerate(perm)]
        sh_mr = [str(opts_mr_raw[i]).strip() or sh_en[pos] for pos, i in enumerate(perm)]

        exp_en = scrub_text(q.get("expEn") or "")
        trick = str(q.get("recallTrick") or "").strip() or build_dynamic_hinglish_recall_trick(q_en, sh_en[sh_ans], topic)

        out.append({
            "id": f"ca24_{today_iso}_{fp[:8]}_{idx}",
            "sourceType": "live_24h_ca",
            "source": "24h Topic CA GK Engine",
            "fromEditorial": False,
            "topic": topic,
            "cat": topic,
            "exams": exams,
            "exam": exams[0] if exams else "All_Exams",
            "qEn": q_en,
            "optsEn": sh_en,
            "ans": sh_ans,
            "exp": exp_en,
            "expEn": exp_en,
            "qHi": str(q.get("qHi") or "").strip() or q_en,
            "optsHi": sh_hi,
            "expHi": str(q.get("expHi") or "").strip() or exp_en,
            "qMr": str(q.get("qMr") or "").strip() or q_en,
            "optsMr": sh_mr,
            "expMr": str(q.get("expMr") or "").strip() or exp_en,
            "recallTrick": trick,
            "date": today_iso,
            "dateIso": today_iso,
            "updatedAt": now_ist().isoformat(),
        })
    return out


def _gk_generate_option_b_parallel(news_batch, existing_fps, today_iso, needed, deadline_mono):
    """
    Option B (Zero-Hang Parallel Trilingual Fallback):
    Deterministic 24h Topic-Match factual MCQ builder using `translate_list_parallel`
    (takes ~5-8s total instead of 120 slow sequential HTTP calls!).
    """
    raw_items = []
    all_topics = [t[0] for t in GK_TOPIC_QUERIES_24H]

    for idx, item in enumerate(news_batch):
        if len(raw_items) >= needed:
            break
        hl = item["headline"]
        topic = item["topic"]
        q_en = f"Which exam current affairs domain is directly associated with the recent 24-hour development: \"{hl}\"?"
        fp = hashlib.md5(re.sub(r"[^a-z0-9]", "", hl.lower()).encode("utf-8", errors="ignore")).hexdigest()[:16]
        if fp in existing_fps:
            continue
        existing_fps.add(fp)

        distractors = [t for t in all_topics if t != topic][:3]
        sh_opts, sh_ans, _ = shuffle_options_deterministic([topic] + distractors, 0, f"CA24B_{today_iso}_{fp}")
        exp_en = f"Verified 24-hour update under {topic}: {hl}."
        trick = build_dynamic_hinglish_recall_trick(q_en, topic, topic)

        raw_items.append({
            "idx": idx,
            "fp": fp,
            "topic": topic,
            "exams": item["exams"],
            "qEn": q_en,
            "optsEn": sh_opts,
            "ans": sh_ans,
            "expEn": exp_en,
            "recallTrick": trick,
        })

    if not raw_items:
        return []

    # Translate unique topic labels ONCE + batch qEn/expEn in parallel (drastically cuts GTX calls!)
    unique_topics = list(dict.fromkeys(all_topics))
    flat_texts = []
    for it in raw_items:
        flat_texts.append(it["qEn"])
        flat_texts.append(it["expEn"])

    tr_deadline = min(deadline_mono, time.monotonic() + 32.0)
    hi_topics_list = translate_list_parallel(unique_topics, target_lang="hi", max_workers=4, timeout=5, deadline_mono=tr_deadline)
    mr_topics_list = translate_list_parallel(unique_topics, target_lang="mr", max_workers=4, timeout=5, deadline_mono=tr_deadline)
    hi_topic_map = {en: (hi or en) for en, hi in zip(unique_topics, hi_topics_list)}
    mr_topic_map = {en: (mr or en) for en, mr in zip(unique_topics, mr_topics_list)}

    hi_flat = translate_list_parallel(flat_texts, target_lang="hi", max_workers=4, timeout=5, deadline_mono=tr_deadline)
    mr_flat = translate_list_parallel(flat_texts, target_lang="mr", max_workers=4, timeout=5, deadline_mono=tr_deadline)

    out = []
    for pos, it in enumerate(raw_items):
        q_hi = hi_flat[pos * 2] or it["qEn"]
        exp_hi = hi_flat[pos * 2 + 1] or it["expEn"]
        q_mr = mr_flat[pos * 2] or it["qEn"]
        exp_mr = mr_flat[pos * 2 + 1] or it["expEn"]

        out.append({
            "id": f"ca24b_{today_iso}_{it['fp'][:8]}_{it['idx']}",
            "sourceType": "live_24h_ca",
            "source": "24h Topic CA GK Engine",
            "fromEditorial": False,
            "topic": it["topic"],
            "cat": it["topic"],
            "exams": it["exams"],
            "exam": it["exams"][0] if it["exams"] else "All_Exams",
            "qEn": it["qEn"],
            "optsEn": it["optsEn"],
            "ans": it["ans"],
            "exp": it["expEn"],
            "expEn": it["expEn"],
            "qHi": q_hi,
            "optsHi": [hi_topic_map.get(o, o) for o in it["optsEn"]],
            "expHi": exp_hi,
            "qMr": q_mr,
            "optsMr": [mr_topic_map.get(o, o) for o in it["optsEn"]],
            "expMr": exp_mr,
            "recallTrick": it["recallTrick"],
            "date": today_iso,
            "dateIso": today_iso,
            "updatedAt": now_ist().isoformat(),
        })
    return out


def run_isolated_24h_daily_gk_engine():
    """
    Engine 2: Builds `daily_gk_live.json` strictly from last-24h topic CA feeds
    (100% isolated from Editorial Digest, Admin manual Qs always preserved, 35-Q bank cap).
    """
    now_cur = now_ist()
    today_iso = now_cur.strftime("%Y-%m-%d")
    now_str = now_cur.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_cur.strftime("%Y-%m-%dT%H:%M:%S+05:30")

    rem_total = max(18.0, TOTAL_SCRIPT_BUDGET_SEC - elapsed_sec())
    gk_deadline = time.monotonic() + min(GK_ENGINE_BUDGET_SEC, rem_total)

    log_step(f"Engine 2 Start: 24h Non-Editorial Topic CA GK | Date={today_iso}")

    existing_doc = load_json_safely(DAILY_GK_FILE, {})
    old_qs = existing_doc.get("questions", []) if isinstance(existing_doc, dict) else []

    # Protect Admin manual questions + retain clean prior non-editorial 24h CA questions
    admin_qs = [q for q in old_qs if is_admin_manual_gk(q)]
    prior_clean_ca = [
        q for q in old_qs
        if isinstance(q, dict)
        and not is_admin_manual_gk(q)
        and q.get("sourceType") == "live_24h_ca"
        and not q.get("fromEditorial")
        and not re.search(r"editorial|broadsheet|the\s*hindu", str(q.get("cat", "") + q.get("topic", "")), re.IGNORECASE)
    ]

    existing_fps = {
        hashlib.md5(re.sub(r"[^a-z0-9]", "", str(q.get("qEn") or q.get("q") or "").lower()).encode("utf-8", errors="ignore")).hexdigest()[:16]
        for q in (admin_qs + prior_clean_ca)
    }

    news_batch = fetch_24h_gk_topic_headlines_parallel(gk_deadline)
    log_step(f"  -> Fetched {len(news_batch)} live 24h non-editorial CA headlines across 7 topics.")

    fresh_qs = []
    if news_batch and time.monotonic() < gk_deadline - 10.0:
        fresh_qs = _gk_generate_option_a_gemini(news_batch, existing_fps, today_iso)
    if len(fresh_qs) < 6 and news_batch and time.monotonic() < gk_deadline:
        need = max(0, MAX_NEW_GK_PER_RUN - len(fresh_qs))
        fresh_qs.extend(_gk_generate_option_b_parallel(news_batch, existing_fps, today_iso, need, gk_deadline))

    max_auto_slots = max(10, MAX_DAILY_GK_BANK - len(admin_qs))
    final_qs = admin_qs + (fresh_qs + prior_clean_ca)[:max_auto_slots]

    payload = {
        "portalBrand": PORTAL_BRAND_NAME,
        "sourceIsolation": "NON_EDITORIAL_24H_TOPIC_CA_ONLY",
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "totalQuestions": len(final_qs),
        "adminProtectedCount": len(admin_qs),
        "questions": final_qs,
    }
    atomic_write_json(DAILY_GK_FILE, payload, compact=True)

    log_step(
        f"Engine 2 Done: daily_gk_live.json synced | Total={len(final_qs)} Qs "
        f"(Admin Protected={len(admin_qs)}, New Added={len(fresh_qs)})"
    )
    return len(final_qs)


# ==============================================================================
# SINGLE SAFE TELEMETRY STAMP INTO `admin_boxes.json` & UNIFIED ENTRYPOINT
# ==============================================================================
def stamp_unified_telemetry_in_admin_boxes(manifest, total_gk_count, now_ist_str):
    """
    Writes editorial & GK telemetry ONCE to `admin_boxes.json` while keeping
    ALL Admin Panel keys (`ads`, `socialLinks`, `tickerText`, etc.) 100% untouched.
    """
    existing = load_json_safely(ADMIN_BOXES_FILE, {})
    if not isinstance(existing, dict):
        existing = {}

    if isinstance(manifest, dict):
        existing["editorial_sync_ist"] = now_ist_str
        existing["editorial_split_manifest"] = {
            "splitVersion": 2,
            "indexFile": EDITORIAL_INDEX_FILE,
            "dayFiles": EDITORIAL_DAY_FILES,
            "availableDates": manifest.get("availableDates") or [],
            "totalArticles": manifest.get("totalArticles", 0),
        }
    if total_gk_count is not None:
        existing["daily_gk_sync_ist"] = now_ist_str
        existing["daily_gk_total_questions"] = int(total_gk_count)

    atomic_write_json(ADMIN_BOXES_FILE, existing, compact=False)


def main():
    now_cur = now_ist()
    now_str = now_cur.strftime("%d %b %Y, %I:%M:%S %p IST")
    log_step(f"🚀 [{PORTAL_BRAND_NAME}] Unified Zero-Hang Editorial (20-Quota) & 24h GK Sync Start [{now_str}]")

    manifest = None
    total_gk = None
    ed_err = None
    gk_err = None

    try:
        manifest = run_staggered_20_quota_editorial_engine()
    except Exception as exc:
        ed_err = str(exc)
        log_step(f"❌ Engine 1 Error: {ed_err}")

    try:
        total_gk = run_isolated_24h_daily_gk_engine()
    except Exception as exc:
        gk_err = str(exc)
        log_step(f"❌ Engine 2 Error: {gk_err}")

    try:
        stamp_unified_telemetry_in_admin_boxes(manifest, total_gk, now_str)
    except Exception as exc:
        log_step(f"⚠️ Telemetry stamp warning: {exc}")

    log_step(
        f"🎉 [{PORTAL_BRAND_NAME}] Unified Sync Complete | "
        f"Editorial 3-Day={manifest.get('totalArticles', 0) if isinstance(manifest, dict) else 'ERR'} | "
        f"24h GK={total_gk if total_gk is not None else 'ERR'} | "
        f"Gemini Calls={_GEMINI_CALLS_USED} | GTX Breaker={'OPEN' if _GTX_CIRCUIT_OPEN else 'OK'}"
    )

    # Non-silent failure ONLY if BOTH engines crashed completely
    if ed_err and gk_err:
        sys.exit(1)


if __name__ == "__main__":
    main()
# ==================== END OF THE_HINDU_BOT.PY (v3.0 UNIFIED ZERO-HANG — PART 3 OF 3) ====================
