/* ============================================================================
 * SARKARI NAUKAR BANEGA — EXTERNAL ZERO-LAG 60FPS CINEMA ENGINE (sn_mkb_cinema_fx.js v4.1)
 * Upload this single file to your GitHub Repo root (replace old sn_mkb_cinema_fx.js)
 * and keep ONLY this 1 line before </body> in index.html:
 *   <script src="./sn_mkb_cinema_fx.js" defer></script>
 *
 * v4.1 Critical Fixes:
 *   1. ZERO WRONG-BOOK BUG: Never delays or replays clicks 5.5s later! Synchronously shows
 *      the full-screen 4-window 3D portal on top (z-index: 2147483000) while letting the
 *      user's EXACT click open the EXACT clicked book immediately underneath — so even when
 *      the homepage Rubik's Cube auto-rotates, 100% of the time the EXACT clicked book opens!
 *   2. ZERO BLANK RUBIK 4-WINDOW SCREEN: Finds the exact innermost centered blank teal box
 *      above "Open <BOOK> (50 Lessons)" (works off-screen + on-scroll via DOM depth +
 *      elementsFromPoint verification) and renders a floating sculpted 3D book title +
 *      weather badge right inside it, synced live as the cube rotates!
 *   3. EXACT 5-KEY-BENEFITS 1-SCREEN LAYOUT PARITY: Ramayana, Mahabharata, Bhagavad Gita,
 *      4 Vedas & ALL books match the exact compact font size & 1-screen fit of "10 Books That Change U".
 *   4. ZERO-LAG 60FPS MULTI-WORLD 3D LAUNCH PORTAL: Sequential 4 windows (1->2->3->4, 0% blank)
 *      -> Exact 3.00s deep-tunnel high-speed emergence -> Exact 2.00s crystal-clear 3D hold
 *      -> Instant reveal of the already-opened exact book!
 * ============================================================================ */
(function () {
  "use strict";
  if (window.__SN_MKB_CINEMA_FX_V41__) return;
  window.__SN_MKB_CINEMA_FX_V41__ = true;

  /* ============================================================================
     PART A: LIGHTWEIGHT GPU-ONLY CSS (ZERO FILTER:BLUR / ZERO MIX-BLEND LAG)
     ============================================================================ */
  var CSS_TEXT = [
    /* ---------- 1. EXACT 1-SCREEN 5-BENEFITS PARITY (MATCHES "10 BOOKS THAT CHANGE U") ---------- */
    ".sn-ben-parity-modal { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head { padding: 10px 14px !important; min-height: 46px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-head h1, .sn-ben-parity-modal .sn-ben-p-head h2, .sn-ben-parity-modal .sn-ben-p-head h3, .sn-ben-parity-modal .sn-ben-p-head span, .sn-ben-parity-modal .sn-ben-p-head div { font-size: 14.5px !important; line-height: 1.25 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-body { padding: 10px 12px 12px 12px !important; gap: 8px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero { padding: 11px 14px 12px 14px !important; margin: 0 0 8px 0 !important; border-radius: 14px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-kicker { font-size: 10px !important; line-height: 1.2 !important; margin: 0 0 3px 0 !important; letter-spacing: 0.04em !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-title { font-family: Georgia, 'Times New Roman', serif !important; font-size: 20px !important; line-height: 1.18 !important; margin: 0 0 4px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-sub { font-size: 11.5px !important; line-height: 1.28 !important; margin: 0 0 8px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-hero-quote { padding: 8px 11px !important; margin: 0 !important; font-size: 11.5px !important; line-height: 1.35 !important; border-radius: 9px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card { padding: 11px 13px 10px 13px !important; margin: 0 0 9px 0 !important; border-radius: 14px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-card-title { font-size: 12.5px !important; line-height: 1.32 !important; margin: 0 0 7px 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-list { margin: 0 !important; padding-left: 18px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item { font-size: 11.7px !important; line-height: 1.34 !important; margin: 0 0 5px 0 !important; padding: 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-item:last-child { margin-bottom: 0 !important; }",
    ".sn-ben-parity-modal .sn-ben-p-cta { padding: 10px 14px !important; margin: 0 0 7px 0 !important; font-size: 13px !important; line-height: 1.25 !important; min-height: 40px !important; border-radius: 11px !important; }",
    ".sn-ben-parity-modal .sn-ben-p-disc { padding: 7px 10px !important; margin: 0 !important; font-size: 10.5px !important; line-height: 1.32 !important; border-radius: 10px !important; }",

    /* ---------- 2. LIVE 3D TITLE INSIDE HOMEPAGE RUBIK'S 4-WINDOW CENTER BOX (ZERO BLANK!) ---------- */
    ".sn-rubik-center-3d {",
    "  position: absolute !important; inset: 4px !important;",
    "  display: flex !important; flex-direction: column !important;",
    "  align-items: center !important; justify-content: center !important;",
    "  text-align: center !important; padding: 10px 8px !important;",
    "  pointer-events: none !important; overflow: hidden !important;",
    "  border-radius: 14px !important; perspective: 480px !important;",
    "  background: radial-gradient(circle at 50% 48%, var(--rc-bg-mid, rgba(14, 165, 233, 0.22)) 0%, rgba(15, 23, 42, 0.05) 74%, transparent 100%) !important;",
    "}",
    ".sn-rubik-c3d-pill {",
    "  font-size: 8.5px !important; font-weight: 900 !important; letter-spacing: 0.16em !important;",
    "  text-transform: uppercase !important; padding: 2px 8px !important; border-radius: 999px !important;",
    "  color: var(--rc-pill-fg, #0f766e) !important; background: rgba(255, 255, 255, 0.90) !important;",
    "  border: 1px solid var(--rc-pill-bd, rgba(15, 118, 110, 0.4)) !important; margin-bottom: 6px !important;",
    "}",
    "@keyframes snRubik3dFloat {",
    "  0%, 100% { transform: rotateX(10deg) rotateY(-5deg) translateY(0px); }",
    "  50%      { transform: rotateX(6deg)  rotateY(5deg)  translateY(-3px); }",
    "}",
    ".sn-rubik-c3d-title {",
    "  margin: 0 !important; font-family: Georgia, 'Times New Roman', serif !important;",
    "  font-size: clamp(16px, 5.2vw, 23px) !important; font-weight: 950 !important;",
    "  letter-spacing: 0.06em !important; line-height: 1.16 !important; text-transform: uppercase !important;",
    "  color: var(--rc-fg, #0c4a6e) !important;",
    "  text-shadow:",
    "    0 1px 0 var(--rc-ex1, #0369a1),",
    "    0 2px 0 var(--rc-ex1, #0369a1),",
    "    0 3px 0 var(--rc-ex2, #082f49),",
    "    0 4px 0 var(--rc-ex2, #082f49),",
    "    0 8px 14px rgba(15, 23, 42, 0.34),",
    "    0 0 18px var(--rc-glow, rgba(56, 189, 248, 0.6)) !important;",
    "  animation: snRubik3dFloat 3.4s ease-in-out infinite !important;",
    "  will-change: transform !important;",
    "}",
    ".sn-rubik-c3d-sub {",
    "  margin-top: 5px !important; font-size: 9px !important; font-weight: 800 !important;",
    "  letter-spacing: 0.12em !important; text-transform: uppercase !important;",
    "  color: #1e293b !important; opacity: 0.85 !important;",
    "}",

    /* ---------- 3. ZERO-LAG GPU-COMPOSITED 4-WINDOW + 3D MULTI-WORLD CINEMA PORTAL ---------- */
    "#snMkbPortalRoot {",
    "  position: fixed; inset: 0; z-index: 2147483000;",
    "  display: none; align-items: center; justify-content: center;",
    "  overflow: hidden; background: var(--mkb-bg, #040712);",
    "  perspective: 980px; perspective-origin: 50% 50%;",
    "  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;",
    "  -webkit-tap-highlight-color: transparent; user-select: none;",
    "  contain: layout paint style;",
    "}",
    "#snMkbPortalRoot.sn-active { display: flex; }",
    "#snMkbPortalCanvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; z-index: 1; pointer-events: none; }",
    ".sn-mkb-core-glow {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 520px); height: min(92vw, 520px);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.35); border-radius: 50%;",
    "  background: radial-gradient(circle, var(--mkb-glow-core, rgba(255,224,102,0.72)) 0%, var(--mkb-glow-mid, rgba(255,136,0,0.34)) 38%, rgba(0,0,0,0) 72%);",
    "  opacity: 0.55; z-index: 2; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-mkb-shockwave {",
    "  position: absolute; left: 50%; top: 50%; width: 130px; height: 130px; border-radius: 50%;",
    "  border: 3px solid var(--mkb-accent-hi, #fff7cc); box-shadow: 0 0 22px var(--mkb-accent-1, #ff9933);",
    "  transform: translate3d(-50%, -50%, 0) scale(0.1); opacity: 0; z-index: 3; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-mkb-stage {",
    "  position: relative; z-index: 5; width: 100%; max-width: 94vw;",
    "  display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  text-align: center; transform-style: preserve-3d; pointer-events: none; padding: 0 12px; box-sizing: border-box;",
    "}",
    ".sn-mkb-title-flight {",
    "  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;",
    "  transform-style: preserve-3d; will-change: transform, opacity;",
    "  padding: 20px 22px 18px 22px; max-width: min(92vw, 660px); box-sizing: border-box;",
    "}",
    ".sn-mkb-world-badge {",
    "  display: inline-block; margin-bottom: 10px; padding: 4px 13px; border-radius: 999px;",
    "  font-size: clamp(9.5px, 2.5vw, 11.5px); font-weight: 900; letter-spacing: 0.20em;",
    "  text-transform: uppercase; color: var(--mkb-accent-hi, #fff7d6);",
    "  background: rgba(6, 10, 22, 0.84); border: 1px solid var(--mkb-border, rgba(255,215,0,0.6));",
    "}",
    ".sn-mkb-3d-wrap { position: relative; display: inline-block; max-width: 100%; }",
    ".sn-mkb-book-title {",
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
    ".sn-mkb-book-shine {",
    "  position: absolute; inset: 0; margin: 0; pointer-events: none; font-family: var(--mkb-font, Georgia, serif);",
    "  font-size: clamp(24px, 7.2vw, 54px); font-weight: 950; letter-spacing: var(--mkb-tracking, 0.06em);",
    "  line-height: 1.14; text-transform: uppercase; font-style: var(--mkb-font-style, normal);",
    "  background: linear-gradient(112deg, transparent 22%, var(--mkb-grad-2, #ffe066) 40%, #ffffff 50%, var(--mkb-grad-1, #ff9933) 60%, transparent 78%);",
    "  background-size: 240% 100%; background-position: 130% 0;",
    "  -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent;",
    "  will-change: background-position;",
    "}",
    ".sn-mkb-flare-bar {",
    "  position: absolute; left: 50%; top: 50%; width: min(92vw, 620px); height: 3px; border-radius: 999px;",
    "  background: linear-gradient(90deg, transparent 0%, var(--mkb-accent-1, #ff9933) 24%, #ffffff 50%, var(--mkb-accent-2, #ffd700) 76%, transparent 100%);",
    "  transform: translate3d(-50%, -50%, 0) scaleX(0); opacity: 0; pointer-events: none; will-change: transform, opacity;",
    "}",
    ".sn-mkb-book-sub {",
    "  margin-top: 10px; font-size: clamp(11px, 2.8vw, 13px); font-weight: 800;",
    "  letter-spacing: 0.16em; text-transform: uppercase; color: var(--mkb-accent-hi, #fff7d6);",
    "  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.95);",
    "}",
    ".sn-layout-royal { background: rgba(16, 10, 6, 0.72); border-top: 2px solid var(--mkb-accent-2, #ffd700); border-bottom: 2px solid var(--mkb-accent-2, #ffd700); border-radius: 6px; }",
    ".sn-layout-royal::before, .sn-layout-royal::after { content: '\\2726  \\25C6  \\2726'; display: block; font-size: 12px; letter-spacing: 0.35em; color: var(--mkb-accent-2, #ffd700); margin: 3px 0; }",
    ".sn-layout-cyber { background: rgba(6, 16, 30, 0.80); border: 1.5px solid var(--mkb-border, rgba(0,245,212,0.65)); clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); }",
    ".sn-layout-zen { background: radial-gradient(circle, rgba(14,18,36,0.70) 0%, transparent 74%); }",
    ".sn-layout-zen::before { content: ''; position: absolute; left: 50%; top: 50%; width: min(74vw, 320px); height: min(74vw, 320px); transform: translate3d(-50%,-50%,0); border-radius: 50%; border: 2px solid var(--mkb-border, rgba(251,113,133,0.58)); pointer-events: none; }",
    ".sn-layout-plaque { background: rgba(14, 16, 10, 0.84); border: 2px solid var(--mkb-accent-1, #fbbf24); outline: 1px solid var(--mkb-border, rgba(253,224,71,0.55)); outline-offset: 5px; border-radius: 14px; }",
    ".sn-layout-slash { background: rgba(18, 8, 6, 0.80); border-left: 5px solid var(--mkb-accent-1, #ff5400); border-right: 5px solid var(--mkb-accent-2, #ffbe0b); border-radius: 6px; }",
    ".sn-layout-glass { background: rgba(10, 18, 34, 0.80); border: 1.5px solid var(--mkb-border, rgba(125,211,252,0.60)); border-radius: 20px; }",

    ".sn-mkb-windows { position: absolute; inset: 0; z-index: 8; pointer-events: none; overflow: hidden; }",
    ".sn-mkb-win {",
    "  position: absolute; width: 50.6%; height: 50.6%; display: flex; align-items: center; justify-content: center;",
    "  background: linear-gradient(135deg, rgba(20, 26, 46, 0.96) 0%, rgba(5, 8, 18, 0.99) 100%);",
    "  box-sizing: border-box; transition: transform 0.38s cubic-bezier(0.76, 0, 0.24, 1), opacity 0.26s ease 0.14s;",
    "  will-change: transform, opacity;",
    "}",
    ".sn-mkb-win-lbl { font-size: clamp(10px, 2.5vw, 12.5px); font-weight: 900; letter-spacing: 0.22em; text-transform: uppercase; color: var(--mkb-accent-hi, #fff7cc); opacity: 0.36; text-align: center; padding: 8px; }",
    ".sn-mkb-win-tl { top: 0; left: 0; border-right: 2px solid var(--mkb-accent-1, #ff9933); border-bottom: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-mkb-win-tr { top: 0; right: 0; border-left: 2px solid var(--mkb-accent-2, #ffd700); border-bottom: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-mkb-win-bl { bottom: 0; left: 0; border-right: 2px solid var(--mkb-accent-2, #ffd700); border-top: 2px solid var(--mkb-accent-2, #ffd700); }",
    ".sn-mkb-win-br { bottom: 0; right: 0; border-left: 2px solid var(--mkb-accent-1, #ff9933); border-top: 2px solid var(--mkb-accent-1, #ff9933); }",
    ".sn-mkb-win-tl.sn-w-open { transform: translate3d(-106%, -106%, 0); opacity: 0.05; }",
    ".sn-mkb-win-tr.sn-w-open { transform: translate3d(106%, -106%, 0); opacity: 0.05; }",
    ".sn-mkb-win-br.sn-w-open { transform: translate3d(106%, 106%, 0); opacity: 0.05; }",
    ".sn-mkb-win-bl.sn-w-open { transform: translate3d(-106%, 106%, 0); opacity: 0.05; }"
  ].join("\n");

  function injectStylesOnce() {
    if (document.getElementById("snMkbCinemaFxV41Style")) return;
    var st = document.createElement("style");
    st.id = "snMkbCinemaFxV41Style";
    st.textContent = CSS_TEXT;
    document.head.appendChild(st);
  }

  /* ============================================================================
     PART B: UNIQUE PER-BOOK WORLD, COLOR, FONT & 3D LAYOUT PROFILES
     ============================================================================ */
  var BOOK_THEMES = [
    {
      keys: ["10 books that change", "10 book that change", "ten books that change", "10 books"],
      displayName: "10 BOOKS THAT CHANGE U",
      badge: "AURORA LIBRARY • 10 LIFE-CHANGING WORLDS",
      subtitle: "Master Habits, Focus, Wealth & Mindset",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.07em",
      bg: "#050716", grad: ["#38bdf8", "#fde047", "#c084fc"], extrude1: "#312e81", extrude2: "#0f172a",
      accent1: "#fbbf24", accent2: "#38bdf8", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.75)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(250,204,21,0.9)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fde047", "#38bdf8", "#c084fc"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      cubeFg: "#1e3a8a", cubeEx1: "#3b82f6", cubeEx2: "#172554", cubeGlow: "rgba(56,189,248,0.55)"
    },
    {
      keys: ["ramayana", "valmiki"],
      displayName: "RAMAYANA",
      badge: "GOLDEN DIYA DAWN • VALMIKI ITIHASA",
      subtitle: "50 Sacred Lessons of Dharma & Grace",
      world: "goldrain", layout: "sn-layout-royal", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#130702", grad: ["#ff7b00", "#ffe066", "#ffaa00"], extrude1: "#9a3412", extrude2: "#431407",
      accent1: "#ff9933", accent2: "#ffd700", accentHi: "#fff7cc",
      glowCore: "rgba(255,232,130,0.75)", glowMid: "rgba(255,136,0,0.36)", shadow1: "rgba(255,187,0,0.92)", border: "rgba(255,215,0,0.65)",
      palette: ["#fff7cc", "#ffd700", "#ff9933", "#ff5e00"], chimeHz: [523.25, 659.25, 783.99, 1046.5],
      cubeFg: "#9a3412", cubeEx1: "#ea580c", cubeEx2: "#431407", cubeGlow: "rgba(251,146,60,0.65)"
    },
    {
      keys: ["mahabharata", "vyasa"],
      displayName: "MAHABHARATA",
      badge: "KURUKSHETRA FIRESTORM • VYASA EPIC",
      subtitle: "50 Epic Lessons of Strategy & Truth",
      world: "firestorm", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.07em",
      bg: "#140307", grad: ["#ff1e42", "#ff9100", "#ffd54f"], extrude1: "#881337", extrude2: "#3b0712",
      accent1: "#ff2e4c", accent2: "#ffb703", accentHi: "#ffe6cc",
      glowCore: "rgba(255,195,77,0.72)", glowMid: "rgba(239,35,60,0.38)", shadow1: "rgba(255,68,68,0.92)", border: "rgba(255,183,3,0.65)",
      palette: ["#ffe6cc", "#ffd54f", "#ff6b35", "#ff1e42"], chimeHz: [440.0, 554.37, 659.25, 880.0],
      cubeFg: "#9f1239", cubeEx1: "#e11d48", cubeEx2: "#4c0519", cubeGlow: "rgba(244,63,94,0.62)"
    },
    {
      keys: ["bhagavad gita", "gita", "shrimad"],
      displayName: "BHAGAVAD GITA",
      badge: "COSMIC GALAXY • DIVYA YOGESHVARA",
      subtitle: "50 Timeless Lessons of Karma & Clarity",
      world: "galaxy", layout: "sn-layout-zen", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#03081a", grad: ["#00e5ff", "#7dd3fc", "#ffd700"], extrude1: "#1d4ed8", extrude2: "#0f172a",
      accent1: "#00d4ff", accent2: "#ffd700", accentHi: "#e0f7ff",
      glowCore: "rgba(186,244,255,0.75)", glowMid: "rgba(0,180,255,0.36)", shadow1: "rgba(0,212,255,0.92)", border: "rgba(56,189,248,0.66)",
      palette: ["#ffffff", "#00f0ff", "#38bdf8", "#ffd700"], chimeHz: [587.33, 739.99, 880.0, 1174.66],
      cubeFg: "#0f766e", cubeEx1: "#0284c7", cubeEx2: "#082f49", cubeGlow: "rgba(56,189,248,0.60)"
    },
    {
      keys: ["chaturveda", "vedas", "4 vedas", "rigveda"],
      displayName: "4 VEDAS",
      badge: "HIMALAYAN SNOWFALL • VEDIC SHRUTI",
      subtitle: "50 Sacred Hymns of Pure Knowledge",
      world: "snowfall", layout: "sn-layout-glass", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#071324", grad: ["#e0f2fe", "#fef08a", "#fbbf24"], extrude1: "#475569", extrude2: "#0f172a",
      accent1: "#bae6fd", accent2: "#fde047", accentHi: "#f8fafc",
      glowCore: "rgba(248,250,252,0.76)", glowMid: "rgba(125,211,252,0.36)", shadow1: "rgba(186,230,253,0.92)", border: "rgba(224,242,254,0.65)",
      palette: ["#ffffff", "#e0f2fe", "#bae6fd", "#fef08a"], chimeHz: [493.88, 622.25, 739.99, 987.77],
      cubeFg: "#854d0e", cubeEx1: "#d97706", cubeEx2: "#451a03", cubeGlow: "rgba(251,191,36,0.60)"
    },
    {
      keys: ["atomic habits", "atomic"],
      displayName: "ATOMIC HABITS",
      badge: "QUANTUM ORBITAL MATRIX • 1% DAILY",
      subtitle: "Tiny Changes, Remarkable Results • James Clear",
      world: "quantum", layout: "sn-layout-cyber", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.09em",
      bg: "#020b14", grad: ["#00f5d4", "#38bdf8", "#c084fc"], extrude1: "#0f766e", extrude2: "#042f2e",
      accent1: "#00f5d4", accent2: "#00bbf9", accentHi: "#ccfbf1",
      glowCore: "rgba(167,243,208,0.72)", glowMid: "rgba(0,187,249,0.36)", shadow1: "rgba(0,245,212,0.92)", border: "rgba(0,245,212,0.65)",
      palette: ["#ffffff", "#00f5d4", "#00bbf9", "#c084fc"], chimeHz: [523.25, 698.46, 880.0, 1046.5]
    },
    {
      keys: ["deep work"],
      displayName: "DEEP WORK",
      badge: "MIDNIGHT MONSOON RAIN • LASER FOCUS",
      subtitle: "Rules for Focused Success • Cal Newport",
      world: "rain", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.12em",
      bg: "#030a18", grad: ["#7dd3fc", "#38bdf8", "#818cf8"], extrude1: "#1e3a8a", extrude2: "#090f24",
      accent1: "#38bdf8", accent2: "#818cf8", accentHi: "#e0f2fe",
      glowCore: "rgba(224,242,254,0.72)", glowMid: "rgba(56,189,248,0.36)", shadow1: "rgba(56,189,248,0.92)", border: "rgba(125,211,252,0.65)",
      palette: ["#ffffff", "#bae6fd", "#38bdf8", "#818cf8"], chimeHz: [440.0, 587.33, 739.99, 880.0]
    },
    {
      keys: ["eat that frog", "frog"],
      displayName: "EAT THAT FROG!",
      badge: "TROPICAL THUNDERSTORM • ACTION BOLT",
      subtitle: "Beat Procrastination Instantly • Brian Tracy",
      world: "thunder", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.06em",
      bg: "#03120b", grad: ["#00ff87", "#a3e635", "#22c55e"], extrude1: "#065f46", extrude2: "#022c22",
      accent1: "#00ff87", accent2: "#bef264", accentHi: "#ecfccb",
      glowCore: "rgba(217,249,157,0.72)", glowMid: "rgba(16,185,129,0.36)", shadow1: "rgba(0,255,135,0.92)", border: "rgba(134,239,172,0.65)",
      palette: ["#ffffff", "#d9f99d", "#00ff87", "#10b981"], chimeHz: [554.37, 698.46, 830.61, 1108.73]
    },
    {
      keys: ["7 habits", "seven habits", "highly effective"],
      displayName: "THE 7 HABITS",
      badge: "ARCTIC AURORA & SNOWFALL • MASTERY",
      subtitle: "Highly Effective Leadership • Stephen Covey",
      world: "aurora", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#06081a", grad: ["#c084fc", "#fde047", "#38bdf8"], extrude1: "#581c87", extrude2: "#1e1b4b",
      accent1: "#c084fc", accent2: "#fbbf24", accentHi: "#fef3c7",
      glowCore: "rgba(254,243,199,0.72)", glowMid: "rgba(168,85,247,0.36)", shadow1: "rgba(192,132,252,0.92)", border: "rgba(251,191,36,0.64)",
      palette: ["#ffffff", "#fbbf24", "#c084fc", "#38bdf8"], chimeHz: [523.25, 659.25, 783.99, 1046.5]
    },
    {
      keys: ["subconscious mind", "subconscious"],
      displayName: "POWER OF SUBCONSCIOUS MIND",
      badge: "BIOLUMINESCENT OCEAN • DEEP MIND",
      subtitle: "Unlock Infinite Inner Power • Joseph Murphy",
      world: "ocean", layout: "sn-layout-zen", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#08041a", grad: ["#f472b6", "#c084fc", "#67e8f9"], extrude1: "#701a75", extrude2: "#2e1065",
      accent1: "#e879f9", accent2: "#67e8f9", accentHi: "#fae8ff",
      glowCore: "rgba(250,232,255,0.72)", glowMid: "rgba(217,70,239,0.36)", shadow1: "rgba(232,121,249,0.92)", border: "rgba(240,171,252,0.65)",
      palette: ["#ffffff", "#f5d0fe", "#e879f9", "#67e8f9"], chimeHz: [493.88, 659.25, 783.99, 987.77]
    },
    {
      keys: ["mindset"],
      displayName: "MINDSET",
      badge: "EMERALD FIREFLY FOREST • GROWTH",
      subtitle: "The New Psychology of Success • Carol Dweck",
      world: "fireflies", layout: "sn-layout-glass", font: 'system-ui, sans-serif', fontStyle: "normal", tracking: "0.14em",
      bg: "#031214", grad: ["#2dd4bf", "#a7f3d0", "#38bdf8"], extrude1: "#115e59", extrude2: "#042f2e",
      accent1: "#2dd4bf", accent2: "#a7f3d0", accentHi: "#ccfbf1",
      glowCore: "rgba(204,251,241,0.72)", glowMid: "rgba(20,184,166,0.36)", shadow1: "rgba(45,212,191,0.92)", border: "rgba(94,234,212,0.65)",
      palette: ["#ffffff", "#fef08a", "#2dd4bf", "#38bdf8"], chimeHz: [587.33, 739.99, 880.0, 1174.66]
    },
    {
      keys: ["wings of fire", "kalam"],
      displayName: "WINGS OF FIRE",
      badge: "DESERT LAUNCHPAD & AGNI SANDSTORM",
      subtitle: "Ignite Your Dreams • Dr. A.P.J. Abdul Kalam",
      world: "desert", layout: "sn-layout-slash", font: 'Impact, "Arial Black", sans-serif', fontStyle: "italic", tracking: "0.08em",
      bg: "#160902", grad: ["#ff5400", "#ffbe0b", "#fde68a"], extrude1: "#9a3412", extrude2: "#431407",
      accent1: "#ff6d00", accent2: "#ffbe0b", accentHi: "#fff3cc",
      glowCore: "rgba(255,230,128,0.74)", glowMid: "rgba(255,77,0,0.40)", shadow1: "rgba(255,94,0,0.94)", border: "rgba(255,190,11,0.65)",
      palette: ["#fff7cc", "#ffbe0b", "#fb923c", "#ff5400"], chimeHz: [440.0, 554.37, 659.25, 880.0]
    },
    {
      keys: ["ikigai"],
      displayName: "IKIGAI",
      badge: "SAKURA PETAL SNOWFALL • ZEN DAWN",
      subtitle: "Japanese Secret to Purposeful Life",
      world: "sakura", layout: "sn-layout-zen", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.16em",
      bg: "#17060d", grad: ["#fda4af", "#f472b6", "#fde68a"], extrude1: "#9f1239", extrude2: "#4c0519",
      accent1: "#fb7185", accent2: "#fde68a", accentHi: "#ffe4e6",
      glowCore: "rgba(255,228,230,0.74)", glowMid: "rgba(244,114,182,0.38)", shadow1: "rgba(251,113,133,0.92)", border: "rgba(253,164,175,0.65)",
      palette: ["#ffffff", "#ffe4e6", "#fda4af", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5]
    },
    {
      keys: ["psychology of money", "money psych", "money"],
      displayName: "THE PSYCHOLOGY OF MONEY",
      badge: "24K GOLD RAIN • WEALTH VAULT",
      subtitle: "Timeless Lessons on Wealth • Morgan Housel",
      world: "goldrain", layout: "sn-layout-plaque", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#05120c", grad: ["#fbbf24", "#fef08a", "#34d399"], extrude1: "#854d0e", extrude2: "#064e3b",
      accent1: "#fbbf24", accent2: "#10b981", accentHi: "#fef9c3",
      glowCore: "rgba(254,249,195,0.74)", glowMid: "rgba(234,179,8,0.38)", shadow1: "rgba(250,204,21,0.92)", border: "rgba(253,224,71,0.65)",
      palette: ["#ffffff", "#fef08a", "#fbbf24", "#34d399"], chimeHz: [587.33, 739.99, 880.0, 1174.66]
    },
    {
      keys: ["win friends", "influence people", "carnegie"],
      displayName: "HOW TO WIN FRIENDS",
      badge: "GOLDEN DESERT SUNSET • CHARISMA",
      subtitle: "Master Human Connection • Dale Carnegie",
      world: "desert", layout: "sn-layout-royal", font: 'Georgia, serif', fontStyle: "normal", tracking: "0.06em",
      bg: "#18080a", grad: ["#fb923c", "#fde047", "#f43f5e"], extrude1: "#9a3412", extrude2: "#4c0519",
      accent1: "#fb923c", accent2: "#f43f5e", accentHi: "#ffedd5",
      glowCore: "rgba(255,237,213,0.74)", glowMid: "rgba(251,146,60,0.38)", shadow1: "rgba(251,146,60,0.92)", border: "rgba(253,186,116,0.65)",
      palette: ["#ffffff", "#fef08a", "#fb923c", "#fb7185"], chimeHz: [523.25, 659.25, 783.99, 1046.5]
    },
    {
      keys: ["rich dad", "poor dad", "kiyosaki"],
      displayName: "RICH DAD POOR DAD",
      badge: "ROYAL PENTHOUSE RAIN • CASHFLOW",
      subtitle: "Financial Freedom Blueprint • Robert Kiyosaki",
      world: "rain", layout: "sn-layout-plaque", font: '"Trebuchet MS", system-ui, sans-serif', fontStyle: "normal", tracking: "0.08em",
      bg: "#0e051a", grad: ["#c084fc", "#facc15", "#fef08a"], extrude1: "#6b21a8", extrude2: "#2e1065",
      accent1: "#a855f7", accent2: "#eab308", accentHi: "#f3e8ff",
      glowCore: "rgba(254,240,138,0.74)", glowMid: "rgba(168,85,247,0.38)", shadow1: "rgba(168,85,247,0.92)", border: "rgba(234,179,8,0.65)",
      palette: ["#ffffff", "#fef08a", "#eab308", "#c084fc"], chimeHz: [493.88, 622.25, 739.99, 987.77]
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
      chimeHz: [523.25, 659.25, 783.99, 1046.5]
    };
  }

  /* ============================================================================
     PART C: SYSTEM 1 — PIXEL-EXACT 5-KEY-BENEFITS 1-SCREEN LAYOUT PARITY
     ============================================================================ */
  function applyFiveBenefitsParity() {
    var nodes = document.querySelectorAll("div, section, article");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.getAttribute("data-sn-ben-parity") === "1") continue;
      var txt = el.textContent || "";
      if (txt.indexOf("5 Key Benefits") === -1 || txt.indexOf("Is Book Ke 5 Bade Benefits") === -1) continue;
      if (el.querySelector && el.querySelector("[data-sn-ben-parity='1']")) continue;
      var rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (!rect || rect.width < 260 || rect.height < 300 || rect.width > window.innerWidth * 1.02) continue;
      if (el.children.length < 2) continue;

      var hasHeaderChild = false;
      for (var c = 0; c < el.children.length; c++) {
        if ((el.children[c].textContent || "").indexOf("5 Key Benefits") !== -1) {
          hasHeaderChild = true;
          break;
        }
      }
      if (!hasHeaderChild) continue;

      el.setAttribute("data-sn-ben-parity", "1");
      el.classList.add("sn-ben-parity-modal");

      for (var chIdx = 0; chIdx < el.children.length; chIdx++) {
        var ch = el.children[chIdx];
        var cht = ch.textContent || "";
        if (cht.indexOf("5 Key Benefits") !== -1 && cht.indexOf("Is Book Ke 5 Bade Benefits") === -1) {
          ch.classList.add("sn-ben-p-head");
        } else if (cht.indexOf("Is Book Ke 5 Bade Benefits") !== -1) {
          ch.classList.add("sn-ben-p-body");
        }
      }

      var allDivs = el.querySelectorAll("div");
      for (var d = 0; d < allDivs.length; d++) {
        var dv = allDivs[d];
        var dt = (dv.textContent || "").trim();
        if (dt.indexOf("PROGRESS:") !== -1 && dt.indexOf("Inspired by") !== -1 && dt.indexOf("Is Book Ke 5 Bade Benefits") === -1) {
          if (dv.children.length >= 3 && dv.children.length <= 6) {
            dv.classList.add("sn-ben-p-hero");
            for (var hc = 0; hc < dv.children.length; hc++) {
              var hnode = dv.children[hc];
              var htxt = (hnode.textContent || "").trim();
              if (/PROGRESS:/i.test(htxt)) hnode.classList.add("sn-ben-p-hero-kicker");
              else if (/Inspired by/i.test(htxt)) hnode.classList.add("sn-ben-p-hero-sub");
              else if (htxt.length > 42) hnode.classList.add("sn-ben-p-hero-quote");
              else if (htxt.length >= 3) hnode.classList.add("sn-ben-p-hero-title");
            }
          }
        }
        if (dt.indexOf("Is Book Ke 5 Bade Benefits") !== -1 && dt.indexOf("5 Key Benefits") === -1 && dv.querySelector("ol, ul") && dt.length < 1800) {
          dv.classList.add("sn-ben-p-card");
          var firstHeading = dv.children[0];
          if (firstHeading && (firstHeading.textContent || "").indexOf("Is Book Ke 5 Bade Benefits") !== -1) {
            firstHeading.classList.add("sn-ben-p-card-title");
          }
        }
        if (dt.indexOf("Disclaimer:") !== -1 && dt.length < 400 && dv.children.length <= 3) {
          dv.classList.add("sn-ben-p-disc");
        }
      }

      var lists = el.querySelectorAll("ol, ul");
      for (var li = 0; li < lists.length; li++) {
        lists[li].classList.add("sn-ben-p-list");
        var items = lists[li].querySelectorAll("li");
        for (var k = 0; k < items.length; k++) items[k].classList.add("sn-ben-p-item");
      }

      var btns = el.querySelectorAll("button, a");
      for (var bi = 0; bi < btns.length; bi++) {
        if (/Read\s+50|Buy\s+Original/i.test((btns[bi].textContent || "").trim())) {
          btns[bi].classList.add("sn-ben-p-cta");
        }
      }
    }
  }

  /* ============================================================================
     PART D: SYSTEM 2 — PRECISION INNERMOST-PANE 3D TITLE FOR HOMEPAGE RUBIK BOX
     Guarantees the teal-bordered center window behind the 4 swinging doors is
     NEVER blank — works both off-screen AND when scrolled into view!
     ============================================================================ */
  function getDomDepth(node) {
    var d = 0, p = node;
    while (p && p !== document.body) { d++; p = p.parentElement; }
    return d;
  }

  function isRotatedDoorEl(el) {
    if (!el || !window.getComputedStyle) return false;
    var cs = window.getComputedStyle(el);
    var tr = String(cs.transform || "none");
    if (tr.indexOf("matrix3d") !== -1) return true;
    var txt = String(el.textContent || "").trim();
    if (/^(shri\s+krishna|arjuna|sanjay|ved\s+vyas|ram|sita|lakshman|hanuman|valmiki|bharata|yudhishthira|bhima|karna|draupadi|rigveda|yajurveda|samaveda|atharvaveda)$/i.test(txt)) {
      return true;
    }
    return false;
  }

  function syncRubikHomepageBlankWindow3D() {
    var btns = document.querySelectorAll("button, a");
    var openBtn = null;
    for (var i = 0; i < btns.length; i++) {
      var bt = String(btns[i].textContent || "").replace(/\s+/g, " ").trim();
      if (/open\s+.+\(\s*\d+\s*lessons?\s*\)/i.test(bt)) {
        openBtn = btns[i];
        break;
      }
    }
    if (!openBtn) return;

    var rawBook = cleanBookDisplayTitle(openBtn.textContent || "");
    if (!rawBook) return;
    var theme = resolveBookTheme(rawBook, rawBook);

    // Find the MIND AND KNOWLEDGE BOOSTER card container
    var cardRoot = openBtn.parentElement;
    for (var d = 0; d < 7 && cardRoot && cardRoot !== document.body; d++) {
      if ((cardRoot.textContent || "").toUpperCase().indexOf("MIND AND KNOWLEDGE BOOSTER") !== -1) break;
      cardRoot = cardRoot.parentElement;
    }
    if (!cardRoot || cardRoot === document.body) return;

    var cardRect = cardRoot.getBoundingClientRect();
    var openRect = openBtn.getBoundingClientRect();
    if (!cardRect.width || !openRect.height) return;

    var cardCenterX = cardRect.left + cardRect.width * 0.5;
    var stageTopY = cardRect.top + 48;
    var stageCenterY = (stageTopY + openRect.top) * 0.5;

    // 1. Check via elementsFromPoint if visible on screen (hits the EXACT topmost blank pane!)
    var hostBox = null;
    if (stageCenterY > 10 && stageCenterY < window.innerHeight - 10 && typeof document.elementsFromPoint === "function") {
      var stack = document.elementsFromPoint(cardCenterX, stageCenterY);
      for (var s = 0; s < stack.length; s++) {
        var hit = stack[s];
        if (!hit || !cardRoot.contains(hit) || hit === cardRoot || hit.contains(openBtn) || openBtn.contains(hit)) continue;
        if (hit.classList && (hit.classList.contains("sn-rubik-center-3d") || hit.closest(".sn-rubik-center-3d"))) {
          hostBox = hit.closest(".sn-rubik-center-3d").parentElement;
          break;
        }
        if (isRotatedDoorEl(hit)) continue;
        var hr = hit.getBoundingClientRect();
        if (hr.width >= 110 && hr.height >= 110 && hr.width <= cardRect.width * 0.92 && hr.height <= 310) {
          var hcx = hr.left + hr.width * 0.5;
          if (Math.abs(hcx - cardCenterX) <= 40) {
            hostBox = hit;
            break;
          }
        }
      }
    }

    // 2. Fallback off-screen geometric + innermost DOM-depth detector (works before user scrolls down!)
    if (!hostBox) {
      var allDivs = cardRoot.querySelectorAll("div");
      var best = null, bestScore = -999;
      for (var j = 0; j < allDivs.length; j++) {
        var cand = allDivs[j];
        if (cand === cardRoot || cand.contains(openBtn) || openBtn.contains(cand)) continue;
        if (cand.classList.contains("sn-rubik-center-3d") || isRotatedDoorEl(cand)) continue;
        var cr = cand.getBoundingClientRect();
        if (cr.width < 115 || cr.height < 110 || cr.width > cardRect.width * 0.92 || cr.height > 310) continue;
        if (cr.bottom > openRect.top + 28) continue;
        var ccx = cr.left + cr.width * 0.5;
        if (Math.abs(ccx - cardCenterX) > 42) continue;

        var cs = window.getComputedStyle(cand);
        var hasBorder = (parseFloat(cs.borderTopWidth) >= 1.2 || parseFloat(cs.borderLeftWidth) >= 1.2);
        var hasBg = (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent");
        var txtLen = String(cand.textContent || "").trim().length;
        var depth = getDomDepth(cand);
        // Prefer innermost centered box that has border/bg and minimal/zero text!
        var score = (hasBorder ? 60 : 0) + (hasBg ? 30 : 0) + (txtLen < 8 ? 50 : (txtLen < 40 ? 15 : 0)) + depth * 6 - Math.abs(cr.width - cr.height) * 0.2;
        if (score > bestScore) {
          bestScore = score;
          best = cand;
        }
      }
      hostBox = best;
    }

    if (!hostBox) return;

    // Remove any stale duplicate outside hostBox
    var prevStages = cardRoot.querySelectorAll(".sn-rubik-center-3d");
    var existingStage = null;
    for (var ps = 0; ps < prevStages.length; ps++) {
      if (prevStages[ps].parentElement === hostBox) existingStage = prevStages[ps];
      else prevStages[ps].remove();
    }

    if (window.getComputedStyle(hostBox).position === "static") {
      hostBox.style.position = "relative";
    }

    // Check if hostBox directly contains the 4 swinging door elements
    var hasDoorChildren = false;
    for (var dc = 0; dc < hostBox.children.length; dc++) {
      if (isRotatedDoorEl(hostBox.children[dc])) { hasDoorChildren = true; break; }
    }

    if (!existingStage) {
      existingStage = document.createElement("div");
      existingStage.className = "sn-rubik-center-3d";
      existingStage.innerHTML = ''
        + '<span class="sn-rubik-c3d-pill"></span>'
        + '<div class="sn-rubik-c3d-title"></div>'
        + '<span class="sn-rubik-c3d-sub">50 SACRED LESSONS</span>';
      if (hasDoorChildren) {
        existingStage.style.zIndex = "1";
        hostBox.insertBefore(existingStage, hostBox.firstChild);
      } else {
        existingStage.style.zIndex = "8";
        hostBox.appendChild(existingStage);
      }
    }

    if (existingStage.getAttribute("data-sn-book") !== theme.displayName) {
      existingStage.setAttribute("data-sn-book", theme.displayName);
      existingStage.style.setProperty("--rc-fg", theme.cubeFg || theme.extrude1);
      existingStage.style.setProperty("--rc-ex1", theme.cubeEx1 || theme.accent1);
      existingStage.style.setProperty("--rc-ex2", theme.cubeEx2 || theme.extrude2);
      existingStage.style.setProperty("--rc-glow", theme.cubeGlow || theme.shadow1);
      existingStage.style.setProperty("--rc-pill-fg", theme.cubeFg || theme.extrude1);
      existingStage.style.setProperty("--rc-pill-bd", theme.border);
      existingStage.style.setProperty("--rc-bg-mid", theme.glowMid);

      existingStage.querySelector(".sn-rubik-c3d-pill").textContent = theme.world.toUpperCase() + " • 3D EDITION";
      existingStage.querySelector(".sn-rubik-c3d-title").textContent = theme.displayName;
    }
  }

  /* ============================================================================
     PART E: SYSTEM 3 — ZERO-LAG 60FPS MULTI-WORLD 4-WINDOW 3D CINEMA ENGINE
     ============================================================================ */
  var AUDIO_CTX = null;
  function playCinematicAudio(chimeFreqs) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!AUDIO_CTX) AUDIO_CTX = new AC();
      if (AUDIO_CTX.state === "suspended") AUDIO_CTX.resume();
      var now = AUDIO_CTX.currentTime;

      var winTimes = [0.05, 0.16, 0.27, 0.38];
      for (var w = 0; w < winTimes.length; w++) {
        var tosc = AUDIO_CTX.createOscillator(), tgn = AUDIO_CTX.createGain(), wt = now + winTimes[w];
        tosc.type = "triangle";
        tosc.frequency.setValueAtTime(190 + w * 75, wt);
        tosc.frequency.exponentialRampToValueAtTime(520 + w * 105, wt + 0.09);
        tgn.gain.setValueAtTime(0.001, wt);
        tgn.gain.linearRampToValueAtTime(0.05, wt + 0.02);
        tgn.gain.exponentialRampToValueAtTime(0.001, wt + 0.11);
        tosc.connect(tgn); tgn.connect(AUDIO_CTX.destination);
        tosc.start(wt); tosc.stop(wt + 0.12);
      }

      var subOsc = AUDIO_CTX.createOscillator(), subGain = AUDIO_CTX.createGain();
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(48, now + 0.45);
      subOsc.frequency.exponentialRampToValueAtTime(145, now + 3.40);
      subGain.gain.setValueAtTime(0.001, now + 0.45);
      subGain.gain.exponentialRampToValueAtTime(0.08, now + 3.30);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 3.80);
      subOsc.connect(subGain); subGain.connect(AUDIO_CTX.destination);
      subOsc.start(now + 0.45); subOsc.stop(now + 3.85);

      var freqs = Array.isArray(chimeFreqs) && chimeFreqs.length ? chimeFreqs : [523.25, 659.25, 783.99, 1046.5];
      for (var i = 0; i < freqs.length; i++) {
        var o = AUDIO_CTX.createOscillator(), g = AUDIO_CTX.createGain(), t0 = now + 3.55 + i * 0.05;
        o.type = "sine"; o.frequency.setValueAtTime(freqs[i], t0);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.04 / (1 + i * 0.2), t0 + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.55);
        o.connect(g); g.connect(AUDIO_CTX.destination);
        o.start(t0); o.stop(t0 + 1.60);
      }
    } catch (_e) {}
  }

  function safeVibrate(pat) {
    try { if (navigator && typeof navigator.vibrate === "function") navigator.vibrate(pat); } catch (_e) {}
  }

  var PORTAL_EL = null, CANVAS_EL = null, CTX = null;
  var CORE_GLOW_EL = null, SHOCK_EL = null, FLIGHT_EL = null;
  var BADGE_EL = null, TITLE_EL = null, SHINE_EL = null, FLARE_EL = null, SUB_EL = null;
  var WIN_TL = null, WIN_TR = null, WIN_BR = null, WIN_BL = null, WIN_LBLS = [];
  var IS_PLAYING = false;

  function ensurePortalDom() {
    if (PORTAL_EL) return PORTAL_EL;
    injectStylesOnce();
    var root = document.createElement("div");
    root.id = "snMkbPortalRoot";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = ''
      + '<canvas id="snMkbPortalCanvas"></canvas>'
      + '<div class="sn-mkb-core-glow"></div>'
      + '<div class="sn-mkb-shockwave"></div>'
      + '<div class="sn-mkb-stage">'
      +   '<div class="sn-mkb-title-flight">'
      +     '<div class="sn-mkb-world-badge"></div>'
      +     '<div class="sn-mkb-3d-wrap">'
      +       '<h1 class="sn-mkb-book-title"></h1>'
      +       '<div class="sn-mkb-book-shine"></div>'
      +       '<div class="sn-mkb-flare-bar"></div>'
      +     '</div>'
      +     '<div class="sn-mkb-book-sub"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="sn-mkb-windows">'
      +   '<div class="sn-mkb-win sn-mkb-win-tl"><span class="sn-mkb-win-lbl"></span></div>'
      +   '<div class="sn-mkb-win sn-mkb-win-tr"><span class="sn-mkb-win-lbl"></span></div>'
      +   '<div class="sn-mkb-win sn-mkb-win-bl"><span class="sn-mkb-win-lbl"></span></div>'
      +   '<div class="sn-mkb-win sn-mkb-win-br"><span class="sn-mkb-win-lbl"></span></div>'
      + '</div>';
    document.body.appendChild(root);

    PORTAL_EL = root;
    CANVAS_EL = root.querySelector("#snMkbPortalCanvas");
    CTX = CANVAS_EL.getContext("2d", { alpha: false });
    CORE_GLOW_EL = root.querySelector(".sn-mkb-core-glow");
    SHOCK_EL = root.querySelector(".sn-mkb-shockwave");
    FLIGHT_EL = root.querySelector(".sn-mkb-title-flight");
    BADGE_EL = root.querySelector(".sn-mkb-world-badge");
    TITLE_EL = root.querySelector(".sn-mkb-book-title");
    SHINE_EL = root.querySelector(".sn-mkb-book-shine");
    FLARE_EL = root.querySelector(".sn-mkb-flare-bar");
    SUB_EL = root.querySelector(".sn-mkb-book-sub");
    WIN_TL = root.querySelector(".sn-mkb-win-tl");
    WIN_TR = root.querySelector(".sn-mkb-win-tr");
    WIN_BR = root.querySelector(".sn-mkb-win-br");
    WIN_BL = root.querySelector(".sn-mkb-win-bl");
    WIN_LBLS = Array.prototype.slice.call(root.querySelectorAll(".sn-mkb-win-lbl"));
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
    FLIGHT_EL.className = "sn-mkb-title-flight " + (theme.layout || "sn-layout-glass");
  }

  function createSmoothWorld(world, W, H, theme) {
    var cx = W * 0.5, cy = H * 0.5, maxR = Math.hypot(cx, cy);
    var items = [], warp = [], i;

    for (i = 0; i < 48; i++) {
      warp.push({ a: Math.random() * Math.PI * 2, z: 0.05 + Math.random() * 0.95, sp: 0.55 + Math.random() * 0.95, w: 1 + Math.random() * 1.6, c: theme.palette[i % theme.palette.length] });
    }

    var count = (world === "rain" || world === "thunder" || world === "desert") ? 88 : 72;
    for (i = 0; i < count; i++) {
      items.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.4 + Math.random() * 3.8,
        len: 16 + Math.random() * 34,
        vx: (world === "desert") ? (320 + Math.random() * 440) : ((world === "rain" || world === "thunder") ? (-95 - Math.random() * 80) : ((Math.random() - 0.5) * 65)),
        vy: (world === "rain" || world === "thunder") ? (520 + Math.random() * 520) : ((world === "firestorm" || world === "ocean") ? -(75 + Math.random() * 175) : (38 + Math.random() * 98)),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 3.2,
        ph: Math.random() * Math.PI * 2,
        a: 0.45 + Math.random() * 0.55,
        c: theme.palette[i % theme.palette.length]
      });
    }

    var boltPts = null, boltAlpha = 0;
    function triggerBolt() {
      var bx = W * (0.18 + Math.random() * 0.64), y = 0;
      boltPts = [[bx, 0]];
      while (y < H * 0.78) {
        bx += (Math.random() - 0.5) * 76;
        y += 34 + Math.random() * 44;
        boltPts.push([bx, y]);
      }
      boltAlpha = 0.95;
    }

    return {
      draw: function (ctx, dt, sec, warpMult, isHold) {
        ctx.fillStyle = theme.bg;
        ctx.globalAlpha = isHold ? 0.52 : 0.34;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;

        var wScale = isHold ? 0.22 : 0.85;
        for (var wi = 0; wi < warp.length; wi++) {
          var wl = warp[wi], pz = wl.z;
          wl.z -= dt * wl.sp * 0.44 * warpMult;
          if (wl.z <= 0.02) { wl.z = 0.96 + Math.random() * 0.04; wl.a = Math.random() * Math.PI * 2; pz = wl.z; }
          var d1 = (1 - pz) * (1 - pz) * maxR * 1.1;
          var d2 = (1 - wl.z) * (1 - wl.z) * maxR * 1.24;
          if (d2 <= d1 + 1) continue;
          ctx.strokeStyle = wl.c;
          ctx.globalAlpha = (1 - wl.z) * wScale;
          ctx.lineWidth = wl.w;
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
            for (var ax = 0; ax <= W; ax += 56) {
              ctx.lineTo(ax, by + Math.sin(ax * 0.009 + sec * (2 + b * 0.6) + b) * 38);
            }
            ctx.strokeStyle = theme.palette[(b + 1) % theme.palette.length];
            ctx.globalAlpha = 0.18; ctx.lineWidth = 30; ctx.stroke();
          }
        } else if (world === "quantum" || world === "galaxy") {
          for (var qk = 0; qk < 3; qk++) {
            ctx.save();
            ctx.translate(cx, cy);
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
            p.x += (p.vx + Math.sin(sec * 2.4 + p.ph) * 34) * dt;
            p.y += p.vy * dt;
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

    var winWords = ["UNLOCKING", theme.world.toUpperCase(), "3D EDITION", theme.displayName.slice(0, 16)];
    for (var wl = 0; wl < WIN_LBLS.length; wl++) WIN_LBLS[wl].textContent = winWords[wl] || "";

    WIN_TL.classList.remove("sn-w-open");
    WIN_TR.classList.remove("sn-w-open");
    WIN_BR.classList.remove("sn-w-open");
    WIN_BL.classList.remove("sn-w-open");
    root.classList.add("sn-active");

    // ZERO BLANK SCREEN: 3D Title is ALREADY visible & glowing behind Window 1 at 0ms!
    FLIGHT_EL.style.opacity = "1";
    FLIGHT_EL.style.transform = "translate3d(0,0,-1200px) rotateX(16deg) scale(0.32)";
    CORE_GLOW_EL.style.opacity = "0.52";
    SHOCK_EL.style.opacity = "0";
    FLARE_EL.style.opacity = "0";

    var W = window.innerWidth;
    var H = window.innerHeight;
    CANVAS_EL.width = W;
    CANVAS_EL.height = H;
    CTX.setTransform(1, 0, 0, 1, 0, 0);

    var worldEngine = createSmoothWorld(theme.world, W, H, theme);
    var lockFired = false;

    playCinematicAudio(theme.chimeHz);
    safeVibrate([12]);

    // Sequential 1 -> 2 -> 3 -> 4 Window Opening
    setTimeout(function () { WIN_TL.classList.add("sn-w-open"); }, 50);
    setTimeout(function () { WIN_TR.classList.add("sn-w-open"); }, 165);
    setTimeout(function () { WIN_BR.classList.add("sn-w-open"); }, 280);
    setTimeout(function () { WIN_BL.classList.add("sn-w-open"); }, 395);

    // Format the already-opened 5-Benefits modal underneath while the portal plays!
    setTimeout(applyFiveBenefitsParity, 160);
    setTimeout(applyFiveBenefitsParity, 550);

    var WINDOW_SEQ_MS = 560;
    var FLIGHT_MS = 3000;     // EXACT 3.00s high-speed deep-tunnel emergence (small -> big)
    var HOLD_MS = 2000;       // EXACT 2.00s crystal-clear 3D hero hold on screen!
    var TOTAL_MS = WINDOW_SEQ_MS + FLIGHT_MS + HOLD_MS;

    var startTs = performance.now();
    var lastTs = startTs;

    function tick(now) {
      var dt = Math.min(0.05, Math.max(0.005, (now - lastTs) / 1000));
      lastTs = now;
      var elapsed = now - startTs;
      var sec = elapsed / 1000;

      var isWin = elapsed < WINDOW_SEQ_MS;
      var isHold = elapsed >= (WINDOW_SEQ_MS + FLIGHT_MS);
      var u = Math.min(1, Math.max(0, elapsed - WINDOW_SEQ_MS) / FLIGHT_MS);
      var warpMult = isHold ? 0.55 : (isWin ? 1.5 : (1.8 + u * u * 5.6));

      worldEngine.draw(CTX, dt, sec, warpMult, isHold);

      if (isWin) {
        var wp = elapsed / WINDOW_SEQ_MS;
        FLIGHT_EL.style.transform = "translate3d(0,0," + (-1200 + wp * 140).toFixed(0) + "px) rotateX(" + (16 - wp * 2).toFixed(1) + "deg) scale(" + (0.32 + wp * 0.04).toFixed(3) + ")";
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.36 + wp * 0.14).toFixed(3) + ")";
      } else if (!isHold) {
        var expC = (Math.exp(3.85 * u) - 1) / (Math.exp(3.85) - 1);
        var sc = 0.36 + expC * 0.68;
        var z = -1060 * (1 - expC);
        var tx = (1 - expC) * 14;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0," + z.toFixed(0) + "px) rotateX(" + tx.toFixed(1) + "deg) scale(" + sc.toFixed(3) + ")";
        CORE_GLOW_EL.style.opacity = (0.52 + expC * 0.40).toFixed(2);
        CORE_GLOW_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.50 + expC * 0.66).toFixed(3) + ")";
        SHINE_EL.style.backgroundPosition = (140 - u * 130).toFixed(0) + "% 0";
      } else {
        var h = Math.min(1, (elapsed - WINDOW_SEQ_MS - FLIGHT_MS) / HOLD_MS);
        if (!lockFired) {
          lockFired = true;
          safeVibrate([18, 24, 22]);
        }
        var settle = 1.0 + Math.exp(-h * 11.0) * Math.cos(h * Math.PI * 2.5) * 0.045;
        var rotY = Math.sin(h * Math.PI * 2.0) * 7.5;
        var rotX = Math.sin(h * Math.PI) * 2.8;
        FLIGHT_EL.style.opacity = "1";
        FLIGHT_EL.style.transform = "translate3d(0,0,0) rotateY(" + rotY.toFixed(2) + "deg) rotateX(" + rotX.toFixed(2) + "deg) scale(" + settle.toFixed(3) + ")";

        var swOp = Math.max(0, 1 - h * 2.4);
        SHOCK_EL.style.opacity = swOp.toFixed(2);
        SHOCK_EL.style.transform = "translate3d(-50%,-50%,0) scale(" + (0.28 + h * 6.5).toFixed(2) + ")";

        var flOp = h < 0.18 ? (h / 0.18) : (h < 0.42 ? (1 - (h - 0.18) / 0.24) : 0);
        FLARE_EL.style.opacity = (flOp * 0.90).toFixed(2);
        FLARE_EL.style.transform = "translate3d(-50%,-50%,0) scaleX(" + (0.25 + Math.min(1, h * 2.5) * 0.85).toFixed(2) + ")";

        var sweepPos = (h < 0.5) ? (140 - (h * 2) * 180) : (140 - ((h - 0.5) * 2) * 180);
        SHINE_EL.style.backgroundPosition = sweepPos.toFixed(0) + "% 0";
      }

      if (elapsed < TOTAL_MS) {
        requestAnimationFrame(tick);
      } else {
        // INSTANT REVEAL: The exact book clicked at t=0ms is ALREADY open & formatted right underneath!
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
     PART F: ZERO-RACE-CONDITION CLICK LISTENER (100% EXACT BOOK EVERY SINGLE TIME!)
     Unlike v4.0 (which blocked the click and replayed `.click()` 5.5s later AFTER the
     homepage Rubik's Cube had rotated to a different book!), v4.1 mounts the full-screen
     opaque portal synchronously at t=0ms and LETS THE EXACT REAL CLICK RUN IMMEDIATELY
     underneath! Result: 0% chance of opening the wrong book, and 0ms instant reveal!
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
      var tag = cur.tagName;
      var cls = String(cur.className || "");
      var cid = String(cur.id || "");
      var onclickStr = String(cur.getAttribute ? (cur.getAttribute("onclick") || "") : "");
      var dataBook = String((cur.getAttribute && (cur.getAttribute("data-book") || cur.getAttribute("data-book-id") || cur.getAttribute("data-book-name") || cur.getAttribute("data-grantha"))) || "").trim();

      var clickable = (
        tag === "BUTTON" || tag === "A" || !!onclickStr || !!dataBook ||
        (cur.getAttribute && cur.getAttribute("role") === "button") ||
        /(rubik|cube-face|cube-tile|book-card|book-tile|book-item|mkb-card|grantha-card|ten-?book)/i.test(cls + " " + cid)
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
      }
      cur = cur.parentElement;
    }
    return null;
  }

  document.addEventListener("click", function (ev) {
    if (IS_PLAYING) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      return;
    }
    var target = ev.target;
    if (!target || (PORTAL_EL && PORTAL_EL.contains(target))) return;

    var info = extractTrigger(target);
    if (!info || !info.el) {
      setTimeout(applyFiveBenefitsParity, 120);
      setTimeout(syncRubikHomepageBlankWindow3D, 150);
      return;
    }

    var el = info.el;
    var isRealExternalLink = (el.tagName === "A" && el.getAttribute("href") && !/^(#|javascript:)/i.test(el.getAttribute("href").trim()));

    if (isRealExternalLink) {
      // Only delay navigation for real page-leaving <a> URLs
      var destHref = el.href;
      var destTarget = el.target;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      playMkbRubikPortal(info.title, info.hint, function () {
        if (destTarget === "_blank") window.open(destHref, "_blank");
        else window.location.href = destHref;
      });
    } else {
      // IN-PAGE MODAL / RUBIK CUBE / 10 BOOKS BUTTON:
      // Show opaque z-index 2147483000 portal SYNCHRONOUSLY right now, and DO NOT cancel the native click!
      // The exact clicked book opens instantaneously behind our portal -> ZERO wrong-book bug!
      playMkbRubikPortal(info.title, info.hint, null);
    }
  }, true);

  /* ============================================================================
     PART G: BOOT, SCROLL SYNC & LIGHTWEIGHT HEARTBEAT (ZERO CPU LAG)
     ============================================================================ */
  function bootSystems() {
    injectStylesOnce();
    syncRubikHomepageBlankWindow3D();
    applyFiveBenefitsParity();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSystems);
  } else {
    bootSystems();
  }
  setTimeout(bootSystems, 500);
  setTimeout(bootSystems, 1600);

  // Keep Rubik homepage 3D center title synced whenever cube auto-rotates or user scrolls it into view
  var scrollT = null;
  window.addEventListener("scroll", function () {
    if (IS_PLAYING || scrollT) return;
    scrollT = setTimeout(function () {
      scrollT = null;
      syncRubikHomepageBlankWindow3D();
    }, 280);
  }, { passive: true });

  setInterval(function () {
    if (!IS_PLAYING) syncRubikHomepageBlankWindow3D();
  }, 650);

  if (typeof MutationObserver !== "undefined") {
    var obsTimer = null;
    var obs = new MutationObserver(function () {
      if (IS_PLAYING || obsTimer) return;
      obsTimer = setTimeout(function () {
        obsTimer = null;
        syncRubikHomepageBlankWindow3D();
        applyFiveBenefitsParity();
      }, 220);
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
})();
