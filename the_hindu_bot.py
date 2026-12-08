#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Sarkari Naukar Banega — Ultra-Fast Anti-Hang Engine:
1. Staggered Time-Slot 20-Quota Editorial Digest (3-Day Split + Pre-Saved Hinglish Story & hi-IN Audio)
2. 100% Isolated Last-24-Hour Topic-Wise Trilingual Current Affairs GK Engine (daily_gk_live.json)
"""

import hashlib
import json
import os
import re
import socket
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

# Hard global socket timeout so NO network call can EVER hang GitHub Actions!
socket.setdefaulttimeout(12)

try:
    from bs4 import BeautifulSoup
except Exception:
    BeautifulSoup = None

try:
    from curl_cffi import requests as cffi_requests
except Exception:
    cffi_requests = None

IST = timezone(timedelta(hours=5, minutes=30))
BRAND = os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip() or "SARKARI NAUKAR BANEGA"
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
RUN_START_TS = time.time()
SOFT_DEADLINE_TS = RUN_START_TS + 210  # 3.5-minute strict safety budget

MAX_DAILY_EDITORIALS = 20
MAX_PARAS_PER_ARTICLE = 14
MAX_HINGLISH_PER_RUN = 8  # Fast cap per run so even full 3-day backlog clears quickly without timeout!

# Exact Fixed Sequence & Daily Quotas (Total = 20)
TOPIC_SEQUENCE = [
    ("Editorial",             4),
    ("Economy & Financial",   3),
    ("International",         3),
    ("Political",             3),
    ("Awards & Sports",       2),
    ("Science & Tech",        2),
    ("Environment & Schemes", 2),
    ("Defence & National",    1),
]
TOPIC_QUOTAS = dict(TOPIC_SEQUENCE)
TOPIC_ORDER_IDX = {name: i for i, (name, _) in enumerate(TOPIC_SEQUENCE)}

TOPIC_FEEDS = {
    "Editorial": [
        "https://www.thehindu.com/opinion/editorial/feeder/default.rss",
        "https://www.thehindu.com/opinion/lead/feeder/default.rss",
        "https://indianexpress.com/section/opinion/editorials/feed/",
    ],
    "Economy & Financial": [
        "https://www.thehindu.com/business/Economy/feeder/default.rss",
        "https://www.livemint.com/rss/economy",
    ],
    "International": [
        "https://www.thehindu.com/news/international/feeder/default.rss",
        "https://indianexpress.com/section/world/feed/",
    ],
    "Political": [
        "https://www.thehindu.com/news/national/feeder/default.rss",
        "https://indianexpress.com/section/explained/feed/",
    ],
    "Awards & Sports": [
        "https://www.thehindu.com/sport/feeder/default.rss",
        "https://news.google.com/rss/search?q=India+national+award+OR+sports+championship+gold+medal+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
    "Science & Tech": [
        "https://www.thehindu.com/sci-tech/science/feeder/default.rss",
        "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
    ],
    "Environment & Schemes": [
        "https://www.thehindu.com/sci-tech/energy-and-environment/feeder/default.rss",
        "https://news.google.com/rss/search?q=Union+Cabinet+approves+OR+PIB+India+scheme+OR+Ramsar+climate+India+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
    "Defence & National": [
        "https://news.google.com/rss/search?q=DRDO+OR+Indian+Navy+OR+Indian+Army+OR+ISRO+defence+India+when:1d&hl=en-IN&gl=IN&ceid=IN:en",
    ],
}

GK_24H_QUERIES = [
    ("Banking & Economy",       ["All_Exams", "Banking", "SSC"],               "RBI OR SEBI OR repo rate OR UPI OR GDP India economy -editorial -opinion when:1d"),
    ("Polity & Constitution",   ["All_Exams", "SSC", "State_Govt"],            "Supreme Court India OR Parliament Bill OR Election Commission constitutional -editorial -opinion when:1d"),
    ("National Schemes",        ["All_Exams", "Banking", "SSC", "Railway"],    "Union Cabinet approves OR PIB India scheme launched ministry -editorial -opinion when:1d"),
    ("Science & Defence",       ["All_Exams", "Railway", "Police_Defence"],    "ISRO OR DRDO OR Indian Navy OR military exercise satellite missile -editorial -opinion when:1d"),
    ("International & Summits", ["All_Exams", "Banking", "SSC"],               "India MoU OR BRICS OR G20 OR UN report index ranking summit -editorial -opinion when:1d"),
    ("Awards & Appointments",   ["All_Exams", "Banking", "SSC", "Railway"],    "appointed chairman OR CEO OR Governor India OR national award sports title -editorial -opinion when:1d"),
    ("State Special GK",        ["All_Exams", "State_Govt", "Police_Defence"], "Maharashtra government scheme OR Uttar Pradesh OR Bihar OR Rajasthan GI tag -editorial -opinion when:1d"),
]

# Pre-translated GK topic labels (eliminates ~56 redundant translate calls every run!)
GK_TOPIC_HI = {
    "Banking & Economy": "बैंकिंग एवं अर्थव्यवस्था",
    "Polity & Constitution": "राजव्यवस्था एवं संविधान",
    "National Schemes": "राष्ट्रीय योजनाएं",
    "Science & Defence": "विज्ञान एवं रक्षा",
    "International & Summits": "अंतर्राष्ट्रीय एवं शिखर सम्मेलन",
    "Awards & Appointments": "पुरस्कार एवं नियुक्तियां",
    "State Special GK": "राज्य विशेष सामान्य ज्ञान",
}
GK_TOPIC_MR = {
    "Banking & Economy": "बँकिंग आणि अर्थव्यवस्था",
    "Polity & Constitution": "राज्यव्यवस्था आणि संविधान",
    "National Schemes": "राष्ट्रीय योजना",
    "Science & Defence": "विज्ञान आणि संरक्षण",
    "International & Summits": "आंतरराष्ट्रीय आणि शिखर परिषदा",
    "Awards & Appointments": "पुरस्कार आणि नियुक्त्या",
    "State Special GK": "राज्य विशेष सामान्य ज्ञान",
}

JUNK_TITLE_RX = re.compile(
    r"\b(horoscope|zodiac|bollywood|box\s*office|movie\s*review|celebrity|gossip|"
    r"crossword|sudoku|quiz\s*of\s*the\s*day|sponsored|advertisement|cartoonscape|live\s*score)\b",
    re.I,
)
PARA_NOISE_RX = re.compile(
    r"(subscribe\s+to\s+the\s+hindu|already\s+a\s+subscriber|printable\s+version|"
    r"copyright\s*©|all\s+rights\s+reserved|follow\s+us\s+on|download\s+the\s+app|"
    r"click\s+here\s+to\s+read|sign\s+in\s+to\s+continue|read\s+more\s+premium|"
    r"join\s+our\s+telegram|join\s+our\s+whatsapp|comments\s+have\s+to\s+be\s+in\s+english)",
    re.I,
)
HINGLISH_MARKERS_RX = re.compile(
    r"\b(hai|hain|mein|me|ke|ki|ka|ko|se|par|aur|liye|hoga|hogi|raha|rahi|gaya|gayi|karne|karta|karti|jaise|lekin|kyunki|iska|iske|samjhein|sarkar|desh|bahut|zaroori)\b",
    re.I,
)

DEV_VOWELS = {"अ": "a", "आ": "aa", "इ": "i", "ई": "ee", "उ": "u", "ऊ": "oo", "ऋ": "ri", "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au"}
DEV_MATRAS = {"ा": "a", "ि": "i", "ी": "ee", "ु": "u", "ू": "oo", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ं": "n", "ँ": "n", "ः": "h"}
DEV_CONS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ng", "च": "ch", "छ": "chh", "ज": "j", "झ": "jh", "ञ": "ny",
    "ट": "t", "ठ": "th", "ड": "d", "ढ": "dh", "ण": "n", "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "sh",
    "ष": "sh", "स": "s", "ह": "h", "ळ": "l", "ड़": "r", "ढ़": "rh", "क़": "q", "ख़": "kh", "ग़": "gh", "ज़": "z", "फ़": "f",
}

VOCAB_LEX = {
    "resilience": ("Capacity to recover quickly from difficulties", "Toughness, Adaptability"),
    "fiscal": ("Relating to government revenue, taxation and public spending", "Financial, Budgetary"),
    "inflation": ("Sustained rise in general price levels reducing purchasing power", "Price Rise, Escalation"),
    "sovereignty": ("Supreme and independent authority of a state", "Autonomy, Independence"),
    "consensus": ("Broad agreement achieved across stakeholders", "Accord, Unanimity"),
    "mitigate": ("To make something severe or harmful less intense", "Alleviate, Reduce"),
    "pragmatic": ("Dealing with issues sensibly and realistically", "Practical, Realistic"),
    "trajectory": ("Path or course followed by a policy, economy or trend", "Course, Path"),
    "subsidy": ("Financial assistance granted by government", "Grant, Allowance"),
    "mandate": ("Official order or authority to carry out a policy", "Directive, Authority"),
    "deficit": ("Amount by which spending or imports exceed revenue", "Shortfall, Scarcity"),
    "reforms": ("Planned structural improvements in law or economy", "Overhaul, Restructuring"),
    "disparity": ("Noticeable difference in status, income or access", "Inequality, Gap"),
    "bolster": ("To strengthen, support or reinforce a system", "Reinforce, Fortify"),
    "bilateral": ("Involving two nations or parties equally", "Mutual, Two-sided"),
    "multilateral": ("Involving three or more countries or bodies", "Joint, Collective"),
    "sustainability": ("Meeting present needs without depleting future resources", "Viability, Durability"),
    "infrastructure": ("Basic physical and organizational systems", "Framework, Foundation"),
    "accountability": ("Obligation of institutions to justify actions", "Responsibility, Answerability"),
    "transparency": ("Openness and clarity in public governance", "Openness, Clarity"),
    "volatility": ("Liability to change rapidly and unpredictably", "Instability, Fluctuation"),
    "imperative": ("Of vital importance; essential to act upon", "Crucial, Essential"),
    "jurisdiction": ("Official power to make legal decisions", "Authority, Domain"),
    "regulatory": ("Serving to supervise an industry through rules", "Supervisory, Governing"),
    "diplomacy": ("Management of international relations via negotiation", "Statesmanship, Negotiation"),
    "tariff": ("Tax or duty imposed on imported or exported goods", "Customs Duty, Levy"),
    "liquidity": ("Availability of ready cash in financial markets", "Cash Flow, Solvency"),
    "allocation": ("Distribution of budget or resources for a purpose", "Allotment, Assignment"),
    "outlay": ("Planned financial expenditure in a budget", "Expenditure, Spending"),
    "scrutiny": ("Close examination and review of records or bills", "Inspection, Review"),
}


def log(msg):
    elapsed = round(time.time() - RUN_START_TS, 1)
    print(f"[{elapsed:5.1f}s] {msg}", flush=True)


def clean_text(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


def title_hash(title):
    norm = re.sub(r"[^a-z0-9]", "", str(title or "").lower())[:52]
    return hashlib.md5(norm.encode("utf-8", errors="ignore")).hexdigest()[:14]


def strip_html(raw):
    if not raw:
        return ""
    if BeautifulSoup is not None:
        try:
            return clean_text(BeautifulSoup(raw, "html.parser").get_text(" ", strip=True))
        except Exception:
            pass
    return clean_text(re.sub(r"<[^>]+>", " ", str(raw)))


def http_get(url, timeout=8, use_cffi=True):
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }
    if use_cffi and cffi_requests is not None:
        try:
            r = cffi_requests.get(url, impersonate="chrome124", timeout=timeout, headers=headers)
            if r.status_code == 200 and r.text:
                return r.text
        except Exception:
            pass
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def load_json(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, "r", encoding="utf-8") as fh:
            return json.load(fh)
    except Exception:
        return default


def save_json_atomic(path, obj, compact=True):
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":")) if compact else json.dumps(obj, ensure_ascii=False, indent=2)
    json.loads(txt)
    tmp = f"{path}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(txt)
    os.replace(tmp, path)


def devanagari_to_hinglish(text):
    s = str(text or "").replace("।", ".")
    out, n, i = [], len(s), 0
    while i < n:
        ch = s[i]
        if i + 1 < n and s[i + 1] == "़" and (ch + "़") in DEV_CONS:
            base = DEV_CONS[ch + "़"]
            i += 2
            nxt = s[i] if i < n else ""
            if nxt == "्":
                out.append(base); i += 1
            elif nxt in DEV_MATRAS:
                out.append(base + DEV_MATRAS[nxt]); i += 1
            else:
                at_end = (i >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in DEV_CONS:
            base = DEV_CONS[ch]
            nxt = s[i + 1] if i + 1 < n else ""
            if nxt == "्":
                out.append(base); i += 2
            elif nxt in DEV_MATRAS:
                out.append(base + DEV_MATRAS[nxt]); i += 2
            else:
                at_end = (i + 1 >= n) or (not ("\u0900" <= nxt <= "\u097F"))
                out.append(base if at_end else base + "a")
            continue
        if ch in DEV_VOWELS:
            out.append(DEV_VOWELS[ch])
        elif ch in DEV_MATRAS:
            out.append(DEV_MATRAS[ch])
        elif ch != "्":
            out.append(ch)
        i += 1
    res = "".join(out)
    res = re.sub(r"\s+([.,!?;:])", r"\1", res)
    return re.sub(r"\s+", " ", res).strip()


def translate_single_fast(text, tl):
    """Fast 6s-timeout free GTX translate (1 batched call per item, never hangs!)."""
    s = clean_text(text)[:850]
    if not s or tl == "en" or time.time() > SOFT_DEADLINE_TS:
        return ""
    try:
        u = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={tl}&dt=t&q={urllib.parse.quote(s)}"
        raw = json.loads(http_get(u, timeout=6, use_cffi=False))
        if isinstance(raw, list) and raw and isinstance(raw[0], list):
            return "".join(str(seg[0]) for seg in raw[0] if seg and seg[0]).strip()
    except Exception:
        pass
    return ""


def get_active_ist_slot(now_ist):
    hr = now_ist.hour
    if hr < 4:
        return None, "Pre-4AM Quiet Window"
    if hr < 6:
        return "S1_0400", "04:00 AM IST"
    if hr < 10:
        return "S2_0600", "06:00 AM IST"
    if hr < 13:
        return "S3_1000", "10:00 AM IST"
    if hr < 16:
        return "S4_1300", "01:00 PM IST"
    if hr < 19:
        return "S5_1600", "04:00 PM IST"
    if hr < 22:
        return "S6_1900", "07:00 PM IST"
    return "S7_2200", "10:00 PM IST"


def extract_paragraphs(url, desc):
    paras, seen = [], set()

    def _add(p):
        c = clean_text(p)
        if len(c) < 42 or PARA_NOISE_RX.search(c):
            return
        fp = c.lower()[:55]
        if fp not in seen:
            seen.add(fp)
            paras.append(c)

    if url and BeautifulSoup is not None and "news.google.com/rss/articles" not in url and time.time() < SOFT_DEADLINE_TS:
        try:
            html = http_get(url, timeout=8, use_cffi=True)
            soup = BeautifulSoup(html, "lxml") if html else None
            if soup is not None:
                for bad in soup.find_all(["script", "style", "noscript", "nav", "footer", "aside", "form", "iframe"]):
                    bad.decompose()
                box = (
                    soup.select_one("div.articlebodycontent")
                    or soup.select_one("div[id^='content-body-']")
                    or soup.select_one("div.story_details")
                    or soup.select_one("div.full-details")
                    or soup.select_one("article")
                    or soup
                )
                for p in box.find_all("p"):
                    _add(p.get_text(" ", strip=True))
                    if len(paras) >= MAX_PARAS_PER_ARTICLE:
                        break
        except Exception:
            pass

    if not paras and desc:
        for ch in re.split(r"(?<=[.!?])\s+(?=[A-Z])", desc):
            if len(ch.strip()) >= 28:
                _add(ch)
        if not paras and len(desc) >= 20:
            paras.append(desc)
    return paras[:MAX_PARAS_PER_ARTICLE]


def extract_vocab(full_text):
    words = re.findall(r"\b[a-zA-Z]{6,18}\b", full_text)
    seen, vocab = set(), []
    for w in words:
        wl = w.lower()
        if wl in seen:
            continue
        if wl in VOCAB_LEX:
            seen.add(wl)
            m, syn = VOCAB_LEX[wl]
            vocab.append({"word": wl.capitalize(), "meaning": m, "meaningHinglish": m, "synonym": syn})
            if len(vocab) >= 4:
                return vocab
    return vocab


def build_editorial_mcqs(title, topic, paras):
    if not paras:
        return []
    all_topics = [t[0] for t in TOPIC_SEQUENCE]
    others = [t for t in all_topics if t != topic][:3]
    opts1 = [topic] + others
    h1 = int(hashlib.md5(title.encode("utf-8", errors="ignore")).hexdigest()[:2], 16) % 4
    opts1[0], opts1[h1] = opts1[h1], opts1[0]
    first_sent = re.split(r"(?<=[.!?])\s+", paras[0])[0][:145]
    mcqs = [{
        "q": f"Which key study domain best fits the analysis titled \"{title[:95]}\"?",
        "opts": opts1, "options": opts1, "ans": h1,
        "exp": f"Classified under {topic}: {first_sent}",
    }]
    if len(paras) >= 2:
        claim = re.split(r"(?<=[.!?])\s+", paras[1])[0][:130]
        opts2 = [
            claim,
            "The passage suggests no policy oversight or review is necessary.",
            "The report deals exclusively with fictional entertainment events.",
            "The analysis denies any link between current trends and long-term impact.",
        ]
        h2 = int(hashlib.md5((title + "_2").encode("utf-8", errors="ignore")).hexdigest()[:2], 16) % 4
        opts2[0], opts2[h2] = opts2[h2], opts2[0]
        mcqs.append({
            "q": "Which of the following points is directly supported by the passage?",
            "opts": opts2, "options": opts2, "ans": h2,
            "exp": f"Directly stated in passage: {claim}",
        })
    return mcqs


def is_genuine_hinglish(art):
    story = str(art.get("hinglishStory") or "").strip()
    audio = str(art.get("hinglishAudioScript") or "").strip()
    if not art.get("hinglishVerified") or len(story) < 70 or len(audio) < 50:
        return False
    if "point 1:" in story.lower():
        return False
    return len(HINGLISH_MARKERS_RX.findall(story)) >= 4


def generate_hinglish_gemini_batch(arts_batch):
    if not GEMINI_API_KEY or not arts_batch or time.time() > SOFT_DEADLINE_TS:
        return {}
    items = []
    for a in arts_batch:
        paras = a.get("paragraphs") or []
        items.append({
            "id": str(a.get("id") or ""),
            "title": str(a.get("title") or ""),
            "passage": "\n".join(str(p) for p in paras[:4])[:1200] or str(a.get("summary") or ""),
        })
    prompt = (
        "You are an Indian Competitive Exam Mentor explaining daily articles in conversational HINGLISH.\n"
        "For EACH article, return:\n"
        "1. 'hinglishParagraphs': 3 to 4 crisp, natural Romanized Hinglish story paragraphs (Hindi grammar in Latin letters + natural English exam terms; NEVER pure English).\n"
        "2. 'hinglishAudioScript': The exact same Hinglish story written in clean Devanagari Hindi so an Indian hi-IN TTS voice reads it smoothly.\n"
        "Return ONLY JSON array: [{\"id\":\"...\",\"hinglishParagraphs\":[\"...\"],\"hinglishAudioScript\":\"...\"}]\n\n"
        f"Articles:\n{json.dumps(items, ensure_ascii=False)}"
    )
    try:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}"
        payload = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}}
        req = urllib.request.Request(endpoint, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=16) as resp:
            raw = json.loads(resp.read().decode("utf-8", errors="ignore"))
        txt = raw["candidates"][0]["content"]["parts"][0]["text"]
        arr = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", txt.strip(), flags=re.I))
        out = {}
        if isinstance(arr, list):
            for it in arr:
                if isinstance(it, dict) and it.get("id"):
                    hp = [str(x).strip() for x in (it.get("hinglishParagraphs") or []) if str(x).strip()]
                    aud = str(it.get("hinglishAudioScript") or "").strip()
                    if hp and aud:
                        out[str(it["id"])] = (hp, aud)
        return out
    except Exception as e:
        log(f"Gemini Hinglish batch fallback ({type(e).__name__})")
        return {}


def generate_hinglish_option_b_single_call(art):
    """Option B: Ultra-fast 1-HTTP-call Hinglish Story + Devanagari Audio Script (6x faster, zero rate-limit hang)."""
    title = clean_text(art.get("title") or art.get("headline") or "")
    paras = [clean_text(p)[:240] for p in (art.get("paragraphs") or [])[:3] if clean_text(p)]
    if not paras and art.get("summary"):
        paras = [clean_text(art["summary"])[:240]]

    # Combine Title + 3 core paragraphs into ONE single ~820-char request!
    combined_en = f"{title}\n" + "\n".join(paras)
    hi_block = translate_single_fast(combined_en, "hi")
    if not hi_block:
        return None, None

    hi_lines = [clean_text(x) for x in hi_block.splitlines() if clean_text(x)]
    if not hi_lines:
        hi_lines = [hi_block]

    h_paras = [f"Aaj ki mukhya baat samjhein: {devanagari_to_hinglish(hi_lines[0])}"]
    for hl in hi_lines[1:]:
        h_paras.append(devanagari_to_hinglish(hl))

    audio_script = f"आज के इस एडिटोरियल की कहानी आसान भाषा में समझें। " + " ".join(hi_lines)
    return h_paras, audio_script


def fetch_topic_candidates(topic_name):
    feeds = TOPIC_FEEDS.get(topic_name, [])
    found, seen = [], set()
    for url in feeds:
        if time.time() > SOFT_DEADLINE_TS:
            break
        try:
            xml_txt = http_get(url, timeout=8, use_cffi=True)
            root = ET.fromstring(xml_txt)
            for item in root.findall(".//item")[:8]:
                raw_t = clean_text(item.findtext("title") or "")
                clean_t = re.sub(r"\s+-\s+[^-]+$", "", raw_t).strip()
                link = clean_text(item.findtext("link") or "")
                desc = strip_html(item.findtext("description") or "")
                if len(clean_t) < 22 or JUNK_TITLE_RX.search(clean_t):
                    continue
                h = title_hash(clean_t)
                if h not in seen:
                    seen.add(h)
                    found.append({"topic": topic_name, "title": clean_t, "hash": h, "url": link, "desc": desc})
        except Exception:
            continue
    return found


# ==================== ENGINE 1: STAGGERED 20-QUOTA EDITORIAL + HINGLISH ====================
def run_staggered_20_quota_editorial_engine():
    now_ist = datetime.now(IST)
    today_iso = now_ist.strftime("%Y-%m-%d")
    now_str = now_ist.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_ist.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    slot_id, slot_label = get_active_ist_slot(now_ist)
    log(f"Engine 1 Start: Staggered Editorial | Date={today_iso} | Slot={slot_label}")

    by_date = {}
    today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}
    for slot_file in ("editorial_day1.json", "editorial_day2.json", "editorial_day3.json"):
        doc = load_json(slot_file, {})
        if not isinstance(doc, dict):
            continue
        if doc.get("date") == today_iso and isinstance(doc.get("slotLedger"), dict):
            today_ledger = doc["slotLedger"]
        for art in (doc.get("articles") or []):
            if not isinstance(art, dict) or not (art.get("title") or art.get("headline")):
                continue
            d_key = str(art.get("date") or art.get("dateIso") or doc.get("date") or today_iso)[:10]
            by_date.setdefault(d_key, []).append(art)

    if today_ledger.get("date") != today_iso:
        today_ledger = {"date": today_iso, "slotsDoneByTopic": {}, "discardedHashes": []}

    today_arts = by_date.setdefault(today_iso, [])
    published_hashes = {title_hash(a.get("title") or a.get("headline")) for arts in by_date.values() for a in arts}
    discarded_hashes = set(today_ledger.get("discardedHashes") or [])
    slots_done_map = today_ledger.setdefault("slotsDoneByTopic", {})
    current_slot_done = set(slots_done_map.get(slot_id, [])) if slot_id else set()

    topic_counts_today = {t: 0 for t, _ in TOPIC_SEQUENCE}
    for a in today_arts:
        tp = a.get("topic") or a.get("section") or a.get("category") or "Editorial"
        if tp in topic_counts_today:
            topic_counts_today[tp] += 1

    eligible_topics = []
    if slot_id is not None and len(today_arts) < MAX_DAILY_EDITORIALS:
        for topic_name, max_q in TOPIC_SEQUENCE:
            if topic_counts_today.get(topic_name, 0) < max_q and topic_name not in current_slot_done:
                eligible_topics.append(topic_name)

    newly_picked = []
    if eligible_topics:
        log(f"Fetching fresh RSS for {len(eligible_topics)} open topics: {', '.join(eligible_topics)}")
        with ThreadPoolExecutor(max_workers=6) as pool:
            fetched_map = dict(zip(eligible_topics, pool.map(fetch_topic_candidates, eligible_topics)))

        to_fetch_body = []
        for topic_name in eligible_topics:
            if len(today_arts) + len(to_fetch_body) >= MAX_DAILY_EDITORIALS:
                break
            cands = fetched_map.get(topic_name) or []
            fresh_only = [c for c in cands if c["hash"] not in published_hashes and c["hash"] not in discarded_hashes]
            if not fresh_only:
                continue
            chosen = fresh_only[0]
            # Discard all remaining unpicked articles from THIS slot so next slot uses ONLY fresh articles!
            for extra in fresh_only[1:]:
                discarded_hashes.add(extra["hash"])
            to_fetch_body.append((topic_name, chosen))

        def _hydrate_one(pair):
            topic_name, chosen = pair
            paras = extract_paragraphs(chosen["url"], chosen["desc"])
            return topic_name, chosen, paras

        if to_fetch_body:
            with ThreadPoolExecutor(max_workers=6) as pool:
                hydrated = list(pool.map(_hydrate_one, to_fetch_body))
            for topic_name, chosen, paras in hydrated:
                if not paras:
                    discarded_hashes.add(chosen["hash"])
                    continue
                published_hashes.add(chosen["hash"])
                current_slot_done.add(topic_name)
                topic_counts_today[topic_name] += 1
                full_txt = " ".join(paras)
                aid = "ed_" + hashlib.md5((today_iso + chosen["title"]).encode("utf-8", errors="ignore")).hexdigest()[:12]
                newly_picked.append({
                    "id": aid,
                    "isBroadsheet": True,
                    "forbid_category_injection": True,
                    "scope_lock": "BROADSHEET_MODAL_ONLY",
                    "sourceType": "auto",
                    "title": chosen["title"],
                    "headline": chosen["title"],
                    "topic": topic_name,
                    "section": topic_name,
                    "category": topic_name,
                    "slotId": slot_id,
                    "slotLabel": slot_label,
                    "date": today_iso,
                    "dateIso": today_iso,
                    "sourceUrl": chosen["url"],
                    "summary": paras[0][:240],
                    "paragraphs": paras,
                    "paragraphCount": len(paras),
                    "vocab": extract_vocab(full_txt),
                    "questions": build_editorial_mcqs(chosen["title"], topic_name, paras),
                    "hinglishVerified": False,
                    "updatedAt": now_iso,
                })

    if slot_id:
        slots_done_map[slot_id] = sorted(current_slot_done)
    today_ledger["discardedHashes"] = sorted(discarded_hashes)[-600:]
    today_ledger["lastSlotId"] = slot_id or "PRE_4AM"
    today_ledger["lastSlotLabel"] = slot_label

    admin_today = [a for a in today_arts if a.get("sourceType") == "admin"]
    auto_today = [a for a in today_arts if a.get("sourceType") != "admin"] + newly_picked
    auto_today.sort(key=lambda a: (
        TOPIC_ORDER_IDX.get(a.get("topic") or a.get("section") or a.get("category"), 99),
        str(a.get("slotId") or "S9"),
    ))
    by_date[today_iso] = (admin_today + auto_today)[:MAX_DAILY_EDITORIALS]

    # 3-Day split dates
    all_dates_desc = sorted([d for d in by_date.keys() if d], reverse=True)
    kept_3_dates = all_dates_desc[:3]
    if len(all_dates_desc) > 3 and kept_3_dates:
        day3 = kept_3_dates[-1]
        for old_d in all_dates_desc[3:]:
            for a in by_date.get(old_d, []):
                if a.get("sourceType") == "admin":
                    a["date"] = a["dateIso"] = day3
                    by_date[day3].append(a)

    # Pre-save Hinglish Story + hi-IN Audio (Capped to MAX_HINGLISH_PER_RUN so it NEVER hangs!)
    pending_all = [
        a for d in kept_3_dates for a in by_date.get(d, [])
        if isinstance(a, dict) and not is_genuine_hinglish(a)
    ]
    pending_now = pending_all[:MAX_HINGLISH_PER_RUN]
    log(f"Hinglish Engine: {len(pending_now)}/{len(pending_all)} articles queued this run.")

    ai_map = {}
    for i in range(0, len(pending_now), 4):
        if time.time() > SOFT_DEADLINE_TS:
            break
        ai_map.update(generate_hinglish_gemini_batch(pending_now[i:i + 4]))

    still_need_b = [a for a in pending_now if str(a.get("id") or "") not in ai_map]
    b_map = {}
    if still_need_b and time.time() < SOFT_DEADLINE_TS:
        def _do_opt_b(art):
            return str(art.get("id") or ""), generate_hinglish_option_b_single_call(art)
        with ThreadPoolExecutor(max_workers=4) as pool:
            for aid, res in pool.map(_do_opt_b, still_need_b):
                if res and res[0] and res[1]:
                    b_map[aid] = res

    hinglish_fixed = 0
    for art in pending_now:
        aid = str(art.get("id") or "")
        hp, aud = ai_map.get(aid) or b_map.get(aid) or (None, None)
        if hp and aud:
            joined = "\n\n".join(hp)
            art["hinglishParagraphs"] = hp
            art["hinglishStory"] = joined
            art["hinglish_story"] = joined
            art["hinglishAudioScript"] = aud
            art["hinglishVerified"] = True
            hinglish_fixed += 1

    # Save 3-Day Split Files + Manifest
    date_to_file, day_slots, total_articles = {}, [], 0
    for idx in range(3):
        fname = f"editorial_day{idx + 1}.json"
        d_iso = kept_3_dates[idx] if idx < len(kept_3_dates) else ""
        day_arts = list(by_date.get(d_iso, []))[:MAX_DAILY_EDITORIALS] if d_iso else []
        day_payload = {
            "portalBrand": BRAND,
            "scope_lock": "BROADSHEET_MODAL_ONLY",
            "slot": idx + 1,
            "file": fname,
            "date": d_iso,
            "dateDisplay": d_iso,
            "updatedAt": now_str,
            "topicQuotas": TOPIC_QUOTAS,
            "totalArticles": len(day_arts),
            "totalParagraphs": sum(len(a.get("paragraphs") or []) for a in day_arts),
            "articles": day_arts,
        }
        if d_iso == today_iso:
            day_payload["slotLedger"] = today_ledger
        save_json_atomic(fname, day_payload, compact=True)
        if d_iso:
            date_to_file[d_iso] = fname
            total_articles += len(day_arts)
            day_slots.append({
                "slot": idx + 1, "file": fname, "date": d_iso, "dateDisplay": d_iso,
                "count": len(day_arts), "paragraphs": day_payload["totalParagraphs"],
            })

    manifest = {
        "portalBrand": BRAND,
        "scope_lock": "BROADSHEET_MODAL_ONLY",
        "splitVersion": 2,
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "maxDays": 3,
        "dailyRange": "10-20",
        "topicSequence": [{"topic": t, "quota": q} for t, q in TOPIC_SEQUENCE],
        "activeSlot": slot_label,
        "availableDates": kept_3_dates,
        "dateToFile": date_to_file,
        "daySlots": day_slots,
        "totalArticles": total_articles,
    }
    save_json_atomic("the_hindu_daily.json", manifest, compact=False)
    log(f"Engine 1 Done: +{len(newly_picked)} fresh | Today={len(by_date.get(today_iso, []))}/20 | Hinglish={hinglish_fixed}")
    return now_str


# ==================== ENGINE 2: 24-HOUR NON-EDITORIAL TOPIC GK ENGINE ====================
def fetch_24h_gk_headlines():
    def _one(q_tuple):
        topic, exams, query = q_tuple
        rss_url = f"https://news.google.com/rss/search?q={urllib.parse.quote(query)}&hl=en-IN&gl=IN&ceid=IN:en"
        items = []
        try:
            root = ET.fromstring(http_get(rss_url, timeout=8, use_cffi=False))
            for item in root.findall(".//item")[:3]:
                raw_t = clean_text(item.findtext("title") or "")
                clean_t = re.sub(r"\s+-\s+[^-]+$", "", raw_t).strip()
                if len(clean_t) < 28 or re.search(r"\b(editorial|opinion|op-ed|box office|bollywood|horoscope)\b", clean_t, re.I):
                    continue
                items.append({"topic": topic, "exams": exams, "headline": clean_t})
        except Exception:
            pass
        return items

    collected, seen = [], set()
    with ThreadPoolExecutor(max_workers=7) as pool:
        for batch in pool.map(_one, GK_24H_QUERIES):
            for it in batch:
                fp = title_hash(it["headline"])
                if fp not in seen:
                    seen.add(fp)
                    collected.append(it)
    return collected


def generate_gk_option_a_gemini(news_batch, existing_fps, today_iso):
    if not GEMINI_API_KEY or not news_batch or time.time() > SOFT_DEADLINE_TS:
        return []
    lines = "\n".join([f"{i+1}. [{x['topic']}] {x['headline']}" for i, x in enumerate(news_batch[:14])])
    prompt = (
        "You are an Indian Competitive Exam (IBPS, SBI, SSC, RRB, MPSC) Current Affairs Setter.\n"
        "Using ONLY the verified last-24h news headlines below, generate 8 crisp, non-repeating exam MCQs.\n"
        "RULES: Do NOT mention any newspaper editorial or opinion. Include English (qEn, optsEn[4], expEn), "
        "Hindi (qHi, optsHi[4], expHi), Marathi (qMr, optsMr[4], expMr), ans (0-3), exact topic, and 1-line Hinglish recallTrick.\n"
        "Return ONLY JSON array.\n\n"
        f"Headlines:\n{lines}"
    )
    try:
        endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={GEMINI_API_KEY}"
        payload = {"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.15, "responseMimeType": "application/json"}}
        req = urllib.request.Request(endpoint, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
        with urllib.request.urlopen(req, timeout=18) as resp:
            body = json.loads(resp.read().decode("utf-8", errors="ignore"))
        txt = body["candidates"][0]["content"]["parts"][0]["text"]
        arr = json.loads(re.sub(r"^```(?:json)?\s*|\s*```$", "", txt.strip(), flags=re.I))
        out = []
        if isinstance(arr, list):
            for idx, q in enumerate(arr):
                if not isinstance(q, dict):
                    continue
                q_en = clean_text(q.get("qEn") or "")
                opts = q.get("optsEn")
                if not q_en or not isinstance(opts, list) or len(opts) != 4:
                    continue
                fp = title_hash(q_en)
                if fp in existing_fps:
                    continue
                existing_fps.add(fp)
                ans = max(0, min(3, int(q.get("ans", 0))))
                topic = clean_text(q.get("topic") or "Current Affairs")
                out.append({
                    "id": f"ca24_{today_iso}_{fp[:8]}_{idx}",
                    "sourceType": "live_24h_ca",
                    "fromEditorial": False,
                    "topic": topic, "cat": topic,
                    "exams": q.get("exams") if isinstance(q.get("exams"), list) and q.get("exams") else ["All_Exams", "Banking", "SSC", "Railway", "State_Govt"],
                    "qEn": q_en, "optsEn": [str(o) for o in opts], "ans": ans,
                    "exp": clean_text(q.get("expEn") or ""), "expEn": clean_text(q.get("expEn") or ""),
                    "qHi": clean_text(q.get("qHi") or ""), "optsHi": q.get("optsHi") if isinstance(q.get("optsHi"), list) and len(q.get("optsHi")) == 4 else [], "expHi": clean_text(q.get("expHi") or ""),
                    "qMr": clean_text(q.get("qMr") or ""), "optsMr": q.get("optsMr") if isinstance(q.get("optsMr"), list) and len(q.get("optsMr")) == 4 else [], "expMr": clean_text(q.get("expMr") or ""),
                    "recallTrick": clean_text(q.get("recallTrick") or ""),
                    "date": today_iso, "dateIso": today_iso,
                })
        return out
    except Exception as e:
        log(f"Gemini 24h GK fallback ({type(e).__name__})")
        return []


def generate_gk_option_b_fast(news_batch, existing_fps, today_iso, needed=8):
    """Option B: Ultra-fast parallel GK builder using pre-translated topic options (only 2 calls per Q in parallel!)."""
    all_topics = [t[0] for t in GK_24H_QUERIES]
    selected = []
    for item in news_batch:
        if len(selected) >= needed:
            break
        fp = title_hash(item["headline"])
        if fp in existing_fps:
            continue
        existing_fps.add(fp)
        selected.append((fp, item))

    def _build_one(idx_pair):
        idx, (fp, item) = idx_pair
        hl = item["headline"]
        topic = item["topic"]
        q_en = f"Which exam current affairs domain is directly linked to the recent 24-hour update: \"{hl}\"?"
        distractors = [t for t in all_topics if t != topic][:3]
        raw_opts = [topic] + distractors
        ans_idx = int(fp[:2], 16) % 4
        raw_opts[0], raw_opts[ans_idx] = raw_opts[ans_idx], raw_opts[0]
        exp_en = f"Verified 24-hour update under {topic}: {hl}."
        trick = f"Recall Hook [{topic}]: '{hl[:45]}...' -> seedha {topic} track se jodo!"

        hi_hl = translate_single_fast(hl, "hi")
        mr_hl = translate_single_fast(hl, "mr")
        q_hi = f"हाल के 24 घंटे के अपडेट \"{hi_hl}\" का संबंध किस करंट अफेयर्स विषय से है?" if hi_hl else ""
        q_mr = f"मागील २४ तासांच्या घडामोडी \"{mr_hl}\" चा संबंध कोणत्या चालू घडामोडी विषयाशी आहे?" if mr_hl else ""
        opts_hi = [GK_TOPIC_HI.get(o, o) for o in raw_opts]
        opts_mr = [GK_TOPIC_MR.get(o, o) for o in raw_opts]

        return {
            "id": f"ca24b_{today_iso}_{fp[:8]}_{idx}",
            "sourceType": "live_24h_ca",
            "fromEditorial": False,
            "topic": topic, "cat": topic, "exams": item["exams"],
            "qEn": q_en, "optsEn": raw_opts, "ans": ans_idx,
            "exp": exp_en, "expEn": exp_en,
            "qHi": q_hi, "optsHi": opts_hi, "expHi": f"{GK_TOPIC_HI.get(topic, topic)} अपडेट: {hi_hl}" if hi_hl else "",
            "qMr": q_mr, "optsMr": opts_mr, "expMr": f"{GK_TOPIC_MR.get(topic, topic)} अपडेट: {mr_hl}" if mr_hl else "",
            "recallTrick": trick,
            "date": today_iso, "dateIso": today_iso,
        }

    with ThreadPoolExecutor(max_workers=5) as pool:
        return list(pool.map(_build_one, enumerate(selected)))


def rebuild_non_editorial_24h_daily_gk_json():
    now_ist = datetime.now(IST)
    today_iso = now_ist.strftime("%Y-%m-%d")
    now_str = now_ist.strftime("%d %b %Y, %I:%M:%S %p IST")
    now_iso = now_ist.strftime("%Y-%m-%dT%H:%M:%S+05:30")
    log("Engine 2 Start: 24-Hour Non-Editorial Topic CA GK")

    existing_doc = load_json("daily_gk_live.json", {})
    old_qs = existing_doc.get("questions", []) if isinstance(existing_doc, dict) else []
    admin_qs = [q for q in old_qs if isinstance(q, dict) and q.get("sourceType") == "admin"]
    prior_clean_ca = [
        q for q in old_qs
        if isinstance(q, dict)
        and q.get("sourceType") == "live_24h_ca"
        and not q.get("fromEditorial")
        and not re.search(r"editorial|broadsheet|the\s*hindu", str(q.get("cat", "") + q.get("topic", "")), re.I)
    ]

    existing_fps = {title_hash(q.get("qEn") or q.get("q") or "") for q in (admin_qs + prior_clean_ca)}
    news_batch = fetch_24h_gk_headlines()
    log(f"Fetched {len(news_batch)} fresh last-24h topic CA headlines.")

    fresh_qs = generate_gk_option_a_gemini(news_batch, existing_fps, today_iso)
    if len(fresh_qs) < 5:
        fresh_qs.extend(generate_gk_option_b_fast(news_batch, existing_fps, today_iso, needed=8 - len(fresh_qs)))

    final_qs = (admin_qs + fresh_qs + prior_clean_ca)[:35]
    payload = {
        "portalBrand": BRAND,
        "sourceIsolation": "NON_EDITORIAL_24H_TOPIC_CA_ONLY",
        "updatedAt": now_str,
        "updatedIso": now_iso,
        "totalQuestions": len(final_qs),
        "questions": final_qs,
    }
    save_json_atomic("daily_gk_live.json", payload, compact=True)
    log(f"Engine 2 Done: {len(final_qs)} non-editorial GK Qs (+{len(fresh_qs)} new).")
    return now_str


def main():
    ed_stamp = run_staggered_20_quota_editorial_engine()
    gk_stamp = rebuild_non_editorial_24h_daily_gk_json()

    adm = load_json("admin_boxes.json", {})
    if isinstance(adm, dict):
        adm["editorial_sync_ist"] = ed_stamp
        adm["daily_gk_sync_ist"] = gk_stamp
        save_json_atomic("admin_boxes.json", adm, compact=False)

    log("All Editorial & 24h GK tasks completed cleanly!")


if __name__ == "__main__":
    main()
