#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== GRANTHA_BUILDER_BOT.PY (v2.3 — FLASH-LITE PRIORITY + 4-TIER ZERO-404 WIKI FALLBACK • 4x50 = 200 COMPLETE LESSONS • 12-MIN SAFE CHECKPOINT • OPTION A + OPTION B) ====================
"""
================================================================================
SARKARI NAUKAR BANEGA — MIND AND KNOWLEDGE BOOSTER AUTHENTIC LIBRARY BUILDER
--------------------------------------------------------------------------------
Generates & verifies 4 Split-JSON files (50 complete canonical lessons each = 200 lessons):
  1. grantha_ramayana.json     (Valmiki Ramayana — 7 Kandas, Lessons 1..50)
  2. grantha_mahabharata.json  (Vyasa Mahabharata — 18 Parvas, Lessons 1..50)
  3. grantha_gita.json         (Bhagavad Gita — 18 Adhyayas, Lessons 1..50)
  4. grantha_vedas.json        (Chaturveda — 25x4 Vedas, Lessons 1..50)

Architecture:
  - Canonical Syllabus Layer : Exact 400 non-repeating scripture milestones.
  - Strict Schema Validator  : Rejects any empty, duplicate, or placeholder item.
  - Option A (Primary)       : Grounded Gemini structured JSON batch generator
                               (English + Hindi + Hinglish + hi-IN Audio + Glossary).
  - Option B (Fail-Safe)     : Live Wikipedia / MediaWiki authentic reference
                               extractor + Parallel GTX trilingual converter +
                               live DictionaryAPI word glossary (ZERO dummy text).
  - Resumable Batch Engine   : Saves atomically after every batch; auto-resumes
                               missing parts across runs until 400/400 complete.
  - Zero-Hang Safety         : Global socket timeout (10s), daemon threads only
                               (zero ThreadPoolExecutor exit hang), circuit
                               breakers, 850 KB size guard & clean os._exit().
================================================================================
"""

from datetime import datetime, timedelta, timezone
import hashlib
import html as html_lib
import json
import os
import queue
import re
import socket
import sys
import threading
import time
import urllib.error
from urllib.parse import quote
import urllib.request

socket.setdefaulttimeout(10)

RUN_START_MONO = time.monotonic()
IST_TZ = timezone(timedelta(hours=5, minutes=30))

PORTAL_BRAND_NAME = (
    os.environ.get("PORTAL_BRAND_NAME", "SARKARI NAUKAR BANEGA").strip()
    or "SARKARI NAUKAR BANEGA"
)
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
_ENV_MODEL = os.environ.get("GEMINI_MODEL", "").strip()
GEMINI_MODEL_CHAIN = []
for _m in (_ENV_MODEL, "gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"):
    if _m and _m not in GEMINI_MODEL_CHAIN:
        GEMINI_MODEL_CHAIN.append(_m)

TARGET_BOOK_ENV = os.environ.get("TARGET_BOOK", "all").strip().lower() or "all"
try:
    MAX_PARTS_PER_RUN = max(5, min(200, int(os.environ.get("MAX_PARTS_PER_RUN", "200") or "200")))
except Exception:
    MAX_PARTS_PER_RUN = 200

BATCH_SIZE = 2
SYLLABUS_VERSION = "50v1"
SOFT_TIME_LIMIT_SEC = 750.0  # 12.5 min graceful save-and-commit guard
MAX_FILE_BYTES = 850 * 1024  # Safe below GitHub Contents API 1 MB cap
ADMIN_BOXES_FILE = "admin_boxes.json"

BOOK_FILE_MAP = {
    "ramayana":    ("grantha_ramayana.json",    "Valmiki Ramayana"),
    "mahabharata": ("grantha_mahabharata.json", "Vyasa Mahabharata"),
    "gita":        ("grantha_gita.json",        "Shrimad Bhagavad Gita"),
    "vedas":       ("grantha_vedas.json",       "Chaturveda (4 Vedas)"),
}

DUMMY_BLOCKER_RX = re.compile(
    r"\b(lorem\s+ipsum|sample\s+lesson|dummy\s+text|placeholder|coming\s+soon|"
    r"todo\s+fill|test\s+story|fake\s+data)\b",
    re.IGNORECASE,
)

# Thread-safe circuit breakers
_LOCK = threading.Lock()
_GEMINI_CALLS = 0
_GEMINI_FAILS = 0
_GEMINI_OPEN = False
_GTX_FAILS = 0
_GTX_OPEN = False
_TR_CACHE = {}


def elapsed_sec():
    return time.monotonic() - RUN_START_MONO


def log_step(msg):
    print(f"[{elapsed_sec():5.1f}s] {msg}", flush=True)


def now_ist_str():
    return datetime.now(IST_TZ).strftime("%d %b %Y, %I:%M:%S %p IST")


def atomic_write_json(filepath, payload, compact=True):
    if compact:
        data_str = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    else:
        data_str = json.dumps(payload, ensure_ascii=False, indent=2)
    json.loads(data_str)
    tmp = f"{filepath}.tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        fh.write(data_str)
    os.replace(tmp, filepath)
    return len(data_str.encode("utf-8"))


def load_json_safely(filepath, default_val):
    if os.path.exists(filepath):
        try:
            with open(filepath, "r", encoding="utf-8") as fh:
                obj = json.load(fh)
                if type(obj) is type(default_val):
                    return obj
        except Exception:
            pass
    return default_val


def run_parallel_daemon(fn, items, max_workers=4, max_wait_sec=20.0):
    items_list = list(items or [])
    n = len(items_list)
    if n == 0:
        return []
    hard_end = time.monotonic() + max(1.0, float(max_wait_sec))
    results = [None] * n
    q = queue.Queue()
    for idx, it in enumerate(items_list):
        q.put((idx, it))
    done = [0]
    ev = threading.Event()
    lk = threading.Lock()

    def _worker():
        while time.monotonic() < hard_end:
            try:
                idx, it = q.get_nowait()
            except queue.Empty:
                return
            try:
                results[idx] = fn(it)
            except Exception:
                results[idx] = None
            finally:
                with lk:
                    done[0] += 1
                    if done[0] >= n:
                        ev.set()

    for _ in range(min(max(1, int(max_workers)), n)):
        threading.Thread(target=_worker, daemon=True).start()
    ev.wait(timeout=max(0.1, hard_end - time.monotonic()))
    return results


# ==============================================================================
# LAYER 1: CANONICAL 400-MILESTONE SYLLABUS (100 PER SCRIPTURE — ZERO REPEATS)
# Tuple format: (chapterRef, shlokaRef, canonicalTopicTitle, wikiLookupTopic)
# ==============================================================================
CANONICAL_50 = {
    "ramayana": [
        [
            "Bala Kanda",
            "Sarga 1",
            "Sage Narada Narrates Shri Ram's Virtues to Valmiki",
            "Valmiki"
        ],
        [
            "Bala Kanda",
            "Sarga 5",
            "Prosperity and Ethical Governance of Ayodhya",
            "Ayodhya"
        ],
        [
            "Bala Kanda",
            "Sarga 18",
            "Divine Birth of Ram, Bharata, Lakshman and Shatrughna",
            "Rama"
        ],
        [
            "Bala Kanda",
            "Sarga 19",
            "Sage Vishwamitra Seeks Young Ram's Help",
            "Vishvamitra"
        ],
        [
            "Bala Kanda",
            "Sarga 26",
            "Defeat of Tataka and Protection of Dharma",
            "Tataka"
        ],
        [
            "Bala Kanda",
            "Sarga 43",
            "Descent of Sacred River Ganga Through Bhagiratha's Perseverance",
            "Bhagiratha"
        ],
        [
            "Bala Kanda",
            "Sarga 48",
            "Redemption of Ahalya by Shri Ram's Compassion",
            "Ahalya"
        ],
        [
            "Bala Kanda",
            "Sarga 67",
            "Shri Ram Breaks Shiva Dhanush and Marries Mata Sita in Mithila",
            "Pinaka"
        ],
        [
            "Ramayana",
            "Sarga 2",
            "Announcement of Shri Ram's Coronation as Yuvaraja",
            "Ramayana"
        ],
        [
            "Ramayana",
            "Sarga 8",
            "Manthara's Counsel and Kaikeyi's Two Boons",
            "Kaikeyi"
        ],
        [
            "Ramayana",
            "Sarga 19",
            "Shri Ram's Calm Acceptance of Fourteen Years of Exile",
            "Rama"
        ],
        [
            "Ramayana",
            "Sarga 27",
            "Mata Sita and Lakshman's Resolve to Accompany Shri Ram",
            "Sita"
        ],
        [
            "Ramayana",
            "Sarga 50",
            "Friendship with Nishada King Guha and Kevat's Devotion",
            "Guha (Ramayana)"
        ],
        [
            "Ramayana",
            "Sarga 56",
            "Peaceful Hermitage Life on Chitrakoot Hill",
            "Chitrakoot"
        ],
        [
            "Ramayana",
            "Sarga 64",
            "King Dasharatha's Grief and the Lesson of Shravana Kumar",
            "Shravana Kumara"
        ],
        [
            "Ramayana",
            "Sarga 112",
            "Bharata Rejects the Throne and Rules as Trustee with Ram's Padukas",
            "Bharata (Ramayana)"
        ],
        [
            "Aranya Kanda",
            "Sarga 1",
            "Entering Dandakaranya Forest and Protecting Peaceful Sages",
            "Dandakaranya"
        ],
        [
            "Aranya Kanda",
            "Sarga 12",
            "Sage Agastya's Wisdom and Meeting Loyal Jatayu",
            "Agastya"
        ],
        [
            "Aranya Kanda",
            "Sarga 15",
            "Simple Life at Panchavati on the Banks of Godavari",
            "Panchavati"
        ],
        [
            "Aranya Kanda",
            "Sarga 18",
            "Confrontation with Shurpanakha and Victory Over Khara-Dushana",
            "Shurpanakha"
        ],
        [
            "Aranya Kanda",
            "Sarga 43",
            "The Golden Deer Illusion: Recognizing Temptation Traps",
            "Maricha"
        ],
        [
            "Aranya Kanda",
            "Sarga 47",
            "Abduction of Mata Sita and Jatayu's Heroic Sacrifice",
            "Jatayu"
        ],
        [
            "Aranya Kanda",
            "Sarga 74",
            "Shabari's Pure Devotion and Patience at Pampa Lake",
            "Shabari"
        ],
        [
            "Ramayana",
            "Sarga 3",
            "First Meeting with Hanuman: Art of Eloquent Communication",
            "Hanuman"
        ],
        [
            "Ramayana",
            "Sarga 5",
            "Sacred Alliance of Friendship Between Shri Ram and Sugriva",
            "Sugriva"
        ],
        [
            "Ramayana",
            "Sarga 18",
            "Fall of Vali and Tara's Dignified Wisdom",
            "Vali (Ramayana)"
        ],
        [
            "Ramayana",
            "Sarga 28",
            "Patience During the Monsoon Months and Keeping Commitments",
            "Ramayana"
        ],
        [
            "Ramayana",
            "Sarga 40",
            "Strategic Mobilization of Four Directional Search Teams",
            "Vanara"
        ],
        [
            "Ramayana",
            "Sarga 58",
            "Sampati Reveals Lanka's Exact Location Across the Ocean",
            "Sampati"
        ],
        [
            "Ramayana",
            "Sarga 66",
            "Jambavan Awakens Hanuman's Forgotten Inner Potential",
            "Jambavan"
        ],
        [
            "Sundara Kanda",
            "Sarga 1",
            "Hanuman's Leap Across the Hundred-Yojana Ocean",
            "Sundara Kanda"
        ],
        [
            "Sundara Kanda",
            "Sarga 1",
            "Mount Mainaka and Surasa Tests: No Rest Until the Goal Is Achieved",
            "Sundara Kanda"
        ],
        [
            "Sundara Kanda",
            "Sarga 3",
            "Subduing Lankini and Entering Golden Lanka Strategically",
            "Sundara Kanda"
        ],
        [
            "Sundara Kanda",
            "Sarga 15",
            "Discovering Mata Sita Unbroken in Ashoka Vatika",
            "Ashoka Vatika"
        ],
        [
            "Sundara Kanda",
            "Sarga 21",
            "Sita's Fearless Moral Stand Before Mighty Ravana",
            "Sita"
        ],
        [
            "Sundara Kanda",
            "Sarga 36",
            "Presenting Ram's Signet Ring and Receiving Sita's Chudamani",
            "Sundara Kanda"
        ],
        [
            "Sundara Kanda",
            "Sarga 51",
            "Hanuman's Fearless Diplomacy in Ravana's Court and Burning of Lanka",
            "Ravana"
        ],
        [
            "Ramayana",
            "Sarga 18",
            "Sharanagati Dharma: Vibhishana Speaks Truth and Receives Refuge",
            "Vibhishana"
        ],
        [
            "Ramayana",
            "Sarga 22",
            "Engineering the Ram Setu Bridge Across the Ocean",
            "Adam's Bridge"
        ],
        [
            "Ramayana",
            "Sarga 41",
            "Angada's Final Peace Mission to Ravana's Court",
            "Angada"
        ],
        [
            "Ramayana",
            "Sarga 59",
            "Shri Ram Spares an Exhausted, Unarmed Ravana on Day One",
            "Ramayana"
        ],
        [
            "Ramayana",
            "Sarga 67",
            "Awakening and Defeat of Kumbhakarna",
            "Kumbhakarna"
        ],
        [
            "Ramayana",
            "Sarga 74",
            "Hanuman Brings the Entire Dronagiri Peak for Sanjeevani Herb",
            "Sanjeevani (plant)"
        ],
        [
            "Ramayana",
            "Sarga 88",
            "Lakshman's Vigilance and Victory Over Indrajit",
            "Indrajit"
        ],
        [
            "Ramayana",
            "Sarga 105",
            "Aditya Hridayam and Final Victory Over Ravana's Ego",
            "Aditya Hridayam"
        ],
        [
            "Ramayana",
            "Sarga 128",
            "Return to Ayodhya, Deepavali Joy and Ram Rajya Coronation",
            "Rama"
        ],
        [
            "Uttara Kanda",
            "Sarga 35",
            "Childhood Tales of Hanuman and His Boons of Humility",
            "Hanuman"
        ],
        [
            "Uttara Kanda",
            "Sarga 49",
            "Mata Sita's Dignity at Valmiki's Ashram and Birth of Lava-Kusha",
            "Lava and Kusha"
        ],
        [
            "Uttara Kanda",
            "Sarga 93",
            "Lava and Kusha Sing the Complete Ramayana in Ayodhya",
            "Valmiki"
        ],
        [
            "Uttara Kanda",
            "Sarga 110",
            "Shri Ram's Departure into Sarayu and Timeless Legacy of Dharma",
            "Rama"
        ]
    ],
    "mahabharata": [
        [
            "Adi Parva",
            "Section 1",
            "Sage Ved Vyas Dictates Mahabharata to Lord Ganesha",
            "Mahabharata"
        ],
        [
            "Adi Parva",
            "Section 100",
            "Devavrata's Terrible Vow: How He Became Bhishma",
            "Bhishma"
        ],
        [
            "Adi Parva",
            "Section 123",
            "Birth of the Five Pandavas, Hundred Kauravas and Wise Vidura",
            "Pandava"
        ],
        [
            "Adi Parva",
            "Section 134",
            "Guru Dronacharya's Bird-Eye Focus Test and Ekalavya's Devotion",
            "Ekalavya"
        ],
        [
            "Adi Parva",
            "Section 148",
            "Lakshagriha Escape: Vidura's Coded Warning Saves the Pandavas",
            "Lakshagriha"
        ],
        [
            "Adi Parva",
            "Section 189",
            "Draupadi's Swayamvara and Building Magnificent Indraprastha",
            "Draupadi"
        ],
        [
            "Sabha Parva",
            "Section 22",
            "Strategic Defeat of Jarasandha and Rajasuya Yajna",
            "Jarasandha"
        ],
        [
            "Sabha Parva",
            "Section 45",
            "Shri Krishna's Patience and the Fall of Shishupala",
            "Shishupala"
        ],
        [
            "Sabha Parva",
            "Section 58",
            "Shakuni's Rigged Dice Game: Danger of Addiction and Pride",
            "Shakuni"
        ],
        [
            "Sabha Parva",
            "Section 68",
            "Draupadi's Fearless Legal Question and Twelve-Year Exile",
            "Sabha Parva"
        ],
        [
            "Vana Parva",
            "Section 3",
            "Akshaya Patra and Arjuna's Penance for Pashupatastra",
            "Kiratarjuniya"
        ],
        [
            "Vana Parva",
            "Section 52",
            "Story of Nala and Damayanti: Resilience After Losing Everything",
            "Nala"
        ],
        [
            "Vana Parva",
            "Section 146",
            "Bhima Meets Hanuman: Lesson in Humility Before True Strength",
            "Vana Parva"
        ],
        [
            "Vana Parva",
            "Section 293",
            "Savitri-Satyavan's Wit and Karna's Donation of Kavacha-Kundala",
            "Savitri and Satyavan"
        ],
        [
            "Vana Parva",
            "Section 313",
            "Yaksha Prashna: Yudhishthira's Brilliant Answers on Life and Dharma",
            "Yaksha Prashna"
        ],
        [
            "Virata Parva",
            "Section 1",
            "Agyatavasa: Choosing Humble Hidden Identities in Matsya",
            "Virata Parva"
        ],
        [
            "Virata Parva",
            "Section 22",
            "Bhima Protects Draupadi Against Kichaka",
            "Kichaka"
        ],
        [
            "Virata Parva",
            "Section 54",
            "Arjuna Defends Matsya Single-Handedly and Abhimanyu's Marriage",
            "Virata Parva"
        ],
        [
            "Udyoga Parva",
            "Section 7",
            "Duryodhana Chooses Krishna's Army; Arjuna Chooses Unarmed Krishna",
            "Udyoga Parva"
        ],
        [
            "Udyoga Parva",
            "Section 33",
            "Vidura Niti: Practical Ethics for Leaders, Students and Thinkers",
            "Vidura"
        ],
        [
            "Udyoga Parva",
            "Section 42",
            "Sanatsujatiya: Mastering Focus and Overcoming Carelessness",
            "Udyoga Parva"
        ],
        [
            "Udyoga Parva",
            "Section 95",
            "Shri Krishna's Peace Mission and Duryodhana's Refusal of Five Villages",
            "Krishna"
        ],
        [
            "Udyoga Parva",
            "Section 141",
            "Karna's True Birth Secret and the Story of Amba-Shikhandi",
            "Karna"
        ],
        [
            "Bhishma Parva",
            "Section 1",
            "Rules of Ethical Warfare (Dharma Yuddha) Agreed at Kurukshetra",
            "Kurukshetra War"
        ],
        [
            "Bhishma Parva",
            "Section 25",
            "Arjuna's Dilemma and Shri Krishna's Discourse of Bhagavad Gita",
            "Bhagavad Gita"
        ],
        [
            "Bhishma Parva",
            "Section 43",
            "Yudhishthira Seeks Blessings from Elders Before Day 1 Battle",
            "Bhishma Parva"
        ],
        [
            "Bhishma Parva",
            "Section 59",
            "Krishna Lifts a Chariot Wheel to Awaken Arjuna's Commitment",
            "Bhishma Parva"
        ],
        [
            "Bhishma Parva",
            "Section 119",
            "Fall of Grandsire Bhishma onto the Bed of Arrows on Day 10",
            "Bhishma"
        ],
        [
            "Drona Parva",
            "Section 12",
            "Dronacharya Takes Command and Samsaptakas Lure Arjuna Away",
            "Drona Parva"
        ],
        [
            "Drona Parva",
            "Section 35",
            "Abhimanyu Enters the Chakravyuha Knowing Only Half the Knowledge",
            "Chakravyuha"
        ],
        [
            "Drona Parva",
            "Section 73",
            "Arjuna's Sunset Vow and Krishna's Timing Against Jayadratha",
            "Jayadratha"
        ],
        [
            "Drona Parva",
            "Section 179",
            "Ghatotkacha's Night Battle Forces Karna to Use Vasavi Shakti",
            "Ghatotkacha"
        ],
        [
            "Drona Parva",
            "Section 190",
            "Ashwatthama the Elephant: Moral Cost of Half-Truths and Fall of Drona",
            "Drona"
        ],
        [
            "Karna Parva",
            "Section 31",
            "Karna Becomes Commander with Reluctant Charioteer Shalya",
            "Karna Parva"
        ],
        [
            "Karna Parva",
            "Section 69",
            "Yudhishthira-Arjuna Conflict Resolved by Krishna's Wisdom on Truth",
            "Karna Parva"
        ],
        [
            "Karna Parva",
            "Section 91",
            "Chariot Wheel Stuck in Mud and Fall of Mighty Karna",
            "Karna"
        ],
        [
            "Shalya Parva",
            "Section 17",
            "Yudhishthira Defeats Shalya and Sahadeva Ends Shakuni's Schemes",
            "Shalya"
        ],
        [
            "Shalya Parva",
            "Section 58",
            "Final Mace Duel Between Bhima and Duryodhana",
            "Bhima"
        ],
        [
            "Sauptika Parva",
            "Section 8",
            "Ashwatthama's Night Raid and Brahmastra Curse",
            "Ashwatthama"
        ],
        [
            "Stri Parva",
            "Section 25",
            "Dhritarashtra's Iron Embrace and Gandhari's Grief Over War's Cost",
            "Gandhari (Mahabharata)"
        ],
        [
            "Shanti Parva",
            "Section 56",
            "Bhishma's Rajadharma: Responsibilities of a Just Leader",
            "Shanti Parva"
        ],
        [
            "Shanti Parva",
            "Section 138",
            "Apaddharma: Wise Adaptation During Extreme Crises",
            "Rajadharma"
        ],
        [
            "Shanti Parva",
            "Section 174",
            "Mokshadharma: Overcoming Anxiety, Greed and Fear of Failure",
            "Shanti Parva"
        ],
        [
            "Shanti Parva",
            "Section 329",
            "Harmony Between Human Effort (Purushartha) and Destiny",
            "Shanti Parva"
        ],
        [
            "Anushasana Parva",
            "Section 149",
            "Vishnu Sahasranama and Bhishma's Conscious Departure in Uttarayana",
            "Vishnu Sahasranama"
        ],
        [
            "Ashvamedhika Parva",
            "Section 90",
            "Anugita Wisdom and the Story of the Half-Golden Mongoose",
            "Ashvamedhika Parva"
        ],
        [
            "Ashramavasika Parva",
            "Section 15",
            "Dhritarashtra, Gandhari, Kunti Retire and Vidura's Final Union",
            "Vidura"
        ],
        [
            "Mausala Parva",
            "Section 4",
            "Internal Conflict of Yadavas and Shri Krishna's Graceful Departure",
            "Mausala Parva"
        ],
        [
            "Mahaprasthanika Parva",
            "Section 3",
            "Pandavas' Great Final Journey and Yudhishthira's Faithful Dog",
            "Mahaprasthanika Parva"
        ],
        [
            "Swargarohana Parva",
            "Section 5",
            "Final Test of Illusion and Timeless Victory of Dharma",
            "Swargarohana Parva"
        ]
    ],
    "gita": [
        [
            "Adhyaya 1",
            "Shloka 1.1",
            "Dharmakshetra Kurukshetra: Battlefield of the Human Mind",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 1",
            "Shloka 1.28-47",
            "Arjuna's Anxiety and Overwhelm: First Step Toward Seeking Clarity",
            "Arjuna"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.3-7",
            "Rise Above Weakness of Heart and Ask for Right Guidance",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.14",
            "Matra-Sparshas: Enduring Temporary Ups and Downs Calmly",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.20-22",
            "Indestructible Nature of the Self and Embracing Growth Fearlessly",
            "Atman (Hinduism)"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.38-41",
            "Samatvam and One-Pointed Resolve: Zero Honest Effort Is Ever Wasted",
            "Karma yoga"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.47",
            "Karmanye Vadhikaraste: 100% Effort Without Result Anxiety",
            "Nishkama Karma"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.48-56",
            "Yogah Karmasu Kaushalam and Traits of a Sthitaprajna",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 2",
            "Shloka 2.62-63",
            "Chain of Distraction: How Craving Leads to Anger and Confusion",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 3",
            "Shloka 3.5-8",
            "Consistent Purposeful Action Beats Idle Daydreaming",
            "Karma yoga"
        ],
        [
            "Adhyaya 3",
            "Shloka 3.19-21",
            "Yad Yad Acharati Shreshthah: Lead by Personal Example",
            "Nishkama Karma"
        ],
        [
            "Adhyaya 3",
            "Shloka 3.35",
            "Svadharma: Master Your Own Path Instead of Blind Comparison",
            "Dharma"
        ],
        [
            "Adhyaya 3",
            "Shloka 3.37",
            "Identifying Unchecked Desire and Anger as Inner Obstacles",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 4",
            "Shloka 4.7-11",
            "Yada Yada Hi Dharmasya: Renewal of Purpose and Order",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 4",
            "Shloka 4.34-38",
            "Humility, Questioning and Service: Keys to Authentic Knowledge",
            "Jnana yoga"
        ],
        [
            "Adhyaya 4",
            "Shloka 4.39-42",
            "Shraddhavan Labhate Jnanam: Cut Self-Doubt with Clarity",
            "Shraddha"
        ],
        [
            "Adhyaya 5",
            "Shloka 5.2-10",
            "Lotus Leaf Principle: Stay Untouched by Stress While Working",
            "Karma yoga"
        ],
        [
            "Adhyaya 5",
            "Shloka 5.18-29",
            "Panditah Samadarshinah: True Scholar Sees Equality Everywhere",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 6",
            "Shloka 6.5-6",
            "Uddhared Atmanatmanam: Make Your Mind Your Best Friend",
            "Dhyana in Hinduism"
        ],
        [
            "Adhyaya 6",
            "Shloka 6.16-17",
            "Yukta Ahara Vihara: Balance in Food, Sleep, Study and Rest",
            "Dhyana in Hinduism"
        ],
        [
            "Adhyaya 6",
            "Shloka 6.19-26",
            "Lamp in a Windless Place: Gently Returning a Wandering Mind",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 6",
            "Shloka 6.34-35",
            "Abhyasa and Vairagya: Taming a Restless Mind Through Practice",
            "Abhyasa"
        ],
        [
            "Adhyaya 6",
            "Shloka 6.40",
            "No Honest Seeker Ever Fails Permanently",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 7",
            "Shloka 7.3-7",
            "Pearls on a Thread: Rare Persistence and Finding Deep Unity",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 7",
            "Shloka 7.14-19",
            "Crossing Mental Illusion Through Steady Discipline",
            "Maya (religion)"
        ],
        [
            "Adhyaya 8",
            "Shloka 8.6-8",
            "You Become What You Repeatedly Think and Practice Daily",
            "Abhyasa"
        ],
        [
            "Adhyaya 8",
            "Shloka 8.14-28",
            "Power of Daily Unbroken Consistency Over Occasional Bursts",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 9",
            "Shloka 9.2-22",
            "Yoga-Kshema: Sincere Dedication Attracts Stability",
            "Bhakti yoga"
        ],
        [
            "Adhyaya 9",
            "Shloka 9.26-27",
            "Patram Pushpam: Turning Daily Habits into Meaningful Dedication",
            "Bhakti yoga"
        ],
        [
            "Adhyaya 9",
            "Shloka 9.30-32",
            "Never Give Up After Mistakes: Doors of Excellence Open to All",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 10",
            "Shloka 10.4-10",
            "Buddhi Yoga: Clarity, Patience, Truth and Right Understanding",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 10",
            "Shloka 10.20-41",
            "Adhyatma Vidya: Highest Knowledge Is Self-Understanding",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 11",
            "Shloka 11.8-12",
            "Vishvarupa Vision: Developing Perspective Beyond Tunnel Vision",
            "Vishvarupa"
        ],
        [
            "Adhyaya 11",
            "Shloka 11.32-55",
            "Value Every Hour Wisely and Act Courageously Without Ego",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 12",
            "Shloka 12.8-12",
            "Step-by-Step Ladder of Practice When Focus Feels Difficult",
            "Bhakti yoga"
        ],
        [
            "Adhyaya 12",
            "Shloka 12.13-19",
            "Emotional Maturity: Friendly, Forgiving and Unshaken by Praise or Blame",
            "Bhakti yoga"
        ],
        [
            "Adhyaya 13",
            "Shloka 13.1-12",
            "Kshetra-Kshetrajna and Twenty Habits of True Knowledge",
            "Jnana yoga"
        ],
        [
            "Adhyaya 13",
            "Shloka 13.28-35",
            "Remaining Unstained Like Open Space Despite Surrounding Noise",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 14",
            "Shloka 14.5-6",
            "Three Gunas and Cultivating Sattva for Sharp Memory and Calm",
            "Sattva"
        ],
        [
            "Adhyaya 14",
            "Shloka 14.7-8",
            "Managing Restless Rajas and Overcoming Lazy Tamas",
            "Guna"
        ],
        [
            "Adhyaya 14",
            "Shloka 14.24",
            "Gunatita: Staying Calm and Productive Above Mood Swings",
            "Guna"
        ],
        [
            "Adhyaya 15",
            "Shloka 15.1-5",
            "Inverted Ashvattha Tree: Cutting Unhealthy Attachments and Pride",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 15",
            "Shloka 15.15-20",
            "Source of Memory, Knowledge and Clear Analytical Reasoning",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 16",
            "Shloka 16.1-4",
            "Daivi Sampat: Twenty-Six Noble Qualities of Character",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 16",
            "Shloka 16.21-24",
            "Three Gates to Self-Destruction and Discipline Over Whims",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 17",
            "Shloka 17.3-10",
            "Shraddha and Sattvic Food for Sustained Student Brain Energy",
            "Sattvic diet"
        ],
        [
            "Adhyaya 17",
            "Shloka 17.15",
            "Tapas of Speech: Truthful, Kind, Helpful and Calm Words",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 18",
            "Shloka 18.20-37",
            "Sattvic Joy: Hard Like Poison at First, Sweet Like Nectar Later",
            "Bhagavad Gita"
        ],
        [
            "Adhyaya 18",
            "Shloka 18.45-46",
            "Attaining Excellence Through Dedication to One's Own Craft",
            "Karma yoga"
        ],
        [
            "Adhyaya 18",
            "Shloka 18.78",
            "Yatra Yogeshvarah Krishno: Where Vision Meets Effort, Victory Follows",
            "Bhagavad Gita"
        ]
    ],
    "vedas": [
        [
            "Rigveda",
            "Mandala 1, Sukta 1",
            "Agnim Ile Purohitam: Lighting the Inner Fire of Learning",
            "Rigveda"
        ],
        [
            "Rigveda",
            "Mandala 1, Sukta 89",
            "Aa No Bhadrah Kratavo: Let Noble Thoughts Come From All Sides",
            "Rigveda"
        ],
        [
            "Rigveda",
            "Mandala 1, Sukta 164",
            "Ekam Sat Vipra Bahudha Vadanti: Truth Is One, Paths Are Many",
            "Rigveda"
        ],
        [
            "Rigveda",
            "Mandala 3, Sukta 62",
            "Gayatri Mantra: Prayer for Illuminated Intellect and Clarity",
            "Gayatri Mantra"
        ],
        [
            "Rigveda",
            "Mandala 1, Sukta 113",
            "Ushas Sukta: Waking Early and Harnessing Dawn Energy",
            "Ushas"
        ],
        [
            "Rigveda",
            "Mandala 1, Sukta 25",
            "Varuna and Rta: Cosmic Order and Personal Accountability",
            "Rta"
        ],
        [
            "Rigveda",
            "Mandala 6, Sukta 61",
            "Saraswati Sukta: River of Knowledge, Speech and Wisdom",
            "Saraswati"
        ],
        [
            "Rigveda",
            "Mandala 7, Sukta 59",
            "Mahamrityunjaya Mantra: Fearlessness and Healing Resilience",
            "Mahamrityunjaya Mantra"
        ],
        [
            "Rigveda",
            "Mandala 10, Sukta 34",
            "Aksha Sukta (Gambler's Lament): Overcoming Addiction Early",
            "Rigveda"
        ],
        [
            "Rigveda",
            "Mandala 10, Sukta 75",
            "Nadistuti Sukta: Geography of Sacred Indian Rivers",
            "Rigveda"
        ],
        [
            "Rigveda",
            "Mandala 10, Sukta 90",
            "Purusha Sukta: Interdependence of Every Role in Society",
            "Purusha Sukta"
        ],
        [
            "Rigveda",
            "Mandala 10, Sukta 129",
            "Nasadiya Sukta: Spirit of Scientific Inquiry and Humility",
            "Nasadiya Sukta"
        ],
        [
            "Rigveda",
            "Mandala 10, Sukta 191",
            "Samjnana Sukta: Walk Together, Speak Together in Unity",
            "Rigveda"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 1",
            "Concept of Yajna: Turning Daily Work into Sacred Excellence",
            "Yajurveda"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 16",
            "Shri Rudram: Seeing Dignity in Every Profession and Skill",
            "Shri Rudram"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 22",
            "Rashtra Prayer: Vision of a Wise, Brave and Prosperous Nation",
            "Yajurveda"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 26",
            "Yathemam Vacham Kalyanim: Knowledge Accessible to Every Citizen",
            "Yajurveda"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 34",
            "Shiva Sankalpa Sukta: Filling the Mind with Noble Resolve",
            "Yajurveda"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 36",
            "Shanti Patha and Mitrasya Chaksusha: Peace and Friendly Vision",
            "Shanti Mantra"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 40.1-2",
            "Isha Upanishad: Enjoy Responsibly and Live 100 Years in Active Work",
            "Isha Upanishad"
        ],
        [
            "Yajurveda",
            "Shukla Yajurveda 40.11",
            "Balancing Practical Skill (Avidya) and Deep Wisdom (Vidya)",
            "Isha Upanishad"
        ],
        [
            "Yajurveda",
            "Taittiriya 1.4",
            "Medha Sukta: Prayer for Sharp Memory and Retaining Knowledge",
            "Taittiriya Upanishad"
        ],
        [
            "Yajurveda",
            "Taittiriya 1.11",
            "Satyam Vada Dharmam Chara: Ancient Convocation Address to Students",
            "Taittiriya Upanishad"
        ],
        [
            "Yajurveda",
            "Taittiriya 2.1",
            "Pancha Kosha: Five Layers of Human Health and Mind",
            "Kosha"
        ],
        [
            "Yajurveda",
            "Katha Upanishad 1.3",
            "Chariot Metaphor and Uttishthata Jagrata: Arise and Reach the Goal",
            "Katha Upanishad"
        ],
        [
            "Yajurveda",
            "Brihadaranyaka 1.3.28",
            "Asato Ma Sadgamaya: From Ignorance to Light of Knowledge",
            "Pavamana Mantra"
        ],
        [
            "Samaveda",
            "Purvarchika 1",
            "Birth of Indian Classical Music and Seven Swaras from Samaveda",
            "Samaveda"
        ],
        [
            "Samaveda",
            "Purvarchika 1.1",
            "Power of Sound, Rhythm and Cadence on Human Memory",
            "Samaveda"
        ],
        [
            "Samaveda",
            "Purvarchika 3",
            "Harmony Between Breath Control and Calm Recitation",
            "Samaveda"
        ],
        [
            "Samaveda",
            "Uttararchika 1",
            "How Structured Repetition Builds Deep Subject Mastery",
            "Samaveda"
        ],
        [
            "Samaveda",
            "Chandogya 1.1",
            "Pranava (Om): Acoustic Anchor for Instant Meditation",
            "Chandogya Upanishad"
        ],
        [
            "Samaveda",
            "Chandogya 4.4",
            "Story of Satyakama Jabala: Radical Honesty Earns True Education",
            "Satyakama Jabala"
        ],
        [
            "Samaveda",
            "Chandogya 6.1-8",
            "Shvetaketu Learns Humility and Tat Tvam Asi Inner Potential",
            "Shvetaketu"
        ],
        [
            "Samaveda",
            "Chandogya 6.12",
            "Banyan Seed Analogy: Great Achievements Grow from Tiny Daily Habits",
            "Chandogya Upanishad"
        ],
        [
            "Samaveda",
            "Chandogya 7.1",
            "Narada and Sanatkumara: Going Beyond Bookish Info to Real Wisdom",
            "Chandogya Upanishad"
        ],
        [
            "Samaveda",
            "Chandogya 7.26",
            "Ahara Shuddhi: Pure Inputs Create Pure Memory and Intellect",
            "Chandogya Upanishad"
        ],
        [
            "Samaveda",
            "Kena Upanishad 1-3",
            "Kena Inquiry and Blade of Grass Story Against Arrogance",
            "Kena Upanishad"
        ],
        [
            "Samaveda",
            "Samaveda Essence",
            "Using Calm Chanting to Relieve Exam Stress and Focus",
            "Samaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 1, Sukta 1",
            "Trisaptah: Prayer for Retentive Memory and Sharp Intellect",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 1, Sukta 2",
            "Atharvaveda as the Foundation of Ayurveda and Preventive Health",
            "Ayurveda"
        ],
        [
            "Atharvaveda",
            "Kanda 2, Sukta 15",
            "Abhaya Sukta: Prayer for Complete Fearlessness in All Directions",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 3, Sukta 30",
            "Samanasya Sukta: Family Harmony and Collaborative Teamwork",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 6, Sukta 42",
            "Anger Management Hymn: Cooling Resentment Before It Burns",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 7, Sukta 12",
            "Sabha and Samiti: Ancient Democratic Debate and Civic Wisdom",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 11, Sukta 5",
            "Brahmacharya Sukta: Student Discipline and Focused Energy",
            "Brahmacharya"
        ],
        [
            "Atharvaveda",
            "Kanda 12, Sukta 1",
            "Prithvi Sukta: Mata Bhumih Putro Aham Prithivyah (Earth Conservation)",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Kanda 19, Sukta 53",
            "Kala Sukta: Philosophy of Time Management and Cosmic Rhythm",
            "Atharvaveda"
        ],
        [
            "Atharvaveda",
            "Mundaka 2.2.4",
            "Bow and Arrow Analogy: Hitting Your Life Target Without Distraction",
            "Mundaka Upanishad"
        ],
        [
            "Atharvaveda",
            "Mundaka 3.1.6",
            "Satyameva Jayate: Truth Alone Triumphs (India's National Motto)",
            "Satyameva Jayate"
        ],
        [
            "Atharvaveda",
            "Maha Upanishad",
            "Mandukya Consciousness and Vasudhaiva Kutumbakam Universal Family",
            "Vasudhaiva Kutumbakam"
        ]
    ]
}


# ==============================================================================
# LAYER 2: DEVANAGARI -> HINGLISH TRANSLITERATOR, GTX & GEMINI JSON CLIENTS
# ==============================================================================
_DEV_V = {"अ":"a","आ":"aa","इ":"i","ई":"ee","उ":"u","ऊ":"oo","ऋ":"ri","ए":"e","ऐ":"ai","ओ":"o","औ":"au"}
_DEV_M = {"ा":"a","ि":"i","ी":"ee","ु":"u","ू":"oo","ृ":"ri","े":"e","ै":"ai","ो":"o","ौ":"au","ं":"n","ँ":"n","ः":"h"}
_DEV_C = {
    "क":"k","ख":"kh","ग":"g","घ":"gh","ङ":"ng","च":"ch","छ":"chh","ज":"j","झ":"jh","ञ":"ny",
    "ट":"t","ठ":"th","ड":"d","ढ":"dh","ण":"n","त":"t","थ":"th","द":"d","ध":"dh","न":"n",
    "प":"p","फ":"ph","ब":"b","भ":"bh","म":"m","य":"y","र":"r","ल":"l","व":"v","श":"sh",
    "ष":"sh","स":"s","ह":"h","ळ":"l","ड़":"r","ढ़":"rh","क़":"q","ख़":"kh","ग़":"gh","ज़":"z","फ़":"f",
}


def devanagari_to_hinglish(text):
    s = str(text or "").replace("।", ".")
    out, n, i = [], len(s), 0
    while i < n:
        ch = s[i]
        if i + 1 < n and s[i + 1] == "़" and (ch + "़") in _DEV_C:
            base = _DEV_C[ch + "़"]
            i += 2
            nxt = s[i] if i < n else ""
            if nxt == "्":
                out.append(base)
                i += 1
            elif nxt in _DEV_M:
                out.append(base + _DEV_M[nxt])
                i += 1
            else:
                out.append(base if (i >= n or not ("\u0900" <= nxt <= "\u097F")) else base + "a")
            continue
        if ch in _DEV_C:
            base = _DEV_C[ch]
            i += 1
            nxt = s[i] if i < n else ""
            if nxt == "्":
                out.append(base)
                i += 1
            elif nxt in _DEV_M:
                out.append(base + _DEV_M[nxt])
                i += 1
            else:
                out.append(base if (i >= n or not ("\u0900" <= nxt <= "\u097F")) else base + "a")
            continue
        if ch in _DEV_V:
            out.append(_DEV_V[ch])
        elif ch in _DEV_M:
            out.append(_DEV_M[ch])
        elif ch != "्":
            out.append(ch)
        i += 1
    res = "".join(out)
    res = re.sub(r"\s+([.,!?;:])", r"\1", res)
    return re.sub(r"\s+", " ", res).strip()


def clean_text(text):
    s = html_lib.unescape(str(text or ""))
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\[\d+\]", "", s)
    return re.sub(r"\s+", " ", s).strip()


def fetch_json_url(url, timeout=8, log_errors=False):
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "SarkariNaukarBanegaBot/1.1 (https://github.com/creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA; educational-portal)",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read(500000).decode("utf-8", errors="ignore"))
    except urllib.error.HTTPError as he:
        if log_errors:
            log_step(f"  ⚠️ HTTP {he.code} fetching {url[:78]}")
        return None
    except Exception as exc:
        if log_errors:
            log_step(f"  ⚠️ Network error fetching {url[:78]}: {str(exc)[:80]}")
        return None


def translate_gtx(text, target_lang="hi", timeout=6):
    global _GTX_FAILS, _GTX_OPEN
    clean = clean_text(text)
    if not clean or target_lang == "en":
        return clean
    ck = f"{target_lang}::{hashlib.md5(clean.encode('utf-8', errors='ignore')).hexdigest()}"
    with _LOCK:
        if ck in _TR_CACHE:
            return _TR_CACHE[ck]
        if _GTX_OPEN:
            return ""

    chunks = [clean[:450]] if len(clean) <= 450 else [clean[:440], clean[440:880]]
    out_parts = []
    for piece in chunks:
        if not piece.strip():
            continue
        url = (
            "https://translate.googleapis.com/translate_a/single"
            f"?client=gtx&sl=en&tl={quote(target_lang)}&dt=t&q={quote(piece)}"
        )
        raw = fetch_json_url(url, timeout=timeout)
        if isinstance(raw, list) and raw and isinstance(raw[0], list):
            seg = "".join(str(x[0]) for x in raw[0] if isinstance(x, list) and x and x[0]).strip()
            if seg:
                out_parts.append(seg)
                with _LOCK:
                    _GTX_FAILS = 0
                continue
        with _LOCK:
            _GTX_FAILS += 1
            if _GTX_FAILS >= 5 and not _GTX_OPEN:
                _GTX_OPEN = True
                log_step("⚠️ GTX circuit-breaker tripped — failing fast cleanly.")
        break

    final = " ".join(out_parts).strip()
    if final:
        with _LOCK:
            _TR_CACHE[ck] = final
    return final


def _parse_json_lenient(raw_txt):
    txt = str(raw_txt or "").strip()
    txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt, flags=re.IGNORECASE).strip()
    try:
        obj = json.loads(txt)
    except Exception:
        # Try slicing outermost [...] if model added any prefix/suffix text
        s_idx = txt.find("[")
        e_idx = txt.rfind("]")
        if s_idx != -1 and e_idx > s_idx:
            obj = json.loads(txt[s_idx:e_idx + 1])
        else:
            raise
    if isinstance(obj, dict):
        for k in ("parts", "items", "lessons", "data"):
            if isinstance(obj.get(k), list):
                return obj[k]
    return obj


_DISCOVERED_MODELS = None


def discover_active_gemini_models():
    """
    Dynamically queries Google's live `/v1beta/models` API with the user's key
    so retired models (HTTP 404) can NEVER break the script again!
    """
    global _DISCOVERED_MODELS
    if _DISCOVERED_MODELS is not None:
        return _DISCOVERED_MODELS

    fallback = []
    for m in (_ENV_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash-lite"):
        if m and m not in fallback:
            fallback.append(m)

    if not GEMINI_API_KEY:
        _DISCOVERED_MODELS = fallback
        return _DISCOVERED_MODELS

    raw_models = []
    list_routes = [
        ("https://generativelanguage.googleapis.com/v1beta/models?pageSize=100", {"x-goog-api-key": GEMINI_API_KEY}),
        (f"https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key={quote(GEMINI_API_KEY)}", {}),
    ]
    for url, hdrs in list_routes:
        try:
            req = urllib.request.Request(url, headers=hdrs, method="GET")
            with urllib.request.urlopen(req, timeout=12) as resp:
                data = json.loads(resp.read(600000).decode("utf-8", errors="ignore"))
            if isinstance(data, dict) and isinstance(data.get("models"), list):
                raw_models = data["models"]
                break
        except Exception:
            continue

    if not raw_models:
        log_step("⚠️ Could not auto-list /v1beta/models — using alias fallback chain.")
        _DISCOVERED_MODELS = fallback
        return _DISCOVERED_MODELS

    skip_rx = re.compile(
        r"(embedding|aqa|imagen|veo|tts|audio|live|robotics|computer-use|vision|"
        r"gemma|learnlm|deep-research|nano|banana|bison|gecko|1\.0|1\.5)",
        re.IGNORECASE,
    )

    scored = []
    for item in raw_models:
        if not isinstance(item, dict):
            continue
        methods = item.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        full_name = str(item.get("name") or "").strip()
        short_name = full_name.split("/")[-1] if "/" in full_name else full_name
        if not short_name.lower().startswith("gemini"):
            continue
        if skip_rx.search(short_name):
            continue

        low = short_name.lower()
        ver_m = re.search(r"gemini-(\d+)(?:\.(\d+))?", low)
        ver_num = (int(ver_m.group(1)) * 10 + int(ver_m.group(2) or 0)) if ver_m else 0

        # Priority score: active flash & flash-lite aliases first (high quota), then stable flash, then preview, then pro
        if "image" in low:
            tier = 10
        elif low == "gemini-flash-latest":
            tier = 100
        elif low == "gemini-flash-lite-latest":
            tier = 95
        elif "flash-lite" in low and "preview" not in low and "exp" not in low:
            tier = 92
        elif "flash" in low and "lite" not in low and "preview" not in low and "exp" not in low and "thinking" not in low:
            tier = 90
        elif "flash-lite" in low:
            tier = 75
        elif "flash" in low and "lite" not in low:
            tier = 70
        elif "pro" in low and "preview" not in low and "exp" not in low:
            tier = 50
        else:
            tier = 40

        scored.append((tier, ver_num, short_name))

    scored.sort(key=lambda x: (x[0], x[1], x[2]), reverse=True)
    chain = []
    if _ENV_MODEL:
        chain.append(_ENV_MODEL)
    for _tier, _ver, mname in scored:
        if mname not in chain:
            chain.append(mname)
        if len(chain) >= 6:
            break

    _DISCOVERED_MODELS = chain or fallback
    log_step(f"✅ Live auto-discovered active Gemini models: {_DISCOVERED_MODELS}")
    return _DISCOVERED_MODELS


def _gemini_endpoint_candidates(model_name):
    """Uses official Google AI Studio endpoint ONLY (no Vertex 403 spam)."""
    m = quote(model_name)
    gl_base = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
    return [
        ("GL-Header", gl_base, {"Content-Type": "application/json", "x-goog-api-key": GEMINI_API_KEY}),
        ("GL-Key", f"{gl_base}?key={quote(GEMINI_API_KEY)}", {"Content-Type": "application/json"}),
    ]


def call_gemini_json(prompt, timeout=55):
    global _GEMINI_CALLS, _GEMINI_FAILS, _GEMINI_OPEN
    if not GEMINI_API_KEY:
        return None
    with _LOCK:
        if _GEMINI_OPEN:
            return None
        _GEMINI_CALLS += 1

    auth_rejects = 0
    total_routes = 0

    active_models = discover_active_gemini_models()
    for model_name in active_models:
        routes = _gemini_endpoint_candidates(model_name)
        skip_model = False
        for route_label, endpoint, req_headers in routes:
            if skip_model:
                break
            total_routes += 1
            gen_cfg = {
                "temperature": 0.25,
                "maxOutputTokens": 8192,
                "responseMimeType": "application/json",
            }
            payload = json.dumps({
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": gen_cfg,
            }).encode("utf-8")
            req = urllib.request.Request(
                endpoint,
                data=payload,
                headers=req_headers,
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    body = json.loads(resp.read(1200000).decode("utf-8", errors="ignore"))
                cands = body.get("candidates") or []
                if not cands:
                    skip_model = True
                    break
                parts = (cands[0].get("content") or {}).get("parts") or []
                if not parts:
                    skip_model = True
                    break
                raw_txt = "".join(str(p.get("text") or "") for p in parts if isinstance(p, dict)).strip()
                parsed = _parse_json_lenient(raw_txt)
                with _LOCK:
                    _GEMINI_FAILS = 0
                return parsed
            except urllib.error.HTTPError as he:
                err_snippet = ""
                try:
                    err_snippet = he.read(220).decode("utf-8", errors="ignore").replace("\n", " ")
                except Exception:
                    pass
                if he.code == 404:
                    log_step(f"⚠️ Option A HTTP 404 on retired model {model_name} — skipping to next active model.")
                    skip_model = True
                    break
                if he.code in (401, 403):
                    auth_rejects += 1
                    log_step(f"⚠️ Option A ({route_label}) HTTP {he.code} on {model_name}: {err_snippet[:110]}")
                    break
                if he.code in (429, 503):
                    log_step(f"⚠️ Option A HTTP {he.code} (quota/demand) on {model_name} — waiting 2s & trying next.")
                    time.sleep(2.0)
                    skip_model = True
                    break
                log_step(f"⚠️ Option A ({route_label}) HTTP {he.code} on {model_name}: {err_snippet[:110]}")
                skip_model = True
                break
            except Exception as exc:
                log_step(f"⚠️ Option A ({route_label}) error on {model_name}: {str(exc)[:110]}")
                skip_model = True
                break

    with _LOCK:
        if total_routes > 0 and auth_rejects == total_routes:
            _GEMINI_OPEN = True
            log_step("⚠️ Option A auth rejected across all endpoints — switching to Option B.")
        else:
            _GEMINI_FAILS += 1
            if _GEMINI_FAILS >= 6:
                _GEMINI_OPEN = True
                log_step("⚠️ Option A circuit-breaker opened after 6 failures — switching to Option B.")
    return None


# ==============================================================================
# LAYER 3: STRICT SCHEMA & ANTI-DUMMY VALIDATOR (MATCHES FRONTEND 100%)
# ==============================================================================
def validate_part_record(part, book_id, part_no, canon_ref, shloka_ref):
    if not isinstance(part, dict):
        return None
    title_en = clean_text(part.get("titleEn") or "")
    title_hi = clean_text(part.get("titleHi") or "")
    title_hing = clean_text(part.get("titleHinglish") or "")

    def _norm_paras(val):
        if isinstance(val, str):
            arr = [clean_text(x) for x in re.split(r"\n+", val) if len(clean_text(x)) >= 28]
        elif isinstance(val, list):
            arr = [clean_text(x) for x in val if isinstance(x, str) and len(clean_text(x)) >= 28]
        else:
            arr = []
        return arr[:5]

    en_p = _norm_paras(part.get("storyEn"))
    hi_p = _norm_paras(part.get("storyHi"))
    hing_p = _norm_paras(part.get("storyHinglish"))

    if len(title_en) < 6 or len(en_p) < 2:
        return None

    joined_check = f"{title_en} {' '.join(en_p)} {' '.join(hing_p)}"
    if DUMMY_BLOCKER_RX.search(joined_check):
        return None

    if not title_hi:
        title_hi = title_en
    if not title_hing:
        title_hing = devanagari_to_hinglish(title_hi) if re.search(r"[\u0900-\u097F]", title_hi) else title_en

    if len(hi_p) < 2:
        hi_p = en_p
    if len(hing_p) < 2:
        hing_p = [devanagari_to_hinglish(p) for p in hi_p] if re.search(r"[\u0900-\u097F]", " ".join(hi_p)) else en_p

    audio_hi = clean_text(part.get("audioHi") or "")
    if len(audio_hi) < 40 and re.search(r"[\u0900-\u097F]", " ".join(hi_p)):
        audio_hi = f"{title_hi}। " + " ".join(hi_p)

    wm_raw = part.get("wordMeanings") if isinstance(part.get("wordMeanings"), dict) else {}
    wm_clean = {}
    for k, v in list(wm_raw.items())[:8]:
        ks = clean_text(k)
        vs = clean_text(v)
        if 2 <= len(ks) <= 32 and len(vs) >= 4:
            wm_clean[ks] = vs[:180]

    return {
        "partNo": int(part_no),
        "chapterRef": canon_ref,
        "shlokaRef": shloka_ref,
        "titleEn": title_en[:150],
        "titleHi": title_hi[:160],
        "titleHinglish": title_hing[:160],
        "storyEn": en_p,
        "storyHi": hi_p,
        "storyHinglish": hing_p,
        "audioHi": audio_hi[:1800],
        "lifeMoral": clean_text(part.get("lifeMoral") or "")[:320],
        "examFocus": clean_text(part.get("examFocus") or "")[:320],
        "wordMeanings": wm_clean,
    }


# ==============================================================================
# LAYER 4: OPTION A (GROUNDED STRUCTURED BATCH) & OPTION B (WIKIPEDIA + GTX)
# ==============================================================================
def generate_batch_option_a(book_id, book_label, batch_specs):
    """Option A: Grounded structured batch synthesis (5 authentic parts in 1 call)."""
    if not GEMINI_API_KEY or _GEMINI_OPEN or not batch_specs:
        return {}

    spec_list = [
        {
            "partNo": pno,
            "chapterRef": ch_ref,
            "shlokaRef": sh_ref,
            "topic": topic,
        }
        for (pno, ch_ref, sh_ref, topic, _wiki) in batch_specs
    ]

    prompt = (
        f"You are an Indian Classical Literature Scholar and Competitive Exam Mentor writing for {book_label}.\n"
        "Write ORIGINAL, respectful, historically & scripturally accurate summaries in your own words (NEVER copy verbatim from any copyrighted translation, NEVER use placeholder/dummy text, NEVER mention the word AI).\n"
        "Return a JSON array with EXACTLY one object per requested partNo, with these exact keys:\n"
        '- "partNo": integer\n'
        '- "titleEn": clear English heading\n'
        '- "titleHi": natural Devanagari Hindi heading\n'
        '- "titleHinglish": natural Romanized Hinglish heading\n'
        '- "storyEn": array of 3 rich, clear English narrative paragraphs (55-85 words each)\n'
        '- "storyHi": array of 3 matching natural Devanagari Hindi paragraphs\n'
        '- "storyHinglish": array of 3 matching natural Romanized Hinglish paragraphs (Hindi grammar in English letters)\n'
        '- "audioHi": smooth 1-paragraph Devanagari Hindi narration script combining the lesson for hi-IN audio reading\n'
        '- "lifeMoral": 1 crisp practical life takeaway in English\n'
        '- "examFocus": 1 practical competitive exam / student discipline insight in English\n'
        '- "wordMeanings": JSON object mapping 5 key English/Sanskrit terms from storyEn to concise Hinglish meanings\n'
        "Return ONLY the valid JSON array.\n\n"
        f"Requested Parts:\n{json.dumps(spec_list, ensure_ascii=False)}"
    )

    arr = call_gemini_json(prompt, timeout=55)
    out = {}
    spec_by_no = {pno: (ch_ref, sh_ref) for (pno, ch_ref, sh_ref, _, _) in batch_specs}

    if isinstance(arr, list):
        for item in arr:
            if not isinstance(item, dict):
                continue
            try:
                pno = int(item.get("partNo") or 0)
            except Exception:
                continue
            if pno not in spec_by_no:
                continue
            ch_ref, sh_ref = spec_by_no[pno]
            valid = validate_part_record(item, book_id, pno, ch_ref, sh_ref)
            if valid:
                out[pno] = valid
    return out


_WIKI_CACHE = {}


BOOK_FALLBACK_WIKI = {
    "ramayana":    "Ramayana",
    "mahabharata": "Mahabharata",
    "gita":        "Bhagavad Gita",
    "vedas":       "Vedas",
}


def _query_mediawiki_extract(title_str, exchars=2200):
    t = str(title_str or "").strip()
    if not t:
        return ""
    api_url = (
        "https://en.wikipedia.org/w/api.php?action=query&prop=extracts"
        f"&exintro=0&explaintext=1&exchars={int(exchars)}&redirects=1&format=json&titles={quote(t)}"
    )
    data = fetch_json_url(api_url, timeout=9, log_errors=False)
    pages = (data.get("query") or {}).get("pages") if isinstance(data, dict) else None
    if isinstance(pages, dict):
        for pid, pinfo in pages.items():
            if str(pid) == "-1" or not isinstance(pinfo, dict):
                continue
            ext = str(pinfo.get("extract") or "").strip()
            if len(ext) >= 120:
                return ext
    return ""


def _fetch_wiki_extract(wiki_title, fallback_topic="", book_id="", chapter_ref=""):
    """
    4-Tier Authentic Wikipedia Extractor (Zero Dummy Data, Zero 404 Dead-Ends):
      B1: MediaWiki exact title extracts
      B2: Wikipedia REST v1 summary API
      B3: MediaWiki Full-Text Search (`list=search`) using short topic + chapter keywords
      B4: Guaranteed scripture-chapter / master scripture Wikipedia article fallback
    """
    key = str(wiki_title or "").strip()
    cache_key = f"{book_id}::{key}::{chapter_ref}"
    if cache_key in _WIKI_CACHE:
        return _WIKI_CACHE[cache_key]

    # B1: MediaWiki exact title
    ext = _query_mediawiki_extract(key)
    if ext:
        _WIKI_CACHE[cache_key] = ext
        return ext

    # B2: REST Summary API (only if title exists)
    if key:
        rest_slug = quote(key.replace(" ", "_"), safe="")
        rest_data = fetch_json_url(f"https://en.wikipedia.org/api/rest_v1/page/summary/{rest_slug}", timeout=8, log_errors=False)
        if isinstance(rest_data, dict) and rest_data.get("type") != "disambiguation":
            rext = str(rest_data.get("extract") or "").strip()
            if len(rext) >= 120:
                _WIKI_CACHE[cache_key] = rext
                return rext

    # B3: MediaWiki Full-Text Search (`list=search` — works for any Sanskrit/epic topic!)
    short_q = " ".join(re.findall(r"[A-Za-z0-9'-]+", f"{key} {fallback_topic}")[:6]).strip()
    if short_q:
        sr_url = (
            "https://en.wikipedia.org/w/api.php?action=query&list=search"
            f"&srsearch={quote(short_q)}&srlimit=3&format=json"
        )
        sr_data = fetch_json_url(sr_url, timeout=9, log_errors=False)
        hits = ((sr_data.get("query") or {}).get("search") or []) if isinstance(sr_data, dict) else []
        for h in hits[:3]:
            if isinstance(h, dict) and h.get("title"):
                ext = _query_mediawiki_extract(h["title"])
                if ext:
                    _WIKI_CACHE[cache_key] = ext
                    return ext

    # B4: Canonical chapter or master scripture Wikipedia fallback (never 404s!)
    for fb_title in (chapter_ref, BOOK_FALLBACK_WIKI.get(book_id, "")):
        if fb_title and fb_title.lower() != key.lower():
            ext = _query_mediawiki_extract(fb_title)
            if ext:
                _WIKI_CACHE[cache_key] = ext
                return ext
    return ""


def _lookup_dict_word(word):
    w = str(word or "").lower().strip()
    if not w:
        return None
    hi = translate_gtx(w, "hi", timeout=4)
    d = fetch_json_url(f"https://api.dictionaryapi.dev/api/v2/entries/en/{quote(w)}", timeout=4)
    en_def = ""
    if isinstance(d, list) and d and isinstance(d[0], dict):
        ms = d[0].get("meanings") or []
        if ms and isinstance(ms[0], dict):
            dfs = ms[0].get("definitions") or []
            if dfs and isinstance(dfs[0], dict):
                en_def = clean_text(dfs[0].get("definition") or "")
    if hi and en_def:
        return (w.capitalize(), f"{hi} ({devanagari_to_hinglish(hi)}) — {en_def[:120]}")
    if hi:
        return (w.capitalize(), f"{hi} ({devanagari_to_hinglish(hi)})")
    if en_def:
        return (w.capitalize(), en_def[:130])
    return None


def generate_single_option_b(book_id, book_label, spec):
    """
    Option B (Live Authentic Reference Fallback — ZERO Dummy Text):
    Pulls verified public encyclopedic context from Wikipedia API, splits into clean
    educational paragraphs, translates in parallel to Hindi & Hinglish via GTX,
    and resolves real dictionary glossary terms. Returns None if no real text found!
    """
    pno, ch_ref, sh_ref, topic, wiki_topic = spec
    raw_ext = _fetch_wiki_extract(wiki_topic, fallback_topic=topic, book_id=book_id, chapter_ref=ch_ref)
    if not raw_ext or len(raw_ext.strip()) < 100:
        return None

    raw_paras = [clean_text(x) for x in re.split(r"\n+", raw_ext) if len(clean_text(x)) >= 55]
    if len(raw_paras) < 2:
        sents = [s.strip() for s in re.split(r"(?<=[.!?])\s+", clean_text(raw_ext)) if len(s.strip()) >= 20]
        raw_paras, buf = [], []
        for s in sents:
            buf.append(s)
            if len(" ".join(buf)) >= 140 or len(buf) >= 2:
                raw_paras.append(" ".join(buf))
                buf = []
        if buf and len(" ".join(buf)) >= 35:
            raw_paras.append(" ".join(buf))
    en_paras = raw_paras[:3]
    if len(en_paras) == 1 and len(en_paras[0]) >= 90:
        mid = len(en_paras[0]) // 2
        sp = en_paras[0].find(" ", mid)
        if sp > 35:
            en_paras = [en_paras[0][:sp].strip(), en_paras[0][sp:].strip()]
    if len(en_paras) < 2:
        return None

    # Parallel translate title + paragraphs to Hindi
    src_batch = [topic] + en_paras
    hi_batch = run_parallel_daemon(lambda t: translate_gtx(t, "hi", 5), src_batch, max_workers=4, max_wait_sec=16.0)
    hi_title = (hi_batch[0] or "").strip() or topic
    hi_paras = [(x or "").strip() for x in hi_batch[1:] if x and len(x.strip()) >= 20]
    if len(hi_paras) < 2:
        hi_paras = list(en_paras)
        hing_paras = list(en_paras)
        audio_hi = ""
    else:
        hing_paras = [devanagari_to_hinglish(p) for p in hi_paras]
        audio_hi = f"{hi_title}। " + " ".join(hi_paras)

    # Extract 5 authentic long English keywords from en_paras & resolve live glossary
    words = re.findall(r"\b[a-zA-Z]{7,16}\b", " ".join(en_paras))
    uniq_w = []
    seen_w = set()
    for w in words:
        wl = w.lower()
        if wl not in seen_w and wl not in ("however", "because", "through", "between", "against", "without", "another", "century"):
            seen_w.add(wl)
            uniq_w.append(wl)
        if len(uniq_w) >= 5:
            break

    wm_cards = run_parallel_daemon(_lookup_dict_word, uniq_w, max_workers=4, max_wait_sec=9.0)
    word_meanings = {k: v for pair in wm_cards if pair for (k, v) in [pair]}

    candidate = {
        "titleEn": topic,
        "titleHi": hi_title,
        "titleHinglish": devanagari_to_hinglish(hi_title) if re.search(r"[\u0900-\u097F]", hi_title) else topic,
        "storyEn": en_paras,
        "storyHi": hi_paras,
        "storyHinglish": hing_paras,
        "audioHi": audio_hi,
        "lifeMoral": f"Study {ch_ref} ({sh_ref}) carefully to apply calm discipline, clarity and ethical judgment in daily life.",
        "examFocus": f"Important Indian Heritage & Ethics reference from {book_label} — {ch_ref} ({sh_ref}): {topic}.",
        "wordMeanings": word_meanings,
    }
    return validate_part_record(candidate, book_id, pno, ch_ref, sh_ref)


def enforce_book_size_guard(book_doc, max_bytes=MAX_FILE_BYTES):
    raw = json.dumps(book_doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(raw) <= max_bytes:
        return book_doc
    for p in (book_doc.get("parts") or []):
        if isinstance(p, dict) and len(p.get("audioHi", "")) > 900:
            p["audioHi"] = p["audioHi"][:900]
    raw = json.dumps(book_doc, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    if len(raw) <= max_bytes:
        return book_doc
    for p in (book_doc.get("parts") or []):
        if isinstance(p, dict):
            for k in ("storyEn", "storyHi", "storyHinglish"):
                if isinstance(p.get(k), list) and len(p[k]) > 3:
                    p[k] = p[k][:3]
    return book_doc


# ==============================================================================
# LAYER 5: RESUMABLE ORCHESTRATOR & SAFE ADMIN TELEMETRY STAMP
# ==============================================================================
def build_book_resumable(book_id, remaining_budget):
    filename, book_label = BOOK_FILE_MAP[book_id]
    syllabus = CANONICAL_50[book_id]

    existing = load_json_safely(filename, {})
    if isinstance(existing, dict) and existing.get("syllabusVersion") != SYLLABUS_VERSION and existing.get("parts"):
        log_step(f"🔄 {book_label}: Upgrading old partial 100-part draft to clean complete 50-lesson syllabus ({SYLLABUS_VERSION})...")
        existing = {}
    parts_map = {}
    for raw_p in (existing.get("parts") or []):
        if not isinstance(raw_p, dict):
            continue
        pno = int(raw_p.get("partNo") or 0)
        if 1 <= pno <= 50:
            ch_ref, sh_ref, _, _ = syllabus[pno - 1]
            valid = validate_part_record(raw_p, book_id, pno, ch_ref, sh_ref)
            if valid:
                parts_map[pno] = valid

    missing_specs = []
    for idx, (ch_ref, sh_ref, topic, wiki_t) in enumerate(syllabus, 1):
        if idx not in parts_map:
            missing_specs.append((idx, ch_ref, sh_ref, topic, wiki_t))

    if not missing_specs:
        log_step(f"✅ {book_label} ({filename}): Already 50/50 complete verified lessons!")
        return 0, len(parts_map)

    to_process = missing_specs[:remaining_budget]
    log_step(f"📚 {book_label}: {len(parts_map)}/50 saved | Building {len(to_process)} pending parts this run...")

    added_here = 0
    for start in range(0, len(to_process), BATCH_SIZE):
        if elapsed_sec() >= SOFT_TIME_LIMIT_SEC:
            log_step(f"⏱️ Soft time guard ({int(SOFT_TIME_LIMIT_SEC)}s) reached — saving checkpoint so GitHub Actions commits cleanly!")
            break
        chunk = to_process[start:start + BATCH_SIZE]
        batch_out = {}

        # Option A: Grounded Gemini Batch
        if GEMINI_API_KEY and not _GEMINI_OPEN:
            batch_out = generate_batch_option_a(book_id, book_label, chunk)

        # Option B: Live Wikipedia + Parallel GTX + Dictionary fallback for any ungenerated items
        for spec in chunk:
            pno = spec[0]
            if pno not in batch_out:
                opt_b_part = generate_single_option_b(book_id, book_label, spec)
                if opt_b_part:
                    batch_out[pno] = opt_b_part

        if batch_out:
            for pno, rec in batch_out.items():
                parts_map[pno] = rec
                added_here += 1

            ordered_parts = [parts_map[k] for k in sorted(parts_map.keys())]
            book_doc = {
                "portalBrand": PORTAL_BRAND_NAME,
                "bookId": book_id,
                "bookName": book_label,
                "totalParts": 50,
                "syllabusVersion": SYLLABUS_VERSION,
                "verifiedCount": len(ordered_parts),
                "updatedAt": now_ist_str(),
                "parts": ordered_parts,
            }
            book_doc = enforce_book_size_guard(book_doc, MAX_FILE_BYTES)
            size_bytes = atomic_write_json(filename, book_doc, compact=True)
            log_step(
                f"  -> Saved {filename}: {len(ordered_parts)}/50 lessons "
                f"(+{len(batch_out)} this batch, {round(size_bytes / 1024.0, 1)} KB)"
            )
        else:
            log_step(f"  ⚠️ Batch {start // BATCH_SIZE + 1} deferred (external APIs busy) — will resume next run.")

    return added_here, len(parts_map)


def stamp_library_telemetry(counts_map):
    existing = load_json_safely(ADMIN_BOXES_FILE, {})
    if not isinstance(existing, dict):
        existing = {}
    existing["mkb_library_sync_ist"] = now_ist_str()
    existing["mkb_library_counts"] = counts_map
    atomic_write_json(ADMIN_BOXES_FILE, existing, compact=False)


def main():
    key_state = f"SET (len={len(GEMINI_API_KEY)})" if GEMINI_API_KEY else "MISSING (will use Option B)"
    log_step(
        f"🚀 [{PORTAL_BRAND_NAME}] Authentic 400-Part Study Library Builder v2.3 (50x4=200 Complete • AQ+AIza Auth) Start | "
        f"Target={TARGET_BOOK_ENV} | Budget={MAX_PARTS_PER_RUN} parts/run | GEMINI_API_KEY={key_state}"
    )

    if TARGET_BOOK_ENV in BOOK_FILE_MAP:
        book_order = [TARGET_BOOK_ENV]
    else:
        book_order = ["ramayana", "mahabharata", "gita", "vedas"]

    budget_left = MAX_PARTS_PER_RUN
    total_added = 0
    counts = {}

    for bid in book_order:
        if budget_left <= 0 or elapsed_sec() >= SOFT_TIME_LIMIT_SEC:
            fn, _ = BOOK_FILE_MAP[bid]
            doc = load_json_safely(fn, {})
            counts[bid] = len(doc.get("parts") or []) if isinstance(doc, dict) else 0
            continue
        added, total_now = build_book_resumable(bid, budget_left)
        total_added += added
        budget_left = max(0, budget_left - added)
        counts[bid] = total_now

    for bid, (fn, _) in BOOK_FILE_MAP.items():
        if bid not in counts:
            doc = load_json_safely(fn, {})
            counts[bid] = len(doc.get("parts") or []) if isinstance(doc, dict) else 0

    try:
        stamp_library_telemetry(counts)
    except Exception as exc:
        log_step(f"⚠️ Telemetry stamp warning: {exc}")

    grand_total = sum(counts.values())
    selected_incomplete = any(counts.get(b, 0) < 50 for b in book_order)
    log_step(
        f"📊 Library Sync Summary | +{total_added} new verified parts | "
        f"Progress: {grand_total}/200 ({counts}) | Option A Calls={_GEMINI_CALLS} | "
        f"Option A Breaker={'OPEN' if _GEMINI_OPEN else 'OK'} | GTX Breaker={'OPEN' if _GTX_OPEN else 'OK'}"
    )

    sys.stdout.flush()
    sys.stderr.flush()
    if total_added == 0 and selected_incomplete:
        log_step("❌ ZERO new parts were generated while target books are still incomplete — failing non-silently so you can inspect the exact error above.")
        os._exit(1)
    os._exit(0)


if __name__ == "__main__":
    main()
# ==================== END OF GRANTHA_BUILDER_BOT.PY ====================
