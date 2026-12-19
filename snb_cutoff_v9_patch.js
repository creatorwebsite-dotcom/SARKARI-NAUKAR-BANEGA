/**
 * Sarkari Naukar Banega — Zero-Delete Cut-Off Predictor V9 Plug-In
 * ================================================================
 * HOW TO USE (Zero code deletion in index.html):
 *   1. Upload this file (snb_cutoff_v9_patch.js) to your GitHub repo root.
 *   2. Add ONLY ONE LINE right before </body> in index.html:
 *        <script src="snb_cutoff_v9_patch.js"></script>
 *
 * What it automatically does (without deleting a single line of your existing index.html):
 *   - Watches for your "Live Shift-Wise Cut-Off Predictor" modal.
 *   - Fixes the stray "Exam Analytics Utility]:" bracket typo automatically.
 *   - Smoothly hides the old 2-dropdown form (containing 154 fake crawl-date duplicates)
 *     and mounts the verified 3-Step Cascading UI:
 *       1. Select Exam  (Clean "Exam Name YYYY" ONLY — e.g. "IBPS Clerk Prelims 2026")
 *       2. Select Exam Date  (ONLY real conducted dates for selected exam)
 *       3. Select Your Exam Shift  (ONLY real shifts held on selected exam + date)
 *       4. Category  &  5. Expected Marks
 *   - Loads strictly from ./v8_cutoff_verified_db.json (ZERO hardcoded dummy exams/dates/shifts).
 */
(function () {
  "use strict";

  const DB_URL = "./v8_cutoff_verified_db.json";
  const PATCH_CONTAINER_ID = "snbV9VerifiedCutoffRoot";
  const CAT_LABELS = {
    UR: "UR (General)",
    OBC: "OBC",
    EWS: "EWS",
    SC: "SC",
    ST: "ST",
  };

  let VERIFIED_DB = null;
  let IS_LOADING = false;

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function injectStylesOnce() {
    if (document.getElementById("snbV9CutoffStyles")) return;
    const style = document.createElement("style");
    style.id = "snbV9CutoffStyles";
    style.textContent = `
      #${PATCH_CONTAINER_ID} {
        margin-top: 14px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0F172A;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-field { margin-bottom: 12px; }
      #${PATCH_CONTAINER_ID} label {
        display: block; font-size: 13px; font-weight: 800; color: #0F172A; margin-bottom: 5px;
      }
      #${PATCH_CONTAINER_ID} select,
      #${PATCH_CONTAINER_ID} input {
        width: 100%; box-sizing: border-box;
        padding: 11px 12px; border: 1.6px solid #CBD5E1; border-radius: 11px;
        font-size: 14px; font-weight: 600; color: #0F172A; background: #FFFFFF; outline: none;
      }
      #${PATCH_CONTAINER_ID} select:focus,
      #${PATCH_CONTAINER_ID} input:focus {
        border-color: #3B4CCA; box-shadow: 0 0 0 3px rgba(59, 76, 202, 0.14);
      }
      #${PATCH_CONTAINER_ID} select:disabled {
        background: #F1F5F9; color: #64748B; cursor: not-allowed;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-meta {
        margin-top: 5px; font-size: 11.5px; color: #334155; font-weight: 600; line-height: 1.4;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-grid2 {
        display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-btn {
        width: 100%; padding: 13px 14px; border: none; border-radius: 12px;
        background: linear-gradient(135deg, #3B4CCA, #4338CA); color: #FFFFFF;
        font-size: 14.5px; font-weight: 800; cursor: pointer; margin-top: 4px;
      }
      #${PATCH_CONTAINER_ID} .snb-v9-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      #${PATCH_CONTAINER_ID} .snb-v9-result {
        margin-top: 14px; padding: 13px 14px; border-radius: 12px;
        border: 1.6px solid #C7D2FE; background: #F8FAFC;
      }
      .snb-v9-hidden-legacy { display: none !important; }
    `;
    document.head.appendChild(style);
  }

  function findLegacyCutoffModalBody() {
    // Locate the exact modal body containing the old "1. Select Conducted Exam" label/form
    const allLabels = Array.from(document.querySelectorAll("label, div, p, span"));
    const anchor = allLabels.find(function (el) {
      if (el.closest("#" + PATCH_CONTAINER_ID)) return false;
      const t = (el.textContent || "").trim();
      return (
        t.indexOf("1. Select Conducted Exam") !== -1 ||
        t.indexOf("Select Conducted Exam (Today") !== -1
      ) && el.children.length <= 2;
    });
    if (!anchor) return null;

    // Walk up to the container that holds BOTH the Exam select and the Estimate button
    let container = anchor.parentElement;
    for (let depth = 0; depth < 6 && container; depth++) {
      const txt = container.textContent || "";
      if (
        txt.indexOf("Estimate Shift Cut-Off") !== -1 &&
        container.querySelectorAll("select").length >= 2
      ) {
        return container;
      }
      container = container.parentElement;
    }
    return null;
  }

  function fixBannerBracketTypo(modalContainer) {
    const walker = document.createTreeWalker(modalContainer, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.indexOf("Exam Analytics Utility]:") !== -1) {
        node.nodeValue = node.nodeValue.replace(
          /Shift Cut-Off Studio,\s*Smart Exam Utility\s*•\s*Exam Analytics Utility\]:/i,
          "Shift Cut-Off Studio • Verified Exam Analytics"
        ).replace("Utility]:", "Utility:");
      }
    }
  }

  function hideLegacyFormChildren(container) {
    // Keep the dark EXPERT ADVICE banner visible; hide only legacy form controls starting from "1. Select Conducted Exam"
    const children = Array.from(container.children);
    let startHiding = false;
    for (const child of children) {
      if (child.id === PATCH_CONTAINER_ID) continue;
      const txt = child.textContent || "";
      if (
        txt.indexOf("Select Conducted Exam") !== -1 ||
        txt.indexOf("Select Your Exam Shift") !== -1 ||
        txt.indexOf("Estimate Shift Cut-Off") !== -1 ||
        (child.querySelector && child.querySelector("select"))
      ) {
        startHiding = true;
      }
      if (startHiding) {
        child.classList.add("snb-v9-hidden-legacy");
      }
    }
  }

  function buildV9Root() {
    const root = document.createElement("div");
    root.id = PATCH_CONTAINER_ID;
    root.innerHTML = `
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
        examEl.innerHTML = '<option value="">No verified conducted exams synced yet</option>';
        dateEl.innerHTML = '<option value="">-- Awaiting verified exam dates --</option>';
        shiftEl.innerHTML = '<option value="">-- Awaiting verified shifts --</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        metaEl.innerHTML =
          '✅ Clean V9 Verified Engine Active (0 fake dates) • ' +
          esc((VERIFIED_DB && VERIFIED_DB.last_synced_ist) || "") +
          ' <a href="javascript:void(0)" id="snbV9Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
        const ref = root.querySelector("#snbV9Refresh");
        if (ref) ref.onclick = function () { fetchDatabase(true, root); };
        return;
      }

      // 1. Clean Canonical Exam Name + Year ONLY (e.g. "IBPS Clerk Prelims 2026")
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

      // 2. ONLY real conducted dates for selected exam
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
      const dObj = VERIFIED_DB?.exams?.[examId]?.dates?.[examDate];
      if (!dObj || !dObj.shifts) {
        shiftEl.innerHTML = '<option value="">No verified shifts for this date</option>';
        shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        return;
      }

      // 3. ONLY actual shifts conducted on selected exam + selected date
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
      const exam  = VERIFIED_DB?.exams?.[examEl.value];
      const dObj  = exam?.dates?.[dateEl.value];
      const shift = dObj?.shifts?.[shiftEl.value];
      const cat   = catEl.value;
      if (!shift || !shift.cutoffs || !shift.cutoffs[cat]) return;

      const range = shift.cutoffs[cat];
      const marksRaw = marksEl.value.trim();
      let verdictHtml = "";
      if (marksRaw !== "" && !isNaN(parseFloat(marksRaw))) {
        const m = parseFloat(marksRaw);
        if (m >= range.max) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#DCFCE7;color:#166534;font-weight:800;font-size:12.8px;">' +
            "✅ Safe Zone (" + m + " marks): Expected upper cut-off se upar hain — Mains / Tier-2 mock drills aaj se shuru karein!" +
            "</div>";
        } else if (m >= range.min) {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEF9C3;color:#854D0E;font-weight:800;font-size:12.8px;">' +
            "⚡ Borderline Zone (" + m + " marks): Shift normalization mein clear hone ke strong chances hain — Mains + next Prelims saath chalayein." +
            "</div>";
        } else {
          verdictHtml =
            '<div style="margin-top:9px;padding:9px 11px;border-radius:9px;background:#FEE2E2;color:#991B1B;font-weight:800;font-size:12.8px;">' +
            "📌 Action Plan (" + m + " marks): Weak sectional topics fix karein aur agle target exam ke liye timed CBT mocks lagayein." +
            "</div>";
        }
      }

      const srcTxt = (shift.sources || []).map(function (s) { return esc(s.site); }).join(", ");
      resEl.style.display = "block";
      resEl.innerHTML =
        '<div style="font-size:13.5px;font-weight:900;color:#1E1B4B;">' +
          esc(exam.exam_name) + " • " + esc(dObj.display_date) + " • " + esc(shift.shift_label) +
        "</div>" +
        '<div style="margin-top:6px;font-size:20px;font-weight:900;color:#B91C1C;">' +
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
      renderCategories(VERIFIED_DB?.exams?.[examEl.value]?.dates?.[dateEl.value]?.shifts?.[shiftEl.value]);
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
            '⚠️ Ensure v8_cutoff_verified_db.json is uploaded at repo root. ' +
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
    if (!container) return;

    injectStylesOnce();
    fixBannerBracketTypo(container);
    hideLegacyFormChildren(container);

    const root = buildV9Root();
    container.appendChild(root);
    wireV9UI(root);

    if (VERIFIED_DB) {
      root._renderExams();
    } else {
      fetchDatabase(false, root);
    }
  }

  // Run immediately + watch dynamically opened modals (works with any modal open trigger in index.html!)
  function startObserver() {
    tryPatchModal();
    const obs = new MutationObserver(function () {
      tryPatchModal();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", function () {
      setTimeout(tryPatchModal, 60);
      setTimeout(tryPatchModal, 250);
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver);
  } else {
    startObserver();
  }
})();
