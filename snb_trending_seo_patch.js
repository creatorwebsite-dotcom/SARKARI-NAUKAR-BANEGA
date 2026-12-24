/**
 * Sarkari Naukar Banega — Head-Only Invisible SEO & Canonical Plug-In (v2.0)
 * Upload to GitHub repo root as: snb_trending_seo_patch.js
 * STRICT RULE: NEVER renders any visible "Trending Today" box on the public website!
 * Keeps ONLY lightweight invisible <link rel="canonical"> + JSON-LD in <head> for Googlebot,
 * auto-adapting between .github.io and future .com / .in domains with 0ms UI lag.
 */
(function () {
  "use strict";

  if (window.__SNB_SEO_PATCH_V2__) return;
  window.__SNB_SEO_PATCH_V2__ = true;
  window.__SNB_SEO_PATCH_LOADED__ = true;

  const DATA_URL = "./trending_seo_data.json";
  const OLD_STRIP_ID = "snbLiveTrendingSeoStrip";
  const LD_ID = "snbDynamicHomeJsonLd";

  function removeAnyLegacyVisibleStrip() {
    const old = document.getElementById(OLD_STRIP_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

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

  function syncHeadOnlySeo(pages) {
    removeAnyLegacyVisibleStrip();
    const baseUrl = getLiveBaseUrl();
    const homeUrl = baseUrl + "/";

    let canon = document.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement("link");
      canon.setAttribute("rel", "canonical");
      document.head.appendChild(canon);
    }
    canon.setAttribute("href", homeUrl);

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
        name: "Latest Results, Admit Cards, Jobs & Cut-Offs",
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

  function bootIdle() {
    removeAnyLegacyVisibleStrip();
    if (/admin/i.test(window.location.pathname || "")) return;

    window.fetch(DATA_URL, { cache: "default" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        const pages = Array.isArray(data && data.trending_pages) ? data.trending_pages : [];
        syncHeadOnlySeo(pages);
      })
      .catch(function () {
        syncHeadOnlySeo([]);
      });
  }

  function schedule() {
    removeAnyLegacyVisibleStrip();
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(bootIdle, { timeout: 2200 });
    } else {
      setTimeout(bootIdle, 600);
    }
  }

  if (document.readyState === "complete") {
    schedule();
  } else {
    window.addEventListener("load", schedule, { once: true });
  }
})();
