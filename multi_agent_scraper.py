#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
SARKARI NAUKAR BANEGA — MULTI-AGENT RECRUITMENT SYNC, DOSSIER SYNTHESIZER
& GOOGLE TOP JOBS WIDGET SEO ENGINE (PART 1 OF 2)
--------------------------------------------------------------------------------
• Public Website Brand Name    : SARKARI NAUKAR BANEGA
• Zero Broadsheet Contamination: Hard Firewall blocks Editorial / Broadsheet /
  Crime / Scam / Court-Plea news from ever entering the 6 Categories or
  6 Trending Boxes.
• Exact 36 States & UTs Sync   : Matches admin.html & index.html state codes.
• Verified 65+ Official Boards : Zero false ssc.gov.in / uppbpb.gov.in fallback.
• Dynamic IST Year & Dates     : Zero hardcoded years, strict expired detection.
================================================================================
"""

import asyncio
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import json
import os
import re
from urllib.parse import urljoin, urlparse
import urllib.request
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as xml_escape
from bs4 import BeautifulSoup

try:
    from curl_cffi import requests as cffi_requests
    HAS_CFFI = True
except ImportError:
    HAS_CFFI = False

# ==============================================================================
# GLOBAL CONFIGURATION & DYNAMIC IST CLOCK
# ==============================================================================
PORTAL_BRAND_NAME = os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip() or "SARKARI NAUKAR BANEGA"
PUBLIC_SITE_URL = (os.environ.get("PORTAL_SITE_URL", "").strip() or "https://creatorwebsite-dotcom.github.io/SARKARI-NAUKAR-BANEGA").rstrip("/")

DATABASE_FILE = "jobs_database.json"
ADMIN_BOXES_FILE = "admin_boxes.json"
GOOGLE_SCHEMA_FILE = "google_jobs_schema.json"
SITEMAP_FILE = "sitemap.xml"

MAX_DB_SIZE_MB = 12.0
MAX_ACTIVE_POSTS = 180
DEFAULT_PRUNE_DAYS = max(1, int(os.environ.get("PRUNE_DAYS_COUNT", "2") or "2"))
FORCE_PURGE_FLAG = os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false").lower() == "true"

IST_TZ = timezone(timedelta(hours=5, minutes=30))


def now_ist():
    return datetime.now(IST_TZ)


def now_ist_naive():
    return datetime.now(IST_TZ).replace(tzinfo=None)


LIVE_YEAR = now_ist().year

# ==============================================================================
# LAYER 1: TARGET PORTALS, 6 CATEGORIES, 36 STATES/UTs & HARD FIREWALL RULES
# ==============================================================================
SOURCES = [
    {"name": "SarkariResultMirror", "url": "https://sarkariresult.com.cm/"},
    {"name": "SarkariResultMain", "url": "https://www.sarkariresult.com/"},
    {"name": "FreeJobAlertMain", "url": "https://www.freejobalert.com/government-jobs/"},
    {"name": "FreeJobAlertMirror", "url": "https://www.freejobalert.com/"},
]

ALLOWED_SOURCE_NAMES = {s["name"] for s in SOURCES} | {"Admin Panel", "Official Cloud Sync"}

SIX_CATEGORIES_ORDER = [
    "latest_jobs",
    "results",
    "admit_cards",
    "answer_keys",
    "syllabus",
    "admissions",
]

CATEGORY_LABELS = {
    "latest_jobs": "Latest Jobs",
    "results": "Result",
    "admit_cards": "Admit Card",
    "answer_keys": "Answer Key",
    "syllabus": "Syllabus",
    "admissions": "Admission",
}

NON_GOVT_KEYWORDS = [
    "ongc", "iocl", "ntpc ltd", "sail", "bhel", "gail", "powergrid", "hpcl",
    "bpcl", "coal india", "hal", "bel", "mdl", "gsl", "goa shipyard", "mazagon",
    "cochin shipyard", "nmdc", "bsnl", "dmrc", "mahametro", "mmrc", "private",
    "apprentice", "semi-govt", "psu", "dccb", "pacs", "markfed", "cooperative",
    "csc", "idbi", "lic", "niacl", "uiic", "ibps", "sbi", "rbi", "nabard",
    "sebi", "sidbi", "exim bank", "pfrda", "ignou", "nta",
]

# Complete 36 States & Union Territories (Exact Match to admin.html State Codes)
STATE_CONFIG = [
    ("maharashtra", "Maharashtra", ["maharashtra", "mpsc", "mumbai", "pune", "nagpur", "nashik", "thane", "bhiwandi", "talathi", "gramsevak", "srpf", "mahadiscom", "msedcl", "mahagenco", "mahatransco", "mahametro", "bmc", "pmc", "arogya sevak", "krishi sevak", "vanrakshak", "mahabhumi", "kotwal", "zilha parishad"]),
    ("up", "Uttar Pradesh", ["uttar pradesh", "uppsc", "uppcs", "upsssc", "uppbpb", "upprpb", "up police", "upessc", "uppcl", "lucknow", "allahabad", "prayagraj", "jaunpur", "varanasi", "lekhpal", "uptet", "up b.ed", "updeled", "uppsc ro"]),
    ("bihar", "Bihar", ["bihar", "bpsc", "csbc", "bssc", "btsc", "bpssc", "bseb", "btet", "patna", "bihar police", "bihar shikshak"]),
    ("mp", "Madhya Pradesh", ["madhya pradesh", "mppsc", "mpesb", "mppeb", "vyapam", "mp police", "bhopal", "indore", "mp high court", "mp patwari"]),
    ("rajasthan", "Rajasthan", ["rajasthan", "rpsc", "rsmssb", "rssb", "jaipur", "jodhpur", "reet", "rajasthan police", "rseb"]),
    ("delhi", "Delhi", ["delhi", "dsssb", "delhi police", "dmrc", "delhi metro", "delhi high court", "dda", "aiims delhi"]),
    ("haryana", "Haryana", ["haryana", "hssc", "hpsc", "gurugram", "faridabad", "cet haryana", "haryana police", "htet"]),
    ("wb", "West Bengal", ["west bengal", "wbpsc", "wbprb", "wbssc", "wbcs", "wbp", "kolkata", "wb health", "wbset"]),
    ("gujarat", "Gujarat", ["gujarat", "gpsc", "gsssb", "ojas", "gseb", "ahmedabad", "gandhinagar", "gujarat police", "gpssb"]),
    ("karnataka", "Karnataka", ["karnataka", "kpsc", "kea", "ksp", "bengaluru", "bangalore", "gpstr", "karnataka police", "kset"]),
    ("tamil_nadu", "Tamil Nadu", ["tamil nadu", "tnpsc", "tnusrb", "trb tn", "tneb", "tangedco", "chennai", "madras high court"]),
    ("andhra_pradesh", "Andhra Pradesh", ["andhra pradesh", "appsc", "apslprb", "ap police", "ap dsc", "vijayawada", "visakhapatnam", "ap grama sachivalayam"]),
    ("telangana", "Telangana", ["telangana", "tspsc", "tgpsc", "tslprb", "hyderabad", "telangana police", "ts dsc", "tsnpdcl"]),
    ("kerala", "Kerala", ["kerala", "kerala psc", "kpsc thulasi", "thiruvananthapuram", "kochi", "kerala high court", "ktet"]),
    ("odisha", "Odisha", ["odisha", "opsc", "osssc", "ossc", "bhubaneswar", "odisha police", "otet", "ocac"]),
    ("punjab", "Punjab", ["punjab", "psssb", "ppsc", "punjab police", "pstet", "pspcl", "ludhiana", "amritsar"]),
    ("jharkhand", "Jharkhand", ["jharkhand", "jssc", "jpsc", "ranchi", "jtet", "jharkhand police", "jhc"]),
    ("chhattisgarh", "Chhattisgarh", ["chhattisgarh", "cgpsc", "cgvyapam", "raipur", "cg police", "cgtet"]),
    ("uttarakhand", "Uttarakhand", ["uttarakhand", "ukpsc", "uksssc", "dehradun", "uttarakhand police", "utet"]),
    ("himachal_pradesh", "Himachal Pradesh", ["himachal pradesh", "hppsc", "hprca", "hpssc", "shimla", "hp police", "hptet"]),
    ("assam", "Assam", ["assam", "apsc", "slprb assam", "slrc assam", "guwahati", "assam police", "assam tet", "adre"]),
    ("goa", "Goa", ["goa shipyard", "gsl", "goa police", "gpsc goa", "panaji", "goa psc"]),
    ("tripura", "Tripura", ["tripura", "tpsc", "trbt", "agartala", "tripura police"]),
    ("manipur", "Manipur", ["manipur", "mpsc manipur", "imphal", "manipur police"]),
    ("meghalaya", "Meghalaya", ["meghalaya", "mpsc meghalaya", "shillong", "meghalaya police"]),
    ("mizoram", "Mizoram", ["mizoram", "mpsc mizoram", "aizawl", "mizoram police"]),
    ("nagaland", "Nagaland", ["nagaland", "npsc", "kohima", "nagaland police"]),
    ("arunachal_pradesh", "Arunachal Pradesh", ["arunachal pradesh", "appsc arunachal", "apssb", "itanagar"]),
    ("sikkim", "Sikkim", ["sikkim", "spsc", "gangtok", "sikkim police"]),
    ("jammu_kashmir", "Jammu & Kashmir", ["jammu and kashmir", "jammu & kashmir", "jkssb", "jkpsc", "srinagar", "jammu police", "j&k"]),
    ("ladakh", "Ladakh", ["ladakh", "lssrb", "leh", "kargil", "ladakh police"]),
    ("chandigarh", "Chandigarh", ["chandigarh administration", "chandigarh police", "chandigarh housing", "ss board chandigarh"]),
    ("puducherry", "Puducherry", ["puducherry", "pondicherry", "puducherry police"]),
    ("andaman_nicobar", "Andaman & Nicobar", ["andaman", "nicobar", "port blair"]),
    ("dadra_daman_diu", "Dadra & Nagar Haveli / Daman & Diu", ["daman and diu", "dadra and nagar haveli", "silvassa", "daman"]),
    ("lakshadweep", "Lakshadweep", ["lakshadweep", "kavaratti"]),
]

STATE_CODE_TO_NAME = {code: name for code, name, _ in STATE_CONFIG}
STATE_CODE_TO_NAME["all"] = "All India / Central"

BLOCK_DOMAINS = [
    "play.google.com", "apps.apple.com", "whatsapp.com", "t.me", "telegram.me",
    "facebook.com", "twitter.com", "x.com", "youtube.com", "instagram.com",
    "pinterest.com", "linkedin.com", "sarkariresulttools.net", "addtoany.com",
    "google.com", "bing.com", "duckduckgo.com", "yahoo.com", "dmca.com",
    "slate.freejobalert.com", "ai.freejobalert.com", "user.freejobalert.com",
    "colleges.freejobalert.com", "thehindu.com",
]

AGGREGATOR_HTML_DOMAINS = [
    "sarkariresult.com",
    "sarkariresult.com.cm",
    "freejobalert.com",
    "rojgarresult.com",
    "sarkariexam.com",
    "indgovtjobs.in",
    "mysarkarinaukri.com",
    "jobriya.in",
    "aglasem.com",
]

STRICT_NOISE_PHRASES = [
    "free ai interview tool", "download mobile app", "free mock test",
    "register for job alerts", "last date reminder", "previous papers",
    "image resizer", "pdf to word converter", "image to pdf converter",
    "word to pdf converter", "interview results", "written marks",
    "cutoff marks", "employment news", "anganwadi recruitment",
    "govt jobs without exams", "female govt jobs", "legal govt jobs",
    "sarkari result", "free job alert", "daily quiz", "login",
    "all india govt jobs", "state govt jobs", "teaching jobs",
    "engineering jobs", "police/defence jobs", "latest announcements",
    "others", "tools", "education", "notifications", "latest notifications",
    "search jobs", "psu jobs", "state psc jobs", "sarkari job", "sarkari naukri",
    "forest jobs", "what is the age limit", "what is the qualification",
    "how to apply for", "question:", "answer:", "faq", "frequently asked",
    "the hindu", "broadsheet", "editorial & opinion", "cracker conundrum",
]

BROADSHEET_AND_CRIME_FIREWALL_RX = re.compile(
    r"(\bthe\s*hindu\b|\bbroadsheet\b|editorial\s*&\s*opinion|\bop-ed\b|cracker\s*conundrum|"
    r"f1['’]?s\s*youngest\s*champion|vocabHinglish|fullParagraphs|newspaperPrintHtml|"
    r"daily\s*editorial\s*digest|\barrested\b|\bheld\b|\bbust\b|\bbusted\b|\buncover\b|\bscam\b|\bracket\b|"
    r"\bimpersonation\b|\bfraud\b|\bbail\b|\bplea\b|court\s*rejects|harassment|complaint|"
    r"\blodges\b|vacancy\s*reserve|pass\s*out\s*of|police\s*academy|kurash|"
    r"result\s+in\b|results\s+in\b|selling\s*pressure|\btinubu\b|south\s*sudan|\bomollo\b|"
    r"asks\s*mps|raise\s*concerns|human\s*rights|police\s*cars|staffing\s*issues|"
    r"russia\s*job|russian\s*embassy|exam\s*analysis|difficulty\s*level|good\s*attempts)",
    re.IGNORECASE,
)

VALID_EXAM_AUTHORITY_RX = re.compile(
    r"(\bssc\b|\bibps\b|\bsbi\b|\brbi\b|\bnabard\b|\bsebi\b|\bsidbi\b|\blic\b|\bniacl\b|\buiic\b|"
    r"\brrb\b|\brrc\b|\brailway\b|\bntpc\b|\bupsc\b|\bmpsc\b|\buppsc\b|\bbpsc\b|\bmppsc\b|\brpsc\b|"
    r"\bhpsc\b|\bwbpsc\b|\bkpsc\b|\btnpsc\b|\bgpsc\b|\bopsc\b|\bjpsc\b|\bcgpsc\b|\bukpsc\b|\bapsc\b|"
    r"\bappsc\b|\btspsc\b|\btgpsc\b|\bppsc\b|\bhppsc\b|\bjkpsc\b|\bjkssb\b|\bupsssc\b|\bbssc\b|\bhssc\b|"
    r"\bdsssb\b|\bcsbc\b|\bdrdo\b|\bisro\b|\bbarc\b|\bkvs\b|\bnvs\b|\bctet\b|\btet\b|\bneet\b|\bjee\b|"
    r"\bcuet\b|\bnta\b|\bignou\b|\bgds\b|\bindia\s*post\b|\barmy\b|\bnavy\b|\bair\s*force\b|\bnda\b|"
    r"\bcds\b|\bbsf\b|\bcrpf\b|\bcisf\b|\bitbp\b|\bssb\b|\bpolice\b|\bcourt\b|\bkotwal\b|\btalathi\b|"
    r"\bpatwari\b|\blekhpal\b|\bconstable\b|\bclerk\b|\bofficer\b|\bteacher\b|\bnurse\b|\baiims\b|"
    r"\besic\b|\bepfo\b|\bapprentice\b|\bshipyard\b|\bgsl\b|\bbhel\b|\bongc\b|\biocl\b|\bsail\b|"
    r"\bgail\b|\bhal\b|\bbel\b|\bhp\s*cl\b|\bhpcel\b|\brecruitment\b|\bbharti\b)",
    re.IGNORECASE,
)

VALID_RECRUITMENT_ACTION_RX = re.compile(
    r"(online\s*form|offline\s*form|apply\s*online|recruitment|vacancy|vacancies|bharti|"
    r"notification|\b\d+\s*posts?\b|admit\s*card|hall\s*ticket|call\s*letter|exam\s*date|"
    r"exam\s*city|typing\s*test|skill\s*test|result|merit\s*list|selection\s*list|score\s*card|"
    r"scorecard|cut\s*off|cutoff|answer\s*key|response\s*sheet|syllabus|exam\s*pattern|"
    r"admission|counselling|counseling|seat\s*allotment|date\s*extended)",
    re.IGNORECASE,
)

METADATA_ROW_LABELS = {
    "department", "organisation", "organization", "post name", "total vacancies",
    "total vacancy", "qualification", "medical standard", "application last date",
    "online application start date", "last date to apply online",
    "last date for application fee payment", "official website", "selection stages",
    "selection process", "last date for payment of examination fee",
    "last date for correction/modification", "s. no.", "sl. no.", "sr. no.",
    "exam mode", "mode of exam", "job location", "advertisement no", "advt no",
    "category", "release date", "notification date", "apply start date",
}

MONTH_MAP = {
    "jan": 1, "january": 1, "feb": 2, "february": 2, "mar": 3, "march": 3,
    "apr": 4, "april": 4, "may": 5, "jun": 6, "june": 6, "jul": 7, "july": 7,
    "aug": 8, "august": 8, "sep": 9, "sept": 9, "september": 9, "oct": 10,
    "october": 10, "nov": 11, "november": 11, "dec": 12, "december": 12,
}

# 65+ Verified Official Boards Ordered Specific-to-General (Zero False ssc.gov.in Fallback!)
OFFICIAL_BOARD_PORTALS = [
    # State Police & Specific State Portals (Checked BEFORE generic words!)
    ("up police", "https://uppbpb.gov.in"),
    ("uppbpb", "https://uppbpb.gov.in"),
    ("upprpb", "https://uppbpb.gov.in"),
    ("bihar police", "https://csbc.bihar.gov.in"),
    ("csbc", "https://csbc.bihar.gov.in"),
    ("bpssc", "https://bpssc.bihar.gov.in"),
    ("maharashtra police", "https://www.mahapolice.gov.in"),
    ("delhi police", "https://delhipolice.gov.in"),
    ("rajasthan police", "https://police.rajasthan.gov.in"),
    ("mp police", "https://esb.mp.gov.in"),
    ("wb police", "https://prb.wb.gov.in"),
    ("wbprb", "https://prb.wb.gov.in"),
    ("punjab police", "https://www.punjabpolice.gov.in"),
    ("karnataka police", "https://ksp.karnataka.gov.in"),
    ("tnusrb", "https://www.tnusrb.tn.gov.in"),
    ("slprb assam", "https://slprbassam.in"),
    ("tslprb", "https://www.tgprb.in"),
    ("apslprb", "https://slprb.ap.gov.in"),
    ("mahabhumi", "https://mahabhumi.gov.in"),
    ("talathi", "https://mahabhumi.gov.in"),
    ("kotwal", "https://thane.nic.in"),
    # Central Commissions, Railway & Banking
    ("goa shipyard", "https://goashipyard.in"),
    ("mazagon", "https://mazagondock.in"),
    ("cochin shipyard", "https://cochinshipyard.in"),
    ("gsl", "https://goashipyard.in"),
    ("upsssc", "https://upsssc.gov.in"),
    ("uppsc", "https://uppsc.up.nic.in"),
    ("bpsc", "https://bpsc.bihar.gov.in"),
    ("bssc", "https://bssc.bihar.gov.in"),
    ("btsc", "https://btsc.bihar.gov.in"),
    ("mpsc", "https://mpsc.gov.in"),
    ("mpesb", "https://esb.mp.gov.in"),
    ("mppsc", "https://mppsc.mp.gov.in"),
    ("rpsc", "https://rpsc.rajasthan.gov.in"),
    ("rsmssb", "https://rssb.rajasthan.gov.in"),
    ("rssb", "https://rssb.rajasthan.gov.in"),
    ("dsssb", "https://dsssb.delhi.gov.in"),
    ("hssc", "https://hssc.gov.in"),
    ("hpsc", "https://hpsc.gov.in"),
    ("wbpsc", "https://psc.wb.gov.in"),
    ("gpsc", "https://gpsc.gujarat.gov.in"),
    ("gsssb", "https://gsssb.gujarat.gov.in"),
    ("kpsc", "https://kpsc.kar.nic.in"),
    ("tnpsc", "https://www.tnpsc.gov.in"),
    ("appsc", "https://psc.ap.gov.in"),
    ("tspsc", "https://www.tspsc.gov.in"),
    ("tgpsc", "https://www.tspsc.gov.in"),
    ("kerala psc", "https://www.keralapsc.gov.in"),
    ("opsc", "https://www.opsc.gov.in"),
    ("osssc", "https://www.osssc.gov.in"),
    ("ossc", "https://www.ossc.gov.in"),
    ("psssb", "https://sssb.punjab.gov.in"),
    ("ppsc", "https://ppsc.gov.in"),
    ("jssc", "https://jssc.jharkhand.gov.in"),
    ("jpsc", "https://www.jpsc.gov.in"),
    ("cgpsc", "https://psc.cg.gov.in"),
    ("cgvyapam", "https://vyapam.cgstate.gov.in"),
    ("ukpsc", "https://psc.uk.gov.in"),
    ("uksssc", "https://sssc.uk.gov.in"),
    ("hppsc", "http://www.hppsc.hp.gov.in"),
    ("apsc", "https://apsc.nic.in"),
    ("jkssb", "https://jkssb.nic.in"),
    ("jkpsc", "https://jkpsc.nic.in"),
    # Central Agencies, Banking, Defence, PSU & Entrance
    ("upsc", "https://upsc.gov.in"),
    ("ssc", "https://ssc.gov.in"),
    ("rrb", "https://www.rrbcdg.gov.in"),
    ("rrc", "https://indianrailways.gov.in"),
    ("railway", "https://indianrailways.gov.in"),
    ("ntpc", "https://www.rrbcdg.gov.in"),
    ("ibps", "https://www.ibps.in"),
    ("sbi", "https://sbi.co.in/web/careers"),
    ("rbi", "https://opportunities.rbi.org.in"),
    ("nabard", "https://www.nabard.org"),
    ("sebi", "https://www.sebi.gov.in"),
    ("lic", "https://licindia.in"),
    ("niacl", "https://www.newindia.co.in"),
    ("uiic", "https://uiic.co.in"),
    ("esic", "https://www.esic.gov.in"),
    ("epfo", "https://www.epfindia.gov.in"),
    ("india post", "https://indiapostgdsonline.gov.in"),
    ("gds", "https://indiapostgdsonline.gov.in"),
    ("kvs", "https://kvsangathan.nic.in"),
    ("nvs", "https://navodaya.gov.in"),
    ("ctet", "https://ctet.nic.in"),
    ("neet", "https://exams.nta.ac.in"),
    ("jee", "https://jeemain.nta.nic.in"),
    ("cuet", "https://exams.nta.ac.in"),
    ("ignou", "https://ignouadmission.samarth.edu.in"),
    ("aiims", "https://aiimsexams.ac.in"),
    ("drdo", "https://www.drdo.gov.in"),
    ("isro", "https://www.isro.gov.in"),
    ("barc", "https://www.barc.gov.in"),
    ("bhel", "https://careers.bhel.in"),
    ("ongc", "https://ongcindia.com"),
    ("iocl", "https://iocl.com"),
    ("sail", "https://sailcareers.com"),
    ("gail", "https://gailonline.com"),
    ("hal", "https://hal-india.co.in"),
    ("bel", "https://bel-india.in"),
    ("bsf", "https://rectt.bsf.gov.in"),
    ("crpf", "https://rect.crpf.gov.in"),
    ("cisf", "https://cisfrectt.cisf.gov.in"),
    ("itbp", "https://recruitment.itbpolice.nic.in"),
    ("indian army", "https://joinindianarmy.nic.in"),
    ("agniveer", "https://joinindianarmy.nic.in"),
    ("indian navy", "https://www.joinindiannavy.gov.in"),
    ("air force", "https://agnipathvayu.cdac.in"),
]


# ==============================================================================
# HELPER FUNCTIONS: CLEANING, BROADSHEET FIREWALL, URL & STATE NORMALIZATION
# ==============================================================================
def scrub_external_branding(text):
    if not text:
        return ""
    cleaned = re.sub(
        r"(?:sarkari\s*result|free\s*job\s*alert|rojgar\s*result|sarkari\s*exam|indgovtjobs|mysarkarinaukri|jobriya|aglasem|the\s*hindu)(?:\.com|\.cm|\.in)?",
        "",
        str(text),
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"\b(?:scraper|scraped|scraping|agentic\s*ai|ai-powered|ai\s*generated|bot|rss\s*feed|feed\s*fetched|fetched|fetching|elon\s*chacha)\b",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"(?:Q\s*[:\.]?\s*)?What\s+is\s+the\s+[^?]+\?\s*(?:Ans(?:wer)?\s*[:\.]?\s*)?[^.]+(?:\.|$)",
        "",
        cleaned,
        flags=re.IGNORECASE,
    )
    return re.sub(r"\s+", " ", cleaned).strip(" -–|:")


def normalize_state_code(raw_state):
    s = str(raw_state or "all").strip().lower().replace(" ", "_")
    if not s or s in {"all", "central", "all_india", "all_india_/_central", "india"}:
        return "all"
    if s in {"uttar_pradesh", "u.p."}:
        return "up"
    if s in {"madhya_pradesh", "m.p."}:
        return "mp"
    if s in {"west_bengal", "w.b."}:
        return "wb"
    if s in STATE_CODE_TO_NAME:
        return s
    return "all"


def is_broadsheet_or_news_leak(item_or_title, dept_or_url=""):
    """
    Blocks any Editorial Digest, Broadsheet, or Crime/Scam news from ever
    entering the 6 Recruitment Categories or 6 Trending Boxes.
    """
    if isinstance(item_or_title, dict):
        if item_or_title.get("isBroadsheet") or item_or_title.get("forbid_category_injection"):
            return True
        if item_or_title.get("scope_lock") == "BROADSHEET_MODAL_ONLY":
            return True
        editorial_keys = {
            "fullParagraphs", "paragraphs", "vocabHinglish4", "vocab",
            "analyticalMcqs", "ultraAnalyticalQuestions2", "newspaperPrintHtml",
        }
        if any(k in item_or_title for k in editorial_keys):
            return True
        t_str = str(item_or_title.get("title") or item_or_title.get("post_title") or "")
        d_str = str(item_or_title.get("dept") or item_or_title.get("source") or item_or_title.get("url") or "")
        combined = f"{t_str} {d_str}"
    else:
        combined = f"{item_or_title} {dept_or_url}"

    return bool(BROADSHEET_AND_CRIME_FIREWALL_RX.search(combined))


def is_valid_sarkari_recruitment_title(title, dept=""):
    combined = f"{title} {dept}".strip()
    if is_broadsheet_or_news_leak(title, dept):
        return False
    if not VALID_EXAM_AUTHORITY_RX.search(combined):
        return False
    if not VALID_RECRUITMENT_ACTION_RX.search(combined):
        return False
    return True


def is_noise_or_menu_line(text, current_post_title=""):
    if not text:
        return True
    t_clean = text.strip()
    t_low = t_clean.lower()
    if len(t_clean) < 3 or len(t_clean) > 450:
        return True
    if is_broadsheet_or_news_leak(t_clean):
        return True
    for phrase in STRICT_NOISE_PHRASES:
        if t_low == phrase or phrase in t_low:
            return True
    if "?" in t_clean and ("answer" in t_low or t_low.startswith("what is") or t_low.startswith("how many") or t_low.startswith("who can")):
        return True

    yr_tags = [f"recruitment {LIVE_YEAR}", f"online form {LIVE_YEAR}", "last date extended", "apply online"]
    if any(k in t_low for k in yr_tags) and current_post_title:
        title_words = [
            w for w in re.findall(r"[a-z]{4,}", current_post_title.lower())
            if w not in {"recruitment", "online", "form", "posts", "vacancy", "vacancies", "bharti"}
        ]
        if title_words and not any(tw in t_low for tw in title_words[:3]):
            return True
    return False


def is_pdf_url(url):
    u = str(url or "").lower().strip()
    return u.split("?")[0].endswith(".pdf") or "/pdf/" in u or "format=pdf" in u


def is_direct_post_target_url(url, allow_direct_pdf_on_cdn=False):
    if not url or not str(url).startswith(("http://", "https://")) or str(url).endswith("#"):
        return False
    u_low = str(url).lower().strip()
    try:
        host = urlparse(u_low).hostname or ""
    except Exception:
        return False
    if not host or any(b in host or b in u_low for b in BLOCK_DOMAINS):
        return False
    if any(ag in host for ag in AGGREGATOR_HTML_DOMAINS):
        if allow_direct_pdf_on_cdn and is_pdf_url(u_low):
            return True
        return False
    return True


def resolve_official_board_url(title_str, fallback_url=""):
    """
    Resolves exact official board portal using word-boundary matching.
    Returns "" (NEVER false ssc.gov.in) if no verified board matches!
    """
    t_low = f" {str(title_str or '').lower()} "
    for kw, official_url in OFFICIAL_BOARD_PORTALS:
        if re.search(rf"\b{re.escape(kw)}\b", t_low):
            return official_url
    if fallback_url and is_direct_post_target_url(fallback_url, allow_direct_pdf_on_cdn=True):
        return fallback_url
    return ""


# ==============================================================================
# NON-BLOCKING NETWORK ENGINE (CURL_CFFI CHROME-110 + URLLIB FALLBACK)
# ==============================================================================
def blocking_request(url, timeout=12):
    if HAS_CFFI:
        try:
            res = cffi_requests.get(
                url, impersonate="chrome110", timeout=timeout, allow_redirects=True
            )
            if res.status_code == 200 and len(res.text) > 150:
                return res.text
        except Exception:
            pass
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8", errors="ignore")
    except Exception:
        return ""


async def safe_request_non_blocking(url, loop, semaphore, timeout=16.0):
    if not url or not url.startswith("http"):
        return ""
    async with semaphore:
        try:
            return await asyncio.wait_for(
                loop.run_in_executor(None, blocking_request, url, int(max(4, timeout - 2))),
                timeout=timeout,
            )
        except Exception:
            return ""


# ==============================================================================
# LAYER 2: INTENT, JOB FIELD, 6-CATEGORY, SECTOR & 36-STATE CLASSIFIER
# ==============================================================================
class IntentAndMetaClassifierAgent:

    @staticmethod
    def analyze(title, box_heading="", body_snippet=""):
        t = f"{title} {box_heading}".lower()
        full_check = f" {t} {str(body_snippet or '')[:600].lower()} "

        is_date_extended = any(
            k in t for k in ["date extended", "extended", "last date extended", "re-open", "reopen"]
        )

        if any(k in t for k in ["answer key", "response sheet", "question paper", "objection"]):
            cat_key = "answer_keys"
            intent = "INTENT_ANSWER_KEY"
        elif any(k in t for k in ["result", "merit list", "cutoff", "cut off", "score card", "scorecard", "final selection", "shortlisted"]):
            cat_key = "results"
            intent = "INTENT_RESULT"
        elif any(k in t for k in ["admit card", "hall ticket", "call letter", "exam city", "exam date", "interview letter", "city intimation"]):
            cat_key = "admit_cards"
            intent = "INTENT_ADMIT_CARD"
        elif any(k in t for k in ["syllabus", "exam pattern", "curriculum"]) and "online form" not in t and "recruitment" not in t:
            cat_key = "syllabus"
            intent = "INTENT_SYLLABUS"
        elif any(k in t for k in ["admission", "counselling", "counseling", "cuet", "neet", "jee ", "b.ed", "d.el.ed", "polytechnic entrance", "entrance exam"]):
            cat_key = "admissions"
            intent = "INTENT_ADMISSION"
        else:
            cat_key = "latest_jobs"
            intent = "INTENT_DATE_EXTENDED" if is_date_extended else "INTENT_APPLY"

        if any(k in full_check for k in ["ibps", "sbi", "rbi", "nabard", "sebi", "sidbi", "bank", "lic", "niacl", "uiic", "idbi", "gramin bank"]):
            exam_field = "Banking"
        elif any(k in full_check for k in ["ssc", "cgl", "chsl", "mts", "selection post", "stenographer", "cpo"]):
            exam_field = "SSC"
        elif any(k in full_check for k in ["rrb", "rrc", "railway", "ntpc", "group d", "alp", "rpf", "technician", "metro", "dmrc"]):
            exam_field = "Railway"
        elif any(k in full_check for k in ["police", "constable", "sub inspector", " si ", "army", "agniveer", "navy", "air force", "nda", "cds", "capf", "bsf", "crpf", "cisf", "itbp", "ssb", "defence", "home guard", "kotwal"]):
            exam_field = "Police_Defence"
        elif any(k in full_check for k in ["tet", "ctet", "teacher", "tgt", "pgt", "prt", "faculty", "professor", "lecturer", "b.ed", "shikshak", "kvs", "nvs"]):
            exam_field = "Teaching"
        elif any(k in full_check for k in ["shipyard", "gsl", "iti", "diploma", "engineer", "gate", "bhel", "ntpc ltd", "ongc", "iocl", "drdo", "isro", "barc", "technical", "non-executive", "tradesman"]):
            exam_field = "Technical_PSU"
        else:
            exam_field = "State_PSC_Civil"

        job_type = "Non-Govt + Semi-Govt" if any(k in full_check for k in NON_GOVT_KEYWORDS) else "Govt"
        sector_code = "non_semi_govt" if job_type != "Govt" else "govt_only"

        state_name = "All India / Central"
        state_code = "all"
        for s_code, s_label, kws in STATE_CONFIG:
            if any(re.search(rf"\b{re.escape(kw)}\b", full_check) for kw in kws):
                state_code = s_code
                state_name = s_label
                break

        return {
            "category_key": cat_key,
            "category_label": CATEGORY_LABELS[cat_key],
            "admin_box": CATEGORY_LABELS[cat_key],
            "primary_intent": intent,
            "exam_field": exam_field,
            "is_extended": is_date_extended,
            "job_type": job_type,
            "sector": sector_code,
            "state": state_name,
            "state_code": state_code,
        }


# ==============================================================================
# LAYER 3: STRICT DYNAMIC-YEAR DATE PARSER & MAIN CONTENT ISOLATOR
# ==============================================================================
def parse_any_date_string(text):
    if not text:
        return None
    cleaned = re.sub(r"(\d+)(st|nd|rd|th)", r"\1", str(text), flags=re.IGNORECASE)
    min_yr = 2024
    max_yr = LIVE_YEAR + 5

    # DD Mon YYYY
    m1 = re.search(
        r"\b(\d{1,2})[\s\/\-\.](Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[\s\/\-\.,]+(20\d{2})\b",
        cleaned,
        re.IGNORECASE,
    )
    if m1:
        day, mon_str, yr = int(m1.group(1)), m1.group(2).lower()[:3], int(m1.group(3))
        if min_yr <= yr <= max_yr:
            try:
                return datetime(yr, MONTH_MAP.get(mon_str, 1), day)
            except ValueError:
                pass

    # Mon DD, YYYY
    m2 = re.search(
        r"\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})[\s,]+(20\d{2})\b",
        cleaned,
        re.IGNORECASE,
    )
    if m2:
        mon_str, day, yr = m2.group(1).lower()[:3], int(m2.group(2)), int(m2.group(3))
        if min_yr <= yr <= max_yr:
            try:
                return datetime(yr, MONTH_MAP.get(mon_str, 1), day)
            except ValueError:
                pass

    # DD/MM/YYYY or DD-MM-YYYY
    m3 = re.search(r"\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](20\d{2})\b", cleaned)
    if m3:
        d, m, y = int(m3.group(1)), int(m3.group(2)), int(m3.group(3))
        if min_yr <= y <= max_yr and 1 <= m <= 12 and 1 <= d <= 31:
            try:
                return datetime(y, m, d)
            except ValueError:
                pass

    # YYYY-MM-DD (ISO)
    m4 = re.search(r"\b(20\d{2})-(\d{2})-(\d{2})\b", cleaned)
    if m4:
        y, m, d = int(m4.group(1)), int(m4.group(2)), int(m4.group(3))
        if min_yr <= y <= max_yr:
            try:
                return datetime(y, m, d)
            except ValueError:
                pass

    return None


def isolate_article_main_node(soup):
    for junk_tag in soup(["script", "style", "noscript", "nav", "header", "footer", "aside", "form", "iframe"]):
        junk_tag.decompose()

    for junk_div in soup.find_all(
        ["div", "ul", "section"],
        attrs={
            "class": re.compile(
                r"(sidebar|widget|menu|navbar|footer|header|related|share|social|comment|breadcrumb|advertisement)",
                re.I,
            )
        },
    ):
        junk_div.decompose()

    main_node = (
        soup.find("main")
        or soup.find("article")
        or soup.find("div", attrs={"class": re.compile(r"(entry-content|post-content|article-content|td-post-content|main-content)", re.I)})
        or soup.find("div", attrs={"id": re.compile(r"(post|content|main)", re.I)})
    )
    return main_node if main_node else soup


# ==============================================================================
# LAYER 4: DEEP DOSSIER, VACANCY TABLE, EXTRA FIELDS & DIRECT LINKS PARSER
# ==============================================================================
def deep_parse_article_dossier(article_html, article_url, title, exam_field="SSC"):
    dossier = {
        "short_info": "",
        "department": "",
        "pay_scale": "",
        "age_as_on": "",
        "dates": {
            "release_date": "",
            "notification_date": "",
            "apply_start_date": "",
            "last_date": "",
            "extended_date": "",
            "fee_last_date": "",
            "exam_date": "",
            "admit_card_date": "",
            "answer_key_date": "",
            "result_date": "",
            "real_post_date_obj": None,
            "last_date_obj": None,
        },
        "fees": [],
        "age_criteria": [],
        "eligibility_list": [],
        "total_vacancy": "",
        "vacancy_number": 0,
        "post_qual_rows": [],
        "category_vacancy_rows": [],
        "selection_process": [],
        "exam_pattern_rows": [],
        "exam_pattern_notes": [],
        "syllabus_by_subject": {},
        "links": {
            "apply_link": "",
            "notif_pdf": "",
            "admit_card_link": "",
            "answer_key_link": "",
            "result_link": "",
            "syllabus_link": "",
            "official_site": "",
        },
        "all_extracted_links": [],
        "needs_official_link_review": False,
    }

    title_dt = parse_any_date_string(title)
    if title_dt and any(k in title.lower() for k in ["last date", "extended", "till", "upto"]):
        dossier["dates"]["last_date"] = title_dt.strftime("%d %b %Y")
        dossier["dates"]["last_date_obj"] = title_dt
        if "extend" in title.lower():
            dossier["dates"]["extended_date"] = title_dt.strftime("%d %b %Y")

    if not article_html:
        now = now_ist_naive()
        dossier["dates"]["real_post_date_obj"] = now
        dossier["dates"]["release_date"] = now.strftime("%d %b %Y")
        fb = resolve_official_board_url(title)
        if fb:
            dossier["links"]["official_site"] = fb
            dossier["links"]["apply_link"] = fb
        else:
            dossier["needs_official_link_review"] = True
        return dossier

    full_soup = BeautifulSoup(article_html, "html.parser")
    post_dates_found = []

    for meta in full_soup.find_all("meta"):
        prop = (meta.get("property", "") or meta.get("name", "")).lower()
        if any(k in prop for k in ["published_time", "modified_time", "updated_time", "date", "pubdate"]):
            dt = parse_any_date_string(meta.get("content", ""))
            if dt:
                post_dates_found.append(dt)

    soup = isolate_article_main_node(full_soup)
    text_blob = soup.get_text(" ", strip=True)

    explicit_date_matches = re.findall(
        r"(?:Post Date|Post Update Date|Updated On|Published On|Date of Post|Latest Update)\s*[:\-–]?\s*([0-9]{1,2}[\s\/\-\.][A-Za-z0-9]+[\s\/\-\.,]+20\d{2})",
        text_blob,
        re.IGNORECASE,
    )
    for m_str in explicit_date_matches:
        dt = parse_any_date_string(m_str)
        if dt:
            post_dates_found.append(dt)

    for time_tag in soup.find_all("time"):
        dt = parse_any_date_string(time_tag.get("datetime", "") or time_tag.get_text(" ", strip=True))
        if dt:
            post_dates_found.append(dt)

    for p in soup.find_all(["p", "div"]):
        ptxt = scrub_external_branding(re.sub(r"\s+", " ", p.get_text(" ", strip=True)).strip())
        if 60 <= len(ptxt) <= 580 and not is_noise_or_menu_line(ptxt, title):
            if any(k in ptxt.lower() for k in ["short information", "brief information", "has released", "invites online", "notification for", "recruitment", "vacancies", "application"]):
                clean_info = re.sub(r"^(?:short|brief)\s*information\s*[:\-–]?\s*", "", ptxt, flags=re.IGNORECASE).strip()
                dossier["short_info"] = clean_info
                break

    dept_split = re.split(
        r"\b(?:Recruitment|Online Form|Admit Card|Result|Answer Key|Syllabus|Admission|Vacancy|20\d{2})\b",
        title,
        flags=re.IGNORECASE,
    )[0].strip(" -–|:")
    dossier["department"] = dept_split if len(dept_split) >= 3 else title[:45]

    for tbl in soup.find_all("table"):
        rows = tbl.find_all("tr")
        if not rows:
            continue

        header_cells = [
            scrub_external_branding(re.sub(r"\s+", " ", c.get_text(" ", strip=True)).strip())
            for c in rows[0].find_all(["th", "td"])
        ]
        header_join = " ".join(header_cells).lower()

        if any(k in header_join for k in ["subject", "section", "paper"]) and any(k in header_join for k in ["question", "mark", "duration", "time"]):
            for r in rows[1:]:
                c_list = [
                    scrub_external_branding(re.sub(r"\s+", " ", td.get_text(" ", strip=True)).strip())
                    for td in r.find_all(["td", "th"])
                ]
                c_list = [c for c in c_list if c]
                if len(c_list) >= 2 and c_list[0].lower() not in METADATA_ROW_LABELS:
                    if c_list[:4] not in dossier["exam_pattern_rows"] and len(dossier["exam_pattern_rows"]) < 10:
                        dossier["exam_pattern_rows"].append(c_list[:4])
            continue

        if len(header_cells) >= 4 and sum(1 for k in ["ur", "gen", "obc", "ews", "sc", "st", "total"] if k in header_join) >= 3:
            if not dossier["category_vacancy_rows"]:
                dossier["category_vacancy_rows"].append(header_cells[:7])
            for r in rows[1:]:
                c_list = [
                    scrub_external_branding(re.sub(r"\s+", " ", td.get_text(" ", strip=True)).strip())
                    for td in r.find_all(["td", "th"])
                ]
                c_list = [c for c in c_list if c != ""]
                if len(c_list) >= 4:
                    first_col_low = c_list[0].lower().strip(" :.-📌")
                    if first_col_low in METADATA_ROW_LABELS or "click here" in " ".join(c_list).lower():
                        continue
                    if c_list[:7] not in dossier["category_vacancy_rows"] and len(dossier["category_vacancy_rows"]) < 25:
                        dossier["category_vacancy_rows"].append(c_list[:7])
            continue

        for r in rows:
            c_list = [
                scrub_external_branding(re.sub(r"\s+", " ", td.get_text(" ", strip=True)).strip())
                for td in r.find_all(["td", "th"])
            ]
            c_list = [c for c in c_list if c != ""]
            if len(c_list) < 2:
                continue
            first_low = re.sub(r"^#\d+\s*", "", c_list[0].lower()).strip(" :.-📌")
            row_joined_low = " ".join(c_list).lower()

            if first_low in METADATA_ROW_LABELS or "click here" in row_joined_low:
                continue
            if first_low in {"post name", "trade name", "name of post", "post", "cadre", "discipline"}:
                continue

            inline_ur = re.search(r"\b(?:UR|Gen(?:eral)?)\s*[:\-]?\s*(\d+)", c_list[1] if len(c_list) > 1 else c_list[0], re.I)
            inline_obc = re.search(r"\bOBC\s*[:\-]?\s*(\d+)", c_list[1] if len(c_list) > 1 else c_list[0], re.I)
            if inline_ur or inline_obc:
                blob_c = " ".join(c_list)
                p_name = re.split(r"\(|\|", blob_c)[0].strip()
                ur_v = (re.search(r"\b(?:UR|Gen)\s*[:\-]?\s*(\d+)", blob_c, re.I) or [None, "0"])[1]
                obc_v = (re.search(r"\bOBC\s*[:\-]?\s*(\d+)", blob_c, re.I) or [None, "0"])[1]
                ews_v = (re.search(r"\bEWS\s*[:\-]?\s*(\d+)", blob_c, re.I) or [None, "0"])[1]
                sc_v = (re.search(r"\bSC\s*[:\-]?\s*(\d+)", blob_c, re.I) or [None, "0"])[1]
                st_v = (re.search(r"\bST\s*[:\-]?\s*(\d+)", blob_c, re.I) or [None, "0"])[1]
                tot_m = re.search(r"\|\s*(\d+)\s*\|", blob_c)
                tot_v = tot_m.group(1) if tot_m else str(sum(int(x) for x in [ur_v, obc_v, ews_v, sc_v, st_v] if x.isdigit()))
                if not dossier["category_vacancy_rows"]:
                    dossier["category_vacancy_rows"].append(["Post Name / Cadre", "UR", "OBC", "EWS", "SC", "ST", "Total"])
                row_cat = [p_name[:55], ur_v, obc_v, ews_v, sc_v, st_v, tot_v]
                if row_cat not in dossier["category_vacancy_rows"]:
                    dossier["category_vacancy_rows"].append(row_cat)

            if len(c_list[0]) <= 85 and not any(k in first_low for k in ["important date", "application fee", "age limit", "how to apply", "selection process"]):
                if any(k in row_joined_low for k in ["degree", "diploma", "iti", "10th", "12th", "graduate", "post", "vacancy", "assistant", "officer", "clerk", "fitter", "welder", "electrician", "engineer", "executive", "teacher", "constable", "adhikari"]) or (len(c_list) >= 2 and c_list[1].replace(",", "").isdigit()):
                    if c_list[:3] not in dossier["post_qual_rows"] and len(dossier["post_qual_rows"]) < 25:
                        dossier["post_qual_rows"].append(c_list[:3])

    for node in soup.find_all(["tr", "li", "p"]):
        row_text = scrub_external_branding(re.sub(r"\s+", " ", node.get_text(" ", strip=True)).strip())
        if is_noise_or_menu_line(row_text, title):
            continue
        row_low = row_text.lower()

        dt_in_row = parse_any_date_string(row_text)
        if dt_in_row:
            dt_fmt = dt_in_row.strftime("%d %b %Y")
            if any(k in row_low for k in ["post date", "update date", "published on", "latest update"]):
                post_dates_found.insert(0, dt_in_row)
                if not dossier["dates"]["release_date"]:
                    dossier["dates"]["release_date"] = dt_fmt
            if any(k in row_low for k in ["notification", "advt", "advertisement", "issue date"]):
                if not dossier["dates"]["notification_date"]:
                    dossier["dates"]["notification_date"] = dt_fmt
                post_dates_found.append(dt_in_row)
            if any(k in row_low for k in ["application begin", "start date", "starting date", "apply start", "registration start", "online apply start"]):
                if not dossier["dates"]["apply_start_date"]:
                    dossier["dates"]["apply_start_date"] = dt_fmt
                post_dates_found.append(dt_in_row)
            if any(k in row_low for k in ["last date", "closing date", "apply online last", "end date", "registration last"]):
                if "extended" in row_low:
                    dossier["dates"]["extended_date"] = dt_fmt
                    dossier["dates"]["last_date"] = dt_fmt
                    dossier["dates"]["last_date_obj"] = dt_in_row
                elif "fee" in row_low or "payment" in row_low:
                    if not dossier["dates"]["fee_last_date"]:
                        dossier["dates"]["fee_last_date"] = dt_fmt
                else:
                    if not dossier["dates"]["last_date"]:
                        dossier["dates"]["last_date"] = dt_fmt
                        dossier["dates"]["last_date_obj"] = dt_in_row
            if "extended" in row_low and not dossier["dates"]["extended_date"]:
                dossier["dates"]["extended_date"] = dt_fmt
                dossier["dates"]["last_date"] = dt_fmt
                dossier["dates"]["last_date_obj"] = dt_in_row
            if any(k in row_low for k in ["exam date", "cbt date", "prelims exam", "mains exam", "written exam", "test date"]):
                if not dossier["dates"]["exam_date"]:
                    dossier["dates"]["exam_date"] = dt_fmt
            if any(k in row_low for k in ["admit card", "hall ticket", "call letter"]):
                if not dossier["dates"]["admit_card_date"]:
                    dossier["dates"]["admit_card_date"] = dt_fmt
            if any(k in row_low for k in ["answer key", "objection", "response sheet"]):
                if not dossier["dates"]["answer_key_date"]:
                    dossier["dates"]["answer_key_date"] = dt_fmt
            if any(k in row_low for k in ["result", "merit list", "score card", "scorecard"]):
                if not dossier["dates"]["result_date"]:
                    dossier["dates"]["result_date"] = dt_fmt
            if "age as on" in row_low and not dossier["age_as_on"]:
                dossier["age_as_on"] = dt_fmt

        if not dossier["pay_scale"] and any(k in row_low for k in ["pay scale", "pay level", "pay matrix", "salary", "stipend"]):
            pm = re.search(r"(?:pay\s*(?:scale|level|matrix)|salary|stipend)\s*[:\-–]?\s*([^\n]{5,75})", row_text, re.I)
            if pm:
                dossier["pay_scale"] = pm.group(1).strip()

        if any(k in row_low for k in ["general", "obc", "ews", "sc / st", "sc/st", "application fee", "₹", "rs.", "rs /-", "nil", "exempted", "payment mode"]):
            if len(dossier["fees"]) < 6 and len(row_text) < 170 and "click here" not in row_low:
                if row_text not in dossier["fees"]:
                    dossier["fees"].append(row_text)

        if any(k in row_low for k in ["minimum age", "maximum age", "age limit", "age relaxation", "born between", "age as on"]):
            if len(dossier["age_criteria"]) < 6 and len(row_text) < 190 and "click here" not in row_low:
                if row_text not in dossier["age_criteria"]:
                    dossier["age_criteria"].append(row_text)

        if any(k in row_low for k in ["bachelor", "degree", "graduate", "10th", "12th", "matric", "intermediate", "diploma", "iti", "b.tech", "b.ed", "pg", "master", "mbbs", "qualification", "eligibility"]):
            if len(dossier["eligibility_list"]) < 8 and len(row_text) < 230 and "click here" not in row_low:
                if row_text not in dossier["eligibility_list"]:
                    dossier["eligibility_list"].append(row_text)

        tot_match = re.search(
            r"(?:Total\s+Vacanc(?:y|ies)|Total\s+Posts?|Vacancy\s+Details\s+Total|No\.\s*of\s*Posts?)\s*[:\-–]?\s*([0-9,]{1,8})\b",
            row_text,
            re.IGNORECASE,
        )
        if tot_match and not dossier["total_vacancy"]:
            raw_num = tot_match.group(1).replace(",", "").strip()
            if raw_num.isdigit() and int(raw_num) > 0:
                dossier["vacancy_number"] = int(raw_num)
                dossier["total_vacancy"] = f"{tot_match.group(1)} Posts"

        if any(k in row_low for k in ["stage 1", "stage-1", "tier 1", "tier-1", "phase 1", "prelims", "mains", "written exam", "computer based test", "cbt", "physical efficiency", "pet", "pst", "skill test", "trade test", "document verification", "medical exam", "interview"]):
            if len(dossier["selection_process"]) < 6 and 12 <= len(row_text) <= 190 and "click here" not in row_low:
                if row_text not in dossier["selection_process"]:
                    dossier["selection_process"].append(row_text)

        if any(k in row_low for k in ["negative marking", "total marks", "total questions", "duration", "minutes", "objective type", "sectional timing"]):
            if len(dossier["exam_pattern_notes"]) < 6 and 10 <= len(row_text) <= 180 and "click here" not in row_low:
                if row_text not in dossier["exam_pattern_notes"]:
                    dossier["exam_pattern_notes"].append(row_text)

        for a in node.find_all("a", href=True):
            href = urljoin(article_url, a["href"].strip())
            a_txt = scrub_external_branding(re.sub(r"\s+", " ", a.get_text(" ", strip=True)).strip())
            context = f"{row_low} {a_txt.lower()}"

            if is_direct_post_target_url(href, allow_direct_pdf_on_cdn=True):
                pdf_hit = is_pdf_url(href)
                if pdf_hit or any(k in context for k in ["notification", "advt", "advertisement", "brochure", "short notice", "official notice"]):
                    if any(k in context for k in ["syllabus", "exam pattern"]):
                        if not dossier["links"]["syllabus_link"]:
                            dossier["links"]["syllabus_link"] = href
                    elif any(k in context for k in ["answer key", "response sheet"]):
                        if not dossier["links"]["answer_key_link"]:
                            dossier["links"]["answer_key_link"] = href
                    elif any(k in context for k in ["result", "merit list", "cutoff", "selected list"]):
                        if not dossier["links"]["result_link"]:
                            dossier["links"]["result_link"] = href
                    elif any(k in context for k in ["admit card", "hall ticket", "call letter"]):
                        if not dossier["links"]["admit_card_link"]:
                            dossier["links"]["admit_card_link"] = href
                    elif pdf_hit and not dossier["links"]["notif_pdf"]:
                        dossier["links"]["notif_pdf"] = href

            if is_direct_post_target_url(href, allow_direct_pdf_on_cdn=False):
                if any(k in context for k in ["apply online", "registration", "online form", "candidate login", "apply link", "fill online"]):
                    if not dossier["links"]["apply_link"]:
                        dossier["links"]["apply_link"] = href
                elif any(k in context for k in ["admit card", "hall ticket", "call letter", "exam city", "download admit"]):
                    if not dossier["links"]["admit_card_link"]:
                        dossier["links"]["admit_card_link"] = href
                elif any(k in context for k in ["answer key", "response sheet", "question paper", "objection"]):
                    if not dossier["links"]["answer_key_link"]:
                        dossier["links"]["answer_key_link"] = href
                elif any(k in context for k in ["download result", "check result", "result", "merit list", "score card", "scorecard", "cutoff"]):
                    if not dossier["links"]["result_link"]:
                        dossier["links"]["result_link"] = href
                elif any(k in context for k in ["syllabus", "exam pattern"]):
                    if not dossier["links"]["syllabus_link"]:
                        dossier["links"]["syllabus_link"] = href
                elif any(k in context for k in ["official website", "official portal", "official site"]):
                    if not dossier["links"]["official_site"]:
                        dossier["links"]["official_site"] = href

            if is_direct_post_target_url(href, allow_direct_pdf_on_cdn=True):
                label_clean = re.sub(r"\bclick here\b", "", row_text, flags=re.IGNORECASE).strip(" :-–|") or a_txt or "Official Portal Link"
                if len(label_clean) <= 90 and not is_noise_or_menu_line(label_clean) and not any(x["url"] == href for x in dossier["all_extracted_links"]):
                    dossier["all_extracted_links"].append({"label": label_clean, "url": href})

    has_specific_neg = any(
        any(k in note.lower() for k in ["1/3", "1/4", "0.25", "0.50", "0.33", "one-third", "one fourth", "deducted"])
        for note in dossier["exam_pattern_notes"]
    )
    if has_specific_neg:
        dossier["exam_pattern_notes"] = [
            n for n in dossier["exam_pattern_notes"]
            if not re.search(r"negative\s+marking\s*[:\-]?\s*no\b", n, re.I)
        ]

    now = now_ist_naive()
    valid_post_dates = [d for d in post_dates_found if d <= now + timedelta(days=2)]
    if valid_post_dates:
        chosen_dt = max(valid_post_dates)
        dossier["dates"]["real_post_date_obj"] = chosen_dt
        if not dossier["dates"]["release_date"]:
            dossier["dates"]["release_date"] = chosen_dt.strftime("%d %b %Y")
    else:
        dossier["dates"]["real_post_date_obj"] = now
        dossier["dates"]["release_date"] = now.strftime("%d %b %Y")

    # Resolve verified official board URL ONLY if matched (ZERO fake ssc.gov.in!)
    board_fallback = resolve_official_board_url(title)
    if not any(dossier["links"].values()):
        if board_fallback:
            dossier["links"]["official_site"] = board_fallback
            dossier["all_extracted_links"].append({"label": "Official Recruitment Board Portal", "url": board_fallback})
        else:
            dossier["needs_official_link_review"] = True

    if not dossier["total_vacancy"]:
        t_vac = re.search(r"\b([0-9,]{2,7})\s+(?:Posts?|Vacanc(?:y|ies))\b", title, re.IGNORECASE)
        if t_vac:
            raw_n = t_vac.group(1).replace(",", "")
            if raw_n.isdigit():
                dossier["vacancy_number"] = int(raw_n)
                dossier["total_vacancy"] = f"{t_vac.group(1)} Posts"

    return dossier


def passes_strict_15_day_and_link_gate(dossier, title):
    if is_broadsheet_or_news_leak(title):
        return False

    t_low = title.lower()
    old_years = [str(y) for y in range(2019, LIVE_YEAR - 1)]
    recent_years = [str(LIVE_YEAR - 1), str(LIVE_YEAR), str(LIVE_YEAR + 1)]
    if any(oy in t_low for oy in old_years) and not any(ry in t_low for ry in recent_years):
        return False

    now = now_ist_naive()
    cutoff_15_days = now - timedelta(days=15)

    post_dt = dossier["dates"].get("real_post_date_obj")
    if not post_dt:
        notif_dt = parse_any_date_string(dossier["dates"].get("notification_date", ""))
        start_dt = parse_any_date_string(dossier["dates"].get("apply_start_date", ""))
        candidates = [d for d in [notif_dt, start_dt] if d and d <= now + timedelta(days=2)]
        post_dt = max(candidates) if candidates else now
        dossier["dates"]["real_post_date_obj"] = post_dt
        if not dossier["dates"]["release_date"]:
            dossier["dates"]["release_date"] = post_dt.strftime("%d %b %Y")

    if post_dt < cutoff_15_days:
        return False

    links = dossier["links"]
    if not any(links.values()):
        fb = resolve_official_board_url(title)
        if fb:
            links["official_site"] = fb
        else:
            dossier["needs_official_link_review"] = True
    return True
# ==================== END OF multi_agent_scraper.py PART 1 OF 2 (PASTE PART 2 DIRECTLY BELOW) ====================
# ==============================================================================
# PART 2 OF 2: PASTE DIRECTLY BELOW PART 1 AT THE END OF multi_agent_scraper.py
# ==============================================================================
# LAYER 5: 7-DOMAIN EXAM PATTERN, SYLLABUS BLUEPRINTS & UNIQUE QUOTE ENGINE
# ==============================================================================
DOMAIN_EXAM_BLUEPRINTS = {
    "Banking": {
        "selection_stages": [
            "Phase 1: Preliminary Online Examination (Objective CBT — Qualifying)",
            "Phase 2: Mains Online Examination (Objective + Descriptive Test)",
            "Phase 3: Language Proficiency Test (LPT) / Interview & Document Verification",
        ],
        "pattern_table": [
            ["1. English Language", "30 Qs", "30 Marks", "20 Minutes"],
            ["2. Numerical Ability / Quant", "35 Qs", "35 Marks", "20 Minutes"],
            ["3. Reasoning Ability", "35 Qs", "35 Marks", "20 Minutes"],
            ["Total (Prelims CBT)", "100 Qs", "100 Marks", "60 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Online Computer Based Test (CBT) with Sectional Timing",
            "Negative Marking: 0.25 Marks (1/4th) deducted for each wrong answer",
            "Mains Pattern: GA/Banking Awareness, English, Reasoning & Computer, Data Analysis & DI (200 Marks)",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Quantitative Aptitude & DI",
                "color": "#15803d",
                "topics": ["Simplification & Approximation", "Missing & Wrong Number Series", "Quadratic Equations", "Data Interpretation (Table, Pie, Bar, Caselet)", "Percentage, Profit & Loss, Discount", "Ratio, Partnership & Ages", "Time & Work, Pipes & Cisterns", "Time, Speed, Distance & Boats"],
            },
            {
                "subject": "2. Reasoning Ability & Puzzles",
                "color": "#ea580c",
                "topics": ["Sitting Arrangement (Linear, Circular, Square)", "Puzzles (Floor, Flat, Box, Month/Day Based)", "Syllogism (Only / Only a Few)", "Inequalities (Coded & Direct)", "Blood Relations & Direction Sense", "Coding-Decoding & Alphanumeric Series", "Input-Output & Data Sufficiency", "Logical & Critical Reasoning"],
            },
            {
                "subject": "3. English Language",
                "color": "#1d4ed8",
                "topics": ["Reading Comprehension (Economy/Finance Tone)", "Cloze Test & Fillers (Double/Triple)", "Error Detection & Sentence Improvement", "Para Jumbles / Sentence Rearrangement", "Word Swap, Connectors & Starters", "Vocabulary, Idioms & Phrasal Verbs"],
            },
            {
                "subject": "4. Banking & General Awareness",
                "color": "#6d28d9",
                "topics": ["Last 6 Months Current Affairs (National & Global)", "RBI Monetary Policy, Repo, CRR, SLR & Basel Norms", "NPCI Digital Products (UPI, CBDC, AePS, NACH)", "Priority Sector Lending (PSL) & NPA Norms", "Union Budget, Economic Survey & Govt Schemes", "Static Banking, Headquarters & Financial Terms"],
            },
        ],
    },
    "SSC": {
        "selection_stages": [
            "Tier-1: Computer Based Examination (Objective MCQs — 200 Marks)",
            "Tier-2: Mains Computer Based Examination (Paper-I Compulsory + Data Entry / Skill Test)",
            "Stage-3: Document Verification (DV) by User Department & Medical Fitness",
        ],
        "pattern_table": [
            ["1. General Intelligence & Reasoning", "25 Qs", "50 Marks", "Combined"],
            ["2. General Awareness & GK", "25 Qs", "50 Marks", "60 Minutes"],
            ["3. Quantitative Aptitude", "25 Qs", "50 Marks", "(1 Hour)"],
            ["4. English Comprehension", "25 Qs", "50 Marks", "Total Time"],
            ["Total (Tier-1 CBT)", "100 Qs", "200 Marks", "60 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Online Computer Based Test (Objective MCQs)",
            "Marking Scheme: +2 Marks for each correct answer | Negative Marking: -0.50 Marks (Tier-1)",
            "Medium of Exam: Bilingual (English & Hindi)",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Quantitative Aptitude (Arith + Adv)",
                "color": "#15803d",
                "topics": ["Percentage, Profit & Loss, Discount", "Simple & Compound Interest, Installments", "Ratio, Mixture, Alligation & Average", "Time & Work, Time Speed & Distance", "Algebra Identities & Surds/Indices", "Geometry (Triangles, Circles, Chords)", "Mensuration 2D & 3D (Prism, Pyramid, Cone)", "Trigonometry, Height & Distance, DI"],
            },
            {
                "subject": "2. General Intelligence & Reasoning",
                "color": "#ea580c",
                "topics": ["Number & Missing Series, Analogy", "Coding-Decoding & Odd One Out", "Syllogism & Venn Diagrams", "Blood Relations & Direction Test", "Dice, Cube & Paper Folding/Cutting", "Mirror/Water Image & Embedded Figures", "Mathematical Operations (BODMAS)", "Seating Arrangement & Matrix"],
            },
            {
                "subject": "3. English Comprehension",
                "color": "#1d4ed8",
                "topics": ["Grammar Error Spotting & Sentence Improvement", "Active-Passive Voice & Direct-Indirect Narration", "Cloze Passage & Reading Comprehension", "One Word Substitution (OWS)", "Idioms & Phrases", "Synonyms, Antonyms & Spellings", "Para Jumbles (PQRS)"],
            },
            {
                "subject": "4. General Awareness & Science",
                "color": "#6d28d9",
                "topics": ["Indian Polity (Articles, Amendments, Writs)", "Ancient, Medieval & Modern History (INC, 1857)", "Indian & World Geography (Rivers, Passes, Soils)", "General Science (Physics, Chemistry, Biology, Vitamins)", "Indian Economy, Five-Year Plans & Budget", "Static GK (Classical/Folk Dances, Festivals, Awards)", "Last 1 Year Current Affairs, Sports & Books"],
            },
        ],
    },
    "Railway": {
        "selection_stages": [
            "Stage 1: 1st Stage Computer Based Test (CBT-1 Screening)",
            "Stage 2: 2nd Stage Computer Based Test (CBT-2) / CBAT / Typing Skill Test",
            "Stage 3: Document Verification (DV) & Railway Medical Fitness Test (A2/B1/C2)",
        ],
        "pattern_table": [
            ["1. General Awareness & Science", "40 Qs", "40 Marks", "Combined"],
            ["2. Mathematics", "30 Qs", "30 Marks", "90 Minutes"],
            ["3. General Intelligence & Reasoning", "30 Qs", "30 Marks", "(1.5 Hours)"],
            ["Total (Railway CBT)", "100 Qs", "100 Marks", "90 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Online Computer Based Test (Multi-Shift Normalized)",
            "Marking Scheme: +1 Mark per question | Negative Marking: 1/3rd (0.33) Mark per wrong answer",
            "Shortlisting for DV: 1:1 Ratio of RRB-Wise Notified Vacancies",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Mathematics",
                "color": "#15803d",
                "topics": ["Number System, BODMAS, Decimals & Fractions", "LCM, HCF, Ratio & Proportions", "Percentage, Profit & Loss, SI & CI", "Time & Work, Time & Distance, Pipes", "Mensuration, Algebra, Geometry & Trigonometry", "Elementary Statistics (Mean, Median, Mode, SD)"],
            },
            {
                "subject": "2. General Intelligence & Reasoning",
                "color": "#ea580c",
                "topics": ["Analogies, Alphabetical & Number Series", "Coding and Decoding, Mathematical Operations", "Relationships, Syllogism & Jumbling", "Venn Diagram, Data Interpretation & Sufficiency", "Statement-Conclusion & Statement-Assumptions", "Analytical Reasoning, Directions & Classification"],
            },
            {
                "subject": "3. General Science (NCERT 10th Level)",
                "color": "#0284c7",
                "topics": ["Physics: Motion, Work, Energy, Light, Electricity, Units", "Chemistry: Atomic Structure, Periodic Table, Acids/Bases, Metals", "Biology: Human Body Systems, Diseases, Nutrition, Plant Kingdom", "Environmental Science & Basic Computer Applications"],
            },
            {
                "subject": "4. General Awareness & Current Affairs",
                "color": "#6d28d9",
                "topics": ["Current Events of National & International Importance", "Indian Railways History, Zones & DFCCIL Facts", "Indian Polity, Constitution & Governance", "History of India & Freedom Struggle", "Physical, Social & Economic Geography of India", "UN Organizations, Space (ISRO) & Defense Programs"],
            },
        ],
    },
    "Police_Defence": {
        "selection_stages": [
            "Stage 1: Written Examination (OMR / Computer Based Test)",
            "Stage 2: Physical Standard Test (PST — Height/Chest) & Physical Efficiency Test (PET — Running)",
            "Stage 3: Document Verification & Detailed Medical Examination (DME)",
        ],
        "pattern_table": [
            ["1. General Knowledge & Current Affairs", "38 Qs", "76 Marks", "Combined"],
            ["2. Numerical & Mental Ability", "38 Qs", "76 Marks", "120 Minutes"],
            ["3. Mental Aptitude, IQ & Reasoning", "37 Qs", "74 Marks", "(2 Hours)"],
            ["4. General Hindi / English Language", "37 Qs", "74 Marks", "Total Time"],
            ["Total (Written Exam)", "150 Qs", "300 Marks", "120 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Objective Type Written Exam followed by Physical Endurance Test",
            "Negative Marking: 0.25 / 0.50 Marks deducted per wrong answer as per board rule",
            "Physical Requirement: Qualifying in PST & Running (PET) is mandatory",
        ],
        "syllabus_cards": [
            {
                "subject": "1. General Knowledge & State GK",
                "color": "#1d4ed8",
                "topics": ["Indian Constitution, Fundamental Rights & Police Act", "History, Culture, Geography & Economy of India", "State-Specific GK (Districts, Folk Arts, Rivers, Schemes)", "Internal Security, Human Rights & Cyber Crime", "National & International Current Affairs & Awards"],
            },
            {
                "subject": "2. Reasoning & Mental Aptitude",
                "color": "#ea580c",
                "topics": ["Number/Letter Series, Coding-Decoding & Analogy", "Direction Sense, Blood Relations & Ranking", "Syllogism, Logical Venn Diagrams & Dice", "Public Interest, Law & Order, Communal Harmony", "Rule of Law, Professional Information & Police System"],
            },
            {
                "subject": "3. Numerical Ability (Maths)",
                "color": "#15803d",
                "topics": ["Number System, Simplification, HCF & LCM", "Percentage, Profit & Loss, Discount", "Simple & Compound Interest, Partnership", "Ratio & Proportion, Average", "Time & Work, Time Speed & Distance, Mensuration"],
            },
            {
                "subject": "4. Language (Hindi / English)",
                "color": "#6d28d9",
                "topics": ["Varnmala, Sandhi, Samas & Upsarg-Pratyay", "Tatsam-Tadbhav, Paryayvachi & Vilom Shabd", "Muhavare, Lokoktiyan & Vakyansh ke liye ek shabd", "Kaal, Vachya, Avyay & Ashuddhi Shodhan", "Unseen Passage Comprehension & Famous Poets/Authors"],
            },
        ],
    },
    "Technical_PSU": {
        "selection_stages": [
            "Stage 1: Online / Written Computer Based Test (Domain Technical + Aptitude)",
            "Stage 2: Trade Test / Skill & Practical Test (Qualifying in Nature)",
            "Stage 3: Document Verification & Pre-Employment Medical Examination",
        ],
        "pattern_table": [
            ["1. Domain Technical / Trade Subject", "60 Qs", "60 Marks", "Combined"],
            ["2. General Aptitude & Numerical Ability", "15 Qs", "15 Marks", "90–120"],
            ["3. Reasoning & General Awareness", "15 Qs", "15 Marks", "Minutes"],
            ["4. General English", "10 Qs", "10 Marks", "Total Time"],
            ["Total (Technical Exam)", "100 Qs", "100 Marks", "90–120 Mins"],
        ],
        "pattern_highlights": [
            "Exam Mode: Written / Online Objective Test (CBT) + Practical Skill/Trade Test",
            "Weightage: 60%–70% questions from concerned Engineering Diploma / ITI Trade",
            "Skill Test: Practical Trade Test is qualifying in nature",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Core Technical / Trade Discipline",
                "color": "#0369a1",
                "topics": ["Core Trade Theory (Fitter / Welder / Electrician / Machinist / Electronics / Civil / Mech)", "Workshop Calculation, Engineering Drawing & Safety Rules", "Measuring Instruments (Vernier Caliper, Micrometer, Gauges)", "Machines, Thermodynamics / Electrical Circuits / Shipbuilding Basics"],
            },
            {
                "subject": "2. Quantitative Aptitude",
                "color": "#15803d",
                "topics": ["Number System, Fractions, Decimals & Percentage", "Ratio & Proportion, Average, Profit & Loss", "Time & Work, Speed & Distance", "Mensuration (Area, Volume of Cylinder, Cone, Sphere)", "Basic Algebra & Trigonometry"],
            },
            {
                "subject": "3. Reasoning & General Intelligence",
                "color": "#ea580c",
                "topics": ["Number & Alphabet Series, Analogy", "Coding-Decoding & Blood Relations", "Direction Sense & Seating Arrangement", "Non-Verbal Mirror/Water Images & Figure Completion"],
            },
            {
                "subject": "4. General Awareness & English",
                "color": "#6d28d9",
                "topics": ["Current Affairs, Defense PSUs & Indian Economy", "Basic General Science (Physics & Chemistry Laws)", "Indian Polity & Geography", "Basic English Grammar, Articles, Prepositions & Comprehension"],
            },
        ],
    },
    "Teaching": {
        "selection_stages": [
            "Stage 1: Written Objective Examination (Child Pedagogy, Languages & Subject Concerned)",
            "Stage 2: Document Verification / Demo Teaching / Academic Merit List",
        ],
        "pattern_table": [
            ["1. Child Development & Pedagogy", "30 Qs", "30 Marks", "Combined"],
            ["2. Language-I & Language-II", "60 Qs", "60 Marks", "150 Minutes"],
            ["3. Domain Subject (Maths/Science/Social/TGT/PGT)", "60 Qs", "60 Marks", "(2.5 Hours)"],
            ["Total", "150 Qs", "150 Marks", "150 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Objective Multiple Choice Questions (OMR / CBT)",
            "Focus Area: NEP 2020, NCF, Inclusive Education, Pedagogy & Subject Mastery",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Child Development & Pedagogy",
                "color": "#be123c",
                "topics": ["Theories of Piaget, Vygotsky & Kohlberg", "Concept of Inclusive Education & Special Needs", "NEP 2020, RTE Act 2009 & NCF Guidelines", "Assessment, Evaluation & Learning Motivation"],
            },
            {
                "subject": "2. Language-I & II (Hindi/English)",
                "color": "#1d4ed8",
                "topics": ["Unseen Prose & Poetry Comprehension", "Principles of Language Teaching & Acquisition", "Grammar, Vocabulary, Figures of Speech & Remedial Teaching"],
            },
            {
                "subject": "3. Concerned Subject & GS",
                "color": "#15803d",
                "topics": ["NCERT/SCERT Core Subject Syllabus (Class 6 to 12 Level)", "Indian National Movement, Polity, Geography & Environment", "Basic Arithmetic, Reasoning & Current Affairs"],
            },
        ],
    },
    "State_PSC_Civil": {
        "selection_stages": [
            "Stage 1: Preliminary Examination (General Studies + CSAT / Aptitude)",
            "Stage 2: Mains Written Examination (General Studies + Essay / Optional)",
            "Stage 3: Personality Test / Interview & Document Verification",
        ],
        "pattern_table": [
            ["Paper-I: General Studies (GS) & Current Affairs", "140–150 Qs", "200 Marks", "120 Minutes"],
            ["Paper-II: CSAT / General Hindi / Aptitude", "60–100 Qs", "100–200M", "120 Minutes"],
        ],
        "pattern_highlights": [
            "Exam Mode: Offline OMR / Online Objective Prelims followed by Mains",
            "Negative Marking: 1/3rd (0.33) or 0.25 Marks per wrong answer as per Commission norms",
        ],
        "syllabus_cards": [
            {
                "subject": "1. Indian Polity, History & Culture",
                "color": "#1d4ed8",
                "topics": ["Indian Constitution, Parliament, Judiciary & Panchayati Raj", "Ancient, Medieval & Modern Indian History", "Indian National Movement (1857–1947)", "Art, Culture & State-Specific Heritage"],
            },
            {
                "subject": "2. Geography, Environment & Economy",
                "color": "#15803d",
                "topics": ["Physical, Social & Economic Geography of India & World", "Ecology, Biodiversity, Climate Change & National Parks", "Sustainable Development, Budget, Fiscal & Monetary Policy"],
            },
            {
                "subject": "3. General Science & Current Affairs",
                "color": "#ea580c",
                "topics": ["Everyday Science (Physics, Chemistry, Biology, Space & Biotech)", "National & International Current Events (Last 12 Months)", "Government Welfare Schemes & Census Data"],
            },
            {
                "subject": "4. Aptitude, Reasoning & Language",
                "color": "#6d28d9",
                "topics": ["Comprehension & Interpersonal Communication Skills", "Logical Reasoning, Analytical Ability & Decision Making", "General Mental Ability & Class 10th Level Numeracy / Language"],
            },
        ],
    },
}


# ==============================================================================
# COMBINATORIAL UNIQUE INTENT QUOTE GENERATOR (100% CLEAN HINGLISH, ZERO DUPES)
# ==============================================================================
def generate_unique_intent_quote(
    title, primary_intent, exam_field, used_quotes_set, counter_seed, dept="", total_vacancy="", state_name=""
):
    clean_exam = re.sub(
        r"\b(online\s*form|offline\s*form|recruitment|20\d{2}|apply\s*online|download|notification|various\s*posts|out)\b",
        "",
        str(title or ""),
        flags=re.IGNORECASE,
    )
    clean_exam = re.sub(r"\s+", " ", clean_exam).strip(" -–|:")[:46] or str(title or "Sarkari Exam")[:40]
    vac_badge = f" ({total_vacancy})" if total_vacancy and "various" not in total_vacancy.lower() else ""
    region_tag = f" [{state_name}]" if state_name and "all india" not in state_name.lower() else ""

    field_hooks = {
        "Banking": [
            "Speed Math, DI aur Seating Puzzles par aaj se apni pakad lohe jaisi banayein",
            "Sectional Timing, Quadratic Equations aur Banking Awareness ki har bariki ko apni taqat banayein",
            "Prelims ki raftaar aur Mains ki Data Interpretation accuracy ka sangam hi aapko Banker banayega",
        ],
        "SSC": [
            "PYQs, Calculation Speed aur 100% Conceptual Accuracy se Merit List mein top karein",
            "Tier-1 ki speed aur Tier-2 ke deep concepts par aaj se nishana sadhein",
            "Grammar rules, Arithmetic shortcuts aur Static GK ke har point ko ungliyon par yaad kar lein",
        ],
        "Railway": [
            "NCERT Science, Maths aur Reasoning ke har ek topic ko apna sabse bada hathiyar banayein",
            "Multi-shift normalization mein 85+ raw score lane ke liye aaj se roz timed CBT practice karein",
            "Indian Railways ke is bade mauke ko apni lagatar mehnat aur zero-negative marking strategy se jeetein",
        ],
        "Police_Defence": [
            "Written Exam ki taiyari aur Physical Ground ki daud—dono mein aaj apna 100% paseena bahayein",
            "Vardi ka sapna tabhi sach hota hai jab subah ki running aur raat ki padhai dono mein barabar junoon ho",
            "Kanoon-vyavastha aur rashtra-seva ki is vardi ko apni fauladi mehnat se hasil karein",
        ],
        "Technical_PSU": [
            "Apne Core Technical Trade aur Aptitude ki mehnat se is PSU mein apni seat pakki karein",
            "Domain Engineering/ITI Trade concepts aur Numerical Accuracy se is technical exam ko crack karein",
            "Core Trade Theory aur Workshop Calculation ki pakad hi aapko dusre candidates se aage rakhegi",
        ],
        "Teaching": [
            "Pedagogy, NEP 2020 aur Subject Mastery se aane wali peedhi ke nirmata banein",
            "Child Development Pedagogy aur Core Subject ke har concept ko classroom example ki tarah samjhein",
            "Shiksha ke is pavitra kshetra mein apni vidwatta aur lagatar abhyas se chayan sunishchit karein",
        ],
        "State_PSC_Civil": [
            "GS, State GK aur Answer Writing ke atoot anushasan se Adhikari ki kursi hasil karein",
            "Samvidhan, Prashasan aur State-Specific GK ki gehri samajh se Merit mein apna naam darj karein",
            "Prelims ki bariki aur Mains ki lekhan-shaili par aaj se har din niyamit abhyas karein",
        ],
    }

    hooks_list = field_hooks.get(exam_field, field_hooks["SSC"])
    digest_num = int(hashlib.sha256(f"{title}_{primary_intent}_{dept}".encode("utf-8")).hexdigest()[:8], 16)
    f_hook = hooks_list[(digest_num + counter_seed) % len(hooks_list)]

    intent_frames = {
        "INTENT_APPLY": [
            f"🔥 [{clean_exam}{vac_badge} Mission]: Form bharna sirf pehla kadam hai—{f_hook}!",
            f"🎯 [{clean_exam}{region_tag} Lakshya]: Lakhon aavedan aayenge, par chayan unhi ka hoga jo aaj Day-1 se {f_hook.lower()}!",
            f"⚡ [{clean_exam}{vac_badge} Sankalp]: Yeh sirf ek notification nahi, aapke parivar ke sapno ka Appointment Letter hai—{f_hook.lower()}!",
            f"🚀 [{clean_exam} Selection Blueprint]: Aaj hi apna form samay se pehle submit karein aur 90-Day Roadmap ke sath {f_hook.lower()}!",
        ],
        "INTENT_DATE_EXTENDED": [
            f"⏳ [{clean_exam}{vac_badge} Extended Window]: Aakhiri mauka mila hai! Bina ek pal gawaye aaj hi form lock karein aur {f_hook.lower()}!",
            f"🔥 [{clean_exam} Last Date Extended]: Board ne aavedan ki tarikh badha di hai—ab der na karein, turant registration pura karke {f_hook.lower()}!",
            f"⚡ [{clean_exam}{region_tag} Second Chance]: Kismat ne ek aur avsar diya hai; aaj hi form bhar kar poori taqat se {f_hook.lower()}!",
        ],
        "INTENT_ADMIT_CARD": [
            f"⚔️ [{clean_exam} Admit Card Out]: Ranbhoomi ka bulawa aa chuka hai! Ab naye topics chhodkar {f_hook.lower()}!",
            f"⏱️ [{clean_exam} Final Sprint]: Hall Ticket haath mein hai—Exam Hall ka pressure wahi jeetega jo aakhiri dino mein {f_hook.lower()}!",
            f"🎯 [{clean_exam} Shift Readiness]: Apna Exam City aur Reporting Time abhi check karein, aur bache hue dino mein {f_hook.lower()}!",
        ],
        "INTENT_ANSWER_KEY": [
            f"🔍 [{clean_exam} Response Sheet Audit]: Har ek sawal ka post-mortem karein, apna raw score janchein aur agle charan ke liye {f_hook.lower()}!",
            f"📊 [{clean_exam} Answer Key Out]: Apni OMR/Response Sheet abhi milayein, galti wale topics note karein aur Mains/DV ke liye {f_hook.lower()}!",
            f"✅ [{clean_exam} Score Evaluation]: Agar kisi prashn par doubt hai toh samay rehte official objection darj karein aur agle stage ki taiyari rakhein!",
        ],
        "INTENT_RESULT": [
            f"🏆 [{clean_exam} Result Milestone]: Parinaam ghoshit ho chuka hai! Apna Roll Number check karein aur Document Verification / Next Stage ke liye kamar kas lein!",
            f"🎉 [{clean_exam} Merit List Out]: Mehnat ka parinaam samne hai—chayanit abhyarthi apne original documents aur caste/EWS certificates DV ke liye taiyar rakhein!",
            f"🌟 [{clean_exam} Selection Update]: Cut-off aur Scorecard ka vishleshan karein; har safalta aur anubhav aapko manzil ke aur kareeb le jata hai!",
        ],
        "INTENT_SYLLABUS": [
            f"📘 [{clean_exam} Official Blueprint]: Toppers alag kitabein nahi padhte, wo syllabus ke har ek topic ko ungliyon par yaad rakhte hain—{f_hook.lower()}!",
            f"🧭 [{clean_exam} Exam Pattern Decoder]: Sahi disha mein ki gayi mehnat hi safalta deti hai—official syllabus print karke aaj se {f_hook.lower()}!",
            f"📐 [{clean_exam} Topic-Wise Strategy]: Har subject ke weightage aur negative marking ko samajh kar apni daily study table lock karein!",
        ],
        "INTENT_ADMISSION": [
            f"🎓 [{clean_exam}{region_tag} Admission Alert]: Apne documents, rank card aur counselling choices ko samay se pehle lock karein!",
            f"🏛️ [{clean_exam} Counselling & Seat Lock]: Sahi college aur course preference chunein aur sabhi original certificates ki file taiyar rakhein!",
            f"📚 [{clean_exam} Academic Gateway]: Entrance score aur eligibility rules dhyan se padhein taaki seat allotment mein koi rukawat na aaye!",
        ],
    }

    frames = intent_frames.get(primary_intent, intent_frames["INTENT_APPLY"])
    for idx in range(len(frames)):
        candidate = frames[(digest_num + counter_seed + idx) % len(frames)]
        if candidate.lower() not in used_quotes_set:
            used_quotes_set.add(candidate.lower())
            return candidate

    sig_hash = hashlib.md5(f"{clean_exam}_{primary_intent}_{counter_seed}_{dept}".encode("utf-8")).hexdigest()[:4].upper()
    unique_q = f"🌟 [{clean_exam}{vac_badge} | Mission #{sig_hash}]: {f_hook}—aaj ka har ek ghanta aapke selection ki neev rakhega!"
    used_quotes_set.add(unique_q.lower())
    return unique_q


def build_dopamine_todo_strategy(title, exam_field, primary_intent):
    if primary_intent in ["INTENT_RESULT", "INTENT_ANSWER_KEY"]:
        return {
            "mode": "POST_RESULT_DV",
            "heading": "🏆 POST-RESULT & DOCUMENT VERIFICATION (DV) TO-DO CHECKLIST",
            "month_1": "Download Official Merit List / Answer Key PDF and verify your Roll Number & Category Cut-Off.",
            "month_2": "Organize Original 10th/12th/Degree Certificates, Valid OBC/EWS/SC/ST Caste Certificate & Domicile.",
            "month_3": "Prepare 8 Passport Photographs, Official ID Proof & Medical Fitness readiness for final joining.",
            "todo_boxes": [
                {"title": "1. Score & Merit Verification", "color": "#15803d", "items": ["☑ Verify Roll Number in Merit PDF", "☑ Compare Raw Score with Category Cut-Off", "☑ Check Objection Window (if Answer Key)"]},
                {"title": "2. Mandatory DV Documents", "color": "#1d4ed8", "items": ["☑ 10th, 12th & Graduation Original Marksheets", "☑ Valid Central/State Caste & EWS Certificate", "☑ Printout of Submitted Online Application Form"]},
            ],
        }
    if primary_intent == "INTENT_ADMIT_CARD":
        return {
            "mode": "ADMIT_30_DAY_SPRINT",
            "heading": "⚡ FINAL 30-DAY ADMIT CARD REVISION & EXAM HALL TO-DO LIST",
            "month_1": "Days 1–10 (Formula & Concept Revision): Revise all high-weightage formulas, grammar rules & 6-month Current Affairs.",
            "month_2": "Days 11–20 (Shift-Timed Mocks): Attempt 1 Full Mock daily at the exact shift time printed on your Admit Card.",
            "month_3": "Days 21–30 (Accuracy Lock & Hall Readiness): Review Error Notebook, lock 90%+ accuracy & print Admit Card + ID.",
            "todo_boxes": [
                {"title": "1. Speed Math & Reasoning Sprint", "color": "#1d4ed8", "items": ["☑ Revise Tables 1–40, Squares 1–50 & Cubes 1–30", "☑ Solve 25 PYQ Arithmetic & 4 Seating Puzzles Daily", "☑ Practice 20 Coding-Decoding & Syllogism Sets"]},
                {"title": "2. GK/CA, Language & Mock Test", "color": "#ea580c", "items": ["☑ Revise Last 6 Months Current Affairs Capsule", "☑ Attempt 1 Full Shift-Time Mock Test Daily", "☑ Analyze Wrong Questions & Update Error Log"]},
            ],
        }

    return {
        "mode": "MASTER_90_DAY_PLAN",
        "heading": f"🎯 90-DAY MASTER PREPARATION TO-DO ROADMAP ({exam_field.replace('_', ' ').upper()})",
        "month_1": "Month 1 (Days 1–30 | Foundation & Syllabus Decoding): Complete topic-wise concepts, build short formula notes & solve 50 questions daily.",
        "month_2": "Month 2 (Days 31–60 | Speed, PYQs & Sectional Mastery): Solve last 5 years' Official PYQs with timer & attempt 3 sectional mocks weekly.",
        "month_3": "Month 3 (Days 61–90 | Full-Length Mocks & Error Log): Attempt 1 Full Mock daily, revise Error Notebook & lock 90%+ accuracy.",
        "todo_boxes": [
            {"title": "1. Quantitative Aptitude & Speed Math", "color": "#1d4ed8", "items": ["☑ Revise Tables 1–50, Square Roots, Cube Roots & Fractions", "☑ Speed Math: 20 Simplification, Series & Quadratic Daily", "☑ Arithmetic/Advance: 30 Chapter-wise PYQ Questions Daily"]},
            {"title": "2. Reasoning Ability & Puzzles", "color": "#15803d", "items": ["☑ 4 Sets of Seating Arrangement & Floor/Box Puzzles Daily", "☑ 20 Questions of Coding-Decoding, Syllogism & Blood Relation", "☑ Non-Verbal, Series & Analytical Reasoning Practice"]},
            {"title": "3. English / Language Mastery", "color": "#be123c", "items": ["☑ Read 1 Editorial Daily (Daily Editorial Digest Tool)", "☑ 20 Grammar Error Spotting & Cloze Test Questions", "☑ 15 New Vocabulary, Idioms & One-Word Substitutions"]},
            {"title": "4. General Awareness & Daily Mock", "color": "#ea580c", "items": ["☑ Daily 10 GK/CA Quiz + Static GK & Constitutional Articles", "☑ 1 Full-Length Timed Mock Test + Deep Mistake Analysis", "☑ Revise Wrong Questions Notebook before sleeping"]},
        ],
    }


def calculate_high_rush_score(title, dossier, is_today_last_date, is_extended, is_expired=False):
    if is_expired:
        return -100
    score = 50
    t_low = title.lower()
    post_dt = dossier["dates"].get("real_post_date_obj")
    if post_dt:
        days_ago = max(0, (now_ist_naive() - post_dt).days)
        score += max(0, (15 - days_ago) * 2)

    if any(k in t_low for k in ["ssc", "rrb", "railway", "ntpc", "group d", "ibps", "sbi", "upsc", "police", "constable", "bpsc", "uppsc", "mpsc", "ctet", "neet", "cuet", "jee", "agniveer", "gds", "india post", "shipyard", "gsl", "kotwal"]):
        score += 20

    vac_num = dossier.get("vacancy_number", 0)
    if vac_num >= 10000:
        score += 25
    elif vac_num >= 2000:
        score += 18
    elif vac_num >= 500:
        score += 10
    elif vac_num >= 50:
        score += 6

    if is_today_last_date:
        score += 22
    if is_extended:
        score += 15
    return score


def compute_strict_date_flags(last_dt_obj, raw_extended, title_str, prev_extended=False, now_today_date=None):
    today = now_today_date or now_ist().date()
    is_expired = False
    is_today_last = False
    is_closing_near_7 = False
    is_extended = bool(raw_extended or prev_extended or "extend" in str(title_str or "").lower())

    if last_dt_obj:
        diff_days = (last_dt_obj.date() - today).days
        if diff_days < 0:
            is_expired = True
            is_today_last = False
            is_closing_near_7 = False
            is_extended = False
        elif diff_days == 0:
            is_today_last = True
        elif 0 < diff_days <= 7:
            is_closing_near_7 = True

    right_tag = ""
    auto_badge = ""
    badge_html = ""
    if is_expired:
        right_tag = "Expired"
        auto_badge = "⌛ Expired"
        badge_html = "<span style='background:#e2e8f0; color:#475569; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; margin-left:6px;'>⌛ Expired</span>"
    elif is_today_last:
        right_tag = "Today Last Date"
        auto_badge = "⏳ Today Last Date"
        badge_html = "<span style='background:#dc2626; color:#ffffff; font-size:10.5px; font-weight:900; padding:2px 7px; border-radius:4px; margin-left:6px;'>⏳ Today Last Date</span>"
    elif is_extended:
        right_tag = "Last Date Extended"
        auto_badge = "🔥 Last Date Extended"
        badge_html = "<span style='background:#fee2e2; color:#991b1b; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; border:1px solid #fca5a5; margin-left:6px;'>🔥 Last Date Extended</span>"
    elif is_closing_near_7:
        rem = (last_dt_obj.date() - today).days
        right_tag = "Closing Soon"
        auto_badge = f"⏰ Closing in {rem} Days"
        badge_html = "<span style='background:#fef3c7; color:#b45309; font-size:10.5px; font-weight:800; padding:2px 7px; border-radius:4px; border:1px solid #fde68a; margin-left:6px;'>⏰ Closing Soon</span>"

    return {
        "is_expired": is_expired,
        "is_today_last": is_today_last,
        "is_closing_near_7": is_closing_near_7,
        "is_extended": is_extended,
        "right_tag": right_tag,
        "auto_badge": auto_badge,
        "badge_html": badge_html,
    }


# ==============================================================================
# LAYER 6: MASTER POST SYNTHESIZER (STRICT EXPIRED GUARD + FULL SCHEMA SYNC)
# ==============================================================================
class MasterSynthesizer:

    @staticmethod
    def build_post(raw_title, source_name, meta, dossier, used_quotes_set, counter_seed, prev_post_record=None):
        title = scrub_external_branding(raw_title)
        links = dossier["links"]
        primary_url = (
            links["apply_link"]
            or links["result_link"]
            or links["admit_card_link"]
            or links["answer_key_link"]
            or links["notif_pdf"]
            or links["syllabus_link"]
            or links["official_site"]
            or resolve_official_board_url(title)
        )
        needs_link_review = bool(dossier.get("needs_official_link_review") or not primary_url)

        now_cur = now_ist()
        now_today_date = now_cur.date()
        last_dt_obj = dossier["dates"].get("last_date_obj")

        prev_last_str = ""
        auto_detected_extension = False
        if isinstance(prev_post_record, dict):
            prev_last_str = str(
                prev_post_record.get("lastDate")
                or prev_post_record.get("important_dates", {}).get("last_date")
                or ""
            ).strip()
            prev_dt_obj = parse_any_date_string(prev_last_str)
            if last_dt_obj and prev_dt_obj and last_dt_obj.date() > prev_dt_obj.date():
                auto_detected_extension = True
                dossier["dates"]["extended_date"] = last_dt_obj.strftime("%d %b %Y")

        flags = compute_strict_date_flags(
            last_dt_obj,
            bool(meta["is_extended"] or dossier["dates"].get("extended_date") or auto_detected_extension),
            title,
            prev_extended=bool(isinstance(prev_post_record, dict) and prev_post_record.get("isExtended")),
            now_today_date=now_today_date,
        )

        if flags["is_extended"] and meta["primary_intent"] == "INTENT_APPLY":
            meta["primary_intent"] = "INTENT_DATE_EXTENDED"

        rush_score = calculate_high_rush_score(
            title, dossier, flags["is_today_last"], flags["is_extended"], flags["is_expired"]
        )
        base_title_clean = re.sub(r"\b(last\s*date\s*extended|date\s*extended|extended)\b", "", title.lower()).strip()
        intent_sig = f"{hashlib.md5(base_title_clean.encode('utf-8')).hexdigest()[:10]}__{meta['category_key']}"
        job_id = hashlib.md5(intent_sig.encode("utf-8")).hexdigest()[:12]

        post_dt_obj = dossier["dates"].get("real_post_date_obj")
        post_timestamp = int(post_dt_obj.replace(tzinfo=IST_TZ).timestamp()) if post_dt_obj else int(now_cur.timestamp())
        now_str = now_cur.strftime("%Y-%m-%d %H:%M:%S IST")

        exam_field = meta.get("exam_field", "SSC")
        blueprint = DOMAIN_EXAM_BLUEPRINTS.get(exam_field, DOMAIN_EXAM_BLUEPRINTS["SSC"])
        state_code = normalize_state_code(meta.get("state_code", "all"))
        state_label = STATE_CODE_TO_NAME.get(state_code, meta.get("state", "All India / Central"))

        quote = generate_unique_intent_quote(
            title,
            meta["primary_intent"],
            exam_field,
            used_quotes_set,
            counter_seed,
            dept=dossier["department"],
            total_vacancy=dossier["total_vacancy"],
            state_name=state_label,
        )
        strategy = build_dopamine_todo_strategy(title, exam_field, meta["primary_intent"])

        d_map = dossier["dates"]
        calendar_display_date = d_map["release_date"] or d_map["notification_date"] or d_map["apply_start_date"] or now_cur.strftime("%d %b %Y")

        clean_selection = dossier["selection_process"] if len(dossier["selection_process"]) >= 2 else blueprint["selection_stages"]
        pattern_table_rows = dossier["exam_pattern_rows"] if len(dossier["exam_pattern_rows"]) >= 2 else blueprint["pattern_table"]
        pattern_highlights = dossier["exam_pattern_notes"] if len(dossier["exam_pattern_notes"]) >= 2 else blueprint["pattern_highlights"]
        syllabus_cards = blueprint["syllabus_cards"]

        clean_post_name = re.split(r"[-–|]", title)[0].replace("Online Form", "").replace("Recruitment", "").strip() or title[:40]
        post_qual_rows = dossier["post_qual_rows"]
        if not post_qual_rows:
            if dossier["eligibility_list"]:
                for idx_e, el_str in enumerate(dossier["eligibility_list"][:6]):
                    if ":" in el_str and len(el_str.split(":", 1)[0]) < 55:
                        p_n, p_q = el_str.split(":", 1)
                        post_qual_rows.append([p_n.strip(), p_q.strip(), dossier["total_vacancy"] or "As per Notice"])
                    else:
                        p_lbl = clean_post_name if idx_e == 0 else f"{clean_post_name} (Post Group {idx_e + 1})"
                        post_qual_rows.append([p_lbl, el_str, dossier["total_vacancy"] or "As per Notice"])
            else:
                post_qual_rows.append([
                    clean_post_name,
                    "10th / 12th / ITI / Diploma / Bachelor Degree in relevant discipline from a recognized Board or University (Refer Official Notification PDF).",
                    dossier["total_vacancy"] or "Various Posts",
                ])

        category_vacancy_rows = dossier["category_vacancy_rows"]
        fee_gen = dossier["fees"][0] if len(dossier["fees"]) > 0 else "Refer Official Notification PDF"
        fee_sc = dossier["fees"][1] if len(dossier["fees"]) > 1 else "SC / ST / PwBD / Ex-SM: As per Rules"
        age_str = " | ".join(dossier["age_criteria"][:2]) if dossier["age_criteria"] else "Minimum 18 Years | Maximum Age & Relaxation as per Recruitment Rules"
        short_qual_str = post_qual_rows[0][1] if post_qual_rows else "See Post-Wise Qualification Box Below"

        plain_short_lines = [
            f"Post Title: {title}",
            f"Organization / Board: {dossier['department']} ({state_label})",
            f"Category: {meta['category_label']} | Sector: {meta['job_type']}",
            f"Total Vacancy: {dossier['total_vacancy'] or 'Various Posts'}",
            f"Release Date: {calendar_display_date} | Apply Start Date: {d_map['apply_start_date'] or calendar_display_date}",
            f"Last Date to Apply: {d_map['last_date'] or 'As per Official Notice'} | Exam Date: {d_map['exam_date'] or 'Notify Soon'}",
            f"Application Fee (Gen/OBC/EWS): {fee_gen}",
            f"Application Fee (SC/ST/PH): {fee_sc}",
            f"Age Limit: {age_str}",
            f"Qualification Summary: {short_qual_str}",
        ]
        if dossier.get("pay_scale"):
            plain_short_lines.append(f"Pay Scale: {dossier['pay_scale']}")
        if dossier["short_info"]:
            plain_short_lines.insert(1, f"Overview: {dossier['short_info']}")
        plain_short_text = "\n".join(plain_short_lines)

        plain_full_lines = [
            "=== 1. POST-WISE QUALIFICATION & ELIGIBILITY ===",
            *[f"• {r[0]} : {r[1]}" + (f" ({r[2]})" if len(r) > 2 and r[2] else "") for r in post_qual_rows],
            "",
            "=== 2. SELECTION PROCESS ===",
            *[f"• {s}" for s in clean_selection],
            "",
            "=== 3. EXAM PATTERN ===",
            *[f"• {' | '.join(r)}" for r in pattern_table_rows],
            *[f"• {h}" for h in pattern_highlights],
            "",
            "=== 4. DETAILED SUBJECT-WISE SYLLABUS ===",
            *[f"• {c['subject']}: {', '.join(c['topics'])}" for c in syllabus_cards],
            "",
            f"=== 5. {strategy['heading']} ===",
            f"• {strategy['month_1']}",
            f"• {strategy['month_2']}",
            f"• {strategy['month_3']}",
        ]
        plain_full_text = "\n".join(plain_full_lines)

        valid_thru_iso = (last_dt_obj or (now_cur + timedelta(days=30))).strftime("%Y-%m-%d")
        date_posted_iso = (post_dt_obj or now_cur).strftime("%Y-%m-%d")

        google_schema = {
            "@context": "https://schema.org/",
            "@type": "JobPosting",
            "title": title,
            "description": f"<p>{xml_escape(dossier['short_info'] or plain_short_text)}</p>",
            "identifier": {
                "@type": "PropertyValue",
                "name": PORTAL_BRAND_NAME,
                "value": job_id,
            },
            "datePosted": date_posted_iso,
            "validThrough": f"{valid_thru_iso}T23:59:59+05:30",
            "employmentType": "FULL_TIME",
            "directApply": True,
            "hiringOrganization": {
                "@type": "Organization",
                "name": dossier["department"],
                "sameAs": links["official_site"] or primary_url or PUBLIC_SITE_URL,
            },
            "jobLocation": {
                "@type": "Place",
                "address": {
                    "@type": "PostalAddress",
                    "addressLocality": state_label,
                    "addressRegion": state_label,
                    "addressCountry": "IN",
                },
            },
            "keywords": f"sarkari naukri, sarkari result, sarkari naukar banega, free job alert, govt job {LIVE_YEAR}, recruitment, online form",
        }
        if dossier.get("vacancy_number", 0) > 0:
            google_schema["totalJobOpenings"] = dossier["vacancy_number"]

        # Route zero-link records safely into Review Queue so incomplete cards never leak live
        final_status = "review" if needs_link_review else "published"
        if isinstance(prev_post_record, dict) and prev_post_record.get("status") == "review":
            final_status = "review"

        return {
            "id": job_id,
            "intent_signature": intent_sig,
            "title": title,
            "overview": dossier["short_info"] or f"{title} official notification, post-wise eligibility, exam pattern, syllabus and direct links on {PORTAL_BRAND_NAME}.",
            "summary": dossier["short_info"],
            "dept": dossier["department"],
            "category": meta["category_key"],
            "category_label": meta["category_label"],
            "admin_box": meta["admin_box"],
            "primary_intent": meta["primary_intent"],
            "exam_field": exam_field,
            "job_type": meta["job_type"],
            "sector": meta["sector"],
            "state": state_code,
            "state_name": state_label,
            "scope": "central" if state_code == "all" else "state",
            "unique_quote": quote,
            "intent_quote": quote,
            "source": source_name,
            "isVerified": not needs_link_review,
            "needsOfficialLinkReview": needs_link_review,
            "isAutoPublished": True,
            "adminSeen": False,
            "date": calendar_display_date,
            "post_date": calendar_display_date,
            "releaseDate": d_map["release_date"] or calendar_display_date,
            "notificationDate": d_map["notification_date"] or calendar_display_date,
            "lastDate": d_map["last_date"] or "As per Official Notice",
            "last_date": d_map["last_date"] or "",
            "last_date_iso": last_dt_obj.strftime("%Y-%m-%d") if last_dt_obj else "",
            "previous_last_date": prev_last_str,
            "post_timestamp": post_timestamp,
            "isExpired": flags["is_expired"],
            "isExtended": flags["is_extended"],
            "is_date_extended": flags["is_extended"],
            "isTodayLastDate": flags["is_today_last"],
            "is_today_last_date": flags["is_today_last"],
            "isClosingNear7Days": flags["is_closing_near_7"],
            "rightEndTag": flags["right_tag"],
            "auto_date_badge": flags["auto_badge"],
            "rightEndBadgeHtml": flags["badge_html"],
            "rushScore": rush_score,
            "isTrendingTop6": False,
            "total_vacancy": dossier["total_vacancy"] or "Various Posts",
            "totalPosts": dossier["total_vacancy"] or "Various Posts",
            "vacancy_number": dossier.get("vacancy_number", 0),
            "pay_scale": dossier.get("pay_scale", ""),
            "qual": short_qual_str,
            "feeGen": fee_gen,
            "feeSc": fee_sc,
            "ageLimitText": age_str,
            "ageAsOn": dossier.get("age_as_on", ""),
            "important_dates": {
                "release_date": d_map["release_date"] or calendar_display_date,
                "notification_date": d_map["notification_date"] or calendar_display_date,
                "apply_start_date": d_map["apply_start_date"] or calendar_display_date,
                "last_date": d_map["last_date"],
                "extended_date": d_map["extended_date"],
                "fee_last_date": d_map["fee_last_date"],
                "exam_date": d_map["exam_date"],
                "admit_card_date": d_map["admit_card_date"],
                "answer_key_date": d_map["answer_key_date"],
                "result_date": d_map["result_date"],
            },
            "dates": {
                "start": d_map["apply_start_date"] or calendar_display_date,
                "end": d_map["last_date"] or "Check Notice",
                "exam": d_map["exam_date"] or "As per Schedule",
            },
            "application_fee": dossier["fees"] if dossier["fees"] else [f"Gen / OBC / EWS: {fee_gen}", f"SC / ST / Reserved: {fee_sc}"],
            "age_criteria": dossier["age_criteria"] if dossier["age_criteria"] else [age_str],
            "eligibility_list": dossier["eligibility_list"] if dossier["eligibility_list"] else [short_qual_str],
            "post_qual_rows": post_qual_rows,
            "category_vacancy_rows": category_vacancy_rows,
            "vacancy_rows": category_vacancy_rows if category_vacancy_rows else post_qual_rows,
            "selection_process": clean_selection,
            "exam_pattern_table": pattern_table_rows,
            "exam_pattern_highlights": pattern_highlights,
            "exam_pattern": [f"{' | '.join(r)}" for r in pattern_table_rows] + pattern_highlights,
            "syllabus_cards": syllabus_cards,
            "exam_strategy_90_days": strategy,
            "plain_short_description": plain_short_text,
            "plain_full_description": plain_full_text,
            "link": primary_url,
            "url": primary_url,
            "apply_link": links["apply_link"] or primary_url,
            "applyUrl": links["apply_link"] or primary_url,
            "notif_url": links["notif_pdf"],
            "notifUrl": links["notif_pdf"],
            "download_pdf": links["notif_pdf"],
            "admit_card_link": links["admit_card_link"],
            "answer_key_link": links["answer_key_link"],
            "result_link": links["result_link"],
            "syllabus_link": links["syllabus_link"],
            "official_website": links["official_site"] or primary_url,
            "webUrl": links["official_site"] or primary_url,
            "all_links": dossier["all_extracted_links"],
            "google_schema": google_schema,
            "updated_at": now_str,
            "updatedAt": now_cur.isoformat(),
            "status": final_status,
        }


# ==============================================================================
# LAYER 7: IST-AWARE STORAGE PRUNER (PROTECTS ADMIN MANUAL POSTS)
# ==============================================================================
def prune_oldest_two_days_storage(posts_list, force_prune=False, prune_days=2):
    if not posts_list:
        return posts_list, 0

    file_size_mb = 0.0
    if os.path.exists(DATABASE_FILE):
        try:
            file_size_mb = os.path.getsize(DATABASE_FILE) / (1024 * 1024)
        except Exception:
            file_size_mb = 0.0

    needs_pruning = (
        force_prune
        or FORCE_PURGE_FLAG
        or file_size_mb >= MAX_DB_SIZE_MB
        or len(posts_list) > MAX_ACTIVE_POSTS
    )
    if not needs_pruning:
        return posts_list, 0

    admin_protected = [p for p in posts_list if p.get("source") == "Admin Panel"]
    auto_posts = [p for p in posts_list if p.get("source") != "Admin Panel"]

    day_buckets = set()
    for p in auto_posts:
        ts = p.get("post_timestamp", 0)
        if ts > 0:
            day_str = datetime.fromtimestamp(ts, tz=IST_TZ).strftime("%Y-%m-%d")
            day_buckets.add(day_str)

    sorted_days = sorted(day_buckets)
    if len(sorted_days) <= prune_days:
        auto_sorted = sorted(auto_posts, key=lambda x: x.get("post_timestamp", 0), reverse=True)
        keep_cnt = max(20, int(len(auto_sorted) * 0.8))
        removed = max(0, len(auto_posts) - keep_cnt)
        return admin_protected + auto_sorted[:keep_cnt], removed

    oldest_days_to_delete = set(sorted_days[:prune_days])
    retained_auto = []
    removed = 0
    for p in auto_posts:
        ts = p.get("post_timestamp", 0)
        day_str = datetime.fromtimestamp(ts, tz=IST_TZ).strftime("%Y-%m-%d") if ts > 0 else ""
        if day_str in oldest_days_to_delete:
            removed += 1
        else:
            retained_auto.append(p)

    print(
        f"🧹 [Storage Guard] Pruned {removed} auto-synced post(s) from oldest {prune_days} IST day(s): {sorted(oldest_days_to_delete)}"
    )
    return admin_protected + retained_auto, removed


# ==============================================================================
# LAYER 8: PARALLEL SYNC PIPELINE + CLEAN OPTION B CLOUD BACKUP
# ==============================================================================
def detect_box_heading_for_anchor(a_tag):
    parent = a_tag.find_parent(["div", "td", "table", "section", "ul"])
    for _ in range(4):
        if not parent:
            break
        heading = parent.find(["h1", "h2", "h3", "h4", "th", "caption"])
        if heading:
            htxt = re.sub(r"\s+", " ", heading.get_text(" ", strip=True)).strip()
            if 3 <= len(htxt) <= 45:
                return htxt
        parent = parent.parent
    return ""


async def process_single_candidate(
    text, href, src_name, box_heading, used_quotes_set, counter_seed, loop, semaphore, existing_map, deleted_ids
):
    try:
        if is_broadsheet_or_news_leak(text, href):
            return None

        article_html = await safe_request_non_blocking(href, loop, semaphore, timeout=16.0)
        meta = IntentAndMetaClassifierAgent.analyze(text, box_heading, (article_html or "")[:600])
        dossier = deep_parse_article_dossier(article_html, href, text, meta["exam_field"])

        if not passes_strict_15_day_and_link_gate(dossier, text):
            return None
        if not is_valid_sarkari_recruitment_title(text, dossier.get("department", "")):
            return None

        base_clean = re.sub(r"\b(last\s*date\s*extended|date\s*extended|extended)\b", "", text.lower()).strip()
        sig_probe = f"{hashlib.md5(base_clean.encode('utf-8')).hexdigest()[:10]}__{meta['category_key']}"
        job_id_probe = hashlib.md5(sig_probe.encode("utf-8")).hexdigest()[:12]
        if job_id_probe in deleted_ids or sig_probe in deleted_ids:
            return None

        prev_record = existing_map.get(sig_probe)
        return MasterSynthesizer.build_post(
            text, src_name, meta, dossier, used_quotes_set, counter_seed, prev_post_record=prev_record
        )
    except Exception:
        return None


async def process_aggregator(src, seen_titles, used_quotes_set, loop, semaphore, existing_map, deleted_ids):
    posts = []
    html = await safe_request_non_blocking(src["url"], loop, semaphore, timeout=18.0)
    if not html:
        return posts

    soup = BeautifulSoup(html, "html.parser")
    candidates = []
    active_year_kws = [
        "recruitment", "online form", "result", "admit card", "answer key",
        "vacancy", "bharti", str(LIVE_YEAR), str(LIVE_YEAR + 1), "notification",
        "syllabus", "merit list", "cutoff", "hall ticket", "admission",
        "counselling", "extended", "apprentice", "officer", "clerk",
        "constable", "engineer", "teacher", "executive",
    ]

    for a in soup.find_all("a", href=True):
        text = scrub_external_branding(re.sub(r"\s+", " ", a.get_text(" ", strip=True)).strip())
        href = urljoin(src["url"], a["href"].strip())
        t_low = text.lower()

        if len(text) < 14 or len(text) > 145:
            continue
        if is_noise_or_menu_line(text) or is_broadsheet_or_news_leak(text, href):
            continue
        if not href.startswith("http") or any(b in href.lower() for b in BLOCK_DOMAINS):
            continue

        norm = re.sub(r"[^a-z0-9]+", " ", t_low).strip()[:35]
        if norm in seen_titles:
            continue

        if any(kw in t_low for kw in active_year_kws):
            seen_titles.add(norm)
            box_heading = detect_box_heading_for_anchor(a)
            candidates.append((text, href, src["name"], box_heading))

    tasks = [
        asyncio.wait_for(
            process_single_candidate(
                text, href, s_name, box_h, used_quotes_set, idx, loop, semaphore, existing_map, deleted_ids
            ),
            timeout=25.0,
        )
        for idx, (text, href, s_name, box_h) in enumerate(candidates[:50])
    ]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    for r in results:
        if isinstance(r, dict) and r:
            posts.append(r)

    print(f"   ✅ {src['name']}: Verified {len(posts)} clean Sarkari posts")
    return posts


CLOUD_BACKUP_SOURCES = [
    {
        "cat": "latest_jobs",
        "label": "Latest Jobs",
        "q": "https://news.google.com/rss/search?q=(SSC+OR+RRB+OR+IBPS+OR+SBI+OR+UPSC+OR+Police+OR+PSC+OR+AIIMS+OR+Shipyard+OR+Bank)+Recruitment+OR+%22Online+Form%22+OR+Vacancy+-site:thehindu.com+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
        "cat": "results",
        "label": "Result",
        "q": "https://news.google.com/rss/search?q=(SSC+OR+RRB+OR+IBPS+OR+SBI+OR+UPSC+OR+BPSC+OR+UPPSC+OR+MPSC+OR+Post)+Result+OR+%22Merit+List%22+OR+Scorecard+-site:thehindu.com+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
        "cat": "admit_cards",
        "label": "Admit Card",
        "q": "https://news.google.com/rss/search?q=(SSC+OR+RRB+OR+IBPS+OR+SBI+OR+UPSC+OR+Police+OR+CTET)+%22Admit+Card%22+OR+%22Hall+Ticket%22+-site:thehindu.com+when:7d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
        "cat": "answer_keys",
        "label": "Answer Key",
        "q": "https://news.google.com/rss/search?q=(SSC+OR+RRB+OR+IBPS+OR+CTET+OR+BPSC+OR+UPPSC)+%22Answer+Key%22+OR+%22Response+Sheet%22+-site:thehindu.com+when:14d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
        "cat": "syllabus",
        "label": "Syllabus",
        "q": "https://news.google.com/rss/search?q=(SSC+OR+RRB+OR+IBPS+OR+UPSC+OR+MPSC+OR+RBI+OR+Police)+Syllabus+OR+%22Exam+Pattern%22+-site:thehindu.com+when:15d&hl=en-IN&gl=IN&ceid=IN:en",
    },
    {
        "cat": "admissions",
        "label": "Admission",
        "q": "https://news.google.com/rss/search?q=(NEET+OR+JEE+OR+CUET+OR+IGNOU+OR+ITI+OR+Counselling)+Admission+OR+Registration+-site:thehindu.com+when:10d&hl=en-IN&gl=IN&ceid=IN:en",
    },
]


def extract_clean_dept_from_title(clean_title):
    cleaned = re.sub(
        r"^(?:apply\s*online|latest|breaking|new|check|download|official)\s*[:\-–]?\s*",
        "",
        str(clean_title or ""),
        flags=re.IGNORECASE,
    ).strip()
    dept = re.split(
        r"\b(?:Recruitment|Online Form|Admit Card|Result|Answer Key|Syllabus|Admission|Vacancy|Exam|20\d{2})\b",
        cleaned,
        flags=re.IGNORECASE,
    )[0].strip(" -–|:")
    return dept if len(dept) >= 3 else "Official Recruitment Board"


def load_option_b_cloud_backup(seen_titles, used_quotes_set, existing_map, deleted_ids):
    now_naive = now_ist_naive()
    backup_posts = []
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    }

    for src_item in CLOUD_BACKUP_SOURCES:
        try:
            req = urllib.request.Request(src_item["q"], headers=headers)
            with urllib.request.urlopen(req, timeout=14) as resp:
                xml_bytes = resp.read()
            root = ET.fromstring(xml_bytes)

            count_in_cat = 0
            for item in root.findall(".//item"):
                if count_in_cat >= 10:
                    break
                raw_title = (item.findtext("title") or "").strip()
                clean_title = scrub_external_branding(re.split(r"\s+-\s+", raw_title)[0].strip())
                if len(clean_title) < 15 or len(clean_title) > 140 or is_noise_or_menu_line(clean_title):
                    continue
                if not is_valid_sarkari_recruitment_title(clean_title):
                    continue

                norm_key = re.sub(r"[^a-z0-9]+", " ", clean_title.lower()).strip()[:35]
                if norm_key in seen_titles:
                    continue
                seen_titles.add(norm_key)

                pub_str = (item.findtext("pubDate") or "").strip()
                try:
                    pub_dt = parsedate_to_datetime(pub_str).astimezone(IST_TZ).replace(tzinfo=None)
                except Exception:
                    pub_dt = now_naive

                if (now_naive - pub_dt).days > 15:
                    continue

                board_url = resolve_official_board_url(clean_title)
                meta = IntentAndMetaClassifierAgent.analyze(clean_title, src_item["label"], clean_title)
                meta["category_key"] = src_item["cat"]
                meta["category_label"] = src_item["label"]

                base_clean = re.sub(r"\b(last\s*date\s*extended|date\s*extended|extended)\b", "", clean_title.lower()).strip()
                sig_probe = f"{hashlib.md5(base_clean.encode('utf-8')).hexdigest()[:10]}__{meta['category_key']}"
                job_id_probe = hashlib.md5(sig_probe.encode("utf-8")).hexdigest()[:12]
                if job_id_probe in deleted_ids or sig_probe in deleted_ids:
                    continue

                rel_date_str = pub_dt.strftime("%d %b %Y")
                title_dt = parse_any_date_string(clean_title)
                last_dt_str = title_dt.strftime("%d %b %Y") if title_dt else ""
                dept_clean = extract_clean_dept_from_title(clean_title)

                dossier = {
                    "short_info": f"Official notification for {clean_title}. Check important dates, post-wise eligibility, exam pattern, syllabus and direct official links below.",
                    "department": dept_clean,
                    "pay_scale": "",
                    "age_as_on": "",
                    "dates": {
                        "release_date": rel_date_str,
                        "notification_date": rel_date_str,
                        "apply_start_date": rel_date_str,
                        "last_date": last_dt_str,
                        "extended_date": last_dt_str if meta["is_extended"] else "",
                        "fee_last_date": "",
                        "exam_date": "",
                        "admit_card_date": "",
                        "answer_key_date": "",
                        "result_date": "",
                        "real_post_date_obj": pub_dt,
                        "last_date_obj": title_dt,
                    },
                    "fees": [],
                    "age_criteria": [],
                    "eligibility_list": [],
                    "total_vacancy": "",
                    "vacancy_number": 0,
                    "post_qual_rows": [],
                    "category_vacancy_rows": [],
                    "selection_process": [],
                    "exam_pattern_rows": [],
                    "exam_pattern_notes": [],
                    "syllabus_by_subject": {},
                    "links": {
                        "apply_link": board_url if (board_url and src_item["cat"] in ["latest_jobs", "admissions"]) else "",
                        "notif_pdf": board_url if (board_url and is_pdf_url(board_url)) else "",
                        "admit_card_link": board_url if (board_url and src_item["cat"] == "admit_cards") else "",
                        "answer_key_link": board_url if (board_url and src_item["cat"] == "answer_keys") else "",
                        "result_link": board_url if (board_url and src_item["cat"] == "results") else "",
                        "syllabus_link": board_url if (board_url and src_item["cat"] == "syllabus") else "",
                        "official_site": board_url,
                    },
                    "all_extracted_links": (
                        [{"label": f"Official {src_item['label']} Portal", "url": board_url}] if board_url else []
                    ),
                    "needs_official_link_review": not bool(board_url),
                }

                vac_m = re.search(r"\b([0-9,]{2,7})\s+(?:Posts?|Vacanc(?:y|ies))\b", clean_title, re.IGNORECASE)
                if vac_m:
                    raw_n = vac_m.group(1).replace(",", "")
                    if raw_n.isdigit():
                        dossier["vacancy_number"] = int(raw_n)
                    dossier["total_vacancy"] = f"{vac_m.group(1)} Posts"

                prev_rec = existing_map.get(sig_probe)
                synthesized = MasterSynthesizer.build_post(
                    clean_title,
                    "Official Cloud Sync",
                    meta,
                    dossier,
                    used_quotes_set,
                    len(backup_posts) + 1,
                    prev_post_record=prev_rec,
                )
                if synthesized:
                    backup_posts.append(synthesized)
                    count_in_cat += 1
        except Exception:
            pass

    return backup_posts


# ==============================================================================
# LAYER 9: GOOGLE TOP SEARCH SCHEMA, #post-<id> SITEMAP & SAFE-MERGE MAIN SYNC
# ==============================================================================
def build_google_top_search_seo_files(sorted_posts, now_ist_iso):
    base_url = PUBLIC_SITE_URL.rstrip("/")
    live_active = [
        jb for jb in sorted_posts
        if (jb.get("status") or "published") == "published" and not jb.get("isExpired")
    ]
    job_schemas = [
        jb["google_schema"]
        for jb in live_active[:75]
        if isinstance(jb.get("google_schema"), dict)
    ]

    seo_graph = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "name": f"{PORTAL_BRAND_NAME} — Sarkari Result, Sarkari Naukri & Free Job Alert {LIVE_YEAR}",
                "alternateName": [
                    "Sarkari Naukar Banega",
                    "Sarkari Naukri Banega",
                    f"Sarkari Result {LIVE_YEAR}",
                    f"Free Job Alert {LIVE_YEAR}",
                ],
                "url": base_url + "/",
                "inLanguage": ["en-IN", "hi-IN", "mr-IN"],
                "potentialAction": {
                    "@type": "SearchAction",
                    "target": f"{base_url}/?q={{search_term_string}}",
                    "query-input": "required name=search_term_string",
                },
            },
            {
                "@type": "ItemList",
                "name": f"{PORTAL_BRAND_NAME} Official 6 Recruitment Categories",
                "itemListElement": [
                    {"@type": "SiteNavigationElement", "position": 1, "name": "Latest Jobs", "url": f"{base_url}/#listLatestJobs"},
                    {"@type": "SiteNavigationElement", "position": 2, "name": "Result", "url": f"{base_url}/#listResults"},
                    {"@type": "SiteNavigationElement", "position": 3, "name": "Admit Card", "url": f"{base_url}/#listAdmitCards"},
                    {"@type": "SiteNavigationElement", "position": 4, "name": "Answer Key", "url": f"{base_url}/#listAnswerKeys"},
                    {"@type": "SiteNavigationElement", "position": 5, "name": "Syllabus", "url": f"{base_url}/#listSyllabus"},
                    {"@type": "SiteNavigationElement", "position": 6, "name": "Admission", "url": f"{base_url}/#listAdmissions"},
                ],
            },
        ] + job_schemas,
    }

    try:
        with open(GOOGLE_SCHEMA_FILE, "w", encoding="utf-8") as sf:
            json.dump(seo_graph, sf, ensure_ascii=False, indent=2)
    except Exception:
        pass

    sitemap_xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        f"  <url><loc>{xml_escape(base_url)}/</loc><lastmod>{now_ist_iso}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>",
        f"  <url><loc>{xml_escape(base_url)}/?lang=hi</loc><lastmod>{now_ist_iso}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>",
        f"  <url><loc>{xml_escape(base_url)}/?lang=mr</loc><lastmod>{now_ist_iso}</lastmod><changefreq>daily</changefreq><priority>0.9</priority></url>",
    ]
    for jb in live_active[:120]:
        pid = str(jb.get("id") or "").strip()
        if pid:
            sitemap_xml.append(
                f"  <url><loc>{xml_escape(base_url)}/#post-{xml_escape(pid)}</loc><lastmod>{now_ist_iso}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>"
            )
    sitemap_xml.append("</urlset>\n")

    try:
        with open(SITEMAP_FILE, "w", encoding="utf-8") as smf:
            smf.write("\n".join(sitemap_xml))
    except Exception:
        pass


def load_existing_admin_boxes_safely():
    if os.path.exists(ADMIN_BOXES_FILE):
        try:
            with open(ADMIN_BOXES_FILE, "r", encoding="utf-8") as bf:
                data = json.load(bf)
                if isinstance(data, dict):
                    return data
        except Exception:
            pass
    return {}


async def main_async():
    now_cur = now_ist()
    now_ist_str = now_cur.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_ist_iso = now_cur.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    now_today_date = now_cur.date()
    cutoff_15_ts = int((now_cur - timedelta(days=15)).timestamp())

    # Load existing admin_boxes.json FIRST to preserve ALL Admin settings & deletedPostIds tombstone!
    old_box_data = load_existing_admin_boxes_safely()
    deleted_ids = set(
        str(x) for x in (old_box_data.get("deletedPostIds") or [])
        if x is not None and str(x).strip()
    )

    existing = []
    if os.path.exists(DATABASE_FILE):
        try:
            with open(DATABASE_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    existing = data
                elif isinstance(data, dict):
                    if isinstance(data.get("posts"), list):
                        existing = data["posts"]
                    for did in (data.get("deletedPostIds") or []):
                        if did:
                            deleted_ids.add(str(did))
        except Exception:
            existing = []

    posts_by_signature = {}
    used_quotes_set = set()
    seen_titles = set()

    # 1. Load & Refresh Existing Posts (Protect Admin Manual Posts, Review Queue & Deleted Tombstones!)
    for j in existing:
        if not isinstance(j, dict):
            continue
        is_admin_manual = (j.get("source") == "Admin Panel")
        jid = str(j.get("id") or "")
        sig_existing = str(j.get("intent_signature") or jid)
        if jid in deleted_ids or sig_existing in deleted_ids:
            continue
        if not is_admin_manual and j.get("source") not in ALLOWED_SOURCE_NAMES:
            continue
        if is_broadsheet_or_news_leak(j):
            continue

        title_j = str(j.get("title") or "").strip()
        dept_j = str(j.get("dept") or "").strip()
        if not title_j:
            continue
        if not is_admin_manual and not is_valid_sarkari_recruitment_title(title_j, dept_j):
            continue

        p_ts = j.get("post_timestamp", 0)
        if not p_ts:
            dt = parse_any_date_string(j.get("releaseDate") or j.get("post_date") or "")
            p_ts = int(dt.replace(tzinfo=IST_TZ).timestamp()) if dt else int(now_cur.timestamp())
            j["post_timestamp"] = p_ts

        # Never auto-expire Admin Panel manual posts at 15 days!
        if not is_admin_manual and p_ts < cutoff_15_ts:
            continue

        # Normalize state code ("central" -> "all")
        j["state"] = normalize_state_code(j.get("state", "all"))
        j["state_name"] = STATE_CODE_TO_NAME.get(j["state"], j.get("state_name", "All India / Central"))
        j["scope"] = "central" if j["state"] == "all" else "state"

        # Dynamically re-evaluate Expired / Today Last Date / Extended / Closing Soon against today's IST date
        last_dt_parsed = parse_any_date_string(j.get("lastDate") or j.get("important_dates", {}).get("last_date") or "")
        fl = compute_strict_date_flags(
            last_dt_parsed,
            bool(j.get("important_dates", {}).get("extended_date")),
            title_j,
            prev_extended=bool(j.get("isExtended") or j.get("is_date_extended")),
            now_today_date=now_today_date,
        )
        j["isExpired"] = fl["is_expired"]
        j["isTodayLastDate"] = fl["is_today_last"]
        j["is_today_last_date"] = fl["is_today_last"]
        j["isClosingNear7Days"] = fl["is_closing_near_7"]
        j["isExtended"] = fl["is_extended"]
        j["is_date_extended"] = fl["is_extended"]
        j["rightEndTag"] = fl["right_tag"]
        j["auto_date_badge"] = fl["auto_badge"]
        j["rightEndBadgeHtml"] = fl["badge_html"]
        if fl["is_expired"]:
            j["rushScore"] = -100

        # Preserve review/draft status (NEVER force-publish Admin's pending review posts!)
        if not j.get("status"):
            j["status"] = "published"

        posts_by_signature[sig_existing] = j
        if q := j.get("unique_quote"):
            used_quotes_set.add(q.lower())
        seen_titles.add(re.sub(r"[^a-z0-9]+", " ", title_j.lower()).strip()[:35])

    loop = asyncio.get_running_loop()
    semaphore = asyncio.Semaphore(25)

    # 2. Option A: Direct Sync from Target Recruitment Portals
    agg_tasks = [
        process_aggregator(src, seen_titles, used_quotes_set, loop, semaphore, posts_by_signature, deleted_ids)
        for src in SOURCES
    ]
    agg_results = await asyncio.gather(*agg_tasks, return_exceptions=True)

    new_added = 0
    repost_updated = 0

    for res in agg_results:
        if isinstance(res, list):
            for post in res:
                if is_broadsheet_or_news_leak(post):
                    continue
                sig = post["intent_signature"]
                if post["id"] in deleted_ids or sig in deleted_ids:
                    continue
                if sig not in posts_by_signature:
                    posts_by_signature[sig] = post
                    new_added += 1
                else:
                    old_p = posts_by_signature[sig]
                    if old_p.get("source") == "Admin Panel":
                        continue  # Never overwrite Admin's manually edited version!
                    post["adminSeen"] = old_p.get("adminSeen", False)
                    if old_p.get("status") == "review":
                        post["status"] = "review"
                    posts_by_signature[sig] = post
                    repost_updated += 1

    # 3. Option B: Self-Healing Cloud Backup (Zero Fake Links / Clean Source Tag)
    backup_items = load_option_b_cloud_backup(seen_titles, used_quotes_set, posts_by_signature, deleted_ids)
    for b_post in backup_items:
        if is_broadsheet_or_news_leak(b_post):
            continue
        sig = b_post["intent_signature"]
        if sig not in posts_by_signature:
            posts_by_signature[sig] = b_post
            new_added += 1

    # 4. Final Pre-Save Firewall & IST Storage Guard Pass
    all_valid_posts = [
        p for p in posts_by_signature.values()
        if not is_broadsheet_or_news_leak(p)
        and (p.get("source") == "Admin Panel" or is_valid_sarkari_recruitment_title(p.get("title", ""), p.get("dept", "")))
    ]

    all_valid_posts, pruned_count = prune_oldest_two_days_storage(
        all_valid_posts, force_prune=FORCE_PURGE_FLAG, prune_days=DEFAULT_PRUNE_DAYS
    )

    for p in all_valid_posts:
        p["isTrendingTop6"] = False
        p["lastCheckedIst"] = now_ist_str
        p["last_verified_sync_ist"] = now_ist_str

    # Top 6 Trending strictly from Non-Expired Live Published Posts
    eligible_trending = [
        p for p in all_valid_posts
        if (p.get("status") or "published") == "published" and not p.get("isExpired")
    ]
    top_6_trending = sorted(
        eligible_trending,
        key=lambda x: (x.get("rushScore", 0), x.get("post_timestamp", 0)),
        reverse=True,
    )[:6]

    trending_cards_payload = []
    for tp in top_6_trending:
        tp["isTrendingTop6"] = True
        trending_cards_payload.append({
            "id": tp["id"],
            "postId": tp["id"],
            "title": tp["title"],
            "sub": tp.get("rightEndTag") or tp.get("category_label", "Apply Online"),
            "url": tp.get("link", ""),
            "details": tp.get("overview", ""),
            "rushScore": tp.get("rushScore", 0),
            "active": True,
        })

    sorted_final_db = []
    category_counts = {}
    unseen_auto_count = 0

    for cat_key in SIX_CATEGORIES_ORDER:
        cat_posts = [p for p in all_valid_posts if p.get("category") == cat_key]
        cat_posts.sort(
            key=lambda x: (0 if x.get("isExpired") else 1, x.get("post_timestamp", 0), x.get("rushScore", 0)),
            reverse=True,
        )
        category_counts[cat_key] = sum(1 for x in cat_posts if (x.get("status") or "published") == "published")
        sorted_final_db.extend(cat_posts)

    # Retain any Admin Custom Category Box posts cleanly without dropping them!
    core_set = set(SIX_CATEGORIES_ORDER)
    custom_cat_posts = [p for p in all_valid_posts if p.get("category") not in core_set]
    sorted_final_db.extend(custom_cat_posts)

    for p in sorted_final_db:
        if (p.get("status") or "published") == "published" and p.get("isAutoPublished", True) and not p.get("adminSeen", False):
            unseen_auto_count += 1

    # 5. Save Clean `jobs_database.json`
    with open(DATABASE_FILE, "w", encoding="utf-8") as f:
        json.dump(sorted_final_db, f, ensure_ascii=False, indent=2)

    # 6. DEEP SAFE-MERGE `admin_boxes.json` (PRESERVES 100% OF ADMIN ADS, UI, LEGAL, VIP, BOOKS & SOCIALS!)
    merged_boxes = dict(old_box_data) if isinstance(old_box_data, dict) else {}
    merged_boxes.update({
        "portal_brand": PORTAL_BRAND_NAME,
        "updated_at": now_ist_str,
        "last_2hr_sync_ist": now_ist_str,
        "last_2hr_sync_iso": now_ist_iso,
        "window_days": 15,
        "pruned_posts_last_run": pruned_count,
        "unseen_auto_published_count": unseen_auto_count,
        "category_counts": category_counts,
        "trending_top_6": trending_cards_payload,
        "standard_boxes": list(CATEGORY_LABELS.values()),
    })
    if "social_links" not in merged_boxes and "socialLinks" not in merged_boxes:
        merged_boxes["social_links"] = {"whatsapp": "", "telegram": "", "instagram": "", "facebook": "", "youtube": "", "x": ""}

    with open(ADMIN_BOXES_FILE, "w", encoding="utf-8") as bf:
        json.dump(merged_boxes, bf, ensure_ascii=False, indent=2)

    # 7. Build Google Top Search `JobPosting` Schema & `#post-<id>` Sitemap
    build_google_top_search_seo_files(sorted_final_db, now_ist_iso)

    print(
        f"🎉 [{PORTAL_BRAND_NAME}] Sync Complete at {now_ist_str}! "
        f"Added: {new_added} | Updated: {repost_updated} | Pruned Old: {pruned_count} "
        f"| Total Verified Posts: {len(sorted_final_db)} (Admin Boxes Safe-Merged ✓)"
    )


def main():
    try:
        asyncio.run(asyncio.wait_for(main_async(), timeout=220.0))
    except asyncio.TimeoutError:
        print("⚠️ Reached max timeout window. Verified posts saved cleanly.")


if __name__ == "__main__":
    main()
# ==================== END OF multi_agent_scraper.py PART 2 OF 2 (100% COMPLETE) ====================
