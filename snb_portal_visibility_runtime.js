/**
 * Sarkari Naukar Banega — Portal Screen & Post-Section Visibility Runtime v1.0
 * ============================================================================
 * Ultra-lightweight external script for index.html (ZERO bloat in index.html!).
 *
 * Add ONLY 1 line before </body> in index.html:
 *   <script>(function(){var s=document.createElement("script");s.src="./snb_portal_visibility_runtime.js?t="+Math.floor(Date.now()/120000);s.defer=true;document.body.appendChild(s);})();</script>
 *
 * Capabilities:
 *   1. Main Screen Hide/Show Master Control (synced via snb_visibility_config.json + instant BroadcastChannel):
 *        - hidden_main_elements[key] === true  -> HIDE on main screen
 *        - hidden_main_elements[key] === false -> SHOW on main screen (default)
 *   2. Per-Post 6-Section Visibility Control (ALL 6 VISIBLE by default on auto-published & manual posts):
 *        - visible_sections[sec] === true  (default) -> SHOW inside that post
 *        - visible_sections[sec] === false           -> HIDE inside that post
 *   3. Public Post Cleanliness Sanitizer:
 *        - Ensures zero leaked internal scraper/AI/news-aggregator tags appear on public screens.
 *   4. Future-Proof Auto-Discovery Engine:
 *        - Auto-detects any new tools, boxes, widgets, or buttons added to index.html so they
 *          automatically appear in Admin Panel's "Screen Visibility Control".
 */
(function () {
  "use strict";

  if (window.__SNB_VISIBILITY_RUNTIME_V1__) return;
  window.__SNB_VISIBILITY_RUNTIME_V1__ = true;

  if (/admin/i.test(window.location.pathname || "")) return;

  const CFG_URL = "./snb_visibility_config.json";
  const LS_CFG_KEY = "snb_visibility_config_live_v1";
  const LS_DISCOVERED_KEY = "snb_discovered_main_elements_v1";
  const LS_MANUAL_POSTS_KEY = "snb_manual_instant_posts_v1";
  const STYLE_ID = "snbVisibilityRuntimeCss";
  const HIDE_CLASS = "snb-vis-hidden-by-admin";
  const SEC_HIDE_CLASS = "snb-sec-hidden-by-admin";

  // EXACT 6 PER-POST SECTIONS (All TRUE / Visible by default!)
  const POST_SECTION_DEFS = [
    {
      key: "qualification",
      label: "POST-WISE QUALIFICATION & ELIGIBILITY",
      patterns: [
        /POST[-\s]*WISE\s+QUALIFICATION/i,
        /QUALIFICATION\s*(&|AND)\s*ELIGIBILITY/i,
        /EDUCATIONAL\s+QUALIFICATION/i
      ]
    },
    {
      key: "selection",
      label: "SELECTION PROCESS STAGES",
      patterns: [
        /SELECTION\s+PROCESS(\s+STAGES)?/i,
        /RECRUITMENT\s+STAGES/i,
        /CHAYAN\s+PRAKRIYA/i
      ]
    },
    {
      key: "exam_pattern",
      label: "EXAM PATTERN & MARKING SCHEME",
      patterns: [
        /EXAM\s+PATTERN\s*(&|AND)\s*MARKING/i,
        /EXAM\s+PATTERN/i,
        /MARKING\s+SCHEME/i
      ]
    },
    {
      key: "highlights",
      label: "KEY MARKING & EXAM HIGHLIGHTS",
      patterns: [
        /KEY\s+MARKING\s*(&|AND)\s*EXAM\s+HIGHLIGHTS/i,
        /EXAM\s+HIGHLIGHTS/i,
        /KEY\s+HIGHLIGHTS/i
      ]
    },
    {
      key: "roadmap_90",
      label: "90-DAY MASTER PREPARATION TO-DO ROADMAP",
      patterns: [
        /90[-\s]*DAY\s+MASTER\s+PREPARATION/i,
        /90[-\s]*DAY.*ROADMAP/i,
        /MASTER\s+PREPARATION\s+TO[-\s]*DO/i
      ]
    },
    {
      key: "revision_30",
      label: "FINAL 30-DAY ADMIT CARD REVISION & EXAM HALL TO-DO LIST",
      patterns: [
        /FINAL\s+30[-\s]*DAY\s+ADMIT\s+CARD/i,
        /30[-\s]*DAY.*REVISION/i,
        /EXAM\s+HALL\s+TO[-\s]*DO\s+LIST/i
      ]
    }
  ];

  // BUILT-IN MAIN SCREEN REGISTRY (Covers all existing homepage widgets, buttons, categories, tools, books, KBT, social & legal!)
  const MAIN_ELEMENT_MATCHERS = {
    // Top Header & Filter Controls
    "top_breaking_ticker": { text: ["BREAKING NEWS"], maxLen: 900, tagHint: "div,section,marquee" },
    "top_language_btn": { selector: "select[id*='lang' i], button[id*='lang' i]", textExact: ["ENGLISH", "HINDI", "MARATHI"], tagHint: "select,button" },
    "top_state_filter": { selector: "select[id*='state' i]", text: ["ALL STATES"], maxLen: 260, tagHint: "select,div" },
    "top_job_filter": { selector: "select[id*='job' i], select[id*='cat' i]", text: ["ALL JOBS"], maxLen: 260, tagHint: "select,div" },
    "top_streak_banner": { text: ["STREAK:", "REMAINING", "UNLOCK PREMIUM"], maxLen: 240, tagHint: "div,button,a" },
    "top_eligible_btn": { text: ["CHECK MY ELIGIBLE JOBS"], maxLen: 140, tagHint: "button,a,div" },
    "top_closing_soon_btn": { text: ["CLOSING SOON ALERT"], maxLen: 140, tagHint: "button,a,div" },
    "top_search_bar": { selector: "input[type='search'], input[placeholder*='Search for Job' i], input[id*='search' i]", wrapClosest: "form,.search-box,.search-wrap", maxLen: 220 },
    "top_trending_forms": { text: ["TRENDING FORMS"], maxLen: 900, tagHint: "section,div" },
    "top_theme_btn": { text: ["OFFICIAL TEAL", "DARK MODE", "THEME"], maxLen: 80, tagHint: "button,select,div" },

    // Core Category Boxes (6+ Categories)
    "cat_latest_jobs": { heading: "LATEST JOBS", maxLen: 3800, tagHint: "section,div,article" },
    "cat_result": { heading: "RESULT", maxLen: 3800, tagHint: "section,div,article" },
    "cat_admit_card": { heading: "ADMIT CARD", maxLen: 3800, tagHint: "section,div,article" },
    "cat_answer_key": { heading: "ANSWER KEY", maxLen: 3800, tagHint: "section,div,article" },
    "cat_syllabus": { heading: "SYLLABUS", maxLen: 3800, tagHint: "section,div,article" },
    "cat_admission": { heading: "ADMISSION", maxLen: 3800, tagHint: "section,div,article" },
    "cat_cutoff": { heading: "CUT-OFF", maxLen: 3800, tagHint: "section,div,article" },
    "cat_exam_analysis": { heading: "EXAM ANALYSIS", maxLen: 3800, tagHint: "section,div,article" },

    // KBT, Books & Study Hubs
    "hub_kbt_card": { selector: "#snbKbtToolsCard" },
    "hub_two_aspirants_book": { text: ["TWO ASPIRANTS, ONE SEAT"], maxLen: 500, tagHint: "button,a,div,section" },
    "hub_books_vip": { text: ["10 BOOKS", "BOOKS & VIP", "E-BOOKS", "PREPARATION BOOKS"], maxLen: 2200, tagHint: "section,div" },
    "hub_daily_gk": { text: ["DAILY 10 GK", "DAILY GK", "CURRENT AFFAIRS QUIZ"], maxLen: 1800, tagHint: "section,div,button,a" },
    "hub_editorial_digest": { text: ["EDITORIAL DIGEST", "DAILY EDITORIAL"], maxLen: 1800, tagHint: "section,div,button,a" },

    // Useful Tools & Preparation Hub (Master Box + Individual 8+ Tools)
    "tools_hub_master": { textAll: ["USEFUL TOOLS", "PREPARATION HUB"], maxLen: 2800, tagHint: "section,div,article" },
    "tool_photo_resize": { text: ["PHOTO RESIZE", "IMAGE RESIZER", "PHOTO & SIGNATURE"], maxLen: 220, tagHint: "button,a,div" },
    "tool_signature_resize": { text: ["SIGNATURE RESIZE", "SIGN RESIZE"], maxLen: 220, tagHint: "button,a,div" },
    "tool_age_calculator": { text: ["AGE CALCULATOR"], maxLen: 220, tagHint: "button,a,div" },
    "tool_pdf_tools": { text: ["PDF MERGE", "PDF COMPRESS", "PDF TOOL", "IMAGE TO PDF"], maxLen: 220, tagHint: "button,a,div" },
    "tool_cutoff_predictor": { text: ["CUT-OFF PREDICTOR", "CUTOFF PREDICTOR"], maxLen: 220, tagHint: "button,a,div" },
    "tool_eligible_finder": { text: ["ELIGIBLE JOBS FINDER", "ELIGIBILITY CHECKER"], maxLen: 220, tagHint: "button,a,div" },
    "tool_exam_tracker": { text: ["EXAM TRACKER", "EXAM CALENDAR", "MASTER TRACKER"], maxLen: 220, tagHint: "button,a,div" },
    "tool_typing_autofill": { text: ["AUTO-FILL", "TYPING TEST", "RESUME", "FORM FILL"], maxLen: 220, tagHint: "button,a,div" },

    // Social Media, Ads & Legal/Footer
    "social_bar_all": { text: ["JOIN WHATSAPP", "JOIN TELEGRAM", "FOLLOW US", "SOCIAL CHANNELS"], maxLen: 1200, tagHint: "section,div" },
    "social_whatsapp": { selector: "a[href*='whatsapp.com' i], a[href*='wa.me' i]", text: ["WHATSAPP"], maxLen: 160, tagHint: "a,button" },
    "social_telegram": { selector: "a[href*='t.me' i], a[href*='telegram' i]", text: ["TELEGRAM"], maxLen: 160, tagHint: "a,button" },
    "social_youtube": { selector: "a[href*='youtube.com' i], a[href*='youtu.be' i]", text: ["YOUTUBE"], maxLen: 160, tagHint: "a,button" },
    "social_instagram": { selector: "a[href*='instagram.com' i]", text: ["INSTAGRAM"], maxLen: 160, tagHint: "a,button" },
    "ads_sponsors": { selector: "[class*='ad-slot' i], [id*='sponsor' i], [data-snb-ad]", text: ["SPONSORED", "ADVERTISEMENT"], maxLen: 500, tagHint: "div,section,aside" },
    "legal_disclaimer": { text: ["DISCLAIMER"], maxLen: 1600, tagHint: "section,div,footer,p" },
    "legal_footer": { selector: "footer", maxLen: 4000 }
  };

  let LIVE_CFG = {
    hidden_main_elements: {},
    custom_main_selectors: [],
    discovered_elements: [],
    post_section_overrides: {}
  };

  let APPLY_DEBOUNCE = null;

  function normKey(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
  }

  function injectRuntimeCss() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      .${HIDE_CLASS} { display: none !important; visibility: hidden !important; }
      .${SEC_HIDE_CLASS} { display: none !important; }
    `;
    document.head.appendChild(st);
  }

  function loadLocalOverrideCfg() {
    try {
      const raw = localStorage.getItem(LS_CFG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (e) {}
    return null;
  }

  function mergeConfig(remoteCfg, localCfg) {
    const out = {
      hidden_main_elements: {},
      custom_main_selectors: [],
      discovered_elements: [],
      post_section_overrides: {}
    };
    const srcs = [remoteCfg, localCfg].filter(Boolean);
    // If both have timestamps, prefer newer on conflicts while merging
    srcs.sort(function (a, b) {
      return String(a.updated_at_ist || "").localeCompare(String(b.updated_at_ist || ""));
    });
    srcs.forEach(function (src) {
      if (src.hidden_main_elements && typeof src.hidden_main_elements === "object") {
        Object.assign(out.hidden_main_elements, src.hidden_main_elements);
      }
      if (src.post_section_overrides && typeof src.post_section_overrides === "object") {
        Object.assign(out.post_section_overrides, src.post_section_overrides);
      }
      if (Array.isArray(src.custom_main_selectors)) {
        out.custom_main_selectors = src.custom_main_selectors;
      }
      if (Array.isArray(src.discovered_elements)) {
        out.discovered_elements = src.discovered_elements;
      }
    });
    return out;
  }

  // ============================================================================
  // INNERMOST DOM FINDER FOR MAIN SCREEN ELEMENTS
  // ============================================================================
  function findTargetNodesForKey(key) {
    const spec = MAIN_ELEMENT_MATCHERS[key];
    const results = [];

    if (!spec) {
      // Check custom selectors or auto-discovered elements
      const custom = (LIVE_CFG.custom_main_selectors || []).find(function (c) { return c && c.key === key; });
      if (custom && custom.selector) {
        try {
          document.querySelectorAll(custom.selector).forEach(function (el) { results.push(el); });
        } catch (e) {}
        return results;
      }
      const disc = (LIVE_CFG.discovered_elements || []).find(function (d) { return d && d.key === key; });
      if (disc && disc.selector) {
        try {
          document.querySelectorAll(disc.selector).forEach(function (el) { results.push(el); });
        } catch (e) {}
      }
      return results;
    }

    if (spec.selector) {
      try {
        document.querySelectorAll(spec.selector).forEach(function (el) {
          if (el.closest("#snbKbtStageModal")) return;
          if (spec.wrapClosest) {
            const w = el.closest(spec.wrapClosest);
            results.push(w || el);
          } else {
            results.push(el);
          }
        });
      } catch (e) {}
    }
    if (results.length) return results;

    const tags = spec.tagHint || "section,div,article,button,a,select";
    const candidates = Array.from(document.querySelectorAll(tags));
    const maxLen = spec.maxLen || 2200;

    if (spec.heading) {
      const hTarget = spec.heading.toUpperCase();
      let best = null;
      let bestLen = Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el === document.body || el.closest("#snbKbtStageModal")) continue;
        const headEl = el.querySelector("h1,h2,h3,h4,.card-header,.box-title,[class*='head' i],[class*='title' i]");
        if (!headEl) continue;
        const hTxt = (headEl.textContent || "").trim().toUpperCase();
        if (hTxt.indexOf(hTarget) !== -1 && hTxt.length < hTarget.length + 22) {
          const fullLen = (el.textContent || "").length;
          if (fullLen >= 20 && fullLen < maxLen && fullLen < bestLen) {
            best = el;
            bestLen = fullLen;
          }
        }
      }
      if (best) return [best];
    }

    if (spec.textAll && spec.textAll.length) {
      let best = null;
      let bestLen = Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el === document.body || el.closest("#snbKbtStageModal")) continue;
        const txt = (el.textContent || "").toUpperCase();
        if (txt.length > maxLen) continue;
        const ok = spec.textAll.every(function (kw) { return txt.indexOf(kw.toUpperCase()) !== -1; });
        if (ok && txt.length < bestLen) {
          best = el;
          bestLen = txt.length;
        }
      }
      if (best) return [best];
    }

    if (spec.text && spec.text.length) {
      let best = null;
      let bestLen = Infinity;
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el === document.body || el.closest("#snbKbtStageModal")) continue;
        const txt = (el.textContent || "").trim().toUpperCase();
        if (!txt || txt.length > maxLen) continue;
        const matched = spec.text.some(function (kw) { return txt.indexOf(kw.toUpperCase()) !== -1; });
        if (matched && txt.length < bestLen) {
          best = el;
          bestLen = txt.length;
        }
      }
      if (best) return [best];
    }

    if (spec.textExact && spec.textExact.length) {
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el.closest("#snbKbtStageModal")) continue;
        const txt = (el.textContent || "").trim().toUpperCase();
        if (spec.textExact.some(function (kw) { return txt === kw || txt.indexOf(kw) === 0 && txt.length < 40; })) {
          results.push(el);
        }
      }
    }

    return results;
  }

  function applyMainScreenVisibility() {
    // First clear previous managed hides so unticked items reappear instantly!
    document.querySelectorAll("." + HIDE_CLASS).forEach(function (el) {
      el.classList.remove(HIDE_CLASS);
    });

    const hiddenMap = LIVE_CFG.hidden_main_elements || {};
    Object.keys(hiddenMap).forEach(function (key) {
      if (hiddenMap[key] !== true) return; // Only TICKED (true) = HIDE!
      const nodes = findTargetNodesForKey(key);
      nodes.forEach(function (el) {
        el.classList.add(HIDE_CLASS);
      });
    });
  }

  // ============================================================================
  // PER-POST 6-SECTION VISIBILITY ENGINE
  // Default: ALL 6 VISIBLE (true). Only hides sections explicitly set to false!
  // ============================================================================
  function detectOpenPostIdentifier() {
    // 1. Check URL query/hash params (?post=..., ?id=..., #post-...)
    const params = new URLSearchParams(window.location.search || "");
    const idCandidates = [];
    ["id", "post", "slug", "post_id", "job"].forEach(function (k) {
      const v = params.get(k);
      if (v) idCandidates.push(v, normKey(v));
    });

    // 2. Check open post modal or detail view heading
    const modalSels = [
      "[id*='postModal' i]", "[id*='detailModal' i]", "[class*='post-modal' i]",
      "[class*='detail-view' i]", "[class*='job-detail' i]", "article", "main"
    ];
    for (let i = 0; i < modalSels.length; i++) {
      const box = document.querySelector(modalSels[i]);
      if (!box || box.offsetParent === null) continue;
      const dataId = box.getAttribute("data-post-id") || box.getAttribute("data-slug");
      if (dataId) idCandidates.push(dataId, normKey(dataId));
      const h = box.querySelector("h1, h2, .post-title, [class*='modal-title' i]");
      if (h && (h.textContent || "").trim().length > 6) {
        const titleTxt = h.textContent.trim();
        idCandidates.push(titleTxt, normKey(titleTxt));
      }
    }
    return idCandidates.filter(Boolean);
  }

  function resolvePostSectionMap(idCandidates) {
    const overrides = LIVE_CFG.post_section_overrides || {};
    // Try exact match first, then normalized key match
    for (let i = 0; i < idCandidates.length; i++) {
      const cand = idCandidates[i];
      if (overrides[cand] && typeof overrides[cand] === "object") return overrides[cand];
      const nk = normKey(cand);
      if (overrides[nk] && typeof overrides[nk] === "object") return overrides[nk];
    }
    // Partial slug/title match fallback
    const keys = Object.keys(overrides);
    for (let j = 0; j < keys.length; j++) {
      const ok = keys[j];
      if (ok.length < 8) continue;
      for (let i = 0; i < idCandidates.length; i++) {
        const nc = normKey(idCandidates[i]);
        if (nc && (nc.indexOf(ok) !== -1 || ok.indexOf(nc) !== -1)) {
          return overrides[ok];
        }
      }
    }
    return null; // Default: show ALL 6 sections!
  }

  function applyPerPostSectionVisibility() {
    // Always restore first so toggling back to TICKED shows immediately
    document.querySelectorAll("." + SEC_HIDE_CLASS).forEach(function (el) {
      el.classList.remove(SEC_HIDE_CLASS);
    });

    const idCands = detectOpenPostIdentifier();
    if (!idCands.length) return;
    const secMap = resolvePostSectionMap(idCands);
    if (!secMap) return;

    POST_SECTION_DEFS.forEach(function (def) {
      // Polarity: true/undefined = SHOW; ONLY explicit false = HIDE!
      if (secMap[def.key] !== false) return;

      const headings = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,summary,strong,b,div,section"));
      for (let i = 0; i < headings.length; i++) {
        const el = headings[i];
        if (el.closest("#snbKbtStageModal") || el === document.body) continue;
        const txt = (el.textContent || "").trim();
        if (!txt || txt.length > 140) continue;
        const matched = def.patterns.some(function (re) { return re.test(txt); });
        if (!matched) continue;

        // Hide the enclosing section/card block (smallest container with content)
        let target = el.closest("section, details, .card, .post-section, [class*='section' i], [class*='box' i], [class*='panel' i]");
        if (!target || target === document.body || (target.textContent || "").length > 9000) {
          target = el.parentElement;
        }
        if (target && target !== document.body && (target.textContent || "").length < 9000) {
          target.classList.add(SEC_HIDE_CLASS);
        }
      }
    });
  }

  // ============================================================================
  // PUBLIC SCREEN CLEANLINESS SANITIZER (Zero Leaked News/Scrap/AI Words!)
  // ============================================================================
  const LEAK_PATTERNS = [
    /\b(scrap(?:ed|ing)?\s*fetch(?:ed)?|smart\s*scraper|manually\s*scrap\s*review)\b/gi,
    /\b(GoogleTrendsIN|Freejobalert|Jagranjosh|News18|CareerIndia)\b/gi,
    /\b(AI\s*Generated\s*Post|Generated\s*by\s*AI)\b/gi
  ];

  function sanitizePublicLeakedTags() {
    try {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.nodeValue || node.nodeValue.length < 5) continue;
        const parent = node.parentElement;
        if (!parent || parent.tagName === "SCRIPT" || parent.tagName === "STYLE") continue;
        if (parent.closest("#snbKbtStageModal")) continue;
        let val = node.nodeValue;
        let changed = false;
        LEAK_PATTERNS.forEach(function (re) {
          if (re.test(val)) {
            val = val.replace(re, "").replace(/\s{2,}/g, " ");
            changed = true;
          }
        });
        if (changed) node.nodeValue = val;
      }
    } catch (e) {}
  }

  // ============================================================================
  // FUTURE-PROOF AUTO-DISCOVERY ENGINE
  // Automatically registers any new section/tool/widget added to index.html!
  // ============================================================================
  function runFutureElementDiscovery() {
    const discovered = [];
    const seen = new Set();
    const scanNodes = Array.from(document.querySelectorAll("section[id], div[id][class], [data-snb-widget], button[id], a[id]"));

    scanNodes.forEach(function (el) {
      if (el.closest("#snbKbtStageModal")) return;
      const id = (el.id || "").trim();
      const widgetAttr = (el.getAttribute("data-snb-widget") || "").trim();
      if (!id && !widgetAttr) return;
      if (/^(root|app|main|wrapper|container|modal|overlay|snbVisibility)/i.test(id)) return;

      let label = widgetAttr || "";
      const head = el.querySelector("h1,h2,h3,h4,.title,.heading");
      if (!label && head) label = (head.textContent || "").trim().slice(0, 60);
      if (!label) label = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 52);
      if (!label || label.length < 3) return;

      const key = "auto_" + normKey(id || widgetAttr || label);
      if (seen.has(key)) return;
      seen.add(key);
      discovered.push({
        key: key,
        label: label,
        selector: id ? ("#" + id) : ('[data-snb-widget="' + widgetAttr.replace(/"/g, '\\"') + '"]'),
        group: "Auto-Discovered / Future Elements"
      });
    });

    try {
      localStorage.setItem(LS_DISCOVERED_KEY, JSON.stringify(discovered.slice(0, 80)));
    } catch (e) {}
  }

  function applyAll() {
    injectRuntimeCss();
    applyMainScreenVisibility();
    applyPerPostSectionVisibility();
    sanitizePublicLeakedTags();
  }

  function scheduleApply() {
    if (APPLY_DEBOUNCE) clearTimeout(APPLY_DEBOUNCE);
    APPLY_DEBOUNCE = setTimeout(applyAll, 90);
  }

  // Listen for INSTANT real-time updates from Admin Panel tabs!
  window.addEventListener("storage", function (ev) {
    if (ev.key === LS_CFG_KEY) {
      LIVE_CFG = mergeConfig(LIVE_CFG, loadLocalOverrideCfg());
      scheduleApply();
    }
  });
  try {
    const bc = new BroadcastChannel("snb_visibility_sync");
    bc.onmessage = function (ev) {
      if (ev && ev.data && ev.data.type === "VISIBILITY_UPDATE") {
        LIVE_CFG = mergeConfig(LIVE_CFG, ev.data.config || loadLocalOverrideCfg());
        scheduleApply();
      }
    };
  } catch (e) {}

  // Boot immediately with local cache (0ms), then fetch live GitHub snb_visibility_config.json!
  function boot() {
    injectRuntimeCss();
    const local = loadLocalOverrideCfg();
    if (local) {
      LIVE_CFG = mergeConfig(null, local);
      applyAll();
    }

    window.fetch(CFG_URL + "?t=" + Math.floor(Date.now() / 60000), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (remote) {
        LIVE_CFG = mergeConfig(remote, loadLocalOverrideCfg());
        applyAll();
        setTimeout(function () {
          applyAll();
          runFutureElementDiscovery();
        }, 1200);
      })
      .catch(function () {
        applyAll();
        setTimeout(runFutureElementDiscovery, 1200);
      });

    // Observe dynamic rendering (modals, KBT card, late-loaded posts)
    const mo = new MutationObserver(scheduleApply);
    if (document.body) {
      mo.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
