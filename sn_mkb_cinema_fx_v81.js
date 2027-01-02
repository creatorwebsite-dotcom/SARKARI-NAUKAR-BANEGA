/* ============================================================================
 * SARKARI NAUKAR BANEGA — EXTERNAL ZERO-LAG 60FPS CINEMA & RUBIK ENGINE (v8.1 — Unified Premium Full-Width Banner List for All Current & Future Books)
 * File: sn_mkb_cinema_fx.js (100% Complete Superset of v6.0 + Two Aspirants + Atomic Habits Parity)
 *
 * EXACT ARCHITECTURE:
 *  1. 100% UNCHANGED Original v6.0 Rubik's Cube Geometry & Feel:
 *     - Exact 210px x 210px faces, STEP_DEG = 72deg, TZ_PX = 146px (max width
 *       315.4px — strictly inside the white box, zero overflow!), 0.72s cubic
 *       spin, 3000ms auto-rotate, exact colors/fonts/borders/dots/swipe!
 *     - Virtual Ring-Buffer maps ALL 6 books (Ramayana, Mahabharata, Bhagavad
 *       Gita, 4 Vedas, 10 Books That Change U, Two Aspirants One Seat) + any
 *       future books onto the exact v6.0 prism with 0% visual/layout change!
 *  2. 100% RESTORED Original v6.0 Full 60FPS 4-Window Cinema Portal:
 *     - Web Audio synthesizer, core-glow, shockwave, flare-bar, 3D metallic
 *       title + shine sweep, 4 sequential realistic character shutter windows,
 *       and all particle worlds (aurora, goldrain, firestorm, galaxy, snowfall).
 *  3. 100% Atomic Habits A-to-Z Parity Engine (Two Aspirants + EVERY Book):
 *     - Exact emerald header (#0d5648 -> #0a423a), 3px gold bar (#eab308),
 *       coral red X (#e8534a), 5 Benefits 1-screen fit, 50-Lesson Index with
 *       Search + ALL/UNREAD/READ pills + cyan-border cards, Single Lesson with
 *       0ms Native EN / हिंदी / Hinglish, Light/Sepia/Dark, A-/A+ zoom (13-24px),
 *       Listen (real Web Speech TTS), Share, Touch Double-Tap Word Lookup
 *       (Real Photo + Hinglish Meaning + Definition + Synonyms & Antonyms).
 *  4. Bulletproof Full-Screen Opaque Backdrop (#0a2126) + Body Scroll Lock:
 *     - Zero background visibility, zero background scroll/movement on mobile.
 *  5. Universal Future-Proof "All Books" Hub + "10 Books That Change U" Card.
 *
 * Place in index.html right before </body>:
 *   <script src="./sn_mkb_cinema_fx.js?v=81" defer></script>
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SN_MKB_CINEMA_FX_V81__) return;
  window.__SN_MKB_CINEMA_FX_V81__ = true;
  window.__SN_MKB_CINEMA_FX_V60__ = true;

  /* ============================================================================
     PART 1: GPU-ONLY ZERO-LAG CSS
     ============================================================================ */
  var CSS_TEXT = [
    /* ---------- 0. BULLETPROOF MOBILE SCROLL LOCK + OPAQUE BACKDROP ---------- */
    "html.sn-modal-lock, body.sn-modal-lock {",
    "  overflow: hidden !important; overscroll-behavior: none !important;",
    "}",
    ".sn-native-opaque-overlay {",
    "  overscroll-behavior: contain !important;",
    "}",

    /* ---------- 1. UNIVERSAL ATOMIC-HABITS A-TO-Z PARITY FOR EVERY NATIVE BOOK ---------- */
    ".sn-ah-univ-shell {",
    "  border-radius: 16px !important; overflow: hidden !important;",
    "  box-shadow: 0 24px 60px rgba(0,0,0,0.72) !important;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;",
    "}",
    ".sn-ah-univ-head {",
    "  background: linear-gradient(135deg, #0d5648 0%, #0a423a 100%) !important;",
    "  color: #ffffff !important; border-bottom: 3px solid #eab308 !important;",
    "}",
    ".sn-ah-univ-head h1, .sn-ah-univ-head h2, .sn-ah-univ-head h3, .sn-ah-univ-head span, .sn-ah-univ-head div {",
    "  color: #ffffff !important;",
    "}",
    ".sn-ah-univ-xbtn {",
    "  width: 34px !important; height: 34px !important; border-radius: 50% !important;",
    "  background: #e8534a !important; color: #ffffff !important; border: 0 !important;",
    "  font-weight: 900 !important; display: inline-flex !important;",
    "  align-items: center !important; justify-content: center !important;",
    "  box-shadow: 0 3px 10px rgba(232, 83, 74, 0.35) !important;",
    "}",
    ".sn-ah-univ-card {",
    "  border-left: 4.5px solid #0ea5e9 !important; border-radius: 12px !important;",
    "}",
    ".sn-ah-univ-h1 {",
    "  font-family: Georgia, 'Times New Roman', serif !important;",
    "  font-size: 21px !important; line-height: 1.28 !important; font-weight: 800 !important;",
    "}",
    ".sn-ah-univ-prose {",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;",
    "  line-height: 1.72 !important;",
    "}",

    /* Universal Compact 5-Benefits 1-Screen Parity (Original v6.0 preserved!) */
    ".sn-ben-parity-modal { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head { padding: 8px 13px !important; min-height: 42px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head * { font-size: 13.5px !important; line-height: 1.2 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-body { padding: 8px 11px 10px 11px !important; gap: 6px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero { padding: 9px 12px 10px 12px !important; margin: 0 0 7px 0 !important; border-radius: 13px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-kicker { font-size: 9.2px !important; line-height: 1.18 !important; margin: 0 0 2px 0 !important; letter-spacing: 0.04em !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-title { font-family: Georgia, 'Times New Roman', serif !important; font-size: 18.5px !important; line-height: 1.15 !important; margin: 0 0 3px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-sub { font-size: 10.6px !important; line-height: 1.22 !important; margin: 0 0 6px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-quote { padding: 6px 9px !important; margin: 0 !important; font-size: 10.6px !important; line-height: 1.30 !important; border-radius: 8px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card { padding: 9px 11px 8px 11px !important; margin: 0 0 7px 0 !important; border-radius: 12px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card-title { font-size: 11.4px !important; line-height: 1.28 !important; margin: 0 0 5px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-list { margin: 0 !important; padding-left: 16px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item { font-size: 10.8px !important; line-height: 1.28 !important; margin: 0 0 4px 0 !important; padding: 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item * { font-size: inherit !important; line-height: inherit !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item:last-child { margin-bottom: 0 !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-item { font-size: 10.1px !important; line-height: 1.23 !important; margin-bottom: 3px !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-hero { padding: 7px 11px 8px 11px !important; margin-bottom: 5px !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-hero-title { font-size: 17px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-cta { padding: 8px 13px !important; margin: 0 0 6px 0 !important; font-size: 12.2px !important; line-height: 1.2 !important; min-height: 36px !important; border-radius: 10px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-disc { padding: 6px 9px !important; margin: 0 !important; font-size: 9.8px !important; line-height: 1.25 !important; border-radius: 9px !important; }",

    /* ---------- 2. 100% EXACT ORIGINAL v6.0 RUBIK'S CUBE (210px, 72deg, TZ=146px — ALWAYS INSIDE BOX!) ---------- */
    ".sn-native-cube-ghost { position: absolute !important; width: 1px !important; height: 1px !important; opacity: 0.001 !important; overflow: hidden !important; pointer-events: none !important; z-index: -1 !important; }",
    ".sn-rubik-center-3d { display: none !important; }",
    ".sn-v6-cube-stage {",
    "  position: relative; width: 100%; min-height: 280px; padding: 8px 0 4px 0; margin: 4px 0 10px 0;",
    "  display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  perspective: 980px; touch-action: pan-y; user-select: none; -webkit-user-select: none; overflow: visible;",
    "}",
    ".sn-v6-cube-scene {",
    "  position: relative; width: 210px; height: 210px;",
    "  transform-style: preserve-3d; cursor: grab;",
    "  transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1);",
    "  will-change: transform;",
    "}",
    ".sn-v6-cube-scene.sn-dragging { transition: none !important; cursor: grabbing; }",
    ".sn-v6-cube-face {",
    "  position: absolute; inset: 0; width: 210px; height: 210px;",
    "  backface-visibility: hidden !important; -webkit-backface-visibility: hidden !important;",
    "  border-radius: 16px; padding: 7px; box-sizing: border-box;",
    "  background: linear-gradient(155deg, #ffffff 0%, #f1f5f9 100%);",
    "  border: 2.5px solid var(--face-accent, #0f766e);",
    "  box-shadow: 0 12px 26px rgba(15, 23, 42, 0.16), inset 0 0 0 1px rgba(255,255,255,0.85);",
    "  display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6px;",
    "  overflow: hidden; cursor: pointer;",
    "}",
    ".sn-v6-cube-face.sn-face-cover-mode {",
    "  display: block; padding: 0; background: #090d1a;",
    "  border: 2.5px solid #f5c542;",
    "  box-shadow: 0 14px 28px rgba(15, 23, 42, 0.28), 0 0 0 1px rgba(245, 197, 66, 0.45);",
    "}",
    ".sn-v6-cover-img { width: 100%; height: 100%; object-fit: cover; object-position: center 14%; display: block; pointer-events: none; }",
    ".sn-v6-cover-strip {",
    "  position: absolute; left: 0; right: 0; bottom: 0; z-index: 3; padding: 14px 8px 6px 8px;",
    "  background: linear-gradient(180deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.86) 58%, rgba(2,6,23,0.98) 100%);",
    "  text-align: center; pointer-events: none;",
    "}",
    ".sn-v6-cover-pill {",
    "  display: inline-block; padding: 2.5px 9px; border-radius: 999px; margin-bottom: 3px;",
    "  background: linear-gradient(135deg, #f59e0b, #b45309); border: 1px solid #fef08a;",
    "  color: #ffffff; font-size: 8.2px; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase;",
    "}",
    ".sn-v6-cover-title {",
    "  color: #fef08a; font-family: Georgia, serif; font-size: 11px; font-weight: 900;",
    "  letter-spacing: 0.05em; text-shadow: 0 1px 4px rgba(0,0,0,0.95); line-height: 1.15;",
    "}",
    ".sn-v6-char-tile {",
    "  position: relative; border-radius: 11px; overflow: hidden;",
    "  background: #0f172a; border: 1px solid rgba(15, 23, 42, 0.14);",
    "  display: flex; flex-direction: column; justify-content: flex-end;",
    "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);",
    "}",
    ".sn-v6-char-tile.sn-tile-top { justify-content: flex-start; }",
    ".sn-v6-char-img {",
    "  position: absolute; inset: 0; width: 100%; height: 100%;",
    "  object-fit: cover; object-position: center 20%; display: block; pointer-events: none;",
    "}",
    ".sn-v6-char-cap {",
    "  position: relative; z-index: 2; padding: 3px 4px; text-align: center;",
    "  font-size: 9px; font-weight: 900; color: #ffffff; letter-spacing: 0.02em;",
    "  text-shadow: 0 1px 3px rgba(0,0,0,0.96);",
    "  background: linear-gradient(180deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.82) 55%, rgba(2,6,23,0.95) 100%);",
    "  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;",
    "}",
    ".sn-v6-char-tile.sn-tile-top .sn-v6-char-cap {",
    "  background: linear-gradient(0deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.82) 55%, rgba(2,6,23,0.95) 100%);",
    "}",
    ".sn-v6-face-badge {",
    "  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);",
    "  z-index: 4; padding: 5px 11px; border-radius: 999px; max-width: 92%;",
    "  background: linear-gradient(135deg, var(--face-b1, #0f766e), var(--face-b2, #064e3b));",
    "  border: 1.8px solid rgba(255, 245, 200, 0.92);",
    "  box-shadow: 0 6px 16px rgba(2, 6, 23, 0.58);",
    "  color: #ffffff; font-size: 9.8px; font-weight: 900; letter-spacing: 0.07em;",
    "  text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; pointer-events: none;",
    "}",
    ".sn-v6-cube-dots { display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 18px; }",
    ".sn-v6-cube-dot { width: 7px; height: 7px; border-radius: 999px; background: #cbd5e1; transition: width 0.25s ease, background 0.25s ease; cursor: pointer; border: 0; padding: 0; }",
    ".sn-v6-cube-dot.sn-dot-on { width: 22px; background: #0f766e; }",
    ".sn-v6-cube-hint { font-size: 10px; font-weight: 700; color: #64748b; margin-top: 5px; letter-spacing: 0.03em; text-align: center; }",

    /* ---------- 3. 100% RESTORED ORIGINAL v6.0 FULL 60FPS 4-WINDOW CINEMA PORTAL ---------- */
    "#snMkbPortalRootV6 {",
    "  position: fixed; inset: 0; z-index: 2147483647 !important;",
    "  display: none; align-items: center; justify-content: center;",
    "  overflow: hidden; background: var(--mkb-bg, #040712);",
    "  perspective: 980px; perspective-origin: 50% 50%;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
    "  -webkit-tap-highlight-color: transparent; user-select: none; contain: layout paint style;",
    "}",
    "#snMkbPortalRootV6.sn-active { display: flex; }",
    "#snMkbPortalCanvasV6 { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; pointer-events: none; }",
    ".sn-p6-core-glow {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 520px); height: min(92vw, 520px);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.45); border-radius: 50%;",
    "  background: radial-gradient(circle, var(--mkb-glow-core, rgba(255,224,102,0.72)) 0%, var(--mkb-glow-mid, rgba(255,136,0,0.34)) 38%, rgba(0,0,0,0) 72%);",
    "  opacity: 0.65; z-index: 2; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p6-shockwave {",
    "  position: absolute; left: 50%; top: 50%; width: 130px; height: 130px; border-radius: 50%;",
    "  border: 3px solid var(--mkb-accent-hi, #fff7cc); box-shadow: 0 0 22px var(--mkb-accent-1, #ff9933);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.1); opacity: 0; z-index: 3; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p6-stage {",
    "  position: relative; z-index: 5; width: 100%; max-width: 94vw;",
    "  display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  text-align: center; transform-style: preserve-3d; pointer-events: none; padding: 0 12px; box-sizing: border-box;",
    "}",
    ".sn-p6-title-flight {",
    "  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  transform-style: preserve-3d; will-change: transform, opacity;",
    "  padding: 18px 20px 16px 20px; max-width: min(92vw, 660px); box-sizing: border-box;",
    "}",
    ".sn-p6-world-badge {",
    "  display: inline-block; margin-bottom: 10px; padding: 4px 13px; border-radius: 999px;",
    "  font-size: clamp(9.5px, 2.5vw, 11.5px); font-weight: 900; letter-spacing: 0.20em;",
    "  text-transform: uppercase; color: var(--mkb-accent-hi, #fff7d6);",
    "  background: rgba(6, 10, 22, 0.86); border: 1px solid var(--mkb-border, rgba(255,215,0,0.62));",
    "}",
    ".sn-p6-title-photo {",
    "  display: none; width: min(86vw, 480px); height: auto; border-radius: 14px;",
    "  border: 2px solid var(--mkb-accent-2, #ffd700); box-shadow: 0 18px 42px rgba(0,0,0,0.85); margin: 4px 0;",
    "}",
    ".sn-p6-3d-wrap { position: relative; display: inline-block; max-width: 100%; }",
    ".sn-p6-book-title {",
    "  position: relative; margin: 0; font-family: var(--mkb-font, Georgia, serif);",
    "  font-size: clamp(24px, 7.2vw, 54px); font-weight: 950; letter-spacing: var(--mkb-tracking, 0.06em);",
    "  line-height: 1.14; text-transform: uppercase; font-style: var(--mkb-font-style, normal);",
    "  color: var(--mkb-accent-hi, #fff7cc);",
    "  text-shadow:",
    "    0 1px 0 var(--mkb-extrude-1, #b45309), 0 2px 0 var(--mkb-extrude-1, #92400e),",
    "    0 3px 0 var(--mkb-extrude-1, #78350f), 0 4px 0 var(--mkb-extrude-2, #451a03),",
    "    0 5px 0 var(--mkb-extrude-2, #451a03), 0 6px 0 var(--mkb-extrude-2, #270d02),",
    "    0 7px 0 var(--mkb-extrude-2, #1a0801), 0 14px 24px rgba(0, 0, 0, 0.94),",
    "    0 0 26px var(--mkb-shadow-1, rgba(255, 196, 0, 0.92));",
    "}",
    ".sn-p6-book-shine {",
    "  position: absolute; inset: 0; margin: 0; pointer-events: none; font-family: var(--mkb-font, Georgia, serif);",
    "  font-size: clamp(24px, 7.2vw, 54px); font-weight: 950; letter-spacing: var(--mkb-tracking, 0.06em);",
    "  line-height: 1.14; text-transform: uppercase; font-style: var(--mkb-font-style, normal);",
    "  background: linear-gradient(112deg, transparent 22%, var(--mkb-grad-2, #ffe066) 40%, #ffffff 50%, var(--mkb-grad-1, #ff9933) 60%, transparent 78%);",
    "  background-size: 240% 100%; background-position: 130% 0;",
    "  -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;",
    "  will-change: background-position;",
    "}",
    ".sn-p6-flare-bar {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 620px); height: 3px; border-radius: 999px;",
    "  background: linear-gradient(90deg, transparent 0%, var(--mkb-accent-1, #ff9933) 24%, #ffffff 50%, var(--mkb-accent-2, #ffd700) 76%, transparent 100%);",
    "  transform: translate3d(-50%, -50%, 0) scaleX(0); opacity: 0; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p6-book-sub {",
    "  margin-top: 10px; font-size: clamp(11px, 2.8vw, 13px); font-weight: 800;",
    "  letter-spacing: 0.16em; text-transform: uppercase; color: var(--mkb-accent-hi, #fff7d6);",
    "  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.95);",
    "}",
    ".sn-layout-royal { background: rgba(16, 10, 6, 0.74); border-top: 2px solid var(--mkb-accent-2, #ffd700); border-bottom: 2px solid var(--mkb-accent-2, #ffd700); border-radius: 6px; }",
    ".sn-layout-royal::before, .sn-layout-royal::after { content: '\\2726  \\25C6  \\2726'; display: block; font-size: 12px; letter-spacing: 0.35em; color: var(--mkb-accent-2, #ffd700); margin: 3px 0; }",
    ".sn-layout-cyber { background: rgba(6, 16, 30, 0.82); border: 1.5px solid var(--mkb-border, rgba(0,245,212,0.65)); clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); }",
    ".sn-layout-zen { background: radial-gradient(circle, rgba(14,18,36,0.72) 0%, transparent 74%); }",
    ".sn-layout-zen::before { content: ''; position: absolute; left: 50%; top: 50%; width: min(74vw, 320px); height: min(74vw, 320px); transform: translate3d(-50%,-50%,0); border-radius: 50%; border: 2px solid var(--mkb-border, rgba(251,113,133,0.58)); pointer-events: none; }",
    ".sn-layout-plaque { background: rgba(14, 16, 10, 0.86); border: 2px solid var(--mkb-accent-1, #fbbf24); outline: 1px solid var(--mkb-border, rgba(253,224,71,0.55)); outline-offset: 5px; border-radius: 14px; }",
    ".sn-layout-slash { background: rgba(18, 8, 6, 0.82); border-left: 5px solid var(--mkb-accent-1, #ff5400); border-right: 5px solid var(--mkb-accent-2, #ffbe0b); border-radius: 6px; }",
    ".sn-layout-glass { background: rgba(10, 18, 34, 0.82); border: 1.5px solid var(--mkb-border, rgba(125,211,252,0.60)); border-radius: 20px; }",
    ".sn-p6-windows { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; }",
    ".sn-p6-win {",
    "  position: absolute; width: 50.5%; height: 50.5%; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  background: linear-gradient(145deg, rgba(14, 20, 38, 0.97) 0%, rgba(4, 7, 16, 0.99) 100%);",
    "  box-sizing: border-box; transition: transform 0.42s cubic-bezier(0.76, 0, 0.24, 1), opacity 0.28s ease 0.16s;",
    "  will-change: transform, opacity; overflow: hidden;",
    "}",
    ".sn-p6-win-img {",
    "  width: min(34vw, 126px); height: min(34vw, 126px); border-radius: 18px; object-fit: cover; object-position: center 20%;",
    "  border: 2px solid var(--mkb-accent-2, #ffd700); box-shadow: 0 8px 24px rgba(0,0,0,0.68);",
    "  margin-bottom: 8px; opacity: 0.96;",
    "}",
    ".sn-p6-win-lbl { font-size: clamp(10.5px, 2.8vw, 13.5px); font-weight: 900; letter-spacing: 0.14em; text-transform: uppercase; color: var(--mkb-accent-hi, #fff7cc); text-align: center; padding: 0 8px; text-shadow: 0 2px 8px rgba(0,0,0,0.9); }",
    ".sn-p6-win-tl { top: 0; left: 0; border-right: 2px solid var(--mkb-accent-1, #ff9933); border-bottom: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-p6-win-tr { top: 0; right: 0; border-left: 2px solid var(--mkb-accent-2, #ffd700); border-bottom: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-p6-win-bl { bottom: 0; left: 0; border-right: 2px solid var(--mkb-accent-2, #ffd700); border-top: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-p6-win-br { bottom: 0; right: 0; border-left: 2px solid var(--mkb-accent-1, #ff9933); border-top: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-p6-win-tl.sn-w-open { transform: translate3d(-106%, -106%, 0); opacity: 0.04; }",
    ".sn-p6-win-tr.sn-w-open { transform: translate3d(106%, -106%, 0); opacity: 0.04; }",
    ".sn-p6-win-br.sn-w-open { transform: translate3d(106%, 106%, 0); opacity: 0.04; }",
    ".sn-p6-win-bl.sn-w-open { transform: translate3d(-106%, 106%, 0); opacity: 0.04; }",

    /* ---------- 4. EXACT ATOMIC-HABITS A-TO-Z READER MODAL (TWO ASPIRANTS + ALL BOOKS HUB) ---------- */
    "#snTaosModalRoot, #snAllBooksRoot {",
    "  position: fixed !important; top: 0 !important; left: 0 !important; right: 0 !important; bottom: 0 !important;",
    "  width: 100% !important; height: 100% !important;",
    "  z-index: 2147483636 !important; display: none;",
    "  background: rgba(10, 33, 38, 0.97) !important; padding: 6px !important; box-sizing: border-box !important;",
    "  align-items: center !important; justify-content: center !important;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;",
    "  overscroll-behavior: contain !important;",
    "}",
    "#snAllBooksRoot { z-index: 2147483645 !important; }",
    "#snTaosModalRoot.sn-open, #snAllBooksRoot.sn-open { display: flex !important; opacity: 1 !important; visibility: visible !important; }",
    ".sn-ah-shell {",
    "  width: 100% !important; max-width: 600px !important;",
    "  height: 100% !important; max-height: 100% !important;",
    "  min-height: 280px !important; background: #ffffff !important; color: #0f172a !important;",
    "  border-radius: 16px !important; overflow: hidden !important; display: flex !important; flex-direction: column !important;",
    "  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.72) !important; border: 1px solid rgba(255,255,255,0.14) !important;",
    "  opacity: 1 !important; visibility: visible !important;",
    "}",
    ".sn-ah-head {",
    "  background: linear-gradient(135deg, #0d5648 0%, #0a423a 100%); color: #ffffff;",
    "  padding: 11px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px;",
    "  border-bottom: 3px solid #eab308; flex-shrink: 0;",
    "}",
    ".sn-ah-head-title {",
    "  font-size: 16px; font-weight: 800; line-height: 1.28; color: #ffffff;",
    "  display: flex; align-items: flex-start; gap: 7px; min-width: 0;",
    "}",
    ".sn-ah-head-title span { overflow-wrap: anywhere; }",
    ".sn-ah-xbtn {",
    "  width: 34px; height: 34px; border-radius: 50%; border: 0; background: #e8534a;",
    "  color: #ffffff; font-size: 16px; font-weight: 900; cursor: pointer;",
    "  display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;",
    "  box-shadow: 0 3px 10px rgba(232, 83, 74, 0.35);",
    "}",
    ".sn-ah-body {",
    "  flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain;",
    "  padding: 12px 13px 18px 13px; background: #ffffff;",
    "}",
    ".sn-ah-body.sn-theme-sepia { background: #fbf4e4; color: #2c2116; }",
    ".sn-ah-body.sn-theme-dark { background: #0b1220; color: #e2e8f0; }",

    /* Top Rows — Pixel-Matched to Atomic Habits Screenshots */
    ".sn-ah-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }",
    ".sn-ah-pill-btn {",
    "  border: 1.5px solid #cbd5e1; background: #eef2f6; color: #1e293b;",
    "  border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 800; cursor: pointer;",
    "  display: inline-flex; align-items: center; gap: 4px; line-height: 1.1;",
    "}",
    ".sn-ah-status-txt { font-size: 11.5px; font-weight: 800; color: #0f766e; }",
    ".sn-ah-search {",
    "  width: 100%; box-sizing: border-box; padding: 9px 12px; border-radius: 10px;",
    "  border: 1.5px solid #cbd5e1; background: #ffffff; color: #0f172a;",
    "  font-size: 13px; margin-bottom: 10px; outline: none;",
    "}",
    ".sn-ah-search:focus { border-color: #0d5648; }",
    ".sn-ah-filter-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 11px; }",
    ".sn-ah-fpill {",
    "  border: 1.5px solid #cbd5e1; background: #eef2f6; color: #1e293b;",
    "  border-radius: 999px; padding: 5px 14px; font-size: 11.5px; font-weight: 800; cursor: pointer;",
    "}",
    ".sn-ah-fpill.sn-on { background: #0b3237; border: 2px solid #eab308; color: #fde047; }",

    /* Index Lesson Cards — Exact Sky-Blue Left Border Cards */
    ".sn-ah-list-card {",
    "  background: #ffffff; border: 1px solid #d5e0ea; border-left: 4.5px solid #0ea5e9;",
    "  border-radius: 12px; padding: 11px 12px; margin-bottom: 9px; cursor: pointer;",
    "  display: flex; align-items: center; justify-content: space-between; gap: 10px;",
    "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);",
    "}",
    ".sn-ah-list-card.sn-is-read { border-left-color: #10b981; background: #f8fffb; }",
    ".sn-ah-lc-left { flex: 1; min-width: 0; }",
    ".sn-ah-lc-title { font-size: 14px; font-weight: 800; color: #0f172a; line-height: 1.32; margin-bottom: 4px; }",
    ".sn-ah-lc-meta { font-size: 11.2px; color: #64748b; font-weight: 600; }",
    ".sn-ah-lc-open { font-size: 12.6px; font-weight: 800; color: #0284c7; white-space: nowrap; flex-shrink: 0; }",
    ".sn-ah-list-card.sn-is-read .sn-ah-lc-open { color: #059669; }",

    /* Single Lesson Controls — Exact Match to Screenshot_20261217-135730 */
    ".sn-ah-lang-grp { display: inline-flex; align-items: center; gap: 6px; }",
    ".sn-ah-lang-btn {",
    "  border: 1.5px solid #94a3b8; background: #ffffff; color: #1e293b;",
    "  border-radius: 999px; padding: 5px 11px; font-size: 11.8px; font-weight: 800; cursor: pointer;",
    "}",
    ".sn-ah-lang-btn.sn-on {",
    "  background: #2563eb; border-color: #2563eb; color: #ffffff;",
    "  box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #60a5fa;",
    "}",
    ".sn-ah-lang-btn[data-lang=\"hi\"].sn-on {",
    "  background: #ea6a12; border-color: #ea6a12; color: #ffffff;",
    "  box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #fb923c;",
    "}",
    ".sn-ah-lang-btn[data-lang=\"hinglish\"].sn-on {",
    "  background: #16a34a; border-color: #16a34a; color: #ffffff;",
    "  box-shadow: 0 0 0 2px #ffffff, 0 0 0 4px #4ade80;",
    "}",
    ".sn-ah-tool-grp { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }",
    ".sn-ah-tbtn {",
    "  border: 1.5px solid #cbd5e1; background: #eef2f6; color: #0f172a;",
    "  border-radius: 9px; padding: 5px 9px; font-size: 12px; font-weight: 800; cursor: pointer;",
    "  min-width: 34px; text-align: center;",
    "}",
    ".sn-ah-tbtn.sn-t-light { background: #ffffff; }",
    ".sn-ah-tbtn.sn-t-sepia { background: #f5e6cc; }",
    ".sn-ah-tbtn.sn-t-dark { background: #0f172a; color: #fde047; border-color: #334155; }",
    ".sn-ah-tbtn.sn-on { border-color: #eab308; box-shadow: 0 0 0 2px rgba(234, 179, 8, 0.30); }",
    ".sn-ah-listen-btn {",
    "  border: 0; border-radius: 999px; padding: 6px 13px; font-size: 12px; font-weight: 800;",
    "  background: linear-gradient(135deg, #ea6a12, #f97316); color: #ffffff; cursor: pointer;",
    "  display: inline-flex; align-items: center; gap: 5px;",
    "}",
    ".sn-ah-listen-btn.sn-playing { background: linear-gradient(135deg, #dc2626, #b91c1c); }",
    ".sn-ah-share-btn {",
    "  border: 0; border-radius: 999px; padding: 6px 13px; font-size: 12px; font-weight: 800;",
    "  background: linear-gradient(135deg, #149480, #0d9488); color: #ffffff; cursor: pointer;",
    "  display: inline-flex; align-items: center; gap: 5px;",
    "}",

    /* Single Lesson Reading Paper Card — Exact Font Size, Weight & Line Height */
    ".sn-ah-paper {",
    "  background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 16px;",
    "  padding: 15px 16px 18px 16px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);",
    "}",
    ".sn-theme-sepia .sn-ah-paper { background: #fdf6e3; border-color: #e6d5b8; color: #2c2116; }",
    ".sn-theme-dark .sn-ah-paper { background: #111b2e; border-color: #24324a; color: #e2e8f0; }",
    ".sn-ah-lesson-pill {",
    "  display: inline-block; padding: 4px 11px; border-radius: 999px; margin-bottom: 9px;",
    "  background: #0d4a46; color: #fef08a; font-size: 11px; font-weight: 800;",
    "}",
    ".sn-ah-lesson-h1 {",
    "  font-family: Georgia, 'Times New Roman', serif; font-size: 21px; font-weight: 800;",
    "  line-height: 1.28; margin: 0 0 11px 0; color: inherit;",
    "}",
    ".sn-ah-dtip {",
    "  background: #ebf5ff; border-left: 4px solid #0284c7; border-radius: 8px;",
    "  padding: 8px 11px; font-size: 11.4px; font-weight: 700; color: #0c4a6e;",
    "  line-height: 1.38; margin-bottom: 14px;",
    "}",
    ".sn-theme-dark .sn-ah-dtip { background: rgba(14, 165, 233, 0.14); color: #bae6fd; }",
    ".sn-ah-prose { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; font-weight: 600; line-height: 1.72; color: inherit; }",
    ".sn-ah-prose p { margin: 0 0 14px 0; }",
    ".sn-ah-prose strong { font-weight: 800; }",
    ".sn-ah-contrast { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 12px 0 14px 0; }",
    "@media (max-width: 440px) { .sn-ah-contrast { grid-template-columns: 1fr; } }",
    ".sn-ah-c-bad { background: #fef2f2; border: 1px solid #fca5a5; border-radius: 10px; padding: 9px 10px; color: #7f1d1d; font-size: 0.88em; line-height: 1.48; font-weight: 500; }",
    ".sn-ah-c-good { background: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 10px; padding: 9px 10px; color: #064e3b; font-size: 0.88em; line-height: 1.48; font-weight: 500; }",
    ".sn-theme-dark .sn-ah-c-bad { background: rgba(220, 38, 38, 0.14); border-color: rgba(248, 113, 113, 0.45); color: #fecaca; }",
    ".sn-theme-dark .sn-ah-c-good { background: rgba(16, 185, 129, 0.14); border-color: rgba(52, 211, 153, 0.45); color: #a7f3d0; }",
    ".sn-ah-act-ol { margin: 6px 0 14px 0; padding-left: 19px; }",
    ".sn-ah-act-ol li { margin-bottom: 6px; }",
    ".sn-ah-moral { background: #0b3237; color: #fef08a; border-left: 4px solid #eab308; border-radius: 10px; padding: 10px 12px; font-weight: 700; margin-top: 10px; }",

    /* Lesson Footer */
    ".sn-ah-foot {",
    "  padding: 9px 12px; background: #f8fafc; border-top: 1px solid #e2e8f0;",
    "  display: flex; align-items: center; gap: 8px; flex-shrink: 0;",
    "}",
    ".sn-ah-fbtn { border: 1.5px solid #cbd5e1; background: #ffffff; color: #0f172a; border-radius: 10px; padding: 8px 12px; font-size: 12px; font-weight: 800; cursor: pointer; }",
    ".sn-ah-fbtn:disabled { opacity: 0.4; cursor: not-allowed; }",
    ".sn-ah-fbtn-main { flex: 1; background: #0d5648; border-color: #0d5648; color: #ffffff; }",
    ".sn-ah-fbtn-main.sn-done { background: #15803d; border-color: #15803d; }",

    /* Benefits Hero inside Atomic Habits Parity Shell */
    ".sn-taos-hero { background: linear-gradient(135deg, #0b3b3c 0%, #1e1b4b 60%, #451a03 100%); color: #ffffff; border-radius: 13px; padding: 10px; margin-bottom: 9px; border: 1.5px solid #f5c542; display: flex; gap: 10px; align-items: center; }",
    ".sn-taos-hero-cover { width: 76px; height: 102px; border-radius: 9px; object-fit: cover; object-position: center 14%; border: 1.5px solid #fde047; flex-shrink: 0; background: #020617; }",
    ".sn-taos-hero-meta { flex: 1; min-width: 0; }",
    ".sn-taos-kicker { font-size: 9.2px; font-weight: 900; color: #fde047; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 2px; }",
    ".sn-taos-title { font-family: Georgia, serif; font-size: 18px; font-weight: 900; line-height: 1.15; color: #ffffff; margin: 0 0 3px 0; }",
    ".sn-taos-sub { font-size: 10.6px; color: #cbd5e1; line-height: 1.25; margin-bottom: 5px; }",
    ".sn-taos-quote { font-size: 10.4px; color: #fef9c3; background: rgba(255,255,255,0.09); border-left: 2.5px solid #f5c542; padding: 5px 7px; border-radius: 6px; line-height: 1.28; }",
    ".sn-taos-ben-card { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px 12px; margin-bottom: 9px; }",
    ".sn-taos-ben-h { font-size: 12px; font-weight: 900; color: #0d5648; margin: 0 0 6px 0; }",
    ".sn-taos-ben-ol { margin: 0; padding-left: 17px; }",
    ".sn-taos-ben-ol li { font-size: 11.4px; line-height: 1.35; color: #1e293b; margin-bottom: 5px; }",
    ".sn-taos-cta-row { display: flex; gap: 7px; margin-bottom: 8px; }",
    ".sn-taos-cta { flex: 1; border: 0; border-radius: 10px; padding: 10px 12px; font-size: 12.6px; font-weight: 900; background: linear-gradient(135deg, #0d5648, #065f46); color: #ffffff; cursor: pointer; }",
    ".sn-taos-cta-alt { background: linear-gradient(135deg, #b45309, #92400e); flex: 0 0 auto; }",
    ".sn-taos-disc { background: #fffbeb; border: 1px solid #fde68a; border-radius: 9px; padding: 7px 9px; font-size: 10px; line-height: 1.3; color: #78350f; }",

    /* Double-Tap Word Lookup Popup */
    "#snWordDictPopup {",
    "  position: fixed; inset: 0; z-index: 2147483646 !important; display: none;",
    "  background: rgba(2, 6, 23, 0.82); align-items: center; justify-content: center; padding: 14px;",
    "  font-family: system-ui, -apple-system, sans-serif;",
    "}",
    "#snWordDictPopup.sn-open { display: flex; }",
    ".sn-wd-card {",
    "  width: 100%; max-width: 390px; background: #ffffff; color: #0f172a;",
    "  border-radius: 16px; border: 2px solid #0284c7; overflow: hidden;",
    "  box-shadow: 0 22px 50px rgba(0, 0, 0, 0.6);",
    "}",
    ".sn-wd-head { background: linear-gradient(135deg, #0d5648, #0a423a); color: #fef08a; padding: 10px 13px; border-bottom: 2px solid #eab308; display: flex; align-items: center; justify-content: space-between; }",
    ".sn-wd-body { padding: 12px 13px; max-height: 70vh; overflow-y: auto; font-size: 12.8px; line-height: 1.5; }",
    ".sn-wd-photo { width: 100%; max-height: 160px; object-fit: cover; border-radius: 10px; margin-bottom: 9px; display: none; }",
    ".sn-wd-pill { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; margin: 2px 4px 2px 0; }",
    ".sn-wd-syn { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }",
    ".sn-wd-ant { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }",

    /* Universal All Books Hub — Unified Full-Width Premium Banner Cards for ALL Current & Future Books */
    ".sn-ab-grid { display: flex; flex-direction: column; gap: 10px; }",
    ".sn-ab-card {",
    "  width: 100%; box-sizing: border-box; display: flex; flex-direction: row; align-items: stretch;",
    "  background: linear-gradient(135deg, #0b1120 0%, #1e1b4b 58%, #451a03 100%);",
    "  border: 2px solid #f5c542; color: #ffffff; border-radius: 13px; overflow: hidden;",
    "  cursor: pointer; box-shadow: 0 5px 14px rgba(15, 23, 42, 0.16);",
    "}",
    ".sn-ab-img {",
    "  width: 78px; height: auto; min-height: 98px; flex-shrink: 0;",
    "  object-fit: cover; object-position: center 18%; display: block; background: #0f172a;",
    "}",
    ".sn-ab-info { padding: 9px 11px; display: flex; flex-direction: column; gap: 3px; flex: 1; min-width: 0; }",
    ".sn-ab-name { font-size: 13.2px; font-weight: 900; line-height: 1.24; color: #ffffff; letter-spacing: 0.02em; text-transform: uppercase; }",
    ".sn-ab-sub { font-size: 10.6px; color: rgba(255, 255, 255, 0.88); line-height: 1.32; }",
    ".sn-ab-open { margin-top: auto; padding-top: 5px; font-size: 11.4px; font-weight: 900; color: #fde047; }",
    ".sn-injected-allbooks-btn {",
    "  border: 1.5px solid #eab308 !important; background: #0b3237 !important; color: #fde047 !important;",
    "  border-radius: 999px !important; padding: 5px 11px !important; font-size: 11.5px !important;",
    "  font-weight: 800 !important; cursor: pointer !important; display: inline-flex !important;",
    "  align-items: center !important; gap: 4px !important; margin-left: 6px !important;",
    "}",

    /* ---------- 5. '10 BOOKS THAT CHANGE U' LIST — TOP FEATURED CARD AUTO-INJECTOR ---------- */
    ".sn-taos-tenbooks-card {",
    "  grid-column: 1 / -1 !important; width: 100%; box-sizing: border-box;",
    "  position: relative; display: flex; align-items: center; gap: 11px;",
    "  padding: 10px 11px; margin: 0 0 10px 0; border-radius: 14px; cursor: pointer;",
    "  background: linear-gradient(135deg, #0b1120 0%, #1e1b4b 54%, #451a03 100%);",
    "  border: 2px solid #f5c542; box-shadow: 0 10px 24px rgba(15, 23, 42, 0.24);",
    "  color: #ffffff; text-align: left; overflow: hidden;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
    "}",
    ".sn-taos-tb-thumb { width: 64px; height: 86px; border-radius: 9px; object-fit: cover; object-position: center 14%; border: 1.8px solid #fde047; flex-shrink: 0; background: #020617; }",
    ".sn-taos-tb-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }",
    ".sn-taos-tb-badges { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }",
    ".sn-taos-tb-pill { display: inline-block; padding: 2px 7px; border-radius: 999px; background: linear-gradient(135deg, #f59e0b, #b45309); border: 1px solid #fef08a; color: #ffffff; font-size: 8.8px; font-weight: 900; letter-spacing: 0.07em; text-transform: uppercase; }",
    ".sn-taos-tb-prog { display: inline-block; padding: 2px 7px; border-radius: 999px; background: rgba(16, 185, 129, 0.22); border: 1px solid rgba(110, 231, 183, 0.65); color: #a7f3d0; font-size: 8.8px; font-weight: 900; }",
    ".sn-taos-tb-title { font-family: Georgia, serif; font-size: 15.5px; font-weight: 900; line-height: 1.18; color: #fef08a; margin: 0; }",
    ".sn-taos-tb-sub { font-size: 10.6px; line-height: 1.3; color: #e2e8f0; }",
    ".sn-taos-tb-cta-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 2px; }",
    ".sn-taos-tb-meta { font-size: 9.6px; font-weight: 800; color: #fcd34d; }",
    ".sn-taos-tb-btn { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; background: linear-gradient(135deg, #10b981, #047857); border: 1px solid #a7f3d0; color: #ffffff; font-size: 10.2px; font-weight: 900; white-space: nowrap; }"
  ].join("\n");

  function injectStylesOnce() {
    var oldIds = [
      "snMkbPortalRoot", "snMkbPortalRootV5", "snMkbPortalRootV7",
      "snMkbRubikPortalStyle", "snMkbCinemaFxV4Style", "snMkbCinemaFxV41Style",
      "snMkbCinemaFxV50Style", "snMkbCinemaFxV51Style", "snMkbCinemaFxV60Style",
      "snMkbCinemaFxV70Style", "snMkbCinemaFxV71Style", "snMkbCinemaFxV72Style",
      "snMkbCinemaFxV73Style", "snMkbCinemaFxV74Style", "snMkbCinemaFxV75Style", "snMkbCinemaFxV76Style", "snMkbCinemaFxV77Style", "snMkbCinemaFxV78Style", "snMkbCinemaFxV79Style", "snMkbCinemaFxV80Style", "snAllBooksHotfixV77"
    ];
    for (var i = 0; i < oldIds.length; i++) {
      var el = document.getElementById(oldIds[i]);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
    if (document.getElementById("snMkbCinemaFxV81Style")) return;
    var st = document.createElement("style");
    st.id = "snMkbCinemaFxV81Style";
    st.textContent = CSS_TEXT;
    document.head.appendChild(st);
  }

  /* ============================================================================
     PART 2: EMBEDDED REAL PORTRAITS (15 GRANTHA + DUAL PORTRAITS FOR TWO ASPIRANTS)
     ============================================================================ */
  var EMBEDDED_REAL_PHOTOS = {"shri ram": "data:image/jpeg;base64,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", "mata sita": "data:image/jpeg;base64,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", "lakshman": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCADEAMQDASIAAhEBAxEB/8QAHAAAAgIDAQEAAAAAAAAAAAAABQYEBwABAwII/8QAQRAAAgEDAwIFAgIHBgQGAwAAAQIDAAQRBRIhBjETIkFRYXGBFKEVIzJCkbHBBxYzUmLRJENy8CVTY4Ki4TSDkv/EABoBAAMBAQEBAAAAAAAAAAAAAAIDBAEABQb/xAArEQACAgICAQQBBAIDAQAAAAAAAQIRAyESMUEEEyIyUSNxgfBCsTNhkaH/2gAMAwEAAhEDEQA/APo8VlYK3XHGq1XqtVxxqsrdZXHGq1W6wiuOPNZW60aw41WUD6i6u0rpq2aS+uo1kAyIgfMfkj0FJdv/AG7dOvI6XMFzEyjIZAGB/wBq6zaLPoTda5Fps8i3xCKMFNuSTk1E6e6s03rTSZZ9HuijoSrK4AdD7kZ7exrnfQXGm6LNLcSG9uEyVAXJC+1c3QJPg1WJ/FkmKCLICPxjn3qt+pOjtD1DVr2SS2tmLAzblwhJ9eR/Kg9205aWW0/ELYE4leDcyg98kfWhN/e3okJmZmXgMw59OOakyZOapBK1s4XnROlPCot4HhkGclH35+eaXZukpI5CIrxQpztLx4z/AAphWe4AxDO7MDgKP2q7WTXVxdJGgVHGVUynap9ME0mEJeRnutCXN0xqABxLBLgZO18H6c0A1rRr22t1aSF4ldiNzHirwtIdHkjt9KuIwsuwGa4Tk534I4/I+1TurelLPR4VkgnRra5Bh2zDxI4/UZHtT/b4rkjVmcnxZ81R6Y6wGUIW82KJ2iMtsobAOeMU3XnSGquZla4s1ts+IroSAOOBg8jigV1pL2Nv4jMG82CQ2c8UCyKXkfwcfAKZHMzbsE/0qI8bbSFwME4/jRK4G7DKT2xwKj7D4Z8ueWpsRcjlFGxjBzWV3t2SOIKTyKyt0YfdaSxu5RXBYdwD2rUsqopJcKfmlmz1eGNdrs6ODkOPr6+9RdX1U3MriG4KR4wQB3Nc8ySF+27CE3UU9pdmOZUeNRyyjJqLb9WzmYRTW4Uu3DZyADQeG8hglEiQmUhcMpOQ3vmt3sb6mA6QpbcjblsY+KCM2/ITih3n1W1tUQySjzDPvx713t7qG6j3wyBlzjNVjAkttIy3puHi3bMJ5gSKb9GWO3k/5k0GcRyt+77jHenqTYpoZKytKwZQw7Gt5HvTDDRpe6z109P9N3F6rbGA2q2M7SfUD1Pt84ph79qRv7WZBH0Xg2yz7rhAC3IQjJBx6njAHzQTdRbDgrkkfNPUWqX+oXb3d2WtVlPEbeZ29fqfc0JhlVsEJI+7kMRgHFN+naEmpSao96XhnjzKZS245XynJxn1HYjGRwa5aVc6PpWmsLyKG6lLHLhzkHGRkdsH+dBGTrQ1xjZr+zzX9Q0TrKyu7KFnXdtljD7VeIjzZPpgc8+oFXdp/UEGv6nOuoXDWivv8MRHBePP7B/1DGfkH4qotE8txcxHSZbO72B0cELGIz3AGeScHnnt2pg/HTW0kco2TSxZKKi4Zuf+/nB+lT5cr5V4DjijKNlh9RXmnWMAsdL3KhQg+GcjHrkUnxaMmrzyQQziOV+2/gceg965aJr2g6nqNyZzPHNAXRUbKbscZAPOfcHt6009PJbrc2t9HZXniYZt6YOT7fTFZwlKabEdaIGi9Lmxgd7i9h8KG5BkgZdxfH59qK6zBc6OZZrVbW4sJTvkili3PGexwDziiN71Np1pfRy6pZpG6scHZklCODn3pb6pl0vWHa9tnluXlO0SByNoHYCnynGEQKs59P6to1jLfXE0UMUrR7YownlPOMj1B96Ear1G2oxX8Z8OGONUIQnPmU8FT8+tBLu3azkdrYMYG8roxzj5obcW3hyNl8l+SB7UtZOS0c41sJ6toms6/o0eqWd2skkgb8RHIQg4PBB7dveq2vVlsbp4Z2BeM4Y7wV+xHenmHUbq2s5Io5WEDnBiYZUn5onJ0to1zoFjdzWMb3c0JZpFG1nO4+3H5VO/h30W45rIqXZUTXuJQVUyN6BFwKlutx+GExRUYndtqy7jo3SIoCERorjGVAfcOACQfkZ7Us9T6SmlXFvFHN4sckKyKSMcHNMjkUtI2UGtsTDI+SfD78+XIFZRVbbjhcj61lHQB9NnnkYNRbhduSDwa34zZ8/lC96jNeRiXzeYE45NIbtmWcZHKNkHHzXlL+WO4SbdudCCN3Pau4gjmyQ/AqM1uBnBp8ULbsMXnUE17ZxxpGkLK2SFHlb5qPDrV1pt4ZIpThxl1JyCfeoCIxXGRgVyuCQcnzU1CmWLY9VWs6RxzNsmYDnHlJoVd3TmWdDelEZt+QeG+M0nQOZHC79qgZzipBvFI2BlAHB4wK6U6dMwabPqGW3aMtIGgGQVb9wD1qrOtOtrvqBLm4nlmtdNtLiPZCv7w3HzN7njt6Zpk1K7h/RzR7wC/lPOMjufyBqpLq+uepU/R8SpEN7GVm4GSxIzjkn2AoPct14KIQXHl5I2qavd6jHdRaNAyxTzeNN5gDuI7ckY9eB3qda9MWN7otot1aSrfTxDxDGpDRntknPBz75HxW7SO30lZLewhVZicPkM3I7ZJPPrwCO5ruEkmmDXDANESwAHCEgZAx2Bx2b3+ppUsr/x0NjjX+QXe6t7a3sVhANrBbLwueynDHtjj1PB5ojbXNhcaMwfxFvI5Aykc7s9yGHz6UvWf4BZ0Vb2PajAqp2kAj1GGBB4/OmC0gtntpQLbDqfM0TcbhnIx85UjHB5FSTdFCRA1DTP0kbSeK7No1nIzM0YUAhlyOMYHI785B9c0w6P1RPY6PK9vIJZZHaFof8ALg4J+KBzNLaoPAuERufKhK9xg5z/ACPFbtZwFaYRok6+nqrD1x/vT4ZGkTZoLsJ2sv452ndxJNkbfEbgD2HwK8TQxyzqqBoWGQWjOAT7n3oUwuDKJFyu58hgeCe+KmTrORFLK7xfiARGOOdvBIHf171zvtEqRuMSi8ktHCTeU4HcMfb+HNCpLNbWSaFZlfGN2O4Fe7oyRxjwZzuyxLf1BrxaXMUxhW6XcoVssDy5HYfFFFUrC0+yLqZjgl8JCWRG/az5Tmmq0Zzo2jEDcogLhP8A9n9BS9dxWVxNCXISMDaxAycD1pusBavoumoLyOMmPYkeRvPOeBmhyNOKHenVSZHu7eQlfDyoUMcuAN7FcAAfAJJNJnXJE1/Z4xxaxgcY96sDVng0jR5767S4uYkG4gnk84AHbFVN1F1N+m9S8WHTXhhVRGqs4yMZocKd2UZGqohIh2/sFseuayvapuGcY+M1lVE5cY1F24OSRXnx2bgjFC5r+CCQBZPEwcMyjgf71PgYSL4uQ0YGS3oB9azgkJ2gzp8TMhKuefSiKWLEZI7ig+n6tbNceGjgkenbI+KIp1BYi4uIWnEb25UOrd+e2PejikjHZt7QRwlt2DntjtUG4igMCqsg8Q92zxRiWSO5gGzDK4zuB70s3sRgl2gsueQD7UDu6sxneJDDHIQA7Dsc96iTTiSQ7ASB+6RivIWd0JgJ3AZHHNQDMYnJY5Y9yK1QbdsE6XWmJqUtu08rRwwP4smH2AqAcgt6DnvQbVMwK0GmW34C0wHMjIYlBDHJC54JGMk4PJo5Bdbmwo38Hg9j9fikXqjX5rj/AIU3KRXDAsxlbxHj+dgwiH6liPrSMkZOdFmGSUARqesQaVP4NoniTt2GSC3+pj3A/wDkfiiGnaU14iTahJ+Il7rH2iX6L2pf6f0mDUtTV4vFlgV8eJIctM3qx+p/Km/Vde0zRnFrb20t9OgAZo/2F+9FxXS7HQdfKXQwabahU2PDF4fbbsGP4VMtdJsLC9dYUeJb5CXhVsRMU5zt9Dz6e1JFv1/ZQ3Sq8FzAc8gjIphm6k03UJ7LUEmEQsQd8RBPi5HpikTi49l2JwyOgjqPT9neW7KlukDgeSaIbXjPoQRS/wBJzS6il2l2n/E2rmB9o7sM4OPbFSrv+0bSFuvBjhmYkZMafNCultQZdf1qWKJxG8qTpu4KgryD+dMUXwsh9TNPSGS6sRDIiRO+44wvcZ7c0prLdat1xcXku9oLRDBag/shR5Rj6+Zvqab7yO9syt48YaF4jOWz24LYwfal3pfSZ1sp5mcRMShHl48wJ+1bG/PZLGPxbJX4i2EzOVztTauR+980NlDbXYvwG4Ucgk07t0jZ2nT34mTdLMgLu24jPwKMaV09Ba6A7BAPH85L8k/ejU0tmLDK9lbaRb3us3bWtnDvnI3M7HAUD5ojoei6lbdVWiyQ7SZdrSDDMgIOW+KeOkltYLOa5nMaF5GiZguN2GwBXC5iZOs5obZSZTZkr5tvO7AyfShlkVtDI4ap2Duv7V7jTLFMSG2UnxiWIXuMbqrB4YlLB1GwkgD3FWL1ul3HpdtZoykXTnezAsRtweOfmq5eBmYoWA5xnHrRYfqHk7PSBFXC4UegrK9Qwbo/O4Yg4zjFZTRY2xYKKoAw2dxPp7V2uNXmtdG/B+FmEN4zMDyQOD/CoglhRcCQ8+4rrbMk8iZmTCgjkY+TRNAp7IN1qUNrfi5jd44pkVDIrD14Dj6Hg/apd/qlxNd6bqMzIJwBa3cfAJVeA327+/Neumr3TYL266cuFiuLScM9q7KCU3DzIG7gg8j6Unassun3E8bFY4pXBZ3Ygo657fXOfvSvOh1a2Wp0/wBQKljLMp3I5ZYhjgNkgHHpwPyqNcyndvMxNwfNk9zQHpa7X8FJbOjiaWZMR+ob/v8AmaPzbWjBADY9R3ooC5peCRd6urWsFtYv4QKZuJB3ZvUZ9q5aZ+Dju3N+++BV3KM/tn0GaGncJZPJtVjnGM+mKxxG8HhrjCMpXPxR1SA0zvrGqXcNpPd2+yKRE2RBFGI8nGQPf5PrVXT2cR1mZLq4STxEIlAzjP8AmOPWnDrTXDo1jbxxx72mdWlH/pg9hQyLT4miS7hMTpqBYqhGSyZBBB9iR+Rz2qe2ny8FyjF4+FbWw50709bf3EWe1Yi45UKD2BPel+86VvYJldhLcRg5MSHbkfXvTTolze6V0vcLPavaSLIRscenbNeLHWmmbZM+R7EUj3Ntj44rSQnDpDbbGWSObxFJILHzY/y//dMnSGheJpF/bTRqJZFKoxHIovq11BHZoIiqtKwUE9vqakaJrOlRXH4dL+GWUvhinIXHvWuXNfIJQUHURH/udP8AjU/DJPA2CrlexPo2fT04+KsDp7T47XSpVdVa8F4sU0mOZPKuCfsaJNPaszSxujYJAZefsaGxSl74zxMAxnWR8HA8oA/oKLHJydWJzwUI3Qd6nWKfR5oI0PkV0OB67DxS3pMhfp91RQmGtgT39cUz3+q2F/p6xvOiOzZYK3OcEY459aU+mbiBFltJYZWPB2EEeZW+e2K7f/gr9hp11ZY9Cvm8X9QIiYx69uc/eiX4dY7K2cyMcQBcZ4OcHP5UMvNUP4bwhas+e6MwGR9q4xapqR0wvHaLtAwC2Ts+OaU3oKtkzpayP6G8K6i2nxnfY/H72VP9a3+Dkg6rn1IFTGbfwgCcnOSc/Sh+nyatcwjfKdrsQcEDNeNVuDptvbwvI5IQbsMeTuP8fauu2dWgh1Hp41TRvCR4YJjgJK4/w+QTiqs1/RhomoLF+K8YvGJN7LtHJPz8U+xumwxyWsdvI3KqHEhOBzuPoRmlTrtP/FLUD0toxz68GnYW06F5EmrFeSQCQ4cAfBrK5tCd3Ai/955rKpED1PosrIGjZDt9MVuHSJAgZWUEfUYpQXUL9Rxcy/xqXBqWpIOLh80zQrYzXnR095ajUrOdI9QtyHVQuP1g5Bz89qBaxD/eDSPx8CIpb9XOuP2HHbcp7c5H0NENI6g1O0vY5WnYxjhl25BHyPWoXVN/a2V5+P0t2t49UyssLqCBJ2O4Z/Zb37ggmkOLi9D1JNbAugau0GsRmQkG2dRKM87eMN9jx/Cny5sp57uV4QfCdiy4Oe/NVfDdOGjvpYXzcB7W4I7gN5ew9QcflTToWtalY6elo8/iNbfqjuHOPT7YpiSuwJN1Qdk025Rjt3lscg1yW0uoVLNux68GuX949Q75VtvPIrnL1bdDzzKijsFA5NFLoGO2JfWt7JJqhgmXyxJ5AR+7jH86AaPr2pw6Zc2UDZtUG7cVJMW47cA+mSf51P6y1OO9vA+4FwS20eh9s+tBNN1yWw0y7sd58Ochwqjhm4ByfbGcfP1rEnwqg5SrJaZdmraoL/o+zuFPnniAf/q4B/MGly0b3HmHrQS21iW2sTZTHMBO+M/5Ce4+hqTFfsyloyCcV5yx8dHp+5exhm1Sya18G5VHB4y5wBQqwtdGW+F3HdW6lGyVDHlfX/q5qObGK9RC1mZpRyCwziiVnbXMaKh6ct5QDzJtGcfw5pqaSoGnJ2xoivrOWyjjtfDVACf1fYj3/jS3oVpd6vqt6IixjfbcIQeMNn/YVy1fULXpi0e8WBbeVxsCIvDOeRx/OgGgdWX0UMht5kieQhiMfs/A+Pajwx25JCPUT6g2WhY9JTW6SzEAlFLkhu2Bmt2Sx2v9oTQzkbJ/1gPod6hv55pGg6k127vYIXv5fBeQBkHAIPvUyy1I3FtYPdMTPCHgkJPJTdlT/BiPtTHBt7EQlrRbV7qGlwHxJrqIFB33BQB/WhcfUfTctuxfVIvAcncpbBb7HsKpmXSbs3z25DsQxAJOc49a2NHl3MrAgig9mKC91vwW+39onStgvh28qkD/AMpCfzqHq99+mn07UrSItbyoJQjL2w/f64FVjbaO4hZieG45qx9FWG30vTrKe7VLlYFTwxgk45xS5xUeg4ty7JNxbSpEBDFMYlVt5ZAgJZcBR6nuSxpV65WNL+zxjAtogMfAPanm7e2srRr3UL6WOBMZk4AUnggYHrVZ9X9QaVqeqxtY3DSJFCsYbYRkjPbNdi7syfQC8Xbw6yE54K4ORWVrbvO5SQD81lWE4wjTyCCHB5rtHbMs2O/NeUitUCmRtgPAya1m1cYjc7j6E80QFk8w7OFx2rxLpsV1bMrAHf7jsR2NRYVUSjJLDkHJqXasojdc4w3FY+jY9i3LH4d08U6+SXMcq+z44P3H5iusM/h4uGO425EFz/qQ/sSf9+9FdR0W81C0kvLW0kmiQiGV0HAzyDz6jGfpS+omtnDytabnjaGVHnBVlI/05PfmkL4umUP5IZGIt4nbAI25Az3oL1DDf2WgNdi0n/zmbwyF5GBz9c4+lQk1uSG3S3/SFw/hoFIt0EW72zIw3H7CoNxqN1qEJtIFnlQKGlVdzADvlieSaanbFVSFmT/ibPxAMuvmJz6dqjwWjyTCNoiGY7hxjAHc/Tij8nTN5YaikM8bLbP5wcgkD0De1do7Q/pd93Db3Q4wR2BHI4P0onOujFjvsnyw+JbLx6UL/X2jZQnHtTCsYCKjcDtXG605iNwG5fcVHyrsv4OXRwseqbi0AXJBHqKarHq2/mVFgglkQjkhMAH60C03Qtz5eMMD64pstrSO0tlQgL/p96VLJFvQ2GKS7K0671K9vNcaK6AMcICpg55IBP35x9q4aHAlyLllGxY0DAk9m/7/AJ0w6xp8ep6/eWch2iYoA2VG1thPBP8A0j7ZoZo1m1jZuJUleJ2ydhwHxknP8KthNcKIZYZPI2uhu0KzLmCR1IbaG++K7zQw2F9byvs8HfscuPccfmK96PcW7ykm5VJMFisnlzx6elSNRsnutFvYwqtuXfGw5wyjIIP2rH2bLHKH2RPhayur0TQsj4Hoc449cVJsVgguAZrJJYyeWK8ihPS0ynuQPFQSAn5GaZYtPnvJAIIXf/URhaXNLo5WnZOfToxa+NDDDHGxzk4GFqbZ6Ml/ci7KGNoAdjgdj9KmaR04x2PdS+KYjtVPRD9KPX7LpujytFGHdQML9TjmpXAfz8Fa9bmWa0tdPWZ0hmy8gUDzEEY5qt3sEMjq3GCcH1qxurZiNHF2bMieCQIrOSQMnkY+1V60jS87ACTnjIqrD9SbJ2RQmwlS2/BwCayvTModgMYz81lOAIst/JPcMTIWRWO34Fb/ABkiMHRtrD1oenlHfivXi5OKpJBwsJVmETK4ckHJ+cV3Vv1cgz2bmgWjOUdCpILA0ct2G2XcRuzgA0pjk7R4vtMXU7F4CFZmOY97YAb+lKEHhoWjYjcCVwvm59uP6Vb3TfSF3rVubt2W2sBwZmXJY+yj1+vajemdM6FoN5Le2liJ7piT+InO4qfdR2X7VPlKsKEPQ/7OLY2MWsdQm8gWQlktdojLD0LN3APtgHmjGpS2SWqW9hDFbwL/AMqJdv3+T8mmG9uZrxJIbiTfE+eMZx81XTsbTWTBPt2xSgOrthSPk+xHr7V2OXgPJBLZJjMLZicYwfK3t8Uu6lam01nxed04WVd7q5yOGHk4J98j3o1forLEbZCDIMAZzkgEkY7/ADnt2qLen8RoEF+sUjz2shjbw7fYO2docdzjuT6tQyq00ZB+Gbn0ma4td0Snd34FedOtppomiKkMnx60yaEPxGkxNHKr4yp2NkDHzRe2tYoj4rqC7cHjvU0y7GqFSP8AEQqEzjJ4wOaIx2U0jlpOFjGTn3ondRLPc+IIkQKc7QOKE9Uasun6ZkMDdSg7F9vdvoP50qELY5yEywdr7qZZ1H+NevnG0ZVUwP2v5dqJmFZXNuibY4LYsRjsWIRR9cFjQrpqPff6fKVZtkc00rCDxOT6nPfj1plihEemm4wVa7LzAf8Apoh2/mQfvRepycFS/v8AUD6SHOQoGZo0tpwTnYvI+lG9J6jm0+53QSEA8sueD9qCsn/hcGR2GPzxUC2kYajjPfIGfpXor5Ir+rSfkfOmLgW8kE4GRBKR9g2cfwNW4dfUbmsrSIxBdwZpfMfgJjJNUl0rMLhJ4TkZcEY5xkY/nTiJm/CZDEHAJU+9TZbR5ixxeRo6XP8AaXfaJ1BM0sMbwzsPGh7GNtowQR8d6YIOvrfXDFZGyHhXR2kl8jt6Y9ap7W2L3cqliWXLc9/K2O/0NOPRejRw2unavFJcoZGdSrEFN3IDAYopJKIiceORxJvW9rDKNPidTsKudoYjkEemeaRJbRfDZmI57c1aXUsLy9PrsCi4LqqOVBKgtzzVe6/arpV+tv4c21o1fdKoBOfXHpW4XqhORbsErDFDlSAec1lZId0hPcenFZTxYveJle9eRJzTJ1BBBLp6SIkaui7vKAD+VKsbbm4p6dkrVDPpBAWAn2NOvROgDqXqBLQlkt1PiTuD+yg7/c9h9aRNHYFYM5I5q7OgoYtE6Nnv28s+oPuB9RGOAP5n70nLPgrH4o8tIYOrddt7SCHTLFFihiUKFTgKo9KUpdVe42oDhBxig+p6gbvVJHLZGeK8wy5bg1G5t7Z6UIKKpBuPzUI6j6cOpKbu1wLpE24/zj2qfDcBVHNS4p8DNbF07NkrVFf6XPDIZFu3kikwRKwzukGfXGDlfb1+K5iEC6uYYMXf4mMyRH8QY8kf6T6kkZBz2op1fom1/wBKWq7V7zqv7p/zj+tAI7qCG/s5ESAvnawuWLKm44OfXbjJH2pjV7RLXF0wl0TqW2eXT3diMBkOQFUfugeufT7U6qgbvwaqq/gfTdUWW2MUpibxU258Pn2z3xVk9P6pb6zpguI33mMYkcrtBIHJHxQZIp7XkqxT8PweNRuotPtpLmdsIg7DuT6AUh334m8tbjWZg3iS+WFVP7C9gw+PQfc0Wv7r+82tERq36NtmA47yH/c/kK5dSzQxPbWYkh2LiSQFSVLD9lOPYZxQL4tRXY9vVgnTrcLd3bqilYbXwwDc4YEnBx7+p+nHrTXOpkikiHaC3itxj/O7An8gKBaVBDbJc5/CEvcqrxsh8WPaM4DfHb7k0yopj0+zaRcSXd0srD25yB9lWvM9ZO5Ki/0UOMXf5EMHdZqvoJGx/wD0aCXGYb4sB+y2eDRaBs2wYHuSfzNC9RBWYt/mya9zH+DMv1TGbpyRbe8dEPLRhhn33H/enhQiJKhGAT5fjNV7oJ3JHc54UiM/dSf6VYU+1V38YeFX/h3qfN9WQN/rf38Fe6nO0mspK6FYZnlj3ehyf/sVZPS0Kp07pAe+QPbR+aJZVO7uBkdxjP8AvSNrVqJeg4biMeaC4MgPwTg/0/hVi9OQj+6NiTOXkkiVgvhoFGee+M/nzWza4InzJ+/IK6hFLPp0cEcpgYTKfEAVuxyRycdqrXrl7h9bMZlLbIVVW7nHOM88mrMvLYTWiRHwCEmVz46b14PfAPeq067gB6gKqLU4iUEJCUGefTNZh7EZOhehZvCAK5I4zWViDYoUjtWVUIIqRi4sZ1t0Ysy/vUPGkXij/Co1bzJBhQsjIQARj+tTPFjz/wDjsR8tTk6ENWDNPV7do0YYKg9/erT17VPwNha2MR2rFEq4B9lpAhijnuooY7TzSOq8v7kCjfVty36ZePPK5/nUPqncor9z0PRpKMn+xHiuy0mSe9Sm1BYR3oEJGUA0O1TUWRO+PSlJWym6Vjtp+pm5YYPGKOxy8CkfQrhYolyeSKarafeAfSj6MWwzHiRSrAMCMEGq36p0J9HvCYs/hZMtCTkhSOShHqPj1H0qw4HrNTsIdW0+S0nHkkHf1U+hHyK6M+LMnDkitp7xNRtre58eCeWSPD+EhUKwPI+e9DGmu9NdmtY5JUnUxSIh5VT3wB7+tEbRW05r3RLy6RWhffAixZMh5JIPpW5lUQgbl3MTgA8rjHNPjpUIXh+SXourImnO2n2skqxHDfq2JBb98jtn7140u3eSebUbxWMduPFMQbeGk5I+/r9vmuFvfSmaXbJMJrnEcsSnEcns35c/Si2pokOjQWiNMBK4DSRLlge5bFefnk4vgu5Hp+njz/Vl0iHZFrttOtBe/iRIWlfdFtZNxyefXimfVpczW4HaMSSD2wsZH82FCdDlN5eT6hJcG6APgQSFcEoPX+lSNWnWNb6UfswWZH3bJP5KK83O+eal4PR9PHjit+RGtgBYRDsSgJxQ3U2Khc+1E0BSFV9gBQrVScrX0cH8ifNrGMOjgDpXcreb8Up/Lb7/AD7U2dTz+B0rZ3CNhpLfZn64FKlgPD6RgJf9h/Exn3cD3plvrK5v+ktHWUKUlnEQAPIUEcn6j/vmp27u/wAnnt1li2eZQ1l0Uyg4kit93bse5pkh1M2HR1lNGiy3UkSC3jZeHbbnkD0Heh+sWiNps0TZ8N0Ktjvg8VMuLSRdM0GziCTsigEMdqttA749OKTHa3+QM18rO2mas9xdTwzyxHwZiskvA8U+XzAffHHxSv1uGHVDg9tikcemKI3zxjVdUht7SGDwl3yC3yUAPyec5x29qG9a7T1CWXOWhjPJqiCqVkc38RVnuQkxG3d8isryVwxzGWJPvisqoQdItm1i5fvwSalW1jczRq8aQlWHBbNe4dAvyMF1Wi1poU8Mar+Ixj0xWtg1Z26Y02S36gtLy7WJbe1fxpNo5IUZAHuc4rn1eu7qCSRCGRhkEdiKN/pC20jTfw0qv+MuuVmIwiomCefcn+nvS20cws4zcSbgBlHkOMqSdvJ4PFR5LlO/wWYWoxcfyahtvFTtSz1NbFI2C+1NVtKIkw3H1pf6kdWzg5BFDDUh81cDOnb9Lm2R93mAwR7Gm+zvQABmqr6fZ4p3dCdpbkU6wXQVQd3HejyRqWgMUrjseba8BAwc5qbLqcFlaSXM7YjjGTj1PoB81WSdXGOX9wRhsYJ8x+a832sTa5dqgLJZxc4Hcn/c+ntQ+212Og1Po6aoNVu76Tqm3kMTodqKq5wnY/Yds+pzUqeSC/ge602R54UAM5bAKOTyMe3NMOlXkS6e8TBE3Lgg9go/dH5/U0paz0+1pdvdaZLLbqQZ5442zsAPoPv29ecdqCOa5b0dkwu7ijLm1ureCO7iGf8ApPmBzggr3H8sYNTpJ7jT43knM0GqOojgSORXjKN749+aH2l7qVzdStcXjPFPGFcoQGZDgAj3x3rc9jLZsjIuXtwA4Cnbj0YE0WSPJ/8AYrFk46b0xp023SysYYIzwi8k+vuaG63c56ZnmPBvHAGfYkAf/FSfvXOHVTLpu1G887eCn1Pc/YZNDeq75fGtbCMjZCpdhn/2r+Wa8rDjk8qT/P8Ao+ilJOOv7YOWXyihWpTbpcD0qS0wAJ9FFD4l/E6hHHngsBXvRVbIfUSqNDvFGP7tRwsAyBYoyMZwSwPofindGjTo23lBw0cyLknPt6+vGP4D2qvp5Wt9OeaJ/EHiJuXP+oY+acfxjf3QMQiUrvG12PBYgYBH8/qagd1/J5+T7r9jzqF2t5YTwhhtYeGzk4C5zj7nBx7+malaT+I1TTwYpogkJki8R32BFK4J+pIPH0qDpmmxRxLJcSm5lQYUHhVGS2APXknvRbQI401G7ihCxmdQ7ebAJHwePX8qKOlSMnGT+Ujgul3FlFcNKZHimLFn28ybUAGSecA5+5oH1tj+8eTgEQx4/OnTqGOS36euWW3LTogKkL65HtSD1vc511WPcwR5Hz607FbkS5KSALh3O5Q4B9qyuZnyeA2B7ZrKronstRIVA/w1B+a6LtRuYxx67a67WQjCSOc9yoAFSIgruE3lXxnbSWmg00xS6yj1F7G2/BwYjk3p427/AAsjzYHfJGOaULe2vLVcW1yVAIbAO0Ejtkdj/CrU6ghC6VE+SMAn+JqvWwZGI9aRGd2iz2kkmcEivlhO2GGQHe3HlJLdicEZwewxilLXTcq5UxzxMzY2lsjGAP45zT8qgQA9sCoXTtkmodcRtKoeO1jaYgjIzwF/M5+1FCW7ByYqjoSdDwibDwfmis7TxKTHkipPU2jDR+qJ44gVgnPjR8dgfT7HNQrm5Y7baLuf2mPYCmy+TsHHF1xQPFvJcSlhGARyTjsPei1tIbVFQDsex9/f61vT3NpIC674z3B7n5ojdPY3Eb+EDgDI8vr/ALUqc714LYQUVo9WupxqytIGYLjaF/aJ9MfJ9KcLCyaOFjOF/EXGDIB2QDsg/wBI9KWen9GeKf8ASN6uGX/AjPcf6j80ztdPFB+rXfK/C814/q8ik+ED1PT42lyYp67aJo+oxwwTbRKTLHgf4Deuf9Bz/H4NStM1RYbRYWSINxH5nIMbE8jHrnsKKaVp6XEt5dSgTiTMILDO4fvH7nj6Cgl7pc+kXwGPFibyxuwzvX/y2z+8PQ+uP42YM6l+lJ7X/wBPO9X6Vwbyw6I80EunXkdyI3SJpCWRlx4RJwQfsP8Avml25u2vtUurlzzJIQPhRwBTbCkeqM8HiZYg7XceaQDOA2ORtJGPf5pSvrYpieL28w/rVsIx5cvIv02ZxqL6PEzAIQPX2r305Etzr0atyOagtciSMg9xRDpuXwLsTAkMWAHPpTp6gx+WSlJUFr1fAu3twBtEyqQR3AOabU2jpWRt3licBc+wXP8AsaBdSeBPq0L27gCSVWY547ZqVcyTJ0rJgxhgGYjf6bRz+VRU5RRJlpZP4J9jqSgKC3DDBqZDdrDcCUr4gU5Kj94eoqvLXVG43Nge1N2nTS3dup2YI7e5o442nZryKSoZrjr+zTVbDxnuLRVLK4uIcBcrgZ96VuqepYb3VpJBPFNAqgKVHB470d1XqjTo4tPh1zSvHgjyjylMqzbcKc+9J3UFz0/JfTPYxCO12jaqk+3NOx6ZDk8o8tqtsGOcHPIwvpWVAa705ThYyw9Disqi3+RFILy9a67NnN5tHsqAVFbqDVp5lEl/MR9cVlZRAlmdRu0fRmmEMSWt0JJ7nikFD+s+9ZWV50fJ63hE5yRCa79BqPx2qz/8wBEB+OT/AErKyuidk+pB/tOmYm0l4DoAgIHoRk0m2camHccliNxPvzWVlHB/p/y/9sZSUtfhf6RNErKgx69/4VJ0GNbvVgs3mVMtt9Dhc81lZSp6hIfj+yG1XY3S5OQeSK86ncyw6dcTI2JFXaG9snFZWV4sfsj1pdMOWkS29tDDGMIqgAVE1u2ivYoLaZd0ck6A4OD39D71lZSot+5ZrScaYlKN9qJCT4gJG8HB8rkA8evGfrUGdQEPr9aysr6k+XXYrzeSeVRwM0c0pFUAD90ZH8B/vWVlHl+o3H2iZql3LbSWzJg9+CKmHUprvSJIZFTb4DLkDnsTWVlJj9ELzf8AK/4F/SIVknVmyTVi6cNkKheKysps+wcXRN0q8lGt28LBJInmIZHXcp8hHag/VcMH94rpFtoUVQuAiADsKysoYfYXlBDoocgIoAOO1ZWVlNsRR//Z", "hanuman": "data:image/jpeg;base64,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", "rigveda": "data:image/jpeg;base64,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", "yajurveda": "data:image/jpeg;base64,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", "samaveda": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCADEAMQDASIAAhEBAxEB/8QAHAAAAgIDAQEAAAAAAAAAAAAABQYDBAACBwEI/8QAQBAAAgEDAwIEBAQEAwcDBQAAAQIDAAQRBRIhMUEGE1FhFCJxgTKRobEVI0LBUtHwByRDYnKC4TNT8RYlNGOi/8QAGgEAAgMBAQAAAAAAAAAAAAAAAwQBAgUABv/EACwRAAICAQQBBAEDBAMAAAAAAAABAhEDBBIhMUETIlFhMgWBkRRCcbGhwfD/2gAMAwEAAhEDEQA/ADIFbgUPsdYtbyKVw4QQn58ngVctrqC7VmgkEiqcEjpmt+0zBojudRs7KVY7q5jgZ1LDecZA60ha94jl1eaWGK6VLEHhegYDuaZPFHhEeInWVb6S1lVNgG0MpGc9K51rH+znX7QM6bb2JeSYm+bH0NJ6h5GqS4HdOsadt8g691x7ZjHbyhgCeQ3AoU+vXxykcxGeSR1/Oq0tkY32v16c9q9WIZBUZYdRWW5GmkREXF02Wd3JGck5rxLUkFiRleoJ60UtbOSUZPyjNWU05PNZQwZgMlc9vpVbLUgGIlRhnJx9qv2kJZ1/lEKR1rffAsoEcMkhHZFolaSOzgzQi3UYwCck1BKI5Lm78raqEL64ra2hklIEzru6gd6nnZpZmEULOH/CASQv1xWkdjeuVw6RFeRg4NDrkLZlxazwjMIRyOcE4b8q0FyWjb4u2KiMZy46GrslvdKcyAXC5696GajdrJaXMPzfg+Xfzznpmlrc3QfiCsEx3c8UrOj4DkkjqKvxX0cg2yAKT75FAN0sbDLZB7GrCK7AMehpieOLF4ZGg026JxJE2M9wf71Lptu9z5k5kITcVCgck1QtIj5WcsOexozojRw2LrI4yZ8AEdc47UOKrgI3fJbis02/h3+zmpZtNgktwDEq4PUcYq35XlrlOXAOM9D7VFYXzT3XkPaPETwSW4H0rpukTBWwBc6dPDHJcbXMUbBcYwef36Vqt1c6jMYnwjRIvLckgcCmbUwhtZYVYEhlJGecHp+1L0EbR6nJhRiSMYIPTBoG/cnYVxpqixBCzERvJJgD+k4zRO1iCyDABPHOMmqzwTGBWhcJIMk5AORVdBcSttc3D+xO0UF+7yFXA2xouz5iM/XFZS6lo23/APHhH/UxJrKFt+wu76JbXV10G9K2t217ZHa0i7du/jkfSiml6l/E70RRP/DrJn84EMRwOopG8ieMZkR0Ldm64+lF7W8k05ZLUkSxMgYg55B7D0r1UZuL56PJOCZ2i1urWYLFBcJMyqD8pzxVjbSr4W1nSLfRVabyLBlHJdx8w+vU1Nd/7QdBtQwine5de0aHGfrT6yKrbFvTd0kJf+0HSEj8TySiBUWaNZAR/UehP50m4lW6kjhhVscZJpk8V+LP43cLJJaGCWKMoNhPTrzQrTIgbPzFDAnuTzWPlac20bOJNQSZJFA0VkZpYnygyR0H2zUthbbFeZ4Sk82Sw44HpmokgWS5K3F00q7cmNyQB9+lXJbm1DAeYHYf0qu79qCFKd1ZiCU3EMZJJA2KMDHrXk0pmhje2iiuHB/CRkg+tXGneUjyrSZ/+rC5oFaLL8XLHJG8bOp6/X1qSBj0kXcttJ8Uuw7+B7Y+tXmSKEAuyoTxknrxQCzjmt9TtLRZB5UjGRlB6sBxk0x3NukqlXUFe6kUOXHIWPPBCACGZGzzyVOaWNfjX4snBBwNxUcnimj4dbeykC9NpOOmOKXb8CRDlt5CgEk8mgYI+5sNnftSFa5TbOpG771di2JFh2xzx9KivY1+KUDkYFX4wkcKJ5e5j1wM01LoUj2a2dxGgZBn6npVvToy+pREjGRlWA7gVBJDMw+SIr6ZOKJ6QxiuszrgKONgzk/SgVUrGLtUMyxRug8wBgQKikiHnKVHO4YINbBJCf5MO847tt4ryXMcat5e85xgEA1WYSAN1N2/i0gAGQqrk+nX+9UEhk/iZUkDZD+7cVd1K7zdxqAWdRtbI5HpVa3fzNTmLjBEQH60qrSDOmwlBagxuxbJB7ZHFDPEIuEs1eCV0MZwQpxkUbtCBbuMde+c9qo6moaBv+79qHCXvLzj7eBIW6kkG55ZM/UmsqOaMwsqqTjbmsrWSTMptp0xyt5U8QmCzlTbcKGxLyWY8YB9qs3fh+CxhObtHkjHUE/Pzyoz3FBrU3+mTLNbPtkHG9D6+lW7ieXVvIibzEccFtxIc+uKe3quezPUGmvgpQrEs2ZWJXk1utzFHHJEkYBY5z1OPSr8WlR+Q8kvVCc4GeB1NXNLtbG+tp5bWQloflLOuOT0wKFuY0ooGyS3d6kpjMiJt5AAHb6VftIDa2abjuXZkgj0ojrNmsNpCEwp2En34qGC4ZkiUAKFSgy7DR6BFzqukxzEyr5vGCrKetQP4ot0P+7We3HA6AVY8QW4nTcwUvg8kgYpPlZopDsGB781Fnf5DkmvX9y5aNEBUE+4FUoru6a5AJw0hz/oV5pb7p2VxKWZcAR4/WiOjqh1UPMrkRfNtx6dhUXyTQ16bokaXdtfXz+WFQhVXkknufTj1pvXw3DeWDXCGaJgN3zENkY/Fx2pOstQjkuHluZJJnBydz7UQ+mRySPauj6XcXsul7/gUlQj5WgjO4j6nr+VDyyaVRVhMat23Qg3cD27tDKDtAyW6qR65pcuIw2UVQQT/eukaxpM17bSPb2rmVQeAQSR9B0IrntxbTW0pE0boVznNUxJptsJkaaSQt6vFsvYiBjcvb61dseHy2NoU9eK01WNXnhwd3bg1LDDGFR2YFd2NvXJoy5QBqmXJQqxmVl2oP6sVPphBvEYDIwamDD4dSMjy+2K9sCZb8EcnHB6Uu/yQwvxYbt87ienyioZdxCDB71sYZNxzjJHB61CzxusiJIjSIvIB6V0y0Ba8SrM85ETMAACccZrNCZpWd5Gy3lYLHvzVzU4zJOFZwgZcE4yfSq1nAthcywxzGVREDv246n0oVpw2lq9+4PwEG3boR+3BqnqJzA3tk/pUlvJ/JcgDp26dKo6hOAjL0JQmlox9wxJ+0WJ1jJQu6qdo61lTBfMRfkVsDHNZWipUjOlG2G77QJ7aFUt5ScnP4uDVaytNXjuUDbgo7kZArxPGE7psntIZVPoSDUsHiiCOQN5U0RHo2acVCzCircohJhYDkfI+SR71RivjYTTRwwMqSMCxK9TRBfFOn3SgvK8MmMElMhqu2t1o93hZZYC5PDqdpJ965JoltMrQ3A1C1clifLyCffFWI4fJiXHoOv0ra/tbaJd8LkrJncA+RwPassoITCCyBi69WycUOV2Ej0Dr5DO5XqMdduQKUbuEKOepJ/en+4VAh6BQMcDv9qTdSjVgjLnK5BP3qllqtGun23/ANygDKdrN+mKP+G9Dm1DV3SAEJvIZ8ZAHqT96H6dC5vIXILHOBj6V0Xw/wCXpekRwnKS3O+QnoQcHaKvFbmUk9qKFxaaVpd4i6dCJGj+Us7c8HsPTjtTv4f1+JI38wBC5ywAIB+3rSLdXEcOo5ZQN3fAGDTR4fFthJDbSXYP4jykan03f1VWc3VRC48cXzIYv4pC98JlhZivX3oJ4i0nSdeuMbfIlPKsy9/Q+tNdotoJMtb2g45BduPzry+s7SS1nSO0P81cB4m3YPUHaeeD6c0i8015HvQxtcLk+dPEtgbLU0geMoUYqRitMEYVflGR2p0/2kaMfhNO1RSSxGx/+YjofyyPtSgwxHGAvzY5puD3KxGcadFuNwsZBZvTr1olp8SRiFkDF2JJOeBQhllRAz4C+1FNPeCO3S4kKggEhvU0NfkEf4hB2YJJtPO3ueKoeaDdhUEagLj5QefYetXYZ4mZSznMgx69qqoC9/MueFWqy/FkxXKKd/EbmExmRo8MDvXA+xND4oorK5cCVpC0YLZbJzmid86CRXCrz8vFBbrEl6Tjjyx+9DivASXyE458K+SOnt70I1S52zBfVKsowEZx6d/oaEao5a7/AO0V0Ie4icvaU3ndDhFUjHfNZXh5Jzj7g1lNIVfZCsrAjp+VWktnmAP54ql2onpCK8ybhnDc0ZgUa3Fr8PEsmQR7VHHNEAQSefarOv8AlpdrFCNi7csme9Ctrd+KuuiH2Nfhkeat2dxKKo4+xphsjvhXrggUveDz/JvgeuF/Y0w2TD4SFvagzbug0KokGWYqucUvaha/yz7E/vTBhJC67ymecit5rfRW0nUxPc3Hxyqhs0jj3LKxPzBj2wOlL5JNNUM4oqSbYP0+BFMJHBznj6UX82Rn86TckaqAAexHFUbOeB7ZE2BZBglhwRVa81JriaS1TdEsbeWc8lj6+1MYpUuQGWNvgy7vfi7oRoMlTye1M8XijSrCNDct8bPGoBMjfInoFUcUpR2mx5beMgzbiuSeh9a2sPD+pQz/AM2R4AcfgiB478t1oWSVXYfFFyqjoq+Oo9f0prbTLiGzu2ZQkvkjgZ5GKt3X+0LTLcxWV5ClxKAFkMce3LAckEcrzSNZaMum+L7GaNGkUEbg6jr24otqnheaDU5praWeEySEiSMKcE846cZzWdKk7b4ZqK3DalyjPGGrJqmhzNbMzIZlaPdyVyMkH3znmufLKXfBUNgZGeaetTgudE0DypQs0srgu0kQO7ryR249KQpVeOaSQ8CT5semadwO48GZnTU6ZclYtakD5jnpVuBJPgYGRd4Ixjtn39qHQbhD74o5aq40G2dR+AbiPvV+gfZiNLJMsUcaIsaq6GMBepIP2rwrIl1P8u8lVOOmRmvYnc3ERaVYGUFSNuQRn9M8VacbZpHCnJULxzQ5PgLFcgjUyfJDmMLyPwDGc+o9aFIGec7htynGR70evixjZgOFIAx+VDSoMwc91H1qI9M6XZX2bAwOOlB9SBFwp9VzRyc7YlZUaRW6fLnHag+oESTkYx5a7atDspPoFSrulY1levMEcjaT3zmsphWLurIyfmxRzw/H/N3dS3GKBMMS0e0Asz4GAUOfrRH0DXZ7rensdRMp6Mm4j0xxQsx4I3cgnk+1GNfvSNQWEDARfzzQ1Y452jjD7HYgZPSixraUl+Qf0680qxhdbYTOHPzMV5PtVk6/ZxIPLic46DgVLY6Np9hA4a8Mkjj5iVwPtXvwekxqB5xCjil5PnsPFcdA+XXZJyWggdexAfiqcWpySFmiCgjruJ4o6V0aFNqMwJ5yW61WeHRFjOdrHuKpa+QlP4IdHZpNRjEgQoW5HXJrfUYw/iOV9vyrKJcZwD/o0Q0lNOeZBAuSOVwemO9UNakltrpJIcF+QQe4oiXtBt1IuajbS2WpeYmSkgD5pp0PxJHHYtGQXKc4Y559qitbEXWiQx3pBl2grg88/wDzXtrpkXh2ObUJhG7gZRSwY578DPNL5se8b0+b0+ewVda1qI1Br+fSJncygiVCcIOwCjrxTtBr+qXUP8UTTXW1RUEuRncvQnHbHBz9aTode1/UsxxLbWpLbleduvHtxRnSNd8R+HFjil+HurRmCM0JJ8sH69cUtlhGVIaxZckblR541kGreHr2eNtqI8e4j3zj7dK5jpaSST3BlLElR1PvXedW023k8O3bW8CKZgJTGv4W+np06VxI3ifEyhsxkErtCHgZ9qJp1thtQrqJb8m8tJGzAIASTwAOpouYruLTII4rUSsibZFY4xQa1uUlv44kMxL9BEvzfrRmO2lSRS/x4Uc5kkXb98UXrsGueiO3jvEcu1jBEpO7ce2cZx+QojOzLuMSRmQLnazVSuLRpJS4iuJS3XZOEUe2DUDafvA/3SYEelzk0OXVhI3dHssd3Jayb7YRYIICDnrQxvOkdwhAZdvJ6jB7UXmtWWKFQbnKjorAn75oSzFZ5+SMEDPcVXG+0WyLoreXJHsZJ9pJYlecPyc/Shs6ZaRwoUEZwDntRGeUpIQyBieS2e1VLo4RsgBimcDtxV0+QbXAEaB3OVXI+tZWkgO/gmsprkWslkTLhtvWjeipsMeOCzc0G3luCxpksdPutPitzdW8sLTxiaLzBt3o3Rh7H1qW64KRV8lTxGFN3buBjcpBOPeqFvbCaRFJGGYD3AzTSfD9x4muFt7SSGKWCGSZvPlCAqoyQCepPYUM0XTvPvBJO/lJC4JTuc81aM10c4t8hoaDZeXsPmEDkZkNQPoVjvAaJsZ6bzzTTdaYbXTbG+keIQ3wcxgSgsNrYO4duelCLmSAThctlOcg0G7fYxVLoojRLDbgWikAZ5J5rY6PZABmtIxRzUNLGkXkUUtzA80sKTL5UoYAMMgfUdxVBZ3nuxBhp36BV5NUTvplnGlyiXT47eCN44IFjLYLlRjjsKB6qmdXk3ABdwAJ7D/XNM40+e0ctIqxqeMdwPf9aStevPNMrxn8LKFPc88UwnwLNWzoOlpJMkO5WjVsYHcKKO6fYW07XE88Su0pMQB6KvtS54Y1iO70uEYUyLHgg9iBjP0py0bypLf5zlT+Jj34JzQsjVF4WDRAvh4qqWcMsRyEkPJxjv2pm0FItQj82SOMxpja23BII7+/+VBdegZIPMilOQB8h5x70U8NMsemBcn39BSUnwOJtlrxBAkOmTeXhPLO5SOw+lcX8QWcaSMyRAM3zbcngEdPsc/auv8Aiq483RWKNtK8tz270iatY/Hyt5m1AcbCOdpHT880TCm5UimRpK2J2iw+bqatgbo0Jzj7UxYaT5Qp9OlDNNtJLW9mM6ED8K4bIPqabpdNjtLGzu5bm2CXaFwBKMpg4ww7GrZXsdMthjv6AjqY2KlSB61tbcyFcZwKsXgiCAq6SA85B4NV9NZBefMADjHWhSfsbCxVZEiS6t2/w5I4HvSlMpj1G4iaOSQs4/CP0p61aW3jKKZIw55ALBc1T8TWOmWuk6Zc2V0J7u9idrtVO7y33YA46cYoOnyX35C6nHXQsXMUCqoaGZ2bJyoBHX/Ohl1p15KZGW2c5HGB7U2Wl5oEXhuaOd7htYE6CJAjbPKwd3bGc4qpPLbhAHdz5nIBwef3rp5pxl7UDWKLXLEn+FXvINhKx9RWU5xzm1BR/mYkt8uCOayueryXxFfyV/pYLtiu9+NgZbJgM5zt7VK+sST+XmKV9ihQXOdqjoB6D2q2I1MOzKfc14LYIpJeIDp1rYSb7My66I1vpJI1ARFLZwrgE8d6IQ3c5SBYxEFI+XAHJ71Ve3iuFVDKmTgcda8lsYzJ5aKylV6g9ai67LJX0Wb29knlhkbymbOFJxwRVY6hJ5bMFjBDbTgjrUUumhYlDFvz6VSj05ndVWRvmcgDGec4qrZamMOiabda5evJ8JG6xELIxYJ9t2Dzj2rqWm2Flb6fmwtVt8HZIpAMit6Me+ex6Glfw3ssYI7WMHag5Pdj3J+tMkmofw+Fr5U3eWMSxj/iR9x9R1HuPek82SntQ7jwXHcxe8S3JtWBcFyTgKvU5pL1/TNtvLPGQyKA7YGM56H29x65p31dk1PUEe3YSQSjdFKR8vI4NBZdKmfQ9Q3EmQqQOM1ZZaSTA+ny2Knhm9kt7xQDgMMN07H/AM11Swvz8CpQ/JIu1f2JP5/rXJdMiaK6TIIRmwflA5/1inmwu2+C+FOTIpLJx2x0/SrZGTCA16ldiSyWTdk/gb64q3pV8sFoqE4LZyO496UdU1E21ihXLmQEeX3Lev61ZtZZbLSHnmbMirh8+5oG3iwnCdF/WtYlSzukJHmJ+A9RyR1Hp/nS3a35ukkug/lpHKLcROckcnPPcelVPEesbllMJ5EwVfQgEcZ9faqOkz2a6hc28zssqFmUHOCxGevqOetPYMScFP7FM2Rqbj9DLdWr2yQt5sLRyg42SBjn3HUUJk0yK4vWLRK5K9ASP7817E25zPjjZwT3AraZhMsJU/i4/PpWvlwrPit9+DNx5ngy0uiN7eW327IVXA5AfGPzNQz6xsjwAp28EbX4qKaMlpd5JPfJ680Jm1RLG4nhdGaNuVIGftWDdtpo2K28pl6XUrWaICS3gbacgbX4P50QsvEiQ2ywx2lmkcYOSEYn9TS3Dq8K+ZvRvmJcYXv6f+a3g1i3ilkBX5ZMudq9Mjof867bF+Dt8l5GWfxV5FmwWCBkcqcKDz1od/8AVluzA/C24z6k0GTVUE7My7EkIxhT8vFUoL22+LMrYVSNvTkc9auscfgo8kvka08TWzLnybb8zWUty6naeY2yJZBn8TcZrK7Yvg71H8hBdFu8cuv2Gaspo9zIuxnYD124pmEWP6APvW8aAtgIPs2ad20Jpi9DoLxYkMrEp835VLb4N1KSyglM4x9aLXN1H80MeWYggnPSh8lggRXBKueB6mhT74Cw+ypcEb1A5FR6YiiQk9Q5x7c1YeDJA3jPU8VpAvw8oA2tuJP60F8Kw8eXQ2aWgVw1FrgLLbsv+IYoFBLsiBU8YzWk+riJApPzEgAfesyScpGtFqMeTzTXbR7h9MuQDbyNm3fP4WP9P0NMB0r4bT7mCcDdIh6HA6Hv+lC3tbbVbNo5B16N3B9RRTRr+W/t5NMvSDfWi4DHpLH0Df2NdO3yv3BOG3jwcpsrdGmVWVNol2lUBY/n26Uz3V2ujgm4B8xh/JOMCT7jofX/AM0KniMN5qVuPmaBxLhW2RjBGcnv1xT/AG+nWWu6BFBcxh0dAyyqPwt0DLn/AF2o88kVJOXQCKlT29i5otlJqLNeXRB3EDYP6DXvi7U1tI4LCBtsq4aRt20cnCr+WTUSPP4S1GeC8yFUYYDncD02+uexpdu5JrvVIXIcs0wdtmGx3wM+gAFOxw728r/FLgSll2pY123yVrmUPfODtZGuwDh93Q/65rFkEeoNKP6r3ygQf+Tn96083zraKZmIzcGQ5i2cZJOK1ucwWtsrYEizLK47hmbJ/LIH2rQ0yrH+4pqXeSvr/oYZ3K291hiSoCj6AVolxtumX0CoPqq5reMB2lBPG8E1HFYzz3EDxor5V52CnJ2nPJH0rQ3RilboQpybaRPOypCzKT85LD65oONNl1a+jt7WPzJppQkaL3JOAPzooRHJaQrJnZ3wMmp4LqztTHPpl8Iby3IeItGQVbsRwR1rC1uNwyuUV2bOkmp41GT6A95pLaVeS2d3AIbqBzFKhAyrA4I/Sq8mn2sq/wDpKhPoaPNc6lqtwzapqlnNJKxeVnAVnJ7521v/AAa0wG+LjX02PkUpBvyNTiv7eQBJpFuYkmVTgDBznH/zVaTSrbnES4B601x6VFErPDe5yCOWHP26VRl0FwMrdZz2G3ii3fkDVeBcOmRMx2qABxxWUwL4duMcS/8A8j/OsqbK19DCzxxIzuwVVGSSO1E/B2s+GG8QIdXuY/gVjkLnI67eD780Bmnk2nZI2DxjaOaS73TrqC8YW1vI8R5GVGR7UfLulGkwWLbF8oZNS+CgvXB1GzZckh1YnPPGcd6gnvo9i8nI7g9fzpeh06+kuEMtlJ5QOSAMZpkOkxSaVNf3MlrB5bqDE84WVt2eQvcDHPpmgpUvcwsnb9qKqXXzbvOcZ9cGidrbT3KQzhBIgXOR1655FCryzt7Ww+IRmI4xluDnpzU2m+IxaqqFJI1AA5TI646j96mVJE41bsbrKNWiIPGKVvFMiQTwbH2sZsZHpg0WtddsnVyJhlODz746daTvGV2s2pxRxvkZ35pDHFvIaWWaWKxx0XVF8pVz0ojqd+lskN9bybb6Bsw4/r9VPsa5/Z33wNusksnJ6AdTRSyvXe4Fw8p35yuf6adxaZSlvl1/sSy6pxjsj3/oKXjR3Pi34ry2iW7TayzYxC+MEbe5GePqKcfAt2b7SXspj/OtmKgOcvjpkjsOlc61jUmudVtbtdiy7gCzDABHQj3pntb1fD+uxXds4ey1OMOGTue5dj0wc8ZpLVYmlt/9wFwZLVjB4t0Bdes1SLAv7YFocnk+qn29D2J9zXLJJdlyxmVAbeJ2KSIeGPy4z/SevWunXFzPI3nvJ84+ZZF/CB2PuKRfE1u+qQahqUCRosjxpKQzAtjg5Xueh9cfei6LVSUHhn0C1OmTmssexctwyXVjCVbZtDnc+4E/6FWdTjAsZpc5xIgye/zDP61Dbhf4sGxGFCgBo+FyO9S+JJlj0tYQw8yRhhR7GvQ4o7cCbMbNK87S/wAfwFXmEYuD6jgVX8NavJbTXsbASZidMk9MnqPtVW8mdbWRuCxGSPfHSqWgMDFPJ1Kpj65NEajP2sHbh7kMMsmxYEH4iScflUaW6w3TAofmO5f71DJLmWNsNhOmBnmicyPNGnlp/MTlQTjIPWqajF6mN14LYMuyavyB9V2K6lDjBGR07UPWUqMBuD2zRy7gvWIR7fzEHpg5qulq6keZZyYUddvA5rEXRrVyRQFGikV9ysASuB34r1Y2JxvJwcU0eGfC58U31xDDIYJbe2knJdThtoyF+9C7nT7i1dWe2kjTbncVOMUJ5FdB1jdWD1SQDh3A7YY1lWWZNx/mKPvWVayKQZDH/wBrH1NTxJvPAAI5r3yY26g/Y4qZY0UD+WMH2zTbE4lZ2ZW5Iqtc2NtehTcWqzMv4dw6UQMFuGyMIx7KT/avRGM8bj9aqWsE31tCumMPmVQMeXjg59aEWfh9bl8RzvAT/hPQfSjOvN5dtHGDyzZx7Cq9hK9uomx8veg5ZUuBnBBN8mlx4TuIkMwuIbg7922ZMcYx1HfpSNqDs94IgHQw/KwZ93Psa6ZeXzXEKwxk75TtH3/8VzbWC51u6B2hlkKk/TgVXSqU7bJ1jjjqKMhwvzuc/wBqlbU/J/CxJNU1C/8AEnJz/Sg/zreM/Pi3gZWPG8/M359q0lhk3cmZjypLhFi5vZjbq0+0PvBRepHuaZ9I1W0MCW+rTNJpN5ICWxt8iXGAw9VP9Q+9L9tp5TMgAlue27kJ7+5rW2niW0eyuuVY43E/hPqBU6nDaTa6O02blpPs65beD53jSC51yV7JkJKooBbPTafTA61R8bI1vLp+i2PmhHYOVhAyOwOT1561R8LeJF0m1NjcO0tmoJtXB3NGwGdnup/Sifhezl8Qau3iG/jUgH/d0ZSrdufoO3qea85kxywzcpu0uvs3ISWSKpUwB4o8IvplsNUsAzRBcXKD+n/9g9j39Dz0PCZfB7vVU6bYVDH/ACr6CuhDbp/MVJFCn5APXtXHPFehppeovcW2VsrptykLwhx+H2Hp9/Stf9P13qpYcnfgytbpPTbzQ/cBajM/wT7xyec+5rbTG+E0d58fjkUY9cVQ1CdpIQrEZzjirtzui0y0hVgnG9jj1rXh5bM6fhIORNY/LPDLvlzk+Y+Mfar0GoRBZisjNOF3AnoR6ilG2t1kcEI0h7bzx+VGUto7eFjNIPPlXbgnG0emKbhJ7XSE5R9ytjDH4oss/NayJzk4Oeani8R6RKcTRSp6ZXj86Vp0UMz/APDboRzio3C7cA8A15rJj2ycWejhl3RUkNupNZzxL8FrRtN4zu2ngemV5596ow2CRuGm12C5AGAuWx+tLzllkQpjBUgjsOc1E/8AMcDcBzk80L012F9Z1SHBdMs5BuC27+4xWUobtvH8wfQ9ayiU/kHuXwPYIPG4/birMdlJL8ywuc9ypx+tQtqkNlMLdCqzED8I3MPc9wKZdB0e51h/PZ2S0U/NJjlvYH+9FbRSMbVglNNuE/4YH1cCvWsLkDIh3e4Ib9qu634i0W31M6Vp4Ek0JAmlRidp/wAPufX0qut4TwpBqiluVoJ6a8itrG46mIJQQ4QcFcdaljt3WzKgZ46Y4plvrS5a3Z2aJlAzsk5U/TPH5UOihikgMttlGT8cBOce6nuPalsst3A3hio+QFpgLy3Nyw2m2jO0EZwef7CueXUvmTGVs7yxznvXU7hzY2t1PBCJXdMlB3ODiuWy3jJmNo0JHQsuTWho2vTZm61S9VWepbRzJvWQKvfPapVuUtx5cGWPdm5J/wAqrRzq7jzW4/aiVstlIFAdVf06mtSFS/Hgy8lr8uTyGXYNzFwD2DHmi8NpAYcTxK8kuDtIztHaodOltLfUFaZFlKfgVjhQ3qfai1ykENyJXlVnmG9iCAuT2GOgq26p+nRTbcfUA1jDBa3k9g8UksciqVLZwpBzkftXR/DPiEIsOkXs4jc4jtJ3b8XpG3v6H7UnhkMe9WU7fQ5oZdI0KwXFwd8jzqMN2FK6jQ48kXB9vm/gZwaycGpfH/J1a6hmt5D5sjMQeVI4U1Tvra11awlsrhikUv4mHOxuzD7/AOuao6D4kN7ONJ1ST/eE+W2uHOBMOyMf8WOh7/Wrt4u1iAMYPIP7GvKzxTwZNsuGj0cMkM0Ny5TOR3VjDBeXVldu8V3AxQAr8px3H1rJLhZLveSwiRFQAdScdKJeM0I1m3vP6pY9je5Xofy/aq+maZJdyAICB0Ln9hXqNNl9XGpPj5PO6jG8c3FcliyhuLhT/MMCf4Y+Cf8AuPP5V7e6BEYd0LSpIOSSxOa6BoXgQ3NsJJppFzwMYH71R1Tw81razyxzLKkHDHo3Jx06H86YWo083s3cgHgzwW7b/Ak21pPZDLSvNEw4GM4NSuycnGPXIIo9o9q0nnB1GFwo4znPNXpLJSuABj2JFZuqpZWkaGl3SxpvyJpl3gYywGe1es6r82QT3GaZZdGhZjIwcPjgqaGy6TlsQzOB3BTI/Ol00w7TBXm7udw++Kyif8HP/vpn/p/81lSRyFUto7dXZSzOowGdixwOgyapwarqVvqqxwahcRRyHBRXwvSsrKil6YZ/mi7pVvG9wkhX5jyfejzfiIHH0rKyh4ug0jRpn2lM8UOurqSzWS4hwskaMyn3ArKyomiYPgr293cPZJM8rM0kZkYHkZx+1Lur6ZaSBrgwgO0IlOOBuJGen1rKymcaqfAlNtw5Al1Z29siskKtn/ESapGdlyIwsY/5Bj9aysrUaSjaM1O5UyLz5FPBrdJpZsK8rY9M1lZQLdhqQRtI/hyZY2YMPU1HfX9xcXcCyPkBgayso0+KSAx5uxhvZDibOD0H6Uc8P6veaj4YW4uZPMmjm8jf3dccZ9T71lZWf+qJNJ/Y9+nvmvoXfGBJmtgeQHNPPhjQbGfQ4GdH3yxBt4cgqeelZWUluccCp+R7FFS1ElJXwa315eaLNbra3kxV22kSNu4r03c0mh6jub/1VXcP+8VlZWhJJ4oyfdiS4yyiuqAlrI0Gowspz5jBWB6EGj7KNhbvmsrKpqf7X9HafuS+yoWLzuhxhf1+tYwHPAA9BWVlJjTM8qNjkoCfpWVlZUkH/9k=", "atharvaveda": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCADEAMQDASIAAhEBAxEB/8QAGwAAAgMBAQEAAAAAAAAAAAAABQYAAwQCBwH/xAA8EAACAQMDAgUCBAUCBQQDAAABAgMABBEFEiExQQYTIlFhFHGBkaGxIzJCwdEV4SQzUmLwB1Ny8RYlQ//EABkBAAMBAQEAAAAAAAAAAAAAAAIDBAEABf/EACwRAAICAgICAQQBAgcAAAAAAAABAhEDIRIxIkFRBBMyYXEUgTNCkaGxwfD/2gAMAwEAAhEDEQA/AMN9pOpb9RvZ4DDb2rJCRnC5x2zx0waD316928sMoTYkRGZH2HjHPH7fNO0F0txbma+dTDMhBKpiJmUYViDwSPnHSlrW9Cumvr6W1UutpH5hlnmRfSf5Tgc8/pXh4M05amv7oBpC1Jf6fY2Hki2kW7DiTeCTxjtnj4zzWVUsMIPKe5uWU5DS8AkZBHyKIyS/6VqMMkqx3RIAeRDuQAjBCduM1ql0yytdVtdRg+pkjYltiqGYEfieo7H5p7euuzUzFoRtHjWD6mKRpjmVCuAwzjG4jqMk5Haj2kadHLeJJd3gtNOadgoDGXg9NoP9IwOa7sZdK1+4NwIbcNAGkd1h8pjkdwO3bj4ogJXummtxi1gwF8sqpMagDBDNj1Z96VkTaa6CT+BS1SOD6uTyS0OxjtfpGR0zt7Z70TTUzepCIriBpFjESqE27FXOCx/E8mqXdJjK7Ww+okdTFK3EWM4Jb4HFFPDeivqUd2XCOjKEZiMkKD1U+9a2ox2bZj0yO71CBzY26tLGjmW4m2iLaDyRnrirrbw/DFZ3ixTvc3Cxb1yrbnwRygHAGM9c8Uc12KxjtrbQ4nYsGWbIQBYwOQpJPJLD7119SdSmDWu6Jbhtm0qQ0aLwR8cfvQNycqXQXoX9K066vTKdPgDzxQhy4aQOSf5gAM7j29qZ9I8FLfzG2uLyOLVZYcwWcDYMR65lz0AXnHJ5oj4a+lsNQmi0kTi5WNijNkRrznyyR057/NE9Tns5ZIdMtUaTUrqbzzKG8soe7tIeeMcDvgUGPPUnGrO9C34i0bR47aM6Tqc0gSQw3LPghduAWCj1bTkkVmtfCwkRorLUYrqRTnYsZBZT0Ye+emOtNWjadDcajqsjl7bho5IcgiUdNwJ798VxHAlnIkkFx5cKDsvrKjkcjoaKf1EmnOPRqBGteEJrPT7YWN5HczyKoKldm1yf5Qc4OMUuzR6nolrI1zDMhbALE7ldvima3eO61JZVtprkopkjVfT6wMnIz0HUmtd7F9TZedHtRoId0pHA3PwNpPUUr+qkpVJaCWzzS736sTeTbC8a4JXqzds1TFMLu5tbNm2lTljjgfemnUIYYrCHfAqWwc5ljQCRxk85781gm8MTxJJdWKvdcFT6fWeM9B9+1WY8qaXo1UD7XVbnTL17yJl/gAhSy5U9uh6jmm3T9S0XVjYRzboLYQhZ1jB3FiCMHBBYbsGkR3a80v6ZeJCfRx1rLdXraasDW8rxzxgYZeNp+DTJY1Np+0DJUMmry3E1i30qOZYs5nViXaLhQp7ADA++fisGs3enp4XttPNpFbXIk8ySfcWkmyMer2Ge1fbDxC89va/Uyta29ocMUcr5zZzgtnI6A8A0H1jXYdQ1q9CAFGUesDAP/b+tKxKal5C6BYiW1KGE4EjH1jsDxxVlve+XNEsCDET5PfpVdjOq28sMsQKAlgemDxVdmkqXLsmDsywB71TIbD4Zd9ZaQ5iebyWQkYC5zyealYr5k+qZzaq7SetjnHJqUQIQj8UeIILeNGupZbVOq8MpB6jkfNXab4nupTcW8NnHJ54bfJJkOcjBy2f0oVBdyx2jQn1xknaQccmt+iaW8l4Y4rhRcFSz+oGONe5Zu/4UueOLWlsW6Ctl4rjtfDq6LNAoMEryo7RrlSwA2MT1GecUV8Ia1Z2DXb6rqsduzN5qK6M/nHBXAxwOD3+KWLiNBFPKix3Jicu5LcE9jtrFCIrmylLzbWUHI7n2xQOqp/wclR6YZNJS4kk06eFHkJ8xCQrOeuCDj9hW+CSC7jjEkcUNwdse5DlSCSM498HBz8V4yYPM9PnOzrjGTnqfmtFobuIDyriVWUdVYj9qB/Tv1I6j1S+8P3ZW5Nlse3Lqw3AJIQT/AChenzjtWzwvayRtFbfWJC80hJllyFftjB5B68134RmjXR7SW/kNw5VWwWO+QnOAOvA4znsTRrRvDa6jea2bqdxdxR/wN20jy85yO/B/Q1LCc5yeNmqgbrOkxiP6aVo2kckb1HrB5BL5GQeetb9H0mK4F1PcMWso4/LdQ+1pBxkA9ewzjmsmpi5XTYbgodu4xElsnOMY55xxWmzjuYoI7eEStDOvlzbAByexP5VZj48bs3pA2zWc3N1aWUgtIpfUkmRjOcBftgYp2soIotj3NlbrM0QhFxvyQRyeOwOaE6VoEljEZbqFl3EeVuUsQ3c8UXvzbxPHNbMIZVGzyx6o8HufkmpZY4RlUDl1s71b6dolnt5SDMm6RR39xSrdXM0r/wAAC4LDAB4K/GO5qajqV+07TyDy0JIAK9eewoNEZrvUUkmZYY0Y4eRsKoxxkjkU37UuFIDlbL0jjWyN2Lx4bjeyhBjMY92PyM9K0RJLMsN9NKlyLg7pY2lA8xegQDrnjpQKeOI6k8NurGJFXepPL453fbmj1nfRXGr20dnvgt4WV5BgdTjcSMc9Kmnjlar2NTJqFi11pd5KbRoUggXy1UkAbW4XB78/rWmwlgjt4x5kDrLEjlVByDznoeDjHSvvinUUeeC2ySpD5I9IfHKnH6/hQXw3cTXa6fHaW8bSrhWlIwSvqHP2wKc8PhVf7nNgvxPoR0W4tbiJiqzlk3uuORzu+Oo/GkvVZommZXyzKMYHfPevdNfiS9s7G2uYvOTEsQY/y5ZMgj5yoNeKarotzqV9NJaDfPbBcwqCWkznp7njpTsMmo+QVixeo6squ5KONy57D2rXZXbTaW9oQgijkLo4UbuexNW3Mcd1AgIOR/Nx04qmK4RE+mt4lhhGW92cjuTVWmgJJrSKVkaS8MG8lcncM+w7/nXC3k1pcTEN6CwAwOhxXL3Km8AVzhVw56Dk/vVkkQWZ43XILg/rXSCg9F03lTybnZ8gAen7VKzLbvJliQST13VKwKiDQJkbAuFwehV+B8n3FcGz1GxYmJmkjddrZBAPx9q1pr6sMSQWhGc7gpU/bg1eusxnCvboEzgsjnJz8GsvIu0mJoGxw3D2TOglebdyuM4Pt16VXK09tAjSKh3EjAPOaOx6paRTZFvJI3TcrADafj3quLULO4m8qW1SB3J6qCB7cUVvujkv2CU1GNVX+Ft45yK12t7bMqg8Y7mi8VlZ6kAsdvCSRyFcKa3R+EjLcLbS26RNwF5wxzwPg/vS3kjdPTCUX6DOleImuFs7OJUmiiAyQxgkUAcAE5BJpjH/AKl6dpQa1n0+4W5QlN7KFYr1BxweaFt4d0fQLNZbbU9QineMFiYB5b89Ae3t79aVtRtru6kF1sNwsKhWcZO0Z4BBztA/KoYxhll+v9GE04s9UsfF/hq4sY5MhLpJsxLMucFhzuzkY79aJWwkjd5JZFWLdvMpGATyOM4zz+1eM2qqIU3x/wARTlWHUf5oy93JcWsYllcLGu3bk4+/3+aP+lUdRejNPs9U1DWpfKknmvIorVVWWVzjbkcYHsefzpeuPGSzpGNGR1mQ7mcqHZ/ccZAH2pNu9bgsPDkyBhJLM6qQWI2qBu7ckGg1lqOoahFKLO2lnSMggRwnYP7E/nVmHGorezVD2erT+MtQig33Fq88RO599v5u0AcjHz+2aGS3+ja5aXFxpVtc2V4gDyRzDMZU8bl68Z/Kkew1DUrm5ZRpczlGC5jQxshx0JX8e1MPhzxdNaaiLC6YGxu5PLkS4Xa2COucdQe/cdc0yfQahZxEPIiMQ8vzGYlnXvTDo9rGsXmKWZRg7iMEE9RihQ1azN15ElnI0kbDawbAAB7Ufvbi3j0yOe3WSFJl6MMZ9/19qj4yc00KSoXNfug2osyncYVJU5xg8D+9bvB4ktigWQoVhUrtXvgggj880t6nAzWjygttLhTlcjJ5xn8KadHlDzzyRoVbAJIyck+/54p7Xo30HtfmuIp7RJWXZvEjoxwUDDBbA4A5HI6V5/4fuI7TX753JDNCJI3AJK4fOR8gGjOsXclxPO8jlyi8MSQRgcY/alXTvpx4otIXZniEZQleeSmf3qdYvFxk+zOxW1lJrLxBdqQREJnGduAPke/XtQ6CJ1vishBHI44GCM07eJbZJ9GcmEyXEV9LmZB6CCANvuOQDzSdayB7GR2GZIcIo75JwKohJtdB9g0hRft7O6gD35ojdqxV1UMxkc4x024zn9RWOWB4dQG4+sAkH5ANbr/NpZR7WKtN5Ue0np0J/SmvdHLR9tpSYtywhyTlvUBg9/8AP41Kj2MckhbcY8ngdOPepQUjbYKW03Ejge9ci2dJuEOM9azX101xeyTRlkU8KM9hXC3NymCJT+9O4sXaC8VrgeY+OuMHvWcCYSYGfQeDWVdUu0PVT25FaI9QuHHMSH56UPGSNtMud5UAJwxHuKutdRu4kJjLKDwdrkVqt4ZLu3bft9PYLWzStNXMoc8A9xQ38hUWW3iLV44Uja+uQi/0GQsCffBpo07x1qMdusckdrPt/lM1sufn1DBpd1GyW3hDxHIAJ+1UWd3c28geJyjHjIoHjjJXRttDZcahcaxNKRZQ2ocEN5UARc49+tc6boep6lfR2kUmFc8tkEDjvWG71u8e4dFfCK57gbvue9Ovhx7iHw1ezkj6mRSFYjayqcCthGVr4BkZls9IsbuK3jjS7uIiFkcjPAPYfiaarW9hsrRo1RI+SQgHH4UD0G2gNq9xcFZLhyRkkKFA+f1oza22myWxbzmbnqsZIqjnSqIUcV7kUaXe29lqMsyYBbBXjuB1+9aLnUtMaVJb7T7a4iVPJGYxuxnON3b3+K0Q2enqMK7OPiI1cml2V2kkKsswcEFCMED7UDlJjftxXTA2qeHbK4sU13RRizVQske7cYyPf3+9BNRv477SY3jOBb7Y3Xcep70f8NTyaXql3o8weWykyFyRtwT0P4Vh8QW9jp/maUiwwpHLvAaUDdz155/Imp8njTQmUfQK1TRbmz8KpOziWGZ12bW/q56itdrDPZaP/qEnoWc71z7AD/IolqN1YS+Ho1DwRSpIr+lg4B6cHnjkn+1A9Olh/wDxoQmDzEPZSQR84/v8UqE21s5qog6S9W6DzyPIJDlWOBjbnHHzQ6CNLm607y0IMKyySFR8tyf0rXeToGx5RjCnr0Jx2xWTSo4pPEcELyeUTGSOM7jxTJeSFR6YUvYja+GdQicXJgllll/hlWjYrgLnFec2cOLiRWG0NKODznAJ/c09R3kv091YXkk30zByFT1KHLEcew65pLkYQXzNwP8AiVXOOORj+9dj1aDifNWgIv432CPcVyqjgZqnU7eS+u4QroBCSSpb1du3fii+opunt9+AEwWI+KAXeoRzSeiEFMnr1P5dqZv0bNtaQagkLQruPqAwcqKlZrUQXUPmCNhzjBFSssXzfwKSDJz2NfSgB5P6VjW6mXo/6Vuj3Sw7mOT/ALVU00anZUUAOOmeRWuKFNm4sMgdM1EhbzFPvxWuK3L5GCD3+aFyNSL9Nu54owEcALx06imm3U7FkgldA4BOMYP50tWaCO8RcgZXAp805Vlso1VmBjXGMHrSZDIgHUp3mYWwbftALHuT2HFcW9usRBIYtu4AqvUJ1j1CVkwd0h9Q6YzXdtdoHDNJjB4BrdpaMb2XW9tPJqOPUpLZxg5UZr0OKM2dm31AEaGJfSeB3P4daT7C8ge+Es38RWwpA7j3+1HPEmoLqlhFaWLbxHhXdegHtnv1rYt+zqs2aCsl0ZJo7ZZoQ2Q0rYiQe5Hc+wplsH02Nm//AGn8Vjy3k5APsM9q8q1/UZ7WZNKWWQQx9I4hks+OT9h0oFBd6hauJ4zd7D08z468Uu2lorpN7PYdF8SHVrq8jvWubFLeTZGzD/mDJ+OOnz1o0kUMsu61uoJ5Af5ZHKs32PSvLdf+vtdGsJ0kZzOmSFyTS/p897A5d1vwy4cFBvA+3vWQm5LYzNGKl4aPXrS9S31meGVfLmViVEnUUL8V6O2oT2926vJ5iKDH5m3tjI4+KHRXFxqEdhqkjrJcIxWQ5xvAHH5gU8aze6be6LbJC2548LuYfyMOo+aJPxolyJ22hHv9IsbOzt1iT1FiWZnPqH7cfFb9OktpdFtbVFIkLKoZSFzkfme1DNRmlmUhvSsBzszxzms9xd2f+hIFWWOaFlCkNlT7/tSld0Kl+AZvbO1tbZkkYpcGRSScnYPx/sKSppPJ1/6iNsNblcOrf0nIbA/EUQm1VprdLSNpJMpmYmTrhsgD7UIt4i15MZUYbIDKVx1UEf2omqAgtDHp6KuliX65ImkmYMrKJWYZxtCdz9zikrWoWivlt3LCVpXUqw2spGCpI9+BTPZx39jZ219BZyBHfak5iPU+x6ZoDqclpJrayX00gYnPmBcnk9T+VJx3HI03Zl7ZNWkP+mFlc+Y6+rjGKWfrYYLV4o0Jl3EBiKarzD6VtADAL3HI/wB6TmtmkvUQDYGlUFiOBn/6/WrIpVs2e+whbTwiEbpWUnng1K4aWCzYwxRCdV/rIzk1KwTyFijFiu+2fHUf4oRRfTD6G+R/aqJ7QyPYQaHZEGHUYNEreBTIu0E7Rz2zxWNQGaIHkEjIP2otCqiP1AZFTsaCoAW1NT2U/pXovhy6hiu7aeeQLFvViCM5XPNefW5UXRyMHnAx1p001RPp0QVeY0w2R0xWS6NgBNRjSK5lUkNhyCV5HXIoReF1vsISqlAcUd1EwySy7Wzufgj8KB6oxGolQvJQA/rRxBZdpFzcT6nFHG7KAcEj2z0p21KxOmavdW6ISZEWZcf0jCkj9DSv4HQHXLZ5EHBz8vz0x7dfyp6edbjxTKZ+sqEAE8YBPFdJWwoSpMyw6fb6uGdQ0LH+aXjk/Of7VQ+gWkM62ySNd3DeptgzsX3NYDLf2+pNY28TyOz4RV7/AOK1z+H54LWVm1X6a9bDyNG3UZwB9qnUZNl/3IRihzvtMtLvRbeLYZ/JGNgGSeP9qDab4ZsZWFzp97uiY5CbsFfiljRm1O81EW8uri2SNhloDguPuegNGbzSNR0q5mvNOIuLdjmVY2yUP/Viu4Sq6CWXG3VhK5hxcLbQoEaPczAjOSAevv1q2fTzbeFLe8QA+e7SsgP/AHcD8MA/Zq+eHXae0vdQugVCx7cnt8/pR7DyeD1DRqEKY2HGBwOOeKJLSbJssrtIRoHS7jnWRwsr/wAq7eM/FDdYWK1tQiyjbn/l4JLHufar5ZUt7hyoKYP8pOGocLe+1GWZ1tZpVQZchSQp9s9M1qVPl6I3Lwo5tYGkt5JVWQbfSzbfSOPeteoG2sryJfNaXbYtGWYc7sEY+2cfgautDdaPpBUsEa7ViOMhuM4574pau5njmV5WLMHRQfYY60L8mbDqz1yz1KYeGLPypTBakKrJLgpuDZwB3UcY79ua8v1/SXk8U3MSSRTkPkur7k684I6960abf6g12Cr5EieWpfogz1z2+4off6zcx6eqQEEb3Vm2jerbj37jjPxk0nDjnGTlOV31+kA23aiXvC7Q7FJYu5DkDvxmgl6Ymm8iS52yK4IGfbtjpVkWsSadeSxE+YsqnoejAdaDX0LSzkxxsVyASecH/FVRu9i5Qd2bXsY3cnzGz39eKlD30zeQSXJx1BqUz+4rXyBsZovpann24oUQRR/TVBt3wPVgE/lTZdFK7NjLiIMcjGKL2wZxFkYIHXpnisjtvhsosYwcn5rTdOYrZgoLOuAF/GkMYYt3mapGpXgcYp10w7XRuGClT14xSVaNJ9cWdNqhc9+uacrGSJbCNFkAZ05+aGXRsQLqlzHDFPnKyK2P1zQi7hnn1FLoBWj2qCS3JPP+as1ZnF/coIgys3GT1Fc6eZriVIDZlhkAEN0rUY9uhw8H6SVBumRgQoyMAr8DPY0atVt7nxHukuCVtzuKoP5mPb7D+9ELHRJbKEQhhG0xVBE2eM9wehzil3Q3eHWHikUrKbh43B9sAj9j+VdGVsKUWkGdXYWavNFarLczkopBOQfakaDw/qupahMZjLJPnLKGIXHYfavULq1SORJGG5VUkY6AkVg1Oxg+jaZeJ4x5hyep7flRtaOjKmKA8HTxo5jtow6jDeXMSV+1afD0ep6Vqzu7PLYswBYknDf45orpU7TXcdtITw5DEHqMcGmy2tbeNZIEVTGVHp+c1iWwpTtFTxR2ml3K+WqQyp6kycAd8Hr/AIoroQiu/Cr2zGOVMFoyWIDcdM9f/us2rPDb6I+47HMbAEnrih/hCcXUaQLIsKlw5BIGBt6A/c/pQzMjsRfEZaK4dVthDgjkjoR8jj8Rx9qp0iLX7KU3GlsZXxiSOKUcgjqQeuKYPF2nHS57iOXzIXV/MxgupU8Z9gD+HNK8Mt0JuJUJA3cKY0J64I79OhoPRPPT0FdSkP08ZuPIecx7lSNtwiB65B5BzSVcLLIq3BwA7hFGR26Gjl1Nc3jF5ULFsuWVMYJJzg+1BbuNXOyMLuCs+CccUuKUXoZjXiNelldJ0W1v5YrYXkhP0slxJ5gVM8/wx3zkc8Y7d6UNSkIa4i52tK2NowAxOcY7daL6JDcqdPu5bGa5t1kYAqjMoHJxkdO/FD9WgDa3LBAgRTKJATk4GAT1oMcWpu3f/Rye2BNQXOrQoAOGIBB46Gvt5G0WngSPltoU7Tjcf8VTrE7xap50O0lTlQBxmuwWn0lJWMkrbhuI/q+arWkgZKwcZJ2VAzuMDAwe1StkmpWkZCmJ+nYYqUexFv4AbkYo7pql7dznHoH40VXQjKN0dtHs67ggrWNAvZE/4eFVUjHC4rXNMpUGDFf/AIiEAnjBOOe1X3LM8RCysH99p4otb+D9ZmdHitN4QYOPtVVx4a1QE+asSHPdulLtG8WBrKVlleSWYsAMbdtG4LiHZGDKwO3PCnFDLjS7u0OxE83vmPkVrS1visY+lnBOFG5SMk9BQTZi0ZdSV5tQLpclUflfRjaPxpq8PeEtXlhW8kLx2xHpeVcbueqjv9+nzRbS9I0fRJbf/UhHeas/Kqx3RQZ6ZHRm/QfNY7nxZfx/Um4uXbzm2Dcf5eew7fhRqDaJZfUpOojRea7Hb6XLBZSzSfTkZlY59YX+gdq80i1d2163uAskfmyMnJ5wOpq2DXT9K0LbmDSFQVGDx/Vjsck/lS+94z3ssnqGwNjZjj3P50ajxRQpcqs9vW/FyY4wQQo9WB0HarNSZJtOcgBiVJC55IpV8PXjSwKxkZlijBYsMFjtHJ+c0YuLsQ2okz29A985oJMaogzw7Go1Lkkt/SCeCc4x+9OayrbXaj+lkAk+f96SdDuI7e+aPJBLZVj70fv77ahm2kkKFYDrnPWh5bC4mDx9rS21vDbltqSupL5xsUnr8+1XeBmmujqdqImlurXLKoIUvH0wO3cUg+Or5rvVWtSxMQQAOD0JbB+4P6daJ+H/ABBNpumCSSTDzIYzxw+AQC3wBRPcQG0nTPTbDxQ8kkNjfRloNhjeOQZ3Y65B61p1Dwd4X12B2sbm40mVxg7OUORj+U/2NKemNPqMcV/ON0siiNn4JJHDNn5wP1rvxJrb6daAQyskjcIQcEe/9h+NTttzUYivGEJTkKfiG0ttB1ifTU1FL9kULIUUjy8jIU5PsaWjcR2+pytPHHcDy2X1AgD2IwR9q9I0mz0nW9FeO4jT68sZGnON0h59JJ7c9e1ed6rBu1SWGK0ZMbl2jnaVxn8gDTH4ujvp8inEK22oiTwbb20FzKGWfmJZcLnBzkcY5PB564rBFcIzXd302kxqB36A/Hb9a2pHqdh4bYNa/wDDSqyLIrjMndSEBzx6huxS8+610e1tSdkk0mWHcA/7ZoIR+BnyYNWCkA4KlUKt8HrWuFpYvDtt9PCryCMA8e5JzWS7hNxfxKo/54AKk/cZ/QGi6eXBC8KEsqgIpDcD04Ap7dJAv9ioLiDGbqN3kOSSCKlFJPDLzSs6zrtzgbRu/wDOc1K3nD5E8o/IUsdckLCKZpCoH/xP50S1eOS1tTPpt1OWCh3jLnkfHsaXLZCIo0YENgjnrRK0vZHYRg+tRtwMkmlPvQ5MzjUNXkRXMU4T/qLnBrmW81FwB5Dt35LGtEetanAVWWaRNvQMnb7EVok8R6iwyLxtvsBtpl/o20BfMvHfMsbhVHGAaafC+qXVu08xldkjAUbmJwx4GM8cDNL19qF/KxE00oJ7HIzRSI/RaBBGT/EdvNfPXNEoqT2TZ58Y69lmq3kjSm4J5DBsZ6c8isOq3LzXUMYYseXPPXiur1/MgmL/ANHpX5HesiYku43POYxVB50P2EA8enqPNiAcxeap7ZbnJ9z8UBeJleQld3mRlhk4A4/8/GjEk7X1lGrhd6AgEe1D549tzEp2YZcZfoPml+mehGfnGK6GXw5qZFuYU4DRhyT1ORyM/hTM7G70c7sq6DaT2xnI/vXn2mW1zaWVjeERx28heNGEgJLKc8gc9j1pum8Q28ehREYUqgGzPqY49vnH5VNNX+J6MJJOpF1nMsd4qsQW/oGeTjr+grXc30kH1t2egUFFJwCAuR+P9qA6BHPc6gby7AHmDCD/ANv2H51v10Cae10/z4baSQ8ySn0oo5P7fvS7UdGt83foRtQmNw9xLsQ4ZVyrcjjqB7H96O6bIYpntHi86KeOMqepRgPSR79wR3FABEGeKR1gHmSPI7RnOMfuD1pm8NxXGY7h0GwNmLcOQSeAPt1qnSjZHlk3l4o9I0pfo9N25DLEm32z3Jx8mvPPE2qtda7BHn0Bju54yP8Af9hTjq16NP0k7T6sdfc9v8/hXl0tz9Xax3J4ZmYjPtk0r6aNtzYn6ydJY0MNjq7abfW7AErJJg89uh/etWug3CprMM80bSKbe4ES7iXxjOP+5f1BpYjl339ouc4jz+tHtJlF6t5pskvlLcLlZO8bqcq34VTkjasiw5HjkjbqLQ3OnWWyWa4s7YZdjCI184gExlh/NgY6kfFKjwrdal5011GTGGLAerb88VufVLqPSJ9Di1BkS23mOKVf5mzht3zwTuPTpnmg+mWGoT3DpbWu6cLtlaOQMNp9xn79KmgkkepJv0W6XAlxdSXXWGIsinpycY/8+a5tZWd9QjZVHlyIo3t1PPBNESqI8dl6IDGRmMwtnry3PHNDXjt4HdEtmd523h8sFYjsAfmi5WY5Xo+Lq9tbloxC5wxz5MxC/tUqNpKW8jRyuZJM5Yp0yecVK24iuK+DGtwLiVRArBAwAB5LE+9Meg2NwL6NWm+gMpIMkq4xgE5+Rn2oqfo9P1yee3CadtjV7iHepSYZ9W0jBQ89MGgd5qM1zbj6fzhaKzMgkmPpJPboR9qS25LxDi60jbrGtxon0908V5PbNziIkA9xuJ5HzisS68oy8FlZhDzh4VLVzp2ly36zzNp0j28Q3zSqhAXPQknsa0QS6LFbrKNKebJIw7kHjvgdvmijod77Kzr97eTpFK0SRKd2FjGAAOcZrNqUrfTISf5lBz89f70RuLuzvdLZbDTUsyrjfIHLEj259+PyobMPOtVHBIXFU41qzz/qZ3Ovgour0fTkkZBX1fb3r5px82KGQ/8ARtOKxXLn6MDgmM459qmi6isMbwMn8vIPtzTLExj42gplURRCrNgnOepP9hWaaR3njLQhWVgQW6VxHNczznycIpPU1pnSf6ciSZXJ427c5+KGrDUuMkzBwiSIskQFtPuQJnnPf47cU2aHo4uf49y+GzlEPQZ/86dqERWvE12ZA+9lWVYU53EcZ6/1ftR5dQ/0+yPmgGHGVkI5B/6SPepMkm1xietKCUuUukELu7t9KhLSMoUHnH7UmapqMt9JJeSyCIom2IY49XY59wD96pv79tXnaeYYtYuiD+s9hVMcrSPDbSSqGkfzZlmTAXptGPtn7/FHDF9tb7FQyvLPXSO/K3TxQKI29CrmLoVHJ/Xj5r03w3aLHagOVBjXJ/8AkRk/l0pG8P2pm1KW8kjUeokBehbPHPyeae57iKy0gyRuM7eR3J7fmaXnk3UEZjrnLI+hb8SX8j3wtQzFQw3A9skZ/Tj8aW4cGwMf/tyMv61riuTeSSzPy3mlcnqcHr+eaxWJJ+rX2mbr96rhHgqPMySc5OTPsLD/AFRiOPKjUcfbNb9FmYXpzz6W598g0ID7GuH7s20ft/aiehDLNL03PtH2HemehMkENT0qDUbmDV5JQIPLxMgGN7qPf5GP1oQ815LJJ9KRCkZ9AQ7AD7j7DvTDpirfC5013EYuhgcZCsOQQPnoR818g0bTri1DyRzyeUxBDJsJI/pI6cipMj4vZ6WDKnDfo36ZP/qekomoKs8mMltu3f8APwftQefS49DnkvxPJJESSi9QnXsTycd6vnuBa6uN5jHlRgrHFJwi9MYHGetaLyaOVRg7o5BlcjHPv/vU24PXTMb4vQutaQyu0r3KZkJapW1JlQFFWBkUkL5jEsB+A/H8alM+7+juw7rdrZ3/AIa36dpx83zfWBul2Z6deex6muvC9rpejMrXNst7cY3q7jIDdsDjaw7g5HGQffueM2BeK4nVCpAkjWTa34HvWcvKrs8kZCDGGCEFlIyGI+3ekc6VDg1rOpXWo6bJEbZCgANusAYmPHTC4xSnaaddXPkiQIpDbgQ+GDEcAjv37Z5p4stN1Ga2ha3tZmjPKM7NtA+x7Uzabp+rSRiTzdKtd4BPmYDL+HUVsZJLRZDAmrZ5HqelSaJbrFLG8bSgSkMu3vjOPbigiuMsucHnA96YfFupS6n4iuhLOJwF8hJRwDjOCPgn96WFfEu1h279jXqQvgrPCzU8rcejBcKHEi44YcfcUMs3KzSt9qL3C9QDkA8UHiV1vnaNgADyPetHw9oOWM4wSF3MeAOtNmhW8atvucF+3sB7D5+aUrQLE4LFkk68jAI+K3y6wkcJIbBHAweT8CpMkpS8YlOLFGPnMI3Wox2Ut5D5q+UylFRFwQOoA+etAmv49St0gluWhdPSS+WU++OwPSvkN3NdPNb3ZWFbgAquMtkcDjqOp+ay+T9UoEoW1tFPCD+Zvt/mmY8dfyHlzaTe4s0bIUMWZBOqH0wwMSc56kjjHzxXQYk3MrSwzSxR7WEnVmbjA/Dis8t2IojDYxCJehIHJ/Gt+jaeZ3ittyOYz58oZSGDf0j560UtK2DhlfSpL/kbPD0Y063hSWElEGWI98Y/SqfEN1FMzrbHCBNz445IwPyH70R+pOj6bMtw6MpjLEN2oLPJbL4Ba+YYlufUvuPV/gVJB3Lm/boPJHx+2vSsC6a26NyBx5xI/OqLBubtuzSFv1NfNIl2aS7EeoOT/es7yC202V84LDOPmrzy620VeYzsiryXOf1o/p+LZ44l52jj796XtNZFT6qc4VRgZ70XsfENsX8tYOf6WPWifVGTi23SCkzvDOkkR2sDuBHVftRrUb/z7fz7iTal1HuUR5BDdGPt+HzS3e30UmXjYeYFywBzg1fdys+g2k0gbdE+4lQTtDD2/Ck5ocomYW1Oj4NPs7lmnF0pikdcSDO5MHGeOO5BFfdQv7NBItrcLMkZ5V8qWx7E96F3VvN9PPtlEkMmGRV4YHOSTWS2lcxw2f0se4OXWSRR5jHt6vb/ABUqja7L6/YQNzEQpSd48jlX65/AVKp/0sXTNJPHciTOG8rlc9e5461K3hE7XyPkdsl9JML+dQFGTdKC6q+OI2BGWPI6U7+HtP0+Gz8yZImlnhA2iHEJA6ErwV7mkHRl1CO6nt0mhtbPKySs8YcFwAACeoOM5HaiWs+KQ93A0StOiIFeYhUyMnjavX4PzXnyi3T+B0WkNK6ppul30Nos88lrK+2NpMmJACQQFyNwB7+1ZvE+oxWek3j6dGks/Qv5Y2jJA3DHXr+dLU93Bqht/PuWt1ickbnwQP6WC4x0GD79aH+NZl0/S1mt70yFpvKeEqQHBBJA91HHPzVWKHkrMlNuEkn/AAJl5c3080gEBwG54r4J2b+MUBkAxIh6n5FdJfTXIEMDvZE9mTcrfj1FYLx721mBuVVmHR14P6da9X+DzEm9M+z6hGCxMZ56AihDM6yLMVAWbIUKc9DitV6wki86A8f1p7fIqi4WOzlh+lm8wvGrSf8AaxGSB8VhVjSq0bYfqHhEc7LHD1G8ZYfYda+iTyyRZwOXPHmsMt+Ht+FZ7eSWdtkcZaQ/+flRJLtLFdm8SXB4JUcL8D/NYkkBOUn2cppbwp9RO5N1/MgznZ8n5r7uivZMvJ5N1/8A0ZydrfatFvHJMBLKSF9u5ru+s1ki9ESbxyq4zk1zV7Ohm4vjPaZTHEsM8cSq09w52okXVH+ae9K8P3WnxLcyMkz7vNmcL1bA/MCsfhSyjju5LyYp9ZKPSSowg7t9+1X+JvFMtjC+nwFTKfSWX+nPb796kyNzfBF8XGEb9ev2LPj7WzeyfSQAKif80r3P/T+FVa25HhPS1B4MYBH4mh9/Ja21qyOjTTEZIXov3NG9TQTf+nVk5x5iFcDvg5pjio8EvkRCbmpN/wDugRar5enRxnP8Q56+5/xWXUmWQrAvCs3P261fLMkSoCf+WM/kMVgEU12zOcxr03kHAqhIjXdlU5kndYoImeJOMLWu3069lwPJjgX3ZwtaoNIvEgU2txCIj/UASxPye1cXWkXCoZXknnVeWCsNy/georaN5p6TN9paWdom1n+pbOSF4BPyaYNLs5NWs79NyuzR5A7KQcr+RFJC2IukaTT7tztGWifhl/D2q2w1PWNMnD28row4ODjNDLegFCnyT2FLPT7u2VZoP4nqDlmUugXOOg6Y/P4o/LFpGtWEduC7La9T5YVckZ4yd2MnpVdvr5ubFZbp1gKjzGCOEYkdsd8kZ/GuLmMII9RuMw3IxgxLguT8VBO73oubUlZ8ns76KTbC9xDGAMLDllx+XH2qUVjvpVhTKy5xk+nH6VKDlITsGaZcyyac8TP/AAlVn2di3pGa7jw9xagKEG1RgE/3qVKBdoqybijNDJI3iPmRid2M5x8dvii/iayht4LCFV3KrlwW5IyPyqVKbD84gT/wmJV94hu7a4MEMcCKDjITJ/OuLe9k1BHWdIyB7LipUr00ea0uNmK5t0tyHiLLk4IzxXOnWMNy8gkB9LcYNSpWodb4Wd3krW8j28ICR9Djqfua+2uEKkAZbvjmpUoX2Z/lN5zGWwTnjkmtEDENADz5u7dn2Hb7VKlc+gI7khp0CyTUtQWOWSRAT1jOCKnifwnY6bIXhmuWIyR5jhv7ZqVKjx9ns5Ip4xOlRWtZAQO9S/ldorO3LnylWPC5/wC3NSpVEu4nn4upjZ4c8PafLOkksRkdsepjmnK78O6Y8KqbcDPpyOCPxqVKjySan2VQini2hFmj+h1G4tI2LRx7tu/k8Zxz+FfGUCVcDAKb8ex/xUqV6B4vsVtVjW0vhcW+YpAQwK8YJpjtreK5s4bl0CySLltowCftUqVg2f4ooSCKW4GY1zHImDgZPPf7Ux2X8cSzPgyglVYDlQPapUqDN2ejL8I/whe1bW7+21Bo4JhGmAcBAf3FSpUrIpUakqP/2Q==", "shri krishna": "data:image/jpeg;base64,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", "arjuna": "data:image/jpeg;base64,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", "sanjay": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCADEAMQDASIAAhEBAxEB/8QAHAAAAgMBAQEBAAAAAAAAAAAABQYDBAcAAgEI/8QAPRAAAgEDAwIFAgMHAgUEAwAAAQIDAAQRBRIhBjETIkFRYXGBFDKRBxUjQqGxwVLwFnKC0eEkMzRiJVPx/8QAGQEAAwEBAQAAAAAAAAAAAAAAAQIDBAAF/8QALhEAAgICAQIEBQQCAwAAAAAAAAECEQMhEjFBBCIyURNxgbHRIzNCkaHwYWLB/9oADAMBAAIRAxEAPwDJrKCKVJWOECLu44zzTDbWqjSQqNyfMPXBqgsyw6VGjRh5ZeCCPyj1olAGh0sEYHI7egxXltnpRQt3jsL0vgkFcYHfI7mo8IwyCR9auXI/hxygAs3/AHqtGn52cDj0FPYlHeGJXVY2DMePbNWjp8xGPKDnBGa92NuBPFNKoEe7jB5NFNQnt1uFfJPirkH70tjJAuLTZgp7HHPJqY6ZKZNysgPtmrQuwR5Rx7gVy6jbxt4cjNv79q4JCmizSckpk+xqT9yTYIMsf61KNWtEkKjfn5FeJtds4AuRI7t2RcZNDbG0V7npqeSMoJYgT6k1YbQ4MMWuVJIGQAaGzdRXdzMEt7ONio4ALM39K9W93eySSR3Nw1nIOPD2nJyPYCtC8PkaOVBM6PC3HihtpzjYa+Ppby7USVBtz34qnpukXGpXh/d8s3iofNJvwvcDnP1HvitFtuiT+7kmnmL3BGWCDao4z9c0uTDw6yHSsRDo8oABdAfk1y6PK35posU43PTymPNqzyuCcg8r9A3v8UtXl4llctBcxSxuvoR3HuPeouMl1C411KDaM6n/AN2MfTNRHSJBkiSPH3qabqDToh5vFJ9sVH++bS4hDoJQp7Aiupk/KV3sBFkvIm0euapypA6+WVWA+OK9X13bypgGQE/FR6YQLZlZFxngn196eqViWroquq857fTtVCcIXOMHI9sUenA2E7BQ2cHcNyKOKpGROSPNk4M0crjCx4OPemU6ks16luI1C7d2SaWYQfECAfSmptNuUkEsEILIo3MBziknV7HhdaDltp5lh3lI+T6muplt/wAElnAHjLyeGC53Y5rqyuRo4mXrIuAC2ecjIoimoRR2rQvxxkYoOi+oDeWvsnILlTkfFXZBM+szT+FGgOF5bj5r3FbPLN4MSlmZu3qau9Mskt5IxXI2cg/Wil2F0u6WZEbw5CSMenxQb3QyWrKN/o01rJbk4MUaqhyfU9zUGrJAyCO34EIwDnjPxRSXUDqSZYbQowF/zQDV38K3ZcZL8ACuim3s6TSWirDK4BUybfcZqSRnkkDNtOF2ihQg3Scs3yQKmEaLGzmRwqjOTVXEmpX2PuoMu5Iw48Q/lX2+TVK2sZJzLMkyhYwf4jtjcQOQKrT20yzEtl2KeIx/0j5qxb2txNAEd2WAHdt9/wDfetUEoK0wLb6Hq2urqFStu0imYYYKcZHzTBottt3vNmR3TbweByD9+OKoRRJEm1AB6ECidjxtG4k5/lp5ZnLa0accaHLSLmODw2ih7EJ5RgBsYHb7fP1p7sBLqEaN4kTMc7YixAfB4x6c4ONw/TPGc210EMLbQrhh+U4OM85x396bdC1ExCJIsXKqMq2PD8McnB4wcfFefO+sS72MzvDNGxKhkkZnwiZHJwVI9MEYz2Pp2pf13pu313S/CeJi4GRJwGRsd1+/p2PzV6TVrOwtUOpXK3Fwi+VFGSec5xn35yT696H31/qkhjluLSe1spDtADAMfqT2/wB9604MDk77f70XcVtVTMX1Pp9tLvpLW6c70PcHhh6EVXadY0EYIwowMVon7QLfTdS0iGS1jlgurMsfCkXDSJ/MQRkNjGeD2zxWWyxKT+VsUZwqVO/qYpri9EplDyZzkA9hRaRoG01PCAV3JC4bkUuRt4M/lB545onawyNLGIlLSucKKnOIsJBZV3WoJBIxzxQ5oJrmZ44I2lZecAdhTXe6BcWWmNctcwxqqZdTnv7Ch/TCk6w2QWLxnj3qKkqtFZR3RR0bSbiS+LzwskasDgj81N51AxkAABc5247/APiiUVkUeQoIwF4z/irNtZGVXJSLjt9e9SlLk7ZSMeKpAuC4umjysUjAnuFrqORy3ITCGIAcd66l0Nsy5fDZgPFlXPzXTSRBwoMzY+tRwO6kBic7CcmviNJK27fheCRVzONeiWaWkaTYBkk9e4x7VH1FeRRwLHnKq49fUirds7R6NEFwMR+Un3rN5tavr+5lMxVsvkqBgD0pYRcnfsPOSiqGW2vIw4KsOeMe9RasyboVzzkkVBY2rEQySw93GOfSptThEl0ZFcAKfWn1Ym6KixqR+b07YqnqqGOyGwkhm8309P60SjU8AlT6cDvVXVFP4mFCNqCPcR6E5P8Aanx+qzqKtnBNIjSXEhKkhyp+OxP/AGq4N8qZVP4a5yM4Y49hXm3DycAKQpzhjjd/v5qZpwVwgLO2WVu2c5PIrpSbZRKjxblI2PmAOBgn1H1ohC24tjPI7gcZ96Gb0jiAuHyPRO/+/wC1ENLgutQmAQi2gP8AMwyT9BVUkvMykX2QXhkihG6dwB7YzkV6PVUjO0Nq+xV4fYfPj1IHrjvxTZpfRNoipI09vcSEAlpZg2PsOBTDcdEWGq2nhzRW0nHlKMMqfcHuKX4qvyxv5/gdtVtipY6NZyQNdNcPqcUqMwMMhjkU98gZ83z680a17TElsY59L1i6kjdlxBJdl1PxuOdpHzkZ4OKW9T6P1vocm+jdrvSgcsD+aIe5x3XnuOR9KsrrT/h31XTkRztzcwsgJlT1dT6kDvjuO/NPeRyU07r/AB8wxXLZJbXcF9ofh3WZUF0EjudgR4ZuxikA7E4wD78evOXXECKxB3KynGCO3xWizSwW9+ksS/8A43WRslxyFkAyrf0HPptFJV+zXd1NcHarO5ZgB2b1/rmq+Jt1N9yWWPYXZ1VZQcHg039KraQub24bdIvCKB+X5pbuoucZyffFENJupoYJUgUE8Ekisk9xM8NSG/qTUYJtBmiUOXJUqCMZ5pVsL2XT7oXEblAvDEdyPan3S9Na7tUuJljZGOVzznFJ3VEMNtqRWJCgdd5U9u9Z4NXxLzT9Q42UUlxCk0VmdsgDAMSDzViOyuCx22ZUc8bjzVi1DPpVkEfYTACD84wM/FSW8txAWSQsXWDxSSxyff8AtShKn4N04Nhz/wA5rqkm0+9vGWaC9kgRlHkySM49K6m0LszJEd5SzgYIxwe3sK5InVio27T2GefpUsMgmUMp9cc0x6dpUEkHh3CAyqScj1FM3QsY2W4Y86TanHHh9/nmsysbfw76QTxERtkZ+9apPNHpWjzPMG/DxDIB54rPo5Yrgb413DJPOBXY20mdkStF+2mjTwQTlIuAK65Y3NwUhyQTnNQxMB/Ic/UVd0uKQ3/iuuI1HrRB1PkFj/6eSWRigUeU+pNCdQnScxoq4Ea4JPqfWrM00jX8wV/IrHatUWjZmc4OO5FUiqdi2e4pzG2FwWz2OeB75/xUNxfLaAKjGWbAH0/37VTuLrwUKp+c150y3M8+ZOceZv8AAqqgorkznPfFdQhYWbNMt1cne55APYU46RiW4iJRSM4O84X70qzzvCV8NPEc/lX0+pq/b63q1lbhvwgZfVsVGSlN2VjNQ0bjpNqJbdIkTTnOceV+T96JeC1nOFmsFweBtkzWUdM9b7GRrhPBaM7uT349qPprL2scV7Pcy3C3W+VEfHk7eUfFTc6dNFo4+StP7mjzQJNZ+DJDKiPwVflSMc1jGv2EPQnUD20Bdba6HjWrclQc4aMj2H6gGmy3/azYxXC2stpIxA5IORVL9oN5p/UPR8V9ACs9vP5QR5kJUn9DitGNtSUiSnw0K51NLezurIY8CCaG7hBPaNyVdPYgZPb0IpPs75b24yqbAeSCe9FNdu7dtMWO1XKywhULDDKC24/2OPrS9pFyLWSTO0N2BIzVcvFqoonkn5ki/cWktxdCC1XxHPOAaO9O6W1ksr3cBZ5OAmM1R0m8jt+oFmn/ACsNvAwOafIQNqtx3zw3pWHJJpUPjim7LmjyyER262zRxR5wCOBn2pG66t2g1uNX5Jizx9aeJLhznwTtYjjzGk3qsy3F7bzS7WaNBE7DkZ+tTx6lY+TaHrTLRn0ywJClRCB9eO30qW3sZReyyTTRyK0ZTOwgj2H0rPbK/wBSlmgiivJiBghQ2BgelaRp9wL+AyxhkBbYQ3vXNNHJplMabqNvmO1mt3hB8m9Wyo9uK6m6z0YeBi5ibxAxHlfjFdQtnaPz1YxfwV2e/Ofem/Topo0UPkzgebJ9KXreDwAETODyc0dsNREUbPO/8VjgDHpVZWycdHvqyGWfpO4D4XZhvbIBrPdMQLBIVAzvxk1onUxlv+kLgqQqYDITxuA5NZxp93HCjI+7czZGKfFfBoXL60wkpJGOA2cURhd4tFuW3EMD+YVWtrfxiEXkMc5ojc2TWuiXCykKe4x60ApaASzAdwzMBjPvX23iZm3MSFY5ryoyR5iM/FW3H4dVDHG3uadk1sDXVitxEJlULJk9uBUmmwlI5v8Am21FcyKyxYf+AZCSw7DmitqijxIyMEtu/Wnt8aY1LnaIZorgtiJtrN/MBk4+KL6DpsTXUhurmZoWQjwh33Y4PPpnntz2ojoyWxKpNGrqfX1HzTKNOg3Zj3BPbPeoPLWjTHBy2Z7f2jWmpRBHEiKedqkDv7Ht9K07XNPN70HYm1VEaEnJI4PGaz++nWfUpAowu/aMDgfett6QtoZukjHcbTDF5m3D0xikl5mikFxizIdA07UhqL+BNAYiMhmOSWx+XA55Pt2p2n0u51Dplk1G2WyuVlRZRIwA2gkZJHHZu9MS9I2ltc/irREeNzkYXJH3B5H1qfqJ7e26bnlmcOka7nAHJA9Kpy2RlBVRgvUT21tqlxBEpVYT4YBIPbjgj0qppmkTCVpbhPI48u08181WFpWeduCzFj68k5oxpUj3GmxSE7M8fpVJSdWZkvNshv4wFh3Q7SHVc/Ga0rw2jRXiwFjUErjvWd6oj+HGxfftcEitA0PXbPUyIDbshUDG8jzH4rPO6Roh1YSjaQXYCEAKwBBHfNev2n6adE6HtLH8IkaXNyHaVe+7BJyaJJp7XMqSw24DqRlicYHvQ79rOtwz9P2Vg0jO8koPfI8o5oY6OkmZhY70cfhc78EKa07RZYptOi/DxMhGFkBAHnwMmlDSeltYDWs8MMYiODlnGSp/8VoNvp62W9IVRFPmIznmmmLEa7FmW0UXUMhmH5jtzmuqnYarILc/ipEEm44wPT0rqFnUz88xArOqZJdlLYJ7CvkUoaNiAcr8/NeoVzqDTjEiAYXn1r1DhDIzgZYlmH+n0AqgqHC1US2OmxsodURmZSM9zislmhA1OdFGMSMAB9a1ZdUstM0m0lu5fCSRNoY+hyc0qdHadaXfV1reXeXskvVklwM/ww2Sanjm4cmymSPLikQ6TEyvGoJVQMMD3ov1CpTRt0jALuAFEP2g3Oky9c3l1orI1pIyuAvADFRuGPrQS7Z9Q0GdZeSGyMDtjminypsVqlQBWFtwK849qs3BVs5J7VLYpyFBx5exqpqtvIwJhYBlYMAex+Kp1ZPorBOmL/8AJgkCkx87SfQnn+v96JxhisU68jbhqA6fp89+Lq4WRVKqRycEkj/xTBpzMdOgG3crRgffIFWklbJwbpWFLCXE64PHej+q6o8eleDbuBK48xz2FKcUywytnLFVz9TQ+71SZLh4SjM3GTjJFRWLk7NTz8I17lj97yWngwGFCqkbsAksfcVrXSfVl2tnHb2VsLiZyqCKVtiH/USfgenrWVaUXkJeK0klAYNwhbjHtTLpTXmkeNcmOZ7cv4mfCZNuf8j/ABVHji+4scuRJ60aZpOq3WmdQ3WlXACxljJCB2Ck5AH05FR9fTg9O3TFtvisifXnOP6UsaJr0PU2orPDNIZrX0fvjjI/WivWjz3OhWxRG8JpzufnauFO3PtnJ71FQcZ8X0KTyqePkupk+pwMtoxIq909LBJpUVtvHi5PGKsX9mrae7n+VaG9NRFmjwp/Nk/NP/Ez9GFtWtjFYMSMqxGfijHR4X8ZHmIvEcbfdW9Cag18smlxIoUq8yqT96d9P07T9LdmtbfYzIA5LE/NRctFUtjdpW5NMnEihlCHkdwMc1+eNYuZLm5VxJK8cUh272yQM4/tW+9QdbdO2N1b29ndxK6RCOZSpB+D89zWE65ead++byC1kD7pG2AZ4yc0E6WthW3vRqNuGlsbDYOPw4xzwW4wKje6ZJZrZY/DmjgM2w+Yk+o+a920/wCEtbHCbwsAl24yCRjP98/apdPLNqVzewTpLbyg+H5ew9s/alD8gdBdW8ke4wNn12PxnGTwTx37V1SQfhMSMViZ2kYuCp8pz24rqIDOYoltwEz5QMnA9a5InILhSwJxkL615s5RcW+6RvNuwMcU76HZQ2ztb4LxkF8kcg1SToSKsGfuYaroVh5gngMS4cY28+tJVmy200xiLrslZPK5wea0/qYix6Vv7hPMZIcbT2GeKx63vHtWWJVVlJyc0YLkmCbpoMqpaGRs7iz5DewokLiC10Od5t3OVG3nnFRWMSXm0Jwrcn4FFdU02HStDkMzeMrMNrY7E8Vz3oKdbPGm/wDDD/s/vJZ5Zf3+0y/hwM7dnGR7e/8AShUseZ3XHYf4qCO3BHiKQEQZJJAAHvmvF31BYr4otmM8oGBhfLn60Ywe6ByFq7tFsYJTFNlpAyrH3wPUn/FXum7mNdOjjmPAc4PtzVAq828yNlnOSTVWxlaF3hJ9citVeUi1TQauHmn1VLe3IjycEnsOe9MVxoiWlvFJHulaX8xI5z70piZ1uo50PmBxinvQ7kGEyXZ8THmO7nPb/f2oNJoCbUrB+mm9tb1lDLGwOQ2zJI+a0HRm1ltqXEcX4YjLOI9uPpSpeXcdleOAcF/KPjjP+af+kblr7TnhuXITaAvpn/eaXg2qKfFp3YDstFl0XqhpordFt9TkCpz2bGT+tUtU6mfVZryws5XOnxyBNo/LJs5DY9924/pVn9oOttFaJZ6Q4kNmwMrKctCG8pPx9fTNJegFzBd4ySJf8UMkVSBBybtk+u3Ih0lsDzOMUd/ZpLo9pbWlxrUDS2iiQuqLkk+lL/Uhzpka49Kk6TvYJNNis2Db1JOfSoyVxofpI961rdjd3iQwCYxGfMe5cbRu4z9q08yiRHt9u3ftAfGeMetZ71NaD92CZUCmJ1bOMYpi6S6hu71hFeojJtVUdU9fmpNatFVLswprnTen67eIbuLDLtVXjO04+tZP1HosWldQvb227woZGwzHJP1rfoNKknVpV8gQb9wA5A71i/VcpmnF04yzyt6d808GxZUN9prmk3FnZoupCKZI1QLjPPHFH7SFrdAq3GM8E+GBzWU6Pbm6miIOw/myB2xWnaFJcz2e+6VpGMm0MVxx6Gkkh4uy3JbDeStyQDzxEK6me10oxRbd7vkk5IBrqXfsdo/OdmfFgTC7dpC8etPujI9vClq75dULbl9RSdHHnhF2g84HFXYL27toJGSYq7Mo3nkgfFWeySdDT1IBb9KX8xHiBoMBfrxWK+czrx7DNbfosX4rR9zsZBInm8Q7vU1lVtGplvEK7ylwQCPr6U2J0mLkVtBrQgRLC2Aq9ip9aNdXSRt044MiN5lwN3Y0o3WtQWOEjxNMp7DsD8ml+5u7m+kLzyMwJJ2jsPtVoYZSdjLpR91TUJbm2baSsCEKiDsT7n3rxYxL+DH/ANhn71PHbeNphGP5iP6Aj+1TWEQ/Aruz65/WtGWPCKoZ46af/B9SOMqAoViRyAOSf8VRu7XwJ43GWydvl5HzRm2hVvK6uMYAUMfT5/Sr7aP+PsbkpuLxtvRscnjn69iKhB26C4ckAEgz3HB9aJ2j3tljw2LREY2tyKs2lis8Trb7t0fIVxhivvj/ALUxdPadb6rE1uyMrj0X3rPKbi9jRxpi9EJdTuS0rksuPLnGcfWtg6dtVt9OhLIQ6p5Qx+Pak6HS7W2mIlkmikibIZU5yDxT548Q083W4pEqb5JH74/36VOWaTVIeOCKdsxzTLr9ydfie4E0tpqZYMJx/wC4Dw/1Gcj7Uxt0s+kXdwttMs1vcfxosd9vt847UqalHNexSXiQTb7G5Ys27dHGhO5FHqCcsKeFu5da6Ms9QsHH4jT5VZueHjYYdT7fyn4IrRFq6mcoKSr+gVqlmv7n3zAhlU5U+9Belo5VWKVIQYyTk5/NT49lDfWD291HvGQpVjgjPbHriqdr0ydItUjtS7woWba/5vsfWmnBx0Tlhkna2it1BOrdPyqxXeXXC+p57VL0j+Lt77/45CbRlT/LnsaD9TqBp8Ld8ygin/T1UylhFsPhIDis8tKhVtjjocs0djMHlVsKSAT/AErDur0ETwTMMN4rZT29a1bDENtBHb71j/Wk7r1NKVGGj5HtmhD2Ol7nmy8S6KJGmC65HNadoN1Lc6bCrp4bRgR4DE5x60vQaZH+7NGlRg0yPGWOMEg+mfUUzwFt7Mowfzd8f7NdJhih406K5trJYnKEqTzk11KUN/dNHueSVi3IJNdQs6jJFjIOdp/WvQicQP6rkHk1DGPGvpIGkZPDgL8Hu3pV3R1S702YuSSdp+9O9CLY26FMsHTgkeSOONI2LM3AUA8k1jep3jwzSwW8v8KSRnJAwzAnjPt9KYurdfeDSbTRrZypXMk5Hrk+Vf8AP6UlKDIWYkk9/rWnw+P+TDLZJFCZDwKJW1sDIEbAwtWum7H95EwR7d5YY3GiWvaI+lKl0kitjhlxgj5r0OUYtJ9y8UlGypFatay+A+CJF3Ln3r1BZeBbklQo3HPzzVm7Q3OnRXSNhogHU/3FWLUPqenJ4akI7MwODzz6ZOP0xSeKSUSraqilp1gblA8Ue8Hdnc5A++O/+OKaNEs5GjeN0CEKqktgDPPY45GPUfNfdNsZNL06ISIhUuwyzbdoz7gEHPt3+tFtDCxyi5DAiff5kOEyMDaTyQQB9+TXm27EiqFbU9N2oojlkFxE3h8HG1cnsc/6vTHrTP0zE1sY57lchWwLhB2+G96oXUwi14wiHfJdym33Zwqq2HySR2yB2pt02KK2TZ4o2YIm3MrKBxjPpim8ZJLI01p7/saL7jFPYWeoWyybI2zyXGOfvSnqV5/xBqCaVp/NrbNmRx2Yj1+i/wB/pVLXb6bTrsaZpNy4ScZmjAP8MH/TnnJ7D2+eKYdD0aPSbR0QASuN0m0524/lA9h6/NShGONfE/r8nN3oRurdDistzxQLKLqEmOGJ9shlTkMR64GePsaq/swuoLW8vtNu1IilBVByQYzyDx/SnHrvS1Mmmyxo0kKu6Syq+10RxtZgeM54Hf8AWsz6fvY9M6p0+4kZ18WELs7Mmw7Ow7Zwcj3zRi+V33Ftc0zR7hBp97YxyHdHPE67ifzKrAA/YMtHorNpiqquUjwPEOcNntj7UE/aJB+E0LRLu2Vmawkc7RyWiYKHHzxhvsKN9N3aS6bFcFyXUeGxB4I7qfY/f3q7bliU11Wvx+B+T2LnXfTEw0lbyFMNDKrSIMds8/7+KKXFzJa28giY+KYkKj3OKdZ7E3FhcW04bdco35n3E/oeeSOPp6VnuqbZoXypYoijAPIxwf0rLOXNJkXT8we097pJ5Y7ktgIrruweD9Pmsg67LN1RdYwADjg1q9jPHJdMsJJX8OOT6nNZX+0CBLfrGdIpfFVkViR6H2oQeyc+g3WiCXS9KjxDhXTAVmBHFM8VtI6hlCfPnNB4I1/dWlNgcOnH/TXidfG1pbItMN1oxRo2IG/07UHTOVhxrTLEgD5/iGuoDp95JPZIxuQsi+SQMOdw4NdQOEDS97ahJDJgtJGSrMPX0z/SrkF6thY6lJMAgtwoKj/V7D71TsGNnftM+CjIWHwAeBQXqO7mmuWtIvOZXEzhOcnHA/r/AFq8Y8nRNOgNPLLeXTyyNueQ7ifmvdqnh3ojPHODUaHwbiJ2HG/Bz6c0R1aD8PqSSJwrcivUiqRRLXL2JtDmOn9RNbkkBjgc/pRvqme5urVWllLbfjv8n3NLWqP4Oo2t2vG4AmmnUiLrSSwGQUDDFVST69i8EmpR9iroEy3ekyQPzsz27kEUV6bjEds6pGNwlK8oM9s4znn6EYpU6aufw+q+GThX8taB09p5e9u5AvHioS21cDI7Z/N9sYqHid4rOi+UE/YKwLFId0jRosb5VpdoVZTycZ9cbfjivccafiYZY3QvHIySuj4Gdpwpx3YEHj0GferEsLTyXNtGrKQqEmRQUiH/ACjhixXGM8d6+JBc2xxG3ioz+V1j2hQOSCAcAkdiPUc+leV3uwgDXh4mtTxR3a2xljG2YtwpKkA5+oq9L1Ba2vTkE9rKZLtTsj3qc7lwGY552g/4oR1fKokMhO4m23ZDbj5WJ7+vevGgyRX1419dtF+GnbdaIw2sX9V+R61rzxi1CcvYRPdB7o+ymN3+MvBJJdzEupYZK5/mOfX29qeoDCkEqhHJUklgnK8e/cEd6B2SNZSeLsEe7KqnfJPv7dv6VfmfarXW5ApIfOfIMDAJPoO3esE5PIx6AXX00cfT8ckkJd47mJlVDjBzx/kn7+1ZXqjNbyxXK3IuPBv5Y3uCcEBjwcYyMnOfkfNN/XWspqOnPIsrxW8LBUZfzMcjJP14HHHr60q9RxSXllrCiPwxb3aygp2ZigwCPpk/XNbFhcOKfcTImuhsemsNQ6FsrwgMYZBLE8hL84xk/b09KrdKTNadQ3+mYRFJZosflAI3px7YYj/prv2XXcWudFLZFsZUAEHBQjtg1Fq05sNd0q+EDx7kMMr4wC6YYD64Zh9qn4eTlKWN99fj/I7do0KO5eVkjZotoweG8z5GMke2M9v6UnXVkg6j1C3xkKd2OOx59h702i5igsZIXyCTlOG85I4wccdx9s0h69K0vVMhEskJkhQllJzxnjn04xU8VSco12+wqjaYas9PKv4saABl25GBxWO9dW8tr1jcRTFWc4YFfY1qE1uJcSLd3KDsVjfAFZd1uvg9VyKGkfyr5pDknihCrIS6D9cxsNC03w85LRgY+leenZdQeaZ0kCPbo0bLjIZwOD8VJ4rR6fpagcbk/tQmzvLrTdSnjt2yJlM+GXO1+cr+gNIMQ3kk8tx40e5VmUPge5HP9c11fNThP7xlaNG2PtZSo4IKg8V1MADiEQwks4KBfMSPQUkfvKP8bcXkiNmXhNvoPb9MUx6xrEZ0W6aNsGXMQBGCOMnH2pXltt2ipKO4NbcMFJOxIpvoVJSXtWb1DbqeLC0t9U6cjvX8OSZRsKEg4HHp9aSbXEiSRn+ZeKLdPv4+l3Vkx8yeZa18XJcU6Gxy38zxrSxSWBaH8sLYBznNHdFnF5oCqeSBtNL0ysNKuFxnFT9LXnhjwWbAbj71WPldFISqavuipG5tdSR+2GzWr9MNHJPcy7d2FjYOIs45/wBf8tZdrcBgv84wM8D4p16QvY2B3NEjeCMb3YEkH+UDgn61HxH7ckHHpuI6bJra7uZk8rGIABhgMATyy54Xnvkf1xX2MC7SaQv4xij8ZViBBAOQXUsfN2Pb0NeFuIEvEEiklTucgAfwwctnPdQdpOPbjtRO7mF5aSRSFZWlRvw6xuNxbnlSM4xzz6CvI5bQ4ndXwL+Is5CAytvQjcCCOOOO3rQjT2v47m4zo0ZXSw8tnEF24H/1b1yP7Uw9WHxtGtplIyHH+nA3Ke2Pt3of1FplxdSabqn44WthHAGmSRjtTtggD3ORitmXeGH1F6DXYLe3lnbmaIQu6jfAP9RPC5/v9aD9U9Qk272Fs+FUYdl4ye20diBg4IPsKFW2qQafqcttY3VxdtqoZ4pX5SIDgoQf6EduKFamjvJD3y7EHPfPej4TCr5MrHas8alu/c9vbhkUysoy5Hqwz3+K9Qbp211GZfPcFViznA7Z444I/rUd2yzatAWiZ7ayUSyOpI2MOF/Un+lR9LSW0mn3Tor+K9wW8R/5ge4/XmtGXzZF9APc0hk/YxqP7uk1C3uJ9sMDEHOMqPTH1p76saN+n9Q3ZK6c0VxkqQFYsAQCOD5GHPyKyjpxrjTv2iGK23YvEx4YI2v6HIPfg5+1bDc263OiXmnwWaRWk9syyxE4fLA4++Rn449qwZo/Dy8vZiRjSotabdNc6XbEvz4GTggElTtPvx7+/FJ2tTCHqZJZDtTwFJP/AFH/AL1f6avHuOlrfLOZlHmEbBW7Ann7mlvrG6Zbu4IAwltwcjjuf95quOCXiZLtv+i0V5Rh1G5bSdMmvMSMqDkD2rKdb1O413WnuBasHfaqBee1aDfXl1J0i97DuKyQKwJXKjI5pG6a1W6sdeiBtHulyxRYwCSffFQ48G0YZ9aNFmjmNppirG4YFQQByvloraQSYVWVtwGNxHJPvQG16q1E38m/SrltoGzyDgeuat/8SXV/qMcElnc2jqC6sygLUnEZSCsmkxzEFxJkDAxxxXVGOptUTyjSLiTbxu2jn5rq6jrME6kufG1MQDGIUIOP9R5P+Kn0sLc6S0TY77f1HFA5JHuLtpG5eRifuaK6dvtLw20uAZlGOezdx/kV6+JKLUWLilsFwkw3JH+k1e0+b8HroIOEmFRajGItWYjhXAYfevl4pjSG4HBRhVq4/QSq6dgxfQ+HDMuOHGaodLy24llinCYLAkt7A+n3ondSCfTUlHOVpSjbw7rPpmp5ly0Uyvi4tDbrapdWazRkuASAxGCRVrou8lS5aON5gxjZSI2Vcrj1z6fSqVgfxWmywnHByPiq+hSi21oRukbdx5kL/wBBR8Qv038h78yZqNperDeW7FiysSBHG3mkOMhQT+Uf4FWopJLaTxZBb7FUmRreMqw5OSOPMOxIx9KV4rt5p7cK5Gxsg5zjykcjvj+tFY7+SdAscJjSTKNIJBnGP5cc57147VFj3rzv/wAOnegDoyM21Rt4wMA9z3qDVZrW76GitLgZeeIBADgjH84PwQBg+9fNRuY20G4UyRs3PKjuAwxz9qCwIrZUHI9vavTw41kxpPs//DkrdMG6bc2+oaXLpkPiQXEGQJs+Zvn4q2bi8VCl1bSTrAmIrgSYZm92B71Subi90rVopdOiAjORN5QQwPvn0oxLdQ3Nq00M8cse0EhG/Ln0OfmioqMuMvp+Bors2C9QcWVhNJBD4bSDdIhctvb3J/TjsKsaT49rpVtbzQiJz/GHl2khxnn9BVOW2XWNSitppJLaBHUyMUOCO+B2zxV+2LNcojMSqLhcnPHoM00UnNKPRfcC9eitqbSxdS6TLEoaR5PDx9f/AOVsa3R0+0iVmExKgHGfzAkj9c9+5xWMdTSm1vdPn7eFOjA/etfS5S50SOXarGPHpncpGf8AzWLxvrSfQaPrkgb0rMIra8RTvMM7+VcDsWFKnWt0Vk1V2b8kIQc5HYZx9zRToyYXUuqkOSjXbsc+vmNKPV1w1/fmzQ7jfXRJPsqnmrYo/quX/VfZAuoDj+9Vi/YolojgToI45Ae+1ueKVOjyz9TREA+RGJIpnvdLivdPgtIMqJrRUbPYSKSVP9hSn07dHSdSnmmDIY1Me313Z5H29aXxWNxd+5nyQ4Sv3H+ynn/eN5gsQNvOeO1e3keSYu7EbsBc89u9DNM1L8RJLGHYCU72JHAz6f8AmiojCoAz7efQnmvPqjrsuxXJkiU+Ky4GMZxXVTaEE5EmM++a6hSOtmAxcXcX/MP71a1RyupkKcGPGD6+9dXV6svWjOuhZ1rzwWk5H8R4wxI96jmUS6Kd38o4rq6tsu5SXqZbsGL9PEsc7c4/SlqXiYn5rq6oz7C5vREYtAkYSsM8FRVwRAdRQ7WZSzMCVOD+XNdXU2T9llY+lBeB2jlUqeFc8Y749/ejsFpDsXIJdiH8QsSwJB5B+9dXV4+RtJUWRSkJm0m6kfl8yLn6Z5ofYSsdYjTPlZAT+ldXV6vhvS/mNH1oK3trE0UoI4pPntzo9q01jPNCzNggNkEe2K6uq2VJrYc67hWJCbK0Znd9qnAY5A57ge9XYUCzKR3HH9a6uo40ktDRKPW6BtIib1DLg/en/pJ2PT8luzFkVV25OSOPeurqxeNX+/VCr96XyQD6BkZbLUyD2kJ598mlljnUjOeXSIbT7ZJJrq6q4fU/kvsCPoiN76pcRdPRypsDhCM49hS/pMK311NcXJMkgIOT6kjOTXV1S8e3pA8Q/NFDFZIFkaVPI0f5dvHfNNVmkc0ZZ41JB9vgH/NdXV5kSEibwYv/ANa11dXVQmf/2Q==", "ved vyas": "data:image/jpeg;base64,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", "yudhishthira": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAcFBQYFBAcGBgYIBwcICxILCwoKCxYPEA0SGhYbGhkWGRgcICgiHB4mHhgZIzAkJiorLS4tGyIyNTEsNSgsLSz/2wBDAQcICAsJCxULCxUsHRkdLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCwsLCz/wAARCADEAMQDASIAAhEBAxEB/8QAHAAAAgMBAQEBAAAAAAAAAAAABQYABAcDAgEI/8QAQRAAAgECBAQEBAMGBAUFAQEAAQIDBBEABRIhBhMxQSJRYXEUMoGRB6GxFSNCUsHwJGLR4TNDY3KSFiWisvGCg//EABkBAAMBAQEAAAAAAAAAAAAAAAECAwQABf/EACkRAAICAgIBBAEEAwEAAAAAAAABAhEDMRIhQSIyUWETBHGB8CMzQrH/2gAMAwEAAhEDEQA/AM1WKEOCJQLY9SwR6o+VIC1vPe98ckp2uN1b2vjpSw8mbmk69O/z9+3XHlfyep/AUq8okFXJHHsUiVmA8+4v98X8my+nidXJUv2GLeUpIsfKqW/e1AEgYm/t9LbYqyO+XVcgRQCDsSOmINt9Fkkuyxm7IKlIi7KUW+3memA+nXC197d8ejUB5md2LsxuSet8dWAKkgWD7/XBXRzAj17UVU1nXSBYhsWU4gSVQrKh2t4TgLWqZK6RWUEI1hj5FAoF2G532xZpEU3Yc+PpWHzaT6m+PDVNPcMrj/ywK5QBuFGPjA7A2wOhuw2mZRsukMqg/wAROPLVSqpJZWA8mvgVBSyyzaEQFiNQubbY9lY4JFV5NErH5QpLL62+/wBsBpBTY1Zfk9fmHDVRXx07OadjI4XqqW6W67AX++Af7Vp02aRb9vFhx4YpXn4YqKOjeaOoJ1iolQ3UkWItfp6jz74S8z4bq8sq4aZ6dJXmJWPkOXDWt0t6EG3riOKSbakPK1o6nN6ZQBrUX9cfXzel5WkS3vse2BHw6BrMoFj53x5eNEYFQP0xfihOTL8+bRObJe3uMUWzCMNctb0JxTmUMxYre/cY4PoH8Jv74ZQiI5yLrZhzPDG4ZjtbrfHaIaoVQDYfmfPAmNgahdAIJ2wehTlwCw8TCwHpgzVaBBt7PkV5E5SCwDd/Pzx0lCjTCo2G5OOm1LGyIQZWN79bemOAbVLa4J31E9emERRlKsUAt/3A/ljsq64lC7EDv3x8rF2e43uLfbHSkRXKi51NZR5Ye+iddneCnMkextp8Jt7YmHClyXLlpY+bBdiL3DW+/riYh+VFvxsVoVUSALc6eh9Ln+749pHaUBtwfF9en6dsdo6QgxsOZ+6Gn5eovexx4dVlkMYez8y4AXe4FrW8rYo2IkNrwtNlUEkdzLHEGQA2LbDw/X9cZ/JxZLW55KZ4njRwFVL3KsOt/fGkRHVlMAU/NGoJB6ECxxlfGEXwvFM8kQCN4XNvMjc4GFKTaZ2VuKTQbTN0vvC7AeYti7S5jFWq0aRyxlRcahthehglkRWFWm63sWH+mC1Fely6XXIHdzswINsCSSDFsE3WSqmka9y25vjvGsZsSzdMefhGdmIlUatySMX8uog8umWRHRVJYX6fbDNoCRT0Rt0Y/UYuLTQRU8khtVMsKvywxUrqItv9/PBOnho4KiOKn5qTVAeNZFJKqSvfy9PbHhozKVAKrI0SJLIQADbvb162+vQ4m5FFEp5if3E1IpMkbKscZZbFUA8Rv2ue3mDj1TvS007vUSIKkpJ4r3bV0X7dbYmaZZEtKppanVIfCwZ7s/tjxlmSl5UidAuqzEg3IHc9ug3wrfWzq7HDJ62OWCeejFWFiFMnMjY2DfxE7bg/lg6kNLmZhlp8zMMqzGZFniVdY1iwLL/MBubfw4B5PUVMGY0hhDU+XRROri9jKLsoU6gSPEpNuo64a8wjpaygM8JKVgYqEcrdiCR4W28iQDfbGfJyjTi7DBpt2qEPMeH4RUCjlSCirnrdHifWWVx4enYte3QWGFWqp44ppI7s2h2S+jY2Nv6Y0Jq/4qpEFYpjkFkRhbmRkdxfv6fbyNSpypK5loa16p0h51QJ1A0kGxAv7WAGKwyeJDShfaM5mVbjQx37accSiFSCRc+Yw2yZNlqfNKykdjIL4AVlKonY0y/uwSLs1yTjTGVkZRoEDRHNGwGqx6Www07JGomkN2t4VwEkikUg6RsQcWaWqZgzSlQ97KOgw8laEi6ZbnZ0lVtvF19BjxCml0FvmBN8doaCqq6cyQxGXlt4hfscfXjkpsxelqECzQkiwPa1x+WEGK1YusvbzH6YsZVGj10KkW1EKb+eOVSoCMLbbfpg5wzTrJI0jDUEt28v9/0xzdI5K2PU2USGUrHZVUBRt6YmKlquQlkYkHvviYymj+RLpn1Sl7Ea3CqpO63H+x3waXSmfQLb/mi+3rgLTpHBOYgL2ZW1HY3Y3At9Dg/GhPEEJt/zlAv7jF5EY6ClPBHTQyIqkDUzMvW/iO49R+Yxl3G8UjcT1GiMvZEN13Hy41dY3MiNcBQ7A77/ADm36Yx0VTVGYTiYvUSs2xZt9ri3tbDYem5C5qaSC2XCD4WLmEKxjFwfPFuqaBcvYQNqcN8o3JGKUEdogBR7erjHq/77SKTddyA4x1W7Cn0eI1kllUctyxGwtgutNBls8EEzcuolS+/S5PT0xap4/gKNZozpbYaW3I73/PAqtlM2YyzVAUqEsZnAIhbsbHY+2Fvkw1QWglNXG0mt2SoIbS5IMTKSDYdRfqe2BctbEz3jVxbZN7X9fri7MG+HdXdBNMixlx8rE+HV5C4/XAShhjknUiwQEknp06/bCqu2G+y/KJIqOCpuCJ4/Fv8AI/8AEt/S4++ClBEjRtJUNFUwyScuyygLUSWNlBIGnTYe+KECTo8SqCkPNDRMNLDYHwkN3tf02wX8UmQ0SwyBHaGSJyZQA0pAG4AOtib2t64D3Rxepa6GvzyCokAmGp47M4h59xuka72YAkFh1274aaeJIlV4wJo5kKMr6ULjcPYG5Gkva526EbHbMcspZp8zyupUxIaAhXjmYjSQxvtY9/rcY1PLqw1NSRDrC1NSGUKVBZQGDEgrdgLgGzbG222DkjGhpqqK/EPD+VZtRpUUhNPONBjkhNxIvU7X/lBI8rdMBox+0KOam5riooZHjaWJyjWBBYDbuLNa3W423w1RUeqRpmlaRryU1Oi2DEB/EdQNhGAFFxuL2O5wNqMmFDxRBUQ6mXN00yK53Mibarf5kJ+qnpjO9faBGVMzbjKdWro6z4luZW3bkSR6HiQHSL7nbbbzsTgZDTJU0gZCWl38P8oGGbiulnmyOWNFgqGpJr1GvTzaRBsqr3Kna5ubdLdcL1GTAoqAxXSNKL/N741xdwVCNVNoFOjRy2dGU97i2PtKo0Eixu4wSnqjVxHUBqHzHsd8c8opvia1IF2Z228sU5ddi8e+h44cop6LLZOZEjCY3HQi3ljhxPlUAo4syAAqOcFbbqCpH9Bg3ShFCwuW0pYMF3xf4k4bqJuCqvNhHyqSmCFWk2Mja7HSPLfrjLBSlK0aJuMY0zJapTy39Bh5/DfKpc0hqUgTWRpv2AHrhOnAancjey3w2cI0tVDkvxFPM8JcgFkYqex7e+LSfRJLs0+HhHREA7vq76F2H3xMKUcGbzJrjrKwr6SN/riYkNX2IKaqowTqihCQ/qO1ve35YYUFuIIFHaoW9/cYCQQMlQSkEcatpZmU73B6e2DSqE4kgub2qFB9gRij2KtB7Ro1bjSJT2/6h/3xiLRJ+13CsbCVxb6nG7tGGLKGAYTMbX3PjP8A+4wZVIz4j/rOPfc4bDpiZfAQV9JQeZA6+uOsfjkY3sb9j2x0iiswNt+nTHZIbyFrb2scGwpHfM6t/iYoRIEtGoHhJviu2tamYkh5NAVVa+hz/mwRruXDWIJJdF41I9sCVdp6mWPl6o2JUk9CMKtBez1JWFALqqakBC3uAQQdvTrbHqnpnVGYFSFZm0g9Qbknfzxwy3K2rabMomR6cUkJkjXTr1b7D0xaWpeNrIGYSMCqk2Vdr3b6jHSVdIK7YQy+f4fLIaaLWyRszFnCrbUW8zY21E73B2xbo6gRSSO8/Li5io6WLWlbpuLWv2GAU5iit8c+p5UT9yo3BG5026C+DNKk2ZMzpTRBpJOaxlkN2bzNu++JyXkeK8INU8OV1GZ0lNWwytLU/wCGEq2Tl7kqxBtdtrb33vub4eIpKTLJavlyRispdiX8SRlgALAEWDFRe3W18JnD0FbS5iIJaSO6I0kMpTmgNqBC3JG3UWba2GuXKaqtllkfLKSoMrB3LVFnYjpuV/K+FlHlSQFGSb56OlRTVAZ4IFflhCWYJfSWYHdNid132vZha9jgnUqKyWDwK8lPGZNIZQwbQ2o292Atta998LcdcGrZaOnM0FYjNK9BUGzNcWARr20+oJ6C+CdPX/D5fUchS0ssbqdaEgWG4UW6bWHbYYn9MDjTtGe8Zcv9jSfExSoslQxpjGTcOD4ll/h9QOoHQWvhIillZirEsSbKQOgw2cT1Igoo6Onmjg5z/wCMpLh31qdnZu9x7EH3wCyOlSrziOFxdC4vjVj9MBZq59HqSkmpY5EnhaNj0J6MOv8AXBDgyDmZ2rspKRklj5YOcT0ktTFRhVAB1qD6C2CHAeStNLVRU8bSOBvYYFuUWxmlGVDRlFDltTXwrLVhebJYR6Ddt8N/4vZhSwfhrV00bwsZnihVNVjbVfYew+2KORcKy0eYRVdQFYRo3hHY2wvfi7DGnDFCUgZCZxc+QCHDYZuEWvkllgpyTvRkDQGOidxcxNHYX7G/TGt/hfl1JmXBzc5NbxykbMRYWH+mMpqmdMijQgWJLAg3vucPnAedT5Fw5IqRFxNJrXcbAdf1wJPrsevg1mOjWKJUUaVUWAAttiYTU45rdAvRhr9DfEwlo7jIzlqKNspMrCNmUXvbv/Yxy4cmNbWUlTKQzc2x09rG1v64t5XBJUZU8QlNi5HiAsdvbFnJOG4MvmM71Cq4cMCjbexGD8jfAzqvKVzLqe0xIG10JbsfLfvjDI4I6jPqggnSruyFTa/iONqzWuipqLnzWMAdCzjohDC9/T1xjFLIEzMkC/MZluDbqeuGxWkxMnbQRWBdSG7+L/Nj2sS6C4Lixt82O8XJ5cTkEX6AHvfFmKGKcyAavANwT3v/AL45sKics75kS0UrvcSQgdBe4P8Aviit2VVsDqbqQB+mDPFUCRRUECtqZYzfzA23wKjWzwjtc45aC9hfLKNVy/N5o9ReSEJudtgdhhPqM5SjoY44gJKtxqs24Ta1z9umGmHPqLK6eaGZzzJNyqqTYGwB/XGZ0oeozBVc6md/Ef1xfFj5K5aI5ZOLpeRmytW08+YmSWU3Zm3Jw9cPRjnLrBUNbrhEn5hK6JlgjW12t+WLFPmOYRuJqfM+ciGx8PTCShz7LQyfj6o2SZXof2fLHrdGnvKUswVdJ6+Q9/LDLRF5n1aUKeYN8ZfwzX1XFMhgO7QRsSbXDGx2Ppff6YHV/GecUdUIIK9ac67NcXUHpiEIvlRqySXBSNN4zyGLNsikkjY01fSAzU9Sos0bDt7HuMK+U5vFm2R1j5g0cVQIxDVXfSuq10fzsbAbHbcDzxf4dz/M6zTFWVUFdDUARtp6rfbUPMdsZdDUVUea1dFIhKmRomPT5GbT9hi7xqa62jE5uLTZ7znMpc2zRqqeONZW0htF9yBa5J6m3fvbBngeiWfPKh32VUI1W6HAdMueetVVFhe7HyxpHBdHl9LLUpUTclAAS2ksSfphZL00FP1HjiOmpaOgoBDOjs7OGUA3XYdTj7wjRVVRHWPSGVXVwpMZI+9sXOM/2c02WJQu8sRWTXdSN9vP2x6/DrOafLosyFQdKyOpBtfffCV6A2+Q6cO5NmEFU09VWzvaMgIZCQGOwPlhM/FShzGHKMsNVVPJHznU6rWvp9O/XGhZTxBRV9S9PTl2crf5TvbGKcWZzm+esEzGVnippHIGncdt7egwI0HtsrZTkBzfh9hGyDS7orPfbYdh74Y6PLqqmoKekejR2iSzOJLA+vTALhjOPhqGSkhQlixk8R2HS+HjIXziqaGVYaaVQwJLbAr5b97G/fHN3sNUrKMWW18kYNPkxeMbag4N/wAsTDLNJxPHMyxx0wS502BtbtiYWl8HW/kzrh+OV8hjUta07MziQg6ewHvsPTBzLTPNDMSWC89bEsDZbeIb9Rfa3rgFkVN/7cixVKiSCdmuRsVbqP78hhhpKRlMvLZdTTLKg3tpAsQfcXx0tjLQK4uqKmj4RzCWnFmZuUG0i5RmAttt0JGMlpDKc3pUZSvj6fTGt8bRzLwbXmxKmVWGnqq6xbGUUIIzambc3fa+LYvayGT3IOwxlkpuyi2/rfBGjW9VORezA3974rUrRvM9LvrhGm99uvbBGONaKJHOoioJQXN+m98TZVHLjCAHMKS4ueQP/tgdSUy8sM3hs5UX2FsGuMltW0pW+1ML++rpivyA0a+QYnb2wV7UD/oB5x4KHmaUDF7K21zvhdigi/byiLYWJ2G17Y98XZmzVS0cJtFC19u7Y9UEBnqYKxG06hrZT9tsaoxcY2/JByU5UvAcpMkfMXULp23AbBlssahy2eKQx6GGp/ALG3S/rivllRyqhNsXuIswX4RKdb/vCNbDcqMZnKV0blCPGy5+FsITiGRBfQ/U/fDBnf4fNJWNWQcp1c+ON4w35d8K3Aed0OX5yxViGVhZXNrjGj1nEs0kS5tBSVCUiSGOYSrYMO0i97YHabYaTSSPGT8NU0DR1Xw8aVKixljGkEC21voPXCRW5XFUZxmMim0fxjqVHdgVbGnmtiqqRWiUKDvqHljMs4zFst4wgyuZLPIjVDgdjI21/wD+VX74pBuVpEMiUabOM8CQzqqLpHS2HngCgo6o5ktUwJjZADqsDsb4QqyoLV6kkAXFsOWV5FPDPOsbK5mYMAG0223GBJ0qJpW7L3HNLTPxFk9PE6hWiZbL0Xc4oZVwzLTM8FO0c4kfXd7i3ptj7xdlUdHw7BW08t8xgmF2jk1BUN/0Nt8ThuroZJFkq0llfZroTtv1NsRb6ool5G/Isq/Zk7yVIh5soCgRtfSL374R8yyWS9dMAzwmV4mcMPCWvY6b3I9R0w6T5RlQWfMAkqNp1RoGYeLz3wVjpKddEiK2iAJTJJzkMaRyC7qxt1JvuQbXGLYcSnbJZMrgfn3LitJVNH1l3U2G33w55FnMyQSVEdRGIlkF0Zj1segHbfC7xLHTVfGUqUjRcmnZo7kEAaSR2+ft4tr+WHLhSlp4cuKivykAy2JalZt7DuTv1xOca8lYyvwNC5uojQy5jFGzKGCxz7WO/wDL1xMG6eBDTozT5a5YA6jTaSdvIHEwtMFoyXh3L6Z6CQchbiSw3N+nvg9Bk1NruI9/+8/64BcO1qNSzK7LGwfWQTsRYC4xcj4rppK2OGjiaoMknLZx4VHnbzwGm2NaRx4wpqmn4aqJKCbkhVtOGJYvGdrKex3+18ZHVRcpFdSQV8tsbdxBDLmfDtfR09jIy8tbmwJBB+mMXzM6YSvfUB1xfDojk2XeHoVaSXwm5AsWNz1xoGSQQvQwvJAJGRm06jfTuf8AT88InDaH9+SosNIuW9dsaRw7Qs2XXYRsBIwsRax/snCZNlIaF7iRUqeIREylRylFr7b4rDXDRI1QhRmYnT37WGCXEEJi4pjURhdo7WN779cDeKswTL4IebeRwSVRTcnASbpINpWzMeJqYxZ1Nr6szMPYm4/XHbJ6qohjo4ZISsJZgHIO9xt+eKGbZg2aV0tQbi+3sOwxfrK9puG6ecwsl35SuJAQGUD+HqOuPRafFRaPPjJc3JMaFcxBXUE38uuANbU5lUVRFQssQN/DpO32xdo6wy06htn6j3wYpQtbKqu4DN3PnjJF8Ho3SXNJWDsnyKpqItUSTghgyyJFcE+V74ZZcy4h4cphDNHVNDI1mUpdLHse2CeScPVMxQwZiIY7+1z9sPclC8OXtDVypIdNiTvfDPK2d+KKXXTBNBWfCcNGqKuEjgMwQgg7LcC3vjMs1zWsm4xNTX0skVSsKKgcEXULsR6E3tgtxhxpFQ1MGSUbNL41+JaM7qo+VB6k2J9PfHHPq6ol4ooqbMY3DZUOXI8hBNm0uN1/hGx+pwmKMou62DNJS6vRxmEstYibgspP5Xw/8HZgZDGI6Y1ZUXJZST5YUJZFlzqmMGkjS9rb9sN3ARnlRkpYorhLjVGGNww7n3xOeh0OGe0FBQcL5lO1AkLtCzONGq/YC2218IvB1JReM1s8WpYgCriRtrjuCMaln0BkyWsiqAD/AIWQMU2uLHGccD0K1CSo0hTm0oBKgXFnFj74kn0wmhVtRT5bl9JPT8pVLaGVEN2ulhs19hfACHNJaRw+kSoY+QVKhgqb7kdLjffB/i+HkQUrqZGVVMhCrqJIt5C+/phMkhkCmMG8h1WfTpFm7mPq1vD9/TFeUl0Z3FS7EriSnjpOOZo4B/h57OljckEdT5XIO2DvDuUzy8NsRGDULVgDU3hZdN7Hy98As4YNxmgXflqibrp6Ke2HnhUj9kTHsar7fujhZMvHQ+RZdXQApT01LJEAoGuRgVsoBGw3Fx+eJhgpXURm53vf8hiYqsaozvI7PzLDrgYMq3N7HbtYgj647UFEcu4gpaeLUyRSqouLG2q+5xTWecSxRyqVkYB9INwRqs31G33wfqoyOI4D3MqXt3Nxid0XobKCnQUzpY25z3uOvixiNTTJJm607KCDUkabdrnbG6GZ4uZbUV5rfKe+rGMVSN/6y0X8RqpCCPc4bE9i5FouZVlnw7SyJusj+FR/CB/ZwyxVlfTUoipXEQDF2IF2t0sPy3wGolT4MHSfCCT9zfBDLEDiYF2ZuTYg9Qdif1GFbvsdKlQTz+J4swoaxgZGaIMfWzX/AK4zzjqrm+PkmVWaKSn0gjrGdXf3/ph/4okjSCgaaTlAQMdRa3lhC4uzLL8woOVSxzyzRmxe1kK2HnvsRscUxbQmRNp0Z5NEqKLPcn+EY7UeWvVTxxqD+8uE9Wt0xZTKp1cSshKrZiT5edsPNTwkIOHWNKolqKe1VCdNzKALmw7+EhrC/wAp6Y3yyJdIwLE77Qt0qk06edsX6apMbWcE+RHXFuKGPM4PjafxOxvUR31NG/djZQFVj0GCmW5MlcxiuA/a+2MMpU+z0oRvRIOI5oIIkUN+7a9wOvvh2y39oZpSJLVyotOw1hVN2I8icK9NkdTS16HlE72ZdNxbGgRwinoNKrYEWseuM8pJaNCi3s/PWbQtLxDWSSgpJLUO1iNiCdiPS1sW6c11PWsY5DKBu299RHXc97d8Hc3ySWtpqVoFZphHJJcAEuFcggeIkkCx3AwIy2inqZYwZZEivpaQiwRb3O/cn+uPTjNOJ5Txvk0tjfQ8mnzaCOH5IwXA/l1Je39+eHr8NCY5Dt80bHp/mXCTPFHR5lAI1ABjdifM6euHf8O78wb+EQG//mMYMjs2xVdGh8Xty+HsxkXZhSvv9DhA/D1w3NUqPDTDr/3DDvx3IE4VzAgkf4Vh92t/XCNwMtqiYWPhpFH/AMhib0zo6HvjWOKXL6HmyCNHcwltZRt7EBSO5IGEh60yU5qLkR6WfUrhoE0EjS0nUE+G/thz40rloOF4at4ZJVhlW6Rx6ybqO2EyOjapp4Zw8pBiISeQkOqNcsSltJK3UXPrfDiLQj5hNbjGV1HQht21b6L9e43w98LP/wCwzta5FXtYf9M4z6qqI6niKpmGtVLN/wAQWb5e/rjQOFtI4Zn0jxirO/b5DgS0OjV6aW8ZK9DY/kMTFCMSIotJpuqm1/8AKMTDKdEuFn58STmVR8IDwzCA33KqSCT7X2wekbl8VQtezCROncbbYXacQTKDHqSWKaNpAbg6b6d79R0wwVy24li6WWVLke46YV7LLQ5A3Mi2spmYlgf83TGEGSZ+P72soqpLC+58RGNzD2aXSLlpyD6DUb4whsyjqOKKuog8LpUyaWO9vEbH2w+HTEnFyaSG6ljQUaF3VFZyLttbdt74G5hxQmW1UsdDEJpJFMaSsLJuR/5EW9MVGilqY47kyEkra5IXubD++uPdTlHxFDNYBtO2o7G/bbBilfqNMYfJVqpqvMahGraiSobZQZD8voB2GPq0DOQAnQWJOPsVTFJkt2pgZbgF9VypDWOGaioGqohJGLn5SPXp/ph59GrLjivUlSFeSMwxrCQLC4uehGHbgpzmGTJTMFFbQOIlBHzIbmMsPK90NwdjirmeUilpZZZYC+1iqGxFutvUeWOfDjJldfR1KypLltefhJZdroH+QtfYEMAd+nrhOVow5YrwcJslm4Y4rkSjgaehqYjVchnbS8d90cAi5Rg3lewsOmDS5QhqKfM8nlEsEnyqxClrWvtckel+uC/F9FNUZA9XEn+Iy5/jEIBO4OmdQSAOoDCwPbzwKy6U0dXFmeWOk0NUFaSlViNa3uyBrWLA7kDzGEm23YcbVDFV5DPPEKqnOh9N3F7EYt0FGWy5JWUkhSdPri1Q8RZZmFHq56U8qqvPhkupjZjYKL7k/TH2sqQKYpRyxKxUoJHayJ4tOonyDbbX3xLiX59GcaFy+XhqblknRPI6lVu1nBI+QHoT57+W+CPG2Q0+QVFPxHQRhqWq0iVFXrfvfcXIt36288cZpo5c4yOWlLpQU1QtLExFi5ZTrJswG57gi4thqp4Y+K/w4qaPWV5TNFfa6EHY7XtYm/XsMXUmqRFrjJTXgUo6WopUhqmiFTlVaNSkeIxk9GA8jg5lU02UktSKgLrpFk1KVJv+vfCjw3ndSMtrMlcgaAxjB/5ZuVbT/wBrX+hGGXhxzWZaIZF1TQDSVJ626j62/MYOSL2zbNc1zaGbiXiNM44CrBMggrUjCPFvZgZF8S36jzHbAngiX/HVNidIpEB/8hj3xBlElbktSYk5AjUuqs1xba9j5dPscUOGq4ZQmYNPG2tYEUp6374ltWjDJJaNP4iiM/DtOsalmWRH2JuAEO+3bz9MIVNCldRrVvOk0k0gkeSJ3VNS3CkKd7eY72wUyTNZ87zmhzCKsakSngWGeMm6sxN103726nHur0xZjKkmlJNbDsNr32Hlhk72RqjHqmZqriStZiGLSynUBYN640DhSbTw1UagSBWkD/xbCFEBNm9RIOvjN/cnGgcKgHhiUHTtXXP2bHSfQ6RpGo8uI9bxqfyxMeRZaenB7RLiYm9iowEuBmC3Rd4rmT+JtTDTv6/qMMFVtnMRv0kj699xhaZI9KKpvpliHhP2v6W/2wyzLrz2nUX3lTt7HDy2hlo68f5rU5PwdmlTSTNDUibQjqBddT2J+2MHjnakr40awiuNRHcHvfG3ficVXgXN9R+aZQvvzFIH6/bGKU1Oa7NAnVIVBc+3b741/pqULZHI2pqtmr5DSx1FPT1MQBLExSBrkBh7b2PpizKkTPIsjwO5Yq6RG9v5bA9tt/UnATg+vERqaJzZpE1xnyddx/T7YNVlUtRR0kMEDxI+yMygooUbkN/MRt0Bud8Z5L1G3l5E3Ol+AzmKIH91UMHYXvbzvv6frh+4XdCZkvswDKR3vtfp7d8Ac0yz4mOGue37kFiNQIBsVYDfz8gTiv8Ah1mDcxYXcXidohqIAAPS9yB18ziz9UC0J3Bxf9od5aWKSJdSsF+SQHzt38+p3/spWV0rTVVfw9USmBYVL08n8QtcgA9wbDY+XnjRKkFzIokjEJIYFuo1b/UbH7X87KuZ065fxnl1U0a8mdAzEi4BvpN/YYzwe0RTvoJZbxHVZn8EpeiSoqEK2EbOZbx6H8TXsG8J7bjAPLZJspzqTKWhWSKrlL08rswMJ6FbE9+n/wCYLZJlFZS5pU02WV9Kgp5tMTToWK6wdOmwuy6gVv6juMLec0tTS1DQyiWonc/ERswZXsTbQA3Uhrqdha1/TBirdEuD7S2h4ky2imjjizOKGp02ZKlVOtSOga3zDrvtilVGFZYcmyugWGqdQryxuXUxkk2VjuLm9x2AOOeU8RQw5JLmcIjWtjvBJT7C7kdbDpbffpgpwhlhpovi6mJjW1d20qviVT1b3NvoMdXHtjRl1bKfFtIuW5XlscYPLiqoTqWw1Et4iNj3x84ZzNVqq+lpahXLTynlGXQWUOVJKjw7AgDoPa2L3GSNLTZXR/BNM81Yt0Ck6wLnzv18x6eWBPB0VDU8eZlT1Mcc0aySmIOhDKRpaym4NhY7extvjkk4t+QW2mwNxHTwcPcVVbRuNLP8ZH6q1knS/ciyv9MGclqBQ57FKTeOUgH36X6H0x0/FHJKanp46xYyi0hU6Tq2iJKSDxdje9/TFXhWjjzjhp1eS1bTPyteroU23HkdsUT9HZqxTSg09M0O9PIk1M0L6pbxB9PhKFbC57abqLf74y6okEEFWWYawui4PltjQqaviEVLO8oQmIOFvs56G+wv7DzvjJuJqgUucZhS9NEzLpv2vcYlD4MklUeyjQV86IIhMyxlmb5tgQbDbDLRcaZvl5VGm50Y/hk8a/Y9PocL2SUU5zSlS4p5NLTo0g2so1A2PW9sGs3pko6PXUx/vpHdRYaWBUdDbwndhuPK2Gbpk0rRRyttdTM21zGxNvXGh8LLzOFpWXqKwgj6HGe5TUSwpWrddEi+IWG/rfth64Xqa2DhGZFZWL1XgDKPCx0/U/MdvTE56HRpSPekpyb35Y/riYV4+IIcshWjlqpq14dSmTY28R2v7YmEqXwDoywonOjkaylEEdl6G5GkfQ4YJWb/ANQ0wUFm5iGw3PbC3ymCyTIq8uaaElBvpbpcHuLjbGjZfk7R5/BPIPGGQgeQ2w05KIYq0Kf4y5dUU3B8E/i5f7RBkAO1tLWv9cZlktIIkq5Lf8SXSPYf/uP0H+MNGaj8M88UWZYbSgW3BV1N/tfGEZYhWhpkI30Bj7nfGjFL/ESauZ9WZ8vrYalbjlsCR5juPtfDwkdPVVfKnqAKcIJoFeTRzbm9gdum+1/4vTClmVLqo9QA3FsGOFqwVWURiUGQ0pMUgNj4D02PXtgPuN/BZboPLUxQ0UkNjICzaZNR8SnwuNQIJF7+9sI3C2ZR5dmU9GEBqI6nWsikbAG/zDz9L4cc0SSnyxXlKA7DlqpHLUjoPO3t2xmiTGHiUzFidZ3JO/l54bClKyl8ZRN5a4MD6WMj60QEFSCbddW9rE3Jwv8AG1HfIqatVWjajqbE3+VT7dR5Y+5Jmr1FNTOjRKY5FsLKANSlbELe36774J59Icw4YzKF9JHK1oQdZUoehI2vtf6jGdemYumD6PMpBmOV1zf4aPMYvgHYFtF73jJ0kG4YDbvfr1x54qpkp5Yc3NoLNz5IlRVYkHTMmkHUSHAYAkAXY4B01SlXw29HJdg5DoUP8YN00+Rvbft9cNNFUvnfDmuRFJqY2qeUj6VaVP3dTGFjuxDL4rnrc4pTXYZPhJTQtyRZpTV9RxNQIgy6dxFLThQVdNr2A69Bf19sPNNXXhp6yKpikpZ5LIyrfYje3nbuLWwK4YktFLk1VUmpmp5LQqVazRMt0IVjvtvboB3xTlpajhKuSOkQVWW1MpENO7aZae38Sk7aRf8AQb4SfegTSjJl/NKmLNOJ0R0WobK1MszWDhZH2VSoII23uBtcYBcLZiqfiZPF8R4ZJ3HLYbgGI7L179dulvbFqemFDIJEDKruZ2mkYOxa9ydQAuTsNPTbC7QzTy8XyVEiwajWMNKaToIhbbewJsbHe9xtgx039DpVjf2afxpTR12WLAFRll5kRChbksoIG3/dffyxl/C9TVZdG4DNG1RCHNj8xUmJ/wA1B+uNazYTPlwElyyMjhSz3/4S7jVt9L7/AFxkr1CRZutIE0mOrnUEdCssayD/AOSnFcbu0difpiO1DM8nD9K0QBkhLHxDoA3+/wCeELjMF88rH1n5tx6jbD3kNQgyiPWzBFkdSB3BI8P92wh8bRyQcR1yuApLlivlcnCR97Fze1/uccozA1efZbMlO+qJVjVI/GSV6Gx679e2GnMxy+HqzlRkqzadW5RVLAt4TujE6fTrhD4bqp4M1phBGJJn1xqp76hp/rh3mr4zk5iEBmimdj/xLNEqmwVWPzAa+4646a7IQfQEpnKQyKV8THp9z/XDLTZ40HDz00N1kepMhbyFl2wrZgTlVfJSvLEzxizBSbqf5T6jocVWzPRB8ynWelzcYCVhbCFRnPLqJBrsNRI++JitQ8K53ncBrKTL56iJmKh0GxxMU5InTHXKcpSjq5aWWp5iTrzUhkU64yjA3DdxcaSPUHD7XOyZzAYgQ2qMAD6YUK2nqY3o61IENQqw08nLFlUFwZH/ACt+eGyufRm8ba9NniYEjboMYJ9tGmPRf4vpIsy4Uz6llflpLTzozdh4bg4/OlKA0yADrZVA/IY3n8R8yTL+Dc1Bf95Us1NEAbXLWuPsDjE8shikeKTlzBhqZWW19Qto07jv3/saIOouyfk71EPMoyvYjAnh2p+Az96aQ2iq1MTX7Hsfv+uGqkjSdGj1hyrFCf8AMLavzOFbiKhair0kUaTfr6+eK43fQ7WmhozRNWVaLmSQKwZdRCqfMXv/AHfGb5jcVEU/bVv6X/3GNBnqDPlfxAcKs8QLbX8Q2P8AY8sZ/XWenmUAgxtqFxuBh8PTOzeB+yKrM2SMBqa0VgSWNrHtew79B98M0FTCECp4xNEUBAAUqBYdO/8AftnfCNV+4kW48JK2sLkEff8AphppsweaVJDGqqXBJtv0tc+d7n2++JZFUmHfYv5K0tfO2XhzHBEdMjsOlj/t0w/5XJBlM9TTQx6aamaKuXU6qrof3c1wPEbhr6R6e2EEz/D5nVQCwTmknSPPe5+pw0ZJmCLnNCZiWjkc0srAKw0SrpPzbX6b4acm39Bl2qO+YUzcM8SU0iRwJEk7UkzlOWzr80e5JYkobADyG+OVbnEkvEheZvngRoVY7BVY6lHqLi49MWM6p1zPK6YSxxGaRHoJNRjQCppydJL3vZlBBYHewF8C0rf2llmpaGOaqijVeSSF5exN/NSxtt1su+Fq0FR5w+0Hps0kkySMV7rO6XIkVbWsbqxB2uD9N8JXC8PNzikbkNBJOksjFmChxK4RQA11bq223e2CvEea08eSU+WUMU8FRUU6R1ExkMgRRs7Gwv6W7478CyfCu9fPLIkUAedA7GP9xApCAggobyMLeq45Kov7A/THsfs6qVKDkyLGZJ5tKkEDStkvb5bi3brjIc7nWPiJ5UPhSWmf6Eun6HDvV1THJaGhBHxNPl61EjBjtzCWsFPy3PX0AxlMlc+ZTZzUjcQLC1x0Glx/UnFMK7bHTUIRT/uzXcvD0VO8FlMYk1XfpZkXc28sK3FuQ5hn1TLmkLaVtoVP4nCbFh574P0LrWZbI0+7FlRR1udAt/U/fBlaaomyTL3jJdwJJNHQXZr+4uLWH+uJJuMxMy9LRhS08+XTWmJt2YdsNGU57ClTTNVwxvLDIJBUEFiwUXCEDYgm2/UYac/4dp83hEtNEqVRB1xABQ1up9/TGeChky/MRG7DRvseo2xodSVmJXF0Fayqqc1zSWrkjhDTMWYkE7+Zv3OOTxTACy04sd/Bf64600pQXXtj1LXaY9yCcIh2h84P4hyah4fWGur69agOxYQsVQdOgAxMZbHWqxcyTFTqNgD2xMc4JuwKRp8VbPmUFH8Q1+ZSwVhI6hxOFtf+Ug9P0w7ZkA2YR3A6xj/64mJjDPwaogH8XnbkUKX8LTTkj1Cgg+/+uMu4fq5Tm1bTueZF8JsrdAdXX3xMTFodxYnwOiU0UdXXSqo1AKT5MSRckee1/fCx+IkS0+SUVVGLSyag3kbd7YmJieH3xDP2srZY7S5QgbodJ+43wrz+N5i2+vWD9Lf6nExMbo+5lP1G0XODpWWZkubOy33P6Xt98NQYwhlToJQv0IJ/UYmJhMvvEjoCVUrpnrKD8wDH3tjjmlTKZRAH0xxOjADub9T54mJhortB8Gn1EZag4nfmMrJQ0mcppCrpqCo3Fh09MI/FFOtHxDUzwFlknEbOSdVyy3Y7+ZF/qcTEwkPcv78AxbZWjkkmyF6tpGWWruJNHhGrWBrAG2rc+nphxy+GKPhzOYI4xGiT02XWQkBotY1XF7XYm5NuuJiY7J7h5+C1xazQ8TZroZv8IsccdzfwFVBQ+Y98ZLlChKHiynA8Co1vPaQWxMTFYaf8E56h+z/8NKyeZ24cNzuWQ3//AM/9sFc8ApcoykQjRqp1diO50jc/fExMTj/sK/qfa/3FueuqA4cStr/mvvhbzBjUV8hk3Jtv36YmJi09Hnw2F6fL4EoXIDbnz9MCauFBVtDvp06vUYmJhRhckOmV1HQHExMTFCR//9k=", "bhima": "data:image/jpeg;base64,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", "nakul-sahadev": "data:image/jpeg;base64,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", "taos_left": "data:image/jpeg;base64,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", "taos_right": "data:image/jpeg;base64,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", "taos_split_cover": "data:image/jpeg;base64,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", "mindset & decoding": "data:image/jpeg;base64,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", "exam logic & mocks": "data:image/jpeg;base64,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", "failure & comeback": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgFBgcGBQgHBgcJCAgJDBMMDAsLDBgREg4THBgdHRsYGxofIywlHyEqIRobJjQnKi4vMTIxHiU2OjYwOiwwMTD/2wBDAQgJCQwKDBcMDBcwIBsgMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDD/wAARCAEEAMgDASIAAhEBAxEB/8QAHAAAAgMBAQEBAAAAAAAAAAAAAAIBAwQFBgcI/8QANhAAAgEDAgMGAwYHAQEAAAAAAAECAwQRITEFEkETIjJRYXEGI4EHFFKRocEkMzRicoKx0UL/xAAZAQEBAQEBAQAAAAAAAAAAAAAAAQQDAgX/xAAdEQEBAAIDAQEBAAAAAAAAAAAAAQIRAxIhMSJB/9oADAMBAAIRAxEAPwD4ahkiEhiCcEpAhkAIZEIZAQRgbAYAjBOCcBgCAJSKqzlOoqNKLlJ7pf8AANtvY1K8IzjKPJLqnlr6FNzGnQny805Y3fJt+pqqXH3Th3Z0p4qp4kodDmSup1eVVZc+PC3uvQLpY6kE0uZPOz6MbdaGGppFpLTOUFG4lB4k8x/4DTbggZYksoMFRCQYJwSAuCcEgAoEgAjQDMAKIjJBEZIASGSBDJEEDJAiUgBIkEiWgFwCQ2CUgIRp+G+F3HEuOUqFKcqaqzw59Uur/IztHs/sqoqpxitUaTdKm/pl4PHJeuNrpxY9s5HrrD7NuEu3c69Gddpaucnl+plufhHg9nCToWNOPrLV/qfQ6NWlTtn2lenDpyuaT/I87xf7vWo1JVK8adNdcnz8rk+lj138fJONWltGvOMKUUvRHkr63VGs0tnqj2PH7nhiuZxtrntGnjurJ5/idKNS2VaLzh4NXFbPrLzay+M9svkQ9h8BbR/h4ew7RqYyYJDAARgBkgwAoNDYDGgCNAM0AFERkREdIgEMkQhsACJQEoCSQROAIwCJwSkBGD332U8IuZ3FxcwmuyuaM6SUW04yi09/VZ/I8Gj6T9jfE4wr1rCo/BNV4eqfdkvzw/qcuXfTx24Nd/Rxz4R4pO4takFBVXOXaKMZycfw4e3vt9TV9oPCanC/g60p05t13PlqPbOmp9Tva9KEIujDnqN4jH1PnP2r8Wb4JGnVsa8J07hx+Y4rnX4lh6L3Mu7bG2SSWvnVbgsq1lbzs4VHJRfaYa7ze3XTBhvrGrQs6lK58XLn1PQ8B4jKnY1YThypP5be7icbi9wqnO5yS5njLeD1MsrlqvFwxk3HK5Ix0hjkXhx5YFaCNxQnN06MsqOi9R2jZj89Yc9drpU0GCzAJHp5JgjBY0RgBMA9hmgwBW0AzQAZ4jpCpDIglIbAIZFEJE4JwSkQCJwSkTgogEicDJALgvseJVuE3VO8tqrp1ab0a6+a9mZrivCjHvay6I5dxWnVfNJjWzevX6BrfElTi/wlG84JXjTuKvJFSk/Bl4kvRo4nxfCnCyzf8Qt1XqQalGNDmctnhOTy8tLX0Pn/AMFX1W2pVbanWUHXSnCNSWITknqs9HjGH6HqeN/GlGjZwtq/DHG4isPtqWv0ezXsY7hcbqPoYcss7V4yjJ29fmdVxTylBLC/IwcXuu1XInpnUr4jxGd3cyq8qi29ksYMEpOTxnc744+7rJln/IIKSkpQeGtUdqjNVaUZrqjm0qT8jXYS5ZzpP/JfuddOTVgMZGaBLACuJGB8BgBMENFmCGgK2AzQAY0OhUOiBkMhUOkAIZIhIZblEoklDJALgpvKs6UE4Lfr5GlIipGDpvtMcvXIHCm3OTbeWLU0iXzhFTl2cuaKe5TWjla6Io18ErTlOVBYenNHJrvK93ydnyzwumcowcEbjdOaWy6nbqVHjMqMnldGsEHmqkarb7rQ9ChLmUpLRHYcHUlhU4Qz1bz+iKLxU7ZbuVR+ehRnrVVThjot8dX5Ga2vJUarm4qWVj2XoV3E+aWE8qPXzfVlRB26PEKFTRy5H5S/9Naw1lNNeaPMltGvVovNKbj/AMA9FgMHNtuKN6V4f7R/8OhTqQqwU4SUovqQTggfBDRQjAlgBiiOkJEdAMhkKkOkBKHSIQ6AIodIhIdAVXFTsaMppZa29zlVHVuHzVZtpPY6HEv5CXnIw0uq+oEQhy7JJFNwsJs1YM92u4Ua/hpKU6sX5HakuVY5Iv6HD+G/6iaW+EeibWNNREYKrmsbJ9Ix0/M5N49XKo8439Tt3KjSo1JPxdPc8zfVeafIntv7iijut+Tz9CWorrkQlEVOmR1EWKLFsAlTRJLrqb+CVHzzpPZrmRz6nifpoauEzUL2HNpzJxA7uwrHFYCNAM0AGBIdIVDoIlDpCositAGSGSBIZBUpDEJEoDJxJdyC9TFHuyTN9/qqfuY5RKJRnvPAy9vReplunlNAX/DssXrT6xPStadGeT4LPkv4eqaPVw1ecr16CI5vG6vY0Um/U802223uzrfEdfnuezW0TkCqB4xCnHLHl3UQRT1lgM/Ma9Qt/Gxaj+Y2gB65ZEW08rRrVDpdwQD01GfPShP8STJZj4RXVW25H4qen0NoCvYAkAGJDIhDIIlFkREWxQDolBEnAVKGRGCQMfE5Y7P6soqJcqwTxefzacfKORZPMI+xRXJ4jh9NTLXeU2zRGEpVM5zHDWv7GWu+6wFsJct1B+TPWU6keRap531PH0ny1IteZ6Oxg5U1KTyIOFxKp2l5Ul/czMtSyth1pt/iYsF3iC+lHQW42Lqa7pVcgV0XgSfiZMHqRLcC3/4KtmWR8BW9wN3B58l5jpOLX13O3k83a1OxuKc3tGSbPR7rKAiQEMAMiGRER4hExLIiIeIFsRkJEdBUokNyUBxuLZd7y+UUTLSEV6Ifi84KunF99RxIqeqTXkih4aRMF3pVmvXKOgvAYOILFVPziBRQ/mx9z1NpiNGKfXoeXoaVYnobZuaSzjAR564XLXmvKTFh4jTxWn2V9VXRvKMsdyK20/CU3G5ZSfdKq+4FC3Je5AMC2n4SJLKClq8DNrzAqO/w6p2lnTbeqXK/ocJtM6nBJfJqQ8pZ/MDoMAlsAGWI8RIjoIZFkRYoZAOhkxYjoKZC1pShRnKKy1FtDEVJxpQc5vEVuB5iTnWk3mTz1wdCKSgvZIy1qke1k4JQi3lJ6v8AIvpOTbUubljpHL9c/uUXLwmTiS7tORqexm4hrRh7gY6TxUR6Ph/KqSqVNFFHnKKzUj7nV553SjRpaR6sgz8ZrRuLjtIpLTGhzzt3llCnZyUdZrvaHFe4F1GQV9iqDxIuq6xAzsFq8AADJcraenQlRj+LJbduFSvmEcaLm9X1Fkljuvl+gCuEVlc2GjXwmr2d1yZzGosfUx9n/ci6wWL2lrnvdAO7IAewAZ4jxK4lkXqEWIZIiI6AlDpiDIKdFN/y/c6vMsrH6lqMPF7iMKKpN96eunkByHHEtNvJm7YwKXfWIvGdzdnvMoZ+Ey37+TFepqbzEyX7+XFeoGSn4l6nZtKkaVNKEdWuhxqazNJanYo16drT5p4c3tFEG+nGNKi6ty8KS0j5nm60UqslF6Z09jfUlc3084eOhXd2MqNHnk8tbryAwbbFyeYFLHg9AK2APcALaUcd57MadWK0hHPqSoyUI6Zx+osqi6LAFby229zVwqHNeRfSKbMbZ1eCwxGpUa3xFAdFgLJgBQiyJWh4hFqHQkcjrOQHSJRBKCpRwuIS7S8qtrwvGTvZSWXsjz9aXaV5zxhSk3gCqljtYqUeu5ohPnm4x7z1bx0K6cc80tNFhDUFjvbMoveiMl+9IL3NmcmK/wDFH6gU0GlNZfL6nZtI2MFzSnGUv7jhGy2pqS1IO39+tYL+al7IzV+J2vLJLv5WNjL9zjLYR2UPMqME8a8uxEXhmivQ7NZRmZFS9WWUKakm5LTAjeYJfsaIJcqhr4c/+gRGbgsYbXqVykm8tLUJKS0zp0F5W+oA2ntHU7tpT7G3hT6pZfucrhtHtblN6xh3n+x2WBEmAsmAFaLIlcSyIQ6LIsrQ8QLEMhYjBS1v5M/8WcSKz7s7NzJQoVG/ws5VpUStXpiVSby/RbL/AKAtSOEorYlLCGa1Fkyh1sYb55qr2NsdjBePNZ+yApNdtNoyI2WnKt8r2INkaksZ54x/1Fy218xv2RdDVaKM1+o/K8dxRg/WJRz7qE21GKeXq23sjNWouNTkjq1jPodiFuk+ecnOXqLwyzV3VjTclGrWm4wbeE5Pwp+70+pKT3xzXb8tLXdipuPK3utDXcKdOpOnVi4Tg3GUZLDTXRmOb3Ams+VlMpN6BOTk8sajSnUeYwckmk8eoHY4fQ7C3XMu9LVl0gpx5YKOW8LdvUWYESYCSABkOiuLHTCHTLIvQqQ8WFWpjLYrTHTApvqc61rUhT8TWhxs1qdvGjUpTi4TclJrZNar9EegMvEny2reM5aQGHnUYa+IqTyxNXqxo7lFy0Rz7l5ryOgtjm1XmrJ+rAhbm6zw3jqYFuaqDeU0QdTsovph+aDlqR8M8ryZTTuJx8SyWqvF7poobtJpd7Qw1rnkUY0248ss58n0NNxUUYOWdDk1J80m/MDv8fuKfFqNDiFJP71KGLpLaUlpn3PPzlk28NrxhGrGo0opc2pirTVSpKcY8qb2OePnjpnZf0U6/CcfdNFjvPXzMtpZQuKEZ87i8tSOpThGlTUILEVse3NLEkTISTAWTASTAB4FiEgOgh0hkKhgpkOiuJZEBkZuJ/0j90aV6mbif9L/ALIDkDRF3ZMSi1PQ5r1bN83im35IwACNFCco7LJnHp1JU5ZiQdOncLHegWKrTxnGCi3uac1iS5ZD3EYuKxpqUZLmpKq/KPRGZ7mitjmxF5wUSwQKwXUA6gdThEvkTj5SybWzncGfeqx9EzotAKxJDsrmBXJgEgAtiOhIjxCHQyIix0wqYosSIjgZMAx6GXii/hP9kbEzHxZ/wi/yQHIZMSMkxZQV3iizEa7l/LXqzKQQSyUwb1AuoJTWGaXTl2bhJ917Mx0JYnjOMmh0nPxSb8gCqlGPLTSy95MzySgsbssccR0byK4KEXKereyApYLclsgDXwmWLrHnFnYZxOHvlvKfq8fodvoAkkVzRayuQFMgJkAFkR0wAIlMdN5AAqxNjJgADZMXFm+wgv7v2AAOV1GjuAFCXPgj7mcAIAAACVpqbYyajkAAI6rVJma4k5VXnpoAAVMAAC21eLmlj8SO7nQAAhsrkAAVTAAA/9k=", "interview & merit": "data:image/jpeg;base64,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"};

  var LOCAL_CHAR_FILES = {
    "atomic habits": "atomic_habits.jpg",
    "deep work": "deep_work.jpg",
    "wings of fire": "wings_of_fire.jpg",
    "money psychology": "money_psychology.jpg",
    "psychology of money": "money_psychology.jpg"
  };

  var LOCAL_TITLE_FILES = {
    "ramayana": "title_ramayana.jpg",
    "mahabharata": "title_mahabharata.jpg",
    "gita": "title_bhagavad_gita.jpg",
    "vedas": "title_4_vedas.jpg",
    "tenbooks": "title_10_books.jpg",
    "twoaspirants": "title_two_aspirants.jpg"
  };

  var TAOS_LIVE_COVER_STATE = "idle"; // idle | loading | ready | failed
  var TAOS_LIVE_COVER_URL = "";
  var TAOS_LIVE_COVER_WAITERS = [];

  function probeTaosLiveCoverOnce() {
    if (TAOS_LIVE_COVER_STATE !== "idle") return;
    TAOS_LIVE_COVER_STATE = "loading";
    var triedPng = false;
    var probe = new Image();
    probe.onload = function () {
      if (probe.naturalWidth > 0) {
        TAOS_LIVE_COVER_STATE = "ready";
        TAOS_LIVE_COVER_URL = probe.src;
        for (var i = 0; i < TAOS_LIVE_COVER_WAITERS.length; i++) {
          try { TAOS_LIVE_COVER_WAITERS[i](TAOS_LIVE_COVER_URL); } catch (_e) {}
        }
        TAOS_LIVE_COVER_WAITERS = [];
      } else {
        TAOS_LIVE_COVER_STATE = "failed";
        TAOS_LIVE_COVER_WAITERS = [];
      }
    };
    probe.onerror = function () {
      if (!triedPng) {
        triedPng = true;
        probe.src = "./two_aspirants_one_seat_cover.png";
      } else {
        TAOS_LIVE_COVER_STATE = "failed";
        TAOS_LIVE_COVER_WAITERS = [];
      }
    };
    probe.src = "./two_aspirants_one_seat_cover.jpg";
  }

  function applyTaosCoverImage(imgEl, onLiveLoaded) {
    var fallback = EMBEDDED_REAL_PHOTOS["taos_split_cover"] || "";
    imgEl.decoding = "sync";
    imgEl.loading = "eager";
    imgEl.onerror = null;

    // 1. INSTANT 0ms PAINT: Always show embedded cover FIRST (zero blank/loading frame!)
    if (TAOS_LIVE_COVER_STATE === "ready" && TAOS_LIVE_COVER_URL) {
      imgEl.src = TAOS_LIVE_COVER_URL;
      if (typeof onLiveLoaded === "function") onLiveLoaded();
      return;
    }
    if (fallback) imgEl.src = fallback;

    // 2. SILENT BACKGROUND UPGRADE: Swap seamlessly ONLY if external HD cover finishes loading
    if (TAOS_LIVE_COVER_STATE === "failed") return;
    TAOS_LIVE_COVER_WAITERS.push(function (liveUrl) {
      if (imgEl && liveUrl) {
        imgEl.src = liveUrl;
        if (typeof onLiveLoaded === "function") onLiveLoaded();
      }
    });
    probeTaosLiveCoverOnce();
  }

  var EMBLEM_CACHE = {};
  function getLuxuryBookEmblem(label, accentHex) {
    var k = String(label || "book").toLowerCase().trim();
    if (EMBLEM_CACHE[k]) return EMBLEM_CACHE[k];
    var c = document.createElement("canvas");
    c.width = 180; c.height = 180;
    var g = c.getContext("2d");
    var palettes = {
      "atomic habits":    ["#020c1b", "#0e7490", "#22d3ee", "#fbbf24"],
      "deep work":        ["#020617", "#1d4ed8", "#38bdf8", "#e0f2fe"],
      "wings of fire":    ["#1c0702", "#c2410c", "#fb923c", "#fde047"],
      "money psychology": ["#02140d", "#047857", "#fbbf24", "#fef08a"]
    };
    var pal = palettes[k] || ["#060c1f", accentHex || "#0f766e", "#38bdf8", "#fde047"];
    var bg = g.createRadialGradient(90, 74, 10, 90, 90, 118);
    bg.addColorStop(0, pal[1]); bg.addColorStop(0.6, pal[0]); bg.addColorStop(1, "#02040a");
    g.fillStyle = bg; g.fillRect(0, 0, 180, 180);
    g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(36, 28, 108, 124);
    g.strokeStyle = pal[2]; g.lineWidth = 2; g.strokeRect(38, 30, 104, 120);
    g.strokeStyle = pal[3]; g.lineWidth = 1; g.strokeRect(44, 36, 92, 108);
    g.save(); g.translate(90, 88);
    if (k.indexOf("atomic") !== -1) {
      for (var r = 0; r < 3; r++) { g.save(); g.rotate((r * Math.PI) / 3); g.strokeStyle = pal[2]; g.lineWidth = 2.4; g.beginPath(); g.ellipse(0, 0, 34, 13, 0, 0, Math.PI * 2); g.stroke(); g.restore(); }
      g.fillStyle = pal[3]; g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
    } else if (k.indexOf("deep") !== -1) {
      for (var rr = 34; rr >= 10; rr -= 12) { g.strokeStyle = rr === 10 ? pal[3] : pal[2]; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, rr, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
    } else if (k.indexOf("wings") !== -1) {
      var fl = g.createLinearGradient(0, -34, 0, 32); fl.addColorStop(0, "#ffffff"); fl.addColorStop(0.45, pal[3]); fl.addColorStop(1, "#ea580c");
      g.fillStyle = fl; g.beginPath(); g.moveTo(0, -34); g.quadraticCurveTo(22, -4, 14, 24); g.quadraticCurveTo(0, 12, -14, 24); g.quadraticCurveTo(-22, -4, 0, -34); g.fill();
    } else {
      g.strokeStyle = pal[2]; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.stroke();
      g.fillStyle = pal[3]; g.font = "900 28px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("\u20B9", 0, 2);
    }
    g.restore();
    var url = c.toDataURL("image/jpeg", 0.85);
    EMBLEM_CACHE[k] = url;
    return url;
  }

  var LIVE_CHAR_STATE = {}; // key -> { status: loading|ready|failed, url: "", waiters: [] }

  function applyBestCharacterPhoto(imgEl, charLabel, accentHex) {
    var k = String(charLabel || "").toLowerCase().trim();
    imgEl.decoding = "sync";
    imgEl.loading = "eager";
    imgEl.onerror = null;

    // 1. Embedded Base64 portrait -> 0ms INSTANT display!
    if (EMBEDDED_REAL_PHOTOS[k]) {
      imgEl.src = EMBEDDED_REAL_PHOTOS[k];
      return;
    }

    // 2. Luxury Canvas Emblem -> 0ms INSTANT display (ZERO black loading squares!)
    var fallbackUrl = getLuxuryBookEmblem(charLabel, accentHex);
    var st = LIVE_CHAR_STATE[k];
    if (st && st.status === "ready" && st.url) {
      imgEl.src = st.url;
      return;
    }
    imgEl.src = fallbackUrl;
    if (st && st.status === "failed") return;

    // 3. Silent one-time background probe for optional ./mkb_chars/ custom photo
    if (!st) {
      st = LIVE_CHAR_STATE[k] = { status: "loading", url: "", waiters: [] };
      var slug = LOCAL_CHAR_FILES[k] || (k.replace(/[^a-z0-9]+/g, "_") + ".jpg");
      var triedPng = false;
      var probe = new Image();
      probe.onload = function () {
        if (probe.naturalWidth > 0) {
          st.status = "ready";
          st.url = probe.src;
          for (var w = 0; w < st.waiters.length; w++) {
            try { st.waiters[w].src = st.url; } catch (_e) {}
          }
          st.waiters = [];
        } else {
          st.status = "failed";
          st.waiters = [];
        }
      };
      probe.onerror = function () {
        if (!triedPng) {
          triedPng = true;
          probe.src = "./mkb_chars/" + slug.replace(/\.jpg$/, ".png");
        } else {
          st.status = "failed";
          st.waiters = [];
        }
      };
      probe.src = "./mkb_chars/" + slug;
    }
    st.waiters.push(imgEl);
  }

  /* ============================================================================
     PART 3: BOOK THEMES + UNIVERSAL ATOMIC-HABITS PARITY + SCROLL LOCK
     ============================================================================ */
  var BOOK_THEMES = [
    {
      id: "tenbooks",
      keys: ["10 books that change", "10 book that change", "ten books that change", "10 books"],
      displayName: "10 BOOKS THAT CHANGE U",
      badge: "AURORA LIBRARY \u2022 10 LIFE-CHANGING WORLDS",
      subtitle: "Atomic Habits, Deep Work, Wings of Fire & 7 More",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.07em",
      bg: "#050716", grad: ["#38bdf8", "#fde047", "#c084fc"], extrude1: "#312e81", extrude2: "#0f172a",
      accent1: "#0ea5e9", accent2: "#fbbf24", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.75)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(250,204,21,0.9)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fde047", "#38bdf8", "#c084fc"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      faceB1: "#0f766e", faceB2: "#1e3a8a",
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "ramayana",
      keys: ["ramayana", "valmiki"], aliases: ["ramayana", "valmiki_ramayana", "ramayan", "0"],
      displayName: "RAMAYANA", badge: "GOLDEN DIYA DAWN \u2022 VALMIKI ITIHASA",
      subtitle: "50 Sacred Lessons of Dharma & Grace",
      world: "goldrain", layout: "sn-layout-royal", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#130702", grad: ["#ff7b00", "#ffe066", "#ffaa00"], extrude1: "#9a3412", extrude2: "#431407",
      accent1: "#ff9933", accent2: "#ffd700", accentHi: "#fff7cc",
      glowCore: "rgba(255,232,130,0.75)", glowMid: "rgba(255,136,0,0.36)", shadow1: "rgba(255,187,0,0.92)", border: "rgba(255,215,0,0.65)",
      palette: ["#fff7cc", "#ffd700", "#ff9933", "#ff5e00"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      faceB1: "#ea580c", faceB2: "#9a3412",
      chars: ["Shri Ram", "Mata Sita", "Lakshman", "Hanuman"]
    },
    {
      id: "mahabharata",
      keys: ["mahabharata", "vyasa"], aliases: ["mahabharata", "mahabharat", "vyasa_mahabharata", "1"],
      displayName: "MAHABHARATA", badge: "KURUKSHETRA FIRESTORM \u2022 VYASA EPIC",
      subtitle: "50 Epic Lessons of Strategy & Truth",
      world: "firestorm", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.07em",
      bg: "#140307", grad: ["#ff1e42", "#ff9100", "#ffd54f"], extrude1: "#881337", extrude2: "#3b0712",
      accent1: "#ff2e4c", accent2: "#ffb703", accentHi: "#ffe6cc",
      glowCore: "rgba(255,195,77,0.72)", glowMid: "rgba(239,35,60,0.38)", shadow1: "rgba(255,68,68,0.92)", border: "rgba(255,183,3,0.65)",
      palette: ["#ffe6cc", "#ffd54f", "#ff6b35", "#ff1e42"], chimeHz: [440.0, 554.37, 659.25, 880.0],
      faceB1: "#be123c", faceB2: "#7f1d1d",
      chars: ["Yudhishthira", "Bhima", "Arjuna", "Nakul-Sahadev"]
    },
    {
      id: "gita",
      keys: ["bhagavad gita", "gita", "shrimad"], aliases: ["gita", "bhagavad_gita", "bhagavad-gita", "bhagavadgita", "shrimad_bhagavad_gita", "2"],
      displayName: "BHAGAVAD GITA", badge: "COSMIC GALAXY \u2022 DIVYA YOGESHVARA",
      subtitle: "50 Timeless Lessons of Karma & Clarity",
      world: "galaxy", layout: "sn-layout-zen", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#03081a", grad: ["#00e5ff", "#7dd3fc", "#ffd700"], extrude1: "#1d4ed8", extrude2: "#0f172a",
      accent1: "#00d4ff", accent2: "#ffd700", accentHi: "#e0f7ff",
      glowCore: "rgba(186,244,255,0.75)", glowMid: "rgba(0,180,255,0.36)", shadow1: "rgba(0,212,255,0.92)", border: "rgba(56,189,248,0.66)",
      palette: ["#ffffff", "#00f0ff", "#38bdf8", "#ffd700"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      faceB1: "#0f766e", faceB2: "#0c4a6e",
      chars: ["Shri Krishna", "Arjuna", "Sanjay", "Ved Vyas"]
    },
    {
      id: "vedas",
      keys: ["chaturveda", "vedas", "4 vedas", "rigveda"], aliases: ["vedas", "4vedas", "four_vedas", "four-vedas", "chaturveda", "veda", "3"],
      displayName: "4 VEDAS", badge: "HIMALAYAN SNOWFALL \u2022 VEDIC SHRUTI",
      subtitle: "50 Sacred Hymns of Pure Knowledge",
      world: "snowfall", layout: "sn-layout-glass", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#071324", grad: ["#e0f2fe", "#fef08a", "#fbbf24"], extrude1: "#475569", extrude2: "#0f172a",
      accent1: "#bae6fd", accent2: "#fde047", accentHi: "#f8fafc",
      glowCore: "rgba(248,250,252,0.76)", glowMid: "rgba(125,211,252,0.36)", shadow1: "rgba(186,230,253,0.92)", border: "rgba(224,242,254,0.65)",
      palette: ["#ffffff", "#e0f2fe", "#bae6fd", "#fef08a"], chimeHz: [493.88, 622.25, 739.99, 987.77],
      faceB1: "#b45309", faceB2: "#78350f",
      chars: ["Rigveda", "Yajurveda", "Samaveda", "Atharvaveda"]
    },
    {
      id: "twoaspirants",
      keys: ["two aspirants", "one seat", "aspirant masterbook", "two_aspirants_one_seat"], aliases: ["twoaspirants", "two_aspirants_one_seat"],
      displayName: "TWO ASPIRANTS, ONE SEAT", badge: "ORIGINAL FLAGSHIP \u2022 50 EXAM-WINNING LAWS",
      subtitle: "Mindset, Logic, Comeback & Final Merit",
      world: "goldrain", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.07em",
      bg: "#090d1a", grad: ["#f5c542", "#fef08a", "#f59e0b"], extrude1: "#92400e", extrude2: "#1e1b4b",
      accent1: "#f5c542", accent2: "#fde047", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.78)", glowMid: "rgba(245,197,66,0.38)", shadow1: "rgba(245,197,66,0.92)", border: "rgba(245,197,66,0.72)",
      palette: ["#ffffff", "#fef08a", "#f5c542", "#f59e0b"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      faceB1: "#b45309", faceB2: "#0f172a", isCoverFace: true,
      chars: ["Mindset & Decoding", "Exam Logic & Mocks", "Failure & Comeback", "Interview & Merit"]
    },
    {
      id: "atomic", keys: ["atomic habits", "atomic"], displayName: "ATOMIC HABITS",
      badge: "QUANTUM ORBITAL MATRIX • 1% DAILY", subtitle: "Tiny Changes, Remarkable Results • James Clear",
      world: "quantum", layout: "sn-layout-cyber", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#020b14", grad: ["#00f5d4", "#38bdf8", "#c084fc"], extrude1: "#0f766e", extrude2: "#042f2e",
      accent1: "#00f5d4", accent2: "#00bbf9", accentHi: "#ccfbf1",
      glowCore: "rgba(167,243,208,0.72)", glowMid: "rgba(0,187,249,0.36)", shadow1: "rgba(0,245,212,0.92)", border: "rgba(0,245,212,0.65)",
      palette: ["#ffffff", "#00f5d4", "#00bbf9", "#c084fc"], chimeHz: [523.25, 698.46, 880.0, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "deepwork", keys: ["deep work"], displayName: "DEEP WORK",
      badge: "MIDNIGHT MONSOON RAIN • LASER FOCUS", subtitle: "Rules for Focused Success • Cal Newport",
      world: "rain", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.12em",
      bg: "#030a18", grad: ["#7dd3fc", "#38bdf8", "#818cf8"], extrude1: "#1e3a8a", extrude2: "#090f24",
      accent1: "#38bdf8", accent2: "#818cf8", accentHi: "#e0f2fe",
      glowCore: "rgba(224,242,254,0.72)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(56,189,248,0.92)", border: "rgba(125,211,252,0.65)",
      palette: ["#ffffff", "#bae6fd", "#38bdf8", "#818cf8"], chimeHz: [440.0, 587.33, 739.99, 880.0],
      chars: ["Deep Work", "Atomic Habits", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "frog", keys: ["eat that frog", "frog"], displayName: "EAT THAT FROG!",
      badge: "TROPICAL THUNDERSTORM • ACTION BOLT", subtitle: "Beat Procrastination Instantly • Brian Tracy",
      world: "thunder", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.06em",
      bg: "#03120b", grad: ["#00ff87", "#a3e635", "#22c55e"], extrude1: "#065f46", extrude2: "#022c22",
      accent1: "#00ff87", accent2: "#bef264", accentHi: "#ecfccb",
      glowCore: "rgba(217,249,157,0.72)", glowMid: "rgba(16,185,129,0.36)", shadow1: "rgba(0,255,135,0.92)", border: "rgba(134,239,172,0.65)",
      palette: ["#ffffff", "#d9f99d", "#00ff87", "#10b981"], chimeHz: [554.37, 698.46, 830.61, 1108.73],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "7habits", keys: ["7 habits", "seven habits", "highly effective"], displayName: "THE 7 HABITS",
      badge: "ARCTIC AURORA & SNOWFALL • MASTERY", subtitle: "Highly Effective Leadership • Stephen Covey",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#06081a", grad: ["#c084fc", "#fde047", "#38bdf8"], extrude1: "#581c87", extrude2: "#1e1b4b",
      accent1: "#c084fc", accent2: "#fbbf24", accentHi: "#fef3c7",
      glowCore: "rgba(254,243,199,0.72)", glowMid: "rgba(168,85,247,0.36)", shadow1: "rgba(192,132,252,0.92)", border: "rgba(251,191,36,0.64)",
      palette: ["#ffffff", "#fbbf24", "#c084fc", "#38bdf8"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "subconscious", keys: ["subconscious mind", "subconscious"], displayName: "POWER OF SUBCONSCIOUS MIND",
      badge: "BIOLUMINESCENT OCEAN • DEEP MIND", subtitle: "Unlock Infinite Inner Power • Joseph Murphy",
      world: "ocean", layout: "sn-layout-zen", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#08041a", grad: ["#f472b6", "#c084fc", "#67e8f9"], extrude1: "#701a75", extrude2: "#2e1065",
      accent1: "#e879f9", accent2: "#67e8f9", accentHi: "#fae8ff",
      glowCore: "rgba(250,232,255,0.72)", glowMid: "rgba(217,70,239,0.36)", shadow1: "rgba(232,121,249,0.92)", border: "rgba(240,171,252,0.65)",
      palette: ["#ffffff", "#f5d0fe", "#e879f9", "#67e8f9"], chimeHz: [493.88, 659.25, 783.99, 987.77],
      chars: ["Deep Work", "Atomic Habits", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "mindset", keys: ["mindset"], displayName: "MINDSET",
      badge: "EMERALD FIREFLY FOREST • GROWTH", subtitle: "The New Psychology of Success • Carol Dweck",
      world: "fireflies", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.14em",
      bg: "#031214", grad: ["#2dd4bf", "#a7f3d0", "#38bdf8"], extrude1: "#115e59", extrude2: "#042f2e",
      accent1: "#2dd4bf", accent2: "#a7f3d0", accentHi: "#ccfbf1",
      glowCore: "rgba(204,251,241,0.72)", glowMid: "rgba(20,184,166,0.36)", shadow1: "rgba(45,212,191,0.92)", border: "rgba(94,234,212,0.65)",
      palette: ["#ffffff", "#fef08a", "#2dd4bf", "#38bdf8"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "wingsoffire", keys: ["wings of fire", "kalam"], displayName: "WINGS OF FIRE",
      badge: "DESERT LAUNCHPAD & AGNI SANDSTORM", subtitle: "Ignite Your Dreams • Dr. A.P.J. Abdul Kalam",
      world: "desert", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.08em",
      bg: "#160902", grad: ["#ff5400", "#ffbe0b", "#fde68a"], extrude1: "#9a3412", extrude2: "#431407",
      accent1: "#ff6d00", accent2: "#ffbe0b", accentHi: "#fff3cc",
      glowCore: "rgba(255,230,128,0.74)", glowMid: "rgba(255,77,0,0.40)", shadow1: "rgba(255,94,0,0.94)", border: "rgba(255,190,11,0.65)",
      palette: ["#fff7cc", "#ffbe0b", "#fb923c", "#ff5400"], chimeHz: [440.0, 554.37, 659.25, 880.0],
      chars: ["Wings of Fire", "Atomic Habits", "Deep Work", "Money Psychology"]
    },
    {
      id: "ikigai", keys: ["ikigai"], displayName: "IKIGAI",
      badge: "SAKURA PETAL SNOWFALL • ZEN DAWN", subtitle: "Japanese Secret to Purposeful Life",
      world: "sakura", layout: "sn-layout-zen", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.16em",
      bg: "#17060d", grad: ["#fda4af", "#f472b6", "#fde68a"], extrude1: "#9f1239", extrude2: "#4c0519",
      accent1: "#fb7185", accent2: "#fde68a", accentHi: "#ffe4e6",
      glowCore: "rgba(255,228,230,0.74)", glowMid: "rgba(244,114,182,0.38)", shadow1: "rgba(251,113,133,0.92)", border: "rgba(253,164,175,0.65)",
      palette: ["#ffffff", "#ffe4e6", "#fda4af", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "money", keys: ["psychology of money", "money psych", "money"], displayName: "THE PSYCHOLOGY OF MONEY",
      badge: "24K GOLD RAIN • WEALTH VAULT", subtitle: "Timeless Lessons on Wealth • Morgan Housel",
      world: "goldrain", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#05120c", grad: ["#fbbf24", "#fef08a", "#34d399"], extrude1: "#854d0e", extrude2: "#064e3b",
      accent1: "#fbbf24", accent2: "#10b981", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.74)", glowMid: "rgba(234,179,8,0.38)", shadow1: "rgba(250,204,21,0.92)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fef08a", "#fbbf24", "#34d399"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      chars: ["Money Psychology", "Atomic Habits", "Deep Work", "Wings of Fire"]
    },
    {
      id: "winfriends", keys: ["win friends", "influence people", "carnegie"], displayName: "HOW TO WIN FRIENDS",
      badge: "GOLDEN DESERT SUNSET • CHARISMA", subtitle: "Master Human Connection • Dale Carnegie",
      world: "desert", layout: "sn-layout-royal", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#18080a", grad: ["#fb923c", "#fde047", "#f43f5e"], extrude1: "#9a3412", extrude2: "#4c0519",
      accent1: "#fb923c", accent2: "#f43f5e", accentHi: "#ffedd5",
      glowCore: "rgba(255,237,213,0.74)", glowMid: "rgba(251,146,60,0.38)", shadow1: "rgba(251,146,60,0.92)", border: "rgba(253,186,116,0.65)",
      palette: ["#ffffff", "#fef08a", "#fb923c", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    },
    {
      id: "richdad", keys: ["rich dad", "poor dad", "kiyosaki"], displayName: "RICH DAD POOR DAD",
      badge: "ROYAL PENTHOUSE RAIN • CASHFLOW", subtitle: "Financial Freedom Blueprint • Robert Kiyosaki",
      world: "rain", layout: "sn-layout-plaque", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#0e051a", grad: ["#c084fc", "#facc15", "#fef08a"], extrude1: "#6b21a8", extrude2: "#2e1065",
      accent1: "#a855f7", accent2: "#eab308", accentHi: "#f3e8ff",
      glowCore: "rgba(254,240,138,0.74)", glowMid: "rgba(168,85,247,0.38)", shadow1: "rgba(168,85,247,0.92)", border: "rgba(234,179,8,0.65)",
      palette: ["#ffffff", "#fef08a", "#eab308", "#c084fc"], chimeHz: [493.88, 622.25, 739.99, 987.77],
      chars: ["Money Psychology", "Atomic Habits", "Deep Work", "Wings of Fire"]
    }
  ];

  var FALLBACK_WORLDS = ["snowfall", "rain", "desert", "galaxy", "sakura", "fireflies", "aurora", "quantum", "goldrain", "thunder", "ocean", "firestorm"];
  var FALLBACK_LAYOUTS = ["sn-layout-royal", "sn-layout-cyber", "sn-layout-zen", "sn-layout-plaque", "sn-layout-slash", "sn-layout-glass"];

  var BODY_LOCKED = false;

  function findVisibleNativeBookOverlays() {
    var found = [];
    var vw = window.innerWidth || 360;
    var vh = window.innerHeight || 640;
    var els = document.querySelectorAll("div, section");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.id === "snMkbPortalRootV6" || el.id === "snTaosModalRoot" || el.id === "snAllBooksRoot" || el.id === "snWordDictPopup") continue;
      if (el.closest && (el.closest("#snMkbPortalRootV6") || el.closest("#snTaosModalRoot") || el.closest("#snAllBooksRoot") || el.closest("#snWordDictPopup"))) continue;
      var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (!cs || cs.position !== "fixed" || cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) continue;
      var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (!r || r.width < vw * 0.85 || r.height < vh * 0.65) continue;
      // Never treat the main page container or anything containing the Rubik cube as a modal overlay!
      if (el.querySelector && el.querySelector(".sn-v6-cube-stage")) continue;
      var txt = el.textContent || "";
      if (
        txt.indexOf("5 Key Benefits") !== -1 || txt.indexOf("50 Key Lessons") !== -1 ||
        txt.indexOf("All 50 Stories") !== -1 || txt.indexOf("Lesson #") !== -1 ||
        txt.indexOf("50 Stories") !== -1 || (txt.indexOf("Atomic Habits") !== -1 && txt.indexOf("Deep Work") !== -1)
      ) {
        found.push(el);
      }
    }
    return found;
  }

  /* Universal Atomic-Habits A-to-Z Parity Normalizer across ALL Native Books! */
  function enhanceNativeBookModals() {
    var overlays = findVisibleNativeBookOverlays();

    // Clean stale .sn-native-opaque-overlay from any element that is NO LONGER an active modal!
    var prevOvs = document.querySelectorAll(".sn-native-opaque-overlay");
    for (var p = 0; p < prevOvs.length; p++) {
      if (overlays.indexOf(prevOvs[p]) === -1) {
        prevOvs[p].classList.remove("sn-native-opaque-overlay");
      }
    }

    for (var i = 0; i < overlays.length; i++) {
      var ov = overlays[i];
      // Only add opaque backdrop if this overlay actually has visible inner content
      var shell = ov.firstElementChild;
      if (!shell || (ov.textContent || "").trim().length < 20) {
        ov.classList.remove("sn-native-opaque-overlay");
        continue;
      }
      ov.classList.add("sn-native-opaque-overlay");

      // Unify modal shell, emerald header, gold bar & coral X across ALL books
      if (shell.tagName === "DIV") {
        shell.classList.add("sn-ah-univ-shell");
        var head = shell.firstElementChild;
        if (head && head.querySelector && head.querySelector("button")) {
          head.classList.add("sn-ah-univ-head");
          var hBtns = head.querySelectorAll("button");
          for (var hb = 0; hb < hBtns.length; hb++) {
            var xt = String(hBtns[hb].textContent || "").trim();
            if (xt === "\u00D7" || xt === "X" || xt === "\u2715" || xt === "\u2716") {
              hBtns[hb].classList.add("sn-ah-univ-xbtn");
            }
          }
        }
      }

      // Unify Lesson H1 typography to match Atomic Habits
      var headings = ov.querySelectorAll("h1, h2");
      for (var hi = 0; hi < headings.length; hi++) {
        var ht = String(headings[hi].textContent || "").trim();
        if (ht.length >= 6 && ht.length <= 120 && ht.indexOf("50 Key Lessons") === -1 && ht.indexOf("5 Key Benefits") === -1 && ht.indexOf("10 Books") === -1) {
          headings[hi].classList.add("sn-ah-univ-h1");
        }
      }

      // Attach touch-accurate Double-Tap English Word Lookup on every native lesson!
      if (ov.getAttribute("data-sn-dt-bound") !== "1" && ((ov.textContent || "").indexOf("Lesson #") !== -1 || (ov.textContent || "").indexOf("All 50") !== -1)) {
        ov.setAttribute("data-sn-dt-bound", "1");
        attachDoubleTapWordLookup(ov);
      }

      // Inject "📚 All Books" pill cleanly next to "← 5 Benefits" / "← All 50 Stories" if missing
      if (!ov.querySelector(".sn-injected-allbooks-btn")) {
        var btns = ov.querySelectorAll("button, a");
        var hasAllBooksAlready = false;
        var anchorBtn = null;
        for (var b = 0; b < btns.length; b++) {
          var t = String(btns[b].textContent || "").replace(/[\uFE0E\uFE0F]/g, "").replace(/\s+/g, " ").trim();
          if (/\ball\s+(?:\d+\s+)?(?:books|granthas)\b/i.test(t)) { hasAllBooksAlready = true; break; }
          if (!anchorBtn && (/5\s+benefits/i.test(t) || /all\s+50/i.test(t) || /back/i.test(t))) {
            anchorBtn = btns[b];
          }
        }
        if (!hasAllBooksAlready && anchorBtn && anchorBtn.parentElement) {
          var abBtn = document.createElement("button");
          abBtn.type = "button";
          abBtn.className = "sn-injected-allbooks-btn";
          abBtn.textContent = "\uD83D\uDCDA All Books";
          abBtn.addEventListener("click", function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
            openUniversalAllBooksModal();
          });
          anchorBtn.parentElement.insertBefore(abBtn, anchorBtn.nextSibling);
        }
      }
    }
    return overlays.length > 0;
  }

  function syncBackgroundScrollLock() {
    var taosOpen = !!(TAOS_MODAL && TAOS_MODAL.classList.contains("sn-open"));
    var abOpen = !!(ALL_BOOKS_MODAL && ALL_BOOKS_MODAL.classList.contains("sn-open"));
    var dictOpen = !!(WORD_DICT_MODAL && WORD_DICT_MODAL.classList.contains("sn-open"));
    var portalOpen = !!(PORTAL_EL && PORTAL_EL.classList.contains("sn-active"));
    var nativeOpen = enhanceNativeBookModals();
    var shouldLock = taosOpen || abOpen || dictOpen || portalOpen || nativeOpen;

    if (shouldLock && !BODY_LOCKED) {
      BODY_LOCKED = true;
      document.documentElement.classList.add("sn-modal-lock");
      document.body.classList.add("sn-modal-lock");
    } else if (!shouldLock && BODY_LOCKED) {
      BODY_LOCKED = false;
      document.documentElement.classList.remove("sn-modal-lock");
      document.body.classList.remove("sn-modal-lock");
    }
    // Always clear any leftover inline body.style.top from older cached versions
    if (document.body && document.body.style.top) document.body.style.top = "";
  }

  function cleanBookDisplayTitle(str) {
    return String(str || "")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/^(?:open|read|start|explore|view|launch|unlock)\s+/i, "")
      .replace(/\(\s*\d+\s*(?:lessons?|parts?|chapters?|stories?|mins?|pages?)\s*\)/gi, "")
      .replace(/[→➜➔➤▶►★✦✨🔥📚📖🏆💎⚡🔒🔓]/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function resolveBookTheme(rawTitle, rawHint) {
    var hay = (String(rawTitle || "") + " " + String(rawHint || "")).toLowerCase();
    for (var i = 0; i < BOOK_THEMES.length; i++) {
      var t = BOOK_THEMES[i];
      for (var k = 0; k < t.keys.length; k++) {
        if (hay.indexOf(t.keys[k]) !== -1) {
          var ct = cleanBookDisplayTitle(rawTitle);
          return Object.assign({}, t, {
            displayName: (ct && ct.length >= 4 && ct.length <= 42) ? ct.toUpperCase() : t.displayName
          });
        }
      }
    }
    var s = (cleanBookDisplayTitle(rawTitle) || String(rawHint || "KNOWLEDGE")).toUpperCase();
    var h = 0;
    for (var j = 0; j < s.length; j++) h = ((h << 5) - h + s.charCodeAt(j)) | 0;
    var ah = Math.abs(h);
    var hue1 = ah % 360, hue2 = (hue1 + 52) % 360;
    var world = FALLBACK_WORLDS[ah % FALLBACK_WORLDS.length];
    return {
      id: "custom_" + ah,
      displayName: s.slice(0, 42),
      badge: world.toUpperCase() + " REALM \u2022 SPECIAL EDITION",
      subtitle: "Mind & Knowledge Booster \u2022 Original Edition",
      world: world, layout: FALLBACK_LAYOUTS[(ah >> 3) % FALLBACK_LAYOUTS.length],
      font: 'Georgia, serif', fontStyle: "normal", tracking: "0.07em",
      bg: "hsl(" + hue1 + ",42%,6%)",
      grad: ["hsl(" + hue1 + ",95%,60%)", "hsl(" + hue2 + ",98%,74%)", "hsl(" + hue1 + ",92%,64%)"],
      extrude1: "hsl(" + hue1 + ",75%,26%)", extrude2: "hsl(" + hue1 + ",70%,12%)",
      accent1: "hsl(" + hue1 + ",95%,60%)", accent2: "hsl(" + hue2 + ",95%,66%)", accentHi: "hsl(" + hue2 + ",100%,92%)",
      glowCore: "hsla(" + hue2 + ",100%,82%,0.72)", glowMid: "hsla(" + hue1 + ",95%,55%,0.36)",
      shadow1: "hsla(" + hue1 + ",95%,58%,0.92)", border: "hsla(" + hue2 + ",95%,70%,0.64)",
      palette: ["#ffffff", "hsl(" + hue2 + ",100%,84%)", "hsl(" + hue1 + ",95%,62%)", "hsl(" + hue2 + ",92%,58%)"],
      chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"]
    };
  }

  /* ============================================================================
     PART 4: EXACT ATOMIC-HABITS-PARITY 0ms NATIVE TRILINGUAL READER
     (Real EN + Real हिंदी + Real Hinglish embedded in aspirant_masterbook_50.json)
     ============================================================================ */
  var TAOS_DATA = null;
  var TAOS_FETCHING = null;
  var TAOS_MODAL = null;
  var WORD_DICT_MODAL = null;
  var ALL_BOOKS_MODAL = null;

  var TAOS_STORE_KEY = "sn_taos_done_v1";
  var TAOS_PREF_KEY = "sn_taos_prefs_v75";

  var TAOS_FILTER_MODE = "ALL"; // ALL | UNREAD | READ
  var TAOS_SEARCH_Q = "";
  var TAOS_CURRENT_LESSON = 1;
  var TAOS_PREFS = loadTaosPrefs();

  function loadTaosPrefs() {
    try {
      var p = JSON.parse(window.localStorage.getItem(TAOS_PREF_KEY) || "{}");
      return {
        lang: (p.lang === "en" || p.lang === "hi" || p.lang === "hinglish") ? p.lang : "en",
        theme: (p.theme === "light" || p.theme === "sepia" || p.theme === "dark") ? p.theme : "light",
        fontSize: (typeof p.fontSize === "number" && p.fontSize >= 13 && p.fontSize <= 24) ? p.fontSize : 16.5
      };
    } catch (_e) {
      return { lang: "en", theme: "light", fontSize: 16.5 };
    }
  }

  function saveTaosPrefs() {
    try { window.localStorage.setItem(TAOS_PREF_KEY, JSON.stringify(TAOS_PREFS)); } catch (_e) {}
  }

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadTaosDoneMap() {
    try {
      var parsed = JSON.parse(window.localStorage.getItem(TAOS_STORE_KEY) || "{}");
      return (parsed && typeof parsed === "object") ? parsed : {};
    } catch (_e) { return {}; }
  }

  function saveTaosDoneMap(map) {
    try { window.localStorage.setItem(TAOS_STORE_KEY, JSON.stringify(map)); } catch (_e) {}
    refreshAllTenBooksTopCardsProgress();
  }

  function countTaosDone(map) {
    var c = 0;
    for (var k in map) { if (map[k]) c++; }
    return c;
  }

  function prefetchTaosJson() {
    if (TAOS_DATA) return Promise.resolve(TAOS_DATA);
    if (TAOS_FETCHING) return TAOS_FETCHING;
    TAOS_FETCHING = fetch("./aspirant_masterbook_50.json?v=82", { cache: "no-cache" })
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (json) { TAOS_DATA = json; return json; })
      .catch(function (err) { TAOS_FETCHING = null; throw err; });
    return TAOS_FETCHING;
  }

  function resolveLocalizedLesson(baseLs, lang) {
    if (lang === "en" && baseLs.en && baseLs.en.title) return Object.assign({}, baseLs, baseLs.en);
    if (lang === "hi" && baseLs.hi && baseLs.hi.title) return Object.assign({}, baseLs, baseLs.hi);
    return baseLs;
  }

  /* ---- REAL TEXT-TO-SPEECH (LISTEN BUTTON) ---- */
  var TTS_ACTIVE = false;
  function stopLessonSpeech() {
    TTS_ACTIVE = false;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_e) {}
    var btn = document.querySelector("#snTaosModalRoot .sn-ah-listen-btn");
    if (btn) { btn.classList.remove("sn-playing"); btn.textContent = "\uD83C\uDFA7 Listen"; }
  }

  function toggleLessonSpeech(textToRead, lang) {
    if (!window.speechSynthesis) { alert("Audio Listen is browser mein supported nahi hai."); return; }
    if (TTS_ACTIVE) { stopLessonSpeech(); return; }
    try { window.speechSynthesis.cancel(); } catch (_e) {}
    var ut = new SpeechSynthesisUtterance(textToRead);
    ut.lang = (lang === "en") ? "en-IN" : "hi-IN";
    ut.rate = 0.96;
    TTS_ACTIVE = true;
    var btn = document.querySelector("#snTaosModalRoot .sn-ah-listen-btn");
    if (btn) { btn.classList.add("sn-playing"); btn.textContent = "\u23F9 Stop"; }
    ut.onend = stopLessonSpeech;
    ut.onerror = stopLessonSpeech;
    window.speechSynthesis.speak(ut);
  }

  /* ---- TOUCH-ACCURATE DOUBLE-TAP WORD LOOKUP + REAL PHOTO + HINGLISH MEANING ---- */
  function translateWordToHindiLive(word) {
    var url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=hi&dt=t&dt=rm&q=" + encodeURIComponent(word);
    return fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (arr) {
        if (!Array.isArray(arr) || !Array.isArray(arr[0])) return { hi: "", hinglish: "" };
        var hi = (arr[0][0] && arr[0][0][0]) ? String(arr[0][0][0]).trim() : "";
        var rom = (arr[0][1] && arr[0][1][2]) ? String(arr[0][1][2]).trim() : "";
        return { hi: hi, hinglish: rom };
      })
      .catch(function () { return { hi: "", hinglish: "" }; });
  }

  function extractEnglishWordAtPoint(clientX, clientY) {
    try {
      var sel = window.getSelection ? String(window.getSelection() || "").trim() : "";
      if (sel && /^[A-Za-z-]{2,28}$/.test(sel)) return sel;
      var range = null;
      if (document.caretRangeFromPoint) {
        range = document.caretRangeFromPoint(clientX, clientY);
      } else if (document.caretPositionFromPoint) {
        var pos = document.caretPositionFromPoint(clientX, clientY);
        if (pos && pos.offsetNode) { range = document.createRange(); range.setStart(pos.offsetNode, pos.offset); }
      }
      if (!range || !range.startContainer || range.startContainer.nodeType !== 3) return "";
      var txt = range.startContainer.textContent || "";
      var idx = range.startOffset, left = idx, right = idx;
      while (left > 0 && /[A-Za-z-]/.test(txt.charAt(left - 1))) left--;
      while (right < txt.length && /[A-Za-z-]/.test(txt.charAt(right))) right++;
      var w = txt.slice(left, right).replace(/^-+|-+$/g, "");
      return (w.length >= 2 && w.length <= 28) ? w : "";
    } catch (_e) { return ""; }
  }

  function ensureWordDictModal() {
    if (WORD_DICT_MODAL && document.body.contains(WORD_DICT_MODAL)) return WORD_DICT_MODAL;
    var el = document.createElement("div");
    el.id = "snWordDictPopup";
    el.innerHTML = ''
      + '<div class="sn-wd-card" role="dialog" aria-modal="true">'
      +   '<div class="sn-wd-head">'
      +     '<strong class="sn-wd-word">Word Lookup</strong>'
      +     '<button type="button" class="sn-ah-xbtn sn-wd-close" style="width:28px;height:28px;font-size:13px;">\u2715</button>'
      +   '</div>'
      +   '<div class="sn-wd-body"></div>'
      + '</div>';
    el.addEventListener("click", function (ev) { if (ev.target === el) closeWordDictModal(); });
    el.querySelector(".sn-wd-close").addEventListener("click", closeWordDictModal);
    document.body.appendChild(el);
    WORD_DICT_MODAL = el;
    return el;
  }

  function closeWordDictModal() {
    if (WORD_DICT_MODAL) WORD_DICT_MODAL.classList.remove("sn-open");
    syncBackgroundScrollLock();
  }

  function openWordLookup(rawWord) {
    var word = String(rawWord || "").replace(/[^A-Za-z-]/g, "").trim().toLowerCase();
    if (!word || word.length < 2) return;
    var modal = ensureWordDictModal();
    var titleEl = modal.querySelector(".sn-wd-word");
    var bodyEl = modal.querySelector(".sn-wd-body");
    titleEl.textContent = "\uD83D\uDD0D " + word.toUpperCase();
    bodyEl.innerHTML = '<div style="padding:14px 0;text-align:center;color:#64748b;font-weight:700;">Fetching Real Photo, Hinglish Meaning, Synonyms &amp; Antonyms...</div>';
    modal.classList.add("sn-open");
    syncBackgroundScrollLock();

    var dictP = fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(word))
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var wikiP = fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(word))
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    var hiP = translateWordToHindiLive(word);

    Promise.all([dictP, wikiP, hiP]).then(function (res) {
      var dArr = res[0], wiki = res[1], tr = res[2] || { hi: "", hinglish: "" };
      var def = "", example = "", syns = [], ants = [], phon = "", posTag = "";
      if (Array.isArray(dArr) && dArr[0]) {
        phon = dArr[0].phonetic || "";
        var ms = dArr[0].meanings || [];
        for (var i = 0; i < ms.length; i++) {
          if (!posTag && ms[i].partOfSpeech) posTag = ms[i].partOfSpeech;
          if (!def && ms[i].definitions && ms[i].definitions[0]) {
            def = ms[i].definitions[0].definition || "";
            example = ms[i].definitions[0].example || "";
          }
          if (ms[i].synonyms) syns = syns.concat(ms[i].synonyms);
          if (ms[i].antonyms) ants = ants.concat(ms[i].antonyms);
        }
      }
      var thumb = (wiki && wiki.thumbnail && wiki.thumbnail.source) ? wiki.thumbnail.source : "";
      var html = "";
      if (thumb) html += '<img class="sn-wd-photo" style="display:block;" src="' + escHtml(thumb) + '" alt="' + escHtml(word) + '">';
      if (phon || posTag) {
        html += '<div style="font-size:11.5px;color:#0284c7;font-weight:700;margin-bottom:6px;">'
          + escHtml(posTag ? ("[" + posTag + "] ") : "") + escHtml(phon) + '</div>';
      }
      if (tr.hi && tr.hi.toLowerCase() !== word) {
        html += '<div style="background:#ecfdf5;border-left:3.5px solid #10b981;padding:7px 9px;border-radius:7px;margin-bottom:8px;">'
          + '<strong>Hindi / Hinglish Meaning:</strong> ' + escHtml(tr.hi)
          + (tr.hinglish ? (' <span style="color:#047857;">(' + escHtml(tr.hinglish) + ')</span>') : '')
          + '</div>';
      }
      html += '<div style="margin-bottom:7px;"><strong>Meaning:</strong> ' + escHtml(def || (wiki && wiki.extract) || "Standard dictionary definition not available for this proper noun.") + '</div>';
      if (example) html += '<div style="font-style:italic;color:#475569;margin-bottom:7px;">"' + escHtml(example) + '"</div>';
      if (syns.length) {
        html += '<div style="margin-bottom:6px;"><strong>Synonyms:</strong><br>';
        for (var s = 0; s < Math.min(6, syns.length); s++) html += '<span class="sn-wd-pill sn-wd-syn">' + escHtml(syns[s]) + '</span>';
        html += '</div>';
      }
      if (ants.length) {
        html += '<div><strong>Antonyms:</strong><br>';
        for (var a = 0; a < Math.min(6, ants.length); a++) html += '<span class="sn-wd-pill sn-wd-ant">' + escHtml(ants[a]) + '</span>';
        html += '</div>';
      }
      bodyEl.innerHTML = html;
    });
  }

  function attachDoubleTapWordLookup(containerEl) {
    if (!containerEl) return;
    containerEl.addEventListener("dblclick", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, a, input")) return;
      var w = extractEnglishWordAtPoint(ev.clientX, ev.clientY);
      if (w) openWordLookup(w);
    });
    var lastTapTime = 0, lastTapX = 0, lastTapY = 0;
    containerEl.addEventListener("touchend", function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest("button, a, input")) return;
      var touch = (ev.changedTouches && ev.changedTouches[0]) ? ev.changedTouches[0] : null;
      if (!touch) return;
      var now = Date.now();
      var dx = Math.abs(touch.clientX - lastTapX);
      var dy = Math.abs(touch.clientY - lastTapY);
      if (now - lastTapTime < 340 && dx < 28 && dy < 28) {
        var cx = touch.clientX, cy = touch.clientY;
        setTimeout(function () {
          var w = extractEnglishWordAtPoint(cx, cy);
          if (w) openWordLookup(w);
        }, 40);
        lastTapTime = 0;
      } else {
        lastTapTime = now; lastTapX = touch.clientX; lastTapY = touch.clientY;
      }
    }, { passive: true });
  }

  /* ---- MAIN 'TWO ASPIRANTS, ONE SEAT' MODAL VIEWS ---- */
  function ensureTaosModal() {
    if (TAOS_MODAL && document.body.contains(TAOS_MODAL)) return TAOS_MODAL;
    var root = document.createElement("div");
    root.id = "snTaosModalRoot";
    root.innerHTML = '<div class="sn-ah-shell" role="dialog" aria-modal="true"></div>';
    root.addEventListener("click", function (ev) { if (ev.target === root) closeTaosModal(); });
    root.addEventListener("touchmove", function (ev) { if (ev.target === root) ev.preventDefault(); }, { passive: false });
    document.body.appendChild(root);
    TAOS_MODAL = root;
    return root;
  }

  function closeTaosModal() {
    stopLessonSpeech();
    if (TAOS_MODAL) TAOS_MODAL.classList.remove("sn-open");
    syncBackgroundScrollLock();
  }

  function renderTaosBenefitsView() {
    stopLessonSpeech();
    var root = ensureTaosModal();
    var shell = root.querySelector(".sn-ah-shell");
    var data = TAOS_DATA;
    var doneMap = loadTaosDoneMap();
    var doneCnt = countTaosDone(doneMap);
    var total = (data && data.lessons) ? data.lessons.length : 50;
    var nextUnread = 1;
    for (var n = 1; n <= total; n++) { if (!doneMap[String(n)]) { nextUnread = n; break; } }

    var benList = (data && data.keyBenefitsTrilingual && data.keyBenefitsTrilingual[TAOS_PREFS.lang])
      || (data && data.keyBenefits) || [];
    var benHtml = "";
    for (var i = 0; i < benList.length; i++) benHtml += "<li>" + escHtml(benList[i]) + "</li>";

    var discTxt = (data && data.disclaimer) || "Yeh 100% original educational aur motivational guidebook hai. Severe mental distress mein qualified doctor ya Bharat sarkar ki 24x7 free Tele-MANAS helpline (14416) se sampark karein.";

    shell.innerHTML = ''
      + '<div class="sn-ah-head">'
      +   '<div class="sn-ah-head-title">\uD83D\uDCD6 <span>Two Aspirants, One Seat \u2022 5 Key Benefits</span></div>'
      +   '<button type="button" class="sn-ah-xbtn sn-taos-close">\u2715</button>'
      + '</div>'
      + '<div class="sn-ah-body">'
      +   '<div class="sn-ah-row" style="margin-bottom:8px;">'
      +     '<button type="button" class="sn-ah-pill-btn sn-go-allbooks">\uD83D\uDCDA All Books</button>'
      +     '<span class="sn-ah-status-txt">\u2705 Read: ' + doneCnt + '/' + total + ' \u2022 Original Trilingual Study Edition</span>'
      +   '</div>'
      +   '<div class="sn-taos-hero">'
      +     '<img class="sn-taos-hero-cover" alt="Two Aspirants, One Seat Cover">'
      +     '<div class="sn-taos-hero-meta">'
      +       '<div class="sn-taos-kicker">ORIGINAL FLAGSHIP \u2022 50 REAL LESSONS</div>'
      +       '<h2 class="sn-taos-title">Two Aspirants, One Seat</h2>'
      +       '<div class="sn-taos-sub">' + escHtml((data && data.subtitle) || "50 Exam-Winning Laws: Mindset, Logic, Comeback & Final Merit") + '</div>'
      +       '<div class="sn-taos-quote">' + escHtml((data && data.tagline) || "Same exam, same 24 hours — ek sirf busy reh jata hai, dusra final merit list mein naam likhwata hai.") + '</div>'
      +     '</div>'
      +   '</div>'
      +   '<div class="sn-taos-ben-card">'
      +     '<div class="sn-taos-ben-h">Is Book Ke 5 Bade Benefits (Every Aspirant Stage)</div>'
      +     '<ol class="sn-taos-ben-ol">' + benHtml + '</ol>'
      +   '</div>'
      +   '<div class="sn-taos-cta-row">'
      +     '<button type="button" class="sn-taos-cta sn-taos-go-list">Read 50 Lessons (' + doneCnt + '/' + total + ') \u2192</button>'
      +     (doneCnt > 0 ? '<button type="button" class="sn-taos-cta sn-taos-cta-alt sn-taos-resume">Resume #' + nextUnread + '</button>' : '')
      +   '</div>'
      +   '<div class="sn-taos-disc"><strong>Disclaimer:</strong> ' + escHtml(discTxt) + '</div>'
      + '</div>';

    var coverImg = shell.querySelector(".sn-taos-hero-cover");
    if (coverImg) applyTaosCoverImage(coverImg);
    shell.querySelector(".sn-taos-close").addEventListener("click", closeTaosModal);
    shell.querySelector(".sn-go-allbooks").addEventListener("click", openUniversalAllBooksModal);
    shell.querySelector(".sn-taos-go-list").addEventListener("click", renderTaosLessonsListView);
    var resBtn = shell.querySelector(".sn-taos-resume");
    if (resBtn) resBtn.addEventListener("click", function () { renderTaosSingleLessonView(nextUnread); });
  }

  function renderTaosLessonsListView() {
    stopLessonSpeech();
    var root = ensureTaosModal();
    var shell = root.querySelector(".sn-ah-shell");
    var data = TAOS_DATA;
    if (!data || !Array.isArray(data.lessons)) { openTwoAspirantsBook(); return; }
    var doneMap = loadTaosDoneMap();
    var doneCnt = countTaosDone(doneMap);

    shell.innerHTML = ''
      + '<div class="sn-ah-head">'
      +   '<div class="sn-ah-head-title">\uD83D\uDCD6 <span>Two Aspirants, One Seat \u2014 50 Key Lessons &amp; Stories</span></div>'
      +   '<button type="button" class="sn-ah-xbtn sn-taos-close">\u2715</button>'
      + '</div>'
      + '<div class="sn-ah-body">'
      +   '<div class="sn-ah-row">'
      +     '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      +       '<button type="button" class="sn-ah-pill-btn sn-back-ben">\u2190 5 Benefits</button>'
      +       '<button type="button" class="sn-ah-pill-btn sn-go-allbooks">\uD83D\uDCDA All Books</button>'
      +     '</div>'
      +     '<span class="sn-ah-status-txt">\u2705 Read: ' + doneCnt + '/' + data.lessons.length + ' \u2022 Original Trilingual Study Edition</span>'
      +   '</div>'
      +   '<input type="search" class="sn-ah-search" placeholder="\uD83D\uDD0D Search among 50 stories/lessons..." value="' + escHtml(TAOS_SEARCH_Q) + '">'
      +   '<div class="sn-ah-filter-row">'
      +     '<button type="button" class="sn-ah-fpill' + (TAOS_FILTER_MODE === "ALL" ? " sn-on" : "") + '" data-fm="ALL">ALL</button>'
      +     '<button type="button" class="sn-ah-fpill' + (TAOS_FILTER_MODE === "UNREAD" ? " sn-on" : "") + '" data-fm="UNREAD">UNREAD</button>'
      +     '<button type="button" class="sn-ah-fpill' + (TAOS_FILTER_MODE === "READ" ? " sn-on" : "") + '" data-fm="READ">READ</button>'
      +   '</div>'
      +   '<div class="sn-ah-list-wrap"></div>'
      + '</div>';

    var listWrap = shell.querySelector(".sn-ah-list-wrap");
    function paintList() {
      var q = TAOS_SEARCH_Q.toLowerCase().trim();
      var html = "";
      for (var i = 0; i < data.lessons.length; i++) {
        var rawLs = data.lessons[i];
        var ls = resolveLocalizedLesson(rawLs, TAOS_PREFS.lang);
        var isRead = !!doneMap[String(rawLs.lessonNumber)];
        if (TAOS_FILTER_MODE === "UNREAD" && isRead) continue;
        if (TAOS_FILTER_MODE === "READ" && !isRead) continue;
        if (q) {
          var hay = (
            rawLs.lessonNumber + " " + rawLs.title + " " + (rawLs.en ? rawLs.en.title : "") + " " +
            (rawLs.hi ? rawLs.hi.title : "") + " " + (rawLs.tag || "") + " " + rawLs.phaseName
          ).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        var topicTag = rawLs.tag || ("Phase " + rawLs.phaseNumber);
        html += ''
          + '<div class="sn-ah-list-card' + (isRead ? ' sn-is-read' : '') + '" data-lnum="' + rawLs.lessonNumber + '">'
          +   '<div class="sn-ah-lc-left">'
          +     '<div class="sn-ah-lc-title">' + rawLs.lessonNumber + '. ' + escHtml(ls.title) + '</div>'
          +     '<div class="sn-ah-lc-meta">\uD83C\uDFF7\uFE0F ' + escHtml(topicTag) + ' \u2022 \u23F1\uFE0F ' + escHtml(rawLs.readTime || "3 min") + ' \u2022 \uD83C\uDF10 EN / \u0939\u093F\u0902\u0926\u0940 / Hinglish</div>'
          +   '</div>'
          +   '<span class="sn-ah-lc-open">' + (isRead ? 'Read \u2713' : 'Open \u2192') + '</span>'
          + '</div>';
      }
      if (!html) html = '<div style="text-align:center;padding:24px;color:#64748b;font-weight:700;font-size:13px;">Koi lesson match nahi hua.</div>';
      listWrap.innerHTML = html;
      var cards = listWrap.querySelectorAll(".sn-ah-list-card");
      for (var c = 0; c < cards.length; c++) {
        cards[c].addEventListener("click", function () {
          renderTaosSingleLessonView(parseInt(this.getAttribute("data-lnum"), 10));
        });
      }
    }

    shell.querySelector(".sn-taos-close").addEventListener("click", closeTaosModal);
    shell.querySelector(".sn-back-ben").addEventListener("click", renderTaosBenefitsView);
    shell.querySelector(".sn-go-allbooks").addEventListener("click", openUniversalAllBooksModal);
    shell.querySelector(".sn-ah-search").addEventListener("input", function () { TAOS_SEARCH_Q = this.value; paintList(); });
    var fBtns = shell.querySelectorAll(".sn-ah-fpill");
    for (var f = 0; f < fBtns.length; f++) {
      fBtns[f].addEventListener("click", function () {
        TAOS_FILTER_MODE = this.getAttribute("data-fm") || "ALL";
        for (var j = 0; j < fBtns.length; j++) fBtns[j].classList.remove("sn-on");
        this.classList.add("sn-on");
        paintList();
      });
    }
    paintList();
  }

  function renderTaosSingleLessonView(lessonNum) {
    stopLessonSpeech();
    var root = ensureTaosModal();
    var shell = root.querySelector(".sn-ah-shell");
    var data = TAOS_DATA;
    if (!data || !Array.isArray(data.lessons)) return;
    TAOS_CURRENT_LESSON = lessonNum;

    var baseLs = data.lessons[0];
    for (var i = 0; i < data.lessons.length; i++) {
      if (data.lessons[i].lessonNumber === lessonNum) { baseLs = data.lessons[i]; break; }
    }
    var ls = resolveLocalizedLesson(baseLs, TAOS_PREFS.lang);
    var doneMap = loadTaosDoneMap();
    var isDone = !!doneMap[String(baseLs.lessonNumber)];
    var themeCls = TAOS_PREFS.theme === "sepia" ? " sn-theme-sepia" : (TAOS_PREFS.theme === "dark" ? " sn-theme-dark" : "");

    var L = (TAOS_PREFS.lang === "hi")
      ? { hook: "\u092E\u0941\u0916\u094D\u092F \u0938\u0924\u094D\u092F:", scene: "\u0935\u093E\u0938\u094D\u0924\u0935\u093F\u0915 \u092A\u0930\u093F\u0938\u094D\u0925\u093F\u0924\u093F:", bad: "\u0905\u092D\u094D\u092F\u0930\u094D\u0925\u0940 A (\u092D\u0940\u0921\u093C)", good: "\u0905\u092D\u094D\u092F\u0930\u094D\u0925\u0940 B (\u091F\u0949\u092A\u0930)", logic: "\u092E\u0942\u0932 \u0924\u0930\u094D\u0915 \u0914\u0930 \u091F\u094D\u0930\u093F\u0915:", act: "\u0906\u091C \u0915\u093E \u090F\u0915\u094D\u0936\u0928 \u092A\u094D\u0932\u093E\u0928:", moral: "\u0938\u0940\u0916:" }
      : (TAOS_PREFS.lang === "en")
        ? { hook: "Real-Life Hook:", scene: "Real-Life Context:", bad: "Aspirant A (Busy Struggler)", good: "Aspirant B (Smart Topper)", logic: "Core Lesson & Strategy:", act: "Today's Action Protocol:", moral: "Key Takeaway:" }
        : { hook: "Mind Hook:", scene: "Real-Life Context:", bad: "Aspirant A \u2022 Busy Struggler", good: "Aspirant B \u2022 Smart Topper", logic: "Core Logic & Exam Trick:", act: "Today's Action Protocol:", moral: "Lesson Moral:" };

    var acts = ls.actionProtocol || [];
    var actsHtml = "";
    for (var a = 0; a < acts.length; a++) actsHtml += "<li>" + escHtml(acts[a]) + "</li>";

    shell.innerHTML = ''
      + '<div class="sn-ah-head">'
      +   '<div class="sn-ah-head-title">\uD83D\uDCD6 <span>Two Aspirants, One Seat \u2022 Lesson ' + baseLs.lessonNumber + ' / ' + data.lessons.length + '</span></div>'
      +   '<button type="button" class="sn-ah-xbtn sn-taos-close">\u2715</button>'
      + '</div>'
      + '<div class="sn-ah-body' + themeCls + '">'
      +   '<div class="sn-ah-row">'
      +     '<button type="button" class="sn-ah-pill-btn sn-back-list">\u2190 All 50 Stories</button>'
      +     '<div class="sn-ah-lang-grp">'
      +       '<button type="button" class="sn-ah-lang-btn' + (TAOS_PREFS.lang === "en" ? " sn-on" : "") + '" data-lang="en">English</button>'
      +       '<button type="button" class="sn-ah-lang-btn' + (TAOS_PREFS.lang === "hi" ? " sn-on" : "") + '" data-lang="hi">\u0939\u093F\u0902\u0926\u0940</button>'
      +       '<button type="button" class="sn-ah-lang-btn' + (TAOS_PREFS.lang === "hinglish" ? " sn-on" : "") + '" data-lang="hinglish">Hinglish</button>'
      +     '</div>'
      +   '</div>'
      +   '<div class="sn-ah-row">'
      +     '<div class="sn-ah-tool-grp">'
      +       '<button type="button" class="sn-ah-tbtn sn-t-light' + (TAOS_PREFS.theme === "light" ? " sn-on" : "") + '" data-th="light" title="Light">\u2600\uFE0F</button>'
      +       '<button type="button" class="sn-ah-tbtn sn-t-sepia' + (TAOS_PREFS.theme === "sepia" ? " sn-on" : "") + '" data-th="sepia" title="Sepia">\uD83D\uDCDC</button>'
      +       '<button type="button" class="sn-ah-tbtn sn-t-dark' + (TAOS_PREFS.theme === "dark" ? " sn-on" : "") + '" data-th="dark" title="Dark">\uD83C\uDF19</button>'
      +       '<button type="button" class="sn-ah-tbtn sn-font-dec">A-</button>'
      +       '<button type="button" class="sn-ah-tbtn sn-font-inc">A+</button>'
      +     '</div>'
      +     '<div class="sn-ah-tool-grp">'
      +       '<button type="button" class="sn-ah-listen-btn">\uD83C\uDFA7 Listen</button>'
      +       '<button type="button" class="sn-ah-share-btn">\uD83D\uDCE4 Share</button>'
      +     '</div>'
      +   '</div>'
      +   '<div class="sn-ah-paper">'
      +     '<div class="sn-ah-lesson-pill">Lesson #' + baseLs.lessonNumber + ' / ' + data.lessons.length + ' \u2022 Two Aspirants, One Seat</div>'
      +     '<h1 class="sn-ah-lesson-h1">' + escHtml(ls.title) + '</h1>'
      +     '<div class="sn-ah-dtip">' + (TAOS_PREFS.lang === "hi" ? '\uD83D\uDCA1 \u0915\u093F\u0938\u0940 \u092D\u0940 \u0905\u0902\u0917\u094D\u0930\u0947\u091C\u093C\u0940 \u0936\u092C\u094D\u0926 \u092A\u0930 Double-Tap \u0915\u0930\u0915\u0947 \u0924\u0941\u0930\u0902\u0924 \u0909\u0938\u0915\u093E \u092B\u094B\u091F\u094B, \u0905\u0930\u094D\u0925 \u0914\u0930 \u0938\u092E\u093E\u0928\u093E\u0930\u094D\u0925\u0940 \u0936\u092C\u094D\u0926 \u0926\u0947\u0916\u0947\u0902!' : (TAOS_PREFS.lang === "hinglish" ? '\uD83D\uDCA1 Kisi bhi English word par Double-Tap karein \u2014 turant Real Photo, Hinglish Meaning, Synonyms &amp; Antonyms dekhein!' : '\uD83D\uDCA1 Double-Tap ANY English word below to instantly view its Real Photo, Hinglish Meaning, Synonyms &amp; Antonyms!')) + '</div>'
      +     '<div class="sn-ah-prose" style="font-size:' + TAOS_PREFS.fontSize + 'px;">'
      +       '<p><strong>' + L.hook + '</strong> ' + escHtml(ls.dopamineHook) + '</p>'
      +       '<p><strong>' + L.scene + '</strong> ' + escHtml(ls.story) + '</p>'
      +       '<div class="sn-ah-contrast">'
      +         '<div class="sn-ah-c-bad"><strong>' + L.bad + '</strong><br>' + escHtml(ls.twoAspirantsContrast.busyStruggler) + '</div>'
      +         '<div class="sn-ah-c-good"><strong>' + L.good + '</strong><br>' + escHtml(ls.twoAspirantsContrast.smartTopper) + '</div>'
      +       '</div>'
      +       '<p><strong>' + L.logic + '</strong> ' + escHtml(ls.coreLogicAndTrick) + '</p>'
      +       '<p style="margin-bottom:4px;"><strong>' + L.act + '</strong></p>'
      +       '<ol class="sn-ah-act-ol">' + actsHtml + '</ol>'
      +       '<div class="sn-ah-moral"><strong>' + L.moral + '</strong> ' + escHtml(ls.moral) + '</div>'
      +     '</div>'
      +   '</div>'
      + '</div>'
      + '<div class="sn-ah-foot">'
      +   '<button type="button" class="sn-ah-fbtn sn-prev"' + (baseLs.lessonNumber <= 1 ? ' disabled' : '') + '>\u2190 Prev</button>'
      +   '<button type="button" class="sn-ah-fbtn sn-ah-fbtn-main' + (isDone ? ' sn-done' : '') + '">' + (isDone ? 'Completed \u2713' : 'Mark as Read') + '</button>'
      +   '<button type="button" class="sn-ah-fbtn sn-next"' + (baseLs.lessonNumber >= data.lessons.length ? ' disabled' : '') + '>Next \u2192</button>'
      + '</div>';

    var bodyEl = shell.querySelector(".sn-ah-body");
    var proseEl = shell.querySelector(".sn-ah-prose");
    attachDoubleTapWordLookup(proseEl);

    var speechText = [ls.title, ls.dopamineHook, ls.story, ls.coreLogicAndTrick, acts.join(". "), ls.moral].join(". ");

    shell.querySelector(".sn-taos-close").addEventListener("click", closeTaosModal);
    shell.querySelector(".sn-back-list").addEventListener("click", renderTaosLessonsListView);

    var lBtns = shell.querySelectorAll(".sn-ah-lang-btn");
    for (var lb = 0; lb < lBtns.length; lb++) {
      lBtns[lb].addEventListener("click", function () {
        var nl = this.getAttribute("data-lang");
        if (nl === TAOS_PREFS.lang) return;
        TAOS_PREFS.lang = nl;
        saveTaosPrefs();
        renderTaosSingleLessonView(lessonNum);
      });
    }

    var tBtns = shell.querySelectorAll(".sn-ah-tbtn[data-th]");
    for (var tb = 0; tb < tBtns.length; tb++) {
      tBtns[tb].addEventListener("click", function () {
        TAOS_PREFS.theme = this.getAttribute("data-th") || "light";
        saveTaosPrefs();
        bodyEl.classList.remove("sn-theme-sepia", "sn-theme-dark");
        if (TAOS_PREFS.theme === "sepia") bodyEl.classList.add("sn-theme-sepia");
        else if (TAOS_PREFS.theme === "dark") bodyEl.classList.add("sn-theme-dark");
        for (var x = 0; x < tBtns.length; x++) tBtns[x].classList.remove("sn-on");
        this.classList.add("sn-on");
      });
    }

    shell.querySelector(".sn-font-dec").addEventListener("click", function () {
      TAOS_PREFS.fontSize = Math.max(13, Math.round((TAOS_PREFS.fontSize - 1) * 2) / 2);
      saveTaosPrefs();
      proseEl.style.fontSize = TAOS_PREFS.fontSize + "px";
    });
    shell.querySelector(".sn-font-inc").addEventListener("click", function () {
      TAOS_PREFS.fontSize = Math.min(24, Math.round((TAOS_PREFS.fontSize + 1) * 2) / 2);
      saveTaosPrefs();
      proseEl.style.fontSize = TAOS_PREFS.fontSize + "px";
    });
    shell.querySelector(".sn-ah-listen-btn").addEventListener("click", function () {
      toggleLessonSpeech(speechText, TAOS_PREFS.lang);
    });
    shell.querySelector(".sn-ah-share-btn").addEventListener("click", function () {
      var shareTxt = "Two Aspirants, One Seat — Lesson #" + baseLs.lessonNumber + ": " + ls.title + "\n\n" + ls.moral + "\n\nRead on Sarkari Naukar Banega";
      if (navigator.share) {
        navigator.share({ title: ls.title, text: shareTxt, url: window.location.href }).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareTxt).then(function () { alert("Lesson copied to clipboard!"); }).catch(function () {});
      }
    });

    var prevBtn = shell.querySelector(".sn-prev");
    if (prevBtn && baseLs.lessonNumber > 1) prevBtn.addEventListener("click", function () { renderTaosSingleLessonView(baseLs.lessonNumber - 1); });
    var nextBtn = shell.querySelector(".sn-next");
    if (nextBtn && baseLs.lessonNumber < data.lessons.length) nextBtn.addEventListener("click", function () { renderTaosSingleLessonView(baseLs.lessonNumber + 1); });

    var doneBtn = shell.querySelector(".sn-ah-fbtn-main");
    doneBtn.addEventListener("click", function () {
      var m = loadTaosDoneMap();
      if (m[String(baseLs.lessonNumber)]) delete m[String(baseLs.lessonNumber)];
      else m[String(baseLs.lessonNumber)] = true;
      saveTaosDoneMap(m);
      var nowDone = !!m[String(baseLs.lessonNumber)];
      doneBtn.classList.toggle("sn-done", nowDone);
      doneBtn.textContent = nowDone ? "Completed \u2713" : "Mark as Read";
    });
  }

  function openTwoAspirantsBook() {
    var root = ensureTaosModal();
    var shell = root.querySelector(".sn-ah-shell");
    root.classList.add("sn-open");
    syncBackgroundScrollLock();

    if (TAOS_DATA) { renderTaosBenefitsView(); return; }
    shell.innerHTML = ''
      + '<div class="sn-ah-head">'
      +   '<div class="sn-ah-head-title">\uD83D\uDCD6 <span>Two Aspirants, One Seat</span></div>'
      +   '<button type="button" class="sn-ah-xbtn sn-taos-close">\u2715</button>'
      + '</div>'
      + '<div class="sn-ah-body" style="text-align:center;padding:36px 16px;font-size:13.5px;font-weight:800;color:#334155;">Loading 50 Exam-Winning Lessons...</div>';
    shell.querySelector(".sn-taos-close").addEventListener("click", closeTaosModal);

    prefetchTaosJson()
      .then(function () { if (root.classList.contains("sn-open")) renderTaosBenefitsView(); })
      .catch(function () {
        shell.innerHTML = ''
          + '<div class="sn-ah-head"><div class="sn-ah-head-title">\uD83D\uDCD6 <span>Two Aspirants, One Seat</span></div><button type="button" class="sn-ah-xbtn sn-taos-close">\u2715</button></div>'
          + '<div class="sn-ah-body" style="padding:22px;text-align:center;">'
          +   '<div style="font-size:14px;font-weight:900;color:#b91c1c;margin-bottom:8px;">aspirant_masterbook_50.json repo root mein nahi mili</div>'
          +   '<button type="button" class="sn-taos-cta sn-taos-retry" style="max-width:180px;">Retry</button>'
          + '</div>';
        shell.querySelector(".sn-taos-close").addEventListener("click", closeTaosModal);
        shell.querySelector(".sn-taos-retry").addEventListener("click", openTwoAspirantsBook);
      });
  }

  window.SN_OPEN_TWO_ASPIRANTS_BOOK = openTwoAspirantsBook;

  /* ============================================================================
     PART 4B: UNIVERSAL FUTURE-PROOF 'ALL BOOKS' LIBRARY HUB
     ============================================================================ */
  function ensureAllBooksModal() {
    if (ALL_BOOKS_MODAL && document.body.contains(ALL_BOOKS_MODAL)) {
      document.body.appendChild(ALL_BOOKS_MODAL);
      return ALL_BOOKS_MODAL;
    }
    var root = document.createElement("div");
    root.id = "snAllBooksRoot";
    root.style.cssText = "position:fixed;top:0;left:0;right:0;bottom:0;width:100vw;height:100vh;z-index:2147483645;background:rgba(10,33,38,0.96);padding:8px;box-sizing:border-box;display:none;align-items:center;justify-content:center;";
    root.innerHTML = '<div class="sn-ah-shell" style="width:100%;max-width:580px;max-height:92vh;height:auto;background:#ffffff;color:#0f172a;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.72);"></div>';
    root.addEventListener("click", function (ev) { if (ev.target === root) closeAllBooksModal(); });
    document.body.appendChild(root);
    ALL_BOOKS_MODAL = root;
    return root;
  }

  function closeAllBooksModal() {
    if (ALL_BOOKS_MODAL) {
      ALL_BOOKS_MODAL.classList.remove("sn-open");
      ALL_BOOKS_MODAL.style.display = "none";
    }
    syncBackgroundScrollLock();
  }

  function collectAllDynamicBooks() {
    var list = [
      BOOK_THEMES[5], // Two Aspirants, One Seat
      BOOK_THEMES[0], // 10 Books That Change U (all 10 inside!)
      BOOK_THEMES[1], // Ramayana
      BOOK_THEMES[2], // Mahabharata
      BOOK_THEMES[3], // Bhagavad Gita
      BOOK_THEMES[4]  // 4 Vedas
    ];
    try {
      var seenIds = {};
      for (var i = 0; i < list.length; i++) { if (list[i] && list[i].id) seenIds[list[i].id] = true; }

      if (Array.isArray(window.SN_MKB_EXTRA_BOOKS)) {
        for (var ex = 0; ex < window.SN_MKB_EXTRA_BOOKS.length; ex++) {
          var b = window.SN_MKB_EXTRA_BOOKS[ex];
          if (!b || !b.displayName) continue;
          var bid = b.id || ("extra_" + ex);
          if (!seenIds[bid]) { seenIds[bid] = true; list.push(b); }
        }
      }

      var domBooks = document.querySelectorAll("[data-sn-future-book], [data-book-id], [data-grantha]");
      for (var d = 0; d < domBooks.length; d++) {
        var el = domBooks[d];
        if (el.closest && (el.closest("#snTaosModalRoot") || el.closest("#snAllBooksRoot") || el.closest(".sn-v6-cube-stage"))) continue;
        var rawId = String(el.getAttribute("data-sn-future-book") || el.getAttribute("data-book-id") || el.getAttribute("data-grantha") || "").trim().toLowerCase();
        if (!rawId || seenIds[rawId]) continue;
        var matchedCore = false;
        for (var c = 0; c < BOOK_THEMES.length; c++) {
          var al = BOOK_THEMES[c].aliases || [];
          if (BOOK_THEMES[c].id === rawId || al.indexOf(rawId) !== -1) { matchedCore = true; break; }
        }
        if (matchedCore) continue;
        var titleTxt = cleanBookDisplayTitle(el.getAttribute("data-book-title") || el.textContent || rawId);
        if (titleTxt && titleTxt.length >= 3 && titleTxt.length <= 45) {
          seenIds[rawId] = true;
          var resolved = resolveBookTheme(titleTxt, rawId);
          resolved.id = rawId;
          resolved._domEl = el;
          list.push(resolved);
        }
      }
    } catch (_e) {}
    return list;
  }

  var ALL_BOOKS_BANNER_PALETTES = {
    twoaspirants: { bg: "linear-gradient(135deg, #0b1120 0%, #1e1b4b 58%, #451a03 100%)", border: "#f5c542" },
    tenbooks:     { bg: "linear-gradient(135deg, #0a3642 0%, #0d5648 62%, #1e3a8a 100%)", border: "#38bdf8" },
    ramayana:     { bg: "linear-gradient(135deg, #270b04 0%, #7c2d12 58%, #b45309 100%)", border: "#f59e0b" },
    mahabharata:  { bg: "linear-gradient(135deg, #1f050c 0%, #7f1d1d 58%, #9a3412 100%)", border: "#fb7185" },
    gita:         { bg: "linear-gradient(135deg, #04122b 0%, #0c4a6e 58%, #1d4ed8 100%)", border: "#38bdf8" },
    vedas:        { bg: "linear-gradient(135deg, #141229 0%, #3b2667 55%, #854d0e 100%)", border: "#facc15" }
  };

  var FUTURE_BOOK_BANNER_POOL = [
    { bg: "linear-gradient(135deg, #062822 0%, #0f5132 58%, #0c4a6e 100%)", border: "#34d399" },
    { bg: "linear-gradient(135deg, #1b0b2e 0%, #4c1d95 58%, #831843 100%)", border: "#e879f9" },
    { bg: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 58%, #0e7490 100%)", border: "#60a5fa" },
    { bg: "linear-gradient(135deg, #241005 0%, #78350f 58%, #92400e 100%)", border: "#fbbf24" },
    { bg: "linear-gradient(135deg, #1e0a18 0%, #701a75 58%, #4c1d95 100%)", border: "#f472b6" },
    { bg: "linear-gradient(135deg, #071b24 0%, #134e4a 58%, #1e40af 100%)", border: "#2dd4bf" }
  ];

  function getAllBooksBannerTheme(bk, idx) {
    if (bk && bk.id && ALL_BOOKS_BANNER_PALETTES[bk.id]) return ALL_BOOKS_BANNER_PALETTES[bk.id];
    if (bk && bk.cardBg && bk.accent1) return { bg: bk.cardBg, border: bk.accent1 };
    return FUTURE_BOOK_BANNER_POOL[idx % FUTURE_BOOK_BANNER_POOL.length];
  }

  function openUniversalAllBooksModal() {
    try { stopLessonSpeech(); } catch (_e0) {}
    try { closeWordDictModal(); } catch (_e1) {}
    if (TAOS_MODAL) TAOS_MODAL.classList.remove("sn-open");
    try { closeAnyOpenBenefitsModal(); } catch (_e2) {}

    var root = ensureAllBooksModal();
    var shell = root.querySelector(".sn-ah-shell");
    if (!shell) {
      root.innerHTML = '<div class="sn-ah-shell" style="width:100%;max-width:580px;max-height:92vh;height:auto;background:#ffffff;color:#0f172a;border-radius:16px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,0.72);"></div>';
      shell = root.querySelector(".sn-ah-shell");
    }

    var allBooks = collectAllDynamicBooks();
    var doneCnt = countTaosDone(loadTaosDoneMap());

    shell.innerHTML = ''
      + '<div class="sn-ah-head" style="background:linear-gradient(135deg,#0d5648 0%,#0a423a 100%);color:#ffffff;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:3px solid #eab308;flex-shrink:0;">'
      +   '<div class="sn-ah-head-title" style="font-size:15.5px;font-weight:800;color:#ffffff;display:flex;align-items:center;gap:7px;">\uD83D\uDCDA <span>All Books Library (' + allBooks.length + ' Collections)</span></div>'
      +   '<button type="button" class="sn-ah-xbtn sn-ab-close" style="width:34px;height:34px;border-radius:50%;border:0;background:#e8534a;color:#ffffff;font-size:16px;font-weight:900;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;">\u2715</button>'
      + '</div>'
      + '<div class="sn-ah-body" style="flex:1;overflow-y:auto;padding:12px;background:#ffffff;color:#0f172a;"><div class="sn-ab-grid" style="display:flex;flex-direction:column;gap:10px;"></div></div>';

    var grid = shell.querySelector(".sn-ab-grid");
    for (var i = 0; i < allBooks.length; i++) {
      (function (bk, idx) {
        if (!bk) return;
        var pal = getAllBooksBannerTheme(bk, idx);
        var card = document.createElement("div");
        card.className = "sn-ab-card";
        card.style.cssText = "width:100%;box-sizing:border-box;display:flex;flex-direction:row;align-items:stretch;background:" + pal.bg + ";border:2px solid " + pal.border + ";color:#ffffff;border-radius:13px;overflow:hidden;cursor:pointer;box-shadow:0 5px 14px rgba(15,23,42,0.16);";

        var img = document.createElement("img");
        img.className = "sn-ab-img";
        img.style.cssText = "width:78px;min-height:98px;height:auto;flex-shrink:0;object-fit:cover;object-position:center 18%;display:block;background:#0f172a;";
        img.alt = bk.displayName || "Book";
        try {
          if (bk.id === "twoaspirants") applyTaosCoverImage(img);
          else applyBestCharacterPhoto(img, (bk.chars && bk.chars[0]) || bk.displayName, bk.accent1);
        } catch (_imgErr) {}

        var subLine = (bk.id === "twoaspirants")
          ? ("50 Exam-Winning Laws \u2022 " + doneCnt + "/50 Read \u2022 EN/\u0939\u093F\u0902\u0926\u0940/Hinglish")
          : (bk.subtitle || "50 Lessons \u2022 Trilingual Study Edition");

        var ctaTxt = (bk.id === "tenbooks") ? "Open All 10 Books Inside \u2192" : "Open Book Instantly \u2192";
        var info = document.createElement("div");
        info.className = "sn-ab-info";
        info.style.cssText = "padding:9px 11px;display:flex;flex-direction:column;gap:3px;flex:1;min-width:0;";
        info.innerHTML = ''
          + '<div class="sn-ab-name" style="font-size:13.2px;font-weight:900;line-height:1.24;color:#ffffff;letter-spacing:0.02em;text-transform:uppercase;">' + escHtml(bk.displayName) + '</div>'
          + '<div class="sn-ab-sub" style="font-size:10.6px;color:rgba(255,255,255,0.88);line-height:1.32;">' + escHtml(subLine) + '</div>'
          + '<div class="sn-ab-open" style="margin-top:auto;padding-top:5px;font-size:11.4px;font-weight:900;color:#fde047;">' + ctaTxt + '</div>';

        card.appendChild(img);
        card.appendChild(info);
        card.addEventListener("click", function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          closeAllBooksModal();
          closeTaosModal();
          closeAnyOpenBenefitsModal();
          setTimeout(function () {
            if (bk._domEl && typeof bk._domEl.click === "function") {
              try { bk._domEl.click(); } catch (_e) {}
              setTimeout(syncBackgroundScrollLock, 120);
            } else if (typeof bk.onOpen === "function") {
              try { bk.onOpen(); } catch (_e2) {}
            } else {
              launchBookFromRubikCube(bk, true);
            }
          }, 45);
        });
        grid.appendChild(card);
      })(allBooks[i], i);
    }

    var closeBtn = shell.querySelector(".sn-ab-close");
    if (closeBtn) closeBtn.addEventListener("click", closeAllBooksModal);

    root.style.display = "flex";
    root.style.opacity = "1";
    root.style.visibility = "visible";
    root.classList.add("sn-open");
    syncBackgroundScrollLock();
  }

  window.SN_OPEN_ALL_BOOKS_HUB = openUniversalAllBooksModal;

  /* ============================================================================
     PART 4C: '10 BOOKS THAT CHANGE U' LIST — TOP FEATURED CARD AUTO-INJECTOR
     ============================================================================ */
  var TEN_BOOKS_SIGNATURES = [
    "atomic habits", "deep work", "eat that frog", "7 habits", "seven habits",
    "subconscious mind", "mindset", "wings of fire", "ikigai",
    "psychology of money", "win friends", "rich dad"
  ];

  function countSiblingTenBookMatches(container) {
    if (!container || !container.children || container.children.length < 2) return 0;
    var matchedKeys = {}, uniqueMatches = 0;
    for (var i = 0; i < container.children.length; i++) {
      var ch = container.children[i];
      if (!ch || ch.tagName === "SCRIPT" || ch.tagName === "STYLE") continue;
      if (ch.classList && ch.classList.contains("sn-taos-tenbooks-card")) continue;
      var txt = String(ch.textContent || "").toLowerCase();
      if (!txt || txt.length > 3500) continue;
      for (var k = 0; k < TEN_BOOKS_SIGNATURES.length; k++) {
        var sig = TEN_BOOKS_SIGNATURES[k];
        if (!matchedKeys[sig] && txt.indexOf(sig) !== -1) { matchedKeys[sig] = true; uniqueMatches++; break; }
      }
    }
    return uniqueMatches;
  }

  function findTenBooksListContainers() {
    var containers = [], seen = [];
    var nodes = document.querySelectorAll("div, section, ul, ol, article");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.children || el.children.length < 2 || el.children.length > 45) continue;
      if (el.id === "snMkbPortalRootV6" || el.id === "snTaosModalRoot" || el.id === "snAllBooksRoot") continue;
      if (el.closest && (el.closest("#snMkbPortalRootV6") || el.closest("#snTaosModalRoot") || el.closest("#snAllBooksRoot") || el.closest(".sn-v6-cube-stage"))) continue;
      if (countSiblingTenBookMatches(el) >= 3) {
        var hasInner = false;
        for (var j = 0; j < el.children.length; j++) {
          if (countSiblingTenBookMatches(el.children[j]) >= 3) { hasInner = true; break; }
        }
        if (!hasInner && seen.indexOf(el) === -1) { seen.push(el); containers.push(el); }
      }
    }
    // Fallback: if a visible native 10-Books overlay is open but uses nested wrappers, inject inside its body!
    if (!containers.length) {
      var ovs = findVisibleNativeBookOverlays();
      for (var o = 0; o < ovs.length; o++) {
        var ovTxt = String(ovs[o].textContent || "").toLowerCase();
        if (ovTxt.indexOf("atomic habits") !== -1 && ovTxt.indexOf("deep work") !== -1) {
          var shell = ovs[o].firstElementChild;
          var bodyEl = (shell && shell.children && shell.children.length >= 2) ? shell.children[1] : shell;
          if (bodyEl && seen.indexOf(bodyEl) === -1) { seen.push(bodyEl); containers.push(bodyEl); }
        }
      }
    }
    return containers;
  }

  function buildTenBooksTopCardEl() {
    var doneCnt = countTaosDone(loadTaosDoneMap());
    var card = document.createElement("div");
    card.className = "sn-taos-tenbooks-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.innerHTML = ''
      + '<img class="sn-taos-tb-thumb" alt="Two Aspirants, One Seat Cover">'
      + '<div class="sn-taos-tb-info">'
      +   '<div class="sn-taos-tb-badges">'
      +     '<span class="sn-taos-tb-pill">\u2605 FLAGSHIP ORIGINAL</span>'
      +     '<span class="sn-taos-tb-prog">' + doneCnt + '/50 Done</span>'
      +   '</div>'
      +   '<h4 class="sn-taos-tb-title">Two Aspirants, One Seat</h4>'
      +   '<div class="sn-taos-tb-sub">50 Exam-Winning Laws: Mindset, Mocks, Comeback, Lifestyle &amp; Interview</div>'
      +   '<div class="sn-taos-tb-cta-row">'
      +     '<span class="sn-taos-tb-meta">EN / \u0939\u093F\u0902\u0926\u0940 / Hinglish \u2022 50 Lessons</span>'
      +     '<span class="sn-taos-tb-btn">Open Book \u2192</span>'
      +   '</div>'
      + '</div>';
    var thumb = card.querySelector(".sn-taos-tb-thumb");
    if (thumb) applyTaosCoverImage(thumb);
    function handleOpen(ev) {
      ev.preventDefault(); ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      openTwoAspirantsBook();
    }
    card.addEventListener("click", handleOpen);
    card.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") handleOpen(ev); });
    return card;
  }

  function refreshAllTenBooksTopCardsProgress() {
    var doneCnt = countTaosDone(loadTaosDoneMap());
    var pills = document.querySelectorAll(".sn-taos-tenbooks-card .sn-taos-tb-prog");
    for (var i = 0; i < pills.length; i++) pills[i].textContent = doneCnt + "/50 Done";
  }

  function injectTenBooksTopCard() {
    var containers = findTenBooksListContainers();
    for (var i = 0; i < containers.length; i++) {
      var listEl = containers[i];
      var existing = listEl.querySelector(":scope > .sn-taos-tenbooks-card");
      if (existing) {
        if (listEl.firstElementChild !== existing) listEl.insertBefore(existing, listEl.firstElementChild);
        continue;
      }
      listEl.insertBefore(buildTenBooksTopCardEl(), listEl.firstElementChild);
    }
    refreshAllTenBooksTopCardsProgress();
  }

  /* ============================================================================
     PART 5: UNIVERSAL COMPACT 5-BENEFITS 1-SCREEN PARITY (ORIGINAL v6.0 PRESERVED)
     ============================================================================ */
  function applyFiveBenefitsParity() {
    var allEls = document.querySelectorAll("div, section, article, h1, h2, h3, h4, p");
    for (var i = 0; i < allEls.length; i++) {
      var marker = allEls[i];
      if (marker.closest && (marker.closest("#snTaosModalRoot") || marker.closest("#snAllBooksRoot"))) continue;
      if (marker.children.length > 3) continue;
      var mt = (marker.textContent || "").trim();
      if (mt.indexOf("Is Book Ke 5 Bade Benefits") === -1 || mt.length > 120) continue;

      var modal = marker.parentElement;
      for (var up = 0; up < 10 && modal && modal !== document.body; up++) {
        var mtxt = modal.textContent || "";
        if (mtxt.indexOf("5 Key Benefits") !== -1) {
          var mr = modal.getBoundingClientRect ? modal.getBoundingClientRect() : null;
          if (mr && mr.width >= 260 && mr.height >= 300) break;
        }
        modal = modal.parentElement;
      }
      if (!modal || modal === document.body) continue;
      modal.classList.add("sn-ben-parity-modal");

      var benCard = marker.parentElement;
      for (var bu = 0; bu < 4 && benCard && benCard !== modal; bu++) {
        var bt = benCard.textContent || "";
        if (bt.indexOf("1.") !== -1 && bt.indexOf("5.") !== -1) break;
        benCard = benCard.parentElement;
      }
      if (benCard && benCard !== modal) {
        benCard.classList.add("sn-ben-p-card");
        marker.classList.add("sn-ben-p-card-title");
        var lists = benCard.querySelectorAll("ol, ul");
        for (var l = 0; l < lists.length; l++) lists[l].classList.add("sn-ben-p-list");
        var benNodes = benCard.querySelectorAll("li, p, div");
        for (var bn = 0; bn < benNodes.length; bn++) {
          var bEl = benNodes[bn];
          if (bEl === marker || bEl.contains(marker)) continue;
          var bTxt = (bEl.textContent || "").trim();
          if (bEl.tagName === "LI" || (/^[1-5]\.\s/.test(bTxt) && bTxt.length < 360 && bEl.children.length <= 4)) {
            bEl.classList.add("sn-ben-p-item");
          }
        }
      }

      var desc = modal.querySelectorAll("div, header, section, p, h1, h2, h3, button, a");
      for (var k = 0; k < desc.length; k++) {
        var n = desc[k];
        var nt = (n.textContent || "").trim();
        if (!nt) continue;
        if (nt.indexOf("5 Key Benefits") !== -1 && nt.length < 90 && n.querySelector && n.querySelector("button")) n.classList.add("sn-ben-p-head");
        if (nt.indexOf("PROGRESS:") !== -1 && nt.indexOf("Inspired by") !== -1 && nt.indexOf("Is Book Ke 5 Bade Benefits") === -1 && n.children.length >= 2 && n.children.length <= 6) {
          n.classList.add("sn-ben-p-hero");
          for (var hc = 0; hc < n.children.length; hc++) {
            var hn = n.children[hc], hnt = (hn.textContent || "").trim();
            if (/PROGRESS:/i.test(hnt)) hn.classList.add("sn-ben-p-hero-kicker");
            else if (/Inspired by/i.test(hnt)) hn.classList.add("sn-ben-p-hero-sub");
            else if (hnt.length > 42) hn.classList.add("sn-ben-p-hero-quote");
            else if (hnt.length >= 3) hn.classList.add("sn-ben-p-hero-title");
          }
        }
        if ((n.tagName === "BUTTON" || n.tagName === "A") && /Read\s+50|Buy\s+Original/i.test(nt)) n.classList.add("sn-ben-p-cta");
        if (nt.indexOf("Disclaimer:") !== -1 && nt.length < 420 && n.children.length <= 4) n.classList.add("sn-ben-p-disc");
      }
      if (modal.scrollHeight > window.innerHeight * 0.92) modal.classList.add("sn-ben-tight");
    }
  }

  /* ============================================================================
     PART 6: GUARANTEED EXACT BOOK OPENER (ALL 6 BOOKS + FUTURE BOOKS)
     ============================================================================ */
  var CUBE_BOOKS = [
    BOOK_THEMES[5], // 0: Two Aspirants, One Seat (FLAGSHIP FRONT FACE!)
    BOOK_THEMES[1], // 1: Ramayana
    BOOK_THEMES[2], // 2: Mahabharata
    BOOK_THEMES[3], // 3: Bhagavad Gita
    BOOK_THEMES[4], // 4: 4 Vedas
    BOOK_THEMES[0]  // 5: 10 Books That Change U
  ];

  var CUBE_ACTIVE_IDX = 0;
  var CUBE_STEP = 0;
  var CUBE_Y_ANGLE = 0;
  var CUBE_AUTO_TIMER = 0;
  var CUBE_PAUSED = false;
  var NATIVE_OPEN_BTN = null;
  var NATIVE_CUBE_HOST = null;
  var NATIVE_POLL_TIMER = 0;
  var DISCOVERED_OPEN_FNS = [];

  function discoverNativeGranthaOpeners() {
    if (DISCOVERED_OPEN_FNS.length) return DISCOVERED_OPEN_FNS;
    var found = [], seen = {};
    function addFn(name) { if (!name || seen[name] || typeof window[name] !== "function") return; seen[name] = true; found.push(name); }
    if (NATIVE_OPEN_BTN) {
      var mOc = String(NATIVE_OPEN_BTN.getAttribute("onclick") || "").match(/([A-Za-z_$][\w$]*)\s*\(/g);
      if (mOc) for (var i = 0; i < mOc.length; i++) addFn(mOc[i].replace(/\s*\($/, ""));
    }
    var scripts = document.scripts || [];
    for (var s = 0; s < scripts.length; s++) {
      var sc = scripts[s];
      if (sc.src) continue;
      var code = sc.textContent || "";
      if (code.length < 200 || (code.indexOf("ramayana") === -1 && code.indexOf("mahabharata") === -1)) continue;
      var fnMatches = code.match(/function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)/g) || [];
      for (var fm = 0; fm < fnMatches.length; fm++) {
        var nm = fnMatches[fm].match(/function\s+([A-Za-z_$][\w$]*)/)[1];
        if (/(open|show|launch|view|select|load).*(grantha|book|mkb|benefit|scripture|cube|gita|ramayana|veda|mahabharata)/i.test(nm)) addFn(nm);
      }
      var winAssigns = code.match(/window\.([A-Za-z_$][\w$]*)\s*=\s*function/g) || [];
      for (var wa = 0; wa < winAssigns.length; wa++) {
        var wnm = winAssigns[wa].match(/window\.([A-Za-z_$][\w$]*)/)[1];
        if (/(open|show|launch|view|select|load).*(grantha|book|mkb|benefit|scripture|cube)/i.test(wnm)) addFn(wnm);
      }
    }
    try {
      var wKeys = Object.keys(window);
      for (var wk = 0; wk < wKeys.length; wk++) {
        var kn = wKeys[wk];
        if (typeof window[kn] === "function" && /^(open|show|launch|select|view)(Grantha|Mkb|Book|Scripture|Gita|Ramayana|Mahabharata|Veda)/i.test(kn)) addFn(kn);
      }
    } catch (_e) {}
    DISCOVERED_OPEN_FNS = found;
    return found;
  }

  function isVisibleModalForBook(bookTheme) {
    if (bookTheme.id === "twoaspirants") return !!(TAOS_MODAL && TAOS_MODAL.classList.contains("sn-open"));
    var nodes = document.querySelectorAll("div, section, article");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.id === "snMkbPortalRootV6" || el.id === "snTaosModalRoot" || el.id === "snAllBooksRoot") continue;
      if (el.closest && (el.closest("#snMkbPortalRootV6") || el.closest("#snTaosModalRoot") || el.closest("#snAllBooksRoot"))) continue;
      var txt = el.textContent || "";
      if (bookTheme.id === "tenbooks") {
        if (txt.indexOf("Atomic Habits") !== -1 && txt.indexOf("Deep Work") !== -1) {
          var r0 = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (r0 && r0.width > 240 && r0.height > 260) return true;
        }
      } else if (txt.indexOf("5 Key Benefits") !== -1 && txt.indexOf("Is Book Ke 5 Bade Benefits") !== -1) {
        var low = txt.toLowerCase();
        for (var k = 0; k < bookTheme.keys.length; k++) {
          if (low.indexOf(bookTheme.keys[k]) !== -1) {
            var r1 = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
            if (r1 && r1.width > 240 && r1.height > 260) return true;
          }
        }
      }
    }
    return false;
  }

  function closeAnyOpenBenefitsModal() {
    var overlays = findVisibleNativeBookOverlays();
    for (var o = 0; o < overlays.length; o++) {
      var ov = overlays[o];
      var ovBtns = ov.querySelectorAll("button");
      for (var ob = 0; ob < ovBtns.length; ob++) {
        var ot = String(ovBtns[ob].textContent || "").trim();
        if (ot === "\u00D7" || ot === "X" || ot === "\u2715" || ot === "\u2716" || /^close$/i.test(ot)) {
          try { ovBtns[ob].click(); } catch (_e0) {}
        }
      }
      ov.classList.remove("sn-native-opaque-overlay");
    }
    var stale = document.querySelectorAll(".sn-native-opaque-overlay");
    for (var s = 0; s < stale.length; s++) stale[s].classList.remove("sn-native-opaque-overlay");

    var btns = document.querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (b.closest && (b.closest("#snMkbPortalRootV6") || b.closest(".sn-v6-cube-stage") || b.closest("#snTaosModalRoot") || b.closest("#snAllBooksRoot"))) continue;
      var t = String(b.textContent || "").trim();
      if (t === "\u00D7" || t === "X" || t === "\u2715" || t === "\u2716") {
        var p = b.parentElement;
        var pt = p ? (p.textContent || "") : "";
        if (pt.indexOf("5 Key Benefits") !== -1 || pt.indexOf("50 Key Lessons") !== -1 || pt.indexOf("10 Books") !== -1 || pt.indexOf("Lesson") !== -1) {
          try { b.click(); } catch (_e1) {}
        }
      }
    }
  }

  function findHomepageTenBooksButton() {
    var els = document.querySelectorAll("button, a, div[onclick], div[role='button']");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest && (el.closest(".sn-v6-cube-stage") || el.closest("#snMkbPortalRootV6") || el.closest("#snTaosModalRoot") || el.closest("#snAllBooksRoot"))) continue;
      if (el.getAttribute("data-sn-proxy-open") === "1") continue;
      var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (txt.length <= 65 && /10\s*books?\s*that\s*(?:will\s*)?change\s*(?:u|you)/i.test(txt)) return el;
    }
    return null;
  }

  function matchesBookText(txt, bookTheme) {
    var low = String(txt || "").toLowerCase();
    for (var k = 0; k < bookTheme.keys.length; k++) if (low.indexOf(bookTheme.keys[k]) !== -1) return true;
    return false;
  }

  function openExactBookNatively(bookTheme) {
    if (NATIVE_POLL_TIMER) { clearInterval(NATIVE_POLL_TIMER); NATIVE_POLL_TIMER = 0; }
    if (bookTheme.id === "twoaspirants") { openTwoAspirantsBook(); return true; }
    if (bookTheme.id === "tenbooks") {
      var tenBtn = findHomepageTenBooksButton();
      if (tenBtn) {
        tenBtn.__snSkipPortal = true;
        try { tenBtn.click(); } catch (_e0) {}
        setTimeout(function () { if (tenBtn) tenBtn.__snSkipPortal = false; injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 180);
        setTimeout(function () { injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 600);
        return true;
      }
      var tenFns = ["openTenBooksModal", "open10BooksModal", "openTenBooks", "open10Books", "showTenBooks"];
      for (var tf = 0; tf < tenFns.length; tf++) {
        if (typeof window[tenFns[tf]] === "function") { try { window[tenFns[tf]](); syncBackgroundScrollLock(); return true; } catch (_e1) {} }
      }
      return false;
    }

    var fns = discoverNativeGranthaOpeners();
    var aliases = bookTheme.aliases || [bookTheme.id];
    for (var fi = 0; fi < fns.length; fi++) {
      var fn = window[fns[fi]];
      if (typeof fn !== "function") continue;
      for (var ai = 0; ai < aliases.length; ai++) {
        try {
          var arg = /^\d+$/.test(aliases[ai]) ? parseInt(aliases[ai], 10) : aliases[ai];
          fn(arg);
          if (isVisibleModalForBook(bookTheme)) { syncBackgroundScrollLock(); return true; }
        } catch (_e2) {}
      }
    }

    if (NATIVE_CUBE_HOST) {
      var faceNodes = NATIVE_CUBE_HOST.querySelectorAll("[onclick], [data-book], [data-grantha], [data-id], button, div");
      for (var n = 0; n < faceNodes.length; n++) {
        var el = faceNodes[n];
        var meta = (String(el.getAttribute("onclick") || "") + " " + String(el.getAttribute("data-book") || "") + " " + String(el.getAttribute("data-grantha") || "") + " " + String(el.getAttribute("data-id") || "")).toLowerCase();
        if (meta.trim() && matchesBookText(meta, bookTheme)) {
          try { el.click(); } catch (_e3) {}
          if (isVisibleModalForBook(bookTheme)) { syncBackgroundScrollLock(); return true; }
        }
      }
    }

    if (NATIVE_OPEN_BTN && matchesBookText(NATIVE_OPEN_BTN.textContent, bookTheme)) {
      try { NATIVE_OPEN_BTN.click(); } catch (_e4) {}
      if (isVisibleModalForBook(bookTheme)) { syncBackgroundScrollLock(); return true; }
    }

    var attempts = 0;
    NATIVE_POLL_TIMER = setInterval(function () {
      attempts++;
      if (isVisibleModalForBook(bookTheme)) { clearInterval(NATIVE_POLL_TIMER); NATIVE_POLL_TIMER = 0; applyFiveBenefitsParity(); syncBackgroundScrollLock(); return; }
      if (NATIVE_OPEN_BTN && matchesBookText(NATIVE_OPEN_BTN.textContent, bookTheme)) {
        closeAnyOpenBenefitsModal();
        try { NATIVE_OPEN_BTN.click(); } catch (_e5) {}
        setTimeout(function () { applyFiveBenefitsParity(); syncBackgroundScrollLock(); }, 100);
        if (isVisibleModalForBook(bookTheme)) { clearInterval(NATIVE_POLL_TIMER); NATIVE_POLL_TIMER = 0; }
        return;
      }
      if (attempts > 160) { clearInterval(NATIVE_POLL_TIMER); NATIVE_POLL_TIMER = 0; }
    }, 75);
    return true;
  }

  /* ============================================================================
     PART 7: 100% UNCHANGED ORIGINAL v6.0 3D RUBIK'S CUBE (210px, 72deg, TZ=146px)
     WITH SEAMLESS 6-BOOK VIRTUAL RING-BUFFER (NEVER EXITS BOX!)
     ============================================================================ */
  function buildHomepageRubikCube() {
    if (document.querySelector('.sn-v6-cube-stage[data-sn-v81="1"]')) return;

    // Remove any older v6.0/v7.x cube stage & proxy button if a stale version ran earlier
    var oldStages = document.querySelectorAll(".sn-v6-cube-stage, .sn-v5-cube-stage, .sn-v7-cube-stage");
    for (var os = 0; os < oldStages.length; os++) {
      if (oldStages[os].getAttribute("data-sn-v81") !== "1" && oldStages[os].parentNode) {
        oldStages[os].parentNode.removeChild(oldStages[os]);
      }
    }
    var oldProxies = document.querySelectorAll('[data-sn-proxy-open="1"]');
    for (var op = 0; op < oldProxies.length; op++) {
      if (oldProxies[op].parentNode) oldProxies[op].parentNode.removeChild(oldProxies[op]);
    }
    var ghostBtns = document.querySelectorAll("button.sn-native-cube-ghost, a.sn-native-cube-ghost");
    for (var gb = 0; gb < ghostBtns.length; gb++) {
      ghostBtns[gb].classList.remove("sn-native-cube-ghost");
    }

    var btns = document.querySelectorAll("button, a");
    var openBtn = null;
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute("data-sn-proxy-open") === "1") continue;
      var bt = String(btns[i].textContent || "").replace(/\s+/g, " ").trim();
      if (/open\s+.+\(\s*\d+\s*lessons?\s*\)/i.test(bt)) { openBtn = btns[i]; break; }
    }
    if (!openBtn) return;

    var cardRoot = openBtn.parentElement;
    for (var d = 0; d < 7 && cardRoot && cardRoot !== document.body; d++) {
      if ((cardRoot.textContent || "").toUpperCase().indexOf("MIND AND KNOWLEDGE BOOSTER") !== -1) break;
      cardRoot = cardRoot.parentElement;
    }
    if (!cardRoot || cardRoot === document.body) return;

    NATIVE_OPEN_BTN = openBtn;
    discoverNativeGranthaOpeners();

    var sib = openBtn.previousElementSibling;
    while (sib) {
      if (sib.classList && (sib.classList.contains("sn-v5-cube-stage") || sib.classList.contains("sn-v7-cube-stage"))) {
        sib.remove(); sib = openBtn.previousElementSibling; continue;
      }
      var sr = sib.getBoundingClientRect();
      if (sr.height >= 120 && (sib.textContent || "").toUpperCase().indexOf("MIND AND KNOWLEDGE BOOSTER") === -1) {
        NATIVE_CUBE_HOST = sib; sib.classList.add("sn-native-cube-ghost"); break;
      }
      sib = sib.previousElementSibling;
    }

    var stage = document.createElement("div");
    stage.className = "sn-v6-cube-stage";
    stage.setAttribute("data-sn-v81", "1");
    var scene = document.createElement("div");
    scene.className = "sn-v6-cube-scene";

    // EXACT v6.0 Geometry: 5 physical prism slots (210px, 72deg, TZ=146px -> max width 315.4px, 100% INSIDE box!)
    var PHYS_SLOTS = 5;
    var STEP_DEG = 360 / PHYS_SLOTS; // 72deg exact v6.0!
    var TZ_PX = 146;                 // 146px exact v6.0!
    var M_BOOKS = CUBE_BOOKS.length; // 6 books (seamlessly mapped via ring-buffer!)

    var slotEls = [];

    function bindFaceSlot(face, book) {
      if (face._snBoundBookId === book.id) return;
      face._snBoundBookId = book.id;
      face._snBookRef = book;
      face.className = "sn-v6-cube-face" + (book.isCoverFace ? " sn-face-cover-mode" : "");
      face.setAttribute("data-sn-book-id", book.id);
      face.style.setProperty("--face-accent", book.accent1);
      face.style.setProperty("--face-b1", book.faceB1 || book.extrude1);
      face.style.setProperty("--face-b2", book.faceB2 || book.extrude2);
      face.innerHTML = "";

      if (book.isCoverFace) {
        var coverImg = document.createElement("img");
        coverImg.className = "sn-v6-cover-img";
        coverImg.alt = book.displayName;
        var strip = document.createElement("div");
        strip.className = "sn-v6-cover-strip";
        strip.innerHTML = '<div class="sn-v6-cover-pill">ORIGINAL \u2022 50 LESSONS</div><div class="sn-v6-cover-title">TWO ASPIRANTS, ONE SEAT</div>';
        applyTaosCoverImage(coverImg, function () {
          var ttl = strip.querySelector(".sn-v6-cover-title");
          if (ttl) ttl.style.display = "none";
        });
        face.appendChild(coverImg);
        face.appendChild(strip);
      } else {
        for (var ch = 0; ch < 4; ch++) {
          var chName = book.chars[ch] || ("Part " + (ch + 1));
          var tile = document.createElement("div");
          tile.className = "sn-v6-char-tile" + (ch < 2 ? " sn-tile-top" : "");
          var img = document.createElement("img");
          img.className = "sn-v6-char-img";
          img.alt = chName;
          applyBestCharacterPhoto(img, chName, book.accent1);
          var cap = document.createElement("div");
          cap.className = "sn-v6-char-cap";
          cap.textContent = chName;
          tile.appendChild(img);
          tile.appendChild(cap);
          face.appendChild(tile);
        }
        var badge = document.createElement("div");
        badge.className = "sn-v6-face-badge";
        badge.textContent = book.displayName;
        face.appendChild(badge);
      }
    }

    for (var s = 0; s < PHYS_SLOTS; s++) {
      (function (slotIdx) {
        var face = document.createElement("div");
        face.className = "sn-v6-cube-face";
        face.style.transform = "rotateY(" + (slotIdx * STEP_DEG) + "deg) translateZ(" + TZ_PX + "px)";
        face.addEventListener("click", function (ev) {
          if (dragMoved) return;
          ev.preventDefault();
          ev.stopPropagation();
          if (face._snBookRef) launchBookFromRubikCube(face._snBookRef, false);
        });
        scene.appendChild(face);
        slotEls.push(face);
      })(s);
    }

    function syncRingBufferFaces() {
      var frontSlot = ((CUBE_STEP % PHYS_SLOTS) + PHYS_SLOTS) % PHYS_SLOTS;
      var offsets = [0, 1, -1, 2, -2];
      for (var o = 0; o < offsets.length; o++) {
        var off = offsets[o];
        var sIdx = ((frontSlot + off) % PHYS_SLOTS + PHYS_SLOTS) % PHYS_SLOTS;
        var bIdx = ((CUBE_ACTIVE_IDX + off) % M_BOOKS + M_BOOKS) % M_BOOKS;
        bindFaceSlot(slotEls[sIdx], CUBE_BOOKS[bIdx]);
      }
    }

    var dotsWrap = document.createElement("div");
    dotsWrap.className = "sn-v6-cube-dots";
    var dotBtns = [];
    for (var dt = 0; dt < M_BOOKS; dt++) {
      (function (idx) {
        var db = document.createElement("button");
        db.type = "button";
        db.className = "sn-v6-cube-dot" + (idx === 0 ? " sn-dot-on" : "");
        db.setAttribute("aria-label", CUBE_BOOKS[idx].displayName);
        db.addEventListener("click", function (ev) {
          ev.stopPropagation();
          rotateCubeToIndex(idx);
          restartCubeAutoTimer();
        });
        dotsWrap.appendChild(db);
        dotBtns.push(db);
      })(dt);
    }

    var hint = document.createElement("div");
    hint.className = "sn-v6-cube-hint";
    hint.textContent = M_BOOKS + " Books \u2022 Swipe to rotate \u2022 Tap book to enter 3D portal";

    stage.appendChild(scene);
    stage.appendChild(dotsWrap);
    stage.appendChild(hint);
    openBtn.parentElement.insertBefore(stage, openBtn);

    var proxyBtn = document.createElement("button");
    proxyBtn.type = "button";
    proxyBtn.className = openBtn.className;
    proxyBtn.style.cssText = openBtn.style.cssText;
    proxyBtn.setAttribute("data-sn-proxy-open", "1");
    openBtn.parentElement.insertBefore(proxyBtn, openBtn);
    openBtn.classList.add("sn-native-cube-ghost");

    function updateActiveUi(idx) {
      CUBE_ACTIVE_IDX = ((idx % M_BOOKS) + M_BOOKS) % M_BOOKS;
      var activeBook = CUBE_BOOKS[CUBE_ACTIVE_IDX];
      proxyBtn.textContent = (activeBook.id === "tenbooks")
        ? ("Open " + activeBook.displayName + " \u2192")
        : ("Open " + activeBook.displayName + " (50 Lessons) \u2192");
      for (var k = 0; k < dotBtns.length; k++) dotBtns[k].classList.toggle("sn-dot-on", k === CUBE_ACTIVE_IDX);
    }

    function applyCubeTransform(rx, ry) {
      scene.style.transform = "translateZ(-" + TZ_PX + "px) rotateX(" + rx.toFixed(1) + "deg) rotateY(" + ry.toFixed(1) + "deg)";
    }

    function rotateCubeToIndex(targetIdx) {
      var tIdx = ((targetIdx % M_BOOKS) + M_BOOKS) % M_BOOKS;
      var diff = tIdx - CUBE_ACTIVE_IDX;
      if (diff > Math.floor(M_BOOKS / 2)) diff -= M_BOOKS;
      if (diff < -Math.floor(M_BOOKS / 2)) diff += M_BOOKS;
      if (diff === 0) return;

      var stepDelta = (Math.abs(diff) <= 2) ? diff : (diff > 0 ? 1 : -1);
      CUBE_STEP += stepDelta;
      CUBE_Y_ANGLE = -CUBE_STEP * STEP_DEG;
      updateActiveUi(tIdx);
      syncRingBufferFaces();
      applyCubeTransform(-4, CUBE_Y_ANGLE);
    }

    function stepNextFace() {
      if (CUBE_PAUSED || IS_PLAYING || BODY_LOCKED) return;
      CUBE_STEP += 1;
      CUBE_Y_ANGLE = -CUBE_STEP * STEP_DEG;
      updateActiveUi(CUBE_ACTIVE_IDX + 1);
      syncRingBufferFaces();
      applyCubeTransform(-4, CUBE_Y_ANGLE);
    }

    function restartCubeAutoTimer() {
      if (CUBE_AUTO_TIMER) clearInterval(CUBE_AUTO_TIMER);
      CUBE_AUTO_TIMER = setInterval(stepNextFace, 3000);
    }

    proxyBtn.addEventListener("click", function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      launchBookFromRubikCube(CUBE_BOOKS[CUBE_ACTIVE_IDX], false);
    });

    var dragging = false, dragMoved = false, startX = 0, startY = 0, baseY = 0, baseStep = 0, baseBook = 0, curX = -4;

    function onDragStart(cx, cy) {
      dragging = true; dragMoved = false; CUBE_PAUSED = true;
      startX = cx; startY = cy; baseY = CUBE_Y_ANGLE; baseStep = CUBE_STEP; baseBook = CUBE_ACTIVE_IDX;
      scene.classList.add("sn-dragging");
    }
    function onDragMove(cx, cy) {
      if (!dragging) return;
      var dx = cx - startX, dy = cy - startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) dragMoved = true;
      CUBE_Y_ANGLE = baseY + dx * 0.50;
      curX = Math.max(-20, Math.min(16, -4 - dy * 0.20));
      applyCubeTransform(curX, CUBE_Y_ANGLE);
    }
    function onDragEnd() {
      if (!dragging) return;
      dragging = false; scene.classList.remove("sn-dragging");
      var newStep = -Math.round(CUBE_Y_ANGLE / STEP_DEG);
      var delta = newStep - baseStep;
      CUBE_STEP = newStep;
      CUBE_Y_ANGLE = -CUBE_STEP * STEP_DEG;
      updateActiveUi(baseBook + delta);
      syncRingBufferFaces();
      applyCubeTransform(-4, CUBE_Y_ANGLE);
      CUBE_PAUSED = false;
      restartCubeAutoTimer();
      setTimeout(function () { dragMoved = false; }, 60);
    }

    stage.addEventListener("touchstart", function (e) { if (e.touches && e.touches.length === 1) onDragStart(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    stage.addEventListener("touchmove", function (e) { if (dragging && e.touches && e.touches.length === 1) onDragMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    stage.addEventListener("touchend", onDragEnd, { passive: true });
    stage.addEventListener("touchcancel", onDragEnd, { passive: true });
    stage.addEventListener("mousedown", function (e) { onDragStart(e.clientX, e.clientY); });
    window.addEventListener("mousemove", function (e) { if (dragging) onDragMove(e.clientX, e.clientY); });
    window.addEventListener("mouseup", onDragEnd);

    syncRingBufferFaces();
    applyCubeTransform(-4, 0);
    updateActiveUi(0);
    restartCubeAutoTimer();
  }

  function launchBookFromRubikCube(bookTheme, instantNoPortal) {
    if (IS_PLAYING) return;
    CUBE_PAUSED = true;
    openExactBookNatively(bookTheme);
    if (instantNoPortal) {
      CUBE_PAUSED = false;
      applyFiveBenefitsParity();
      injectTenBooksTopCard();
      syncBackgroundScrollLock();
      return;
    }
    playMkbRubikPortal(bookTheme.displayName, bookTheme.id, function () {
      CUBE_PAUSED = false;
      applyFiveBenefitsParity();
      injectTenBooksTopCard();
      syncBackgroundScrollLock();
    });
  }

  /* ============================================================================
     PART 8: 100% RESTORED ORIGINAL v6.0 60FPS 4-WINDOW CINEMA PORTAL ENGINE
     (With Audio, Core Glow, Shockwave, Flare Bar, Particle Worlds + Optional Skip)
     ============================================================================ */
  var AUDIO_CTX = null;
  function playCinematicAudio(chimeFreqs) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!AUDIO_CTX) AUDIO_CTX = new AC();
      if (AUDIO_CTX.state === "suspended") AUDIO_CTX.resume();
      var now = AUDIO_CTX.currentTime;

      var winTimes = [0.05, 0.17, 0.29, 0.41];
      for (var w = 0; w < winTimes.length; w++) {
        var tosc = AUDIO_CTX.createOscillator(), tgn = AUDIO_CTX.createGain(), wt = now + winTimes[w];
        tosc.type = "triangle";
        tosc.frequency.setValueAtTime(195 + w * 75, wt);
        tosc.frequency.exponentialRampToValueAtTime(540 + w * 105, wt + 0.09);
        tgn.gain.setValueAtTime(0.001, wt);
        tgn.gain.linearRampToValueAtTime(0.05, wt + 0.02);
        tgn.gain.exponentialRampToValueAtTime(0.001, wt + 0.11);
        tosc.connect(tgn); tgn.connect(AUDIO_CTX.destination);
        tosc.start(wt); tosc.stop(wt + 0.12);
      }

      var subOsc = AUDIO_CTX.createOscillator(), subGain = AUDIO_CTX.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(48, now + 2.60);
      subOsc.frequency.exponentialRampToValueAtTime(150, now + 5.50);
      subGain.gain.setValueAtTime(0.001, now + 2.60);
      subGain.gain.exponentialRampToValueAtTime(0.085, now + 5.40);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 5.85);
      subOsc.connect(subGain); subGain.connect(AUDIO_CTX.destination);
      subOsc.start(now + 2.60); subOsc.stop(now + 5.90);

      var freqs = Array.isArray(chimeFreqs) && chimeFreqs.length ? chimeFreqs : [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < freqs.length; i++) {
        var o = AUDIO_CTX.createOscillator(), g = AUDIO_CTX.createGain(), t0 = now + 5.58 + i * 0.05;
        o.type = "sine"; o.frequency.setValueAtTime(freqs[i], t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.042 / (1 + i * 0.2), t0 + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.65);
        o.connect(g); g.connect(AUDIO_CTX.destination);
        o.start(t0); o.stop(t0 + 1.70);
      }
    } catch (_e) {}
  }

  function safeVibrate(pat) {
    try { if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(pat); } catch (_e) {}
  }

  var PORTAL_EL = null, CANVAS_EL = null, CTX = null;
  var CORE_GLOW_EL = null, SHOCK_EL = null, FLIGHT_EL = null;
  var BADGE_EL = null, TITLE_PHOTO_EL = null, TITLE_WRAP_EL = null, TITLE_EL = null, SHINE_EL = null, FLARE_EL = null, SUB_EL = null;
  var WIN_TL = null, WIN_TR = null, WIN_BR = null, WIN_BL = null, WIN_IMGS = [], WIN_LBLS = [];
  var IS_PLAYING = false, PORTAL_SKIP_NOW = false;

  function ensurePortalDom() {
    if (PORTAL_EL) return PORTAL_EL;
    injectStylesOnce();
    var root = document.createElement("div");
    root.id = "snMkbPortalRootV6";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = ''
      + '<canvas id="snMkbPortalCanvasV6"></canvas>'
      + '<div class="sn-p6-core-glow"></div>'
      + '<div class="sn-p6-shockwave"></div>'
      + '<div class="sn-p6-stage">'
      +   '<div class="sn-p6-title-flight">'
      +     '<div class="sn-p6-world-badge"></div>'
      +     '<img class="sn-p6-title-photo" alt="">'
      +     '<div class="sn-p6-3d-wrap">'
      +       '<h1 class="sn-p6-book-title"></h1>'
      +       '<div class="sn-p6-book-shine"></div>'
      +       '<div class="sn-p6-flare-bar"></div>'
      +     '</div>'
      +     '<div class="sn-p6-book-sub"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="sn-p6-windows">'
      +   '<div class="sn-p6-win sn-p6-win-tl"><img class="sn-p6-win-img" alt=""><span class="sn-p6-win-lbl"></span></div>'
      +   '<div class="sn-p6-win sn-p6-win-tr"><img class="sn-p6-win-img" alt=""><span class="sn-p6-win-lbl"></span></div>'
      +   '<div class="sn-p6-win sn-p6-win-bl"><img class="sn-p6-win-img" alt=""><span class="sn-p6-win-lbl"></span></div>'
      +   '<div class="sn-p6-win sn-p6-win-br"><img class="sn-p6-win-img" alt=""><span class="sn-p6-win-lbl"></span></div>'
      + '</div>';
    var lastTap = 0;
    root.addEventListener("click", function () {
      var now = Date.now();
      if (now - lastTap < 360) PORTAL_SKIP_NOW = true;
      lastTap = now;
    });
    document.body.appendChild(root);

    PORTAL_EL = root;
    CANVAS_EL = root.querySelector("#snMkbPortalCanvasV6");
    CTX = CANVAS_EL.getContext("2d", { alpha: false });
    CORE_GLOW_EL = root.querySelector(".sn-p6-core-glow");
    SHOCK_EL = root.querySelector(".sn-p6-shockwave");
    FLIGHT_EL = root.querySelector(".sn-p6-title-flight");
    BADGE_EL = root.querySelector(".sn-p6-world-badge");
    TITLE_PHOTO_EL = root.querySelector(".sn-p6-title-photo");
    TITLE_WRAP_EL = root.querySelector(".sn-p6-3d-wrap");
    TITLE_EL = root.querySelector(".sn-p6-book-title");
    SHINE_EL = root.querySelector(".sn-p6-book-shine");
    FLARE_EL = root.querySelector(".sn-p6-flare-bar");
    SUB_EL = root.querySelector(".sn-p6-book-sub");
    WIN_TL = root.querySelector(".sn-p6-win-tl");
    WIN_TR = root.querySelector(".sn-p6-win-tr");
    WIN_BR = root.querySelector(".sn-p6-win-br");
    WIN_BL = root.querySelector(".sn-p6-win-bl");
    WIN_IMGS = Array.prototype.slice.call(root.querySelectorAll(".sn-p6-win-img"));
    WIN_LBLS = Array.prototype.slice.call(root.querySelectorAll(".sn-p6-win-lbl"));
    return root;
  }

  function applyThemeVars(root, theme) {
    var st = root.style;
    st.setProperty("--mkb-bg", theme.bg);
    st.setProperty("--mkb-font", theme.font);
    st.setProperty("--mkb-font-style", theme.fontStyle || "normal");
    st.setProperty("--mkb-tracking", theme.tracking || "0.06em");
    st.setProperty("--mkb-grad-1", theme.grad[0]);
    st.setProperty("--mkb-grad-2", theme.grad[1]);
    st.setProperty("--mkb-extrude-1", theme.extrude1);
    st.setProperty("--mkb-extrude-2", theme.extrude2);
    st.setProperty("--mkb-accent-1", theme.accent1);
    st.setProperty("--mkb-accent-2", theme.accent2);
    st.setProperty("--mkb-accent-hi", theme.accentHi);
    st.setProperty("--mkb-glow-core", theme.glowCore);
    st.setProperty("--mkb-glow-mid", theme.glowMid);
    st.setProperty("--mkb-shadow-1", theme.shadow1);
    st.setProperty("--mkb-border", theme.border);
    FLIGHT_EL.className = "sn-p6-title-flight " + (theme.layout || "sn-layout-glass");
  }

  function createSmoothWorld(world, W, H, theme) {
    var cx = W * 0.5, cy = H * 0.5, maxR = Math.hypot(cx, cy);
    var items = [], warp = [], i;

    for (i = 0; i < 48; i++) {
      warp.push({ a: Math.random() * Math.PI * 2, z: 0.05 + Math.random() * 0.95, sp: 0.55 + Math.random() * 0.95, w: 1 + Math.random() * 1.6, c: theme.palette[i % theme.palette.length] });
    }
    var count = (world === "rain" || world === "thunder" || world === "desert") ? 86 : 70;
    for (i = 0; i < count; i++) {
      items.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 1.4 + Math.random() * 3.8, len: 16 + Math.random() * 34,
        vx: (world === "desert") ? (320 + Math.random() * 440) : ((world === "rain" || world === "thunder") ? (-95 - Math.random() * 80) : ((Math.random() - 0.5) * 65)),
        vy: (world === "rain" || world === "thunder") ? (520 + Math.random() * 520) : ((world === "firestorm" || world === "ocean") ? -(75 + Math.random() * 175) : (38 + Math.random() * 98)),
        rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 3.2,
        ph: Math.random() * Math.PI * 2, a: 0.45 + Math.random() * 0.55,
        c: theme.palette[i % theme.palette.length]
      });
    }

    var boltPts = null, boltAlpha = 0;
    function triggerBolt() {
      var bx = W * (0.18 + Math.random() * 0.64), y = 0;
      boltPts = [[bx, 0]];
      while (y < H * 0.78) { bx += (Math.random() - 0.5) * 76; y += 34 + Math.random() * 44; boltPts.push([bx, y]); }
      boltAlpha = 0.95;
    }

    return {
      draw: function (ctx, dt, sec, warpMult, showWarp) {
        ctx.fillStyle = theme.bg;
        ctx.globalAlpha = showWarp ? 0.34 : 0.54;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;

        var wScale = showWarp ? 0.86 : 0.20;
        for (var wi = 0; wi < warp.length; wi++) {
          var wl = warp[wi], pz = wl.z;
          wl.z -= dt * wl.sp * 0.44 * warpMult;
          if (wl.z <= 0.02) { wl.z = 0.96 + Math.random() * 0.04; wl.a = Math.random() * Math.PI * 2; pz = wl.z; }
          var d1 = (1 - pz) * (1 - pz) * maxR * 1.1;
          var d2 = (1 - wl.z) * (1 - wl.z) * maxR * 1.24;
          if (d2 <= d1 + 1) continue;
          ctx.strokeStyle = wl.c; ctx.globalAlpha = (1 - wl.z) * wScale; ctx.lineWidth = wl.w;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(wl.a) * d1, cy + Math.sin(wl.a) * d1);
          ctx.lineTo(cx + Math.cos(wl.a) * d2, cy + Math.sin(wl.a) * d2);
          ctx.stroke();
        }

        if (world === "aurora") {
          for (var b = 0; b < 2; b++) {
            ctx.beginPath();
            var by = H * (0.24 + b * 0.18);
            ctx.moveTo(0, by);
            for (var ax = 0; ax <= W; ax += 56) ctx.lineTo(ax, by + Math.sin(ax * 0.009 + sec * (2 + b * 0.6) + b) * 38);
            ctx.strokeStyle = theme.palette[(b + 1) % theme.palette.length];
            ctx.globalAlpha = 0.18; ctx.lineWidth = 30; ctx.stroke();
          }
        } else if (world === "quantum" || world === "galaxy") {
          for (var qk = 0; qk < 3; qk++) {
            ctx.save(); ctx.translate(cx, cy);
            ctx.rotate(sec * (0.9 + qk * 0.35) * (qk % 2 === 0 ? 1 : -1));
            ctx.strokeStyle = theme.palette[qk % theme.palette.length];
            ctx.globalAlpha = 0.34; ctx.lineWidth = 1.8;
            var rb = Math.min(W, H) * (0.26 + qk * 0.09);
            ctx.beginPath(); ctx.ellipse(0, 0, rb, rb * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
            var ea = sec * (3.2 + qk);
            ctx.fillStyle = "#ffffff"; ctx.globalAlpha = 0.95;
            ctx.beginPath(); ctx.arc(Math.cos(ea) * rb, Math.sin(ea) * rb * 0.34, 3.8, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        for (var j = 0; j < items.length; j++) {
          var p = items[j];
          if (world === "rain" || world === "thunder") {
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y > H + 24) { p.y = -24; p.x = Math.random() * (W + 180) - 40; }
            ctx.strokeStyle = p.c; ctx.globalAlpha = p.a; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); ctx.stroke();
          } else if (world === "desert") {
            p.x += p.vx * dt; p.y += (Math.sin(sec * 4 + p.ph) * 32) * dt;
            if (p.x > W + 44) { p.x = -44; p.y = Math.random() * H; }
            ctx.strokeStyle = p.c; ctx.globalAlpha = p.a; ctx.lineWidth = p.r * 0.7;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len, p.y); ctx.stroke();
          } else if (world === "sakura") {
            p.x += (32 + Math.sin(sec * 2.5 + p.ph) * 36) * dt; p.y += p.vy * dt; p.rot += p.vrot * dt;
            if (p.y > H + 16) { p.y = -16; p.x = Math.random() * W; }
            if (p.x > W + 16) p.x = -16;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.c; ctx.globalAlpha = p.a;
            ctx.beginPath(); ctx.ellipse(0, 0, p.r * 1.9, p.r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          } else if (world === "goldrain") {
            p.y += p.vy * 1.35 * dt; p.rot += p.vrot * dt;
            if (p.y > H + 16) { p.y = -16; p.x = Math.random() * W; }
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.c; ctx.globalAlpha = p.a;
            ctx.beginPath(); ctx.moveTo(0, -p.r * 1.4); ctx.lineTo(p.r * 0.85, 0); ctx.lineTo(0, p.r * 1.4); ctx.lineTo(-p.r * 0.85, 0); ctx.closePath(); ctx.fill();
            ctx.restore();
          } else {
            p.x += (p.vx + Math.sin(sec * 2.4 + p.ph) * 34) * dt; p.y += p.vy * dt;
            if (p.y > H + 12) { p.y = -12; p.x = Math.random() * W; }
            if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
            if (p.x > W + 12) p.x = -12;
            if (p.x < -12) p.x = W + 12;
            var al = (world === "fireflies") ? p.a * (0.4 + 0.6 * Math.abs(Math.sin(sec * 4 + p.ph))) : p.a;
            ctx.fillStyle = p.c; ctx.globalAlpha = al;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          }
        }

        if ((world === "thunder" || world === "firestorm") && boltAlpha <= 0.02 && Math.random() < 0.045) triggerBolt();
        if (boltPts && boltAlpha > 0.02) {
          ctx.strokeStyle = "#ffffff"; ctx.globalAlpha = boltAlpha; ctx.lineWidth = 2.4;
          ctx.beginPath();
          for (var bp = 0; bp < boltPts.length; bp++) {
            if (bp === 0) ctx.moveTo(boltPts[bp][0], boltPts[bp][1]);
            else ctx.lineTo(boltPts[bp][0], boltPts[bp][1]);
          }
          ctx.stroke();
          boltAlpha -= dt * 4.2;
        }
        ctx.globalAlpha = 1;
      }
    };
  }

  function playMkbRubikPortal(bookName, bookHint, onComplete) {
    if (IS_PLAYING) return;
    IS_PLAYING = true;
    PORTAL_SKIP_NOW = false;

    var root = ensurePortalDom();
    var theme = resolveBookTheme(bookName, bookHint);
    applyThemeVars(root, theme);

    BADGE_EL.textContent = theme.badge;
    TITLE_EL.textContent = theme.displayName;
    SHINE_EL.textContent = theme.displayName;
    SUB_EL.textContent = theme.subtitle;

    TITLE_PHOTO_EL.style.display = "none";
    TITLE_WRAP_EL.style.display = "inline-block";
    var titleFile = LOCAL_TITLE_FILES[theme.id];
    if (titleFile) {
      TITLE_PHOTO_EL.onload = function () { TITLE_PHOTO_EL.style.display = "block"; TITLE_WRAP_EL.style.display = "none"; };
      TITLE_PHOTO_EL.onerror = function () { TITLE_PHOTO_EL.style.display = "none"; TITLE_WRAP_EL.style.display = "inline-block"; };
      TITLE_PHOTO_EL.src = "./mkb_titles/" + titleFile;
    }

    var chList = theme.chars || ["Atomic Habits", "Deep Work", "Wings of Fire", "Money Psychology"];
    for (var w = 0; w < 4; w++) {
      var lbl = chList[w] || theme.displayName;
      if (WIN_LBLS[w]) WIN_LBLS[w].textContent = lbl;
      if (WIN_IMGS[w]) applyBestCharacterPhoto(WIN_IMGS[w], lbl, theme.accent1);
    }

    WIN_TL.classList.remove("sn-w-open");
    WIN_TR.classList.remove("sn-w-open");
    WIN_BR.classList.remove("sn-w-open");
    WIN_BL.classList.remove("sn-w-open");
    root.classList.add("sn-active");
    syncBackgroundScrollLock();

    FLIGHT_EL.style.opacity = "1";
    FLIGHT_EL.style.transform = "translate3d(0,0,0) rotateX(8deg) scale(0.76)";
    CORE_GLOW_EL.style.opacity = "0.62";
    SHOCK_EL.style.opacity = "0";
    FLARE_EL.style.opacity = "0";

    var W = window.innerWidth, H = window.innerHeight;
    CANVAS_EL.width = W; CANVAS_EL.height = H;
    CTX.setTransform(1, 0, 0, 1, 0, 0);

    var worldEngine = createSmoothWorld(theme.world, W, H, theme);
    var lockFired = false;

    playCinematicAudio(theme.chimeHz);
    safeVibrate([12]);

    setTimeout(function () { WIN_TL.classList.add("sn-w-open"); }, 50);
    setTimeout(function () { WIN_TR.classList.add("sn-w-open"); }, 170);
    setTimeout(function () { WIN_BR.classList.add("sn-w-open"); }, 290);
    setTimeout(function () { WIN_BL.classList.add("sn-w-open"); }, 410);

    setTimeout(function () { applyFiveBenefitsParity(); injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 250);
    setTimeout(function () { applyFiveBenefitsParity(); injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 1200);
    setTimeout(function () { applyFiveBenefitsParity(); injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 3500);

    var T_WIN_OPEN = 600, T_INSIDE_HOLD = 2000, T_FLIGHT = 3000, T_HERO_HOLD = 2000;
    var T_S2_END = T_WIN_OPEN + T_INSIDE_HOLD;
    var T_S3_END = T_S2_END + T_FLIGHT;
    var TOTAL_MS = T_S3_END + T_HERO_HOLD;

    var startTs = performance.now(), lastTs = startTs;

    function finishPortal() {
      root.classList.remove("sn-active");
      WIN_TL.classList.remove("sn-w-open");
      WIN_TR.classList.remove("sn-w-open");
      WIN_BR.classList.remove("sn-w-open");
      WIN_BL.classList.remove("sn-w-open");
      IS_PLAYING = false;
      applyFiveBenefitsParity();
      injectTenBooksTopCard();
      syncBackgroundScrollLock();
      if (typeof onComplete === "function") { try { onComplete(); } catch (_err) {} }
    }

    function tick(now) {
      if (PORTAL_SKIP_NOW) { finishPortal(); return; }
      var dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;
      var elapsed = now - startTs, sec = elapsed / 1000;

      if (elapsed < T_S2_END) {
        worldEngine.draw(CTX, dt, sec, 0.85, false);
        var s2p = Math.min(1, Math.max(0, elapsed - T_WIN_OPEN) / T_INSIDE_HOLD);
        var gentleY = Math.sin(s2p * Math.PI * 2) * 5.5;
        var pullBack = s2p > 0.88 ? ((s2p - 0.88) / 0.12) : 0;
        var scIn = 0.78 - pullBack * 0.66, zIn = -pullBack * 1750;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0," + zIn.toFixed(0) + "px) rotateX(6deg) rotateY(" + gentleY.toFixed(2) + "deg) scale(" + scIn.toFixed(3) + ")";
        CORE_GLOW_EL.style.opacity = "0.66";
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.72 - pullBack * 0.44).toFixed(3) + ")";
        SHINE_EL.style.backgroundPosition = (140 - s2p * 170).toFixed(0) + "% 0";
      } else if (elapsed < T_S3_END) {
        var u = Math.min(1, (elapsed - T_S2_END) / T_FLIGHT);
        worldEngine.draw(CTX, dt, sec, 1.9 + u * u * 6.0, true);
        var expC = (Math.exp(3.9 * u) - 1) / (Math.exp(3.9) - 1);
        var sc = 0.12 + expC * 0.93, z = -1750 * (1 - expC), tx = (1 - expC) * 18;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0," + z.toFixed(0) + "px) rotateX(" + tx.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
        CORE_GLOW_EL.style.opacity = (0.45 + expC * 0.50).toFixed(2);
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.28 + expC * 0.88).toFixed(3) + ")";
        SHINE_EL.style.backgroundPosition = (145 - u * 145).toFixed(0) + "% 0";
      } else {
        var h = Math.min(1, (elapsed - T_S3_END) / T_HERO_HOLD);
        worldEngine.draw(CTX, dt, sec, 0.52, false);
        if (!lockFired) { lockFired = true; safeVibrate([18, 24, 22]); }
        var settle = 1.0 + Math.exp(-h * 11.0) * Math.cos(h * Math.PI * 2.5) * 0.048;
        var rotY = Math.sin(h * Math.PI * 2.0) * 7.5, rotX = Math.sin(h * Math.PI) * 2.8;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0,0) rotateY(" + rotY.toFixed(2) + "deg) rotateX(" + rotX.toFixed(2) + "deg) scale(" + settle.toFixed(3) + ")";
        SHOCK_EL.style.opacity = Math.max(0, 1 - h * 2.4).toFixed(2);
        SHOCK_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.28 + h * 6.5).toFixed(2) + ")";
        var flOp = h < 0.18 ? (h / 0.18) : (h < 0.42 ? (1 - (h - 0.18) / 0.24) : 0);
        FLARE_EL.style.opacity = (flOp * 0.92).toFixed(2);
        FLARE_EL.style.transform = "translate3d(-50%,-50%,0) scaleX(" + (0.25 + Math.min(1, h * 2.5) * 0.85).toFixed(2) + ")";
        var sweepPos = (h < 0.5) ? (140 - (h * 2) * 180) : (140 - ((h - 0.5) * 2) * 180);
        SHINE_EL.style.backgroundPosition = sweepPos.toFixed(0) + "% 0";
      }

      if (elapsed < TOTAL_MS) requestAnimationFrame(tick);
      else finishPortal();
    }
    requestAnimationFrame(tick);
  }

  window.SN_MKB_PLAY_PORTAL = playMkbRubikPortal;

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    if (WORD_DICT_MODAL && WORD_DICT_MODAL.classList.contains("sn-open")) { closeWordDictModal(); return; }
    if (ALL_BOOKS_MODAL && ALL_BOOKS_MODAL.classList.contains("sn-open")) { closeAllBooksModal(); return; }
    if (TAOS_MODAL && TAOS_MODAL.classList.contains("sn-open")) { closeTaosModal(); return; }
  });

  /* ============================================================================
     PART 9: ZERO-INTERFERENCE CLICK ROUTER (ALL BOOKS + 10 BOOKS + FUTURE BOOKS)
     ============================================================================ */
  var KNOWN_BOOK_RX = /\b(two\s+aspirants|10\s*books?\s*that\s*(?:will\s*)?change\s*(?:u|you)|ramayana|mahabharata|bhagavad\s*gita|gita|chaturveda|4\s*vedas|vedas|atomic\s*habits|deep\s*work|eat\s*that\s*frog|7\s*habits|seven\s*habits|subconscious\s*mind|mindset|wings\s*of\s*fire|ikigai|psychology\s*of\s*money|money\s*psych|win\s*friends|influence\s*people|rich\s*dad|poor\s*dad|alchemist|think\s+and\s+grow\s+rich|monk\s+who\s+sold|can'?t\s+hurt\s+me|power\s+of\s+now|subtle\s+art)\b/i;
  var IGNORE_RX = /\b(close|next|prev|previous|audio|listen|speak|pause|stop|hindi|english|hinglish|translate|bookmark|share|copy|download|glossary|buy\s+original|read\s+50|part\s*\d+|chapter\s*\d+|sarga|parva|adhyaya|sukta|estimate|cut-?off|admit\s*card|result|syllabus|mock\s*test)\b/i;

  function isInsideBookSection(el) {
    var cur = el;
    for (var d = 0; d < 12 && cur && cur !== document.body; d++) {
      var meta = (String(cur.id || "") + " " + String(cur.className || "")).toLowerCase();
      if (/(mkb|rubik|cube|grantha|booster|book|tenbook|10book|library|shelf|premium)/.test(meta)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function extractTrigger(startEl) {
    var cur = startEl;
    for (var d = 0; d < 6 && cur && cur !== document.body; d++) {
      if (cur.classList && (cur.classList.contains("sn-v6-cube-stage") || cur.getAttribute("data-sn-proxy-open") === "1")) return null;
      if (cur.id === "snTaosModalRoot" || cur.id === "snAllBooksRoot" || (cur.closest && (cur.closest("#snTaosModalRoot") || cur.closest("#snAllBooksRoot") || cur.closest(".sn-taos-tenbooks-card")))) return null;
      var tag = cur.tagName, cls = String(cur.className || ""), cid = String(cur.id || "");
      var onclickStr = String(cur.getAttribute ? (cur.getAttribute("onclick") || "") : "");
      var dataBook = String((cur.getAttribute && (cur.getAttribute("data-book") || cur.getAttribute("data-book-id") || cur.getAttribute("data-book-name") || cur.getAttribute("data-grantha"))) || "").trim();
      var clickable = (tag === "BUTTON" || tag === "A" || !!onclickStr || !!dataBook || (cur.getAttribute && cur.getAttribute("role") === "button") || /(book-card|book-tile|book-item|mkb-card|grantha-card|ten-?book)/i.test(cls + " " + cid));
      if (clickable) {
        if (cur.__snSkipPortal) return null;
        var rawTxt = String(cur.textContent || "").replace(/\s+/g, " ").trim();
        if (rawTxt.length > 165) { cur = cur.parentElement; continue; }
        if (IGNORE_RX.test(rawTxt) && !/^open\s+/i.test(rawTxt) && !/10\s*books?\s*that/i.test(rawTxt)) return null;
        var combined = (dataBook + " " + rawTxt + " " + onclickStr).trim();
        var m = combined.match(KNOWN_BOOK_RX);
        if (m) {
          var isTenBtn = /10\s*books?\s*that/i.test(m[0]);
          if (isTenBtn || isInsideBookSection(cur) || /\b(open|grantha|book|mkb|cube|rubik)\b/i.test(combined)) {
            var hEl = cur.querySelector && cur.querySelector("h1,h2,h3,h4,.title,.book-title,.book-name,strong");
            var picked = isTenBtn ? "10 BOOKS THAT CHANGE U" : ((hEl && hEl.textContent) ? hEl.textContent.trim() : (rawTxt || dataBook || m[0]));
            return { el: cur, title: cleanBookDisplayTitle(picked) || m[0], hint: (dataBook + " " + m[0] + " " + onclickStr).trim() };
          }
        }
        if (isInsideBookSection(cur) && /(book-card|book-tile|book-item|ten-?book|mkb-book)/i.test(cls + " " + cid)) {
          var h2 = cur.querySelector && cur.querySelector("h1,h2,h3,h4,.title,.book-title,.book-name,strong");
          var customNm = cleanBookDisplayTitle((h2 && h2.textContent) || dataBook || rawTxt);
          if (customNm && customNm.length >= 3 && !IGNORE_RX.test(customNm)) return { el: cur, title: customNm, hint: customNm };
        }
      }
      cur = cur.parentElement;
    }
    return null;
  }

  var scheduleMicro = (typeof queueMicrotask === "function") ? queueMicrotask : function (fn) { Promise.resolve().then(fn); };

  document.addEventListener("click", function (ev) {
    if (IS_PLAYING) {
      if (ev.isTrusted && PORTAL_EL && PORTAL_EL.contains(ev.target)) return;
      if (ev.isTrusted) { ev.preventDefault(); ev.stopImmediatePropagation(); }
      return;
    }
    if (!ev.isTrusted) return;
    var target = ev.target;
    if (!target) return;

    // Intercept ANY "Back to All Books" / "All Books" / "All Granthas" button (from native OR custom modals!)
    var btnEl = target.closest ? target.closest("button, a, [role='button'], .sn-go-allbooks, .sn-injected-allbooks-btn") : null;
    if (btnEl && !btnEl.closest("#snAllBooksRoot") && !btnEl.closest("#snMkbPortalRootV6")) {
      var bTxt = String(btnEl.textContent || "").replace(/[\uFE0E\uFE0F]/g, "").replace(/\s+/g, " ").trim();
      var isAllBooksTrigger = btnEl.classList.contains("sn-go-allbooks")
        || btnEl.classList.contains("sn-injected-allbooks-btn")
        || (bTxt.length <= 48 && /\b(?:back\s+to\s+)?all\s+(?:\d+\s+)?(?:books|granthas)\b/i.test(bTxt));
      if (isAllBooksTrigger) {
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
        openUniversalAllBooksModal();
        return;
      }
    }

    if ((PORTAL_EL && PORTAL_EL.contains(target)) || (TAOS_MODAL && TAOS_MODAL.contains(target)) || (ALL_BOOKS_MODAL && ALL_BOOKS_MODAL.contains(target)) || (target.closest && target.closest(".sn-taos-tenbooks-card"))) return;

    var info = extractTrigger(target);
    if (!info || !info.el) {
      setTimeout(function () { applyFiveBenefitsParity(); injectTenBooksTopCard(); syncBackgroundScrollLock(); }, 100);
      return;
    }

    var el = info.el;
    var isExternalHref = (el.tagName === "A" && el.getAttribute("href") && !/^(#|javascript:)/i.test(el.getAttribute("href").trim()));
    if (isExternalHref) {
      var destHref = el.href, destTarget = el.target;
      ev.preventDefault(); ev.stopImmediatePropagation();
      playMkbRubikPortal(info.title, info.hint, function () {
        if (destTarget === "_blank") window.open(destHref, "_blank");
        else window.location.href = destHref;
      });
    } else {
      scheduleMicro(function () {
        playMkbRubikPortal(info.title, info.hint, function () {
          applyFiveBenefitsParity();
          injectTenBooksTopCard();
          syncBackgroundScrollLock();
        });
      });
    }
  }, true);

  /* ============================================================================
     PART 10: CLEAN BOOT, IDLE PREFETCH (0ms OPEN!) & LIGHTWEIGHT OBSERVER
     ============================================================================ */
  function warmInstantCovers() {
    try {
      var tenChars = (BOOK_THEMES[0] && BOOK_THEMES[0].chars) || [];
      for (var i = 0; i < tenChars.length; i++) getLuxuryBookEmblem(tenChars[i], BOOK_THEMES[0].accent1);
      probeTaosLiveCoverOnce();
    } catch (_e) {}
  }

  function bootAll() {
    injectStylesOnce();
    warmInstantCovers();
    buildHomepageRubikCube();
    applyFiveBenefitsParity();
    injectTenBooksTopCard();
    syncBackgroundScrollLock();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootAll);
  else bootAll();
  setTimeout(bootAll, 450);
  setTimeout(function () { bootAll(); prefetchTaosJson().catch(function () {}); }, 1200);

  if (typeof MutationObserver !== "undefined") {
    var obsT = null;
    var obs = new MutationObserver(function () {
      if (obsT) return;
      obsT = setTimeout(function () {
        obsT = null;
        if (!document.querySelector('.sn-v6-cube-stage[data-sn-v81="1"]')) buildHomepageRubikCube();
        applyFiveBenefitsParity();
        injectTenBooksTopCard();
        syncBackgroundScrollLock();
      }, 200);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
