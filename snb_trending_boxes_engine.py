#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Live Trending Form Boxes Multi-AI Controller (v1.1)
===========================================================================
Runs every 3 hours via GitHub Actions (or instantly when Admin updates box count).
Multi-AI Pipeline:
  1. Skydive AI  : Strict Live-Status, 6-Category & Current IST Date Gate
  2. Agentic AI  : Live Signal Harvester (today_trending_2day.json + Google Trends IN RSS)
  3. Narrow AI   : Real-Time Deterministic Trending Scorer (freshness, closing-soon,
                   today-last-date, vacancy volume, rushScore, high-demand exams)
  4. LLM Engine  : Gemini Multi-Key Failover Ranker (strictly restricted to live IDs)
  5. Devine AI   : Final Zero-Hallucination Audit Gate (100% live posts from website index,
                   zero duplicates, exact box_count with 6-category balance)
"""

import datetime
import json
import os
import re
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
CONFIG_PATH = REPO_ROOT / "snb_trending_boxes_config.json"
OUTPUT_PATH = REPO_ROOT / "snb_trending_boxes_live.json"

JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
PART1_PATH = REPO_ROOT / "jobs_part1_latest.json"
PART2_PATH = REPO_ROOT / "jobs_part2_results_admit.json"
PART3_PATH = REPO_ROOT / "jobs_part3_keys_syl_adm.json"
DATES_MAP_PATH = REPO_ROOT / "jobs_dates.json"
TODAY_TRENDING_PATH = REPO_ROOT / "today_trending_2day.json"

IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
LIVE_STATUSES = {"live", "published", "active", "approved"}
SIX_CATEGORIES = [
    "latest_jobs",
    "results",
    "admit_cards",
    "answer_keys",
    "syllabus",
    "admissions",
]

CATEGORY_LABELS = {
    "latest_jobs": "Latest Jobs",
    "results": "Results",
    "admit_cards": "Admit Cards",
    "answer_keys": "Answer Keys",
    "syllabus": "Syllabus",
    "admissions": "Admissions",
}

HIGH_DEMAND_EXAM_RX = re.compile(
    r"\b(upsc|ssc|cgl|chsl|mts|gd|ibps|sbi|rrb|ntpc|alp|group\s*d|rpf|rbi|nabard|"
    r"lic|niacl|ctet|tet|neet|jee|cuet|gate|cat|nda|cds|afcat|agniveer|bsf|crpf|"
    r"cisf|itbp|police|constable|si|daroga|patwari|talathi|kotwal|lekhpal|vdo|"
    r"mpsc|uppsc|bpsc|rpsc|mppsc|hpsc|ukpsc|jpsc|wbpsc|tnpsc|kpsc|dsssb|kvs|nvs|"
    r"npcil|isro|drdo|barc|bhel|ongc|gail|hal|bel|aiims|esic|epfo|fci|india\s*post|gds)\b",
    re.IGNORECASE,
)

GEMINI_KEYS = [
    k for k in [
        (os.environ.get("GEMINI_API_KEY") or "").strip(),
        (os.environ.get("GEMINI_API_KEY_BACKUP") or "").strip(),
        (os.environ.get("SEO_GEMINI_API_KEY") or "").strip(),
        (os.environ.get("KBT_GEMINI_API_KEY") or "").strip(),
        (os.environ.get("CUTOFF_GEMINI_API_KEY") or "").strip(),
    ] if k
]
PREFERRED_MODEL = (os.environ.get("GEMINI_MODEL") or "").strip()
FALLBACK_MODELS = [
    m for m in [
        PREFERRED_MODEL,
        "gemini-2.5-flash-lite",
        "gemini-2.5-flash",
        "gemini-flash-lite-latest",
        "gemini-flash-latest",
    ] if m
]


def now_ist() -> datetime.datetime:
    return datetime.datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%Y-%m-%d %H:%M:%S IST")


def load_json_safe(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def atomic_write_json(path: Path, obj: Any, compact: bool = False) -> None:
    txt = (
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(obj, ensure_ascii=False, indent=2)
    )
    json.loads(txt)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(txt, encoding="utf-8")
    os.replace(tmp, path)


def norm_text(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower()).strip()


def norm_tokens(s: str) -> Set[str]:
    stop = {
        "online", "form", "recruitment", "vacancy", "exam", "apply", "download",
        "check", "latest", "govt", "jobs", "notification", "2025", "2026", "2027",
    }
    return {t for t in norm_text(s).split() if len(t) >= 2 and t not in stop}


def parse_iso_date(val: Any) -> Optional[datetime.date]:
    s = str(val or "").strip()
    if not s:
        return None
    m = re.search(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if m:
        try:
            return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        except ValueError:
            return None
    m2 = re.search(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})", s)
    if m2:
        try:
            return datetime.date(int(m2.group(3)), int(m2.group(2)), int(m2.group(1)))
        except ValueError:
            return None
    return None


def parse_post_timestamp(post: Dict[str, Any]) -> float:
    ts = post.get("post_timestamp")
    if isinstance(ts, (int, float)) and ts > 1_600_000_000:
        return float(ts)
    for k in ("updatedAt", "datePostedIso", "releaseDate", "notificationDate"):
        v = str(post.get(k) or "").strip()
        if not v:
            continue
        try:
            dt = datetime.datetime.fromisoformat(v.replace("Z", "+00:00"))
            return dt.timestamp()
        except Exception:
            d = parse_iso_date(v)
            if d:
                return datetime.datetime(d.year, d.month, d.day, tzinfo=IST).timestamp()
    return 0.0


def parse_vacancy_num(post: Dict[str, Any]) -> int:
    v = post.get("vacancy_number")
    if isinstance(v, (int, float)) and v > 0:
        return int(v)
    s = str(post.get("total_vacancy") or post.get("vacancies") or "")
    nums = re.findall(r"\d+", s.replace(",", ""))
    return int(nums[0]) if nums else 0


def load_config() -> Dict[str, Any]:
    cfg = load_json_safe(CONFIG_PATH, {})
    if not isinstance(cfg, dict):
        cfg = {}
    env_override = (os.environ.get("SNB_BOX_COUNT_OVERRIDE") or "").strip()
    raw_count = env_override if env_override.isdigit() else cfg.get("box_count", cfg.get("default_box_count", 6))
    try:
        box_count = int(raw_count)
    except Exception:
        box_count = 6
    box_count = max(1, min(12, box_count))
    return {
        "default_box_count": 6,
        "box_count": box_count,
        "refresh_interval_hours": int(cfg.get("refresh_interval_hours", 3) or 3),
        "balance_all_6_categories": bool(cfg.get("balance_all_6_categories", True)),
        "updated_by": str(cfg.get("updated_by") or "default"),
        "updated_at_ist": str(cfg.get("updated_at_ist") or now_ist_str()),
    }


def load_all_live_posts() -> List[Dict[str, Any]]:
    raw_posts: List[Dict[str, Any]] = []
    for path in (JOBS_DB_PATH, PART1_PATH, PART2_PATH, PART3_PATH):
        doc = load_json_safe(path)
        if isinstance(doc, list):
            raw_posts.extend([x for x in doc if isinstance(x, dict)])
        elif isinstance(doc, dict):
            arr = doc.get("jobs") or doc.get("posts") or doc.get("items")
            if isinstance(arr, list):
                raw_posts.extend([x for x in arr if isinstance(x, dict)])

    dates_doc = load_json_safe(DATES_MAP_PATH, {})
    dates_items = dates_doc.get("items", {}) if isinstance(dates_doc, dict) else {}

    seen: Dict[str, Dict[str, Any]] = {}
    for p in raw_posts:
        pid = str(p.get("id") or "").strip()
        title = str(p.get("title") or "").strip()
        if not pid or not title or pid in seen:
            continue
        merged = dict(p)
        if pid in dates_items and isinstance(dates_items[pid], dict):
            for dk, dv in dates_items[pid].items():
                if dv and not merged.get(dk):
                    merged[dk] = dv
        seen[pid] = merged
    return list(seen.values())


def normalize_category(post: Dict[str, Any]) -> str:
    c = str(post.get("category") or "").strip().lower().replace("-", "_").replace(" ", "_")
    mapping = {
        "latest_job": "latest_jobs",
        "latest_jobs": "latest_jobs",
        "jobs": "latest_jobs",
        "result": "results",
        "results": "results",
        "admit_card": "admit_cards",
        "admit_cards": "admit_cards",
        "answer_key": "answer_keys",
        "answer_keys": "answer_keys",
        "syllabus": "syllabus",
        "admission": "admissions",
        "admissions": "admissions",
    }
    if c in mapping:
        return mapping[c]
    t = str(post.get("title") or "").lower()
    if "admit card" in t or "hall ticket" in t or "call letter" in t:
        return "admit_cards"
    if "result" in t or "merit list" in t or "score card" in t:
        return "results"
    if "answer key" in t or "response sheet" in t:
        return "answer_keys"
    if "syllabus" in t or "exam pattern" in t:
        return "syllabus"
    if "admission" in t or "counselling" in t or "counseling" in t or "entrance" in t:
        return "admissions"
    return "latest_jobs"


def skydive_ai_filter(posts: List[Dict[str, Any]], today: datetime.date) -> List[Dict[str, Any]]:
    valid: List[Dict[str, Any]] = []
    for p in posts:
        st = str(p.get("status") or p.get("state") or "").strip().lower()
        is_live = (st in LIVE_STATUSES) or (p.get("published") is True)
        if not is_live:
            continue

        cat = normalize_category(p)
        if cat not in SIX_CATEGORIES:
            continue

        last_d = parse_iso_date(p.get("last_date_iso") or p.get("lastDate"))
        is_expired = bool(p.get("isExpired"))
        if last_d and last_d < today and cat in ("latest_jobs", "admissions"):
            is_expired = True
        if is_expired and not p.get("isExtended") and cat in ("latest_jobs", "admissions"):
            continue

        item = dict(p)
        item["_cat"] = cat
        item["_last_date_obj"] = last_d
        item["_ts"] = parse_post_timestamp(p)
        item["_vac"] = parse_vacancy_num(p)
        valid.append(item)
    return valid


def agentic_fetch_live_signals() -> Tuple[List[str], List[str]]:
    local_signals: List[str] = []
    web_signals: List[str] = []

    tr_doc = load_json_safe(TODAY_TRENDING_PATH)
    if isinstance(tr_doc, dict):
        for key in ("items", "trends", "posts", "data"):
            arr = tr_doc.get(key)
            if isinstance(arr, list):
                for x in arr:
                    if isinstance(x, dict) and x.get("title"):
                        local_signals.append(str(x["title"]).strip())
                    elif isinstance(x, str) and x.strip():
                        local_signals.append(x.strip())
    elif isinstance(tr_doc, list):
        for x in tr_doc:
            if isinstance(x, dict) and x.get("title"):
                local_signals.append(str(x["title"]).strip())

    try:
        r = requests.get(
            "https://trends.google.com/trending/rss?geo=IN",
            headers={"User-Agent": "Mozilla/5.0"},
            timeout=8,
        )
        if r.status_code == 200 and r.text:
            root = ET.fromstring(r.text)
            for title_el in root.findall(".//item/title"):
                if title_el.text and title_el.text.strip():
                    web_signals.append(title_el.text.strip())
    except Exception:
        pass

    return local_signals[:120], web_signals[:60]


def narrow_ai_score(
    posts: List[Dict[str, Any]],
    today: datetime.date,
    now_ts: float,
    local_signals: List[str],
    web_signals: List[str],
) -> List[Dict[str, Any]]:
    local_tok_sets = [norm_tokens(s) for s in local_signals if s]
    web_tok_sets = [norm_tokens(s) for s in web_signals if s]

    scored: List[Dict[str, Any]] = []
    for p in posts:
        score = 0.0
        reasons: List[str] = []
        title = str(p.get("title") or "")
        dept = str(p.get("dept") or "")
        ptoks = norm_tokens(f"{title} {dept}")

        age_hours = max(0.0, (now_ts - p["_ts"]) / 3600.0) if p["_ts"] > 0 else 9999.0
        if age_hours <= 6:
            score += 38.0
            reasons.append("Fresh <6h")
        elif age_hours <= 24:
            score += 32.0
            reasons.append("Published Today")
        elif age_hours <= 72:
            score += 24.0
            reasons.append("Hot <3d")
        elif age_hours <= 168:
            score += 16.0
        elif age_hours <= 360:
            score += 9.0
        else:
            score += 3.0

        last_d: Optional[datetime.date] = p["_last_date_obj"]
        if p.get("isTodayLastDate") or (last_d and last_d == today):
            score += 26.0
            reasons.append("Last Date Today")
        elif last_d:
            days_left = (last_d - today).days
            if 1 <= days_left <= 3:
                score += 21.0
                reasons.append(f"Closing in {days_left}d")
            elif 4 <= days_left <= 7:
                score += 15.0
                reasons.append("Closing Soon")
            elif 8 <= days_left <= 20:
                score += 8.0
        elif p.get("isClosingNear7Days"):
            score += 14.0
            reasons.append("Closing Soon")

        if p.get("isExtended"):
            score += 6.0
            reasons.append("Date Extended")

        vac = p["_vac"]
        if vac >= 10000:
            score += 14.0
            reasons.append(f"{vac:,} Posts")
        elif vac >= 2000:
            score += 10.0
        elif vac >= 500:
            score += 6.0
        elif vac > 0:
            score += 3.0

        rush = p.get("rushScore")
        if isinstance(rush, (int, float)) and rush > 0:
            score += min(10.0, float(rush) / 10.0)

        if HIGH_DEMAND_EXAM_RX.search(f"{title} {dept}"):
            score += 12.0
            reasons.append("High-Demand Exam")

        if any(len(ptoks & st) >= 2 for st in local_tok_sets if st):
            score += 15.0
            reasons.append("2-Day Trend Match")
        if any(len(ptoks & st) >= 2 for st in web_tok_sets if st):
            score += 7.0
            reasons.append("India Search Spike")

        if p.get("isVerified"):
            score += 4.0
        q = p.get("qualityScore")
        if isinstance(q, (int, float)) and q >= 90:
            score += 2.0

        rec = dict(p)
        rec["_narrow_score"] = round(score, 2)
        rec["_reasons"] = reasons[:3]
        scored.append(rec)

    scored.sort(key=lambda x: (x["_narrow_score"], x["_ts"]), reverse=True)
    return scored


def llm_rerank_live_candidates(
    candidates: List[Dict[str, Any]],
    target_count: int,
    balance_categories: bool,
    web_signals: List[str],
) -> Tuple[Optional[List[str]], str]:
    if not GEMINI_KEYS or not candidates:
        return None, "Deterministic-Fallback (No API Key)"

    compact_pool = [
        {
            "id": c["id"],
            "title": str(c.get("title") or "")[:95],
            "category": c["_cat"],
            "lastDate": str(c.get("lastDate") or c.get("last_date_iso") or ""),
            "vacancy": str(c.get("total_vacancy") or ""),
            "base_score": c["_narrow_score"],
            "signals": c["_reasons"],
        }
        for c in candidates[:36]
    ]

    prompt = (
        f"Current IST Date & Time: {now_ist_str()}.\n"
        f"Select the TOP {target_count} most trending LIVE Indian government exam posts right now STRICTLY from the JSON list below.\n"
        f"Rules:\n"
        f"1. ONLY return IDs present verbatim in the provided list. NEVER invent any ID.\n"
        f"2. Prioritize urgent last-date forms, freshly released results/admit cards/answer keys, mega vacancies, and national/state exams.\n"
        + (
            "3. Try to include at least 1 top post from each available category among latest_jobs, results, admit_cards, answer_keys, syllabus, admissions.\n"
            if (balance_categories and target_count >= 6)
            else "3. Pick the strongest trending live posts across all categories with zero duplicates.\n"
        )
        + f"Live India Search Signals: {json.dumps(web_signals[:15], ensure_ascii=False)}\n"
        + f"Live Website Candidates: {json.dumps(compact_pool, ensure_ascii=False)}\n"
        + 'Return STRICT JSON ONLY: {"ranked_ids": ["id1", "id2", ...]}'
    )

    for api_key in GEMINI_KEYS:
        for model in FALLBACK_MODELS:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            try:
                r = requests.post(
                    url,
                    headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
                    },
                    timeout=25,
                )
                if r.status_code != 200:
                    continue
                txt = (
                    r.json()
                    .get("candidates", [{}])[0]
                    .get("content", {})
                    .get("parts", [{}])[0]
                    .get("text", "")
                )
                txt = re.sub(r"```(?:json)?|```", "", txt).strip()
                m = re.search(r"\{[\s\S]*\}", txt)
                if m:
                    txt = m.group(0)
                parsed = json.loads(txt)
                ids = parsed.get("ranked_ids")
                if isinstance(ids, list) and ids:
                    return [str(x).strip() for x in ids if str(x).strip()], f"Gemini:{model}"
            except Exception:
                continue

    return None, "Deterministic-Fallback (LLM Quota/Timeout)"


def build_box_payload(post: Dict[str, Any], rank: int) -> Dict[str, Any]:
    cat = post["_cat"]
    badge = "TRENDING"
    if post.get("isTodayLastDate"):
        badge = "LAST DATE TODAY"
    elif post.get("isClosingNear7Days"):
        badge = "CLOSING SOON"
    elif cat == "results":
        badge = "RESULT OUT"
    elif cat == "admit_cards":
        badge = "ADMIT CARD"
    elif cat == "answer_keys":
        badge = "ANSWER KEY"
    elif cat == "admissions":
        badge = "ADMISSION"
    elif cat == "syllabus":
        badge = "SYLLABUS"

    return {
        "rank": rank,
        "id": str(post["id"]),
        "title": str(post["title"]).strip(),
        "dept": str(post.get("dept") or "").strip(),
        "category": cat,
        "category_label": CATEGORY_LABELS.get(cat, "Latest Jobs"),
        "badge": badge,
        "lastDate": str(post.get("lastDate") or post.get("last_date_iso") or "").strip(),
        "total_vacancy": str(post.get("total_vacancy") or "").strip(),
        "link": str(post.get("link") or "").strip(),
        "trend_score": post["_narrow_score"],
        "signals": post.get("_reasons", []),
        "status": "live",
    }


def devine_ai_select_and_audit(
    scored_live: List[Dict[str, Any]],
    llm_ids: Optional[List[str]],
    box_count: int,
    balance_categories: bool,
) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    by_id = {str(p["id"]): p for p in scored_live}
    ordered: List[Dict[str, Any]] = []
    used: Set[str] = set()

    if llm_ids:
        for pid in llm_ids:
            if pid in by_id and pid not in used:
                ordered.append(by_id[pid])
                used.add(pid)

    for p in scored_live:
        pid = str(p["id"])
        if pid not in used:
            ordered.append(p)
            used.add(pid)

    final_pool: List[Dict[str, Any]] = []
    pool_used: Set[str] = set()

    if balance_categories and box_count >= 6:
        for cat in SIX_CATEGORIES:
            for p in ordered:
                if p["_cat"] == cat and str(p["id"]) not in pool_used:
                    final_pool.append(p)
                    pool_used.add(str(p["id"]))
                    break

    pool_target = max(12, box_count)
    for p in ordered:
        if len(final_pool) >= pool_target:
            break
        pid = str(p["id"])
        if pid not in pool_used:
            final_pool.append(p)
            pool_used.add(pid)

    verified_pool: List[Dict[str, Any]] = []
    seen_titles: Set[str] = set()
    for p in final_pool:
        tnorm = norm_text(p.get("title", ""))
        if not tnorm or tnorm in seen_titles:
            continue
        seen_titles.add(tnorm)
        verified_pool.append(build_box_payload(p, len(verified_pool) + 1))

    return verified_pool[:box_count], verified_pool[:12]


def main() -> int:
    t0 = time.time()
    cfg = load_config()
    today = now_ist().date()
    now_ts = time.time()

    all_posts = load_all_live_posts()
    live_posts = skydive_ai_filter(all_posts, today)
    local_signals, web_signals = agentic_fetch_live_signals()
    scored = narrow_ai_score(live_posts, today, now_ts, local_signals, web_signals)

    llm_shortlist: List[Dict[str, Any]] = []
    seen_s: Set[str] = set()
    for cat in SIX_CATEGORIES:
        for p in [x for x in scored if x["_cat"] == cat][:5]:
            if str(p["id"]) not in seen_s:
                llm_shortlist.append(p)
                seen_s.add(str(p["id"]))
    for p in scored[:20]:
        if str(p["id"]) not in seen_s:
            llm_shortlist.append(p)
            seen_s.add(str(p["id"]))

    llm_ids, llm_engine_used = llm_rerank_live_candidates(
        llm_shortlist,
        target_count=max(cfg["box_count"], 10),
        balance_categories=cfg["balance_all_6_categories"],
        web_signals=web_signals,
    )

    active_boxes, ranked_pool = devine_ai_select_and_audit(
        scored_live=scored,
        llm_ids=llm_ids,
        box_count=cfg["box_count"],
        balance_categories=cfg["balance_all_6_categories"],
    )

    if not CONFIG_PATH.exists():
        atomic_write_json(CONFIG_PATH, {
            "schema_version": "1.0",
            "default_box_count": 6,
            "box_count": cfg["box_count"],
            "allowed_counts": [2, 4, 6, 8, 10],
            "refresh_interval_hours": 3,
            "balance_all_6_categories": True,
            "categories": SIX_CATEGORIES,
            "updated_by": "engine_init",
            "updated_at_ist": now_ist_str(),
        }, compact=False)

    next_dt = now_ist() + datetime.timedelta(hours=cfg["refresh_interval_hours"])
    output_doc = {
        "schema_version": "1.0",
        "generated_at_ist": now_ist_str(),
        "generated_epoch": int(now_ts),
        "next_refresh_ist": next_dt.strftime("%Y-%m-%d %H:%M:%S IST"),
        "refresh_interval_hours": cfg["refresh_interval_hours"],
        "default_box_count": 6,
        "box_count": cfg["box_count"],
        "total_live_posts_scanned": len(live_posts),
        "ai_pipeline": {
            "skydive_ai": "active",
            "narrow_ai": "active",
            "agentic_ai": f"active ({len(local_signals)} local + {len(web_signals)} web signals)",
            "llm_engine": llm_engine_used,
            "devine_ai_audit": "passed_100_live_only",
        },
        "boxes": active_boxes,
        "ranked_pool_12": ranked_pool,
    }

    atomic_write_json(OUTPUT_PATH, output_doc, compact=False)
    print(f"[SNB Trending Boxes] Updated {len(active_boxes)} boxes (pool={len(ranked_pool)}) in {time.time() - t0:.2f}s | {llm_engine_used}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
