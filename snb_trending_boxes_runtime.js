/* ============================================================================
 * Sarkari Naukar Banega — Live Trending Form Boxes Runtime Controller (v3.0)
 * File: snb_trending_boxes_runtime.js
 * Fixes in v3.0:
 *  1. 100% INSTANT CLICK-TO-OPEN (4-Layer Bulletproof Engine):
 *     - Layer 1: Auto-captures native portal opener from existing DOM onclick handlers
 *     - Layer 2: Exact + Smart Fuzzy click on matching live item in any category column (li/a/div/span)
 *     - Layer 3: Smart global window.* opener discovery (passes exact ID or full post object)
 *     - Layer 4: Guaranteed Built-in Official Teal Post Detail Modal (reads real jobs_database/dates/links/content)
 *  2. 100% ZERO FLICKER (Fixes 1-2 boxes flashing then jumping to 6 boxes):
 *     - Instant 0ms paint from localStorage cache + synchronous MutationObserver repaint
 *     - CSS shield hides any non-.snb-tb-card child injected by legacy inline script
 *  3. Exact Compact Box Size (34px mobile, 38px desktop), Post Name ONLY, Strictly 2 Rows,
 *     and Own-Color Border Highlight Blink (Zero shifting yellow)
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_TRENDING_BOXES_RUNTIME_V30__) return;
  window.__SNB_TRENDING_BOXES_RUNTIME_V30__ = true;

  var DEFAULT_BOX_COUNT = 6;
  var STYLE_ID = "snbTrendingBoxesControllerCssV30";
  var MODAL_ID = "snbTrendingPostDetailModalV30";
  var CACHE_KEY = "snb_tb_instant_cache_v30";
  var LAST_RENDER_SIG = "";
  var LAST_RENDERED_BOXES = null;
  var LAST_BOX_COUNT = DEFAULT_BOX_COUNT;
  var CACHED_LIVE_DOC = null;
  var CACHED_CFG_DOC = null;
  var CACHED_DB_ARRAY = null;
  var CAPTURED_NATIVE_FN = null;
  var CAPTURED_NATIVE_ARG_TYPE = "id"; // "id" | "obj"
  var IS_REPAINTING = false;

  /* Exact original pastel fills + own-color border highlight blink (NO shifting yellow) */
  var PASTEL_THEMES = [
    { bg: "#dcfce7", border: "#449956", bright: "#16a34a", ring: "rgba(34, 197, 94, 0.38)",  glow: "rgba(34, 197, 94, 0.45)",  text: "#0f5132" },
    { bg: "#e1f1fe", border: "#2179a7", bright: "#0284c7", ring: "rgba(14, 165, 233, 0.38)", glow: "rgba(14, 165, 233, 0.45)", text: "#0c4a6e" },
    { bg: "#fff8c1", border: "#277c9b", bright: "#0d9488", ring: "rgba(20, 184, 166, 0.38)", glow: "rgba(20, 184, 166, 0.45)", text: "#713f12" },
    { bg: "#fce6f2", border: "#be185d", bright: "#ec4899", ring: "rgba(236, 72, 153, 0.36)", glow: "rgba(236, 72, 153, 0.44)", text: "#831843" },
    { bg: "#f8e4fd", border: "#7e22ce", bright: "#a855f7", ring: "rgba(168, 85, 247, 0.36)", glow: "rgba(168, 85, 247, 0.44)", text: "#4c1d95" },
    { bg: "#ffeed4", border: "#c2410c", bright: "#f97316", ring: "rgba(249, 115, 22, 0.36)", glow: "rgba(249, 115, 22, 0.44)", text: "#9a3412" },
    { bg: "#e6fbf8", border: "#0f766e", bright: "#14b8a6", ring: "rgba(20, 184, 166, 0.36)", glow: "rgba(20, 184, 166, 0.44)", text: "#115e59" },
    { bg: "#eef2ff", border: "#3b5bdb", bright: "#6366f1", ring: "rgba(99, 102, 241, 0.36)", glow: "rgba(99, 102, 241, 0.44)", text: "#312e81" },
    { bg: "#ecfdf5", border: "#059669", bright: "#10b981", ring: "rgba(16, 185, 129, 0.36)", glow: "rgba(16, 185, 129, 0.44)", text: "#065f46" },
    { bg: "#fef2f2", border: "#be123c", bright: "#f43f5e", ring: "rgba(244, 63, 94, 0.36)",  glow: "rgba(244, 63, 94, 0.44)",  text: "#881337" }
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanTitleDisplay(t) {
    return String(t || "")
      .replace(/^\s*(?:\d+\s*days?\s*left|last\s*day|today\s*last\s*date|closing\s*(?:today|soon))\s*[:\-–|]*\s*/i, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function normCoreTokens(title) {
    var stop = {
      online: 1, offline: 1, form: 1, forms: 1, recruitment: 1, vacancy: 1, vacancies: 1,
      post: 1, posts: 1, exam: 1, out: 1, notification: 1, apply: 1, download: 1,
      check: 1, latest: 1, advt: 1, no: 1, cen: 1, combined: 1, various: 1
    };
    var clean = cleanTitleDisplay(title)
      .toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .replace(/\b202[0-9]\b/g, " ")
      .replace(/\b\d{1,3}\s*\/\s*202[0-9]\b/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    var parts = clean ? clean.split(/\s+/) : [];
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i];
      if (!w || stop[w]) continue;
      if (/^\d+$/.test(w) && parseInt(w, 10) >= 100) continue;
      if (out.indexOf(w) === -1) out.push(w);
    }
    return out;
  }

  function coreTitleKey(title) {
    return normCoreTokens(title).slice(0, 5).join(" ");
  }

  function dedupePool(list) {
    var out = [];
    var seenIds = {};
    var seenCore = {};
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.title) continue;
      var id = String(it.id || "");
      var ck = coreTitleKey(it.title);
      if ((id && seenIds[id]) || (ck && seenCore[ck])) continue;
      if (id) seenIds[id] = 1;
      if (ck) seenCore[ck] = 1;
      out.push(it);
    }
    return out;
  }

  function injectCss() {
    var oldIds = ["snbTrendingBoxesControllerCssV20", "snbTrendingBoxesControllerCssV21", "snbTrendingBoxesControllerCssV22"];
    for (var i = 0; i < oldIds.length; i++) {
      var oldEl = document.getElementById(oldIds[i]);
      if (oldEl && oldEl.parentNode) oldEl.parentNode.removeChild(oldEl);
    }
    if (document.getElementById(STYLE_ID)) return;

    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "@keyframes snbOwnBorderBlink {",
      "  0%, 100% {",
      "    border-color: var(--snb-base-border, #2179a7);",
      "    box-shadow: 0 0 0 0 rgba(0, 0, 0, 0);",
      "  }",
      "  50% {",
      "    border-color: var(--snb-bright-border, #0284c7);",
      "    box-shadow: 0 0 0 1.4px var(--snb-blink-ring, rgba(14, 165, 233, 0.38)), 0 0 6px var(--snb-blink-glow, rgba(14, 165, 233, 0.45));",
      "  }",
      "}",
      /* ZERO-FLICKER SHIELD: never show legacy 1-2 box children while managed */
      ".snb-tb-managed > :not(.snb-tb-card) { display: none !important; }",
      ".snb-tb-managed {",
      "  display: grid !important;",
      "  grid-template-columns: repeat(var(--snb-tb-cols, 3), minmax(0, 1fr)) !important;",
      "  gap: 5px 6px !important;",
      "  width: 100% !important;",
      "  box-sizing: border-box !important;",
      "  align-items: stretch !important;",
      "}",
      ".snb-tb-card {",
      "  position: relative !important;",
      "  display: flex !important;",
      "  align-items: center !important;",
      "  justify-content: center !important;",
      "  text-align: center !important;",
      "  min-height: 34px !important;",
      "  height: 34px !important;",
      "  padding: 2px 5px !important;",
      "  border-radius: 6px !important;",
      "  border: 1.8px solid var(--snb-base-border, #2179a7) !important;",
      "  animation: snbOwnBorderBlink 1.7s ease-in-out infinite !important;",
      "  text-decoration: none !important;",
      "  cursor: pointer !important;",
      "  box-sizing: border-box !important;",
      "  overflow: hidden !important;",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;",
      "  transition: transform 0.12s ease !important;",
      "  -webkit-tap-highlight-color: transparent !important;",
      "}",
      ".snb-tb-card:active { transform: scale(0.96) !important; }",
      ".snb-tb-title {",
      "  font-size: 9.2px !important;",
      "  font-weight: 800 !important;",
      "  line-height: 1.18 !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  display: -webkit-box !important;",
      "  -webkit-line-clamp: 2 !important;",
      "  -webkit-box-orient: vertical !important;",
      "  overflow: hidden !important;",
      "  text-overflow: ellipsis !important;",
      "  word-break: break-word !important;",
      "  pointer-events: none !important;",
      "}",
      ".snb-tb-managed[data-tb-cols='4'] { gap: 4px 5px !important; }",
      ".snb-tb-managed[data-tb-cols='4'] .snb-tb-card { height: 32px !important; min-height: 32px !important; padding: 2px 4px !important; }",
      ".snb-tb-managed[data-tb-cols='4'] .snb-tb-title { font-size: 8.4px !important; line-height: 1.15 !important; }",
      ".snb-tb-managed[data-tb-cols='5'] { gap: 4px 4px !important; }",
      ".snb-tb-managed[data-tb-cols='5'] .snb-tb-card { height: 31px !important; min-height: 31px !important; padding: 2px 3px !important; border-radius: 5px !important; }",
      ".snb-tb-managed[data-tb-cols='5'] .snb-tb-title { font-size: 7.7px !important; line-height: 1.12 !important; }",
      "@media (min-width: 768px) {",
      "  .snb-tb-card { height: 38px !important; min-height: 38px !important; padding: 4px 8px !important; }",
      "  .snb-tb-title { font-size: 11px !important; }",
      "  .snb-tb-managed[data-tb-cols='4'] .snb-tb-title { font-size: 10.2px !important; }",
      "  .snb-tb-managed[data-tb-cols='5'] .snb-tb-title { font-size: 9.5px !important; }",
      "}",
      /* Guaranteed Built-in Official Teal Post Detail Fallback Modal */
      "#" + MODAL_ID + " {",
      "  position: fixed !important; inset: 0 !important; z-index: 2147483640 !important;",
      "  background: rgba(10, 33, 38, 0.86) !important; display: none; align-items: center; justify-content: center;",
      "  padding: 10px; box-sizing: border-box; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
      "}",
      "#" + MODAL_ID + ".snb-m-open { display: flex !important; }",
      ".snb-m-shell {",
      "  width: 100%; max-width: 560px; max-height: 90vh; background: #ffffff; color: #0f172a;",
      "  border-radius: 14px; overflow: hidden; display: flex; flex-direction: column;",
      "  box-shadow: 0 20px 55px rgba(0,0,0,0.55); border: 1.5px solid #0f766e;",
      "}",
      ".snb-m-head {",
      "  background: linear-gradient(135deg, #0d5648 0%, #0a423a 100%); color: #ffffff;",
      "  padding: 11px 13px; border-bottom: 3px solid #eab308;",
      "  display: flex; align-items: center; justify-content: space-between; gap: 10px;",
      "}",
      ".snb-m-head-title { font-size: 14.5px; font-weight: 800; line-height: 1.28; }",
      ".snb-m-x {",
      "  width: 32px; height: 32px; border-radius: 50%; border: 0; background: #e8534a; color: #fff;",
      "  font-size: 16px; font-weight: 900; cursor: pointer; flex-shrink: 0;",
      "}",
      ".snb-m-body { padding: 12px 13px 16px; overflow-y: auto; -webkit-overflow-scrolling: touch; }",
      ".snb-m-sec { border: 1px solid #cbd5e1; border-radius: 10px; padding: 9px 11px; margin-bottom: 9px; background: #f8fafc; }",
      ".snb-m-sec h4 { margin: 0 0 6px; font-size: 12px; font-weight: 900; color: #0f766e; text-transform: uppercase; letter-spacing: 0.04em; }",
      ".snb-m-kv { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }",
      ".snb-m-kv:last-child { border-bottom: 0; }",
      ".snb-m-links { display: flex; flex-direction: column; gap: 7px; }",
      ".snb-m-btn {",
      "  display: block; text-align: center; text-decoration: none; font-weight: 800; font-size: 12.5px;",
      "  padding: 9px 12px; border-radius: 9px; background: #0f766e; color: #ffffff !important;",
      "}",
      ".snb-m-btn.snb-alt { background: #1e40af; }"
    ].join("\n");
    document.head.appendChild(st);
  }

  function findTrendingGrid() {
    var byId = document.getElementById("trendingFormsGrid");
    if (byId) return byId;
    var nodes = document.querySelectorAll("h1, h2, h3, h4, div, span");
    for (var i = 0; i < nodes.length; i++) {
      var t = String(nodes[i].textContent || "").trim();
      if (t.length <= 28 && /trending\s+forms/i.test(t)) {
        var sec = nodes[i].closest("section, div");
        if (sec) {
          var next = sec.nextElementSibling;
          if (next && next.children && next.children.length >= 1) return next;
          var inner = sec.querySelector("[id*='trend' i], [class*='trend' i]");
          if (inner && inner !== nodes[i]) return inner;
        }
      }
    }
    return null;
  }

  function resolveBoxCount(cfgDoc, liveDoc) {
    var localOverride = null;
    try {
      var lv = window.localStorage.getItem("snb_admin_trending_box_count");
      if (lv && /^\d+$/.test(lv)) localOverride = parseInt(lv, 10);
    } catch (_e) {}

    var raw =
      (cfgDoc && typeof cfgDoc.box_count === "number" ? cfgDoc.box_count : null) ||
      (liveDoc && typeof liveDoc.box_count === "number" ? liveDoc.box_count : null) ||
      localOverride ||
      DEFAULT_BOX_COUNT;

    return Math.max(1, Math.min(12, parseInt(raw, 10) || DEFAULT_BOX_COUNT));
  }

  /* ==========================================================================
     4-LAYER BULLETPROOF INSTANT CLICK-TO-OPEN ENGINE
     ========================================================================== */
  function captureNativeOpenerFromDom(root) {
    if (CAPTURED_NATIVE_FN) return;
    try {
      var scope = root || document;
      var nodes = scope.querySelectorAll("[onclick]");
      for (var i = 0; i < nodes.length; i++) {
        var code = nodes[i].getAttribute("onclick") || "";
        var m = code.match(/\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/);
        if (!m) continue;
        var fname = m[1];
        if (/^(open|show|view|load|render|select|handle)/i.test(fname) && typeof window[fname] === "function") {
          CAPTURED_NATIVE_FN = fname;
          var src = "";
          try { src = Function.prototype.toString.call(window[fname]); } catch (_e) {}
          CAPTURED_NATIVE_ARG_TYPE = /\(\s*(?:job|post|item|obj|data)\b/i.test(src) ? "obj" : "id";
          return;
        }
      }
    } catch (_e) {}
  }

  function findFullPostObjectInMemory(pid, title) {
    var pools = [
      window.livePublishedPosts,
      window.allJobs,
      window.jobsData,
      window.jobsList,
      window.jobs,
      window.SNB_ALL_JOBS,
      window.SNB_JOBS,
      CACHED_DB_ARRAY
    ];
    var targetCore = coreTitleKey(title);
    for (var p = 0; p < pools.length; p++) {
      var arr = pools[p];
      if (!Array.isArray(arr)) continue;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it || typeof it !== "object") continue;
        if (pid && String(it.id || "") === pid) return it;
      }
      if (targetCore) {
        for (var j = 0; j < arr.length; j++) {
          var it2 = arr[j];
          if (!it2 || !it2.title) continue;
          if (coreTitleKey(it2.title) === targetCore) return it2;
        }
      }
    }
    return null;
  }

  function countVisibleModals() {
    var c = 0;
    var els = document.querySelectorAll("div, section, dialog");
    var vw = window.innerWidth || 360;
    var vh = window.innerHeight || 640;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === MODAL_ID) continue;
      var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (!cs || cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.1) continue;
      var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && r.width > vw * 0.6 && r.height > vh * 0.45 && (el.textContent || "").trim().length > 40) {
        c++;
      }
    }
    return c;
  }

  function tryClickMatchingColumnItem(pid, title) {
    var grid = findTrendingGrid();
    var targetToks = normCoreTokens(title);
    var targetCore = targetToks.slice(0, 5).join(" ");
    var candidates = document.querySelectorAll(
      "li, a, .job-item, .job-link, .post-item, .post-link, [data-id], [data-job-id], [data-post-id], [onclick]"
    );

    var bestEl = null;
    var bestScore = 0;

    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || (grid && grid.contains(el))) continue;
      if (el.closest && (el.closest("#" + MODAL_ID) || el.closest(".snb-tb-managed"))) continue;
      // Skip large wrapper containers
      var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (!txt || txt.length < 6 || txt.length > 260) continue;

      var attrId = el.getAttribute("data-id") || el.getAttribute("data-job-id") || el.getAttribute("data-post-id") || "";
      var oc = el.getAttribute("onclick") || "";
      if (pid && (attrId === pid || (oc && oc.indexOf(pid) !== -1))) {
        bestEl = el;
        bestScore = 1000;
        break;
      }

      var elCore = coreTitleKey(txt);
      if (targetCore && elCore === targetCore) {
        var sc = (el.tagName === "A" || el.hasAttribute("onclick") || el.tagName === "LI") ? 500 : 300;
        if (sc > bestScore) { bestScore = sc; bestEl = el; }
        continue;
      }

      if (targetToks.length >= 2) {
        var elToks = normCoreTokens(txt);
        var overlap = 0;
        for (var k = 0; k < targetToks.length; k++) {
          if (elToks.indexOf(targetToks[k]) !== -1) overlap++;
        }
        var ratio = overlap / Math.max(1, Math.min(targetToks.length, elToks.length));
        if (overlap >= 3 && ratio >= 0.78) {
          var s2 = overlap * 20 + (el.tagName === "A" || el.hasAttribute("onclick") ? 15 : 5);
          if (s2 > bestScore) { bestScore = s2; bestEl = el; }
        }
      }
    }

    if (bestEl && bestScore >= 60) {
      // Prefer inner clickable <a> or [onclick] if matched an <li>
      var target = bestEl.querySelector("a, [onclick]") || bestEl;
      try {
        target.click();
        return true;
      } catch (_e) {}
    }
    return false;
  }

  function tryGlobalPortalOpener(pid, title, fullObj) {
    captureNativeOpenerFromDom(document);
    var preferred = [
      CAPTURED_NATIVE_FN,
      "openJobDetail", "openJobModal", "openPostModal", "showJobDetail", "showPostDetail",
      "viewJobDetail", "openPostById", "openJobById", "openJob", "openPost", "showJob", "showPost",
      "openDossier", "openJobDossier", "openNoticeModal"
    ];

    // Also auto-discover any matching global window function
    try {
      var ks = Object.keys(window);
      for (var w = 0; w < ks.length; w++) {
        var k = ks[w];
        if (/^(open|show|view)(job|post|detail|dossier|notice)/i.test(k) && typeof window[k] === "function") {
          if (preferred.indexOf(k) === -1) preferred.push(k);
        }
      }
    } catch (_e) {}

    var beforeModals = countVisibleModals();
    for (var i = 0; i < preferred.length; i++) {
      var fnName = preferred[i];
      if (!fnName || typeof window[fnName] !== "function") continue;
      var fn = window[fnName];
      var fnSrc = "";
      try { fnSrc = Function.prototype.toString.call(fn); } catch (_e) {}
      var wantsObj = /\(\s*(?:job|post|item|obj|data)\b/i.test(fnSrc) && !/\(\s*(?:id|jobId|postId)\b/i.test(fnSrc);

      try {
        if (wantsObj && fullObj) {
          fn(fullObj);
        } else if (pid) {
          fn(pid);
        } else if (fullObj) {
          fn(fullObj);
        }
        if (countVisibleModals() > beforeModals) return true;
        // Try alternate arg type if first did not open modal
        if (!wantsObj && fullObj) {
          fn(fullObj);
          if (countVisibleModals() > beforeModals) return true;
        }
      } catch (_e) {}
    }
    return false;
  }

  function ensureFallbackModal() {
    var existing = document.getElementById(MODAL_ID);
    if (existing) return existing;
    var wrap = document.createElement("div");
    wrap.id = MODAL_ID;
    wrap.innerHTML =
      '<div class="snb-m-shell" role="dialog" aria-modal="true">' +
        '<div class="snb-m-head">' +
          '<div class="snb-m-head-title" id="snbMHeadTitle">Loading Post...</div>' +
          '<button type="button" class="snb-m-x" id="snbMCloseBtn">\u00D7</button>' +
        "</div>" +
        '<div class="snb-m-body" id="snbMBody">Loading verified details...</div>' +
      "</div>";
    wrap.addEventListener("click", function (ev) {
      if (ev.target === wrap) closeFallbackModal();
    });
    wrap.querySelector("#snbMCloseBtn").addEventListener("click", closeFallbackModal);
    document.body.appendChild(wrap);
    return wrap;
  }

  function closeFallbackModal() {
    var m = document.getElementById(MODAL_ID);
    if (m) m.classList.remove("snb-m-open");
  }

  function openBuiltInPostModal(box) {
    injectCss();
    var modal = ensureFallbackModal();
    var headTitle = modal.querySelector("#snbMHeadTitle");
    var bodyEl = modal.querySelector("#snbMBody");
    var cleanT = cleanTitleDisplay(box.title || "Post Details");
    headTitle.textContent = cleanT;
    bodyEl.innerHTML = '<div style="padding:18px;text-align:center;color:#475569;font-weight:700;">Loading verified live details...</div>';
    modal.classList.add("snb-m-open");

    var bust = "?t=" + Math.floor(Date.now() / 120000);
    var pid = String(box.id || "");
    Promise.all([
      CACHED_DB_ARRAY
        ? Promise.resolve(CACHED_DB_ARRAY)
        : fetch("./jobs_database.json" + bust, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }),
      fetch("./jobs_dates.json" + bust, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch("./jobs_links.json" + bust, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch("./jobs_content.json" + bust, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (res) {
      var dbArr = Array.isArray(res[0]) ? res[0] : (res[0] && (res[0].jobs || res[0].posts || res[0].items)) || [];
      CACHED_DB_ARRAY = dbArr;
      var datesMap = (res[1] && res[1].items) || {};
      var linksMap = (res[2] && res[2].items) || {};
      var contentMap = (res[3] && res[3].items) || {};

      var post = findFullPostObjectInMemory(pid, box.title) || {};
      var realId = String(post.id || pid);
      var dRec = datesMap[realId] || {};
      var lRec = linksMap[realId] || {};
      var cRec = contentMap[realId] || {};

      var displayTitle = cleanTitleDisplay(post.title || box.title);
      headTitle.textContent = displayTitle;

      var html = "";

      // Overview section
      var overviewRows = [];
      if (post.dept || box.dept) overviewRows.push(["Organization", post.dept || box.dept]);
      if (post.category_label || box.category_label) overviewRows.push(["Category", post.category_label || box.category_label]);
      if (post.total_vacancy || box.total_vacancy) overviewRows.push(["Total Vacancy", post.total_vacancy || box.total_vacancy]);
      if (post.qual) overviewRows.push(["Qualification", post.qual]);
      if (overviewRows.length) {
        html += '<div class="snb-m-sec"><h4>Post Overview</h4>';
        for (var o = 0; o < overviewRows.length; o++) {
          html += '<div class="snb-m-kv"><span><strong>' + esc(overviewRows[o][0]) + '</strong></span><span style="text-align:right;">' + esc(overviewRows[o][1]) + "</span></div>";
        }
        html += "</div>";
      }

      // Important Dates section
      var dateRows = [];
      var rel = dRec.releaseDate || post.releaseDate || post.notificationDate || "";
      var start = dRec.applyStartDate || post.applyStartDate || "";
      var last = dRec.lastDate || post.lastDate || box.lastDate || dRec.last_date_iso || post.last_date_iso || "";
      if (rel) dateRows.push(["Notification / Release Date", rel]);
      if (start) dateRows.push(["Apply Start Date", start]);
      if (last) dateRows.push(["Last Date", last]);
      if (dRec.important_dates && typeof dRec.important_dates === "object") {
        var dks = Object.keys(dRec.important_dates);
        for (var di = 0; di < dks.length; di++) {
          var dv = dRec.important_dates[dks[di]];
          if (dv && typeof dv === "string" && !dateRows.some(function (r) { return r[1] === dv; })) {
            dateRows.push([dks[di].replace(/_/g, " ").replace(/\b\w/g, function (ch) { return ch.toUpperCase(); }), dv]);
          }
        }
      }
      if (dateRows.length) {
        html += '<div class="snb-m-sec"><h4>Important Dates</h4>';
        for (var dr = 0; dr < dateRows.length; dr++) {
          html += '<div class="snb-m-kv"><span>' + esc(dateRows[dr][0]) + '</span><strong>' + esc(dateRows[dr][1]) + "</strong></div>";
        }
        html += "</div>";
      }

      // Fees section (if available in content)
      if (cRec.feeGen || cRec.feeSc) {
        html += '<div class="snb-m-sec"><h4>Application Fee</h4>';
        if (cRec.feeGen) html += '<div class="snb-m-kv"><span>Gen / OBC / EWS</span><strong>' + esc(cRec.feeGen) + "</strong></div>";
        if (cRec.feeSc) html += '<div class="snb-m-kv"><span>SC / ST / Female / PH</span><strong>' + esc(cRec.feeSc) + "</strong></div>";
        html += "</div>";
      }

      // Official Verified Links section
      var linksOut = [];
      var seenUrl = {};
      function addLink(label, url) {
        var u = String(url || "").trim();
        if (!/^https?:\/\//i.test(u) || seenUrl[u]) return;
        seenUrl[u] = 1;
        linksOut.push({ label: label, url: u });
      }
      if (Array.isArray(lRec.all_links)) {
        for (var li = 0; li < lRec.all_links.length; li++) {
          var x = lRec.all_links[li];
          if (x && x.url) addLink(x.label || x.title || "Official Link", x.url);
        }
      }
      addLink("Apply / Direct Link", lRec.apply_link || lRec.link || post.link || box.link);
      addLink("Official Notification PDF", lRec.notif_url);
      addLink("Official Website", lRec.official_website);

      if (linksOut.length) {
        html += '<div class="snb-m-sec"><h4>Verified Official Links</h4><div class="snb-m-links">';
        for (var lk = 0; lk < linksOut.length; lk++) {
          html += '<a class="snb-m-btn' + (lk > 0 ? " snb-alt" : "") + '" href="' + esc(linksOut[lk].url) + '" target="_blank" rel="noopener noreferrer">' + esc(linksOut[lk].label) + " \u2197</a>";
        }
        html += "</div></div>";
      } else {
        html += '<div class="snb-m-sec">Direct official link is syncing — please check this post in the category column below.</div>';
      }

      bodyEl.innerHTML = html;
    });
  }

  function openLivePostOnPortal(box) {
    var pid = String(box.id || "");
    var title = String(box.title || "");
    var beforeModals = countVisibleModals();

    // Layer 1 & 2: Click matching native live item in page columns (most authentic portal behavior!)
    var clickedDom = tryClickMatchingColumnItem(pid, title);
    if (clickedDom && countVisibleModals() > beforeModals) return;

    // Layer 3: Try portal's global opener function
    var fullObj = findFullPostObjectInMemory(pid, title);
    if (!clickedDom) {
      var openedGlobal = tryGlobalPortalOpener(pid, title, fullObj);
      if (openedGlobal) return;
    }

    // Layer 4: Wait 180ms to see if native async click opened portal's modal; if not, open guaranteed Official Teal modal!
    window.setTimeout(function () {
      if (countVisibleModals() > beforeModals) return;
      if (clickedDom) {
        // Also try global opener once before fallback
        if (tryGlobalPortalOpener(pid, title, fullObj)) return;
      }
      openBuiltInPostModal(box);
    }, 180);
  }

  function buildFallbackFromJobsDb(dbData, count) {
    var arr = Array.isArray(dbData) ? dbData : (dbData && (dbData.jobs || dbData.posts || dbData.items)) || [];
    CACHED_DB_ARRAY = arr;
    var liveSet = { live: 1, published: 1, active: 1, approved: 1 };
    var cats = ["latest_jobs", "results", "admit_cards", "answer_keys", "syllabus", "admissions"];

    var live = arr.filter(function (p) {
      if (!p || !p.id || !p.title) return false;
      var st = String(p.status || p.state || "").trim().toLowerCase();
      return !!(liveSet[st] || p.published === true);
    });

    live.sort(function (a, b) { return Number(b.post_timestamp || 0) - Number(a.post_timestamp || 0); });

    var picked = [];
    var used = {};
    if (count >= 6) {
      for (var c = 0; c < cats.length; c++) {
        for (var i = 0; i < live.length; i++) {
          if (live[i].category === cats[c] && !used[live[i].id]) {
            picked.push(live[i]);
            used[live[i].id] = 1;
            break;
          }
        }
      }
    }
    for (var k = 0; k < live.length && picked.length < count + 6; k++) {
      if (!used[live[k].id]) {
        picked.push(live[k]);
        used[live[k].id] = 1;
      }
    }

    return dedupePool(picked).slice(0, count).map(function (p, idx) {
      return {
        rank: idx + 1,
        id: String(p.id),
        title: cleanTitleDisplay(p.title),
        dept: String(p.dept || ""),
        category: String(p.category || ""),
        lastDate: String(p.lastDate || p.last_date_iso || ""),
        total_vacancy: String(p.total_vacancy || ""),
        link: String(p.link || "")
      };
    });
  }

  function saveInstantCache(pool, count) {
    try {
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({
        ts: Date.now(),
        count: count,
        pool: pool.slice(0, 12)
      }));
    } catch (_e) {}
  }

  function loadInstantCache() {
    try {
      var raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pool) || !parsed.pool.length) return null;
      if (Date.now() - Number(parsed.ts || 0) > 6 * 3600 * 1000) return null;
      return parsed;
    } catch (_e) {
      return null;
    }
  }

  function renderBoxes(boxes, boxCount, forceRepaint) {
    var grid = findTrendingGrid();
    if (!grid || !boxes || !boxes.length) return;

    var cleanPool = dedupePool(boxes);
    var finalList = cleanPool.slice(0, boxCount);
    if (!finalList.length) return;

    LAST_RENDERED_BOXES = cleanPool;
    LAST_BOX_COUNT = boxCount;

    var cols = (finalList.length <= 2) ? finalList.length : Math.ceil(finalList.length / 2);
    var sig = cols + "|" + finalList.length + "|" + finalList.map(function (b) { return b.id; }).join(",");

    var hasOnlyOurCards = grid.children.length === finalList.length && grid.querySelectorAll(".snb-tb-card").length === finalList.length;
    if (!forceRepaint && grid.classList.contains("snb-tb-managed") && sig === LAST_RENDER_SIG && hasOnlyOurCards) {
      return;
    }

    LAST_RENDER_SIG = sig;
    IS_REPAINTING = true;
    try {
      // Capture any native opener from existing nodes before replacing
      captureNativeOpenerFromDom(grid);
      injectCss();
      grid.classList.add("snb-tb-managed");
      grid.style.setProperty("--snb-tb-cols", String(cols));
      grid.setAttribute("data-tb-cols", String(cols));
      grid.setAttribute("data-box-count", String(finalList.length));

      var frag = document.createDocumentFragment();
      for (var i = 0; i < finalList.length; i++) {
        (function (item, idx) {
          var th = PASTEL_THEMES[idx % PASTEL_THEMES.length];
          var card = document.createElement("a");
          card.className = "snb-tb-card";
          card.href = "javascript:void(0)";
          card.style.background = th.bg;
          card.style.color = th.text;
          card.style.setProperty("--snb-base-border", th.border);
          card.style.setProperty("--snb-bright-border", th.bright);
          card.style.setProperty("--snb-blink-ring", th.ring);
          card.style.setProperty("--snb-blink-glow", th.glow);
          card.setAttribute("data-post-id", item.id || "");
          card.setAttribute("data-rank", String(idx + 1));

          card.innerHTML = '<div class="snb-tb-title">' + esc(cleanTitleDisplay(item.title)) + "</div>";

          card.addEventListener("click", function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            openLivePostOnPortal(item);
          });
          frag.appendChild(card);
        })(finalList[i], i);
      }

      grid.innerHTML = "";
      grid.appendChild(frag);
    } finally {
      IS_REPAINTING = false;
    }
  }

  function syncTrendingBoxes() {
    var bust = "?t=" + Math.floor(Date.now() / 120000);
    Promise.all([
      fetch("./snb_trending_boxes_config.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; }),
      fetch("./snb_trending_boxes_live.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
    ]).then(function (pair) {
      CACHED_CFG_DOC = pair[0];
      CACHED_LIVE_DOC = pair[1];
      var targetCount = resolveBoxCount(CACHED_CFG_DOC, CACHED_LIVE_DOC);

      var pool = [];
      if (CACHED_LIVE_DOC && Array.isArray(CACHED_LIVE_DOC.ranked_pool_12) && CACHED_LIVE_DOC.ranked_pool_12.length) {
        pool = CACHED_LIVE_DOC.ranked_pool_12;
      } else if (CACHED_LIVE_DOC && Array.isArray(CACHED_LIVE_DOC.boxes) && CACHED_LIVE_DOC.boxes.length) {
        pool = CACHED_LIVE_DOC.boxes;
      }

      if (pool.length >= 1) {
        saveInstantCache(pool, targetCount);
        renderBoxes(pool, targetCount, false);
        return;
      }

      fetch("./jobs_database.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (db) {
          var fb = buildFallbackFromJobsDb(db, targetCount);
          if (fb.length) {
            saveInstantCache(fb, targetCount);
            renderBoxes(fb, targetCount, false);
          }
        })
        .catch(function () {});
    });
  }

  function attachZeroFlickerObserver() {
    var grid = findTrendingGrid();
    if (!grid || !window.MutationObserver) return;
    if (grid.getAttribute("data-snb-mo-bound") === "1") return;
    grid.setAttribute("data-snb-mo-bound", "1");

    var mo = new MutationObserver(function () {
      if (IS_REPAINTING) return;
      captureNativeOpenerFromDom(grid);
      var targetCount = resolveBoxCount(CACHED_CFG_DOC, CACHED_LIVE_DOC);
      var ourCards = grid.querySelectorAll(".snb-tb-card").length;
      var hasForeign = grid.children.length !== ourCards;
      if (hasForeign || ourCards !== targetCount || !grid.classList.contains("snb-tb-managed")) {
        if (LAST_RENDERED_BOXES && LAST_RENDERED_BOXES.length) {
          /* SYNCHRONOUS 0ms RESTORE — ZERO 1-2 BOX FLICKER! */
          renderBoxes(LAST_RENDERED_BOXES, targetCount, true);
        } else {
          syncTrendingBoxes();
        }
      }
    });
    mo.observe(grid, { childList: true });
  }

  function init() {
    injectCss();
    // 1. Instant 0ms paint from localStorage cache so 1-2 old boxes NEVER flash
    var cached = loadInstantCache();
    if (cached && cached.pool && cached.pool.length) {
      renderBoxes(cached.pool, resolveBoxCount(null, { box_count: cached.count }), true);
    }
    attachZeroFlickerObserver();
    // 2. Fresh background sync from GitHub live JSON
    syncTrendingBoxes();
    // 3. Re-check observer after portal finishes initial column render
    window.setTimeout(function () {
      captureNativeOpenerFromDom(document);
      attachZeroFlickerObserver();
    }, 1200);
    window.setInterval(syncTrendingBoxes, 600000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
