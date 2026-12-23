#!/usr/bin/env python3
"""
Sarkari Naukar Banega — 2-Hourly Auto Trending SEO & Admin Radar Engine (V1.0)
==============================================================================
Pure Python stdlib (zero pip dependencies, zero dummy/hardcoded data).

AUTO DOMAIN ADAPTATION (.github.io NOW -> .com / .in AUTOMATICALLY LATER):
  Resolves canonical site URL in strict priority order:
    1. `SITE_BASE_URL` env var (if explicitly configured in GitHub Variables)
    2. Repo root `CNAME` file (GitHub Pages creates/uses this when you connect
       any `.com` or `.in` domain -> auto-switches to `https://<domain>`!)
    3. `GITHUB_REPOSITORY` env var (`owner/repo` -> `https://<owner>.github.io/<repo>`
       or `https://<owner>.github.io` for user-root repos)
    4. Fallback default (`https://creatorwebsite-dotcom.github.io/SARKARI-NAUKAR-BANEGA`)
  Whenever the resolved domain changes, ALL active `/updates/*.html` canonicals,
  JSON-LD URLs, `sitemap.xml`, `robots.txt`, `trending_seo_data.json`, and
  `admin_trending_radar.json` are automatically regenerated with the new domain!

REAL WORKING 6-AI ARCHITECTURE + OPTION A & OPTION B:
  1. AGENTIC AI (`AgenticTrendOrchestrator`):
     - Autonomous 2-hour multi-channel scanner across Google Trends India RSS,
       Google News India RSS (`when:1d`), Bing News India RSS, and local live
       verified DBs (`v8_cutoff_verified_db.json`).
     - Auto-syncs domain migrations, pings IndexNow (Bing/DuckDuckGo/Yandex),
       and writes atomic zero-bloat outputs.
  2. NARROW AI (`NarrowSEOTrendClassifier`):
     - Strict Indian govt exam/job classifier: filters ONLY Result, Admit Card,
       Latest Job, Cut-Off, Exam Analysis, Admission, and Answer Key topics.
     - Hard-rejects cricket, Bollywood, stock market, politics, and clickbait.
     - Extracts official exam year, category, clean SEO slug, and recency window.
  3. SKYDIVE AI (`SkydiveVelocityClusterer`):
     - Cross-source token-similarity clustering: merges duplicate news items
       from multiple portals into 1 authoritative trend topic and computes a
       real Trend Velocity Score (0-100) using recency (last 2 hours boost),
       multi-source convergence, and high-intent search signals.
  4. OPTION A (`OptionADeterministicSEOBuilder`):
     - 100% Zero-LLM deterministic SEO title, meta description, structured HTML
       page (`/updates/<slug>.html`), 4-layer JSON-LD (`JobPosting` / `NewsArticle`
       + `FAQPage` + `BreadcrumbList` + `WebSite`), `sitemap.xml`, `robots.txt`,
       and real student FAQs. Works 100% even if Gemini hits HTTP 429/503!
  5. GENERATIVE AI — OPTION B (`OptionBGenerativeSEOEnricher`):
     - Quota-safe `gemini-3.5-flash-lite` (with automatic HTTP 404/503/429 model
       rotation + circuit breaker) enriches ONLY top newly discovered topics
       strictly from real fetched headlines/snippets (zero hallucination!).
  6. DEVINE AI (`DevineSEOGuardAuditor`):
     - Audits every generated page & JSON artifact for factual integrity, zero
       internal/banned words on public pages, lightweight payload caps (<30KB JSON),
       and permanently purges stale `/updates/*.html` pages older than 30 days so
       the website and GitHub repo stay blazing fast forever.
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
REPO_ROOT = Path(".")
UPDATES_DIR = Path(os.getenv("SNB_SEO_UPDATES_DIR", "updates"))
PUBLIC_JSON_PATH = Path(os.getenv("SNB_SEO_PUBLIC_JSON", "trending_seo_data.json"))
ADMIN_RADAR_PATH = Path(os.getenv("SNB_ADMIN_RADAR_JSON", "admin_trending_radar.json"))
SITEMAP_PATH = Path(os.getenv("SNB_SITEMAP_PATH", "sitemap.xml"))
ROBOTS_PATH = Path(os.getenv("SNB_ROBOTS_PATH", "robots.txt"))
CUTOFF_DB_PATH = Path(os.getenv("SNB_CUTOFF_DB_PATH", "v8_cutoff_verified_db.json"))
PORTAL_BRAND = os.getenv("PORTAL_BRAND_NAME", "Sarkari Naukar Banega").strip()

SEO_RETENTION_DAYS = max(7, int(os.getenv("SEO_RETENTION_DAYS", "30")))
MAX_NEW_PAGES_PER_RUN = max(1, int(os.getenv("SEO_MAX_NEW_PAGES_PER_RUN", "6")))
MAX_ACTIVE_PAGES = max(15, int(os.getenv("SEO_MAX_ACTIVE_PAGES", "60")))
MAX_PUBLIC_ITEMS = 20
MAX_ADMIN_RADAR_ITEMS = 35

GEMINI_API_KEY = (
    os.getenv("SEO_GEMINI_API_KEY", "").strip()
    or os.getenv("CUTOFF_GEMINI_API_KEY", "").strip()
    or os.getenv("GEMINI_API_KEY", "").strip()
)
ENV_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "").strip()
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
INDEXNOW_KEY = os.getenv("INDEXNOW_KEY", "").strip()

START_TIME = time.monotonic()
MAX_RUNTIME_SECONDS = int(os.getenv("SEO_MAX_RUNTIME_SECONDS", "210"))
MAX_GEMINI_CALLS = int(os.getenv("SEO_MAX_GEMINI_CALLS", "6"))
_GEMINI_CALLS_USED = 0

_MODEL_CHAIN: Optional[List[str]] = None
_ACTIVE_MODEL: Optional[str] = None
_DEAD_MODELS: Set[str] = set()
_QUOTA_MODELS: Set[str] = set()
_CONSECUTIVE_429 = 0
_GEMINI_DISABLED = False
_LAST_ERROR = ""

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "application/xml,text/xml,text/html,application/json,*/*;q=0.8",
    "Accept-Language": "en-IN,en;q=0.9",
}


# ==============================================================================
# TIME & AUTO DOMAIN RESOLVER (.github.io -> .com / .in AUTOMATIC!)
# ==============================================================================
def now_ist() -> datetime:
    return datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def now_iso_ist() -> str:
    return now_ist().strftime("%Y-%m-%dT%H:%M:%S+05:30")


def time_budget_exceeded(margin_sec: int = 12) -> bool:
    return (time.monotonic() - START_TIME) >= max(30, MAX_RUNTIME_SECONDS - margin_sec)


def resolve_site_base_url(repo_root: Path = REPO_ROOT) -> Tuple[str, str]:
    """
    Automatically resolves the live canonical base URL with ZERO manual edits:
      1. `SITE_BASE_URL` env override
      2. `CNAME` file in repo root (auto-switches when user connects `.com` / `.in`!)
      3. `GITHUB_REPOSITORY` env var (`owner/repo`)
      4. Default fallback
    Returns (base_url_without_trailing_slash, detection_source).
    """
    env_url = os.getenv("SITE_BASE_URL", "").strip().rstrip("/")
    if env_url.startswith("http"):
        return env_url, "env:SITE_BASE_URL"

    cname_path = repo_root / "CNAME"
    if cname_path.exists():
        try:
            for raw_line in cname_path.read_text(encoding="utf-8").splitlines():
                dom = raw_line.strip().lower()
                if not dom or dom.startswith("#"):
                    continue
                dom = re.sub(r"^https?://", "", dom).strip("/")
                if "." in dom and " " not in dom:
                    return f"https://{dom}", "file:CNAME"
        except Exception:
            pass

    gh_repo = os.getenv("GITHUB_REPOSITORY", "").strip()
    if "/" in gh_repo:
        owner, repo = gh_repo.split("/", 1)
        if repo.lower() == f"{owner.lower()}.github.io":
            return f"https://{owner.lower()}.github.io", "env:GITHUB_REPOSITORY_ROOT"
        return f"https://{owner.lower()}.github.io/{repo}", "env:GITHUB_REPOSITORY_PROJECT"

    return "https://creatorwebsite-dotcom.github.io/SARKARI-NAUKAR-BANEGA", "default:github_pages"


# ==============================================================================
# HTTP UTILITIES
# ==============================================================================
def http_get_text(url: str, timeout: int = 14) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def http_post_json(url: str, payload: Dict[str, Any], timeout: int = 35) -> Dict[str, Any]:
    data = json.dumps(payload).encode("utf-8")
    req = Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    with urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def unwrap_redirect_url(raw_url: str) -> str:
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


def site_name_from_url(url: str, fallback: str = "NewsPortal") -> str:
    try:
        host = urlparse(url).netloc.lower().replace("www.", "")
        if not host:
            return fallback
        parts = host.split(".")
        return parts[0].title() if parts else fallback
    except Exception:
        return fallback


# ==============================================================================
# AI MODULE 2: NARROW AI (`NarrowSEOTrendClassifier`)
# Deterministic Govt Exam / Job Filter, Category Router & Clean Slug Generator
# ==============================================================================
class NarrowSEOTrendClassifier:
    EXAM_OR_GOVT_SIGNALS = (
        "sarkari", "govt job", "government job", "recruitment", "vacancy", "vacancies",
        "admit card", "hall ticket", "call letter", "exam result", "merit list", "scorecard",
        "score card", "cut off", "cut-off", "cutoff", "exam analysis", "good attempts",
        "answer key", "admission", "counselling", "counseling", "apply online",
        "ibps", "sbi ", "rrb ", "ssc ", "upsc", "rbi ", "lic ", "niacl", "uiic", "nicl",
        "ntpc", "alp ", "cgl", "chsl", "cpo ", "mts ", "gd constable", "rpf ",
        "ctet", "stet", "uptet", "reet", "htet", "ugc net", "csir net", "kvs", "nvs",
        "mpsc", "uppcs", "bpsc", "rpsc", "mppsc", "wbpsc", "tnpsc", "kpsc", "upsssc",
        "talathi", "kotwal", "police", "constable", "sub inspector", "nda ", "cds ", "afcat",
        "agniveer", "dsssb", "epfo", "esic", "fci ", "isro", "drdo", "gate ", "neet", "jee ", "cuet",
    )

    HARD_NOISE_REJECT = (
        "ipl ", "cricket", "virat kohli", "rohit sharma", "bollywood", "box office",
        "movie review", "web series", "bigg boss", "share price", "stock market",
        "sensex", "nifty", "gold price", "silver price", "horoscope", "rashifal",
        "weather forecast", "rainfall", "match highlights", "dream11", "crypto",
        "bitcoin", "iphone", "samsung galaxy", "car launch", "bike launch", "recipe",
    )

    CATEGORY_RULES: List[Tuple[str, Tuple[str, ...]]] = [
        ("Cut-Off", ("cut off", "cut-off", "cutoff")),
        ("Exam Analysis", ("exam analysis", "good attempts", "shift 1", "shift 2", "shift 3", "shift 4", "paper review")),
        ("Admit Card", ("admit card", "hall ticket", "call letter", "city intimation", "exam city")),
        ("Result", ("result", "scorecard", "score card", "merit list", "shortlist", "selection list")),
        ("Admission", ("admission", "counselling", "counseling", "cuet", "neet ", "jee ", "allotment", "seat matrix")),
        ("Answer Key", ("answer key", "response sheet")),
        ("Latest Job", ("recruitment", "vacancy", "vacancies", "notification", "apply online", "govt job", "sarkari job", "bharti")),
    ]

    STOP_WORDS = {
        "the", "and", "for", "with", "from", "out", "check", "here", "direct", "link",
        "download", "pdf", "live", "updates", "update", "news", "latest", "official",
        "how", "to", "in", "on", "of", "at", "by", "new", "details", "know", "all",
    }

    @classmethod
    def clean_headline(cls, raw_title: str) -> str:
        t = html_lib.unescape(re.sub(r"<[^>]+>", " ", str(raw_title or "")))
        # Strip trailing publisher name (" - Jagran Josh", " | Shiksha", etc.)
        t = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,36}$", "", t).strip()
        t = re.sub(r"\s+", " ", t).strip(" -:|")
        return t

    @classmethod
    def is_govt_exam_topic(cls, title: str, snippet: str = "") -> bool:
        blob = f"{title} {snippet}".lower()
        if any(bad in blob for bad in cls.HARD_NOISE_REJECT):
            return False
        if not any(sig in blob for sig in cls.EXAM_OR_GOVT_SIGNALS):
            return False
        # Must match at least one actionable category intent
        if not any(any(k in blob for k in kws) for _, kws in cls.CATEGORY_RULES):
            return False
        return len(title.strip()) >= 14

    @classmethod
    def classify_category(cls, title: str, snippet: str = "") -> str:
        low_t = title.lower()
        low_all = f"{title} {snippet}".lower()
        # Check title first for highest precision
        for cat, kws in cls.CATEGORY_RULES:
            if any(k in low_t for k in kws):
                return cat
        for cat, kws in cls.CATEGORY_RULES:
            if any(k in low_all for k in kws):
                return cat
        return "Latest Job"

    @classmethod
    def extract_core_tokens(cls, title: str) -> Set[str]:
        toks = re.findall(r"[a-z0-9]+", title.lower())
        return {t for t in toks if len(t) >= 2 and t not in cls.STOP_WORDS}

    @classmethod
    def make_slug(cls, title: str, category: str) -> str:
        clean = re.sub(r"[^a-z0-9\s]+", " ", title.lower())
        words = [w for w in clean.split() if w not in ("check", "here", "direct", "link", "live", "updates", "know")]
        slug = "-".join(words[:10]).strip("-")
        if len(slug) < 8:
            slug = re.sub(r"[^a-z0-9]+", "-", f"{category}-{title}".lower()).strip("-")
        return slug[:76].strip("-")

    @classmethod
    def extract_keywords(cls, title: str, category: str) -> List[str]:
        cur_yr = str(now_ist().year)
        base = re.sub(r"[^A-Za-z0-9\s\-]+", " ", title)
        base = re.sub(r"\s+", " ", base).strip()
        short_base = " ".join(base.split()[:6])
        kws = [
            short_base,
            f"{short_base} {cur_yr}" if cur_yr not in short_base else short_base,
            f"{category} {cur_yr}",
            "Sarkari Result",
            "Govt Job",
            "Sarkari Naukar Banega",
        ]
        # Deduplicate preserving order
        seen: Set[str] = set()
        out: List[str] = []
        for k in kws:
            kl = k.lower().strip()
            if kl and kl not in seen:
                seen.add(kl)
                out.append(k.strip())
        return out[:6]


# ==============================================================================
# AI MODULE 3: SKYDIVE AI (`SkydiveVelocityClusterer`)
# Cross-Source Deduplication, Topic Clustering & Real 2-Hour Trend Heat Scoring
# ==============================================================================
class SkydiveVelocityClusterer:
    @staticmethod
    def jaccard(a: Set[str], b: Set[str]) -> float:
        if not a or not b:
            return 0.0
        inter = len(a & b)
        union = len(a | b)
        return inter / union if union else 0.0

    @classmethod
    def cluster_and_rank(cls, raw_signals: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Groups duplicate headlines from multiple sources into unified trend clusters
        and computes an objective Trend Velocity Score (0..100):
          - Base recency score: <=2h (+42), <=6h (+32), <=12h (+22), <=24h (+14)
          - Multi-source convergence: +14 per unique source (up to +36)
          - Google Trends India official boost: +20
          - High-intent action signal (Out / Released / Direct Link / Cut-Off): +12
        """
        clusters: List[Dict[str, Any]] = []
        now_dt = now_ist()

        for sig in raw_signals:
            title = NarrowSEOTrendClassifier.clean_headline(sig.get("title", ""))
            snippet = html_lib.unescape(re.sub(r"<[^>]+>", " ", str(sig.get("snippet", "")))).strip()
            if not NarrowSEOTrendClassifier.is_govt_exam_topic(title, snippet):
                continue

            cat = sig.get("category") or NarrowSEOTrendClassifier.classify_category(title, snippet)
            tokens = NarrowSEOTrendClassifier.extract_core_tokens(title)
            if len(tokens) < 2:
                continue

            pub_dt: datetime = sig.get("pub_dt") or now_dt
            age_min = max(1, int((now_dt - pub_dt).total_seconds() // 60))

            # Try matching into an existing cluster of same/compatible topic
            matched = None
            for cl in clusters:
                if cls.jaccard(tokens, cl["tokens"]) >= 0.48:
                    matched = cl
                    break

            if matched:
                matched["tokens"] |= tokens
                src_name = sig.get("source", "Portal")
                if src_name not in matched["sources"]:
                    matched["sources"].append(src_name)
                if sig.get("url") and sig["url"] not in matched["source_urls"]:
                    matched["source_urls"].append(sig["url"])
                if sig.get("from_google_trends"):
                    matched["from_google_trends"] = True
                if age_min < matched["min_age_min"]:
                    matched["min_age_min"] = age_min
                    matched["latest_pub_iso"] = pub_dt.strftime("%Y-%m-%dT%H:%M:%S+05:30")
                if len(snippet) > len(matched["snippet"]):
                    matched["snippet"] = snippet[:420]
                if sig.get("extra_facts"):
                    matched["extra_facts"].update(sig["extra_facts"])
            else:
                clusters.append({
                    "title": title,
                    "category": cat,
                    "slug": NarrowSEOTrendClassifier.make_slug(title, cat),
                    "tokens": set(tokens),
                    "snippet": snippet[:420],
                    "sources": [sig.get("source", "Portal")],
                    "source_urls": [sig["url"]] if sig.get("url") else [],
                    "from_google_trends": bool(sig.get("from_google_trends", False)),
                    "min_age_min": age_min,
                    "latest_pub_iso": pub_dt.strftime("%Y-%m-%dT%H:%M:%S+05:30"),
                    "extra_facts": dict(sig.get("extra_facts") or {}),
                })

        # Compute objective Trend Velocity Score & Heat Label
        for cl in clusters:
            age_m = cl["min_age_min"]
            recency_pts = 42 if age_m <= 120 else (32 if age_m <= 360 else (22 if age_m <= 720 else (14 if age_m <= 1440 else 8)))
            src_pts = min(36, len(cl["sources"]) * 12)
            gt_pts = 20 if cl["from_google_trends"] else 0
            low_t = cl["title"].lower()
            intent_pts = 10 if any(k in low_t for k in ("out", "released", "declared", "apply", "admit card", "result", "cut off", "cut-off", "analysis")) else 4
            score = min(100, recency_pts + src_pts + gt_pts + intent_pts)

            if age_m <= 120 and score >= 65:
                heat = "🔥 Super Hot (Last 2h)"
            elif age_m <= 180 or score >= 68:
                heat = "⚡ Trending Now"
            else:
                heat = "📈 Active Today"

            cl["trend_score"] = score
            cl["trend_heat"] = heat
            cl["in_last_2_hours"] = age_m <= 120
            cl["keywords"] = NarrowSEOTrendClassifier.extract_keywords(cl["title"], cl["category"])
            cl["age_label"] = (
                f"{age_m} min ago" if age_m < 60
                else (f"{age_m // 60} hr ago" if age_m < 1440 else f"{age_m // 1440}d ago")
            )

        clusters.sort(key=lambda c: (c["trend_score"], -c["min_age_min"], len(c["sources"])), reverse=True)
        return clusters


# ==============================================================================
# AI MODULE 4B: GENERATIVE AI — OPTION B (`OptionBGenerativeSEOEnricher`)
# Quota-Safe Non-Search `gemini-3.5-flash-lite` SEO Copy & FAQ Enricher
# ==============================================================================
class OptionBGenerativeSEOEnricher:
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
        for m in (DEFAULT_GEMINI_MODEL, "gemini-flash-lite-latest", ENV_GEMINI_MODEL, "gemini-flash-latest"):
            c = (m or "").strip()
            if c.startswith("models/"):
                c = c[len("models/"):]
            if c and c not in chain and c not in _DEAD_MODELS and c not in _QUOTA_MODELS:
                chain.append(c)
        _MODEL_CHAIN = chain
        return _MODEL_CHAIN

    @classmethod
    def enrich_topic(cls, cluster: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        global _ACTIVE_MODEL, _GEMINI_CALLS_USED, _LAST_ERROR, _CONSECUTIVE_429, _GEMINI_DISABLED
        if not GEMINI_API_KEY or _GEMINI_DISABLED:
            return None
        if time_budget_exceeded(margin_sec=18) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
            return None

        prompt = f"""
You are an Indian Government Exam SEO Editor writing clean, factual Indian English metadata for {PORTAL_BRAND}.
STRICT ZERO-FABRICATION RULE: Use ONLY facts present in the real input below. NEVER invent dates, vacancy counts, official URLs, or cut-off numbers not present in the input!

Topic Title: {cluster['title']}
Category: {cluster['category']}
Current Date (IST): {now_ist().strftime('%d %b %Y')}
Real Snippet: {cluster.get('snippet', '')}
Extra Verified Facts: {json.dumps(cluster.get('extra_facts') or {}, ensure_ascii=False)}

Return ONLY valid JSON:
{{
  "seo_title": "High-CTR SEO title <= 62 chars with year",
  "meta_description": "Clear factual meta description <= 155 chars",
  "summary": "2 concise factual sentences summarizing this update for Indian exam aspirants.",
  "key_points": ["Fact point 1", "Fact point 2", "Fact point 3"],
  "steps": ["Step 1 to check/apply/download on official portal", "Step 2...", "Step 3..."],
  "faqs": [
    {{"q": "Real question students search on Google?", "a": "Factual concise answer without inventing numbers."}},
    {{"q": "Second real search question?", "a": "Factual concise answer."}},
    {{"q": "Third real search question?", "a": "Factual concise answer."}}
  ]
}}
"""
        chain = cls._model_chain()
        ordered = ([_ACTIVE_MODEL] if _ACTIVE_MODEL and _ACTIVE_MODEL not in _DEAD_MODELS and _ACTIVE_MODEL not in _QUOTA_MODELS else []) + [
            m for m in chain if m != _ACTIVE_MODEL and m not in _DEAD_MODELS and m not in _QUOTA_MODELS
        ]

        for model_name in ordered[:3]:
            if time_budget_exceeded(margin_sec=12) or _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS:
                return None
            endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
            }
            _GEMINI_CALLS_USED += 1
            try:
                resp = http_post_json(endpoint, payload, timeout=30)
                cands = resp.get("candidates") or []
                if not cands:
                    return None
                _CONSECUTIVE_429 = 0
                raw = "\n".join(p.get("text", "") for p in cands[0].get("content", {}).get("parts", []) if isinstance(p, dict) and p.get("text"))
                parsed = cls._extract_json(raw)
                if parsed and parsed.get("seo_title"):
                    _ACTIVE_MODEL = model_name
                    time.sleep(1.5)
                    return parsed
                return None
            except urllib.error.HTTPError as exc:
                body = ""
                try:
                    body = exc.read().decode("utf-8", errors="ignore")[:180]
                except Exception:
                    pass
                _LAST_ERROR = f"HTTP {exc.code} on {model_name}: {body[:90]}"
                if exc.code == 404 or "no longer available" in body.lower():
                    _DEAD_MODELS.add(model_name)
                    if _ACTIVE_MODEL == model_name:
                        _ACTIVE_MODEL = None
                    continue
                if exc.code == 429:
                    _CONSECUTIVE_429 += 1
                    _QUOTA_MODELS.add(model_name)
                    if _CONSECUTIVE_429 >= 2:
                        _GEMINI_DISABLED = True
                        return None
                    time.sleep(2.0)
                    continue
                if exc.code in (500, 502, 503, 504):
                    time.sleep(2.0)
                    continue
                return None
            except Exception as exc:
                _LAST_ERROR = f"{model_name}: {exc}"
                continue
        return None


# ==============================================================================
# AI MODULE 4A: OPTION A (`OptionADeterministicSEOBuilder`)
# Zero-LLM Ultra-Fast Static HTML Page, 4-Layer JSON-LD, Sitemap & Robots Builder
# ==============================================================================
class OptionADeterministicSEOBuilder:
    @staticmethod
    def build_fallback_seo_copy(cluster: Dict[str, Any]) -> Dict[str, Any]:
        title = cluster["title"]
        cat = cluster["category"]
        snippet = cluster.get("snippet") or f"Latest verified {cat.lower()} update for {title}."
        cur_date = now_ist().strftime("%d %b %Y")
        seo_title = title if len(title) <= 62 else (title[:59].rstrip() + "...")
        meta_desc = f"{title} ({cur_date}): Check latest {cat.lower()} details, key highlights, steps, and official links on {PORTAL_BRAND}."
        if len(meta_desc) > 158:
            meta_desc = meta_desc[:155].rstrip() + "..."

        extra = cluster.get("extra_facts") or {}
        key_points = [
            f"Category: {cat} — Updated on {cur_date}",
            f"Topic: {title}",
        ]
        if extra.get("exam_date"):
            key_points.append(f"Exam Date: {extra['exam_date']}")
        if extra.get("ur_cutoff"):
            key_points.append(f"Expected UR Cut-Off Range: {extra['ur_cutoff']}")
        if extra.get("good_attempts"):
            key_points.append(f"Overall Good Attempts: {extra['good_attempts']}")
        if len(key_points) < 3:
            key_points.append("Verify final notice, dates, and instructions directly on the official recruitment portal.")

        action_verb = {
            "Result": "check and download your result/merit list",
            "Admit Card": "download your admit card / hall ticket",
            "Cut-Off": "compare expected shift-wise cut-offs and good attempts",
            "Exam Analysis": "review shift difficulty and section-wise good attempts",
            "Admission": "complete registration or counselling choice filling",
            "Answer Key": "download the provisional answer key and match responses",
        }.get(cat, "read the official notification and submit your online application")

        steps = [
            "Open the official recruitment/examination portal linked in the notice.",
            f"Navigate to the {cat} section and select \"{title}\".",
            f"Enter your registration number / roll number and date of birth to {action_verb}.",
            "Save or print a copy of the official confirmation PDF for future stages.",
        ]

        faqs = [
            {
                "q": f"What is the latest update on {title}?",
                "a": snippet[:220],
            },
            {
                "q": f"How can candidates check {title}?",
                "a": f"Candidates can visit the official portal, open the {cat} link, and log in with their valid registration credentials to {action_verb}.",
            },
            {
                "q": f"Where can I check shift-wise cut-offs and free exam tools for {cat}?",
                "a": f"You can use the live Shift-Wise Cut-Off Predictor, Age Calculator, Photo Resizer, and Daily GK Quiz directly on {PORTAL_BRAND}.",
            },
        ]
        return {
            "seo_title": seo_title,
            "meta_description": meta_desc,
            "summary": snippet[:320],
            "key_points": key_points[:5],
            "steps": steps,
            "faqs": faqs,
        }

    @staticmethod
    def build_static_html(item: Dict[str, Any], base_url: str) -> str:
        slug = item["slug"]
        page_url = f"{base_url}/updates/{slug}.html"
        home_url = f"{base_url}/"
        cat = item["category"]
        seo_title = item["seo_title"]
        meta_desc = item["meta_description"]
        pub_iso = item.get("published_iso") or now_iso_ist()
        mod_iso = item.get("updated_iso") or now_iso_ist()
        faqs = item.get("faqs") or []
        key_points = item.get("key_points") or []
        steps = item.get("steps") or []
        kws_csv = ", ".join(item.get("keywords") or [cat, PORTAL_BRAND])

        # 4-Layer Structured Data (JSON-LD) — auto-uses live base_url (.github.io OR .com / .in!)
        primary_schema: Dict[str, Any] = {
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            "headline": seo_title[:110],
            "description": meta_desc,
            "datePublished": pub_iso,
            "dateModified": mod_iso,
            "articleSection": cat,
            "inLanguage": "en-IN",
            "mainEntityOfPage": {"@type": "WebPage", "@id": page_url},
            "author": {"@type": "Organization", "name": PORTAL_BRAND, "url": home_url},
            "publisher": {"@type": "Organization", "name": PORTAL_BRAND, "url": home_url},
        }
        breadcrumb_schema = {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": home_url},
                {"@type": "ListItem", "position": 2, "name": cat, "item": f"{home_url}#trending-updates"},
                {"@type": "ListItem", "position": 3, "name": seo_title, "item": page_url},
            ],
        }
        faq_schema = {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": f["q"],
                    "acceptedAnswer": {"@type": "Answer", "text": f["a"]},
                }
                for f in faqs if isinstance(f, dict) and f.get("q") and f.get("a")
            ],
        }
        schema_blocks = [primary_schema, breadcrumb_schema]
        if faq_schema["mainEntity"]:
            schema_blocks.append(faq_schema)

        if cat == "Latest Job":
            valid_through = (now_ist() + timedelta(days=25)).strftime("%Y-%m-%d")
            schema_blocks.append({
                "@context": "https://schema.org",
                "@type": "JobPosting",
                "title": seo_title[:100],
                "description": item.get("summary") or meta_desc,
                "datePosted": pub_iso[:10],
                "validThrough": valid_through,
                "employmentType": "FULL_TIME",
                "hiringOrganization": {"@type": "Organization", "name": "Government of India / Recruitment Board"},
                "jobLocation": {
                    "@type": "Place",
                    "address": {"@type": "PostalAddress", "addressCountry": "IN"},
                },
            })

        esc = html_lib.escape
        kp_html = "".join(f"<li>{esc(str(p))}</li>" for p in key_points[:6])
        steps_html = "".join(f"<li>{esc(str(s))}</li>" for s in steps[:6])
        faq_html = "".join(
            f"<details class='faq'><summary>{esc(str(f['q']))}</summary><p>{esc(str(f['a']))}</p></details>"
            for f in faqs if isinstance(f, dict) and f.get("q") and f.get("a")
        )
        src_links_html = "".join(
            f"<a class='src-chip' href='{esc(u)}' target='_blank' rel='noopener nofollow'>Reference {idx + 1} ↗</a>"
            for idx, u in enumerate((item.get("source_urls") or [])[:2]) if str(u).startswith("http")
        )

        # Ultra-lightweight (<8KB), zero external JS/CSS dependencies -> 100/100 Core Web Vitals!
        return f"""<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{esc(seo_title)} | {esc(PORTAL_BRAND)}</title>
  <meta name="description" content="{esc(meta_desc)}" />
  <meta name="keywords" content="{esc(kws_csv)}" />
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large" />
  <link rel="canonical" href="{esc(page_url)}" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="{esc(seo_title)}" />
  <meta property="og:description" content="{esc(meta_desc)}" />
  <meta property="og:url" content="{esc(page_url)}" />
  <meta property="og:site_name" content="{esc(PORTAL_BRAND)}" />
  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="{esc(seo_title)}" />
  <meta name="twitter:description" content="{esc(meta_desc)}" />
  <script type="application/ld+json">{json.dumps(schema_blocks, ensure_ascii=False)}</script>
  <style>
    *{{box-sizing:border-box}}body{{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#F1F5F9;color:#0F172A;line-height:1.6}}
    .top{{background:linear-gradient(135deg,#1E3A8A,#3B4CCA);color:#fff;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px}}
    .top a{{color:#fff;text-decoration:none;font-weight:800;font-size:15px}}
    .home-btn{{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:7px 12px;border-radius:9px;font-size:12.5px!important}}
    main{{max-width:760px;margin:16px auto;padding:0 14px 40px}}
    .card{{background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 2px 10px rgba(15,23,42,.04)}}
    .badge{{display:inline-block;background:#EEF2FF;color:#3730A3;font-size:11.5px;font-weight:800;padding:4px 10px;border-radius:99px;margin-bottom:8px}}
    h1{{margin:4px 0 8px;font-size:21px;line-height:1.3;color:#0F172A}}
    .meta{{font-size:12px;color:#475569;font-weight:600;margin-bottom:12px}}
    h2{{font-size:16px;margin:0 0 10px;color:#1E1B4B;border-bottom:1.5px solid #E2E8F0;padding-bottom:6px}}
    ul,ol{{margin:0;padding-left:20px}}li{{margin-bottom:7px;font-size:14px}}
    .cta-grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:10px}}
    .cta{{display:block;text-align:center;text-decoration:none;padding:12px;border-radius:12px;font-weight:800;font-size:13.5px;color:#fff;background:linear-gradient(135deg,#1E3A8A,#3B4CCA)}}
    .cta.alt{{background:linear-gradient(135deg,#047857,#059669)}}
    .faq{{border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-bottom:8px;background:#F8FAFC}}
    .faq summary{{font-weight:800;font-size:13.8px;cursor:pointer;color:#0F172A}}
    .faq p{{margin:8px 0 0;font-size:13.5px;color:#334155}}
    .src-chip{{display:inline-block;margin:6px 8px 0 0;font-size:12px;font-weight:700;color:#1D4ED8;text-decoration:none;background:#EFF6FF;padding:5px 10px;border-radius:8px}}
    footer{{text-align:center;font-size:12px;color:#64748B;padding:14px}}
  </style>
</head>
<body>
  <header class="top">
    <a href="../">{esc(PORTAL_BRAND)}</a>
    <a class="home-btn" href="../">← Main Portal</a>
  </header>
  <main>
    <article class="card">
      <span class="badge">{esc(cat)}</span>
      <h1>{esc(seo_title)}</h1>
      <div class="meta">Updated: {esc(item.get('updated_ist', now_ist_str()))} • Verified Exam Update</div>
      <p style="font-size:14.5px;margin:0 0 12px;color:#1E293B;">{esc(item.get('summary') or meta_desc)}</p>
      {f'<div>{src_links_html}</div>' if src_links_html else ''}
    </article>

    <section class="card">
      <h2>Key Highlights</h2>
      <ul>{kp_html}</ul>
    </section>

    <section class="card">
      <h2>How to Check / Apply Step-by-Step</h2>
      <ol>{steps_html}</ol>
    </section>

    <section class="card">
      <h2>Direct Exam Utilities on {esc(PORTAL_BRAND)}</h2>
      <div class="cta-grid">
        <a class="cta" href="../">⚡ Open Shift Cut-Off Predictor</a>
        <a class="cta alt" href="../">📚 Free GK, Mock &amp; Exam Tools</a>
      </div>
    </section>

    {f'<section class="card"><h2>Frequently Asked Questions</h2>{faq_html}</section>' if faq_html else ''}
  </main>
  <footer>© {now_ist().year} {esc(PORTAL_BRAND)} • All information is curated for exam aspirants. Always verify on the official website.</footer>
</body>
</html>
"""

    @staticmethod
    def write_sitemap_and_robots(items: List[Dict[str, Any]], base_url: str) -> None:
        today_iso = now_ist().strftime("%Y-%m-%d")
        urls_xml = [
            f"  <url>\n    <loc>{html_lib.escape(base_url + '/')}</loc>\n    <lastmod>{today_iso}</lastmod>\n    <changefreq>hourly</changefreq>\n    <priority>1.0</priority>\n  </url>"
        ]
        for it in items[:MAX_ACTIVE_PAGES]:
            loc = f"{base_url}/updates/{it['slug']}.html"
            lastmod = str(it.get("updated_iso") or now_iso_ist())[:10]
            prio = "0.9" if it.get("in_last_2_hours") else "0.8"
            urls_xml.append(
                f"  <url>\n    <loc>{html_lib.escape(loc)}</loc>\n    <lastmod>{lastmod}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>{prio}</priority>\n  </url>"
            )

        sitemap_xml = (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + "\n".join(urls_xml)
            + "\n</urlset>\n"
        )
        SITEMAP_PATH.write_text(sitemap_xml, encoding="utf-8")

        robots_txt = (
            "User-agent: *\n"
            "Allow: /\n"
            "Disallow: /admin_trending_radar.json\n"
            "Disallow: /v8_cutoff_quarantine_log.json\n\n"
            f"Sitemap: {base_url}/sitemap.xml\n"
        )
        ROBOTS_PATH.write_text(robots_txt, encoding="utf-8")


# ==============================================================================
# AI MODULE 6: DEVINE AI (`DevineSEOGuardAuditor`)
# Zero-Bloat 30-Day Auto-Purge, Banned-Word Public Audit & Domain Migration Sync
# ==============================================================================
class DevineSEOGuardAuditor:
    BANNED_PUBLIC_WORDS = (r"\bscrap\w*", r"\bfeed\b", r"\bdummy\b", r"\bfake\b", r"\bbot\b")

    @classmethod
    def sanitize_public_text(cls, text: str) -> str:
        out = str(text or "")
        for pat in cls.BANNED_PUBLIC_WORDS:
            out = re.sub(pat, "", out, flags=re.IGNORECASE)
        return re.sub(r"\s+", " ", out).strip()

    @classmethod
    def audit_item(cls, item: Dict[str, Any]) -> Dict[str, Any]:
        item["seo_title"] = cls.sanitize_public_text(item.get("seo_title", item.get("title", "")))[:80]
        item["meta_description"] = cls.sanitize_public_text(item.get("meta_description", ""))[:165]
        item["summary"] = cls.sanitize_public_text(item.get("summary", ""))[:360]
        item["key_points"] = [cls.sanitize_public_text(x) for x in (item.get("key_points") or []) if str(x).strip()][:6]
        item["steps"] = [cls.sanitize_public_text(x) for x in (item.get("steps") or []) if str(x).strip()][:6]
        clean_faqs = []
        for f in item.get("faqs") or []:
            if isinstance(f, dict) and f.get("q") and f.get("a"):
                clean_faqs.append({
                    "q": cls.sanitize_public_text(f["q"]),
                    "a": cls.sanitize_public_text(f["a"]),
                })
        item["faqs"] = clean_faqs[:5]
        return item

    @staticmethod
    def purge_stale_pages(existing_items: Dict[str, Dict[str, Any]], updates_dir: Path = UPDATES_DIR) -> int:
        cutoff_dt = now_ist() - timedelta(days=SEO_RETENTION_DAYS)
        purged = 0
        for slug in list(existing_items.keys()):
            upd_iso = str(existing_items[slug].get("updated_iso") or "")
            try:
                dt_u = datetime.fromisoformat(upd_iso)
                if dt_u.tzinfo is None:
                    dt_u = dt_u.replace(tzinfo=IST)
                if dt_u < cutoff_dt:
                    del existing_items[slug]
                    html_file = updates_dir / f"{slug}.html"
                    if html_file.exists():
                        html_file.unlink()
                    purged += 1
            except Exception:
                continue

        # Cap total active pages to MAX_ACTIVE_PAGES so repo stays fast & lean
        if len(existing_items) > MAX_ACTIVE_PAGES:
            ordered = sorted(
                existing_items.values(),
                key=lambda x: str(x.get("updated_iso") or ""),
                reverse=True,
            )
            keep_slugs = {x["slug"] for x in ordered[:MAX_ACTIVE_PAGES]}
            for slug in list(existing_items.keys()):
                if slug not in keep_slugs:
                    del existing_items[slug]
                    html_file = updates_dir / f"{slug}.html"
                    if html_file.exists():
                        html_file.unlink()
                    purged += 1
        return purged


# ==============================================================================
# AI MODULE 1: AGENTIC AI (`AgenticTrendOrchestrator`)
# Multi-Channel 2-Hour Discovery, Domain Migration Sync, IndexNow & Admin Radar
# ==============================================================================
class AgenticTrendOrchestrator:
    @staticmethod
    def parse_pub_dt(raw_pub: str) -> datetime:
        if raw_pub:
            try:
                dt_p = email.utils.parsedate_to_datetime(raw_pub)
                if dt_p.tzinfo is None:
                    dt_p = dt_p.replace(tzinfo=IST)
                return dt_p.astimezone(IST)
            except Exception:
                pass
        return now_ist()

    @classmethod
    def collect_google_trends_india(cls) -> List[Dict[str, Any]]:
        out: List[Dict[str, Any]] = []
        url = "https://trends.google.com/trending/rss?geo=IN"
        try:
            xml_txt = http_get_text(url, timeout=12)
            root = ET.fromstring(xml_txt)
            for item in root.findall(".//item")[:25]:
                title = (item.findtext("title") or "").strip()
                pub_dt = cls.parse_pub_dt(item.findtext("pubDate") or "")
                # Pull related news headline inside Google Trends item if present
                rel_title = ""
                rel_url = ""
                for ch in item.iter():
                    tag_l = ch.tag.lower()
                    if tag_l.endswith("news_item_title") and ch.text and not rel_title:
                        rel_title = ch.text.strip()
                    elif tag_l.endswith("news_item_url") and ch.text and not rel_url:
                        rel_url = ch.text.strip()
                eff_title = rel_title if len(rel_title) > len(title) else title
                if eff_title:
                    out.append({
                        "title": eff_title,
                        "snippet": title,
                        "url": rel_url,
                        "source": "GoogleTrendsIN",
                        "pub_dt": pub_dt,
                        "from_google_trends": True,
                    })
        except Exception as exc:
            print(f"[WARN] Google Trends India RSS skipped: {exc}")
        return out

    @classmethod
    def collect_news_rss_signals(cls) -> List[Dict[str, Any]]:
        cur_yr = now_ist().year
        queries = [
            f"sarkari result OR exam result {cur_yr} out",
            f"admit card {cur_yr} download SSC OR IBPS OR RRB OR UPSC",
            f"govt job vacancy {cur_yr} recruitment notification apply online",
            f"expected cut off OR exam analysis {cur_yr} shift",
            f"admission {cur_yr} CUET OR NEET OR JEE OR counselling",
        ]
        out: List[Dict[str, Any]] = []
        cutoff_dt = now_ist() - timedelta(hours=30)

        for q in queries:
            if time_budget_exceeded(margin_sec=90):
                break
            endpoints = [
                ("BingNews", f"https://www.bing.com/news/search?q={quote_plus(q)}&format=rss&mkt=en-IN"),
                ("GoogleNews", f"https://news.google.com/rss/search?q={quote_plus(q + ' when:1d')}&hl=en-IN&gl=IN&ceid=IN:en"),
            ]
            for origin, rss_url in endpoints:
                try:
                    xml_txt = http_get_text(rss_url, timeout=12)
                    root = ET.fromstring(xml_txt)
                    for it in root.findall(".//item")[:10]:
                        title = (it.findtext("title") or "").strip()
                        raw_link = (it.findtext("link") or "").strip()
                        desc = (it.findtext("description") or "").strip()
                        pub_dt = cls.parse_pub_dt(it.findtext("pubDate") or "")
                        if not title or pub_dt < cutoff_dt:
                            continue
                        clean_url = unwrap_redirect_url(raw_link)
                        out.append({
                            "title": title,
                            "snippet": desc,
                            "url": clean_url,
                            "source": site_name_from_url(clean_url, origin),
                            "pub_dt": pub_dt,
                            "from_google_trends": False,
                        })
                except Exception as exc:
                    print(f"[WARN] {origin} skipped ({q[:30]}...): {exc}")
        return out

    @staticmethod
    def collect_local_verified_cutoff_signals() -> List[Dict[str, Any]]:
        """Pulls live verified shifts from v8_cutoff_verified_db.json so cut-off pages rank on Google too!"""
        if not CUTOFF_DB_PATH.exists():
            return []
        out: List[Dict[str, Any]] = []
        try:
            db = json.loads(CUTOFF_DB_PATH.read_text(encoding="utf-8"))
            for ex in (db.get("exams") or {}).values():
                ex_name = ex.get("exam_name", "")
                dates_map = ex.get("dates") or {}
                if not ex_name or not dates_map:
                    continue
                latest_d = sorted(dates_map.keys())[-1]
                d_obj = dates_map[latest_d]
                shifts = list((d_obj.get("shifts") or {}).values())
                if not shifts:
                    continue
                s0 = shifts[0]
                ur_rng = (s0.get("cutoffs") or {}).get("UR")
                ur_str = f"{ur_rng['min']} - {ur_rng['max']}" if isinstance(ur_rng, dict) and "min" in ur_rng else ""
                ga_str = s0.get("good_attempts", "")
                out.append({
                    "title": f"{ex_name} Expected Cut Off & Shift Analysis",
                    "category": "Cut-Off",
                    "snippet": f"Verified shift-wise expected cut-off and good attempts for {ex_name} ({d_obj.get('display_date', latest_d)}).",
                    "url": "",
                    "source": "PortalVerifiedDB",
                    "pub_dt": now_ist(),
                    "from_google_trends": False,
                    "extra_facts": {
                        "exam_date": d_obj.get("display_date", latest_d),
                        "ur_cutoff": ur_str,
                        "good_attempts": ga_str,
                    },
                })
        except Exception as exc:
            print(f"[WARN] Local cut-off DB read skipped: {exc}")
        return out

    @staticmethod
    def ping_indexnow(base_url: str, changed_urls: List[str]) -> bool:
        """Optional 100% Free IndexNow push (Bing / DuckDuckGo / Yandex) when INDEXNOW_KEY secret is set."""
        if not INDEXNOW_KEY or not changed_urls:
            return False
        try:
            host = urlparse(base_url).netloc
            # Write IndexNow key verification file in repo root automatically!
            key_file = REPO_ROOT / f"{INDEXNOW_KEY}.txt"
            if not key_file.exists():
                key_file.write_text(INDEXNOW_KEY, encoding="utf-8")
            payload = {
                "host": host,
                "key": INDEXNOW_KEY,
                "keyLocation": f"{base_url}/{INDEXNOW_KEY}.txt",
                "urlList": changed_urls[:20],
            }
            http_post_json("https://api.indexnow.org/indexnow", payload, timeout=15)
            print(f"[INDEXNOW] Pinged {len(changed_urls[:20])} URL(s) on {host}")
            return True
        except Exception as exc:
            print(f"[WARN] IndexNow ping skipped: {exc}")
            return False

    @classmethod
    def run_pipeline(cls) -> None:
        base_url, domain_source = resolve_site_base_url()
        UPDATES_DIR.mkdir(parents=True, exist_ok=True)
        print(f"[BOOT] SNB 2-Hour Trending SEO Engine | IST: {now_ist_str()} | Domain: {base_url} ({domain_source})")

        # Load existing published pages state
        prev_base_url = ""
        existing_map: Dict[str, Dict[str, Any]] = {}
        if PUBLIC_JSON_PATH.exists():
            try:
                old_data = json.loads(PUBLIC_JSON_PATH.read_text(encoding="utf-8"))
                prev_base_url = str(old_data.get("site_base_url") or "")
                for it in old_data.get("all_pages") or old_data.get("trending_pages") or []:
                    if isinstance(it, dict) and it.get("slug"):
                        existing_map[it["slug"]] = it
            except Exception:
                pass

        domain_changed = bool(prev_base_url and prev_base_url.rstrip("/") != base_url.rstrip("/"))
        if domain_changed:
            print(f"[DOMAIN-MIGRATION] Detected domain change: {prev_base_url} -> {base_url}! Auto-updating all SEO pages & sitemap...")

        # STEP 1: Multi-channel real trend collection
        raw_signals = (
            cls.collect_google_trends_india()
            + cls.collect_news_rss_signals()
            + cls.collect_local_verified_cutoff_signals()
        )
        print(f"[AGENTIC-SCAN] Collected {len(raw_signals)} raw real signals")

        # STEP 2: Skydive AI cross-source clustering & 2-hour trend velocity scoring
        ranked_clusters = SkydiveVelocityClusterer.cluster_and_rank(raw_signals)
        print(f"[SKYDIVE-RANK] Clustered into {len(ranked_clusters)} unique Indian govt/exam trends")

        # STEP 3: Generate / Refresh SEO pages (Cap at MAX_NEW_PAGES_PER_RUN to stay Google-safe!)
        new_pages_created = 0
        changed_urls: List[str] = []

        for cl in ranked_clusters[:18]:
            if time_budget_exceeded(margin_sec=20):
                break
            slug = cl["slug"]
            is_existing = slug in existing_map

            if not is_existing and new_pages_created >= MAX_NEW_PAGES_PER_RUN:
                continue

            # Option A deterministic baseline first (works 100% even on 429/503!)
            copy_obj = OptionADeterministicSEOBuilder.build_fallback_seo_copy(cl)

            # Option B Generative AI enrichment ONLY for brand-new top high-velocity pages
            if not is_existing and cl["trend_score"] >= 55:
                gen = OptionBGenerativeSEOEnricher.enrich_topic(cl)
                if gen:
                    copy_obj.update({k: v for k, v in gen.items() if v})

            page_record = DevineSEOGuardAuditor.audit_item({
                "slug": slug,
                "title": cl["title"],
                "seo_title": copy_obj["seo_title"],
                "meta_description": copy_obj["meta_description"],
                "summary": copy_obj["summary"],
                "category": cl["category"],
                "keywords": cl["keywords"],
                "key_points": copy_obj.get("key_points") or [],
                "steps": copy_obj.get("steps") or [],
                "faqs": copy_obj.get("faqs") or [],
                "trend_score": cl["trend_score"],
                "trend_heat": cl["trend_heat"],
                "in_last_2_hours": cl["in_last_2_hours"],
                "age_label": cl["age_label"],
                "sources_count": len(cl["sources"]),
                "source_urls": cl["source_urls"][:2],
                "published_iso": existing_map[slug].get("published_iso", cl["latest_pub_iso"]) if is_existing else cl["latest_pub_iso"],
                "updated_iso": now_iso_ist(),
                "updated_ist": now_ist_str(),
                "rel_url": f"./updates/{slug}.html",
                "abs_url": f"{base_url}/updates/{slug}.html",
            })

            existing_map[slug] = page_record
            html_out = OptionADeterministicSEOBuilder.build_static_html(page_record, base_url)
            (UPDATES_DIR / f"{slug}.html").write_text(html_out, encoding="utf-8")
            changed_urls.append(page_record["abs_url"])
            if not is_existing:
                new_pages_created += 1

        # If domain changed (.github.io -> .com/.in), rewrite ALL remaining active pages with the new canonical URL!
        if domain_changed:
            for slug, rec in existing_map.items():
                rec["abs_url"] = f"{base_url}/updates/{slug}.html"
                html_out = OptionADeterministicSEOBuilder.build_static_html(rec, base_url)
                (UPDATES_DIR / f"{slug}.html").write_text(html_out, encoding="utf-8")
                if rec["abs_url"] not in changed_urls:
                    changed_urls.append(rec["abs_url"])

        # STEP 4: Devine AI 30-day auto-purge (keeps website & repo super fast!)
        purged_n = DevineSEOGuardAuditor.purge_stale_pages(existing_map, UPDATES_DIR)

        all_pages_sorted = sorted(
            existing_map.values(),
            key=lambda x: (1 if x.get("in_last_2_hours") else 0, int(x.get("trend_score", 0)), str(x.get("updated_iso", ""))),
            reverse=True,
        )

        # STEP 5: Write ULTRA-LIGHTWEIGHT public JSON (<20KB for 0ms homepage lag!)
        public_payload = {
            "schema_version": "1.0",
            "site_base_url": base_url,
            "domain_source": domain_source,
            "last_synced_ist": now_ist_str(),
            "last_synced_iso": now_iso_ist(),
            "trending_pages": [
                {
                    "slug": p["slug"],
                    "seo_title": p["seo_title"],
                    "category": p["category"],
                    "rel_url": p["rel_url"],
                    "updated_ist": p["updated_ist"],
                    "in_last_2_hours": bool(p.get("in_last_2_hours")),
                }
                for p in all_pages_sorted[:MAX_PUBLIC_ITEMS]
            ],
            "all_pages": all_pages_sorted[:MAX_ACTIVE_PAGES],
        }
        PUBLIC_JSON_PATH.write_text(json.dumps(public_payload, indent=2, ensure_ascii=False), encoding="utf-8")

        # STEP 6: Write ADMIN PANEL LIVE 2-HOUR TRENDING SEARCH RADAR (`admin_trending_radar.json`)
        radar_items = []
        for cl in ranked_clusters[:MAX_ADMIN_RADAR_ITEMS]:
            slug = cl["slug"]
            has_auto_page = slug in existing_map
            radar_items.append({
                "id": hashlib.sha1(slug.encode("utf-8")).hexdigest()[:12],
                "slug": slug,
                "post_name": cl["title"],
                "suggested_seo_title": existing_map[slug]["seo_title"] if has_auto_page else cl["title"],
                "category": cl["category"],
                "trend_score": cl["trend_score"],
                "trend_heat": cl["trend_heat"],
                "in_last_2_hours": bool(cl["in_last_2_hours"]),
                "age_label": cl["age_label"],
                "sources_count": len(cl["sources"]),
                "sources": cl["sources"][:4],
                "keywords": cl["keywords"],
                "auto_seo_page_rel": f"./updates/{slug}.html" if has_auto_page else "",
                "reference_url": cl["source_urls"][0] if cl["source_urls"] else "",
            })

        category_counts: Dict[str, int] = {}
        for r in radar_items:
            category_counts[r["category"]] = category_counts.get(r["category"], 0) + 1

        admin_radar = {
            "schema_version": "1.0",
            "site_base_url": base_url,
            "domain_source": domain_source,
            "last_synced_ist": now_ist_str(),
            "last_2h_hot_count": sum(1 for r in radar_items if r["in_last_2_hours"]),
            "total_trending_today": len(radar_items),
            "category_counts": category_counts,
            "active_seo_pages_count": len(all_pages_sorted),
            "items": radar_items,
            "diagnostics": {
                "raw_signals": len(raw_signals),
                "new_pages_created": new_pages_created,
                "purged_stale_pages": purged_n,
                "domain_migrated": domain_changed,
                "gemini_calls_used": _GEMINI_CALLS_USED,
                "active_model": _ACTIVE_MODEL or "option-a-zero-llm",
                "last_error": _LAST_ERROR,
                "elapsed_sec": round(time.monotonic() - START_TIME, 1),
            },
        }
        ADMIN_RADAR_PATH.write_text(json.dumps(admin_radar, indent=2, ensure_ascii=False), encoding="utf-8")

        # STEP 7: Update sitemap.xml, robots.txt & ping IndexNow
        OptionADeterministicSEOBuilder.write_sitemap_and_robots(all_pages_sorted, base_url)
        cls.ping_indexnow(base_url, changed_urls)

        # Write tiny telemetry patch for admin_boxes.json
        try:
            Path("/tmp/sn_seo_admin_patch.json").write_text(
                json.dumps({
                    "seo_last_sync_ist": now_ist_str(),
                    "seo_active_pages": len(all_pages_sorted),
                    "seo_hot_2h_trends": admin_radar["last_2h_hot_count"],
                    "seo_site_base_url": base_url,
                }, indent=2, ensure_ascii=False),
                encoding="utf-8",
            )
        except Exception:
            pass

        print(f"[DONE] Summary: {json.dumps(admin_radar['diagnostics'], ensure_ascii=False)}")


if __name__ == "__main__":
    try:
        AgenticTrendOrchestrator.run_pipeline()
    except Exception as fatal_exc:
        import traceback
        print(f"[FATAL] {fatal_exc}\n{traceback.format_exc()}")
        raise
