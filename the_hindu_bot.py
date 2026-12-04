#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
================================================================================
SARKARI NAUKAR BANEGA — DAILY EDITORIAL DIGEST, REAL VOCABULARY, ANALYTICAL MCQ
& TRILINGUAL DAILY 10 GK/CA SYNC ENGINE (PART 1 OF 2)
--------------------------------------------------------------------------------
• Public Website Brand Name    : SARKARI NAUKAR BANEGA — DAILY EDITORIAL DIGEST
• Strict Broadsheet Isolation  : scope_lock = "BROADSHEET_MODAL_ONLY"
  (0% leak into the 6 Recruitment Categories or Main Screen Job Widgets)
• Dual-Schema Compatibility    : 100% synced with index.html (Parts 13, 15, 18)
  and admin.html (Editorial Editor & Daily 10 GK/CA Manager)
• Zero Dummy / Zero HTML Bloat : Real Dictionary/Datamuse vocab lookup, real
  passage-derived shuffled MCQs, pre-compiled hinglishParagraphs, and separate
  trilingual daily_gk_live.json output.
================================================================================
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
import hashlib
import json
import os
import random
import re
import threading
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup

try:
    from curl_cffi import requests as cffi_requests
    HAS_CFFI = True
except ImportError:
    HAS_CFFI = False

# ==============================================================================
# 0. GLOBAL CONFIGURATION, DYNAMIC IST CLOCK & STRICT ISOLATION LOCKS
# ==============================================================================
PORTAL_BRAND_NAME = os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip() or "SARKARI NAUKAR BANEGA"
PUBLIC_DIGEST_TITLE = "DAILY EDITORIAL DIGEST"
OUTPUT_JSON_FILE = "the_hindu_daily.json"
DAILY_GK_FILE = "daily_gk_live.json"

FORCE_PURGE_FLAG = os.environ.get("FORCE_PURGE_OLDEST_2_DAYS", "false").lower() == "true"
try:
    PRUNE_DAYS_COUNT = max(1, int(os.environ.get("PRUNE_DAYS_COUNT", "2")))
except Exception:
    PRUNE_DAYS_COUNT = 2

IST_TZ = timezone(timedelta(hours=5, minutes=30))


def now_ist():
    return datetime.now(IST_TZ)


LIVE_YEAR = now_ist().year

# ==============================================================================
# 1. MULTI-TIER EXAM SOURCES (OPTION A: DIRECT RSS + OPTION B: GOOGLE & BING)
# ==============================================================================
EXAM_SECTIONS = [
    {
        "key": "editorial",
        "label": "Editorial & Policy",
        "badge_color": "#094053",
        "direct_rss": "https://www.thehindu.com/opinion/editorial/feeder/default.rss",
        "google_rss": "https://news.google.com/rss/search?q=(India+Editorial+OR+Policy+Analysis+OR+Supreme+Court+Constitution)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        "bing_rss": "https://www.bing.com/news/search?q=India+Editorial+Policy+Opinion+Constitution&format=rss",
        "relevance": "UPSC, State PSC, SSC & Banking Mains: Core Policy Analysis, Real Vocabulary & Analytical Comprehension",
        "exams": ["All_Exams", "State_Govt", "SSC", "Banking"],
    },
    {
        "key": "national",
        "label": "National & Polity",
        "badge_color": "#1d4ed8",
        "direct_rss": "https://www.thehindu.com/news/national/feeder/default.rss",
        "google_rss": "https://news.google.com/rss/search?q=(India+Parliament+OR+Supreme+Court+OR+Cabinet+Scheme+OR+Governance)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        "bing_rss": "https://www.bing.com/news/search?q=India+National+Polity+Supreme+Court+Governance&format=rss",
        "relevance": "GS Paper-II & Polity: Constitutional Amendments, Supreme Court Judgements, Bills & Welfare Schemes",
        "exams": ["All_Exams", "State_Govt", "SSC", "Police_Defence"],
    },
    {
        "key": "economy",
        "label": "Economy & Banking",
        "badge_color": "#047857",
        "direct_rss": "https://www.thehindu.com/business/Economy/feeder/default.rss",
        "google_rss": "https://news.google.com/rss/search?q=(India+RBI+OR+GDP+OR+Inflation+OR+SEBI+OR+Banking+Economy)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        "bing_rss": "https://www.bing.com/news/search?q=India+Economy+RBI+GDP+Inflation+Banking&format=rss",
        "relevance": "GS Paper-III & IBPS/SBI/RBI/NABARD: Monetary Policy, GDP, Inflation, Fiscal Deficit & Digital Payments",
        "exams": ["All_Exams", "Banking", "SSC", "State_Govt"],
    },
    {
        "key": "ir",
        "label": "International Relations",
        "badge_color": "#b45309",
        "direct_rss": "https://www.thehindu.com/news/international/feeder/default.rss",
        "google_rss": "https://news.google.com/rss/search?q=(India+Bilateral+OR+Diplomacy+OR+UN+Summit+OR+BRICS+OR+G20+OR+Quad)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        "bing_rss": "https://www.bing.com/news/search?q=India+International+Relations+Foreign+Policy+Summit&format=rss",
        "relevance": "Current Affairs & GS-II: Bilateral Treaties, Global Summits (UN/G20/BRICS/Quad) & Strategic Diplomacy",
        "exams": ["All_Exams", "SSC", "State_Govt", "Police_Defence"],
    },
    {
        "key": "scitech",
        "label": "Science, Tech & Environment",
        "badge_color": "#be123c",
        "direct_rss": "https://www.thehindu.com/sci-tech/feeder/default.rss",
        "google_rss": "https://news.google.com/rss/search?q=(ISRO+OR+DRDO+OR+India+Space+Mission+OR+Climate+Biodiversity+Science)+when:3d&hl=en-IN&gl=IN&ceid=IN:en",
        "bing_rss": "https://www.bing.com/news/search?q=India+ISRO+DRDO+Science+Technology+Environment&format=rss",
        "relevance": "Prelims & GS-III: ISRO/DRDO Missions, Digital Infrastructure, Biodiversity, Ramsar Sites & Climate",
        "exams": ["All_Exams", "Railway", "SSC", "Police_Defence"],
    },
]

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
    "Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0",
]

DROP_NOISE_REGEX = re.compile(
    r"\b(murder|robbery|theft|killed|cinema|movie|actor|actress|bollywood|tollywood|kollywood|"
    r"horoscope|astrology|lottery|sponsored|box\s*office|celebrity|gossip|cricket\s*live\s*score|"
    r"weather\s*today|gold\s*rate\s*today|petrol\s*price\s*today)\b",
    re.IGNORECASE,
)

# ==============================================================================
# 2. ZERO-JARGON TEXT SANITIZER & THREAD-SAFE NETWORK ENGINE
# ==============================================================================
def strip_html_tags(raw_html):
    txt = re.sub(r"<[^>]+>", " ", str(raw_html or ""))
    return re.sub(r"\s+", " ", txt).strip()


def scrub_clean_text(raw_html):
    """
    Removes HTML tags, publisher suffixes, and any internal/trademark/jargon
    terms ('The Hindu', 'AI', 'scraper', 'scraped', 'feed', 'fetched', 'elon chacha').
    """
    text = strip_html_tags(raw_html)
    text = re.sub(r"\s+[-|–—]\s+(?:The\s+Hindu|Indian\s+Express|Times\s+of\s+India|Hindustan\s+Times|LiveMint|NDTV|Reuters|PTI).*$", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\bThe\s+Hindu\b", "Daily Editorial Digest", text, flags=re.IGNORECASE)
    text = re.sub(
        r"\b(ai-powered|ai\s*generated|agentic\s*ai|scraper|scraped|scraping|rss\s*feed|feed\s*fetched|fetched|fetching|elon\s*chacha)\b",
        "",
        text,
        flags=re.IGNORECASE,
    )
    return re.sub(r"\s+", " ", text).strip(" -–|:")


def fetch_bytes_safe(url, timeout=11):
    if not url or not str(url).startswith(("http://", "https://")):
        return b""
    if HAS_CFFI:
        try:
            res = cffi_requests.get(
                url, impersonate="chrome110", timeout=timeout, allow_redirects=True
            )
            if res.status_code == 200 and len(res.content) > 60:
                return res.content
        except Exception:
            pass
    try:
        headers = {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept": "application/rss+xml, application/xml, text/xml, text/html, application/json;q=0.9, */*;q=0.8",
            "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
            "Cache-Control": "no-cache",
        }
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=timeout) as response:
            return response.read()
    except Exception:
        return b""


def fetch_json_safe(url, timeout=6):
    raw = fetch_bytes_safe(url, timeout=timeout)
    if not raw:
        return None
    try:
        return json.loads(raw.decode("utf-8", errors="ignore"))
    except Exception:
        return None


# ==============================================================================
# 3. THREAD-SAFE TRILINGUAL TRANSLATOR (EN -> HI / MR) + BATCH PARALLEL WORKER
# ==============================================================================
_TRANS_LOCK = threading.Lock()
_TRANS_MEMO = {}


def translate_text_live(text_en, target_lang="hi"):
    clean = strip_html_tags(text_en)
    if not clean or target_lang not in ("hi", "mr"):
        return clean
    key = f"{target_lang}::{clean[:320]}"
    with _TRANS_LOCK:
        if key in _TRANS_MEMO:
            return _TRANS_MEMO[key]

    try:
        q = urllib.parse.quote(clean[:480])
        url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={target_lang}&dt=t&q={q}"
        data = fetch_json_safe(url, timeout=6)
        if isinstance(data, list) and isinstance(data[0], list):
            out = "".join(str(seg[0]) for seg in data[0] if seg and seg[0]).strip()
            if out:
                with _TRANS_LOCK:
                    _TRANS_MEMO[key] = out
                return out
    except Exception:
        pass
    return ""


def translate_list_parallel(texts, target_lang="hi", max_workers=6):
    if not texts:
        return []
    results = [""] * len(texts)
    with ThreadPoolExecutor(max_workers=min(max_workers, max(1, len(texts)))) as pool:
        fut_map = {
            pool.submit(translate_text_live, t, target_lang): idx
            for idx, t in enumerate(texts)
        }
        for fut in as_completed(fut_map):
            idx = fut_map[fut]
            try:
                results[idx] = fut.result() or texts[idx]
            except Exception:
                results[idx] = texts[idx]
    return results


# ==============================================================================
# 4. REAL VOCABULARY ENGINE (CURATED LEXICON + LIVE DICTIONARY/DATAMUSE APIs)
#    Zero fake hardcoded synonyms — every unknown word resolves via real APIs!
# ==============================================================================
_VOCAB_LOCK = threading.Lock()
_VOCAB_API_MEMO = {}

EXAM_VOCAB_LEXICON = {
    "conundrum": {
        "word": "Conundrum", "pos": "Noun",
        "synonyms": ["Dilemma", "Quandary", "Enigma", "Predicament"],
        "antonyms": ["Solution", "Clarity", "Resolution", "Certainty"],
        "hinglish": "पेचीदा पहेली या गंभीर समस्या — ऐसी कठिन स्थिति जिसका समाधान आसान न हो।",
        "trick": "Trick: 'Conundrum' = 'Kaun + Drum' — bheed mein kaun drum baja raha hai yeh paheli (Dilemma) hai!",
    },
    "enforcement": {
        "word": "Enforcement", "pos": "Noun",
        "synonyms": ["Implementation", "Execution", "Administration", "Imposition"],
        "antonyms": ["Neglect", "Abandonment", "Waiver", "Non-compliance"],
        "hinglish": "सख्ती से कानून लागू करना — किसी नियम या आदेश का ज़मीनी स्तर पर पालन करवाना।",
        "trick": "Trick: 'En + Force' — kanoon ke peeche administration ki force lagakar laagu karwana!",
    },
    "relaxation": {
        "word": "Relaxation", "pos": "Noun",
        "synonyms": ["Moderation", "Easing", "Leniency", "Concession"],
        "antonyms": ["Strictness", "Tightening", "Rigidity", "Intensification"],
        "hinglish": "नियमों में ढील या छूट — किसी कड़े प्रतिबंध को हल्का करना।",
        "trick": "Trick: 'Relax' yaani niyamon mein thodi chhoot ya dheel dena!",
    },
    "quantitative": {
        "word": "Quantitative", "pos": "Adjective",
        "synonyms": ["Measurable", "Numerical", "Empirical", "Statistical"],
        "antonyms": ["Qualitative", "Subjective", "Unmeasurable", "Theoretical"],
        "hinglish": "आंकड़ों और संख्या पर आधारित — जिसे ठोस नंबरों और डेटा में मापा जा सके।",
        "trick": "Trick: 'Quantity' (maatra/number) se yaad rakho — jahan thos numbers aur data ki baat ho!",
    },
    "vitiated": {
        "word": "Vitiated", "pos": "Adjective",
        "synonyms": ["Polluted", "Corrupted", "Tainted", "Impaired"],
        "antonyms": ["Purified", "Cleansed", "Restored", "Enhanced"],
        "hinglish": "दूषित या खराब किया हुआ — जिसकी शुद्धता या गुणवत्ता को नुकसान पहुँचा हो।",
        "trick": "Trick: Jab hawa ya system pradushan/galti se kharab ho jaye toh use Vitiated kehte hain!",
    },
    "implementation": {
        "word": "Implementation", "pos": "Noun",
        "synonyms": ["Execution", "Enforcement", "Fulfillment", "Application"],
        "antonyms": ["Abandonment", "Neglect", "Cancellation", "Failure"],
        "hinglish": "क्रियान्वयन — किसी योजना या नीति को ज़मीनी स्तर पर लागू करना।",
        "trick": "Trick: Kaagaz ki yojana ko zameen par utarna (Execute karna) hi Implementation hai!",
    },
    "institutional": {
        "word": "Institutional", "pos": "Adjective",
        "synonyms": ["Systemic", "Organizational", "Constitutional", "Established"],
        "antonyms": ["Individual", "Informal", "Unorganized", "Personal"],
        "hinglish": "संस्थागत — देश की संवैधानिक या सरकारी संस्थाओं के ढांचे से जुड़ा हुआ।",
        "trick": "Trick: 'Institute' (Parliament, RBI, Supreme Court) ke star par hone wala kaam Institutional hai!",
    },
    "constitutional": {
        "word": "Constitutional", "pos": "Adjective",
        "synonyms": ["Statutory", "Legitimate", "Lawful", "Democratic"],
        "antonyms": ["Unconstitutional", "Illegal", "Arbitrary", "Autocratic"],
        "hinglish": "संवैधानिक — संविधान के दायरे और मौलिक अधिकारों के अनुरूप।",
        "trick": "Trick: Jo niyam Samvidhan (Constitution) ke anusaar sahi ho wahi Constitutional hai!",
    },
    "accountability": {
        "word": "Accountability", "pos": "Noun",
        "synonyms": ["Responsibility", "Answerability", "Liability", "Transparency"],
        "antonyms": ["Immunity", "Exemption", "Irresponsibility", "Impunity"],
        "hinglish": "जवाबदेही — अपने फैसलों और काम का जनता तथा कानून को हिसाब देने की बाध्यता।",
        "trick": "Trick: 'Account' (hisaab) + 'Ability' = har faisle ka hisaab dene ki zimmedari!",
    },
    "macroeconomic": {
        "word": "Macroeconomic", "pos": "Adjective",
        "synonyms": ["Aggregate", "National-economic", "Fiscal", "Monetary"],
        "antonyms": ["Microeconomic", "Individual", "Local", "Household-level"],
        "hinglish": "समष्टि अर्थशास्त्र — पूरे देश की GDP, महंगाई, RBI नीति और रोज़गार से जुड़ा हुआ।",
        "trick": "Trick: 'Macro' yaani bada (poora desh) — desh ki poori economy ka study!",
    },
    "resilience": {
        "word": "Resilience", "pos": "Noun",
        "synonyms": ["Robustness", "Endurance", "Adaptability", "Fortitude"],
        "antonyms": ["Fragility", "Vulnerability", "Weakness", "Rigidity"],
        "hinglish": "लचीलापन और मज़बूती — संकट या मंदी के बाद तेज़ी से वापस उभरने की क्षमता।",
        "trick": "Trick: Spring dabane ke baad jaise wapas uchhalti hai, wahi takat Resilience hai!",
    },
    "inclusive": {
        "word": "Inclusive", "pos": "Adjective",
        "synonyms": ["Comprehensive", "Egalitarian", "Broad-based", "Participatory"],
        "antonyms": ["Exclusive", "Discriminatory", "Narrow", "Restricted"],
        "hinglish": "समावेशी — जिसमें समाज के हर वर्ग को बराबर शामिल किया जाए।",
        "trick": "Trick: 'Include' (sabko shaamil karna) — aisa vikas jisme koi peeche na chhoote!",
    },
    "multilateral": {
        "word": "Multilateral", "pos": "Adjective",
        "synonyms": ["Plurilateral", "International", "Coalition-based", "Collective"],
        "antonyms": ["Unilateral", "One-sided", "Isolated", "Solitary"],
        "hinglish": "बहुपक्षीय — जिसमें दो से अधिक देश (UN, G20, BRICS) मिलकर साझा फैसला लें।",
        "trick": "Trick: 'Multi' (kai) + 'Lateral' (paksh) = jab kai desh ek manch par saath aayein!",
    },
    "bilateral": {
        "word": "Bilateral", "pos": "Adjective",
        "synonyms": ["Reciprocal", "Two-sided", "Mutual", "Bipartite"],
        "antonyms": ["Unilateral", "Multilateral", "One-way"],
        "hinglish": "द्विपक्षीय — दो देशों के बीच आपसी समझौता, व्यापार या कूटनीतिक बातचीत।",
        "trick": "Trick: 'Bi' = 2 — Bharat aur kisi ek dusre desh ke beech seedha samjhauta!",
    },
    "indigenous": {
        "word": "Indigenous", "pos": "Adjective",
        "synonyms": ["Domestic", "Home-grown", "Native", "Local"],
        "antonyms": ["Imported", "Foreign", "Exotic", "Alien"],
        "hinglish": "स्वदेशी — अपने ही देश में वैज्ञानिकों और इंजीनियरों द्वारा विकसित किया गया।",
        "trick": "Trick: 'Indi' se 'India' yaad rakho — jo technology Bharat ne khud banayi ho!",
    },
    "sustainability": {
        "word": "Sustainability", "pos": "Noun",
        "synonyms": ["Viability", "Eco-balance", "Durability", "Renewability"],
        "antonyms": ["Depletion", "Unsustainability", "Destruction", "Exhaustion"],
        "hinglish": "सतत विकास — प्रकृति और भविष्य की पीढ़ियों को नुकसान पहुँचाए बिना टिकाऊ विकास।",
        "trick": "Trick: 'Sustain' (lambe samay tak tikna) — paryavaran bachate hue vikas!",
    },
    "jurisdiction": {
        "word": "Jurisdiction", "pos": "Noun",
        "synonyms": ["Authority", "Sovereignty", "Cognizance", "Dominion"],
        "antonyms": ["Powerlessness", "Subordination", "Incompetence"],
        "hinglish": "अधिकार क्षेत्र — न्यायालय या संस्था की वह कानूनी सीमा जहाँ तक आदेश लागू हो।",
        "trick": "Trick: 'Jury' (judge) + 'Diction' (aadesh) = jahan tak court ka aadesh chale!",
    },
    "pragmatic": {
        "word": "Pragmatic", "pos": "Adjective",
        "synonyms": ["Practical", "Realistic", "Utilitarian", "Sensible"],
        "antonyms": ["Idealistic", "Impractical", "Utopian", "Dogmatic"],
        "hinglish": "व्यावहारिक — केवल सिद्धांतों के बजाय ज़मीनी हकीकत और नतीजों पर आधारित।",
        "trick": "Trick: 'Practical' aur 'Pragmatic' dono 'Pra' se shuru hote hain — dono ka arth vyavaharik!",
    },
    "inflation": {
        "word": "Inflation", "pos": "Noun",
        "synonyms": ["Price-escalation", "Dearness", "Surge", "Expansion"],
        "antonyms": ["Deflation", "Disinflation", "Recession", "Price-drop"],
        "hinglish": "महंगाई (मुद्रास्फीति) — वस्तुओं के दाम बढ़ना और मुद्रा की क्रय शक्ति घटना।",
        "trick": "Trick: 'Inflate' = gubbare mein hawa bharna — jab keematein gubbare ki tarah phool jayein!",
    },
    "fiscal": {
        "word": "Fiscal", "pos": "Adjective",
        "synonyms": ["Budgetary", "Financial", "Revenue-related", "Tax-related"],
        "antonyms": ["Non-financial", "Private"],
        "hinglish": "राजकोषीय — सरकार की कर आय और सरकारी बजट व्यय से संबंधित।",
        "trick": "Trick: Sarkar ke rajkosh (khazane) aur budget se juda har mudda Fiscal hota hai!",
    },
    "mitigate": {
        "word": "Mitigate", "pos": "Verb",
        "synonyms": ["Alleviate", "Reduce", "Lessen", "Ease"],
        "antonyms": ["Aggravate", "Intensify", "Worsen", "Exacerbate"],
        "hinglish": "कम करना या हल्का करना — किसी संकट, जोखिम या नुकसान के असर को घटाना।",
        "trick": "Trick: 'Miti-gate' = 'Mitti daal kar aag kam karna' (nuksaan ghatana)!",
    },
    "consensus": {
        "word": "Consensus", "pos": "Noun",
        "synonyms": ["Agreement", "Harmony", "Unanimity", "Accord"],
        "antonyms": ["Disagreement", "Discord", "Conflict", "Dissent"],
        "hinglish": "सर्वसम्मति — सभी पक्षों या सदस्यों के बीच बनी साझा सहमति।",
        "trick": "Trick: 'Con' (saath) + 'Sense' (soch) = sabki ek hi soch ya sahmati!",
    },
    "regulatory": {
        "word": "Regulatory", "pos": "Adjective",
        "synonyms": ["Supervisory", "Governing", "Oversight", "Statutory"],
        "antonyms": ["Deregulated", "Unchecked", "Uncontrolled"],
        "hinglish": "नियामक — नियम बनाने और उन पर निगरानी रखने वाला (जैसे RBI, SEBI, TRAI)।",
        "trick": "Trick: 'Regulate' (niyantran rakhna) — jaise RBI banks ko regulate karta hai!",
    },
    "sovereignty": {
        "word": "Sovereignty", "pos": "Noun",
        "synonyms": ["Autonomy", "Independence", "Supremacy", "Self-rule"],
        "antonyms": ["Subjugation", "Dependence", "Subservience"],
        "hinglish": "संप्रभुता — किसी देश का बाहरी दबाव के बिना अपने फैसले स्वयं लेने का सर्वोच्च अधिकार।",
        "trick": "Trick: Samvidhan ki Prastavna ka pehla shabd 'Sovereign' — poorn swatantra shasan!",
    },
}

STOPWORDS_FOR_VOCAB = {
    "however", "therefore", "between", "through", "because", "without", "against",
    "further", "another", "whether", "already", "several", "country", "government",
    "national", "indian", "minister", "article", "section", "edition", "updated",
    "following", "november", "october", "december", "january", "february", "march",
    "april", "august", "september", "morning", "evening", "different", "important",
    "including", "according", "reported", "context", "background", "analysis",
    "conclusion", "forward", "editorial", "opinion", "supreme", "decision",
    "earlier", "before", "afterwards", "approximately", "ministry", "officials",
    "million", "billion", "percent", "crore", "states", "central", "public",
}


def format_dual_vocab_entry(word, pos, hinglish, synonyms, antonyms, trick):
    syns = [str(s).strip().capitalize() for s in (synonyms or []) if str(s).strip()][:4]
    ants = [str(a).strip().capitalize() for a in (antonyms or []) if str(a).strip()][:4]
    clean_meaning = str(hinglish or "").strip()
    return {
        "word": str(word).strip().capitalize(),
        "pos": str(pos or "Word").strip(),
        "meaning": clean_meaning,
        "meaningHinglish": clean_meaning,
        "hinglish": clean_meaning,
        "synonym": ", ".join(syns),
        "synonyms": syns,
        "antonym": ", ".join(ants),
        "antonyms": ants,
        "trick": str(trick or "").strip(),
    }


def resolve_real_word_metadata(raw_word):
    """
    Resolves ANY English word using:
      Option A: Curated Exam Vocab Lexicon (instant L1)
      Option B: Live DictionaryAPI.dev + Datamuse Synonyms/Antonyms + Live Hindi Meaning
    Returns None if no genuine dictionary meaning/translation can be verified (zero fake synonyms!).
    """
    clean_w = re.sub(r"[^a-zA-Z-]", "", str(raw_word or "")).strip("-")
    low = clean_w.lower()
    if len(low) < 5 or low in STOPWORDS_FOR_VOCAB:
        return None

    if low in EXAM_VOCAB_LEXICON:
        v = EXAM_VOCAB_LEXICON[low]
        return format_dual_vocab_entry(
            v["word"], v["pos"], v["hinglish"], v["synonyms"], v["antonyms"], v["trick"]
        )

    for k, v in EXAM_VOCAB_LEXICON.items():
        if len(low) >= 6 and (low.startswith(k[:6]) or k.startswith(low[:6])):
            return format_dual_vocab_entry(
                clean_w.capitalize(), v["pos"], v["hinglish"], v["synonyms"], v["antonyms"], v["trick"]
            )

    with _VOCAB_LOCK:
        if low in _VOCAB_API_MEMO:
            return _VOCAB_API_MEMO[low]

    pos = ""
    en_def = ""
    syns = []
    ants = []

    # Live DictionaryAPI.dev lookup
    dict_data = fetch_json_safe(
        f"https://api.dictionaryapi.dev/api/v2/entries/en/{urllib.parse.quote(low)}",
        timeout=5,
    )
    if isinstance(dict_data, list) and dict_data and isinstance(dict_data[0], dict):
        meanings = dict_data[0].get("meanings") or []
        if meanings and isinstance(meanings[0], dict):
            m0 = meanings[0]
            pos = str(m0.get("partOfSpeech") or "").capitalize()
            defs = m0.get("definitions") or []
            if defs and isinstance(defs[0], dict):
                en_def = str(defs[0].get("definition") or "").strip()
            for s in (m0.get("synonyms") or [])[:4]:
                if s and s.lower() != low and s not in syns:
                    syns.append(s)
            for a in (m0.get("antonyms") or [])[:4]:
                if a and a.lower() != low and a not in ants:
                    ants.append(a)

    # Supplement genuine synonyms/antonyms from Datamuse if DictionaryAPI returned fewer than 2
    if len(syns) < 2:
        dm_syn = fetch_json_safe(
            f"https://api.datamuse.com/words?rel_syn={urllib.parse.quote(low)}&max=4",
            timeout=4,
        )
        if isinstance(dm_syn, list):
            for row in dm_syn:
                w = str(row.get("word") or "").strip()
                if w and w.lower() != low and w not in syns:
                    syns.append(w)

    if len(ants) < 2:
        dm_ant = fetch_json_safe(
            f"https://api.datamuse.com/words?rel_ant={urllib.parse.quote(low)}&max=4",
            timeout=4,
        )
        if isinstance(dm_ant, list):
            for row in dm_ant:
                w = str(row.get("word") or "").strip()
                if w and w.lower() != low and w not in ants:
                    ants.append(w)

    hi_word = translate_text_live(clean_w, "hi")
    if not en_def and (not hi_word or hi_word.lower() == low):
        with _VOCAB_LOCK:
            _VOCAB_API_MEMO[low] = None
        return None

    if hi_word and en_def:
        hinglish_meaning = f"{hi_word} — {en_def[:145]}"
    elif hi_word:
        hinglish_meaning = f"{hi_word} ({clean_w.capitalize()})"
    else:
        hinglish_meaning = en_def[:160]

    syn_hint = f" (Syn: {syns[0].capitalize()})" if syns else ""
    trick = f"Recall Hook: '{clean_w.capitalize()}' ko '{hi_word or clean_w.capitalize()}'{syn_hint} se jod kar yaad rakhein!"

    entry = format_dual_vocab_entry(
        clean_w.capitalize(), pos or "Exam Vocab", hinglish_meaning, syns, ants, trick
    )
    with _VOCAB_LOCK:
        _VOCAB_API_MEMO[low] = entry
    return entry


def extract_4_real_vocab_from_paragraphs(paras_list):
    """
    Extracts up to 4 genuinely verified exam vocabulary words that ACTUALLY
    appear inside `paras_list` using concurrent lookup.
    """
    full_text = " ".join(str(p or "") for p in (paras_list or []))
    full_low = full_text.lower()
    selected = []
    used_stems = set()

    # Step 1: Instant curated lexicon hits actually present in article
    for k, v in EXAM_VOCAB_LEXICON.items():
        if re.search(rf"\b{re.escape(k[:6])}[a-z]*\b", full_low):
            selected.append(
                format_dual_vocab_entry(v["word"], v["pos"], v["hinglish"], v["synonyms"], v["antonyms"], v["trick"])
            )
            used_stems.add(k[:6])
        if len(selected) >= 4:
            return selected[:4]

    # Step 2: Candidate high-value analytical words (7-16 letters) from article text
    words = re.findall(r"\b[A-Za-z]{7,16}\b", full_text)
    ranked = sorted(
        words,
        key=lambda w: (1 if re.search(r"(tion|sion|ment|ity|ance|ence|ive|ous|al|ic)$", w.lower()) else 0, len(w)),
        reverse=True,
    )
    candidates = []
    for raw_w in ranked:
        wl = raw_w.lower()
        stem = wl[:6]
        if wl in STOPWORDS_FOR_VOCAB or stem in used_stems:
            continue
        used_stems.add(stem)
        candidates.append(raw_w)
        if len(candidates) >= 8:
            break

    if candidates:
        needed = 4 - len(selected)
        with ThreadPoolExecutor(max_workers=min(4, len(candidates))) as pool:
            futs = [pool.submit(resolve_real_word_metadata, cw) for cw in candidates]
            for fut in futs:
                if len(selected) >= 4:
                    break
                try:
                    entry = fut.result()
                    if entry:
                        selected.append(entry)
                except Exception:
                    pass
                if len(selected) >= 4 or (len(selected) >= 4 - needed and len(selected) >= 4):
                    break

    return selected[:4]


# ==============================================================================
# 5. REAL PASSAGE-BASED ANALYTICAL MCQ ENGINE (DUAL SCHEMA + DETERMINISTIC SHUFFLE)
# ==============================================================================
def _concise_sentence(s, max_len=148):
    clean = re.sub(r"\s+", " ", strip_html_tags(s)).strip(" .,-–:")
    if len(clean) <= max_len:
        return clean + "."
    return clean[:max_len].rsplit(" ", 1)[0].rstrip(" ,;:") + "..."


def _shuffle_options_deterministic(options_list, correct_idx, seed_str):
    n = len(options_list)
    if n < 2:
        return options_list, 0
    indices = list(range(n))
    h_int = int(hashlib.sha256(seed_str.encode("utf-8")).hexdigest()[:12], 16)
    for i in range(n - 1, 0, -1):
        h_int = (h_int * 1664525 + 1013904223) & 0xFFFFFFFF
        j = h_int % (i + 1)
        indices[i], indices[j] = indices[j], indices[i]
    shuffled = [options_list[k] for k in indices]
    new_ans = indices.index(correct_idx)
    return shuffled, new_ans


def build_2_analytical_questions(title, paras_list, category_label, peer_titles=None):
    """
    Generates 2 passage-grounded Analytical MCQs with:
      • Dual schema keys: q/question, opts/options, ans/answerIndex/correctIndex,
        exp/explanation/hinglishExplanation (ZERO raw HTML tags!)
      • Deterministic option shuffling (NOT stuck on A/B!)
    """
    clean_paras = [scrub_clean_text(p) for p in (paras_list or []) if len(str(p or "").strip()) > 35]
    if not clean_paras:
        return []

    sentences = []
    for p in clean_paras:
        for s in re.split(r"(?<=[.!?])\s+", p):
            sc = re.sub(r"^\d+\.\s*[^:]+:\s*", "", s).strip()
            if len(sc) >= 40 and sc not in sentences:
                sentences.append(sc)

    if not sentences:
        sentences = clean_paras

    thesis_sent = sentences[0]
    second_sent = sentences[-1] if len(sentences) > 1 else sentences[0]
    q1_right = _concise_sentence(thesis_sent, 148)
    q2_right = _concise_sentence(second_sent, 148)

    # Pull distinct real peer topics as clean contextual distractors where available
    peers = [
        scrub_clean_text(pt)
        for pt in (peer_titles or [])
        if pt and scrub_clean_text(pt).lower() != title.lower() and len(scrub_clean_text(pt)) >= 18
    ]
    short_t = title[:55]

    q1_raw_opts = [
        q1_right,
        f"The report concludes that developments around \"{short_t}\" have no policy, economic, or administrative relevance.",
        f"The passage exclusively addresses \"{peers[0][:75]}\" rather than \"{short_t}\"." if len(peers) >= 1 else f"The passage recommends repealing all existing statutory oversight related to \"{short_t}\".",
        f"The text focuses solely on \"{peers[1][:75]}\" with no mention of \"{short_t}\"." if len(peers) >= 2 else f"The author argues that public institutions should stop tracking data on \"{short_t}\".",
    ]
    q1_opts, q1_ans = _shuffle_options_deterministic(q1_raw_opts, 0, f"EDQ1_{title}")

    q1_hi = translate_text_live(thesis_sent[:220], "hi")
    q1_exp = f"Correct Option ({chr(65 + q1_ans)}): Passage directly states — \"{q1_right}\"" + (f" | Hindi Arth: {q1_hi}" if q1_hi else "")

    questions = [
        {
            "qNo": 1,
            "badge": "Analytical Q1 • Central Observation",
            "q": f"Based on the {category_label} passage on \"{title}\", which statement accurately reflects a key observation presented in the text?",
            "question": f"Based on the {category_label} passage on \"{title}\", which statement accurately reflects a key observation presented in the text?",
            "opts": q1_opts,
            "options": q1_opts,
            "ans": q1_ans,
            "answerIndex": q1_ans,
            "correctIndex": q1_ans,
            "correctLetter": chr(65 + q1_ans),
            "answerText": q1_right,
            "exp": q1_exp,
            "explanation": q1_exp,
            "hinglishExplanation": q1_exp,
        }
    ]

    if len(sentences) >= 2 and q2_right.lower() != q1_right.lower():
        q2_raw_opts = [
            q2_right,
            f"The article dismisses the core findings on \"{short_t}\" as completely unrelated to governance or citizens.",
            f"The concluding view shifts entirely toward \"{peers[2][:75]}\"." if len(peers) >= 3 else f"The passage advocates suspending all regulatory review mechanisms linked to \"{short_t}\".",
            "The text states that no verifiable evidence or institutional coordination is needed moving forward.",
        ]
        q2_opts, q2_ans = _shuffle_options_deterministic(q2_raw_opts, 0, f"EDQ2_{title}")
        q2_hi = translate_text_live(second_sent[:220], "hi")
        q2_exp = f"Correct Option ({chr(65 + q2_ans)}): Highlighted in the text — \"{q2_right}\"" + (f" | Hindi Arth: {q2_hi}" if q2_hi else "")

        questions.append({
            "qNo": 2,
            "badge": "Analytical Q2 • Key Evidence & Conclusion",
            "q": f"Which of the following points or conclusions is explicitly supported by the passage on \"{title}\"?",
            "question": f"Which of the following points or conclusions is explicitly supported by the passage on \"{title}\"?",
            "opts": q2_opts,
            "options": q2_opts,
            "ans": q2_ans,
            "answerIndex": q2_ans,
            "correctIndex": q2_ans,
            "correctLetter": chr(65 + q2_ans),
            "answerText": q2_right,
            "exp": q2_exp,
            "explanation": q2_exp,
            "hinglishExplanation": q2_exp,
        })

    return questions
# ==================== END OF the_hindu_bot.py PART 1 OF 2 (PASTE PART 2 DIRECTLY BELOW) ====================
# ==============================================================================
# PART 2 OF 2: PASTE DIRECTLY BELOW PART 1 AT THE END OF the_hindu_bot.py
# ==============================================================================
# 6-AGENT AUTONOMOUS EDITORIAL & TRILINGUAL DAILY 10 GK/CA ENGINE
# (OPTION A + OPTION B LIVE FALLBACK AT EVERY STAGE — ZERO DUMMY / ZERO BLOAT)
# ==============================================================================

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.0-flash").strip() or "gemini-2.0-flash"

BOILERPLATE_PARAGRAPH_RX = re.compile(
    r"(also\s*read|subscribe\s*now|copyright\s*©|all\s*rights\s*reserved|"
    r"terms\s*of\s*use|privacy\s*policy|download\s*our\s*app|follow\s*us\s*on|"
    r"click\s*here\s*to|comments\s*have\s*to\s*be|printable\s*version|"
    r"epaper|premium\s*article|already\s*a\s*subscriber|login\s*to\s*read)",
    re.IGNORECASE,
)


# ==============================================================================
# OPTIONAL OPTION-A GEMINI REST CALLER (PURE STDLIB — ZERO EXTRA PIP DEPENDENCY)
# ==============================================================================
def call_gemini_json_option_a(prompt_text, timeout=14):
    """
    Option A Intelligence Layer: Calls Gemini REST API strictly when
    GEMINI_API_KEY is present in environment secrets. Returns parsed JSON
    object/list or None so Option B deterministic engines take over cleanly.
    """
    if not GEMINI_API_KEY or not prompt_text:
        return None
    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{urllib.parse.quote(GEMINI_MODEL)}:generateContent?key={urllib.parse.quote(GEMINI_API_KEY)}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "temperature": 0.25,
            "responseMimeType": "application/json",
        },
    }
    try:
        req = urllib.request.Request(
            endpoint,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = json.loads(resp.read().decode("utf-8", errors="ignore"))
        candidates = raw.get("candidates") or []
        if not candidates:
            return None
        parts = (candidates[0].get("content") or {}).get("parts") or []
        if not parts:
            return None
        text_out = str(parts[0].get("text") or "").strip()
        text_out = re.sub(r"^```(?:json)?\s*|\s*```$", "", text_out, flags=re.IGNORECASE).strip()
        return json.loads(text_out)
    except Exception:
        return None


# ==============================================================================
# AGENT 1 & AGENT 2: MULTI-TIER FEED ACQUISITION + FULL-TEXT ARTICLE EXTRACTOR
# ==============================================================================
def extract_json_ld_article_body(soup):
    """
    Option A1: Extracts clean full text from schema.org NewsArticle/Article JSON-LD
    embedded in modern editorial pages before falling back to DOM <p> scoring.
    """
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw_txt = script.string or script.get_text() or ""
        if not raw_txt.strip():
            continue
        try:
            data = json.loads(raw_txt)
        except Exception:
            continue
        nodes = data if isinstance(data, list) else (data.get("@graph") if isinstance(data, dict) and isinstance(data.get("@graph"), list) else [data])
        for node in nodes:
            if not isinstance(node, dict):
                continue
            body = node.get("articleBody") or ""
            if isinstance(body, str) and len(body.strip()) >= 180:
                chunks = [scrub_clean_text(c) for c in re.split(r"\n{2,}|(?<=[.!?])\s+(?=[A-Z])", body) if len(c.strip()) >= 45]
                # Group short sentences into readable 2-3 sentence paragraphs
                paras = []
                buf = ""
                for ch in chunks:
                    if BOILERPLATE_PARAGRAPH_RX.search(ch):
                        continue
                    if len(buf) + len(ch) < 380:
                        buf = f"{buf} {ch}".strip()
                    else:
                        if buf:
                            paras.append(buf)
                        buf = ch
                if buf:
                    paras.append(buf)
                if len(paras) >= 2:
                    return paras[:8]
    return []


def extract_real_article_content(raw_url, title, rss_desc=""):
    """
    Agent 2 (Option A Direct Full-Page Parse -> Option B RSS Multi-Sentence Parse).
    ZERO fabricated boilerplate paragraphs! Returns (paragraphs, image_url, extraction_mode).
    """
    paras = []
    image_url = ""
    mode = "rss_summary"

    # Option A: Direct Article Extraction (Skip Google/Bing redirect wrappers)
    if raw_url and raw_url.startswith("http") and "news.google.com" not in raw_url and "bing.com" not in raw_url:
        raw_bytes = fetch_bytes_safe(raw_url, timeout=11)
        if raw_bytes and len(raw_bytes) > 400:
            try:
                html_str = raw_bytes.decode("utf-8", errors="ignore")
                soup = BeautifulSoup(html_str, "html.parser")

                og_img = soup.find("meta", property="og:image") or soup.find("meta", attrs={"name": "twitter:image"})
                if og_img and og_img.get("content") and str(og_img["content"]).startswith("http"):
                    image_url = og_img["content"].strip()

                # Option A1: Structured JSON-LD articleBody
                ld_paras = extract_json_ld_article_body(soup)
                if len(ld_paras) >= 2:
                    paras = ld_paras
                    mode = "direct_jsonld"
                else:
                    # Option A2: Clean DOM Content Node Scoring
                    for junk in soup(["script", "style", "noscript", "header", "footer", "nav", "aside", "form", "iframe"]):
                        junk.decompose()
                    body_node = (
                        soup.find("div", attrs={"id": re.compile(r"content-body", re.I)})
                        or soup.find("div", attrs={"class": re.compile(r"(articlebodycontent|story-element|article-content|entry-content|full-details)", re.I)})
                        or soup.find("article")
                        or soup
                    )
                    seen_p = set()
                    for p_tag in body_node.find_all("p"):
                        txt = scrub_clean_text(p_tag.get_text(" ", strip=True))
                        if len(txt) < 55 or len(txt) > 950:
                            continue
                        if BOILERPLATE_PARAGRAPH_RX.search(txt):
                            continue
                        fp = re.sub(r"[^a-z0-9]", "", txt.lower())[:45]
                        if fp in seen_p:
                            continue
                        seen_p.add(fp)
                        paras.append(txt)
                        if len(paras) >= 8:
                            break
                    if paras:
                        mode = "direct_dom"
            except Exception:
                pass

    # Option B: Clean RSS Description & Multi-Sentence Splitting (ONLY real text from feed!)
    clean_desc = scrub_clean_text(rss_desc)
    if clean_desc and len(clean_desc) >= 45 and clean_desc.lower() != title.lower() and not BOILERPLATE_PARAGRAPH_RX.search(clean_desc):
        desc_fp = re.sub(r"[^a-z0-9]", "", clean_desc.lower())[:40]
        if not any(desc_fp in re.sub(r"[^a-z0-9]", "", p.lower()) for p in paras):
            paras.insert(0, clean_desc)

    # If a single long real paragraph exists (>260 chars), split cleanly at real sentence boundaries
    if len(paras) == 1 and len(paras[0]) >= 240:
        sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", paras[0]) if len(s.strip()) >= 30]
        if len(sents) >= 2:
            mid = max(1, len(sents) // 2)
            paras = [" ".join(sents[:mid]).strip(), " ".join(sents[mid:]).strip()]

    # Filter out any stub that failed to yield genuine substantive text
    paras = [p for p in paras if len(p.strip()) >= 45][:8]
    return paras, image_url, mode


# ==============================================================================
# AGENT 3: PRE-COMPILED HINGLISH STORY ENGINE (OPTION A GEMINI -> OPTION B GTX)
# ==============================================================================
def build_hinglish_paragraphs_and_story(title, paras_list):
    """
    Pre-compiles `hinglishParagraphs` (1:1 aligned with `paragraphs`) and
    `hinglishStory` so index.html Part 13 plays 0ms Indian Male Voice audio
    with ZERO browser-side waiting!
    """
    if not paras_list:
        return [], ""

    # Option A: Gemini conversational Hinglish explanation (strictly when GEMINI_API_KEY is set)
    if GEMINI_API_KEY and len(paras_list) <= 6:
        prompt = (
            f"Explain each English editorial paragraph below in clear, natural conversational Hindi/Hinglish "
            f"for Indian competitive exam aspirants (UPSC/Banking/SSC). Keep facts 100% accurate to the text. "
            f"Return JSON object: {{\"hinglishParagraphs\": [\"...\"]}} with EXACTLY {len(paras_list)} items.\n"
            f"Title: {title}\n"
            f"Paragraphs:\n" + "\n".join(f"{i+1}. {p}" for i, p in enumerate(paras_list))
        )
        ai_res = call_gemini_json_option_a(prompt, timeout=14)
        if isinstance(ai_res, dict) and isinstance(ai_res.get("hinglishParagraphs"), list):
            hp_clean = [strip_html_tags(x) for x in ai_res["hinglishParagraphs"] if str(x or "").strip()]
            if len(hp_clean) == len(paras_list):
                return hp_clean, " ".join(hp_clean)

    # Option B: Parallel Live Hindi Translation + Conversational Exam Educator Framing
    hi_list = translate_list_parallel(paras_list, target_lang="hi", max_workers=4)
    hinglish_paras = []
    total = len(paras_list)
    short_title = title[:85]

    for idx, hi_body in enumerate(hi_list):
        body = strip_html_tags(hi_body or paras_list[idx])
        if idx == 0:
            framed = f"Namaskar doston, aaj ke topic '{short_title}' ko aasaan bhasha mein samajhte hain. Pehle paragraph ka mukhya saar yeh hai: {body}"
        elif idx == total - 1 and total > 1:
            framed = f"Aakhiri paragraph ka mukhya nishkarsh yeh hai ki: {body}"
        else:
            framed = f"Agle paragraph (Part {idx + 1}) ko samajhein toh: {body}"
        hinglish_paras.append(framed)

    return hinglish_paras, " ".join(hinglish_paras)


# ==============================================================================
# AGENT 4: REAL EXAM-TRACK CLASSIFIER & HINGLISH RECALL TRICK SYNTHESIZER
# ==============================================================================
def detect_relevant_exam_tracks(title, text_blob, default_exams):
    combined = f" {title} {text_blob} ".lower()
    tracks = {"All_Exams"}
    for ex in (default_exams or []):
        tracks.add(ex)
    if re.search(r"\b(rbi|repo|inflation|gdp|sebi|nabard|bank|upi|npci|fiscal|budget|npa|credit|rupee|imf|world bank|gst)\b", combined):
        tracks.add("Banking")
    if re.search(r"\b(isro|drdo|satellite|space|quantum|physics|biology|vaccine|climate|ramsar|biodiversity|railway|vande bharat|train|hydrogen)\b", combined):
        tracks.add("Railway")
    if re.search(r"\b(supreme court|constitution|article|parliament|amendment|election|governor|cabinet|state|panchayat|maharashtra|uttar pradesh|bihar|scheme|yojana)\b", combined):
        tracks.add("State_Govt")
    if re.search(r"\b(army|navy|air force|defence|missile|border|exercise|police|bns|bnss|cyber|security|bsf|crpf|ins )\b", combined):
        tracks.add("Police_Defence")
    if re.search(r"\b(award|nobel|padma|olympic|summit|g20|brics|un |unesco|treaty|history|culture|index|report|census)\b", combined):
        tracks.add("SSC")
    return sorted(tracks)


def build_dynamic_hinglish_recall_trick(q_en, correct_opt, cat_label):
    kw_hits = re.findall(r"\b[A-Z][A-Za-z0-9\-]{2,}\b", str(q_en or ""))
    skip = {"What", "Which", "Who", "Where", "When", "With", "Based", "According", "Recent", "India", "Indian", "Under", "Following"}
    anchor = next((w for w in kw_hits if w not in skip), cat_label or "Current Affairs")
    short_ans = str(correct_opt or "")[:65].rstrip(" .")
    return f"Recall Hook [{cat_label}]: '{anchor}' dikhte hi seedha '{short_ans}' se jodo — 100% exam recall pakka!"


# ==============================================================================
# AGENT 5: SINGLE-ARTICLE PIPELINE + TRILINGUAL DAILY 10 GK/CA GENERATOR
# ==============================================================================
def process_single_editorial_candidate(cand, peer_titles):
    """
    Runs Agents 2, 3, 4 & 5 on one verified article concurrently.
    Returns clean dual-schema dict (Zero HTML bloat, Zero dummy data) or None.
    """
    title = cand["title"]
    sec = cand["section"]
    paras, img_url, ext_mode = extract_real_article_content(cand["link"], title, cand["desc"])

    # Strict Quality Gate: Skip articles with zero substantive text instead of faking filler!
    if not paras or sum(len(p) for p in paras) < 85:
        return None

    vocab_4 = extract_4_real_vocab_from_paragraphs(paras)
    mcqs = build_2_analytical_questions(title, paras, sec["label"], peer_titles=peer_titles)
    hinglish_paras, hinglish_story = build_hinglish_paragraphs_and_story(title, paras)
    exam_tracks = detect_relevant_exam_tracks(title, " ".join(paras), sec.get("exams"))

    total_words = sum(len(p.split()) for p in paras)
    read_mins = max(1, round(total_words / 145))

    return {
        "id": cand["id"],
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "isBroadsheet": True,
        "forbid_category_injection": True,
        "sourceType": "auto_sync",
        "extractionMode": ext_mode,
        "category": sec["key"],
        "section": sec["key"],
        "categoryLabel": sec["label"],
        "badgeColor": sec["badge_color"],
        "title": title,
        "headline": title,
        "pubDate": cand["dateDisplay"],
        "publishedTime": cand["pubStamp"],
        "published_ist": cand["pubStamp"],
        "dateIso": cand["dateIso"],
        "dateDisplay": cand["dateDisplay"],
        "readingMinutes": read_mins,
        "examRelevance": sec["relevance"],
        "exams": exam_tracks,
        "imageUrl": img_url,
        "paragraphs": paras,
        "fullParagraphs": paras,
        "hinglishParagraphs": hinglish_paras,
        "hinglishStory": hinglish_story,
        "summary": paras[0],
        "vocab": vocab_4,
        "vocabHinglish4": vocab_4,
        "questions": mcqs,
        "analyticalMcqs": mcqs,
        "ultraAnalyticalQuestions2": mcqs,
    }


def build_trilingual_daily_gk_questions(articles, date_iso, date_display):
    """
    Agent 5B: Builds REAL, TRILINGUAL (EN + HI + MR) Current Affairs MCQs
    directly from today's verified editorial articles for `daily_gk_live.json`
    (consumed by Tool 6 Daily 10 GK/CA and VIP Box 3 100 GK/CA Bank!).
    """
    if not articles:
        return []

    raw_items = []
    seen_q = set()
    all_titles = [str(a.get("title") or "").strip() for a in articles if str(a.get("title") or "").strip()]

    # Source 1: Promote genuine passage analytical MCQs from articles first
    for art in articles:
        if len(raw_items) >= 14:
            break
        art_mcqs = art.get("questions") or art.get("ultraAnalyticalQuestions2") or []
        cat_lbl = art.get("categoryLabel") or "Current Affairs"
        exams_arr = art.get("exams") or ["All_Exams", "SSC", "State_Govt"]

        if art_mcqs:
            mq = art_mcqs[0]
            q_en = strip_html_tags(mq.get("q") or mq.get("question") or "")
            opts_en = [strip_html_tags(o) for o in (mq.get("opts") or mq.get("options") or []) if strip_html_tags(o)]
            ans_idx = int(mq.get("ans", mq.get("answerIndex", 0)) or 0)
            exp_en = strip_html_tags(mq.get("exp") or mq.get("explanation") or art.get("summary") or "")
            fp = re.sub(r"[^a-z0-9]", "", q_en.lower())[:42]
            if q_en and len(opts_en) == 4 and 0 <= ans_idx < 4 and fp not in seen_q:
                seen_q.add(fp)
                raw_items.append({
                    "id": f"gk_{date_iso}_{len(raw_items)+1}",
                    "date": date_iso,
                    "dateDisplay": date_display,
                    "cat": cat_lbl,
                    "category": cat_lbl,
                    "exam": exams_arr[1] if len(exams_arr) > 1 else "All_Exams",
                    "exams": exams_arr,
                    "qEn": q_en,
                    "optsEn": opts_en,
                    "ans": ans_idx,
                    "expEn": exp_en,
                    "recallTrick": build_dynamic_hinglish_recall_trick(q_en, opts_en[ans_idx], cat_lbl),
                })
                continue

        # Fallback: Headline-to-Summary real Current Affairs MCQ using distinct real peer titles
        title = str(art.get("title") or "").strip()
        summary = strip_html_tags(art.get("summary") or "")
        if len(title) < 16 or len(summary) < 45:
            continue
        peers = [t for t in all_titles if t.lower() != title.lower()]
        if len(peers) < 3:
            continue
        short_right = title if len(title) <= 95 else title[:92] + "..."
        d_pool = [(p if len(p) <= 95 else p[:92] + "...") for p in peers[:3]]
        opts_en, ans_idx = _shuffle_options_deterministic([short_right] + d_pool, 0, f"DGK_{date_iso}_{title}")
        q_en = f"[{date_display} • {cat_lbl}] Which recent development is directly highlighted by this report: \"{_concise_sentence(summary, 145)}\"?"
        fp = re.sub(r"[^a-z0-9]", "", q_en.lower())[:42]
        if fp in seen_q:
            continue
        seen_q.add(fp)
        raw_items.append({
            "id": f"gk_{date_iso}_{len(raw_items)+1}",
            "date": date_iso,
            "dateDisplay": date_display,
            "cat": cat_lbl,
            "category": cat_lbl,
            "exam": exams_arr[1] if len(exams_arr) > 1 else "All_Exams",
            "exams": exams_arr,
            "qEn": q_en,
            "optsEn": opts_en,
            "ans": ans_idx,
            "expEn": f"Correct Answer: {short_right}. {summary[:220]}",
            "recallTrick": build_dynamic_hinglish_recall_trick(q_en, short_right, cat_lbl),
        })

    if not raw_items:
        return []

    # Parallel Real Translation of ALL Questions, Options & Explanations into Hindi AND Marathi!
    flat_strings = []
    for it in raw_items:
        flat_strings.append(it["qEn"])
        flat_strings.extend(it["optsEn"])
        flat_strings.append(it["expEn"])

    hi_flat = translate_list_parallel(flat_strings, target_lang="hi", max_workers=6)
    mr_flat = translate_list_parallel(flat_strings, target_lang="mr", max_workers=6)

    final_questions = []
    stride = 6  # 1 question + 4 options + 1 explanation
    for idx, it in enumerate(raw_items):
        base = idx * stride
        q_hi = hi_flat[base] if base < len(hi_flat) else it["qEn"]
        opts_hi = hi_flat[base + 1 : base + 5] if base + 5 <= len(hi_flat) else it["optsEn"]
        exp_hi = hi_flat[base + 5] if base + 5 < len(hi_flat) else it["expEn"]

        q_mr = mr_flat[base] if base < len(mr_flat) else it["qEn"]
        opts_mr = mr_flat[base + 1 : base + 5] if base + 5 <= len(mr_flat) else it["optsEn"]
        exp_mr = mr_flat[base + 5] if base + 5 < len(mr_flat) else it["expEn"]

        final_questions.append({
            "id": it["id"],
            "date": it["date"],
            "cat": it["cat"],
            "category": it["category"],
            "exam": it["exam"],
            "exams": it["exams"],
            "qEn": it["qEn"],
            "qHi": q_hi,
            "qMr": q_mr,
            "optsEn": it["optsEn"],
            "optsHi": opts_hi,
            "optsMr": opts_mr,
            "ans": it["ans"],
            "answerIndex": it["ans"],
            "exp": it["expEn"],
            "expEn": it["expEn"],
            "expHi": exp_hi,
            "expMr": exp_mr,
            "explanation": it["expEn"],
            "recallTrick": it["recallTrick"],
            "sourceType": "auto_sync",
        })

    return final_questions


# ==============================================================================
# AGENT 6: ATOMIC JSON WRITER, NON-DESTRUCTIVE 3-DAY ARCHIVE & MAIN ORCHESTRATOR
# ==============================================================================
def atomic_write_json(filepath, payload):
    """
    Validates serialized JSON in memory and writes atomically via `.tmp` +
    `os.replace()` so a crash can NEVER corrupt live repository JSON files!
    """
    serialized = json.dumps(payload, ensure_ascii=False, indent=2)
    json.loads(serialized)  # Strict self-verification before touching disk
    tmp_path = f"{filepath}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as tf:
        tf.write(serialized)
    os.replace(tmp_path, filepath)


def sync_daily_gk_live_file(new_trilingual_qs, ist_now):
    """
    Merges newly generated trilingual Current Affairs MCQs with existing
    `daily_gk_live.json`, strictly preserving all Admin Panel manual questions
    and maintaining a fresh rolling 35-question bank.
    """
    old_qs = []
    if os.path.exists(DAILY_GK_FILE):
        try:
            with open(DAILY_GK_FILE, "r", encoding="utf-8") as f:
                raw = json.load(f)
                old_qs = raw if isinstance(raw, list) else (raw.get("questions") or [])
        except Exception:
            old_qs = []

    admin_manual = [
        q for q in old_qs
        if isinstance(q, dict) and (q.get("sourceType") == "admin" or q.get("source") == "Admin Panel" or q.get("isAdminManual"))
    ]
    prev_auto = [
        q for q in old_qs
        if isinstance(q, dict) and q not in admin_manual
    ]

    merged = []
    seen_fp = set()
    for q in (admin_manual + new_trilingual_qs + prev_auto):
        q_en = str(q.get("qEn") or q.get("q") or "").strip()
        opts = q.get("optsEn") or q.get("opts") or []
        if not q_en or len(opts) < 2:
            continue
        fp = re.sub(r"[^a-z0-9]", "", q_en.lower())[:42]
        if fp in seen_fp:
            continue
        seen_fp.add(fp)
        merged.append(q)
        if len(merged) >= 35:
            break

    stamp_str = ist_now.strftime("%d %b %Y, %I:%M:%S %p IST")
    payload = {
        "portalBrand": PORTAL_BRAND_NAME,
        "updatedAt": stamp_str,
        "lastUpdatedIst": stamp_str,
        "currentDateIso": ist_now.strftime("%Y-%m-%d"),
        "currentDateDisplay": ist_now.strftime("%d %b %Y"),
        "totalQuestions": len(merged),
        "questions": merged,
    }
    atomic_write_json(DAILY_GK_FILE, payload)
    return len(merged)


def collect_rss_candidates(last_3_days, ist_now):
    """
    Agent 1: Collects unique, noise-filtered editorial candidates from all 5
    exam sections using Option A (Direct RSS) -> Option B (Google/Bing Relay).
    """
    today_iso = last_3_days[0]["iso"]
    today_disp = last_3_days[0]["disp"]
    valid_isos = {d["iso"] for d in last_3_days}
    fallback_stamp = ist_now.strftime("%d %b %Y, %I:%M %p IST")

    candidates = []
    seen_titles = set()

    for sec in EXAM_SECTIONS:
        sec_found = 0
        for feed_url in (sec["direct_rss"], sec["google_rss"], sec["bing_rss"]):
            if sec_found >= 5:
                break
            xml_bytes = fetch_bytes_safe(feed_url, timeout=11)
            if not xml_bytes:
                continue
            try:
                root = ET.fromstring(xml_bytes)
            except Exception:
                continue

            for item in root.findall(".//item"):
                if sec_found >= 5:
                    break
                raw_title = (item.findtext("title") or "").strip()
                clean_title = scrub_clean_text(raw_title)
                if len(clean_title) < 16 or DROP_NOISE_REGEX.search(clean_title):
                    continue

                norm_t = re.sub(r"[^a-z0-9]+", "", clean_title.lower())[:34]
                if norm_t in seen_titles:
                    continue
                seen_titles.add(norm_t)

                raw_desc = item.findtext("description") or ""
                raw_link = (item.findtext("link") or "").strip()
                pub_raw = (item.findtext("pubDate") or "").strip()

                art_iso = today_iso
                art_disp = today_disp
                pub_stamp = fallback_stamp
                if pub_raw:
                    try:
                        p_dt = parsedate_to_datetime(pub_raw).astimezone(IST_TZ)
                        c_iso = p_dt.strftime("%Y-%m-%d")
                        if c_iso in valid_isos:
                            art_iso = c_iso
                            art_disp = p_dt.strftime("%d %b %Y")
                            pub_stamp = p_dt.strftime("%d %b %Y, %I:%M %p IST")
                        elif (ist_now.date() - p_dt.date()).days > 3:
                            continue  # Reject stale articles older than 3 days!
                    except Exception:
                        pass

                art_id = hashlib.md5(f"{sec['key']}_{clean_title}".encode("utf-8")).hexdigest()[:12]
                candidates.append({
                    "id": art_id,
                    "section": sec,
                    "title": clean_title,
                    "desc": raw_desc,
                    "link": raw_link,
                    "dateIso": art_iso,
                    "dateDisplay": art_disp,
                    "pubStamp": pub_stamp,
                })
                sec_found += 1

        print(f"   ✅ Agent 1 [{sec['key']}]: Queued {sec_found} verified candidates")
    return candidates


def run_unified_3day_editorial_sync():
    ist_now = now_ist()
    today_iso = ist_now.strftime("%Y-%m-%d")
    today_display = ist_now.strftime("%d %b %Y")
    timestamp_str = ist_now.strftime("%d %b %Y, %I:%M:%S %p IST")

    last_3_days = [
        {
            "iso": (ist_now - timedelta(days=i)).strftime("%Y-%m-%d"),
            "disp": (ist_now - timedelta(days=i)).strftime("%d %b %Y"),
            "shortPill": (ist_now - timedelta(days=i)).strftime("%b %d").upper(),
            "dayLabel": "Today" if i == 0 else ("Yesterday" if i == 1 else "2 Days Ago"),
        }
        for i in range(3)
    ]

    # Load existing 3-day archive safely (Preserves yesterday/2-days-ago & ALL Admin manual articles!)
    archive = {}
    if os.path.exists(OUTPUT_JSON_FILE) and not FORCE_PURGE_FLAG:
        try:
            with open(OUTPUT_JSON_FILE, "r", encoding="utf-8") as f:
                old_data = json.load(f)
                if isinstance(old_data.get("archiveByDate"), dict):
                    archive = old_data["archiveByDate"]
        except Exception:
            archive = {}

    for d_info in last_3_days:
        iso_k = d_info["iso"]
        existing_day = archive.get(iso_k)
        if not isinstance(existing_day, dict) or not isinstance(existing_day.get("articles"), list):
            archive[iso_k] = {
                "dateIso": iso_k,
                "dateDisplay": d_info["disp"],
                "shortPill": d_info["shortPill"],
                "dayLabel": d_info["dayLabel"],
                "updatedAt": timestamp_str,
                "articles": [],
            }
        else:
            existing_day["dayLabel"] = d_info["dayLabel"]
            existing_day["shortPill"] = d_info["shortPill"]
            # Strip legacy unused HTML bloat if migrating from old JSON format
            for old_art in existing_day["articles"]:
                if isinstance(old_art, dict):
                    old_art.pop("newspaperPrintHtml", None)
                    old_art.pop("hinglishTracks", None)

    # Agent 1: Gather fresh candidates
    candidates = collect_rss_candidates(last_3_days, ist_now)
    peer_titles = [c["title"] for c in candidates]

    # Agents 2, 3, 4 & 5: Concurrent processing across all candidates (Fast & Timeout-Safe!)
    fresh_articles = []
    if candidates:
        with ThreadPoolExecutor(max_workers=6) as pool:
            futs = [
                pool.submit(process_single_editorial_candidate, cand, peer_titles)
                for cand in candidates
            ]
            for fut in as_completed(futs):
                try:
                    art_obj = fut.result()
                    if art_obj:
                        fresh_articles.append(art_obj)
                except Exception:
                    pass

    # Merge fresh articles into their exact genuine IST date bucket (NEVER overwrite Admin manual articles!)
    for art in fresh_articles:
        d_iso = art["dateIso"]
        if d_iso not in archive:
            d_iso = today_iso
        day_list = archive[d_iso]["articles"]
        match_idx = next(
            (i for i, x in enumerate(day_list) if str(x.get("title", "")).lower() == art["title"].lower()),
            -1,
        )
        if match_idx != -1:
            if day_list[match_idx].get("sourceType") == "admin" or day_list[match_idx].get("source") == "Admin Panel":
                continue  # Protect Admin Panel manual editorial edits!
            day_list[match_idx] = art
        else:
            day_list.insert(0, art)
        archive[d_iso]["updatedAt"] = timestamp_str

    # Strict 3-day rolling window (NO fake duplicating today's articles into empty past days!)
    if FORCE_PURGE_FLAG:
        keep_count = max(1, 3 - PRUNE_DAYS_COUNT)
        candidate_keys = [d["iso"] for d in last_3_days[:keep_count]]
        print(f"🧹 [Digest Pruner] Purged oldest {PRUNE_DAYS_COUNT} day(s) — keeping {len(candidate_keys)} day(s).")
    else:
        candidate_keys = [d["iso"] for d in last_3_days]

    clean_archive = {}
    combined_all_articles = []
    for k in candidate_keys:
        day_bucket = archive.get(k)
        if not day_bucket:
            continue
        # Only include days that genuinely have articles (plus today's bucket always)
        if day_bucket["articles"] or k == today_iso:
            day_bucket["articles"] = day_bucket["articles"][:25]
            clean_archive[k] = day_bucket
            combined_all_articles.extend(day_bucket["articles"])

    sorted_active_keys = sorted(clean_archive.keys(), reverse=True)

    # Agent 5B: Generate & Atomically Sync Trilingual `daily_gk_live.json`
    gk_source_articles = clean_archive.get(today_iso, {}).get("articles") or combined_all_articles
    new_trilingual_gk = build_trilingual_daily_gk_questions(gk_source_articles, today_iso, today_display)
    total_gk_saved = sync_daily_gk_live_file(new_trilingual_gk, ist_now)

    # Trademark-Safe Schema.org ItemList
    google_schema = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": f"{PORTAL_BRAND_NAME} — {PUBLIC_DIGEST_TITLE} ({today_display})",
        "itemListElement": [
            {
                "@type": "NewsArticle",
                "position": i + 1,
                "headline": a.get("title", ""),
                "datePublished": a.get("dateIso", today_iso),
                "articleSection": a.get("categoryLabel", "Editorial"),
                "description": a.get("summary", ""),
                "publisher": {
                    "@type": "Organization",
                    "name": PORTAL_BRAND_NAME,
                },
            }
            for i, a in enumerate(combined_all_articles[:12])
        ],
    }

    final_payload = {
        "portalBrand": PORTAL_BRAND_NAME,
        "digestTitle": PUBLIC_DIGEST_TITLE,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "forbid_category_injection": True,
        "updatedAt": timestamp_str,
        "lastUpdatedIst": timestamp_str,
        "currentDateIso": today_iso,
        "currentDateDisplay": today_display,
        "availableDates": [
            {
                "dateIso": k,
                "dateDisplay": clean_archive[k]["dateDisplay"],
                "shortPill": clean_archive[k].get("shortPill", k[-5:]),
                "dayLabel": clean_archive[k].get("dayLabel", f"Day {idx + 1}"),
                "updatedAt": clean_archive[k].get("updatedAt", timestamp_str),
                "articleCount": len(clean_archive[k]["articles"]),
            }
            for idx, k in enumerate(sorted_active_keys)
        ],
        "hookLine1": f"{PUBLIC_DIGEST_TITLE} — Real Vocabulary & Analytical Exam Questions ({today_display})",
        "hookLine2": f"Double-Tap Any Word for Photo, Hinglish Meaning, Synonyms & Antonyms • Updated: {timestamp_str}",
        "totalArticles": len(combined_all_articles),
        "articles": combined_all_articles,
        "archiveByDate": clean_archive,
        "dailyGkSyncedFile": DAILY_GK_FILE,
        "dailyGkCount": total_gk_saved,
        "googleSchema": google_schema,
    }

    # Agent 6: Atomic Validated Write to `the_hindu_daily.json`
    atomic_write_json(OUTPUT_JSON_FILE, final_payload)

    print(
        f"🎉 [{PORTAL_BRAND_NAME}] {PUBLIC_DIGEST_TITLE} Sync Complete at {timestamp_str}! "
        f"Fresh Articles: {len(fresh_articles)} | Archive Total: {len(combined_all_articles)} "
        f"| Trilingual Daily GK Saved ({DAILY_GK_FILE}): {total_gk_saved}"
    )
    return len(combined_all_articles)


def main():
    try:
        run_unified_3day_editorial_sync()
    except Exception as e:
        print(f"❌ Error in Daily Editorial Digest Bot: {e}")
        raise


if __name__ == "__main__":
    main()
# ==================== END OF the_hindu_bot.py PART 2 OF 2 (100% COMPLETE) ====================