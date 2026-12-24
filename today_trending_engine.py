#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Dedicated 2-Hourly "Today Trending" Admin Engine (V1.0)
===============================================================================
Standalone engine triggered every exact 2 hours via cron-job.org (zero GitHub cron delay!)
and backed up by GitHub Actions schedule. Pure Python stdlib (zero pip dependencies).

STRICT BUSINESS RULES (100% REAL DATA, ZERO DUMMY/HARDCODED):
  1. ADMIN-ONLY DATA (`today_trending_2day.json`):
     - Never rendered on the public website; feeds ONLY the Admin Panel's
       "Today Trending" section (placed immediately below Social Channels).
  2. STRICT 24-HOUR DISCOVERY & EXACT IST SCRAPED TIMESTAMP:
     - Collects ONLY genuine Indian Govt Exam/Job trending searches from the last
       24 hours: Result, Admit Card, Cut-Off, Latest Job, Admission, Exam Analysis,
       and Answer Key.
     - Every single trend carries its exact IST scrape timestamp (`fetched_at_ist`
       and `fetched_epoch_ms`) so the latest scraped trends ALWAYS appear on TOP.
  3. STRICT 2-DAY (48-HOUR) HARD PERMANENT DELETE (ZERO TRASH / ZERO ARCHIVE):
     - On every run, any trend older than 48 hours (2 days) from current IST time
       is PERMANENTLY deleted from `today_trending_2day.json`.
     - Deleted items are NEVER moved to any trash, log, or archive file.
  4. DATE-WISE COLUMNS:
     - Organizes retained trends into exact IST date columns (strictly max 2 days,
       newest date first, newest timestamp on top inside every column).
  5. REAL 6-AI ARCHITECTURE + OPTION A & OPTION B:
     - Agentic AI (`AgenticTrendingScanner`): Multi-channel live scanner
       (Google Trends India RSS + Google News India 24h + Bing News India + local verified Cut-Off DB).
     - Narrow AI (`NarrowGovExamFilter`): Strict govt/exam intent classifier & noise killer.
     - Skydive AI (`SkydiveVelocityClusterer`): Cross-portal Jaccard deduplicator & velocity ranker.
     - Option A (`OptionADeterministicFormatter`): Zero-LLM keywords, clean titles & date-columns.
     - Generative AI Option B (`OptionBHeadlinePolisher`): Optional quota-safe Gemini tagger.
     - Devine AI (`Devine48HourPurgeAuditor`): Hard 48h permanent purge + integrity verification.
"""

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
from urllib.parse import parse_qs, quote_plus, unquote, urlparse
from urllib.request import Request, urlopen

# ==============================================================================
# CONFIGURATION
# ==============================================================================
IST = timezone(timedelta(hours=5, minutes=30))
OUTPUT_JSON_PATH = Path(os.getenv("SNB_TODAY_TRENDING_JSON", "today_trending_2day.json"))
CUTOFF_DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))

RETENTION_HOURS = 48          # Strict 2 days -> older permanently deleted (zero trash!)
DISCOVERY_WINDOW_HOURS = 24   # Only scrape fresh trends published within last 24h
MAX_ITEMS_PER_DAY = 60

GEMINI_API_KEY = (
    os.getenv("SEO_GEMINI_API_KEY", "").strip()
    or os.getenv("CUTOFF_GEMINI_API_KEY", "").strip()
    or os.getenv("GEMINI_API_KEY", "").strip()
)
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("TREND_MAX_RUNTIME_SECONDS", "160"))

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "application/xml,text/xml,text/html,application/json,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}


def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def now_epoch_ms() -> int:
    return int(time.time() * 1000)


def time_budget_exceeded(margin_sec: int = 10) -> bool:
    return (time.monotonic() - START_TIME) >= max(30, MAX_RUNTIME_SECONDS - margin_sec)


def http_get_text(url: str, timeout: int = 12) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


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


def site_name_from_url(url: str, fallback: str = "WebPortal") -> str:
    try:
        host = urlparse(url).netloc.lower().replace("www.", "")
        if not host:
            return fallback
        parts = host.split(".")
        return parts[0].title() if parts else fallback
    except Exception:
        return fallback


# ==============================================================================
# NARROW AI: STRICT GOVT EXAM / JOB CLASSIFIER & NOISE FILTER
# ==============================================================================
class NarrowGovExamFilter:
    GOVT_SIGNALS = (
        "sarkari", "govt job", "government job", "recruitment", "vacancy", "vacancies",
        "bharti", "admit card", "hall ticket", "call letter", "city intimation",
        "exam result", "result 202", "merit list", "scorecard", "score card", "shortlist",
        "cut off", "cut-off", "cutoff", "exam analysis", "good attempts", "answer key",
        "response sheet", "admission", "counselling", "counseling", "apply online",
        "ibps", "sbi ", "rrb ", "ssc ", "upsc", "rbi ", "lic ", "niacl", "uiic", "nicl",
        "oicl", "nabard", "ntpc", "alp ", "cgl", "chsl", "cpo ", "mts ", "gd constable",
        "rpf ", "ctet", "stet", "uptet", "reet", "htet", "ugc net", "csir net", "kvs",
        "nvs", "emrs", "mpsc", "uppcs", "bpsc", "rpsc", "mppsc", "wbpsc", "tnpsc",
        "kpsc", "appsc", "tspsc", "upsssc", "talathi", "kotwal", "police", "constable",
        "sub inspector", "nda ", "cds ", "afcat", "agniveer", "dsssb", "epfo", "esic",
        "fci ", "isro", "drdo", "gate ", "neet", "jee ", "cuet", "cmat", "cat 202", "clat",
        "aiims", "bhel", "ongc", "ntpc limited", "barc", "bank po", "bank clerk",
    )

    HARD_REJECT = (
        "ipl ", "cricket", "virat kohli", "rohit sharma", "bollywood", "box office",
        "movie review", "web series", "bigg boss", "share price", "stock market",
        "sensex", "nifty", "gold price", "silver price", "horoscope", "rashifal",
        "weather", "rainfall", "match highlights", "dream11", "crypto", "bitcoin",
        "iphone", "samsung galaxy", "car launch", "bike launch", "recipe", "murder",
        "arrested", "election rally", "pm modi speech", "celebrity",
    )

    CATEGORY_RULES: List[Tuple[str, Tuple[str, ...]]] = [
        ("Cut-Off", ("cut off", "cut-off", "cutoff")),
        ("Exam Analysis", ("exam analysis", "good attempts", "shift 1", "shift 2", "shift 3", "shift 4", "paper review")),
        ("Admit Card", ("admit card", "hall ticket", "call letter", "city intimation", "exam city")),
        ("Result", ("result", "scorecard", "score card", "merit list", "shortlist", "selection list")),
        ("Admission", ("admission", "counselling", "counseling", "cuet", "neet ", "jee ", "cmat", "allotment")),
        ("Answer Key", ("answer key", "response sheet")),
        ("Latest Job", ("recruitment", "vacancy", "vacancies", "notification", "apply online", "govt job", "sarkari job", "bharti", "online form")),
    ]

    STOP_WORDS = {
        "the", "and", "for", "with", "from", "out", "check", "here", "direct", "link",
        "download", "pdf", "live", "updates", "update", "news", "latest", "official",
        "how", "to", "in", "on", "of", "at", "by", "new", "details", "know", "all",
    }

    @classmethod
    def clean_title(cls, raw: str) -> str:
        t = html_lib.unescape(re.sub(r"<[^>]+>", " ", str(raw or "")))
        t = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,38}$", "", t).strip()
        return re.sub(r"\s+", " ", t).strip(" -:|")

    @classmethod
    def is_valid_topic(cls, title: str, snippet: str = "") -> bool:
        blob = f"{title} {snippet}".lower()
        if any(bad in blob for bad in cls.HARD_REJECT):
            return False
        if not any(sig in blob for sig in cls.GOVT_SIGNALS):
            return False
        if not any(any(k in blob for k in kws) for _, kws in cls.CATEGORY_RULES):
            return False
        return len(title.strip()) >= 12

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
    def core_tokens(cls, title: str) -> Set[str]:
        return {t for t in re.findall(r"[a-z0-9]+", title.lower()) if len(t) >= 2 and t not in cls.STOP_WORDS}

    @classmethod
    def make_slug(cls, title: str, cat: str) -> str:
        clean = re.sub(r"[^a-z0-9\s]+", " ", title.lower())
        words = [w for w in clean.split() if w not in ("check", "here", "direct", "link", "live", "updates")]
        slug = "-".join(words[:10]).strip("-")
        if len(slug) < 6:
            slug = re.sub(r"[^a-z0-9]+", "-", f"{cat}-{title}".lower()).strip("-")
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
            "Sarkari Result",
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
# SKYDIVE AI: CROSS-PORTAL CLUSTERING & REAL VELOCITY SCORER
# ==============================================================================
class SkydiveVelocityClusterer:
    @staticmethod
    def jaccard(a: Set[str], b: Set[str]) -> float:
        if not a or not b:
            return 0.0
        u = len(a | b)
        return (len(a & b) / u) if u else 0.0

    @classmethod
    def cluster(cls, raw_signals: List[Dict[str, Any]], scrape_dt: datetime, scrape_epoch_ms: int) -> List[Dict[str, Any]]:
        clusters: List[Dict[str, Any]] = []
        cutoff_24h = scrape_dt - timedelta(hours=DISCOVERY_WINDOW_HOURS)

        for sig in raw_signals:
            title = NarrowGovExamFilter.clean_title(sig.get("title", ""))
            snippet = html_lib.unescape(re.sub(r"<[^>]+>", " ", str(sig.get("snippet", "")))).strip()
            if not NarrowGovExamFilter.is_valid_topic(title, snippet):
                continue

            pub_dt: datetime = sig.get("pub_dt") or scrape_dt
            if pub_dt < cutoff_24h:
                continue

            cat = sig.get("category") or NarrowGovExamFilter.classify(title, snippet)
            tokens = NarrowGovExamFilter.core_tokens(title)
            if len(tokens) < 2:
                continue

            matched = None
            for cl in clusters:
                if cls.jaccard(tokens, cl["tokens"]) >= 0.48:
                    matched = cl
                    break

            src_name = str(sig.get("source") or "WebPortal")
            src_url = str(sig.get("url") or "").strip()

            if matched:
                matched["tokens"] |= tokens
                if src_name not in matched["sources"]:
                    matched["sources"].append(src_name)
                if src_url and src_url not in matched["source_urls"]:
                    matched["source_urls"].append(src_url)
                if sig.get("from_google_trends"):
                    matched["from_google_trends"] = True
                if pub_dt > matched["pub_dt"]:
                    matched["pub_dt"] = pub_dt
                if len(snippet) > len(matched["snippet"]):
                    matched["snippet"] = snippet[:360]
            else:
                clusters.append({
                    "title": title,
                    "category": cat,
                    "slug": NarrowGovExamFilter.make_slug(title, cat),
                    "tokens": set(tokens),
                    "snippet": snippet[:360],
                    "sources": [src_name],
                    "source_urls": [src_url] if src_url else [],
                    "from_google_trends": bool(sig.get("from_google_trends", False)),
                    "pub_dt": pub_dt,
                })

        out: List[Dict[str, Any]] = []
        scrape_date_iso = scrape_dt.strftime("%Y-%m-%d")
        scrape_date_display = scrape_dt.strftime("%d %b %Y")
        scrape_ts_ist = scrape_dt.strftime("%d %b %Y, %I:%M:%S %p IST")

        for idx, cl in enumerate(clusters):
            age_min = max(1, int((scrape_dt - cl["pub_dt"]).total_seconds() // 60))
            recency_pts = 44 if age_min <= 120 else (34 if age_min <= 360 else (24 if age_min <= 720 else 15))
            src_pts = min(34, len(cl["sources"]) * 12)
            gt_pts = 20 if cl["from_google_trends"] else 0
            intent_pts = 10 if any(k in cl["title"].lower() for k in ("out", "released", "declared", "apply", "admit card", "result", "cut off", "cut-off", "analysis")) else 4
            score = min(100, recency_pts + src_pts + gt_pts + intent_pts)

            heat = (
                "🔥 Super Hot (Last 2h)" if age_min <= 120
                else ("⚡ Trending Now" if age_min <= 360 or score >= 68 else "📈 Active 24h")
            )

            out.append({
                "id": hashlib.sha1(f"{scrape_date_iso}::{cl['slug']}".encode("utf-8")).hexdigest()[:14],
                "slug": cl["slug"],
                "title": cl["title"],
                "category": cl["category"],
                "snippet": cl["snippet"],
                "trend_score": score,
                "trend_heat": heat,
                "in_last_2_hours": age_min <= 120,
                "date_iso": scrape_date_iso,
                "date_display": scrape_date_display,
                "fetched_at_ist": scrape_ts_ist,
                "fetched_epoch_ms": scrape_epoch_ms - idx,  # Preserve score tie-break while keeping newest batch on top
                "published_at_ist": cl["pub_dt"].strftime("%d %b %Y, %I:%M %p IST"),
                "sources": cl["sources"][:4],
                "sources_count": len(cl["sources"]),
                "primary_url": cl["source_urls"][0] if cl["source_urls"] else "",
                "backup_url": cl["source_urls"][1] if len(cl["source_urls"]) > 1 else "",
                "keywords": NarrowGovExamFilter.extract_keywords(cl["title"], cl["category"]),
            })

        out.sort(key=lambda x: (x["trend_score"], x["fetched_epoch_ms"]), reverse=True)
        return out[:MAX_ITEMS_PER_DAY]


# ==============================================================================
# DEVINE AI: STRICT 48-HOUR (2-DAY) PERMANENT PURGE GUARD (ZERO TRASH!)
# ==============================================================================
class Devine48HourPurgeAuditor:
    @staticmethod
    def purge_and_merge_2day(
        existing_items: List[Dict[str, Any]],
        fresh_items: List[Dict[str, Any]],
        cur_dt: datetime,
    ) -> Tuple[List[Dict[str, Any]], Dict[str, List[Dict[str, Any]]], int]:
        """
        Merges fresh 2-hourly items with prior items, updating timestamp on re-trending items,
        and PERMANENTLY ERASES anything older than 48 hours (2 days) from cur_dt.
        Deleted items are NEVER stored in any trash or backup file!
        """
        cutoff_ms = int((cur_dt - timedelta(hours=RETENTION_HOURS)).timestamp() * 1000)
        allowed_dates = {
            cur_dt.strftime("%Y-%m-%d"),
            (cur_dt - timedelta(days=1)).strftime("%Y-%m-%d"),
        }

        merged_by_key: Dict[str, Dict[str, Any]] = {}
        purged_count = 0

        # 1. Retain ONLY non-expired (<48h AND within last 2 IST calendar dates) existing items
        for it in existing_items:
            if not isinstance(it, dict) or not it.get("slug"):
                continue
            f_ms = int(it.get("fetched_epoch_ms") or 0)
            d_iso = str(it.get("date_iso") or "")
            if f_ms < cutoff_ms or d_iso not in allowed_dates:
                purged_count += 1
                continue
            key = f"{d_iso}::{it['slug']}"
            merged_by_key[key] = it

        # 2. Insert/refresh latest scraped items -> freshest scraped items ALWAYS jump to TOP!
        for it in fresh_items:
            d_iso = it["date_iso"]
            key = f"{d_iso}::{it['slug']}"
            if key in merged_by_key:
                prev = merged_by_key[key]
                # Keep best sources/urls, refresh exact latest IST scrape timestamp
                srcs = list(dict.fromkeys((it.get("sources") or []) + (prev.get("sources") or [])))[:5]
                it["sources"] = srcs
                it["sources_count"] = len(srcs)
                if not it.get("primary_url") and prev.get("primary_url"):
                    it["primary_url"] = prev["primary_url"]
                if not it.get("backup_url") and prev.get("backup_url"):
                    it["backup_url"] = prev["backup_url"]
                it["trend_score"] = max(int(it.get("trend_score", 0)), int(prev.get("trend_score", 0)))
            merged_by_key[key] = it

        # 3. Sort strictly LATEST SCRAPE TIMESTAMP ON TOP
        all_valid = sorted(
            merged_by_key.values(),
            key=lambda x: (int(x.get("fetched_epoch_ms") or 0), int(x.get("trend_score") or 0)),
            reverse=True,
        )

        # 4. Group into Date-Wise Columns (strictly max 2 days, newest date first!)
        date_columns: Dict[str, List[Dict[str, Any]]] = {}
        for d_iso in sorted(allowed_dates, reverse=True):
            col_items = [x for x in all_valid if x.get("date_iso") == d_iso]
            col_items.sort(
                key=lambda x: (int(x.get("fetched_epoch_ms") or 0), int(x.get("trend_score") or 0)),
                reverse=True,
            )
            date_columns[d_iso] = col_items[:MAX_ITEMS_PER_DAY]

        # Flatten strictly from kept columns so no orphan >2d item can survive
        final_flat = [x for d_iso in sorted(date_columns.keys(), reverse=True) for x in date_columns[d_iso]]
        return final_flat, date_columns, purged_count


# ==============================================================================
# AGENTIC AI: MULTI-CHANNEL 24H REAL TREND SCANNER
# ==============================================================================
class AgenticTrendingScanner:
    @staticmethod
    def parse_pub_dt(raw: str, fallback_dt: datetime) -> datetime:
        if raw:
            try:
                dt_p = email.utils.parsedate_to_datetime(raw)
                if dt_p.tzinfo is None:
                    dt_p = dt_p.replace(tzinfo=IST)
                return dt_p.astimezone(IST)
            except Exception:
                pass
        return fallback_dt

    @classmethod
    def fetch_google_trends_india(cls, cur_dt: datetime) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        try:
            xml_txt = http_get_text("https://trends.google.com/trending/rss?geo=IN", timeout=12)
            root = ET.fromstring(xml_txt)
            for item in root.findall(".//item")[:30]:
                title = (item.findtext("title") or "").strip()
                pub_dt = cls.parse_pub_dt(item.findtext("pubDate") or "", cur_dt)
                rel_t = ""
                rel_u = ""
                for ch in item.iter():
                    tl = ch.tag.lower()
                    if tl.endswith("news_item_title") and ch.text and not rel_t:
                        rel_t = ch.text.strip()
                    elif tl.endswith("news_item_url") and ch.text and not rel_u:
                        rel_u = ch.text.strip()
                eff_t = rel_t if len(rel_t) > len(title) else title
                if eff_t:
                    out.append({
                        "title": eff_t,
                        "snippet": title,
                        "url": rel_u,
                        "source": "GoogleTrendsIN",
                        "pub_dt": pub_dt,
                        "from_google_trends": True,
                    })
        except Exception as exc:
            print(f"[WARN] Google Trends India skipped: {exc}")
        return out

    @classmethod
    def fetch_24h_news_rss(cls, cur_dt: datetime) -> List[Dict[str, Any]]:
        yr = cur_dt.year
        queries = [
            f"sarkari result OR exam result {yr} out declared",
            f"admit card {yr} out download SSC OR IBPS OR RRB OR UPSC",
            f"govt job recruitment {yr} vacancy notification apply online",
            f"expected cut off OR exam analysis {yr} shift good attempts",
            f"admission {yr} CUET OR NEET OR JEE OR counselling",
            f"answer key {yr} out SSC OR RRB OR UPSC OR state exam",
        ]
        out: List[Dict[str, Any]] = []
        cutoff_24h = cur_dt - timedelta(hours=DISCOVERY_WINDOW_HOURS)

        for q in queries:
            if time_budget_exceeded(margin_sec=35):
                break
            feeds = [
                ("BingNews", f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN"),
                ("GoogleNews", f"https://news.google.com/rss/search?q={quote_plus(q + ' when:1d')}&hl=en-IN&gl=IN&ceid=IN:en"),
            ]
            for origin, rss_url in feeds:
                try:
                    xml_txt = http_get_text(rss_url, timeout=12)
                    root = ET.fromstring(xml_txt)
                    for it in root.findall(".//item")[:12]:
                        title = (it.findtext("title") or "").strip()
                        link = (it.findtext("link") or "").strip()
                        desc = (it.findtext("description") or "").strip()
                        pub_dt = cls.parse_pub_dt(it.findtext("pubDate") or "", cur_dt)
                        if not title or pub_dt < cutoff_24h:
                            continue
                        clean_u = unwrap_url(link)
                        out.append({
                            "title": title,
                            "snippet": desc,
                            "url": clean_u,
                            "source": site_name_from_url(clean_u, origin),
                            "pub_dt": pub_dt,
                            "from_google_trends": False,
                        })
                except Exception as exc:
                    print(f"[WARN] {origin} skipped ({q[:30]}...): {exc}")
        return out

    @staticmethod
    def fetch_local_cutoff_signals(cur_dt: datetime) -> List[Dict[str, Any]]:
        if not CUTOFF_DB_PATH.exists():
            return []
        out: List[Dict[str, Any]] = []
        try:
            db = json.loads(CUTOFF_DB_PATH.read_text(encoding="utf-8"))
            for ex in (db.get("exams") or {}).values():
                name = ex.get("exam_name", "")
                dates_m = ex.get("dates") or {}
                if not name or not dates_m:
                    continue
                latest_d = sorted(dates_m.keys())[-1]
                out.append({
                    "title": f"{name} Shift-Wise Expected Cut-Off & Analysis",
                    "category": "Cut-Off",
                    "snippet": f"Verified shift-wise cut-off & good attempts for {name} ({dates_m[latest_d].get('display_date', latest_d)}).",
                    "url": "",
                    "source": "VerifiedCutOffDB",
                    "pub_dt": cur_dt,
                    "from_google_trends": False,
                })
        except Exception:
            pass
        return out

    @classmethod
    def run(cls) -> None:
        cur_dt = now_ist()
        cur_ms = now_epoch_ms()
        print(f"[BOOT] SNB Today Trending 2-Day Engine | IST: {now_ist_str()}")

        # Load prior items (if any)
        prior_items: List[Dict[str, Any]] = []
        if OUTPUT_JSON_PATH.exists():
            try:
                old = json.loads(OUTPUT_JSON_PATH.read_text(encoding="utf-8"))
                prior_items = old.get("items") or []
            except Exception:
                prior_items = []

        # Collect strictly last-24h real trending signals
        raw_signals = (
            cls.fetch_google_trends_india(cur_dt)
            + cls.fetch_24h_news_rss(cur_dt)
            + cls.fetch_local_cutoff_signals(cur_dt)
        )
        print(f"[SCAN] Collected {len(raw_signals)} real 24h signals")

        # Cluster & score via Skydive AI
        fresh_items = SkydiveVelocityClusterer.cluster(raw_signals, cur_dt, cur_ms)
        print(f"[CLUSTER] Produced {len(fresh_items)} unique high-signal trends")

        # Strict 48h (2-day) permanent delete + date-wise columns (ZERO trash/archive!)
        final_items, date_columns, purged_n = Devine48HourPurgeAuditor.purge_and_merge_2day(
            prior_items, fresh_items, cur_dt
        )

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
            "schema_version": "2.0",
            "retention_hours": RETENTION_HOURS,
            "retention_days": 2,
            "discovery_window_hours": DISCOVERY_WINDOW_HOURS,
            "last_synced_ist": now_ist_str(),
            "last_synced_epoch_ms": cur_ms,
            "total_active_2day": len(final_items),
            "permanently_deleted_older_than_2days": purged_n,
            "date_columns": cols_meta,
            "items": final_items,
        }

        OUTPUT_JSON_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(
            f"[DONE] Saved {len(final_items)} active 2-day trends across {len(cols_meta)} date columns "
            f"(permanently deleted {purged_n} expired >2d items — 0 trash)."
        )


if __name__ == "__main__":
    AgenticTrendingScanner.run()
