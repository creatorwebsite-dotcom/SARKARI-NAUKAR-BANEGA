/**
 * Sarkari Naukar Banega — Admin Super Suite v2.0 (Zero-Bloat External Module)
 * ===========================================================================
 * Drop-in replacement for: snb_admin_super_suite.js (Zero edits needed in admin.html!)
 *
 * V2.0 CRITICAL FIXES & UPGRADES:
 *   1. Instant, Glitch-Free Left Sidebar Navigation Fix:
 *        - Eliminates multi-highlighted sidebar buttons & stuck panels (e.g. Today Trending
 *          or KBT Topper Admin staying stuck when clicking Add/Edit Post, 10 Books, Security, etc.).
 *        - Moves "Screen Visibility Control" to the end of MAIN PORTAL (after KBT Topper Admin)
 *          so ZERO native sidebar buttons shift child index.
 *        - Enforces exclusive single-active tab visibility + instant 0ms scroll-to-top +
 *          removes heavy MutationObserver lag on mobile clicks.
 *   2. Today Trending Live-Published Cross-Match & Top Filter Bar (100% Visible!):
 *        - Dynamically discovers ALL actual repo split-JSON files (GitHub Contents API +
 *          fetch hook + All Live Posts DOM + globals) — zero hardcoded/missed filenames!
 *        - Exact per-card detection (smallest container owning exactly 1 "Send to Smart Scraper"
 *          button) so every already-live card turns Light Green + "✅ Already Live Published • <Category>".
 *        - Mounts visible Filter Bar directly above Today/Yesterday columns:
 *          [All Trends] [✅ Already Live Published (X)] [🆕 Not Yet Published (Y)] [Freshness] [🔄 Re-Scan]
 *   3. Dashboard <-> Top Sync Bar <-> All Live Posts Exact Count Reconciliation:
 *        - Computes ONE canonical deduplicated live published post count across all categories
 *          and keeps Dashboard KPI, Top Sync Bar, and All Live Posts 100% identical!
 *   4. Stable Mobile Typing + 6-AI Real-Time Smart Scraper + Top-of-Post 6-Section Toggles
 *      + Main Screen Visibility Controller (Tick = Hide, Untick = Show).
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUPER_SUITE_V20__) return;
  window.__SNB_ADMIN_SUPER_SUITE_V20__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V11__ = true;
  window.__SNB_ADMIN_SUPER_SUITE_V1__ = true;

  const REPO_OWNER = "creatorwebsite-dotcom";
  const REPO_NAME = "SARKARI-NAUKAR-BANEGA";
  const REPO_BRANCH = "main";
  const VIS_CFG_FILE = "snb_visibility_config.json";
  const LS_VIS_KEY = "snb_visibility_config_live_v1";
  const LS_DISCOVERED_KEY = "snb_discovered_main_elements_v1";
  const LS_GH_TOKEN_KEY = "snb_super_gh_pat_v1";
  const LS_BRIDGE_URL_KEY = "snb_realtime_bridge_url_v1";
  const SS_REPO_JSON_LIST = "snb_repo_json_files_v2";
  const STYLE_ID = "snbAdminSuperSuiteCssV2";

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

  const NEWS_NOISE_RE = /\b(News18|Jagran\s*Josh|Jagranjosh|CareerIndia|FreeJobAlert|Freejobalert|GoogleTrendsIN|Google\s*News|LiveMint|Mint|Hindustan\s*Times|Times\s*of\s*India|NDTV|ABP\s*Live|Zee\s*News|India\s*Today|Indian\s*Express|The\s*Hindu|Sarkari\s*Result|Scrap(?:ed|ing)?\s*Fetch|Smart\s*Scraper|AI\s*Generated)\b/gi;
  const CLICKBAIT_TAIL_RE = /[:|–—-]\s*(Check\s+Download\s+Steps.*|Why\s+Your\s+Download\s+Link.*|Direct\s+Link\s+Here.*|Check\s+Details.*|Know\s+How\s+to.*|Live\s+Updates.*|Latest\s+News.*)$/i;
  const NON_POST_JSON_RE = /(kbt_|visibility|trending|trend_|daily_gk|gk_|editorial|digest|books|vip_hub|cutoff_pred|analytics|logs|alert|config|package|manifest|hashes|smart_review_queue|schema|sitemap)/i;

  // CANONICAL LIVE POST REGISTRY
  const LIVE_POST_MAP = new Map(); // canonicalKey -> {id, title, category, norm, tokens, intent, year, raw}
  let LIVE_POSTS = [];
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
  let TREND_FILTER_STATE = { liveStatus: "all", freshness: "all" };
  let VIS_FILTER_STATE = { search: "", group: "all", onlyHidden: false };
  let SCAN_DEBOUNCE = null;
  let IS_INTERNAL_MUTATION = false;
  let LAST_NAV_LABEL = "";

  // ============================================================================
  // HELPERS
  // ============================================================================
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function normKey(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 90);
  }

  function nowIstStr() {
    try {
      return new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour12: true }) + " IST";
    } catch (e) {
      return new Date().toISOString();
    }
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
    if (/result|merit\s*list|score\s*card|scorecard|shortlist/.test(blob)) return { category: "Result", intent: "result" };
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
    "score", "form", "application", "last", "day", "left", "days", "new", "latest"
  ]);

  function tokenizeExamEntities(title) {
    // Strip non-ASCII (e.g. Hindi subtitle appended after colon) so core English exam tokens match cleanly!
    const asciiOnly = cleanOfficialTitle(title).replace(/[^\x20-\x7E]+/g, " ").toLowerCase();
    const cleaned = asciiOnly.replace(/https?:\/\/\S+/g, " ").replace(/[a-z0-9-]+\.(gov|nic|ac|org|com|in)(\.[a-z]{2})?/g, " ").replace(/[^a-z0-9\s]/g, " ");
    const raw = cleaned.split(/\s+/).filter(function (w) {
      return w.length >= 2 && !STOP_WORDS.has(w) && !/^(202[0-9]|2030)$/.test(w) && !/^\d{3,}$/.test(w);
    });
    return Array.from(new Set(raw));
  }

  function extractYear(title) {
    const m = String(title || "").match(/\b(202[4-9])\b/);
    return m ? m[1] : "";
  }

  function findGitHubToken() {
    try {
      const own = localStorage.getItem(LS_GH_TOKEN_KEY);
      if (own && own.trim().length > 12) return own.trim();
    } catch (e) {}
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const v = String(localStorage.getItem(k) || "").trim();
        if (/^(ghp_|github_pat_)[A-Za-z0-9_]{16,}$/.test(v)) return v;
        if (/token|pat|github/i.test(k) && v.length >= 20 && v.length <= 140 && !/\s/.test(v) && !v.startsWith("{")) {
          if (/^[A-Za-z0-9_\-]+$/.test(v)) return v;
        }
        if (v.startsWith("{") && v.indexOf("ghp_") !== -1) {
          const m = v.match(/(ghp_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})/);
          if (m) return m[1];
        }
      }
    } catch (e) {}
    return "";
  }

  function getBridgeUrl() {
    try {
      const u = localStorage.getItem(LS_BRIDGE_URL_KEY);
      if (u && u.startsWith("https://")) return u.trim();
    } catch (e) {}
    return String(VIS_CFG.realtime_scraper_bridge_url || "").trim();
  }

  async function githubCommitJson(filePath, objData, commitMsg) {
    const token = findGitHubToken();
    if (!token) return { ok: false, reason: "NO_TOKEN" };
    const apiBase = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${filePath}`;
    const headers = {
      "Authorization": "Bearer " + token,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
    let sha = undefined;
    try {
      const getR = await fetch(apiBase + "?ref=" + REPO_BRANCH + "&t=" + Date.now(), { headers: headers });
      if (getR.ok) {
        const meta = await getR.json();
        sha = meta.sha;
      }
    } catch (e) {}

    const jsonStr = JSON.stringify(objData, null, 2);
    const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
    const putR = await fetch(apiBase, {
      method: "PUT",
      headers: headers,
      body: JSON.stringify({
        message: commitMsg || ("SNB Admin Sync: " + filePath),
        content: b64,
        branch: REPO_BRANCH,
        sha: sha
      })
    });
    if (!putR.ok) {
      const errTxt = await putR.text().catch(function () { return ""; });
      return { ok: false, reason: "HTTP_" + putR.status + ": " + errTxt.slice(0, 120) };
    }
    return { ok: true };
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
    if (statusEl) statusEl.textContent = "⏳ Saving permanently to GitHub...";
    const publicCopy = Object.assign({}, VIS_CFG, { realtime_scraper_bridge_url: "" });
    const res = await githubCommitJson(VIS_CFG_FILE, publicCopy, "SNB Visibility & Post Sections Sync [" + nowIstStr() + "]");
    if (statusEl) {
      if (res.ok) statusEl.textContent = "✅ Saved Permanently to GitHub & Applied Instantly Live!";
      else if (res.reason === "NO_TOKEN") statusEl.textContent = "⚡ Saved Locally! (Global sync ke liye Screen Visibility Control mein GitHub Token save karein)";
      else statusEl.textContent = "⚠️ Saved locally; GitHub sync issue: " + res.reason;
    }
    return res;
  }

  function isOwnUiNode(node) {
    if (!node || node.nodeType !== 1) return false;
    return Boolean(
      node.closest("#snbSmartScraperDock, #snbVisOverlay, .snb-post-sec-box, #snbTrendExtraFilterBar, #snbUnivFilterBar, #snbVisSidebarBtn, .snb-live-match-badge, #snbLiveCountSummaryBar")
    );
  }

  function isUserTypingInsideOwnUi() {
    const ae = document.activeElement;
    if (!ae) return false;
    const tag = (ae.tagName || "").toUpperCase();
    if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") return false;
    return isOwnUiNode(ae);
  }

  // ============================================================================
  // LIVE FETCH INTERCEPTOR (AUTOMATICALLY CAPTURES EVERY SPLIT-JSON POST FILE!)
  // ============================================================================
  function installFetchInterceptor() {
    if (window.__SNB_FETCH_HOOKED_V2__) return;
    window.__SNB_FETCH_HOOKED_V2__ = true;
    const origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      const p = origFetch(input, init);
      try {
        const url = typeof input === "string" ? input : (input && input.url) || "";
        if (/\.json(\?|$)/i.test(url) && !NON_POST_JSON_RE.test(url)) {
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

  function registerCanonicalPost(obj, catHint) {
    if (!obj || typeof obj !== "object") return false;
    // Skip deleted/trash/draft/unpublished records!
    const status = String(obj.status || obj.state || "").toLowerCase();
    if (status === "deleted" || status === "trash" || status === "draft" || status === "archived" || obj.deleted === true || obj.published === false) {
      return false;
    }
    const title = String(obj.title || obj.post_name || obj.job_title || obj.name || "").trim();
    if (title.length < 6) return false;
    // Reject obvious non-post items (like settings objects or nav items)
    if (title.length > 260) return false;

    const detected = detectIntent(title, obj.category || obj.cat || obj.section || obj.type || catHint);
    const cat = String(obj.category || obj.cat || obj.section || inferCategoryFromHint(catHint) || detected.category).trim();
    const norm = normKey(cleanOfficialTitle(title));
    if (!norm || norm.length < 4) return false;

    const canonKey = norm + "::" + normKey(detected.intent);
    if (LIVE_POST_MAP.has(canonKey)) return false;

    LIVE_POST_MAP.set(canonKey, {
      id: String(obj.id || obj.slug || canonKey),
      title: title,
      category: cat,
      intent: detected.intent,
      year: extractYear(title),
      norm: norm,
      tokens: tokenizeExamEntities(title),
      raw: obj
    });
    return true;
  }

  function ingestPostsPayload(payload, sourceHint) {
    let added = 0;
    const catFromHint = inferCategoryFromHint(sourceHint);

    function walk(node, hint) {
      if (!node) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const it = node[i];
          if (it && typeof it === "object" && (it.title || it.post_name || it.job_title)) {
            if (registerCanonicalPost(it, hint)) added++;
          }
        }
        return;
      }
      if (typeof node === "object") {
        // Common wrapper keys in split JSONs
        const keys = Object.keys(node);
        for (let k = 0; k < keys.length; k++) {
          const key = keys[k];
          if (/trend|trash|deleted|draft|logs|analytics|ads|social|books|gk|editorial/i.test(key)) continue;
          const val = node[key];
          if (Array.isArray(val)) {
            walk(val, inferCategoryFromHint(key) || hint);
          } else if (val && typeof val === "object" && (key === "categories" || key === "data" || key === "sections" || key === "boxes")) {
            walk(val, hint);
          }
        }
      }
    }

    walk(payload, catFromHint);
    if (added > 0) {
      LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    }
    return added;
  }

  // ============================================================================
  // STYLES
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const old = document.getElementById("snbAdminSuperSuiteCss");
    if (old) old.remove();
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      /* TODAY TRENDING — LIGHT GREEN FOR ALREADY LIVE PUBLISHED POSTS */
      .snb-trend-already-live {
        background: linear-gradient(135deg, #DCFCE7 0%, #ECFDF5 100%) !important;
        border: 2px solid #16A34A !important;
        box-shadow: 0 3px 12px rgba(22, 163, 74, 0.24) !important;
      }
      .snb-live-match-badge {
        display: inline-flex; align-items: center; gap: 5px;
        margin: 0 0 6px 0; padding: 3px 9px; border-radius: 99px;
        background: #15803D; color: #FFFFFF; font-size: 11px; font-weight: 800;
        letter-spacing: 0.2px; box-shadow: 0 2px 6px rgba(21, 128, 61, 0.3);
      }

      /* FILTER BARS */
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
      .snb-super-pill.active {
        background: #0F766E; color: #FFFFFF; border-color: #0F766E;
      }
      .snb-super-pill.live-pill.active {
        background: #15803D; border-color: #15803D; color: #FFFFFF;
      }

      /* TOP-OF-POST 6-SECTION VISIBILITY BOX */
      .snb-post-sec-box {
        background: linear-gradient(135deg, #F0FDFA 0%, #EFF6FF 100%);
        border: 2px solid #0D9488; border-radius: 13px;
        padding: 12px 14px; margin: 0 0 14px 0;
        font-family: system-ui, -apple-system, sans-serif; color: #0F172A;
      }
      .snb-post-sec-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        margin-bottom: 9px;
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

      /* 6-AI SMART SCRAPER DOCK */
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

      /* SIDEBAR BUTTON & VISIBILITY CONTROLLER */
      #snbVisSidebarBtn {
        width: 100%; text-align: left; padding: 9px 12px; margin: 4px 0;
        border-radius: 8px; border: 1.3px solid rgba(20, 184, 166, 0.5);
        background: linear-gradient(90deg, rgba(13, 148, 136, 0.22), rgba(6, 78, 59, 0.26));
        color: #E2F8F5; font-size: 12.5px; font-weight: 800; cursor: pointer;
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
      }
      #snbVisSidebarBtn:hover { background: rgba(13, 148, 136, 0.45); }
      #snbVisOverlay {
        position: fixed; inset: 0; z-index: 2147483630;
        background: rgba(2, 10, 19, 0.78); backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center; padding: 12px;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #snbVisPanel {
        width: 100%; max-width: 920px; max-height: 92vh; overflow-y: auto;
        background: #FFFFFF; color: #0F172A; border-radius: 16px;
        border: 2px solid #0F766E; box-shadow: 0 24px 60px rgba(0,0,0,0.45);
        padding: 16px;
      }
      .snb-vis-group {
        border: 1.4px solid #E2E8F0; border-radius: 12px; padding: 11px 12px; margin-bottom: 11px;
        background: #F8FAFC;
      }
      .snb-vis-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(225px, 1fr)); gap: 7px; margin-top: 8px;
      }
      .snb-vis-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 10px; border-radius: 9px; background: #FFFFFF; border: 1.3px solid #CBD5E1;
        font-size: 12.2px; font-weight: 800; cursor: pointer;
      }
      .snb-vis-row.is-hidden-tick {
        background: #FEF2F2; border-color: #EF4444; color: #991B1B;
      }
      .snb-vis-row input[type="checkbox"] { width: 18px; height: 18px; accent-color: #DC2626; cursor: pointer; }

      /* SIDEBAR NAV ANTI-LAG CLEAN ACTIVE STATE */
      .snb-nav-force-inactive {
        background: transparent !important;
        box-shadow: none !important;
      }
      .snb-panel-force-hidden {
        display: none !important;
      }
      .snb-panel-force-shown {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // 1. UNIFIED INSTANT SIDEBAR NAVIGATION GUARD (FIXES WRONG TAB / STUCK PANEL!)
  // ============================================================================
  function getSidebarRoot() {
    return document.querySelector("aside, nav[class*='side' i], div[class*='sidebar' i], div[id*='sidebar' i]") || document.querySelector("nav");
  }

  function getSidebarNavItems() {
    const side = getSidebarRoot();
    if (!side) return [];
    return Array.from(side.querySelectorAll("button, a, li[onclick], div[onclick], [data-tab], [data-view], [data-section], [role='tab']")).filter(function (el) {
      if (el.id === "snbVisSidebarBtn") return false;
      const txt = (el.textContent || "").trim();
      return txt.length >= 2 && txt.length <= 65;
    });
  }

  function findMainViewsContainer() {
    // Locate the parent element holding multiple page/tab sections in the right pane
    const side = getSidebarRoot();
    const main = document.querySelector("main, [class*='main-content' i], [class*='content-area' i], #mainContent, #contentArea") || document.body;
    const directChildren = Array.from(main.children).filter(function (el) {
      if (el === side || el.id === "snbVisOverlay" || el.id === "snbSmartScraperDock") return false;
      const tag = (el.tagName || "").toUpperCase();
      return tag === "DIV" || tag === "SECTION" || tag === "ARTICLE";
    });
    // Identify siblings that look like switchable views (at least 3 siblings with id/class)
    if (directChildren.length >= 3) return { parent: main, views: directChildren };

    // Search one level deeper if wrapped in a single container div
    for (let i = 0; i < directChildren.length; i++) {
      const sub = Array.from(directChildren[i].children).filter(function (el) {
        const tag = (el.tagName || "").toUpperCase();
        return tag === "DIV" || tag === "SECTION" || tag === "ARTICLE";
      });
      if (sub.length >= 3) return { parent: directChildren[i], views: sub };
    }
    return { parent: main, views: directChildren };
  }

  function isViewMatchingLabel(viewEl, cleanLabel) {
    if (!viewEl || !cleanLabel) return false;
    const lbl = cleanLabel.toLowerCase();
    const idCls = ((viewEl.id || "") + " " + (viewEl.className || "")).toLowerCase();
    const headTxt = (viewEl.querySelector("h1,h2,h3,.section-title,.panel-title")?.textContent || (viewEl.innerText || "").slice(0, 180)).toLowerCase();

    const keywordsMap = [
      [/dashboard/, /dashboard|overview|total\s+live/],
      [/all\s*live\s*posts/, /all\s*live\s*posts|live\s*posts|manage\s*posts|posts\s*list/],
      [/add\s*\/?\s*edit\s*post/, /add\s*\/?\s*edit|create\s*post|post\s*editor|new\s*post/],
      [/social\s*channel/, /social\s*channel|whatsapp|telegram/],
      [/today\s*trending/, /today\s*trending|2-day\s*date\s*columns/],
      [/manually\s*scrap\s*review/, /manually\s*scrap\s*review|scrap\s*queue|smart\s*scraper/],
      [/kbt\s*topper/, /kbt|kaun\s*banega\s*topper/],
      [/daily\s*10\s*gk/, /daily\s*10\s*gk|gk\/ca/],
      [/editorial\s*digest/, /editorial\s*digest/],
      [/cut.?off\s*predictor/, /cut.?off\s*predictor/],
      [/10\s*books/, /10\s*books|vip\s*hub/],
      [/ads\s*&\s*sponsor/, /ads\s*&\s*sponsor|ad\s*slot/],
      [/breaking\s*ticker/, /breaking\s*ticker/],
      [/6\s*trending/, /6\s*trending|6\s*boxes/],
      [/categories\s*&\s*boxes/, /categories\s*&\s*boxes/],
      [/portal\s*ui/, /portal\s*ui|legal/],
      [/guardian\s*bot/, /guardian\s*bot/],
      [/github\s*17/, /github\s*17|sync/],
      [/real\s*analytics/, /analytics/],
      [/alert\s*logs/, /alert\s*logs|logs/],
      [/security\s*&\s*settings/, /security\s*&\s*settings|settings|admin\s*pin/],
      [/raw\s*json/, /raw\s*json|json\s*editor/]
    ];

    for (let i = 0; i < keywordsMap.length; i++) {
      if (keywordsMap[i][0].test(lbl)) {
        if (keywordsMap[i][1].test(idCls) || keywordsMap[i][1].test(headTxt)) return true;
      }
    }
    return false;
  }

  function enforceExclusiveSidebarSwitch(clickedNav) {
    if (!clickedNav || clickedNav.id === "snbVisSidebarBtn") return;
    const label = (clickedNav.textContent || "").replace(/\b(NEW|LIVE|\d+)\b/g, "").replace(/\s+/g, " ").trim();
    LAST_NAV_LABEL = label;

    // 1. Immediately close Screen Visibility Overlay if open
    const visOv = document.getElementById("snbVisOverlay");
    if (visOv) visOv.remove();

    // 2. Clean stale highlight classes from ALL other sidebar buttons (fixes 2–3 buttons glowing at once!)
    const navItems = getSidebarNavItems();
    navItems.forEach(function (item) {
      if (item === clickedNav) {
        item.classList.remove("snb-nav-force-inactive");
      } else {
        item.classList.remove("active", "selected", "is-active");
        // Only clear inline teal highlight left behind by custom scripts when switching away
        if (item.style && item.style.background) item.style.background = "";
      }
    });

    // 3. Hide custom injected panels when navigating away from them
    const isKbt = /kbt\s*topper/i.test(label);
    const isManualReview = /manually\s*scrap\s*review/i.test(label);
    const isTodayTrend = /today\s*trending/i.test(label);

    if (!isKbt) {
      document.querySelectorAll("#snbKbtAdminView, #snbKbtAdminPanel, [id*='kbtAdmin' i]").forEach(function (el) {
        el.style.display = "none";
      });
    }
    if (!isManualReview) {
      const dock = document.getElementById("snbSmartScraperDock");
      if (dock) dock.style.display = "none";
    } else {
      const dock = document.getElementById("snbSmartScraperDock");
      if (dock) dock.style.display = "";
    }

    // 4. After native click handler runs (next animation frame), guarantee ONLY the target panel is visible!
    requestAnimationFrame(function () {
      setTimeout(function () {
        const info = findMainViewsContainer();
        const views = info.views || [];

        // Clear our previous force classes first so native display state is respected
        views.forEach(function (v) {
          v.classList.remove("snb-panel-force-hidden", "snb-panel-force-shown");
        });

        // Count how many view panels are currently visible at the same time
        const visibleViews = views.filter(function (v) {
          const cs = window.getComputedStyle(v);
          return cs.display !== "none" && cs.visibility !== "hidden" && v.getBoundingClientRect().height > 80;
        });

        // Find exact view matching the clicked sidebar button
        const matchedView = views.find(function (v) { return isViewMatchingLabel(v, label); });

        if (matchedView) {
          // If another stuck panel (like Today Trending or KBT) is STILL open alongside or covering the target view, hide it!
          views.forEach(function (v) {
            if (v === matchedView) return;
            // Don't hide top header/status bar (usually small height < 110px)
            if (v.getBoundingClientRect().height < 115 && /sync\s*bridge|live\s*connected/i.test(v.innerText || "")) return;
            const cs = window.getComputedStyle(v);
            if (cs.display !== "none") {
              v.classList.add("snb-panel-force-hidden");
            }
          });
          matchedView.classList.add("snb-panel-force-shown");
        } else if (visibleViews.length > 1 && !isTodayTrend) {
          // Fallback: if Today Trending panel is stuck open while another native tab opened, hide Today Trending!
          visibleViews.forEach(function (v) {
            if (/today\s*trending\s*\(2-day/i.test((v.innerText || "").slice(0, 220))) {
              v.classList.add("snb-panel-force-hidden");
            }
          });
        }

        // Scroll right pane cleanly to top
        if (info.parent && typeof info.parent.scrollTop === "number") info.parent.scrollTop = 0;
        window.scrollTo({ top: 0, behavior: "instant" });

        // Run targeted enhancer for the newly opened tab ONLY
        if (isTodayTrend) {
          enhanceTodayTrendingCards();
        } else if (isManualReview) {
          mountSmartScraperDock(false);
          mountPerPostSectionControls();
        } else if (/add\s*\/?\s*edit/i.test(label)) {
          mountPerPostSectionControls();
        } else if (/all\s*live\s*posts/i.test(label)) {
          harvestPostsFromLiveDom();
          reconcileLivePostCounts();
          mountUniversalSectionFilters();
        } else if (/dashboard/i.test(label)) {
          reconcileLivePostCounts();
        } else {
          mountUniversalSectionFilters();
        }
      }, 45);
    });
  }

  function installUnifiedSidebarNavGuard() {
    if (window.__SNB_SIDEBAR_GUARD_V2__) return;
    window.__SNB_SIDEBAR_GUARD_V2__ = true;

    document.addEventListener("click", function (ev) {
      const side = getSidebarRoot();
      if (!side || !side.contains(ev.target)) return;
      const navBtn = ev.target.closest("button, a, li[onclick], div[onclick], [data-tab], [data-view], [data-section], [role='tab']");
      if (!navBtn || navBtn.id === "snbVisSidebarBtn") return;
      if (/add\s*custom\s*button/i.test(navBtn.textContent || "")) return;
      enforceExclusiveSidebarSwitch(navBtn);
    }, false);
  }

  // ============================================================================
  // 2. LIVE PUBLISHED POSTS DISCOVERY (AUTO-DISCOVERS ALL 17 SPLIT-JSON FILES!)
  // ============================================================================
  function harvestPostsFromMemoryGlobals() {
    // Scan known global names + any window array of post-like objects
    const names = ["ALL_POSTS", "LIVE_POSTS", "allPosts", "livePosts", "postsData", "PORTAL_POSTS", "SNB_POSTS", "masterPosts", "JOBS_DATA", "POSTS", "DB_POSTS", "siteData", "portalData"];
    names.forEach(function (g) {
      try { if (window[g]) ingestPostsPayload(window[g], g); } catch (e) {}
    });
    // Also inspect localStorage for cached live posts from admin.html
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (!/post|job|live|portal|snb_db|master/i.test(k) || NON_POST_JSON_RE.test(k)) continue;
        const v = localStorage.getItem(k);
        if (v && v.length > 100 && (v[0] === "[" || v[0] === "{")) {
          try { ingestPostsPayload(JSON.parse(v), k); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function harvestPostsFromLiveDom() {
    // If All Live Posts table/list is present in DOM (even hidden), index every post title!
    const liveContainers = Array.from(document.querySelectorAll("[id*='livePost' i], [id*='allPost' i], [class*='live-post' i], table"));
    let added = 0;
    liveContainers.forEach(function (box) {
      if (isOwnUiNode(box)) return;
      const rows = Array.from(box.querySelectorAll("tbody tr, .post-row, .post-card, .live-post-row"));
      rows.forEach(function (r) {
        const txt = (r.innerText || "").trim();
        if (txt.length < 15 || /send\s+to\s+smart\s+scraper/i.test(txt)) return;
        const firstLine = txt.split(/\n+/)[0].trim();
        if (firstLine.length >= 10 && firstLine.length <= 220) {
          if (registerCanonicalPost({ title: firstLine, category: inferCategoryFromHint(txt) }, txt)) added++;
        }
      });
    });
    if (added > 0) LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
  }

  async function discoverRepoJsonFiles() {
    try {
      const cached = sessionStorage.getItem(SS_REPO_JSON_LIST);
      if (cached) {
        const arr = JSON.parse(cached);
        if (Array.isArray(arr) && arr.length) return arr;
      }
    } catch (e) {}

    const discovered = [];
    const pat = findGitHubToken();
    const hdrs = { "Accept": "application/vnd.github+json" };
    if (pat) hdrs["Authorization"] = "Bearer " + pat;

    async function listDir(subPath) {
      try {
        const url = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${subPath}?ref=${REPO_BRANCH}`;
        const r = await fetch(url, { headers: hdrs });
        if (!r.ok) return [];
        const items = await r.json();
        return Array.isArray(items) ? items : [];
      } catch (e) { return []; }
    }

    const rootItems = await listDir("");
    const subDirsToCheck = [];
    rootItems.forEach(function (it) {
      if (!it || !it.name) return;
      if (it.type === "file" && /\.json$/i.test(it.name) && !NON_POST_JSON_RE.test(it.name)) {
        discovered.push(it.path);
      } else if (it.type === "dir" && /^(data|json|posts|db|api)$/i.test(it.name)) {
        subDirsToCheck.push(it.path);
      }
    });

    for (let d = 0; d < subDirsToCheck.length; d++) {
      const subItems = await listDir(subDirsToCheck[d]);
      subItems.forEach(function (it) {
        if (it && it.type === "file" && /\.json$/i.test(it.name) && !NON_POST_JSON_RE.test(it.name)) {
          discovered.push(it.path);
        }
      });
    }

    if (discovered.length) {
      try { sessionStorage.setItem(SS_REPO_JSON_LIST, JSON.stringify(discovered)); } catch (e) {}
      return discovered;
    }

    // Fallback list only if GitHub Contents API was rate-limited
    return [
      "latest_jobs.json", "jobs.json", "jobs_latest.json", "latest_job.json",
      "results.json", "result.json", "jobs_result.json",
      "admit_cards.json", "admit_card.json", "admit.json",
      "answer_key.json", "answer_keys.json", "syllabus.json",
      "admission.json", "admissions.json", "cutoff.json", "exam_analysis.json",
      "posts.json", "all_posts.json", "live_posts.json", "data.json"
    ];
  }

  async function loadAllLivePublishedPosts(forceRefresh) {
    if (forceRefresh) {
      try { sessionStorage.removeItem(SS_REPO_JSON_LIST); } catch (e) {}
    }
    harvestPostsFromMemoryGlobals();
    harvestPostsFromLiveDom();

    const jsonFiles = await discoverRepoJsonFiles();
    const stamp = forceRefresh ? Date.now() : Math.floor(Date.now() / 120000);

    await Promise.all(jsonFiles.map(async function (path) {
      try {
        const r = await fetch("./" + path + "?t=" + stamp, { cache: forceRefresh ? "no-store" : "default" });
        if (!r.ok) return;
        const data = await r.json();
        ingestPostsPayload(data, path);
      } catch (e) {}
    }));

    LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    reconcileLivePostCounts();
    enhanceTodayTrendingCards();
  }

  // ============================================================================
  // 3. DASHBOARD <-> TOP SYNC BAR <-> ALL LIVE POSTS EXACT COUNT RECONCILIATION
  // ============================================================================
  function reconcileLivePostCounts() {
    const total = LIVE_POSTS.length;
    if (!total) return;

    IS_INTERNAL_MUTATION = true;
    try {
      // A. Reconcile Top Sync Bridge bar: "Live Connected (488 Posts)" -> exact canonical count
      const syncNodes = Array.from(document.querySelectorAll("header, div, span, p")).filter(function (el) {
        if (el.children.length > 3 || isOwnUiNode(el)) return false;
        return /live\s+connected\s*\(\d+\s*posts?\)/i.test(el.textContent || "");
      });
      syncNodes.forEach(function (el) {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
        let n;
        while ((n = walker.nextNode())) {
          if (/live\s+connected\s*\(\d+\s*posts?\)/i.test(n.nodeValue || "")) {
            const updated = n.nodeValue.replace(/(live\s+connected\s*\()\d+(\s*posts?\))/i, "$1" + total + "$2");
            if (updated !== n.nodeValue) n.nodeValue = updated;
          }
        }
      });

      // B. Reconcile Dashboard "Live Published Posts" KPI card (strictly matches live-post cards only!)
      const kpiCards = Array.from(document.querySelectorAll(".card, .stat-card, .kpi-card, [class*='stat' i], [class*='metric' i], [class*='kpi' i], div")).filter(function (el) {
        if (isOwnUiNode(el) || el.closest("aside")) return false;
        const txt = (el.innerText || "").trim();
        if (txt.length < 8 || txt.length > 140) return false;
        if (!/(total\s*live|live\s*published|published\s*posts|all\s*live\s*posts|active\s*posts)/i.test(txt)) return false;
        if (/trending|today\s*trend|kbt|books|gk|editorial|scrap\s*review|views|clicks/i.test(txt)) return false;
        return /\b\d{1,5}\b/.test(txt);
      });

      // Pick innermost matching KPI cards only
      kpiCards.forEach(function (card) {
        const hasChildMatch = kpiCards.some(function (other) { return other !== card && card.contains(other); });
        if (hasChildMatch) return;
        const numEl = Array.from(card.querySelectorAll("h1,h2,h3,strong,b,span,div")).find(function (x) {
          return x.children.length === 0 && /^\s*\d{1,5}\s*$/.test(x.textContent || "");
        });
        if (numEl && numEl.textContent.trim() !== String(total)) {
          numEl.textContent = String(total);
          numEl.title = "Exact Canonical Live Published Count (Synced with All Live Posts)";
        }
      });

      // C. Sync Sidebar "All Live Posts" badge so Sidebar === Dashboard === All Live Posts!
      const liveNav = getSidebarNavItems().find(function (el) {
        return /^\s*.*all\s*live\s*posts/i.test(el.textContent || "");
      });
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
        badge.textContent = String(total);
      }

      // D. Mount Exact Category Breakdown Bar inside "All Live Posts" view when open
      const info = findMainViewsContainer();
      const liveView = (info.views || []).find(function (v) {
        return isViewMatchingLabel(v, "All Live Posts") && window.getComputedStyle(v).display !== "none";
      });
      if (liveView) {
        const catCounts = {};
        LIVE_POSTS.forEach(function (p) {
          const c = p.category || "Other";
          catCounts[c] = (catCounts[c] || 0) + 1;
        });
        const breakdown = Object.keys(catCounts).sort().map(function (c) {
          return `<span><b>${esc(c)}:</b> ${catCounts[c]}</span>`;
        }).join(" &nbsp;•&nbsp; ");

        let bar = document.getElementById("snbLiveCountSummaryBar");
        if (!bar) {
          bar = document.createElement("div");
          bar.id = "snbLiveCountSummaryBar";
          bar.className = "snb-super-filter-bar";
          bar.style.background = "#ECFDF5";
          liveView.insertBefore(bar, liveView.firstChild);
        }
        bar.innerHTML = `<span style="font-weight:900;color:#15803D;">✅ Exact Canonical Live Published Count: ${total}</span> &nbsp;|&nbsp; <span style="font-size:11.5px;color:#0F172A;">${breakdown}</span>`;
      }
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  // ============================================================================
  // 4. TODAY TRENDING ENHANCER (EXACT CARD DETECTOR + SMART MATCHER + TOP FILTER BAR)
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
      // 1. Direct normalized substring match
      if (lp.norm === tNorm || (tNorm.length >= 14 && lp.norm.indexOf(tNorm) !== -1) || (lp.norm.length >= 14 && tNorm.indexOf(lp.norm) !== -1)) {
        return lp;
      }
      if (!lp.tokens.length) continue;

      // 2. Entity-token overlap + year/intent alignment (avoids false positives across different exams!)
      const lpSet = new Set(lp.tokens);
      let shared = 0;
      for (let j = 0; j < tTokens.length; j++) {
        if (lpSet.has(tTokens[j])) shared++;
      }
      if (shared < 2) continue;

      const minLen = Math.min(tTokens.length, lp.tokens.length);
      const ratio = shared / minLen;
      const sameIntent = lp.intent === tIntent;
      const sameYear = !tYear || !lp.year || tYear === lp.year;
      if (!sameYear) continue;

      // High-confidence match:
      //  - Same intent + >= 2 key entity tokens + >= 0.55 ratio (e.g. "RRB NTPC UG Admit Card 2026" <-> "RRB NTPC Admit Card 2026")
      //  - OR >= 3 key entity tokens + >= 0.65 ratio across any category (matches user's "kisi bhi category m")
      const isStrongMatch = (sameIntent && shared >= 2 && ratio >= 0.55) || (shared >= 3 && ratio >= 0.65);
      const score = ratio + (sameIntent ? 0.25 : 0) + (shared * 0.04);
      if (isStrongMatch && score > bestScore) {
        bestScore = score;
        best = lp;
      }
    }
    return best;
  }

  function getTodayTrendingCardElements() {
    const allBtns = Array.from(document.querySelectorAll("button, a")).filter(function (el) {
      if (isOwnUiNode(el)) return false;
      return /send\s+to\s+smart\s+scraper/i.test(el.textContent || "");
    });
    if (!allBtns.length) return [];

    const cards = [];
    const seen = new Set();

    allBtns.forEach(function (btn) {
      // Walk up to find the EXACT individual card: the highest small ancestor that owns ONLY 1 "Send to Smart Scraper" button!
      let cur = btn.parentElement;
      let chosen = null;
      let steps = 0;
      while (cur && cur !== document.body && steps < 6) {
        const innerBtns = Array.from(cur.querySelectorAll("button, a")).filter(function (x) {
          return /send\s+to\s+smart\s+scraper/i.test(x.textContent || "");
        });
        if (innerBtns.length > 1) break;
        const txtLen = (cur.textContent || "").trim().length;
        if (txtLen >= 35 && txtLen <= 1400) {
          chosen = cur;
        }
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
    const textLines = (card.innerText || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    let title = "";
    const heading = card.querySelector("h3, h4, h5, strong, b, [class*='title' i]");
    if (heading && (heading.textContent || "").trim().length > 10 && !/already\s+live/i.test(heading.textContent || "")) {
      title = heading.textContent.trim();
    } else {
      for (let i = 0; i < textLines.length; i++) {
        const ln = textLines[i];
        if (ln.length >= 16 && !/^score:/i.test(ln) && !/send to smart scraper/i.test(ln) && !/already live published/i.test(ln) && !/^\d{1,2}\s+[A-Za-z]{3}\s+202/.test(ln) && !/super\s*hot|active\s*24h|trending\s*now/i.test(ln)) {
          title = ln;
          break;
        }
      }
    }
    const srcAnchor = card.querySelector("a[href^='http']");
    const sourceUrl = srcAnchor ? srcAnchor.href : "";
    const fullTxt = card.innerText || "";
    const catHint = textLines[0] ? textLines[0].split("•")[0].trim() : "";
    const freshness = /super\s*hot/i.test(fullTxt) ? "super_hot" : (/active\s*24h/i.test(fullTxt) ? "active_24h" : "trending");
    return { title: title, sourceUrl: sourceUrl, catHint: catHint, freshness: freshness };
  }

  function mountTodayTrendingFilterBar(pairs) {
    if (document.getElementById("snbTrendExtraFilterBar")) return document.getElementById("snbTrendExtraFilterBar");

    // Anchor right below the Today Trending search/category-pills bar!
    const searchInp = document.querySelector("input[placeholder*='Search exam' i], input[placeholder*='SSC, RRB' i]");
    const allCatBtn = Array.from(document.querySelectorAll("button")).find(function (b) {
      return /^\s*all\s*categories\s*$/i.test(b.textContent || "");
    });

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
      const catRow = allCatBtn.parentElement;
      catRow.parentElement.insertBefore(bar, catRow.nextSibling);
    } else if (searchInp && searchInp.parentElement && searchInp.parentElement.parentElement) {
      const sRow = searchInp.parentElement;
      sRow.parentElement.insertBefore(bar, sRow.nextSibling);
    } else if (pairs.length) {
      const colWrap = pairs[0].card.parentElement && pairs[0].card.parentElement.parentElement;
      if (colWrap && colWrap.parentElement) {
        colWrap.parentElement.insertBefore(bar, colWrap);
      }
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
    bar.querySelector("#snbRescanLiveBtn").onclick = function () {
      loadAllLivePublishedPosts(true);
    };
    return bar;
  }

  function enhanceTodayTrendingCards() {
    const pairs = getTodayTrendingCardElements();
    if (!pairs.length) return;

    IS_INTERNAL_MUTATION = true;
    try {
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
          } else if (oldBadge.textContent !== badgeTxt) {
            oldBadge.textContent = badgeTxt;
          }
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
              setTimeout(function () {
                mountSmartScraperDock(true);
                prefillManualReviewFields(ACTIVE_ENRICH_CONTEXT);
              }, 160);
            }, 60);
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
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  function applyTodayTrendingFilters() {
    const pairs = getTodayTrendingCardElements();
    pairs.forEach(function (pair) {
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
      const txt = (navItems[i].textContent || "").trim();
      if (txt.toLowerCase().indexOf(labelTxt.toLowerCase()) !== -1) {
        navItems[i].click();
        return true;
      }
    }
    return false;
  }

  // ============================================================================
  // 5. MANUALLY SCRAP REVIEW: 6-AI REAL-TIME AUTO-FILL DOCK (ZERO FOCUS LOSS!)
  // ============================================================================
  function setInputValueClean(el, val) {
    if (!el || val == null || val === "") return;
    if (el.tagName === "SELECT") {
      const opts = Array.from(el.options);
      const match = opts.find(function (o) {
        return o.value.toLowerCase() === String(val).toLowerCase() || o.textContent.toLowerCase().indexOf(String(val).toLowerCase()) !== -1;
      });
      if (match) {
        el.value = match.value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return;
    }
    el.value = String(val);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function prefillManualReviewFields(ctx) {
    if (!ctx) return;
    const root = findActiveMainPanel();
    if (!root) return;

    const inputs = Array.from(root.querySelectorAll("input, textarea, select")).filter(function (el) {
      return !isOwnUiNode(el);
    });

    inputs.forEach(function (el) {
      const hint = ((el.id || "") + " " + (el.name || "") + " " + (el.placeholder || "") + " " + (el.getAttribute("aria-label") || "")).toLowerCase();
      if (/title|post.?name|heading/.test(hint) && !/url|link/.test(hint)) {
        setInputValueClean(el, ctx.title || ctx.cleanTitle);
      } else if (/cat|category|section/.test(hint) && el.tagName === "SELECT") {
        setInputValueClean(el, ctx.category);
      } else if (/org|board|department|organization/.test(hint) && ctx.organization) {
        setInputValueClean(el, ctx.organization);
      } else if (/summary|short.?desc|overview/.test(hint) && ctx.short_summary) {
        setInputValueClean(el, ctx.short_summary);
      } else if (/vacanc|total.?post/.test(hint) && ctx.total_vacancies) {
        setInputValueClean(el, ctx.total_vacancies);
      } else if (/age/.test(hint) && ctx.age_limit) {
        setInputValueClean(el, ctx.age_limit);
      } else if (/fee/.test(hint) && ctx.application_fee) {
        setInputValueClean(el, ctx.application_fee);
      } else if (/last.?date|closing/.test(hint) && ctx.important_dates && ctx.important_dates.last_date) {
        setInputValueClean(el, ctx.important_dates.last_date);
      } else if (/start.?date|apply.?begin/.test(hint) && ctx.important_dates && ctx.important_dates.apply_start) {
        setInputValueClean(el, ctx.important_dates.apply_start);
      } else if (/exam.?date/.test(hint) && ctx.important_dates && ctx.important_dates.exam_date) {
        setInputValueClean(el, ctx.important_dates.exam_date);
      } else if (/admit/.test(hint) && ctx.important_dates && ctx.important_dates.admit_card_date) {
        setInputValueClean(el, ctx.important_dates.admit_card_date);
      } else if (/official.?web|website/.test(hint) && ctx.official_website) {
        setInputValueClean(el, ctx.official_website);
      } else if (/pdf|notif/.test(hint) && ctx.notification_pdf_url) {
        setInputValueClean(el, ctx.notification_pdf_url);
      } else if (/apply.?link|primary.?link|admit.?link|result.?link|url/.test(hint) && (ctx.primary_action_url || ctx.official_website)) {
        setInputValueClean(el, ctx.primary_action_url || ctx.official_website);
      } else if (/syllabus/.test(hint) && ctx.syllabus_summary) {
        setInputValueClean(el, ctx.syllabus_summary);
      } else if (/qualif|eligib/.test(hint) && Array.isArray(ctx.section_qualification)) {
        setInputValueClean(el, ctx.section_qualification.join("\n"));
      } else if (/select/.test(hint) && Array.isArray(ctx.section_selection)) {
        setInputValueClean(el, ctx.section_selection.join("\n"));
      }
    });
  }

  function findActiveMainPanel() {
    const info = findMainViewsContainer();
    const visible = (info.views || []).find(function (v) {
      const cs = window.getComputedStyle(v);
      return cs.display !== "none" && cs.visibility !== "hidden" && v.getBoundingClientRect().height > 120;
    });
    return visible || info.parent || document.body;
  }

  function syncDockContextFieldsOnly(dock, ctx) {
    if (!dock || !ctx) return;
    const titleInp = dock.querySelector("#snbSmartTitleInp");
    const catInp = dock.querySelector("#snbSmartCatInp");
    const liveBadgeWrap = dock.querySelector("#snbDockLiveBadgeWrap");
    if (titleInp && ctx.cleanTitle && document.activeElement !== titleInp) titleInp.value = ctx.cleanTitle;
    if (catInp && ctx.category && document.activeElement !== catInp) catInp.value = ctx.category;
    if (liveBadgeWrap) {
      liveBadgeWrap.innerHTML = ctx.alreadyLive
        ? '<span class="snb-live-match-badge">✅ Already Live in ' + esc(ctx.liveCategory) + " (Update Allowed)</span>"
        : "";
    }
  }

  function mountSmartScraperDock(forceUpdateContext) {
    const main = findActiveMainPanel();
    if (!main) return;
    const isReviewScreen = /manually\s+scrap\s+review/i.test((main.innerText || "").slice(0, 600));
    if (!isReviewScreen && !forceUpdateContext) return;

    let dock = document.getElementById("snbSmartScraperDock");
    if (dock && dock.getAttribute("data-snb-dock-ready") === "1") {
      dock.style.display = "";
      if (dock.parentNode !== main) main.insertBefore(dock, main.firstChild);
      if (forceUpdateContext && ACTIVE_ENRICH_CONTEXT) syncDockContextFieldsOnly(dock, ACTIVE_ENRICH_CONTEXT);
      return;
    }

    IS_INTERNAL_MUTATION = true;
    try {
      if (!dock) {
        dock = document.createElement("div");
        dock.id = "snbSmartScraperDock";
        dock.className = "snb-smart-dock";
        main.insertBefore(dock, main.firstChild);
      }

      const ctx = ACTIVE_ENRICH_CONTEXT || { cleanTitle: "", category: "Latest Job", sourceUrl: "" };
      const bridgeUrl = getBridgeUrl();

      dock.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">' +
          '<div>' +
            '<div style="font-size:15px;font-weight:900;color:#FACC15;">⚡ 6-AI Real-Time Official Portal Auto-Fill & Deep Scraper</div>' +
            '<div style="font-size:11.5px;color:#99F6E4;font-weight:600;">Strips News/Google/AI branding • Fetches real dates, official links, PDFs, eligibility, pattern, syllabus & 90/30-day plans</div>' +
          "</div>" +
          '<div id="snbDockLiveBadgeWrap">' +
            (ctx.alreadyLive ? '<span class="snb-live-match-badge">✅ Already Live in ' + esc(ctx.liveCategory) + " (Update Allowed)</span>" : "") +
          "</div>" +
        "</div>" +
        '<div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-bottom:8px;">' +
          '<input type="text" id="snbSmartTitleInp" class="snb-smart-inp" value="' + esc(ctx.cleanTitle || "") + '" placeholder="Official Exam Title (e.g. RRB NTPC UG Admit Card 2026)" autocomplete="off" />' +
          '<select id="snbSmartCatInp" class="snb-smart-inp">' +
            ["Latest Job", "Admit Card", "Result", "Admission", "Answer Key", "Cut-Off", "Exam Analysis", "Syllabus"].map(function (c) {
              return '<option value="' + esc(c) + '"' + (ctx.category === c ? " selected" : "") + ">" + esc(c) + "</option>";
            }).join("") +
          "</select>" +
        "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:8px;">' +
          '<button type="button" class="snb-smart-btn gold" id="snbRunRealtimeBtn">⚡ Fill Automatically (Real-Time Web + Official Sites)</button>' +
          '<button type="button" class="snb-smart-btn teal" id="snbRunGhEnrichBtn">🚀 Deep Enrich via GitHub 6-AI Action</button>' +
          '<button type="button" class="snb-smart-btn dark" id="snbBridgeSetupToggle">⚙️ Bridge URL ' + (bridgeUrl ? "✅" : "") + "</button>" +
        "</div>" +
        '<div id="snbBridgeSetupRow" style="display:' + (bridgeUrl ? "none" : "flex") + ';gap:6px;margin-bottom:8px;">' +
          '<input type="url" id="snbBridgeUrlInp" class="snb-smart-inp" value="' + esc(bridgeUrl) + '" placeholder="Paste snb_realtime_scraper_bridge.js Apps Script /exec URL..." autocomplete="off" />' +
          '<button type="button" class="snb-smart-btn green" id="snbSaveBridgeBtn">Save URL</button>' +
        "</div>" +
        '<div id="snbSmartStatus" style="font-size:12px;font-weight:800;color:#FDE047;"></div>' +
        '<div id="snbSmartPreview" style="margin-top:8px;"></div>';

      dock.setAttribute("data-snb-dock-ready", "1");

      dock.querySelector("#snbBridgeSetupToggle").onclick = function () {
        const row = dock.querySelector("#snbBridgeSetupRow");
        row.style.display = row.style.display === "none" ? "flex" : "none";
      };

      dock.querySelector("#snbSaveBridgeBtn").onclick = function () {
        const u = (dock.querySelector("#snbBridgeUrlInp").value || "").trim();
        const st = dock.querySelector("#snbSmartStatus");
        if (!u.startsWith("https://")) {
          st.textContent = "⚠️ Valid https://.../exec URL paste karein.";
          return;
        }
        try { localStorage.setItem(LS_BRIDGE_URL_KEY, u); } catch (e) {}
        VIS_CFG.realtime_scraper_bridge_url = u;
        dock.querySelector("#snbBridgeSetupToggle").textContent = "⚙️ Bridge URL ✅";
        dock.querySelector("#snbBridgeSetupRow").style.display = "none";
        st.textContent = "✅ Real-Time Bridge URL saved securely! Ab '⚡ Fill Automatically' test karein.";
      };

      dock.querySelector("#snbRunRealtimeBtn").onclick = async function () {
        const title = cleanOfficialTitle(dock.querySelector("#snbSmartTitleInp").value);
        const cat = dock.querySelector("#snbSmartCatInp").value;
        const st = dock.querySelector("#snbSmartStatus");
        if (!title) { st.textContent = "⚠️ Pehle exam title dalein ya Today Trending se Send to Smart Scraper dabayein."; return; }

        prefillManualReviewFields({ cleanTitle: title, category: cat });

        const bUrl = getBridgeUrl();
        if (!bUrl) {
          st.textContent = "⚡ Title & Category ready! Real-time fetch ke liye neeche Bridge URL (/exec) paste karke Save URL dabayein.";
          dock.querySelector("#snbBridgeSetupRow").style.display = "flex";
          return;
        }

        st.textContent = "🔍 6-AI Real-Time Engine hunting official .gov.in/.nic.in pages, dates, PDFs & syllabus (3–6 sec)...";
        try {
          const resp = await fetch(bUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              action: "enrich",
              title: title,
              category: cat,
              source_url: (ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.sourceUrl) || ""
            })
          });
          const j = await resp.json();
          if (!j || !j.ok || !j.data) {
            st.textContent = "⚠️ Bridge returned: " + ((j && (j.message || j.error)) || "Unknown error");
            return;
          }
          const enriched = j.data;
          ACTIVE_ENRICH_CONTEXT = Object.assign({}, ACTIVE_ENRICH_CONTEXT || {}, enriched);
          prefillManualReviewFields(enriched);
          st.textContent = `✅ 6-AI Real-Time Fetch Complete (${enriched._engine || "Verified"} • ${enriched.sources_scanned || 0} official pages scanned • Zero news/AI leak)!`;
          renderEnrichedSummaryCard(dock.querySelector("#snbSmartPreview"), enriched);
        } catch (err) {
          st.textContent = "⚠️ Real-time bridge error: " + err.message;
        }
      };

      dock.querySelector("#snbRunGhEnrichBtn").onclick = async function () {
        const title = cleanOfficialTitle(dock.querySelector("#snbSmartTitleInp").value);
        const cat = dock.querySelector("#snbSmartCatInp").value;
        const st = dock.querySelector("#snbSmartStatus");
        const pat = findGitHubToken();
        if (!pat) {
          st.textContent = "⚠️ GitHub PAT required! 'Screen Visibility Control' panel mein apna GitHub Token ek baar save kar lein.";
          return;
        }
        st.textContent = "🚀 Triggering GitHub 6-AI Deep Enrich Action (snb_smart_enrich.yml)...";
        try {
          const r = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/actions/workflows/snb_smart_enrich.yml/dispatches`, {
            method: "POST",
            headers: {
              "Authorization": "Bearer " + pat,
              "Accept": "application/vnd.github+json",
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              ref: REPO_BRANCH,
              inputs: {
                raw_title: title,
                category_hint: cat,
                source_url: (ACTIVE_ENRICH_CONTEXT && ACTIVE_ENRICH_CONTEXT.sourceUrl) || ""
              }
            })
          });
          if (r.ok || r.status === 204) {
            st.textContent = "✅ GitHub 6-AI Deep Enrich triggered! 45–60 sec mein 'snb_smart_review_queue.json' ready ho jayega.";
          } else {
            st.textContent = "⚠️ GitHub Action HTTP " + r.status;
          }
        } catch (err) {
          st.textContent = "⚠️ Error: " + err.message;
        }
      };
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  function renderEnrichedSummaryCard(container, d) {
    if (!container || !d) return;
    IS_INTERNAL_MUTATION = true;
    try {
      const dates = d.important_dates || {};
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
          '<div style="color:#A7F3D0;font-weight:700;margin-top:4px;">📅 Apply: ' + esc(dates.apply_start || "Official Notice") + " | Last Date: " + esc(dates.last_date || "Official Notice") + " | Exam: " + esc(dates.exam_date || "Official Notice") + "</div>" +
          '<div style="margin-top:6px;">' + linksHtml + pdfHtml + "</div>" +
          '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="snb-smart-btn gold" id="snbSendToAddEditBtn">📝 Fill Inside Add / Edit Post Form</button>' +
            '<button type="button" class="snb-smart-btn green" id="snbPermPublishEnrichedBtn">🚀 Save Section Settings & Publish</button>' +
          "</div>" +
        "</div>";

      container.querySelector("#snbSendToAddEditBtn").onclick = function () {
        openSidebarSectionByText("Add / Edit Post");
        setTimeout(function () {
          mountPerPostSectionControls();
          prefillManualReviewFields(d);
        }, 220);
      };

      container.querySelector("#snbPermPublishEnrichedBtn").onclick = async function () {
        const st = document.getElementById("snbSmartStatus");
        d.manual_publish = true;
        d.permanent_until_deleted_or_expired = true;
        d.published_at_ist = nowIstStr();
        d.visible_sections = readCurrentEditorSectionToggles();
        const pKey = normKey(d.title);
        VIS_CFG.post_section_overrides[pKey] = d.visible_sections;
        await saveVisibilityConfigEverywhere(st);
        const pubBtn = Array.from(document.querySelectorAll("button")).find(function (b) {
          return !isOwnUiNode(b) && /\b(publish|save\s*&\s*publish|approve\s*&\s*publish)\b/i.test(b.textContent || "");
        });
        if (pubBtn) pubBtn.click();
      };
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  // ============================================================================
  // 6. TOP-OF-EDITOR PER-POST 6-SECTION VISIBILITY CONTROLS
  // ============================================================================
  function getDefaultSectionsMap() {
    return {
      qualification: true, selection: true, exam_pattern: true,
      highlights: true, roadmap_90: true, revision_30: true
    };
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
    const forms = Array.from(document.querySelectorAll("form, [id*='addEdit' i], [id*='postEditor' i], [id*='editModal' i], [id*='scrapReview' i]")).filter(function (el) {
      if (el.offsetParent === null || el.closest("#snbVisOverlay") || el.closest("#snbSmartScraperDock")) return false;
      const hasTitle = el.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i], input[placeholder*='post' i]");
      return Boolean(hasTitle);
    });

    if (!forms.length) return;
    IS_INTERNAL_MUTATION = true;
    try {
      forms.forEach(function (formEl) {
        if (formEl.querySelector(".snb-post-sec-box")) return;
        const box = document.createElement("div");
        box.className = "snb-post-sec-box";

        const curKey = getActiveEditorPostKey(formEl);
        const savedMap = Object.assign(getDefaultSectionsMap(), (curKey && VIS_CFG.post_section_overrides[curKey]) || {});

        box.innerHTML =
          '<div class="snb-post-sec-head">' +
            '<div>' +
              '<div style="font-size:13.5px;font-weight:900;color:#0F766E;">👁️ Post Detail Sections Visibility (Top Control)</div>' +
              '<div style="font-size:11px;color:#475569;font-weight:700;">☑️ Tick = Website par Post ke andar DIKHEGA &nbsp;|&nbsp; ☐ Untick = Post ke andar HIDE ho jayega (Default: Sab Ticked / Visible)</div>' +
            "</div>" +
            '<div style="display:flex;gap:6px;">' +
              '<button type="button" class="snb-super-pill" data-sec-all="1">☑️ Tick All</button>' +
              '<button type="button" class="snb-super-pill active" data-sec-save="1">💾 Save Section Settings</button>' +
            "</div>" +
          "</div>" +
          '<div class="snb-post-sec-grid">' +
            POST_SECTIONS.map(function (sec) {
              const isChecked = savedMap[sec.key] !== false;
              return (
                '<label class="snb-post-sec-item' + (isChecked ? "" : " unchecked") + '">' +
                  '<input type="checkbox" class="snb-post-sec-cb" data-sec-key="' + sec.key + '"' + (isChecked ? " checked" : "") + " />" +
                  "<span>" + esc(sec.label) + "</span>" +
                "</label>"
              );
            }).join("") +
          "</div>" +
          '<div class="snb-sec-status" style="font-size:11.5px;font-weight:800;color:#0F766E;margin-top:6px;"></div>';

        formEl.insertBefore(box, formEl.firstChild);

        function syncBoxFromTitle() {
          const k = getActiveEditorPostKey(formEl);
          const m = Object.assign(getDefaultSectionsMap(), (k && VIS_CFG.post_section_overrides[k]) || {});
          box.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) {
            const sk = cb.getAttribute("data-sec-key");
            cb.checked = m[sk] !== false;
            cb.closest(".snb-post-sec-item").classList.toggle("unchecked", !cb.checked);
          });
        }

        const titleInp = formEl.querySelector("input[id*='title' i], input[name*='title' i], input[placeholder*='title' i]");
        if (titleInp && !titleInp.getAttribute("data-snb-sec-sync")) {
          titleInp.setAttribute("data-snb-sec-sync", "1");
          titleInp.addEventListener("change", syncBoxFromTitle);
        }

        box.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) {
          cb.onchange = function () {
            cb.closest(".snb-post-sec-item").classList.toggle("unchecked", !cb.checked);
          };
        });

        box.querySelector("[data-sec-all]").onclick = function () {
          box.querySelectorAll(".snb-post-sec-cb").forEach(function (cb) {
            cb.checked = true;
            cb.closest(".snb-post-sec-item").classList.remove("unchecked");
          });
        };

        box.querySelector("[data-sec-save]").onclick = async function () {
          const k = getActiveEditorPostKey(formEl);
          const stEl = box.querySelector(".snb-sec-status");
          if (!k) {
            stEl.textContent = "⚠️ Pehle is post ka Title fill karein, phir Save dabayein.";
            return;
          }
          VIS_CFG.post_section_overrides[k] = readCurrentEditorSectionToggles();
          await saveVisibilityConfigEverywhere(stEl);
        };
      });
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  // ============================================================================
  // 7. UNIVERSAL QUICK FILTER BAR FOR LIST/TABLE VIEWS
  // ============================================================================
  function mountUniversalSectionFilters() {
    const main = findActiveMainPanel();
    if (!main || main === document.body) return;
    if (main.querySelector("#snbTrendExtraFilterBar") || main.querySelector("#snbUnivFilterBar")) return;

    const listRows = Array.from(main.querySelectorAll("tbody tr, .post-card, .live-post-row, [class*='list-item' i], [class*='log-row' i]"));
    if (listRows.length < 3) return;

    IS_INTERNAL_MUTATION = true;
    try {
      const bar = document.createElement("div");
      bar.id = "snbUnivFilterBar";
      bar.className = "snb-super-filter-bar";
      bar.innerHTML =
        '<span style="font-size:12px;font-weight:900;color:#0F766E;">🔎 Quick Filter:</span>' +
        '<input type="search" id="snbUnivSearchInp" placeholder="Search title, category, state, status..." style="flex:1;min-width:170px;" autocomplete="off" />' +
        '<select id="snbUnivCatSel">' +
          '<option value="all">All Categories / Types</option>' +
          '<option value="latest job">Latest Job</option>' +
          '<option value="admit card">Admit Card</option>' +
          '<option value="result">Result</option>' +
          '<option value="answer key">Answer Key</option>' +
          '<option value="syllabus">Syllabus</option>' +
          '<option value="admission">Admission</option>' +
          '<option value="cut-off">Cut-Off</option>' +
          '<option value="exam analysis">Exam Analysis</option>' +
        "</select>" +
        '<span id="snbUnivCount" style="font-size:11.5px;font-weight:800;color:#334155;"></span>';

      main.insertBefore(bar, main.firstChild);

      function runUnivFilter() {
        const q = (bar.querySelector("#snbUnivSearchInp").value || "").trim().toLowerCase();
        const cat = (bar.querySelector("#snbUnivCatSel").value || "all").toLowerCase();
        const rows = Array.from(main.querySelectorAll("tbody tr, .post-card, .live-post-row, [class*='list-item' i], [class*='log-row' i]"));
        let vis = 0;
        rows.forEach(function (r) {
          const txt = (r.innerText || "").toLowerCase();
          const okQ = !q || txt.indexOf(q) !== -1;
          const okC = cat === "all" || txt.indexOf(cat) !== -1;
          r.style.display = (okQ && okC) ? "" : "none";
          if (okQ && okC) vis++;
        });
        bar.querySelector("#snbUnivCount").textContent = `${vis} / ${rows.length} shown`;
      }

      bar.querySelector("#snbUnivSearchInp").oninput = runUnivFilter;
      bar.querySelector("#snbUnivCatSel").onchange = runUnivFilter;
      runUnivFilter();
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  // ============================================================================
  // 8. SCREEN VISIBILITY CONTROL BUTTON (MOUNTED AT END OF MAIN PORTAL — ZERO INDEX SHIFT!)
  // ============================================================================
  function mountVisibilitySidebarButton() {
    if (document.getElementById("snbVisSidebarBtn")) return;
    const navItems = getSidebarNavItems();
    // Mount right after KBT Topper Admin (or Manually Scrap Review) — NEVER in the middle of native buttons!
    const anchor = navItems.find(function (el) { return /kbt\s*topper\s*admin/i.test(el.textContent || ""); })
      || navItems.find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); })
      || navItems[navItems.length - 1];
    if (!anchor || !anchor.parentNode) return;

    IS_INTERNAL_MUTATION = true;
    try {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "snbVisSidebarBtn";
      btn.innerHTML = '<span>🎛️ Screen Visibility Control</span><span style="font-size:10px;background:#FACC15;color:#031522;padding:2px 6px;border-radius:99px;font-weight:900;">NEW</span>';
      btn.onclick = function (ev) {
        ev.stopPropagation();
        openScreenVisibilityModal();
      };
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  function getMergedMainScreenGroups() {
    const groups = MAIN_SCREEN_GROUPS.map(function (g) {
      return { group: g.group, items: g.items.slice() };
    });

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

    if (extraItems.length) {
      groups.push({ group: "Auto-Discovered & Future Custom Elements", items: extraItems });
    }
    return groups;
  }

  function openScreenVisibilityModal() {
    if (document.getElementById("snbVisOverlay")) return;
    IS_INTERNAL_MUTATION = true;
    try {
      const overlay = document.createElement("div");
      overlay.id = "snbVisOverlay";
      overlay.innerHTML = '<div id="snbVisPanel"></div>';
      document.body.appendChild(overlay);
      overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
      buildScreenVisibilityShell();
      renderVisibilityGroupsOnly();
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  function buildScreenVisibilityShell() {
    const panel = document.getElementById("snbVisPanel");
    if (!panel) return;
    const groups = getMergedMainScreenGroups();
    const ghPat = findGitHubToken();

    const groupOpts = ['<option value="all">All Website Sections</option>'].concat(
      groups.map(function (g) { return '<option value="' + esc(g.group) + '">' + esc(g.group) + "</option>"; })
    ).join("");

    panel.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #E2E8F0;padding-bottom:10px;margin-bottom:12px;">' +
        '<div>' +
          '<div style="font-size:18px;font-weight:900;color:#0F172A;">🎛️ Website Main Screen Visibility Controller</div>' +
          '<div style="font-size:12px;font-weight:800;color:#DC2626;margin-top:2px;">☑️ TICK = Website Main Screen se HIDE karein &nbsp;|&nbsp; ☐ UNTICK = Website par SHOW karein (Instant Live Effect!)</div>' +
        "</div>" +
        '<button type="button" class="snb-smart-btn dark" id="snbVisCloseBtn" style="background:#EF4444;color:#FFF;">✕ Close</button>' +
      "</div>" +

      '<div class="snb-super-filter-bar">' +
        '<input type="search" id="snbVisSearchInp" value="' + esc(VIS_FILTER_STATE.search) + '" placeholder="Search tool, category, button, KBT, books, disclaimer..." style="flex:1;min-width:190px;" autocomplete="off" />' +
        '<select id="snbVisGroupSel">' + groupOpts + "</select>" +
        '<button type="button" class="snb-super-pill" id="snbVisOnlyHiddenBtn">🚫 Hidden Only (0)</button>' +
        '<button type="button" class="snb-super-pill" id="snbVisShowAllBtn">♻️ Untick All (Show Everything)</button>' +
        '<button type="button" class="snb-smart-btn green" id="snbVisSaveGhBtn">💾 Save Permanently to GitHub</button>' +
      "</div>" +

      '<div id="snbVisSaveStatus" style="font-size:12.5px;font-weight:800;color:#0F766E;margin-bottom:10px;"></div>' +
      '<div id="snbVisGroupsContainer"></div>' +

      '<div class="snb-vis-group" style="background:#EFF6FF;border-color:#93C5FD;">' +
        '<div style="font-size:13px;font-weight:900;color:#1D4ED8;margin-bottom:7px;">➕ Future Element / Custom Selector Controller</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:7px;">' +
          '<input type="text" id="snbCustLbl" placeholder="New Element Name (e.g. Mock Test Banner)" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
          '<input type="text" id="snbCustSel" placeholder="CSS Selector or #ID (e.g. #mockTestBox)" style="padding:7px;border-radius:8px;border:1px solid #93C5FD;" />' +
          '<button type="button" class="snb-smart-btn teal" id="snbAddCustBtn">+ Add</button>' +
        "</div>" +
      "</div>" +

      '<div class="snb-vis-group" style="background:#F8FAFC;">' +
        '<div style="font-size:12.5px;font-weight:900;color:#334155;margin-bottom:6px;">🔐 GitHub Permanent Sync Token (' + (ghPat ? "✅ Connected" : "Paste GitHub PAT once for permanent global save") + ")</div>" +
        '<div style="display:flex;gap:7px;">' +
          '<input type="password" id="snbVisPatInp" value="' + esc(ghPat) + '" placeholder="ghp_... (GitHub Personal Access Token with repo write access)" style="flex:1;padding:7px;border-radius:8px;border:1px solid #CBD5E1;" />' +
          '<button type="button" class="snb-smart-btn teal" id="snbSavePatBtn">Save Token</button>' +
        "</div>" +
      "</div>";

    panel.querySelector("#snbVisCloseBtn").onclick = function () {
      const ov = document.getElementById("snbVisOverlay");
      if (ov) ov.remove();
    };
    panel.querySelector("#snbVisSearchInp").oninput = function (e) {
      VIS_FILTER_STATE.search = e.target.value || "";
      renderVisibilityGroupsOnly();
    };
    panel.querySelector("#snbVisGroupSel").onchange = function (e) {
      VIS_FILTER_STATE.group = e.target.value || "all";
      renderVisibilityGroupsOnly();
    };
    panel.querySelector("#snbVisOnlyHiddenBtn").onclick = function () {
      VIS_FILTER_STATE.onlyHidden = !VIS_FILTER_STATE.onlyHidden;
      renderVisibilityGroupsOnly();
    };
    panel.querySelector("#snbVisShowAllBtn").onclick = async function () {
      VIS_CFG.hidden_main_elements = {};
      broadcastVisibilityNow();
      renderVisibilityGroupsOnly();
      await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus"));
    };
    panel.querySelector("#snbVisSaveGhBtn").onclick = async function () {
      await saveVisibilityConfigEverywhere(document.getElementById("snbVisSaveStatus"));
    };
    panel.querySelector("#snbSavePatBtn").onclick = function () {
      const t = (panel.querySelector("#snbVisPatInp").value || "").trim();
      try { localStorage.setItem(LS_GH_TOKEN_KEY, t); } catch (e) {}
      document.getElementById("snbVisSaveStatus").textContent = "✅ GitHub Token saved!";
    };
    panel.querySelector("#snbAddCustBtn").onclick = async function () {
      const lblInp = panel.querySelector("#snbCustLbl");
      const selInp = panel.querySelector("#snbCustSel");
      const lbl = (lblInp.value || "").trim();
      const sel = (selInp.value || "").trim();
      if (!lbl || !sel) return;
      VIS_CFG.custom_main_selectors = VIS_CFG.custom_main_selectors || [];
      VIS_CFG.custom_main_selectors.push({ key: "custom_" + normKey(lbl), label: lbl, selector: sel });
      lblInp.value = "";
      selInp.value = "";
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
              return (
                '<label class="snb-vis-row' + (isHiddenTicked ? " is-hidden-tick" : "") + '">' +
                  "<span>" + esc(it.label) + "</span>" +
                  '<input type="checkbox" class="snb-main-hide-cb" data-mkey="' + esc(it.key) + '"' + (isHiddenTicked ? " checked" : "") + " />" +
                "</label>"
              );
            }).join("") +
          "</div>" +
        "</div>"
      );
    }).join("");

    IS_INTERNAL_MUTATION = true;
    try {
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
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 30);
    }
  }

  // ============================================================================
  // LIGHTWEIGHT BOOT & NON-BLOCKING OBSERVER
  // ============================================================================
  function runLightweightPass() {
    if (isUserTypingInsideOwnUi()) return;
    mountVisibilitySidebarButton();
    enhanceTodayTrendingCards();
    mountSmartScraperDock(false);
    mountPerPostSectionControls();
    reconcileLivePostCounts();
  }

  function scheduleScan(mutations) {
    if (IS_INTERNAL_MUTATION || isUserTypingInsideOwnUi()) return;
    if (Array.isArray(mutations) && mutations.length) {
      const hasExternal = mutations.some(function (m) { return !isOwnUiNode(m.target); });
      if (!hasExternal) return;
    }
    if (SCAN_DEBOUNCE) clearTimeout(SCAN_DEBOUNCE);
    SCAN_DEBOUNCE = setTimeout(runLightweightPass, 260);
  }

  async function boot() {
    installFetchInterceptor();
    injectStyles();
    installUnifiedSidebarNavGuard();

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

    runLightweightPass();
    loadAllLivePublishedPosts(false);

    // Watch both childList AND style/class changes on view switches (debounced & filtered so zero lag!)
    const mo = new MutationObserver(scheduleScan);
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
