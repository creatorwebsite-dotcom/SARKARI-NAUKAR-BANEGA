/**
 * Sarkari Naukar Banega — Admin Super Suite v1.1 (Zero-Bloat External Module)
 * ===========================================================================
 * V1.1 CRITICAL FIXES:
 *   1. Fixed Android/Mobile Keyboard Closing & Cursor Focus Loss Bug:
 *        - Stopped `MutationObserver` self-trigger loop that was re-rendering
 *          `#snbSmartScraperDock` every 160ms and kicking focus out of input boxes.
 *        - `#snbSmartScraperDock` now renders ONCE (`data-snb-dock-ready="1"`) and
 *          never destroys inputs while typing!
 *        - `Screen Visibility Control` search bar now updates ONLY the inner list
 *          container (`#snbVisGroupsContainer`) so keyboard never closes while searching.
 *   2. Smart MutationObserver Filtering:
 *        - Ignores mutations originating inside our own UI widgets so CPU stays ~0%
 *          and mobile typing stays butter-smooth.
 *   3. Seamless "Open in New Manual Scrap / Editor" + Bridge URL localStorage Save.
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUPER_SUITE_V11__) return;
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
  const STYLE_ID = "snbAdminSuperSuiteCss";

  // EXACT 6 PER-POST TOGGLEABLE SECTIONS (Tick = SHOW inside post, Untick = HIDE inside post; ALL 6 true by default!)
  const POST_SECTIONS = [
    { key: "qualification", label: "POST-WISE QUALIFICATION & ELIGIBILITY" },
    { key: "selection", label: "SELECTION PROCESS STAGES" },
    { key: "exam_pattern", label: "EXAM PATTERN & MARKING SCHEME" },
    { key: "highlights", label: "KEY MARKING & EXAM HIGHLIGHTS" },
    { key: "roadmap_90", label: "90-DAY MASTER PREPARATION TO-DO ROADMAP" },
    { key: "revision_30", label: "FINAL 30-DAY ADMIT CARD REVISION & EXAM HALL TO-DO LIST" }
  ];

  // MASTER WEBSITE MAIN SCREEN ELEMENTS REGISTRY (Tick = HIDE on Main Screen, Untick = SHOW on Main Screen!)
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

  // ============================================================================
  // HELPERS
  // ============================================================================
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function normKey(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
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
    if (/result|merit\s*list|score\s*card|shortlist/.test(blob)) return { category: "Result", intent: "result" };
    if (/admission|counselling|correction\s*window|cmat|clat|neet|jee|cuet|cet/.test(blob)) return { category: "Admission", intent: "admission" };
    if (/syllabus|exam\s*pattern/.test(blob)) return { category: "Syllabus", intent: "syllabus" };
    return { category: "Latest Job", intent: "latest_job" };
  }

  function tokenizeExamTitle(title) {
    const stop = new Set(["the", "for", "and", "out", "live", "download", "check", "today", "apply", "online", "exam", "pdf", "link", "steps", "opens", "window", "official", "here", "direct", "notification", "updates", "news", "from", "with", "your", "might", "missing", "why", "make", "required", "changes", "how", "details", "date", "dates"]);
    const clean = cleanOfficialTitle(title).toLowerCase().replace(/[^a-z0-9\s]/g, " ");
    return Array.from(new Set(clean.split(/\s+/).filter(function (w) { return w.length >= 2 && !stop.has(w); })));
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
    // Keep private Bridge URL in localStorage only (safer than exposing in public JSON)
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
      node.closest("#snbSmartScraperDock, #snbVisOverlay, .snb-post-sec-box, #snbTrendExtraFilterBar, #snbUnivFilterBar, #snbVisSidebarBtn, .snb-live-match-badge")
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
  // STYLES
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      .snb-trend-already-live {
        background: linear-gradient(135deg, #DCFCE7 0%, #ECFDF5 100%) !important;
        border: 2px solid #22C55E !important;
        box-shadow: 0 3px 12px rgba(34, 197, 94, 0.22) !important;
      }
      .snb-live-match-badge {
        display: inline-flex; align-items: center; gap: 5px;
        margin: 4px 0 6px 0; padding: 3px 9px; border-radius: 99px;
        background: #15803D; color: #FFFFFF; font-size: 11px; font-weight: 800;
        letter-spacing: 0.2px; box-shadow: 0 2px 6px rgba(21, 128, 61, 0.28);
      }
      .snb-super-filter-bar {
        display: flex; flex-wrap: wrap; align-items: center; gap: 7px;
        padding: 9px 11px; margin: 8px 0 10px 0; border-radius: 11px;
        background: #F1F5F9; border: 1.5px solid #CBD5E1;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .snb-super-filter-bar input, .snb-super-filter-bar select {
        padding: 6px 10px; border-radius: 8px; border: 1.3px solid #94A3B8;
        background: #FFFFFF; color: #0F172A; font-size: 12.5px; font-weight: 700;
      }
      .snb-super-pill {
        padding: 5px 10px; border-radius: 99px; border: 1.3px solid #94A3B8;
        background: #FFFFFF; color: #1E293B; font-size: 11.8px; font-weight: 800; cursor: pointer;
      }
      .snb-super-pill.active {
        background: #0F766E; color: #FFFFFF; border-color: #0F766E;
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
        width: 100%; text-align: left; padding: 9px 12px; margin: 3px 0;
        border-radius: 8px; border: 1.3px solid rgba(20, 184, 166, 0.45);
        background: linear-gradient(90deg, rgba(13, 148, 136, 0.24), rgba(6, 78, 59, 0.25));
        color: #E2F8F5; font-size: 13px; font-weight: 800; cursor: pointer;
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
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // 1. LIVE PUBLISHED POSTS INDEXER
  // ============================================================================
  async function loadAllLivePublishedPosts() {
    const collected = [];
    const seen = new Set();

    function addPost(obj, catFallback) {
      if (!obj || typeof obj !== "object") return;
      const title = String(obj.title || obj.post_name || obj.name || "").trim();
      if (title.length < 5) return;
      const cat = String(obj.category || obj.cat || obj.section || catFallback || "Live Post").trim();
      const norm = normKey(cleanOfficialTitle(title));
      if (!norm || seen.has(norm)) return;
      seen.add(norm);
      collected.push({
        id: String(obj.id || obj.slug || norm),
        title: title,
        category: cat,
        norm: norm,
        tokens: tokenizeExamTitle(title),
        raw: obj
      });
    }

    ["ALL_POSTS", "LIVE_POSTS", "allPosts", "livePosts", "postsData", "PORTAL_POSTS", "SNB_POSTS"].forEach(function (gName) {
      const val = window[gName];
      if (Array.isArray(val)) val.forEach(function (p) { addPost(p, ""); });
      else if (val && typeof val === "object") {
        Object.keys(val).forEach(function (k) {
          if (Array.isArray(val[k])) val[k].forEach(function (p) { addPost(p, k); });
        });
      }
    });

    const candidateFiles = [
      ["latest_jobs.json", "Latest Job"], ["jobs_latest.json", "Latest Job"], ["latest_job.json", "Latest Job"],
      ["results.json", "Result"], ["jobs_result.json", "Result"], ["result.json", "Result"],
      ["admit_cards.json", "Admit Card"], ["admit_card.json", "Admit Card"], ["jobs_admit_card.json", "Admit Card"],
      ["answer_key.json", "Answer Key"], ["answer_keys.json", "Answer Key"],
      ["syllabus.json", "Syllabus"], ["admission.json", "Admission"], ["admissions.json", "Admission"],
      ["cutoff.json", "Cut-Off"], ["exam_analysis.json", "Exam Analysis"],
      ["posts.json", "Live Post"], ["all_posts.json", "Live Post"], ["data.json", "Live Post"]
    ];

    await Promise.all(candidateFiles.map(async function (pair) {
      try {
        const r = await fetch("./" + pair[0] + "?t=" + Math.floor(Date.now() / 120000), { cache: "default" });
        if (!r.ok) return;
        const j = await r.json();
        if (Array.isArray(j)) j.forEach(function (p) { addPost(p, pair[1]); });
        else if (j && typeof j === "object") {
          if (Array.isArray(j.posts)) j.posts.forEach(function (p) { addPost(p, pair[1]); });
          if (Array.isArray(j.items)) j.items.forEach(function (p) { addPost(p, pair[1]); });
          Object.keys(j).forEach(function (k) {
            if (Array.isArray(j[k])) j[k].forEach(function (p) { addPost(p, k); });
          });
        }
      } catch (e) {}
    }));

    LIVE_POSTS = collected;
    enhanceTodayTrendingCards();
  }

  function matchTrendToLivePost(trendTitle) {
    if (!LIVE_POSTS.length || !trendTitle) return null;
    const tNorm = normKey(cleanOfficialTitle(trendTitle));
    const tTokens = tokenizeExamTitle(trendTitle);
    if (tTokens.length < 2) return null;

    let best = null;
    let bestScore = 0;

    for (let i = 0; i < LIVE_POSTS.length; i++) {
      const lp = LIVE_POSTS[i];
      if (lp.norm === tNorm || lp.norm.indexOf(tNorm) !== -1 || tNorm.indexOf(lp.norm) !== -1) {
        return lp;
      }
      if (!lp.tokens.length) continue;
      let shared = 0;
      const lpSet = new Set(lp.tokens);
      for (let j = 0; j < tTokens.length; j++) {
        if (lpSet.has(tTokens[j])) shared++;
      }
      const ratio = shared / Math.min(tTokens.length, lp.tokens.length);
      if (shared >= 3 && ratio >= 0.62 && ratio > bestScore) {
        bestScore = ratio;
        best = lp;
      }
    }
    return best;
  }

  // ============================================================================
  // 2. TODAY TRENDING ENHANCER (LIGHT GREEN + BADGE + FILTERS + SEND ROUTER)
  // ============================================================================
  function getTodayTrendingCardElements() {
    const btns = Array.from(document.querySelectorAll("button, a")).filter(function (el) {
      return /send\s+to\s+smart\s+scraper/i.test(el.textContent || "");
    });
    const cards = [];
    const seen = new Set();
    btns.forEach(function (btn) {
      let card = btn.closest(".card, [class*='trend' i], [class*='item' i], article, li");
      if (!card) card = btn.parentElement && btn.parentElement.parentElement;
      if (card && !seen.has(card)) {
        seen.add(card);
        cards.push({ card: card, sendBtn: btn });
      }
    });
    return cards;
  }

  function extractTrendCardInfo(card) {
    const textLines = (card.innerText || "").split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
    let title = "";
    const heading = card.querySelector("h3, h4, h5, strong, b, [class*='title' i]");
    if (heading && (heading.textContent || "").trim().length > 10) {
      title = heading.textContent.trim();
    } else {
      for (let i = 0; i < textLines.length; i++) {
        const ln = textLines[i];
        if (ln.length >= 16 && !/^score:/i.test(ln) && !/send to smart scraper/i.test(ln) && !/already live published/i.test(ln) && !/^\d{1,2}\s+[A-Za-z]{3}\s+202/.test(ln)) {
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

  function enhanceTodayTrendingCards() {
    const pairs = getTodayTrendingCardElements();
    if (!pairs.length) return;

    IS_INTERNAL_MUTATION = true;
    try {
      const firstCard = pairs[0].card;
      const trendSection = firstCard.closest("section, [id*='trend' i], main, .tab-content") || firstCard.parentElement.parentElement;
      if (trendSection && !trendSection.querySelector("#snbTrendExtraFilterBar")) {
        const bar = document.createElement("div");
        bar.id = "snbTrendExtraFilterBar";
        bar.className = "snb-super-filter-bar";
        bar.innerHTML =
          '<span style="font-size:12px;font-weight:900;color:#0F766E;">🔎 Live Status Filter:</span>' +
          '<button type="button" class="snb-super-pill active" data-tfilter="all">All Trends</button>' +
          '<button type="button" class="snb-super-pill" data-tfilter="live">✅ Already Live Published</button>' +
          '<button type="button" class="snb-super-pill" data-tfilter="new">🆕 Not Yet Published</button>' +
          '<select id="snbTrendFreshSel">' +
            '<option value="all">All Freshness</option>' +
            '<option value="super_hot">🔥 Super Hot (Last 2h)</option>' +
            '<option value="active_24h">⚡ Active 24h</option>' +
            '<option value="trending">📈 Trending Now</option>' +
          "</select>" +
          '<span id="snbTrendMatchStats" style="margin-left:auto;font-size:11.5px;font-weight:800;color:#15803D;"></span>';

        const anchorRef = trendSection.querySelector("input[placeholder*='Search' i]") || trendSection.firstElementChild;
        if (anchorRef && anchorRef.parentNode) {
          anchorRef.parentNode.insertBefore(bar, anchorRef.nextSibling);
        } else {
          trendSection.insertBefore(bar, trendSection.firstChild);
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
      }

      let matchedCount = 0;
      pairs.forEach(function (pair) {
        const card = pair.card;
        const sendBtn = pair.sendBtn;
        const info = extractTrendCardInfo(card);
        const liveMatch = matchTrendToLivePost(info.title);

        card.setAttribute("data-snb-live-matched", liveMatch ? "1" : "0");
        card.setAttribute("data-snb-freshness", info.freshness);

        const oldBadge = card.querySelector(".snb-live-match-badge");
        if (liveMatch) {
          matchedCount++;
          if (!card.classList.contains("snb-trend-already-live")) {
            card.classList.add("snb-trend-already-live");
          }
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
          if (card.classList.contains("snb-trend-already-live")) {
            card.classList.remove("snb-trend-already-live");
          }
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
              }, 220);
            }, 80);
          }, true);
        }
      });

      const statsEl = document.getElementById("snbTrendMatchStats");
      const statsText = `✅ ${matchedCount} Already Live / ${pairs.length} Trends`;
      if (statsEl && statsEl.textContent !== statsText) {
        statsEl.textContent = statsText;
      }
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
    const navItems = Array.from(document.querySelectorAll("aside button, aside a, nav button, nav a, [class*='sidebar' i] button, [class*='sidebar' i] a, [class*='nav' i] li"));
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
  // 3. MANUALLY SCRAP REVIEW: 6-AI REAL-TIME AUTO-FILL DOCK (ZERO FOCUS LOSS!)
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
    const cands = Array.from(document.querySelectorAll("main, [class*='main-content' i], [class*='content-area' i], section[style*='block'], div[id*='View' i], div[id*='Section' i], div[id*='Tab' i]"));
    for (let i = 0; i < cands.length; i++) {
      const el = cands[i];
      if (el.offsetParent !== null && !el.closest("aside") && !el.closest("#snbVisOverlay") && el.getBoundingClientRect().width > 240) {
        return el;
      }
    }
    return document.body;
  }

  function syncDockContextFieldsOnly(dock, ctx) {
    if (!dock || !ctx) return;
    const titleInp = dock.querySelector("#snbSmartTitleInp");
    const catInp = dock.querySelector("#snbSmartCatInp");
    const liveBadgeWrap = dock.querySelector("#snbDockLiveBadgeWrap");
    if (titleInp && ctx.cleanTitle && document.activeElement !== titleInp) {
      titleInp.value = ctx.cleanTitle;
    }
    if (catInp && ctx.category && document.activeElement !== catInp) {
      catInp.value = ctx.category;
    }
    if (liveBadgeWrap) {
      liveBadgeWrap.innerHTML = ctx.alreadyLive
        ? '<span class="snb-live-match-badge">✅ Already Live in ' + esc(ctx.liveCategory) + " (Update Allowed)</span>"
        : "";
    }
  }

  function mountSmartScraperDock(forceUpdateContext) {
    const main = findActiveMainPanel();
    if (!main) return;
    const isReviewScreen = /manually\s+scrap\s+review|smart\s+scraper/i.test((main.innerText || "").slice(0, 600));
    if (!isReviewScreen && !forceUpdateContext) return;

    let dock = document.getElementById("snbSmartScraperDock");

    // CRITICAL FIX: If dock already exists and is mounted, NEVER wipe innerHTML!
    if (dock && dock.getAttribute("data-snb-dock-ready") === "1") {
      if (forceUpdateContext && ACTIVE_ENRICH_CONTEXT) {
        syncDockContextFieldsOnly(dock, ACTIVE_ENRICH_CONTEXT);
      }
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
        st.textContent = "✅ Real-Time Bridge URL saved securely in browser! Ab upar Exam Title dalein aur '⚡ Fill Automatically' test karein.";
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
            st.textContent = "⚠️ GitHub Action HTTP " + r.status + " (check ki .github/workflows/snb_smart_enrich.yml upload ho chuka hai).";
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
        }, 260);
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
  // 4. TOP-OF-EDITOR PER-POST 6-SECTION VISIBILITY CONTROLS
  // ============================================================================
  function getDefaultSectionsMap() {
    return {
      qualification: true,
      selection: true,
      exam_pattern: true,
      highlights: true,
      roadmap_90: true,
      revision_30: true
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
  // 5. UNIVERSAL SMART FILTER BAR FOR EVERY LEFT-SIDEBAR SECTION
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
        '<input type="search" id="snbUnivSearchInp" placeholder="Search title, category, state, status..." style="flex:1;min-width:170px;" />' +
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
  // 6. LEFT-SIDEBAR "Screen Visibility Control" (ZERO KEYBOARD BLUR ON SEARCH!)
  // ============================================================================
  function mountVisibilitySidebarButton() {
    if (document.getElementById("snbVisSidebarBtn")) return;
    const navAnchor = Array.from(document.querySelectorAll("aside button, aside a, nav button, nav a, [class*='sidebar' i] button, [class*='sidebar' i] a")).find(function (el) {
      return /social\s*channels|all\s*live\s*posts|today\s*trending/i.test(el.textContent || "");
    });
    if (!navAnchor || !navAnchor.parentNode) return;

    IS_INTERNAL_MUTATION = true;
    try {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "snbVisSidebarBtn";
      btn.innerHTML = '<span>🎛️ Screen Visibility Control</span><span style="font-size:10px;background:#FACC15;color:#031522;padding:2px 6px;border-radius:99px;font-weight:900;">NEW</span>';
      btn.onclick = openScreenVisibilityModal;
      navAnchor.parentNode.insertBefore(btn, navAnchor.nextSibling);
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
      renderVisibilityGroupsOnly(); // NEVER destroys search input -> keyboard stays open!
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
      document.getElementById("snbVisSaveStatus").textContent = "✅ GitHub Token saved! Ab har change permanently GitHub par sync hoga.";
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
  // BOOT & SMART NON-LOOPING OBSERVER
  // ============================================================================
  function runAllEnhancers() {
    if (isUserTypingInsideOwnUi()) return;
    mountVisibilitySidebarButton();
    enhanceTodayTrendingCards();
    mountSmartScraperDock(false);
    mountPerPostSectionControls();
    mountUniversalSectionFilters();
  }

  function scheduleScan(mutations) {
    if (IS_INTERNAL_MUTATION || isUserTypingInsideOwnUi()) return;
    // Ignore mutations coming exclusively from inside our own UI widgets!
    if (Array.isArray(mutations) && mutations.length) {
      const hasExternal = mutations.some(function (m) {
        return !isOwnUiNode(m.target);
      });
      if (!hasExternal) return;
    }
    if (SCAN_DEBOUNCE) clearTimeout(SCAN_DEBOUNCE);
    SCAN_DEBOUNCE = setTimeout(runAllEnhancers, 220);
  }

  async function boot() {
    injectStyles();
    try {
      const loc = JSON.parse(localStorage.getItem(LS_VIS_KEY) || "null");
      if (loc && typeof loc === "object") VIS_CFG = Object.assign(VIS_CFG, loc);
    } catch (e) {}

    try {
      const r = await fetch("./" + VIS_CFG_FILE + "?t=" + Date.now(), { cache: "no-store" });
      if (r.ok) {
        const rem = await r.json();
        if (rem && typeof rem === "object") {
          VIS_CFG = Object.assign(VIS_CFG, rem);
          if (rem.realtime_scraper_bridge_url) {
            try { localStorage.setItem(LS_BRIDGE_URL_KEY, rem.realtime_scraper_bridge_url); } catch (e) {}
          }
        }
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

    runAllEnhancers();
    loadAllLivePublishedPosts();

    const mo = new MutationObserver(scheduleScan);
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
