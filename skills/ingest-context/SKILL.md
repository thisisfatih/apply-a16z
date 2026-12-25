---
name: ingest-context
description: Auto-discovers startup, team, velocity, and traction signals from a local repository, GitHub URL, company website, CV/resume, prior pitch deck or application, and optional metrics exports (Stripe, PostHog, Mixpanel, CSV). Runs before founder intake so founders only answer missing deltas.
version: 1.0.0
---

# Ingest Context — Zero-Friction Auto-Discovery

Your job is to eliminate 75–85% of manual founder typing before asking a single intake question. Extract real, verifiable facts from the founder's existing artifacts, persist them to `./.apply-a16z/state.json`, and produce a tight gap list so the founder only answers what cannot be read from their code, site, or metrics.

**Rule: Never invent numbers, names, dates, or legal fields (citizenship, university, relocation). Only extract what is explicitly present in a source and mark inferences as `[inferred — confirm]`.**

---

## Step 1 — Collect source pointers (one prompt, zero friction)

If the user invoked `/apply` with arguments (e.g., `/apply https://github.com/org/repo https://acme.ai`), capture them immediately.

Otherwise, check if the current working directory already looks like a startup repo (has `.git`, `package.json`, `pyproject.toml`, `Cargo.toml`, or `README.md` — and is NOT the `apply-a16z` plugin repo itself).

Ask ONE short prompt:
```
Drop whatever you already have — I'll read it first so you don't repeat yourself:

  - Repo path or GitHub URL (or "here" for current folder)
  - Company website / live demo URL
  - Optional: CV/resume, existing pitch deck PDF, prior YC/a16z app, or Stripe/analytics CSV

Paste any combination (or say "none" to go straight to questions).
```

---

## Step 2 — Run deterministic repo extraction

### Local repository
Run the bundled zero-dependency extractor:
```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/ingest-repo.js" "<repo-path>" --website "<website-url>" [--csv "<metrics.csv>"] --json
```

This extracts and saves to `./.apply-a16z/state.json`:
- Project name, description, stack, dependencies
- `README.md` summary (mechanism, problem framing, live links)
- `git` signals: first commit date, total commits, commits in last 30 days & 7 days, recent shipped commit titles, tags/releases, and top contributors (who writes code + commit split)
- Optional CSV metric totals

### Remote GitHub URL (if not cloned locally)
If `gh` CLI is available, inspect without cloning:
```bash
gh repo view <owner>/<repo> --json name,description,homepageUrl,stargazerCount,forkCount,createdAt,pushedAt,latestRelease,primaryLanguage
gh api repos/<owner>/<repo>/contributors --jq '.[0:5] | map({login, contributions})'
gh api repos/<owner>/<repo>/commits?per_page=15 --jq 'map(.commit.author.date[0:10] + " | " + (.commit.message | split("\n")[0]))'
```
If `gh` is unavailable, fetch the repo page and raw `README.md` via WebFetch.

---

## Step 3 — Scrape company website & live demo

If a website URL is provided, fetch:
1. Homepage (`/`) — headline, target user, mechanism, named customer logos, demo link
2. Pricing (`/pricing`) — ACV/price tiers, self-serve vs. enterprise motion
3. Changelog / Blog (`/changelog`, `/blog`, `/about`) — product launch date, shipping velocity, founder names/bios

Record extracted facts in `state.ingested.website` and pre-fill empty fields in `state.company`.

---

## Step 4 — Read drop-in documents & optional connectors

### Documents (CV, existing pitch deck, prior application)
- **CV / Resume / LinkedIn PDF:** Extract founder names, roles, shipped outputs, domain tenure. Never infer citizenship or relocation intent.
- **Existing Pitch Deck PDF:** Extract problem, solution, market sizing, competitors, traction charts, and team bios.
- **Prior a16z / YC application:** Extract baseline answers AND flag this as a **reapplication** so Stage 4 drafts a crisp delta for *"Anything else we should know?"*.

### Optional live metric connectors (ask only if founder mentions them)
- **Stripe** (MCP tool or exported revenue CSV): compute ARR, average ACV, MoM revenue growth, and flag any one-off R&D/pilot checks vs. recurring revenue ("danger revenue" check — see `docs/accepted-vs-rejected.md`).
- **PostHog / Mixpanel / GA** (MCP tool or CSV): extract DAU, WAU, MAU, D1/D7/D30/M1 retention.
- **Linear / GitHub Issues** (MCP or `gh`): extract 30-day closed issues/PRs as execution velocity proof.

---

## Step 5 — Founder Digital Footprint Check

Speedrun partners explicitly check LinkedIn, GitHub, and X before advancing applications (see `docs/accepted-vs-rejected.md`).

Check what URLs exist across ingested sources and flag gaps early:
- **LinkedIn URL** (required on the form for every founder) — present or missing?
- **GitHub URL** (strong technical credibility signal) — present? Recent commits visible?
- **X / Twitter or Portfolio URL** — present?
- **Live demo / website** — reachable publicly without login wall?

---

## Step 6 — Present the Extraction Card & Gap List

Persist everything to `./.apply-a16z/state.json`, then show ONE concise confirmation card:

```
EXTRACTED FROM YOUR SOURCES

  Company:      [name] ([website])
  What it does: [1-sentence mechanism from repo/site]
  Started:      [first commit / launch date]
  30d velocity: [N commits, notable releases/features shipped]
  Builders:     [contributors from git / team from CV or site]
  Traction:     [any pricing, stars, logos, or CSV metrics found]
  Footprint:    LinkedIn [✓/missing] · GitHub [✓/missing] · Live demo [✓/missing]

ONLY NEED THESE GAPS FROM YOU:
  1. [e.g., Revenue / users today (or closest pre-revenue proof)]
  2. [e.g., Co-founder split & how you met]
  3. [e.g., Required personal form fields: citizenship, university, SF relocation]
  4. [e.g., 1-2 earned-secret questions tailored to what I read in your repo]

Anything wrong in what I extracted? Correct it + answer the gaps above.
```

Hand control back to the `apply` orchestrator for Delta-Only Intake.
