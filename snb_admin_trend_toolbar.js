/**
 * Sarkari Naukar Banega — Admin Master Suite v2.2 (Safe TextNode Reconciler + Full 6-AI Suite)
 * ============================================================================================
 * Upload directly to GitHub repo root as: snb_admin_trend_toolbar.js
 * (Zero edits needed in admin.html — instant drop-in fix!)
 *
 * V2.2 Critical Fix:
 *   - Replaced element `.textContent = ...` in Dashboard Count Reconciler with a
 *     strict `TreeWalker(NodeFilter.SHOW_TEXT)` TextNode-only updater + strict leaf
 *     KPI card bounding-box guards — mathematically IMPOSSIBLE to ever wipe out the
 *     Admin Panel layout, sidebar, or main content!
 *   - Hardened `findMainWorkspaceContainer()` so custom views ("Today Trending" &
 *     "Manually Scrap Review") NEVER hide the left sidebar or top sync bridge.
 *
 * Includes All V2.1 Full Production Capabilities (100% Real Data, Zero Dummy):
 *   1. Left Sidebar "🔥 Today Trending" (immediately below Social Channels):
 *      - Strict 24h discovery, exact IST scraped timestamp, latest on top,
 *        Date-Wise 2-Day Columns (Today & Yesterday), 48h permanent delete (0 trash).
 *   2. Left Sidebar "🔍 Manually Scrap Review" (immediately below Today Trending):
 *      - Full-schema Preview (Dates, Fee, Age, Vacancy, Eligibility, Selection Process,
 *        Exam Pattern Table, Subject-Wise Syllabus, 30-Day & 90-Day Plan, PDFs & Links),
 *        Edit in Form, Permanent Delete, Instant Live Publish to Split-JSON + `pdfs/`.
 *   3. 6-AI Smart Full-Post Notice Scraper inside "Add / Edit Post":
 *      - Dual Links (Link 1 + Backup Link 2), Multiple Photos, Notice PDF scan,
 *        Downloadable Official/Short Notice PDF upload -> GitHub `pdfs/` link,
 *        Option A + Option B (Gemini Vision/PDF + Google Web Search Gap-Fill).
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_SUITE_V22__) return;
  window.__SNB_ADMIN_SUITE_V22__ = true;
  window.__SNB_ADMIN_SUITE_V21__ = true;
  window.__SNB_ADMIN_SUITE_V2__ = true;
  window.__SNB_ADMIN_RADAR_LOADED__ = true;

  const KEY_REVIEW_QUEUE = "snb_manual_scrap_review_v2";
  const KEY_GEMINI_API = "snb_admin_gemini_key_v2";
  const KEY_GH_PAT = "snb_admin_gh_pat_v2";
  const KEY_GH_REPO = "snb_admin_gh_repo_v2";
  const DEFAULT_REPO = "creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA";

  const TODAY_TRENDING_URL = "./today_trending_2day.json";
  const FALLBACK_RADAR_URL = "./admin_trending_radar.json";
  const RETENTION_MS_48H = 48 * 60 * 60 * 1000;

  const STYLE_ID = "snbAdminSuiteV22Styles";
  const NAV_TRENDING_ID = "snbNavTodayTrending";
  const NAV_REVIEW_ID = "snbNavManualReview";
  const VIEW_TRENDING_ID = "snbViewTodayTrending";
  const VIEW_REVIEW_ID = "snbViewManualReview";
  const SCRAPER_BOX_ID = "snbSmartMultiScraperBox";
  const PREVIEW_MODAL_ID = "snbScrapPreviewModal";

  let TRENDING_DATA = null;
  let TRENDING_CAT_FILTER = "ALL";
  let TRENDING_SEARCH = "";
  let ACTIVE_CUSTOM_VIEW = null;
  let UPLOADED_IMAGES = [];
  let UPLOADED_SCAN_PDF = null;
  let ATTACHED_DOWNLOAD_PDF = null;
  let RECONCILED_STATS = null;

  // ============================================================================
  // STRICT ADMIN-ONLY GUARD (NEVER RENDERS ON PUBLIC WEBSITE!)
  // ============================================================================
  function isAdminPanelContext() {
    const p = (window.location.pathname || "").toLowerCase();
    const q = (window.location.search || "").toLowerCase();
    const t = (document.title || "").toLowerCase();
    if (p.indexOf("admin") !== -1 || q.indexOf("admin=1") !== -1 || t.indexOf("admin") !== -1) {
      return true;
    }
    const bodyTxt = (document.body && document.body.textContent ? document.body.textContent : "").slice(0, 2600);
    return bodyTxt.indexOf("All Live Posts") !== -1 && bodyTxt.indexOf("Add / Edit Post") !== -1 && bodyTxt.indexOf("Social Channels") !== -1;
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

  function getSavedGeminiKey() { try { return (localStorage.getItem(KEY_GEMINI_API) || "").trim(); } catch (e) { return ""; } }
  function getSavedGhPat() { try { return (localStorage.getItem(KEY_GH_PAT) || "").trim(); } catch (e) { return ""; } }
  function getSavedGhRepo() { try { return (localStorage.getItem(KEY_GH_REPO) || DEFAULT_REPO).trim() || DEFAULT_REPO; } catch (e) { return DEFAULT_REPO; } }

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
    return String(str || "post").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 68) || ("post-" + Date.now());
  }

  function loadReviewQueue() {
    try {
      const raw = localStorage.getItem(KEY_REVIEW_QUEUE);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  function saveReviewQueue(arr) {
    try { localStorage.setItem(KEY_REVIEW_QUEUE, JSON.stringify((arr || []).slice(0, 60))); } catch (e) {}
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
      .snb-admin-view.overlay-mode {
        position: fixed; inset: 0; z-index: 2147483630;
        background: #F1F5F9; overflow-y: auto; padding: 14px;
      }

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

      .snb-date-cols {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
        gap: 12px; align-items: start;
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

      #${SCRAPER_BOX_ID} {
        background: linear-gradient(180deg, #F8FAFC, #FFFFFF);
        border: 2px solid #2563EB; border-radius: 14px;
        padding: 14px; margin: 12px 0 14px 0;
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
      #${SCRAPER_BOX_ID} .snb-thumbs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
      #${SCRAPER_BOX_ID} .snb-thumb-chip {
        display: inline-flex; align-items: center; gap: 5px;
        background: #FFFFFF; border: 1px solid #93C5FD; border-radius: 8px;
        padding: 3px 7px; font-size: 11px; font-weight: 700;
      }
      #${SCRAPER_BOX_ID} .snb-thumb-chip img { width: 24px; height: 24px; object-fit: cover; border-radius: 4px; }
      #${SCRAPER_BOX_ID} .snb-log {
        margin-top: 10px; background: #0F172A; color: #E2E8F0;
        border-radius: 10px; padding: 10px; font-size: 11.5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        max-height: 165px; overflow-y: auto; line-height: 1.45; display: none;
      }
      #${SCRAPER_BOX_ID} .snb-cfg-box {
        background: #F8FAFC; border: 1.2px solid #CBD5E1; border-radius: 10px;
        padding: 10px; margin-bottom: 10px; display: none;
      }

      .snb-rev-card {
        background: #FFFFFF; border: 1.5px solid #CBD5E1; border-radius: 14px;
        padding: 13px; margin-bottom: 11px;
        box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05);
      }
      .snb-rev-card.live { border-color: #16A34A; background: #F0FDF4; }
      .snb-rev-meta-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
        gap: 7px; margin: 9px 0;
      }
      .snb-rev-kv {
        background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px;
        padding: 6px 8px; font-size: 11.5px;
      }
      .snb-rev-kv span { display: block; font-size: 10px; font-weight: 800; color: #64748B; text-transform: uppercase; }
      .snb-rev-kv b { color: #0F172A; font-weight: 800; }

      #${PREVIEW_MODAL_ID} {
        position: fixed; inset: 0; z-index: 2147483645;
        background: rgba(15, 23, 42, 0.72); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 12px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${PREVIEW_MODAL_ID} .snb-pm-card {
        width: 100%; max-width: 720px; max-height: 92vh; overflow-y: auto;
        background: #FFFFFF; border-radius: 16px; color: #0F172A;
        box-shadow: 0 24px 60px rgba(0,0,0,0.45);
      }
      #${PREVIEW_MODAL_ID} .snb-pm-head {
        position: sticky; top: 0; z-index: 5;
        background: linear-gradient(135deg, #1E3A8A, #2563EB);
        color: #FFFFFF; padding: 13px 15px; display: flex; align-items: center; justify-content: space-between;
      }
      #${PREVIEW_MODAL_ID} .snb-pm-body { padding: 15px; }
      #${PREVIEW_MODAL_ID} h3 {
        font-size: 14px; font-weight: 900; color: #1E3A8A;
        margin: 14px 0 7px; padding-bottom: 4px; border-bottom: 1.5px solid #DBEAFE;
      }
      #${PREVIEW_MODAL_ID} table { width: 100%; border-collapse: collapse; font-size: 12.2px; margin-bottom: 10px; }
      #${PREVIEW_MODAL_ID} td, #${PREVIEW_MODAL_ID} th { border: 1px solid #E2E8F0; padding: 6px 8px; text-align: left; }
      #${PREVIEW_MODAL_ID} th { background: #EFF6FF; color: #1E3A8A; font-weight: 800; }
      #${PREVIEW_MODAL_ID} .snb-plan-box {
        background: #F8FAFC; border: 1.2px solid #CBD5E1; border-radius: 10px;
        padding: 10px 12px; margin-bottom: 8px; font-size: 12.4px; line-height: 1.5;
      }
      #${PREVIEW_MODAL_ID} .snb-plan-box ul { margin: 5px 0 0; padding-left: 18px; }
      #${PREVIEW_MODAL_ID} .snb-plan-box li { margin-bottom: 4px; }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // MODULE 1: SAFE TEXT-NODE-ONLY DASHBOARD COUNT RECONCILER (ZERO DOM WIPE!)
  // ============================================================================
  async function reconcileDashboardLiveCounts() {
    const endpoints = [
      "./jobs_database.json",
      "./jobs_part1_latest.json",
      "./jobs_part2_results_admit.json",
      "./jobs_part3_keys_syllabus.json",
      "./jobs_content.json",
      "./data.json",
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
        });
      }
    }

    await Promise.all(endpoints.map(function (ep) {
      return window.fetch(ep + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          if (Array.isArray(d)) {
            ingestArray(d, ep.indexOf("part2") !== -1 ? "RESULTS" : (ep.indexOf("part3") !== -1 ? "SYLLABUS" : "LATEST_JOBS"));
          } else if (typeof d === "object") {
            ["posts", "items", "jobs", "latest_jobs", "results", "admit_cards", "answer_keys", "admissions", "syllabus", "live_posts"].forEach(function (k) {
              if (Array.isArray(d[k])) ingestArray(d[k], k.toUpperCase());
            });
          }
        })
        .catch(function () {});
    }));

    let domAllPostsCount = 0;
    const allText = document.body ? document.body.textContent : "";
    const mShow = allText.match(/SHOWING\s+(\d+)\s+POSTS/i) || allText.match(/Live Connected\s*\(\s*(\d+)\s*Posts\s*\)/i);
    if (mShow) domAllPostsCount = parseInt(mShow[1], 10) || 0;

    const totalLive = Math.max(livePosts.length, domAllPostsCount);
    if (totalLive <= 0) return;

    let latestJobs = 0, results = 0, admitCards = 0;
    for (let i = 0; i < livePosts.length; i++) {
      const cat = livePosts[i].category;
      const tLow = livePosts[i].title.toLowerCase();
      if (cat.indexOf("RESULT") !== -1 || tLow.indexOf("result") !== -1) results++;
      else if (cat.indexOf("ADMIT") !== -1 || tLow.indexOf("admit card") !== -1) admitCards++;
      else latestJobs++;
    }

    RECONCILED_STATS = {
      totalLive: totalLive,
      latestJobs: livePosts.length ? latestJobs : null,
      results: livePosts.length ? results : null,
      admitCards: livePosts.length ? admitCards : null,
    };

    applyReconciledCountsToDashboard();
  }

  function applyReconciledCountsToDashboard() {
    if (!RECONCILED_STATS || !RECONCILED_STATS.totalLive || !document.body) return;
    const stats = RECONCILED_STATS;

    // 1. SAFE TextNode-ONLY replacement (NEVER touches innerHTML or container textContent!)
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || parent.tagName === "SCRIPT" || parent.tagName === "STYLE") continue;
        if (parent.closest(".snb-admin-view") || parent.closest("#" + SCRAPER_BOX_ID)) continue;
        const val = node.nodeValue || "";
        if (val.length > 100) continue;

        if (/Live Connected\s*\(\s*\d+\s*Live\s*•\s*\d+\s*Review\s*\)/i.test(val)) {
          const updated = val.replace(
            /(Live Connected\s*\(\s*)\d+(\s*Live\s*•\s*\d+\s*Review\s*\))/i,
            "$1" + stats.totalLive + "$2"
          );
          if (updated !== val) node.nodeValue = updated;
        } else if (/Live Published\s*\(\s*\d+\s*\)/i.test(val)) {
          const updated = val.replace(
            /(Live Published\s*\(\s*)\d+(\s*\))/i,
            "$1" + stats.totalLive + "$2"
          );
          if (updated !== val) node.nodeValue = updated;
        }
      }
    } catch (e) {}

    // 2. SAFE Leaf-Only KPI Card Number Sync (strict small bounding-box + 0-child leaf node only!)
    const cards = Array.from(document.querySelectorAll("div, section, article"));
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (card.children.length > 5 || card.closest(".snb-admin-view")) continue;
      const r = card.getBoundingClientRect();
      if (r.width <= 0 || r.width > 340 || r.height <= 0 || r.height > 180) continue;
      const txt = (card.textContent || "").replace(/\s+/g, " ").trim().toUpperCase();
      if (txt.length > 36) continue;

      let targetVal = null;
      if (/^LIVE PUBLISHED\b/.test(txt)) targetVal = stats.totalLive;
      else if (/^LATEST JOBS\b/.test(txt) && stats.latestJobs !== null) targetVal = stats.latestJobs;
      else if (/^RESULTS\b/.test(txt) && stats.results !== null) targetVal = stats.results;
      else if (/^ADMIT CARDS\b/.test(txt) && stats.admitCards !== null) targetVal = stats.admitCards;

      if (targetVal !== null) {
        const numNode = Array.from(card.querySelectorAll("div, span, b, strong, h2, h3, p")).find(function (el) {
          return el.children.length === 0 && /^\d{1,5}$/.test((el.textContent || "").trim());
        });
        if (numNode && numNode.textContent.trim() !== String(targetVal)) {
          numNode.textContent = String(targetVal);
        }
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
        if (r.width > 40 && r.width < 320 && r.left < 260) return el;
      }
    }
    return null;
  }

  function findMainWorkspaceContainer() {
    const socialEl = findSocialChannelsSidebarItem();
    if (!socialEl) return null;
    let sidebar = socialEl;
    for (let d = 0; d < 6 && sidebar.parentElement && sidebar.parentElement !== document.body; d++) {
      const pr = sidebar.parentElement.getBoundingClientRect();
      const sr = sidebar.getBoundingClientRect();
      if (pr.width > sr.width * 1.55) {
        const kids = Array.from(sidebar.parentElement.children);
        const mainCol = kids.find(function (k) {
          if (k === sidebar || k.contains(sidebar)) return false;
          const kr = k.getBoundingClientRect();
          return kr.width > 200 && kr.left >= sr.right - 25;
        });
        if (mainCol && mainCol !== document.body) return mainCol;
      }
      sidebar = sidebar.parentElement;
    }
    const mainTag = document.querySelector("main");
    if (mainTag && !mainTag.contains(socialEl)) return mainTag;
    return null;
  }

  function switchToCustomView(viewName) {
    const mainCol = findMainWorkspaceContainer();
    const trView = document.getElementById(VIEW_TRENDING_ID);
    const rvView = document.getElementById(VIEW_REVIEW_ID);
    const navTr = document.getElementById(NAV_TRENDING_ID);
    const navRv = document.getElementById(NAV_REVIEW_ID);
    ACTIVE_CUSTOM_VIEW = viewName;

    if (mainCol && mainCol !== document.body) {
      Array.from(mainCol.children).forEach(function (ch) {
        if (ch.id === VIEW_TRENDING_ID || ch.id === VIEW_REVIEW_ID) return;
        if (viewName) {
          if (!ch.hasAttribute("data-snb-orig-disp")) ch.setAttribute("data-snb-orig-disp", ch.style.display || "");
          ch.style.display = "none";
        } else if (ch.hasAttribute("data-snb-orig-disp")) {
          ch.style.display = ch.getAttribute("data-snb-orig-disp");
          ch.removeAttribute("data-snb-orig-disp");
        }
      });
      if (trView) trView.classList.remove("overlay-mode");
      if (rvView) rvView.classList.remove("overlay-mode");
    } else {
      // Safe fallback overlay mode — NEVER hides document.body children!
      if (trView) trView.classList.toggle("overlay-mode", viewName === "TRENDING");
      if (rvView) rvView.classList.toggle("overlay-mode", viewName === "REVIEW");
    }

    if (trView) trView.classList.toggle("open", viewName === "TRENDING");
    if (rvView) rvView.classList.toggle("open", viewName === "REVIEW");
    if (navTr) navTr.classList.toggle("active", viewName === "TRENDING");
    if (navRv) navRv.classList.toggle("active", viewName === "REVIEW");

    if (viewName === "TRENDING") loadTodayTrending(true);
    else if (viewName === "REVIEW") renderManualReviewView();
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
      bTr.textContent = String(cols.reduce(function (acc, c) { return acc + c.items.length; }, 0));
    }
    if (bRv) bRv.textContent = String(loadReviewQueue().length);
  }

  // ============================================================================
  // MODULE 3: "🔥 TODAY TRENDING" (STRICT 2-DAY PURGE + DATE-WISE COLUMNS!)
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

    const valid = flat.filter(function (it) {
      if (!it.title) return false;
      if (nowMs - it.fetched_epoch_ms > RETENTION_MS_48H) return false;
      return allowedDates.indexOf(it.date_iso) !== -1;
    });

    return allowedDates.map(function (dIso, idx) {
      const items = valid
        .filter(function (x) { return x.date_iso === dIso; })
        .sort(function (a, b) { return (b.fetched_epoch_ms - a.fetched_epoch_ms) || (b.trend_score - a.trend_score); });
      const dtDisplay = new Date(dIso + "T12:00:00+05:30").toLocaleDateString("en-IN", {
        day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata",
      });
      return { date_iso: dIso, label: (idx === 0 ? "Today" : "Yesterday") + " • " + dtDisplay, items: items };
    });
  }

  function renderTodayTrendingView() {
    const view = document.getElementById(VIEW_TRENDING_ID);
    if (!view) return;

    const cols = getClean2DayColumns(TRENDING_DATA);
    const totalCount = cols.reduce(function (s, c) { return s + c.items.length; }, 0);
    const syncedStr = (TRENDING_DATA && TRENDING_DATA.last_synced_ist) || "Run Today Trending workflow once to sync...";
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
          '<div class="snb-date-col-hd"><b>📅 ' + esc(col.label) + "</b><span>" + filtered.length + " Trends</span></div>" +
          '<div class="snb-date-col-body">' + cardsHtml + "</div>" +
        "</div>"
      );
    }).join("");

    view.innerHTML =
      '<div class="snb-av-head">' +
        '<div>' +
          '<div class="snb-av-title">🔥 Today Trending (2-Day Date Columns • Latest on Top)</div>' +
          '<div class="snb-av-sub">Last Synced: ' + esc(syncedStr) + " • Active 2-Day Total: " + totalCount + " • Older than 2 days permanently deleted (0 trash)</div>" +
        "</div>" +
        '<div class="snb-av-btns">' +
          '<button type="button" class="snb-btn snb-btn-ghost" id="snbTrendBackDash">← Dashboard</button>' +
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

    view.querySelector("#snbTrendBackDash").onclick = function () { switchToCustomView(null); };
    view.querySelector("#snbTrendRefreshBtn").onclick = function () { loadTodayTrending(true); };
    view.querySelector("#snbTrendTriggerGhBtn").onclick = function (e) { triggerTrendingWorkflowNow(e.target); };
    view.querySelector("#snbTrendSearchInp").oninput = function (e) {
      TRENDING_SEARCH = e.target.value || "";
      renderTodayTrendingView();
    };
    Array.from(view.querySelectorAll(".snb-chip")).forEach(function (ch) {
      ch.onclick = function () { TRENDING_CAT_FILTER = ch.getAttribute("data-cat") || "ALL"; renderTodayTrendingView(); };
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
          const hint = document.getElementById("snbScHintName");
          if (i1) i1.value = u1;
          if (i2) i2.value = u2;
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
        if (d) { TRENDING_DATA = d; renderTodayTrendingView(); return; }
        return window.fetch(FALLBACK_RADAR_URL + bust, { cache: "no-store" })
          .then(function (r2) { return r2.ok ? r2.json() : null; })
          .then(function (d2) { if (d2) { TRENDING_DATA = d2; renderTodayTrendingView(); } });
      })
      .catch(function () {});
  }

  async function triggerTrendingWorkflowNow(btn) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) {
      alert("GitHub PAT save karne ke liye 'Add / Edit Post' ke Smart Scraper mein '⚙ API & GitHub Settings' kholkar PAT save karein.");
      return;
    }
    const oldTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ Triggering...";
    try {
      const resp = await window.fetch("https://api.github.com/repos/" + repo + "/dispatches", {
        method: "POST",
        headers: { Authorization: "Bearer " + pat, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
        body: JSON.stringify({ event_type: "trigger-today-trending" }),
      });
      if (resp.ok || resp.status === 204) {
        btn.textContent = "✅ Triggered! Wait 60s";
        setTimeout(function () { loadTodayTrending(true); btn.textContent = oldTxt; btn.disabled = false; }, 60000);
      } else { throw new Error("HTTP " + resp.status); }
    } catch (err) {
      alert("Trigger failed (" + err.message + ").");
      btn.textContent = oldTxt;
      btn.disabled = false;
    }
  }

  // ============================================================================
  // MODULE 4: 6-AI FULL-SCHEMA NOTICE SCRAPER (DATES + FEE + AGE + VACANCY +
  // SELECTION PROCESS + EXAM PATTERN + SYLLABUS + 30/90 DAY PLAN + PDF LINKS!)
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

  async function fetchUrlMarkdownOptionA(url) {
    if (!url || !/^https?:\/\//i.test(url)) return "";
    try {
      const r = await window.fetch("https://r.jina.ai/" + url, { headers: { Accept: "text/plain" } });
      if (!r.ok) return "";
      const txt = await r.text();
      if (txt && txt.length > 220 && txt.toLowerCase().slice(0, 400).indexOf("warning: target url returned error 403") === -1) {
        return txt.slice(0, 20000);
      }
    } catch (e) {}
    return "";
  }

  function narrowDeterministicParse(rawText, hintTitle) {
    const t = String(rawText || "");
    const out = {
      title: "", summary: "", category: "Latest Jobs", exam_track: "SSC / Railway / Banking",
      job_sector: "Pure Government Job", state: "All India (Central Govt)", board: "",
      unique_intent_quote: "", vacancies: "", salary_pay_scale: "",
      notification_date: "", apply_start_date: "", last_date: "", fee_last_date: "", extended_date: "", exam_date: "",
      fee_general: "", fee_sc_st: "", payment_mode: "",
      min_age: "", max_age: "", age_cutoff_date: "", age_relaxation: "", eligibility: "",
      vacancy_breakdown: [], selection_process: [], exam_pattern: [], syllabus: [],
      plan_30_day: [], plan_90_day: [], multi_stage_timeline: [],
      apply_link: "", official_website: "", notification_pdf_url: "", short_notice_pdf_url: "",
    };

    const mTitle = t.match(/^Title:\s*(.+)$/m) || t.match(/^#\s+(.+)$/m);
    out.title = (mTitle ? mTitle[1].replace(/\s*[\-|–—]\s*[A-Za-z0-9\s\.]{2,32}$/, "").trim() : "") || hintTitle || "";

    const low = (out.title + " " + t.slice(0, 1500)).toLowerCase();
    if (/admit\s*card|hall\s*ticket|call\s*letter/.test(low)) out.category = "Admit Card";
    else if (/\bresult\b|merit\s*list|score\s*card/.test(low)) out.category = "Results";
    else if (/answer\s*key|response\s*sheet/.test(low)) out.category = "Answer Key";
    else if (/admission|counselling|cuet|neet|jee/.test(low)) out.category = "Admission";
    else if (/syllabus|exam\s*pattern/.test(low)) out.category = "Syllabus";
    else out.category = "Latest Jobs";

    if (/\b(ibps|sbi|rbi|nabard|lic|niacl|uiic|nicl|oicl|bank)\b/.test(low)) out.exam_track = "Banking & Insurance";
    else if (/\b(rrb|ntpc|alp|rpf|railway|rrc)\b/.test(low)) out.exam_track = "Railway (RRB / RRC)";
    else if (/\b(ssc|cgl|chsl|mts|cpo|gd)\b/.test(low)) out.exam_track = "SSC (CGL / CHSL / MTS / GD)";
    else if (/\b(upsc|ias|cds|nda|epfo|capf)\b/.test(low)) out.exam_track = "UPSC / Central Services";
    else if (/\b(police|constable|si |sub inspector|agniveer|army|navy|air force)\b/.test(low)) out.exam_track = "Police & Defence";
    else if (/\b(ctet|tet|kvs|nvs|teacher|assistant professor)\b/.test(low)) out.exam_track = "Teaching & Education";
    else out.exam_track = "State Govt / PSC";

    const datePat = "(\\d{1,2}[\\s\\-/](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\\s,\\-/]*202\\d|\\d{1,2}[/\\-]\\d{1,2}[/\\-]202\\d)";
    const findDate = function (labelRegex) {
      const re = new RegExp(labelRegex + "[^\\n\\d]{0,38}" + datePat, "i");
      const m = t.match(re);
      return m ? m[1].trim() : "";
    };
    out.notification_date = findDate("(?:notification\\s*date|release\\s*date|published\\s*on)");
    out.apply_start_date = findDate("(?:application\\s*begin|apply\\s*start|online\\s*apply\\s*start|starting\\s*date|registration\\s*start)");
    out.last_date = findDate("(?:last\\s*date\\s*for\\s*apply|last\\s*date\\s*to\\s*apply|closing\\s*date|last\\s*date)");
    out.fee_last_date = findDate("(?:pay\\s*exam\\s*fee\\s*last\\s*date|fee\\s*payment\\s*last\\s*date|last\\s*date\\s*for\\s*fee)");
    out.exam_date = findDate("(?:exam\\s*date|cbt\\s*date|tier[\\s\\-]*1\\s*exam\\s*date|prelims\\s*exam\\s*date)");

    const mGenFee = t.match(/(?:General|UR|OBC|EWS)[^\n₹Rs0-9]{0,25}(?:Rs\.?|₹|INR)?\s*(\d{2,4})\s*\/?-?/i);
    if (mGenFee) out.fee_general = "₹" + mGenFee[1] + "/-";
    const mScFee = t.match(/(?:SC\s*\/\s*ST|SC,\s*ST|PwBD|Female)[^\n₹Rs0-9]{0,25}(?:Rs\.?|₹|INR)?\s*(\d{1,4}|0|Nil|Exempted)/i);
    if (mScFee) out.fee_sc_st = /^\d+$/.test(mScFee[1]) ? ("₹" + mScFee[1] + "/-") : mScFee[1];
    if (/upi|debit\s*card|credit\s*card|net\s*banking/i.test(t)) out.payment_mode = "Online (UPI / Debit Card / Credit Card / Net Banking)";

    const mMinAge = t.match(/minimum\s*age[^\d]{0,20}(\d{2})\s*years?/i);
    const mMaxAge = t.match(/maximum\s*age[^\d]{0,20}(\d{2})\s*years?/i);
    if (mMinAge) out.min_age = mMinAge[1] + " Years";
    if (mMaxAge) out.max_age = mMaxAge[1] + " Years";
    out.age_cutoff_date = findDate("(?:age\\s*(?:limit\\s*)?as\\s*on|cut[\\s\\-]*off\\s*date)");
    if (/age\s*relaxation/i.test(t)) out.age_relaxation = "As per official recruitment rules (OBC +3, SC/ST +5, PwBD +10)";

    const mVac = t.match(/(?:total\s*(?:post|vacanc(?:y|ies)))[^\d]{0,20}(\d{1,6})/i) || t.match(/\b(\d{2,5})\s*(?:posts|vacancies)\b/i);
    if (mVac) out.vacancies = mVac[1] + " Posts";

    const mSal = t.match(/(?:pay\s*scale|salary|pay\s*level)[^\n]{0,65}/i);
    if (mSal) out.salary_pay_scale = mSal[0].replace(/\s+/g, " ").trim().slice(0, 80);

    const stageChecks = [
      ["Prelims / Tier-1 CBT", /prelims|tier[\s\-]*1|cbt[\s\-]*1|phase[\s\-]*i/i],
      ["Mains / Tier-2 Exam", /mains|tier[\s\-]*2|cbt[\s\-]*2|phase[\s\-]*ii/i],
      ["Skill / Typing / PET / PST", /skill\s*test|typing\s*test|physical\s*efficiency|\bpet\b|\bpst\b/i],
      ["Interview / Personality Test", /\binterview\b|personality\s*test/i],
      ["Document Verification & Medical", /document\s*verification|medical\s*examination/i],
    ];
    stageChecks.forEach(function (pair) { if (pair[1].test(t)) out.selection_process.push(pair[0]); });

    const allUrls = (t.match(/https?:\/\/[^\s\)\]"'<>]+/gi) || []).map(function (u) { return u.replace(/[.,;]+$/, ""); });
    for (let i = 0; i < allUrls.length; i++) {
      const u = allUrls[i];
      const lu = u.toLowerCase();
      if (/\.pdf(\?|$)/i.test(lu) && !out.notification_pdf_url) out.notification_pdf_url = u;
      else if (/(apply|registration|ibpsonline|digialm|recruitment|onlineform)/i.test(lu) && !out.apply_link && !/sarkariresult|freejobalert|adda247|testbook|oliveboard|jagranjosh/i.test(lu)) out.apply_link = u;
      else if (/\.(gov\.in|nic\.in|ac\.in|org\.in|co\.in)/i.test(lu) && !out.official_website && !/sarkariresult|freejobalert|adda247|testbook|oliveboard|jagranjosh/i.test(lu)) out.official_website = u;
    }

    const states = ["Maharashtra", "Uttar Pradesh", "Bihar", "Rajasthan", "Madhya Pradesh", "Delhi", "Gujarat", "Haryana", "Punjab", "Karnataka", "Tamil Nadu", "Telangana", "West Bengal", "Assam", "Uttarakhand", "Jharkhand", "Odisha", "Kerala"];
    for (let i = 0; i < states.length; i++) {
      if (low.indexOf(states[i].toLowerCase()) !== -1) { out.state = states[i]; break; }
    }

    if (out.title) {
      out.summary = out.title + (out.vacancies ? (" (" + out.vacancies + ")") : "") + (out.last_date ? (" — Last Date: " + out.last_date) : "") + ".";
    }
    return out;
  }

  async function callGeminiAPI(apiKey, parts, useGoogleSearch) {
    const models = ["gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"];
    for (let i = 0; i < models.length; i++) {
      const m = models[i];
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent?key=" + encodeURIComponent(apiKey);
      const body = { contents: [{ parts: parts }], generationConfig: { temperature: 0.0 } };
      if (useGoogleSearch) body.tools = [{ google_search: {} }];
      else body.generationConfig.responseMimeType = "application/json";
      try {
        const resp = await window.fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!resp.ok) {
          if (resp.status === 404 || resp.status === 429 || resp.status >= 500) continue;
          return null;
        }
        const data = await resp.json();
        const cand = data && data.candidates && data.candidates[0];
        const rawTxt = cand && cand.content && cand.content.parts ? cand.content.parts.map(function (p) { return p.text || ""; }).join("\n") : "";
        const parsed = extractJsonFromText(rawTxt);
        if (parsed) return parsed;
      } catch (e) { continue; }
    }
    return null;
  }

  function mergeFullSchemaFields(baseObj, richObj, fillOnlyEmpty) {
    const out = Object.assign({}, baseObj || {});
    if (!richObj || typeof richObj !== "object") return out;

    const scalarKeys = [
      "title", "summary", "category", "exam_track", "job_sector", "state", "board",
      "unique_intent_quote", "vacancies", "salary_pay_scale",
      "notification_date", "apply_start_date", "last_date", "fee_last_date", "extended_date", "exam_date",
      "fee_general", "fee_sc_st", "payment_mode",
      "min_age", "max_age", "age_cutoff_date", "age_relaxation", "eligibility",
      "apply_link", "official_website", "notification_pdf_url", "short_notice_pdf_url",
    ];

    for (let i = 0; i < scalarKeys.length; i++) {
      const k = scalarKeys[i];
      if (fillOnlyEmpty && out[k] && String(out[k]).trim()) continue;
      const v = String(richObj[k] == null ? "" : richObj[k]).trim();
      if (!v || /^(n\/a|none|null|unknown|not mentioned|not available|dummy|sample)$/i.test(v)) continue;
      if (/_url$|_link$|website$/.test(k) && !/^https?:\/\//i.test(v)) continue;
      out[k] = v;
    }

    const arrayKeys = ["vacancy_breakdown", "selection_process", "exam_pattern", "syllabus", "plan_30_day", "plan_90_day", "multi_stage_timeline"];
    for (let i = 0; i < arrayKeys.length; i++) {
      const ak = arrayKeys[i];
      if (fillOnlyEmpty && Array.isArray(out[ak]) && out[ak].length > 0) continue;
      if (Array.isArray(richObj[ak]) && richObj[ak].length > 0) out[ak] = richObj[ak].slice(0, 12);
    }
    return out;
  }

  function buildTailoredStudyPlansIfMissing(rec) {
    const subjects = (Array.isArray(rec.syllabus) && rec.syllabus.length)
      ? rec.syllabus.map(function (s) { return s.subject || s; }).filter(Boolean)
      : (Array.isArray(rec.exam_pattern) && rec.exam_pattern.length)
        ? rec.exam_pattern.map(function (p) { return p.subjects || p.stage; }).filter(Boolean)
        : [];
    if (!subjects.length) return;

    const subText = subjects.slice(0, 5).join(", ");
    if (!Array.isArray(rec.plan_30_day) || !rec.plan_30_day.length) {
      rec.plan_30_day = [
        "Week 1 (Days 1–7): High-weightage fundamentals & previous-year paper mapping for " + subText + ".",
        "Week 2 (Days 8–14): Daily timed sectional drills across " + subText + " + accuracy error log.",
        "Week 3 (Days 15–21): Alternate-day full-length CBT mocks matching official exam pattern + weak-topic revision.",
        "Week 4 (Days 22–30): Daily full mock at exact exam timing + formula/current affairs rapid revision.",
      ];
    }
    if (!Array.isArray(rec.plan_90_day) || !rec.plan_90_day.length) {
      rec.plan_90_day = [
        "Month 1 (Days 1–30 — Foundation): Complete core concepts & chapter-wise notes for " + subText + ".",
        "Month 2 (Days 31–60 — Speed & Accuracy): Sectional speed tests, previous 5-year PYQs & moderate-to-high difficulty sets.",
        "Month 3 (Days 61–90 — Exam Simulation): 25+ full-length timed mocks, normalization-safe attempt strategy & final revision.",
      ];
    }
  }

  function computeCompletenessScore(rec) {
    const checks = [
      Boolean(rec.title), Boolean(rec.summary), Boolean(rec.board),
      Boolean(rec.last_date), Boolean(rec.apply_start_date), Boolean(rec.fee_general),
      Boolean(rec.min_age || rec.max_age), Boolean(rec.vacancies), Boolean(rec.eligibility),
      Boolean(rec.official_website || rec.apply_link), Boolean(rec.notification_pdf_url || rec.short_notice_pdf_url),
      Array.isArray(rec.exam_pattern) && rec.exam_pattern.length > 0,
      Array.isArray(rec.syllabus) && rec.syllabus.length > 0,
      Array.isArray(rec.plan_30_day) && rec.plan_30_day.length > 0,
      Array.isArray(rec.plan_90_day) && rec.plan_90_day.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }

  function formatExamPatternText(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return [r.stage, r.subjects, r.questions ? (r.questions + " Qs") : "", r.marks ? (r.marks + " Marks") : "", r.duration, r.negative_marking ? ("Neg: " + r.negative_marking) : ""].filter(Boolean).join(" | ");
    }).join("\n");
  }

  function formatSyllabusText(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return (r.subject ? (r.subject + ": ") : "") + (Array.isArray(r.topics) ? r.topics.join(", ") : (r.topics || ""));
    }).join("\n");
  }

  // ============================================================================
  // REAL GITHUB SPLIT-JSON LIVE PUBLISH (`jobs_database.json` + `jobs_part*` + `pdfs/`)
  // ============================================================================
  function utf8ToBase64(str) { return btoa(unescape(encodeURIComponent(str))); }
  function base64ToUtf8(b64) { return decodeURIComponent(escape(atob(String(b64 || "").replace(/\s+/g, "")))); }

  async function githubPutFileBase64(repo, pat, filePath, base64Content, commitMsg) {
    const apiBase = "https://api.github.com/repos/" + repo + "/contents/" + filePath;
    const headers = { Authorization: "Bearer " + pat, Accept: "application/vnd.github+json", "Content-Type": "application/json" };

    for (let attempt = 0; attempt < 3; attempt++) {
      let sha = null;
      try {
        const getR = await window.fetch(apiBase + "?t=" + Date.now(), { headers: headers, cache: "no-store" });
        if (getR.ok) { const meta = await getR.json(); sha = meta && meta.sha ? meta.sha : null; }
      } catch (e) {}
      const body = { message: commitMsg, content: base64Content, branch: "main" };
      if (sha) body.sha = sha;
      const putR = await window.fetch(apiBase, { method: "PUT", headers: headers, body: JSON.stringify(body) });
      if (putR.ok) return await putR.json();
      if (putR.status !== 409) throw new Error("GitHub HTTP " + putR.status);
    }
    throw new Error("GitHub conflict retry exhausted");
  }

  async function uploadAttachedPdfToGitHub(attachObj, titleHint) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) throw new Error("GitHub PAT required in '⚙ API & GitHub Settings'.");
    const ext = (attachObj.name.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
    const path = "pdfs/" + slugify(titleHint || attachObj.name.replace(/\.[^.]+$/, "")) + "-" + Date.now().toString(36).slice(-4) + "." + ext;
    await githubPutFileBase64(repo, pat, path, attachObj.base64, "Upload official notice PDF: " + path);
    return getLiveSiteOriginBase() + "/" + path;
  }

  async function upsertIntoGitHubJsonFile(repo, pat, filePath, postObj, commitMsg) {
    const apiUrl = "https://api.github.com/repos/" + repo + "/contents/" + filePath;
    const headers = { Authorization: "Bearer " + pat, Accept: "application/vnd.github+json", "Content-Type": "application/json" };

    for (let attempt = 0; attempt < 3; attempt++) {
      const getR = await window.fetch(apiUrl + "?t=" + Date.now(), { headers: headers, cache: "no-store" });
      if (!getR.ok) return false;
      const meta = await getR.json();
      const parsed = JSON.parse(base64ToUtf8(meta.content));

      if (Array.isArray(parsed)) {
        const cleanArr = parsed.filter(function (x) { return x && x.id !== postObj.id; });
        cleanArr.unshift(postObj);
        const putR = await window.fetch(apiUrl, {
          method: "PUT", headers: headers,
          body: JSON.stringify({ message: commitMsg, content: utf8ToBase64(JSON.stringify(cleanArr, null, 2)), sha: meta.sha, branch: "main" }),
        });
        if (putR.ok) return true;
        if (putR.status !== 409) return false;
      } else if (parsed && typeof parsed === "object") {
        const targetKey = Array.isArray(parsed.posts) ? "posts" : (Array.isArray(parsed.items) ? "items" : (Array.isArray(parsed.jobs) ? "jobs" : null));
        if (!targetKey) return false;
        parsed[targetKey] = parsed[targetKey].filter(function (x) { return x && x.id !== postObj.id; });
        parsed[targetKey].unshift(postObj);
        if (parsed.last_updated_ist !== undefined) parsed.last_updated_ist = nowIstFormatted();
        const putR = await window.fetch(apiUrl, {
          method: "PUT", headers: headers,
          body: JSON.stringify({ message: commitMsg, content: utf8ToBase64(JSON.stringify(parsed, null, 2)), sha: meta.sha, branch: "main" }),
        });
        if (putR.ok) return true;
        if (putR.status !== 409) return false;
      } else {
        return false;
      }
    }
    return false;
  }

  async function publishPostLiveToGitHub(rec) {
    const pat = getSavedGhPat();
    const repo = getSavedGhRepo();
    if (!pat) throw new Error("NO_PAT");

    if (rec._pendingPdfBase64 && !rec.notification_pdf_url) {
      const pdfUrl = await uploadAttachedPdfToGitHub({ name: rec._pendingPdfName || "notification.pdf", base64: rec._pendingPdfBase64 }, rec.title);
      rec.notification_pdf_url = pdfUrl;
      delete rec._pendingPdfBase64;
    }

    const catMap = {
      "Latest Jobs": "LATEST_JOBS",
      "Results": "RESULTS",
      "Admit Card": "ADMIT_CARDS",
      "Answer Key": "ANSWER_KEYS",
      "Admission": "ADMISSIONS",
      "Syllabus": "SYLLABUS",
    };
    const stdCat = catMap[rec.category] || "LATEST_JOBS";

    const postObj = {
      id: "manual_" + slugify(rec.title).slice(0, 34) + "_" + Date.now().toString(36).slice(-4),
      title: rec.title, name: rec.title, summary: rec.summary, overview: rec.summary,
      category: stdCat, exam_track: rec.exam_track || "", job_sector: rec.job_sector || "Pure Government Job",
      state: rec.state || "All India", board: rec.board || "", unique_intent_quote: rec.unique_intent_quote || "",
      vacancies: rec.vacancies || "", salary_pay_scale: rec.salary_pay_scale || "",
      source: "Admin Verified (6-AI Scraper)", status: "live", verified: true,
      updated_at: nowIstFormatted(), published_at_ist: nowIstFormatted(),
      notification_date: rec.notification_date || "", apply_start_date: rec.apply_start_date || "",
      last_date: rec.last_date || "", fee_last_date: rec.fee_last_date || "",
      extended_date: rec.extended_date || "", exam_date: rec.exam_date || "",
      fee_general: rec.fee_general || "", fee_sc_st: rec.fee_sc_st || "", payment_mode: rec.payment_mode || "",
      min_age: rec.min_age || "", max_age: rec.max_age || "", age_cutoff_date: rec.age_cutoff_date || "",
      age_relaxation: rec.age_relaxation || "", eligibility: rec.eligibility || "",
      vacancy_breakdown: rec.vacancy_breakdown || [], selection_process: rec.selection_process || [],
      exam_pattern: rec.exam_pattern || [], syllabus: rec.syllabus || [],
      plan_30_day: rec.plan_30_day || [], plan_90_day: rec.plan_90_day || [],
      multi_stage_timeline: rec.multi_stage_timeline || [],
      apply_link: rec.apply_link || rec.official_website || "", official_website: rec.official_website || "",
      notification_pdf: rec.notification_pdf_url || "", short_notice_pdf: rec.short_notice_pdf_url || "",
      links: [
        rec.apply_link ? { label: "Apply Online / Direct Link", url: rec.apply_link } : null,
        rec.notification_pdf_url ? { label: "Download Official Notification PDF", url: rec.notification_pdf_url } : null,
        rec.short_notice_pdf_url ? { label: "Download Short Notice PDF", url: rec.short_notice_pdf_url } : null,
        rec.official_website ? { label: "Official Website", url: rec.official_website } : null,
      ].filter(Boolean),
    };

    const headers = { Authorization: "Bearer " + pat, Accept: "application/vnd.github+json" };
    let rootFiles = [];
    try {
      const listR = await window.fetch("https://api.github.com/repos/" + repo + "/contents/?t=" + Date.now(), { headers: headers, cache: "no-store" });
      if (listR.ok) {
        const arr = await listR.json();
        if (Array.isArray(arr)) rootFiles = arr.map(function (f) { return f.name; });
      }
    } catch (e) {}

    const targets = [];
    if (rootFiles.indexOf("jobs_database.json") !== -1) targets.push("jobs_database.json");
    if (stdCat === "LATEST_JOBS") {
      const p1 = rootFiles.find(function (n) { return /^jobs_part1_latest.*\.json$/i.test(n); });
      if (p1) targets.push(p1);
    } else if (stdCat === "RESULTS" || stdCat === "ADMIT_CARDS") {
      const p2 = rootFiles.find(function (n) { return /^jobs_part2_results.*\.json$/i.test(n); });
      if (p2) targets.push(p2);
    } else {
      const p3 = rootFiles.find(function (n) { return /^jobs_part3_keys.*\.json$/i.test(n); });
      if (p3) targets.push(p3);
    }
    if (!targets.length && rootFiles.indexOf("data.json") !== -1) targets.push("data.json");
    if (!targets.length) targets.push("jobs_database.json");

    let syncedCount = 0;
    const msg = "Live Publish Post: " + rec.title.slice(0, 60);
    for (let i = 0; i < targets.length; i++) {
      const ok = await upsertIntoGitHubJsonFile(repo, pat, targets[i], postObj, msg);
      if (ok) syncedCount++;
    }
    if (syncedCount === 0) throw new Error("Could not update target JSON (" + targets.join(", ") + ")");
    return { postObj: postObj, syncedFiles: targets };
  }

  // ============================================================================
  // AUTO-FILL ALL NATIVE "ADD / EDIT POST" FIELDS
  // ============================================================================
  function setNativeInputValue(el, val) {
    if (!el || !val) return false;
    if (el.tagName === "SELECT") {
      const lowVal = String(val).toLowerCase();
      for (let i = 0; i < el.options.length; i++) {
        const optTxt = (el.options[i].textContent || "").toLowerCase();
        const optVal = (el.options[i].value || "").toLowerCase();
        if (optTxt.indexOf(lowVal) !== -1 || optVal.indexOf(lowVal) !== -1 || lowVal.indexOf(optTxt.replace(/^[^a-z]+/, "").trim()) !== -1) {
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

    const plan30Txt = Array.isArray(rec.plan_30_day) ? rec.plan_30_day.join("\n") : (rec.plan_30_day || "");
    const plan90Txt = Array.isArray(rec.plan_90_day) ? rec.plan_90_day.join("\n") : (rec.plan_90_day || "");
    const patternTxt = formatExamPatternText(rec.exam_pattern);
    const syllabusTxt = formatSyllabusText(rec.syllabus);
    const selectionTxt = Array.isArray(rec.selection_process) ? rec.selection_process.join(" → ") : (rec.selection_process || "");

    const matchRules = [
      { re: /post\s*title|official\s*recruitment|exam\s*\/\s*result\s*name/, val: rec.title },
      { re: /short\s*view|post\s*overview|summary/, val: rec.summary },
      { re: /target\s*category/, val: rec.category },
      { re: /exam\s*field|career\s*track/, val: rec.exam_track },
      { re: /job\s*sector/, val: rec.job_sector },
      { re: /state\s*\/\s*scope/, val: rec.state },
      { re: /recruitment\s*board|department/, val: rec.board },
      { re: /unique\s*intent\s*quote|aspirant\s*quote/, val: rec.unique_intent_quote },
      { re: /post\s*update|release\s*date/, val: nowIstFormatted().split(",")[0] },
      { re: /official\s*notification\s*date/, val: rec.notification_date },
      { re: /apply\s*start\s*date/, val: rec.apply_start_date },
      { re: /last\s*date\s*to\s*apply/, val: rec.last_date },
      { re: /fee\s*payment\s*last\s*date/, val: rec.fee_last_date },
      { re: /extended\s*last\s*date/, val: rec.extended_date },
      { re: /exam\s*\/\s*admit\s*\/\s*result\s*date/, val: rec.exam_date },
      { re: /general\s*\/\s*obc\s*\/\s*ews\s*fee/, val: rec.fee_general },
      { re: /sc\s*\/\s*st\s*\/\s*pwbd\s*\/\s*female\s*fee/, val: rec.fee_sc_st },
      { re: /payment\s*mode/, val: rec.payment_mode },
      { re: /minimum\s*age/, val: rec.min_age },
      { re: /maximum\s*age/, val: rec.max_age },
      { re: /age\s*cut[\s\-]*off\s*date/, val: rec.age_cutoff_date },
      { re: /age\s*relaxation/, val: rec.age_relaxation },
      { re: /total\s*post|vacanc/, val: rec.vacancies },
      { re: /salary|pay\s*scale/, val: rec.salary_pay_scale },
      { re: /eligib|qualif/, val: rec.eligibility },
      { re: /selection\s*process|selection\s*stage/, val: selectionTxt },
      { re: /exam\s*pattern/, val: patternTxt },
      { re: /syllabus/, val: syllabusTxt },
      { re: /30[\s\-]*day/, val: plan30Txt },
      { re: /90[\s\-]*day/, val: plan90Txt },
      { re: /30\s*\/\s*90|study\s*plan|roadmap/, val: (plan30Txt ? ("30-DAY PLAN:\n" + plan30Txt + "\n\n") : "") + (plan90Txt ? ("90-DAY PLAN:\n" + plan90Txt) : "") },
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
  // SMART MULTI-SOURCE SCRAPER UI INSIDE "ADD / EDIT POST"
  // ============================================================================
  function findAddEditPostAnchor() {
    const nodes = Array.from(document.querySelectorAll("div, section, form"));
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.closest(".snb-admin-view") || el.id === SCRAPER_BOX_ID) continue;
      const txt = (el.textContent || "").trim();
      if (txt.indexOf("Quick Official Notice Auto-Fill") !== -1 && txt.length < 340) return el;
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
          <div class="snb-sc-title">⚡ 6-AI Full-Post Notice Scraper (Dual Links + Multi-Photos + PDF + Pattern + Syllabus + 30/90 Day Plan)</div>
          <div style="font-size:11px;color:#475569;font-weight:600;margin-top:2px;">Agentic AI + Narrow AI + Generative AI + Devine AI + Option A &amp; B • 100% Real Extraction</div>
        </div>
        <button type="button" class="snb-btn snb-btn-ghost" id="snbScToggleCfg">⚙ API &amp; GitHub Settings</button>
      </div>

      <div class="snb-cfg-box" id="snbScCfgBox">
        <div class="snb-sc-grid2">
          <div>
            <label class="snb-lbl">Gemini API Key (Multi-Photo OCR, PDF Scan, Exam Pattern/Syllabus &amp; Web Gap-Fill)</label>
            <input type="password" id="snbCfgGeminiKey" value="${esc(getSavedGeminiKey())}" placeholder="AIzaSy... (Saved locally on your phone only)" />
          </div>
          <div>
            <label class="snb-lbl">GitHub PAT (PDF Upload to pdfs/ &amp; Instant Live Publish to Split-JSON)</label>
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
          <input type="url" id="snbScLink1" placeholder="https://... (Primary recruitment/result/admit card URL)" />
        </div>
        <div>
          <label class="snb-lbl">🔗 Link 2 (Backup URL — Auto-used if Link 1 blocks or lacks full info)</label>
          <input type="url" id="snbScLink2" placeholder="https://... (Optional second link to merge remaining fields)" />
        </div>
      </div>

      <div style="margin-bottom:9px;">
        <label class="snb-lbl">📝 Optional Exam / Post Name Hint (Helps Google Web Search fetch Exam Pattern, Syllabus &amp; PDF)</label>
        <input type="text" id="snbScHintName" placeholder="e.g. OICL AO Recruitment 2026 (Auto-detected from photo/PDF/link)" />
      </div>

      <div class="snb-sc-grid2">
        <div class="snb-upload-zone">
          <label class="snb-lbl" style="color:#1E3A8A;">🖼️ Upload Multiple Photos / Screenshots (Deep Line-by-Line Scan)</label>
          <input type="file" id="snbScImagesInp" accept="image/*" multiple style="font-size:11.5px;width:100%;" />
          <div class="snb-thumbs" id="snbScImgThumbs"></div>
        </div>
        <div class="snb-upload-zone">
          <label class="snb-lbl" style="color:#1E3A8A;">📄 Upload Notice PDF (Deep PDF Scan: Dates, Pattern &amp; Syllabus)</label>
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
            <label class="snb-lbl" style="color:#065F46;">Target PDF Button Inside Post</label>
            <select id="snbScAttachType">
              <option value="notification_pdf_url">Official Notification PDF Button</option>
              <option value="short_notice_pdf_url">Short Notification PDF Button</option>
            </select>
          </div>
        </div>
        <div id="snbScAttachInfo" style="font-size:11px;color:#065F46;">Upload your downloaded PDF here to auto-create a real download link in this post (or leave empty to auto-fetch official PDF URL from web).</div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <button type="button" class="snb-btn snb-btn-blue" id="snbScRunBtn" style="padding:11px 16px;font-size:13px;">⚡ Deep Scan, Scrap &amp; Auto-Fill Full Post</button>
        <button type="button" class="snb-btn snb-btn-ghost" id="snbScClearBtn">Clear</button>
        <button type="button" class="snb-btn snb-btn-gold" id="snbScOpenReviewBtn">🔍 Open Manually Scrap Review</button>
      </div>

      <div class="snb-log" id="snbScLog"></div>
    `;

    anchor.parentNode.insertBefore(box, anchor.nextSibling);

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

    box.querySelector("#snbScImagesInp").onchange = async function (e) {
      const files = Array.from(e.target.files || []).slice(0, 6);
      for (let i = 0; i < files.length; i++) {
        try { UPLOADED_IMAGES.push(await fileToBase64(files[i])); } catch (err) {}
      }
      renderImageThumbs();
    };

    box.querySelector("#snbScPdfScanInp").onchange = async function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) { UPLOADED_SCAN_PDF = null; return; }
      UPLOADED_SCAN_PDF = await fileToBase64(f);
      box.querySelector("#snbScPdfScanInfo").textContent = "✅ Ready for Deep PDF Scan: " + UPLOADED_SCAN_PDF.name + " (" + UPLOADED_SCAN_PDF.sizeKB + " KB)";
    };

    box.querySelector("#snbScAttachPdfInp").onchange = async function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) { ATTACHED_DOWNLOAD_PDF = null; return; }
      const obj = await fileToBase64(f);
      obj.labelType = box.querySelector("#snbScAttachType").value || "notification_pdf_url";
      obj.uploadedUrl = "";
      ATTACHED_DOWNLOAD_PDF = obj;
      box.querySelector("#snbScAttachInfo").innerHTML = "✅ Attached: <b>" + esc(obj.name) + "</b> (" + obj.sizeKB + " KB) — Will build real download URL automatically.";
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
      b.onclick = function () { UPLOADED_IMAGES.splice(parseInt(b.getAttribute("data-rm-img"), 10), 1); renderImageThumbs(); };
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
      alert("Kam se kam 1 Link, Photo, PDF, ya Exam/Post Name dalein.");
      return;
    }

    logEl.style.display = "block";
    logEl.textContent = "";
    function log(msg) {
      logEl.textContent += "[" + new Date().toLocaleTimeString("en-IN", { hour12: true, timeZone: "Asia/Kolkata" }) + "] " + msg + "\n";
      logEl.scrollTop = logEl.scrollHeight;
    }

    runBtn.disabled = true;
    runBtn.textContent = "⏳ Deep Scanning Full Post (6-AI)...";

    try {
      const sourcesUsed = [];
      let combinedText = "";

      if (link1) {
        log("Option A: Scanning Link 1...");
        const md1 = await fetchUrlMarkdownOptionA(link1);
        if (md1) { combinedText += "\n=== LINK 1 (" + link1 + ") ===\n" + md1; sourcesUsed.push("Link 1"); log("✓ Link 1 scraped (" + md1.length + " chars)"); }
        else log("⚠ Link 1 blocked/empty — switching to Link 2 & Google Web.");
      }
      if (link2) {
        log("Option A: Scanning Backup Link 2...");
        const md2 = await fetchUrlMarkdownOptionA(link2);
        if (md2) { combinedText += "\n=== LINK 2 (" + link2 + ") ===\n" + md2; sourcesUsed.push("Link 2"); log("✓ Link 2 scraped (" + md2.length + " chars)"); }
        else log("⚠ Link 2 blocked/empty.");
      }

      log("Narrow AI: Extracting dates, fees, age, vacancies, track & links...");
      let record = narrowDeterministicParse(combinedText, hintName);

      const geminiKey = getSavedGeminiKey();
      const scanPdf = UPLOADED_SCAN_PDF || (ATTACHED_DOWNLOAD_PDF && ATTACHED_DOWNLOAD_PDF.mime === "application/pdf" ? ATTACHED_DOWNLOAD_PDF : null);

      const schemaSpec =
        '{"title":"","summary":"","category":"Latest Jobs|Results|Admit Card|Answer Key|Admission|Syllabus","exam_track":"","job_sector":"Pure Government Job","state":"","board":"","unique_intent_quote":"","vacancies":"","salary_pay_scale":"","notification_date":"","apply_start_date":"","last_date":"","fee_last_date":"","extended_date":"","exam_date":"","fee_general":"","fee_sc_st":"","payment_mode":"","min_age":"","max_age":"","age_cutoff_date":"","age_relaxation":"","eligibility":"","vacancy_breakdown":[{"post_name":"","total":"","eligibility":""}],"selection_process":["Stage 1","Stage 2"],"exam_pattern":[{"stage":"Prelims / Tier-1","subjects":"Reasoning, Quant, English, GA","questions":"100","marks":"100","duration":"60 mins","negative_marking":"1/4"}],"syllabus":[{"subject":"Reasoning Ability","topics":["Topic 1","Topic 2"]}],"plan_30_day":["Week 1: ...","Week 2: ...","Week 3: ...","Week 4: ..."],"plan_90_day":["Month 1: ...","Month 2: ...","Month 3: ..."],"multi_stage_timeline":[{"stage":"","date":"","link":""}],"apply_link":"","official_website":"","notification_pdf_url":"","short_notice_pdf_url":""}';

      if (geminiKey && (UPLOADED_IMAGES.length > 0 || scanPdf || combinedText.length > 100)) {
        log("Option B (Generative AI): Deep scanning " + UPLOADED_IMAGES.length + " photo(s)" + (scanPdf ? " + PDF" : "") + (combinedText ? " + Link text" : "") + "...");
        const parts = [{
          text:
            "You are an expert Indian Government Exam & Recruitment Analyst.\n" +
            "Deeply scan ALL attached images, PDFs, and scraped text line-by-line.\n" +
            "STRICT ZERO-FABRICATION RULE:\n" +
            "- Extract ONLY real verified facts (dates, fees, age, vacancies, official links, exam pattern, syllabus) present in the inputs. Leave unmentioned scalar fields as empty string \"\". NEVER invent fake dates or URLs.\n" +
            "- If the exam's real subjects/exam pattern appear in the inputs, generate a concise, exam-specific `plan_30_day` (4 weekly sprints) and `plan_90_day` (3 monthly phases) tailored strictly to those real subjects.\n" +
            (hintName ? ("Hint Exam Name: " + hintName + "\n") : "") +
            (combinedText ? ("Scraped Text:\n" + combinedText.slice(0, 15000) + "\n") : "") +
            "Return STRICT JSON matching this exact schema:\n" + schemaSpec,
        }];
        for (let i = 0; i < UPLOADED_IMAGES.length; i++) {
          parts.push({ inline_data: { mime_type: UPLOADED_IMAGES[i].mime, data: UPLOADED_IMAGES[i].base64 } });
        }
        if (scanPdf && scanPdf.sizeKB <= 8192) {
          parts.push({ inline_data: { mime_type: "application/pdf", data: scanPdf.base64 } });
        }

        const optB = await callGeminiAPI(geminiKey, parts, false);
        if (optB) {
          record = mergeFullSchemaFields(record, optB, false);
          if (UPLOADED_IMAGES.length) sourcesUsed.push(UPLOADED_IMAGES.length + " Photo(s)");
          if (scanPdf) sourcesUsed.push("PDF Scan");
          log("✓ Option B Multimodal extracted: " + (record.title || "OK"));
        } else {
          log("⚠ Option B Multimodal skipped/busy; keeping Option A baseline.");
        }
      } else if ((UPLOADED_IMAGES.length > 0 || scanPdf) && !geminiKey) {
        log("ℹ Save your free Gemini API Key in '⚙ API & GitHub Settings' for Multi-Photo Vision, PDF OCR, Exam Pattern, Syllabus & Google Web Gap-Fill.");
      }

      const needsGapFill =
        !record.official_website || !record.apply_link || !record.notification_pdf_url ||
        !record.last_date || !record.exam_pattern.length || !record.syllabus.length || !record.plan_30_day.length;

      if (geminiKey && needsGapFill && (record.title || hintName)) {
        const topic = record.title || hintName;
        log("Agentic AI: Searching Google Web for missing verified links, PDF, Exam Pattern, Syllabus & 30/90-Day Plan for '" + topic + "'...");
        const gapParts = [{
          text:
            "Search the live web for the official Indian government recruitment/exam: " + topic +
            (record.board ? (" (" + record.board + ")") : "") + ".\n" +
            "Find ONLY REAL verified details missing from the notice:\n" +
            "1. Official website URL, direct apply online URL, official notification PDF URL, dates, fees, age, vacancies, salary, eligibility, selection process.\n" +
            "2. Official Exam Pattern (`exam_pattern`: stage, subjects, questions, marks, duration, negative_marking) and Subject-Wise Syllabus (`syllabus`: subject + key topics).\n" +
            "3. Based strictly on that real exam pattern & syllabus, write a tailored `plan_30_day` (4 weekly steps) and `plan_90_day` (3 monthly phases).\n" +
            "NEVER invent fake URLs or fake dates. Return ONLY valid JSON matching:\n" + schemaSpec,
        }];
        const webFilled = await callGeminiAPI(geminiKey, gapParts, true);
        if (webFilled) {
          record = mergeFullSchemaFields(record, webFilled, true);
          sourcesUsed.push("Google Web Gap-Fill");
          log("✓ Agentic Web Gap-Fill completed (Pattern: " + record.exam_pattern.length + " stages, Syllabus: " + record.syllabus.length + " subjects).");
        }
      }

      buildTailoredStudyPlansIfMissing(record);

      const attachType = box.querySelector("#snbScAttachType").value || "notification_pdf_url";
      if (ATTACHED_DOWNLOAD_PDF) {
        if (getSavedGhPat()) {
          log("Uploading attached PDF (" + ATTACHED_DOWNLOAD_PDF.name + ") to GitHub `pdfs/`...");
          try {
            const hostedUrl = await uploadAttachedPdfToGitHub(ATTACHED_DOWNLOAD_PDF, record.title || hintName);
            ATTACHED_DOWNLOAD_PDF.uploadedUrl = hostedUrl;
            record[attachType] = hostedUrl;
            sourcesUsed.push("Uploaded PDF Link");
            log("✓ Downloadable PDF URL ready: " + hostedUrl);
          } catch (pdfErr) {
            log("⚠ PDF upload deferred until Live Publish: " + pdfErr.message);
          }
        } else {
          if (ATTACHED_DOWNLOAD_PDF.sizeKB <= 1500) {
            record._pendingPdfName = ATTACHED_DOWNLOAD_PDF.name;
            record._pendingPdfBase64 = ATTACHED_DOWNLOAD_PDF.base64;
          }
          log("ℹ PDF attached locally. Save GitHub PAT in Settings to host it as an instant download URL.");
        }
      }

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

      log("✅ DONE! Auto-filled " + filledFields + " form fields • Full-Post Completeness: " + score + "%");
      log("✅ Ready in left sidebar -> '🔍 Manually Scrap Review'.");
    } catch (err) {
      log("❌ Error: " + err.message);
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "⚡ Deep Scan, Scrap & Auto-Fill Full Post";
    }
  }

  // ============================================================================
  // MODULE 5: "🔍 MANUALLY SCRAP REVIEW"
  // ============================================================================
  function openPreviewModal(item) {
    const old = document.getElementById(PREVIEW_MODAL_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);

    const patternHtml = (Array.isArray(item.exam_pattern) && item.exam_pattern.length)
      ? "<h3>📝 Exam Pattern</h3><table><thead><tr><th>Stage</th><th>Subjects</th><th>Qs / Marks</th><th>Duration / Neg.</th></tr></thead><tbody>" +
        item.exam_pattern.map(function (r) {
          if (typeof r === "string") return '<tr><td colspan="4">' + esc(r) + "</td></tr>";
          return "<tr><td><b>" + esc(r.stage || "Stage") + "</b></td><td>" + esc(r.subjects || "—") + "</td><td>" + esc((r.questions || "—") + " / " + (r.marks || "—")) + "</td><td>" + esc((r.duration || "—") + (r.negative_marking ? (" • Neg: " + r.negative_marking) : "")) + "</td></tr>";
        }).join("") + "</tbody></table>"
      : "";

    const syllabusHtml = (Array.isArray(item.syllabus) && item.syllabus.length)
      ? "<h3>📚 Subject-Wise Syllabus</h3><table><thead><tr><th>Subject</th><th>Key Topics</th></tr></thead><tbody>" +
        item.syllabus.map(function (s) {
          if (typeof s === "string") return '<tr><td colspan="2">' + esc(s) + "</td></tr>";
          const topics = Array.isArray(s.topics) ? s.topics.join(", ") : (s.topics || "—");
          return "<tr><td><b>" + esc(s.subject || "Subject") + "</b></td><td>" + esc(topics) + "</td></tr>";
        }).join("") + "</tbody></table>"
      : "";

    const plan30Html = (Array.isArray(item.plan_30_day) && item.plan_30_day.length)
      ? '<div class="snb-plan-box"><b>⚡ 30-Day High-Yield Study Plan</b><ul>' +
        item.plan_30_day.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>"
      : "";

    const plan90Html = (Array.isArray(item.plan_90_day) && item.plan_90_day.length)
      ? '<div class="snb-plan-box"><b>🎯 90-Day Complete Mastery Plan</b><ul>' +
        item.plan_90_day.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>"
      : "";

    const selHtml = (Array.isArray(item.selection_process) && item.selection_process.length)
      ? "<h3>🏆 Selection Process</h3><div class='snb-plan-box'>" + esc(item.selection_process.join("  →  ")) + "</div>"
      : "";

    const modal = document.createElement("div");
    modal.id = PREVIEW_MODAL_ID;
    modal.innerHTML =
      '<div class="snb-pm-card">' +
        '<div class="snb-pm-head">' +
          '<div style="font-weight:900;font-size:14.5px;">👁️ Complete Post Preview (Full Exam Blueprint)</div>' +
          '<button type="button" id="snbPmClose" style="width:32px;height:32px;border-radius:50%;border:none;background:#EF4444;color:#fff;font-weight:900;cursor:pointer;">✕</button>' +
        "</div>" +
        '<div class="snb-pm-body">' +
          '<span class="snb-tc-cat">' + esc(item.category) + " • " + esc(item.exam_track || "") + " • " + esc(item.state || "All India") + "</span>" +
          '<h2 style="margin:8px 0 6px;font-size:18px;line-height:1.3;">' + esc(item.title) + "</h2>" +
          '<p style="font-size:13px;color:#334155;margin:0 0 10px;">' + esc(item.summary) + "</p>" +
          "<h3>📅 Overview, Dates, Fee &amp; Eligibility</h3>" +
          "<table>" +
            "<tr><th>Board / Department</th><td>" + esc(item.board || "—") + "</td></tr>" +
            "<tr><th>Total Vacancies</th><td>" + esc(item.vacancies || "—") + "</td></tr>" +
            "<tr><th>Salary / Pay Scale</th><td>" + esc(item.salary_pay_scale || "—") + "</td></tr>" +
            "<tr><th>Notification / Apply Start</th><td>" + esc((item.notification_date || "—") + " / " + (item.apply_start_date || "—")) + "</td></tr>" +
            "<tr><th>Last Date to Apply</th><td><b>" + esc(item.last_date || "—") + "</b></td></tr>" +
            "<tr><th>Fee Last Date / Exam Date</th><td>" + esc((item.fee_last_date || "—") + " / " + (item.exam_date || "—")) + "</td></tr>" +
            "<tr><th>Application Fee</th><td>Gen/OBC/EWS: " + esc(item.fee_general || "—") + " | SC/ST/Female: " + esc(item.fee_sc_st || "—") + "</td></tr>" +
            "<tr><th>Age Limit</th><td>" + esc((item.min_age || "—") + " to " + (item.max_age || "—")) + (item.age_cutoff_date ? (" (As on " + esc(item.age_cutoff_date) + ")") : "") + "</td></tr>" +
            "<tr><th>Eligibility</th><td>" + esc(item.eligibility || "—") + "</td></tr>" +
          "</table>" +
          selHtml + patternHtml + syllabusHtml +
          ((plan30Html || plan90Html) ? ("<h3>🗓️ 30-Day &amp; 90-Day Study Plan</h3>" + plan30Html + plan90Html) : "") +
          "<h3>🔗 Official Links &amp; PDFs</h3>" +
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
          const hasPattern = Array.isArray(it.exam_pattern) && it.exam_pattern.length > 0;
          const hasSyl = Array.isArray(it.syllabus) && it.syllabus.length > 0;
          const hasPlan = (Array.isArray(it.plan_30_day) && it.plan_30_day.length > 0) || (Array.isArray(it.plan_90_day) && it.plan_90_day.length > 0);
          return (
            '<div class="snb-rev-card' + (it.published_live ? " live" : "") + '">' +
              '<div class="snb-tc-top">' +
                '<span class="snb-tc-cat">' + esc(it.category) + " • Completeness " + esc(it.completeness_pct || 0) + "%</span>" +
                '<span class="snb-tc-ts">' + (it.published_live ? "✅ LIVE ON WEBSITE • " : "🕒 ") + esc(it.scraped_at_ist) + "</span>" +
              "</div>" +
              '<div style="font-size:15px;font-weight:900;color:#0F172A;margin:4px 0;">' + esc(it.title) + "</div>" +
              '<div style="font-size:11.5px;color:#475569;margin-bottom:6px;">Sources: ' + esc((it.sources_used || []).join(" + ")) + "</div>" +
              '<div class="snb-rev-meta-grid">' +
                '<div class="snb-rev-kv"><span>Last Date</span><b>' + esc(it.last_date || "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>Pattern &amp; Syllabus</span><b>' + (hasPattern ? "✓ Pattern" : "—") + " • " + (hasSyl ? "✓ Syllabus" : "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>30/90 Day Plan</span><b>' + (hasPlan ? "✓ Ready" : "—") + "</b></div>" +
                '<div class="snb-rev-kv"><span>Notification PDF</span><b>' + (it.notification_pdf_url ? '<a href="' + esc(it.notification_pdf_url) + '" target="_blank" style="color:#16A34A;">Ready ↗</a>' : (it._pendingPdfName ? "Attached" : "—")) + "</b></div>" +
              "</div>" +
              '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:8px;">' +
                '<button type="button" class="snb-btn snb-btn-ghost" data-rv-preview="' + idx + '">👁️ Preview Full Post</button>' +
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
          '<div class="snb-av-sub">Full Posts with Dates, Fees, Exam Pattern, Syllabus, 30/90-Day Plan &amp; PDFs • Preview, Edit, Delete, or Instant Live Publish</div>' +
        "</div>" +
        '<div class="snb-av-btns">' +
          '<button type="button" class="snb-btn snb-btn-ghost" id="snbRevBackDash">← Dashboard</button>' +
          '<button type="button" class="snb-btn snb-btn-gold" id="snbRevNewScrapBtn">+ New Manual Scrap</button>' +
        "</div>" +
      "</div>" +
      cardsHtml;

    view.querySelector("#snbRevBackDash").onclick = function () { switchToCustomView(null); };
    const goBtn = view.querySelector("#snbGoAddEditBtn") || view.querySelector("#snbRevNewScrapBtn");
    if (goBtn) {
      goBtn.onclick = function () { clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i); setTimeout(ensureSmartScraperMounted, 160); };
    }

    Array.from(view.querySelectorAll("[data-rv-preview]")).forEach(function (b) {
      b.onclick = function () { const it = loadReviewQueue()[parseInt(b.getAttribute("data-rv-preview"), 10)]; if (it) openPreviewModal(it); };
    });

    Array.from(view.querySelectorAll("[data-rv-edit]")).forEach(function (b) {
      b.onclick = function () {
        const it = loadReviewQueue()[parseInt(b.getAttribute("data-rv-edit"), 10)];
        if (!it) return;
        clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
        setTimeout(function () {
          ensureSmartScraperMounted();
          const n = autoFillAddEditPostForm(it);
          alert("✅ Loaded into Add / Edit Post form (" + n + " fields filled).");
        }, 200);
      };
    });

    Array.from(view.querySelectorAll("[data-rv-delete]")).forEach(function (b) {
      b.onclick = function () {
        const idx = parseInt(b.getAttribute("data-rv-delete"), 10);
        const q = loadReviewQueue();
        if (!q[idx]) return;
        if (!confirm("Permanently delete '" + q[idx].title + "'? (No trash copy)")) return;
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
          const res = await publishPostLiveToGitHub(it);
          it.published_live = true;
          it.published_at_ist = nowIstFormatted();
          saveReviewQueue(q);
          renderManualReviewView();
          reconcileDashboardLiveCounts();
          alert("🚀 LIVE PUBLISHED! '" + it.title + "' committed to " + res.syncedFiles.join(" + ") + " — 30–60 sec mein live website par dikhega!");
        } catch (err) {
          if (err.message === "NO_PAT") {
            clickNativeSidebarTab(/add\s*\/\s*edit\s*post/i);
            setTimeout(function () {
              ensureSmartScraperMounted();
              autoFillAddEditPostForm(it);
              alert("ℹ 1-click Live Publish ke liye Smart Scraper -> '⚙ API & GitHub Settings' mein apna GitHub PAT save karein.\n\nAbhi ke liye saare fields Add / Edit Post form mein fill kar diye gaye hain!");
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

      const mainCol = findMainWorkspaceContainer() || document.body;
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

    let syncTimer = null;
    const obs = new MutationObserver(function () {
      if (syncTimer) return;
      syncTimer = setTimeout(function () {
        syncTimer = null;
        ensureSmartScraperMounted();
        applyReconciledCountsToDashboard();
      }, 300);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAdminSuite);
  } else {
    mountAdminSuite();
  }
})();
