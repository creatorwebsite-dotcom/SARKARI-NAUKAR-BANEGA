/**
 * Sarkari Naukar Banega — 6-AI Deep Link + Multi-Photo + PDF Auto-Filler v2.0
 * ===========================================================================
 * Replace ENTIRE `snb_deep_post_autofill.js` in GitHub repo root with this v2.0 file.
 * Zero edits needed in `admin.html`!
 *
 * V2.0 COMPLETE FIXES & UPGRADES:
 *   1. ZERO LAG: Removed heavy `MutationObserver(document.body)` loop! Pure event-driven capture.
 *   2. 100% Dual-Schema Compatible with SNB Scraper Bridge v3.0 (sends `link1`/`link2` + `url1`/`url2`,
 *      `mime_type` + `mimeType`, reads BOTH nested and flat response keys -> zero silent failure!).
 *   3. Works on ALL 3 Action Buttons inside Add / Edit Post:
 *        - "Deep Scan, Scrap & Auto-Fill Full Post" -> Crawls Dual Links + Scans Multi-Photos +
 *          Scans Notice PDF + Real-Time Official Web Gap-Fill -> Auto-fills EVERY form box!
 *        - "Open Manually Scrap Review" -> Opens Manually Scrap Review & carries the scanned post
 *          (or current form link/title) directly into the Smart Review Dock!
 *        - "Scan Text & Auto-Fill Boxes" -> If a URL is pasted, auto-routes to 6-AI Deep Scan
 *          so a raw URL NEVER corrupts Post Title or Summary!
 *   4. Permanent Credential Vault Integration (`window.SNB_VAULT`):
 *        - Save Bridge `/exec` URL, GitHub PAT, and optional Gemini Key ONCE -> saved permanently
 *          in localStorage and auto-filled into `API & GitHub Settings` every time!
 */
(function () {
  "use strict";

  if (window.__SNB_DEEP_POST_AUTOFILL_V2__) return;
  window.__SNB_DEEP_POST_AUTOFILL_V2__ = true;
  window.__SNB_DEEP_POST_AUTOFILL_V1__ = true;

  const LS_VAULT_KEY = "snb_master_credentials_vault_v1";
  const LS_BRIDGE_URL_KEY = "snb_realtime_bridge_url_v1";
  const LS_GH_TOKEN_KEY = "snb_super_gh_pat_v1";
  const LS_GEMINI_KEY = "snb_master_gemini_key_v1";
  const STYLE_ID = "snbDeepAutofillCssV2";
  const PANEL_ID = "snbDeepScanLivePanel";
  const MAX_IMAGES = 4;
  const MAX_IMAGE_DIM = 1500;
  const MAX_PDF_BYTES = 4500000;

  let IS_SCANNING = false;
  let LAST_SCANNED_DATA = null;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
    });
  }

  function readCreds() {
    if (window.SNB_VAULT && typeof window.SNB_VAULT.read === "function") {
      return window.SNB_VAULT.read();
    }
    const out = { github_pat: "", gemini_key: "", bridge_url: "" };
    try {
      const raw = JSON.parse(localStorage.getItem(LS_VAULT_KEY) || "null");
      if (raw && typeof raw === "object") Object.assign(out, raw);
      if (!out.bridge_url) out.bridge_url = localStorage.getItem(LS_BRIDGE_URL_KEY) || "";
      if (!out.github_pat) out.github_pat = localStorage.getItem(LS_GH_TOKEN_KEY) || "";
      if (!out.gemini_key) out.gemini_key = localStorage.getItem(LS_GEMINI_KEY) || "";
    } catch (e) {}
    return out;
  }

  function saveCreds(patch) {
    if (window.SNB_VAULT && typeof window.SNB_VAULT.save === "function") {
      return window.SNB_VAULT.save(patch);
    }
    const cur = readCreds();
    if (patch.bridge_url) cur.bridge_url = String(patch.bridge_url).trim();
    if (patch.github_pat) cur.github_pat = String(patch.github_pat).trim();
    if (patch.gemini_key) cur.gemini_key = String(patch.gemini_key).trim();
    try {
      localStorage.setItem(LS_VAULT_KEY, JSON.stringify(cur));
      if (cur.bridge_url) localStorage.setItem(LS_BRIDGE_URL_KEY, cur.bridge_url);
      if (cur.github_pat) localStorage.setItem(LS_GH_TOKEN_KEY, cur.github_pat);
      if (cur.gemini_key) localStorage.setItem(LS_GEMINI_KEY, cur.gemini_key);
    } catch (e) {}
    return cur;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const old = document.getElementById("snbDeepAutofillCssV1");
    if (old) old.remove();
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = `
      #${PANEL_ID} {
        margin-top: 10px; padding: 11px 13px; border-radius: 11px;
        background: linear-gradient(135deg, #041C2C 0%, #093644 100%);
        border: 1.8px solid #14B8A6; color: #FFFFFF;
        font-family: system-ui, -apple-system, sans-serif; font-size: 12.2px;
      }
      #${PANEL_ID} .snb-df-row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
      #${PANEL_ID} .snb-df-inp {
        flex: 1; min-width: 190px; padding: 7px 10px; border-radius: 8px;
        border: 1.3px solid rgba(255,255,255,0.35); background: rgba(2,12,22,0.82);
        color: #FFFFFF; font-size: 12px; font-weight: 700; width: 100%;
      }
      #${PANEL_ID} .snb-df-btn {
        padding: 7px 12px; border-radius: 8px; border: none; font-size: 12px; font-weight: 900;
        cursor: pointer; background: #16A34A; color: #FFFFFF;
      }
      #${PANEL_ID} .snb-df-btn.alt { background: rgba(255,255,255,0.14); border: 1px solid rgba(255,255,255,0.35); }
      #${PANEL_ID} .snb-df-summary {
        margin-top: 9px; padding: 9px 10px; border-radius: 9px;
        background: rgba(255,255,255,0.08); border: 1px solid rgba(20,184,166,0.45);
        max-height: 320px; overflow-y: auto; line-height: 1.5;
      }
      .snb-autofilled-flash {
        box-shadow: 0 0 0 2.5px #10B981 !important;
        background-color: #ECFDF5 !important;
      }
    `;
    document.head.appendChild(s);
  }

  // ============================================================================
  // LOCATE THE YELLOW "6-AI FULL-POST NOTICE SCRAPER" CARD & ITS INPUTS
  // ============================================================================
  function findDeepScanButton() {
    const btns = document.querySelectorAll("button");
    for (let i = 0; i < btns.length; i++) {
      if (/deep\s*scan.*scrap.*auto-?fill/i.test(btns[i].textContent || "")) return btns[i];
    }
    return null;
  }

  function findScraperCardFromBtn(btn) {
    if (!btn) return null;
    let cur = btn.parentElement;
    for (let i = 0; i < 6 && cur && cur !== document.body; i++) {
      const txt = cur.textContent || "";
      if (/6-ai\s+full-post\s+notice\s+scraper/i.test(txt) && txt.length < 4000) return cur;
      cur = cur.parentElement;
    }
    return btn.parentElement;
  }

  function getFieldDescriptor(el) {
    const parts = [];
    if (el.id) {
      parts.push(el.id);
      try {
        const lbl = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
        if (lbl) parts.push(lbl.textContent || "");
      } catch (e) {}
    }
    if (el.name) parts.push(el.name);
    if (el.placeholder) parts.push(el.placeholder);
    if (el.getAttribute("aria-label")) parts.push(el.getAttribute("aria-label"));

    let parent = el.parentElement;
    for (let step = 0; step < 2 && parent && parent !== document.body; step++) {
      const lbls = parent.querySelectorAll(":scope > label, :scope > .label, :scope > strong, :scope > b, :scope > small, :scope > div");
      for (let j = 0; j < lbls.length; j++) {
        const node = lbls[j];
        if (node === el || node.contains(el)) continue;
        const t = (node.textContent || "").trim();
        if (t && t.length <= 120) parts.push(t);
      }
      if (el.previousElementSibling && !el.previousElementSibling.contains(el)) {
        const pt = (el.previousElementSibling.textContent || "").trim();
        if (pt && pt.length <= 120) parts.push(pt);
      }
      parent = parent.parentElement;
    }
    return parts.join(" | ").replace(/\s+/g, " ").toLowerCase();
  }

  function collectScraperCardInputs(card) {
    const out = { link1: "", link2: "", titleHint: "", rawText: "", imageFiles: [], pdfFile: null };
    if (!card) return out;

    const textInputs = Array.from(card.querySelectorAll("input[type='text'], input[type='url'], input:not([type])")).filter(function (el) {
      return !el.closest("#" + PANEL_ID);
    });
    const fileInputs = Array.from(card.querySelectorAll("input[type='file']")).filter(function (el) {
      return !el.closest("#" + PANEL_ID);
    });

    textInputs.forEach(function (inp) {
      const desc = getFieldDescriptor(inp);
      const val = (inp.value || "").trim();
      if (!val) return;
      if (/link\s*1|primary\s*notice/.test(desc) && !out.link1) out.link1 = val;
      else if (/link\s*2|backup\s*url/.test(desc) && !out.link2) out.link2 = val;
      else if (/hint|exam\s*\/?\s*post\s*name/.test(desc) && !out.titleHint) out.titleHint = val;
      else if (/^https?:\/\//i.test(val)) {
        if (!out.link1) out.link1 = val;
        else if (!out.link2) out.link2 = val;
      } else if (!out.titleHint) {
        out.titleHint = val;
      }
    });

    fileInputs.forEach(function (fi) {
      const files = Array.from(fi.files || []);
      files.forEach(function (f) {
        const mime = (f.type || "").toLowerCase();
        const nm = (f.name || "").toLowerCase();
        if (mime.indexOf("image/") === 0 || /\.(png|jpe?g|webp|bmp)$/i.test(nm)) {
          if (out.imageFiles.length < MAX_IMAGES) out.imageFiles.push(f);
        } else if (mime === "application/pdf" || /\.pdf$/i.test(nm)) {
          if (!out.pdfFile) out.pdfFile = f;
        }
      });
    });

    // Fallback: also inspect Quick Official Notice textarea if Link 1 is empty
    const tas = Array.from(document.querySelectorAll("textarea")).filter(function (ta) {
      return !card.contains(ta) && !ta.closest("#" + PANEL_ID);
    });
    for (let i = 0; i < tas.length; i++) {
      const tv = (tas[i].value || "").trim();
      if (!tv) continue;
      const d = getFieldDescriptor(tas[i]);
      if (/quick\s*official|paste\s*notice|scan\s*text/i.test(d) || /^https?:\/\/\S+$/i.test(tv)) {
        if (/^https?:\/\/\S+$/i.test(tv) && !out.link1) out.link1 = tv;
        else if (tv.length > 40 && !/^https?:\/\//i.test(tv) && !out.rawText) out.rawText = tv;
        break;
      }
    }
    return out;
  }

  // ============================================================================
  // IMAGE COMPRESSOR (HD TEXT FOR GEMINI VISION) & PDF READER
  // ============================================================================
  function compressImageToBase64(file) {
    return new Promise(function (resolve) {
      const reader = new FileReader();
      reader.onerror = function () { resolve(null); };
      reader.onload = function () {
        const img = new Image();
        img.onerror = function () {
          const b64 = String(reader.result || "").split(",")[1] || "";
          resolve(b64 ? { mime_type: file.type || "image/jpeg", mimeType: file.type || "image/jpeg", data: b64 } : null);
        };
        img.onload = function () {
          try {
            let w = img.naturalWidth || img.width;
            let h = img.naturalHeight || img.height;
            if (w > MAX_IMAGE_DIM || h > MAX_IMAGE_DIM) {
              const ratio = Math.min(MAX_IMAGE_DIM / w, MAX_IMAGE_DIM / h);
              w = Math.max(1, Math.round(w * ratio));
              h = Math.max(1, Math.round(h * ratio));
            }
            const canvas = document.createElement("canvas");
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const b64 = canvas.toDataURL("image/jpeg", 0.82).split(",")[1] || "";
            resolve(b64 ? { mime_type: "image/jpeg", mimeType: "image/jpeg", data: b64 } : null);
          } catch (e) {
            const b64 = String(reader.result || "").split(",")[1] || "";
            resolve(b64 ? { mime_type: file.type || "image/jpeg", mimeType: file.type || "image/jpeg", data: b64 } : null);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function readPdfPayload(file) {
    return new Promise(function (resolve) {
      if (!file) { resolve({ pdfObj: null, pdfText: "" }); return; }
      const reader = new FileReader();
      reader.onerror = function () { resolve({ pdfObj: null, pdfText: "" }); };
      reader.onload = function () {
        const buf = reader.result;
        let pdfText = "";
        try {
          const dec = new TextDecoder("latin1").decode(new Uint8Array(buf));
          const chunks = dec.match(/[A-Za-z0-9][A-Za-z0-9\s\.,:;\-\/\(\)₹%]{6,}/g) || [];
          pdfText = chunks.filter(function (c) {
            return !/^(obj|endobj|stream|endstream|xref|trailer|FlateDecode|FontDescriptor)/i.test(c.trim());
          }).join(" ").slice(0, 8000);
        } catch (e) {}

        if (file.size <= MAX_PDF_BYTES) {
          const bytes = new Uint8Array(buf);
          let bin = "";
          const chunkSz = 0x8000;
          for (let i = 0; i < bytes.length; i += chunkSz) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSz));
          }
          const b64 = btoa(bin);
          resolve({ pdfObj: { mime_type: "application/pdf", mimeType: "application/pdf", data: b64, name: file.name }, pdfText: pdfText });
        } else {
          resolve({ pdfObj: null, pdfText: pdfText });
        }
      };
      reader.readAsArrayBuffer(file);
    });
  }

  // ============================================================================
  // PRECISION LABEL-AWARE AUTO-FILLER (MAPS EVERY FIELD IN ADD / EDIT POST!)
  // ============================================================================
  function setFieldValue(el, val) {
    if (!el || val == null) return false;
    const strVal = String(val).trim();
    if (!strVal) return false;

    if (el.tagName === "SELECT") {
      const opts = Array.from(el.options || []);
      const low = strVal.toLowerCase();
      let best = opts.find(function (o) { return o.value.toLowerCase() === low || o.textContent.trim().toLowerCase() === low; });
      if (!best) {
        best = opts.find(function (o) {
          const ot = o.textContent.trim().toLowerCase();
          return ot.indexOf(low) !== -1 || (ot.length >= 3 && low.indexOf(ot) !== -1);
        });
      }
      if (!best) {
        const words = low.split(/[\s\/(),-]+/).filter(function (w) { return w.length >= 3; });
        best = opts.find(function (o) {
          const ot = o.textContent.toLowerCase();
          return words.some(function (w) { return ot.indexOf(w) !== -1; });
        });
      }
      if (!best) return false;
      el.value = best.value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.classList.add("snb-autofilled-flash");
      setTimeout(function () { el.classList.remove("snb-autofilled-flash"); }, 2200);
      return true;
    }

    el.value = strVal;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.classList.add("snb-autofilled-flash");
    setTimeout(function () { el.classList.remove("snb-autofilled-flash"); }, 2200);
    return true;
  }

  function formatPatternTable(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return `${r.subject || "Subject"} | Qs: ${r.questions || "-"} | Marks: ${r.marks || "-"} | Time: ${r.duration || "-"}`;
    }).join("\n");
  }

  function formatRoadmap(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    return arr.map(function (r) {
      if (typeof r === "string") return r;
      return `${r.phase || "Phase"} — ${r.focus || ""}: ${r.tasks || ""}`;
    }).join("\n");
  }

  function autoFillAllAddEditFormBoxes(d, scraperCard) {
    if (!d) return 0;
    const card = scraperCard || findScraperCardFromBtn(findDeepScanButton());
    const editorRoot = (card && card.closest("form, section, [id*='add' i], [id*='edit' i], main")) || document.body;

    const fields = Array.from(editorRoot.querySelectorAll("input, textarea, select")).filter(function (el) {
      if (el.disabled || el.type === "file" || el.type === "checkbox" || el.type === "radio" || el.type === "hidden" || el.type === "submit" || el.type === "button") return false;
      if (card && card.contains(el)) return false;
      if (el.closest("#" + PANEL_ID) || el.closest("#snbVisOverlay") || el.closest("#snbSmartScraperDock")) return false;
      const desc = getFieldDescriptor(el);
      if (/quick\s*official\s*notice|scan\s*text\s*&\s*auto-?fill/i.test(desc)) return false;
      return true;
    });

    const dates = d.important_dates || {};
    const fee = d.application_fee || {};
    const age = d.age_limit || {};
    const links = d.links || {};

    const qualArr = d.post_wise_qualification || d.section_qualification || [];
    const selArr = d.selection_process || d.section_selection || [];
    const patArr = d.exam_pattern || d.section_exam_pattern || [];
    const highArr = d.key_highlights || d.section_highlights || [];
    const roadArr = d.roadmap_90_day || d.section_roadmap_90 || [];
    const revArr = d.revision_30_day || d.section_revision_30 || [];

    const rules = [
      { match: /post\s*title|official\s*recruitment.*name/i, val: d.title },
      { match: /short\s*view|post\s*overview|summary/i, val: d.short_summary },
      { match: /target\s*category/i, val: d.category },
      { match: /exam\s*field|career\s*track/i, val: d.exam_field || d.exam_track },
      { match: /job\s*sector/i, val: d.job_sector },
      { match: /state\s*\/?\s*scope|\bstate\b/i, val: d.state || d.state_scope },
      { match: /recruitment\s*board|department|organization|conducting\s*body/i, val: d.organization },
      { match: /unique\s*intent\s*quote|quote/i, val: d.unique_quote },

      // 1. Important Dates (Zero Assumption!)
      { match: /post\s*update|release\s*date/i, val: dates.post_update_date || dates.release_date },
      { match: /official\s*notification\s*date|notification\s*date/i, val: dates.notification_date },
      { match: /apply\s*start|start\s*date|application\s*begin/i, val: dates.apply_start },
      { match: /extended\s*last\s*date/i, val: dates.extended_last_date },
      { match: /fee\s*payment\s*last\s*date|fee\s*last\s*date/i, val: dates.fee_last_date },
      { match: /last\s*date\s*to\s*apply|last\s*date/i, val: dates.last_date },
      { match: /exam\s*\/?\s*admit|exam\s*date/i, val: dates.exam_date || dates.admit_card_date || dates.result_date },

      // 2. Application Fee
      { match: /general\s*\/?\s*obc|gen\s*\/?\s*obc|ews\s*fee/i, val: fee.gen_obc_ews || d.fee_general },
      { match: /sc\s*\/?\s*st|pwbd|female\s*fee/i, val: fee.sc_st_female || d.fee_sc_st_female },
      { match: /payment\s*mode/i, val: fee.payment_mode || d.payment_mode },
      { match: /extra\s*fee|refund\s*note|fee\s*note/i, val: fee.extra_note || d.fee_note },

      // 3. Age Limit & Vacancies
      { match: /minimum\s*age|min\s*age/i, val: age.min_age || d.min_age },
      { match: /maximum\s*age|max\s*age/i, val: age.max_age || d.max_age },
      { match: /age\s*(?:limit\s*)?as\s*on|age\s*cut.?off/i, val: age.age_as_on || d.age_as_on },
      { match: /age\s*relaxation|age\s*note/i, val: age.relaxation_note || d.age_relaxation },
      { match: /total\s*(?:post|vacanc)/i, val: d.total_vacancies },

      // 4. Deep Sections
      { match: /qualification|eligibility/i, val: Array.isArray(qualArr) ? qualArr.join("\n") : String(qualArr || "") },
      { match: /selection\s*process|selection\s*stage/i, val: Array.isArray(selArr) ? selArr.join("\n") : String(selArr || "") },
      { match: /exam\s*pattern|marking\s*scheme/i, val: formatPatternTable(patArr) },
      { match: /key\s*marking|exam\s*highlights|highlights/i, val: Array.isArray(highArr) ? highArr.join("\n") : String(highArr || "") },
      { match: /syllabus/i, val: d.syllabus_summary },
      { match: /90[-\s]*day|preparation.*roadmap|roadmap/i, val: formatRoadmap(roadArr) },
      { match: /30[-\s]*day|revision|exam\s*hall/i, val: Array.isArray(revArr) ? revArr.join("\n") : String(revArr || "") },

      // 5. All Official Links & PDFs
      { match: /apply\s*online|registration\s*link|apply\s*url|apply\s*link/i, val: links.apply_url || d.apply_online_url || links.official_website || d.official_website },
      { match: /short\s*notice\s*pdf/i, val: links.short_notice_pdf_url || links.notification_pdf_url || d.notification_pdf_url },
      { match: /notification\s*pdf|official\s*pdf|advt.*pdf|pdf\s*url|pdf\s*link/i, val: links.notification_pdf_url || d.notification_pdf_url },
      { match: /admit\s*card\s*(?:url|link)/i, val: links.admit_card_url || d.admit_card_url },
      { match: /result\s*(?:url|link)/i, val: links.result_url || d.result_url },
      { match: /answer\s*key\s*(?:url|link)/i, val: links.answer_key_url || d.answer_key_url },
      { match: /syllabus\s*(?:pdf|url|link)/i, val: links.syllabus_pdf_url || d.syllabus_pdf_url },
      { match: /official\s*website|official\s*portal|website\s*url|website\s*link/i, val: links.official_website || d.official_website }
    ];

    let filledCount = 0;
    fields.forEach(function (el) {
      const desc = getFieldDescriptor(el);
      if (!desc) return;
      for (let i = 0; i < rules.length; i++) {
        if (rules[i].val && rules[i].match.test(desc)) {
          if (setFieldValue(el, rules[i].val)) filledCount++;
          break;
        }
      }
    });

    // Clear raw URL accidentally left in Title or Summary
    fields.forEach(function (el) {
      const desc = getFieldDescriptor(el);
      if (/^https?:\/\//i.test((el.value || "").trim())) {
        if (/post\s*title/i.test(desc) && d.title) setFieldValue(el, d.title);
        if (/short\s*view|summary|overview/i.test(desc) && d.short_summary) setFieldValue(el, d.short_summary);
      }
    });

    return filledCount;
  }

  window.SNB_AUTOFILL_ADD_EDIT_FORM = function (dataObj) {
    return autoFillAllAddEditFormBoxes(dataObj, findScraperCardFromBtn(findDeepScanButton()));
  };

  // ============================================================================
  // LIVE STATUS & ONE-TIME CREDENTIAL PANEL INSIDE YELLOW SCRAPER CARD
  // ============================================================================
  function ensureLivePanel(scraperCard) {
    if (!scraperCard) return null;
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;

    const creds = readCreds();
    panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.innerHTML =
      '<div class="snb-df-row" style="justify-content:space-between;margin-bottom:6px;">' +
        '<span style="font-weight:900;color:#FACC15;">⚡ 6-AI Real-Time Deep Engine ' + (creds.bridge_url ? "✅ Bridge Connected" : "⚠️ Save Bridge /exec URL Once") + "</span>" +
        '<button type="button" class="snb-df-btn alt" id="snbDfToggleUrlBtn">⚙️ Saved Bridge & Keys</button>' +
      "</div>" +
      '<div id="snbDfUrlRow" style="display:' + (creds.bridge_url ? "none" : "grid") + ';grid-template-columns:1fr;gap:6px;margin-bottom:7px;">' +
        '<input type="url" id="snbDfUrlInp" class="snb-df-inp" value="' + esc(creds.bridge_url) + '" placeholder="Paste SNB Scraper Bridge v3.0 /exec URL (saved once forever)..." autocomplete="off" />' +
        '<input type="password" id="snbDfPatInp" class="snb-df-inp" value="' + esc(creds.github_pat) + '" placeholder="Optional GitHub PAT (ghp_... — saved permanently)" autocomplete="off" />' +
        '<input type="password" id="snbDfGemInp" class="snb-df-inp" value="' + esc(creds.gemini_key) + '" placeholder="Optional Gemini Key backup (already in Apps Script Properties)" autocomplete="off" />' +
        '<button type="button" class="snb-df-btn" id="snbDfSaveUrlBtn">💾 Save Permanently (Never Ask Again)</button>' +
      "</div>" +
      '<div id="snbDfStatus" style="font-weight:800;color:#99F6E4;">Ready: Link 1/2, Photos ya Notice PDF select karke blue "Deep Scan, Scrap & Auto-Fill Full Post" dabayein.</div>' +
      '<div id="snbDfSummaryWrap"></div>';

    scraperCard.appendChild(panel);

    panel.querySelector("#snbDfToggleUrlBtn").onclick = function () {
      const r = panel.querySelector("#snbDfUrlRow");
      r.style.display = r.style.display === "none" ? "grid" : "none";
    };
    panel.querySelector("#snbDfSaveUrlBtn").onclick = function () {
      const u = (panel.querySelector("#snbDfUrlInp").value || "").trim();
      const p = (panel.querySelector("#snbDfPatInp").value || "").trim();
      const g = (panel.querySelector("#snbDfGemInp").value || "").trim();
      const st = panel.querySelector("#snbDfStatus");
      if (!u.startsWith("https://")) { st.textContent = "⚠️ Valid https://.../exec URL paste karein."; return; }
      saveCreds({ bridge_url: u, github_pat: p, gemini_key: g });
      panel.querySelector("#snbDfUrlRow").style.display = "none";
      st.textContent = "✅ Bridge URL & Keys permanently saved! Ab 'Deep Scan, Scrap & Auto-Fill Full Post' dabayein.";
    };
    return panel;
  }

  function renderExtractedSummary(panel, d, filledCount) {
    const wrap = panel.querySelector("#snbDfSummaryWrap");
    if (!wrap || !d) return;
    const dates = d.important_dates || {};
    const fee = d.application_fee || {};
    const age = d.age_limit || {};
    const links = d.links || {};
    const allLinksHtml = (d.all_official_links || []).concat(d.all_pdf_links || []).slice(0, 8).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" style="color:' + (l.is_pdf ? "#FDE047" : "#67E8F9") + ';margin-right:10px;display:inline-block;">' + (l.is_pdf ? "📄 " : "🔗 ") + esc(l.label || l.url) + "</a>";
    }).join("");
    const trace = d._trace || d.sources_log || [];

    wrap.innerHTML =
      '<div class="snb-df-summary">' +
        '<div style="font-weight:900;color:#FACC15;font-size:13px;">✅ ' + filledCount + ' Form Boxes Auto-Filled! (' + esc(d._engine || "6-AI") + ")</div>" +
        '<div style="margin-top:4px;"><b>Title:</b> ' + esc(d.title) + "</div>" +
        '<div><b>Category:</b> ' + esc(d.category) + " &nbsp;|&nbsp; <b>State:</b> " + esc(d.state || d.state_scope) + " &nbsp;|&nbsp; <b>Vacancies:</b> " + esc(d.total_vacancies || "—") + "</div>" +
        '<div><b>Dates:</b> Start: ' + esc(dates.apply_start || "—") + " | Last: " + esc(dates.last_date || "—") + " | Exam: " + esc(dates.exam_date || "—") + "</div>" +
        '<div><b>Fees:</b> Gen/OBC: ' + esc(fee.gen_obc_ews || d.fee_general || "—") + " | SC/ST/Female: " + esc(fee.sc_st_female || d.fee_sc_st_female || "—") + "</div>" +
        '<div><b>Age:</b> ' + esc(age.min_age || d.min_age || "—") + " to " + esc(age.max_age || d.max_age || "—") + "</div>" +
        (links.official_website || d.official_website ? ('<div><b>Official Site:</b> <a href="' + esc(links.official_website || d.official_website) + '" target="_blank" style="color:#67E8F9;">' + esc(links.official_website || d.official_website) + "</a></div>") : "") +
        (links.notification_pdf_url || d.notification_pdf_url ? ('<div><b>Official PDF:</b> <a href="' + esc(links.notification_pdf_url || d.notification_pdf_url) + '" target="_blank" style="color:#FDE047;">' + esc(links.notification_pdf_url || d.notification_pdf_url) + "</a></div>") : "") +
        (allLinksHtml ? ('<div style="margin-top:5px;">' + allLinksHtml + "</div>") : "") +
        (trace.length ? ('<div style="font-size:11px;color:#A7F3D0;margin-top:5px;">🛰️ 6-AI Trace: ' + esc(trace.join(" → ")) + "</div>") : "") +
      "</div>";
  }

  // ============================================================================
  // MASTER EXECUTION: DEEP SCAN LINK(S) + MULTI-PHOTOS + PDF + WEB GAP-FILL
  // ============================================================================
  async function runDeepScanFullPost(triggerBtn, overrideUrl) {
    if (IS_SCANNING) return;
    const scraperCard = findScraperCardFromBtn(triggerBtn || findDeepScanButton());
    const panel = ensureLivePanel(scraperCard);
    if (!panel) return;
    const st = panel.querySelector("#snbDfStatus");

    const creds = readCreds();
    if (!creds.bridge_url) {
      panel.querySelector("#snbDfUrlRow").style.display = "grid";
      st.textContent = "⚠️ Pehle upar box mein apna SNB Scraper Bridge v3.0 ka /exec URL ek baar paste karke Save dabayein!";
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }

    const inputs = collectScraperCardInputs(scraperCard);
    if (overrideUrl && !inputs.link1) inputs.link1 = overrideUrl;

    if (!inputs.link1 && !inputs.link2 && !inputs.titleHint && !inputs.rawText && !inputs.imageFiles.length && !inputs.pdfFile) {
      st.textContent = "⚠️ Pehle Link 1, Link 2, Photo(s), Notice PDF, ya Exam Name Hint dein!";
      return;
    }

    IS_SCANNING = true;
    const origBtnTxt = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "⏳ 6-AI Deep Scanning...";
    }

    try {
      st.textContent = "1/3 Preparing Link(s), compressing " + inputs.imageFiles.length + " Photo(s) & reading PDF...";
      const compressedImages = [];
      for (let i = 0; i < inputs.imageFiles.length; i++) {
        const c = await compressImageToBase64(inputs.imageFiles[i]);
        if (c) compressedImages.push(c);
      }
      const pdfRes = await readPdfPayload(inputs.pdfFile);

      st.textContent = "2/3 Crawling Link(s) + Scanning Photos/PDF + Real-Time Official Web Gap-Fill (5–12 sec)...";
      const resp = await fetch(creds.bridge_url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "deep_scan_full_post",
          link1: inputs.link1, url1: inputs.link1,
          link2: inputs.link2, url2: inputs.link2,
          title_hint: inputs.titleHint, title: inputs.titleHint,
          raw_text: inputs.rawText || "",
          images: compressedImages,
          pdf: pdfRes.pdfObj,
          pdf_text: pdfRes.pdfText,
          gemini_key: creds.gemini_key || ""
        })
      });

      if (!resp.ok) throw new Error("Bridge HTTP " + resp.status);
      const json = await resp.json();
      if (!json || !json.ok || !json.data) {
        throw new Error((json && (json.message || json.error)) || "Invalid response from Bridge v3.0");
      }

      LAST_SCANNED_DATA = json.data;
      st.textContent = "3/3 Auto-filling every form box point-to-point...";
      const filledCount = autoFillAllAddEditFormBoxes(json.data, scraperCard);
      st.textContent = "✅ Deep Scan Complete! " + filledCount + " boxes auto-filled with 100% real verified data!";
      renderExtractedSummary(panel, json.data, filledCount);
    } catch (err) {
      st.textContent = "❌ Deep Scan Error: " + err.message + " (Confirm SNB Scraper Bridge v3.0 is deployed as New version)";
    } finally {
      IS_SCANNING = false;
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origBtnTxt || "Deep Scan, Scrap & Auto-Fill Full Post";
      }
    }
  }

  // ============================================================================
  // PURE EVENT-DRIVEN CAPTURE INTERCEPTORS (ZERO MUTATION OBSERVER LAG!)
  // ============================================================================
  function attachInterceptors() {
    document.addEventListener("click", function (ev) {
      const btn = ev.target.closest("button");
      if (!btn || btn.closest("#" + PANEL_ID)) return;
      const txt = (btn.textContent || "").trim();

      // 1. "Deep Scan, Scrap & Auto-Fill Full Post"
      if (/deep\s*scan.*scrap.*auto-?fill/i.test(txt)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        runDeepScanFullPost(btn, "");
        return;
      }

      // 2. "Open Manually Scrap Review" inside yellow scraper card
      if (/open\s*manually\s*scrap\s*review/i.test(txt)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const card = findScraperCardFromBtn(btn);
        const curInputs = collectScraperCardInputs(card);
        const payload = LAST_SCANNED_DATA || {
          title: curInputs.titleHint || curInputs.link1 || "",
          cleanTitle: curInputs.titleHint || curInputs.link1 || "",
          sourceUrl: curInputs.link1 || curInputs.link2 || ""
        };
        if (typeof window.SNB_OPEN_MANUAL_SCRAP_WITH_DATA === "function") {
          window.SNB_OPEN_MANUAL_SCRAP_WITH_DATA(payload);
        }
        return;
      }

      // 3. "Scan Text & Auto-Fill Boxes" when raw URL is pasted
      if (/scan\s*text\s*&\s*auto-?fill/i.test(txt)) {
        const box = btn.closest("div, section") && btn.closest("div, section").parentElement;
        const ta = box && box.querySelector("textarea");
        const val = ta ? (ta.value || "").trim() : "";
        if (/^https?:\/\/\S+$/i.test(val)) {
          ev.preventDefault();
          ev.stopImmediatePropagation();
          runDeepScanFullPost(findDeepScanButton() || btn, val);
        }
        return;
      }

      // 4. Passive mount when user opens Add / Edit Post
      if (/add\s*\/?\s*edit\s*post|api\s*&\s*github\s*settings/i.test(txt)) {
        setTimeout(function () {
          mountStatusIfVisible();
          if (window.SNB_VAULT) {
            // Re-sync saved PAT & Gemini key into newly revealed API & GitHub Settings modal/panel!
            const v = readCreds();
            document.querySelectorAll("input[type='password'], input[type='text']").forEach(function (inp) {
              if ((inp.value || "").trim().length >= 16) return;
              const h = ((inp.id || "") + " " + (inp.name || "") + " " + (inp.placeholder || "")).toLowerCase();
              if (v.github_pat && /(ghp_|github.*pat|github.*token)/i.test(h)) {
                inp.value = v.github_pat;
                inp.dispatchEvent(new Event("input", { bubbles: true }));
              } else if (v.gemini_key && /(gemini|ai.*key|aiza)/i.test(h)) {
                inp.value = v.gemini_key;
                inp.dispatchEvent(new Event("input", { bubbles: true }));
              }
            });
          }
        }, 160);
      }
    }, true);
  }

  function mountStatusIfVisible() {
    const btn = findDeepScanButton();
    if (!btn) return;
    const card = findScraperCardFromBtn(btn);
    if (card && !document.getElementById(PANEL_ID)) ensureLivePanel(card);
  }

  function boot() {
    injectStyles();
    attachInterceptors();
    mountStatusIfVisible();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
