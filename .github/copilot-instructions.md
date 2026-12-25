# GitHub Copilot Instructions — apply-a16z

This repository provides a zero-friction **a16z speedrun** application toolkit (skills, agents, runtime docs, and zero-dependency Node CLI).

## Using apply-a16z to write an a16z speedrun application

When a founder asks to apply to a16z speedrun, score/sharpen answers, generate a pitch deck PDF, or prepare a founder pitch video:

1. Read `AGENTS.md` and follow the 7-step zero-friction pipeline (`skills/ingest-context/SKILL.md` → `skills/apply/SKILL.md` → `skills/earned-secrets/SKILL.md` → `skills/eval-answers/SKILL.md` → `agents/reviewer-agent.md` → `skills/export-application/SKILL.md` → `skills/build-deck/SKILL.md` → `skills/video-studio/SKILL.md`).
2. Resolve any `${CLAUDE_PLUGIN_ROOT}` references in skill files to the repository/plugin root directory.
3. Persist structured state in `./.apply-a16z/state.json` using `node scripts/ingest-repo.js`, `node scripts/generate-deck.js`, `node scripts/generate-video-studio.js`, or `npx apply-a16z <ingest|status|check|deck|video>`.
4. Enforce exact character limits (100 / 800 / 1000 chars — see `docs/field-guide.md`) and the single team-first scoring rubric (`docs/scoring-rubric.md`).
5. **Video policy:** a16z speedrun's FAQ explicitly requires founders to speak on camera in their own voice — never generate an AI voice or AI avatar pitch.
6. **Form submission safety:** Never click Submit on `speedrun.a16z.com/apply`. Always stop for founder review.

## Developing this repository

- Keep `scripts/*.js`, `bin/*.js`, and `hooks/scripts/*.js` zero-dependency Node.js (`>=18`, CommonJS).
- Run `npm run lint && npm test` before committing.
- Keep versions synchronized across `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `plugin.json`, `.cursor-plugin/plugin.json`, `.codex-plugin/plugin.json`, `.antigravity-plugin/plugin.json`, `package.json`, and `README.md`.
