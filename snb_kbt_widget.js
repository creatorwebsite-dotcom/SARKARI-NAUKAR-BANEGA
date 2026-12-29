/**
 * Sarkari Naukar Banega — KBT (Kaun Banega Topper) Frontend Arena v2.0
 * ====================================================================
 * Upload directly to GitHub repo root as: snb_kbt_widget.js (Overwrite existing file!)
 * (Zero edits needed in index.html — instant drop-in upgrade!)
 *
 * V2.0 Major Upgrades:
 *   1. Exact Placement: Mounts IMMEDIATELY ABOVE "USEFUL TOOLS & PREPARATION HUB"
 *      using innermost-DOM detection (never mounts at top of homepage!).
 *   2. Sleek Compact Horizontal Bar (matches "Open TWO ASPIRANTS" pill size):
 *      - Clean & uncluttered: ONLY dopamine-attractive animated KBT emblem + "KBT"
 *        on top + "Kaun Banega Topper" below + sleek arrow (zero bulky clutter).
 *   3. 6-Second Goosebumps Game-Show Studio Intro & Original Copyright-Safe Lighting:
 *      - Distinct Obsidian-Teal + Electric Cyan + Solar Gold + Emerald stadium palette
 *        (zero purple KBC trade-dress conflict, 100% original CSS/Web-Audio art).
 *      - 6s multi-phase choreographed spotlights, horizon grid, rotating energy rings,
 *        rising gold sparks, cinematic sub-bass riser + brass fanfare + drum impact.
 *      - Dynamic in-quiz spotlight lighting (shifts to crimson-amber urgency in last 3s!).
 *   4. Live Leaderboard & Name/Rank Sync:
 *      - Fresh server fetch on every Leaderboard open + instant rank refresh on Save Profile.
 */
(function () {
  "use strict";

  if (window.__SNB_KBT_WIDGET_V2__) return;
  window.__SNB_KBT_WIDGET_V2__ = true;
  window.__SNB_KBT_WIDGET_V1__ = true;

  const CONFIG_URL = "./kbt_config.json";
  const CARD_ID = "snbKbtToolsCard";
  const STAGE_ID = "snbKbtStageModal";
  const STYLE_ID = "snbKbtStylesV2";
  const LS_LANG = "snb_kbt_lang_v1";
  const LS_USER_KEY = "snb_kbt_user_key_v1";

  const INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
    "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
    "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
    "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Andaman & Nicobar Islands", "Chandigarh", "Dadra & Nagar Haveli and Daman & Diu",
    "Delhi (NCT)", "Jammu & Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
  ];

  // ============================================================================
  // TRILINGUAL DICTIONARY (ENGLISH / HINDI / MARATHI)
  // ============================================================================
  const I18N = {
    en: {
      welcome: "WELCOME TO",
      get_ready: "GET READY • LIVE ARENA",
      prize_badge: "Win ₹{PRIZE} Every Sunday • Free",
      payment_note: "Winner will receive an official email regarding UPI payment.",
      play_cta: "Play Today's KBT →",
      rules_title: "Official KBT Rules & Instructions",
      rules: [
        "{QCOUNT} daily one-liner questions across 8 GK categories + 2 Simple questions.",
        "1 mark for every correct answer. Zero (0) negative marking.",
        "Timer: {TIMER_DESC}. No Pause button during quiz.",
        "Play daily from Monday to Saturday ({WEEK_MAX} total weekly marks).",
        "Highest weekly scorer wins ₹{PRIZE} every Sunday (tie-breaker: earliest IST time).",
        "One attempt per day per Mobile Number or Email ID ({WINDOW} IST).",
        "Switching apps or pressing Back auto-submits the quiz; Split-Screen is blocked."
      ],
      read_rules_btn: "I have read all rules / मैंने सभी नियम पढ़ लिए हैं",
      login_title: "Verify & Start Today's KBT",
      mobile_lbl: "10-Digit Mobile Number",
      email_lbl: "Email ID (Used for Sunday Prize Mail)",
      gmail_note: "Admin has enabled verified @gmail.com Sign-In only.",
      start_btn: "Start KBT Now ⚡",
      already_played: "Already you have played today's KBT with above credentials.",
      outside_window: "KBT opens daily from {START} to {END} IST. Please return during live hours.",
      sunday_closed: "Today is Sunday — Winner Announcement Day! New weekly league starts Monday 12:00 AM IST.",
      split_block_title: "Split-Screen / Floating Window Blocked",
      split_block_msg: "Please return to Full Screen mode to continue KBT. Your quiz is NOT submitted — maximize Chrome now.",
      auto_submitting: "App switch / Back detected — Submitting your score...",
      q_label: "Question",
      sec_short: "s",
      no_limit: "No Limit",
      end_title: "Today's KBT Completed!",
      today_score: "Today's Marks",
      weekly_total: "Mon–Sat Total",
      fill_profile_title: "Fill Your Name & State for Winner Ranking List",
      name_ph: "Enter Your Full Name",
      state_ph: "Select Your State / UT",
      save_profile_btn: "Save for Winner Ranking ✓",
      saved_ok: "Saved to Official Weekly Ranking!",
      sunday_announce: "Winner announced on Sunday",
      top_ranking_btn: "🏆 Winner Top Ranking",
      leaderboard_title: "KBT Top 10 Winners Leaderboard",
      sunday_board_title: "🏆 Sunday Official Top 10 Winners",
      countdown_prefix: "Winner in",
      starts_in_prefix: "Starts in",
      my_rank_label: "Your Current Rank",
      tap_peek: "Tap to Peek (3s)",
      no_players: "No participants recorded yet for this week.",
      days: { Mon: "Mon", Tue: "Tue", Wed: "Wed", Thu: "Thu", Fri: "Fri", Sat: "Sat" },
      err_mobile: "Please enter a valid 10-digit mobile number.",
      err_email: "Please enter a valid Email ID.",
      err_backend: "KBT backend URL is not configured yet in kbt_config.json."
    },
    hi: {
      welcome: "स्वागत है",
      get_ready: "तैयार हो जाइए • लाइव अरीना",
      prize_badge: "हर रविवार ₹{PRIZE} जीतें • बिल्कुल मुफ्त",
      payment_note: "विजेता को UPI भुगतान के लिए आधिकारिक ईमेल प्राप्त होगा।",
      play_cta: "आज का KBT खेलें →",
      rules_title: "KBT के आधिकारिक नियम और निर्देश",
      rules: [
        "प्रतिदिन {QCOUNT} वन-लाइनर प्रश्न (8 प्रमुख श्रेणियां + 2 सरल प्रश्न)।",
        "प्रत्येक सही उत्तर पर 1 अंक मिलेगा। कोई नेगेटिव मार्किंग नहीं है।",
        "समय सीमा: {TIMER_DESC}। क्विज़ के दौरान Pause का विकल्प नहीं है।",
        "सोमवार से शनिवार तक रोज़ खेलें (कुल {WEEK_MAX} साप्ताहिक अंक)।",
        "सर्वाधिक अंक पाने वाले #1 विजेता को हर रविवार ₹{PRIZE} मिलेंगे (समान अंक पर पहले समय को प्राथमिकता)।",
        "एक मोबाइल नंबर या ईमेल आईडी से प्रतिदिन केवल 1 बार खेल सकते हैं ({WINDOW} IST)।",
        "ऐप बदलने या बैक करने पर क्विज़ अपने आप सबमिट हो जाएगा; स्प्लिट-स्क्रीन ब्लॉक है।"
      ],
      read_rules_btn: "मैंने सभी नियम पढ़ लिए हैं (I have read all rules)",
      login_title: "विवरण भरें और आज का KBT शुरू करें",
      mobile_lbl: "10 अंकों का मोबाइल नंबर",
      email_lbl: "ईमेल आईडी (विजेता पेमेंट मेल के लिए)",
      gmail_note: "केवल सत्यापित @gmail.com लॉगिन सक्रिय है।",
      start_btn: "KBT शुरू करें ⚡",
      already_played: "आप ऊपर दिए गए विवरण से आज का KBT पहले ही खेल चुके हैं।",
      outside_window: "KBT प्रतिदिन {START} से {END} IST तक चलता है। कृपया निर्धारित समय पर आएं।",
      sunday_closed: "आज रविवार है — विजेता घोषणा दिवस! नई साप्ताहिक प्रतियोगिता सोमवार रात 12:00 बजे शुरू होगी।",
      split_block_title: "स्प्लिट-स्क्रीन / फ्लोटिंग विंडो ब्लॉक है",
      split_block_msg: "KBT जारी रखने के लिए कृपया फुल स्क्रीन मोड में वापस आएं। आपका टेस्ट सबमिट नहीं हुआ है।",
      auto_submitting: "ऐप स्विच / बैक का पता चला — आपका स्कोर सबमिट हो रहा है...",
      q_label: "प्रश्न",
      sec_short: "से.",
      no_limit: "असीमित",
      end_title: "आज का KBT पूरा हुआ!",
      today_score: "आज के अंक",
      weekly_total: "सोम–शनि कुल",
      fill_profile_title: "विजेता रैंकिंग सूची के लिए अपना नाम और राज्य भरें",
      name_ph: "अपना पूरा नाम लिखें",
      state_ph: "अपना राज्य चुनें",
      save_profile_btn: "रैंकिंग के लिए सेव करें ✓",
      saved_ok: "आपका नाम और राज्य रैंकिंग सूची में सेव हो गया!",
      sunday_announce: "विजेता की घोषणा रविवार को होगी",
      top_ranking_btn: "🏆 शीर्ष विजेता रैंकिंग",
      leaderboard_title: "KBT शीर्ष 10 विजेता रैंकिंग",
      sunday_board_title: "🏆 रविवार आधिकारिक शीर्ष 10 विजेता",
      countdown_prefix: "विजेता सूची",
      starts_in_prefix: "शुरू",
      my_rank_label: "आपकी वर्तमान रैंक",
      tap_peek: "3 सेकंड देखने के लिए टैप करें",
      no_players: "इस सप्ताह अभी तक कोई प्रतिभागी दर्ज नहीं है।",
      days: { Mon: "सोम", Tue: "मंगल", Wed: "बुध", Thu: "गुरु", Fri: "शुक्र", Sat: "शनि" },
      err_mobile: "कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।",
      err_email: "कृपया सही ईमेल आईडी दर्ज करें।",
      err_backend: "kbt_config.json में KBT बैकएंड URL सेट नहीं है।"
    },
    mr: {
      welcome: "स्वागत आहे",
      get_ready: "तयार व्हा • लाईव्ह अरीना",
      prize_badge: "दर रविवारी ₹{PRIZE} जिंका • मोफत",
      payment_note: "विजेत्याला UPI पेमेंटसाठी अधिकृत ईमेल प्राप्त होईल.",
      play_cta: "आजचा KBT खेळा →",
      rules_title: "KBT अधिकृत नियम व सूचना",
      rules: [
        "दररोज {QCOUNT} वन-लाइनर प्रश्न (8 प्रमुख विभाग + 2 सोपे प्रश्न).",
        "प्रत्येक बरोबर उत्तरास 1 गुण. निगेटिव्ह मार्किंग नाही.",
        "वेळ मर्यादा: {TIMER_DESC}. क्विझ दरम्यान Pause पर्याय नाही.",
        "सोमवार ते शनिवार दररोज खेळा (एकूण {WEEK_MAX} साप्ताहिक गुण).",
        "सर्वाधिक गुण मिळवणाऱ्या #1 विजेत्याला दर रविवारी ₹{PRIZE} मिळतील (समान गुणांवर आधीची वेळ ग्राह्य).",
        "एका मोबाईल नंबर किंवा ईमेल आयडीवरून दिवसातून फक्त 1 वेळा खेळता येईल ({WINDOW} IST).",
        "ॲप बदलल्यास किंवा बॅक केल्यास क्विझ आपोआप सबमिट होईल; स्प्लिट-स्क्रीन ब्लॉक आहे."
      ],
      read_rules_btn: "मी सर्व नियम वाचले आहेत (I have read all rules)",
      login_title: "माहिती भरा आणि आजचा KBT सुरू करा",
      mobile_lbl: "10 अंकी मोबाईल नंबर",
      email_lbl: "ईमेल आयडी (बक्षीस ईमेलसाठी)",
      gmail_note: "फक्त सत्यापित @gmail.com लॉगिन सुरू आहे.",
      start_btn: "KBT सुरू करा ⚡",
      already_played: "तुम्ही वरील माहितीसह आजचा KBT याआधीच खेळला आहे.",
      outside_window: "KBT दररोज {START} ते {END} IST दरम्यान सुरू असतो.",
      sunday_closed: "आज रविवार आहे — विजेता घोषणा दिवस! नवीन स्पर्धा सोमवार रात्री 12:00 वाजता सुरू होईल.",
      split_block_title: "स्प्लिट-स्क्रीन / फ्लोटिंग विंडो ब्लॉक आहे",
      split_block_msg: "KBT पुढे चालू ठेवण्यासाठी कृपया फुल स्क्रीन मोडवर परत या. तुमचा पेपर सबमिट झालेला नाही.",
      auto_submitting: "ॲप बदल / बॅक आढळले — तुमचा स्कोर सबमिट होत आहे...",
      q_label: "प्रश्न",
      sec_short: "से.",
      no_limit: "अमर्यादित",
      end_title: "आजचा KBT पूर्ण झाला!",
      today_score: "आजचे गुण",
      weekly_total: "सोम–शनि एकूण",
      fill_profile_title: "विजेत्यांच्या रँकिंग यादीसाठी तुमचे नाव व राज्य भरा",
      name_ph: "तुमचे पूर्ण नाव लिहा",
      state_ph: "तुमचे राज्य निवडा",
      save_profile_btn: "रँकिंगसाठी सेव्ह करा ✓",
      saved_ok: "तुमचे नाव व राज्य रँकिंग यादीत सेव्ह झाले!",
      sunday_announce: "विजेत्याची घोषणा रविवारी होईल",
      top_ranking_btn: "🏆 टॉप विजेते रँकिंग",
      leaderboard_title: "KBT टॉप 10 विजेते यादी",
      sunday_board_title: "🏆 रविवार अधिकृत टॉप 10 विजेते",
      countdown_prefix: "विजेते यादी",
      starts_in_prefix: "सुरू",
      my_rank_label: "तुमची सध्याची रँक",
      tap_peek: "3 सेकंद पाहण्यासाठी टॅप करा",
      no_players: "या आठवड्यात अद्याप कोणीही खेळलेले नाही.",
      days: { Mon: "सोम", Tue: "मंगळ", Wed: "बुध", Thu: "गुरु", Fri: "शुक्र", Sat: "शनि" },
      err_mobile: "कृपया योग्य 10 अंकी मोबाईल नंबर टाका.",
      err_email: "कृपया योग्य ईमेल आयडी टाका.",
      err_backend: "kbt_config.json मध्ये KBT बॅकएंड URL सेट नाही."
    }
  };

  // ============================================================================
  // RUNTIME STATE
  // ============================================================================
  let LANG = "en";
  try {
    const savedL = localStorage.getItem(LS_LANG);
    if (savedL === "en" || savedL === "hi" || savedL === "mr") LANG = savedL;
  } catch (e) {}

  let LOCAL_CFG = null;
  let SERVER_STATUS = null;
  let SOUND_MUTED = false;
  let AUDIO_CTX = null;

  let ACTIVE_SCREEN = "CLOSED";
  let SESSION_TOKEN = "";
  let USER_KEY = "";
  try { USER_KEY = localStorage.getItem(LS_USER_KEY) || ""; } catch (e) {}

  let QUIZ_QUESTIONS = [];
  let QUIZ_INDEX = 0;
  let QUIZ_ANSWERS = {};
  let QUIZ_TIMER_ID = null;
  let QUIZ_REMAINING = 10;
  let QUIZ_SUBMITTING = false;
  let QUIZ_ACTIVE = false;
  let BASELINE_W = 0;
  let BASELINE_H = 0;
  let SPLIT_BLOCKED = false;
  let WATERMARK_TEXT = "";
  let PREFILL_NAME = "";
  let PREFILL_STATE = "";
  let LAST_RESULT = null;
  let COUNTDOWN_TICK_ID = null;
  let GOOGLE_ID_TOKEN = "";
  let INTRO_TIMEOUT_ID = null;

  function tr(key, vars) {
    const pack = I18N[LANG] || I18N.en;
    let val = pack[key] != null ? pack[key] : (I18N.en[key] || key);
    if (typeof val === "string" && vars) {
      Object.keys(vars).forEach(function (k) {
        val = val.replace(new RegExp("\\{" + k + "\\}", "g"), String(vars[k]));
      });
    }
    return val;
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function formatHMS(totalSec) {
    const s = Math.max(0, Math.floor(totalSec || 0));
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }

  // ============================================================================
  // 6-SECOND CINEMATIC GOOSEBUMPS WEB AUDIO ENGINE (100% ORIGINAL SYNTHESIS)
  // ============================================================================
  function getAudioCtx() {
    if (SOUND_MUTED) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!AUDIO_CTX) AUDIO_CTX = new Ctx();
      if (AUDIO_CTX.state === "suspended") AUDIO_CTX.resume();
      return AUDIO_CTX;
    } catch (e) { return null; }
  }

  function play6SecCinematicIntroAudio() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep Arena Sub-Bass Drone & Swell (0.0s -> 4.8s)
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(55, now);
    subOsc.frequency.exponentialRampToValueAtTime(110, now + 3.2);
    subOsc.frequency.setValueAtTime(73.42, now + 3.4);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.18, now + 1.4);
    subGain.gain.linearRampToValueAtTime(0.14, now + 4.4);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 5.7);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 5.8);

    // 2. Heartbeat Timpani Pulses (0.4s, 1.0s, 1.6s, 2.2s, 2.7s, 3.1s)
    [0.35, 0.95, 1.55, 2.1, 2.6, 3.0].forEach(function (tOff, idx) {
      const drum = ctx.createOscillator();
      const dGain = ctx.createGain();
      drum.type = "triangle";
      drum.frequency.setValueAtTime(125 + idx * 8, now + tOff);
      drum.frequency.exponentialRampToValueAtTime(42, now + tOff + 0.28);
      dGain.gain.setValueAtTime(0.16 + idx * 0.015, now + tOff);
      dGain.gain.exponentialRampToValueAtTime(0.001, now + tOff + 0.34);
      drum.connect(dGain);
      dGain.connect(ctx.destination);
      drum.start(now + tOff);
      drum.stop(now + tOff + 0.36);
    });

    // 3. Heroic Rising Brass-Synth Fanfare Chord (1.4s -> 5.5s — Original Harmonic Motif!)
    const motif = [
      { f: 220.0, t: 1.4, d: 1.4, g: 0.07 },
      { f: 277.18, t: 1.75, d: 1.4, g: 0.07 },
      { f: 329.63, t: 2.1, d: 1.6, g: 0.08 },
      { f: 440.0, t: 2.55, d: 2.0, g: 0.09 },
      { f: 554.37, t: 3.1, d: 2.1, g: 0.08 },
      { f: 659.25, t: 3.45, d: 2.2, g: 0.09 },
      { f: 880.0, t: 3.85, d: 1.8, g: 0.06 }
    ];
    motif.forEach(function (n) {
      const osc = ctx.createOscillator();
      const flt = ctx.createBiquadFilter();
      const gn = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(n.f, now + n.t);
      flt.type = "lowpass";
      flt.frequency.setValueAtTime(650, now + n.t);
      flt.frequency.exponentialRampToValueAtTime(2400, now + n.t + 0.45);
      flt.frequency.exponentialRampToValueAtTime(900, now + n.t + n.d);
      gn.gain.setValueAtTime(0.001, now + n.t);
      gn.gain.linearRampToValueAtTime(n.g, now + n.t + 0.14);
      gn.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(flt);
      flt.connect(gn);
      gn.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.05);
    });

    // 4. Final Spotlight Impact Chime (4.9s)
    [587.33, 880.0, 1174.66].forEach(function (freq) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(freq, now + 4.85);
      g.gain.setValueAtTime(0.001, now + 4.85);
      g.gain.linearRampToValueAtTime(0.075, now + 4.92);
      g.gain.exponentialRampToValueAtTime(0.001, now + 5.9);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + 4.85); o.stop(now + 5.95);
    });
  }

  function playTickSound(urgent) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? "triangle" : "sine";
    osc.frequency.setValueAtTime(urgent ? 1040 : 660, now);
    gain.gain.setValueAtTime(urgent ? 0.085 : 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.1);
  }

  function playLockSound() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach(function (f, i) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.09, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now + i * 0.06); osc.stop(now + i * 0.06 + 0.26);
    });
  }

  // ============================================================================
  // API CLIENT
  // ============================================================================
  function getApiUrl() {
    return String((LOCAL_CFG && LOCAL_CFG.apps_script_api_url) || "").trim();
  }

  async function apiCall(payload) {
    const url = getApiUrl();
    if (!url || url.indexOf("https://") !== 0) {
      return { ok: false, error_code: "NO_BACKEND", message: tr("err_backend") };
    }
    const resp = await window.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    return await resp.json();
  }

  function getEffectiveConfig() {
    return Object.assign(
      {
        enabled: true, brand_short: "KBT", brand_full: "Kaun Banega Topper",
        prize_inr: 1000, window_start_ist: "00:00", window_end_ist: "23:59",
        questions_per_quiz: 10, timer_mode: "per_question", timer_seconds: 10,
        overall_seconds: 120, gmail_only_login: false, google_oauth_client_id: ""
      },
      LOCAL_CFG || {},
      (SERVER_STATUS && SERVER_STATUS.config) || {}
    );
  }

  // ============================================================================
  // STYLES:
  //   1. SLEEK HORIZONTAL DOPAMINE PILL (EXACT "TWO ASPIRANTS" SIZE!)
  //   2. 6-SECOND GOOSEBUMPS STADIUM LIGHTING ARENA (ORIGINAL TEAL-CYAN-GOLD!)
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const oldV1 = document.getElementById("snbKbtStylesV1");
    if (oldV1) oldV1.remove();
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #${CARD_ID}, #${CARD_ID} *, #${STAGE_ID}, #${STAGE_ID} * { box-sizing: border-box; }

      /* COMPACT HORIZONTAL DOPAMINE PILL — EXACTLY ABOVE PREPARATION HUB */
      #${CARD_ID} {
        position: relative;
        overflow: hidden;
        width: 100%;
        min-height: 58px;
        margin: 8px 0 10px 0;
        padding: 8px 14px;
        border-radius: 14px;
        border: 2px solid #F5B700;
        background: linear-gradient(95deg, #031B26 0%, #063842 48%, #042535 100%);
        color: #FFFFFF;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        box-shadow: 0 6px 18px rgba(3, 27, 38, 0.34), 0 0 14px rgba(0, 245, 212, 0.16);
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        transition: transform 0.15s ease, box-shadow 0.15s ease;
      }
      #${CARD_ID}::after {
        content: "";
        position: absolute; top: 0; left: -120%; width: 60%; height: 100%;
        background: linear-gradient(110deg, transparent 0%, rgba(255, 255, 255, 0.18) 50%, transparent 100%);
        animation: kbtPillSheen 3.6s ease-in-out infinite;
        pointer-events: none;
      }
      @keyframes kbtPillSheen {
        0%, 60% { left: -120%; }
        100% { left: 160%; }
      }
      #${CARD_ID}:active { transform: scale(0.985); }

      #${CARD_ID} .kbt-p-left {
        display: flex; align-items: center; gap: 11px; position: relative; z-index: 2; min-width: 0;
      }
      /* DOPAMINE-ATTRACTIVE VIBRANT ANIMATED EMBLEM LOGO */
      #${CARD_ID} .kbt-p-logo {
        width: 42px; height: 42px; border-radius: 50%; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        font-weight: 900; font-size: 14.5px; letter-spacing: 0.8px; color: #04131D;
        background: conic-gradient(from 0deg, #00F5D4, #FFD700, #FF3D81, #00E5FF, #00F5D4);
        padding: 2.5px;
        box-shadow: 0 0 16px rgba(0, 245, 212, 0.72), 0 0 24px rgba(255, 215, 0, 0.55);
        animation: kbtDopaminePulse 2.4s ease-in-out infinite;
      }
      #${CARD_ID} .kbt-p-logo-in {
        width: 100%; height: 100%; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        background: radial-gradient(circle at 32% 28%, #FFFBEB 0%, #FFD700 45%, #FF8C00 100%);
        color: #031522; font-weight: 900; font-size: 13.5px; letter-spacing: 0.8px;
        text-shadow: 0 1px 0 rgba(255,255,255,0.6);
      }
      @keyframes kbtDopaminePulse {
        0%, 100% { box-shadow: 0 0 12px rgba(0, 245, 212, 0.65), 0 0 20px rgba(255, 215, 0, 0.45); transform: scale(1); }
        50% { box-shadow: 0 0 20px rgba(255, 61, 129, 0.72), 0 0 28px rgba(0, 245, 212, 0.85); transform: scale(1.05); }
      }
      #${CARD_ID} .kbt-p-titles { min-width: 0; }
      #${CARD_ID} .kbt-p-short {
        font-size: 17px; font-weight: 900; letter-spacing: 1.6px; line-height: 1.05;
        background: linear-gradient(90deg, #FFF59D, #FFD700, #00F5D4);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      #${CARD_ID} .kbt-p-full {
        font-size: 12px; font-weight: 800; color: #E2F8F5; letter-spacing: 0.3px;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px;
      }
      #${CARD_ID} .kbt-p-right {
        display: flex; align-items: center; gap: 7px; flex-shrink: 0; position: relative; z-index: 2;
      }
      #${CARD_ID} .kbt-p-cd {
        font-size: 10.5px; font-weight: 900; color: #FEF08A;
        background: rgba(255, 215, 0, 0.16); border: 1px solid rgba(255, 215, 0, 0.55);
        padding: 3px 7px; border-radius: 99px; white-space: nowrap;
      }
      #${CARD_ID} .kbt-p-arrow {
        width: 30px; height: 30px; border-radius: 50%;
        background: linear-gradient(135deg, #FFD700, #00F5D4);
        color: #031522; font-size: 16px; font-weight: 900;
        display: inline-flex; align-items: center; justify-content: center;
        box-shadow: 0 0 12px rgba(0, 245, 212, 0.5);
      }

      /* ===================================================================== */
      /* FULL-SCREEN GOOSEBUMPS STADIUM ARENA (OBSIDIAN-TEAL + CYAN + GOLD!)   */
      /* 100% Original Copyright-Safe Visual Identity                          */
      /* ===================================================================== */
      #${STAGE_ID} {
        position: fixed; inset: 0; z-index: 2147483640;
        background:
          radial-gradient(ellipse at 50% 0%, rgba(0, 245, 212, 0.22) 0%, transparent 52%),
          radial-gradient(circle at 50% 48%, rgba(255, 215, 0, 0.12) 0%, transparent 60%),
          linear-gradient(180deg, #020A13 0%, #031B29 46%, #052836 100%);
        color: #FFFFFF;
        display: flex; flex-direction: column;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        overflow: hidden;
        user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
        animation: kbtBookZoomIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes kbtBookZoomIn {
        0% { opacity: 0.12; transform: scale(0.16) perspective(950px) rotateY(-14deg); border-radius: 26px; }
        65% { opacity: 1; transform: scale(1.02) perspective(950px) rotateY(0deg); border-radius: 6px; }
        100% { opacity: 1; transform: scale(1); border-radius: 0; }
      }

      /* LIVE VOLUMETRIC STADIUM SPOTLIGHT BEAMS LAYER */
      #${STAGE_ID} .kbt-lights-layer {
        position: fixed; inset: 0; pointer-events: none; z-index: 1; overflow: hidden;
      }
      #${STAGE_ID} .kbt-beam {
        position: absolute; top: -18%; width: 42%; height: 145%;
        transform-origin: 50% 0%; filter: blur(16px); opacity: 0.55;
      }
      #${STAGE_ID} .kbt-beam.b1 {
        left: -6%;
        background: linear-gradient(180deg, rgba(0, 245, 212, 0.65) 0%, rgba(0, 245, 212, 0.14) 55%, transparent 100%);
        clip-path: polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%);
        animation: kbtSweepL 4.4s ease-in-out infinite alternate;
      }
      #${STAGE_ID} .kbt-beam.b2 {
        right: -6%;
        background: linear-gradient(180deg, rgba(255, 215, 0, 0.65) 0%, rgba(255, 166, 0, 0.14) 55%, transparent 100%);
        clip-path: polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%);
        animation: kbtSweepR 4.8s ease-in-out infinite alternate;
      }
      #${STAGE_ID} .kbt-beam.b3 {
        left: 22%;
        background: linear-gradient(180deg, rgba(16, 185, 129, 0.52) 0%, rgba(56, 189, 248, 0.10) 58%, transparent 100%);
        clip-path: polygon(46% 0%, 54% 0%, 96% 100%, 4% 100%);
        animation: kbtSweepMid 3.6s ease-in-out infinite alternate;
      }
      #${STAGE_ID} .kbt-beam.b4 {
        right: 22%;
        background: linear-gradient(180deg, rgba(255, 61, 129, 0.38) 0%, rgba(255, 215, 0, 0.10) 58%, transparent 100%);
        clip-path: polygon(46% 0%, 54% 0%, 96% 100%, 4% 100%);
        animation: kbtSweepMidR 4.0s ease-in-out infinite alternate;
      }
      @keyframes kbtSweepL { 0% { transform: rotate(-28deg); } 100% { transform: rotate(24deg); } }
      @keyframes kbtSweepR { 0% { transform: rotate(28deg); } 100% { transform: rotate(-24deg); } }
      @keyframes kbtSweepMid { 0% { transform: rotate(-16deg) scaleY(0.95); } 100% { transform: rotate(18deg) scaleY(1.06); } }
      @keyframes kbtSweepMidR { 0% { transform: rotate(18deg) scaleY(1.04); } 100% { transform: rotate(-16deg) scaleY(0.95); } }

      /* URGENT LAST-3-SECONDS CRIMSON STADIUM LIGHT SHIFT */
      #${STAGE_ID}.urgent-lights .kbt-beam.b1,
      #${STAGE_ID}.urgent-lights .kbt-beam.b2,
      #${STAGE_ID}.urgent-lights .kbt-beam.b3,
      #${STAGE_ID}.urgent-lights .kbt-beam.b4 {
        background: linear-gradient(180deg, rgba(239, 68, 68, 0.78) 0%, rgba(245, 158, 11, 0.18) 58%, transparent 100%);
        opacity: 0.85;
      }

      /* STADIUM FLOOR LIGHT GRID */
      #${STAGE_ID} .kbt-floor-grid {
        position: fixed; left: -20%; right: -20%; bottom: -8%; height: 34%;
        pointer-events: none; z-index: 1;
        background-image:
          linear-gradient(rgba(0, 245, 212, 0.16) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 215, 0, 0.14) 1px, transparent 1px);
        background-size: 38px 26px;
        transform: perspective(360px) rotateX(62deg);
        mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 100%);
        -webkit-mask-image: linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.85) 100%);
      }

      /* 6-SECOND CHOREOGRAPHED INTRO ELEMENTS */
      #${STAGE_ID} .kbt-intro-wrap {
        flex: 1; width: 100%; position: relative; z-index: 5;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; padding: 18px;
      }
      #${STAGE_ID} .kbt-intro-flash {
        position: fixed; inset: 0; pointer-events: none; z-index: 20;
        background: radial-gradient(circle, rgba(255, 255, 255, 0.92) 0%, rgba(0, 245, 212, 0.45) 40%, transparent 75%);
        opacity: 0;
        animation: kbtFlashBurst 6s ease-out forwards;
      }
      @keyframes kbtFlashBurst {
        0%, 22% { opacity: 0; }
        26% { opacity: 0.78; }
        34% { opacity: 0; }
        78% { opacity: 0; }
        82% { opacity: 0.48; }
        92%, 100% { opacity: 0; }
      }
      #${STAGE_ID} .kbt-orb-stage {
        position: relative; width: 230px; height: 230px;
        display: flex; align-items: center; justify-content: center;
      }
      #${STAGE_ID} .kbt-ring {
        position: absolute; border-radius: 50%; pointer-events: none;
      }
      #${STAGE_ID} .kbt-ring.r1 {
        inset: 0; border: 2.5px dashed rgba(0, 245, 212, 0.78);
        animation: kbtSpinCW 7s linear infinite;
      }
      #${STAGE_ID} .kbt-ring.r2 {
        inset: 16px; border: 2.5px solid rgba(255, 215, 0, 0.72);
        border-left-color: transparent; border-right-color: transparent;
        animation: kbtSpinCCW 4.2s linear infinite;
      }
      #${STAGE_ID} .kbt-ring.r3 {
        inset: -14px; border: 1.5px solid rgba(255, 61, 129, 0.55);
        animation: kbtShockwave 2.1s ease-out infinite;
      }
      @keyframes kbtSpinCW { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      @keyframes kbtSpinCCW { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
      @keyframes kbtShockwave {
        0% { transform: scale(0.86); opacity: 0.85; }
        100% { transform: scale(1.32); opacity: 0; }
      }
      #${STAGE_ID} .kbt-intro-orb {
        width: 158px; height: 158px; border-radius: 50%;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: conic-gradient(from 45deg, #00F5D4, #FFD700, #FF3D81, #00E5FF, #FFD700, #00F5D4);
        padding: 5px;
        box-shadow: 0 0 60px rgba(0, 245, 212, 0.85), 0 0 110px rgba(255, 215, 0, 0.55);
        animation: kbtOrbEpic 1.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      #${STAGE_ID} .kbt-intro-orb-in {
        width: 100%; height: 100%; border-radius: 50%;
        background: radial-gradient(circle at 35% 28%, #073848 0%, #031724 68%, #010912 100%);
        border: 2px solid #FEF08A;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
      }
      @keyframes kbtOrbEpic {
        0% { transform: scale(0.15) rotate(-35deg); opacity: 0; }
        55% { transform: scale(1.12) rotate(4deg); opacity: 1; }
        100% { transform: scale(1) rotate(0deg); opacity: 1; }
      }
      #${STAGE_ID} .kbt-intro-orb .big {
        font-size: 46px; font-weight: 900; letter-spacing: 3px; line-height: 1;
        background: linear-gradient(180deg, #FFFBEB 0%, #FFD700 55%, #00F5D4 100%);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      #${STAGE_ID} .kbt-intro-orb .sub {
        font-size: 10.5px; font-weight: 900; color: #99F6E4; letter-spacing: 1.4px; margin-top: 5px; text-transform: uppercase;
      }
      #${STAGE_ID} .kbt-intro-welcome {
        font-size: 15px; font-weight: 900; letter-spacing: 4px; color: #00F5D4;
        text-transform: uppercase; margin-bottom: 18px; opacity: 0;
        animation: kbtFadeRise 0.8s ease 0.5s forwards;
      }
      #${STAGE_ID} .kbt-intro-title {
        font-size: 25px; font-weight: 900; letter-spacing: 1px; margin-top: 20px; opacity: 0;
        background: linear-gradient(90deg, #FFFBEB, #FFD700, #00F5D4, #FFD700);
        -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        animation: kbtFadeRise 0.9s ease 2.1s forwards;
      }
      #${STAGE_ID} .kbt-intro-prize {
        display: inline-block; margin-top: 10px; padding: 6px 15px; border-radius: 99px;
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(0, 245, 212, 0.22));
        border: 1.5px solid #00F5D4; color: #FEF08A; font-size: 13px; font-weight: 900;
        opacity: 0; animation: kbtFadeRise 0.8s ease 3.1s forwards;
      }
      #${STAGE_ID} .kbt-intro-ready {
        margin-top: 16px; font-size: 12.5px; font-weight: 900; letter-spacing: 2.5px; color: #FFFFFF;
        text-shadow: 0 0 14px #00F5D4; opacity: 0;
        animation: kbtFadeRise 0.7s ease 4.4s forwards;
      }
      #${STAGE_ID} .kbt-intro-bar {
        width: 210px; height: 5px; border-radius: 99px; background: rgba(255,255,255,0.16);
        overflow: hidden; margin-top: 14px;
      }
      #${STAGE_ID} .kbt-intro-bar-fill {
        height: 100%; width: 0%;
        background: linear-gradient(90deg, #00F5D4, #FFD700, #FF3D81);
        animation: kbtBar6s 6s linear forwards;
      }
      @keyframes kbtBar6s { from { width: 0%; } to { width: 100%; } }
      @keyframes kbtFadeRise {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }

      /* TOP BAR & PANELS */
      #${STAGE_ID} .kbt-topbar {
        position: relative; z-index: 8;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 13px; background: rgba(2, 10, 19, 0.78);
        border-bottom: 1.5px solid rgba(0, 245, 212, 0.42);
        backdrop-filter: blur(8px);
      }
      #${STAGE_ID} .kbt-lang-group { display: flex; gap: 4px; }
      #${STAGE_ID} .kbt-lang-btn {
        border: 1px solid rgba(0, 245, 212, 0.5); background: rgba(255,255,255,0.08);
        color: #E2F8F5; font-size: 11.5px; font-weight: 800; padding: 5px 9px;
        border-radius: 99px; cursor: pointer;
      }
      #${STAGE_ID} .kbt-lang-btn.active {
        background: linear-gradient(135deg, #FFD700, #00F5D4); color: #031522; border-color: #FEF08A;
      }
      #${STAGE_ID} .kbt-top-right { display: flex; align-items: center; gap: 7px; }
      #${STAGE_ID} .kbt-icon-btn {
        width: 34px; height: 34px; border-radius: 50%; border: 1.3px solid rgba(0, 245, 212, 0.45);
        background: rgba(255,255,255,0.12); color: #FFFFFF; font-size: 15px; font-weight: 900;
        cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
      }
      #${STAGE_ID} .kbt-icon-btn.close { background: #EF4444; border-color: #FCA5A5; }

      #${STAGE_ID} .kbt-body {
        position: relative; z-index: 5; flex: 1; overflow-y: auto;
        padding: 16px 14px 28px; display: flex; flex-direction: column; align-items: center;
      }
      #${STAGE_ID} .kbt-panel {
        width: 100%; max-width: 560px;
        background: rgba(3, 19, 30, 0.88);
        border: 1.8px solid rgba(0, 245, 212, 0.52);
        border-radius: 20px; padding: 18px 16px;
        box-shadow: 0 20px 55px rgba(0, 0, 0, 0.58), inset 0 0 26px rgba(0, 245, 212, 0.08);
      }

      #${STAGE_ID} .kbt-gold-btn {
        width: 100%; padding: 13px 16px; border-radius: 13px; border: 1.5px solid #FEF08A;
        background: linear-gradient(135deg, #FFD700, #F59E0B);
        color: #031522; font-size: 14.5px; font-weight: 900; cursor: pointer;
        box-shadow: 0 8px 24px rgba(255, 215, 0, 0.35);
      }
      #${STAGE_ID} .kbt-gold-btn:disabled { opacity: 0.6; cursor: not-allowed; }
      #${STAGE_ID} .kbt-sec-btn {
        width: 100%; padding: 11px 14px; border-radius: 12px;
        border: 1.4px solid rgba(0, 245, 212, 0.55); background: rgba(0, 245, 212, 0.10);
        color: #99F6E4; font-size: 13.5px; font-weight: 800; cursor: pointer;
      }
      #${STAGE_ID} .kbt-inp {
        width: 100%; padding: 12px 13px; border-radius: 11px;
        border: 1.6px solid rgba(0, 245, 212, 0.48);
        background: rgba(2, 12, 22, 0.92); color: #FFFFFF;
        font-size: 14.5px; font-weight: 700; outline: none; margin-bottom: 11px;
      }
      #${STAGE_ID} .kbt-inp:focus { border-color: #FFD700; box-shadow: 0 0 0 3px rgba(255, 215, 0, 0.25); }
      #${STAGE_ID} label.kbt-lbl {
        display: block; font-size: 12px; font-weight: 800; color: #99F6E4; margin-bottom: 5px;
      }

      /* GAME-SHOW METALLIC QUESTION & 4 OPTIONS */
      #${STAGE_ID} .kbt-timer-ring {
        width: 66px; height: 66px; border-radius: 50%;
        border: 4px solid #00F5D4; background: rgba(2, 12, 22, 0.94);
        display: flex; align-items: center; justify-content: center;
        font-size: 22px; font-weight: 900; color: #FEF08A;
        box-shadow: 0 0 24px rgba(0, 245, 212, 0.6);
      }
      #${STAGE_ID} .kbt-timer-ring.urgent {
        border-color: #EF4444; color: #FCA5A5;
        box-shadow: 0 0 30px rgba(239, 68, 68, 0.9);
      }
      #${STAGE_ID} .kbt-q-box {
        background: linear-gradient(135deg, #042030, #07394A);
        border: 2px solid #FFD700; border-radius: 16px;
        padding: 16px 14px; margin: 12px 0 14px; text-align: center;
        font-size: 16.5px; font-weight: 800; line-height: 1.45; color: #FFFFFF;
        box-shadow: 0 0 26px rgba(0, 245, 212, 0.18);
      }
      #${STAGE_ID} .kbt-opt-grid { display: grid; grid-template-columns: 1fr; gap: 10px; }
      #${STAGE_ID} .kbt-opt-btn {
        width: 100%; text-align: left; padding: 13px 14px; border-radius: 13px;
        border: 1.8px solid rgba(0, 245, 212, 0.62);
        background: linear-gradient(135deg, rgba(4, 24, 38, 0.96), rgba(7, 45, 58, 0.96));
        color: #FFFFFF; font-size: 14.5px; font-weight: 800; cursor: pointer;
        display: flex; align-items: center; gap: 10px;
        transition: transform 0.1s ease, background 0.15s ease;
      }
      #${STAGE_ID} .kbt-opt-btn:active { transform: scale(0.985); }
      #${STAGE_ID} .kbt-opt-btn.selected {
        background: linear-gradient(135deg, #FFD700, #F59E0B);
        color: #031522; border-color: #FFFBEB;
        box-shadow: 0 0 24px rgba(255, 215, 0, 0.72);
      }
      #${STAGE_ID} .kbt-opt-key {
        width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
        background: rgba(0, 245, 212, 0.18); border: 1.3px solid #00F5D4;
        color: #99F6E4; font-size: 13px; font-weight: 900;
        display: inline-flex; align-items: center; justify-content: center;
      }
      #${STAGE_ID} .kbt-opt-btn.selected .kbt-opt-key {
        background: #031522; color: #FFD700; border-color: #031522;
      }

      #${STAGE_ID} .kbt-days-grid {
        display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; margin: 12px 0;
      }
      #${STAGE_ID} .kbt-day-cell {
        background: rgba(0, 245, 212, 0.08); border: 1px solid rgba(0, 245, 212, 0.35);
        border-radius: 10px; padding: 7px 3px; text-align: center;
      }
      #${STAGE_ID} .kbt-day-cell span { display: block; font-size: 10.5px; color: #CBD5E1; font-weight: 700; }
      #${STAGE_ID} .kbt-day-cell b { display: block; font-size: 15px; color: #FFD700; font-weight: 900; margin-top: 2px; }

      #${STAGE_ID} .kbt-lb-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 12px; border-radius: 12px; margin-bottom: 7px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(0, 245, 212, 0.22);
      }
      #${STAGE_ID} .kbt-lb-row.rank1 {
        background: linear-gradient(135deg, #15803D, #16A34A);
        border: 2px solid #86EFAC; padding: 14px 14px;
        box-shadow: 0 0 26px rgba(34, 197, 94, 0.5);
      }
      #${STAGE_ID} .kbt-lb-row.rank1 .kbt-lb-name { font-size: 18px; color: #FFFFFF; }
      #${STAGE_ID} .kbt-lb-row.rank1 .kbt-lb-score { font-size: 19px; color: #FEF08A; }
      #${STAGE_ID} .kbt-lb-name { font-size: 13.8px; font-weight: 900; color: #FFFFFF; }
      #${STAGE_ID} .kbt-lb-state { font-size: 11.2px; color: #CBD5E1; font-weight: 600; }
      #${STAGE_ID} .kbt-lb-score { font-size: 15px; font-weight: 900; color: #FFD700; white-space: nowrap; }

      #${STAGE_ID} .kbt-split-blocker {
        position: fixed; inset: 0; z-index: 2147483646;
        background: #020A13; color: #FFFFFF;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        text-align: center; padding: 24px;
      }
      #${STAGE_ID} .kbt-watermark {
        position: fixed; inset: 0; z-index: 6; pointer-events: none;
        display: flex; align-items: center; justify-content: center;
        font-size: 20px; font-weight: 900; color: rgba(255, 255, 255, 0.045);
        transform: rotate(-24deg); letter-spacing: 3px; text-align: center;
      }
      #${STAGE_ID} .kbt-peek-toast {
        position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
        z-index: 2147483647; width: calc(100% - 32px); max-width: 420px;
        background: linear-gradient(135deg, #064E3B, #0D9488);
        border: 2px solid #FFD700; border-radius: 14px; padding: 13px 15px;
        color: #FFFFFF; box-shadow: 0 18px 44px rgba(0, 0, 0, 0.65);
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
      }
      #${STAGE_ID} .kbt-alert-box {
        background: rgba(220, 38, 38, 0.25); border: 1.8px solid #F87171;
        color: #FEE2E2; padding: 12px 13px; border-radius: 12px;
        font-size: 13.2px; font-weight: 800; margin-bottom: 12px; text-align: center;
      }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // EXACT PLACEMENT: INNERMOST "USEFUL TOOLS & PREPARATION HUB" BOX
  // Mounts KBT compact horizontal bar IMMEDIATELY ABOVE that box!
  // ============================================================================
  function findInnermostToolsHubBox() {
    const nodes = Array.from(document.querySelectorAll("section, div, article"));
    let best = null;
    let bestLen = Infinity;
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.id === CARD_ID || el.closest("#" + STAGE_ID)) continue;
      if (el === document.body || el === document.documentElement) continue;
      const txt = (el.textContent || "").toUpperCase();
      if (txt.indexOf("USEFUL TOOLS") !== -1 && txt.indexOf("PHOTO RESIZE") !== -1 && txt.indexOf("AGE CALCULATOR") !== -1) {
        if (txt.length < bestLen && txt.length < 2400) {
          best = el;
          bestLen = txt.length;
        }
      }
    }
    return best;
  }

  function renderHomepageCard() {
    const cfg = getEffectiveConfig();
    if (cfg.enabled === false) {
      const existing = document.getElementById(CARD_ID);
      if (existing) existing.remove();
      return;
    }

    let card = document.getElementById(CARD_ID);
    const hubBox = findInnermostToolsHubBox();
    if (!hubBox || !hubBox.parentNode) return;

    if (!card) {
      card = document.createElement("div");
      card.id = CARD_ID;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.onclick = function () { openKbtStage(); };
    }

    // Ensure card sits IMMEDIATELY ABOVE USEFUL TOOLS & PREPARATION HUB!
    if (card.nextElementSibling !== hubBox) {
      hubBox.parentNode.insertBefore(card, hubBox);
    }

    const isSun = Boolean(SERVER_STATUS && SERVER_STATUS.is_sunday);
    const isLast12h = Boolean(SERVER_STATUS && SERVER_STATUS.is_last_12h_countdown);
    const secsSun = Number((SERVER_STATUS && SERVER_STATUS.secs_to_sunday) || 0);
    const secsWin = Number((SERVER_STATUS && SERVER_STATUS.secs_until_window_open) || 0);

    let cdHtml = "";
    if (isSun) {
      cdHtml = '<span class="kbt-p-cd">🏆 Winners</span>';
    } else if (isLast12h && secsSun > 0) {
      cdHtml = '<span class="kbt-p-cd" id="kbtCardCountdown">⏳ ' + formatHMS(secsSun) + "</span>";
    } else if (secsWin > 0) {
      cdHtml = '<span class="kbt-p-cd" id="kbtCardCountdown">⏰ ' + formatHMS(secsWin) + "</span>";
    }

    // CLEAN COMPACT HORIZONTAL BAR: ONLY DOPAMINE LOGO + KBT / KAUN BANEGA TOPPER + ARROW!
    card.innerHTML =
      '<div class="kbt-p-left">' +
        '<div class="kbt-p-logo"><div class="kbt-p-logo-in">KBT</div></div>' +
        '<div class="kbt-p-titles">' +
          '<div class="kbt-p-short">KBT</div>' +
          '<div class="kbt-p-full">Kaun Banega Topper</div>' +
        "</div>" +
      "</div>" +
      '<div class="kbt-p-right">' +
        cdHtml +
        '<span class="kbt-p-arrow">→</span>' +
      "</div>";
  }

  // ============================================================================
  // STAGE MANAGER + 6-SECOND GOOSEBUMPS STUDIO INTRO
  // ============================================================================
  function openKbtStage() {
    if (document.getElementById(STAGE_ID)) return;
    injectStyles();
    document.body.style.overflow = "hidden";

    const stage = document.createElement("div");
    stage.id = STAGE_ID;
    stage.innerHTML =
      '<div class="kbt-lights-layer">' +
        '<div class="kbt-beam b1"></div>' +
        '<div class="kbt-beam b2"></div>' +
        '<div class="kbt-beam b3"></div>' +
        '<div class="kbt-beam b4"></div>' +
      "</div>" +
      '<div class="kbt-floor-grid"></div>' +
      '<div class="kbt-topbar">' +
        '<div class="kbt-lang-group">' +
          '<button type="button" class="kbt-lang-btn' + (LANG === "en" ? " active" : "") + '" data-lang="en">English</button>' +
          '<button type="button" class="kbt-lang-btn' + (LANG === "hi" ? " active" : "") + '" data-lang="hi">हिंदी</button>' +
          '<button type="button" class="kbt-lang-btn' + (LANG === "mr" ? " active" : "") + '" data-lang="mr">मराठी</button>' +
        "</div>" +
        '<div class="kbt-top-right">' +
          '<button type="button" class="kbt-icon-btn" id="kbtMuteBtn" title="Sound">' + (SOUND_MUTED ? "🔇" : "🔊") + "</button>" +
          '<button type="button" class="kbt-icon-btn close" id="kbtCloseBtn" title="Close">✕</button>' +
        "</div>" +
      "</div>" +
      '<div class="kbt-body" id="kbtStageBody"></div>';

    document.body.appendChild(stage);

    stage.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    stage.addEventListener("copy", function (e) { e.preventDefault(); });

    Array.from(stage.querySelectorAll("[data-lang]")).forEach(function (b) {
      b.onclick = function () {
        LANG = b.getAttribute("data-lang") || "en";
        try { localStorage.setItem(LS_LANG, LANG); } catch (e) {}
        Array.from(stage.querySelectorAll("[data-lang]")).forEach(function (x) {
          x.classList.toggle("active", x.getAttribute("data-lang") === LANG);
        });
        renderHomepageCard();
        rerenderCurrentScreen();
      };
    });

    stage.querySelector("#kbtMuteBtn").onclick = function (e) {
      SOUND_MUTED = !SOUND_MUTED;
      e.currentTarget.textContent = SOUND_MUTED ? "🔇" : "🔊";
    };

    stage.querySelector("#kbtCloseBtn").onclick = function () {
      if (QUIZ_ACTIVE && !QUIZ_SUBMITTING) {
        submitActiveQuiz("MANUAL_EXIT");
        return;
      }
      closeKbtStage();
    };

    try { window.history.pushState({ __snbKbtStage: true }, ""); } catch (e) {}

    // Launch 6-Second Goosebumps Studio Intro + Audio!
    play6SecCinematicIntroAudio();
    ACTIVE_SCREEN = "INTRO";
    renderIntroScreen();
    refreshServerStatus();

    if (INTRO_TIMEOUT_ID) clearTimeout(INTRO_TIMEOUT_ID);
    INTRO_TIMEOUT_ID = setTimeout(function () {
      if (!document.getElementById(STAGE_ID) || ACTIVE_SCREEN !== "INTRO") return;
      if (SERVER_STATUS && SERVER_STATUS.is_sunday) {
        ACTIVE_SCREEN = "LEADERBOARD";
        openLeaderboardFresh();
      } else {
        ACTIVE_SCREEN = "RULES";
        renderRulesScreen();
      }
    }, 6000);
  }

  function closeKbtStage() {
    if (INTRO_TIMEOUT_ID) { clearTimeout(INTRO_TIMEOUT_ID); INTRO_TIMEOUT_ID = null; }
    stopQuizTimer();
    detachAntiCheatListeners();
    QUIZ_ACTIVE = false;
    ACTIVE_SCREEN = "CLOSED";
    const st = document.getElementById(STAGE_ID);
    if (st && st.parentNode) st.parentNode.removeChild(st);
    document.body.style.overflow = "";
  }

  function rerenderCurrentScreen() {
    if (ACTIVE_SCREEN === "INTRO") renderIntroScreen();
    else if (ACTIVE_SCREEN === "RULES") renderRulesScreen();
    else if (ACTIVE_SCREEN === "LOGIN") renderLoginScreen("");
    else if (ACTIVE_SCREEN === "QUIZ") renderQuizQuestion();
    else if (ACTIVE_SCREEN === "RESULT") renderResultScreen();
    else if (ACTIVE_SCREEN === "LEADERBOARD") renderLeaderboardScreen();
  }

  function renderIntroScreen() {
    const body = document.getElementById("kbtStageBody");
    if (!body) return;
    const cfg = getEffectiveConfig();
    body.innerHTML =
      '<div class="kbt-intro-flash"></div>' +
      '<div class="kbt-intro-wrap">' +
        '<div class="kbt-intro-welcome">✦ ' + esc(tr("welcome")) + " ✦</div>" +
        '<div class="kbt-orb-stage">' +
          '<div class="kbt-ring r3"></div>' +
          '<div class="kbt-ring r1"></div>' +
          '<div class="kbt-ring r2"></div>' +
          '<div class="kbt-intro-orb">' +
            '<div class="kbt-intro-orb-in">' +
              '<div class="big">KBT</div>' +
              '<div class="sub">Topper Arena</div>' +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="kbt-intro-title">Kaun Banega Topper</div>' +
        '<div class="kbt-intro-prize">🏆 ' + esc(tr("prize_badge", { PRIZE: cfg.prize_inr })) + "</div>" +
        '<div class="kbt-intro-ready">⚡ ' + esc(tr("get_ready")) + " ⚡</div>" +
        '<div class="kbt-intro-bar"><div class="kbt-intro-bar-fill"></div></div>' +
      "</div>";
  }

  function renderRulesScreen() {
    const body = document.getElementById("kbtStageBody");
    if (!body) return;
    const cfg = getEffectiveConfig();
    const timerDesc =
      cfg.timer_mode === "unlimited" ? tr("no_limit")
      : (cfg.timer_mode === "overall" ? (cfg.overall_seconds + "s overall") : (cfg.timer_seconds + "s / question"));
    const weekMax = Number(cfg.questions_per_quiz || 10) * 6;
    const vars = {
      QCOUNT: cfg.questions_per_quiz,
      TIMER_DESC: timerDesc,
      WEEK_MAX: weekMax,
      PRIZE: cfg.prize_inr,
      WINDOW: cfg.window_start_ist + " – " + cfg.window_end_ist
    };

    const rulesList = (I18N[LANG] || I18N.en).rules.map(function (line, i) {
      let txt = line;
      Object.keys(vars).forEach(function (k) { txt = txt.replace(new RegExp("\\{" + k + "\\}", "g"), String(vars[k])); });
      return '<li style="margin-bottom:9px;font-size:13.6px;line-height:1.5;color:#F1F5F9;"><b>' + (i + 1) + ".</b> " + esc(txt) + "</li>";
    }).join("");

    body.innerHTML =
      '<div class="kbt-panel">' +
        '<div style="text-align:center;margin-bottom:12px;">' +
          '<div style="font-size:24px;font-weight:900;color:#FFD700;letter-spacing:1.5px;">KBT</div>' +
          '<div style="font-size:12.5px;font-weight:800;color:#99F6E4;">Kaun Banega Topper</div>' +
          '<div style="font-size:16px;font-weight:900;color:#FFFFFF;margin-top:8px;">📜 ' + esc(tr("rules_title")) + "</div>" +
        "</div>" +
        '<ul style="list-style:none;padding:0;margin:0 0 16px;">' + rulesList + "</ul>" +
        '<button type="button" class="kbt-gold-btn" id="kbtRulesOkBtn">✅ ' + esc(tr("read_rules_btn")) + "</button>" +
        '<div style="margin-top:10px;">' +
          '<button type="button" class="kbt-sec-btn" id="kbtRulesLbBtn">' + esc(tr("top_ranking_btn")) + "</button>" +
        "</div>" +
        '<div style="text-align:center;font-size:11.5px;color:#CBD5E1;margin-top:11px;font-weight:600;">📩 ' + esc(tr("payment_note")) + "</div>" +
      "</div>";

    body.querySelector("#kbtRulesOkBtn").onclick = function () {
      ACTIVE_SCREEN = "LOGIN";
      renderLoginScreen("");
    };
    body.querySelector("#kbtRulesLbBtn").onclick = openLeaderboardFresh;
  }

  function renderLoginScreen(alertMsg) {
    const body = document.getElementById("kbtStageBody");
    if (!body) return;
    const cfg = getEffectiveConfig();
    const gmailMode = Boolean(cfg.gmail_only_login && cfg.google_oauth_client_id);

    const formInner = gmailMode
      ? '<div style="font-size:13px;color:#FEF08A;text-align:center;margin-bottom:12px;font-weight:700;">🔒 ' + esc(tr("gmail_note")) + "</div>" +
        '<div id="kbtGsiButtonWrap" style="display:flex;justify-content:center;margin:12px 0;"></div>' +
        '<div style="margin-top:10px;">' +
          '<label class="kbt-lbl">' + esc(tr("mobile_lbl")) + " (Optional)</label>" +
          '<input type="tel" class="kbt-inp" id="kbtMobInp" maxlength="10" placeholder="98XXXXXXXX" />' +
        "</div>" +
        '<button type="button" class="kbt-gold-btn" id="kbtStartBtn" disabled>' + esc(tr("start_btn")) + "</button>"
      : '<label class="kbt-lbl">📱 ' + esc(tr("mobile_lbl")) + "</label>" +
        '<input type="tel" class="kbt-inp" id="kbtMobInp" maxlength="10" inputmode="numeric" placeholder="98XXXXXXXX" />' +
        '<label class="kbt-lbl">📧 ' + esc(tr("email_lbl")) + "</label>" +
        '<input type="email" class="kbt-inp" id="kbtEmailInp" placeholder="yourname@gmail.com" />' +
        '<button type="button" class="kbt-gold-btn" id="kbtStartBtn">' + esc(tr("start_btn")) + "</button>";

    body.innerHTML =
      '<div class="kbt-panel">' +
        '<div style="text-align:center;margin-bottom:14px;">' +
          '<div style="font-size:22px;font-weight:900;color:#FFD700;letter-spacing:1.5px;">KBT</div>' +
          '<div style="font-size:12px;color:#99F6E4;font-weight:700;">Kaun Banega Topper</div>' +
          '<div style="font-size:16px;font-weight:900;margin-top:8px;">' + esc(tr("login_title")) + "</div>" +
        "</div>" +
        (alertMsg ? ('<div class="kbt-alert-box" id="kbtAlertBox">🚫 ' + esc(alertMsg) + "</div>") : '<div id="kbtAlertBox"></div>') +
        formInner +
        '<div style="margin-top:10px;">' +
          '<button type="button" class="kbt-sec-btn" id="kbtLoginLbBtn">' + esc(tr("top_ranking_btn")) + "</button>" +
        "</div>" +
      "</div>";

    body.querySelector("#kbtLoginLbBtn").onclick = openLeaderboardFresh;

    if (gmailMode) {
      initGoogleSignInButton(cfg.google_oauth_client_id, body.querySelector("#kbtStartBtn"));
    }

    body.querySelector("#kbtStartBtn").onclick = async function (e) {
      const btn = e.currentTarget;
      const mob = (body.querySelector("#kbtMobInp") ? body.querySelector("#kbtMobInp").value : "").replace(/\D/g, "").slice(-10);
      const email = (body.querySelector("#kbtEmailInp") ? body.querySelector("#kbtEmailInp").value : "").trim().toLowerCase();

      if (!gmailMode) {
        if (!/^[6-9]\d{9}$/.test(mob)) { renderLoginScreen(tr("err_mobile")); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { renderLoginScreen(tr("err_email")); return; }
      } else if (!GOOGLE_ID_TOKEN) {
        renderLoginScreen(tr("gmail_note"));
        return;
      }

      btn.disabled = true;
      btn.textContent = "⏳ Verifying...";

      try {
        const res = await apiCall({
          action: "start",
          mobile: mob,
          email: email,
          google_id_token: GOOGLE_ID_TOKEN,
          lang: LANG
        });

        if (!res || !res.ok) {
          let errText = (res && res.message) || "Unable to start KBT.";
          if (res && (res.already_played || res.error_code === "ALREADY_PLAYED_TODAY")) {
            errText = tr("already_played");
          } else if (res && res.error_code === "OUTSIDE_WINDOW") {
            errText = tr("outside_window", { START: res.window_start_ist || cfg.window_start_ist, END: res.window_end_ist || cfg.window_end_ist });
          } else if (res && res.error_code === "SUNDAY_WINNER_DAY") {
            errText = tr("sunday_closed");
          }
          renderLoginScreen(errText);
          return;
        }

        SESSION_TOKEN = res.session_token;
        USER_KEY = res.user_key || "";
        try { if (USER_KEY) localStorage.setItem(LS_USER_KEY, USER_KEY); } catch (e2) {}
        PREFILL_NAME = res.prefill_name || "";
        PREFILL_STATE = res.prefill_state || "";
        WATERMARK_TEXT = (mob ? ("•••" + mob.slice(-4)) : "") + " • " + (email ? email.slice(0, 4) + "***" : "KBT");
        QUIZ_QUESTIONS = Array.isArray(res.questions) ? res.questions : [];
        QUIZ_INDEX = 0;
        QUIZ_ANSWERS = {};
        QUIZ_SUBMITTING = false;
        QUIZ_ACTIVE = true;
        BASELINE_W = window.innerWidth || 360;
        BASELINE_H = window.innerHeight || 640;
        SPLIT_BLOCKED = false;

        ACTIVE_SCREEN = "QUIZ";
        attachAntiCheatListeners();
        startQuizTimer(res.timer_mode || cfg.timer_mode, Number(res.timer_seconds || cfg.timer_seconds || 10), Number(res.overall_seconds || cfg.overall_seconds || 120));
        renderQuizQuestion();
      } catch (err) {
        renderLoginScreen("Network error: " + err.message);
      }
    };
  }

  function initGoogleSignInButton(clientId, startBtn) {
    function mountGsi() {
      if (!window.google || !window.google.accounts || !window.google.accounts.id) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: function (resp) {
          if (resp && resp.credential) {
            GOOGLE_ID_TOKEN = resp.credential;
            if (startBtn) {
              startBtn.disabled = false;
              startBtn.textContent = "✅ Gmail Verified — " + tr("start_btn");
            }
          }
        }
      });
      const wrap = document.getElementById("kbtGsiButtonWrap");
      if (wrap) window.google.accounts.id.renderButton(wrap, { theme: "filled_blue", size: "large", width: 280 });
    }
    if (window.google && window.google.accounts) { mountGsi(); return; }
    const sc = document.createElement("script");
    sc.src = "https://accounts.google.com/gsi/client";
    sc.async = true;
    sc.onload = mountGsi;
    document.head.appendChild(sc);
  }

  // ============================================================================
  // ACTIVE QUIZ ENGINE + DYNAMIC STADIUM LIGHT SHIFT ON LAST 3 SECONDS!
  // ============================================================================
  function setStageUrgentLights(isUrgent) {
    const st = document.getElementById(STAGE_ID);
    if (st) st.classList.toggle("urgent-lights", Boolean(isUrgent));
  }

  function stopQuizTimer() {
    if (QUIZ_TIMER_ID) { clearInterval(QUIZ_TIMER_ID); QUIZ_TIMER_ID = null; }
    setStageUrgentLights(false);
  }

  function startQuizTimer(mode, perQSec, overallSec) {
    stopQuizTimer();
    if (mode === "unlimited") { QUIZ_REMAINING = -1; return; }
    QUIZ_REMAINING = mode === "overall" ? overallSec : perQSec;

    QUIZ_TIMER_ID = setInterval(function () {
      if (!QUIZ_ACTIVE || QUIZ_SUBMITTING) return;
      QUIZ_REMAINING -= 1;
      const isUrg = QUIZ_REMAINING > 0 && QUIZ_REMAINING <= 3;
      setStageUrgentLights(isUrg);
      const ring = document.getElementById("kbtTimerRing");
      if (ring) {
        ring.textContent = Math.max(0, QUIZ_REMAINING) + tr("sec_short");
        ring.classList.toggle("urgent", isUrg);
      }
      if (QUIZ_REMAINING > 0) playTickSound(isUrg);

      if (QUIZ_REMAINING <= 0) {
        setStageUrgentLights(false);
        if (mode === "overall") {
          submitActiveQuiz("OVERALL_TIMEOUT");
        } else if (QUIZ_INDEX + 1 < QUIZ_QUESTIONS.length) {
          QUIZ_INDEX += 1;
          QUIZ_REMAINING = perQSec;
          renderQuizQuestion();
        } else {
          submitActiveQuiz("NONE");
        }
      }
    }, 1000);
  }

  function renderQuizQuestion() {
    const body = document.getElementById("kbtStageBody");
    if (!body || !QUIZ_QUESTIONS.length) return;
    const qObj = QUIZ_QUESTIONS[QUIZ_INDEX];
    if (!qObj) { submitActiveQuiz("NONE"); return; }

    const qText = (qObj.q && (qObj.q[LANG] || qObj.q.en)) || "";
    const opts = (qObj.options && (qObj.options[LANG] || qObj.options.en)) || [];
    const catName = (qObj.category && (qObj.category[LANG] || qObj.category.en)) || "";
    const selectedIdx = QUIZ_ANSWERS[qObj.qid];
    const cfg = getEffectiveConfig();
    const timerTxt = QUIZ_REMAINING < 0 ? "∞" : (QUIZ_REMAINING + tr("sec_short"));
    const letters = ["A", "B", "C", "D"];

    const optsHtml = opts.map(function (optText, idx) {
      const isSel = selectedIdx === idx;
      return (
        '<button type="button" class="kbt-opt-btn' + (isSel ? " selected" : "") + '" data-opt="' + idx + '">' +
          '<span class="kbt-opt-key">' + letters[idx] + "</span>" +
          "<span>" + esc(optText) + "</span>" +
        "</button>"
      );
    }).join("");

    const showManualNext = (cfg.timer_mode === "unlimited" || cfg.timer_mode === "overall");

    body.innerHTML =
      '<div class="kbt-watermark">' + esc(WATERMARK_TEXT + "   " + WATERMARK_TEXT) + "</div>" +
      '<div class="kbt-panel" style="position:relative;z-index:7;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
          '<div>' +
            '<div style="font-size:12px;font-weight:800;color:#FFD700;">' + esc(tr("q_label")) + " " + (QUIZ_INDEX + 1) + " / " + QUIZ_QUESTIONS.length + "</div>" +
            '<div style="font-size:11.5px;color:#99F6E4;font-weight:700;margin-top:2px;">🎯 ' + esc(catName) + "</div>" +
          "</div>" +
          '<div class="kbt-timer-ring' + (QUIZ_REMAINING >= 0 && QUIZ_REMAINING <= 3 ? " urgent" : "") + '" id="kbtTimerRing">' + esc(timerTxt) + "</div>" +
        "</div>" +
        '<div class="kbt-q-box">' + esc(qText) + "</div>" +
        '<div class="kbt-opt-grid">' + optsHtml + "</div>" +
        (showManualNext ? ('<button type="button" class="kbt-gold-btn" id="kbtNextQBtn" style="margin-top:12px;">' + (QUIZ_INDEX + 1 < QUIZ_QUESTIONS.length ? "Next Question →" : "Submit KBT ✓") + "</button>") : "") +
      "</div>" +
      (SPLIT_BLOCKED
        ? '<div class="kbt-split-blocker" id="kbtSplitBlocker">' +
            '<div style="font-size:44px;margin-bottom:10px;">🚫</div>' +
            '<div style="font-size:20px;font-weight:900;color:#FFD700;margin-bottom:8px;">' + esc(tr("split_block_title")) + "</div>" +
            '<div style="font-size:14px;color:#E2E8F0;max-width:360px;line-height:1.55;">' + esc(tr("split_block_msg")) + "</div>" +
          "</div>"
        : "");

    Array.from(body.querySelectorAll("[data-opt]")).forEach(function (b) {
      b.onclick = function () {
        if (SPLIT_BLOCKED || QUIZ_SUBMITTING) return;
        const chosen = parseInt(b.getAttribute("data-opt"), 10);
        QUIZ_ANSWERS[qObj.qid] = chosen;
        playLockSound();
        Array.from(body.querySelectorAll("[data-opt]")).forEach(function (x) {
          x.classList.toggle("selected", parseInt(x.getAttribute("data-opt"), 10) === chosen);
        });
      };
    });

    const nextBtn = body.querySelector("#kbtNextQBtn");
    if (nextBtn) {
      nextBtn.onclick = function () {
        if (QUIZ_INDEX + 1 < QUIZ_QUESTIONS.length) {
          QUIZ_INDEX += 1;
          renderQuizQuestion();
        } else {
          submitActiveQuiz("NONE");
        }
      };
    }
  }

  // ============================================================================
  // ANTI-CHEAT: APP-SWITCH / BACK -> AUTO-SUBMIT | SPLIT-SCREEN -> BLOCK ONLY
  // ============================================================================
  function onVisibilityOrBlur() {
    if (!QUIZ_ACTIVE || QUIZ_SUBMITTING) return;
    if (document.hidden) submitActiveQuiz("APP_SWITCH");
  }

  function onWindowBlur() {
    if (!QUIZ_ACTIVE || QUIZ_SUBMITTING || SPLIT_BLOCKED) return;
    setTimeout(function () {
      if (!QUIZ_ACTIVE || QUIZ_SUBMITTING || SPLIT_BLOCKED) return;
      if (document.hidden || !document.hasFocus()) submitActiveQuiz("EXTERNAL_APP");
    }, 180);
  }

  function onPopStateAntiCheat(ev) {
    if (QUIZ_ACTIVE && !QUIZ_SUBMITTING) {
      if (ev && typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      submitActiveQuiz("BACK_BUTTON");
    } else if (ACTIVE_SCREEN !== "CLOSED") {
      if (ev && typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      closeKbtStage();
    }
  }

  function onResizeSplitCheck() {
    if (!QUIZ_ACTIVE || QUIZ_SUBMITTING) return;
    const cw = window.innerWidth || 360;
    const ch = window.innerHeight || 640;
    const sw = (window.screen && window.screen.availWidth) || BASELINE_W;
    const sh = (window.screen && window.screen.availHeight) || BASELINE_H;

    const shrunkWidth = cw < BASELINE_W * 0.84 || (sw > 0 && cw < sw * 0.80);
    const shrunkHeight = ch < BASELINE_H * 0.78 || (sh > 0 && ch < sh * 0.62);
    const nowBlocked = shrunkWidth || shrunkHeight;
    if (nowBlocked !== SPLIT_BLOCKED) {
      SPLIT_BLOCKED = nowBlocked;
      renderQuizQuestion();
    }
  }

  function attachAntiCheatListeners() {
    document.addEventListener("visibilitychange", onVisibilityOrBlur, true);
    window.addEventListener("blur", onWindowBlur, true);
    window.addEventListener("popstate", onPopStateAntiCheat, true);
    window.addEventListener("resize", onResizeSplitCheck, true);
  }

  function detachAntiCheatListeners() {
    document.removeEventListener("visibilitychange", onVisibilityOrBlur, true);
    window.removeEventListener("blur", onWindowBlur, true);
    window.removeEventListener("popstate", onPopStateAntiCheat, true);
    window.removeEventListener("resize", onResizeSplitCheck, true);
  }

  async function submitActiveQuiz(cheatFlag) {
    if (QUIZ_SUBMITTING) return;
    QUIZ_SUBMITTING = true;
    QUIZ_ACTIVE = false;
    stopQuizTimer();
    detachAntiCheatListeners();

    const body = document.getElementById("kbtStageBody");
    if (body) {
      body.innerHTML =
        '<div class="kbt-intro-wrap">' +
          '<div style="font-size:36px;margin-bottom:10px;">⏳</div>' +
          '<div style="font-size:15px;font-weight:800;color:#FFD700;">' +
            esc(cheatFlag !== "NONE" ? tr("auto_submitting") : "Calculating your official KBT score...") +
          "</div>" +
        "</div>";
    }

    try {
      const res = await apiCall({
        action: "submit",
        session_token: SESSION_TOKEN,
        answers: QUIZ_ANSWERS,
        cheat_flag: cheatFlag || "NONE",
        name: PREFILL_NAME,
        state: PREFILL_STATE
      });
      LAST_RESULT = res;
      if (res && res.user_key) {
        USER_KEY = res.user_key;
        try { localStorage.setItem(LS_USER_KEY, USER_KEY); } catch (e) {}
      }
      if (res && res.leaderboard) {
        SERVER_STATUS = Object.assign({}, SERVER_STATUS || {}, { leaderboard: res.leaderboard });
      }
      ACTIVE_SCREEN = "RESULT";
      renderResultScreen();
    } catch (err) {
      ACTIVE_SCREEN = "LOGIN";
      renderLoginScreen("Submission error: " + err.message);
    }
  }

  // ============================================================================
  // END SCREEN: TODAY MARKS + MON–SAT DAY-WISE + NAME & STATE FORM
  // ============================================================================
  function renderResultScreen() {
    const body = document.getElementById("kbtStageBody");
    if (!body) return;
    const res = LAST_RESULT || {};
    const days = res.weekly_days || {};
    const dayLabels = (I18N[LANG] || I18N.en).days;
    const cfg = getEffectiveConfig();
    const weekMax = Number(cfg.questions_per_quiz || 10) * 6;

    const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const daysHtml = dayOrder.map(function (dKey) {
      const val = days[dKey] == null ? "—" : days[dKey];
      return '<div class="kbt-day-cell"><span>' + esc(dayLabels[dKey] || dKey) + "</span><b>" + esc(val) + "</b></div>";
    }).join("");

    const stateOpts = ['<option value="">' + esc(tr("state_ph")) + "</option>"].concat(
      INDIAN_STATES.map(function (st) {
        const sel = (PREFILL_STATE || res.state) === st ? " selected" : "";
        return '<option value="' + esc(st) + '"' + sel + ">" + esc(st) + "</option>";
      })
    ).join("");

    const myRank = res.leaderboard && res.leaderboard.my_rank ? res.leaderboard.my_rank.rank : null;

    body.innerHTML =
      '<div class="kbt-panel">' +
        '<div style="text-align:center;">' +
          '<div style="font-size:20px;font-weight:900;color:#FFD700;">🎉 ' + esc(tr("end_title")) + "</div>" +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0;">' +
            '<div style="background:rgba(255,215,0,0.14);border:1.5px solid #FFD700;border-radius:12px;padding:10px;">' +
              '<div style="font-size:11px;color:#FEF08A;font-weight:800;">' + esc(tr("today_score")) + "</div>" +
              '<div style="font-size:26px;font-weight:900;color:#FFFFFF;">' + esc(res.today_score || 0) + " / " + esc(res.total_q || cfg.questions_per_quiz) + "</div>" +
            "</div>" +
            '<div style="background:rgba(0,245,212,0.14);border:1.5px solid #00F5D4;border-radius:12px;padding:10px;">' +
              '<div style="font-size:11px;color:#99F6E4;font-weight:800;">' + esc(tr("weekly_total")) + "</div>" +
              '<div style="font-size:26px;font-weight:900;color:#FFFFFF;">' + esc(res.weekly_total || 0) + " / " + weekMax + "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="kbt-days-grid">' + daysHtml + "</div>" +
        (myRank ? ('<div id="kbtResRankLine" style="text-align:center;font-size:13px;font-weight:900;color:#00F5D4;margin-bottom:10px;">🏅 ' + esc(tr("my_rank_label")) + ": #" + myRank + "</div>") : '<div id="kbtResRankLine"></div>') +
        '<div style="border-top:1px solid rgba(0,245,212,0.22);padding-top:12px;margin-top:6px;">' +
          '<div style="font-size:13.5px;font-weight:800;color:#FEF08A;margin-bottom:9px;text-align:center;">' + esc(tr("fill_profile_title")) + "</div>" +
          '<input type="text" class="kbt-inp" id="kbtResName" value="' + esc(PREFILL_NAME || (res.name !== "Topper Aspirant" ? res.name : "")) + '" placeholder="' + esc(tr("name_ph")) + '" />' +
          '<select class="kbt-inp" id="kbtResState">' + stateOpts + "</select>" +
          '<button type="button" class="kbt-gold-btn" id="kbtSaveProfBtn">' + esc(tr("save_profile_btn")) + "</button>" +
          '<div id="kbtSaveMsg" style="text-align:center;font-size:12.5px;font-weight:800;color:#86EFAC;margin-top:7px;"></div>' +
        "</div>" +
        '<div style="margin-top:10px;">' +
          '<button type="button" class="kbt-sec-btn" id="kbtResLbBtn">' + esc(tr("top_ranking_btn")) + "</button>" +
        "</div>" +
        '<div style="text-align:center;margin-top:12px;font-size:12px;font-weight:800;color:#FEF08A;">🏆 ' + esc(tr("sunday_announce")) + "</div>" +
        '<div style="text-align:center;margin-top:4px;font-size:11.2px;color:#CBD5E1;font-weight:600;">📩 ' + esc(tr("payment_note")) + "</div>" +
      "</div>";

    body.querySelector("#kbtSaveProfBtn").onclick = async function (e) {
      const btn = e.currentTarget;
      const nm = (body.querySelector("#kbtResName").value || "").trim();
      const st = (body.querySelector("#kbtResState").value || "").trim();
      if (!nm || !st) { alert(tr("fill_profile_title")); return; }
      btn.disabled = true;
      btn.textContent = "⏳ Saving...";
      try {
        const upd = await apiCall({
          action: "update_profile",
          user_key: res.user_key || USER_KEY,
          week_id: res.week_id || "",
          name: nm,
          state: st
        });
        if (upd && upd.ok) {
          PREFILL_NAME = nm;
          PREFILL_STATE = st;
          if (upd.leaderboard) {
            LAST_RESULT.leaderboard = upd.leaderboard;
            SERVER_STATUS = Object.assign({}, SERVER_STATUS || {}, { leaderboard: upd.leaderboard });
            const rLine = body.querySelector("#kbtResRankLine");
            if (rLine && upd.leaderboard.my_rank) {
              rLine.textContent = "🏅 " + tr("my_rank_label") + ": #" + upd.leaderboard.my_rank.rank;
            }
          }
          body.querySelector("#kbtSaveMsg").textContent = "✅ " + tr("saved_ok");
        }
      } catch (err) {}
      btn.disabled = false;
      btn.textContent = tr("save_profile_btn");
    };

    body.querySelector("#kbtResLbBtn").onclick = openLeaderboardFresh;
  }

  // ============================================================================
  // LEADERBOARD SCREEN (ALWAYS LIVE-FETCHED FROM SERVER!)
  // ============================================================================
  async function openLeaderboardFresh() {
    ACTIVE_SCREEN = "LEADERBOARD";
    renderLeaderboardScreen();
    await refreshServerStatus();
  }

  function renderLeaderboardScreen() {
    const body = document.getElementById("kbtStageBody");
    if (!body) return;
    const isSun = Boolean(SERVER_STATUS && SERVER_STATUS.is_sunday);
    const isLast12h = Boolean(SERVER_STATUS && SERVER_STATUS.is_last_12h_countdown);
    const secsSun = Number((SERVER_STATUS && SERVER_STATUS.secs_to_sunday) || 0);
    const lb = (SERVER_STATUS && SERVER_STATUS.leaderboard) || (LAST_RESULT && LAST_RESULT.leaderboard) || { top10: [], my_rank: null, total_players: 0 };
    const top10 = Array.isArray(lb.top10) ? lb.top10 : [];
    const myRank = lb.my_rank || null;
    const cfg = getEffectiveConfig();
    const weekMax = Number(cfg.questions_per_quiz || 10) * 6;

    const rowsHtml = top10.length
      ? top10.map(function (p) {
          const isTop1 = p.rank === 1;
          const medal = p.rank === 1 ? "👑 #1" : (p.rank === 2 ? "🥈 #2" : (p.rank === 3 ? "🥉 #3" : ("#" + p.rank)));
          return (
            '<div class="kbt-lb-row' + (isTop1 ? " rank1" : "") + '">' +
              '<div>' +
                '<div class="kbt-lb-name">' + medal + " &nbsp;" + esc(p.name) + "</div>" +
                '<div class="kbt-lb-state">📍 ' + esc(p.state) + (p.achieved_at_ist ? (" • " + esc(p.achieved_at_ist)) : "") + "</div>" +
              "</div>" +
              '<div class="kbt-lb-score">' + esc(p.total_marks) + " / " + weekMax + "</div>" +
            "</div>"
          );
        }).join("")
      : '<div style="text-align:center;padding:22px;color:#CBD5E1;font-weight:700;">' + esc(tr("no_players")) + "</div>";

    const countdownBanner = isLast12h && secsSun > 0
      ? '<div style="background:rgba(255,215,0,0.18);border:1.5px solid #FFD700;border-radius:11px;padding:9px;text-align:center;margin-bottom:12px;font-weight:900;color:#FEF08A;" id="kbtModalCountdown">⏳ ' + esc(tr("countdown_prefix")) + " " + formatHMS(secsSun) + "</div>"
      : "";

    const myRankPill = myRank
      ? '<button type="button" class="kbt-sec-btn" id="kbtMyRankPeekBtn" style="margin-bottom:11px;">🎯 ' + esc(tr("my_rank_label")) + ": #" + esc(myRank.rank) + " (" + esc(myRank.total_marks) + "/" + weekMax + ") — " + esc(tr("tap_peek")) + "</button>"
      : "";

    body.innerHTML =
      '<div class="kbt-panel">' +
        '<div style="text-align:center;margin-bottom:12px;">' +
          '<div style="font-size:20px;font-weight:900;color:#FFD700;">' + esc(isSun ? tr("sunday_board_title") : tr("leaderboard_title")) + "</div>" +
          '<div style="font-size:12px;color:#99F6E4;font-weight:700;margin-top:3px;">🏆 ' + esc(tr("prize_badge", { PRIZE: cfg.prize_inr })) + "</div>" +
        "</div>" +
        countdownBanner +
        myRankPill +
        "<div>" + rowsHtml + "</div>" +
        '<div style="text-align:center;margin-top:12px;font-size:11.8px;color:#FEF08A;font-weight:700;">📩 ' + esc(tr("payment_note")) + "</div>" +
        (!isSun ? ('<button type="button" class="kbt-gold-btn" id="kbtLbPlayBtn" style="margin-top:12px;">' + esc(tr("play_cta")) + "</button>") : "") +
      "</div>";

    const peekBtn = body.querySelector("#kbtMyRankPeekBtn");
    if (peekBtn && myRank) {
      peekBtn.onclick = function () {
        const old = document.getElementById("kbtRankPeekToast");
        if (old) old.remove();
        const toast = document.createElement("div");
        toast.id = "kbtRankPeekToast";
        toast.className = "kbt-peek-toast";
        toast.innerHTML =
          '<div>' +
            '<div style="font-size:11px;color:#FEF08A;font-weight:800;">' + esc(tr("my_rank_label")) + " (3s Preview)</div>" +
            '<div style="font-size:17px;font-weight:900;">#' + esc(myRank.rank) + " &nbsp;" + esc(myRank.name) + " (" + esc(myRank.state) + ")</div>" +
          "</div>" +
          '<div style="font-size:18px;font-weight:900;color:#FFD700;">' + esc(myRank.total_marks) + "/" + weekMax + "</div>";
        const stg = document.getElementById(STAGE_ID);
        if (stg) stg.appendChild(toast);
        setTimeout(function () { if (toast && toast.parentNode) toast.parentNode.removeChild(toast); }, 3000);
      };
    }

    const playBtn = body.querySelector("#kbtLbPlayBtn");
    if (playBtn) {
      playBtn.onclick = function () {
        ACTIVE_SCREEN = "RULES";
        renderRulesScreen();
      };
    }
  }

  // ============================================================================
  // STATUS SYNC & 1-SECOND COUNTDOWN TICKER
  // ============================================================================
  async function refreshServerStatus() {
    try {
      const res = await apiCall({ action: "status", user_key: USER_KEY });
      if (res && res.ok) {
        SERVER_STATUS = res;
        renderHomepageCard();
        if (ACTIVE_SCREEN === "LEADERBOARD") renderLeaderboardScreen();
      }
    } catch (e) {}
  }

  function startGlobalCountdownTicker() {
    if (COUNTDOWN_TICK_ID) return;
    COUNTDOWN_TICK_ID = setInterval(function () {
      if (!SERVER_STATUS) return;
      if (SERVER_STATUS.secs_to_sunday > 0) {
        SERVER_STATUS.secs_to_sunday -= 1;
        const c1 = document.getElementById("kbtCardCountdown");
        const c2 = document.getElementById("kbtModalCountdown");
        if (c1) c1.textContent = "⏳ " + formatHMS(SERVER_STATUS.secs_to_sunday);
        if (c2) c2.textContent = "⏳ " + tr("countdown_prefix") + " " + formatHMS(SERVER_STATUS.secs_to_sunday);
      } else if (SERVER_STATUS.secs_until_window_open > 0) {
        SERVER_STATUS.secs_until_window_open -= 1;
        const c1 = document.getElementById("kbtCardCountdown");
        if (c1) c1.textContent = "⏰ " + formatHMS(SERVER_STATUS.secs_until_window_open);
      }
    }, 1000);
  }

  function bootIdle() {
    if (/admin/i.test(window.location.pathname || "")) return;
    injectStyles();
    window.fetch(CONFIG_URL + "?t=" + Math.floor(Date.now() / 300000), { cache: "default" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (cfg) {
        LOCAL_CFG = cfg || {};
        renderHomepageCard();
        // Re-check once after late dynamic sections settle
        setTimeout(renderHomepageCard, 900);
        startGlobalCountdownTicker();
        if (getApiUrl()) refreshServerStatus();
      })
      .catch(function () {
        LOCAL_CFG = {};
        renderHomepageCard();
      });
  }

  function scheduleBoot() {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(bootIdle, { timeout: 2200 });
    } else {
      setTimeout(bootIdle, 550);
    }
  }

  if (document.readyState === "complete") scheduleBoot();
  else window.addEventListener("load", scheduleBoot, { once: true });
})();
