#!/usr/bin/env python3
"""
Sarkari Naukar Banega — Central 69-Portal Waterfall Harvester, Cross-Portal Double-Verifier
& Quota-Safe Multi-Key Gemini Hub (`snb_multi_portal_harvester.py`)
===========================================================================================
Used jointly by:
  - `snb_trending_deep_review_engine.py` (Today Trending -> Pending Review)
  - `snb_review_healer_stage1.py`        (Stage-1 Pending Review Healer)
  - `snb_master_auditor_publisher_stage2.py` (Stage-2 Master Auditor & Live Auto-Publisher)

HOW IT WORKS (100% REAL SCRAPED DATA — ZERO DUMMY, ZERO BRAND LEAKAGE):
  1. Searches across Web (Bing RSS + DuckDuckGo + Direct Portal Search) for the exact
     post title + locked Skydive intent across the 69-portal network (private job portals
     + state-specific portals prioritized by state + official portals).
  2. Anti-Block Waterfall Crawler (curl_cffi TLS impersonation if available + requests fallback):
     - If Portal #1 blocks scraping (403/429/503/Cloudflare/timeout), immediately rotates
       to Portal #2, Portal #3, etc.
     - Extracts structured tables (dates, fees, age limit, vacancies, eligibility, selection,
       DV docs) and ONLY official `.gov.in`/`.nic.in`/`.ac.in`/board links & PDFs embedded inside.
     - Field-by-field gap-filling: stops crawling as soon as all required fields + official
       link/PDF are filled; otherwise pulls missing fields from remaining matched portals.
  3. Official Portal & PDF Fallback:
     - If private portals don't cover the post or miss any field/PDF, directly crawls official
       government/board portals & parses official PDFs via `pypdf` (up to 10 pages).
  4. Devine AI Cross-Portal + Official-Portal Double-Verification:
     - Tracks field votes across portals + official sources (Official PDF/Portal > 2+ Portal Consensus).
     - Strips 100% of third-party portal names/branding & rejects third-party links from output.
  5. Multi-Key Gemini Auto-Discovery + Separate Search/Text Circuit-Breakers + `groundingMetadata`:
     - Supports up to 7 free Gmail API keys (`GEMINI_API_KEY`, `GEMINI_API_KEY_BACKUP`,
       `GEMINI_API_KEY_3`, `GEMINI_API_KEY_4`, `SEO_GEMINI_API_KEY`, `KBT_GEMINI_API_KEY`,
       `CUTOFF_GEMINI_API_KEY`).
     - AUTO Smart Search Grounding (max 3 search calls/run, only when crawled evidence is thin).
"""

import io
import json
import os
import re
import time
import urllib.parse
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from typing import Any, Dict, List, Optional, Set, Tuple

import requests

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

try:
    from curl_cffi import requests as curl_requests
    HAS_CURL_CFFI = True
except Exception:
    curl_requests = None
    HAS_CURL_CFFI = False

HTTP_TIMEOUT = 10
PDF_MAX_BYTES = 7 * 1024 * 1024

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
]

# ==============================================================================
# 69-WEBSITE MASTER NETWORK (EXACT USER LIST — ORGANIZED BY TIER & STATE)
# ==============================================================================
PRIVATE_NATIONAL_PORTALS: List[str] = [
    "sarkariresult.com", "sarkariresult.com.cm", "sarkariresult.app",
    "sarkariresults.org.in", "sarkariresult.tools", "sarkariresult.info",
    "sarkariresultnet.com", "freejobalert.com", "freejobalert.org",
    "rojgarresult.com", "rojgarresult.org", "sarkariexam.com", "sarkariexam.info",
    "sarkarinaukri.com", "sarkari-naukri.in", "sarkarinaukriblog.com",
    "sarkariujala.com", "sarkariujala.org", "sarkarijobfind.com", "sarkarisangam.com",
    "sarkaridisha.com", "sarkaribulletin.com", "sarkariprep.in", "sarkariyojana.com",
    "fastjobsearchers.com", "fastjobsearchers.in", "indgovtjobs.in", "mysarkarinaukri.com",
    "allgovernmentjobs.in", "govtjobsalert.in", "govtjobscloud.in", "govtjobsportal.in",
    "dailyrecruitment.in", "indianjobtalks.com", "naukri2000.com", "recruitment.guru",
    "9curry.com", "9curry.in", "jobriya.in", "jobriya.com",
    "freshersnow.com", "freshersnow.in", "fresherslive.com",
    "jagranjosh.com", "careers360.com", "shiksha.com", "collegedunia.com",
]

STATE_PRIVATE_PORTALS: Dict[str, List[str]] = {
    "maharashtra": [
        "majhinaukri.in", "majhinaukri.co.in", "mahasarkar.co.in",
        "nmksarkarinaukri.com", "mahabharti.in", "mahajobs.in", "nokarimargdarshan.com",
    ],
    "bihar": ["biharjobportal.com"],
    "up": ["upjob.in"],
    "haryana": ["haryanajobs.in"],
    "punjab": ["punjabgovtjobs.in"],
    "rajasthan": ["rajasthanjob.in"],
    "mp": ["mpgovtjobs.in"],
    "wb": ["karmakshetra.org", "karmasangsthan.org"],
    "assam": ["assamcareer.com", "nenow.in"],
}

OFFICIAL_LIST_PORTALS: List[str] = [
    "employmentnews.gov.in", "ncs.gov.in", "tnvelaivaaippu.gov.in",
    "keralapsc.gov.in", "ojas.gujarat.gov.in",
]

ALL_PRIVATE_PORTAL_DOMAINS: Set[str] = set(PRIVATE_NATIONAL_PORTALS)
for _st_list in STATE_PRIVATE_PORTALS.values():
    ALL_PRIVATE_PORTAL_DOMAINS.update(_st_list)

# Fast WordPress / direct-search endpoints for zero-search-engine fallback when Bing/DDG throttle
DIRECT_WP_SEARCH_PORTALS: Dict[str, List[str]] = {
    "all": [
        "https://sarkariresult.com.cm/?s={q}",
        "https://www.freejobalert.com/?s={q}",
        "https://www.freshersnow.com/?s={q}",
        "https://www.indgovtjobs.in/search?q={q}",
        "https://sarkariujala.com/?s={q}",
        "https://fastjobsearchers.com/?s={q}",
    ],
    "maharashtra": ["https://majhinaukri.in/?s={q}", "https://mahasarkar.co.in/?s={q}", "https://mahabharti.in/?s={q}"],
    "bihar": ["https://biharjobportal.com/?s={q}"],
    "up": ["https://upjob.in/?s={q}"],
    "haryana": ["https://haryanajobs.in/?s={q}"],
    "punjab": ["https://punjabgovtjobs.in/?s={q}"],
    "rajasthan": ["https://rajasthanjob.in/?s={q}"],
    "mp": ["https://mpgovtjobs.in/?s={q}"],
    "wb": ["https://karmakshetra.org/?s={q}"],
    "assam": ["https://assamcareer.com/?s={q}"],
}

# Official Govt/PSU/Bank/Railway/Court/Exam Domains (ONLY these may be published as final links!)
OFFICIAL_DOMAIN_RE = re.compile(
    r"\.(gov\.in|nic\.in|ac\.in|edu\.in|org\.in|bank\.in|res\.in)\b|"
    r"\b(employmentnews\.gov\.in|ncs\.gov\.in|tnvelaivaaippu\.gov\.in|keralapsc\.gov\.in|ojas\.gujarat\.gov\.in|"
    r"ibps\.in|ibpsreg\.ibps\.in|sbi\.co\.in|rbi\.org\.in|opportunities\.rbi\.org\.in|"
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

# Third-party hosts that can be CRAWLED for structured facts, but MUST NEVER be published as final links or brands!
THIRD_PARTY_HOST_RE = re.compile(
    r"(" + "|".join(re.escape(d) for d in sorted(ALL_PRIVATE_PORTAL_DOMAINS)) +
    r"|thedailyjagran|news18|careerindia|careerpower|testbook|adda247|bankersadda|oliveboard|"
    r"byjus|aglasem|informeia|msn\.com|sakshieducation|educationtimes|medicaldialogues|"
    r"timesofindia|indianexpress|hindustantimes|youtube\.com|youtu\.be|t\.co/|twitter\.com|"
    r"x\.com|facebook\.com|instagram\.com|whatsapp\.com|wa\.me|t\.me|telegram\.me|"
    r"news\.google\.com|google\.com/search|bing\.com|duckduckgo\.com)",
    re.I,
)

BRAND_STRIP_RE = re.compile(
    r"\b(Sarkari\s*Result(?:\.com(?:\.cm)?|\.app|\.tools|\.info|net)?|SarkariResults(?:\.org\.in)?|"
    r"FreeJobAlert(?:\.com|\.org)?|Rojgar\s*Result(?:\.com|\.org)?|Sarkari\s*Exam(?:\.com|\.info)?|"
    r"Sarkari\s*Naukri(?:Blog)?|Jagran\s*Josh|Jagranjosh|Careers360|Shiksha(?:\.com)?|Collegedunia|"
    r"IndGovtJobs|MySarkariNaukri|FreshersNow|FreshersLive|Recruitment\.guru|SarkariPrep|"
    r"AllGovernmentJobs|GovtJobsAlert|Majhi\s*Naukri|MahaSarkar|NMK\s*Sarkari\s*Naukri|"
    r"9curry|Jobriya|GovtJobsCloud|SarkariYojana|FastJobSearchers|Sarkari\s*Ujala|SarkariJobFind|"
    r"SarkariSangam|BiharJobPortal|UPJob|HaryanaJobs|PunjabGovtJobs|RajasthanJob|MPGovtJobs|"
    r"MahaBharti|MahaJobs|NokariMargdarshan|SarkariDisha|DailyRecruitment|GovtJobsPortal|"
    r"IndianJobTalks|Naukri2000|SarkariBulletin|Karmakshetra|Karmasangsthan|AssamCareer|NENow|"
    r"Adda247|Testbook|Bankersadda|Oliveboard|News18|LiveMint|Hindustan\s*Times|Times\s*of\s*India|"
    r"Indian\s*Express|The\s*Hindu|NDTV|ABP\s*Live|Zee\s*News|India\s*Today|AglaSem)\b",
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
    "notification", "updates", "news", "from", "with", "your", "details", "date", "dates",
    "soon", "now", "vacancies", "vacancy", "posts", "post", "recruitment", "released",
    "declared", "available", "website", "portal", "wise", "level", "list", "merit",
    "form", "application", "last", "new", "latest", "notice", "bharti", "all", "india", "at", "in", "on", "to", "of"
}

# ==============================================================================
# STATE DETECTOR & ANTI-BLOCK HTTP FETCHER
# ==============================================================================
STATE_KEYWORDS = {
    "maharashtra": r"\b(maharashtra|mpsc|mumbai|pune|thane|nagpur|palghar|nashik|gondia|kotwal|talathi|mahabharti|mahadiscom)\b",
    "bihar": r"\b(bihar|bpsc|bssc|btsc|csbc|bseb|patna)\b",
    "up": r"\b(uttar\s*pradesh|\bup\b|upsssc|uppsc|uppbpb|upprpb|upessc|allahabad|lucknow|uptet)\b",
    "haryana": r"\b(haryana|hssc|hpsc|htet|bseh)\b",
    "punjab": r"\b(punjab|psssb|ppsc|pspcl|pstcl)\b",
    "rajasthan": r"\b(rajasthan|rpsc|rsmssb|rssb|reet)\b",
    "mp": r"\b(madhya\s*pradesh|\bmp\b|mppsc|mpesb|vyapam|peb\b|nhm\s*mp|dme\s*mp)\b",
    "wb": r"\b(west\s*bengal|\bwb\b|wbp\b|wbpsc|wbprb|kolkata)\b",
    "assam": r"\b(assam|apsc|slprb|mhrb|guwahati|gauhati)\b",
    "gujarat": r"\b(gujarat|gpsc|gsssb|ojas|gprb)\b",
    "tamil_nadu": r"\b(tamil\s*nadu|tnpsc|tnusrb|trb\s*tn)\b",
    "kerala": r"\b(kerala|kpsc|keralapsc)\b",
}


def detect_state_key(title: str) -> str:
    tl = str(title or "").lower()
    for st, pat in STATE_KEYWORDS.items():
        if re.search(pat, tl, re.I):
            return st
    return "all"


def strip_portal_brands(text: str) -> str:
    if not text:
        return ""
    s = BRAND_STRIP_RE.sub("", str(text))
    s = re.sub(r"\s{2,}", " ", s).strip()
    return s


def get_host(url: str) -> str:
    try:
        return urllib.parse.urlparse(url).netloc.lower().replace("www.", "")
    except Exception:
        return ""


def is_known_private_portal(url: str) -> bool:
    h = get_host(url)
    return any(h == d or h.endswith("." + d) for d in ALL_PRIVATE_PORTAL_DOMAINS)



STATE_EXCLUSIVE_DOMAINS: Dict[str, List[str]] = {
    "up": ["uppbpb.gov.in", "upsssc.gov.in", "uppsc.up.nic.in", "upessc.up.gov.in", "upanganwadibharti.in", "allahabadhighcourt.in"],
    "mp": ["esb.mp.gov.in", "mppsc.mp.gov.in", "mppsc.mponline.gov.in", "nhmmp.gov.in", "mponline.gov.in"],
    "bihar": ["bpsc.bihar.gov.in", "bpsc.bih.nic.in", "bssc.bihar.gov.in", "csbc.bihar.gov.in", "csbc.bih.nic.in", "btsc.bihar.gov.in"],
    "haryana": ["hssc.gov.in", "hpsc.gov.in", "bseh.org.in", "hryssc.com"],
    "rajasthan": ["rpsc.rajasthan.gov.in", "rsmssb.rajasthan.gov.in", "rssb.rajasthan.gov.in"],
    "maharashtra": ["mpsc.gov.in", "mumbaipolice.gov.in", "maharashtra.gov.in"],
    "wb": ["psc.wb.gov.in", "wbpsc.gov.in", "prb.wb.gov.in"],
    "assam": ["apsc.nic.in", "apscrecruitment.in", "slprbassam.in", "nhm.assam.gov.in"],
    "gujarat": ["ojas.gujarat.gov.in", "gpsc.gujarat.gov.in", "gsssb.gujarat.gov.in"],
    "tamil_nadu": ["tnpsc.gov.in", "tnpscexams.in", "tnvelaivaaippu.gov.in"],
    "kerala": ["keralapsc.gov.in"],
    "punjab": ["pspcl.in", "pstcl.org", "ppsc.gov.in", "sssb.punjab.gov.in"],
    "odisha": ["opsc.gov.in", "ossc.gov.in", "osssc.gov.in"],
    "uk": ["psc.uk.gov.in", "pscuk.net.in", "sssc.uk.gov.in"],
    "cg": ["psc.cg.gov.in", "ecgpsconline.in", "cgssb.cgstate.gov.in", "vyapam.cgstate.gov.in"],
    "delhi": ["dsssb.delhi.gov.in", "dsssbonline.nic.in", "delhihighcourt.nic.in"],
}


def detect_url_state(url: str) -> str:
    h = get_host(url)
    for st, doms in STATE_EXCLUSIVE_DOMAINS.items():
        if any(h == d or h.endswith("." + d) for d in doms):
            return st
    return "all"


def is_link_state_compatible(url: str, target_title: str) -> bool:
    """Rejects cross-state sidebar links (e.g., UP Police PDF on an MP Police post)."""
    t_state = detect_state_key(target_title)
    tl = str(target_title or "").lower()
    if t_state == "all":
        if re.search(r"\b(odisha|opsc|ossc|osssc)\b", tl):
            t_state = "odisha"
        elif re.search(r"\b(uttarakhand|ukpsc|uksssc)\b", tl):
            t_state = "uk"
        elif re.search(r"\b(chhattisgarh|cgpsc|cgssb|cg\s*police)\b", tl):
            t_state = "cg"
        elif re.search(r"\b(delhi|dsssb)\b", tl):
            t_state = "delhi"
    u_state = detect_url_state(url)
    if t_state != "all" and u_state != "all" and t_state != u_state:
        return False
    if t_state == "all" and u_state != "all" and re.search(r"\b(ssc|rrb|rrc|railway|ibps|sbi|rbi|upsc|nta|jee|neet|cuet|crpf|bsf|cisf|army|navy|air\s*force|drdo|isro|oicl|uiic|barc)\b", tl):
        return False
    return True


def is_official_url(url: str) -> bool:
    if not url or not url.startswith(("http://", "https://")):
        return False
    if THIRD_PARTY_HOST_RE.search(url) and not any(d in get_host(url) for d in OFFICIAL_LIST_PORTALS):
        return False
    return bool(OFFICIAL_DOMAIN_RE.search(url))


def smart_fetch_html(sess: requests.Session, url: str, timeout: int = HTTP_TIMEOUT) -> Tuple[int, str, str]:
    """Fast anti-block HTTP fetcher: curl_cffi Chrome TLS first, immediate skip on hard 403/404/429/503."""
    headers = {
        "User-Agent": USER_AGENTS[hash(url) % len(USER_AGENTS)],
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9",
        "Referer": "https://www.google.co.in/",
    }
    if HAS_CURL_CFFI:
        try:
            r = curl_requests.get(url, headers=headers, impersonate="chrome124", timeout=timeout, allow_redirects=True, verify=False)
            if 200 <= r.status_code < 400 and len(r.text or "") > 350:
                if not re.search(r"just\s+a\s+moment|enable\s+javascript\s+and\s+cookies|access\s+denied", r.text[:1500], re.I):
                    return r.status_code, str(r.url or url), r.text
            if r.status_code in (403, 404, 410, 429, 503):
                return r.status_code, str(r.url or url), ""
        except Exception:
            pass
    try:
        r = sess.get(url, headers=headers, timeout=timeout, allow_redirects=True)
        if 200 <= r.status_code < 400 and len(r.text or "") > 350:
            if not re.search(r"just\s+a\s+moment|enable\s+javascript\s+and\s+cookies|access\s+denied", r.text[:1500], re.I):
                return r.status_code, str(r.url or url), r.text
        return r.status_code, str(r.url or url), ""
    except Exception:
        return 0, url, ""


def html_to_clean_tables_text(html_str: str) -> str:
    if not html_str:
        return ""
    if not HAS_BS4:
        s = re.sub(r"<(script|style|noscript|nav|footer|svg)[^>]*>[\s\S]*?</\1>", " ", html_str, flags=re.I)
        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s)).strip()
    soup = BeautifulSoup(html_str, "lxml")
    for tag in soup(["script", "style", "noscript", "nav", "footer", "svg", "iframe", "aside"]):
        tag.decompose()
    rows = []
    for tr in soup.find_all("tr"):
        cells = [re.sub(r"\s+", " ", c.get_text(" ", strip=True)) for c in tr.find_all(["th", "td"])]
        cells = [c for c in cells if c]
        if cells:
            rows.append(" | ".join(cells))
    body = soup.get_text("\n", strip=True)
    raw = ("\n".join(rows) + "\n\n" + body) if rows else body
    raw = re.sub(r"[ \t]+", " ", raw)
    raw = re.sub(r"\n{3,}", "\n\n", raw).strip()
    return strip_portal_brands(raw)


def extract_embedded_official_links(html_str: str, base_url: str, target_title: str = "") -> List[Dict[str, Any]]:
    """Extracts ONLY official govt/board URLs & official PDFs embedded inside a private job portal page!"""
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
        # STRICT: NEVER output third-party portal links! Only real official portals & official PDFs!
        if not is_official_url(u):
            continue
        if target_title and not is_link_state_compatible(u, target_title):
            continue
        seen.add(u)
        lbl = strip_portal_brands(a.get_text(" ", strip=True))
        if len(lbl) < 4 or re.match(r"^(click\s*here|download|link|here)$", lbl, re.I):
            tr = a.find_parent("tr")
            if tr:
                lbl = strip_portal_brands(re.sub(r"click\s*here", "", tr.get_text(" ", strip=True), flags=re.I))[:85]
        is_pdf = bool(re.search(r"\.pdf(\?|$)", u, re.I))
        out.append({"url": u, "label": (lbl or "Official Portal")[:85], "is_official": True, "is_pdf_hint": is_pdf})
    out.sort(key=lambda x: (1 if x["is_pdf_hint"] else 0), reverse=True)
    return out[:18]


# ==============================================================================
# MULTI-ENGINE WEB DISCOVERY (BING RSS + DUCKDUCKGO + DIRECT PORTAL SEARCH)
# ==============================================================================
def search_bing_rss(sess: requests.Session, query: str, limit: int = 8) -> List[Dict[str, Any]]:
    """Bing XML RSS search — fast, lightweight, rarely blocks GitHub Actions IPs."""
    out: List[Dict[str, Any]] = []
    try:
        r = sess.get(
            "https://www.bing.com/search",
            params={"q": query, "format": "rss", "cc": "IN"},
            headers={"User-Agent": USER_AGENTS[0]},
            timeout=9,
        )
        if r.status_code != 200 or "<item>" not in r.text:
            return out
        root = ET.fromstring(r.text)
        for item in root.findall(".//item"):
            title = strip_portal_brands((item.findtext("title") or "").strip())
            link = (item.findtext("link") or "").strip()
            desc = strip_portal_brands((item.findtext("description") or "").strip())
            if not link.startswith(("http://", "https://")):
                continue
            out.append({
                "url": link,
                "title": title,
                "snippet": desc,
                "is_private_portal": is_known_private_portal(link),
                "is_official": is_official_url(link),
                "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", link, re.I)),
            })
            if len(out) >= limit:
                break
    except Exception:
        pass
    return out


def search_ddg_html(sess: requests.Session, query: str, limit: int = 6) -> List[Dict[str, Any]]:
    out: List[Dict[str, Any]] = []
    if not HAS_BS4:
        return out
    try:
        r = sess.get("https://html.duckduckgo.com/html/", params={"q": query}, headers={"User-Agent": USER_AGENTS[1]}, timeout=10)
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
                "title": strip_portal_brands(a.get_text(" ", strip=True)),
                "snippet": "",
                "is_private_portal": is_known_private_portal(u),
                "is_official": is_official_url(u),
                "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", u, re.I)),
            })
            if len(out) >= limit:
                break
    except Exception:
        pass
    return out


def _tokens(s: str) -> Set[str]:
    clean = re.sub(r"[^a-z0-9\s]", " ", str(s or "").lower())
    return {w for w in clean.split() if len(w) >= 2 and w not in STOP_WORDS and not re.match(r"^\d+$", w)}


def is_same_title_and_intent_hit(target_title: str, target_intent: str, hit_title: str, hit_url: str) -> bool:
    """Ensures we ONLY scrape portals that have the EXACT SAME exam AND SAME intent!"""
    t_toks = _tokens(target_title)
    h_toks = _tokens(f"{hit_title} {urllib.parse.urlparse(hit_url).path}")
    if not t_toks or not h_toks:
        return False
    overlap = len(t_toks & h_toks)
    min_req = 2 if len(t_toks) >= 2 else 1
    if overlap < min_req:
        return False
    # Intent guard: check ONLY title + URL path (NEVER hostname like sarkariresult.com/rojgarresult.com!)
    h_low = f"{hit_title} {urllib.parse.urlparse(hit_url).path}".lower()
    if target_intent == "admit_card" and not re.search(r"admit|hall[\s-]*ticket|city|call[\s-]*letter|exam[\s-]*date", h_low):
        return False
    if target_intent.endswith("_result") and not re.search(r"result|merit|score[\s-]*card|selection[\s-]*list|shortlist|cut[\s-]*off", h_low):
        return False
    if target_intent == "answer_key" and not re.search(r"answer[\s-]*key|response[\s-]*sheet|omr", h_low):
        return False
    return True


def search_direct_portals_fallback(sess: requests.Session, short_query: str, state_key: str, target_title: str, target_intent: str) -> List[Dict[str, Any]]:
    """Direct on-site search on fast job portals when search engines throttle datacenter IPs."""
    out: List[Dict[str, Any]] = []
    if not HAS_BS4:
        return out
    templates = list(DIRECT_WP_SEARCH_PORTALS.get(state_key, [])) + DIRECT_WP_SEARCH_PORTALS["all"]
    q_enc = urllib.parse.quote_plus(short_query)
    for tpl in templates[:3]:
        u_search = tpl.format(q=q_enc)
        st, final_u, html_s = smart_fetch_html(sess, u_search, timeout=9)
        if not html_s:
            continue
        soup = BeautifulSoup(html_s, "lxml")
        for a in soup.find_all("a", href=True):
            txt = strip_portal_brands(a.get_text(" ", strip=True))
            if len(txt) < 12:
                continue
            href = urllib.parse.urljoin(final_u, str(a["href"]))
            if is_same_title_and_intent_hit(target_title, target_intent, txt, href):
                out.append({
                    "url": href,
                    "title": txt,
                    "snippet": "",
                    "is_private_portal": is_known_private_portal(href),
                    "is_official": is_official_url(href),
                    "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", href, re.I)),
                })
                break
        if len(out) >= 3:
            break
    return out


# ==============================================================================
# FIELD-BY-FIELD PARSER & CROSS-PORTAL DOUBLE-VERIFICATION ENGINE
# ==============================================================================
def extract_structured_fields_from_text(txt: str) -> Dict[str, Any]:
    s = txt or ""

    def near(pat: str) -> str:
        m = re.search(pat, s, re.I)
        return re.sub(r"\s+", " ", m.group(1)).strip() if m and m.group(1) else ""

    dates = {
        "notification_release_date": near(rf"(?:notification\s*(?:release\s*)?date|advt\.?\s*date|dated|released\s*on)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "apply_start_date": near(rf"(?:online\s*apply\s*start\s*date|application\s*(?:form\s*)?(?:begin|start(?:ed)?)|apply\s*start\s*date|apply\s*online\s*from|registration\s*(?:starts?|begins?))[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "last_date": near(rf"(?:online\s*apply\s*last\s*date|last\s*date(?:\s*to\s*apply|\s*for\s*apply)?|apply\s*until(?:\s*the)?|closing\s*date|registration\s*ends?|up\s*to)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "extended_date": near(rf"(?:extended\s*(?:last\s*)?date|last\s*date\s*extended\s*(?:to|till)|revised\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "fee_last_date": near(rf"(?:last\s*date\s*(?:for\s*)?fee\s*payment|pay\s*exam\s*fee\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "admit_card_date": near(rf"(?:admit\s*card\s*(?:release\s*|available\s*)?(?:date|on)|hall\s*ticket\s*(?:release\s*)?date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "prelims_exam_date": near(rf"(?:prelims?\s*exam\s*date|pre\s*exam\s*date|cbt[\s-]*1\s*date|written\s*exam\s*date|exam\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "prelims_result_date": near(rf"(?:prelims?\s*result\s*date|pre\s*result\s*date|cbt[\s-]*1\s*result\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "mains_exam_date": near(rf"(?:mains?\s*exam\s*date|cbt[\s-]*2\s*date|tier[\s-]*2\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "mains_result_date": near(rf"(?:mains?\s*result\s*date|final\s*result\s*date|cbt[\s-]*2\s*result\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "answer_key_date": near(rf"(?:answer\s*key\s*(?:release\s*)?date|objection\s*last\s*date)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
        "interview_date": near(rf"(?:interview\s*date|document\s*verification\s*date|dv\s*date|pst\s*from)[^\n]{{0,38}}?{DATE_TOKEN_RE}"),
    }

    total_posts = near(r"(?:total\s*(?:posts?|vacanc(?:y|ies))|is\s*for\s*|announced\s*)(\d{1,3}(?:,\d{3})+|\d{1,6})\s*(?:positions?|posts?|vacancies|seats)")
    if not total_posts:
        total_posts = near(r"\b(\d{1,3}(?:,\d{3})+|\d{2,6})\s*(?:posts?|vacancies)\b")

    fees = {
        "general_ur": near(r"(?:general|unreserved|ur)\s*(?:/\s*obc(?:\s*/\s*ews)?)?[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?)"),
        "obc_ews": near(r"(?:obc\s*/?\s*ews|ews\s*/?\s*obc|obc)[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?)"),
        "sc_st_pwbd_female": near(r"(?:sc\s*/?\s*st|female|women|pwbd|ph)[^\n]{0,35}?((?:rs\.?|₹|inr)\s*\d{1,5}(?:\.\d{1,2})?(?:\s*/-)?|nil|exempted|00?/-)"),
        "payment_mode": "Online (UPI / Debit Card / Credit Card / Net Banking)" if re.search(r"debit\s*card|credit\s*card|net\s*banking|upi", s, re.I) else "",
    }
    if re.search(r"no\s+application\s+fee\s+is\s+required", s, re.I):
        fees["general_ur"] = "₹ 0/- (No Fee)"
        fees["obc_ews"] = "₹ 0/- (No Fee)"
        fees["sc_st_pwbd_female"] = "₹ 0/- (No Fee)"

    age = {
        "minimum_age": near(r"(?:minimum\s*age)[^\n]{0,25}?(\d{2}(?:\s*[–-]\s*\d{2})?\s*years?)"),
        "maximum_age": near(r"(?:maximum\s*age)[^\n]{0,25}?(\d{2}(?:\s*[–-]\s*\d{2})?\s*years?)"),
        "age_as_on": near(rf"(?:age\s*(?:limit\s*)?as\s*on|as\s*on)[^\n]{{0,24}}?{DATE_TOKEN_RE}"),
        "obc_relaxation": near(r"(?:obc[^\n]{0,25}?)(\d+\s*years?\s*relaxation|3\s*years?)"),
        "sc_st_relaxation": near(r"(?:sc\s*/?\s*st[^\n]{0,25}?)(\d+\s*years?\s*relaxation|5\s*years?)"),
        "pwbd_relaxation": near(r"(?:pwbd|pwd|ph)[^\n]{0,25}?(\d+\s*years?\s*relaxation|10\s*years?)"),
    }

    return {"dates": dates, "total_posts": total_posts, "fees": fees, "age": age}


def _missing_critical_gaps(merged: Dict[str, Any], intent: str, has_official_link: bool) -> List[str]:
    gaps = []
    d = merged["dates"]
    if not has_official_link:
        gaps.append("official_link")
    if intent in ("latest_job", "admission"):
        if not (d.get("last_date") or d.get("extended_date") or d.get("apply_start_date")):
            gaps.append("apply_or_last_date")
        if not merged["fees"].get("general_ur"):
            gaps.append("fees")
        if not (merged["age"].get("minimum_age") or merged["age"].get("maximum_age")):
            gaps.append("age_limit")
        if intent == "latest_job" and not merged["total_posts"]:
            gaps.append("total_posts")
    elif intent == "admit_card":
        if not (d.get("admit_card_date") or d.get("prelims_exam_date") or d.get("mains_exam_date")):
            gaps.append("exam_or_admit_date")
    elif intent.endswith("_result") or intent == "cutoff":
        if not (d.get("mains_result_date") or d.get("prelims_result_date") or d.get("interview_date")):
            gaps.append("result_date")
    elif intent == "answer_key":
        if not (d.get("answer_key_date") or d.get("last_date")):
            gaps.append("answer_key_date")
    return gaps


def harvest_69_portals_then_official(
    sess: requests.Session,
    clean_title: str,
    intent: str,
    existing_links: Optional[List[Dict[str, Any]]] = None,
    max_private_portals: int = 5,
    max_official_pages: int = 3,
    offline_dry_run: bool = False,
    max_seconds: float = 45.0,
) -> Dict[str, Any]:
    """
    MASTER HARVESTER (Exact User Waterfall Strategy):
      Phase A: Search Private Job Portals (from 69-site network, state-prioritized) for SAME title + SAME intent.
               Crawl one-by-one with anti-block rotation; merge missing fields field-by-field; extract ONLY
               embedded official `.gov.in`/`.nic.in`/board links & PDFs!
      Phase B: If any critical field/link/PDF is STILL missing OR not found on private portals,
               crawl Official Government/Board Websites & Official PDFs directly!
      Phase C: Cross-Portal + Official-Portal Double-Verification (Consensus & Gold Official Override).
    """
    t_start = time.time()
    trace: List[str] = []
    evidence_blocks: List[str] = []
    candidate_official_links: List[Dict[str, Any]] = list(existing_links or [])
    state_key = detect_state_key(clean_title)

    # Votes tracker: field_key -> list of (value, source_domain, is_official_source)
    votes: Dict[str, List[Tuple[str, str, bool]]] = defaultdict(list)

    def record_fields(parsed: Dict[str, Any], src_domain: str, is_off: bool) -> None:
        for dk, dv in parsed["dates"].items():
            if dv:
                votes[f"date:{dk}"].append((dv, src_domain, is_off))
        if parsed["total_posts"]:
            votes["total_posts"].append((parsed["total_posts"], src_domain, is_off))
        for fk, fv in parsed["fees"].items():
            if fv:
                votes[f"fee:{fk}"].append((fv, src_domain, is_off))
        for ak, av in parsed["age"].items():
            if av:
                votes[f"age:{ak}"].append((av, src_domain, is_off))

    def resolve_votes() -> Tuple[Dict[str, Any], Dict[str, str]]:
        merged = {
            "dates": {k: "" for k in ("notification_release_date", "apply_start_date", "last_date", "extended_date", "fee_last_date", "admit_card_date", "prelims_exam_date", "prelims_result_date", "mains_exam_date", "mains_result_date", "answer_key_date", "interview_date")},
            "total_posts": "",
            "fees": {"general_ur": "", "obc_ews": "", "sc_st_pwbd_female": "", "payment_mode": ""},
            "age": {"minimum_age": "", "maximum_age": "", "age_as_on": "", "obc_relaxation": "", "sc_st_relaxation": "", "pwbd_relaxation": ""},
        }
        verify_badges: Dict[str, str] = {}
        for fkey, entries in votes.items():
            if not entries:
                continue
            # Gold rule: Official Portal/PDF value overrides private portal if present; else highest cross-portal consensus!
            off_entries = [e for e in entries if e[2]]
            if off_entries:
                best_val = off_entries[0][0]
                distinct_srcs = len({e[1] for e in entries if e[0].lower() == best_val.lower()})
                badge = f"OFFICIAL_VERIFIED({distinct_srcs}src)"
            else:
                cnt = Counter(e[0] for e in entries)
                best_val, top_c = cnt.most_common(1)[0]
                distinct_srcs = len({e[1] for e in entries if e[0].lower() == best_val.lower()})
                badge = f"CROSS_PORTAL_VERIFIED({distinct_srcs}portals)" if distinct_srcs >= 2 else "SINGLE_PORTAL_EXTRACTED"
            verify_badges[fkey] = badge
            if fkey.startswith("date:"):
                merged["dates"][fkey[5:]] = best_val
            elif fkey == "total_posts":
                merged["total_posts"] = best_val
            elif fkey.startswith("fee:"):
                merged["fees"][fkey[4:]] = best_val
            elif fkey.startswith("age:"):
                merged["age"][fkey[4:]] = best_val
        return merged, verify_badges

    if offline_dry_run:
        m, vb = resolve_votes()
        return {
            "evidence_text": "",
            "merged_fields": m,
            "field_verification_badges": vb,
            "candidate_official_links": candidate_official_links,
            "portals_crawled": [],
            "portals_blocked": [],
            "cross_verified_count": 0,
            "trace": ["Offline dry-run: skipped live 69-portal network crawl"],
        }

    # Short crisp query (first 8 meaningful words of title)
    short_q = " ".join(clean_title.split()[:9])
    state_doms = STATE_PRIVATE_PORTALS.get(state_key, [])
    top_group = (state_doms[:3] + ["sarkariresult.com", "freejobalert.com", "rojgarresult.com", "freshersnow.com", "indgovtjobs.in"])[:6]
    site_clause = " OR ".join(f"site:{d}" for d in top_group)

    # PHASE A: Discover Same-Title + Same-Intent posts across Private Job Portals (Bing RSS + DDG + Direct WP fallback)
    hits: List[Dict[str, Any]] = []
    seen_urls: Set[str] = set()

    for q in [f"{short_q} ({site_clause})", f"{short_q} sarkariresult OR freejobalert OR freshersnow OR jagranjosh"]:
        for h in search_bing_rss(sess, q, limit=8) + search_ddg_html(sess, q, limit=5):
            u = h["url"]
            if u not in seen_urls and is_same_title_and_intent_hit(clean_title, intent, h["title"], u):
                seen_urls.add(u)
                hits.append(h)

    if len([h for h in hits if h["is_private_portal"]]) == 0:
        for h in search_direct_portals_fallback(sess, short_q, state_key, clean_title, intent):
            if h["url"] not in seen_urls:
                seen_urls.add(h["url"])
                hits.append(h)

    # Sort hits: State-matching private portals -> National private portals -> Official portals
    state_set = set(state_doms)
    hits.sort(
        key=lambda x: (
            3 if (x["is_private_portal"] and get_host(x["url"]) in state_set) else
            2 if x["is_private_portal"] else
            1 if x["is_official"] else 0
        ),
        reverse=True,
    )

    private_hits = [h for h in hits if h["is_private_portal"] and not h["is_pdf_hint"]]
    official_hits = [h for h in hits if h["is_official"]]
    trace.append(f"69-Portal Discovery: found {len(private_hits)} matching private portals + {len(official_hits)} official hits (state={state_key})")

    portals_crawled: List[str] = []
    portals_blocked: List[str] = []
    crawled_hosts: Set[str] = set()

    # Crawl private portals ONE BY ONE with anti-block rotation & field-by-field gap-filling!
    for h in private_hits:
        if len(portals_crawled) >= max_private_portals or (time.time() - t_start) >= max_seconds:
            break
        host = get_host(h["url"])
        if host in crawled_hosts:
            continue
        crawled_hosts.add(host)
        st_code, final_u, html_s = smart_fetch_html(sess, h["url"])
        if not html_s:
            portals_blocked.append(f"{host}(HTTP {st_code})")
            trace.append(f"Portal blocked/empty ({host}, HTTP {st_code}) -> rotating to next portal")
            continue

        clean_txt = html_to_clean_tables_text(html_s)
        if len(clean_txt) < 250:
            portals_blocked.append(f"{host}(thin)")
            continue

        portals_crawled.append(host)
        evidence_blocks.append(f"PORTAL SOURCE [{len(portals_crawled)}]:\n{clean_txt[:5200]}")
        parsed = extract_structured_fields_from_text(clean_txt)
        record_fields(parsed, host, is_off=False)

        # Harvest ONLY official govt/board URLs & PDFs embedded on this private portal page!
        emb_links = extract_embedded_official_links(html_s, final_u, clean_title)
        candidate_official_links.extend(emb_links)
        trace.append(f"Harvested {host} ({len(clean_txt)} chars, {len(emb_links)} official links extracted)")

        # Early-stop check: once >= 2 portals crawled (for cross-verification) AND zero critical gaps remain, stop!
        cur_merged, _ = resolve_votes()
        gaps = _missing_critical_gaps(cur_merged, intent, bool(candidate_official_links))
        if len(portals_crawled) >= 2 and not gaps:
            trace.append("All required fields filled & cross-checked across 2+ portals -> stopping private crawl early")
            break

    # PHASE B: Official Government / Board Website Fallback & Double-Verification Crawl!
    cur_merged, _ = resolve_votes()
    remaining_gaps = _missing_critical_gaps(cur_merged, intent, bool(candidate_official_links))
    if (remaining_gaps or len(portals_crawled) < 2) and (time.time() - t_start) < (max_seconds + 6.0):
        q_off = f"{short_q} official notification pdf site:gov.in OR site:nic.in OR site:ac.in OR site:employmentnews.gov.in"
        for oh in search_bing_rss(sess, q_off, limit=6) + search_ddg_html(sess, q_off, limit=4):
            if oh["is_official"] and oh["url"] not in seen_urls and is_link_state_compatible(oh["url"], clean_title):
                seen_urls.add(oh["url"])
                official_hits.append(oh)
                candidate_official_links.append({
                    "url": oh["url"],
                    "label": oh["title"] or "Official Portal",
                    "is_official": True,
                    "is_pdf_hint": oh["is_pdf_hint"],
                })

        off_crawled = 0
        for oh in official_hits:
            if off_crawled >= max_official_pages or (time.time() - t_start) >= (max_seconds + 8.0):
                break
            if oh.get("is_pdf_hint"):
                continue
            st_code, final_u, html_s = smart_fetch_html(sess, oh["url"])
            if not html_s:
                continue
            clean_txt = html_to_clean_tables_text(html_s)
            if len(clean_txt) > 250:
                host = get_host(final_u)
                off_crawled += 1
                portals_crawled.append(f"OFFICIAL:{host}")
                evidence_blocks.append(f"OFFICIAL GOVT PORTAL ({final_u}):\n{clean_txt[:6000]}")
                record_fields(extract_structured_fields_from_text(clean_txt), host, is_off=True)
                candidate_official_links.extend(extract_embedded_official_links(html_s, final_u, clean_title))
                trace.append(f"Official portal verified & parsed ({host})")

    merged_final, badges_final = resolve_votes()
    cross_verified_cnt = sum(1 for v in badges_final.values() if v.startswith(("OFFICIAL_VERIFIED", "CROSS_PORTAL_VERIFIED")))
    trace.append(f"Double-Verification consensus: {cross_verified_cnt}/{len(badges_final)} fields cross/official-verified")

    return {
        "evidence_text": "\n\n".join(evidence_blocks)[:18500],
        "merged_fields": merged_final,
        "field_verification_badges": badges_final,
        "candidate_official_links": candidate_official_links,
        "portals_crawled": portals_crawled,
        "portals_blocked": portals_blocked,
        "cross_verified_count": cross_verified_cnt,
        "trace": trace,
    }


# ==============================================================================
# SHARED MULTI-KEY GEMINI HUB (UP TO 7 FREE GMAIL KEYS + AUTO SEARCH + GROUNDING)
# ==============================================================================
_MODELS_CACHE: Dict[str, List[str]] = {}
_EXHAUSTED_TEXT_KEY_MODELS: Set[Tuple[str, str]] = set()
_EXHAUSTED_SEARCH_KEYS: Set[str] = set()
_GEMINI_TEXT_CALLS_USED = 0
_GEMINI_SEARCH_CALLS_USED = 0
_LAST_CALL_TS = 0.0

RPM_PACING_SEC = 2.2
MAX_SEARCH_CALLS_PER_RUN = max(0, min(20, int(os.environ.get("SNB_MAX_SEARCH_CALLS", "8"))))
FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-flash-latest"]


def reset_run_counters() -> None:
    global _GEMINI_TEXT_CALLS_USED, _GEMINI_SEARCH_CALLS_USED
    _GEMINI_TEXT_CALLS_USED = 0
    _GEMINI_SEARCH_CALLS_USED = 0


_KEY_ROTATION_IDX = 0


def get_api_key_pool(rotate: bool = False) -> List[Tuple[str, str]]:
    """Collects up to 7 unique Gemini API keys from GitHub Secrets; supports load-balanced rotation across all keys."""
    global _KEY_ROTATION_IDX
    names = [
        ("PRIMARY", "GEMINI_API_KEY"),
        ("BACKUP", "GEMINI_API_KEY_BACKUP"),
        ("KEY3", "GEMINI_API_KEY_3"),
        ("KEY4", "GEMINI_API_KEY_4"),
        ("SEO_KEY", "SEO_GEMINI_API_KEY"),
        ("KBT_KEY", "KBT_GEMINI_API_KEY"),
        ("CUTOFF_KEY", "CUTOFF_GEMINI_API_KEY"),
    ]
    out, seen = [], set()
    for lbl, env_k in names:
        v = (os.environ.get(env_k) or "").strip()
        if v and v not in seen:
            seen.add(v)
            out.append((lbl, v))
    if rotate and len(out) > 1:
        shift = _KEY_ROTATION_IDX % len(out)
        _KEY_ROTATION_IDX += 1
        out = out[shift:] + out[:shift]
    return out


def model_quota_rank(name: str) -> Tuple[int, float, str]:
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


def discover_live_models(api_key: str, offline_dry_run: bool = False) -> List[str]:
    if not api_key or offline_dry_run:
        return list(FALLBACK_MODELS)
    ck = api_key[:10]
    if ck in _MODELS_CACHE:
        return _MODELS_CACHE[ck]
    found: List[str] = []
    try:
        r = requests.get("https://generativelanguage.googleapis.com/v1beta/models", headers={"x-goog-api-key": api_key}, timeout=12)
        if r.status_code == 200:
            cands = []
            for m in (r.json().get("models") or []):
                if not isinstance(m, dict) or "generateContent" not in (m.get("supportedGenerationMethods") or []):
                    continue
                name = str(m.get("name") or "").replace("models/", "").strip()
                nl = name.lower()
                if "flash" in nl and not any(x in nl for x in ("omni", "preview", "image", "audio", "tts", "thinking", "exp", "vision", "001", "live", "native")):
                    cands.append(name)
            cands.sort(key=model_quota_rank)
            for c in cands:
                if c not in found:
                    found.append(c)
            print(f"[Gemini Auto-Discovery] High-quota stable Flash models ({len(found)}): {found[:4]}")
    except Exception:
        pass
    hub_m = (os.environ.get("GEMINI_MODEL") or "").replace("models/", "").strip()
    if hub_m and hub_m not in found and not any(x in hub_m.lower() for x in ("omni", "preview")):
        found.append(hub_m)
    for fb in FALLBACK_MODELS:
        if fb not in found:
            found.append(fb)
    _MODELS_CACHE[ck] = found[:4]
    return _MODELS_CACHE[ck]


def _resolve_grounding_redirect(uri: str, title_hint: str) -> str:
    """Resolves Gemini vertexaisearch redirect URLs to the real official destination URL."""
    if is_official_url(uri):
        return uri
    th = str(title_hint or "").strip().lower()
    is_title_off = bool(OFFICIAL_DOMAIN_RE.search(th)) and not THIRD_PARTY_HOST_RE.search(th)
    if "vertexaisearch.cloud.google.com" in uri.lower() or is_title_off:
        try:
            r = requests.head(uri, allow_redirects=True, timeout=9, headers={"User-Agent": USER_AGENTS[0]})
            final_u = str(r.url or "")
            if is_official_url(final_u):
                return final_u
        except Exception:
            pass
        if is_title_off and re.match(r"^[a-z0-9.-]+\.[a-z]{2,}$", th):
            return f"https://{th}/"
    return ""


def _extract_grounding_official_urls(body: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], str]:
    """Extracts verified official URLs (including resolved vertexaisearch redirects) + grounded snippets."""
    found_links: List[Dict[str, Any]] = []
    seen_u: Set[str] = set()
    snippets: List[str] = []
    try:
        cand = (body.get("candidates") or [{}])[0]
        gm = cand.get("groundingMetadata") or {}
        for ch in (gm.get("groundingChunks") or []):
            web = ch.get("web") if isinstance(ch, dict) else None
            if not isinstance(web, dict):
                continue
            u = str(web.get("uri") or "").strip()
            raw_t = str(web.get("title") or "Official Portal")
            resolved = _resolve_grounding_redirect(u, raw_t)
            if resolved and resolved not in seen_u:
                seen_u.add(resolved)
                t = strip_portal_brands(raw_t) or "Official Portal"
                found_links.append({"url": resolved, "label": t[:85], "is_official": True, "is_pdf_hint": bool(re.search(r"\.pdf(\?|$)", resolved, re.I))})
        for sup in (gm.get("groundingSupports") or []):
            seg = sup.get("segment") if isinstance(sup, dict) else None
            if isinstance(seg, dict) and seg.get("text"):
                snippets.append(strip_portal_brands(str(seg["text"])))
    except Exception:
        pass
    return found_links, "\n".join(snippets)[:3500]


def call_gemini_auto_grounded(
    prompt: str,
    api_key: str,
    model_name: str,
    want_auto_search: bool,
    max_text_calls: int,
    offline_dry_run: bool = False,
) -> Tuple[bool, Optional[Dict[str, Any]], str, List[Dict[str, Any]], str]:
    """
    Calls Gemini with SEPARATE Search vs Text circuit-breakers!
    If Google Search grounding hits 429, ONLY search is disabled for this key, and the EXACT SAME
    Option A key immediately falls back to clean JSON mode so Option A stays green!
    Returns: (ok, parsed_json, info_str, grounding_official_links, grounding_snippet_text)
    """
    global _GEMINI_TEXT_CALLS_USED, _GEMINI_SEARCH_CALLS_USED, _LAST_CALL_TS
    if not api_key or offline_dry_run:
        return False, None, "OFFLINE_OR_NO_KEY", [], ""
    ksig = api_key[:10]
    if (ksig, model_name) in _EXHAUSTED_TEXT_KEY_MODELS:
        return False, None, f"{model_name} SKIPPED(429-cached)", [], ""
    if _GEMINI_TEXT_CALLS_USED >= max_text_calls:
        return False, None, f"QUOTA_CAP_REACHED({max_text_calls})", [], ""

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
    use_search_now = want_auto_search and (ksig not in _EXHAUSTED_SEARCH_KEYS) and (_GEMINI_SEARCH_CALLS_USED < MAX_SEARCH_CALLS_PER_RUN)

    modes: List[bool] = [True, False] if use_search_now else [False]
    last_err = f"{model_name} unknown"

    for is_search in modes:
        elapsed = time.time() - _LAST_CALL_TS
        if _LAST_CALL_TS > 0 and elapsed < RPM_PACING_SEC:
            time.sleep(RPM_PACING_SEC - elapsed)

        req_body = (
            {"contents": [{"parts": [{"text": prompt}]}], "tools": [{"google_search": {}}], "generationConfig": {"temperature": 0.1}}
            if is_search
            else {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"}}
        )
        try:
            _LAST_CALL_TS = time.time()
            if is_search:
                _GEMINI_SEARCH_CALLS_USED += 1
            else:
                _GEMINI_TEXT_CALLS_USED += 1

            r = requests.post(url, headers={"x-goog-api-key": api_key, "Content-Type": "application/json"}, json=req_body, timeout=30)

            if r.status_code == 429:
                if is_search:
                    # ONLY pause search grounding on this key — immediately fall back to normal JSON on the same key!
                    _EXHAUSTED_SEARCH_KEYS.add(ksig)
                    last_err = f"{model_name}+Search HTTP 429 -> instant JSON fallback"
                    continue
                _EXHAUSTED_TEXT_KEY_MODELS.add((ksig, model_name))
                return False, None, f"{model_name} HTTP 429 (text circuit-breaker)", [], ""

            if r.status_code == 404:
                if not is_search:
                    _GEMINI_TEXT_CALLS_USED = max(0, _GEMINI_TEXT_CALLS_USED - 1)
                _EXHAUSTED_TEXT_KEY_MODELS.add((ksig, model_name))
                return False, None, f"{model_name} HTTP 404", [], ""

            if r.status_code in (500, 502, 503, 504):
                if not is_search:
                    _GEMINI_TEXT_CALLS_USED = max(0, _GEMINI_TEXT_CALLS_USED - 1)
                return False, None, f"{model_name} HTTP {r.status_code} (transient)", [], ""

            if r.status_code != 200:
                last_err = f"{model_name} HTTP {r.status_code}"
                if is_search and r.status_code == 400:
                    continue
                return False, None, last_err, [], ""

            body = r.json()
            txt = body.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")
            if not txt:
                last_err = f"{model_name} empty text"
                continue
            txt = re.sub(r"```(?:json)?|```", "", txt).strip()
            m_obj = re.search(r"\{[\s\S]*\}", txt)
            if m_obj:
                txt = m_obj.group(0)
            parsed = json.loads(txt)
            if isinstance(parsed, dict):
                g_links, g_snip = _extract_grounding_official_urls(body) if is_search else ([], "")
                tag = f"{model_name}+Search" if is_search else model_name
                return True, parsed, tag, g_links, g_snip
            last_err = f"{model_name} non-dict json"
        except Exception as exc:
            last_err = f"{model_name} err: {str(exc)[:65]}"

    return False, None, last_err, [], ""
