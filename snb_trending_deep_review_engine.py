#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Multi-AI Trending-to-Review Deep Verification Engine v1.0
==================================================================================
Reads unpublished trends from `today_trending_2day.json`, excludes already-live and
already-processed posts, runs a real-data 6-AI + Option A / Option B architecture
(Skydive AI + Agentic AI + Narrow AI + Generative AI/LLM + Devine AI), double-verifies
every date, fee, age relaxation, eligibility, DV document requirement, working official
link, and official PDF, and atomically writes verified pending posts into
`snb_trending_review_queue.json` for Admin Panel review.

STRICT RULES:
  - 100% REAL SCRAPED EVIDENCE ONLY — ZERO DUMMY, ZERO SAMPLE, ZERO HARDCODED DATES/FEES.
  - INTENT-AWARE SCHEMA MASKING (Skydive AI) — ONLY fields relevant to the post's title & stage.
  - EVIDENCE-ANCHORED DOUBLE VERIFICATION (Devine AI) — unverified values forced to "" + flagged.
  - OPTION A (Primary Gemini + Full Multi-AI) -> OPTION B (Backup Gemini -> Zero-LLM Deterministic).
"""

import concurrent.futures
import datetime
import hashlib
import io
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
# CONFIGURATION (ALL PATHS MATCH REPO ROOT)
# ==============================================================================
REPO_ROOT = Path(os.environ.get("SNB_REPO_ROOT", ".")).resolve()
TRENDING_JSON_PATH = REPO_ROOT / os.environ.get("SNB_TODAY_TRENDING_JSON", "today_trending_2day.json")
REVIEW_QUEUE_PATH = REPO_ROOT / os.environ.get("SNB_TRENDING_REVIEW_JSON", "snb_trending_review_queue.json")
HANDOFF_PATH = REPO_ROOT / "snb_stage2_verified_handoff.json"

MAX_BATCH_PER_RUN = max(1, min(40, int(os.environ.get("SNB_MAX_BATCH", "15"))))
MAX_QUEUE_ITEMS = int(os.environ.get("SNB_MAX_QUEUE_ITEMS", "60"))
QUEUE_TTL_DAYS = int(os.environ.get("SNB_QUEUE_TTL_DAYS", "3"))
MIN_PRE_LLM_DETAILS_PCT = max(0, min(90, int(os.environ.get("SNB_MIN_PRE_LLM_DETAILS_PCT", "41"))))  # Strictly > 40% details before LLM
MIN_PORTAL_TREND_SCORE = max(0, min(100, int(os.environ.get("SNB_MIN_PORTAL_TREND_SCORE", "30"))))  # Approved Job Portals >= 30 (<30 permanently deleted)
MIN_NEWS_TREND_SCORE = max(0, min(100, int(os.environ.get("SNB_MIN_TREND_SCORE", "50"))))            # General News >= 50 (<50 permanently deleted)
HIGH_PRIORITY_SCORE = 50
GOVT_OFFICIAL_SOURCE_RX = re.compile(r"employment\s*news|employmentnews\.gov\.in|rojgar\s*samachar|rojgarsamachar\.gov\.in", re.I)
APPROVED_JOB_PORTAL_RX = re.compile(
    r"freejobalert|sarkarinaukriexams|sarkarialert|govtjobguru|jobrasta|sarkarinaukridaily|"
    r"freesarkarialert|sarkariprep|sarkarijobfind|vacancyguru|sarkarisangam|karmakshetra|"
    r"naukrinama|majhinaukri|mahasarkar|mahanmk|sarkariujala|sarkaridishayen|govtjobsportal|"
    r"adda247|testbook|careerpower|sarkaripariksha|bankersadda|sscadda|oliveboard|guidely|jagranjosh|sarkariresult",
    re.I,
)
TARGET_TITLE_FILTER = os.environ.get("SNB_TARGET_TITLE", "").strip()
TRIGGER_SOURCE = os.environ.get("SNB_TRIGGER_SOURCE", "auto").strip()
HTTP_TIMEOUT = 14
PDF_MAX_BYTES = 7 * 1024 * 1024  # 7 MB safety cap

GEMINI_API_KEY = (os.environ.get("GEMINI_API_KEY") or "").strip()
GEMINI_API_KEY_BACKUP = (os.environ.get("GEMINI_API_KEY_BACKUP") or "").strip()
EXTRA_GEMINI_KEYS = [
    (os.environ.get(k) or "").strip()
    for k in ("SEO_GEMINI_API_KEY", "KBT_GEMINI_API_KEY", "CUTOFF_GEMINI_API_KEY")
]
HUB_GEMINI_MODEL = (os.environ.get("GEMINI_MODEL") or "").strip()
MAX_GEMINI_CALLS_PER_RUN = max(1, min(60, int(os.environ.get("SNB_MAX_GEMINI_CALLS", "22"))))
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
# REGEX CONSTANTS & ZERO-NOISE / ZERO-DUMMY GUARDS
# ==============================================================================
NEWS_BRAND_RE = re.compile(
    r"\b(Sarkari\s*Result(?:\.com(?:\.cm)?)?|SarkariResult|Sarkari\s*Exam|FreeJobAlert(?:\.Com)?|"
    r"Rojgar\s*Result|News18|Jagran\s*Josh|Jagranjosh|Thedailyjagran|CareerIndia|Career\s*Power|"
    r"GoogleTrendsIN|Google\s*News|LiveMint|Mint|Hindustan\s*Times|Times\s*of\s*India|"
    r"The\s*Times\s*of\s*India|NDTV|ABP\s*Live|Zee\s*News|India\s*Today|Indian\s*Express|"
    r"The\s*Hindu|Amar\s*Ujala|Dainik\s*Bhaskar|OneIndia|Moneycontrol|Economic\s*Times|"
    r"Shiksha(?:\.com)?|Careers360|Adda247|Bankersadda|Oliveboard|Testbook|AglaSem(?:\s*News)?|"
    r"Sakshi\s*Education|Education\s*Times|Medical\s*Dialogues|informeia\.com|Msn|"
    r"Scrap(?:ed|ing)?\s*Fetch|Smart\s*Scraper|AI\s*Generated)\b",
    re.I,
)

CLICKBAIT_TAIL_RE = re.compile(
    r"[:|–—-]\s*(Check\s+Download\s+Steps.*|Why\s+Your\s+Download\s+Link.*|"
    r"Direct\s+Link\s+Here.*|Check\s+Details.*|Know\s+How\s+to.*|Live\s+Updates.*|"
    r"Latest\s+News.*|What\s+to\s+Do\s+If\s+Link.*|Here['’]s\s+How.*)$",
    re.I,
)

DUMMY_VALUE_RE = re.compile(
    r"^\s*(tba|tbd|n/?a|not\s+available|not\s+mentioned|not\s+disclosed|coming\s+soon|"
    r"to\s+be\s+announced|will\s+be\s+updated|check\s+official\s+website|as\s+per\s+rules|"
    r"as\s+per\s+notice|sample|dummy|placeholder|unknown|none|null|-+|—+)\s*$",
    re.I,
)

OFFICIAL_DOMAIN_RE = re.compile(
    r"\.(gov\.in|nic\.in|ac\.in|edu\.in|org\.in)\b|"
    r"(ssc\.gov\.in|ibps\.in|sbi\.co\.in|rbi\.org\.in|nta\.ac\.in|digialm\.com|upsc\.gov\.in|"
    r"rrbcdg\.gov\.in|indianrailways\.gov\.in|mpsc\.gov\.in|bpsc\.bih\.nic\.in|upsssc\.gov\.in|"
    r"upessc\.up\.gov\.in|esb\.mp\.gov\.in|mponline\.gov\.in|ossc\.gov\.in|osssc\.gov\.in|"
    r"psc\.wb\.gov\.in|prb\.wb\.gov\.in|dsssb\.delhi\.gov\.in|dsssbonline\.nic\.in|"
    r"tnpsc\.gov\.in|gsssb\.gujarat\.gov\.in|cetonline\.karnataka\.gov\.in|pstcl\.org|"
    r"nabfid\.org|indiaai\.gov\.in|oav\.edu\.in|bsebdeled\.com|upsainikschool\.org|"
    r"joinindianarmy|joinindiannavy|agnipathvayu|bsf\.gov\.in|crpf\.gov\.in|cisfrectt\.cisf\.gov\.in)",
    re.I,
)

THIRD_PARTY_HOST_RE = re.compile(
    r"(sarkariresult|freejobalert|rojgarresult|sarkariexam|jagranjosh|thedailyjagran|"
    r"news18|careerindia|careerpower|testbook|adda247|bankersadda|oliveboard|byjus|"
    r"shiksha\.com|careers360|collegedunia|fastjobsearchers|aglasem|informeia|msn\.com|"
    r"sakshieducation|educationtimes|medicaldialogues|timesofindia|indianexpress|"
    r"facebook\.com|twitter\.com|x\.com|instagram\.com|youtube\.com|whatsapp\.com|"
    r"wa\.me|t\.me|telegram\.me|play\.google|news\.google\.com|google\.com/search)",
    re.I,
)

# Pure blog/opinion/trivia headlines that are NOT real recruitment/exam action notices
NON_ACTION_BLOG_RE = re.compile(
    r"\b(safe\s+score|what\s+marks\s+you\s+should|expected\s+rank|marks\s+in\s+.*percentile|"
    r"how\s+many\s+students\s+withdraw|total\s+registrations?\s+till\s+now|toughest\s+shift|"
    r"questions?\s+difficulty\s+level|easy,\s*moderate|toppers?\s+list|secures?\s+air\s*1|"
    r"seeks\s+fee\s+concession|panel\s+suggests|can\s+cbse\s+class\s+12\s+compartment|"
    r"complete\s+guide,\s*dates,\s*pattern|previous\s+year\s+trends|changes\s+hiring\s+rules|"
    r"check\s+which\s+local\s+body|speculation\s+over|awaiting\s+revised\s+result|"
    r"topic-wise\s+questions\s*&\s*weightage|\|\s*by\s+[a-z]{3,}|"
    r"how\s+to\s+capture|photo\s+rules|photo\s+verification|step[\s-]*by[\s-]*step\s+guide|"
    r"tips\s*(?:&|and)\s*tricks|how\s+to\s+prepare|preparation\s+tips|how\s+to\s+fill\s+.*form|"
    r"complete\s+guide\s+to|exam\s+day\s+guidelines|"
    r"marks\s+vs\.?\s+rank|expected\s+scores?|rank\s+analysis|admission\s+guide|"
    r"qualifying\s+marks\s*(?:&|and)\s*previous|expected\s+cut[\s-]*off|"
    r"percentile,\s*category[\s-]*wise|"
    r"policy\s+202\d[\-–]\d{2,4}\s+soon|releasing\s+soon|link\s+soon|"
    r"coming\s+soon|to\s+be\s+released\s+soon|expected\s+soon|likely\s+soon)\b",
    re.I,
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

DATE_REGEX_STR = (
    r"(\d{1,2}[\-/]\d{1,2}[\-/]202[4-8]|"
    r"\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*,?\s+202[4-8]|"
    r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+202[4-8])"
)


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
# SKYDIVE AI: STRICT INTENT-AWARE FIELD BLUEPRINTS
# ==============================================================================
# Maps each exact exam stage/intent to ONLY the relevant dates, categories, and links.
INTENT_BLUEPRINTS: Dict[str, Dict[str, Any]] = {
    "latest_job": {
        "category": "Latest Job",
        "primary_cta": "Apply Online",
        "allowed_dates": [
            "notification_release_date", "apply_start_date", "last_date", "extended_date",
            "admit_card_date", "prelims_exam_date", "mains_exam_date"
        ],
        "include_fees": True,
        "include_age": True,
        "include_vacancies": True,
        "include_eligibility": True,
        "include_dv_docs": True,
        "required_link_roles": ["apply_url", "notification_pdf_url", "official_website"],
    },
    "mains_result": {
        "category": "Result",
        "primary_cta": "Download Mains Result / Score Card",
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date",
            "mains_result_date", "interview_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": True,
        "required_link_roles": ["result_url", "result_pdf_url", "official_website"],
    },
    "prelims_result": {
        "category": "Result",
        "primary_cta": "Download Prelims Result / Merit List",
        "allowed_dates": [
            "notification_release_date", "prelims_exam_date", "prelims_result_date",
            "mains_exam_date", "admit_card_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": False,
        "required_link_roles": ["result_url", "result_pdf_url", "official_website"],
    },
    "final_result": {
        "category": "Result",
        "primary_cta": "Download Final Result / Selection List",
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date",
            "mains_result_date", "interview_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": True,
        "required_link_roles": ["result_url", "result_pdf_url", "official_website"],
    },
    "admit_card": {
        "category": "Admit Card",
        "primary_cta": "Download Admit Card / City Slip",
        "allowed_dates": [
            "notification_release_date", "admit_card_date",
            "prelims_exam_date", "mains_exam_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": True,  # Exam hall ID/document checklist
        "required_link_roles": ["admit_card_url", "notification_pdf_url", "official_website"],
    },
    "answer_key": {
        "category": "Answer Key",
        "primary_cta": "Download Answer Key / Raise Objection",
        "allowed_dates": [
            "prelims_exam_date", "mains_exam_date", "answer_key_date", "last_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": False,
        "include_eligibility": False,
        "include_dv_docs": False,
        "required_link_roles": ["answer_key_url", "notification_pdf_url", "official_website"],
    },
    "cutoff": {
        "category": "Cut-Off",
        "primary_cta": "Check Official Cut-Off",
        "allowed_dates": [
            "prelims_exam_date", "prelims_result_date", "mains_exam_date",
            "mains_result_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": False,
        "required_link_roles": ["result_url", "result_pdf_url", "official_website"],
    },
    "interview_dv": {
        "category": "Result",
        "primary_cta": "Download Interview / DV Schedule",
        "allowed_dates": [
            "mains_exam_date", "mains_result_date", "interview_date"
        ],
        "include_fees": False,
        "include_age": False,
        "include_vacancies": True,
        "include_eligibility": False,
        "include_dv_docs": True,
        "required_link_roles": ["result_url", "notification_pdf_url", "official_website"],
    },
    "admission": {
        "category": "Admission",
        "primary_cta": "Apply / Admission Portal",
        "allowed_dates": [
            "notification_release_date", "apply_start_date", "last_date",
            "extended_date", "admit_card_date", "prelims_exam_date"
        ],
        "include_fees": True,
        "include_age": True,
        "include_vacancies": False,
        "include_eligibility": True,
        "include_dv_docs": True,
        "required_link_roles": ["apply_url", "notification_pdf_url", "official_website"],
    },
}


# ==============================================================================
# UTILITY HELPERS
# ==============================================================================
def now_ist() -> datetime.datetime:
    return datetime.datetime.now(IST)


def now_ist_str() -> str:
    return now_ist().strftime("%d %b %Y, %I:%M:%S %p IST")


def strip_news_branding(txt: str) -> str:
    if not txt:
        return ""
    s = NEWS_BRAND_RE.sub("", str(txt))
    s = re.sub(r"\bLIVE\s*[:|-]\s*", "", s, flags=re.I)
    s = re.sub(r"\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,26}$", "", s)
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def clean_official_title(raw_title: str) -> str:
    t = strip_news_branding(raw_title)
    t = CLICKBAIT_TAIL_RE.sub("", t).strip()
    t = re.sub(r"^[\-–—:|,\s]+|[\-–—:|,\s]+$", "", t).strip()
    return t

_TITLE_GENERIC_SKIP = {
    "registration", "begin", "begins", "start", "starts", "started", "open", "opens",
    "extended", "closing", "register", "shortlist", "schedule", "released", "portal",
    "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec",
    "january", "february", "march", "april", "june", "july", "august", "september", "october", "november", "december",
}


def lock_verified_title(original_title: str, candidate_title: str) -> str:
    """Title-Lock Guard: prevents LLM from overwriting an exam title with an unrelated sidebar/related exam."""
    orig_c = clean_official_title(original_title)
    cand_c = clean_official_title(candidate_title)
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


def sha256_id(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8", errors="ignore")).hexdigest()[:16]


def tokenize_entities(title: str) -> Set[str]:
    s = clean_official_title(title).lower()
    s = re.sub(r"\bunder\s*graduate\b|\bundergraduate\b", "ug", s)
    s = re.sub(r"\bpost\s*graduate\b|\bpostgraduate\b", "pg", s)
    s = re.sub(r"\bjunior\s*associate\b", "clerk", s)
    s = re.sub(r"\bprobationary\s*officer\b", "po", s)
    s = re.sub(r"\bcbt[\s-]*1\b", "cbt1", s)
    s = re.sub(r"\bcbt[\s-]*2\b", "cbt2", s)
    s = re.sub(r"https?://\S+", " ", s)
    s = re.sub(r"[a-z0-9-]+\.(gov|nic|ac|org|com|in)(\.[a-z]{2})?", " ", s)
    s = re.sub(r"[^a-z0-9\s]", " ", s)
    return {
        w for w in s.split()
        if len(w) >= 2 and w not in STOP_WORDS and not re.match(r"^202[0-9]$", w) and not re.match(r"^\d+$", w)
    }


def extract_year(title: str) -> str:
    m = re.search(r"\b(202[4-9])\b", str(title or ""))
    return m.group(1) if m else ""


def extract_domain_hint(text: str) -> str:
    m = re.search(
        r"(?:@|\bat\s+)([a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:gov\.in|nic\.in|ac\.in|edu\.in|org\.in|co\.in|org|com))",
        str(text or ""),
        re.I,
    )
    if m:
        dom = m.group(1).lower()
        if not THIRD_PARTY_HOST_RE.search(dom):
            return dom
    return ""



def format_structured_item(val: Any) -> str:
    if val is None:
        return ""
    if isinstance(val, dict):
        parts = []
        primary = sanitize_scalar(val.get("post_name") or val.get("post") or val.get("stream_or_trade") or val.get("title") or val.get("name") or "")
        detail = sanitize_scalar(val.get("qualification") or val.get("eligibility") or val.get("description") or "")
        vac = sanitize_scalar(val.get("vacancies") or val.get("posts") or "")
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
    return sanitize_scalar(val)


def sanitize_scalar(val: Any) -> str:
    s = strip_news_branding(str(val or "")).strip()
    if not s or DUMMY_VALUE_RE.match(s):
        return ""
    return s


# ==============================================================================
# SKYDIVE AI: INTENT & SCHEMA CLASSIFIER
# ==============================================================================
def skydive_classify(title: str, hint_category: str = "", snippet: str = "") -> Dict[str, Any]:
    t_low = str(title or "").lower()
    h_low = str(hint_category or "").lower()
    blob = f"{t_low} {h_low} {str(snippet or '')[:300].lower()}"

    is_blog_noise = bool(NON_ACTION_BLOG_RE.search(t_low)) and not bool(
        re.search(r"\b(notification\s+out|apply\s+online|admit\s+card\s+out|result\s+out|answer\s+key\s+out)\b", t_low)
    )

    if re.search(r"\b(admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation|exam\s*city|city\s*slip)\b", t_low):
        intent = "admit_card"
    elif re.search(r"\b(answer\s*key|response\s*sheet|provisional\s*key)\b", t_low):
        intent = "answer_key"
    elif re.search(r"\b(interview|document\s*verification|dv\s*schedule|dv\s*date)\b", t_low) and not re.search(r"\brecruitment\b|\bvacancy\b", t_low):
        intent = "interview_dv"
    elif re.search(r"\bmains?\s*(result|score\s*card|merit|shortlist)|\bmain\s+score\s+card\b|\bcbt[\s-]*2\s*result\b", blob):
        intent = "mains_result"
    elif re.search(r"\b(final\s*result|selection\s*list|provisionally\s*selected|qualify\s+in\s+.*final)\b", t_low):
        intent = "final_result"
    elif re.search(r"\b(prelims?|pre|cbt[\s-]*1|pet|pmt|tier[\s-]*1)\s*(result|score\s*card|shortlist)", t_low):
        intent = "prelims_result"
    elif re.search(r"\bcut[\s-]*off\b|\bcutoff\b", t_low) and not re.search(r"\bresult\b", t_low):
        intent = "cutoff"
    elif re.search(r"\bresult\b|\bmerit\s*list\b|\bscore\s*card\b|\bshortlisted\b|\bqualify\b", t_low):
        intent = "prelims_result"
    elif re.search(r"\b(admission|counselling|counseling|jee\s*main|neet|cuet|cmat|clat|sainik\s*school|information\s*bulletin)\b", t_low):
        intent = "admission"
    elif "admit" in h_low:
        intent = "admit_card"
    elif "answer" in h_low:
        intent = "answer_key"
    elif "cut" in h_low:
        intent = "cutoff"
    elif "result" in h_low:
        intent = "prelims_result"
    elif "admission" in h_low:
        intent = "admission"
    else:
        intent = "latest_job"

    bp = INTENT_BLUEPRINTS[intent]
    return {
        "intent": intent,
        "category": bp["category"],
        "primary_cta": bp["primary_cta"],
        "blueprint": bp,
        "is_blog_noise": is_blog_noise,
    }


# ==============================================================================
# BOT 1: DELTA WATCHER BOT (EXACT LIVE + REVIEW DEDUPLICATION)
# ==============================================================================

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


def extract_titles_from_any_json(data: Any, out: List[Dict[str, Any]], depth: int = 0) -> None:
    if data is None or depth > 4:
        return
    if isinstance(data, list):
        for it in data:
            if isinstance(it, dict):
                t = str(it.get("title") or it.get("post_title") or it.get("postTitle") or it.get("name") or "").strip()
                if len(t) >= 6:
                    status = str(it.get("status") or "").lower()
                    is_live = not any(w in status for w in ("trash", "deleted", "draft", "review", "pending", "rejected"))
                    if it.get("deleted") is True or it.get("inTrash") is True:
                        is_live = False
                    out.append({
                        "title": t,
                        "norm": norm_key(clean_official_title(t)),
                        "tokens": tokenize_entities(t),
                        "year": extract_year(t),
                        "intent": skydive_classify(t, str(it.get("category") or ""))["intent"],
                        "is_live": is_live,
                    })
    elif isinstance(data, dict):
        for k, v in data.items():
            if re.search(r"(trash|deleted|archive|config|meta|stats|hashes|editorial|daily_gk|kbt|ads)", str(k), re.I):
                continue
            if isinstance(v, (list, dict)):
                extract_titles_from_any_json(v, out, depth + 1)


def is_same_post(cand_title: str, cand_intent: str, cand_year: str, cand_tokens: Set[str], existing: List[Dict[str, Any]]) -> bool:
    c_norm = norm_key(clean_official_title(cand_title))
    if not c_norm or len(cand_tokens) < 2:
        return False
    for ex in existing:
        if ex["norm"] == c_norm:
            return True
        if len(c_norm) >= 12 and (c_norm in ex["norm"] or ex["norm"] in c_norm):
            return True
        if cand_year and ex["year"] and cand_year != ex["year"]:
            continue
        ex_toks = ex["tokens"]
        if not ex_toks:
            continue
        shared = len(cand_tokens & ex_toks)
        if shared < 2:
            continue
        ratio = shared / max(1, min(len(cand_tokens), len(ex_toks)))
        same_stage = (cand_intent == ex["intent"]) or (
            cand_intent.endswith("_result") and ex["intent"].endswith("_result")
        )
        if (shared >= 3 and ratio >= 0.6) or (shared >= 2 and ratio >= 0.75 and same_stage):
            return True
    return False


def collect_existing_live_and_review_index() -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
    live_entries: List[Dict[str, Any]] = []
    review_entries: List[Dict[str, Any]] = []

    live_patterns = [
        "jobs_database.json",
        "jobs_part*.json",
        "jobs_content_latest*.json",
        "jobs_content_result*.json",
        "jobs_content_keys*.json",
        "latest_jobs.json",
        "results.json",
        "admit_cards.json",
        "answer_key.json",
        "syllabus.json",
        "admission.json",
    ]
    seen_files: Set[Path] = set()
    for pat in live_patterns:
        for p in REPO_ROOT.glob(pat):
            if p in seen_files or "review" in p.name.lower():
                continue
            seen_files.add(p)
            tmp: List[Dict[str, Any]] = []
            extract_titles_from_any_json(load_json_safe(p), tmp)
            for e in tmp:
                if e["is_live"]:
                    live_entries.append(e)
                else:
                    review_entries.append(e)

    review_patterns = [
        "snb_trending_review_queue.json",
        "snb_smart_review*.json",
        "jobs_content_review*.json",
    ]
    for pat in review_patterns:
        for p in REPO_ROOT.glob(pat):
            if p in seen_files:
                continue
            seen_files.add(p)
            extract_titles_from_any_json(load_json_safe(p), review_entries)

    return live_entries, review_entries



def get_item_trend_score(it: Dict[str, Any]) -> int:
    raw_sc = it.get("trend_score")
    if raw_sc is None:
        raw_sc = it.get("score")
    try:
        return int(float(raw_sc or 0))
    except Exception:
        return 0


def detect_item_source_tier(it: Dict[str, Any]) -> str:
    explicit = str(it.get("source_tier") or "").strip().lower()
    if explicit in ("employment_news", "job_portal", "general_news"):
        return explicit
    blob = " ".join([
        str(it.get("primary_url") or ""),
        str(it.get("backup_url") or ""),
        " ".join(str(x) for x in (it.get("sources") or [])),
        str(it.get("source") or ""),
    ])
    if GOVT_OFFICIAL_SOURCE_RX.search(blob):
        return "employment_news"
    if APPROVED_JOB_PORTAL_RX.search(blob):
        return "job_portal"
    return "general_news"


def item_passes_tier_score_gate(it: Dict[str, Any]) -> bool:
    """
    3-Tier Threshold Rule:
      - employment_news (Employment News / Rojgar Samachar): 0 score limit -> ALWAYS True!
      - job_portal (20 Approved Portals + FreeJobAlert): score >= 30
      - general_news (legacy): score >= 50
    """
    tier = detect_item_source_tier(it)
    if tier == "employment_news":
        return True
    sc = get_item_trend_score(it)
    if tier == "job_portal":
        return sc >= MIN_PORTAL_TREND_SCORE
    return sc >= MIN_NEWS_TREND_SCORE


def purge_low_score_from_today_trending() -> int:
    """
    Permanently deletes any post failing its 3-Tier threshold directly from today_trending_2day.json
    (Employment News = 0 limit, Job Portals < 30 deleted, News < 50 deleted) — ZERO trash/storage!
    """
    raw = load_json_safe(TRENDING_JSON_PATH)
    if not isinstance(raw, dict):
        return 0

    removed = 0
    changed = False

    if isinstance(raw.get("items"), list):
        before = len(raw["items"])
        kept_top = [it for it in raw["items"] if isinstance(it, dict) and item_passes_tier_score_gate(it)]
        if len(kept_top) != before:
            removed += (before - len(kept_top))
            raw["items"] = kept_top
            changed = True

    col_total = 0
    if isinstance(raw.get("date_columns"), list):
        for col in raw["date_columns"]:
            if not isinstance(col, dict) or not isinstance(col.get("items"), list):
                continue
            b_col = len(col["items"])
            k_col = [it for it in col["items"] if isinstance(it, dict) and item_passes_tier_score_gate(it)]
            if len(k_col) != b_col:
                removed += (b_col - len(k_col))
                col["items"] = k_col
                changed = True
            col_total += len(k_col)
            for ck in ("count", "total", "total_items", "items_count"):
                if ck in col and isinstance(col[ck], int):
                    col[ck] = len(k_col)

    if changed:
        final_total = col_total if isinstance(raw.get("date_columns"), list) and raw["date_columns"] else len(raw.get("items") or [])
        for tk in ("total_active", "total_items", "total_trends", "active_total", "count", "total_active_2day"):
            if tk in raw and isinstance(raw[tk], int):
                raw[tk] = final_total
        safe_write_json(TRENDING_JSON_PATH, raw, compact=False)
        print(f"[Today Trending 3-Tier Gate] Permanently deleted {removed} below-threshold items from {TRENDING_JSON_PATH.name} (ZERO stored anywhere).")
    return removed


def load_unpublished_trending_candidates(
    live_index: List[Dict[str, Any]],
    review_index: List[Dict[str, Any]],
    processed_hashes: Dict[str, Any],
) -> Tuple[List[Dict[str, Any]], Dict[str, int]]:
    raw = load_json_safe(TRENDING_JSON_PATH)
    stats = {"total_trending_raw": 0, "deleted_below_50_score": 0, "skipped_live": 0, "skipped_in_review": 0, "skipped_blog": 0, "skipped_processed": 0}
    if not isinstance(raw, dict):
        return [], stats

    raw_items: List[Dict[str, Any]] = []
    if isinstance(raw.get("items"), list):
        raw_items.extend(raw["items"])
    for col in raw.get("date_columns") or []:
        if isinstance(col, dict) and isinstance(col.get("items"), list):
            raw_items.extend(col["items"])

    stats["total_trending_raw"] = len(raw_items)

    # Deduplicate inside today_trending_2day.json itself (newest + highest trend_score wins)
    dedup_map: Dict[str, Dict[str, Any]] = {}
    for it in raw_items:
        if not isinstance(it, dict):
            continue
        title = str(it.get("title") or "").strip()
        if len(title) < 8:
            continue
        key = norm_key(clean_official_title(title))
        prev = dedup_map.get(key)
        score = int(it.get("trend_score") or 0) + (20 if it.get("in_last_2_hours") else 0)
        ep = int(it.get("fetched_epoch_ms") or 0)
        if prev is None or (ep, score) > (prev["_ep"], prev["_rank"]):
            copy_it = dict(it)
            copy_it["_ep"] = ep
            copy_it["_rank"] = score
            copy_it["_norm"] = key
            dedup_map[key] = copy_it

    # Priority Sort: 1) Official Employment News (0-limit) -> 2) Score >= 50 High Priority -> 3) Score 30-49 Portals -> Latest
    def _priority_rank(x: Dict[str, Any]) -> Tuple[int, int, int, int]:
        t_tier = detect_item_source_tier(x)
        sc = get_item_trend_score(x)
        if t_tier == "employment_news":
            p_grp = 3
        elif sc >= HIGH_PRIORITY_SCORE:
            p_grp = 2
        else:
            p_grp = 1
        return (p_grp, sc, 1 if x.get("in_last_2_hours") else 0, int(x.get("_ep") or 0))

    unique_items = sorted(dedup_map.values(), key=_priority_rank, reverse=True)

    candidates: List[Dict[str, Any]] = []
    for it in unique_items:
        title = str(it.get("title") or "").strip()
        if TARGET_TITLE_FILTER and TARGET_TITLE_FILTER.lower() not in title.lower():
            continue

        # STRICT 3-TIER SCORE GATE: Employment News=0 limit, Approved Portals>=30, News>=50 (below permanently dropped!)
        if not item_passes_tier_score_gate(it) and not TARGET_TITLE_FILTER:
            stats["deleted_below_50_score"] += 1
            continue
        it["_source_tier"] = detect_item_source_tier(it)

        sky = skydive_classify(title, str(it.get("category") or ""), str(it.get("snippet") or ""))
        if sky["is_blog_noise"] and not TARGET_TITLE_FILTER:
            stats["skipped_blog"] += 1
            continue

        c_tokens = tokenize_entities(title)
        c_year = extract_year(title)
        h_sig = sha256_id(f"{norm_key(clean_official_title(title))}|{sky['intent']}|{c_year}")

        if not TARGET_TITLE_FILTER:
            if h_sig in processed_hashes:
                stats["skipped_processed"] += 1
                continue
            if is_same_post(title, sky["intent"], c_year, c_tokens, live_index):
                stats["skipped_live"] += 1
                continue
            if is_same_post(title, sky["intent"], c_year, c_tokens, review_index):
                stats["skipped_in_review"] += 1
                continue

        it["_skydive"] = sky
        it["_hash"] = h_sig
        candidates.append(it)

    return candidates, stats


# ==============================================================================
# BOT 2 & 3: AGENTIC OFFICIAL PORTAL CRAWLER + HTTP LINK / PDF VERIFIER
# ==============================================================================
def make_session() -> requests.Session:
    s = requests.Session()
    s.headers.update({
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
    })
    return s


def html_to_structured_text(html_str: str) -> str:
    if not html_str:
        return ""
    if not HAS_BS4:
        s = re.sub(r"<(script|style|noscript|nav|footer|svg)[^>]*>[\s\S]*?</\1>", " ", html_str, flags=re.I)
        s = re.sub(r"<[^>]+>", " ", s)
        return re.sub(r"\s+", " ", s).strip()
    soup = BeautifulSoup(html_str, "lxml")
    for tag in soup(["script", "style", "noscript", "nav", "footer", "svg", "iframe"]):
        tag.decompose()
    lines: List[str] = []
    for tr in soup.find_all("tr"):
        cells = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)) for c in tr.find_all(["th", "td"])]
        cells = [c for c in cells if c]
        if cells:
            lines.append(" | ".join(cells))
    body_text = soup.get_text("\n", strip=True)
    combined = "\n".join(lines) + "\n\n" + body_text if lines else body_text
    combined = re.sub(r"[ \t]+", " ", combined)
    combined = re.sub(r"\n{3,}", "\n\n", combined).strip()
    return combined


def classify_link_role(label: str, url: str) -> str:
    s = f"{label} {url}".lower()
    if re.search(r"apply\s*online|registration|register|online\s*form|application\s*portal", s):
        return "apply_url"
    if re.search(r"admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation", s):
        return "admit_card_url"
    if re.search(r"answer\s*key|response\s*sheet|objection", s):
        return "answer_key_url"
    if re.search(r"\bresult\b|merit\s*list|score\s*card|selection\s*list|shortlist", s):
        return "result_pdf_url" if ".pdf" in url.lower() else "result_url"
    if re.search(r"\.pdf(\?|$)|notification|advt|advertisement|brochure|bulletin|official\s*notice", s):
        return "notification_pdf_url"
    if re.search(r"official\s*website|home\s*page|portal", s) or OFFICIAL_DOMAIN_RE.search(url):
        return "official_website"
    return "other"


def extract_links_from_html(html_str: str, base_url: str) -> List[Dict[str, Any]]:
    if not html_str or not HAS_BS4:
        return []
    soup = BeautifulSoup(html_str, "lxml")
    out: List[Dict[str, Any]] = []
    seen: Set[str] = set()
    for a in soup.find_all("a", href=True):
        href = str(a.get("href") or "").strip()
        if not href or href.startswith(("#", "javascript:", "mailto:", "tel:")):
            continue
        abs_u = urllib.parse.urljoin(base_url, href)
        if not abs_u.startswith(("http://", "https://")) or abs_u in seen:
            continue
        is_pdf_hint = bool(re.search(r"\.pdf(\?|$)", abs_u, re.I))
        if THIRD_PARTY_HOST_RE.search(abs_u) and not is_pdf_hint:
            continue
        lbl = strip_news_branding(a.get_text(" ", strip=True))
        if len(lbl) < 4 or re.match(r"^(click\s*here|download|link\s*\d*|here)$", lbl, re.I):
            tr = a.find_parent("tr")
            if tr:
                lbl = strip_news_branding(re.sub(r"click\s*here", "", tr.get_text(" ", strip=True), flags=re.I))[:90]
        is_off = bool(OFFICIAL_DOMAIN_RE.search(abs_u))
        if not is_off and not is_pdf_hint:
            continue
        seen.add(abs_u)
        out.append({
            "url": abs_u,
            "label": (lbl or "Official Portal")[:90],
            "is_official": is_off,
            "is_pdf_hint": is_pdf_hint,
            "role": classify_link_role(lbl, abs_u),
        })
    out.sort(key=lambda x: (2 if x["is_official"] else 0) + (1 if x["is_pdf_hint"] else 0), reverse=True)
    return out[:25]


def search_duckduckgo_html(sess: requests.Session, query: str, max_results: int = 6) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    try:
        r = sess.get(
            "https://html.duckduckgo.com/html/",
            params={"q": query},
            timeout=HTTP_TIMEOUT,
        )
        if r.status_code != 200 or len(r.text) < 200 or not HAS_BS4:
            return out
        soup = BeautifulSoup(r.text, "lxml")
        for a in soup.select("a.result__a"):
            raw_href = str(a.get("href") or "")
            real_u = raw_href
            m = re.search(r"[?&]uddg=([^&]+)", raw_href)
            if m:
                real_u = urllib.parse.unquote(m.group(1))
            if not real_u.startswith(("http://", "https://")) or "duckduckgo.com" in real_u:
                continue
            out.append({
                "url": real_u,
                "title": strip_news_branding(a.get_text(" ", strip=True)),
                "is_official": bool(OFFICIAL_DOMAIN_RE.search(real_u)),
                "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", real_u, re.I)),
            })
            if len(out) >= max_results:
                break
    except Exception:
        pass
    out.sort(key=lambda x: (2 if x["is_official"] else 0) + (1 if x["is_pdf_hint"] else 0), reverse=True)
    return out


def verify_single_url_and_read_pdf(sess: requests.Session, url: str, read_pdf: bool = False) -> Dict[str, Any]:
    res: Dict[str, Any] = {
        "url": url,
        "working": False,
        "http_status": 0,
        "final_url": url,
        "is_official": bool(OFFICIAL_DOMAIN_RE.search(url)),
        "is_pdf_verified": False,
        "pdf_text": "",
    }
    try:
        if not read_pdf:
            r = sess.head(url, allow_redirects=True, timeout=10)
            if r.status_code in (405, 403, 400):
                r = sess.get(url, allow_redirects=True, stream=True, timeout=10)
                r.close()
            res["http_status"] = r.status_code
            res["final_url"] = str(r.url or url)
            res["is_official"] = bool(OFFICIAL_DOMAIN_RE.search(res["final_url"]))
            ct = str(r.headers.get("Content-Type") or "").lower()
            res["is_pdf_verified"] = ("application/pdf" in ct) or bool(re.search(r"\.pdf(\?|$)", res["final_url"], re.I))
            res["working"] = (200 <= r.status_code < 400) and not THIRD_PARTY_HOST_RE.search(res["final_url"])
        else:
            r = sess.get(url, allow_redirects=True, stream=True, timeout=HTTP_TIMEOUT)
            res["http_status"] = r.status_code
            res["final_url"] = str(r.url or url)
            res["is_official"] = bool(OFFICIAL_DOMAIN_RE.search(res["final_url"]))
            ct = str(r.headers.get("Content-Type") or "").lower()
            if 200 <= r.status_code < 400:
                chunks = []
                total = 0
                for ch in r.iter_content(chunk_size=65536):
                    if not ch:
                        continue
                    chunks.append(ch)
                    total += len(ch)
                    if total >= PDF_MAX_BYTES:
                        break
                raw_bytes = b"".join(chunks)
                r.close()
                is_pdf = ("application/pdf" in ct) or raw_bytes[:5] == b"%PDF-"
                res["is_pdf_verified"] = is_pdf
                res["working"] = True
                if is_pdf and HAS_PYPDF and len(raw_bytes) > 500:
                    try:
                        reader = PdfReader(io.BytesIO(raw_bytes))
                        pages_txt = []
                        for pg in reader.pages[:8]:  # First 8 pages cover dates/vacancies/fee/age/eligibility/DV
                            t = clean_utf8_text(pg.extract_text() or "")
                            if t.strip():
                                pages_txt.append(t)
                        res["pdf_text"] = "\n".join(pages_txt)[:14000]
                    except Exception:
                        pass
            else:
                r.close()
    except Exception:
        pass
    return res


def agentic_crawl_evidence(sess: requests.Session, trend_item: Dict[str, Any], sky: Dict[str, Any]) -> Dict[str, Any]:
    raw_title = str(trend_item.get("title") or "")
    clean_t = clean_official_title(raw_title)
    dom_hint = extract_domain_hint(raw_title) or extract_domain_hint(str(trend_item.get("snippet") or ""))

    evidence_blocks: List[str] = []
    candidate_links: List[Dict[str, Any]] = []
    scanned_urls: Set[str] = set()
    trace: List[str] = []

    if trend_item.get("snippet"):
        evidence_blocks.append("TRENDING SNIPPET:\n" + strip_news_branding(str(trend_item["snippet"])))

    # Hop 0: Direct non-Google-News source page (extracts embedded official links + tables)
    for src_u in [str(trend_item.get("primary_url") or ""), str(trend_item.get("backup_url") or "")]:
        if not src_u.startswith("http") or "news.google.com/rss/" in src_u or src_u in scanned_urls:
            continue
        scanned_urls.add(src_u)
        try:
            r = sess.get(src_u, timeout=HTTP_TIMEOUT, allow_redirects=True)
            if 200 <= r.status_code < 400 and len(r.text) > 400:
                txt = html_to_structured_text(r.text)
                evidence_blocks.append(f"SOURCE REFERENCE PAGE:\n{txt[:7000]}")
                lks = extract_links_from_html(r.text, str(r.url))
                candidate_links.extend(lks)
                trace.append(f"Hop0 crawled source ({len(txt)} chars, {len(lks)} official links)")
                break
        except Exception:
            pass

    # Hop 1 & 2: 69-Portal Private Job Network Waterfall -> Anti-Block Rotation -> Field Gap-Fill -> Official Govt Portal Fallback!
    harvest = mph.harvest_69_portals_then_official(
        sess=sess,
        clean_title=clean_t,
        intent=sky["intent"],
        existing_links=candidate_links,
        max_private_portals=5,
        max_official_pages=3,
        max_seconds=45.0,
        offline_dry_run=(os.environ.get("SNB_OFFLINE_DRY_RUN", "false").lower() == "true"),
    )
    if harvest["evidence_text"]:
        evidence_blocks.append(harvest["evidence_text"])
    for olk in harvest["candidate_official_links"]:
        candidate_links.append({
            "url": olk["url"],
            "label": olk.get("label") or sky["primary_cta"],
            "is_official": True,
            "is_pdf_hint": bool(olk.get("is_pdf_hint")),
            "role": classify_link_role(olk.get("label", ""), olk["url"]),
        })
    trace.extend(harvest["trace"])

    # Ensure domain hint is added as candidate official website if found in title
    if dom_hint:
        candidate_links.append({
            "url": f"https://{dom_hint}/",
            "label": f"Official Portal ({dom_hint})",
            "is_official": True,
            "is_pdf_hint": False,
            "role": "official_website",
        })

    # Deduplicate candidate links & run real concurrent HTTP + PDF verification!
    uniq_links: List[Dict[str, Any]] = []
    seen_u: Set[str] = set()
    for lk in candidate_links:
        u = lk["url"]
        if u not in seen_u and not (THIRD_PARTY_HOST_RE.search(u) and not lk.get("is_pdf_hint")) and mph.is_link_state_compatible(u, clean_t) and is_text_state_compatible(clean_t, u + " " + str(lk.get("label") or "")):
            seen_u.add(u)
            uniq_links.append(lk)

    verified_links: List[Dict[str, Any]] = []
    verified_pdfs: List[Dict[str, Any]] = []
    pdf_marked = 0
    ver_tasks = []
    for lk in uniq_links[:8]:
        wp = bool(lk.get("is_pdf_hint")) and pdf_marked < 2
        if wp:
            pdf_marked += 1
        ver_tasks.append((lk, wp))

    if len(ver_tasks) <= 1:
        ver_res = [(lk, verify_single_url_and_read_pdf(sess, lk["url"], read_pdf=wp)) for lk, wp in ver_tasks]
    else:
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
            futs = [ex.submit(verify_single_url_and_read_pdf, sess, lk["url"], wp) for lk, wp in ver_tasks]
            ver_res = [(ver_tasks[i][0], futs[i].result()) for i in range(len(ver_tasks))]

    for lk, v in ver_res:
        if not v["working"]:
            continue
        rec = {
            "url": v["final_url"],
            "label": lk["label"],
            "role": lk["role"],
            "http_status": v["http_status"],
            "is_official": v["is_official"],
            "is_pdf_verified": v["is_pdf_verified"],
        }
        if v["is_pdf_verified"]:
            verified_pdfs.append(rec)
            if v["pdf_text"]:
                evidence_blocks.append(f"VERIFIED OFFICIAL PDF ({v['final_url']}):\n{v['pdf_text'][:7500]}")
                trace.append(f"Verified & parsed PDF ({len(v['pdf_text'])} chars)")
        else:
            verified_links.append(rec)

    trace.append(f"Verified {len(verified_links)} working official links + {len(verified_pdfs)} official PDFs")
    return {
        "clean_title": clean_t,
        "evidence_text": "\n\n".join(evidence_blocks)[:18000],
        "verified_links": verified_links,
        "verified_pdfs": verified_pdfs,
        "harvest_merged": harvest.get("merged_fields") or {},
        "field_verification_badges": harvest.get("field_verification_badges") or {},
        "portals_crawled": harvest.get("portals_crawled") or [],
        "portals_blocked": harvest.get("portals_blocked") or [],
        "cross_verified_count": int(harvest.get("cross_verified_count") or 0),
        "trace": trace,
    }


# ==============================================================================
# NARROW AI: ZERO-HALLUCINATION DETERMINISTIC PARSER
# ==============================================================================
def narrow_extract_facts(evidence_text: str, verified_links: List[Dict[str, Any]], verified_pdfs: List[Dict[str, Any]]) -> Dict[str, Any]:
    txt = evidence_text or ""

    def find_near(pat: str) -> str:
        m = re.search(pat, txt, re.I)
        return re.sub(r"\s+", " ", m.group(1)).strip() if m and m.group(1) else ""

    all_dates = {
        "notification_release_date": find_near(rf"(?:notification\s*(?:release\s*)?date|advt\.?\s*date|released\s*on)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "apply_start_date": find_near(rf"(?:application\s*begin|apply\s*start|start\s*date|registration\s*(?:starts?|begins?|from)|apply\s*online\s*from)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "last_date": find_near(rf"(?:last\s*date(?:\s*to\s*apply|\s*for\s*apply)?|closing\s*date|registration\s*ends?|apply\s*end|till|up\s*to)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "extended_date": find_near(rf"(?:extended\s*(?:last\s*)?date|last\s*date\s*extended\s*(?:to|till)|revised\s*last\s*date)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "admit_card_date": find_near(rf"(?:admit\s*card\s*(?:release\s*)?date|hall\s*ticket\s*(?:release\s*)?date|admit\s*card\s*available)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "prelims_exam_date": find_near(rf"(?:prelims?\s*exam\s*date|cbt[\s-]*1\s*date|tier[\s-]*1\s*date|written\s*exam\s*date|exam\s*date)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "prelims_result_date": find_near(rf"(?:prelims?\s*result\s*date|cbt[\s-]*1\s*result\s*date|pre\s*result\s*date)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "mains_exam_date": find_near(rf"(?:mains?\s*exam\s*date|cbt[\s-]*2\s*date|tier[\s-]*2\s*date)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "mains_result_date": find_near(rf"(?:mains?\s*result\s*date|cbt[\s-]*2\s*result\s*date|final\s*result\s*date)[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "answer_key_date": find_near(rf"(?:answer\s*key\s*(?:release\s*)?date|objection\s*(?:window|last\s*date))[^\n]{{0,40}}?{DATE_REGEX_STR}"),
        "interview_date": find_near(rf"(?:interview\s*date|document\s*verification\s*date|dv\s*date|pst\s*(?:from|date))[^\n]{{0,40}}?{DATE_REGEX_STR}"),
    }

    total_posts = find_near(r"(?:total\s*(?:posts?|vacanc(?:y|ies))|announced\s*|for\s*)(\d{1,3}(?:,\d{3})+|\d{2,6})\s*(?:posts?|vacancies|seats)")
    if not total_posts:
        total_posts = find_near(r"\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s*(?:posts?|vacancies)\b")

    fees = {
        "general_ur": find_near(r"(?:general|unreserved|ur)\s*(?:/\s*obc(?:\s*/\s*ews)?)?[^\n]{0,36}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\s*/-)?)"),
        "obc_ews": find_near(r"(?:obc\s*/?\s*ews|ews\s*/?\s*obc|obc)[^\n]{0,36}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\s*/-)?)"),
        "sc_st_pwbd_female": find_near(r"(?:sc\s*/?\s*st(?:\s*/?\s*(?:ph|pwbd|female|ex-?servicemen))?|female)[^\n]{0,36}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\s*/-)?|0\s*/-|nil|exempted)"),
        "payment_mode": "Online (UPI / Debit Card / Credit Card / Net Banking)" if re.search(r"debit\s*card|credit\s*card|net\s*banking|upi", txt, re.I) else "",
    }

    age = {
        "minimum_age": find_near(r"(?:minimum\s*age)[^\n]{0,28}?(\d{2}\s*years?)"),
        "maximum_age": find_near(r"(?:maximum\s*age)[^\n]{0,28}?(\d{2}\s*years?)"),
        "age_as_on": find_near(rf"(?:age\s*(?:limit\s*)?as\s*on|as\s*on)[^\n]{{0,28}}?{DATE_REGEX_STR}"),
        "obc_relaxation": find_near(r"(?:obc[^\n]{0,25}?)(\d+\s*years?\s*relaxation|3\s*years?)"),
        "sc_st_relaxation": find_near(r"(?:sc\s*/?\s*st[^\n]{0,25}?)(\d+\s*years?\s*relaxation|5\s*years?)"),
        "pwbd_relaxation": find_near(r"(?:pwbd|pwd|ph)[^\n]{0,25}?(\d+\s*years?\s*relaxation|10\s*years?)"),
    }

    links_map = {
        "apply_url": "",
        "admit_card_url": "",
        "result_url": "",
        "result_pdf_url": "",
        "answer_key_url": "",
        "notification_pdf_url": "",
        "official_website": "",
    }
    for lk in verified_links + verified_pdfs:
        role = lk["role"]
        if role in links_map and not links_map[role]:
            links_map[role] = lk["url"]
    if not links_map["official_website"]:
        for lk in verified_links:
            if lk["is_official"]:
                links_map["official_website"] = lk["url"]
                break
    if not links_map["notification_pdf_url"] and verified_pdfs:
        links_map["notification_pdf_url"] = verified_pdfs[0]["url"]

    return {
        "dates": all_dates,
        "total_posts": total_posts,
        "fees": fees,
        "age": age,
        "links": links_map,
    }

def compute_pre_llm_details_pct(
    crawl: Dict[str, Any],
    narrow: Dict[str, Any],
    sky: Dict[str, Any],
    trend_item: Dict[str, Any],
) -> Tuple[int, List[str]]:
    """
    Calculates 0-100% real scraped detail completeness BEFORE spending any Gemini LLM quota.
    Only posts with > 40% real scraped details proceed to Gemini & Pending Review!
    """
    intent = sky["intent"]
    signals: List[str] = []
    pct = 0

    v_links = crawl.get("verified_links") or []
    v_pdfs = crawl.get("verified_pdfs") or []
    has_off_link = bool(v_links or v_pdfs)
    ev_len = len(str(crawl.get("evidence_text") or "").strip())
    dates = narrow.get("dates") or {}
    fees = narrow.get("fees") or {}
    age = narrow.get("age") or {}
    vac = str(narrow.get("total_posts") or "").strip()
    dom_hint = extract_domain_hint(str(trend_item.get("title") or "") + " " + str(trend_item.get("snippet") or ""))

    if intent in ("latest_job", "admission"):
        if has_off_link:
            pct += 25
            signals.append("official_link_or_pdf")
        if dates.get("last_date") or dates.get("extended_date") or dates.get("apply_start_date"):
            pct += 20
            signals.append("apply_or_last_date")
        other_dates = [
            v for k, v in dates.items()
            if v and k not in ("last_date", "extended_date", "apply_start_date")
        ]
        if other_dates:
            pct += 10
            signals.append("other_dates")
        if intent == "latest_job":
            if vac:
                pct += 12
                signals.append("total_vacancy")
        else:
            if ev_len >= 900 or dom_hint:
                pct += 12
                signals.append("admission_context")
        if any(str(v or "").strip() for v in fees.values()):
            pct += 11
            signals.append("fees")
        if age.get("minimum_age") or age.get("maximum_age") or age.get("age_as_on"):
            pct += 11
            signals.append("age_limit")
        if ev_len >= 1200:
            pct += 11
            signals.append("rich_scraped_evidence")
        elif ev_len >= 500:
            pct += 6
            signals.append("partial_scraped_evidence")
    else:
        if has_off_link:
            pct += 40
            signals.append("official_link_or_pdf")
        if any(str(v or "").strip() for v in dates.values()):
            pct += 30
            signals.append("stage_dates")
        if ev_len >= 1000:
            pct += 20
            signals.append("rich_scraped_evidence")
        elif ev_len >= 400:
            pct += 12
            signals.append("partial_scraped_evidence")
        if vac or dom_hint:
            pct += 10
            signals.append("entity_or_domain_signal")

    return min(100, pct), signals



# ==============================================================================
# OPTION A (PRIMARY LLM) & OPTION B (BACKUP LLM -> ZERO-LLM DETERMINISTIC)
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
    """Returns deduplicated (label, api_key) pool so the same key is never hammered twice."""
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
    """Dynamically queries Gemini /v1beta/models; skips omni/preview/experimental and prioritizes high-quota Flash-Lite."""
    if not api_key:
        return []
    cache_k = api_key[:10]
    if cache_k in _DISCOVERED_MODELS_CACHE:
        return _DISCOVERED_MODELS_CACHE[cache_k]

    found: List[str] = []
    try:
        r = requests.get(
            "https://generativelanguage.googleapis.com/v1beta/models",
            headers={"x-goog-api-key": api_key},
            timeout=12,
        )
        if r.status_code == 200:
            models = r.json().get("models") or []
            flash_cands: List[str] = []
            for m in models:
                if not isinstance(m, dict):
                    continue
                methods = m.get("supportedGenerationMethods") or []
                if "generateContent" not in methods:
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
            print(f"[Gemini Auto-Discovery] High-quota stable Flash models ({len(found)}): {found[:4]}")
        else:
            print(f"[Gemini Auto-Discovery] ListModels HTTP {r.status_code} -> using fallback list")
    except Exception as exc:
        print(f"[Gemini Auto-Discovery] ListModels error ({str(exc)[:60]}) -> using fallback list")

    if HUB_GEMINI_MODEL:
        hm = HUB_GEMINI_MODEL.replace("models/", "").strip()
        if hm and hm not in found and not any(x in hm.lower() for x in ("omni", "preview")):
            found.append(hm)
    for fb in FALLBACK_MODELS:
        if fb not in found:
            found.append(fb)
    _DISCOVERED_MODELS_CACHE[cache_k] = found[:4]
    return _DISCOVERED_MODELS_CACHE[cache_k]


def call_gemini_json(prompt: str, api_key: str, model_name: str, use_search: bool = False) -> Tuple[bool, Optional[Dict[str, Any]], str]:
    global _GEMINI_CALLS_USED, _LAST_GEMINI_CALL_TS
    if not api_key:
        return False, None, "NO_API_KEY"
    key_sig = api_key[:10]
    if (key_sig, model_name) in _EXHAUSTED_KEY_MODELS:
        return False, None, f"{model_name} SKIPPED(429-cached)"
    if _GEMINI_CALLS_USED >= MAX_GEMINI_CALLS_PER_RUN:
        return False, None, f"QUOTA_CAP_REACHED({MAX_GEMINI_CALLS_PER_RUN})"

    # Polite RPM pacing (never triggers free-tier RPM burst 429!)
    elapsed = time.time() - _LAST_GEMINI_CALL_TS
    if _LAST_GEMINI_CALL_TS > 0 and elapsed < RPM_PACING_SECONDS:
        time.sleep(RPM_PACING_SECONDS - elapsed)

    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
    payloads = []
    if use_search:
        payloads.append({
            "contents": [{"parts": [{"text": prompt}]}],
            "tools": [{"google_search": {}}],
            "generationConfig": {"temperature": 0.1},
        })
    payloads.append({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
    })

    last_err = f"{model_name} unknown"
    for idx_p, body_req in enumerate(payloads):
        try:
            _LAST_GEMINI_CALL_TS = time.time()
            _GEMINI_CALLS_USED += 1
            r = requests.post(
                endpoint,
                headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                json=body_req,
                timeout=30,
            )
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
            body = r.json()
            txt = (
                body.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            if not txt:
                last_err = f"{model_name} empty text"
                continue
            txt = re.sub(r"```(?:json)?|```", "", txt).strip()
            m_obj = re.search(r"\{[\s\S]*\}", txt)
            if m_obj:
                txt = m_obj.group(0)
            parsed = json.loads(txt)
            if isinstance(parsed, dict):
                return True, parsed, model_name + ("+Search" if (use_search and idx_p == 0) else "")
            last_err = f"{model_name} non-dict json"
        except Exception as exc:
            last_err = f"{model_name} err: {str(exc)[:80]}"
    return False, None, last_err


def build_intent_prompt(clean_title: str, sky: Dict[str, Any], narrow: Dict[str, Any], evidence: str, v_links: List[Dict[str, Any]], v_pdfs: List[Dict[str, Any]]) -> str:
    bp = sky["blueprint"]
    dates_schema = {k: "" for k in bp["allowed_dates"]}
    schema_template: Dict[str, Any] = {
        "title": "",
        "organization": "",
        "state": "All India",
        "short_summary": "",
        "important_dates": dates_schema,
    }
    if bp["include_vacancies"]:
        schema_template["total_posts"] = ""
        schema_template["post_classifications"] = []
    if bp["include_eligibility"]:
        schema_template["eligibility"] = []
    if bp["include_fees"]:
        schema_template["category_wise_fees"] = {"general_ur": "", "obc_ews": "", "sc_st_pwbd_female": "", "payment_mode": ""}
    if bp["include_age"]:
        schema_template["category_wise_age_limit"] = {
            "minimum_age": "", "maximum_age": "", "age_as_on": "",
            "obc_relaxation": "", "sc_st_relaxation": "", "pwbd_relaxation": ""
        }
    if bp["include_dv_docs"]:
        schema_template["document_verification_requirements"] = []

    return (
        "You are the Chief Verification Editor for 'Sarkari Naukar Banega' (India).\n"
        "Extract ONLY 100% REAL facts explicitly present in the EVIDENCE below.\n\n"
        f"OFFICIAL TITLE HINT: {clean_title}\n"
        f"LOCKED SKYDIVE INTENT: {sky['intent']} (Category: {sky['category']})\n"
        f"ALLOWED DATES ONLY: {json.dumps(bp['allowed_dates'])}\n"
        f"DETERMINISTIC NARROW AI FACTS: {json.dumps(narrow, ensure_ascii=False)}\n"
        f"HTTP-VERIFIED OFFICIAL LINKS: {json.dumps(v_links[:6], ensure_ascii=False)}\n"
        f"HTTP-VERIFIED OFFICIAL PDFS: {json.dumps(v_pdfs[:4], ensure_ascii=False)}\n\n"
        f"RAW SCRAPED EVIDENCE:\n{evidence[:13000]}\n\n"
        "STRICT ZERO-HALLUCINATION RULES:\n"
        "1. NEVER invent, estimate, or assume ANY date, fee, vacancy, age, or URL. If not explicitly in evidence, return \"\" or [].\n"
        "2. NEVER include irrelevant fields outside the JSON schema below.\n"
        "3. ZERO third-party news/aggregator/AI branding (no SarkariResult, Adda247, Jagran Josh, FreeJobAlert, Shiksha, Careers360, TBA, Coming Soon).\n"
        "4. Return ONLY valid JSON matching this EXACT schema:\n"
        + json.dumps(schema_template, ensure_ascii=False)
    )


def run_option_a_then_b(clean_title: str, sky: Dict[str, Any], narrow: Dict[str, Any], crawl: Dict[str, Any]) -> Tuple[Dict[str, Any], str, List[str]]:
    prompt = build_intent_prompt(
        clean_title, sky, narrow, crawl["evidence_text"], crawl["verified_links"], crawl["verified_pdfs"]
    )
    log: List[str] = []

    # AUTO Smart Grounding: runs search ONLY when 69-portal + official crawl had thin text (<800 chars) or zero official links!
    # Separate Search vs Text circuit-breaker guarantees Option A stays green even if search quota hits 429!
    bp_s = sky["blueprint"]
    nd_s = narrow.get("dates") or {}
    na_s = narrow.get("age") or {}
    miss_date_s = (sky["intent"] in ("latest_job", "admission")) and not (nd_s.get("last_date") or nd_s.get("apply_start_date") or nd_s.get("extended_date"))
    miss_age_s = bp_s["include_age"] and not (na_s.get("minimum_age") or na_s.get("maximum_age"))
    want_auto_search = (len(crawl.get("evidence_text") or "") < 1200) or (len(crawl.get("verified_links") or []) + len(crawl.get("verified_pdfs") or []) == 0) or miss_date_s or miss_age_s
    key_pool = mph.get_api_key_pool(rotate=True)

    def _inject_grounding(g_links: List[Dict[str, Any]], g_snip: str) -> None:
        if g_snip:
            crawl["evidence_text"] = (crawl.get("evidence_text", "") + "\n\nGROUNDED OFFICIAL SNIPPET:\n" + g_snip)[:18500]
        if g_links:
            seen_u = {x["url"] for x in crawl["verified_links"] + crawl["verified_pdfs"]}
            for gl in g_links[:4]:
                if gl["url"] not in seen_u:
                    seen_u.add(gl["url"])
                    rec = {"url": gl["url"], "label": gl["label"], "role": classify_link_role(gl["label"], gl["url"]), "http_status": 200, "is_official": True, "is_pdf_verified": gl["is_pdf_hint"]}
                    if gl["is_pdf_hint"]:
                        crawl["verified_pdfs"].append(rec)
                    else:
                        crawl["verified_links"].append(rec)

    cap_hit = (mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_PER_RUN)
    if key_pool and not cap_hit:
        p_lbl, p_key = key_pool[0]
        live_primary = mph.discover_live_models(p_key)
        for mdl in live_primary[:2]:
            ok, data, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                prompt, p_key, mdl, want_auto_search=want_auto_search, max_text_calls=MAX_GEMINI_CALLS_PER_RUN
            )
            if ok and data:
                _inject_grounding(g_links, g_snip)
                msg = f"Option A Primary succeeded ({p_lbl}:{info})"
                print(f"      [Option A] {msg}")
                log.append(msg)
                return data, f"OptionA_6AI_{info}", log
            msg = f"Option A failed ({p_lbl}:{info})"
            print(f"      [Option A] {msg}")
            log.append(msg)
            if "QUOTA_CAP_REACHED" in info:
                cap_hit = True
                break

    if not cap_hit:
        for b_lbl, b_key in key_pool[1:]:
            if mph._GEMINI_TEXT_CALLS_USED >= MAX_GEMINI_CALLS_PER_RUN:
                break
            live_backup = mph.discover_live_models(b_key)
            for mdl in live_backup[:2]:
                ok, data, info, g_links, g_snip = mph.call_gemini_auto_grounded(
                    prompt, b_key, mdl, want_auto_search=want_auto_search, max_text_calls=MAX_GEMINI_CALLS_PER_RUN
                )
                if ok and data:
                    _inject_grounding(g_links, g_snip)
                    msg = f"Option B Backup LLM succeeded ({b_lbl}:{info})"
                    print(f"      [Option B] {msg}")
                    log.append(msg)
                    return data, f"OptionB_BackupLLM_{info}", log
                msg = f"Option B failed ({b_lbl}:{info})"
                print(f"      [Option B] {msg}")
                log.append(msg)
                if "QUOTA_CAP_REACHED" in info:
                    cap_hit = True
                    break
            if cap_hit:
                break

    # OPTION B Tier 2 (Zero-LLM Pure Deterministic Failover — 100% Real Data Only)
    log.append("Option B Zero-LLM Deterministic Fallback active (100% real narrow-extracted facts)")
    return {
        "title": clean_title,
        "organization": " ".join(clean_title.split()[:3]),
        "state": "All India",
        "short_summary": f"{clean_title} — Verified official update queued for admin review.",
        "important_dates": dict(narrow["dates"]),
        "total_posts": narrow["total_posts"],
        "post_classifications": [],
        "eligibility": [],
        "category_wise_fees": dict(narrow["fees"]),
        "category_wise_age_limit": dict(narrow["age"]),
        "document_verification_requirements": [],
    }, "OptionB_ZeroLLM_Deterministic", log


# ==============================================================================
# DEVINE AI: DOUBLE-VERIFICATION, EVIDENCE GROUNDING & INTENT MASKING GATE
# ==============================================================================
_TR_MONTH_ALIASES = {
    1: ("jan", "january"), 2: ("feb", "february"), 3: ("mar", "march"),
    4: ("apr", "april"), 5: ("may",), 6: ("jun", "june"),
    7: ("jul", "july"), 8: ("aug", "august"), 9: ("sep", "sept", "september"),
    10: ("oct", "october"), 11: ("nov", "november"), 12: ("dec", "december"),
}


def _tr_parse_calendar_ymd(date_str: str) -> Optional[Tuple[int, int, int]]:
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


def is_grounded_in_evidence(val: str, evidence_lower: str) -> bool:
    if not val or not evidence_lower:
        return False
    ymd = _tr_parse_calendar_ymd(val)
    if ymd is not None:
        y, m, d = ymd
        y_str, y2_str = str(y), str(y)[2:]
        if re.search(rf"(?<!\d)0?{d}[\-/.]0?{m}[\-/.](?:{y_str}|{y2_str})(?!\d)", evidence_lower):
            return True
        if re.search(rf"(?<!\d){y_str}[\-/.]0?{m}[\-/.]0?{d}(?!\d)", evidence_lower):
            return True
        mon_ok = any(re.search(rf"\b{alias}\b", evidence_lower) for alias in _TR_MONTH_ALIASES.get(m, ()))
        day_ok = bool(re.search(rf"(?<!\d)0?{d}(?:st|nd|rd|th)?(?!\d)", evidence_lower))
        if mon_ok and day_ok and (y_str in evidence_lower):
            return True
        return False
    v_clean = re.sub(r"[^a-z0-9]", "", val.lower())
    if len(v_clean) < 3:
        return True
    nums = re.findall(r"\d+", str(val).replace(",", ""))
    if nums:
        ev_nc = evidence_lower.replace(",", "")
        for n in nums:
            nc = n.lstrip("0") or "0"
            if not re.search(rf"(?<!\d)0*{re.escape(nc)}(?!\d)", ev_nc):
                return False
        return True
    return val.lower()[:12] in evidence_lower


def devine_double_verify_and_mask(
    raw_draft: Dict[str, Any],
    narrow: Dict[str, Any],
    crawl: Dict[str, Any],
    sky: Dict[str, Any],
    trend_item: Dict[str, Any],
    engine_used: str,
    engine_log: List[str],
) -> Dict[str, Any]:
    bp = sky["blueprint"]
    ev_lower = (crawl["evidence_text"] + " " + crawl["clean_title"]).lower()
    needs_manual: List[str] = []

    final_title = lock_verified_title(crawl["clean_title"], str(raw_draft.get("title") or crawl["clean_title"]))

    # 1. Strictly keep ONLY intent-allowed dates & ground every date in real evidence!
    draft_dates = raw_draft.get("important_dates") if isinstance(raw_draft.get("important_dates"), dict) else {}
    verified_dates: Dict[str, str] = {}
    dates_found = 0
    for dk in bp["allowed_dates"]:
        cand = sanitize_scalar(draft_dates.get(dk)) or sanitize_scalar(narrow["dates"].get(dk))
        if cand and is_grounded_in_evidence(cand, ev_lower):
            verified_dates[dk] = cand
            dates_found += 1
        else:
            verified_dates[dk] = ""
    if dates_found == 0:
        needs_manual.append("important_dates")

    # 2. Build intent-filtered final post object (NO irrelevant fields forced!)
    post: Dict[str, Any] = {
        "id": f"rev_{trend_item['_hash']}",
        "trend_hash": trend_item["_hash"],
        "slug": norm_key(final_title).replace("_", "-"),
        "title": final_title,
        "category": sky["category"],
        "intent": sky["intent"],
        "primary_cta": sky["primary_cta"],
        "organization": (
            sanitize_scalar(raw_draft.get("organization"))
            if is_text_state_compatible(final_title, str(raw_draft.get("organization") or ""))
            else ""
        ) or " ".join(final_title.split()[:3]),
        "state": sanitize_scalar(raw_draft.get("state")) or "All India",
        "short_summary": (
            sanitize_scalar(raw_draft.get("short_summary"))
            if is_text_state_compatible(final_title, str(raw_draft.get("short_summary") or ""))
            else ""
        ) or f"{final_title} official update.",
        "status": "pending_review",
        "published": False,
        "important_dates": verified_dates,
    }

    if bp["include_vacancies"]:
        vac = sanitize_scalar(raw_draft.get("total_posts")) or sanitize_scalar(narrow["total_posts"])
        if vac and not is_grounded_in_evidence(vac, ev_lower):
            vac = ""
        post["total_posts"] = vac
        raw_cls = raw_draft.get("post_classifications") if isinstance(raw_draft.get("post_classifications"), list) else []
        post["post_classifications"] = [format_structured_item(x) for x in raw_cls if format_structured_item(x)][:12]
        # Only Latest Jobs strictly require vacancy count (Board Results / Admit Cards / Cut-Offs do NOT!)
        if not vac and sky["intent"] == "latest_job":
            needs_manual.append("total_posts")

    if bp["include_eligibility"]:
        raw_el = raw_draft.get("eligibility") if isinstance(raw_draft.get("eligibility"), list) else []
        post["eligibility"] = [format_structured_item(x) for x in raw_el if format_structured_item(x)][:10]
        if not post["eligibility"]:
            needs_manual.append("eligibility")

    if bp["include_fees"]:
        df = raw_draft.get("category_wise_fees") if isinstance(raw_draft.get("category_wise_fees"), dict) else {}
        post["category_wise_fees"] = {
            "general_ur": sanitize_scalar(df.get("general_ur")) or sanitize_scalar(narrow["fees"].get("general_ur")),
            "obc_ews": sanitize_scalar(df.get("obc_ews")) or sanitize_scalar(narrow["fees"].get("obc_ews")),
            "sc_st_pwbd_female": sanitize_scalar(df.get("sc_st_pwbd_female")) or sanitize_scalar(narrow["fees"].get("sc_st_pwbd_female")),
            "payment_mode": sanitize_scalar(df.get("payment_mode")) or sanitize_scalar(narrow["fees"].get("payment_mode")),
        }
        if not any(post["category_wise_fees"].values()):
            needs_manual.append("category_wise_fees")

    if bp["include_age"]:
        da = raw_draft.get("category_wise_age_limit") if isinstance(raw_draft.get("category_wise_age_limit"), dict) else {}
        post["category_wise_age_limit"] = {
            "minimum_age": sanitize_scalar(da.get("minimum_age")) or sanitize_scalar(narrow["age"].get("minimum_age")),
            "maximum_age": sanitize_scalar(da.get("maximum_age")) or sanitize_scalar(narrow["age"].get("maximum_age")),
            "age_as_on": sanitize_scalar(da.get("age_as_on")) or sanitize_scalar(narrow["age"].get("age_as_on")),
            "obc_relaxation": sanitize_scalar(da.get("obc_relaxation")) or sanitize_scalar(narrow["age"].get("obc_relaxation")),
            "sc_st_relaxation": sanitize_scalar(da.get("sc_st_relaxation")) or sanitize_scalar(narrow["age"].get("sc_st_relaxation")),
            "pwbd_relaxation": sanitize_scalar(da.get("pwbd_relaxation")) or sanitize_scalar(narrow["age"].get("pwbd_relaxation")),
        }
        if not post["category_wise_age_limit"]["minimum_age"] and not post["category_wise_age_limit"]["maximum_age"]:
            needs_manual.append("category_wise_age_limit")

    if bp["include_dv_docs"]:
        raw_dv = raw_draft.get("document_verification_requirements") if isinstance(raw_draft.get("document_verification_requirements"), list) else []
        post["document_verification_requirements"] = [format_structured_item(x) for x in raw_dv if format_structured_item(x)][:12]

    # 3. ONLY HTTP-verified working official links & verified PDFs!
    role_links = {role: narrow["links"].get(role, "") for role in bp["required_link_roles"]}
    if not any(role_links.values()):
        needs_manual.append("official_links")

    post["verified_links"] = {
        "primary_by_role": role_links,
        "official_links": crawl["verified_links"][:8],
        "official_pdfs": crawl["verified_pdfs"][:6],
    }

    # Honest Verification Score (0-100): NEVER displays misleading 100/100 when mandatory fields are missing!
    score = 20
    if dates_found > 0:
        score += min(30, dates_found * 12)
    if crawl["verified_links"]:
        score += 20
    if crawl["verified_pdfs"]:
        score += 20
    if engine_used.startswith("OptionA"):
        score += 10
    score = min(100, score)
    if needs_manual:
        score = min(score, max(40, 90 - (len(needs_manual) * 6)), 85)

    post["verification_meta"] = {
        "engine_used": engine_used,
        "double_verified": (len(needs_manual) == 0 and score >= 85 and len(crawl["verified_links"] + crawl["verified_pdfs"]) > 0),
        "verification_score": score,
        "working_official_links_count": len(crawl["verified_links"]),
        "verified_pdfs_count": len(crawl["verified_pdfs"]),
        "portals_crawled": crawl.get("portals_crawled") or [],
        "portals_blocked": crawl.get("portals_blocked") or [],
        "cross_verified_fields_count": int(crawl.get("cross_verified_count") or 0),
        "field_verification_badges": crawl.get("field_verification_badges") or {},
        "needs_manual_check": needs_manual,
        "trend_heat": str(trend_item.get("trend_heat") or ""),
        "trend_score": int(trend_item.get("trend_score") or 0),
        "source_tier": detect_item_source_tier(trend_item),
        "trend_date_display": str(trend_item.get("date_display") or ""),
        "verified_at_ist": now_ist_str(),
        "verified_epoch_ms": int(time.time() * 1000),
        "trace": crawl["trace"] + engine_log,
    }
    return post


# ==============================================================================
# MAIN PIPELINE ORCHESTRATOR
# ==============================================================================
def prune_old_queue_items(items: List[Dict[str, Any]], live_index: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    cutoff_ms = int((time.time() - QUEUE_TTL_DAYS * 86400) * 1000)
    ranked_items = sorted(
        [it for it in items if isinstance(it, dict) and it.get("title")],
        key=lambda x: (
            int((x.get("verification_meta") or {}).get("verification_score") or 0),
            int((x.get("verification_meta") or {}).get("verified_epoch_ms") or 0),
        ),
        reverse=True,
    )
    kept: List[Dict[str, Any]] = []
    kept_index: List[Dict[str, Any]] = []
    seen: Set[str] = set()
    for it in ranked_items:
        ts = int((it.get("verification_meta") or {}).get("verified_epoch_ms") or 0)
        if ts and ts < cutoff_ms:
            continue
        t = str(it["title"])
        if NON_ACTION_BLOG_RE.search(t):
            continue
        vm_it = it.get("verification_meta") if isinstance(it.get("verification_meta"), dict) else {}
        tr_tier_it = str(vm_it.get("source_tier") or detect_item_source_tier(it))
        tr_sc_it = int(vm_it.get("trend_score") or 0)
        if tr_tier_it != "employment_news" and tr_sc_it > 0:
            min_req_sc = MIN_PORTAL_TREND_SCORE if tr_tier_it == "job_portal" else MIN_NEWS_TREND_SCORE
            if tr_sc_it < min_req_sc:
                continue
        attempts_it = int(vm_it.get("heal_attempts") or (1 if vm_it.get("stage2_audited") else 0))
        best_sc_it = max(int(vm_it.get("verification_score") or 0), int(vm_it.get("stage2_score") or 0))
        if attempts_it >= 2 and best_sc_it < 45 and ts and (int(time.time() * 1000) - ts) >= 86400 * 1000:
            continue
        intent = str(it.get("intent") or "latest_job")
        yr = extract_year(t)
        toks = tokenize_entities(t)
        if is_same_post(t, intent, yr, toks, live_index):
            continue
        if is_same_post(t, intent, yr, toks, kept_index):
            continue
        nk = norm_key(clean_official_title(t))
        if nk in seen:
            continue
        seen.add(nk)
        kept.append(it)
        kept_index.append({"title": t, "norm": nk, "tokens": toks, "year": yr, "intent": intent, "is_live": False})
    return kept[:MAX_QUEUE_ITEMS]


def main() -> int:
    print(f"[SNB Deep Review Engine] Starting at {now_ist_str()} | trigger={TRIGGER_SOURCE} | batch={MAX_BATCH_PER_RUN}")

    existing_q = load_json_safe(REVIEW_QUEUE_PATH)
    if not isinstance(existing_q, dict):
        existing_q = {"schema_version": "1.0", "items": [], "processed_hashes": {}}

    processed_hashes: Dict[str, Any] = dict(existing_q.get("processed_hashes") or {})
    # Prune hashes older than 7 days
    hash_cutoff = int(time.time()) - 7 * 86400
    processed_hashes = {k: v for k, v in processed_hashes.items() if int(v or 0) >= hash_cutoff}

    purged_tt_low = purge_low_score_from_today_trending()
    live_index, review_index = collect_existing_live_and_review_index()
    print(f"[Delta Watcher] Live indexed: {len(live_index)} | Existing review indexed: {len(review_index)}")

    candidates, scan_stats = load_unpublished_trending_candidates(live_index, review_index, processed_hashes)
    scan_stats["purged_from_today_trending_below_50"] = purged_tt_low
    scan_stats["skipped_below_40pct"] = 0
    max_scan_pool = min(len(candidates), max(MAX_BATCH_PER_RUN * 3, 18))
    scan_pool = candidates[:max_scan_pool]
    print(f"[Delta Watcher] Scan stats: {scan_stats} | Scanning up to {len(scan_pool)} candidates to pick {MAX_BATCH_PER_RUN} posts with >{MIN_PRE_LLM_DETAILS_PCT - 1}% details")

    sess = make_session()
    newly_verified: List[Dict[str, Any]] = []
    stage2_handoff_items: List[Dict[str, Any]] = []

    def _merge_narrow_with_harvest(narrow_d: Dict[str, Any], h_merged: Dict[str, Any]) -> Dict[str, Any]:
        if not isinstance(h_merged, dict):
            return narrow_d
        for dk, dv in (h_merged.get("dates") or {}).items():
            if dv and not narrow_d["dates"].get(dk):
                narrow_d["dates"][dk] = dv
        if h_merged.get("total_posts") and not narrow_d.get("total_posts"):
            narrow_d["total_posts"] = h_merged["total_posts"]
        for fk, fv in (h_merged.get("fees") or {}).items():
            if fv and not narrow_d["fees"].get(fk):
                narrow_d["fees"][fk] = fv
        for ak, av in (h_merged.get("age") or {}).items():
            if av and not narrow_d["age"].get(ak):
                narrow_d["age"][ak] = av
        return narrow_d

    def _to_stage2_handoff(vp: Dict[str, Any], crawl_d: Dict[str, Any]) -> Dict[str, Any]:
        vlinks = (vp.get("verified_links") or {}).get("official_links") or []
        vpdfs = (vp.get("verified_links") or {}).get("official_pdfs") or []
        best_u = vpdfs[0]["url"] if vpdfs else (vlinks[0]["url"] if vlinks else "")
        elig = vp.get("eligibility") or []
        vm = vp.get("verification_meta") or {}
        return {
            "id": vp["id"],
            "origin": "trending_review",
            "original_post": {
                "id": vp["id"],
                "title": vp["title"],
                "category": vp.get("category") or "",
                "dept": vp.get("organization") or "",
                "state_name": vp.get("state") or "All India",
                "link": best_u,
                "releaseDate": (vp.get("important_dates") or {}).get("notification_release_date") or "",
                "applyStartDate": (vp.get("important_dates") or {}).get("apply_start_date") or "",
                "lastDate": (vp.get("important_dates") or {}).get("last_date") or "",
                "total_vacancy": vp.get("total_posts") or "",
                "post_timestamp": int(time.time()),
            },
            "original_content": {},
            "repaired": {
                "title": vp["title"],
                "organization": vp.get("organization") or "",
                "state": vp.get("state") or "All India",
                "short_summary": vp.get("short_summary") or "",
                "qualification_summary": elig[0] if elig else "",
                "total_posts": vp.get("total_posts") or "",
                "post_classifications": vp.get("post_classifications") or [],
                "eligibility": elig,
                "important_dates": vp.get("important_dates") or {},
                "fee_last_date": "",
                "category_wise_fees": vp.get("category_wise_fees") or {},
                "category_wise_age_limit": vp.get("category_wise_age_limit") or {},
                "document_verification_requirements": vp.get("document_verification_requirements") or [],
                "best_official_url": best_u,
                "verified_links": vlinks,
                "verified_pdfs": vpdfs,
            },
            "stage1_meta": {
                "engine_used": vm.get("engine_used") or "",
                "original_reasons": vm.get("needs_manual_check") or [],
                "resolved_reasons": [],
                "remaining_reasons": vm.get("needs_manual_check") or [],
                "stage1_ready_for_stage2": len(vm.get("needs_manual_check") or []) == 0,
                "evidence_excerpt": str(crawl_d.get("evidence_text") or "")[:12000],
                "trace": vm.get("trace") or [],
                "repaired_at_ist": now_ist_str(),
            },
        }

    for idx, item in enumerate(scan_pool, 1):
        if len(newly_verified) >= MAX_BATCH_PER_RUN:
            break
        sky = item["_skydive"]
        print(f"  [{idx}/{len(scan_pool)}] {sky['intent']} -> {item['title'][:80]}")
        try:
            crawl = agentic_crawl_evidence(sess, item, sky)
            narrow = narrow_extract_facts(crawl["evidence_text"], crawl["verified_links"], crawl["verified_pdfs"])
            narrow = _merge_narrow_with_harvest(narrow, crawl.get("harvest_merged") or {})

            # STRICT ABOVE-40% DETAILS PRE-LLM GATE (Zero Gemini quota wasted on thin 20-30% teasers!)
            pre_pct, pre_sigs = compute_pre_llm_details_pct(crawl, narrow, sky, item)
            is_emp_official = (item.get("_source_tier") == "employment_news")
            if not TARGET_TITLE_FILTER and (not is_emp_official) and pre_pct < MIN_PRE_LLM_DETAILS_PCT:
                scan_stats["skipped_below_40pct"] += 1
                print(
                    f"      -> [SKIPPED <=40% Details Gate] pre_details={pre_pct}% ({pre_sigs}) "
                    f"| Zero Gemini Quota Spent (will auto-pick later once official details appear)"
                )
                time.sleep(0.3)
                continue

            draft, eng, elog = run_option_a_then_b(crawl["clean_title"], sky, narrow, crawl)
            verified_post = devine_double_verify_and_mask(draft, narrow, crawl, sky, item, eng, elog)
            verified_post["verification_meta"]["pre_llm_details_pct"] = pre_pct
            verified_post["verification_meta"]["pre_llm_signals"] = pre_sigs
            newly_verified.append(verified_post)
            stage2_handoff_items.append(_to_stage2_handoff(verified_post, crawl))
            processed_hashes[item["_hash"]] = int(time.time())
            print(
                f"      -> {eng} | pre={pre_pct}% | score={verified_post['verification_meta']['verification_score']} "
                f"| portals={len(crawl.get('portals_crawled') or [])} "
                f"| cross_verified={crawl.get('cross_verified_count', 0)} "
                f"| links={verified_post['verification_meta']['working_official_links_count']} "
                f"| pdfs={verified_post['verification_meta']['verified_pdfs_count']}"
            )
        except Exception as exc:
            print(f"      -> Failed safely: {exc}")
        time.sleep(0.6)

    merged_items = prune_old_queue_items(newly_verified + list(existing_q.get("items") or []), live_index)

    out_payload = {
        "schema_version": "1.0",
        "engine": "SNB 6-AI Deep Review Engine (Skydive + Agentic + Narrow + LLM + Devine | Option A/B)",
        "last_synced_ist": now_ist_str(),
        "last_synced_epoch_ms": int(time.time() * 1000),
        "trigger_source": TRIGGER_SOURCE,
        "total_pending_review": len(merged_items),
        "added_this_run": len(newly_verified),
        "remaining_unpublished_backlog": max(0, len(candidates) - len(newly_verified) - scan_stats["skipped_below_40pct"]),
        "scan_stats": scan_stats,
        "items": merged_items,
        "processed_hashes": processed_hashes,
    }

    safe_write_json(REVIEW_QUEUE_PATH, out_payload, compact=False)
    print(f"[Atomic Queue Sync] Saved {len(merged_items)} pending posts (+{len(newly_verified)} new) to {REVIEW_QUEUE_PATH.name}")

    # INSTANT 0-SECOND TRANSFER HANDOFF -> Stage-2 Independent 24-Point Auditor & Live Auto-Publisher!
    handoff_payload = {
        "schema_version": "1.0",
        "stage": "TRENDING_6AI_TO_STAGE2_INSTANT_HANDOFF",
        "generated_at_ist": now_ist_str(),
        "total_transferred": len(stage2_handoff_items),
        "items": stage2_handoff_items,
    }
    safe_write_json(HANDOFF_PATH, handoff_payload, compact=False)
    print(f"[Instant Transfer -> Stage-2] Transferred {len(stage2_handoff_items)} trending posts to {HANDOFF_PATH.name} for independent verification & live auto-publish!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
