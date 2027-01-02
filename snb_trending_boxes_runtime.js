/* ============================================================================
 * Sarkari Naukar Banega — Live Trending Form Boxes Runtime Controller (v1.1)
 * File: snb_trending_boxes_runtime.js
 * - Matches exact Official Teal pastel-fill + crisp colored-border card design
 * - Always renders 6 live trending boxes by default (or Admin 2 / 4 / 6 / 8 / 10)
 * - Reads 3-hour GitHub Multi-AI feed: snb_trending_boxes_live.json
 * - Instant fallback to live jobs_database.json before first GitHub Action run
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_TRENDING_BOXES_RUNTIME_V11__) return;
  window.__SNB_TRENDING_BOXES_RUNTIME_V11__ = true;

  var DEFAULT_BOX_COUNT = 6;
  var STYLE_ID = "snbTrendingBoxesControllerCssV11";
  var LAST_RENDER_SIG = "";
  var CACHED_LIVE_DOC = null;
  var CACHED_CFG_DOC = null;

  /* Exact Official Teal pastel card themes matching your live portal screenshot */
  var PASTEL_THEMES = [
    { bg: "#e8f9ec", border: "#65b741", text: "#0f5132", tagBg: "#65b741", tagText: "#ffffff" }, // Fresh Green
    { bg: "#e8f4ff", border: "#e2b824", text: "#0c4a6e", tagBg: "#e2b824", tagText: "#1e293b" }, // Sky Blue + Gold
    { bg: "#fff3e6", border: "#f97316", text: "#9a3412", tagBg: "#f97316", tagText: "#ffffff" }, // Warm Orange
    { bg: "#f3ecff", border: "#8b5cf6", text: "#4c1d95", tagBg: "#8b5cf6", tagText: "#ffffff" }, // Soft Violet
    { bg: "#ffeef3", border: "#e11d48", text: "#881337", tagBg: "#e11d48", tagText: "#ffffff" }, // Rose Red
    { bg: "#e6fbf8", border: "#0f766e", text: "#115e59", tagBg: "#0f766e", tagText: "#ffffff" }, // Official Teal
    { bg: "#fefce8", border: "#ca8a04", text: "#713f12", tagBg: "#ca8a04", tagText: "#ffffff" }, // Amber
    { bg: "#eef2ff", border: "#4f46e5", text: "#312e81", tagBg: "#4f46e5", tagText: "#ffffff" }, // Indigo
    { bg: "#ecfdf5", border: "#059669", text: "#065f46", tagBg: "#059669", tagText: "#ffffff" }, // Emerald
    { bg: "#fdf2f8", border: "#db2777", text: "#831843", tagBg: "#db2777", tagText: "#ffffff" }  // Pink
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
      ".snb-tb-managed {",
      "  display: grid !important;",
      "  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;",
      "  gap: 8px !important;",
      "  width: 100% !important;",
      "  box-sizing: border-box !important;",
      "}",
      "@media (max-width: 720px) {",
      "  .snb-tb-managed {",
      "    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;",
      "    gap: 7px !important;",
      "  }",
      "}",
      ".snb-tb-card {",
      "  display: flex !important; flex-direction: column !important; justify-content: center !important;",
      "  align-items: center !important; text-align: center !important;",
      "  min-height: 62px; padding: 7px 8px; border-radius: 10px;",
      "  border: 2.2px solid #65b741; background: #e8f9ec; color: #0f5132;",
      "  text-decoration: none !important; cursor: pointer; box-sizing: border-box;",
      "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);",
      "  transition: transform 0.14s ease, box-shadow 0.14s ease;",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
      "  overflow: hidden;",
      "}",
      ".snb-tb-card:active { transform: scale(0.97); }",
      ".snb-tb-title {",
      "  font-size: 12.2px; font-weight: 800; line-height: 1.25;",
      "  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;",
      "  overflow: hidden; word-break: break-word;",
      "}",
      ".snb-tb-sub {",
      "  margin-top: 4px; display: inline-flex; align-items: center; gap: 4px;",
      "  font-size: 9.2px; font-weight: 800; letter-spacing: 0.03em;",
      "  padding: 1.5px 6px; border-radius: 999px; max-width: 100%;",
      "  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;",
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
    var labels = {
      latest_jobs: "Latest Jobs", results: "Results", admit_cards: "Admit Cards",
      answer_keys: "Answer Keys", syllabus: "Syllabus", admissions: "Admissions"
    };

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
    for (var k = 0; k < live.length && picked.length < count; k++) {
      if (!used[live[k].id]) {
        picked.push(live[k]);
        used[live[k].id] = 1;
      }
    }

    return picked.slice(0, count).map(function (p, idx) {
      var cat = p.category || "latest_jobs";
      return {
        rank: idx + 1,
        id: String(p.id),
        title: String(p.title),
        category: cat,
        category_label: labels[cat] || "Latest Jobs",
        badge: p.isTodayLastDate ? "Last Date Today" : (p.isClosingNear7Days ? "Closing Soon" : (labels[cat] || "Live")),
        lastDate: String(p.lastDate || p.last_date_iso || ""),
        link: String(p.link || "")
      };
    });
  }

  function renderBoxes(boxes, boxCount) {
    var grid = findTrendingGrid();
    if (!grid || !boxes || !boxes.length) return;

    var finalList = boxes.slice(0, boxCount);
    var sig = boxCount + "|" + finalList.map(function (b) { return b.id; }).join(",");
    if (grid.classList.contains("snb-tb-managed") && sig === LAST_RENDER_SIG && grid.children.length === finalList.length) {
      return;
    }
    LAST_RENDER_SIG = sig;

    injectCss();
    grid.classList.add("snb-tb-managed");
    grid.setAttribute("data-box-count", String(finalList.length));
    grid.innerHTML = "";

    for (var i = 0; i < finalList.length; i++) {
      (function (item, idx) {
        var th = PASTEL_THEMES[idx % PASTEL_THEMES.length];
        var card = document.createElement("a");
        card.className = "snb-tb-card";
        card.href = "#post=" + encodeURIComponent(item.id || "");
        card.style.background = th.bg;
        card.style.borderColor = th.border;
        card.style.color = th.text;
        card.setAttribute("data-post-id", item.id || "");
        card.setAttribute("data-rank", String(idx + 1));

        var pillText = item.category_label || item.badge || "LIVE";
        if (item.badge && /last date|closing/i.test(item.badge)) pillText = item.badge;

        card.innerHTML =
          '<div class="snb-tb-title">' + esc(item.title) + '</div>' +
          '<span class="snb-tb-sub" style="background:' + th.tagBg + ';color:' + th.tagText + ';">' + esc(pillText) + '</span>';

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
