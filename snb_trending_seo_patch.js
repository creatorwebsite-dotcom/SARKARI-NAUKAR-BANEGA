/**
 * Sarkari Naukar Banega — Lightweight Auto-Domain SEO & Trending Strip Plug-In (v1.0)
 * Upload to GitHub repo root as: snb_trending_seo_patch.js
 * Zero lag: runs strictly in idle time after homepage renders; auto-adapts to .github.io, .com, or .in!
 */
(function () {
  "use strict";

  if (window.__SNB_SEO_PATCH_LOADED__) return;
  window.__SNB_SEO_PATCH_LOADED__ = true;

  const DATA_URL = "./trending_seo_data.json";
  const STRIP_ID = "snbLiveTrendingSeoStrip";
  const STYLE_ID = "snbLiveTrendingSeoStyle";
  const LD_ID = "snbDynamicHomeJsonLd";

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  // Automatically computes live canonical base URL on .github.io, .com, OR .in with ZERO hardcoding!
  function getLiveBaseUrl() {
    const loc = window.location;
    let dirPath = loc.pathname || "/";
    if (dirPath.endsWith("/index.html")) {
      dirPath = dirPath.slice(0, -10);
    } else if (!dirPath.endsWith("/")) {
      const idx = dirPath.lastIndexOf("/");
      dirPath = idx >= 0 ? dirPath.slice(0, idx + 1) : "/";
    }
    return loc.origin + dirPath.replace(/\/+$/, "");
  }

  function syncHeadCanonicalAndSchema(pages) {
    const baseUrl = getLiveBaseUrl();
    const homeUrl = baseUrl + "/";

    // Keep <link rel="canonical"> automatically synced to active domain (.github.io -> .com/.in)
    let canon = document.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement("link");
      canon.setAttribute("rel", "canonical");
      document.head.appendChild(canon);
    }
    canon.setAttribute("href", homeUrl);

    // Inject lightweight WebSite + ItemList JSON-LD for Googlebot discovery
    const itemList = (pages || []).slice(0, 12).map(function (p, idx) {
      return {
        "@type": "ListItem",
        position: idx + 1,
        name: p.seo_title,
        url: baseUrl + "/updates/" + p.slug + ".html",
      };
    });

    const graph = [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Sarkari Naukar Banega",
        url: homeUrl,
      },
    ];
    if (itemList.length) {
      graph.push({
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Latest Trending Results, Admit Cards, Jobs & Cut-Offs",
        itemListElement: itemList,
      });
    }

    let ld = document.getElementById(LD_ID);
    if (!ld) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = LD_ID;
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(graph);
  }

  function injectLightweightStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #${STRIP_ID} {
        max-width: 1120px;
        margin: 14px auto 22px auto;
        padding: 14px;
        background: #FFFFFF;
        border: 1.4px solid #CBD5E1;
        border-radius: 16px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
        box-shadow: 0 3px 12px rgba(15, 23, 42, 0.05);
      }
      #${STRIP_ID} .snb-seo-hd {
        display: flex; align-items: center; justify-content: space-between;
        flex-wrap: wrap; gap: 6px; margin-bottom: 10px;
        padding-bottom: 8px; border-bottom: 1.5px solid #E2E8F0;
      }
      #${STRIP_ID} .snb-seo-title {
        font-size: 14.5px; font-weight: 900; color: #1E1B4B;
      }
      #${STRIP_ID} .snb-seo-ts {
        font-size: 11px; font-weight: 700; color: #475569;
      }
      #${STRIP_ID} .snb-seo-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 8px;
      }
      #${STRIP_ID} a.snb-seo-card {
        display: block; text-decoration: none;
        padding: 10px 11px; border-radius: 11px;
        background: #F8FAFC; border: 1px solid #E2E8F0;
        color: #0F172A; transition: border-color 0.15s ease;
      }
      #${STRIP_ID} a.snb-seo-card:hover {
        border-color: #3B4CCA;
      }
      #${STRIP_ID} .snb-seo-cat {
        display: inline-block; font-size: 10.5px; font-weight: 800;
        padding: 2px 7px; border-radius: 99px;
        background: #EEF2FF; color: #3730A3; margin-bottom: 5px;
      }
      #${STRIP_ID} .snb-seo-cat.hot {
        background: #FEF3C7; color: #92400E;
      }
      #${STRIP_ID} .snb-seo-name {
        display: block; font-size: 12.8px; font-weight: 700; line-height: 1.35;
      }
    `;
    document.head.appendChild(s);
  }

  function renderLightweightTrendingStrip(data) {
    const pages = Array.isArray(data && data.trending_pages) ? data.trending_pages : [];
    syncHeadCanonicalAndSchema(pages);
    if (!pages.length || document.getElementById(STRIP_ID)) return;

    injectLightweightStyles();

    const sec = document.createElement("section");
    sec.id = STRIP_ID;
    sec.setAttribute("aria-label", "Trending Exam Updates");

    const cardsHtml = pages.slice(0, 10).map(function (p) {
      const catCls = p.in_last_2_hours ? "snb-seo-cat hot" : "snb-seo-cat";
      const label = p.in_last_2_hours ? ("🔥 " + p.category) : p.category;
      return (
        '<a class="snb-seo-card" href="' + esc(p.rel_url) + '">' +
          '<span class="' + catCls + '">' + esc(label) + "</span>" +
          '<span class="snb-seo-name">' + esc(p.seo_title) + "</span>" +
        "</a>"
      );
    }).join("");

    sec.innerHTML =
      '<div class="snb-seo-hd">' +
        '<div class="snb-seo-title">📈 Trending Today: Results, Admit Cards, Jobs &amp; Cut-Offs</div>' +
        '<div class="snb-seo-ts">Updated: ' + esc(data.last_synced_ist || "") + "</div>" +
      "</div>" +
      '<div class="snb-seo-grid">' + cardsHtml + "</div>";

    const footer = document.querySelector("footer");
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(sec, footer);
    } else if (document.body) {
      document.body.appendChild(sec);
    }
  }

  function bootIdle() {
    // Only run on public site (skip standalone Admin Panel pages)
    if (/adminpanel/i.test(window.location.pathname || "")) return;

    window.fetch(DATA_URL, { cache: "default" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { if (data) renderLightweightTrendingStrip(data); })
      .catch(function () {});
  }

  function schedule() {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(bootIdle, { timeout: 2200 });
    } else {
      setTimeout(bootIdle, 700);
    }
  }

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true });
  }
})();
