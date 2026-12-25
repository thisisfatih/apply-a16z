# Changelog

All notable changes to this project will be documented in this file.
This project adheres to [Semantic Versioning](https://semver.org) and [Keep a Changelog](https://keepachangelog.com).

## [Unreleased]

## [0.11.0] - 2026-12-25

### Added

- Auto-discovery pipeline (`skills/ingest-context/SKILL.md` + `scripts/ingest-repo.js`): extracts git shipping velocity, contributors, launch date, stack, README, website copy, drop-in docs, and optional CSV metric exports into `./.apply-a16z/state.json`
- Delta-only `/apply` flow: accepts `/apply [repo] [website]`, pre-fills 75-85% of the application automatically, and asks only for missing gaps
- Pitch Deck PDF generator (`/deck`, `skills/build-deck/SKILL.md`, `scripts/generate-deck.js`): clean 7-10 slide 16:9 HTML-to-PDF deck with SVG traction charts, live product screenshot support, structural competition table, bottom-up market sizing, mandatory Team slide, and automated deck audit
- Local Founder Video Studio (`/video`, `skills/video-studio/SKILL.md`, `scripts/generate-video-studio.js`): zero-dependency browser webcam recorder with lens-level cue cards, co-founder speaker splits, pacing timer, and optional Playwright product-demo B-roll stitching (strictly honoring a16z's own-voice, no-AI-voice policy)
- Research reference `docs/accepted-vs-rejected.md` synthesizing accepted founder patterns, 7 rejection triggers, partner operational tips (digital footprint hygiene, demo-first rule, danger revenue warning, 9.5h/30m video rule), plus SR007–SR008 updates in `docs/portfolio-patterns.md`
- Native multi-platform support for **Cursor** (`.cursor-plugin/plugin.json`, `.cursor/rules/apply-a16z.mdc`), **OpenAI Codex** (`plugin.json`, `.codex-plugin/plugin.json`), **Antigravity / `agy`** (`.antigravity-plugin/plugin.json`, root `hooks.json` with `--agy` protojson hooks, `rules/AGENTS.md`), and **GitHub Copilot** (`.github/copilot-instructions.md`, `.github/agents/apply-a16z.agent.md`)
- Universal one-command installer (`npx apply-a16z install <cursor|codex|agy|copilot|claude|all> [--scope project|user]`) and zero-dependency CLI wrapper (`bin/apply-a16z.js`)
- Standardized all 9 `skills/*/SKILL.md` frontmatter `name` fields to Agent Skills lowercase kebab-case
- Automated unit, installer, hook, and CLI smoke tests in `tests/test-scripts.js` plus full cross-manifest version sync validation in `tests/validate-plugin-json.js`

### Fixed

- Session persistence (`hooks/scripts/session-start.js` & `session-end.js`) now reads and syncs `./.apply-a16z/state.json` instead of relying on an unpersisted `CLAUDE_APPLICATION_STATE` env var
- Wired `reviewer-agent` adversarial cold read into `/apply` Stage 5 before export
- `/fill` (`agents/form-filler.md`) now loads structured personal/company/traction fields directly from `./.apply-a16z/state.json` and auto-uploads the generated Pitch Deck PDF via Playwright

## [0.10.0] - 2026-12-25

Versions between 0.1.0 and this one are not recorded here.

### Changed

- One scoring rubric, built on the real form fields, 1-5 per field, team-first weights. Replaces three conflicting versions (10 per-field, 5 dimensions on 1-10, multipliers). Scores are not comparable with earlier ones.
- Momentum no longer requires numbers, per speedrun's 2026 pre-application guidance
- Criteria refreshed: SR009 is the target, $10M+ credits, 70-80 companies per cohort
- Big Ideas updated to 2027, with four speedrun partner invitations to founders
- Added speedrun's 2026-05-19 Team Requests for Startups
- ADR-1 records the rubric weights
- Video pitch script replaced by talking points for the new optional video upload (field not yet verified in the form)
- Sample applications rewritten to the form's fields and character limits

### Fixed

- Skills and agents now resolve bundled docs through `${CLAUDE_PLUGIN_ROOT}`
- Field agent no longer shows a 120-character one-liner
- Marketplace and package versions match the plugin version

## [0.1.0] - 2026-04-26

### Added

- Initial release of apply-a16z — a Claude Code plugin that guides founders through the a16z speedrun application process
- Four slash commands: `/apply` (full pipeline orchestrator), `/score` (standalone rubric evaluation), `/sharpen` (single-field rewrite with before/after), `/research` (earned-secrets sprint before drafting)
- Four agents: application-coach (warm field-by-field guide), vc-critic (adversarial reviewer surfaces fatal flaws), a16z-field-agent (maintains current application field list), reviewer-agent (cold-reads full application as skeptical reviewer)
- Nine skills covering intake, earned-secrets extraction, pitch narrative, drafting, evaluation, export, scoring, and field sharpening
- Session hooks for progress persistence to `~/.apply-a16z/progress.json` — resume sessions across Claude Code restarts
- Documentation in `docs/`: a16z speedrun criteria, per-field scoring rubric, and field guide with guidance per question
- Sample application in `examples/` — fictional company with annotated answers, scoring 92/100 against the rubric
- Weighted scoring rubric: team/why-us (25%), problem+solution (25%), traction (20%), business model (15%), why-now+competition (15%)
- Research-backed a16z criteria derived from 250+ portfolio companies across SR001–SR006, including verbatim partner quotes and confirmed acceptance rate (<0.4%)

---
> Changelog maintained automatically by [🐘 elephant](https://github.com/tonone-ai/elephant) — keep your changelog up to date without the manual work.
