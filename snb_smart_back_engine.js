/**
 * Sarkari Naukar Banega — Capture-Phase Zero-Skip Step-Back & True-Home Exit Guard (v4.0)
 * =======================================================================================
 * Upload directly to GitHub repo root as: snb_smart_back_engine.js
 * (Zero edits needed in index.html if loader line is already present!)
 *
 * V4.0 Point-to-Point Root-Cause Fixes:
 *   1. MATHEMATICAL HOME-STABILITY INVARIANT (Devine AI):
 *      - Continuously tracks `HOME_STABLE_SINCE` via MutationObserver + 150ms monitor.
 *      - Exit Confirmation is 100% PHYSICALLY IMPOSSIBLE unless the user was ALREADY
 *        on the true Home Screen with 0 modals/popups/word-screens/back-buttons for
 *        at least 650ms BEFORE pressing Back.
 *      - Even if any other script in index.html closes a modal during popstate,
 *        Exit Confirmation will NEVER fire falsely!
 *   2. CAPTURE-PHASE `popstate` SUPREMACY (Agentic AI):
 *      - Intercepts `popstate` in CAPTURE phase (`true`) BEFORE any inline script in
 *        index.html and calls `stopImmediatePropagation()` while unwinding inside tools,
 *        preventing legacy handlers from closing the whole Book modal in 1 jump!
 *   3. ZERO-LOCK WORD POPUP & GRADIENT RED-X DETECTION (Narrow AI):
 *      - Detects Word Meaning screens (`Hindi / Hinglish Meaning:`, `Meaning:` +
 *        `Synonyms:`, IPA phonetics, word/dict classes) even WITHOUT "Antonyms".
 *      - Detects red circular "✕" buttons by text, attributes, solid `backgroundColor`,
 *        AND red `linear-gradient` `backgroundImage` (works on SVG icons too!).
 *      - Uses reversible `.snb-force-hide` fallback (`display: none !important`) ONLY if
 *        native close fails, and automatically clears `.snb-force-hide` whenever the
 *        site mutates that element to reopen a new word/modal — 0% screen lock!
 *   4. OPTION A + OPTION B EXACT 1-STEP UNWINDING:
 *      - Option A: Detects inner step-back buttons (`← All 50 Stories`, `← All Books`,
 *        `← All 50 Lessons`, `← Back`, `वापस`) across `<button>`, `<a>`, AND clickable
 *        pill `<div>`/`<span>` elements.
 *      - Option B: Closes ONLY 1 modal/popup layer at a time (Word Screen first,
 *        never skipping steps!).
 *   5. INSTANT EXIT ON CONFIRM:
 *      - Exact `CURRENT_IDX` tracking with 0 extra frames pushed on Exit Dialog.
 *      - On Confirm: synchronous `history.go(-(CURRENT_IDX + 1))` + synchronous
 *        `window.close()` + 180ms `location.replace("about:blank")` fallback for
 *        fresh single-page tabs `[1]` where Chrome blocks `window.close()`.
 */
(function () {
  "use strict";

  if (window.__SNB_SMART_BACK_V4__) return;
  window.__SNB_SMART_BACK_V4__ = true;
  window.__SNB_SMART_BACK_LOADED__ = true;

  const SESSION_TOKEN = "snb_nav4_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const EXIT_MODAL_ID = "snbSmartExitModal";
  const EXIT_STYLE_ID = "snbSmartBackStylesV4";
  const FORCE_HIDE_CLASS = "snb-v4-force-hide";

  const IGNORED_IDS = new Set([
    EXIT_MODAL_ID,
    "snbCutoffAnalysisOverlay",
    "snbSmartBackToast",
  ]);

  const HOMEPAGE_LANDMARKS = [
    "TRENDING FORMS",
    "BREAKING NEWS",
    "USEFUL TOOLS",
    "MIND AND KNOWLEDGE BOOSTER",
    "ALL BOOKS LIBRARY",
    "LATEST JOBS",
  ];

  // State-machine variables
  const OVERLAY_OPEN_SEQ = new Map();
  const CUSTOM_STEP_STACK = [];
  const FORCE_HIDDEN_SET = new Set();
  let SEQ_COUNTER = 0;
  let CURRENT_IDX = 0;
  let ROOT_GUARD_ARMED = false;
  let EXIT_CONFIRMED = false;
  let IS_UNWINDING = false;
  let UNWIND_TIMER = null;
  let HOME_STABLE_SINCE = 0;      // 0 = NOT on home screen; >0 = timestamp when home became clean
  let LAST_POPSTATE_TS = 0;
  let LAST_BACK_TS = 0;
  let LAST_PUSH_TS = 0;
  const MAX_HISTORY_IDX = 25;

  // ============================================================================
  // STYLES & BILINGUAL EXIT MODAL (ENGLISH + HINDI)
  // ============================================================================
  function injectStylesOnce() {
    if (document.getElementById(EXIT_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = EXIT_STYLE_ID;
    style.textContent = `
      .${FORCE_HIDE_CLASS} {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      #${EXIT_MODAL_ID}, #${EXIT_MODAL_ID} * {
        box-sizing: border-box;
      }
      #${EXIT_MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: rgba(15, 23, 42, 0.68);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        pointer-events: auto !important;
      }
      #${EXIT_MODAL_ID} .snb-ex-card {
        width: 100%;
        max-width: 370px;
        background: #FFFFFF;
        border-radius: 18px;
        border: 1.8px solid #CBD5E1;
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.45);
        overflow: hidden;
        color: #0F172A;
        animation: snbExPop4 0.16s ease-out;
      }
      @keyframes snbExPop4 {
        from { opacity: 0; transform: scale(0.94) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      #${EXIT_MODAL_ID} .snb-ex-head {
        background: linear-gradient(135deg, #1E3A8A, #3B4CCA);
        color: #FFFFFF;
        padding: 15px 16px;
        text-align: center;
      }
      #${EXIT_MODAL_ID} .snb-ex-title-en {
        font-size: 16px;
        font-weight: 900;
      }
      #${EXIT_MODAL_ID} .snb-ex-title-hi {
        font-size: 14px;
        font-weight: 700;
        color: #FEF08A;
        margin-top: 3px;
      }
      #${EXIT_MODAL_ID} .snb-ex-body {
        padding: 16px 16px 14px 16px;
        text-align: center;
      }
      #${EXIT_MODAL_ID} .snb-ex-msg-en {
        font-size: 13.8px;
        font-weight: 700;
        color: #0F172A;
        line-height: 1.45;
      }
      #${EXIT_MODAL_ID} .snb-ex-msg-hi {
        font-size: 13.2px;
        font-weight: 600;
        color: #334155;
        line-height: 1.5;
        margin-top: 6px;
      }
      #${EXIT_MODAL_ID} .snb-ex-actions {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 10px;
        padding: 0 16px 16px 16px;
      }
      #${EXIT_MODAL_ID} .snb-ex-btn {
        min-height: 46px;
        padding: 10px 10px;
        border-radius: 12px;
        font-size: 13.2px;
        font-weight: 800;
        line-height: 1.25;
        cursor: pointer;
        border: none;
        touch-action: manipulation;
        pointer-events: auto !important;
      }
      #${EXIT_MODAL_ID} .snb-ex-cancel {
        background: #F1F5F9;
        color: #0F172A;
        border: 1.6px solid #CBD5E1;
      }
      #${EXIT_MODAL_ID} .snb-ex-confirm {
        background: linear-gradient(135deg, #DC2626, #B91C1C);
        color: #FFFFFF;
      }
    `;
    document.head.appendChild(style);
  }

  // ============================================================================
  // EXACT HISTORY INDEX SYNCHRONIZER (ZERO DRIFT)
  // ============================================================================
  function initRootSentinel() {
    try {
      if (!window.history || !window.history.replaceState) return;
      const st = window.history.state;
      if (!st || st.token !== SESSION_TOKEN) {
        window.history.replaceState({ __snbRoot: true, idx: 0, token: SESSION_TOKEN }, "");
        CURRENT_IDX = 0;
      } else if (typeof st.idx === "number") {
        CURRENT_IDX = st.idx;
      }
    } catch (e) {}
  }

  function pushUserActivatedHistoryFrame(tag) {
    if (EXIT_CONFIRMED) return;
    try {
      if (!window.history || !window.history.pushState) return;
      if (window.history.state && window.history.state.__snbCutoffResult) return;
      if (CURRENT_IDX >= MAX_HISTORY_IDX) return;
      const now = Date.now();
      if (tag !== "guard" && (now - LAST_PUSH_TS) < 200) return;
      LAST_PUSH_TS = now;
      CURRENT_IDX += 1;
      window.history.pushState({ __snbStep: true, tag: tag || "step", idx: CURRENT_IDX, token: SESSION_TOKEN }, "");
      ROOT_GUARD_ARMED = true;
    } catch (e) {}
  }

  function ensureAtLeastOneGuardFrame() {
    if (EXIT_CONFIRMED) return;
    if (CURRENT_IDX < 1) {
      pushUserActivatedHistoryFrame("guard");
    }
  }

  function beginUnwindLock(ms) {
    IS_UNWINDING = true;
    HOME_STABLE_SINCE = 0;
    if (UNWIND_TIMER) clearTimeout(UNWIND_TIMER);
    UNWIND_TIMER = setTimeout(function () {
      IS_UNWINDING = false;
      UNWIND_TIMER = null;
      refreshHomeStabilityClock();
    }, ms || 280);
  }

  // ============================================================================
  // MODULE 1: NARROW CLASSIFIER (`NarrowDomClassifier`)
  // ============================================================================
  const NarrowDomClassifier = {
    isVisible: function (el) {
      if (!el || !el.isConnected || el.nodeType !== 1) return false;
      if (el.classList && el.classList.contains(FORCE_HIDE_CLASS)) return false;
      if (el.hidden || el.getAttribute("aria-hidden") === "true") return false;
      const cs = window.getComputedStyle(el);
      if (!cs || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) <= 0.02) {
        return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 12 && r.height > 12;
    },

    getZ: function (el) {
      try {
        const z = parseInt(window.getComputedStyle(el).zIndex, 10);
        return isNaN(z) ? 0 : z;
      } catch (e) {
        return 0;
      }
    },

    getAttrMeta: function (el) {
      return (
        (el.id || "") + " " +
        (typeof el.className === "string" ? el.className : "") + " " +
        (el.getAttribute("role") || "") + " " +
        (el.getAttribute("aria-label") || "") + " " +
        (el.getAttribute("title") || "") + " " +
        (el.getAttribute("onclick") || "")
      ).toLowerCase();
    },

    isRedCircleCloseVisual: function (el) {
      try {
        const r = el.getBoundingClientRect();
        if (r.width < 22 || r.width > 62 || r.height < 22 || r.height > 62) return false;
        if (Math.abs(r.width - r.height) > 12) return false;
        const cs = window.getComputedStyle(el);
        const bgCol = cs.backgroundColor || "";
        const m = bgCol.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
        if (m) {
          const red = parseInt(m[1], 10);
          const green = parseInt(m[2], 10);
          const blue = parseInt(m[3], 10);
          if (red >= 175 && green <= 120 && blue <= 120) return true;
        }
        // Also detect red linear-gradient close buttons (where backgroundColor is transparent!)
        const bgImg = (cs.backgroundImage || "").toLowerCase();
        if (bgImg && bgImg !== "none") {
          const gm = bgImg.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
          if (gm && parseInt(gm[1], 10) >= 175 && parseInt(gm[2], 10) <= 120 && parseInt(gm[3], 10) <= 120) {
            return true;
          }
          if (/(#ef4444|#dc2626|#f43f5e|#e11d48|#e53935|#d32f2f|#ff4|crimson|firebrick)/i.test(bgImg)) {
            return true;
          }
        }
        return false;
      } catch (e) {
        return false;
      }
    },

    isWordPopupElement: function (el) {
      if (!el || el.nodeType !== 1 || !el.isConnected) return false;
      const meta = this.getAttrMeta(el);
      const cs = window.getComputedStyle(el);
      const isFloating = cs.position === "fixed" || cs.position === "absolute" || this.getZ(el) >= 10;

      if (isFloating && /(word|meaning|dict|vocab|synonym|antonym|lexicon|glossary)/i.test(meta)) {
        return true;
      }
      if (isFloating) {
        const txt = (el.textContent || "").slice(0, 950);
        const isNotLessonHint = !/double-tap\s+any\s+english\s+word\s+below/i.test(txt);
        if (isNotLessonHint) {
          const hasHinglish = /(hindi\s*\/\s*hinglish\s+meaning|hinglish\s+meaning)\s*:/i.test(txt);
          const hasMeaningSyn = /\bmeaning\s*:/i.test(txt) && (/\bsynonyms\s*:/i.test(txt) || /\bantonyms\s*:/i.test(txt) || /\[(noun|verb|adjective|adverb)\]/i.test(txt));
          if (hasHinglish || hasMeaningSyn) return true;
        }
      }
      return false;
    },

    isHomepageRoot: function (el) {
      const txt = (el.textContent || "").toUpperCase();
      let hits = 0;
      for (let i = 0; i < HOMEPAGE_LANDMARKS.length; i++) {
        if (txt.indexOf(HOMEPAGE_LANDMARKS[i]) !== -1) hits++;
      }
      return hits >= 3;
    },

    isOverlayElement: function (el) {
      if (!el || el.nodeType !== 1 || !el.isConnected) return false;
      if (el === document.body || el === document.documentElement) return false;
      const tag = (el.tagName || "").toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "HEADER" || tag === "NAV" || tag === "FOOTER") {
        return false;
      }
      if (el.id && IGNORED_IDS.has(el.id)) return false;
      if (el.closest && el.closest("#" + EXIT_MODAL_ID)) return false;
      if (!this.isVisible(el)) return false;
      if (this.isHomepageRoot(el)) return false;

      const cs = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth || 360;
      const vh = window.innerHeight || 640;
      const pos = cs.position;
      const z = this.getZ(el);

      if (this.isWordPopupElement(el)) {
        return r.width >= 120 && r.height >= 70;
      }

      if (r.width < 150 || r.height < 90) return false;
      if (r.height < 96 && r.width > vw * 0.8) return false;

      const meta = this.getAttrMeta(el);
      const hasModalHint = /(modal|popup|overlay|drawer|dialog|sheet|reader|book|lesson|story|viewer|panel|screen|lightbox|backdrop|window|studio)/i.test(meta);

      if (tag === "DIALOG" && el.hasAttribute("open")) return true;
      if (pos === "fixed") {
        if (r.width >= vw * 0.55 || r.height >= vh * 0.25 || hasModalHint || z >= 25) {
          return true;
        }
      }
      if (pos === "absolute" && z >= 15 && (hasModalHint || (r.width >= vw * 0.65 && r.height >= vh * 0.35))) {
        return true;
      }
      return false;
    },

    getActiveOverlayLayers: function () {
      const all = Array.from(document.querySelectorAll("body *"));
      const raw = [];
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (this.isOverlayElement(el)) {
          raw.push({
            el: el,
            z: this.getZ(el),
            seq: OVERLAY_OPEN_SEQ.get(el) || 0,
            isWord: this.isWordPopupElement(el),
            domOrder: i,
          });
        }
      }
      if (!raw.length) return [];

      const distinct = [];
      for (let i = 0; i < raw.length; i++) {
        const item = raw[i];
        const hasSameLayerChild = raw.some(function (other) {
          if (other.el === item.el) return false;
          if (!item.el.contains(other.el)) return false;
          if (other.isWord && !item.isWord) return false;
          if (other.z > item.z + 5) return false;
          return true;
        });
        if (!hasSameLayerChild) distinct.push(item);
      }

      distinct.sort(function (a, b) {
        if (a.isWord !== b.isWord) return a.isWord ? -1 : 1;
        if (b.z !== a.z) return b.z - a.z;
        if (b.seq !== a.seq) return b.seq - a.seq;
        return b.domOrder - a.domOrder;
      });
      return distinct.map(function (x) { return x.el; });
    },

    getLayerRootContainer: function (el) {
      if (!el || !el.isConnected) return el;
      const elIsWord = this.isWordPopupElement(el);
      let cur = el;
      for (let d = 0; d < 4 && cur.parentElement && cur.parentElement !== document.body; d++) {
        const parent = cur.parentElement;
        if (this.isHomepageRoot(parent)) break;
        if (elIsWord && !this.isWordPopupElement(parent)) {
          const pMeta = this.getAttrMeta(parent);
          const pCs = window.getComputedStyle(parent);
          const isWordBackdrop = pCs.position === "fixed" && /(word|meaning|dict|vocab)/i.test(pMeta);
          if (!isWordBackdrop) break;
        }
        const cs = window.getComputedStyle(parent);
        if (cs.position === "fixed" && this.isVisible(parent)) {
          const pr = parent.getBoundingClientRect();
          const vw = window.innerWidth || 360;
          const vh = window.innerHeight || 640;
          if (pr.width >= vw * 0.88 && pr.height >= vh * 0.85) {
            cur = parent;
            continue;
          }
        }
        break;
      }
      return cur;
    },

    isClickable: function (el) {
      if (!this.isVisible(el)) return false;
      if (el.disabled || el.getAttribute("aria-disabled") === "true") return false;
      return window.getComputedStyle(el).pointerEvents !== "none";
    },

    // OPTION A: High-Precision Inner Step-Back Control Finder
    // Works on <button>, <a>, [role='button'], [onclick], AND clickable pill <div>/<span>!
    findInnerStepBackButton: function (container) {
      if (!container || !container.querySelectorAll) return null;
      const cRect = container.getBoundingClientRect();
      const nodes = Array.from(
        container.querySelectorAll("button, a, [role='button'], [onclick], span, div")
      );

      let best = null;
      let bestScore = 0;

      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!this.isClickable(el)) continue;
        if (el.closest("#" + EXIT_MODAL_ID)) continue;
        if (el.children.length > 3) continue;
        if (this.isRedCircleCloseVisual(el)) continue;

        const tag = (el.tagName || "").toUpperCase();
        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt || txt.length > 48) continue;
        const low = txt.toLowerCase();
        const meta = this.getAttrMeta(el);

        // For <div>/<span> without onclick, require pointer cursor OR explicit back text
        if (tag === "DIV" || tag === "SPAN") {
          const hasExplicitBackText = /^(←|⬅|‹|«|↩|◀)|^\s*all\s+\d+\s*(stories|lessons|books|chapters)|^(back|go\s*back|वापस|पीछे)/i.test(txt);
          const isCursorPtr = window.getComputedStyle(el).cursor === "pointer";
          if (!hasExplicitBackText && !isCursorPtr && !el.getAttribute("onclick")) continue;
        }

        if (/^[×✕✖x]$/.test(low)) continue;
        if (/^(close|dismiss|share|listen|english|हिंदी|hinglish|a-|a\+|next|prev\s*lesson|next\s*lesson)$/i.test(low)) continue;

        let score = 0;
        if (el.id === "snbRsBackTop") score += 100;
        if (/^(←|⬅|‹|«|↩|◀)/i.test(txt)) score += 45;
        if (/(←|⬅|‹|«|↩)/i.test(txt)) score += 20;
        if (/\ball\s+\d*\s*(stories|story|lessons|lesson|books|book|chapters|chapter|topics|sets|tests)\b/i.test(low)) score += 48;
        if (/^(back\b|go\s*back|back\s+to\b|return\b|वापस|पीछे|सभी\s+(कहान|पाठ|किताब))/i.test(low)) score += 42;
        if (/\bback\b/i.test(low) && !/feedback|background/i.test(low)) score += 24;
        if (/(back|goback|allstories|alllessons|allbooks|showbooks|showstories|showlessons|backtolist)/i.test(meta)) score += 26;
        if (tag === "BUTTON" || tag === "A") score += 6;

        const eRect = el.getBoundingClientRect();
        if (eRect.top - cRect.top < 165) score += 10;
        if (eRect.left - cRect.left < cRect.width * 0.65) score += 6;

        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
      return bestScore >= 30 ? best : null;
    },

    findCloseButton: function (container) {
      if (!container || !container.querySelectorAll) return null;
      const cRect = container.getBoundingClientRect();
      const nodes = Array.from(
        container.querySelectorAll("button, a, [role='button'], [onclick], span, div")
      );
      let best = null;
      let bestScore = 0;

      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!this.isClickable(el)) continue;
        if (el.closest("#" + EXIT_MODAL_ID)) continue;
        if (el.children.length > 2) continue;

        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        const low = txt.toLowerCase();
        const meta = this.getAttrMeta(el);
        if (txt.length > 24) continue;

        const eRect = el.getBoundingClientRect();
        const nearTop = (eRect.top - cRect.top) < 125;
        const nearRight = eRect.right >= (cRect.right - 95);

        let score = 0;
        if (/^[×✕✖x]$/.test(low)) score += 48;
        if (this.isRedCircleCloseVisual(el) && nearTop && nearRight) score += 50;
        if (/^(close|बंद|बंद\s*करें|done|ok|got\s*it|dismiss)$/i.test(low)) score += 30;
        if (/(close|dismiss|hide|cancel)/i.test(meta) && !/(open|show|back)/i.test(meta)) score += 24;

        if (nearTop) score += 10;
        if (nearRight) score += 8;

        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
      return bestScore >= 28 ? best : null;
    },

    findAnyVisibleFloatingCloseButton: function () {
      const btns = Array.from(document.querySelectorAll("button, [role='button'], [onclick], span, div"));
      const vw = window.innerWidth || 360;
      for (let i = 0; i < btns.length; i++) {
        const el = btns[i];
        if (!this.isClickable(el)) continue;
        if (el.closest("#" + EXIT_MODAL_ID)) continue;
        if (el.children.length > 2) continue;
        const r = el.getBoundingClientRect();
        const isTopRight = r.top >= 0 && r.top <= 230 && r.right >= vw * 0.65 && r.width <= 64 && r.height <= 64;
        if (!isTopRight) continue;
        const txt = (el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (/^[×✕✖x]$/.test(txt) || this.isRedCircleCloseVisual(el)) {
          return el;
        }
      }
      return null;
    },

    // STRICT 5-GATE LIVE HOME CHECK
    isStrictlyOnHomeScreen: function () {
      // GATE 1: Zero active overlay/modal/word layers
      if (this.getActiveOverlayLayers().length > 0) return false;
      // GATE 2: Zero visible floating top-right close buttons
      if (this.findAnyVisibleFloatingCloseButton()) return false;
      // GATE 3: Zero visible inner step-back buttons anywhere
      if (this.findInnerStepBackButton(document.body)) return false;
      // GATE 4: Viewport center must NOT sit inside a modal/reader/word popup
      try {
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 640;
        const centerEl = document.elementFromPoint(Math.floor(vw / 2), Math.floor(vh / 2));
        if (centerEl) {
          let cur = centerEl;
          for (let d = 0; d < 10 && cur && cur !== document.body; d++) {
            if (this.isOverlayElement(cur) || this.isWordPopupElement(cur)) return false;
            cur = cur.parentElement;
          }
        }
      } catch (e) {}
      // GATE 5: Homepage landmark text must be present
      const bodyTxt = (document.body.innerText || "").toUpperCase();
      for (let i = 0; i < HOMEPAGE_LANDMARKS.length; i++) {
        if (bodyTxt.indexOf(HOMEPAGE_LANDMARKS[i]) !== -1) return true;
      }
      return false;
    },
  };

  // ============================================================================
  // HOME STABILITY MONITOR (THE MATHEMATICAL ANTI-PREMATURE-EXIT INVARIANT!)
  // ============================================================================
  function refreshHomeStabilityClock() {
    if (EXIT_CONFIRMED || document.getElementById(EXIT_MODAL_ID)) return;
    if (NarrowDomClassifier.isStrictlyOnHomeScreen()) {
      if (HOME_STABLE_SINCE === 0) {
        HOME_STABLE_SINCE = Date.now();
      }
    } else {
      HOME_STABLE_SINCE = 0;
    }
  }

  function wasStablyOnHomeBeforeBack() {
    return HOME_STABLE_SINCE > 0 && (Date.now() - HOME_STABLE_SINCE) >= 650;
  }

  // ============================================================================
  // MODULE 2: DEVINE STATE AUDITOR (`DevineStateAuditor`)
  // ============================================================================
  const DevineStateAuditor = {
    fireReliableClick: function (el) {
      if (!el || !el.isConnected) return;
      try { el.click(); } catch (e) {}
    },

    releaseForceHideOnElement: function (el) {
      if (!el || !el.classList) return;
      if (el.classList.contains(FORCE_HIDE_CLASS)) {
        el.classList.remove(FORCE_HIDE_CLASS);
        FORCE_HIDDEN_SET.delete(el);
      }
    },

    releaseAllForceHides: function () {
      FORCE_HIDDEN_SET.forEach(function (el) {
        if (el && el.classList) el.classList.remove(FORCE_HIDE_CLASS);
      });
      FORCE_HIDDEN_SET.clear();
    },

    forceHideLayerReversibly: function (layerEl) {
      if (!layerEl || !layerEl.isConnected) return;
      const root = NarrowDomClassifier.getLayerRootContainer(layerEl);
      const targets = root && root !== layerEl ? [root, layerEl] : [layerEl];
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (!t || !t.isConnected || NarrowDomClassifier.isHomepageRoot(t)) continue;
        if (t.tagName === "DIALOG" && typeof t.close === "function") {
          try { t.close(); } catch (e) {}
        }
        if (typeof t.className === "string") {
          t.classList.remove("open", "active", "show", "visible", "is-open", "is-active");
        }
        t.style.display = "none";
        // Reversible `!important` class beats stubborn `.show { display: flex !important }`
        t.classList.add(FORCE_HIDE_CLASS);
        FORCE_HIDDEN_SET.add(t);
        OVERLAY_OPEN_SEQ.delete(t);
      }
    },

    closeLayerSafely: function (layerEl) {
      if (!layerEl || !layerEl.isConnected) return;

      if (layerEl.id === "snbCutoffResultScreen") {
        const rsBack = layerEl.querySelector("#snbRsBackTop");
        if (rsBack) {
          this.fireReliableClick(rsBack);
          return;
        }
        if (layerEl.parentNode) layerEl.parentNode.removeChild(layerEl);
        return;
      }

      const closeBtn = NarrowDomClassifier.findCloseButton(layerEl) ||
        NarrowDomClassifier.findCloseButton(NarrowDomClassifier.getLayerRootContainer(layerEl));
      if (closeBtn) {
        this.fireReliableClick(closeBtn);
      }

      const self = this;
      setTimeout(function () {
        if (layerEl.isConnected && NarrowDomClassifier.isVisible(layerEl)) {
          self.forceHideLayerReversibly(layerEl);
        }
        self.cleanupOrphansAndScrollLock();
      }, 95);
    },

    cleanupOrphansAndScrollLock: function () {
      const layers = NarrowDomClassifier.getActiveOverlayLayers();
      const hasMainModal = layers.some(function (el) {
        return !NarrowDomClassifier.isWordPopupElement(el);
      });

      // If no underlying Book/Lesson modal is open, close any orphaned Word Popup immediately!
      if (!hasMainModal) {
        for (let i = 0; i < layers.length; i++) {
          if (NarrowDomClassifier.isWordPopupElement(layers[i])) {
            this.closeLayerSafely(layers[i]);
          }
        }
      }

      setTimeout(function () {
        if (NarrowDomClassifier.getActiveOverlayLayers().length === 0 && !document.getElementById(EXIT_MODAL_ID)) {
          if (document.body && document.body.style.overflow === "hidden") {
            document.body.style.overflow = "";
          }
          if (document.documentElement && document.documentElement.style.overflow === "hidden") {
            document.documentElement.style.overflow = "";
          }
        }
        refreshHomeStabilityClock();
      }, 90);
    },
  };

  // ============================================================================
  // BILINGUAL EXIT CONFIRMATION & GUARANTEED INSTANT EXIT
  // ============================================================================
  function closeExitModalOnly() {
    const m = document.getElementById(EXIT_MODAL_ID);
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  function performInstantWebsiteExit() {
    EXIT_CONFIRMED = true;
    closeExitModalOnly();

    // Tier 1 (0ms, synchronous inside Confirm click): Jump cleanly past our root sentinel
    const exactBackSteps = Math.max(1, CURRENT_IDX + 1);
    try {
      if (exactBackSteps === 1) {
        window.history.back();
      } else {
        window.history.go(-exactBackSteps);
      }
    } catch (e) {
      try { window.history.back(); } catch (e2) {}
    }

    // Tier 2 (synchronous inside user click): Close PWA / WebView / script-opened tab
    try { window.close(); } catch (e) {}

    // Tier 3 (180ms): Fresh standalone tab [1] with 0 prior history -> instantly unload site!
    setTimeout(function () {
      if (!document.hidden) {
        try { window.open("", "_self"); window.close(); } catch (e) {}
        try {
          window.location.replace("about:blank");
        } catch (e) {
          window.location.href = "about:blank";
        }
      }
    }, 180);
  }

  function showBilingualExitConfirm() {
    // DOUBLE MATHEMATICAL GUARD: MUST have been stably on Home Screen AND still on Home Screen!
    if (!wasStablyOnHomeBeforeBack() || !NarrowDomClassifier.isStrictlyOnHomeScreen()) {
      ensureAtLeastOneGuardFrame();
      return;
    }

    injectStylesOnce();
    if (document.getElementById(EXIT_MODAL_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = EXIT_MODAL_ID;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <div class="snb-ex-card">
        <div class="snb-ex-head">
          <div class="snb-ex-title-en">Exit Website?</div>
          <div class="snb-ex-title-hi">क्या आप वेबसाइट से बाहर निकलना चाहते हैं?</div>
        </div>
        <div class="snb-ex-body">
          <div class="snb-ex-msg-en">Do you really want to exit this website?</div>
          <div class="snb-ex-msg-hi">क्या आप वाकई इस वेबसाइट से बाहर जाना चाहते हैं?</div>
        </div>
        <div class="snb-ex-actions">
          <button type="button" class="snb-ex-btn snb-ex-cancel" id="snbExitCancelBtn">
            Cancel<br><span style="font-size:11.5px;font-weight:700;">रद्द करें</span>
          </button>
          <button type="button" class="snb-ex-btn snb-ex-confirm" id="snbExitConfirmBtn">
            Confirm<br><span style="font-size:11.5px;font-weight:700;">बाहर जाएं</span>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const cancelBtn = overlay.querySelector("#snbExitCancelBtn");
    const confirmBtn = overlay.querySelector("#snbExitConfirmBtn");

    function onCancel(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      closeExitModalOnly();
      ensureAtLeastOneGuardFrame();
      HOME_STABLE_SINCE = Date.now();
    }
    function onConfirm(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      performInstantWebsiteExit();
    }

    cancelBtn.addEventListener("click", onCancel, true);
    confirmBtn.addEventListener("click", onConfirm, true);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) onCancel(e);
    }, true);
  }

  // ============================================================================
  // MODULE 3: AGENTIC NAVIGATION CONTROLLER (`executeOneStepBack`)
  // ============================================================================
  function executeOneStepBack(source) {
    if (EXIT_CONFIRMED) return;

    const now = Date.now();
    if (source === "swipe" && (now - LAST_POPSTATE_TS < 500 || now - LAST_BACK_TS < 380)) {
      return;
    }
    if (now - LAST_BACK_TS < 180) return;
    LAST_BACK_TS = now;

    // P0: If Exit Confirmation is open -> Back cancels it cleanly
    if (document.getElementById(EXIT_MODAL_ID)) {
      closeExitModalOnly();
      ensureAtLeastOneGuardFrame();
      return;
    }

    // P0B: Custom tool steps if registered
    if (CUSTOM_STEP_STACK.length > 0) {
      beginUnwindLock(280);
      const custom = CUSTOM_STEP_STACK.pop();
      try { custom.onBack(); } catch (e) {}
      ensureAtLeastOneGuardFrame();
      return;
    }

    const layers = NarrowDomClassifier.getActiveOverlayLayers();

    // P1: Stacked layers (e.g. Double-Tap Word Popup OVER Book Lesson Modal)
    // -> Close ONLY topmost layer (Word Popup)!
    if (layers.length >= 2) {
      beginUnwindLock(280);
      DevineStateAuditor.closeLayerSafely(layers[0]);
      ensureAtLeastOneGuardFrame();
      return;
    }

    // P2 [OPTION A]: Active container has an Inner Step-Back Button ("← All 50 Stories" -> "← All Books")
    const scope = layers.length === 1 ? layers[0] : document.body;
    const innerBack = NarrowDomClassifier.findInnerStepBackButton(scope);
    if (innerBack) {
      beginUnwindLock(280);
      DevineStateAuditor.fireReliableClick(innerBack);
      ensureAtLeastOneGuardFrame();
      return;
    }

    // P3 [OPTION B]: Single active overlay with NO inner step-back button -> Close ONLY this modal!
    if (layers.length === 1) {
      beginUnwindLock(280);
      DevineStateAuditor.closeLayerSafely(layers[0]);
      ensureAtLeastOneGuardFrame();
      return;
    }

    // P3B: Safety net if a floating top-right red "✕" button is still visible
    const strayClose = NarrowDomClassifier.findAnyVisibleFloatingCloseButton();
    if (strayClose) {
      beginUnwindLock(280);
      DevineStateAuditor.fireReliableClick(strayClose);
      setTimeout(function () { DevineStateAuditor.cleanupOrphansAndScrollLock(); }, 100);
      ensureAtLeastOneGuardFrame();
      return;
    }

    // P4: STRICT HOME-STABILITY-VERIFIED EXIT CONFIRMATION
    if (wasStablyOnHomeBeforeBack() && NarrowDomClassifier.isStrictlyOnHomeScreen()) {
      showBilingualExitConfirm();
    } else {
      // User JUST arrived on Home Screen (e.g. another script closed a modal) -> DO NOT show Exit!
      HOME_STABLE_SINCE = 0;
      ensureAtLeastOneGuardFrame();
      setTimeout(refreshHomeStabilityClock, 150);
    }
  }

  // ============================================================================
  // CAPTURE-PHASE `popstate` SUPREMACY (RUNS BEFORE ALL LEGACY HANDLERS!)
  // ============================================================================
  window.addEventListener("popstate", function (ev) {
    if (EXIT_CONFIRMED) return;
    LAST_POPSTATE_TS = Date.now();

    if (ev.state && ev.state.token === SESSION_TOKEN && typeof ev.state.idx === "number") {
      CURRENT_IDX = ev.state.idx;
    } else {
      CURRENT_IDX = Math.max(0, CURRENT_IDX - 1);
    }

    // Capture-phase supremacy: block legacy bubble-phase popstate handlers from nuking whole modals
    // or skipping steps while we handle exact 1-step unwinding cleanly!
    const onCutOffResult = Boolean(document.getElementById("snbCutoffResultScreen"));
    if (!onCutOffResult) {
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      ev.stopPropagation();
      executeOneStepBack("popstate");
      return;
    }

    // If Cut-Off Result Screen is open, close it cleanly via our unified 1-step handler & block double-close
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    ev.stopPropagation();
    executeOneStepBack("popstate");
  }, true);

  // ============================================================================
  // USER GESTURE & FORWARD NAVIGATION TRACKING
  // ============================================================================
  function isNonNavigationControl(target) {
    if (!target || !target.closest) return true;
    const tag = (target.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || tag === "OPTION") return true;

    const btn = target.closest("button, a, [role='button'], [onclick]");
    if (!btn) return false;

    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    const meta = NarrowDomClassifier.getAttrMeta(btn);
    if (NarrowDomClassifier.isRedCircleCloseVisual(btn)) return true;
    if (/^[×✕✖x]$/.test(txt)) return true;
    if (/^(←|⬅|‹|«|back\b|close|cancel|confirm|english|हिंदी|hinglish|a-|a\+|listen|share|refresh|वापस|पीछे|बंद|रद्द)/i.test(txt)) return true;
    if (/\ball\s+\d*\s*(stories|lessons|books|chapters)\b/i.test(txt)) return true;
    if (/(theme|dark|light|sepia|font|audio|speak|tts|share|copy|back|close|dismiss)/i.test(meta)) return true;
    return false;
  }

  function handleForwardUserGesture(e, isDoubleTap) {
    if (EXIT_CONFIRMED || IS_UNWINDING) return;
    const target = e.target;
    if (!target || !target.closest) return;
    if (target.closest("#" + EXIT_MODAL_ID)) return;

    if (!ROOT_GUARD_ARMED) {
      ensureAtLeastOneGuardFrame();
    }

    // Release any prior force-hide class on fresh forward user intent so tools/word popups reopen cleanly!
    if (FORCE_HIDDEN_SET.size > 0 && !isNonNavigationControl(target)) {
      DevineStateAuditor.releaseAllForceHides();
    }

    // Manual red "✕" click -> run Devine Orphan Word-Popup Cleaner
    const btn = target.closest("button, a, [role='button'], [onclick]");
    if (btn) {
      const txt = (btn.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      const meta = NarrowDomClassifier.getAttrMeta(btn);
      if (NarrowDomClassifier.isRedCircleCloseVisual(btn) || /^[×✕✖x]$/.test(txt) || (/(close|dismiss)/i.test(meta) && !/back/i.test(meta))) {
        HOME_STABLE_SINCE = 0;
        setTimeout(function () {
          DevineStateAuditor.cleanupOrphansAndScrollLock();
        }, 90);
        return;
      }
    }

    if (isDoubleTap) {
      if (FORCE_HIDDEN_SET.size > 0) DevineStateAuditor.releaseAllForceHides();
      if (NarrowDomClassifier.getActiveOverlayLayers().length > 0) {
        HOME_STABLE_SINCE = 0;
        pushUserActivatedHistoryFrame("dblclick_word");
      }
      return;
    }

    if (isNonNavigationControl(target)) return;

    const interactive = target.closest("button, a, [role='button'], [onclick], [data-book], [data-story], [data-lesson], .card, [class*='book'], [class*='story'], [class*='lesson'], [class*='tool']");
    if (interactive) {
      HOME_STABLE_SINCE = 0;
      pushUserActivatedHistoryFrame("forward_nav");
    }
  }

  document.addEventListener("pointerdown", function () {
    if (!ROOT_GUARD_ARMED && !EXIT_CONFIRMED) ensureAtLeastOneGuardFrame();
  }, true);
  document.addEventListener("click", function (e) { handleForwardUserGesture(e, false); }, true);
  document.addEventListener("dblclick", function (e) { handleForwardUserGesture(e, true); }, true);

  // Keyboard Escape -> exact 1-step back
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.getElementById(EXIT_MODAL_ID) || !NarrowDomClassifier.isStrictlyOnHomeScreen()) {
        e.preventDefault();
        executeOneStepBack("escape");
      }
    }
  }, true);

  // Left-edge finger swipe fallback
  let SWIPE_START = null;
  document.addEventListener("touchstart", function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= 24) {
      SWIPE_START = { x: t.clientX, y: t.clientY, ts: Date.now() };
    } else {
      SWIPE_START = null;
    }
  }, { capture: true, passive: true });

  document.addEventListener("touchend", function (e) {
    if (!SWIPE_START || !e.changedTouches || !e.changedTouches.length) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - SWIPE_START.x;
    const dy = Math.abs(t.clientY - SWIPE_START.y);
    const dt = Date.now() - SWIPE_START.ts;
    SWIPE_START = null;
    if (dx >= 82 && dy < 46 && dt < 600) {
      setTimeout(function () {
        executeOneStepBack("swipe");
      }, 105);
    }
  }, { capture: true, passive: true });

  // DOM Observer + 150ms Home-Stability Heartbeat
  function registerLayerOrder(el) {
    if (!NarrowDomClassifier.isOverlayElement(el)) return;
    HOME_STABLE_SINCE = 0;
    if (OVERLAY_OPEN_SEQ.has(el)) return;
    SEQ_COUNTER += 1;
    OVERLAY_OPEN_SEQ.set(el, SEQ_COUNTER);
    ensureAtLeastOneGuardFrame();
  }

  function startObserver() {
    injectStylesOnce();
    initRootSentinel();
    refreshHomeStabilityClock();

    const obs = new MutationObserver(function (mutations) {
      if (IS_UNWINDING || EXIT_CONFIRMED) return;
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === "childList") {
          // If site updates inner content of a previously force-hidden modal (e.g. new word tapped), unhide it!
          if (m.target && FORCE_HIDDEN_SET.has(m.target) && m.addedNodes.length > 0) {
            DevineStateAuditor.releaseForceHideOnElement(m.target);
          }
          for (let j = 0; j < m.addedNodes.length; j++) {
            const node = m.addedNodes[j];
            if (node && node.nodeType === 1) {
              registerLayerOrder(node);
              if (node.querySelectorAll) {
                const kids = node.querySelectorAll("[role='dialog'], dialog[open], [class*='modal'], [class*='popup'], [class*='overlay'], [class*='word'], [class*='meaning']");
                for (let k = 0; k < Math.min(kids.length, 6); k++) {
                  registerLayerOrder(kids[k]);
                }
              }
            }
          }
          if (m.removedNodes && m.removedNodes.length) {
            OVERLAY_OPEN_SEQ.forEach(function (_s, el) {
              if (!el.isConnected || !NarrowDomClassifier.isVisible(el)) OVERLAY_OPEN_SEQ.delete(el);
            });
          }
        } else if (m.type === "attributes" && m.target && m.target.nodeType === 1) {
          if (NarrowDomClassifier.isOverlayElement(m.target)) {
            registerLayerOrder(m.target);
          } else if (OVERLAY_OPEN_SEQ.has(m.target) && !NarrowDomClassifier.isVisible(m.target)) {
            OVERLAY_OPEN_SEQ.delete(m.target);
          }
        }
      }
      refreshHomeStabilityClock();
    });

    obs.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden", "aria-hidden", "open"],
    });

    setInterval(refreshHomeStabilityClock, 150);
  }

  window.SNB_BACK_ENGINE = {
    pushCustomStep: function (label, onBackCallback) {
      if (typeof onBackCallback !== "function") return;
      HOME_STABLE_SINCE = 0;
      CUSTOM_STEP_STACK.push({ label: String(label || "step"), onBack: onBackCallback });
      pushUserActivatedHistoryFrame("custom");
    },
    stepBack: function () {
      executeOneStepBack("api");
    },
    isOnHomeScreen: function () {
      return NarrowDomClassifier.isStrictlyOnHomeScreen();
    },
    showExitConfirm: showBilingualExitConfirm,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
