#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# ==================== GEMINI_AUTO_HUB.PY (v1.0 — CENTRAL ZERO-404 LIVE MODEL AUTO-DISCOVERY & EXPORT HUB) ====================
"""
SARKARI NAUKAR BANEGA — Central Gemini Auto-Model Discovery Hub
---------------------------------------------------------------
Single source of truth for active Gemini models across ALL repo workflows & bots:
  1. Queries Google's live `/v1beta/models` endpoint with `GEMINI_API_KEY`
     (supports BOTH `AQ.` and `AIza` keys via `x-goog-api-key` header + `?key=` fallback).
  2. Ranks active text/JSON Flash models automatically (newest active Flash first).
  3. Performs a fast 1-token live health probe on top candidates so retired (HTTP 404)
     models are skipped BEFORE `the_hindu_bot.py` or `multi_agent_scraper.py` ever run.
  4. Exports `GEMINI_MODEL` & `GEMINI_MODEL_CHAIN` directly into GitHub Actions `$GITHUB_ENV`
     when called with `--export-env`, so existing bots automatically use the live model
     with ZERO edits to their code!
  5. Safe fail-open design: never crashes any workflow; falls back to `gemini-flash-latest`.
"""

import json
import os
import re
import socket
import sys
import urllib.error
from urllib.parse import quote
import urllib.request

socket.setdefaulttimeout(10)

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
MANUAL_OVERRIDE = os.environ.get("GEMINI_MODEL", "").strip()

DEFAULT_FALLBACK_CHAIN = [
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
    "gemini-2.5-flash-lite",
]

SKIP_MODEL_RX = re.compile(
    r"(embedding|aqa|imagen|veo|tts|audio|live|robotics|computer-use|vision|"
    r"gemma|learnlm|deep-research|nano|banana|bison|gecko|1\.0|1\.5)",
    re.IGNORECASE,
)


def _fetch_live_model_list(api_key, timeout=10):
    routes = [
        (
            "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
            {"x-goog-api-key": api_key},
        ),
        (
            f"https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key={quote(api_key)}",
            {},
        ),
    ]
    for url, hdrs in routes:
        try:
            req = urllib.request.Request(url, headers=hdrs, method="GET")
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read(650000).decode("utf-8", errors="ignore"))
            if isinstance(data, dict) and isinstance(data.get("models"), list):
                return data["models"]
        except Exception:
            continue
    return []


def _rank_candidates(raw_models, override_model=""):
    scored = []
    for item in (raw_models or []):
        if not isinstance(item, dict):
            continue
        methods = item.get("supportedGenerationMethods") or []
        if "generateContent" not in methods:
            continue
        full_name = str(item.get("name") or "").strip()
        short_name = full_name.split("/")[-1] if "/" in full_name else full_name
        if not short_name.lower().startswith("gemini"):
            continue
        if SKIP_MODEL_RX.search(short_name):
            continue

        low = short_name.lower()
        ver_m = re.search(r"gemini-(\d+)(?:\.(\d+))?", low)
        ver_num = (int(ver_m.group(1)) * 10 + int(ver_m.group(2) or 0)) if ver_m else 0

        if low == "gemini-flash-latest":
            tier = 100
        elif "flash" in low and "lite" not in low and "preview" not in low and "exp" not in low and "thinking" not in low:
            tier = 90
        elif low == "gemini-flash-lite-latest":
            tier = 85
        elif "flash-lite" in low and "preview" not in low and "exp" not in low:
            tier = 80
        elif "flash" in low and "lite" not in low:
            tier = 70
        elif "flash-lite" in low:
            tier = 65
        elif "pro" in low and "preview" not in low and "exp" not in low:
            tier = 50
        else:
            tier = 40

        scored.append((tier, ver_num, short_name))

    scored.sort(key=lambda x: (x[0], x[1], x[2]), reverse=True)

    chain = []
    if override_model:
        chain.append(override_model)
    for _t, _v, mname in scored:
        if mname not in chain:
            chain.append(mname)
        if len(chain) >= 6:
            break
    for fb in DEFAULT_FALLBACK_CHAIN:
        if fb not in chain:
            chain.append(fb)
    return chain


def _probe_model_live(model_name, api_key, timeout=8):
    """Fast 1-token live check to guarantee the selected model is NOT retired (HTTP 404)."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model_name)}:generateContent"
    payload = json.dumps({
        "contents": [{"parts": [{"text": "OK"}]}],
        "generationConfig": {"maxOutputTokens": 4, "temperature": 0.0},
    }).encode("utf-8")

    routes = [
        (url, {"Content-Type": "application/json", "x-goog-api-key": api_key}),
        (f"{url}?key={quote(api_key)}", {"Content-Type": "application/json"}),
    ]
    for ep, hdrs in routes:
        req = urllib.request.Request(ep, data=payload, headers=hdrs, method="POST")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                if 200 <= resp.status < 300:
                    return "ok"
        except urllib.error.HTTPError as he:
            if he.code == 404:
                return "retired_404"
            if he.code == 429:
                # 429 means model EXISTS & is active, just temporarily rate-limited
                return "rate_limited_429"
            if he.code in (401, 403):
                continue
            return f"http_{he.code}"
        except Exception:
            return "network_error"
    return "auth_error"


def discover_active_gemini_models(api_key=None, probe=True):
    """Returns (primary_model, ranked_active_chain) ready for immediate use."""
    key = (api_key if api_key is not None else GEMINI_API_KEY).strip()
    if not key:
        return DEFAULT_FALLBACK_CHAIN[0], list(DEFAULT_FALLBACK_CHAIN)

    raw_models = _fetch_live_model_list(key, timeout=10)
    ranked = _rank_candidates(raw_models, override_model=MANUAL_OVERRIDE)

    if not probe:
        return ranked[0], ranked

    verified = []
    rate_limited = []
    for mname in ranked[:5]:
        status = _probe_model_live(mname, key, timeout=8)
        if status == "ok":
            verified.append(mname)
            break  # Stop immediately on first confirmed HTTP 200 model for maximum speed!
        elif status == "rate_limited_429":
            rate_limited.append(mname)
        elif status == "retired_404":
            print(f"[Gemini Hub] Skipping retired model (404): {mname}", file=sys.stderr, flush=True)
            continue

    final_chain = []
    for m in verified + rate_limited + [x for x in ranked if x not in verified and x not in rate_limited]:
        if m not in final_chain:
            final_chain.append(m)

    primary = final_chain[0] if final_chain else DEFAULT_FALLBACK_CHAIN[0]
    return primary, final_chain[:6]


def main():
    export_env = "--export-env" in sys.argv
    no_probe = "--no-probe" in sys.argv

    try:
        primary, chain = discover_active_gemini_models(probe=not no_probe)
    except Exception as exc:
        print(f"[Gemini Hub] Safe fallback triggered: {exc}", file=sys.stderr, flush=True)
        primary, chain = DEFAULT_FALLBACK_CHAIN[0], list(DEFAULT_FALLBACK_CHAIN)

    chain_csv = ",".join(chain)
    if export_env:
        # Print pure KEY=VALUE lines to stdout for `>> "$GITHUB_ENV"`
        print(f"GEMINI_MODEL={primary}", flush=True)
        print(f"GEMINI_MODEL_CHAIN={chain_csv}", flush=True)
        print(f"[Gemini Hub] Live Active Model Exported -> GEMINI_MODEL={primary} | Chain={chain}", file=sys.stderr, flush=True)
    else:
        print(f"[Gemini Hub] Primary={primary} | Active Chain={chain}", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
# ==================== END OF GEMINI_AUTO_HUB.PY ====================
