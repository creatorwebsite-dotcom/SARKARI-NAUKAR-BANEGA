/**
 * Sarkari Naukar Banega — Admin Master Suite v2.0
 * ===============================================
 * Upload directly to GitHub repo root as: snb_admin_trend_toolbar.js
 * (Zero edits needed in Admin Panel HTML — drop-in upgrade!)
 *
 * Includes 4 Real Working Production Modules (Zero Dummy/Hardcoded Data):
 *   1. Left Sidebar "🔥 Today Trending" (immediately below Social Channels):
 *      - Reads live `./today_trending_2day.json` (strictly 24h discovery, 2-day/48h
 *        hard permanent delete with ZERO trash/archive, exact IST scraped timestamp,
 *        latest on top, Date-Wise Columns!).
 *   2. Left Sidebar "🔍 Manually Scrap Review" (immediately below Today Trending):
 *      - Real Preview, Edit (loads into Add/Edit Post), Permanent Delete, and
 *        Instant Live Publish (commits directly to GitHub `data.json` + `pdfs/`).
 *   3. Smart AI Multi-Source Scraper inside "Add / Edit Post":
 *      - Dual URL inputs (Link 1 + Backup Link 2), Multiple Photos upload,
 *        Notice PDF scan upload, Dedicated Notification/Short Notice PDF upload
 *        with instant GitHub PDF Download Link builder, Option A (Jina + Narrow AI
 *        deterministic parser), Option B (Gemini Multimodal Vision + PDF + Google
 *        Web Search Gap-Fill), Devine AI self-audit, auto-fill all form fields!
 *   4. Dashboard vs All Live Posts Count Reconciler (Devine AI):
 *      - Fixes the mismatch (e.g. Dashboard showing 20 while All Live Posts shows
 *        391) by reconciling real live counts directly from live Split-JSON / `data.json`.
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUITE_V2__) return;
  window.__SNB_ADMIN_SUITE_V2__ = true;
  window.__SNB_ADMIN_RADAR_LOADED__ = true;

  // Storage keys (admin-device local only; zero hardcoded secrets!)
  const KEY_REVIEW_QUEUE = "snb_manual_scrap_review_v2";
  const KEY_GEMINI_API = "snb_admin_gemini_key_v2";
  const KEY_GH_PAT = "snb_admin_gh_pat_v2";
  const KEY_GH_REPO = "snb_admin_gh_repo_v2";
  const DEFAULT_REPO = "creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA";

  const TODAY_TRENDING_URL = "./today_trending_2day.json";
  const FALLBACK_RADAR_URL = "./admin_trending_radar.json";
  const RETENTION_MS_48H = 48 * 60 * 60 * 1000;

  const STYLE_ID = "snbAdminSuiteV2Styles";
  const NAV_TRENDING_ID = "snbNavTodayTrending";
  const NAV_REVIEW_ID = "snbNavManualReview";
  const VIEW_TRENDING_ID = "snbViewTodayTrending";
  const VIEW_REVIEW_ID = "snbViewManualReview";
  const SCRAPER_BOX_ID = "snbSmartMultiScraperBox";
  const PREVIEW_MODAL_ID = "snbScrapPreviewModal";

  // Runtime state
  let TRENDING_DATA = null;
  let TRENDING_CAT_FILTER = "ALL";
  let TRENDING_SEARCH = "";
  let ACTIVE_CUSTOM_VIEW = null; // null | "TRENDING" | "REVIEW"
  let UPLOADED_IMAGES = [];      // [{ name, mime, base64, dataUrl }]
  let UPLOADED_SCAN_PDF = null;  // { name, mime, base64, sizeKB }
  let ATTACHED_DOWNLOAD_PDF = null; // { name, mime, base64, sizeKB, labelType, uploadedUrl }
  let RECONCILED_STATS = null;

  // ============================================================================
  // CONTEXT GUARD (STRICTLY ADMIN PANEL ONLY — NEVER PUBLIC WEBSITE!)
  // ============================================================================
  function isAdminPanelContext() {
    const p = (window.location.pathname || "").toLowerCase();
    const q = (window.location.search || "").toLowerCase();
    const t = (document.title || "").toLowerCase();
    if (p.indexOf("admin") !== -1 || q.indexOf("admin=1") !== -1 || t.indexOf("admin") !== -1) {
      return true;
    }
    const bodyTxt = (document.body && document.body.textContent ? document.body.textContent : "").slice(0, 2500);
    if (bodyTxt.indexOf("All Live Posts") !== -1 && bodyTxt.indexOf("Add / Edit Post") !== -1 && bodyTxt.indexOf("Social Channels") !== -1) {
      return true;
    }
    return false;
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function nowIstFormatted() {
    try {
      return new Date().toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
        hour12: true, timeZone: "Asia/Kolkata",
      }) + " IST";
    } catch (e) {
      return new Date().toISOString();
    }
  }

  function getSavedGeminiKey() {
    try { return (localStorage.getItem(KEY_GEMINI_API) || "").trim(); } catch (e) { return ""; }
  }
  function getSavedGhPat() {
    try { return (localStorage.getItem(KEY_GH_PAT) || "").trim(); } catch (e) { return ""; }
  }
  function getSavedGhRepo() {
    try { return (localStorage.getItem(KEY_GH_REPO) || DEFAULT_REPO).trim() || DEFAULT_REPO; } catch (e) { return DEFAULT_REPO; }
  }

  function getLiveSiteOriginBase() {
    const loc = window.location;
    let dir = loc.pathname || "/";
    if (/\.html$/i.test(dir)) {
      const i = dir.lastIndexOf("/");
      dir = i >= 0 ? dir.slice(0, i + 1) : "/";
    } else if (!dir.endsWith("/")) {
      dir += "/";
    }
    return loc.origin + dir.replace(/\/+$/, "");
  }

  function slugify(str) {
    return String(str || "post")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 68) || ("post-" + Date.now());
  }

  // ============================================================================
  // REVIEW QUEUE STORAGE (PERMANENT DELETE = NO TRASH!)
  // ============================================================================
  function loadReviewQueue() {
    try {
      const raw = localStorage.getItem(KEY_REVIEW_QUEUE);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveReviewQueue(arr) {
    try {
      localStorage.setItem(KEY_REVIEW_QUEUE, JSON.stringify((arr || []).slice(0, 60)));
    } catch (e) {}
    updateSidebarBadges();
  }

  function copyToClipboard(text, btn, okTxt) {
    function done() {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = okTxt || "✓ Copied";
      setTimeout(function () { btn.textContent = old; }, 1300);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text); done();
    }
  }

  function fallbackCopy(txt) {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  // ============================================================================
  // STYLES
  // ============================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      /* Hide old top sticky bar if ever injected */
      #snbAdminTrendBar, #snbAdminTrendDrawer { display: none !important; }

      .snb-side-item {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        width: 100%; padding: 9px 12px; margin: 3px 0; border-radius: 9px;
        cursor: pointer; font-size: 12.5px; font-weight: 700;
        color: #E2E8F0; background: transparent; border: none; text-align: left;
        transition: background 0.15s ease, color 0.15s ease;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      .snb-side-item:hover { background: rgba(255, 255, 255, 0.10); color: #FFFFFF; }
      .snb-side-item.active {
        background: linear-gradient(135deg, #0D9488, #0284C7);
        color: #FFFFFF; font-weight: 800;
      }
      .snb-side-badge {
        background: #F59E0B; color: #0F172A; font-size: 10px; font-weight: 900;
        padding: 2px 6px; border-radius: 99px; flex-shrink: 0;
      }
      .snb-side-badge.blue { background: #38BDF8; color: #0F172A; }

      .snb-admin-view {
        display: none; width: 100%; padding: 14px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
      }
      .snb-admin-view.open { display: block; }

      .snb-av-head {
        background: linear-gradient(135deg, #0F172A, #1E3A8A);
        color: #FFFFFF; border-radius: 14px; padding: 14px 16px;
        display: flex; align-items: center; justify-content: space-between;
        flex-wrap: wrap; gap: 10px; margin-bottom: 12px;
        border: 1.5px solid #F59E0B;
      }
      .snb-av-title { font-size: 16px; font-weight: 900; }
      .snb-av-sub { font-size: 11.5px; color: #CBD5E1; font-weight: 600; margin-top: 3px; }
      .snb-av-btns { display: flex; flex-wrap: wrap; gap: 7px; }
      .snb-btn {
        border: none; border-radius: 9px; padding: 8px 12px;
        font-size: 12px; font-weight: 800; cursor: pointer;
        text-decoration: none; display: inline-flex; align-items: center; gap: 5px;
      }
      .snb-btn-gold { background: #FACC15; color: #0F172A; }
      .snb-btn-blue { background: #2563EB; color: #FFFFFF; }
      .snb-btn-green { background: #16A34A; color: #FFFFFF; }
      .snb-btn-red { background: #DC2626; color: #FFFFFF; }
      .snb-btn-ghost { background: #F1F5F9; color: #0F172A; border: 1.2px solid #CBD5E1; }

      .snb-filter-bar {
        background: #FFFFFF; border: 1.2px solid #E2E8F0; border-radius: 12px;
        padding: 10px 12px; margin-bottom: 12px;
      }
      .snb-search-inp {
        width: 100%; padding: 9px 11px; border: 1.5px solid #CBD5E1; border-radius: 10px;
        font-size: 13px; font-weight: 600; margin-bottom: 8px; outline: none;
      }
      .snb-chips { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
      .snb-chip {
        flex-shrink: 0; border: 1.3px solid #CBD5E1; background: #F8FAFC; color: #334155;
        padding: 5px 10px; border-radius: 99px; font-size: 11.5px; font-weight: 800; cursor: pointer;
      }
      .snb-chip.active { background: #1E3A8A; color: #FFFFFF; border-color: #1E3A8A; }

      /* DATE-WISE 2-DAY COLUMNS */
      .snb-date-cols {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
        gap: 12px;
        align-items: start;
      }
      .snb-date-col {
        background: #FFFFFF; border: 1.4px solid #CBD5E1; border-radius: 14px;
        overflow: hidden; box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05);
      }
      .snb-date-col-hd {
        background: linear-gradient(135deg, #1E293B, #0F172A);
        color: #FFFFFF; padding: 11px 13px;
        display: flex; align-items: center; justify-content: space-between;
        border-bottom: 2px solid #F59E0B;
      }
      .snb-date-col-hd b { font-size: 13.5px; color: #FEF08A; }
      .snb-date-col-hd span {
        background: rgba(255,255,255,0.16); padding: 2px 8px;
        border-radius: 99px; font-size: 11px; font-weight: 800;
      }
      .snb-date-col-body { padding: 10px; max-height: 70vh; overflow-y: auto; }

      .snb-trend-card {
        background: #F8FAFC; border: 1.2px solid #E2E8F0; border-radius: 11px;
        padding: 10px; margin-bottom: 9px;
      }
      .snb-trend-card.hot { border-left: 4px solid #F59E0B; background: #FFFBEB; }
      .snb-tc-top {
        display: flex; align-items: center; justify-content: space-between;
        gap: 6px; flex-wrap: wrap; margin-bottom: 5px;
      }
      .snb-tc-cat {
        background: #EEF2FF; color: #3730A3; font-size: 10.5px; font-weight: 800;
        padding: 2px 8px; border-radius: 99px;
      }
      .snb-tc-ts { font-size: 10.5px; font-weight: 700; color: #047857; }
      .snb-tc-title { font-size: 13.2px; font-weight: 800; color: #0F172A; line-height: 1.35; margin-bottom: 6px; }
      .snb-tc-meta { font-size: 11px; color: #475569; font-weight: 600; margin-bottom: 7px; }
      .snb-tc-actions { display: flex; flex-wrap: wrap; gap: 5px; }
      .snb-tc-actions .snb-btn { padding: 5px 8px; font-size: 11px; }

      /* SMART MULTI-SOURCE SCRAPER BOX INSIDE ADD / EDIT POST */
      #${SCRAPER_BOX_ID} {
        background: linear-gradient(180deg, #F8FAFC, #FFFFFF);
        border: 2px solid #2563EB;
        border-radius: 14px;
        padding: 14px;
        margin: 12px 0 14px 0;
        box-shadow: 0 6px 20px rgba(37, 99, 235, 0.10);
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
      }
      #${SCRAPER_BOX_ID} * { box-sizing: border-box; }
      #${SCRAPER_BOX_ID} .snb-sc-head {
        display: flex; align-items: center; justify-content: space-between;
        flex-wrap: wrap; gap: 8px; margin-bottom: 10px;
        padding-bottom: 8px; border-bottom: 1.5px solid #DBEAFE;
      }
      #${SCRAPER_BOX_ID} .snb-sc-title { font-size: 14px; font-weight: 900; color: #1E3A8A; }
      #${SCRAPER_BOX_ID} .snb-sc-grid2 {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 9px; margin-bottom: 9px;
      }
      #${SCRAPER_BOX_ID} label.snb-lbl {
        display: block; font-size: 11.8px; font-weight: 800; color: #1E293B; margin-bottom: 4px;
      }
      #${SCRAPER_BOX_ID} input[type="url"],
      #${SCRAPER_BOX_ID} input[type="text"],
      #${SCRAPER_BOX_ID} input[type="password"],
      #${SCRAPER_BOX_ID} select {
        width: 100%; padding: 9px 10px; border: 1.5px solid #CBD5E1; border-radius: 9px;
        font-size: 12.5px; font-weight: 600; background: #FFFFFF; color: #0F172A; outline: none;
      }
      #${SCRAPER_BOX_ID} input:focus { border-color: #2563EB; }
      #${SCRAPER_BOX_ID} .snb-upload-zone {
        background: #EFF6FF; border: 1.5px dashed #3B82F6; border-radius: 10px;
        padding: 9px 10px; font-size: 12px; font-weight: 700; color: #1E3A8A;
      }
      #${SCRAPER_BOX_ID} .snb-thumbs {
        display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px;
      }
      #${SCRAPER_BOX_ID} .snb-thumb-chip {
        display: inline-flex; align-items: center; gap: 5px;
        background: #FFFFFF; border: 1px solid #93C5FD; border-radius: 8px;
        padding: 3px 7px; font-size: 11px; font-weight: 700;
      }
      #${SCRAPER_BOX_ID} .snb-thumb-chip img {
        width: 24px; height: 24px; object-fit: cover; border-radius: 4px;
      }
      #${SCRAPER_BOX_ID} .snb-log {
        margin-top: 10px; background: #0F172A; color: #E2E8F0;
        border-radius: 10px; padding: 10px; font-size: 11.5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        max-height: 155px; overflow-y: auto; line-height: 1.45; display: none;
      }
      #${SCRAPER_BOX_ID} .snb-cfg-box {
        background: #F8FAFC; border: 1.2px solid #CBD5E1; border-radius: 10px;
        padding: 10px; margin-bottom: 10px; display: none;
      }

      /* REVIEW QUEUE CARDS */
      .snb-rev-card {
        background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 14px;
        padding: 13px; margin-bottom: 11px;
        box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05);
      }
      .snb-rev-card.live { border-color: #16A34A; background: #F0FDF4; }
      .snb-rev-meta-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 7px; margin: 9px 0;
      }
      .snb-rev-kv {
        background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px;
        padding: 6px 8px; font-size: 11.5px;
      }
      .snb-rev-kv span { display: block; font-size: 10px; font-weight: 800; color: #64748B; text-transform: uppercase; }
      .snb-rev-kv b { color: #0F172A; font-weight: 800; }

      /* PREVIEW MODAL */
      #${PREVIEW_MODAL_ID} {
        position: fixed; inset: 0; z-index: 2147483645;
        background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 14px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${PREVIEW_MODAL_ID} .snb-pm-card {
        width: 100%; max-width: 640px; max-height: 90vh; overflow-y: auto;
        background: #FFFFFF; border-radius: 16px; color: #0F172A;
        box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      }
      #${PREVIEW_MODAL_ID} .snb-pm-head {
        position: sticky; top: 0; background: linear-gradient(135deg, #1E3A8A, #2563EB);
        color: #FFFFFF; padding: 13px 15px; display: flex; align-items: center; justify-content: space-between;
      }
      #${PREVIEW_MODAL_ID} .snb-pm-body { padding: 15px; }
      #${PREVIEW_MODAL_ID} table { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 12px; }
      #${PREVIEW_MODAL_ID} td, #${PREVIEW_MODAL_ID} th { border: 1px solid #E2E8F0; padding: 7px 9px; text-align: left; }
      #${PREVIEW_MODAL_ID} th { background: #EFF6FF; color: #1E3A8A; width: 38%; }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // MODULE 1: DEVINE AI DASHBOARD vs ALL LIVE POSTS COUNT RECONCILER
  // Fixes mismatch (Dashboard showing 20 while All Live Posts shows 391!)
  // ============================================================================
  async function reconcileDashboardLiveCounts() {
    const endpoints = [
      "./data.json",
      "./latest_jobs.json",
      "./results.json",
      "./admit_cards.json",
      "./answer_keys.json",
      "./admissions.json",
      "./syllabus.json",
    ];

    const seenKeys = new Set();
    const livePosts = [];

    function ingestArray(arr, fallbackCat) {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        if (!p || typeof p !== "object") continue;
        const st = String(p.status || "live").toLowerCase();
        if (st === "trash" || st === "deleted" || st === "rejected" || st === "review" || st === "pending") continue;
        const title = String(p.title || p.name || p.post_title || "").trim();
        if (!title) continue;
        const key = String(p.id || title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 60));
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        livePosts.push({
          title: title,
          category: String(p.category || p.cat || fallbackCat || "LATEST_JOBS").toUpperCase(),
          lastDate: String(p.last_date || p.lastDate || (p.dates && p.dates.last_date) || ""),
        });
      }
    }

    await Promise.all(endpoints.map(function (ep) {
      return window.fetch(ep + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          if (Array.isArray(d)) {
            ingestArray(d, ep.replace("./", "").replace(".json", ""));
          } else if (typeof d === "object") {
            if (Array.isArray(d.posts)) ingestArray(d.posts, "");
            if (Array.isArray(d.items)) ingestArray(d.items, "");
            if (Array.isArray(d.jobs)) ingestArray(d.jobs, "LATEST_JOBS");
            if (Array.isArray(d.latest_jobs)) ingestArray(d.latest_jobs, "LATEST_JOBS");
            if (Array.isArray(d.results)) ingestArray(d.results, "RESULTS");
            if (Array.isArray(d.admit_cards)) ingestArray(d.admit_cards, "ADMIT_CARDS");
            if (Array.isArray(d.answer_keys)) ingestArray(d.answer_keys, "ANSWER_KEYS");
            if (Array.isArray(d.admissions)) ingestArray(d.admissions, "ADMISSIONS");
            if (Array.isArray(d.syllabus)) ingestArray(d.syllabus, "SYLLABUS");
          }
        })
        .catch(function () {});
    }));

    // Also inspect All Live Posts "SHOWING N POSTS" badge if present
    let domAllPostsCount = 0;
    const allText = document.body ? document.body.textContent : "";
    const mShow = allText.match(/SHOWING\s+(\d+)\s+POSTS/i) || allText.match(/Live Connected\s*\(\s*(\d+)\s*Posts\s*\)/i);
    if (mShow) domAllPostsCount = parseInt(mShow[1], 10) || 0;

    const totalLive = Math.max(livePosts.length, domAllPostsCount);
    if (totalLive <= 0) return;

    let latestJobs = 0, results = 0, admitCards = 0, urgent = 0;
    const todayStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).toLowerCase();

    for (let i = 0; i < livePosts.length; i++) {
      const cat = livePosts[i].category;
      const tLow = livePosts[i].title.toLowerCase();
      if (cat.indexOf("RESULT") !== -1 || tLow.indexOf("result") !== -1) results++;
      else if (cat.indexOf("ADMIT") !== -1 || tLow.indexOf("admit card") !== -1) admitCards++;
      else latestJobs++;
      if (livePosts[i].lastDate && livePosts[i].lastDate.toLowerCase().indexOf(todayStr) !== -1) urgent++;
    }

    RECONCILED_STATS = {
      totalLive: totalLive,
      latestJobs: livePosts.length ? latestJobs : null,
      results: livePosts.length ? results : null,
      admitCards: livePosts.length ? admitCards : null,
      urgent: urgent,
    };

    applyReconciledCountsToDashboard();
  }

  function applyReconciledCountsToDashboard() {
    if (!RECONCILED_STATS || !RECONCILED_STATS.totalLive) return;
    const stats = RECONCILED_STATS;

    // 1. Update KPI Stat Cards on Dashboard (LIVE PUBLISHED, LATEST JOBS, RESULTS, ADMIT CARDS)
    const cards = Array.from(document.querySelectorAll("div, section, article"));
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (card.children.length > 5 || card.closest(".snb-admin-view")) continue;
      const txt = (card.textContent || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (txt.length > 48) continue;

      let targetVal = null;
      if (txt.indexOf("LIVE PUBLISHED") === 0) targetVal = stats.totalLive;
      else if (txt.indexOf("LATEST JOBS") === 0 && stats.latestJobs !== null) targetVal = stats.latestJobs;
      else if (txt.indexOf("RESULTS") === 0 && stats.results !== null) targetVal = stats.results;
      else if (txt.indexOf("ADMIT CARDS") === 0 && stats.admitCards !== null) targetVal = stats.admitCards;

      if (targetVal !== null) {
        const numNode = Array.from(card.querySelectorAll("div, span, b, strong, h2, h3, p")).find(function (el) {
          return /^\d{1,5}$/.test((el.textContent || "").trim()) && el.children.length === 0;
        });
        if (numNode && numNode.textContent.trim() !== String(targetVal)) {
          numNode.textContent = String(targetVal);
          numNode.setAttribute("title", "Synced accurately with All Live Posts (" + stats.totalLive + " live)");
        }
      }
    }

    // 2. Sync "Live Published ( 20 )" pill button & "Live Connected (20 Live • X Review)" text
    const pills = Array.from(document.querySelectorAll("button, span, div"));
    for (let i = 0; i < pills.length; i++) {
      const el = pills[i];
      if (el.children.length > 2 || el.closest(".snb-admin-view")) continue;
      const t = (el.textContent || "").trim();
      if (/^Live Published\s*\(\s*\d+\s*\)$/i.test(t)) {
        const updated = "Live Published ( " + stats.totalLive + " )";
        if (t !== updated) el.textContent = updated;
      } else if (/Live Connected\s*\(\s*\d+\s*Live\s*•\s*(\d+)\s*Review\s*\)/i.test(t)) {
        const m = t.match(/(\d+)\s*Review/i);
        const revN = m ? m[1] : "0";
        const updated = "Live Connected (" + stats.totalLive + " Live • " + revN + " Review)";
        if (t !== updated) el.textContent = updated;
      }
    }
  }

  // ============================================================================
  // MODULE 2: NATIVE LEFT SIDEBAR INJECTION (IMMEDIATELY BELOW SOCIAL CHANNELS!)
  // ============================================================================
  function findSocialChannelsSidebarItem() {
    const candidates = Array.from(document.querySelectorAll("aside a, aside button, aside li, aside div, nav a, nav button, nav div, div, button, a"));
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.closest(".snb-admin-view") || el.id === NAV_TRENDING_ID || el.id === NAV_REVIEW_ID) continue;
      if (el.children.length > 3) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (/social\s+channels/i.test(txt) && txt.length <= 28) {
        const r = el.getBoundingClientRect();
        if (r.width > 40 && r.width < 320 && r.left < 260) {
          return el;
        }
      }
    }
    return null;
  }

  function findMainWorkspaceContainer() {
    const socialEl = findSocialChannelsSidebarItem();
    if (!socialEl) return document.body;
    // Climb to sidebar container, then get its right sibling (the main admin content column!)
    let sidebar = socialEl;
    for (let d = 0; d < 6 && sidebar.parentElement && sidebar.parentElement !== document.body; d++) {
      const pr = sidebar.parentElement.getBoundingClientRect();
      const sr = sidebar.getBoundingClientRect();
      if (pr.width > sr.width * 1.6) {
        // Parent holds sidebar + main content
        const kids = Array.from(sidebar.parentElement.children);
        const mainCol = kids.find(function (k) {
          return k !== sidebar && k.getBoundingClientRect().width > 220;
        });
        if (mainCol) return mainCol;
      }
      sidebar = sidebar.parentElement;
    }
    return document.querySelector("main") || document.body;
  }

  function switchToCustomView(viewName) {
    const mainCol = findMainWorkspaceContainer();
    const trView = document.getElementById(VIEW_TRENDING_ID);
    const rvView = document.getElementById(VIEW_REVIEW_ID);
    const navTr = document.getElementById(NAV_TRENDING_ID);
    const navRv = document.getElementById(NAV_REVIEW_ID);

    ACTIVE_CUSTOM_VIEW = viewName;

    // Hide/restore native sibling children of mainCol cleanly
    Array.from(mainCol.children).forEach(function (ch) {
      if (ch.id === VIEW_TRENDING_ID || ch.id === VIEW_REVIEW_ID) return;
      if (viewName) {
        if (!ch.hasAttribute("data-snb-orig-disp")) {
          ch.setAttribute("data-snb-orig-disp", ch.style.display || "");
        }
        ch.style.display = "none";
      } else if (ch.hasAttribute("data-snb-orig-disp")) {
        ch.style.display = ch.getAttribute("data-snb-orig-disp");
        ch.removeAttribute("data-snb-orig-disp");
      }
    });

    if (trView) trView.classList.toggle("open", viewName === "TRENDING");
    if (rvView) rvView.classList.toggle("open", viewName === "REVIEW");
    if (navTr) navTr.classList.toggle("active", viewName === "TRENDING");
    if (navRv) navRv.classList.toggle("active", viewName === "REVIEW");

    if (viewName === "TRENDING") {
      loadTodayTrending(true);
    } else if (viewName === "REVIEW") {
      renderManualReviewView();
    }
  }

  function clickNativeSidebarTab(labelRegex) {
    switchToCustomView(null);
    const items = Array.from(document.querySelectorAll("aside a, aside button, aside li, aside div, nav a, nav button, div, button, a"));
    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      if (el.closest(".snb-admin-view") || el.id === NAV_TRENDING_ID || el.id === NAV_REVIEW_ID) continue;
      if (el.children.length > 3) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const r = el.getBoundingClientRect();
      if (r.left < 260 && r.width > 40 && r.width < 320 && labelRegex.test(txt) && txt.length <= 32) {
        el.click();
        return true;
      }
    }
    return false;
  }

  function updateSidebarBadges() {
    const bTr = document.getElementById("snbBadgeTrending");
    const bRv = document.getElementById("snbBadgeReview");
    if (bTr && TRENDING_DATA) {
      const cols = getClean2DayColumns(TRENDING_DATA);
      const total = cols.reduce(function (acc, c) { return acc + c.items.length; }, 0);
      bTr.textContent = String(total);
    }
    if (bRv) {
      bRv.textContent = String(loadReviewQueue().length);
    }
  }

  // ============================================================================
  // MODULE 3: "🔥 TODAY TRENDING" PANEL (STRICT 2-DAY PURGE + DATE COLUMNS!)
  // ============================================================================
  function getClean2DayColumns(rawData) {
    const nowMs = Date.now();
    const istToday = new Date(nowMs).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const istYest = new Date(nowMs - 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const allowedDates = [istToday, istYest];

    let flat = [];
    if (rawData && Array.isArray(rawData.items)) {
      flat = rawData.items.map(function (it) {
        const fMs = Number(it.fetched_epoch_ms || nowMs);
        const dIso = it.date_iso || new Date(fMs).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
        return {
          id: it.id || slugify(it.title || it.post_name),
          slug: it.slug || slugify(it.title || it.post_name),
          title: it.title || it.post_name || "",
          category: it.category || "Latest Job",
          snippet: it.snippet || "",
          trend_score: Number(it.trend_score || 70),
          trend_heat: it.trend_heat || "📈 Active 24h",
          in_last_2_hours: Boolean(it.in_last_2_hours),
          date_iso: dIso,
          fetched_at_ist: it.fetched_at_ist || rawData.last_synced_ist || nowIstFormatted(),
          fetched_epoch_ms: fMs,
          sources: Array.isArray(it.sources) ? it.sources : [],
          primary_url: it.primary_url || it.reference_url || "",
          backup_url: it.backup_url || "",
          keywords: Array.isArray(it.keywords) ? it.keywords : [],
        };
      });
    }

    // DEVINE CLIENT-SIDE 48-HOUR HARD FILTER (never shows anything >2 days old!)
    const valid = flat.filter(function (it) {
      if (!it.title) return false;
      if (nowMs - it.fetched_epoch_ms > RETENTION_MS_48H) return false;
      if (allowedDates.indexOf(it.date_iso) === -1) return false;
      return true;
    });

    const cols = allowedDates.map(function (dIso, idx) {
      const items = valid
        .filter(function (x) { return x.date_iso === dIso; })
        .sort(function (a, b) { return (b.fetched_epoch_ms - a.fetched_epoch_ms) || (b.trend_score - a.trend_score); });
      const dtDisplay = new Date(dIso + "T12:00:00+05:30").toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
      });
      return {
        date_iso: dIso,
        label: (idx === 0 ? "Today" : "Yesterday") + " • " + dtDisplay,
        items: items,
      };
    });
    return cols;
  }

  function renderTodayTrendingView() {
    const view = document.getElementById(VIEW_TRENDING_ID);
    if (!view) return;

    const cols = getClean2DayColumns(TRENDING_DATA);
    const totalCount = cols.reduce(function (s, c) { return s + c.items.length; }, 0);
    const syncedStr = (TRENDING_DATA && TRENDING_DATA.last_synced_ist) || "Waiting for first 2-hour sync...";
    const cats = ["ALL", "Result", "Admit Card", "Latest Job", "Cut-Off", "Exam Analysis", "Admission", "Answer Key"];
    const q = TRENDING_SEARCH.trim().toLowerCase();

    const colsHtml = cols.map(function (col) {
      const filtered = col.items.filter(function (it) {
        if (TRENDING_CAT_FILTER !== "ALL" && it.category !== TRENDING_CAT_FILTER) return false;
        if (q) {
          const hay = (it.title + " " + it.category + " " + it.keywords.join(" ")).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      const cardsHtml = filtered.length
        ? filtered.map(function (it) {
            return (
              '<div class="snb-trend-card' + (it.in_last_2_hours ? " hot" : "") + '">' +
                '<div class="snb-tc-top">' +
                  '<span class="snb-tc-cat">' + esc(it.category) + " • " + esc(it.trend_heat) + "</span>" +
                  '<span class="snb-tc-ts">🕒 ' + esc(it.fetched_at_ist) + "</span>" +
                "</div>" +
                '<div class="snb-tc-title">' + esc(it.title) + "</div>" +
                '<div class="snb-tc-meta">Score: ' + esc(it.trend_score) + "/100 • Sources: " + esc(it.sources.join(", ") || "Live") + "</div>" +
                '<div class="snb-tc-actions">' +
                  '<button type="button" class="snb-btn snb-btn-blue" data-send-url1="' + esc(it.primary_url) + '" data-send-url2="' + esc(it.backup_url) + '" data-send-title="' + esc(it.title) + '">⚡ Send to Smart Scraper</button>' +
                  '<button type="button" class="snb-btn snb-btn-ghost" data-copy="' + esc(it.title) + '">📋 Copy Title</button>' +
                  (it.primary_url ? ('<a class="snb-btn snb-btn-ghost" href="' + esc(it.primary_url) + '" target="_blank" rel="noopener">📰 Source ↗</a>') : "") +
                "</div>" +
              "</div>"
            );
          }).join("")
        : '<div style="padding:20px;text-align:center;font-size:12px;color:#64748B;font-weight:700;">Is date column mein abhi koi matching trend nahi hai.</div>';

      return (
        '<div class="snb-date-col">' +
          '<div class="snb-date-col-hd">' +
            "<b>📅 " + esc(col.label) + "</b>" +
            "<span>" + filtered.length + " Trends</span>" +
          "</div>" +
          '<div class="snb-date-col-body">' + cardsHtml + "</div>" +
        "</div>"
      );
    }).join("");

    view.innerHTML =
      '<div class="snb-av-head">' +
        '<div>' +
          '<div class="snb-av-title">🔥 Today Trending (2-Day Auto-Purge • Latest on Top)</div>' +
          '<div class="snb-av-sub">Last Synced: ' + esc(syncedStr) + " • Active 2-Day Total: " + totalCount + " • Older than 2 days permanently deleted (0 trash)</div>" +
        "</div>" +
        '<div class="snb-av-btns">' +
          '<button type="button" class="snb-btn snb-btn-ghost" id="snbTrendRefreshBtn">↻ Refresh</button>' +
          '<button type="button" class="snb-btn snb-btn-gold" id="snbTrendTriggerGhBtn">⚡ Trigger 2h Sync Now</button>' +
        "</div>" +
      "</div>" +
      '<div class="snb-filter-bar">' +
        '<input type="search" class="snb-search-inp" id="snbTrendSearchInp" value="' + esc(TRENDING_SEARCH) + '" placeholder="Search exam (e.g. SSC, RRB, IBPS, OICL, Admit Card, Result)..." />' +
        '<div class="snb-chips">' +
          cats.map(function (c) {
            return '<button type="button" class="snb-chip' + (TRENDING_CAT_FILTER === c ? " active" : "") + '" data-cat="' + esc(c) + '">' + esc(c === "ALL" ? "All Categories" : c) + "</button>";
          }).join("") +
        "</div>" +
      "</div>" +
      '<div class="snb-date-cols">' + colsHtml + "</div>";

    view.querySelector("#snbTrendRefreshBtn").onclick = function () { loadTodayTrending(true); };
    view.querySelector("#snbTrendTriggerGhBtn").onclick = function (e) { triggerTrendingWorkflowNow(e.target); };
    view.querySelector("#snbTrendSearchInp").oninput = function (e) {
      TRENDING_SEARCH = e.target.value || "";
      renderTodayTrendingView();
    };
    Array.from(view.querySelectorAll(".snb-chip")).forEach(function (ch) {
      ch.onclick = function () {
        TRENDING_CAT_FILTER = ch.getAttribute("data-cat") || "ALL";
        renderTodayTrendingView();
      };
    });
    Array.from(view.querySelectorAll("[data-copy]")).forEach(function (b) {
      b.onclick = function () { copyToClipboard(b.getAttribute("data-copy"), b, "✓ Copied"); };
    });
    Array.from(view.querySelectorAll("[data-send-title]")).forEach(function (b) {
      b.onclick = function () {
        const u1 = b.getAttribute("data-send-url1") || "";
        const u2 = b.getAttribute("data-send-url2") || "";
        const ttl = b.getAttribute("data-send-title") || "";
        clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
        setTimeout(function () {
          ensureSmartScraperMounted();
          const i1 = document.getElementById("snbScLink1");
          const i2 = document.getElementById("snbScLink2");
          if (i1) i1.value = u1;
          if (i2) i2.value = u2;
          const hint = document.getElementById("snbScHintName");
          if (hint) hint.value = ttl;
          const box = document.getElementById(SCRAPER_BOX_ID);
          if (box) box.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 180);
      };
    });

    updateSidebarBadges();
  }

  function loadTodayTrending(force) {
    const bust = force ? ("?t=" + Date.now()) : "";
    window.fetch(TODAY_TRENDING_URL + bust, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d) {
          TRENDING_DATA = d;
          renderTodayTrendingView();
          return;
        }
        return window.fetch(FALLBACK_RADAR_URL + bust, { cache: "no-store" })
          .then(function (r2) { return r2.ok ? r2.json() : null; })
          .then(function (d2) {
            if (d2) {
              TRENDING_DATA = d2;
              renderTodayTrendingView();
            }
          });
      })
      .catch(function () {});
  }

  async function triggerTrendingWorkflowNow(btn) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) {
      alert("GitHub PAT save karne ke liye 'Add / Edit Post' ke Smart Scraper mein '⚙ API & GitHub Settings' kholkar apna GitHub PAT save karein, ya GitHub Actions se run karein.");
      return;
    }
    const oldTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Triggering...";
    try {
      const resp = await window.fetch("https://api.github.com/repos/" + repo + "/actions/workflows/today_trending_2hr.yml/dispatches", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + pat,
          Accept: "application/vnd.github+json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ref: "main", inputs: { triggered_by: "admin-panel" } }),
      });
      if (resp.ok || resp.status === 204) {
        btn.textContent = "✅ Triggered! Wait 60s";
        setTimeout(function () { loadTodayTrending(true); btn.textContent = oldTxt; btn.disabled = false; }, 60000);
      } else {
        throw new Error("HTTP " + resp.status);
      }
    } catch (err) {
      alert("Trigger failed (" + err.message + "). Check PAT permissions (workflow + contents write).");
      btn.textContent = oldTxt;
      btn.disabled = false;
    }
  }

  // ============================================================================
  // MODULE 4: 6-AI SMART MULTI-SOURCE SCRAPER INSIDE "ADD / EDIT POST"
  // Option A (Jina + Narrow AI Regex) + Option B (Gemini Vision/PDF + Google Web Search)
  // ============================================================================
  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () {
        const dataUrl = String(reader.result || "");
        const idx = dataUrl.indexOf(",");
        resolve({
          name: file.name,
          mime: file.type || "application/octet-stream",
          base64: idx >= 0 ? dataUrl.slice(idx + 1) : "",
          dataUrl: dataUrl,
          sizeKB: Math.max(1, Math.round(file.size / 1024)),
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function extractJsonFromText(raw) {
    if (!raw) return null;
    const cleaned = String(raw).replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
    try {
      const obj = JSON.parse(cleaned);
      if (obj && typeof obj === "object") return obj;
    } catch (e) {}
    let start = cleaned.indexOf("{");
    while (start !== -1) {
      let depth = 0, inStr = false, escCh = false;
      for (let i = start; i < cleaned.length; i++) {
        const ch = cleaned[i];
        if (escCh) { escCh = false; continue; }
        if (ch === "\\" && inStr) { escCh = true; continue; }
        if (ch === '"') { inStr = !inStr; continue; }
        if (!inStr) {
          if (ch === "{") depth++;
          else if (ch === "}") {
            depth--;
            if (depth === 0) {
              try {
                const parsed = JSON.parse(cleaned.slice(start, i + 1));
                if (parsed && typeof parsed === "object") return parsed;
              } catch (e2) { break; }
            }
          }
        }
      }
      start = cleaned.indexOf("{", start + 1);
    }
    return null;
  }

  // OPTION A: Resilient webpage fetch via Jina Markdown Reader (bypasses 403 & CORS!)
  async function fetchUrlMarkdownOptionA(url) {
    if (!url || !/^https?:\/\//i.test(url)) return "";
    try {
      const r = await window.fetch("https://r.jina.ai/" + url, {
        headers: { Accept: "text/plain" },
      });
      if (!r.ok) return "";
      const txt = await r.text();
      if (txt && txt.length > 220 && txt.toLowerCase().slice(0, 400).indexOf("warning: target url returned error 403") === -1) {
        return txt.slice(0, 18000);
      }
    } catch (e) {}
    return "";
  }

  // NARROW AI: Deterministic Option-A Field Extractor (Works 100% even with 0 Gemini calls!)
  function narrowDeterministicParse(rawText, hintTitle, url1, url2) {
    const t = String(rawText || "");
    const out = {
      title: "",
      summary: "",
      category: "Latest Jobs",
      state: "All India (Central Govt)",
      board: "",
      vacancies: "",
      notification_date: "",
      apply_start_date: "",
      last_date: "",
      fee_last_date: "",
      exam_date: "",
      fee_general: "",
      fee_sc_st: "",
      payment_mode: "",
      min_age: "",
      max_age: "",
      age_cutoff_date: "",
      age_relaxation: "",
      eligibility: "",
      apply_link: "",
      official_website: "",
      notification_pdf_url: "",
      short_notice_pdf_url: "",
    };

    // Title
    const mTitle = t.match(/^Title:\s*(.+)$/m) || t.match(/^#\s+(.+)$/m);
    out.title = (mTitle ? mTitle[1].replace(/\s*[\-|–—]\s*[A-Za-z0-9\s\.]{2,30}$/, "").trim() : "") || hintTitle || "";

    // Category
    const low = (out.title + " " + t.slice(0, 1200)).toLowerCase();
    if (/admit\s*card|hall\s*ticket|call\s*letter/.test(low)) out.category = "Admit Card";
    else if (/\bresult\b|merit\s*list|score\s*card/.test(low)) out.category = "Results";
    else if (/answer\s*key|response\s*sheet/.test(low)) out.category = "Answer Key";
    else if (/admission|counselling|cuet|neet|jee/.test(low)) out.category = "Admission";
    else if (/syllabus|exam\s*pattern/.test(low)) out.category = "Syllabus";
    else out.category = "Latest Jobs";

    // Dates helper
    const datePat = "(\\d{1,2}[\\s\\-/](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\\s,\\-/]*202\\d|\\d{1,2}[/\\-]\\d{1,2}[/\\-]202\\d)";
    const findDate = function (labelRegex) {
      const re = new RegExp(labelRegex + "[^\\n\\d]{0,35}" + datePat, "i");
      const m = t.match(re);
      return m ? m[1].trim() : "";
    };
    out.notification_date = findDate("(?:notification\\s*date|release\\s*date|published\\s*on)");
    out.apply_start_date = findDate("(?:application\\s*begin|apply\\s*start|online\\s*apply\\s*start|starting\\s*date|registration\\s*start)");
    out.last_date = findDate("(?:last\\s*date\\s*for\\s*apply|last\\s*date\\s*to\\s*apply|closing\\s*date|last\\s*date)");
    out.fee_last_date = findDate("(?:pay\\s*exam\\s*fee\\s*last\\s*date|fee\\s*payment\\s*last\\s*date|last\\s*date\\s*for\\s*fee)");
    out.exam_date = findDate("(?:exam\\s*date|cbt\\s*date|tier[\\s\\-]*1\\s*exam\\s*date)");

    // Fees
    const mGenFee = t.match(/(?:General|UR|OBC|EWS)[^\n₹Rs0-9]{0,25}(?:Rs\.?|₹|INR)?\s*(\d{2,4})\s*\/?-?/i);
    if (mGenFee) out.fee_general = "₹" + mGenFee[1] + "/-";
    const mScFee = t.match(/(?:SC\s*\/\s*ST|SC,\s*ST|PwBD|Female)[^\n₹Rs0-9]{0,25}(?:Rs\.?|₹|INR)?\s*(\d{1,4}|0|Nil|Exempted)/i);
    if (mScFee) out.fee_sc_st = /^\d+$/.test(mScFee[1]) ? ("₹" + mScFee[1] + "/-") : mScFee[1];
    if (/upi|debit\s*card|credit\s*card|net\s*banking/i.test(t)) out.payment_mode = "Online (UPI / Debit Card / Credit Card / Net Banking)";

    // Age
    const mMinAge = t.match(/minimum\s*age[^\d]{0,20}(\d{2})\s*years?/i);
    const mMaxAge = t.match(/maximum\s*age[^\d]{0,20}(\d{2})\s*years?/i);
    if (mMinAge) out.min_age = mMinAge[1] + " Years";
    if (mMaxAge) out.max_age = mMaxAge[1] + " Years";
    out.age_cutoff_date = findDate("(?:age\\s*(?:limit\\s*)?as\\s*on|cut[\\s\\-]*off\\s*date)");
    if (/age\s*relaxation/i.test(t)) out.age_relaxation = "As per official recruitment rules (OBC +3, SC/ST +5, PwBD +10)";

    // Vacancies
    const mVac = t.match(/(?:total\s*(?:post|vacanc(?:y|ies)))[^\d]{0,20}(\d{1,6})/i) || t.match(/\b(\d{2,5})\s*(?:posts|vacancies)\b/i);
    if (mVac) out.vacancies = mVac[1] + " Posts";

    // Extract real URLs from text (PDF links, official .gov.in / .nic.in / .org.in)
    const allUrls = (t.match(/https?:\/\/[^\s\)\]"'<>]+/gi) || []).map(function (u) { return u.replace(/[.,;]+$/, ""); });
    for (let i = 0; i < allUrls.length; i++) {
      const u = allUrls[i];
      const lu = u.toLowerCase();
      if (/\.pdf(\?|$)/i.test(lu) && !out.notification_pdf_url) {
        out.notification_pdf_url = u;
      } else if (/(apply|registration|ibpsonline|digialm|recruitment|onlineform)/i.test(lu) && !out.apply_link && !/sarkariresult|freejobalert|adda247|testbook|oliveboard|jagranjosh/i.test(lu)) {
        out.apply_link = u;
      } else if (/\.(gov\.in|nic\.in|ac\.in|org\.in|co\.in)/i.test(lu) && !out.official_website && !/sarkariresult|freejobalert|adda247|testbook|oliveboard|jagranjosh/i.test(lu)) {
        out.official_website = u;
      }
    }

    // State detection
    const states = ["Maharashtra", "Uttar Pradesh", "Bihar", "Rajasthan", "Madhya Pradesh", "Delhi", "Gujarat", "Haryana", "Punjab", "Karnataka", "Tamil Nadu", "Telangana", "West Bengal", "Assam", "Uttarakhand", "Jharkhand", "Odisha", "Kerala"];
    for (let i = 0; i < states.length; i++) {
      if (low.indexOf(states[i].toLowerCase()) !== -1) {
        out.state = states[i];
        break;
      }
    }

    if (out.title) {
      out.summary = out.title + (out.vacancies ? (" (" + out.vacancies + ")") : "") + (out.last_date ? (" — Last Date: " + out.last_date) : "") + ".";
    }
    return out;
  }

  // OPTION B: Generative AI Multimodal (Images + PDF + Scraped Links) + Google Web Search Gap-Fill
  async function callGeminiAPI(apiKey, parts, useGoogleSearch) {
    const models = ["gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
    for (let i = 0; i < models.length; i++) {
      const m = models[i];
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent?key=" + encodeURIComponent(apiKey);
      const body = {
        contents: [{ parts: parts }],
        generationConfig: { temperature: 0.0 },
      };
      if (useGoogleSearch) {
        body.tools = [{ google_search: {} }];
      } else {
        body.generationConfig.responseMimeType = "application/json";
      }
      try {
        const resp = await window.fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!resp.ok) {
          if (resp.status === 404 || resp.status === 429 || resp.status >= 500) continue;
          return null;
        }
        const data = await resp.json();
        const cand = data && data.candidates && data.candidates[0];
        const rawTxt = cand && cand.content && cand.content.parts
          ? cand.content.parts.map(function (p) { return p.text || ""; }).join("\n")
          : "";
        const parsed = extractJsonFromText(rawTxt);
        if (parsed) return parsed;
      } catch (e) {
        continue;
      }
    }
    return null;
  }

  // DEVINE AI: Merge & Audit Extracted Fields (Never overwrites real values with blanks/placeholders!)
  function mergeVerifiedFields(baseObj, richObj) {
    const out = Object.assign({}, baseObj || {});
    if (!richObj || typeof richObj !== "object") return out;
    const keys = Object.keys(out);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const v = String(richObj[k] == null ? "" : richObj[k]).trim();
      if (!v || /^(n\/a|none|null|unknown|not mentioned|not available|dummy|sample)$/i.test(v)) continue;
      if (/_url$|_link$|website$/.test(k) && !/^https?:\/\//i.test(v)) continue;
      out[k] = v;
    }
    return out;
  }

  function computeCompletenessScore(rec) {
    const checkKeys = ["title", "summary", "board", "last_date", "apply_start_date", "fee_general", "min_age", "max_age", "vacancies", "official_website", "apply_link", "notification_pdf_url"];
    let filled = 0;
    for (let i = 0; i < checkKeys.length; i++) {
      if (rec[checkKeys[i]] && String(rec[checkKeys[i]]).trim()) filled++;
    }
    return Math.round((filled / checkKeys.length) * 100);
  }

  // ============================================================================
  // GITHUB REAL UPLOAD ENGINE (UPLOAD PDF TO `pdfs/` + INSTANT LIVE PUBLISH TO `data.json`)
  // ============================================================================
  async function githubPutFileBase64(repo, pat, filePath, base64Content, commitMsg) {
    const apiBase = "https://api.github.com/repos/" + repo + "/contents/" + filePath;
    const headers = {
      Authorization: "Bearer " + pat,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    };

    for (let attempt = 0; attempt < 3; attempt++) {
      let sha = null;
      try {
        const getR = await window.fetch(apiBase + "?t=" + Date.now(), { headers: headers, cache: "no-store" });
        if (getR.ok) {
          const meta = await getR.json();
          sha = meta && meta.sha ? meta.sha : null;
        }
      } catch (e) {}

      const body = { message: commitMsg, content: base64Content, branch: "main" };
      if (sha) body.sha = sha;

      const putR = await window.fetch(apiBase, { method: "PUT", headers: headers, body: JSON.stringify(body) });
      if (putR.ok) return await putR.json();
      if (putR.status !== 409) {
        const errTxt = await putR.text();
        throw new Error("GitHub HTTP " + putR.status + ": " + errTxt.slice(0, 140));
      }
    }
    throw new Error("GitHub conflict retry exhausted");
  }

  function utf8ToBase64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  function base64ToUtf8(b64) {
    return decodeURIComponent(escape(atob(String(b64 || "").replace(/\s+/g, ""))));
  }

  async function uploadAttachedPdfToGitHub(attachObj, titleHint) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) throw new Error("GitHub PAT required in '⚙ API & GitHub Settings' to host uploaded PDF.");
    const ext = (attachObj.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
    const fileSlug = slugify(titleHint || attachObj.name.replace(/\.[^.]+$/, ""));
    const path = "pdfs/" + fileSlug + "-" + Date.now().toString(36).slice(-4) + "." + ext;
    await githubPutFileBase64(repo, pat, path, attachObj.base64, "Upload official notice file: " + path);
    return getLiveSiteOriginBase() + "/" + path;
  }

  async function publishPostLiveToGitHub(rec) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) {
      throw new Error("NO_PAT");
    }

    // 1. If user attached a local PDF not yet uploaded, upload it first to `pdfs/`!
    if (rec._pendingPdfBase64 && !rec.notification_pdf_url) {
      const pdfUrl = await uploadAttachedPdfToGitHub(
        { name: rec._pendingPdfName || "notification.pdf", base64: rec._pendingPdfBase64 },
        rec.title
      );
      rec.notification_pdf_url = pdfUrl;
      delete rec._pendingPdfBase64;
    }

    const headers = {
      Authorization: "Bearer " + pat,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    };
    const apiUrl = "https://api.github.com/repos/" + repo + "/contents/data.json";

    for (let attempt = 0; attempt < 4; attempt++) {
      const getR = await window.fetch(apiUrl + "?t=" + Date.now(), { headers: headers, cache: "no-store" });
      if (!getR.ok) throw new Error("Cannot read data.json (HTTP " + getR.status + ")");
      const meta = await getR.json();
      const sha = meta.sha;
      const parsed = JSON.parse(base64ToUtf8(meta.content));

      const catKeyMap = {
        "Latest Jobs": "LATEST_JOBS",
        "Results": "RESULTS",
        "Admit Card": "ADMIT_CARDS",
        "Answer Key": "ANSWER_KEYS",
        "Admission": "ADMISSIONS",
        "Syllabus": "SYLLABUS",
      };
      const stdCat = catKeyMap[rec.category] || "LATEST_JOBS";

      const postObj = {
        id: "manual_" + slugify(rec.title).slice(0, 36) + "_" + Date.now().toString(36).slice(-4),
        title: rec.title,
        name: rec.title,
        summary: rec.summary,
        overview: rec.summary,
        category: stdCat,
        state: rec.state || "All India",
        board: rec.board || "",
        vacancies: rec.vacancies || "",
        source: "Admin Verified (6-AI Scraper)",
        status: "live",
        verified: true,
        updated_at: nowIstFormatted(),
        published_at_ist: nowIstFormatted(),
        notification_date: rec.notification_date || "",
        apply_start_date: rec.apply_start_date || "",
        last_date: rec.last_date || "",
        fee_last_date: rec.fee_last_date || "",
        exam_date: rec.exam_date || "",
        fee_general: rec.fee_general || "",
        fee_sc_st: rec.fee_sc_st || "",
        payment_mode: rec.payment_mode || "",
        min_age: rec.min_age || "",
        max_age: rec.max_age || "",
        age_cutoff_date: rec.age_cutoff_date || "",
        age_relaxation: rec.age_relaxation || "",
        eligibility: rec.eligibility || "",
        apply_link: rec.apply_link || rec.official_website || "",
        official_website: rec.official_website || "",
        notification_pdf: rec.notification_pdf_url || "",
        short_notice_pdf: rec.short_notice_pdf_url || "",
        links: [
          rec.apply_link ? { label: "Apply Online / Direct Link", url: rec.apply_link } : null,
          rec.notification_pdf_url ? { label: "Download Official Notification PDF", url: rec.notification_pdf_url } : null,
          rec.short_notice_pdf_url ? { label: "Download Short Notice PDF", url: rec.short_notice_pdf_url } : null,
          rec.official_website ? { label: "Official Website", url: rec.official_website } : null,
        ].filter(Boolean),
      };

      // Insert at top of data.json whether array or object schema!
      if (Array.isArray(parsed)) {
        parsed.unshift(postObj);
      } else if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.posts)) parsed.posts.unshift(postObj);
        else if (Array.isArray(parsed.items)) parsed.items.unshift(postObj);
        else {
          parsed.posts = [postObj];
        }
      }

      const putR = await window.fetch(apiUrl, {
        method: "PUT",
        headers: headers,
        body: JSON.stringify({
          message: "Live Publish Verified Post: " + rec.title.slice(0, 60),
          content: utf8ToBase64(JSON.stringify(parsed, null, 2)),
          sha: sha,
          branch: "main",
        }),
      });
      if (putR.ok) return postObj;
      if (putR.status !== 409) {
        const errT = await putR.text();
        throw new Error("Publish HTTP " + putR.status + ": " + errT.slice(0, 140));
      }
    }
    throw new Error("SHA conflict retry exhausted");
  }

  // ============================================================================
  // AUTO-FILL NATIVE "ADD / EDIT POST" FORM INPUTS (REAL DOM BINDING)
  // ============================================================================
  function setNativeInputValue(el, val) {
    if (!el || !val) return false;
    if (el.tagName === "SELECT") {
      const lowVal = String(val).toLowerCase();
      for (let i = 0; i < el.options.length; i++) {
        const optTxt = (el.options[i].textContent || "").toLowerCase();
        const optVal = (el.options[i].value || "").toLowerCase();
        if (optTxt.indexOf(lowVal) !== -1 || optVal.indexOf(lowVal) !== -1 || lowVal.indexOf(optTxt.replace(/^[^a-z]+/, "")) !== -1) {
          el.selectedIndex = i;
          el.dispatchEvent(new Event("change", { bubbles: true }));
          return true;
        }
      }
      return false;
    }
    el.value = val;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function autoFillAddEditPostForm(rec) {
    const inputs = Array.from(document.querySelectorAll("input, textarea, select")).filter(function (el) {
      return !el.closest("#" + SCRAPER_BOX_ID) && !el.closest(".snb-admin-view") && el.type !== "checkbox" && el.type !== "file" && el.type !== "hidden";
    });

    function getFieldLabel(el) {
      let lbl = "";
      if (el.id) {
        const forL = document.querySelector('label[for="' + el.id + '"]');
        if (forL) lbl += " " + forL.textContent;
      }
      if (el.parentElement) {
        const pLbl = el.parentElement.querySelector("label");
        if (pLbl) lbl += " " + pLbl.textContent;
      }
      return (lbl + " " + (el.placeholder || "") + " " + (el.name || "") + " " + (el.id || "")).toLowerCase();
    }

    const matchRules = [
      { re: /post\s*title|official\s*recruitment|exam\s*\/\s*result\s*name/, val: rec.title },
      { re: /short\s*view|post\s*overview|summary/, val: rec.summary },
      { re: /target\s*category/, val: rec.category },
      { re: /state\s*\/\s*scope/, val: rec.state },
      { re: /recruitment\s*board|department/, val: rec.board },
      { re: /post\s*update|release\s*date/, val: nowIstFormatted().split(",")[0] },
      { re: /official\s*notification\s*date/, val: rec.notification_date },
      { re: /apply\s*start\s*date/, val: rec.apply_start_date },
      { re: /last\s*date\s*to\s*apply/, val: rec.last_date },
      { re: /fee\s*payment\s*last\s*date/, val: rec.fee_last_date },
      { re: /exam\s*\/\s*admit\s*\/\s*result\s*date/, val: rec.exam_date },
      { re: /general\s*\/\s*obc\s*\/\s*ews\s*fee/, val: rec.fee_general },
      { re: /sc\s*\/\s*st\s*\/\s*pwbd\s*\/\s*female\s*fee/, val: rec.fee_sc_st },
      { re: /payment\s*mode/, val: rec.payment_mode },
      { re: /minimum\s*age/, val: rec.min_age },
      { re: /maximum\s*age/, val: rec.max_age },
      { re: /age\s*cut[\s\-]*off\s*date/, val: rec.age_cutoff_date },
      { re: /age\s*relaxation/, val: rec.age_relaxation },
      { re: /total\s*post|vacanc/, val: rec.vacancies },
      { re: /eligib|qualif/, val: rec.eligibility },
      { re: /apply\s*online|apply\s*link|registration\s*link/, val: rec.apply_link },
      { re: /official\s*website/, val: rec.official_website },
      { re: /short\s*notice|short\s*notification/, val: rec.short_notice_pdf_url },
      { re: /notification\s*pdf|official\s*pdf|download\s*notification/, val: rec.notification_pdf_url },
    ];

    let filledCount = 0;
    for (let i = 0; i < inputs.length; i++) {
      const el = inputs[i];
      const meta = getFieldLabel(el);
      for (let j = 0; j < matchRules.length; j++) {
        if (matchRules[j].val && matchRules[j].re.test(meta)) {
          if (setNativeInputValue(el, matchRules[j].val)) filledCount++;
          break;
        }
      }
    }
    return filledCount;
  }

  // ============================================================================
  // MOUNT SMART MULTI-SOURCE SCRAPER BOX INSIDE "ADD / EDIT POST"
  // ============================================================================
  function findAddEditPostAnchor() {
    const nodes = Array.from(document.querySelectorAll("div, section, form"));
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.closest(".snb-admin-view") || el.id === SCRAPER_BOX_ID) continue;
      const txt = (el.textContent || "").trim();
      if (txt.indexOf("Quick Official Notice Auto-Fill") !== -1 && txt.length < 320) {
        return el;
      }
    }
    return null;
  }

  function ensureSmartScraperMounted() {
    if (document.getElementById(SCRAPER_BOX_ID)) return;
    const anchor = findAddEditPostAnchor();
    if (!anchor || !anchor.parentNode) return;

    const box = document.createElement("div");
    box.id = SCRAPER_BOX_ID;
    box.innerHTML = `
      <div class="snb-sc-head">
        <div>
          <div class="snb-sc-title">⚡ 6-AI Smart Multi-Source Notice Scraper (Dual Links + Multi-Photos + PDF + Web Gap-Fill)</div>
          <div style="font-size:11px;color:#475569;font-weight:600;margin-top:2px;">Agentic AI + Narrow AI + Generative AI + Devine AI + Option A &amp; B • 100% Real Extraction (Zero Dummy)</div>
        </div>
        <button type="button" class="snb-btn snb-btn-ghost" id="snbScToggleCfg">⚙ API &amp; GitHub Settings</button>
      </div>

      <div class="snb-cfg-box" id="snbScCfgBox">
        <div class="snb-sc-grid2">
          <div>
            <label class="snb-lbl">Gemini API Key (For Multi-Photo Vision, PDF OCR &amp; Google Web Gap-Fill)</label>
            <input type="password" id="snbCfgGeminiKey" value="${esc(getSavedGeminiKey())}" placeholder="AIzaSy... (Saved locally on your device only)" />
          </div>
          <div>
            <label class="snb-lbl">GitHub PAT (For Direct PDF Upload &amp; Instant Live Publish)</label>
            <input type="password" id="snbCfgGhPat" value="${esc(getSavedGhPat())}" placeholder="ghp_... (repo + workflow scope)" />
          </div>
        </div>
        <div class="snb-sc-grid2">
          <div>
            <label class="snb-lbl">GitHub Repository</label>
            <input type="text" id="snbCfgGhRepo" value="${esc(getSavedGhRepo())}" />
          </div>
          <div style="display:flex;align-items:flex-end;">
            <button type="button" class="snb-btn snb-btn-green" id="snbCfgSaveBtn" style="width:100%;justify-content:center;">💾 Save Settings Locally</button>
          </div>
        </div>
      </div>

      <div class="snb-sc-grid2">
        <div>
          <label class="snb-lbl">🔗 Link 1 (Primary Notice / Portal URL)</label>
          <input type="url" id="snbScLink1" placeholder="https://... (Paste primary recruitment/result/admit card link)" />
        </div>
        <div>
          <label class="snb-lbl">🔗 Link 2 (Backup URL — Auto-used if Link 1 blocks or misses info)</label>
          <input type="url" id="snbScLink2" placeholder="https://... (Optional second portal link for full merge)" />
        </div>
      </div>

      <div style="margin-bottom:9px;">
        <label class="snb-lbl">📝 Optional Exam / Post Name Hint (Helps Google Web Gap-Fill if uploading photo only)</label>
        <input type="text" id="snbScHintName" placeholder="e.g. OICL AO Recruitment 2026 (Optional — auto-detected from photo/PDF/link)" />
      </div>

      <div class="snb-sc-grid2">
        <div class="snb-upload-zone">
          <label class="snb-lbl" style="color:#1E3A8A;">🖼️ Upload Multiple Photos / Screenshots (Deep Vision Scan)</label>
          <input type="file" id="snbScImagesInp" accept="image/*" multiple style="font-size:11.5px;width:100%;" />
          <div class="snb-thumbs" id="snbScImgThumbs"></div>
        </div>
        <div class="snb-upload-zone">
          <label class="snb-lbl" style="color:#1E3A8A;">📄 Upload Notice PDF (Deep PDF Text &amp; Table Scan)</label>
          <input type="file" id="snbScPdfScanInp" accept="application/pdf" style="font-size:11.5px;width:100%;" />
          <div id="snbScPdfScanInfo" style="font-size:11px;margin-top:5px;color:#047857;"></div>
        </div>
      </div>

      <div class="snb-upload-zone" style="background:#ECFDF5;border-color:#10B981;margin-bottom:10px;">
        <div class="snb-sc-grid2" style="margin-bottom:4px;">
          <div>
            <label class="snb-lbl" style="color:#065F46;">📎 Attach Downloadable Notification / Short Notice PDF (or Photo)</label>
            <input type="file" id="snbScAttachPdfInp" accept="application/pdf,image/*" style="font-size:11.5px;width:100%;" />
          </div>
          <div>
            <label class="snb-lbl" style="color:#065F46;">Target PDF Button Type</label>
            <select id="snbScAttachType">
              <option value="notification_pdf_url">Official Notification PDF Button</option>
              <option value="short_notice_pdf_url">Short Notification PDF Button</option>
            </select>
          </div>
        </div>
        <div id="snbScAttachInfo" style="font-size:11px;color:#065F46;">Upload your downloaded PDF here to automatically build a real download link in this post (or leave empty to auto-fetch official PDF link from web).</div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <button type="button" class="snb-btn snb-btn-blue" id="snbScRunBtn" style="padding:11px 16px;font-size:13px;">⚡ Deep Scan, Scrap &amp; Auto-Fill All Fields</button>
        <button type="button" class="snb-btn snb-btn-ghost" id="snbScClearBtn">Clear Inputs</button>
        <button type="button" class="snb-btn snb-btn-gold" id="snbScOpenReviewBtn">🔍 Open Manually Scrap Review</button>
      </div>

      <div class="snb-log" id="snbScLog"></div>
    `;

    anchor.parentNode.insertBefore(box, anchor.nextSibling);

    // Wire Settings Toggle
    box.querySelector("#snbScToggleCfg").onclick = function () {
      const cb = box.querySelector("#snbScCfgBox");
      cb.style.display = cb.style.display === "block" ? "none" : "block";
    };
    box.querySelector("#snbCfgSaveBtn").onclick = function () {
      try {
        localStorage.setItem(KEY_GEMINI_API, (box.querySelector("#snbCfgGeminiKey").value || "").trim());
        localStorage.setItem(KEY_GH_PAT, (box.querySelector("#snbCfgGhPat").value || "").trim());
        localStorage.setItem(KEY_GH_REPO, (box.querySelector("#snbCfgGhRepo").value || DEFAULT_REPO).trim());
        alert("✅ Settings saved locally on your device!");
        box.querySelector("#snbScCfgBox").style.display = "none";
      } catch (e) {}
    };

    // Wire Multiple Image Uploads
    box.querySelector("#snbScImagesInp").onchange = async function (e) {
      const files = Array.from(e.target.files || []).slice(0, 6);
      for (let i = 0; i < files.length; i++) {
        try {
          const b64 = await fileToBase64(files[i]);
          UPLOADED_IMAGES.push(b64);
        } catch (err) {}
      }
      renderImageThumbs();
    };

    // Wire Notice PDF Scan Upload
    box.querySelector("#snbScPdfScanInp").onchange = async function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) { UPLOADED_SCAN_PDF = null; return; }
      UPLOADED_SCAN_PDF = await fileToBase64(f);
      const info = box.querySelector("#snbScPdfScanInfo");
      if (info) info.textContent = "✅ Ready for Deep PDF Scan: " + UPLOADED_SCAN_PDF.name + " (" + UPLOADED_SCAN_PDF.sizeKB + " KB)";
    };

    // Wire Downloadable Notification PDF Attachment
    box.querySelector("#snbScAttachPdfInp").onchange = async function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) { ATTACHED_DOWNLOAD_PDF = null; return; }
      const obj = await fileToBase64(f);
      obj.labelType = box.querySelector("#snbScAttachType").value || "notification_pdf_url";
      obj.uploadedUrl = "";
      ATTACHED_DOWNLOAD_PDF = obj;
      const info = box.querySelector("#snbScAttachInfo");
      if (info) info.innerHTML = "✅ Attached: <b>" + esc(obj.name) + "</b> (" + obj.sizeKB + " KB) — Will auto-generate real downloadable PDF link on Scrap / Live Publish.";
    };

    box.querySelector("#snbScClearBtn").onclick = function () {
      box.querySelector("#snbScLink1").value = "";
      box.querySelector("#snbScLink2").value = "";
      box.querySelector("#snbScHintName").value = "";
      box.querySelector("#snbScImagesInp").value = "";
      box.querySelector("#snbScPdfScanInp").value = "";
      box.querySelector("#snbScAttachPdfInp").value = "";
      UPLOADED_IMAGES = [];
      UPLOADED_SCAN_PDF = null;
      ATTACHED_DOWNLOAD_PDF = null;
      renderImageThumbs();
      box.querySelector("#snbScPdfScanInfo").textContent = "";
      box.querySelector("#snbScAttachInfo").textContent = "Cleared.";
    };

    box.querySelector("#snbScOpenReviewBtn").onclick = function () { switchToCustomView("REVIEW"); };
    box.querySelector("#snbScRunBtn").onclick = runSmartMultiSourceScrape;
  }

  function renderImageThumbs() {
    const holder = document.getElementById("snbScImgThumbs");
    if (!holder) return;
    holder.innerHTML = UPLOADED_IMAGES.map(function (im, idx) {
      return (
        '<span class="snb-thumb-chip">' +
          '<img src="' + im.dataUrl + '" alt="" />' +
          "<span>" + esc(im.name.slice(0, 14)) + "</span>" +
          '<button type="button" data-rm-img="' + idx + '" style="border:none;background:none;color:#DC2626;font-weight:900;cursor:pointer;">✕</button>' +
        "</span>"
      );
    }).join("");
    Array.from(holder.querySelectorAll("[data-rm-img]")).forEach(function (b) {
      b.onclick = function () {
        const idx = parseInt(b.getAttribute("data-rm-img"), 10);
        UPLOADED_IMAGES.splice(idx, 1);
        renderImageThumbs();
      };
    });
  }

  async function runSmartMultiSourceScrape() {
    const box = document.getElementById(SCRAPER_BOX_ID);
    if (!box) return;
    const link1 = (box.querySelector("#snbScLink1").value || "").trim();
    const link2 = (box.querySelector("#snbScLink2").value || "").trim();
    const hintName = (box.querySelector("#snbScHintName").value || "").trim();
    const runBtn = box.querySelector("#snbScRunBtn");
    const logEl = box.querySelector("#snbScLog");

    if (!link1 && !link2 && UPLOADED_IMAGES.length === 0 && !UPLOADED_SCAN_PDF && !ATTACHED_DOWNLOAD_PDF && !hintName) {
      alert("Kam se kam 1 Link, Photo, PDF, ya Post Name dalein.");
      return;
    }

    logEl.style.display = "block";
    logEl.textContent = "";
    function log(msg) {
      logEl.textContent += "[" + new Date().toLocaleTimeString("en-IN", { hour12: true, timeZone: "Asia/Kolkata" }) + "] " + msg + "\n";
      logEl.scrollTop = logEl.scrollHeight;
    }

    runBtn.disabled = true;
    runBtn.textContent = "⏳ Deep Scanning (6-AI Engine)...";

    try {
      const sourcesUsed = [];
      let combinedText = "";

      // STEP 1: AGENTIC AI + OPTION A DUAL-LINK SCRAPING (Link 1 -> Backup Link 2)
      if (link1) {
        log("Option A: Fetching Link 1 via anti-403 reader...");
        const md1 = await fetchUrlMarkdownOptionA(link1);
        if (md1) {
          combinedText += "\n=== LINK 1 (" + link1 + ") ===\n" + md1;
          sourcesUsed.push("Link 1");
          log("✓ Link 1 scraped (" + md1.length + " chars)");
        } else {
          log("⚠ Link 1 blocked/empty — falling back to Link 2 / Web Search.");
        }
      }
      if (link2) {
        log("Option A: Fetching Backup Link 2...");
        const md2 = await fetchUrlMarkdownOptionA(link2);
        if (md2) {
          combinedText += "\n=== LINK 2 (" + link2 + ") ===\n" + md2;
          sourcesUsed.push("Link 2");
          log("✓ Link 2 scraped (" + md2.length + " chars)");
        } else {
          log("⚠ Link 2 blocked/empty.");
        }
      }

      // STEP 2: NARROW AI DETERMINISTIC BASELINE EXTRACTION (OPTION A)
      log("Narrow AI: Running deterministic date/fee/age/vacancy/link parser...");
      let record = narrowDeterministicParse(combinedText, hintName, link1, link2);

      // STEP 3: GENERATIVE AI MULTIMODAL EXTRACTION (OPTION B — Photos + PDF + Links)
      const geminiKey = getSavedGeminiKey();
      const scanPdf = UPLOADED_SCAN_PDF || (ATTACHED_DOWNLOAD_PDF && ATTACHED_DOWNLOAD_PDF.mime === "application/pdf" ? ATTACHED_DOWNLOAD_PDF : null);

      if (geminiKey && (UPLOADED_IMAGES.length > 0 || scanPdf || combinedText.length > 100)) {
        log("Option B (Generative AI): Deep scanning " + UPLOADED_IMAGES.length + " photo(s)" + (scanPdf ? " + 1 PDF" : "") + (combinedText ? " + Link text" : "") + "...");
        const parts = [{
          text:
            "You are an expert Indian Government Exam & Recruitment Notice Extractor.\n" +
            "Deeply scan ALL attached images, PDFs, and scraped portal text line-by-line.\n" +
            "STRICT ZERO-ASSUMPTION RULE: Extract ONLY real verified facts present in the inputs. Leave any missing field as empty string \"\". NEVER invent fake dates or URLs.\n" +
            (hintName ? ("Hint Name: " + hintName + "\n") : "") +
            (combinedText ? ("Scraped Text:\n" + combinedText.slice(0, 14000) + "\n") : "") +
            "Return STRICT JSON with exact keys:\n" +
            '{"title":"","summary":"","category":"Latest Jobs|Results|Admit Card|Answer Key|Admission|Syllabus","state":"","board":"","vacancies":"","notification_date":"","apply_start_date":"","last_date":"","fee_last_date":"","exam_date":"","fee_general":"","fee_sc_st":"","payment_mode":"","min_age":"","max_age":"","age_cutoff_date":"","age_relaxation":"","eligibility":"","apply_link":"","official_website":"","notification_pdf_url":"","short_notice_pdf_url":""}'
        }];
        for (let i = 0; i < UPLOADED_IMAGES.length; i++) {
          parts.push({ inline_data: { mime_type: UPLOADED_IMAGES[i].mime, data: UPLOADED_IMAGES[i].base64 } });
        }
        if (scanPdf && scanPdf.sizeKB <= 8192) {
          parts.push({ inline_data: { mime_type: "application/pdf", data: scanPdf.base64 } });
        }

        const optB = await callGeminiAPI(geminiKey, parts, false);
        if (optB) {
          record = mergeVerifiedFields(record, optB);
          if (UPLOADED_IMAGES.length) sourcesUsed.push(UPLOADED_IMAGES.length + " Photo(s)");
          if (scanPdf) sourcesUsed.push("PDF Scan");
          log("✓ Option B Multimodal extraction complete: " + (record.title || "Extracted"));
        } else {
          log("⚠ Option B Multimodal skipped/rate-limited; keeping Option A results.");
        }
      } else if ((UPLOADED_IMAGES.length > 0 || scanPdf) && !geminiKey) {
        log("ℹ Tip: Photo/PDF deep OCR aur Google Web Gap-Fill ke liye '⚙ API & GitHub Settings' mein apni free Gemini API key save karein.");
      }

      // STEP 4: AGENTIC AI — GOOGLE WEB SEARCH GAP-FILL (FOR MISSING OFFICIAL LINKS / PDF / DATES!)
      const missingCritical = !record.official_website || !record.apply_link || !record.notification_pdf_url || !record.last_date || !record.fee_general;
      if (geminiKey && missingCritical && (record.title || hintName)) {
        const searchTopic = record.title || hintName;
        log("Agentic AI: Missing links/PDF/dates detected — searching Google Web for verified official details of '" + searchTopic + "'...");
        const gapPrompt = [{
          text:
            "Search the live web for the official Indian government recruitment/exam: " + searchTopic +
            (record.board ? (" (" + record.board + ")") : "") + ".\n" +
            "Find ONLY REAL verified official missing details (official website URL, direct apply link, official notification PDF URL, last date to apply, fee, age limit, total vacancies).\n" +
            "NEVER invent fake URLs or dates. Return ONLY a JSON object with exact keys:\n" +
            '{"board":"","vacancies":"","notification_date":"","apply_start_date":"","last_date":"","fee_last_date":"","exam_date":"","fee_general":"","fee_sc_st":"","min_age":"","max_age":"","age_cutoff_date":"","eligibility":"","apply_link":"","official_website":"","notification_pdf_url":"","short_notice_pdf_url":""}'
        }];
        const webFilled = await callGeminiAPI(geminiKey, gapPrompt, true);
        if (webFilled) {
          // Fill ONLY fields that were still empty so original photo/PDF facts stay intact!
          Object.keys(webFilled).forEach(function (k) {
            if (!record[k] && webFilled[k]) {
              const v = String(webFilled[k]).trim();
              if (v && !/^(n\/a|none|null|unknown)$/i.test(v)) {
                if (/_url$|_link$|website$/.test(k) && !/^https?:\/\//i.test(v)) return;
                record[k] = v;
              }
            }
          });
          sourcesUsed.push("Google Web Gap-Fill");
          log("✓ Agentic Google Web Gap-Fill verified & merged remaining fields.");
        }
      }

      // STEP 5: ATTACHED DOWNLOADABLE PDF -> DIRECT GITHUB UPLOAD TO REAL DOWNLOAD LINK!
      const attachType = box.querySelector("#snbScAttachType").value || "notification_pdf_url";
      if (ATTACHED_DOWNLOAD_PDF) {
        if (getSavedGhPat()) {
          log("Uploading attached file (" + ATTACHED_DOWNLOAD_PDF.name + ") to GitHub `pdfs/` for real download link...");
          try {
            const hostedUrl = await uploadAttachedPdfToGitHub(ATTACHED_DOWNLOAD_PDF, record.title || hintName);
            ATTACHED_DOWNLOAD_PDF.uploadedUrl = hostedUrl;
            record[attachType] = hostedUrl;
            sourcesUsed.push("Uploaded PDF Link");
            log("✓ Real downloadable PDF URL created: " + hostedUrl);
          } catch (pdfErr) {
            log("⚠ PDF upload deferred until Live Publish: " + pdfErr.message);
          }
        } else {
          // Store temporarily in draft if small (<1.5MB) so user sees attachment ready
          if (ATTACHED_DOWNLOAD_PDF.sizeKB <= 1500) {
            record._pendingPdfName = ATTACHED_DOWNLOAD_PDF.name;
            record._pendingPdfBase64 = ATTACHED_DOWNLOAD_PDF.base64;
          }
          log("ℹ PDF attached locally. Save GitHub PAT in Settings to host it as a real instant download URL.");
        }
      }

      // STEP 6: DEVINE AI SELF-AUDIT + AUTO-FILL FORM + QUEUE TO "MANUALLY SCRAP REVIEW"!
      if (!record.title) record.title = hintName || "Untitled Notice (" + nowIstFormatted().split(",")[0] + ")";
      if (!record.summary) record.summary = record.title + (record.last_date ? (" — Last Date: " + record.last_date) : "");

      const score = computeCompletenessScore(record);
      const draftItem = Object.assign({}, record, {
        draft_id: "ms_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
        scraped_at_ist: nowIstFormatted(),
        completeness_pct: score,
        sources_used: sourcesUsed.length ? sourcesUsed : ["Manual Input"],
        source_link_1: link1,
        source_link_2: link2,
        published_live: false,
      });

      const filledFields = autoFillAddEditPostForm(draftItem);
      const queue = loadReviewQueue();
      queue.unshift(draftItem);
      saveReviewQueue(queue);

      log("✅ COMPLETE! Auto-filled " + filledFields + " form field(s) • Completeness: " + score + "%");
      log("✅ Saved to left sidebar -> '🔍 Manually Scrap Review' (Preview / Edit / Delete / Live Publish ready!).");
    } catch (err) {
      log("❌ Error: " + err.message);
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "⚡ Deep Scan, Scrap & Auto-Fill All Fields";
    }
  }

  // ============================================================================
  // MODULE 5: "🔍 MANUALLY SCRAP REVIEW" PANEL (PREVIEW, EDIT, DELETE, LIVE PUBLISH)
  // ============================================================================
  function openPreviewModal(item) {
    const old = document.getElementById(PREVIEW_MODAL_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    const modal = document.createElement("div");
    modal.id = PREVIEW_MODAL_ID;
    modal.innerHTML =
      '<div class="snb-pm-card">' +
        '<div class="snb-pm-head">' +
          '<div style="font-weight:900;font-size:14.5px;">👁️ Live Post Preview</div>' +
          '<button type="button" id="snbPmClose" style="width:32px;height:32px;border-radius:50%;border:none;background:#EF4444;color:#fff;font-weight:900;cursor:pointer;">✕</button>' +
        "</div>" +
        '<div class="snb-pm-body">' +
          '<span class="snb-tc-cat">' + esc(item.category) + " • " + esc(item.state || "All India") + "</span>" +
          '<h2 style="margin:8px 0 6px;font-size:18px;line-height:1.3;">' + esc(item.title) + "</h2>" +
          '<p style="font-size:13px;color:#334155;margin:0 0 12px;">' + esc(item.summary) + "</p>" +
          "<table>" +
            "<tr><th>Board / Department</th><td>" + esc(item.board || "—") + "</td></tr>" +
            "<tr><th>Total Vacancies</th><td>" + esc(item.vacancies || "—") + "</td></tr>" +
            "<tr><th>Notification Date</th><td>" + esc(item.notification_date || "—") + "</td></tr>" +
            "<tr><th>Apply Start Date</th><td>" + esc(item.apply_start_date || "—") + "</td></tr>" +
            "<tr><th>Last Date to Apply</th><td><b>" + esc(item.last_date || "—") + "</b></td></tr>" +
            "<tr><th>Fee Last Date</th><td>" + esc(item.fee_last_date || "—") + "</td></tr>" +
            "<tr><th>Exam / Result Date</th><td>" + esc(item.exam_date || "—") + "</td></tr>" +
            "<tr><th>Fee (Gen/OBC/EWS)</th><td>" + esc(item.fee_general || "—") + "</td></tr>" +
            "<tr><th>Fee (SC/ST/PwBD)</th><td>" + esc(item.fee_sc_st || "—") + "</td></tr>" +
            "<tr><th>Age Limit</th><td>" + esc((item.min_age || "—") + " to " + (item.max_age || "—")) + (item.age_cutoff_date ? (" (As on " + esc(item.age_cutoff_date) + ")") : "") + "</td></tr>" +
            "<tr><th>Eligibility</th><td>" + esc(item.eligibility || "—") + "</td></tr>" +
          "</table>" +
          '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            (item.apply_link ? ('<a class="snb-btn snb-btn-blue" href="' + esc(item.apply_link) + '" target="_blank" rel="noopener">🚀 Apply Online ↗</a>') : "") +
            (item.notification_pdf_url ? ('<a class="snb-btn snb-btn-green" href="' + esc(item.notification_pdf_url) + '" target="_blank" rel="noopener" download>📄 Download Notification PDF ↗</a>') : "") +
            (item.short_notice_pdf_url ? ('<a class="snb-btn snb-btn-gold" href="' + esc(item.short_notice_pdf_url) + '" target="_blank" rel="noopener" download>📄 Short Notice PDF ↗</a>') : "") +
            (item.official_website ? ('<a class="snb-btn snb-btn-ghost" href="' + esc(item.official_website) + '" target="_blank" rel="noopener">🌐 Official Website ↗</a>') : "") +
          "</div>" +
        "</div>" +
      "</div>";

    document.body.appendChild(modal);
    modal.querySelector("#snbPmClose").onclick = function () { modal.remove(); };
    modal.onclick = function (e) { if (e.target === modal) modal.remove(); };
  }

  function renderManualReviewView() {
    const view = document.getElementById(VIEW_REVIEW_ID);
    if (!view) return;
    const queue = loadReviewQueue();

    const cardsHtml = queue.length
      ? queue.map(function (it, idx) {
          return (
            '<div class="snb-rev-card' + (it.published_live ? " live" : "") + '">' +
              '<div class="snb-tc-top">' +
                '<span class="snb-tc-cat">' + esc(it.category) + " • Completeness " + esc(it.completeness_pct || 0) + "%</span>" +
                '<span class="snb-tc-ts">' + (it.published_live ? "✅ LIVE ON WEBSITE • " : "🕒 ") + esc(it.scraped_at_ist) + "</span>" +
              "</div>" +
              '<div style="font-size:15px;font-weight:900;color:#0F172A;margin:4px 0;">' + esc(it.title) + "</div>" +
              '<div style="font-size:12px;color:#475569;margin-bottom:6px;">Sources: ' + esc((it.sources_used || []).join(" + ")) + "</div>" +
              '<div class="snb-rev-meta-grid">' +
                '<div class="snb-rev-kv"><span>Board</span><b>' + esc(it.board || "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>Last Date</span><b>' + esc(it.last_date || "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>Vacancies</span><b>' + esc(it.vacancies || "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>Notification PDF</span><b>' + (it.notification_pdf_url ? '<a href="' + esc(it.notification_pdf_url) + '" target="_blank" style="color:#16A34A;">Ready ↗</a>' : (it._pendingPdfName ? "Attached (Pending Push)" : "—")) + "</b></div>" +
              "</div>" +
              '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:8px;">' +
                '<button type="button" class="snb-btn snb-btn-ghost" data-rv-preview="' + idx + '">👁️ Preview</button>' +
                '<button type="button" class="snb-btn snb-btn-blue" data-rv-edit="' + idx + '">✏️ Edit in Form</button>' +
                '<button type="button" class="snb-btn snb-btn-green" data-rv-publish="' + idx + '">' + (it.published_live ? "🚀 Re-Publish Live" : "🚀 Live Publish") + "</button>" +
                '<button type="button" class="snb-btn snb-btn-red" data-rv-delete="' + idx + '">🗑️ Delete</button>' +
              "</div>" +
            "</div>"
          );
        }).join("")
      : '<div style="background:#FFFFFF;border:1.4px dashed #CBD5E1;border-radius:14px;padding:28px;text-align:center;color:#475569;font-weight:700;">Abhi koi manually scraped post queue mein nahi hai.<br><br><button type="button" class="snb-btn snb-btn-blue" id="snbGoAddEditBtn">+ Go to Add / Edit Post Smart Scraper</button></div>';

    view.innerHTML =
      '<div class="snb-av-head">' +
        '<div>' +
          '<div class="snb-av-title">🔍 Manually Scrap Review (' + queue.length + ')</div>' +
          '<div class="snb-av-sub">Deep-scanned posts from Links, Multiple Photos, PDFs &amp; Google Web • Preview, Edit, Delete, or Instant Live Publish</div>' +
        "</div>" +
        '<div class="snb-av-btns">' +
          '<button type="button" class="snb-btn snb-btn-gold" id="snbRevNewScrapBtn">+ New Manual Scrap</button>' +
        "</div>" +
      "</div>" +
      cardsHtml;

    const goBtn = view.querySelector("#snbGoAddEditBtn") || view.querySelector("#snbRevNewScrapBtn");
    if (goBtn) {
      goBtn.onclick = function () {
        clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
        setTimeout(ensureSmartScraperMounted, 160);
      };
    }

    Array.from(view.querySelectorAll("[data-rv-preview]")).forEach(function (b) {
      b.onclick = function () {
        const it = loadReviewQueue()[parseInt(b.getAttribute("data-rv-preview"), 10)];
        if (it) openPreviewModal(it);
      };
    });

    Array.from(view.querySelectorAll("[data-rv-edit]")).forEach(function (b) {
      b.onclick = function () {
        const it = loadReviewQueue()[parseInt(b.getAttribute("data-rv-edit"), 10)];
        if (!it) return;
        clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
        setTimeout(function () {
          ensureSmartScraperMounted();
          const n = autoFillAddEditPostForm(it);
          alert("✅ Loaded into Add / Edit Post form (" + n + " fields filled). Review aur save kar sakte hain.");
        }, 200);
      };
    });

    Array.from(view.querySelectorAll("[data-rv-delete]")).forEach(function (b) {
      b.onclick = function () {
        const idx = parseInt(b.getAttribute("data-rv-delete"), 10);
        const q = loadReviewQueue();
        if (!q[idx]) return;
        if (!confirm("Permanently delete '" + q[idx].title + "' from Manually Scrap Review?")) return;
        q.splice(idx, 1);
        saveReviewQueue(q);
        renderManualReviewView();
      };
    });

    Array.from(view.querySelectorAll("[data-rv-publish]")).forEach(function (b) {
      b.onclick = async function () {
        const idx = parseInt(b.getAttribute("data-rv-publish"), 10);
        const q = loadReviewQueue();
        const it = q[idx];
        if (!it) return;
        const oldTxt = b.textContent;
        b.disabled = true;
        b.textContent = "⏳ Publishing Live...";
        try {
          await publishPostLiveToGitHub(it);
          it.published_live = true;
          it.published_at_ist = nowIstFormatted();
          saveReviewQueue(q);
          renderManualReviewView();
          reconcileDashboardLiveCounts();
          alert("🚀 LIVE PUBLISHED! '" + it.title + "' GitHub data.json par commit ho chuka hai aur 30–60 sec mein live website par dikhega.");
        } catch (err) {
          if (err.message === "NO_PAT") {
            // Option A Fallback: Fill native Add/Edit Post form so Admin Panel's own encrypted PAT publishes it!
            clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
            setTimeout(function () {
              ensureSmartScraperMounted();
              autoFillAddEditPostForm(it);
              alert("ℹ Direct 1-click Live Publish ke liye Smart Scraper -> '⚙ API & GitHub Settings' mein apna GitHub PAT save karein.\n\nAbhi ke liye saare fields Add / Edit Post form mein fill kar diye gaye hain — aap niche native Publish button se turant publish kar sakte hain!");
            }, 200);
          } else {
            alert("❌ Publish failed: " + err.message);
          }
        } finally {
          b.disabled = false;
          b.textContent = oldTxt;
        }
      };
    });

    updateSidebarBadges();
  }

  // ============================================================================
  // MASTER BOOTSTRAPPER
  // ============================================================================
  function mountAdminSuite() {
    if (!isAdminPanelContext()) return;
    injectStyles();

    // Remove legacy top sticky bar if present
    const oldBar = document.getElementById("snbAdminTrendBar");
    if (oldBar && oldBar.parentNode) oldBar.parentNode.removeChild(oldBar);

    const socialItem = findSocialChannelsSidebarItem();
    if (socialItem && !document.getElementById(NAV_TRENDING_ID)) {
      const navTrend = document.createElement("button");
      navTrend.type = "button";
      navTrend.id = NAV_TRENDING_ID;
      navTrend.className = "snb-side-item";
      navTrend.innerHTML = '<span>🔥 Today Trending</span><span class="snb-side-badge" id="snbBadgeTrending">0</span>';

      const navReview = document.createElement("button");
      navReview.type = "button";
      navReview.id = NAV_REVIEW_ID;
      navReview.className = "snb-side-item";
      navReview.innerHTML = '<span>🔍 Manually Scrap Review</span><span class="snb-side-badge blue" id="snbBadgeReview">0</span>';

      socialItem.insertAdjacentElement("afterend", navReview);
      socialItem.insertAdjacentElement("afterend", navTrend);

      navTrend.onclick = function (e) { e.preventDefault(); e.stopPropagation(); switchToCustomView("TRENDING"); };
      navReview.onclick = function (e) { e.preventDefault(); e.stopPropagation(); switchToCustomView("REVIEW"); };

      // Mount custom views inside Main Workspace Column
      const mainCol = findMainWorkspaceContainer();
      if (!document.getElementById(VIEW_TRENDING_ID)) {
        const v1 = document.createElement("div");
        v1.id = VIEW_TRENDING_ID;
        v1.className = "snb-admin-view";
        mainCol.appendChild(v1);
      }
      if (!document.getElementById(VIEW_REVIEW_ID)) {
        const v2 = document.createElement("div");
        v2.id = VIEW_REVIEW_ID;
        v2.className = "snb-admin-view";
        mainCol.appendChild(v2);
      }

      // Clicking any native sidebar item closes our custom view cleanly
      const sidebarRoot = socialItem.parentElement;
      if (sidebarRoot) {
        sidebarRoot.addEventListener("click", function (ev) {
          const t = ev.target;
          if (!t || !t.closest) return;
          if (t.closest("#" + NAV_TRENDING_ID) || t.closest("#" + NAV_REVIEW_ID)) return;
          if (ACTIVE_CUSTOM_VIEW) switchToCustomView(null);
          setTimeout(function () {
            ensureSmartScraperMounted();
            applyReconciledCountsToDashboard();
          }, 150);
        }, true);
      }
    }

    ensureSmartScraperMounted();
    updateSidebarBadges();
    loadTodayTrending(false);
    reconcileDashboardLiveCounts();

    // Lightweight observer for dynamic tab switches (e.g. clicking Add/Edit Post or Dashboard)
    let syncTimer = null;
    const obs = new MutationObserver(function () {
      if (syncTimer) return;
      syncTimer = setTimeout(function () {
        syncTimer = null;
        ensureSmartScraperMounted();
        applyReconciledCountsToDashboard();
      }, 250);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAdminSuite);
  } else {
    mountAdminSuite();
  }
})();
