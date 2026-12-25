# apply-a16z

![version](https://img.shields.io/badge/version-0.11.0-green)
![license](https://img.shields.io/badge/license-MIT-green)
![platform](https://img.shields.io/badge/platform-Claude%20Code%20%7C%20Cursor%20%7C%20Codex%20%7C%20Antigravity%20%7C%20Copilot-blue)

A zero-friction toolkit and agent plugin that helps founders write strong **a16z speedrun** applications — up to $1M in funding.

> **Disclaimer:** This project is not affiliated with, endorsed by, or sponsored by Andreessen Horowitz (a16z) or a16z speedrun — just a founder trying to help other founders apply faster and better.

---

## What it does

The a16z speedrun program funds early-stage AI startups fast. The application is short-form with strict character limits (100 / 800 / 1000 chars). Acceptance is below 0.4%. Most applications fail not because the company is weak, but because the answers are generic — vague problem descriptions, unverified claims, and team bios that list credentials instead of outputs.

**apply-a16z pushes application effort close to zero:**
1. **Auto-ingest** — paste your repo (or run inside it) + website URL + optional CV, prior deck, or Stripe/analytics CSV. Extracts 75–85% of your startup, git shipping velocity, and team proof automatically.
2. **Delta-only intake** — skip everything already in your code/site. Answer only missing revenue/traction, legal bio fields, and 1–2 sharpened earned-secret probes.
3. **Draft + score + cold read** — drafts every field within exact character limits, scores against `docs/scoring-rubric.md`, and runs a skeptical partner cold read (`reviewer-agent`).
4. **Pitch Deck PDF (`/deck`)** — generates a clean 7–10 slide 16:9 deck with live product screenshots, SVG traction charts, structural competition, bottom-up market math, and the mandatory Team slide.
5. **Founder Video Studio (`/video`)** — generates a local webcam recorder with 5 cue cards right under the camera lens, co-founder speaker splits, and optional product-demo B-roll stitching (strictly following a16z's *"speak to the camera yourselves, no AI-generated voice"* rule).
6. **Auto-fill live form (`/fill`)** — fills `speedrun.a16z.com/apply` in your browser, uploads your Pitch Deck PDF, and stops before Submit so you review and click it yourself.

---

## Install

Pick your coding agent — `apply-a16z` ships native manifests and a one-command installer for all five platforms:

### Claude Code
```bash
claude plugin marketplace add thisisfatih/apply-a16z
claude plugin install apply-a16z@apply-a16z
```

### Cursor
Ships `.cursor-plugin/plugin.json` + `.cursor/rules/apply-a16z.mdc` + `skills/`. Install into your startup repo (or globally with `--scope user`):
```bash
npx apply-a16z install cursor
```

### OpenAI Codex
Ships `plugin.json` (Portable Agent Plugins schema) + `.codex-plugin/plugin.json` + `AGENTS.md`. Install skills into `~/.agents/skills/` (or `./.agents/skills/` with `--scope project`):
```bash
npx apply-a16z install codex
```

### Antigravity (`agy`)
Ships `.antigravity-plugin/plugin.json` + root `plugin.json` + `hooks.json` + `rules/AGENTS.md` + `skills/`. Install natively into `~/.gemini/config/plugins/apply-a16z` (or `./.agents/plugins/apply-a16z` with `--scope project`):
```bash
npx apply-a16z install agy
```

### GitHub Copilot (VS Code & Copilot CLI)
Ships `.github/copilot-instructions.md` + `.github/agents/apply-a16z.agent.md` + `skills/`. Install scoped instructions, custom agent, and skills into your startup repo (or `~/.copilot/skills/` with `--scope user`):
```bash
npx apply-a16z install copilot
```

### Install for all platforms at once
```bash
npx apply-a16z install all
```

### Standalone CLI (zero npm dependencies, Node 18+)
```bash
npx apply-a16z ingest . --website https://yourstartup.com
npx apply-a16z status
npx apply-a16z check
npx apply-a16z deck
npx apply-a16z video
```

No API keys, no external services, no data leaves your machine. All state lives locally in `./.apply-a16z/state.json`.

**Optional — browser auto-fill & screenshot capture:**
```bash
claude plugin install playwright@anthropic
```

---

## Commands

| Command | What it does |
|---------|-------------|
| `/apply [repo] [website]` | Full zero-friction pipeline — auto-ingest, delta intake, earned secrets, drafting, scoring, cold read, export |
| `/deck` | Generate a submission-ready 7–10 slide Pitch Deck HTML/PDF (with live screenshots & SVG traction chart) |
| `/video` | Open your local founder cue-card webcam studio + optional product-demo B-roll guide |
| `/fill` | Auto-fill the live form in your browser & upload your Pitch Deck PDF (requires Playwright MCP) |
| `/score` | Score a draft or existing application against a16z criteria + footprint/demo checks |
| `/sharpen` | Rewrite a specific field to score higher — shows before/after with annotations |
| `/research` | Surface your earned secrets and founder-market fit before drafting |

---

## How the scoring works

Each form field is scored 1–5 against `docs/scoring-rubric.md`, checked against its character limit, and weighted:

- Founder experience: 25%
- Team description: 15%
- Startup description: 30%
- One-liner: 10%
- Momentum (traction, numeric or not): 20%

Overall score maps to a verdict: **Submit now** (85+), **Sharpen first** (70–84), **Major revision** (55–69), or **Rethink framing** (<55). Any field below 3 blocks export.

Research references included in `docs/`:
- `docs/a16z-speedrun-criteria.md` — official guidance, partner quotes, SR009 cohort status
- `docs/accepted-vs-rejected.md` — what accepted founders did right, 7 rejection triggers, partner tips (digital footprint, demo-first, danger revenue, 9.5h/30m video rule)
- `docs/portfolio-patterns.md` — SR001–SR008 cohort patterns & revenue velocity benchmarks
- `docs/a16z-big-ideas.md` — 2027 Big Ideas & partner calls for startups

Criteria checked against speedrun's public guidance on 2026-12-25. New applications currently go to SR009; no SR009 deadline is published yet.

---

## Sample output

See `examples/sample-application/` for a full annotated application (fictional company, score: 91/100), a pre-revenue one, and a sample coach session showing the intake and sharpening loop.

---

## Contributing

See `CONTRIBUTING.md`. The highest-leverage contributions: better field templates, new sample applications with honest scoring, and rubric calibration based on real application outcomes.

---

## License

MIT — build on it, fork it, use it to fund your company.

---
> README maintained automatically by [🐘 elephant](https://github.com/tonone-ai/elephant) — keep your docs in sync without the manual work.
