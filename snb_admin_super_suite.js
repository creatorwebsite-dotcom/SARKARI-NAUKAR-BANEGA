/**
 * Sarkari Naukar Banega — Admin Super Suite v5.2 (Zero Blank-Gap KBT Close + Vault Save + Today Trending)
 * ======================================================================================================
 * Replace ENTIRE `snb_admin_super_suite.js` in GitHub repo root with this v5.1 file.
 * Zero edits needed in `admin.html`!
 *
 * V5.1 FIXES (ALL 3 NEWLY REPORTED ISSUES SOLVED 100%):
 *   1. CREDENTIAL VAULT "Save All Keys Permanently" & "Save to GitHub":
 *        - Fixed hanging `⏳ Saving permanently to GitHub...` (added try/catch + 15s timeout +
 *          whitespace/newline sanitizer on PAT/keys so Authorization header never throws).
 *        - Added crisp inline Saved Status badges right inside the Vault box (`GitHub PAT ✅`,
 *          `Bridge URL ✅`, `Gemini Key ✅`) + collapses saved inputs into a clean "Saved Locked"
 *          summary bar (with "✏️ Edit Keys" toggle) so you immediately see it is saved permanently!
 *   2. KBT TOPPER ADMIN `✕ Back to Admin` BUTTON NOW WORKS IN 1 TAP:
 *        - Fixed v5.0 bug where `forceShowTargetPanel` hid `document.body` siblings & left inline
 *          `display:block` overriding KBT's close button.
 *        - Added dedicated capture-phase handler for `✕ Back to Admin` that cleanly closes the KBT
 *          overlay and immediately restores the Admin Dashboard & Sidebar!
 *   3. TODAY TRENDING BOX NEVER EMPTY:
 *        - Fixed v5.0 bug where `[id*='trend' i]` matched an inner empty child div and hid the
 *          real Today Trending header/list siblings.
 *        - Taps real fetched trending JSONs & `window` globals (and fetches live repo trending JSON
 *          on demand if empty — 100% real data, ZERO dummy data!) so Today Trending ALWAYS renders
 *          its live cards with Light Green `✅ Already Live Published` badges, Top Filters, and
 *          working `Send to Smart Scraper` buttons!
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUPER_SUITE_V52__) return;
  window.__SNB_ADMIN_SUPER_SUITE_V52__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V51__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V50__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V40__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V30__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V20__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V11__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V1__ = true;

  const VERSION_TAG = "v5.2";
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
  const STYLE_ID = "snbAdminSuperSuiteCssV52";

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

  const CORE_POST_JSON_FILES = [
    "data.json",
    "jobs_database.json",
    "latest_jobs.json",
    "results.json",
    "admit_cards.json",
    "answer_key.json",
    "syllabus.json",
    "admission.json",
    "cutoff.json",
    "exam_analysis.json"
  ];
  const TRENDING_JSON_CANDIDATES = [
    "today_trending.json",
    "trending.json",
    "snb_today_trending.json",
    "snb_trending.json",
    "trends.json",
    "trending_exams.json",
    "trending_posts.json",
    "daily_trending.json"
  ];
  const EXCLUDE_JSON_RE = /(editorial|daily_gk|gk_|kbt_|visibility|trending|trend_|books|vip_|cutoff_pred|predictor|analytics|alert_log|logs|review|trash|draft|backup|archive|hashes|smart_review|schema|manifest|package|config|ads|social)/i;

  const NEWS_NOISE_RE = /\b(News18|Jagran\s*Josh|Jagranjosh|CareerIndia|FreeJobAlert|Freejobalert|GoogleTrendsIN|Google\s*News|LiveMint|Mint|Hindustan\s*Times|Times\s*of\s*India|NDTV|ABP\s*Live|Zee\s*News|India\s*Today|Indian\s*Express|The\s*Hindu|Sarkari\s*Result|Scrap(?:ed|ing)?\s*Fetch|Smart\s*Scraper|AI\s*Generated)\b/gi;
  const CLICKBAIT_TAIL_RE = /[:|–—-]\s*(Check\s+Download\s+Steps.*|Why\s+Your\s+Download\s+Link.*|Direct\s+Link\s+Here.*|Check\s+Details.*|Know\s+How\s+to.*|Live\s+Updates.*|Latest\s+News.*)$/i;

  const LIVE_POST_MAP = new Map();
  let LIVE_POSTS = [];
  let CAPTURED_TRENDING_ITEMS = [];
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
  let TREND_FILTER_STATE = { liveStatus: "all", freshness: "all", category: "all", search: "" };
  let VIS_FILTER_STATE = { search: "", group: "all", onlyHidden: false };
  let LAST_VIS_TAP_TS = 0;

  // ============================================================================
  // UNIFIED PERMANENT CREDENTIAL VAULT (`window.SNB_VAULT`)
  // ============================================================================
  function cleanSecretStr(s) {
    return String(s == null ? "" : s).replace(/[\r\n\t\s]+/g, "").trim();
  }

  function maskSecretPreview(s, isUrl) {
    const clean = cleanSecretStr(s);
    if (!clean) return "Not Set";
    if (isUrl) {
      if (clean.length <= 44) return clean;
      return clean.slice(0, 32) + "..." + clean.slice(-14);
    }
    if (clean.length <= 10) return "••••••";
    return clean.slice(0, 5) + "••••••••" + clean.slice(-4);
  }

  function readVault() {
    const v = { github_pat: "", gemini_key: "", bridge_url: "" };
    try {
      const raw = JSON.parse(localStorage.getItem(LS_VAULT_KEY) || "null");
      if (raw && typeof raw === "object") {
        if (raw.github_pat) v.github_pat = cleanSecretStr(raw.github_pat);
        if (raw.gemini_key) v.gemini_key = cleanSecretStr(raw.gemini_key);
        if (raw.bridge_url) v.bridge_url = cleanSecretStr(raw.bridge_url);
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
      if (!v.github_pat || !v.gemini_key) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i) || "";
          const val = String(localStorage.getItem(k) || "").trim();
          if (!val || val.length > 6000) continue;
          if (!v.github_pat) {
            const pm = val.match(/(ghp_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/);
            if (pm) v.github_pat = cleanSecretStr(pm[1]);
          }
          if (!v.gemini_key) {
            const gm = val.match(/(AIza[0-9A-Za-z_\-]{30,}|AQ\.[0-9A-Za-z_\-]{25,})/);
            if (gm) v.gemini_key = cleanSecretStr(gm[1]);
          }
        }
      }
    } catch (e) {}
    return v;
  }

  function saveVault(patch) {
    const cur = readVault();
    if (patch.github_pat != null) {
      const p = cleanSecretStr(patch.github_pat);
      if (p) cur.github_pat = p;
    }
    if (patch.gemini_key != null) {
      const g = cleanSecretStr(patch.gemini_key);
      if (g) cur.gemini_key = g;
    }
    if (patch.bridge_url != null) {
      const b = cleanSecretStr(patch.bridge_url);
      if (b) cur.bridge_url = b;
    }
    try {
      localStorage.setItem(LS_VAULT_KEY, JSON.stringify(cur));
      if (cur.github_pat) localStorage.setItem(LS_GH_TOKEN_KEY, cur.github_pat);
      if (cur.bridge_url) localStorage.setItem(LS_BRIDGE_URL_KEY, cur.bridge_url);
      if (cur.gemini_key) localStorage.setItem(LS_GEMINI_KEY, cur.gemini_key);
    } catch (e) {}
    syncVaultToVisibleInputs();
    return cur;
  }

  window.SNB_VAULT = { read: readVault, save: saveVault };

  function syncVaultToVisibleInputs() {
    const v = readVault();
    if (!v.github_pat && !v.gemini_key && !v.bridge_url) return;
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
      else if (/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(val) && !/kbt/i.test(hint)) saveVault({ bridge_url: val });
    }, true);
  }

  // ============================================================================
  // CORE HELPERS & INSTANT VISUAL TOAST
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
    _toastTimer = setTimeout(function () { if (t) t.style.display = "none"; }, 2200);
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
    if (/admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation/.test(blob)) return { category: "Admit Card", intent: "admit_card" };
    if (/answer\s*key|response\s*sheet/.test(blob)) return { category: "Answer Key", intent: "answer_key" };
    if (/cut[\s-]*off|cutoff/.test(blob)) return { category: "Cut-Off", intent: "cutoff" };
    if (/exam\s*analysis|shift\s*\d|memory\s*based/.test(blob)) return { category: "Exam Analysis", intent: "exam_analysis" };
    if (/\bresult\b|merit\s*list|score\s*card|scorecard|shortlist/.test(blob)) return { category: "Result", intent: "result" };
    if (/admission|counselling|counseling|correction\s*window|cmat|clat|neet|jee|cuet|cet/.test(blob)) return { category: "Admission", intent: "admission" };
    if (/syllabus|exam\s*pattern/.test(blob)) return { category: "Syllabus", intent: "syllabus" };
    return { category: "Latest Job", intent: "latest_job" };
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

  async function githubCommitJson(filePath, objData, commitMsg) {
    const token = cleanSecretStr(readVault().github_pat);
    if (!token) return { ok: false, reason: "NO_TOKEN" };
    const apiBase = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;
    const headers = {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    try {
      let sha = undefined;
      try {
        const getR = await fetchWithTimeout(apiBase + "?ref=" + REPO_BRANCH + "&t=" + Date.now(), { headers: headers }, 12000);
        if (getR.ok) sha = (await getR.json()).sha;
      } catch (e) {}

      const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(objData, null, 2))));
      const putR = await fetchWithTimeout(apiBase, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({ message: commitMsg || ("SNB Admin Sync: " + filePath), content: b64, branch: REPO_BRANCH, sha: sha })
      }, 15000);

      if (!putR.ok) {
        const errTxt = await putR.text().catch(function () { return ""; });
        if (putR.status === 401) return { ok: false, reason: "Invalid/Expired GitHub PAT (HTTP 401) — naya token save karein" };
        if (putR.status === 403) return { ok: false, reason: "GitHub PAT mein 'repo' / Contents write permission nahi hai (HTTP 403)" };
        return { ok: false, reason: "HTTP " + putR.status + ": " + errTxt.slice(0, 110) };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: (err && err.name === "AbortError") ? "GitHub request timed out (slow internet)" : String(err && err.message ? err.message : err) };
    }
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
        statusEl.textContent = "✅ Saved Permanently to GitHub & Applied Instantly Live!";
      } else if (res.reason === "NO_TOKEN") {
        statusEl.style.color = "#B45309";
        statusEl.textContent = "⚡ Saved Locally! (GitHub global sync ke liye neeche Vault mein GitHub PAT 1 baar save karein)";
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
      node.closest("#snbSmartScraperDock, #snbManualReviewFallback, #snbTrendFallbackBox, #snbVisOverlay, .snb-post-sec-box, #snbTrendExtraFilterBar, #snbVisSidebarBtn, .snb-live-match-badge, #snbQuickTapToast")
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
  // STYLES
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    ["snbAdminSuperSuiteCss", "snbAdminSuperSuiteCssV2", "snbAdminSuperSuiteCssV3", "snbAdminSuperSuiteCssV4", "snbAdminSuperSuiteCssV5", "snbAdminSuperSuiteCssV51"].forEach(function (id) {
      const old = document.getElementById(id);
      if (old) old.remove();
    });
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #snbQuickTapToast {
        position: fixed; top: 12px; right: 12px; z-index: 2147483646;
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
      .snb-trend-fallback-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; margin-top: 10px;
      }
      .snb-trend-fb-card {
        background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 12px;
        padding: 11px 12px; display: flex; flex-direction: column; gap: 6px;
        color: #0F172A; font-family: system-ui, -apple-system, sans-serif;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
      }
      .snb-post-sec-box {
        background: linear-gradient(135deg, #F0FDFA 0%, #EFF6FF 100%);
        border: 2px solid #0D9488; border-radius: 13px;
        padding: 12px 14px; margin: 0 0 14px 0;
        font-family: system-ui, -apple-system, sans-serif; color: #0F172A;
      }
      .snb-post-sec-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px;
      }
      .snb-post-sec-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 7px;
      }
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
      .snb-smart-btn.dark { background: rgba(255,255,255,0.14); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.35); }
      .snb-smart-inp {
        padding: 8px 10px; border-radius: 8px; border: 1.3px solid rgba(255,255,255,0.35);
        background: rgba(2, 12, 22, 0.72); color: #FFFFFF; font-size: 12.5px; font-weight: 700; width: 100%;
      }
      .snb-smart-inp:focus { outline: none; border-color: #FACC15; box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.3); }
      #snbVisSidebarBtn {
        width: 100%; text-align: left; padding: 9px 12px; margin: 5px 0;
        border-radius: 8px; border: 1.3px solid rgba(20, 184, 166, 0.55);
        background: linear-gradient(90deg, rgba(13, 148, 136, 0.25), rgba(6, 78, 59, 0.28));
        color: #E2F8F5; font-size: 12.5px; font-weight: 800; cursor: pointer;
        display: flex !important; align-items: center; justify-content: space-between; gap: 6px;
        box-sizing: border-box; pointer-events: auto !important; touch-action: manipulation;
      }
      #snbVisOverlay {
        position: fixed !important; inset: 0 !important; z-index: 2147483640 !important;
        background: rgba(2, 10, 19, 0.82); backdrop-filter: blur(4px);
        display: flex !important; align-items: center; justify-content: center; padding: 10px;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #snbVisPanel {
        width: 100%; max-width: 920px; max-height: 92vh; overflow-y: auto;
        background: #FFFFFF; color: #0F172A; border-radius: 16px;
        border: 2px solid #0F766E; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
        padding: 15px;
      }
      .snb-vis-group {
        border: 1.4px solid #E2E8F0; border-radius: 12px; padding: 11px 12px; margin-bottom: 11px; background: #F8FAFC;
      }
      .snb-vis-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 7px; margin-top: 8px;
      }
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
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // 1. BULLETPROOF 4-BUTTON NAVIGATION + KBT `✕ Back to Admin` FIX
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
    // V5.2 SURGICAL RESTORE: ONLY unhide sidebar, main area, and their direct ancestors!
    // NEVER touch unrelated hidden body children (like PIN/Auth/Splash screens) so ZERO blank gap appears!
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

  function closeKbtAdminOverlayCleanly() {
    const side = getSidebarRoot();
    // 1. Hide every KBT overlay/panel strictly OUTSIDE sidebar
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
    // Also hide any body-level overlay holding "Kaun Banega Topper Admin Control Center"
    Array.from(document.body.children).forEach(function (c) {
      if (side && (c === side || c.contains(side))) return;
      if (/kaun\s*banega\s*topper\s*admin\s*control\s*center/i.test((c.textContent || "").slice(0, 350))) {
        c.classList.remove("active", "open", "show");
        c.style.display = "none";
      }
    });

    // 2. Surgically restore ONLY the real Admin shell (never unhide hidden PIN/Auth/Splash screens!)
    restoreMainAdminShellIfHidden();
    ensureSidebarButtonsAlwaysVisible();

    // 3. Ensure Dashboard (or an active main panel) is visible & scrolled to top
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
    showQuickToast("✅ Returned to Admin Panel");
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

    // Prefer top-level sections/tab-panes inside main FIRST (never match inner tiny child boxes!)
    if (main && main !== document.body) {
      Array.from(main.children).forEach(function (c) {
        const headTxt = (c.textContent || "").slice(0, 120);
        if (/sync\s*bridge|live\s*connected/i.test(headTxt) && c.getBoundingClientRect().height < 130) return;
        addIfPanel(c);
        // Check 1 level deeper if main wraps tabs inside a single .tab-content container
        if (c.children.length >= 4 && /^(DIV|MAIN|SECTION)$/.test(c.tagName)) {
          Array.from(c.children).forEach(function (gc) {
            if (/^(SECTION|DIV)$/.test(gc.tagName) && (gc.id || /tab|sec|view|panel|page/i.test(gc.className || ""))) {
              addIfPanel(gc);
            }
          });
        }
      });
    }

    document.querySelectorAll("section[id], .tab-pane, .admin-section, [data-panel], [data-section-panel], #snbKbtAdminView, #snbKbtAdminPanel, #snbKbtAdminOverlay, div[id^='sec-' i], div[id^='tab-' i], div[id^='view-' i], div[id^='panel-' i]").forEach(addIfPanel);
    return out;
  }

  function findTargetPanelDeep(clickedBtn, label) {
    const side = getSidebarRoot();
    const lowLbl = String(label || "").toLowerCase();

    // Layer 1: Exact button attributes (data-tab, data-section, onclick)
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
        const ids = [hint, "tab-" + hint, "tab_" + hint, "sec-" + hint, "sec_" + hint, "section-" + hint, "section_" + hint, "view-" + hint, "panel-" + hint, hint + "Section", hint + "View", hint + "Tab", hint + "Panel", hint + "Page"];
        for (let j = 0; j < ids.length; j++) {
          const el = document.getElementById(ids[j]);
          if (el && (!side || !side.contains(el)) && !isOwnUiNode(el)) return el;
        }
      }
    }

    const panels = getTopLevelTabPanels();

    if (/kbt\s*topper/i.test(lowLbl)) {
      const kbt = panels.find(function (el) {
        const ic = ((el.id || "") + " " + (el.className || "")).toLowerCase();
        return /kbt.*(admin|panel|view|overlay|sec|tab|root|mount)/.test(ic) || /^snbkbt/i.test(el.id || "");
      }) || Array.from(document.body.children).find(function (el) {
        return !isOwnUiNode(el) && /kaun\s*banega\s*topper\s*admin/i.test((el.textContent || "").slice(0, 350));
      });
      if (kbt) return kbt;
    }

    if (/today\s*trending/i.test(lowLbl)) {
      const tr = panels.find(function (el) {
        const idLow = (el.id || "").toLowerCase();
        return /(today.*trend|tab.?trend|sec.?trend|view.?trend|trending.?sec|trending.?tab|trending.?panel)/.test(idLow);
      }) || panels.find(function (el) {
        const h = (el.querySelector("h1,h2,h3") && el.querySelector("h1,h2,h3").textContent) || (el.textContent || "").slice(0, 220);
        return /today\s*trending/i.test(h) && !/6\s*trending\s*&\s*6\s*boxes/i.test(h);
      });
      if (tr) return tr;
    }

    if (/manually\s*scrap\s*review/i.test(lowLbl)) {
      const ms = panels.find(function (el) {
        const idLow = (el.id || "").toLowerCase();
        return /(manual.*scrap|scrap.*review|smart.*review|scrapreview)/.test(idLow);
      }) || panels.find(function (el) {
        const h = (el.querySelector("h1,h2,h3") && el.querySelector("h1,h2,h3").textContent) || (el.textContent || "").slice(0, 220);
        return /manually\s*scrap\s*review/i.test(h);
      });
      if (ms) return ms;
    }

    const generalRules = [
      [/dashboard/, /dashboard\s*•|master\s*portal\s*command/],
      [/all\s*live\s*posts/, /all\s*live\s*posts|manage\s*live\s*posts/],
      [/add\s*\/?\s*edit/, /universal\s*post\s*creator|add\s*\/?\s*edit\s*post/],
      [/raw\s*json/, /raw\s*json/]
    ];
    for (let r = 0; r < generalRules.length; r++) {
      if (!generalRules[r][0].test(lowLbl)) continue;
      const found = panels.find(function (el) {
        const h = (el.querySelector("h1,h2,h3") && el.querySelector("h1,h2,h3").textContent) || (el.textContent || "").slice(0, 180);
        return generalRules[r][1].test(h.toLowerCase());
      });
      if (found) return found;
    }
    return null;
  }

  function forceShowTargetPanel(targetEl) {
    if (!targetEl) return;
    // Clear stuck inline display:none on target & ancestors
    let anc = targetEl;
    while (anc && anc !== document.body) {
      if (anc.style.display === "none") anc.style.removeProperty("display");
      anc = anc.parentElement;
    }

    // CRITICAL V5.1 FIX: NEVER hide siblings of `document.body` (otherwise KBT overlay hides the entire Admin Panel!)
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

  function tryCallNativeOpener(kind) {
    const fnMap = {
      kbt: ["openKbtAdminPanel", "openKbtAdmin", "showKbtAdmin", "renderKbtAdmin", "mountKbtAdmin", "SNB_OPEN_KBT_ADMIN"],
      trending: ["openTodayTrending", "showTodayTrending", "renderTodayTrending", "loadTodayTrending", "refreshTodayTrending", "renderTrending"],
      manual: ["openManualScrapReview", "showManualScrapReview", "renderManualScrapReview", "loadManualScrapReview"]
    };
    const names = fnMap[kind] || [];
    for (let i = 0; i < names.length; i++) {
      try {
        if (typeof window[names[i]] === "function") {
          window[names[i]]();
          return true;
        }
      } catch (e) {}
    }
    return false;
  }

  function openManualReviewFallbackPanel() {
    const main = getMainRoot();
    if (!main) return;
    let fb = document.getElementById("snbManualReviewFallback");
    if (!fb) {
      fb = document.createElement("section");
      fb.id = "snbManualReviewFallback";
      fb.style.cssText = "padding:12px;";
      main.insertBefore(fb, main.firstChild);
    }
    forceShowTargetPanel(fb);
    mountSmartScraperDock(true, fb);
  }

  function handleNavTap(clickedBtn) {
    if (!clickedBtn) return;
    const rawTxt = (clickedBtn.textContent || "").trim();
    const label = rawTxt.replace(/\b(NEW|LIVE|\d+)\b/g, "").replace(/\s+/g, " ").trim();
    const isVis = clickedBtn.id === "snbVisSidebarBtn" || /screen\s*visibility\s*control/i.test(label);
    const isKbt = /kbt\s*topper/i.test(label);
    const isManual = /manually\s*scrap\s*review/i.test(label);
    const isTrend = /today\s*trending/i.test(label);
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

    const visOv = document.getElementById("snbVisOverlay");
    if (visOv) visOv.remove();

    const fb = document.getElementById("snbManualReviewFallback");
    if (fb && !isManual) fb.style.display = "none";

    const trendFb = document.getElementById("snbTrendFallbackBox");
    if (trendFb && !isTrend) trendFb.style.display = "none";

    if (!isKbt) closeKbtAdminOverlayCleanlySilent();

    const dock = document.getElementById("snbSmartScraperDock");
    if (dock && !isManual) dock.style.display = "none";

    // Pre-clear stuck inline display:none so native tab switchers work smoothly
    const preTarget = findTargetPanelDeep(clickedBtn, label);
    if (preTarget && preTarget.style.display === "none") preTarget.style.removeProperty("display");

    setTimeout(function () {
      ensureSidebarButtonsAlwaysVisible();

      let target = findTargetPanelDeep(clickedBtn, label);
      const isVisible = function (el) {
        if (!el) return false;
        const cs = window.getComputedStyle(el);
        return cs.display !== "none" && cs.visibility !== "hidden" && el.getBoundingClientRect().height > 40;
      };

      if (!isVisible(target)) {
        if (isKbt) tryCallNativeOpener("kbt");
        else if (isTrend) tryCallNativeOpener("trending");
        else if (isManual) tryCallNativeOpener("manual");
        target = findTargetPanelDeep(clickedBtn, label);
      }

      if (target && !isVisible(target)) {
        forceShowTargetPanel(target);
      } else if (isManual && !target) {
        openManualReviewFallbackPanel();
      }

      getSidebarNavItems().forEach(function (it) { it.classList.toggle("active", it === clickedBtn); });

      const main = getMainRoot();
      if (main && typeof main.scrollTop === "number") main.scrollTop = 0;
      window.scrollTo(0, 0);
      syncVaultToVisibleInputs();

      if (isTrend) {
        showQuickToast("🔥 Today Trending (" + VERSION_TAG + ")");
        ensureTodayTrendingPopulatedAndEnhanced(target);
      } else if (isManual) {
        showQuickToast("🔍 Manually Scrap Review (" + VERSION_TAG + ")");
        mountSmartScraperDock(false, target || document.getElementById("snbManualReviewFallback"));
        mountPerPostSectionControls();
      } else if (isKbt && target) {
        showQuickToast("🏆 KBT Topper Admin Opened");
      } else if (isAddEdit) {
        mountPerPostSectionControls();
      } else if (isAllLive || isDash) {
        harvestPostsFromLiveDom();
        reconcileLivePostCounts();
      }
    }, 90);
  }

  function closeKbtAdminOverlayCleanlySilent() {
    const side = getSidebarRoot();
    document.querySelectorAll("#snbKbtAdminView, #snbKbtAdminPanel, #snbKbtAdminRoot, #snbKbtAdminMount, #snbKbtAdminOverlay, section[id*='kbt' i], div[id*='kbtAdmin' i]").forEach(function (el) {
      if (side && side.contains(el)) return;
      if (el.tagName === "BUTTON" || el.tagName === "A") return;
      el.classList.remove("active", "open", "show");
      el.style.display = "none";
    });
    restoreMainAdminShellIfHidden();
  }

  function installBulletproofClickRouter() {
    document.addEventListener("click", function (ev) {
      // 1. KBT `✕ Back to Admin` button -> ALWAYS closes KBT & restores Admin Panel!
      const btn = ev.target.closest("button, a");
      if (btn) {
        const bTxt = (btn.textContent || "").trim();
        if (/back\s*to\s*admin/i.test(bTxt) && bTxt.length < 36) {
          ev.preventDefault();
          ev.stopPropagation();
          closeKbtAdminOverlayCleanly();
          return;
        }
      }

      // 2. `🎛️ Screen Visibility Control` (capture phase, immune to sidebar innerHTML wipes!)
      const visHit = ev.target.closest("#snbVisSidebarBtn");
      if (visHit) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        handleNavTap(visHit);
        return;
      }

      const side = getSidebarRoot();
      if (!side || !side.contains(ev.target)) return;

      const possibleBtn = ev.target.closest("button, a, li, div[onclick], div[data-tab], div[data-section], div[data-view]");
      if (possibleBtn && /screen\s*visibility\s*control/i.test(possibleBtn.textContent || "") && (possibleBtn.textContent || "").length < 60) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        handleNavTap(possibleBtn);
        return;
      }

      const items = getSidebarNavItems();
      let clicked = null;
      for (let i = 0; i < items.length; i++) {
        if (items[i] === ev.target || items[i].contains(ev.target)) { clicked = items[i]; break; }
      }
      if (!clicked || /add\s*custom\s*button/i.test(clicked.textContent || "")) return;
      handleNavTap(clicked);
    }, true);
  }

  // ============================================================================
  // 2. CANONICAL LIVE PUBLISHED POSTS + LIVE TRENDING DATA CAPTURE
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

  function ingestTrendingPayload(data) {
    if (!data) return 0;
    let arr = [];
    if (Array.isArray(data)) arr = data;
    else if (typeof data === "object") {
      const keys = ["items", "trends", "trending", "today_trending", "posts", "data", "records"];
      for (let i = 0; i < keys.length; i++) {
        if (Array.isArray(data[keys[i]]) && data[keys[i]].length) { arr = data[keys[i]]; break; }
      }
    }
    if (!arr.length) return 0;
    const seen = new Set();
    const clean = [];
    for (let i = 0; i < arr.length; i++) {
      const it = arr[i];
      if (!it || typeof it !== "object") continue;
      const title = String(it.title || it.headline || it.exam || it.query || it.name || "").trim();
      if (title.length < 5) continue;
      const k = normKey(title);
      if (seen.has(k)) continue;
      seen.add(k);
      clean.push({
        title: title,
        category: String(it.category || it.cat || detectIntent(title, "").category).trim(),
        sourceUrl: String(it.url || it.link || it.source_url || it.sourceUrl || "").trim(),
        sourceName: String(it.source || it.publisher || "").trim(),
        score: it.score || it.trend_score || it.rank || "",
        freshness: String(it.freshness || it.tag || it.badge || "").trim(),
        date: String(it.published_at || it.pubDate || it.date || it.updated_at || "").trim()
      });
    }
    if (clean.length > CAPTURED_TRENDING_ITEMS.length) CAPTURED_TRENDING_ITEMS = clean;
    return clean.length;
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
    if (!norm || norm.length < 4 || LIVE_POST_MAP.has(norm)) return false;

    LIVE_POST_MAP.set(norm, {
      id: String(obj.id || obj.slug || norm),
      title: title,
      category: cat,
      intent: detected.intent,
      year: extractYear(title),
      norm: norm,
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
    if (window.__SNB_FETCH_TAP_V51__) return;
    window.__SNB_FETCH_TAP_V51__ = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const p = origFetch(input, init);
      try {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        if (/\.json(\?|$)/i.test(url)) {
          if (/trend/i.test(url)) {
            p.then(function (resp) {
              if (resp && resp.ok) resp.clone().json().then(ingestTrendingPayload).catch(function () {});
            }).catch(function () {});
          } else if (!EXCLUDE_JSON_RE.test(url)) {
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
        }
      } catch (e) {}
      return p;
    };
  }

  function harvestPostsFromLiveDom() {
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
        const firstCell = rows[r].querySelector("td");
        const candTitle = ((firstCell ? firstCell.textContent : raw) || "").trim().split(/\n+/)[0].trim();
        if (candTitle.length >= 8 && candTitle.length <= 200) {
          if (registerCanonicalPost({ title: candTitle, category: inferCategoryFromHint(raw) }, raw)) added++;
        }
      }
    }
    if (added > 0) LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
  }

  async function loadCoreLivePublishedPosts(forceRefresh) {
    if (forceRefresh) LIVE_POST_MAP.clear();
    ["LIVE_POSTS", "livePosts", "ALL_POSTS", "allPosts", "publishedPosts", "WEBSITE_POSTS", "POSTS"].forEach(function (g) {
      try { if (window[g]) ingestPostsPayload(window[g], g); } catch (e) {}
    });

    const stamp = forceRefresh ? Date.now() : Math.floor(Date.now() / 120000);
    await Promise.all(CORE_POST_JSON_FILES.map(async function (fname) {
      try {
        const r = await fetch("./" + fname + "?t=" + stamp, { cache: forceRefresh ? "no-store" : "default" });
        if (!r.ok) return;
        ingestPostsPayload(await r.json(), fname);
      } catch (e) {}
    }));

    harvestPostsFromLiveDom();
    LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    reconcileLivePostCounts();
    enhanceTodayTrendingCards();
  }

  // ============================================================================
  // 3. EXACT LIVE COUNT RECONCILIATION (DASHBOARD === TOP BAR === ALL LIVE POSTS)
  // ============================================================================
  function detectDashboardLivePublishedCount() {
    const btns = document.querySelectorAll("button");
    for (let i = 0; i < btns.length; i++) {
      const m = (btns[i].textContent || "").match(/live\s*published\s*\(\s*(\d+)\s*\)/i);
      if (m) return parseInt(m[1], 10);
    }
    return 0;
  }

  function reconcileLivePostCounts() {
    const indexed = LIVE_POSTS.length;
    const dashBtnCount = detectDashboardLivePublishedCount();
    const canonical = indexed > 0 ? indexed : dashBtnCount;
    if (!canonical) return;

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

    const cards = document.querySelectorAll(".card, .stat-card, .kpi-card, div");
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (c.children.length > 4 || isOwnUiNode(c) || c.closest("aside")) continue;
      const t = (c.textContent || "").trim();
      if (/^live\s*published\s*\d{1,5}$/i.test(t.replace(/\s+/g, " "))) {
        const numNode = Array.from(c.querySelectorAll("h1,h2,h3,strong,b,span,div")).find(function (x) {
          return x.children.length === 0 && /^\s*\d{1,5}\s*$/.test(x.textContent || "");
        });
        if (numNode && numNode.textContent.trim() !== String(canonical)) numNode.textContent = String(canonical);
      }
    }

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
  // 4. TODAY TRENDING ENHANCER + SELF-HEALING REAL LIVE TREND RENDERER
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

  async function harvestLiveTrendingDataFromRepo() {
    // 1. Check window globals first (0ms!)
    ["TODAY_TRENDING", "todayTrending", "TRENDING_ITEMS", "trendingItems", "TRENDING_DATA", "trendingData", "TRENDS", "trends", "SNB_TRENDS"].forEach(function (g) {
      try { if (window[g]) ingestTrendingPayload(window[g]); } catch (e) {}
    });
    if (CAPTURED_TRENDING_ITEMS.length > 0) return CAPTURED_TRENDING_ITEMS;

    // 2. Check localStorage cache written by admin.html
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (!/trend/i.test(k)) continue;
        const raw = localStorage.getItem(k);
        if (raw && raw.length > 60 && (raw[0] === "[" || raw[0] === "{")) {
          try { ingestTrendingPayload(JSON.parse(raw)); } catch (e) {}
        }
      }
    } catch (e) {}
    if (CAPTURED_TRENDING_ITEMS.length > 0) return CAPTURED_TRENDING_ITEMS;

    // 3. Fetch real trending JSON file from GitHub Pages repo root
    const stamp = Date.now();
    for (let i = 0; i < TRENDING_JSON_CANDIDATES.length; i++) {
      try {
        const r = await fetch("./" + TRENDING_JSON_CANDIDATES[i] + "?t=" + stamp, { cache: "no-store" });
        if (!r.ok) continue;
        const j = await r.json();
        if (ingestTrendingPayload(j) > 0) return CAPTURED_TRENDING_ITEMS;
      } catch (e) {}
    }
    return CAPTURED_TRENDING_ITEMS;
  }

  async function ensureTodayTrendingPopulatedAndEnhanced(targetPanel) {
    // First give native renderer 220ms to render its own cards
    setTimeout(async function () {
      const nativePairs = getTodayTrendingCardElements();
      if (nativePairs.length > 0) {
        const oldFb = document.getElementById("snbTrendFallbackBox");
        if (oldFb) oldFb.style.display = "none";
        enhanceTodayTrendingCards();
        return;
      }

      // Native Today Trending box is empty! Click any native "Refresh" button inside it once if present
      const host = targetPanel || findTargetPanelDeep(null, "Today Trending") || getMainRoot();
      if (host) {
        const refBtn = Array.from(host.querySelectorAll("button")).find(function (b) {
          return !isOwnUiNode(b) && /refresh|reload|fetch|load\s*trend/i.test(b.textContent || "");
        });
        if (refBtn) {
          try { refBtn.click(); } catch (e) {}
        }
      }

      // Wait 300ms; if still empty, load real repo trending JSON & render full interactive cards!
      setTimeout(async function () {
        if (getTodayTrendingCardElements().length > 0) {
          enhanceTodayTrendingCards();
          return;
        }
        const items = await harvestLiveTrendingDataFromRepo();
        renderRealTrendingFallbackWorkspace(host || getMainRoot(), items);
      }, 320);
    }, 220);
  }

  function renderRealTrendingFallbackWorkspace(host, items) {
    if (!host) return;
    let box = document.getElementById("snbTrendFallbackBox");
    if (!box) {
      box = document.createElement("div");
      box.id = "snbTrendFallbackBox";
      box.style.cssText = "padding:10px;font-family:system-ui,-apple-system,sans-serif;";
      host.insertBefore(box, host.firstChild);
    }
    box.style.display = "block";
    if (host.style.display === "none") forceShowTargetPanel(host);

    if (!items || !items.length) {
      box.innerHTML =
        '<div class="snb-super-filter-bar" style="justify-content:space-between;">' +
          '<div style="font-weight:900;color:#0F766E;">🔥 Today Trending Feed (' + VERSION_TAG + ') — No trending JSON loaded yet</div>' +
          '<button type="button" class="snb-smart-btn teal" id="snbRetryLoadTrendsBtn">🔄 Reload Real Trending JSON</button>' +
        '</div>' +
        '<div style="padding:14px;background:#FFFBEB;border:1.5px solid #F59E0B;border-radius:11px;font-size:12.5px;font-weight:700;color:#92400E;">' +
          'Repo mein trending JSON file check ki ja rahi hai. Agar GitHub 2-Hour Auto-Sync abhi run nahi hua hai, toh Dashboard par <b>Run Live Portal & Digest Sync Now</b> dabakar 1 minute baad Reload dabayein.' +
        '</div>';
      box.querySelector("#snbRetryLoadTrendsBtn").onclick = async function () {
        CAPTURED_TRENDING_ITEMS = [];
        const fresh = await harvestLiveTrendingDataFromRepo();
        renderRealTrendingFallbackWorkspace(host, fresh);
      };
      return;
    }

    let liveMatchCount = 0;
    const enriched = items.map(function (it) {
      const m = matchTrendToLivePost(it.title, it.category);
      if (m) liveMatchCount++;
      const frLow = (it.freshness || "").toLowerCase();
      const frKey = /super|hot|2h/.test(frLow) ? "super_hot" : (/24h|active/.test(frLow) ? "active_24h" : "trending");
      return Object.assign({}, it, { liveMatch: m, frKey: frKey });
    });

    const filtered = enriched.filter(function (it) {
      if (TREND_FILTER_STATE.liveStatus === "live" && !it.liveMatch) return false;
      if (TREND_FILTER_STATE.liveStatus === "new" && it.liveMatch) return false;
      if (TREND_FILTER_STATE.freshness !== "all" && it.frKey !== TREND_FILTER_STATE.freshness) return false;
      if (TREND_FILTER_STATE.search && it.title.toLowerCase().indexOf(TREND_FILTER_STATE.search.toLowerCase()) === -1) return false;
      return true;
    });

    box.innerHTML =
      '<div class="snb-super-filter-bar">' +
        '<span style="font-size:12.5px;font-weight:900;color:#0F766E;">🔥 Today Trending (' + items.length + ' Real Items)</span>' +
        '<input type="search" id="snbFbTrendSearch" value="' + esc(TREND_FILTER_STATE.search) + '" placeholder="Search exam (SSC, RRB, IBPS)..." style="flex:1;min-width:150px;" />' +
        '<button type="button" class="snb-super-pill' + (TREND_FILTER_STATE.liveStatus === "all" ? " active" : "") + '" data-fb-tf="all">All (' + items.length + ')</button>' +
        '<button type="button" class="snb-super-pill live-pill' + (TREND_FILTER_STATE.liveStatus === "live" ? " active" : "") + '" data-fb-tf="live">✅ Already Live (' + liveMatchCount + ')</button>' +
        '<button type="button" class="snb-super-pill' + (TREND_FILTER_STATE.liveStatus === "new" ? " active" : "") + '" data-fb-tf="new">🆕 Not Published (' + (items.length - liveMatchCount) + ')</button>' +
        '<button type="button" class="snb-super-pill" id="snbFbTrendReloadBtn" style="border-color:#0F766E;color:#0F766E;">🔄 Re-Scan</button>' +
      '</div>' +
      '<div class="snb-trend-fallback-grid">' +
        filtered.map(function (it, idx) {
          const isLive = Boolean(it.liveMatch);
          return (
            '<div class="snb-trend-fb-card' + (isLive ? " snb-trend-already-live" : "") + '">' +
              (isLive ? '<div class="snb-live-match-badge">✅ Already Live Published • ' + esc(it.liveMatch.category) + '</div>' : '') +
              '<div style="font-size:11px;font-weight:800;color:#0F766E;">' + esc(it.category) + (it.date ? (' • ' + esc(it.date)) : '') + '</div>' +
              '<div style="font-size:13px;font-weight:900;line-height:1.35;">' + esc(it.title) + '</div>' +
              '<div style="margin-top:auto;display:flex;gap:6px;flex-wrap:wrap;padding-top:6px;">' +
                '<button type="button" class="snb-smart-btn gold" data-fb-send="' + idx + '" style="font-size:11.5px;padding:6px 10px;">⚡ Send to Smart Scraper</button>' +
                (it.sourceUrl ? '<a href="' + esc(it.sourceUrl) + '" target="_blank" class="snb-super-pill" style="text-decoration:none;display:inline-flex;align-items:center;">🔗 Source</a>' : '') +
              '</div>' +
            '</div>'
          );
        }).join("") +
      '</div>';

    const sInp = box.querySelector("#snbFbTrendSearch");
    if (sInp) {
      sInp.oninput = function (e) {
        TREND_FILTER_STATE.search = e.target.value || "";
        renderRealTrendingFallbackWorkspace(host, items);
      };
    }
    box.querySelectorAll("[data-fb-tf]").forEach(function (b) {
      b.onclick = function () {
        TREND_FILTER_STATE.liveStatus = b.getAttribute("data-fb-tf") || "all";
        renderRealTrendingFallbackWorkspace(host, items);
      };
    });
    box.querySelector("#snbFbTrendReloadBtn").onclick = async function () {
      await loadCoreLivePublishedPosts(true);
      CAPTURED_TRENDING_ITEMS = [];
      renderRealTrendingFallbackWorkspace(host, await harvestLiveTrendingDataFromRepo());
    };
    box.querySelectorAll("[data-fb-send]").forEach(function (btn) {
      btn.onclick = function () {
        const it = filtered[parseInt(btn.getAttribute("data-fb-send"), 10)];
        if (!it) return;
        const cleanT = cleanOfficialTitle(it.title);
        const intentObj = detectIntent(cleanT, it.category);
        ACTIVE_ENRICH_CONTEXT = {
          rawTitle: it.title,
          cleanTitle: cleanT,
          category: intentObj.category,
          intent: intentObj.intent,
          sourceUrl: it.sourceUrl || "",
          alreadyLive: Boolean(it.liveMatch),
          liveCategory: it.liveMatch ? it.liveMatch.category : "",
          sentAt: nowIstStr()
        };
        openSidebarSectionByText("Manually Scrap Review");
        setTimeout(function () { mountSmartScraperDock(true); }, 160);
      };
    });
  }

  function getTodayTrendingCardElements() {
    const allBtns = Array.from(document.querySelectorAll("button, a")).filter(function (el) {
      return !isOwnUiNode(el) && /send\s+to\s+smart\s+scraper/i.test(el.textContent || "");
    });
    if (!allBtns.length) return [];
    const cards = [];
    const seen = new Set();
    allBtns.forEach(function (btn) {
      let cur = btn.parentElement;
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
        if (ln.length >= 18 && ln.length <= 200 && !/^score:/i.test(ln) && !/send to smart scraper/i.test(ln) && !/already live/i.test(ln) && !/^\d{1,2}\s+[A-Za-z]{3}\s+202/.test(ln)) {
          title = ln;
          break;
        }
      }
    }
    const srcAnchor = card.querySelector("a[href^='http']");
    return {
      title: title,
      sourceUrl: srcAnchor ? srcAnchor.href : "",
      catHint: fullTxt.slice(0, 40).split("•")[0].trim(),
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
      '<button type="button" class="snb-super-pill" id="snbRescanLiveBtn" style="margin-left:auto;border-color:#0F766E;color:#0F766E;">🔄 Re-Scan (<span id="snbIndexedPostsCnt">0</span> Live)</button>';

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
      const sendBtn = pair.sendBtn;
      const info = extractTrendCardInfo(card);
      const liveMatch = matchTrendToLivePost(info.title, info.catHint);

      card.setAttribute("data-snb-live-matched", liveMatch ? "1" : "0");
      card.setAttribute("data-snb-freshness", info.freshness);

      const oldBadge = card.querySelector(".snb-live-match-badge");
      if (liveMatch) {
        matchedCount++;
        card.classList.add("snb-trend-already-live");
        const badgeTxt = "✅ Already Live Published • " + liveMatch.category;
        if (!oldBadge) {
          const badge = document.createElement("div");
          badge.className = "snb-live-match-badge";
          badge.textContent = badgeTxt;
          card.insertBefore(badge, card.firstChild);
        } else if (oldBadge.textContent !== badgeTxt) oldBadge.textContent = badgeTxt;
      } else {
        card.classList.remove("snb-trend-already-live");
        if (oldBadge) oldBadge.remove();
      }

      if (!sendBtn.getAttribute("data-snb-super-bound")) {
        sendBtn.setAttribute("data-snb-super-bound", "1");
        sendBtn.addEventListener("click", function () {
          const cleanT = cleanOfficialTitle(info.title);
          const intentObj = detectIntent(cleanT, info.catHint);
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
          setTimeout(function () {
            openSidebarSectionByText("Manually Scrap Review");
            setTimeout(function () { mountSmartScraperDock(true); }, 150);
          }, 50);
        }, true);
      }
    });

    const liveCntEl = document.getElementById("snbLiveMatchCnt");
    const notLiveCntEl = document.getElementById("snbNotLiveCnt");
    const idxCntEl = document.getElementById("snbIndexedPostsCnt");
    if (liveCntEl) liveCntEl.textContent = String(matchedCount);
    if (notLiveCntEl) notLiveCntEl.textContent = String(Math.max(0, pairs.length - matchedCount));
    if (idxCntEl) idxCntEl.textContent = String(LIVE_POSTS.length);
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
    openSidebarSectionByText("Manually Scrap Review");
    setTimeout(function () {
      mountSmartScraperDock(true);
      if (dataObj && dataObj.title) {
        const prev = document.getElementById("snbSmartPreview");
        if (prev) renderEnrichedSummaryCard(prev, dataObj);
      }
    }, 180);
  };

  // ============================================================================
  // 5. MANUALLY SCRAP REVIEW: 6-AI REAL-TIME AUTO-FILL DOCK
  // ============================================================================
  function mountSmartScraperDock(forceUpdateContext, preferredHost) {
    const host = preferredHost || findTargetPanelDeep(null, "Manually Scrap Review") || getMainRoot();
    if (!host) return;

    let dock = document.getElementById("snbSmartScraperDock");
    if (dock && dock.getAttribute("data-snb-dock-ready") === "1") {
      dock.style.display = "";
      if (dock.parentNode !== host) host.insertBefore(dock, host.firstChild);
      if (forceUpdateContext && ACTIVE_ENRICH_CONTEXT) {
        const tEl = dock.querySelector("#snbSmartTitleInp");
        const cEl = dock.querySelector("#snbSmartCatInp");
        if (tEl && ACTIVE_ENRICH_CONTEXT.cleanTitle && document.activeElement !== tEl) tEl.value = ACTIVE_ENRICH_CONTEXT.cleanTitle;
        if (cEl && ACTIVE_ENRICH_CONTEXT.category) cEl.value = ACTIVE_ENRICH_CONTEXT.category;
      }
      return;
    }

    if (!dock) {
      dock = document.createElement("div");
      dock.id = "snbSmartScraperDock";
      dock.className = "snb-smart-dock";
      host.insertBefore(dock, host.firstChild);
    }

    const ctx = ACTIVE_ENRICH_CONTEXT || { cleanTitle: "", category: "Latest Job", sourceUrl: "" };
    const vault = readVault();

    dock.innerHTML =
      '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
        '<div>' +
          '<div style="font-size:15px;font-weight:900;color:#FACC15;">⚡ 6-AI Real-Time Official Portal Auto-Fill & Deep Scraper (' + VERSION_TAG + ')</div>' +
          '<div style="font-size:11.5px;color:#99F6E4;font-weight:600;">Agentic + Devine + Narrow + Skydive + Option A & B • Strips News/Google/AI branding</div>' +
        "</div>" +
        '<div id="snbDockLiveBadgeWrap">' +
          (ctx.alreadyLive ? '<span class="snb-live-match-badge">✅ Already Live in ' + esc(ctx.liveCategory) + "</span>" : "") +
        "</div>" +
      "</div>" +
      '<div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px;">' +
        '<input type="text" id="snbSmartTitleInp" class="snb-smart-inp" value="' + esc(ctx.cleanTitle || "") + '" placeholder="Official Exam Title OR Post URL..." autocomplete="off" />' +
        '<select id="snbSmartCatInp" class="snb-smart-inp">' +
          ["Latest Job", "Admit Card", "Result", "Admission", "Answer Key", "Cut-Off", "Exam Analysis", "Syllabus"].map(function (c) {
            return '<option value="' + esc(c) + '"' + (ctx.category === c ? " selected" : "") + ">" + esc(c) + "</option>";
          }).join("") +
        "</select>" +
      "</div>" +
      '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:8px;">' +
        '<button type="button" class="snb-smart-btn gold" id="snbRunRealtimeBtn">⚡ Fill Automatically (Real-Time 6-AI Web + Official Sites)</button>' +
        '<button type="button" class="snb-smart-btn teal" id="snbRunGhEnrichBtn">🚀 Deep Enrich via GitHub Action</button>' +
        '<button type="button" class="snb-smart-btn dark" id="snbBridgeSetupToggle">⚙️ Saved Keys & Bridge ' + (vault.bridge_url ? "✅" : "") + "</button>" +
      "</div>" +
      '<div id="snbBridgeSetupRow" style="display:' + (vault.bridge_url ? "none" : "grid") + ';grid-template-columns:1fr;gap:6px;margin-bottom:8px;padding:9px;border-radius:10px;background:rgba(0,0,0,0.28);">' +
        '<input type="url" id="snbBridgeUrlInp" class="snb-smart-inp" value="' + esc(vault.bridge_url) + '" placeholder="SNB Bridge LIVE /exec URL (saved once forever)..." autocomplete="off" />' +
        '<input type="password" id="snbDockPatInp" class="snb-smart-inp" value="' + esc(vault.github_pat) + '" placeholder="GitHub PAT (ghp_... — saved once forever)" autocomplete="off" />' +
        '<input type="password" id="snbDockGeminiInp" class="snb-smart-inp" value="' + esc(vault.gemini_key) + '" placeholder="Optional Gemini Key backup" autocomplete="off" />' +
        '<button type="button" class="snb-smart-btn green" id="snbSaveBridgeBtn">💾 Save Permanently (Never Ask Again)</button>' +
      "</div>" +
      '<div id="snbSmartStatus" style="font-size:12px;font-weight:800;color:#FDE047;"></div>' +
      '<div id="snbSmartPreview" style="margin-top:8px;"></div>';

    dock.setAttribute("data-snb-dock-ready", "1");

    dock.querySelector("#snbBridgeSetupToggle").onclick = function () {
      const row = dock.querySelector("#snbBridgeSetupRow");
      row.style.display = row.style.display === "none" ? "grid" : "none";
    };
    dock.querySelector("#snbSaveBridgeBtn").onclick = function () {
      saveVault({
        bridge_url: dock.querySelector("#snbBridgeUrlInp").value,
        github_pat: dock.querySelector("#snbDockPatInp").value,
        gemini_key: dock.querySelector("#snbDockGeminiInp").value
      });
      dock.querySelector("#snbBridgeSetupToggle").textContent = "⚙️ Saved Keys & Bridge ✅";
      dock.querySelector("#snbBridgeSetupRow").style.display = "none";
      dock.querySelector("#snbSmartStatus").textContent = "✅ Bridge URL, GitHub PAT & Keys permanently saved!";
      showQuickToast("✅ All Keys Saved Permanently!");
    };
    dock.querySelector("#snbRunRealtimeBtn").onclick = async function () {
      const rawInp = (dock.querySelector("#snbSmartTitleInp").value || "").trim();
      const cat = dock.querySelector("#snbSmartCatInp").value;
      const st = dock.querySelector("#snbSmartStatus");
      if (!rawInp) { st.textContent = "⚠️ Pehle Exam Title ya Post URL dalein."; return; }
      const v = readVault();
      if (!v.bridge_url) {
        st.textContent = "⚠️ Pehle SNB Bridge LIVE ka /exec URL ek baar paste karke Save dabayein.";
        dock.querySelector("#snbBridgeSetupRow").style.display = "grid";
        return;
      }
      const isUrl = /^https?:\/\//i.test(rawInp);
      st.textContent = "🔍 6-AI Real-Time Engine scanning official portals, dates, fees & PDFs (4–8 sec)...";
      try {
        const resp = await fetchWithTimeout(v.bridge_url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "deep_scan_full_post",
            link1: isUrl ? rawInp : ((ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.sourceUrl) || ""),
            url1: isUrl ? rawInp : ((ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.sourceUrl) || ""),
            title_hint: isUrl ? "" : cleanOfficialTitle(rawInp),
            title: isUrl ? "" : cleanOfficialTitle(rawInp),
            category: cat,
            gemini_key: v.gemini_key || ""
          })
        }, 45000);
        const j = await resp.json();
        if (!j || !j.ok || !j.data) { st.textContent = "⚠️ Bridge error: " + ((j && (j.message || j.error)) || "Unknown"); return; }
        ACTIVE_ENRICH_CONTEXT = Object.assign({}, ACTIVE_ENRICH_CONTEXT || {}, j.data);
        st.textContent = `✅ 6-AI Real-Time Fetch Complete (${j.data._engine || "Verified"})!`;
        renderEnrichedSummaryCard(dock.querySelector("#snbSmartPreview"), j.data);
      } catch (err) {
        st.textContent = "⚠️ Real-time bridge error: " + err.message;
      }
    };
    dock.querySelector("#snbRunGhEnrichBtn").onclick = async function () {
      const title = cleanOfficialTitle(dock.querySelector("#snbSmartTitleInp").value);
      const cat = dock.querySelector("#snbSmartCatInp").value;
      const st = dock.querySelector("#snbSmartStatus");
      const pat = readVault().github_pat;
      if (!pat) { st.textContent = "⚠️ Pehle '⚙️ Saved Keys & Bridge' mein GitHub PAT save karein."; dock.querySelector("#snbBridgeSetupRow").style.display = "grid"; return; }
      st.textContent = "🚀 Triggering GitHub 6-AI Action...";
      try {
        const r = await fetchWithTimeout(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/snb_smart_enrich.yml/dispatches`, {
          method: "POST",
          headers: { "Authorization": "Bearer " + pat, "Accept": "application/vnd.github+json", "Content-Type": "application/json" },
          body: JSON.stringify({ ref: REPO_BRANCH, inputs: { raw_title: title, category_hint: cat, source_url: (ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.sourceUrl) || "" } })
        }, 15000);
        st.textContent = (r.ok || r.status === 204) ? "✅ GitHub 6-AI Deep Enrich triggered!" : ("⚠️ GitHub Action HTTP " + r.status);
      } catch (err) { st.textContent = "⚠️ Error: " + err.message; }
    };
  }

  function renderEnrichedSummaryCard(container, d) {
    if (!container || !d) return;
    const dates = d.important_dates || {};
    const fee = d.application_fee || {};
    const linksHtml = (d.all_official_links || []).slice(0, 4).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" style="color:#67E8F9;font-size:11.5px;margin-right:10px;">🔗 ' + esc(l.label || l.url) + "</a>";
    }).join("");
    const pdfHtml = (d.all_pdf_links || []).slice(0, 3).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" style="color:#FDE047;font-size:11.5px;margin-right:10px;">📄 ' + esc(l.label || "Official PDF") + "</a>";
    }).join("");

    container.innerHTML =
      '<div style="background:rgba(255,255,255,0.08);border:1px solid rgba(0,245,212,0.45);border-radius:10px;padding:10px;font-size:12px;">' +
        '<div style="font-weight:900;color:#FFFFFF;font-size:13.5px;">' + esc(d.title) + "</div>" +
        '<div style="color:#CBD5E1;margin:4px 0;">' + esc(d.short_summary || "") + "</div>" +
        '<div style="color:#A7F3D0;font-weight:700;margin-top:4px;">📅 Start: ' + esc(dates.apply_start || "—") + " | Last: " + esc(dates.last_date || "—") + " | Exam: " + esc(dates.exam_date || "—") + " | Fee: " + esc(fee.gen_obc_ews || d.fee_general || "—") + "</div>" +
        '<div style="margin-top:6px;">' + linksHtml + pdfHtml + "</div>" +
        '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="snb-smart-btn gold" id="snbSendToAddEditBtn">📝 Auto-Fill Inside Add / Edit Post Form</button>' +
          '<button type="button" class="snb-smart-btn green" id="snbPermPublishEnrichedBtn">🚀 Save Section Settings & Publish</button>' +
        "</div>" +
      "</div>";

    container.querySelector("#snbSendToAddEditBtn").onclick = function () {
      openSidebarSectionByText("Add / Edit Post");
      setTimeout(function () {
        mountPerPostSectionControls();
        if (typeof window.SNB_AUTOFILL_ADD_EDIT_FORM === "function") window.SNB_AUTOFILL_ADD_EDIT_FORM(d);
      }, 220);
    };
    container.querySelector("#snbPermPublishEnrichedBtn").onclick = async function () {
      const pKey = normKey(cleanOfficialTitle(d.title || ""));
      if (pKey) VIS_CFG.post_section_overrides[pKey] = readCurrentEditorSectionToggles();
      await saveVisibilityConfigEverywhere(document.getElementById("snbSmartStatus"));
      const pubBtn = Array.from(document.querySelectorAll("button")).find(function (b) {
        return !isOwnUiNode(b) && /\b(publish|save\s*&\s*publish|approve\s*&\s*publish)\b/i.test(b.textContent || "");
      });
      if (pubBtn) pubBtn.click();
    };
  }

  // ============================================================================
  // 6. TOP-OF-EDITOR PER-POST 6-SECTION VISIBILITY CONTROLS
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
  // 7. SCREEN VISIBILITY CONTROL BUTTON & MODAL (WITH CLEAR LOCKED VAULT STATE!)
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
      handleNavTap(btn);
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

  function openScreenVisibilityModal() {
    const old = document.getElementById("snbVisOverlay");
    if (old) old.remove();
    const overlay = document.createElement("div");
    overlay.id = "snbVisOverlay";
    overlay.innerHTML = '<div id="snbVisPanel"></div>';
    document.body.appendChild(overlay);
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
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
      '<span class="' + (v.gemini_key ? "snb-vault-saved-pill" : "snb-vault-missing-pill") + '">' +
        (v.gemini_key ? ("✅ Gemini Backup Saved (" + esc(maskSecretPreview(v.gemini_key, false)) + ")") : "ℹ️ Gemini Backup Optional (Safe in Apps Script)") +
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
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #E2E8F0;padding-bottom:10px;margin-bottom:12px;">' +
        '<div>' +
          '<div style="font-size:17px;font-weight:900;color:#0F172A;">🎛️ Website Main Screen Visibility Controller (' + VERSION_TAG + ')</div>' +
          '<div style="font-size:12px;font-weight:800;color:#DC2626;margin-top:2px;">☑️ TICK = Main Screen se HIDE &nbsp;|&nbsp; ☐ UNTICK = SHOW (Instant Live Effect!)</div>' +
        "</div>" +
        '<button type="button" class="snb-smart-btn dark" id="snbVisCloseBtn" style="background:#EF4444;color:#FFF;">✕ Close</button>' +
      "</div>" +
      '<div class="snb-super-filter-bar">' +
        '<input type="search" id="snbVisSearchInp" value="' + esc(VIS_FILTER_STATE.search) + '" placeholder="Search tool, category, button, KBT, books..." style="flex:1;min-width:170px;" autocomplete="off" />' +
        '<select id="snbVisGroupSel">' + groupOpts + "</select>" +
        '<button type="button" class="snb-super-pill" id="snbVisOnlyHiddenBtn">🚫 Hidden Only (0)</button>' +
        '<button type="button" class="snb-super-pill" id="snbVisShowAllBtn">♻️ Untick All</button>' +
        '<button type="button" class="snb-smart-btn green" id="snbVisSaveGhBtn">💾 Save to GitHub</button>' +
      "</div>" +
      '<div id="snbVisSaveStatus" style="font-size:12.5px;font-weight:800;color:#0F766E;margin-bottom:10px;"></div>' +
      '<div id="snbVisGroupsContainer"></div>' +
      '<div class="snb-vis-group" style="background:#EFF6FF;border-color:#93C5FD;">' +
        '<div style="font-size:13px;font-weight:900;color:#1D4ED8;margin-bottom:7px;">➕ Future Element / Custom Selector Controller</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:7px;">' +
          '<input type="text" id="snbCustLbl" placeholder="Element Name" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
          '<input type="text" id="snbCustSel" placeholder="CSS Selector / #ID" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
          '<button type="button" class="snb-smart-btn teal" id="snbAddCustBtn">+ Add</button>' +
        "</div>" +
      "</div>" +
      '<div class="snb-vis-group" style="background:#F0FDF4;border-color:#10B981;">' +
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<div style="font-size:13px;font-weight:900;color:#065F46;">🔐 Permanent Credential Vault (Save Once → Works Everywhere)</div>' +
          '<button type="button" class="snb-super-pill" id="snbVaultEditToggleBtn" style="border-color:#0F766E;color:#0F766E;">' + (hasCoreCreds ? "✏️ Edit Saved Keys" : "▼ Hide Inputs") + '</button>' +
        '</div>' +
        '<div id="snbVaultBadgesRow" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;"></div>' +
        '<div id="snbVaultInputsWrap" style="display:' + (hasCoreCreds ? "none" : "grid") + ';grid-template-columns:1fr;gap:7px;">' +
          '<input type="password" id="snbVisPatInp" value="' + esc(vault.github_pat) + '" placeholder="GitHub PAT (ghp_...)" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
          '<input type="url" id="snbVisBridgeInp" value="' + esc(vault.bridge_url) + '" placeholder="SNB Bridge LIVE /exec URL" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
          '<input type="password" id="snbVisGemInp" value="' + esc(vault.gemini_key) + '" placeholder="Optional Gemini API Key backup" style="padding:8px;border-radius:8px;border:1.3px solid #94A3B8;background:#FFF;" />' +
          '<button type="button" class="snb-smart-btn green" id="snbSavePatBtn">💾 Save All Keys Permanently</button>' +
        '</div>' +
        '<div id="snbVaultLocalStatus" style="font-size:12.5px;font-weight:900;color:#15803D;margin-top:7px;"></div>' +
      "</div>";

    renderVaultStatusBadges(panel);

    panel.querySelector("#snbVisCloseBtn").onclick = function () { const ov = document.getElementById("snbVisOverlay"); if (ov) ov.remove(); };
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
        gemini_key: panel.querySelector("#snbVisGemInp").value
      });
      renderVaultStatusBadges(panel);
      // Lock/collapse inputs immediately so user clearly sees saved state!
      panel.querySelector("#snbVaultInputsWrap").style.display = "none";
      panel.querySelector("#snbVaultEditToggleBtn").textContent = "✏️ Edit Saved Keys";
      const msg = "✅ Permanently Saved in Browser Vault! (" +
        (saved.github_pat ? "GitHub PAT ✅ " : "") +
        (saved.bridge_url ? "Bridge URL ✅ " : "") +
        (saved.gemini_key ? "Gemini Key ✅" : "") + ")";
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
    setInterval(ensureSidebarButtonsAlwaysVisible, 2000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
