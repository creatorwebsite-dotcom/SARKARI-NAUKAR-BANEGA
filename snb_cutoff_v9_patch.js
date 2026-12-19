/**
 * Sarkari Naukar Banega — Safe Zero-Delete Cut-Off Predictor V9.2 Plug-In
 * =======================================================================
 * Direct overwrite for snb_cutoff_v9_patch.js
 * Recommended script tag in index.html (cache-busting):
 *   <script src="snb_cutoff_v9_patch.js?v=92"></script>
 *
 * V9.2 Fixes:
 *   1. BULLETPROOF LEGACY MODAL DETECTION: Finds the exact legacy exam <select>
 *      by matching its unmistakable option signature "(YYYY-MM-DD) ★" OR label
 *      text "Select Conducted Exam" — works even with deep modal nesting.
 *   2. STRICT HOMEPAGE GUARD: Never hides/replaces BODY, HTML, MAIN, HEADER,
 *      NAV, or any homepage section (TRENDING FORMS, BREAKING NEWS, Latest Jobs,
 *      USEFUL TOOLS, ALL BOOKS LIBRARY).
 *   3. SURGICAL REPLACEMENT: Preserves the blue modal header, red X close button,
 *      and dark EXPERT ADVICE box; hides only the old 2-dropdown form rows.
 *   4. MOBILE-SAFE PADDING: Clean box-sizing, full-width inputs, zero edge clipping.
 *   5. ZERO DUMMY DATA: Loads strictly from ./v8_cutoff_verified_db.json.
 */
(function () {
  "use strict";

  const DB_URL = "./v8_cutoff_verified_db.json";
  const PATCH_CONTAINER_ID = "snbV9VerifiedCutoffRoot";
  const STYLE_ID = "snbV9CutoffStyles";
  const CAT_LABELS = {
    UR: "UR (General)",
    OBC: "OBC",
    EWS: "EWS",
    SC: "SC",
    ST: "ST",
  };

  const HOMEPAGE_GUARD_MARKERS = [
    "TRENDING FORMS",
    "BREAKING NEWS",
    "USEFUL TOOLS",
    "MIND AND KNOWLEDGE BOOSTER",
    "ALL BOOKS LIBRARY",
  ];

  let VERIFIED_DB = null;
  let IS_LOADING = false;

  window.__SNB_V9_STATUS__ = { version: "9.2", patched: false, reason: "init" };

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function injectStylesOnce() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${PATCH_CONTAINER_ID},
      #${PATCH_CONTAINER_ID} * {
        box-sizing: border-box;
      }
      #${PATCH_CONTAINER_ID} {
        width: 100%;
        max-width: 100%;
        margin: 8px 0 4px 0;
        padding: 10px 6px 14px 6px;
        background: #FFFFFF;
        border-radius: 12px;
        overflow-x: hidden;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
        text-align: left;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-field {
        margin-bottom: 12px;
        width: 100%;
      }
      #${PATCH_CONTAINER_ID} label {
        display: block;
        font-size: 13px;
        font-weight: 800;
        color: #0F172A;
        margin: 0 0 5px 0;
        padding: 0;
        line-height: 1.3;
      }
      #${PATCH_CONTAINER_ID} select,
      #${PATCH_CONTAINER_ID} input {
        display: block;
        width: 100%;
        max-width: 100%;
        min-height: 44px;
        padding: 10px 12px;
        border: 1.6px solid #CBD5E1;
        border-radius: 11px;
        font-size: 14px;
        font-weight: 600;
        color: #0F172A;
        background-color: #FFFFFF;
        outline: none;
      }
      #${PATCH_CONTAINER_ID} select:focus,
      #${PATCH_CONTAINER_ID} input:focus {
        border-color: #3B4CCA;
        box-shadow: 0 0 0 3px rgba(59, 76, 202, 0.14);
      }
      #${PATCH_CONTAINER_ID} select:disabled {
        background-color: #F1F5F9;
        color: #64748B;
        cursor: not-allowed;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-meta {
        margin-top: 6px;
        font-size: 11.5px;
        color: #334155;
        font-weight: 600;
        line-height: 1.45;
        word-break: break-word;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-empty-note {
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
      #${PATCH_CONTAINER_ID} .snb-v9-grid2 {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 10px;
        width: 100%;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-btn {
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
      #${PATCH_CONTAINER_ID} .snb-v9-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-result {
        margin-top: 14px;
        padding: 13px 14px;
        border-radius: 12px;
        border: 1.6px solid #C7D2FE;
        background: #F8FAFC;
        word-break: break-word;
      }
      .snb-v9-hidden-legacy {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  function looksLikeHomepage(el) {
    if (!el) return true;
    const tag = (el.tagName || "").toUpperCase();
    if (tag === "BODY" || tag === "HTML" || tag === "MAIN" || tag === "HEADER" || tag === "NAV") {
      return true;
    }
    const txt = el.textContent || "";
    let hits = 0;
    for (let i = 0; i < HOMEPAGE_GUARD_MARKERS.length; i++) {
      if (txt.indexOf(HOMEPAGE_GUARD_MARKERS[i]) !== -1) hits++;
    }
    return hits >= 1 || el.querySelectorAll("select").length > 6;
  }

  function isLegacyExamSelect(sel) {
    if (!sel || sel.closest("#" + PATCH_CONTAINER_ID)) return false;
    const opts = sel.options || [];
    for (let i = 0; i < Math.min(opts.length, 30); i++) {
      const t = opts[i].text || "";
      if (/\(\d{4}-\d{2}-\d{2}\)/.test(t)) return true;
    }
    return false;
  }

  function findLegacyCutoffAnchor() {
    // Method 1 (Strongest): Match the legacy <select> directly by "(YYYY-MM-DD)" option text
    const selects = Array.from(document.querySelectorAll("select"));
    for (let i = 0; i < selects.length; i++) {
      if (isLegacyExamSelect(selects[i])) return selects[i];
    }

    // Method 2: Match by label text even if <select> is currently empty/loading
    const nodes = Array.from(document.querySelectorAll("label, h3, h4, div, p, span"));
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.closest("#" + PATCH_CONTAINER_ID) || el.children.length > 2) continue;
      const t = (el.textContent || "").trim();
      if (t.indexOf("Select Conducted Exam") !== -1) return el;
    }
    return null;
  }

  function findLegacyCutoffModalBody() {
    const anchor = findLegacyCutoffAnchor();
    if (!anchor) return null;

    let cur = anchor.parentElement;
    for (let depth = 0; depth < 8 && cur; depth++) {
      if (looksLikeHomepage(cur)) {
        return null;
      }
      const txt = cur.textContent || "";
      const selectCount = cur.querySelectorAll("select").length;
      if (txt.indexOf("Estimate Shift Cut-Off") !== -1 && selectCount >= 2 && selectCount <= 5) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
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

  function containsHeaderOrAdvice(el) {
    const txt = (el.textContent || "").toUpperCase();
    return (
      txt.indexOf("EXPERT ADVICE") !== -1 ||
      txt.indexOf("LIVE SHIFT-WISE CUT-OFF PREDICTOR") !== -1
    );
  }

  function hideLegacyFormControls(container) {
    // Surgically hide ONLY legacy form elements (never hide header, X button, or EXPERT ADVICE)
    const children = Array.from(container.children);
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch.id === PATCH_CONTAINER_ID) continue;

      if (containsHeaderOrAdvice(ch)) {
        // Recurse one level if header/advice wraps the form in the same direct child
        const subChildren = Array.from(ch.children);
        const hasSelectInside = ch.querySelector && ch.querySelector("select");
        if (hasSelectInside && subChildren.length > 1) {
          hideLegacyFormControls(ch);
        }
        continue;
      }

      const txt = ch.textContent || "";
      const isLegacyPiece =
        txt.indexOf("Select Conducted Exam") !== -1 ||
        txt.indexOf("Select Your Exam Shift") !== -1 ||
        txt.indexOf("Expected Marks") !== -1 ||
        txt.indexOf("Estimate Shift Cut-Off") !== -1 ||
        txt.indexOf("Active (") !== -1 ||
        txt.indexOf("Verified ★") !== -1 ||
        ch.tagName === "SELECT" ||
        ch.tagName === "INPUT" ||
        (ch.tagName === "BUTTON" && txt.indexOf("Estimate") !== -1) ||
        (ch.querySelector && ch.querySelector("select") !== null);

      if (isLegacyPiece) {
        ch.classList.add("snb-v9-hidden-legacy");
      }
    }
  }

  function buildV9Root() {
    const root = document.createElement("div");
    root.id = PATCH_CONTAINER_ID;
    root.innerHTML = `
      <div id="snbV9EmptyBanner" class="snb-v9-empty-note" style="display:none;"></div>

      <div class="snb-v9-field">
        <label for="snbV9ExamSelect">1. Select Exam:</label>
        <select id="snbV9ExamSelect">
          <option value="">Loading verified exams...</option>
        </select>
        <div class="snb-v9-meta" id="snbV9SyncMeta"></div>
      </div>

      <div class="snb-v9-field">
        <label for="snbV9DateSelect">2. Select Exam Date:</label>
        <select id="snbV9DateSelect" disabled>
          <option value="">-- First select an exam --</option>
        </select>
      </div>

      <div class="snb-v9-field">
        <label for="snbV9ShiftSelect">3. Select Your Exam Shift:</label>
        <select id="snbV9ShiftSelect" disabled>
          <option value="">-- First select exam date --</option>
        </select>
      </div>

      <div class="snb-v9-grid2">
        <div class="snb-v9-field">
          <label for="snbV9CatSelect">4. Category:</label>
          <select id="snbV9CatSelect" disabled>
            <option value="UR">UR (General)</option>
          </select>
        </div>
        <div class="snb-v9-field">
          <label for="snbV9MarksInput">5. Expected Marks:</label>
          <input id="snbV9MarksInput" type="number" step="0.25" min="0" placeholder="Optional e.g. 71.5" />
        </div>
      </div>

      <button type="button" class="snb-v9-btn" id="snbV9PredictBtn" disabled>
        ⚡ Estimate Shift Cut-Off &amp; Next Action Plan
      </button>

      <div class="snb-v9-result" id="snbV9Result" style="display:none;"></div>
    `;
    return root;
  }

  function wireV9UI(root) {
    const emptyEl = root.querySelector("#snbV9EmptyBanner");
    const examEl  = root.querySelector("#snbV9ExamSelect");
    const dateEl  = root.querySelector("#snbV9DateSelect");
    const shiftEl = root.querySelector("#snbV9ShiftSelect");
    const catEl   = root.querySelector("#snbV9CatSelect");
    const marksEl = root.querySelector("#snbV9MarksInput");
    const metaEl  = root.querySelector("#snbV9SyncMeta");
    const btnEl   = root.querySelector("#snbV9PredictBtn");
    const resEl   = root.querySelector("#snbV9Result");

    function renderExams() {
      resEl.style.display = "none";
      const examsMap = (VERIFIED_DB && VERIFIED_DB.exams) ? VERIFIED_DB.exams : {};
      const validExams = Object.values(examsMap)
        .filter(function (ex) {
          return ex && ex.dates && Object.values(ex.dates).some(function (d) {
            return d && d.shifts && Object.keys(d.shifts).length > 0;
          });
        })
        .sort(function (a, b) {
          return (b.exam_year - a.exam_year) || a.exam_name.localeCompare(b.exam_name);
        });

      if (!validExams.length) {
        emptyEl.style.display = "block";
        emptyEl.innerHTML =
          "<b>Verified Cut-Off Sync Pending:</b> Purani fake duplicate dates hata di gayi hain. " +
          "GitHub Actions mein <b>1-Hour Verified Shift Cut-Off Engine</b> green tick hone ke baad " +
          "real exams, dates &amp; shifts yahan automatically dikhengi.";
        examEl.innerHTML = '<option value="">No verified exams synced yet</option>';
        examEl.disabled = true;
        dateEl.innerHTML = '<option value="">-- Awaiting verified exam dates --</option>';
        shiftEl.innerHTML = '<option value="">-- Awaiting verified shifts --</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        metaEl.innerHTML =
          "V9.2 Verified Engine • " +
          esc((VERIFIED_DB && (VERIFIED_DB.last_checked_ist || VERIFIED_DB.last_synced_ist)) || "") +
          ' <a href="javascript:void(0)" id="snbV9Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
        const ref = root.querySelector("#snbV9Refresh");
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

      const lockedCount = Object.keys((VERIFIED_DB && VERIFIED_DB.locked_keys) || {}).length;
      metaEl.innerHTML =
        "✅ " + validExams.length + " Verified Exams (" + lockedCount + " Locked Shifts) • " +
        esc(VERIFIED_DB.last_synced_ist || "") +
        ' <a href="javascript:void(0)" id="snbV9Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
      const ref = root.querySelector("#snbV9Refresh");
      if (ref) ref.onclick = function () { fetchDatabase(true, root); };

      renderDates(validExams[0].exam_id);
    }

    function renderDates(examId) {
      resEl.style.display = "none";
      const exam = VERIFIED_DB && VERIFIED_DB.exams ? VERIFIED_DB.exams[examId] : null;
      if (!exam || !exam.dates) {
        dateEl.innerHTML = '<option value="">No conducted dates found</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        return;
      }

      const datesList = Object.values(exam.dates)
        .filter(function (d) { return d && d.shifts && Object.keys(d.shifts).length > 0; })
        .sort(function (a, b) { return a.date.localeCompare(b.date); });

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

      if (datesList.length) renderShifts(examId, datesList[0].date);
    }

    function renderShifts(examId, examDate) {
      resEl.style.display = "none";
      const dObj = VERIFIED_DB && VERIFIED_DB.exams && VERIFIED_DB.exams[examId] && VERIFIED_DB.exams[examId].dates
        ? VERIFIED_DB.exams[examId].dates[examDate]
        : null;
      if (!dObj || !dObj.shifts) {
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

    function showPrediction() {
      const exam = VERIFIED_DB && VERIFIED_DB.exams ? VERIFIED_DB.exams[examEl.value] : null;
      const dObj = exam && exam.dates ? exam.dates[dateEl.value] : null;
      const shift = dObj && dObj.shifts ? dObj.shifts[shiftEl.value] : null;
      const cat = catEl.value;
      if (!shift || !shift.cutoffs || !shift.cutoffs[cat]) return;

      const range = shift.cutoffs[cat];
      const marksRaw = marksEl.value.trim();
      let verdictHtml = "";
      if (marksRaw !== "" && !isNaN(parseFloat(marksRaw))) {
        const m = parseFloat(marksRaw);
        if (m >= range.max) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#DCFCE7;color:#166534;font-weight:800;font-size:12.6px;">' +
            "✅ Safe Zone (" + m + " marks): Expected upper cut-off se upar lag rahe hain — Mains / Tier-2 mock drills shuru kar dein." +
            "</div>";
        } else if (m >= range.min) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEF9C3;color:#854D0E;font-weight:800;font-size:12.6px;">' +
            "⚡ Borderline Zone (" + m + " marks): Normalization ke baad clear hone ke chances hain — Mains aur next Prelims saath chalayein." +
            "</div>";
        } else {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEE2E2;color:#991B1B;font-weight:800;font-size:12.6px;">' +
            "📌 Action Plan (" + m + " marks): Weak sectional topics fix karein aur agle exam ke liye timed CBT mocks lagayein." +
            "</div>";
        }
      }

      const srcTxt = (shift.sources || []).map(function (s) { return esc(s.site); }).join(", ");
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
        "</div>" +
        verdictHtml;
    }

    examEl.addEventListener("change", function () { renderDates(examEl.value); });
    dateEl.addEventListener("change", function () { renderShifts(examEl.value, dateEl.value); });
    shiftEl.addEventListener("change", function () {
      const s = VERIFIED_DB && VERIFIED_DB.exams && VERIFIED_DB.exams[examEl.value] &&
        VERIFIED_DB.exams[examEl.value].dates && VERIFIED_DB.exams[examEl.value].dates[dateEl.value] &&
        VERIFIED_DB.exams[examEl.value].dates[dateEl.value].shifts
        ? VERIFIED_DB.exams[examEl.value].dates[dateEl.value].shifts[shiftEl.value]
        : null;
      renderCategories(s);
      resEl.style.display = "none";
    });
    btnEl.addEventListener("click", showPrediction);

    root._renderExams = renderExams;
  }

  async function fetchDatabase(forceReload, root) {
    if (IS_LOADING && !forceReload) return;
    IS_LOADING = true;
    try {
      const url = forceReload ? (DB_URL + "?t=" + Date.now()) : DB_URL;
      const resp = await fetch(url, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      VERIFIED_DB = await resp.json();
      if (root && root._renderExams) root._renderExams();
    } catch (err) {
      if (root) {
        const examEl = root.querySelector("#snbV9ExamSelect");
        const metaEl = root.querySelector("#snbV9SyncMeta");
        if (examEl) examEl.innerHTML = '<option value="">Unable to load v8_cutoff_verified_db.json</option>';
        if (metaEl) {
          metaEl.innerHTML =
            '⚠️ Ensure v8_cutoff_verified_db.json exists at repo root. ' +
            '<a href="javascript:void(0)" id="snbV9Retry" style="color:#1D4ED8;text-decoration:underline;">Retry</a>';
          const r = root.querySelector("#snbV9Retry");
          if (r) r.onclick = function () { fetchDatabase(true, root); };
        }
      }
    } finally {
      IS_LOADING = false;
    }
  }

  function tryPatchModal() {
    if (document.getElementById(PATCH_CONTAINER_ID)) return;
    const container = findLegacyCutoffModalBody();
    if (!container) {
      window.__SNB_V9_STATUS__.reason = "modal_not_open_or_not_matched";
      return;
    }

    injectStylesOnce();
    fixBannerBracketTypo(container);
    hideLegacyFormControls(container);

    const root = buildV9Root();
    container.appendChild(root);
    wireV9UI(root);

    window.__SNB_V9_STATUS__ = { version: "9.2", patched: true, reason: "ok" };

    if (VERIFIED_DB) {
      root._renderExams();
    } else {
      fetchDatabase(false, root);
    }
  }

  function startObserver() {
    tryPatchModal();
    let timer = null;
    const obs = new MutationObserver(function () {
      if (timer) return;
      timer = setTimeout(function () {
        timer = null;
        tryPatchModal();
      }, 80);
    });
    obs.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", function () {
      setTimeout(tryPatchModal, 80);
      setTimeout(tryPatchModal, 280);
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
