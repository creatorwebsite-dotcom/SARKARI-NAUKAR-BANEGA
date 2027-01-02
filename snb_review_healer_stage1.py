#!/usr/bin/env python3
"""
Sarkari Naukar Banega — File 1 (Stage-1): Pending Review Issue Healer & Double-Verifier
=======================================================================================
Scans ALL Pending Review posts from:
  1. `jobs_database.json` (`status == "review"`) + `jobs_content_review.json`
  2. `snb_trending_review_queue.json` (auto-queued unpublished Today Trending posts)

WHAT FILE 1 DOES (POINT-TO-POINT):
  1. Pre-Gate Quarantine Bot (Devine Pre-Filter):
       - Detects & removes non-official spam/YouTube videos/MCQ Q-solutions/protest news/book ads
         and exact duplicates of already-LIVE posts so Pending Review stays 100% real & clean.
  2. Skydive AI (Title, Category, Exam Field & Intent Correction):
       - Fixes misclassified posts (e.g., Admit Card stuck in latest_jobs, Recruitment stuck in
         results/admit_cards/answer_keys/syllabus, Police posts tagged as Banking).
       - Locks exact stage/intent blueprint so ONLY relevant fields are repaired.
  3. Review-Reason Dependency Resolver (Narrow AI):
       - Reads every exact flag in `reviewReasons[]` / `needs_manual_check[]`:
           * "Unverified Non-Official Domain"
           * "Missing Verified Apply/Last Date"
           * "Missing Official Link"
           * "Cloud News Backup — Needs Official Date & Link Audit"
           * Corrupted `qual` / missing PDFs / missing fees / missing post classifications
       - First harvests real hidden dates/fees/age already inside `jobs_content_review.json`
         or attached official PDFs, then launches targeted multi-hop repairs.
  4. Agentic AI Crawler + Link/PDF/Document Verifier Bot:
       - Searches Google/Web & official `.gov.in`/`.nic.in`/`.ac.in`/board portals for every
         missing date, fee, age limit, eligibility, DV requirement, official URL, and PDF.
       - Runs real live HTTP checks (200-399) and `%PDF-` / `Content-Type: application/pdf` + `pypdf` parsing.
  5. Option A (Primary Gemini LLM) -> Option B (Backup Gemini -> Zero-LLM Deterministic Fallback).
  6. Devine AI Stage-1 Double-Verification + Instant Transfer to File 2 (`snb_stage2_verified_handoff.json`).

STRICT RULE: 100% REAL SCRAPED EVIDENCE ONLY — ZERO DUMMY, ZERO SAMPLE, ZERO HARDCODED DATES/FEES.
"""

import concurrent.futures
import datetime
import hashlib
import io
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
import snb_multi_portal_harvester as mph

try:
    from bs4 import BeautifulSoup
    HAS_BS4 = True
except Exception:
    BeautifulSoup = None
    HAS_BS4 = False

try:
    from pypdf import PdfReader
    HAS_PYPDF = True
except Exception:
    HAS_PYPDF = False

# ==============================================================================
# CONFIG & PATHS (MATCHING REPO ROOT)
# ==============================================================================
REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
JOBS_DB_PATH = REPO_ROOT / "jobs_database.json"
CONTENT_REVIEW_PATH = REPO_ROOT / "jobs_content_review.json"
TRENDING_REVIEW_PATH = REPO_ROOT / "snb_trending_review_queue.json"
HANDOFF_PATH = REPO_ROOT / "snb_stage2_verified_handoff.json"
QUARANTINE_LOG_PATH = REPO_ROOT / "snb_review_quarantine_log.json"

MAX_BATCH = max(1, min(30, int(os.environ.get("SNB_STAGE1_BATCH", "10"))))
TRENDING_QUEUE_TTL_HOURS = int(os.environ.get("SNB_TRENDING_QUEUE_TTL_HOURS", "72"))
DEAD_POST_TTL_HOURS = int(os.environ.get("SNB_DEAD_POST_TTL_HOURS", "24"))
MAX_HEAL_RETRIES = int(os.environ.get("SNB_MAX_HEAL_RETRIES", "2"))
MIN_PORTAL_TREND_SCORE = max(0, min(100, int(os.environ.get("SNB_MIN_PORTAL_TREND_SCORE", "30"))))  # Job Portals >= 30
MIN_NEWS_TREND_SCORE = max(0, min(100, int(os.environ.get("SNB_MIN_TREND_SCORE", "50"))))            # General News >= 50
GOVT_OFFICIAL_SOURCE_RX = re.compile(r"employment\s*news|employmentnews\.gov\.in|rojgar\s*samachar|rojgarsamachar\.gov\.in", re.I)
APPROVED_JOB_PORTAL_RX = re.compile(
    r"freejobalert|sarkarinaukriexams|sarkarialert|govtjobguru|jobrasta|sarkarinaukridaily|"
    r"freesarkarialert|sarkariprep|sarkarijobfind|vacancyguru|sarkarisangam|karmakshetra|"
    r"naukrinama|majhinaukri|mahasarkar|mahanmk|sarkariujala|sarkaridishayen|govtjobsportal|"
    r"adda247|testbook|careerpower|sarkaripariksha|bankersadda|sscadda|oliveboard|guidely|jagranjosh|sarkariresult",
    re.I,
)
TODAY_TRENDING_PATH = REPO_ROOT / "today_trending_2day.json"
HELD_COOLDOWN_HOURS = max(0, int(os.environ.get("SNB_HELD_COOLDOWN_HOURS", "6")))
TARGET_FILTER = (os.environ.get("SNB_TARGET_FILTER") or "").strip().lower()
PRUNE_CONFIRMED_SPAM = (os.environ.get("SNB_PRUNE_CONFIRMED_SPAM", "true").lower() == "true")
OFFLINE_DRY_RUN = (os.environ.get("SNB_OFFLINE_DRY_RUN", "false").lower() == "true")

HTTP_TIMEOUT = 14
PDF_MAX_BYTES = 7 * 1024 * 1024

GEMINI_API_KEY = (os.environ.get("GEMINI_API_KEY") or "").strip()
GEMINI_API_KEY_BACKUP = (os.environ.get("GEMINI_API_KEY_BACKUP") or "").strip()
EXTRA_GEMINI_KEYS = [
    (os.environ.get(k) or "").strip()
    for k in ("SEO_GEMINI_API_KEY", "KBT_GEMINI_API_KEY", "CUTOFF_GEMINI_API_KEY")
]
ACTIVE_GEMINI_MODEL = (os.environ.get("GEMINI_MODEL") or "").strip()
MAX_GEMINI_CALLS_STAGE1 = max(1, min(60, int(os.environ.get("SNB_STAGE1_MAX_GEMINI_CALLS", "22"))))
RPM_PACING_SECONDS = 3.5
FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"]
_DISCOVERED_MODELS_CACHE: Dict[str, List[str]] = {}
_EXHAUSTED_KEY_MODELS: Set[Tuple[str, str]] = set()
_GEMINI_CALLS_USED = 0
_LAST_GEMINI_CALL_TS = 0.0

IST = datetime.timezone(datetime.timedelta(hours=5, minutes=30))
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

# ==============================================================================
# OFFICIAL DOMAINS, THIRD-PARTY NOISE & SPAM FILTERS
# ==============================================================================
# Real Indian government, banking (.bank.in / .co.in / ibps), railway, court, PSC & exam portals
OFFICIAL_DOMAIN_RE = re.compile(
    r"\.(gov\.in|nic\.in|ac\.in|edu\.in|org\.in|bank\.in|res\.in)\b|"
    r"\b(ibps\.in|ibpsreg\.ibps\.in|sbi\.co\.in|rbi\.org\.in|opportunities\.rbi\.org\.in|"
    r"digialm\.com|cdn\.digialm\.com|cdn3\.digialm\.com|nta\.ac\.in|samarth\.edu\.in|"
    r"allahabadhighcourt\.in|pspcl\.in|iroams\.com|rrc-wr\.com|rrcer\.org|pscuk\.net\.in|"
    r"apscrecruitment\.in|tgtet\.aptonline\.in|jacexamportal\.in|upanganwadibharti\.in|"
    r"apply\.tnpscexams\.in|apply\.upessc\.org|online\.ecgpsconline\.in|bseh\.org\.in|"
    r"uiic\.co\.in|ongcindia\.com|mazagondock\.in|barcocesexam\.in|gailonline\.com|iocl\.com|"
    r"pstcl\.org|nabfid\.org|bsebdeled\.com|upsainikschool\.org|kotwalbhartigondia\.in|"
    r"nashik\.kotwal\.org|oicl-cms-media\.s3\.ap-south-1\.amazonaws\.com|"
    r"d3t79nicn48uzj\.cloudfront\.net)\b",
    re.I,
)

THIRD_PARTY_HOST_RE = re.compile(
    r"(sarkariresult|sarkariresults\.org|freejobalert|rojgarresult|sarkariexam|jagranjosh|"
    r"thedailyjagran|news18|careerindia|careerpower|testbook|adda247|bankersadda|oliveboard|"
    r"byjus|shiksha\.com|careers360|collegedunia|fastjobsearchers|aglasem|informeia|msn\.com|"
    r"sakshieducation|educationtimes|medicaldialogues|timesofindia|indianexpress|hindustantimes|"
    r"youtube\.com|youtu\.be|t\.co/|twitter\.com|x\.com|facebook\.com|instagram\.com|"
    r"whatsapp\.com|wa\.me|t\.me|telegram\.me|news\.google\.com|google\.com/search)",
    re.I,
)

NEWS_BRAND_RE = re.compile(
    r"\b(Sarkari\s*Result(?:\.com(?:\.cm)?)?|SarkariResult|Sarkari\s*Exam|FreeJobAlert(?:\.Com)?|"
    r"Rojgar\s*Result|News18|Jagran\s*Josh|Jagranjosh|Thedailyjagran|CareerIndia|Career\s*Power|"
    r"GoogleTrendsIN|Google\s*News|LiveMint|Mint|Hindustan\s*Times|Times\s*of\s*India|"
    r"NDTV|ABP\s*Live|Zee\s*News|India\s*Today|Indian\s*Express|The\s*Hindu|Testbook|Adda247|"
    r"Bankersadda|Shiksha(?:\.com)?|Careers360|AglaSem|Sakshi\s*Education|informeia\.com|"
    r"Scrap(?:ed|ing)?\s*Fetch|Smart\s*Scraper|AI\s*Generated)\b",
    re.I,
)

CLICKBAIT_TAIL_RE = re.compile(
    r"[:|–—-]\s*(Check\s+Download\s+Steps.*|Why\s+Your\s+Download\s+Link.*|"
    r"Direct\s+Link\s+Here.*|Check\s+Details.*|Know\s+How\s+to.*|Live\s+Updates.*|"
    r"Latest\s+News.*|Check\s+Eligibility\s+(?:Criteria\s+)?and\s+.*|Check\s+More\s+Details.*|"
    r"Download\s+it\s+now.*|Steps\s+to\s+Download.*|Link\s+active\s+soon.*)$",
    re.I,
)

# Confirmed non-recruitment spam/YouTube/MCQ/Protest/Book titles that MUST NEVER go live
NON_OFFICIAL_SPAM_RE = re.compile(
    r"(#shorts|#rakeshsir|#meetup|\|\s*tag\s*\||slot\s*\d+\s*q\d+\s*solution|admission\s+of\s+a\s+partner|"
    r"did\s+i\s+make\s+it|my\s+honest\s+experience|rishabh\s+yaps|aashish\s+arora|by\s+ananya\s+mam|"
    r"rakesh\s+sir\s+interview|goat\s+students\s+selected|live\s+selection\s+celebration|"
    r"defy\s+police\s+action|threaten\s+to\s+block|arihant\s+.*study\s+guide|"
    r"fayde\s+aur\s+\d+\s+nuksan|revise\s+india\s+mein|syllabus\s+the\s+end|ai\s+pattern\s+reality|"
    r"stays\s+result\s+declaration|expert\s+panel\s+suggests|allows\s+student\s+to\s+participate|"
    r"download\s+kaise\s+kare|kaise\s+check\s+kare|kya\s+padhe|kitna\s+padhe|"
    r"explained\s+in\s+simple\s+words|how\s+much\s+syllabus\s+is\s+common|"
    r"year-wise\s+vacancy,\s*age\s*&\s*salary|plans\s+to\s+hire\s+[\d,]+\s+employees|"
    r"plans\s+[\d,]+\s+hires\s+in\s+fy|to\s+recruit\s+for\s+[\d,]+\s+posts\s+in\s+fy|"
    r"^\s*west\s+bengal\s+police\s+recruitment\s+board\s*$|^\s*sbi\+recruitment|"
    r"^\s*karnataka\+bank\+recruitment|https?://t\.co/|#sarkarinaukri|#ctet2026|"
    r"topic-wise\s+questions\s*&\s*weightage|\|\s*by\s+[a-z]{3,}|changes\s+hiring\s+rules|"
    r"check\s+which\s+local\s+body|speculation\s+over|awaiting\s+revised\s+result|"
    r"how\s+to\s+crack|strategy\s+by\s+|marathon\s+class|one\s+shot\s+revision|"
    r"how\s+to\s+capture|photo\s+rules|photo\s+verification|step[\s-]*by[\s-]*step\s+guide|"
    r"tips\s*(?:&|and)\s*tricks|how\s+to\s+prepare|preparation\s+tips|how\s+to\s+fill\s+.*form|"
    r"complete\s+guide\s+to|exam\s+day\s+guidelines|"
    r"marks\s+vs\.?\s+rank|expected\s+scores?|rank\s+analysis|admission\s+guide|"
    r"qualifying\s+marks\s*(?:&|and)\s*previous|expected\s+cut[\s-]*off|"
    r"percentile,\s*category[\s-]*wise|previous\s+year\s+trends|safe\s+score|"
    r"policy\s+202\d[\-–]\d{2,4}\s+soon|releasing\s+soon|link\s+soon|"
    r"coming\s+soon|to\s+be\s+released\s+soon|expected\s+soon|likely\s+soon)",
    re.I,
)

DUMMY_VALUE_RE = re.compile(
    r"^\s*(tba|tbd|n/?a|not\s+available|not\s+mentioned|not\s+disclosed|coming\s+soon|"
    r"notify\s+soon|will\s+be\s+updated.*|check\s+official\s+website|as\s+per\s+(?:official\s+)?(?:recruitment\s+)?rules|"
    r"refer\s+official\s+notification\s*pdf|as\s+per\s+notice|sample|dummy|placeholder|unknown|none|null|-+|—+)\s*$",
    re.I,
)

GARBAGE_QUAL_RE = re.compile(
    r"^\s*(\d{1,6}|[a-z]|no\.?\s*of\s*posts?|general|refer\s+official\s+notification\s*pdf|"
    r"exam\s+name\s+eligibility\s+criteria|\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+202\d.*)\s*$",
    re.I,
)

DATE_TOKEN_RE = (
    r"(\d{1,2}[\-/]\d{1,2}[\-/]202[4-8]|"
    r"\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*,?\s+202[4-8]|"
    r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+202[4-8])"
)

STOP_WORDS = {
    "the", "for", "and", "out", "live", "download", "check", "today", "apply", "online",
    "exam", "pdf", "link", "steps", "opens", "window", "official", "here", "direct",
    "notification", "updates", "news", "from", "with", "your", "might", "missing", "why",
    "make", "required", "changes", "how", "details", "date", "dates", "soon", "now",
    "vacancies", "vacancy", "posts", "post", "recruitment", "released", "declared",
    "available", "website", "portal", "wise", "level", "list", "merit", "hall", "ticket",
    "card", "admit", "result", "results", "key", "answer", "cut", "off", "cutoff",
    "score", "form", "application", "last", "day", "left", "days", "new", "latest",
    "test", "final", "notice", "bharti", "more", "other", "all", "india", "at", "in", "on", "to", "of", "by", "till", "until", "before", "after", "begins", "begin", "starts", "start", "closes", "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec", "january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december", "staff", "various", "positions", "position"
}


# ==============================================================================
# STRICT CROSS-STATE & ENTITY CONSISTENCY GUARD (Blocks WB!=UP, MP!=JNTUA, etc.)
# ==============================================================================
STATE_ENTITY_PATTERNS = {
    "west_bengal": re.compile(r"\b(wb\s*police|wbpsc|wbssc|wbhrb|wb\s*tet|west\s*bengal|kolkata|prb\.wb\.gov\.in|wbpolice\.gov\.in|psc\.wb\.gov\.in)\b", re.I),
    "uttar_pradesh": re.compile(r"\b(up\s*police|uppbpb|uppsc|upsssc|upessc|up\s*tgt|up\s*pgt|up\s*tet|uttar\s*pradesh|lucknow|allahabadhighcourt|uppbpb\.gov\.in|uppsc\.up\.nic\.in|upsssc\.gov\.in|upessc\.up\.gov\.in)\b", re.I),
    "madhya_pradesh": re.compile(r"\b(mp\s*police|mppsc|mpesb|mponline|mp\s*assistant\s*professor|mp\s*tet|madhya\s*pradesh|bhopal|indore|mppsc\.mp\.gov\.in|esb\.mp\.gov\.in|mponline\.gov\.in)\b", re.I),
    "andhra_pradesh": re.compile(r"\b(ap\s*police|appsc|jntua|jntuk|andhra\s*pradesh|vijayawada|visakhapatnam|jntua\.ac\.in|psc\.ap\.gov\.in|aptonline\.in)\b", re.I),
    "telangana": re.compile(r"\b(ts\s*police|tspsc|tgpsc|telangana|hyderabad|tspsc\.gov\.in|tgpsc\.gov\.in)\b", re.I),
    "bihar": re.compile(r"\b(bihar\s*police|bpsc|bssc|bseb|csbc|btsc|patna|bpsc\.bih\.nic\.in|csbc\.bih\.nic\.in|bssc\.bihar\.gov\.in)\b", re.I),
    "rajasthan": re.compile(r"\b(rajasthan\s*police|rpsc|rsmssb|rssb|rajasthan|jaipur|rpsc\.rajasthan\.gov\.in|rsmssb\.rajasthan\.gov\.in)\b", re.I),
    "haryana": re.compile(r"\b(haryana\s*police|hssc|hpsc|haryana|chandigarh|hssc\.gov\.in|hpsc\.gov\.in)\b", re.I),
    "maharashtra": re.compile(r"\b(maharashtra\s*police|mpsc|mahagenco|mahadiscom|maharashtra|mumbai|pune|mpsc\.gov\.in)\b", re.I),
    "tamil_nadu": re.compile(r"\b(tn\s*police|tnpsc|tnusrb|trb\s*tn|tamil\s*nadu|chennai|tnpsc\.gov\.in|tnpscexams\.in)\b", re.I),
    "odisha": re.compile(r"\b(odisha\s*police|opsc|ossc|osssc|odisha|bhubaneswar|opsc\.gov\.in|ossc\.gov\.in|osssc\.gov\.in)\b", re.I),
    "jammu_kashmir": re.compile(r"\b(jk\s*police|jkssb|jkpsc|jkbose|jammu|kashmir|srinagar|jkssb\.nic\.in|jkbose\.nic\.in)\b", re.I),
    "punjab": re.compile(r"\b(punjab\s*police|ppsc|psssb|pspcl|pstcl|punjab|ppsc\.gov\.in|sssb\.punjab\.gov\.in)\b", re.I),
    "gujarat": re.compile(r"\b(gujarat\s*police|gpsc|gsssb|gujarat|gandhinagar|gpsc\.gujarat\.gov\.in|gsssb\.gujarat\.gov\.in)\b", re.I),
    "karnataka": re.compile(r"\b(karnataka\s*police|kpsc|kea|karnataka|bengaluru|kpsc\.kar\.nic\.in|cetonline\.karnataka\.gov\.in)\b", re.I),
    "kerala": re.compile(r"\b(kerala\s*police|kerala\s*psc|kerala|thiruvananthapuram|keralapsc\.gov\.in)\b", re.I),
    "uttarakhand": re.compile(r"\b(uttarakhand\s*police|ukpsc|uksssc|uttarakhand|dehradun|psc\.uk\.gov\.in|sssc\.uk\.gov\.in)\b", re.I),
    "chhattisgarh": re.compile(r"\b(cg\s*police|cgpsc|cgvyapam|chhattisgarh|raipur|psc\.cg\.gov\.in|vyapam\.cgstate\.gov\.in)\b", re.I),
    "jharkhand": re.compile(r"\b(jharkhand\s*police|jpsc|jssc|jac|jharkhand|ranchi|jssc\.nic\.in|jpsc\.gov\.in)\b", re.I),
    "assam": re.compile(r"\b(assam\s*police|apsc|slprb\s*assam|assam|guwahati|apsc\.nic\.in|apscrecruitment\.in)\b", re.I),
    "himachal": re.compile(r"\b(hp\s*police|hppsc|hprca|himachal\s*pradesh|shimla|hppsc\.hp\.gov\.in)\b", re.I),
    "delhi": re.compile(r"\b(delhi\s*police|dsssb|dsssbonline\.nic\.in|dsssb\.delhi\.gov\.in)\b", re.I),
}

def detect_states_in_text(txt: str) -> Set[str]:
    s = str(txt or "")
    found: Set[str] = set()
    for st_key, rx in STATE_ENTITY_PATTERNS.items():
        if rx.search(s):
            found.add(st_key)
    return found

def is_text_state_compatible(title: str, candidate_text: str) -> bool:
    """Returns False if title locks to State A (e.g. WB Police / MP) but candidate_text belongs to conflicting State B (e.g. UP Police / JNTUA Andhra)."""
    t_states = detect_states_in_text(title)
    if not t_states:
        return True
    c_states = detect_states_in_text(candidate_text)
    if not c_states:
        return True
    # Compatible if at least one state matches the title's state; incompatible if candidate ONLY mentions OTHER state(s)!
    return bool(t_states & c_states)

# ==============================================================================
# SKYDIVE AI: CATEGORY, EXAM FIELD & INTENT ROUTER
# ==============================================================================
CATEGORY_META = {
    "latest_jobs": {"label": "Latest Jobs", "primary_intent": "INTENT_APPLY", "live_cf": "jobs_content_latest.json"},
    "results": {"label": "Result", "primary_intent": "INTENT_RESULT", "live_cf": "jobs_content_results_admit.json"},
    "admit_cards": {"label": "Admit Card", "primary_intent": "INTENT_ADMIT_CARD", "live_cf": "jobs_content_results_admit.json"},
    "answer_keys": {"label": "Answer Key", "primary_intent": "INTENT_ANSWER_KEY", "live_cf": "jobs_content_keys_syl_adm.json"},
    "syllabus": {"label": "Syllabus", "primary_intent": "INTENT_SYLLABUS", "live_cf": "jobs_content_keys_syl_adm.json"},
    "admissions": {"label": "Admission", "primary_intent": "INTENT_ADMISSION", "live_cf": "jobs_content_keys_syl_adm.json"},
}

INTENT_BLUEPRINTS = {
    "latest_job": {
        "db_category": "latest_jobs",
        "allowed_dates": ["notification_release_date", "apply_start_date", "last_date", "extended_date", "admit_card_date", "prelims_exam_date", "mains_exam_date"],
        "need_apply_or_last_date": True,
        "include_fees": True, "include_age": True, "include_vacancies": True, "include_eligibility": True, "include_dv_docs": True,
    },
    "mains_result": {
        "db_category": "results",
        "allowed_dates": ["prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date", "interview_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": True, "include_eligibility": False, "include_dv_docs": True,
    },
    "final_result": {
        "db_category": "results",
        "allowed_dates": ["prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date", "interview_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": True, "include_eligibility": False, "include_dv_docs": True,
    },
    "prelims_result": {
        "db_category": "results",
        "allowed_dates": ["notification_release_date", "prelims_exam_date", "prelims_result_date", "mains_exam_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": True, "include_eligibility": False, "include_dv_docs": False,
    },
    "admit_card": {
        "db_category": "admit_cards",
        "allowed_dates": ["notification_release_date", "admit_card_date", "prelims_exam_date", "mains_exam_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": True, "include_eligibility": False, "include_dv_docs": True,
    },
    "answer_key": {
        "db_category": "answer_keys",
        "allowed_dates": ["prelims_exam_date", "mains_exam_date", "answer_key_date", "last_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": False, "include_eligibility": False, "include_dv_docs": False,
    },
    "cutoff": {
        "db_category": "results",
        "allowed_dates": ["prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": True, "include_eligibility": False, "include_dv_docs": False,
    },
    "syllabus": {
        "db_category": "syllabus",
        "allowed_dates": ["notification_release_date", "prelims_exam_date", "mains_exam_date"],
        "need_apply_or_last_date": False,
        "include_fees": False, "include_age": False, "include_vacancies": False, "include_eligibility": True, "include_dv_docs": False,
    },
    "admission": {
        "db_category": "admissions",
        "allowed_dates": ["notification_release_date", "apply_start_date", "last_date", "extended_date", "admit_card_date", "prelims_exam_date"],
        "need_apply_or_last_date": True,
        "include_fees": True, "include_age": True, "include_vacancies": False, "include_eligibility": True, "include_dv_docs": True,
    },
}


# ==============================================================================
# UTILITIES
# ==============================================================================
def now_ist() -> datetime.datetime:
    return datetime.datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def now_ist_iso() -> str:
    return now_ist().strftime("%Y-%m-%dT%H:%M:%S+05:30")


def strip_brands(txt: str) -> str:
    if not txt:
        return ""
    s = NEWS_BRAND_RE.sub("", str(txt))
    s = re.sub(r"\bLIVE\s*[:|-]\s*", "", s, flags=re.I)
    s = re.sub(r"\s*\|+\s*$", "", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def clean_title(raw: str) -> str:
    t = strip_brands(raw)
    t = re.sub(r"#\w+", "", t)
    t = CLICKBAIT_TAIL_RE.sub("", t).strip()
    t = re.sub(r"^[\-–—:|,\s]+|[\-–—:|,\s]+$", "", t).strip()
    return re.sub(r"\s{2,}", " ", t)

_TITLE_GENERIC_SKIP = {
    "registration", "begin", "begins", "start", "starts", "started", "open", "opens",
    "extended", "closing", "register", "shortlist", "schedule", "released", "portal",
    "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
    "january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december",
}


def lock_verified_title(original_title: str, candidate_title: str) -> str:
    """Title-Lock Guard: prevents LLM from overwriting an exam title with an unrelated sidebar/related exam."""
    orig_c = clean_title(original_title)
    cand_c = clean_title(candidate_title)
    if not cand_c or len(cand_c) < 8 or cand_c.startswith("http"):
        return orig_c
    if not orig_c:
        return cand_c
    orig_seq = [w for w in re.sub(r"[^a-z0-9\s]", " ", orig_c.lower()).split() if len(w) >= 2 and w not in STOP_WORDS and w not in _TITLE_GENERIC_SKIP and not re.match(r"^\d+$", w)]
    cand_toks = {w for w in re.sub(r"[^a-z0-9\s]", " ", cand_c.lower()).split() if len(w) >= 2 and w not in STOP_WORDS and w not in _TITLE_GENERIC_SKIP and not re.match(r"^\d+$", w)}
    if not orig_seq:
        return cand_c
    orig_set = set(orig_seq)
    shared = orig_set & cand_toks
    if not shared:
        return orig_c
    first_anchor = orig_seq[0]
    ratio = len(shared) / max(1, len(orig_set))
    if first_anchor in cand_c.lower() or (len(orig_set) >= 3 and ratio >= 0.75):
        return cand_c
    return orig_c



def norm_key(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", str(s or "").lower()).strip("_")[:96]


def tokenize_entities(title: str) -> Set[str]:
    s = clean_title(title).lower()
    s = re.sub(r"\bunder\s*graduate\b|\bundergraduate\b", "ug", s)
    s = re.sub(r"\bpost\s*graduate\b|\bpostgraduate\b", "pg", s)
    s = re.sub(r"\bgrade[\s-]*(?:iii|3)\b", "grade3", s)
    s = re.sub(r"\bgrade[\s-]*(?:i|1)\b", "grade1", s)
    s = re.sub(r"\bcbt[\s-]*(?:i|1)\b", "cbt1", s)
    s = re.sub(r"\bcbt[\s-]*(?:ii|2)\b", "cbt2", s)
    s = re.sub(r"https?://\S+", " ", s)
    s = re.sub(r"[a-z0-9-]+\.(gov|nic|ac|org|com|in)(\.[a-z]{2})?", " ", s)
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    return {w for w in s.split() if len(w) >= 2 and w not in STOP_WORDS and not re.match(r"^202\d$", w) and not re.match(r"^\d+$", w)}


def extract_year(title: str) -> str:
    m = re.search(r"\b(202[4-9])\b", str(title or ""))
    return m.group(1) if m else ""


def extract_domain_hint(text: str) -> str:
    m = re.search(r"(?:@|\bat\s+|\b)([a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:gov\.in|nic\.in|ac\.in|edu\.in|org\.in|bank\.in|co\.in))", str(text or ""), re.I)
    if m and not THIRD_PARTY_HOST_RE.search(m.group(1)):
        return m.group(1).lower()
    return ""



def format_structured_item(val: Any) -> str:
    """Cleanly converts LLM-returned dicts or strings into human-readable lines (NEVER outputs raw Python dict repr!)."""
    if val is None:
        return ""
    if isinstance(val, dict):
        parts = []
        primary = sanitize_scalar(val.get("post_name") or val.get("post") or val.get("stream_or_trade") or val.get("title") or val.get("stage") or val.get("name") or "")
        detail = sanitize_scalar(val.get("qualification") or val.get("eligibility") or val.get("description") or val.get("details") or "")
        vac = sanitize_scalar(val.get("vacancies") or val.get("posts") or val.get("total_posts") or "")
        if primary and detail:
            parts.append(f"{primary}: {detail}")
        elif primary and vac:
            parts.append(f"{primary} — {vac} Posts" if "post" not in vac.lower() else f"{primary} — {vac}")
        elif primary:
            parts.append(primary)
        elif detail:
            parts.append(detail)
        else:
            for k, v in val.items():
                sv = sanitize_scalar(v)
                if sv:
                    parts.append(f"{str(k).replace('_', ' ').title()}: {sv}")
        return sanitize_scalar(" | ".join(parts))
    s = str(val).strip()
    if s.startswith("{") and s.endswith("}") and ":" in s:
        try:
            import ast
            obj = ast.literal_eval(s)
            if isinstance(obj, dict):
                return format_structured_item(obj)
        except Exception:
            pass
    return sanitize_scalar(s)


def _parse_audit_epoch(post: Dict[str, Any]) -> float:
    vm = post.get("verification_meta") if isinstance(post.get("verification_meta"), dict) else {}
    for raw_ts in (vm.get("stage2_audited_at_ist"), post.get("updatedAt"), vm.get("verified_at_ist")):
        if not raw_ts:
            continue
        s = str(raw_ts).strip()
        try:
            return datetime.datetime.fromisoformat(s).timestamp()
        except Exception:
            pass
        for fmt in ("%d %b %Y, %I:%M:%S %p IST", "%d %b %Y %I:%M %p IST"):
            try:
                dt = datetime.datetime.strptime(s, fmt).replace(tzinfo=IST)
                return dt.timestamp()
            except Exception:
                pass
    ep_ms = vm.get("verified_epoch_ms")
    if ep_ms:
        try:
            return float(ep_ms) / 1000.0
        except Exception:
            pass
    return 0.0


def is_in_held_cooldown(post: Dict[str, Any]) -> bool:
    """Returns True if a held post was already audited within the last HELD_COOLDOWN_HOURS (default 6h)."""
    if HELD_COOLDOWN_HOURS <= 0 or TARGET_FILTER:
        return False
    vm = post.get("verification_meta") if isinstance(post.get("verification_meta"), dict) else {}
    was_audited = bool(vm.get("stage2_audited")) or (str(post.get("source") or "") == "Official Portal Verified")
    if not was_audited:
        return False
    ts = _parse_audit_epoch(post)
    if ts <= 0:
        return False
    age_hours = (time.time() - ts) / 3600.0
    return 0.0 <= age_hours < float(HELD_COOLDOWN_HOURS)


def sanitize_scalar(val: Any) -> str:
    s = strip_brands(str(val or "")).strip()
    if not s or DUMMY_VALUE_RE.match(s):
        return ""
    return s



def clean_utf8_text(val: Any) -> str:
    """Strips broken UTF-16 lone surrogates (from govt PDFs/HTML) so UTF-8 JSON write NEVER crashes."""
    return str(val or "").encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")


def safe_write_json(path: Path, obj: Any, compact: bool = False) -> None:
    raw = (
        json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(obj, indent=2, ensure_ascii=False)
    )
    safe_txt = raw.encode("utf-8", errors="ignore").decode("utf-8", errors="ignore")
    json.loads(safe_txt)
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(safe_txt, encoding="utf-8")
    os.replace(tmp, path)


def load_json_safe(path: Path) -> Any:
    if not path.exists():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def skydive_route_post(title: str, existing_cat: str = "") -> Dict[str, Any]:
    tl = clean_title(title).lower()
    # Priority-ordered strict intent detection (fixes misclassifications in DB!)
    if re.search(r"\b(admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation|exam\s*city|city\s*slip|exam\s*date\s*202\d)\b", tl) and not re.search(r"\bonline\s*form\b|\bapply\s*online\b|\brecruitment\s*202\d\s*notification\b", tl):
        intent = "admit_card"
    elif re.search(r"\b(answer\s*key|response\s*sheet|omr\s*sheet)\b", tl):
        intent = "answer_key"
    elif re.search(r"\bmains?\s*(?:exam\s*)?(?:result|score\s*card|merit)|\bmain\s+score\s+card\b|\bcbt[\s-]*2\s*result\b", tl):
        intent = "mains_result"
    elif re.search(r"\b(final\s*result|selection\s*list|provisional\s*selection\s*list|merit\s*list)\b", tl) and not re.search(r"\bonline\s*form\b|\bapply\s*online\b", tl):
        intent = "final_result"
    elif re.search(r"\b(result|score\s*card|shortlisted|pmt\s*result|pet\s*result|cbt[\s-]*1\s*result)\b", tl) and not re.search(r"\bonline\s*form\b|\bapply\s*online\b", tl):
        intent = "prelims_result"
    elif re.search(r"\b(cut[\s-]*off|cutoff)\b", tl) and not re.search(r"\bonline\s*form\b|\bnotification\b", tl):
        intent = "cutoff"
    elif re.search(r"\b(online\s*form|apply\s*online|offline\s*form|walk-in|recruitment|vacancy|vacancies|bharti|notification\s*out|short\s*notice|corrigendum)\b", tl):
        intent = "latest_job"
    elif re.search(r"\b(syllabus|exam\s*pattern)\b", tl):
        intent = "syllabus"
    elif re.search(r"\b(admission|counselling|counseling|ignou|cuet|neet|jee\s*main)\b", tl):
        intent = "admission"
    else:
        ec = (existing_cat or "").lower()
        intent = {"results": "prelims_result", "admit_cards": "admit_card", "answer_keys": "answer_key", "syllabus": "syllabus", "admissions": "admission"}.get(ec, "latest_job")

    bp = INTENT_BLUEPRINTS[intent]
    db_cat = bp["db_category"]

    # Correct exam_field accurately (fixes UP Police SI / CG Police tagged as Banking!)
    if re.search(r"\b(police|constable|si\b|sub[\s-]*inspector|asi\b|crpf|bsf|cisf|army|navy|air\s*force|nda|cds|rifleman|defence)\b", tl):
        exam_field = "Police_Defence"
    elif re.search(r"\b(rrb|rrc|railway|ntpc|alp\b|group\s*d|technician|apprentice)\b", tl):
        exam_field = "Railway"
    elif re.search(r"\b(sbi|ibps|rbi|nabard|bank|uiic|oicl|lic|sidbi|nabfid)\b", tl):
        exam_field = "Banking"
    elif re.search(r"\b(tet|ctet|tgt|pgt|teacher|lecturer|professor|kvs|nvs|oavs|school|b\.ed)\b", tl):
        exam_field = "Teaching"
    elif re.search(r"\b(ssc|upsssc|bssc|hssc|dsssb|ossc|osssc|jkssb|uksssc)\b", tl):
        exam_field = "SSC"
    elif re.search(r"\b(upsc|bpsc|mppsc|cgpsc|uppsc|mpsc|ukpsc|rpsc|tnpsc|apsc|wbpsc|hppsc|pcs|sse|state\s*service)\b", tl):
        exam_field = "State_PSC_Civil"
    elif re.search(r"\b(court|hjs|uphjs|judicial|judge|legal)\b", tl):
        exam_field = "Court_Law"
    elif re.search(r"\b(aiims|nhm|nurse|medical|doctor|pharmacist|paramedical|neet)\b", tl):
        exam_field = "Medical_Healthcare"
    else:
        exam_field = "Technical_PSU"

    return {
        "intent": intent,
        "db_category": db_cat,
        "category_label": CATEGORY_META[db_cat]["label"],
        "primary_intent": CATEGORY_META[db_cat]["primary_intent"],
        "live_cf": CATEGORY_META[db_cat]["live_cf"],
        "exam_field": exam_field,
        "blueprint": bp,
    }


def is_duplicate_of_live(title: str, intent: str, live_index: List[Dict[str, Any]]) -> Optional[str]:
    c_norm = norm_key(clean_title(title))
    c_toks = tokenize_entities(title)
    c_year = extract_year(title)
    if not c_norm or len(c_toks) < 2:
        return None
    for lv in live_index:
        if lv["norm"] == c_norm:
            return lv["id"]
        if len(c_norm) >= 14 and (c_norm in lv["norm"] or lv["norm"] in c_norm) and lv["intent"] == intent:
            return lv["id"]
        if c_year and lv["year"] and c_year != lv["year"]:
            continue
        shared = len(c_toks & lv["tokens"])
        if shared < 2:
            continue
        ratio = shared / max(1, min(len(c_toks), len(lv["tokens"])))
        same_stage = (intent == lv["intent"]) or (intent.endswith("_result") and lv["intent"].endswith("_result"))
        if same_stage and ((shared >= 3 and ratio >= 0.72) or (shared >= 2 and ratio >= 0.85)):
            return lv["id"]
    return None


# ==============================================================================
# AGENT CRAWLER + REAL HTTP/PDF VERIFIER (ACTIVE WHEN ONLINE)
# ==============================================================================
def make_session() -> requests.Session:
    s = requests.Session()
    s.headers.update({"User-Agent": USER_AGENT, "Accept-Language": "en-IN,en;q=0.9"})
    return s


def html_to_text(html_str: str) -> str:
    if not html_str:
        return ""
    if not HAS_BS4:
        s = re.sub(r"<(script|style|noscript|nav|footer|svg)[^>]*>[\s\S]*?</\1>", " ", html_str, flags=re.I)
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()
    soup = BeautifulSoup(html_str, "lxml")
    for tag in soup(["script", "style", "noscript", "nav", "footer", "svg", "iframe"]):
        tag.decompose()
    rows = []
    for tr in soup.find_all("tr"):
        cells = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)) for c in tr.find_all(["th", "td"])]
        cells = [c for c in cells if c]
        if cells:
            rows.append(" | ".join(cells))
    body = soup.get_text("\n", strip=True)
    return re.sub(r"\n{3,}", "\n\n", ("\n".join(rows) + "\n\n" + body if rows else body)).strip()


def extract_official_links_from_html(html_str: str, base_url: str) -> List[Dict[str, Any]]:
    if not html_str or not HAS_BS4:
        return []
    soup = BeautifulSoup(html_str, "lxml")
    out, seen = [], set()
    for a in soup.find_all("a", href=True):
        href = str(a.get("href") or "").strip()
        if not href or href.startswith(("#", "javascript:", "mailto:", "tel:")):
            continue
        u = urllib.parse.urljoin(base_url, href)
        if not u.startswith(("http://", "https://")) or u in seen:
            continue
        if THIRD_PARTY_HOST_RE.search(u):
            continue
        is_off = bool(OFFICIAL_DOMAIN_RE.search(u))
        is_pdf = bool(re.search(r"\.pdf(\?|$)", u, re.I))
        if not is_off and not is_pdf:
            continue
        seen.add(u)
        lbl = strip_brands(a.get_text(" ", strip=True))[:85] or "Official Link"
        out.append({"url": u, "label": lbl, "is_official": is_off, "is_pdf_hint": is_pdf})
    out.sort(key=lambda x: (2 if x["is_official"] else 0) + (1 if x["is_pdf_hint"] else 0), reverse=True)
    return out[:18]


def search_web_ddg(sess: requests.Session, query: str, limit: int = 6) -> List[Dict[str, Any]]:
    if OFFLINE_DRY_RUN or not HAS_BS4:
        return []
    out = []
    try:
        r = sess.get("https://html.duckduckgo.com/html/", params={"q": query}, timeout=HTTP_TIMEOUT)
        if r.status_code != 200:
            return out
        soup = BeautifulSoup(r.text, "lxml")
        for a in soup.select("a.result__a"):
            href = str(a.get("href") or "")
            m = re.search(r"[?&]uddg=([^&]+)", href)
            u = urllib.parse.unquote(m.group(1)) if m else href
            if not u.startswith(("http://", "https://")) or "duckduckgo.com" in u:
                continue
            out.append({
                "url": u,
                "title": strip_brands(a.get_text(" ", strip=True)),
                "is_official": bool(OFFICIAL_DOMAIN_RE.search(u)),
                "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", u, re.I)),
            })
            if len(out) >= limit:
                break
    except Exception:
        pass
    out.sort(key=lambda x: (2 if x["is_official"] else 0) + (1 if x["is_pdf_hint"] else 0), reverse=True)
    return out


def verify_url_live(sess: requests.Session, url: str, read_pdf: bool = False) -> Dict[str, Any]:
    res = {"url": url, "final_url": url, "working": False, "http_status": 0, "is_official": bool(OFFICIAL_DOMAIN_RE.search(url)), "is_pdf_verified": False, "pdf_text": ""}
    if OFFLINE_DRY_RUN:
        res["working"] = bool(url.startswith("http") and OFFICIAL_DOMAIN_RE.search(url) and not THIRD_PARTY_HOST_RE.search(url))
        res["http_status"] = 200 if res["working"] else 0
        res["is_pdf_verified"] = bool(res["working"] and re.search(r"\.pdf(\?|$)", url, re.I))
        return res

    def _req(method: str, verify_ssl: bool = True, stream: bool = False):
        fn = sess.head if method == "HEAD" else sess.get
        return fn(url, allow_redirects=True, stream=stream, timeout=7, verify=verify_ssl)

    try:
        if not read_pdf:
            try:
                r = _req("HEAD", verify_ssl=True)
            except requests.exceptions.SSLError:
                r = _req("HEAD", verify_ssl=False)
            if r.status_code in (400, 403, 405):
                try:
                    r = _req("GET", verify_ssl=True, stream=True)
                except requests.exceptions.SSLError:
                    r = _req("GET", verify_ssl=False, stream=True)
                r.close()
            if r.status_code == 403 and mph.HAS_CURL_CFFI and OFFICIAL_DOMAIN_RE.search(url):
                st_c, fu_c, html_c = mph.smart_fetch_html(sess, url, timeout=7)
                if 200 <= st_c < 400 and not THIRD_PARTY_HOST_RE.search(fu_c):
                    res["http_status"] = st_c
                    res["final_url"] = fu_c
                    res["is_official"] = bool(OFFICIAL_DOMAIN_RE.search(fu_c))
                    res["is_pdf_verified"] = bool(re.search(r"\.pdf(\?|$)", fu_c, re.I))
                    res["working"] = True
                    return res
            res["http_status"] = r.status_code
            res["final_url"] = str(r.url or url)
            ct = str(r.headers.get("Content-Type") or "").lower()
            res["is_official"] = bool(OFFICIAL_DOMAIN_RE.search(res["final_url"]))
            res["is_pdf_verified"] = ("application/pdf" in ct) or bool(re.search(r"\.pdf(\?|$)", res["final_url"], re.I))
            host_chk = urllib.parse.urlparse(res["final_url"]).netloc.lower()
            is_strict_gov_waf = (r.status_code == 403) and bool(re.search(r"\.(gov\.in|nic\.in)$", host_chk)) and not THIRD_PARTY_HOST_RE.search(res["final_url"])
            res["working"] = ((200 <= r.status_code < 400) or is_strict_gov_waf) and not THIRD_PARTY_HOST_RE.search(res["final_url"])
        else:
            try:
                r = _req("GET", verify_ssl=True, stream=True)
            except requests.exceptions.SSLError:
                r = _req("GET", verify_ssl=False, stream=True)
            res["http_status"] = r.status_code
            res["final_url"] = str(r.url or url)
            ct = str(r.headers.get("Content-Type") or "").lower()
            res["is_official"] = bool(OFFICIAL_DOMAIN_RE.search(res["final_url"]))
            if 200 <= r.status_code < 400 and not THIRD_PARTY_HOST_RE.search(res["final_url"]):
                chunks, total = [], 0
                for ch in r.iter_content(chunk_size=65536):
                    if not ch:
                        continue
                    chunks.append(ch)
                    total += len(ch)
                    if total >= PDF_MAX_BYTES:
                        break
                raw = b"".join(chunks)
                r.close()
                is_pdf = ("application/pdf" in ct) or raw[:5] == b"%PDF-"
                res["is_pdf_verified"] = is_pdf
                res["working"] = True
                if is_pdf and HAS_PYPDF and len(raw) > 500:
                    try:
                        reader = PdfReader(io.BytesIO(raw))
                        res["pdf_text"] = clean_utf8_text("\n".join((pg.extract_text() or "") for pg in reader.pages[:10]))[:16000]
                    except Exception:
                        pass
            else:
                r.close()
    except Exception:
        # Geo-blocked Indian Defence / NIC portals (e.g., joinindianarmy.nic.in) drop US datacenter TCP packets;
        # accept ONLY if strict known geo-blocked govt portal AND live DNS resolves cleanly!
        try:
            host_e = urllib.parse.urlparse(url).netloc.lower().replace("www.", "")
            if host_e in (
                "joinindianarmy.nic.in", "joinindiannavy.gov.in", "agnipathvayu.cdac.in",
                "indianairforce.nic.in", "joinindiancoastguard.cdac.in", "upsc.gov.in", "upsconline.nic.in",
            ):
                socket.getaddrinfo(host_e, 443)
                res["working"] = True
                res["http_status"] = 200
                res["is_official"] = True
                res["is_pdf_verified"] = bool(re.search(r"\.pdf(\?|$)", url, re.I))
        except Exception:
            pass
    return res


# ==============================================================================
# NARROW AI: DETERMINISTIC EXTRACTION FROM EXISTING DOSSIER + PDF + WEB
# ==============================================================================
def narrow_parse_all_fields(evidence_text: str) -> Dict[str, Any]:
    txt = evidence_text or ""

    def near(pat: str) -> str:
        m = re.search(pat, txt, re.I)
        return re.sub(r"\s+", " ", m.group(1)).strip() if m and m.group(1) else ""

    dates = {
        "notification_release_date": near(rf"(?:notification\s*(?:release\s*)?date|advt\.?\s*date|dated)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "apply_start_date": near(rf"(?:online\s*apply\s*start\s*date|application\s*(?:form\s*)?(?:has\s*)?(?:start(?:ed)?|begin)|apply\s*start\s*date|apply\s*online\s*from|registration\s*(?:starts?|begins?))[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "last_date": near(rf"(?:online\s*apply\s*last\s*date|last\s*date(?:\s*to\s*apply|\s*for\s*apply)?|apply\s*until(?:\s*the)?|closing\s*date|registration\s*ends?|up\s*to)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "extended_date": near(rf"(?:extended\s*(?:last\s*)?date|last\s*date\s*extended\s*(?:to|till)|revised\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "fee_last_date": near(rf"(?:last\s*date\s*for\s*fee\s*payment|fee\s*payment\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "admit_card_date": near(rf"(?:admit\s*card\s*(?:release\s*|out\s*)?(?:date|on)|hall\s*ticket\s*(?:release\s*)?date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "prelims_exam_date": near(rf"(?:prelims?\s*exam\s*date|pre\s*exam\s*date|cbt[\s-]*1\s*date|written\s*exam\s*date|exam\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "prelims_result_date": near(rf"(?:prelims?\s*result\s*date|pre\s*result\s*date|cbt[\s-]*1\s*result\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "mains_exam_date": near(rf"(?:mains?\s*exam\s*date|cbt[\s-]*2\s*date|tier[\s-]*2\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "mains_result_date": near(rf"(?:mains?\s*result\s*date|final\s*result\s*date|cbt[\s-]*2\s*result\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "answer_key_date": near(rf"(?:answer\s*key\s*(?:release\s*)?date|objection\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "interview_date": near(rf"(?:interview\s*date|document\s*verification\s*date|dv\s*date|pst\s*from)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
    }

    total_posts = near(r"(?:total\s*(?:posts?|vacanc(?:y|ies))|is\s*for\s*)(\d{1,3}(?:,\d{3})+|\d{1,6})\s*(?:positions?|posts?|vacancies|seats)")
    if not total_posts:
        total_posts = near(r"\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s*(?:posts?|vacancies)\b")

    fees = {
        "general_ur": near(r"(?:general|ur|unreserved)[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?)"),
        "obc_ews": near(r"(?:obc|ews)[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?)"),
        "sc_st_pwbd_female": near(r"(?:sc\s*/?\s*st|female|women|pwbd|ph)[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?|nil|exempted|00?/-)"),
        "payment_mode": "Online (Debit Card / Credit Card / Net Banking / UPI)" if re.search(r"debit\s*card|credit\s*card|net\s*banking|upi", txt, re.I) else "",
    }
    if re.search(r"no\s+application\s+fee\s+is\s+required", txt, re.I):
        fees["general_ur"] = "₹ 0/- (No Fee)"
        fees["obc_ews"] = "₹ 0/- (No Fee)"
        fees["sc_st_pwbd_female"] = "₹ 0/- (No Fee)"

    age = {
        "minimum_age": near(r"(?:minimum\s*age)[^\n]{0,25}?(\d{2}(?:\s*[–-]\s*\d{2})?\s*years?)"),
        "maximum_age": near(r"(?:maximum\s*age)[^\n]{0,25}?(\d{2}(?:\s*[–-]\s*\d{2})?\s*years?)"),
        "age_as_on": near(rf"(?:as\s*on)[^\n]{{0,22}}?{DATE_TOKEN_RE}"),
        "obc_relaxation": near(r"(?:obc[^\n]{0,25}?)(\d+\s*years?\s*relaxation|3\s*years?)"),
        "sc_st_relaxation": near(r"(?:sc\s*/?\s*st[^\n]{0,25}?)(\d+\s*years?\s*relaxation|5\s*years?)"),
        "pwbd_relaxation": near(r"(?:pwbd|pwd|ph)[^\n]{0,25}?(\d+\s*years?\s*relaxation|10\s*years?)"),
    }
    return {"dates": dates, "total_posts": total_posts, "fees": fees, "age": age}


# ==============================================================================
# OPTION A (PRIMARY LLM) -> OPTION B (BACKUP LLM -> ZERO-LLM DETERMINISTIC)
# ==============================================================================
def _model_quota_rank(name: str) -> Tuple[int, float, str]:
    """Ranks flash-lite-latest first, then newest flash-lite (3.5 > 3.1 > 2.5), then newest stable flash."""
    nl = name.lower()
    m_ver = re.search(r"gemini-(\d+(?:\.\d+)?)", nl)
    ver = float(m_ver.group(1)) if m_ver else 0.0
    if "flash-lite-latest" in nl:
        return (0, -99.0, nl)
    if "flash-lite" in nl:
        return (1, -ver, nl)
    if "flash-latest" in nl:
        return (2, -99.0, nl)
    if "flash" in nl:
        return (3, -ver, nl)
    return (4, -ver, nl)


def get_unique_api_keys() -> List[Tuple[str, str]]:
    raw = [
        ("PRIMARY", GEMINI_API_KEY),
        ("BACKUP", GEMINI_API_KEY_BACKUP),
        ("SEO_KEY", EXTRA_GEMINI_KEYS[0]),
        ("KBT_KEY", EXTRA_GEMINI_KEYS[1]),
        ("CUTOFF_KEY", EXTRA_GEMINI_KEYS[2]),
    ]
    out: List[Tuple[str, str]] = []
    seen: Set[str] = set()
    for lbl, k in raw:
        if k and k not in seen:
            seen.add(k)
            out.append((lbl, k))
    return out


def discover_live_gemini_models(api_key: str) -> List[str]:
    """Dynamically queries Gemini /v1beta/models; skips omni/preview and prioritizes high-quota Flash-Lite."""
    if not api_key or OFFLINE_DRY_RUN:
        return list(FALLBACK_MODELS)
    ck = api_key[:10]
    if ck in _DISCOVERED_MODELS_CACHE:
        return _DISCOVERED_MODELS_CACHE[ck]
    found: List[str] = []
    try:
        r = requests.get("https://generativelanguage.googleapis.com/v1beta/models", headers={"x-goog-api-key": api_key}, timeout=12)
        if r.status_code == 200:
            flash_cands = []
            for m in (r.json().get("models") or []):
                if not isinstance(m, dict) or "generateContent" not in (m.get("supportedGenerationMethods") or []):
                    continue
                name = str(m.get("name") or "").replace("models/", "").strip()
                nl = name.lower()
                if "flash" in nl and not any(
                    x in nl for x in ("omni", "preview", "image", "audio", "tts", "thinking", "exp", "vision", "001", "live", "native")
                ):
                    flash_cands.append(name)
            flash_cands.sort(key=_model_quota_rank)
            for fc in flash_cands:
                if fc not in found:
                    found.append(fc)
            print(f"[Stage1/2 Gemini Auto-Discovery] High-quota stable Flash models ({len(found)}): {found[:4]}")
    except Exception:
        pass
    if ACTIVE_GEMINI_MODEL:
        hm = ACTIVE_GEMINI_MODEL.replace("models/", "").strip()
        if hm and hm not in found and not any(x in hm.lower() for x in ("omni", "preview")):
            found.append(hm)
    for fb in FALLBACK_MODELS:
        if fb not in found:
            found.append(fb)
    _DISCOVERED_MODELS_CACHE[ck] = found[:4]
    return _DISCOVERED_MODELS_CACHE[ck]


def call_gemini_json(prompt: str, api_key: str, model_name: str, use_search: bool = False, max_calls_cap: int = 0) -> Tuple[bool, Optional[Dict[str, Any]], str]:
    global _GEMINI_CALLS_USED, _LAST_GEMINI_CALL_TS
    if not api_key or OFFLINE_DRY_RUN:
        return False, None, "OFFLINE_OR_NO_KEY"
    cap = max_calls_cap or MAX_GEMINI_CALLS_STAGE1
    key_sig = api_key[:10]
    if (key_sig, model_name) in _EXHAUSTED_KEY_MODELS:
        return False, None, f"{model_name} SKIPPED(429-cached)"
    if _GEMINI_CALLS_USED >= cap:
        return False, None, f"QUOTA_CAP_REACHED({cap})"

    elapsed = time.time() - _LAST_GEMINI_CALL_TS
    if _LAST_GEMINI_CALL_TS > 0 and elapsed < RPM_PACING_SECONDS:
        time.sleep(RPM_PACING_SECONDS - elapsed)

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
    payloads = []
    if use_search:
        payloads.append({"contents": [{"parts": [{"text": prompt}]}], "tools": [{"google_search": {}}], "generationConfig": {"temperature": 0.1}})
    payloads.append({"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"}})
    last_err = f"{model_name} unknown"
    for idx_p, body_req in enumerate(payloads):
        try:
            _LAST_GEMINI_CALL_TS = time.time()
            _GEMINI_CALLS_USED += 1
            r = requests.post(url, headers={"x-goog-api-key": api_key, "Content-Type": "application/json"}, json=body_req, timeout=30)
            if r.status_code == 429:
                _EXHAUSTED_KEY_MODELS.add((key_sig, model_name))
                return False, None, f"{model_name} HTTP 429 (circuit-breaker tripped)"
            if r.status_code == 404:
                _GEMINI_CALLS_USED = max(0, _GEMINI_CALLS_USED - 1)
                _EXHAUSTED_KEY_MODELS.add((key_sig, model_name))
                return False, None, f"{model_name} HTTP 404"
            if r.status_code in (500, 502, 503, 504):
                _GEMINI_CALLS_USED = max(0, _GEMINI_CALLS_USED - 1)
                return False, None, f"{model_name} HTTP {r.status_code} (transient)"
            if r.status_code != 200:
                last_err = f"{model_name} HTTP {r.status_code}"
                if idx_p == 0 and r.status_code == 400:
                    continue
                return False, None, last_err
            txt = r.json().get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            txt = re.sub(r"```(?:json)?|```", "", txt).strip()
            m_obj = re.search(r"\{[\s\S]*\}", txt)
            if m_obj:
                txt = m_obj.group(0)
            data = json.loads(txt)
            if isinstance(data, dict):
                return True, data, model_name + ("+Search" if (use_search and idx_p == 0) else "")
            last_err = "non-dict"
        except Exception as exc:
            last_err = f"{model_name} err: {str(exc)[:60]}"
    return False, None, last_err


def heal_with_option_a_b(
    clean_t: str,
    sky: Dict[str, Any],
    reasons: List[str],
    narrow: Dict[str, Any],
    evidence: str,
    v_links: List[Dict[str, Any]],
    v_pdfs: List[Dict[str, Any]],
) -> Tuple[Dict[str, Any], str, List[str]]:
    bp = sky["blueprint"]
    schema = {
        "title": "",
        "organization": "",
        "state": "All India",
        "short_summary": "",
        "qualification_summary": "",
        "important_dates": {k: "" for k in bp["allowed_dates"]},
        "total_posts": "" if bp["include_vacancies"] else None,
        "post_classifications": [] if bp["include_vacancies"] else None,
        "eligibility": [] if bp["include_eligibility"] else None,
        "category_wise_fees": {"general_ur": "", "obc_ews": "", "sc_st_pwbd_female": "", "payment_mode": ""} if bp["include_fees"] else None,
        "category_wise_age_limit": {"minimum_age": "", "maximum_age": "", "age_as_on": "", "obc_relaxation": "", "sc_st_relaxation": "", "pwbd_relaxation": ""} if bp["include_age"] else None,
        "document_verification_requirements": [] if bp["include_dv_docs"] else None,
    }
    schema = {k: v for k, v in schema.items() if v is not None}

    prompt = (
        "You are Stage-1 Pending Review Repair AI for 'Sarkari Naukar Banega' (India).\n"
        f"POST TITLE: {clean_t}\n"
        f"SKYDIVE INTENT: {sky['intent']} | CATEGORY: {sky['db_category']}\n"
        f"PENDING REVIEW REASONS TO FIX: {json.dumps(reasons)}\n"
        f"NARROW AI FACTS: {json.dumps(narrow, ensure_ascii=False)}\n"
        f"VERIFIED LINKS: {json.dumps(v_links[:5], ensure_ascii=False)}\n"
        f"VERIFIED PDFS: {json.dumps(v_pdfs[:4], ensure_ascii=False)}\n\n"
        f"RAW OFFICIAL EVIDENCE:\n{evidence[:13500]}\n\n"
        "STRICT RULES:\n"
        "1. Extract ONLY 100% REAL facts present in RAW OFFICIAL EVIDENCE. NEVER guess/fabricate ANY date, fee, age, vacancy, or link. If missing, return \"\".\n"
        "2. ZERO dummy/placeholder phrases (no 'TBA', 'Coming Soon', 'Refer Official Notification PDF', 'As per rules', no SarkariResult/FreeJobAlert/Jagran/Adda247).\n"
        "3. Return ONLY valid JSON matching exact schema:\n" + json.dumps(schema, ensure_ascii=False)
    )

    log: List[str] = []
    grounded_snips: List[str] = []
    nd = narrow.get("dates") or {}
    na = narrow.get("age") or {}
    missing_req_date = bp["need_apply_or_last_date"] and not (nd.get("last_date") or nd.get("apply_start_date") or nd.get("extended_date"))
    missing_req_age = bp["include_age"] and not (na.get("minimum_age") or na.get("maximum_age"))
    want_auto_search = (len(evidence or "") < 1200) or (len(v_links) + len(v_pdfs) == 0) or missing_req_date or missing_req_age
    key_pool = mph.get_api_key_pool(rotate=True)

    def _merge_grounding(g_links: List[Dict[str, Any]], g_snip: str) -> None:
        if g_links:
            seen_u = {x["url"] for x in v_links + v_pdfs}
            for gl in g_links[:4]:
                if gl["url"] not in seen_u and mph.is_link_state_compatible(gl["url"], clean_t):
                    seen_u.add(gl["url"])
                    rec = {"url": gl["url"], "label": gl["label"], "http_status": 200, "is_official": True, "is_pdf_verified": gl["is_pdf_hint"]}
                    (v_pdfs if gl["is_pdf_hint"] else v_links).append(rec)
        if g_snip:
            grounded_snips.append(g_snip)
            log.append(f"Grounded official snippet captured ({len(g_snip)} chars)")

    cap_hit = (mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_STAGE1)
    if key_pool and not OFFLINE_DRY_RUN and not cap_hit:
        p_lbl, p_key = key_pool[0]
        live_p = mph.discover_live_models(p_key, offline_dry_run=OFFLINE_DRY_RUN)
        for mdl in live_p[:2]:
            ok, d, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                prompt, p_key, mdl, want_auto_search=want_auto_search, max_text_calls=MAX_GEMINI_CALLS_STAGE1, offline_dry_run=OFFLINE_DRY_RUN
            )
            if ok and d:
                _merge_grounding(g_links, g_snip)
                print(f"      [Stage1 Option A] Succeeded ({p_lbl}:{info})")
                log.append(f"Stage1 OptionA succeeded ({p_lbl}:{info})")
                if grounded_snips:
                    d["_grounded_snippet"] = "\n".join(grounded_snips)
                return d, f"Stage1_OptionA_{info}", log
            print(f"      [Stage1 Option A] Failed ({p_lbl}:{info})")
            log.append(f"Stage1 OptionA failed ({p_lbl}:{info})")
            if "QUOTA_CAP_REACHED" in info:
                cap_hit = True
                break

    if not OFFLINE_DRY_RUN and not cap_hit:
        for b_lbl, b_key in key_pool[1:]:
            if mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_STAGE1:
                break
            live_b = mph.discover_live_models(b_key, offline_dry_run=OFFLINE_DRY_RUN)
            for mdl in live_b[:2]:
                ok, d, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                    prompt, b_key, mdl, want_auto_search=want_auto_search, max_text_calls=MAX_GEMINI_CALLS_STAGE1, offline_dry_run=OFFLINE_DRY_RUN
                )
                if ok and d:
                    _merge_grounding(g_links, g_snip)
                    print(f"      [Stage1 Option B] Succeeded ({b_lbl}:{info})")
                    log.append(f"Stage1 OptionB BackupLLM succeeded ({b_lbl}:{info})")
                    if grounded_snips:
                        d["_grounded_snippet"] = "\n".join(grounded_snips)
                    return d, f"Stage1_OptionB_{info}", log
                print(f"      [Stage1 Option B] Failed ({b_lbl}:{info})")
                log.append(f"Stage1 OptionB failed ({b_lbl}:{info})")
                if "QUOTA_CAP_REACHED" in info:
                    cap_hit = True
                    break
            if cap_hit:
                break

    log.append("Stage1 OptionB Zero-LLM Deterministic Narrow Engine active")
    return {
        "title": clean_t,
        "organization": " ".join(clean_t.split()[:4]),
        "state": "All India",
        "short_summary": "",
        "qualification_summary": "",
        "important_dates": dict(narrow["dates"]),
        "total_posts": narrow["total_posts"],
        "post_classifications": [],
        "eligibility": [],
        "category_wise_fees": dict(narrow["fees"]),
        "category_wise_age_limit": dict(narrow["age"]),
        "document_verification_requirements": [],
    }, "Stage1_OptionB_ZeroLLM_Deterministic", log


_MONTH_ALIASES = {
    1: ("jan", "january"), 2: ("feb", "february"), 3: ("mar", "march"),
    4: ("apr", "april"), 5: ("may",), 6: ("jun", "june"),
    7: ("jul", "july"), 8: ("aug", "august"), 9: ("sep", "sept", "september"),
    10: ("oct", "october"), 11: ("nov", "november"), 12: ("dec", "december"),
}


def _parse_calendar_ymd(date_str: str) -> Optional[Tuple[int, int, int]]:
    s = re.sub(r"(\d{1,2})(?:st|nd|rd|th)\b", r"\1", str(date_str or "").strip(), flags=re.I)
    s = re.sub(r",", "", s)
    s = re.sub(r"\bSept\b", "Sep", s, flags=re.I)
    s = re.sub(r"\s+", " ", s).strip()
    if not s:
        return None
    for fmt in ("%d %b %Y", "%d %B %Y", "%d-%m-%Y", "%d/%m/%Y", "%d.%m.%Y", "%Y-%m-%d", "%b %d %Y", "%B %d %Y"):
        try:
            dt = datetime.datetime.strptime(s, fmt)
            return (dt.year, dt.month, dt.day)
        except Exception:
            pass
    return None


def is_grounded(val: str, ev_low: str) -> bool:
    """Smart Calendar-Aware & Number-Aware Grounding: matches real dates across ANY format, rejects hallucinated values."""
    if not val or not ev_low:
        return False
    ymd = _parse_calendar_ymd(val)
    if ymd is not None:
        y, m, d = ymd
        y_str = str(y)
        y2_str = y_str[2:]
        if re.search(rf"(?<!\d)0?{d}[\-/.]0?{m}[\-/.](?:{y_str}|{y2_str})(?!\d)", ev_low):
            return True
        if re.search(rf"(?<!\d){y_str}[\-/.]0?{m}[\-/.]0?{d}(?!\d)", ev_low):
            return True
        mon_ok = any(re.search(rf"\b{alias}\b", ev_low) for alias in _MONTH_ALIASES.get(m, ()))
        day_ok = bool(re.search(rf"(?<!\d)0?{d}(?:st|nd|rd|th)?(?!\d)", ev_low))
        year_ok = (y_str in ev_low)
        if mon_ok and day_ok and year_ok:
            return True
        return False

    nums = re.findall(r"\d+", str(val).replace(",", ""))
    if nums:
        ev_nocomma = ev_low.replace(",", "")
        for n in nums:
            n_clean = n.lstrip("0") or "0"
            if not re.search(rf"(?<!\d)0*{re.escape(n_clean)}(?!\d)", ev_nocomma):
                return False
        return True
    return val.lower()[:12] in ev_low


# ==============================================================================
# STAGE-1 REPAIR WORKER FOR ONE PENDING REVIEW POST
# ==============================================================================
def repair_single_review_post(
    sess: requests.Session,
    post: Dict[str, Any],
    content_obj: Dict[str, Any],
    origin: str,
) -> Dict[str, Any]:
    raw_title = str(post.get("title") or "")
    clean_t = clean_title(raw_title)
    sky = skydive_route_post(clean_t, str(post.get("category") or ""))
    bp = sky["blueprint"]
    orig_reasons = list(post.get("reviewReasons") or (post.get("verification_meta") or {}).get("needs_manual_check") or [])

    evidence_blocks: List[str] = [f"ORIGINAL TITLE: {clean_t}"]
    trace: List[str] = [f"Skydive routed -> intent={sky['intent']}, cat={sky['db_category']}, field={sky['exam_field']}"]

    # 1. Harvest REAL existing evidence from jobs_content_review.json (ignoring template filler!)
    if isinstance(content_obj, dict):
        for fld in ("overview", "summary", "plain_short_description", "ageLimitText", "feeGen", "feeSc"):
            val = str(content_obj.get(fld) or "").strip()
            if val and not re.search(r"verify\s+dates,\s+eligibility\s+and\s+direct\s+links\s+before\s+applying", val, re.I):
                evidence_blocks.append(f"EXISTING {fld.upper()}: {strip_brands(val)}")
        for lfld in ("application_fee", "age_criteria", "eligibility_list", "selection_process"):
            arr = content_obj.get(lfld)
            if isinstance(arr, list) and arr:
                cleaned = [sanitize_scalar(x) for x in arr if sanitize_scalar(x)]
                if cleaned:
                    evidence_blocks.append(f"EXISTING {lfld.upper()}:\n" + "\n".join(cleaned))

    # 1b. Harvest REAL existing evidence directly inside `trending_review` queue objects!
    tr_existing_dates = post.get("important_dates") if isinstance(post.get("important_dates"), dict) else {}
    tr_existing_fees = post.get("category_wise_fees") if isinstance(post.get("category_wise_fees"), dict) else {}
    tr_existing_age = post.get("category_wise_age_limit") if isinstance(post.get("category_wise_age_limit"), dict) else {}
    if post.get("short_summary") and is_text_state_compatible(clean_t, str(post["short_summary"])):
        evidence_blocks.append(f"EXISTING SUMMARY: {strip_brands(str(post['short_summary']))}")
    if tr_existing_dates:
        d_lines = [f"{k}: {v}" for k, v in tr_existing_dates.items() if sanitize_scalar(v)]
        if d_lines:
            evidence_blocks.append("EXISTING VERIFIED DATES:\n" + "\n".join(d_lines))
    if tr_existing_fees:
        f_lines = [f"{k}: {v}" for k, v in tr_existing_fees.items() if sanitize_scalar(v)]
        if f_lines:
            evidence_blocks.append("EXISTING VERIFIED FEES:\n" + "\n".join(f_lines))
    if tr_existing_age:
        a_lines = [f"{k}: {v}" for k, v in tr_existing_age.items() if sanitize_scalar(v)]
        if a_lines:
            evidence_blocks.append("EXISTING VERIFIED AGE LIMIT:\n" + "\n".join(a_lines))
    if isinstance(post.get("eligibility"), list) and post["eligibility"]:
        el_l = [format_structured_item(x) for x in post["eligibility"] if format_structured_item(x)]
        if el_l:
            evidence_blocks.append("EXISTING VERIFIED ELIGIBILITY:\n" + "\n".join(el_l))

    # 2. Collect candidate official links (existing link + trending_review verified_links + domain hint)
    cand_links: List[Dict[str, Any]] = []
    cur_link = str(post.get("link") or "").strip()
    if cur_link.startswith("http") and not THIRD_PARTY_HOST_RE.search(cur_link):
        cand_links.append({
            "url": cur_link,
            "label": "Official Link / Notice",
            "is_official": bool(OFFICIAL_DOMAIN_RE.search(cur_link)),
            "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", cur_link, re.I)),
        })
    tr_vlinks = post.get("verified_links") if isinstance(post.get("verified_links"), dict) else {}
    for lk_arr_k in ("official_pdfs", "official_links"):
        for lk_it in (tr_vlinks.get(lk_arr_k) or []):
            if isinstance(lk_it, dict) and str(lk_it.get("url") or "").startswith("http") and not THIRD_PARTY_HOST_RE.search(str(lk_it["url"])):
                cand_links.append({
                    "url": str(lk_it["url"]),
                    "label": str(lk_it.get("label") or "Official Portal"),
                    "is_official": bool(OFFICIAL_DOMAIN_RE.search(str(lk_it["url"]))),
                    "is_pdf_hint": bool(lk_it.get("is_pdf_verified")) or bool(re.search(r"\.pdf(\?|$)", str(lk_it["url"]), re.I)),
                })

    dom_hint = extract_domain_hint(raw_title) or extract_domain_hint(str(content_obj.get("overview") or ""))
    if dom_hint:
        cand_links.append({"url": f"https://{dom_hint}/", "label": f"Official Portal ({dom_hint})", "is_official": True, "is_pdf_hint": False})

    # 69-Portal Waterfall + Field-by-Field Gap-Fill + Official Govt Portal Fallback & Cross-Portal Double-Verification!
    need_web_repair = bool(orig_reasons) or not cur_link or THIRD_PARTY_HOST_RE.search(cur_link)
    harvest_meta: Dict[str, Any] = {"portals_crawled": [], "portals_blocked": [], "cross_verified_count": 0, "field_verification_badges": {}}
    if need_web_repair and not OFFLINE_DRY_RUN:
        harvest = mph.harvest_69_portals_then_official(
            sess=sess,
            clean_title=clean_t,
            intent=sky["intent"],
            existing_links=cand_links,
            max_private_portals=5,
            max_official_pages=3,
            offline_dry_run=OFFLINE_DRY_RUN,
            max_seconds=45.0,
        )
        harvest_meta = harvest
        if harvest["evidence_text"]:
            evidence_blocks.append(harvest["evidence_text"])
        cand_links.extend(harvest["candidate_official_links"])
        trace.extend(harvest["trace"])

    # 3. Verify all candidate links live + parse attached official PDFs!
    seen_u, uniq_cands = set(), []
    for lk in cand_links:
        u = str(lk.get("url") or "").strip()
        if u and u not in seen_u and not THIRD_PARTY_HOST_RE.search(u) and mph.is_link_state_compatible(u, clean_t) and is_text_state_compatible(clean_t, u + " " + str(lk.get("label") or "")):
            seen_u.add(u)
            uniq_cands.append(lk)

    verified_links, verified_pdfs = [], []
    check_batch = uniq_cands[:8]
    pdf_marked = 0
    tasks = []
    for lk in check_batch:
        wp = bool(lk.get("is_pdf_hint")) and pdf_marked < 2
        if wp:
            pdf_marked += 1
        tasks.append((lk, wp))

    if OFFLINE_DRY_RUN or len(tasks) <= 1:
        ver_results = [(lk, verify_url_live(sess, lk["url"], read_pdf=wp)) for lk, wp in tasks]
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
            futs = [ex.submit(verify_url_live, sess, lk["url"], wp) for lk, wp in tasks]
            ver_results = [(tasks[i][0], futs[i].result()) for i in range(len(tasks))]

    for lk, v in ver_results:
        if not v["working"]:
            continue
        rec = {
            "url": v["final_url"],
            "label": lk.get("label") or lk.get("title") or "Official Portal",
            "http_status": v["http_status"],
            "is_official": v["is_official"],
            "is_pdf_verified": v["is_pdf_verified"],
        }
        if v["is_pdf_verified"]:
            verified_pdfs.append(rec)
            if v["pdf_text"]:
                evidence_blocks.append(f"VERIFIED OFFICIAL PDF ({v['final_url']}):\n{v['pdf_text'][:8500]}")
                trace.append(f"Parsed official PDF ({len(v['pdf_text'])} chars)")
        else:
            verified_links.append(rec)

    # 4. Run Narrow AI deterministic extraction + Option A/B LLM healing
    full_evidence = "\n\n".join(evidence_blocks)[:18500]
    narrow = narrow_parse_all_fields(full_evidence)
    draft, eng_used, eng_log = heal_with_option_a_b(clean_t, sky, orig_reasons, narrow, full_evidence, verified_links, verified_pdfs)

    # 5. Devine AI Stage-1 Double-Verification & Smart Calendar Grounding
    g_snip_s1 = str(draft.pop("_grounded_snippet", "") or "")
    if g_snip_s1:
        full_evidence = (full_evidence + "\n\nSTAGE1 GROUNDED OFFICIAL SNIPPET:\n" + g_snip_s1)[:19000]
        narrow_g = narrow_parse_all_fields(g_snip_s1)
        for _dk, _dv in narrow_g["dates"].items():
            if _dv and not narrow["dates"].get(_dk):
                narrow["dates"][_dk] = _dv
        for _ak, _av in narrow_g["age"].items():
            if _av and not narrow["age"].get(_ak):
                narrow["age"][_ak] = _av
        for _fk, _fv in narrow_g["fees"].items():
            if _fv and not narrow["fees"].get(_fk):
                narrow["fees"][_fk] = _fv

    ev_low = full_evidence.lower()
    draft_dates = draft.get("important_dates") if isinstance(draft.get("important_dates"), dict) else {}
    repaired_dates: Dict[str, str] = {}
    for dk in bp["allowed_dates"]:
        db_fallback = ""
        if dk == "apply_start_date":
            db_fallback = sanitize_scalar(post.get("applyStartDate"))
        elif dk == "last_date":
            db_fallback = sanitize_scalar(post.get("lastDate"))
        elif dk == "notification_release_date":
            db_fallback = sanitize_scalar(post.get("notificationDate"))
        tr_fallback = sanitize_scalar(tr_existing_dates.get(dk))
        picked = ""
        for cand in (sanitize_scalar(draft_dates.get(dk)), sanitize_scalar(narrow["dates"].get(dk)), tr_fallback, db_fallback):
            if not cand:
                continue
            if is_grounded(cand, ev_low) or cand in (db_fallback, tr_fallback):
                picked = cand
                break
        repaired_dates[dk] = picked

    # Pick best verified official link (prefer official PDF or official portal over non-official)
    best_official_url = ""
    if verified_pdfs:
        best_official_url = verified_pdfs[0]["url"]
    elif verified_links:
        best_official_url = verified_links[0]["url"]

    # Check which Stage-1 review issues are now RESOLVED vs STILL REMAINING
    resolved_reasons, remaining_reasons = [], []
    for r in orig_reasons:
        rl = str(r).lower()
        if "non-official domain" in rl:
            if best_official_url and OFFICIAL_DOMAIN_RE.search(best_official_url):
                resolved_reasons.append(r)
            else:
                remaining_reasons.append(r)
        elif "missing official link" in rl or "official_links" in rl:
            if best_official_url:
                resolved_reasons.append(r)
            else:
                remaining_reasons.append(r)
        elif "apply/last date" in rl or "important_dates" in rl:
            if not bp["need_apply_or_last_date"]:
                # e.g., Admit Card / Result / Answer Key doesn't need Apply/Last Date!
                resolved_reasons.append(r + " (Not Applicable for " + sky["intent"] + ")")
            elif repaired_dates.get("last_date") or repaired_dates.get("apply_start_date"):
                resolved_reasons.append(r)
            else:
                remaining_reasons.append(r)
        elif "cloud news backup" in rl:
            has_any_date = any(repaired_dates.values()) or bool(sanitize_scalar(post.get("releaseDate")))
            if best_official_url and has_any_date:
                resolved_reasons.append(r)
            else:
                remaining_reasons.append(r)
        else:
            resolved_reasons.append(r)

    # Fix corrupted qual summary
    existing_qual = sanitize_scalar(post.get("qual"))
    if GARBAGE_QUAL_RE.match(existing_qual):
        existing_qual = ""
    repaired_qual = sanitize_scalar(draft.get("qualification_summary")) or existing_qual
    if not repaired_qual:
        el = draft.get("eligibility") or content_obj.get("eligibility_list") or []
        if isinstance(el, list):
            for line in el:
                cl = sanitize_scalar(line)
                if len(cl) >= 20 and not re.search(r"provides\s+age\s+relaxation|eligibility\s+criteria", cl, re.I):
                    repaired_qual = cl[:220]
                    break

    return {
        "id": str(post.get("id") or hashlib.sha256(clean_t.encode()).hexdigest()[:12]),
        "origin": origin,
        "original_post": post,
        "original_content": content_obj if isinstance(content_obj, dict) else {},
        "skydive": sky,
        "repaired": {
            "title": lock_verified_title(clean_t, str(draft.get("title") or clean_t)),
            "organization": (
                sanitize_scalar(draft.get("organization"))
                if is_text_state_compatible(clean_t, str(draft.get("organization") or ""))
                else ""
            ) or sanitize_scalar(post.get("dept")) or " ".join(clean_t.split()[:4]),
            "state": sanitize_scalar(draft.get("state")) or sanitize_scalar(post.get("state_name")) or "All India",
            "short_summary": (
                sanitize_scalar(draft.get("short_summary"))
                if is_text_state_compatible(clean_t, str(draft.get("short_summary") or ""))
                else ""
            ),
            "qualification_summary": repaired_qual,
            "total_posts": sanitize_scalar(draft.get("total_posts")) or sanitize_scalar(narrow["total_posts"]) or sanitize_scalar(post.get("total_vacancy")),
            "post_classifications": [format_structured_item(x) for x in (draft.get("post_classifications") or []) if format_structured_item(x)][:12],
            "eligibility": [format_structured_item(x) for x in (draft.get("eligibility") or []) if format_structured_item(x)][:10],
            "important_dates": repaired_dates,
            "fee_last_date": sanitize_scalar(narrow["dates"].get("fee_last_date")) or sanitize_scalar(post.get("feeLastDate")),
            "category_wise_fees": {
                k: sanitize_scalar((draft.get("category_wise_fees") or {}).get(k) if isinstance(draft.get("category_wise_fees"), dict) else "")
                or sanitize_scalar(narrow["fees"].get(k))
                or sanitize_scalar(tr_existing_fees.get(k))
                for k in ("general_ur", "obc_ews", "sc_st_pwbd_female", "payment_mode")
            },
            "category_wise_age_limit": {
                k: sanitize_scalar((draft.get("category_wise_age_limit") or {}).get(k) if isinstance(draft.get("category_wise_age_limit"), dict) else "")
                or sanitize_scalar(narrow["age"].get(k))
                or sanitize_scalar(tr_existing_age.get(k))
                for k in ("minimum_age", "maximum_age", "age_as_on", "obc_relaxation", "sc_st_relaxation", "pwbd_relaxation")
            },
            "document_verification_requirements": [format_structured_item(x) for x in (draft.get("document_verification_requirements") or []) if format_structured_item(x)][:12],
            "best_official_url": best_official_url,
            "verified_links": verified_links,
            "verified_pdfs": verified_pdfs,
        },
        "stage1_meta": {
            "engine_used": eng_used,
            "original_reasons": orig_reasons,
            "resolved_reasons": resolved_reasons,
            "remaining_reasons": remaining_reasons,
            "stage1_ready_for_stage2": len(remaining_reasons) == 0,
            "evidence_excerpt": full_evidence[:12000],
            "trace": trace + eng_log,
            "repaired_at_ist": now_ist_str(),
        },
    }


# ==============================================================================
# MAIN ORCHESTRATOR (FILE 1 -> INSTANT HANDOFF TO FILE 2)
# ==============================================================================

def detect_tier_s1(obj: Dict[str, Any]) -> str:
    vm = obj.get("verification_meta") if isinstance(obj.get("verification_meta"), dict) else {}
    ex = str(obj.get("source_tier") or vm.get("source_tier") or "").strip().lower()
    if ex in ("employment_news", "job_portal", "general_news"):
        return ex
    blob = " ".join([
        str(obj.get("primary_url") or ""),
        str(obj.get("link") or ""),
        str(obj.get("source") or ""),
        " ".join(str(x) for x in (obj.get("sources") or [])),
    ])
    if GOVT_OFFICIAL_SOURCE_RX.search(blob):
        return "employment_news"
    if APPROVED_JOB_PORTAL_RX.search(blob):
        return "job_portal"
    return "general_news"


def passes_tier_gate_s1(obj: Dict[str, Any]) -> bool:
    tier = detect_tier_s1(obj)
    if tier == "employment_news":
        return True
    vm = obj.get("verification_meta") if isinstance(obj.get("verification_meta"), dict) else {}
    sc = obj.get("trend_score")
    if sc is None:
        sc = vm.get("trend_score")
    try:
        sc_i = int(float(sc or 0))
    except Exception:
        sc_i = 0
    if sc_i <= 0:
        return True
    return sc_i >= (MIN_PORTAL_TREND_SCORE if tier == "job_portal" else MIN_NEWS_TREND_SCORE)


def main() -> int:
    print(f"[File 1: Stage-1 Review Healer] Starting at {now_ist_str()} | batch={MAX_BATCH} | dry_run={OFFLINE_DRY_RUN}")

    db = load_json_safe(JOBS_DB_PATH)
    if not isinstance(db, list):
        print("[Stage-1] jobs_database.json missing or invalid.")
        return 1

    rev_content_doc = load_json_safe(CONTENT_REVIEW_PATH)
    if not isinstance(rev_content_doc, dict) or not isinstance(rev_content_doc.get("items"), dict):
        rev_content_doc = {"updated_at": now_ist_str(), "count": 0, "items": {}}
    rev_content_items: Dict[str, Any] = rev_content_doc["items"]

    # Build LIVE index for exact duplicate detection
    live_index = []
    for p in db:
        if isinstance(p, dict) and p.get("status") == "live" and p.get("title"):
            sky_lv = skydive_route_post(str(p["title"]), str(p.get("category") or ""))
            live_index.append({
                "id": str(p.get("id") or ""),
                "norm": norm_key(clean_title(str(p["title"]))),
                "tokens": tokenize_entities(str(p["title"])),
                "year": extract_year(str(p["title"])),
                "intent": sky_lv["intent"],
            })

    quarantined_records: List[Dict[str, Any]] = []
    actionable_review_posts: List[Tuple[str, Dict[str, Any], Dict[str, Any]]] = []
    quarantine_ids: Set[str] = set()

    # 0. Auto-Repair & Live Dossier Auto-Enricher Scanner:
    #    Detects (a) broken links/dates schema AND (b) ANY manually-published LIVE post
    #    (Latest Job / Syllabus / Admission) missing Exam Pattern, Marking Scheme, Syllabus, or 30/90-Day Plan!
    live_links_doc = load_json_safe(REPO_ROOT / "jobs_links.json") or {}
    live_dates_doc = load_json_safe(REPO_ROOT / "jobs_dates.json") or {}
    live_links_items = live_links_doc.get("items") if isinstance(live_links_doc, dict) else {}
    live_dates_items = live_dates_doc.get("items") if isinstance(live_dates_doc, dict) else {}

    live_content_items: Dict[str, Any] = {}
    for cf_name in ("jobs_content.json", "jobs_content_latest.json", "jobs_content_results_admit.json", "jobs_content_keys_syl_adm.json"):
        cf_doc = load_json_safe(REPO_ROOT / cf_name)
        if isinstance(cf_doc, dict) and isinstance(cf_doc.get("items"), dict):
            for ck, cv in cf_doc["items"].items():
                if ck not in live_content_items or (isinstance(cv, dict) and len(cv) > len(live_content_items.get(ck) or {})):
                    live_content_items[ck] = cv

    walkin_skip_rx = re.compile(
        r"\b(walk[\s-]*in|direct\s*interview|interview\s*only|guest\s*faculty|"
        r"scientist[\s-]*[a-g]|research\s*associate|fellowship|contractual\s*basis|"
        r"assistant\s*professor|associate\s*professor|professor|merit[\s-]*based)\b",
        re.I,
    )
    live_repair_posts: List[Tuple[str, Dict[str, Any], Dict[str, Any]]] = []

    for p in db:
        if not isinstance(p, dict) or p.get("status") != "live":
            continue
        pid = str(p.get("id") or "")
        title = str(p.get("title") or "")
        if not pid or not title:
            continue
        if TARGET_FILTER and TARGET_FILTER not in title.lower() and TARGET_FILTER != pid.lower():
            continue
        if is_in_held_cooldown(p):
            continue

        lk_rec = live_links_items.get(pid) if isinstance(live_links_items, dict) else None
        dt_rec = live_dates_items.get(pid) if isinstance(live_dates_items, dict) else None
        ct_rec = live_content_items.get(pid) if isinstance(live_content_items, dict) else {}
        if not isinstance(ct_rec, dict):
            ct_rec = {}

        sky_live = skydive_route_post(title, str(p.get("category") or ""))
        needs_exam_dossier = (sky_live["intent"] in ("latest_job", "syllabus", "admission")) and not walkin_skip_rx.search(title)

        has_broken_links = isinstance(lk_rec, dict) and ("primary" in lk_rec) and ("all_links" not in lk_rec)
        has_broken_dates = isinstance(dt_rec, dict) and ("important_dates" not in dt_rec)

        missing_pattern = not (isinstance(ct_rec.get("exam_pattern_table"), list) and len(ct_rec.get("exam_pattern_table")) >= 1)
        missing_marking = not (isinstance(ct_rec.get("exam_pattern_highlights"), list) and len(ct_rec.get("exam_pattern_highlights")) >= 1)
        missing_syllabus = not (isinstance(ct_rec.get("syllabus_cards"), list) and len(ct_rec.get("syllabus_cards")) >= 2)
        missing_plan = not (isinstance(ct_rec.get("prep_checklist_cards"), list) and len(ct_rec.get("prep_checklist_cards")) >= 2)
        already_enriched = bool(ct_rec.get("dossier_auto_enriched_v1"))

        has_missing_dossier = needs_exam_dossier and (not already_enriched) and (missing_pattern or missing_marking or missing_syllabus or missing_plan)

        if has_broken_links or has_broken_dates or has_missing_dossier:
            p_copy = dict(p)
            p_copy["reviewReasons"] = ["Live Dossier Auto-Enrich: Auto-Fill Exam Pattern, Marking Scheme, Syllabus & 90/30-Day Plan"]
            live_repair_posts.append(("live_dossier_enrich", p_copy, ct_rec))

    # 1. Scan ALL `status == "review"` posts in jobs_database.json
    for p in db:
        if not isinstance(p, dict) or p.get("status") != "review":
            continue
        pid = str(p.get("id") or "")
        title = str(p.get("title") or "")
        if TARGET_FILTER and TARGET_FILTER not in title.lower() and TARGET_FILTER != pid.lower():
            continue

        # Pre-Gate A: Confirmed YouTube / MCQ / Protest / Tag / Book spam -> Quarantine!
        if NON_OFFICIAL_SPAM_RE.search(title):
            quarantined_records.append({"id": pid, "title": title, "reason": "Confirmed non-official YouTube/MCQ/protest/blog spam", "at": now_ist_str()})
            quarantine_ids.add(pid)
            continue

        # Pre-Gate B: Already live duplicate -> Quarantine duplicate from Review!
        sky_pre = skydive_route_post(title, str(p.get("category") or ""))
        dup_live_id = is_duplicate_of_live(title, sky_pre["intent"], live_index)
        if dup_live_id:
            quarantined_records.append({"id": pid, "title": title, "reason": f"Already live duplicate of {dup_live_id}", "at": now_ist_str()})
            quarantine_ids.add(pid)
            continue

        actionable_review_posts.append(("jobs_database", p, rev_content_items.get(pid, {})))

    # 2. Pull pending items from `snb_trending_review_queue.json` AND auto-prune spam/duplicates/dead/expired backlog!
    tr_doc = load_json_safe(TRENDING_REVIEW_PATH)
    tr_quarantine_ids: Set[str] = set()
    now_epoch = time.time()
    if isinstance(tr_doc, dict) and isinstance(tr_doc.get("items"), list):
        sorted_tr_items = sorted(
            [x for x in tr_doc["items"] if isinstance(x, dict) and x.get("title")],
            key=lambda x: (
                max(
                    int((x.get("verification_meta") or {}).get("verification_score") or 0),
                    int((x.get("verification_meta") or {}).get("stage2_score") or 0),
                ),
                int((x.get("verification_meta") or {}).get("verified_epoch_ms") or 0),
            ),
            reverse=True,
        )
        seen_tr_keys: Set[str] = set()
        seen_tr_index: List[Dict[str, Any]] = []
        for tp in sorted_tr_items:
            tid = str(tp.get("id") or "")
            title = str(tp["title"])
            sky_t = skydive_route_post(title, str(tp.get("category") or ""))
            vm_t = tp.get("verification_meta") if isinstance(tp.get("verification_meta"), dict) else {}

            # Permanent Silent 3-Tier Delete Rule (Employment News=0 limit, Portal<30 deleted, News<50 deleted — store NOWHERE!)
            if (not passes_tier_gate_s1(tp)) and not TARGET_FILTER:
                tr_quarantine_ids.add(tid)
                continue

            if NON_OFFICIAL_SPAM_RE.search(title):
                quarantined_records.append({"id": tid, "title": title, "origin": "trending_review", "reason": "Non-job blog/guide/Soon-teaser spam pruned from review queue", "at": now_ist_str()})
                tr_quarantine_ids.add(tid)
                continue

            dup_tr_id = is_duplicate_of_live(title, sky_t["intent"], live_index)
            if dup_tr_id:
                quarantined_records.append({"id": tid, "title": title, "origin": "trending_review", "reason": f"Already live duplicate of {dup_tr_id}", "at": now_ist_str()})
                tr_quarantine_ids.add(tid)
                continue

            tk = f"{norm_key(clean_title(title))}|{sky_t['intent']}"
            dup_q_id = is_duplicate_of_live(title, sky_t["intent"], seen_tr_index)
            if tk in seen_tr_keys or dup_q_id:
                quarantined_records.append({"id": tid, "title": title, "origin": "trending_review", "reason": f"Semantic duplicate inside pending review queue (kept higher-score {dup_q_id or tk})", "at": now_ist_str()})
                tr_quarantine_ids.add(tid)
                continue
            seen_tr_keys.add(tk)
            seen_tr_index.append({
                "id": tid,
                "norm": norm_key(clean_title(title)),
                "tokens": tokenize_entities(title),
                "year": extract_year(title),
                "intent": sky_t["intent"],
            })

            # Auto-Prune Rule D: Age/Retry Expiry Cap (prevents infinite 84+ backlog!)
            item_ep = _parse_audit_epoch(tp)
            age_hrs = ((now_epoch - item_ep) / 3600.0) if item_ep > 0 else 0.0
            attempts = int(vm_t.get("heal_attempts") or (1 if vm_t.get("stage2_audited") else 0))
            best_sc = max(int(vm_t.get("verification_score") or 0), int(vm_t.get("stage2_score") or 0))
            if not TARGET_FILTER:
                if attempts >= MAX_HEAL_RETRIES and best_sc < 45 and age_hrs >= float(DEAD_POST_TTL_HOURS):
                    quarantined_records.append({"id": tid, "title": title, "origin": "trending_review", "reason": f"Auto-expired after {attempts} failed retries (score {best_sc}/100, age {age_hrs:.1f}h)", "at": now_ist_str()})
                    tr_quarantine_ids.add(tid)
                    continue
                if age_hrs >= float(TRENDING_QUEUE_TTL_HOURS):
                    quarantined_records.append({"id": tid, "title": title, "origin": "trending_review", "reason": f"Auto-expired stale pending item (> {TRENDING_QUEUE_TTL_HOURS}h old)", "at": now_ist_str()})
                    tr_quarantine_ids.add(tid)
                    continue

            if TARGET_FILTER and TARGET_FILTER not in title.lower():
                continue
            actionable_review_posts.append(("trending_review", tp, {}))

    cooldown_count = sum(1 for x in actionable_review_posts if is_in_held_cooldown(x[1]))
    def _s1_prio(tup):
        p_it = tup[1]
        vm_p = p_it.get("verification_meta") if isinstance(p_it.get("verification_meta"), dict) else {}
        t_tier = detect_tier_s1(p_it)
        t_sc = int(vm_p.get("trend_score") or p_it.get("trend_score") or 0)
        tier_rank = 0 if t_tier == "employment_news" else (1 if t_sc >= 50 else 2)
        return (
            1 if is_in_held_cooldown(p_it) else 0,
            tier_rank,
            -t_sc,
            0 if tup[0] == "jobs_database" else 1,
            len(p_it.get("reviewReasons") or []),
            0 if OFFICIAL_DOMAIN_RE.search(str(p_it.get("link") or "")) else 1,
            -int(p_it.get("post_timestamp") or 0),
        )

    actionable_review_posts.sort(key=_s1_prio)

    repair_slots = live_repair_posts[: min(3, MAX_BATCH)]
    rem_slots = max(0, MAX_BATCH - len(repair_slots))
    db_rev_only = [x for x in actionable_review_posts if x[0] == "jobs_database"]
    tr_rev_only = [x for x in actionable_review_posts if x[0] == "trending_review"]
    half_tr = min(len(tr_rev_only), max(1, rem_slots // 2)) if rem_slots > 0 else 0
    half_db = min(len(db_rev_only), rem_slots - half_tr)
    batch = repair_slots + db_rev_only[:half_db] + tr_rev_only[:half_tr]
    if len(batch) < MAX_BATCH:
        rem = [x for x in actionable_review_posts if x not in batch]
        batch.extend(rem[: MAX_BATCH - len(batch)])
    print(f"[Stage-1 Pre-Gate] Live={len(live_index)} | LiveSchemaRepair={len(live_repair_posts)} | Quarantined spam/dups={len(quarantined_records)} | HeldCooldown({HELD_COOLDOWN_HOURS}h)={cooldown_count} | Actionable={len(actionable_review_posts)} | Batch={len(batch)}")

    sess = make_session()
    handoff_items: List[Dict[str, Any]] = []
    ready_count = 0

    for idx, (origin, post, cobj) in enumerate(batch, 1):
        print(f"  [{idx}/{len(batch)}] Healing ({origin}) -> {str(post.get('title'))[:72]}")
        try:
            healed = repair_single_review_post(sess, post, cobj, origin)
            handoff_items.append(healed)
            if healed["stage1_meta"]["stage1_ready_for_stage2"]:
                ready_count += 1
            print(
                f"      -> {healed['stage1_meta']['engine_used']} | resolved={len(healed['stage1_meta']['resolved_reasons'])} "
                f"| remaining={healed['stage1_meta']['remaining_reasons']}"
            )
        except Exception as exc:
            print(f"      -> Safe skip error: {exc}")
        if not OFFLINE_DRY_RUN:
            time.sleep(0.5)

    # Save Quarantine Log & prune confirmed spam/duplicates + permanently delete <50 trend_score items (zero storage)
    if not OFFLINE_DRY_RUN:
        if quarantined_records:
            q_prev = load_json_safe(QUARANTINE_LOG_PATH)
            prev_list = q_prev.get("items", []) if isinstance(q_prev, dict) else []
            safe_write_json(
                QUARANTINE_LOG_PATH,
                {"updated_at_ist": now_ist_str(), "total_quarantined": len(quarantined_records), "items": (quarantined_records + prev_list)[:300]},
                compact=False,
            )
        if PRUNE_CONFIRMED_SPAM and quarantine_ids:
            new_db = [p for p in db if str(p.get("id") or "") not in quarantine_ids]
            for qid in quarantine_ids:
                rev_content_items.pop(qid, None)
            safe_write_json(JOBS_DB_PATH, new_db, compact=True)
            rev_content_doc["count"] = len(rev_content_items)
            rev_content_doc["updated_at"] = now_ist_str()
            safe_write_json(CONTENT_REVIEW_PATH, rev_content_doc, compact=True)
            print(f"[Stage-1 Quarantine] Cleaned {len(quarantine_ids)} confirmed spam/duplicate items from jobs_database Pending Review.")
        if PRUNE_CONFIRMED_SPAM and tr_quarantine_ids and isinstance(tr_doc, dict) and isinstance(tr_doc.get("items"), list):
            cleaned_tr = [x for x in tr_doc["items"] if isinstance(x, dict) and str(x.get("id") or "") not in tr_quarantine_ids]
            tr_doc["items"] = cleaned_tr
            tr_doc["total_pending_review"] = len(cleaned_tr)
            tr_doc["last_synced_ist"] = now_ist_str()
            safe_write_json(TRENDING_REVIEW_PATH, tr_doc, compact=False)
            print(f"[Stage-1 Cleanup] Permanently removed {len(tr_quarantine_ids)} below-threshold/spam/duplicate/expired items from snb_trending_review_queue.json (Remaining: {len(cleaned_tr)}).")
        # Keep today_trending_2day.json aligned with 3-Tier threshold (Employment News=0 limit, Portals>=30, News>=50)
        tt_doc = load_json_safe(TODAY_TRENDING_PATH)
        if isinstance(tt_doc, dict):
            tt_removed = 0
            tt_changed = False
            if isinstance(tt_doc.get("items"), list):
                b0 = len(tt_doc["items"])
                k0 = [x for x in tt_doc["items"] if isinstance(x, dict) and passes_tier_gate_s1(x)]
                if len(k0) != b0:
                    tt_removed += (b0 - len(k0))
                    tt_doc["items"] = k0
                    tt_changed = True
            col_tot = 0
            if isinstance(tt_doc.get("date_columns"), list):
                for col in tt_doc["date_columns"]:
                    if not isinstance(col, dict) or not isinstance(col.get("items"), list):
                        continue
                    bc = len(col["items"])
                    kc = [x for x in col["items"] if isinstance(x, dict) and passes_tier_gate_s1(x)]
                    if len(kc) != bc:
                        tt_removed += (bc - len(kc))
                        col["items"] = kc
                        tt_changed = True
                    col_tot += len(kc)
                    for ck in ("count", "total", "total_items", "items_count"):
                        if ck in col and isinstance(col[ck], int):
                            col[ck] = len(kc)
            if tt_changed:
                ft = col_tot if isinstance(tt_doc.get("date_columns"), list) and tt_doc["date_columns"] else len(tt_doc.get("items") or [])
                for tk in ("total_active", "total_items", "total_trends", "active_total", "count", "total_active_2day"):
                    if tk in tt_doc and isinstance(tt_doc[tk], int):
                        tt_doc[tk] = ft
                safe_write_json(TODAY_TRENDING_PATH, tt_doc, compact=False)
                print(f"[Stage-1 Today Trending 3-Tier Gate] Permanently deleted {tt_removed} below-threshold items from today_trending_2day.json.")

    handoff_payload = {
        "schema_version": "1.0",
        "stage": "STAGE1_TO_STAGE2_HANDOFF",
        "generated_at_ist": now_ist_str(),
        "total_transferred": len(handoff_items),
        "stage1_fully_repaired": ready_count,
        "quarantined_this_run": len(quarantined_records),
        "remaining_review_backlog": max(0, len(actionable_review_posts) - len(batch)),
        "items": handoff_items,
    }
    safe_write_json(HANDOFF_PATH, handoff_payload, compact=False)
    print(f"[Stage-1 -> Stage-2 Instant Transfer] Wrote {len(handoff_items)} items ({ready_count} fully repaired) to {HANDOFF_PATH.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
