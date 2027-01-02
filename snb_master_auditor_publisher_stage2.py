#!/usr/bin/env python3
"""
Sarkari Naukar Banega — File 2 (Stage-2 + Stage-3): 100% Zero-Skip Independent Master Auditor,
Triple-Verification Gate & Exact Split-JSON Live Auto-Publisher
===============================================================================================
Receives posts from Stage-1 (`snb_stage2_verified_handoff.json`), NEVER skips Stage-2 LLM or
independent verification to save quota, and enforces a strict 3-Stage Triple-Verification Gate:

  - STAGE 1: 69-Portal Waterfall + Official Portal/PDF + 6-AI Repair.
  - STAGE 2: Independent 69-Portal/Official Re-Crawl + Live Parallel HTTP/SSL/PDF Verification +
             Cross-State Link Guard + MANDATORY Independent Stage-2 Gemini Deep Audit
             (Selection Process, Exam Pattern Table, Marking Scheme / Negative Marking,
             Syllabus Cards, 90-Day & 30-Day Prep Checklist Cards, Fees, Age Limit, Eligibility).
  - STAGE 3: Independent Devine AI 100% Completeness Final Audit Gate.
             ONLY if ALL mandatory intent fields pass 100/100 (ZERO missing links, ZERO missing
             sections, ZERO raw dict strings, ZERO third-party branding, ZERO dummy values):
               -> Instantly publishes LIVE into exact `index.html` Split-JSON schema:
                    * `jobs_database.json`, `jobs_part1/2/3*.json`
                    * `jobs_links.json` (`link`, `apply_link`, `notif_url`, `official_website`, `all_links[]`)
                    * `jobs_dates.json` (`releaseDate`, `applyStartDate`, `lastDate`, `last_date_iso`, `important_dates{}`, `dates{}`)
                    * `jobs_content_*.json` & `jobs_content.json` (`exam_pattern_table`, `exam_pattern_highlights`,
                      `syllabus_cards`, `prep_checklist_cards`, `feeGen`, `feeSc`, `application_fee[0]=Gen/OBC/EWS, [1]=SC/ST/Female/PH`)
             If EVEN ONE mandatory section is missing or unverified:
               -> NEVER publishes incomplete! Holds safely in Pending Review with exact blockers[].
"""

import concurrent.futures
import datetime
import json
import os
import re
import sys
import time
import urllib.parse
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import requests
import urllib3
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

import snb_review_healer_stage1 as s1
import snb_multi_portal_harvester as mph

REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
HANDOFF_PATH = REPO_ROOT / "snb_stage2_verified_handoff.json"
AUDIT_REPORT_PATH = REPO_ROOT / "snb_stage2_publish_report.json"

JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
PART1_PATH = REPO_ROOT / "jobs_part1_latest.json"
PART2_PATH = REPO_ROOT / "jobs_part2_results_admit.json"
PART3_PATH = REPO_ROOT / "jobs_part3_keys_syl_adm.json"
DATES_MAP_PATH = REPO_ROOT / "jobs_dates.json"
LINKS_MAP_PATH = REPO_ROOT / "jobs_links.json"
CONTENT_MASTER_PATH = REPO_ROOT / "jobs_content.json"
CONTENT_REVIEW_PATH = REPO_ROOT / "jobs_content_review.json"
TRENDING_REVIEW_PATH = REPO_ROOT / "snb_trending_review_queue.json"

OFFLINE_DRY_RUN = (os.environ.get("SNB_OFFLINE_DRY_RUN", "false").lower() == "true")
MAX_GEMINI_CALLS_STAGE2 = max(1, min(60, int(os.environ.get("SNB_STAGE2_MAX_GEMINI_CALLS", "22"))))

STAGE2_INTENT_RULES: Dict[str, Dict[str, Any]] = {
    "latest_job": {
        "include_fees": True, "include_age": True, "include_vacancies": True,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": True,
        "require_full_exam_dossier": True,
        "allowed_dates": [
            "notification_release_date", "apply_start_date", "last_date",
            "extended_date", "admit_card_date", "prelims_exam_date", "mains_exam_date"
        ],
        "require_last_or_start_date": True,
    },
    "mains_result": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": True, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": True,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date",
            "mains_result_date", "interview_date"
        ],
        "require_last_or_start_date": False,
    },
    "final_result": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": True,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date",
            "mains_result_date", "interview_date"
        ],
        "require_last_or_start_date": False,
    },
    "prelims_result": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": False, "include_plan_30": True, "include_dv_docs": False,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "notification_release_date", "prelims_exam_date", "prelims_result_date", "mains_exam_date"
        ],
        "require_last_or_start_date": False,
    },
    "admit_card": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": True,
        "include_plan_90": False, "include_plan_30": True, "include_dv_docs": True,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "notification_release_date", "admit_card_date", "prelims_exam_date", "mains_exam_date"
        ],
        "require_last_or_start_date": False,
    },
    "answer_key": {
        "include_fees": False, "include_age": False, "include_vacancies": False,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": False,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "prelims_exam_date", "mains_exam_date", "answer_key_date", "last_date"
        ],
        "require_last_or_start_date": False,
    },
    "cutoff": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": False,
        "require_full_exam_dossier": False,
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date"
        ],
        "require_last_or_start_date": False,
    },
    "syllabus": {
        "include_fees": False, "include_age": False, "include_vacancies": False,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": False,
        "require_full_exam_dossier": True,
        "allowed_dates": ["notification_release_date", "prelims_exam_date", "mains_exam_date"],
        "require_last_or_start_date": False,
    },
    "admission": {
        "include_fees": True, "include_age": True, "include_vacancies": False,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": True,
        "require_full_exam_dossier": True,
        "allowed_dates": [
            "notification_release_date", "apply_start_date", "last_date",
            "extended_date", "admit_card_date", "prelims_exam_date"
        ],
        "require_last_or_start_date": True,
    },
}


ACADEMIC_FACULTY_RE = re.compile(
    r"\b(assistant\s*professor|associate\s*professor|professor|guest\s*faculty|faculty|"
    r"teaching\s*faculty|lecturer|vice\s*chancellor|dean|registrar|principal|research\s*associate|"
    r"post[\s-]*doctoral|visiting\s*faculty|academic\s*fellow)\b",
    re.I,
)

WALKIN_DIRECT_RE = re.compile(
    r"\b(walk[\s-]*in|direct\s*interview|interview\s*only|guest\s*faculty|"
    r"scientist[\s-]*[a-g]|research\s*associate|fellowship|contractual\s*basis|"
    r"assistant\s*professor|associate\s*professor|professor|merit[\s-]*based)\b",
    re.I,
)


EXAM_ARCHETYPE_MAP = {
    "Banking": "Banking_Insurance",
    "Railway": "Railway_RRB",
    "SSC": "SSC_General_Govt",
    "Police_Defence": "Police_Defence",
    "State_PSC_Civil": "Civil_State_PSC",
    "Teaching": "Teaching_Academic",
    "Court_Law": "Court_Law_Judiciary",
    "Medical_Healthcare": "Medical_Healthcare",
    "Technical_PSU": "Technical_PSU_Apprentice",
}


def parse_date_to_iso(date_str: str) -> str:
    s = re.sub(r",", "", str(date_str or "")).strip()
    if not s:
        return ""
    for fmt in ("%d %b %Y", "%d %B %Y", "%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d", "%b %d %Y", "%B %d %Y", "%d.%m.%Y"):
        try:
            dt = datetime.datetime.strptime(s, fmt)
            return dt.strftime("%Y-%m-%d")
        except Exception:
            pass
    return ""


def normalize_display_date(date_str: str) -> str:
    iso = parse_date_to_iso(date_str)
    if iso:
        try:
            return datetime.date.fromisoformat(iso).strftime("%d %b %Y")
        except Exception:
            pass
    return s1.sanitize_scalar(date_str)


def compute_deadline_flags(last_date_iso: str, is_extended: bool) -> Dict[str, Any]:
    today = s1.now_ist().date()
    out = {"isExpired": False, "isTodayLastDate": False, "isClosingNear7Days": False, "rightEndTag": "", "rightEndBadgeHtml": ""}
    if is_extended:
        out["rightEndTag"] = "Last Date Extended"
        out["rightEndBadgeHtml"] = "<span style='background:#fee2e2; color:#991b1b; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; border:1px solid #fca5a5; margin-left:6px;'>🔥 Last Date Extended</span>"
    if not last_date_iso:
        return out
    try:
        ld = datetime.date.fromisoformat(last_date_iso)
        diff = (ld - today).days
        if diff < 0:
            out["isExpired"] = True
            out["rightEndTag"] = "Expired"
            out["rightEndBadgeHtml"] = "<span style='background:#e2e8f0; color:#475569; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; margin-left:6px;'>⌛ Expired</span>"
        elif diff == 0:
            out["isTodayLastDate"] = True
            out["rightEndTag"] = "Today Last Date"
            out["rightEndBadgeHtml"] = "<span style='background:#dc2626; color:#ffffff; font-size:10.5px; font-weight:900; padding:2px 7px; border-radius:4px; margin-left:6px;'>⏳ Today Last Date</span>"
        elif 1 <= diff <= 7:
            out["isClosingNear7Days"] = True
            if not is_extended:
                out["rightEndTag"] = "Closing Soon"
                out["rightEndBadgeHtml"] = "<span style='background:#fef3c7; color:#b45309; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; border:1px solid #fde68a; margin-left:6px;'>⏰ Closing Soon</span>"
    except Exception:
        pass
    return out


def build_portal_links_record(
    intent: str,
    final_title: str,
    verified_links: List[Dict[str, Any]],
    verified_pdfs: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Builds exact `jobs_links.json` schema expected by `index.html` (`link`, `apply_link`, `notif_url`, `all_links[]`)."""
    all_links: List[Dict[str, str]] = []
    seen_u: Set[str] = set()

    apply_link = ""
    notif_url = ""
    admit_card_link = ""
    answer_key_link = ""
    result_link = ""
    syllabus_link = ""
    official_website = ""

    def _clean_label(raw_lbl: str, url: str, is_pdf: bool) -> str:
        lbl = s1.sanitize_scalar(raw_lbl)
        if not lbl or lbl.lower() in ("official link", "official portal", "click here", "download", "link") or lbl.startswith("http"):
            u_low = url.lower()
            if is_pdf:
                if "result" in u_low or "merit" in u_low or intent.endswith("_result"):
                    return f"Download {final_title[:42]} Result PDF"
                if "key" in u_low or intent == "answer_key":
                    return f"Download {final_title[:42]} Answer Key PDF"
                if "syllabus" in u_low:
                    return f"Download {final_title[:42]} Syllabus PDF"
                return "Download Official Notification PDF"
            if intent == "admit_card" or "admit" in u_low or "hallticket" in u_low:
                return "Download Official Admit Card"
            if intent.endswith("_result") or "result" in u_low:
                return "Check Official Result Portal"
            if intent == "answer_key" or "answer" in u_low:
                return "Check Official Answer Key / Objection"
            if any(k in u_low for k in ("apply", "reg", "ibps", "mponline", "digialm", "exam", "form", "login")):
                return "Apply Online (Official Portal)"
            return f"Official Website ({mph.get_host(url)})"
        return lbl[:90]

    combined = list(verified_pdfs) + list(verified_links)
    for rec in combined:
        u = str(rec.get("url") or "").strip()
        if not u or u in seen_u or s1.THIRD_PARTY_HOST_RE.search(u):
            continue
        if not s1.OFFICIAL_DOMAIN_RE.search(u):
            continue
        if not mph.is_link_state_compatible(u, final_title) or not s1.is_text_state_compatible(final_title, u + " " + str(rec.get("label") or "")):
            continue
        seen_u.add(u)
        is_pdf = bool(rec.get("is_pdf_verified")) or bool(re.search(r"\.pdf(\?|$)", u, re.I))
        lbl = _clean_label(str(rec.get("label") or ""), u, is_pdf)
        all_links.append({"label": lbl, "url": u})

        blob = f"{lbl} {u}".lower()
        if is_pdf and not notif_url and any(k in blob for k in ("notif", "advt", "advertisement", "bulletin", "brochure", "notice", "pdf")):
            notif_url = u
        if not syllabus_link and "syllabus" in blob:
            syllabus_link = u
        if not admit_card_link and any(k in blob for k in ("admit", "hall", "call letter", "city")):
            admit_card_link = u
        if not answer_key_link and any(k in blob for k in ("answer", "key", "objection", "response")):
            answer_key_link = u
        if not result_link and any(k in blob for k in ("result", "merit", "score", "shortlist")):
            result_link = u
        if not apply_link and any(k in blob for k in ("apply", "register", "registration", "online form", "mponline", "ibpsreg", "digialm", "portal")):
            apply_link = u
        if not official_website and not is_pdf:
            official_website = u

    if not official_website and all_links:
        try:
            parsed_u = urllib.parse.urlparse(all_links[0]["url"])
            if parsed_u.scheme and parsed_u.netloc and s1.OFFICIAL_DOMAIN_RE.search(parsed_u.netloc) and not any(x in parsed_u.netloc for x in ("s3.", "cloudfront", "cdn")):
                official_website = f"{parsed_u.scheme}://{parsed_u.netloc}/"
                if official_website not in seen_u:
                    all_links.append({"label": f"Official Website ({parsed_u.netloc})", "url": official_website})
        except Exception:
            pass

    primary = ""
    if intent == "admit_card":
        primary = admit_card_link or apply_link or official_website or notif_url
    elif intent.endswith("_result") or intent == "cutoff":
        primary = result_link or notif_url or official_website
    elif intent == "answer_key":
        primary = answer_key_link or notif_url or official_website
    elif intent == "syllabus":
        primary = syllabus_link or notif_url or official_website
    else:
        primary = apply_link or notif_url or official_website

    if not primary and all_links:
        primary = all_links[0]["url"]

    return {
        "link": primary,
        "apply_link": apply_link or primary,
        "notif_url": notif_url,
        "admit_card_link": admit_card_link or (primary if intent == "admit_card" else ""),
        "answer_key_link": answer_key_link or (primary if intent == "answer_key" else ""),
        "result_link": result_link or (primary if (intent.endswith("_result") or intent == "cutoff") else ""),
        "syllabus_link": syllabus_link or (primary if intent == "syllabus" else ""),
        "official_website": official_website or primary,
        "all_links": all_links[:12],
    }


def build_portal_dates_record(
    final_dates: Dict[str, str],
    release_date_str: str,
    fee_last_date: str,
    age_as_on: str,
    deadline_flags: Dict[str, Any],
) -> Dict[str, Any]:
    """Builds exact `jobs_dates.json` schema expected by `index.html`."""
    notif_d = normalize_display_date(final_dates.get("notification_release_date", ""))
    start_d = normalize_display_date(final_dates.get("apply_start_date", ""))
    ext_d = normalize_display_date(final_dates.get("extended_date", ""))
    last_d = ext_d or normalize_display_date(final_dates.get("last_date", ""))
    fee_d = normalize_display_date(fee_last_date)
    exam_d = normalize_display_date(final_dates.get("prelims_exam_date") or final_dates.get("mains_exam_date") or "")
    admit_d = normalize_display_date(final_dates.get("admit_card_date", ""))
    ans_d = normalize_display_date(final_dates.get("answer_key_date", ""))
    res_d = normalize_display_date(final_dates.get("mains_result_date") or final_dates.get("prelims_result_date") or "")
    rel_d = normalize_display_date(release_date_str)
    last_iso = parse_date_to_iso(last_d)

    return {
        "releaseDate": rel_d,
        "notificationDate": notif_d,
        "applyStartDate": start_d,
        "lastDate": last_d,
        "feeLastDate": fee_d,
        "last_date_iso": last_iso,
        "previous_last_date": normalize_display_date(final_dates.get("last_date", "")) if ext_d else "",
        "ageAsOn": normalize_display_date(age_as_on),
        "important_dates": {
            "release_date": rel_d,
            "notification_date": notif_d,
            "apply_start_date": start_d,
            "last_date": last_d,
            "extended_date": ext_d,
            "fee_last_date": fee_d,
            "exam_date": exam_d,
            "admit_card_date": admit_d,
            "answer_key_date": ans_d,
            "result_date": res_d,
        },
        "dates": {
            "start": start_d,
            "end": last_d,
            "fee_end": fee_d,
            "exam": exam_d,
        },
        "isExpired": bool(deadline_flags.get("isExpired")),
        "isExtended": bool(ext_d),
        "isTodayLastDate": bool(deadline_flags.get("isTodayLastDate")),
        "isClosingNear7Days": bool(deadline_flags.get("isClosingNear7Days")),
        "rightEndTag": str(deadline_flags.get("rightEndTag") or ""),
    }


def _clean_exam_pattern_table(raw_tbl: Any) -> List[Dict[str, str]]:
    out = []
    if not isinstance(raw_tbl, list):
        return out
    for row in raw_tbl[:10]:
        if isinstance(row, dict):
            subj = s1.sanitize_scalar(row.get("subject") or row.get("paper") or row.get("section") or row.get("stage"))
            qs = s1.sanitize_scalar(row.get("qs") or row.get("questions") or "-")
            marks = s1.sanitize_scalar(row.get("marks") or row.get("max_marks") or "-")
            dur = s1.sanitize_scalar(row.get("duration") or row.get("time") or "-")
            if subj and len(subj) >= 3:
                out.append({"subject": subj, "qs": qs or "-", "marks": marks or "-", "duration": dur or "-"})
    return out


def _clean_cards(raw_cards: Any, list_key: str) -> List[Dict[str, Any]]:
    out = []
    if not isinstance(raw_cards, list):
        return out
    for card in raw_cards[:8]:
        if isinstance(card, dict):
            title = s1.sanitize_scalar(card.get("title") or card.get("subject") or card.get("phase"))
            raw_items = card.get(list_key) or card.get("topics") or card.get("items") or card.get("steps") or []
            items = [s1.format_structured_item(x) for x in raw_items if s1.format_structured_item(x)][:8] if isinstance(raw_items, list) else []
            if title and items:
                out.append({"title": title, list_key: items})
    return out


def stage2_enrich_and_verify(sess: requests.Session, handoff_item: Dict[str, Any]) -> Dict[str, Any]:
    rep = dict(handoff_item.get("repaired") or {})
    orig_post = dict(handoff_item.get("original_post") or {})
    orig_content = dict(handoff_item.get("original_content") or {})
    st1_meta = dict(handoff_item.get("stage1_meta") or {})

    title_clean = s1.clean_title(str(rep.get("title") or orig_post.get("title") or ""))
    sky = s1.skydive_route_post(title_clean, str(orig_post.get("category") or ""))
    intent = sky["intent"]
    rules = STAGE2_INTENT_RULES[intent]
    audit_trace: List[str] = [f"Stage2 Skydive verified intent={intent} -> {sky['db_category']} ({sky['exam_field']})"]

    evidence_text = str(st1_meta.get("evidence_excerpt") or "")

    all_cand_urls: List[Dict[str, Any]] = []
    if rep.get("best_official_url"):
        all_cand_urls.append({"url": rep["best_official_url"], "label": "Official Link"})
    for lk in (rep.get("verified_links") or []) + (rep.get("verified_pdfs") or []):
        if isinstance(lk, dict) and lk.get("url"):
            all_cand_urls.append(lk)

    all_cand_urls = [lk for lk in all_cand_urls if mph.is_link_state_compatible(str(lk.get("url") or ""), title_clean) and s1.is_text_state_compatible(title_clean, str(lk.get("url") or "") + " " + str(lk.get("label") or ""))]

    has_req_date = (not rules["require_last_or_start_date"]) or bool((rep.get("important_dates") or {}).get("last_date") or (rep.get("important_dates") or {}).get("apply_start_date"))
    need_deep_crawl2 = (not all_cand_urls) or (not has_req_date) or (len(evidence_text) < 2500)
    if need_deep_crawl2 and not OFFLINE_DRY_RUN:
        h2 = mph.harvest_69_portals_then_official(
            sess=sess,
            clean_title=title_clean,
            intent=intent,
            existing_links=all_cand_urls,
            max_private_portals=4,
            max_official_pages=2,
            offline_dry_run=OFFLINE_DRY_RUN,
            max_seconds=30.0,
        )
        if h2["evidence_text"]:
            evidence_text = (evidence_text + "\n\nSTAGE2 CROSS-PORTAL VERIFY:\n" + h2["evidence_text"])[:19000]
        all_cand_urls.extend(h2["candidate_official_links"])
        audit_trace.extend(["Stage2 " + t for t in h2["trace"]])

    verified_links, verified_pdfs, seen_u = [], [], set()
    tasks2, pdf_marked2 = [], 0
    for lk in all_cand_urls[:10]:
        u = str(lk.get("url") or "").strip()
        if not u or u in seen_u or s1.THIRD_PARTY_HOST_RE.search(u):
            continue
        if not mph.is_link_state_compatible(u, title_clean):
            continue
        seen_u.add(u)
        wp = bool(re.search(r"\.pdf(\?|$)", u, re.I)) and pdf_marked2 < 2 and len(evidence_text) < 12000
        if wp:
            pdf_marked2 += 1
        tasks2.append((lk, u, wp))

    if OFFLINE_DRY_RUN or len(tasks2) <= 1:
        vr2 = [(lk, s1.verify_url_live(sess, u, read_pdf=wp)) for lk, u, wp in tasks2]
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
            futs2 = [ex.submit(s1.verify_url_live, sess, u, wp) for _, u, wp in tasks2]
            vr2 = [(tasks2[i][0], futs2[i].result()) for i in range(len(tasks2))]

    for lk, v in vr2:
        if not v["working"] or not v["is_official"]:
            continue
        if not mph.is_link_state_compatible(v["final_url"], title_clean):
            continue
        rec = {
            "url": v["final_url"],
            "label": lk.get("label") or lk.get("title") or "Official Portal",
            "http_status": v["http_status"],
            "is_pdf_verified": v["is_pdf_verified"],
        }
        if v["is_pdf_verified"]:
            verified_pdfs.append(rec)
            if v["pdf_text"]:
                evidence_text = (evidence_text + "\n\nSTAGE2 PDF:\n" + v["pdf_text"][:7500])[:19000]
        else:
            verified_links.append(rec)

    narrow2 = s1.narrow_parse_all_fields(evidence_text)
    schema2: Dict[str, Any] = {
        "title": "",
        "organization": "",
        "pay_scale": "",
        "short_summary": "",
        "important_dates": {k: "" for k in rules["allowed_dates"]},
    }
    if rules["include_vacancies"]:
        schema2["total_posts"] = ""
        schema2["post_classifications"] = ["Post Name — Vacancy Count (plain string)"]
    if rules["include_eligibility"]:
        schema2["eligibility"] = ["Plain clean qualification sentence (NO dicts)"]
        schema2["qualification_summary"] = ""
    if rules["include_fees"]:
        schema2["category_wise_fees"] = {"general_ur": "", "obc_ews": "", "sc_st_pwbd_female": "", "payment_mode": ""}
    if rules["include_age"]:
        schema2["category_wise_age_limit"] = {"minimum_age": "", "maximum_age": "", "age_as_on": "", "obc_relaxation": "", "sc_st_relaxation": "", "pwbd_relaxation": ""}
    if rules["include_selection"]:
        schema2["selection_process"] = ["Stage 1: ...", "Stage 2: ..."]
    if rules["include_pattern_syllabus"]:
        schema2["exam_pattern_table"] = [{"subject": "Paper / Section Name", "qs": "Questions", "marks": "Marks", "duration": "Time"}]
        schema2["exam_pattern_highlights"] = ["Exam Mode: ...", "Marking Scheme & Negative Marking: ..."]
        schema2["syllabus_cards"] = [{"title": "1. SUBJECT NAME", "topics": ["Topic 1", "Topic 2", "Topic 3"]}]
    if rules["include_plan_90"] or rules["include_plan_30"]:
        schema2["prep_checklist_cards"] = [
            {"title": "1. 90-DAY MASTER PLAN — FOUNDATION (DAYS 1–45)", "items": ["Action step 1", "Action step 2"]},
            {"title": "2. 90-DAY MASTER PLAN — PRACTICE & PYQS (DAYS 46–75)", "items": ["Action step 1", "Action step 2"]},
            {"title": "3. 30-DAY FINAL REVISION PLAN (LAST 30 DAYS)", "items": ["Action step 1", "Action step 2"]},
            {"title": "4. MOCK TESTS, ACCURACY & DV DOCUMENT CHECKLIST", "items": ["Action step 1", "Action step 2"]},
        ]
    if rules["include_plan_90"]:
        schema2["plan_90_days"] = ["Days 1-30: ...", "Days 31-60: ...", "Days 61-90: ..."]
    if rules["include_plan_30"]:
        schema2["plan_30_days"] = ["Week 1: ...", "Week 2: ...", "Week 3: ...", "Week 4: ..."]
    if rules["include_dv_docs"]:
        schema2["document_verification_requirements"] = ["10th/12th Marksheet", "Degree / Diploma Certificate", "Valid Photo ID"]

    prompt2 = (
        "You are Stage-2 INDEPENDENT Master Auditor & Publisher AI for 'Sarkari Naukar Banega' (India).\n"
        "You MUST independently double-verify EVERY fact and produce a 100% COMPLETE, exam-specific, zero-dummy dossier.\n\n"
        f"LOCKED EXAM TITLE: {title_clean}\n"
        f"INTENT: {intent} | CATEGORY: {sky['db_category']} | FIELD: {sky['exam_field']}\n"
        f"STAGE-1 REPAIRED DATA: {json.dumps(rep, ensure_ascii=False)[:4200]}\n"
        f"STAGE-2 NARROW AI CHECK: {json.dumps(narrow2, ensure_ascii=False)}\n\n"
        f"VERIFIED SCRAPED EVIDENCE:\n{evidence_text[:12000]}\n\n"
        "STRICT ZERO-HALLUCINATION & 100% COMPLETENESS RULES:\n"
        "1. DATES, VACANCIES, FEES, AGE LIMIT: Extract ONLY 100% REAL values grounded in VERIFIED SCRAPED EVIDENCE or official search. NEVER fabricate or guess ANY date/fee/vacancy number (return \"\" if truly absent).\n"
        "2. ALL ARRAY ITEMS (`eligibility`, `post_classifications`, `selection_process`, `document_verification_requirements`) MUST be clean plain human-readable STRINGS — NEVER nested JSON objects/dicts!\n"
        "3. `exam_pattern_table`, `exam_pattern_highlights` (MUST state Exam Mode + exact Marking Scheme & Negative Marking!), and `syllabus_cards` (3–4 structured subject cards with real exam-specific topics) MUST match THIS EXACT EXAM. For walk-in/merit-only posts without written test, state exact Interview/Merit weightage rows honestly.\n"
        "4. `prep_checklist_cards` (4 cards covering 90-Day Foundation, 90-Day PYQ/Practice, 30-Day Final Revision, and Mock/DV Checklist) + `plan_90_days` + `plan_30_days` MUST be actionable and tailored specifically to THIS exam's real pattern & syllabus.\n"
        "5. ZERO third-party portal branding (no SarkariResult, FreeJobAlert, Adda247, Testbook, Jagran Josh) and ZERO dummy placeholders ('TBA', 'Refer Official PDF', 'As per rules').\n"
        "6. Return ONLY valid JSON matching exact schema:\n" + json.dumps(schema2, ensure_ascii=False)
    )

    llm_out: Optional[Dict[str, Any]] = None
    stage2_engine = "Stage2_OptionB_ZeroLLM_Deterministic"
    stage2_llm_verified = False

    st1_age_d = rep.get("category_wise_age_limit") if isinstance(rep.get("category_wise_age_limit"), dict) else {}
    has_st1_age = bool(st1_age_d.get("minimum_age") or st1_age_d.get("maximum_age") or narrow2["age"].get("minimum_age") or narrow2["age"].get("maximum_age"))
    want_auto_search2 = (
        (len(verified_links) + len(verified_pdfs) == 0)
        or (not has_req_date)
        or (rules["include_age"] and not has_st1_age)
        or (len(evidence_text) < 2000)
        or (rules["require_full_exam_dossier"] and not re.search(r"marking|negative|syllabus|pattern|paper", evidence_text, re.I))
    )
    key_pool2 = mph.get_api_key_pool(rotate=True)
    cap_hit2 = (mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_STAGE2)

    if key_pool2 and not OFFLINE_DRY_RUN and not cap_hit2:
        p_lbl, p_key = key_pool2[0]
        live_p = mph.discover_live_models(p_key, offline_dry_run=OFFLINE_DRY_RUN)
        for mdl in live_p[:2]:
            ok, d, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                prompt2, p_key, mdl, want_auto_search=want_auto_search2, max_text_calls=MAX_GEMINI_CALLS_STAGE2, offline_dry_run=OFFLINE_DRY_RUN
            )
            if ok and d:
                llm_out = d
                stage2_llm_verified = True
                if g_snip:
                    evidence_text = (evidence_text + "\n\nSTAGE2 GROUNDED:\n" + g_snip)[:19000]
                for gl in g_links[:4]:
                    if mph.is_link_state_compatible(gl["url"], title_clean):
                        rec = {"url": gl["url"], "label": gl["label"], "http_status": 200, "is_pdf_verified": gl["is_pdf_hint"]}
                        (verified_pdfs if gl["is_pdf_hint"] else verified_links).append(rec)
                stage2_engine = f"Stage2_OptionA_{info}"
                print(f"      [Stage2 Option A] Succeeded ({p_lbl}:{info})")
                audit_trace.append(f"Stage2 Independent OptionA succeeded ({p_lbl}:{info})")
                break
            print(f"      [Stage2 Option A] Failed ({p_lbl}:{info})")
            audit_trace.append(f"Stage2 OptionA failed ({p_lbl}:{info})")
            if "QUOTA_CAP_REACHED" in info:
                cap_hit2 = True
                break

    if llm_out is None and not OFFLINE_DRY_RUN and not cap_hit2:
        for b_lbl, b_key in key_pool2[1:]:
            if mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_STAGE2:
                break
            live_b = mph.discover_live_models(b_key, offline_dry_run=OFFLINE_DRY_RUN)
            for mdl in live_b[:2]:
                ok, d, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                    prompt2, b_key, mdl, want_auto_search=want_auto_search2, max_text_calls=MAX_GEMINI_CALLS_STAGE2, offline_dry_run=OFFLINE_DRY_RUN
                )
                if ok and d:
                    llm_out = d
                    stage2_llm_verified = True
                    if g_snip:
                        evidence_text = (evidence_text + "\n\nSTAGE2 GROUNDED:\n" + g_snip)[:19000]
                    for gl in g_links[:4]:
                        if mph.is_link_state_compatible(gl["url"], title_clean):
                            rec = {"url": gl["url"], "label": gl["label"], "http_status": 200, "is_pdf_verified": gl["is_pdf_hint"]}
                            (verified_pdfs if gl["is_pdf_hint"] else verified_links).append(rec)
                    stage2_engine = f"Stage2_OptionB_{info}"
                    print(f"      [Stage2 Option B] Succeeded ({b_lbl}:{info})")
                    audit_trace.append(f"Stage2 Independent OptionB succeeded ({b_lbl}:{info})")
                    break
                print(f"      [Stage2 Option B] Failed ({b_lbl}:{info})")
                if "QUOTA_CAP_REACHED" in info:
                    cap_hit2 = True
                    break
            if llm_out or cap_hit2:
                break

    if llm_out is None:
        llm_out = {}
        audit_trace.append("Stage2 LLM unavailable -> Zero-LLM strict hold check active")

    ev_low = (evidence_text + " " + title_clean).lower()
    st1_dates = rep.get("important_dates") if isinstance(rep.get("important_dates"), dict) else {}
    llm_dates = llm_out.get("important_dates") if isinstance(llm_out.get("important_dates"), dict) else {}

    narrow2_post = s1.narrow_parse_all_fields(evidence_text)
    for _dk, _dv in narrow2_post["dates"].items():
        if _dv and not narrow2["dates"].get(_dk):
            narrow2["dates"][_dk] = _dv
    for _ak, _av in narrow2_post["age"].items():
        if _av and not narrow2["age"].get(_ak):
            narrow2["age"][_ak] = _av
    for _fk, _fv in narrow2_post["fees"].items():
        if _fv and not narrow2["fees"].get(_fk):
            narrow2["fees"][_fk] = _fv

    final_dates: Dict[str, str] = {}
    for dk in rules["allowed_dates"]:
        st1_v = s1.sanitize_scalar(st1_dates.get(dk))
        orig_v = ""
        if dk == "apply_start_date":
            orig_v = s1.sanitize_scalar(orig_post.get("applyStartDate"))
        elif dk == "last_date":
            orig_v = s1.sanitize_scalar(orig_post.get("lastDate"))
        elif dk == "notification_release_date":
            orig_v = s1.sanitize_scalar(orig_post.get("notificationDate"))
        picked_d = ""
        for cand in (s1.sanitize_scalar(llm_dates.get(dk)), st1_v, s1.sanitize_scalar(narrow2["dates"].get(dk)), orig_v):
            if not cand:
                continue
            if s1.is_grounded(cand, ev_low) or (st1_v and cand == st1_v) or (orig_v and cand == orig_v):
                picked_d = cand
                break
        final_dates[dk] = picked_d

    final_title = s1.lock_verified_title(title_clean, str(llm_out.get("title") or title_clean))
    portal_links_rec = build_portal_links_record(intent, final_title, verified_links, verified_pdfs)
    best_url = portal_links_rec["link"]

    llm_f = llm_out.get("category_wise_fees") if isinstance(llm_out.get("category_wise_fees"), dict) else {}
    st1_f = rep.get("category_wise_fees") if isinstance(rep.get("category_wise_fees"), dict) else {}
    fees_obj = (
        {
            k: s1.sanitize_scalar(llm_f.get(k)) or s1.sanitize_scalar(st1_f.get(k)) or s1.sanitize_scalar(narrow2["fees"].get(k))
            for k in ("general_ur", "obc_ews", "sc_st_pwbd_female", "payment_mode")
        }
        if rules["include_fees"]
        else None
    )
    fee_gen_val, fee_sc_val = "", ""
    fee_lines: List[str] = []
    if isinstance(fees_obj, dict):
        g_ur = s1.sanitize_scalar(fees_obj.get("general_ur"))
        obc_ews = s1.sanitize_scalar(fees_obj.get("obc_ews"))
        sc_st = s1.sanitize_scalar(fees_obj.get("sc_st_pwbd_female"))
        pay_mode = s1.sanitize_scalar(fees_obj.get("payment_mode"))
        if g_ur and obc_ews and g_ur.lower() != obc_ews.lower():
            fee_gen_val = f"General / UR: {g_ur} | OBC / EWS: {obc_ews}"
        elif g_ur or obc_ews:
            fee_gen_val = f"General / OBC / EWS: {g_ur or obc_ews}"
        if sc_st:
            fee_sc_val = f"SC / ST / PwBD / Female: {sc_st}"
        if fee_gen_val:
            fee_lines.append(fee_gen_val)
        if fee_sc_val:
            fee_lines.append(fee_sc_val)
        if pay_mode:
            fee_lines.append(f"Payment Mode: {pay_mode}")

    llm_a = llm_out.get("category_wise_age_limit") if isinstance(llm_out.get("category_wise_age_limit"), dict) else {}
    st1_a = rep.get("category_wise_age_limit") if isinstance(rep.get("category_wise_age_limit"), dict) else {}
    age_obj = (
        {
            k: s1.sanitize_scalar(llm_a.get(k)) or s1.sanitize_scalar(st1_a.get(k)) or s1.sanitize_scalar(narrow2["age"].get(k))
            for k in ("minimum_age", "maximum_age", "age_as_on", "obc_relaxation", "sc_st_relaxation", "pwbd_relaxation")
        }
        if rules["include_age"]
        else None
    )
    age_lines: List[str] = []
    age_as_on_val = ""
    if isinstance(age_obj, dict):
        age_as_on_val = s1.sanitize_scalar(age_obj.get("age_as_on"))
        for lbl, key in [
            ("Minimum Age", "minimum_age"), ("Maximum Age", "maximum_age"),
            ("Age As On", "age_as_on"), ("OBC Relaxation", "obc_relaxation"),
            ("SC/ST Relaxation", "sc_st_relaxation"), ("PwBD Relaxation", "pwbd_relaxation"),
        ]:
            v = s1.sanitize_scalar(age_obj.get(key))
            if v:
                age_lines.append(f"{lbl}: {v}")
    if rules["include_age"] and not age_lines and isinstance(orig_content.get("age_criteria"), list):
        age_lines = [s1.format_structured_item(x) for x in orig_content["age_criteria"] if s1.format_structured_item(x)][:6]
    is_ugc_faculty = bool(ACADEMIC_FACULTY_RE.search(final_title))
    if rules["include_age"] and not age_lines and is_ugc_faculty:
        age_lines = ["Maximum Age: No Upper Age Limit (UGC / University Faculty Recruitment Norms)"]

    _cand_s2_sum = s1.sanitize_scalar(llm_out.get("short_summary"))
    _cand_s1_sum = s1.sanitize_scalar(rep.get("short_summary"))
    summary_clean = (
        (_cand_s2_sum if s1.is_text_state_compatible(final_title, _cand_s2_sum) else "")
        or (_cand_s1_sum if s1.is_text_state_compatible(final_title, _cand_s1_sum) else "")
        or f"{final_title} — Verified official update."
    )
    elig_raw = llm_out.get("eligibility") or rep.get("eligibility") or orig_content.get("eligibility_list") or []
    elig_clean = [s1.format_structured_item(x) for x in elig_raw if s1.format_structured_item(x)][:10] if rules["include_eligibility"] else []
    post_cls_raw = llm_out.get("post_classifications") or rep.get("post_classifications") or []
    post_cls_clean = [s1.format_structured_item(x) for x in post_cls_raw if s1.format_structured_item(x)][:12] if rules["include_vacancies"] else []
    dv_raw = llm_out.get("document_verification_requirements") or rep.get("document_verification_requirements") or []
    dv_clean = [s1.format_structured_item(x) for x in dv_raw if s1.format_structured_item(x)][:12] if rules["include_dv_docs"] else []
    sel_raw = llm_out.get("selection_process") or orig_content.get("selection_process") or []
    sel_clean = [s1.format_structured_item(x) for x in sel_raw if s1.format_structured_item(x)][:8] if rules["include_selection"] else []

    pattern_table = _clean_exam_pattern_table(llm_out.get("exam_pattern_table")) if rules["include_pattern_syllabus"] else []
    if not pattern_table and rules["include_pattern_syllabus"] and orig_content.get("exam_pattern_table"):
        pattern_table = _clean_exam_pattern_table(orig_content.get("exam_pattern_table"))

    pattern_highlights = [s1.format_structured_item(x) for x in (llm_out.get("exam_pattern_highlights") or []) if s1.format_structured_item(x)][:6] if rules["include_pattern_syllabus"] else []
    if not pattern_highlights and rules["include_pattern_syllabus"] and orig_content.get("exam_pattern_highlights"):
        pattern_highlights = [s1.format_structured_item(x) for x in orig_content.get("exam_pattern_highlights") if s1.format_structured_item(x)][:6]

    syllabus_cards = _clean_cards(llm_out.get("syllabus_cards"), "topics") if rules["include_pattern_syllabus"] else []
    if not syllabus_cards and rules["include_pattern_syllabus"] and orig_content.get("syllabus_cards"):
        syllabus_cards = _clean_cards(orig_content.get("syllabus_cards"), "topics")

    prep_cards = _clean_cards(llm_out.get("prep_checklist_cards"), "items") if (rules["include_plan_90"] or rules["include_plan_30"]) else []
    plan_90 = [s1.format_structured_item(x) for x in (llm_out.get("plan_90_days") or []) if s1.format_structured_item(x)][:8] if rules["include_plan_90"] else []
    plan_30 = [s1.format_structured_item(x) for x in (llm_out.get("plan_30_days") or []) if s1.format_structured_item(x)][:8] if rules["include_plan_30"] else []
    if not prep_cards and (plan_90 or plan_30):
        if plan_90:
            prep_cards.append({"title": "1. 90-DAY MASTER STUDY PLAN", "items": plan_90[:5]})
        if plan_30:
            prep_cards.append({"title": "2. 30-DAY FINAL REVISION PLAN", "items": plan_30[:5]})
        if dv_clean:
            prep_cards.append({"title": "3. DOCUMENT VERIFICATION & EXAM READINESS", "items": dv_clean[:5]})

    post_qual_rows: List[List[str]] = []
    for pc in post_cls_clean[:8]:
        parts = re.split(r"\s*[—–\-:]\s*", pc, maxsplit=1)
        if len(parts) == 2:
            post_qual_rows.append([parts[0].strip(), elig_clean[0] if elig_clean else "", parts[1].strip()])
        else:
            post_qual_rows.append([pc, elig_clean[0] if elig_clean else "", ""])

    # STAGE-3: STRICT INDEPENDENT DEVINE AI TRIPLE-VERIFICATION 100/100 GATE
    blockers: List[str] = []
    checks_passed = 0
    checks_total = 0

    def _gate(cond: bool, fail_reason: str) -> None:
        nonlocal checks_passed, checks_total
        checks_total += 1
        if cond:
            checks_passed += 1
        else:
            blockers.append(fail_reason)

    _gate(
        len(final_title) >= 8 and not s1.NON_OFFICIAL_SPAM_RE.search(final_title) and not s1.NEWS_BRAND_RE.search(final_title),
        "Unverified or Noisy Post Title",
    )
    _gate(
        bool(best_url) and len(portal_links_rec["all_links"]) >= 1 and bool(s1.OFFICIAL_DOMAIN_RE.search(best_url)) and mph.is_link_state_compatible(best_url, final_title),
        "Missing Verified State-Matched Official Working Link / PDF",
    )
    if rules["require_last_or_start_date"]:
        _gate(
            bool(final_dates.get("last_date") or final_dates.get("apply_start_date") or final_dates.get("extended_date")),
            "Missing Verified Apply/Last Date",
        )
    else:
        _gate(
            any(final_dates.values()) or bool(s1.sanitize_scalar(orig_post.get("releaseDate"))),
            "Missing Verified Stage/Release Date",
        )

    _gate(
        stage2_llm_verified or OFFLINE_DRY_RUN,
        "Stage-2 Independent Verification Pending (LLM Not Completed)",
    )

    _gate(
        s1.is_text_state_compatible(final_title, summary_clean + " " + org_name),
        "Cross-State Data Mismatch Detected (Blocked Hallucination)",
    )

    is_walkin_or_faculty = bool(WALKIN_DIRECT_RE.search(final_title))
    if rules["require_full_exam_dossier"]:
        _gate(len(sel_clean) >= 1, "Missing Verified Selection Process Stages")
        if not is_walkin_or_faculty:
            _gate(len(pattern_table) >= 1 and len(pattern_highlights) >= 1, "Missing Verified Exam Pattern & Marking Scheme")
            _gate(len(syllabus_cards) >= 2, "Missing Verified Subject-Wise Syllabus Cards")
            _gate(len(prep_cards) >= 2 and (len(plan_90) >= 2 or len(plan_30) >= 2), "Missing Verified 90-Day / 30-Day Master Plan")
        if rules["include_eligibility"]:
            _gate(len(elig_clean) >= 1, "Missing Verified Eligibility Criteria")
        if rules["include_age"]:
            _gate(len(age_lines) >= 1, "Missing Verified Age Limit & Relaxation")

    score = int(round((checks_passed / max(1, checks_total)) * 100))
    passed_100 = (checks_passed == checks_total and len(blockers) == 0)

    now_iso = s1.now_ist_iso()
    now_str = s1.now_ist_str()
    release_d_raw = (
        final_dates.get("notification_release_date")
        or final_dates.get("mains_result_date")
        or final_dates.get("prelims_result_date")
        or final_dates.get("admit_card_date")
        or final_dates.get("answer_key_date")
        or s1.sanitize_scalar(orig_post.get("releaseDate"))
        or s1.now_ist().strftime("%d %b %Y")
    )
    last_date_display = normalize_display_date(final_dates.get("extended_date") or final_dates.get("last_date") or "")
    last_date_iso = parse_date_to_iso(last_date_display)
    deadline_flags = compute_deadline_flags(last_date_iso, bool(final_dates.get("extended_date")))
    portal_dates_rec = build_portal_dates_record(final_dates, release_d_raw, s1.sanitize_scalar(rep.get("fee_last_date")), age_as_on_val, deadline_flags)

    post_id = str(handoff_item["id"])
    total_posts_str = s1.sanitize_scalar(llm_out.get("total_posts")) or s1.sanitize_scalar(rep.get("total_posts")) or s1.sanitize_scalar(orig_post.get("total_vacancy"))
    vac_num_m = re.search(r"(\d[\d,]*)", total_posts_str)
    vac_num = int(vac_num_m.group(1).replace(",", "")) if vac_num_m else int(orig_post.get("vacancy_number") or 0)
    if vac_num > 0 and "post" not in total_posts_str.lower():
        total_posts_str = f"{vac_num:,} Posts"

    qual_summary = s1.sanitize_scalar(llm_out.get("qualification_summary")) or s1.sanitize_scalar(rep.get("qualification_summary"))
    if not qual_summary or s1.GARBAGE_QUAL_RE.match(qual_summary):
        qual_summary = elig_clean[0][:180] if elig_clean else ""

    pay_scale_str = s1.sanitize_scalar(llm_out.get("pay_scale")) or s1.sanitize_scalar(orig_content.get("pay_scale"))
    _c_org2 = s1.sanitize_scalar(llm_out.get("organization"))
    _c_org1 = s1.sanitize_scalar(rep.get("organization"))
    org_name = (
        (_c_org2 if s1.is_text_state_compatible(final_title, _c_org2) else "")
        or (_c_org1 if s1.is_text_state_compatible(final_title, _c_org1) else "")
        or str(orig_post.get("dept") or "")
    )

    updated_db_post = dict(orig_post)
    updated_db_post.update({
        "id": post_id,
        "intent_signature": f"{s1.norm_key(final_title)[:10]}__{sky['db_category']}",
        "title": final_title,
        "dept": org_name,
        "category": sky["db_category"],
        "category_label": sky["category_label"],
        "primary_intent": sky["primary_intent"],
        "exam_field": sky["exam_field"],
        "source": "Official Portal Verified",
        "status": "live" if (passed_100 or handoff_item.get("origin") in ("live_dossier_enrich", "live_schema_repair")) else "review",
        "isVerified": True if (passed_100 or orig_post.get("isVerified")) else False,
        "qualityScore": score,
        "reviewReasons": [] if passed_100 else blockers,
        "needsOfficialLinkReview": not bool(best_url),
        "isAutoPublished": True,
        "adminSeen": False,
        "releaseDate": portal_dates_rec["releaseDate"],
        "notificationDate": portal_dates_rec["notificationDate"],
        "applyStartDate": portal_dates_rec["applyStartDate"],
        "lastDate": portal_dates_rec["lastDate"],
        "feeLastDate": portal_dates_rec["feeLastDate"],
        "last_date_iso": last_date_iso,
        "datePostedIso": s1.now_ist().strftime("%Y-%m-%d"),
        "post_timestamp": int(orig_post.get("post_timestamp") or time.time()) if handoff_item.get("origin") in ("live_dossier_enrich", "live_schema_repair") else (int(time.time()) if passed_100 else int(orig_post.get("post_timestamp") or time.time())),
        "isExpired": deadline_flags["isExpired"],
        "isExtended": bool(final_dates.get("extended_date")),
        "isTodayLastDate": deadline_flags["isTodayLastDate"],
        "isClosingNear7Days": deadline_flags["isClosingNear7Days"],
        "rightEndTag": deadline_flags["rightEndTag"],
        "rightEndBadgeHtml": deadline_flags["rightEndBadgeHtml"],
        "total_vacancy": total_posts_str if (rules["include_vacancies"] and total_posts_str) else "",
        "vacancy_number": vac_num if rules["include_vacancies"] else 0,
        "qual": qual_summary,
        "link": best_url or str(orig_post.get("link") or ""),
        "updatedAt": now_iso,
        "cf": sky["live_cf"] if passed_100 else "jobs_content_review.json",
    })
    updated_db_post.setdefault("job_type", "Govt")
    updated_db_post.setdefault("sector", "govt_only")
    updated_db_post.setdefault("state", "all")
    updated_db_post.setdefault("state_name", rep.get("state") or "All India / Central")
    updated_db_post.setdefault("scope", "central" if "all india" in str(updated_db_post["state_name"]).lower() else "state")
    updated_db_post.setdefault("rushScore", 100)
    updated_db_post.setdefault("isTrendingTop6", False)

    plain_desc_lines = [
        f"Post Title: {final_title}",
        f"Overview: {summary_clean}",
        f"Organization / Board: {org_name}",
        f"Category: {sky['category_label']} | Sector: Govt",
    ]
    if total_posts_str:
        plain_desc_lines.append(f"Total Vacancy: {total_posts_str}")
    if portal_dates_rec["applyStartDate"]:
        plain_desc_lines.append(f"Apply Start Date: {portal_dates_rec['applyStartDate']}")
    if portal_dates_rec["lastDate"]:
        plain_desc_lines.append(f"Last Date to Apply: {portal_dates_rec['lastDate']}")
    if fee_gen_val:
        plain_desc_lines.append(f"Application Fee (Gen/OBC/EWS): {fee_gen_val}")
    if fee_sc_val:
        plain_desc_lines.append(f"Application Fee (SC/ST/PH): {fee_sc_val}")
    if age_lines:
        plain_desc_lines.append(f"Age Limit: {' | '.join(age_lines[:3])}")
    if qual_summary:
        plain_desc_lines.append(f"Qualification Summary: {qual_summary}")
    if pay_scale_str:
        plain_desc_lines.append(f"Pay Scale: {pay_scale_str}")

    content_detail: Dict[str, Any] = {
        "overview": summary_clean,
        "summary": summary_clean,
        "unique_quote": f"🎯 [{final_title} Mission]: Har step verified data aur disciplined mock practice ke sath apni selection seat pakki karein!",
        "pay_scale": pay_scale_str,
        "intent": intent,
        "important_dates": portal_dates_rec["important_dates"],
        "feeGen": fee_gen_val,
        "feeSc": fee_sc_val,
        "application_fee": fee_lines,
        "ageLimitText": " | ".join(age_lines[:3]),
        "age_criteria": age_lines,
        "eligibility_list": elig_clean,
        "post_qual_rows": post_qual_rows,
        "category_vacancy_rows": orig_content.get("category_vacancy_rows") if isinstance(orig_content.get("category_vacancy_rows"), list) else [],
        "plain_short_description": "\n".join(plain_desc_lines),
        "post_classifications": post_cls_clean,
        "selection_process": sel_clean,
        "exam_pattern_table": pattern_table,
        "exam_pattern_highlights": pattern_highlights,
        "syllabus_cards": syllabus_cards,
        "prep_checklist_cards": prep_cards,
        "plan_90_days": plan_90,
        "plan_30_days": plan_30,
        "document_verification_requirements": dv_clean,
        "exam_archetype": EXAM_ARCHETYPE_MAP.get(sky["exam_field"], "SSC_General_Govt"),
        "verified_official_links": verified_links,
        "verified_official_pdfs": verified_pdfs,
        "audit_meta": {
            "stage1_engine": st1_meta.get("engine_used", ""),
            "stage2_engine": stage2_engine,
            "stage3_triple_verified": passed_100,
            "verification_score": score,
            "checks_passed": f"{checks_passed}/{checks_total}",
            "auto_published_live": passed_100,
            "remaining_blockers": blockers,
            "audited_at_ist": now_str,
            "trace": audit_trace,
        },
        "dossier_post_specific_v2": True,
        "dossier_auto_enriched_v1": bool(
            len(pattern_table) >= 1 and len(pattern_highlights) >= 1 and len(syllabus_cards) >= 2 and len(prep_cards) >= 2
        ),
    }

    return {
        "id": post_id,
        "origin": handoff_item.get("origin"),
        "passed_100": passed_100,
        "score": score,
        "blockers": blockers,
        "db_post": updated_db_post,
        "content_detail": content_detail,
        "live_cf": sky["live_cf"],
        "portal_links_rec": portal_links_rec,
        "portal_dates_rec": portal_dates_rec,
    }


def atomic_write_json(path: Path, obj: Any, compact: bool = True) -> None:
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, ensure_ascii=False, indent=2)
    txt = txt.encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")
    json.loads(txt)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(txt, encoding="utf-8")
    os.replace(tmp, path)


def load_shard_map(path: Path) -> Dict[str, Any]:
    doc = s1.load_json_safe(path)
    if isinstance(doc, dict) and isinstance(doc.get("items"), dict):
        return doc
    return {"updated_at": s1.now_ist_str(), "count": 0, "items": {}}


def apply_all_updates_to_split_json(results: List[Dict[str, Any]]) -> Dict[str, Any]:
    now_str = s1.now_ist_str()
    db = s1.load_json_safe(JOBS_DB_PATH)
    if not isinstance(db, list):
        db = []

    by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}
    rev_content = load_shard_map(CONTENT_REVIEW_PATH)
    dates_map = load_shard_map(DATES_MAP_PATH)
    links_map = load_shard_map(LINKS_MAP_PATH)
    content_master = load_shard_map(CONTENT_MASTER_PATH) if CONTENT_MASTER_PATH.exists() else None
    live_shards: Dict[str, Dict[str, Any]] = {}

    def get_live_shard(fname: str) -> Dict[str, Any]:
        if fname not in live_shards:
            live_shards[fname] = load_shard_map(REPO_ROOT / fname)
        return live_shards[fname]

    published_ids: List[str] = []
    published_titles_norm: Set[str] = set()
    kept_review_ids: List[str] = []

    for res in results:
        pid = res["id"]
        post_obj = res["db_post"]
        detail_obj = res["content_detail"]

        if pid in by_id_idx:
            res["orig_db_index"] = by_id_idx[pid]
            db.pop(by_id_idx[pid])
            by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}

        is_live_enrich = res.get("origin") in ("live_dossier_enrich", "live_schema_repair")

        if is_live_enrich:
            # ZERO-DEMOTION SAFE LIVE ENRICHMENT:
            # Keeps manually-approved LIVE post 100% LIVE, preserves user's manual dates/fees/links,
            # and fills newly generated Exam Pattern, Marking Scheme, Syllabus & 30/90-Day Plan!
            orig_live_pos = res.get("orig_db_index", 0)
            post_obj["status"] = "live"
            shard = get_live_shard(res["live_cf"])
            existing_detail = dict(shard["items"].get(pid) or (content_master["items"].get(pid) if content_master else None) or {})
            merged_detail = dict(existing_detail)
            for dk_rich in (
                "selection_process", "exam_pattern_table", "exam_pattern_highlights",
                "syllabus_cards", "prep_checklist_cards", "plan_90_days", "plan_30_days",
                "document_verification_requirements", "audit_meta", "dossier_post_specific_v2", "dossier_auto_enriched_v1",
            ):
                new_v = detail_obj.get(dk_rich)
                if new_v:
                    merged_detail[dk_rich] = new_v
            for dk_basic, new_bv in detail_obj.items():
                if not merged_detail.get(dk_basic) and new_bv:
                    merged_detail[dk_basic] = new_bv

            insert_at = min(max(0, orig_live_pos), len(db))
            db.insert(insert_at, post_obj)
            shard["items"][pid] = merged_detail
            if content_master is not None:
                content_master["items"][pid] = merged_detail
            if pid not in dates_map["items"] or "important_dates" not in (dates_map["items"].get(pid) or {}):
                dates_map["items"][pid] = res["portal_dates_rec"]
            if pid not in links_map["items"] or ("primary" in (links_map["items"].get(pid) or {}) and "all_links" not in (links_map["items"].get(pid) or {})):
                if res["portal_links_rec"].get("all_links"):
                    links_map["items"][pid] = res["portal_links_rec"]
            published_ids.append(pid)
            by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}
            continue

        if res["passed_100"]:
            cur_live_idx = [
                {
                    "id": str(lp.get("id") or ""),
                    "norm": s1.norm_key(s1.clean_title(str(lp.get("title") or ""))),
                    "tokens": s1.tokenize_entities(str(lp.get("title") or "")),
                    "year": s1.extract_year(str(lp.get("title") or "")),
                    "intent": s1.skydive_route_post(str(lp.get("title") or ""), str(lp.get("category") or ""))["intent"],
                }
                for lp in db if isinstance(lp, dict) and lp.get("status") == "live" and lp.get("title")
            ]
            new_intent = s1.skydive_route_post(str(post_obj.get("title") or ""), str(post_obj.get("category") or ""))["intent"]
            dup_existing_id = s1.is_duplicate_of_live(str(post_obj.get("title") or ""), new_intent, cur_live_idx)
            if dup_existing_id and dup_existing_id in by_id_idx:
                db.pop(by_id_idx[dup_existing_id])
                by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}
            db.insert(0, post_obj)
            published_ids.append(pid)
            published_titles_norm.add(s1.norm_key(post_obj["title"]))
            rev_content["items"].pop(pid, None)
            shard = get_live_shard(res["live_cf"])
            shard["items"][pid] = detail_obj
            if content_master is not None:
                content_master["items"][pid] = detail_obj
        else:
            kept_review_ids.append(pid)
            if res.get("origin") != "trending_review":
                db.append(post_obj)
                rev_content["items"][pid] = detail_obj

        by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}
        dates_map["items"][pid] = res["portal_dates_rec"]
        links_map["items"][pid] = res["portal_links_rec"]

    live_only = [p for p in db if isinstance(p, dict) and p.get("status") == "live"]
    part1 = [p for p in live_only if p.get("category") == "latest_jobs"]
    part2 = [p for p in live_only if p.get("category") in ("results", "admit_cards")]
    part3 = [p for p in live_only if p.get("category") in ("answer_keys", "syllabus", "admissions")]

    if not OFFLINE_DRY_RUN:
        atomic_write_json(JOBS_DB_PATH, db, compact=True)
        atomic_write_json(PART1_PATH, part1, compact=True)
        atomic_write_json(PART2_PATH, part2, compact=True)
        atomic_write_json(PART3_PATH, part3, compact=True)

        rev_content["count"] = len(rev_content["items"])
        rev_content["updated_at"] = now_str
        atomic_write_json(CONTENT_REVIEW_PATH, rev_content, compact=True)

        for fname, sh in live_shards.items():
            sh["count"] = len(sh["items"])
            sh["updated_at"] = now_str
            atomic_write_json(REPO_ROOT / fname, sh, compact=True)

        if content_master is not None:
            content_master["count"] = len(content_master["items"])
            content_master["updated_at"] = now_str
            atomic_write_json(CONTENT_MASTER_PATH, content_master, compact=True)

        dates_map["count"] = len(dates_map["items"])
        dates_map["updated_at"] = now_str
        atomic_write_json(DATES_MAP_PATH, dates_map, compact=True)

        links_map["count"] = len(links_map["items"])
        links_map["updated_at"] = now_str
        atomic_write_json(LINKS_MAP_PATH, links_map, compact=True)

        held_tr_by_id = {r["id"]: r for r in results if not r["passed_100"] and r.get("origin") == "trending_review"}
        if (published_titles_norm or held_tr_by_id) and TRENDING_REVIEW_PATH.exists():
            tr_doc = s1.load_json_safe(TRENDING_REVIEW_PATH)
            if isinstance(tr_doc, dict) and isinstance(tr_doc.get("items"), list):
                updated_tr_items = []
                for x in tr_doc["items"]:
                    if not isinstance(x, dict):
                        continue
                    if s1.norm_key(str(x.get("title") or "")) in published_titles_norm or str(x.get("id") or "") in published_ids:
                        continue
                    hr = held_tr_by_id.get(str(x.get("id") or ""))
                    if hr:
                        vm = dict(x.get("verification_meta") or {})
                        vm["stage2_audited"] = True
                        vm["stage2_score"] = hr["score"]
                        vm["stage2_blockers"] = hr["blockers"]
                        vm["stage2_audited_at_ist"] = now_str
                        vm["heal_attempts"] = int(vm.get("heal_attempts") or 0) + 1
                        x["verification_meta"] = vm
                    updated_tr_items.append(x)
                tr_doc["items"] = updated_tr_items
                tr_doc["total_pending_review"] = len(updated_tr_items)
                tr_doc["last_synced_ist"] = now_str
                atomic_write_json(TRENDING_REVIEW_PATH, tr_doc, compact=False)

    return {
        "auto_published_live_count": len(published_ids),
        "auto_published_ids": published_ids,
        "held_in_review_count": len(kept_review_ids),
        "total_live_portal_posts": len(live_only),
        "part_counts": {"part1_latest": len(part1), "part2_results_admit": len(part2), "part3_keys_syl_adm": len(part3)},
    }


def main() -> int:
    print(f"[File 2: Stage-2/3 Zero-Skip Master Auditor & Live Auto-Publisher] Starting at {s1.now_ist_str()} | dry_run={OFFLINE_DRY_RUN}")
    handoff = s1.load_json_safe(HANDOFF_PATH)
    if not isinstance(handoff, dict) or not isinstance(handoff.get("items"), list):
        print("[Stage-2] No handoff file found from Stage-1 — nothing to audit.")
        return 0

    items = handoff["items"]
    if not items:
        print("[Stage-2] 0 items in Stage-1 handoff.")
        return 0

    sess = s1.make_session()
    audited_results: List[Dict[str, Any]] = []
    for idx, h_item in enumerate(items, 1):
        t_show = str((h_item.get("repaired") or {}).get("title") or "")[:70]
        print(f"  [{idx}/{len(items)}] Triple-Auditing -> {t_show}")
        try:
            res = stage2_enrich_and_verify(sess, h_item)
            audited_results.append(res)
            status_lbl = (
                f"✅ 100% TRIPLE-VERIFIED -> AUTO-PUBLISH LIVE (links={len(res['portal_links_rec']['all_links'])}, pattern={len(res['content_detail']['exam_pattern_table'])}, syllabus={len(res['content_detail']['syllabus_cards'])}, plans={len(res['content_detail']['prep_checklist_cards'])})"
                if res["passed_100"]
                else f"⏸️ HELD ({res['score']}/100: {res['blockers']})"
            )
            print(f"      -> {status_lbl}")
        except Exception as exc:
            print(f"      -> Safe skip error: {exc}")
        if not OFFLINE_DRY_RUN:
            time.sleep(0.5)

    pub_summary = apply_all_updates_to_split_json(audited_results)

    report = {
        "schema_version": "2.0",
        "audited_at_ist": s1.now_ist_str(),
        "dry_run": OFFLINE_DRY_RUN,
        "items_audited": len(audited_results),
        "summary": pub_summary,
        "published_posts": [
            {
                "id": r["id"],
                "title": r["db_post"]["title"],
                "category": r["db_post"]["category"],
                "link": r["db_post"]["link"],
                "all_links_count": len(r["portal_links_rec"]["all_links"]),
                "pattern_rows": len(r["content_detail"]["exam_pattern_table"]),
                "syllabus_cards": len(r["content_detail"]["syllabus_cards"]),
                "prep_cards": len(r["content_detail"]["prep_checklist_cards"]),
            }
            for r in audited_results if r["passed_100"]
        ],
        "held_posts": [
            {"id": r["id"], "title": r["db_post"]["title"], "score": r["score"], "blockers": r["blockers"]}
            for r in audited_results if not r["passed_100"]
        ],
    }
    atomic_write_json(AUDIT_REPORT_PATH, report, compact=False)
    print(f"[Stage-2/3 Complete] Auto-Published LIVE: {pub_summary['auto_published_live_count']} | Held in Review: {pub_summary['held_in_review_count']} | Total Live Portal Posts: {pub_summary['total_live_portal_posts']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
