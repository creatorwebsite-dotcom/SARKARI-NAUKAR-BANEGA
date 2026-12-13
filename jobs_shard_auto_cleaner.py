#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== JOBS_SHARD_AUTO_CLEANER.PY (v3.0 — SMART SIZE-TRIGGERED AUTO-PRUNE • ZERO UNNECESSARY DELETION • TRUE PERMANENT PURGE) ====================
"""
SARKARI NAUKAR BANEGA — Smart Self-Resetting Auto-Prune & Multi-Shard Engine (v3.0)
-----------------------------------------------------------------------------------
Exact Behaviour Guaranteed:
  1. NORMAL MODE (Default: purge_oldest_2_days = false, All files < 780 KB):
     - Keeps ALL live & review posts intact (whether 7 days, 20 days, or 60 days old).
     - NEVER deletes older posts just because a new post was uploaded!
     - Only permanently wipes explicitly trashed/deleted posts & orphan leftover IDs
       from ALL files (0 bytes left anywhere).
  2. SMART AUTO-TRIGGER MODE (Automatic TRUE -> Delete Oldest 2 Days -> Automatic FALSE):
     - Checks exact byte size of EVERY managed JSON file:
         jobs_database.json, jobs_part1_latest.json, jobs_part2_results_admit.json,
         jobs_part3_keys_syl_adm.json, jobs_dates.json, jobs_links.json,
         jobs_content_latest.json, jobs_content_results_admit.json,
         jobs_content_keys_syl_adm.json, jobs_content_review.json.
     - If ANY file reaches >= 780 KB (near GitHub 1 MB API limit):
         -> Automatically flips auto_purge = TRUE for this run ONLY.
         -> Permanently deletes the oldest 2 IST days of posts from EVERY file
            (no trash, no backup, 0 bytes anywhere).
         -> Repeats 2-day step only if still >= 780 KB until every file is <= 650 KB.
         -> Automatically resets back to FALSE when done (next run deletes 0 posts
            unless a file ever approaches 780 KB again!).
  3. MANUAL OVERRIDE MODE (User sets purge_oldest_2_days = true in Actions):
     - Permanently deletes oldest N days (default 2) immediately from EVERY file,
       then automatically returns to default false on the next scheduled run.
  4. MULTI-SHARD PROTECTION:
     - Splits heavy content into 4 category shards (exact scraper.yml wrapper schema:
       {"updated_at", "count", "items": {...}}) + jobs_content_manifest.json,
       and keeps legacy jobs_content.json strictly <= 650 KB.
"""

from datetime import datetime, timedelta, timezone
import glob
import json
import os
import re
import sys

IST_TZ = timezone(timedelta(hours=5, minutes=30))
NOW_IST = datetime.now(IST_TZ)

# Smart Auto-Trigger Thresholds (Well below GitHub 1 MB = 1024 KB API cap)
AUTO_TRIGGER_BYTES = int(os.environ.get("AUTO_PRUNE_TRIGGER_KB", "780") or "780") * 1024
AUTO_TARGET_BYTES  = int(os.environ.get("AUTO_PRUNE_TARGET_KB", "650") or "650") * 1024
LEGACY_HARD_CAP    = 650 * 1024
MIN_KEEP_LIVE_POSTS = 15  # Hard safety floor: never wipe out the website

PRUNE_DAYS_STEP = max(1, int(os.environ.get("PRUNE_DAYS_COUNT", "2") or "2"))
MANUAL_PURGE_FLAG = str(os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false")).strip().lower() in ("1", "true", "yes")

JOBS_DB_FILE = "jobs_database.json"
PART1_FILE = "jobs_part1_latest.json"
PART2_FILE = "jobs_part2_results_admit.json"
PART3_FILE = "jobs_part3_keys_syl_adm.json"
DATES_FILE = "jobs_dates.json"
LINKS_FILE = "jobs_links.json"
LEGACY_CONTENT_FILE = "jobs_content.json"
MANIFEST_FILE = "jobs_content_manifest.json"
SCHEMA_FILE = "google_jobs_schema.json"
ADMIN_BOXES_FILE = "admin_boxes.json"

SHARD_PREFIXES = {
    "latest":        "jobs_content_latest",
    "results_admit": "jobs_content_results_admit",
    "keys_syl_adm":  "jobs_content_keys_syl_adm",
    "review":        "jobs_content_review",
}

LIVE_STATUSES = {"live", "published", "active", "approved"}
REVIEW_STATUSES = {"review", "pending", "pending_review", "draft", "queued", "unapproved"}
TRASH_STATUSES = {"trash", "trashed", "deleted", "purged", "removed"}


def log(msg):
    print(f"[SMART-PRUNE-GUARD] {msg}", flush=True)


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


def json_byte_size(payload):
    return len(json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))


def atomic_write_json(path, payload, compact=True):
    text = (
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(payload, ensure_ascii=False, indent=2)
    )
    json.loads(text)
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(text)
    os.replace(tmp, path)
    return len(text.encode("utf-8"))


def unwrap_items_dict(obj):
    if not isinstance(obj, dict):
        return {}
    if isinstance(obj.get("items"), dict):
        return dict(obj["items"])
    return {k: v for k, v in obj.items() if k not in ("updated_at", "count", "items", "version")}


def wrap_items_dict(items_dict):
    return {
        "updated_at": now_ist_str(),
        "count": len(items_dict),
        "items": items_dict,
    }


def parse_any_date(val):
    if not val:
        return None
    s = str(val).strip()
    if not s or s.lower() in ("na", "n/a", "none", "null", "soon", "tba", "notified soon", "-"):
        return None
    iso_m = re.search(r"(\d{4})-(\d{1,2})-(\d{1,2})", s)
    if iso_m:
        try:
            return datetime(int(iso_m.group(1)), int(iso_m.group(2)), int(iso_m.group(3)), tzinfo=IST_TZ)
        except Exception:
            pass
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
    for fmt in ("%d %b %Y", "%d %B %Y", "%b %d, %Y", "%B %d, %Y"):
        cleaned = re.sub(r"\s+", " ", s.split(",")[0] if fmt.startswith("%d") and ":" in s else s).strip()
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


def detect_bucket(job, status):
    if status == "review":
        return "review"
    cat = str(job.get("category") or job.get("cat") or job.get("section") or "").strip().lower()
    if "result" in cat or "admit" in cat or "hall" in cat:
        return "results_admit"
    if "key" in cat or "answer" in cat or "syl" in cat or "admission" in cat or "important" in cat or "doc" in cat:
        return "keys_syl_adm"
    return "latest"


def extract_post_dt(job, dates_items):
    jid = get_job_id(job)
    for k in ("publishedAt", "createdAt", "updatedAt", "fetchedAt", "scrapedAt", "date", "postDate", "addedOn", "date_ist"):
        dt = parse_any_date(job.get(k))
        if dt:
            return dt
    d_entry = dates_items.get(jid)
    if isinstance(d_entry, dict):
        for k in ("postDate", "post_date", "startDate", "applyStart", "updatedAt"):
            dt = parse_any_date(d_entry.get(k))
            if dt:
                return dt
    return NOW_IST


def collect_all_content_items():
    merged = {}
    for sf in sorted(glob.glob("jobs_content_*.json")):
        if sf == MANIFEST_FILE:
            continue
        items = unwrap_items_dict(load_json_safe(sf, {}))
        for k, v in items.items():
            if v:
                merged[str(k)] = v
    legacy_items = unwrap_items_dict(load_json_safe(LEGACY_CONTENT_FILE, {}))
    for k, v in legacy_items.items():
        if v:
            merged[str(k)] = v
    return merged


def measure_all_file_sizes(jobs_list, content_items, dates_items, links_items):
    """Computes exact serialized byte sizes of DB, split parts, maps, and each category shard."""
    valid_ids = {get_job_id(j) for j in jobs_list}
    live_jobs = [j for j in jobs_list if normalize_status(j) == "live"]

    sizes = {
        JOBS_DB_FILE: json_byte_size(jobs_list),
        PART1_FILE: json_byte_size([j for j in live_jobs if detect_bucket(j, "live") == "latest"]),
        PART2_FILE: json_byte_size([j for j in live_jobs if detect_bucket(j, "live") == "results_admit"]),
        PART3_FILE: json_byte_size([j for j in live_jobs if detect_bucket(j, "live") == "keys_syl_adm"]),
        DATES_FILE: json_byte_size(wrap_items_dict({k: v for k, v in dates_items.items() if k in valid_ids})),
        LINKS_FILE: json_byte_size(wrap_items_dict({k: v for k, v in links_items.items() if k in valid_ids})),
    }

    for bname, prefix in SHARD_PREFIXES.items():
        b_items = {}
        for j in jobs_list:
            if detect_bucket(j, normalize_status(j)) == bname:
                jid = get_job_id(j)
                if jid in content_items:
                    b_items[jid] = content_items[jid]
        sizes[f"{prefix}.json"] = json_byte_size(wrap_items_dict(b_items))

    return sizes


def prune_oldest_n_days(jobs_list, days_n, target_bucket=None):
    """
    Permanently removes posts belonging to the oldest `days_n` IST days.
    If target_bucket is specified (e.g., only 'latest' or 'review' shard was full),
    only prunes oldest 2 days from that full bucket; otherwise prunes globally across DB.
    Never drops total live posts below MIN_KEEP_LIVE_POSTS.
    """
    pool = [
        j for j in jobs_list
        if (target_bucket is None or detect_bucket(j, normalize_status(j)) == target_bucket)
    ]
    if not pool:
        return jobs_list, 0

    oldest_ts = min(j.get("_sortTs", NOW_IST.timestamp()) for j in pool)
    cutoff_ts = oldest_ts + (max(1, int(days_n)) * 86400)

    # Identify IDs to delete permanently
    drop_ids = set()
    for j in pool:
        if j.get("_sortTs", 0) < cutoff_ts:
            drop_ids.add(get_job_id(j))

    # Edge case: if all posts have exact same date timestamp, drop oldest 15% of that pool
    if not drop_ids and len(pool) > 5:
        sorted_pool = sorted(pool, key=lambda x: x.get("_sortTs", 0))
        cut_cnt = max(2, len(sorted_pool) // 6)
        for j in sorted_pool[:cut_cnt]:
            drop_ids.add(get_job_id(j))

    # Safety floor guard on live posts
    remaining = [j for j in jobs_list if get_job_id(j) not in drop_ids]
    rem_live = sum(1 for j in remaining if normalize_status(j) == "live")
    orig_live = sum(1 for j in jobs_list if normalize_status(j) == "live")
    if orig_live > MIN_KEEP_LIVE_POSTS and rem_live < MIN_KEEP_LIVE_POSTS:
        # Keep newest MIN_KEEP_LIVE_POSTS live posts safely
        live_sorted = sorted([j for j in jobs_list if normalize_status(j) == "live"], key=lambda x: x.get("_sortTs", 0), reverse=True)
        protected_ids = {get_job_id(j) for j in live_sorted[:MIN_KEEP_LIVE_POSTS]}
        drop_ids -= protected_ids
        remaining = [j for j in jobs_list if get_job_id(j) not in drop_ids]

    return remaining, len(jobs_list) - len(remaining)


def write_all_shards_and_legacy(jobs_list, content_items):
    buckets = {k: [] for k in SHARD_PREFIXES}
    for j in jobs_list:
        buckets[detect_bucket(j, normalize_status(j))].append(j)

    created_shards = {}
    manifest_shards = []

    for bucket_name, prefix in SHARD_PREFIXES.items():
        fname = f"{prefix}.json"
        b_items = {}
        for j in buckets[bucket_name]:
            jid = get_job_id(j)
            if jid and jid in content_items:
                b_items[jid] = content_items[jid]
                j["cf"] = fname
        sz = atomic_write_json(fname, wrap_items_dict(b_items), compact=True)
        created_shards[fname] = sz
        manifest_shards.append({
            "file": fname,
            "bucket": bucket_name,
            "count": len(b_items),
            "bytes": sz,
        })

    # Clean any stale rolled shard files
    for old_sf in glob.glob("jobs_content_*.json"):
        if old_sf != MANIFEST_FILE and old_sf not in created_shards:
            try:
                os.remove(old_sf)
            except Exception:
                pass

    # Safe legacy jobs_content.json strictly <= 650 KB (newest live prioritized)
    legacy_items = {}
    legacy_bytes = 64
    prioritized = sorted(jobs_list, key=lambda x: (0 if normalize_status(x) == "live" else 1))
    for j in prioritized:
        jid = get_job_id(j)
        if not jid or jid not in content_items:
            continue
        val = content_items[jid]
        eb = len(json.dumps({jid: val}, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
        if legacy_bytes + eb > LEGACY_HARD_CAP:
            continue
        legacy_items[jid] = val
        legacy_bytes += eb

    legacy_sz = atomic_write_json(LEGACY_CONTENT_FILE, wrap_items_dict(legacy_items), compact=True)

    manifest = {
        "version": 3,
        "schema": "wrapped_items",
        "updated_at": now_ist_str(),
        "total_sharded_items": sum(s["count"] for s in manifest_shards),
        "legacy_bytes": legacy_sz,
        "legacy_count": len(legacy_items),
        "shards": manifest_shards,
    }
    atomic_write_json(MANIFEST_FILE, manifest, compact=True)
    return created_shards, legacy_sz


def main():
    all_jobs = load_json_safe(JOBS_DB_FILE, [])
    if not isinstance(all_jobs, list) or not all_jobs:
        log("jobs_database.json is empty — nothing to do.")
        return 0

    dates_items = unwrap_items_dict(load_json_safe(DATES_FILE, {}))
    links_items = unwrap_items_dict(load_json_safe(LINKS_FILE, {}))
    content_items = collect_all_content_items()

    # Step 1: Deduplicate IDs + permanently wipe ONLY explicitly trashed/deleted posts (NO blind age deletion!)
    seen = set()
    kept = []
    trashed_purged = 0

    for job in all_jobs:
        if not isinstance(job, dict):
            continue
        jid = get_job_id(job)
        if not jid or jid in seen:
            continue
        seen.add(jid)

        st = normalize_status(job)
        if st == "trash":
            trashed_purged += 1
            continue

        job["status"] = st
        post_dt = extract_post_dt(job, dates_items)
        job["_sortTs"] = post_dt.timestamp()
        kept.append(job)

    kept.sort(key=lambda x: x.get("_sortTs", 0), reverse=True)

    # Step 2: Check Manual Override OR Smart Size-Triggered Auto-Purge
    manual_purged = 0
    auto_purge_triggered = False
    auto_purged_count = 0
    trigger_files = []

    if MANUAL_PURGE_FLAG:
        log(f"🔧 Manual override active: purge_oldest_2_days=TRUE (pruning oldest {PRUNE_DAYS_STEP} IST days permanently)...")
        kept, manual_purged = prune_oldest_n_days(kept, PRUNE_DAYS_STEP, target_bucket=None)

    # Measure ALL files BEFORE saving
    sizes_now = measure_all_file_sizes(kept, content_items, dates_items, links_items)
    oversized = {fn: sz for fn, sz in sizes_now.items() if sz >= AUTO_TRIGGER_BYTES}

    if oversized:
        # AUTOMATICALLY SWITCHES TO TRUE ONLY BECAUSE A FILE IS NEAR FULL!
        auto_purge_triggered = True
        trigger_files = [f"{fn} ({round(sz/1024, 1)}KB)" for fn, sz in oversized.items()]
        log(f"🚨 AUTO-TRIGGER = TRUE! File(s) near 1 MB limit: {trigger_files}. Permanently deleting oldest {PRUNE_DAYS_STEP} days...")

        max_loops = 12
        for _ in range(max_loops):
            cur_sizes = measure_all_file_sizes(kept, content_items, dates_items, links_items)
            worst_fn, worst_sz = max(cur_sizes.items(), key=lambda kv: kv[1])
            if worst_sz <= AUTO_TARGET_BYTES:
                break

            # If a specific content shard is full, prune oldest 2 days from that bucket; if global DB/dates/links is full, prune globally
            target_b = None
            for bname, prefix in SHARD_PREFIXES.items():
                if worst_fn == f"{prefix}.json":
                    target_b = bname
                    break

            kept, dropped = prune_oldest_n_days(kept, PRUNE_DAYS_STEP, target_bucket=target_b)
            auto_purged_count += dropped
            if dropped == 0:
                break

        log(f"✅ Auto-Prune complete: permanently removed {auto_purged_count} oldest post(s). AUTO-TRIGGER automatically reset to FALSE for next run!")
    else:
        max_fn, max_sz = max(sizes_now.items(), key=lambda kv: kv[1])
        log(f"✅ All files safe (largest: {max_fn} = {round(max_sz/1024, 1)} KB < {AUTO_TRIGGER_BYTES//1024} KB). AUTO-TRIGGER = FALSE (0 active posts deleted).")

    # Strip internal sort timestamp before saving
    for j in kept:
        j.pop("_sortTs", None)

    valid_ids = {get_job_id(j) for j in kept}
    orphans_removed = len([k for k in content_items if k not in valid_ids])
    clean_content = {k: v for k, v in content_items.items() if k in valid_ids}

    # Step 3: Write 4 Category Shards + Manifest + Safe Legacy jobs_content.json (<= 650 KB)
    created_shards, legacy_sz = write_all_shards_and_legacy(kept, clean_content)

    # Step 4: Save unified jobs_database.json + exact 3 scraper.yml split part files
    live_jobs = [j for j in kept if normalize_status(j) == "live"]
    review_jobs = [j for j in kept if normalize_status(j) == "review"]

    db_sz = atomic_write_json(JOBS_DB_FILE, kept, compact=True)
    atomic_write_json(PART1_FILE, [j for j in live_jobs if detect_bucket(j, "live") == "latest"], compact=True)
    atomic_write_json(PART2_FILE, [j for j in live_jobs if detect_bucket(j, "live") == "results_admit"], compact=True)
    atomic_write_json(PART3_FILE, [j for j in live_jobs if detect_bucket(j, "live") == "keys_syl_adm"], compact=True)

    # Step 5: True 0-Byte Permanent Purge on jobs_dates.json, jobs_links.json & google_jobs_schema.json
    clean_dates = {k: v for k, v in dates_items.items() if k in valid_ids}
    clean_links = {k: v for k, v in links_items.items() if k in valid_ids}
    atomic_write_json(DATES_FILE, wrap_items_dict(clean_dates), compact=True)
    atomic_write_json(LINKS_FILE, wrap_items_dict(clean_links), compact=True)

    if os.path.exists(SCHEMA_FILE):
        sc = load_json_safe(SCHEMA_FILE, {})
        if isinstance(sc, dict) and isinstance(sc.get("@graph"), list):
            sc["@graph"] = [
                n for n in sc["@graph"]
                if not isinstance(n, dict) or not n.get("identifier") or str(n.get("identifier")) in valid_ids
            ]
            atomic_write_json(SCHEMA_FILE, sc, compact=True)

    # Step 6: Save clean telemetry showing Auto-Trigger state + reset back to FALSE
    patch = {
        "unified_live_count": len(live_jobs),
        "unified_review_count": len(review_jobs),
        "content_shards_count": len(created_shards),
        "legacy_content_kb": round(legacy_sz / 1024.0, 1),
        "auto_prune_triggered_last_run": auto_purge_triggered,
        "auto_prune_reset_to_false": True,
        "auto_prune_deleted_count": auto_purged_count + manual_purged,
        "auto_prune_trigger_files": trigger_files,
        "last_shard_guard_ist": now_ist_str(),
    }
    try:
        with open("/tmp/sn_shard_admin_patch.json", "w", encoding="utf-8") as pf:
            json.dump(patch, pf, ensure_ascii=False, indent=2)
    except Exception:
        pass

    adm = load_json_safe(ADMIN_BOXES_FILE, {})
    if isinstance(adm, dict):
        adm.update(patch)
        atomic_write_json(ADMIN_BOXES_FILE, adm, compact=False)

    log(
        f"📊 Summary | Live={len(live_jobs)} | Review={len(review_jobs)} | "
        f"TrashedPurged={trashed_purged} | AutoTrigger={auto_purge_triggered} (Deleted={auto_purged_count}, ResetToFalse=True) | "
        f"ManualPurged={manual_purged} | Orphans={orphans_removed} | "
        f"DB={round(db_sz/1024,1)}KB | Legacy={round(legacy_sz/1024,1)}KB | "
        f"Shards={ {k: f'{round(v/1024,1)}KB' for k,v in created_shards.items()} }"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
# ==================== END OF JOBS_SHARD_AUTO_CLEANER.PY (v3.0) ====================
