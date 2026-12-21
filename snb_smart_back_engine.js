/**
 * Sarkari Naukar Banega — Universal Step-By-Step Multi-Level Back & Exit Guard
 * ============================================================================
 * File name: snb_smart_back_engine.js (upload to GitHub repo root)
 * Add ONLY ONE LINE right before </body> in index.html (zero code deletion!):
 *   <script>(function(){var s=document.createElement("script");s.src="./snb_smart_back_engine.js?t="+Math.floor(Date.now()/300000);s.defer=true;document.body.appendChild(s);})();</script>
 *
 * Works across the ENTIRE website automatically:
 *   1. LIFO Multi-Level Navigation Stack synced with browser History API
 *      (works with Device Back Button, Android Finger Edge-Swipe Back,
 *      in-page Left-Edge Swipe fallback, and Keyboard Escape).
 *   2. 3-Layer Real-Time Depth Detection (Zero edits needed in existing tools):
 *      - Layer A (OVERLAY): Modals, popups, drawers, readers, double-tap word
 *        meaning screens, Cut-Off Predictor & Result Screen.
 *      - Layer B (VIEW_SWAP): Multi-step hidden/shown sub-views inside any tool
 *        (e.g. All Books -> Book -> 50 Lessons -> Lesson).
 *      - Layer C (DRILLDOWN): Dynamic innerHTML screen transitions inside any
 *        open tool/container (with native Back-button delegation).
 *   3. Exact 1-Step-Per-Back Unwinding:
 *      However many steps deep the user goes (2, 5, 10, 20+), each Back press
 *      unwinds ONLY ONE step cleanly without ever exiting the website directly.
 *   4. Bilingual Exit Confirmation Dialog (English + Hindi):
 *      Only appears when user is back on the Homepage with 0 open screens.
 *      Provides clear Cancel / रद्द करें and Confirm / बाहर जाएं buttons.
 */
(function () {
  "use strict";

  if (window.__SNB_SMART_BACK_LOADED__) return;
  window.__SNB_SMART_BACK_LOADED__ = true;

  const SESSION_TOKEN = "snb_nav_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const EXIT_MODAL_ID = "snbSmartExitModal";
  const EXIT_STYLE_ID = "snbSmartBackStyles";
  const TOAST_ID = "snbSmartBackToast";

  // Ignore our own guard UI & temporary loading overlays
  const IGNORED_IDS = new Set([
    EXIT_MODAL_ID,
    TOAST_ID,
    "snbCutoffAnalysisOverlay",
  ]);

  // Core navigation state
  const NAV_STACK = [];
  const TRACKED_OVERLAYS = new Set();
  let STEP_SEQ = 0;
  let ROOT_GUARD_ARMED = false;
  let CURRENT_HISTORY_DEPTH = 0;
  let IS_UNWINDING = false;
  let UNWIND_UNLOCK_TIMER = null;
  let EXIT_CONFIRMED = false;
  let LAST_USER_GESTURE_TS = 0;
  let PENDING_DRILLDOWN_TIMERS = [];
  let LAST_CLICK_SNAPSHOT = null;

  // ============================================================================
  // STYLES & BILINGUAL EXIT CONFIRMATION DIALOG (ENGLISH + HINDI)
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
        background: rgba(15, 23, 42, 0.64);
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
        box-shadow: 0 24px 60px rgba(15, 23, 42, 0.42);
        overflow: hidden;
        color: #0F172A;
        animation: snbExPop 0.18s ease-out;
      }
      @keyframes snbExPop {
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
        letter-spacing: 0.2px;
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
    }, 3200);
  }

  // ============================================================================
  // HISTORY API SENTINEL & DEPTH MANAGEMENT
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

  function armRootGuardOnUserGesture() {
    if (ROOT_GUARD_ARMED || EXIT_CONFIRMED) return;
    try {
      if (!window.history || !window.history.pushState) return;
      if (CURRENT_HISTORY_DEPTH === 0) {
        window.history.pushState({ __snbGuard: true, snbDepth: 1, token: SESSION_TOKEN }, "");
        CURRENT_HISTORY_DEPTH = 1;
      }
      ROOT_GUARD_ARMED = true;
    } catch (e) {}
  }

  function pushHistoryFrame(stepId) {
    if (EXIT_CONFIRMED) return;
    try {
      if (!window.history || !window.history.pushState) return;
      // Avoid double-pushing if snb_cutoff_v9_patch.js already pushed its own result state
      if (window.history.state && window.history.state.__snbCutoffResult) {
        return;
      }
      if (!ROOT_GUARD_ARMED) {
        armRootGuardOnUserGesture();
      }
      CURRENT_HISTORY_DEPTH += 1;
      window.history.pushState(
        { __snbStep: true, stepId: stepId, snbDepth: CURRENT_HISTORY_DEPTH, token: SESSION_TOKEN },
        ""
      );
    } catch (e) {}
  }

  function beginUnwindLock(ms) {
    IS_UNWINDING = true;
    if (UNWIND_UNLOCK_TIMER) clearTimeout(UNWIND_UNLOCK_TIMER);
    UNWIND_UNLOCK_TIMER = setTimeout(function () {
      IS_UNWINDING = false;
      UNWIND_UNLOCK_TIMER = null;
    }, ms || 280);
  }

  // ============================================================================
  // DOM VISIBILITY, OVERLAY DETECTION & SMART BUTTON FINDERS
  // ============================================================================
  function isElementVisible(el) {
    if (!el || !el.isConnected || el.nodeType !== 1) return false;
    if (el.hidden || el.getAttribute("aria-hidden") === "true") return false;
    const cs = window.getComputedStyle(el);
    if (!cs || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 12 && rect.height > 12;
  }

  function getZIndex(el) {
    try {
      const z = parseInt(window.getComputedStyle(el).zIndex, 10);
      return isNaN(z) ? 0 : z;
    } catch (e) {
      return 0;
    }
  }

  function isOverlayCandidate(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el === document.body || el === document.documentElement) return false;
    const tag = (el.tagName || "").toUpperCase();
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "LINK" || tag === "META" || tag === "HEADER" || tag === "NAV" || tag === "FOOTER") {
      return false;
    }
    if (el.id && IGNORED_IDS.has(el.id)) return false;
    if (el.closest && el.closest("#" + EXIT_MODAL_ID)) return false;
    if (!isElementVisible(el)) return false;

    const cs = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const pos = cs.position;
    const z = getZIndex(el);
    const vw = window.innerWidth || 360;
    const vh = window.innerHeight || 640;

    // Ignore tiny floating buttons / badges / FABs / small tooltips
    if (rect.width < 150 || rect.height < 85) return false;
    // Ignore sticky thin top bars or bottom nav bars
    if (rect.height < 95 && rect.width > vw * 0.8) return false;

    const idCls = ((el.id || "") + " " + (typeof el.className === "string" ? el.className : "")).toLowerCase();
    const hasModalHint = /(modal|popup|overlay|drawer|dialog|sheet|reader|meaning|word|dict|lesson|book|viewer|panel|screen|lightbox|backdrop|window|studio)/i.test(idCls);

    if (tag === "DIALOG" && el.hasAttribute("open")) return true;
    if (pos === "fixed") {
      // Fullscreen or substantial floating overlay/card/bottom-sheet
      if (rect.width >= vw * 0.55 || rect.height >= vh * 0.25 || hasModalHint || z >= 50) {
        return true;
      }
    }
    if (pos === "absolute" && z >= 20 && (hasModalHint || (rect.width >= vw * 0.65 && rect.height >= vh * 0.35))) {
      return true;
    }
    return false;
  }

  function isClickableVisible(el) {
    if (!isElementVisible(el)) return false;
    if (el.disabled || el.getAttribute("aria-disabled") === "true") return false;
    const cs = window.getComputedStyle(el);
    return cs.pointerEvents !== "none";
  }

  function getAttrMeta(el) {
    return (
      (el.id || "") + " " +
      (typeof el.className === "string" ? el.className : "") + " " +
      (el.getAttribute("aria-label") || "") + " " +
      (el.getAttribute("title") || "") + " " +
      (el.getAttribute("onclick") || "") + " " +
      (el.getAttribute("data-action") || "")
    ).toLowerCase();
  }

  function findStepBackButton(container) {
    if (!container || !container.querySelectorAll) return null;
    const nodes = Array.from(
      container.querySelectorAll("button, a, [role='button'], [onclick], .back-btn, [class*='back'], [id*='back']")
    );
    let best = null;
    let bestScore = 0;

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!isClickableVisible(el)) continue;
      if (el.closest("#" + EXIT_MODAL_ID)) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const lowTxt = txt.toLowerCase();
      const meta = getAttrMeta(el);

      // Exclude pure modal-close X buttons here (those belong to findCloseButton)
      if (/^[×✕✖x]$/.test(lowTxt) || (lowTxt === "close" && meta.indexOf("back") === -1)) {
        continue;
      }
      if (txt.length > 42) continue;

      let score = 0;
      if (el.id === "snbRsBackTop") score += 100;
      if (/^(←|⬅|‹|«|back\b|go\s*back|वापस|पीछे)/i.test(lowTxt)) score += 35;
      if (/\bback\b|←|⬅|वापस|पीछे/i.test(lowTxt)) score += 20;
      if (/back|prev|return|allbook|lessonlist/i.test(meta)) score += 18;
      if (/(all\s+books|all\s+lessons|back\s+to)/i.test(lowTxt)) score += 22;

      // Prefer buttons near the top header of the container
      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      if (eRect.top - cRect.top < 110) score += 8;

      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return bestScore >= 18 ? best : null;
  }

  function findCloseButton(container) {
    if (!container || !container.querySelectorAll) return null;
    const nodes = Array.from(
      container.querySelectorAll("button, a, [role='button'], [onclick], span, div")
    );
    let best = null;
    let bestScore = 0;

    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (!isClickableVisible(el)) continue;
      if (el.closest("#" + EXIT_MODAL_ID)) continue;
      if (el.children.length > 2) continue;
      const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      const lowTxt = txt.toLowerCase();
      const meta = getAttrMeta(el);
      if (txt.length > 24) continue;

      let score = 0;
      if (el.id === "snbRsBackTop") score += 90;
      if (/^[×✕✖x]$/.test(lowTxt)) score += 40;
      if (/^(close|बंद|बंद\s*करें|done|ok|dismiss)$/i.test(lowTxt)) score += 28;
      if (/(close|dismiss|hide|cancel)/i.test(meta) && !/open|show/i.test(meta)) score += 22;

      const cRect = container.getBoundingClientRect();
      const eRect = el.getBoundingClientRect();
      if (eRect.top - cRect.top < 110) score += 10;

      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return bestScore >= 22 ? best : null;
  }

  function findTopmostVisibleOverlay() {
    const all = Array.from(document.querySelectorAll("body *"));
    const visibleOverlays = [];
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (isOverlayCandidate(el)) {
        visibleOverlays.push({ el: el, z: getZIndex(el), order: i });
      }
    }
    if (!visibleOverlays.length) return null;

    // Remove parent overlays that contain a visible child overlay so we always pick the INNERMOST/TOPMOST layer!
    const leafOverlays = visibleOverlays.filter(function (item) {
      return !visibleOverlays.some(function (other) {
        return other.el !== item.el && item.el.contains(other.el);
      });
    });

    leafOverlays.sort(function (a, b) {
      return (b.z - a.z) || (b.order - a.order);
    });
    return leafOverlays[0].el;
  }

  function restoreBodyScrollIfNoOverlays() {
    setTimeout(function () {
      if (!findTopmostVisibleOverlay() && !document.getElementById(EXIT_MODAL_ID)) {
        if (document.body && document.body.style.overflow === "hidden") {
          document.body.style.overflow = "";
        }
        if (document.documentElement && document.documentElement.style.overflow === "hidden") {
          document.documentElement.style.overflow = "";
        }
      }
    }, 60);
  }

  // ============================================================================
  // STACK PUSH / PRUNE / VIEW FINGERPRINTING
  // ============================================================================
  function getContainerFingerprint(container) {
    if (!container || !container.isConnected) return "";
    const headings = Array.from(container.querySelectorAll("h1, h2, h3, h4"))
      .filter(isElementVisible)
      .slice(0, 3)
      .map(function (h) { return (h.textContent || "").trim().slice(0, 45); })
      .join("|");
    const backBtn = findStepBackButton(container);
    const backTxt = backBtn ? (backBtn.textContent || "").trim().slice(0, 25) : "";
    const bodySig = (container.textContent || "").replace(/\s+/g, " ").trim().slice(0, 140);
    return headings + "##" + backTxt + "##" + bodySig;
  }

  function pushStep(frame) {
    if (IS_UNWINDING || EXIT_CONFIRMED) return;
    STEP_SEQ += 1;
    frame.id = STEP_SEQ;
    frame.ts = Date.now();
    NAV_STACK.push(frame);
    pushHistoryFrame(frame.id);
  }

  function isFrameStillAlive(frame) {
    if (!frame) return false;
    if (frame.type === "CUSTOM") return true;
    if (frame.type === "OVERLAY") {
      return Boolean(frame.el && frame.el.isConnected && isElementVisible(frame.el));
    }
    if (frame.type === "VIEW_SWAP") {
      return Boolean(
        frame.container && frame.container.isConnected && isElementVisible(frame.container) &&
        frame.shownEl && frame.shownEl.isConnected && isElementVisible(frame.shownEl)
      );
    }
    if (frame.type === "DRILLDOWN") {
      if (!frame.container || !frame.container.isConnected || !isElementVisible(frame.container)) {
        return false;
      }
      // If content already returned to the pre-drilldown fingerprint manually, frame is stale
      if (frame.beforeFingerprint && getContainerFingerprint(frame.container) === frame.beforeFingerprint) {
        return false;
      }
      return true;
    }
    return false;
  }

  function pruneStaleFrames() {
    for (let i = NAV_STACK.length - 1; i >= 0; i--) {
      const f = NAV_STACK[i];
      if (!isFrameStillAlive(f)) {
        if (f.type === "OVERLAY" && f.el) TRACKED_OVERLAYS.delete(f.el);
        NAV_STACK.splice(i, 1);
      }
    }
  }

  // ============================================================================
  // 3-LAYER REAL-TIME NAVIGATION DETECTOR (OVERLAY + VIEW_SWAP + DRILLDOWN)
  // ============================================================================
  function trackNewOverlay(el, wasDynamicallyAdded) {
    if (!isOverlayCandidate(el)) return;
    if (TRACKED_OVERLAYS.has(el)) return;
    // Do not push background non-user overlays unless it's our own Result Screen
    const isRecentGesture = (Date.now() - LAST_USER_GESTURE_TS) <= 2200;
    if (!isRecentGesture && el.id !== "snbCutoffResultScreen") return;

    TRACKED_OVERLAYS.add(el);
    pushStep({
      type: "OVERLAY",
      el: el,
      wasDynamicallyAdded: Boolean(wasDynamicallyAdded),
      prevDisplay: el.style.display || "",
      prevClassName: typeof el.className === "string" ? el.className : "",
    });
  }

  function captureViewStateSnapshot(container) {
    if (!container || !container.isConnected) return null;
    const directAndNear = Array.from(container.querySelectorAll("section, article, div"))
      .filter(function (el) {
        if (el.closest("#" + EXIT_MODAL_ID)) return false;
        const r = el.getBoundingClientRect();
        return (el.children.length > 0) && (r.height >= 80 || window.getComputedStyle(el).display === "none");
      })
      .slice(0, 40);

    const visMap = new Map();
    for (let i = 0; i < directAndNear.length; i++) {
      const node = directAndNear[i];
      visMap.set(node, {
        visible: isElementVisible(node),
        display: node.style.display || "",
        className: typeof node.className === "string" ? node.className : "",
      });
    }
    return {
      container: container,
      fingerprint: getContainerFingerprint(container),
      scrollTop: container.scrollTop || 0,
      visMap: visMap,
      stackDepthAtClick: NAV_STACK.length,
    };
  }

  function evaluatePostClickTransition(snapshot) {
    if (!snapshot || IS_UNWINDING || EXIT_CONFIRMED) return;
    const container = snapshot.container;
    if (!container || !container.isConnected || !isElementVisible(container)) return;
    // If MutationObserver already pushed an OVERLAY for this tap, don't duplicate!
    if (NAV_STACK.length > snapshot.stackDepthAtClick) return;

    // 1. Check for VIEW_SWAP (a child sub-view switched hidden->visible while sibling switched visible->hidden)
    let newlyShown = null;
    const newlyHidden = [];
    snapshot.visMap.forEach(function (prev, node) {
      if (!node.isConnected) return;
      const nowVis = isElementVisible(node);
      if (!prev.visible && nowVis) {
        const r = node.getBoundingClientRect();
        if (r.width >= 150 && r.height >= 90) {
          if (!newlyShown || (r.width * r.height) > (newlyShown.getBoundingClientRect().width * newlyShown.getBoundingClientRect().height)) {
            newlyShown = node;
          }
        }
      } else if (prev.visible && !nowVis) {
        newlyHidden.push({ el: node, prevDisplay: prev.display, prevClassName: prev.className });
      }
    });

    if (newlyShown && newlyHidden.length > 0) {
      pushStep({
        type: "VIEW_SWAP",
        container: container,
        shownEl: newlyShown,
        shownPrevDisplay: snapshot.visMap.get(newlyShown).display,
        shownPrevClassName: snapshot.visMap.get(newlyShown).className,
        hiddenEls: newlyHidden,
        prevScrollTop: snapshot.scrollTop,
      });
      return;
    }

    // 2. Check for DRILLDOWN (dynamic innerHTML navigation inside the same tool/modal)
    const afterFp = getContainerFingerprint(container);
    if (afterFp && afterFp !== snapshot.fingerprint) {
      // Confirm a meaningful view transition happened (either a step-back button exists inside container OR major heading changed)
      const beforeHead = snapshot.fingerprint.split("##")[0];
      const afterHead = afterFp.split("##")[0];
      const hasBack = Boolean(findStepBackButton(container));
      if (hasBack || (afterHead && afterHead !== beforeHead)) {
        // Avoid pushing duplicate DRILLDOWN with identical afterFingerprint
        const top = NAV_STACK[NAV_STACK.length - 1];
        if (top && top.type === "DRILLDOWN" && top.afterFingerprint === afterFp) {
          return;
        }
        pushStep({
          type: "DRILLDOWN",
          container: container,
          beforeFingerprint: snapshot.fingerprint,
          afterFingerprint: afterFp,
          prevScrollTop: snapshot.scrollTop,
        });
      }
    }
  }

  function scheduleTransitionCheck(targetEl) {
    // Cancel pending checks from previous rapid taps
    for (let i = 0; i < PENDING_DRILLDOWN_TIMERS.length; i++) {
      clearTimeout(PENDING_DRILLDOWN_TIMERS[i]);
    }
    PENDING_DRILLDOWN_TIMERS = [];

    if (!targetEl || !targetEl.closest) return;
    if (targetEl.closest("#" + EXIT_MODAL_ID)) return;

    // Do NOT record a forward drilldown if user intentionally tapped a Back or Close button!
    const btnEl = targetEl.closest("button, a, [role='button'], [onclick]");
    if (btnEl) {
      const txt = (btnEl.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      const meta = getAttrMeta(btnEl);
      if (
        /^[×✕✖x]$/.test(txt) ||
        /^(←|⬅|‹|back\b|close|cancel|वापस|पीछे|बंद)/i.test(txt) ||
        /(goback|closemodal|closepopup|snbrsback|snbrsclose)/i.test(meta)
      ) {
        return;
      }
    }

    // Find the active modal/tool container (if inside one)
    const activeOverlay = findTopmostVisibleOverlay();
    if (!activeOverlay || !activeOverlay.contains(targetEl)) return;

    LAST_CLICK_SNAPSHOT = captureViewStateSnapshot(activeOverlay);
    if (!LAST_CLICK_SNAPSHOT) return;

    PENDING_DRILLDOWN_TIMERS.push(
      setTimeout(function () { evaluatePostClickTransition(LAST_CLICK_SNAPSHOT); }, 130),
      setTimeout(function () { evaluatePostClickTransition(LAST_CLICK_SNAPSHOT); }, 360)
    );
  }

  // ============================================================================
  // UNWIND ENGINE (EXACT 1-STEP BACK EXECUTION)
  // ============================================================================
  function closeOverlayElement(el, frame) {
    if (!el || !el.isConnected) return;

    if (el.id === "snbCutoffResultScreen") {
      const rsBack = el.querySelector("#snbRsBackTop");
      if (rsBack) {
        rsBack.click();
        return;
      }
      if (el.parentNode) el.parentNode.removeChild(el);
      return;
    }

    // 1. Try native Close button first (ideal for Word Popup / Modal / Drawer)
    const closeBtn = findCloseButton(el);
    if (closeBtn) {
      closeBtn.click();
    } else {
      const backBtn = findStepBackButton(el);
      if (backBtn) backBtn.click();
    }

    // 2. Deterministic verification fallback (if button didn't exist or didn't close el)
    setTimeout(function () {
      if (!el.isConnected || !isElementVisible(el)) {
        restoreBodyScrollIfNoOverlays();
        return;
      }
      if (el.tagName === "DIALOG" && typeof el.close === "function") {
        try { el.close(); } catch (e) {}
      }
      if (frame && frame.wasDynamicallyAdded && el.parentNode) {
        el.parentNode.removeChild(el);
      } else {
        if (typeof el.className === "string") {
          el.classList.remove("open", "active", "show", "visible", "is-open", "is-active");
        }
        el.style.display = "none";
      }
      restoreBodyScrollIfNoOverlays();
    }, 65);
  }

  function unwindSingleFrame(frame) {
    beginUnwindLock(320);

    if (frame.type === "CUSTOM" && typeof frame.onBack === "function") {
      try { frame.onBack(); } catch (e) {}
      return true;
    }

    if (frame.type === "OVERLAY") {
      TRACKED_OVERLAYS.delete(frame.el);
      closeOverlayElement(frame.el, frame);
      return true;
    }

    if (frame.type === "VIEW_SWAP") {
      const backBtn = findStepBackButton(frame.container);
      if (backBtn) backBtn.click();

      setTimeout(function () {
        if (frame.shownEl && frame.shownEl.isConnected && isElementVisible(frame.shownEl)) {
          // Native back didn't swap -> deterministically restore exact previous sub-view!
          if (frame.shownPrevClassName !== undefined) frame.shownEl.className = frame.shownPrevClassName;
          frame.shownEl.style.display = frame.shownPrevDisplay || "none";
          for (let i = 0; i < frame.hiddenEls.length; i++) {
            const h = frame.hiddenEls[i];
            if (h.el && h.el.isConnected) {
              if (h.prevClassName !== undefined) h.el.className = h.prevClassName;
              h.el.style.display = h.prevDisplay || "";
              if (!isElementVisible(h.el)) h.el.style.display = "block";
            }
          }
          if (frame.container) frame.container.scrollTop = frame.prevScrollTop || 0;
        }
      }, 65);
      return true;
    }

    if (frame.type === "DRILLDOWN") {
      const beforeUnwindFp = getContainerFingerprint(frame.container);
      const backBtn = findStepBackButton(frame.container);
      if (backBtn) {
        backBtn.click();
        setTimeout(function () {
          // If native in-view Back button was gone/no-op, leave remaining container frame for next step
          if (frame.container && getContainerFingerprint(frame.container) === beforeUnwindFp && frame.prevScrollTop !== undefined) {
            frame.container.scrollTop = frame.prevScrollTop;
          }
        }, 85);
        return true;
      }
      // No in-view back button left -> try closing the next frame if applicable
      return false;
    }

    return false;
  }

  // ============================================================================
  // BILINGUAL EXIT CONFIRMATION MODAL (ENGLISH + HINDI)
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
    // Fallback if opened as first page in a brand-new standalone tab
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
    injectStylesOnce();
    if (document.getElementById(EXIT_MODAL_ID)) return;

    // Re-arm guard immediately so pressing Back while popup is visible doesn't exit silently
    try {
      CURRENT_HISTORY_DEPTH = Math.max(1, CURRENT_HISTORY_DEPTH + 1);
      window.history.pushState({ __snbGuard: true, snbDepth: CURRENT_HISTORY_DEPTH, token: SESSION_TOKEN }, "");
      ROOT_GUARD_ARMED = true;
    } catch (e) {}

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
  // MASTER STEP-BACK CONTROLLER (CALLED BY POPSTATE, EDGE SWIPE & ESCAPE)
  // ============================================================================
  function handleStepBack(fromPopstate) {
    if (EXIT_CONFIRMED) return;

    // 1. If Exit Confirmation modal is currently open -> Back acts as Cancel (stay safe!)
    if (document.getElementById(EXIT_MODAL_ID)) {
      closeExitModalOnly();
      return;
    }

    // 2. Clean out any stale frames already closed manually by user
    pruneStaleFrames();

    // 3. Unwind exact topmost frame from LIFO stack
    while (NAV_STACK.length > 0) {
      const topFrame = NAV_STACK.pop();
      if (unwindSingleFrame(topFrame)) {
        return;
      }
    }

    // 4. Live DOM Safety Scan: if ANY un-tracked modal/overlay/word-screen is open, close it first!
    const liveOverlay = findTopmostVisibleOverlay();
    if (liveOverlay) {
      beginUnwindLock(300);
      // If this overlay has an internal step-back button (still inside a sub-view), step back 1 level first!
      const innerBack = findStepBackButton(liveOverlay);
      if (innerBack && liveOverlay.id !== "snbCutoffResultScreen") {
        innerBack.click();
        // Keep history guard armed since user is still inside the website
        if (fromPopstate && CURRENT_HISTORY_DEPTH === 0) {
          try {
            CURRENT_HISTORY_DEPTH = 1;
            window.history.pushState({ __snbGuard: true, snbDepth: 1, token: SESSION_TOKEN }, "");
          } catch (e) {}
        }
        return;
      }
      closeOverlayElement(liveOverlay, null);
      if (fromPopstate && CURRENT_HISTORY_DEPTH === 0) {
        try {
          CURRENT_HISTORY_DEPTH = 1;
          window.history.pushState({ __snbGuard: true, snbDepth: 1, token: SESSION_TOKEN }, "");
        } catch (e) {}
      }
      return;
    }

    // 5. Truly on Homepage with 0 open screens -> Ask Bilingual Exit Confirmation!
    showBilingualExitConfirm();
  }

  // ============================================================================
  // LISTENERS: POPSTATE, USER GESTURES, MUTATION OBSERVER, EDGE SWIPE & ESCAPE
  // ============================================================================
  window.addEventListener("popstate", function (ev) {
    if (EXIT_CONFIRMED) return;
    if (ev.state && ev.state.token === SESSION_TOKEN && typeof ev.state.snbDepth === "number") {
      CURRENT_HISTORY_DEPTH = ev.state.snbDepth;
    } else {
      CURRENT_HISTORY_DEPTH = Math.max(0, CURRENT_HISTORY_DEPTH - 1);
    }

    // If snb_cutoff_v9_patch.js already closed #snbCutoffResultScreen on this same popstate, don't double-unwind!
    const top = NAV_STACK[NAV_STACK.length - 1];
    if (top && top.type === "OVERLAY" && top.el && top.el.id === "snbCutoffResultScreen") {
      setTimeout(function () {
        if (!document.getElementById("snbCutoffResultScreen")) {
          TRACKED_OVERLAYS.delete(top.el);
          const idx = NAV_STACK.indexOf(top);
          if (idx !== -1) NAV_STACK.splice(idx, 1);
        } else {
          handleStepBack(true);
        }
      }, 30);
      return;
    }

    handleStepBack(true);
  });

  // Track real user gestures (arms Root Sentinel inside Chrome's user-activation window!)
  function onUserPointerStart() {
    LAST_USER_GESTURE_TS = Date.now();
    if (!ROOT_GUARD_ARMED) armRootGuardOnUserGesture();
  }
  document.addEventListener("pointerdown", onUserPointerStart, true);
  document.addEventListener("touchstart", onUserPointerStart, { capture: true, passive: true });
  document.addEventListener("click", function (e) {
    LAST_USER_GESTURE_TS = Date.now();
    if (!ROOT_GUARD_ARMED) armRootGuardOnUserGesture();
    if (!IS_UNWINDING) scheduleTransitionCheck(e.target);
  }, true);
  document.addEventListener("dblclick", function (e) {
    LAST_USER_GESTURE_TS = Date.now();
    if (!ROOT_GUARD_ARMED) armRootGuardOnUserGesture();
    if (!IS_UNWINDING) scheduleTransitionCheck(e.target);
  }, true);

  // Keyboard Escape support
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (document.getElementById(EXIT_MODAL_ID) || NAV_STACK.length > 0 || findTopmostVisibleOverlay()) {
        e.preventDefault();
        handleStepBack(false);
      }
    }
  }, true);

  // Left-edge finger swipe fallback (for WebViews / browsers without system edge-swipe)
  let SWIPE_START = null;
  document.addEventListener("touchstart", function (e) {
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= 26) {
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
    if (dx >= 78 && dy < 48 && dt < 650) {
      handleStepBack(false);
    }
  }, { capture: true, passive: true });

  // Real-Time DOM Observer for Modals, Word Popups, Drawers & Overlays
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
              trackNewOverlay(node, true);
              if (node.querySelectorAll) {
                const nested = node.querySelectorAll("[role='dialog'], dialog[open], [class*='modal'], [class*='popup'], [class*='overlay'], [class*='word'], [class*='meaning']");
                for (let k = 0; k < Math.min(nested.length, 6); k++) {
                  trackNewOverlay(nested[k], true);
                }
              }
            }
          }
          if (m.removedNodes && m.removedNodes.length) {
            pruneStaleFrames();
          }
        } else if (m.type === "attributes" && m.target && m.target.nodeType === 1) {
          if (isOverlayCandidate(m.target)) {
            trackNewOverlay(m.target, false);
          } else if (TRACKED_OVERLAYS.has(m.target) && !isElementVisible(m.target)) {
            pruneStaleFrames();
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

  // Optional Clean Public API for any custom tool to hook into directly
  window.SNB_BACK_ENGINE = {
    pushCustomStep: function (label, onBackCallback) {
      if (typeof onBackCallback !== "function") return;
      pushStep({ type: "CUSTOM", label: String(label || "step"), onBack: onBackCallback });
    },
    stepBack: function () {
      handleStepBack(false);
    },
    getDepth: function () {
      pruneStaleFrames();
      return NAV_STACK.length;
    },
    showExitConfirm: showBilingualExitConfirm,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startDomObserver);
  } else {
    startDomObserver();
  }
})();
