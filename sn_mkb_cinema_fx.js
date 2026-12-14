/* ============================================================================
 * SARKARI NAUKAR BANEGA — EXTERNAL ZERO-LAG 60FPS CINEMA & RUBIK ENGINE
 * File: sn_mkb_cinema_fx.js (v5.1 — Embedded Real HD Character Portraits + Zero-Overlap Layout)
 *
 * Upload to GitHub Repo root as `sn_mkb_cinema_fx.js` and keep ONLY this 1 line
 * right before </body> in index.html:
 *   <script src="./sn_mkb_cinema_fx.js?v=51" defer></script>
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
  if (window.__SN_MKB_CINEMA_FX_V51__) return;
  window.__SN_MKB_CINEMA_FX_V51__ = true;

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
    "  position: relative; width: 100%; min-height: 274px; padding: 6px 0 4px 0; margin: 4px 0 10px 0;",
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
    "  background: #0f172a; border: 1px solid rgba(15, 23, 42, 0.14);",
    "  display: flex; flex-direction: column; justify-content: flex-end;",
    "  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);",
    "}",
    ".sn-v5-char-tile.sn-tile-top { justify-content: flex-start; }",
    ".sn-v5-char-img {",
    "  position: absolute; inset: 0; width: 100%; height: 100%;",
    "  object-fit: cover; object-position: center 20%; display: block; pointer-events: none;",
    "}",
    ".sn-v5-char-cap {",
    "  position: relative; z-index: 2; padding: 3px 4px; text-align: center;",
    "  font-size: 9.2px; font-weight: 900; color: #ffffff; letter-spacing: 0.02em;",
    "  text-shadow: 0 1px 3px rgba(0,0,0,0.95);",
    "  background: linear-gradient(180deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.82) 55%, rgba(2,6,23,0.94) 100%);",
    "  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;",
    "}",
    ".sn-v5-char-tile.sn-tile-top .sn-v5-char-cap {",
    "  background: linear-gradient(0deg, rgba(2,6,23,0) 0%, rgba(2,6,23,0.82) 55%, rgba(2,6,23,0.94) 100%);",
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
    "  display: flex; align-items: center; justify-content: center; gap: 6px; margin-top: 16px;",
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
    if (document.getElementById("snMkbCinemaFxV51Style")) return;
    var st = document.createElement("style");
    st.id = "snMkbCinemaFxV51Style";
    st.textContent = CSS_TEXT;
    document.head.appendChild(st);
  }

  /* ============================================================================
     PART 2: REALISTIC CLASSICAL OIL-PAINTING PORTRAIT GENERATOR (ZERO CARTOONS!)
     Generates rich, chiaroscuro-lit classical portrait art (cached once in memory)
     with realistic skin modeling, sculpted mukuts/crowns, sacred tilaks, silk
     drapery, jewelry, and golden halos — zero broken external links!
     ============================================================================ */
  /* Embedded photorealistic character portraits (Ramayana + 4 Vedas baked-in; Gita/Mahabharata also auto-load from ./mkb_chars/<name>.jpg if present!) */
  var EMBEDDED_REAL_PHOTOS = {"shri ram": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCADIAMgDASIAAhEBAxEB/8QAHQAAAgMBAQEBAQAAAAAAAAAABQYABAcDAgEICf/EAEMQAAIBAwMCBAQDBQUGBQUAAAECAwAEEQUSIQYxE0FRYRQicYEHMpEVI0KhsTNScsHRJGKSouHwFlNzssIlJjRDgv/EABkBAAMBAQEAAAAAAAAAAAAAAAIDBAEFAP/EACgRAAICAgICAQQCAwEAAAAAAAABAhEDIRIxIkFRBBMyYSNxBYHB8P/aAAwDAQACEQMRAD8AwCTGw48z/lTDZwu1nGFPlQuPTSZUbxSyZyRt5owsnhoApwBwMiudN30dCC+Tu9s5gGzlh34qnel0tcsoBJ8uKIQXbRjLKpz9qpazcGQL+7PA744pauxj0inFO4ADYJrt8TkcqMeXvXOG3eUjYCSfPFXB4aKwVAz/AJR7Af50TBVnWPUIbcIrwkN2Cr8xq4l/Ay7m3J/iGKD/ACiTf2OMHNdWVJFwrAD0rHFBJsMR3sBPyTR57d8V3Uu5ykifqKWjZqHyvb071YC+GoAbHPrQuPwEpB1zMCAUGD5kZrn4CMMtCh49KFm5kQYV3A8+ag1C7VSUcgeW8A/es4s3kg1Z6bb3Md1JFFGWt9u5Suc57/pVZ9Mhc5BZT5YHApl6NudDitNuNQuJmG55Y5FUbs+Skc/c81Q6vubHR9cktrB2uYGRJVwNrJuUEow8iCcUuM+UuKCqlbBQ0physkf3GK+Ppk6AhRG49mr6Nes1wJBKhPlgGug1axfGLlR9QRTPIHxKLWs6NkwuuPTmvDRt3I586JS30KxF4pVcD+6c0Kk1GaeTZECM+darMdFeaMsp5II7GqEkbqpyTkmjUlnOVGSxxz3zVG6iYcFefUCmwYqSKVnFkAnkUStIllnEZfZn2zXC0hkEmzIC0Z02KKC4QyHk8Vk2egtFy2S1sQGRVLf3ycmidpL8RhkZRnz7mqyQwzSFQBtHLE9xXd7OGC0c7ghIwpXjn0pTr2NtlvfFGCSxkx6c1Kq2FlJDmSFldWHKev0qUL/QxV7EWCQmJTHvIPmRVlXBHzhR9RihWjiSRpWaRlUYwMUXiJ3keJkDvmnSRPFnpCO42nHbBqTuWKqwJGfXiu7KCo+VG+1VL6VbaIBYws7j5SvYD1oAzlNq0caGC3+Q5w7sOfpVf4tySAYiPLjBqjt5JYkk98145XyB+1MUYi+TC8EiY/eKob1HNe2lTlVGfYChGeB8tQlgfMfQ1tG2ERKqfM0b4HkFrtbymaZEjhkaRztVQvJPsKpaXY3Wp3q21k58ZgSA7YHAyactO0yPSEsnvIJRqiK7lkkBBIJABHbkEEGgk1E1bBlppdze2k80BRJIn2CKX5WcgZOPp6V3Gm20t2GtpXmijQ+JxuUsMAke2T58Zrxr2q3I+HF4BKyneuU7sD5nz44PrVTT7vWNQVYYJbhEYBNkOFyN24D9ee1LcmElZo/TdneaBbukEcAji8MussDnBJ/i+X3HfvVPUuiI7zWDMreCn5bi3iZixk/vZb5uc5x3qaNoMvwRS8ub8XsqbvEWbPgY5C+h7c8H08hV22ttf08Ezz31usbli02ZIyewweRjjjikZJvH5DIR56RmurdL3+l2L3N2Vwk/gsg5bnOGPpkjt7ihstq0J23CtEwwdjLhu3p5Vr2oXov7OW48OKLVtyZkjO6O5GCA5GeHAHcffGKAajplnrl3eyFZ0vzCu0HhQwAAHucCnRz32A8bRn4YKw2rhc9h3NELeGecYiTZHnO400W+gwaa6iSItNgNuYgnBrzqdkBEjINuG/Lnv9qJzT6PKJQ2usYy4Pkec/eqbsctnz7e1FY7cBTuOARVK/VUcFMMT6Cti0zJJooDIIPn60d0PTXul8ZV3eGwOD5mqI0u88ZQ8BVMZ3A5FNGjXMdjbCLBBzknHnXpvWj0F8l63gnkl2yW8Wccmry6eszpA0Klw23C85J8hXrTZJbmRWiR/DB+Z8fyrSeiOj49bgkvL55YoFkAUR4HiY5PJ8s+lDCDnKkbOagrZ66d/CdQI5dWufCjwD8PAOR9WPb7VK1pVCqFHYDAqV0o4MaXRznnyP2fzv0JcifPcgYokIgNmR8n+fcVS6fTMdxjk4GMUWiijkPhhXBU5JGMZqKT2WxWjm0Q3sFOABzjvuNVtbjfdbFMn5OSKIPCsEgjaRh4pyoAxn1rnq10bX4YCMMGU55xjmhXYT6ABDZG4fqK8ysAc7RRdNUQ8NDj7g16+PsG/tolz/hFHv4B18g23dJE2tEAfY12jhDuqIjMzEKFHOTV9LrSO5VUHrtIq5Yro95cqi3G1jkqEbBZh2Az50Ldbo1V8hPS7OHSorWS701o7tndC7MVYAjg4zgjBINV9TuI9OhUj95PjEYPpnv6gD/vGKIwslzLPOsjhGUM4bhlYD5jjyOPT1pcvQbi8a4lmSMZGDgfKOwAHtSl5PYXSK9rpt1qFyLi+lKI5wNxxkY9OwAHlTXodrb6Ok2pqjq8CF4d2SGP8QJwcHHtgc57UIsI7F48R+JPKcqNnztkg44J5A4+9M2mWyQXdtZS3W5bSQStBKygB2TlVJwflJbPOPmwaOXwCvkZNOtF+FmuppD8YqnwxkAsGGR5E85AOCPy8UT0bUrrTXaC3mDXFjN4W5gSJvNycDBwTyCSQBz3oDHqdtbX9rYnLPIoEffCgZA3EZxnGOMhgvkO1y+HwV3balFcRW/hRyK5cqSdzbvyndgAlWPmAeaXONrYUdMpazoDy3t1qtqZWnmdmeHjEfOSE28EDv2z+lBfD8dHRgI5guEkDFePQkcgeXt/V+04rBcNGA9u8UzRjdhVdR2YEHnI9vaqfW2hvdTW2paHbM85fwrmGJSdxPZgB2J7H3INJV3Q3lQrzSGe2uSLaQ3URWIEHOcYycDy70KEEjNyhznDFzjB9CDRqaGXT7tGuBLD4LmOVQDuD8AZUdzgfbFbr+HPSWhjSoNTOlubqUlhJeMJWbn8wGAAD9Kf9PB5HQvNkWNWfmCWO4E0gkLIucBWHIFeZY1GM9/InvX6b/EX8ONN1r4zV/jHsboL4k0rDemxUxjaO2APLmvzTcJtZtjKoHmO596dkxuDoXjyKaHG2MbRxsnigFQO1XLZIjIcsp5/jjrjo1lajRrJ5o2Z3TcWzRO0sLXKlZZ0zzzmp62OsJaV++vLe1TwsSuE3IOBkgZIr9AQxpDEkcahUQbQAMAUs9AaXYW2i293awYuJUKySOdzNg8/QZHamqul9Pj4Rt+znZ8nN18HypUqVQIP52adcTWniiFVy/G4nGKLae2xMFQx8zvzQnTbdcDIUkHv3pisbPcCoIywyvFc6VHRimXoNM/a0tsI5DAqtksTnFLXVEqPcxwJvD25aN8gjnNaL0/pF3LIvwsRl3DcFUd8Hms/6mt5k6gvxIzlhKQd/fPp9u1LxyuVBzj4i8N4BILVykLgZ5omcKpDsoHvXKZVK5G0iqkxDiUbffN+anHo9J7OG4uMQQ27fL8VJtDI3opPf6Us2cJaXw1OMnypv0VLaztZ49stxO+B4Jyqt7/WgyvVG417L2pE/sW5YbY5JSiPt7Dc2WPHqF/nS5fsTBbSOU+Hc4wPLB8/T/oau3kpeFYT4kKF1BiJJyQDgEfbzr0TbujpNESjxxK6xvyCpORjsTnB5xSY+OxklzTR86bfdqIuTEka206yDnkqpySfsCa0CV7hNYdoTJJDcsZYDChYnIB/MPyKAc8DJ+Y80tadokrQxvbxmzjR8ie5KRqVLBRjPIx54z70wWSJDZLAt/bPIu10ji+dwdxBCArtBH5uCO9ZklydpUZix8FTZWitWn1O2u453+TaBh1USrkquQckc5HGeOaY75rm5t4bRPE33KMYj4TFdvntbPyMuO3IOQDnmvGkHR0tLhJBHAxcq8BTAI/vE5wO2cc96IWIt4cg3cVtnaAso8NkDHkIwBOwH386VJvofbfYN6puntr0NbCG4NvBFbkA4HiLnfwO3cY9M0+dBajHZTiG6aRGlk3xy5JEZAGQ3kM54+hpTi0Z7yJpbaaOeNEO2KDYxUsG2443D5hk8c+dW9AhdNStTDDst4fDE7MxQ7gjHxFXO3aSxGcnny7Vv3ailXRP9jzcrPH4iW8idSalcskTSnw5TgAgMezd/Zq0P8JtZC9OzPqWri4kjwFgGMRqOBt+voDgY+tIvXxF1pt7Mzkb7iGJ0RNrR/ushefPLkny5qz+HNvAlgojsHtQCAZsDkZ7Dy49vvzRYZuM7QeSHKFM1XrDWbFejNSuDMNktrIEHmSVIxj61+SyoLjHPnW89XwD/wAO6yEYMqwuVcjvWEwhiQGQqD2OMZHrmn5Zub2BixqC0aHo0G/QtP2gnKYOOccn+VEIcgokqbdiE9iee39KE6VOn7Is4YnHiBcNhsYGaNXHxC28D2wMj+KAVVs7l8xzU/scbH0KMdL2Q9m/9xo/Wd9Lavc2mjoYhvjJYKrjgH2/0oi/VF1DB4ZWNplOTIeAR6Y9a6GPNFRSZBPFJydDiCGyAQccH2qUjaPrc1p491dM8yzZYpwPn8j7cVKNZo+wXhl6PxbpyhPlHYA01aWuJ4feM/0pYskbb4gI5J4xTJpeXjSQnlcqB5VFIuibD+G/I08efhS5/WsV65T/AO8NbGO15J/7q1r8ONSQXCxOhUW0Zw39/c2Me1Zz19YNB1fqZZlcTSmdSv8AdbkfepMXjkaHzVxQlTQh1IxXiJT4QRgCwGDxRVrcjJxVSWIqSckVaneiaSrZy06FpLuOOEYYnjFOkNiyW04kLorrjd2P2I7VU0XT7IRQzxsVmK4JB7GmG0igRgDI0xbja3agySsKEaQiCc25l2ZYmRdjSLyQMEjB58jz70bWa26etzPdiN79lG8Sjclup7KQe7cng9sg8muOoFdG1Ez3yxeNGPEtl42hjn5ifQYJx64pGN8+ua5GWLNCr7lVv4m83b3NFCDyPQM5rGtj1ZXN/qtybh3aJHOfFuB4kr++DwP++KcLHSXaDd+0JyCOQ0cTA/YpS7pmZNi45FPOlwEwDJxVuPBD4smllk/ZWh0nVLG8khMtm7YXwrgxbXhA5wqjjz9qMNok0ZaB9SdDGSp8G3hUE+Z/ISa6avIIeqdLtiw/2iIE/wDAv+hovcx7764bGcyN/U0McGNt+IU5ziotvtf9aFHV7XVdJhN3HHFqtsnLiJfh7lB6qy8E+2BRzprXLPqO3tnFx40gceBcFQkgkA/s5R5NjgHsefsdsbVpXCBSV7Gsp6k06bpT8R7mXTQXt50DXFshx4g7ll9HH5h9CPOpc+CKtx0xmLLJ6kNvV2rXM2gtZ3YKyJfKjTxgqYmKAhfPnBIz7Cj/AE/bajbaNEF1GOZCu5CV7eo/X+eaCatrNnd22n3A8C5lFykl4CMeOBHhWyO4II7+eabU6s6fhtwiIY4UBIRYwMAc9hUuKN7KJOtUZZ1b1NPedbLptzdvDp9iVWUQ9pJP4tw/iHlg8cH1rv10yS9RNHbxiOCKNEiQrjah5HH3qh+H1ppGqdQ6lqmuurQtKJ0AbkSGTcAw9MAgij/4gNbXnUqzWLq8XgLuYD+Lmm0+wbV0VNFjYIoy3fnHFPfTTKt0rTeLxnG7kA0macDGXwcjwwa07pcKzHdjBTz/AMNAtmvRabVrdYEjYlUBLBccA+tUr3V7S9uDvmVpCOfKiclkjLu3oR65BFUY9DiMpl2o2exUAiqOMhNxONvdRSJ4BlTAzjJqV6/YCiR32od3pUrKl8Gpr5PytZRjwDnk7zimjp+IG22gElmJA+gyaWbKRY4TI43xq7EjPcUwpcfDpPDHk/Dst7Zyqp+faRuQkeqkH6rQyGR0PvQjBLPW7+1iMtxZoVeJuex3dvPK5I+lLvW88eo66l3Eq+HNbQSJtHBBX/XNGekNQTStWOuxTR/sS8g8O6jJyVYMAhI9MN39K7aFosFtr8+l3zLMLQStbE87oJDhf+HLfrSVGpOQfLVCWbVRGDsFBdQhGTxTt8OsEksEwJeNjGw9waB63ZleVXApsXTBkrQS6Stx+xEZQAfFbPy5z2pigh3I52rkYwQuDSx0vdSLbw2qKNiyFyc8n2p3srdg88hbMchDKp/h9aGfbPQ6Rin4z3RN/Z2qrGQqFtyk7s5xg0v9GqkEV3eyKW2fIoHc/Smf8XtOe76jl8KJQY4EdcDBYc5of0Za7tGwANxkZufPHFXYlWNUR5N5HZ2TVNbhzNFDEiHshI4FXtH631VJ9tzCpTPJB7fpQu6srsvOsly0T5BRlOPqD54+lWho/iQ27xu8kig+M5Bwf8P/AFJ+1M5PoHhWzXbDXtO1OC31m5t5GvNPjRAFYAP5A+o7c96UNY/EPVIpHa0tkJZyTntzTB+GtgjaPdxSRh5ArAZHbikbqDQWju3eVpI42U7WC/lbyPpjNY04hXy0xp6a/ELqITxzLZxMqkFkOCGHmO+aJfjZfRtFofUeno0Quz4MiN/ASDkfYilXo/SL29/cm+jkk5K7x8iqBwQ35g2fTj1BrQ+rNAN3+F5j1MhXhvopFK+WeDj7kUjI7exkYuK/YndFy/tfSiTG6N4niSELhWcqBkH6Dt7n1NGr62W1s7jCt4aRuxYj2NUNOupNMjurC2tIbSKG4DLsJ7Ffy4PA7Z+pNGvjotU0m/tyqRyvCypk9yVOKQ4vtdDrXT7BnSNlGvTUIUykrKpYNyBlT29s5rlfoWvZFjygj+QgjuaYvw4je46ZEjrGVPhuVGd2csM+mKo6siftiaJAATITn1NZ1Z7tnDTJmW5iiPIlIQn0FaR07cbpjalSBKjIH9PlIzWe2IX9r2gK4PiAGtM6chjGsRYUDhv6UCDZn8k17C7RpcSYU7fzd8V8Go6jbr+7uZVA5xmr0U1nd3DoCPF3HII96lzp6lmwMDFFyaA4pgwdTawXIFw31qVfOmr8MzKAGIqUXJmcTH+jbQX5mtpDGMqNoccEny45FGdJhk6e1N9P1VFkt8AgMN2Uz/Uf/GgPSTmJp5fCBYBSCz4xyaeeoY21rpyHVoQpuLXlkByQv8Sn+tH7aM+D3Hp0drqF9pOALW4h3QY7FCCMfbn9BVyz1KRrXSdWnG2806c6bfEea9lY/baaqpOb/QLa9iO6805g49XhP+mP5VGWJNbmszIEtddtzknlfEQcH2OCDn1FBJGxYS62sXj1lJ4BkXGJX57kHB/kBQ7XokNozn+7miFxqML9N6XLqUjpdxu9u+Bk7k4bP/KfvQrWXW40p5InYpjzUjP60Cv2H/RS6MA+JXjk8/bzrSrxoxbRMhUfL3FZz0Qga/gz+UxtmnbXZItO0I3PJZEZgpPc1slbPJ0ZR15qlvqHUM9lBjx4rXbv9Tu7f9+tDeg18Oy8KQEPHIyEHyOaRRqDJ1Gt9OzOTLulOfzA96f9LuYpJ5WgYHlWbtkEqO9XpcIqJFfOTkaDY6Xa3cWWiUt7iuOuww2NuqRgFmOBjvVPT9V8KMckVT1q6ndPHi2vMPyqx4FGpGtJD3+FsW6Vs4CyOF58s8Ue1nT7JblraZU8QEj9PSsq6T6pvLF44HTa+7uo4J9s09TXesa3ppn1b4VLuNi0RgPOP94470PK30bSXsLabo8FvJm3ijGf7qgE1Z/E9jH+H/wVsrfESTRxqoGTu3ZH9KXtI1uUsivkSKcEe9F+pdctLX4Sa/3FBIZMKMnAQgnH0ak5ZIZCPsSTB4r7SwJXb4rKe7BQD/KrsUFvYlCAS4II8v1pb6Mv/io7+WRxmV/iUyewbyx9MfoaKXNw8zEbu3NL5do2UemX/wAJNQZtP1CGUMqLAzAntlJCT/y5/SqOrXbf+IJiJAYg5OQQRjHkap9AxpB1fNprnMDv4Yye3ix4z/xGhl2kkReJwdy/KfYjgilyGRG7Rmd7yymMY2SyAh85rSumpkOrxEsABuyTwOxpE0O3LaLpn5F3bcYPIOTTD8LKqjBAGCPl96AMQtUilsL1/E+UuzOMN3G40z9O6gL+ydZQgdBhQDzigPX8bx3lqCuAYzgjz5qdGz29s8njsVkYEDI9qb3FMStSodYY0aLk4bbgCpXuLaIC7AlQmcge1SsoKzBujk3/ABAwMFAcY96dNEuEtljSUYt5N6yMPL5iBx50ndEsqTS7j3j4P3pit3RrdFP5izbeOD81DJ07Dik1QNvby46b+OW02sLR1kCnlZrVjhh9s/aq2t6kNmnyxqWh0q4O/JB8SGQDBHttOM+4q31BZeLsu1TBhLLOh84j3H2J/QmhsAhjijspjlYwbF3P8UTfNC5+hyPtW2mZxoP9OxSx6rqelXMglSDN1bu/O5RhW/5djfarnU04isNi+YxQnTJ5IbCx1R1JuNHf4W8XzeIfKf1jb/kot1bAqQugO7YeG9R5H7jBofYXo69GCP8AZVuxyJA7kEDPFEOoZPibCeGSQsoQjBGAB6/Wh/SjBNGgxwd8nP6UjfiD1m8UlxpunrmRlImkPIUeg96KMXKVICUlCNszR4DNqYtcgbpfD3Lz5+VOGlrDpmvyW8TP4M8Kld4wcqMH+VITnfk+flRm31CTVepLa4aGCBwqptgXavypjOPU4ya6Di2yCMkvWzT4CDlc8jke9D5rzU7e4MclpGQxyrF+Mf61Xsrz5wrnDqcGmdbQ6hCFVhnHf0rFdaDtXs42TaoVjD6JG5BykgIAz7/NzTDPqPUkNiyrpNv4jjhkmA2j/eHNCrTpvWWKrDeIIx+VSBTlpunXNpZlLh8yH8xoalexs5YmvFbBmjymWBbiZQswPKj1xQTrGGHXtfXSpb0W5iszFv2FsSyMrDOPLCqD7Gi+vzx6Bp9zdsokaCJpvDzjcR2FYlpvVF1b3WsXN0jXN5fxtslEzJ4EpP8AaKB6DgfQUuac7cTIuMaUhp6HF0mozxscLFlG8wCOMZ9M5p5f5Y8DkHOaA9BfCS6RPFG+Lg7ZDkZJB78/XNM8FmwgXd6Egk+VTOVtlPGkgE0z6d1fBcr8rSwKwx/eQ5/oaL9aWoXqa+ZCRBcEXUeO22RQ/wDmR9qEdYRlLu0nVCoilC59Qy/9BTD1Kpl0TQ70j5xC9nIfdDuX/lf+VYzyCmkQoNM0h2T5S4XO7680fjS3aUKoYAnj5qA6U4bQtDGefFH9TRe1bbcQqzk5fIx2NCELXWkfhXtsArDEeTls+dANN1GL46JFLNvOMYpq66AN5AMciLH8zWeaGd2tWin/AMwU+CTRPNtSNK6i1C407psGLekjkRrJntUr316ofpiHA7Tj+lStilR6T2ZB0mcSyZ/8v/5Uz2DD4aPeDnc4z77qVulV3zv6BMn9aaLINJYxjGcyPwP8VKn2Ph0FbGJfEm8cbvEiKkMcgg4FI2rR/A3nw1ySFH+zlz/FGx3Rt9Qf86d4VkmSYRTbJREyozDO08Y4/Ss3vbmW5vbh9RSIzk7XSTJUFT2C5wOaXDuwp9BzRdetra7eW9UyW99avBcIvnNH+U/ft9zVO96kvLnRrKK3jULDD4Us83b5SQvPb8uB9q+QzERhbdQmW5MNugPuQcd/vVDVXeW1k8Yb3Rc/O5kIGcZwM7fvgU2KTYmUmkPv4XWC6naXl1qGqPLHDG3g26/u4Q5Hc/xN5HHH37VjGt3Ih1DVUcbriR9oY+hJJovp3UWraXFOdKBWVBvkkfBC8ZGFPBOOaXJrPUdUm+LZXme4zI0hGMkk5/nmnYMclJt9Cc004quwZyCAOSaaNC0WS1ktLy4BDTbjGB22j5Sc9jz6HyNGLDphtO6ftL6Vc3VxI8hcJu8OOM4GM+rZq9YxGbSYJNoU208lvJlEQ/Md68D5ie+c8DtT3Py4iVj8eTOF3bkkOnDDzFWNO1yWzwsmRt8/Wrnhh1A86p3VgcZK8UT/AEeQwr1qqmEo+CO4Bpg07qO91Elo42KgfmbgVnunWSLcDfHnNaJpKiC1RFHJ8hQNt9hpJFDrO1ubnpLUwmZbqWPA5xnkE/yBrEdGtxcXKeJuCE8t6V+idaQfsps7SdyEZ7A7xjyP9KQNc6Ul1qXV30ZS11Z3cmMurLNEGwQGUAEqCPIZHAHFBKfF8Q1Dl5fAA6RvJYdWsktmPhtO0eAf4QOfsf5EVsVkWliLOPmK9vtWadH9NXdvqR+Is55LuJ2hWJeCrqAzD/Fg5x6etahp9peSwu91MiE5KhwQwX3/AEqaUouWimMWo7KXW8Kjpu4kYZZAjgjywQany3nQV1gyEw+HeoWOcjPhnn0Ib+Qq71DYG40e9PiI6GEnaMkjiuf4dAappNxpzD/8iF7f6N4Q2fzAoXRnRz6fLHSdGBJwZgePqaY7faJoNrsUEmAD5GlrQG2aRo4fIImGf1NH7eTN3AckBn+xxQsYC+sW/wBtjx5KR/Ws80Bv/rtt/wCpWoa9psd5ebpLkxEAjG3NBNG6UtrC6knS8Nw2wjBQDGfOnwklEROLcrD3WThulVxziVTUq3NBHdaK1s5AV4xyOT9albF0tmSTbMa6MjD3UoPAEf8AnTLZBRaxoMhw74Pvu7UE6IQNNcf+lkf8VMNtEGiBYDbvcny/ipM3sdBaCFpE8jv8uHCEEevakLrayht9binhch7hcyADswOMg+4rQtMDNctuKsWQ/MD6Ed6VuvLD4ieAJ8r+GdhB7ndQwTcqQU2lG2Jy3Ei5YwRMFxuWRM/XuefLtVadDdSsomKQF1JCbiMjPGcAeZ7/AM6Y9M6ZNwVN4FckYKjIX34pxg6fha2MGF8MjaUxxj6VbjwP2RzyX0ZgumRDJjHibm3ncN24/enHQILe8tzhUWVB8yYx965avob6RcIWPiQvkxuRz7qff+orhFFPbstza5Bz8x8iPQ1sZvHKpHpQWSNoJ9S20f7F0b+xUK88BMjbSDuU5HAzwe2TS/pTjSppFuYpvg7pfDmCBWkbb3IZs7SSFI7dsedN6j43o3xj+aDUCCFiWVlDxkZCkg8EUCubciaG7u7JpoJ0KyrJIUO5R+TIGM85x/umkzfm6DgvHZ6uNPlgGd0co7iSFt6HzwG7ZHmPI16tl8WMrjNFH+Isra4+FkGr6JAxX4j5vAikc9zjGHA7N2PmB3otp+nafPcxtY3OPFcpHDcEK7gKCXyPl2/fzFMjlTVS7AeOtxFq3URPzGp+1HLaV32+SgcAUTvenGeETRxybCnighcgrnG76Z4zXiO2j05GhunWKcM6FG+Zw6gNt2jkZB4Y8UTlGKtsHjJukeEk8eeKRiFtLJxNK7MyK0g5jjDqDtYnnnjiuH4TXIfVZL27DRteXzqXd/z7ywKlfJvPg9u9cbkG4iuHA+F0S3fZPORvCE4KpMy/2jMRtL+Q4HmTR0WGex6fhuIYVVppFuFNuN+4KSec/lx2z7VFmm5eSK8UUtDNau1n09qV+hY6hHrYmK45QxnYo+4DU/dW38C21oBEk0NziaLcP/1sv5c9x34NK2vW4Gv/AAdtgQ6jdRXzDHCIqGRj+uf1r3YS/HdCaDO+TJbQmBifPaTiubnb5uX7LccVxiv/AHQWutAtLvSJV028Cy3MPhnxeVV8diRyOc+RpN6Et59A6lurG9CpcW8kbHawK5BI4PmCCKtQvJFqDGKR1TxARg8VR1Cdk61Ny2SJVQEDzOF/0NVYMkpS4v4EZcairQVv7H4C/EIHyx6gwUexckfyNdIB/tEBCgBnAI8waebpNL1S3QXaQx3SqskczAjLEcEkehpOCPHPGku/xUfBORgEHtTFNSbS9AU0kz7q1rPPcbodoUDGTjvVO0ilsVne5KspQjg1b1qyuroK9tcPEBwQoz51TlsJ7iy8Npmc+bxjDfpVMY2hEpUy7A0Pw0ezAzGMd++KlD7DSkRsSXcrADGDxipR8QVIz3oXaJpiQM+HgfrTJb48NECgs0khx9DmlfpGC5s4JbiXZ4bLsQ57nPemu1gdLQ/Ej5iSx2HkZ5xSZrY6LOl3dJpcLTuOShCqBjexP/efYUAsYpb+6a5umLyt69gPQegqtrF2b3URGhbwoeMMc/Mfzf6fajOj4Vat+mxKMbfbJc+Xk6XQSt7bBAUUTt7Zhya5W7qMUSgkHFUOkI2yhrWmjUNMltzw/wCaNv7rDsf+/Ws9tA/jeFMpzuKyoDjaRWrTSKEpJ6l0xmla+tFzKB+8QD84H+YpWXHzVrsPHPg99E6eiNxpvUOniGVle2S8iRCyl2ibywQM4Pc0MvbVLnQbiKO0cfDHx44+C0mw5bOFOchnyAcDbyeKvdLXkcXUmmTSnNvLm0yxUgK4xzu4H/fevGl+Hp+stHOl1KY3MMs0zhlCqShG4sAeGc+Q45qG6abKq7osdPJK1hBJAfmEqzNaPLmE47BlA5yABz6VZns7eZ7iS8tp7S4mvlMlxa8W8cRwMiMjBPJ/l6UF0YnReo5rMIsiOzNLcs/A57A9iPOn+PEkeOGU/pVn2YzVPsQ5uLtdCbPbxHVDb2d+JLSQ+DGxtwviAHKqB2I4PcYq3aWlj4du0kd3qTskkd/ariLw3P5HGPzjsefT2rlNpc9lexoYJJk8UyQuh8+Tg88H68UyafFJBb/7QVMrEsxHqTmp4fTtzaa0MllXFNMWOtjdyaLBDdSWqTsI7QGH90kiA8F07Ej1qBPG0OxgNkjHazGNH27SS49O3A7+WO+KqdQznUOpIo4kt5oLRf3qlsk7u/6f51dniWXTtLQxJMFt4gv7zGGYOdoO4jndjuO/5aH6qMY+MfQeDk1yY23RESQag55XRuee37ph5AVz6SGel9QtmOGtLh8DPtzXPUg03Tui2yIBcXltDbMueyk8+Z/hz6V46Um+fqZBwPiJXUH0rjZ12dPD+J8SP+0ZjkFzgfcVQ6hiltdTsptru4jDBVGT3cHzHl6etH2UxtINp4PJAzjKqaD9cuI49LkUGRCnKhufzgEcf4qZgf8AIhef8WOUDLJp7eOWJAP7zjDfMDkUOhhcygMh4cHdjggV5bItY0RzJ8qEuOM5UY4+w+5qg66rZ69qUEmS0T+CmThSByCBTMO80/1QMtYY/tsH9b3Ot6feRSWPipaFOXCZXdn1pSk1rqBnZvinRickhQK0nW9Uu4dNuvjZrKJFiyySSEs/HkPX0rOYLaG/sPGt3bnsGbmrYPRLJWwdJd6zNOzveTZ7cNjNSjlrYt8OkjDgLzk1KZyYvihZ0d0OibTd3hwf7PYfk5/n60ekljt7R5fEv5NqZDOCAT5Z9Oa46WwHT8BB/iOf+KrnV9yRp6xAn95IMj27/wCVAvKVDH4xsBaemeW5J5J96YbHgUDscBRRe3lArpp0c8OQyYFWkuAvnQM3O1e9UZ9V2zKityaztm+hrkugRjNfEbd3oBa3TSY5oxbEkCj6MWxb6lsJNNl+Ps9wiLh8Lx4cmc5HsT+h+tEOrmiOufGtezC3u40vCqbn3qV+YBiuWGd3Y4Hf2o/PCtxayRSKHR1KlT2IoNLHcxdOWEkTK72E72UrSiRv3ed8eWzgeY2jvkCovqseuaKMM98WceorEa1ptuzzSLcFcv3Jd4ztY8nJzhTngfNxXrpXXx4DQ6okVgUcQwRuSGby8/L3rxYbo7WWL4iKW8ixdqQAu5lASRdoUsSUKHBOBg1Y1DQrTqCKK/jYrcoP3bA/lb3HnR4cnOKrtGZI8HT6Yxzb47iG4huZYJIs4KHGQRgg0E6g1qPT7MgOPHb5UBGQPdvQUsS2fVVpG1stwspeXxXmLkE+30rzYaPIbyU3k3jy3D7vCAJVMd2Oe+KY8lJugFBNpXZb0GwmWG4kukj+ICviRVyWB5JIH+XtRDUrdEvDC8cz+CkcYMbEMNsKZXna3me44x50dW0SKxjijU77kpDt4ztJGe5AyfqKCatLDPdXcokuI3d5im0HHcqMAg8/Lj5TxmuL9x5G5HVlFRSgvQw27lrrQiwHh2unRtgHIywPsPIfzoT0lP8Av9VY4xMu/Gc8N4nn9hRm7U28URk3AxadGDu354TP8XP+VLOjH4c3O/jbp9s30yG/1qbLuUinFHwTHaBc28rcnheP/wCf+lK3XUkS6PpqgneGdW5wfzxnj396araRUFxvO1cr5f7tJ/4ovs/ZslsRzIzADByQyfah+nf8kRWbpjB0/dTvJF8XIHdURDzyGUgEH35oZ+K1/La9VQ3EM7R+LbpIpVsYPKk/yFedDv5JJUUxhIwpCYcNkDBGOBxz55PfmqP4psstzpDnBJtnB+z/APWujhxuPKXzRNknfGPxYLbrLUWjaG8MN9C67WW4gWTcPQnvU07X9AtpC0miRwMwwTbTsn/K2RQO30+WS0+LnXwbIsUE23I3AZAx79qoSW5kgZ5UZVVtpyeQcZpifoFxNIg1Xp+ezaOC9ubVyuF+Jh3qD7lalZg9g8Drh2j3AMAwxkHsalHaA4sYdOlHwWnx7RtJG4D+KvvUkh8CEH8xkySe54P+tSpXofmjJ/gyvaP8tXlkwtSpVxGVL6+KRtzQO3vDPeFs8gBR/U1KleTMY1abLgKM0y2TggVKlH2YtBWJhjFVjp0eovqemSRLKt5b+LEpRm/exncMYOAcZ5x+tSpWTVxNTpitFeS2dxFPHapBbWzeJLiQBZVOVdGWM52mM9+7BKMib/w9qpiYt8HKRyU2YUjKuFPYYPapUrmRfCWvTLq5Lfst65fraRyOT5cHPeqPRhW5u5p59wJ75H8PoPrUqUz/ACE2sVL2e+hgnNyfoaNQvI4LtBI6qIo3uXUFM8DavysDuHPlyMZpLjjnjF14dym0xCMxBSWLNweM4PJPnkfepUrm414Fb/IZ+tGMFtqkaJtZY1tlGwoQSoXsSfX1oHqSeFddQxIvEVhCgx7cVKlJf5P+/wDqK8f4L+gqZVmtbkoGjbIBxgnsKTOr5WhstPgkPKyOxPoCyf6VKlFgXmkIzvxYQ6TG66iKOWSSItjn5eex9+fL19q9/iaCtxpanv8ACsR/xmpUrqw/D/ZA/wA/9ArTBFPbg3zz2+kICVw3BnA4OK9zSZk/bGpWkckVwGt/Cj+RlfaMHHqe9SpS/Yz0cbmxWxsyt+rHVg8bwo3zDw8eX0qVKlaYf//Z", "mata sita": "data:image/jpeg;base64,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", "lakshman": "data:image/jpeg;base64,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", "hanuman": "data:image/jpeg;base64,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", "rigveda": "data:image/jpeg;base64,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", "yajurveda": "data:image/jpeg;base64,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", "samaveda": "data:image/jpeg;base64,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", "atharvaveda": "data:image/jpeg;base64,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"};
  var LOCAL_CHAR_FILES = {
    "shri ram": "shri_ram.jpg",
    "mata sita": "mata_sita.jpg",
    "lakshman": "lakshman.jpg",
    "hanuman": "hanuman.jpg",
    "rigveda": "rigveda.jpg",
    "yajurveda": "yajurveda.jpg",
    "samaveda": "samaveda.jpg",
    "atharvaveda": "atharvaveda.jpg",
    "shri krishna": "shri_krishna.jpg",
    "arjuna": "arjuna.jpg",
    "sanjay": "sanjay.jpg",
    "ved vyas": "ved_vyas.jpg",
    "yudhishthira": "yudhishthira.jpg",
    "bhima": "bhima.jpg",
    "nakul-sahadev": "nakul_sahadev.jpg"
  };
  function applyBestCharacterPhoto(imgEl, charLabel, accentHex) {
    var k = String(charLabel || '').toLowerCase().trim();
    var fallbackUrl = EMBEDDED_REAL_PHOTOS[k] || getRealisticPortraitUrl(charLabel, accentHex);
    if (EMBEDDED_REAL_PHOTOS[k]) {
      imgEl.src = EMBEDDED_REAL_PHOTOS[k];
      return;
    }
    var slug = LOCAL_CHAR_FILES[k] || (k.replace(/[^a-z0-9]+/g, '_') + '.jpg');
    imgEl.onerror = function () {
      if (imgEl.getAttribute('data-sn-tried-png') !== '1') {
        imgEl.setAttribute('data-sn-tried-png', '1');
        imgEl.src = './mkb_chars/' + slug.replace(/\.jpg$/, '.png');
      } else {
        imgEl.onerror = null;
        imgEl.src = fallbackUrl;
      }
    };
    imgEl.src = './mkb_chars/' + slug;
  }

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
    if (EMBEDDED_REAL_PHOTOS[key]) return EMBEDDED_REAL_PHOTOS[key];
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
          tile.className = "sn-v5-char-tile" + (ch < 2 ? " sn-tile-top" : "");
          var img = document.createElement("img");
          img.className = "sn-v5-char-img";
          img.alt = chName;
          applyBestCharacterPhoto(img, chName, book.accent1);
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
      if (WIN_IMGS[w]) applyBestCharacterPhoto(WIN_IMGS[w], lbl, theme.accent1);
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
