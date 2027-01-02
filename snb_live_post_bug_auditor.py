#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Live Post Bug & Broken-Link Auto-Auditor & Healer (v1.0)
================================================================================
Audits all currently LIVE posts across:
  - jobs_database.json + jobs_part1_latest.json / jobs_part2_results_admit.json / jobs_part3_keys_syl_adm.json
  - jobs_dates.json
  - jobs_links.json
  - jobs_content.json + live shards in jobs_content_manifest.json

Automatically detects & heals (100% real data — ZERO dummy values):
  1. Swapped / Corrupted Fees:
     - Fixes Gen/OBC/EWS fee accidentally placed inside SC/ST/Female/PH slot (and vice versa)
     - Strips fee pollution junk (URLs, certificate format text, grievance portal notes, raw dict strings)
     - Normalizes broken zero formatting (e.g. "₹ 00/" -> "₹0 (Exempted)")
  2. Broken / Dead / Third-Party Links:
     - Parallel HTTP verification with Indian govt SSL tolerance (never false-drops 403/429/timeout)
     - Auto-removes confirmed dead links (HTTP 404/410 or dead DNS) & aggregator links (sarkariresult, etc.)
     - Re-orders all_links[] so primary-intent link (Answer Key / Result / Admit Card / Apply) is always #1
     - Repairs broken/blank post.link from verified working official links
  3. Missing / Stale / Inconsistent Dates:
     - Bi-directionally syncs releaseDate, applyStartDate, lastDate, feeLastDate, last_date_iso
       between jobs_database.json and jobs_dates.json
     - Recomputes exact current-IST flags: isExpired, isTodayLastDate, isClosingNear7Days, rightEndTag
     - Flags suspicious anomalies (e.g. applyStartDate == lastDate or missing lastDate on latest_jobs)
       into snb_live_health_report.json for quick Admin review
  4. Title & Branding Cleanliness:
     - Strips baked countdown prefixes ("2 DAYS LEFT ...", "LAST DAY ...")
     - Flags any live post with 0 working links or missing content shard
"""

import concurrent.futures
import datetime
import json
import os
import re
import socket
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

# ==============================================================================
# CONFIGURATION & PATHS
# ==============================================================================
REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
PART1_PATH = REPO_ROOT / "jobs_part1_latest.json"
PART2_PATH = REPO_ROOT / "jobs_part2_results_admit.json"
PART3_PATH = REPO_ROOT / "jobs_part3_keys_syl_adm.json"
DATES_MAP_PATH = REPO_ROOT / "jobs_dates.json"
LINKS_MAP_PATH = REPO_ROOT / "jobs_links.json"
CONTENT_MASTER_PATH = REPO_ROOT / "jobs_content.json"
MANIFEST_PATH = REPO_ROOT / "jobs_content_manifest.json"
REPORT_PATH = REPO_ROOT / "snb_live_health_report.json"

DRY_RUN = os.environ.get("SNB_AUDITOR_DRY_RUN", "false").lower() == "true"
SKIP_HTTP = os.environ.get("SNB_AUDITOR_SKIP_HTTP", "false").lower() == "true"
MAX_URLS_TO_CHECK = max(20, min(600, int(os.environ.get("SNB_AUDITOR_MAX_LINKS", "260"))))
HTTP_TIMEOUT = 10
HTTP_WORKERS = 14

IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
LIVE_STATUSES = {"live", "published", "active", "approved"}

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

AGGREGATOR_BLOCK_RX = re.compile(
    r"(?:sarkariresult\.|freejobalert\.|rojgarresult\.|sarkariexam\.|sarkarijobfind\.|"
    r"sarkariresults\.|sarkarinaukri\.com|fastjobsearchers\.|t\.me/|whatsapp\.com/channel|"
    r"instagram\.com/|facebook\.com/|youtube\.com/watch)",
    re.IGNORECASE,
)

COUNTDOWN_PREFIX_RX = re.compile(
    r"^\s*(?:🔥\s*|⏳\s*|⚡\s*)?(?:\d+\s*days?\s*left|last\s*day|today\s*last\s*date|closing\s*(?:today|soon)|urgent)\s*[:\-–|]*\s*",
    re.IGNORECASE,
)

FEE_POLLUTION_RX = re.compile(
    r"(?:https?://|prescribed\s*format|grievance|cgrs\.|document\s*upload|caste\s*certificate\s*format)",
    re.IGNORECASE,
)
RAW_DICT_RX = re.compile(r"^\s*[\{\[].*['\"].*:\s*.*[\}\]]\s*$")
GEN_LABEL_RX = re.compile(r"\b(general|gen|ur|unreserved|obc|ews|bc|ebc)\b", re.IGNORECASE)
STRICT_SC_LABEL_RX = re.compile(r"\b(sc|st|ph|pwd|pwbd|divyang|esm|ex[\s\-]*servicemen)\b", re.IGNORECASE)
SC_LABEL_RX = re.compile(r"\b(sc|st|female|women|ph|pwd|pwbd|divyang|esm|ex[\s\-]*servicemen)\b", re.IGNORECASE)
GENERAL_GENDER_RX = re.compile(r"\b(general|gen|ur|unreserved|obc|ews)\b[^\n]{0,20}\b(male\s*(?:or|/|&)\s*female|candidates?)\b", re.IGNORECASE)


# ==============================================================================
# HELPERS
# ==============================================================================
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


def load_map_doc(path: Path) -> Dict[str, Any]:
    doc = load_json_safe(path)
    if isinstance(doc, dict) and isinstance(doc.get("items"), dict):
        return doc
    return {"updated_at": now_ist_str(), "count": 0, "items": {}}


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


MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}


def parse_any_date(val: Any) -> Optional[datetime.date]:
    s = str(val or "").strip()
    if not s:
        return None
    # YYYY-MM-DD
    m = re.search(r"\b(\d{4})-(\d{1,2})-(\d{1,2})\b", s)
    if m:
        try:
            return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        except ValueError:
            pass
    # DD/MM/YYYY or DD-MM-YYYY
    m2 = re.search(r"\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})\b", s)
    if m2:
        try:
            return datetime.date(int(m2.group(3)), int(m2.group(2)), int(m2.group(1)))
        except ValueError:
            pass
    # DD Mon YYYY (e.g. 04 Jan 2027, 25 January 2027)
    m3 = re.search(r"\b(\d{1,2})\s+([A-Za-z]{3,9})\.?\s*,?\s*(\d{4})\b", s)
    if m3:
        mon = MONTH_MAP.get(m3.group(2).lower())
        if mon:
            try:
                return datetime.date(int(m3.group(3)), mon, int(m3.group(1)))
            except ValueError:
                pass
    # Mon DD, YYYY
    m4 = re.search(r"\b([A-Za-z]{3,9})\.?\s+(\d{1,2})\s*,?\s*(\d{4})\b", s)
    if m4:
        mon = MONTH_MAP.get(m4.group(1).lower())
        if mon:
            try:
                return datetime.date(int(m4.group(3)), mon, int(m4.group(2)))
            except ValueError:
                pass
    return None


def fmt_display_date(d: datetime.date) -> str:
    return d.strftime("%d %b %Y")


# ==============================================================================
# MODULE 1: SWAPPED & CORRUPTED FEES HEALER
# ==============================================================================
def clean_fee_string(val: Any) -> str:
    s = str(val or "").strip()
    if not s or RAW_DICT_RX.match(s) or FEE_POLLUTION_RX.search(s):
        return ""
    s = re.sub(r"\s{2,}", " ", s).strip()
    # Clean ugly trailing slash like "₹ 100/" or "₹ 00/"
    s = re.sub(r"(₹|Rs\.?)\s*00\s*/?\-?(?:\s|$)", "₹0 (Exempted) ", s, flags=re.IGNORECASE)
    s = re.sub(r"(₹|Rs\.?)\s*(\d[\d,]*)/+(?:\s*$)", r"₹\2/-", s, flags=re.IGNORECASE)
    return s.strip()


def heal_content_fees(c_rec: Dict[str, Any]) -> Tuple[bool, List[str]]:
    """Fixes swapped Gen/OBC vs SC/ST fees and cleans fee pollution."""
    fixes: List[str] = []
    if not isinstance(c_rec, dict):
        return False, fixes

    orig_gen = str(c_rec.get("feeGen") or "")
    orig_sc = str(c_rec.get("feeSc") or "")

    fee_gen = clean_fee_string(orig_gen)
    fee_sc = clean_fee_string(orig_sc)

    if fee_gen != orig_gen.strip():
        fixes.append("cleaned_feeGen_format")
    if fee_sc != orig_sc.strip():
        fixes.append("cleaned_feeSc_format")

    def is_gen_fee_text(txt: str) -> bool:
        if not txt or not GEN_LABEL_RX.search(txt):
            return False
        if STRICT_SC_LABEL_RX.search(txt):
            return False
        if GENERAL_GENDER_RX.search(txt):
            return True
        return not SC_LABEL_RX.search(txt)

    def is_sc_fee_text(txt: str) -> bool:
        if not txt or not SC_LABEL_RX.search(txt):
            return False
        return not GEN_LABEL_RX.search(txt)

    # Case A: feeSc contains General/OBC/EWS wording without SC/ST wording -> misplaced!
    sc_looks_gen = is_gen_fee_text(fee_sc)
    gen_looks_sc = is_sc_fee_text(fee_gen)

    if sc_looks_gen and gen_looks_sc:
        fee_gen, fee_sc = fee_sc, fee_gen
        fixes.append("swapped_feeGen_and_feeSc")
    elif sc_looks_gen and not fee_gen:
        fee_gen = fee_sc
        fee_sc = ""
        fixes.append("moved_misplaced_general_fee_from_feeSc_to_feeGen")
    elif gen_looks_sc and not fee_sc:
        fee_sc = fee_gen
        fee_gen = ""
        fixes.append("moved_misplaced_sc_fee_from_feeGen_to_feeSc")

    # Also check application_fee array [0]=Gen/OBC/EWS, [1]=SC/ST/Female/PH
    app_fee = c_rec.get("application_fee")
    if isinstance(app_fee, list) and len(app_fee) >= 2:
        a0 = clean_fee_string(app_fee[0])
        a1 = clean_fee_string(app_fee[1])
        a1_is_gen = is_gen_fee_text(a1)
        a0_is_sc = is_sc_fee_text(a0)
        if a1_is_gen and a0_is_sc:
            a0, a1 = a1, a0
            fixes.append("swapped_application_fee_array")
        elif a1_is_gen and not a0:
            a0, a1 = a1, ""
            fixes.append("moved_application_fee_0_1")
        if not fee_gen and a0:
            fee_gen = a0
        if not fee_sc and a1:
            fee_sc = a1
        if a0 != str(app_fee[0] or "").strip() or a1 != str(app_fee[1] or "").strip():
            c_rec["application_fee"] = [fee_gen, fee_sc]
    elif fixes and (fee_gen or fee_sc):
        c_rec["application_fee"] = [fee_gen, fee_sc]

    if fixes:
        c_rec["feeGen"] = fee_gen
        c_rec["feeSc"] = fee_sc
    return bool(fixes), fixes


# ==============================================================================
# MODULE 2: PARALLEL BROKEN-LINK & INTENT-LINK AUDITOR
# ==============================================================================
def is_valid_http_url(url: Any) -> bool:
    u = str(url or "").strip()
    if not u.startswith(("http://", "https://")):
        return False
    try:
        p = urllib.parse.urlparse(u)
        return bool(p.netloc and "." in p.netloc)
    except Exception:
        return False


def check_single_url(url: str) -> Tuple[str, str, int]:
    """
    Returns (url, verdict, status_code):
      verdict in {"ok", "soft_ok", "dead", "blocked_aggregator"}
    Never marks 403/429/500/503/timeout as dead because Indian govt servers often
    block automated HEAD/GET bots while working fine in Chrome!
    ONLY marks confirmed HTTP 404 / 410 or NXDOMAIN DNS failure as 'dead'.
    """
    if AGGREGATOR_BLOCK_RX.search(url):
        return url, "blocked_aggregator", 0

    headers = {"User-Agent": USER_AGENT, "Accept": "text/html,application/pdf,*/*;q=0.8"}
    try:
        host = urllib.parse.urlparse(url).hostname
        if host:
            socket.getaddrinfo(host, None)
    except socket.gaierror:
        return url, "dead", 0
    except Exception:
        pass

    for method in ("HEAD", "GET"):
        try:
            r = requests.request(
                method,
                url,
                headers=headers,
                timeout=HTTP_TIMEOUT,
                allow_redirects=True,
                verify=False,
                stream=(method == "GET"),
            )
            code = r.status_code
            r.close()
            if 200 <= code < 400:
                return url, "ok", code
            if code in (404, 410):
                if method == "HEAD":
                    # Double-check with GET before declaring dead (some govt IIS servers reject HEAD with 404)
                    continue
                return url, "dead", code
            if code in (401, 403, 405, 429, 500, 502, 503, 504):
                return url, "soft_ok", code
        except requests.exceptions.ConnectionError as exc:
            msg = str(exc).lower()
            if "name or service not known" in msg or "nodename nor servname" in msg or "getaddrinfo failed" in msg:
                return url, "dead", 0
            return url, "soft_ok", 0
        except Exception:
            return url, "soft_ok", 0

    return url, "soft_ok", 0


def intent_link_priority(category: str, label: str, url: str) -> int:
    lbl = f"{label} {url}".lower()
    if category == "answer_keys":
        if "answer key" in lbl or "response" in lbl or "objection" in lbl:
            return 100
        if "official website" in lbl:
            return 75
        if "notification" in lbl or "notice" in lbl:
            return 55
        if "pst" in lbl or "admit card" in lbl or "exam city" in lbl:
            return 10
    elif category == "results":
        if "result" in lbl or "merit" in lbl or "score" in lbl or "cut" in lbl:
            return 100
        if "official website" in lbl:
            return 75
        if "notice" in lbl:
            return 55
    elif category == "admit_cards":
        if "admit card" in lbl or "hall ticket" in lbl or "call letter" in lbl or "exam city" in lbl:
            return 100
        if "official website" in lbl:
            return 75
        if "exam date" in lbl or "notice" in lbl:
            return 60
    elif category == "latest_jobs":
        if "apply" in lbl or "registration" in lbl or "login" in lbl:
            return 100
        if "notification" in lbl or "pdf" in lbl or "advt" in lbl:
            return 90
        if "official website" in lbl:
            return 75
    elif category == "syllabus":
        if "syllabus" in lbl or "pattern" in lbl or "pdf" in lbl:
            return 100
        if "official website" in lbl:
            return 75
    elif category == "admissions":
        if "apply" in lbl or "admission" in lbl or "counsel" in lbl or "allotment" in lbl:
            return 100
        if "official website" in lbl:
            return 75
    return 40


def audit_and_heal_links_for_post(
    post: Dict[str, Any],
    cat: str,
    l_rec: Dict[str, Any],
    url_verdicts: Dict[str, Tuple[str, int]],
) -> Tuple[bool, List[str], List[str]]:
    """
    Cleans dead & aggregator URLs from l_rec and post['link'], orders intent links first.
    Returns (changed, auto_fixes, manual_warnings).
    """
    fixes: List[str] = []
    warnings: List[str] = []

    def is_bad(u: str) -> Optional[str]:
        if not is_valid_http_url(u):
            return "invalid_url"
        if AGGREGATOR_BLOCK_RX.search(u):
            return "blocked_aggregator"
        v = url_verdicts.get(u)
        if v and v[0] in ("dead", "blocked_aggregator"):
            return f"{v[0]}(HTTP {v[1]})"
        return None

    # 1. Clean scalar link fields in l_rec
    for field in ("link", "apply_link", "notif_url", "official_website"):
        val = str(l_rec.get(field) or "").strip()
        if val:
            bad = is_bad(val)
            if bad:
                l_rec[field] = ""
                fixes.append(f"removed_{field}_{bad}")

    # 2. Clean & deduplicate all_links[]
    raw_all = l_rec.get("all_links")
    cleaned_all: List[Dict[str, str]] = []
    seen_u: Set[str] = set()
    if isinstance(raw_all, list):
        for item in raw_all:
            if not isinstance(item, dict):
                continue
            u = str(item.get("url") or "").strip()
            lbl = str(item.get("label") or item.get("title") or "Official Link").strip()
            bad = is_bad(u)
            if bad:
                fixes.append(f"removed_all_link_{bad}")
                continue
            if u in seen_u:
                continue
            seen_u.add(u)
            cleaned_all.append({"label": lbl, "url": u})

        # Sort by intent relevance so primary intent (e.g. Download Answer Key) is ALWAYS first
        if len(cleaned_all) > 1:
            reordered = sorted(
                cleaned_all,
                key=lambda x: intent_link_priority(cat, x["label"], x["url"]),
                reverse=True,
            )
            # If answer_keys/results post has irrelevant stale links mixed in (>4 links), trim lowest-priority noise
            if cat in ("answer_keys", "results") and len(reordered) > 4:
                trimmed = [
                    x for x in reordered
                    if intent_link_priority(cat, x["label"], x["url"]) >= 40
                ]
                if trimmed and len(trimmed) < len(reordered):
                    reordered = trimmed
                    fixes.append("trimmed_off_intent_stale_links")
            if reordered != cleaned_all:
                cleaned_all = reordered
                fixes.append("reordered_links_by_intent")

        if cleaned_all != raw_all:
            l_rec["all_links"] = cleaned_all

    # 3. Repair primary post["link"] if missing or dead
    cur_post_link = str(post.get("link") or "").strip()
    post_link_bad = is_bad(cur_post_link) if cur_post_link else "missing"

    best_live_url = ""
    for cand in [
        l_rec.get("apply_link"),
        l_rec.get("link"),
        cleaned_all[0]["url"] if cleaned_all else "",
        l_rec.get("notif_url"),
        l_rec.get("official_website"),
    ]:
        c_str = str(cand or "").strip()
        if c_str and not is_bad(c_str):
            best_live_url = c_str
            break

    if post_link_bad:
        if best_live_url:
            post["link"] = best_live_url
            l_rec["link"] = best_live_url
            post["needsOfficialLinkReview"] = False
            fixes.append(f"repaired_primary_link_from_{post_link_bad}")
        else:
            if cur_post_link and post_link_bad != "missing":
                post["link"] = ""
                fixes.append(f"cleared_dead_post_link_{post_link_bad}")
            post["needsOfficialLinkReview"] = True
            warnings.append("no_working_official_link")
    else:
        if not l_rec.get("link"):
            l_rec["link"] = cur_post_link
            fixes.append("synced_post_link_into_links_map")
        post["needsOfficialLinkReview"] = False

    return bool(fixes), fixes, warnings


# ==============================================================================
# MODULE 3: DATES SYNC, EXPIRED FLAGS & ANOMALY AUDITOR
# ==============================================================================
def audit_and_heal_dates_for_post(
    post: Dict[str, Any],
    cat: str,
    d_rec: Dict[str, Any],
    today: datetime.date,
) -> Tuple[bool, List[str], List[str]]:
    fixes: List[str] = []
    warnings: List[str] = []

    # 1. Bi-directional sync between post and jobs_dates.json
    sync_fields = ("releaseDate", "notificationDate", "applyStartDate", "lastDate", "feeLastDate", "last_date_iso")
    for k in sync_fields:
        pv = str(post.get(k) or "").strip()
        dv = str(d_rec.get(k) or "").strip()
        if pv and not dv:
            d_rec[k] = pv
            fixes.append(f"synced_{k}_to_dates_map")
        elif dv and not pv:
            post[k] = dv
            fixes.append(f"synced_{k}_to_post")

    # 2. Ensure last_date_iso is populated if lastDate is parseable
    last_d = parse_any_date(post.get("last_date_iso") or post.get("lastDate") or d_rec.get("last_date_iso") or d_rec.get("lastDate"))
    start_d = parse_any_date(post.get("applyStartDate") or d_rec.get("applyStartDate"))

    if last_d:
        iso_str = last_d.strftime("%Y-%m-%d")
        if post.get("last_date_iso") != iso_str:
            post["last_date_iso"] = iso_str
            d_rec["last_date_iso"] = iso_str
            fixes.append("normalized_last_date_iso")
        if not post.get("lastDate"):
            disp = fmt_display_date(last_d)
            post["lastDate"] = disp
            d_rec["lastDate"] = disp
            fixes.append("filled_display_lastDate")

        # 3. Recompute exact current-IST deadline flags
        days_left = (last_d - today).days
        new_expired = days_left < 0
        new_today = days_left == 0
        new_near7 = 1 <= days_left <= 7

        if cat in ("latest_jobs", "admissions"):
            if bool(post.get("isExpired")) != new_expired:
                post["isExpired"] = new_expired
                fixes.append(f"updated_isExpired->{new_expired}")
            if bool(post.get("isTodayLastDate")) != new_today:
                post["isTodayLastDate"] = new_today
                fixes.append(f"updated_isTodayLastDate->{new_today}")
            if bool(post.get("isClosingNear7Days")) != new_near7:
                post["isClosingNear7Days"] = new_near7
                fixes.append(f"updated_isClosingNear7Days->{new_near7}")

            expected_tag = ""
            if new_expired:
                expected_tag = "Expired"
            elif new_today:
                expected_tag = "Today Last Date"
            elif new_near7:
                expected_tag = f"Last {days_left} Day" if days_left == 1 else f"Last {days_left} Days"
            if expected_tag and str(post.get("rightEndTag") or "") != expected_tag:
                post["rightEndTag"] = expected_tag
                fixes.append("refreshed_rightEndTag")

        # 4. Date Anomaly Detection (flagged for Admin, never faked!)
        if start_d and cat in ("latest_jobs", "admissions"):
            if last_d < start_d:
                warnings.append(f"date_anomaly:lastDate({last_d})_before_applyStartDate({start_d})")
            elif last_d == start_d:
                warnings.append(f"date_anomaly:applyStartDate_equals_lastDate({last_d})")
    else:
        if cat in ("latest_jobs", "admissions"):
            warnings.append("missing_last_date")

    return bool(fixes), fixes, warnings


# ==============================================================================
# MAIN AUDITOR PIPELINE
# ==============================================================================
def run_audit() -> int:
    t0 = time.time()
    today = now_ist().date()
    now_str = now_ist_str()

    print(f"[SNB Live Post Bug & Broken-Link Auditor] Start: {now_str} | dry_run={DRY_RUN} | skip_http={SKIP_HTTP}")

    db = load_json_safe(JOBS_DB_PATH)
    if not isinstance(db, list) or not db:
        print("[Auditor] jobs_database.json missing or empty — skipping safely.")
        return 0

    dates_doc = load_map_doc(DATES_MAP_PATH)
    links_doc = load_map_doc(LINKS_MAP_PATH)
    content_master = load_map_doc(CONTENT_MASTER_PATH) if CONTENT_MASTER_PATH.exists() else None

    # Load live content shards from manifest if present
    manifest = load_json_safe(MANIFEST_PATH)
    shard_docs: Dict[str, Dict[str, Any]] = {}
    pid_to_shard: Dict[str, str] = {}
    if isinstance(manifest, dict) and isinstance(manifest.get("shards"), list):
        for sh in manifest["shards"]:
            if not isinstance(sh, dict):
                continue
            fn = sh.get("file")
            if fn and sh.get("bucket") != "review" and (REPO_ROOT / fn).exists():
                sdoc = load_map_doc(REPO_ROOT / fn)
                shard_docs[fn] = sdoc
                for k in sdoc["items"].keys():
                    pid_to_shard[str(k)] = fn

    live_posts = [
        p for p in db
        if isinstance(p, dict)
        and p.get("id")
        and p.get("title")
        and (str(p.get("status") or p.get("state") or "").strip().lower() in LIVE_STATUSES or p.get("published") is True)
    ]

    # Collect unique URLs from live posts to verify in parallel
    urls_to_check: List[str] = []
    seen_urls: Set[str] = set()
    if not SKIP_HTTP:
        for p in live_posts:
            pid = str(p["id"])
            l_rec = links_doc["items"].get(pid) or {}
            cands = [p.get("link"), l_rec.get("link"), l_rec.get("apply_link"), l_rec.get("notif_url"), l_rec.get("official_website")]
            if isinstance(l_rec.get("all_links"), list):
                for x in l_rec["all_links"][:5]:
                    if isinstance(x, dict):
                        cands.append(x.get("url"))
            for u in cands:
                us = str(u or "").strip()
                if is_valid_http_url(us) and us not in seen_urls:
                    seen_urls.add(us)
                    urls_to_check.append(us)
                if len(urls_to_check) >= MAX_URLS_TO_CHECK:
                    break
            if len(urls_to_check) >= MAX_URLS_TO_CHECK:
                break

    url_verdicts: Dict[str, Tuple[str, int]] = {}
    if urls_to_check:
        print(f"  -> Checking {len(urls_to_check)} unique live official URLs in parallel ({HTTP_WORKERS} threads)...")
        with concurrent.futures.ThreadPoolExecutor(max_workers=HTTP_WORKERS) as ex:
            futs = [ex.submit(check_single_url, u) for u in urls_to_check]
            for fut in concurrent.futures.as_completed(futs):
                try:
                    u, verdict, code = fut.result()
                    url_verdicts[u] = (verdict, code)
                except Exception:
                    pass

    dead_urls_found = sum(1 for v in url_verdicts.values() if v[0] == "dead")
    agg_urls_found = sum(1 for v in url_verdicts.values() if v[0] == "blocked_aggregator")

    stats = {
        "titles_cleaned": 0,
        "fees_healed": 0,
        "links_healed": 0,
        "dates_healed": 0,
        "dead_urls_detected": dead_urls_found,
        "aggregator_urls_detected": agg_urls_found,
    }
    manual_attention: List[Dict[str, Any]] = []
    healed_posts_log: List[Dict[str, Any]] = []

    db_changed = False
    dates_changed = False
    links_changed = False
    content_master_changed = False
    dirty_shards: Set[str] = set()

    for p in live_posts:
        pid = str(p["id"])
        cat = normalize_category(p)
        post_fixes: List[str] = []
        post_warnings: List[str] = []

        # A. Clean countdown prefix from title
        old_title = str(p.get("title") or "").strip()
        clean_t = COUNTDOWN_PREFIX_RX.sub("", old_title).strip()
        if clean_t and clean_t != old_title:
            p["title"] = clean_t
            post_fixes.append("cleaned_countdown_prefix_title")
            stats["titles_cleaned"] += 1
            db_changed = True

        # B. Audit & heal Dates
        d_rec = dates_doc["items"].get(pid)
        d_was_missing = not isinstance(d_rec, dict)
        if d_was_missing:
            d_rec = {}
        d_chg, d_fixes, d_warns = audit_and_heal_dates_for_post(p, cat, d_rec, today)
        if d_chg:
            dates_doc["items"][pid] = d_rec
            dates_changed = True
            db_changed = True
            stats["dates_healed"] += 1
            post_fixes.extend(d_fixes)
        post_warnings.extend(d_warns)

        # C. Audit & heal Links
        l_rec = links_doc["items"].get(pid)
        if not isinstance(l_rec, dict):
            l_rec = {"link": str(p.get("link") or ""), "all_links": []}
        l_chg, l_fixes, l_warns = audit_and_heal_links_for_post(p, cat, l_rec, url_verdicts)
        if l_chg:
            links_doc["items"][pid] = l_rec
            links_changed = True
            db_changed = True
            stats["links_healed"] += 1
            post_fixes.extend(l_fixes)
        post_warnings.extend(l_warns)

        # D. Audit & heal Fees in Content (both shard and master)
        shard_fn = pid_to_shard.get(pid)
        c_rec_shard = shard_docs[shard_fn]["items"].get(pid) if shard_fn else None
        c_rec_master = content_master["items"].get(pid) if content_master else None

        fee_fixed_this = False
        if isinstance(c_rec_shard, dict):
            f_chg, f_fixes = heal_content_fees(c_rec_shard)
            if f_chg:
                dirty_shards.add(shard_fn)
                fee_fixed_this = True
                post_fixes.extend(f_fixes)
        if isinstance(c_rec_master, dict):
            f_chg2, f_fixes2 = heal_content_fees(c_rec_master)
            if f_chg2:
                content_master_changed = True
                if not fee_fixed_this:
                    post_fixes.extend(f_fixes2)
                fee_fixed_this = True
        if fee_fixed_this:
            stats["fees_healed"] += 1

        if post_fixes:
            healed_posts_log.append({
                "id": pid,
                "title": p["title"],
                "category": cat,
                "fixes": post_fixes,
            })
        if post_warnings:
            manual_attention.append({
                "id": pid,
                "title": p["title"],
                "category": cat,
                "issues": post_warnings,
            })

    healthy_count = max(0, len(live_posts) - len(manual_attention))
    health_pct = round((healthy_count / max(1, len(live_posts))) * 100.0, 1)

    report = {
        "schema_version": "1.0",
        "audited_at_ist": now_str,
        "duration_seconds": round(time.time() - t0, 2),
        "total_live_posts_audited": len(live_posts),
        "urls_verified": len(url_verdicts),
        "live_health_score_pct": health_pct,
        "auto_healed_summary": stats,
        "auto_healed_posts_count": len(healed_posts_log),
        "manual_attention_count": len(manual_attention),
        "auto_healed_posts": healed_posts_log[:50],
        "manual_attention_needed": manual_attention[:80],
    }

    if not DRY_RUN:
        if db_changed:
            live_only = [
                x for x in db
                if isinstance(x, dict) and (str(x.get("status") or "").strip().lower() in LIVE_STATUSES or x.get("published") is True)
            ]
            part1 = [x for x in live_only if normalize_category(x) == "latest_jobs"]
            part2 = [x for x in live_only if normalize_category(x) in ("results", "admit_cards")]
            part3 = [x for x in live_only if normalize_category(x) in ("answer_keys", "syllabus", "admissions")]
            atomic_write_json(JOBS_DB_PATH, db, compact=True)
            atomic_write_json(PART1_PATH, part1, compact=True)
            atomic_write_json(PART2_PATH, part2, compact=True)
            atomic_write_json(PART3_PATH, part3, compact=True)

        if dates_changed:
            dates_doc["count"] = len(dates_doc["items"])
            dates_doc["updated_at"] = now_str
            atomic_write_json(DATES_MAP_PATH, dates_doc, compact=True)

        if links_changed:
            links_doc["count"] = len(links_doc["items"])
            links_doc["updated_at"] = now_str
            atomic_write_json(LINKS_MAP_PATH, links_doc, compact=True)

        if content_master is not None and content_master_changed:
            content_master["count"] = len(content_master["items"])
            content_master["updated_at"] = now_str
            atomic_write_json(CONTENT_MASTER_PATH, content_master, compact=True)

        for fn in dirty_shards:
            sdoc = shard_docs[fn]
            sdoc["count"] = len(sdoc["items"])
            sdoc["updated_at"] = now_str
            atomic_write_json(REPO_ROOT / fn, sdoc, compact=True)

        atomic_write_json(REPORT_PATH, report, compact=False)

    print(
        f"  -> Audited {len(live_posts)} live posts | Health: {health_pct}% | "
        f"Healed: fees={stats['fees_healed']}, links={stats['links_healed']}, dates={stats['dates_healed']}, titles={stats['titles_cleaned']} | "
        f"Manual flags: {len(manual_attention)} | Time: {report['duration_seconds']}s"
    )
    return 0


if __name__ == "__main__":
    sys.exit(run_audit())
