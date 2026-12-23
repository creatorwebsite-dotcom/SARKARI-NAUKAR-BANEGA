/**
 * Sarkari Naukar Banega — Lightweight GA4 & Live Visitor Tracker (v1.0)
 * Upload to GitHub repo root as: snb_analytics_tracker.js
 * Zero lag: loads in browser idle time; auto-adapts to .github.io, .com, or .in;
 * automatically ignores Admin Panel visits so owner testing never skews real stats.
 */
(function () {
  "use strict";

  if (window.__SNB_ANALYTICS_TRACKER_LOADED__) return;
  window.__SNB_ANALYTICS_TRACKER_LOADED__ = true;

  const CONFIG_URL = "./snb_analytics_config.json";
  const SESSION_KEY = "snb_visitor_sid_v1";

  function isAdminVisit() {
    const p = (window.location.pathname || "").toLowerCase();
    const q = (window.location.search || "").toLowerCase();
    const t = (document.title || "").toLowerCase();
    return p.indexOf("admin") !== -1 || q.indexOf("admin=1") !== -1 || t.indexOf("admin") !== -1;
  }

  function getSessionId() {
    try {
      let sid = sessionStorage.getItem(SESSION_KEY);
      if (!sid) {
        sid = "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
        sessionStorage.setItem(SESSION_KEY, sid);
      }
      return sid;
    } catch (e) {
      return "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6);
    }
  }

  function getCleanPagePath() {
    let p = window.location.pathname || "/";
    p = p.replace(/\/index\.html$/i, "/");
    return p.slice(0, 140);
  }

  function loadGA4(measurementId) {
    if (!/^G-[A-Z0-9]{6,16}$/i.test(measurementId)) return;
    if (document.getElementById("snbGtagScript")) return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", measurementId, {
      anonymize_ip: true,
      page_path: getCleanPagePath(),
      page_title: document.title || "Sarkari Naukar Banega",
    });

    const s = document.createElement("script");
    s.id = "snbGtagScript";
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(measurementId);
    document.head.appendChild(s);

    // Lightweight custom event tracking for key student tools
    document.addEventListener("click", function (ev) {
      const target = ev.target && ev.target.closest ? ev.target.closest("button, a") : null;
      if (!target || typeof window.gtag !== "function") return;
      const txt = (target.textContent || "").replace(/\s+/g, " ").trim();
      if (target.id === "snbCoBtn") {
        window.gtag("event", "cutoff_estimate_click", { event_category: "tools" });
      } else if (target.classList && target.classList.contains("snb-seo-card")) {
        window.gtag("event", "trending_update_open", { event_category: "seo", event_label: txt.slice(0, 80) });
      }
    }, true);
  }

  function sendLiveCounterHit(apiUrl) {
    if (!apiUrl || apiUrl.indexOf("https://") !== 0) return;
    const sid = getSessionId();
    const page = getCleanPagePath();
    const ref = (document.referrer || "direct").slice(0, 100);
    const sep = apiUrl.indexOf("?") === -1 ? "?" : "&";
    const pingUrl =
      apiUrl + sep +
      "action=hit" +
      "&sid=" + encodeURIComponent(sid) +
      "&page=" + encodeURIComponent(page) +
      "&host=" + encodeURIComponent(window.location.hostname || "") +
      "&ref=" + encodeURIComponent(ref);

    try {
      window.fetch(pingUrl, { method: "GET", mode: "no-cors", keepalive: true, cache: "no-store" }).catch(function () {});
    } catch (e) {}
  }

  function bootTracker() {
    if (isAdminVisit()) return;

    window.fetch(CONFIG_URL, { cache: "default" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (!cfg || typeof cfg !== "object") return;
        const gaId = String(cfg.ga4_measurement_id || "").trim();
        const counterUrl = String(cfg.live_counter_api_url || "").trim();
        if (gaId) loadGA4(gaId);
        if (counterUrl) sendLiveCounterHit(counterUrl);
      })
      .catch(function () {});
  }

  function schedule() {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(bootTracker, { timeout: 2000 });
    } else {
      setTimeout(bootTracker, 600);
    }
  }

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true });
  }
})();
