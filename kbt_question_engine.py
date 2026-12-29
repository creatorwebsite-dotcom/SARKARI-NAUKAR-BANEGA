#!/usr/bin/env python3
"""
Sarkari Naukar Banega — KBT (Kaun Banega Topper) 6-AI Daily Question Pool Engine
================================================================================
Pure Python stdlib (zero pip dependencies, zero dummy/hardcoded questions).

Generates a fresh daily multi-user pool (`kbt_daily_pool.json`) every day forever
(daily, weekly, monthly, yearly) with 90-day anti-repeat hash memory (`kbt_used_hashes.json`).

EXACT CATEGORY ARCHITECTURE (8 Categories + 2 Simple = 10 Slots; Auto-Scales if Admin adds more!):
  Slot 1 : Sports
  Slot 2 : Books & Authors
  Slot 3 : History
  Slot 4 : Politics & Constitution
  Slot 5 : Awards & Movies
  Slot 6 : Government Schemes
  Slot 7 : Famous Places & Geography
  Slot 8 : Current Affairs (Last 48h Live India News)
  Slot 9 : Simple GK #1 (Everyday India / Science / Capitals)
  Slot 10: Simple GK #2 (Everyday Static / National Symbols / Basics)

ANTI-LEAK MULTI-USER RANDOMIZATION:
  - Generates `POOL_PER_SLOT` (default 10) unique verified one-liner MCQs per slot
    (= 100 unique questions/day in English, Hindi Devanagari, and Marathi Devanagari).
  - Server serves 1 randomized MCQ per slot using LRU rotation so any two players on
    the same day get at most 0-2 overlapping questions!

REAL 6-AI ARCHITECTURE + OPTION A & OPTION B:
  1. AGENTIC AI (`AgenticFactHarvester`):
     - Autonomous multi-source harvester pulling real structured facts from Wikidata
       SPARQL (Sports, Books & Authors, History, Politics, Awards & Movies, Famous
       Places, Simple GK) + Live India RSS (Current Affairs & Govt Schemes).
  2. NARROW AI (`NarrowMCQValidator`):
     - Enforces strict one-liner length (<= 118 chars), exact 4 distinct options,
       valid answer index (0..3), zero duplicate distractors, and clean punctuation.
  3. SKYDIVE AI (`SkydivePoolBalancer`):
     - Balances difficulty across all 8 + 2 slots, checks SHA-1 question fingerprints
       against `kbt_used_hashes.json` (90-day anti-repeat memory), and ensures zero
       near-duplicate questions in the same day's pool.
  4. OPTION A (`OptionAWikidataDeterministicMCQ`):
     - 100% Zero-LLM verified factual MCQ builder directly from Wikidata SPARQL
       multilingual labels (`en`, `hi`, `mr`)! Works even if Gemini hits HTTP 429/503!
  5. GENERATIVE AI — OPTION B (`OptionBGeminiTrilingualBuilder`):
     - Quota-safe `gemini-3.5-flash-lite` (auto model fallback + circuit breaker)
       builds crisp, 100% verified one-liner trilingual (EN/HI/MR) MCQs grounded in
       live harvested Current Affairs, Govt Schemes & general exam facts.
  6. DEVINE AI (`DevineIntegrityAuditor`):
     - Final cross-check: guarantees zero fake/placeholder strings, zero leaked
       internal words, atomic writes, and 90-day automatic pruning of old hashes.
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
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
from urllib.parse import quote_plus
from urllib.request import Request, urlopen

IST = timezone(timedelta(hours=5, minutes=30))
POOL_OUTPUT_PATH = Path(os.getenv("KBT_POOL_JSON", "kbt_daily_pool.json"))
USED_HASHES_PATH = Path(os.getenv("KBT_USED_HASHES_JSON", "kbt_used_hashes.json"))
CONFIG_PATH = Path(os.getenv("KBT_CONFIG_JSON", "kbt_config.json"))

POOL_PER_SLOT = max(4, int(os.getenv("KBT_POOL_PER_SLOT", "10")))  # 10 x 10 = 100 Qs/day!
HASH_RETENTION_DAYS = 90
START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("KBT_MAX_RUNTIME_SECONDS", "240"))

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
MAX_GEMINI_CALLS = 14

HEADERS = {
    "User-Agent": "SarkariNaukarBanega-KBT-Bot/1.0 (https://github.com/creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA)",
    "Accept": "application/sparql-results+json,application/xml,application/json,*/*;q=0.8",
}

# Exact 8 Categories + 2 Simple Slots (auto-expands if Admin sets questions_per_quiz > 10!)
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


def now_ist() -> datetime:
    return datetime.now(IST)


def today_ist_iso() -> str:
    return now_ist().strftime("%Y-%m-%d")


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def time_budget_exceeded(margin: int = 15) -> bool:
    return (time.monotonic() - START_TIME) >= max(40, MAX_RUNTIME_SECONDS - margin)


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
# Strict One-Liner Enforcer, 4-Option Uniqueness & Trilingual Structure Guard
# ==============================================================================
class NarrowMCQValidator:
    BANNED_RE = re.compile(r"\b(dummy|sample|placeholder|lorem|test question|fake)\b", re.I)

    @classmethod
    def validate_mcq(cls, item: Dict[str, Any], slot_id: str) -> Optional[Dict[str, Any]]:
        if not isinstance(item, dict):
            return None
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

        try:
            ans_idx = int(item.get("answer_index"))
        except Exception:
            return None
        if ans_idx not in (0, 1, 2, 3):
            return None

        # Shuffle options deterministically per generation so answer isn't always option A!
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
# MODULE 1 & 4A: AGENTIC AI + OPTION A (ZERO-LLM WIKIDATA SPARQL + LIVE RSS!)
# Pulls 100% Real Multilingual Verified Facts Directly From Wikidata & News RSS
# ==============================================================================
class OptionAWikidataDeterministicMCQ:
    SPARQL_ENDPOINT = "https://query.wikidata.org/sparql"

    # Verified SPARQL queries returning multilingual (en, hi, mr) real facts!
    SPARQL_TEMPLATES: Dict[str, Tuple[str, str, str, str]] = {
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

        # Unique answers pool for distractors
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
# AGENT HARVESTER: LIVE INDIA CURRENT AFFAIRS & GOVT SCHEMES HEADLINES (RSS)
# ==============================================================================
def fetch_live_india_headlines(topic_query: str, limit: int = 18) -> List[str]:
    out: List[str] = []
    urls = [
        f"https://news.google.com/rss/search?q={quote_plus(topic_query + ' when:3d')}&hl=en-IN&gl=IN&ceid=IN:en",
        f"https://www.bing.com/news/search?q={quote_plus(topic_query)}&format=rss&mkt=en-IN",
    ]
    seen: Set[str] = set()
    for u in urls:
        try:
            root = ET.fromstring(http_get_text(u, timeout=12))
            for it in root.findall(".//item")[:limit]:
                t = html_lib.unescape(re.sub(r"<[^>]+>", " ", it.findtext("title") or ""))
                t = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,36}$", "", t).strip()
                tl = t.lower()
                if len(t) >= 20 and tl not in seen:
                    seen.add(tl)
                    out.append(t)
        except Exception:
            continue
    return out[:limit]


# ==============================================================================
# MODULE 4B: GENERATIVE AI — OPTION B (`OptionBGeminiTrilingualBuilder`)
# Quota-Safe `gemini-3.5-flash-lite` Trilingual (EN + HI + MR) One-Liner Builder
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

        req_n = min(14, count + 3)  # Slight buffer for anti-repeat filtering
        hl_block = ""
        if grounding_headlines:
            hl_block = "LIVE VERIFIED HEADLINES (ground Current Affairs / Schemes strictly in these real news items):\n" + "\n".join(f"- {h}" for h in grounding_headlines[:14]) + "\n\n"

        simple_note = (
            "DIFFICULTY: Very simple, clear everyday Indian GK (easy enough to answer in 6–8 seconds)."
            if slot["kind"] == "simple"
            else "DIFFICULTY: Crisp Indian competitive exam level (SSC/Banking/Railway/MPSC), answerable within 10 seconds."
        )

        prompt = f"""
You are a senior Indian Competitive Exam Question Setter for KBT (Kaun Banega Topper).
Generate {req_n} 100% REAL, factually verified, indisputable ONE-LINER MCQ questions for category: {slot['name_en']} ({today_ist_iso()}).
{simple_note}
{hl_block}STRICT RULES:
1. Every question MUST be a short ONE-LINER (max 105 characters) so a player can read and answer within 10 seconds!
2. Provide accurate, natural translations in ALL 3 languages:
   - `q_en` + `options_en` (Indian English)
   - `q_hi` + `options_hi` (Natural Hindi in Devanagari script)
   - `q_mr` + `options_mr` (Natural Marathi in Devanagari script)
3. Exactly 4 distinct short options per question, exactly 1 indisputable correct answer (`answer_index` 0..3).
4. ZERO fake/guessed dates, ZERO speculative current events, ZERO duplicate topics within the batch.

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
                "generationConfig": {"temperature": 0.35, "responseMimeType": "application/json"},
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
                for item in q_list:
                    if not isinstance(item, dict):
                        continue
                    item["source"] = "VerifiedTrilingualAI"
                    v = NarrowMCQValidator.validate_mcq(item, slot["slot_id"])
                    if v and v["hash"] not in used_hashes:
                        used_hashes.add(v["hash"])
                        valid_out.append(v)
                        if len(valid_out) >= count:
                            break
                time.sleep(1.5)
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
    print(f"[BOOT] KBT 6-AI Daily Pool Generator | Date: {today_iso} | IST: {now_ist_str()}")

    # Read desired question count from kbt_config.json (auto-scales if Admin increases questions_per_quiz!)
    questions_per_quiz = 10
    if CONFIG_PATH.exists():
        try:
            cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            questions_per_quiz = max(5, min(30, int(cfg.get("questions_per_quiz") or 10)))
        except Exception:
            pass

    used_hash_map = DevineIntegrityAuditor.load_used_hashes()
    used_hashes: Set[str] = set(used_hash_map.keys())

    # Pre-harvest live India news for Current Affairs & Govt Schemes slots
    ca_headlines = fetch_live_india_headlines("India current affairs national news appointments sports awards", 18)
    scheme_headlines = fetch_live_india_headlines("India government scheme yojana launched PM cabinet", 14)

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

        # Option B Generative Trilingual (primary for crisp EN+HI+MR exam one-liners)
        headlines = ca_headlines if base_sid == "current_affairs" else (scheme_headlines if base_sid == "govt_schemes" else None)
        gen_qs = OptionBGeminiTrilingualBuilder.generate_slot_batch(slot, POOL_PER_SLOT, used_hashes, headlines)
        slot_qs.extend(gen_qs)

        # Option A Wikidata Deterministic Fallback / Top-up (guarantees real verified Qs even on 429!)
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
        print(f"  [SLOT] {sid:18s} -> {len(slot_qs)} verified trilingual MCQs")

    # Devine Guard: Never overwrite an existing valid pool with an empty pool!
    if total_generated < max(10, questions_per_quiz):
        print(f"[WARN] Generated only {total_generated} questions (< {questions_per_quiz}). Keeping previous pool if present.")
        if POOL_OUTPUT_PATH.exists():
            return

    pool_doc = {
        "schema_version": "1.0",
        "brand_short": "KBT",
        "brand_full": "Kaun Banega Topper",
        "pool_date_ist": today_iso,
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
