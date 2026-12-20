/**
 * Sarkari Naukar Banega — Shift-Wise Cut-Off Predictor Plug-In (v11.0)
 * Upload directly to GitHub repo root as: snb_cutoff_v9_patch.js
 */
(function () {
  "use strict";

  const DB_URL = "./v8_cutoff_verified_db.json";
  const RETENTION_DAYS = 20;
  const ANALYSIS_SECONDS = 15;
  const ROOT_ID = "snbCutoffCleanRoot";
  const STYLE_ID = "snbCutoffCleanStyles";
  const OVERLAY_ID = "snbCutoffAnalysisOverlay";
  const RESULT_SCREEN_ID = "snbCutoffResultScreen";
  const HIDDEN_CLASS = "snb-legacy-hidden";

  const CAT_LABELS = {
    UR: "UR (General)",
    OBC: "OBC",
    EWS: "EWS",
    SC: "SC",
    ST: "ST",
  };

  const HOMEPAGE_MARKERS = [
    "TRENDING FORMS",
    "BREAKING NEWS",
    "USEFUL TOOLS",
    "MIND AND KNOWLEDGE BOOSTER",
    "ALL BOOKS LIBRARY",
  ];

  let CUTOFF_DB = null;
  let IS_LOADING_DB = false;
  let ACTIVE_TIMER = null;
  let RESULT_HISTORY_PUSHED = false;
  let LAST_MODAL_CONTAINER = null;

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function isWithinLast20Days(isoDate, expiresAtIso) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    const nowMs = Date.now();
    if (expiresAtIso) {
      const expMs = Date.parse(expiresAtIso);
      if (!isNaN(expMs) && nowMs > expMs) return false;
    }
    const examEndMs = Date.parse(isoDate + "T23:59:59+05:30");
    const examStartMs = Date.parse(isoDate + "T00:00:00+05:30");
    if (isNaN(examEndMs) || isNaN(examStartMs)) return false;
    const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;
    if (nowMs - examEndMs > retentionMs) return false;
    if (examStartMs > nowMs + 24 * 60 * 60 * 1000) return false;
    return true;
  }

  function formatWindowRange() {
    const now = new Date();
    const start = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const fmt = function (dt) {
      return dt.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      });
    };
    return fmt(start) + " – " + fmt(now);
  }

  function formatRangeObj(r) {
    if (!r) return "-";
    if (typeof r === "object" && r.min !== undefined && r.max !== undefined) {
      return r.min === r.max ? String(r.min) : (r.min + " – " + r.max);
    }
    return String(r);
  }

  function injectStylesOnce() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${ROOT_ID}, #${ROOT_ID} *,
      #${RESULT_SCREEN_ID}, #${RESULT_SCREEN_ID} * {
        box-sizing: border-box;
      }
      #${ROOT_ID} {
        width: 100%;
        max-width: 100%;
        margin: 10px 0 4px 0;
        padding: 4px 2px 10px 2px;
        background: transparent;
        overflow-x: hidden;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
        text-align: left;
      }
      #${ROOT_ID} .snb-co-field { margin-bottom: 12px; width: 100%; }
      #${ROOT_ID} label {
        display: block; font-size: 13px; font-weight: 800; color: #0F172A;
        margin: 0 0 5px 0; line-height: 1.3;
      }
      #${ROOT_ID} select, #${ROOT_ID} input {
        display: block; width: 100%; max-width: 100%; min-height: 44px;
        padding: 10px 10px; border: 1.6px solid #CBD5E1; border-radius: 11px;
        font-size: 13.5px; font-weight: 600; color: #0F172A; background-color: #FFFFFF; outline: none;
      }
      #${ROOT_ID} select:focus, #${ROOT_ID} input:focus {
        border-color: #3B4CCA; box-shadow: 0 0 0 3px rgba(59, 76, 202, 0.14);
      }
      #${ROOT_ID} select:disabled { background-color: #F1F5F9; color: #64748B; cursor: not-allowed; }
      #${ROOT_ID} .snb-co-meta {
        margin-top: 6px; font-size: 11.4px; color: #334155; font-weight: 600;
        line-height: 1.45; word-break: break-word;
      }
      #${ROOT_ID} .snb-co-info {
        margin-bottom: 12px; padding: 10px 12px; border-radius: 10px;
        border: 1.2px solid #CBD5E1; background: #F8FAFC; color: #334155;
        font-size: 12px; font-weight: 600; line-height: 1.45;
      }
      #${ROOT_ID} .snb-co-grid2 {
        display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; width: 100%;
      }
      #${ROOT_ID} .snb-co-btn {
        display: block; width: 100%; padding: 13px 14px; border: none; border-radius: 12px;
        background: linear-gradient(135deg, #3B4CCA, #4338CA); color: #FFFFFF;
        font-size: 14px; font-weight: 800; line-height: 1.3; cursor: pointer; margin-top: 4px;
      }
      #${ROOT_ID} .snb-co-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .${HIDDEN_CLASS} { display: none !important; visibility: hidden !important; }

      /* ===== 15-SECOND TRANSPARENT SCANNING & ANALYSIS OVERLAY ===== */
      #${OVERLAY_ID} {
        position: fixed; inset: 0; z-index: 2147483640;
        background: rgba(15, 23, 42, 0.48);
        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center; padding: 16px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${OVERLAY_ID} .snb-glass-card {
        width: 100%; max-width: 385px; background: rgba(15, 23, 42, 0.78);
        border: 1.6px solid rgba(250, 204, 21, 0.7); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.44);
        border-radius: 18px; padding: 18px 16px 16px 16px; color: #F8FAFC; text-align: center;
      }
      #${OVERLAY_ID} .snb-ring-wrap {
        width: 80px; height: 80px; margin: 0 auto 10px auto; position: relative;
        display: flex; align-items: center; justify-content: center;
      }
      #${OVERLAY_ID} .snb-spinner {
        position: absolute; inset: 0; border-radius: 50%;
        border: 4px solid rgba(255, 255, 255, 0.16);
        border-top-color: #FACC15; border-right-color: #38BDF8;
        animation: snbSpinRing 1.05s linear infinite;
      }
      @keyframes snbSpinRing { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      #${OVERLAY_ID} .snb-sec-num { font-size: 24px; font-weight: 900; color: #FDE047; }
      #${OVERLAY_ID} .snb-ov-title { font-size: 14.8px; font-weight: 900; color: #FFFFFF; margin-bottom: 4px; }
      #${OVERLAY_ID} .snb-ov-sub { font-size: 11.8px; font-weight: 700; color: #BAE6FD; margin-bottom: 12px; }
      #${OVERLAY_ID} .snb-bar-track {
        width: 100%; height: 8px; border-radius: 99px; background: rgba(255, 255, 255, 0.16);
        overflow: hidden; margin-bottom: 12px;
      }
      #${OVERLAY_ID} .snb-bar-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #F59E0B, #FACC15, #38BDF8);
        border-radius: 99px; transition: width 0.25s linear;
      }
      #${OVERLAY_ID} .snb-steps { list-style: none; margin: 0; padding: 0; text-align: left; }
      #${OVERLAY_ID} .snb-steps li {
        font-size: 11.8px; font-weight: 600; padding: 5px 8px; margin-bottom: 4px; border-radius: 8px;
        color: rgba(226, 232, 240, 0.65); background: rgba(255, 255, 255, 0.06);
        display: flex; align-items: center; gap: 7px;
      }
      #${OVERLAY_ID} .snb-steps li.active {
        color: #FEF08A; background: rgba(250, 204, 21, 0.16);
        border: 1px solid rgba(250, 204, 21, 0.45); font-weight: 800;
      }
      #${OVERLAY_ID} .snb-steps li.done { color: #86EFAC; background: rgba(34, 197, 94, 0.14); }

      /* ===== DEDICATED NEW RESULT SCREEN (BIG CUT-OFF BOX + NEXT PLAN + SECTIONALS) ===== */
      #${RESULT_SCREEN_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483646;
        background: #F1F5F9;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        pointer-events: auto !important;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
      }
      #${RESULT_SCREEN_ID} .snb-rs-topbar {
        position: sticky; top: 0; z-index: 20;
        background: linear-gradient(135deg, #1E3A8A, #3B4CCA);
        color: #FFFFFF;
        padding: 13px 14px;
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.22);
        pointer-events: auto !important;
      }
      #${RESULT_SCREEN_ID} .snb-rs-back {
        background: rgba(255, 255, 255, 0.22);
        border: 1.5px solid rgba(255, 255, 255, 0.45);
        color: #FFFFFF; border-radius: 10px; padding: 9px 14px;
        min-height: 38px;
        font-size: 13px; font-weight: 800; cursor: pointer; flex-shrink: 0;
        touch-action: manipulation; pointer-events: auto !important;
        position: relative; z-index: 25;
      }
      #${RESULT_SCREEN_ID} .snb-rs-headtitle {
        font-size: 14px; font-weight: 900; text-align: center; flex: 1; line-height: 1.25;
      }
      #${RESULT_SCREEN_ID} .snb-rs-close {
        width: 38px; height: 38px; border-radius: 50%; border: none;
        background: #EF4444; color: #FFFFFF; font-size: 17px; font-weight: 900;
        cursor: pointer; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center;
        touch-action: manipulation; pointer-events: auto !important;
        position: relative; z-index: 25;
      }
      #${RESULT_SCREEN_ID} .snb-rs-wrap {
        max-width: 560px; margin: 0 auto; padding: 14px 14px 44px 14px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-hero {
        background: linear-gradient(145deg, #0F172A, #1E293B);
        color: #FFFFFF; border-radius: 18px; padding: 18px 16px;
        border: 2px solid #F59E0B; margin-bottom: 14px;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.24);
      }
      #${RESULT_SCREEN_ID} .snb-rs-exam {
        font-size: 16.5px; font-weight: 900; color: #FEF08A; line-height: 1.25;
      }
      #${RESULT_SCREEN_ID} .snb-rs-sub {
        font-size: 12.2px; font-weight: 700; color: #CBD5E1; margin-top: 4px;
      }
      /* BIG FONT SIZE ESTIMATE CUT-OFF HIGHLIGHT BOX */
      #${RESULT_SCREEN_ID} .snb-rs-bigbox {
        margin-top: 14px; padding: 18px 14px; border-radius: 14px;
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.16), rgba(56, 189, 248, 0.10));
        border: 2px solid #FACC15;
        text-align: center;
      }
      #${RESULT_SCREEN_ID} .snb-rs-co-lbl {
        font-size: 12px; font-weight: 800; color: #BAE6FD; text-transform: uppercase; letter-spacing: 0.5px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-co-bigval {
        font-size: 38px; font-weight: 900; color: #FACC15; line-height: 1.12;
        margin-top: 6px; letter-spacing: -0.5px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-co-max {
        font-size: 15px; font-weight: 800; color: #E2E8F0;
      }
      #${RESULT_SCREEN_ID} .snb-rs-co-note {
        margin-top: 6px; font-size: 11.8px; font-weight: 700; color: #E2E8F0; line-height: 1.4;
      }
      #${RESULT_SCREEN_ID} .snb-rs-pills {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-pill {
        background: rgba(255, 255, 255, 0.09); border-radius: 11px; padding: 10px 11px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-pill span {
        display: block; font-size: 10.5px; font-weight: 700; color: #94A3B8; text-transform: uppercase;
      }
      #${RESULT_SCREEN_ID} .snb-rs-pill b {
        display: block; font-size: 14.5px; font-weight: 900; color: #FFFFFF; margin-top: 3px;
      }
      #${RESULT_SCREEN_ID} .snb-rs-card {
        background: #FFFFFF; border-radius: 14px; padding: 14px;
        border: 1.2px solid #E2E8F0; margin-bottom: 12px;
        box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      }
      #${RESULT_SCREEN_ID} .snb-rs-plan-card {
        background: #FFFFFF; border-radius: 14px; padding: 14px;
        border: 1.8px solid #3B4CCA; margin-bottom: 12px;
        box-shadow: 0 4px 14px rgba(59, 76, 202, 0.09);
      }
      #${RESULT_SCREEN_ID} .snb-rs-card-h {
        font-size: 14px; font-weight: 900; color: #1E1B4B;
        margin-bottom: 10px; padding-bottom: 6px; border-bottom: 1.5px solid #E2E8F0;
      }
      #${RESULT_SCREEN_ID} .snb-rs-plan-list {
        list-style: none; margin: 0; padding: 0;
      }
      #${RESULT_SCREEN_ID} .snb-rs-plan-list li {
        font-size: 12.6px; font-weight: 600; color: #1E293B; line-height: 1.5;
        padding: 8px 10px; margin-bottom: 7px; border-radius: 10px;
        background: #F8FAFC; border-left: 3.5px solid #3B4CCA;
      }
      #${RESULT_SCREEN_ID} .snb-rs-tbl-wrap { width: 100%; overflow-x: auto; }
      #${RESULT_SCREEN_ID} table.snb-rs-tbl {
        width: 100%; border-collapse: collapse; font-size: 12.3px;
      }
      #${RESULT_SCREEN_ID} table.snb-rs-tbl th {
        background: #EEF2FF; color: #1E1B4B; font-weight: 800;
        text-align: left; padding: 8px 8px; border-bottom: 1.5px solid #C7D2FE;
        white-space: nowrap;
      }
      #${RESULT_SCREEN_ID} table.snb-rs-tbl td {
        padding: 8px 8px; border-bottom: 1px solid #E2E8F0; color: #1E293B; font-weight: 600;
      }
      #${RESULT_SCREEN_ID} table.snb-rs-tbl tr.hl td {
        background: #FEF9C3; color: #854D0E; font-weight: 900;
      }
      #${RESULT_SCREEN_ID} .snb-rs-badge-nosec {
        display: inline-block; background: #F1F5F9; color: #334155;
        border: 1px solid #CBD5E1; border-radius: 8px; padding: 8px 10px;
        font-size: 12px; font-weight: 700; width: 100%;
      }
      #${RESULT_SCREEN_ID} .snb-rs-action-btn {
        display: block; width: 100%; padding: 13px; border: none; border-radius: 12px;
        background: linear-gradient(135deg, #1E3A8A, #3B4CCA); color: #FFFFFF;
        font-size: 14px; font-weight: 800; cursor: pointer; margin-top: 6px;
        touch-action: manipulation; pointer-events: auto !important;
      }
    `;
    document.head.appendChild(style);
  }

  function clearAnalysisOverlay() {
    if (ACTIVE_TIMER) {
      clearInterval(ACTIVE_TIMER);
      ACTIVE_TIMER = null;
    }
    const allOv = document.querySelectorAll("#" + OVERLAY_ID);
    for (let i = 0; i < allOv.length; i++) {
      if (allOv[i].parentNode) allOv[i].parentNode.removeChild(allOv[i]);
    }
  }

  function closeParentModalIfRequested() {
    try {
      let dialog = LAST_MODAL_CONTAINER;
      for (let d = 0; d < 6 && dialog; d++) {
        const txt = (dialog.textContent || "").toUpperCase();
        if (txt.indexOf("LIVE SHIFT-WISE CUT-OFF PREDICTOR") !== -1) {
          const btns = Array.from(dialog.querySelectorAll("button, [role='button'], span, div"));
          const closeBtn = btns.find(function (b) {
            if (b.closest("#" + ROOT_ID)) return false;
            const t = (b.textContent || "").trim();
            const aria = (b.getAttribute && (b.getAttribute("aria-label") || "") || "").toLowerCase();
            return t === "×" || t === "✕" || t === "X" || aria.indexOf("close") !== -1;
          });
          if (closeBtn) {
            closeBtn.click();
            return;
          }
        }
        dialog = dialog.parentElement;
      }
    } catch (e) {}
  }

  function closeResultScreen(alsoCloseModal, fromPopstate) {
    const allScr = document.querySelectorAll("#" + RESULT_SCREEN_ID);
    for (let i = 0; i < allScr.length; i++) {
      if (allScr[i].parentNode) allScr[i].parentNode.removeChild(allScr[i]);
    }
    if (RESULT_HISTORY_PUSHED && !fromPopstate) {
      RESULT_HISTORY_PUSHED = false;
      try {
        if (window.history && window.history.state && window.history.state.__snbCutoffResult) {
          window.history.back();
        }
      } catch (e) {}
    } else if (fromPopstate) {
      RESULT_HISTORY_PUSHED = false;
    }
    if (alsoCloseModal) {
      setTimeout(closeParentModalIfRequested, 40);
    }
  }

  function handleResultScreenAction(e) {
    const target = e.target;
    if (!target || !target.closest) return;
    const backBtn = target.closest("#snbRsBackTop, #snbRsBackBottom");
    const closeBtn = target.closest("#snbRsCloseTop");
    if (backBtn) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      closeResultScreen(false, false);
    } else if (closeBtn) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      closeResultScreen(true, false);
    }
  }

  window.addEventListener("click", handleResultScreenAction, true);
  window.addEventListener("touchend", handleResultScreenAction, { capture: true, passive: false });
  window.addEventListener("popstate", function () {
    if (document.getElementById(RESULT_SCREEN_ID)) {
      closeResultScreen(false, true);
    }
  });
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.getElementById(RESULT_SCREEN_ID)) {
      closeResultScreen(false, false);
    }
  }, true);

  function run15SecondTransparentAnalysis(meta, onComplete) {
    clearAnalysisOverlay();
    const ov = document.createElement("div");
    ov.id = OVERLAY_ID;

    const stepsData = [
      "Checking conducted exam date (" + esc(meta.displayDate) + ") & shift record",
      "Reviewing " + esc(meta.shiftLabel) + " difficulty & overall good attempts",
      "Evaluating section-wise good attempts & shift balance",
      "Calculating " + esc(meta.category) + " expected overall & sectional cut-offs",
      "Building your Next Plan & opening Result Screen",
    ];

    ov.innerHTML = `
      <div class="snb-glass-card">
        <div class="snb-ring-wrap">
          <div class="snb-spinner"></div>
          <div class="snb-sec-num" id="snbSecText">${ANALYSIS_SECONDS}s</div>
        </div>
        <div class="snb-ov-title">Scanning &amp; Analyzing Shift Cut-Off...</div>
        <div class="snb-ov-sub">${esc(meta.examName)} • ${esc(meta.displayDate)} • ${esc(meta.shiftLabel)}</div>
        <div class="snb-bar-track">
          <div class="snb-bar-fill" id="snbBarFill"></div>
        </div>
        <ul class="snb-steps" id="snbStepList">
          ${stepsData.map(function (txt, idx) {
            return '<li data-idx="' + idx + '"><span class="snb-ic">○</span><span>' + txt + "</span></li>";
          }).join("")}
        </ul>
      </div>
    `;
    document.body.appendChild(ov);

    const secText = ov.querySelector("#snbSecText");
    const barFill = ov.querySelector("#snbBarFill");
    const stepItems = Array.from(ov.querySelectorAll("#snbStepList li"));

    const startTs = Date.now();
    const totalMs = ANALYSIS_SECONDS * 1000;

    function tick() {
      const elapsed = Date.now() - startTs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));

      if (secText) secText.textContent = remaining + "s";
      if (barFill) barFill.style.width = pct.toFixed(1) + "%";

      const activeIdx = Math.min(stepsData.length - 1, Math.floor((elapsed / totalMs) * stepsData.length));
      for (let i = 0; i < stepItems.length; i++) {
        const li = stepItems[i];
        const ic = li.querySelector(".snb-ic");
        li.classList.remove("active", "done");
        if (elapsed >= totalMs || i < activeIdx) {
          li.classList.add("done");
          if (ic) ic.textContent = "✓";
        } else if (i === activeIdx) {
          li.classList.add("active");
          if (ic) ic.textContent = "◉";
        } else {
          if (ic) ic.textContent = "○";
        }
      }

      if (elapsed >= totalMs) {
        clearAnalysisOverlay();
        if (typeof onComplete === "function") onComplete();
      }
    }

    tick();
    ACTIVE_TIMER = setInterval(tick, 200);
  }

  function buildNextPlanItems(exam, shift, range, marksRaw) {
    const items = [];
    const analytics = shift.skydive_analytics || {};

    // 1. Score-specific personalized step (if marks entered & real cut-off exists)
    if (range && marksRaw !== "" && !isNaN(parseFloat(marksRaw))) {
      const m = parseFloat(marksRaw);
      if (m >= range.max) {
        items.push(
          "<b>Safe Zone (" + m + " marks):</b> Aapka score expected upper cut-off (" + range.max + ") se upar hai — " +
          esc(analytics.next_stage || "Mains / Next Stage") + " ki taiyari aaj se shuru kar dein."
        );
      } else if (m >= range.min) {
        items.push(
          "<b>Borderline Zone (" + m + " marks):</b> Aapka score expected band (" + range.min + " – " + range.max + ") ke andar hai — " +
          "shift normalization mein clear hone ke strong chances hain, isliye next stage aur agla target exam dono saath chalayein."
        );
      } else {
        items.push(
          "<b>Score Improvement Priority (" + m + " marks):</b> Expected cut-off (" + range.min + " – " + range.max + ") se margin kam hai — " +
          "aaj hi error notebook bana kar weak sections ki daily timed practice shuru karein."
        );
      }
    }

    // 2. Data-driven shift steps from backend analytics
    if (Array.isArray(analytics.next_plan_steps) && analytics.next_plan_steps.length > 0) {
      for (let i = 0; i < analytics.next_plan_steps.length; i++) {
        items.push(esc(analytics.next_plan_steps[i]));
      }
    } else {
      // Compute directly from real shift metadata (difficulty, good attempts, exam stage)
      const isMains = /mains|tier[\s\-]*2|cbt[\s\-]*2/i.test(exam.exam_name || "");
      const diff = shift.difficulty || "Moderate";
      items.push("<b>Shift Difficulty (" + esc(diff) + "):</b> High accuracy (90%+) aur negative marking control final normalized score decide karega.");
      if (shift.good_attempts) {
        items.push("<b>Overall Safe Attempts (" + esc(shift.good_attempts) + "):</b> Apne accurate attempts ko is shift ke overall aur sectional good attempts se match karein.");
      }
      items.push(
        isMains
          ? "<b>Next Stage:</b> Interview / Document Verification ke liye documents ready rakhein aur current affairs revise karein."
          : "<b>Next Stage:</b> Official result ka wait kiye bina Mains / Tier-2 mocks aur daily General Awareness revision aaj se start karein."
      );
    }

    return items;
  }

  function openDedicatedResultScreen(exam, dObj, shift, selectedCat, marksRaw) {
    closeResultScreen(false, false);
    const scr = document.createElement("div");
    scr.id = RESULT_SCREEN_ID;

    const cutoffsMap = shift.cutoffs || {};
    const hasCutoffs = Boolean(cutoffsMap && Object.keys(cutoffsMap).length > 0 && cutoffsMap[selectedCat]);
    const range = hasCutoffs ? cutoffsMap[selectedCat] : null;
    const maxMarks = shift.max_marks || exam.max_marks || "";
    const overallGa = shift.good_attempts || "Updating Soon";
    const difficulty = shift.difficulty || "Moderate";

    // BIG FONT SIZE HIGHLIGHT BOX (Expected Cut-Off OR real Safe Attempt Benchmark if awaiting portal cut-off)
    let bigBoxHtml = "";
    if (hasCutoffs && range) {
      bigBoxHtml =
        '<div class="snb-rs-bigbox">' +
          '<div class="snb-rs-co-lbl">' + esc(CAT_LABELS[selectedCat] || selectedCat) + " Expected Overall Cut-Off</div>" +
          '<div class="snb-rs-co-bigval">' +
            esc(formatRangeObj(range)) +
            (maxMarks ? (' <span class="snb-rs-co-max">/ ' + esc(maxMarks) + "</span>") : "") +
          "</div>" +
          (shift.skydive_analytics && shift.skydive_analytics.normalization_outlook
            ? '<div class="snb-rs-co-note">' + esc(shift.skydive_analytics.normalization_outlook) + "</div>"
            : "") +
        "</div>";
    } else {
      bigBoxHtml =
        '<div class="snb-rs-bigbox">' +
          '<div class="snb-rs-co-lbl">Overall Safe Attempts (Cut-Off Prediction Updating)</div>' +
          '<div class="snb-rs-co-bigval">' +
            esc(overallGa) +
            (maxMarks ? (' <span class="snb-rs-co-max">/ ' + esc(maxMarks) + "</span>") : "") +
          "</div>" +
          '<div class="snb-rs-co-note">Is shift ka real exam analysis live hai; category-wise expected cut-off aate hi yahan automatically update ho jayega.</div>' +
        "</div>";
    }

    // NEXT PLAN BOX (Right below the Big Cut-Off Box!)
    const nextPlanSteps = buildNextPlanItems(exam, shift, range, marksRaw);
    const nextPlanCardHtml =
      '<div class="snb-rs-plan-card">' +
        '<div class="snb-rs-card-h">🧭 Your Next Plan (Shift-Based Roadmap)</div>' +
        '<ul class="snb-rs-plan-list">' +
          nextPlanSteps.map(function (stepHtml, idx) {
            return "<li><b>Step " + (idx + 1) + ":</b> " + stepHtml + "</li>";
          }).join("") +
        "</ul>" +
      "</div>";

    // SECTION-WISE & OVERALL GOOD ATTEMPTS TABLE
    const secGaList = Array.isArray(shift.sectional_good_attempts) ? shift.sectional_good_attempts : [];
    let secGaCardHtml = "";
    if (secGaList.length > 0 || shift.good_attempts) {
      const secRows = secGaList.map(function (row) {
        return (
          "<tr>" +
            "<td>" + esc(row.section) + (row.max_marks ? (" <span style='color:#64748B;font-size:11px;'>(" + esc(row.max_marks) + ")</span>") : "") + "</td>" +
            "<td>" + esc(row.difficulty || "Moderate") + "</td>" +
            "<td style='font-weight:800;color:#1E3A8A;'>" + esc(row.good_attempts) + "</td>" +
          "</tr>"
        );
      }).join("");
      const overallRow = shift.good_attempts
        ? '<tr class="hl"><td>Overall Total' + (maxMarks ? (" (" + esc(maxMarks) + ")") : "") + "</td><td>" + esc(difficulty) + "</td><td>" + esc(shift.good_attempts) + "</td></tr>"
        : "";

      secGaCardHtml =
        '<div class="snb-rs-card">' +
          '<div class="snb-rs-card-h">📊 Section-Wise &amp; Overall Good Attempts</div>' +
          '<div class="snb-rs-tbl-wrap"><table class="snb-rs-tbl">' +
            "<thead><tr><th>Section</th><th>Difficulty</th><th>Good Attempts</th></tr></thead>" +
            "<tbody>" + secRows + overallRow + "</tbody>" +
          "</table></div>" +
        "</div>";
    }

    // SECTIONAL CUT-OFF CARD (ONLY when real sectional cut-offs exist, OR explicitly false)
    const secCoList = Array.isArray(shift.sectional_cutoffs) ? shift.sectional_cutoffs : [];
    const explicitSecFlag = (shift.has_sectional_cutoff !== undefined)
      ? shift.has_sectional_cutoff
      : exam.has_sectional_cutoff;

    let secCoCardHtml = "";
    if (secCoList.length > 0) {
      const secCats = ["UR", "OBC", "EWS", "SC", "ST"].filter(function (c) {
        return secCoList.some(function (row) { return row.cutoffs && row.cutoffs[c]; });
      });
      const thCols = secCats.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("");
      const secCoRows = secCoList.map(function (row) {
        const tds = secCats.map(function (c) {
          const val = row.cutoffs && row.cutoffs[c] ? formatRangeObj(row.cutoffs[c]) : "-";
          const st = c === selectedCat ? " style='background:#FEF9C3;color:#854D0E;font-weight:900;'" : "";
          return "<td" + st + ">" + esc(val) + "</td>";
        }).join("");
        return (
          "<tr>" +
            "<td>" + esc(row.section) + (row.max_marks ? (" <span style='color:#64748B;font-size:11px;'>(" + esc(row.max_marks) + ")</span>") : "") + "</td>" +
            tds +
          "</tr>"
        );
      }).join("");

      secCoCardHtml =
        '<div class="snb-rs-card">' +
          '<div class="snb-rs-card-h">🎯 Sectional Expected Cut-Off</div>' +
          '<div class="snb-rs-tbl-wrap"><table class="snb-rs-tbl">' +
            "<thead><tr><th>Section</th>" + thCols + "</tr></thead>" +
            "<tbody>" + secCoRows + "</tbody>" +
          "</table></div>" +
        "</div>";
    } else if (explicitSecFlag === false) {
      secCoCardHtml =
        '<div class="snb-rs-card">' +
          '<div class="snb-rs-card-h">🎯 Sectional Cut-Off Info</div>' +
          '<div class="snb-rs-badge-nosec">Is exam mein alag se sectional cut-off nahi hota — selection sirf overall normalized score par based hota hai.</div>' +
        "</div>";
    }

    // ALL-CATEGORY OVERALL EXPECTED CUT-OFF TABLE (only when real cut-offs exist)
    let allCatCardHtml = "";
    if (hasCutoffs) {
      const stdOrder = ["UR", "OBC", "EWS", "SC", "ST"];
      const rawCats = Object.keys(cutoffsMap);
      const catKeys = stdOrder.filter(function (c) { return rawCats.indexOf(c) !== -1; })
        .concat(rawCats.filter(function (c) { return stdOrder.indexOf(c) === -1; }));

      const allCatRows = catKeys.map(function (c) {
        const cls = c === selectedCat ? ' class="hl"' : "";
        return (
          "<tr" + cls + ">" +
            "<td>" + esc(CAT_LABELS[c] || c) + (c === selectedCat ? " ★" : "") + "</td>" +
            "<td>" + esc(formatRangeObj(cutoffsMap[c])) + (maxMarks ? (" / " + esc(maxMarks)) : "") + "</td>" +
          "</tr>"
        );
      }).join("");

      allCatCardHtml =
        '<div class="snb-rs-card">' +
          '<div class="snb-rs-card-h">📋 Category-Wise Overall Expected Cut-Off</div>' +
          '<div class="snb-rs-tbl-wrap"><table class="snb-rs-tbl">' +
            "<thead><tr><th>Category</th><th>Expected Cut-Off</th></tr></thead>" +
            "<tbody>" + allCatRows + "</tbody>" +
          "</table></div>" +
        "</div>";
    }

    scr.innerHTML = `
      <div class="snb-rs-topbar">
        <button type="button" class="snb-rs-back" id="snbRsBackTop">← Back</button>
        <div class="snb-rs-headtitle">Shift Cut-Off &amp; Next Plan</div>
        <button type="button" class="snb-rs-close" id="snbRsCloseTop" aria-label="Close">✕</button>
      </div>

      <div class="snb-rs-wrap">
        <div class="snb-rs-hero">
          <div class="snb-rs-exam">${esc(exam.exam_name)}</div>
          <div class="snb-rs-sub">
            ${esc(dObj.display_date)} • ${esc(shift.shift_label)}${shift.shift_timing ? (" (" + esc(shift.shift_timing) + ")") : ""}
          </div>

          ${bigBoxHtml}

          <div class="snb-rs-pills">
            <div class="snb-rs-pill">
              <span>Overall Good Attempts</span>
              <b>${esc(overallGa)}</b>
            </div>
            <div class="snb-rs-pill">
              <span>Difficulty Level</span>
              <b>${esc(difficulty)}</b>
            </div>
          </div>
        </div>

        ${nextPlanCardHtml}

        ${secGaCardHtml}

        ${secCoCardHtml}

        ${allCatCardHtml}

        <button type="button" class="snb-rs-action-btn" id="snbRsBackBottom">
          ← Check Another Exam / Shift
        </button>
      </div>
    `;

    document.body.appendChild(scr);
    scr.scrollTop = 0;

    try {
      if (window.history && typeof window.history.pushState === "function") {
        window.history.pushState({ __snbCutoffResult: true }, "");
        RESULT_HISTORY_PUSHED = true;
      }
    } catch (e) {}
  }

  function isHomepageAncestor(el) {
    if (!el) return true;
    const tag = (el.tagName || "").toUpperCase();
    if (tag === "BODY" || tag === "HTML" || tag === "MAIN" || tag === "HEADER" || tag === "NAV") {
      return true;
    }
    const txt = el.textContent || "";
    for (let i = 0; i < HOMEPAGE_MARKERS.length; i++) {
      if (txt.indexOf(HOMEPAGE_MARKERS[i]) !== -1) return true;
    }
    return el.querySelectorAll("select").length > 8;
  }

  function isLegacyExamSelect(sel) {
    if (!sel || sel.closest("#" + ROOT_ID)) return false;
    const opts = sel.options || [];
    for (let i = 0; i < Math.min(opts.length, 40); i++) {
      if (/\(\d{4}-\d{2}-\d{2}\)/.test(opts[i].text || "")) return true;
    }
    return false;
  }

  function findLegacyAnchor() {
    const selects = Array.from(document.querySelectorAll("select"));
    for (let i = 0; i < selects.length; i++) {
      if (isLegacyExamSelect(selects[i])) return selects[i];
    }
    const nodes = Array.from(document.querySelectorAll("label, h3, h4, div, p, span"));
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.closest("#" + ROOT_ID) || el.children.length > 2) continue;
      const t = (el.textContent || "").trim();
      if (t.indexOf("Select Conducted Exam") !== -1) return el;
    }
    return null;
  }

  function findCutoffModalBody() {
    const anchor = findLegacyAnchor();
    if (!anchor) return null;

    let best = null;
    let cur = anchor.parentElement;
    for (let depth = 0; depth < 8 && cur; depth++) {
      if (isHomepageAncestor(cur)) break;
      const txt = cur.textContent || "";
      const nonCleanSelects = Array.from(cur.querySelectorAll("select")).filter(function (s) {
        return !s.closest("#" + ROOT_ID);
      }).length;
      if (txt.indexOf("Estimate Shift Cut-Off") !== -1 && nonCleanSelects >= 2 && nonCleanSelects <= 5) {
        best = cur;
        if (txt.toUpperCase().indexOf("LIVE SHIFT-WISE CUT-OFF PREDICTOR") === -1) {
          return best;
        }
        break;
      }
      cur = cur.parentElement;
    }
    return best;
  }

  function cleanBannerText(container) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue) continue;
      if (node.nodeValue.indexOf("Utility]:") !== -1) {
        node.nodeValue = node.nodeValue
          .replace(
            /Shift Cut-Off Studio,\s*Smart Exam Utility\s*•\s*Exam Analytics Utility\]:/i,
            "Shift Cut-Off Studio • Exam Analytics"
          )
          .replace("Utility]:", "Utility");
      }
    }
  }

  function hasProtectedHeaderOrAdvice(el) {
    const txt = (el.textContent || "").toUpperCase();
    return (
      txt.indexOf("EXPERT ADVICE") !== -1 ||
      txt.indexOf("LIVE SHIFT-WISE CUT-OFF PREDICTOR") !== -1
    );
  }

  function suppressLegacyControls(container) {
    const children = Array.from(container.children);
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch.id === ROOT_ID) continue;

      if (hasProtectedHeaderOrAdvice(ch)) {
        const hasLegacySelectInside = Array.from(ch.querySelectorAll("select")).some(function (s) {
          return !s.closest("#" + ROOT_ID);
        });
        if (hasLegacySelectInside && ch.children.length > 1) {
          suppressLegacyControls(ch);
        }
        continue;
      }

      const txt = ch.textContent || "";
      const hasLegacySelect = ch.tagName === "SELECT" || (ch.querySelector && Array.from(ch.querySelectorAll("select")).some(function (s) {
        return !s.closest("#" + ROOT_ID);
      }));

      const isLegacyBlock =
        hasLegacySelect ||
        txt.indexOf("Select Conducted Exam") !== -1 ||
        txt.indexOf("Select Your Exam Shift") !== -1 ||
        txt.indexOf("Expected Marks") !== -1 ||
        txt.indexOf("Estimate Shift Cut-Off") !== -1 ||
        txt.indexOf("Active (") !== -1 ||
        txt.indexOf("Verified ★") !== -1 ||
        ch.tagName === "INPUT" ||
        (ch.tagName === "BUTTON" && txt.indexOf("Estimate") !== -1);

      if (isLegacyBlock) {
        ch.classList.add(HIDDEN_CLASS);
      }
    }
  }

  function buildCleanRoot() {
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.innerHTML = `
      <div id="snbCoInfo" class="snb-co-info" style="display:none;"></div>

      <div class="snb-co-field">
        <label for="snbCoExam">1. Select Exam:</label>
        <select id="snbCoExam">
          <option value="">Loading recent exams...</option>
        </select>
        <div class="snb-co-meta" id="snbCoMeta"></div>
      </div>

      <div class="snb-co-field">
        <label for="snbCoDate">2. Select Exam Date:</label>
        <select id="snbCoDate" disabled>
          <option value="">-- Select Exam Date --</option>
        </select>
      </div>

      <div class="snb-co-field">
        <label for="snbCoShift">3. Select Your Exam Shift:</label>
        <select id="snbCoShift" disabled>
          <option value="">-- Select Exam Shift --</option>
        </select>
      </div>

      <div class="snb-co-grid2">
        <div class="snb-co-field">
          <label for="snbCoCat">4. Category:</label>
          <select id="snbCoCat" disabled>
            <option value="UR">UR (General)</option>
          </select>
        </div>
        <div class="snb-co-field">
          <label for="snbCoMarks">5. Expected Marks:</label>
          <input id="snbCoMarks" type="number" step="0.25" min="0" placeholder="e.g. 71.5" />
        </div>
      </div>

      <button type="button" class="snb-co-btn" id="snbCoBtn" disabled>
        ⚡ Estimate Shift Cut-Off &amp; Next Action Plan
      </button>
    `;
    return root;
  }

  function wireCleanUI(root) {
    const infoEl  = root.querySelector("#snbCoInfo");
    const examEl  = root.querySelector("#snbCoExam");
    const dateEl  = root.querySelector("#snbCoDate");
    const shiftEl = root.querySelector("#snbCoShift");
    const catEl   = root.querySelector("#snbCoCat");
    const marksEl = root.querySelector("#snbCoMarks");
    const metaEl  = root.querySelector("#snbCoMeta");
    const btnEl   = root.querySelector("#snbCoBtn");

    function getActiveDatesForExam(ex) {
      if (!ex || !ex.dates) return [];
      return Object.values(ex.dates)
        .filter(function (d) {
          if (!d || !d.shifts || Object.keys(d.shifts).length === 0) return false;
          return isWithinLast20Days(d.date, d.expires_at_ist);
        })
        .sort(function (a, b) { return a.date.localeCompare(b.date); });
    }

    function renderExams() {
      clearAnalysisOverlay();
      closeResultScreen(false, false);
      const examsMap = (CUTOFF_DB && CUTOFF_DB.exams) ? CUTOFF_DB.exams : {};

      const validExams = Object.values(examsMap)
        .filter(function (ex) { return getActiveDatesForExam(ex).length > 0; })
        .sort(function (a, b) {
          return (b.exam_year - a.exam_year) || a.exam_name.localeCompare(b.exam_name);
        });

      const windowTxt = formatWindowRange();
      const updatedTxt = (CUTOFF_DB && (CUTOFF_DB.last_checked_ist || CUTOFF_DB.last_synced_ist)) || "";

      if (!validExams.length) {
        infoEl.style.display = "block";
        infoEl.innerHTML =
          "<b>Last 20 Days Window (" + esc(windowTxt) + "):</b> " +
          "Abhi pichhle 20 din mein conduct hue exams ka shift cut-off update ho raha hai. " +
          "Naya exam conduct hote hi yahan live show hoga.";
        examEl.innerHTML = '<option value="">No recent exams available (Last 20 Days)</option>';
        examEl.disabled = true;
        dateEl.innerHTML = '<option value="">-- Select Exam Date --</option>';
        shiftEl.innerHTML = '<option value="">-- Select Exam Shift --</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        metaEl.innerHTML =
          "Updated: " + esc(updatedTxt) +
          ' <a href="javascript:void(0)" id="snbCoRefresh" style="color:#1D4ED8;text-decoration:underline;margin-left:5px;">Refresh</a>';
        const ref = root.querySelector("#snbCoRefresh");
        if (ref) ref.onclick = function () { loadDatabase(true, root); };
        return;
      }

      infoEl.style.display = "none";
      examEl.disabled = false;
      examEl.innerHTML = validExams
        .map(function (ex) {
          return '<option value="' + esc(ex.exam_id) + '">' + esc(ex.exam_name) + "</option>";
        })
        .join("");

      let totalShifts = 0;
      for (let i = 0; i < validExams.length; i++) {
        const ds = getActiveDatesForExam(validExams[i]);
        for (let j = 0; j < ds.length; j++) {
          totalShifts += Object.keys(ds[j].shifts || {}).length;
        }
      }

      const exLbl = validExams.length === 1 ? "Active Exam" : "Active Exams";
      const shLbl = totalShifts === 1 ? "Shift" : "Shifts";
      metaEl.innerHTML =
        "✅ " + validExams.length + " " + exLbl + " (" + totalShifts + " " + shLbl + ") • Last 20 Days • " +
        esc(updatedTxt) +
        ' <a href="javascript:void(0)" id="snbCoRefresh" style="color:#1D4ED8;text-decoration:underline;margin-left:5px;">Refresh</a>';
      const ref = root.querySelector("#snbCoRefresh");
      if (ref) ref.onclick = function () { loadDatabase(true, root); };

      renderDates(validExams[0].exam_id);
    }

    function renderDates(examId) {
      clearAnalysisOverlay();
      closeResultScreen(false, false);
      const exam = CUTOFF_DB && CUTOFF_DB.exams ? CUTOFF_DB.exams[examId] : null;
      const datesList = getActiveDatesForExam(exam);
      if (!datesList.length) {
        dateEl.innerHTML = '<option value="">No dates available</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        return;
      }

      dateEl.disabled = false;
      dateEl.innerHTML = datesList
        .map(function (d, idx) {
          const cnt = Object.keys(d.shifts).length;
          return (
            '<option value="' + esc(d.date) + '">' +
            esc(d.display_date + " (Day " + (idx + 1) + " • " + cnt + (cnt > 1 ? " Shifts" : " Shift") + ")") +
            "</option>"
          );
        })
        .join("");

      renderShifts(examId, datesList[0].date);
    }

    function renderShifts(examId, examDate) {
      clearAnalysisOverlay();
      closeResultScreen(false, false);
      const dObj = CUTOFF_DB && CUTOFF_DB.exams && CUTOFF_DB.exams[examId] && CUTOFF_DB.exams[examId].dates
        ? CUTOFF_DB.exams[examId].dates[examDate]
        : null;
      if (!dObj || !dObj.shifts || !isWithinLast20Days(dObj.date, dObj.expires_at_ist)) {
        shiftEl.innerHTML = '<option value="">No shifts available</option>';
        shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        return;
      }

      const shiftsList = Object.values(dObj.shifts).sort(function (a, b) {
        return a.shift_no - b.shift_no;
      });

      shiftEl.disabled = false;
      shiftEl.innerHTML = shiftsList
        .map(function (s) {
          const timing = s.shift_timing ? (" (" + s.shift_timing + ")") : "";
          return '<option value="shift_' + s.shift_no + '">' + esc(s.shift_label + timing) + "</option>";
        })
        .join("");

      renderCategories(shiftsList[0]);
      btnEl.disabled = false;
    }

    function renderCategories(shiftObj) {
      const stdOrder = ["UR", "OBC", "EWS", "SC", "ST"];
      const raw = (shiftObj && shiftObj.cutoffs) ? Object.keys(shiftObj.cutoffs) : [];
      const ordered = raw.length
        ? stdOrder.filter(function (c) { return raw.indexOf(c) !== -1; })
            .concat(raw.filter(function (c) { return stdOrder.indexOf(c) === -1; }))
        : stdOrder;
      catEl.disabled = false;
      catEl.innerHTML = ordered
        .map(function (c) {
          return '<option value="' + esc(c) + '">' + esc(CAT_LABELS[c] || c) + "</option>";
        })
        .join("");
    }

    function onEstimateClick() {
      const exam = CUTOFF_DB && CUTOFF_DB.exams ? CUTOFF_DB.exams[examEl.value] : null;
      const dObj = exam && exam.dates ? exam.dates[dateEl.value] : null;
      const shift = dObj && dObj.shifts ? dObj.shifts[shiftEl.value] : null;
      const cat = catEl.value || "UR";
      if (!shift) return;

      if (!isWithinLast20Days(dObj.date, dObj.expires_at_ist)) {
        renderExams();
        return;
      }

      closeResultScreen(false, false);
      btnEl.disabled = true;
      btnEl.textContent = "⏳ Scanning & Analyzing (15s)...";

      run15SecondTransparentAnalysis(
        {
          examName: exam.exam_name,
          displayDate: dObj.display_date,
          shiftLabel: shift.shift_label,
          category: CAT_LABELS[cat] || cat,
        },
        function () {
          btnEl.disabled = false;
          btnEl.textContent = "⚡ Estimate Shift Cut-Off & Next Action Plan";
          openDedicatedResultScreen(exam, dObj, shift, cat, marksEl.value.trim());
        }
      );
    }

    examEl.addEventListener("change", function () { renderDates(examEl.value); });
    dateEl.addEventListener("change", function () { renderShifts(examEl.value, dateEl.value); });
    shiftEl.addEventListener("change", function () {
      clearAnalysisOverlay();
      closeResultScreen(false, false);
      const s = CUTOFF_DB && CUTOFF_DB.exams && CUTOFF_DB.exams[examEl.value] &&
        CUTOFF_DB.exams[examEl.value].dates && CUTOFF_DB.exams[examEl.value].dates[dateEl.value] &&
        CUTOFF_DB.exams[examEl.value].dates[dateEl.value].shifts
        ? CUTOFF_DB.exams[examEl.value].dates[dateEl.value].shifts[shiftEl.value]
        : null;
      renderCategories(s);
    });
    btnEl.addEventListener("click", onEstimateClick);

    root._renderExams = renderExams;
  }

  async function loadDatabase(forceReload, root) {
    if (IS_LOADING_DB && !forceReload) return;
    IS_LOADING_DB = true;
    try {
      const url = forceReload ? (DB_URL + "?t=" + Date.now()) : DB_URL;
      const resp = await window.fetch(url, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      CUTOFF_DB = await resp.json();
      if (root && root._renderExams) root._renderExams();
    } catch (err) {
      if (root) {
        const examEl = root.querySelector("#snbCoExam");
        const metaEl = root.querySelector("#snbCoMeta");
        if (examEl) examEl.innerHTML = '<option value="">Unable to load cut-off records</option>';
        if (metaEl) {
          metaEl.innerHTML =
            'Please try again. ' +
            '<a href="javascript:void(0)" id="snbCoRetry" style="color:#1D4ED8;text-decoration:underline;">Retry</a>';
          const r = root.querySelector("#snbCoRetry");
          if (r) r.onclick = function () { loadDatabase(true, root); };
        }
      }
    } finally {
      IS_LOADING_DB = false;
    }
  }

  function syncModal() {
    const container = findCutoffModalBody();
    if (!container) return;
    LAST_MODAL_CONTAINER = container;

    injectStylesOnce();
    cleanBannerText(container);
    suppressLegacyControls(container);

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = buildCleanRoot();
      container.appendChild(root);
      wireCleanUI(root);
      if (CUTOFF_DB) {
        root._renderExams();
      } else {
        loadDatabase(false, root);
      }
    }
  }

  function startObserver() {
    syncModal();
    let timer = null;
    const obs = new MutationObserver(function () {
      if (timer) return;
      timer = setTimeout(function () {
        timer = null;
        syncModal();
      }, 90);
    });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
    document.addEventListener("click", function () {
      setTimeout(syncModal, 80);
      setTimeout(syncModal, 300);
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
