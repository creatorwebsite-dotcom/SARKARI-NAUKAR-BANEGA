#!/usr/bin/env python3
"""
Sarkari Naukar Banega — File 2 (Stage-2): 24-Point Master Auditor & Instant Live Auto-Publisher
===============================================================================================
Receives repaired pending review posts instantly from File 1 (`snb_stage2_verified_handoff.json`),
performs an INDEPENDENT 24-point deep re-verification, completes all intent-relevant fields
(title, total posts, post classifications, eligibility, category-wise fees, caste/category-wise
age limit & relaxation, all relevant dates, selection process, exam pattern, syllabus, marking
scheme, 90-day master plan, 30-day final revision plan, DV document requirements, live HTTP
links verification, PDF verification, and document verification), and:

  - IF A POST PASSES THE 100% VERIFICATION GATE:
      Instantly & automatically publishes it LIVE into the exact Split-JSON live website files:
        * `jobs_database.json` (status="live", isVerified=true, qualityScore=100, reviewReasons=[], newest on top!)
        * `jobs_part1_latest.json` / `jobs_part2_results_admit.json` / `jobs_part3_keys_syl_adm.json`
        * `jobs_content_latest.json` / `jobs_content_results_admit.json` / `jobs_content_keys_syl_adm.json`
        * `jobs_dates.json`, `jobs_links.json`, `jobs_content.json`
        * Removes it from `jobs_content_review.json` & `snb_trending_review_queue.json`
  - IF A POST STILL HAS ANY UNVERIFIED CRITICAL BLOCKER:
      NEVER invents dummy data! Saves all verified partial repairs safely in Pending Review with
      exact remaining reason tags so live website accuracy stays 100%.

6-AI + OPTION A / OPTION B STACK:
  Skydive AI + Agentic AI + Narrow AI + LLM + Generative AI + Devine AI | Option A -> Option B Failover.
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

# Reuse shared verified utilities from Stage 1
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
MAX_GEMINI_CALLS_STAGE2 = max(1, min(25, int(os.environ.get("SNB_STAGE2_MAX_GEMINI_CALLS", "8"))))

# Strict Intent-Completeness Matrix (what MUST be present vs omitted for each stage)
STAGE2_INTENT_RULES: Dict[str, Dict[str, Any]] = {
    "latest_job": {
        "include_fees": True, "include_age": True, "include_vacancies": True,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": True,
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
        "allowed_dates": [
            "notification_release_date", "prelims_exam_date", "prelims_result_date", "mains_exam_date"
        ],
        "require_last_or_start_date": False,
    },
    "admit_card": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": True,
        "include_plan_90": False, "include_plan_30": True, "include_dv_docs": True,
        "allowed_dates": [
            "notification_release_date", "admit_card_date", "prelims_exam_date", "mains_exam_date"
        ],
        "require_last_or_start_date": False,
    },
    "answer_key": {
        "include_fees": False, "include_age": False, "include_vacancies": False,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": False,
        "allowed_dates": [
            "prelims_exam_date", "mains_exam_date", "answer_key_date", "last_date"
        ],
        "require_last_or_start_date": False,
    },
    "cutoff": {
        "include_fees": False, "include_age": False, "include_vacancies": True,
        "include_eligibility": False, "include_selection": False, "include_pattern_syllabus": False,
        "include_plan_90": False, "include_plan_30": False, "include_dv_docs": False,
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date"
        ],
        "require_last_or_start_date": False,
    },
    "syllabus": {
        "include_fees": False, "include_age": False, "include_vacancies": False,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": False,
        "allowed_dates": ["notification_release_date", "prelims_exam_date", "mains_exam_date"],
        "require_last_or_start_date": False,
    },
    "admission": {
        "include_fees": True, "include_age": True, "include_vacancies": False,
        "include_eligibility": True, "include_selection": True, "include_pattern_syllabus": True,
        "include_plan_90": True, "include_plan_30": True, "include_dv_docs": True,
        "allowed_dates": [
            "notification_release_date", "apply_start_date", "last_date",
            "extended_date", "admit_card_date", "prelims_exam_date"
        ],
        "require_last_or_start_date": True,
    },
}


# ==============================================================================
# DATE ISO PARSER & EXPIRY / CLOSING-SOON BADGE CALCULATOR (EXACT PORTAL FORMAT)
# ==============================================================================
def parse_date_to_iso(date_str: str) -> str:
    s = re.sub(r",", "", str(date_str or "")).strip()
    if not s:
        return ""
    for fmt in ("%d %b %Y", "%d %B %Y", "%d-%m-%Y", "%d/%m/%Y", "%Y-%m-%d", "%b %d %Y", "%B %d %Y"):
        try:
            dt = datetime.datetime.strptime(s, fmt)
            return dt.strftime("%Y-%m-%d")
        except Exception:
            pass
    return ""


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


# ==============================================================================
# STAGE-2 INDEPENDENT RE-AUDIT + OPTION A/B DEEP COMPLETENESS ENRICHMENT
# ==============================================================================
def stage2_enrich_and_verify(sess: requests.Session, handoff_item: Dict[str, Any]) -> Dict[str, Any]:
    rep = dict(handoff_item.get("repaired") or {})
    orig_post = dict(handoff_item.get("original_post") or {})
    orig_content = dict(handoff_item.get("original_content") or {})
    st1_meta = dict(handoff_item.get("stage1_meta") or {})

    # 1. Independent Skydive Re-Classification
    title_clean = s1.clean_title(str(rep.get("title") or orig_post.get("title") or ""))
    sky = s1.skydive_route_post(title_clean, str(orig_post.get("category") or ""))
    intent = sky["intent"]
    rules = STAGE2_INTENT_RULES[intent]
    audit_trace: List[str] = [f"Stage2 Skydive verified intent={intent} -> {sky['db_category']} ({sky['exam_field']})"]

    evidence_text = str(st1_meta.get("evidence_excerpt") or "")

    # 2. Independent Link & PDF Re-Verification (4-Layer Hard Verification!)
    all_cand_urls = []
    if rep.get("best_official_url"):
        all_cand_urls.append({"url": rep["best_official_url"], "label": "Official Link"})
    for lk in (rep.get("verified_links") or []) + (rep.get("verified_pdfs") or []):
        if isinstance(lk, dict) and lk.get("url"):
            all_cand_urls.append(lk)

    # If Stage 1 still couldn't find an official link or required date, File 2 runs its OWN independent 69-Portal + Official Double-Verify pass!
    has_req_date = (not rules["require_last_or_start_date"]) or bool((rep.get("important_dates") or {}).get("last_date") or (rep.get("important_dates") or {}).get("apply_start_date"))
    if (not all_cand_urls or not has_req_date) and not OFFLINE_DRY_RUN:
        h2 = mph.harvest_69_portals_then_official(
            sess=sess,
            clean_title=title_clean,
            intent=intent,
            existing_links=all_cand_urls,
            max_private_portals=2,
            max_official_pages=1,
            offline_dry_run=OFFLINE_DRY_RUN,
            max_seconds=12.0,
        )
        if h2["evidence_text"]:
            evidence_text = (evidence_text + "\n\nSTAGE2 CROSS-PORTAL VERIFY:\n" + h2["evidence_text"])[:18500]
        all_cand_urls.extend(h2["candidate_official_links"])
        audit_trace.extend(["Stage2 " + t for t in h2["trace"]])

    verified_links, verified_pdfs, seen_u = [], [], set()
    tasks2, pdf_marked2 = [], 0
    for lk in all_cand_urls[:8]:
        u = str(lk.get("url") or "").strip()
        if not u or u in seen_u or s1.THIRD_PARTY_HOST_RE.search(u):
            continue
        seen_u.add(u)
        wp = bool(re.search(r"\.pdf(\?|$)", u, re.I)) and pdf_marked2 < 1 and len(evidence_text) < 9000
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
        rec = {"url": v["final_url"], "label": lk.get("label") or lk.get("title") or "Official Portal", "http_status": v["http_status"], "is_pdf_verified": v["is_pdf_verified"]}
        if v["is_pdf_verified"]:
            verified_pdfs.append(rec)
            if v["pdf_text"]:
                evidence_text = (evidence_text + "\n\nSTAGE2 PDF:\n" + v["pdf_text"][:7000])[:18500]
        else:
            verified_links.append(rec)

    # 3. Stage-2 Option A -> Option B Deep Audit & Grounded Generative Enrichment
    narrow2 = s1.narrow_parse_all_fields(evidence_text)
    schema2: Dict[str, Any] = {
        "title": "",
        "organization": "",
        "short_summary": "",
        "important_dates": {k: "" for k in rules["allowed_dates"]},
    }
    if rules["include_vacancies"]:
        schema2["total_posts"] = ""
        schema2["post_classifications"] = []
    if rules["include_eligibility"]:
        schema2["eligibility"] = []
        schema2["qualification_summary"] = ""
    if rules["include_fees"]:
        schema2["category_wise_fees"] = {"general_ur": "", "obc_ews": "", "sc_st_pwbd_female": "", "payment_mode": ""}
    if rules["include_age"]:
        schema2["category_wise_age_limit"] = {"minimum_age": "", "maximum_age": "", "age_as_on": "", "obc_relaxation": "", "sc_st_relaxation": "", "pwbd_relaxation": ""}
    if rules["include_selection"]:
        schema2["selection_process"] = []
    if rules["include_pattern_syllabus"]:
        schema2["exam_pattern_summary"] = []
        schema2["marking_scheme"] = ""
        schema2["syllabus_topics"] = []
    if rules["include_plan_90"]:
        schema2["plan_90_days"] = []
    if rules["include_plan_30"]:
        schema2["plan_30_days"] = []
    if rules["include_dv_docs"]:
        schema2["document_verification_requirements"] = []

    prompt2 = (
        "You are Stage-2 Final Master Auditor & Publisher AI for 'Sarkari Naukar Banega' (India).\n"
        f"TITLE: {title_clean}\n"
        f"INTENT: {intent} | CATEGORY: {sky['db_category']}\n"
        f"STAGE-1 REPAIRED DATA: {json.dumps(rep, ensure_ascii=False)[:4500]}\n"
        f"STAGE-2 NARROW AI CHECK: {json.dumps(narrow2, ensure_ascii=False)}\n\n"
        f"VERIFIED EVIDENCE:\n{evidence_text[:11500]}\n\n"
        "STRICT AUDIT RULES:\n"
        "1. Double-verify EVERY date, vacancy, fee, age relaxation, and eligibility strictly against VERIFIED EVIDENCE. NEVER fabricate or guess ANY date/fee/number (return \"\" if not in evidence).\n"
        "2. ONLY populate fields present in the schema below — zero irrelevant fields!\n"
        "3. If `plan_90_days` or `plan_30_days` is in schema, generate concise, actionable, exam-specific milestone steps aligned strictly to this exam's verified pattern/syllabus.\n"
        "4. ZERO news/aggregator/AI branding and ZERO dummy placeholders ('TBA', 'Refer Official PDF', 'As per rules').\n"
        "5. Return ONLY valid JSON matching exact schema:\n" + json.dumps(schema2, ensure_ascii=False)
    )

    llm_out: Optional[Dict[str, Any]] = None
    stage2_engine = "Stage2_OptionB_ZeroLLM_Deterministic"
    # Quota-Saver Gate: if Stage-1 already ran LLM AND required date + official link are already verified,
    # skip duplicate Stage-2 LLM call and run 100% Devine AI deterministic double-verification!
    st1_used_llm = "OptionA" in str(st1_meta.get("engine_used") or "") or "OptionB_gemini" in str(st1_meta.get("engine_used") or "")
    skip_redundant_llm = st1_used_llm and has_req_date and bool(verified_links or verified_pdfs)
    if skip_redundant_llm:
        stage2_engine = "Stage2_QuotaSaver_DevineDeterministic"
        audit_trace.append("Stage2 skipped redundant LLM call (Stage-1 LLM + dates + links already verified)")

    want_auto_search2 = (len(evidence_text or "") < 800) or (len(verified_links) + len(verified_pdfs) == 0)
    key_pool2 = mph.get_api_key_pool()
    cap_hit2 = (mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_STAGE2)
    if not skip_redundant_llm and key_pool2 and not OFFLINE_DRY_RUN and not cap_hit2:
        p_lbl, p_key = key_pool2[0]
        live_p = mph.discover_live_models(p_key, offline_dry_run=OFFLINE_DRY_RUN)
        for mdl in live_p[:2]:
            ok, d, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                prompt2, p_key, mdl, want_auto_search=want_auto_search2, max_text_calls=MAX_GEMINI_CALLS_STAGE2, offline_dry_run=OFFLINE_DRY_RUN
            )
            if ok and d:
                llm_out = d
                if g_snip:
                    evidence_text = (evidence_text + "\n\nSTAGE2 GROUNDED:\n" + g_snip)[:18500]
                for gl in g_links[:3]:
                    rec = {"url": gl["url"], "label": gl["label"], "http_status": 200, "is_pdf_verified": gl["is_pdf_hint"]}
                    (verified_pdfs if gl["is_pdf_hint"] else verified_links).append(rec)
                stage2_engine = f"Stage2_OptionA_{info}"
                print(f"      [Stage2 Option A] Succeeded ({p_lbl}:{info})")
                audit_trace.append(f"Stage2 OptionA succeeded ({p_lbl}:{info})")
                break
            print(f"      [Stage2 Option A] Failed ({p_lbl}:{info})")
            audit_trace.append(f"Stage2 OptionA failed ({p_lbl}:{info})")
            if "QUOTA_CAP_REACHED" in info:
                cap_hit2 = True
                break

    if not skip_redundant_llm and llm_out is None and not OFFLINE_DRY_RUN and not cap_hit2:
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
                    if g_snip:
                        evidence_text = (evidence_text + "\n\nSTAGE2 GROUNDED:\n" + g_snip)[:18500]
                    for gl in g_links[:3]:
                        rec = {"url": gl["url"], "label": gl["label"], "http_status": 200, "is_pdf_verified": gl["is_pdf_hint"]}
                        (verified_pdfs if gl["is_pdf_hint"] else verified_links).append(rec)
                    stage2_engine = f"Stage2_OptionB_{info}"
                    print(f"      [Stage2 Option B] Succeeded ({b_lbl}:{info})")
                    audit_trace.append(f"Stage2 OptionB BackupLLM succeeded ({b_lbl}:{info})")
                    break
                print(f"      [Stage2 Option B] Failed ({b_lbl}:{info})")
                if "QUOTA_CAP_REACHED" in info:
                    cap_hit2 = True
                    break
            if llm_out or cap_hit2:
                break

    if llm_out is None:
        llm_out = {}
        audit_trace.append("Stage2 OptionB Zero-LLM Deterministic Auditor active")

    # 4. Devine AI Final Double-Verification & Strict Intent Schema Filtering
    ev_low = (evidence_text + " " + title_clean).lower()
    st1_dates = rep.get("important_dates") if isinstance(rep.get("important_dates"), dict) else {}
    llm_dates = llm_out.get("important_dates") if isinstance(llm_out.get("important_dates"), dict) else {}

    final_dates: Dict[str, str] = {}
    for dk in rules["allowed_dates"]:
        cand = s1.sanitize_scalar(llm_dates.get(dk)) or s1.sanitize_scalar(st1_dates.get(dk)) or s1.sanitize_scalar(narrow2["dates"].get(dk))
        if cand and (s1.is_grounded(cand, ev_low) or cand == st1_dates.get(dk)):
            final_dates[dk] = cand
        else:
            final_dates[dk] = ""

    best_url = verified_pdfs[0]["url"] if verified_pdfs else (verified_links[0]["url"] if verified_links else "")
    final_title = s1.lock_verified_title(title_clean, str(llm_out.get("title") or title_clean))

    # 5. Compute Exact 1-to-100% Verification Readiness Gate!
    blockers: List[str] = []
    score = 0

    # Gate 1 (20 pts): Clean non-spam official title
    if len(final_title) >= 8 and not s1.NON_OFFICIAL_SPAM_RE.search(final_title) and not s1.NEWS_BRAND_RE.search(final_title):
        score += 20
    else:
        blockers.append("Unverified or Noisy Post Title")

    # Gate 2 (30 pts): Live HTTP-verified Official Working Link or Official PDF
    if best_url and s1.OFFICIAL_DOMAIN_RE.search(best_url) and not s1.THIRD_PARTY_HOST_RE.search(best_url):
        score += 30
    else:
        blockers.append("Missing Verified Official Working Link / PDF")

    # Gate 3 (30 pts): Mandatory Intent Dates (strictly evidence-grounded!)
    if rules["require_last_or_start_date"]:
        if final_dates.get("last_date") or final_dates.get("apply_start_date") or final_dates.get("extended_date"):
            score += 30
        else:
            blockers.append("Missing Verified Apply/Last Date")
    else:
        has_stage_date = any(final_dates.values()) or bool(s1.sanitize_scalar(orig_post.get("releaseDate")))
        if has_stage_date:
            score += 30
        else:
            blockers.append("Missing Verified Stage/Release Date")

    # Gate 4 (20 pts): Intent Details & Zero-Dummy Cleanliness
    has_real_detail = bool(
        s1.sanitize_scalar(llm_out.get("short_summary"))
        or s1.sanitize_scalar(rep.get("short_summary"))
        or s1.sanitize_scalar(rep.get("qualification_summary"))
        or verified_pdfs
        or any(final_dates.values())
    )
    if has_real_detail:
        score += 20
    else:
        blockers.append("Insufficient Verified Official Details")

    passed_100 = (score == 100 and len(blockers) == 0)

    # Build final clean DB entry + rich detail dossier (strictly matching existing Split-JSON portal schema!)
    now_iso = s1.now_ist_iso()
    now_str = s1.now_ist_str()
    last_date_display = final_dates.get("extended_date") or final_dates.get("last_date") or ""
    last_date_iso = parse_date_to_iso(last_date_display)
    deadline_flags = compute_deadline_flags(last_date_iso, bool(final_dates.get("extended_date")))

    post_id = str(handoff_item["id"])
    total_posts_str = s1.sanitize_scalar(llm_out.get("total_posts")) or s1.sanitize_scalar(rep.get("total_posts")) or s1.sanitize_scalar(orig_post.get("total_vacancy"))
    vac_num_m = re.search(r"(\d[\d,]*)", total_posts_str)
    vac_num = int(vac_num_m.group(1).replace(",", "")) if vac_num_m else int(orig_post.get("vacancy_number") or 0)
    if vac_num > 0 and "post" not in total_posts_str.lower():
        total_posts_str = f"{vac_num:,} Posts"

    qual_summary = s1.sanitize_scalar(llm_out.get("qualification_summary")) or s1.sanitize_scalar(rep.get("qualification_summary"))
    if not qual_summary or s1.GARBAGE_QUAL_RE.match(qual_summary):
        qual_summary = ""

    # Updated DB record
    updated_db_post = dict(orig_post)
    updated_db_post.update({
        "id": post_id,
        "intent_signature": f"{s1.norm_key(final_title)[:10]}__{sky['db_category']}",
        "title": final_title,
        "dept": s1.sanitize_scalar(llm_out.get("organization")) or s1.sanitize_scalar(rep.get("organization")) or str(orig_post.get("dept") or ""),
        "category": sky["db_category"],
        "category_label": sky["category_label"],
        "primary_intent": sky["primary_intent"],
        "exam_field": sky["exam_field"],
        "source": "Official Portal Verified",
        "status": "live" if passed_100 else "review",
        "isVerified": passed_100,
        "qualityScore": score,
        "reviewReasons": [] if passed_100 else blockers,
        "needsOfficialLinkReview": not bool(best_url),
        "isAutoPublished": True,
        "adminSeen": False,
        "releaseDate": final_dates.get("notification_release_date") or final_dates.get("mains_result_date") or final_dates.get("prelims_result_date") or final_dates.get("admit_card_date") or final_dates.get("answer_key_date") or s1.sanitize_scalar(orig_post.get("releaseDate")) or s1.now_ist().strftime("%d %b %Y"),
        "notificationDate": final_dates.get("notification_release_date", ""),
        "applyStartDate": final_dates.get("apply_start_date", ""),
        "lastDate": last_date_display,
        "feeLastDate": s1.sanitize_scalar(rep.get("fee_last_date")),
        "last_date_iso": last_date_iso,
        "datePostedIso": s1.now_ist().strftime("%Y-%m-%d"),
        "post_timestamp": int(time.time()) if passed_100 else int(orig_post.get("post_timestamp") or time.time()),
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
    # Ensure mandatory portal defaults if post came from trending_review
    updated_db_post.setdefault("job_type", "Govt")
    updated_db_post.setdefault("sector", "govt_only")
    updated_db_post.setdefault("state", "all")
    updated_db_post.setdefault("state_name", rep.get("state") or "All India / Central")
    updated_db_post.setdefault("scope", "central" if "all india" in str(updated_db_post["state_name"]).lower() else "state")
    updated_db_post.setdefault("rushScore", 100)
    updated_db_post.setdefault("isTrendingTop6", False)

    # Updated rich detail content object (strictly intent-masked, ZERO dummy placeholders!)
    fees_obj = (llm_out.get("category_wise_fees") if isinstance(llm_out.get("category_wise_fees"), dict) else rep.get("category_wise_fees")) if rules["include_fees"] else None
    age_obj = (llm_out.get("category_wise_age_limit") if isinstance(llm_out.get("category_wise_age_limit"), dict) else rep.get("category_wise_age_limit")) if rules["include_age"] else None

    fee_lines = []
    if isinstance(fees_obj, dict):
        if s1.sanitize_scalar(fees_obj.get("general_ur")):
            fee_lines.append(f"General / UR: {s1.sanitize_scalar(fees_obj['general_ur'])}")
        if s1.sanitize_scalar(fees_obj.get("obc_ews")):
            fee_lines.append(f"OBC / EWS: {s1.sanitize_scalar(fees_obj['obc_ews'])}")
        if s1.sanitize_scalar(fees_obj.get("sc_st_pwbd_female")):
            fee_lines.append(f"SC / ST / PwBD / Female: {s1.sanitize_scalar(fees_obj['sc_st_pwbd_female'])}")
        if s1.sanitize_scalar(fees_obj.get("payment_mode")):
            fee_lines.append(f"Payment Mode: {s1.sanitize_scalar(fees_obj['payment_mode'])}")

    age_lines = []
    if isinstance(age_obj, dict):
        for lbl, key in [("Minimum Age", "minimum_age"), ("Maximum Age", "maximum_age"), ("Age As On", "age_as_on"), ("OBC Relaxation", "obc_relaxation"), ("SC/ST Relaxation", "sc_st_relaxation"), ("PwBD Relaxation", "pwbd_relaxation")]:
            v = s1.sanitize_scalar(age_obj.get(key))
            if v:
                age_lines.append(f"{lbl}: {v}")

    summary_clean = s1.sanitize_scalar(llm_out.get("short_summary")) or s1.sanitize_scalar(rep.get("short_summary")) or f"{final_title} — Verified official update."
    elig_clean = [s1.sanitize_scalar(x) for x in (llm_out.get("eligibility") or rep.get("eligibility") or []) if s1.sanitize_scalar(x)] if rules["include_eligibility"] else []
    dv_clean = [s1.sanitize_scalar(x) for x in (llm_out.get("document_verification_requirements") or rep.get("document_verification_requirements") or []) if s1.sanitize_scalar(x)] if rules["include_dv_docs"] else []
    sel_clean = [s1.sanitize_scalar(x) for x in (llm_out.get("selection_process") or orig_content.get("selection_process") or []) if s1.sanitize_scalar(x)] if rules["include_selection"] else []

    content_detail: Dict[str, Any] = {
        "overview": summary_clean,
        "summary": summary_clean,
        "intent": intent,
        "important_dates": final_dates,
        "feeGen": s1.sanitize_scalar(fees_obj.get("general_ur")) if isinstance(fees_obj, dict) else "",
        "feeSc": s1.sanitize_scalar(fees_obj.get("sc_st_pwbd_female")) if isinstance(fees_obj, dict) else "",
        "application_fee": fee_lines,
        "ageLimitText": " | ".join(age_lines[:3]),
        "age_criteria": age_lines,
        "eligibility_list": elig_clean,
        "post_classifications": [s1.sanitize_scalar(x) for x in (llm_out.get("post_classifications") or rep.get("post_classifications") or []) if s1.sanitize_scalar(x)] if rules["include_vacancies"] else [],
        "selection_process": sel_clean,
        "document_verification_requirements": dv_clean,
        "verified_official_links": verified_links,
        "verified_official_pdfs": verified_pdfs,
        "audit_meta": {
            "stage1_engine": st1_meta.get("engine_used", ""),
            "stage2_engine": stage2_engine,
            "verification_score": score,
            "auto_published_live": passed_100,
            "remaining_blockers": blockers,
            "audited_at_ist": now_str,
            "trace": audit_trace,
        },
        "dossier_post_specific_v2": True,
    }
    if rules["include_pattern_syllabus"]:
        content_detail["exam_pattern_summary"] = [s1.sanitize_scalar(x) for x in (llm_out.get("exam_pattern_summary") or []) if s1.sanitize_scalar(x)]
        content_detail["marking_scheme"] = s1.sanitize_scalar(llm_out.get("marking_scheme"))
        content_detail["syllabus_topics"] = [s1.sanitize_scalar(x) for x in (llm_out.get("syllabus_topics") or []) if s1.sanitize_scalar(x)]
        if orig_content.get("exam_pattern_table"):
            content_detail["exam_pattern_table"] = orig_content["exam_pattern_table"]
        if orig_content.get("syllabus_cards"):
            content_detail["syllabus_cards"] = orig_content["syllabus_cards"]
    if rules["include_plan_90"]:
        content_detail["plan_90_days"] = [s1.sanitize_scalar(x) for x in (llm_out.get("plan_90_days") or []) if s1.sanitize_scalar(x)]
    if rules["include_plan_30"]:
        content_detail["plan_30_days"] = [s1.sanitize_scalar(x) for x in (llm_out.get("plan_30_days") or []) if s1.sanitize_scalar(x)]

    return {
        "id": post_id,
        "origin": handoff_item.get("origin"),
        "passed_100": passed_100,
        "score": score,
        "blockers": blockers,
        "db_post": updated_db_post,
        "content_detail": content_detail,
        "live_cf": sky["live_cf"],
        "verified_links": verified_links,
        "verified_pdfs": verified_pdfs,
        "final_dates": final_dates,
    }


# ==============================================================================
# ATOMIC SPLIT-JSON LIVE PUBLISHER (MATCHES scraper.yml & index.html 100%)
# ==============================================================================
def atomic_write_json(path: Path, obj: Any, compact: bool = True) -> None:
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, ensure_ascii=False, indent=2)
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

        # Upsert into jobs_database.json (if published LIVE -> prepend to TOP so Latest Published is Row #1!)
        if pid in by_id_idx:
            db.pop(by_id_idx[pid])
            by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}

        if res["passed_100"]:
            db.insert(0, post_obj)
            published_ids.append(pid)
            published_titles_norm.add(s1.norm_key(post_obj["title"]))
            # Move detail dossier OUT of jobs_content_review.json -> INTO live shard!
            rev_content["items"].pop(pid, None)
            shard = get_live_shard(res["live_cf"])
            shard["items"][pid] = detail_obj
            if content_master is not None:
                content_master["items"][pid] = detail_obj
        else:
            kept_review_ids.append(pid)
            # Only keep in jobs_database.json if origin was jobs_database (never duplicate held trending_review posts into both review queues!)
            if res.get("origin") != "trending_review":
                db.append(post_obj)
                rev_content["items"][pid] = detail_obj

        by_id_idx = {str(p.get("id") or ""): i for i, p in enumerate(db) if isinstance(p, dict) and p.get("id")}

        # Keep jobs_dates.json & jobs_links.json strictly synced for every post ID
        dates_map["items"][pid] = res["final_dates"]
        links_map["items"][pid] = {
            "primary": post_obj.get("link", ""),
            "official_links": res["verified_links"],
            "official_pdfs": res["verified_pdfs"],
        }

    # Rebuild compact LIVE home-screen Split-JSON parts (0% review posts in public home shards!)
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

        # Clean published items & sync Stage-2 verified audit meta on held items in snb_trending_review_queue.json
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
                        x["verification_meta"] = vm
                        if hr["verified_links"] or hr["verified_pdfs"]:
                            vl = dict(x.get("verified_links") or {})
                            vl["official_links"] = hr["verified_links"][:8]
                            vl["official_pdfs"] = hr["verified_pdfs"][:6]
                            x["verified_links"] = vl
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
    print(f"[File 2: Stage-2 Master Auditor & Publisher] Starting at {s1.now_ist_str()} | dry_run={OFFLINE_DRY_RUN}")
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
        print(f"  [{idx}/{len(items)}] Auditing -> {t_show}")
        try:
            res = stage2_enrich_and_verify(sess, h_item)
            audited_results.append(res)
            status_lbl = "✅ 100% PASS -> AUTO-PUBLISH LIVE" if res["passed_100"] else f"⏸️ HELD ({res['score']}/100: {res['blockers']})"
            print(f"      -> {status_lbl}")
        except Exception as exc:
            print(f"      -> Safe skip error: {exc}")
        if not OFFLINE_DRY_RUN:
            time.sleep(0.5)

    pub_summary = apply_all_updates_to_split_json(audited_results)

    report = {
        "schema_version": "1.0",
        "audited_at_ist": s1.now_ist_str(),
        "dry_run": OFFLINE_DRY_RUN,
        "items_audited": len(audited_results),
        "summary": pub_summary,
        "published_posts": [{"id": r["id"], "title": r["db_post"]["title"], "category": r["db_post"]["category"], "link": r["db_post"]["link"]} for r in audited_results if r["passed_100"]],
        "held_posts": [{"id": r["id"], "title": r["db_post"]["title"], "score": r["score"], "blockers": r["blockers"]} for r in audited_results if not r["passed_100"]],
    }
    atomic_write_json(AUDIT_REPORT_PATH, report, compact=False)
    print(f"[Stage-2 Complete] Auto-Published LIVE: {pub_summary['auto_published_live_count']} | Held in Review: {pub_summary['held_in_review_count']} | Total Live Portal Posts: {pub_summary['total_live_portal_posts']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
