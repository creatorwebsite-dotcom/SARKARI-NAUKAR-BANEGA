/* ============================================================================
 * Sarkari Naukar Banega — Live Trending Form Boxes Runtime Controller (v3.1)
 * File: snb_trending_boxes_runtime.js
 * Fixes in v3.1:
 *  1. REMOVED custom summary popup modal completely — clicking ANY Trending Form box
 *     now triggers the EXACT SAME native full-post view as clicking a post inside the
 *     6 categories below (instant 0ms open, zero extra popup on top!).
 *  2. Smart 3-Stage Native Opener:
 *     - Stage 1: Exact ID / onclick / title match click on the real live post inside
 *       any of the 6 category columns (instant 100% native behavior).
 *     - Stage 2: Auto-captures the exact native onclick/global handler from existing
 *       category items & original trending boxes and invokes it with post ID / object.
 *     - Stage 3: Matches existing category link URL pattern (?id= / ?post= / #hash) if needed.
 *  3. Keeps ALL verified fixes:
 *     - Zero 1-2 box flicker (0ms localStorage instant paint + synchronous restore + CSS shield)
 *     - Exact compact box size (34px mobile, 38px desktop)
 *     - Post Name ONLY (zero category pill/badge)
 *     - Own-color border highlight blink (zero yellow shifting)
 *     - Strictly 2 horizontal lines for ANY box count (4->2x2, 6->3x2, 8->4x2, 10->5x2)
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_TRENDING_BOXES_RUNTIME_V31__) return;
  window.__SNB_TRENDING_BOXES_RUNTIME_V31__ = true;

  var DEFAULT_BOX_COUNT = 6;
  var STYLE_ID = "snbTrendingBoxesControllerCssV31";
  var CACHE_KEY = "snb_tb_instant_cache_v31";
  var LAST_RENDER_SIG = "";
  var LAST_RENDERED_BOXES = null;
  var CACHED_LIVE_DOC = null;
  var CACHED_CFG_DOC = null;
  var CACHED_DB_ARRAY = null;
  var CAPTURED_NATIVE_FN = null;
  var CAPTURED_NATIVE_ARG_TYPE = "id"; // "id" | "obj"
  var CAPTURED_HREF_TEMPLATE = null;   // e.g. "?post=__ID__" or "post.html?id=__ID__"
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
    var oldIds = [
      "snbTrendingBoxesControllerCssV20",
      "snbTrendingBoxesControllerCssV21",
      "snbTrendingBoxesControllerCssV22",
      "snbTrendingBoxesControllerCssV30",
      "snbTrendingPostDetailModalV30"
    ];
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
      "}"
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
     100% NATIVE-ONLY INSTANT POST OPENER (EXACT SAME AS 6 CATEGORIES BELOW)
     Zero custom popup modal! Always opens the real website post view directly.
     ========================================================================== */
  function captureNativeOpenerFromDom(root) {
    try {
      var scope = root || document;
      if (!CAPTURED_NATIVE_FN) {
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
            CAPTURED_NATIVE_ARG_TYPE =
              /\(\s*(?:job|post|item|obj|data)\b/i.test(src) && !/\(\s*(?:id|jobId|postId)\b/i.test(src)
                ? "obj"
                : "id";
            break;
          }
        }
      }
      if (!CAPTURED_HREF_TEMPLATE) {
        var links = scope.querySelectorAll("li a[href], .job-link[href], a[data-id][href], a[data-post-id][href]");
        for (var j = 0; j < links.length; j++) {
          var a = links[j];
          if (a.closest && a.closest(".snb-tb-managed")) continue;
          var href = a.getAttribute("href") || "";
          var aid = a.getAttribute("data-id") || a.getAttribute("data-post-id") || "";
          if (aid && href && href.indexOf(aid) !== -1 && href !== "#" && href.indexOf("javascript:") !== 0) {
            CAPTURED_HREF_TEMPLATE = href.split(aid).join("__SNB_ID__");
            break;
          }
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
      if (el.closest && el.closest(".snb-tb-managed")) continue;
      // Ignore breaking news marquee/ticker links so we match real category column items
      if (el.closest && el.closest("marquee, .breaking-news, .ticker, #breakingNews")) continue;

      var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (!txt || txt.length < 6 || txt.length > 260) continue;

      var attrId = el.getAttribute("data-id") || el.getAttribute("data-job-id") || el.getAttribute("data-post-id") || "";
      var oc = el.getAttribute("onclick") || "";
      var href = el.getAttribute("href") || "";
      if (pid && (attrId === pid || (oc && oc.indexOf(pid) !== -1) || (href && href.indexOf(pid) !== -1))) {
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
      "openDossier", "openJobDossier", "openNoticeModal", "openDetails", "showDetails"
    ];

    try {
      var ks = Object.keys(window);
      for (var w = 0; w < ks.length; w++) {
        var k = ks[w];
        if (/^(open|show|view)(job|post|detail|dossier|notice)/i.test(k) && typeof window[k] === "function") {
          if (preferred.indexOf(k) === -1) preferred.push(k);
        }
      }
    } catch (_e) {}

    for (var i = 0; i < preferred.length; i++) {
      var fnName = preferred[i];
      if (!fnName || typeof window[fnName] !== "function") continue;
      var fn = window[fnName];
      var fnSrc = "";
      try { fnSrc = Function.prototype.toString.call(fn); } catch (_e) {}
      var wantsObj =
        /\(\s*(?:job|post|item|obj|data)\b/i.test(fnSrc) && !/\(\s*(?:id|jobId|postId)\b/i.test(fnSrc);

      try {
        if (wantsObj && fullObj) {
          fn(fullObj);
          return true;
        }
        if (pid) {
          fn(pid);
          return true;
        }
        if (fullObj) {
          fn(fullObj);
          return true;
        }
      } catch (_e) {}
    }
    return false;
  }

  function openLivePostOnPortal(box) {
    var pid = String(box.id || "");
    var title = String(box.title || "");

    /* Stage 1: Instant click on the exact live item inside the 6 categories below.
       When found, stop immediately — opens the EXACT native full post with ZERO extra popup! */
    if (tryClickMatchingColumnItem(pid, title)) {
      return;
    }

    /* Stage 2: If post is not currently visible in the top column items (e.g. beyond View More),
       invoke the website's own native opener function directly. */
    var fullObj = findFullPostObjectInMemory(pid, title);
    if (tryGlobalPortalOpener(pid, title, fullObj)) {
      return;
    }

    /* Stage 3: Load jobs_database.json if fullObj wasn't in memory yet, then invoke native opener or exact portal URL */
    if (!CACHED_DB_ARRAY) {
      fetch("./jobs_database.json?t=" + Math.floor(Date.now() / 120000), { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (db) {
          CACHED_DB_ARRAY = Array.isArray(db) ? db : (db && (db.jobs || db.posts || db.items)) || [];
          var obj2 = findFullPostObjectInMemory(pid, title);
          if (tryGlobalPortalOpener(pid, title, obj2)) return;
          navigateNativeUrlFallback(pid, box.link);
        })
        .catch(function () {
          navigateNativeUrlFallback(pid, box.link);
        });
      return;
    }

    navigateNativeUrlFallback(pid, box.link);
  }

  function navigateNativeUrlFallback(pid, directLink) {
    if (pid && CAPTURED_HREF_TEMPLATE) {
      window.location.href = CAPTURED_HREF_TEMPLATE.split("__SNB_ID__").join(encodeURIComponent(pid));
      return;
    }
    if (pid) {
      var u = new URL(window.location.href);
      u.searchParams.set("post", pid);
      window.location.href = u.toString();
      return;
    }
    if (directLink && /^https?:\/\//i.test(directLink)) {
      window.open(directLink, "_blank", "noopener,noreferrer");
    }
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
      var raw = window.localStorage.getItem(CACHE_KEY) || window.localStorage.getItem("snb_tb_instant_cache_v30");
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

    var cols = (finalList.length <= 2) ? finalList.length : Math.ceil(finalList.length / 2);
    var sig = cols + "|" + finalList.length + "|" + finalList.map(function (b) { return b.id; }).join(",");

    var hasOnlyOurCards = grid.children.length === finalList.length && grid.querySelectorAll(".snb-tb-card").length === finalList.length;
    if (!forceRepaint && grid.classList.contains("snb-tb-managed") && sig === LAST_RENDER_SIG && hasOnlyOurCards) {
      return;
    }

    LAST_RENDER_SIG = sig;
    IS_REPAINTING = true;
    try {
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
    var cached = loadInstantCache();
    if (cached && cached.pool && cached.pool.length) {
      renderBoxes(cached.pool, resolveBoxCount(null, { box_count: cached.count }), true);
    }
    attachZeroFlickerObserver();
    syncTrendingBoxes();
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
