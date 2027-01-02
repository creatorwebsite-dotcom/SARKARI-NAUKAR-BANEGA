/* ============================================================================
 * Sarkari Naukar Banega — Admin Panel Live Health Report & UI Stability Guardian (v2.0)
 * File: snb_admin_live_health_widget.js
 *
 * Fixes ALL 4 Admin Panel UI Bugs in ONE self-contained file:
 *  1. LIVE HEALTH REPORT STRICTLY ON DASHBOARD ONLY:
 *     - Always visible at top of Dashboard tab (never vanishes mid-session)
 *     - Strictly hidden on ALL other sidebar tabs (All Live Posts, Add/Edit Post,
 *       Social Channels, Today Trending, Alert Logs, Categories, 6 Trending, etc.)
 *  2. TODAY TRENDING STRICTLY ON TODAY TRENDING TAB ONLY:
 *     - Stops "Today Trending (2-Day Date Columns)" from leaking/sticking at the
 *       bottom of Alert Logs, Categories & Boxes, 6 Trending & 6 Boxes, etc.
 *     - Visible ONLY when "Today Trending" sidebar button is active.
 *  3. LEFT SIDEBAR ANTI-VANISH & INSTANT-DISPLAY GUARDIAN:
 *     - Prevents dynamic sidebar buttons (Today Trending, Manually Scrap Review,
 *       KBT Topper Admin, Screen Visibility Control) from disappearing mid-session
 *       or taking long to appear on reload.
 *     - Preserves live DOM nodes + click listeners in memory & caches instant shell
 *       in localStorage (auto-swaps cleanly with zero duplicates once real script binds).
 *  4. 100% READ-ONLY HEALTH REPORT:
 *     - Reads ./snb_live_health_report.json & ./snb_live_dedup_report.json cleanly.
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_ADMIN_LIVE_HEALTH_WIDGET_V3__) return;
  window.__SNB_ADMIN_LIVE_HEALTH_WIDGET_V3__ = true;

  var ROOT_ID = "snbAdminLiveHealthWidget";
  var STYLE_ID = "snbAdminLiveHealthWidgetCssV3";
  var SIDEBAR_CACHE_KEY = "snb_admin_sidebar_dynamic_btns_v2";

  var ACTIVE_TAB = "alerts"; // Health widget internal tab: "alerts" | "healed" | "dedup"
  var IS_COLLAPSED = false;
  var LAST_HEALTH = null;
  var LAST_DEDUP = null;

  var CURRENT_PAGE_TAB = "unknown"; // "dashboard" | "today_trending" | "other"
  var LAST_USER_CLICK_TAB = "";
  var LAST_USER_CLICK_TS = 0;

  /* Live Sidebar Node Vault (keeps real DOM elements + event listeners alive!) */
  var DYNAMIC_BTN_KEYS = [
    { key: "today_trending", rx: /today\s*trending/i },
    { key: "manually_scrap_review", rx: /manually\s*scrap\s*review|pending\s*review/i },
    { key: "kbt_topper_admin", rx: /kbt\s*topper\s*admin/i },
    { key: "screen_visibility_control", rx: /screen\s*visibility\s*control/i }
  ];
  var SAVED_LIVE_NODES = {}; // key -> real HTMLElement
  var PENDING_PLACEHOLDER_CLICK_KEY = "";
  var SIDEBAR_RESTORING = false;

  var CAT_LABELS = {
    latest_jobs: "Latest Jobs",
    results: "Results",
    admit_cards: "Admit Cards",
    answer_keys: "Answer Keys",
    syllabus: "Syllabus",
    admissions: "Admissions"
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normText(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }

  function humanizeIssue(code) {
    var s = String(code || "").trim();
    if (s === "no_working_official_link") return "No Working Official Link";
    if (s === "missing_last_date") return "Missing Last Date";
    if (s.indexOf("date_anomaly:applyStartDate_equals_lastDate") === 0) {
      return s.replace("date_anomaly:applyStartDate_equals_lastDate", "Start Date = Last Date ");
    }
    if (s.indexOf("date_anomaly:lastDate") === 0) {
      return s.replace("date_anomaly:", "Date Mismatch: ").replace(/_/g, " ");
    }
    return s.replace(/_/g, " ");
  }

  function humanizeFix(code) {
    var s = String(code || "").trim();
    var map = {
      swapped_feeGen_and_feeSc: "Swapped Gen/SC Fee Fixed",
      moved_misplaced_general_fee_from_feeSc_to_feeGen: "General Fee Moved to Gen Slot",
      moved_misplaced_sc_fee_from_feeGen_to_feeSc: "SC/ST Fee Moved to SC Slot",
      swapped_application_fee_array: "Fee Array Order Fixed",
      moved_application_fee_0_1: "Fee Array Slot Fixed",
      cleaned_feeGen_format: "Gen Fee Format Cleaned",
      cleaned_feeSc_format: "SC Fee Format Cleaned",
      reordered_links_by_intent: "Links Sorted by Intent",
      trimmed_off_intent_stale_links: "Stale Off-Intent Links Trimmed",
      cleaned_countdown_prefix_title: "Countdown Prefix Removed",
      normalized_last_date_iso: "ISO Last Date Synced",
      filled_display_lastDate: "Display Last Date Filled",
      refreshed_rightEndTag: "Closing Tag Refreshed"
    };
    if (map[s]) return map[s];
    return s.replace(/_/g, " ");
  }

  function injectCss() {
    var oldV1 = document.getElementById("snbAdminLiveHealthWidgetCss");
    if (oldV1 && oldV1.parentNode) oldV1.parentNode.removeChild(oldV1);
    if (document.getElementById(STYLE_ID)) return;

    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      ".snb-guard-hidden { display: none !important; }",
      "#" + ROOT_ID + " {",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
      "  background: #ffffff; color: #0f172a; border: 1.5px solid #0f766e;",
      "  border-radius: 12px; margin: 10px 12px 12px; max-width: 1120px;",
      "  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); overflow: hidden; box-sizing: border-box;",
      "}",
      "#" + ROOT_ID + ".snb-guard-hidden { display: none !important; }",
      "#" + ROOT_ID + " * { box-sizing: border-box; }",
      ".snb-lh-head {",
      "  background: linear-gradient(135deg, #0d5648 0%, #0f766e 100%); color: #ffffff;",
      "  padding: 10px 12px; display: flex; flex-wrap: wrap; align-items: center;",
      "  justify-content: space-between; gap: 8px; border-bottom: 2.5px solid #eab308;",
      "}",
      ".snb-lh-title-wrap { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }",
      ".snb-lh-title { font-size: 14px; font-weight: 900; letter-spacing: 0.01em; }",
      ".snb-lh-score {",
      "  font-size: 11.5px; font-weight: 900; padding: 2px 9px; border-radius: 999px;",
      "  background: #dcfce7; color: #14532d;",
      "}",
      ".snb-lh-score.warn { background: #fef3c7; color: #92400e; }",
      ".snb-lh-score.bad { background: #fee2e2; color: #991b1b; }",
      ".snb-lh-actions { display: flex; align-items: center; gap: 6px; }",
      ".snb-lh-btn {",
      "  border: 0; border-radius: 7px; padding: 5px 10px; font-size: 11.5px; font-weight: 800;",
      "  cursor: pointer; background: rgba(255,255,255,0.18); color: #ffffff;",
      "}",
      ".snb-lh-btn:active { transform: scale(0.96); }",
      ".snb-lh-meta {",
      "  padding: 6px 12px; background: #f0fdfa; border-bottom: 1px solid #ccfbf1;",
      "  font-size: 11px; font-weight: 700; color: #115e59;",
      "  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px;",
      "}",
      ".snb-lh-body { padding: 10px 12px 12px; }",
      ".snb-lh-body.collapsed { display: none; }",
      ".snb-lh-kpis {",
      "  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin-bottom: 9px;",
      "}",
      "@media (max-width: 600px) {",
      "  .snb-lh-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }",
      "}",
      ".snb-lh-kpi {",
      "  border-radius: 9px; padding: 8px 9px; border: 1px solid #cbd5e1; background: #f8fafc;",
      "  text-align: center;",
      "}",
      ".snb-lh-kpi.green { background: #f0fdf4; border-color: #86efac; }",
      ".snb-lh-kpi.red { background: #fef2f2; border-color: #fca5a5; }",
      ".snb-lh-kpi.blue { background: #eff6ff; border-color: #93c5fd; }",
      ".snb-lh-kpi-val { font-size: 18px; font-weight: 900; line-height: 1.1; color: #0f172a; }",
      ".snb-lh-kpi.green .snb-lh-kpi-val { color: #15803d; }",
      ".snb-lh-kpi.red .snb-lh-kpi-val { color: #b91c1c; }",
      ".snb-lh-kpi.blue .snb-lh-kpi-val { color: #1d4ed8; }",
      ".snb-lh-kpi-lbl { font-size: 10.5px; font-weight: 700; color: #475569; margin-top: 2px; }",
      ".snb-lh-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px; }",
      ".snb-lh-pill {",
      "  font-size: 10.5px; font-weight: 800; padding: 3px 8px; border-radius: 999px;",
      "  background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0;",
      "}",
      ".snb-lh-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }",
      ".snb-lh-tab {",
      "  border: 1.5px solid #cbd5e1; background: #ffffff; color: #334155;",
      "  border-radius: 8px; padding: 6px 10px; font-size: 11.5px; font-weight: 800; cursor: pointer;",
      "}",
      ".snb-lh-tab.active-red { background: #dc2626; border-color: #dc2626; color: #ffffff; }",
      ".snb-lh-tab.active-green { background: #16a34a; border-color: #16a34a; color: #ffffff; }",
      ".snb-lh-tab.active-blue { background: #2563eb; border-color: #2563eb; color: #ffffff; }",
      ".snb-lh-list {",
      "  max-height: 310px; overflow-y: auto; display: flex; flex-direction: column; gap: 7px;",
      "  padding-right: 2px;",
      "}",
      ".snb-lh-item {",
      "  border-radius: 9px; padding: 8px 10px; border-left: 4px solid #cbd5e1;",
      "  background: #f8fafc; border-top: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;",
      "}",
      ".snb-lh-item.red { border-left-color: #dc2626; background: #fef2f2; }",
      ".snb-lh-item.amber { border-left-color: #d97706; background: #fffbeb; }",
      ".snb-lh-item.green { border-left-color: #16a34a; background: #f0fdf4; }",
      ".snb-lh-item.blue { border-left-color: #2563eb; background: #eff6ff; }",
      ".snb-lh-item-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }",
      ".snb-lh-item-title { font-size: 12.2px; font-weight: 800; color: #0f172a; line-height: 1.3; }",
      ".snb-lh-copy {",
      "  flex-shrink: 0; border: 1px solid #cbd5e1; background: #ffffff; color: #334155;",
      "  font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 6px; cursor: pointer;",
      "}",
      ".snb-lh-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }",
      ".snb-lh-badge { font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px; }",
      ".snb-lh-badge.cat { background: #e2e8f0; color: #1e293b; }",
      ".snb-lh-badge.red { background: #fee2e2; color: #991b1b; }",
      ".snb-lh-badge.amber { background: #fef3c7; color: #92400e; }",
      ".snb-lh-badge.green { background: #dcfce7; color: #166534; }",
      ".snb-lh-badge.blue { background: #dbeafe; color: #1e40af; }",
      ".snb-lh-empty {",
      "  text-align: center; padding: 16px 10px; font-size: 12px; font-weight: 700;",
      "  color: #475569; background: #f8fafc; border-radius: 9px; border: 1px dashed #cbd5e1;",
      "}",

      "#snbTtColorFilterBar {",
      "  background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 11px;",
      "  padding: 9px 10px; margin: 8px 0 10px; box-shadow: 0 2px 8px rgba(15,23,42,0.06);",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
      "}",
      ".snb-tt-bar-head {",
      "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;",
      "  gap: 6px; margin-bottom: 7px; font-size: 11.5px; font-weight: 800; color: #0f172a;",
      "}",
      ".snb-tt-bar-sub { font-size: 10.5px; font-weight: 700; color: #0f766e; }",
      ".snb-tt-boxes {",
      "  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px;",
      "}",
      "@media (min-width: 780px) { .snb-tt-boxes { grid-template-columns: repeat(6, minmax(0, 1fr)); } }",
      ".snb-tt-box {",
      "  border-radius: 9px; padding: 6px 7px; border: 1.5px solid #cbd5e1; cursor: pointer;",
      "  text-align: left; transition: transform 0.12s ease, box-shadow 0.12s ease; background: #f8fafc;",
      "}",
      ".snb-tt-box:active { transform: scale(0.97); }",
      ".snb-tt-box.active { box-shadow: 0 0 0 2.5px #0f172a; transform: translateY(-1px); }",
      ".snb-tt-box-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; }",
      ".snb-tt-box-lbl { font-size: 10.5px; font-weight: 900; line-height: 1.15; }",
      ".snb-tt-box-cnt { font-size: 12px; font-weight: 900; padding: 1px 6px; border-radius: 999px; background: rgba(15,23,42,0.1); }",
      ".snb-tt-box-desc { font-size: 9.2px; font-weight: 700; opacity: 0.85; margin-top: 2px; line-height: 1.15; }",
      ".snb-tt-box.b-all { background: #0f766e; border-color: #0d5648; color: #ffffff; }",
      ".snb-tt-box.b-all .snb-tt-box-cnt { background: rgba(255,255,255,0.22); color: #ffffff; }",
      ".snb-tt-box.b-green { background: #dcfce7; border-color: #16a34a; color: #14532d; }",
      ".snb-tt-box.b-blue { background: #dbeafe; border-color: #2563eb; color: #1e3a8a; }",
      ".snb-tt-box.b-yellow { background: #fef9c3; border-color: #ca8a04; color: #713f12; }",
      ".snb-tt-box.b-white { background: #ffffff; border-color: #94a3b8; color: #334155; }",
      ".snb-tt-box.b-amber { background: #ffedd5; border-color: #ea580c; color: #9a3412; }",
      ".snb-tt-card-hidden-live, .snb-tt-card-filtered-out { display: none !important; }",
      ".snb-tt-tone-ready_100 { background: #dcfce7 !important; border: 1.5px solid #16a34a !important; border-left: 5px solid #15803d !important; }",
      ".snb-tt-tone-official_emp { background: #eff6ff !important; border: 1.5px solid #3b82f6 !important; border-left: 5px solid #1d4ed8 !important; }",
      ".snb-tt-tone-high_50 { background: #fefce8 !important; border: 1.5px solid #eab308 !important; border-left: 5px solid #ca8a04 !important; }",
      ".snb-tt-tone-portal_30 { background: #ffffff !important; border: 1.5px solid #cbd5e1 !important; border-left: 5px solid #64748b !important; }",
      ".snb-tt-tone-manual_hold { background: #fff7ed !important; border: 1.5px solid #f97316 !important; border-left: 5px solid #ea580c !important; }",
      ".snb-tt-pill-tag {",
      "  display: inline-block; font-size: 9.8px; font-weight: 900; padding: 2px 7px; border-radius: 999px;",
      "  margin: 0 0 5px; letter-spacing: 0.01em;",
      "}",
      ".snb-tt-pill-tag.t-ready_100 { background: #16a34a; color: #ffffff; }",
      ".snb-tt-pill-tag.t-official_emp { background: #2563eb; color: #ffffff; }",
      ".snb-tt-pill-tag.t-high_50 { background: #ca8a04; color: #ffffff; }",
      ".snb-tt-pill-tag.t-portal_30 { background: #475569; color: #ffffff; }",
      ".snb-tt-pill-tag.t-manual_hold { background: #ea580c; color: #ffffff; }",
      /* Keep all sidebar items crisp & never hidden */
      "aside button, aside a, .sidebar button, .sidebar a, [data-snb-cached-btn='1'] { opacity: 1 !important; visibility: visible !important; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  /* ==========================================================================
     PART A: SMART DOM DISCOVERY (SIDEBAR, TOPBAR, ACTIVE TAB, TODAY TRENDING)
     ========================================================================== */
  function findSidebarRoot() {
    var known = document.querySelector("aside, #sidebar, .sidebar, .admin-sidebar");
    if (known && /main\s*portal/i.test(known.textContent || "")) return known;

    var nodes = document.querySelectorAll("div, nav, aside");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === ROOT_ID) continue;
      var txt = el.textContent || "";
      if (/MAIN\s+PORTAL/i.test(txt) && /Add\s*\/\s*Edit\s*Post/i.test(txt) && /Alert\s*Logs/i.test(txt)) {
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (r && r.width > 80 && r.width < (window.innerWidth || 1000) * 0.52) {
          return el;
        }
      }
    }
    return known || null;
  }

  function findSocialChannelsButton(sidebar) {
    if (!sidebar) return null;
    var items = sidebar.querySelectorAll("button, a, div, li");
    var best = null;
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var t = normText(el.textContent);
      if (t.length <= 26 && /social\s+channels/i.test(t)) {
        if (!best || t.length < normText(best.textContent).length) best = el;
      }
    }
    return best;
  }

  function findTopbarElement() {
    var nodes = document.querySelectorAll("header, .topbar, .admin-topbar, .admin-header, div");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === ROOT_ID || (el.closest && el.closest("#" + ROOT_ID))) continue;
      var t = normText(el.textContent);
      if (t.length >= 20 && t.length <= 160 && /open\s+live\s+website/i.test(t) && /sarkari\s+naukar\s+banega/i.test(t)) {
        var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!r || r.height < 130) return el;
      }
    }
    return document.querySelector("header, .topbar, .admin-header") || null;
  }

  function classifyTabFromLabel(label) {
    var t = normText(label).toLowerCase();
    if (!t) return "";
    // Remove "• sarkari naukar banega" suffix if coming from topbar
    t = t.replace(/[•|·\-]\s*sarkari\s+naukar\s+banega.*$/i, "").trim();
    t = t.replace(/open\s+live\s+website/gi, "").replace(/←\s*dashboard/gi, "").trim();
    if (!t) return "";
    if (/today\s+trending/i.test(t)) return "today_trending";
    if (/^(?:main\s+)?dashboard\b/i.test(t) || /^overview\b/i.test(t)) return "dashboard";
    if (/all\s+live\s+posts|add\s*\/\s*edit\s*post|social\s+channels|manually\s+scrap|kbt\s+topper|screen\s+visibility|daily\s+10|editorial|cut-?off|10\s+books|ads\s*&|breaking\s+ticker|6\s+trending|categories\s*&|portal\s+ui|guardian\s+bot|github\s+17|real\s+analytics|alert\s+logs|security\s*&|raw\s+json|custom\s+button/i.test(t)) {
      return "other";
    }
    return "";
  }

  function detectActivePageTab() {
    // 1. Recent direct user click (within 2.5s) takes immediate priority so transitions are 0ms crisp
    if (LAST_USER_CLICK_TAB && (Date.now() - LAST_USER_CLICK_TS) < 2500) {
      return LAST_USER_CLICK_TAB;
    }

    // 2. Check left sidebar active highlighted item
    var sidebar = findSidebarRoot();
    if (sidebar) {
      var activeBtn = sidebar.querySelector(".active, [aria-current='page'], [data-active='true']");
      if (activeBtn) {
        var cls1 = classifyTabFromLabel(activeBtn.textContent);
        if (cls1) return cls1;
      }
      // Fallback: detect teal highlighted background on sidebar button
      var sbBtns = sidebar.querySelectorAll("button, a, .nav-item, .menu-item, li");
      for (var i = 0; i < sbBtns.length; i++) {
        var b = sbBtns[i];
        var cs = window.getComputedStyle ? window.getComputedStyle(b) : null;
        if (!cs) continue;
        var bg = cs.backgroundColor || "";
        // Active sidebar button in SNB admin is teal/greenish (rgb(13..35, 110..175, 100..165))
        var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (m) {
          var r = parseInt(m[1], 10), g = parseInt(m[2], 10), bl = parseInt(m[3], 10);
          if (g >= 100 && bl >= 90 && r <= 60) {
            var cls2 = classifyTabFromLabel(b.textContent);
            if (cls2) return cls2;
          }
        }
      }
    }

    // 3. Check topbar page title (e.g. "Alert Logs • SARKARI NAUKAR BANEGA", "Dashboard • SARKARI NAUKAR BANEGA")
    var topbar = findTopbarElement();
    if (topbar) {
      var titleEl = topbar.querySelector("h1, h2, h3, .page-title, [id*='title' i], span, div");
      var topTxt = titleEl ? titleEl.textContent : topbar.textContent;
      var cls3 = classifyTabFromLabel(topTxt);
      if (cls3) return cls3;
    }

    // 4. Fallback to last known user click or dashboard default
    return LAST_USER_CLICK_TAB || "dashboard";
  }

  /* Surgically finds ONLY the "Today Trending (2-Day Date Columns)" panel(s), NEVER touching "6 Trending & 6 Boxes"! */
  function findTodayTrendingPanels() {
    var found = [];
    var sidebar = findSidebarRoot();
    var topbar = findTopbarElement();

    function addUnique(el) {
      if (!el || el === document.body || el === document.documentElement) return;
      if (el.id === ROOT_ID) return;
      if (sidebar && (el === sidebar || el.contains(sidebar) || sidebar.contains(el))) return;
      if (topbar && (el === topbar || el.contains(topbar))) return;
      if (found.indexOf(el) === -1) found.push(el);
    }

    // Check explicit known IDs first
    var knownIds = [
      "todayTrendingSection", "todayTrendingPanel", "todayTrendingView",
      "snbTodayTrendingSection", "snbTodayTrendingPanel", "snbTodayTrendingView",
      "sec-today-trending", "tab-today-trending", "view-today-trending", "today-trending"
    ];
    for (var k = 0; k < knownIds.length; k++) {
      var byId = document.getElementById(knownIds[k]);
      if (byId && (!sidebar || !sidebar.contains(byId))) addUnique(byId);
    }

    // Locate the unmistakable heading text: "Today Trending (2-Day Date Columns"
    var OTHER_SECTIONS_RX = /Live\s+Sync,\s*Guardian|Standard\s+6\s+Categories|Top\s+6\s+Trending\s+Forms\s+Editor|Social\s+Channels\s+Manager|Universal\s+Post\s+Creator|Manage\s+All\s+Posts|Live\s+Health\s+Report|Auto\s+Double-Verified\s+Pending/i;

    var allEls = document.querySelectorAll("h1, h2, h3, h4, div, span, section");
    var headerAnchor = null;
    for (var i = 0; i < allEls.length; i++) {
      var el = allEls[i];
      if (sidebar && sidebar.contains(el)) continue;
      if (el.id === ROOT_ID || (el.closest && el.closest("#" + ROOT_ID))) continue;
      var txt = normText(el.textContent);
      if (txt.length >= 20 && txt.length <= 140 && /today\s+trending\s*\(\s*2-day/i.test(txt)) {
        headerAnchor = el;
        break;
      }
    }

    if (headerAnchor) {
      // Walk UP to the highest wrapper that belongs EXCLUSIVELY to Today Trending
      var cur = headerAnchor;
      while (cur && cur.parentElement && cur.parentElement !== document.body) {
        var par = cur.parentElement;
        if (sidebar && (par === sidebar || par.contains(sidebar))) break;
        if (topbar && (par === topbar || par.contains(topbar))) break;
        var pTxt = par.textContent || "";
        if (OTHER_SECTIONS_RX.test(pTxt)) break;
        // Stop if parent is the main scroll container containing multiple distinct tab sections
        var childSecs = 0;
        for (var c = 0; c < par.children.length; c++) {
          var ch = par.children[c];
          if (ch.id === ROOT_ID || (topbar && ch === topbar)) { childSecs += 10; break; }
          if (ch.tagName === "SECTION" || (ch.id && /sec|tab|view|panel|page/i.test(ch.id))) childSecs++;
        }
        if (childSecs >= 3) break;
        cur = par;
      }
      addUnique(cur);

      // In case Today Trending injected its Search Bar or 2-Day Columns as adjacent siblings right after the header box
      var sib = cur.nextElementSibling;
      var steps = 0;
      while (sib && steps < 4) {
        var sTxt = sib.textContent || "";
        if (OTHER_SECTIONS_RX.test(sTxt)) break;
        if (
          /Live\s+Published\s+Filter|Already\s+Live\s+Published\s*\(|Send\s+to\s+Smart\s+Scraper|60\s+Trends|Active\s+2-Day\s+Total/i.test(sTxt)
        ) {
          addUnique(sib);
          sib = sib.nextElementSibling;
          steps++;
        } else {
          break;
        }
      }
    }

    return found;
  }

  /* ==========================================================================
     PART B: SIDEBAR ANTI-VANISH & INSTANT-PAINT GUARDIAN
     ========================================================================== */
  function matchDynamicKey(el) {
    if (!el) return "";
    var t = normText(el.textContent);
    if (!t || t.length > 60) return "";
    for (var i = 0; i < DYNAMIC_BTN_KEYS.length; i++) {
      if (DYNAMIC_BTN_KEYS[i].rx.test(t)) return DYNAMIC_BTN_KEYS[i].key;
    }
    return "";
  }

  function loadSidebarCache() {
    try {
      var raw = window.localStorage.getItem(SIDEBAR_CACHE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function saveSidebarCache(mapObj) {
    try {
      window.localStorage.setItem(SIDEBAR_CACHE_KEY, JSON.stringify(mapObj));
    } catch (_e) {}
  }

  function guardSidebarDynamicButtons() {
    if (SIDEBAR_RESTORING) return;
    var sidebar = findSidebarRoot();
    if (!sidebar) return;
    var socialBtn = findSocialChannelsButton(sidebar);
    if (!socialBtn || !socialBtn.parentElement) return;
    var navParent = socialBtn.parentElement;

    SIDEBAR_RESTORING = true;
    try {
      var cache = loadSidebarCache();
      var cacheChanged = false;
      var presentReal = {};
      var presentPlaceholder = {};

      // 1. Scan all clickable items inside sidebar for our 4 dynamic buttons (even if wrapped in nested divs)
      var candidates = sidebar.querySelectorAll("button, a, li, .nav-item, .menu-item, [onclick], [data-snb-cached-btn='1']");
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        var dk = matchDynamicKey(el);
        if (!dk) continue;
        if (el.getAttribute("data-snb-cached-btn") === "1") {
          presentPlaceholder[dk] = el;
        } else {
          // Real live button injected by its native module!
          presentReal[dk] = el;
          SAVED_LIVE_NODES[dk] = el;
          var htmlStr = el.outerHTML || "";
          if (htmlStr && htmlStr.length < 3500 && cache[dk] !== htmlStr) {
            cache[dk] = htmlStr;
            cacheChanged = true;
          }
        }
      }

      if (cacheChanged) saveSidebarCache(cache);

      // 2. If a real button is now present, immediately remove any placeholder duplicate!
      for (var k = 0; k < DYNAMIC_BTN_KEYS.length; k++) {
        var key = DYNAMIC_BTN_KEYS[k].key;
        if (presentReal[key] && presentPlaceholder[key]) {
          if (presentPlaceholder[key].parentNode) {
            presentPlaceholder[key].parentNode.removeChild(presentPlaceholder[key]);
          }
          delete presentPlaceholder[key];
          // If user clicked the placeholder 1 second ago while script was loading, forward the click now!
          if (PENDING_PLACEHOLDER_CLICK_KEY === key) {
            PENDING_PLACEHOLDER_CLICK_KEY = "";
            try { presentReal[key].click(); } catch (_e) {}
          }
        }
      }

      // 3. Re-insert any missing button right after Social Channels (in exact original order!)
      var insertAnchor = socialBtn;
      for (var m = 0; m < DYNAMIC_BTN_KEYS.length; m++) {
        var mKey = DYNAMIC_BTN_KEYS[m].key;
        if (presentReal[mKey]) {
          insertAnchor = presentReal[mKey];
          continue;
        }
        // First priority: restore REAL live DOM node from in-memory vault (preserves all JS listeners!)
        if (SAVED_LIVE_NODES[mKey] && SAVED_LIVE_NODES[mKey] !== insertAnchor) {
          var liveNode = SAVED_LIVE_NODES[mKey];
          if (presentPlaceholder[mKey] && presentPlaceholder[mKey].parentNode) {
            presentPlaceholder[mKey].parentNode.removeChild(presentPlaceholder[mKey]);
          }
          navParent.insertBefore(liveNode, insertAnchor.nextSibling);
          insertAnchor = liveNode;
          continue;
        }
        // Second priority: instant 0ms paint from localStorage cache while async scripts are still loading
        if (presentPlaceholder[mKey]) {
          insertAnchor = presentPlaceholder[mKey];
          continue;
        }
        if (cache[mKey]) {
          var tmp = document.createElement("div");
          tmp.innerHTML = cache[mKey];
          var ph = tmp.firstElementChild;
          if (ph) {
            ph.setAttribute("data-snb-cached-btn", "1");
            ph.removeAttribute("id"); // Never collide with real script's getElementById check!
            ph.addEventListener("click", function (keyRef) {
              return function (ev) {
                ev.preventDefault();
                PENDING_PLACEHOLDER_CLICK_KEY = keyRef;
                LAST_USER_CLICK_TAB = (keyRef === "today_trending") ? "today_trending" : "other";
                LAST_USER_CLICK_TS = Date.now();
                enforceTabIsolation();
              };
            }(mKey));
            navParent.insertBefore(ph, insertAnchor.nextSibling);
            insertAnchor = ph;
          }
        }
      }
    } finally {
      SIDEBAR_RESTORING = false;
    }
  }

  /* ==========================================================================
     PART C: TAB ISOLATION ENGINE (DASHBOARD = HEALTH ONLY | TODAY TRENDING = TRENDING ONLY)
     ========================================================================== */
  function ensureHealthContainer() {
    var existing = document.getElementById(ROOT_ID);
    var topbar = findTopbarElement();

    if (existing) {
      // Ensure it stays mounted inside the main right pane right below topbar (never detached!)
      if (topbar && topbar.parentNode && existing.parentNode !== topbar.parentNode) {
        topbar.parentNode.insertBefore(existing, topbar.nextSibling);
      }
      return existing;
    }

    var box = document.createElement("div");
    box.id = ROOT_ID;
    box.className = "snb-guard-hidden";

    if (topbar && topbar.parentNode) {
      topbar.parentNode.insertBefore(box, topbar.nextSibling);
    } else if (document.body.firstChild) {
      document.body.insertBefore(box, document.body.firstChild);
    } else {
      document.body.appendChild(box);
    }
    return box;
  }

  function enforceTabIsolation() {
    injectCss();
    var activeTab = detectActivePageTab();
    CURRENT_PAGE_TAB = activeTab;

    // 1. Live Health Report -> STRICTLY visible ONLY on Dashboard, ALWAYS stays mounted!
    var healthBox = ensureHealthContainer();
    if (activeTab === "dashboard") {
      healthBox.classList.remove("snb-guard-hidden");
      healthBox.style.removeProperty("display");
      if (!healthBox.innerHTML.trim()) {
        renderWidget(LAST_HEALTH ? null : "Loading live health report...");
      }
    } else {
      healthBox.classList.add("snb-guard-hidden");
      healthBox.style.setProperty("display", "none", "important");
    }

    // 2. Today Trending (2-Day Date Columns) -> STRICTLY visible ONLY on Today Trending tab!
    var ttPanels = findTodayTrendingPanels();
    for (var i = 0; i < ttPanels.length; i++) {
      var p = ttPanels[i];
      if (activeTab === "today_trending") {
        p.classList.remove("snb-guard-hidden");
        if (p.style.display === "none") {
          p.style.display = "block";
        }
      } else {
        p.classList.add("snb-guard-hidden");
        p.style.setProperty("display", "none", "important");
      }
    }
    if (activeTab === "today_trending") {
      if (!TT_DATA_LOADED) loadTodayTrendingMeta();
      enhanceTodayTrendingCards();
    }
  }

  /* ==========================================================================
     PART D: LIVE HEALTH REPORT WIDGET RENDERER (100% READ-ONLY)
     ========================================================================== */
  function copyText(txt, btn) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt);
      } else {
        var ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      if (btn) {
        var old = btn.textContent;
        btn.textContent = "Copied!";
        window.setTimeout(function () { btn.textContent = old; }, 1200);
      }
    } catch (_e) {}
  }

  function renderWidget(loadingMsg) {
    injectCss();
    var root = ensureHealthContainer();

    if (loadingMsg) {
      root.innerHTML =
        '<div class="snb-lh-head">' +
          '<div class="snb-lh-title-wrap"><span class="snb-lh-title">Live Health Report</span></div>' +
        "</div>" +
        '<div class="snb-lh-body"><div class="snb-lh-empty">' + esc(loadingMsg) + "</div></div>";
      return;
    }

    if (!LAST_HEALTH) {
      root.innerHTML =
        '<div class="snb-lh-head">' +
          '<div class="snb-lh-title-wrap"><span class="snb-lh-title">Live Health Report</span><span class="snb-lh-score warn">Pending First Run</span></div>' +
          '<div class="snb-lh-actions"><button type="button" class="snb-lh-btn" data-act="refresh">Refresh</button></div>' +
        "</div>" +
        '<div class="snb-lh-body"><div class="snb-lh-empty">' +
          "snb_live_health_report.json abhi repo mein nahi bani hai. GitHub Actions mein " +
          "<strong>SNB Live Post Bug &amp; Broken-Link Auto-Auditor</strong> ek baar manually Run workflow karein, phir Refresh dabayein." +
        "</div></div>";
      bindActions(root);
      return;
    }

    var h = LAST_HEALTH;
    var d = LAST_DEDUP || {};
    var pct = Number(h.live_health_score_pct || 0);
    var scoreCls = pct >= 95 ? "" : (pct >= 80 ? " warn" : " bad");
    var sum = h.auto_healed_summary || {};
    var alerts = Array.isArray(h.manual_attention_needed) ? h.manual_attention_needed : [];
    var healed = Array.isArray(h.auto_healed_posts) ? h.auto_healed_posts : [];
    var dedupClusters = Array.isArray(d.merged_clusters) ? d.merged_clusters : [];
    var dupRemoved = Number(d.duplicate_live_posts_removed || 0);

    var listHtml = "";
    if (ACTIVE_TAB === "alerts") {
      if (!alerts.length) {
        listHtml = '<div class="snb-lh-empty" style="color:#166534;background:#f0fdf4;border-color:#86efac;">Zero manual alerts! Saare live posts 100% healthy hain.</div>';
      } else {
        for (var i = 0; i < alerts.length; i++) {
          var a = alerts[i];
          var issues = Array.isArray(a.issues) ? a.issues : [];
          var isCritical = issues.some(function (x) { return String(x).indexOf("no_working_official_link") !== -1; });
          var tone = isCritical ? "red" : "amber";
          var badges = '<span class="snb-lh-badge cat">' + esc(CAT_LABELS[a.category] || a.category || "Live") + "</span>";
          for (var j = 0; j < issues.length; j++) {
            badges += '<span class="snb-lh-badge ' + tone + '">' + esc(humanizeIssue(issues[j])) + "</span>";
          }
          listHtml +=
            '<div class="snb-lh-item ' + tone + '">' +
              '<div class="snb-lh-item-top">' +
                '<div class="snb-lh-item-title">' + esc(a.title || a.id) + "</div>" +
                '<button type="button" class="snb-lh-copy" data-copy="' + esc(a.id || "") + '">Copy ID</button>' +
              "</div>" +
              '<div class="snb-lh-badges">' + badges + "</div>" +
            "</div>";
        }
      }
    } else if (ACTIVE_TAB === "healed") {
      if (!healed.length) {
        listHtml = '<div class="snb-lh-empty">Pichhle run mein koi auto-fix zaroori nahi pada — sab pehle se clean tha.</div>';
      } else {
        for (var k = 0; k < healed.length; k++) {
          var it = healed[k];
          var fixes = Array.isArray(it.fixes) ? it.fixes : [];
          var fBadges = '<span class="snb-lh-badge cat">' + esc(CAT_LABELS[it.category] || it.category || "Live") + "</span>";
          for (var m = 0; m < fixes.length; m++) {
            fBadges += '<span class="snb-lh-badge green">' + esc(humanizeFix(fixes[m])) + "</span>";
          }
          listHtml +=
            '<div class="snb-lh-item green">' +
              '<div class="snb-lh-item-top">' +
                '<div class="snb-lh-item-title">' + esc(it.title || it.id) + "</div>" +
                '<button type="button" class="snb-lh-copy" data-copy="' + esc(it.id || "") + '">Copy ID</button>' +
              "</div>" +
              '<div class="snb-lh-badges">' + fBadges + "</div>" +
            "</div>";
        }
      }
    } else {
      if (!dedupClusters.length) {
        listHtml = '<div class="snb-lh-empty">Zero duplicate live posts merged in latest dedup run.</div>';
      } else {
        for (var c = 0; c < dedupClusters.length; c++) {
          var cl = dedupClusters[c];
          var dropped = Array.isArray(cl.removed_duplicates) ? cl.removed_duplicates : [];
          var dBadges = '<span class="snb-lh-badge cat">' + esc(CAT_LABELS[cl.category] || cl.category || "Live") + "</span>";
          dBadges += '<span class="snb-lh-badge blue">Kept 1 &bull; Removed ' + dropped.length + " Duplicate(s)</span>";
          var sub = dropped.map(function (x) { return x.title; }).filter(Boolean).join(" | ");
          listHtml +=
            '<div class="snb-lh-item blue">' +
              '<div class="snb-lh-item-top">' +
                '<div class="snb-lh-item-title">Kept: ' + esc(cl.kept_title || cl.kept_id) + "</div>" +
                '<button type="button" class="snb-lh-copy" data-copy="' + esc(cl.kept_id || "") + '">Copy ID</button>' +
              "</div>" +
              (sub ? '<div style="font-size:10.8px;color:#475569;margin-top:3px;">Dropped: ' + esc(sub) + "</div>" : "") +
              '<div class="snb-lh-badges">' + dBadges + "</div>" +
            "</div>";
        }
      }
    }

    root.innerHTML =
      '<div class="snb-lh-head">' +
        '<div class="snb-lh-title-wrap">' +
          '<span class="snb-lh-title">Live Health Report</span>' +
          '<span class="snb-lh-score' + scoreCls + '">' + esc(pct) + '% Healthy</span>' +
        "</div>" +
        '<div class="snb-lh-actions">' +
          '<button type="button" class="snb-lh-btn" data-act="refresh">Refresh</button>' +
          '<button type="button" class="snb-lh-btn" data-act="toggle">' + (IS_COLLAPSED ? "Expand" : "Hide") + "</button>" +
        "</div>" +
      "</div>" +
      '<div class="snb-lh-meta">' +
        "<span>Last Audit: " + esc(h.audited_at_ist || "N/A") + "</span>" +
        "<span>Audit Time: " + esc(h.duration_seconds || 0) + "s &bull; Dashboard Only</span>" +
      "</div>" +
      '<div class="snb-lh-body' + (IS_COLLAPSED ? " collapsed" : "") + '">' +
        '<div class="snb-lh-kpis">' +
          '<div class="snb-lh-kpi"><div class="snb-lh-kpi-val">' + esc(h.total_live_posts_audited || 0) + '</div><div class="snb-lh-kpi-lbl">Live Posts Audited</div></div>' +
          '<div class="snb-lh-kpi blue"><div class="snb-lh-kpi-val">' + esc(h.urls_verified || 0) + '</div><div class="snb-lh-kpi-lbl">URLs Verified</div></div>' +
          '<div class="snb-lh-kpi green"><div class="snb-lh-kpi-val">' + esc(h.auto_healed_posts_count || 0) + '</div><div class="snb-lh-kpi-lbl">Auto-Healed Posts</div></div>' +
          '<div class="snb-lh-kpi red"><div class="snb-lh-kpi-val">' + esc(h.manual_attention_count || 0) + '</div><div class="snb-lh-kpi-lbl">Manual Alerts</div></div>' +
        "</div>" +
        '<div class="snb-lh-pills">' +
          '<span class="snb-lh-pill">Fees Fixed: ' + esc(sum.fees_healed || 0) + "</span>" +
          '<span class="snb-lh-pill">Links Fixed: ' + esc(sum.links_healed || 0) + "</span>" +
          '<span class="snb-lh-pill">Dates Synced: ' + esc(sum.dates_healed || 0) + "</span>" +
          '<span class="snb-lh-pill">Titles Cleaned: ' + esc(sum.titles_cleaned || 0) + "</span>" +
          '<span class="snb-lh-pill">Dead URLs Removed: ' + esc(sum.dead_urls_detected || 0) + "</span>" +
          '<span class="snb-lh-pill">Duplicates Merged: ' + esc(dupRemoved) + "</span>" +
        "</div>" +
        '<div class="snb-lh-tabs">' +
          '<button type="button" class="snb-lh-tab' + (ACTIVE_TAB === "alerts" ? " active-red" : "") + '" data-tab="alerts">Manual Alerts (' + alerts.length + ")</button>" +
          '<button type="button" class="snb-lh-tab' + (ACTIVE_TAB === "healed" ? " active-green" : "") + '" data-tab="healed">Auto-Healed (' + healed.length + ")</button>" +
          '<button type="button" class="snb-lh-tab' + (ACTIVE_TAB === "dedup" ? " active-blue" : "") + '" data-tab="dedup">Duplicates Merged (' + dedupClusters.length + ")</button>" +
        "</div>" +
        '<div class="snb-lh-list">' + listHtml + "</div>" +
      "</div>";

    bindActions(root);
    enforceTabIsolation();
  }

  function bindActions(root) {
    var rBtn = root.querySelector('[data-act="refresh"]');
    if (rBtn) rBtn.addEventListener("click", loadReports);

    var tBtn = root.querySelector('[data-act="toggle"]');
    if (tBtn) {
      tBtn.addEventListener("click", function () {
        IS_COLLAPSED = !IS_COLLAPSED;
        renderWidget(null);
      });
    }

    var tabs = root.querySelectorAll("[data-tab]");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener("click", function (ev) {
        ACTIVE_TAB = ev.currentTarget.getAttribute("data-tab") || "alerts";
        renderWidget(null);
      });
    }

    var copies = root.querySelectorAll("[data-copy]");
    for (var j = 0; j < copies.length; j++) {
      copies[j].addEventListener("click", function (ev) {
        var b = ev.currentTarget;
        copyText(b.getAttribute("data-copy") || "", b);
      });
    }
  }

  function loadReports() {
    renderWidget("Loading live health report...");
    var bust = "?t=" + Date.now();
    Promise.all([
      fetch("./snb_live_health_report.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }),
      fetch("./snb_live_dedup_report.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
    ]).then(function (pair) {
      LAST_HEALTH = pair[0];
      LAST_DEDUP = pair[1];
      if (LAST_HEALTH && !(LAST_HEALTH.manual_attention_needed || []).length && (LAST_HEALTH.auto_healed_posts || []).length) {
        ACTIVE_TAB = "healed";
      }
      renderWidget(null);
    });
  }


  /* ==========================================================================
     PART D2: TODAY TRENDING COLOR-CODED CLICKABLE FILTER BOXES + AUTO-HIDE LIVE
     ========================================================================== */
  var TT_FILTER_BAR_ID = "snbTtColorFilterBar";
  var TT_ACTIVE_FILTER = "all"; // "all" | "ready_100" | "official_emp" | "high_50" | "portal_30" | "manual_hold"
  var TT_DATA_ITEMS = [];
  var TT_REVIEW_ITEMS = [];
  var TT_DATA_LOADED = false;
  var TT_STYLING_BUSY = false;

  var TT_BUCKET_META = {
    ready_100:    { cls: "b-green",  label: "100% Verified",    desc: "Ready — Sirf Publish Baaki", pill: "100% Verified — Ready to Publish" },
    official_emp: { cls: "b-blue",   label: "Employment News",  desc: "Official Govt (0 Limit)",    pill: "Official Employment News (0-Limit)" },
    high_50:      { cls: "b-yellow", label: "High Priority 50+",desc: "Score 50+ Top Preference",   pill: "High Priority (Score 50+)" },
    portal_30:    { cls: "b-white",  label: "Portals 30–49",    desc: "Active Portal Score 30–49",  pill: "Active Portal (Score 30–49)" },
    manual_hold:  { cls: "b-amber",  label: "Manual Check",     desc: "1–2 Fields Missing",         pill: "Manual Check Hold" }
  };

  function normMatchKey(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function loadTodayTrendingMeta() {
    var bust = "?t=" + Date.now();
    Promise.all([
      fetch("./today_trending_2day.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }),
      fetch("./snb_trending_review_queue.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
    ]).then(function (pair) {
      var ttDoc = pair[0];
      var rqDoc = pair[1];
      TT_DATA_ITEMS = (ttDoc && Array.isArray(ttDoc.items)) ? ttDoc.items : [];
      TT_REVIEW_ITEMS = (rqDoc && Array.isArray(rqDoc.items)) ? rqDoc.items : [];
      TT_DATA_LOADED = true;
      enhanceTodayTrendingCards();
    });
  }

  function findMatchingJsonItem(cardTxt) {
    var cNorm = normMatchKey(cardTxt);
    if (!cNorm || cNorm.length < 12) return null;
    for (var i = 0; i < TT_DATA_ITEMS.length; i++) {
      var it = TT_DATA_ITEMS[i];
      if (!it || !it.title) continue;
      var tNorm = normMatchKey(it.title);
      if (tNorm.length >= 10 && cNorm.indexOf(tNorm.slice(0, 36)) !== -1) {
        return it;
      }
    }
    return null;
  }

  function findMatchingReviewItem(cardTxt) {
    var cNorm = normMatchKey(cardTxt);
    if (!cNorm || cNorm.length < 12) return null;
    for (var i = 0; i < TT_REVIEW_ITEMS.length; i++) {
      var it = TT_REVIEW_ITEMS[i];
      if (!it || !it.title) continue;
      var tNorm = normMatchKey(it.title);
      if (tNorm.length >= 10 && cNorm.indexOf(tNorm.slice(0, 36)) !== -1) {
        return it;
      }
    }
    return null;
  }

  function classifyTrendingCard(cardEl) {
    var txt = normText(cardEl.textContent || "");
    // 1. Auto-hide ANY card marked Already Live Published!
    if (/already\s+live\s+published/i.test(txt)) {
      return { hideLive: true, bucket: "live" };
    }

    // 2. Match against JSON metadata (today_trending_2day.json + snb_trending_review_queue.json)
    var jItem = findMatchingJsonItem(txt);
    var rItem = findMatchingReviewItem(txt);

    if (rItem) {
      var vm = rItem.verification_meta || {};
      var vSc = Math.max(Number(vm.verification_score || 0), Number(vm.stage2_score || 0));
      var blk = (vm.stage2_blockers && vm.stage2_blockers.length) ? vm.stage2_blockers : (vm.needs_manual_check || []);
      if (vSc >= 100 && (!blk || !blk.length)) {
        return { hideLive: false, bucket: "ready_100" };
      }
      if (blk && blk.length) {
        return { hideLive: false, bucket: "manual_hold" };
      }
    }

    if (jItem && jItem.ui_status_bucket && TT_BUCKET_META[jItem.ui_status_bucket]) {
      return { hideLive: false, bucket: jItem.ui_status_bucket };
    }

    // 3. Fallback directly from visible card text (Sources + Score: XX/100)
    if (/employment\s*news|rojgar\s*samachar|employmentnews\.gov|rojgarsamachar\.gov/i.test(txt)) {
      return { hideLive: false, bucket: "official_emp" };
    }
    var mSc = txt.match(/Score\s*:\s*(\d{1,3})\s*\/\s*100/i);
    var numSc = mSc ? parseInt(mSc[1], 10) : (jItem ? Number(jItem.trend_score || 0) : 0);
    if (numSc >= 50) return { hideLive: false, bucket: "high_50" };
    return { hideLive: false, bucket: "portal_30" };
  }

  function locateTrendingCards(ttRoot) {
    var cards = [];
    if (!ttRoot) return cards;
    // Find every card containing "Send to Smart Scraper" button inside Today Trending
    var btns = ttRoot.querySelectorAll("button, a");
    var seen = [];
    for (var i = 0; i < btns.length; i++) {
      var bTxt = normText(btns[i].textContent || "");
      if (!/send\s+to\s+smart\s+scraper/i.test(bTxt)) continue;
      // Walk up to the individual card container (stops before column wrapper containing multiple cards)
      var cur = btns[i].parentElement;
      var card = null;
      var guard = 0;
      while (cur && cur !== ttRoot && guard < 8) {
        var scrapeBtnsInside = 0;
        var allB = cur.querySelectorAll("button, a");
        for (var j = 0; j < allB.length; j++) {
          if (/send\s+to\s+smart\s+scraper/i.test(allB[j].textContent || "")) scrapeBtnsInside++;
        }
        if (scrapeBtnsInside === 1) {
          card = cur;
        } else if (scrapeBtnsInside > 1) {
          break;
        }
        cur = cur.parentElement;
        guard++;
      }
      if (card && seen.indexOf(card) === -1) {
        seen.push(card);
        cards.push(card);
      }
    }
    return cards;
  }

  function renderTodayTrendingFilterBar(ttRoot, counts, hiddenLiveCount) {
    if (!ttRoot) return;
    var bar = document.getElementById(TT_FILTER_BAR_ID);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = TT_FILTER_BAR_ID;
      // Insert right before the 2-day columns container or after header/search box
      var colAnchor = null;
      var divs = ttRoot.querySelectorAll("div, section");
      for (var i = 0; i < divs.length; i++) {
        var t = normText(divs[i].textContent || "");
        if (/Today\s*[•·\-]\s*\d{2}/i.test(t) && /Yesterday\s*[•·\-]\s*\d{2}/i.test(t) && divs[i].parentNode) {
          colAnchor = divs[i];
        }
      }
      if (colAnchor && colAnchor.parentNode) {
        colAnchor.parentNode.insertBefore(bar, colAnchor);
      } else {
        ttRoot.insertBefore(bar, ttRoot.firstChild);
      }
    }

    var keys = ["ready_100", "official_emp", "high_50", "portal_30", "manual_hold"];
    var boxesHtml =
      '<button type="button" class="snb-tt-box b-all' + (TT_ACTIVE_FILTER === "all" ? " active" : "") + '" data-tt-filter="all">' +
        '<div class="snb-tt-box-top"><span class="snb-tt-box-lbl">All Pending</span><span class="snb-tt-box-cnt">' + counts.all + "</span></div>" +
        '<div class="snb-tt-box-desc">Sirf Unpublished Trends</div>' +
      "</button>";

    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      var meta = TT_BUCKET_META[key];
      boxesHtml +=
        '<button type="button" class="snb-tt-box ' + meta.cls + (TT_ACTIVE_FILTER === key ? " active" : "") + '" data-tt-filter="' + key + '">' +
          '<div class="snb-tt-box-top"><span class="snb-tt-box-lbl">' + esc(meta.label) + '</span><span class="snb-tt-box-cnt">' + (counts[key] || 0) + "</span></div>" +
          '<div class="snb-tt-box-desc">' + esc(meta.desc) + "</div>" +
        "</button>";
    }

    bar.innerHTML =
      '<div class="snb-tt-bar-head">' +
        "<span>Status Color Filter (Box par Click karke Filter karein)</span>" +
        '<span class="snb-tt-bar-sub">Already Live Hidden: ' + hiddenLiveCount + " &bull; 2-Day Hard Purge Active</span>" +
      "</div>" +
      '<div class="snb-tt-boxes">' + boxesHtml + "</div>";

    var fBtns = bar.querySelectorAll("[data-tt-filter]");
    for (var b = 0; b < fBtns.length; b++) {
      fBtns[b].addEventListener("click", function (ev) {
        TT_ACTIVE_FILTER = ev.currentTarget.getAttribute("data-tt-filter") || "all";
        enhanceTodayTrendingCards();
      });
    }
  }

  function enhanceTodayTrendingCards() {
    if (TT_STYLING_BUSY) return;
    if (CURRENT_PAGE_TAB !== "today_trending") return;
    var panels = findTodayTrendingPanels();
    if (!panels.length) return;

    TT_STYLING_BUSY = true;
    try {
      var allCards = [];
      for (var p = 0; p < panels.length; p++) {
        var found = locateTrendingCards(panels[p]);
        for (var f = 0; f < found.length; f++) {
          if (allCards.indexOf(found[f]) === -1) allCards.push(found[f]);
        }
      }

      var counts = { all: 0, ready_100: 0, official_emp: 0, high_50: 0, portal_30: 0, manual_hold: 0 };
      var hiddenLive = 0;
      var toneClasses = ["snb-tt-tone-ready_100", "snb-tt-tone-official_emp", "snb-tt-tone-high_50", "snb-tt-tone-portal_30", "snb-tt-tone-manual_hold"];

      for (var i = 0; i < allCards.length; i++) {
        var card = allCards[i];
        var info = classifyTrendingCard(card);

        for (var t = 0; t < toneClasses.length; t++) card.classList.remove(toneClasses[t]);

        if (info.hideLive) {
          hiddenLive++;
          card.classList.add("snb-tt-card-hidden-live");
          card.classList.remove("snb-tt-card-filtered-out");
          continue;
        }

        card.classList.remove("snb-tt-card-hidden-live");
        counts.all++;
        counts[info.bucket] = (counts[info.bucket] || 0) + 1;

        card.classList.add("snb-tt-tone-" + info.bucket);

        // Add or update crisp color-coded status badge at top of card
        var pill = card.querySelector(".snb-tt-pill-tag");
        var meta = TT_BUCKET_META[info.bucket];
        if (!pill) {
          pill = document.createElement("div");
          card.insertBefore(pill, card.firstChild);
        }
        pill.className = "snb-tt-pill-tag t-" + info.bucket;
        pill.textContent = meta ? meta.pill : info.bucket;

        if (TT_ACTIVE_FILTER !== "all" && TT_ACTIVE_FILTER !== info.bucket) {
          card.classList.add("snb-tt-card-filtered-out");
        } else {
          card.classList.remove("snb-tt-card-filtered-out");
        }
      }

      // Hide old redundant "Live Published Filter" legend box if present so UI stays clean
      for (var q = 0; q < panels.length; q++) {
        var oldLegends = panels[q].querySelectorAll("div");
        for (var ol = 0; ol < oldLegends.length; ol++) {
          var oEl = oldLegends[ol];
          if (oEl.id === TT_FILTER_BAR_ID || (oEl.closest && oEl.closest("#" + TT_FILTER_BAR_ID))) continue;
          var oTxt = normText(oEl.textContent || "");
          if (oTxt.length >= 60 && oTxt.length <= 320 && /Live\s+Published\s+Filter/i.test(oTxt) && /Already\s+Live\s+Published/i.test(oTxt)) {
            oEl.style.display = "none";
          }
        }
      }

      renderTodayTrendingFilterBar(panels[0], counts, hiddenLive);
    } finally {
      TT_STYLING_BUSY = false;
    }
  }

  /* ==========================================================================
     PART E: GLOBAL NAVIGATION LISTENERS & CONTINUOUS DOM WATCHDOG
     ========================================================================== */
  function bindNavigationTrackers() {
    // Capture-phase click listener tracks ANY sidebar button or "<- Dashboard" click instantly
    document.addEventListener("click", function (ev) {
      var target = ev.target;
      if (!target || (target.closest && target.closest("#" + ROOT_ID))) return;

      var clickable = target.closest ? target.closest("button, a, li, .nav-item, .menu-item, [onclick]") : target;
      if (!clickable) return;

      var sidebar = findSidebarRoot();
      var txt = normText(clickable.textContent);

      if (sidebar && sidebar.contains(clickable)) {
        var cls = classifyTabFromLabel(txt);
        if (cls) {
          LAST_USER_CLICK_TAB = cls;
          LAST_USER_CLICK_TS = Date.now();
          enforceTabIsolation();
          window.setTimeout(enforceTabIsolation, 60);
          window.setTimeout(enforceTabIsolation, 250);
          window.setTimeout(guardSidebarDynamicButtons, 120);
        }
        return;
      }

      // Track "<- Dashboard" button in topbar or inside Today Trending
      if (txt.length <= 24 && /dashboard/i.test(txt)) {
        LAST_USER_CLICK_TAB = "dashboard";
        LAST_USER_CLICK_TS = Date.now();
        enforceTabIsolation();
        window.setTimeout(enforceTabIsolation, 80);
        window.setTimeout(enforceTabIsolation, 280);
      }
    }, true);

    // Watch DOM mutations for sidebar wipes, late-injected Today Trending panel, or tab switches
    if (window.MutationObserver) {
      var pending = false;
      var mo = new MutationObserver(function () {
        if (pending || SIDEBAR_RESTORING) return;
        pending = true;
        window.requestAnimationFrame(function () {
          pending = false;
          guardSidebarDynamicButtons();
          enforceTabIsolation();
        });
      });
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
    }

    // Lightweight watchdog every 500ms ensures zero vanish even on delayed async script injections
    window.setInterval(function () {
      guardSidebarDynamicButtons();
      enforceTabIsolation();
    }, 500);
  }

  function init() {
    injectCss();
    guardSidebarDynamicButtons();
    enforceTabIsolation();
    bindNavigationTrackers();
    loadReports();
    loadTodayTrendingMeta();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
