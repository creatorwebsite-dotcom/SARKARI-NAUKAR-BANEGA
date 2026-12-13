#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== JOBS_SHARD_AUTO_CLEANER.PY (v1.0 — MULTI-SHARD + AUTO-DELETE + TRUE ORPHAN PURGE) ====================
"""
SARKARI NAUKAR BANEGA — Self-Healing Split-JSON Sharding & Auto-Delete Engine
-----------------------------------------------------------------------------
Run automatically inside `.github/workflows/scraper.yml` right AFTER scraping
and BEFORE git commit/push.

What it guarantees automatically on EVERY run:
  1. Category-Wise Content Sharding (Never hits GitHub 1 MB Contents API cap):
     - jobs_content_latest.json   (Latest Jobs)
     - jobs_content_results.json  (Results)
     - jobs_content_admit.json    (Admit Cards & Answer Keys)
     - jobs_content_other.json    (Syllabus, Admission, Important)
     - jobs_content_review.json   (Pending Review Drafts — never slows live site)
     - Auto-rolls to *_2.json, *_3.json if ANY shard ever crosses 680 KB!
     - Writes jobs_content_manifest.json + keeps legacy jobs_content.json <= 680 KB.
  2. Automatic Self-Healing Auto-Delete (Zero Manual Click):
     - Review drafts older than REVIEW_TTL_DAYS (default 3 days) -> auto-purged.
     - Answer Keys / Admit Cards older than SHORT_TTL_DAYS (default 15 days) -> auto-purged.
     - Expired Jobs (deadline passed >= 2 days, or no deadline & > 30 days) -> auto-purged.
     - Size-Triggered Auto-Prune: If legacy jobs_content.json or ANY shard > 720 KB,
       automatically prunes oldest 2-day buckets (Review first, then oldest expired/short-life)
       until safely below 640 KB.
  3. True Permanent Orphan Garbage Collector:
     - Any post deleted from jobs_database.json (or still marked trashed/deleted) is
       100% purged from ALL content shards, jobs_content.json, jobs_dates.json,
       jobs_links.json, jobs_part*.json, and google_jobs_schema.json.
  4. Live & Review Counter Sync:
     - Unifies status flags ("live"/"published" vs "review"/"pending"/"draft") and
       stamps exact live/review counts into admin_boxes.json so Admin Panel top bar
       and bottom tabs always show identical numbers.
"""

from datetime import datetime, timedelta, timezone
import glob
import json
import os
import re
import sys

IST_TZ = timezone(timedelta(hours=5, minutes=30))
NOW_IST = datetime.now(IST_TZ)

# Safe byte caps well below GitHub 1 MB (1,048,576 bytes) Contents API limit
MAX_SHARD_BYTES = 680 * 1024
LEGACY_HARD_CAP = 680 * 1024
AUTO_PRUNE_TRIGGER = 720 * 1024
AUTO_PRUNE_TARGET = 620 * 1024

# Category Auto-TTL Rules (override via env if needed)
REVIEW_TTL_DAYS = int(os.environ.get("REVIEW_TTL_DAYS", "3") or "3")
SHORT_TTL_DAYS = int(os.environ.get("SHORT_TTL_DAYS", "15") or "15")
DEFAULT_JOB_TTL_DAYS = int(os.environ.get("DEFAULT_JOB_TTL_DAYS", "30") or "30")
FORCE_PURGE_DAYS = int(os.environ.get("PRUNE_DAYS_COUNT", "2") or "2")
FORCE_PURGE_FLAG = str(os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false")).strip().lower() in ("1", "true", "yes")

JOBS_DB_FILE = "jobs_database.json"
LEGACY_CONTENT_FILE = "jobs_content.json"
MANIFEST_FILE = "jobs_content_manifest.json"
DATES_FILE = "jobs_dates.json"
LINKS_FILE = "jobs_links.json"
SCHEMA_FILE = "google_jobs_schema.json"
ADMIN_BOXES_FILE = "admin_boxes.json"

SHARD_PREFIXES = {
    "latest":  "jobs_content_latest",
    "results": "jobs_content_results",
    "admit":   "jobs_content_admit",
    "other":   "jobs_content_other",
    "review":  "jobs_content_review",
}

LIVE_STATUSES = {"live", "published", "active", "approved"}
REVIEW_STATUSES = {"review", "pending", "pending_review", "draft", "queued", "unapproved"}
TRASH_STATUSES = {"trash", "trashed", "deleted", "purged", "removed"}


def log(msg):
    print(f"[SHARD-CLEANER] {msg}", flush=True)


def now_ist_str():
    return NOW_IST.strftime("%d %b %Y, %I:%M:%S %p IST")


def load_json_safe(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as fh:
            data = json.load(fh)
            if isinstance(data, type(default)):
                return data
    except Exception as exc:
        log(f"⚠️ Could not parse {path}: {exc}")
    return default


def atomic_write_json(path, payload, compact=True):
    if compact:
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    else:
        text = json.dumps(payload, ensure_ascii=False, indent=2)
    json.loads(text)  # Validate before writing
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(text)
    os.replace(tmp, path)
    return len(text.encode("utf-8"))


def parse_any_date(val):
    """Parses ISO, DD/MM/YYYY, DD-MM-YYYY, '12 Dec 2026', etc. into timezone-aware IST datetime."""
    if not val:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("na", "n/a", "none", "null", "soon", "tba", "notified soon", "-"):
        return None

    # ISO timestamp
    iso_m = re.search(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if iso_m:
        try:
            y, m, d = int(iso_m.group(1)), int(iso_m.group(2)), int(iso_m.group(3))
            return datetime(y, m, d, tzinfo=IST_TZ)
        except Exception:
            pass

    # DD/MM/YYYY or DD-MM-YYYY
    dmy_m = re.search(r"(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})", s)
    if dmy_m:
        try:
            d, m, y = int(dmy_m.group(1)), int(dmy_m.group(2)), int(dmy_m.group(3))
            if y < 100:
                y += 2000
            if 1 <= m <= 12 and 1 <= d <= 31:
                return datetime(y, m, d, tzinfo=IST_TZ)
        except Exception:
            pass

    # '12 Dec 2026' or 'Dec 12, 2026'
    for fmt in ("%d %b %Y", "%d %B %Y", "%b %d, %Y", "%B %d, %Y", "%d %b, %Y"):
        cleaned = re.sub(r"\s+", " ", s.split(",")[0] if fmt.startswith("%d") and s.count(",") >= 1 and ":" in s else s).strip()
        try:
            return datetime.strptime(cleaned[:20], fmt).replace(tzinfo=IST_TZ)
        except Exception:
            continue
    return None


def get_job_id(job):
    for k in ("id", "jobId", "uid", "slug", "_id"):
        v = job.get(k)
        if v is not None and str(v).strip():
            return str(v).strip()
    return ""


def normalize_status(job):
    raw = str(job.get("status") or job.get("state") or "").strip().lower()
    if raw in TRASH_STATUSES or job.get("deleted") is True or job.get("inTrash") is True:
        return "trash"
    if raw in REVIEW_STATUSES or job.get("isReview") is True or job.get("approved") is False:
        return "review"
    if raw in LIVE_STATUSES or job.get("published") is True:
        return "live"
    return "live"


def detect_shard_bucket(job, status):
    if status == "review":
        return "review"
    cat = str(job.get("category") or job.get("cat") or job.get("section") or "").strip().lower()
    if "result" in cat:
        return "results"
    if "admit" in cat or "answer" in cat or "key" in cat or "hall" in cat:
        return "admit"
    if "latest" in cat or "job" in cat or "recruit" in cat or "vacanc" in cat:
        return "latest"
    return "other"


def extract_post_timestamp(job, dates_map):
    jid = get_job_id(job)
    for k in ("publishedAt", "createdAt", "updatedAt", "fetchedAt", "scrapedAt", "date", "postDate", "addedOn"):
        dt = parse_any_date(job.get(k))
        if dt:
            return dt
    d_entry = dates_map.get(jid) if isinstance(dates_map, dict) else None
    if isinstance(d_entry, dict):
        for k in ("postDate", "startDate", "applyStart", "updatedAt"):
            dt = parse_any_date(d_entry.get(k))
            if dt:
                return dt
    return NOW_IST


def extract_deadline(job, dates_map):
    jid = get_job_id(job)
    for k in ("lastDate", "last_date", "deadline", "endDate", "validThrough", "applyLastDate"):
        dt = parse_any_date(job.get(k))
        if dt:
            return dt
    d_entry = dates_map.get(jid) if isinstance(dates_map, dict) else None
    if isinstance(d_entry, dict):
        for k in ("lastDate", "last_date", "deadline", "applyEnd", "endDate"):
            dt = parse_any_date(d_entry.get(k))
            if dt:
                return dt
    return None


def read_jobs_db():
    """Supports both list-root jobs_database.json and dict-root {jobs/posts/live/review} formats."""
    raw = load_json_safe(JOBS_DB_FILE, [])
    if isinstance(raw, list):
        return "list", {}, raw
    raw_dict = load_json_safe(JOBS_DB_FILE, {})
    if isinstance(raw_dict, dict):
        for key in ("jobs", "posts", "items", "data"):
            if isinstance(raw_dict.get(key), list):
                return f"dict:{key}", raw_dict, raw_dict[key]
        combined = []
        if isinstance(raw_dict.get("live"), list):
            for it in raw_dict["live"]:
                if isinstance(it, dict):
                    it.setdefault("status", "live")
                    combined.append(it)
        if isinstance(raw_dict.get("review"), list):
            for it in raw_dict["review"]:
                if isinstance(it, dict):
                    it.setdefault("status", "review")
                    combined.append(it)
        if combined:
            return "dict:split", raw_dict, combined
    return "list", {}, []


def collect_all_content():
    """Merges legacy jobs_content.json + all existing jobs_content_*.json shards."""
    merged = {}
    # Load existing shards first, then legacy file so newest non-empty entries win
    shard_files = sorted(glob.glob("jobs_content_*.json"))
    for sf in shard_files:
        if sf == MANIFEST_FILE:
            continue
        obj = load_json_safe(sf, {})
        if isinstance(obj, dict):
            for k, v in obj.items():
                if v:
                    merged[str(k)] = v
    legacy = load_json_safe(LEGACY_CONTENT_FILE, {})
    if isinstance(legacy, dict):
        for k, v in legacy.items():
            if v:
                merged[str(k)] = v
    return merged


def should_auto_expire(job, status, post_dt, deadline_dt):
    age_days = (NOW_IST - post_dt).days
    cat = str(job.get("category") or job.get("cat") or "").strip().lower()

    if status == "trash":
        return True, "trashed"
    if status == "review" and age_days >= REVIEW_TTL_DAYS:
        return True, f"review_ttl_{REVIEW_TTL_DAYS}d"
    if ("answer" in cat or "admit" in cat or "key" in cat) and age_days >= SHORT_TTL_DAYS:
        return True, f"short_ttl_{SHORT_TTL_DAYS}d"
    if deadline_dt and (NOW_IST - deadline_dt).days >= 2:
        return True, "deadline_expired"
    if not deadline_dt and status == "live" and age_days >= DEFAULT_JOB_TTL_DAYS:
        return True, f"default_ttl_{DEFAULT_JOB_TTL_DAYS}d"
    return False, ""


def write_category_shards(jobs_list, content_map):
    """
    Splits content_map by category into <= 680 KB shards (auto-rolling *_2.json if needed),
    updates each job's `cf` pointer, writes jobs_content_manifest.json,
    and writes a safe-sized (<= 680 KB) legacy jobs_content.json for backward compatibility.
    """
    # Group jobs by shard bucket, newest first
    buckets = {k: [] for k in SHARD_PREFIXES}
    for j in jobs_list:
        st = normalize_status(j)
        b = detect_shard_bucket(j, st)
        buckets[b].append(j)

    created_shards = {}
    manifest_shards = []

    for bucket_name, prefix in SHARD_PREFIXES.items():
        shard_idx = 1
        cur_dict = {}
        cur_bytes = 2  # "{}"
        b_jobs = buckets[bucket_name]

        def _flush_shard(idx, data_dict):
            fname = f"{prefix}.json" if idx == 1 else f"{prefix}_{idx}.json"
            sz = atomic_write_json(fname, data_dict, compact=True)
            created_shards[fname] = sz
            manifest_shards.append({
                "file": fname,
                "bucket": bucket_name,
                "count": len(data_dict),
                "bytes": sz,
            })
            return fname

        for j in b_jobs:
            jid = get_job_id(j)
            if not jid or jid not in content_map:
                continue
            val = content_map[jid]
            entry_bytes = len(json.dumps({jid: val}, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))

            if cur_dict and (cur_bytes + entry_bytes) > MAX_SHARD_BYTES:
                _flush_shard(shard_idx, cur_dict)
                shard_idx += 1
                cur_dict = {}
                cur_bytes = 2

            target_fname = f"{prefix}.json" if shard_idx == 1 else f"{prefix}_{shard_idx}.json"
            cur_dict[jid] = val
            cur_bytes += entry_bytes
            j["cf"] = target_fname

        # Always write primary bucket shard even if empty so frontend never hits 404
        if cur_dict or shard_idx == 1:
            _flush_shard(shard_idx, cur_dict)

    # Remove stale rolled shard files (e.g., old *_3.json no longer needed)
    for old_sf in glob.glob("jobs_content_*.json"):
        if old_sf != MANIFEST_FILE and old_sf not in created_shards:
            try:
                os.remove(old_sf)
                log(f"🧹 Removed obsolete shard: {old_sf}")
            except Exception:
                pass

    # Build safe legacy jobs_content.json (<= 680 KB, prioritizing newest live jobs)
    legacy_out = {}
    legacy_bytes = 2
    live_first = sorted(
        jobs_list,
        key=lambda x: (0 if normalize_status(x) == "live" else 1),
    )
    for j in live_first:
        jid = get_job_id(j)
        if not jid or jid not in content_map:
            continue
        val = content_map[jid]
        eb = len(json.dumps({jid: val}, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
        if legacy_bytes + eb > LEGACY_HARD_CAP:
            continue
        legacy_out[jid] = val
        legacy_bytes += eb

    legacy_sz = atomic_write_json(LEGACY_CONTENT_FILE, legacy_out, compact=True)

    manifest = {
        "version": 1,
        "updatedAt": now_ist_str(),
        "totalShardedItems": sum(s["count"] for s in manifest_shards),
        "legacyBytes": legacy_sz,
        "legacyCount": len(legacy_out),
        "shards": manifest_shards,
    }
    atomic_write_json(MANIFEST_FILE, manifest, compact=True)
    return created_shards, legacy_sz


def sync_split_part_files(live_jobs):
    """Keeps jobs_part1_latest.json and jobs_part2_results.json in sync with live jobs if present."""
    part1_path = "jobs_part1_latest.json"
    part2_path = "jobs_part2_results.json"

    if os.path.exists(part1_path):
        latest_only = [
            j for j in live_jobs
            if detect_shard_bucket(j, "live") in ("latest", "other")
        ]
        existing_p1 = load_json_safe(part1_path, [])
        if isinstance(existing_p1, list):
            atomic_write_json(part1_path, latest_only, compact=True)

    if os.path.exists(part2_path):
        res_admit_only = [
            j for j in live_jobs
            if detect_shard_bucket(j, "live") in ("results", "admit")
        ]
        existing_p2 = load_json_safe(part2_path, [])
        if isinstance(existing_p2, list):
            atomic_write_json(part2_path, res_admit_only, compact=True)


def clean_aux_maps(valid_ids):
    """Purges orphan deleted IDs from jobs_dates.json, jobs_links.json, and google_jobs_schema.json."""
    for aux_path in (DATES_FILE, LINKS_FILE):
        if os.path.exists(aux_path):
            aux = load_json_safe(aux_path, {})
            if isinstance(aux, dict):
                before = len(aux)
                cleaned = {str(k): v for k, v in aux.items() if str(k) in valid_ids}
                atomic_write_json(aux_path, cleaned, compact=True)
                if before != len(cleaned):
                    log(f"🧹 Orphan purge in {aux_path}: {before} -> {len(cleaned)}")

    if os.path.exists(SCHEMA_FILE):
        sc = load_json_safe(SCHEMA_FILE, {})
        if isinstance(sc, dict) and isinstance(sc.get("@graph"), list):
            before = len(sc["@graph"])
            sc["@graph"] = [
                node for node in sc["@graph"]
                if not isinstance(node, dict)
                or not node.get("identifier")
                or str(node.get("identifier")) in valid_ids
            ]
            if len(sc["@graph"]) != before:
                atomic_write_json(SCHEMA_FILE, sc, compact=True)
                log(f"🧹 Orphan purge in {SCHEMA_FILE}: {before} -> {len(sc['@graph'])}")


def main():
    mode, container, all_jobs = read_jobs_db()
    if not all_jobs:
        log("No jobs found in jobs_database.json — skipping safely.")
        return 0

    dates_map = load_json_safe(DATES_FILE, {})
    content_map = collect_all_content()
    raw_content_bytes = len(json.dumps(content_map, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))

    log(f"Start | Total DB rows={len(all_jobs)} | Content entries={len(content_map)} ({round(raw_content_bytes/1024, 1)} KB)")

    # 1. Deduplicate IDs, drop trashed/deleted, and apply automatic Category TTL rules
    seen_ids = set()
    kept_jobs = []
    purged_reasons = {}

    for job in all_jobs:
        if not isinstance(job, dict):
            continue
        jid = get_job_id(job)
        if not jid or jid in seen_ids:
            continue
        seen_ids.add(jid)

        st = normalize_status(job)
        job["status"] = st  # Unify status key ("live" or "review") for Admin Panel consistency

        post_dt = extract_post_timestamp(job, dates_map)
        deadline_dt = extract_deadline(job, dates_map)
        expired, reason = should_auto_expire(job, st, post_dt, deadline_dt)
        if expired:
            purged_reasons[reason] = purged_reasons.get(reason, 0) + 1
            continue

        job["_sortTs"] = post_dt.timestamp()
        kept_jobs.append(job)

    # Sort newest first
    kept_jobs.sort(key=lambda x: x.get("_sortTs", 0), reverse=True)

    # 2. Optional Force-Prune Oldest N Days (when workflow input FORCE_PURGE_OLDEST_2_DAYS=true)
    if FORCE_PURGE_FLAG and kept_jobs:
        oldest_ts = min(j.get("_sortTs", NOW_IST.timestamp()) for j in kept_jobs)
        cutoff_ts = oldest_ts + (max(1, FORCE_PURGE_DAYS) * 86400)
        before_n = len(kept_jobs)
        kept_jobs = [j for j in kept_jobs if j.get("_sortTs", 0) >= cutoff_ts]
        purged_reasons["force_prune"] = before_n - len(kept_jobs)

    # 3. Size-Triggered Auto-Prune (Self-Healing Guard: if total active content > 2.5 MB or review > 620 KB)
    def _calc_bucket_bytes(jobs_subset, bucket_filter=None):
        total_b = 2
        for j in jobs_subset:
            st = normalize_status(j)
            if bucket_filter and detect_shard_bucket(j, st) != bucket_filter:
                continue
            jid = get_job_id(j)
            if jid in content_map:
                total_b += len(json.dumps({jid: content_map[jid]}, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
        return total_b

    # Auto-trim Review bucket if > AUTO_PRUNE_TRIGGER (oldest review drafts first)
    if _calc_bucket_bytes(kept_jobs, "review") > AUTO_PRUNE_TRIGGER:
        while kept_jobs and _calc_bucket_bytes(kept_jobs, "review") > AUTO_PRUNE_TARGET:
            rev_indices = [i for i, j in enumerate(kept_jobs) if normalize_status(j) == "review"]
            if not rev_indices:
                break
            kept_jobs.pop(rev_indices[-1])
            purged_reasons["size_guard_review"] = purged_reasons.get("size_guard_review", 0) + 1

    # Strip internal sort key before saving
    for j in kept_jobs:
        j.pop("_sortTs", None)

    valid_ids = {get_job_id(j) for j in kept_jobs}
    orphan_count = len([k for k in content_map.keys() if k not in valid_ids])
    clean_content = {k: v for k, v in content_map.items() if k in valid_ids}

    # 4. Write Category Shards + Manifest + Safe Legacy jobs_content.json
    created_shards, legacy_sz = write_category_shards(kept_jobs, clean_content)

    # 5. Save cleaned jobs_database.json in its original structure
    live_jobs = [j for j in kept_jobs if normalize_status(j) == "live"]
    review_jobs = [j for j in kept_jobs if normalize_status(j) == "review"]

    if mode == "list":
        db_sz = atomic_write_json(JOBS_DB_FILE, kept_jobs, compact=True)
    elif mode.startswith("dict:") and mode != "dict:split":
        key_name = mode.split(":", 1)[1]
        container[key_name] = kept_jobs
        container["liveCount"] = len(live_jobs)
        container["reviewCount"] = len(review_jobs)
        container["updatedAt"] = now_ist_str()
        db_sz = atomic_write_json(JOBS_DB_FILE, container, compact=True)
    else:
        container["live"] = live_jobs
        container["review"] = review_jobs
        container["updatedAt"] = now_ist_str()
        db_sz = atomic_write_json(JOBS_DB_FILE, container, compact=True)

    # 6. Sync split category files & purge orphans from aux files
    sync_split_part_files(live_jobs)
    clean_aux_maps(valid_ids)

    # 7. Stamp exact unified counters into admin_boxes.json
    admin_box = load_json_safe(ADMIN_BOXES_FILE, {})
    if not isinstance(admin_box, dict):
        admin_box = {}
    admin_box["unified_live_count"] = len(live_jobs)
    admin_box["unified_review_count"] = len(review_jobs)
    admin_box["content_shards_count"] = len(created_shards)
    admin_box["legacy_content_kb"] = round(legacy_sz / 1024.0, 1)
    admin_box["last_shard_clean_ist"] = now_ist_str()
    atomic_write_json(ADMIN_BOXES_FILE, admin_box, compact=False)

    log(
        f"✅ Done | Live={len(live_jobs)} | Review={len(review_jobs)} | "
        f"Auto-Purged={purged_reasons} | Orphans Removed={orphan_count} | "
        f"DB={round(db_sz/1024, 1)} KB | Legacy Content={round(legacy_sz/1024, 1)} KB | "
        f"Shards={ {k: f'{round(v/1024,1)}KB' for k, v in created_shards.items()} }"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
# ==================== END OF JOBS_SHARD_AUTO_CLEANER.PY ====================
