/**
 * Sarkari Naukar Banega — Add/Edit Post 6-AI Deep Link + Multi-Photo + PDF Auto-Filler v1.0
 * =========================================================================================
 * Upload to GitHub Repo Root as: snb_deep_post_autofill.js
 * Add ONLY 1 line at the bottom of admin.html:
 *   <script>(function(){var s=document.createElement("script");s.src="./snb_deep_post_autofill.js?t="+Math.floor(Date.now()/120000);s.defer=true;document.body.appendChild(s);})();</script>
 *
 * Fixes & Features:
 *   1. Makes "Deep Scan, Scrap & Auto-Fill Full Post" work 100% reliably on mobile & desktop!
 *   2. Supports Link 1 + Backup Link 2 + Multiple Photos/Screenshots (auto-compressed HD) + Notice PDF!
 *   3. Calls SNB Scraper Bridge v2.0 (6-AI: Agentic + Narrow + Skydive + Option B Gemini Vision/PDF +
 *      Option A Deterministic + Real-Time Web Gap-Filler + Devine Zero-Leak Audit).
 *   4. Auto-fills EVERY box inside Add / Edit Post accurately (Title, Category, Track, State, Board,
 *      All Dates, Fees, Age, Vacancies, Qualification, Selection, Exam Pattern, Syllabus, 90/30-Day Plans & All Links).
 *   5. Prevents raw URLs pasted in Quick Official Notice Auto-Fill from corrupting Post Title/Summary!
 */
(function () {
  "use strict";

  if (window.__SNB_DEEP_POST_AUTOFILL_V1__) return;
  window.__SNB_DEEP_POST_AUTOFILL_V1__ = true;

  const LS_BRIDGE_URL_KEY = "snb_realtime_bridge_url_v1";
  const STYLE_ID = "snbDeepAutofillCssV1";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function getSavedBridgeUrl() {
    try {
      const u = localStorage.getItem(LS_BRIDGE_URL_KEY);
      if (u && u.startsWith("https://")) return u.trim();
    } catch (e) {}
    return "";
  }

  function saveBridgeUrl(u) {
    try { localStorage.setItem(LS_BRIDGE_URL_KEY, u.trim()); } catch (e) {}
  }

  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent = `
      #snbDeepLiveReport {
        margin-top: 10px; padding: 11px 12px; border-radius: 11px;
        background: #041B2D; color: #F8FAFC; border: 1.8px solid #14B8A6;
        font-family: system-ui, -apple-system, sans-serif; font-size: 12px;
      }
      #snbDeepLiveReport .snb-dr-title { font-size: 13px; font-weight: 900; color: #FACC15; margin-bottom: 4px; }
      #snbDeepLiveReport .snb-dr-row { margin: 4px 0; color: #CBD5E1; line-height: 1.45; }
      #snbDeepLiveReport a { color: #5EEAD4; font-weight: 800; text-decoration: underline; margin-right: 10px; display: inline-block; }
      #snbDeepBridgePrompt {
        margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
        padding: 8px 10px; border-radius: 9px; background: #FFFBEB; border: 1.5px solid #F59E0B;
      }
      #snbDeepBridgePrompt input {
        flex: 1; min-width: 200px; padding: 7px 9px; border-radius: 7px;
        border: 1.3px solid #D97706; font-size: 12px; font-weight: 700; color: #0F172A;
      }
      #snbDeepBridgePrompt button {
        padding: 7px 12px; border-radius: 7px; border: none; background: #15803D;
        color: #FFFFFF; font-size: 12px; font-weight: 800; cursor: pointer;
      }
    `;
    document.head.appendChild(st);
  }

  // ============================================================================
  // LOCATE THE YELLOW "6-AI FULL-POST NOTICE SCRAPER" BOX & ITS INPUTS
  // ============================================================================
  function findDeepScanButton() {
    return Array.from(document.querySelectorAll("button")).find(function (b) {
      return /deep\s*scan.*scrap.*auto.?fill/i.test(b.textContent || "");
    }) || null;
  }

  function findScraperCard(btn) {
    if (!btn) return null;
    let cur = btn.parentElement;
    let steps = 0;
    while (cur && cur !== document.body && steps < 7) {
      if (/6-ai\s+full-post\s+notice\s+scraper/i.test(cur.innerText || "")) return cur;
      cur = cur.parentElement;
      steps++;
    }
    return btn.parentElement ? btn.parentElement.parentElement : null;
  }

  function getFieldLabelText(el) {
    if (!el) return "";
    const parts = [];
    if (el.id) {
      const lbl = document.querySelector('label[for="' + el.id.replace(/"/g, '\\"') + '"]');
      if (lbl) parts.push(lbl.textContent || "");
    }
    const parentLbl = el.closest("label");
    if (parentLbl) parts.push(parentLbl.textContent || "");
    if (el.previousElementSibling) parts.push(el.previousElementSibling.textContent || "");
    if (el.parentElement) {
      const nearLbl = el.parentElement.querySelector("label, small, .field-label, span");
      if (nearLbl && nearLbl !== el) parts.push(nearLbl.textContent || "");
    }
    parts.push(el.placeholder || "", el.name || "", el.id || "", el.getAttribute("aria-label") || "");
    return parts.join(" ").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function locateScraperInputs(card) {
    const out = { url1Inp: null, url2Inp: null, hintInp: null, photoInp: null, pdfInp: null };
    if (!card) return out;
    const inputs = Array.from(card.querySelectorAll("input, textarea"));
    inputs.forEach(function (el) {
      const type = (el.type || "").toLowerCase();
      const info = getFieldLabelText(el);
      if (type === "file") {
        if (/photo|screenshot|image/i.test(info) && !/attach\s*downloadable/i.test(info)) {
          if (!out.photoInp) out.photoInp = el;
        } else if (/upload\s*notice\s*pdf|deep\s*pdf\s*scan/i.test(info)) {
          if (!out.pdfInp) out.pdfInp = el;
        }
      } else {
        if (/link\s*1|primary\s*notice/i.test(info) && !out.url1Inp) out.url1Inp = el;
        else if (/link\s*2|backup\s*url/i.test(info) && !out.url2Inp) out.url2Inp = el;
        else if (/optional\s*exam|post\s*name\s*hint|oicl/i.test(info) && !out.hintInp) out.hintInp = el;
      }
    });
    return out;
  }

  // ============================================================================
  // IMAGE COMPRESSOR (HD CRISP TEXT FOR GEMINI VISION) & PDF BASE64 READER
  // ============================================================================
  function compressImageToBase64(file) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          try {
            const maxDim = 1600;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              const r = Math.min(maxDim / w, maxDim / h);
              w = Math.round(w * r);
              h = Math.round(h * r);
            }
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
            resolve({ mimeType: "image/jpeg", data: dataUrl.split(",")[1] || "", name: file.name });
          } catch (e) {
            const raw = String(reader.result || "").split(",")[1] || "";
            resolve({ mimeType: file.type || "image/jpeg", data: raw, name: file.name });
          }
        };
        img.onerror = function () { resolve(null); };
        img.src = reader.result;
      };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(file);
    });
  }

  function readPdfAsBase64(file) {
    return new Promise(function (resolve) {
      if (!file || file.size > 7 * 1024 * 1024) {
        resolve({ error: "PDF size 7MB se bada hai — chhota PDF upload karein ya Official PDF link Link 1 mein dalein." });
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        const b64 = String(reader.result || "").split(",")[1] || "";
        resolve({ mimeType: "application/pdf", data: b64, name: file.name });
      };
      reader.onerror = function () { resolve(null); };
      reader.readAsDataURL(file);
    });
  }

  // ============================================================================
  // SMART FORM FIELD MAPPER FOR ADD / EDIT POST
  // ============================================================================
  function setVal(el, val) {
    if (!el || val == null) return false;
    const strVal = String(val).trim();
    if (!strVal) return false;

    if (el.tagName === "SELECT") {
      const opts = Array.from(el.options || []);
      const low = strVal.toLowerCase();
      let found = opts.find(function (o) {
        return o.value.toLowerCase() === low || o.textContent.trim().toLowerCase() === low;
      });
      if (!found) {
        found = opts.find(function (o) {
          const ot = (o.value + " " + o.textContent).toLowerCase();
          return ot.indexOf(low) !== -1 || low.split(/[\/\s]+/).some(function (tok) { return tok.length >= 3 && ot.indexOf(tok) !== -1; });
        });
      }
      if (found) {
        el.value = found.value;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
      return false;
    }

    el.value = strVal;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function formatPatternTable(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return [r.subject || "", r.questions ? (r.questions + " Qs") : "", r.marks ? (r.marks + " Marks") : "", r.duration || ""].filter(Boolean).join(" | ");
    }).join("\n");
  }

  function formatRoadmap(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return (r.phase ? (r.phase + ": ") : "") + (r.focus ? (r.focus + " — ") : "") + (r.tasks || "");
    }).join("\n");
  }

  function fillAddEditPostForm(data, scraperCard) {
    if (!data || typeof data !== "object") return 0;
    const editorRoot = (scraperCard && scraperCard.closest("form, section, main, [id*='addEdit' i], [id*='editor' i]")) || document.body;
    const fields = Array.from(editorRoot.querySelectorAll("input, textarea, select")).filter(function (el) {
      if (scraperCard && scraperCard.contains(el)) return false;
      if (el.closest("#snbDeepLiveReport, #snbDeepBridgePrompt, .snb-post-sec-box")) return false;
      if (el.type === "file" || el.type === "checkbox" || el.type === "radio" || el.type === "hidden") return false;
      return true;
    });

    const d = data.important_dates || {};
    const rules = [
      { re: /post\s*title|official\s*recruitment.*name/i, val: data.title },
      { re: /short\s*view|post\s*overview|summary/i, val: data.short_summary },
      { re: /target\s*category/i, val: data.category },
      { re: /exam\s*field|career\s*track/i, val: data.exam_track },
      { re: /job\s*sector/i, val: data.job_sector },
      { re: /state\s*\/\s*scope|^state\b/i, val: data.state_scope },
      { re: /recruitment\s*board|department|organization|conducting\s*body/i, val: data.organization },

      // 1. Important Dates (Zero Assumption: only fills non-empty verified dates!)
      { re: /post\s*update|release\s*date/i, val: d.release_date },
      { re: /official\s*notification\s*date/i, val: d.notification_date },
      { re: /apply\s*start\s*date/i, val: d.apply_start },
      { re: /extended\s*last\s*date/i, val: d.extended_last_date },
      { re: /fee\s*payment\s*last\s*date/i, val: d.fee_last_date },
      { re: /last\s*date\s*to\s*apply|last\s*date\b/i, val: d.last_date },
      { re: /exam\s*\/\s*admit\s*\/\s*result\s*date|exam\s*date/i, val: d.exam_date || d.admit_card_date || d.result_date },

      // 2. Application Fee
      { re: /general\s*\/\s*obc|obc\s*\/\s*ews/i, val: data.fee_general },
      { re: /sc\s*\/\s*st|pwbd|female\s*fee/i, val: data.fee_sc_st_female },
      { re: /payment\s*mode/i, val: data.payment_mode },
      { re: /extra\s*fee|refund\s*note/i, val: data.fee_note },

      // 3. Age Limit & Vacancies
      { re: /minimum\s*age|min\s*age/i, val: data.min_age },
      { re: /maximum\s*age|max\s*age/i, val: data.max_age },
      { re: /age\s*as\s*on|cut.?off\s*date\s*for\s*age/i, val: data.age_as_on },
      { re: /age\s*relaxation/i, val: data.age_relaxation },
      { re: /total\s*vacanc|total\s*post/i, val: data.total_vacancies },

      // 4. Deep Sections (Qualification, Selection, Pattern, Syllabus, Highlights, 90-Day, 30-Day)
      { re: /qualification|eligibility|post.?wise/i, val: Array.isArray(data.section_qualification) ? data.section_qualification.join("\n") : "" },
      { re: /selection\s*process|selection\s*stage/i, val: Array.isArray(data.section_selection) ? data.section_selection.join("\n") : "" },
      { re: /exam\s*pattern|marking\s*scheme/i, val: formatPatternTable(data.section_exam_pattern) },
      { re: /syllabus/i, val: data.syllabus_summary },
      { re: /highlight/i, val: Array.isArray(data.section_highlights) ? data.section_highlights.join("\n") : "" },
      { re: /90.?day|master\s*preparation|roadmap/i, val: formatRoadmap(data.section_roadmap_90) },
      { re: /30.?day|admit\s*card\s*revision|exam\s*hall\s*to.?do/i, val: Array.isArray(data.section_revision_30) ? data.section_revision_30.join("\n") : "" },

      // 5. All Official Links & PDFs
      { re: /apply\s*online|registration\s*link|apply\s*link/i, val: data.apply_online_url || data.primary_action_url },
      { re: /notification\s*pdf|official\s*notice\s*pdf|download\s*notification/i, val: data.notification_pdf_url },
      { re: /official\s*website/i, val: data.official_website },
      { re: /admit\s*card\s*(link|url)/i, val: data.admit_card_url },
      { re: /result\s*(link|url)/i, val: data.result_url },
      { re: /answer\s*key\s*(link|url)/i, val: data.answer_key_url },
      { re: /syllabus\s*(pdf|link|url)/i, val: data.syllabus_pdf_url }
    ];

    let filledCount = 0;
    fields.forEach(function (el) {
      const info = getFieldLabelText(el);
      if (!info) return;
      for (let i = 0; i < rules.length; i++) {
        if (rules[i].val && rules[i].re.test(info)) {
          if (setVal(el, rules[i].val)) filledCount++;
          break;
        }
      }
    });
    return filledCount;
  }

  // ============================================================================
  // LIVE REPORT PANEL & BRIDGE URL PROMPT INSIDE YELLOW SCRAPER CARD
  // ============================================================================
  function getOrCreateReportBox(card) {
    let box = card.querySelector("#snbDeepLiveReport");
    if (!box) {
      box = document.createElement("div");
      box.id = "snbDeepLiveReport";
      card.appendChild(box);
    }
    return box;
  }

  function showBridgePromptIfNeeded(card, onSaved) {
    let box = card.querySelector("#snbDeepBridgePrompt");
    if (!box) {
      box = document.createElement("div");
      box.id = "snbDeepBridgePrompt";
      box.innerHTML =
        '<input type="url" id="snbInlineBridgeInp" placeholder="Paste SNB Scraper Bridge v2.0 /exec URL once..." value="' + esc(getSavedBridgeUrl()) + '" />' +
        '<button type="button" id="snbInlineBridgeSave">💾 Save Bridge URL & Scan</button>';
      card.appendChild(box);
      box.querySelector("#snbInlineBridgeSave").onclick = function () {
        const u = (box.querySelector("#snbInlineBridgeInp").value || "").trim();
        if (!u.startsWith("https://")) {
          alert("Please paste a valid https://script.google.com/.../exec URL.");
          return;
        }
        saveBridgeUrl(u);
        box.remove();
        if (typeof onSaved === "function") onSaved();
      };
    }
  }

  async function executeDeepScan(btn, card) {
    const bridgeUrl = getSavedBridgeUrl();
    const rep = getOrCreateReportBox(card);

    if (!bridgeUrl) {
      rep.innerHTML = '<div class="snb-dr-title">⚙️ Bridge URL Required (One-Time Setup)</div><div class="snb-dr-row">Apne <b>SNB Scraper Bridge v2.0</b> ka <code>/exec</code> URL neeche paste karke Save dabayein — phir Link, Photos aur PDF real-time deep scan ho jayega.</div>';
      showBridgePromptIfNeeded(card, function () { executeDeepScan(btn, card); });
      return;
    }

    const inps = locateScraperInputs(card);
    const url1 = inps.url1Inp ? (inps.url1Inp.value || "").trim() : "";
    const url2 = inps.url2Inp ? (inps.url2Inp.value || "").trim() : "";
    const hint = inps.hintInp ? (inps.hintInp.value || "").trim() : "";
    const photoFiles = (inps.photoInp && inps.photoInp.files) ? Array.from(inps.photoInp.files).slice(0, 4) : [];
    const pdfFile = (inps.pdfInp && inps.pdfInp.files && inps.pdfInp.files[0]) ? inps.pdfInp.files[0] : null;

    if (!url1 && !url2 && !hint && !photoFiles.length && !pdfFile) {
      rep.innerHTML = '<div class="snb-dr-title">⚠️ Input Required</div><div class="snb-dr-row">Kam se kam 1 cheez dalein: Link 1, Photo/Screenshot, Notice PDF, ya Exam Name Hint.</div>';
      return;
    }

    const origLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = "⏳ 6-AI Deep Scanning...";
    rep.innerHTML =
      '<div class="snb-dr-title">🚀 6-AI Real-Time Deep Scan Chal Raha Hai...</div>' +
      '<div class="snb-dr-row">1) Link 1 & Link 2 deep crawl + table extraction<br>' +
      '2) Photos (' + photoFiles.length + ') & PDF (' + (pdfFile ? 1 : 0) + ') Vision/Document scan<br>' +
      '3) Missing details ke liye Real-Time Web + Official .gov.in/.nic.in Gap-Fill</div>';

    try {
      const encodedImages = [];
      for (let i = 0; i < photoFiles.length; i++) {
        const comp = await compressImageToBase64(photoFiles[i]);
        if (comp && comp.data) encodedImages.push(comp);
      }

      let encodedPdf = null;
      if (pdfFile) {
        const pr = await readPdfAsBase64(pdfFile);
        if (pr && pr.error) {
          rep.innerHTML = '<div class="snb-dr-title">⚠️ PDF Error</div><div class="snb-dr-row">' + esc(pr.error) + '</div>';
          btn.disabled = false;
          btn.textContent = origLabel;
          return;
        }
        encodedPdf = pr;
      }

      const resp = await fetch(bridgeUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "deep_scan_full",
          url1: url1,
          url2: url2,
          title_hint: hint,
          images: encodedImages,
          pdf: encodedPdf
        })
      });

      const j = await resp.json();
      if (!j || !j.ok || !j.data) {
        throw new Error((j && (j.error || j.message)) || "Bridge returned empty response");
      }

      const d = j.data;
      const filledCount = fillAddEditPostForm(d, card);

      const linksHtml = []
        .concat(d.apply_online_url ? ['<a href="' + esc(d.apply_online_url) + '" target="_blank">🔗 Apply Online</a>'] : [])
        .concat(d.notification_pdf_url ? ['<a href="' + esc(d.notification_pdf_url) + '" target="_blank">📄 Official PDF</a>'] : [])
        .concat(d.official_website ? ['<a href="' + esc(d.official_website) + '" target="_blank">🌐 Official Website</a>'] : [])
        .concat((d.all_official_links || []).slice(0, 3).map(function (l) {
          return '<a href="' + esc(l.url) + '" target="_blank">↗ ' + esc(l.label || l.url) + '</a>';
        }))
        .join("");

      const dt = d.important_dates || {};
      rep.innerHTML =
        '<div class="snb-dr-title">✅ Deep Scan Complete — ' + filledCount + ' Form Boxes Auto-Filled! (' + esc(d._engine || "6-AI Verified") + ')</div>' +
        '<div class="snb-dr-row"><b>Clean Official Title:</b> ' + esc(d.title || "—") + ' &nbsp;|&nbsp; <b>Category:</b> ' + esc(d.category || "—") + ' &nbsp;|&nbsp; <b>Vacancies:</b> ' + esc(d.total_vacancies || "Check Notice") + '</div>' +
        '<div class="snb-dr-row"><b>Dates:</b> Start: ' + esc(dt.apply_start || "—") + ' | Last: ' + esc(dt.last_date || "—") + ' | Fee: ' + esc(dt.fee_last_date || "—") + ' | Exam: ' + esc(dt.exam_date || "—") + '</div>' +
        '<div class="snb-dr-row"><b>Fees:</b> Gen/OBC: ' + esc(d.fee_general || "—") + ' | SC/ST/Female: ' + esc(d.fee_sc_st_female || "—") + ' | <b>Age:</b> ' + esc(d.min_age || "—") + ' – ' + esc(d.max_age || "—") + '</div>' +
        '<div class="snb-dr-row"><b>Pipeline Log:</b> ' + esc((d.sources_log || []).join(" • ")) + '</div>' +
        (linksHtml ? ('<div class="snb-dr-row" style="margin-top:6px;">' + linksHtml + '</div>') : "");
    } catch (err) {
      rep.innerHTML =
        '<div class="snb-dr-title">⚠️ Deep Scan Failed</div>' +
        '<div class="snb-dr-row">' + esc(err.message) + '</div>' +
        '<div class="snb-dr-row">Confirm karein ki Apps Script mein <b>SNB Scraper Bridge v2.0</b> "New version" deploy ho chuka hai.</div>';
      showBridgePromptIfNeeded(card, function () { executeDeepScan(btn, card); });
    } finally {
      btn.disabled = false;
      btn.textContent = origLabel;
    }
  }

  // ============================================================================
  // BIND CAPTURE-PHASE HANDLERS (GUARANTEED 1-CLICK EXECUTION + URL-IN-QUICKBOX FIX)
  // ============================================================================
  function bindDeepScanHooks() {
    injectCss();
    const btn = findDeepScanButton();
    if (btn && !btn.getAttribute("data-snb-deep-v1")) {
      btn.setAttribute("data-snb-deep-v1", "1");
      const card = findScraperCard(btn);
      btn.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        executeDeepScan(btn, card);
      }, true);
    }

    // Prevent top "Scan Text & Auto-Fill Boxes" from putting a raw URL into Post Title!
    const quickBtn = Array.from(document.querySelectorAll("button")).find(function (b) {
      return /scan\s*text\s*&\s*auto.?fill\s*boxes/i.test(b.textContent || "");
    });
    if (quickBtn && !quickBtn.getAttribute("data-snb-url-guard")) {
      quickBtn.setAttribute("data-snb-url-guard", "1");
      quickBtn.addEventListener("click", function (ev) {
        const box = quickBtn.closest("div, section");
        const ta = box && box.parentElement ? box.parentElement.querySelector("textarea") : null;
        const val = ta ? (ta.value || "").trim() : "";
        if (/^https?:\/\/\S+$/i.test(val)) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          const deepBtn = findDeepScanButton();
          const card = findScraperCard(deepBtn);
          const inps = locateScraperInputs(card);
          if (inps.url1Inp) inps.url1Inp.value = val;
          if (deepBtn && card) executeDeepScan(deepBtn, card);
        }
      }, true);
    }
  }

  let debounceId = null;
  function scheduleBind() {
    if (debounceId) clearTimeout(debounceId);
    debounceId = setTimeout(bindDeepScanHooks, 220);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindDeepScanHooks, { once: true });
  } else {
    bindDeepScanHooks();
  }
  const mo = new MutationObserver(scheduleBind);
  if (document.body) mo.observe(document.body, { childList: true, subtree: true });
})();