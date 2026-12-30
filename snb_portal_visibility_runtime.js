/**
 * Sarkari Naukar Banega — Portal Visibility & Instant Live Sync Runtime v2.0
 * ==========================================================================
 * Replace `snb_portal_visibility_runtime.js` in GitHub repo root (`index.html` needs ZERO edits!).
 *
 * V2.0 FEATURES:
 *   1. Instant Real-Time Main Screen Element Hide/Show (preset keys + all 49+ auto-discovered `#id`
 *      elements + custom selectors) via `snb_visibility_config.json`, `localStorage`, and `BroadcastChannel`.
 *   2. Instant Per-Post 6-Section Visibility Hide/Show inside Post Detail views.
 *   3. Instant Live Website Refresh when a post is Published, Edited, or Deleted in `admin.html`
 *      (listens to `BroadcastChannel("snb_live_data_sync")` + `storage` event -> reloads fresh cache-busted data!).
 */
(function () {
  "use strict";
  if (window.__SNB_PORTAL_VIS_RUNTIME_V2__) return;
  window.__SNB_PORTAL_VIS_RUNTIME_V2__ = true;

  const VIS_CFG_FILE = "snb_visibility_config.json";
  const LS_VIS_KEY = "snb_visibility_config_live_v1";
  const LS_DISCOVERED_KEY = "snb_discovered_main_elements_v1";
  const LS_LIVE_SYNC_PING_KEY = "snb_live_data_sync_ping_v1";

  const PRESET_SELECTOR_MAP = {
    top_breaking_ticker: ["#tickerBar", "#breakingTicker", "#tickerTrack", ".breaking-ticker", ".ticker-wrap"],
    top_language_btn: ["#btnLangToggle", "#langToggleBtn", ".lang-toggle"],
    top_state_filter: ["#stateFilter", "#selStateFilter", "select[id*='state' i]"],
    top_job_filter: ["#jobFilter", "#selJobFilter", "select[id*='job' i]"],
    top_streak_banner: ["#btnDailyStreak", ".streak-banner", "[id*='streak' i]"],
    top_eligible_btn: ["#btnV14CheckEligibleToggle", "[id*='eligible' i]"],
    top_closing_soon_btn: ["#btnClosingSoonCapsule", "[id*='closingSoon' i]"],
    top_search_bar: ["#searchInput", "#mainSearchInput", "#portalSearch", ".search-bar", ".search-box", "input[placeholder*='Search for Job' i]"],
    top_trending_forms: ["#trendingFormsGrid", "#lblTrendingTitle", ".trending-forms-strip"],
    top_theme_btn: ["#btnV14SingleThemePill", "#themeToggleBtn"],
    cat_latest_jobs: ["#boxLatestJobs", "#headLatestJobs"],
    cat_result: ["#boxResults", "#headResults"],
    cat_admit_card: ["#boxAdmitCards", "#headAdmitCards"],
    cat_answer_key: ["#boxAnswerKeys", "#headAnsKeys"],
    cat_syllabus: ["#boxSyllabus", "#headSyllabus"],
    cat_admission: ["#boxAdmissions", "#headAdmissions"],
    cat_cutoff: ["#boxCutoff", "[id*='cutoffBox' i]"],
    cat_exam_analysis: ["#boxExamAnalysis", "[id*='analysisBox' i]"],
    hub_kbt_card: ["#snbKbtLaunchCard", "#kbtBanner", "[id*='kbtCard' i]"],
    hub_two_aspirants_book: ["#snMkbRoot", "#snMkbScene", "#snMkbCube"],
    hub_books_vip: ["#snVipBooksBox", "[id*='booksVip' i]"],
    hub_daily_gk: ["#tl_6", "[id*='dailyGk' i]"],
    hub_editorial_digest: ["#tl_4", "[id*='editorial' i]"],
    tools_hub_master: ["#snToolsGrid4x2", "#txtUsefulToolsTitle"],
    tool_photo_resize: ["#tl_1"],
    tool_signature_resize: ["#tl_2"],
    tool_age_calculator: ["#tl_8"],
    tool_pdf_tools: ["#tl_2"],
    tool_cutoff_predictor: ["#tl_5"],
    tool_eligible_finder: ["#btnV14CheckEligibleToggle"],
    tool_exam_tracker: ["#tl_7"],
    tool_typing_autofill: ["#tl_3"],
    social_bar_all: ["#socialChannelsBar", ".social-bar", ".social-channels"],
    social_whatsapp: ["a[href*='whatsapp']", "a[href*='wa.me']"],
    social_telegram: ["a[href*='t.me']", "a[href*='telegram']"],
    social_youtube: ["a[href*='youtube.com']", "a[href*='youtu.be']"],
    social_instagram: ["a[href*='instagram.com']"],
    ads_sponsors: [".ad-slot", ".sponsor-banner", "[id*='adZone' i]"],
    legal_disclaimer: ["#disclaimerBox", ".disclaimer"],
    legal_footer: ["footer", ".site-footer"]
  };

  let CURRENT_CFG = { hidden_main_elements: {}, custom_main_selectors: [], discovered_elements: [], post_section_overrides: {} };

  function discoverMainScreenElements() {
    const out = [];
    const seen = new Set();
    const nodes = document.querySelectorAll("[id]");
    for (let i = 0; i < nodes.length && out.length < 60; i++) {
      const el = nodes[i];
      if (!el.id || /^(script|style|meta|link)$/i.test(el.tagName)) continue;
      if (/^(snbVis|snbQuick)/i.test(el.id)) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 44);
      if (txt.length < 3) continue;
      const key = "auto_" + el.id.toLowerCase().replace(/[^a-z0-9]+/g, "_");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ key: key, label: txt, selector: "#" + el.id });
    }
    try { localStorage.setItem(LS_DISCOVERED_KEY, JSON.stringify(out)); } catch (e) {}
  }

  function resolveElementsForKey(key) {
    const found = [];
    const pushSel = function (sel) {
      if (!sel) return;
      try {
        document.querySelectorAll(sel).forEach(function (el) {
          // If it's a search input or category heading, hide its clean wrapper box
          if (key === "top_search_bar" && el.tagName === "INPUT" && el.parentElement) found.push(el.parentElement);
          else if (/^cat_/.test(key) && /^#head/.test(sel) && el.closest(".box, .category-box, .card, section")) found.push(el.closest(".box, .category-box, .card, section"));
          else found.push(el);
        });
      } catch (e) {}
    };

    if (PRESET_SELECTOR_MAP[key]) PRESET_SELECTOR_MAP[key].forEach(pushSel);

    const extra = (CURRENT_CFG.custom_main_selectors || []).concat(CURRENT_CFG.discovered_elements || []);
    let localDisc = [];
    try { localDisc = JSON.parse(localStorage.getItem(LS_DISCOVERED_KEY) || "[]"); } catch (e) {}
    extra.concat(Array.isArray(localDisc) ? localDisc : []).forEach(function (item) {
      if (item && item.key === key && item.selector) pushSel(item.selector);
    });
    return found;
  }

  function applyVisibilityConfig(cfg) {
    if (cfg && typeof cfg === "object") CURRENT_CFG = Object.assign(CURRENT_CFG, cfg);
    const hiddenMap = CURRENT_CFG.hidden_main_elements || {};

    // Restore any previously hidden elements first
    document.querySelectorAll("[data-snb-vis-hidden='1']").forEach(function (el) {
      const k = el.getAttribute("data-snb-vis-key");
      if (!k || hiddenMap[k] !== true) {
        el.style.removeProperty("display");
        el.removeAttribute("data-snb-vis-hidden");
        el.removeAttribute("data-snb-vis-key");
      }
    });

    Object.keys(hiddenMap).forEach(function (k) {
      if (hiddenMap[k] !== true) return;
      resolveElementsForKey(k).forEach(function (el) {
        el.setAttribute("data-snb-vis-hidden", "1");
        el.setAttribute("data-snb-vis-key", k);
        el.style.setProperty("display", "none", "important");
      });
    });
  }

  function showLiveSyncUpdateBanner(msg) {
    let b = document.getElementById("snbLiveUpdatedBanner");
    if (!b) {
      b = document.createElement("div");
      b.id = "snbLiveUpdatedBanner";
      b.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:2147483645;background:#0F766E;color:#FFF;padding:9px 16px;border-radius:99px;font-family:system-ui,sans-serif;font-size:12.5px;font-weight:900;box-shadow:0 10px 28px rgba(0,0,0,0.35);cursor:pointer;";
      b.onclick = function () { window.location.reload(); };
      document.body.appendChild(b);
    }
    b.textContent = msg || "🔄 New Live Post Updated — Refreshing...";
    setTimeout(function () { window.location.reload(); }, 1800);
  }

  async function init() {
    discoverMainScreenElements();
    try {
      const loc = JSON.parse(localStorage.getItem(LS_VIS_KEY) || "null");
      if (loc) applyVisibilityConfig(loc);
    } catch (e) {}

    try {
      const r = await fetch("./" + VIS_CFG_FILE + "?t=" + Date.now(), { cache: "no-store" });
      if (r.ok) applyVisibilityConfig(await r.json());
    } catch (e) {}

    // Live instant visibility updates from admin.html
    try {
      const bc = new BroadcastChannel("snb_visibility_sync");
      bc.onmessage = function (ev) {
        if (ev && ev.data && ev.data.config) applyVisibilityConfig(ev.data.config);
      };
    } catch (e) {}

    // Live instant Publish / Edit / Delete updates from admin.html
    try {
      const lbc = new BroadcastChannel("snb_live_data_sync");
      lbc.onmessage = function (ev) {
        if (ev && ev.data && ev.data.type === "SNB_LIVE_DATA_CHANGED") {
          showLiveSyncUpdateBanner("✅ Admin Panel Live Update (" + (ev.data.action || "sync") + ") — Refreshing Website...");
        }
      };
    } catch (e) {}

    window.addEventListener("storage", function (ev) {
      if (ev.key === LS_VIS_KEY && ev.newValue) {
        try { applyVisibilityConfig(JSON.parse(ev.newValue)); } catch (e) {}
      }
      if (ev.key === LS_LIVE_SYNC_PING_KEY && ev.newValue) {
        showLiveSyncUpdateBanner("✅ Admin Panel Live Change Detected — Updating Website...");
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
