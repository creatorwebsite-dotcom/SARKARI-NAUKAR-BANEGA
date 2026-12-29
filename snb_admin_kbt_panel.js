/**
 * Sarkari Naukar Banega — KBT (Kaun Banega Topper) Admin Master Control Panel (v1.0)
 * ==================================================================================
 * Upload to GitHub repo root as: snb_admin_kbt_panel.js
 * Add ONLY ONE line before </body> in admin.html:
 *   <script>(function(){var s=document.createElement("script");s.src="./snb_admin_kbt_panel.js?t="+Math.floor(Date.now()/300000);s.defer=true;document.body.appendChild(s);})();</script>
 *
 * Strictly Admin-Only (NEVER renders on public website!):
 *   - Mounts "🏆 KBT Topper Admin" cleanly in the left sidebar.
 *   - Tab 1 (Live Settings): Tool ON/OFF, Daily Time Window (00:00-23:59 or fixed slot + countdown),
 *     Questions Count, Timer Mode (Per-Q / Overall / Unlimited), @gmail.com OAuth Login Toggle,
 *     Winner Email Auto-Send ON/OFF Toggle, & 1-Click Trigger Daily Question Pool Generator!
 *   - Tab 2 (Weekly Leaderboard): Filter by Week, State, Min Score, Search (Name/Mobile/Email).
 *   - Tab 3 (Daily Submissions): Filter by Date, Day, State, Language, Cheat/Auto-Submit Flag, Search.
 *   - Tab 4 (Official Winner Email Studio): Auto-created branded email drafts -> Preview HTML,
 *     Edit Subject/Body, Save, Delete, or 1-Click Manual Send (when Auto-Send is OFF).
 */
(function () {
  "use strict";

  if (window.__SNB_ADMIN_KBT_PANEL_V1__) return;
  window.__SNB_ADMIN_KBT_PANEL_V1__ = true;

  const CONFIG_URL = "./kbt_config.json";
  const LS_KBT_PIN = "snb_kbt_admin_pin_v1";
  const LS_KBT_API = "snb_kbt_api_url_v1";
  const LS_GH_PAT = "snb_admin_gh_pat_v2";
  const LS_GH_REPO = "snb_admin_gh_repo_v2";
  const DEFAULT_REPO = "creatorwebsite-dotcom/SARKARI-NAUKAR-BANEGA";

  const NAV_ID = "snbNavKbtAdmin";
  const VIEW_ID = "snbViewKbtAdmin";
  const STYLE_ID = "snbAdminKbtStylesV1";

  let API_URL = "";
  let ADMIN_PIN = "";
  let DATA = null;
  let ACTIVE_TAB = "SETTINGS";
  let SELECTED_WEEK = "";

  // Filters
  let F_LB_STATE = "ALL";
  let F_LB_MIN = "";
  let F_LB_Q = "";

  let F_SUB_DAY = "ALL";
  let F_SUB_STATE = "ALL";
  let F_SUB_LANG = "ALL";
  let F_SUB_CHEAT = "ALL";
  let F_SUB_DATE = "";
  let F_SUB_Q = "";

  function isAdminContext() {
    const p = (window.location.pathname || "").toLowerCase();
    const q = (window.location.search || "").toLowerCase();
    const t = (document.title || "").toLowerCase();
    if (p.indexOf("admin") !== -1 || q.indexOf("admin=1") !== -1 || t.indexOf("admin") !== -1) return true;
    const txt = (document.body && document.body.textContent ? document.body.textContent : "").slice(0, 2500);
    return txt.indexOf("All Live Posts") !== -1 && txt.indexOf("Add / Edit Post") !== -1;
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function getStoredPin() { try { return (localStorage.getItem(LS_KBT_PIN) || "").trim(); } catch (e) { return ""; } }
  function getStoredApi() { try { return (localStorage.getItem(LS_KBT_API) || "").trim(); } catch (e) { return ""; } }
  function getGhPat() { try { return (localStorage.getItem(LS_GH_PAT) || "").trim(); } catch (e) { return ""; } }
  function getGhRepo() { try { return (localStorage.getItem(LS_GH_REPO) || DEFAULT_REPO).trim() || DEFAULT_REPO; } catch (e) { return DEFAULT_REPO; } }

  async function kbtApi(payload) {
    const url = API_URL || getStoredApi();
    if (!url || url.indexOf("https://") !== 0) {
      throw new Error("KBT Apps Script /exec URL not set yet.");
    }
    const resp = await window.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(Object.assign({ admin_pin: ADMIN_PIN || getStoredPin() }, payload)),
    });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    return await resp.json();
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #${NAV_ID} {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        width: 100%; padding: 9px 12px; margin: 3px 0; border-radius: 9px;
        cursor: pointer; font-size: 12.5px; font-weight: 800;
        color: #FEF08A; background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(250, 204, 21, 0.45); text-align: left;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${NAV_ID}.active {
        background: linear-gradient(135deg, #D97706, #EA580C); color: #FFFFFF; border-color: #FEF08A;
      }
      #${VIEW_ID} {
        position: fixed; inset: 0; z-index: 2147483635;
        background: #F1F5F9; color: #0F172A; overflow-y: auto;
        padding: 14px; display: none;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${VIEW_ID}.open { display: block; }
      #${VIEW_ID} * { box-sizing: border-box; }
      #${VIEW_ID} .ka-head {
        background: linear-gradient(135deg, #070B28, #1E3A8A);
        color: #FFFFFF; border-radius: 14px; padding: 14px 16px;
        display: flex; align-items: center; justify-content: space-between;
        flex-wrap: wrap; gap: 10px; border: 2px solid #F59E0B; margin-bottom: 12px;
      }
      #${VIEW_ID} .ka-tabs { display: flex; gap: 6px; overflow-x: auto; margin-bottom: 12px; padding-bottom: 2px; }
      #${VIEW_ID} .ka-tab {
        flex-shrink: 0; border: 1.3px solid #CBD5E1; background: #FFFFFF; color: #334155;
        padding: 8px 13px; border-radius: 99px; font-size: 12.2px; font-weight: 800; cursor: pointer;
      }
      #${VIEW_ID} .ka-tab.active { background: #1E3A8A; color: #FFFFFF; border-color: #1E3A8A; }
      #${VIEW_ID} .ka-card {
        background: #FFFFFF; border: 1.3px solid #CBD5E1; border-radius: 14px;
        padding: 14px; margin-bottom: 12px; box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05);
      }
      #${VIEW_ID} .ka-ch {
        font-size: 14px; font-weight: 900; color: #1E3A8A;
        margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1.5px solid #E2E8F0;
      }
      #${VIEW_ID} .ka-grid2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 10px; }
      #${VIEW_ID} .ka-grid4 { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 8px; margin-bottom: 10px; }
      #${VIEW_ID} label.ka-lbl { display: block; font-size: 11.5px; font-weight: 800; color: #334155; margin-bottom: 4px; }
      #${VIEW_ID} input[type="text"],
      #${VIEW_ID} input[type="url"],
      #${VIEW_ID} input[type="email"],
      #${VIEW_ID} input[type="password"],
      #${VIEW_ID} input[type="number"],
      #${VIEW_ID} input[type="time"],
      #${VIEW_ID} input[type="date"],
      #${VIEW_ID} select,
      #${VIEW_ID} textarea {
        width: 100%; padding: 9px 10px; border: 1.4px solid #CBD5E1; border-radius: 9px;
        font-size: 12.6px; font-weight: 600; background: #FFFFFF; color: #0F172A; outline: none;
      }
      #${VIEW_ID} .ka-toggle {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        background: #F8FAFC; border: 1.2px solid #CBD5E1; border-radius: 10px;
        padding: 10px 12px; margin-bottom: 8px;
      }
      #${VIEW_ID} .ka-btn {
        border: none; border-radius: 9px; padding: 8px 13px;
        font-size: 12px; font-weight: 800; cursor: pointer;
        display: inline-flex; align-items: center; gap: 5px; text-decoration: none;
      }
      #${VIEW_ID} .ka-btn-pri { background: #1E3A8A; color: #FFFFFF; }
      #${VIEW_ID} .ka-btn-green { background: #16A34A; color: #FFFFFF; }
      #${VIEW_ID} .ka-btn-gold { background: #FACC15; color: #0F172A; }
      #${VIEW_ID} .ka-btn-red { background: #DC2626; color: #FFFFFF; }
      #${VIEW_ID} .ka-btn-ghost { background: #F1F5F9; color: #0F172A; border: 1.2px solid #CBD5E1; }
      #${VIEW_ID} table { width: 100%; border-collapse: collapse; font-size: 12px; }
      #${VIEW_ID} th, #${VIEW_ID} td { border: 1px solid #E2E8F0; padding: 7px 8px; text-align: left; }
      #${VIEW_ID} th { background: #EFF6FF; color: #1E3A8A; font-weight: 800; }
      #${VIEW_ID} .ka-tbl-wrap { overflow-x: auto; }
      #${VIEW_ID} .ka-pill-ok { background: #DCFCE7; color: #166534; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 800; }
      #${VIEW_ID} .ka-pill-warn { background: #FEF3C7; color: #92400E; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 800; }
      #${VIEW_ID} .ka-pill-err { background: #FEE2E2; color: #991B1B; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 800; }
    `;
    document.head.appendChild(s);
  }

  function findSidebarAnchor() {
    const rev = document.getElementById("snbNavManualReview");
    if (rev) return rev;
    const nodes = Array.from(document.querySelectorAll("aside a, aside button, aside div, nav a, nav button, div, button, a"));
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.children.length > 3) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const r = el.getBoundingClientRect();
      if (/social\s+channels/i.test(txt) && txt.length <= 28 && r.left < 260 && r.width > 40 && r.width < 320) {
        return el;
      }
    }
    return null;
  }

  async function loadAdminOverview(weekIdOverride) {
    const body = document.getElementById("kaBody");
    if (!API_URL || !ADMIN_PIN) {
      renderConnectScreen("");
      return;
    }
    if (body) body.innerHTML = '<div class="ka-card" style="text-align:center;padding:24px;font-weight:800;">⏳ Loading live KBT data from Google Sheet...</div>';
    try {
      const res = await kbtApi({ action: "admin_overview", week_id: weekIdOverride || SELECTED_WEEK || "" });
      if (!res || !res.ok) {
        renderConnectScreen((res && res.message) || "Authorization failed. Check Admin PIN & Apps Script URL.");
        return;
      }
      DATA = res;
      SELECTED_WEEK = res.selected_week_id || res.current_week_id || "";
      renderCurrentTab();
    } catch (err) {
      renderConnectScreen("Connection error: " + err.message);
    }
  }

  function renderConnectScreen(errMsg) {
    const body = document.getElementById("kaBody");
    if (!body) return;
    body.innerHTML =
      '<div class="ka-card">' +
        '<div class="ka-ch">🔐 Connect KBT Backend (Google Apps Script + Admin PIN)</div>' +
        (errMsg ? ('<div style="background:#FEE2E2;color:#991B1B;padding:9px 11px;border-radius:9px;font-size:12.5px;font-weight:800;margin-bottom:10px;">⚠️ ' + esc(errMsg) + "</div>") : "") +
        '<div class="ka-grid2">' +
          '<div>' +
            '<label class="ka-lbl">KBT Apps Script Web App URL (ends with /exec)</label>' +
            '<input type="url" id="kaConnUrl" value="' + esc(API_URL || getStoredApi()) + '" placeholder="https://script.google.com/macros/s/.../exec" />' +
          "</div>" +
          '<div>' +
            '<label class="ka-lbl">Your Secret KBT Admin PIN (`ADMIN_MASTER_PIN` in Apps Script)</label>' +
            '<input type="password" id="kaConnPin" value="' + esc(ADMIN_PIN || getStoredPin()) + '" placeholder="Enter your Admin PIN" />' +
          "</div>" +
        "</div>" +
        '<button type="button" class="ka-btn ka-btn-pri" id="kaConnSaveBtn">🔓 Save &amp; Connect KBT Admin</button>' +
      "</div>";

    body.querySelector("#kaConnSaveBtn").onclick = function () {
      API_URL = (body.querySelector("#kaConnUrl").value || "").trim();
      ADMIN_PIN = (body.querySelector("#kaConnPin").value || "").trim();
      try {
        localStorage.setItem(LS_KBT_API, API_URL);
        localStorage.setItem(LS_KBT_PIN, ADMIN_PIN);
      } catch (e) {}
      loadAdminOverview("");
    };
  }

  function renderCurrentTab() {
    const view = document.getElementById(VIEW_ID);
    if (!view) return;
    Array.from(view.querySelectorAll(".ka-tab")).forEach(function (t) {
      t.classList.toggle("active", t.getAttribute("data-tab") === ACTIVE_TAB);
    });
    if (!DATA) { renderConnectScreen(""); return; }
    if (ACTIVE_TAB === "SETTINGS") renderSettingsTab();
    else if (ACTIVE_TAB === "LEADERBOARD") renderLeaderboardTab();
    else if (ACTIVE_TAB === "SUBMISSIONS") renderSubmissionsTab();
    else if (ACTIVE_TAB === "EMAILS") renderEmailsTab();
  }

  // ============================================================================
  // TAB 1: LIVE SETTINGS & FUTURE CONTROLS
  // ============================================================================
  function renderSettingsTab() {
    const body = document.getElementById("kaBody");
    const cfg = DATA.config || {};
    body.innerHTML =
      '<div class="ka-card">' +
        '<div class="ka-ch">⚙️ Live KBT Rules, Schedule, Timer, Gmail Login &amp; Auto Winner Email Controls</div>' +
        '<div class="ka-toggle">' +
          '<div><b>🟢 KBT Tool Status (Public Website)</b><div style="font-size:11.5px;color:#475569;">OFF karne par KBT card public website se turant hide ho jayega.</div></div>' +
          '<input type="checkbox" id="kaCfgEnabled" style="width:22px;height:22px;"' + (cfg.enabled ? " checked" : "") + " />" +
        "</div>" +
        '<div class="ka-toggle" style="border-color:#16A34A;background:#F0FDF4;">' +
          '<div><b>📧 Automatic Sunday Winner Email (OFF = Manual Send | ON = Auto Send)</b><div style="font-size:11.5px;color:#166534;">OFF rakhne par har Sunday draft auto-banega aur aap Email Studio se edit/manual send kar sakenge; ON karne par Sunday 12:05 AM IST par automatically official mail send ho jayega.</div></div>' +
          '<input type="checkbox" id="kaCfgAutoMail" style="width:22px;height:22px;"' + (cfg.auto_send_winner_email ? " checked" : "") + " />" +
        "</div>" +
        '<div class="ka-toggle">' +
          '<div><b>🔐 Verified @gmail.com Login Only (Google OAuth)</b><div style="font-size:11.5px;color:#475569;">ON karne par Mobile+Email ki jagah sirf verified @gmail.com Sign-In dikhega (Client ID niche dalein).</div></div>' +
          '<input type="checkbox" id="kaCfgGmailOnly" style="width:22px;height:22px;"' + (cfg.gmail_only_login ? " checked" : "") + " />" +
        "</div>" +
        '<div class="ka-grid2">' +
          '<div><label class="ka-lbl">⏰ Daily Start Time (IST — Default 00:00 | Fixed e.g. 10:00)</label><input type="time" id="kaCfgStart" value="' + esc(cfg.window_start_ist || "00:00") + '" /></div>' +
          '<div><label class="ka-lbl">⏰ Daily End Time (IST — Default 23:59 | Fixed e.g. 11:00)</label><input type="time" id="kaCfgEnd" value="' + esc(cfg.window_end_ist || "23:59") + '" /></div>' +
        "</div>" +
        '<div class="ka-grid4">' +
          '<div><label class="ka-lbl">❓ Daily Questions Count</label><input type="number" min="5" max="30" id="kaCfgQCount" value="' + esc(cfg.questions_per_quiz || 10) + '" /></div>' +
          '<div><label class="ka-lbl">⏱️ Timer Mode</label><select id="kaCfgTimerMode">' +
            '<option value="per_question"' + (cfg.timer_mode === "per_question" ? " selected" : "") + '>Per-Question Timer</option>' +
            '<option value="overall"' + (cfg.timer_mode === "overall" ? " selected" : "") + '>Overall Quiz Timer</option>' +
            '<option value="unlimited"' + (cfg.timer_mode === "unlimited" ? " selected" : "") + '>No Time Limit</option>' +
          "</select></div>" +
          '<div><label class="ka-lbl">⏳ Per-Question Seconds</label><input type="number" min="5" max="120" id="kaCfgPerQSec" value="' + esc(cfg.timer_seconds || 10) + '" /></div>' +
          '<div><label class="ka-lbl">⏳ Overall Seconds</label><input type="number" min="30" max="1800" id="kaCfgOverallSec" value="' + esc(cfg.overall_seconds || 120) + '" /></div>' +
        "</div>" +
        '<div class="ka-grid2">' +
          '<div><label class="ka-lbl">🏆 Sunday Weekly Prize (INR ₹)</label><input type="number" min="0" id="kaCfgPrize" value="' + esc(cfg.prize_inr || 1000) + '" /></div>' +
          '<div><label class="ka-lbl">🔑 Google OAuth Web Client ID (Required only when @gmail.com Login is ON)</label><input type="text" id="kaCfgClientId" value="' + esc(cfg.google_oauth_client_id || "") + '" placeholder="123456-xxxx.apps.googleusercontent.com" /></div>' +
        "</div>" +
        '<div class="ka-grid2">' +
          '<div><label class="ka-lbl">🌐 Active Portal URL (.github.io or future .com/.in)</label><input type="url" id="kaCfgPortalUrl" value="' + esc(cfg.portal_url || "") + '" /></div>' +
          '<div><label class="ka-lbl">📦 Daily Question Pool JSON URL</label><input type="url" id="kaCfgPoolUrl" value="' + esc(cfg.pool_json_url || "") + '" /></div>' +
        "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
          '<button type="button" class="ka-btn ka-btn-green" id="kaSaveCfgBtn">💾 Save Live KBT Settings</button>' +
          '<button type="button" class="ka-btn ka-btn-gold" id="kaTriggerPoolBtn">⚡ Generate Fresh 100-Q Pool Now</button>' +
          (DATA.spreadsheet_url ? ('<a class="ka-btn ka-btn-ghost" href="' + esc(DATA.spreadsheet_url) + '" target="_blank" rel="noopener">📊 Open Google Sheet DB ↗</a>') : "") +
        "</div>" +
        '<div id="kaCfgMsg" style="margin-top:8px;font-size:12.5px;font-weight:800;color:#15803D;"></div>' +
      "</div>";

    body.querySelector("#kaSaveCfgBtn").onclick = async function (e) {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const newCfg = {
          enabled: body.querySelector("#kaCfgEnabled").checked,
          auto_send_winner_email: body.querySelector("#kaCfgAutoMail").checked,
          gmail_only_login: body.querySelector("#kaCfgGmailOnly").checked,
          window_start_ist: body.querySelector("#kaCfgStart").value || "00:00",
          window_end_ist: body.querySelector("#kaCfgEnd").value || "23:59",
          questions_per_quiz: Number(body.querySelector("#kaCfgQCount").value || 10),
          timer_mode: body.querySelector("#kaCfgTimerMode").value || "per_question",
          timer_seconds: Number(body.querySelector("#kaCfgPerQSec").value || 10),
          overall_seconds: Number(body.querySelector("#kaCfgOverallSec").value || 120),
          prize_inr: Number(body.querySelector("#kaCfgPrize").value || 1000),
          google_oauth_client_id: (body.querySelector("#kaCfgClientId").value || "").trim(),
          portal_url: (body.querySelector("#kaCfgPortalUrl").value || "").trim(),
          pool_json_url: (body.querySelector("#kaCfgPoolUrl").value || "").trim(),
        };
        const res = await kbtApi({ action: "admin_save_config", config: newCfg });
        if (res && res.ok) {
          DATA.config = res.config;
          body.querySelector("#kaCfgMsg").textContent = "✅ Live settings saved! Changes take effect immediately on website.";
        } else {
          alert("Save failed: " + ((res && res.message) || "Unknown error"));
        }
      } catch (err) {
        alert("Error: " + err.message);
      }
      btn.disabled = false;
    };

    body.querySelector("#kaTriggerPoolBtn").onclick = async function (e) {
      const pat = getGhPat();
      const repo = getGhRepo();
      if (!pat) {
        alert("GitHub PAT not found locally. Save PAT once inside Add/Edit Post -> Smart Scraper -> Settings, or trigger KBT Daily Pool from GitHub Actions.");
        return;
      }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "⏳ Triggering Pool Build...";
      try {
        const r = await window.fetch("https://api.github.com/repos/" + repo + "/dispatches", {
          method: "POST",
          headers: { Authorization: "Bearer " + pat, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
          body: JSON.stringify({ event_type: "trigger-kbt-pool" }),
        });
        if (r.ok || r.status === 204) alert("✅ KBT Daily 100-Question Pool workflow triggered! Ready in ~2 minutes.");
        else throw new Error("HTTP " + r.status);
      } catch (err) { alert("Trigger failed: " + err.message); }
      btn.disabled = false;
      btn.textContent = "⚡ Generate Fresh 100-Q Pool Now";
    };
  }

  // ============================================================================
  // TAB 2: WEEKLY LEADERBOARD (FILTER BY WEEK, STATE, MIN SCORE, SEARCH)
  // ============================================================================
  function renderLeaderboardTab() {
    const body = document.getElementById("kaBody");
    const list = Array.isArray(DATA.leaderboard) ? DATA.leaderboard : [];
    const weeks = Array.isArray(DATA.available_weeks) ? DATA.available_weeks : [SELECTED_WEEK];
    const statesSet = Array.from(new Set(list.map(function (x) { return x.state; }).filter(Boolean))).sort();

    const filtered = list.filter(function (p) {
      if (F_LB_STATE !== "ALL" && p.state !== F_LB_STATE) return false;
      if (F_LB_MIN !== "" && Number(p.total_marks) < Number(F_LB_MIN)) return false;
      if (F_LB_Q.trim()) {
        const hay = (p.name + " " + p.state + " " + p.mobile + " " + p.email).toLowerCase();
        if (hay.indexOf(F_LB_Q.trim().toLowerCase()) === -1) return false;
      }
      return true;
    });

    const rowsHtml = filtered.length
      ? filtered.map(function (p) {
          const d = p.days || {};
          return (
            '<tr style="' + (p.rank === 1 ? "background:#DCFCE7;font-weight:800;" : "") + '">' +
              "<td><b>#" + esc(p.rank) + "</b></td>" +
              "<td><b>" + esc(p.name) + "</b><br><span style='font-size:11px;color:#475569;'>" + esc(p.state) + "</span></td>" +
              "<td>" + esc(p.mobile || "—") + "<br><span style='font-size:11px;color:#1E3A8A;'>" + esc(p.email) + "</span></td>" +
              "<td>" + esc(d.Mon == null ? "-" : d.Mon) + "</td>" +
              "<td>" + esc(d.Tue == null ? "-" : d.Tue) + "</td>" +
              "<td>" + esc(d.Wed == null ? "-" : d.Wed) + "</td>" +
              "<td>" + esc(d.Thu == null ? "-" : d.Thu) + "</td>" +
              "<td>" + esc(d.Fri == null ? "-" : d.Fri) + "</td>" +
              "<td>" + esc(d.Sat == null ? "-" : d.Sat) + "</td>" +
              "<td><b style='font-size:14px;color:#15803D;'>" + esc(p.total_marks) + "</b></td>" +
              "<td style='font-size:11px;'>" + esc(p.achieved_at_ist) + "</td>" +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="11" style="text-align:center;padding:18px;color:#64748B;">No matching participants found.</td></tr>';

    body.innerHTML =
      '<div class="ka-card">' +
        '<div class="ka-ch">🏆 Weekly Mon–Sat Leaderboard (' + filtered.length + " / " + list.length + " Players)</div>" +
        '<div class="ka-grid4">' +
          '<div><label class="ka-lbl">📅 Week Starting (Mon)</label><select id="kaLbWeek">' +
            weeks.map(function (w) { return '<option value="' + esc(w) + '"' + (w === SELECTED_WEEK ? " selected" : "") + ">" + esc(w) + "</option>"; }).join("") +
          "</select></div>" +
          '<div><label class="ka-lbl">📍 State Filter</label><select id="kaLbState"><option value="ALL">All States</option>' +
            statesSet.map(function (st) { return '<option value="' + esc(st) + '"' + (st === F_LB_STATE ? " selected" : "") + ">" + esc(st) + "</option>"; }).join("") +
          "</select></div>" +
          '<div><label class="ka-lbl">🎯 Min Total Marks</label><input type="number" id="kaLbMin" value="' + esc(F_LB_MIN) + '" placeholder="e.g. 40" /></div>' +
          '<div><label class="ka-lbl">🔎 Search Name / Mobile / Email</label><input type="text" id="kaLbQ" value="' + esc(F_LB_Q) + '" placeholder="Search..." /></div>' +
        "</div>" +
        '<div class="ka-tbl-wrap"><table><thead><tr><th>Rank</th><th>Player &amp; State</th><th>Mobile &amp; Email</th><th>Mon</th><th>Tue</th><th>Wed</th><th>Thu</th><th>Fri</th><th>Sat</th><th>Total</th><th>Tie-Break IST</th></tr></thead><tbody>' +
          rowsHtml +
        "</tbody></table></div>" +
      "</div>";

    body.querySelector("#kaLbWeek").onchange = function (e) { SELECTED_WEEK = e.target.value; loadAdminOverview(SELECTED_WEEK); };
    body.querySelector("#kaLbState").onchange = function (e) { F_LB_STATE = e.target.value; renderLeaderboardTab(); };
    body.querySelector("#kaLbMin").oninput = function (e) { F_LB_MIN = e.target.value; renderLeaderboardTab(); };
    body.querySelector("#kaLbQ").oninput = function (e) { F_LB_Q = e.target.value; renderLeaderboardTab(); };
  }

  // ============================================================================
  // TAB 3: DAILY SUBMISSIONS & ANTI-CHEAT AUDIT LOGS (FULL MULTI-FILTERS!)
  // ============================================================================
  function renderSubmissionsTab() {
    const body = document.getElementById("kaBody");
    const subs = Array.isArray(DATA.submissions) ? DATA.submissions : [];
    const statesSet = Array.from(new Set(subs.map(function (x) { return x.state; }).filter(Boolean))).sort();

    const filtered = subs.filter(function (s) {
      if (F_SUB_DAY !== "ALL" && s.day_name !== F_SUB_DAY) return false;
      if (F_SUB_STATE !== "ALL" && s.state !== F_SUB_STATE) return false;
      if (F_SUB_LANG !== "ALL" && s.lang !== F_SUB_LANG) return false;
      if (F_SUB_CHEAT === "FLAGGED" && s.cheat_flag === "NONE") return false;
      if (F_SUB_CHEAT === "CLEAN" && s.cheat_flag !== "NONE") return false;
      if (F_SUB_DATE && s.ist_date !== F_SUB_DATE) return false;
      if (F_SUB_Q.trim()) {
        const hay = (s.name + " " + s.mobile + " " + s.email + " " + s.state).toLowerCase();
        if (hay.indexOf(F_SUB_Q.trim().toLowerCase()) === -1) return false;
      }
      return true;
    });

    const rowsHtml = filtered.length
      ? filtered.slice(0, 150).map(function (s) {
          const flgCls = s.cheat_flag === "NONE" ? "ka-pill-ok" : "ka-pill-err";
          return (
            "<tr>" +
              "<td>" + esc(s.ist_date) + " (" + esc(s.day_name) + ")<br><span style='font-size:10.5px;color:#475569;'>" + esc(s.submitted_at_ist) + "</span></td>" +
              "<td><b>" + esc(s.name) + "</b><br><span style='font-size:11px;color:#475569;'>" + esc(s.state) + "</span></td>" +
              "<td>" + esc(s.mobile || "—") + "<br><span style='font-size:11px;color:#1E3A8A;'>" + esc(s.email) + "</span></td>" +
              "<td><b>" + esc(s.score) + " / " + esc(s.total_q) + "</b></td>" +
              "<td>" + esc(String(s.lang || "en").toUpperCase()) + "</td>" +
              '<td><span class="' + flgCls + '">' + esc(s.cheat_flag) + "</span></td>" +
            "</tr>"
          );
        }).join("")
      : '<tr><td colspan="6" style="text-align:center;padding:18px;color:#64748B;">No submissions match these filters.</td></tr>';

    body.innerHTML =
      '<div class="ka-card">' +
        '<div class="ka-ch">📋 Daily Submissions &amp; Anti-Cheat Monitor (' + filtered.length + ")</div>" +
        '<div class="ka-grid4">' +
          '<div><label class="ka-lbl">📅 Date</label><input type="date" id="kaSubDate" value="' + esc(F_SUB_DATE) + '" /></div>' +
          '<div><label class="ka-lbl">📆 Day</label><select id="kaSubDay">' +
            ["ALL", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (d) { return '<option value="' + d + '"' + (d === F_SUB_DAY ? " selected" : "") + ">" + d + "</option>"; }).join("") +
          "</select></div>" +
          '<div><label class="ka-lbl">📍 State</label><select id="kaSubState"><option value="ALL">All States</option>' +
            statesSet.map(function (st) { return '<option value="' + esc(st) + '"' + (st === F_SUB_STATE ? " selected" : "") + ">" + esc(st) + "</option>"; }).join("") +
          "</select></div>" +
          '<div><label class="ka-lbl">🌐 Language</label><select id="kaSubLang">' +
            [["ALL", "All"], ["en", "English"], ["hi", "Hindi"], ["mr", "Marathi"]].map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === F_SUB_LANG ? " selected" : "") + ">" + p[1] + "</option>"; }).join("") +
          "</select></div>" +
        "</div>" +
        '<div class="ka-grid2">' +
          '<div><label class="ka-lbl">🛡️ Anti-Cheat Status</label><select id="kaSubCheat">' +
            '<option value="ALL"' + (F_SUB_CHEAT === "ALL" ? " selected" : "") + '>All Attempts</option>' +
            '<option value="CLEAN"' + (F_SUB_CHEAT === "CLEAN" ? " selected" : "") + '>Clean Only (NONE)</option>' +
            '<option value="FLAGGED"' + (F_SUB_CHEAT === "FLAGGED" ? " selected" : "") + '>Auto-Submitted / Flagged Only</option>' +
          "</select></div>" +
          '<div><label class="ka-lbl">🔎 Search Name / Mobile / Email</label><input type="text" id="kaSubQ" value="' + esc(F_SUB_Q) + '" placeholder="Search player..." /></div>' +
        "</div>" +
        '<div class="ka-tbl-wrap"><table><thead><tr><th>Date &amp; IST Time</th><th>Player &amp; State</th><th>Mobile &amp; Email</th><th>Score</th><th>Lang</th><th>Anti-Cheat</th></tr></thead><tbody>' +
          rowsHtml +
        "</tbody></table></div>" +
      "</div>";

    body.querySelector("#kaSubDate").onchange = function (e) { F_SUB_DATE = e.target.value; renderSubmissionsTab(); };
    body.querySelector("#kaSubDay").onchange = function (e) { F_SUB_DAY = e.target.value; renderSubmissionsTab(); };
    body.querySelector("#kaSubState").onchange = function (e) { F_SUB_STATE = e.target.value; renderSubmissionsTab(); };
    body.querySelector("#kaSubLang").onchange = function (e) { F_SUB_LANG = e.target.value; renderSubmissionsTab(); };
    body.querySelector("#kaSubCheat").onchange = function (e) { F_SUB_CHEAT = e.target.value; renderSubmissionsTab(); };
    body.querySelector("#kaSubQ").oninput = function (e) { F_SUB_Q = e.target.value; renderSubmissionsTab(); };
  }

  // ============================================================================
  // TAB 4: OFFICIAL WINNER EMAIL STUDIO (AUTO-DRAFT + EDIT + SAVE + DELETE + MANUAL SEND)
  // ============================================================================
  function renderEmailsTab() {
    const body = document.getElementById("kaBody");
    const emails = Array.isArray(DATA.winner_emails) ? DATA.winner_emails : [];
    const autoOn = Boolean(DATA.config && DATA.config.auto_send_winner_email);

    const cardsHtml = emails.length
      ? emails.map(function (em, idx) {
          const isSent = em.status === "SENT_MANUAL" || em.status === "SENT_AUTO";
          const stCls = isSent ? "ka-pill-ok" : "ka-pill-warn";
          return (
            '<div class="ka-card" data-em-idx="' + idx + '">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:9px;">' +
                '<div><b>👑 Week ' + esc(em.week_id) + " Winner: " + esc(em.winner_name) + " (" + esc(em.winner_state) + ") — " + esc(em.total_marks) + " Marks</b>" +
                '<div style="font-size:11.5px;color:#475569;">' + esc(em.day_breakdown) + " • Mobile: " + esc(em.winner_mobile) + "</div></div>" +
                '<span class="' + stCls + '">' + esc(em.status) + (em.sent_at_ist ? (" • " + esc(em.sent_at_ist)) : "") + "</span>" +
              "</div>" +
              '<div class="ka-grid2">' +
                '<div><label class="ka-lbl">Recipient Email</label><input type="email" class="ka-em-to" value="' + esc(em.winner_email) + '" /></div>' +
                '<div><label class="ka-lbl">Email Subject</label><input type="text" class="ka-em-sub" value="' + esc(em.subject) + '" /></div>' +
              "</div>" +
              '<label class="ka-lbl">Official Branded HTML Email Body (Editable)</label>' +
              '<textarea rows="6" class="ka-em-html" style="font-family:monospace;font-size:11.5px;margin-bottom:8px;">' + esc(em.body_html) + "</textarea>" +
              '<label class="ka-lbl">Plain Text Fallback Body (Editable)</label>' +
              '<textarea rows="4" class="ka-em-txt" style="margin-bottom:9px;">' + esc(em.body_text) + "</textarea>" +
              '<div style="display:flex;flex-wrap:wrap;gap:7px;">' +
                '<button type="button" class="ka-btn ka-btn-ghost ka-em-prev">👁️ Preview Official Mail</button>' +
                '<button type="button" class="ka-btn ka-btn-pri ka-em-save">💾 Save Draft Edits</button>' +
                '<button type="button" class="ka-btn ka-btn-green ka-em-send">📤 ' + (isSent ? "Re-Send Official Email" : "Send Official Email Manually") + "</button>" +
                '<button type="button" class="ka-btn ka-btn-red ka-em-del">🗑️ Delete Draft</button>' +
              "</div>" +
              '<div class="ka-em-preview-box" style="display:none;margin-top:12px;border:1.5px dashed #2563EB;border-radius:12px;padding:10px;background:#F8FAFC;"></div>' +
            "</div>"
          );
        }).join("")
      : '<div class="ka-card" style="text-align:center;padding:24px;color:#475569;font-weight:700;">Abhi koi winner email draft nahi bana hai. Upar "Auto-Generate Official Winner Draft" dabayein (ya Sunday ko apne aap ban jayega).</div>';

    body.innerHTML =
      '<div class="ka-card" style="background:#EFF6FF;border-color:#93C5FD;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">' +
          '<div><b>📨 Official Winner Email Mode: ' + (autoOn ? '<span class="ka-pill-ok">AUTO-SEND ON (Sunday 12:05 AM IST)</span>' : '<span class="ka-pill-warn">MANUAL MODE (Review &amp; Send Here)</span>') + '</b><div style="font-size:11.5px;color:#334155;margin-top:3px;">Auto-Send mode ON/OFF aap Tab 1 (Live Settings) se kabhi bhi switch kar sakte hain.</div></div>' +
          '<button type="button" class="ka-btn ka-btn-gold" id="kaGenDraftBtn">⚡ Auto-Generate Winner Draft (Week ' + esc(SELECTED_WEEK) + ")</button>" +
        "</div>" +
      "</div>" +
      cardsHtml;

    body.querySelector("#kaGenDraftBtn").onclick = async function (e) {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        const res = await kbtApi({ action: "admin_email_action", op: "generate_draft", week_id: SELECTED_WEEK });
        alert((res && res.message) || "Done");
        loadAdminOverview(SELECTED_WEEK);
      } catch (err) { alert("Error: " + err.message); }
      btn.disabled = false;
    };

    Array.from(body.querySelectorAll("[data-em-idx]")).forEach(function (card) {
      const idx = parseInt(card.getAttribute("data-em-idx"), 10);
      const em = emails[idx];
      if (!em) return;

      card.querySelector(".ka-em-prev").onclick = function () {
        const box = card.querySelector(".ka-em-preview-box");
        if (box.style.display === "block") { box.style.display = "none"; return; }
        box.innerHTML = card.querySelector(".ka-em-html").value;
        box.style.display = "block";
      };

      card.querySelector(".ka-em-save").onclick = async function (e) {
        const btn = e.currentTarget;
        btn.disabled = true;
        try {
          const res = await kbtApi({
            action: "admin_email_action",
            op: "save_draft",
            row_index: em.row_index,
            winner_email: card.querySelector(".ka-em-to").value,
            subject: card.querySelector(".ka-em-sub").value,
            body_html: card.querySelector(".ka-em-html").value,
            body_text: card.querySelector(".ka-em-txt").value,
          });
          alert((res && res.message) || "Saved!");
          loadAdminOverview(SELECTED_WEEK);
        } catch (err) { alert("Error: " + err.message); }
        btn.disabled = false;
      };

      card.querySelector(".ka-em-del").onclick = async function () {
        if (!confirm("Delete this winner email draft for " + em.winner_name + "?")) return;
        try {
          await kbtApi({ action: "admin_email_action", op: "delete_draft", row_index: em.row_index });
          loadAdminOverview(SELECTED_WEEK);
        } catch (err) { alert("Error: " + err.message); }
      };

      card.querySelector(".ka-em-send").onclick = async function (e) {
        const to = card.querySelector(".ka-em-to").value;
        if (!confirm("Send official ₹1,000 winner email to " + to + " right now?")) return;
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = "⏳ Sending Official Mail...";
        try {
          // Save latest edits first, then send!
          await kbtApi({
            action: "admin_email_action",
            op: "save_draft",
            row_index: em.row_index,
            winner_email: to,
            subject: card.querySelector(".ka-em-sub").value,
            body_html: card.querySelector(".ka-em-html").value,
            body_text: card.querySelector(".ka-em-txt").value,
          });
          const res = await kbtApi({ action: "admin_email_action", op: "send_manual", row_index: em.row_index });
          alert((res && res.message) || "Sent!");
          loadAdminOverview(SELECTED_WEEK);
        } catch (err) { alert("Send error: " + err.message); }
        btn.disabled = false;
      };
    });
  }

  function openKbtAdminView() {
    const v = document.getElementById(VIEW_ID);
    const nav = document.getElementById(NAV_ID);
    if (v) v.classList.add("open");
    if (nav) nav.classList.add("active");
    loadAdminOverview(SELECTED_WEEK);
  }

  function closeKbtAdminView() {
    const v = document.getElementById(VIEW_ID);
    const nav = document.getElementById(NAV_ID);
    if (v) v.classList.remove("open");
    if (nav) nav.classList.remove("active");
  }

  function mountKbtAdmin() {
    if (!isAdminContext()) return;
    injectStyles();

    // Load default Apps Script URL from kbt_config.json if not overridden locally
    window.fetch(CONFIG_URL + "?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (cfg) {
        API_URL = getStoredApi() || String((cfg && cfg.apps_script_api_url) || "").trim();
        ADMIN_PIN = getStoredPin();
      })
      .catch(function () {
        API_URL = getStoredApi();
        ADMIN_PIN = getStoredPin();
      });

    if (!document.getElementById(VIEW_ID)) {
      const view = document.createElement("div");
      view.id = VIEW_ID;
      view.innerHTML =
        '<div class="ka-head">' +
          '<div>' +
            '<div style="font-size:17px;font-weight:900;color:#FDE047;">🏆 KBT — Kaun Banega Topper Admin Control Center</div>' +
            '<div style="font-size:11.5px;color:#CBD5E1;font-weight:600;margin-top:2px;">Live Schedule, Timer, Questions, Gmail Login, Multi-Filter Rankings &amp; Official Winner Email Studio</div>' +
          "</div>" +
          '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
            '<button type="button" class="ka-btn ka-btn-ghost" id="kaRefreshAll">↻ Refresh</button>' +
            '<button type="button" class="ka-btn ka-btn-ghost" id="kaConnEdit">🔐 API / PIN</button>' +
            '<button type="button" class="ka-btn ka-btn-red" id="kaCloseView">✕ Back to Admin</button>' +
          "</div>" +
        "</div>" +
        '<div class="ka-tabs">' +
          '<button type="button" class="ka-tab active" data-tab="SETTINGS">⚙️ Live Settings &amp; Controls</button>' +
          '<button type="button" class="ka-tab" data-tab="LEADERBOARD">🏆 Weekly Leaderboard</button>' +
          '<button type="button" class="ka-tab" data-tab="SUBMISSIONS">📋 Daily Submissions &amp; Anti-Cheat</button>' +
          '<button type="button" class="ka-tab" data-tab="EMAILS">📧 Official Winner Email Studio</button>' +
        "</div>" +
        '<div id="kaBody"></div>';
      document.body.appendChild(view);

      view.querySelector("#kaCloseView").onclick = closeKbtAdminView;
      view.querySelector("#kaRefreshAll").onclick = function () { loadAdminOverview(SELECTED_WEEK); };
      view.querySelector("#kaConnEdit").onclick = function () { renderConnectScreen(""); };
      Array.from(view.querySelectorAll(".ka-tab")).forEach(function (t) {
        t.onclick = function () {
          ACTIVE_TAB = t.getAttribute("data-tab") || "SETTINGS";
          renderCurrentTab();
        };
      });
    }

    function attachSidebarBtn() {
      if (document.getElementById(NAV_ID)) return;
      const anchor = findSidebarAnchor();
      if (!anchor) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = NAV_ID;
      btn.innerHTML = '<span>🏆 KBT Topper Admin</span><span style="background:#FACC15;color:#0F172A;font-size:10px;font-weight:900;padding:2px 6px;border-radius:99px;">LIVE</span>';
      anchor.insertAdjacentElement("afterend", btn);
      btn.onclick = function (e) { e.preventDefault(); e.stopPropagation(); openKbtAdminView(); };
    }

    attachSidebarBtn();
    setTimeout(attachSidebarBtn, 700);
    setTimeout(attachSidebarBtn, 1800);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountKbtAdmin);
  } else {
    mountKbtAdmin();
  }
})();
