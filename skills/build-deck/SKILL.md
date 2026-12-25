---
name: build-deck
description: Generates a clean, submission-ready 7-10 slide a16z speedrun Pitch Deck PDF from ingested repo/website data and approved application answers. Auto-captures live product screenshots when Playwright is available, renders SVG traction charts, includes the mandatory Team slide, and stores the PDF path for /fill.
version: 1.0.0
---

# Build Pitch Deck — Submission-Ready PDF

The a16z speedrun text fields are tightly capped (100–1000 chars). The Pitch Deck PDF carries everything the text boxes cannot: product visuals, traction charts, competitive structure, bottom-up market math, and deep team proof.

---

## Step 1 — Load canonical state & check gaps

Read `./.apply-a16z/state.json`. If missing, tell the founder to run `/apply` (or `ingest-context`) first.

Check the four deck-only slots that are not in the written form fields:
1. `deck.whyNow` — specific technical, cost, or regulatory shift in the last 12–24 months
2. `deck.competitors` — 2–3 named alternatives with `{ name, approach, whyTheyFail }` (never Harvey Ball feature-checkbox grids)
3. `deck.market` — bottom-up beachhead math (`buyerSegment`, `buyerCount`, `acv`, `bottomUpTotal`, `expansionPath`)
4. `traction.timeline` — optional dated metric series `[{ label, value }]` for the SVG traction chart

If any of these are missing, draft tight proposals from ingested repo/website context and ask the founder to confirm or correct them in ONE turn. Never fabricate numbers.

---

## Step 2 — Auto-capture product screenshot (optional, if Playwright MCP available)

If `company.company_website` is set and Playwright MCP is available:
1. Navigate to the website/demo URL at `1280×720`
2. Capture a clean screenshot to `./.apply-a16z/product-screenshot.png`
3. Save `{ path: "./.apply-a16z/product-screenshot.png", caption: "Live product" }` in `state.deck.screenshots`

If Playwright is unavailable, ask if the founder wants to pass a local PNG/JPG screenshot path, or continue without one.

---

## Step 3 — Generate HTML deck & audit

Update `./.apply-a16z/state.json`, then run:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/generate-deck.js"
```

Fix every audit warning before rendering PDF:
- Slide count must be 7–10
- Mandatory Team slide present
- Zero `[FILL: ...]` placeholders left
- Zero forbidden buzzwords

---

## Step 4 — Render PDF

Convert `./.apply-a16z/pitch-deck.html` to `./.apply-a16z/pitch-deck.pdf`:
- **If headless Chrome / Chromium is installed**, print directly:
  ```bash
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="./.apply-a16z/pitch-deck.pdf" "./.apply-a16z/pitch-deck.html"
  ```
  (On Linux, use `google-chrome` or `chromium`.)
- **Otherwise**, instruct the founder to open `./.apply-a16z/pitch-deck.html` in their browser and click **Save PDF** (the `@page` CSS is already locked to `1280×720`).

Save the PDF path in `state.artifacts.deckPdf` so `/fill` uploads it automatically.

---

## Step 5 — Report

```
PITCH DECK READY

  HTML:   ./.apply-a16z/pitch-deck.html
  PDF:    ./.apply-a16z/pitch-deck.pdf (if rendered)
  Slides: [N] (includes Team slide, bottom-up market, structural competition)

Next: run /video for your founder recording studio, or /fill to upload the deck and fill the form.
```
