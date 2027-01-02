/* ============================================================================
 * Sarkari Naukar Banega — Live Trending Form Boxes Runtime Controller (v2.0)
 * File: snb_trending_boxes_runtime.js
 * - Exact original compact Trending Form box size (Official Teal pastel look)
 * - Post Name ONLY inside each box (ZERO category tag/pill/badge)
 * - Original Gold-Border Blink + Sequential Highlight Algorithm
 * - Strictly 2 horizontal lines for ANY box count (4->2x2, 6->3x2, 8->4x2, 10->5x2)
 * - Reads 3-hour Multi-AI live output: snb_trending_boxes_live.json
 * - Admin dynamic count sync: snb_trending_boxes_config.json (default: 6)
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_TRENDING_BOXES_RUNTIME_V20__) return;
  window.__SNB_TRENDING_BOXES_RUNTIME_V20__ = true;

  var DEFAULT_BOX_COUNT = 6;
  var STYLE_ID = "snbTrendingBoxesControllerCssV20";
  var LAST_RENDER_SIG = "";
  var CACHED_LIVE_DOC = null;
  var CACHED_CFG_DOC = null;
  var HIGHLIGHT_TIMER = null;
  var HIGHLIGHT_STEP = 0;

  /* Exact original soft pastel fills + matching borders */
  var PASTEL_THEMES = [
    { bg: "#e8f9ec", border: "#65b741", text: "#0f5132" }, // 1. Soft Green
    { bg: "#e8f4ff", border: "#38bdf8", text: "#0c4a6e" }, // 2. Soft Sky Blue
    { bg: "#fff3e6", border: "#f59e0b", text: "#9a3412" }, // 3. Soft Peach
    { bg: "#f3ecff", border: "#8b5cf6", text: "#4c1d95" }, // 4. Soft Lavender
    { bg: "#ffeef3", border: "#e11d48", text: "#881337" }, // 5. Soft Rose
    { bg: "#e6fbf8", border: "#0f766e", text: "#115e59" }, // 6. Official Teal
    { bg: "#fefce8", border: "#ca8a04", text: "#713f12" }, // 7. Soft Amber
    { bg: "#eef2ff", border: "#4f46e5", text: "#312e81" }, // 8. Soft Indigo
    { bg: "#ecfdf5", border: "#059669", text: "#065f46" }, // 9. Soft Emerald
    { bg: "#fdf2f8", border: "#db2777", text: "#831843" }  // 10. Soft Pink
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "@keyframes snbGoldBorderBlink {",
      "  0%, 100% {",
      "    border-color: var(--snb-base-border, #65b741);",
      "    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);",
      "  }",
      "  50% {",
      "    border-color: #eab308;",
      "    box-shadow: 0 0 0 1.5px rgba(234, 179, 8, 0.38), 0 0 9px rgba(234, 179, 8, 0.55);",
      "  }",
      "}",
      "@keyframes snbGoldSpotlightPulse {",
      "  0%, 100% {",
      "    border-color: #eab308;",
      "    box-shadow: 0 0 0 1.5px rgba(234, 179, 8, 0.42), 0 0 11px rgba(234, 179, 8, 0.65);",
      "  }",
      "  50% {",
      "    border-color: #facc15;",
      "    box-shadow: 0 0 0 2.5px rgba(250, 204, 21, 0.55), 0 0 14px rgba(234, 179, 8, 0.80);",
      "  }",
      "}",
      ".snb-tb-managed {",
      "  display: grid !important;",
      "  grid-template-columns: repeat(var(--snb-tb-cols, 3), minmax(0, 1fr)) !important;",
      "  gap: 6px !important;",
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
      "  min-height: 40px !important;",
      "  height: 42px !important;",
      "  padding: 4px 5px !important;",
      "  border-radius: 7px !important;",
      "  border: 2px solid var(--snb-base-border, #65b741) !important;",
      "  text-decoration: none !important;",
      "  cursor: pointer !important;",
      "  box-sizing: border-box !important;",
      "  overflow: hidden !important;",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;",
      "  transition: transform 0.14s ease, border-color 0.25s ease, box-shadow 0.25s ease !important;",
      "  animation: snbGoldBorderBlink 3.2s ease-in-out infinite !important;",
      "}",
      ".snb-tb-card.snb-tb-highlight {",
      "  border-color: #eab308 !important;",
      "  animation: snbGoldSpotlightPulse 1.3s ease-in-out infinite !important;",
      "  z-index: 1 !important;",
      "}",
      ".snb-tb-card:active { transform: scale(0.97) !important; }",
      ".snb-tb-title {",
      "  font-size: 10.4px !important;",
      "  font-weight: 800 !important;",
      "  line-height: 1.22 !important;",
      "  margin: 0 !important;",
      "  padding: 0 !important;",
      "  display: -webkit-box !important;",
      "  -webkit-line-clamp: 2 !important;",
      "  -webkit-box-orient: vertical !important;",
      "  overflow: hidden !important;",
      "  text-overflow: ellipsis !important;",
      "  word-break: break-word !important;",
      "}",
      /* Clean compact scaling when Admin selects 8 boxes (4x2) or 10 boxes (5x2) */
      ".snb-tb-managed[data-tb-cols='4'] { gap: 5px !important; }",
      ".snb-tb-managed[data-tb-cols='4'] .snb-tb-card { height: 40px !important; min-height: 38px !important; padding: 3px 4px !important; }",
      ".snb-tb-managed[data-tb-cols='4'] .snb-tb-title { font-size: 9.2px !important; line-height: 1.18 !important; }",
      ".snb-tb-managed[data-tb-cols='5'] { gap: 4px !important; }",
      ".snb-tb-managed[data-tb-cols='5'] .snb-tb-card { height: 38px !important; min-height: 36px !important; padding: 3px 3px !important; border-radius: 6px !important; }",
      ".snb-tb-managed[data-tb-cols='5'] .snb-tb-title { font-size: 8.3px !important; line-height: 1.15 !important; }",
      "@media (min-width: 768px) {",
      "  .snb-tb-card { height: 46px !important; min-height: 44px !important; padding: 5px 8px !important; }",
      "  .snb-tb-title { font-size: 12px !important; }",
      "  .snb-tb-managed[data-tb-cols='4'] .snb-tb-title { font-size: 11px !important; }",
      "  .snb-tb-managed[data-tb-cols='5'] .snb-tb-title { font-size: 10.2px !important; }",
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

  function startHighlightRotation(grid) {
    if (HIGHLIGHT_TIMER) {
      window.clearInterval(HIGHLIGHT_TIMER);
      HIGHLIGHT_TIMER = null;
    }
    function tick() {
      var cards = grid.querySelectorAll(".snb-tb-card");
      if (!cards.length) return;
      var activeIdx = HIGHLIGHT_STEP % cards.length;
      var secondaryIdx = (HIGHLIGHT_STEP + Math.ceil(cards.length / 2)) % cards.length;
      for (var i = 0; i < cards.length; i++) {
        if (i === activeIdx || (cards.length >= 4 && i === secondaryIdx)) {
          cards[i].classList.add("snb-tb-highlight");
        } else {
          cards[i].classList.remove("snb-tb-highlight");
        }
      }
      HIGHLIGHT_STEP++;
    }
    tick();
    HIGHLIGHT_TIMER = window.setInterval(tick, 1800);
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
        card.style.animationDelay = (idx * 0.45) + "s";
        card.setAttribute("data-post-id", item.id || "");
        card.setAttribute("data-rank", String(idx + 1));

        /* Post Name ONLY — ZERO category pill/badge inside the box */
        card.innerHTML = '<div class="snb-tb-title">' + esc(item.title) + "</div>";

        card.addEventListener("click", function (ev) {
          ev.preventDefault();
          openLivePostOnPortal(item);
        });
        grid.appendChild(card);
      })(finalList[i], i);
    }

    startHighlightRotation(grid);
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
