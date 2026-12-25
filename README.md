# apply-a16z

![version](https://img.shields.io/badge/version-0.10.0-green)
![license](https://img.shields.io/badge/license-MIT-green)
![platform](https://img.shields.io/badge/platform-Claude%20Code-blue)

A Claude Code plugin that helps founders write strong a16z speedrun applications — up to $1M in funding.

---

## What it does

The a16z speedrun program funds early-stage AI startups fast. The application is short-form. The bar is high. Most applications fail not because the company is weak, but because the answers are generic — vague problem descriptions, traction numbers without context, team sections that list credentials instead of outputs.

apply-a16z guides you through the application field-by-field. It asks the right questions to surface what makes your company specific and non-obvious, drafts answers from your raw material, scores every field against the criteria a16z reviewers actually use, and sharpens the weak ones before you submit.

The workflow: **research** your earned secrets → **draft** all fields → **score** the draft → **sharpen** the weak fields → **auto-fill the live form** → you click Submit.

---

## Install

```bash
claude plugin marketplace add thisisfatih/apply-a16z
claude plugin install apply-a16z@apply-a16z
```

Requires Claude Code. No API keys, no external services, no data leaves your machine.

**Optional — browser auto-fill** (fills the live form for you):
```bash
claude plugin install playwright@anthropic
```

---

## Commands

| Command | What it does |
|---------|-------------|
| `/apply` | Full pipeline — CV intake, questions, earned secrets, drafting, scoring |
| `/fill` | Auto-fill the live form in your browser (requires Playwright MCP) |
| `/score` | Score a draft or existing application against a16z criteria |
| `/sharpen` | Rewrite a specific field to score higher — shows before/after with annotations |
| `/research` | Surface your earned secrets and founder-market fit before drafting |

---

## How the scoring works

Each form field is scored 1-5 against `docs/scoring-rubric.md`, checked against its character limit, and weighted:

- Founder experience: 25%
- Team description: 15%
- Startup description: 30%
- One-liner: 10%
- Momentum (traction, numeric or not): 20%

Overall score maps to a verdict: **Submit now** (85+), **Sharpen first** (70-84), **Major revision** (55-69), or **Rethink framing** (<55). Any field below 3 blocks export.

Criteria checked against speedrun's public guidance on 2026-12-25. New applications currently go to SR009; no SR009 deadline is published yet.

---

## Why this works

Strong a16z applications share a pattern: every answer contains something specific that could only come from a founder with earned access to the problem — a number, a named customer, a contrarian insight, a thing they built. Generic applications fail because they describe the market without revealing what the founder knows that others don't.

apply-a16z is built around extracting that specificity. The intake questions are designed to surface earned secrets, not just product descriptions. The rubric penalizes vague language and rewards concrete evidence. The sharpening loop doesn't accept polished-sounding weak answers — it asks for the real data.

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
