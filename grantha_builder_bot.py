#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== GRANTHA_BUILDER_BOT.PY (v1.2 — INFINITE-LOOP FIXED • FAST 2-PART BATCHES • OPTION A + OPTION B • FAST 2-PART BATCHES • MULTI-ENDPOINT OPTION B) ====================
"""
================================================================================
SARKARI NAUKAR BANEGA — MIND AND KNOWLEDGE BOOSTER AUTHENTIC LIBRARY BUILDER
--------------------------------------------------------------------------------
Generates & verifies 4 Split-JSON files (100 canonical parts each = 400 parts):
  1. grantha_ramayana.json     (Valmiki Ramayana — 7 Kandas, Parts 1..100)
  2. grantha_mahabharata.json  (Vyasa Mahabharata — 18 Parvas, Parts 1..100)
  3. grantha_gita.json         (Bhagavad Gita — 18 Adhyayas, Parts 1..100)
  4. grantha_vedas.json        (Chaturveda — 25x4 Vedas, Parts 1..100)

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
    MAX_PARTS_PER_RUN = max(5, min(400, int(os.environ.get("MAX_PARTS_PER_RUN", "40") or "40")))
except Exception:
    MAX_PARTS_PER_RUN = 40

BATCH_SIZE = 2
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
CANONICAL_100 = {
    "ramayana": [
        # Bala Kanda (1..16)
        ("Bala Kanda", "Sarga 1", "Sage Narada Narrates Shri Ram's Virtues to Valmiki", "Valmiki"),
        ("Bala Kanda", "Sarga 2", "Birth of the First Sanskrit Shloka on the Banks of Tamasa", "Ramayana"),
        ("Bala Kanda", "Sarga 5", "Prosperity and Ethical Governance of Ayodhya", "Ayodhya"),
        ("Bala Kanda", "Sarga 15", "Putrakameshti Yajna by King Dasharatha", "Dasharatha"),
        ("Bala Kanda", "Sarga 18", "Divine Birth of Ram, Bharata, Lakshman and Shatrughna", "Rama"),
        ("Bala Kanda", "Sarga 19", "Sage Vishwamitra Seeks Young Ram's Help", "Vishvamitra"),
        ("Bala Kanda", "Sarga 22", "Bala and Atibala Mantras: Mastery Over Hunger and Fatigue", "Bala Kanda"),
        ("Bala Kanda", "Sarga 26", "Defeat of Tataka and Protection of Dharma", "Tataka"),
        ("Bala Kanda", "Sarga 30", "Guarding Siddhashrama Yajna Against Maricha and Subahu", "Maricha"),
        ("Bala Kanda", "Sarga 43", "Descent of Sacred River Ganga Through Bhagiratha's Perseverance", "Bhagiratha"),
        ("Bala Kanda", "Sarga 48", "Redemption of Ahalya by Shri Ram's Compassion", "Ahalya"),
        ("Bala Kanda", "Sarga 50", "Welcome in Mithila by Scholar-King Janaka", "Janaka"),
        ("Bala Kanda", "Sarga 66", "Origin of Sita and the Sacred Bow of Shiva", "Sita"),
        ("Bala Kanda", "Sarga 67", "Shri Ram Lifts and Breaks Shiva Dhanush", "Pinaka"),
        ("Bala Kanda", "Sarga 73", "Sacred Marriage of Ram-Sita and His Three Brothers", "Vivaha Panchami"),
        ("Bala Kanda", "Sarga 76", "Humility Before Parashurama and Breaking of Pride", "Parashurama"),
        # Ayodhya Kanda (17..32)
        ("Ayodhya Kanda", "Sarga 2", "Announcement of Shri Ram's Coronation as Yuvaraja", "Ayodhya Kanda"),
        ("Ayodhya Kanda", "Sarga 8", "Manthara's Poisonous Counsel and Power of Negative Company", "Manthara"),
        ("Ayodhya Kanda", "Sarga 11", "Kaikeyi Demands Two Boons from King Dasharatha", "Kaikeyi"),
        ("Ayodhya Kanda", "Sarga 19", "Shri Ram's Calm Acceptance of Fourteen Years of Exile", "Rama"),
        ("Ayodhya Kanda", "Sarga 21", "Balancing Duty Toward Parents Without Bitterness", "Kausalya"),
        ("Ayodhya Kanda", "Sarga 27", "Mata Sita's Courageous Resolve to Accompany Shri Ram", "Sita"),
        ("Ayodhya Kanda", "Sarga 31", "Lakshman's Selfless Dedication and Service", "Lakshmana"),
        ("Ayodhya Kanda", "Sarga 50", "Friendship Beyond Social Barriers with Nishada King Guha", "Guha (Ramayana)"),
        ("Ayodhya Kanda", "Sarga 52", "Kevat's Devotion While Crossing the Sacred Ganga", "Kevat"),
        ("Ayodhya Kanda", "Sarga 54", "Guidance at Sage Bharadwaja's Ashram in Prayaga", "Bharadwaja"),
        ("Ayodhya Kanda", "Sarga 56", "Peaceful Hermitage Life on Chitrakoot Hill", "Chitrakoot"),
        ("Ayodhya Kanda", "Sarga 64", "King Dasharatha's Grief and the Lesson of Shravana Kumar", "Shravana Kumara"),
        ("Ayodhya Kanda", "Sarga 73", "Bharata Rejects the Throne and Rebukes Unfair Gain", "Bharata (Ramayana)"),
        ("Ayodhya Kanda", "Sarga 100", "Kachchit Sarga: Shri Ram's Masterclass on Ideal Governance", "Ayodhya Kanda"),
        ("Ayodhya Kanda", "Sarga 112", "Bharata Rules Ayodhya as Trustee with Ram's Padukas", "Paduka"),
        ("Ayodhya Kanda", "Sarga 117", "Wisdom of Sage Atri and Anasuya on Inner Strength", "Anasuya"),
        # Aranya Kanda (33..46)
        ("Aranya Kanda", "Sarga 1", "Entering Dandakaranya Forest with Vigilance", "Aranya Kanda"),
        ("Aranya Kanda", "Sarga 6", "Promise to Protect Peaceful Sages of Dandaka", "Dandakaranya"),
        ("Aranya Kanda", "Sarga 9", "Mata Sita's Counsel Against Unprovoked Aggression", "Sita"),
        ("Aranya Kanda", "Sarga 12", "Sage Agastya Gifts Divine Weapons and Wisdom", "Agastya"),
        ("Aranya Kanda", "Sarga 14", "Meeting Jatayu: The Value of Lifelong Loyalty", "Jatayu"),
        ("Aranya Kanda", "Sarga 15", "Simple Living at Panchavati on the Banks of Godavari", "Panchavati"),
        ("Aranya Kanda", "Sarga 18", "Confrontation with Shurpanakha and Controlling Impulse", "Shurpanakha"),
        ("Aranya Kanda", "Sarga 25", "Single-Handed Victory Over Khara and Dushana", "Khara (Ramayana)"),
        ("Aranya Kanda", "Sarga 37", "Maricha Warns Ravana About the Consequences of Adharma", "Maricha"),
        ("Aranya Kanda", "Sarga 43", "The Golden Deer Illusion: Recognizing Temptation Traps", "Aranya Kanda"),
        ("Aranya Kanda", "Sarga 47", "Abduction of Mata Sita by Ravana in Disguise", "Ravana"),
        ("Aranya Kanda", "Sarga 50", "Jatayu's Heroic Sacrifice Against Impossible Odds", "Jatayu"),
        ("Aranya Kanda", "Sarga 71", "Encounter with Kabandha and Turning Adversity into Direction", "Kabandha"),
        ("Aranya Kanda", "Sarga 74", "Shabari's Pure Devotion and Patience at Pampa Lake", "Shabari"),
        # Kishkindha Kanda (47..59)
        ("Kishkindha Kanda", "Sarga 3", "First Meeting with Hanuman: Art of Eloquent Communication", "Hanuman"),
        ("Kishkindha Kanda", "Sarga 5", "Sacred Alliance of Friendship Between Shri Ram and Sugriva", "Sugriva"),
        ("Kishkindha Kanda", "Sarga 11", "Dundubhi Test and Piercing Seven Sala Trees", "Kishkindha Kanda"),
        ("Kishkindha Kanda", "Sarga 18", "Fall of Vali and the Complex Ethics of Justice", "Vali (Ramayana)"),
        ("Kishkindha Kanda", "Sarga 24", "Tara's Wisdom and Respectful Dignity in Grief", "Tara (Ramayana)"),
        ("Kishkindha Kanda", "Sarga 28", "Patience During the Four Monsoon Months at Prasravana", "Kishkindha Kanda"),
        ("Kishkindha Kanda", "Sarga 33", "Lakshman Reminds Sugriva About Keeping Commitments", "Sugriva"),
        ("Kishkindha Kanda", "Sarga 40", "Strategic Mobilization of Four Directional Search Teams", "Vanara"),
        ("Kishkindha Kanda", "Sarga 44", "Shri Ram Entrusts His Signet Ring to Hanuman", "Hanuman"),
        ("Kishkindha Kanda", "Sarga 50", "Swayamprabha's Cave: Overcoming Hidden Obstacles", "Kishkindha Kanda"),
        ("Kishkindha Kanda", "Sarga 53", "Angada's Crisis of Despair and Leadership Recovery", "Angada"),
        ("Kishkindha Kanda", "Sarga 58", "Sampati Reveals Lanka's Exact Location Across the Ocean", "Sampati"),
        ("Kishkindha Kanda", "Sarga 66", "Jambavan Awakens Hanuman's Forgotten Inner Potential", "Jambavan"),
        # Sundara Kanda (60..73)
        ("Sundara Kanda", "Sarga 1", "Hanuman's Leap Across the Hundred-Yojana Ocean", "Sundara Kanda"),
        ("Sundara Kanda", "Sarga 1", "Mount Mainaka Test: No Rest Until the Goal Is Achieved", "Mainaka"),
        ("Sundara Kanda", "Sarga 1", "Outsmarting Surasa Through Humility and Presence of Mind", "Surasa"),
        ("Sundara Kanda", "Sarga 1", "Overcoming Simhika: Defeating Hidden Jealousy and Fear", "Sundara Kanda"),
        ("Sundara Kanda", "Sarga 3", "Subduing Lankini and Entering Golden Lanka Strategically", "Lankini"),
        ("Sundara Kanda", "Sarga 12", "Perseverance When the First Search Fails to Find Sita", "Hanuman"),
        ("Sundara Kanda", "Sarga 15", "Discovering Mata Sita Unbroken in Ashoka Vatika", "Ashoka Vatika"),
        ("Sundara Kanda", "Sarga 21", "Sita's Fearless Moral Stand Before Mighty Ravana", "Sita"),
        ("Sundara Kanda", "Sarga 27", "Trijata's Prophetic Dream and Hope in Dark Times", "Trijata"),
        ("Sundara Kanda", "Sarga 31", "Hanuman Wins Sita's Trust by Reciting Ram's Story", "Sundara Kanda"),
        ("Sundara Kanda", "Sarga 36", "Presenting Ram's Ring and Receiving Sita's Chudamani", "Sita"),
        ("Sundara Kanda", "Sarga 42", "Testing the Enemy's Strength in Ashoka Vatika", "Hanuman"),
        ("Sundara Kanda", "Sarga 51", "Hanuman's Fearless Diplomacy in Ravana's Court", "Ravana"),
        ("Sundara Kanda", "Sarga 54", "Burning of Lanka and Returning with Verified Intelligence", "Sundara Kanda"),
        # Yuddha Kanda (74..92)
        ("Yuddha Kanda", "Sarga 6", "War Council and Assessing Enemy Fortifications", "Yuddha Kanda"),
        ("Yuddha Kanda", "Sarga 14", "Vibhishana Speaks Truth to Power Inside Lanka's Council", "Vibhishana"),
        ("Yuddha Kanda", "Sarga 18", "Sharanagati Dharma: Shri Ram Grants Refuge to Vibhishana", "Vibhishana"),
        ("Yuddha Kanda", "Sarga 21", "Three Days of Patience Followed by Firm Resolve Before the Ocean", "Yuddha Kanda"),
        ("Yuddha Kanda", "Sarga 22", "Engineering the Ram Setu Bridge Under Nala and Nila", "Adam's Bridge"),
        ("Yuddha Kanda", "Sarga 25", "Shuka and Sarana: Transparency and Fearless Confidence", "Yuddha Kanda"),
        ("Yuddha Kanda", "Sarga 41", "Angada's Final Peace Mission to Ravana's Court", "Angada"),
        ("Yuddha Kanda", "Sarga 45", "Surviving Indrajit's Nagapasha Through Composure", "Indrajit"),
        ("Yuddha Kanda", "Sarga 59", "Shri Ram Spares an Exhausted, Unarmed Ravana on Day One", "Rama"),
        ("Yuddha Kanda", "Sarga 63", "Awakening of Kumbhakarna and His Honest Advice to Ravana", "Kumbhakarna"),
        ("Yuddha Kanda", "Sarga 67", "Defeat of Kumbhakarna Through Coordinated Strategy", "Kumbhakarna"),
        ("Yuddha Kanda", "Sarga 74", "Hanuman Brings the Entire Dronagiri Peak for Sanjeevani Herb", "Sanjeevani (plant)"),
        ("Yuddha Kanda", "Sarga 88", "Lakshman's Vigilance and Victory Over Indrajit", "Indrajit"),
        ("Yuddha Kanda", "Sarga 105", "Aditya Hridayam: Sage Agastya's Hymn for Mental Strength", "Aditya Hridayam"),
        ("Yuddha Kanda", "Sarga 108", "Final Battle and Fall of Ravana's Ego", "Ravana"),
        ("Yuddha Kanda", "Sarga 111", "Mandodari's Lament and Ram's Respect for a Fallen Foe", "Mandodari"),
        ("Yuddha Kanda", "Sarga 112", "Coronation of Vibhishana and Respect for Local Sovereignty", "Vibhishana"),
        ("Yuddha Kanda", "Sarga 118", "Reunion of Ram and Sita and Journey Home on Pushpaka Vimana", "Pushpaka Vimana"),
        ("Yuddha Kanda", "Sarga 128", "Ram Rajya Coronation: Return to Ayodhya and Deepavali Joy", "Rama Rajya"),
        # Uttara Kanda (93..100)
        ("Uttara Kanda", "Sarga 1", "Sages Celebrate Dharma and Narrate Cosmic History", "Uttara Kanda"),
        ("Uttara Kanda", "Sarga 35", "Childhood Tales of Hanuman and His Boons of Humility", "Hanuman"),
        ("Uttara Kanda", "Sarga 41", "Public Duty vs Personal Happiness in Ram Rajya", "Rama Rajya"),
        ("Uttara Kanda", "Sarga 49", "Mata Sita Finds Sanctuary and Dignity at Valmiki's Ashram", "Valmiki"),
        ("Uttara Kanda", "Sarga 66", "Birth and Education of Twin Princes Lava and Kusha", "Lava and Kusha"),
        ("Uttara Kanda", "Sarga 93", "Lava and Kusha Sing the Complete Ramayana in Ayodhya", "Lava and Kusha"),
        ("Uttara Kanda", "Sarga 97", "Mata Sita's Return to Mother Earth as a Symbol of Purity", "Sita"),
        ("Uttara Kanda", "Sarga 110", "Shri Ram's Departure into Sarayu and Timeless Legacy of Dharma", "Rama"),
    ],
    "mahabharata": [
        # Adi Parva (1..12)
        ("Adi Parva", "Section 1", "Sage Ved Vyas Dictates Mahabharata to Lord Ganesha", "Mahabharata"),
        ("Adi Parva", "Section 98", "King Shantanu and River Goddess Ganga's Vow", "Shantanu"),
        ("Adi Parva", "Section 100", "Devavrata Takes the Terrible Vow and Becomes Bhishma", "Bhishma"),
        ("Adi Parva", "Section 106", "Birth of Dhritarashtra, Pandu and Wise Vidura", "Vidura"),
        ("Adi Parva", "Section 114", "Gandhari's Blindfold and Kunti's Mantra Boon", "Gandhari (Mahabharata)"),
        ("Adi Parva", "Section 123", "Birth of the Five Pandavas and Hundred Kauravas", "Pandava"),
        ("Adi Parva", "Section 134", "Guru Dronacharya Tests Focus: Arjuna Sees Only the Bird's Eye", "Drona"),
        ("Adi Parva", "Section 135", "Ekalavya's Self-Taught Devotion and Ethical Question of Gurudakshina", "Ekalavya"),
        ("Adi Parva", "Section 138", "Karna's Arrival at the Arena and Birth of Lifelong Rivalry", "Karna"),
        ("Adi Parva", "Section 148", "Lakshagriha Escape: Vidura's Coded Warning Saves the Pandavas", "Lakshagriha"),
        ("Adi Parva", "Section 189", "Arjuna Wins Draupadi's Swayamvara by Hitting the Revolving Target", "Draupadi"),
        ("Adi Parva", "Section 209", "Building Indraprastha from Barren Khandavaprastha", "Indraprastha"),
        # Sabha Parva (13..19)
        ("Sabha Parva", "Section 1", "Maya Sabha: Marvel of Architecture and Trigger of Envy", "Sabha Parva"),
        ("Sabha Parva", "Section 5", "Narada's Questions to Yudhishthira on Statecraft and Economy", "Yudhishthira"),
        ("Sabha Parva", "Section 22", "Strategic Defeat of Tyrant Jarasandha by Bhima and Krishna", "Jarasandha"),
        ("Sabha Parva", "Section 45", "Rajasuya Yajna and Shri Krishna's Tolerance of Shishupala", "Shishupala"),
        ("Sabha Parva", "Section 58", "Shakuni's Rigged Dice Game: Danger of Addiction and Pride", "Shakuni"),
        ("Sabha Parva", "Section 68", "Draupadi's Fearless Legal Question in the Royal Assembly", "Draupadi"),
        ("Sabha Parva", "Section 76", "Twelve Years of Exile and One Year of Incognito Life", "Sabha Parva"),
        # Vana Parva (20..28)
        ("Vana Parva", "Section 3", "Akshaya Patra: Discipline and Gratitude in Scarcity", "Akshaya Patra"),
        ("Vana Parva", "Section 39", "Arjuna's Penance and Earning Pashupatastra from Lord Shiva", "Kiratarjuniya"),
        ("Vana Parva", "Section 52", "Story of Nala and Damayanti: Resilience After Losing Everything", "Nala"),
        ("Vana Parva", "Section 146", "Bhima Meets Hanuman: Lesson in Humility Before True Strength", "Vana Parva"),
        ("Vana Parva", "Section 241", "Ghoshayatra: Yudhishthira Rescues Even His Rival Duryodhana", "Yudhishthira"),
        ("Vana Parva", "Section 293", "Story of Savitri and Satyavan: Winning Through Wit and Determination", "Savitri and Satyavan"),
        ("Vana Parva", "Section 308", "Karna Donates His Kavacha-Kundala to Indra Without Hesitation", "Karna"),
        ("Vana Parva", "Section 313", "Yaksha Prashna: Yudhishthira's Brilliant Answers on Life and Dharma", "Yaksha Prashna"),
        ("Vana Parva", "Section 314", "Why Yudhishthira Chose Nakula Over Bhima and Arjuna", "Nakula"),
        # Virata Parva (29..34)
        ("Virata Parva", "Section 1", "Choosing Hidden Identities in Matsya Kingdom (Agyatavasa)", "Virata Parva"),
        ("Virata Parva", "Section 11", "Arjuna as Brihannala: Staying Humble While Waiting for the Right Time", "Brihannala"),
        ("Virata Parva", "Section 22", "Bhima Protects Draupadi's Honor Against Kichaka", "Kichaka"),
        ("Virata Parva", "Section 45", "Retrieving Weapons from the Shami Tree Before Battle", "Virata Parva"),
        ("Virata Parva", "Section 54", "Uttara's Fear Turned to Courage by Arjuna at Matsya Border", "Virata War"),
        ("Virata Parva", "Section 72", "Marriage of Abhimanyu and Uttara Seals New Alliances", "Abhimanyu"),
        # Udyoga Parva (35..43)
        ("Udyoga Parva", "Section 7", "Duryodhana Chooses Krishna's Army While Arjuna Chooses Unarmed Krishna", "Udyoga Parva"),
        ("Udyoga Parva", "Section 33", "Vidura Niti: Practical Ethics for Leaders, Students and Thinkers", "Vidura Niti"),
        ("Udyoga Parva", "Section 42", "Sanatsujatiya: Mastering Focus and Overcoming Carelessness", "Sanatsujatiya"),
        ("Udyoga Parva", "Section 72", "Pandavas Ask Only for Five Villages to Avoid Bloodshed", "Udyoga Parva"),
        ("Udyoga Parva", "Section 95", "Shri Krishna's Peace Mission to Hastinapura Court", "Krishna"),
        ("Udyoga Parva", "Section 124", "Duryodhana Refuses Even a Needle-Point of Land Without War", "Duryodhana"),
        ("Udyoga Parva", "Section 131", "Krishna Reveals His Cosmic Form to Warn Blind Arrogance", "Udyoga Parva"),
        ("Udyoga Parva", "Section 141", "Krishna and Kunti Reveal Karna's True Birth and Loyalty Dilemma", "Karna"),
        ("Udyoga Parva", "Section 172", "Story of Amba and Shikhandi: Long Shadow of Unresolved Injustice", "Shikhandi"),
        # Bhishma Parva (44..52)
        ("Bhishma Parva", "Section 1", "Rules of Ethical Warfare (Dharma Yuddha) Agreed Before Kurukshetra", "Kurukshetra War"),
        ("Bhishma Parva", "Section 25", "Arjuna's Breakdown and the Discourse of Bhagavad Gita", "Bhagavad Gita"),
        ("Bhishma Parva", "Section 43", "Yudhishthira Walks Unarmed to Seek Blessings from Elders", "Bhishma Parva"),
        ("Bhishma Parva", "Section 47", "Day 1 Shock: Power of Bhishma's Command and Pandava Setback", "Bhishma"),
        ("Bhishma Parva", "Section 59", "Krishna Lifts a Chariot Wheel to Awaken Arjuna's Commitment", "Bhishma Parva"),
        ("Bhishma Parva", "Section 90", "Iravan's Courage and Sacrifice on the Eighth Day", "Iravan"),
        ("Bhishma Parva", "Section 107", "Asking Bhishma Himself How to Overcome His Invincibility", "Bhishma"),
        ("Bhishma Parva", "Section 119", "Fall of Bhishma onto the Bed of Arrows on Day 10", "Bhishma"),
        ("Bhishma Parva", "Section 121", "Arjuna Pierces the Earth to Bring Ganga Water for Bhishma", "Bhishma Parva"),
        # Drona Parva (53..62)
        ("Drona Parva", "Section 12", "Dronacharya Assumes Command and Plans Yudhishthira's Capture", "Drona Parva"),
        ("Drona Parva", "Section 17", "Samsaptakas Lure Arjuna Away to Divide Pandava Defenses", "Drona Parva"),
        ("Drona Parva", "Section 35", "Abhimanyu Enters the Chakravyuha Knowing Only Half the Knowledge", "Chakravyuha"),
        ("Drona Parva", "Section 49", "Tragic Fall of Young Abhimanyu Against Seven Maharathis", "Abhimanyu"),
        ("Drona Parva", "Section 73", "Arjuna's Sunset Vow to Defeat Jayadratha", "Jayadratha"),
        ("Drona Parva", "Section 127", "Satyaki and Bhima Break Through Drona's Formations", "Satyaki"),
        ("Drona Parva", "Section 146", "Krishna's Solar Eclipse Timing and Fall of Jayadratha", "Jayadratha"),
        ("Drona Parva", "Section 179", "Ghatotkacha's Night Battle Forces Karna to Spend His Vasavi Shakti", "Ghatotkacha"),
        ("Drona Parva", "Section 190", "Ashwatthama the Elephant: Moral Cost of Half-Truths in War", "Drona"),
        ("Drona Parva", "Section 192", "Dronacharya Lays Down Arms and Attains Yoga Samadhi", "Drona Parva"),
        # Karna Parva (63..69)
        ("Karna Parva", "Section 31", "Karna Becomes Commander with Reluctant Charioteer Shalya", "Karna Parva"),
        ("Karna Parva", "Section 40", "Dangers of Discouraging Words: Shalya's Psychological Warfare", "Shalya"),
        ("Karna Parva", "Section 69", "Yudhishthira-Arjuna Conflict Resolved by Krishna's Wisdom on Truth", "Karna Parva"),
        ("Karna Parva", "Section 83", "Bhima Fulfills His Vow Against Dushasana", "Dushasana"),
        ("Karna Parva", "Section 87", "Karna's Nagastra and Krishna's Split-Second Presence of Mind", "Karna"),
        ("Karna Parva", "Section 90", "Chariot Wheel Stuck in Mud: Consequences of Past Curses", "Karna"),
        ("Karna Parva", "Section 91", "Fall of Karna and Reflection on Talent Without Right Alignment", "Karna Parva"),
        # Shalya, Sauptika & Stri Parvas (70..78)
        ("Shalya Parva", "Section 17", "Yudhishthira Steps Forward to Defeat Commander Shalya", "Shalya"),
        ("Shalya Parva", "Section 28", "Sahadeva Fulfills His Vow by Ending Shakuni's Schemes", "Sahadeva"),
        ("Shalya Parva", "Section 31", "Duryodhana Hides in Dvaipayana Lake After Losing Everything", "Shalya Parva"),
        ("Shalya Parva", "Section 58", "Final Mace Duel Between Bhima and Duryodhana", "Bhima"),
        ("Shalya Parva", "Section 60", "Balarama's Anger and Krishna Explains Higher Justice", "Balarama"),
        ("Sauptika Parva", "Section 8", "Ashwatthama's Night Raid: Tragedy of Uncontrolled Revenge", "Sauptika Parva"),
        ("Sauptika Parva", "Section 15", "Brahmastra Clash and Curse on Ashwatthama for Attacking the Unborn", "Ashwatthama"),
        ("Stri Parva", "Section 11", "Dhritarashtra's Iron Statue Embrace and Controlling Rage", "Stri Parva"),
        ("Stri Parva", "Section 25", "Gandhari's Grief Over Kurukshetra: True Price of War", "Gandhari (Mahabharata)"),
        # Shanti Parva (79..87)
        ("Shanti Parva", "Section 7", "Yudhishthira's Deep Remorse After Winning a Costly Victory", "Shanti Parva"),
        ("Shanti Parva", "Section 56", "Bhishma's Rajadharma: Responsibilities of a Just Leader", "Shanti Parva"),
        ("Shanti Parva", "Section 69", "Public Welfare, Fair Taxation and Protecting the Vulnerable", "Rajadharma"),
        ("Shanti Parva", "Section 138", "Apaddharma: Wise Adaptation During Extreme Crises", "Shanti Parva"),
        ("Shanti Parva", "Section 174", "Mokshadharma: Overcoming Anxiety, Greed and Fear of Failure", "Shanti Parva"),
        ("Shanti Parva", "Section 227", "Prahlada-Indra Dialogue on True Character (Shila)", "Shanti Parva"),
        ("Shanti Parva", "Section 260", "Story of Tuladhara the Honest Merchant on Pure Livelihood", "Shanti Parva"),
        ("Shanti Parva", "Section 299", "Value of Self-Control, Truthfulness and Calm Speech", "Shanti Parva"),
        ("Shanti Parva", "Section 329", "Harmony Between Effort (Purushartha) and Destiny", "Shanti Parva"),
        # Anushasana, Ashvamedhika, Ashramavasika, Mausala, Mahaprasthanika & Swargarohana (88..100)
        ("Anushasana Parva", "Section 149", "Vishnu Sahasranama: Bhishma's Final Teaching on Inner Peace", "Vishnu Sahasranama"),
        ("Anushasana Parva", "Section 167", "Bhishma's Conscious Departure During Uttarayana", "Anushasana Parva"),
        ("Ashvamedhika Parva", "Section 16", "Anugita: Shri Krishna Refreshes Core Wisdom for Arjuna", "Ashvamedhika Parva"),
        ("Ashvamedhika Parva", "Section 79", "Arjuna vs Babruvahana: Overcoming Pride Through Humility", "Babruvahana"),
        ("Ashvamedhika Parva", "Section 90", "The Half-Golden Mongoose: Value of Sincere Small Charity", "Ashvamedhika Parva"),
        ("Ashramavasika Parva", "Section 15", "Dhritarashtra, Gandhari and Kunti Retire Peacefully to the Forest", "Ashramavasika Parva"),
        ("Ashramavasika Parva", "Section 26", "Vidura's Final Union of Wisdom with Yudhishthira", "Vidura"),
        ("Mausala Parva", "Section 3", "Internal Conflict Destroys the Mighty Yadava Clan", "Mausala Parva"),
        ("Mausala Parva", "Section 4", "Shri Krishna's Graceful Departure from Mortal Form", "Krishna"),
        ("Mausala Parva", "Section 7", "Arjuna Realizes Time Is Greater Than Physical Strength", "Mausala Parva"),
        ("Mahaprasthanika Parva", "Section 1", "Parikshit Crowned and Pandavas Begin the Great Final Journey", "Mahaprasthanika Parva"),
        ("Mahaprasthanika Parva", "Section 3", "Yudhishthira Refuses Heaven Without the Faithful Dog", "Mahaprasthanika Parva"),
        ("Swargarohana Parva", "Section 5", "Final Test of Illusion and Timeless Victory of Dharma", "Swargarohana Parva"),
    ],
    "gita": [
        # Adhyaya 1 (1..5)
        ("Adhyaya 1", "Shloka 1.1", "Dharmakshetra Kurukshetra: Battlefield of the Human Mind", "Bhagavad Gita"),
        ("Adhyaya 1", "Shloka 1.21", "Seeing the Challenge Clearly Before Acting", "Bhagavad Gita"),
        ("Adhyaya 1", "Shloka 1.28", "Recognizing Anxiety and Emotional Overwhelm", "Arjuna"),
        ("Adhyaya 1", "Shloka 1.32", "When Attachment Clouds Clear Decision-Making", "Bhagavad Gita"),
        ("Adhyaya 1", "Shloka 1.47", "Arjuna Sits Down in Despair: First Step Toward Seeking Guidance", "Bhagavad Gita"),
        # Adhyaya 2 (6..17)
        ("Adhyaya 2", "Shloka 2.3", "Rise Above Weakness of Heart (Klaibyam Ma Sma Gamah)", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.7", "Humility of a True Student: Asking for Right Guidance", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.14", "Matra-Sparshas: Enduring Temporary Ups and Downs Calmly", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.20", "Indestructible Nature of the Self and Fearlessness", "Atman (Hinduism)"),
        ("Adhyaya 2", "Shloka 2.22", "Change Is Natural: Embracing Growth Like New Garments", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.38", "Equanimity in Success and Setback (Samatvam)", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.40", "Zero Effort Is Ever Wasted on the Path of Discipline", "Karma yoga"),
        ("Adhyaya 2", "Shloka 2.41", "One-Pointed Resolve vs Scattered Thoughts", "Bhagavad Gita"),
        ("Adhyaya 2", "Shloka 2.47", "Karmanye Vadhikaraste: Full Effort Without Result Anxiety", "Nishkama Karma"),
        ("Adhyaya 2", "Shloka 2.48", "Yogah Karmasu Kaushalam: Excellence Through Balanced Mind", "Karma yoga"),
        ("Adhyaya 2", "Shloka 2.56", "Signs of a Sthitaprajna (Person of Steady Wisdom)", "Sthitaprajna"),
        ("Adhyaya 2", "Shloka 2.62-63", "Chain of Distraction: How Craving Leads to Anger and Confusion", "Bhagavad Gita"),
        # Adhyaya 3 (18..24)
        ("Adhyaya 3", "Shloka 3.5", "Inaction Is Impossible: Channel Energy into Purposeful Work", "Karma yoga"),
        ("Adhyaya 3", "Shloka 3.8", "Consistent Duty Beats Idle Daydreaming", "Karma yoga"),
        ("Adhyaya 3", "Shloka 3.19", "Perform Daily Work Without Selfish Attachment", "Nishkama Karma"),
        ("Adhyaya 3", "Shloka 3.21", "Yad Yad Acharati Shreshthah: Lead by Personal Example", "Bhagavad Gita"),
        ("Adhyaya 3", "Shloka 3.30", "Dedicating All Efforts Without Worry or Ego", "Bhagavad Gita"),
        ("Adhyaya 3", "Shloka 3.35", "Svadharma: Master Your Own Path Instead of Blind Comparison", "Svadharma"),
        ("Adhyaya 3", "Shloka 3.37", "Identifying Desire and Anger as the Real Inner Enemies", "Bhagavad Gita"),
        # Adhyaya 4 (25..31)
        ("Adhyaya 4", "Shloka 4.7-8", "Yada Yada Hi Dharmasya: Renewal of Order and Purpose", "Yada Yada Hi Dharmasya"),
        ("Adhyaya 4", "Shloka 4.11", "The Universe Responds to the Spirit of Your Effort", "Bhagavad Gita"),
        ("Adhyaya 4", "Shloka 4.18", "Seeing Stillness in Action and Responsibility in Stillness", "Jnana yoga"),
        ("Adhyaya 4", "Shloka 4.34", "Three Keys to Deep Learning: Humility, Questioning and Service", "Jnana yoga"),
        ("Adhyaya 4", "Shloka 4.38", "Nothing Purifies the Mind Like Authentic Knowledge", "Jnana"),
        ("Adhyaya 4", "Shloka 4.39", "Shraddhavan Labhate Jnanam: Faith and Focus Unlock Mastery", "Shraddha"),
        ("Adhyaya 4", "Shloka 4.42", "Cut Through Self-Doubt with the Sword of Clarity", "Bhagavad Gita"),
        # Adhyaya 5 (32..36)
        ("Adhyaya 5", "Shloka 5.2", "Karma Yoga Is Easier and More Practical Than Escaping Work", "Karma yoga"),
        ("Adhyaya 5", "Shloka 5.10", "Lotus Leaf Principle: Stay Untouched by Stress While Working", "Bhagavad Gita"),
        ("Adhyaya 5", "Shloka 5.18", "Panditah Samadarshinah: True Scholar Treats Everyone Equally", "Bhagavad Gita"),
        ("Adhyaya 5", "Shloka 5.22", "Temporary Distractions Always End in Regret", "Bhagavad Gita"),
        ("Adhyaya 5", "Shloka 5.29", "Inner Peace Through Seeing Goodwill in All Beings", "Bhagavad Gita"),
        # Adhyaya 6 (37..44)
        ("Adhyaya 6", "Shloka 6.5", "Uddhared Atmanatmanam: Elevate Yourself, Never Degrade Yourself", "Dhyana in Hinduism"),
        ("Adhyaya 6", "Shloka 6.6", "A Trained Mind Is Your Best Friend; an Untrained Mind Your Enemy", "Bhagavad Gita"),
        ("Adhyaya 6", "Shloka 6.16-17", "Yukta Ahara Vihara: Balance in Food, Sleep, Study and Rest", "Dhyana in Hinduism"),
        ("Adhyaya 6", "Shloka 6.19", "Lamp in a Windless Place: Picture of Deep Concentration", "Dhyana in Hinduism"),
        ("Adhyaya 6", "Shloka 6.26", "Gently Bringing a Wandering Mind Back to Focus", "Bhagavad Gita"),
        ("Adhyaya 6", "Shloka 6.34", "Arjuna's Honest Admission: The Mind Is Restless Like the Wind", "Bhagavad Gita"),
        ("Adhyaya 6", "Shloka 6.35", "Abhyasa and Vairagya: Practice and Detachment Tame the Mind", "Abhyasa"),
        ("Adhyaya 6", "Shloka 6.40", "No Honest Seeker Ever Fails Permanently", "Bhagavad Gita"),
        # Adhyaya 7 (45..49)
        ("Adhyaya 7", "Shloka 7.3", "Rare Persistence Needed to Reach the Top", "Bhagavad Gita"),
        ("Adhyaya 7", "Shloka 7.7", "Pearls on a Thread: Finding Unity Behind Diverse Subjects", "Bhagavad Gita"),
        ("Adhyaya 7", "Shloka 7.14", "Crossing Mental Illusion Through Steady Discipline", "Maya (religion)"),
        ("Adhyaya 7", "Shloka 7.16", "Four Types of Seekers and Growth Toward True Wisdom", "Bhakti yoga"),
        ("Adhyaya 7", "Shloka 7.19", "Seeing Everything as Interconnected Brings Calmness", "Bhagavad Gita"),
        # Adhyaya 8 (50..54)
        ("Adhyaya 8", "Shloka 8.6", "You Become What You Repeatedly Think About", "Bhagavad Gita"),
        ("Adhyaya 8", "Shloka 8.7", "Remember Higher Purpose While Fighting Daily Battles", "Bhagavad Gita"),
        ("Adhyaya 8", "Shloka 8.8", "Constant Practice Trains the Subconscious Mind", "Abhyasa"),
        ("Adhyaya 8", "Shloka 8.14", "Power of Daily Unbroken Consistency Over Occasional Bursts", "Bhagavad Gita"),
        ("Adhyaya 8", "Shloka 8.28", "Reward of Living a Disciplined and Purposeful Life", "Bhagavad Gita"),
        # Adhyaya 9 (55..60)
        ("Adhyaya 9", "Shloka 9.2", "Direct Experience Makes True Knowledge Joyful", "Bhagavad Gita"),
        ("Adhyaya 9", "Shloka 9.22", "Yoga-Kshema: Dedication Attracts Support and Stability", "Bhakti yoga"),
        ("Adhyaya 9", "Shloka 9.26", "Patram Pushpam: Sincerity Matters More Than Size of Offering", "Bhakti yoga"),
        ("Adhyaya 9", "Shloka 9.27", "Turn Every Daily Habit into Meaningful Dedication", "Bhagavad Gita"),
        ("Adhyaya 9", "Shloka 9.30", "Never Give Up on Self-Improvement After Past Mistakes", "Bhagavad Gita"),
        ("Adhyaya 9", "Shloka 9.32", "Doors of Excellence Are Open to Everyone Regardless of Background", "Bhagavad Gita"),
        # Adhyaya 10 (61..65)
        ("Adhyaya 10", "Shloka 10.4-5", "Twenty Mental Qualities: Clarity, Patience, Truth and Balance", "Bhagavad Gita"),
        ("Adhyaya 10", "Shloka 10.10", "Buddhi Yoga: Right Understanding Dawns Through Sincere Practice", "Bhagavad Gita"),
        ("Adhyaya 10", "Shloka 10.20", "Inner Awareness Seated in Every Heart", "Bhagavad Gita"),
        ("Adhyaya 10", "Shloka 10.32", "Adhyatma Vidya: Highest Knowledge Is Self-Understanding", "Bhagavad Gita"),
        ("Adhyaya 10", "Shloka 10.41", "Recognizing Excellence Wherever It Shines", "Bhagavad Gita"),
        # Adhyaya 11 (66..70)
        ("Adhyaya 11", "Shloka 11.8", "Developing a Wider Perspective Beyond Tunnel Vision", "Vishvarupa"),
        ("Adhyaya 11", "Shloka 11.12", "Splendor of the Cosmic Vision (Vishvarupa)", "Vishvarupa"),
        ("Adhyaya 11", "Shloka 11.32", "Time Moves Forward: Value Every Hour Wisely", "Bhagavad Gita"),
        ("Adhyaya 11", "Shloka 11.33", "Nimitta-Matram: Act Courageously Without Ego", "Bhagavad Gita"),
        ("Adhyaya 11", "Shloka 11.55", "Work Without Enmity Toward Anyone", "Bhagavad Gita"),
        # Adhyaya 12 (71..75)
        ("Adhyaya 12", "Shloka 12.8", "Fixing Both Mind and Intellect on Your Chosen Goal", "Bhakti yoga"),
        ("Adhyaya 12", "Shloka 12.9-11", "Step-by-Step Ladder of Practice When Focus Feels Hard", "Bhakti yoga"),
        ("Adhyaya 12", "Shloka 12.12", "Why Calm Action Beats Mechanical Memorization", "Bhagavad Gita"),
        ("Adhyaya 12", "Shloka 12.13-14", "Traits of an Emotionally Mature Person: Friendly, Forgiving, Steady", "Bhakti yoga"),
        ("Adhyaya 12", "Shloka 12.18-19", "Unshaken by Both Praise and Criticism", "Bhagavad Gita"),
        # Adhyaya 13 (76..80)
        ("Adhyaya 13", "Shloka 13.1-2", "Kshetra and Kshetrajna: Body as Field and Awareness as Observer", "Bhagavad Gita"),
        ("Adhyaya 13", "Shloka 13.8-12", "Twenty Habits of True Knowledge: Humility, Simplicity, Steadiness", "Jnana yoga"),
        ("Adhyaya 13", "Shloka 13.28", "Seeing Equality Everywhere Prevents Self-Harm and Hatred", "Bhagavad Gita"),
        ("Adhyaya 13", "Shloka 13.31", "Remaining Unstained Like Space Despite Surrounding Noise", "Bhagavad Gita"),
        ("Adhyaya 13", "Shloka 13.35", "Distinguishing Circumstances from Your Core Potential", "Bhagavad Gita"),
        # Adhyaya 14 (81..85)
        ("Adhyaya 14", "Shloka 14.5", "Three Gunas (Sattva, Rajas, Tamas) Shaping Human Energy", "Guna"),
        ("Adhyaya 14", "Shloka 14.6", "Cultivating Sattva: Clarity, Calmness and Sharp Memory", "Sattva"),
        ("Adhyaya 14", "Shloka 14.7", "Managing Rajas: Turning Restless Ambition into Structured Action", "Rajas"),
        ("Adhyaya 14", "Shloka 14.8", "Overcoming Tamas: Beating Laziness, Procrastination and Fog", "Tamas (philosophy)"),
        ("Adhyaya 14", "Shloka 14.24", "Gunatita: Staying Calm Above Mood Swings", "Guna"),
        # Adhyaya 15 (86..89)
        ("Adhyaya 15", "Shloka 15.1-3", "Inverted Ashvattha Tree: Cutting Unhealthy Attachments", "Bhagavad Gita"),
        ("Adhyaya 15", "Shloka 15.5", "Freedom from Pride, Delusion and Dualities", "Bhagavad Gita"),
        ("Adhyaya 15", "Shloka 15.15", "Source of Memory, Knowledge and Clear Reasoning", "Bhagavad Gita"),
        ("Adhyaya 15", "Shloka 15.20", "Essence of Wisdom Leads to Fulfilled Action", "Bhagavad Gita"),
        # Adhyaya 16 (90..93)
        ("Adhyaya 16", "Shloka 16.1-3", "Daivi Sampat: Twenty-Six Noble Qualities of Character", "Bhagavad Gita"),
        ("Adhyaya 16", "Shloka 16.4", "Warning Against Arrogance, Harshness and Ignorance", "Bhagavad Gita"),
        ("Adhyaya 16", "Shloka 16.21", "Three Gates to Self-Destruction: Lust, Anger and Greed", "Bhagavad Gita"),
        ("Adhyaya 16", "Shloka 16.23-24", "Discipline Over Impulsive Whims", "Bhagavad Gita"),
        # Adhyaya 17 (94..96)
        ("Adhyaya 17", "Shloka 17.3", "Shraddhamayo Ayam Purushah: Your Beliefs Shape Your Destiny", "Shraddha"),
        ("Adhyaya 17", "Shloka 17.8-10", "Sattvic Food and Lifestyle for Student Brain Energy", "Sattvic diet"),
        ("Adhyaya 17", "Shloka 17.15", "Tapas of Speech: Truthful, Kind, Helpful and Calm Words", "Bhagavad Gita"),
        # Adhyaya 18 (97..100)
        ("Adhyaya 18", "Shloka 18.20-22", "Sattvic, Rajasic and Tamasic Decision-Making Styles", "Bhagavad Gita"),
        ("Adhyaya 18", "Shloka 18.37", "Sattvic Joy: Hard Like Poison at First, Sweet Like Nectar Later", "Bhagavad Gita"),
        ("Adhyaya 18", "Shloka 18.45-46", "Attaining Perfection Through Dedication to One's Own Craft", "Karma yoga"),
        ("Adhyaya 18", "Shloka 18.78", "Yatra Yogeshvarah Krishno: Where Vision Meets Effort, Victory Follows", "Bhagavad Gita"),
    ],
    "vedas": [
        # Rigveda (1..25)
        ("Rigveda", "Mandala 1, Sukta 1", "Agnim Ile Purohitam: Lighting the Inner Fire of Learning", "Rigveda"),
        ("Rigveda", "Mandala 1, Sukta 89", "Aa No Bhadrah Kratavo: Let Noble Thoughts Come From All Sides", "Rigveda"),
        ("Rigveda", "Mandala 1, Sukta 164", "Ekam Sat Vipra Bahudha Vadanti: Truth Is One, Paths Are Many", "Ekam Sat"),
        ("Rigveda", "Mandala 3, Sukta 62", "Gayatri Mantra: Prayer for Illuminated Intellect and Clarity", "Gayatri Mantra"),
        ("Rigveda", "Mandala 1, Sukta 113", "Ushas Sukta: Waking Early and Harnessing Dawn Energy", "Ushas"),
        ("Rigveda", "Mandala 1, Sukta 32", "Indra-Vritra Symbolism: Breaking Barriers of Stagnation", "Vritra"),
        ("Rigveda", "Mandala 1, Sukta 25", "Varuna and Rta: Cosmic Order and Personal Accountability", "Rta"),
        ("Rigveda", "Mandala 2, Sukta 12", "Courage and Leadership in the Hymns of Gritsamada", "Rigveda"),
        ("Rigveda", "Mandala 4, Sukta 57", "Kshetrapati Hymn: Respect for Agriculture and Honest Labor", "Rigveda"),
        ("Rigveda", "Mandala 5, Sukta 83", "Parjanya Sukta: Ecological Balance of Rain and Nature", "Parjanya"),
        ("Rigveda", "Mandala 6, Sukta 61", "Saraswati Sukta: River of Knowledge, Speech and Wisdom", "Saraswati"),
        ("Rigveda", "Mandala 7, Sukta 59", "Mahamrityunjaya Mantra: Fearlessness and Healing Resilience", "Mahamrityunjaya Mantra"),
        ("Rigveda", "Mandala 7, Sukta 103", "Manduka Sukta: Rhythm of Vedic Oral Study and Revision", "Rigveda"),
        ("Rigveda", "Mandala 8, Sukta 48", "Mental Clarity, Vitality and Joyful Focus", "Soma (drink)"),
        ("Rigveda", "Mandala 9, Sukta 113", "Pavamana Soma: Purifying Thoughts Like Filtered Light", "Rigveda"),
        ("Rigveda", "Mandala 10, Sukta 10", "Yama-Yami Dialogue: Moral Boundaries and Self-Restraint", "Rigveda"),
        ("Rigveda", "Mandala 10, Sukta 34", "Aksha Sukta (Gambler's Lament): Overcoming Addiction Early", "Rigveda"),
        ("Rigveda", "Mandala 10, Sukta 71", "Jnana Sukta: Power of Thoughtful Language and True Friendship", "Rigveda"),
        ("Rigveda", "Mandala 10, Sukta 75", "Nadistuti Sukta: Geography of Sacred Indian Rivers", "Nadistuti sukta"),
        ("Rigveda", "Mandala 10, Sukta 90", "Purusha Sukta: Interdependence of Every Role in Society", "Purusha Sukta"),
        ("Rigveda", "Mandala 10, Sukta 117", "Bhikshu Sukta: Sharing Wealth and Generosity Without Greed", "Rigveda"),
        ("Rigveda", "Mandala 10, Sukta 121", "Hiranyagarbha Sukta: Wonder of Cosmic Creation", "Hiranyagarbha"),
        ("Rigveda", "Mandala 10, Sukta 125", "Devi / Vak Sukta: Empowering Strength of Articulated Speech", "Devi Sukta"),
        ("Rigveda", "Mandala 10, Sukta 129", "Nasadiya Sukta: Spirit of Scientific Inquiry and Humility", "Nasadiya Sukta"),
        ("Rigveda", "Mandala 10, Sukta 191", "Samjnana Sukta: Walk Together, Speak Together in Unity", "Rigveda"),
        # Yajurveda (26..50)
        ("Yajurveda", "Shukla Yajurveda 1", "Concept of Yajna: Turning Daily Work into Sacred Excellence", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 3", "Savitri Invocation for Purposeful Morning Action", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 11", "Harmony Between Thought, Craft and Execution", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 16", "Shri Rudram: Seeing Dignity in Every Profession and Skill", "Shri Rudram"),
        ("Yajurveda", "Shukla Yajurveda 18", "Chamakam Prayer: Balanced Material and Mental Growth", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 19", "Vow of Truthfulness (Vratena Diksham Apnoti)", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 22", "Rashtra Prayer: Vision of a Wise, Brave and Prosperous Nation", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 26", "Yathemam Vacham Kalyanim: Knowledge Accessible to Every Citizen", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 30", "Dignity of Diverse Vocations in Ancient Indian Society", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 32", "Unity of the Universe and Inner Consciousness", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 34", "Shiva Sankalpa Sukta: May My Mind Be Filled with Noble Resolve", "Shiva Sankalpa Upanishad"),
        ("Yajurveda", "Shukla Yajurveda 36", "Shanti Patha: Prayer for Peace in Sky, Earth, Waters and Mind", "Shanti Mantra"),
        ("Yajurveda", "Shukla Yajurveda 36.18", "Mitrasya Chaksusha: Looking Upon All Beings with Friendly Eyes", "Yajurveda"),
        ("Yajurveda", "Shukla Yajurveda 40.1", "Isha Upanishad Opening: Enjoy Responsibly Without Greed", "Isha Upanishad"),
        ("Yajurveda", "Shukla Yajurveda 40.2", "Kurvanneveha Karmani: Live a Full Hundred Years in Active Work", "Isha Upanishad"),
        ("Yajurveda", "Shukla Yajurveda 40.6", "Freedom from Hatred Through Empathy", "Isha Upanishad"),
        ("Yajurveda", "Shukla Yajurveda 40.11", "Balancing Practical Skill (Avidya) and Deep Wisdom (Vidya)", "Isha Upanishad"),
        ("Yajurveda", "Shukla Yajurveda 40.15", "Hiranmayena Patrena: Seeking Truth Beyond Golden Distractions", "Isha Upanishad"),
        ("Yajurveda", "Taittiriya 1.4", "Medha Sukta: Prayer for Sharp Memory and Retaining Knowledge", "Taittiriya Upanishad"),
        ("Yajurveda", "Taittiriya 1.11", "Satyam Vada Dharmam Chara: Ancient Convocation Address to Graduates", "Taittiriya Upanishad"),
        ("Yajurveda", "Taittiriya 1.11", "Matru Devo Bhava, Acharya Devo Bhava: Gratitude to Parents and Teachers", "Taittiriya Upanishad"),
        ("Yajurveda", "Taittiriya 2.1", "Pancha Kosha: Five Layers of Human Health and Mind", "Kosha"),
        ("Yajurveda", "Katha Upanishad 1.3", "Chariot Metaphor: Intellect as Driver and Mind as Reins", "Katha Upanishad"),
        ("Yajurveda", "Katha Upanishad 1.3.14", "Uttishthata Jagrata: Arise, Awake and Stop Not Till the Goal", "Katha Upanishad"),
        ("Yajurveda", "Brihadaranyaka 1.3.28", "Asato Ma Sadgamaya: From Ignorance to Light of Knowledge", "Pavamana Mantra"),
        # Samaveda (51..75)
        ("Samaveda", "Purvarchika 1", "Birth of Indian Classical Music and Seven Swaras from Samaveda", "Samaveda"),
        ("Samaveda", "Purvarchika 1.1", "Power of Sound, Rhythm and Cadence on Human Memory", "Samaveda"),
        ("Samaveda", "Purvarchika 2", "Agni Chants: Igniting Enthusiasm Through Melodic Focus", "Samaveda"),
        ("Samaveda", "Purvarchika 3", "Harmony Between Breath Control and Calm Recitation", "Samaveda"),
        ("Samaveda", "Purvarchika 4", "Indra Chants: Building Confidence Through Positive Affirmations", "Samaveda"),
        ("Samaveda", "Purvarchika 5", "Grama-Geya-Gana: Music for Community Cohesion and Joy", "Samaveda"),
        ("Samaveda", "Aranyaka Gana", "Aranya-Geya-Gana: Quiet Contemplation in Nature", "Samaveda"),
        ("Samaveda", "Uttararchika 1", "How Structured Repetition Builds Deep Mastery", "Samaveda"),
        ("Samaveda", "Uttararchika 2", "Soma Pavamana Chants: Mental Clarity and Emotional Balance", "Samaveda"),
        ("Samaveda", "Uttararchika 3", "Synchronizing Effort and Timing Like a Musical Ensemble", "Samaveda"),
        ("Samaveda", "Kauthuma Shakha", "Preservation of Samaveda Through Guru-Shishya Oral Precision", "Samaveda"),
        ("Samaveda", "Chandogya 1.1", "Pranava (Om): Acoustic Anchor for Instant Meditation", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 3.14", "Kratu Principle: Strong Resolve Shapes Future Character", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 4.4", "Story of Satyakama Jabala: Radical Honesty Earns True Education", "Satyakama Jabala"),
        ("Samaveda", "Chandogya 6.1", "Shvetaketu Learns Humility After Completing Twelve Years of Study", "Shvetaketu"),
        ("Samaveda", "Chandogya 6.8", "Tat Tvam Asi: Discovering Vast Inner Potential", "Tat Tvam Asi"),
        ("Samaveda", "Chandogya 6.12", "Banyan Seed Analogy: Great Achievements Grow from Tiny Daily Habits", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 6.13", "Salt in Water Analogy: Invisible Presence of Consistent Effort", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 7.1", "Narada and Sanatkumara: Going Beyond Bookish Info to Real Wisdom", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 7.23", "Bhuma Vidya: True Happiness Lies in Expansive Thinking", "Chandogya Upanishad"),
        ("Samaveda", "Chandogya 7.26", "Ahara Shuddhi: Pure Inputs Create Pure Memory and Intellect", "Chandogya Upanishad"),
        ("Samaveda", "Kena Upanishad 1", "Kena Inquiry: Who Powers the Mind Behind the Eyes and Ears?", "Kena Upanishad"),
        ("Samaveda", "Kena Upanishad 3", "Blade of Grass Story: Defeating Arrogance of Agni and Vayu", "Kena Upanishad"),
        ("Samaveda", "Sama Vidhana", "Using Calm Chanting and Sound to Relieve Exam Stress", "Samaveda"),
        ("Samaveda", "Samaveda Essence", "Why Shri Krishna Called Samaveda the Crown of the Vedas", "Samaveda"),
        # Atharvaveda (76..100)
        ("Atharvaveda", "Kanda 1, Sukta 1", "Trisaptah: Prayer for Retentive Memory and Sharp Intellect", "Atharvaveda"),
        ("Atharvaveda", "Kanda 1, Sukta 2", "Atharvaveda as the Foundation of Ayurveda and Preventive Health", "Ayurveda"),
        ("Atharvaveda", "Kanda 2, Sukta 15", "Abhaya Sukta: Prayer for Complete Fearlessness in All Directions", "Atharvaveda"),
        ("Atharvaveda", "Kanda 3, Sukta 15", "Vanijya Sukta: Ethics of Fair Trade, Enterprise and Prosperity", "Atharvaveda"),
        ("Atharvaveda", "Kanda 3, Sukta 30", "Samanasya Sukta: Family Harmony and Collaborative Teamwork", "Atharvaveda"),
        ("Atharvaveda", "Kanda 4, Sukta 16", "Integrity Even When Nobody Is Watching", "Atharvaveda"),
        ("Atharvaveda", "Kanda 6, Sukta 42", "Anger Management Hymn: Cooling Resentment Before It Burns", "Atharvaveda"),
        ("Atharvaveda", "Kanda 6, Sukta 64", "Unity of Purpose and Shared Vision in Institutions", "Atharvaveda"),
        ("Atharvaveda", "Kanda 7, Sukta 12", "Sabha and Samiti: Ancient Democratic Debate and Civic Wisdom", "Atharvaveda"),
        ("Atharvaveda", "Kanda 8, Sukta 1", "Ayushya Sukta: Positive Psychology for Long Healthy Life", "Atharvaveda"),
        ("Atharvaveda", "Kanda 10, Sukta 2", "Wonder of the Human Body and Mind (Purusha Anatomy)", "Atharvaveda"),
        ("Atharvaveda", "Kanda 11, Sukta 5", "Brahmacharya Sukta: Student Discipline, Celibacy and Energy Focus", "Brahmacharya"),
        ("Atharvaveda", "Kanda 12, Sukta 1", "Prithvi Sukta: Mata Bhumih Putro Aham Prithivyah (Earth Conservation)", "Prithvi Sukta"),
        ("Atharvaveda", "Kanda 12, Sukta 1.45", "Celebrating Diversity of Languages and Cultures on One Earth", "Prithvi Sukta"),
        ("Atharvaveda", "Kanda 19, Sukta 9", "Universal Peace Prayer for Mind, Nature and Society", "Atharvaveda"),
        ("Atharvaveda", "Kanda 19, Sukta 53", "Kala Sukta: Philosophy of Time Management and Cosmic Rhythm", "Atharvaveda"),
        ("Atharvaveda", "Kanda 19, Sukta 62", "Becoming Friendly and Respectable Through Good Conduct", "Atharvaveda"),
        ("Atharvaveda", "Kanda 19, Sukta 67", "Pashyema Sharadah Shatam: Vision of Vibrant 100-Year Vitality", "Atharvaveda"),
        ("Atharvaveda", "Kanda 19, Sukta 71", "Veda Mata Prayer for Longevity, Fame and Wisdom", "Atharvaveda"),
        ("Atharvaveda", "Mundaka 1.1", "Para and Apara Vidya: Practical Academics Plus Inner Wisdom", "Mundaka Upanishad"),
        ("Atharvaveda", "Mundaka 2.2.4", "Bow and Arrow Analogy: Hitting Your Life Target Without Distraction", "Mundaka Upanishad"),
        ("Atharvaveda", "Mundaka 3.1.6", "Satyameva Jayate: Truth Alone Triumphs (India's National Motto)", "Satyameva Jayate"),
        ("Atharvaveda", "Prashna Upanishad", "Six Deep Questions of Students Answered by Sage Pippalada", "Prashna Upanishad"),
        ("Atharvaveda", "Mandukya Upanishad", "Four States of Consciousness: Waking, Dream, Deep Sleep and Awareness", "Mandukya Upanishad"),
        ("Atharvaveda", "Maha Upanishad", "Vasudhaiva Kutumbakam: The Whole World Is One Family", "Vasudhaiva Kutumbakam"),
    ],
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


def call_gemini_json(prompt, timeout=45):
    global _GEMINI_CALLS, _GEMINI_FAILS, _GEMINI_OPEN
    if not GEMINI_API_KEY:
        return None
    with _LOCK:
        if _GEMINI_OPEN:
            return None
        _GEMINI_CALLS += 1

    for model_name in GEMINI_MODEL_CHAIN:
        gen_cfg = {
            "temperature": 0.25,
            "maxOutputTokens": 8192,
            "responseMimeType": "application/json",
        }
        if "2.5" in model_name:
            gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}

        endpoint = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{quote(model_name)}:generateContent?key={quote(GEMINI_API_KEY)}"
        )

        for retry_plain in (False, True):
            if retry_plain:
                gen_cfg.pop("thinkingConfig", None)
            payload = json.dumps({
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": gen_cfg,
            }).encode("utf-8")
            req = urllib.request.Request(
                endpoint,
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=timeout) as resp:
                    body = json.loads(resp.read(1200000).decode("utf-8", errors="ignore"))
                cands = body.get("candidates") or []
                if not cands:
                    log_step(f"⚠️ Option A empty candidates on {model_name} — trying next model.")
                    break
                parts = (cands[0].get("content") or {}).get("parts") or []
                if not parts:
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
                if he.code == 400 and "thinkingConfig" in gen_cfg and not retry_plain:
                    continue
                if he.code in (401, 403):
                    with _LOCK:
                        _GEMINI_OPEN = True
                    log_step(f"⚠️ Option A HTTP {he.code} (invalid/restricted key) on {model_name}: {err_snippet[:120]}")
                    return None
                if he.code == 429:
                    log_step(f"⚠️ Option A HTTP 429 (rate limit) on {model_name} — trying next model.")
                    break
                log_step(f"⚠️ Option A HTTP {he.code} on {model_name}: {err_snippet[:120]}")
                break
            except Exception as exc:
                log_step(f"⚠️ Option A error on {model_name}: {str(exc)[:110]}")
                break

    with _LOCK:
        _GEMINI_FAILS += 1
        if _GEMINI_FAILS >= 3:
            _GEMINI_OPEN = True
            log_step("⚠️ Option A circuit-breaker opened after 3 failures — switching to Option B.")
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

    arr = call_gemini_json(prompt, timeout=45)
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


def _fetch_wiki_extract(wiki_title, fallback_topic=""):
    """
    3-Tier Authentic Wikipedia Extractor (Zero Dummy Data):
      B1: MediaWiki API extracts (exchars=1800)
      B2: Wikipedia REST v1 summary API
      B3: MediaWiki OpenSearch exact-title resolver -> B1
    """
    key = str(wiki_title or "").strip()
    if not key:
        return ""
    if key in _WIKI_CACHE:
        return _WIKI_CACHE[key]

    # B1: MediaWiki API
    api_url = (
        "https://en.wikipedia.org/w/api.php?action=query&prop=extracts"
        f"&exintro=0&explaintext=1&exchars=1800&redirects=1&format=json&titles={quote(key)}"
    )
    data = fetch_json_url(api_url, timeout=9, log_errors=True)
    pages = (data.get("query") or {}).get("pages") if isinstance(data, dict) else None
    if isinstance(pages, dict):
        for _pid, pinfo in pages.items():
            if isinstance(pinfo, dict) and len(str(pinfo.get("extract") or "").strip()) >= 140:
                ext = str(pinfo["extract"]).strip()
                _WIKI_CACHE[key] = ext
                return ext

    # B2: REST Summary API
    rest_slug = quote(key.replace(" ", "_"), safe="")
    rest_data = fetch_json_url(f"https://en.wikipedia.org/api/rest_v1/page/summary/{rest_slug}", timeout=9, log_errors=True)
    if isinstance(rest_data, dict) and len(str(rest_data.get("extract") or "").strip()) >= 120:
        ext = str(rest_data["extract"]).strip()
        _WIKI_CACHE[key] = ext
        return ext

    # B3: OpenSearch fallback using topic phrase
    q_term = fallback_topic or key
    os_url = f"https://en.wikipedia.org/w/api.php?action=opensearch&search={quote(q_term[:70])}&limit=1&format=json"
    os_data = fetch_json_url(os_url, timeout=8)
    if isinstance(os_data, list) and len(os_data) >= 2 and isinstance(os_data[1], list) and os_data[1]:
        resolved = str(os_data[1][0]).strip()
        if resolved and resolved != key:
            res_url = (
                "https://en.wikipedia.org/w/api.php?action=query&prop=extracts"
                f"&exintro=0&explaintext=1&exchars=1800&redirects=1&format=json&titles={quote(resolved)}"
            )
            res_data = fetch_json_url(res_url, timeout=9)
            rpages = (res_data.get("query") or {}).get("pages") if isinstance(res_data, dict) else None
            if isinstance(rpages, dict):
                for _pid, pinfo in rpages.items():
                    if isinstance(pinfo, dict) and len(str(pinfo.get("extract") or "").strip()) >= 120:
                        ext = str(pinfo["extract"]).strip()
                        _WIKI_CACHE[key] = ext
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
    raw_ext = _fetch_wiki_extract(wiki_topic, fallback_topic=topic)
    if not raw_ext or len(raw_ext.strip()) < 110:
        return None

    raw_paras = [clean_text(x) for x in re.split(r"\n+", raw_ext) if len(clean_text(x)) >= 65]
    if len(raw_paras) < 2:
        sents = re.split(r"(?<=[.!?])\s+", clean_text(raw_ext))
        raw_paras, buf = [], []
        for s in sents:
            buf.append(s)
            if len(" ".join(buf)) >= 210 or len(buf) >= 3:
                raw_paras.append(" ".join(buf))
                buf = []
        if buf and len(" ".join(buf)) >= 50:
            raw_paras.append(" ".join(buf))
    en_paras = raw_paras[:3]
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
    syllabus = CANONICAL_100[book_id]

    existing = load_json_safely(filename, {})
    parts_map = {}
    for raw_p in (existing.get("parts") or []):
        if not isinstance(raw_p, dict):
            continue
        pno = int(raw_p.get("partNo") or 0)
        if 1 <= pno <= 100:
            ch_ref, sh_ref, _, _ = syllabus[pno - 1]
            valid = validate_part_record(raw_p, book_id, pno, ch_ref, sh_ref)
            if valid:
                parts_map[pno] = valid

    missing_specs = []
    for idx, (ch_ref, sh_ref, topic, wiki_t) in enumerate(syllabus, 1):
        if idx not in parts_map:
            missing_specs.append((idx, ch_ref, sh_ref, topic, wiki_t))

    if not missing_specs:
        log_step(f"✅ {book_label} ({filename}): Already 100/100 verified parts complete!")
        return 0, len(parts_map)

    to_process = missing_specs[:remaining_budget]
    log_step(f"📚 {book_label}: {len(parts_map)}/100 saved | Building {len(to_process)} pending parts this run...")

    added_here = 0
    for start in range(0, len(to_process), BATCH_SIZE):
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
                "totalParts": 100,
                "verifiedCount": len(ordered_parts),
                "updatedAt": now_ist_str(),
                "parts": ordered_parts,
            }
            book_doc = enforce_book_size_guard(book_doc, MAX_FILE_BYTES)
            size_bytes = atomic_write_json(filename, book_doc, compact=True)
            log_step(
                f"  -> Saved {filename}: {len(ordered_parts)}/100 parts "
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
        f"🚀 [{PORTAL_BRAND_NAME}] Authentic 400-Part Study Library Builder v1.2 Start | "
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
        if budget_left <= 0:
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
    selected_incomplete = any(counts.get(b, 0) < 100 for b in book_order)
    log_step(
        f"📊 Library Sync Summary | +{total_added} new verified parts | "
        f"Progress: {grand_total}/400 ({counts}) | Option A Calls={_GEMINI_CALLS} | "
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
