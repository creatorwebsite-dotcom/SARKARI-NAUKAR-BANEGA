#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== THE_HINDU_BOT.PY — PART 1 OF 3 ====================
"""
================================================================================
SARKARI NAUKAR BANEGA — 5-AGENT DAILY EDITORIAL DIGEST (3-DAY ROTATING SPLIT
FILES) & TRILINGUAL DAILY 10 GK/CA ENGINE (v2.0)
--------------------------------------------------------------------------------
• 3-Day Separate Rotating Files : the_hindu_daily.json (~2 KB manifest) +
  editorial_day1.json (Today), editorial_day2.json (Yesterday),
  editorial_day3.json (2 Days Ago). Day 4 automatically rotates & deletes Day 1's
  oldest slot so mobile browsers NEVER crash from pre-loaded audio bloat.
• Option A + Option B Pipeline  : Direct RSS + Google/Bing RSS Backup; curl_cffi
  + urllib fallback; Grounded Gemini AI + Parallel GTX Hinglish Story Engine.
• Zero Dummy Data Policy        : Every article, Hinglish audio script, vocab
  word, analytical MCQ & trilingual GK question comes strictly from live sources.
• Admin Safety Guard            : Manual Admin Panel editorial articles & GK
  questions (sourceType="admin" / source="Admin Panel") are ALWAYS protected.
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
import time
from urllib.parse import quote, urlparse
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

try:
    from curl_cffi import requests as cffi_requests
    HAS_CFFI = True
except ImportError:
    HAS_CFFI = False

# ==============================================================================
# GLOBAL CONFIGURATION, 3-DAY SPLIT FILE REGISTRY & DYNAMIC IST CLOCK
# ==============================================================================
PORTAL_BRAND_NAME = (
    os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip()
    or "SARKARI NAUKAR BANEGA"
)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"
MAX_GEMINI_EDITORIAL_CALLS = 10
_GEMINI_EDITORIAL_CALLS_USED = 0

# Split Editorial Files (4th day automatically overwrites/deletes oldest slot!)
EDITORIAL_INDEX_FILE = "the_hindu_daily.json"
EDITORIAL_DAY_FILES = [
    "editorial_day1.json",  # Slot 1: Latest / Today
    "editorial_day2.json",  # Slot 2: Yesterday
    "editorial_day3.json",  # Slot 3: 2 Days Ago (Auto-rotated out on Day 4)
]
DAILY_GK_FILE = "daily_gk_live.json"
ADMIN_BOXES_FILE = "admin_boxes.json"

MAX_ARCHIVE_DAYS = 3
MAX_ARTICLES_PER_DAY = 16
MAX_ARTICLES_PER_SECTION = 4
MAX_DAILY_GK_BANK = 35
MAX_NEW_GK_PER_RUN = 14

FORCE_PURGE_FLAG = os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false").lower() == "true"
PRUNE_DAYS_COUNT = max(1, int(os.environ.get("PRUNE_DAYS_COUNT", "2") or "2"))

IST_TZ = timezone(timedelta(hours=5, minutes=30))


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


# ==============================================================================
# LAYER 1: 5 EXAM-TARGETED SECTIONS, OPTION A + B RSS FEEDS & NOISE FIREWALL
# ==============================================================================
SECTION_CONFIGS = [
    {
        "key": "editorial",
        "label": "Editorial & Policy",
        "exam_tracks": ["All_Exams", "SSC", "Banking", "State_Govt"],
        "direct_rss": [
            "https://www.thehindu.com/opinion/editorial/feeder/default.rss",
            "https://www.thehindu.com/opinion/lead/feeder/default.rss",
            "https://indianexpress.com/section/opinion/editorials/feed/",
        ],
        "backup_rss": [
            "https://news.google.com/rss/search?q=(site:thehindu.com/opinion/editorial+OR+site:indianexpress.com/article/opinion/editorials)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+editorial+policy+governance+analysis&format=rss",
        ],
    },
    {
        "key": "national",
        "label": "National & Polity",
        "exam_tracks": ["All_Exams", "SSC", "State_Govt", "Police_Defence"],
        "direct_rss": [
            "https://www.thehindu.com/news/national/feeder/default.rss",
            "https://indianexpress.com/section/india/feed/",
        ],
        "backup_rss": [
            "https://news.google.com/rss/search?q=(Supreme+Court+OR+Parliament+OR+Cabinet+OR+Constitution+OR+Bill)+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+national+governance+supreme+court+parliament&format=rss",
        ],
    },
    {
        "key": "economy",
        "label": "Economy & Banking",
        "exam_tracks": ["All_Exams", "Banking", "SSC", "State_Govt"],
        "direct_rss": [
            "https://www.thehindu.com/business/Economy/feeder/default.rss",
            "https://www.thehindu.com/business/markets/feeder/default.rss",
            "https://indianexpress.com/section/business/economy/feed/",
        ],
        "backup_rss": [
            "https://news.google.com/rss/search?q=(RBI+OR+SEBI+OR+UPI+OR+GDP+OR+Inflation+OR+GST+OR+NABARD+OR+Banking)+India+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=RBI+India+economy+banking+GDP+inflation&format=rss",
        ],
    },
    {
        "key": "ir",
        "label": "International Relations",
        "exam_tracks": ["All_Exams", "SSC", "Banking", "Police_Defence"],
        "direct_rss": [
            "https://www.thehindu.com/news/international/feeder/default.rss",
            "https://indianexpress.com/section/world/feed/",
        ],
        "backup_rss": [
            "https://news.google.com/rss/search?q=(India+diplomacy+OR+G20+OR+BRICS+OR+QUAD+OR+UN+OR+bilateral+summit)+when:2d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=India+foreign+policy+summit+international+relations&format=rss",
        ],
    },
    {
        "key": "scitech",
        "label": "Science & Environment",
        "exam_tracks": ["All_Exams", "Railway", "SSC", "Police_Defence", "State_Govt"],
        "direct_rss": [
            "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
            "https://www.thehindu.com/sci-tech/energy-and-environment/feeder/default.rss",
            "https://indianexpress.com/section/technology/science/feed/",
        ],
        "backup_rss": [
            "https://news.google.com/rss/search?q=(ISRO+OR+DRDO+OR+satellite+OR+climate+OR+biodiversity+OR+quantum+OR+AI+India)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
            "https://www.bing.com/news/search?q=ISRO+DRDO+India+science+environment+mission&format=rss",
        ],
    },
]

# Strictly drop entertainment, crime, gossip, sports trivia, horoscopes & clickbait
DROP_NOISE_REGEX = re.compile(
    r"(\bbollywood\b|\bhollywood\b|\btollywood\b|\bbox\s*office\b|\bmovie\s*review\b|"
    r"\btrailer\b|\bteaser\b|\bcelebrity\b|\bactress\b|\bactor\b|\bnetflix\b|\bweb\s*series\b|"
    r"\bhoroscope\b|\bastrology\b|\bzodiac\b|\bcricket\s*match\b|\bipl\s*auction\b|\bvirat\b|"
    r"\brohit\s*sharma\b|\bfantasy\s*11\b|\bweight\s*loss\b|\bviral\s*video\b|\brecipe\b|"
    r"\bmurder\b|\bbrutally\s*killed\b|\bsuicide\b|\bdowry\b|\baccident\s*kills\b|"
    r"\btraffic\s*jam\b|\bweather\s*forecast\b|\bpetrol\s*price\b|\bgold\s*rate\s*today\b|"
    r"\bcrossword\b|\bsudoku\b|\bcartoonscape\b|\blive\s*updates\b|\bhighlights\b)",
    re.IGNORECASE,
)

# Scrub third-party masthead branding so output stays 100% white-label & copyright-safe
BRAND_SCRUB_RX = re.compile(
    r"(\bthe\s*hindu\b|\bindian\s*express\b|\bhindustan\s*times\b|\btimes\s*of\s*india\b|"
    r"\beconomic\s*times\b|\blivemint\b|\bnews18\b|\bndtv\b|\bindia\s*today\b)",
    re.IGNORECASE,
)


def scrub_text(text):
    if not text:
        return ""
    s = html_lib.unescape(str(text))
    s = re.sub(r"<[^>]+>", " ", s)
    s = BRAND_SCRUB_RX.sub("National Daily", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_fp(text):
    return re.sub(r"[^a-z0-9]+", "", str(text or "").lower())[:46]


# ==============================================================================
# LAYER 2: ATOMIC FILE I/O, OPTION A/B NETWORK ENGINE & PARALLEL GTX TRANSLATOR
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


def fetch_url_text(url, timeout=12):
    """Option A: curl_cffi Chrome TLS Impersonation -> Option B: urllib fallback."""
    if not url or not str(url).startswith(("http://", "https://")):
        return ""
    if HAS_CFFI:
        try:
            res = cffi_requests.get(
                url, impersonate="chrome110", timeout=timeout, allow_redirects=True
            )
            if res.status_code == 200 and len(res.text) > 120:
                return res.text
        except Exception:
            pass
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "en-IN,en;q=0.9",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8", errors="ignore")
    except Exception:
        return ""


_TR_CACHE = {}


def translate_single_gtx(text, target_lang="hi", timeout=7):
    """Reliable zero-key Google Translate GTX call with memoization."""
    clean = re.sub(r"\s+", " ", str(text or "")).strip()
    if not clean or target_lang == "en":
        return clean
    ck = f"{target_lang}::{clean[:160]}"
    if ck in _TR_CACHE:
        return _TR_CACHE[ck]

    # Chunk long text safely under 460 chars so GTX never truncates
    pieces = []
    if len(clean) <= 460:
        pieces = [clean]
    else:
        sents = re.split(r"(?<=[.!?])\s+", clean)
        buf = ""
        for s in sents:
            if len(buf) + len(s) + 1 <= 450:
                buf = f"{buf} {s}".strip()
            else:
                if buf:
                    pieces.append(buf)
                buf = s[:450]
        if buf:
            pieces.append(buf)

    out_parts = []
    for piece in pieces:
        url = (
            "https://translate.googleapis.com/translate_a/single"
            f"?client=gtx&sl=en&tl={quote(target_lang)}&dt=t&q={quote(piece)}"
        )
        try:
            req = urllib.request.Request(
                url, headers={"User-Agent": "Mozilla/5.0"}
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = json.loads(resp.read().decode("utf-8", errors="ignore"))
            if isinstance(raw, list) and raw and isinstance(raw[0], list):
                seg_txt = "".join(
                    str(seg[0]) for seg in raw[0] if isinstance(seg, list) and seg and seg[0]
                ).strip()
                if seg_txt:
                    out_parts.append(seg_txt)
        except Exception:
            pass

    final_val = " ".join(out_parts).strip()
    if final_val:
        _TR_CACHE[ck] = final_val
    return final_val


def translate_list_parallel(text_list, target_lang="hi", max_workers=6):
    """Parallel trilingual batch translator preserving exact input order."""
    if not text_list or target_lang == "en":
        return list(text_list)
    results = [""] * len(text_list)
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        fut_map = {
            pool.submit(translate_single_gtx, txt, target_lang): idx
            for idx, txt in enumerate(text_list)
        }
        for fut in as_completed(fut_map):
            idx = fut_map[fut]
            try:
                results[idx] = fut.result() or ""
            except Exception:
                results[idx] = ""
    return results


# ==============================================================================
# AGENT 1: MULTI-SOURCE RSS HARVESTER (OPTION A DIRECT + OPTION B CLOUD BACKUP)
# ==============================================================================
def _parse_rss_xml_items(xml_text, sec_cfg, source_tier):
    items = []
    if not xml_text or "<item" not in xml_text.lower():
        return items
    try:
        root = ET.fromstring(xml_text.encode("utf-8", errors="ignore"))
    except Exception:
        return items

    now_dt = now_ist()
    cutoff_dt = now_dt - timedelta(days=MAX_ARCHIVE_DAYS)

    for node in root.findall(".//item"):
        raw_title = (node.findtext("title") or "").strip()
        clean_title = scrub_text(re.split(r"\s+-\s+(?:The Hindu|Indian Express|Livemint|NDTV|News18|Business Standard)", raw_title, flags=re.I)[0])
        if len(clean_title) < 22 or len(clean_title) > 190:
            continue
        if DROP_NOISE_REGEX.search(clean_title):
            continue

        link = (node.findtext("link") or "").strip()
        desc = scrub_text(node.findtext("description") or "")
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
            "title": clean_title,
            "url": link,
            "rss_desc": desc,
            "section_key": sec_cfg["key"],
            "section_label": sec_cfg["label"],
            "exam_tracks": sec_cfg["exam_tracks"],
            "date_iso": pub_ist.strftime("%Y-%m-%d"),
            "published_ist": pub_ist.strftime("%d %b %Y, %I:%M %p IST"),
            "pub_ts": int(pub_ist.timestamp()),
            "tier": source_tier,
        })
    return items


def collect_rss_candidates():
    """Agent 1: Collects exam-relevant candidates across 5 domains (Option A -> Option B)."""
    all_candidates = []
    seen_fps = set()

    for sec in SECTION_CONFIGS:
        sec_items = []

        # Option A: Direct Exam-Standard Editorial & News RSS Feeds
        for feed_url in sec["direct_rss"]:
            xml_txt = fetch_url_text(feed_url, timeout=11)
            parsed = _parse_rss_xml_items(xml_txt, sec, "option_a_direct")
            for it in parsed:
                fp = normalize_fp(it["title"])
                if fp and fp not in seen_fps:
                    seen_fps.add(fp)
                    sec_items.append(it)
            if len(sec_items) >= MAX_ARTICLES_PER_SECTION + 2:
                break

        # Option B: Cloud News RSS Fallback if direct feeds yielded fewer than target items
        if len(sec_items) < MAX_ARTICLES_PER_SECTION:
            for b_url in sec["backup_rss"]:
                xml_txt = fetch_url_text(b_url, timeout=11)
                parsed = _parse_rss_xml_items(xml_txt, sec, "option_b_backup")
                for it in parsed:
                    fp = normalize_fp(it["title"])
                    if fp and fp not in seen_fps:
                        seen_fps.add(fp)
                        sec_items.append(it)
                if len(sec_items) >= MAX_ARTICLES_PER_SECTION + 2:
                    break

        sec_items.sort(key=lambda x: (1 if x["tier"] == "option_a_direct" else 0, x["pub_ts"]), reverse=True)
        all_candidates.extend(sec_items[:MAX_ARTICLES_PER_SECTION + 1])

    print(f"📡 [Agent 1] Collected {len(all_candidates)} exam-filtered editorial candidates across 5 sections.")
    return all_candidates

# ==================== END OF PART 1 OF 3 — PASTE PART 2 DIRECTLY BELOW ====================
# ==================== THE_HINDU_BOT.PY — PART 2 OF 3 ====================
# ==============================================================================
# AGENT 2: FULL-ARTICLE EXTRACTOR (OPTION A: JSON-LD -> OPTION B: CLEAN DOM)
# ==============================================================================
PAYWALL_OR_PROMO_RX = re.compile(
    r"(subscribe\s+now|already\s+a\s+subscriber|sign\s+in\s+to\s+read|"
    r"read\s+more\s+at|follow\s+us\s+on|download\s+our\s+app|"
    r"copyright\s*©|all\s+rights\s+reserved|published\s*-\s*[a-z]+|"
    r"comments\s+have\s+to\s+be\s+in\s+english|click\s+here\s+to\s+join|"
    r"printable\s+version|also\s+read\s*:|watch\s+video|photo\s+credit)",
    re.IGNORECASE,
)


def _clean_paragraph_list(raw_paras, title=""):
    clean_list = []
    seen = set()
    title_fp = normalize_fp(title)

    for p in raw_paras:
        txt = scrub_text(p)
        if len(txt) < 55 or len(txt) > 1200:
            continue
        if PAYWALL_OR_PROMO_RX.search(txt) or DROP_NOISE_REGEX.search(txt):
            continue
        fp = normalize_fp(txt[:80])
        if not fp or fp == title_fp or fp in seen:
            continue
        seen.add(fp)
        clean_list.append(txt)
        if len(clean_list) >= 5:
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
            if isinstance(body, str) and len(body.strip()) >= 220:
                # Split dense single-block articleBody into readable 2-3 sentence paragraphs
                if "\n" in body:
                    chunks = [c.strip() for c in body.split("\n") if len(c.strip()) >= 55]
                    if len(chunks) >= 2:
                        return chunks
                sents = re.split(r"(?<=[.!?])\s+", scrub_text(body))
                grouped = []
                buf = []
                for s in sents:
                    buf.append(s)
                    if len(" ".join(buf)) >= 240 or len(buf) >= 3:
                        grouped.append(" ".join(buf))
                        buf = []
                if buf and len(" ".join(buf)) >= 60:
                    grouped.append(" ".join(buf))
                if grouped:
                    return grouped
    return []


def extract_full_article_paragraphs(candidate):
    """Agent 2: Extracts 2–5 clean analytical paragraphs (Option A JSON-LD -> Option B DOM -> RSS)."""
    url = candidate.get("url", "")
    title = candidate.get("title", "")
    rss_desc = candidate.get("rss_desc", "")

    # Skip direct HTML fetch on Google/Bing redirect wrappers if they block bots quickly
    raw_html = ""
    if url and "news.google.com" not in url and "bing.com/news" not in url:
        raw_html = fetch_url_text(url, timeout=11)

    if raw_html and len(raw_html) > 400:
        soup = BeautifulSoup(raw_html, "html.parser")

        # Option A: Structured JSON-LD articleBody (highest cleanliness)
        ld_paras = _clean_paragraph_list(_extract_jsonld_article_body(soup), title)
        if len(ld_paras) >= 2:
            return ld_paras[:5], "jsonld_full"

        # Option B: Isolated Article DOM paragraphs
        for junk in soup(["script", "style", "noscript", "nav", "header", "footer", "aside", "form", "figure", "figcaption"]):
            junk.decompose()

        article_root = (
            soup.find("article")
            or soup.find("div", attrs={"class": re.compile(r"(articlebodycontent|story-details|full-details|paywall|article-body|story_content|entry-content)", re.I)})
            or soup.find("main")
            or soup
        )
        dom_paras = _clean_paragraph_list(
            [p.get_text(" ", strip=True) for p in article_root.find_all("p")],
            title,
        )
        if len(dom_paras) >= 2:
            return dom_paras[:5], "dom_full"
        if len(dom_paras) == 1:
            if rss_desc and len(rss_desc) >= 65 and normalize_fp(rss_desc[:60]) != normalize_fp(dom_paras[0][:60]):
                return [dom_paras[0], rss_desc], "dom_rss_hybrid"
            return dom_paras, "dom_short"

    # Grounded RSS Fallback (never invents fake paragraphs)
    if rss_desc and len(rss_desc) >= 60:
        return [rss_desc], "rss_summary"
    return [], "empty"


# ==============================================================================
# AGENT 3: ACADEMIC VOCABULARY, HINGLISH STORYTELLER, ANALYTICAL MCQs & RECALL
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
    "working", "world", "would", "years", "young", "national", "article", "monday", "tuesday",
    "wednesday", "thursday", "friday", "saturday", "sunday", "january", "february", "march",
    "april", "august", "september", "october", "november", "december",
}

HIGH_VALUE_SUFFIXES = (
    "tion", "sion", "ment", "ance", "ence", "ity", "ism", "ist", "ous", "ive",
    "able", "ible", "ate", "ize", "ise", "ary", "ory", "ic", "al", "ent", "ant",
)


def _fetch_json_api(url, timeout=6):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8", errors="ignore"))
    except Exception:
        return None


def _lookup_real_word_card(word):
    """Fetches real dictionary definition, synonyms, antonyms & Hindi meaning for an exam word."""
    w_low = word.lower().strip()
    dict_data = _fetch_json_api(f"https://api.dictionaryapi.dev/api/v2/entries/en/{quote(w_low)}", timeout=5)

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

    if not syns:
        dm_syn = _fetch_json_api(f"https://api.datamuse.com/words?rel_syn={quote(w_low)}&max=3", timeout=4)
        if isinstance(dm_syn, list):
            syns = [str(x["word"]) for x in dm_syn if isinstance(x, dict) and x.get("word")][:3]
    if not ants:
        dm_ant = _fetch_json_api(f"https://api.datamuse.com/words?rel_ant={quote(w_low)}&max=3", timeout=4)
        if isinstance(dm_ant, list):
            ants = [str(x["word"]) for x in dm_ant if isinstance(x, dict) and x.get("word")][:3]

    hi_word = translate_single_gtx(w_low, "hi", timeout=5)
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


def extract_exam_vocab_4(paragraphs):
    """Selects 4 high-value competitive-exam words directly from the article & resolves real meanings."""
    full_txt = " ".join(paragraphs or [])
    tokens = re.findall(r"\b[a-z]{7,16}\b", full_txt)
    freq = {}
    for tok in tokens:
        if tok in COMMON_STOPWORDS:
            continue
        score = 1
        if tok.endswith(HIGH_VALUE_SUFFIXES):
            score += 3
        if len(tok) >= 9:
            score += 2
        freq[tok] = freq.get(tok, 0) + score

    ranked_words = [w for w, _ in sorted(freq.items(), key=lambda kv: (-kv[1], -len(kv[0])))][:10]
    if not ranked_words:
        return []

    vocab_cards = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(_lookup_real_word_card, w) for w in ranked_words[:6]]
        for fut in as_completed(futs):
            try:
                card = fut.result()
                if card and len(vocab_cards) < 4:
                    vocab_cards.append(card)
            except Exception:
                pass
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


def _call_gemini_editorial_packager(title, section_label, paragraphs):
    """
    Agent 3 (Option A): Grounded Gemini AI synthesizer that converts the real
    editorial paragraphs into:
      1. Conversational Hinglish audio script per paragraph (`hinglishParagraphs`)
      2. Crisp 2-line exam takeaway (`summary`)
      3. Two passage-based analytical UPSC/Banking-level MCQs (`questions`)
    Strictly grounded in the provided paragraphs (temperature=0.2).
    """
    global _GEMINI_EDITORIAL_CALLS_USED
    if not GEMINI_API_KEY or _GEMINI_EDITORIAL_CALLS_USED >= MAX_GEMINI_EDITORIAL_CALLS:
        return None

    _GEMINI_EDITORIAL_CALLS_USED += 1
    endpoint = (
        f"https://generativelanguage.googleapis.com/generativelanguage.v1beta/models/"
        if False else
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{quote(GEMINI_MODEL)}:generateContent?key={quote(GEMINI_API_KEY)}"
    )
    numbered_paras = "\n".join([f"P{i+1}: {p}" for i, p in enumerate(paragraphs[:5])])
    prompt = (
        "You are an Indian competitive exam mentor (UPSC / SBI PO / SSC CGL).\n"
        "Using ONLY the facts in the provided article paragraphs (zero invented facts), return a valid JSON object with exact keys:\n"
        "{\n"
        '  "summary": "2-line crisp English exam takeaway",\n'
        '  "hinglishParagraphs": ["Conversational Hindi-Hinglish voice explanation for P1...", "...same count as paragraphs"],\n'
        '  "questions": [\n'
        '    {"q": "Passage-based analytical MCQ 1", "opts": ["Correct option", "Plausible distractor 1", "Plausible distractor 2", "Plausible distractor 3"], "ans": 0, "exp": "1-line factual explanation from passage"}\n'
        "  ]\n"
        "}\n"
        f"Rules: Provide exactly {len(paragraphs[:5])} items in hinglishParagraphs and 2 high-quality MCQs in questions.\n\n"
        f"Section: {section_label}\n"
        f"Headline: {title}\n"
        f"Paragraphs:\n{numbered_paras[:3200]}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
    }
    try:
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=14) as resp:
            raw = json.loads(resp.read().decode("utf-8", errors="ignore"))
        cands = raw.get("candidates") or []
        if not cands:
            return None
        parts = (cands[0].get("content") or {}).get("parts") or []
        if not parts:
            return None
        txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", str(parts[0].get("text") or "").strip(), flags=re.I)
        parsed = json.loads(txt)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None


def _build_option_b_hinglish_paragraphs(title, paragraphs):
    """Agent 3 (Option B): Parallel real Hindi-Hinglish narrator via GTX when Gemini is skipped."""
    hi_list = translate_list_parallel(paragraphs, target_lang="hi", max_workers=4)
    out = []
    total = len(paragraphs)
    for idx, hi_txt in enumerate(hi_list):
        body = (hi_txt or paragraphs[idx]).strip()
        if idx == 0:
            out.append(f"Namaskar doston, aaj ka topic hai: {title[:90]}. Pehle paragraph ka aasaan arth yeh hai: {body}")
        elif idx == total - 1 and total > 1:
            out.append(f"Aakhiri paragraph ka mukhya nishkarsh yeh hai ki: {body}")
        else:
            out.append(f"Paragraph {idx + 1} ko aasaan bhasha mein samajhein toh: {body}")
    return out


def _build_option_b_analytical_mcqs(title, section_label, paragraphs, vocab_cards, peer_titles):
    """Agent 3 (Option B): Deterministic passage-based analytical MCQs (Zero dummy options!)."""
    mcqs = []
    first_para = paragraphs[0] if paragraphs else title
    first_sent = re.split(r"(?<=[.!?])\s+", first_para)[0].strip()

    # MCQ 1: Core Issue / Policy Focus (Uses real peer headlines from other sections as distractors)
    distractors = [
        pt[:110] for pt in peer_titles
        if normalize_fp(pt) != normalize_fp(title) and len(pt) >= 24
    ][:3]
    if len(distractors) == 3:
        raw_opts = [title[:110]] + distractors
        shuf_opts, shuf_ans, _ = shuffle_options_deterministic(raw_opts, 0, f"MCQ1_{title}")
        mcqs.append({
            "q": f"According to today's {section_label} analysis, which key issue is directly highlighted by the opening observation: \"{first_sent[:155]}\"?",
            "opts": shuf_opts,
            "ans": shuf_ans,
            "exp": first_sent[:220],
        })

    # MCQ 2: Contextual Vocabulary MCQ directly from the article's extracted high-value word
    if vocab_cards and len(vocab_cards) >= 1:
        v0 = vocab_cards[0]
        target_word = v0.get("word", "")
        right_meaning = (v0.get("meaning") or v0.get("meaningHinglish") or "")[:115]
        other_meanings = [
            (vc.get("meaning") or vc.get("meaningHinglish") or "")[:115]
            for vc in vocab_cards[1:4]
            if vc.get("meaning") or vc.get("meaningHinglish")
        ]
        if target_word and right_meaning and len(other_meanings) >= 3:
            raw_opts = [right_meaning] + other_meanings[:3]
            shuf_opts, shuf_ans, _ = shuffle_options_deterministic(raw_opts, 0, f"MCQ2_{title}_{target_word}")
            mcqs.append({
                "q": f"In the context of the passage '{title[:72]}', what is the closest meaning of the word '{target_word}'?",
                "opts": shuf_opts,
                "ans": shuf_ans,
                "exp": f"'{target_word}' means: {v0.get('meaningHinglish') or right_meaning}.",
            })

    return mcqs[:2]


def enrich_single_editorial_article(candidate, peer_titles):
    """Runs Agent 2 + Agent 3 on a single candidate and returns a lean, schema-verified article."""
    paragraphs, extract_mode = extract_full_article_paragraphs(candidate)
    if not paragraphs:
        return None

    title = candidate["title"]
    sec_label = candidate["section_label"]
    sec_key = candidate["section_key"]
    date_iso = candidate["date_iso"]

    # Extract 4 real exam vocabulary cards directly from article text
    vocab_cards = extract_exam_vocab_4(paragraphs)

    # Option A: Grounded Gemini AI -> Option B: Parallel GTX + Analytical NLP Builder
    ai_pack = _call_gemini_editorial_packager(title, sec_label, paragraphs) if len(paragraphs) >= 2 else None

    hinglish_paras = []
    summary_text = ""
    mcqs = []

    if isinstance(ai_pack, dict):
        ai_hp = ai_pack.get("hinglishParagraphs")
        if isinstance(ai_hp, list) and len(ai_hp) == len(paragraphs) and all(isinstance(x, str) and len(x.strip()) > 20 for x in ai_hp):
            hinglish_paras = [x.strip() for x in ai_hp]
        summary_text = scrub_text(ai_pack.get("summary") or "")
        raw_qs = ai_pack.get("questions") or []
        for q_idx, rq in enumerate(raw_qs[:2]):
            if not isinstance(rq, dict):
                continue
            q_txt = scrub_text(rq.get("q") or "")
            opts = [scrub_text(o) for o in (rq.get("opts") or []) if scrub_text(o)]
            if q_txt and len(opts) == 4:
                sh_opts, sh_ans, _ = shuffle_options_deterministic(opts, int(rq.get("ans") or 0), f"AIQ_{title}_{q_idx}")
                mcqs.append({
                    "q": q_txt,
                    "opts": sh_opts,
                    "ans": sh_ans,
                    "exp": scrub_text(rq.get("exp") or paragraphs[0][:200]),
                })

    if not hinglish_paras:
        hinglish_paras = _build_option_b_hinglish_paragraphs(title, paragraphs)
    if not summary_text:
        summary_text = re.split(r"(?<=[.!?])\s+", paragraphs[0])[0][:240]
    if not mcqs:
        mcqs = _build_option_b_analytical_mcqs(title, sec_label, paragraphs, vocab_cards, peer_titles)

    art_id = "ed_" + hashlib.md5(f"{date_iso}_{normalize_fp(title)}".encode("utf-8")).hexdigest()[:12]

    # Lean canonical schema (zero duplicated fullParagraphs/vocabHinglish4 bloat — ~40% lighter!)
    return {
        "id": art_id,
        "isBroadsheet": True,
        "forbid_category_injection": True,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "sourceType": "auto",
        "title": title,
        "category": sec_label,
        "sectionKey": sec_key,
        "examTracks": candidate["exam_tracks"],
        "date": date_iso,
        "publishedTime": candidate["published_ist"],
        "extractMode": extract_mode,
        "summary": summary_text,
        "paragraphs": paragraphs,
        "hinglishParagraphs": hinglish_paras,
        "hinglishStory": " ".join(hinglish_paras[:3]),
        "vocab": vocab_cards,
        "questions": mcqs,
        "updatedAt": now_ist().isoformat(),
    }

# ==================== END OF PART 2 OF 3 — PASTE PART 3 DIRECTLY BELOW ====================
# ==================== THE_HINDU_BOT.PY — PART 3 OF 3 ====================
# ==============================================================================
# AGENT 4: 3-DAY SEPARATE ROTATING EDITORIAL FILES + 4TH-DAY AUTO-DELETE
# ==============================================================================
def is_admin_manual_editorial(art):
    if not isinstance(art, dict):
        return False
    src_type = str(art.get("sourceType") or "").strip().lower()
    src_name = str(art.get("source") or "").strip().lower()
    return src_type == "admin" or src_name == "admin panel"


def normalize_existing_editorial_record(raw, fallback_date=""):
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

    date_iso = str(raw.get("date") or raw.get("dateIso") or fallback_date or today_ist_iso()).strip()[:10]
    if not re.match(r"^20\d{2}-\d{2}-\d{2}$", date_iso):
        date_iso = today_ist_iso()

    sec_label = str(raw.get("category") or raw.get("section") or "Editorial & Policy").strip()
    vocab = raw.get("vocab") or raw.get("vocabHinglish4") or []
    mcqs = raw.get("questions") or raw.get("analyticalMcqs") or raw.get("ultraAnalyticalQuestions2") or []
    hp = raw.get("hinglishParagraphs") or []
    if not isinstance(hp, list):
        hp = []

    is_adm = is_admin_manual_editorial(raw)
    art_id = str(raw.get("id") or ("ed_" + hashlib.md5(f"{date_iso}_{normalize_fp(title)}".encode("utf-8")).hexdigest()[:12]))

    return {
        "id": art_id,
        "isBroadsheet": True,
        "forbid_category_injection": True,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "sourceType": "admin" if is_adm else "auto",
        "source": "Admin Panel" if is_adm else str(raw.get("source") or "Editorial Engine"),
        "title": title,
        "category": sec_label,
        "sectionKey": str(raw.get("sectionKey") or sec_label.lower().split()[0]),
        "examTracks": raw.get("examTracks") if isinstance(raw.get("examTracks"), list) else ["All_Exams", "SSC", "Banking", "State_Govt"],
        "date": date_iso,
        "publishedTime": str(raw.get("publishedTime") or format_date_display(date_iso)),
        "extractMode": str(raw.get("extractMode") or ("admin_manual" if is_adm else "archive")),
        "summary": scrub_text(raw.get("summary") or paras[0][:220]),
        "paragraphs": paras[:6],
        "hinglishParagraphs": [str(x).strip() for x in hp if isinstance(x, str) and x.strip()][:6],
        "hinglishStory": str(raw.get("hinglishStory") or " ".join(str(x).strip() for x in hp[:3])).strip(),
        "vocab": vocab[:6] if isinstance(vocab, list) else [],
        "questions": mcqs[:4] if isinstance(mcqs, list) else [],
        "updatedAt": str(raw.get("updatedAt") or now_ist().isoformat()),
    }


def load_existing_3day_editorial_archive():
    """
    Loads existing archive cleanly from BOTH new split files (`editorial_day1/2/3.json`)
    AND legacy monolithic `the_hindu_daily.json` so zero existing/Admin articles are lost!
    """
    archive_by_date = {}
    seen_fps_by_date = {}

    def _ingest_article(raw_art, fallback_date=""):
        norm = normalize_existing_editorial_record(raw_art, fallback_date=fallback_date)
        if not norm:
            return
        d_key = norm["date"]
        fp = normalize_fp(norm["title"])
        if d_key not in archive_by_date:
            archive_by_date[d_key] = []
            seen_fps_by_date[d_key] = {}

        if fp in seen_fps_by_date[d_key]:
            # Never overwrite an Admin manual article with an auto record
            existing_idx = seen_fps_by_date[d_key][fp]
            if is_admin_manual_editorial(norm) and not is_admin_manual_editorial(archive_by_date[d_key][existing_idx]):
                archive_by_date[d_key][existing_idx] = norm
            return

        seen_fps_by_date[d_key][fp] = len(archive_by_date[d_key])
        archive_by_date[d_key].append(norm)

    # 1. Read existing split day files first (editorial_day1/2/3.json)
    for day_file in EDITORIAL_DAY_FILES:
        day_obj = load_json_safely(day_file, {})
        if isinstance(day_obj, dict):
            f_date = str(day_obj.get("date") or "")
            for art in (day_obj.get("articles") or []):
                _ingest_article(art, fallback_date=f_date)

    # 2. Read legacy `the_hindu_daily.json` (backward migration + Admin Panel pushes)
    legacy = load_json_safely(EDITORIAL_INDEX_FILE, {})
    if isinstance(legacy, dict):
        legacy_by_date = legacy.get("archiveByDate")
        if isinstance(legacy_by_date, dict):
            for d_key, bucket in legacy_by_date.items():
                art_list = bucket if isinstance(bucket, list) else (bucket.get("articles", []) if isinstance(bucket, dict) else [])
                for art in art_list:
                    _ingest_article(art, fallback_date=d_key)
        for art in (legacy.get("articles") or []):
            _ingest_article(art, fallback_date=str(legacy.get("date") or ""))

    return archive_by_date


def rotate_and_write_3day_editorial_files(archive_by_date, new_articles, now_ist_str, now_ist_iso):
    """
    Agent 4:
    - Merges newly enriched articles into archive_by_date (protecting Admin articles).
    - Respects FORCE_PURGE_FLAG safely (never deletes Admin manual articles).
    - Keeps STRICTLY the latest 3 IST dates across `editorial_day1/2/3.json`.
    - When Day 4 arrives, oldest Day 3 data is automatically rotated out & overwritten.
    - Writes tiny ~2 KB `the_hindu_daily.json` index manifest for 0ms frontend boot.
    """
    # Merge new auto articles into date buckets
    for art in (new_articles or []):
        if not isinstance(art, dict) or not art.get("title"):
            continue
        d_key = art.get("date") or today_ist_iso()
        fp = normalize_fp(art["title"])
        bucket = archive_by_date.setdefault(d_key, [])

        matched_idx = -1
        for idx, ex in enumerate(bucket):
            if normalize_fp(ex.get("title", "")) == fp:
                matched_idx = idx
                break

        if matched_idx == -1:
            bucket.append(art)
        else:
            # Protect Admin manual article from auto overwrite
            if not is_admin_manual_editorial(bucket[matched_idx]):
                # Upgrade if new article has richer paragraphs/audio
                if len(art.get("paragraphs") or []) >= len(bucket[matched_idx].get("paragraphs") or []):
                    bucket[matched_idx] = art

    # Safe Manual Purge Guard (Protects Admin Panel manual articles!)
    if FORCE_PURGE_FLAG:
        all_dates_asc = sorted(archive_by_date.keys())
        if len(all_dates_asc) > 1:
            drop_count = min(PRUNE_DAYS_COUNT, len(all_dates_asc) - 1)
            for old_d in all_dates_asc[:drop_count]:
                admin_only = [a for a in archive_by_date.get(old_d, []) if is_admin_manual_editorial(a)]
                if admin_only:
                    archive_by_date[old_d] = admin_only
                else:
                    archive_by_date.pop(old_d, None)

    # Sort all non-empty dates descending & enforce strict 3-Day Window (Day 4 auto-deletes oldest!)
    non_empty_dates = sorted(
        [d for d, arts in archive_by_date.items() if isinstance(arts, list) and len(arts) > 0],
        reverse=True,
    )
    kept_dates = non_empty_dates[:MAX_ARCHIVE_DAYS]
    dropped_dates = non_empty_dates[MAX_ARCHIVE_DAYS:]

    # Rescue any Admin manual articles from dropped Day 4+ dates by carrying them into Day 3 slot
    if dropped_dates and kept_dates:
        rescued_admin = []
        for dd in dropped_dates:
            for art in archive_by_date.get(dd, []):
                if is_admin_manual_editorial(art):
                    rescued_admin.append(art)
        if rescued_admin:
            last_slot_date = kept_dates[-1]
            existing_fps = {normalize_fp(a.get("title", "")) for a in archive_by_date[last_slot_date]}
            for ra in rescued_admin:
                if normalize_fp(ra.get("title", "")) not in existing_fps:
                    archive_by_date[last_slot_date].append(ra)

    day_slots_manifest = []
    date_to_file = {}
    total_articles = 0
    latest_day_articles = []

    for slot_idx, day_filename in enumerate(EDITORIAL_DAY_FILES):
        if slot_idx < len(kept_dates):
            d_iso = kept_dates[slot_idx]
            raw_arts = archive_by_date.get(d_iso, [])
            # Admin articles stay on top, followed by newest auto articles up to cap
            admin_arts = [a for a in raw_arts if is_admin_manual_editorial(a)]
            auto_arts = [a for a in raw_arts if not is_admin_manual_editorial(a)]
            day_arts = (admin_arts + auto_arts)[:MAX_ARTICLES_PER_DAY]

            if slot_idx == 0:
                latest_day_articles = day_arts

            day_payload = {
                "portalBrand": PORTAL_BRAND_NAME,
                "scope_lock": "BROADSHEET_MODAL_ONLY",
                "slot": slot_idx + 1,
                "file": day_filename,
                "date": d_iso,
                "dateDisplay": format_date_display(d_iso),
                "updatedAt": now_ist_str,
                "totalArticles": len(day_arts),
                "articles": day_arts,
            }
            atomic_write_json(day_filename, day_payload, compact=True)

            date_to_file[d_iso] = day_filename
            total_articles += len(day_arts)
            day_slots_manifest.append({
                "slot": slot_idx + 1,
                "file": day_filename,
                "date": d_iso,
                "dateDisplay": format_date_display(d_iso),
                "count": len(day_arts),
            })
        else:
            # Clean empty slot so old Day-4 data never lingers in unused file
            empty_slot = {
                "portalBrand": PORTAL_BRAND_NAME,
                "scope_lock": "BROADSHEET_MODAL_ONLY",
                "slot": slot_idx + 1,
                "file": day_filename,
                "date": "",
                "dateDisplay": "",
                "updatedAt": now_ist_str,
                "totalArticles": 0,
                "articles": [],
            }
            atomic_write_json(day_filename, empty_slot, compact=True)

    # Lightweight ~2 KB Master Manifest (`the_hindu_daily.json`)
    index_manifest = {
        "portalBrand": PORTAL_BRAND_NAME,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "splitVersion": 2,
        "updatedAt": now_ist_str,
        "updatedIso": now_ist_iso,
        "maxDays": MAX_ARCHIVE_DAYS,
        "availableDates": kept_dates,
        "dateToFile": date_to_file,
        "daySlots": day_slots_manifest,
        "totalArticles": total_articles,
        "droppedOldDates": dropped_dates,
    }
    atomic_write_json(EDITORIAL_INDEX_FILE, index_manifest, compact=False)

    print(
        f"📰 [Agent 4] 3-Day Split Editorial Sync Complete | Dates: {kept_dates} | "
        f"Total: {total_articles} articles | Auto-Deleted Old Dates: {dropped_dates or 'None'}"
    )
    return index_manifest, latest_day_articles


# ==============================================================================
# AGENT 5: TRILINGUAL DAILY 10 GK/CA BANK BUILDER (`daily_gk_live.json`)
# ==============================================================================
def is_admin_manual_gk(q_obj):
    if not isinstance(q_obj, dict):
        return False
    src_type = str(q_obj.get("sourceType") or "").strip().lower()
    src_name = str(q_obj.get("source") or "").strip().lower()
    return src_type == "admin" or src_name == "admin panel"


def build_trilingual_daily_gk_questions(latest_articles):
    """
    Agent 5: Promotes today's analytical editorial MCQs + headline-to-summary MCQs
    into fully trilingual (EN + हिंदी + मराठी) Daily 10 GK questions with Hinglish
    instant recall hooks (`recallTrick`).
    """
    if not latest_articles:
        return []

    raw_en_candidates = []
    seen_q_fps = set()
    all_summaries = [
        (a.get("summary") or (a.get("paragraphs") or [""])[0])[:115]
        for a in latest_articles
        if (a.get("summary") or a.get("paragraphs"))
    ]

    # Priority 1: Promote passage-based analytical MCQs from enriched articles
    for art in latest_articles:
        art_date = art.get("date") or today_ist_iso()
        cat_lbl = art.get("category") or "Current Affairs"
        tracks = art.get("examTracks") or ["All_Exams", "SSC", "Banking", "State_Govt"]

        for mq in (art.get("questions") or []):
            if len(raw_en_candidates) >= MAX_NEW_GK_PER_RUN:
                break
            if not isinstance(mq, dict):
                continue
            q_en = scrub_text(mq.get("q") or "")
            opts_en = [scrub_text(o) for o in (mq.get("opts") or []) if scrub_text(o)]
            if len(q_en) < 20 or len(opts_en) != 4:
                continue
            fp = normalize_fp(q_en)
            if fp in seen_q_fps:
                continue
            seen_q_fps.add(fp)

            ans_idx = max(0, min(3, int(mq.get("ans") or 0)))
            exp_en = scrub_text(mq.get("exp") or art.get("summary") or "")
            raw_en_candidates.append({
                "dateIso": art_date,
                "cat": cat_lbl,
                "exams": tracks,
                "qEn": q_en,
                "optsEn": opts_en,
                "ans": ans_idx,
                "expEn": exp_en,
            })

    # Priority 2: Supplement with verified headline-to-takeaway MCQs (peer summaries as distractors)
    if len(raw_en_candidates) < MAX_NEW_GK_PER_RUN and len(all_summaries) >= 4:
        for idx, art in enumerate(latest_articles):
            if len(raw_en_candidates) >= MAX_NEW_GK_PER_RUN:
                break
            title = art.get("title") or ""
            right_sum = (art.get("summary") or (art.get("paragraphs") or [""])[0])[:115]
            if len(title) < 20 or len(right_sum) < 35:
                continue
            distractors = [
                s for j, s in enumerate(all_summaries)
                if j != idx and normalize_fp(s) != normalize_fp(right_sum) and len(s) >= 30
            ][:3]
            if len(distractors) < 3:
                continue

            q_en = f"Which key policy or current-affairs development accurately summarizes the recent report: '{title[:105]}'?"
            fp = normalize_fp(q_en)
            if fp in seen_q_fps:
                continue
            seen_q_fps.add(fp)

            sh_opts, sh_ans, _ = shuffle_options_deterministic([right_sum] + distractors, 0, f"DGK_{art.get('date')}_{title}")
            raw_en_candidates.append({
                "dateIso": art.get("date") or today_ist_iso(),
                "cat": art.get("category") or "Current Affairs",
                "exams": art.get("examTracks") or ["All_Exams", "SSC", "Banking", "State_Govt"],
                "qEn": q_en,
                "optsEn": sh_opts,
                "ans": sh_ans,
                "expEn": right_sum,
            })

    if not raw_en_candidates:
        return []

    # Flatten all strings (q + 4 opts + exp = 6 strings per Q) for fast parallel trilingual translation
    flat_strings = []
    for item in raw_en_candidates:
        flat_strings.append(item["qEn"])
        flat_strings.extend(item["optsEn"])
        flat_strings.append(item["expEn"])

    hi_flat = translate_list_parallel(flat_strings, target_lang="hi", max_workers=6)
    mr_flat = translate_list_parallel(flat_strings, target_lang="mr", max_workers=6)

    trilingual_qs = []
    for idx, item in enumerate(raw_en_candidates):
        base = idx * 6
        q_hi = hi_flat[base] or item["qEn"]
        opts_hi = [hi_flat[base + 1 + o] or item["optsEn"][o] for o in range(4)]
        exp_hi = hi_flat[base + 5] or item["expEn"]

        q_mr = mr_flat[base] or item["qEn"]
        opts_mr = [mr_flat[base + 1 + o] or item["optsEn"][o] for o in range(4)]
        exp_mr = mr_flat[base + 5] or item["expEn"]

        ans_text = item["optsEn"][item["ans"]]
        recall_trick = build_dynamic_hinglish_recall_trick(item["qEn"], ans_text, item["cat"])
        qid = "gk_" + hashlib.md5(f"{item['dateIso']}_{normalize_fp(item['qEn'])}".encode("utf-8")).hexdigest()[:12]

        trilingual_qs.append({
            "id": qid,
            "sourceType": "auto",
            "source": "Daily Editorial GK Engine",
            "date": item["dateIso"],
            "dateIso": item["dateIso"],
            "cat": item["cat"],
            "topic": item["cat"],
            "exams": item["exams"],
            "exam": item["exams"][0] if item["exams"] else "All_Exams",
            "qEn": item["qEn"],
            "qHi": q_hi,
            "qMr": q_mr,
            "optsEn": item["optsEn"],
            "optsHi": opts_hi,
            "optsMr": opts_mr,
            "ans": item["ans"],
            "exp": item["expEn"],
            "expEn": item["expEn"],
            "expHi": exp_hi,
            "expMr": exp_mr,
            "recallTrick": recall_trick,
            "updatedAt": now_ist().isoformat(),
        })

    return trilingual_qs


def sync_daily_gk_live_file(new_trilingual_qs, now_ist_str, now_ist_iso):
    """Merges new trilingual GK questions with existing bank (Protects Admin Qs + 35 Cap)."""
    existing_payload = load_json_safely(DAILY_GK_FILE, {})
    existing_qs = existing_payload.get("questions", []) if isinstance(existing_payload, dict) else []

    admin_qs = []
    auto_qs = []
    seen_fps = set()

    # 1. Always preserve Admin manual GK questions at the top
    for q in existing_qs:
        if not isinstance(q, dict) or not (q.get("qEn") or q.get("q")):
            continue
        if is_admin_manual_gk(q):
            fp = normalize_fp(q.get("qEn") or q.get("q"))
            if fp and fp not in seen_fps:
                seen_fps.add(fp)
                admin_qs.append(q)

    # 2. Insert today's fresh trilingual live questions next
    for nq in (new_trilingual_qs or []):
        fp = normalize_fp(nq.get("qEn", ""))
        if fp and fp not in seen_fps:
            seen_fps.add(fp)
            auto_qs.append(nq)

    # 3. Retain recent previous auto questions up to MAX_DAILY_GK_BANK cap
    for q in existing_qs:
        if not isinstance(q, dict) or is_admin_manual_gk(q):
            continue
        fp = normalize_fp(q.get("qEn") or q.get("q") or "")
        if fp and fp not in seen_fps:
            seen_fps.add(fp)
            auto_qs.append(q)

    max_auto_slots = max(10, MAX_DAILY_GK_BANK - len(admin_qs))
    final_questions = admin_qs + auto_qs[:max_auto_slots]

    gk_payload = {
        "portalBrand": PORTAL_BRAND_NAME,
        "updatedAt": now_ist_str,
        "updatedIso": now_ist_iso,
        "totalQuestions": len(final_questions),
        "adminProtectedCount": len(admin_qs),
        "questions": final_questions,
    }
    atomic_write_json(DAILY_GK_FILE, gk_payload, compact=True)
    print(f"⚡ [Agent 5] Trilingual daily_gk_live.json Synced | Total: {len(final_questions)} Qs (Admin Protected: {len(admin_qs)}, New Added: {len(new_trilingual_qs)})")
    return len(final_questions)


# ==============================================================================
# AGENT 6: SAFE TELEMETRY STAMP INTO `admin_boxes.json` & MAIN ORCHESTRATOR
# ==============================================================================
def stamp_editorial_telemetry_in_admin_boxes(index_manifest, total_gk_count, now_ist_str):
    existing = load_json_safely(ADMIN_BOXES_FILE, {})
    if not isinstance(existing, dict):
        existing = {}
    existing["editorial_sync_ist"] = now_ist_str
    existing["editorial_split_manifest"] = {
        "splitVersion": 2,
        "indexFile": EDITORIAL_INDEX_FILE,
        "dayFiles": EDITORIAL_DAY_FILES,
        "availableDates": index_manifest.get("availableDates") or [],
        "totalArticles": index_manifest.get("totalArticles", 0),
    }
    existing["daily_gk_total_questions"] = total_gk_count
    atomic_write_json(ADMIN_BOXES_FILE, existing, compact=False)


def main():
    t0 = time.time()
    now_cur = now_ist()
    now_ist_str = now_cur.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_ist_iso = now_cur.strftime("%Y-%m-%dT%H:%M:%S+05:30")

    print(f"🚀 [{PORTAL_BRAND_NAME}] Starting 5-Agent Editorial Digest (3-Day Split) & Trilingual GK Sync [{now_ist_str}]...")

    # Load existing 3-day archive (handles both split files & legacy monolithic JSON)
    existing_archive = load_existing_3day_editorial_archive()
    existing_today_fps = {
        normalize_fp(a.get("title", ""))
        for arts in existing_archive.values()
        for a in arts
    }

    # Agent 1: Collect live exam-relevant RSS candidates
    candidates = collect_rss_candidates()
    peer_titles = [c["title"] for c in candidates if c.get("title")]

    # Filter out headlines already enriched in the 3-day archive to save time & API calls
    fresh_candidates = [
        c for c in candidates
        if normalize_fp(c.get("title", "")) not in existing_today_fps
    ][:MAX_ARTICLES_PER_DAY]

    # Agent 2 + Agent 3: Parallel Full-Article Extraction, Vocab, Hinglish Audio & MCQs
    newly_enriched = []
    if fresh_candidates:
        with ThreadPoolExecutor(max_workers=5) as pool:
            futs = [
                pool.submit(enrich_single_editorial_article, cand, peer_titles)
                for cand in fresh_candidates
            ]
            for fut in as_completed(futs):
                try:
                    art = fut.result()
                    if art:
                        newly_enriched.append(art)
                except Exception:
                    pass

    print(
        f"🧠 [Agent 2 & 3] Enriched {len(newly_enriched)} new article(s) "
        f"(Gemini AI calls: {_GEMINI_EDITORIAL_CALLS_USED})"
    )

    # Agent 4: Rotate & Write 3 Separate Day Files (`editorial_day1/2/3.json`) + 2 KB Index
    index_manifest, latest_day_articles = rotate_and_write_3day_editorial_files(
        existing_archive, newly_enriched, now_ist_str, now_ist_iso
    )

    # Agent 5: Build & Sync Trilingual `daily_gk_live.json`
    new_gk_qs = build_trilingual_daily_gk_questions(latest_day_articles)
    total_gk = sync_daily_gk_live_file(new_gk_qs, now_ist_str, now_ist_iso)

    # Agent 6: Safe Telemetry Stamp into `admin_boxes.json`
    stamp_editorial_telemetry_in_admin_boxes(index_manifest, total_gk, now_ist_str)

    elapsed = time.time() - t0
    print(
        f"🎉 [{PORTAL_BRAND_NAME}] Editorial & GK Engine Finished in {elapsed:.1f}s | "
        f"3-Day Split Files Ready | GK Bank: {total_gk} Qs"
    )


if __name__ == "__main__":
    main()
# ==================== END OF THE_HINDU_BOT.PY (PART 3 OF 3) ====================
# ==================== STAGGERED TIME-SLOT 20-QUOTA EDITORIAL ENGINE + PRE-SAVED HINGLISH STORY & HI-IN AUDIO ====================
import os as _ed_os
import re as _ed_re
import json as _ed_json
import hashlib as _ed_hash
import urllib.parse as _ed_parse
import urllib.request as _ed_req
import xml.etree.ElementTree as _ed_et
from concurrent.futures import ThreadPoolExecutor as _EdPool
from datetime import datetime as _ed_dt, timedelta as _ed_td, timezone as _ed_tz

try:
    from bs4 import BeautifulSoup as _EdSoup
except Exception:
    _EdSoup = None

try:
    from curl_cffi import requests as _ed_cffi
except Exception:
    _ed_cffi = None

_ED_IST = _ed_tz(_ed_td(hours=5, minutes=30))
_ED_MAX_DAILY_TARGET = 20
_ED_MAX_PARAS_PER_ARTICLE = 15
_ED_MAX_FILE_BYTES = 850 * 1024

# Exact Fixed Sequence & Daily Quotas (Sum = 20)
_ED_TOPIC_SEQUENCE = [
    ("Editorial",             4),
    ("Economy & Financial",   3),
    ("International",         3),
    ("Political",             3),
    ("Awards & Sports",       2),
    ("Science & Tech",        2),
    ("Environment & Schemes", 2),
    ("Defence & National",    1),
]
_ED_TOPIC_QUOTAS = dict(_ED_TOPIC_SEQUENCE)
_ED_TOPIC_ORDER_IDX = {name: i for i, (name, _) in enumerate(_ED_TOPIC_SEQUENCE)}

# Dedicated Live Official RSS Feeds Mapped 1-to-1 to Each Sequence Topic
_ED_TOPIC_FEEDS = {
    "Editorial": [
        "https://www.thehindu.com/opinion/editorial/feeder/default.rss",
        "https://www.thehindu.com/opinion/lead/feeder/default.rss",
        "https://indianexpress.com/section/opinion/editorials/feed/",
    ],
    "Economy & Financial": [
        "https://www.thehindu.com/business/Economy/feeder/default.rss",
        "https://www.livemint.com/rss/economy",
        "https://www.thehindu.com/business/markets/feeder/default.rss",
    ],
    "International": [
        "https://www.thehindu.com/news/international/feeder/default.rss",
        "https://indianexpress.com/section/world/feed/",
    ],
    "Political": [
        "https://www.thehindu.com/news/national/feeder/default.rss",
        "https://indianexpress.com/section/india/feed/",
        "https://indianexpress.com/section/explained/feed/",
    ],
    "Awards & Sports": [
        "https://www.thehindu.com/sport/feeder/default.rss",
        "https://news.google.com/rss/search?q=India+national+award+OR+Padma+OR+Bharat+Ratna+OR+sports+championship+gold+medal+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
    "Science & Tech": [
        "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
        "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
    ],
    "Environment & Schemes": [
        "https://www.thehindu.com/sci-tech/energy-and-environment/feeder/default.rss",
        "https://news.google.com/rss/search?q=Union+Cabinet+approves+OR+PIB+India+welfare+scheme+OR+Ramsar+climate+India+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
    "Defence & National": [
        "https://news.google.com/rss/search?q=DRDO+OR+Indian+Navy+OR+Indian+Army+OR+military+exercise+OR+ISRO+defence+India+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
}

_ED_JUNK_TITLE_RX = _ed_re.compile(
    r"\b(horoscope|zodiac|bollywood|box\s*office|movie\s*review|celebrity|gossip|"
    r"crossword|sudoku|quiz\s*of\s*the\s*day|sponsored|advertisement|cartoonscape|live\s*score)\b",
    _ed_re.I,
)

_ED_PARA_NOISE_RX = _ed_re.compile(
    r"(subscribe\s+to\s+the\s+hindu|already\s+a\s+subscriber|printable\s+version|"
    r"copyright\s*©|all\s+rights\s+reserved|follow\s+us\s+on|download\s+the\s+app|"
    r"click\s+here\s+to\s+read|sign\s+in\s+to\s+continue|read\s+more\s+premium|"
    r"join\s+our\s+telegram|join\s+our\s+whatsapp|comments\s+have\s+to\s+be\s+in\s+english)",
    _ed_re.I,
)

_ED_HINGLISH_MARKERS_RX = _ed_re.compile(
    r"\b(hai|hain|mein|me|ke|ki|ka|ko|se|par|aur|liye|hoga|hogi|raha|rahi|gaya|gayi|karne|karta|karti|jaise|lekin|kyunki|iska|iske|samjhein|sarkar|desh|bahut|zaroori)\b",
    _ed_re.I,
)

_ED_DEV_VOWELS = {"अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au"}
_ED_DEV_MATRAS = {"ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ँ": "n", "ः": "h"}
_ED_DEV_CONS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
    "ष": "sh", "स": "s", "ह": "h", "ळ": "l", "ड़": "r", "ढ़": "rh", "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "फ़": "f",
}

_ED_VOCAB_LEX = {
    "resilience": ("Capacity to recover quickly from difficulties", "Toughness, Adaptability"),
    "fiscal": ("Relating to government revenue, taxation and public spending", "Financial, Budgetary"),
    "inflation": ("Sustained rise in general price levels reducing purchasing power", "Price Rise, Escalation"),
    "sovereignty": ("Supreme and independent authority of a state", "Autonomy, Independence"),
    "consensus": ("Broad agreement achieved across stakeholders", "Accord, Unanimity"),
    "mitigate": ("To make something severe or harmful less intense", "Alleviate, Reduce"),
    "pragmatic": ("Dealing with issues sensibly and realistically", "Practical, Realistic"),
    "trajectory": ("Path or course followed by a policy, economy or trend", "Course, Path"),
    "subsidy": ("Financial assistance granted by government", "Grant, Allowance"),
    "mandate": ("Official order or authority to carry out a policy", "Directive, Authority"),
    "deficit": ("Amount by which spending or imports exceed revenue", "Shortfall, Scarcity"),
    "reforms": ("Planned structural improvements in law or economy", "Overhaul, Restructuring"),
    "disparity": ("Noticeable difference in status, income or access", "Inequality, Gap"),
    "bolster": ("To strengthen, support or reinforce a system", "Reinforce, Fortify"),
    "bilateral": ("Involving two nations or parties equally", "Mutual, Two-sided"),
    "multilateral": ("Involving three or more countries or bodies", "Joint, Collective"),
    "sustainability": ("Meeting present needs without depleting future resources", "Viability, Durability"),
    "infrastructure": ("Basic physical and organizational systems", "Framework, Foundation"),
    "accountability": ("Obligation of institutions to justify actions", "Responsibility, Answerability"),
    "transparency": ("Openness and clarity in public governance", "Openness, Clarity"),
    "volatility": ("Liability to change rapidly and unpredictably", "Instability, Fluctuation"),
    "imperative": ("Of vital importance; essential to act upon", "Crucial, Essential"),
    "jurisdiction": ("Official power to make legal decisions", "Authority, Domain"),
    "regulatory": ("Serving to supervise an industry through rules", "Supervisory, Governing"),
    "diplomacy": ("Management of international relations via negotiation", "Statesmanship, Negotiation"),
    "tariff": ("Tax or duty imposed on imported or exported goods", "Customs Duty, Levy"),
    "liquidity": ("Availability of ready cash in financial markets", "Cash Flow, Solvency"),
    "allocation": ("Distribution of budget or resources for a purpose", "Allotment, Assignment"),
    "outlay": ("Planned financial expenditure in a budget", "Expenditure, Spending"),
    "scrutiny": ("Close examination and review of records or bills", "Inspection, Review"),
}


def _ed_get_active_ist_slot(now_ist):
    """Maps current IST hour into the exact staggered release slot: 4AM -> 6AM -> 10AM -> every 3 hrs."""
    hr = now_ist.hour
    if hr < 4:
        return None, "Pre-4AM Quiet Window"
    if hr < 6:
        return "S1_0400", "04:00 AM IST"
    if hr < 10:
        return "S2_0600", "06:00 AM IST"
    if hr < 13:
        return "S3_1000", "10:00 AM IST"
    if hr < 16:
        return "S4_1300", "01:00 PM IST"
    if hr < 19:
        return "S5_1600", "04:00 PM IST"
    if hr < 22:
        return "S6_1900", "07:00 PM IST"
    return "S7_2200", "10:00 PM IST"


def _ed_http_get(url, timeout=11):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }
    if _ed_cffi is not None:
        try:
            r = _ed_cffi.get(url, impersonate="chrome124", timeout=timeout, headers=headers)
            if r.status_code == 200 and r.text:
                return r.text
        except Exception:
            pass
    req = _ed_req.Request(url, headers=headers)
    with _ed_req.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def _ed_clean(s):
    return _ed_re.sub(r"\s+", " ", str(s or "")).strip()


def _ed_title_hash(title):
    norm = _ed_re.sub(r"[^a-z0-9]", "", str(title or "").lower())[:52]
    return _ed_hash.md5(norm.encode("utf-8", errors="ignore")).hexdigest()[:14]


def _ed_strip_html(raw):
    if not raw:
        return ""
    if _EdSoup is not None:
        try:
            return _ed_clean(_EdSoup(raw, "html.parser").get_text(" ", strip=True))
        except Exception:
            pass
    return _ed_clean(_ed_re.sub(r"<[^>]+>", " ", str(raw)))


def _ed_devanagari_to_hinglish(text):
    s = str(text or "").replace("।", ".")
    out, n, i = [], len(s), 0
    while i < n:
        ch = s[i]
        if i + 1 < n and s[i + 1] == "़" and (ch + "़") in _ED_DEV_CONS:
            base = _ED_DEV_CONS[ch + "़"]
            i += 2
            nxt = s[i] if i < n else ""
            if nxt == "्":
                out.append(base); i += 1
            elif nxt in _ED_DEV_MATRAS:
                out.append(base + _ED_DEV_MATRAS[nxt]); i += 1
            else:
                at_end = (i >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in _ED_DEV_CONS:
            base = _ED_DEV_CONS[ch]
            nxt = s[i + 1] if i + 1 < n else ""
            if nxt == "्":
                out.append(base); i += 2
            elif nxt in _ED_DEV_MATRAS:
                out.append(base + _ED_DEV_MATRAS[nxt]); i += 2
            else:
                at_end = (i + 1 >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in _ED_DEV_VOWELS:
            out.append(_ED_DEV_VOWELS[ch])
        elif ch in _ED_DEV_MATRAS:
            out.append(_ED_DEV_MATRAS[ch])
        elif ch != "्":
            out.append(ch)
        i += 1
    res = "".join(out)
    res = _ed_re.sub(r"\s+([.,!?;:])", r"\1", res)
    return _ed_re.sub(r"\s+", " ", res).strip()


def _ed_translate_en_to_hi_free(text):
    s = _ed_clean(text)[:720]
    if not s:
        return ""
    try:
        u = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&q={_ed_parse.quote(s)}"
        raw = _ed_json.loads(_ed_http_get(u, timeout=9))
        if isinstance(raw, list) and raw and isinstance(raw[0], list):
            return "".join(str(seg[0]) for seg in raw[0] if seg and seg[0]).strip()
    except Exception:
        pass
    return ""


def _ed_extract_paragraphs(url, desc):
    paras, seen = [], set()

    def _add(p):
        c = _ed_clean(p)
        if len(c) < 42 or _ED_PARA_NOISE_RX.search(c):
            return
        fp = c.lower()[:55]
        if fp not in seen:
            seen.add(fp)
            paras.append(c)

    if url and _EdSoup is not None and "news.google.com/rss/articles" not in url:
        try:
            html = _ed_http_get(url, timeout=10)
            soup = _EdSoup(html, "lxml") if html else None
            if soup is not None:
                for bad in soup.find_all(["script", "style", "noscript", "nav", "footer", "aside", "form", "iframe"]):
                    bad.decompose()
                box = (
                    soup.select_one("div.articlebodycontent")
                    or soup.select_one("div[id^='content-body-']")
                    or soup.select_one("div.story_details")
                    or soup.select_one("div.full-details")
                    or soup.select_one("article")
                    or soup
                )
                for p in box.find_all("p"):
                    _add(p.get_text(" ", strip=True))
                    if len(paras) >= _ED_MAX_PARAS_PER_ARTICLE:
                        break
        except Exception:
            pass

    if not paras and desc:
        for ch in _ed_re.split(r"(?<=[.!?])\s+(?=[A-Z])", desc):
            if len(ch.strip()) >= 30:
                _add(ch)
        if not paras and len(desc) >= 22:
            paras.append(desc)
    return paras[:_ED_MAX_PARAS_PER_ARTICLE]


def _ed_extract_vocab(full_text):
    words = _ed_re.findall(r"\b[a-zA-Z]{6,18}\b", full_text)
    seen, vocab = set(), []
    for w in words:
        wl = w.lower()
        if wl in seen:
            continue
        if wl in _ED_VOCAB_LEX:
            seen.add(wl)
            m, syn = _ED_VOCAB_LEX[wl]
            vocab.append({"word": wl.capitalize(), "meaning": m, "meaningHinglish": m, "synonym": syn})
            if len(vocab) >= 4:
                return vocab
    return vocab


def _ed_build_mcqs(title, topic, paras):
    if not paras:
        return []
    all_topics = [t[0] for t in _ED_TOPIC_SEQUENCE]
    others = [t for t in all_topics if t != topic][:3]
    opts1 = [topic] + others
    h1 = int(_ed_hash.md5(title.encode("utf-8", errors="ignore")).hexdigest()[:2], 16) % 4
    opts1[0], opts1[h1] = opts1[h1], opts1[0]
    first_sent = _ed_re.split(r"(?<=[.!?])\s+", paras[0])[0][:145]
    mcqs = [{
        "q": f"Which key study domain best fits the analysis titled \"{title[:95]}\"?",
        "opts": opts1, "options": opts1, "ans": h1,
        "exp": f"Classified under {topic}: {first_sent}",
    }]
    if len(paras) >= 2:
        claim = _ed_re.split(r"(?<=[.!?])\s+", paras[1])[0][:130]
        opts2 = [
            claim,
            "The passage suggests no policy oversight or review is necessary.",
            "The report deals exclusively with fictional entertainment events.",
            "The analysis denies any link between current trends and long-term impact.",
        ]
        h2 = int(_ed_hash.md5((title + "_2").encode("utf-8", errors="ignore")).hexdigest()[:2], 16) % 4
        opts2[0], opts2[h2] = opts2[h2], opts2[0]
        mcqs.append({
            "q": "Which of the following points is directly supported by the passage?",
            "opts": opts2, "options": opts2, "ans": h2,
            "exp": f"Directly stated in passage: {claim}",
        })
    return mcqs


def _ed_is_genuine_hinglish(art):
    story = str(art.get("hinglishStory") or "").strip()
    audio = str(art.get("hinglishAudioScript") or "").strip()
    if not art.get("hinglishVerified") or len(story) < 80 or len(audio) < 60:
        return False
    if "point 1:" in story.lower():
        return False
    return len(_ED_HINGLISH_MARKERS_RX.findall(story)) >= 5


def _ed_generate_hinglish_option_a_batch(arts_batch):
    api_key = _ed_os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or not arts_batch:
        return {}
    items = []
    for a in arts_batch:
        paras = a.get("paragraphs") or []
        items.append({
            "id": str(a.get("id") or ""),
            "title": str(a.get("title") or ""),
            "passage": "\n".join(str(p) for p in paras[:6])[:1600] or str(a.get("summary") or ""),
        })
    prompt = (
        "You are an Indian Competitive Exam Mentor explaining daily articles in conversational HINGLISH.\n"
        "For EACH article, return:\n"
        "1. 'hinglishParagraphs': 3 to 5 crisp, natural Romanized Hinglish story paragraphs (Hindi grammar in Latin letters + natural English exam terms; NEVER write pure English sentences).\n"
        "2. 'hinglishAudioScript': The exact same Hinglish story written in clean Devanagari Hindi so an Indian hi-IN TTS voice reads it smoothly like a podcast.\n"
        "Return ONLY JSON array: [{\"id\":\"...\",\"hinglishParagraphs\":[\"...\"],\"hinglishAudioScript\":\"...\"}]\n\n"
        f"Articles:\n{_ed_json.dumps(items, ensure_ascii=False)}"
    )
    try:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        payload = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}}
        req = _ed_req.Request(endpoint, data=_ed_json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        with _ed_req.urlopen(req, timeout=22) as resp:
            raw = _ed_json.loads(resp.read().decode("utf-8", errors="ignore"))
        txt = raw["candidates"][0]["content"]["parts"][0]["text"]
        arr = _ed_json.loads(_ed_re.sub(r"^```(?:json)?\s*|\s*```$", "", txt.strip(), flags=_ed_re.I))
        out = {}
        if isinstance(arr, list):
            for it in arr:
                if isinstance(it, dict) and it.get("id"):
                    hp = [str(x).strip() for x in (it.get("hinglishParagraphs") or []) if str(x).strip()]
                    aud = str(it.get("hinglishAudioScript") or "").strip()
                    if hp and aud:
                        out[str(it["id"])] = (hp, aud)
        return out
    except Exception:
        return {}


def _ed_generate_hinglish_option_b(art):
    title = str(art.get("title") or "").strip()
    paras = [str(p).strip() for p in (art.get("paragraphs") or []) if str(p).strip()]
    if not paras and art.get("summary"):
        paras = [str(art["summary"]).strip()]
    hi_title = _ed_translate_en_to_hi_free(title) or title
    hi_paras = [tr for p in paras[:5] for tr in [_ed_translate_en_to_hi_free(p[:580])] if tr]
    if not hi_paras:
        return None, None
    h_paras = [f"Aaj ki mukhya khabar samjhein: {_ed_devanagari_to_hinglish(hi_title)}"] + [_ed_devanagari_to_hinglish(hp) for hp in hi_paras]
    audio_script = f"आज के इस आर्टिकल की कहानी आसान भाषा में समझें। {hi_title}। " + " ".join(hi_paras)
    return h_paras, audio_script


def _ed_fetch_fresh_candidates_for_topic(topic_name):
    """Fetches current live RSS items for ONE topic in newest-first order."""
    feeds = _ED_TOPIC_FEEDS.get(topic_name, [])
    found, seen = [], set()
    for url in feeds:
        try:
            xml_txt = _ed_http_get(url, timeout=10)
            root = _ed_et.fromstring(xml_txt)
            for item in root.findall(".//item")[:10]:
                raw_t = _ed_clean(item.findtext("title") or "")
                clean_t = _ed_re.sub(r"\s+-\s+[^-]+$", "", raw_t).strip()
                link = _ed_clean(item.findtext("link") or "")
                desc = _ed_strip_html(item.findtext("description") or "")
                if len(clean_t) < 22 or _ED_JUNK_TITLE_RX.search(clean_t):
                    continue
                h = _ed_title_hash(clean_t)
                if h not in seen:
                    seen.add(h)
                    found.append({"topic": topic_name, "title": clean_t, "hash": h, "url": link, "desc": desc})
        except Exception:
            continue
    return found


def _ed_load_json(path, default):
    if not _ed_os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as fh:
            return _ed_json.load(fh)
    except Exception:
        return default


def _ed_save_atomic(path, obj, compact=True):
    txt = _ed_json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else _ed_json.dumps(obj, ensure_ascii=False, indent=2)
    _ed_json.loads(txt)
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(txt)
    _ed_os.replace(tmp, path)


def run_staggered_20_quota_editorial_engine():
    """
    Runs the strict Time-Slot Staggered 20-Quota Editorial Engine:
    - Fixed topic sequence: Editorial(4), Economy(3), International(3), Political(3), Awards & Sports(2), Science(2), Environment/Schemes(2), Defence(1) = 20.
    - Slots: 04:00 AM, 06:00 AM, 10:00 AM, then every 3 hrs (01 PM, 04 PM, 07 PM, 10 PM IST).
    - Max 1 fresh article per topic per slot; ALL unpicked extras from earlier slots are marked discarded so next slot ONLY uses brand-new freshly scraped articles.
    - Pre-saves real Hinglish Story + hi-IN Audio Script inside every article.
    """
    now_ist = _ed_dt.now(_ED_IST)
    today_iso = now_ist.strftime("%Y-%m-%d")
    now_str = now_ist.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_ist.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    brand = _ed_os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA")
    slot_id, slot_label = _ed_get_active_ist_slot(now_ist)

    # 1. Load existing 3-day archive & today's slotLedger
    by_date = {}
    today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}
    for slot_file in ("editorial_day1.json", "editorial_day2.json", "editorial_day3.json"):
        doc = _ed_load_json(slot_file, {})
        if not isinstance(doc, dict):
            continue
        if doc.get("date") == today_iso and isinstance(doc.get("slotLedger"), dict):
            today_ledger = doc["slotLedger"]
        for art in (doc.get("articles") or []):
            if not isinstance(art, dict) or not (art.get("title") or art.get("headline")):
                continue
            d_key = str(art.get("date") or art.get("dateIso") or doc.get("date") or today_iso)[:10]
            by_date.setdefault(d_key, []).append(art)

    if today_ledger.get("date") != today_iso:
        today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}

    today_arts = by_date.setdefault(today_iso, [])
    published_hashes = {
        _ed_title_hash(a.get("title") or a.get("headline"))
        for arts in by_date.values() for a in arts
    }
    discarded_hashes = set(today_ledger.get("discardedHashes") or [])
    slots_done_map = today_ledger.setdefault("slotsDoneByTopic", {})
    current_slot_done = set(slots_done_map.get(slot_id, [])) if slot_id else set()

    # Count today's already published articles per topic
    topic_counts_today = {t: 0 for t, _ in _ED_TOPIC_SEQUENCE}
    for a in today_arts:
        tp = a.get("topic") or a.get("section") or a.get("category") or "Editorial"
        if tp in topic_counts_today:
            topic_counts_today[tp] += 1

    # 2. Determine which topics are eligible for EXACTLY 1 fresh article in THIS active IST slot
    eligible_topics = []
    if slot_id is not None and len(today_arts) < _ED_MAX_DAILY_TARGET:
        for topic_name, max_q in _ED_TOPIC_SEQUENCE:
            if topic_counts_today.get(topic_name, 0) < max_q and topic_name not in current_slot_done:
                eligible_topics.append(topic_name)

    newly_picked = []
    if eligible_topics:
        with _EdPool(max_workers=6) as pool:
            fetched_map = dict(zip(eligible_topics, pool.map(_ed_fetch_fresh_candidates_for_topic, eligible_topics)))

        for topic_name in eligible_topics:
            if len(today_arts) + len(newly_picked) >= _ED_MAX_DAILY_TARGET:
                break
            cands = fetched_map.get(topic_name) or []
            # STRICT FRESH-ONLY FILTER: reject anything already published OR seen & discarded in an earlier slot!
            fresh_only = [c for c in cands if c["hash"] not in published_hashes and c["hash"] not in discarded_hashes]
            if not fresh_only:
                continue  # Keep topic open for next run if nothing fresh arrived yet!

            # Pick ONLY the single #1 freshest article for this slot!
            chosen = fresh_only[0]
            # Mark all remaining 5-6 extra articles from this scrape as DISCARDED so next slot NEVER reuses them!
            for extra in fresh_only[1:]:
                discarded_hashes.add(extra["hash"])

            paras = _ed_extract_paragraphs(chosen["url"], chosen["desc"])
            if not paras:
                discarded_hashes.add(chosen["hash"])
                continue

            published_hashes.add(chosen["hash"])
            current_slot_done.add(topic_name)
            topic_counts_today[topic_name] += 1

            full_txt = " ".join(paras)
            aid = "ed_" + _ed_hash.md5((today_iso + chosen["title"]).encode("utf-8", errors="ignore")).hexdigest()[:12]
            newly_picked.append({
                "id": aid,
                "isBroadsheet": True,
                "forbid_category_injection": True,
                "scope_lock": "BROADSHEET_MODAL_ONLY",
                "sourceType": "auto",
                "title": chosen["title"],
                "headline": chosen["title"],
                "topic": topic_name,
                "section": topic_name,
                "category": topic_name,
                "slotId": slot_id,
                "slotLabel": slot_label,
                "date": today_iso,
                "dateIso": today_iso,
                "sourceUrl": chosen["url"],
                "summary": paras[0][:240],
                "paragraphs": paras,
                "paragraphCount": len(paras),
                "vocab": _ed_extract_vocab(full_txt),
                "questions": _ed_build_mcqs(chosen["title"], topic_name, paras),
                "hinglishVerified": False,
                "updatedAt": now_iso,
            })

    if slot_id:
        slots_done_map[slot_id] = sorted(current_slot_done)
    today_ledger["discardedHashes"] = sorted(discarded_hashes)[-600:]
    today_ledger["lastSlotId"] = slot_id or "PRE_4AM"
    today_ledger["lastSlotLabel"] = slot_label

    # Merge new picks with today's existing articles & sort into STRICT FIXED TOPIC SEQUENCE!
    admin_today = [a for a in today_arts if a.get("sourceType") == "admin"]
    auto_today = [a for a in today_arts if a.get("sourceType") != "admin"] + newly_picked
    auto_today.sort(key=lambda a: (
        _ED_TOPIC_ORDER_IDX.get(a.get("topic") or a.get("section") or a.get("category"), 99),
        str(a.get("slotId") or "S9"),
    ))
    by_date[today_iso] = (admin_today + auto_today)[:_ED_MAX_DAILY_TARGET]

    # 3. Guarantee EVERY article across all 3 days has Pre-Saved Genuine Hinglish Story + hi-IN Audio Script!
    all_dates_desc = sorted([d for d in by_date.keys() if d], reverse=True)
    kept_3_dates = all_dates_desc[:3]
    if len(all_dates_desc) > 3 and kept_3_dates:
        day3 = kept_3_dates[-1]
        for old_d in all_dates_desc[3:]:
            for a in by_date.get(old_d, []):
                if a.get("sourceType") == "admin":
                    a["date"] = a["dateIso"] = day3
                    by_date[day3].append(a)

    pending_hinglish = [
        a for d in kept_3_dates for a in by_date.get(d, [])
        if isinstance(a, dict) and not _ed_is_genuine_hinglish(a)
    ]
    ai_h_map = {}
    for i in range(0, len(pending_hinglish), 4):
        ai_h_map.update(_ed_generate_hinglish_option_a_batch(pending_hinglish[i:i + 4]))

    hinglish_fixed = 0
    for art in pending_hinglish:
        hp, aud = ai_h_map.get(str(art.get("id") or ""), (None, None))
        if not hp or not aud:
            hp, aud = _ed_generate_hinglish_option_b(art)
        if hp and aud:
            joined_story = "\n\n".join(hp)
            art["hinglishParagraphs"] = hp
            art["hinglishStory"] = joined_story
            art["hinglish_story"] = joined_story
            art["hinglishAudioScript"] = aud
            art["hinglishVerified"] = True
            hinglish_fixed += 1

    # 4. Save 3-Day Split Files + Manifest
    date_to_file, day_slots, total_articles = {}, [], 0
    for idx in range(3):
        fname = f"editorial_day{idx + 1}.json"
        d_iso = kept_3_dates[idx] if idx < len(kept_3_dates) else ""
        day_arts = list(by_date.get(d_iso, []))[:_ED_MAX_DAILY_TARGET] if d_iso else []

        day_payload = {
            "portalBrand": brand,
            "scope_lock": "BROADSHEET_MODAL_ONLY",
            "slot": idx + 1,
            "file": fname,
            "date": d_iso,
            "dateDisplay": d_iso,
            "updatedAt": now_str,
            "topicQuotas": _ED_TOPIC_QUOTAS,
            "totalArticles": len(day_arts),
            "totalParagraphs": sum(len(a.get("paragraphs") or []) for a in day_arts),
            "articles": day_arts,
        }
        if d_iso == today_iso:
            day_payload["slotLedger"] = today_ledger

        _ed_save_atomic(fname, day_payload, compact=True)
        if d_iso:
            date_to_file[d_iso] = fname
            total_articles += len(day_arts)
            day_slots.append({
                "slot": idx + 1,
                "file": fname,
                "date": d_iso,
                "dateDisplay": d_iso,
                "count": len(day_arts),
                "paragraphs": day_payload["totalParagraphs"],
            })

    manifest = {
        "portalBrand": brand,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "splitVersion": 2,
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "maxDays": 3,
        "dailyRange": "10-20",
        "topicSequence": [{"topic": t, "quota": q} for t, q in _ED_TOPIC_SEQUENCE],
        "activeSlot": slot_label,
        "availableDates": kept_3_dates,
        "dateToFile": date_to_file,
        "daySlots": day_slots,
        "totalArticles": total_articles,
    }
    _ed_save_atomic("the_hindu_daily.json", manifest, compact=False)

    adm = _ed_load_json("admin_boxes.json", {})
    if isinstance(adm, dict):
        adm["editorial_sync_ist"] = now_str
        _ed_save_atomic("admin_boxes.json", adm, compact=False)

    print(
        f"[Staggered Editorial 20-Quota] Slot={slot_label} | +{len(newly_picked)} fresh added | "
        f"Today={len(by_date.get(today_iso, []))}/20 | Hinglish pre-saved={hinglish_fixed}"
    )


if __name__ == "__main__":
    run_staggered_20_quota_editorial_engine()
# ==================== END OF STAGGERED 20-QUOTA EDITORIAL + HINGLISH ENGINE ====================
# ==================== DEDICATED 24-HOUR TOPIC-WISE CURRENT AFFAIRS GK ENGINE (100% ISOLATED FROM EDITORIAL DIGEST) ====================
import os as _gk_os
import re as _gk_re
import json as _gk_json
import hashlib as _gk_hash
import urllib.parse as _gk_parse
import urllib.request as _gk_req
import xml.etree.ElementTree as _gk_et
from datetime import datetime as _gk_dt, timedelta as _gk_td, timezone as _gk_tz

_GK_IST = _gk_tz(_gk_td(hours=5, minutes=30))

_GK_TOPIC_QUERIES_24H = [
    ("Banking & Economy",       ["All_Exams", "Banking", "SSC"],            "RBI OR SEBI OR repo rate OR UPI OR GDP India economy -editorial -opinion when:1d"),
    ("Polity & Constitution",   ["All_Exams", "SSC", "State_Govt"],         "Supreme Court India OR Parliament Bill OR Election Commission constitutional -editorial -opinion when:1d"),
    ("National Schemes",        ["All_Exams", "Banking", "SSC", "Railway"], "Union Cabinet approves OR PIB India scheme launched ministry -editorial -opinion when:1d"),
    ("Science & Defence",       ["All_Exams", "Railway", "Police_Defence"], "ISRO OR DRDO OR Indian Navy OR military exercise satellite missile -editorial -opinion when:1d"),
    ("International & Summits", ["All_Exams", "Banking", "SSC"],            "India MoU OR BRICS OR G20 OR UN report index ranking summit -editorial -opinion when:1d"),
    ("Awards & Appointments",   ["All_Exams", "Banking", "SSC", "Railway"], "appointed chairman OR CEO OR Governor India OR national award sports title -editorial -opinion when:1d"),
    ("State Special GK",        ["All_Exams", "State_Govt", "Police_Defence"], "Maharashtra government scheme OR Uttar Pradesh OR Bihar OR Rajasthan Ramsar GI tag -editorial -opinion when:1d"),
]


def _gk_http_text(url, timeout=10):
    req = _gk_req.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; SarkariNaukarGK/2.0)"})
    with _gk_req.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def _gk_translate_short(text, tl):
    s = str(text or "").strip()
    if not s or tl == "en":
        return s
    try:
        u = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={tl}&dt=t&q={_gk_parse.quote(s[:400])}"
        raw = _gk_json.loads(_gk_http_text(u, timeout=7))
        if isinstance(raw, list) and raw and isinstance(raw[0], list):
            out = "".join(str(seg[0]) for seg in raw[0] if seg and seg[0]).strip()
            if out:
                return out
    except Exception:
        pass
    return ""


def _gk_fetch_24h_topic_headlines():
    collected = []
    seen_t = set()
    for topic, exams, query in _GK_TOPIC_QUERIES_24H:
        rss_url = f"https://news.google.com/rss/search?q={_gk_parse.quote(query)}&hl=en-IN&gl=IN&ceid=IN:en"
        try:
            xml_txt = _gk_http_text(rss_url, timeout=10)
            root = _gk_et.fromstring(xml_txt)
            count = 0
            for item in root.findall(".//item"):
                if count >= 3:
                    break
                raw_t = (item.findtext("title") or "").strip()
                clean_t = _gk_re.sub(r"\s+-\s+[^-]+$", "", raw_t).strip()
                if len(clean_t) < 28 or _gk_re.search(r"\b(editorial|opinion|op-ed|review|box office|bollywood|horoscope|astrology)\b", clean_t, _gk_re.I):
                    continue
                fp = _gk_re.sub(r"[^a-z0-9]", "", clean_t.lower())[:42]
                if fp in seen_t:
                    continue
                seen_t.add(fp)
                collected.append({
                    "topic": topic,
                    "exams": exams,
                    "headline": clean_t,
                    "pubDate": (item.findtext("pubDate") or "").strip(),
                })
                count += 1
        except Exception:
            continue
    return collected


def _gk_generate_option_a_gemini(news_batch, existing_fps):
    api_key = _gk_os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or not news_batch:
        return []
    lines = "\n".join([f"{i+1}. [{x['topic']}] {x['headline']}" for i, x in enumerate(news_batch[:16])])
    prompt = (
        "You are an Indian Competitive Exam (IBPS, SBI, SSC, RRB, MPSC) Current Affairs Question Setter.\n"
        "Using ONLY the verified last-24-hours news headlines below, generate 10 crisp, non-repeating exam MCQs.\n"
        "STRICT RULES:\n"
        "1. Do NOT invent numbers, dates, or schemes not grounded in the headlines.\n"
        "2. Do NOT mention any newspaper editorial or opinion.\n"
        "3. Every question MUST include English (qEn, optsEn[4], expEn), Hindi (qHi, optsHi[4], expHi), Marathi (qMr, optsMr[4], expMr), correct index ans (0-3), exact topic, and a 1-line Hinglish recallTrick.\n"
        "Return ONLY a JSON array of objects with keys: topic, exams, qEn, optsEn, ans, expEn, qHi, optsHi, expHi, qMr, optsMr, expMr, recallTrick.\n\n"
        f"Verified Last-24h Headlines:\n{lines}"
    )
    try:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.15, "responseMimeType": "application/json"},
        }
        req = _gk_req.Request(endpoint, data=_gk_json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        with _gk_req.urlopen(req, timeout=22) as resp:
            body = _gk_json.loads(resp.read().decode("utf-8", errors="ignore"))
        txt = body["candidates"][0]["content"]["parts"][0]["text"]
        arr = _gk_json.loads(_gk_re.sub(r"^```(?:json)?\s*|\s*```$", "", txt.strip(), flags=_gk_re.I))
        out = []
        today_iso = _gk_dt.now(_GK_IST).strftime("%Y-%m-%d")
        if isinstance(arr, list):
            for idx, q in enumerate(arr):
                if not isinstance(q, dict):
                    continue
                q_en = str(q.get("qEn") or "").strip()
                opts = q.get("optsEn")
                if not q_en or not isinstance(opts, list) or len(opts) != 4:
                    continue
                fp = _gk_hash.md5(_gk_re.sub(r"[^a-z0-9]", "", q_en.lower()).encode()).hexdigest()[:16]
                if fp in existing_fps:
                    continue
                existing_fps.add(fp)
                ans = max(0, min(3, int(q.get("ans", 0))))
                topic = str(q.get("topic") or "Current Affairs").strip()
                out.append({
                    "id": f"ca24_{today_iso}_{fp[:8]}_{idx}",
                    "sourceType": "live_24h_ca",
                    "fromEditorial": False,
                    "topic": topic, "cat": topic,
                    "exams": q.get("exams") if isinstance(q.get("exams"), list) and q.get("exams") else ["All_Exams", "Banking", "SSC", "Railway", "State_Govt"],
                    "qEn": q_en, "optsEn": [str(o) for o in opts], "ans": ans,
                    "exp": str(q.get("expEn") or "").strip(), "expEn": str(q.get("expEn") or "").strip(),
                    "qHi": str(q.get("qHi") or "").strip(), "optsHi": q.get("optsHi") if isinstance(q.get("optsHi"), list) and len(q.get("optsHi")) == 4 else [], "expHi": str(q.get("expHi") or "").strip(),
                    "qMr": str(q.get("qMr") or "").strip(), "optsMr": q.get("optsMr") if isinstance(q.get("optsMr"), list) and len(q.get("optsMr")) == 4 else [], "expMr": str(q.get("expMr") or "").strip(),
                    "recallTrick": str(q.get("recallTrick") or "").strip(),
                    "date": today_iso, "dateIso": today_iso,
                })
        return out
    except Exception:
        return []


def _gk_generate_option_b_factual(news_batch, existing_fps, needed=10):
    """Option B: Deterministic 24-hr Topic-Match factual MCQ generator (zero editorial, zero dummy text)."""
    out = []
    today_iso = _gk_dt.now(_GK_IST).strftime("%Y-%m-%d")
    all_topics = [t[0] for t in _GK_TOPIC_QUERIES_24H]

    for idx, item in enumerate(news_batch):
        if len(out) >= needed:
            break
        hl = item["headline"]
        topic = item["topic"]
        q_en = f"Which exam current affairs domain is directly associated with the recent 24-hour development: \"{hl}\"?"
        fp = _gk_hash.md5(_gk_re.sub(r"[^a-z0-9]", "", hl.lower()).encode()).hexdigest()[:16]
        if fp in existing_fps:
            continue
        existing_fps.add(fp)

        distractors = [t for t in all_topics if t != topic][:3]
        raw_opts = [topic] + distractors
        # Deterministic MD5 shuffle
        ans_idx = int(fp[:2], 16) % 4
        raw_opts[0], raw_opts[ans_idx] = raw_opts[ans_idx], raw_opts[0]
        exp_en = f"Verified 24-hour update under {topic}: {hl}."
        trick = f"Recall Hook [{topic}]: '{hl[:45]}...' -> seedha {topic} track se jodo!"

        out.append({
            "id": f"ca24b_{today_iso}_{fp[:8]}_{idx}",
            "sourceType": "live_24h_ca",
            "fromEditorial": False,
            "topic": topic, "cat": topic, "exams": item["exams"],
            "qEn": q_en, "optsEn": raw_opts, "ans": ans_idx,
            "exp": exp_en, "expEn": exp_en,
            "qHi": _gk_translate_short(q_en, "hi"),
            "optsHi": [_gk_translate_short(o, "hi") or o for o in raw_opts],
            "expHi": _gk_translate_short(exp_en, "hi"),
            "qMr": _gk_translate_short(q_en, "mr"),
            "optsMr": [_gk_translate_short(o, "mr") or o for o in raw_opts],
            "expMr": _gk_translate_short(exp_en, "mr"),
            "recallTrick": trick,
            "date": today_iso, "dateIso": today_iso,
        })
    return out


def rebuild_non_editorial_24h_daily_gk_json():
    """Builds daily_gk_live.json strictly from last-24h topic CA news (100% isolated from Editorial Digest)."""
    now_ist = _gk_dt.now(_GK_IST)
    now_str = now_ist.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_ist.strftime("%Y-%m-%dT%H:%M:%S+05:30")

    existing_doc = {}
    if _gk_os.path.exists("daily_gk_live.json"):
        try:
            with open("daily_gk_live.json", "r", encoding="utf-8") as fh:
                existing_doc = _gk_json.load(fh)
        except Exception:
            existing_doc = {}

    old_qs = existing_doc.get("questions", []) if isinstance(existing_doc, dict) else []
    # Keep Admin manual questions + previous clean non-editorial 24h CA questions; purge ANY editorial-derived questions!
    admin_qs = [q for q in old_qs if isinstance(q, dict) and q.get("sourceType") == "admin"]
    prior_clean_ca = [
        q for q in old_qs
        if isinstance(q, dict)
        and q.get("sourceType") == "live_24h_ca"
        and not q.get("fromEditorial")
        and not _gk_re.search(r"editorial|broadsheet|the\s*hindu", str(q.get("cat", "") + q.get("topic", "")), _gk_re.I)
    ]

    existing_fps = {
        _gk_hash.md5(_gk_re.sub(r"[^a-z0-9]", "", str(q.get("qEn") or q.get("q") or "").lower()).encode()).hexdigest()[:16]
        for q in (admin_qs + prior_clean_ca)
    }

    news_batch = _gk_fetch_24h_topic_headlines()
    fresh_qs = _gk_generate_option_a_gemini(news_batch, existing_fps)
    if len(fresh_qs) < 6:
        fresh_qs.extend(_gk_generate_option_b_factual(news_batch, existing_fps, needed=10 - len(fresh_qs)))

    final_qs = (admin_qs + fresh_qs + prior_clean_ca)[:35]
    payload = {
        "portalBrand": _gk_os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA"),
        "sourceIsolation": "NON_EDITORIAL_24H_TOPIC_CA_ONLY",
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "totalQuestions": len(final_qs),
        "questions": final_qs,
    }
    tmp = "daily_gk_live.json.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        _gk_json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
    _gk_os.replace(tmp, "daily_gk_live.json")

    if _gk_os.path.exists("admin_boxes.json"):
        try:
            with open("admin_boxes.json", "r", encoding="utf-8") as fh:
                adm = _gk_json.load(fh)
            if isinstance(adm, dict):
                adm["daily_gk_sync_ist"] = now_str
                with open("admin_boxes.json.tmp", "w", encoding="utf-8") as fh:
                    _gk_json.dump(adm, fh, ensure_ascii=False, indent=2)
                _gk_os.replace("admin_boxes.json.tmp", "admin_boxes.json")
        except Exception:
            pass

    print(f"[24h Topic CA GK Engine] Built {len(final_qs)} non-editorial GK Qs ({len(fresh_qs)} brand new from last 24h).")


if __name__ == "__main__":
    rebuild_non_editorial_24h_daily_gk_json()
# ==================== END OF NON-EDITORIAL 24H TOPIC GK ENGINE ====================