/* ============================================================================
 * Sarkari Naukar Banega — Admin Panel Live Health & Dedup Report Widget (v1.0)
 * File: snb_admin_live_health_widget.js
 * - 100% Read-Only, zero impact on index.html or existing admin.html styles
 * - Reads: ./snb_live_health_report.json + ./snb_live_dedup_report.json
 * - Shows color-coded Live Health Score, Manual Alerts (Red/Amber),
 *   Auto-Healed Fixes (Green), and Merged Duplicates (Blue)
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SNB_ADMIN_LIVE_HEALTH_WIDGET_V1__) return;
  window.__SNB_ADMIN_LIVE_HEALTH_WIDGET_V1__ = true;

  var ROOT_ID = "snbAdminLiveHealthWidget";
  var STYLE_ID = "snbAdminLiveHealthWidgetCss";
  var ACTIVE_TAB = "alerts"; // "alerts" | "healed" | "dedup"
  var IS_COLLAPSED = false;
  var LAST_HEALTH = null;
  var LAST_DEDUP = null;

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
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = [
      "#" + ROOT_ID + " {",
      "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
      "  background: #ffffff; color: #0f172a; border: 1.5px solid #0f766e;",
      "  border-radius: 12px; margin: 12px auto; max-width: 1080px;",
      "  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08); overflow: hidden; box-sizing: border-box;",
      "}",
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
      ".snb-lh-pills {",
      "  display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 10px;",
      "}",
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
      ".snb-lh-item-top {",
      "  display: flex; align-items: flex-start; justify-content: space-between; gap: 8px;",
      "}",
      ".snb-lh-item-title { font-size: 12.2px; font-weight: 800; color: #0f172a; line-height: 1.3; }",
      ".snb-lh-copy {",
      "  flex-shrink: 0; border: 1px solid #cbd5e1; background: #ffffff; color: #334155;",
      "  font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 6px; cursor: pointer;",
      "}",
      ".snb-lh-badges { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }",
      ".snb-lh-badge {",
      "  font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 999px;",
      "}",
      ".snb-lh-badge.cat { background: #e2e8f0; color: #1e293b; }",
      ".snb-lh-badge.red { background: #fee2e2; color: #991b1b; }",
      ".snb-lh-badge.amber { background: #fef3c7; color: #92400e; }",
      ".snb-lh-badge.green { background: #dcfce7; color: #166534; }",
      ".snb-lh-badge.blue { background: #dbeafe; color: #1e40af; }",
      ".snb-lh-empty {",
      "  text-align: center; padding: 16px 10px; font-size: 12px; font-weight: 700;",
      "  color: #475569; background: #f8fafc; border-radius: 9px; border: 1px dashed #cbd5e1;",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function ensureContainer() {
    var existing = document.getElementById(ROOT_ID);
    if (existing) return existing;

    var box = document.createElement("div");
    box.id = ROOT_ID;

    var anchor =
      document.getElementById("snbTrendingBoxAdminCard") ||
      document.querySelector("header, nav, .admin-header, .topbar");

    if (anchor && anchor.parentNode) {
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
    } else if (document.body.firstChild) {
      document.body.insertBefore(box, document.body.firstChild);
    } else {
      document.body.appendChild(box);
    }
    return box;
  }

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
    var root = ensureContainer();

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
        "<span>Audit Time: " + esc(h.duration_seconds || 0) + "s &bull; Read-Only</span>" +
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

  function init() {
    loadReports();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
