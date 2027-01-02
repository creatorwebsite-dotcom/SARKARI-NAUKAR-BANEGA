/* ============================================================================
 * Sarkari Naukar Banega — Live Trending Form Boxes Runtime Controller (v2.2)
 * File: snb_trending_boxes_runtime.js
 * - Exact original compact box height & proportions (34px mobile, 38px desktop)
 * - Clean border highlight blink on every box in its OWN border color
 * - ZERO yellow shifting highlight / box-to-box spotlight jump
 * - Post Name ONLY inside each box (ZERO category pills/badges)
 * - Strictly 2 horizontal lines for ANY box count (4->2x2, 6->3x2, 8->4x2, 10->5x2)
 * - Reads 3-hour Multi-AI live output: snb_trending_boxes_live.json
 * - Admin dynamic count sync: snb_trending_boxes_config.json (default: 6)
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_TRENDING_BOXES_RUNTIME_V22__) return;
  window.__SNB_TRENDING_BOXES_RUNTIME_V22__ = true;

  var DEFAULT_BOX_COUNT = 6;
  var STYLE_ID = "snbTrendingBoxesControllerCssV22";
  var LAST_RENDER_SIG = "";
  var CACHED_LIVE_DOC = null;
  var CACHED_CFG_DOC = null;

  /* Exact original pastel fills + own-color border highlight blink palette (NO shifting yellow) */
  var PASTEL_THEMES = [
    { bg: "#dcfce7", border: "#449956", bright: "#16a34a", ring: "rgba(34, 197, 94, 0.38)",  glow: "rgba(34, 197, 94, 0.45)",  text: "#0f5132" }, // 1. Mint Green
    { bg: "#e1f1fe", border: "#2179a7", bright: "#0284c7", ring: "rgba(14, 165, 233, 0.38)", glow: "rgba(14, 165, 233, 0.45)", text: "#0c4a6e" }, // 2. Sky Blue
    { bg: "#fff8c1", border: "#277c9b", bright: "#0d9488", ring: "rgba(20, 184, 166, 0.38)", glow: "rgba(20, 184, 166, 0.45)", text: "#713f12" }, // 3. Cream Teal
    { bg: "#fce6f2", border: "#be185d", bright: "#ec4899", ring: "rgba(236, 72, 153, 0.36)", glow: "rgba(236, 72, 153, 0.44)", text: "#831843" }, // 4. Rose Pink
    { bg: "#f8e4fd", border: "#7e22ce", bright: "#a855f7", ring: "rgba(168, 85, 247, 0.36)", glow: "rgba(168, 85, 247, 0.44)", text: "#4c1d95" }, // 5. Lavender
    { bg: "#ffeed4", border: "#c2410c", bright: "#f97316", ring: "rgba(249, 115, 22, 0.36)", glow: "rgba(249, 115, 22, 0.44)", text: "#9a3412" }, // 6. Soft Peach
    { bg: "#e6fbf8", border: "#0f766e", bright: "#14b8a6", ring: "rgba(20, 184, 166, 0.36)", glow: "rgba(20, 184, 166, 0.44)", text: "#115e59" }, // 7. Official Teal
    { bg: "#eef2ff", border: "#3b5bdb", bright: "#6366f1", ring: "rgba(99, 102, 241, 0.36)", glow: "rgba(99, 102, 241, 0.44)", text: "#312e81" }, // 8. Soft Indigo
    { bg: "#ecfdf5", border: "#059669", bright: "#10b981", ring: "rgba(16, 185, 129, 0.36)", glow: "rgba(16, 185, 129, 0.44)", text: "#065f46" }, // 9. Soft Emerald
    { bg: "#fef2f2", border: "#be123c", bright: "#f43f5e", ring: "rgba(244, 63, 94, 0.36)",  glow: "rgba(244, 63, 94, 0.44)",  text: "#881337" }  // 10. Soft Coral
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectCss() {
    var oldIds = ["snbTrendingBoxesControllerCssV20", "snbTrendingBoxesControllerCssV21"];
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
      "}",
      ".snb-tb-card:active { transform: scale(0.97) !important; }",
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
      "}",
      /* Compact scaling for 8 boxes (4x2) and 10 boxes (5x2) */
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

  function coreTitleKey(title) {
    return String(title || "")
      .toLowerCase()
      .replace(/^\d+\s*days?\s*left\s*/i, "")
      .replace(/\b202[4-9]\b/g, "")
      .replace(/\([^)]*\)/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 5)
      .join(" ");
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

  function openLivePostOnPortal(box) {
    var pid = String(box.id || "");
    var title = String(box.title || "");

    var fnNames = ["openJobDetail", "openJobModal", "openPostModal", "showJobDetail", "viewJobDetail", "openPostById"];
    for (var i = 0; i < fnNames.length; i++) {
      if (typeof window[fnNames[i]] === "function") {
        try { window[fnNames[i]](pid); return; } catch (_e) {}
      }
    }

    var links = document.querySelectorAll("a[data-id], a[data-post-id], li a, .job-link");
    var normTarget = title.toLowerCase().replace(/\s+/g, " ").trim();
    for (var j = 0; j < links.length; j++) {
      var a = links[j];
      if (a.closest && a.closest(".snb-tb-managed")) continue;
      var aid = a.getAttribute("data-id") || a.getAttribute("data-post-id") || "";
      var atxt = String(a.textContent || "").toLowerCase().replace(/\s+/g, " ").trim();
      if ((pid && aid === pid) || (normTarget && atxt.indexOf(normTarget) !== -1)) {
        a.click();
        return;
      }
    }

    if (pid) {
      var u = new URL(window.location.href);
      u.searchParams.set("post", pid);
      window.location.href = u.toString();
    } else if (box.link) {
      window.open(box.link, "_blank", "noopener,noreferrer");
    }
  }

  function buildFallbackFromJobsDb(dbData, count) {
    var arr = Array.isArray(dbData) ? dbData : (dbData && (dbData.jobs || dbData.posts || dbData.items)) || [];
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
    for (var k = 0; k < live.length && picked.length < count + 4; k++) {
      if (!used[live[k].id]) {
        picked.push(live[k]);
        used[live[k].id] = 1;
      }
    }

    return dedupePool(picked).slice(0, count).map(function (p, idx) {
      return {
        rank: idx + 1,
        id: String(p.id),
        title: String(p.title),
        link: String(p.link || "")
      };
    });
  }

  function renderBoxes(boxes, boxCount) {
    var grid = findTrendingGrid();
    if (!grid || !boxes || !boxes.length) return;

    var cleanPool = dedupePool(boxes);
    var finalList = cleanPool.slice(0, boxCount);
    if (!finalList.length) return;

    /* STRICT 2-ROW FORMULA:
       2 boxes -> 2 cols (1,2)
       4 boxes -> 2 cols (1,2 / 3,4)
       6 boxes -> 3 cols (1,2,3 / 4,5,6)
       8 boxes -> 4 cols (1,2,3,4 / 5,6,7,8)
      10 boxes -> 5 cols (1,2,3,4,5 / 6,7,8,9,10) */
    var cols = (finalList.length <= 2) ? finalList.length : Math.ceil(finalList.length / 2);

    var sig = cols + "|" + finalList.length + "|" + finalList.map(function (b) { return b.id; }).join(",");
    if (grid.classList.contains("snb-tb-managed") && sig === LAST_RENDER_SIG && grid.children.length === finalList.length) {
      return;
    }
    LAST_RENDER_SIG = sig;

    injectCss();
    grid.classList.add("snb-tb-managed");
    grid.style.setProperty("--snb-tb-cols", String(cols));
    grid.setAttribute("data-tb-cols", String(cols));
    grid.setAttribute("data-box-count", String(finalList.length));
    grid.innerHTML = "";

    for (var i = 0; i < finalList.length; i++) {
      (function (item, idx) {
        var th = PASTEL_THEMES[idx % PASTEL_THEMES.length];
        var card = document.createElement("a");
        card.className = "snb-tb-card";
        card.href = "#post=" + encodeURIComponent(item.id || "");
        card.style.background = th.bg;
        card.style.color = th.text;
        card.style.setProperty("--snb-base-border", th.border);
        card.style.setProperty("--snb-bright-border", th.bright);
        card.style.setProperty("--snb-blink-ring", th.ring);
        card.style.setProperty("--snb-blink-glow", th.glow);
        card.setAttribute("data-post-id", item.id || "");
        card.setAttribute("data-rank", String(idx + 1));

        /* Post Name ONLY — own-color border highlight blink, zero shifting yellow */
        card.innerHTML = '<div class="snb-tb-title">' + esc(item.title) + "</div>";

        card.addEventListener("click", function (ev) {
          ev.preventDefault();
          openLivePostOnPortal(item);
        });
        grid.appendChild(card);
      })(finalList[i], i);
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
        renderBoxes(pool, targetCount);
        return;
      }

      fetch("./jobs_database.json" + bust, { cache: "no-store" })
        .then(function (r) { return r.ok ? r.json() : []; })
        .then(function (db) {
          renderBoxes(buildFallbackFromJobsDb(db, targetCount), targetCount);
        })
        .catch(function () {});
    });
  }

  function init() {
    syncTrendingBoxes();
    var grid = findTrendingGrid();
    if (grid && window.MutationObserver) {
      var mo = new MutationObserver(function () {
        var targetCount = resolveBoxCount(CACHED_CFG_DOC, CACHED_LIVE_DOC);
        if (grid.children.length !== targetCount || !grid.classList.contains("snb-tb-managed")) {
          LAST_RENDER_SIG = "";
          syncTrendingBoxes();
        }
      });
      mo.observe(grid, { childList: true });
    }
    window.setInterval(syncTrendingBoxes, 600000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
