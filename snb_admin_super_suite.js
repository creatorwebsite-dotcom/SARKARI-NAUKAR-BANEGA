/**
 * Sarkari Naukar Banega — Admin Super Suite v6.2 (Auto 6-AI Pending Review Queue + Sticky Close + Device Back + Master Engine)
 * =======================================================================
 * Replace ENTIRE `snb_admin_super_suite.js` in GitHub repo root with this v6.0 file.
 * Zero edits needed in `admin.html`!
 *
 * V6.0 COMPLETE POINT-TO-POINT FIXES (100% REAL DATA, ZERO DUMMY/HARDCODED SAMPLES):
 *   1. TODAY TRENDING 100% CLEAN & SEPARATED:
 *        - Hides `Top 6 Trending Forms Editor` & `Website 6 Main & Custom Category Boxes Inspector`
 *          when `Today Trending` is open (they stay strictly in `6 Trending & 6 Boxes`).
 *        - Eliminates duplicate fallback grid above native 2-Day Date Columns.
 *        - Crystal-clear Visual Legend & Badges:
 *            * Light Green Card = `✅ Already Live Published • <Category>`
 *            * Creamy/Amber Card = `🔥 Super Hot (Last 2h) • Not Yet Published`
 *            * White Card = Regular Trend (Not Yet Published)
 *   2. TODAY TRENDING -> `Send to Smart Scraper` -> AUTO 6-AI REAL-TIME SCRAPE + EDITABLE REVIEW + INSTANT LIVE PUBLISH:
 *        - Clicking `Send to Smart Scraper` automatically opens `Manually Scrap Review`, fills
 *          Title/Category/Source URL, and AUTO-STARTS 6-AI Real-Time Scraping (Agentic + Narrow +
 *          Generative + Skydive + Devine + LLM via `SNB Bridge LIVE v3.0`)!
 *        - Renders full editable boxes for all real scraped dates, fees, age, vacancies, eligibility,
 *          pattern, syllabus, roadmap & official PDF/Apply links.
 *        - `🚀 Publish Live to Website Instantly` commits directly to GitHub repo JSONs (prepended
 *          at index 0 with exact IST timestamp) + broadcasts instant live update to `index.html`!
 *   3. EDIT POST & LIVE CHANGE INSTANT SYNC:
 *        - Hooks `Add / Edit Post` & `All Live Posts` Publish/Edit/Delete actions to push live
 *          broadcasts (`BroadcastChannel("snb_live_data_sync")`), refresh canonical counts, and
 *          keep `index.html` synced in real time.
 *   4. SINGLE-SOURCE-OF-TRUTH LIVE PUBLISHED COUNTING (ZERO 261 vs 204 MISMATCH):
 *        - Never double-counts `jobs_database.json` + `data.json` + split files!
 *        - Syncs exact live published count across Top Sync Bar, Dashboard KPI Card, Sidebar
 *          `All Live Posts` badge, and `Manage All Posts` (`SHOWING X POSTS`).
 *   5. ALL LIVE POSTS -> LATEST PUBLISHED POST ALWAYS ON TOP (ANY CATEGORY):
 *        - Automatically sorts `All Live Posts` newest-first across ALL categories with a clean
 *          `🕒 Latest Published First` toggle & `🆕 LATEST` badge so you immediately see the most
 *          recently published post at Row #1.
 *   6. SCREEN VISIBILITY CONTROL -> STICKY ALWAYS-VISIBLE `✕ Close` BUTTON + REAL INSTANT TRIGGERS:
 *        - Sticky Top Header (`✕ Close` + `💾 Save to GitHub`) & Sticky Bottom Bar (`✕ Close`)
 *          stay 100% visible while scrolling all 90+ elements on mobile.
 *   7. KBT WEEKLY LEADERBOARD & WINNER LIST -> INLINE `✏️ Edit` & `🗑️ Delete` (Name, Score, Date):
 *        - Adds uniform `✏️ Edit` & `🗑️ Delete` controls on EVERY row of KBT Leaderboard,
 *          Submissions & Winner list, executing real POST updates to `SNB KBT Backend LIVE`.
 *   8. ZERO-BLANK-GAP KBT `✕ Back to Admin` (surgical restore from v5.2 preserved).
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUPER_SUITE_V62__) return;
  window.__SNB_ADMIN_SUPER_SUITE_V62__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V61__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V60__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V52__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V51__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V50__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V40__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V30__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V20__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V11__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V1__ = true;

  const VERSION_TAG = "v6.2";
  const REPO_OWNER = "creatorwebsite-dotcom";
  const REPO_NAME = "SARKARI-NAUKAR-BANEGA";
  const REPO_BRANCH = "main";
  const VIS_CFG_FILE = "snb_visibility_config.json";
  const LS_VIS_KEY = "snb_visibility_config_live_v1";
  const LS_DISCOVERED_KEY = "snb_discovered_main_elements_v1";
  const LS_VAULT_KEY = "snb_master_credentials_vault_v1";
  const LS_GH_TOKEN_KEY = "snb_super_gh_pat_v1";
  const LS_BRIDGE_URL_KEY = "snb_realtime_bridge_url_v1";
  const LS_GEMINI_KEY = "snb_master_gemini_key_v1";
  const LS_KBT_URL_KEY = "snb_kbt_backend_url_v1";
  const LS_KBT_PIN_KEY = "snb_kbt_admin_pin_v1";
  const LS_LIVE_SYNC_PING_KEY = "snb_live_data_sync_ping_v1";
  const LS_RECENT_PUBLISH_LOG = "snb_recent_publish_timestamps_v1";
  const STYLE_ID = "snbAdminSuperSuiteCssV62";

  const POST_SECTIONS = [
    { key: "qualification", label: "POST-WISE QUALIFICATION & ELIGIBILITY" },
    { key: "selection", label: "SELECTION PROCESS STAGES" },
    { key: "exam_pattern", label: "EXAM PATTERN & MARKING SCHEME" },
    { key: "highlights", label: "KEY MARKING & EXAM HIGHLIGHTS" },
    { key: "roadmap_90", label: "90-DAY MASTER PREPARATION TO-DO ROADMAP" },
    { key: "revision_30", label: "FINAL 30-DAY ADMIT CARD REVISION & EXAM HALL TO-DO LIST" }
  ];

  const MAIN_SCREEN_GROUPS = [
    {
      group: "Top Header, Search & Filter Buttons",
      items: [
        { key: "top_breaking_ticker", label: "Breaking News Ticker" },
        { key: "top_language_btn", label: "Language Button (English / Hindi / Marathi)" },
        { key: "top_state_filter", label: "All States Filter Dropdown" },
        { key: "top_job_filter", label: "All Jobs Filter Dropdown" },
        { key: "top_streak_banner", label: "10-Day Streak Premium Unlock Bar" },
        { key: "top_eligible_btn", label: "Check My Eligible Jobs Today Button" },
        { key: "top_closing_soon_btn", label: "Closing Soon Alert (Near 7 Days) Button" },
        { key: "top_search_bar", label: "Main Search Bar (Search for Job, Result...)" },
        { key: "top_trending_forms", label: "Trending Forms Strip" },
        { key: "top_theme_btn", label: "Theme Switcher Button (Official Teal)" }
      ]
    },
    {
      group: "Category Boxes (6+ Categories)",
      items: [
        { key: "cat_latest_jobs", label: "Latest Jobs Category Box" },
        { key: "cat_result", label: "Result Category Box" },
        { key: "cat_admit_card", label: "Admit Card Category Box" },
        { key: "cat_answer_key", label: "Answer Key Category Box" },
        { key: "cat_syllabus", label: "Syllabus Category Box" },
        { key: "cat_admission", label: "Admission Category Box" },
        { key: "cat_cutoff", label: "Cut-Off Category Box" },
        { key: "cat_exam_analysis", label: "Exam Analysis Category Box" }
      ]
    },
    {
      group: "KBT, Books & Study Hubs",
      items: [
        { key: "hub_kbt_card", label: "KBT — Kaun Banega Topper Bar" },
        { key: "hub_two_aspirants_book", label: "Two Aspirants, One Seat (50 Lessons) Book Box" },
        { key: "hub_books_vip", label: "10 Books & VIP Hub Box" },
        { key: "hub_daily_gk", label: "Daily 10 GK / Current Affairs Hub" },
        { key: "hub_editorial_digest", label: "Editorial Digest Hub" }
      ]
    },
    {
      group: "Useful Tools & 8+ Preparation Tools",
      items: [
        { key: "tools_hub_master", label: "Entire Useful Tools & Preparation Hub Box" },
        { key: "tool_photo_resize", label: "Tool 1: Photo Resize / Image Compressor" },
        { key: "tool_signature_resize", label: "Tool 2: Signature Resizer" },
        { key: "tool_age_calculator", label: "Tool 3: Age Calculator" },
        { key: "tool_pdf_tools", label: "Tool 4: PDF Merger / Converter Tool" },
        { key: "tool_cutoff_predictor", label: "Tool 5: Cut-Off Predictor Tool" },
        { key: "tool_eligible_finder", label: "Tool 6: Eligible Jobs Finder Tool" },
        { key: "tool_exam_tracker", label: "Tool 7: Exam Tracker / Calendar Tool" },
        { key: "tool_typing_autofill", label: "Tool 8: Auto-Fill / Resume / Typing Tool" }
      ]
    },
    {
      group: "Social Media, Ads & Legal",
      items: [
        { key: "social_bar_all", label: "Entire Social Channels Section" },
        { key: "social_whatsapp", label: "WhatsApp Button" },
        { key: "social_telegram", label: "Telegram Button" },
        { key: "social_youtube", label: "YouTube Button" },
        { key: "social_instagram", label: "Instagram Button" },
        { key: "ads_sponsors", label: "Ads & Sponsor Banners" },
        { key: "legal_disclaimer", label: "Disclaimer Box / Text" },
        { key: "legal_footer", label: "Website Footer & Legal Links" }
      ]
    }
  ];

  // Ordered priority: Split files are canonical in Split-JSON v2.0; fallback to data.json only if split files don't exist
  const SPLIT_CATEGORY_FILES = [
    { file: "latest_jobs.json", cat: "Latest Job", catCode: "LATEST_JOBS" },
    { file: "results.json", cat: "Result", catCode: "RESULTS" },
    { file: "admit_cards.json", cat: "Admit Card", catCode: "ADMIT_CARDS" },
    { file: "answer_key.json", cat: "Answer Key", catCode: "ANSWER_KEY" },
    { file: "syllabus.json", cat: "Syllabus", catCode: "SYLLABUS" },
    { file: "admission.json", cat: "Admission", catCode: "ADMISSION" },
    { file: "cutoff.json", cat: "Cut-Off", catCode: "CUTOFF" },
    { file: "exam_analysis.json", cat: "Exam Analysis", catCode: "EXAM_ANALYSIS" }
  ];
  const MONOLITH_JSON_FILES = ["data.json", "jobs_database.json"];
  const EXCLUDE_JSON_RE = /(editorial|daily_gk|gk_|kbt_|visibility|trending|trend_|books|vip_|cutoff_pred|predictor|analytics|alert_log|logs|review|trash|draft|backup|archive|hashes|smart_review|schema|manifest|package|config|ads|social)/i;

  const NEWS_NOISE_RE = /\b(News18|Jagran\s*Josh|Jagranjosh|CareerIndia|FreeJobAlert|Freejobalert|GoogleTrendsIN|Google\s*News|LiveMint|Mint|Hindustan\s*Times|Times\s*of\s*India|NDTV|ABP\s*Live|Zee\s*News|India\s*Today|Indian\s*Express|The\s*Hindu|Sarkari\s*Result|Scrap(?:ed|ing)?\s*Fetch|Smart\s*Scraper|AI\s*Generated)\b/gi;
  const CLICKBAIT_TAIL_RE = /[:|–—-]\s*(Check\s+Download\s+Steps.*|Why\s+Your\s+Download\s+Link.*|Direct\s+Link\s+Here.*|Check\s+Details.*|Know\s+How\s+to.*|Live\s+Updates.*|Latest\s+News.*)$/i;

  const LIVE_POST_MAP = new Map();
  let LIVE_POSTS = [];
  let NATIVE_CANONICAL_LIVE_COUNT = 0; // Exact count observed from admin.html's own Live Published table/data!
  let VIS_CFG = {
    schema_version: "1.0",
    updated_at_ist: "",
    realtime_scraper_bridge_url: "",
    hidden_main_elements: {},
    custom_main_selectors: [],
    discovered_elements: [],
    post_section_overrides: {}
  };
  let ACTIVE_ENRICH_CONTEXT = null;
  let LAST_SCRAPED_POST = null;
  const TRENDING_REVIEW_QUEUE_FILE = "snb_trending_review_queue.json";
  let AUTO_REVIEW_QUEUE_DATA = { items: [], last_synced_ist: "", total_pending_review: 0, remaining_unpublished_backlog: 0 };
  let TREND_FILTER_STATE = { liveStatus: "all", freshness: "all" };
  let VIS_FILTER_STATE = { search: "", group: "all", onlyHidden: false };
  let LATEST_FIRST_SORT_ENABLED = true;
  let LAST_VIS_TAP_TS = 0;
  let VIS_MODAL_HISTORY_PUSHED = false;
  let KBT_HISTORY_PUSHED = false;
  let IGNORE_NEXT_POPSTATE = false;
  let PREV_BODY_OVERFLOW = "";
  let PREV_HTML_OVERFLOW = "";
  let VIS_VV_HANDLER = null;

  // ============================================================================
  // UNIFIED PERMANENT CREDENTIAL VAULT (`window.SNB_VAULT`)
  // ============================================================================
  function cleanSecretStr(s) {
    return String(s == null ? "" : s).replace(/[\r\n\t\s]+/g, "").trim();
  }

  function maskSecretPreview(s, isUrl) {
    const clean = cleanSecretStr(s);
    if (!clean) return "Not Set";
    if (isUrl) return clean.length <= 44 ? clean : (clean.slice(0, 30) + "..." + clean.slice(-14));
    if (clean.length <= 10) return "••••••";
    return clean.slice(0, 5) + "••••••••" + clean.slice(-4);
  }

  function readVault() {
    const v = { github_pat: "", gemini_key: "", bridge_url: "", kbt_url: "", kbt_pin: "SNB2026ADMIN" };
    try {
      const raw = JSON.parse(localStorage.getItem(LS_VAULT_KEY) || "null");
      if (raw && typeof raw === "object") {
        if (raw.github_pat) v.github_pat = cleanSecretStr(raw.github_pat);
        if (raw.gemini_key) v.gemini_key = cleanSecretStr(raw.gemini_key);
        if (raw.bridge_url) v.bridge_url = cleanSecretStr(raw.bridge_url);
        if (raw.kbt_url) v.kbt_url = cleanSecretStr(raw.kbt_url);
        if (raw.kbt_pin) v.kbt_pin = cleanSecretStr(raw.kbt_pin);
      }
    } catch (e) {}
    try {
      if (!v.github_pat) {
        const p1 = cleanSecretStr(localStorage.getItem(LS_GH_TOKEN_KEY));
        if (p1.length > 12) v.github_pat = p1;
      }
      if (!v.bridge_url) {
        const b1 = cleanSecretStr(localStorage.getItem(LS_BRIDGE_URL_KEY));
        if (b1.startsWith("https://")) v.bridge_url = b1;
      }
      if (!v.gemini_key) {
        const g1 = cleanSecretStr(localStorage.getItem(LS_GEMINI_KEY));
        if (g1.length > 16) v.gemini_key = g1;
      }
      if (!v.kbt_url) {
        const k1 = cleanSecretStr(localStorage.getItem(LS_KBT_URL_KEY));
        if (k1.startsWith("https://")) v.kbt_url = k1;
      }
      const kp = cleanSecretStr(localStorage.getItem(LS_KBT_PIN_KEY));
      if (kp) v.kbt_pin = kp;

      // Auto-harvest from admin.html's existing localStorage keys (zero duplication!)
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const val = String(localStorage.getItem(k) || "").trim();
        if (!val || val.length > 8000) continue;
        if (!v.github_pat) {
          const pm = val.match(/(ghp_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/);
          if (pm) v.github_pat = cleanSecretStr(pm[1]);
        }
        if (!v.gemini_key) {
          const gm = val.match(/(AIza[0-9A-Za-z_\-]{30,}|AQ\.[0-9A-Za-z_\-]{25,})/);
          if (gm) v.gemini_key = cleanSecretStr(gm[1]);
        }
        if (!v.kbt_url && /kbt/i.test(k)) {
          const km = val.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec/);
          if (km) v.kbt_url = cleanSecretStr(km[0]);
        }
        if (!v.bridge_url && /(bridge|scraper|enrich)/i.test(k) && !/kbt/i.test(k)) {
          const bm = val.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec/);
          if (bm) v.bridge_url = cleanSecretStr(bm[0]);
        }
      }
    } catch (e) {}
    return v;
  }

  function saveVault(patch) {
    const cur = readVault();
    if (patch.github_pat != null && cleanSecretStr(patch.github_pat)) cur.github_pat = cleanSecretStr(patch.github_pat);
    if (patch.gemini_key != null && cleanSecretStr(patch.gemini_key)) cur.gemini_key = cleanSecretStr(patch.gemini_key);
    if (patch.bridge_url != null && cleanSecretStr(patch.bridge_url)) cur.bridge_url = cleanSecretStr(patch.bridge_url);
    if (patch.kbt_url != null && cleanSecretStr(patch.kbt_url)) cur.kbt_url = cleanSecretStr(patch.kbt_url);
    if (patch.kbt_pin != null && cleanSecretStr(patch.kbt_pin)) cur.kbt_pin = cleanSecretStr(patch.kbt_pin);
    try {
      localStorage.setItem(LS_VAULT_KEY, JSON.stringify(cur));
      if (cur.github_pat) localStorage.setItem(LS_GH_TOKEN_KEY, cur.github_pat);
      if (cur.bridge_url) localStorage.setItem(LS_BRIDGE_URL_KEY, cur.bridge_url);
      if (cur.gemini_key) localStorage.setItem(LS_GEMINI_KEY, cur.gemini_key);
      if (cur.kbt_url) localStorage.setItem(LS_KBT_URL_KEY, cur.kbt_url);
      if (cur.kbt_pin) localStorage.setItem(LS_KBT_PIN_KEY, cur.kbt_pin);
    } catch (e) {}
    syncVaultToVisibleInputs();
    return cur;
  }

  window.SNB_VAULT = { read: readVault, save: saveVault };

  function syncVaultToVisibleInputs() {
    const v = readVault();
    const inputs = document.querySelectorAll("input[type='password'], input[type='text'], input[type='url']");
    for (let i = 0; i < inputs.length; i++) {
      const el = inputs[i];
      if (document.activeElement === el) continue;
      if ((el.value || "").trim().length >= 16) continue;
      const hint = ((el.id || "") + " " + (el.name || "") + " " + (el.placeholder || "")).toLowerCase();
      if (v.github_pat && /(ghp_|github.*pat|github.*token|personal\s*access\s*token)/i.test(hint)) {
        el.value = v.github_pat;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (v.gemini_key && /(gemini.*key|ai.*api.*key|aiza)/i.test(hint)) {
        el.value = v.gemini_key;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (v.bridge_url && /(bridge.*url|scraper.*exec|\/exec)/i.test(hint) && !/kbt/i.test(hint)) {
        el.value = v.bridge_url;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  }

  function installVaultAutoCapture() {
    document.addEventListener("change", function (ev) {
      const el = ev.target;
      if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
      const val = cleanSecretStr(el.value);
      if (val.length < 16) return;
      const hint = ((el.id || "") + " " + (el.name || "") + " " + (el.placeholder || "")).toLowerCase();
      if (/^(ghp_|github_pat_)[A-Za-z0-9_]{16,}$/.test(val)) saveVault({ github_pat: val });
      else if (/^(AIza[0-9A-Za-z_\-]{30,}|AQ\.[0-9A-Za-z_\-]{25,})$/.test(val)) saveVault({ gemini_key: val });
      else if (/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(val)) {
        if (/kbt/i.test(hint)) saveVault({ kbt_url: val });
        else saveVault({ bridge_url: val });
      }
    }, true);
  }

  // ============================================================================
  // CORE HELPERS, LIVE PUBLISH TIMESTAMP LOG & TOAST
  // ============================================================================
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function normKey(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 96);
  }

  function nowIstStr() {
    try { return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true }) + " IST"; }
    catch (e) { return new Date().toISOString(); }
  }

  function readRecentPublishTimestamps() {
    try { return JSON.parse(localStorage.getItem(LS_RECENT_PUBLISH_LOG) || "{}") || {}; }
    catch (e) { return {}; }
  }

  function recordPublishedTimestamp(title) {
    const k = normKey(cleanOfficialTitle(title));
    if (!k) return;
    const map = readRecentPublishTimestamps();
    map[k] = Date.now();
    // Keep last 300 entries
    const keys = Object.keys(map);
    if (keys.length > 300) {
      keys.sort(function (a, b) { return map[b] - map[a]; }).slice(300).forEach(function (oldK) { delete map[oldK]; });
    }
    try { localStorage.setItem(LS_RECENT_PUBLISH_LOG, JSON.stringify(map)); } catch (e) {}
  }

  function broadcastLivePortalChange(actionType, payload) {
    const msg = { type: "SNB_LIVE_DATA_CHANGED", action: actionType || "publish", ts: Date.now(), ist: nowIstStr(), payload: payload || null };
    try { localStorage.setItem(LS_LIVE_SYNC_PING_KEY, JSON.stringify(msg)); } catch (e) {}
    try {
      const bc = new BroadcastChannel("snb_live_data_sync");
      bc.postMessage(msg);
    } catch (e) {}
  }

  let _toastTimer = null;
  function showQuickToast(msg, isWarn) {
    let t = document.getElementById("snbQuickTapToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "snbQuickTapToast";
      document.body.appendChild(t);
    }
    t.style.background = isWarn ? "#B45309" : "#0F766E";
    t.textContent = msg;
    t.style.display = "block";
    if (_toastTimer) clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { if (t) t.style.display = "none"; }, 2400);
  }

  function cleanOfficialTitle(rawTitle) {
    return String(rawTitle || "")
      .replace(NEWS_NOISE_RE, "")
      .replace(/\bLIVE\s*[:|-]\s*/gi, "")
      .replace(CLICKBAIT_TAIL_RE, "")
      .replace(/\s+[\-|–—|]\s+[A-Za-z0-9\.\s]{2,28}$/g, "")
      .replace(/\s{2,}/g, " ")
      .replace(/^[\-–—:|,\s]+|[\-–—:|,\s]+$/g, "")
      .trim();
  }

  function detectIntent(title, hintCat) {
    const blob = (String(title || "") + " " + String(hintCat || "")).toLowerCase();
    if (/admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation/.test(blob)) return { category: "Admit Card", catCode: "ADMIT_CARDS", file: "admit_cards.json", intent: "admit_card" };
    if (/answer\s*key|response\s*sheet/.test(blob)) return { category: "Answer Key", catCode: "ANSWER_KEY", file: "answer_key.json", intent: "answer_key" };
    if (/cut[\s-]*off|cutoff/.test(blob)) return { category: "Cut-Off", catCode: "CUTOFF", file: "cutoff.json", intent: "cutoff" };
    if (/exam\s*analysis|shift\s*\d|memory\s*based/.test(blob)) return { category: "Exam Analysis", catCode: "EXAM_ANALYSIS", file: "exam_analysis.json", intent: "exam_analysis" };
    if (/\bresult\b|merit\s*list|score\s*card|scorecard|shortlist/.test(blob)) return { category: "Result", catCode: "RESULTS", file: "results.json", intent: "result" };
    if (/admission|counselling|counseling|correction\s*window|cmat|clat|neet|jee|cuet|cet/.test(blob)) return { category: "Admission", catCode: "ADMISSION", file: "admission.json", intent: "admission" };
    if (/syllabus|exam\s*pattern/.test(blob)) return { category: "Syllabus", catCode: "SYLLABUS", file: "syllabus.json", intent: "syllabus" };
    return { category: "Latest Job", catCode: "LATEST_JOBS", file: "latest_jobs.json", intent: "latest_job" };
  }

  function mapCategoryToSplitInfo(catLabel) {
    const s = String(catLabel || "").toLowerCase();
    if (/admit/.test(s)) return SPLIT_CATEGORY_FILES[2];
    if (/result/.test(s)) return SPLIT_CATEGORY_FILES[1];
    if (/answer/.test(s)) return SPLIT_CATEGORY_FILES[3];
    if (/syllab/.test(s)) return SPLIT_CATEGORY_FILES[4];
    if (/admis/.test(s)) return SPLIT_CATEGORY_FILES[5];
    if (/cut.?off/.test(s)) return SPLIT_CATEGORY_FILES[6];
    if (/analys/.test(s)) return SPLIT_CATEGORY_FILES[7];
    return SPLIT_CATEGORY_FILES[0];
  }

  const STOP_WORDS = new Set([
    "the", "for", "and", "out", "live", "download", "check", "today", "apply", "online",
    "exam", "pdf", "link", "steps", "opens", "window", "official", "here", "direct",
    "notification", "updates", "news", "from", "with", "your", "might", "missing", "why",
    "make", "required", "changes", "how", "details", "date", "dates", "soon", "now",
    "vacancies", "vacancy", "posts", "post", "recruitment", "released", "declared",
    "available", "website", "portal", "wise", "level", "list", "merit", "hall", "ticket",
    "card", "admit", "result", "results", "key", "answer", "cut", "off", "cutoff",
    "score", "form", "application", "last", "day", "left", "days", "new", "latest", "test", "final"
  ]);

  function tokenizeExamEntities(title) {
    let s = cleanOfficialTitle(title).replace(/[^\x20-\x7E]+/g, " ").toLowerCase();
    s = s
      .replace(/\bunder\s*graduate\b|\bundergraduate\b/g, "ug")
      .replace(/\bpost\s*graduate\b|\bpostgraduate\b/g, "pg")
      .replace(/\bjunior\s*associate\b/g, "clerk")
      .replace(/\bprobationary\s*officer\b/g, "po")
      .replace(/\bcbt[\s-]*1\b/g, "cbt1")
      .replace(/\bcbt[\s-]*2\b/g, "cbt2")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[a-z0-9-]+\.(gov|nic|ac|org|com|in)(\.[a-z]{2})?/g, " ")
      .replace(/[^a-z0-9\s]/g, " ");
    return Array.from(new Set(s.split(/\s+/).filter(function (w) {
      return w.length >= 2 && !STOP_WORDS.has(w) && !/^(202[0-9]|2030)$/.test(w) && !/^\d{3,}$/.test(w);
    })));
  }

  function extractYear(title) {
    const m = String(title || "").match(/\b(202[4-9])\b/);
    return m ? m[1] : "";
  }

  async function fetchWithTimeout(url, options, ms) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 15000) : null;
    try {
      const opts = Object.assign({}, options || {});
      if (ctrl) opts.signal = ctrl.signal;
      return await fetch(url, opts);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // ============================================================================
  // REAL GITHUB API READ / WRITE (100% REAL PERSISTENCE TO LIVE WEBSITE)
  // ============================================================================
  async function githubGetJson(filePath) {
    const token = cleanSecretStr(readVault().github_pat);
    if (!token) return { ok: false, reason: "NO_TOKEN" };
    const apiBase = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}?ref=${REPO_BRANCH}&t=${Date.now()}`;
    try {
      const r = await fetchWithTimeout(apiBase, {
        headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
      }, 12000);
      if (!r.ok) return { ok: false, status: r.status };
      const meta = await r.json();
      const rawText = decodeURIComponent(escape(atob((meta.content || "").replace(/\s+/g, ""))));
      return { ok: true, sha: meta.sha, data: JSON.parse(rawText) };
    } catch (e) {
      return { ok: false, reason: String(e && e.message ? e.message : e) };
    }
  }

  async function githubCommitJson(filePath, objData, commitMsg, knownSha) {
    const token = cleanSecretStr(readVault().github_pat);
    if (!token) return { ok: false, reason: "NO_TOKEN" };
    const apiBase = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;
    const headers = {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    try {
      let sha = knownSha;
      if (!sha) {
        try {
          const getR = await fetchWithTimeout(apiBase + "?ref=" + REPO_BRANCH + "&t=" + Date.now(), { headers: headers }, 12000);
          if (getR.ok) sha = (await getR.json()).sha;
        } catch (e) {}
      }

      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(objData, null, 2))));
      const putR = await fetchWithTimeout(apiBase, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({ message: commitMsg || ("SNB Live Sync: " + filePath), content: b64, branch: REPO_BRANCH, sha: sha })
      }, 18000);

      if (!putR.ok) {
        const errTxt = await putR.text().catch(function () { return ""; });
        if (putR.status === 401) return { ok: false, reason: "Invalid/Expired GitHub PAT (HTTP 401)" };
        if (putR.status === 403) return { ok: false, reason: "GitHub PAT lacks repo write permission (HTTP 403)" };
        return { ok: false, reason: "HTTP " + putR.status + ": " + errTxt.slice(0, 110) };
      }
      const resJson = await putR.json().catch(function () { return {}; });
      return { ok: true, sha: resJson && resJson.commit && resJson.commit.sha ? resJson.commit.sha.slice(0, 7) : "synced" };
    } catch (err) {
      return { ok: false, reason: (err && err.name === "AbortError") ? "GitHub request timed out" : String(err && err.message ? err.message : err) };
    }
  }

  function insertOrUpdatePostInPayload(payload, newPost, catKey) {
    const newNorm = normKey(cleanOfficialTitle(newPost.title));
    function upsertArr(arr) {
      const filtered = arr.filter(function (item) {
        if (!item || typeof item !== "object") return true;
        const t = String(item.title || item.post_title || item.postTitle || "").trim();
        return normKey(cleanOfficialTitle(t)) !== newNorm && String(item.id || "") !== String(newPost.id || "");
      });
      filtered.unshift(newPost); // ALWAYS prepend at index 0 -> Latest Published on Top!
      return filtered;
    }
    if (Array.isArray(payload)) return upsertArr(payload);
    if (payload && typeof payload === "object") {
      const copy = Object.assign({}, payload);
      copy.updated_at_ist = nowIstStr();
      const targetKeys = ["posts", "items", "live_posts", "jobs", catKey, catKey.toLowerCase()];
      for (let i = 0; i < targetKeys.length; i++) {
        const k = targetKeys[i];
        if (k && Array.isArray(copy[k])) {
          copy[k] = upsertArr(copy[k]);
          return copy;
        }
      }
      if (copy.categories && typeof copy.categories === "object") {
        const ck = Object.keys(copy.categories).find(function (x) { return normKey(x) === normKey(catKey); });
        if (ck && Array.isArray(copy.categories[ck])) {
          copy.categories[ck] = upsertArr(copy.categories[ck]);
          return copy;
        }
      }
      copy.posts = upsertArr(Array.isArray(copy.posts) ? copy.posts : []);
      return copy;
    }
    return [newPost];
  }

  async function publishPostLiveToGitHubNow(postObj, statusEl) {
    const pat = cleanSecretStr(readVault().github_pat);
    if (!pat) {
      if (statusEl) statusEl.textContent = "⚠️ Live Publish ke liye pehle GitHub PAT ek baar Save karein!";
      return { ok: false, reason: "NO_TOKEN" };
    }
    const cleanTitle = cleanOfficialTitle(postObj.title || "");
    if (!cleanTitle || cleanTitle.length < 5) {
      if (statusEl) statusEl.textContent = "⚠️ Valid Official Post Title zaroori hai.";
      return { ok: false, reason: "NO_TITLE" };
    }

    const splitInfo = mapCategoryToSplitInfo(postObj.category || detectIntent(cleanTitle, "").category);
    const nowMs = Date.now();
    const istNow = nowIstStr();
    const finalPost = Object.assign({}, postObj, {
      id: postObj.id || ("snb_" + nowMs + "_" + normKey(cleanTitle).slice(0, 24)),
      slug: postObj.slug || normKey(cleanTitle),
      title: cleanTitle,
      category: splitInfo.cat,
      category_code: splitInfo.catCode,
      status: "live",
      published: true,
      published_at: istNow,
      updated_at: istNow,
      published_ts: nowMs,
      source: "Official Portal"
    });

    if (statusEl) statusEl.textContent = "🚀 Publishing live to GitHub (" + splitInfo.file + " + main feed)...";

    const updatedFiles = [];
    // 1. Update matching split category JSON file (if exists in repo)
    const splitGet = await githubGetJson(splitInfo.file);
    if (splitGet.ok) {
      const nextSplit = insertOrUpdatePostInPayload(splitGet.data, finalPost, splitInfo.catCode);
      const putRes = await githubCommitJson(splitInfo.file, nextSplit, "SNB Live Publish: " + cleanTitle, splitGet.sha);
      if (putRes.ok) updatedFiles.push(splitInfo.file + " (" + putRes.sha + ")");
      else {
        if (statusEl) statusEl.textContent = "⚠️ GitHub error on " + splitInfo.file + ": " + putRes.reason;
        return putRes;
      }
    }

    // 2. Also update data.json or jobs_database.json if present in repo
    for (let i = 0; i < MONOLITH_JSON_FILES.length; i++) {
      const mf = MONOLITH_JSON_FILES[i];
      const mGet = await githubGetJson(mf);
      if (!mGet.ok) continue;
      const nextM = insertOrUpdatePostInPayload(mGet.data, finalPost, splitInfo.catCode);
      const putM = await githubCommitJson(mf, nextM, "SNB Live Publish: " + cleanTitle, mGet.sha);
      if (putM.ok) updatedFiles.push(mf + " (" + putM.sha + ")");
    }

    if (!updatedFiles.length) {
      // Fallback: create split file if none existed
      const putNew = await githubCommitJson(splitInfo.file, [finalPost], "SNB Live Publish: " + cleanTitle);
      if (!putNew.ok) {
        if (statusEl) statusEl.textContent = "⚠️ GitHub Publish failed: " + putNew.reason;
        return putNew;
      }
      updatedFiles.push(splitInfo.file + " (" + putNew.sha + ")");
    }

    // 3. Save per-post section visibility override if set
    const pKey = normKey(cleanTitle);
    if (pKey && postObj.visible_sections) {
      VIS_CFG.post_section_overrides[pKey] = postObj.visible_sections;
      saveVisibilityConfigEverywhere(null);
    }

    // 4. Record exact timestamp so it ALWAYS sorts to Row #1 in Admin Panel + Broadcast to Live Website!
    recordPublishedTimestamp(cleanTitle);
    registerCanonicalPost(finalPost, splitInfo.cat);
    LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    if (NATIVE_CANONICAL_LIVE_COUNT > 0) NATIVE_CANONICAL_LIVE_COUNT += 1;
    broadcastLivePortalChange("publish", finalPost);
    reconcileLivePostCounts();
    enhanceTodayTrendingCards();

    const okMsg = "✅ LIVE PUBLISHED ON WEBSITE! Synced: " + updatedFiles.join(", ") + " • Latest on Top!";
    if (statusEl) statusEl.textContent = okMsg;
    showQuickToast("✅ Live Published to Website!");
    return { ok: true, files: updatedFiles, post: finalPost };
  }

  function broadcastVisibilityNow() {
    VIS_CFG.updated_at_ist = nowIstStr();
    try { localStorage.setItem(LS_VIS_KEY, JSON.stringify(VIS_CFG)); } catch (e) {}
    try {
      const bc = new BroadcastChannel("snb_visibility_sync");
      bc.postMessage({ type: "VISIBILITY_UPDATE", config: VIS_CFG });
    } catch (e) {}
  }

  async function saveVisibilityConfigEverywhere(statusEl) {
    broadcastVisibilityNow();
    if (statusEl) {
      statusEl.style.color = "#0369A1";
      statusEl.textContent = "⏳ Saving permanently to GitHub...";
    }
    const publicCopy = Object.assign({}, VIS_CFG, { realtime_scraper_bridge_url: "" });
    const res = await githubCommitJson(VIS_CFG_FILE, publicCopy, "SNB Visibility & Post Sections Sync [" + nowIstStr() + "]");
    if (statusEl) {
      if (res.ok) {
        statusEl.style.color = "#15803D";
        statusEl.textContent = "✅ Saved Permanently to GitHub (" + res.sha + ") & Applied Instantly Live!";
      } else if (res.reason === "NO_TOKEN") {
        statusEl.style.color = "#B45309";
        statusEl.textContent = "⚡ Saved Locally! (Global live sync ke liye neeche Vault mein GitHub PAT save karein)";
      } else {
        statusEl.style.color = "#B91C1C";
        statusEl.textContent = "⚠️ Saved locally; GitHub sync: " + res.reason;
      }
    }
    return res;
  }

  function isOwnUiNode(node) {
    if (!node || node.nodeType !== 1) return false;
    return Boolean(
      node.closest("#snbSmartScraperDock, #snbAutoReviewInbox, #snbManualReviewFallback, #snbVisOverlay, #snbKbtEditModalOverlay, .snb-post-sec-box, #snbTrendExtraFilterBar, #snbVisSidebarBtn, .snb-live-match-badge, .snb-hot-notlive-badge, #snbQuickTapToast, #snbAllPostsSortBar, #snbAddEditInstantBar")
    );
  }

  // ============================================================================
  // SIDEBAR & MAIN LAYOUT HELPERS
  // ============================================================================
  function getSidebarRoot() {
    const candidates = document.querySelectorAll("aside, nav, div[class*='side' i], div[id*='side' i]");
    let best = null;
    let bestLen = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      const idCls = ((el.id || "") + " " + (el.className || "")).toLowerCase();
      if (/overlay|backdrop|mask|modal|toast|popup/.test(idCls)) continue;
      const txt = el.textContent || "";
      if (txt.length >= 120 && txt.length < bestLen && /dashboard/i.test(txt) && /all\s*live\s*posts/i.test(txt) && /today\s*trending/i.test(txt)) {
        best = el;
        bestLen = txt.length;
      }
    }
    return best || document.querySelector("aside") || document.querySelector("nav");
  }

  function getSidebarNavItems() {
    const side = getSidebarRoot();
    if (!side) return [];
    return Array.from(side.querySelectorAll("button, a, li, div[onclick], div[data-tab], div[data-view], div[data-section], div[class*='nav' i], div[class*='menu' i], [role='tab']")).filter(function (el) {
      if (el.id === "snbVisSidebarBtn") return false;
      if (el.querySelector("button, a, div[onclick], [data-tab], [data-view], [data-section]")) return false;
      const txt = (el.textContent || "").trim();
      if (txt.length < 2 || txt.length > 70) return false;
      if (/^(MAIN PORTAL|STUDY & CONTENT HUBS|ADS, LAYOUT & CONTROLS|GUARDIAN & SYSTEM|CUSTOM CONTROLS|SARKARI NAUKAR BANEGA)$/i.test(txt)) return false;
      return true;
    });
  }

  function getMainRoot() {
    const side = getSidebarRoot();
    return document.querySelector("main, #mainContent, #contentArea, .main-content, .content-area, .admin-main")
      || (side && side.nextElementSibling)
      || document.body;
  }

  // ============================================================================
  // STYLES (INCLUDING STICKY ALWAYS-VISIBLE CLOSE BUTTON FOR VISIBILITY MODAL!)
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    ["snbAdminSuperSuiteCss", "snbAdminSuperSuiteCssV2", "snbAdminSuperSuiteCssV3", "snbAdminSuperSuiteCssV4", "snbAdminSuperSuiteCssV5", "snbAdminSuperSuiteCssV51", "snbAdminSuperSuiteCssV52", "snbAdminSuperSuiteCssV60", "snbAdminSuperSuiteCssV61"].forEach(function (id) {
      const old = document.getElementById(id);
      if (old) old.remove();
    });
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #snbQuickTapToast {
        position: fixed; top: 12px; right: 12px; z-index: 2147483647;
        padding: 8px 14px; border-radius: 99px; color: #FFFFFF;
        font-family: system-ui, -apple-system, sans-serif; font-size: 12px; font-weight: 900;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35); display: none; pointer-events: none;
      }
      .snb-trend-already-live {
        background: #DCFCE7 !important;
        background-image: linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%) !important;
        border: 2px solid #16A34A !important;
        box-shadow: 0 3px 10px rgba(22, 163, 74, 0.25) !important;
      }
      .snb-live-match-badge {
        display: inline-flex; align-items: center; gap: 5px;
        margin: 0 0 6px 0; padding: 3px 9px; border-radius: 99px;
        background: #15803D; color: #FFFFFF; font-size: 11px; font-weight: 800;
      }
      .snb-hot-notlive-badge {
        display: inline-flex; align-items: center; gap: 5px;
        margin: 0 0 6px 0; padding: 3px 9px; border-radius: 99px;
        background: #D97706; color: #FFFFFF; font-size: 10.8px; font-weight: 800;
      }
      .snb-super-filter-bar {
        display: flex; flex-wrap: wrap; align-items: center; gap: 7px;
        padding: 9px 11px; margin: 8px 0 10px 0; border-radius: 11px;
        background: #F0FDF4; border: 1.8px solid #10B981;
        font-family: system-ui, -apple-system, sans-serif; color: #0F172A;
      }
      .snb-super-filter-bar input, .snb-super-filter-bar select {
        padding: 6px 10px; border-radius: 8px; border: 1.3px solid #94A3B8;
        background: #FFFFFF; color: #0F172A; font-size: 12.2px; font-weight: 700;
      }
      .snb-super-pill {
        padding: 5px 10px; border-radius: 99px; border: 1.3px solid #94A3B8;
        background: #FFFFFF; color: #1E293B; font-size: 11.6px; font-weight: 800; cursor: pointer;
      }
      .snb-super-pill.active { background: #0F766E; color: #FFFFFF; border-color: #0F766E; }
      .snb-super-pill.live-pill.active { background: #15803D; border-color: #15803D; color: #FFFFFF; }
      .snb-post-sec-box {
        background: linear-gradient(135deg, #F0FDFA 0%, #EFF6FF 100%);
        border: 2px solid #0D9488; border-radius: 13px;
        padding: 12px 14px; margin: 0 0 14px 0;
        font-family: system-ui, -apple-system, sans-serif; color: #0F172A;
      }
      .snb-post-sec-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
      .snb-post-sec-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 7px; }
      .snb-post-sec-item {
        display: flex; align-items: center; gap: 8px; padding: 7px 10px;
        background: #FFFFFF; border: 1.3px solid #CBD5E1; border-radius: 9px;
        font-size: 11.8px; font-weight: 800; color: #0F172A; cursor: pointer;
      }
      .snb-post-sec-item input[type="checkbox"] { width: 17px; height: 17px; accent-color: #0F766E; cursor: pointer; }
      .snb-post-sec-item.unchecked { background: #FEF2F2; border-color: #FCA5A5; color: #991B1B; }
      .snb-smart-dock {
        background: linear-gradient(135deg, #041C2C 0%, #093644 100%);
        border: 2px solid #F59E0B; border-radius: 14px;
        padding: 14px; margin: 0 0 14px 0; color: #FFFFFF;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .snb-smart-btn {
        padding: 8px 13px; border-radius: 9px; border: none; font-size: 12.5px; font-weight: 900;
        cursor: pointer; display: inline-flex; align-items: center; gap: 6px;
      }
      .snb-smart-btn.gold { background: linear-gradient(135deg, #FACC15, #F59E0B); color: #031522; }
      .snb-smart-btn.teal { background: #0D9488; color: #FFFFFF; }
      .snb-smart-btn.green { background: #16A34A; color: #FFFFFF; }
      .snb-smart-btn.red { background: #DC2626; color: #FFFFFF; }
      .snb-smart-btn.dark { background: rgba(255,255,255,0.14); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.35); }
      .snb-smart-inp {
        padding: 8px 10px; border-radius: 8px; border: 1.3px solid rgba(255,255,255,0.35);
        background: rgba(2, 12, 22, 0.72); color: #FFFFFF; font-size: 12.5px; font-weight: 700; width: 100%;
        box-sizing: border-box;
      }
      .snb-review-edit-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px; margin-top: 8px;
      }
      .snb-review-field label {
        display: block; font-size: 10.5px; font-weight: 800; color: #99F6E4; margin-bottom: 3px; text-transform: uppercase;
      }
      .snb-review-field input, .snb-review-field textarea, .snb-review-field select {
        width: 100%; box-sizing: border-box; padding: 7px 9px; border-radius: 8px;
        border: 1.2px solid rgba(148,163,184,0.45); background: rgba(2,12,22,0.82); color: #FFF;
        font-size: 12px; font-weight: 700; font-family: inherit;
      }
      #snbVisSidebarBtn {
        width: 100%; text-align: left; padding: 9px 12px; margin: 5px 0;
        border-radius: 8px; border: 1.3px solid rgba(20, 184, 166, 0.55);
        background: linear-gradient(90deg, rgba(13, 148, 136, 0.25), rgba(6, 78, 59, 0.28));
        color: #E2F8F5; font-size: 12.5px; font-weight: 800; cursor: pointer;
        display: flex !important; align-items: center; justify-content: space-between; gap: 6px;
        box-sizing: border-box; pointer-events: auto !important; touch-action: manipulation;
      }
      #snbVisOverlay, #snbKbtEditModalOverlay {
        position: fixed !important; top: 0; left: 0; width: 100vw; height: 100dvh; max-height: 100%;
        z-index: 2147483644 !important; box-sizing: border-box !important;
        background: rgba(2, 10, 19, 0.88); backdrop-filter: blur(4px);
        display: flex !important; align-items: center; justify-content: center; padding: 6px;
        font-family: system-ui, -apple-system, sans-serif;
        overscroll-behavior: contain; touch-action: pan-y;
      }
      #snbVisPanel {
        width: 100% !important; max-width: 920px; height: 100% !important; max-height: 100% !important;
        display: flex !important; flex-direction: column !important; overflow: hidden !important;
        background: #FFFFFF; color: #0F172A; border-radius: 14px; box-sizing: border-box !important;
        border: 2px solid #0F766E; box-shadow: 0 24px 60px rgba(0,0,0,0.55);
      }
      #snbVisStickyHead {
        flex: 0 0 auto !important; padding: 10px 12px; background: #0F172A; color: #FFFFFF;
        border-bottom: 2px solid #14B8A6; z-index: 30;
        display: flex !important; align-items: center; justify-content: space-between; gap: 8px;
      }
      #snbVisScrollBody {
        flex: 1 1 auto !important; min-height: 0 !important; overflow-y: auto !important;
        padding: 10px 12px; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
      }
      #snbVisStickyFoot {
        flex: 0 0 auto !important; padding: 9px 12px; background: #F1F5F9;
        border-top: 2px solid #CBD5E1; z-index: 30;
        display: flex !important; flex-wrap: nowrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .snb-vis-close-pill {
        flex: 0 0 auto !important; padding: 8px 13px !important; border-radius: 10px !important;
        border: 1.5px solid #FCA5A5 !important; background: #DC2626 !important; color: #FFFFFF !important;
        font-size: 13px !important; font-weight: 900 !important; cursor: pointer !important;
        white-space: nowrap !important; touch-action: manipulation;
      }
      .snb-vis-back-pill {
        flex: 0 0 auto !important; padding: 8px 12px !important; border-radius: 10px !important;
        border: 1.5px solid #5EEAD4 !important; background: #0F766E !important; color: #FFFFFF !important;
        font-size: 13px !important; font-weight: 900 !important; cursor: pointer !important;
        white-space: nowrap !important; touch-action: manipulation;
      }
      .snb-vis-group { border: 1.4px solid #E2E8F0; border-radius: 12px; padding: 11px 12px; margin-bottom: 11px; background: #F8FAFC; }
      .snb-vis-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; margin-top: 8px; }
      .snb-vis-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 10px; border-radius: 9px; background: #FFFFFF; border: 1.3px solid #CBD5E1;
        font-size: 12.2px; font-weight: 800; cursor: pointer;
      }
      .snb-vis-row.is-hidden-tick { background: #FEF2F2; border-color: #EF4444; color: #991B1B; }
      .snb-vis-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: #DC2626; cursor: pointer; }
      .snb-vault-saved-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 4px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 800;
        background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;
      }
      .snb-vault-missing-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 4px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 800;
        background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D;
      }
      .snb-latest-row-badge {
        display: inline-block; margin-left: 6px; padding: 1px 6px; border-radius: 99px;
        background: #16A34A; color: #FFF; font-size: 9.5px; font-weight: 900; vertical-align: middle;
      }
      .snb-kbt-row-actions {
        display: inline-flex; gap: 5px; align-items: center; flex-wrap: nowrap;
      }
      .snb-kbt-act-btn {
        padding: 4px 8px; border-radius: 7px; border: none; font-size: 11px; font-weight: 900; cursor: pointer;
      }
      .snb-kbt-act-btn.edit { background: #0284C7; color: #FFF; }
      .snb-kbt-act-btn.del { background: #DC2626; color: #FFF; }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // 1. BULLETPROOF NAVIGATION + CLEAN TODAY TRENDING ISOLATION + KBT ZERO-GAP CLOSE
  // ============================================================================
  function ensureSidebarButtonsAlwaysVisible() {
    const side = getSidebarRoot();
    if (!side) return;
    if (side.style.display === "none") side.style.removeProperty("display");
    const btns = side.querySelectorAll("button, a, div[onclick], li, div[data-tab], div[data-section], div[data-view]");
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      const t = (b.textContent || "").trim();
      if (/kbt\s*topper|today\s*trending|manually\s*scrap|screen\s*visibility/i.test(t) && t.length < 70) {
        if (b.style.display === "none") b.style.removeProperty("display");
        if (b.style.visibility === "hidden") b.style.removeProperty("visibility");
        b.style.pointerEvents = "auto";
      }
    }
    mountVisibilitySidebarButton();
  }

  function restoreMainAdminShellIfHidden() {
    const side = getSidebarRoot();
    const main = getMainRoot();
    [side, main].forEach(function (node) {
      let cur = node;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.style.display === "none") cur.style.removeProperty("display");
        cur = cur.parentElement;
      }
    });
  }

  function closeKbtAdminOverlayCleanly(silent) {
    const side = getSidebarRoot();
    const candidates = document.querySelectorAll(
      "#snbKbtAdminView, #snbKbtAdminPanel, #snbKbtAdminRoot, #snbKbtAdminMount, #snbKbtAdminOverlay, " +
      "section[id*='kbt' i], div[id*='kbtAdmin' i], div[class*='kbt-admin' i], div[class*='kbtAdmin' i]"
    );
    candidates.forEach(function (el) {
      if (side && side.contains(el)) return;
      if (el.tagName === "BUTTON" || el.tagName === "A") return;
      el.classList.remove("active", "open", "show");
      el.style.display = "none";
    });
    Array.from(document.body.children).forEach(function (c) {
      if (side && (c === side || c.contains(side))) return;
      if (/kaun\s*banega\s*topper\s*admin\s*control\s*center/i.test((c.textContent || "").slice(0, 350))) {
        c.classList.remove("active", "open", "show");
        c.style.display = "none";
      }
    });

    restoreMainAdminShellIfHidden();
    ensureSidebarButtonsAlwaysVisible();

    if (!silent) {
      const main = getMainRoot();
      const visiblePanel = main && Array.from(main.children).find(function (c) {
        if (c === side || isOwnUiNode(c)) return false;
        const cs = window.getComputedStyle(c);
        return cs.display !== "none" && c.getBoundingClientRect().height > 150;
      });
      if (!visiblePanel) {
        const dash = findTargetPanelDeep(null, "Dashboard");
        if (dash) forceShowTargetPanel(dash);
      }
      if (main && typeof main.scrollTop === "number") main.scrollTop = 0;
      window.scrollTo(0, 0);
      if (KBT_HISTORY_PUSHED) {
        KBT_HISTORY_PUSHED = false;
        IGNORE_NEXT_POPSTATE = true;
        try { history.back(); } catch (e) { IGNORE_NEXT_POPSTATE = false; }
        setTimeout(function () { IGNORE_NEXT_POPSTATE = false; }, 350);
      }
      showQuickToast("✅ Returned to Admin Panel");
    }
  }

  function findExactTodayTrendingSection() {
    const side = getSidebarRoot();
    // Locate the exact container holding "Today Trending (2-Day Date Columns" (NEVER "Top 6 Trending Forms Editor"!)
    const headers = document.querySelectorAll("h1, h2, h3, div, header");
    for (let i = 0; i < headers.length; i++) {
      const h = headers[i];
      if ((side && side.contains(h)) || isOwnUiNode(h)) continue;
      const txt = (h.textContent || "").trim();
      if (txt.length > 260) continue;
      if (/today\s*trending\s*\(\s*2-?day\s*date\s*columns/i.test(txt)) {
        // Walk up until parent contains "Top 6 Trending Forms Editor" OR reaches main
        let cur = h;
        let chosen = h.parentElement || h;
        while (cur && cur.parentElement && cur.parentElement !== document.body) {
          const pTxt = cur.parentElement.textContent || "";
          if (/top\s*6\s*trending\s*forms\s*editor|website\s*6\s*main\s*&\s*custom\s*category\s*boxes/i.test(pTxt)) {
            chosen = cur;
            break;
          }
          if (cur.parentElement === getMainRoot()) {
            chosen = cur;
            break;
          }
          chosen = cur;
          cur = cur.parentElement;
        }
        return chosen;
      }
    }
    return null;
  }

  function isolateCleanTodayTrendingView() {
    // 1. Remove any stale fallback box so Today Trending NEVER duplicates!
    const oldFb = document.getElementById("snbTrendFallbackBox");
    if (oldFb) oldFb.remove();

    const exactTrend = findExactTodayTrendingSection();
    if (!exactTrend) return null;

    // 2. Make sure exactTrend and its ancestors are visible
    let anc = exactTrend;
    while (anc && anc !== document.body) {
      if (anc.style.display === "none") anc.style.removeProperty("display");
      anc = anc.parentElement;
    }

    // 3. Explicitly HIDE `Top 6 Trending Forms Editor` & `Website 6 Main & Custom Category Boxes Inspector`
    //    so Today Trending shows ONLY Today Trending 2-Day Date Columns!
    if (exactTrend.parentElement) {
      Array.from(exactTrend.parentElement.children).forEach(function (sib) {
        if (sib === exactTrend || isOwnUiNode(sib)) return;
        const headTxt = (sib.textContent || "").slice(0, 260);
        if (/sync\s*bridge|live\s*connected/i.test(headTxt) && sib.getBoundingClientRect().height < 140) return;
        if (/^(HEADER|ASIDE|NAV)$/.test(sib.tagName)) return;
        if (/top\s*6\s*trending\s*forms|website\s*6\s*main\s*&\s*custom\s*category\s*boxes/i.test(headTxt) || sib.id) {
          sib.setAttribute("data-snb-hidden-by-trend", "1");
          sib.style.display = "none";
        }
      });
    }

    exactTrend.style.display = "block";
    exactTrend.classList.add("active");
    return exactTrend;
  }

  function restoreSixTrendingBoxesIfNeeded() {
    document.querySelectorAll("[data-snb-hidden-by-trend='1']").forEach(function (el) {
      el.removeAttribute("data-snb-hidden-by-trend");
      el.style.removeProperty("display");
    });
  }

  function getTopLevelTabPanels() {
    const side = getSidebarRoot();
    const main = getMainRoot();
    const seen = new Set();
    const out = [];

    function addIfPanel(el) {
      if (!el || el === document.body || el === side || seen.has(el) || isOwnUiNode(el)) return;
      if (side && side.contains(el)) return;
      if (/^(BUTTON|A|HEADER|SCRIPT|STYLE|SPAN|INPUT|LABEL|SELECT|TEXTAREA)$/.test(el.tagName)) return;
      seen.add(el);
      out.push(el);
    }

    if (main && main !== document.body) {
      Array.from(main.children).forEach(function (c) {
        const headTxt = (c.textContent || "").slice(0, 120);
        if (/sync\s*bridge|live\s*connected/i.test(headTxt) && c.getBoundingClientRect().height < 130) return;
        addIfPanel(c);
        if (c.children.length >= 4 && /^(DIV|MAIN|SECTION)$/.test(c.tagName)) {
          Array.from(c.children).forEach(function (gc) {
            if (/^(SECTION|DIV)$/.test(gc.tagName) && (gc.id || /tab|sec|view|panel|page/i.test(gc.className || ""))) addIfPanel(gc);
          });
        }
      });
    }
    document.querySelectorAll("section[id], .tab-pane, .admin-section, [data-panel], #snbKbtAdminView, #snbKbtAdminPanel, #snbKbtAdminOverlay").forEach(addIfPanel);
    return out;
  }

  function findTargetPanelDeep(clickedBtn, label) {
    const side = getSidebarRoot();
    const lowLbl = String(label || "").toLowerCase();

    if (/today\s*trending/i.test(lowLbl)) {
      const exactT = findExactTodayTrendingSection();
      if (exactT) return exactT;
    }

    if (clickedBtn) {
      const attrs = ["data-tab", "data-section", "data-view", "data-page", "data-target", "aria-controls"];
      let hint = "";
      for (let i = 0; i < attrs.length; i++) {
        const v = clickedBtn.getAttribute(attrs[i]);
        if (v) { hint = v.replace(/^#/, "").trim(); break; }
      }
      if (!hint) {
        const oc = clickedBtn.getAttribute("onclick") || "";
        const m = oc.match(/\(\s*['"]([^'"]+)['"]/);
        if (m && m[1]) hint = m[1].trim();
      }
      if (hint) {
        const ids = [hint, "tab-" + hint, "tab_" + hint, "sec-" + hint, "sec_" + hint, "section-" + hint, "section_" + hint, "view-" + hint, "panel-" + hint, hint + "Section", hint + "View", hint + "Tab", hint + "Panel"];
        for (let j = 0; j < ids.length; j++) {
          const el = document.getElementById(ids[j]);
          if (el && (!side || !side.contains(el)) && !isOwnUiNode(el)) return el;
        }
      }
    }

    const panels = getTopLevelTabPanels();
    if (/kbt\s*topper/i.test(lowLbl)) {
      return panels.find(function (el) {
        const ic = ((el.id || "") + " " + (el.className || "")).toLowerCase();
        return /kbt.*(admin|panel|view|overlay|sec|tab|root|mount)/.test(ic) || /^snbkbt/i.test(el.id || "");
      }) || Array.from(document.body.children).find(function (el) {
        return !isOwnUiNode(el) && /kaun\s*banega\s*topper\s*admin/i.test((el.textContent || "").slice(0, 350));
      }) || null;
    }

    if (/manually\s*scrap\s*review/i.test(lowLbl)) {
      return panels.find(function (el) {
        const idLow = (el.id || "").toLowerCase();
        return /(manual.*scrap|scrap.*review|smart.*review|scrapreview)/.test(idLow);
      }) || panels.find(function (el) {
        const h = (el.querySelector("h1,h2,h3") && el.querySelector("h1,h2,h3").textContent) || (el.textContent || "").slice(0, 220);
        return /manually\s*scrap\s*review/i.test(h);
      }) || null;
    }

    const rules = [
      [/dashboard/, /dashboard\s*•|master\s*portal\s*command|last\s*auto-published\s*live\s*status/],
      [/all\s*live\s*posts/, /manage\s*all\s*posts|all\s*live\s*posts/],
      [/add\s*\/?\s*edit/, /universal\s*post\s*creator|add\s*\/?\s*edit\s*post/],
      [/6\s*trending/, /top\s*6\s*trending\s*forms\s*editor/]
    ];
    for (let r = 0; r < rules.length; r++) {
      if (!rules[r][0].test(lowLbl)) continue;
      const found = panels.find(function (el) {
        return rules[r][1].test(((el.textContent || "").slice(0, 240)).toLowerCase());
      });
      if (found) return found;
    }
    return null;
  }

  function forceShowTargetPanel(targetEl) {
    if (!targetEl) return;
    let anc = targetEl;
    while (anc && anc !== document.body) {
      if (anc.style.display === "none") anc.style.removeProperty("display");
      anc = anc.parentElement;
    }
    if (targetEl.parentElement && targetEl.parentElement !== document.body) {
      Array.from(targetEl.parentElement.children).forEach(function (sib) {
        if (sib === targetEl || isOwnUiNode(sib)) return;
        const headTxt = (sib.textContent || "").slice(0, 130);
        if (/sync\s*bridge|live\s*connected/i.test(headTxt) && sib.getBoundingClientRect().height < 140) return;
        if (/^(HEADER|ASIDE|NAV)$/.test(sib.tagName)) return;
        sib.classList.remove("active", "show", "open");
        sib.style.display = "none";
      });
    }
    targetEl.classList.add("active");
    targetEl.style.display = "block";
    targetEl.style.visibility = "visible";
    targetEl.style.opacity = "1";
  }

  function openManualReviewFallbackPanel() {
    const main = getMainRoot();
    if (!main) return null;
    let fb = document.getElementById("snbManualReviewFallback");
    if (!fb) {
      fb = document.createElement("section");
      fb.id = "snbManualReviewFallback";
      fb.style.cssText = "padding:12px;";
      main.insertBefore(fb, main.firstChild);
    }
    forceShowTargetPanel(fb);
    return fb;
  }

  function handleNavTap(clickedBtn, autoRunScrape) {
    if (!clickedBtn) return;
    const rawTxt = (clickedBtn.textContent || "").trim();
    const label = rawTxt.replace(/\b(NEW|LIVE|\d+)\b/g, "").replace(/\s+/g, " ").trim();
    const isVis = clickedBtn.id === "snbVisSidebarBtn" || /screen\s*visibility\s*control/i.test(label);
    const isKbt = /kbt\s*topper/i.test(label);
    const isManual = /manually\s*scrap\s*review/i.test(label);
    const isTrend = /today\s*trending/i.test(label);
    const isSixTrend = /6\s*trending/i.test(label);
    const isAddEdit = /add\s*\/?\s*edit/i.test(label);
    const isAllLive = /all\s*live\s*posts/i.test(label);
    const isDash = /dashboard/i.test(label);

    if (isVis) {
      const now = Date.now();
      if (now - LAST_VIS_TAP_TS < 280) return;
      LAST_VIS_TAP_TS = now;
      openScreenVisibilityModal();
      showQuickToast("🎛️ Screen Visibility Control (" + VERSION_TAG + ")");
      return;
    }

    if (document.getElementById("snbVisOverlay")) closeScreenVisibilityModal(false);

    const fb = document.getElementById("snbManualReviewFallback");
    if (fb && !isManual) fb.style.display = "none";

    if (!isKbt) closeKbtAdminOverlayCleanly(true);
    if (isSixTrend) restoreSixTrendingBoxesIfNeeded();

    const dock = document.getElementById("snbSmartScraperDock");
    if (dock && !isManual) dock.style.display = "none";
    const autoRev = document.getElementById("snbAutoReviewInbox");
    if (autoRev && !isManual) autoRev.style.display = "none";

    const preTarget = findTargetPanelDeep(clickedBtn, label);
    if (preTarget && preTarget.style.display === "none") preTarget.style.removeProperty("display");

    setTimeout(function () {
      ensureSidebarButtonsAlwaysVisible();

      if (isTrend) {
        const cleanTrend = isolateCleanTodayTrendingView();
        if (cleanTrend) {
          enhanceTodayTrendingCards();
          showQuickToast("🔥 Today Trending Clean View (" + VERSION_TAG + ")");
        }
      } else if (isManual) {
        let target = findTargetPanelDeep(clickedBtn, label);
        const vis = target && window.getComputedStyle(target).display !== "none";
        if (!target) target = openManualReviewFallbackPanel();
        else if (!vis) forceShowTargetPanel(target);
        mountSmartScraperDock(true, target, Boolean(autoRunScrape));
        mountAutoReviewInbox(target);
        mountPerPostSectionControls();
        showQuickToast("🔍 Manually Scrap Review (" + VERSION_TAG + ")");
      } else if (isKbt) {
        const kbtPanel = findTargetPanelDeep(clickedBtn, label);
        if (kbtPanel && window.getComputedStyle(kbtPanel).display === "none") forceShowTargetPanel(kbtPanel);
        if (!KBT_HISTORY_PUSHED) {
          try { history.pushState({ snbKbtOpen: true, ts: Date.now() }, "", window.location.href); KBT_HISTORY_PUSHED = true; } catch (e) {}
        }
        setTimeout(enhanceKbtLeaderboardWithEditDelete, 250);
        setTimeout(enhanceKbtLeaderboardWithEditDelete, 900);
        showQuickToast("🏆 KBT Topper Admin Opened");
      } else if (isAddEdit) {
        mountPerPostSectionControls();
        mountAddEditInstantPublishBar();
      } else if (isAllLive) {
        setTimeout(function () {
          harvestPostsFromLiveDom();
          reconcileLivePostCounts();
          enhanceAllLivePostsLatestFirst();
        }, 120);
      } else if (isDash) {
        setTimeout(function () {
          harvestPostsFromLiveDom();
          reconcileLivePostCounts();
        }, 120);
      }

      getSidebarNavItems().forEach(function (it) { it.classList.toggle("active", it === clickedBtn); });
      const main = getMainRoot();
      if (main && typeof main.scrollTop === "number") main.scrollTop = 0;
      window.scrollTo(0, 0);
      syncVaultToVisibleInputs();
    }, 95);
  }

  function installBulletproofClickRouter() {
    document.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button, a");
      if (btn) {
        const bTxt = (btn.textContent || "").trim();

        // 1. KBT `✕ Back to Admin` -> Zero-blank-gap clean close!
        if (/back\s*to\s*admin/i.test(bTxt) && bTxt.length < 36) {
          ev.preventDefault();
          ev.stopPropagation();
          closeKbtAdminOverlayCleanly(false);
          return;
        }

        // 2. KBT internal tab switches (`Weekly Leaderboard`, `Daily Submissions`, `Winner Email Studio`) -> inject Edit/Delete buttons!
        if (/weekly\s*leaderboard|daily\s*submissions|official\s*winner|refresh/i.test(bTxt) && !isOwnUiNode(btn)) {
          setTimeout(enhanceKbtLeaderboardWithEditDelete, 300);
          setTimeout(enhanceKbtLeaderboardWithEditDelete, 950);
        }

        // 3. `Today Trending` -> `Send to Smart Scraper` (CAPTURE-PHASE!) -> Auto-open Manually Scrap Review & AUTO-RUN 6-AI Real-Time Scrape!
        if (/send\s+to\s+smart\s+scraper/i.test(bTxt) && !isOwnUiNode(btn)) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          const card = findEnclosingTrendCard(btn);
          const info = card ? extractTrendCardInfo(card) : { title: "", sourceUrl: "", catHint: "" };
          const cleanT = cleanOfficialTitle(info.title);
          const intentObj = detectIntent(cleanT, info.catHint);
          const liveMatch = matchTrendToLivePost(info.title, info.catHint);
          ACTIVE_ENRICH_CONTEXT = {
            rawTitle: info.title,
            cleanTitle: cleanT,
            category: intentObj.category,
            intent: intentObj.intent,
            sourceUrl: info.sourceUrl,
            alreadyLive: Boolean(liveMatch),
            liveCategory: liveMatch ? liveMatch.category : "",
            sentAt: nowIstStr()
          };
          const manualNav = getSidebarNavItems().find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); });
          if (manualNav) handleNavTap(manualNav, true);
          else {
            const fb = openManualReviewFallbackPanel();
            mountSmartScraperDock(true, fb, true);
          }
          return;
        }

        // 4. Native Publish / Save / Delete buttons inside Admin Panel -> trigger instant broadcast & count refresh!
        if (!isOwnUiNode(btn) && /\b(publish\s*live|save\s*&\s*publish|publish\s*selected|delete\s*selected|move\s*to\s*review|save\s*post|update\s*post)\b/i.test(bTxt)) {
          setTimeout(function () {
            const titleInp = document.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i]");
            if (titleInp && titleInp.value && /publish|save/i.test(bTxt)) recordPublishedTimestamp(titleInp.value);
            broadcastLivePortalChange(/delete/i.test(bTxt) ? "delete" : "publish", null);
            loadCoreLivePublishedPosts(true);
            setTimeout(enhanceAllLivePostsLatestFirst, 450);
          }, 900);
        }
      }

      // 5. `🎛️ Screen Visibility Control` (capture phase!)
      const visHit = ev.target.closest("#snbVisSidebarBtn");
      if (visHit) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        handleNavTap(visHit, false);
        return;
      }

      const side = getSidebarRoot();
      if (!side || !side.contains(ev.target)) return;

      const possibleBtn = ev.target.closest("button, a, li, div[onclick], div[data-tab], div[data-section], div[data-view]");
      if (possibleBtn && /screen\s*visibility\s*control/i.test(possibleBtn.textContent || "") && (possibleBtn.textContent || "").length < 60) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        handleNavTap(possibleBtn, false);
        return;
      }

      const items = getSidebarNavItems();
      let clicked = null;
      for (let i = 0; i < items.length; i++) {
        if (items[i] === ev.target || items[i].contains(ev.target)) { clicked = items[i]; break; }
      }
      if (!clicked || /add\s*custom\s*button/i.test(clicked.textContent || "")) return;
      handleNavTap(clicked, false);
    }, true);
  }

  // ============================================================================
  // 2. SINGLE-SOURCE-OF-TRUTH LIVE POSTS INDEXER (FIXES 261 vs 204 MISMATCH!)
  // ============================================================================
  function inferCategoryFromHint(hint) {
    const s = String(hint || "").toLowerCase();
    if (/admit/.test(s)) return "Admit Card";
    if (/result/.test(s)) return "Result";
    if (/answer/.test(s)) return "Answer Key";
    if (/syllab/.test(s)) return "Syllabus";
    if (/admis/.test(s)) return "Admission";
    if (/cut.?off/.test(s)) return "Cut-Off";
    if (/analys/.test(s)) return "Exam Analysis";
    if (/job|vacanc|recruit/.test(s)) return "Latest Job";
    return "";
  }

  function extractPostTimestampMs(obj) {
    if (!obj || typeof obj !== "object") return 0;
    if (typeof obj.published_ts === "number" && obj.published_ts > 1000000000000) return obj.published_ts;
    const raw = obj.published_at || obj.updated_at || obj.created_at || obj.timestamp || obj.post_date || obj.date || "";
    if (typeof raw === "number") return raw > 1e12 ? raw : raw * 1000;
    if (typeof raw === "string" && raw.trim()) {
      const parsed = Date.parse(raw.replace(/\s+IST$/i, ""));
      if (!isNaN(parsed)) return parsed;
    }
    return 0;
  }

  function registerCanonicalPost(obj, catHint) {
    if (!obj || typeof obj !== "object") return false;
    const status = String(obj.status || obj.state || "").toLowerCase();
    if (/(deleted|trash|draft|archived|pending|review|rejected|hidden)/i.test(status)) return false;
    if (obj.deleted === true || obj.isDeleted === true || obj.inTrash === true || obj.published === false || obj.isReview === true) return false;
    if (obj.question || obj.options || obj.answer_index != null || obj.editorial_body || obj.book_title) return false;

    const title = String(obj.title || obj.post_title || obj.postTitle || obj.post_name || obj.job_title || "").trim();
    if (title.length < 6 || title.length > 240) return false;

    const detected = detectIntent(title, obj.category || obj.cat || obj.section || obj.type || catHint);
    const cat = String(obj.category || obj.cat || obj.section || inferCategoryFromHint(catHint) || detected.category).trim();
    const norm = normKey(cleanOfficialTitle(title));
    if (!norm || norm.length < 4) return false;

    const recentLog = readRecentPublishTimestamps();
    const ts = Math.max(extractPostTimestampMs(obj), recentLog[norm] || 0);

    if (LIVE_POST_MAP.has(norm)) {
      const prev = LIVE_POST_MAP.get(norm);
      if (ts > prev.ts) prev.ts = ts;
      return false;
    }

    LIVE_POST_MAP.set(norm, {
      id: String(obj.id || obj.slug || norm),
      title: title,
      category: cat,
      intent: detected.intent,
      year: extractYear(title),
      norm: norm,
      ts: ts,
      tokens: tokenizeExamEntities(title)
    });
    return true;
  }

  function ingestPostsPayload(payload, sourceHint) {
    if (sourceHint && EXCLUDE_JSON_RE.test(sourceHint)) return 0;
    let added = 0;
    const catFromHint = inferCategoryFromHint(sourceHint);

    function walk(node, hint, depth) {
      if (!node || depth > 3) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const it = node[i];
          if (it && typeof it === "object" && (it.title || it.post_title || it.postTitle || it.post_name || it.job_title)) {
            if (registerCanonicalPost(it, hint)) added++;
          }
        }
        return;
      }
      if (typeof node === "object") {
        const keys = Object.keys(node);
        for (let k = 0; k < keys.length; k++) {
          const key = keys[k];
          if (EXCLUDE_JSON_RE.test(key)) continue;
          const val = node[key];
          if (Array.isArray(val) && /^(posts|live_posts|published|items|latest_jobs|results|admit_cards|answer_key|syllabus|admission|cutoff|exam_analysis|jobs|data)$/i.test(key)) {
            walk(val, inferCategoryFromHint(key) || hint, depth + 1);
          } else if (val && typeof val === "object" && /^(categories|sections|boxes|data)$/i.test(key)) {
            walk(val, hint, depth + 1);
          }
        }
      }
    }

    walk(payload, catFromHint, 0);
    if (added > 0) LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    return added;
  }

  function installLightweightFetchTap() {
    if (window.__SNB_FETCH_TAP_V60__) return;
    window.__SNB_FETCH_TAP_V60__ = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const p = origFetch(input, init);
      try {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        if (/\.json(\?|$)/i.test(url) && !EXCLUDE_JSON_RE.test(url)) {
          p.then(function (resp) {
            if (resp && resp.ok) {
              resp.clone().json().then(function (data) {
                const added = ingestPostsPayload(data, url);
                if (added > 0) {
                  reconcileLivePostCounts();
                  enhanceTodayTrendingCards();
                }
              }).catch(function () {});
            }
          }).catch(function () {});
        }
      } catch (e) {}
      return p;
    };
  }

  function detectNativeShowingPostsCount() {
    // Check `SHOWING 204 POSTS` pill inside `Manage All Posts` when `Live Published` filter is selected!
    const filterSel = Array.from(document.querySelectorAll("select")).find(function (s) {
      return /live\s*published/i.test(s.value || (s.options[s.selectedIndex] && s.options[s.selectedIndex].text) || "");
    });
    const badges = document.querySelectorAll("span, div, button");
    for (let i = 0; i < badges.length; i++) {
      const el = badges[i];
      if (el.children.length > 1 || isOwnUiNode(el)) continue;
      const m = (el.textContent || "").trim().match(/^showing\s+(\d+)\s+posts?$/i);
      if (m) {
        // Confirm no search filter is actively restricting it
        const searchInp = document.querySelector("input[placeholder*='Search title' i]");
        const hasSearch = searchInp && (searchInp.value || "").trim().length > 0;
        const catSel = Array.from(document.querySelectorAll("select")).find(function (s) { return /all\s*categories/i.test(s.textContent || ""); });
        const allCat = !catSel || /all\s*categories/i.test((catSel.options[catSel.selectedIndex] && catSel.options[catSel.selectedIndex].text) || "");
        if (!hasSearch && allCat && (!filterSel || /live\s*published/i.test((filterSel.options[filterSel.selectedIndex] && filterSel.options[filterSel.selectedIndex].text) || ""))) {
          return parseInt(m[1], 10);
        }
      }
    }
    return 0;
  }

  function harvestPostsFromLiveDom() {
    const showingCnt = detectNativeShowingPostsCount();
    if (showingCnt > 0) NATIVE_CANONICAL_LIVE_COUNT = showingCnt;

    const tables = document.querySelectorAll("table");
    let added = 0;
    for (let t = 0; t < tables.length; t++) {
      const tbl = tables[t];
      if (isOwnUiNode(tbl)) continue;
      const prevHead = (tbl.previousElementSibling && tbl.previousElementSibling.textContent) || "";
      if (/review\s*queue|anti-fake|trash/i.test(prevHead)) continue;
      const rows = tbl.querySelectorAll("tbody tr");
      for (let r = 0; r < rows.length; r++) {
        const raw = (rows[r].textContent || "").trim();
        if (raw.length < 12 || /review\s*queue\s*is\s*empty|no\s*posts|send\s*to\s*smart/i.test(raw)) continue;
        const firstCell = rows[r].querySelector("td:nth-child(2)") || rows[r].querySelector("td");
        const candTitle = ((firstCell ? firstCell.textContent : raw) || "").trim().split(/\n+/)[0].replace(/\s*(UNSEEN|Expired|Last Date Extended|LATEST)\s*/gi, "").trim();
        if (candTitle.length >= 8 && candTitle.length <= 200) {
          if (registerCanonicalPost({ title: candTitle, category: inferCategoryFromHint(raw) }, raw)) added++;
        }
      }
    }
    if (added > 0) LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
  }

  async function loadCoreLivePublishedPosts(forceRefresh) {
    if (forceRefresh) LIVE_POST_MAP.clear();

    // 1. Prefer admin.html's own live posts globals FIRST (exact single source of truth!)
    let loadedFromGlobals = 0;
    ["LIVE_POSTS", "livePosts", "ALL_POSTS", "allPosts", "publishedPosts", "WEBSITE_POSTS", "POSTS"].forEach(function (g) {
      try {
        if (window[g]) loadedFromGlobals += ingestPostsPayload(window[g], g);
      } catch (e) {}
    });

    // 2. If globals didn't give posts, load ONLY the 8 Split-JSON category files FIRST (never merge stale jobs_database.json on top!)
    const stamp = forceRefresh ? Date.now() : Math.floor(Date.now() / 60000);
    let loadedFromSplit = 0;
    if (loadedFromGlobals === 0) {
      await Promise.all(SPLIT_CATEGORY_FILES.map(async function (item) {
        try {
          const r = await fetch("./" + item.file + "?t=" + stamp, { cache: forceRefresh ? "no-store" : "default" });
          if (!r.ok) return;
          loadedFromSplit += ingestPostsPayload(await r.json(), item.file);
        } catch (e) {}
      }));
    }

    // 3. ONLY fallback to data.json if BOTH globals & split files returned 0!
    if (loadedFromGlobals === 0 && loadedFromSplit === 0) {
      for (let i = 0; i < MONOLITH_JSON_FILES.length; i++) {
        try {
          const r = await fetch("./" + MONOLITH_JSON_FILES[i] + "?t=" + stamp, { cache: forceRefresh ? "no-store" : "default" });
          if (!r.ok) continue;
          if (ingestPostsPayload(await r.json(), MONOLITH_JSON_FILES[i]) > 0) break;
        } catch (e) {}
      }
    }

    harvestPostsFromLiveDom();
    LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    reconcileLivePostCounts();
    enhanceTodayTrendingCards();
  }

  function reconcileLivePostCounts() {
    const showingCnt = detectNativeShowingPostsCount();
    if (showingCnt > 0) NATIVE_CANONICAL_LIVE_COUNT = showingCnt;

    // Exact canonical count: prefer admin.html's native Live Published count if observed, else exact deduplicated split-JSON live count
    const canonical = NATIVE_CANONICAL_LIVE_COUNT > 0 ? NATIVE_CANONICAL_LIVE_COUNT : LIVE_POSTS.length;
    if (!canonical) return;

    // 1. Top Sync Bridge Bar
    const headers = document.querySelectorAll("header, div, span");
    for (let i = 0; i < headers.length; i++) {
      const el = headers[i];
      if (el.children.length > 2 || isOwnUiNode(el)) continue;
      if (/live\s+connected\s*\(\s*\d+\s*(posts?|live)/i.test(el.textContent || "")) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let n;
        while ((n = walker.nextNode())) {
          if (/live\s+connected\s*\(\s*\d+\s*(posts?|live)/i.test(n.nodeValue || "")) {
            const rep = n.nodeValue.replace(/(live\s+connected\s*\(\s*)\d+(\s*(?:posts?|live))/i, "$1" + canonical + "$2");
            if (rep !== n.nodeValue) n.nodeValue = rep;
          }
        }
      }
    }

    // 2. Live Published button count
    const btns = document.querySelectorAll("button");
    for (let i = 0; i < btns.length; i++) {
      const b = btns[i];
      if (isOwnUiNode(b) || b.closest("aside")) continue;
      if (/live\s*published\s*\(\s*\d+\s*\)/i.test(b.textContent || "")) {
        const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null);
        let n;
        while ((n = walker.nextNode())) {
          if (/live\s*published\s*\(\s*\d+\s*\)/i.test(n.nodeValue || "")) {
            const rep = n.nodeValue.replace(/(live\s*published\s*\(\s*)\d+(\s*\))/i, "$1" + canonical + "$2");
            if (rep !== n.nodeValue) n.nodeValue = rep;
          }
        }
      }
    }

    // 3. Dashboard `LIVE PUBLISHED` KPI Card
    const cards = document.querySelectorAll(".card, .stat-card, .kpi-card, div");
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c.children.length > 4 || isOwnUiNode(c) || c.closest("aside")) continue;
      const t = (c.textContent || "").trim().replace(/\s+/g, " ");
      if (/^live\s*published\s*\d{1,5}$/i.test(t)) {
        const numNode = Array.from(c.querySelectorAll("h1,h2,h3,strong,b,span,div")).find(function (x) {
          return x.children.length === 0 && /^\s*\d{1,5}\s*$/.test(x.textContent || "");
        });
        if (numNode && numNode.textContent.trim() !== String(canonical)) numNode.textContent = String(canonical);
      }
    }

    // 4. Sidebar `All Live Posts` green badge
    const liveNav = getSidebarNavItems().find(function (el) { return /all\s*live\s*posts/i.test(el.textContent || ""); });
    if (liveNav) {
      let badge = liveNav.querySelector(".snb-live-nav-count");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "snb-live-nav-count";
        badge.style.cssText = "margin-left:auto;background:#10B981;color:#022C22;font-size:10.5px;font-weight:900;padding:1px 7px;border-radius:99px;";
        liveNav.style.display = "flex";
        liveNav.style.alignItems = "center";
        liveNav.appendChild(badge);
      }
      if (badge.textContent !== String(canonical)) badge.textContent = String(canonical);
    }
  }

  // ============================================================================
  // 3. ALL LIVE POSTS -> LATEST PUBLISHED POST ALWAYS ON TOP (ANY CATEGORY!)
  // ============================================================================
  function getRowPublishTimestampScore(tr) {
    const firstTitleCell = tr.querySelector("td:nth-child(2)") || tr.querySelector("td");
    const rawTitle = ((firstTitleCell ? firstTitleCell.textContent : tr.textContent) || "").trim();
    const cleaned = cleanOfficialTitle(rawTitle.split(/\n+/)[0].replace(/\s*(UNSEEN|Expired|Last Date Extended|LATEST)\s*/gi, ""));
    const norm = normKey(cleaned);

    // 1. Exact timestamp from our recent live publish log (highest priority -> newest at Row #1!)
    const recentLog = readRecentPublishTimestamps();
    if (recentLog[norm]) return recentLog[norm];

    // 2. Exact timestamp from loaded JSON post record
    const indexed = LIVE_POST_MAP.get(norm);
    if (indexed && indexed.ts > 0) return indexed.ts;

    // 3. Explicit date inside row text (e.g., "30 Dec 2026" or "2026-12-30")
    const rowTxt = tr.textContent || "";
    const dm = rowTxt.match(/\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+202[4-9]|202[4-9]-\d{2}-\d{2})\b/i);
    if (dm) {
      const p = Date.parse(dm[1]);
      if (!isNaN(p)) return p;
    }

    // 4. `UNSEEN` tag means newly published/auto-synced (rank above older seen posts, below explicitly timed posts)
    if (/\bUNSEEN\b/i.test(rowTxt)) return 1700000000000;
    if (/\bExpired\b/i.test(rowTxt)) return 1000;
    return 100000;
  }

  function enhanceAllLivePostsLatestFirst() {
    const manageHead = Array.from(document.querySelectorAll("h1, h2, h3, div")).find(function (el) {
      return !isOwnUiNode(el) && el.children.length <= 3 && /manage\s*all\s*posts/i.test((el.textContent || "").trim());
    });
    if (!manageHead) return;

    const panel = manageHead.closest("section, div[id], main") || manageHead.parentElement;
    if (!panel) return;
    const table = panel.querySelector("table");
    const tbody = table && table.querySelector("tbody");
    if (!tbody) return;

    // Mount clean Latest-First Sort Control bar above table
    let bar = document.getElementById("snbAllPostsSortBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "snbAllPostsSortBar";
      bar.className = "snb-super-filter-bar";
      bar.style.marginTop = "6px";
      bar.innerHTML =
        '<span style="font-size:12px;font-weight:900;color:#0F766E;">🕒 Post Order:</span>' +
        '<button type="button" class="snb-super-pill active" id="snbSortLatestBtn">🆕 Latest Published on Top (All Categories)</button>' +
        '<button type="button" class="snb-super-pill" id="snbSortOrigBtn">📂 Default Category Order</button>' +
        '<span id="snbLatestPostHint" style="margin-left:auto;font-size:11.5px;font-weight:800;color:#15803D;"></span>';
      table.parentElement.insertBefore(bar, table);

      bar.querySelector("#snbSortLatestBtn").onclick = function () {
        LATEST_FIRST_SORT_ENABLED = true;
        bar.querySelector("#snbSortLatestBtn").classList.add("active");
        bar.querySelector("#snbSortOrigBtn").classList.remove("active");
        sortLivePostsTableRows(tbody);
      };
      bar.querySelector("#snbSortOrigBtn").onclick = function () {
        LATEST_FIRST_SORT_ENABLED = false;
        bar.querySelector("#snbSortOrigBtn").classList.add("active");
        bar.querySelector("#snbSortLatestBtn").classList.remove("active");
        sortLivePostsTableRows(tbody);
      };
    }

    sortLivePostsTableRows(tbody);
  }

  function sortLivePostsTableRows(tbody) {
    const rows = Array.from(tbody.querySelectorAll("tr"));
    if (rows.length < 2) return;

    rows.forEach(function (tr, idx) {
      if (!tr.getAttribute("data-snb-orig-idx")) tr.setAttribute("data-snb-orig-idx", String(idx));
      const oldBadge = tr.querySelector(".snb-latest-row-badge");
      if (oldBadge) oldBadge.remove();
    });

    if (LATEST_FIRST_SORT_ENABLED) {
      const scored = rows.map(function (tr) {
        return { tr: tr, score: getRowPublishTimestampScore(tr), orig: parseInt(tr.getAttribute("data-snb-orig-idx") || "0", 10) };
      });
      scored.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.orig - b.orig;
      });
      scored.forEach(function (item, i) {
        tbody.appendChild(item.tr);
        if (i === 0 && item.score >= 1700000000000) {
          const cell = item.tr.querySelector("td:nth-child(2)") || item.tr.querySelector("td");
          if (cell) {
            const b = document.createElement("span");
            b.className = "snb-latest-row-badge";
            b.textContent = "🆕 LATEST PUBLISHED";
            cell.appendChild(b);
          }
        }
      });
      const hint = document.getElementById("snbLatestPostHint");
      if (hint && scored[0]) {
        const c = scored[0].tr.querySelector("td:nth-child(2)") || scored[0].tr.querySelector("td");
        hint.textContent = "Top: " + ((c ? c.textContent : "").replace(/🆕 LATEST PUBLISHED/g, "").trim().slice(0, 42));
      }
    } else {
      rows.sort(function (a, b) {
        return parseInt(a.getAttribute("data-snb-orig-idx") || "0", 10) - parseInt(b.getAttribute("data-snb-orig-idx") || "0", 10);
      });
      rows.forEach(function (tr) { tbody.appendChild(tr); });
    }
  }

  // ============================================================================
  // 4. TODAY TRENDING ENHANCER (GREEN ALREADY-LIVE + CREAMY SUPER-HOT CLARITY!)
  // ============================================================================
  function matchTrendToLivePost(trendTitle, trendCatHint) {
    if (!LIVE_POSTS.length || !trendTitle) return null;
    const cleanT = cleanOfficialTitle(trendTitle);
    const tNorm = normKey(cleanT);
    const tTokens = tokenizeExamEntities(cleanT);
    if (tTokens.length < 2) return null;
    const tIntent = detectIntent(cleanT, trendCatHint).intent;
    const tYear = extractYear(cleanT);

    let best = null;
    let bestScore = 0;

    for (let i = 0; i < LIVE_POSTS.length; i++) {
      const lp = LIVE_POSTS[i];
      if (lp.norm === tNorm || (tNorm.length >= 12 && lp.norm.indexOf(tNorm) !== -1) || (lp.norm.length >= 12 && tNorm.indexOf(lp.norm) !== -1)) return lp;
      if (!lp.tokens.length) continue;

      const lpSet = new Set(lp.tokens);
      let shared = 0;
      for (let j = 0; j < tTokens.length; j++) if (lpSet.has(tTokens[j])) shared++;
      if (shared < 2) continue;

      const ratio = shared / Math.min(tTokens.length, lp.tokens.length);
      if (tYear && lp.year && tYear !== lp.year) continue;

      const isMatch = (shared >= 2 && ratio >= 0.5) || shared >= 3;
      const score = ratio + (lp.intent === tIntent ? 0.2 : 0) + (shared * 0.05);
      if (isMatch && score > bestScore) { bestScore = score; best = lp; }
    }
    return best;
  }

  function findEnclosingTrendCard(sendBtn) {
    let cur = sendBtn.parentElement;
    let chosen = null;
    let steps = 0;
    while (cur && cur !== document.body && steps < 6) {
      const innerBtns = Array.from(cur.querySelectorAll("button, a")).filter(function (x) {
        return /send\s+to\s+smart\s+scraper/i.test(x.textContent || "");
      });
      if (innerBtns.length > 1) break;
      const txtLen = (cur.textContent || "").trim().length;
      if (txtLen >= 35 && txtLen <= 1400) chosen = cur;
      cur = cur.parentElement;
      steps++;
    }
    return chosen;
  }

  function getTodayTrendingCardElements() {
    const allBtns = Array.from(document.querySelectorAll("button, a")).filter(function (el) {
      return !isOwnUiNode(el) && /send\s+to\s+smart\s+scraper/i.test(el.textContent || "");
    });
    if (!allBtns.length) return [];
    const cards = [];
    const seen = new Set();
    allBtns.forEach(function (btn) {
      const chosen = findEnclosingTrendCard(btn);
      if (chosen && !seen.has(chosen)) {
        seen.add(chosen);
        cards.push({ card: chosen, sendBtn: btn });
      }
    });
    return cards;
  }

  function extractTrendCardInfo(card) {
    const fullTxt = (card.textContent || "").replace(/\s+/g, " ").trim();
    let title = "";
    const heading = card.querySelector("h3, h4, h5, strong, b, [class*='title' i], div[style*='font-weight']");
    if (heading && (heading.textContent || "").trim().length >= 12 && !/already\s+live|super\s*hot|active\s*24h|trending\s*now/i.test(heading.textContent || "")) {
      title = heading.textContent.trim();
    } else {
      const blocks = Array.from(card.querySelectorAll("div, p, span, a")).map(function (n) { return (n.textContent || "").trim(); });
      for (let i = 0; i < blocks.length; i++) {
        const ln = blocks[i];
        if (ln.length >= 18 && ln.length <= 200 && !/^score:/i.test(ln) && !/send to smart scraper/i.test(ln) && !/already live|super hot/i.test(ln) && !/^\d{1,2}\s+[A-Za-z]{3}\s+202/.test(ln)) {
          title = ln;
          break;
        }
      }
    }
    const srcAnchor = card.querySelector("a[href^='http']");
    return {
      title: title,
      sourceUrl: srcAnchor ? srcAnchor.href : "",
      catHint: fullTxt.slice(0, 45).split("•")[0].trim(),
      freshness: /super\s*hot/i.test(fullTxt) ? "super_hot" : (/active\s*24h/i.test(fullTxt) ? "active_24h" : "trending")
    };
  }

  function mountTodayTrendingFilterBar(pairs) {
    const existing = document.getElementById("snbTrendExtraFilterBar");
    if (existing && document.body.contains(existing)) return existing;

    const allCatBtn = Array.from(document.querySelectorAll("button")).find(function (b) {
      return /^\s*all\s*categories\s*$/i.test(b.textContent || "");
    });
    const searchInp = document.querySelector("input[placeholder*='Search exam' i], input[placeholder*='SSC, RRB' i]");

    const bar = document.createElement("div");
    bar.id = "snbTrendExtraFilterBar";
    bar.className = "snb-super-filter-bar";
    bar.innerHTML =
      '<div style="width:100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
        '<span style="font-size:12px;font-weight:900;color:#0F766E;">🔎 Live Published Filter:</span>' +
        '<button type="button" class="snb-super-pill active" data-tfilter="all">All Trends</button>' +
        '<button type="button" class="snb-super-pill live-pill" data-tfilter="live">✅ Already Live Published (<span id="snbLiveMatchCnt">0</span>)</button>' +
        '<button type="button" class="snb-super-pill" data-tfilter="new">🆕 Not Yet Published (<span id="snbNotLiveCnt">0</span>)</button>' +
        '<select id="snbTrendFreshSel">' +
          '<option value="all">All Freshness</option>' +
          '<option value="super_hot">🔥 Super Hot (Last 2h)</option>' +
          '<option value="active_24h">⚡ Active 24h</option>' +
          '<option value="trending">📈 Trending Now</option>' +
        "</select>" +
        '<button type="button" class="snb-super-pill" id="snbRescanLiveBtn" style="margin-left:auto;border-color:#0F766E;color:#0F766E;">🔄 Re-Scan (<span id="snbIndexedPostsCnt">0</span> Live)</button>' +
      "</div>" +
      '<div style="width:100%;font-size:11px;font-weight:800;color:#334155;display:flex;flex-wrap:wrap;gap:10px;padding-top:4px;border-top:1px dashed #86EFAC;">' +
        '<span>🟩 <b>Green Card</b> = Website par Already Live Published</span>' +
        '<span>🟨 <b>Creamy/Yellow Card</b> = 🔥 Super Hot (Last 2h) — Abhi Publish Nahi Hua</span>' +
        '<span>⬜ <b>White Card</b> = Active Trend — Abhi Publish Nahi Hua</span>' +
      "</div>";

    if (allCatBtn && allCatBtn.parentElement && allCatBtn.parentElement.parentElement) {
      allCatBtn.parentElement.parentElement.insertBefore(bar, allCatBtn.parentElement.nextSibling);
    } else if (searchInp && searchInp.parentElement && searchInp.parentElement.parentElement) {
      searchInp.parentElement.parentElement.insertBefore(bar, searchInp.parentElement.nextSibling);
    } else if (pairs.length) {
      const colWrap = pairs[0].card.parentElement && pairs[0].card.parentElement.parentElement;
      if (colWrap && colWrap.parentElement) colWrap.parentElement.insertBefore(bar, colWrap);
    }

    bar.querySelectorAll("[data-tfilter]").forEach(function (b) {
      b.onclick = function () {
        TREND_FILTER_STATE.liveStatus = b.getAttribute("data-tfilter") || "all";
        bar.querySelectorAll("[data-tfilter]").forEach(function (x) { x.classList.toggle("active", x === b); });
        applyTodayTrendingFilters();
      };
    });
    bar.querySelector("#snbTrendFreshSel").onchange = function (e) {
      TREND_FILTER_STATE.freshness = e.target.value || "all";
      applyTodayTrendingFilters();
    };
    bar.querySelector("#snbRescanLiveBtn").onclick = function () { loadCoreLivePublishedPosts(true); };
    return bar;
  }

  function enhanceTodayTrendingCards() {
    const pairs = getTodayTrendingCardElements();
    if (!pairs.length) return;
    mountTodayTrendingFilterBar(pairs);

    let matchedCount = 0;
    pairs.forEach(function (pair) {
      const card = pair.card;
      const info = extractTrendCardInfo(card);
      const liveMatch = matchTrendToLivePost(info.title, info.catHint);

      card.setAttribute("data-snb-live-matched", liveMatch ? "1" : "0");
      card.setAttribute("data-snb-freshness", info.freshness);

      const oldLiveBadge = card.querySelector(".snb-live-match-badge");
      const oldHotBadge = card.querySelector(".snb-hot-notlive-badge");

      if (liveMatch) {
        matchedCount++;
        card.classList.add("snb-trend-already-live");
        if (oldHotBadge) oldHotBadge.remove();
        const badgeTxt = "✅ Already Live Published • " + liveMatch.category;
        if (!oldLiveBadge) {
          const badge = document.createElement("div");
          badge.className = "snb-live-match-badge";
          badge.textContent = badgeTxt;
          card.insertBefore(badge, card.firstChild);
        } else if (oldLiveBadge.textContent !== badgeTxt) oldLiveBadge.textContent = badgeTxt;
      } else {
        card.classList.remove("snb-trend-already-live");
        if (oldLiveBadge) oldLiveBadge.remove();
        // Clearly label Creamy / Super Hot (Last 2h) cards so there is ZERO confusion!
        if (info.freshness === "super_hot") {
          const hotTxt = "🔥 Super Hot (Last 2h) • Not Yet Published";
          if (!oldHotBadge) {
            const hb = document.createElement("div");
            hb.className = "snb-hot-notlive-badge";
            hb.textContent = hotTxt;
            card.insertBefore(hb, card.firstChild);
          }
        } else if (oldHotBadge) {
          oldHotBadge.remove();
        }
      }
    });

    const liveCntEl = document.getElementById("snbLiveMatchCnt");
    const notLiveCntEl = document.getElementById("snbNotLiveCnt");
    const idxCntEl = document.getElementById("snbIndexedPostsCnt");
    const canonical = NATIVE_CANONICAL_LIVE_COUNT > 0 ? NATIVE_CANONICAL_LIVE_COUNT : LIVE_POSTS.length;
    if (liveCntEl) liveCntEl.textContent = String(matchedCount);
    if (notLiveCntEl) notLiveCntEl.textContent = String(Math.max(0, pairs.length - matchedCount));
    if (idxCntEl) idxCntEl.textContent = String(canonical);
    applyTodayTrendingFilters();
  }

  function applyTodayTrendingFilters() {
    getTodayTrendingCardElements().forEach(function (pair) {
      const card = pair.card;
      const isLive = card.getAttribute("data-snb-live-matched") === "1";
      const fresh = card.getAttribute("data-snb-freshness") || "trending";
      let show = true;
      if (TREND_FILTER_STATE.liveStatus === "live" && !isLive) show = false;
      if (TREND_FILTER_STATE.liveStatus === "new" && isLive) show = false;
      if (TREND_FILTER_STATE.freshness !== "all" && fresh !== TREND_FILTER_STATE.freshness) show = false;
      const desired = show ? "" : "none";
      if (card.style.display !== desired) card.style.display = desired;
    });
  }

  function openSidebarSectionByText(labelTxt) {
    const navItems = getSidebarNavItems();
    for (let i = 0; i < navItems.length; i++) {
      if ((navItems[i].textContent || "").toLowerCase().indexOf(labelTxt.toLowerCase()) !== -1) {
        navItems[i].click();
        return true;
      }
    }
    return false;
  }

  window.SNB_OPEN_MANUAL_SCRAP_WITH_DATA = function (dataObj) {
    if (dataObj && typeof dataObj === "object") {
      ACTIVE_ENRICH_CONTEXT = Object.assign({
        cleanTitle: cleanOfficialTitle(dataObj.title || dataObj.cleanTitle || ""),
        category: dataObj.category || "Latest Job",
        sourceUrl: dataObj.official_website || (dataObj.links && dataObj.links.official_website) || ""
      }, dataObj);
    }
    const manualNav = getSidebarNavItems().find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); });
    if (manualNav) handleNavTap(manualNav, false);
    setTimeout(function () {
      if (dataObj && dataObj.title) {
        const prev = document.getElementById("snbSmartPreview");
        if (prev) renderEditableScrapedReviewForm(prev, dataObj);
      }
    }, 220);
  };

  // ============================================================================
  // 5. MANUALLY SCRAP REVIEW: AUTO-TRIGGER 6-AI REAL-TIME SCRAPER + FULL EDITABLE REVIEW + INSTANT LIVE PUBLISH
  // ============================================================================
  function mountSmartScraperDock(forceUpdateContext, preferredHost, autoTriggerNow) {
    const host = preferredHost || findTargetPanelDeep(null, "Manually Scrap Review") || getMainRoot();
    if (!host) return;

    let dock = document.getElementById("snbSmartScraperDock");
    if (!dock) {
      dock = document.createElement("div");
      dock.id = "snbSmartScraperDock";
      dock.className = "snb-smart-dock";
      host.insertBefore(dock, host.firstChild);
    } else {
      dock.style.display = "";
      if (dock.parentNode !== host) host.insertBefore(dock, host.firstChild);
    }

    if (dock.getAttribute("data-snb-dock-ready") !== "1") {
      const ctx = ACTIVE_ENRICH_CONTEXT || { cleanTitle: "", category: "Latest Job", sourceUrl: "" };
      const vault = readVault();

      dock.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
          '<div>' +
            '<div style="font-size:15px;font-weight:900;color:#FACC15;">⚡ 6-AI Real-Time Official Portal Auto-Fill & Deep Scraper (' + VERSION_TAG + ')</div>' +
            '<div style="font-size:11.5px;color:#99F6E4;font-weight:600;">Agentic AI + Narrow AI + Generative AI + Skydive AI + Devine AI + LLM • 100% Real-Time Official Web & PDF Scrape</div>' +
          "</div>" +
          '<div id="snbDockLiveBadgeWrap"></div>' +
        "</div>" +
        '<div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:7px;">' +
          '<input type="text" id="snbSmartTitleInp" class="snb-smart-inp" value="' + esc(ctx.cleanTitle || "") + '" placeholder="Official Exam Title OR Post URL..." autocomplete="off" />' +
          '<select id="snbSmartCatInp" class="snb-smart-inp">' +
            ["Latest Job", "Admit Card", "Result", "Admission", "Answer Key", "Cut-Off", "Exam Analysis", "Syllabus"].map(function (c) {
              return '<option value="' + esc(c) + '"' + (ctx.category === c ? " selected" : "") + ">" + esc(c) + "</option>";
            }).join("") +
          "</select>" +
        "</div>" +
        '<div style="margin-bottom:8px;">' +
          '<input type="url" id="snbSmartSourceUrlInp" class="snb-smart-inp" value="' + esc(ctx.sourceUrl || "") + '" placeholder="Source / Official Notice URL (Auto-filled from Today Trending or paste optional URL)..." autocomplete="off" />' +
        "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:8px;">' +
          '<button type="button" class="snb-smart-btn gold" id="snbRunRealtimeBtn">⚡ Fill Automatically (Real-Time 6-AI Web + Official Sites)</button>' +
          '<button type="button" class="snb-smart-btn teal" id="snbRunGhEnrichBtn">🚀 Deep Enrich via GitHub Action</button>' +
          '<button type="button" class="snb-smart-btn dark" id="snbBridgeSetupToggle">⚙️ Saved Keys & Bridge ' + (vault.bridge_url && vault.github_pat ? "✅" : "⚠️") + "</button>" +
        "</div>" +
        '<div id="snbBridgeSetupRow" style="display:' + (vault.bridge_url ? "none" : "grid") + ';grid-template-columns:1fr;gap:6px;margin-bottom:8px;padding:9px;border-radius:10px;background:rgba(0,0,0,0.32);">' +
          '<div style="font-size:11px;color:#FDE047;font-weight:800;">ℹ️ Note: Normal Chrome tab (Incognito nahi) mein 1 baar save karein taaki browser hamesha yaad rakhe!</div>' +
          '<input type="url" id="snbBridgeUrlInp" class="snb-smart-inp" value="' + esc(vault.bridge_url) + '" placeholder="SNB Bridge LIVE /exec URL (saved once forever)..." autocomplete="off" />' +
          '<input type="password" id="snbDockPatInp" class="snb-smart-inp" value="' + esc(vault.github_pat) + '" placeholder="GitHub PAT (ghp_... — required for Instant Live Publish)" autocomplete="off" />' +
          '<input type="password" id="snbDockGeminiInp" class="snb-smart-inp" value="' + esc(vault.gemini_key) + '" placeholder="Optional Gemini Key backup" autocomplete="off" />' +
          '<button type="button" class="snb-smart-btn green" id="snbSaveBridgeBtn">💾 Save Permanently (Never Ask Again)</button>' +
        "</div>" +
        '<div id="snbSmartStatus" style="font-size:12.5px;font-weight:800;color:#FDE047;"></div>' +
        '<div id="snbSmartPreview" style="margin-top:10px;"></div>';

      dock.setAttribute("data-snb-dock-ready", "1");

      dock.querySelector("#snbBridgeSetupToggle").onclick = function () {
        const row = dock.querySelector("#snbBridgeSetupRow");
        row.style.display = row.style.display === "none" ? "grid" : "none";
      };
      dock.querySelector("#snbSaveBridgeBtn").onclick = function () {
        const saved = saveVault({
          bridge_url: dock.querySelector("#snbBridgeUrlInp").value,
          github_pat: dock.querySelector("#snbDockPatInp").value,
          gemini_key: dock.querySelector("#snbDockGeminiInp").value
        });
        dock.querySelector("#snbBridgeSetupToggle").textContent = "⚙️ Saved Keys & Bridge " + (saved.bridge_url && saved.github_pat ? "✅" : "⚠️");
        dock.querySelector("#snbBridgeSetupRow").style.display = "none";
        dock.querySelector("#snbSmartStatus").textContent = "✅ Bridge URL & GitHub PAT permanently saved!";
        showQuickToast("✅ Keys Saved Permanently!");
      };
      dock.querySelector("#snbRunRealtimeBtn").onclick = function () { executeRealtime6AiScrape(dock); };
      dock.querySelector("#snbRunGhEnrichBtn").onclick = async function () {
        const title = cleanOfficialTitle(dock.querySelector("#snbSmartTitleInp").value);
        const cat = dock.querySelector("#snbSmartCatInp").value;
        const srcU = (dock.querySelector("#snbSmartSourceUrlInp").value || "").trim();
        const st = dock.querySelector("#snbSmartStatus");
        const pat = readVault().github_pat;
        if (!pat) { st.textContent = "⚠️ Pehle '⚙️ Saved Keys & Bridge' mein GitHub PAT save karein."; dock.querySelector("#snbBridgeSetupRow").style.display = "grid"; return; }
        st.textContent = "🚀 Triggering GitHub 6-AI Action...";
        try {
          const r = await fetchWithTimeout(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/snb_smart_enrich.yml/dispatches`, {
            method: "POST",
            headers: { "Authorization": "Bearer " + pat, "Accept": "application/vnd.github+json", "Content-Type": "application/json" },
            body: JSON.stringify({ ref: REPO_BRANCH, inputs: { raw_title: title, category_hint: cat, source_url: srcU } })
          }, 15000);
          st.textContent = (r.ok || r.status === 204) ? "✅ GitHub 6-AI Deep Enrich triggered!" : ("⚠️ GitHub Action HTTP " + r.status);
        } catch (err) { st.textContent = "⚠️ Error: " + err.message; }
      };
    }

    if (forceUpdateContext && ACTIVE_ENRICH_CONTEXT) {
      const tEl = dock.querySelector("#snbSmartTitleInp");
      const cEl = dock.querySelector("#snbSmartCatInp");
      const uEl = dock.querySelector("#snbSmartSourceUrlInp");
      const bWrap = dock.querySelector("#snbDockLiveBadgeWrap");
      if (tEl && ACTIVE_ENRICH_CONTEXT.cleanTitle) tEl.value = ACTIVE_ENRICH_CONTEXT.cleanTitle;
      if (cEl && ACTIVE_ENRICH_CONTEXT.category) cEl.value = ACTIVE_ENRICH_CONTEXT.category;
      if (uEl) uEl.value = ACTIVE_ENRICH_CONTEXT.sourceUrl || "";
      if (bWrap) {
        bWrap.innerHTML = ACTIVE_ENRICH_CONTEXT.alreadyLive
          ? '<span class="snb-live-match-badge">✅ Already Live in ' + esc(ACTIVE_ENRICH_CONTEXT.liveCategory) + " (Update Allowed)</span>"
          : "";
      }
    }

    // AUTO-TRIGGER 6-AI Real-Time Scrape immediately when sent from Today Trending!
    if (autoTriggerNow && ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.cleanTitle) {
      setTimeout(function () { executeRealtime6AiScrape(dock); }, 120);
    }
  }

  async function executeRealtime6AiScrape(dock) {
    const rawInp = (dock.querySelector("#snbSmartTitleInp").value || "").trim();
    const cat = dock.querySelector("#snbSmartCatInp").value;
    const srcUrl = (dock.querySelector("#snbSmartSourceUrlInp").value || "").trim();
    const st = dock.querySelector("#snbSmartStatus");
    const prev = dock.querySelector("#snbSmartPreview");
    if (!rawInp && !srcUrl) { st.textContent = "⚠️ Pehle Exam Title ya Post URL dalein."; return; }

    const v = readVault();
    if (!v.bridge_url) {
      st.textContent = "⚠️ Real-Time 6-AI Scraping ke liye upar box mein apna SNB Bridge LIVE /exec URL 1 baar paste karke 'Save Permanently' dabayein, phir 'Fill Automatically' dabayein!";
      dock.querySelector("#snbBridgeSetupRow").style.display = "grid";
      return;
    }

    const isUrl = /^https?:\/\//i.test(rawInp);
    st.textContent = "🔍 6-AI Engine (Agentic + Narrow + Generative + Skydive + Devine + LLM) real-time official websites & Google se poora data scrap kar raha hai (5–12 sec)...";
    prev.innerHTML = "";

    try {
      const resp = await fetchWithTimeout(v.bridge_url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "deep_scan_full_post",
          link1: isUrl ? rawInp : srcUrl,
          url1: isUrl ? rawInp : srcUrl,
          title_hint: isUrl ? "" : cleanOfficialTitle(rawInp),
          title: isUrl ? "" : cleanOfficialTitle(rawInp),
          category: cat,
          gemini_key: v.gemini_key || ""
        })
      }, 50000);
      const j = await resp.json();
      if (!j || !j.ok || !j.data) {
        st.textContent = "⚠️ Bridge response error: " + ((j && (j.message || j.error)) || "Invalid response");
        return;
      }
      LAST_SCRAPED_POST = j.data;
      ACTIVE_ENRICH_CONTEXT = Object.assign({}, ACTIVE_ENRICH_CONTEXT || {}, j.data);
      st.textContent = `✅ 6-AI Real-Time Scrape Complete (${j.data._engine || "Verified"} • ${j.data.sources_scanned || 1} sources scanned) — Verify karke 1 click mein Live Website par Publish karein!`;
      renderEditableScrapedReviewForm(prev, j.data);
    } catch (err) {
      st.textContent = "⚠️ Real-time bridge error: " + (err && err.name === "AbortError" ? "Timeout — dobara click karein" : err.message);
    }
  }

  function renderEditableScrapedReviewForm(container, d) {
    if (!container || !d) return;
    const dates = d.important_dates || {};
    const fee = d.application_fee || {};
    const age = d.age_limit || {};
    const links = d.links || {};

    const toLines = function (arr) {
      if (!Array.isArray(arr)) return String(arr || "");
      return arr.map(function (x) {
        if (typeof x === "string") return x;
        if (x && typeof x === "object") return Object.values(x).filter(Boolean).join(" | ");
        return "";
      }).filter(Boolean).join("\n");
    };

    const linksHtml = (d.all_official_links || []).slice(0, 5).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" style="color:#67E8F9;font-size:11.5px;margin-right:10px;">🔗 ' + esc(l.label || l.url) + "</a>";
    }).join("");
    const pdfHtml = (d.all_pdf_links || []).slice(0, 4).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" style="color:#FDE047;font-size:11.5px;margin-right:10px;">📄 ' + esc(l.label || "Official PDF") + "</a>";
    }).join("");

    container.innerHTML =
      '<div style="background:rgba(255,255,255,0.07);border:1.5px solid #14B8A6;border-radius:12px;padding:12px;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div style="font-size:13.5px;font-weight:900;color:#67E8F9;">📋 Verified Real-Time Scraped Post (Editable Review Before Live Publish)</div>' +
          '<div style="font-size:11px;color:#A7F3D0;font-weight:800;">' + esc(d.enriched_at_ist || nowIstStr()) + '</div>' +
        '</div>' +
        '<div class="snb-review-edit-grid">' +
          '<div class="snb-review-field" style="grid-column:1 / -1;"><label>Official Post Title *</label><input id="snbRevTitle" value="' + esc(d.title || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Category</label><select id="snbRevCat">' +
            ["Latest Job", "Admit Card", "Result", "Admission", "Answer Key", "Cut-Off", "Exam Analysis", "Syllabus"].map(function (c) {
              return '<option value="' + esc(c) + '"' + (String(d.category || "").toLowerCase() === c.toLowerCase() ? " selected" : "") + ">" + esc(c) + "</option>";
            }).join("") +
          '</select></div>' +
          '<div class="snb-review-field"><label>Organization / Board</label><input id="snbRevOrg" value="' + esc(d.organization || "") + '" /></div>' +
          '<div class="snb-review-field"><label>State / Scope</label><input id="snbRevState" value="' + esc(d.state || "All India") + '" /></div>' +
          '<div class="snb-review-field"><label>Total Vacancies</label><input id="snbRevVac" value="' + esc(d.total_vacancies || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Apply Start Date</label><input id="snbRevStart" value="' + esc(dates.apply_start || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Last Date to Apply</label><input id="snbRevLast" value="' + esc(dates.last_date || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Exam / Release Date</label><input id="snbRevExam" value="' + esc(dates.exam_date || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Fee (Gen / OBC / EWS)</label><input id="snbRevFeeGen" value="' + esc(fee.gen_obc_ews || d.fee_general || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Fee (SC / ST / Female)</label><input id="snbRevFeeSc" value="' + esc(fee.sc_st_female || d.fee_sc_st_female || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Age Limit (Min - Max)</label><input id="snbRevAge" value="' + esc([age.min_age || d.min_age, age.max_age || d.max_age].filter(Boolean).join(" to ")) + '" /></div>' +
          '<div class="snb-review-field"><label>Apply Online / Primary URL</label><input id="snbRevApplyUrl" value="' + esc(links.apply_url || d.apply_online_url || d.primary_action_url || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Notification PDF URL</label><input id="snbRevPdfUrl" value="' + esc(links.notification_pdf_url || d.notification_pdf_url || "") + '" /></div>' +
          '<div class="snb-review-field"><label>Official Website URL</label><input id="snbRevOffUrl" value="' + esc(links.official_website || d.official_website || "") + '" /></div>' +
          '<div class="snb-review-field" style="grid-column:1 / -1;"><label>Short Summary</label><textarea id="snbRevSummary" rows="2">' + esc(d.short_summary || "") + '</textarea></div>' +
          '<div class="snb-review-field" style="grid-column:1 / -1;"><label>Qualification & Eligibility (1 point per line)</label><textarea id="snbRevQual" rows="3">' + esc(toLines(d.post_wise_qualification || d.section_qualification)) + '</textarea></div>' +
          '<div class="snb-review-field" style="grid-column:1 / -1;"><label>Selection Process (1 stage per line)</label><textarea id="snbRevSel" rows="2">' + esc(toLines(d.selection_process || d.section_selection)) + '</textarea></div>' +
        '</div>' +
        (linksHtml || pdfHtml ? ('<div style="margin-top:8px;">' + linksHtml + pdfHtml + '</div>') : '') +
        '<div style="margin-top:11px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<button type="button" class="snb-smart-btn green" id="snbDirectLivePublishBtn">🚀 Publish Live to Website Instantly</button>' +
          '<button type="button" class="snb-smart-btn gold" id="snbSendToAddEditBtn">📝 Open & Auto-Fill Inside Add / Edit Post</button>' +
        '</div>' +
        '<div id="snbRevPubStatus" style="margin-top:7px;font-size:12px;font-weight:900;color:#86EFAC;"></div>' +
      '</div>';

    function collectEditedPost() {
      const qualLines = (container.querySelector("#snbRevQual").value || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      const selLines = (container.querySelector("#snbRevSel").value || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
      const applyU = (container.querySelector("#snbRevApplyUrl").value || "").trim();
      const pdfU = (container.querySelector("#snbRevPdfUrl").value || "").trim();
      const offU = (container.querySelector("#snbRevOffUrl").value || "").trim();
      return Object.assign({}, d, {
        title: cleanOfficialTitle(container.querySelector("#snbRevTitle").value),
        category: container.querySelector("#snbRevCat").value,
        organization: (container.querySelector("#snbRevOrg").value || "").trim(),
        state: (container.querySelector("#snbRevState").value || "All India").trim(),
        total_vacancies: (container.querySelector("#snbRevVac").value || "").trim(),
        short_summary: (container.querySelector("#snbRevSummary").value || "").trim(),
        important_dates: Object.assign({}, dates, {
          apply_start: (container.querySelector("#snbRevStart").value || "").trim(),
          last_date: (container.querySelector("#snbRevLast").value || "").trim(),
          exam_date: (container.querySelector("#snbRevExam").value || "").trim()
        }),
        application_fee: Object.assign({}, fee, {
          gen_obc_ews: (container.querySelector("#snbRevFeeGen").value || "").trim(),
          sc_st_female: (container.querySelector("#snbRevFeeSc").value || "").trim()
        }),
        fee_general: (container.querySelector("#snbRevFeeGen").value || "").trim(),
        fee_sc_st_female: (container.querySelector("#snbRevFeeSc").value || "").trim(),
        post_wise_qualification: qualLines,
        section_qualification: qualLines,
        selection_process: selLines,
        section_selection: selLines,
        apply_online_url: applyU,
        notification_pdf_url: pdfU,
        official_website: offU,
        primary_action_url: applyU || offU || pdfU,
        links: Object.assign({}, links, { apply_url: applyU, notification_pdf_url: pdfU, official_website: offU }),
        visible_sections: readCurrentEditorSectionToggles()
      });
    }

    container.querySelector("#snbDirectLivePublishBtn").onclick = async function () {
      const btn = container.querySelector("#snbDirectLivePublishBtn");
      const pubSt = container.querySelector("#snbRevPubStatus");
      btn.disabled = true;
      btn.textContent = "⏳ Publishing Live...";
      const edited = collectEditedPost();
      await publishPostLiveToGitHubNow(edited, pubSt);
      btn.disabled = false;
      btn.textContent = "🚀 Publish Live to Website Instantly";
    };

    container.querySelector("#snbSendToAddEditBtn").onclick = function () {
      const edited = collectEditedPost();
      openSidebarSectionByText("Add / Edit Post");
      setTimeout(function () {
        mountPerPostSectionControls();
        mountAddEditInstantPublishBar();
        if (typeof window.SNB_AUTOFILL_ADD_EDIT_FORM === "function") window.SNB_AUTOFILL_ADD_EDIT_FORM(edited);
      }, 220);
    };
  }


  // ============================================================================
  // 5B. AUTO-VERIFIED PENDING REVIEW QUEUE (`snb_trending_review_queue.json`)
  //     Displays every double-verified unpublished Today Trending post directly
  //     inside `Manually Scrap Review` + updates Sidebar & Dashboard Review Count!
  // ============================================================================
  async function loadAutoTrendingReviewQueue(forceRefresh) {
    try {
      const stamp = forceRefresh ? Date.now() : Math.floor(Date.now() / 45000);
      const r = await fetch("./" + TRENDING_REVIEW_QUEUE_FILE + "?t=" + stamp, { cache: "no-store" });
      if (!r.ok) return AUTO_REVIEW_QUEUE_DATA;
      const data = await r.json();
      if (data && Array.isArray(data.items)) {
        AUTO_REVIEW_QUEUE_DATA = data;
        updateReviewQueueBadges(data.items.length);
        const host = document.getElementById("snbAutoReviewInbox");
        if (host && host.offsetParent !== null) renderAutoReviewInboxCards(host);
      }
    } catch (e) {}
    return AUTO_REVIEW_QUEUE_DATA;
  }

  function updateReviewQueueBadges(pendingCount) {
    const manualNav = getSidebarNavItems().find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); });
    if (manualNav) {
      const badge = manualNav.querySelector("span:last-child");
      if (badge && /^\s*\d+\s*$/.test(badge.textContent || "")) {
        badge.textContent = String(pendingCount);
      }
    }
    const cards = document.querySelectorAll(".card, .stat-card, .kpi-card, div");
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c.children.length > 4 || isOwnUiNode(c) || c.closest("aside")) continue;
      const t = (c.textContent || "").trim().replace(/\s+/g, " ");
      if (/^review\s*queue\s*\d{1,5}$/i.test(t)) {
        const numNode = Array.from(c.querySelectorAll("h1,h2,h3,strong,b,span,div")).find(function (x) {
          return x.children.length === 0 && /^\s*\d{1,5}\s*$/.test(x.textContent || "");
        });
        if (numNode && pendingCount > 0) numNode.textContent = String(pendingCount);
      }
    }
  }

  async function removePostFromAutoReviewQueueGitHub(trendHash, titleToRemove) {
    const pat = cleanSecretStr(readVault().github_pat);
    AUTO_REVIEW_QUEUE_DATA.items = (AUTO_REVIEW_QUEUE_DATA.items || []).filter(function (x) {
      return x && x.trend_hash !== trendHash && normKey(x.title) !== normKey(titleToRemove);
    });
    AUTO_REVIEW_QUEUE_DATA.total_pending_review = AUTO_REVIEW_QUEUE_DATA.items.length;
    updateReviewQueueBadges(AUTO_REVIEW_QUEUE_DATA.items.length);
    if (!pat) return { ok: false, reason: "NO_TOKEN" };
    const got = await githubGetJson(TRENDING_REVIEW_QUEUE_FILE);
    if (!got.ok || !got.data) return { ok: false, reason: "NOT_FOUND" };
    const nextData = Object.assign({}, got.data, {
      items: (got.data.items || []).filter(function (x) {
        return x && x.trend_hash !== trendHash && normKey(x.title) !== normKey(titleToRemove);
      }),
      last_synced_ist: nowIstStr()
    });
    nextData.total_pending_review = nextData.items.length;
    return await githubCommitJson(TRENDING_REVIEW_QUEUE_FILE, nextData, "SNB Review Queue Updated [" + nowIstStr() + "]", got.sha);
  }

  function mountAutoReviewInbox(preferredHost) {
    const host = preferredHost || findTargetPanelDeep(null, "Manually Scrap Review") || getMainRoot();
    if (!host) return;
    let box = document.getElementById("snbAutoReviewInbox");
    if (!box) {
      box = document.createElement("div");
      box.id = "snbAutoReviewInbox";
      box.style.cssText = "margin:0 0 14px 0;font-family:system-ui,-apple-system,sans-serif;";
      const dock = document.getElementById("snbSmartScraperDock");
      if (dock && dock.parentNode === host) host.insertBefore(box, dock.nextSibling);
      else host.insertBefore(box, host.firstChild);
    }
    box.style.display = "block";
    renderAutoReviewInboxCards(box);
    loadAutoTrendingReviewQueue(true).then(function () { renderAutoReviewInboxCards(box); });
  }

  function renderAutoReviewInboxCards(container) {
    if (!container) return;
    const items = Array.isArray(AUTO_REVIEW_QUEUE_DATA.items) ? AUTO_REVIEW_QUEUE_DATA.items : [];
    const syncTime = AUTO_REVIEW_QUEUE_DATA.last_synced_ist || "Not synced yet";
    const backlog = Number(AUTO_REVIEW_QUEUE_DATA.remaining_unpublished_backlog || 0);

    const fmtDateLabel = function (k) {
      return String(k || "").replace(/_/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    };

    container.innerHTML =
      '<div style="background:#FFFFFF;border:2px solid #0F766E;border-radius:14px;padding:13px;color:#0F172A;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;border-bottom:1.5px solid #E2E8F0;padding-bottom:9px;margin-bottom:10px;">' +
          '<div>' +
            '<div style="font-size:15px;font-weight:900;color:#0F766E;">📥 Auto Double-Verified Pending Review Queue (' + items.length + ' Posts)</div>' +
            '<div style="font-size:11.5px;font-weight:700;color:#475569;">Last 6-AI Sync: ' + esc(syncTime) + (backlog > 0 ? (' • Remaining Unpublished Backlog: ' + backlog) : '') + '</div>' +
          '</div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
            '<button type="button" class="snb-smart-btn teal" id="snbReloadAutoRevBtn">🔄 Refresh List</button>' +
            '<button type="button" class="snb-smart-btn gold" id="snbTriggerAutoRevWorkflowBtn">⚡ Run 6-AI Deep Review Engine Now</button>' +
          '</div>' +
        '</div>' +
        '<div id="snbAutoRevActionStatus" style="font-size:12px;font-weight:800;color:#0F766E;margin-bottom:8px;"></div>' +
        (items.length === 0
          ? '<div style="padding:14px;background:#F8FAFC;border:1.3px dashed #94A3B8;border-radius:10px;font-size:12.5px;font-weight:700;color:#475569;">Abhi Pending Review Queue mein koi naya auto-verified post nahi hai. Upar <b>⚡ Run 6-AI Deep Review Engine Now</b> dabayein ya GitHub Actions mein <b>snb_trending_to_review.yml</b> run karein.</div>'
          : '<div style="display:grid;gap:10px;">' + items.map(function (it, idx) {
              const vm = it.verification_meta || {};
              const dates = it.important_dates || {};
              const datePills = Object.keys(dates).filter(function (k) { return dates[k]; }).map(function (k) {
                return '<span style="background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;padding:2px 7px;border-radius:7px;font-size:11px;font-weight:800;">📅 ' + esc(fmtDateLabel(k)) + ': ' + esc(dates[k]) + '</span>';
              }).join(" ");
              const fees = it.category_wise_fees || null;
              const feeStr = fees ? Object.keys(fees).filter(function (k) { return fees[k]; }).map(function (k) { return fmtDateLabel(k) + ": " + fees[k]; }).join(" | ") : "";
              const age = it.category_wise_age_limit || null;
              const ageStr = age ? Object.keys(age).filter(function (k) { return age[k]; }).map(function (k) { return fmtDateLabel(k) + ": " + age[k]; }).join(" | ") : "";
              const vLinks = (it.verified_links && it.verified_links.official_links) || [];
              const vPdfs = (it.verified_links && it.verified_links.official_pdfs) || [];
              const missing = Array.isArray(vm.needs_manual_check) ? vm.needs_manual_check : [];

              return (
                '<div style="border:1.5px solid ' + (vm.double_verified ? "#16A34A" : "#F59E0B") + ';border-radius:12px;padding:11px;background:' + (vm.double_verified ? "#F0FDF4" : "#FFFBEB") + ';">' +
                  '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:5px;">' +
                    '<span style="background:#0F766E;color:#FFF;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:900;">' + esc(it.category || "Latest Job") + ' • ' + esc(it.intent || "") + '</span>' +
                    '<span style="background:' + (vm.double_verified ? "#15803D" : "#B45309") + ';color:#FFF;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:900;">' + (vm.double_verified ? "✅ Double Verified" : "⚠️ Partial Verify") + ' (' + esc(vm.verification_score || 0) + '/100)</span>' +
                    '<span style="background:#E2E8F0;color:#334155;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:800;">' + esc(vm.engine_used || "6-AI") + '</span>' +
                    (it.total_posts ? '<span style="background:#DCFCE7;color:#166534;padding:2px 8px;border-radius:99px;font-size:10.5px;font-weight:900;">👥 Posts: ' + esc(it.total_posts) + '</span>' : '') +
                  '</div>' +
                  '<div style="font-size:14px;font-weight:900;color:#0F172A;margin-bottom:4px;">' + esc(it.title) + '</div>' +
                  '<div style="font-size:12px;color:#334155;margin-bottom:6px;">' + esc(it.short_summary || "") + '</div>' +
                  (datePills ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;">' + datePills + '</div>' : '') +
                  (feeStr ? '<div style="font-size:11.5px;font-weight:800;color:#0F172A;margin-bottom:4px;">💰 Fees: ' + esc(feeStr) + '</div>' : '') +
                  (ageStr ? '<div style="font-size:11.5px;font-weight:800;color:#0F172A;margin-bottom:4px;">🎂 Age & Relaxation: ' + esc(ageStr) + '</div>' : '') +
                  (Array.isArray(it.document_verification_requirements) && it.document_verification_requirements.length ? '<div style="font-size:11.5px;font-weight:700;color:#1E293B;margin-bottom:4px;">📑 Documents: ' + esc(it.document_verification_requirements.join(" • ")) + '</div>' : '') +
                  '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0;">' +
                    vLinks.slice(0, 4).map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" style="color:#0369A1;font-size:11.5px;font-weight:800;">✅ 🔗 ' + esc(l.label || l.url) + ' (HTTP ' + esc(l.http_status || 200) + ')</a>'; }).join("") +
                    vPdfs.slice(0, 3).map(function (l) { return '<a href="' + esc(l.url) + '" target="_blank" style="color:#B45309;font-size:11.5px;font-weight:800;">✅ 📄 ' + esc(l.label || "Official PDF") + '</a>'; }).join("") +
                  '</div>' +
                  (missing.length ? '<div style="font-size:11px;font-weight:800;color:#B91C1C;margin-bottom:6px;">⚠️ Manual Check Recommended: ' + esc(missing.join(", ")) + '</div>' : '') +
                  '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:6px;">' +
                    '<button type="button" class="snb-smart-btn green" data-rev-pub="' + idx + '">🚀 Approve & Publish Live</button>' +
                    '<button type="button" class="snb-smart-btn gold" data-rev-edit="' + idx + '">📝 Edit Full Details</button>' +
                    '<button type="button" class="snb-smart-btn red" data-rev-del="' + idx + '">🗑️ Dismiss</button>' +
                  '</div>' +
                '</div>'
              );
            }).join("") + '</div>'
        ) +
      '</div>';

    const stEl = container.querySelector("#snbAutoRevActionStatus");
    container.querySelector("#snbReloadAutoRevBtn").onclick = async function () {
      stEl.textContent = "🔄 Fetching latest double-verified queue...";
      await loadAutoTrendingReviewQueue(true);
      renderAutoReviewInboxCards(container);
      stEl.textContent = "✅ Queue refreshed (" + (AUTO_REVIEW_QUEUE_DATA.items || []).length + " posts).";
    };

    container.querySelector("#snbTriggerAutoRevWorkflowBtn").onclick = async function () {
      const pat = cleanSecretStr(readVault().github_pat);
      if (!pat) { stEl.textContent = "⚠️ Pehle Screen Visibility Control -> Credential Vault mein GitHub PAT save karein."; return; }
      stEl.textContent = "🚀 Triggering snb_trending_to_review.yml on GitHub Actions...";
      try {
        const r = await fetchWithTimeout(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/snb_trending_to_review.yml/dispatches`, {
          method: "POST",
          headers: { "Authorization": "Bearer " + pat, "Accept": "application/vnd.github+json", "Content-Type": "application/json" },
          body: JSON.stringify({ ref: REPO_BRANCH, inputs: { triggered_by: "admin-panel", max_batch: "15" } })
        }, 15000);
        stEl.textContent = (r.ok || r.status === 204)
          ? "✅ 6-AI Deep Review Engine started! 2–3 minute baad '🔄 Refresh List' dabayein."
          : ("⚠️ GitHub Action HTTP " + r.status + " (Confirm snb_trending_to_review.yml is uploaded in .github/workflows/)");
      } catch (err) {
        stEl.textContent = "⚠️ Trigger error: " + err.message;
      }
    };

    container.querySelectorAll("[data-rev-pub]").forEach(function (btn) {
      btn.onclick = async function () {
        const it = items[parseInt(btn.getAttribute("data-rev-pub"), 10)];
        if (!it) return;
        btn.disabled = true;
        btn.textContent = "⏳ Publishing...";
        const linksRole = (it.verified_links && it.verified_links.primary_by_role) || {};
        const postPayload = Object.assign({}, it, {
          total_vacancies: it.total_posts || "",
          apply_online_url: linksRole.apply_url || "",
          notification_pdf_url: linksRole.notification_pdf_url || linksRole.result_pdf_url || "",
          official_website: linksRole.official_website || "",
          primary_action_url: linksRole.apply_url || linksRole.admit_card_url || linksRole.result_url || linksRole.answer_key_url || linksRole.official_website || ""
        });
        const res = await publishPostLiveToGitHubNow(postPayload, stEl);
        if (res && res.ok) {
          await removePostFromAutoReviewQueueGitHub(it.trend_hash, it.title);
          renderAutoReviewInboxCards(container);
        } else {
          btn.disabled = false;
          btn.textContent = "🚀 Approve & Publish Live";
        }
      };
    });

    container.querySelectorAll("[data-rev-edit]").forEach(function (btn) {
      btn.onclick = function () {
        const it = items[parseInt(btn.getAttribute("data-rev-edit"), 10)];
        if (!it) return;
        const prev = document.getElementById("snbSmartPreview");
        const linksRole = (it.verified_links && it.verified_links.primary_by_role) || {};
        const mapped = Object.assign({}, it, {
          total_vacancies: it.total_posts || "",
          application_fee: it.category_wise_fees ? {
            gen_obc_ews: it.category_wise_fees.general_ur || it.category_wise_fees.obc_ews || "",
            sc_st_female: it.category_wise_fees.sc_st_pwbd_female || ""
          } : {},
          age_limit: it.category_wise_age_limit ? {
            min_age: it.category_wise_age_limit.minimum_age || "",
            max_age: it.category_wise_age_limit.maximum_age || ""
          } : {},
          links: {
            apply_url: linksRole.apply_url || linksRole.admit_card_url || linksRole.result_url || "",
            notification_pdf_url: linksRole.notification_pdf_url || linksRole.result_pdf_url || "",
            official_website: linksRole.official_website || ""
          },
          all_official_links: (it.verified_links && it.verified_links.official_links) || [],
          all_pdf_links: (it.verified_links && it.verified_links.official_pdfs) || [],
          post_wise_qualification: it.eligibility || []
        });
        if (prev) {
          renderEditableScrapedReviewForm(prev, mapped);
          prev.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      };
    });

    container.querySelectorAll("[data-rev-del]").forEach(function (btn) {
      btn.onclick = async function () {
        const it = items[parseInt(btn.getAttribute("data-rev-del"), 10)];
        if (!it || !confirm("Dismiss '" + it.title + "' from Pending Review Queue?")) return;
        stEl.textContent = "🗑️ Removing from Pending Review Queue...";
        await removePostFromAutoReviewQueueGitHub(it.trend_hash, it.title);
        renderAutoReviewInboxCards(container);
        stEl.textContent = "✅ Dismissed from Pending Review Queue.";
      };
    });
  }

  // ============================================================================
  // 6. ADD / EDIT POST: INSTANT LIVE WEBSITE PUBLISH BAR (WORKS WITH LINK/PDF/PHOTO AUTOFILL)
  // ============================================================================
  function mountAddEditInstantPublishBar() {
    const forms = Array.from(document.querySelectorAll("form, [id*='addEdit' i], [id*='postEditor' i]")).filter(function (el) {
      if (el.offsetParent === null || isOwnUiNode(el)) return false;
      return Boolean(el.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i]"));
    });
    forms.forEach(function (formEl) {
      if (formEl.querySelector("#snbAddEditInstantBar")) return;
      const bar = document.createElement("div");
      bar.id = "snbAddEditInstantBar";
      bar.className = "snb-super-filter-bar";
      bar.style.cssText = "background:#ECFDF5;border:2px solid #16A34A;margin:10px 0;";
      bar.innerHTML =
        '<div style="font-size:12px;font-weight:900;color:#166534;">🚀 Instant Live Website Publish (GitHub + Live Sync):</div>' +
        '<button type="button" class="snb-smart-btn green" id="snbAddEditDirectPubBtn">✅ Publish Live to Website Now (Latest on Top)</button>' +
        '<span id="snbAddEditDirectPubSt" style="font-size:12px;font-weight:800;color:#0F766E;"></span>';
      formEl.appendChild(bar);

      bar.querySelector("#snbAddEditDirectPubBtn").onclick = async function () {
        const readF = function (re) {
          const el = Array.from(formEl.querySelectorAll("input, select, textarea")).find(function (x) {
            return re.test(((x.id || "") + " " + (x.name || "") + " " + (x.placeholder || "")).toLowerCase());
          });
          return el ? (el.value || "").trim() : "";
        };
        const title = readF(/title|post\s*name|headline/);
        const cat = readF(/category|cat\b|section/) || detectIntent(title, "").category;
        const postObj = {
          title: title,
          category: cat,
          organization: readF(/org|board|department/),
          state: readF(/state/) || "All India",
          total_vacancies: readF(/vacanc|total\s*post/),
          short_summary: readF(/summary|short\s*desc|description/),
          important_dates: {
            apply_start: readF(/apply\s*start|start\s*date/),
            last_date: readF(/last\s*date|closing/),
            exam_date: readF(/exam\s*date|admit|result\s*date/)
          },
          application_fee: {
            gen_obc_ews: readF(/fee.*gen|general.*fee/),
            sc_st_female: readF(/fee.*sc|sc.*st.*fee/)
          },
          apply_online_url: readF(/apply.*url|apply.*link|registration.*url/),
          notification_pdf_url: readF(/pdf|notification.*url/),
          official_website: readF(/official.*web|official.*url/),
          visible_sections: readCurrentEditorSectionToggles()
        };
        await publishPostLiveToGitHubNow(postObj, bar.querySelector("#snbAddEditDirectPubSt"));
      };
    });
  }

  // ============================================================================
  // 7. TOP-OF-EDITOR PER-POST 6-SECTION VISIBILITY CONTROLS
  // ============================================================================
  function getDefaultSectionsMap() {
    return { qualification: true, selection: true, exam_pattern: true, highlights: true, roadmap_90: true, revision_30: true };
  }
  function readCurrentEditorSectionToggles() {
    const map = getDefaultSectionsMap();
    document.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) {
      const k = cb.getAttribute("data-sec-key");
      if (k) map[k] = Boolean(cb.checked);
    });
    return map;
  }
  function getActiveEditorPostKey(container) {
    const titleInp = container.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i], #snbSmartTitleInp");
    const val = titleInp ? (titleInp.value || "").trim() : "";
    return val ? normKey(cleanOfficialTitle(val)) : "";
  }
  function mountPerPostSectionControls() {
    const forms = Array.from(document.querySelectorAll("form, [id*='addEdit' i], [id*='postEditor' i], [id*='editModal' i]")).filter(function (el) {
      if (el.offsetParent === null || el.closest("#snbVisOverlay") || el.closest("#snbSmartScraperDock")) return false;
      return Boolean(el.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i]"));
    });
    forms.forEach(function (formEl) {
      if (formEl.querySelector(".snb-post-sec-box")) return;
      const box = document.createElement("div");
      box.className = "snb-post-sec-box";
      const curKey = getActiveEditorPostKey(formEl);
      const savedMap = Object.assign(getDefaultSectionsMap(), (curKey && VIS_CFG.post_section_overrides[curKey]) || {});
      box.innerHTML =
        '<div class="snb-post-sec-head">' +
          '<div><div style="font-size:13.5px;font-weight:900;color:#0F766E;">👁️ Post Detail Sections Visibility (Top Control)</div>' +
          '<div style="font-size:11px;color:#475569;font-weight:700;">☑️ Tick = DIKHEGA &nbsp;|&nbsp; ☐ Untick = HIDE</div></div>' +
          '<div style="display:flex;gap:6px;"><button type="button" class="snb-super-pill" data-sec-all="1">☑️ Tick All</button><button type="button" class="snb-super-pill active" data-sec-save="1">💾 Save Section Settings</button></div>' +
        "</div>" +
        '<div class="snb-post-sec-grid">' +
          POST_SECTIONS.map(function (sec) {
            const c = savedMap[sec.key] !== false;
            return '<label class="snb-post-sec-item' + (c ? "" : " unchecked") + '"><input type="checkbox" class="snb-post-sec-cb" data-sec-key="' + sec.key + '"' + (c ? " checked" : "") + " /><span>" + esc(sec.label) + "</span></label>";
          }).join("") +
        '</div><div class="snb-sec-status" style="font-size:11.5px;font-weight:800;color:#0F766E;margin-top:6px;"></div>';
      formEl.insertBefore(box, formEl.firstChild);
      box.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) {
        cb.onchange = function () { cb.closest(".snb-post-sec-item").classList.toggle("unchecked", !cb.checked); };
      });
      box.querySelector("[data-sec-all]").onclick = function () {
        box.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) { cb.checked = true; cb.closest(".snb-post-sec-item").classList.remove("unchecked"); });
      };
      box.querySelector("[data-sec-save]").onclick = async function () {
        const k = getActiveEditorPostKey(formEl);
        const stEl = box.querySelector(".snb-sec-status");
        if (!k) { stEl.textContent = "⚠️ Pehle is post ka Title fill karein."; return; }
        VIS_CFG.post_section_overrides[k] = readCurrentEditorSectionToggles();
        await saveVisibilityConfigEverywhere(stEl);
      };
    });
  }

  // ============================================================================
  // 8. KBT WINNER LIST & LEADERBOARD: REAL INLINE `✏️ Edit` & `🗑️ Delete` (Name, Score, Date)
  // ============================================================================
  function detectActiveKbtApiConfig() {
    const v = readVault();
    let apiUrl = v.kbt_url || "";
    let pin = v.kbt_pin || "SNB2026ADMIN";
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const val = String(localStorage.getItem(k) || "").trim();
        if (!apiUrl && /kbt/i.test(k)) {
          const m = val.match(/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_\-]+\/exec/);
          if (m) apiUrl = m[0];
        }
        if (/kbt.*pin/i.test(k) && val.length >= 4 && val.length <= 40) pin = val.replace(/^"|"$/g, "");
      }
      if (!apiUrl && window.KBT_API_URL) apiUrl = String(window.KBT_API_URL).trim();
    } catch (e) {}
    return { apiUrl: apiUrl, pin: pin };
  }

  function enhanceKbtLeaderboardWithEditDelete() {
    const kbtRoot = Array.from(document.querySelectorAll("#snbKbtAdminView, #snbKbtAdminPanel, #snbKbtAdminOverlay, section[id*='kbt' i], div[id*='kbtAdmin' i], body > div")).find(function (el) {
      if (isOwnUiNode(el)) return false;
      const cs = window.getComputedStyle(el);
      return cs.display !== "none" && /kaun\s*banega\s*topper\s*admin/i.test((el.textContent || "").slice(0, 400));
    });
    if (!kbtRoot) return;

    const tables = kbtRoot.querySelectorAll("table");
    tables.forEach(function (tbl) {
      if (tbl.offsetParent === null) return;
      const headRow = tbl.querySelector("thead tr") || tbl.querySelector("tr");
      if (!headRow) return;
      const headTexts = Array.from(headRow.querySelectorAll("th, td")).map(function (c) { return (c.textContent || "").trim().toLowerCase(); });
      if (!headTexts.some(function (h) { return /name|player|winner|score|points|date|mobile|email/.test(h); })) return;

      // Add uniform "Actions" header column if not already present
      if (!headRow.querySelector(".snb-kbt-act-th")) {
        const th = document.createElement("th");
        th.className = "snb-kbt-act-th";
        th.textContent = "Edit / Delete";
        th.style.cssText = "padding:6px 8px;text-align:center;white-space:nowrap;";
        headRow.appendChild(th);
      }

      const nameIdx = headTexts.findIndex(function (h) { return /name|player|winner|aspirant/.test(h); });
      const scoreIdx = headTexts.findIndex(function (h) { return /score|points|marks|total/.test(h); });
      const dateIdx = headTexts.findIndex(function (h) { return /date|day|week|time|submitted/.test(h); });
      const contactIdx = headTexts.findIndex(function (h) { return /mobile|phone|email|contact/.test(h); });
      const sheetHint = /submission|anti-?cheat/i.test(kbtRoot.textContent.slice(0, 600)) && headTexts.some(function (h) { return /ip|device|submission/.test(h); })
        ? "KBT_Submissions" : "KBT_WeeklyLeaderboard";

      const rows = tbl.querySelectorAll("tbody tr");
      rows.forEach(function (tr, rowIdx) {
        if (tr.querySelector(".snb-kbt-act-td")) return;
        const cells = Array.from(tr.querySelectorAll("td"));
        if (cells.length < 2) return;

        const rowData = {
          rowIndex: rowIdx,
          sheet: sheetHint,
          name: (cells[nameIdx >= 0 ? nameIdx : 1] && cells[nameIdx >= 0 ? nameIdx : 1].textContent || "").trim(),
          score: (cells[scoreIdx >= 0 ? scoreIdx : 2] && cells[scoreIdx >= 0 ? scoreIdx : 2].textContent || "").trim(),
          date: (cells[dateIdx >= 0 ? dateIdx : Math.min(3, cells.length - 1)] && cells[dateIdx >= 0 ? dateIdx : Math.min(3, cells.length - 1)].textContent || "").trim(),
          contact: contactIdx >= 0 && cells[contactIdx] ? (cells[contactIdx].textContent || "").trim() : ""
        };

        const td = document.createElement("td");
        td.className = "snb-kbt-act-td";
        td.style.cssText = "padding:5px 6px;text-align:center;white-space:nowrap;";
        td.innerHTML =
          '<div class="snb-kbt-row-actions">' +
            '<button type="button" class="snb-kbt-act-btn edit">✏️ Edit</button>' +
            '<button type="button" class="snb-kbt-act-btn del">🗑️ Delete</button>' +
          '</div>';
        tr.appendChild(td);

        td.querySelector(".edit").onclick = function () {
          openKbtRowEditModal(rowData, cells, { nameIdx: nameIdx >= 0 ? nameIdx : 1, scoreIdx: scoreIdx >= 0 ? scoreIdx : 2, dateIdx: dateIdx >= 0 ? dateIdx : Math.min(3, cells.length - 1) });
        };

        td.querySelector(".del").onclick = async function () {
          if (!confirm("KBT Winner/Player '" + rowData.name + "' (Score: " + rowData.score + ") ko permanently delete karein?")) return;
          const cfg = detectActiveKbtApiConfig();
          if (!cfg.apiUrl) {
            openKbtRowEditModal(rowData, cells, null, true);
            return;
          }
          showQuickToast("⏳ Deleting from KBT Google Sheet...");
          try {
            const r = await fetchWithTimeout(cfg.apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({
                action: "admin_delete_entry",
                pin: cfg.pin,
                sheet: rowData.sheet,
                orig_name: rowData.name,
                orig_score: rowData.score,
                orig_date: rowData.date,
                orig_contact: rowData.contact
              })
            }, 20000);
            const j = await r.json();
            if (j && j.ok) {
              tr.remove();
              showQuickToast("✅ KBT Entry Permanently Deleted from Sheet!");
            } else {
              showQuickToast("⚠️ KBT Backend Patch required: " + ((j && j.error) || "Unsupported action"), true);
            }
          } catch (err) {
            showQuickToast("⚠️ KBT Delete error: " + err.message, true);
          }
        };
      });
    });
  }

  function openKbtRowEditModal(rowData, cells, idxMap, isDeleteConfig) {
    const old = document.getElementById("snbKbtEditModalOverlay");
    if (old) old.remove();
    const cfg = detectActiveKbtApiConfig();

    const ov = document.createElement("div");
    ov.id = "snbKbtEditModalOverlay";
    ov.innerHTML =
      '<div style="width:100%;max-width:460px;background:#FFF;color:#0F172A;border-radius:14px;border:2px solid #0F766E;padding:15px;box-shadow:0 20px 50px rgba(0,0,0,0.45);">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1.5px solid #E2E8F0;padding-bottom:8px;margin-bottom:10px;">' +
          '<div style="font-size:15px;font-weight:900;color:#0F766E;">' + (isDeleteConfig ? "🗑️ Confirm KBT Delete & Backend URL" : "✏️ Edit KBT Winner / Player Record") + '</div>' +
          '<button type="button" class="snb-smart-btn red" id="snbKbtEdClose" style="padding:5px 10px;">✕ Close</button>' +
        '</div>' +
        '<div style="display:grid;gap:8px;">' +
          '<div><label style="font-size:11px;font-weight:800;color:#475569;">Player / Winner Name</label><input id="snbKbtEdName" value="' + esc(rowData.name) + '" style="width:100%;box-sizing:border-box;padding:8px;border:1.3px solid #94A3B8;border-radius:8px;font-weight:700;" /></div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#475569;">Score / Points</label><input id="snbKbtEdScore" value="' + esc(rowData.score) + '" style="width:100%;box-sizing:border-box;padding:8px;border:1.3px solid #94A3B8;border-radius:8px;font-weight:700;" /></div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#475569;">Date / Week</label><input id="snbKbtEdDate" value="' + esc(rowData.date) + '" style="width:100%;box-sizing:border-box;padding:8px;border:1.3px solid #94A3B8;border-radius:8px;font-weight:700;" /></div>' +
          '<div style="padding-top:6px;border-top:1px dashed #CBD5E1;">' +
            '<label style="font-size:11px;font-weight:800;color:#0369A1;">SNB KBT Backend LIVE /exec URL (Saved Once)</label>' +
            '<input id="snbKbtEdApiUrl" value="' + esc(cfg.apiUrl) + '" placeholder="https://script.google.com/macros/s/.../exec" style="width:100%;box-sizing:border-box;padding:7px;border:1.3px solid #93C5FD;border-radius:8px;font-size:12px;" />' +
          '</div>' +
          '<div><label style="font-size:11px;font-weight:800;color:#0369A1;">KBT Admin PIN</label><input type="password" id="snbKbtEdPin" value="' + esc(cfg.pin) + '" style="width:100%;box-sizing:border-box;padding:7px;border:1.3px solid #93C5FD;border-radius:8px;font-size:12px;" /></div>' +
          '<div id="snbKbtEdSt" style="font-size:12px;font-weight:800;color:#0F766E;"></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:4px;">' +
            '<button type="button" class="snb-smart-btn green" id="snbKbtEdSaveBtn">💾 Save Real Update to Google Sheet</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    ov.querySelector("#snbKbtEdClose").onclick = function () { ov.remove(); };

    ov.querySelector("#snbKbtEdSaveBtn").onclick = async function () {
      const apiU = cleanSecretStr(ov.querySelector("#snbKbtEdApiUrl").value);
      const pinV = cleanSecretStr(ov.querySelector("#snbKbtEdPin").value);
      const newName = (ov.querySelector("#snbKbtEdName").value || "").trim();
      const newScore = (ov.querySelector("#snbKbtEdScore").value || "").trim();
      const newDate = (ov.querySelector("#snbKbtEdDate").value || "").trim();
      const st = ov.querySelector("#snbKbtEdSt");

      if (!apiU) { st.style.color = "#DC2626"; st.textContent = "⚠️ Apna SNB KBT Backend LIVE /exec URL dalein."; return; }
      saveVault({ kbt_url: apiU, kbt_pin: pinV });
      st.style.color = "#0369A1";
      st.textContent = "⏳ Updating KBT Google Sheet permanently...";

      try {
        const r = await fetchWithTimeout(apiU, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "admin_update_entry",
            pin: pinV,
            sheet: rowData.sheet,
            orig_name: rowData.name,
            orig_score: rowData.score,
            orig_date: rowData.date,
            orig_contact: rowData.contact,
            new_name: newName,
            new_score: newScore,
            new_date: newDate
          })
        }, 20000);
        const j = await r.json();
        if (j && j.ok) {
          if (idxMap && cells) {
            if (cells[idxMap.nameIdx]) cells[idxMap.nameIdx].textContent = newName;
            if (cells[idxMap.scoreIdx]) cells[idxMap.scoreIdx].textContent = newScore;
            if (cells[idxMap.dateIdx]) cells[idxMap.dateIdx].textContent = newDate;
          }
          st.style.color = "#15803D";
          st.textContent = "✅ KBT Google Sheet & Live Leaderboard Updated!";
          showQuickToast("✅ KBT Winner Record Updated!");
          setTimeout(function () { ov.remove(); }, 900);
        } else {
          st.style.color = "#DC2626";
          st.textContent = "⚠️ Backend error: " + ((j && j.error) || "SNB KBT Backend LIVE.gs mein admin_update_entry patch add karein");
        }
      } catch (err) {
        st.style.color = "#DC2626";
        st.textContent = "⚠️ Network error: " + err.message;
      }
    };
  }

  // ============================================================================
  // 9. SCREEN VISIBILITY CONTROL (STICKY ALWAYS-VISIBLE `✕ Close` + REAL TRIGGERS!)
  // ============================================================================
  function mountVisibilitySidebarButton() {
    const existing = document.getElementById("snbVisSidebarBtn");
    if (existing && document.body.contains(existing)) return;
    const navItems = getSidebarNavItems();
    const anchor = navItems.find(function (el) { return /kbt\s*topper\s*admin/i.test(el.textContent || ""); })
      || navItems.find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); })
      || navItems.find(function (el) { return /today\s*trending/i.test(el.textContent || ""); });
    if (!anchor || !anchor.parentNode) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "snbVisSidebarBtn";
    btn.innerHTML = '<span>🎛️ Screen Visibility Control</span><span style="font-size:10px;background:#FACC15;color:#031522;padding:2px 6px;border-radius:99px;font-weight:900;">NEW</span>';
    btn.onclick = function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      handleNavTap(btn, false);
    };
    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }

  function getMergedMainScreenGroups() {
    const groups = MAIN_SCREEN_GROUPS.map(function (g) { return { group: g.group, items: g.items.slice() }; });
    let localDisc = [];
    try { localDisc = JSON.parse(localStorage.getItem(LS_DISCOVERED_KEY) || "[]"); } catch (e) {}
    const allDisc = (VIS_CFG.discovered_elements || []).concat(Array.isArray(localDisc) ? localDisc : []);
    const customList = Array.isArray(VIS_CFG.custom_main_selectors) ? VIS_CFG.custom_main_selectors : [];
    const extraItems = [];
    const seen = new Set();
    customList.concat(allDisc).forEach(function (it) {
      if (!it || !it.key || seen.has(it.key)) return;
      seen.add(it.key);
      extraItems.push({ key: it.key, label: (it.label || it.key) + (it.selector ? (" (" + it.selector + ")") : "") });
    });
    if (extraItems.length) groups.push({ group: "Auto-Discovered & Future Custom Elements", items: extraItems });
    return groups;
  }

  function syncVisOverlayToVisualViewport() {
    const ov = document.getElementById("snbVisOverlay");
    if (!ov) return;
    const vv = window.visualViewport;
    if (vv && vv.width > 0 && vv.height > 0) {
      ov.style.top = Math.max(0, Math.round(vv.offsetTop)) + "px";
      ov.style.left = Math.max(0, Math.round(vv.offsetLeft)) + "px";
      ov.style.width = Math.round(vv.width) + "px";
      ov.style.height = Math.round(vv.height) + "px";
    } else {
      ov.style.top = "0px";
      ov.style.left = "0px";
      ov.style.width = "100vw";
      ov.style.height = (window.innerHeight ? (window.innerHeight + "px") : "100dvh");
    }
  }

  function closeScreenVisibilityModal(fromPopState) {
    const ov = document.getElementById("snbVisOverlay");
    if (ov) ov.remove();

    // Cleanly detach VisualViewport listeners
    if (VIS_VV_HANDLER) {
      try {
        if (window.visualViewport) {
          window.visualViewport.removeEventListener("resize", VIS_VV_HANDLER);
          window.visualViewport.removeEventListener("scroll", VIS_VV_HANDLER);
        }
        window.removeEventListener("resize", VIS_VV_HANDLER);
      } catch (e) {}
      VIS_VV_HANDLER = null;
    }

    // Restore page scrolling
    document.body.style.overflow = PREV_BODY_OVERFLOW;
    document.documentElement.style.overflow = PREV_HTML_OVERFLOW;

    // Clean up browser history entry pushed when modal opened
    if (VIS_MODAL_HISTORY_PUSHED) {
      VIS_MODAL_HISTORY_PUSHED = false;
      if (!fromPopState) {
        IGNORE_NEXT_POPSTATE = true;
        try { history.back(); } catch (e) { IGNORE_NEXT_POPSTATE = false; }
        setTimeout(function () { IGNORE_NEXT_POPSTATE = false; }, 350);
      }
    }
  }

  function installBackButtonAndGestureHandlers() {
    if (window.__SNB_BACK_HANDLERS_V61__) return;
    window.__SNB_BACK_HANDLERS_V61__ = true;

    // 1. Android Device Back Button & OS Screen Edge Back Gesture (`popstate`)
    window.addEventListener("popstate", function () {
      if (IGNORE_NEXT_POPSTATE) {
        IGNORE_NEXT_POPSTATE = false;
        return;
      }
      if (document.getElementById("snbVisOverlay")) {
        closeScreenVisibilityModal(true);
        showQuickToast("✅ Screen Visibility Closed");
        return;
      }
      const kbtEdit = document.getElementById("snbKbtEditModalOverlay");
      if (kbtEdit) {
        kbtEdit.remove();
        return;
      }
      if (KBT_HISTORY_PUSHED) {
        KBT_HISTORY_PUSHED = false;
        closeKbtAdminOverlayCleanly(false);
      }
    });

    // 2. Keyboard Escape Key
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (document.getElementById("snbVisOverlay")) closeScreenVisibilityModal(false);
        const kbtEdit = document.getElementById("snbKbtEditModalOverlay");
        if (kbtEdit) kbtEdit.remove();
      }
    });
  }

  function openScreenVisibilityModal() {
    if (document.getElementById("snbVisOverlay")) closeScreenVisibilityModal(false);

    PREV_BODY_OVERFLOW = document.body.style.overflow || "";
    PREV_HTML_OVERFLOW = document.documentElement.style.overflow || "";
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const overlay = document.createElement("div");
    overlay.id = "snbVisOverlay";
    overlay.innerHTML = '<div id="snbVisPanel"></div>';
    document.body.appendChild(overlay);

    // Tap dark backdrop outside modal -> close
    overlay.onclick = function (e) { if (e.target === overlay) closeScreenVisibilityModal(false); };

    // In-screen left-edge swipe-right gesture -> close smoothly on touch devices!
    let sx = 0, sy = 0, swiping = false;
    overlay.addEventListener("touchstart", function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      sx = ev.touches[0].clientX;
      sy = ev.touches[0].clientY;
      swiping = sx <= 52;
    }, { passive: true });
    overlay.addEventListener("touchend", function (ev) {
      if (!swiping || !ev.changedTouches || !ev.changedTouches.length) return;
      const dx = ev.changedTouches[0].clientX - sx;
      const dy = Math.abs(ev.changedTouches[0].clientY - sy);
      swiping = false;
      if (dx >= 75 && dy <= 65) {
        closeScreenVisibilityModal(false);
        showQuickToast("✅ Screen Visibility Closed");
      }
    }, { passive: true });

    // Lock overlay exact size to visible mobile viewport (immune to Android Desktop Mode zoom/scroll!)
    syncVisOverlayToVisualViewport();
    VIS_VV_HANDLER = syncVisOverlayToVisualViewport;
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", VIS_VV_HANDLER);
      window.visualViewport.addEventListener("scroll", VIS_VV_HANDLER);
    }
    window.addEventListener("resize", VIS_VV_HANDLER);

    // Push history state so Android Device Back button & Screen Edge Back swipe close the modal!
    try {
      history.pushState({ snbVisModal: true, ts: Date.now() }, "", window.location.href);
      VIS_MODAL_HISTORY_PUSHED = true;
    } catch (e) {}

    buildScreenVisibilityShell();
    renderVisibilityGroupsOnly();
  }

  function renderVaultStatusBadges(panel) {
    const v = readVault();
    const wrap = panel.querySelector("#snbVaultBadgesRow");
    if (!wrap) return;
    wrap.innerHTML =
      '<span class="' + (v.github_pat ? "snb-vault-saved-pill" : "snb-vault-missing-pill") + '">' +
        (v.github_pat ? ("✅ GitHub PAT Saved (" + esc(maskSecretPreview(v.github_pat, false)) + ")") : "⚠️ GitHub PAT Not Set") +
      '</span>' +
      '<span class="' + (v.bridge_url ? "snb-vault-saved-pill" : "snb-vault-missing-pill") + '">' +
        (v.bridge_url ? ("✅ Bridge LIVE URL Saved (" + esc(maskSecretPreview(v.bridge_url, true)) + ")") : "⚠️ Bridge URL Not Set") +
      '</span>' +
      '<span class="' + (v.kbt_url ? "snb-vault-saved-pill" : "snb-vault-missing-pill") + '">' +
        (v.kbt_url ? ("✅ KBT Backend URL Saved") : "ℹ️ KBT URL Optional") +
      '</span>';
  }

  function buildScreenVisibilityShell() {
    const panel = document.getElementById("snbVisPanel");
    if (!panel) return;
    const groups = getMergedMainScreenGroups();
    const vault = readVault();
    const hasCoreCreds = Boolean(vault.github_pat && vault.bridge_url);
    const groupOpts = ['<option value="all">All Website Sections</option>'].concat(
      groups.map(function (g) { return '<option value="' + esc(g.group) + '">' + esc(g.group) + "</option>"; })
    ).join("");

    panel.innerHTML =
      '<div id="snbVisStickyHead">' +
        '<button type="button" class="snb-vis-back-pill" id="snbVisBackBtn">← Back</button>' +
        '<div style="flex:1 1 auto;min-width:0;text-align:center;">' +
          '<div style="font-size:14.5px;font-weight:900;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">🎛️ Screen Visibility (' + VERSION_TAG + ')</div>' +
          '<div style="font-size:10.5px;font-weight:800;color:#FDE047;margin-top:1px;">☑️ TICK = HIDE &nbsp;|&nbsp; ☐ UNTICK = SHOW • Back/Swipe to Close</div>' +
        '</div>' +
        '<button type="button" class="snb-vis-close-pill" id="snbVisCloseBtn">✕ Close</button>' +
      '</div>' +
      '<div id="snbVisScrollBody">' +
        '<div class="snb-super-filter-bar">' +
          '<input type="search" id="snbVisSearchInp" value="' + esc(VIS_FILTER_STATE.search) + '" placeholder="Search tool, category, button, KBT, books..." style="flex:1;min-width:160px;" autocomplete="off" />' +
          '<select id="snbVisGroupSel">' + groupOpts + "</select>" +
          '<button type="button" class="snb-super-pill" id="snbVisOnlyHiddenBtn">🚫 Hidden Only (0)</button>' +
          '<button type="button" class="snb-super-pill" id="snbVisShowAllBtn">♻️ Untick All</button>' +
        '</div>' +
        '<div id="snbVisSaveStatus" style="font-size:12.5px;font-weight:800;color:#0F766E;margin-bottom:10px;"></div>' +
        '<div id="snbVisGroupsContainer"></div>' +
        '<div class="snb-vis-group" style="background:#EFF6FF;border-color:#93C5FD;">' +
          '<div style="font-size:13px;font-weight:900;color:#1D4ED8;margin-bottom:7px;">➕ Future Element / Custom Selector Controller</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:7px;">' +
            '<input type="text" id="snbCustLbl" placeholder="Element Name" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
            '<input type="text" id="snbCustSel" placeholder="CSS Selector / #ID" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
            '<button type="button" class="snb-smart-btn teal" id="snbAddCustBtn">+ Add</button>' +
          '</div>' +
        '</div>' +
        '<div class="snb-vis-group" style="background:#F0FDF4;border-color:#10B981;">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
            '<div style="font-size:13px;font-weight:900;color:#065F46;">🔐 Permanent Credential Vault (Save Once in Normal Chrome Tab)</div>' +
            '<button type="button" class="snb-super-pill" id="snbVaultEditToggleBtn" style="border-color:#0F766E;color:#0F766E;">' + (hasCoreCreds ? "✏️ Edit Saved Keys" : "▼ Hide Inputs") + '</button>' +
          '</div>' +
          '<div id="snbVaultBadgesRow" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;"></div>' +
          '<div id="snbVaultInputsWrap" style="display:' + (hasCoreCreds ? "none" : "grid") + ';grid-template-columns:1fr;gap:7px;">' +
            '<input type="password" id="snbVisPatInp" value="' + esc(vault.github_pat) + '" placeholder="GitHub PAT (ghp_...)" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
            '<input type="url" id="snbVisBridgeInp" value="' + esc(vault.bridge_url) + '" placeholder="SNB Bridge LIVE /exec URL" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
            '<input type="url" id="snbVisKbtInp" value="' + esc(vault.kbt_url) + '" placeholder="SNB KBT Backend LIVE /exec URL (for KBT Winner Edit/Delete)" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
            '<input type="password" id="snbVisGemInp" value="' + esc(vault.gemini_key) + '" placeholder="Optional Gemini API Key backup" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
            '<button type="button" class="snb-smart-btn green" id="snbSavePatBtn">💾 Save All Keys Permanently</button>' +
          '</div>' +
          '<div id="snbVaultLocalStatus" style="font-size:12.5px;font-weight:900;color:#15803D;margin-top:7px;"></div>' +
        '</div>' +
      '</div>' +
      '<div id="snbVisStickyFoot">' +
        '<button type="button" class="snb-smart-btn green" id="snbVisSaveGhBtn" style="flex:1;justify-content:center;">💾 Save to GitHub</button>' +
        '<button type="button" class="snb-vis-close-pill" id="snbVisCloseBtnFoot">✕ Close</button>' +
      '</div>';

    renderVaultStatusBadges(panel);

    const closeModal = function () { closeScreenVisibilityModal(false); };
    panel.querySelector("#snbVisBackBtn").onclick = closeModal;
    panel.querySelector("#snbVisCloseBtn").onclick = closeModal;
    panel.querySelector("#snbVisCloseBtnFoot").onclick = closeModal;
    panel.querySelector("#snbVisSearchInp").oninput = function (e) { VIS_FILTER_STATE.search = e.target.value || ""; renderVisibilityGroupsOnly(); };
    panel.querySelector("#snbVisGroupSel").onchange = function (e) { VIS_FILTER_STATE.group = e.target.value || "all"; renderVisibilityGroupsOnly(); };
    panel.querySelector("#snbVisOnlyHiddenBtn").onclick = function () { VIS_FILTER_STATE.onlyHidden = !VIS_FILTER_STATE.onlyHidden; renderVisibilityGroupsOnly(); };
    panel.querySelector("#snbVisShowAllBtn").onclick = async function () {
      VIS_CFG.hidden_main_elements = {};
      broadcastVisibilityNow();
      renderVisibilityGroupsOnly();
      await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus"));
    };
    panel.querySelector("#snbVisSaveGhBtn").onclick = async function () { await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus")); };

    panel.querySelector("#snbVaultEditToggleBtn").onclick = function () {
      const wrap = panel.querySelector("#snbVaultInputsWrap");
      const open = wrap.style.display === "none";
      wrap.style.display = open ? "grid" : "none";
      panel.querySelector("#snbVaultEditToggleBtn").textContent = open ? "▼ Hide Inputs" : "✏️ Edit Saved Keys";
    };

    panel.querySelector("#snbSavePatBtn").onclick = function () {
      const saved = saveVault({
        github_pat: panel.querySelector("#snbVisPatInp").value,
        bridge_url: panel.querySelector("#snbVisBridgeInp").value,
        kbt_url: panel.querySelector("#snbVisKbtInp").value,
        gemini_key: panel.querySelector("#snbVisGemInp").value
      });
      renderVaultStatusBadges(panel);
      panel.querySelector("#snbVaultInputsWrap").style.display = "none";
      panel.querySelector("#snbVaultEditToggleBtn").textContent = "✏️ Edit Saved Keys";
      const msg = "✅ Permanently Saved in Browser Vault! (" +
        (saved.github_pat ? "GitHub PAT ✅ " : "") +
        (saved.bridge_url ? "Bridge URL ✅ " : "") +
        (saved.kbt_url ? "KBT URL ✅" : "") + ")";
      panel.querySelector("#snbVaultLocalStatus").textContent = msg;
      const topSt = document.getElementById("snbVisSaveStatus");
      if (topSt) { topSt.style.color = "#15803D"; topSt.textContent = msg; }
      showQuickToast("✅ All Keys Saved Permanently!");
    };

    panel.querySelector("#snbAddCustBtn").onclick = async function () {
      const lbl = (panel.querySelector("#snbCustLbl").value || "").trim();
      const sel = (panel.querySelector("#snbCustSel").value || "").trim();
      if (!lbl || !sel) return;
      VIS_CFG.custom_main_selectors = VIS_CFG.custom_main_selectors || [];
      VIS_CFG.custom_main_selectors.push({ key: "custom_" + normKey(lbl), label: lbl, selector: sel });
      panel.querySelector("#snbCustLbl").value = ""; panel.querySelector("#snbCustSel").value = "";
      renderVisibilityGroupsOnly();
      await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus"));
    };
  }

  function renderVisibilityGroupsOnly() {
    const container = document.getElementById("snbVisGroupsContainer");
    if (!container) return;
    const groups = getMergedMainScreenGroups();
    const hiddenMap = VIS_CFG.hidden_main_elements || {};
    const hiddenCount = Object.keys(hiddenMap).filter(function (k) { return hiddenMap[k] === true; }).length;
    const onlyHidBtn = document.getElementById("snbVisOnlyHiddenBtn");
    if (onlyHidBtn) {
      onlyHidBtn.textContent = "🚫 Hidden Only (" + hiddenCount + ")";
      onlyHidBtn.classList.toggle("active", VIS_FILTER_STATE.onlyHidden);
    }

    const groupsHtml = groups.map(function (g) {
      if (VIS_FILTER_STATE.group !== "all" && VIS_FILTER_STATE.group !== g.group) return "";
      const filteredItems = g.items.filter(function (it) {
        const isHid = hiddenMap[it.key] === true;
        if (VIS_FILTER_STATE.onlyHidden && !isHid) return false;
        if (VIS_FILTER_STATE.search && it.label.toLowerCase().indexOf(VIS_FILTER_STATE.search.toLowerCase()) === -1) return false;
        return true;
      });
      if (!filteredItems.length) return "";
      return (
        '<div class="snb-vis-group">' +
          '<div style="font-size:13.5px;font-weight:900;color:#0F766E;">' + esc(g.group) + " (" + filteredItems.length + ")</div>" +
          '<div class="snb-vis-grid">' +
            filteredItems.map(function (it) {
              const isHiddenTicked = hiddenMap[it.key] === true;
              return '<label class="snb-vis-row' + (isHiddenTicked ? " is-hidden-tick" : "") + '"><span>' + esc(it.label) + '</span><input type="checkbox" class="snb-main-hide-cb" data-mkey="' + esc(it.key) + '"' + (isHiddenTicked ? " checked" : "") + " /></label>";
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    container.innerHTML = groupsHtml || '<div style="text-align:center;padding:24px;color:#64748B;font-weight:700;">No matching elements found.</div>';
    container.querySelectorAll(".snb-main-hide-cb").forEach(function (cb) {
      cb.onchange = async function () {
        const k = cb.getAttribute("data-mkey");
        VIS_CFG.hidden_main_elements = VIS_CFG.hidden_main_elements || {};
        VIS_CFG.hidden_main_elements[k] = Boolean(cb.checked);
        cb.closest(".snb-vis-row").classList.toggle("is-hidden-tick", cb.checked);
        const hc = Object.keys(VIS_CFG.hidden_main_elements).filter(function (x) { return VIS_CFG.hidden_main_elements[x] === true; }).length;
        if (onlyHidBtn) onlyHidBtn.textContent = "🚫 Hidden Only (" + hc + ")";
        broadcastVisibilityNow();
        await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus"));
      };
    });
  }

  // ============================================================================
  // ZERO-LAG BOOT
  // ============================================================================
  async function boot() {
    installLightweightFetchTap();
    injectStyles();
    installVaultAutoCapture();
    installBulletproofClickRouter();
    installBackButtonAndGestureHandlers();

    try {
      const loc = JSON.parse(localStorage.getItem(LS_VIS_KEY) || "null");
      if (loc && typeof loc === "object") VIS_CFG = Object.assign(VIS_CFG, loc);
    } catch (e) {}

    try {
      const r = await fetch("./" + VIS_CFG_FILE + "?t=" + Date.now(), { cache: "no-store" });
      if (r.ok) {
        const rem = await r.json();
        if (rem && typeof rem === "object") VIS_CFG = Object.assign(VIS_CFG, rem);
      }
    } catch (e) {}

    try {
      const disc = JSON.parse(localStorage.getItem(LS_DISCOVERED_KEY) || "[]");
      if (Array.isArray(disc) && disc.length) {
        const merged = (VIS_CFG.discovered_elements || []).slice();
        const have = new Set(merged.map(function (x) { return x.key; }));
        disc.forEach(function (d) { if (d && d.key && !have.has(d.key)) merged.push(d); });
        VIS_CFG.discovered_elements = merged;
      }
    } catch (e) {}

    ensureSidebarButtonsAlwaysVisible();
    syncVaultToVisibleInputs();
    loadCoreLivePublishedPosts(false);
    loadAutoTrendingReviewQueue(false);
    setInterval(ensureSidebarButtonsAlwaysVisible, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
