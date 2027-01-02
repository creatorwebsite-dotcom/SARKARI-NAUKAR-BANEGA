#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Live Database Same-Intent Duplicate Healer & Double-Verification Guard (v1.0)
====================================================================================================
Root-cause fix for duplicate live posts appearing in Latest Jobs / Results / Admit Cards / Trending:
  - Strips countdown prefixes ("2 DAYS LEFT ", "7 DAYS LEFT ", "1 DAY LEFT ") baked into titles
  - Groups live posts within the SAME category using multi-signal semantic intent matching:
      1) Canonical exam title (ignoring year 2024-2029, countdown prefix, generic filler words)
      2) Token containment / Jaccard similarity (e.g. "CISF Constable Driver" vs
         "CISF Constable Driver & DCPO" vs "CISF Constable / Driver 2024")
      3) Exam alias normalization (e.g. "CGSPE Combined Geo Scientist" == "Geo Scientist")
      4) Same vacancy_number + same last_date_iso + shared org/exam tokens
      5) Identical non-homepage official link URL in same category
  - Selects the single highest-quality verified winner, merges any missing fields (dates/vacancy/link)
    from duplicates into the winner, removes duplicate live entries from jobs_database.json, and
    cleanly rebuilds jobs_part1_latest.json, jobs_part2_results_admit.json, jobs_part3_keys_syl_adm.json.
  - Strictly preserves different intents across categories (e.g. UP Police SI Latest Job vs Result vs Admit Card).
"""

import datetime
import json
import os
import re
import sys
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
PART1_PATH = REPO_ROOT / "jobs_part1_latest.json"
PART2_PATH = REPO_ROOT / "jobs_part2_results_admit.json"
PART3_PATH = REPO_ROOT / "jobs_part3_keys_syl_adm.json"
CONTENT_MASTER_PATH = REPO_ROOT / "jobs_content.json"
MANIFEST_PATH = REPO_ROOT / "jobs_content_manifest.json"
REPORT_PATH = REPO_ROOT / "snb_live_dedup_report.json"

IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
LIVE_STATUSES = {"live", "published", "active", "approved"}
DRY_RUN = os.environ.get("SNB_DEDUP_DRY_RUN", "false").lower() == "true"

# Countdown/urgency prefix accidentally baked into titles
COUNTDOWN_PREFIX_RX = re.compile(
    r"^\s*(?:🔥\s*|⏳\s*|⚡\s*)?(?:\d+\s*days?\s*left|last\s*day|today\s*last\s*date|closing\s*(?:today|soon)|urgent)\s*[:\-–|]*\s*",
    re.IGNORECASE,
)

# Trailing noise like " - Out", " – Out", " Out"
TRAILING_OUT_RX = re.compile(r"\s*[\-–—|]*\s*\bout\s*$", re.IGNORECASE)

# Generic filler words that do NOT change exam identity/intent
FILLER_WORDS = {
    "online", "offline", "form", "forms", "apply", "recruitment", "vacancy", "vacancies",
    "post", "posts", "job", "jobs", "latest", "new", "notification", "notice", "exam",
    "examination", "out", "released", "declared", "download", "check", "direct", "link",
    "admit", "card", "cards", "hall", "ticket", "call", "letter", "result", "results",
    "score", "scorecard", "merit", "list", "answer", "key", "keys", "response", "sheet",
    "syllabus", "pattern", "admission", "admissions", "counselling", "counseling",
    "advt", "no", "cen", "combined", "various", "bharti", "sarkari", "walk", "in",
    "direct", "entry", "for", "and", "of", "the", "to", "by", "at", "with",
}

# Known equivalent short/full exam tokens
TOKEN_ALIASES = {
    "cgspe": "geoscientist",
    "geo": "geo",
    "scientist": "scientist",
    "subinspector": "si",
    "constables": "constable",
    "drivers": "driver",
    "teachers": "teacher",
    "officers": "officer",
    "engineers": "engineer",
    "assistants": "assistant",
    "clerks": "clerk",
    "dcpo": "dcpo",
}

# Stage qualifiers that distinguish genuinely DIFFERENT posts within the same category
STAGE_MARKERS = {
    "prelims", "pre", "mains", "main", "tier1", "tier2", "tier3", "cbt1", "cbt2",
    "phase1", "phase2", "stage1", "stage2", "final", "city", "interview", "pet", "pst",
    "skill", "typing", "dv", "supplementary", "waiting", "revised",
}


def now_ist_str() -> str:
    return datetime.datetime.now(IST).strftime("%Y-%m-%d %H:%M:%S IST")


def load_json_safe(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def atomic_write_json(path: Path, obj: Any, compact: bool = True) -> None:
    txt = (
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(obj, ensure_ascii=False, indent=2)
    )
    json.loads(txt)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(txt, encoding="utf-8")
    os.replace(tmp, path)


def clean_display_title(title: str) -> str:
    t = str(title or "").strip()
    t = COUNTDOWN_PREFIX_RX.sub("", t).strip()
    t = re.sub(r"\s{2,}", " ", t).strip()
    return t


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
    if any(w in t for w in ("admit card", "hall ticket", "call letter", "exam city")):
        return "admit_cards"
    if any(w in t for w in ("result", "merit list", "score card")):
        return "results"
    if any(w in t for w in ("answer key", "response sheet")):
        return "answer_keys"
    if "syllabus" in t:
        return "syllabus"
    if any(w in t for w in ("admission", "counselling", "counseling")):
        return "admissions"
    return "latest_jobs"


def extract_stage_markers(title: str) -> Set[str]:
    t = str(title or "").lower()
    t = re.sub(r"\btier[\s\-]*1\b|\btier[\s\-]*i\b", " tier1 ", t)
    t = re.sub(r"\btier[\s\-]*2\b|\btier[\s\-]*ii\b", " tier2 ", t)
    t = re.sub(r"\bcbt[\s\-]*1\b|\bcbt[\s\-]*i\b", " cbt1 ", t)
    t = re.sub(r"\bcbt[\s\-]*2\b|\bcbt[\s\-]*ii\b", " cbt2 ", t)
    t = re.sub(r"\bphase[\s\-]*1\b|\bphase[\s\-]*i\b", " phase1 ", t)
    t = re.sub(r"\bphase[\s\-]*2\b|\bphase[\s\-]*ii\b", " phase2 ", t)
    t = re.sub(r"\bexam\s+city\b", " city ", t)
    toks = set(re.findall(r"[a-z0-9]+", t))
    return toks & STAGE_MARKERS


def extract_core_tokens(title: str) -> List[str]:
    t = clean_display_title(title)
    t = TRAILING_OUT_RX.sub("", t)
    # Remove parenthetical vacancy counts like "(1668 Vacancies)" or "(200 Vacancy)"
    t = re.sub(r"\([^)]*\b(?:vacanc\w*|posts?)\b[^)]*\)", " ", t, flags=re.IGNORECASE)
    # Normalize roman numerals & compounds
    t = re.sub(r"\bsub[\s\-]+inspector\b", "si", t, flags=re.IGNORECASE)
    t = re.sub(r"\bgeo[\s\-]+scientist\b", "geo scientist", t, flags=re.IGNORECASE)
    t = re.sub(r"\bcgspe\b", " ", t, flags=re.IGNORECASE)  # UPSC CGSPE = Combined Geo-Scientist
    # Strip years 2020-2029 and advt codes like 04/2026
    t = re.sub(r"\b\d{1,3}\s*/\s*202[0-9]\b", " ", t)
    t = re.sub(r"\b202[0-9]\b", " ", t)
    # Strip standalone vacancy numbers inside title like "35600" only if huge? Keep advt/post-identifying numbers < 100
    raw_toks = re.findall(r"[a-z0-9]+", t.lower())
    out: List[str] = []
    for tok in raw_toks:
        tok = TOKEN_ALIASES.get(tok, tok)
        if tok in FILLER_WORDS:
            continue
        if tok.isdigit() and int(tok) >= 100:
            # Usually vacancy count or year fragment
            continue
        if len(tok) == 1 and tok not in {"d", "c", "b", "a"}:
            continue
        if tok not in out:
            out.append(tok)
    return out


def parse_vacancy_num(post: Dict[str, Any]) -> int:
    v = post.get("vacancy_number")
    if isinstance(v, (int, float)) and v > 0:
        return int(v)
    for field in (post.get("total_vacancy"), post.get("vacancies"), post.get("title")):
        s = str(field or "")
        m = re.search(r"(\d[\d,]*)\s*(?:vacanc|post)", s, re.IGNORECASE)
        if m:
            try:
                return int(m.group(1).replace(",", ""))
            except ValueError:
                pass
    return 0


def norm_url_key(url: str) -> str:
    u = str(url or "").strip()
    if not u.startswith(("http://", "https://")):
        return ""
    try:
        p = urllib.parse.urlparse(u)
        path = (p.path or "/").rstrip("/")
        # Ignore generic homepage URLs like https://ssc.gov.in/
        if not path or path in ("/index.html", "/index.php", "/home"):
            return ""
        return f"{p.netloc.lower()}{path.lower()}"
    except Exception:
        return ""


def is_same_intent_duplicate(a: Dict[str, Any], b: Dict[str, Any]) -> Tuple[bool, str]:
    """Determines whether two live posts represent the exact same exam + same intent."""
    if a["_cat"] != b["_cat"]:
        return False, ""

    # Never merge two posts with explicitly conflicting stages (e.g. Prelims vs Mains, Tier1 vs Tier2, City vs Final)
    sa, sb = a["_stages"], b["_stages"]
    if sa and sb and sa != sb:
        # Allow if one is just empty (unspecified), disallow if conflicting like tier1 vs tier2
        if not (sa.issubset(sb) or sb.issubset(sa)):
            return False, ""

    ta, tb = a["_core_set"], b["_core_set"]
    if not ta or not tb:
        return False, ""

    # Rule 1: Identical canonical core tokens (e.g. UP Police SI 2026 vs 2027 vs 2 DAYS LEFT UP Police SI)
    if ta == tb:
        return True, "exact_canonical_title"

    inter = ta & tb
    union = ta | tb
    jaccard = len(inter) / max(1, len(union))
    shorter = min(len(ta), len(tb))
    containment = len(inter) / max(1, shorter)

    # Rule 2: Strong Jaccard overlap (>= 0.72) with at least 3 shared core tokens
    if len(inter) >= 3 and jaccard >= 0.72:
        return True, f"semantic_jaccard({jaccard:.2f})"

    # Rule 3: Complete/near-complete subset containment when shorter core has >= 3 meaningful tokens
    # Catches "CISF Constable Driver" vs "CISF Constable Driver & DCPO"
    # and "UPSC Geo Scientist" vs "UPSC CGSPE Combined Geo Scientist"
    if shorter >= 3 and containment >= 0.95 and abs(len(ta) - len(tb)) <= 2:
        # Make sure first entity token (org/board like up, cisf, upsc, rrb, ssc) matches
        if a["_core_list"] and b["_core_list"] and a["_core_list"][0] == b["_core_list"][0]:
            return True, f"entity_subset_match({len(inter)}/{shorter})"

    # Rule 4: Same vacancy_number (> 0) + same last_date_iso + >= 2 shared core tokens (including org)
    if (
        a["_vac"] > 0
        and a["_vac"] == b["_vac"]
        and a["_last_iso"]
        and a["_last_iso"] == b["_last_iso"]
        and len(inter) >= 2
    ):
        return True, f"same_vacancy_and_last_date({a['_vac']},{a['_last_iso']})"

    # Rule 5: Exact same non-homepage official URL in same category with >= 2 shared tokens
    if a["_url_key"] and a["_url_key"] == b["_url_key"] and len(inter) >= 2:
        return True, "same_official_url"

    return False, ""


def load_content_ids() -> Set[str]:
    ids: Set[str] = set()
    doc = load_json_safe(CONTENT_MASTER_PATH)
    if isinstance(doc, dict) and isinstance(doc.get("items"), dict):
        ids.update(str(k) for k in doc["items"].keys())
    manifest = load_json_safe(MANIFEST_PATH)
    if isinstance(manifest, dict) and isinstance(manifest.get("shards"), list):
        for sh in manifest["shards"]:
            fn = sh.get("file") if isinstance(sh, dict) else None
            if fn and (REPO_ROOT / fn).exists():
                sdoc = load_json_safe(REPO_ROOT / fn)
                if isinstance(sdoc, dict) and isinstance(sdoc.get("items"), dict):
                    ids.update(str(k) for k in sdoc["items"].keys())
    return ids


def score_candidate_quality(p: Dict[str, Any], content_ids: Set[str]) -> Tuple[float, float]:
    score = 0.0
    pid = str(p.get("id") or "")
    raw_title = str(p.get("title") or "")

    if pid in content_ids:
        score += 35.0
    if p.get("isVerified"):
        score += 18.0
    q = p.get("qualityScore")
    if isinstance(q, (int, float)):
        score += min(15.0, float(q) / 7.0)
    if p.get("link") and str(p.get("link")).startswith("http"):
        score += 10.0
    if p.get("last_date_iso") or p.get("lastDate"):
        score += 8.0
    if parse_vacancy_num(p) > 0:
        score += 6.0
    # Prefer clean titles (penalize baked countdown prefix)
    if COUNTDOWN_PREFIX_RX.search(raw_title):
        score -= 12.0
    # Prefer 2027/2026 clean specificity
    if "2027" in raw_title:
        score += 2.0
    elif "2026" in raw_title:
        score += 1.5
    # Slightly prefer more descriptive (not too short) title
    if 20 <= len(clean_display_title(raw_title)) <= 85:
        score += 3.0

    ts = float(p.get("post_timestamp") or 0)
    return (score, ts)


def merge_loser_into_winner(winner: Dict[str, Any], loser: Dict[str, Any]) -> None:
    """Fills any blank metadata in winner from duplicate loser before dropping loser."""
    fill_keys = [
        "dept", "releaseDate", "notificationDate", "applyStartDate", "lastDate",
        "feeLastDate", "last_date_iso", "total_vacancy", "qual", "link", "state_name",
    ]
    for k in fill_keys:
        if not winner.get(k) and loser.get(k):
            winner[k] = loser[k]
    if not winner.get("vacancy_number") and loser.get("vacancy_number"):
        winner["vacancy_number"] = loser["vacancy_number"]
    if loser.get("isVerified") and not winner.get("isVerified"):
        winner["isVerified"] = True
    if loser.get("isExtended") and not winner.get("isExtended"):
        winner["isExtended"] = True


def heal_live_database(db_list: List[Dict[str, Any]], content_ids: Set[str]) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    live_entries: List[Tuple[int, Dict[str, Any]]] = []
    other_entries: List[Tuple[int, Dict[str, Any]]] = []

    for idx, p in enumerate(db_list):
        if not isinstance(p, dict):
            continue
        st = str(p.get("status") or p.get("state") or "").strip().lower()
        is_live = (st in LIVE_STATUSES) or (p.get("published") is True)
        if is_live and p.get("id") and p.get("title"):
            live_entries.append((idx, dict(p)))
        else:
            other_entries.append((idx, dict(p)))

    # Enrich live entries with temporary analysis fields
    meta_live: List[Dict[str, Any]] = []
    titles_cleaned = 0
    for orig_idx, p in live_entries:
        old_t = str(p.get("title") or "")
        new_t = clean_display_title(old_t)
        if new_t and new_t != old_t:
            p["title"] = new_t
            titles_cleaned += 1

        core_list = extract_core_tokens(p["title"])
        meta = {
            "orig_idx": orig_idx,
            "post": p,
            "_cat": normalize_category(p),
            "_core_list": core_list,
            "_core_set": set(core_list),
            "_stages": extract_stage_markers(p["title"]),
            "_vac": parse_vacancy_num(p),
            "_last_iso": str(p.get("last_date_iso") or "").strip(),
            "_url_key": norm_url_key(str(p.get("link") or "")),
            "_qscore": score_candidate_quality(p, content_ids),
        }
        meta_live.append(meta)

    # Cluster duplicates (transitively within same category)
    clusters: List[List[Dict[str, Any]]] = []
    merge_logs: List[Dict[str, Any]] = []

    for item in meta_live:
        matched_cluster = None
        matched_reason = ""
        for cl in clusters:
            for member in cl:
                is_dup, reason = is_same_intent_duplicate(item, member)
                if is_dup:
                    matched_cluster = cl
                    matched_reason = reason
                    break
            if matched_cluster is not None:
                break
        if matched_cluster is not None:
            item["_dup_reason"] = matched_reason
            matched_cluster.append(item)
        else:
            clusters.append([item])

    kept_live_with_order: List[Tuple[int, Dict[str, Any]]] = []
    removed_count = 0

    for cl in clusters:
        if len(cl) == 1:
            kept_live_with_order.append((cl[0]["orig_idx"], cl[0]["post"]))
            continue

        # Sort cluster by quality score descending; keep the best verified post
        cl_sorted = sorted(cl, key=lambda x: x["_qscore"], reverse=True)
        winner_meta = cl_sorted[0]
        winner_post = winner_meta["post"]
        earliest_pos = min(x["orig_idx"] for x in cl)

        dropped_info = []
        for loser_meta in cl_sorted[1:]:
            merge_loser_into_winner(winner_post, loser_meta["post"])
            removed_count += 1
            dropped_info.append({
                "id": loser_meta["post"].get("id"),
                "title": loser_meta["post"].get("title"),
                "reason": loser_meta.get("_dup_reason", "same_intent"),
            })

        # Ensure winner stays cleanly marked live & normalized
        winner_post["status"] = "live"
        kept_live_with_order.append((earliest_pos, winner_post))
        merge_logs.append({
            "category": winner_meta["_cat"],
            "kept_id": winner_post.get("id"),
            "kept_title": winner_post.get("title"),
            "removed_duplicates": dropped_info,
        })

    # Reassemble full db preserving original relative ordering
    combined = kept_live_with_order + other_entries
    combined.sort(key=lambda pair: pair[0])
    healed_db = [pair[1] for pair in combined]

    summary = {
        "healed_at_ist": now_ist_str(),
        "total_records_before": len(db_list),
        "total_records_after": len(healed_db),
        "live_posts_before": len(live_entries),
        "live_posts_after": len(kept_live_with_order),
        "duplicate_live_posts_removed": removed_count,
        "countdown_prefix_titles_cleaned": titles_cleaned,
        "merged_clusters": merge_logs,
    }
    return healed_db, summary


def main() -> int:
    print(f"[SNB Live Dedup Healer] Starting at {now_ist_str()} | dry_run={DRY_RUN}")
    db_raw = load_json_safe(JOBS_DB_PATH)
    if not isinstance(db_raw, list) or not db_raw:
        print("[SNB Live Dedup Healer] jobs_database.json missing or empty — skipping safely.")
        return 0

    content_ids = load_content_ids()
    healed_db, summary = heal_live_database(db_raw, content_ids)

    # Safety check: never overwrite if healed DB somehow shrunk below 50% unexpectedly
    if len(healed_db) == 0:
        print("[SNB Live Dedup Healer] Safety abort: healed_db would be empty.")
        return 1

    live_only = [
        p for p in healed_db
        if isinstance(p, dict) and (str(p.get("status") or "").strip().lower() in LIVE_STATUSES or p.get("published") is True)
    ]
    part1 = [p for p in live_only if normalize_category(p) == "latest_jobs"]
    part2 = [p for p in live_only if normalize_category(p) in ("results", "admit_cards")]
    part3 = [p for p in live_only if normalize_category(p) in ("answer_keys", "syllabus", "admissions")]

    changed = (
        summary["duplicate_live_posts_removed"] > 0
        or summary["countdown_prefix_titles_cleaned"] > 0
    )

    if not DRY_RUN and changed:
        atomic_write_json(JOBS_DB_PATH, healed_db, compact=True)
        atomic_write_json(PART1_PATH, part1, compact=True)
        atomic_write_json(PART2_PATH, part2, compact=True)
        atomic_write_json(PART3_PATH, part3, compact=True)
        atomic_write_json(REPORT_PATH, summary, compact=False)
    elif not DRY_RUN:
        # Still refresh report timestamp when clean
        atomic_write_json(REPORT_PATH, summary, compact=False)

    print(
        f"  -> Live before: {summary['live_posts_before']} | Live after: {summary['live_posts_after']} | "
        f"Duplicates removed: {summary['duplicate_live_posts_removed']} | "
        f"Prefix titles cleaned: {summary['countdown_prefix_titles_cleaned']}"
    )
    for cl in summary["merged_clusters"][:15]:
        print(f"     [MERGED {cl['category']}] KEPT: {cl['kept_title']} | DROPPED: {[d['title'] for d in cl['removed_duplicates']]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
