/**
 * Sarkari Naukar Banega — Admin Panel Live Visitors (GA4) & Search Console Dashboard (v1.0)
 * Upload to GitHub repo root as: snb_admin_analytics_panel.js
 * Strictly Admin-Only: NEVER renders for public visitors!
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_ANALYTICS_LOADED__) return;
  window.__SNB_ADMIN_ANALYTICS_LOADED__ = true;

  const CONFIG_URL = "./snb_analytics_config.json";
  const FAB_ID = "snbAdminAnalyticsBtn";
  const MODAL_ID = "snbAdminAnalyticsModal";
  const STYLE_ID = "snbAdminAnalyticsStyle";

  let CFG = null;
  let LIVE_STATS = null;
  let ACTIVE_TAB = "LIVE";

  function isAdminContext() {
    const p = (window.location.pathname || "").toLowerCase();
    const q = (window.location.search || "").toLowerCase();
    const t = (document.title || "").toLowerCase();
    if (p.indexOf("admin") !== -1 || q.indexOf("admin=1") !== -1 || t.indexOf("admin") !== -1) {
      return true;
    }
    if (document.querySelector("#adminPanel, .admin-panel, #snbAdminTrendBar, [data-snb-admin='true']")) {
      return true;
    }
    return false;
  }

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function getLiveSiteBaseUrl() {
    const loc = window.location;
    let dir = loc.pathname || "/";
    if (/\.html$/i.test(dir)) {
      const idx = dir.lastIndexOf("/");
      dir = idx >= 0 ? dir.slice(0, idx + 1) : "/";
    } else if (!dir.endsWith("/")) {
      dir += "/";
    }
    return loc.origin + dir;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${FAB_ID}, #${MODAL_ID}, #${MODAL_ID} * { box-sizing: border-box; }
      #${FAB_ID} {
        position: fixed;
        right: 14px;
        bottom: 18px;
        z-index: 99995;
        background: linear-gradient(135deg, #047857, #059669);
        color: #FFFFFF;
        border: 1.6px solid #A7F3D0;
        border-radius: 999px;
        padding: 10px 15px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 10px 26px rgba(4, 120, 87, 0.35);
        display: flex;
        align-items: center;
        gap: 6px;
      }
      #${FAB_ID} .snb-dot {
        width: 9px; height: 9px; border-radius: 50%; background: #FDE047;
        display: inline-block;
      }
      #${MODAL_ID} {
        position: fixed; inset: 0; z-index: 2147483642;
        background: rgba(15, 23, 42, 0.62);
        backdrop-filter: blur(5px);
        display: none; align-items: flex-end; justify-content: center;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${MODAL_ID}.open { display: flex; }
      #${MODAL_ID} .snb-an-sheet {
        width: 100%; max-width: 820px; height: 90vh;
        background: #F1F5F9; border-radius: 18px 18px 0 0;
        display: flex; flex-direction: column; overflow: hidden; color: #0F172A;
      }
      #${MODAL_ID} .snb-an-head {
        background: linear-gradient(135deg, #064E3B, #047857);
        color: #FFFFFF; padding: 13px 14px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      #${MODAL_ID} .snb-an-title { font-size: 14.5px; font-weight: 900; }
      #${MODAL_ID} .snb-an-sub { font-size: 11px; color: #D1FAE5; font-weight: 600; margin-top: 2px; }
      #${MODAL_ID} .snb-an-close {
        width: 34px; height: 34px; border-radius: 50%; border: none;
        background: #EF4444; color: #FFFFFF; font-size: 16px; font-weight: 900; cursor: pointer;
      }
      #${MODAL_ID} .snb-an-tabs {
        background: #FFFFFF; padding: 9px 12px; border-bottom: 1px solid #E2E8F0;
        display: flex; gap: 6px; overflow-x: auto;
      }
      #${MODAL_ID} .snb-an-tab {
        flex-shrink: 0; border: 1.3px solid #CBD5E1; background: #F8FAFC; color: #334155;
        padding: 7px 11px; border-radius: 99px; font-size: 12px; font-weight: 800; cursor: pointer;
      }
      #${MODAL_ID} .snb-an-tab.active {
        background: #047857; color: #FFFFFF; border-color: #047857;
      }
      #${MODAL_ID} .snb-an-body {
        flex: 1; overflow-y: auto; padding: 12px;
      }
      #${MODAL_ID} .snb-an-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 9px;
        margin-bottom: 12px;
      }
      #${MODAL_ID} .snb-an-kpi {
        background: #FFFFFF; border: 1.3px solid #E2E8F0; border-radius: 13px;
        padding: 12px; text-align: center;
      }
      #${MODAL_ID} .snb-an-kpi span {
        display: block; font-size: 11px; font-weight: 800; color: #64748B; text-transform: uppercase;
      }
      #${MODAL_ID} .snb-an-kpi b {
        display: block; font-size: 24px; font-weight: 900; color: #0F172A; margin-top: 4px;
      }
      #${MODAL_ID} .snb-an-kpi.live { border-color: #10B981; background: #ECFDF5; }
      #${MODAL_ID} .snb-an-kpi.live b { color: #047857; }
      #${MODAL_ID} .snb-an-card {
        background: #FFFFFF; border: 1.2px solid #E2E8F0; border-radius: 13px;
        padding: 13px; margin-bottom: 11px;
      }
      #${MODAL_ID} .snb-an-ch {
        font-size: 13.5px; font-weight: 900; color: #0F172A;
        margin-bottom: 9px; padding-bottom: 6px; border-bottom: 1.5px solid #E2E8F0;
      }
      #${MODAL_ID} .snb-an-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 7px 0; border-bottom: 1px solid #F1F5F9; font-size: 12.5px; font-weight: 700;
      }
      #${MODAL_ID} .snb-an-row:last-child { border-bottom: none; }
      #${MODAL_ID} .snb-an-pill-ok {
        background: #DCFCE7; color: #166534; padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 800;
      }
      #${MODAL_ID} .snb-an-pill-warn {
        background: #FEF3C7; color: #92400E; padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 800;
      }
      #${MODAL_ID} .snb-an-pill-err {
        background: #FEE2E2; color: #991B1B; padding: 3px 8px; border-radius: 99px; font-size: 11px; font-weight: 800;
      }
      #${MODAL_ID} .snb-an-btns {
        display: flex; flex-wrap: wrap; gap: 7px; margin-top: 8px;
      }
      #${MODAL_ID} .snb-an-link {
        display: inline-block; text-decoration: none;
        padding: 8px 12px; border-radius: 9px; font-size: 12px; font-weight: 800;
        background: #1E3A8A; color: #FFFFFF; border: none; cursor: pointer;
      }
      #${MODAL_ID} .snb-an-link.sec { background: #F1F5F9; color: #0F172A; border: 1.2px solid #CBD5E1; }
      #${MODAL_ID} iframe.snb-an-frame {
        width: 100%; height: 64vh; border: 1px solid #CBD5E1; border-radius: 12px; background: #FFFFFF;
      }
    `;
    document.head.appendChild(style);
  }

  function updateFabBadge() {
    const btn = document.getElementById(FAB_ID);
    if (!btn) return;
    if (LIVE_STATS && typeof LIVE_STATS.active_now === "number") {
      btn.innerHTML =
        '<span class="snb-dot"></span>' +
        "<span>Live: " + esc(LIVE_STATS.active_now) + " • Today: " + esc(LIVE_STATS.today_views) + "</span>";
    } else {
      btn.innerHTML = '<span class="snb-dot"></span><span>📊 GA4 &amp; Search Console</span>';
    }
  }

  function renderTabs() {
    const tabsEl = document.getElementById("snbAnTabs");
    if (!tabsEl) return;
    const defs = [
      { id: "LIVE", label: "👥 Live Visitors" },
      { id: "GSC", label: "🔍 Search Console & SEO Health" },
      { id: "REPORT", label: "📈 Embedded GA4 + GSC Report" },
    ];
    tabsEl.innerHTML = defs.map(function (d) {
      const cls = ACTIVE_TAB === d.id ? "snb-an-tab active" : "snb-an-tab";
      return '<button type="button" class="' + cls + '" data-tab="' + d.id + '">' + d.label + "</button>";
    }).join("");
    Array.from(tabsEl.querySelectorAll("button")).forEach(function (b) {
      b.onclick = function () {
        ACTIVE_TAB = b.getAttribute("data-tab") || "LIVE";
        renderModalContent();
      };
    });
  }

  function renderLiveTab(bodyEl) {
    const gaId = CFG ? String(CFG.ga4_measurement_id || "").trim() : "";
    const apiUrl = CFG ? String(CFG.live_counter_api_url || "").trim() : "";

    let kpiHtml = "";
    if (LIVE_STATS && LIVE_STATS.ok) {
      const topPages = Array.isArray(LIVE_STATS.top_pages) ? LIVE_STATS.top_pages : [];
      const topRows = topPages.length
        ? topPages.map(function (p) {
            return '<div class="snb-an-row"><span>' + esc(p.page) + '</span><span class="snb-an-pill-ok">' + esc(p.views) + " views</span></div>";
          }).join("")
        : '<div style="font-size:12px;color:#64748B;">No page hits recorded yet.</div>';

      kpiHtml =
        '<div class="snb-an-grid">' +
          '<div class="snb-an-kpi live"><span>Active Now (5 min)</span><b>' + esc(LIVE_STATS.active_now) + "</b></div>" +
          '<div class="snb-an-kpi"><span>Today Views (IST)</span><b>' + esc(LIVE_STATS.today_views) + "</b></div>" +
          '<div class="snb-an-kpi"><span>Today Unique</span><b>' + esc(LIVE_STATS.today_unique) + "</b></div>" +
          '<div class="snb-an-kpi"><span>Total Views</span><b>' + esc(LIVE_STATS.total_views) + "</b></div>" +
        "</div>" +
        '<div class="snb-an-card">' +
          '<div class="snb-an-ch">🔥 Top Visited Pages (Real Hits)</div>' +
          topRows +
          '<div style="margin-top:8px;font-size:11px;color:#64748B;font-weight:600;">Date (IST): ' + esc(LIVE_STATS.ist_date || "") + " • Synced: " + esc(LIVE_STATS.server_time_ist || "") + "</div>" +
        "</div>";
    } else if (!apiUrl) {
      kpiHtml =
        '<div class="snb-an-card">' +
          '<div class="snb-an-ch">👥 Real-Time Live Visitor Counter (Not Connected Yet)</div>' +
          '<div style="font-size:12.6px;color:#334155;line-height:1.5;">' +
            "Is box mein koi fake/dummy number nahi dikhaya jata. Real-time Active Users, Today Views aur Total Views dekhne ke liye " +
            "<b>snb_live_counter_apps_script.gs</b> ko Google Apps Script par deploy karke uska <code>/exec</code> URL " +
            "<b>snb_analytics_config.json</b> ke <code>live_counter_api_url</code> mein paste karein." +
          "</div>" +
        "</div>";
    } else {
      kpiHtml =
        '<div class="snb-an-card">' +
          '<div class="snb-an-ch">⏳ Connecting to Live Visitor Counter...</div>' +
          '<div style="font-size:12.5px;color:#475569;">Live real-time stats load ho rahe hain. Agar 5 second mein na aaye toh Apps Script deployment mein "Who has access: Anyone" check karein.</div>' +
        "</div>";
    }

    const gaCard =
      '<div class="snb-an-card">' +
        '<div class="snb-an-ch">📊 Google Analytics 4 (GA4) Status</div>' +
        '<div class="snb-an-row"><span>Measurement ID</span>' +
          (gaId ? ('<span class="snb-an-pill-ok">' + esc(gaId) + " (Active)</span>") : '<span class="snb-an-pill-warn">Not Set in snb_analytics_config.json</span>') +
        "</div>" +
        '<div class="snb-an-btns">' +
          '<button type="button" class="snb-an-link" id="snbAnRefreshBtn">↻ Refresh Live Count</button>' +
          '<a class="snb-an-link sec" href="https://analytics.google.com/" target="_blank" rel="noopener">Open GA4 Realtime ↗</a>' +
        "</div>" +
      "</div>";

    bodyEl.innerHTML = kpiHtml + gaCard;
    const refBtn = bodyEl.querySelector("#snbAnRefreshBtn");
    if (refBtn) refBtn.onclick = function () { loadAll(true); };
  }

  function renderGscTab(bodyEl) {
    const baseUrl = getLiveSiteBaseUrl();
    const gscFile = CFG ? String(CFG.gsc_verification_file || "").trim() : "";
    const siteQuery = "site:" + baseUrl.replace(/^https?:\/\//i, "").replace(/\/+$/, "");

    bodyEl.innerHTML =
      '<div class="snb-an-card">' +
        '<div class="snb-an-ch">🔍 Active Domain &amp; Google Search Console Links</div>' +
        '<div class="snb-an-row"><span>Active Site URL</span><span style="font-size:11.5px;color:#1E3A8A;word-break:break-all;">' + esc(baseUrl) + "</span></div>" +
        '<div class="snb-an-row"><span>Sitemap URL</span><span style="font-size:11.5px;color:#1E3A8A;word-break:break-all;">' + esc(baseUrl + "sitemap.xml") + "</span></div>" +
        '<div class="snb-an-btns">' +
          '<a class="snb-an-link" href="https://search.google.com/search-console" target="_blank" rel="noopener">Open Google Search Console ↗</a>' +
          '<a class="snb-an-link sec" href="https://www.google.com/search?q=' + encodeURIComponent(siteQuery) + '" target="_blank" rel="noopener">Check Google Indexed Pages ↗</a>' +
          '<a class="snb-an-link sec" href="https://www.bing.com/webmasters" target="_blank" rel="noopener">Open Bing Webmaster ↗</a>' +
        "</div>" +
      "</div>" +
      '<div class="snb-an-card">' +
        '<div class="snb-an-ch">🛡️ Live SEO &amp; Verification Health Check</div>' +
        '<div id="snbHealthChecks" style="font-size:12.5px;color:#475569;">Checking live files...</div>' +
      "</div>";

    const checks = [
      { label: "sitemap.xml", url: "./sitemap.xml" },
      { label: "robots.txt", url: "./robots.txt" },
      { label: "trending_seo_data.json", url: "./trending_seo_data.json" },
      { label: "snb_analytics_config.json", url: "./snb_analytics_config.json" },
    ];
    if (gscFile) {
      checks.push({ label: "GSC Verification (" + gscFile + ")", url: "./" + gscFile.replace(/^\.?\//, "") });
    }

    const holder = bodyEl.querySelector("#snbHealthChecks");
    Promise.all(checks.map(function (c) {
      return window.fetch(c.url + "?t=" + Date.now(), { cache: "no-store" })
        .then(function (r) { return { label: c.label, ok: r.ok, code: r.status }; })
        .catch(function () { return { label: c.label, ok: false, code: 0 }; });
    })).then(function (results) {
      if (!holder) return;
      holder.innerHTML = results.map(function (res) {
        const cls = res.ok ? "snb-an-pill-ok" : "snb-an-pill-err";
        const txt = res.ok ? ("LIVE (" + res.code + ")") : ("MISSING (" + res.code + ")");
        return '<div class="snb-an-row"><span>' + esc(res.label) + '</span><span class="' + cls + '">' + txt + "</span></div>";
      }).join("");
    });
  }

  function renderReportTab(bodyEl) {
    const embedUrl = CFG ? String(CFG.looker_studio_embed_url || "").trim() : "";
    if (embedUrl && embedUrl.indexOf("https://lookerstudio.google.com/embed/") === 0) {
      bodyEl.innerHTML =
        '<div class="snb-an-card" style="padding:10px;">' +
          '<div class="snb-an-ch">📈 Official Embedded GA4 + Google Search Console Report</div>' +
          '<iframe class="snb-an-frame" src="' + esc(embedUrl) + '" frameborder="0" allowfullscreen sandbox="allow-storage-access-by-user-activation allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>' +
        "</div>";
    } else {
      bodyEl.innerHTML =
        '<div class="snb-an-card">' +
          '<div class="snb-an-ch">📈 Embed Real GA4 + Google Search Console Charts Inside Admin Panel (100% Free)</div>' +
          '<ol style="margin:0;padding-left:18px;font-size:12.6px;color:#1E293B;line-height:1.6;">' +
            "<li><b>lookerstudio.google.com</b> kholein (Google ka official free tool) aur apna GA4 + Google Search Console data source connect karein.</li>" +
            "<li>Report mein <b>File → Embed report → Enable embedding</b> on karke <b>Embed URL</b> copy karein.</li>" +
            "<li>Us URL ko repo root ki <b>snb_analytics_config.json</b> file ke <code>looker_studio_embed_url</code> mein paste karke commit kar dein.</li>" +
            "<li>Uske baad real GA4 visitors, traffic sources, aur Search Console clicks/keywords ke live charts seedha yahin Admin Panel ke andar khulenge.</li>" +
          "</ol>" +
          '<div class="snb-an-btns">' +
            '<a class="snb-an-link" href="https://lookerstudio.google.com/" target="_blank" rel="noopener">Open Google Looker Studio ↗</a>' +
          "</div>" +
        "</div>";
    }
  }

  function renderModalContent() {
    renderTabs();
    const bodyEl = document.getElementById("snbAnBody");
    const subEl = document.getElementById("snbAnSub");
    if (subEl) {
      subEl.textContent = "Domain: " + getLiveSiteBaseUrl().replace(/^https?:\/\//i, "");
    }
    if (!bodyEl) return;
    if (ACTIVE_TAB === "LIVE") renderLiveTab(bodyEl);
    else if (ACTIVE_TAB === "GSC") renderGscTab(bodyEl);
    else renderReportTab(bodyEl);
  }

  function loadAll(force) {
    const url = force ? (CONFIG_URL + "?t=" + Date.now()) : CONFIG_URL;
    window.fetch(url, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (cfg) {
        CFG = cfg || {};
        const apiUrl = String(CFG.live_counter_api_url || "").trim();
        if (apiUrl && apiUrl.indexOf("https://") === 0) {
          const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
          return window.fetch(apiUrl + sep + "action=stats&t=" + Date.now(), { cache: "no-store" })
            .then(function (sr) { return sr.ok ? sr.json() : null; })
            .then(function (stats) {
              LIVE_STATS = stats;
              updateFabBadge();
              renderModalContent();
            })
            .catch(function () {
              LIVE_STATS = null;
              updateFabBadge();
              renderModalContent();
            });
        }
        updateFabBadge();
        renderModalContent();
      })
      .catch(function () {
        CFG = {};
        updateFabBadge();
        renderModalContent();
      });
  }

  function mountAdminAnalytics() {
    if (!isAdminContext()) return;
    if (document.getElementById(FAB_ID)) return;
    injectStyles();

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = FAB_ID;
    btn.innerHTML = '<span class="snb-dot"></span><span>📊 GA4 &amp; Search Console</span>';
    document.body.appendChild(btn);

    const modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.innerHTML =
      '<div class="snb-an-sheet">' +
        '<div class="snb-an-head">' +
          '<div>' +
            '<div class="snb-an-title">📊 Admin Live Visitors (GA4) &amp; Search Console</div>' +
            '<div class="snb-an-sub" id="snbAnSub">Loading analytics status...</div>' +
          "</div>" +
          '<button type="button" class="snb-an-close" id="snbAnClose">✕</button>' +
        "</div>" +
        '<div class="snb-an-tabs" id="snbAnTabs"></div>' +
        '<div class="snb-an-body" id="snbAnBody"></div>' +
      "</div>";
    document.body.appendChild(modal);

    btn.onclick = function () {
      modal.classList.add("open");
      loadAll(true);
    };
    modal.querySelector("#snbAnClose").onclick = function () { modal.classList.remove("open"); };
    modal.onclick = function (e) { if (e.target === modal) modal.classList.remove("open"); };

    loadAll(false);
    // Auto-refresh live visitor badge every 60 seconds while Admin Panel is open
    setInterval(function () {
      if (!document.hidden && CFG && CFG.live_counter_api_url) loadAll(true);
    }, 60000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAdminAnalytics);
  } else {
    mountAdminAnalytics();
  }
})();
