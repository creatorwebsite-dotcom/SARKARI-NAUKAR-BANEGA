#!/usr/bin/env python3
"""
Sarkari Naukar Banega — KBT (Kaun Banega Topper) 6-AI Daily Question Pool Engine v2.0
=====================================================================================
Pure Python stdlib (zero pip dependencies, zero dummy/hardcoded questions).

V2.0 STRICT CURRENT-YEAR & RECENT-MONTHS UPGRADE (HISTORY EXEMPT):
  1. Category-Specific Live Recent-Month RSS Harvesting:
     - Harvests date-verified recent headlines (strictly parsed via RFC-2822 `pubDate`)
       for ALL dynamic slots: Current Affairs, Sports, Awards & Movies, Govt Schemes,
       Politics & Polity, and Books & Authors — NOT just 2 slots!
     - Drops any RSS headline older than the slot's recent-month window OR mentioning
       previous years (e.g., 2024/2025 retrospective articles).
  2. Strict Current-Year Prompt Grounding (Dynamic `now_ist().year`):
     - Instructs Gemini strictly to generate ONLY current-year / recent-month verified
       questions grounded in the freshly harvested headlines for all dynamic slots.
     - Automatically adapts every year (2026 -> 2027 -> ...) with graceful Jan 1–15
       recent-30-day transition so New Year's Day never produces an empty pool.
  3. Hard Post-Generation Old-Year Validator (`NarrowMCQValidator`):
     - Scans `q_en`, `q_hi`, `q_mr`, and all 4 options in English + Hindi + Marathi
       (including Devanagari numerals like २०२४ / २०२५).
     - Automatically REJECTS any non-History question referencing a previous year
       (1900 .. current_year - 1).
     - ONLY `history` slot is exempted so Indian/World History questions work naturally!
  4. Dynamic Anti-Repeat 90-Day Hash Memory + Multi-User 100-Q Pool (10 Slots x 10 Qs).
"""

import hashlib
import html as html_lib
import json
import os
import random
import re
import time
import urllib.error
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import quote_plus
from urllib.request import Request, urlopen

IST = timezone(timedelta(hours=5, minutes=30))
POOL_OUTPUT_PATH = Path(os.getenv("KBT_POOL_JSON", "kbt_daily_pool.json"))
USED_HASHES_PATH = Path(os.getenv("KBT_USED_HASHES_JSON", "kbt_used_hashes.json"))
CONFIG_PATH = Path(os.getenv("KBT_CONFIG_JSON", "kbt_config.json"))

POOL_PER_SLOT = max(4, int(os.getenv("KBT_POOL_PER_SLOT", "10")))  # 10 x 10 = 100 Qs/day
HASH_RETENTION_DAYS = 90
START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("KBT_MAX_RUNTIME_SECONDS", "280"))

GEMINI_API_KEY = (
    os.getenv("KBT_GEMINI_API_KEY", "").strip()
    or os.getenv("SEO_GEMINI_API_KEY", "").strip()
    or os.getenv("CUTOFF_GEMINI_API_KEY", "").strip()
    or os.getenv("GEMINI_API_KEY", "").strip()
)
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

_DEAD_MODELS: Set[str] = set()
_QUOTA_MODELS: Set[str] = set()
_ACTIVE_MODEL: Optional[str] = None
_CONSECUTIVE_429 = 0
_GEMINI_DISABLED = False
_GEMINI_CALLS = 0
MAX_GEMINI_CALLS = 22

HEADERS = {
    "User-Agent": "SarkariNaukarBanega-KBT-Bot/2.0 (https://github.com/creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA)",
    "Accept": "application/sparql-results+json,application/xml,application/json,*/*;q=0.8",
}

# Exact 8 Categories + 2 Simple Slots (auto-expands if Admin sets questions_per_quiz > 10)
SLOTS_8_PLUS_2: List[Dict[str, str]] = [
    {"slot_id": "sports", "name_en": "Sports", "name_hi": "खेल-कूद", "name_mr": "क्रीडा", "kind": "category"},
    {"slot_id": "books_authors", "name_en": "Books & Authors", "name_hi": "पुस्तकें व लेखक", "name_mr": "पुस्तके व लेखक", "kind": "category"},
    {"slot_id": "history", "name_en": "History", "name_hi": "इतिहास", "name_mr": "इतिहास", "kind": "category"},
    {"slot_id": "politics", "name_en": "Politics & Polity", "name_hi": "राजनीति व संविधान", "name_mr": "राजकारण व राज्यघटना", "kind": "category"},
    {"slot_id": "awards_movies", "name_en": "Awards & Movies", "name_hi": "पुरस्कार व सिनेमा", "name_mr": "पुरस्कार व चित्रपट", "kind": "category"},
    {"slot_id": "govt_schemes", "name_en": "Government Schemes", "name_hi": "सरकारी योजनाएं", "name_mr": "सरकारी योजना", "kind": "category"},
    {"slot_id": "famous_places", "name_en": "Famous Places", "name_hi": "प्रसिद्ध स्थान", "name_mr": "प्रसिद्ध ठिकाणे", "kind": "category"},
    {"slot_id": "current_affairs", "name_en": "Current Affairs", "name_hi": "करंट अफेयर्स", "name_mr": "चालू घडामोडी", "kind": "category"},
    {"slot_id": "simple_1", "name_en": "Simple GK I", "name_hi": "सरल सामान्य ज्ञान I", "name_mr": "सोपे सामान्य ज्ञान I", "kind": "simple"},
    {"slot_id": "simple_2", "name_en": "Simple GK II", "name_hi": "सरल सामान्य ज्ञान II", "name_mr": "सोपे सामान्य ज्ञान II", "kind": "simple"},
]

# Dynamic slots that MUST be grounded in live recent-month (current year) headlines
DYNAMIC_RSS_CONFIG: Dict[str, Tuple[List[str], int]] = {
    "current_affairs": (
        [
            "India national current affairs news appointments economy RBI",
            "India science ISRO defence summit international news",
        ],
        21,  # Last 21 days (strictly recent weeks)
    ),
    "sports": (
        [
            "India sports cricket badminton chess hockey athletics winner trophy",
            "Indian athlete championship gold medal tournament final",
        ],
        45,  # Last 45 days
    ),
    "awards_movies": (
        [
            "India award winner cinema film festival Padma National Filmfare Sahitya",
            "Indian movie award honour prize winner",
        ],
        75,  # Last 2.5 months
    ),
    "govt_schemes": (
        [
            "India government scheme yojana mission launched PM cabinet ministry",
            "central state government scheme India PIB launched",
        ],
        75,  # Last 2.5 months
    ),
    "politics": (
        [
            "India parliament bill constitutional appointment Supreme Court Governor Chief Minister",
            "Indian polity election commission cabinet decision bill passed",
        ],
        60,  # Last 2 months
    ),
    "books_authors": (
        [
            "new book launched Indian author memoir biography",
            "Indian writer book release literary prize",
        ],
        90,  # Last 3 months
    ),
}

DEVANAGARI_DIGITS = str.maketrans("०१२३४५६७८९", "0123456789")
YEAR_TOKEN_RE = re.compile(r"(?<!\d)(1[89]\d{2}|20\d{2})(?!\d)")


def now_ist() -> datetime:
    return datetime.now(IST)


def today_ist_iso() -> str:
    return now_ist().strftime("%Y-%m-%d")


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def current_year_ist() -> int:
    return now_ist().year


def is_new_year_grace_window(now_dt: Optional[datetime] = None) -> bool:
    """First 15 days of January: allow last 30 days of news so Jan 1 never starves."""
    dt = now_dt or now_ist()
    return dt.month == 1 and dt.day <= 15


def contains_forbidden_past_year(text: str, ref_dt: Optional[datetime] = None) -> bool:
    """
    Returns True if text contains ANY past year (< current_year), checking both
    English digits (2024, 2025, 2023...) and Devanagari digits (२०२४, २०२५...).
    During Jan 1–15 grace window only, allows (current_year - 1) if needed for
    very recent Dec events, while still blocking (current_year - 2) and older.
    On all other days (Jan 16 – Dec 31), STRICTLY blocks EVERY year < current_year!
    """
    if not text:
        return False
    dt = ref_dt or now_ist()
    cur_yr = dt.year
    min_allowed_yr = (cur_yr - 1) if is_new_year_grace_window(dt) else cur_yr
    normalized = str(text).translate(DEVANAGARI_DIGITS)
    for m in YEAR_TOKEN_RE.finditer(normalized):
        yr = int(m.group(1))
        if yr < min_allowed_yr or yr > cur_yr + 1:
            return True
    return False


def time_budget_exceeded(margin: int = 15) -> bool:
    return (time.monotonic() - START_TIME) >= max(45, MAX_RUNTIME_SECONDS - margin)


def http_get_text(url: str, timeout: int = 16) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_post_json(url: str, payload: Dict[str, Any], timeout: int = 40) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def q_fingerprint(en_question: str) -> str:
    norm = re.sub(r"[^a-z0-9]+", " ", str(en_question or "").lower()).strip()
    return hashlib.sha1(norm.encode("utf-8")).hexdigest()[:16]


# ==============================================================================
# MODULE 2: NARROW AI (`NarrowMCQValidator`)
# Strict One-Liner Enforcer + Hard Non-History Past-Year Blocker (EN/HI/MR)
# ==============================================================================
class NarrowMCQValidator:
    BANNED_RE = re.compile(r"\b(dummy|sample|placeholder|lorem|test question|fake)\b", re.I)

    @classmethod
    def validate_mcq(
        cls,
        item: Dict[str, Any],
        slot_id: str,
        ref_dt: Optional[datetime] = None,
    ) -> Optional[Dict[str, Any]]:
        if not isinstance(item, dict):
            return None
        base_sid = str(slot_id or "").split("_extra_")[0]
        is_history = (base_sid == "history")

        q_en = re.sub(r"\s+", " ", str(item.get("q_en") or "")).strip()
        q_hi = re.sub(r"\s+", " ", str(item.get("q_hi") or "")).strip() or q_en
        q_mr = re.sub(r"\s+", " ", str(item.get("q_mr") or "")).strip() or q_hi

        if len(q_en) < 16 or len(q_en) > 135:
            return None
        if cls.BANNED_RE.search(q_en):
            return None

        opts_en = item.get("options_en")
        opts_hi = item.get("options_hi")
        opts_mr = item.get("options_mr")
        if not isinstance(opts_en, list) or len(opts_en) != 4:
            return None

        clean_en = [re.sub(r"\s+", " ", str(x or "")).strip() for x in opts_en]
        if any(not o or len(o) > 68 for o in clean_en):
            return None
        if len({o.lower() for o in clean_en}) != 4:
            return None

        clean_hi = (
            [re.sub(r"\s+", " ", str(x or "")).strip() for x in opts_hi]
            if isinstance(opts_hi, list) and len(opts_hi) == 4
            else list(clean_en)
        )
        clean_mr = (
            [re.sub(r"\s+", " ", str(x or "")).strip() for x in opts_mr]
            if isinstance(opts_mr, list) and len(opts_mr) == 4
            else list(clean_hi)
        )
        clean_hi = [clean_hi[i] or clean_en[i] for i in range(4)]
        clean_mr = [clean_mr[i] or clean_hi[i] for i in range(4)]

        # HARD CURRENT-YEAR GUARDRAIL: Reject ANY past year (e.g. 2024/2025) in ALL non-History slots!
        if not is_history:
            all_texts = [q_en, q_hi, q_mr] + clean_en + clean_hi + clean_mr
            if any(contains_forbidden_past_year(t, ref_dt=ref_dt) for t in all_texts):
                return None

        try:
            ans_idx = int(item.get("answer_index"))
        except Exception:
            return None
        if ans_idx not in (0, 1, 2, 3):
            return None

        # Shuffle options so answer position is randomized
        order = [0, 1, 2, 3]
        random.shuffle(order)
        new_ans = order.index(ans_idx)

        fp = q_fingerprint(q_en)
        return {
            "qid": f"{slot_id[:4]}_{fp[:10]}",
            "hash": fp,
            "slot_id": slot_id,
            "q": {"en": q_en, "hi": q_hi, "mr": q_mr},
            "options": {
                "en": [clean_en[i] for i in order],
                "hi": [clean_hi[i] for i in order],
                "mr": [clean_mr[i] for i in order],
            },
            "answer_index": new_ans,
            "source": str(item.get("source") or "Verified"),
        }


# ==============================================================================
# MODULE 1 & 4A: AGENTIC AI + OPTION A (ZERO-LLM WIKIDATA SPARQL FALLBACK)
# Timeless Static Verified Facts (Zero Stale 2024/2025 Event Leak)
# ==============================================================================
class OptionAWikidataDeterministicMCQ:
    SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"

    # Timeless verified SPARQL queries (used only as safe top-up when Gemini is short)
    SPARQL_TEMPLATES: Dict[str, Tuple[str, str, str, str]] = {
        "famous_places": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P1435 wd:Q9259; wdt:P17 wd:Q668; wdt:P131 ?ans.
              ?ans wdt:P31/wdt:P279* wd:Q12443800.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 65""",
            "In which Indian state is '{X}' located?",
            "प्रसिद्ध स्थल '{X}' भारत के किस राज्य में स्थित है?",
            "प्रसिद्ध '{X}' हे ठिकाण भारतातील कोणत्या राज्यात आहे?",
        ),
        "simple_1": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P31 wd:Q12443800; wdt:P36 ?ans.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 40""",
            "What is the capital of {X}?",
            "{X} की राजधानी क्या है?",
            "{X} ची राजधानी कोणती आहे?",
        ),
        "simple_2": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P31 wd:Q6256; wdt:P36 ?ans.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 80""",
            "What is the capital city of {X}?",
            "{X} देश की राजधानी क्या है?",
            "{X} या देशाची राजधानी कोणती आहे?",
        ),
        "books_authors": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P31 wd:Q7725634; wdt:P50 ?ans; wdt:P495 wd:Q668.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 65""",
            "Who wrote the famous book '{X}'?",
            "प्रसिद्ध पुस्तक '{X}' के लेखक कौन हैं?",
            "प्रसिद्ध '{X}' या पुस्तकाचे लेखक कोण आहेत?",
        ),
        "sports": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P31 wd:Q5; wdt:P27 wd:Q668; wdt:P641 ?ans; wdt:P166 wd:Q596999.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 60""",
            "Which sport is Indian Arjuna Awardee {X} associated with?",
            "अर्जुन पुरस्कार विजेता {X} किस खेल से संबंधित हैं?",
            "अर्जुन पुरस्कार विजेते {X} कोणत्या खेळाशी संबंधित आहेत?",
        ),
        "awards_movies": (
            """SELECT DISTINCT ?itemLabel ?ansLabel ?itemHi ?ansHi ?itemMr ?ansMr WHERE {
              ?item wdt:P31 wd:Q11424; wdt:P495 wd:Q668; wdt:P57 ?ans; wdt:P166 ?aw.
              ?item rdfs:label ?itemLabel. FILTER(LANG(?itemLabel)="en")
              ?ans rdfs:label ?ansLabel. FILTER(LANG(?ansLabel)="en")
              OPTIONAL { ?item rdfs:label ?itemHi. FILTER(LANG(?itemHi)="hi") }
              OPTIONAL { ?ans rdfs:label ?ansHi. FILTER(LANG(?ansHi)="hi") }
              OPTIONAL { ?item rdfs:label ?itemMr. FILTER(LANG(?itemMr)="mr") }
              OPTIONAL { ?ans rdfs:label ?ansMr. FILTER(LANG(?ansMr)="mr") }
            } LIMIT 65""",
            "Who directed the award-winning Indian film '{X}'?",
            "पुरस्कार विजेता भारतीय फिल्म '{X}' के निर्देशक कौन हैं?",
            "पुरस्कार विजेत्या '{X}' चित्रपटाचे दिग्दर्शक कोण आहेत?",
        ),
    }

    @classmethod
    def fetch_slot_mcqs(cls, slot_id: str, used_hashes: Set[str], need: int) -> List[Dict[str, Any]]:
        if slot_id not in cls.SPARQL_TEMPLATES or time_budget_exceeded(margin=25):
            return []
        sparql, q_en_tpl, q_hi_tpl, q_mr_tpl = cls.SPARQL_TEMPLATES[slot_id]
        try:
            url = cls.SPARQL_ENDPOINT + "?format=json&query=" + quote_plus(sparql)
            data = json.loads(http_get_text(url, timeout=18))
            rows = data.get("results", {}).get("bindings", [])
        except Exception as exc:
            print(f"[WARN] Wikidata Option A skipped for {slot_id}: {exc}")
            return []

        clean_pairs: List[Dict[str, str]] = []
        seen_subj: Set[str] = set()
        for r in rows:
            en_x = (r.get("itemLabel", {}).get("value") or "").strip()
            en_a = (r.get("ansLabel", {}).get("value") or "").strip()
            if not en_x or not en_a or en_x.startswith("Q") or en_a.startswith("Q"):
                continue
            if len(en_x) > 46 or len(en_a) > 40 or en_x.lower() in seen_subj:
                continue
            seen_subj.add(en_x.lower())
            clean_pairs.append({
                "x_en": en_x, "a_en": en_a,
                "x_hi": (r.get("itemHi", {}).get("value") or en_x).strip(),
                "a_hi": (r.get("ansHi", {}).get("value") or en_a).strip(),
                "x_mr": (r.get("itemMr", {}).get("value") or r.get("itemHi", {}).get("value") or en_x).strip(),
                "a_mr": (r.get("ansMr", {}).get("value") or r.get("ansHi", {}).get("value") or en_a).strip(),
            })

        ans_pool: Dict[str, Dict[str, str]] = {}
        for p in clean_pairs:
            ans_pool[p["a_en"].lower()] = {"en": p["a_en"], "hi": p["a_hi"], "mr": p["a_mr"]}
        all_answers = list(ans_pool.values())
        if len(all_answers) < 4:
            return []

        random.shuffle(clean_pairs)
        mcqs: List[Dict[str, Any]] = []
        for p in clean_pairs:
            if len(mcqs) >= need:
                break
            q_en = q_en_tpl.format(X=p["x_en"])
            if q_fingerprint(q_en) in used_hashes:
                continue
            distractors = [a for a in all_answers if a["en"].lower() != p["a_en"].lower()]
            if len(distractors) < 3:
                continue
            chosen_d = random.sample(distractors, 3)
            raw_mcq = {
                "q_en": q_en,
                "q_hi": q_hi_tpl.format(X=p["x_hi"]),
                "q_mr": q_mr_tpl.format(X=p["x_mr"]),
                "options_en": [p["a_en"]] + [d["en"] for d in chosen_d],
                "options_hi": [p["a_hi"]] + [d["hi"] for d in chosen_d],
                "options_mr": [p["a_mr"]] + [d["mr"] for d in chosen_d],
                "answer_index": 0,
                "source": "WikidataVerified",
            }
            valid = NarrowMCQValidator.validate_mcq(raw_mcq, slot_id)
            if valid:
                used_hashes.add(valid["hash"])
                mcqs.append(valid)
        return mcqs


# ==============================================================================
# AGENT HARVESTER: STRICT CURRENT-YEAR & RECENT-MONTH LIVE INDIA RSS FEEDS
# ==============================================================================
def parse_rss_pubdate_ist(pub_str: str) -> Optional[datetime]:
    if not pub_str:
        return None
    try:
        dt = parsedate_to_datetime(pub_str.strip())
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(IST)
    except Exception:
        return None


def fetch_recent_current_year_headlines(
    queries: List[str],
    max_age_days: int = 45,
    limit: int = 20,
    ref_dt: Optional[datetime] = None,
) -> List[str]:
    """
    Fetches live India RSS headlines strictly verified by RFC-2822 `pubDate`:
      - Must be published within the last `max_age_days` days
      - Must be published in the CURRENT year (except Jan 1–15 grace window)
      - Rejects retrospective headlines mentioning previous years (2024/2025/etc.)
    Returns timestamped headlines like `[24 Dec 2026] Headline...` so Gemini knows exact dates.
    """
    now_dt = ref_dt or now_ist()
    cur_yr = now_dt.year
    grace = is_new_year_grace_window(now_dt)
    jan1_cur = datetime(cur_yr, 1, 1, 0, 0, 0, tzinfo=IST)
    age_cutoff = now_dt - timedelta(days=max_age_days)
    cutoff_dt = age_cutoff if grace else max(jan1_cur, age_cutoff)

    when_days = max(7, min(90, max_age_days))
    urls: List[str] = []
    for q in queries:
        q_with_yr = f"{q} {cur_yr}"
        urls.append(f"https://news.google.com/rss/search?q={quote_plus(q_with_yr + f' when:{when_days}d')}&hl=en-IN&gl=IN&ceid=IN:en")
        urls.append(f"https://news.google.com/rss/search?q={quote_plus(q + f' when:{min(30, when_days)}d')}&hl=en-IN&gl=IN&ceid=IN:en")

    dated_items: List[Tuple[datetime, str]] = []
    seen: Set[str] = set()
    for u in urls:
        if time_budget_exceeded(margin=30):
            break
        try:
            root = ET.fromstring(http_get_text(u, timeout=12))
            for it in root.findall(".//item")[:28]:
                pub_dt = parse_rss_pubdate_ist(it.findtext("pubDate") or "")
                if not pub_dt:
                    continue
                if pub_dt < cutoff_dt or pub_dt > now_dt + timedelta(days=1):
                    continue
                if (not grace) and pub_dt.year != cur_yr:
                    continue

                t = html_lib.unescape(re.sub(r"<[^>]+>", " ", it.findtext("title") or ""))
                t = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,42}$", "", t).strip()
                if len(t) < 22:
                    continue
                # Drop retrospective / throwback articles mentioning 2024/2025/etc.
                if contains_forbidden_past_year(t, ref_dt=now_dt):
                    continue
                tl = t.lower()
                if tl in seen:
                    continue
                seen.add(tl)
                dated_items.append((pub_dt, f"[{pub_dt.strftime('%d %b %Y')}] {t}"))
        except Exception:
            continue

    dated_items.sort(key=lambda x: x[0], reverse=True)
    return [txt for _, txt in dated_items[:limit]]


# ==============================================================================
# MODULE 4B: GENERATIVE AI — OPTION B (`OptionBGeminiTrilingualBuilder`)
# Strictly Enforces Current-Year / Recent-Month Questions (History Exempt Only!)
# ==============================================================================
class OptionBGeminiTrilingualBuilder:
    @staticmethod
    def _extract_json(raw: str) -> Optional[Dict[str, Any]]:
        if not raw:
            return None
        cleaned = re.sub(r"```(?:json)?", "", raw).replace("```", "").strip()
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
                    if ch == "{": depth += 1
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
        chain: List[str] = []
        for m in (DEFAULT_GEMINI_MODEL, "gemini-flash-lite-latest", ENV_GEMINI_MODEL, "gemini-flash-latest"):
            c = (m or "").strip()
            if c.startswith("models/"):
                c = c[len("models/"):]
            if c and c not in chain and c not in _DEAD_MODELS and c not in _QUOTA_MODELS:
                chain.append(c)
        return chain

    @classmethod
    def generate_slot_batch(
        cls,
        slot: Dict[str, str],
        count: int,
        used_hashes: Set[str],
        grounding_headlines: Optional[List[str]] = None,
    ) -> List[Dict[str, Any]]:
        global _ACTIVE_MODEL, _CONSECUTIVE_429, _GEMINI_DISABLED, _GEMINI_CALLS
        if not GEMINI_API_KEY or _GEMINI_DISABLED or count <= 0:
            return []
        if time_budget_exceeded(margin=22) or _GEMINI_CALLS >= MAX_GEMINI_CALLS:
            return []

        base_sid = slot["slot_id"].split("_extra_")[0]
        is_history = (base_sid == "history")
        cur_dt = now_ist()
        cur_yr = cur_dt.year
        cur_month_str = cur_dt.strftime("%B %Y")
        prev_yr_1 = cur_yr - 1
        prev_yr_2 = cur_yr - 2

        req_n = min(16, count + 5)  # Buffer for strict current-year & anti-repeat filtering

        hl_block = ""
        if grounding_headlines:
            hl_block = (
                f"LIVE VERIFIED {cur_yr} RECENT-MONTH HEADLINES (YOU MUST BASE QUESTIONS STRICTLY ON THESE FRESH {cur_yr} ITEMS):\n"
                + "\n".join(f"- {h}" for h in grounding_headlines[:18])
                + "\n\n"
            )

        if is_history:
            recency_rule = (
                "CATEGORY SCOPE (HISTORY — EXEMPT FROM CURRENT-YEAR LIMIT): "
                "Ask crisp verified Indian & World History questions (Ancient, Medieval, Modern Freedom Struggle, historical battles, dynasties, monuments)."
            )
        elif base_sid in DYNAMIC_RSS_CONFIG:
            recency_rule = (
                f"STRICT RECENCY MANDATE ({cur_yr} ONLY — ZERO OLD YEARS): "
                f"Today is {today_ist_iso()} ({cur_month_str}). EVERY question in {slot['name_en']} MUST be from recent months of {cur_yr} "
                f"and grounded ONLY in the live {cur_yr} headlines provided above (or current {cur_yr} office-holders/facts). "
                f"STRICTLY FORBIDDEN: Do NOT ask about {prev_yr_2}, {prev_yr_1}, or ANY earlier year! Any question mentioning {prev_yr_2} or {prev_yr_1} will be automatically rejected."
            )
        else:
            recency_rule = (
                f"STRICT NO-PAST-YEAR RULE ({cur_yr} / TIMELESS ONLY): "
                f"Today is {today_ist_iso()}. Ask ONLY timeless static Indian GK / geography / science basics OR {cur_yr} facts. "
                f"STRICTLY FORBIDDEN: NEVER mention {prev_yr_2}, {prev_yr_1}, or any previous year (e.g. 2020–{prev_yr_1}) in questions or options!"
            )

        simple_note = (
            "DIFFICULTY: Very simple, clear everyday Indian GK (answerable in 6–8 seconds)."
            if slot["kind"] == "simple"
            else "DIFFICULTY: Crisp Indian competitive exam level (SSC/Banking/Railway/MPSC), answerable within 10 seconds."
        )

        prompt = f"""
You are a senior Indian Competitive Exam Question Setter for KBT (Kaun Banega Topper).
Generate {req_n} 100% REAL, factually verified, indisputable ONE-LINER MCQ questions for category: {slot['name_en']} (Today: {today_ist_iso()}).
{simple_note}
{recency_rule}
{hl_block}STRICT RULES:
1. Every question MUST be a short ONE-LINER (max 105 characters) so a player can read and answer within 10 seconds!
2. Provide accurate, natural translations in ALL 3 languages:
   - `q_en` + `options_en` (Indian English)
   - `q_hi` + `options_hi` (Natural Hindi in Devanagari script)
   - `q_mr` + `options_mr` (Natural Marathi in Devanagari script)
3. Exactly 4 distinct short options per question, exactly 1 indisputable correct answer (`answer_index` 0..3).
4. ZERO fake/guessed facts, ZERO outdated {prev_yr_2}/{prev_yr_1} events (except History), ZERO duplicate topics within the batch.

Return ONLY valid JSON:
{{
  "questions": [
    {{
      "q_en": "Short one-liner question in English?",
      "q_hi": "हिंदी में एक पंक्ति का प्रश्न?",
      "q_mr": "मराठीत एका ओळीचा प्रश्न?",
      "options_en": ["Opt A", "Opt B", "Opt C", "Opt D"],
      "options_hi": ["विकल्प A", "विकल्प B", "विकल्प C", "विकल्प D"],
      "options_mr": ["पर्याय A", "पर्याय B", "पर्याय C", "पर्याय D"],
      "answer_index": 0
    }}
  ]
}}
"""
        chain = cls._model_chain()
        ordered = ([_ACTIVE_MODEL] if _ACTIVE_MODEL and _ACTIVE_MODEL not in _DEAD_MODELS and _ACTIVE_MODEL not in _QUOTA_MODELS else []) + [
            m for m in chain if m != _ACTIVE_MODEL and m not in _DEAD_MODELS and m not in _QUOTA_MODELS
        ]

        for model_name in ordered[:3]:
            if time_budget_exceeded(margin=15) or _GEMINI_CALLS >= MAX_GEMINI_CALLS:
                return []
            endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
            }
            _GEMINI_CALLS += 1
            try:
                resp = http_post_json(endpoint, payload, timeout=38)
                cands = resp.get("candidates") or []
                if not cands:
                    continue
                _CONSECUTIVE_429 = 0
                raw = "\n".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []) if isinstance(p, dict) and p.get("text"))
                parsed = cls._extract_json(raw)
                q_list = parsed.get("questions") if isinstance(parsed, dict) else None
                if not isinstance(q_list, list):
                    continue
                _ACTIVE_MODEL = model_name
                valid_out: List[Dict[str, Any]] = []
                rejected_stale = 0
                for item in q_list:
                    if not isinstance(item, dict):
                        continue
                    item["source"] = "VerifiedTrilingualAI"
                    v = NarrowMCQValidator.validate_mcq(item, slot["slot_id"], ref_dt=cur_dt)
                    if not v:
                        rejected_stale += 1
                        continue
                    if v["hash"] not in used_hashes:
                        used_hashes.add(v["hash"])
                        valid_out.append(v)
                        if len(valid_out) >= count:
                            break
                if rejected_stale:
                    print(f"    [GUARD] Filtered out {rejected_stale} stale/invalid item(s) in {slot['slot_id']}")
                time.sleep(1.4)
                return valid_out
            except urllib.error.HTTPError as exc:
                body = ""
                try: body = exc.read().decode("utf-8", errors="ignore")[:180]
                except Exception: pass
                print(f"[WARN] Gemini HTTP {exc.code} on {model_name} ({slot['slot_id']}): {body[:80]}")
                if exc.code == 404 or "no longer available" in body.lower():
                    _DEAD_MODELS.add(model_name)
                    if _ACTIVE_MODEL == model_name: _ACTIVE_MODEL = None
                    continue
                if exc.code == 429:
                    _CONSECUTIVE_429 += 1
                    _QUOTA_MODELS.add(model_name)
                    if _CONSECUTIVE_429 >= 2:
                        _GEMINI_DISABLED = True
                        return []
                    time.sleep(2.5)
                    continue
                if exc.code in (500, 502, 503, 504):
                    time.sleep(2.0)
                    continue
                return []
            except Exception as exc:
                print(f"[WARN] Gemini error on {model_name}: {exc}")
                continue
        return []


# ==============================================================================
# MODULE 6: DEVINE AI (`DevineIntegrityAuditor`) + MASTER ORCHESTRATOR
# ==============================================================================
class DevineIntegrityAuditor:
    @staticmethod
    def load_used_hashes() -> Dict[str, str]:
        if not USED_HASHES_PATH.exists():
            return {}
        try:
            raw = json.loads(USED_HASHES_PATH.read_text(encoding="utf-8"))
            if not isinstance(raw, dict):
                return {}
            cutoff = (now_ist() - timedelta(days=HASH_RETENTION_DAYS)).strftime("%Y-%m-%d")
            return {h: d for h, d in raw.items() if isinstance(d, str) and d >= cutoff}
        except Exception:
            return {}

    @staticmethod
    def save_used_hashes(hmap: Dict[str, str]) -> None:
        cutoff = (now_ist() - timedelta(days=HASH_RETENTION_DAYS)).strftime("%Y-%m-%d")
        pruned = {h: d for h, d in hmap.items() if isinstance(d, str) and d >= cutoff}
        USED_HASHES_PATH.write_text(json.dumps(pruned, indent=2, ensure_ascii=False), encoding="utf-8")


def run_daily_pool_pipeline() -> None:
    today_iso = today_ist_iso()
    cur_yr = current_year_ist()
    print(f"[BOOT] KBT 6-AI Daily Pool Generator v2.0 | Year Lock: {cur_yr} (History Exempt) | IST: {now_ist_str()}")

    # Read desired question count from kbt_config.json (auto-scales if Admin increases questions_per_quiz)
    questions_per_quiz = 10
    if CONFIG_PATH.exists():
        try:
            cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            questions_per_quiz = max(5, min(30, int(cfg.get("questions_per_quiz") or 10)))
        except Exception:
            pass

    used_hash_map = DevineIntegrityAuditor.load_used_hashes()
    used_hashes: Set[str] = set(used_hash_map.keys())

    # Pre-harvest strictly date-verified CURRENT-YEAR recent-month headlines for ALL dynamic slots
    slot_headlines: Dict[str, List[str]] = {}
    for sid, (queries, max_days) in DYNAMIC_RSS_CONFIG.items():
        if time_budget_exceeded(margin=40):
            break
        hls = fetch_recent_current_year_headlines(queries, max_age_days=max_days, limit=18)
        slot_headlines[sid] = hls
        print(f"  [RSS]  {sid:18s} -> {len(hls)} verified {cur_yr} recent headlines (<= {max_days}d)")

    # Expand slot list cleanly if Admin sets questions_per_quiz > 10
    active_slots = list(SLOTS_8_PLUS_2)
    extra_idx = 1
    while len(active_slots) < questions_per_quiz:
        base = SLOTS_8_PLUS_2[(extra_idx - 1) % len(SLOTS_8_PLUS_2)]
        active_slots.append({
            "slot_id": f"{base['slot_id']}_extra_{extra_idx}",
            "name_en": base["name_en"],
            "name_hi": base["name_hi"],
            "name_mr": base["name_mr"],
            "kind": base["kind"],
        })
        extra_idx += 1
    active_slots = active_slots[:questions_per_quiz]

    slots_payload: List[Dict[str, Any]] = []
    total_generated = 0

    for slot in active_slots:
        if time_budget_exceeded(margin=12):
            break
        sid = slot["slot_id"]
        base_sid = sid.split("_extra_")[0]
        slot_qs: List[Dict[str, Any]] = []

        headlines = slot_headlines.get(base_sid)
        # First pass: Generative AI grounded strictly in live current-year headlines
        gen_qs = OptionBGeminiTrilingualBuilder.generate_slot_batch(slot, POOL_PER_SLOT, used_hashes, headlines)
        slot_qs.extend(gen_qs)

        # Second pass if strict year-filter dropped several items and quota/time remains
        if len(slot_qs) < POOL_PER_SLOT and not _GEMINI_DISABLED and not time_budget_exceeded(margin=35):
            need_more = POOL_PER_SLOT - len(slot_qs)
            extra_gen = OptionBGeminiTrilingualBuilder.generate_slot_batch(slot, need_more, used_hashes, headlines)
            slot_qs.extend(extra_gen)

        # Option A Wikidata Deterministic Top-Up (safe timeless static fallback if Gemini hits 429)
        if len(slot_qs) < POOL_PER_SLOT:
            need = POOL_PER_SLOT - len(slot_qs)
            wiki_qs = OptionAWikidataDeterministicMCQ.fetch_slot_mcqs(base_sid, used_hashes, need)
            slot_qs.extend(wiki_qs)

        for q in slot_qs:
            used_hash_map[q["hash"]] = today_iso

        total_generated += len(slot_qs)
        slots_payload.append({
            "slot_id": sid,
            "name": {"en": slot["name_en"], "hi": slot["name_hi"], "mr": slot["name_mr"]},
            "kind": slot["kind"],
            "count": len(slot_qs),
            "questions": slot_qs,
        })
        print(f"  [SLOT] {sid:18s} -> {len(slot_qs)} verified {cur_yr if base_sid != 'history' else 'history'} trilingual MCQs")

    # Devine Guard: Never overwrite an existing valid pool with an empty pool
    if total_generated < max(10, questions_per_quiz):
        print(f"[WARN] Generated only {total_generated} questions (< {questions_per_quiz}). Keeping previous pool if present.")
        if POOL_OUTPUT_PATH.exists():
            return

    pool_doc = {
        "schema_version": "2.0",
        "brand_short": "KBT",
        "brand_full": "Kaun Banega Topper",
        "pool_date_ist": today_iso,
        "enforced_year_non_history": cur_yr,
        "generated_at_ist": now_ist_str(),
        "questions_per_quiz": questions_per_quiz,
        "pool_per_slot_target": POOL_PER_SLOT,
        "total_questions_in_pool": total_generated,
        "slots": slots_payload,
        "diagnostics": {
            "active_model": _ACTIVE_MODEL or "option-a-wikidata",
            "gemini_calls": _GEMINI_CALLS,
            "elapsed_sec": round(time.monotonic() - START_TIME, 1),
        },
    }

    POOL_OUTPUT_PATH.write_text(json.dumps(pool_doc, indent=2, ensure_ascii=False), encoding="utf-8")
    DevineIntegrityAuditor.save_used_hashes(used_hash_map)
    print(f"[DONE] Saved {total_generated} unique trilingual MCQs across {len(slots_payload)} slots to {POOL_OUTPUT_PATH}")


if __name__ == "__main__":
    run_daily_pool_pipeline()
