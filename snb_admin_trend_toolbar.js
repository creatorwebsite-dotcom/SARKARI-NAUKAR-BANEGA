/**
 * Sarkari Naukar Banega — Admin Panel Live 2-Hour Trending Search Radar Toolbar (v1.0)
 * Upload to GitHub repo root as: snb_admin_trend_toolbar.js
 * Add 1 line before </body> in your Admin Panel HTML (e.g. AdminPanel_GK.html or admin.html):
 *   <script src="./snb_admin_trend_toolbar.js" defer></script>
 * (Or include safely on index.html?admin=1 — it NEVER renders for normal public visitors!)
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_RADAR_LOADED__) return;
  window.__SNB_ADMIN_RADAR_LOADED__ = true;

  const RADAR_URL = "./admin_trending_radar.json";
  const PUBLISHED_STORE_KEY = "snb_admin_published_trends_v1";
  const BAR_ID = "snbAdminTrendBar";
  const DRAWER_ID = "snbAdminTrendDrawer";
  const STYLE_ID = "snbAdminTrendStyles";

  let RADAR_DATA = null;
  let ACTIVE_FILTER = "ALL";
  let SEARCH_TERM = "";

  function isAdminContext() {
    const path = (window.location.pathname || "").toLowerCase();
    const qs = (window.location.search || "").toLowerCase();
    const title = (document.title || "").toLowerCase();
    if (path.indexOf("admin") !== -1 || qs.indexOf("admin=1") !== -1 || title.indexOf("admin") !== -1) {
      return true;
    }
    if (document.querySelector("#adminPanel, .admin-panel, [data-snb-admin='true']")) {
      return true;
    }
    return false;
  }

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function getPublishedSet() {
    try {
      const raw = localStorage.getItem(PUBLISHED_STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (e) {
      return new Set();
    }
  }

  function togglePublished(id) {
    const s = getPublishedSet();
    if (s.has(id)) s.delete(id);
    else s.add(id);
    try {
      localStorage.setItem(PUBLISHED_STORE_KEY, JSON.stringify(Array.from(s).slice(-250)));
    } catch (e) {}
    renderDrawerBody();
  }

  function copyText(txt, btnEl, okLabel) {
    function done() {
      if (!btnEl) return;
      const old = btnEl.textContent;
      btnEl.textContent = okLabel || "✓ Copied";
      setTimeout(function () { btnEl.textContent = old; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(function () {
        fallbackCopy(txt); done();
      });
    } else {
      fallbackCopy(txt); done();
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

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${BAR_ID}, #${BAR_ID} *, #${DRAWER_ID}, #${DRAWER_ID} * { box-sizing: border-box; }
      #${BAR_ID} {
        position: sticky; top: 0; z-index: 99990;
        background: linear-gradient(135deg, #0F172A, #1E3A8A);
        color: #FFFFFF;
        padding: 10px 12px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        border-bottom: 2px solid #F59E0B;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.25);
      }
      #${BAR_ID} .snb-ab-left {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      }
      #${BAR_ID} .snb-ab-pill {
        background: rgba(250, 204, 21, 0.2); border: 1px solid #FACC15;
        color: #FEF08A; font-size: 11.5px; font-weight: 800;
        padding: 4px 9px; border-radius: 99px;
      }
      #${BAR_ID} .snb-ab-title { font-size: 13.5px; font-weight: 900; }
      #${BAR_ID} .snb-ab-sub { font-size: 11px; color: #CBD5E1; font-weight: 600; }
      #${BAR_ID} .snb-ab-actions { display: flex; align-items: center; gap: 7px; }
      #${BAR_ID} button {
        border: none; border-radius: 9px; padding: 8px 12px;
        font-size: 12px; font-weight: 800; cursor: pointer;
      }
      #${BAR_ID} .snb-ab-open { background: #FACC15; color: #0F172A; }
      #${BAR_ID} .snb-ab-ref { background: rgba(255,255,255,0.16); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.3); }

      #${DRAWER_ID} {
        position: fixed; inset: 0; z-index: 2147483640;
        background: rgba(15, 23, 42, 0.6);
        backdrop-filter: blur(4px);
        display: none; align-items: flex-end; justify-content: center;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${DRAWER_ID}.open { display: flex; }
      #${DRAWER_ID} .snb-ad-sheet {
        width: 100%; max-width: 780px; height: 88vh;
        background: #F1F5F9; border-radius: 18px 18px 0 0;
        display: flex; flex-direction: column; overflow: hidden;
        color: #0F172A;
      }
      #${DRAWER_ID} .snb-ad-head {
        background: linear-gradient(135deg, #0F172A, #1E3A8A);
        color: #FFFFFF; padding: 13px 14px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      #${DRAWER_ID} .snb-ad-close {
        width: 34px; height: 34px; border-radius: 50%; border: none;
        background: #EF4444; color: #FFFFFF; font-size: 16px; font-weight: 900; cursor: pointer;
      }
      #${DRAWER_ID} .snb-ad-controls {
        background: #FFFFFF; padding: 10px 12px; border-bottom: 1px solid #E2E8F0;
      }
      #${DRAWER_ID} .snb-ad-search {
        width: 100%; padding: 9px 11px; border: 1.5px solid #CBD5E1; border-radius: 10px;
        font-size: 13px; font-weight: 600; margin-bottom: 8px; outline: none;
      }
      #${DRAWER_ID} .snb-ad-tabs {
        display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px;
      }
      #${DRAWER_ID} .snb-ad-tab {
        flex-shrink: 0; border: 1.3px solid #CBD5E1; background: #F8FAFC; color: #334155;
        padding: 6px 10px; border-radius: 99px; font-size: 11.8px; font-weight: 800; cursor: pointer;
      }
      #${DRAWER_ID} .snb-ad-tab.active {
        background: #1E3A8A; color: #FFFFFF; border-color: #1E3A8A;
      }
      #${DRAWER_ID} .snb-ad-list {
        flex: 1; overflow-y: auto; padding: 12px;
      }
      #${DRAWER_ID} .snb-ad-item {
        background: #FFFFFF; border: 1.3px solid #E2E8F0; border-radius: 13px;
        padding: 12px; margin-bottom: 10px;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      #${DRAWER_ID} .snb-ad-item.published {
        background: #F0FDF4; border-color: #86EFAC; opacity: 0.84;
      }
      #${DRAWER_ID} .snb-ad-toprow {
        display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap;
        margin-bottom: 6px;
      }
      #${DRAWER_ID} .snb-ad-badge {
        font-size: 11px; font-weight: 800; padding: 3px 8px; border-radius: 99px;
        background: #EEF2FF; color: #3730A3;
      }
      #${DRAWER_ID} .snb-ad-heat {
        font-size: 11px; font-weight: 800; color: #B45309; background: #FEF3C7;
        padding: 3px 8px; border-radius: 99px;
      }
      #${DRAWER_ID} .snb-ad-name {
        font-size: 14px; font-weight: 900; color: #0F172A; line-height: 1.35; margin-bottom: 5px;
      }
      #${DRAWER_ID} .snb-ad-meta {
        font-size: 11.5px; color: #475569; font-weight: 600; margin-bottom: 8px;
      }
      #${DRAWER_ID} .snb-ad-kws {
        font-size: 11px; color: #1E3A8A; background: #EFF6FF; padding: 6px 8px;
        border-radius: 8px; margin-bottom: 9px; word-break: break-word;
      }
      #${DRAWER_ID} .snb-ad-btns {
        display: flex; flex-wrap: wrap; gap: 6px;
      }
      #${DRAWER_ID} .snb-ad-btn {
        border: 1.2px solid #CBD5E1; background: #F8FAFC; color: #0F172A;
        padding: 6px 10px; border-radius: 8px; font-size: 11.5px; font-weight: 800;
        cursor: pointer; text-decoration: none;
      }
      #${DRAWER_ID} .snb-ad-btn.pri { background: #1E3A8A; color: #FFFFFF; border-color: #1E3A8A; }
      #${DRAWER_ID} .snb-ad-btn.pub { background: #16A34A; color: #FFFFFF; border-color: #16A34A; }
    `;
    document.head.appendChild(style);
  }

  function renderDrawerBody() {
    const listEl = document.getElementById("snbAdminTrendList");
    const tabsEl = document.getElementById("snbAdminTrendTabs");
    const subEl = document.getElementById("snbAdminBarSub");
    const pillEl = document.getElementById("snbAdminBarPill");
    if (!RADAR_DATA) return;

    const items = Array.isArray(RADAR_DATA.items) ? RADAR_DATA.items : [];
    const hot2h = items.filter(function (x) { return x.in_last_2_hours; }).length;
    if (pillEl) pillEl.textContent = "🔥 " + hot2h + " Hot (Last 2h) • " + items.length + " Today";
    if (subEl) subEl.textContent = "Domain: " + (RADAR_DATA.site_base_url || "") + " • Synced: " + (RADAR_DATA.last_synced_ist || "");

    const categories = ["ALL", "HOT_2H", "Result", "Admit Card", "Latest Job", "Cut-Off", "Exam Analysis", "Admission", "Answer Key"];
    if (tabsEl) {
      tabsEl.innerHTML = categories.map(function (c) {
        const lbl = c === "ALL" ? ("All (" + items.length + ")") : (c === "HOT_2H" ? ("🔥 Last 2h (" + hot2h + ")") : c);
        const cls = ACTIVE_FILTER === c ? "snb-ad-tab active" : "snb-ad-tab";
        return '<button type="button" class="' + cls + '" data-cat="' + esc(c) + '">' + esc(lbl) + "</button>";
      }).join("");
      Array.from(tabsEl.querySelectorAll("button")).forEach(function (b) {
        b.onclick = function () {
          ACTIVE_FILTER = b.getAttribute("data-cat") || "ALL";
          renderDrawerBody();
        };
      });
    }

    if (!listEl) return;
    const pubSet = getPublishedSet();
    const q = SEARCH_TERM.trim().toLowerCase();

    const filtered = items.filter(function (it) {
      if (ACTIVE_FILTER === "HOT_2H" && !it.in_last_2_hours) return false;
      if (ACTIVE_FILTER !== "ALL" && ACTIVE_FILTER !== "HOT_2H" && it.category !== ACTIVE_FILTER) return false;
      if (q) {
        const hay = (it.post_name + " " + it.category + " " + (it.keywords || []).join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:30px;color:#475569;font-weight:700;">Is filter mein abhi koi trending search topic nahi hai.</div>';
      return;
    }

    listEl.innerHTML = filtered.map(function (it) {
      const isPub = pubSet.has(it.id);
      const kws = (it.keywords || []).join(", ");
      return (
        '<div class="snb-ad-item' + (isPub ? " published" : "") + '">' +
          '<div class="snb-ad-toprow">' +
            '<span class="snb-ad-badge">' + esc(it.category) + "</span>" +
            '<span class="snb-ad-heat">' + esc(it.trend_heat) + " • Score " + esc(it.trend_score) + "/100</span>" +
          "</div>" +
          '<div class="snb-ad-name">' + esc(it.post_name) + "</div>" +
          '<div class="snb-ad-meta">⏱ ' + esc(it.age_label) + " • " + esc(it.sources_count) + " source(s): " + esc((it.sources || []).join(", ")) + "</div>" +
          '<div class="snb-ad-kws"><b>Target Keywords:</b> ' + esc(kws) + "</div>" +
          '<div class="snb-ad-btns">' +
            '<button type="button" class="snb-ad-btn pri" data-copy-title="' + esc(it.suggested_seo_title || it.post_name) + '">📋 Copy Post Title</button>' +
            '<button type="button" class="snb-ad-btn" data-copy-kws="' + esc(kws) + '">🏷️ Copy Keywords</button>' +
            (it.auto_seo_page_rel ? ('<a class="snb-ad-btn" href="' + esc(it.auto_seo_page_rel) + '" target="_blank">🔗 Open Auto Page</a>') : "") +
            (it.reference_url ? ('<a class="snb-ad-btn" href="' + esc(it.reference_url) + '" target="_blank" rel="noopener">📰 Source</a>') : "") +
            '<button type="button" class="snb-ad-btn' + (isPub ? " pub" : "") + '" data-toggle-pub="' + esc(it.id) + '">' + (isPub ? "✅ Published" : "☐ Mark Published") + "</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    Array.from(listEl.querySelectorAll("[data-copy-title]")).forEach(function (btn) {
      btn.onclick = function () { copyText(btn.getAttribute("data-copy-title"), btn, "✓ Title Copied"); };
    });
    Array.from(listEl.querySelectorAll("[data-copy-kws]")).forEach(function (btn) {
      btn.onclick = function () { copyText(btn.getAttribute("data-copy-kws"), btn, "✓ Keywords Copied"); };
    });
    Array.from(listEl.querySelectorAll("[data-toggle-pub]")).forEach(function (btn) {
      btn.onclick = function () { togglePublished(btn.getAttribute("data-toggle-pub")); };
    });
  }

  function loadRadar(force) {
    const url = force ? (RADAR_URL + "?t=" + Date.now()) : RADAR_URL;
    window.fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d) {
          RADAR_DATA = d;
          renderDrawerBody();
        }
      })
      .catch(function () {
        const sub = document.getElementById("snbAdminBarSub");
        if (sub) sub.textContent = "Run 2-Hour SEO workflow once to populate live trending radar.";
      });
  }

  function mountAdminToolbar() {
    if (!isAdminContext()) return;
    if (document.getElementById(BAR_ID)) return;
    injectStyles();

    const bar = document.createElement("div");
    bar.id = BAR_ID;
    bar.innerHTML =
      '<div class="snb-ab-left">' +
        '<div>' +
          '<div class="snb-ab-title">📡 Admin Live Trending Search Radar (2-Hour Auto Sync)</div>' +
          '<div class="snb-ab-sub" id="snbAdminBarSub">Loading last 2 hours top searched Results, Jobs, Admit Cards &amp; Cut-Offs...</div>' +
        "</div>" +
        '<span class="snb-ab-pill" id="snbAdminBarPill">Syncing...</span>' +
      "</div>" +
      '<div class="snb-ab-actions">' +
        '<button type="button" class="snb-ab-ref" id="snbAdminRefBtn">↻ Refresh</button>' +
        '<button type="button" class="snb-ab-open" id="snbAdminOpenBtn">View Trending Topics</button>' +
      "</div>";

    document.body.insertBefore(bar, document.body.firstChild);

    const drawer = document.createElement("div");
    drawer.id = DRAWER_ID;
    drawer.innerHTML =
      '<div class="snb-ad-sheet">' +
        '<div class="snb-ad-head">' +
          '<div style="font-weight:900;font-size:15px;">🔥 Last 2 Hours Top Searched Govt Exam Topics</div>' +
          '<button type="button" class="snb-ad-close" id="snbAdminDrawerClose">✕</button>' +
        "</div>" +
        '<div class="snb-ad-controls">' +
          '<input type="search" class="snb-ad-search" id="snbAdminSearchInp" placeholder="Filter by exam name (e.g. RRB, SSC, SBI, Admit Card, Result)..." />' +
          '<div class="snb-ad-tabs" id="snbAdminTrendTabs"></div>' +
        "</div>" +
        '<div class="snb-ad-list" id="snbAdminTrendList"></div>' +
      "</div>";

    document.body.appendChild(drawer);

    bar.querySelector("#snbAdminOpenBtn").onclick = function () {
      drawer.classList.add("open");
      if (!RADAR_DATA) loadRadar(true);
    };
    bar.querySelector("#snbAdminRefBtn").onclick = function () { loadRadar(true); };
    drawer.querySelector("#snbAdminDrawerClose").onclick = function () { drawer.classList.remove("open"); };
    drawer.onclick = function (e) { if (e.target === drawer) drawer.classList.remove("open"); };
    drawer.querySelector("#snbAdminSearchInp").oninput = function (e) {
      SEARCH_TERM = e.target.value || "";
      renderDrawerBody();
    };

    loadRadar(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAdminToolbar);
  } else {
    mountAdminToolbar();
  }
})();
