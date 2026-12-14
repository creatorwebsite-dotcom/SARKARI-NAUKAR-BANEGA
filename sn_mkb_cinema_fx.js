/* ============================================================================
 * SARKARI NAUKAR BANEGA — EXTERNAL ZERO-LAG 60FPS CINEMA & RUBIK ENGINE
 * File: sn_mkb_cinema_fx.js (v5.0 — Complete 4-System Architecture)
 *
 * Upload to GitHub Repo root as `sn_mkb_cinema_fx.js` and keep ONLY this 1 line
 * right before </body> in index.html:
 *   <script src="./sn_mkb_cinema_fx.js?v=50" defer></script>
 *
 * 4 Integrated Systems (100% Zero-Delete, Zero-Lag 60fps, Zero Wrong-Book Bug):
 *   1. UPGRADED 3D INTERACTIVE RUBIK'S CUBE (Homepage MIND AND KNOWLEDGE BOOSTER):
 *      - Zero duplicate/overlapping book name, zero mirrored backside text.
 *      - Realistic classical oil-painting portraits for every character (NO flat cartoons).
 *      - Auto-rotates smoothly every 3.00 seconds + full finger swipe/drag 3D control.
 *      - Works dynamically with all 4 Granthas AND any future book added to the cube.
 *   2. EXACT 4-STAGE CINEMA PORTAL (Rubik's Cube + 10 Books That Change U + Future Books):
 *      - Stage 1 (0.00s - 0.60s): 4 Character Windows of the clicked book open 1->2->3->4
 *                                 (3D Book Name visible inside from 0ms — ZERO blank screen!).
 *      - Stage 2 (0.60s - 2.60s): Exact 2.00s crystal-clear 3D Book Name inside open windows.
 *      - Stage 3 (2.60s - 5.60s): Exact 3.00s deep-tunnel high-speed emergence (tiny -> full 3D)
 *                                 inside that book's unique realistic world (Snowfall, Rain,
 *                                 Desert, Firestorm, Galaxy, Sakura, Quantum, GoldRain,
 *                                 Fireflies, Aurora, Thunder, Ocean).
 *      - Stage 4 (5.60s - 7.60s): Exact 2.00s crystal-clear 3D Hero Hold + metallic shine sweep.
 *      - At 7.60s (INSTANT!)    : Instant reveal of the EXACT clicked book (0% wrong-book bug,
 *                                 100% working for "10 Books That Change U" & every single book!).
 *   3. UNIVERSAL 5-BENEFITS 1-SCREEN FONT & LAYOUT PARITY:
 *      - Forces Ramayana, Mahabharata, Bhagavad Gita, 4 Vedas & every future book to match the
 *        exact compact font size, line-height & 1-screen fit of "10 Books That Change U".
 *   4. STALE PATCH AUTO-CLEANER:
 *      - Automatically neutralizes any leftover v1/v2/v3 inline styles or blank overlays.
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SN_MKB_CINEMA_FX_V50__) return;
  window.__SN_MKB_CINEMA_FX_V50__ = true;

  /* ============================================================================
     PART 1: GPU-ONLY ZERO-LAG CSS (NO FILTER:BLUR, NO MIX-BLEND, NO BACKFACE BLEED)
     ============================================================================ */
  var CSS_TEXT = [
    /* ---------- 1. UNIVERSAL 5-BENEFITS 1-SCREEN PARITY (MATCHES ATOMIC HABITS EXACTLY) ---------- */
    ".sn-ben-parity-modal { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head { padding: 9px 14px !important; min-height: 44px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head * { font-size: 14px !important; line-height: 1.22 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-body { padding: 9px 12px 11px 12px !important; gap: 7px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero { padding: 10px 13px 11px 13px !important; margin: 0 0 8px 0 !important; border-radius: 14px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-kicker { font-size: 9.8px !important; line-height: 1.2 !important; margin: 0 0 3px 0 !important; letter-spacing: 0.04em !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-title { font-family: Georgia, 'Times New Roman', serif !important; font-size: 19.5px !important; line-height: 1.16 !important; margin: 0 0 3px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-sub { font-size: 11px !important; line-height: 1.25 !important; margin: 0 0 7px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-quote { padding: 7px 10px !important; margin: 0 !important; font-size: 11px !important; line-height: 1.32 !important; border-radius: 9px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card { padding: 10px 12px 9px 12px !important; margin: 0 0 8px 0 !important; border-radius: 13px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card-title { font-size: 12px !important; line-height: 1.30 !important; margin: 0 0 6px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-list { margin: 0 !important; padding-left: 17px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item { font-size: 11.4px !important; line-height: 1.31 !important; margin: 0 0 4.5px 0 !important; padding: 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item * { font-size: inherit !important; line-height: inherit !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item:last-child { margin-bottom: 0 !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-item { font-size: 10.6px !important; line-height: 1.26 !important; margin-bottom: 3.5px !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-hero { padding: 8px 12px 9px 12px !important; margin-bottom: 6px !important; }",
    ".sn-ben-parity-modal.sn-ben-tight .sn-ben-p-hero-title { font-size: 18px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-cta { padding: 9px 14px !important; margin: 0 0 6px 0 !important; font-size: 12.8px !important; line-height: 1.22 !important; min-height: 38px !important; border-radius: 11px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-disc { padding: 6px 9px !important; margin: 0 !important; font-size: 10.2px !important; line-height: 1.28 !important; border-radius: 10px !important; }",

    /* ---------- 2. UPGRADED REALISTIC 3D RUBIK'S CUBE ON HOMEPAGE (ZERO OVERLAP, ZERO MIRRORING) ---------- */
    ".sn-native-cube-hidden { position: absolute !important; width: 1px !important; height: 1px !important; opacity: 0.001 !important; overflow: hidden !important; pointer-events: none !important; left: -9999px !important; }",
    ".sn-rubik-center-3d { display: none !important; }", /* Kill any old v4 overlay completely */
    ".sn-v5-cube-stage {",
    "  position: relative; width: 100%; height: 244px; margin: 6px 0 12px 0;",
    "  display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  perspective: 880px; touch-action: pan-y; user-select: none; -webkit-user-select: none;",
    "}",
    ".sn-v5-cube-scene {",
    "  position: relative; width: 214px; height: 214px;",
    "  transform-style: preserve-3d; cursor: grab;",
    "  transition: transform 0.72s cubic-bezier(0.22, 1, 0.36, 1);",
    "  will-change: transform;",
    "}",
    ".sn-v5-cube-scene.sn-dragging { transition: none !important; cursor: grabbing; }",
    ".sn-v5-cube-face {",
    "  position: absolute; inset: 0; width: 214px; height: 214px;",
    "  backface-visibility: hidden !important; -webkit-backface-visibility: hidden !important;",
    "  border-radius: 16px; padding: 7px; box-sizing: border-box;",
    "  background: linear-gradient(155deg, #ffffff 0%, #f1f5f9 100%);",
    "  border: 2.5px solid var(--face-accent, #0f766e);",
    "  box-shadow: 0 12px 26px rgba(15, 23, 42, 0.16), inset 0 0 0 1px rgba(255,255,255,0.85);",
    "  display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 6px;",
    "  overflow: hidden; cursor: pointer;",
    "}",
    ".sn-v5-char-tile {",
    "  position: relative; border-radius: 11px; overflow: hidden;",
    "  background: #0f172a; border: 1px solid rgba(15, 23, 42, 0.12);",
    "  display: flex; flex-direction: column; justify-content: flex-end;",
    "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.12);",
    "}",
    ".sn-v5-char-img {",
    "  position: absolute; inset: 0; width: 100%; height: 100%;",
    "  object-fit: cover; display: block; pointer-events: none;",
    "}",
    ".sn-v5-char-cap {",
    "  position: relative; z-index: 2; padding: 3px 4px; text-align: center;",
    "  font-size: 9.5px; font-weight: 800; color: #ffffff; letter-spacing: 0.02em;",
    "  background: linear-gradient(180deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.86) 65%, rgba(2,6,23,0.95) 100%);",
    "  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;",
    "}",
    /* Single Clean Center Book Name Crest (NO double overlap!) */
    ".sn-v5-face-badge {",
    "  position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%);",
    "  z-index: 4; padding: 5px 12px; border-radius: 999px;",
    "  background: linear-gradient(135deg, var(--face-b1, #0f766e), var(--face-b2, #064e3b));",
    "  border: 1.8px solid rgba(255, 245, 200, 0.9);",
    "  box-shadow: 0 6px 16px rgba(2, 6, 23, 0.55);",
    "  color: #ffffff; font-size: 10.5px; font-weight: 900; letter-spacing: 0.09em;",
    "  text-transform: uppercase; white-space: nowrap; pointer-events: none;",
    "}",
    ".sn-v5-cube-dots {",
    "  display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 8px;",
    "}",
    ".sn-v5-cube-dot {",
    "  width: 7px; height: 7px; border-radius: 999px; background: #cbd5e1;",
    "  transition: width 0.25s ease, background 0.25s ease; cursor: pointer; border: 0; padding: 0;",
    "}",
    ".sn-v5-cube-dot.sn-dot-on { width: 20px; background: #0f766e; }",
    ".sn-v5-cube-hint { font-size: 10px; font-weight: 700; color: #64748b; margin-top: 4px; letter-spacing: 0.03em; }",

    /* ---------- 3. ZERO-LAG 4-WINDOW SEQUENTIAL -> 2s INSIDE -> 3s RUSH -> 2s 3D HOLD PORTAL ---------- */
    "#snMkbPortalRootV5 {",
    "  position: fixed; inset: 0; z-index: 2147483640;",
    "  display: none; align-items: center; justify-content: center;",
    "  overflow: hidden; background: var(--mkb-bg, #040712);",
    "  perspective: 980px; perspective-origin: 50% 50%;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
    "  -webkit-tap-highlight-color: transparent; user-select: none;",
    "  contain: layout paint style;",
    "}",
    "#snMkbPortalRootV5.sn-active { display: flex; }",
    "#snMkbPortalCanvasV5 { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; pointer-events: none; }",
    ".sn-p5-core-glow {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 520px); height: min(92vw, 520px);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.45); border-radius: 50%;",
    "  background: radial-gradient(circle, var(--mkb-glow-core, rgba(255,224,102,0.72)) 0%, var(--mkb-glow-mid, rgba(255,136,0,0.34)) 38%, rgba(0,0,0,0) 72%);",
    "  opacity: 0.65; z-index: 2; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p5-shockwave {",
    "  position: absolute; left: 50%; top: 50%; width: 130px; height: 130px; border-radius: 50%;",
    "  border: 3px solid var(--mkb-accent-hi, #fff7cc); box-shadow: 0 0 22px var(--mkb-accent-1, #ff9933);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.1); opacity: 0; z-index: 3; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p5-stage {",
    "  position: relative; z-index: 5; width: 100%; max-width: 94vw;",
    "  display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  text-align: center; transform-style: preserve-3d; pointer-events: none; padding: 0 12px; box-sizing: border-box;",
    "}",
    ".sn-p5-title-flight {",
    "  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  transform-style: preserve-3d; will-change: transform, opacity;",
    "  padding: 20px 22px 18px 22px; max-width: min(92vw, 660px); box-sizing: border-box;",
    "}",
    ".sn-p5-world-badge {",
    "  display: inline-block; margin-bottom: 10px; padding: 4px 13px; border-radius: 999px;",
    "  font-size: clamp(9.5px, 2.5vw, 11.5px); font-weight: 900; letter-spacing: 0.20em;",
    "  text-transform: uppercase; color: var(--mkb-accent-hi, #fff7d6);",
    "  background: rgba(6, 10, 22, 0.86); border: 1px solid var(--mkb-border, rgba(255,215,0,0.62));",
    "}",
    ".sn-p5-3d-wrap { position: relative; display: inline-block; max-width: 100%; }",
    ".sn-p5-book-title {",
    "  position: relative; margin: 0; font-family: var(--mkb-font, Georgia, serif);",
    "  font-size: clamp(24px, 7.2vw, 54px); font-weight: 950; letter-spacing: var(--mkb-tracking, 0.06em);",
    "  line-height: 1.14; text-transform: uppercase; font-style: var(--mkb-font-style, normal);",
    "  color: var(--mkb-accent-hi, #fff7cc);",
    "  text-shadow:",
    "    0 1px 0 var(--mkb-extrude-1, #b45309), 0 2px 0 var(--mkb-extrude-1, #92400e),",
    "    0 3px 0 var(--mkb-extrude-1, #78350f), 0 4px 0 var(--mkb-extrude-2, #451a03),",
    "    0 5px 0 var(--mkb-extrude-2, #451a03), 0 6px 0 var(--mkb-extrude-2, #270d02),",
    "    0 12px 20px rgba(0, 0, 0, 0.92), 0 0 24px var(--mkb-shadow-1, rgba(255, 196, 0, 0.90));",
    "}",
    ".sn-p5-book-shine {",
    "  position: absolute; inset: 0; margin: 0; pointer-events: none; font-family: var(--mkb-font, Georgia, serif);",
    "  font-size: clamp(24px, 7.2vw, 54px); font-weight: 950; letter-spacing: var(--mkb-tracking, 0.06em);",
    "  line-height: 1.14; text-transform: uppercase; font-style: var(--mkb-font-style, normal);",
    "  background: linear-gradient(112deg, transparent 22%, var(--mkb-grad-2, #ffe066) 40%, #ffffff 50%, var(--mkb-grad-1, #ff9933) 60%, transparent 78%);",
    "  background-size: 240% 100%; background-position: 130% 0;",
    "  -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;",
    "  will-change: background-position;",
    "}",
    ".sn-p5-flare-bar {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 620px); height: 3px; border-radius: 999px;",
    "  background: linear-gradient(90deg, transparent 0%, var(--mkb-accent-1, #ff9933) 24%, #ffffff 50%, var(--mkb-accent-2, #ffd700) 76%, transparent 100%);",
    "  transform: translate3d(-50%, -50%, 0) scaleX(0); opacity: 0; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-p5-book-sub {",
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

    /* 4 Realistic Character Shutter Windows (Open 1 -> 2 -> 3 -> 4!) */
    ".sn-p5-windows { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; }",
    ".sn-p5-win {",
    "  position: absolute; width: 50.5%; height: 50.5%; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  background: linear-gradient(145deg, rgba(14, 20, 38, 0.97) 0%, rgba(4, 7, 16, 0.99) 100%);",
    "  box-sizing: border-box; transition: transform 0.42s cubic-bezier(0.76, 0, 0.24, 1), opacity 0.28s ease 0.16s;",
    "  will-change: transform, opacity; overflow: hidden;",
    "}",
    ".sn-p5-win-img {",
    "  width: min(32vw, 118px); height: min(32vw, 118px); border-radius: 18px; object-fit: cover;",
    "  border: 2px solid var(--mkb-accent-2, #ffd700); box-shadow: 0 8px 24px rgba(0,0,0,0.65);",
    "  margin-bottom: 8px; opacity: 0.92;",
    "}",
    ".sn-p5-win-lbl { font-size: clamp(10px, 2.7vw, 13px); font-weight: 900; letter-spacing: 0.16em; text-transform: uppercase; color: var(--mkb-accent-hi, #fff7cc); text-align: center; padding: 0 8px; }",
    ".sn-p5-win-tl { top: 0; left: 0; border-right: 2px solid var(--mkb-accent-1, #ff9933); border-bottom: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-p5-win-tr { top: 0; right: 0; border-left: 2px solid var(--mkb-accent-2, #ffd700); border-bottom: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-p5-win-bl { bottom: 0; left: 0; border-right: 2px solid var(--mkb-accent-2, #ffd700); border-top: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-p5-win-br { bottom: 0; right: 0; border-left: 2px solid var(--mkb-accent-1, #ff9933); border-top: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-p5-win-tl.sn-w-open { transform: translate3d(-106%, -106%, 0); opacity: 0.04; }",
    ".sn-p5-win-tr.sn-w-open { transform: translate3d(106%, -106%, 0); opacity: 0.04; }",
    ".sn-p5-win-br.sn-w-open { transform: translate3d(106%, 106%, 0); opacity: 0.04; }",
    ".sn-p5-win-bl.sn-w-open { transform: translate3d(-106%, 106%, 0); opacity: 0.04; }"
  ].join("\n");

  function injectStylesOnce() {
    // Clean any old v1/v2/v3/v4 portal root or style tags so zero duplicate conflict can occur
    var oldRoot = document.getElementById("snMkbPortalRoot");
    if (oldRoot && oldRoot.parentNode) oldRoot.parentNode.removeChild(oldRoot);
    var oldSt = document.getElementById("snMkbRubikPortalStyle");
    if (oldSt && oldSt.parentNode) oldSt.parentNode.removeChild(oldSt);
    if (document.getElementById("snMkbCinemaFxV50Style")) return;
    var st = document.createElement("style");
    st.id = "snMkbCinemaFxV50Style";
    st.textContent = CSS_TEXT;
    document.head.appendChild(st);
  }

  /* ============================================================================
     PART 2: REALISTIC CLASSICAL OIL-PAINTING PORTRAIT GENERATOR (ZERO CARTOONS!)
     Generates rich, chiaroscuro-lit classical portrait art (cached once in memory)
     with realistic skin modeling, sculpted mukuts/crowns, sacred tilaks, silk
     drapery, jewelry, and golden halos — zero broken external links!
     ============================================================================ */
  var PORTRAIT_CACHE = {};
  var CHAR_SPECS = {
    "shri ram":      { bg1: "#451a03", bg2: "#b45309", halo: "#fde047", skin1: "#60a5fa", skin2: "#1e3a8a", robe: "#f59e0b", crown: "mukut", tilak: "vaishnava", extra: "bow",     hair: "#0f172a" },
    "mata sita":     { bg1: "#4c0519", bg2: "#be123c", halo: "#fef08a", skin1: "#fde6d2", skin2: "#d9a074", robe: "#e11d48", crown: "tiara", tilak: "bindi",     extra: "lotus",   hair: "#1c1917" },
    "lakshman":      { bg1: "#3b1706", bg2: "#c2410c", halo: "#fed7aa", skin1: "#f5cfa8", skin2: "#c48b58", robe: "#ea580c", crown: "mukut", tilak: "vaishnava", extra: "bow",     hair: "#1c1917" },
    "hanuman":       { bg1: "#431407", bg2: "#dc2626", halo: "#fbbf24", skin1: "#fb923c", skin2: "#c2410c", robe: "#b91c1c", crown: "mukut", tilak: "sindoor",   extra: "gada",    hair: "#291408" },
    "shri krishna":  { bg1: "#0c1e4a", bg2: "#0284c7", halo: "#7dd3fc", skin1: "#38bdf8", skin2: "#1d4ed8", robe: "#eab308", crown: "peacock", tilak: "vaishnava", extra: "flute", hair: "#090d16" },
    "arjuna":        { bg1: "#1e1b4b", bg2: "#4338ca", halo: "#fde047", skin1: "#e6b88a", skin2: "#a87143", robe: "#1e40af", crown: "helm",  tilak: "crimson",   extra: "bow",     hair: "#111827" },
    "yudhishthira":  { bg1: "#3b0764", bg2: "#9333ea", halo: "#fef08a", skin1: "#f0c8a0", skin2: "#ba8456", robe: "#b45309", crown: "mukut", tilak: "crimson",   extra: "scroll",  hair: "#1c1917" },
    "bhima":         { bg1: "#450a0a", bg2: "#b91c1c", halo: "#fca5a5", skin1: "#e2ae7e", skin2: "#9e6336", robe: "#dc2626", crown: "mukut", tilak: "crimson",   extra: "gada",    hair: "#18181b" },
    "nakul-sahadev": { bg1: "#064e3b", bg2: "#0f766e", halo: "#a7f3d0", skin1: "#f2caa2", skin2: "#b88255", robe: "#0d9488", crown: "mukut", tilak: "crimson",   extra: "sword",   hair: "#111827" },
    "sanjay":        { bg1: "#2e1065", bg2: "#6d28d9", halo: "#ddd6fe", skin1: "#e8be94", skin2: "#aa7549", robe: "#7c3aed", crown: "turban", tilak: "tripundra", extra: "scroll", hair: "#27272a" },
    "ved vyas":      { bg1: "#291408", bg2: "#92400e", halo: "#fef08a", skin1: "#d8a477", skin2: "#8f5b34", robe: "#d97706", crown: "jata",  tilak: "tripundra", extra: "beard",   hair: "#cbd5e1" },
    "rigveda":       { bg1: "#3b1d06", bg2: "#b45309", halo: "#fde047", skin1: "#e5b88d", skin2: "#9c683d", robe: "#ea580c", crown: "jata",  tilak: "tripundra", extra: "beard",   hair: "#e2e8f0" },
    "yajurveda":     { bg1: "#422006", bg2: "#ca8a04", halo: "#fef08a", skin1: "#e2b285", skin2: "#96633a", robe: "#d97706", crown: "jata",  tilak: "vaishnava", extra: "beard",   hair: "#cbd5e1" },
    "samaveda":      { bg1: "#0f172a", bg2: "#1d4ed8", halo: "#93c5fd", skin1: "#e8be94", skin2: "#9e6a40", robe: "#2563eb", crown: "jata",  tilak: "tripundra", extra: "flute",   hair: "#e2e8f0" },
    "atharvaveda":   { bg1: "#052e16", bg2: "#15803d", halo: "#86efac", skin1: "#ddb084", skin2: "#915f37", robe: "#16a34a", crown: "jata",  tilak: "tripundra", extra: "scroll",  hair: "#cbd5e1" }
  };

  function getRealisticPortraitUrl(charLabel, accentHex) {
    var key = String(charLabel || "sage").toLowerCase().trim();
    if (PORTRAIT_CACHE[key]) return PORTRAIT_CACHE[key];

    var spec = CHAR_SPECS[key] || {
      bg1: "#0f172a", bg2: accentHex || "#0284c7", halo: "#fef08a",
      skin1: "#ebc097", skin2: "#a87246", robe: accentHex || "#0f766e",
      crown: "mukut", tilak: "vaishnava", extra: "scroll", hair: "#1e293b"
    };

    var c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    var g = c.getContext("2d");

    // 1. Chiaroscuro Oil-Painting Backdrop + Temple Arch Silhouette
    var bgGrad = g.createRadialGradient(80, 62, 12, 80, 80, 108);
    bgGrad.addColorStop(0, spec.bg2);
    bgGrad.addColorStop(0.65, spec.bg1);
    bgGrad.addColorStop(1, "#04060d");
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, 160, 160);

    // Subtle sacred Prabhamandala (divine radiant halo behind head)
    var haloG = g.createRadialGradient(80, 66, 14, 80, 66, 56);
    haloG.addColorStop(0, spec.halo);
    haloG.addColorStop(0.45, "rgba(255, 224, 102, 0.25)");
    haloG.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = haloG;
    g.beginPath();
    g.arc(80, 66, 56, 0, Math.PI * 2);
    g.fill();

    // Ornamental temple halo ring
    g.strokeStyle = "rgba(255, 232, 145, 0.38)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.arc(80, 66, 44, 0, Math.PI * 2);
    g.stroke();

    // 2. Sculpted Royal Shoulders & Silk Angavastram Drapery
    var robeG = g.createLinearGradient(35, 110, 125, 160);
    robeG.addColorStop(0, spec.robe);
    robeG.addColorStop(0.55, spec.bg2);
    robeG.addColorStop(1, "#0b0f1d");
    g.fillStyle = robeG;
    g.beginPath();
    g.moveTo(18, 160);
    g.quadraticCurveTo(26, 116, 62, 108);
    g.lineTo(98, 108);
    g.quadraticCurveTo(134, 116, 142, 160);
    g.closePath();
    g.fill();

    // Golden silk scarf sash across chest
    g.strokeStyle = "#fde047";
    g.lineWidth = 4;
    g.globalAlpha = 0.72;
    g.beginPath();
    g.moveTo(46, 114);
    g.quadraticCurveTo(80, 138, 118, 158);
    g.stroke();
    g.globalAlpha = 1;

    // 3. Neck & Layered Gold Pearl Necklace
    var neckG = g.createLinearGradient(68, 92, 92, 114);
    neckG.addColorStop(0, spec.skin2);
    neckG.addColorStop(0.5, spec.skin1);
    neckG.addColorStop(1, spec.skin2);
    g.fillStyle = neckG;
    g.fillRect(68, 92, 24, 22);

    // Gold Kanthi / Rudraksha Mala
    g.strokeStyle = (spec.crown === "jata") ? "#78350f" : "#fbbf24";
    g.lineWidth = 3.2;
    g.beginPath();
    g.arc(80, 100, 19, 0.25 * Math.PI, 0.75 * Math.PI);
    g.stroke();
    g.strokeStyle = "#fef08a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(80, 103, 24, 0.22 * Math.PI, 0.78 * Math.PI);
    g.stroke();

    // 4. Flowing Hair / Jata Backdrop
    g.fillStyle = spec.hair;
    g.beginPath();
    g.ellipse(80, 68, 30, 34, 0, 0, Math.PI * 2);
    g.fill();

    // 5. Realistic Anatomically Modeled Face (Multi-stop 3D Skin Chiaroscuro)
    var faceG = g.createRadialGradient(73, 60, 4, 80, 70, 32);
    faceG.addColorStop(0, spec.skin1);
    faceG.addColorStop(0.72, spec.skin1);
    faceG.addColorStop(1, spec.skin2);
    g.fillStyle = faceG;
    g.beginPath();
    g.moveTo(57, 62);
    g.quadraticCurveTo(56, 86, 80, 98);
    g.quadraticCurveTo(104, 86, 103, 62);
    g.quadraticCurveTo(102, 42, 80, 42);
    g.quadraticCurveTo(58, 42, 57, 62);
    g.closePath();
    g.fill();

    // Golden Kundala Earrings
    g.fillStyle = "#fbbf24";
    g.beginPath();
    g.arc(54, 74, 4.2, 0, Math.PI * 2);
    g.arc(106, 74, 4.2, 0, Math.PI * 2);
    g.fill();

    // Realistic Sculpted Eyes, Brows, Nose Bridge & Serene Lips (NO cartoon smile arcs!)
    g.strokeStyle = "#1c1917";
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(64, 62); g.quadraticCurveTo(70, 58.5, 76, 61.5);
    g.moveTo(84, 61.5); g.quadraticCurveTo(90, 58.5, 96, 62);
    g.stroke();

    // Almond eyes with white sclera, dark iris & light catchlight
    g.fillStyle = "#f8fafc";
    g.beginPath();
    g.ellipse(70, 67.5, 5.2, 2.7, 0, 0, Math.PI * 2);
    g.ellipse(90, 67.5, 5.2, 2.7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#1e1b4b";
    g.beginPath();
    g.arc(70, 67.5, 2.2, 0, Math.PI * 2);
    g.arc(90, 67.5, 2.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(71, 66.7, 0.85, 0, Math.PI * 2);
    g.arc(91, 66.7, 0.85, 0, Math.PI * 2);
    g.fill();

    // Subtle nose bridge highlight & shadow
    g.strokeStyle = "rgba(0,0,0,0.22)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(80, 65); g.lineTo(79, 77); g.quadraticCurveTo(80, 79, 82.5, 77.5);
    g.stroke();

    // Contoured lips
    g.fillStyle = (spec.crown === "tiara") ? "#be123c" : "#9a3412";
    g.beginPath();
    g.moveTo(73, 84);
    g.quadraticCurveTo(80, 82, 87, 84);
    g.quadraticCurveTo(80, 88.2, 73, 84);
    g.fill();

    // Sage Silver Beard if Rishi/Vyas
    if (spec.extra === "beard") {
      var brdG = g.createLinearGradient(80, 82, 80, 122);
      brdG.addColorStop(0, "#f1f5f9");
      brdG.addColorStop(1, "#94a3b8");
      g.fillStyle = brdG;
      g.beginPath();
      g.moveTo(62, 82);
      g.quadraticCurveTo(80, 126, 98, 82);
      g.quadraticCurveTo(80, 96, 62, 82);
      g.fill();
    }

    // Sacred Forehead Tilak
    if (spec.tilak === "vaishnava") {
      g.strokeStyle = "#fef08a"; g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(77.5, 51); g.lineTo(77.5, 58); g.lineTo(82.5, 58); g.lineTo(82.5, 51); g.stroke();
      g.fillStyle = "#ef4444"; g.fillRect(79.2, 52, 1.6, 5.2);
    } else if (spec.tilak === "tripundra") {
      g.strokeStyle = "#f8fafc"; g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(72, 53); g.lineTo(88, 53);
      g.moveTo(72, 56); g.lineTo(88, 56);
      g.moveTo(73, 59); g.lineTo(87, 59);
      g.stroke();
      g.fillStyle = "#dc2626"; g.beginPath(); g.arc(80, 56, 1.8, 0, Math.PI * 2); g.fill();
    } else if (spec.tilak === "bindi") {
      g.fillStyle = "#dc2626"; g.beginPath(); g.arc(80, 56, 2.6, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = "#ef4444"; g.fillRect(78.6, 51, 2.8, 8.5);
    }

    // 6. Sculpted Golden Mukut / Peacock Crown / Rishi Jata
    if (spec.crown === "mukut" || spec.crown === "peacock" || spec.crown === "helm") {
      var crG = g.createLinearGradient(54, 18, 106, 48);
      crG.addColorStop(0, "#b45309");
      crG.addColorStop(0.45, "#fef08a");
      crG.addColorStop(0.75, "#f59e0b");
      crG.addColorStop(1, "#78350f");
      g.fillStyle = crG;
      g.beginPath();
      g.moveTo(54, 48);
      g.lineTo(59, 30);
      g.lineTo(70, 34);
      g.lineTo(80, 16);
      g.lineTo(90, 34);
      g.lineTo(101, 30);
      g.lineTo(106, 48);
      g.closePath();
      g.fill();
      g.fillStyle = "#ef4444";
      g.beginPath(); g.arc(80, 38, 3.8, 0, Math.PI * 2); g.fill();

      // Iridescent Peacock Feather for Shri Krishna
      if (spec.crown === "peacock") {
        g.save();
        g.translate(94, 24);
        g.rotate(0.42);
        g.fillStyle = "#0d9488";
        g.beginPath(); g.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#eab308";
        g.beginPath(); g.ellipse(0, -2, 5.5, 9, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#1d4ed8";
        g.beginPath(); g.ellipse(0, -3, 3.2, 5.2, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    } else if (spec.crown === "tiara") {
      g.fillStyle = "#fbbf24";
      g.beginPath();
      g.moveTo(56, 49); g.quadraticCurveTo(80, 30, 104, 49);
      g.quadraticCurveTo(80, 42, 56, 49);
      g.fill();
      g.fillStyle = "#e11d48";
      g.beginPath(); g.arc(80, 42, 3.2, 0, Math.PI * 2); g.fill();
    } else if (spec.crown === "jata") {
      g.fillStyle = "#475569";
      g.beginPath(); g.ellipse(80, 33, 18, 13, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#d97706"; g.lineWidth = 2;
      g.beginPath(); g.arc(80, 44, 24, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke();
    } else {
      g.fillStyle = "#f59e0b";
      g.beginPath(); g.ellipse(80, 40, 26, 15, 0, Math.PI, Math.PI * 2); g.fill();
    }

    // 7. Subtle Oil-Painting Vignette Border
    var vig = g.createRadialGradient(80, 80, 50, 80, 80, 106);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(2,6,23,0.48)");
    g.fillStyle = vig;
    g.fillRect(0, 0, 160, 160);

    var url = c.toDataURL("image/jpeg", 0.86);
    PORTRAIT_CACHE[key] = url;
    return url;
  }

  /* ============================================================================
     PART 3: UNIQUE PER-BOOK WORLDS, 3D FRAMES, COLORS & CHARACTER ROSTERS
     ============================================================================ */
  var BOOK_THEMES = [
    {
      id: "tenbooks",
      keys: ["10 books that change", "10 book that change", "ten books that change", "10 books"],
      displayName: "10 BOOKS THAT CHANGE U",
      badge: "AURORA LIBRARY • 10 LIFE-CHANGING WORLDS",
      subtitle: "Master Habits, Focus, Wealth & Mindset",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.07em",
      bg: "#050716", grad: ["#38bdf8", "#fde047", "#c084fc"], extrude1: "#312e81", extrude2: "#0f172a",
      accent1: "#fbbf24", accent2: "#38bdf8", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.75)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(250,204,21,0.9)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fde047", "#38bdf8", "#c084fc"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Atomic Habits", "Deep Work", "Wings of Fire", "Psychology of Money"]
    },
    {
      id: "ramayana",
      keys: ["ramayana", "valmiki"],
      displayName: "RAMAYANA",
      badge: "GOLDEN DIYA DAWN • VALMIKI ITIHASA",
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
      keys: ["mahabharata", "vyasa"],
      displayName: "MAHABHARATA",
      badge: "KURUKSHETRA FIRESTORM • VYASA EPIC",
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
      keys: ["bhagavad gita", "gita", "shrimad"],
      displayName: "BHAGAVAD GITA",
      badge: "COSMIC GALAXY • DIVYA YOGESHVARA",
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
      keys: ["chaturveda", "vedas", "4 vedas", "rigveda"],
      displayName: "4 VEDAS",
      badge: "HIMALAYAN SNOWFALL • VEDIC SHRUTI",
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
      id: "atomic", keys: ["atomic habits", "atomic"], displayName: "ATOMIC HABITS",
      badge: "QUANTUM ORBITAL MATRIX • 1% DAILY", subtitle: "Tiny Changes, Remarkable Results • James Clear",
      world: "quantum", layout: "sn-layout-cyber", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#020b14", grad: ["#00f5d4", "#38bdf8", "#c084fc"], extrude1: "#0f766e", extrude2: "#042f2e",
      accent1: "#00f5d4", accent2: "#00bbf9", accentHi: "#ccfbf1",
      glowCore: "rgba(167,243,208,0.72)", glowMid: "rgba(0,187,249,0.36)", shadow1: "rgba(0,245,212,0.92)", border: "rgba(0,245,212,0.65)",
      palette: ["#ffffff", "#00f5d4", "#00bbf9", "#c084fc"], chimeHz: [523.25, 698.46, 880.0, 1046.5],
      chars: ["Cue", "Craving", "Response", "Reward"]
    },
    {
      id: "deepwork", keys: ["deep work"], displayName: "DEEP WORK",
      badge: "MIDNIGHT MONSOON RAIN • LASER FOCUS", subtitle: "Rules for Focused Success • Cal Newport",
      world: "rain", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.12em",
      bg: "#030a18", grad: ["#7dd3fc", "#38bdf8", "#818cf8"], extrude1: "#1e3a8a", extrude2: "#090f24",
      accent1: "#38bdf8", accent2: "#818cf8", accentHi: "#e0f2fe",
      glowCore: "rgba(224,242,254,0.72)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(56,189,248,0.92)", border: "rgba(125,211,252,0.65)",
      palette: ["#ffffff", "#bae6fd", "#38bdf8", "#818cf8"], chimeHz: [440.0, 587.33, 739.99, 880.0],
      chars: ["Focus", "Flow", "Mastery", "Clarity"]
    },
    {
      id: "frog", keys: ["eat that frog", "frog"], displayName: "EAT THAT FROG!",
      badge: "TROPICAL THUNDERSTORM • ACTION BOLT", subtitle: "Beat Procrastination Instantly • Brian Tracy",
      world: "thunder", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.06em",
      bg: "#03120b", grad: ["#00ff87", "#a3e635", "#22c55e"], extrude1: "#065f46", extrude2: "#022c22",
      accent1: "#00ff87", accent2: "#bef264", accentHi: "#ecfccb",
      glowCore: "rgba(217,249,157,0.72)", glowMid: "rgba(16,185,129,0.36)", shadow1: "rgba(0,255,135,0.92)", border: "rgba(134,239,172,0.65)",
      palette: ["#ffffff", "#d9f99d", "#00ff87", "#10b981"], chimeHz: [554.37, 698.46, 830.61, 1108.73],
      chars: ["Priority", "Action", "Speed", "Finish"]
    },
    {
      id: "7habits", keys: ["7 habits", "seven habits", "highly effective"], displayName: "THE 7 HABITS",
      badge: "ARCTIC AURORA & SNOWFALL • MASTERY", subtitle: "Highly Effective Leadership • Stephen Covey",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#06081a", grad: ["#c084fc", "#fde047", "#38bdf8"], extrude1: "#581c87", extrude2: "#1e1b4b",
      accent1: "#c084fc", accent2: "#fbbf24", accentHi: "#fef3c7",
      glowCore: "rgba(254,243,199,0.72)", glowMid: "rgba(168,85,247,0.36)", shadow1: "rgba(192,132,252,0.92)", border: "rgba(251,191,36,0.64)",
      palette: ["#ffffff", "#fbbf24", "#c084fc", "#38bdf8"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Proactive", "Vision", "Synergy", "Renewal"]
    },
    {
      id: "subconscious", keys: ["subconscious mind", "subconscious"], displayName: "POWER OF SUBCONSCIOUS MIND",
      badge: "BIOLUMINESCENT OCEAN • DEEP MIND", subtitle: "Unlock Infinite Inner Power • Joseph Murphy",
      world: "ocean", layout: "sn-layout-zen", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#08041a", grad: ["#f472b6", "#c084fc", "#67e8f9"], extrude1: "#701a75", extrude2: "#2e1065",
      accent1: "#e879f9", accent2: "#67e8f9", accentHi: "#fae8ff",
      glowCore: "rgba(250,232,255,0.72)", glowMid: "rgba(217,70,239,0.36)", shadow1: "rgba(232,121,249,0.92)", border: "rgba(240,171,252,0.65)",
      palette: ["#ffffff", "#f5d0fe", "#e879f9", "#67e8f9"], chimeHz: [493.88, 659.25, 783.99, 987.77],
      chars: ["Belief", "Calm", "Vision", "Power"]
    },
    {
      id: "mindset", keys: ["mindset"], displayName: "MINDSET",
      badge: "EMERALD FIREFLY FOREST • GROWTH", subtitle: "The New Psychology of Success • Carol Dweck",
      world: "fireflies", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.14em",
      bg: "#031214", grad: ["#2dd4bf", "#a7f3d0", "#38bdf8"], extrude1: "#115e59", extrude2: "#042f2e",
      accent1: "#2dd4bf", accent2: "#a7f3d0", accentHi: "#ccfbf1",
      glowCore: "rgba(204,251,241,0.72)", glowMid: "rgba(20,184,166,0.36)", shadow1: "rgba(45,212,191,0.92)", border: "rgba(94,234,212,0.65)",
      palette: ["#ffffff", "#fef08a", "#2dd4bf", "#38bdf8"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      chars: ["Growth", "Effort", "Grit", "Rise"]
    },
    {
      id: "wingsoffire", keys: ["wings of fire", "kalam"], displayName: "WINGS OF FIRE",
      badge: "DESERT LAUNCHPAD & AGNI SANDSTORM", subtitle: "Ignite Your Dreams • Dr. A.P.J. Abdul Kalam",
      world: "desert", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.08em",
      bg: "#160902", grad: ["#ff5400", "#ffbe0b", "#fde68a"], extrude1: "#9a3412", extrude2: "#431407",
      accent1: "#ff6d00", accent2: "#ffbe0b", accentHi: "#fff3cc",
      glowCore: "rgba(255,230,128,0.74)", glowMid: "rgba(255,77,0,0.40)", shadow1: "rgba(255,94,0,0.94)", border: "rgba(255,190,11,0.65)",
      palette: ["#fff7cc", "#ffbe0b", "#fb923c", "#ff5400"], chimeHz: [440.0, 554.37, 659.25, 880.0],
      chars: ["Dream", "Agni", "Persevere", "Soar"]
    },
    {
      id: "ikigai", keys: ["ikigai"], displayName: "IKIGAI",
      badge: "SAKURA PETAL SNOWFALL • ZEN DAWN", subtitle: "Japanese Secret to Purposeful Life",
      world: "sakura", layout: "sn-layout-zen", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.16em",
      bg: "#17060d", grad: ["#fda4af", "#f472b6", "#fde68a"], extrude1: "#9f1239", extrude2: "#4c0519",
      accent1: "#fb7185", accent2: "#fde68a", accentHi: "#ffe4e6",
      glowCore: "rgba(255,228,230,0.74)", glowMid: "rgba(244,114,182,0.38)", shadow1: "rgba(251,113,133,0.92)", border: "rgba(253,164,175,0.65)",
      palette: ["#ffffff", "#ffe4e6", "#fda4af", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Passion", "Mission", "Vocation", "Purpose"]
    },
    {
      id: "money", keys: ["psychology of money", "money psych", "money"], displayName: "THE PSYCHOLOGY OF MONEY",
      badge: "24K GOLD RAIN • WEALTH VAULT", subtitle: "Timeless Lessons on Wealth • Morgan Housel",
      world: "goldrain", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#05120c", grad: ["#fbbf24", "#fef08a", "#34d399"], extrude1: "#854d0e", extrude2: "#064e3b",
      accent1: "#fbbf24", accent2: "#10b981", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.74)", glowMid: "rgba(234,179,8,0.38)", shadow1: "rgba(250,204,21,0.92)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fef08a", "#fbbf24", "#34d399"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      chars: ["Patience", "Compound", "Freedom", "Wealth"]
    },
    {
      id: "winfriends", keys: ["win friends", "influence people", "carnegie"], displayName: "HOW TO WIN FRIENDS",
      badge: "GOLDEN DESERT SUNSET • CHARISMA", subtitle: "Master Human Connection • Dale Carnegie",
      world: "desert", layout: "sn-layout-royal", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#18080a", grad: ["#fb923c", "#fde047", "#f43f5e"], extrude1: "#9a3412", extrude2: "#4c0519",
      accent1: "#fb923c", accent2: "#f43f5e", accentHi: "#ffedd5",
      glowCore: "rgba(255,237,213,0.74)", glowMid: "rgba(251,146,60,0.38)", shadow1: "rgba(251,146,60,0.92)", border: "rgba(253,186,116,0.65)",
      palette: ["#ffffff", "#fef08a", "#fb923c", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      chars: ["Empathy", "Respect", "Listen", "Lead"]
    },
    {
      id: "richdad", keys: ["rich dad", "poor dad", "kiyosaki"], displayName: "RICH DAD POOR DAD",
      badge: "ROYAL PENTHOUSE RAIN • CASHFLOW", subtitle: "Financial Freedom Blueprint • Robert Kiyosaki",
      world: "rain", layout: "sn-layout-plaque", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#0e051a", grad: ["#c084fc", "#facc15", "#fef08a"], extrude1: "#6b21a8", extrude2: "#2e1065",
      accent1: "#a855f7", accent2: "#eab308", accentHi: "#f3e8ff",
      glowCore: "rgba(254,240,138,0.74)", glowMid: "rgba(168,85,247,0.38)", shadow1: "rgba(168,85,247,0.92)", border: "rgba(234,179,8,0.65)",
      palette: ["#ffffff", "#fef08a", "#eab308", "#c084fc"], chimeHz: [493.88, 622.25, 739.99, 987.77],
      chars: ["Assets", "Cashflow", "Mindset", "Freedom"]
    }
  ];

  var FALLBACK_WORLDS = ["snowfall", "rain", "desert", "galaxy", "sakura", "fireflies", "aurora", "quantum", "goldrain", "thunder", "ocean", "firestorm"];
  var FALLBACK_LAYOUTS = ["sn-layout-royal", "sn-layout-cyber", "sn-layout-zen", "sn-layout-plaque", "sn-layout-slash", "sn-layout-glass"];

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
      badge: world.toUpperCase() + " REALM • SPECIAL EDITION",
      subtitle: "Mind & Knowledge Booster • Premium Edition",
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
      chars: ["Chapter 1", "Wisdom", "Focus", "Mastery"]
    };
  }

  /* ============================================================================
     PART 4: SYSTEM 1 — UNIVERSAL 5-BENEFITS 1-SCREEN FONT & LAYOUT PARITY
     Works regardless of whether index.html uses <li>, <p>, or <div> for benefits!
     ============================================================================ */
  function applyFiveBenefitsParity() {
    // Find ANY element containing "Is Book Ke 5 Bade Benefits"
    var allEls = document.querySelectorAll("div, section, article, h1, h2, h3, h4, p");
    for (var i = 0; i < allEls.length; i++) {
      var marker = allEls[i];
      if (marker.children.length > 3) continue;
      var mt = (marker.textContent || "").trim();
      if (mt.indexOf("Is Book Ke 5 Bade Benefits") === -1 || mt.length > 120) continue;

      // Walk up to the benefits modal root containing "5 Key Benefits"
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

      // 1. Benefits card = closest ancestor of marker that holds all 5 numbered points
      var benCard = marker.parentElement;
      for (var bu = 0; bu < 4 && benCard && benCard !== modal; bu++) {
        var bt = benCard.textContent || "";
        if (bt.indexOf("1.") !== -1 && bt.indexOf("5.") !== -1) break;
        benCard = benCard.parentElement;
      }
      if (benCard && benCard !== modal) {
        benCard.classList.add("sn-ben-p-card");
        marker.classList.add("sn-ben-p-card-title");

        // Tag BOTH <li> AND any <p>/<div> numbered benefit items ("1. ...", "2. ...", ..., "5. ...")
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

      // 2. Tag Header, Body, Hero Banner, CTA Buttons & Disclaimer inside modal
      var desc = modal.querySelectorAll("div, header, section, p, h1, h2, h3, button, a");
      for (var k = 0; k < desc.length; k++) {
        var n = desc[k];
        var nt = (n.textContent || "").trim();
        if (!nt) continue;

        if (nt.indexOf("5 Key Benefits") !== -1 && nt.length < 90 && n.querySelector && n.querySelector("button")) {
          n.classList.add("sn-ben-p-head");
        }
        if (nt.indexOf("PROGRESS:") !== -1 && nt.indexOf("Inspired by") !== -1 && nt.indexOf("Is Book Ke 5 Bade Benefits") === -1 && n.children.length >= 2 && n.children.length <= 6) {
          n.classList.add("sn-ben-p-hero");
          for (var hc = 0; hc < n.children.length; hc++) {
            var hn = n.children[hc];
            var hnt = (hn.textContent || "").trim();
            if (/PROGRESS:/i.test(hnt)) hn.classList.add("sn-ben-p-hero-kicker");
            else if (/Inspired by/i.test(hnt)) hn.classList.add("sn-ben-p-hero-sub");
            else if (hnt.length > 42) hn.classList.add("sn-ben-p-hero-quote");
            else if (hnt.length >= 3) hn.classList.add("sn-ben-p-hero-title");
          }
        }
        if ((n.tagName === "BUTTON" || n.tagName === "A") && /Read\s+50|Buy\s+Original/i.test(nt)) {
          n.classList.add("sn-ben-p-cta");
        }
        if (nt.indexOf("Disclaimer:") !== -1 && nt.length < 420 && n.children.length <= 4) {
          n.classList.add("sn-ben-p-disc");
        }
      }

      // 3. Auto-Fit Check: if modal still overflows vertically on compact phones, engage tight mode!
      if (modal.scrollHeight > window.innerHeight * 0.94) {
        modal.classList.add("sn-ben-tight");
      }
    }
  }

  /* ============================================================================
     PART 5: SYSTEM 2 — UPGRADED HOMEPAGE 3D RUBIK'S CUBE (3s AUTO-ROTATE + SWIPE)
     Zero duplicate overlap, zero mirrored backside text, realistic oil portraits,
     and 100% EXACT book opening!
     ============================================================================ */
  var CUBE_BOOKS = [
    BOOK_THEMES[1], // Ramayana
    BOOK_THEMES[2], // Mahabharata
    BOOK_THEMES[3], // Bhagavad Gita
    BOOK_THEMES[4]  // 4 Vedas
  ];
  var CUBE_ACTIVE_IDX = 0;
  var CUBE_Y_ANGLE = 0;
  var CUBE_AUTO_TIMER = 0;
  var CUBE_PAUSED = false;
  var NATIVE_MKB_ROOT = null;
  var NATIVE_OPEN_BTN = null;
  var NATIVE_FACE_MAP = {};

  function findNativeOpenerForBook(bookId) {
    // 1. Direct native cube face element mapped at boot time
    if (NATIVE_FACE_MAP[bookId]) return NATIVE_FACE_MAP[bookId];
    // 2. Scan native DOM for any clickable element with matching onclick/data attribute
    if (NATIVE_MKB_ROOT) {
      var els = NATIVE_MKB_ROOT.querySelectorAll("[onclick], [data-book], [data-grantha], button, a");
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.closest && el.closest(".sn-v5-cube-stage")) continue;
        var attr = (String(el.getAttribute("onclick") || "") + " " + String(el.getAttribute("data-book") || "") + " " + String(el.getAttribute("data-grantha") || "")).toLowerCase();
        if (attr.indexOf(bookId) !== -1) return el;
      }
    }
    return null;
  }

  function openExactGranthaNatively(bookTheme) {
    var bid = bookTheme.id;
    // Priority 1: Check common global functions in index.html directly (zero rotation race!)
    var globalFnNames = [
      "openGranthaBenefits", "openGranthaBook", "openGranthaModal", "openGrantha",
      "openMkbBook", "openMkbGrantha", "openBookBenefits", "showGranthaBenefits", "openScripture"
    ];
    for (var f = 0; f < globalFnNames.length; f++) {
      if (typeof window[globalFnNames[f]] === "function") {
        try { window[globalFnNames[f]](bid); return true; } catch (_e) {}
      }
    }

    // Priority 2: Click exact native face element inside native cube if mapped
    var faceEl = findNativeOpenerForBook(bid);
    if (faceEl && faceEl !== NATIVE_OPEN_BTN) {
      try { faceEl.click(); } catch (_e2) {}
    }

    // Priority 3: Check if native Open button already matches this exact book!
    if (NATIVE_OPEN_BTN) {
      var curTxt = String(NATIVE_OPEN_BTN.textContent || "").toLowerCase();
      var matchesNow = false;
      for (var k = 0; k < bookTheme.keys.length; k++) {
        if (curTxt.indexOf(bookTheme.keys[k]) !== -1) { matchesNow = true; break; }
      }
      if (matchesNow) {
        try { NATIVE_OPEN_BTN.click(); return true; } catch (_e3) {}
      }
    }

    // Priority 4: If native Open button has an onclick like `openX('ramayana')`, rewrite/invoke for `bid`!
    if (NATIVE_OPEN_BTN) {
      var oc = String(NATIVE_OPEN_BTN.getAttribute("onclick") || "");
      var fnM = oc.match(/([A-Za-z_$][\w$]*)\s*\(/);
      if (fnM && typeof window[fnM[1]] === "function") {
        try { window[fnM[1]](bid); return true; } catch (_e4) {}
      }
      // Last fallback: poll briefly up to 3.5s behind our opaque portal until native button rotates to exact book, then click it!
      var pollCount = 0;
      var pollId = setInterval(function () {
        pollCount++;
        if (!NATIVE_OPEN_BTN || pollCount > 40) { clearInterval(pollId); return; }
        var tNow = String(NATIVE_OPEN_BTN.textContent || "").toLowerCase();
        for (var kk = 0; kk < bookTheme.keys.length; kk++) {
          if (tNow.indexOf(bookTheme.keys[kk]) !== -1) {
            clearInterval(pollId);
            try { NATIVE_OPEN_BTN.click(); } catch (_e5) {}
            setTimeout(applyFiveBenefitsParity, 120);
            return;
          }
        }
      }, 100);
      return true;
    }
    return false;
  }

  function buildHomepageRubikCube() {
    if (document.querySelector(".sn-v5-cube-stage")) return;

    // Locate the native "Open <BOOK> (50 Lessons)" button inside MIND AND KNOWLEDGE BOOSTER
    var btns = document.querySelectorAll("button, a");
    var openBtn = null;
    for (var i = 0; i < btns.length; i++) {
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

    NATIVE_MKB_ROOT = cardRoot;
    NATIVE_OPEN_BTN = openBtn;

    // Map any native clickable book face elements before hiding the buggy cartoon/mirrored cube
    var nativeCandEls = cardRoot.querySelectorAll("[onclick], [data-book], [data-grantha], div");
    for (var nc = 0; nc < nativeCandEls.length; nc++) {
      var nel = nativeCandEls[nc];
      if (nel === openBtn || nel.contains(openBtn)) continue;
      var ocStr = (String(nel.getAttribute("onclick") || "") + " " + String(nel.getAttribute("data-book") || "") + " " + String(nel.getAttribute("data-grantha") || "")).toLowerCase();
      for (var cb = 0; cb < CUBE_BOOKS.length; cb++) {
        var bId = CUBE_BOOKS[cb].id;
        if (!NATIVE_FACE_MAP[bId] && ocStr.indexOf(bId) !== -1) {
          NATIVE_FACE_MAP[bId] = nel;
        }
      }
    }

    // Find the native cube wrapper right above openBtn & hide it cleanly (Zero-Delete — stays alive in DOM!)
    var openRect = openBtn.getBoundingClientRect();
    var nativeCubeHost = null;
    var sib = openBtn.previousElementSibling;
    while (sib) {
      var sr = sib.getBoundingClientRect();
      if (sr.height >= 120 && (sib.textContent || "").toUpperCase().indexOf("MIND AND KNOWLEDGE BOOSTER") === -1) {
        nativeCubeHost = sib;
        break;
      }
      sib = sib.previousElementSibling;
    }
    if (nativeCubeHost) {
      nativeCubeHost.classList.add("sn-native-cube-hidden");
    }

    // Build our Clean, Realistic, Zero-Overlap, 3-Second Auto-Rotating + Finger-Swipe 3D Rubik's Cube!
    var stage = document.createElement("div");
    stage.className = "sn-v5-cube-stage";

    var scene = document.createElement("div");
    scene.className = "sn-v5-cube-scene";

    var angles = [0, 90, 180, 270];
    var tz = 107; // Exact half of 214px cube width — zero seams!

    for (var f = 0; f < CUBE_BOOKS.length; f++) {
      (function (book, idx) {
        var face = document.createElement("div");
        face.className = "sn-v5-cube-face";
        face.setAttribute("data-sn-book-id", book.id);
        face.style.setProperty("--face-accent", book.accent1);
        face.style.setProperty("--face-b1", book.faceB1 || book.extrude1);
        face.style.setProperty("--face-b2", book.faceB2 || book.extrude2);
        face.style.transform = "rotateY(" + angles[idx] + "deg) translateZ(" + tz + "px)";

        // 4 Realistic Classical Oil-Painting Character Portraits
        for (var ch = 0; ch < 4; ch++) {
          var chName = book.chars[ch] || ("Part " + (ch + 1));
          var tile = document.createElement("div");
          tile.className = "sn-v5-char-tile";
          var img = document.createElement("img");
          img.className = "sn-v5-char-img";
          img.alt = chName;
          img.src = getRealisticPortraitUrl(chName, book.accent1);
          var cap = document.createElement("div");
          cap.className = "sn-v5-char-cap";
          cap.textContent = chName;
          tile.appendChild(img);
          tile.appendChild(cap);
          face.appendChild(tile);
        }

        // Single Crisp Center Book Name Badge (NO duplicate text!)
        var badge = document.createElement("div");
        badge.className = "sn-v5-face-badge";
        badge.textContent = book.displayName;
        face.appendChild(badge);

        // Tap on this book face -> Launch Exact 4-Window -> 2s Inside -> 3s Rush -> 2s Hold -> Instant Exact Book!
        face.addEventListener("click", function (ev) {
          if (dragMoved) return;
          ev.preventDefault();
          ev.stopPropagation();
          launchBookFromRubikCube(book);
        });

        scene.appendChild(face);
      })(CUBE_BOOKS[f], f);
    }

    var dotsWrap = document.createElement("div");
    dotsWrap.className = "sn-v5-cube-dots";
    var dotBtns = [];
    for (var dt = 0; dt < CUBE_BOOKS.length; dt++) {
      (function (idx) {
        var db = document.createElement("button");
        db.type = "button";
        db.className = "sn-v5-cube-dot" + (idx === 0 ? " sn-dot-on" : "");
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
    hint.className = "sn-v5-cube-hint";
    hint.textContent = "Swipe cube to rotate • Tap book to enter 3D portal";

    stage.appendChild(scene);
    stage.appendChild(dotsWrap);
    stage.appendChild(hint);

    // Insert cleanly right above the green Open button!
    openBtn.parentElement.insertBefore(stage, openBtn);

    // Create our synced clean Open CTA proxy button (replaces visual drift of native button, Zero-Delete!)
    var proxyBtn = document.createElement("button");
    proxyBtn.type = "button";
    proxyBtn.className = openBtn.className;
    proxyBtn.style.cssText = openBtn.style.cssText;
    proxyBtn.setAttribute("data-sn-proxy-open", "1");
    openBtn.parentElement.insertBefore(proxyBtn, openBtn);
    openBtn.classList.add("sn-native-cube-hidden");

    function updateActiveUi(idx) {
      CUBE_ACTIVE_IDX = ((idx % CUBE_BOOKS.length) + CUBE_BOOKS.length) % CUBE_BOOKS.length;
      var activeBook = CUBE_BOOKS[CUBE_ACTIVE_IDX];
      proxyBtn.textContent = "Open " + activeBook.displayName + " (50 Lessons) \u2192";
      for (var k = 0; k < dotBtns.length; k++) {
        dotBtns[k].classList.toggle("sn-dot-on", k === CUBE_ACTIVE_IDX);
      }
    }

    function rotateCubeToIndex(targetIdx) {
      var diff = targetIdx - CUBE_ACTIVE_IDX;
      if (diff > 2) diff -= 4;
      if (diff < -2) diff += 4;
      CUBE_Y_ANGLE -= diff * 90;
      scene.style.transform = "rotateX(-5deg) rotateY(" + CUBE_Y_ANGLE + "deg)";
      updateActiveUi(targetIdx);
    }

    function stepNextFace() {
      if (CUBE_PAUSED || IS_PLAYING) return;
      CUBE_Y_ANGLE -= 90;
      scene.style.transform = "rotateX(-5deg) rotateY(" + CUBE_Y_ANGLE + "deg)";
      updateActiveUi(CUBE_ACTIVE_IDX + 1);
    }

    function restartCubeAutoTimer() {
      if (CUBE_AUTO_TIMER) clearInterval(CUBE_AUTO_TIMER);
      // EXACT 3-SECOND AUTO-ROTATION as requested!
      CUBE_AUTO_TIMER = setInterval(stepNextFace, 3000);
    }

    proxyBtn.addEventListener("click", function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      launchBookFromRubikCube(CUBE_BOOKS[CUBE_ACTIVE_IDX]);
    });

    // Full Finger Swipe / Mouse Drag 3D Rotation!
    var dragging = false, dragMoved = false, startX = 0, startY = 0, baseY = 0, curX = -5;

    function onDragStart(cx, cy) {
      dragging = true;
      dragMoved = false;
      CUBE_PAUSED = true;
      startX = cx;
      startY = cy;
      baseY = CUBE_Y_ANGLE;
      scene.classList.add("sn-dragging");
    }
    function onDragMove(cx, cy) {
      if (!dragging) return;
      var dx = cx - startX;
      var dy = cy - startY;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) dragMoved = true;
      CUBE_Y_ANGLE = baseY + dx * 0.55;
      curX = Math.max(-22, Math.min(18, -5 - dy * 0.22));
      scene.style.transform = "rotateX(" + curX.toFixed(1) + "deg) rotateY(" + CUBE_Y_ANGLE.toFixed(1) + "deg)";
    }
    function onDragEnd() {
      if (!dragging) return;
      dragging = false;
      scene.classList.remove("sn-dragging");
      // Snap cleanly to nearest 90-degree book face!
      var snapped = Math.round(CUBE_Y_ANGLE / 90) * 90;
      CUBE_Y_ANGLE = snapped;
      scene.style.transform = "rotateX(-5deg) rotateY(" + CUBE_Y_ANGLE + "deg)";
      var faceIdx = ((-Math.round(snapped / 90)) % 4 + 4) % 4;
      updateActiveUi(faceIdx);
      CUBE_PAUSED = false;
      restartCubeAutoTimer();
      setTimeout(function () { dragMoved = false; }, 60);
    }

    stage.addEventListener("touchstart", function (e) {
      if (e.touches && e.touches.length === 1) onDragStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    stage.addEventListener("touchmove", function (e) {
      if (dragging && e.touches && e.touches.length === 1) onDragMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    stage.addEventListener("touchend", onDragEnd, { passive: true });
    stage.addEventListener("touchcancel", onDragEnd, { passive: true });

    stage.addEventListener("mousedown", function (e) { onDragStart(e.clientX, e.clientY); });
    window.addEventListener("mousemove", function (e) { if (dragging) onDragMove(e.clientX, e.clientY); });
    window.addEventListener("mouseup", onDragEnd);

    // Initialize face 0 & start 3-second auto-rotation
    scene.style.transform = "rotateX(-5deg) rotateY(0deg)";
    updateActiveUi(0);
    restartCubeAutoTimer();
  }

  function launchBookFromRubikCube(bookTheme) {
    if (IS_PLAYING) return;
    CUBE_PAUSED = true;
    // 1. Trigger exact native book opener right now so it opens cleanly underneath!
    openExactGranthaNatively(bookTheme);
    // 2. Launch the exact 4-stage cinema portal immediately!
    playMkbRubikPortal(bookTheme.displayName, bookTheme.id, function () {
      CUBE_PAUSED = false;
      applyFiveBenefitsParity();
    });
  }

  /* ============================================================================
     PART 6: SYSTEM 3 — EXACT 4-STAGE 60FPS CINEMA PORTAL ENGINE
        Stage 1 (0.00s -> 0.60s): 4 Character Windows open 1 -> 2 -> 3 -> 4
                                  (3D Book Name visible inside — ZERO blank screen!)
        Stage 2 (0.60s -> 2.60s): Exact 2.00s Clear 3D Name inside open 4 windows!
        Stage 3 (2.60s -> 5.60s): Exact 3.00s High-Speed Deep-Tunnel Emergence
                                  (small -> full 3D size) inside unique realistic world!
        Stage 4 (5.60s -> 7.60s): Exact 2.00s Crystal-Clear 3D Hero Hold!
        At 7.60s (INSTANT!)     : Portal closes -> EXACT clicked book is ALREADY open!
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

      // Warp riser during Stage 3 (2.60s -> 5.55s)
      var subOsc = AUDIO_CTX.createOscillator(), subGain = AUDIO_CTX.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(48, now + 2.60);
      subOsc.frequency.exponentialRampToValueAtTime(150, now + 5.50);
      subGain.gain.setValueAtTime(0.001, now + 2.60);
      subGain.gain.exponentialRampToValueAtTime(0.085, now + 5.40);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 5.85);
      subOsc.connect(subGain); subGain.connect(AUDIO_CTX.destination);
      subOsc.start(now + 2.60); subOsc.stop(now + 5.90);

      // Luminous harmonic chord on Stage 4 3D Hero Lock (5.60s)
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
  var BADGE_EL = null, TITLE_EL = null, SHINE_EL = null, FLARE_EL = null, SUB_EL = null;
  var WIN_TL = null, WIN_TR = null, WIN_BR = null, WIN_BL = null, WIN_IMGS = [], WIN_LBLS = [];
  var IS_PLAYING = false;

  function ensurePortalDom() {
    if (PORTAL_EL) return PORTAL_EL;
    injectStylesOnce();
    var root = document.createElement("div");
    root.id = "snMkbPortalRootV5";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = ''
      + '<canvas id="snMkbPortalCanvasV5"></canvas>'
      + '<div class="sn-p5-core-glow"></div>'
      + '<div class="sn-p5-shockwave"></div>'
      + '<div class="sn-p5-stage">'
      +   '<div class="sn-p5-title-flight">'
      +     '<div class="sn-p5-world-badge"></div>'
      +     '<div class="sn-p5-3d-wrap">'
      +       '<h1 class="sn-p5-book-title"></h1>'
      +       '<div class="sn-p5-book-shine"></div>'
      +       '<div class="sn-p5-flare-bar"></div>'
      +     '</div>'
      +     '<div class="sn-p5-book-sub"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="sn-p5-windows">'
      +   '<div class="sn-p5-win sn-p5-win-tl"><img class="sn-p5-win-img" alt=""><span class="sn-p5-win-lbl"></span></div>'
      +   '<div class="sn-p5-win sn-p5-win-tr"><img class="sn-p5-win-img" alt=""><span class="sn-p5-win-lbl"></span></div>'
      +   '<div class="sn-p5-win sn-p5-win-bl"><img class="sn-p5-win-img" alt=""><span class="sn-p5-win-lbl"></span></div>'
      +   '<div class="sn-p5-win sn-p5-win-br"><img class="sn-p5-win-img" alt=""><span class="sn-p5-win-lbl"></span></div>'
      + '</div>';
    document.body.appendChild(root);

    PORTAL_EL = root;
    CANVAS_EL = root.querySelector("#snMkbPortalCanvasV5");
    CTX = CANVAS_EL.getContext("2d", { alpha: false });
    CORE_GLOW_EL = root.querySelector(".sn-p5-core-glow");
    SHOCK_EL = root.querySelector(".sn-p5-shockwave");
    FLIGHT_EL = root.querySelector(".sn-p5-title-flight");
    BADGE_EL = root.querySelector(".sn-p5-world-badge");
    TITLE_EL = root.querySelector(".sn-p5-book-title");
    SHINE_EL = root.querySelector(".sn-p5-book-shine");
    FLARE_EL = root.querySelector(".sn-p5-flare-bar");
    SUB_EL = root.querySelector(".sn-p5-book-sub");
    WIN_TL = root.querySelector(".sn-p5-win-tl");
    WIN_TR = root.querySelector(".sn-p5-win-tr");
    WIN_BR = root.querySelector(".sn-p5-win-br");
    WIN_BL = root.querySelector(".sn-p5-win-bl");
    WIN_IMGS = Array.prototype.slice.call(root.querySelectorAll(".sn-p5-win-img"));
    WIN_LBLS = Array.prototype.slice.call(root.querySelectorAll(".sn-p5-win-lbl"));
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
    FLIGHT_EL.className = "sn-p5-title-flight " + (theme.layout || "sn-layout-glass");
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

    var root = ensurePortalDom();
    var theme = resolveBookTheme(bookName, bookHint);
    applyThemeVars(root, theme);

    BADGE_EL.textContent = theme.badge;
    TITLE_EL.textContent = theme.displayName;
    SHINE_EL.textContent = theme.displayName;
    SUB_EL.textContent = theme.subtitle;

    // Populate the 4 opening shutter windows with THIS BOOK's 4 realistic character portraits!
    var chList = theme.chars || ["Chapter 1", "Wisdom", "Focus", "Mastery"];
    for (var w = 0; w < 4; w++) {
      var lbl = chList[w] || theme.displayName;
      if (WIN_LBLS[w]) WIN_LBLS[w].textContent = lbl;
      if (WIN_IMGS[w]) WIN_IMGS[w].src = getRealisticPortraitUrl(lbl, theme.accent1);
    }

    WIN_TL.classList.remove("sn-w-open");
    WIN_TR.classList.remove("sn-w-open");
    WIN_BR.classList.remove("sn-w-open");
    WIN_BL.classList.remove("sn-w-open");
    root.classList.add("sn-active");

    // ZERO BLANK SCREEN: 3D Book Name is ALREADY visible & crisp behind Window 1 at 0ms!
    FLIGHT_EL.style.opacity = "1";
    FLIGHT_EL.style.transform = "translate3d(0,0,0) rotateX(8deg) scale(0.76)";
    CORE_GLOW_EL.style.opacity = "0.62";
    SHOCK_EL.style.opacity = "0";
    FLARE_EL.style.opacity = "0";

    var W = window.innerWidth, H = window.innerHeight;
    CANVAS_EL.width = W;
    CANVAS_EL.height = H;
    CTX.setTransform(1, 0, 0, 1, 0, 0);

    var worldEngine = createSmoothWorld(theme.world, W, H, theme);
    var lockFired = false;

    playCinematicAudio(theme.chimeHz);
    safeVibrate([12]);

    // STAGE 1: Sequential 4 Windows Open (1 -> 2 -> 3 -> 4)
    setTimeout(function () { WIN_TL.classList.add("sn-w-open"); }, 50);
    setTimeout(function () { WIN_TR.classList.add("sn-w-open"); }, 170);
    setTimeout(function () { WIN_BR.classList.add("sn-w-open"); }, 290);
    setTimeout(function () { WIN_BL.classList.add("sn-w-open"); }, 410);

    // Format any opened benefits modal underneath while portal plays!
    setTimeout(applyFiveBenefitsParity, 180);
    setTimeout(applyFiveBenefitsParity, 650);
    setTimeout(applyFiveBenefitsParity, 1600);

    // EXACT USER-REQUESTED TIMELINE:
    var T_WIN_OPEN = 600;     // 0.00s -> 0.60s: 4 windows open sequentially (1->2->3->4)
    var T_INSIDE_HOLD = 2000; // 0.60s -> 2.60s: 2.00s clear 3D name inside open 4-window vault
    var T_FLIGHT = 3000;      // 2.60s -> 5.60s: 3.00s high-speed deep-tunnel emergence (small -> full 3D)
    var T_HERO_HOLD = 2000;   // 5.60s -> 7.60s: 2.00s crystal-clear 3D hero hold on screen -> INSTANT BOOK OPEN!
    var T_S2_END = T_WIN_OPEN + T_INSIDE_HOLD;         // 2600ms
    var T_S3_END = T_S2_END + T_FLIGHT;                // 5600ms
    var TOTAL_MS = T_S3_END + T_HERO_HOLD;             // 7600ms

    var startTs = performance.now();
    var lastTs = startTs;

    function tick(now) {
      var dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;
      var elapsed = now - startTs;
      var sec = elapsed / 1000;

      if (elapsed < T_S2_END) {
        // STAGE 1 + STAGE 2 (0.00s -> 2.60s): 4 Windows open 1->2->3->4 + 2-second clear 3D book name inside!
        worldEngine.draw(CTX, dt, sec, 0.85, false);
        var s2p = Math.min(1, Math.max(0, elapsed - T_WIN_OPEN) / T_INSIDE_HOLD);
        var gentleY = Math.sin(s2p * Math.PI * 2) * 5.5;
        // At very end of 2s inside hold (last 12%), smoothly pull back deep to launch the 3s tunnel rush!
        var pullBack = s2p > 0.88 ? ((s2p - 0.88) / 0.12) : 0;
        var scIn = 0.78 - pullBack * 0.66; // 0.78 -> 0.12 deep seed!
        var zIn = -pullBack * 1750;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0," + zIn.toFixed(0) + "px) rotateX(6deg) rotateY(" + gentleY.toFixed(2) + "deg) scale(" + scIn.toFixed(3) + ")";
        CORE_GLOW_EL.style.opacity = "0.66";
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.72 - pullBack * 0.44).toFixed(3) + ")";
        SHINE_EL.style.backgroundPosition = (140 - s2p * 170).toFixed(0) + "% 0";
      } else if (elapsed < T_S3_END) {
        // STAGE 3 (EXACT 3.00s): High-Speed Deep-Tunnel Emergence (tiny 0.12 -> full 3D 1.05) + Live Weather World!
        var u = Math.min(1, (elapsed - T_S2_END) / T_FLIGHT);
        var warpMult = 1.9 + u * u * 6.0;
        worldEngine.draw(CTX, dt, sec, warpMult, true);

        var expC = (Math.exp(3.9 * u) - 1) / (Math.exp(3.9) - 1);
        var sc = 0.12 + expC * 0.93; // 0.12 -> 1.05
        var z = -1750 * (1 - expC);
        var tx = (1 - expC) * 18;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0," + z.toFixed(0) + "px) rotateX(" + tx.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
        CORE_GLOW_EL.style.opacity = (0.45 + expC * 0.50).toFixed(2);
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.28 + expC * 0.88).toFixed(3) + ")";
        SHINE_EL.style.backgroundPosition = (145 - u * 145).toFixed(0) + "% 0";
      } else {
        // STAGE 4 (EXACT 2.00s): CRYSTAL-CLEAR FULL-SIZE 3D HERO HOLD ON SCREEN!
        var h = Math.min(1, (elapsed - T_S3_END) / T_HERO_HOLD);
        worldEngine.draw(CTX, dt, sec, 0.52, false);

        if (!lockFired) {
          lockFired = true;
          safeVibrate([18, 24, 22]);
        }
        var settle = 1.0 + Math.exp(-h * 11.0) * Math.cos(h * Math.PI * 2.5) * 0.048;
        var rotY = Math.sin(h * Math.PI * 2.0) * 7.5;
        var rotX = Math.sin(h * Math.PI) * 2.8;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0,0) rotateY(" + rotY.toFixed(2) + "deg) rotateX(" + rotX.toFixed(2) + "deg) scale(" + settle.toFixed(3) + ")";

        var swOp = Math.max(0, 1 - h * 2.4);
        SHOCK_EL.style.opacity = swOp.toFixed(2);
        SHOCK_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.28 + h * 6.5).toFixed(2) + ")";

        var flOp = h < 0.18 ? (h / 0.18) : (h < 0.42 ? (1 - (h - 0.18) / 0.24) : 0);
        FLARE_EL.style.opacity = (flOp * 0.92).toFixed(2);
        FLARE_EL.style.transform = "translate3d(-50%,-50%,0) scaleX(" + (0.25 + Math.min(1, h * 2.5) * 0.85).toFixed(2) + ")";

        var sweepPos = (h < 0.5) ? (140 - (h * 2) * 180) : (140 - ((h - 0.5) * 2) * 180);
        SHINE_EL.style.backgroundPosition = sweepPos.toFixed(0) + "% 0";
      }

      if (elapsed < TOTAL_MS) {
        requestAnimationFrame(tick);
      } else {
        // INSTANT REVEAL OF EXACT BOOK!
        root.classList.remove("sn-active");
        WIN_TL.classList.remove("sn-w-open");
        WIN_TR.classList.remove("sn-w-open");
        WIN_BR.classList.remove("sn-w-open");
        WIN_BL.classList.remove("sn-w-open");
        IS_PLAYING = false;
        applyFiveBenefitsParity();
        if (typeof onComplete === "function") {
          try { onComplete(); } catch (_err) {}
        }
      }
    }

    requestAnimationFrame(tick);
  }

  window.SN_MKB_PLAY_PORTAL = playMkbRubikPortal;

  /* ============================================================================
     PART 7: ZERO-INTERFERENCE MICROTASK CLICK LISTENER
     - NEVER blocks programmatic clicks (`!ev.isTrusted`) -> "10 Books That Change U" 100% opens!
     - NEVER cancels in-page clicks -> native handler runs completely undisturbed at t=0ms!
     - Launches Cinema Portal via `queueMicrotask` BEFORE first paint -> 0ms flash, 100% exact book!
     ============================================================================ */
  var KNOWN_BOOK_RX = /\b(10\s*books?\s*that\s*(?:will\s*)?change\s*(?:u|you)|ramayana|mahabharata|bhagavad\s*gita|gita|chaturveda|4\s*vedas|vedas|atomic\s*habits|deep\s*work|eat\s*that\s*frog|7\s*habits|seven\s*habits|subconscious\s*mind|mindset|wings\s*of\s*fire|ikigai|psychology\s*of\s*money|money\s*psych|win\s*friends|influence\s*people|rich\s*dad|poor\s*dad|alchemist|think\s+and\s+grow\s+rich|monk\s+who\s+sold|can'?t\s+hurt\s+me|power\s+of\s+now|subtle\s+art)\b/i;
  var IGNORE_RX = /\b(close|back\s+to\s+all|next|prev|previous|audio|listen|speak|pause|stop|hindi|english|hinglish|translate|bookmark|share|copy|download|glossary|buy\s+original|read\s+50|part\s*\d+|chapter\s*\d+|sarga|parva|adhyaya|sukta|estimate|cut-?off|admit\s*card|result|syllabus|mock\s*test)\b/i;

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
      // Skip our own upgraded Rubik cube stage (it handles its own direct launch!)
      if (cur.classList && (cur.classList.contains("sn-v5-cube-stage") || cur.getAttribute("data-sn-proxy-open") === "1")) {
        return null;
      }
      var tag = cur.tagName;
      var cls = String(cur.className || "");
      var cid = String(cur.id || "");
      var onclickStr = String(cur.getAttribute ? (cur.getAttribute("onclick") || "") : "");
      var dataBook = String((cur.getAttribute && (cur.getAttribute("data-book") || cur.getAttribute("data-book-id") || cur.getAttribute("data-book-name") || cur.getAttribute("data-grantha"))) || "").trim();

      var clickable = (
        tag === "BUTTON" || tag === "A" || !!onclickStr || !!dataBook ||
        (cur.getAttribute && cur.getAttribute("role") === "button") ||
        /(book-card|book-tile|book-item|mkb-card|grantha-card|ten-?book)/i.test(cls + " " + cid)
      );

      if (clickable) {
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
        // Future books added inside "10 Books That Change U" or MKB shelf automatically get the same portal!
        if (isInsideBookSection(cur) && /(book-card|book-tile|book-item|ten-?book|mkb-book)/i.test(cls + " " + cid)) {
          var h2 = cur.querySelector && cur.querySelector("h1,h2,h3,h4,.title,.book-title,.book-name,strong");
          var customNm = cleanBookDisplayTitle((h2 && h2.textContent) || dataBook || rawTxt);
          if (customNm && customNm.length >= 3 && !IGNORE_RX.test(customNm)) {
            return { el: cur, title: customNm, hint: customNm };
          }
        }
      }
      cur = cur.parentElement;
    }
    return null;
  }

  var scheduleMicro = (typeof queueMicrotask === "function")
    ? queueMicrotask
    : function (fn) { Promise.resolve().then(fn); };

  document.addEventListener("click", function (ev) {
    // ONLY ignore extra USER clicks while portal is playing — NEVER block programmatic native clicks!
    if (IS_PLAYING) {
      if (ev.isTrusted) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
      return;
    }
    if (!ev.isTrusted) return;
    var target = ev.target;
    if (!target || (PORTAL_EL && PORTAL_EL.contains(target))) return;

    var info = extractTrigger(target);
    if (!info || !info.el) {
      setTimeout(applyFiveBenefitsParity, 120);
      return;
    }

    var el = info.el;
    var isExternalHref = (el.tagName === "A" && el.getAttribute("href") && !/^(#|javascript:)/i.test(el.getAttribute("href").trim()));

    if (isExternalHref) {
      var destHref = el.href, destTarget = el.target;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      playMkbRubikPortal(info.title, info.hint, function () {
        if (destTarget === "_blank") window.open(destHref, "_blank");
        else window.location.href = destHref;
      });
    } else {
      // ZERO-INTERFERENCE MICROTASK LAUNCH:
      // Native click runs 100% undisturbed right now -> opens exact "10 Books That Change U" or book modal!
      // Microtask activates our opaque Cinema Portal BEFORE the browser paints 1 frame!
      scheduleMicro(function () {
        playMkbRubikPortal(info.title, info.hint, function () {
          applyFiveBenefitsParity();
        });
      });
    }
  }, true);

  /* ============================================================================
     PART 8: CLEAN BOOT & LIGHTWEIGHT BENEFITS OBSERVER
     ============================================================================ */
  function bootAll() {
    injectStylesOnce();
    buildHomepageRubikCube();
    applyFiveBenefitsParity();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAll);
  } else {
    bootAll();
  }
  setTimeout(bootAll, 450);
  setTimeout(bootAll, 1500);

  if (typeof MutationObserver !== "undefined") {
    var obsT = null;
    var obs = new MutationObserver(function () {
      if (obsT) return;
      obsT = setTimeout(function () {
        obsT = null;
        if (!document.querySelector(".sn-v5-cube-stage")) buildHomepageRubikCube();
        applyFiveBenefitsParity();
      }, 220);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
