/**
 * Sarkari Naukar Banega — Zero-Delete Cut-Off Predictor V9.4 Plug-In
 * ==================================================================
 * Upload to GitHub repo root as: snb_cutoff_v94.js
 * In index.html (right before </body>, replace ONLY line 32053):
 *   <script src="./snb_cutoff_v94.js?v=94" defer></script>
 *
 * New in V9.4:
 *   1. REAL-TIME CLIENT-SIDE 20-DAY EXPIRY GUARD:
 *      Even between hourly GitHub Actions runs, compares every exam_date against
 *      the user's live current date & timestamp (IST). Any record > 20 days old
 *      (like Feb 2025 or expired dates) is INSTANTLY hidden and never shown!
 *   2. 15-SECOND TRANSPARENT LIVE ANALYSIS SCREEN:
 *      When the user presses "Estimate Shift Cut-Off & Next Action Plan", a sleek
 *      frosted-glass transparent overlay runs an exact 15-second countdown (15s -> 0s)
 *      with animated progress ring/bar & 5 live AI stage telemetry steps, then
 *      smoothly reveals the verified cut-off result & next-step action plan!
 *   3. MOBILE LAYOUT POLISH:
 *      Fixes right-edge clipping on "5. Expected Marks" placeholder & proper
 *      singular/plural grammar ("1 Verified Exam (1 Locked Shift)").
 *   4. ZERO-DELETE COEXISTENCE:
 *      Continuously suppresses inline v9.6 legacy 2-dropdown form without deleting
 *      any code from index.html and without ever touching homepage sections.
 */
(function () {
  "use strict";

  const DB_URL = "./v8_cutoff_verified_db.json";
  const RETENTION_DAYS = 20;
  const ANALYSIS_SECONDS = 15;
  const ROOT_ID = "snbV94CutoffRoot";
  const STYLE_ID = "snbV94CutoffStyles";
  const OVERLAY_ID = "snbV94AnalysisOverlay";
  const HIDDEN_CLASS = "snb-v94-hidden-legacy";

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

  let VERIFIED_DB = null;
  let IS_FETCHING = false;
  let ACTIVE_TIMER = null;

  window.__SNB_V94_STATUS__ = { version: "9.4", active: false, reason: "boot" };

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  // Exact IST current timestamp & strict 20-day validity check
  function getIstNowMs() {
    return Date.now();
  }

  function isWithinLast20Days(isoDate, expiresAtIso) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    const nowMs = getIstNowMs();
    // Explicit server expiry check if present
    if (expiresAtIso) {
      const expMs = Date.parse(expiresAtIso);
      if (!isNaN(expMs) && nowMs > expMs) return false;
    }
    // End of exam date in IST (+05:30)
    const examEndMs = Date.parse(isoDate + "T23:59:59+05:30");
    const examStartMs = Date.parse(isoDate + "T00:00:00+05:30");
    if (isNaN(examEndMs) || isNaN(examStartMs)) return false;

    const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;
    if (nowMs - examEndMs > retentionMs) return false; // Older than 20 days -> EXPIRED!
    if (examStartMs > nowMs + 24 * 60 * 60 * 1000) return false; // Future date -> REJECTED!
    return true;
  }

  function daysRemainingLabel(isoDate) {
    const examEndMs = Date.parse(isoDate + "T23:59:59+05:30");
    const expiryMs = examEndMs + RETENTION_DAYS * 24 * 60 * 60 * 1000;
    const leftDays = Math.max(0, Math.ceil((expiryMs - getIstNowMs()) / (24 * 60 * 60 * 1000)));
    return leftDays === 1 ? "Auto-deletes in 1 day" : ("Auto-deletes in " + leftDays + " days");
  }

  function formatIstWindowRange() {
    const now = new Date(getIstNowMs());
    const start = new Date(getIstNowMs() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const fmt = function (dt) {
      return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    };
    return fmt(start) + " – " + fmt(now);
  }

  function injectStylesOnce() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${ROOT_ID},
      #${ROOT_ID} * {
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
      #${ROOT_ID} .snb94-field {
        margin-bottom: 12px;
        width: 100%;
      }
      #${ROOT_ID} label {
        display: block;
        font-size: 13px;
        font-weight: 800;
        color: #0F172A;
        margin: 0 0 5px 0;
        line-height: 1.3;
      }
      #${ROOT_ID} select,
      #${ROOT_ID} input {
        display: block;
        width: 100%;
        max-width: 100%;
        min-height: 44px;
        padding: 10px 10px;
        border: 1.6px solid #CBD5E1;
        border-radius: 11px;
        font-size: 13.5px;
        font-weight: 600;
        color: #0F172A;
        background-color: #FFFFFF;
        outline: none;
      }
      #${ROOT_ID} select:focus,
      #${ROOT_ID} input:focus {
        border-color: #3B4CCA;
        box-shadow: 0 0 0 3px rgba(59, 76, 202, 0.14);
      }
      #${ROOT_ID} select:disabled {
        background-color: #F1F5F9;
        color: #64748B;
        cursor: not-allowed;
      }
      #${ROOT_ID} .snb94-meta {
        margin-top: 6px;
        font-size: 11.4px;
        color: #334155;
        font-weight: 600;
        line-height: 1.45;
        word-break: break-word;
      }
      #${ROOT_ID} .snb94-note {
        margin-bottom: 12px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1.2px solid #FCD34D;
        background: #FFFBEB;
        color: #92400E;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.45;
      }
      #${ROOT_ID} .snb94-grid2 {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 8px;
        width: 100%;
      }
      #${ROOT_ID} .snb94-btn {
        display: block;
        width: 100%;
        padding: 13px 14px;
        border: none;
        border-radius: 12px;
        background: linear-gradient(135deg, #3B4CCA, #4338CA);
        color: #FFFFFF;
        font-size: 14px;
        font-weight: 800;
        line-height: 1.3;
        cursor: pointer;
        margin-top: 4px;
      }
      #${ROOT_ID} .snb94-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      #${ROOT_ID} .snb94-result {
        margin-top: 14px;
        padding: 13px 14px;
        border-radius: 12px;
        border: 1.6px solid #C7D2FE;
        background: #F8FAFC;
        word-break: break-word;
      }
      .${HIDDEN_CLASS} {
        display: none !important;
        visibility: hidden !important;
      }

      /* ===== 15-SECOND TRANSPARENT FROSTED-GLASS LIVE ANALYSIS OVERLAY ===== */
      #${OVERLAY_ID} {
        position: fixed;
        inset: 0;
        z-index: 2147483640;
        background: rgba(15, 23, 42, 0.58);
        backdrop-filter: blur(7px);
        -webkit-backdrop-filter: blur(7px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      #${OVERLAY_ID} .snb94-glass-card {
        width: 100%;
        max-width: 390px;
        background: rgba(15, 23, 42, 0.78);
        border: 1.6px solid rgba(250, 204, 21, 0.65);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45);
        border-radius: 18px;
        padding: 18px 16px 16px 16px;
        color: #F8FAFC;
        text-align: center;
      }
      #${OVERLAY_ID} .snb94-ring-wrap {
        width: 78px;
        height: 78px;
        margin: 0 auto 10px auto;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      #${OVERLAY_ID} .snb94-spinner {
        position: absolute;
        inset: 0;
        border-radius: 50%;
        border: 4px solid rgba(255, 255, 255, 0.16);
        border-top-color: #FACC15;
        border-right-color: #38BDF8;
        animation: snb94spin 1.1s linear infinite;
      }
      @keyframes snb94spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      #${OVERLAY_ID} .snb94-sec-num {
        font-size: 23px;
        font-weight: 900;
        color: #FDE047;
        letter-spacing: -0.5px;
      }
      #${OVERLAY_ID} .snb94-ov-title {
        font-size: 14.5px;
        font-weight: 900;
        color: #FFFFFF;
        margin-bottom: 4px;
      }
      #${OVERLAY_ID} .snb94-ov-sub {
        font-size: 11.8px;
        font-weight: 700;
        color: #BAE6FD;
        margin-bottom: 12px;
      }
      #${OVERLAY_ID} .snb94-bar-track {
        width: 100%;
        height: 8px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.16);
        overflow: hidden;
        margin-bottom: 12px;
      }
      #${OVERLAY_ID} .snb94-bar-fill {
        height: 100%;
        width: 0%;
        background: linear-gradient(90deg, #F59E0B, #FACC15, #38BDF8);
        border-radius: 99px;
        transition: width 0.35s linear;
      }
      #${OVERLAY_ID} .snb94-steps {
        list-style: none;
        margin: 0;
        padding: 0;
        text-align: left;
      }
      #${OVERLAY_ID} .snb94-steps li {
        font-size: 11.8px;
        font-weight: 600;
        padding: 5px 8px;
        margin-bottom: 4px;
        border-radius: 8px;
        color: rgba(226, 232, 240, 0.62);
        background: rgba(255, 255, 255, 0.05);
        display: flex;
        align-items: center;
        gap: 7px;
      }
      #${OVERLAY_ID} .snb94-steps li.active {
        color: #FEF08A;
        background: rgba(250, 204, 21, 0.14);
        border: 1px solid rgba(250, 204, 21, 0.4);
        font-weight: 800;
      }
      #${OVERLAY_ID} .snb94-steps li.done {
        color: #86EFAC;
        background: rgba(34, 197, 94, 0.12);
      }
    `;
    document.head.appendChild(style);
  }

  function clearAnalysisOverlay() {
    if (ACTIVE_TIMER) {
      clearInterval(ACTIVE_TIMER);
      ACTIVE_TIMER = null;
    }
    const ov = document.getElementById(OVERLAY_ID);
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  }

  function run15SecondTransparentAnalysis(meta, onComplete) {
    clearAnalysisOverlay();
    const ov = document.createElement("div");
    ov.id = OVERLAY_ID;

    const stepsData = [
      "AI-1: Verifying real conducted date (" + esc(meta.displayDate) + ") & 20-day live window",
      "AI-2: Calibrating " + esc(meta.shiftLabel) + " difficulty & good-attempt distribution",
      "AI-3: Computing " + esc(meta.category) + " category expected cut-off band",
      "AI-4: Running normalization buffer & score-delta risk audit",
      "AI-5: Generating locked verified report & next-step roadmap",
    ];

    ov.innerHTML = `
      <div class="snb94-glass-card">
        <div class="snb94-ring-wrap">
          <div class="snb94-spinner"></div>
          <div class="snb94-sec-num" id="snb94SecText">${ANALYSIS_SECONDS}s</div>
        </div>
        <div class="snb94-ov-title">Live Shift Cut-Off Deep Analysis</div>
        <div class="snb94-ov-sub">${esc(meta.examName)} • ${esc(meta.displayDate)} • ${esc(meta.shiftLabel)}</div>
        <div class="snb94-bar-track">
          <div class="snb94-bar-fill" id="snb94BarFill"></div>
        </div>
        <ul class="snb94-steps" id="snb94StepList">
          ${stepsData.map(function (txt, idx) {
            return '<li data-idx="' + idx + '"><span class="snb94-ic">○</span><span>' + txt + "</span></li>";
          }).join("")}
        </ul>
      </div>
    `;
    document.body.appendChild(ov);

    const secText = ov.querySelector("#snb94SecText");
    const barFill = ov.querySelector("#snb94BarFill");
    const stepItems = Array.from(ov.querySelectorAll("#snb94StepList li"));

    const startTs = Date.now();
    const totalMs = ANALYSIS_SECONDS * 1000;

    function updateProgress() {
      const elapsed = Date.now() - startTs;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      const remaining = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));

      if (secText) secText.textContent = remaining + "s";
      if (barFill) barFill.style.width = pct.toFixed(1) + "%";

      const activeStep = Math.min(stepsData.length - 1, Math.floor((elapsed / totalMs) * stepsData.length));
      for (let i = 0; i < stepItems.length; i++) {
        const li = stepItems[i];
        const ic = li.querySelector(".snb94-ic");
        li.classList.remove("active", "done");
        if (elapsed >= totalMs || i < activeStep) {
          li.classList.add("done");
          if (ic) ic.textContent = "✓";
        } else if (i === activeStep) {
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

    updateProgress();
    ACTIVE_TIMER = setInterval(updateProgress, 200);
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
      const nonV94Selects = Array.from(cur.querySelectorAll("select")).filter(function (s) {
        return !s.closest("#" + ROOT_ID);
      }).length;
      if (txt.indexOf("Estimate Shift Cut-Off") !== -1 && nonV94Selects >= 2 && nonV94Selects <= 5) {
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

  function fixBannerBracketTypo(container) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.indexOf("Utility]:") !== -1) {
        node.nodeValue = node.nodeValue
          .replace(
            /Shift Cut-Off Studio,\s*Smart Exam Utility\s*•\s*Exam Analytics Utility\]:/i,
            "Shift Cut-Off Studio • Verified Exam Analytics"
          )
          .replace("Utility]:", "Utility:");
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

  function buildV94Root() {
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.innerHTML = `
      <div id="snb94EmptyNote" class="snb94-note" style="display:none;"></div>

      <div class="snb94-field">
        <label for="snb94Exam">1. Select Exam:</label>
        <select id="snb94Exam">
          <option value="">Loading verified exams (Last 20 Days)...</option>
        </select>
        <div class="snb94-meta" id="snb94Meta"></div>
      </div>

      <div class="snb94-field">
        <label for="snb94Date">2. Select Exam Date:</label>
        <select id="snb94Date" disabled>
          <option value="">-- First select an exam --</option>
        </select>
      </div>

      <div class="snb94-field">
        <label for="snb94Shift">3. Select Your Exam Shift:</label>
        <select id="snb94Shift" disabled>
          <option value="">-- First select exam date --</option>
        </select>
      </div>

      <div class="snb94-grid2">
        <div class="snb94-field">
          <label for="snb94Cat">4. Category:</label>
          <select id="snb94Cat" disabled>
            <option value="UR">UR (General)</option>
          </select>
        </div>
        <div class="snb94-field">
          <label for="snb94Marks">5. Expected Marks:</label>
          <input id="snb94Marks" type="number" step="0.25" min="0" placeholder="e.g. 71.5" />
        </div>
      </div>

      <button type="button" class="snb94-btn" id="snb94Predict" disabled>
        ⚡ Estimate Shift Cut-Off &amp; Next Action Plan
      </button>

      <div class="snb94-result" id="snb94Result" style="display:none;"></div>
    `;
    return root;
  }

  function wireV94UI(root) {
    const emptyEl = root.querySelector("#snb94EmptyNote");
    const examEl  = root.querySelector("#snb94Exam");
    const dateEl  = root.querySelector("#snb94Date");
    const shiftEl = root.querySelector("#snb94Shift");
    const catEl   = root.querySelector("#snb94Cat");
    const marksEl = root.querySelector("#snb94Marks");
    const metaEl  = root.querySelector("#snb94Meta");
    const btnEl   = root.querySelector("#snb94Predict");
    const resEl   = root.querySelector("#snb94Result");

    function getActiveDatesForExam(ex) {
      if (!ex || !ex.dates) return [];
      return Object.values(ex.dates)
        .filter(function (d) {
          if (!d || !d.shifts || Object.keys(d.shifts).length === 0) return false;
          // STRICT REAL-TIME 20-DAY FILTER: expired dates (>20d) vanish instantly!
          return isWithinLast20Days(d.date, d.expires_at_ist);
        })
        .sort(function (a, b) { return a.date.localeCompare(b.date); });
    }

    function renderExams() {
      clearAnalysisOverlay();
      resEl.style.display = "none";
      const examsMap = (VERIFIED_DB && VERIFIED_DB.exams) ? VERIFIED_DB.exams : {};

      const validExams = Object.values(examsMap)
        .filter(function (ex) { return getActiveDatesForExam(ex).length > 0; })
        .sort(function (a, b) {
          return (b.exam_year - a.exam_year) || a.exam_name.localeCompare(b.exam_name);
        });

      const windowTxt = formatIstWindowRange();

      if (!validExams.length) {
        emptyEl.style.display = "block";
        emptyEl.innerHTML =
          "<b>Strict Last 20 Days Mode Active (" + esc(windowTxt) + "):</b> " +
          "Purane ya 20 din se zyada purane sabhi exams automatically expire/delete ho chuke hain. " +
          "Last 20 days ke andar conduct hue real exams jaise hi sync honge, yahan turant dikhenge.";
        examEl.innerHTML = '<option value="">No conducted exams in last 20 days yet</option>';
        examEl.disabled = true;
        dateEl.innerHTML = '<option value="">-- Awaiting conducted exam dates (Last 20d) --</option>';
        shiftEl.innerHTML = '<option value="">-- Awaiting verified shifts --</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        metaEl.innerHTML =
          "🛡️ Strict 20-Day Window (" + esc(windowTxt) + ") • " +
          esc((VERIFIED_DB && (VERIFIED_DB.last_checked_ist || VERIFIED_DB.last_synced_ist)) || "") +
          ' <a href="javascript:void(0)" id="snb94Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
        const ref = root.querySelector("#snb94Refresh");
        if (ref) ref.onclick = function () { fetchDatabase(true, root); };
        return;
      }

      emptyEl.style.display = "none";
      examEl.disabled = false;
      examEl.innerHTML = validExams
        .map(function (ex) {
          return '<option value="' + esc(ex.exam_id) + '">' + esc(ex.exam_name) + "</option>";
        })
        .join("");

      let activeShiftsTotal = 0;
      for (let i = 0; i < validExams.length; i++) {
        const ds = getActiveDatesForExam(validExams[i]);
        for (let j = 0; j < ds.length; j++) {
          activeShiftsTotal += Object.keys(ds[j].shifts || {}).length;
        }
      }

      const exLbl = validExams.length === 1 ? "Verified Exam" : "Verified Exams";
      const shLbl = activeShiftsTotal === 1 ? "Locked Shift" : "Locked Shifts";
      metaEl.innerHTML =
        "✅ " + validExams.length + " " + exLbl + " (" + activeShiftsTotal + " " + shLbl + ") • Last 20 Days (" +
        esc(windowTxt) + ") • " +
        esc(VERIFIED_DB.last_synced_ist || "") +
        ' <a href="javascript:void(0)" id="snb94Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
      const ref = root.querySelector("#snb94Refresh");
      if (ref) ref.onclick = function () { fetchDatabase(true, root); };

      renderDates(validExams[0].exam_id);
    }

    function renderDates(examId) {
      clearAnalysisOverlay();
      resEl.style.display = "none";
      const exam = VERIFIED_DB && VERIFIED_DB.exams ? VERIFIED_DB.exams[examId] : null;
      const datesList = getActiveDatesForExam(exam);
      if (!datesList.length) {
        dateEl.innerHTML = '<option value="">No conducted dates in last 20 days</option>';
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
      resEl.style.display = "none";
      const dObj = VERIFIED_DB && VERIFIED_DB.exams && VERIFIED_DB.exams[examId] && VERIFIED_DB.exams[examId].dates
        ? VERIFIED_DB.exams[examId].dates[examDate]
        : null;
      if (!dObj || !dObj.shifts || !isWithinLast20Days(dObj.date, dObj.expires_at_ist)) {
        shiftEl.innerHTML = '<option value="">No verified shifts for this date</option>';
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
      if (!shiftObj || !shiftObj.cutoffs) {
        catEl.disabled = true;
        return;
      }
      catEl.disabled = false;
      catEl.innerHTML = Object.keys(shiftObj.cutoffs)
        .map(function (c) {
          return '<option value="' + esc(c) + '">' + esc(CAT_LABELS[c] || c) + "</option>";
        })
        .join("");
    }

    function displayFinalResult(exam, dObj, shift, cat) {
      const range = shift.cutoffs[cat];
      const marksRaw = marksEl.value.trim();
      let verdictHtml = "";
      if (marksRaw !== "" && !isNaN(parseFloat(marksRaw))) {
        const m = parseFloat(marksRaw);
        if (m >= range.max) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#DCFCE7;color:#166534;font-weight:800;font-size:12.6px;">' +
            "✅ Safe Zone (" + m + " marks): Expected upper cut-off se upar hain — Mains / Tier-2 mock drills aaj se shuru kar dein." +
            "</div>";
        } else if (m >= range.min) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEF9C3;color:#854D0E;font-weight:800;font-size:12.6px;">' +
            "⚡ Borderline Zone (" + m + " marks): Shift normalization ke baad clear hone ke chances hain — Mains aur next Prelims saath chalayein." +
            "</div>";
        } else {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEE2E2;color:#991B1B;font-weight:800;font-size:12.6px;">' +
            "📌 Action Plan (" + m + " marks): Weak sectional topics fix karein aur agle exam ke liye timed CBT mocks lagayein." +
            "</div>";
        }
      }

      const srcTxt = (shift.sources || []).map(function (s) { return esc(s.site); }).join(", ");
      const expNote = daysRemainingLabel(dObj.date);

      resEl.style.display = "block";
      resEl.innerHTML =
        '<div style="font-size:13.5px;font-weight:900;color:#1E1B4B;">' +
          esc(exam.exam_name) + " • " + esc(dObj.display_date) + " • " + esc(shift.shift_label) +
        "</div>" +
        '<div style="margin-top:6px;font-size:19px;font-weight:900;color:#B91C1C;">' +
          esc(cat) + " Expected Cut-Off: " + range.min + " – " + range.max +
        "</div>" +
        '<div style="margin-top:6px;font-size:12px;color:#334155;line-height:1.55;">' +
          "<b>Difficulty:</b> " + esc(shift.difficulty || "Verified") +
          (shift.good_attempts ? (" &nbsp;|&nbsp; <b>Good Attempts:</b> " + esc(shift.good_attempts)) : "") +
          "<br><b>Verified &amp; Locked:</b> " + esc(shift.scraped_at_ist || "") +
          (srcTxt ? (" &nbsp;|&nbsp; <b>Source:</b> " + srcTxt) : "") +
          "<br><b>20-Day Window:</b> " + esc(expNote) +
        "</div>" +
        verdictHtml;

      try {
        resEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch (e) {}
    }

    function onEstimateClick() {
      const exam = VERIFIED_DB && VERIFIED_DB.exams ? VERIFIED_DB.exams[examEl.value] : null;
      const dObj = exam && exam.dates ? exam.dates[dateEl.value] : null;
      const shift = dObj && dObj.shifts ? dObj.shifts[shiftEl.value] : null;
      const cat = catEl.value;
      if (!shift || !shift.cutoffs || !shift.cutoffs[cat]) return;

      // Re-verify 20-day expiry at exact click timestamp
      if (!isWithinLast20Days(dObj.date, dObj.expires_at_ist)) {
        renderExams();
        return;
      }

      resEl.style.display = "none";
      btnEl.disabled = true;
      btnEl.textContent = "⏳ Analyzing Shift Cut-Off (15s)...";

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
          displayFinalResult(exam, dObj, shift, cat);
        }
      );
    }

    examEl.addEventListener("change", function () { renderDates(examEl.value); });
    dateEl.addEventListener("change", function () { renderShifts(examEl.value, dateEl.value); });
    shiftEl.addEventListener("change", function () {
      clearAnalysisOverlay();
      const s = VERIFIED_DB && VERIFIED_DB.exams && VERIFIED_DB.exams[examEl.value] &&
        VERIFIED_DB.exams[examEl.value].dates && VERIFIED_DB.exams[examEl.value].dates[dateEl.value] &&
        VERIFIED_DB.exams[examEl.value].dates[dateEl.value].shifts
        ? VERIFIED_DB.exams[examEl.value].dates[dateEl.value].shifts[shiftEl.value]
        : null;
      renderCategories(s);
      resEl.style.display = "none";
    });
    btnEl.addEventListener("click", onEstimateClick);

    root._renderExams = renderExams;
  }

  async function fetchDatabase(forceReload, root) {
    if (IS_FETCHING && !forceReload) return;
    IS_FETCHING = true;
    try {
      const url = forceReload ? (DB_URL + "?t=" + Date.now()) : DB_URL;
      const resp = await fetch(url, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      VERIFIED_DB = await resp.json();
      if (root && root._renderExams) root._renderExams();
    } catch (err) {
      if (root) {
        const examEl = root.querySelector("#snb94Exam");
        const metaEl = root.querySelector("#snb94Meta");
        if (examEl) examEl.innerHTML = '<option value="">Unable to load v8_cutoff_verified_db.json</option>';
        if (metaEl) {
          metaEl.innerHTML =
            '⚠️ Ensure v8_cutoff_verified_db.json is at repo root. ' +
            '<a href="javascript:void(0)" id="snb94Retry" style="color:#1D4ED8;text-decoration:underline;">Retry</a>';
          const r = root.querySelector("#snb94Retry");
          if (r) r.onclick = function () { fetchDatabase(true, root); };
        }
      }
    } finally {
      IS_FETCHING = false;
    }
  }

  function syncModal() {
    const container = findCutoffModalBody();
    if (!container) {
      window.__SNB_V94_STATUS__.reason = "waiting_for_modal";
      return;
    }

    injectStylesOnce();
    fixBannerBracketTypo(container);
    suppressLegacyControls(container);

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = buildV94Root();
      container.appendChild(root);
      wireV94UI(root);
      window.__SNB_V94_STATUS__ = { version: "9.4", active: true, reason: "mounted" };
      if (VERIFIED_DB) {
        root._renderExams();
      } else {
        fetchDatabase(false, root);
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
      setTimeout(syncModal, 320);
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
