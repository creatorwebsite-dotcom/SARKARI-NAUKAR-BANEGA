/**
 * Sarkari Naukar Banega — Zero-Delete Cut-Off Predictor V9.3 Plug-In
 * ==================================================================
 * File name: snb_cutoff_v93.js (upload directly to GitHub repo root)
 * In index.html line 32053 (right before </body>):
 *   <script src="./snb_cutoff_v93.js?v=93" defer></script>
 *
 * Built specifically to co-exist cleanly with the inline
 * "SARKARI NAUKAR V8 SAME-DAY CUT-OFF LIVE PATCH v9.6" (lines ..32051)
 * WITHOUT deleting any code from index.html:
 *   1. Continuously suppresses legacy 2-dropdown controls even if inline v9.6's
 *      MutationObserver tries to re-populate or un-hide them.
 *   2. Strictly scoped inside the Cut-Off modal ONLY — never hides or touches
 *      homepage elements (TRENDING FORMS, BREAKING NEWS, Latest Jobs, Tools).
 *   3. Preserves modal blue header, red X close button & dark EXPERT ADVICE box.
 *   4. Fixes stray "Exam Analytics Utility]:" typo cleanly.
 *   5. Renders 3-step cascading dropdowns from ./v8_cutoff_verified_db.json:
 *        1. Select Exam  (Clean "Exam Name YYYY" only)
 *        2. Select Exam Date  (Real conducted dates of selected exam)
 *        3. Select Your Exam Shift  (Real shifts of selected exam + date)
 *        4. Category & 5. Expected Marks
 */
(function () {
  "use strict";

  const DB_URL = "./v8_cutoff_verified_db.json";
  const ROOT_ID = "snbV93CutoffRoot";
  const STYLE_ID = "snbV93CutoffStyles";
  const HIDDEN_CLASS = "snb-v93-hidden-legacy";

  const CAT_LABELS = {
    UR: "UR (General)",
    OBC: "OBC",
    EWS: "EWS",
    SC: "SC",
    ST: "ST",
  };

  // Any element containing these homepage markers is NEVER hidden or modified
  const HOMEPAGE_MARKERS = [
    "TRENDING FORMS",
    "BREAKING NEWS",
    "USEFUL TOOLS",
    "MIND AND KNOWLEDGE BOOSTER",
    "ALL BOOKS LIBRARY",
  ];

  let VERIFIED_DB = null;
  let IS_FETCHING = false;

  window.__SNB_V93_STATUS__ = { version: "9.3", active: false, reason: "boot" };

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
      #${ROOT_ID} .snb93-field {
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
        padding: 10px 12px;
        border: 1.6px solid #CBD5E1;
        border-radius: 11px;
        font-size: 14px;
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
      #${ROOT_ID} .snb93-meta {
        margin-top: 6px;
        font-size: 11.5px;
        color: #334155;
        font-weight: 600;
        line-height: 1.45;
        word-break: break-word;
      }
      #${ROOT_ID} .snb93-note {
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
      #${ROOT_ID} .snb93-grid2 {
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
        gap: 10px;
        width: 100%;
      }
      #${ROOT_ID} .snb93-btn {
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
      #${ROOT_ID} .snb93-btn:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      #${ROOT_ID} .snb93-result {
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
    `;
    document.head.appendChild(style);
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
    // 1. Direct match by legacy option format "(YYYY-MM-DD)"
    const selects = Array.from(document.querySelectorAll("select"));
    for (let i = 0; i < selects.length; i++) {
      if (isLegacyExamSelect(selects[i])) return selects[i];
    }
    // 2. Match by exact legacy label text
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
      const nonV93Selects = Array.from(cur.querySelectorAll("select")).filter(function (s) {
        return !s.closest("#" + ROOT_ID);
      }).length;
      if (txt.indexOf("Estimate Shift Cut-Off") !== -1 && nonV93Selects >= 2 && nonV93Selects <= 5) {
        best = cur;
        // Stop at the tightest container that holds the full legacy form (before walking up to modal header)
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
    // Runs on mount AND whenever inline v9.6 tries to re-render legacy nodes!
    const children = Array.from(container.children);
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (ch.id === ROOT_ID) continue;

      if (hasProtectedHeaderOrAdvice(ch)) {
        // If header/advice shares a wrapper with legacy selects, recurse inside it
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

  function buildV93Root() {
    const root = document.createElement("div");
    root.id = ROOT_ID;
    root.innerHTML = `
      <div id="snb93EmptyNote" class="snb93-note" style="display:none;"></div>

      <div class="snb93-field">
        <label for="snb93Exam">1. Select Exam:</label>
        <select id="snb93Exam">
          <option value="">Loading verified exams...</option>
        </select>
        <div class="snb93-meta" id="snb93Meta"></div>
      </div>

      <div class="snb93-field">
        <label for="snb93Date">2. Select Exam Date:</label>
        <select id="snb93Date" disabled>
          <option value="">-- First select an exam --</option>
        </select>
      </div>

      <div class="snb93-field">
        <label for="snb93Shift">3. Select Your Exam Shift:</label>
        <select id="snb93Shift" disabled>
          <option value="">-- First select exam date --</option>
        </select>
      </div>

      <div class="snb93-grid2">
        <div class="snb93-field">
          <label for="snb93Cat">4. Category:</label>
          <select id="snb93Cat" disabled>
            <option value="UR">UR (General)</option>
          </select>
        </div>
        <div class="snb93-field">
          <label for="snb93Marks">5. Expected Marks:</label>
          <input id="snb93Marks" type="number" step="0.25" min="0" placeholder="Optional e.g. 71.5" />
        </div>
      </div>

      <button type="button" class="snb93-btn" id="snb93Predict" disabled>
        ⚡ Estimate Shift Cut-Off &amp; Next Action Plan
      </button>

      <div class="snb93-result" id="snb93Result" style="display:none;"></div>
    `;
    return root;
  }

  function wireV93UI(root) {
    const emptyEl = root.querySelector("#snb93EmptyNote");
    const examEl  = root.querySelector("#snb93Exam");
    const dateEl  = root.querySelector("#snb93Date");
    const shiftEl = root.querySelector("#snb93Shift");
    const catEl   = root.querySelector("#snb93Cat");
    const marksEl = root.querySelector("#snb93Marks");
    const metaEl  = root.querySelector("#snb93Meta");
    const btnEl   = root.querySelector("#snb93Predict");
    const resEl   = root.querySelector("#snb93Result");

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
          "GitHub Actions mein <b>1-Hour Verified Shift Cut-Off Engine</b> run hone ke baad " +
          "real exam dates &amp; shifts yahan automatically dikhengi.";
        examEl.innerHTML = '<option value="">No verified exams synced yet</option>';
        examEl.disabled = true;
        dateEl.innerHTML = '<option value="">-- Awaiting verified exam dates --</option>';
        shiftEl.innerHTML = '<option value="">-- Awaiting verified shifts --</option>';
        dateEl.disabled = shiftEl.disabled = catEl.disabled = btnEl.disabled = true;
        metaEl.innerHTML =
          "V9.3 Verified Engine • " +
          esc((VERIFIED_DB && (VERIFIED_DB.last_checked_ist || VERIFIED_DB.last_synced_ist)) || "") +
          ' <a href="javascript:void(0)" id="snb93Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
        const ref = root.querySelector("#snb93Refresh");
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
        ' <a href="javascript:void(0)" id="snb93Refresh" style="color:#1D4ED8;text-decoration:underline;margin-left:4px;">Refresh</a>';
      const ref = root.querySelector("#snb93Refresh");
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
        const examEl = root.querySelector("#snb93Exam");
        const metaEl = root.querySelector("#snb93Meta");
        if (examEl) examEl.innerHTML = '<option value="">Unable to load v8_cutoff_verified_db.json</option>';
        if (metaEl) {
          metaEl.innerHTML =
            '⚠️ Ensure v8_cutoff_verified_db.json is at repo root. ' +
            '<a href="javascript:void(0)" id="snb93Retry" style="color:#1D4ED8;text-decoration:underline;">Retry</a>';
          const r = root.querySelector("#snb93Retry");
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
      window.__SNB_V93_STATUS__.reason = "waiting_for_modal";
      return;
    }

    injectStylesOnce();
    fixBannerBracketTypo(container);

    // ALWAYS re-suppress legacy controls so inline v9.6's MutationObserver cannot un-hide them!
    suppressLegacyControls(container);

    let root = document.getElementById(ROOT_ID);
    if (!root) {
      root = buildV93Root();
      container.appendChild(root);
      wireV93UI(root);
      window.__SNB_V93_STATUS__ = { version: "9.3", active: true, reason: "mounted" };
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
