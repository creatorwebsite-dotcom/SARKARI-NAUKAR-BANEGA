/**
 * Sarkari Naukar Banega — Multi-Level Zero-Skip Step-Back & Home-Only Exit Guard (v2.0)
 * =====================================================================================
 * Upload directly to GitHub repo root as: snb_smart_back_engine.js
 * (No changes needed in index.html if the loader line is already present!)
 *
 * Real Working Architecture (Zero Dummy Code, Zero Step Skipping):
 *   1. NARROW CLASSIFIER (`NarrowDomClassifier`):
 *      - Strict Home-Screen Verification (`isStrictlyOnHomeScreen()`):
 *        Exit Confirmation is PHYSICALLY BLOCKED unless 0 modals/popups/word-screens/
 *        readers/drawers are visible, 0 inner back buttons are visible, AND the
 *        homepage itself occupies the viewport center.
 *      - High-Precision Inner Step-Back Button Matcher (`findInnerStepBackButton()`):
 *        Accurately detects "← All 50 Stories", "← All Books", "← Back", "Back to ...",
 *        "All Lessons", "All Chapters", Hindi "वापस / पीछे", and SVG left-arrow buttons
 *        — strictly separated from top-right "✕" modal close buttons!
 *      - Innermost-First Active Layer Scanner (`getActiveOverlayLayers()`):
 *        Always separates nested/stacked layers (e.g. Double-Tap Word Meaning Screen
 *        sitting on top of Book Lesson Modal) by z-index + DOM containment + recency.
 *   2. AGENTIC NAVIGATION ORCHESTRATOR (`AgenticNavigationController`):
 *      - Syncs every forward step (overlay open, inner navigation, double-tap word)
 *        with History API frames during real user gestures.
 *      - Executes STRICTLY 1 atomic step per Back press (Device Back, Android Finger
 *        Swipe Back, Left-Edge Fallback Swipe, or Escape) — NEVER skips steps!
 *      - Exact 5-Priority Unwind Order:
 *          P0: Close Exit Confirmation if open
 *          P1: Close ONLY topmost child popup (e.g. Double-Tap Word Screen) if 2+ layers open
 *          P2 [OPTION A]: Click inner step-back button (e.g. "← All 50 Stories" -> "← All Books")
 *          P3 [OPTION B]: Safe non-overlay sub-view restore OR close single topmost modal via "✕"
 *          P4: Re-arm History Guard immediately if user is still NOT on Home Screen
 *          P5: Show Bilingual Exit Confirmation (English + Hindi) ONLY on true Home Screen!
 *   3. DEVINE STATE AUDITOR (`DevineStateAuditor`):
 *      - Orphan Word-Popup Anti-Lock Cleaner: Whenever user clicks top-right "✕" on any
 *        Book/Tool modal, automatically closes & clears any orphaned/residual double-tap
 *        word meaning popup and releases any stuck scroll-lock — prevents full-screen lock!
 *      - Zero-Resurrection Guard: Modals/popups/word-screens are strictly excluded from
 *        sub-view restore snapshots so a previously closed word screen can NEVER reappear!
 *      - Anti-Double-Fire Debouncer: Prevents Android system edge-swipe + touchend from
 *        ever double-firing and skipping a step.
 */
(function () {
  "use strict";

  if (window.__SNB_SMART_BACK_V2__) return;
  window.__SNB_SMART_BACK_V2__ = true;
  window.__SNB_SMART_BACK_LOADED__ = true;

  const SESSION_TOKEN = "snb_nav2_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const EXIT_MODAL_ID = "snbSmartExitModal";
  const EXIT_STYLE_ID = "snbSmartBackStylesV2";
  const TOAST_ID = "snbSmartBackToast";

  const IGNORED_IDS = new Set([
    EXIT_MODAL_ID,
    TOAST_ID,
    "snbCutoffAnalysisOverlay",
  ]);

  const HOMEPAGE_LANDMARK_TEXTS = [
    "TRENDING FORMS",
    "BREAKING NEWS",
    "USEFUL TOOLS",
    "MIND AND KNOWLEDGE BOOSTER",
    "ALL BOOKS LIBRARY",
    "LATEST JOBS",
  ];

  // Runtime state
  const SAFE_SUBVIEW_STACK = [];     // Option B fallback stack (strictly non-overlay panes only!)
  const CUSTOM_STEP_STACK = [];      // Optional custom hook stack
  const OPENED_OVERLAY_ORDER = new Map(); // el -> monotonic open sequence
  let OVERLAY_SEQ = 0;
  let CURRENT_HISTORY_DEPTH = 0;
  let ROOT_GUARD_ARMED = false;
  let EXIT_CONFIRMED = false;
  let IS_UNWINDING = false;
  let UNWIND_TIMER = null;
  let LAST_GESTURE_TS = 0;
  let LAST_POPSTATE_TS = 0;
  let LAST_BACK_EXEC_TS = 0;
  let PENDING_TIMERS = [];
  let LAST_CLICK_SNAP = null;

  // ============================================================================
  // STYLES & BILINGUAL EXIT CONFIRMATION MODAL (ENGLISH + HINDI)
  // ============================================================================
  function injectStylesOnce() {
    if (document.getElementById(EXIT_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = EXIT_STYLE_ID;
    style.textContent = `
      #${EXIT_MODAL_ID}, #${EXIT_MODAL_ID} * {
        box-sizing: border-box;
      }
      #${EXIT_MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483647;
        background: rgba(15, 23, 42, 0.66);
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
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.44);
        overflow: hidden;
        color: #0F172A;
        animation: snbExPop2 0.16s ease-out;
      }
      @keyframes snbExPop2 {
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
      #${TOAST_ID} {
        position: fixed;
        left: 50%;
        bottom: 24px;
        transform: translateX(-50%);
        z-index: 2147483647;
        background: rgba(15, 23, 42, 0.92);
        color: #FFFFFF;
        padding: 10px 16px;
        border-radius: 999px;
        font-size: 12.5px;
        font-weight: 700;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        max-width: 92vw;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  function showToast(msg) {
    const old = document.getElementById(TOAST_ID);
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const el = document.createElement("div");
    el.id = TOAST_ID;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  // ============================================================================
  // HISTORY API SYNC & BUFFER GUARD
  // ============================================================================
  function initRootSentinel() {
    try {
      if (!window.history || !window.history.replaceState) return;
      const cur = window.history.state;
      if (!cur || cur.token !== SESSION_TOKEN) {
        window.history.replaceState({ __snbRoot: true, snbDepth: 0, token: SESSION_TOKEN }, "");
        CURRENT_HISTORY_DEPTH = 0;
      }
    } catch (e) {}
  }

  function pushHistoryStep(reason) {
    if (EXIT_CONFIRMED) return;
    try {
      if (!window.history || !window.history.pushState) return;
      // Avoid duplicating snb_cutoff_v9_patch.js's own result history state
      if (window.history.state && window.history.state.__snbCutoffResult) return;
      // Cap total history buffer safely at 40 entries
      if (CURRENT_HISTORY_DEPTH >= 40) return;
      CURRENT_HISTORY_DEPTH += 1;
      window.history.pushState(
        { __snbFrame: true, reason: reason || "step", snbDepth: CURRENT_HISTORY_DEPTH, token: SESSION_TOKEN },
        ""
      );
      ROOT_GUARD_ARMED = true;
    } catch (e) {}
  }

  function ensureGuardBuffer(minDepth) {
    if (EXIT_CONFIRMED) return;
    const target = Math.max(1, minDepth || 1);
    while (CURRENT_HISTORY_DEPTH < target) {
      pushHistoryStep("guard");
    }
  }

  function beginUnwindLock(ms) {
    IS_UNWINDING = true;
    if (UNWIND_TIMER) clearTimeout(UNWIND_TIMER);
    UNWIND_TIMER = setTimeout(function () {
      IS_UNWINDING = false;
      UNWIND_TIMER = null;
    }, ms || 260);
  }

  // ============================================================================
  // MODULE 1: NARROW CLASSIFIER (`NarrowDomClassifier`)
  // Strict Overlay, Word-Popup, Inner Step-Back Button & True-Home Verification
  // ============================================================================
  const NarrowDomClassifier = {
    isVisible: function (el) {
      if (!el || !el.isConnected || el.nodeType !== 1) return false;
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

    isWordPopupElement: function (el) {
      if (!el || el.nodeType !== 1 || !el.isConnected) return false;
      const meta = this.getAttrMeta(el);
      if (/(word|meaning|dict|vocab|synonym|antonym|lexicon|glossary)/i.test(meta)) {
        const cs = window.getComputedStyle(el);
        if (cs.position === "fixed" || cs.position === "absolute" || this.getZ(el) >= 10) {
          return true;
        }
      }
      // Content-based detection for dynamically built word-meaning popups
      const cs = window.getComputedStyle(el);
      if (cs.position === "fixed" || (cs.position === "absolute" && this.getZ(el) >= 20)) {
        const txt = (el.textContent || "").slice(0, 800);
        if (
          /hinglish\s+meaning/i.test(txt) &&
          /synonyms/i.test(txt) &&
          /antonyms/i.test(txt) &&
          !/double-tap\s+any\s+english\s+word\s+below/i.test(txt)
        ) {
          return true;
        }
      }
      return false;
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

      // Never classify the homepage container itself as an overlay
      const fullTxt = (el.textContent || "").toUpperCase();
      let homeHits = 0;
      for (let i = 0; i < HOMEPAGE_LANDMARK_TEXTS.length; i++) {
        if (fullTxt.indexOf(HOMEPAGE_LANDMARK_TEXTS[i]) !== -1) homeHits++;
      }
      if (homeHits >= 3) return false;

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
      // Exclude thin sticky header / bottom navigation bars
      if (r.height < 96 && r.width > vw * 0.8) return false;

      const meta = this.getAttrMeta(el);
      const hasModalHint = /(modal|popup|overlay|drawer|dialog|sheet|reader|book|lesson|story|viewer|panel|screen|lightbox|backdrop|window|studio)/i.test(meta);

      if (tag === "DIALOG" && el.hasAttribute("open")) return true;
      if (pos === "fixed") {
        if (r.width >= vw * 0.55 || r.height >= vh * 0.28 || hasModalHint || z >= 40) {
          return true;
        }
      }
      if (pos === "absolute" && z >= 20 && (hasModalHint || (r.width >= vw * 0.65 && r.height >= vh * 0.35))) {
        return true;
      }
      return false;
    },

    // Returns ALL visible active overlay layers sorted INNERMOST/TOPMOST FIRST!
    getActiveOverlayLayers: function () {
      const all = Array.from(document.querySelectorAll("body *"));
      const raw = [];
      for (let i = 0; i < all.length; i++) {
        const el = all[i];
        if (this.isOverlayElement(el)) {
          raw.push({
            el: el,
            z: this.getZ(el),
            seq: OPENED_OVERLAY_ORDER.get(el) || 0,
            isWord: this.isWordPopupElement(el),
            domOrder: i,
          });
        }
      }
      if (!raw.length) return [];

      // Collapse backdrop-wrapper + inner-modal-box pairs into a SINGLE logical layer,
      // while KEEPING genuinely distinct stacked layers (e.g. Word Popup inside/over Book Modal)!
      const distinct = [];
      for (let i = 0; i < raw.length; i++) {
        const item = raw[i];
        const hasSameLayerChild = raw.some(function (other) {
          if (other.el === item.el) return false;
          if (!item.el.contains(other.el)) return false;
          // If the child is a separate Word Popup, do NOT collapse — keep BOTH layers!
          if (other.isWord && !item.isWord) return false;
          // If child has significantly higher z-index, keep both
          if (other.z > item.z + 5) return false;
          return true;
        });
        if (!hasSameLayerChild) {
          distinct.push(item);
        }
      }

      // Sort strictly: Word Popup on top > higher z-index > most recently opened > later DOM order
      distinct.sort(function (a, b) {
        if (a.isWord !== b.isWord) return a.isWord ? -1 : 1;
        if (b.z !== a.z) return b.z - a.z;
        if (b.seq !== a.seq) return b.seq - a.seq;
        return b.domOrder - a.domOrder;
      });

      return distinct.map(function (x) { return x.el; });
    },

    // Find the REAL root wrapper of a modal (so closing it hides backdrop + box cleanly!)
    getModalCloseTarget: function (el) {
      if (!el || !el.isConnected) return el;
      let cur = el;
      for (let d = 0; d < 4 && cur.parentElement && cur.parentElement !== document.body; d++) {
        const parent = cur.parentElement;
        const cs = window.getComputedStyle(parent);
        if (cs.position === "fixed" && this.isVisible(parent)) {
          const pr = parent.getBoundingClientRect();
          const vw = window.innerWidth || 360;
          const vh = window.innerHeight || 640;
          if (pr.width >= vw * 0.9 && pr.height >= vh * 0.9 && !this.isWordPopupElement(el)) {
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

    // OPTION A BUTTON DETECTOR: Matches inner step-back buttons ONLY
    // (e.g. "← All 50 Stories", "← All Books", "← Back", "Back to Lessons", "वापस")
    // NEVER matches top-right red "✕" close buttons!
    findInnerStepBackButton: function (container) {
      if (!container || !container.querySelectorAll) return null;
      const cRect = container.getBoundingClientRect();
      const nodes = Array.from(
        container.querySelectorAll("button, a, [role='button'], [onclick], .back-btn, [class*='back'], [id*='back']")
      );

      let best = null;
      let bestScore = 0;

      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (!this.isClickable(el)) continue;
        if (el.closest("#" + EXIT_MODAL_ID)) continue;
        // Skip buttons that belong to a DIFFERENT nested popup inside container
        const nestedWord = el.closest("[id*='word'], [class*='word-modal'], [class*='word-popup']");
        if (nestedWord && nestedWord !== container && container.contains(nestedWord)) continue;

        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        const low = txt.toLowerCase();
        const meta = this.getAttrMeta(el);

        // Strictly exclude X / Close / Language / Theme / Audio / Share buttons
        if (/^[×✕✖x]$/.test(low)) continue;
        if (/^(close|dismiss|share|listen|english|हिंदी|hinglish|a-|a\+|next|prev\s*lesson|next\s*lesson)$/i.test(low)) continue;
        if (txt.length > 48) continue;

        let score = 0;
        if (el.id === "snbRsBackTop") score += 100;

        // Exact patterns like "← All 50 Stories", "⬅ All Books", "← All 50 Lessons", "← Back"
        if (/^(←|⬅|‹|«|↩|◀)/i.test(txt)) score += 42;
        if (/(←|⬅|‹|«|↩)/i.test(txt)) score += 20;
        if (/\ball\s+\d*\s*(stories|story|lessons|lesson|books|book|chapters|chapter|topics|sets|tests)\b/i.test(low)) score += 45;
        if (/^(back\b|go\s*back|back\s+to\b|return\b|वापस|पीछे|सभी\s+(कहान|पाठ|किताब))/i.test(low)) score += 40;
        if (/\bback\b/i.test(low) && !/feedback|background/i.test(low)) score += 24;
        if (/(back|goback|allstories|alllessons|allbooks|showbooks|showstories|showlessons|backtolist)/i.test(meta)) score += 26;

        // Prefer buttons located in top 35% of the container & left side
        const eRect = el.getBoundingClientRect();
        if (eRect.top - cRect.top < 150) score += 10;
        if (eRect.left - cRect.left < cRect.width * 0.65) score += 6;

        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
      return bestScore >= 26 ? best : null;
    },

    // Finds the top-right "✕" / Close button of a modal or word popup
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

        let score = 0;
        if (/^[×✕✖x]$/.test(low)) score += 45;
        if (/^(close|बंद|बंद\s*करें|done|ok|got\s*it|dismiss)$/i.test(low)) score += 30;
        if (/(close|dismiss|hide|cancel)/i.test(meta) && !/(open|show|back)/i.test(meta)) score += 22;

        const eRect = el.getBoundingClientRect();
        if (eRect.top - cRect.top < 120) score += 10;
        if (eRect.right >= cRect.right - 90) score += 8;

        if (score > bestScore) {
          bestScore = score;
          best = el;
        }
      }
      return bestScore >= 25 ? best : null;
    },

    // STRICT HOME-SCREEN INVARIANT: Exit Confirmation can ONLY open when this returns TRUE!
    isStrictlyOnHomeScreen: function () {
      // 1. If ANY modal, book reader, word popup, cut-off screen, or overlay is open -> NOT home!
      const layers = this.getActiveOverlayLayers();
      if (layers.length > 0) return false;

      // 2. If ANY visible inner step-back button exists on screen (e.g. non-fixed tool page) -> NOT home!
      const pageBackBtn = this.findInnerStepBackButton(document.body);
      if (pageBackBtn) return false;

      // 3. Check what element sits at the center of the viewport — must NOT be a modal/reader/word card!
      try {
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 640;
        const centerEl = document.elementFromPoint(Math.floor(vw / 2), Math.floor(vh / 2));
        if (centerEl) {
          let cur = centerEl;
          for (let d = 0; d < 8 && cur && cur !== document.body; d++) {
            if (this.isOverlayElement(cur) || this.isWordPopupElement(cur)) {
              return false;
            }
            cur = cur.parentElement;
          }
        }
      } catch (e) {}

      return true;
    },
  };

  // ============================================================================
  // MODULE 2: DEVINE STATE AUDITOR (`DevineStateAuditor`)
  // Orphan Word-Popup Cleaner, Scroll-Lock Guard & Stale Frame Pruner
  // ============================================================================
  const DevineStateAuditor = {
    hideOrRemovePopupSafely: function (el) {
      if (!el || !el.isConnected) return;
      const closeBtn = NarrowDomClassifier.findCloseButton(el);
      if (closeBtn) {
        try { closeBtn.click(); } catch (e) {}
      }
      setTimeout(function () {
        if (!el.isConnected || !NarrowDomClassifier.isVisible(el)) return;
        if (el.tagName === "DIALOG" && typeof el.close === "function") {
          try { el.close(); } catch (e) {}
        }
        if (typeof el.className === "string") {
          el.classList.remove("open", "active", "show", "visible", "is-open", "is-active");
        }
        el.style.display = "none";
      }, 40);
    },

    // Runs whenever user closes a modal (via "✕" OR Back) to prevent orphaned word-screen locks!
    cleanupOrphanWordPopupsAndLocks: function () {
      const layers = NarrowDomClassifier.getActiveOverlayLayers();
      const hasBookOrReader = layers.some(function (el) {
        return !NarrowDomClassifier.isWordPopupElement(el);
      });

      // If no underlying reader/book modal is open anymore, any leftover word popup MUST be closed!
      if (!hasBookOrReader) {
        for (let i = 0; i < layers.length; i++) {
          if (NarrowDomClassifier.isWordPopupElement(layers[i])) {
            this.hideOrRemovePopupSafely(layers[i]);
          }
        }
      }

      // Release body/html scroll-lock cleanly when back on Homepage
      setTimeout(function () {
        if (NarrowDomClassifier.getActiveOverlayLayers().length === 0 && !document.getElementById(EXIT_MODAL_ID)) {
          if (document.body && document.body.style.overflow === "hidden") {
            document.body.style.overflow = "";
          }
          if (document.documentElement && document.documentElement.style.overflow === "hidden") {
            document.documentElement.style.overflow = "";
          }
        }
      }, 75);
    },

    pruneSafeSubViews: function () {
      for (let i = SAFE_SUBVIEW_STACK.length - 1; i >= 0; i--) {
        const s = SAFE_SUBVIEW_STACK[i];
        if (
          !s || !s.container || !s.container.isConnected || !NarrowDomClassifier.isVisible(s.container) ||
          !s.shownEl || !s.shownEl.isConnected || !NarrowDomClassifier.isVisible(s.shownEl)
        ) {
          SAFE_SUBVIEW_STACK.splice(i, 1);
        }
      }
    },

    // Strictly validates that an element is a safe non-overlay content pane (NEVER a modal/word popup!)
    isSafeNonOverlayPane: function (el) {
      if (!el || !el.isConnected || el.nodeType !== 1) return false;
      const cs = window.getComputedStyle(el);
      if (cs.position === "fixed" || cs.position === "absolute") return false;
      const meta = NarrowDomClassifier.getAttrMeta(el);
      if (/(modal|popup|overlay|word|meaning|dict|toast|dialog|backdrop|drawer|sheet)/i.test(meta)) {
        return false;
      }
      return true;
    },
  };

  // ============================================================================
  // OPTION B: SAFE NON-OVERLAY SUB-VIEW SNAPSHOTTER (ZERO WORD-POPUP RESURRECTION!)
  // ============================================================================
  function getContainerContentSig(container) {
    if (!container || !container.isConnected) return "";
    const heads = Array.from(container.querySelectorAll("h1, h2, h3, h4"))
      .filter(NarrowDomClassifier.isVisible.bind(NarrowDomClassifier))
      .slice(0, 3)
      .map(function (h) { return (h.textContent || "").trim().slice(0, 40); })
      .join("|");
    const backBtn = NarrowDomClassifier.findInnerStepBackButton(container);
    const backSig = backBtn ? (backBtn.textContent || "").trim().slice(0, 30) : "";
    const snippet = (container.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120);
    return heads + "||" + backSig + "||" + snippet;
  }

  function captureSafeClickSnapshot(targetEl) {
    const layers = NarrowDomClassifier.getActiveOverlayLayers();
    const scope = layers.length ? layers[0] : null;
    if (!scope || !scope.contains(targetEl)) return null;

    // Track ONLY direct/near non-overlay sibling panes (never fixed/absolute modals or word popups!)
    const panes = Array.from(scope.querySelectorAll("section, article, div"))
      .filter(function (el) {
        if (!DevineStateAuditor.isSafeNonOverlayPane(el)) return false;
        const r = el.getBoundingClientRect();
        return el.children.length > 0 && (r.height >= 90 || window.getComputedStyle(el).display === "none");
      })
      .slice(0, 30);

    const visMap = new Map();
    for (let i = 0; i < panes.length; i++) {
      const p = panes[i];
      visMap.set(p, {
        visible: NarrowDomClassifier.isVisible(p),
        display: p.style.display || "",
      });
    }

    return {
      scope: scope,
      layerCountBefore: layers.length,
      sigBefore: getContainerContentSig(scope),
      scrollTop: scope.scrollTop || 0,
      visMap: visMap,
    };
  }

  function evaluatePostClickDepthChange(snap) {
    if (!snap || IS_UNWINDING || EXIT_CONFIRMED) return;
    const layersNow = NarrowDomClassifier.getActiveOverlayLayers();
    // If a new overlay (like Word Meaning Popup) opened, MutationObserver already pushed history!
    if (layersNow.length > snap.layerCountBefore) return;
    if (!snap.scope || !snap.scope.isConnected || !NarrowDomClassifier.isVisible(snap.scope)) return;

    const sigAfter = getContainerContentSig(snap.scope);
    if (!sigAfter || sigAfter === snap.sigBefore) return;

    // A real forward inner navigation happened inside this tool (e.g. All Books -> Atomic Habits -> 50 Stories -> Lesson 1/50)!
    pushHistoryStep("inner_step");

    // Record safe non-overlay sibling swap ONLY if both shown & hidden panes share the same parent
    let shownPane = null;
    const hiddenSiblings = [];
    snap.visMap.forEach(function (prev, node) {
      if (!node.isConnected || !DevineStateAuditor.isSafeNonOverlayPane(node)) return;
      const nowVis = NarrowDomClassifier.isVisible(node);
      if (!prev.visible && nowVis) {
        const r = node.getBoundingClientRect();
        if (r.width >= 150 && r.height >= 90) shownPane = node;
      } else if (prev.visible && !nowVis) {
        hiddenSiblings.push({ el: node, prevDisplay: prev.display });
      }
    });

    if (shownPane && hiddenSiblings.length > 0) {
      const sameParentHidden = hiddenSiblings.filter(function (h) {
        return h.el.parentElement === shownPane.parentElement;
      });
      if (sameParentHidden.length > 0) {
        SAFE_SUBVIEW_STACK.push({
          container: snap.scope,
          shownEl: shownPane,
          shownPrevDisplay: snap.visMap.get(shownPane).display,
          hiddenEls: sameParentHidden,
          prevScrollTop: snap.scrollTop,
        });
      }
    }
  }

  // ============================================================================
  // BILINGUAL EXIT CONFIRMATION DIALOG (HOME SCREEN ONLY!)
  // ============================================================================
  function closeExitModalOnly() {
    const m = document.getElementById(EXIT_MODAL_ID);
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  function performRealWebsiteExit() {
    EXIT_CONFIRMED = true;
    closeExitModalOnly();
    const stepsBack = Math.max(1, CURRENT_HISTORY_DEPTH + 1);
    try {
      window.history.go(-stepsBack);
    } catch (e) {
      try { window.history.back(); } catch (e2) {}
    }
    setTimeout(function () {
      if (!document.hidden) {
        try { window.close(); } catch (e) {}
        setTimeout(function () {
          if (!document.hidden) {
            showToast("Browser tab band karein • Please close this tab to exit");
            EXIT_CONFIRMED = false;
            ROOT_GUARD_ARMED = false;
          }
        }, 250);
      }
    }, 420);
  }

  function showBilingualExitConfirm() {
    // FINAL HARD GATE: NEVER open Exit Confirmation if user is NOT strictly on Home Screen!
    if (!NarrowDomClassifier.isStrictlyOnHomeScreen()) {
      ensureGuardBuffer(1);
      return;
    }

    injectStylesOnce();
    if (document.getElementById(EXIT_MODAL_ID)) return;

    ensureGuardBuffer(1);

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
      ensureGuardBuffer(1);
    }
    function onConfirm(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      performRealWebsiteExit();
    }

    cancelBtn.addEventListener("click", onCancel, true);
    confirmBtn.addEventListener("click", onConfirm, true);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) onCancel(e);
    }, true);
  }

  // ============================================================================
  // MODULE 3: AGENTIC NAVIGATION CONTROLLER (`AgenticNavigationController`)
  // Exact 1-Step-Per-Back Execution — ZERO Step Skipping, ZERO Premature Exit!
  // ============================================================================
  function closeSingleOverlay(layerEl) {
    if (!layerEl || !layerEl.isConnected) return;

    if (layerEl.id === "snbCutoffResultScreen") {
      const rsBack = layerEl.querySelector("#snbRsBackTop");
      if (rsBack) {
        rsBack.click();
        return;
      }
      if (layerEl.parentNode) layerEl.parentNode.removeChild(layerEl);
      return;
    }

    const closeBtn = NarrowDomClassifier.findCloseButton(layerEl);
    if (closeBtn) {
      closeBtn.click();
    }

    const modalRoot = NarrowDomClassifier.getModalCloseTarget(layerEl);
    setTimeout(function () {
      if (!layerEl.isConnected || !NarrowDomClassifier.isVisible(layerEl)) {
        DevineStateAuditor.cleanupOrphanWordPopupsAndLocks();
        return;
      }
      if (modalRoot.tagName === "DIALOG" && typeof modalRoot.close === "function") {
        try { modalRoot.close(); } catch (e) {}
      }
      if (typeof modalRoot.className === "string") {
        modalRoot.classList.remove("open", "active", "show", "visible", "is-open", "is-active");
      }
      modalRoot.style.display = "none";
      if (layerEl !== modalRoot && NarrowDomClassifier.isVisible(layerEl)) {
        layerEl.style.display = "none";
      }
      DevineStateAuditor.cleanupOrphanWordPopupsAndLocks();
    }, 60);
  }

  function executeOneStepBack(source) {
    if (EXIT_CONFIRMED) return;

    // Anti-Double-Fire Guard: prevent same gesture (Android swipe + touchend) from unwinding 2 steps!
    const now = Date.now();
    if (source === "swipe" && (now - LAST_POPSTATE_TS < 450 || now - LAST_BACK_EXEC_TS < 350)) {
      return;
    }
    if (now - LAST_BACK_EXEC_TS < 170) {
      return;
    }
    LAST_BACK_EXEC_TS = now;

    // PRIORITY 0: If Bilingual Exit Modal is open -> Cancel it (stay on website)
    if (document.getElementById(EXIT_MODAL_ID)) {
      closeExitModalOnly();
      ensureGuardBuffer(1);
      return;
    }

    // PRIORITY 0B: Custom tool steps if explicitly registered
    if (CUSTOM_STEP_STACK.length > 0) {
      beginUnwindLock(260);
      const custom = CUSTOM_STEP_STACK.pop();
      try { custom.onBack(); } catch (e) {}
      ensureGuardBuffer(1);
      return;
    }

    DevineStateAuditor.pruneSafeSubViews();

    // Scan LIVE visible layers from innermost/topmost to outermost
    const layers = NarrowDomClassifier.getActiveOverlayLayers();

    // PRIORITY 1: Multiple stacked layers (e.g. Double-Tap Word Meaning Popup ON TOP OF Book Lesson Modal)
    // -> Close ONLY the topmost child layer (Word Popup)! Never touch the Book Modal underneath!
    if (layers.length >= 2) {
      beginUnwindLock(280);
      closeSingleOverlay(layers[0]);
      ensureGuardBuffer(2);
      return;
    }

    // PRIORITY 2 [OPTION A]: Single active overlay (or non-overlay tool page) WITH an Inner Step-Back Button
    // Example: "Atomic Habits • Lesson 1/50" has "← All 50 Stories" -> Click ONLY "← All 50 Stories"!
    // Example: "All 50 Stories" has "← All Books" -> Click ONLY "← All Books"!
    const activeScope = layers.length === 1 ? layers[0] : document.body;
    const innerBackBtn = NarrowDomClassifier.findInnerStepBackButton(activeScope);
    if (innerBackBtn) {
      beginUnwindLock(280);
      // Pop matching Option B snapshot if any so stacks stay clean
      if (SAFE_SUBVIEW_STACK.length > 0 && SAFE_SUBVIEW_STACK[SAFE_SUBVIEW_STACK.length - 1].container === activeScope) {
        SAFE_SUBVIEW_STACK.pop();
      }
      innerBackBtn.click();
      // User is STILL inside the tool -> ensure History Guard stays armed!
      ensureGuardBuffer(2);
      return;
    }

    // PRIORITY 3 [OPTION B]: Active overlay WITHOUT an inner step-back button
    if (layers.length === 1) {
      const topLayer = layers[0];
      beginUnwindLock(280);

      // 3A. Check safe non-overlay sibling sub-view swap inside this same container
      if (SAFE_SUBVIEW_STACK.length > 0) {
        const topSwap = SAFE_SUBVIEW_STACK[SAFE_SUBVIEW_STACK.length - 1];
        if (topSwap.container === topLayer && DevineStateAuditor.isSafeNonOverlayPane(topSwap.shownEl)) {
          SAFE_SUBVIEW_STACK.pop();
          topSwap.shownEl.style.display = topSwap.shownPrevDisplay || "none";
          for (let i = 0; i < topSwap.hiddenEls.length; i++) {
            const h = topSwap.hiddenEls[i];
            if (h.el && h.el.isConnected && DevineStateAuditor.isSafeNonOverlayPane(h.el)) {
              h.el.style.display = h.prevDisplay || "";
              if (!NarrowDomClassifier.isVisible(h.el)) h.el.style.display = "block";
            }
          }
          if (topSwap.container) topSwap.container.scrollTop = topSwap.prevScrollTop || 0;
          ensureGuardBuffer(1);
          return;
        }
      }

      // 3B. Top-level view of this modal/tool (e.g. All Books grid, Cut-Off Modal, Word Popup) -> Close ONLY this modal!
      closeSingleOverlay(topLayer);
      // Re-arm Home Guard so next Back on Homepage shows Bilingual Exit Confirmation (never instant exit!)
      ensureGuardBuffer(1);
      return;
    }

    // PRIORITY 4: STRICT HOME-SCREEN-ONLY EXIT CONFIRMATION
    // Only reaches here when layers.length === 0 AND no inner back button exists!
    if (NarrowDomClassifier.isStrictlyOnHomeScreen()) {
      showBilingualExitConfirm();
    } else {
      ensureGuardBuffer(1);
    }
  }

  // ============================================================================
  // EVENT WIRING: POPSTATE, USER GESTURES, RED-X AUDIT, DOM OBSERVER & SWIPE
  // ============================================================================
  window.addEventListener("popstate", function (ev) {
    if (EXIT_CONFIRMED) return;
    LAST_POPSTATE_TS = Date.now();

    if (ev.state && ev.state.token === SESSION_TOKEN && typeof ev.state.snbDepth === "number") {
      CURRENT_HISTORY_DEPTH = ev.state.snbDepth;
    } else {
      CURRENT_HISTORY_DEPTH = Math.max(0, CURRENT_HISTORY_DEPTH - 1);
    }

    // Co-exist cleanly with snb_cutoff_v9_patch.js's own Result Screen popstate handler!
    const hadCutoffResult = Boolean(document.getElementById("snbCutoffResultScreen"));
    if (hadCutoffResult) {
      setTimeout(function () {
        if (!document.getElementById("snbCutoffResultScreen")) {
          // Cut-Off patch already closed Result Screen -> just keep History Guard armed!
          ensureGuardBuffer(1);
        } else {
          executeOneStepBack("popstate");
        }
      }, 35);
      return;
    }

    executeOneStepBack("popstate");
  });

  // Track user gestures (arm Root Guard inside Chrome's user-activation window!)
  function onGestureStart() {
    LAST_GESTURE_TS = Date.now();
    if (!ROOT_GUARD_ARMED) ensureGuardBuffer(1);
  }
  document.addEventListener("pointerdown", onGestureStart, true);
  document.addEventListener("touchstart", onGestureStart, { capture: true, passive: true });

  function onUserActionClick(e) {
    LAST_GESTURE_TS = Date.now();
    if (!ROOT_GUARD_ARMED) ensureGuardBuffer(1);
    if (IS_UNWINDING) return;

    const target = e.target;
    if (!target || !target.closest) return;
    if (target.closest("#" + EXIT_MODAL_ID)) return;

    // Check if user manually clicked a red "✕" / Close button on any modal -> run Devine Orphan Cleaner!
    const clickedBtn = target.closest("button, a, [role='button'], [onclick]");
    if (clickedBtn) {
      const txt = (clickedBtn.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      const meta = NarrowDomClassifier.getAttrMeta(clickedBtn);
      if (/^[×✕✖x]$/.test(txt) || (/(close|dismiss)/i.test(meta) && !/back/i.test(meta))) {
        setTimeout(function () {
          DevineStateAuditor.cleanupOrphanWordPopupsAndLocks();
          DevineStateAuditor.pruneSafeSubViews();
        }, 70);
        return;
      }
      // If user clicked an inner Back button manually, don't push a forward step
      if (
        /^(←|⬅|‹|«|back\b|वापस|पीछे)/i.test(txt) ||
        /\ball\s+\d*\s*(stories|lessons|books|chapters)\b/i.test(txt)
      ) {
        return;
      }
    }

    // Cancel prior pending transition timers and check for forward inner drilldown
    for (let i = 0; i < PENDING_TIMERS.length; i++) clearTimeout(PENDING_TIMERS[i]);
    PENDING_TIMERS = [];

    LAST_CLICK_SNAP = captureSafeClickSnapshot(target);
    if (LAST_CLICK_SNAP) {
      PENDING_TIMERS.push(
        setTimeout(function () { evaluatePostClickDepthChange(LAST_CLICK_SNAP); }, 140),
        setTimeout(function () { evaluatePostClickDepthChange(LAST_CLICK_SNAP); }, 420)
      );
    }
  }

  document.addEventListener("click", onUserActionClick, true);
  document.addEventListener("dblclick", onUserActionClick, true);

  // Keyboard Escape -> exact 1-step back
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.getElementById(EXIT_MODAL_ID) || !NarrowDomClassifier.isStrictlyOnHomeScreen()) {
        e.preventDefault();
        executeOneStepBack("escape");
      }
    }
  }, true);

  // Left-edge finger swipe fallback (ONLY fires if OS native popstate did NOT already fire!)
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
      }, 95);
    }
  }, { capture: true, passive: true });

  // MutationObserver: Tracks every new modal / double-tap word screen & pushes a real History step
  function registerOpenedOverlay(el) {
    if (!NarrowDomClassifier.isOverlayElement(el)) return;
    if (OPENED_OVERLAY_ORDER.has(el)) return;
    const isRecentGesture = (Date.now() - LAST_GESTURE_TS) <= 2400;
    if (!isRecentGesture && el.id !== "snbCutoffResultScreen") return;

    OVERLAY_SEQ += 1;
    OPENED_OVERLAY_ORDER.set(el, OVERLAY_SEQ);
    pushHistoryStep(NarrowDomClassifier.isWordPopupElement(el) ? "word_popup" : "overlay");
  }

  function startDomObserver() {
    initRootSentinel();
    const obs = new MutationObserver(function (mutations) {
      if (IS_UNWINDING || EXIT_CONFIRMED) return;

      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === "childList") {
          for (let j = 0; j < m.addedNodes.length; j++) {
            const node = m.addedNodes[j];
            if (node && node.nodeType === 1) {
              registerOpenedOverlay(node);
              if (node.querySelectorAll) {
                const kids = node.querySelectorAll("[role='dialog'], dialog[open], [class*='modal'], [class*='popup'], [class*='overlay'], [class*='word'], [class*='meaning']");
                for (let k = 0; k < Math.min(kids.length, 6); k++) {
                  registerOpenedOverlay(kids[k]);
                }
              }
            }
          }
          if (m.removedNodes && m.removedNodes.length) {
            OPENED_OVERLAY_ORDER.forEach(function (_seq, el) {
              if (!el.isConnected || !NarrowDomClassifier.isVisible(el)) {
                OPENED_OVERLAY_ORDER.delete(el);
              }
            });
          }
        } else if (m.type === "attributes" && m.target && m.target.nodeType === 1) {
          if (NarrowDomClassifier.isOverlayElement(m.target)) {
            registerOpenedOverlay(m.target);
          } else if (OPENED_OVERLAY_ORDER.has(m.target) && !NarrowDomClassifier.isVisible(m.target)) {
            OPENED_OVERLAY_ORDER.delete(m.target);
          }
        }
      }
    });

    obs.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "hidden", "aria-hidden", "open"],
    });
  }

  // Public API for any custom tool to hook directly if needed
  window.SNB_BACK_ENGINE = {
    pushCustomStep: function (label, onBackCallback) {
      if (typeof onBackCallback !== "function") return;
      CUSTOM_STEP_STACK.push({ label: String(label || "step"), onBack: onBackCallback });
      pushHistoryStep("custom:" + label);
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
    document.addEventListener("DOMContentLoaded", startDomObserver);
  } else {
    startDomObserver();
  }
})();
