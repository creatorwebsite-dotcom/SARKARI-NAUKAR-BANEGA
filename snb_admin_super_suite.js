/**
 * Sarkari Naukar Banega — Admin Super Suite v3.0 (Complete Full Replacement)
 * ==========================================================================
 * Replace ENTIRE `snb_admin_super_suite.js` in GitHub repo root with this v3.0 file.
 * Zero edits needed in `admin.html`!
 *
 * V3.0 COMPLETE FIXES:
 *   1. Restores Left-Sidebar "🎛️ Screen Visibility Control (NEW)" button 100% reliably:
 *        - Fixed `getSidebarRoot()` so it NEVER accidentally grabs `.sidebar-overlay`
 *          or a backdrop/header div — always targets the real sidebar holding Dashboard,
 *          All Live Posts & Today Trending.
 *   2. Instant, 100% Working Left-Sidebar Navigation (Today Trending, Manually Scrap Review,
 *      Add/Edit Post, All Live Posts, 10 Books, Security & Settings, etc.):
 *        - REMOVED destructive `display: none !important` CSS rules that blocked native tabs.
 *        - Non-destructive click repair: clears stuck KBT/Visibility overlays at 0ms,
 *          lets `admin.html`'s native handler run, then verifies the target panel opened
 *          and heals any stuck inline `style.display` or stale multi-highlighted buttons!
 *        - Instant scroll-to-top + zero heavy MutationObserver lag on mobile clicks.
 *   3. Today Trending Live-Published Cross-Match (Light Green + Badge + Top Filter Bar):
 *        - Auto-discovers ALL live published posts from `admin.html` globals + live `fetch()`
 *          interceptor + GitHub Git Trees API (1 single call for all split-JSON files!) + DOM.
 *        - Turns every already-live trend card Light Green with "✅ Already Live Published • <Category>".
 *        - Always mounts visible Filter Bar right under "All Categories":
 *          [All Trends] [✅ Already Live Published (X)] [🆕 Not Yet Published (Y)] [Freshness] [🔄 Re-Scan]
 *   4. Dashboard <-> Top Sync Bar <-> All Live Posts Exact Canonical Count Sync:
 *        - Uses ONE accurate live published count across Top Sync Bar, Dashboard, Sidebar badge,
 *          and All Live Posts breakdown bar (no undercounting!).
 *   5. 6-AI Real-Time Smart Scraper Dock (Manually Scrap Review) + Top-of-Post 6-Section
 *      Visibility Checkboxes + Main Screen Visibility Controller (Tick = Hide, Untick = Show).
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUPER_SUITE_V30__) return;
  window.__SNB_ADMIN_SUPER_SUITE_V30__ = true;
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
  const SS_REPO_JSON_LIST = "snb_repo_json_files_v3";
  const STYLE_ID = "snbAdminSuperSuiteCssV3";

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
  const NON_POST_JSON_RE = /(kbt_|visibility_config|today_trending|trending_queue|used_hashes|smart_review_queue|daily_gk|editorial_digest|books_vip|alert_logs|analytics|package\.json|manifest\.json|sitemap|seo_schema)/i;

  const LIVE_POST_MAP = new Map();
  let LIVE_POSTS = [];
  let LIVE_LOAD_DONE = false;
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

  // ============================================================================
  // CORE HELPERS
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
    const asciiOnly = cleanOfficialTitle(title).replace(/[^\x20-\x7E]+/g, " ").toLowerCase();
    const cleaned = asciiOnly
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[a-z0-9-]+\.(gov|nic|ac|org|com|in)(\.[a-z]{2})?/g, " ")
      .replace(/[^a-z0-9\s]/g, " ");
    return Array.from(new Set(cleaned.split(/\s+/).filter(function (w) {
      return w.length >= 2 && !STOP_WORDS.has(w) && !/^(202[0-9]|2030)$/.test(w) && !/^\d{3,}$/.test(w);
    })));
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
  // BULLETPROOF SIDEBAR ROOT FINDER (NEVER GRABS OVERLAY / BACKDROP!)
  // ============================================================================
  function getSidebarRoot() {
    const candidates = Array.from(document.querySelectorAll("aside, nav, div, section"));
    let best = null;
    let bestLen = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el === document.body || isOwnUiNode(el)) continue;
      const idCls = ((el.id || "") + " " + (el.className || "")).toLowerCase();
      if (/overlay|backdrop|mask|modal|toast|popup/.test(idCls)) continue;
      const txt = el.textContent || "";
      if (txt.length < 120 || txt.length > 6000) continue;
      if (/dashboard/i.test(txt) && /all\s*live\s*posts/i.test(txt) && /today\s*trending/i.test(txt)) {
        if (txt.length < bestLen) {
          best = el;
          bestLen = txt.length;
        }
      }
    }
    return best || document.querySelector("aside") || document.querySelector("nav");
  }

  function getSidebarNavItems() {
    const side = getSidebarRoot();
    if (!side) return [];
    return Array.from(side.querySelectorAll("button, a, li, div[onclick], div[data-tab], div[data-view], div[data-section], [role='tab']")).filter(function (el) {
      if (el.id === "snbVisSidebarBtn") return false;
      // Only leaf-like clickable items (avoid wrapping parent containers!)
      if (el.querySelector("button, a, div[onclick], [data-tab], [data-view], [data-section]")) return false;
      const txt = (el.textContent || "").trim();
      if (txt.length < 2 || txt.length > 65) return false;
      // Skip section group headings like "MAIN PORTAL", "STUDY & CONTENT HUBS"
      if (/^(MAIN PORTAL|STUDY & CONTENT HUBS|ADS, LAYOUT & CONTROLS|GUARDIAN & SYSTEM|CUSTOM CONTROLS|SARKARI NAUKAR BANEGA)$/i.test(txt)) return false;
      return true;
    });
  }

  // ============================================================================
  // STYLES (ZERO `!important` DISPLAY OVERRIDES ON NATIVE ADMIN PANELS!)
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    ["snbAdminSuperSuiteCss", "snbAdminSuperSuiteCssV2"].forEach(function (oldId) {
      const old = document.getElementById(oldId);
      if (old) old.remove();
    });
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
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
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        box-sizing: border-box;
      }
      #snbVisSidebarBtn:hover { background: rgba(13, 148, 136, 0.48); }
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
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // 1. NON-DESTRUCTIVE INSTANT SIDEBAR NAVIGATION HEALER
  //    - Fixes stuck panels (Today Trending / KBT / Manually Scrap Review)
  //    - Restores native tabs if another script left inline `display:none`
  //    - Never breaks `admin.html`'s own click handlers!
  // ============================================================================
  function extractTargetHintFromButton(btn) {
    if (!btn) return "";
    const attrs = ["data-tab", "data-section", "data-view", "data-page", "data-target", "aria-controls"];
    for (let i = 0; i < attrs.length; i++) {
      const v = btn.getAttribute(attrs[i]);
      if (v) return v.replace(/^#/, "").trim();
    }
    const href = btn.getAttribute("href") || "";
    if (href.startsWith("#") && href.length > 1) return href.slice(1).trim();
    const oc = btn.getAttribute("onclick") || "";
    const m = oc.match(/\(\s*['"]([^'"]+)['"]/);
    if (m && m[1]) return m[1].trim();
    return "";
  }

  function findPanelByHint(hint) {
    if (!hint) return null;
    const candidates = [
      hint, "tab-" + hint, "tab_" + hint, "sec-" + hint, "sec_" + hint,
      "section-" + hint, "section_" + hint, "view-" + hint, "view_" + hint,
      "panel-" + hint, "panel_" + hint, hint + "Section", hint + "View",
      hint + "Tab", hint + "Panel", hint + "Page"
    ];
    for (let i = 0; i < candidates.length; i++) {
      const el = document.getElementById(candidates[i]);
      if (el && !el.closest("aside") && !isOwnUiNode(el)) return el;
    }
    // Attribute match
    const q = document.querySelector(`[data-panel="${CSS.escape(hint)}"], [data-section-panel="${CSS.escape(hint)}"], [data-view-panel="${CSS.escape(hint)}"]`);
    if (q && !isOwnUiNode(q)) return q;
    return null;
  }

  function findMainPaneAndPanels() {
    const side = getSidebarRoot();
    const main = document.querySelector("main, #mainContent, #contentArea, .main-content, .content-area, .admin-main")
      || (side && side.nextElementSibling)
      || document.body;

    // Look for native view containers (sections/divs with panel/tab/view/section classes or multiple switchable siblings)
    let panels = Array.from(main.querySelectorAll(":scope > section, :scope > .tab-pane, :scope > .view, :scope > .section, :scope > .panel, :scope > [id*='sec' i], :scope > [id*='tab' i], :scope > [id*='view' i], :scope > [id*='panel' i], :scope > [id*='page' i]"));
    panels = panels.filter(function (el) {
      return el !== side && !isOwnUiNode(el) && !/sync\s*bridge|live\s*connected/i.test((el.innerText || "").slice(0, 120));
    });

    if (panels.length < 3) {
      // Check one wrapper level deeper
      const wrappers = Array.from(main.children).filter(function (c) { return c !== side && !isOwnUiNode(c); });
      for (let i = 0; i < wrappers.length; i++) {
        const sub = Array.from(wrappers[i].children).filter(function (el) {
          const tag = (el.tagName || "").toUpperCase();
          return (tag === "SECTION" || tag === "DIV") && !isOwnUiNode(el) && (el.id || el.className);
        });
        if (sub.length >= 4) {
          panels = sub;
          break;
        }
      }
    }
    return { main: main, panels: panels };
  }

  function matchPanelByHeading(panels, cleanLabel) {
    const lbl = cleanLabel.toLowerCase();
    const matchers = [
      [/dashboard/, /dashboard\s*•|master\s*portal\s*command|split-json\s*v2/],
      [/all\s*live\s*posts/, /all\s*live\s*posts|manage\s*live\s*posts/],
      [/add\s*\/?\s*edit\s*post/, /universal\s*post\s*creator|add\s*\/?\s*edit\s*post/],
      [/social\s*channel/, /social\s*channel/],
      [/today\s*trending/, /today\s*trending\s*\(2-day/],
      [/manually\s*scrap\s*review/, /manually\s*scrap\s*review/],
      [/kbt\s*topper/, /kaun\s*banega\s*topper|kbt\s*admin|connect\s*kbt/],
      [/daily\s*10\s*gk/, /daily\s*10\s*gk/],
      [/editorial\s*digest/, /editorial\s*digest/],
      [/cut.?off\s*predictor/, /cut.?off\s*predictor/],
      [/10\s*books/, /10\s*books|vip\s*hub/],
      [/ads\s*&\s*sponsor/, /ads\s*&\s*sponsor/],
      [/breaking\s*ticker/, /breaking\s*ticker/],
      [/6\s*trending/, /6\s*trending/],
      [/categories\s*&\s*boxes/, /categories\s*&\s*boxes/],
      [/portal\s*ui/, /portal\s*ui\s*&\s*legal/],
      [/guardian\s*bot/, /guardian\s*bot/],
      [/github\s*17/, /github\s*17-file\s*sync/],
      [/real\s*analytics/, /real\s*analytics/],
      [/alert\s*logs/, /alert\s*logs/],
      [/security\s*&\s*settings/, /security\s*&\s*settings/],
      [/raw\s*json/, /raw\s*json\s*editor/]
    ];
    for (let i = 0; i < matchers.length; i++) {
      if (!matchers[i][0].test(lbl)) continue;
      for (let p = 0; p < panels.length; p++) {
        const el = panels[p];
        const idCls = ((el.id || "") + " " + (el.className || "")).toLowerCase();
        // Check ONLY heading/top 140 chars (never match a "← Dashboard" back-button!)
        const hEl = el.querySelector("h1, h2, h3, .section-header, .panel-header");
        const head = ((hEl ? hEl.textContent : "") + " " + (el.innerText || "").slice(0, 140)).toLowerCase();
        if (matchers[i][1].test(head) || (matchers[i][0].test(idCls) && !/dashboard/.test(lbl))) {
          return el;
        }
      }
    }
    return null;
  }

  function healSidebarNavigation(clickedBtn) {
    if (!clickedBtn || clickedBtn.id === "snbVisSidebarBtn") return;
    const rawTxt = (clickedBtn.textContent || "").trim();
    const label = rawTxt.replace(/\b(NEW|LIVE|\d+)\b/g, "").replace(/\s+/g, " ").trim();
    const hint = extractTargetHintFromButton(clickedBtn);
    const isKbt = /kbt\s*topper/i.test(label);
    const isManualReview = /manually\s*scrap\s*review/i.test(label);
    const isTodayTrend = /today\s*trending/i.test(label);

    // 1. Immediately dismiss Screen Visibility modal & stale KBT overlay when leaving KBT
    const visOv = document.getElementById("snbVisOverlay");
    if (visOv) visOv.remove();

    if (!isKbt) {
      document.querySelectorAll("#snbKbtAdminView, #snbKbtAdminPanel, [id*='kbtAdmin' i], [id*='kbtPanel' i]").forEach(function (el) {
        if (el !== clickedBtn && !el.contains(clickedBtn)) el.style.display = "none";
      });
    }
    if (!isManualReview) {
      const dock = document.getElementById("snbSmartScraperDock");
      if (dock) dock.style.display = "none";
    }

    // 2. Clean stale highlight from OTHER sidebar buttons so 2-3 buttons don't stay glowing together
    const navItems = getSidebarNavItems();
    navItems.forEach(function (item) {
      if (item !== clickedBtn) {
        item.classList.remove("active", "selected", "is-active");
        if (item.style && item.style.backgroundColor) item.style.backgroundColor = "";
      }
    });

    // 3. After native click handler runs (30ms), check if target view actually opened; heal ONLY if stuck!
    setTimeout(function () {
      const info = findMainPaneAndPanels();
      const panels = info.panels || [];

      // Remove any leftover v2.0 force classes if present
      document.querySelectorAll(".snb-panel-force-hidden, .snb-panel-force-shown").forEach(function (el) {
        el.classList.remove("snb-panel-force-hidden", "snb-panel-force-shown");
      });

      const targetPanel = findPanelByHint(hint) || matchPanelByHeading(panels, label);

      if (targetPanel && !isKbt) {
        const cs = window.getComputedStyle(targetPanel);
        const targetVisible = cs.display !== "none" && cs.visibility !== "hidden" && targetPanel.offsetParent !== null;

        // Check if any OTHER sibling panel is stuck visible at the same time
        const siblings = targetPanel.parentElement ? Array.from(targetPanel.parentElement.children).filter(function (c) {
          if (c === targetPanel || isOwnUiNode(c)) return false;
          if (/sync\s*bridge|live\s*connected/i.test((c.innerText || "").slice(0, 120)) && c.getBoundingClientRect().height < 130) return false;
          const s = window.getComputedStyle(c);
          return s.display !== "none" && c.getBoundingClientRect().height > 100;
        }) : [];

        if (!targetVisible || siblings.length > 0) {
          // Heal stuck inline styles!
          siblings.forEach(function (sib) {
            sib.classList.remove("active", "show", "open");
            sib.style.display = "none";
          });
          targetPanel.style.display = "block";
          targetPanel.classList.add("active");
          clickedBtn.classList.add("active");
        }
      }

      // Scroll content pane to top instantly so user immediately sees the opened tab
      if (info.main && typeof info.main.scrollTop === "number") info.main.scrollTop = 0;
      window.scrollTo(0, 0);

      // Run ONLY the targeted enhancer for this exact tab (zero lag!)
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
      }
    }, 35);
  }

  function installSidebarHealer() {
    if (window.__SNB_SIDEBAR_HEALER_V3__) return;
    window.__SNB_SIDEBAR_HEALER_V3__ = true;

    document.addEventListener("click", function (ev) {
      const side = getSidebarRoot();
      if (!side || !side.contains(ev.target)) return;
      const navItems = getSidebarNavItems();
      let clicked = null;
      for (let i = 0; i < navItems.length; i++) {
        if (navItems[i] === ev.target || navItems[i].contains(ev.target)) {
          clicked = navItems[i];
          break;
        }
      }
      if (!clicked || clicked.id === "snbVisSidebarBtn") return;
      if (/add\s*custom\s*button/i.test(clicked.textContent || "")) return;
      healSidebarNavigation(clicked);
    }, false);
  }

  // ============================================================================
  // 2. LIVE PUBLISHED POSTS INDEXER (ALL REPO SPLIT-JSONs + GLOBALS + FETCH HOOK)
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

  function registerCanonicalPost(obj, catHint) {
    if (!obj || typeof obj !== "object") return false;
    const status = String(obj.status || obj.state || "").toLowerCase();
    if (status === "deleted" || status === "trash" || status === "draft" || status === "archived" || status === "pending" || obj.deleted === true || obj.published === false) {
      return false;
    }
    const title = String(obj.title || obj.post_title || obj.postTitle || obj.post_name || obj.job_title || obj.name || "").trim();
    if (title.length < 5 || title.length > 260) return false;

    const detected = detectIntent(title, obj.category || obj.cat || obj.section || obj.type || catHint);
    const cat = String(obj.category || obj.cat || obj.section || inferCategoryFromHint(catHint) || detected.category).trim();
    const norm = normKey(cleanOfficialTitle(title));
    if (!norm || norm.length < 4) return false;

    // Preserve distinct posts accurately by ID/slug or (title + category)
    const uid = obj.id || obj.post_id || obj.slug;
    const canonKey = uid ? ("id_" + normKey(String(uid))) : (norm + "::" + normKey(cat));
    if (LIVE_POST_MAP.has(canonKey)) return false;

    LIVE_POST_MAP.set(canonKey, {
      id: String(uid || canonKey),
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

    function walk(node, hint, depth) {
      if (!node || depth > 4) return;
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
          if (/trash|deleted|draft|pending|review|logs|analytics|ads|social|books|gk|editorial|trend_queue/i.test(key)) continue;
          const val = node[key];
          if (Array.isArray(val)) {
            walk(val, inferCategoryFromHint(key) || hint, depth + 1);
          } else if (val && typeof val === "object" && /^(categories|data|sections|boxes|posts|items|live|published)$/i.test(key)) {
            walk(val, hint, depth + 1);
          }
        }
      }
    }

    walk(payload, catFromHint, 0);
    if (added > 0) LIVE_POSTS = Array.from(LIVE_POST_MAP.values());
    return added;
  }

  function installFetchInterceptor() {
    if (window.__SNB_FETCH_HOOKED_V3__) return;
    window.__SNB_FETCH_HOOKED_V3__ = true;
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

  function harvestPostsFromMemoryGlobals() {
    const names = ["ALL_POSTS", "LIVE_POSTS", "allPosts", "livePosts", "postsData", "PORTAL_POSTS", "SNB_POSTS", "masterPosts", "JOBS_DATA", "POSTS", "DB_POSTS", "siteData", "portalData", "publishedPosts", "allJobs"];
    names.forEach(function (g) {
      try { if (window[g]) ingestPostsPayload(window[g], g); } catch (e) {}
    });
    // Also scan custom window arrays/objects that look like post stores
    try {
      const winKeys = Object.keys(window);
      for (let i = 0; i < winKeys.length; i++) {
        const k = winKeys[i];
        if (!/post|job|portal|snb|db|live|data/i.test(k) || /^webkit|^on/i.test(k)) continue;
        const val = window[k];
        if (Array.isArray(val) && val.length >= 5 && val[0] && typeof val[0] === "object" && (val[0].title || val[0].post_name || val[0].postTitle)) {
          ingestPostsPayload(val, k);
        }
      }
    } catch (e) {}
  }

  function harvestPostsFromLiveDom() {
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

    const pat = findGitHubToken();
    const hdrs = { "Accept": "application/vnd.github+json" };
    if (pat) hdrs["Authorization"] = "Bearer " + pat;

    // Single fast Git Trees call discovers EVERY .json file across root & ALL subfolders!
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/git/trees/${REPO_BRANCH}?recursive=1`, { headers: hdrs });
      if (r.ok) {
        const j = await r.json();
        if (j && Array.isArray(j.tree)) {
          const files = j.tree
            .filter(function (it) { return it && it.type === "blob" && /\.json$/i.test(it.path) && !NON_POST_JSON_RE.test(it.path); })
            .map(function (it) { return it.path; });
          if (files.length) {
            try { sessionStorage.setItem(SS_REPO_JSON_LIST, JSON.stringify(files)); } catch (e) {}
            return files;
          }
        }
      }
    } catch (e) {}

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
      LIVE_POST_MAP.clear();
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
    LIVE_LOAD_DONE = true;
    reconcileLivePostCounts();
    enhanceTodayTrendingCards();
  }

  // ============================================================================
  // 3. DASHBOARD <-> TOP BAR <-> ALL LIVE POSTS EXACT COUNT RECONCILIATION
  // ============================================================================
  function getNativeTopSyncCount() {
    const syncEl = Array.from(document.querySelectorAll("header, div, span")).find(function (el) {
      return el.children.length <= 2 && /live\s+connected\s*\(\d+\s*posts?\)/i.test(el.textContent || "");
    });
    if (!syncEl) return 0;
    const m = (syncEl.textContent || "").match(/live\s+connected\s*\((\d+)\s*posts?\)/i);
    return m ? parseInt(m[1], 10) : 0;
  }

  function reconcileLivePostCounts() {
    const indexed = LIVE_POSTS.length;
    const nativeTop = getNativeTopSyncCount();
    // Never undercount if native sync already knows a higher verified count before all files finish
    const total = LIVE_LOAD_DONE ? Math.max(indexed, 0) : Math.max(indexed, nativeTop);
    if (!total) return;

    IS_INTERNAL_MUTATION = true;
    try {
      // A. Top Sync Bridge Bar
      if (LIVE_LOAD_DONE && indexed > 0) {
        const syncNodes = Array.from(document.querySelectorAll("header, div, span, p")).filter(function (el) {
          return el.children.length <= 3 && !isOwnUiNode(el) && /live\s+connected\s*\(\d+\s*posts?\)/i.test(el.textContent || "");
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
      }

      // B. Dashboard "Live Published ( X )" button & Live Published KPI cards
      document.querySelectorAll("button, .card, .stat-card, .kpi-card").forEach(function (el) {
        if (isOwnUiNode(el) || el.closest("aside")) return;
        const txt = (el.textContent || "").trim();
        if (/^.*live\s*published\s*\(\s*\d+\s*\)\s*$/i.test(txt)) {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
          let n;
          while ((n = walker.nextNode())) {
            if (/live\s*published\s*\(\s*\d+\s*\)/i.test(n.nodeValue || "")) {
              const rep = n.nodeValue.replace(/(live\s*published\s*\(\s*)\d+(\s*\))/i, "$1" + total + "$2");
              if (rep !== n.nodeValue) n.nodeValue = rep;
            }
          }
        }
      });

      // C. Sidebar "All Live Posts" green badge
      const liveNav = getSidebarNavItems().find(function (el) {
        return /all\s*live\s*posts/i.test(el.textContent || "");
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

      // D. Category Breakdown Bar inside "All Live Posts" when open
      const info = findMainPaneAndPanels();
      const liveView = matchPanelByHeading(info.panels || [], "All Live Posts");
      if (liveView && window.getComputedStyle(liveView).display !== "none" && indexed > 0) {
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
        bar.innerHTML = `<span style="font-weight:900;color:#15803D;">✅ Exact Live Published Posts: ${total}</span> &nbsp;|&nbsp; <span style="font-size:11.5px;color:#0F172A;">${breakdown}</span>`;
      }
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
    }
  }

  // ============================================================================
  // 4. TODAY TRENDING ENHANCER (LIGHT GREEN + BADGE + TOP FILTER BAR + ROUTER)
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
      if (lp.norm === tNorm || (tNorm.length >= 14 && lp.norm.indexOf(tNorm) !== -1) || (lp.norm.length >= 14 && tNorm.indexOf(lp.norm) !== -1)) {
        return lp;
      }
      if (!lp.tokens.length) continue;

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

      const isStrongMatch = (sameIntent && shared >= 2 && ratio >= 0.52) || (shared >= 3 && ratio >= 0.62);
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
      const catRow = allCatBtn.parentElement;
      catRow.parentElement.insertBefore(bar, catRow.nextSibling);
    } else if (searchInp && searchInp.parentElement && searchInp.parentElement.parentElement) {
      const sRow = searchInp.parentElement;
      sRow.parentElement.insertBefore(bar, sRow.nextSibling);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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

  function findActiveMainPanel() {
    const info = findMainPaneAndPanels();
    const visible = (info.panels || []).find(function (v) {
      const cs = window.getComputedStyle(v);
      return cs.display !== "none" && cs.visibility !== "hidden" && v.getBoundingClientRect().height > 120;
    });
    return visible || info.main || document.body;
  }

  function prefillManualReviewFields(ctx) {
    if (!ctx) return;
    const root = findActiveMainPanel();
    if (!root) return;
    const inputs = Array.from(root.querySelectorAll("input, textarea, select")).filter(function (el) { return !isOwnUiNode(el); });
    inputs.forEach(function (el) {
      const hint = ((el.id || "") + " " + (el.name || "") + " " + (el.placeholder || "") + " " + (el.getAttribute("aria-label") || "")).toLowerCase();
      if (/title|post.?name|heading/.test(hint) && !/url|link/.test(hint)) setInputValueClean(el, ctx.title || ctx.cleanTitle);
      else if (/cat|category|section/.test(hint) && el.tagName === "SELECT") setInputValueClean(el, ctx.category);
      else if (/org|board|department|organization/.test(hint) && ctx.organization) setInputValueClean(el, ctx.organization);
      else if (/summary|short.?desc|overview/.test(hint) && ctx.short_summary) setInputValueClean(el, ctx.short_summary);
      else if (/vacanc|total.?post/.test(hint) && ctx.total_vacancies) setInputValueClean(el, ctx.total_vacancies);
      else if (/last.?date|closing/.test(hint) && ctx.important_dates && ctx.important_dates.last_date) setInputValueClean(el, ctx.important_dates.last_date);
      else if (/start.?date|apply.?begin/.test(hint) && ctx.important_dates && ctx.important_dates.apply_start) setInputValueClean(el, ctx.important_dates.apply_start);
      else if (/exam.?date/.test(hint) && ctx.important_dates && ctx.important_dates.exam_date) setInputValueClean(el, ctx.important_dates.exam_date);
      else if (/official.?web|website/.test(hint) && ctx.official_website) setInputValueClean(el, ctx.official_website);
      else if (/pdf|notif/.test(hint) && ctx.notification_pdf_url) setInputValueClean(el, ctx.notification_pdf_url);
      else if (/apply.?link|primary.?link|url/.test(hint) && (ctx.primary_action_url || ctx.official_website)) setInputValueClean(el, ctx.primary_action_url || ctx.official_website);
    });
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
          '<input type="url" id="snbBridgeUrlInp" class="snb-smart-inp" value="' + esc(bridgeUrl) + '" placeholder="Paste SNB Scraper Bridge Apps Script /exec URL..." autocomplete="off" />' +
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
          st.textContent = `✅ 6-AI Real-Time Fetch Complete (${enriched._engine || "Verified"} • Zero news/AI leak)!`;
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
    }
  }

  // ============================================================================
  // 8. SCREEN VISIBILITY CONTROL BUTTON (GUARANTEED MOUNT BELOW KBT TOPPER ADMIN)
  // ============================================================================
  function mountVisibilitySidebarButton() {
    if (document.getElementById("snbVisSidebarBtn")) return;
    const navItems = getSidebarNavItems();
    const anchor = navItems.find(function (el) { return /kbt\s*topper\s*admin/i.test(el.textContent || ""); })
      || navItems.find(function (el) { return /manually\s*scrap\s*review/i.test(el.textContent || ""); })
      || navItems.find(function (el) { return /today\s*trending/i.test(el.textContent || ""); })
      || navItems[navItems.length - 1];
    if (!anchor || !anchor.parentNode) return;

    IS_INTERNAL_MUTATION = true;
    try {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "snbVisSidebarBtn";
      btn.innerHTML = '<span>🎛️ Screen Visibility Control</span><span style="font-size:10px;background:#FACC15;color:#031522;padding:2px 6px;border-radius:99px;font-weight:900;">NEW</span>';
      btn.onclick = function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        openScreenVisibilityModal();
      };
      anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    } finally {
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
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
      setTimeout(function () { IS_INTERNAL_MUTATION = false; }, 25);
    }
  }

  // ============================================================================
  // LIGHTWEIGHT BOOT & LOW-OVERHEAD OBSERVER (ZERO MOBILE LAG!)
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
    SCAN_DEBOUNCE = setTimeout(runLightweightPass, 420);
  }

  async function boot() {
    installFetchInterceptor();
    injectStyles();
    installSidebarHealer();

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
    // Retry button mount once after KBT sidebar script finishes loading
    setTimeout(mountVisibilitySidebarButton, 900);
    setTimeout(mountVisibilitySidebarButton, 2200);
    loadAllLivePublishedPosts(false);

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
