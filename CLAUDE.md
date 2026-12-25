# CLAUDE.md — apply-a16z plugin repo

Instructions for Claude when working in this repository.

## What this repo is

A Claude Code plugin and cross-agent toolkit (`AGENTS.md` + zero-dependency CLI) that helps founders write strong a16z speedrun applications. Provides seven commands (`/apply`, `/deck`, `/video`, `/fill`, `/score`, `/sharpen`, `/research`), five agents, nine skills, and deterministic Node scripts.

## Architecture

```
bin/
  apply-a16z.js             zero-dependency CLI wrapper (ingest, status, check, deck, video)

scripts/                    zero-dependency Node helpers (read/write ./.apply-a16z/state.json)
  state.js                  canonical state schema, validation, progress sync
  ingest-repo.js            git velocity, contributors, manifest, README & CSV metrics extractor
  generate-deck.js          7-10 slide 16:9 HTML-to-PDF pitch deck generator + deck auditor
  generate-video-studio.js  local WebRTC webcam + lens-level cue-card studio generator
  install-platform.js       native installer for Cursor, Codex, Antigravity (agy), and GitHub Copilot

Platform manifests & rules:
  .claude-plugin/           Claude Code plugin + marketplace manifest
  .cursor-plugin/           Cursor plugin manifest + .cursor/rules/apply-a16z.mdc
  .codex-plugin/            OpenAI Codex compatibility manifest
  .antigravity-plugin/      Antigravity (agy) plugin manifest + root hooks.json + rules/AGENTS.md
  .github/                  GitHub Copilot instructions (.github/copilot-instructions.md) + custom agent (.github/agents/apply-a16z.agent.md)
  plugin.json               Portable Agent Plugins manifest (Codex + Antigravity)
  AGENTS.md                 Universal cross-agent instructions

commands/                   slash commands — thin entry points that invoke skills
  apply.md                  full zero-friction pipeline orchestrator
  deck.md                   pitch deck HTML/PDF generator
  video.md                  local founder video recording studio
  fill.md                   browser auto-fill + deck PDF upload via Playwright MCP
  score.md                  standalone eval
  sharpen.md                single-field rewrite
  research.md               pre-apply earned-secrets sprint

agents/
  application-coach.md      guides founders, warm but precise
  vc-critic.md              adversarial reviewer, surfaces fatal flaws
  a16z-field-agent.md       maintains current application field list (community cache + founder paste)
  reviewer-agent.md         cold-reads the full application as a skeptical reviewer before export
  form-filler.md            browser automation for live form fill + PDF upload (requires Playwright MCP)

skills/
  apply/                    MASTER ORCHESTRATOR — auto-ingest → delta intake → draft → eval/cold-read → export
  ingest-context/           repo, website, CV/deck/prior-app & CSV/connector auto-discovery + footprint check
  build-deck/               7-10 slide pitch deck builder with Playwright screenshots + PDF export
  video-studio/             local cue-card webcam recorder + optional product-demo B-roll (own voice only)
  pitch-narrative/          story architecture + earned-secrets → narrative framing + video talking points
  earned-secrets/           Socratic interview → insight taxonomy → moat statement
  eval-answers/             per-field weighted scoring + readiness checks → export gate
  export-application/       canonical state.json + 3-format export (MD review, TXT copy-paste, JSON record)
  sharpen-answers/          single-field rewrite with before/after scoring

docs/                       runtime reference — skills read these during execution
  a16z-speedrun-criteria.md what reviewers look for
  accepted-vs-rejected.md   accepted founder patterns, 7 rejection triggers, partner tips
  field-guide.md            application fields with guidance
  scoring-rubric.md         per-field rubric
  portfolio-patterns.md     SR001-SR008 cohort evolution & velocity benchmarks
  a16z-big-ideas.md         2027 Big Ideas & partner calls for startups

AGENTS.md                   cross-agent entry point (Cursor, Codex, Antigravity, Gemini CLI, etc.)
examples/                   calibration artifacts — gold-standard application (must score 85+)
tests/                      validation cases for plugin, frontmatter, examples, and scripts
hooks/                      session persistence (reads ./.apply-a16z/state.json + ~/.apply-a16z/progress.json)
```

## Skill invocation map

| Command | Primary skill | Supporting skills/agents |
|---------|--------------|--------------------------|
| /apply | apply | → ingest-context → a16z-field-agent → earned-secrets → eval-answers → reviewer-agent → export-application |
| /deck | build-deck | → scripts/generate-deck.js (+ optional Playwright screenshots) |
| /video | video-studio | → scripts/generate-video-studio.js (+ optional Playwright demo B-roll) |
| /fill | form-filler agent | reads ./.apply-a16z/state.json + uploads Pitch Deck PDF (requires Playwright MCP) |
| /research | earned-secrets | standalone sprint mode |
| /score | eval-answers | → vc-critic (adversarial pass) |
| /sharpen | sharpen-answers | → pitch-narrative (for narrative fields) |

## When making changes

### Adding or editing a skill
1. Edit the `SKILL.md` in the relevant skill directory.
2. If you add a new rubric dimension, update `docs/scoring-rubric.md` and `docs/a16z-speedrun-criteria.md` to stay consistent.
3. Add a test case in `tests/` if the skill has scoreable behavior.
4. Do not add skills without a clear trigger condition in the frontmatter `description`.

### Adding or editing a command
1. Commands in `commands/` are thin — they name the skill to invoke and set the interface contract.
2. Logic belongs in skills, not commands. If a command is getting long, extract to a skill.
3. Frontmatter `description` is what users see in `/help` — make it accurate and concrete.

### Editing the docs (criteria, rubric, field guide)
These are runtime references — skills read them during execution. Edits here affect scoring and drafting behavior immediately.
- `docs/a16z-speedrun-criteria.md` — what a16z looks for. Update when a16z updates their program.
- `docs/scoring-rubric.md` — per-field rubric. Update when calibration tests show drift.
- `docs/field-guide.md` — application fields. Update when the a16z form changes.

### Editing the sample application
`examples/sample-application/application.md` is the gold-standard calibration artifact. Its score must remain 85+ on the rubric. Do not make it weaker to match a broken rubric — fix the rubric.

## Code style

- All prose: short sentences. No filler. No hedging.
- Skill instructions: imperative voice. "Do X" not "You should do X."
- Forbidden phrases in plugin output (mirror the list the plugin enforces in founder answers):
  - "passionate", "leverage" (as verb), "game-changing", "world-class", "synergy"
- Test cases: include expected score ranges, not just qualitative descriptions.

## Hooks & Scripts

`hooks/scripts/*.js`, `scripts/*.js`, and `bin/apply-a16z.js` are Node.js scripts with zero npm dependencies. Keep them dependency-free. Canonical state lives in `./.apply-a16z/state.json` and syncs to `~/.apply-a16z/progress.json`.

If you modify the state schema, update `scripts/state.js`, both hook scripts, and `tests/test-scripts.js`.

## Version bumping

When bumping the plugin version, update all manifests in the same commit (`tests/validate-plugin-json.js` enforces sync across all of them):
1. `.claude-plugin/plugin.json` & `.claude-plugin/marketplace.json`
2. `plugin.json` (Portable Agent Plugins manifest)
3. `.cursor-plugin/plugin.json`
4. `.codex-plugin/plugin.json`
5. `.antigravity-plugin/plugin.json`
6. `package.json`
7. The `version-X.Y.Z-green` badge in `README.md`

A pre-commit hook at `.git/hooks/pre-commit` enforces this — mismatched versions block the commit.

## Do not

- Do not write documentation that describes what code does instead of why decisions were made.
- Do not add fields to the scoring rubric without adding a corresponding test case.
- Do not fabricate a16z program details. If criteria are unclear, say so and flag for human review.
- Do not change the sample application score below 85 without updating the test that validates it.
